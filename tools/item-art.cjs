// Draws the menu pictures of weapons and power-ups from models/items.glb. Run it
// again whenever those models or their paint change.
//   node tools/item-art.cjs OUTPUT_DIR
const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path"),
  launch = require("../test/browser.cjs");
const out = process.argv[2];
// items/ holds drawn pictures now, see tools/import-art.cjs.
if (!out) throw Error("Which folder should the pictures go to?");
(async () => {
  const code = require("esbuild").buildSync({
      entryPoints: [path.join(__dirname, "item-art.js")],
      bundle: true,
      write: false,
      format: "iife",
      loader: { ".glb": "binary" },
    }).outputFiles[0].text,
    browser = await launch(chromium);
  try {
    const page = await browser.newPage();
    page.on("pageerror", (e) => console.error(e.stack));
    await page.setContent("<!doctype html>");
    await page.addScriptTag({ content: code });
    fs.mkdirSync(out, { recursive: true });
    const all = await page.evaluate(() => drawItems(224));
    let size = 0;
    for (const [name, url] of Object.entries(all)) {
      const data = Buffer.from(url.split(",")[1], "base64");
      size += data.length;
      fs.writeFileSync(path.join(out, name + ".webp"), data);
    }
    console.log(Object.keys(all).length + " pictures, " + size + " bytes");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
