// The game server on the internet: the page, the shared town and quick matches.
// server/HOSTING.md says how to set it up. Everything comes from the environment:
//   PORT=8080  HOST=0.0.0.0
//   ORIGINS=wallride://game      other pages that may use it, with commas: the app
//   PROXIED=1                    behind a proxy of ours that adds X-Forwarded-For
//   ROOMS=6  LINES=32  EACH=16   matches at once, people, and people from one address
//                                (phones of one provider can share an address)
import http from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { online } from "./rooms.js";
const env = process.env,
  many = (v, d) => (Number.isInteger(+v) && +v > 0 ? +v : d),
  file = new URL("../Wallride-Riot-Demo.html", import.meta.url),
  log = (text) => console.log(new Date().toISOString().slice(0, 19), text);
// Without the page it serves the app alone.
const page = existsSync(file)
    ? gzipSync(readFileSync(file), { level: 9 })
    : null,
  tag = '"' + Date.now().toString(36) + '"';
const server = http.createServer((req, res) => {
  const url = req.url.split("?")[0],
    get = req.method === "GET" || req.method === "HEAD";
  if (url === "/online" && req.method === "POST") return play.answer(req, res);
  if (url === "/health" && get) return res.writeHead(200).end("ok");
  if (url !== "/" || !get || !page) return res.writeHead(404).end();
  const head = {
    etag: tag,
    "cache-control": "no-cache",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
  };
  if (req.headers["if-none-match"] === tag)
    return res.writeHead(304, head).end();
  res.writeHead(200, {
    ...head,
    "content-type": "text/html; charset=utf-8",
    "content-encoding": "gzip",
    "content-length": page.length,
  });
  res.end(req.method === "HEAD" ? undefined : page);
});
// Whoever sends a request slowly does not hold it open for ever.
server.headersTimeout = 10000;
server.requestTimeout = 15000;
const play = online(server, {
  log,
  origins: (env.ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  proxied: env.PROXIED === "1",
  limits: {
    rooms: many(env.ROOMS, 6),
    lines: many(env.LINES, 32),
    each: many(env.EACH, 16),
  },
});
server.listen(many(env.PORT, 8080), env.HOST || "0.0.0.0", () =>
  log(
    "Open on port " +
      server.address().port +
      (page ? "" : ", without the page"),
  ),
);
for (const s of ["SIGTERM", "SIGINT"])
  process.once(s, async () => {
    log("Closing");
    server.close();
    await play.close();
    process.exit(0);
  });
