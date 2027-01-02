// The training course and the story in a real browser, by mouse and keyboard.
const { chromium } = require("playwright"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./browser.cjs"),
  course = require("./course.cjs");
(async () => {
  const browser = await launch(chromium);
  try {
    await course(browser);
    const page = await browser.newPage({
      viewport: { width: 1100, height: 650 },
    });
    const errors = [],
      shot = (name) =>
        process.env.SHOTS &&
        page.screenshot({ path: path.join(process.env.SHOTS, name + ".png") });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      "file://" + path.resolve(__dirname, "../Wallride-Riot-Debug.html"),
    );
    await page.evaluate(() => riot.modelsReady.then(() => 0));
    const read = (f) => page.evaluate(f),
      state = () => read(() => riot.state),
      reach = (f, why, timeout = 6000) =>
        page
          .waitForFunction(f, null, { timeout, polling: 16 })
          .catch(() => assert.fail(why));
    // A newcomer is asked once, and is in the first fight of the story.
    assert.equal(await state(), "title");
    assert.ok(await read(() => riot.script.town), "the town is behind it");
    await page.keyboard.press("Space");
    assert.equal(await state(), "talk");
    await reach(() => document.querySelector("#talk nav .go"), "who one is");
    await page.keyboard.press("Enter"); // the first of the four
    await reach(
      () => document.querySelectorAll("#talk nav button").length === 2,
      "two answers",
    );
    await page.keyboard.press("Enter"); // the first answer has the focus
    // The intro: the parcel, the ambush, the garage, and the rocket lit.
    await reach(() => riot.state === "play" && riot.script.intro, "the intro");
    assert.ok(await read(() => riot.script.phase === "walk"));
    await page.waitForTimeout(150);
    await page.keyboard.press("KeyT"); // auto-skate knows the way
    const talked = async (name, lines) => {
      await reach(() => riot.state === "talk", name, 32000);
      await shot("intro-" + name);
      const cards = new Set();
      for (let i = 0; i < lines; i++) {
        assert.equal(await state(), "talk", name + " line " + i);
        const card = await read(
          () => document.querySelector("#talk .card strong")?.textContent || "",
        );
        cards.add(card);
        await page.keyboard.press("Space"); // the whole line
        await page.keyboard.press("Space"); // and the next
      }
      return cards;
    };
    // On the way somebody goes up the tower, and the sticks are not ours.
    await reach(() => riot.script.star, "somebody on the tower", 20000);
    assert.ok(await read(() => !document.querySelector("#watch").hidden));
    await page.waitForTimeout(1200);
    await page.keyboard.press("Space"); // in a hurry
    await talked("sight", 3);
    assert.ok(await read(() => document.querySelector("#watch").hidden));
    await page.keyboard.press("KeyT");
    await talked("ambush", 3);
    assert.ok(await read(() => riot.script.phase === "chase"));
    assert.ok((await talked("rescue", 9)).has("Kick Coils"));
    assert.ok(await read(() => riot.script.phase === "coils"));
    await page.keyboard.down("KeyW");
    await page.keyboard.down("ShiftLeft");
    const last = await talked("ready", 2);
    assert.ok(last.has("Night Shift"), [...last].join());
    await page.keyboard.up("ShiftLeft");
    await page.keyboard.up("KeyW");
    assert.equal(await read(() => riot.save.intro), 1);
    await reach(() => riot.state === "play" && riot.script.chapter, "a fight");
    const said = (t) =>
      page
        .waitForFunction(
          (t) => document.querySelector("#hud").textContent.includes(t),
          t,
          { timeout: 6000, polling: 16 },
        )
        .catch(() => assert.fail("Dez says: " + t));
    await said("skate at them");
    await shot("first");
    await page.keyboard.down("KeyW");
    await said("Get close");
    await page.keyboard.up("KeyW");
    await read(() => {
      const light = { id: "light1", kb: 0, stop: 0 };
      for (let i = 0; i < 3; i++)
        riot.sim.emit("hit", riot.player, riot.sim.team[1], light, 1);
    });
    await said("Skate along a wall");
    // It is won, and from there the way is into town, with its welcome.
    for (let i = 0; i < 150 && (await state()) === "play"; i++) {
      await read(() => {
        riot.player.inv = 99;
        for (const a of riot.sim.team) if (a.side) a.hp = 0;
      });
      await page.waitForTimeout(100);
    }
    await reach(() => riot.state === "talk", "a word after it");
    await page.keyboard.press("Escape");
    await reach(() => riot.state === "result", "won");
    assert.ok((await page.textContent("#play")).includes("Into the town"));
    await page.click("#play");
    await reach(() => riot.state === "talk" && riot.script.town, "welcome");
    await page.click("#talk .skip");
    await reach(() => riot.state === "play" && riot.script.town, "in town");
    assert.equal(await read(() => riot.save.town.seen), 1);
    // The rest of this starts from nothing again.
    await read(() => {
      delete riot.save.story.wheels;
      riot.startLesson(0);
    });
    await reach(
      () => document.querySelector("#coach b").textContent === "Skate",
      "the first card",
    );
    // An enemy turns up for the fighting drills and nobody can lose.
    await read(() => {
      const S = riot.script;
      while (S.step.name !== "Combo") (S.skip(riot.sim), S.tick(riot.sim, 1));
    });
    await reach(() => riot.sim.team[1].hp > 0, "a hologram enemy");
    await read(() => (riot.player.hp = 1));
    await page.waitForTimeout(100);
    assert.ok((await read(() => riot.player.hp)) > 20, "kept on their feet");
    // Pausing and coming back keeps the place.
    await page.keyboard.press("Escape");
    assert.equal(await state(), "pause");
    assert.ok(await page.isVisible("#home"));
    await page.keyboard.press("Escape");
    assert.equal(await page.textContent("#coach b"), "Combo");
    const volts = await read(() => riot.save.volts);
    for (let i = 0; i < 40 && (await state()) === "play"; i++) {
      await page.click("#coach .skip").catch(() => {});
      await page.waitForTimeout(60);
    }
    await reach(() => riot.state === "result", "course over");
    assert.ok((await page.textContent("h1")).includes("Ready"));
    assert.equal(await read(() => riot.save.lesson), 1);
    assert.equal(await read(() => riot.save.volts), volts + 300);
    // On to the story.
    await page.click("#play");
    assert.ok(await read(() => riot.state === "play" && riot.script.town));
    await page.keyboard.press("Escape");
    for (const b of ["#home", "#map"]) assert.ok(await page.isHidden(b));
    await page.keyboard.press("Escape");
    await read(() => riot.openStory()); // Dez's garage
    assert.equal(await state(), "story");
    assert.equal(await page.locator("#chapters .chapter").count(), 20);
    assert.equal(await page.locator("#chapters .chapter.locked").count(), 17);
    await page.click("#chapters .chapter >> nth=4");
    assert.ok(await page.locator("#chapters .go").isDisabled(), "locked");
    await page.click("#chapters .chapter >> nth=0");
    await read(() => riot.save.friends.push(1, 2, 3)); // found meanwhile
    await read(() => riot.openStory());
    await page.click("#chapters .face >> nth=2");
    assert.equal(
      await read(() => localStorage.getItem("wallride-riot-skater")),
      "2",
    );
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
    await page.keyboard.press("Space");
    await reach(
      () => riot.state === "play" && riot.script.town,
      "no second welcome",
    );
    await read(() => riot.openStory());
    assert.equal(await state(), "story");
    assert.equal(await page.locator("#chapters .chapter.locked").count(), 16);
    assert.ok((await page.textContent("#chapters .sum")).includes("of 60"));
    await page.keyboard.press("Escape");
    assert.ok(await read(() => riot.state === "play" && riot.script.town));
    await read(() => riot.start(false));
    assert.equal(await state(), "play");
    assert.equal(await read(() => riot.script), null);
    assert.equal(await read(() => riot.sim.team.filter((a) => a.hp).length), 4);
    assert.ok(await read(() => riot.sim.team.every((a) => !a.side)));
    // Beating a boss wins the move of the crew, with a drill of its own.
    await read(() => {
      Object.assign(riot.save.story, { post: 1 });
      riot.startChapter(2);
    });
    await page.keyboard.press("Escape");
    assert.equal(await state(), "play");
    assert.ok(!(await read(() => riot.player.can.boost)));
    for (let i = 0; i < 150 && (await state()) === "play"; i++) {
      await read(() => {
        riot.player.inv = 99;
        for (const a of riot.sim.team) if (a.side) a.hp = 0;
      });
      await page.waitForTimeout(100);
    }
    await reach(() => riot.state === "talk", "the boss's last words");
    await page.keyboard.press("Escape");
    assert.equal(await state(), "result");
    assert.match(await page.textContent("#report"), /Full boost is yours/);
    assert.match(
      await page.textContent("#report"),
      /Redline pipes dropped by Neon Rook/,
    );
    assert.equal(
      await read(() => riot.save.avatars[riot.player.id].mod),
      "redline",
      "the mod is on the skates",
    );
    assert.match(await page.textContent("#play"), /^Try your new move/);
    await shot("move-won");
    await page.click("#play");
    assert.equal(await state(), "play");
    await reach(
      () => document.querySelector("#coach b").textContent === "Full boost",
      "the drill of the move",
    );
    assert.ok(await read(() => riot.player.can.boost && !riot.player.can.leap));
    await page.waitForTimeout(1500);
    await shot("move-drill");
    await page.click("#coach .skip");
    await reach(() => riot.state === "result", "the drill ends");
    assert.match(await page.textContent("h1"), /yours/);
    await shot("move-yours");
    await page.click("#play");
    assert.equal(await state(), "talk", "on to the next crew");
    assert.equal(await read(() => riot.script.chapter.id), "floors");
    await page.keyboard.press("Escape");
    await reach(
      () =>
        document.querySelector("#clock").textContent.includes("Gate 0 of 12"),
      "the race in the car park",
    );
    await shot("move-floors");
    await read(() => riot.openStory());
    assert.equal(await page.locator("#chapters .move.on").count(), 1);
    await shot("move-map");
    // Somebody of a crew on their corner: a talk, a fight, and the boss hears of it.
    await read(() => riot.openTown());
    const met = await read(() => {
      const q = riot.script.places.find(
        (q) => q.act === "gang" && q.crew === "parking",
      );
      Object.assign(riot.player, { x: q.x, y: q.y, z: q.z + 1.5 });
      riot.script.opened = q;
      return q.n;
    });
    await reach(
      () => document.querySelectorAll("#talk nav button").length === 2,
      "they talk first",
    );
    assert.match(await page.textContent("#talk .card"), /0 of 3/);
    await page.click("#talk nav .go");
    await reach(() => riot.script.chapter?.street, "the fight");
    const purse = await read(() => riot.save.volts);
    for (let i = 0; i < 100 && (await state()) === "play"; i++) {
      await read(() => {
        riot.player.inv = 99;
        for (const a of riot.sim.team) if (a.side) a.hp = 0;
      });
      await page.waitForTimeout(100);
    }
    await reach(() => riot.state === "talk", "Dez has a word");
    await page.keyboard.press("Escape");
    assert.equal(await state(), "result");
    assert.match(await page.textContent("h1"), /Corner/);
    assert.match(await page.textContent("#report"), /1 of 3 of Level Zero/);
    assert.deepEqual(await read(() => riot.save.street), { parking: [met] });
    assert.ok((await read(() => riot.save.volts)) >= purse + 60);
    await shot("street-won");
    await page.click("#play");
    // Whoever was beaten says what it would take to skate along.
    await reach(
      () => document.querySelectorAll("#talk nav button").length === 2,
      "an offer",
    );
    await page.click("text=/Not now/");
    assert.ok(await read(() => riot.state === "play" && riot.script.town));
    assert.notEqual(
      await read(
        () => riot.script.places.find((q) => q.id === "gang-parking").n,
      ),
      met,
      "somebody else is out now",
    );
    assert.deepEqual(errors, []);
    console.log(
      "Browser: first question, course, story map, chapter, stars, saving passed",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
