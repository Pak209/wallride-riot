// The lesson and the story in a real browser, by mouse and keyboard.
const { chromium } = require("playwright"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./browser.cjs");
(async () => {
  const browser = await launch(chromium);
  try {
    const page = await browser.newPage({
      viewport: { width: 1100, height: 650 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      "file://" + path.resolve(__dirname, "../Wallride-Riot-Debug.html"),
    );
    await page.evaluate(() => riot.modelsReady.then(() => 0));
    const read = (f) => page.evaluate(f),
      state = () => read(() => riot.state),
      reach = (f, why) =>
        page
          .waitForFunction(f, null, { timeout: 6000, polling: 16 })
          .catch(() => assert.fail(why));
    // A newcomer is asked once; the lesson starts from there.
    await page.click("#story");
    assert.equal(await state(), "talk");
    assert.ok(await page.isVisible("#menu"), "the title picture stays");
    await reach(
      () => document.querySelectorAll("#talk nav button").length === 2,
      "two answers",
    );
    await page.keyboard.press("Enter"); // the first answer has the focus
    await reach(() => riot.state === "play" && riot.script, "lesson started");
    assert.equal(await page.textContent("#coach b"), "Skate");
    assert.ok((await page.textContent("#coach p")).includes("W A S D"));
    // Along the ring road, where there is room to run.
    await read(() => {
      const p = riot.player;
      Object.assign(p, { x: -44, z: -46, yaw: Math.PI / 2, vx: 0, vz: 0 });
      p.px = p.x;
      p.pz = p.z;
      riot.chase.reset(p.yaw);
    });
    await page.keyboard.down("w");
    await reach(() => riot.script.at === 1, "skating passes the first step");
    assert.equal(await page.textContent("#coach b"), "Boost");
    await page.keyboard.down("Shift");
    await reach(() => riot.script.at === 2, "boosting passes the second");
    await page.keyboard.up("Shift");
    await page.keyboard.up("w");
    await reach(() => riot.script.at === 3, "rolling out passes the third");
    // A partner turns up for the fighting steps and nobody can lose.
    await read(() => ((riot.script.at = 8), riot.script.enter(riot.sim)));
    await reach(() => riot.sim.team[1].hp > 0, "partner");
    await read(() => (riot.player.hp = 1));
    await page.waitForTimeout(100);
    assert.ok((await read(() => riot.player.hp)) > 20, "kept on their feet");
    // Pausing and coming back keeps the place.
    await page.keyboard.press("Escape");
    assert.equal(await state(), "pause");
    assert.ok(await page.isHidden("#practice"));
    await page.keyboard.press("Escape");
    assert.equal(await page.textContent("#coach b"), "Combo");
    const volts = await read(() => riot.save.volts);
    for (let i = 0; i < 12 && (await state()) === "play"; i++) {
      await page.click("#coach button");
      await page.waitForTimeout(60);
    }
    await reach(() => riot.state === "result", "lesson over");
    assert.ok((await page.textContent("h1")).includes("Ready"));
    assert.equal(await read(() => riot.save.lesson), 1);
    assert.equal(await read(() => riot.save.volts), volts + 300);
    // On to the story.
    await page.click("#play");
    assert.equal(await state(), "story");
    assert.equal(await page.locator("#chapters .chapter").count(), 12);
    assert.equal(await page.locator("#chapters .chapter.locked").count(), 11);
    await page.click("#chapters .chapter >> nth=4");
    assert.ok(await page.locator("#chapters .go").isDisabled(), "locked");
    await page.click("#chapters .chapter >> nth=0");
    await page.click("#chapters .face >> nth=2");
    assert.equal(await page.inputValue("#pick select"), "2");
    await page.click("#chapters .go");
    assert.equal(await state(), "talk");
    assert.equal(await page.textContent("#talk b"), "Dez");
    for (let i = 0; i < 12 && (await state()) === "talk"; i++) {
      await page.keyboard.press("Space");
      await page.waitForTimeout(40);
    }
    assert.equal(await state(), "play");
    await reach(
      () => riot.sim.team.filter((a) => a.side && a.hp).length === 1,
      "the first rookie rolls in",
    );
    assert.equal(
      await read(() => document.querySelector("#bars i[data-who]").dataset.who),
      "Pim",
    );
    await reach(
      () =>
        document.querySelector("#clock").textContent.includes("Wave 1 of 3"),
      "the wave count",
    );
    // Beat every wave the quick way.
    for (let i = 0; i < 150 && (await state()) === "play"; i++) {
      await read(() => {
        riot.player.inv = 99;
        for (const a of riot.sim.team) if (a.side) a.hp = 0;
      });
      await page.waitForTimeout(100);
    }
    assert.equal(await read(() => riot.script.wave), 3, "three waves came");
    await reach(() => riot.state === "talk", "closing words");
    await page.keyboard.press("Escape"); // one line: nothing to skip past
    assert.equal(await state(), "result");
    assert.ok((await page.textContent("h1")).includes("clear"));
    assert.ok((await page.locator("#report .stars .on").count()) >= 1);
    assert.ok((await page.textContent("#report")).includes("gift"));
    assert.equal(await read(() => riot.save.story.wheels & 1), 1);
    // The next chapter is a race against the clock on the roofs.
    await page.click("#play");
    assert.equal(await state(), "talk");
    await page.keyboard.press("Escape");
    assert.equal(await state(), "play");
    await reach(
      () =>
        document.querySelector("#clock").textContent.includes("Gate 0 of 13"),
      "the race clock",
    );
    const g = await read(() => {
      const q = riot.sim.goals.gate;
      return q;
    });
    assert.equal(g, 0);
    await read(() => {
      riot.player.inv = 99;
      riot.script.clock = 0.2;
    });
    await reach(() => riot.state === "result", "out of time");
    assert.ok((await page.textContent("h1")).includes("late"));
    assert.equal(await page.textContent("#play"), "Try again");
    await page.click("#map");
    assert.equal(await state(), "story");
    // It is all still there after a reload, and ordinary matches are as before.
    await page.reload();
    await page.evaluate(() => riot.modelsReady.then(() => 0));
    await page.click("#story");
    assert.equal(await state(), "story");
    assert.equal(await page.locator("#chapters .chapter.locked").count(), 10);
    assert.ok((await page.textContent("#chapters .sum")).includes("of 36"));
    await page.keyboard.press("Escape");
    assert.equal(await state(), "menu");
    await page.click("#play");
    assert.equal(await state(), "play");
    assert.equal(await read(() => riot.script), null);
    assert.equal(await read(() => riot.sim.team.filter((a) => a.hp).length), 4);
    assert.ok(await read(() => riot.sim.team.every((a) => !a.side)));
    assert.deepEqual(errors, []);
    console.log(
      "Browser: first question, lesson, story map, chapter, stars, saving passed",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
