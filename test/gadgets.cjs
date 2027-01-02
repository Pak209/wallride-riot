// The gadget button on a phone: it comes with a full charge, sets the thing down,
// and goes again. The choice is made in the locker.
const { chromium } = require("playwright"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./browser.cjs");
(async () => {
  const browser = await launch(chromium);
  try {
    const page = await (
        await browser.newContext({
          viewport: { width: 844, height: 390 },
          hasTouch: true,
          isMobile: true,
        })
      ).newPage(),
      errors = [],
      read = (f, x) => page.evaluate(f, x),
      swap = '#touch b[data-b="swap"]';
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      "file://" + path.resolve(__dirname, "../Wallride-Riot-Debug.html"),
    );
    await read(() => riot.modelsReady.then(() => 0));
    await read(() => {
      riot.save.lesson = 2;
      riot.save.intro = riot.save.town.seen = 1;
      riot.openHub("loadout", true);
    });
    await page.tap('[data-key="gadget:decoy"]');
    await page.tap("#hub footer button.buy, #hub footer button:last-child");
    assert.equal(
      await read(() => riot.save.avatars[riot.player.id].gadget),
      "decoy",
    );
    await read(() => riot.start(false));
    await page.waitForFunction(() => riot.state === "play");
    await read(() => {
      for (const a of riot.sim.team.slice(1)) a.bot = a.intent.push = false;
    });
    await page.waitForTimeout(200);
    assert.ok(await page.isHidden(swap), "nothing there before it is charged");
    await read(() => (riot.sim.player.kit = 100));
    await page.waitForSelector(swap, { state: "visible" });
    assert.equal(await page.getAttribute(swap, "data-n"), "Decoy");
    const q = await page.locator(swap).boundingBox();
    await page.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2);
    await page.waitForFunction(() => riot.sim.traps[0].live, null, {
      polling: 16,
    });
    await page.waitForSelector(swap, { state: "hidden" });
    await page.waitForTimeout(300);
    assert.deepEqual(errors, []);
    console.log("Browser: gadget chosen, charged and set down passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
