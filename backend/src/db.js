// One shared connection pool to PostgreSQL.
const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgres://postgres@localhost:5433/ptp_simple",
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : undefined, // Neon needs SSL
});

// query(sql, [values]) -> rows.  Values are sent separately ($1, $2 ...) so SQL injection is impossible.
const query = async (sql, values) => (await pool.query(sql, values)).rows;

module.exports = { pool, query };
