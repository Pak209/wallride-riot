// Looks hard at the skaters: pictures of every pose from several sides, and how
// far the skin is stretched in each.
//   node tools/skin-lab.cjs OUTPUT_DIR [skater ids] [poses] [views]
//   node tools/skin-lab.cjs shots 2 bat,idle body:0,right:20
const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path"),
  launch = require("../test/browser.cjs");
const [, , out = "shots", ids = "0,1,2,3", poses = "", views = ""] =
  process.argv;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const code = require("esbuild").buildSync({
    entryPoints: [path.join(__dirname, "skin-lab.js")],
    bundle: true,
    write: false,
    define: { DEBUG: "true" },
    loader: { ".png": "dataurl", ".webp": "dataurl", ".glb": "binary" },
  }).outputFiles[0].text;
  const page0 = path.join(out, "lab.html");
  fs.writeFileSync(
    page0,
    "<canvas></canvas><script type=module>" +
      code.replace(/<\/script/g, "<\\/script") +
      "</script>",
  );
  const b = await launch(chromium);
  try {
    await Promise.all(
      ids.split(",").map(async (id) => {
        const page = await b.newPage();
        page.on("pageerror", (e) => console.log("error", e.stack));
        await page.goto("file://" + path.resolve(page0));
        await page.evaluate(() => lab.ready.then(() => 0));
        fs.writeFileSync(
          path.join(out, `poses-${id}.json`),
          JSON.stringify(await page.evaluate((i) => lab.bones(i), +id)),
        );
        const all = poses
            ? poses.split(",")
            : await page.evaluate(() => Object.keys(lab.POSES)),
          total = { bad: 0, awful: 0 };
        for (const p of all) {
          const s = await page.evaluate(
            ([i, p]) => lab.stretch(i, p),
            [+id, p],
          );
          total.bad += s.bad;
          total.awful += s.awful;
          if (!views || process.env.NUMBERS)
            console.log(
              id,
              p.padEnd(10),
              String(s.bad).padStart(5),
              String(s.awful).padStart(5),
              s.worst.toFixed(1),
              Object.entries(s.by)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .join(" "),
            );
          for (const v of (process.env.NOPICS
            ? ""
            : views || "body:20,body:200"
          )
            .split(",")
            .filter(Boolean)) {
            const [look, turn, hot] = v.split(":");
            const u = await page.evaluate(
              ([i, p, t, l, h]) => lab.draw(i, p, t, l, 420, h),
              [+id, p, +turn, look, hot === "heat"],
            );
            fs.writeFileSync(
              path.join(out, `${id}-${p}-${look}${turn}${hot || ""}.jpg`),
              Buffer.from(u.split(",")[1], "base64"),
            );
          }
        }
        console.log(
          "skater",
          id,
          "stretched edges",
          total.bad,
          "torn",
          total.awful,
        );
      }),
    );
  } finally {
    await b.close();
  }
})();
