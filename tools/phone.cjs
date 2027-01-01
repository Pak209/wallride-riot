// Hands the built demo, and nothing else, to a phone in the same Wi-Fi:
//   npm run phone            builds, then prints the address to open
//   node tools/phone.cjs --local   only this computer (a simulator)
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
let made = 0,
  packed;
// Read again after a new build, so a reload on the phone is enough.
const game = () => {
  const at = fs.statSync(file).mtimeMs;
  if (at !== made) {
    packed = zlib.gzipSync(fs.readFileSync(file));
    made = at;
  }
  return packed;
};
http
  .createServer((req, res) => {
    if (req.url.split("?")[0] !== "/") return res.writeHead(404).end();
    res.writeHead(200, {
      "content-type": "text/html; charset=utf-8",
      "content-encoding": "gzip",
      "cache-control": "no-store",
    });
    res.end(req.method === "HEAD" ? undefined : game());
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
