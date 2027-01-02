// The settings in a real browser: what is chosen counts at once and is still there
// the next day, a key and a button on the glass that have been moved, and a save
// that goes from one browser to another and back. SHOTS=folder keeps pictures.
const { chromium } = require("playwright"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./browser.cjs");
(async () => {
  const browser = await launch(chromium);
  try {
    const url =
        "file://" + path.resolve(__dirname, "../Wallride-Riot-Debug.html"),
      errors = [],
      open = async (o, volts) => {
        const page = await (await browser.newContext(o)).newPage();
        page.on("pageerror", (e) => errors.push(e.message));
        await page.goto(url);
        await page.evaluate(() => riot.modelsReady.then(() => 0));
        await page.evaluate((v) => {
          const s = riot.save;
          s.lesson = 2;
          s.intro = s.town.seen = 1;
          s.volts = v;
          riot.openTown();
        }, volts);
        return page;
      },
      shot = (page, name) =>
        process.env.SHOTS &&
        page.screenshot({
          path: path.join(process.env.SHOTS, name + ".jpg"),
          quality: 85,
          type: "jpeg",
        }),
      enter = async (page) => {
        await page.evaluate(() => riot.overlay("pause"));
        await page.click("#setup");
      },
      // Nothing of the page sticks out of it or is cut off.
      fits = async (page, what) =>
        assert.deepEqual(
          await page.evaluate(() =>
            [...document.querySelectorAll("#settings *")]
              .filter((e) => e.offsetWidth && !e.closest("svg, .native"))
              .filter((e) => {
                const r = e.getBoundingClientRect();
                return r.right > innerWidth + 1 || r.left < -1;
              })
              .map((e) => e.className + ": " + e.textContent),
          ),
          [],
          what,
        );

    // -------------------------------------------------------------- keyboard
    const one = await open({ viewport: { width: 1280, height: 760 } }, 777);
    await enter(one);
    assert.equal(await one.locator("#feel .drop:visible").count(), 6);
    await shot(one, "settings-game");
    await one.evaluate(() => {
      const pick = (name, v) => {
        const q = document.querySelector(`#feel select[aria-label="${name}"]`);
        q.value = v;
        q.dispatchEvent(new Event("change"));
      };
      pick("Camera shake", "0");
      pick("Difficulty", "hard");
    });
    assert.deepEqual(
      await one.evaluate(() => [riot.chase.steady, riot.sim.level.id]),
      [0, "hard"],
    );
    await one.click('[data-tab="buttons"]');
    await fits(one, "the keys");
    await one.click('[data-act="jump"]');
    await one.keyboard.press("KeyP");
    await one.click('[data-act="dodge"]');
    await shot(one, "settings-keys");
    await one.keyboard.press("KeyP"); // jump goes to C, where the dodge was
    assert.match(await one.textContent('[data-act="jump"]'), /C$/);
    await one.keyboard.press("Escape");
    assert.equal(await one.evaluate(() => riot.state), "pause");
    await one.evaluate(() => riot.start(true));
    await one.keyboard.press("KeyC");
    await one.waitForFunction(() => riot.player.mode === "air", null, {
      timeout: 4000,
    });
    // Another day.
    await one.reload();
    await one.evaluate(() => riot.modelsReady.then(() => 0));
    assert.deepEqual(
      await one.evaluate(() => [
        riot.chase.steady,
        riot.sim.level.id,
        riot.input.binds.keys,
      ]),
      [0, "hard", { jump: "KeyC", dodge: "KeyP" }],
    );

    // --------------------------------------------------------------- a phone
    const two = await open(
      {
        viewport: { width: 844, height: 390 },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 2,
      },
      42,
    );
    const place = () =>
        two.evaluate(() => {
          const r = document
            .querySelector('#touch b[data-b="attack"]')
            .getBoundingClientRect();
          return [Math.round(r.x), Math.round(r.y)];
        }),
      was = await place();
    await two.evaluate(() => riot.overlay("pause"));
    await shot(two, "settings-pause-phone");
    await two.tap("#setup");
    await shot(two, "settings-game-phone");
    await fits(two, "the game's page on a phone");
    await two.tap('[data-tab="buttons"]');
    await two.tap('#settings [data-b="attack"]');
    await shot(two, "settings-glass-phone");
    await two.tap('#settings [data-b="jump"]');
    await fits(two, "the buttons on a phone");
    await two.tap("#settings .back");
    await two.evaluate(() => riot.overlay("play"));
    assert.notDeepEqual(await place(), was, "Attack is where Jump was");
    await shot(two, "settings-moved-phone");

    // ---------------------------------------------------- a save on its way
    await one.evaluate(() => {
      riot.save.volts = 5150;
      riot.openTown();
    });
    await enter(one);
    await one.click('[data-tab="save"]');
    await one.click("#settings .go");
    await one.waitForFunction(
      () => document.querySelector("#settings textarea").value,
    );
    const line = await one.inputValue("#settings textarea >> nth=0");
    assert.match(line, /^KC1z\./);
    await shot(one, "settings-save");
    await enter(two);
    await two.tap('[data-tab="save"]');
    const box = two.locator("#settings textarea >> nth=1");
    await box.fill(line.slice(0, -9));
    await two.tap("text=Look at it");
    await two.waitForSelector("#settings .bad");
    await box.fill(line);
    await two.tap("text=Look at it");
    await two.waitForSelector("text=5150 volts");
    await fits(two, "the save on a phone");
    await shot(two, "settings-save-phone");
    await Promise.all([two.waitForEvent("load"), two.tap("text=Use it here")]);
    const volts = () =>
      two.evaluate(() => riot.modelsReady.then(() => riot.save.volts));
    assert.equal(await volts(), 5150, "the other one's");
    await two.evaluate(() => {
      riot.save.lesson = 2;
      riot.openTown();
    });
    await enter(two);
    await two.tap('[data-tab="save"]');
    await Promise.all([two.waitForEvent("load"), two.tap("#settings .undo")]);
    assert.equal(await volts(), 42, "and back again");
    // In the middle of a match there is no way out of it.
    await two.evaluate(() => riot.start(false));
    await enter(two);
    await two.tap('[data-tab="save"]');
    assert.equal(await two.locator("#settings textarea").count(), 0);
    assert.deepEqual(errors, []);
    console.log("The settings work.");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
