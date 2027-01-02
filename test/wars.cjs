// Coil Duels in a real browser: the workshop, a bet, a war won, one lost, one
// walked out of and one the page was closed on. SHOTS=folder keeps pictures.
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
    const url =
      "file://" + path.resolve(__dirname, "../Wallride-Riot-Debug.html");
    const read = (f, x) => page.evaluate(f, x),
      ready = () => read(() => riot.modelsReady.then(() => 0)),
      reach = (f, why, timeout = 9000) =>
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
    await page.goto(url);
    await ready();
    await read(() => (riot.save.lesson = 2));
    await shot("menu");
    // Fit a part, and it is no longer a spare one.
    await read(() => (riot.openTown(), riot.openHub()));
    await page.click('[data-tab="workshop"]');
    await page.click('[data-key="part:motor:jets"]');
    await shot("workshop");
    await page.click("#hub .go");
    assert.equal(await read(() => riot.save.avatars[0].fit.motor), "jets");
    await page.click('[data-tab="shop"]');
    assert.ok(await page.isVisible('[data-key="buy:storm"]'));
    await page.click("#hub .back");
    assert.ok(await read(() => riot.script.town), "back on the street");
    await read(() => riot.openWars());
    assert.equal(await page.locator("#war .dare").count(), 3);
    assert.ok(await page.isDisabled('[data-part="jets"]'), "it is on Kiri");
    assert.ok(await page.isDisabled("#war .go"), "nothing bet yet");
    await page.click('[data-part="springs"]');
    await shot("table");
    // To the workshop and back again, to take the motor off.
    await page.click("#war footer button:not(.go)");
    await page.click('[data-key="part:motor:"]');
    await page.click("#hub .go");
    await page.keyboard.press("Escape");
    assert.equal(await read(() => riot.state), "war");
    await page.click('[data-part="jets"]');
    // A rare part asks for two.
    await page.click("#war .dare:nth-child(3)");
    assert.ok(await page.isDisabled("#war .go"));
    await page.click('[data-part="springs"]');
    await shot("rare");
    assert.ok(await page.isEnabled("#war .go"));
    await page.click("#war .dare:nth-child(1)");
    await page.click('[data-part="springs"]');
    const prize = await read(
      () => document.querySelector("#war .dare.sel .bet b").textContent,
    );
    await page.click("#war .go");
    await reach(() => riot.state === "talk", "the rival speaks");
    await shot("talk");
    assert.ok(await read(() => !riot.save.parts.jets && riot.save.war));
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await reach(() => riot.state === "play", "round 1");
    await page.waitForTimeout(700);
    await shot("round1");
    // Knock the rival out twice, and be knocked out once between.
    const fall = (who) =>
      read((i) => {
        const b = riot.sim.team[i];
        b.hp = 0;
        riot.sim.emit("zoneOut", b);
      }, who);
    await fall(1);
    await reach(() => riot.script.rounds[0] === 1, "round won");
    await page.waitForTimeout(500);
    await shot("roundwon");
    await reach(() => riot.script.round === 2 && !riot.script.rest, "round 2");
    await page.waitForTimeout(300);
    await shot("round2");
    assert.ok(await read(() => riot.sim.team.every((a) => a.root.visible)));
    await fall(0);
    await reach(() => riot.script.round === 3 && !riot.script.rest, "round 3");
    assert.ok(await read(() => riot.state === "play" && riot.player.hp > 0));
    await fall(1);
    await reach(() => riot.state === "result", "the report", 15000);
    await page.waitForTimeout(700);
    await shot("won");
    assert.match(await page.textContent("#report .prize"), new RegExp(prize));
    assert.ok(await read(() => riot.save.parts.jets >= 1 && !riot.save.war));
    // Walking out loses the bet.
    await page.click("#play");
    await reach(() => riot.state === "war", "back at the table");
    const bet = async () => {
      const part = await read(
        () => document.querySelector(".stake:not(:disabled)").dataset.part,
      );
      await page.click("#war .dare:nth-child(1)");
      await page.click(`[data-part="${part}"]`);
      await page.click("#war .go");
      await page.keyboard.press("Escape");
      await reach(() => riot.state === "play", "another war");
      return part;
    };
    const has = (id) => read((k) => riot.save.parts[k] || 0, id);
    let part = await bet();
    const left = await has(part);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(100);
    await shot("pause");
    assert.match(await page.textContent("#home"), /Give up and lose/);
    assert.ok(await page.isHidden("#map"));
    await page.click("#home");
    assert.equal(await has(part), left);
    assert.ok(await read(() => riot.save.wars.lost === 1 && !riot.save.war));
    // So does closing the page, and the table says so.
    await read(() => riot.openWars());
    part = await bet();
    await page.reload();
    await ready();
    assert.equal(await read(() => riot.save.wars.lost), 2);
    await read(() => riot.openWars());
    assert.match(await page.textContent("#war footer b"), /You left/);
    // Lost in the ring: the report says what is gone.
    if (await read(() => !document.querySelector(".stake:not(:disabled)")))
      await shot("empty");
    await read(() => ((riot.save.parts.girder = 1), riot.openWars()));
    await page.click('[data-part="girder"]');
    await page.click("#war .go");
    await page.keyboard.press("Escape");
    await reach(() => riot.state === "play", "the last war");
    await fall(0);
    await reach(() => riot.script.round === 2 && !riot.script.rest, "round 2");
    await fall(0);
    await reach(() => riot.state === "result", "the report", 15000);
    await page.waitForTimeout(700);
    await shot("lost");
    assert.match(await page.textContent("#report .prize"), /Lost Girder/);
    // A free match afterwards has all four skaters again.
    await page.click("#home");
    assert.ok(await read(() => riot.script.town));
    await read(() => riot.start(false));
    await reach(() => riot.state === "play", "a match");
    assert.equal(await read(() => riot.sim.team.length), 4);
    assert.deepEqual(errors, []);
    console.log("Browser: Coil Duels passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
