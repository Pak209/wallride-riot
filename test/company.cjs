// The very start on a phone: choosing one of four, finding another in the city,
// skating as them, and taking them along to the first crew cup. SHOTS=folder keeps
// pictures.
const { chromium } = require("playwright"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./browser.cjs");
(async () => {
  const browser = await launch(chromium);
  try {
    const page = await browser.newPage({
        viewport: { width: 844, height: 390 },
        hasTouch: true,
        isMobile: true,
      }),
      errors = [],
      read = (f, a) => page.evaluate(f, a),
      shot = (name) =>
        process.env.SHOTS &&
        page.screenshot({
          path: path.join(process.env.SHOTS, "company-" + name + ".png"),
        });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      "file://" + path.join(__dirname, "..", "Wallride-Riot-Debug.html"),
    );
    await read(() => riot.modelsReady.then(() => 0));
    await page.touchscreen.tap(420, 200);
    await page.waitForSelector(".four");
    await page.waitForTimeout(500); // the tap that began it chooses nobody
    await page.tap(".four button:nth-child(3)");
    await page.waitForSelector("text=Skate as Juno");
    await shot("choose");
    await page.tap("#talk .go");
    await page.waitForFunction(() => riot.save.first === 2);
    assert.equal(await read(() => riot.player.id), 2);
    await page.waitForSelector("#talk nav button");
    await page.click("text=Look around first");
    await read(() => riot.openTown(null, true));
    await read(() => riot.overlay("play"));
    // The others cannot be picked yet.
    await read(() => riot.setSkater(1));
    assert.equal(await read(() => riot.save.as), 2);
    await read(() => riot.openHub("skills"));
    assert.equal(await page.locator("#hub .face:disabled").count(), 3);
    await read(() => riot.openTown(null, true));
    await read(() => {
      riot.overlay("play");
      const o = riot.sim.team.find((a) => a.id === 1);
      Object.assign(riot.player, { x: o.x, z: o.z - 2, y: 0, yaw: 0 });
      riot.chase.reset(0);
    });
    await page.waitForFunction(() => riot.script.near?.friend?.id === 1);
    await page.keyboard.press("e");
    await page.waitForFunction(() => riot.state === "talk");
    await page.tap("#talk .box");
    await page.waitForSelector("text=Come along");
    await shot("found");
    await page.click("text=Come along");
    assert.deepEqual(await read(() => riot.save.friends), [1]);
    assert.ok(
      await read(() =>
        localStorage.getItem("wallride-riot-save").includes('"friends":[1]'),
      ),
    );
    // To the Tag Cup with him.
    await read(() => riot.openCups("cups"));
    await page.click("text=Tag Cup");
    await page.click("#cups .go");
    await page.click("#cups .go");
    await page.waitForFunction(() => riot.script?.team);
    assert.deepEqual(
      await read(() => riot.sim.team.slice(0, 2).map((a) => [a.id, a.who])),
      [
        [2, ""],
        [1, "Bo"],
      ],
    );
    await page.waitForTimeout(600);
    await shot("cup");
    assert.deepEqual(errors, []);
    console.log("Choosing one, finding another, and the first crew cup passed");
  } finally {
    await browser.close();
  }
})();
