// Visual playtest: stages key moments in the debug build and saves pictures.
// node build.cjs --debug && node test/shots.cjs OUTPUT_DIR
const { chromium } = require("playwright"),
  path = require("path"),
  launch = require("./browser.cjs");
const out = process.argv[2] || "shots";
require("fs").mkdirSync(out, { recursive: true });
(async () => {
  const b = await launch(chromium),
    page = await b.newPage({ viewport: { width: 1100, height: 650 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("file://" + path.resolve("Wallride-Riot-Debug.html"));
  await page.evaluate(() => riot.modelsReady);
  const go = async (id, training) => {
    await page.evaluate(
      ([i, t]) => {
        document.querySelector("select").value = i;
        riot.start(t);
      },
      [id, training],
    );
  };
  const key = (k, d = true) => page.keyboard[d ? "down" : "up"](k);
  const place = (o) =>
    page.evaluate((o) => {
      const p = riot.player;
      Object.assign(p, o);
      if (o.speed)
        ((p.vx = Math.sin(p.yaw) * o.speed),
          (p.vz = Math.cos(p.yaw) * o.speed));
      ((p.px = p.x), (p.py = p.y), (p.pz = p.z), (riot.chase.yaw = p.yaw));
    }, o);
  const until = (f) =>
    page
      .waitForFunction(f, null, { timeout: 4000, polling: 16 })
      .catch(() => console.log("missed", String(f)));
  const snap = (n) => page.screenshot({ path: path.join(out, n + ".png") });
  const wait = (n) => page.waitForTimeout(n);
  await go(0, true);
  await key("w");
  await place({ x: 6, z: -14, yaw: 0.05, speed: 14 });
  await wait(450);
  await snap("01-skate");
  await key("Shift");
  await wait(700);
  await snap("02-boost");
  await key("a");
  await wait(260);
  await snap("03-carve");
  await key("a", false);
  await key("Shift", false);
  await place({ x: -6, z: -12, yaw: 0, speed: 18 });
  await key("s");
  await key("d");
  await wait(420);
  await snap("04-slide");
  await key("s", false);
  await key("d", false);
  await place({
    x: (await page.evaluate(() => riot.limit)) - 0.5,
    z: -20,
    yaw: 0,
    speed: 16,
    y: 0,
    mode: "ground",
  });
  await key("Space");
  await wait(420);
  await snap("05-wallride");
  await key("Space", false);
  await wait(220);
  await snap("06-kick");
  await place({
    x: (await page.evaluate(() => riot.limit)) - 4,
    z: -22,
    yaw: 1.57,
    speed: 22,
    y: 0,
    mode: "ground",
  });
  await key("Shift");
  await wait(420);
  await snap("07-climb");
  await key("Shift", false);
  await place({ x: 10, z: -9, yaw: 0, speed: 15, y: 0, mode: "ground" });
  await wait(420);
  await snap("08-grind");
  await place({ x: 30, z: 0, y: 5.3, vy: -1, yaw: 0, speed: 16, mode: "air" });
  await wait(420);
  await snap("09-coping");
  await wait(700);
  await snap("10-line");
  await place({ x: 25, z: -14, yaw: 0, speed: 19, y: 0, mode: "ground" });
  await wait(720);
  await snap("11-ramp");
  for (const [i, n] of [
    [0, "12-kiri"],
    [1, "13-bo"],
    [2, "14-juno"],
    [3, "15-vale"],
  ]) {
    await go(i, true);
    await place({ x: 0, z: -8.5, yaw: 0, speed: 8 });
    await page.keyboard.press("z");
    await until(() => riot.player.combo >= 1);
    await wait(20);
    if (!i) await snap(n + "-1");
    await page.keyboard.press("z");
    await until(() => riot.player.combo >= 2);
    await page.keyboard.press("z");
    await until(() => riot.player.combo >= 3);
    await wait(30);
    await snap(n + "-3");
    await wait(900);
    await place({
      x: 0,
      z: -8,
      y: 0,
      yaw: 0,
      speed: 8,
      mode: "ground",
      power: 100,
    });
    await page.keyboard.press("r");
    await wait(230);
    await snap(n + "-sig");
  }
  await go(0, true);
  await place({ x: 0, z: -7.5, yaw: 0, speed: 5 });
  await key("x");
  await wait(420);
  await snap("16-charge");
  await key("x", false);
  await until(() => riot.player.combo >= 1);
  await snap("17-heavy");
  await go(1, true);
  await place({ x: 0, z: -8.5, yaw: 0, speed: 6, gear: "BAT", uses: 8 });
  await page.keyboard.press("e");
  await until(() => riot.player.combo >= 1);
  await snap("18-bat");
  await go(0, true);
  await place({ x: 27.6, z: 19, yaw: -1.57, speed: 0 });
  await wait(250);
  await snap("20-tight");
  await go(3, false);
  await page.evaluate(() => (riot.player.bot = true));
  for (const n of [1, 2, 3, 4, 5, 6]) {
    await wait(1100);
    await snap("2" + n + "-match");
  }
  console.log(errors.length ? errors.slice(0, 4).join("\n") : "no page errors");
  const perf = await page.evaluate(
    () =>
      new Promise((ok) => {
        let n = 0,
          t0 = performance.now(),
          worst = 0,
          last = t0;
        const f = (t) => {
          worst = Math.max(worst, t - last);
          last = t;
          ++n < 240
            ? requestAnimationFrame(f)
            : ok({
                fps: (n * 1000) / (performance.now() - t0),
                worst,
                ...riot.renderer.info.render,
              });
        };
        requestAnimationFrame(f);
      }),
  );
  console.log(JSON.stringify(perf));
  await b.close();
})();
