// Hands the built demo to a phone in the same Wi-Fi, and runs quick matches for
// everybody who has opened it (server/rooms.js):
//   npm run phone            builds, then prints the address to open
//   node tools/phone.cjs --local   only this computer (a simulator)
// /test?others=20 opens the test build instead (npm run build -- --debug), which
// measures how many skaters the phone can draw; what it sends back is printed.
const http = require("http"),
  fs = require("fs"),
  os = require("os"),
  path = require("path"),
  zlib = require("zlib");
const file = path.join(__dirname, "..", "Wallride-Riot-Demo.html"),
  local = process.argv.includes("--local"),
  port = +process.env.PORT || 8080;
if (!fs.existsSync(file)) {
  console.error("No demo yet: run `npm run build` first.");
  process.exit(1);
}
// Read again after a new build, so a reload on the phone is enough.
const packed = {};
const game = (file) => {
  const at = fs.statSync(file).mtimeMs,
    old = packed[file];
  if (old?.at === at) return old.data;
  return (packed[file] = { at, data: zlib.gzipSync(fs.readFileSync(file)) })
    .data;
};
const test = path.join(__dirname, "..", "Wallride-Riot-Debug.html");
let quick = null; // the rooms, once they are loaded
const server = http
  .createServer((req, res) => {
    const url = req.url.split("?")[0];
    if (url === "/online" && req.method === "POST") {
      let text = "";
      req.on("data", (d) => {
        if ((text += d).length > 500) req.destroy();
      });
      req.on("end", () => {
        let pass = {};
        try {
          pass = JSON.parse(text) || {};
        } catch {}
        if (!quick) return res.writeHead(503).end();
        res.writeHead(200, {
          "content-type": "application/json",
          "cache-control": "no-store",
        });
        res.end(JSON.stringify(quick.about(pass)));
      });
      return;
    }
    if (url === "/report" && req.method === "POST") {
      let text = "";
      req.on("data", (d) => {
        if ((text += d).length > 5000) req.destroy();
      });
      req.on("end", () => {
        // One line, and nothing in it that could steer a terminal.
        console.log("Report:", text.replace(/[^\x20-\x7e]/g, " "));
        res.writeHead(204).end();
      });
      return;
    }
    const from = url === "/" ? file : url === "/test" ? test : null;
    if (!from || !fs.existsSync(from)) return res.writeHead(404).end();
    res.writeHead(200, {
      "content-type": "text/html; charset=utf-8",
      "content-encoding": "gzip",
      "cache-control": "no-store",
    });
    res.end(req.method === "HEAD" ? undefined : game(from));
  })
  .on("error", (e) => {
    console.error(
      e.code === "EADDRINUSE"
        ? `Port ${port} is taken: try PORT=8090 npm run phone`
        : e.message,
    );
    process.exit(1);
  })
  .listen(port, local ? "127.0.0.1" : "0.0.0.0", () => {
    const homes = local
      ? ["localhost"]
      : Object.values(os.networkInterfaces())
          .flat()
          .filter((n) => n.family === "IPv4" && !n.internal)
          .map((n) => n.address);
    for (const h of homes)
      console.log(`Open on the phone: http://${h}:${port}`);
    console.log("Same Wi-Fi, phone held sideways. Ctrl+C stops it.");
  });
import("../server/rooms.js").then(({ online }) => {
  quick = online(server, { log: console.log });
});
