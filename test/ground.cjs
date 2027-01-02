// The districts in a real browser, on a phone: a ward won, the emblem over it in
// town, one defended and one walked away from, a relic, and the last duel.
// SHOTS=folder keeps pictures.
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
          deviceScaleFactor: process.env.SHOTS ? 2 : 1,
        })
      ).newPage(),
      errors = [],
      read = (f, x) => page.evaluate(f, x),
      shot = async (name) => {
        if (!process.env.SHOTS) return;
        await page.waitForTimeout(500);
        await page.screenshot({
          path: path.join(process.env.SHOTS, "ground-" + name + ".jpg"),
          quality: 85,
          type: "jpeg",
        });
      },
      reach = (f, why, timeout = 15000) =>
        page
          .waitForFunction(f, null, { timeout, polling: 16 })
          .catch(() => assert.fail(why)),
      // Through whatever is said, until something else is on.
      listen = async () => {
        await reach(() => riot.state === "talk", "somebody speaks");
        while ((await read(() => riot.state)) === "talk") {
          await page.keyboard.press("Enter");
          await page.waitForTimeout(40);
        }
      },
      // Knocks `who` out twice.
      duel = async (who) => {
        await page.tap("#war .go");
        await listen();
        for (let n = 1; n < 3; n++) {
          await reach(
            () => riot.state === "play" && !riot.script.rest,
            "a round",
          );
          await read((i) => {
            const b = riot.sim.team[i];
            b.hp = 0;
            riot.sim.emit("zoneOut", b);
          }, who);
          if (n < 2) await reach(() => riot.script.round === 2, "round 2");
        }
        await reach(() => riot.state === "result", "the report");
      };
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      "file://" + path.resolve(__dirname, "../Wallride-Riot-Debug.html"),
    );
    await read(() => riot.modelsReady.then(() => 0));
    await read(() => {
      const s = riot.save;
      s.lesson = 2;
      s.intro = s.town.seen = 1;
      riot.openWars("ground");
    });
    await shot("new");
    await page.tap('[data-ground="docks"]');
    assert.ok(await page.isDisabled("#war .go"), "Iron Crown is far off");
    await page.tap('[data-ground="electric"]');
    await duel(1);
    await shot("won");
    assert.match(await page.textContent("#report .prize"), /is yours/);
    await page.tap("#play");
    await reach(() => riot.state === "war", "back at the map");
    assert.ok(await read(() => riot.save.turf.mine.includes("electric")));
    // The emblem, and how it hangs in the street.
    await page.tap('[data-tab="emblem"]');
    assert.ok(await page.isDisabled('[data-pick="frame:lamp"]'));
    await page.tap('[data-pick="mark:cat"]');
    await page.tap('[data-pick="ink:rose"]');
    await shot("emblem");
    await read(() => riot.openTown());
    assert.deepEqual(
      await read(() => [riot.script.mine, riot.script.emblem.ink]),
      [["electric"], "#ff3f9e"],
    );
    // Somebody comes for one. Walking out loses it.
    await read(() => {
      riot.save.turf.mine = ["electric", "neon", "yards"];
      riot.save.turf.call = "neon";
      riot.openWars("ground");
    });
    await shot("called");
    await page.tap("#war .go");
    await listen();
    await reach(() => riot.state === "play", "the defence");
    await read(() => riot.overlay("pause"));
    assert.match(await page.textContent("#home"), /lose/);
    await page.tap("#home");
    assert.ok(await read(() => !riot.save.turf.mine.includes("neon")));
    // A relic, and the one who made them.
    await read(() => {
      const s = riot.save;
      s.wins = 99;
      s.turf.mine = ["electric", "neon", "arcadia", "hill", "park", "heights"];
      s.turf.relics = ["buoy", "cord", "chain"];
      for (const id of ["rook", "sump", "kaze", "crown"]) s.story[id] = 1;
      riot.openWars("ground");
    });
    const open = await read(
      () => document.querySelector('[data-ground="lamp"]').className,
    );
    assert.match(open, /open/, "the lamp is to be won");
    await page.tap('[data-ground="lamp"]');
    await shot("relic");
    await duel(1);
    await page.tap("#play");
    await listen();
    await reach(() => riot.state === "war", "the map again");
    await page.tap('[data-ground="zero"]');
    await shot("zero");
    await page.tap("#war .go");
    await reach(() => riot.state === "talk", "Dez speaks");
    await shot("dez");
    await listen();
    await shot("fight");
    for (let n = 1; n < 3; n++) {
      await reach(() => riot.state === "play" && !riot.script.rest, "a round");
      await read(() => {
        const b = riot.sim.team[1];
        b.hp = 0;
        riot.sim.emit("zoneOut", b);
      });
      if (n < 2) await reach(() => riot.script.round === 2, "round 2");
    }
    await reach(() => riot.state === "result", "the last report");
    assert.match(await page.textContent("#report .prize"), /Pair Zero/);
    await shot("last");
    assert.ok(await read(() => riot.save.cosmetics.includes("coils:zero")));
    assert.deepEqual(errors, []);
    console.log("Browser: districts, emblem and relics passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
