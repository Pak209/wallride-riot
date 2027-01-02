// Draws the menu pictures of weapons and power-ups from models/items.glb. Run it
// again whenever those models or their paint change.
//   node tools/item-art.cjs             into items/, inked like the drawn pictures
//   node tools/item-art.cjs FOLDER      into another folder, to look at first
//   node tools/item-art.cjs FOLDER 1    with a light edge instead, like stickers
const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path"),
  launch = require("../test/browser.cjs");
const own = path.join(__dirname, "../items"),
  out = process.argv[2] || own,
  plain = !!process.argv[3];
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
    const all = await page.evaluate(
      (ink) => drawItems(224, null, null, ink),
      !plain,
    );
    let size = 0;
    for (const [name, url] of Object.entries(all)) {
      const data = Buffer.from(url.split(",")[1], "base64");
      size += data.length;
      fs.writeFileSync(path.join(out, name + ".webp"), data);
    }
    // test/items.test.js looks whether the models are still the same.
    if (out === own)
      fs.writeFileSync(
        path.join(own, "made-from.json"),
        JSON.stringify({
          "items.glb": require("crypto")
            .createHash("sha256")
            .update(
              fs.readFileSync(path.join(__dirname, "../models/items.glb")),
            )
            .digest("hex"),
        }) + "\n",
      );
    console.log(Object.keys(all).length + " pictures, " + size + " bytes");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
