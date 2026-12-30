// Kagari Ward in a real browser, by mouse and keyboard: in from the title,
// up a wall to a capsule, shops, noodles, a gate and back, and what is saved.
// SHOTS=folder keeps pictures.
const { chromium } = require("playwright"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./browser.cjs");
(async () => {
  const browser = await launch(chromium);
  try {
    const page = await browser.newPage({
        viewport: { width: 1280, height: 720 },
      }),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const read = (f, a) => page.evaluate(f, a),
      state = () => read(() => riot.state),
      keys = page.keyboard,
      reach = (f, why) =>
        page
          .waitForFunction(f, null, { timeout: 8000, polling: 16 })
          .catch(() => assert.fail(why)),
      ready = () => page.evaluate(() => riot.modelsReady.then(() => 0)),
      shot = (name) =>
        process.env.SHOTS &&
        page.screenshot({ path: path.join(process.env.SHOTS, name + ".png") }),
      // Sets the player down in the street, looking that way.
      stand = async (x, z, yaw = 0) => {
        await read(
          ([x, z, yaw]) => {
            Object.assign(riot.player, {
              x,
              z,
              y: 0,
              yaw,
              vx: 0,
              vz: 0,
              vy: 0,
              mode: "ground",
            });
            riot.chase.reset(yaw);
          },
          [x, z, yaw],
        );
        await page.waitForTimeout(120);
      },
      door = async (id) => {
        const q = await read(
          (id) => riot.script.places.find((p) => p.id === id),
          id,
        );
        await stand(q.x, q.z);
        await reach(() => riot.script.near, "a door that answers: " + id);
        await page.waitForTimeout(60);
        const hint = await page.textContent("#hint");
        await keys.press("KeyE");
        await page.waitForTimeout(150);
        return hint;
      },
      answer = async (n) => {
        await keys.press("Space");
        await reach(
          () => document.querySelector("#talk nav button"),
          "answers to choose from",
        );
        await page.click("#talk nav button >> nth=" + n);
      };
    await page.goto(
      "file://" + path.resolve(__dirname, "../Wallride-Riot-Debug.html"),
    );
    await ready();
    await read(() => (riot.save.lesson = 2));
    // The first visit has a welcome, later ones do not.
    await page.click("#story");
    assert.equal(await state(), "talk");
    await keys.press("Escape");
    assert.equal(await state(), "play");
    assert.ok(await read(() => riot.script.town && riot.save.town.seen === 1));
    assert.match(await page.textContent("#clock"), /Capsules 0 of 30/);
    await page.waitForTimeout(400);
    await shot("town-street");

    // Up the front of the bookshop, by keys alone, with nobody to fight.
    await stand(5, 47, Math.PI / 2);
    const volts = await read(() => riot.save.volts);
    await keys.down("KeyW");
    await keys.down("ShiftLeft");
    await keys.down("Space");
    await reach(() => riot.player.mode === "wall", "a wall to ride");
    await shot("town-wall");
    await reach(
      () => riot.save.town.found.includes(2),
      "a capsule on the roof",
    );
    for (const k of ["Space", "ShiftLeft", "KeyW"]) await keys.up(k);
    assert.ok(await read(() => riot.player.y > 7), "up on the roof");
    assert.equal(await read(() => riot.save.volts), volts + 80);
    await page.waitForTimeout(100);
    assert.match(await page.textContent("#clock"), /Capsules 1 of 30/);
    await shot("town-roof");

    // Shops open the locker at their own page and lead back to their door.
    for (const [id, tab] of [
      ["konbini", "shop"],
      ["wheels", "workshop"],
      ["boutique", "loadout"],
      ["pagoda", "skills"],
    ]) {
      await door(id);
      assert.equal(await state(), "hub", id);
      assert.equal(
        await read(() => document.querySelector("#hub").hidden),
        false,
      );
      await page.waitForTimeout(150);
      await shot("town-" + tab);
      await keys.press("Escape");
      assert.equal(await state(), "play", "out of the " + id);
      const far = await read((id) => {
        const q = riot.script.places.find((p) => p.id === id);
        return Math.hypot(q.x - riot.player.x, q.z - riot.player.z);
      }, id);
      assert.ok(far < 3, "in front of the " + id + ", " + far);
    }
    // A can and a bowl of noodles.
    let had = await read(() => riot.save.volts);
    assert.match(await door("vend1"), /can for 10 volts/i);
    assert.ok(await read(() => riot.player.turboT > 8));
    assert.equal(await read(() => riot.save.volts), had - 10);
    await door("noodle");
    assert.equal(await state(), "talk");
    await shot("town-noodles");
    had -= 10;
    await answer(0);
    assert.equal(await read(() => riot.save.volts), had - 25);
    await keys.press("Escape");
    assert.equal(await state(), "play");
    assert.ok(
      await read(() => {
        const s = riot.script.spot;
        return riot.script.capsules.some((c) => c.x === s.x && c.z === s.z);
      }),
      "the marker leads to a capsule",
    );
    // A friend has something to say.
    await read(() => {
      const a = riot.sim.team[1];
      Object.assign(riot.player, { x: a.x, y: a.y, z: a.z - 1.6 });
    });
    await reach(() => riot.script.near?.friend, "a friend to talk to");
    await keys.press("KeyE");
    await reach(() => riot.state === "talk", "a talk");
    await keys.press("Escape");
    assert.equal(await state(), "play");

    // Pages for the story and Parts Wars, and back out.
    for (const [id, page_] of [
      ["garage", "story"],
      ["wars", "war"],
    ]) {
      await door(id);
      assert.equal(await state(), page_);
      await keys.press("Escape");
      assert.equal(await state(), "play");
      assert.ok(await read(() => riot.script.town));
    }
    await door("arcade");
    assert.equal(await state(), "lobby");
    await read(() => riot.overlay("menu"));
    await page.click("#story");
    assert.equal(await state(), "play", "no welcome the second time");

    // Through a gate into a match, and back.
    await door("harbor");
    assert.equal(await state(), "talk");
    await answer(0);
    assert.equal(await state(), "play");
    assert.equal(await read(() => riot.script), null);
    assert.ok(await read(() => riot.sim.team.every((a) => !a.side && a.hp)));
    await reach(() => riot.sim.time > 0.5, "a match that runs");
    assert.equal(await page.inputValue("#arena select"), "harbor");
    await keys.press("Escape");
    assert.equal(await page.textContent("#home"), "Back to town");
    await page.click("#home");
    assert.ok(await read(() => riot.script.town && riot.player.x > 50));
    // The next chapter waits behind its own gate.
    await door("district");
    await answer(0);
    assert.equal(await state(), "talk");
    assert.equal(await read(() => riot.script.index), 0);
    await keys.press("Escape");
    assert.equal(await state(), "play");
    await reach(() => riot.sim.time > 0.5, "a chapter that runs");
    await reach(
      () => riot.sim.team.filter((a) => a.side && a.hp).length === 1,
      "its first foe",
    );
    await keys.press("Escape");
    await page.click("#home");
    assert.ok(await read(() => riot.script.town));
    await door("dojo");
    assert.equal(
      await state(),
      await read(() => (riot.save.lesson > 2 ? "talk" : "play")),
    );
    await keys.press("Escape");
    await page.click("#home");
    assert.ok(await read(() => riot.script.town), "back from the course");

    // How it runs, with everything drawn.
    await stand(0, -20);
    const rate = await read(
      () =>
        new Promise((done) => {
          let n = 0,
            t0 = 0;
          const step = (t) => {
            t0 ||= t;
            if (t - t0 > 2000) return done((n / (t - t0)) * 1000);
            n++;
            requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }),
    );
    // All of it is still there after a reload; from the title one can leave.
    await keys.press("Escape");
    await page.click("#home");
    assert.equal(await state(), "menu");
    await page.reload();
    await ready();
    assert.deepEqual(await read(() => riot.save.town), { seen: 1, found: [2] });
    await page.click("#play");
    assert.equal(await read(() => riot.script), null);
    assert.ok(await read(() => riot.sim.team.every((a) => !a.side)));
    assert.deepEqual(errors, []);
    console.log(
      "Browser: town, wall ride to a capsule, shops, gates, saving passed (" +
        Math.round(rate) +
        " pictures a second)",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
