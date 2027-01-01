// The Trick Jam in a real browser: from its marker in town, tricks by keys, the
// tank running dry, the end and the best score. SHOTS=folder keeps pictures.
const { chromium } = require("playwright"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./browser.cjs");
(async () => {
  const browser = await launch(chromium);
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const read = (f, x) => page.evaluate(f, x),
      reach = (f, why, timeout = 20000) =>
        page
          .waitForFunction(f, null, { timeout, polling: 16 })
          .catch(() => assert.fail(why)),
      shot = (name) =>
        process.env.SHOTS &&
        page.screenshot({
          path: path.join(process.env.SHOTS, name + ".jpg"),
          quality: 85,
          type: "jpeg",
        });
    await page.goto(
      "file://" + path.resolve(__dirname, "../Wallride-Riot-Debug.html"),
    );
    await read(() => riot.modelsReady.then(() => 0));
    await read(() => {
      riot.save.lesson = 2;
      riot.save.town.seen = 1;
      riot.openTown("jam");
    });
    await reach(() => riot.script?.near?.id === "jam", "at the marker");
    await shot("jam-place");
    await page.keyboard.press("e");
    await reach(() => riot.state === "talk", "Dez says what it is");
    await shot("jam-talk");
    // The first press ends the writing, the button then starts it.
    await page.keyboard.press("Enter");
    await page.getByText("Start the jam").click({ timeout: 9000 });
    await reach(
      () => riot.script?.jam && riot.state === "play",
      "the jam runs",
    );
    // A hop and a flip by keys alone.
    await read(() => {
      window.seen = new Set();
      const tick = riot.sim.tick.bind(riot.sim);
      riot.sim.tick = (dt) => {
        tick(dt);
        if (riot.player.stunt) seen.add(riot.player.stunt);
        riot.player.chain > 0 && seen.add("chain");
        riot.player.dry && seen.add("dry");
      };
      // Open ground straight ahead.
      Object.assign(riot.player, { x: 0, z: -8, y: 0, yaw: 0, mode: "ground" });
    });
    await page.keyboard.down("w");
    await page.keyboard.press("b");
    await reach(() => seen.has(2), "a front flip");
    await reach(() => seen.has("chain"), "landed, and counted");
    await page.keyboard.up("w");
    // Held, the rocket empties its tank.
    await read(() => (riot.player.fuel = 8));
    await page.keyboard.down("w");
    await page.keyboard.down("Shift");
    await reach(() => seen.has("dry"), "the tank runs dry");
    await shot("jam-dry");
    await page.keyboard.up("Shift");
    await page.keyboard.up("w");
    // High up, several in a row.
    await read(() =>
      Object.assign(riot.player, { x: 0, z: -8, y: 28, vy: 6, mode: "air" }),
    );
    for (const k of ["a", "s", "d"]) {
      await page.keyboard.down(k);
      await page.keyboard.press("b");
      await page.waitForTimeout(330);
      if (k === "s") await shot("jam-air");
      await page.waitForTimeout(250);
      await page.keyboard.up(k);
    }
    await reach(() => seen.has(3) && seen.has(4) && seen.has(5), "all three");
    await shot("jam-play");
    await read(() => {
      riot.player.tally.trick = 1e6;
      riot.player.score = 1e6;
      riot.script.clock = 0.2;
    });
    await reach(() => riot.state === "result", "it ends");
    await page.waitForTimeout(900);
    await shot("jam-end");
    assert.match(await page.textContent("h1"), /Jam.*won/i);
    const best = await read(() => riot.save.jam);
    assert.ok(Object.values(best)[0] >= 1e6, "kept as the best one");
    await page.click("#play");
    await reach(() => riot.script?.jam && riot.state === "play", "once more");
    assert.deepEqual(errors, []);
    console.log(
      "Trick Jam: marker, talk, tricks, dry tank, chain, end, best score and once more passed",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
