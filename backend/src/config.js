// All settings come from environment variables, with safe defaults for local development.
const production = process.env.NODE_ENV === "production";
if (production && !process.env.JWT_SECRET) throw new Error("JWT_SECRET is required in production");

module.exports = {
  production,
  port: process.env.PORT || 4000,
  jwtSecret: process.env.JWT_SECRET || "dev-only-secret",
  corsOrigins: (process.env.CORS_ORIGINS || "http://localhost:5173").split(","),
  mlUrl: process.env.ML_URL || "http://localhost:8001",
  uploadDir: process.env.UPLOAD_DIR || "uploads",
};
