// node tools/city-shots.cjs OUT.jpg name:x,z,yaw[,y] ...   views of the town at phone
// size from the debug build, and what each costs to draw. HUD=1 keeps the
// display, MAP=1 opens the map as well.
const R = process.cwd() + "/";
const { chromium } = require(R + "node_modules/playwright"),
  launch = require(R + "test/browser.cjs"),
  fs = require("fs");
const [, , out, ...views] = process.argv;
(async () => {
  const b = await launch(chromium),
    page = await b.newPage({
      viewport: { width: 874, height: 402 },
      deviceScaleFactor: 1.6,
    });
  page.on("pageerror", (e) => console.log("ERR", e.stack.slice(0, 900)));
  page.on(
    "console",
    (m) => m.type() === "error" && console.log("CON", m.text().slice(0, 300)),
  );
  await page.goto("file://" + R + "Wallride-Riot-Debug.html");
  await page.evaluate(() => riot.modelsReady);
  const t0 = Date.now();
  await page.evaluate(() => {
    riot.save.lesson = 2;
    riot.save.town.seen = 1;
    riot.openTown();
  });
  await page.waitForTimeout(600);
  console.log("open ms", Date.now() - t0 - 600);
  if (!process.env.HUD)
    await page.addStyleTag({ content: "#hud,#touch{display:none!important}" });
  const pics = [];
  if (process.env.MAP) await page.evaluate(() => (riot.radar.wide = true));
  // LENS=1: name:x,y,z,tx,ty,tz, a lens anywhere that looks at a point, with
  // the skater put under it.
  if (process.env.LENS)
    await page.evaluate(() => {
      const r = riot.renderer,
        draw = r.render.bind(r);
      r.render = (scene, c) => {
        const q = window.lens;
        if (q && c === riot.camera) {
          c.position.set(q[0], q[1], q[2]);
          c.lookAt(q[3], q[4], q[5]);
          c.updateMatrixWorld();
        }
        return draw(scene, c);
      };
    });
  for (let v of views) {
    if (process.env.LENS) {
      const [n, c] = v.split(":"),
        q = c.split(",").map(Number);
      await page.evaluate((q) => (window.lens = q), q);
      const yaw = Math.atan2(q[3] - q[0], q[5] - q[2]);
      v = `${n}:${q[0]},${q[2]},${yaw}`;
    }
    const [n, c] = v.split(":"),
      [x, z, yaw, y = 0] = c.split(",").map(Number);
    await page.evaluate(
      ([x, z, yaw, y]) => {
        const p = riot.player;
        Object.assign(p, {
          x,
          z,
          y,
          yaw,
          vx: 0,
          vz: 0,
          vy: 0,
          speed: 0,
          px: x,
          py: y,
          pz: z,
          mode: y ? "air" : "ground",
        });
        riot.chase.yaw = yaw;
      },
      [x, z, yaw, y],
    );
    await page.waitForTimeout(1300);
    const i = await page.evaluate(
      () =>
        new Promise((r) => {
          let n = 0,
            t = performance.now(),
            d = 0,
            q = 0;
          const f = () => {
            const i = riot.renderer.info.render;
            d = Math.max(d, i.calls);
            q = Math.max(q, i.triangles);
            if (++n < 30) requestAnimationFrame(f);
            else r([d, q, ((performance.now() - t) / 30).toFixed(1)]);
          };
          requestAnimationFrame(f);
        }),
    );
    console.log(n.padEnd(14), "calls", i[0], "triangles", i[1], "ms", i[2]);
    const s = await page.screenshot({ type: "jpeg", quality: 88 });
    pics.push(s.toString("base64"));
  }
  await page.close().catch(() => {});
  const P = await b.newPage();
  await P.setViewportSize({
    width: 1500,
    height: 345 * Math.ceil(pics.length / 2),
  });
  await P.setContent(
    `<body style="margin:0;display:flex;flex-wrap:wrap;background:#000">` +
      pics
        .map(
          (s) => `<img style="width:750px" src="data:image/jpeg;base64,${s}">`,
        )
        .join(""),
  );
  await P.waitForTimeout(300);
  await P.screenshot({ path: out, type: "jpeg", quality: 88, fullPage: true });
  await b.close();
})();
