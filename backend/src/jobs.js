// Background job queue: slow work (the CSV report) runs outside the web request.
// A job is a row in the "jobs" table. A worker checks the table every 3 seconds and runs queued jobs.
const fs = require("fs");
const path = require("path");
const { query } = require("./db");
const config = require("./config");
const { notify } = require("./realtime");

const handlers = {
  async report() {
    const rows = await query(
      `SELECT r.title, r.cuisine, r.diet, r.rating,
              (SELECT count(*) FROM favorites f WHERE f.recipe_id=r.id) AS favorites
       FROM recipes r WHERE status='approved' ORDER BY favorites DESC, r.rating DESC LIMIT 50`);
    const csv = ["title,cuisine,diet,rating,favorites", ...rows.map((r) => `"${r.title}",${r.cuisine},${r.diet},${r.rating},${r.favorites}`)].join("\n");
    fs.mkdirSync(path.join(config.uploadDir, "reports"), { recursive: true });
    const file = `report-${Date.now()}.csv`;
    fs.writeFileSync(path.join(config.uploadDir, "reports", file), csv);
    return { url: `/uploads/reports/${file}`, rows: rows.length };
  },
};

const enqueue = async (type, userId) =>
  (await query("INSERT INTO jobs(type,requested_by) VALUES ($1,$2) RETURNING *", [type, userId]))[0];

async function runNextJob() {
  // the UPDATE ... RETURNING claims one job so two workers never take the same one
  const [job] = await query(
    `UPDATE jobs SET status='running', attempts=attempts+1
     WHERE id = (SELECT id FROM jobs WHERE status='queued' ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED) RETURNING *`);
  if (!job) return false;
  try {
    const result = await handlers[job.type]();
    await query("UPDATE jobs SET status='done', result=$2 WHERE id=$1", [job.id, result]);
    if (job.requested_by) await notify(job.requested_by, "Your report is ready", result.url);
  } catch (e) {
    // retry up to 3 times, then give up
    await query("UPDATE jobs SET status=$2, result=$3 WHERE id=$1", [job.id, job.attempts >= 3 ? "failed" : "queued", { error: e.message }]);
  }
  return true;
}

const startWorker = () => setInterval(() => runNextJob().catch(console.error), 3000).unref();

module.exports = { enqueue, runNextJob, startWorker };
