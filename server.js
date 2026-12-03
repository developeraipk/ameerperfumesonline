/* eslint-disable @typescript-eslint/no-require-imports */
// server.js - Hostinger Node.js Web App Entry Point (fallback for custom startup file)
const next = require("next");
const http = require("http");

const port = parseInt(process.env.PORT, 10) || 3000;
const hostname = process.env.HOSTNAME || "0.0.0.0";
const dev = process.env.NODE_ENV !== "production";

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  http
    .createServer((req, res) => {
      handle(req, res);
    })
    .listen(port, hostname, (err) => {
      if (err) throw err;
      console.log(`> Ameer Perfumes ready on http://${hostname}:${port}`);
    });
});
