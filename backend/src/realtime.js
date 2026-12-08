// WebSocket notifications: the server pushes a message to the browser the moment something happens.
const { WebSocketServer } = require("ws");
const jwt = require("jsonwebtoken");
const { query } = require("./db");
const config = require("./config");

const sockets = new Map(); // userId -> Set of open connections

function attachWebSocket(server) {
  const wss = new WebSocketServer({ server, path: "/ws" });
  wss.on("connection", (ws, req) => {
    try {
      const token = /token=([^;]+)/.exec(req.headers.cookie || "")[1]; // same HTTP-only cookie as the API
      const { id } = jwt.verify(token, config.jwtSecret);
      if (!sockets.has(id)) sockets.set(id, new Set());
      sockets.get(id).add(ws);
      ws.on("close", () => sockets.get(id).delete(ws));
    } catch { ws.close(); }
  });
}

// Save a notification in the database AND push it live if the user is online.
async function notify(userId, text, link = null) {
  const [row] = await query("INSERT INTO notifications(user_id,text,link) VALUES ($1,$2,$3) RETURNING *", [userId, text, link]);
  for (const ws of sockets.get(userId) || []) ws.send(JSON.stringify(row));
}

async function notifyStaff(text, link) {
  for (const u of await query("SELECT id FROM users WHERE role IN ('moderator','admin')")) await notify(u.id, text, link);
}

module.exports = { attachWebSocket, notify, notifyStaff };
