// favourites, reviews, notifications, the ingredient finder (/recommend) and the admin area
const router = require("express").Router();
const { z } = require("zod");
const { query } = require("./db");
const config = require("./config");
const { requireLogin, requireRole } = require("./auth");
const { enqueue } = require("./jobs");

const recipes = require("../../data/recipes.json");
const STAPLES = ["salt", "black pepper", "olive oil", "sunflower oil", "sugar"];
const CARD = "r.id, r.title, r.title_ar, r.cuisine, r.diet, r.minutes, r.rating::float, r.image";

// ---------- ingredient finder: ask the ML service, fall back to plain counting if it is down
router.post("/recommend", async (req, res) => {
  const p = z.object({ ingredients: z.array(z.string().max(60)).min(1).max(40) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: "Send a list of ingredients" });
  const have = p.data.ingredients.map((s) => s.toLowerCase().trim());

  let ranked, exact, source = "ml";
  try {
    const r = await fetch(`${config.mlUrl}/recommend`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ingredients: have }), signal: AbortSignal.timeout(3000),
    });
    if (!r.ok) throw new Error("ml error");
    ({ results: ranked, exact } = await r.json());
  } catch {
    // ML service is down: same rule in plain JavaScript (uses everything you picked, misses at most 1 thing)
    source = "fallback";
    const required = have.filter((h) => !STAPLES.includes(h));
    const need = required.length ? required : have;
    const all = recipes.map((r) => ({
      id: r.id, used: need.filter((h) => r.keys.includes(h)), photo: !!r.image,
      missing: r.keys.filter((k) => !STAPLES.includes(k) && !have.includes(k)),
    })).filter((r) => r.used.length);
    const gap = (r) => r.missing.length;
    const good = all.filter((r) => r.used.length === need.length && gap(r) <= 1);
    exact = good.length > 0;
    ranked = exact ? good.sort((a, b) => gap(a) - gap(b) || b.photo - a.photo).slice(0, 24)
                   : all.sort((a, b) => b.used.length - a.used.length || gap(a) - gap(b) || b.photo - a.photo).slice(0, 12);
  }
  const cards = await query(`SELECT ${CARD} FROM recipes r WHERE r.id = ANY($1) AND r.status='approved'`, [ranked.map((x) => x.id)]);
  const byId = Object.fromEntries(cards.map((c) => [c.id, c]));
  res.json({ source, exact, items: ranked.filter((x) => byId[x.id]).map((x) => ({ ...byId[x.id], score: x.score, used: x.used, missing: x.missing })) });
});

// ---------- ingredient search for the picker: /api/ingredients?q=chi  -> most used ingredients containing "chi"
router.get("/ingredients", async (req, res) => {
  const q = String(req.query.q || "").replace(/[%_]/g, "").slice(0, 40);
  res.json({ items: await query(
    `SELECT i.name, count(*)::int AS recipes FROM ingredients i JOIN recipe_ingredients ri ON ri.ingredient_id=i.id
     WHERE i.name ILIKE '%'||$1||'%' GROUP BY i.name ORDER BY recipes DESC LIMIT 12`, [q]) });
});

// ---------- favourites
router.get("/favorites", requireLogin, async (req, res) => {
  res.json({ items: await query(`SELECT ${CARD} FROM favorites f JOIN recipes r ON r.id=f.recipe_id WHERE f.user_id=$1 AND r.status='approved'`, [req.user.id]) });
});
router.put("/favorites/:id(\\d+)", requireLogin, async (req, res) => {
  if (!(await query("SELECT 1 FROM recipes WHERE id=$1", [req.params.id])).length) return res.status(404).json({ error: "Recipe not found" });
  await query("INSERT INTO favorites VALUES ($1,$2) ON CONFLICT DO NOTHING", [req.user.id, req.params.id]);
  res.status(204).end();
});
router.delete("/favorites/:id(\\d+)", requireLogin, async (req, res) => {
  await query("DELETE FROM favorites WHERE user_id=$1 AND recipe_id=$2", [req.user.id, req.params.id]);
  res.status(204).end();
});

// ---------- reviews (one per user per recipe; posting again edits it)
router.post("/recipes/:id(\\d+)/reviews", requireLogin, async (req, res) => {
  const p = z.object({ rating: z.number().int().min(1).max(5), body: z.string().trim().max(500).default("") }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: "Rating must be 1 to 5" });
  if (!(await query("SELECT 1 FROM recipes WHERE id=$1 AND status='approved'", [req.params.id])).length) return res.status(404).json({ error: "Recipe not found" });
  const [row] = await query(
    `INSERT INTO reviews(recipe_id,user_id,rating,body) VALUES ($1,$2,$3,$4)
     ON CONFLICT (recipe_id,user_id) DO UPDATE SET rating=$3, body=$4 RETURNING id,rating,body`, [req.params.id, req.user.id, p.data.rating, p.data.body]);
  res.status(201).json(row);
});
router.delete("/reviews/:id(\\d+)", requireLogin, async (req, res) => {
  const [v] = await query("SELECT user_id FROM reviews WHERE id=$1", [req.params.id]);
  if (!v) return res.status(404).json({ error: "Review not found" });
  const staff = ["moderator", "admin"].includes(req.user.role);
  if (v.user_id !== req.user.id && !staff) return res.status(403).json({ error: "You can only delete your own review" });
  await query("DELETE FROM reviews WHERE id=$1", [req.params.id]);
  res.status(204).end();
});

// ---------- notifications
router.get("/notifications", requireLogin, async (req, res) => {
  const items = await query("SELECT * FROM notifications WHERE user_id=$1 ORDER BY id DESC LIMIT 20", [req.user.id]);
  res.json({ items, unread: items.filter((n) => !n.read).length });
});
router.post("/notifications/read", requireLogin, async (req, res) => {
  await query("UPDATE notifications SET read=true WHERE user_id=$1", [req.user.id]);
  res.status(204).end();
});

// ---------- admin area
router.get("/admin/stats", requireRole("moderator", "admin"), async (_req, res) => {
  const [totals] = await query(`SELECT (SELECT count(*)::int FROM users) users, (SELECT count(*)::int FROM recipes WHERE status='approved') recipes,
    (SELECT count(*)::int FROM recipes WHERE status='pending') pending, (SELECT count(*)::int FROM favorites) favorites, (SELECT count(*)::int FROM reviews) reviews`);
  const byCuisine = await query("SELECT cuisine label, count(*)::int value FROM recipes WHERE status='approved' GROUP BY 1 ORDER BY 2 DESC LIMIT 6");
  const byDiet = await query("SELECT diet label, count(*)::int value FROM recipes WHERE status='approved' GROUP BY 1 ORDER BY 2 DESC LIMIT 5");
  const topFavorites = await query("SELECT r.title label, count(*)::int value FROM favorites f JOIN recipes r ON r.id=f.recipe_id GROUP BY r.title ORDER BY 2 DESC LIMIT 5");
  res.json({ totals, byCuisine, byDiet, topFavorites });
});
router.get("/admin/users", requireRole("admin"), async (_req, res) => {
  res.json({ items: await query("SELECT id,name,email,role,created_at FROM users ORDER BY id") });
});
router.patch("/admin/users/:id(\\d+)/role", requireRole("admin"), async (req, res) => {
  const p = z.object({ role: z.enum(["user", "moderator", "admin"]) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: "Unknown role" });
  if (Number(req.params.id) === req.user.id) return res.status(400).json({ error: "You cannot change your own role" });
  const rows = await query("UPDATE users SET role=$2 WHERE id=$1 RETURNING id,role", [req.params.id, p.data.role]);
  rows.length ? res.json(rows[0]) : res.status(404).json({ error: "User not found" });
});
// start the slow CSV report in the background; the admin gets a live notification when it is done
router.post("/admin/report", requireRole("admin"), async (req, res) => {
  const job = await enqueue("report", req.user.id);
  res.status(202).json({ jobId: job.id, status: job.status });
});

module.exports = router;
