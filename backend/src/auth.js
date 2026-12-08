// Login state lives in a JWT stored in an HTTP-only cookie (JavaScript in the browser cannot read it -> safe from XSS theft).
const jwt = require("jsonwebtoken");
const { query } = require("./db");
const config = require("./config");

const COOKIE = "token";

function setLoginCookie(res, user) {
  const token = jwt.sign({ id: user.id }, config.jwtSecret, { expiresIn: "7d" });
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.COOKIE_SECURE === "true" || (config.production && process.env.COOKIE_SECURE !== "false"), maxAge: 7 * 864e5 });
}

// Reads the cookie and puts the user on req.user (or leaves it empty for guests).
async function loadUser(req, _res, next) {
  try {
    const { id } = jwt.verify(req.cookies[COOKIE], config.jwtSecret);
    req.user = (await query("SELECT id,name,email,role FROM users WHERE id=$1", [id]))[0];
  } catch { /* no cookie or bad token = guest */ }
  next();
}

const requireLogin = (req, res, next) => (req.user ? next() : res.status(401).json({ error: "Please sign in" }));

// requireRole("admin") or requireRole("moderator","admin")
const requireRole = (...roles) => (req, res, next) =>
  !req.user ? res.status(401).json({ error: "Please sign in" })
  : roles.includes(req.user.role) ? next() : res.status(403).json({ error: "You are not allowed to do this" });

module.exports = { COOKIE, setLoginCookie, loadUser, requireLogin, requireRole };
