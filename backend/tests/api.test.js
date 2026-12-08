// Backend tests: real Express app + real PostgreSQL test database (re-seeded before the tests start).
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || "postgres://postgres@localhost:5433/ptp_simple_test";
process.env.ML_URL = "http://localhost:9"; // nothing listens here -> tests the fallback finder
const request = require("supertest");
const app = require("../src/app");
const seed = require("../src/seed");
const { pool } = require("../src/db");
const { runNextJob } = require("../src/jobs");
const ALL = require("../../data/recipes.json");

beforeAll(seed);
afterAll(() => pool.end());

// returns a supertest "agent" that keeps the login cookie between calls
async function login(email, password) {
  const agent = request.agent(app);
  await agent.post("/api/auth/login").send({ email, password });
  return agent;
}
const asUser = () => login("user@passtheplate.app", "User#12345");
const asMod = () => login("mod@passtheplate.app", "Mod#12345");
const asAdmin = () => login("admin@passtheplate.app", "Admin#12345");

describe("health + security", () => {
  test("GET /api/health is ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.body.status).toBe("ok");
  });
  test("security headers are set (helmet)", async () => {
    const res = await request(app).get("/api/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });
  test("unknown API route gives JSON 404", async () => {
    const res = await request(app).get("/api/nope");
    expect(res.status).toBe(404);
  });
  test("SQL injection text in search is harmless", async () => {
    const res = await request(app).get("/api/recipes").query({ q: "'; DROP TABLE recipes; --" });
    expect(res.status).toBe(200);
    expect((await request(app).get("/api/recipes")).body.total).toBe(ALL.length);
  });
});

describe("auth", () => {
  test("register creates a user and sets an HTTP-only cookie", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: "New Cook", email: "new@test.com", password: "longpassword" });
    expect(res.status).toBe(201);
    expect(res.headers["set-cookie"][0]).toMatch(/HttpOnly/);
    expect(res.body.role).toBe("user");
  });
  test("duplicate email is rejected", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: "Again", email: "new@test.com", password: "longpassword" });
    expect(res.status).toBe(409);
  });
  test("short password is rejected by validation", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: "Bad", email: "bad@test.com", password: "123" });
    expect(res.status).toBe(400);
  });
  test("wrong password gives 401", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "user@passtheplate.app", password: "nope-nope" });
    expect(res.status).toBe(401);
  });
  test("/me returns the logged-in user, guests get null", async () => {
    expect((await request(app).get("/api/auth/me")).body).toBeNull();
    expect((await (await asUser()).get("/api/auth/me")).body.email).toBe("user@passtheplate.app");
  });
});

describe("recipes", () => {
  test("list is paginated (12 per page)", async () => {
    const res = await request(app).get("/api/recipes");
    expect(res.body.items).toHaveLength(12);
    expect(res.body.total).toBe(ALL.length);
  });
  test("filter by diet", async () => {
    const res = await request(app).get("/api/recipes").query({ diet: "Vegan" });
    expect(res.body.items.every((r) => r.diet === "Vegan")).toBe(true);
  });
  test("recipes after the first 220 get an example photo", async () => {
    expect((await request(app).get("/api/recipes/222")).body.image).toBe("/dishes/extra/s7-2-3.webp");   // "Pav Bhaji Pizza" gets the pizza photo
    expect((await request(app).get("/api/recipes/221")).body.image).toBeNull();                          // no matching photo -> "No Food Pic"
    expect((await request(app).get("/api/recipes/5")).body.image).toBe("/dishes/5.webp");
  });
  test("recipes have an Arabic title and can be searched in Arabic", async () => {
    const res = await request(app).get("/api/recipes").query({ q: "بيتزا" });
    expect(res.body.total).toBeGreaterThan(0);
    expect(res.body.items[0].title_ar).toContain("بيتزا");
  });
  test("recipe detail includes steps and image", async () => {
    const res = await request(app).get("/api/recipes/1");
    expect(res.body.image).toBe("/dishes/1.webp");
    expect(res.body.steps.length).toBeGreaterThan(0);
  });
  test("a normal user's recipe waits for approval, then moderator approves", async () => {
    const user = await asUser();
    const created = await user.post("/api/recipes").field("title", "Test Toast").field("ingredients", "bread\nbutter").field("steps", "Toast it");
    expect(created.status).toBe(201);
    expect(created.body.status).toBe("pending");
    expect((await request(app).get(`/api/recipes/${created.body.id}`)).status).toBe(404); // hidden from the public
    const mod = await asMod();
    expect((await mod.patch(`/api/recipes/${created.body.id}/status`).send({ status: "approved" })).status).toBe(200);
    expect((await request(app).get(`/api/recipes/${created.body.id}`)).status).toBe(200);
  });
  test("normal user cannot approve or delete (role check)", async () => {
    const user = await asUser();
    expect((await user.patch("/api/recipes/1/status").send({ status: "approved" })).status).toBe(403);
    expect((await user.delete("/api/recipes/1")).status).toBe(403);
  });
  test("image upload is saved and its URL is stored", async () => {
    const user = await asUser();
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
    const res = await user.post("/api/recipes").field("title", "Photo Dish").field("ingredients", "egg\nsalt").field("steps", "Cook")
      .attach("image", png, { filename: "x.png", contentType: "image/png" });
    const detail = await user.get(`/api/recipes/${res.body.id}`);
    expect(detail.body.image).toMatch(/^\/uploads\/.+\.png$/);
  });
});

describe("finder (/recommend)", () => {
  // ML_URL points nowhere in tests, so this exercises the JavaScript fallback rule
  const find = async (ingredients) => (await request(app).post("/api/recommend").send({ ingredients })).body;
  test("a recipe you fully have comes first with nothing missing", async () => {
    const r = require("../../data/recipes.json").find((x) => x.keys.length >= 3);
    const body = await find(r.keys);
    expect(body.items.find((x) => x.id === r.id).missing).toEqual([]);
  });
  test("every result uses ALL picked ingredients and misses at most 1 thing", async () => {
    const items = (await find(["tomato", "onion", "garlic"])).items;
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.used).toEqual(["tomato", "onion", "garlic"]);
      expect(item.missing.length).toBeLessThanOrEqual(1);
    }
  });
  test("exact match is flagged exact", async () => {
    expect((await find(["tomato", "onion", "garlic"])).exact).toBe(true);
  });
  test("no exact match: suggests the closest recipes instead of nothing", async () => {
    const body = await find(["beef", "cinnamon", "tofu", "mango", "saffron"]);
    expect(body.exact).toBe(false);
    expect(body.items.length).toBeGreaterThan(0);
    expect(body.items.every((i) => i.used.length > 0)).toBe(true);
  });
  test("an ingredient that no recipe contains gives no results", async () => {
    expect((await find(["unobtainium"])).items).toEqual([]);
  });
  test("empty list is rejected", async () => {
    expect((await request(app).post("/api/recommend").send({ ingredients: [] })).status).toBe(400);
  });
});

describe("ingredient search", () => {
  test("finds ingredients from the CSV by part of the name", async () => {
    const res = await request(app).get("/api/ingredients").query({ q: "chilli" });
    expect(res.body.items.length).toBeGreaterThan(1);
    expect(res.body.items.every((i) => i.name.includes("chilli"))).toBe(true);
  });
});

describe("favorites + reviews", () => {
  test("favourites need login", async () => {
    expect((await request(app).get("/api/favorites")).status).toBe(401);
  });
  test("add and remove a favourite", async () => {
    const user = await asUser();
    await user.put("/api/favorites/5");
    expect((await user.get("/api/favorites")).body.items.map((r) => r.id)).toContain(5);
    await user.delete("/api/favorites/5");
    expect((await user.get("/api/favorites")).body.items.map((r) => r.id)).not.toContain(5);
  });
  test("one review per user: posting again edits it", async () => {
    const user = await asUser();
    await user.post("/api/recipes/2/reviews").send({ rating: 5, body: "Great" });
    await user.post("/api/recipes/2/reviews").send({ rating: 3, body: "Okay" });
    const reviews = (await request(app).get("/api/recipes/2")).body.reviews;
    expect(reviews).toHaveLength(1);
    expect(reviews[0].rating).toBe(3);
  });
  test("rating 9 is rejected", async () => {
    const user = await asUser();
    expect((await user.post("/api/recipes/2/reviews").send({ rating: 9 })).status).toBe(400);
  });
});

describe("admin", () => {
  test("stats are for staff only", async () => {
    expect((await (await asUser()).get("/api/admin/stats")).status).toBe(403);
    expect((await (await asMod()).get("/api/admin/stats")).body.totals.recipes).toBeGreaterThan(200);
  });
  test("only admin lists users and changes roles", async () => {
    expect((await (await asMod()).get("/api/admin/users")).status).toBe(403);
    const admin = await asAdmin();
    const users = (await admin.get("/api/admin/users")).body.items;
    const target = users.find((u) => u.email === "new@test.com");
    expect((await admin.patch(`/api/admin/users/${target.id}/role`).send({ role: "moderator" })).body.role).toBe("moderator");
  });
  test("background job: report is queued, the worker runs it, admin is notified", async () => {
    const admin = await asAdmin();
    const res = await admin.post("/api/admin/report");
    expect(res.status).toBe(202);
    expect(await runNextJob()).toBe(true);                     // the worker picks it up
    const note = (await admin.get("/api/notifications")).body.items[0];
    expect(note.text).toBe("Your report is ready");
    expect(note.link).toMatch(/\.csv$/);
  });
});
