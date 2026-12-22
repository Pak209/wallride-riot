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
        () => document.querySelector("#weapon").textContent.includes("BAT"),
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
    await page.evaluate(() => riot.start(false));
    await page.waitForTimeout(1500);
    assert.equal(await read(() => riot.state), "play");
    assert.deepEqual(errors, []);
    console.log(
      "Browser: roster, pickups, boost, wallride, launch, grind, combo, gamepad and match passed",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
