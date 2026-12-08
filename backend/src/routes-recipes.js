const router = require("express").Router();
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const { z } = require("zod");
const { query } = require("./db");
const config = require("./config");
const { requireLogin, requireRole } = require("./auth");
const { notify, notifyStaff } = require("./realtime");

const isStaff = (u) => u && (u.role === "moderator" || u.role === "admin");
const CARD = "r.id, r.title, r.title_ar, r.cuisine, r.diet, r.minutes, r.rating::float, r.image";

// ---- file upload: only jpg/png/webp, max 2 MB, random file name
const upload = multer({
  storage: multer.diskStorage({
    destination: config.uploadDir,
    filename: (_req, file, cb) => cb(null, crypto.randomBytes(8).toString("hex") + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)),
});

// ---- GET /api/recipes?q=&cuisine=&diet=&page=  (search + filter + pagination, done in SQL)
const listSchema = z.object({
  q: z.string().max(80).default(""),
  cuisine: z.string().max(60).default(""),
  diet: z.string().max(60).default(""),
  status: z.enum(["approved", "pending", "rejected"]).default("approved"),
  page: z.coerce.number().int().min(1).default(1),
});
const PAGE_SIZE = 12;

router.get("/", async (req, res) => {
  const p = listSchema.safeParse(req.query);
  if (!p.success) return res.status(400).json({ error: "Invalid filters" });
  const f = p.data;
  const status = isStaff(req.user) ? f.status : "approved";        // only staff may look at pending recipes
  const where = ["r.status=$1", "($2='' OR r.title ILIKE '%'||$2||'%' OR r.title_ar ILIKE '%'||$2||'%')", "($3='' OR r.cuisine=$3)", "($4='' OR r.diet=$4)"];
  const values = [status, f.q.replace(/[%_]/g, ""), f.cuisine, f.diet];
  const [{ n }] = await query(`SELECT count(*)::int n FROM recipes r WHERE ${where.join(" AND ")}`, values);
  const items = await query(
    `SELECT ${CARD} FROM recipes r WHERE ${where.join(" AND ")} ORDER BY (r.image IS NULL), r.rating DESC, r.votes DESC, r.id LIMIT ${PAGE_SIZE} OFFSET ${(f.page - 1) * PAGE_SIZE}`, values);
  res.json({ items, total: n, page: f.page, pages: Math.max(1, Math.ceil(n / PAGE_SIZE)) });
});

// ---- filter dropdown options
router.get("/filters", async (_req, res) => {
  const cuisines = await query("SELECT cuisine v, count(*)::int n FROM recipes WHERE status='approved' GROUP BY 1 ORDER BY 2 DESC");
  const diets = await query("SELECT diet v, count(*)::int n FROM recipes WHERE status='approved' GROUP BY 1 ORDER BY 2 DESC");
  res.json({ cuisines, diets });
});

// ---- one recipe with its reviews
router.get("/:id(\\d+)", async (req, res) => {
  const [r] = await query("SELECT r.*, u.name AS author FROM recipes r LEFT JOIN users u ON u.id=r.author_id WHERE r.id=$1", [req.params.id]);
  if (!r || (r.status !== "approved" && !isStaff(req.user) && r.author_id !== req.user?.id)) return res.status(404).json({ error: "Recipe not found" });
  const reviews = await query("SELECT v.id, v.rating, v.body, v.created_at, u.name FROM reviews v JOIN users u ON u.id=v.user_id WHERE v.recipe_id=$1 ORDER BY v.created_at DESC", [r.id]);
  const favorite = req.user ? (await query("SELECT 1 FROM favorites WHERE user_id=$1 AND recipe_id=$2", [req.user.id, r.id])).length > 0 : false;
  res.json({ ...r, rating: Number(r.rating), reviews, favorite });
});

// ---- add a recipe (multipart form: text fields + optional image). Users wait for approval, staff publish instantly.
const createSchema = z.object({
  title: z.string().trim().min(3).max(120),
  cuisine: z.string().trim().max(60).default("Other"),
  diet: z.string().trim().max(60).default("Other"),
  minutes: z.coerce.number().int().min(0).max(1000).default(0),
  ingredients: z.string().min(3).max(3000),   // one ingredient per line
  steps: z.string().min(3).max(6000),         // one step per line
});
const lines = (text) => text.split("\n").map((s) => s.trim()).filter(Boolean);

router.post("/", requireLogin, upload.single("image"), async (req, res) => {
  const p = createSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: "Please fill in title, ingredients and steps" });
  const b = p.data;
  const status = isStaff(req.user) ? "approved" : "pending";
  const [r] = await query(
    `INSERT INTO recipes(title,cuisine,diet,minutes,raw_ingredients,steps,image,status,author_id,description)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'') RETURNING id`,
    [b.title, b.cuisine || "Other", b.diet || "Other", b.minutes, lines(b.ingredients), lines(b.steps),
     req.file ? `/uploads/${req.file.filename}` : null, status, req.user.id]);
  // link to known pantry ingredients when the text mentions them (so the finder can use new recipes too)
  await query(
    `INSERT INTO recipe_ingredients SELECT $1, i.id FROM ingredients i WHERE lower($2) LIKE '%'||i.name||'%' ON CONFLICT DO NOTHING`, [r.id, b.ingredients]);
  if (status === "pending") await notifyStaff(`New recipe to review: ${b.title}`, "/dashboard");
  res.status(201).json({ id: r.id, status });
});

// ---- moderators approve / reject
router.patch("/:id(\\d+)/status", requireRole("moderator", "admin"), async (req, res) => {
  const p = z.object({ status: z.enum(["approved", "rejected"]) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: "status must be approved or rejected" });
  const [r] = await query("UPDATE recipes SET status=$2 WHERE id=$1 RETURNING id,title,author_id", [req.params.id, p.data.status]);
  if (!r) return res.status(404).json({ error: "Recipe not found" });
  if (r.author_id) await notify(r.author_id, `Your recipe "${r.title}" was ${p.data.status}`, p.data.status === "approved" ? `/recipes/${r.id}` : null);
  res.json(r);
});

// ---- only admins delete
router.delete("/:id(\\d+)", requireRole("admin"), async (req, res) => {
  const rows = await query("DELETE FROM recipes WHERE id=$1 RETURNING id", [req.params.id]);
  rows.length ? res.status(204).end() : res.status(404).json({ error: "Recipe not found" });
});

module.exports = router;
