// Plays the shipped HTML in a real browser, then drives a debug build by keyboard.
const { chromium } = require("playwright"),
  fs = require("fs"),
  os = require("os"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./test/browser.cjs");
// The game's own dropdowns, by mouse and by keyboard, on the pause screen.
async function dropdowns(page) {
  const open = () => page.$$eval(".droplist", (l) => l.length),
    modern = () => page.evaluate(() => riot.input.modern),
    speed = () => page.$eval("#feel label:nth-child(2) select", (s) => s.value),
    camera = "#feel label:nth-child(2) .drop",
    k = page.keyboard;
  await page.evaluate(() => riot.start(true));
  await k.press("Escape");
  await page.click("#setup");
  await page.click("#feel .drop");
  assert.equal(await open(), 1, "a click opens the list");
  await page.click(".opt >> text=Classic");
  assert.equal(await open(), 0, "choosing closes it");
  assert.equal(await modern(), false);
  await page.click("#feel .drop");
  await page.click("#settings", { position: { x: 4, y: 300 } });
  assert.equal(await open(), 0, "a click elsewhere closes it");
  // Escape closes the list first, then the pause screen.
  await page.click("#feel .drop");
  await k.press("Escape");
  assert.equal(await open(), 0);
  assert.equal(await page.evaluate(() => riot.state), "settings");
  await k.press("ArrowDown");
  await k.press("Home");
  await k.press("Enter");
  assert.equal(await modern(), true);
  await page.focus(camera);
  await k.press("Space");
  assert.equal(await open(), 1, "space opens it");
  await k.press("End");
  await k.press("Space");
  assert.equal(await open(), 0, "space chooses, and does not open it again");
  assert.equal(await speed(), "2.1");
  await k.press("ArrowDown");
  await k.press("s");
  await k.press("Escape");
  assert.equal(await speed(), "2.1", "escape changes nothing");
  await k.press("ArrowDown");
  await k.press("s");
  await k.press("Enter");
  assert.equal(await speed(), "0.6", "typing finds it");
  await k.press("n");
  await k.press("Enter");
  assert.equal(await speed(), "1", "typing opens it too");
  await k.press("Escape");
  assert.equal(await page.evaluate(() => riot.state), "pause");
  await k.press("Escape");
  assert.equal(await page.evaluate(() => riot.state), "play");
}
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
    // From the picture into town, by keys alone, and through a question.
    await page.keyboard.press("Space");
    await page.click("#talk nav .go", { timeout: 9000 }); // the first of the four
    await page.waitForSelector("#talk nav button >> nth=1", { timeout: 9000 });
    await page.click("#talk nav button >> nth=1");
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () =>
        !document.querySelector("#hud").hidden &&
        /\b0 of \d+/.test(document.querySelector("#clock").textContent) &&
        document.querySelector("#weapon").textContent.includes("Bat"),
      null,
      { timeout: 9000 },
    );
    await page.keyboard.press("e");
    await page.keyboard.press("Space");
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(os.tmpdir(), "play.png") });
    await page.goto("file://" + path.resolve("Wallride-Riot-Debug.html"));
    await dropdowns(page);
    for (let i = 0; i < 4; i++) {
      await page.evaluate((i) => (riot.setSkater(i), riot.start(true)), i);
      await page.waitForFunction(
        () => document.querySelector("#weapon").textContent.includes("Bat"),
        null,
        { timeout: 9000 },
      );
      assert.equal(await page.evaluate(() => riot.player.id), i);
      assert.ok(!(await page.isVisible("#touch")), "no touch layer here");
      assert.equal(await page.getAttribute("html", "class"), null);
    }
    await page.evaluate(() => riot.setSkater(0));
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
    // With every move won.
    await read(
      () => (
        (riot.save.avatars[0].level = 8),
        Object.assign(riot.save.story, {
          rook: 1,
          attic: 1,
          sump: 1,
          vane: 1,
          hopscotch: 1,
          encore: 1,
          crown: 1,
        })
      ),
    );
    await read(() => (riot.setMap("district"), riot.start(true)));
    await page.keyboard.down("w");
    await page.keyboard.down("Shift");
    await put({ x: 6, z: -14, yaw: 0, speed: 10 });
    await reach(() => riot.player.speed > 21, "boost");
    await page.keyboard.up("Shift");
    await put({
      x: (await read(() => riot.limit)) - 0.5,
      z: -20,
      yaw: 0,
      speed: 15,
    });
    await page.keyboard.down("Space");
    await reach(() => riot.player.mode === "wall", "wallride");
    await page.waitForTimeout(200);
    await page.keyboard.up("w"); // no direction held: straight off the wall
    await page.waitForTimeout(50);
    await page.keyboard.up("Space");
    await reach(
      () => riot.player.mode === "air" && riot.player.vx < -5,
      "wall launch",
    );
    await page.keyboard.down("w");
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
    await page.keyboard.press("Escape");
    assert.equal(await read(() => riot.state), "pause");
    assert.equal(await page.locator("#bag > div").count(), 5);
    await page.click("#home");
    // Locker: learn, buy, equip, and keep it all after a reload.
    await page.evaluate(() => ((riot.save.volts = 1000), riot.openHub()));
    await page.click('[data-tab="skills"]');
    await page.click('[data-key="ride.wheels"]');
    await page.click(".go");
    // Stats: a point goes in, comes out and is used up.
    await page.evaluate(() => (riot.save.avatars[0].level = 2));
    await page.click('[data-tab="stats"]');
    const stat = (key, sign) => `[data-key="stat:${key}:${sign}"]`;
    await page.click(stat("speed", "+"));
    assert.ok(await page.locator(stat("attack", "+")).isDisabled(), "used up");
    await page.click(stat("speed", "−"));
    await page.click(stat("attack", "+"));
    assert.match(await page.textContent('[data-stat="attack"]'), /Damage \+/);
    assert.ok(await read(() => riot.player.mods.force > 1), "on the skater");
    await page.click('[data-tab="shop"]');
    await page.click('[data-key="weapon:STICK"]');
    await page.click(".go");
    await page.click('[data-key="finish:gold"]');
    assert.ok(await page.locator(".go").isDisabled(), "too expensive");
    await page.reload();
    // A newcomer is asked about the training course once; "no" goes on.
    await page.keyboard.press("Space");
    assert.equal(await read(() => riot.state), "talk");
    await page.click("#talk nav .go");
    await page.click("#talk nav button >> nth=1");
    assert.equal(await read(() => riot.save.lesson), 2);
    await page.keyboard.press("Escape"); // the welcome
    await read(() => riot.start(false));
    const kept = await read(() => ({
      volts: riot.save.volts,
      gear: riot.player.gear,
      accel: riot.player.mods.accel,
      attack: riot.save.avatars[0].stats.attack,
    }));
    assert.deepEqual(kept, {
      volts: 500,
      gear: "STICK",
      accel: 1.12,
      attack: 1,
    });
    await page.waitForTimeout(1500);
    assert.equal(await read(() => riot.state), "play");
    // Winning pays out and shows the report.
    await page.evaluate(() => {
      for (const a of riot.sim.team.slice(1)) a.hp = 0;
    });
    await reach(() => riot.state === "result", "result");
    assert.ok((await read(() => riot.save.volts)) > 620, "round reward");
    assert.ok((await page.textContent("#report")).includes("volts"));
    // Whoever goes on clicking blows does not click the report away.
    await page.evaluate(() => {
      riot.start(false);
      for (const a of riot.sim.team.slice(1)) a.hp = 0;
    });
    const button = { x: 0, y: 0, width: 0, height: 0 };
    for (let k = 0, shown = 0; shown < 4; k++) {
      assert.ok(k < 60, "clicking brings no report");
      if (await read(() => riot.state === "result")) shown++;
      if (!button.width)
        Object.assign(
          button,
          (await page.locator("#play").boundingBox()) || {},
        );
      await page.mouse.click(
        button.x + button.width / 2 || 200,
        button.y + button.height / 2 || 400,
      );
      await page.waitForTimeout(90);
    }
    assert.equal(await read(() => riot.state), "result");
    await page.waitForTimeout(500);
    await page.click("#play");
    await reach(() => riot.state === "play", "a click after a pause");
    // Whoever has lost a match does not hang his head in the locker.
    const mood = () => riot.anims[riot.player.id].motion.blow?.kind;
    await page.evaluate(() => {
      riot.start(false);
      riot.sim.finish(riot.sim.team[1]);
    });
    await reach(() => riot.state === "result", "the second report");
    assert.equal(await read(mood), "lost");
    await read(() => riot.openHub());
    await page.waitForTimeout(300);
    assert.equal(await read(mood), "", "the match is over in the locker");
    assert.deepEqual(errors, []);
    console.log(
      "Browser: dropdowns, roster, pickups, boost, wallride, launch, grind, combo, gamepad, boosted jump, bag, locker, saving and match passed",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
