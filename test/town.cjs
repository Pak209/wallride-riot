// Kagari Ward in a real browser, by mouse and keyboard: from the opening
// picture onto the street, where every activity is a place to skate to. Up a wall to a capsule, shops, noodles, a gate and back, and what is saved.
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
    const warnings = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (/townspeople|GL_INVALID|shader/i.test(m.text()))
        warnings.push(m.text());
    });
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
        // This one, and not the last one still.
        await page
          .waitForFunction((id) => riot.script.near?.id === id, id, {
            timeout: 6000,
            polling: 16,
          })
          .catch(() => assert.fail("a door that answers: " + id));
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
    assert.equal(await state(), "title");
    for (const b of ["#play", "#home", "#map", "#skip", "details"])
      assert.ok(await page.isHidden(b), "no menu: " + b);
    await shot("town-title");
    await page.mouse.click(700, 300);
    assert.equal(await state(), "talk");
    await keys.press("Escape");
    assert.equal(await state(), "play");
    assert.ok(await read(() => riot.script.town && riot.save.town.seen === 1));
    assert.match(await page.textContent("#clock"), /Capsules 0 of \d+/);
    await page.waitForTimeout(400);
    await shot("town-street");
    // The radar, and the whole map on a key, while the town goes on.
    assert.ok(await page.isVisible("#radar"));
    const lit = () =>
      read(() => {
        const c = document.querySelector("#radar");
        return [c.width, c.classList.contains("wide")];
      });
    const [small] = await lit();
    await keys.press("KeyM");
    // On the next picture, however long a busy machine takes for it.
    await page
      .waitForFunction(
        () => document.querySelector("#radar").classList.contains("wide"),
        null,
        { timeout: 3000 },
      )
      .catch(() => {});
    const [large, wide] = await lit();
    assert.ok(wide && large > small * 2, "the map is larger than the radar");
    assert.equal(await state(), "play");
    await shot("town-map");
    await keys.press("Escape");
    await page.waitForTimeout(80);
    assert.equal((await lit())[1], false, "Escape closes the map first");
    assert.equal(await state(), "play");

    // Up the front of the bookshop, by keys alone, with nobody to fight, for
    // somebody who has won the moves.
    await read(() => {
      riot.player.can = Object.fromEntries(
        Object.keys(riot.player.can).map((k) => [k, true]),
      );
    });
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
    // (The way on may lead off the roof again by now.)
    assert.ok(
      await read(() => riot.script.capsules[2].y > 6),
      "up on the roof",
    );
    // At that speed the next roof's capsule may come along too. Then stand still.
    await stand(0, -14, 0);
    await page.waitForTimeout(150);
    const [paid, found, grades] = await read(() => [
      riot.save.volts,
      riot.save.town.found,
      riot.save.town.found.map((i) => riot.script.capsules[i].grade),
    ]);
    assert.equal(
      paid,
      grades.reduce((n, g) => n + [40, 80, 160][g], volts),
    );
    assert.match(
      await page.textContent("#clock"),
      new RegExp("Capsules " + grades.length + " of \\d+"),
    );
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
      assert.deepEqual(
        await page.$$eval("#hub nav [data-tab]", (l) =>
          l.map((b) => b.dataset.tab),
        ),
        tab === "skills" ? [tab, "stats"] : [tab],
        "a shop sells its own things only",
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
    // One changes skaters by changing places with a friend.
    const them = await read(() => {
      const a = riot.script.near.friend;
      return { id: a.id, x: a.x, z: a.z, me: riot.player.id };
    });
    await keys.press("KeyE");
    await answer(0);
    assert.equal(await state(), "play");
    const now = await read(
      (me) => ({
        id: riot.player.id,
        x: riot.player.x,
        z: riot.player.z,
        old: riot.sim.team.find((a) => a.id === me).side,
      }),
      them.me,
    );
    assert.equal(now.id, them.id);
    assert.ok(now.old, "the old skater is about as a friend");
    assert.ok(Math.hypot(now.x - them.x, now.z - them.z) < 1);
    await page.waitForTimeout(150);
    await shot("town-swap");
    await read((i) => (riot.setSkater(i), riot.openTown()), them.me);

    // Pages for the story and Coil Duels, and back out.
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
    await page.click("#lobby header button");
    assert.ok(await read(() => riot.state === "play" && riot.script.town));

    // Through a gate into a match, and back.
    await door("harbor");
    assert.equal(await state(), "play", "straight in, without a question");
    assert.equal(await read(() => riot.script), null);
    assert.ok(await read(() => riot.sim.team.every((a) => !a.side && a.hp)));
    await reach(() => riot.sim.time > 0.5, "a match that runs");
    assert.equal(
      await read(() => localStorage.getItem("wallride-riot-arena")),
      "harbor",
    );
    await keys.press("Escape");
    assert.equal(await page.textContent("#home"), "Back to town");
    await page.click("#home");
    assert.ok(await read(() => riot.script.town && riot.player.x > 50));
    // The four halls: in by their doors, under a roof, and out onto the street.
    for (const id of ["dome", "parking", "playhouse", "metro"]) {
      await door(id);
      assert.equal(await state(), "play", id);
      assert.equal(await read(() => riot.script), null, id);
      await reach(() => riot.sim.time > 0.5, "a match in " + id);
      assert.equal(
        await read(() => localStorage.getItem("wallride-riot-arena")),
        id,
      );
      await shot("hall-" + id);
      await keys.press("Escape");
      await page.click("#home");
      assert.ok(
        await read((id) => {
          const q = riot.script.places.find((q) => q.id === id),
            p = riot.player;
          return Math.hypot(p.x - q.x, p.z - q.z) < 3;
        }, id),
        "outside the door of " + id,
      );
    }
    // Whoever skates into another part of town is told its name.
    await page.waitForTimeout(1100);
    assert.equal(await read(() => riot.script.ward.id), "canal");
    // Practice has a yard of its own.
    await door("yard");
    assert.ok(await read(() => riot.state === "play" && !riot.script));
    await keys.press("Escape");
    await page.click("#home");
    // The next chapter waits before its own gate.
    assert.match(await door("chapter"), /Chapter 1, /);
    // Who looked round the town first hears how it began, and can leave that.
    assert.ok(await read(() => riot.state === "play" && riot.script.intro));
    await keys.press("Escape");
    await page.click("#home");
    await read(() => (riot.save.intro = 1));
    await door("chapter");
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
    // All of it is still there after a reload.
    await page.reload();
    await ready();
    assert.deepEqual(await read(() => riot.save.town), { seen: 1, found });
    // This time with a (made-up) controller: any button, then Select.
    await read(() => {
      window.fake = {
        connected: true,
        mapping: "standard",
        axes: [0, 0, 0, 0],
        buttons: [...Array(17)].map(() => ({ pressed: false, value: 0 })),
      };
      navigator.getGamepads = () => [window.fake];
    });
    const button = async (i) => {
      for (const on of [true, false]) {
        await page.evaluate(
          ([i, on]) => (fake.buttons[i] = { pressed: on, value: +on }),
          [i, on],
        );
        await page.waitForTimeout(80);
      }
    };
    assert.equal(await state(), "title");
    await button(0);
    assert.equal(await state(), "play", "no welcome the second time");
    await button(8);
    assert.ok(await read(() => riot.radar.wide), "Select opens the map");
    await button(8);
    assert.ok(await read(() => !riot.radar.wide && riot.state === "play"));
    assert.ok(await read(() => riot.script.town));
    // The townspeople are models: every look is there, and people are drawn.
    const crowd = await read(() => {
      const looks = [];
      riot.scene.traverse((o) => {
        if (o.isInstancedMesh && o.geometry.attributes._bone)
          looks.push(o.count);
      });
      return looks;
    });
    assert.equal(crowd.length, 8, "eight looks in town");
    assert.ok(crowd.reduce((a, b) => a + b, 0) > 5, "people about: " + crowd);
    assert.deepEqual(warnings, []);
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
