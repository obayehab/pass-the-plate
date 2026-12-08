// Builds the Express app (server.js starts it, the tests import it).
require("express-async-errors");           // lets us use async route handlers without try/catch everywhere
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const multer = require("multer");
const fs = require("fs");
const config = require("./config");
const { pool } = require("./db");
const { loadUser } = require("./auth");

const app = express();
fs.mkdirSync(config.uploadDir, { recursive: true });

app.set("trust proxy", 1);                                           // we sit behind Render/nginx
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: { directives: { ...helmet.contentSecurityPolicy.getDefaultDirectives(), "upgrade-insecure-requests": null } }, // keep http://localhost working
})); // safe HTTP headers
app.use(cors({ origin: config.corsOrigins, credentials: true }));    // only our own website may call the API
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// rate limiting: max 300 requests / 15 min per IP, and only 20 login attempts
const limit = (max) => rateLimit({ windowMs: 15 * 60 * 1000, max, skip: () => process.env.NODE_ENV === "test" });
app.use("/api", limit(300));
app.use("/api/auth/login", limit(20));
app.use("/api/auth/register", limit(20));

app.use("/uploads", express.static(config.uploadDir));
app.use("/api", loadUser);

app.get("/api/health", async (_req, res) => {
  try { await pool.query("SELECT 1"); res.json({ status: "ok" }); }
  catch { res.status(503).json({ status: "database down" }); }
});
app.get("/api/openapi.json", (_req, res) => res.sendFile(require("path").join(__dirname, "openapi.json")));

app.use("/api/auth", require("./routes-auth"));
app.use("/api/recipes", require("./routes-recipes"));
app.use("/api", require("./routes-extras"));

// in production the same server also serves the built React site (so cookies and WebSockets are same-origin)
const dist = require("path").join(__dirname, "../../frontend/dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api|uploads|ws).*/, (_req, res) => res.sendFile(require("path").join(dist, "index.html")));
}

app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

// one place that turns every error into JSON (no stack traces for the user)
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) return res.status(400).json({ error: "Image must be under 2 MB" });
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

module.exports = app;
