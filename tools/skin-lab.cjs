// Looks hard at the skaters: pictures of every pose from several sides, and how
// far the skin is stretched, squeezed and pushed into itself in each.
//   node tools/skin-lab.cjs OUTPUT_DIR [skater ids] [poses] [views]
//   node tools/skin-lab.cjs shots 2 bat,idle body:0,right:20:heat
// `poses` are names out of the game's pose library ("lib", all of them, is what
// it does unasked) or out of the range of motion in rom.js ("rom": all of
// those; "sway": what hangs loose, bent). A view is what to look at, the angle,
// how to draw it ("", "clay", "heat" or "bones") and the angle from above.
// NOPICS=1 only measures, NUMBERS=0 only draws, SIZE=800 draws larger.
// WEAR=mod:crown puts something on them, a kind and a name out of the catalog.
const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path"),
  launch = require("../test/browser.cjs");
const [, , out = "shots", ids = "0,1,2,3", poses = "lib", views = ""] =
    process.argv,
  { NOPICS, NUMBERS = "1", SIZE = "420", WEAR = "" } = process.env;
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
        page.on(
          "console",
          (m) => m.type() === "error" && console.log(m.text()),
        );
        await page.goto("file://" + path.resolve(page0));
        const all = await page.evaluate(
          (l) =>
            lab.ready.then(() =>
              l.flatMap((p) =>
                p === "rom"
                  ? Object.keys(lab.ROM)
                  : p === "sway"
                    ? Object.keys(lab.SWAYS)
                    : p === "lib"
                      ? Object.keys(lab.POSES)
                      : p,
              ),
            ),
          poses.split(","),
        );
        if (WEAR)
          await page.evaluate(
            ([id, w]) => lab.wear(id, ...w),
            [+id, WEAR.split(":")],
          );
        const sum = { long: 0, torn: 0, flat: 0, over: 0, shade: 0, pit: 0 },
          log = {};
        let thin = 1;
        for (const p of all) {
          if (NUMBERS === "1") {
            const s = (log[p] = await page.evaluate(
                ([i, p]) => lab.survey(i, p),
                [+id, p],
              )),
              pit = s.pits.reduce((a, b) => a + b),
              n = (x, w = 5) => x.toFixed(0).padStart(w);
            for (const k in sum) sum[k] += k === "pit" ? pit : s[k];
            thin = Math.min(thin, s.thin);
            console.log(
              id,
              p.padEnd(12),
              `long${n(s.long)} torn${n(s.torn, 4)} flat${n(s.flat)} over${n(s.over, 4)} shade${n(s.shade, 4)}`,
              `pits${s.pits.map((x) => n(x, 4)).join("")}`,
              `thin ${s.thin.toFixed(2)} ${s.thinAt.padEnd(13)}`,
              Object.entries(s.bent)
                .filter(([, [, w]]) => w > 1)
                .map(([k, [m, w]]) => `${k} ${m.toFixed(1)}/${w.toFixed(0)}`)
                .join(", "),
            );
          }
          if (NOPICS) continue;
          const see = await page.evaluate(
            (p) => (lab.ROM[p] ?? lab.SWAYS[p])?.see,
            p,
          );
          for (const v of (
            views ||
            (see
              ? [20, 110, 200].map((t) => `${see}:${t}`)
              : ["body:20", "body:200"]
            ).join()
          ).split(",")) {
            const [look, turn, mode = "", tilt = "7"] = v.split(":");
            const u = await page.evaluate(
              ([i, p, t, l, z, m, e]) => lab.draw(i, p, t, l, z, m, e),
              [+id, p, +turn, look || see || "body", +SIZE, mode, +tilt],
            );
            fs.writeFileSync(
              path.join(out, `${id}-${p}-${look || see}${turn}${mode}.jpg`),
              Buffer.from(u.split(",")[1], "base64"),
            );
          }
        }
        if (NUMBERS !== "1") return;
        fs.writeFileSync(
          path.join(out, `numbers-${id}.json`),
          JSON.stringify(log),
        );
        const { jumps, crossed } = await page.evaluate(
          (i) => lab.stray(i),
          +id,
        );
        console.log(
          "skater",
          id,
          `jumps ${jumps}, crossed ${crossed.toFixed(0)} cm2;`,
          "sum of cm2 over all poses:",
          Object.entries(sum)
            .map(([k, x]) => `${k} ${x.toFixed(0)}`)
            .join(", "),
          "thinnest",
          thin.toFixed(2),
        );
      }),
    );
  } finally {
    await b.close();
  }
})();
