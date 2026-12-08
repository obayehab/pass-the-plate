const router = require("express").Router();
const bcrypt = require("bcryptjs");
const { z } = require("zod");
const { query } = require("./db");
const { COOKIE, setLoginCookie } = require("./auth");

// zod checks the shape of the incoming data before we touch the database
const registerSchema = z.object({ name: z.string().trim().min(2).max(60), email: z.string().trim().toLowerCase().email(), password: z.string().min(8).max(100) });
const loginSchema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) });

router.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Check your name, email and password (8+ characters)" });
  const { name, email, password } = parsed.data;
  if ((await query("SELECT 1 FROM users WHERE email=$1", [email])).length) return res.status(409).json({ error: "That email is already registered" });
  const [user] = await query("INSERT INTO users(name,email,password_hash) VALUES ($1,$2,$3) RETURNING id,name,email,role", [name, email, bcrypt.hashSync(password, 10)]);
  setLoginCookie(res, user);
  res.status(201).json(user);
});

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Enter your email and password" });
  const [user] = await query("SELECT * FROM users WHERE email=$1", [parsed.data.email]);
  // same message for "no such email" and "wrong password" so attackers cannot find out which emails exist
  if (!user || !bcrypt.compareSync(parsed.data.password, user.password_hash)) return res.status(401).json({ error: "Wrong email or password" });
  setLoginCookie(res, user);
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
});

router.post("/logout", (_req, res) => { res.clearCookie(COOKIE); res.status(204).end(); });

router.get("/me", (req, res) => res.json(req.user || null));

module.exports = router;
