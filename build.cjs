const fs = require("fs");
const debug = process.argv.includes("--debug");
// `--out FILE` writes somewhere else, so two builds can run at once.
const out = process.argv.indexOf("--out");
// Where the game server is, for pages that do not come from it, as the app.
const server = process.env.SERVER ? new URL(process.env.SERVER).origin : "";
if (server && !server.startsWith("https:") && !debug)
  throw Error(
    "SERVER must begin with https://, the iPhone allows nothing else",
  );
const code = require("esbuild").buildSync({
  entryPoints: ["game.js"],
  bundle: true,
  write: false,
  minify: true,
  define: { DEBUG: String(debug), SERVER: JSON.stringify(server) },
  loader: {
    ".png": "dataurl",
    ".webp": "dataurl",
    ".glb": "binary",
    ".m4a": "binary",
    ".css": "text",
  },
}).outputFiles[0].text;
const data = (path, type) =>
  "data:" + type + ";base64," + fs.readFileSync(path).toString("base64");
// The name comes from src/core/name.js, also for the iPhone's home screen.
import("./src/core/name.js").then(({ NAME }) => {
  const plist = "ios/Info.plist",
    was = fs.readFileSync(plist, "utf8"),
    now = was.replace(
      /(<key>CFBundleDisplayName<\/key><string>)[^<]*/,
      (_, head) => head + NAME,
    );
  if (now !== was) fs.writeFileSync(plist, now);
  fs.writeFileSync(
    out > 0
      ? process.argv[out + 1]
      : debug
        ? "Wallride-Riot-Debug.html"
        : "Wallride-Riot-Demo.html",
    fs
      .readFileSync("index.html", "utf8")
      .replace("GAMENAME", NAME)
      .replace(
        "FONT",
        data(
          "node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff2",
          "font/woff2",
        ),
      )
      .replace(
        "PLATEFACE",
        data(
          "node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-600-italic.woff2",
          "font/woff2",
        ),
      )
      .replace("POSTER", data("poster.webp", "image/webp"))
      .replace("GAMECODE", () => code),
  );
});
