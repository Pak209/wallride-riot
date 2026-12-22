// Plays the shipped HTML in a real browser, then drives a debug build by keyboard.
const { chromium } = require("playwright"),
  fs = require("fs"),
  os = require("os"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./test/browser.cjs");
(async () => {
  const browser = await launch(chromium);
  try {
    const page = await browser.newPage({
      viewport: { width: 1100, height: 650 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setContent(fs.readFileSync("Wallride-Riot-Demo.html", "utf8"));
    assert.equal(
      await page.evaluate(() => typeof window.riot),
      "undefined",
      "release build hides the test hook",
    );
    await page.screenshot({ path: path.join(os.tmpdir(), "title.png") });
    for (let i = 0; i < 4; i++) {
      await page.selectOption("select", String(i));
      await page.click("#practice");
      await page.waitForFunction(
        () => document.querySelector("#weapon").textContent.includes("Bat"),
        null,
        { timeout: 9000 },
      );
      await page.keyboard.press("e");
      await page.keyboard.press("Space");
      await page.waitForTimeout(300);
      if (!i)
        await page.screenshot({ path: path.join(os.tmpdir(), "play.png") });
      await page.keyboard.press("Escape");
      await page.click("#home");
    }
    await page.goto("file://" + path.resolve("Wallride-Riot-Debug.html"));
    const read = (f) => page.evaluate(f);
    const reach = (f, why) =>
      page
        .waitForFunction(f, null, { timeout: 5000, polling: 16 })
        .catch(() => assert.fail(why));
    const put = (o) =>
      page.evaluate((o) => {
        const p = riot.player;
        // A combo's pull towards its target must not survive the teleport.
        Object.assign(
          p,
          {
            y: 0,
            vy: 0,
            mode: "ground",
            move: null,
            engaged: false,
            engage: 0,
            railCool: 0,
            rise: 0,
            wallCool: 0,
            stun: 0,
            down: 0,
          },
          o,
        );
        riot.chase.yaw = p.yaw;
        p.vx = Math.sin(p.yaw) * o.speed;
        p.vz = Math.cos(p.yaw) * o.speed;
      }, o);
    await page.click("#practice");
    await page.keyboard.down("w");
    await page.keyboard.down("Shift");
    await put({ x: 6, z: -14, yaw: 0, speed: 10 });
    await reach(() => riot.player.speed > 21, "boost");
    await page.keyboard.up("Shift");
    await put({ x: 47, z: -20, yaw: 0, speed: 15 });
    await page.keyboard.down("Space");
    await reach(() => riot.player.mode === "wall", "wallride");
    await page.waitForTimeout(200);
    await page.keyboard.up("Space");
    await reach(
      () => riot.player.mode === "air" && riot.player.vx < -5,
      "wall launch",
    );
    await put({ x: 10, z: -9, yaw: 0, speed: 15 });
    await reach(() => riot.player.mode === "grind", "grind");
    await put({ x: 0, z: -8, yaw: 0, speed: 5 });
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("z");
      await page.waitForTimeout(70);
    }
    assert.ok((await read(() => riot.player.bestCombo)) >= 3, "keyboard combo");
    // A standard gamepad steers relative to the camera.
    await page.keyboard.up("w");
    await page.evaluate(() => {
      window.fake = {
        connected: true,
        mapping: "standard",
        axes: [1, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({
          pressed: false,
          value: 0,
        })),
      };
      navigator.getGamepads = () => [window.fake];
      riot.input.usingPad = true;
    });
    await put({ x: -6, z: -12, yaw: 0, speed: 12 });
    await page.waitForTimeout(250);
    assert.ok(
      (await read(() => Math.sin(riot.player.yaw))) < -0.3,
      "stick right turns right",
    );
    await page.evaluate(
      () => (window.fake.buttons[0] = { pressed: true, value: 1 }),
    );
    await reach(() => riot.player.mode === "air", "pad jump");
    await page.evaluate(() => (navigator.getGamepads = () => []));
    // Shift and Space together, held, is the boosted jump.
    await put({ x: 6, z: -8, yaw: 0, speed: 12, power: 80, boostCool: 0 });
    await page.keyboard.down("Shift");
    await page.keyboard.down("Space");
    await reach(() => riot.player.vy > 12, "boosted jump");
    await page.keyboard.up("Space");
    await page.keyboard.up("Shift");
    assert.ok(await read(() => riot.player.boostCool > 1.5), "boost rests");
    // Skating over a power-up fills the bag; its number key uses it.
    await page.evaluate(() => {
      const d = riot.sim.drops.find((d) => d.spot.kind === "item");
      riot.player.bag[3] = riot.player.bag[4] = null; // earlier steps may have filled it
      Object.assign(d, { type: "SHIELD", tier: 1, fresh: false, ready: 0 });
    });
    await put({ x: -7, z: -12, yaw: 0, speed: 12 });
    await reach(() => riot.player.bag[3]?.kind === "SHIELD", "pickup");
    await page.keyboard.press("4");
    await reach(() => riot.player.shield > 30, "power-up");
    await page.keyboard.press("1");
    await reach(() => riot.player.hand === -1, "weapon put away");
    // The bag opens from the keyboard.
    await page.keyboard.press("b");
    assert.equal(await read(() => riot.state), "pause");
    assert.equal(await page.locator("#bag > div").count(), 5);
    await page.click("#home");
    // Locker: learn, buy, equip, and keep it all after a reload.
    await page.evaluate(() => (riot.save.volts = 1000));
    await page.click("#locker");
    await page.click('[data-tab="skills"]');
    await page.click('[data-key="ride.wheels"]');
    await page.click(".go");
    await page.click('[data-tab="shop"]');
    await page.click('[data-key="weapon:STICK"]');
    await page.click(".go");
    await page.click('[data-key="finish:gold"]');
    assert.ok(await page.locator(".go").isDisabled(), "too expensive");
    await page.reload();
    await page.click("#play");
    const kept = await read(() => ({
      volts: riot.save.volts,
      gear: riot.player.gear,
      accel: riot.player.mods.accel,
    }));
    assert.deepEqual(kept, { volts: 500, gear: "STICK", accel: 1.12 });
    await page.waitForTimeout(1500);
    assert.equal(await read(() => riot.state), "play");
    // Winning pays out and shows the report.
    await page.evaluate(() => {
      for (const a of riot.sim.team.slice(1)) a.hp = 0;
    });
    await reach(() => riot.state === "result", "result");
    assert.ok((await read(() => riot.save.volts)) > 620, "round reward");
    assert.ok((await page.textContent("#report")).includes("volts"));
    assert.deepEqual(errors, []);
    console.log(
      "Browser: roster, pickups, boost, wallride, launch, grind, combo, gamepad, boosted jump, bag, locker, saving and match passed",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
