// Crossover and the cups in a real browser: in by the door, a whole solo cup with
// its retry, somebody won over in the street, a crew cup with them, the callout, a
// match walked out of, three a side, and the call on a phone. SHOTS=folder keeps
// pictures.
const { chromium } = require("playwright"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./browser.cjs");
(async () => {
  const browser = await launch(chromium);
  try {
    const url =
        "file://" + path.resolve(__dirname, "../Wallride-Riot-Debug.html"),
      errors = [];
    let page;
    const read = (f, x) => page.evaluate(f, x),
      reach = (f, why, timeout = 12000) =>
        page
          .waitForFunction(f, null, { timeout, polling: 16 })
          .catch(() => assert.fail(why)),
      shot = (name) =>
        process.env.SHOTS &&
        page.screenshot({
          path: path.join(process.env.SHOTS, name + ".jpg"),
          quality: 85,
          type: "jpeg",
        }),
      open = async (o) => {
        page = await (await browser.newContext(o)).newPage();
        page.on("pageerror", (e) => errors.push(e.message));
        await page.goto(url);
        await read(() => riot.modelsReady.then(() => 0));
        await read(() => {
          const s = riot.save;
          s.lesson = 2;
          s.intro = s.town.seen = 1;
          s.matches = 9;
        });
      },
      // Through what is said before a match.
      talked = async (phone) => {
        for (let i = 0; i < 12; i++) {
          if ((await read(() => riot.state)) === "play") return;
          // A key would put the buttons on the glass away.
          if (phone) await page.touchscreen.tap(400, 300);
          else await page.keyboard.press("Space");
          await page.waitForTimeout(150);
        }
        assert.fail("still talking: " + (await read(() => riot.state)));
      },
      // One side is out. Rounds go on by themselves.
      fell = (ours) =>
        read((ours) => {
          for (const a of riot.sim.team)
            if ((a.side === riot.player.side) === ours) a.hp = 0;
        }, ours),
      finish = async (won, rounds = 1) => {
        for (let i = 1; i <= rounds; i++) {
          await fell(!won);
          if (i < rounds)
            await page.waitForFunction(
              (n) => riot.script.round === n && !riot.script.rest,
              i + 1,
              { timeout: 9000 },
            );
        }
        await reach(() => riot.state === "result", "the match ends");
        await page.waitForTimeout(300);
      },
      play = async () => {
        await page.click("#cups .go");
        await talked();
      },
      hall = () => page.click("#play");

    await open({ viewport: { width: 1280, height: 720 } });
    // ---------------------------------------------------- the door and sparring
    assert.ok(
      await read(() => {
        riot.openTown();
        return riot.script.places.some((q) => q.act === "cups");
      }),
      "the hall is in town",
    );
    await read(() => riot.openCups());
    await page.click('[data-cup="spar2"]');
    await play();
    assert.equal(await read(() => riot.sim.team.length), 4);
    assert.equal(await page.locator("#mates > div").count(), 1);
    await shot("cups-spar");
    // A mate who is down stays where they lie, and gets up when helped.
    await read(() => {
      for (const a of riot.sim.team.slice(2)) a.stun = a.stunMax = 9;
      riot.sim.team[1].hp = 0;
    });
    await reach(() => riot.sim.team[1].fallen > 0, "down, not out");
    await page.waitForTimeout(1300);
    assert.ok(
      await read(() => riot.sim.team[1].root.visible),
      "a body one can find",
    );
    await shot("cups-down");
    await read(() => {
      const [p, m] = riot.sim.team;
      Object.assign(p, { x: m.x + 1, y: m.y, z: m.z, vx: 0, vy: 0, vz: 0 });
      for (const a of riot.sim.team.slice(2)) a.stun = a.stunMax = 9;
    });
    await reach(() => riot.sim.team[1].hp > 0, "helped up");
    // The call, by its key.
    await read(() => {
      const [p, m, b] = riot.sim.team;
      riot.player.power = 100;
      m.stun = 0;
      Object.assign(m, { x: b.x + 4, y: b.y, z: b.z });
      for (const a of riot.sim.team.slice(2)) a.stun = a.stunMax = 9;
    });
    await page.keyboard.press("h");
    await reach(() => riot.sim.team[1].callT > 0, "somebody comes");
    assert.ok(await read(() => riot.player.power < 75), "it costs power");
    await finish(true);
    await shot("cups-spar-won");
    assert.match(await page.textContent("#menu > p"), /1 helped up/);
    await hall();

    // ------------------------------------------------------- a whole solo cup
    await page.click('[data-cup="corner"]');
    await page.click("#cups .go");
    await shot("cups-bracket");
    const foe = await read(
      () => document.querySelector("#cups footer b").textContent,
    );
    await play();
    await finish(false);
    assert.match(await page.textContent("#menu"), /One retry/);
    await hall();
    assert.equal(
      await read(() => document.querySelector("#cups footer b").textContent),
      foe,
      "the same one again",
    );
    await play();
    await finish(true);
    await hall();
    await play();
    await finish(true);
    // Between rounds one may stop, close the game and come back.
    await page.reload();
    await read(() => riot.modelsReady.then(() => 0));
    await read(() => riot.openCups());
    assert.match(await page.textContent("#cups footer"), /Final/);
    const purse = await read(() => riot.save.volts);
    await play();
    await finish(true, 2);
    await shot("cups-champion");
    assert.match(await page.textContent("h1"), /Cup\s*won/i);
    assert.ok(await read((v) => riot.save.volts >= v + 300, purse), "paid");
    await hall();
    assert.match(await page.textContent("#cups .rank"), /Local/);

    // ------------------------------------------------------------ won over
    await read(() => {
      riot.save.street.shrine = [1];
      riot.openTown();
    });
    await page.evaluate(() => riot.startStreet("shrine", 0));
    await talked();
    for (let i = 0; i < 100 && (await read(() => riot.state)) === "play"; i++) {
      await read(() => {
        riot.player.inv = 99;
        for (const a of riot.sim.team) if (a.side) a.hp = 0;
      });
      await page.waitForTimeout(100);
    }
    await reach(() => riot.state === "talk", "Dez has a word");
    await page.keyboard.press("Escape");
    await reach(() => riot.state === "result", "the street fight is won");
    await page.waitForTimeout(300);
    await page.click("#play");
    await reach(
      () => /Deal/.test(document.querySelector("#talk").textContent),
      "they say what they want",
    );
    await shot("cups-favour");
    await page.click("text=/Deal/");
    assert.equal(await read(() => riot.save.cross.ask), "shrine:0");
    // Their favour, in a match of any kind.
    await read(() => riot.openCups("cups"));
    await page.click('[data-cup="spar2"]');
    await play();
    await read(() => (riot.player.tally.parries = 5));
    await finish(true);
    assert.match(await page.textContent("#menu"), /skates for you now/);
    assert.deepEqual(await read(() => riot.save.cross.crew), ["shrine:0"]);
    await hall();
    await page.click('[data-tab="crew"]');
    await shot("cups-crew");

    // ------------------------------------- a crew cup, and the crew that calls
    await page.click('[data-tab="cups"]');
    await page.click('[data-cup="tag"]');
    await page.click("#cups .go");
    await read(() => (riot.save.cross.played = 2));
    for (let k = 0; k < 3; k++) {
      await play();
      await finish(true, k === 2 ? 2 : 1);
      await hall();
    }
    assert.equal(await read(() => riot.save.cross.call), "shrine:0");
    await shot("cups-callout");
    await play(); // "Settle it"
    assert.deepEqual(
      await read(() => [riot.sim.team.length, riot.sim.team[1].who]),
      [2, await read(() => riot.cupPage && "Stone")],
      "against the recruit and nobody else",
    );
    await finish(false);
    assert.deepEqual(
      await read(() => [riot.save.cross.gone, riot.save.cross.call]),
      [["shrine:0"], ""],
    );

    // ---------------------------------------------- walked out of a paid match
    await read(() => {
      const s = riot.save;
      s.cross.gone = [];
      s.cross.crew = s.cross.done = ["shrine:0", "metro:0", "harbor:0"];
      s.cups.won.tag = s.cups.won.block = 1;
      s.volts = 9000;
      riot.openCups("cups");
    });
    await page.click('[data-cup="outfit"]');
    await page.click("#cups .go");
    await play();
    assert.equal(await read(() => riot.sim.team.length), 6);
    assert.equal(await page.locator("#mates > div").count(), 2);
    await page.waitForTimeout(900);
    await shot("cups-three");
    // Six skaters within what a phone can draw, and nobody left standing about.
    const cost = await read(
      () =>
        new Promise((done) => {
          let n = 0,
            most = [0, 0];
          const look = () => {
            const q = riot.renderer.info.render;
            most = [Math.max(most[0], q.triangles), Math.max(most[1], q.calls)];
            if (++n < 90) requestAnimationFrame(look);
            else done(most);
          };
          look();
        }),
    );
    assert.ok(cost[0] < 300000 && cost[1] < 150, "too much to draw: " + cost);
    const bodies = await read(() => riot.sim.team.map((a) => a.body));
    for (const b of [0, 1, 2, 3])
      assert.ok(bodies.filter((q) => q === b).length <= 2, "" + bodies);
    await read(() => riot.openTown());
    assert.equal(await read(() => riot.save.cups.now), null, "that lost it");
    assert.ok(await read(() => riot.save.volts < 9000), "and the fee");
    // Afterwards four skaters are themselves again.
    assert.ok(
      await read(() => riot.everyone.slice(4).every((a) => !a.root.visible)),
    );
    await page.context().close();

    // --------------------------------------------------------------- a phone
    await open({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 2,
    });
    for (const tab of ["cups", "crew"]) {
      await read((t) => riot.openCups(t), tab);
      await page.waitForTimeout(150);
      const cut = await read(() =>
        [...document.querySelectorAll("#cups header *, #cups footer *")]
          .filter((e) => e.offsetWidth)
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return r.right > innerWidth + 1 || r.bottom > innerHeight + 1;
          })
          .map((e) => e.className + ": " + e.textContent),
      );
      assert.deepEqual(cut, [], "nothing is cut off");
    }
    await read(() => riot.openCups("cups"));
    await page.tap('[data-cup="spar2"]');
    await page.tap("#cups .go");
    await talked(true);
    await page.waitForTimeout(400);
    await read(() => {
      const [p, m, b] = riot.sim.team;
      riot.player.power = 100;
      p.lock = null;
      Object.assign(m, { x: b.x + 4, y: b.y, z: b.z });
      for (const a of riot.sim.team.slice(2)) a.stun = a.stunMax = 9;
    });
    const at = await read(() => {
        const r = document
          .querySelector('#touch b[data-b="gear"]')
          .getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      }),
      cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ ...at, id: 1 }],
    });
    await reach(() => riot.sim.team[1].callT > 0, "holding Weapon calls");
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await shot("cups-phone");
    assert.deepEqual(errors, []);
    console.log("Crossover and the cups work.");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
