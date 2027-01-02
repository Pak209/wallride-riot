// A phone held sideways, played with fingers only: the shipped HTML from the
// title to a match and back, then every move on the debug build. Keys and
// controllers take over and give back. SHOTS=folder keeps pictures.
const { chromium } = require("playwright"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./browser.cjs");
const file = (name) => "file://" + path.resolve(__dirname, "..", name);
// Real fingers, several at once.
async function phone(browser, errors) {
  const context = await browser.newContext({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 2,
    }),
    page = await context.newPage(),
    cdp = await context.newCDPSession(page),
    down = new Map();
  page.setDefaultTimeout(9000);
  page.on("pageerror", (e) => errors.push(e.stack));
  await cdp.send("Emulation.setSafeAreaInsetsOverride", {
    insets: { left: 59, right: 59, bottom: 21 },
  });
  const send = (type, fingers = [...down]) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: fingers.map(([id, [x, y]]) => ({ id, x, y })),
      }),
    spot = async (b) => {
      if (Array.isArray(b)) return b;
      const r = await page.locator(`#touch [data-b=${b}]`).boundingBox();
      return [r.x + r.width / 2, r.y + r.height / 2];
    },
    hand = {
      async on(id, at) {
        down.set(id, await spot(at));
        await send("touchStart");
      },
      async to(id, at) {
        const [x0, y0] = down.get(id),
          [x, y] = await spot(at);
        for (let i = 1; i <= 4; i++) {
          down.set(id, [x0 + ((x - x0) * i) / 4, y0 + ((y - y0) * i) / 4]);
          await send("touchMove");
        }
      },
      async off(id) {
        await send("touchEnd", [[id, down.get(id)]]); // only this one is lifted
        down.delete(id);
      },
      async tap(at, id = 9) {
        await hand.on(id, at);
        await page.waitForTimeout(40);
        await hand.off(id);
      },
    };
  return {
    page,
    hand,
    reach: (f, why, arg = null) =>
      page
        // At every picture, so that the next finger comes in time.
        .waitForFunction(f, arg, { timeout: 6000, polling: "raf" })
        .catch(() => assert.fail(why)),
    shot: (n) =>
      process.env.SHOTS &&
      page.screenshot({
        path: path.join(process.env.SHOTS, "touch-" + n + ".jpg"),
        type: "jpeg",
        quality: 80,
      }),
  };
}
async function shipped(browser, errors) {
  const { page, hand, reach, shot } = await phone(browser, errors);
  await page.goto(file("Wallride-Riot-Demo.html"));
  await shot("title");
  assert.match(await page.textContent("#menu > p"), /Tap to skate/);
  await intoTown(page, hand);
  await page.waitForSelector("#touch [data-b=attack]");
  await hand.on(1, [150, 300]);
  await hand.to(1, [150, 240]);
  const speed = () => parseInt(document.querySelector("#speed").textContent);
  await reach(
    () => parseInt(document.querySelector("#speed").textContent) > 20,
    "the left thumb skates: " + (await page.evaluate(speed)),
  );
  await shot("skate");
  await hand.off(1);
  await hand.tap("pause");
  await page.waitForSelector("#bag");
  assert.ok(!(await page.isVisible("#touch")));
  await page.tap("#play");
  await page.waitForSelector("#touch [data-b=attack]");
}
// From the picture onto the street: a tap, no course yet, and the welcome.
async function intoTown(page, hand) {
  await hand.tap([600, 200]);
  // The tap that began it has chosen nobody.
  await page.waitForTimeout(500);
  assert.match(await page.textContent("#talk nav .go"), /Kiri/);
  await page.tap("#talk nav .go");
  await page.tap("#talk nav button >> nth=1");
  await page.tap("#talk .skip");
  await page.waitForSelector("#radar:visible");
}
// The town by fingers alone: the map, a ride to the marker, and through it.
async function town(browser, errors) {
  const { page, hand, reach, shot } = await phone(browser, errors),
    read = (f, x) => page.evaluate(f, x),
    middle = async (q) => {
      const b = await page.locator(q).boundingBox();
      return [b.x + b.width / 2, b.y + b.height / 2];
    };
  await page.goto(file("Wallride-Riot-Debug.html"));
  await read(() => riot.modelsReady.then(() => 0));
  await intoTown(page, hand);
  await page.waitForTimeout(300);
  await shot("town");
  // Nothing on the glass lies over anything else that is tapped.
  const spots = await page.$$eval(
    "#touch b:not([hidden]), #radar, #bagbar b:not([hidden])",
    (l) =>
      l.map((e) => {
        const r = e.getBoundingClientRect();
        return [e.dataset.b || e.id || "slot", r.x, r.y, r.right, r.bottom];
      }),
  );
  for (const [i, a] of spots.entries()) {
    assert.ok(a[1] >= 59 && a[3] <= 785 && a[2] >= 0 && a[4] <= 390, a[0]);
    for (const b of spots.slice(i + 1)) {
      const w = Math.min(a[3], b[3]) - Math.max(a[1], b[1]),
        h = Math.min(a[4], b[4]) - Math.max(a[2], b[2]);
      assert.ok(w < 9 || h < 9, `${a[0]} lies over ${b[0]}`);
    }
  }
  const wide = () => document.querySelector("#radar").matches(".wide");
  assert.match(await page.textContent("#hint"), /^Tap the round map/);
  await hand.tap(await middle("#radar"));
  await reach(wide, "the radar opens the map");
  await shot("map");
  await hand.tap([600, 200]);
  await reach(
    () => !document.querySelector("#radar").matches(".wide"),
    "a tap closes it",
  );
  assert.equal(await read(() => riot.state), "play");
  // A few buttons, and none for a fight.
  assert.deepEqual(
    await page.$$eval("#touch b:not([hidden])", (l) =>
      l.map((e) => e.dataset.b).sort(),
    ),
    ["attack", "auto", "dash", "guard", "jump", "pause", "trick"],
  );
  // Auto takes the skater to the next chapter; the big button starts it.
  await read(() => {
    const s = riot.script.spot;
    Object.assign(riot.player, { x: s.x * 0.6, z: s.z * 0.6, y: 0 });
  });
  await hand.tap("auto");
  await reach(() => riot.player.auto, "Auto rides");
  await shot("auto");
  await reach(() => riot.script.near?.id === "chapter", "to the marker");
  await reach(() => !riot.player.auto, "and hands back");
  await page.waitForTimeout(100);
  assert.ok(await page.isVisible("#touch .door"), "the big button opens it");
  await shot("door");
  // The thumb takes over from it at any time.
  await read(() => Object.assign(riot.player, { x: 0, z: 20, y: 0 }));
  await hand.tap("auto");
  await reach(() => riot.player.auto, "Auto rides again");
  await hand.on(1, [150, 300]);
  await hand.to(1, [150, 240]);
  await reach(() => !riot.player.auto, "until the thumb steers");
  await hand.off(1);
  // Into a hall by its door, and out of it from the pause screen.
  await read(() => {
    const q = riot.script.places.find((q) => q.id === "dome");
    Object.assign(riot.player, { x: q.x, z: q.z, y: 0, vx: 0, vz: 0 });
  });
  await reach(() => riot.script.near?.id === "dome", "the door answers");
  await hand.tap("attack");
  await reach(() => !riot.script && riot.sim.time > 0.3, "a match in the dome");
  await shot("dome");
  await hand.tap("pause");
  await page.tap("#home");
  await reach(() => riot.script?.town && riot.state === "play", "back in town");
}
async function moves(browser, errors) {
  const { page, hand, reach, shot } = await phone(browser, errors),
    read = (f, x) => page.evaluate(f, x);
  await page.goto(file("Wallride-Riot-Debug.html") + "?stun=off");
  await read(() => riot.modelsReady.then(() => 0));
  await intoTown(page, hand);
  // Every button of the pause screen is there without scrolling.
  // With every move won.
  await read(() => {
    riot.save.avatars[0].level = 8;
    Object.assign(riot.save.story, {
      rook: 1,
      attic: 1,
      sump: 1,
      vane: 1,
      hopscotch: 1,
      encore: 1,
      crown: 1,
    });
  });
  await read(() => riot.start(false));
  await hand.tap("pause");
  for (const q of "play home".split(" ")) {
    const b = await page.locator("#" + q).boundingBox();
    assert.ok(b.y > 0 && b.y + b.height <= 390 && b.height >= 40, q);
    assert.ok(b.x >= 59 && b.x + b.width <= 785, q + " keeps off the notch");
  }
  await page.tap("#home");
  // Typing on the phone's own keyboard is no reason to put the glass away.
  await read(() => riot.openLobby());
  await page.tap("#lobby input");
  await page.keyboard.type("Zed");
  assert.equal(await read(() => riot.input.held), "touch");
  await page.tap("#lobby header button");

  await read(() => (riot.setMap("district"), riot.start(false)));
  await reach(() => riot.state === "play", "a match starts");
  // Rivals wait far off, so that what follows is the fingers' doing.
  await read(() => {
    window.rival = riot.sim.team[1];
    // What is over in a moment is noted at every step, not looked for.
    window.seen = new Set();
    const read = riot.input.read;
    riot.input.read = function (...all) {
      const p = riot.player;
      if (p.move) seen.add(p.move.id);
      if (p.parry > 0) seen.add("parry");
      if (p.dodgeT > 0) seen.add("dodge");
      if (p.vy > 12) seen.add("high");
      if (p.shot.back) seen.add("back");
      if (p.charge > 0.5) seen.add("charged");
      if (rival.hp < rival.maxHp) seen.add("hurt");
      return read.apply(this, all);
    };
    // Weapons stay on the ground: with one in the hands, a held Attack is that.
    for (const d of riot.sim.drops) if (d.spot.kind !== "item") d.ready = 1e9;
    Object.assign(riot.player, { gear: "", hand: -1 });
    for (const a of riot.sim.team.slice(1)) {
      a.bot = false;
      // Whatever it had in mind last, it would go on doing.
      for (const k in a.intent) if (a.intent[k] === true) a.intent[k] = false;
      Object.assign(a.intent, { aim: null, steer: 0, slot: 0, rest: true });
    }
  });
  const put = (o, near = 0) =>
    read(
      ([o, near]) => {
        const p = riot.player;
        Object.assign(
          p,
          {
            x: 0,
            y: 0,
            z: -8,
            vy: 0,
            yaw: 0,
            speed: 0,
            mode: "ground",
            move: null,
            engaged: false,
            engage: 0,
            railCool: 0,
            rise: 0,
            wallCool: 0,
            stun: 0,
            down: 0,
            cool: 0,
            hp: p.maxHp,
            power: 100,
            boostCool: 0,
            fade: 0,
            hitT: 0,
            step: 0,
            jabs: 0,
            buf: "",
          },
          o,
        );
        seen.clear();
        riot.chase.yaw = p.yaw;
        p.vx = Math.sin(p.yaw) * p.speed;
        p.vz = Math.cos(p.yaw) * p.speed;
        riot.sim.team.slice(1).forEach((a, i) =>
          Object.assign(
            a,
            { hp: a.maxHp, stun: 0, down: 0, vx: 0, vz: 0, vy: 0, y: 0 },
            { speed: 0, mode: "ground", move: null, inv: 0, hitT: 0 },
            { waryT: 0 }, // nobody remembers the blows of the round before
            { kvx: 0, kvy: 0, kvz: 0 },
            near && !i ? { x: p.x, z: p.z + near } : { x: 30 + 4 * i, z: 30 },
          ),
        );
      },
      [o, near],
    );
  const player = (k) => read((k) => riot.player[k], k);

  // Skate, and turn the camera at the same time.
  await put({});
  await hand.on(1, [150, 300]);
  await hand.to(1, [150, 240]);
  await reach(() => riot.player.speed > 6, "skate");
  const yaw = await read(() => riot.chase.yaw);
  await hand.on(2, [480, 170]);
  await hand.to(2, [560, 170]);
  await reach((y) => Math.abs(riot.chase.yaw - y) > 0.3, "camera", yaw);
  assert.ok((await player("speed")) > 6, "still skating");
  await hand.off(2);
  // Guard with the stick held is a powerslide, let go it bursts.
  await put({ speed: 15 });
  await hand.on(2, "guard");
  await hand.to(1, [260, 260]);
  await reach(() => riot.player.sliding, "powerslide");
  await shot("slide");
  await hand.off(2);
  await hand.off(1);

  // Fists.
  await put({}, 1.6);
  await read(() => (riot.player.bestCombo = 0));
  for (let i = 0; i < 8; i++) {
    await hand.tap("attack");
    await page.waitForTimeout(60);
  }
  await reach(() => riot.player.bestCombo >= 2, "light blows land");
  await put({}, 1.6);
  await hand.on(2, "attack");
  await reach(() => seen.has("charged"), "held to charge");
  await hand.off(2);
  await reach(() => seen.has("hurt"), "and it lands");
  await put({}, 1.6);
  await hand.on(2, "guard");
  await reach(() => riot.player.guard, "guard");
  await hand.to(2, "attack");
  await reach(() => seen.has("upper"), "launcher");
  await hand.off(2);
  // A style move, and its finisher: on from Attack to Guard, and back.
  for (const style of [0, 1, 3]) {
    await put({ style }, 1.6);
    await hand.on(2, "attack");
    await hand.to(2, "guard");
    const id = style > 1 ? "slipFast" : "slip";
    if (style)
      await reach((id) => seen.has(id), "slide into the style move", id);
    await hand.to(2, "attack");
    if (style > 2) {
      await reach(() => seen.has("circuit"), "and into its finisher");
      await shot("style");
    }
    await page.waitForTimeout(300);
    await hand.off(2);
    await reach(() => !riot.player.move, "and it is over");
    assert.equal(
      await read(() => seen.has("slip") || seen.has("slipFast")),
      style > 0,
    );
    assert.equal(await read(() => seen.has("circuit")), style > 2);
  }
  await put({ style: 0 });
  await hand.tap("guard");
  await reach(() => seen.has("parry"), "parry");
  await put({});
  await hand.tap("dash");
  await reach(() => seen.has("dodge"), "dodge");
  await put({});
  await hand.on(2, "special");
  await reach(() => seen.has("spin"), "shockwave");
  await hand.off(2);
  await put({});
  await hand.tap("special");
  await reach(() => seen.has(riot.player.prof.signature), "special");
  await put({}, 5);
  await hand.tap("lock");
  await reach(() => !!riot.player.lock, "lock on");
  await shot("lock");
  await hand.tap("lock");
  await reach(() => !riot.player.lock, "and off");

  // Off the ground.
  await put({});
  await hand.tap("jump");
  await reach(() => riot.player.mode === "air", "jump");
  await put({ x: 6, speed: 12 });
  await hand.on(2, "dash");
  await reach(() => riot.input.raw.buttons[7].value === 1, "boost");
  await hand.to(2, "jump");
  await reach(() => seen.has("high"), "one thumb: boosted jump");
  await hand.off(2);
  await hand.on(1, [150, 300]);
  await hand.to(1, [150, 240]);
  const limit = await read(() => riot.limit);
  await put({ x: limit - 0.5, z: -20, speed: 15 });
  await hand.on(2, "jump");
  await reach(() => riot.player.mode === "wall", "wall ride");
  await shot("wall");
  await hand.off(1);
  await page.waitForTimeout(80);
  await hand.off(2);
  await reach(
    () => riot.player.mode === "air" && riot.player.vx < -5,
    "wall launch",
  );
  await hand.on(1, [150, 300]);
  await hand.to(1, [150, 240]);
  await put({ x: 10, z: -9, speed: 15 });
  await reach(() => riot.player.mode === "grind", "grind");
  await hand.off(1);

  // The bag: throw the boomerang and call it back, take slots by tapping them.
  await put({});
  await read(() => {
    const p = riot.player;
    Object.assign(p.bag[0], { kind: "BOOMERANG", uses: 8, max: 8, cool: 0 });
    p.hand = 0;
    p.gear = "BOOMERANG";
    p.uses = 8;
  });
  await page.waitForSelector("#touch [data-b=gear]:visible");
  await hand.tap("gear");
  await reach(() => riot.player.shot.live, "the boomerang flies");
  await page.waitForTimeout(120);
  await hand.tap("gear");
  await reach(() => seen.has("back"), "and is called back");
  await reach(() => !riot.player.shot.live, "and caught");
  const slot = async (n) => {
    const b = await page.locator(`#bagbar b:nth-child(${n})`).boundingBox();
    await hand.tap([b.x + b.width / 2, b.y + b.height / 2]);
  };
  await slot(1);
  await reach(() => riot.player.hand === -1, "a slot put away");
  await read(() => {
    const d = riot.sim.drops.find((d) => d.spot.kind === "item");
    riot.player.bag[3] = riot.player.bag[4] = null;
    Object.assign(d, { type: "SHIELD", tier: 1, fresh: false, ready: 0 });
    Object.assign(riot.player, { x: d.x, y: d.y, z: d.z });
  });
  await reach(() => riot.player.bag[3]?.kind === "SHIELD", "pickup");
  await slot(4);
  await reach(() => riot.player.shield > 30, "power-up");
  // Swap comes up only over something to swap for.
  assert.ok(!(await page.isVisible("#touch [data-b=swap]")));

  // Nothing scrolled, zoomed or was selected by all that.
  assert.deepEqual(
    await read(() => [
      scrollX,
      scrollY,
      visualViewport.scale,
      getSelection().toString(),
    ]),
    [0, 0, 1, ""],
  );

  // A key puts the glass away, a finger brings it back; so does a controller.
  await page.keyboard.press("q");
  assert.ok(!(await page.isVisible("#touch")), "a key hides it");
  await reach(
    () => document.querySelector("#skills").textContent.startsWith("C "),
    "and the keys have their names back",
  );
  await hand.tap([400, 200]);
  assert.ok(await page.isVisible("#touch"), "a finger shows it");
  await read(() => {
    const buttons = Array.from({ length: 17 }, () => ({ value: 0 }));
    window.fake = {
      connected: true,
      mapping: "standard",
      axes: [0, 0, 0, 0],
      buttons,
    };
    navigator.getGamepads = () => [fake];
  });
  await page.waitForTimeout(100);
  assert.ok(await page.isVisible("#touch"), "one that lies there does not");
  await read(() => (fake.buttons[0] = { pressed: true, value: 1 }));
  await reach(() => riot.input.held === true, "a controller hides it");
  assert.ok(!(await page.isVisible("#touch")));
  await read(() => (navigator.getGamepads = () => []));
  await hand.tap([400, 200]);

  // Upright: paused, and told to turn.
  await page.setViewportSize({ width: 390, height: 844 });
  await reach(() => riot.state === "pause", "upright pauses");
  assert.ok(await page.isVisible("#turn"));
  await page.setViewportSize({ width: 844, height: 390 });
  assert.ok(!(await page.isVisible("#turn")));
  await page.tap("#play");
  await hand.on(3, "attack");
  await hand.tap("pause", 4);
  assert.equal(await read(() => riot.state), "pause", "pause, two-handed");
  await hand.off(3);
  await page.tap("#home");
  await reach(() => riot.script?.town && riot.state === "play", "home is town");
}
// The course names what is on the glass, and its card is tapped.
async function course(browser, errors) {
  const { page, hand, reach, shot } = await phone(browser, errors);
  await page.goto(file("Wallride-Riot-Debug.html"));
  await page.evaluate(() => riot.modelsReady.then(() => 0));
  await hand.tap([600, 200]);
  await page.waitForSelector("#talk");
  await page.evaluate(() => riot.startLesson());
  await reach(() => riot.state === "play" && riot.script, "course");
  await page.waitForSelector("#coach p kbd");
  assert.match(await page.textContent("#coach p"), /Left thumb/);
  await shot("course");
  const press = async (q) => {
    const b = await page.locator(q).boundingBox();
    await hand.tap([b.x + b.width / 2, b.y + b.height / 2]);
  };
  await press("#coach .skip");
  await reach(() => riot.script.at === 1, "skip by a tap");
  assert.match(await page.textContent("#coach p"), /Hold Dash/);
  await press("#coach .again");
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => riot.script.at), 1);
  // The card leaves the left thumb its stick, and every drill that wants more
  // than one button is done by one sliding thumb.
  const fits = async (what) => {
    const card = await page.locator("#coach").boundingBox(),
      stick = await page.evaluate(
        () => riot.input.touch.rest.y - 62 * riot.input.touch.k,
      );
    assert.ok(
      card.y + card.height <= stick + 4,
      `${what}: the card ends at ${card.y + card.height}, the stick begins at ${stick}`,
    );
  };
  await page.evaluate(() => {
    riot.save.avatars[0].level = 8;
    Object.assign(riot.save.story, {
      rook: 1,
      attic: 1,
      sump: 1,
      vane: 1,
      hopscotch: 1,
      encore: 1,
      crown: 1,
    });
  });
  for (const [stage, name, path] of [
    [2, "Launcher", ["guard", "attack", "jump", "attack"]],
    [2, "Dive kick", ["jump", "attack"]],
    [3, "Dodge", ["dash", "attack"]],
  ]) {
    await page.evaluate((stage) => riot.startLesson(stage), stage);
    await reach(() => riot.state === "play" && riot.script, name);
    await page.waitForTimeout(200);
    for (let i = 0; i < 6; i++) {
      if ((await page.textContent("#coach b")) === name) break;
      const at = await page.evaluate(() => riot.script.at);
      await press("#coach .skip");
      await reach((at) => riot.script.at !== at, "skip", at);
      await page.waitForTimeout(80);
    }
    await reach(
      (name) => document.querySelector("#coach b").textContent === name,
      name,
      name,
    );
    await page.waitForTimeout(700);
    await fits(name);
    assert.ok(await page.isVisible("#touch .lead"), "the way is drawn");
    await shot("lesson-" + name.replace(" ", "-"));
    const at = await page.evaluate(() => riot.script.at);
    let done = false;
    for (let go = 0; go < 14 && !done; go++) {
      // Near the hologram, looking at it; for the dodge, as it swings.
      await page.evaluate(() => {
        const [p, d] = riot.sim.team,
          yaw = Math.atan2(d.x - p.x, d.z - p.z);
        Object.assign(p, { x: d.x - Math.sin(yaw) * 1.7, yaw, power: 100 });
        Object.assign(p, {
          z: d.z - Math.cos(yaw) * 1.7,
          y: d.y,
          vx: 0,
          vz: 0,
        });
        riot.chase.reset(yaw);
      });
      if (name === "Dodge")
        await page
          .waitForFunction(
            () => {
              const d = riot.sim.team[1];
              return d.move && d.mt < d.move.w && d.mt > d.move.w * 0.35;
            },
            null,
            { timeout: 5000, polling: 16 },
          )
          .catch(() => 0);
      await hand.on(5, path[0]);
      for (const b of path.slice(1)) await hand.to(5, b);
      if (!go) await shot("slide-" + name.replace(" ", "-"));
      await hand.off(5);
      done = await page
        .waitForFunction((at) => riot.script.at !== at, at, { timeout: 2200 })
        .then(
          () => true,
          () => false,
        );
    }
    assert.ok(done, name + " is done by one thumb");
  }
}
// A newcomer's first fight: the buttons say what they are, nothing lies over
// them, and what comes next is there to be seen.
async function newcomer(browser, errors) {
  const { page, hand, reach, shot } = await phone(browser, errors),
    read = (f, x) => page.evaluate(f, x),
    label = (b) =>
      read(
        (b) =>
          getComputedStyle(
            document.querySelector(`#touch [data-b=${b}]`),
            ":after",
          ).content,
        b,
      );
  await page.goto(file("Wallride-Riot-Debug.html"));
  await read(() => riot.modelsReady.then(() => 0));
  await intoTown(page, hand);
  assert.match(await label("attack"), /Attack/, "named from the start");
  assert.match(await label("auto"), /Auto-skate/);
  assert.match(await page.textContent("#life .next"), /Next: Wall launch.*2/);
  await shot("new-town");
  await read(() => riot.startChapter(0));
  // It begins with the intro, which the pause screen can leave out.
  await reach(() => riot.state === "play" && riot.script?.intro, "the intro");
  await shot("new-intro");
  await hand.tap("pause");
  await reach(() => riot.state === "pause", "the intro pauses");
  assert.equal(await page.textContent("#skip"), "Skip the intro");
  await page.tap("#skip");
  await reach(() => riot.script?.chapter, "chapter 1 after the intro");
  for (let i = 0; i < 9 && (await page.isVisible("#talk")); i++) {
    await page.tap("#talk .skip").catch(() => 0);
    await page.waitForTimeout(150);
  }
  await reach(() => riot.state === "play" && riot.script?.chapter, "chapter 1");
  await read(() => {
    window.over = [];
    window.looked = { bars: 0, off: 0, words: 0 };
    const box = (e) => e.getBoundingClientRect(),
      look = () => {
        if (riot.state === "play") {
          const keys = [...document.querySelectorAll("#touch b")].filter(
              (b) => !b.hidden,
            ),
            signs = [...document.querySelectorAll("#bars i")].filter(
              (b) => !b.hidden,
            ),
            msg = document.querySelector("#msg");
          looked.bars += signs.length;
          looked.off += signs.filter((b) => b.matches(".off")).length;
          if (msg.textContent) (signs.push(msg), looked.words++);
          for (const s of signs)
            for (const k of keys) {
              const a = box(s),
                b = box(k),
                w = Math.min(a.right, b.right) - Math.max(a.left, b.left),
                h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
              // A bar on its way to the side may still touch an edge.
              if (w > 12 && h > 5)
                over.push((s.dataset.who || s.textContent) + " " + k.dataset.b);
            }
        }
        requestAnimationFrame(look);
      };
    look();
    // Nobody is beaten before all of them have been round the player.
    riot.player.maxHp = riot.player.hp = 9999;
  });
  await shot("new-fight");
  for (let i = 0; i < 24; i++) {
    await hand.tap("attack");
    await page.waitForTimeout(260);
    // Look the other way now and then, so that they are out of view.
    if (i % 6 === 3) await read(() => (riot.chase.yaw += 2.2));
    if (i === 16) await shot("new-wave");
  }
  const { over, looked } = await read(() => ({ over, looked }));
  assert.ok(looked.bars > 100 && looked.off > 20 && looked.words, looked);
  assert.ok(
    over.length <= looked.bars * 0.02,
    `${over.length} of ${looked.bars}: ${[...new Set(over)].join(", ")}`,
  );
  console.log("names over buttons:", over.length, "of", JSON.stringify(looked));
  await read(() => (riot.player.maxHp = riot.player.hp = 1));
  await page.waitForSelector("#report .ahead", { timeout: 40000 });
  assert.match(await page.textContent("#report .ahead"), /Next: .*XP to go/);
  await page.waitForTimeout(500);
  await shot("new-report");
  await page.tap("#home");
  await reach(() => riot.script?.town && riot.state === "play", "town");
  await reach(
    () =>
      /skill point.*Pagoda/.test(document.querySelector("#hint").textContent),
    "the point that waits is spoken of",
  );
  await shot("new-back");
  // And the names go once one has played a little.
  await read(() => (riot.save.matches = 5));
  await reach(() => !document.documentElement.matches(".names"), "names go");
}
(async () => {
  const browser = await launch(chromium),
    errors = [];
  try {
    await shipped(browser, errors);
    // By itself: to a page beside others the browser brings fingers a second
    // late, and a combo is over by then.
    await moves(browser, errors);
    await Promise.all([course(browser, errors), town(browser, errors)]);
    await newcomer(browser, errors);
    assert.deepEqual(errors, []);
    console.log(
      "Touch: town, map, auto-skate, menus, skating, camera, blows, charge, guard, parry, launcher, dodge, powers, lock, jump, boosted jump, wallride, launch, grind, slide, boomerang, bag, pause, course and handing over passed",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
