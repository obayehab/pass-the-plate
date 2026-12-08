const http = require("http");
const app = require("./app");
const config = require("./config");
const { attachWebSocket } = require("./realtime");
const { startWorker } = require("./jobs");

const server = http.createServer(app);
attachWebSocket(server);   // WebSocket lives on the same port as the API
startWorker();             // background jobs
server.listen(config.port, () => console.log(`API on http://localhost:${config.port}`));
