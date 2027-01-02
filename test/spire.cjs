// A new skater at the foot of a tower, by keys alone: the wall throws them off,
// three different tricks give Lift, Lift goes up, and the top pays.
const assert = require("node:assert/strict"),
  path = require("node:path"),
  { chromium } = require("playwright"),
  launch = require("./browser.cjs");
(async () => {
  const browser = await launch(chromium),
    errors = [];
  try {
    const page = await browser.newPage({
      viewport: { width: 874, height: 402 },
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      "file://" + path.join(__dirname, "..", "Wallride-Riot-Debug.html"),
    );
    const read = (f, x) => page.evaluate(f, x),
      reach = (f, what) =>
        page.waitForFunction(f, null, { timeout: 20000 }).catch(() => {
          throw new Error("not reached: " + what);
        }),
      keys = page.keyboard,
      put = (o) =>
        read((o) => {
          const p = riot.player;
          Object.assign(p, { vx: 0, vz: 0, vy: 0, mode: "ground" }, o);
          [p.px, p.py, p.pz] = [p.x, p.y, p.z];
          riot.chase.yaw = p.yaw;
        }, o),
      // The corner of the first terrace of the Needle, facing its wall.
      foot = { x: 36.5, y: 9, z: 181, yaw: Math.PI, vz: -8 };
    await read(() => riot.modelsReady.then(() => 0));
    await read(() => {
      riot.save.lesson = 2;
      riot.save.town.seen = 1;
      riot.openTown();
    });
    await reach(() => riot.state === "play" && riot.script.town, "the town");
    assert.ok(
      await read(() => Object.values(riot.player.can).every((v) => !v)),
      "a new skater has none of the moves",
    );
    await put(foot);
    await keys.down("w");
    await keys.down("Space");
    await reach(() => riot.player.mode === "wall", "a short ride");
    await reach(
      () => /Long wall ride/i.test(document.querySelector("#msg").textContent),
      "why it was short",
    );
    assert.ok(await read(() => riot.player.y < 15), "not up");
    await keys.up("Space");
    // Hops with a different trick each, on the avenue.
    await put({ x: 0, y: 0, z: 100, yaw: 0, vz: 10 });
    for (const [k, n] of [
      ["a", 1],
      ["s", 2],
      ["w", 3],
    ]) {
      await keys.up("w");
      await keys.down(k);
      await page.waitForTimeout(60);
      await keys.press("b");
      await page.waitForTimeout(60);
      await keys.up(k);
      await keys.down("w");
      await page.waitForFunction((n) => riot.player.chain === n, n, {
        timeout: 20000,
      });
      await reach(
        () => riot.player.mode === "ground" && !riot.player.owed,
        "landed",
      );
    }
    assert.ok(await read(() => riot.player.lift > 7), "Lift");
    assert.match(await page.textContent("#hype"), /Lift/);
    await put(foot);
    await keys.down("Space");
    await reach(
      () => riot.player.mode === "ground" && riot.player.y > 15.5,
      "the next terrace",
    );
    for (const k of ["Space", "w"]) await keys.up(k);
    const volts = await read(() => riot.save.volts);
    await put({ x: 26, y: 51, z: 165.9, yaw: 0 });
    await reach(
      () => riot.save.volts > 0 && riot.save.town.found.length,
      "loot",
    );
    assert.equal(await read(() => riot.save.volts), volts + 750);
    assert.ok(
      await read(() => riot.save.cosmetics.includes("aura:skyline")),
      "and what no shop has",
    );
    assert.deepEqual(errors, []);
    console.log("Spire: thrown off, told why, Lift, terrace and loot passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
