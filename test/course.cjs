// The training course in a real browser, from the title screen's button to
// the result screen, by keys and by a made-up controller. Frames are handed
// out one at a time, so that a slow machine sees the same course as a fast one.
const path = require("path"),
  assert = require("node:assert/strict");
const URL = "file://" + path.resolve(__dirname, "../Wallride-Riot-Debug.html");

async function open(browser, size = { width: 1280, height: 720 }) {
  const page = await browser.newPage({ viewport: size });
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.addInitScript(() => {
    let queue = [],
      time = 0;
    window.requestAnimationFrame = (f) => queue.push(f);
    window.frames_ = (n, each) => {
      for (let i = 0; i < n; i++) {
        time += 1000 / 60;
        const now = queue;
        queue = [];
        for (const f of now) f(time);
        if (each && each()) return true;
      }
      return false;
    };
    window.pad = null;
    navigator.getGamepads = () => [window.pad];
  });
  await page.goto(URL);
  await page.evaluate(() =>
    riot.modelsReady.then(() => {
      frames_(2);
      watchCaps();
      return 0;

      // The guide's presses, as the rules report them, against the caps on
      // the card after every frame.
      function watchCaps() {
        const { sim, card } = riot,
          down = {},
          log = (window.caps = { frames: 0, wrong: [], lit: {} }),
          emit = sim.emit;
        let fresh = [];
        sim.emit = function (type, a, b, k, n) {
          if (type === "press") ((down[k] = true), fresh.push([k, n]));
          if (type === "release") down[k] = false;
          if (type === "step" || type === "derez")
            if (type === "step" || a.holo === 2)
              for (const q in down) down[q] = false;
          return emit.apply(this, arguments);
        };
        window.checkCaps = () => {
          if (riot.state !== "play" || !riot.script) return;
          log.frames++;
          for (const c of card.chips) {
            const on = c.box.classList.contains("on");
            if (on !== !!down[c.k])
              log.wrong.push(riot.script.step.name + " " + c.k + " " + on);
            for (const [k, n] of fresh)
              if (k === c.k) {
                (log.lit[riot.script.step.name] ||= []).push(k);
                const cl = c.box.classList;
                // Only a tap flashes; a hold fills its bar.
                if (
                  n === 1 &&
                  !c.hold &&
                  !cl.contains("t1") &&
                  !cl.contains("t2")
                )
                  log.wrong.push(riot.script.step.name + " no flash " + k);
              }
          }
          fresh = [];
        };
      }
    }),
  );
  const run = (n) =>
      page.evaluate((n) => frames_(n, () => void checkCaps()), n),
    // Frames until something is so.
    until = async (f, why, most = 900) => {
      const ok = await page.evaluate(
        ([f, most]) => {
          const test = (0, eval)("(" + f + ")");
          return test() || frames_(most, () => (checkCaps(), test()));
        },
        [f.toString(), most],
      );
      if (!ok)
        assert.fail(
          why +
            ": " +
            (await page.evaluate(() => {
              const p = riot.player,
                S = riot.script;
              return JSON.stringify({
                d: S?.step?.name,
                n: S?.n,
                at: [p.x, p.y, p.z].map(Math.round),
                v: p.speed | 0,
                mode: p.mode,
                hp: p.hp,
                boost: p.boosting,
                power: p.power | 0,
                phase: S?.phase,
              });
            })),
        );
    };
  return { page, run, until, read: (f, x) => page.evaluate(f, x) };
}
// Puts the player at rest: where the guide last set off, facing the same way,
// or along the ring road, where there is room to run.
const put = (q) => {
  q ||= riot.script.guide.from;
  const p = riot.player;
  Object.assign(p, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, mode: "ground" });
  Object.assign(p, { px: q.x, py: q.y, pz: q.z, rail: null, wall: 0 });
  Object.assign(p, { vx: 0, vy: 0, vz: 0, speed: 0 });
  riot.chase.reset(q.yaw);
};
const ROAD = { x: -44, y: 0, z: -46, yaw: Math.PI / 2 };
const drill = () => riot.script.step.name;
const name = (n) => `() => riot.script.step.name !== ${JSON.stringify(n)}`;

async function keys(browser) {
  const { page, run, until, read } = await open(browser),
    k = page.keyboard,
    tap = async (key) => {
      await k.down(key);
      await run(5);
      await k.up(key);
      await run(1);
    },
    // Skates up to the enemy.
    close = async () => {
      await k.down("w");
      await until(() => {
        const [p, d] = riot.sim.team;
        riot.chase.yaw = Math.atan2(d.x - p.x, d.z - p.z);
        return !d.hp || Math.hypot(d.x - p.x, d.z - p.z) < 3;
      }, "never got to it");
      await k.up("w");
      await run(6);
    },
    click = async () => (await page.mouse.click(700, 400), run(2)),
    text = (q) => page.textContent(q);
  // A newcomer goes straight in.
  // With the moves won that have a drill in the course.
  await read(
    () => (
      (riot.save.avatars[0].level = 8),
      Object.assign(riot.save.story, {
        rook: 1,
        attic: 1,
        sump: 1,
        vane: 1,
        hopscotch: 1,
        encore: 1,
        crown: 1,
      })
    ),
  );
  await read(() => riot.openCourse());
  await run(3);
  assert.equal(await read(() => riot.state), "play");
  assert.equal(await read(drill), "Skate");
  assert.equal(await text("#clock"), "Training　 /　 Stage 1 of 6");
  assert.equal(await text("#msg"), "Rolling");
  assert.equal(await page.getAttribute("#coach>span", "data-state"), "Watch");
  assert.ok((await text("#coach p")).includes("W A S D"));
  assert.equal(
    await read(() => document.querySelector("#bars .guide").dataset.who),
    "Dez",
  );
  // Every showing is watched once before the player has a go.
  const turn = () =>
    until(() => riot.script.phase === 1 && !riot.script.done, "no turn");
  const drills = {
    Skate: async () => {
      await k.down("w");
      await until(name("Skate"), "not passed");
    },
    Boost: async () => {
      await read(put, ROAD);
      await k.down("Shift");
      await until(name("Boost"), "not passed");
      await k.up("Shift");
    },
    Stop: async () => {
      // Past the first showing: until then the speed of Boost is no start.
      await until(() => riot.script.phase === 1, "no turn");
      await run(30);
      await k.up("w");
      await until(name("Stop"), "not passed");
    },
    "Air dash": async () => {
      await read(put, ROAD);
      await k.down("w");
      for (let i = 0; i < 6 && (await read(drill)) === "Air dash"; i++) {
        await run(30);
        await tap("Space");
        await run(14);
        await tap("Space");
        await run(70);
      }
      await k.up("w");
    },
    "Boosted jump": async () => {
      await read(put, ROAD);
      await k.down("w");
      await k.down("Shift");
      await run(10);
      await k.down("Space");
      await run(20);
      await k.up("Space");
      await k.up("Shift");
      await k.up("w");
      await until(name("Boosted jump"), "not passed");
      await read(put, ROAD); // off the roof
    },
    Powerslide: async () => {
      await read(put, ROAD);
      await k.down("w");
      await run(45);
      await k.down("a");
      await k.down("f");
      await run(26);
      await k.up("f");
      await run(10);
      await k.up("a");
      await k.up("w");
      await until(name("Powerslide"), "not passed");
    },
    "Wall ride": async () => {
      await read(put);
      await k.down("w");
      await run(42);
      await k.down("Space");
      await until(() => riot.player.mode === "wall", "no wall");
      await run(8);
      await k.up("Space");
      await until(name("Wall ride"), "not passed");
      await k.up("w");
    },
    Tag: async () => {
      await read(put);
      await k.down("w");
      await until(() => {
        const { player: p, script: S } = riot;
        return Math.hypot(p.x - S.spot.x, p.z - S.spot.z) < 5.3;
      }, "not near it");
      await k.down("Space");
      await until(name("Tag"), "not passed");
      await k.up("Space");
      await k.up("w");
    },
    Grind: async () => {
      await read(put);
      await k.down("w");
      await until(() => {
        const { player: p, script: S } = riot,
          q = S.guide.from;
        return (
          (p.x - q.mx) * Math.sin(q.yaw) + (p.z - q.mz) * Math.cos(q.yaw) > 0
        );
      }, "not near it");
      await tap("Space");
      await until(name("Grind"), "not passed");
      await k.up("w");
    },
    Combo: async () => {
      for (let i = 0; i < 20 && (await read(drill)) === "Combo"; i++) {
        await close();
        await click();
        await run(16);
      }
    },
    Heavy: async () => {
      for (let i = 0; i < 6 && (await read(drill)) === "Heavy"; i++) {
        await close();
        await k.down("x");
        await run(50);
        await k.up("x");
        await run(75);
      }
    },
    Launcher: async () => {
      for (let i = 0; i < 6 && (await read(drill)) === "Launcher"; i++) {
        await close();
        await k.down("f");
        await run(16);
        await tap("x");
        await k.up("f");
        await run(22);
        await tap("Space");
        await run(8);
        for (let i = 0; i < 5; i++) (await click(), await run(8));
        await run(75);
      }
    },
    "Dive kick": async () => {
      for (let i = 0; i < 6 && (await read(drill)) === "Dive kick"; i++) {
        await close();
        await tap("Space");
        await run(14);
        await tap("x");
        await run(75);
      }
    },
    Weapon: async () => {
      for (let i = 0; i < 8 && (await read(drill)) === "Weapon"; i++)
        (await close(), await tap("e"), await run(60));
    },
    "Lock on": async () => {
      await tap("Tab");
      await until(name("Lock on"), "not passed");
    },
    Guard: async () => {
      await k.down("f");
      await until(name("Guard"), "not passed");
      await k.up("f");
    },
    Parry: async () => {
      for (let i = 0; i < 6 && (await read(drill)) === "Parry"; i++) {
        await until(blow, "no swing");
        await tap("f");
        await run(60);
      }
    },
    Dodge: async () => {
      // The lock of an earlier drill has been let go: the red ring shows.
      assert.equal(await read(() => riot.player.lock), null);
      for (let i = 0; i < 6 && (await read(drill)) === "Dodge"; i++) {
        await until(blow, "no swing");
        await tap("c");
        await run(12);
        await click();
        await run(70);
      }
    },
    Special: async () => {
      for (let i = 0; i < 6 && (await read(drill)) === "Special"; i++) {
        await close();
        await tap("r");
        await run(75);
      }
    },
    Shockwave: async () => {
      for (let i = 0; i < 6 && (await read(drill)) === "Shockwave"; i++)
        (await close(), await tap("q"), await run(80));
    },
    Boomerang: async () => {
      await tap("2");
      for (let i = 0; i < 6 && (await read(drill)) === "Boomerang"; i++)
        (await tap("e"), await run(110));
    },
    "Power-up": async () => {
      await tap("4");
      await until(name("Power-up"), "not passed");
    },
  };
  const blow = () => {
    const S = riot.script,
      d = riot.sim.team[1];
    return (
      !["Parry", "Dodge"].includes(S.step.name) ||
      (d.move && d.mt < d.move.w && (d.move.w - d.mt) / d.windup < 0.1)
    );
  };
  let at = -1;
  for (const [n, go] of Object.entries(drills)) {
    await until(
      `() => riot.script.at === ${at + 1} && riot.script.step.name === "${n}"`,
      "not reached: " + n,
    );
    at++;
    const stage = await read(() => riot.script.stage),
      part = await read(() => riot.script.part);
    // Kept as each stage ends.
    assert.equal(await read(() => riot.save.lesson), stage ? stage + 2 : 0);
    if (!part && stage)
      assert.equal(
        await read(() => JSON.parse(localStorage["wallride-riot-save"]).lesson),
        stage + 2,
      );
    await turn();
    assert.equal(
      await page.getAttribute("#coach>span", "data-state"),
      "Your turn",
    );
    await go();
    // Enemies have a name and a bar; the guide a name alone.
    if (stage === 2 && !part)
      assert.equal(
        await read(() => document.querySelector("#bars i").dataset.who),
        "Hologram",
      );
  }
  // The exam: three that fight back, and no showing of anything.
  await until(() => riot.script.live, "no exam");
  assert.equal(await read(() => riot.save.lesson), 7);
  assert.equal(await page.getAttribute("#coach>span", "data-state"), "Fight");
  assert.ok(await page.isHidden("#coach .again"));
  const volts = await read(() => riot.save.volts);
  for (const who of ["Rookie", "Blocker", "Brute"]) {
    await until(
      `() => riot.script.live && riot.script.step.name === "${who}"`,
      who,
    );
    // The bar has the name from the next picture on.
    await until(
      `() => document.querySelector("#bars i").dataset.who === "${who}"`,
      "no bar for the " + who,
    );
    assert.ok(
      !(await text("#hint")).includes("Break"),
      "no tip of the story's",
    );
    await k.press("h"); // nothing to show again
    for (let i = 0; i < 60; i++) {
      const [now, state, far] = await read(() => {
        const [p, d] = riot.sim.team;
        d.hp = Math.min(d.hp, 5); // this test is not about winning
        riot.chase.yaw = Math.atan2(d.x - p.x, d.z - p.z);
        return [
          riot.script.step.name,
          riot.state,
          Math.hypot(d.x - p.x, d.z - p.z),
        ];
      });
      if (
        now !== who ||
        state !== "play" ||
        !(await read(() => riot.script.live))
      )
        break;
      if (far > 3) await close();
      await k.down("x");
      await run(40);
      await k.up("x");
      await run(24);
    }
  }
  await until(() => riot.state === "result", "course over");
  assert.ok((await text("h1")).includes("Ready"));
  assert.match(
    await text("#menu > p"),
    /^Course complete　 \/　 Exam 3 of 3　 \/　 \d+ sec　 \/　 \+300 volts$/,
  );
  assert.equal(await read(() => riot.save.lesson), 1);
  assert.equal(await read(() => riot.save.volts), volts + 300);
  const caps = await read(() => caps);
  assert.deepEqual(caps.wrong.slice(0, 5), []);
  for (const n of ["Skate", "Boost", "Launcher", "Combo"])
    assert.ok(caps.lit[n]?.length, "the keys lit up in " + n);
  // A second time it offers a stage, and pays nothing.
  assert.equal(await text("#play"), "Back to town");
  await page.click("#play");
  assert.ok(await read(() => riot.script.town));
  await read(() => riot.openCourse());
  await run(120);
  assert.ok((await text("#talk p")).startsWith("You passed."));
  await k.press("Enter");
  await run(3);
  assert.equal(await read(() => riot.script.stage), 5);
  for (let i = 0; i < 3; i++) (await k.press("Enter"), await run(30));
  await until(() => riot.state === "result", "skipped to the end");
  assert.equal(await text("#menu > p"), "Course complete　 /　 Exam 0 of 3");
  assert.equal(await read(() => riot.save.volts), volts + 300);
  // Nobody stays a hologram: in a match, in practice or in the locker.
  const solid = (why) =>
    read(() => {
      frames_(5);
      return riot.roster.every(
        (a) => !a.holo && !riot.holos[a.id].kind && !(a.build && a.build.holo),
      );
    }).then((ok) => assert.ok(ok, "a hologram left in " + why));
  await page.click("#play");
  await read(() => riot.start(false));
  await solid("a match");
  await read(() => riot.start(true));
  await solid("practice");
  await read(() => riot.openHub());
  await solid("the locker");
  assert.deepEqual(page.errors, []);
  await page.close();
  return caps.frames;
}

// Everything a player may press at the wrong moment, and the questions.
async function odd(browser) {
  const { page, run, read, until } = await open(browser),
    k = page.keyboard,
    state = () => read(() => riot.state),
    again = () => read(() => riot.script.guide.shown);
  // The first question: Escape leaves it, also once its answers are there.
  await k.press("Space");
  await run(150);
  assert.equal(await page.locator(".four button").count(), 4);
  await k.press("Enter");
  await run(150);
  assert.equal(await page.locator("#talk nav button").count(), 2);
  assert.ok((await page.textContent("#talk p")).includes("one last parcel"));
  await k.press("Escape");
  assert.ok(await read(() => riot.state === "play" && riot.script.town));
  assert.equal(await read(() => riot.save.lesson), 0);
  // Where the button leads, from every value the save can have.
  const NAMES = [
    "Rolling",
    "Street lines",
    "Attack",
    "Defence",
    "Power and gear",
    "the Exam",
  ];
  for (const v of [0, 2, 3, 4, 5, 6, 7, 1]) {
    await read((v) => (riot.save.lesson = v), v);
    await read(() => riot.openCourse());
    await run(150);
    const next = v === 1 ? 5 : Math.max(0, v - 2);
    if (!next) assert.equal(await state(), "play");
    else {
      const first = page.locator("#talk nav button").first(),
        second = page.locator("#talk nav button").nth(1);
      assert.ok((await first.textContent()).includes("Start " + NAMES[next]));
      for (let i = next - 1; i >= 0; i--) {
        assert.equal(await second.textContent(), "An earlier stage");
        await second.click();
        await run(120);
        assert.ok((await first.textContent()).includes("Start " + NAMES[i]));
      }
      assert.equal(await second.textContent(), "Back to " + NAMES[next]);
      await second.click();
      await run(150);
      await k.press("Enter");
      await run(3);
    }
    assert.equal(await read(() => riot.script.stage), next);
    assert.equal(await read(() => riot.save.lesson), v);
    await k.press("Escape");
    assert.equal(await state(), "pause");
    assert.equal(await page.textContent("#skip"), "Skip this drill");
    await page.click("#home");
  }
  // A card button in focus takes neither Space nor Enter a second time.
  await read(() => (riot.save.lesson = 0));
  await read(() => riot.openCourse());
  await run(5);
  await page.click("#coach .skip");
  await run(5);
  assert.equal(await read(() => riot.script.at), 1);
  await k.press("Space");
  await run(5);
  assert.equal(await read(() => riot.script.at), 1);
  await k.press("Enter");
  await run(5);
  assert.equal(await read(() => riot.script.at), 2);
  await page.click("#coach .again");
  await run(30);
  // The keys of the course at any moment, held down or not.
  let seed = 7;
  const rnd = (n) => (seed = (seed * 16807) % 2147483647) % n,
    ALL = ["h", "Enter", "Space", "h", "Escape", "w", "x", "f", "Tab", "h"];
  for (let i = 0; i < 160 && (await read(() => !!riot.script)); i++) {
    const s = await state();
    if (s === "result") break;
    await k.press(s === "pause" ? "Escape" : ALL[rnd(ALL.length)]);
    await run(1 + rnd(25));
  }
  // Another device or other steering in the middle of a drill.
  await read(() => (riot.startLesson(0), 0));
  await run(4);
  const swap = async (name, value) => {
    await page.selectOption(`select[aria-label="${name}"]`, value, {
      force: true,
    });
  };
  await k.press("Escape");
  await swap("Steering", "classic");
  await k.press("Escape");
  await run(3);
  assert.equal(await read(() => riot.input.modern), false);
  assert.equal(await page.locator("#keys .wasd u").nth(2).textContent(), "");
  assert.ok((await page.textContent("#coach p")).includes("push and turn"));
  await read(() => {
    const S = riot.script;
    while (S.step.name !== "Stop") (S.skip(riot.sim), frames_(1));
    frames_(3);
  });
  assert.ok((await page.textContent("#coach p")).includes("S to brake"));
  await read(() => {
    window.pad = {
      connected: true,
      mapping: "standard",
      axes: [1, 0, 0, 0],
      buttons: [],
    };
    frames_(3);
  });
  assert.ok((await page.textContent("#coach p")).includes("LT to brake"));
  assert.equal(await page.locator("#keys.pad").count(), 1);
  await read(() => (window.pad = null));
  await k.press("j");
  await run(3);
  assert.ok((await page.textContent("#coach p")).includes("S to brake"));
  // One pixel of the mouse does not take the camera from the showing; a real
  // turn does, and it comes back once the hand is still.
  const off = () => {
    const g = riot.sim.team[2],
      v = riot.camera.position.clone().set(g.rx, g.ry + 1, g.rz);
    v.project(riot.camera);
    return v.z > 1 || Math.abs(v.x) > 0.97;
  };
  await read(() => {
    riot.input.modern = true;
    riot.startLesson(1);
    riot.script.skip(riot.sim);
    frames_(20);
    riot.input.lookX += 1;
  });
  await until(() => riot.script.guide.on, "no showing");
  await run(75);
  assert.equal(await read(off), false, "a twitch lost the guide");
  const yaw = await read(() => {
    const a = riot.chase.yaw;
    riot.input.lookX += 300;
    frames_(3);
    return Math.abs(riot.chase.yaw - a);
  });
  assert.ok(yaw > 0.5, "the view is the player's: " + yaw);
  await until(() => !riot.script.guide.on, "the showing goes on");
  await until(() => riot.script.guide.on, "no second showing");
  await run(90);
  assert.equal(await read(off), false, "the camera did not come back");
  // The place is named, and its label goes when the drill is done.
  assert.match(await page.textContent("#mark"), /^(< )?Wall \d+ m/);
  assert.deepEqual(
    await read(() => {
      riot.script.n = 2;
      frames_(3);
      return [riot.script.done, document.querySelector("#mark").hidden];
    }),
    [true, true],
  );
  // No room for the move: the screen says so. And what the pause screen says.
  await read(() => {
    riot.startLesson(2);
    frames_(3);
  });
  await until(() => riot.script.phase === 1, "no turn");
  await read(() => {
    const at = { x: -63, z: -54, y: 0, px: -63, pz: -54, py: 0, yaw: 0 };
    Object.assign(riot.player, at, { vx: 0, vz: 0, speed: 0 });
    frames_(150);
  });
  await k.press("h");
  await run(40);
  assert.equal(await page.textContent("#msg"), "No room here");
  assert.match(await page.textContent("#hint"), /^Skate to open ground/);
  await k.press("Escape");
  await run(2);
  assert.match(
    await page.textContent("#menu > p"),
    /^Training.*Stage 3 of 6.*Combo$/,
  );
  await k.press("Escape");
  void again;
  assert.deepEqual(page.errors, []);
  assert.deepEqual((await read(() => caps.wrong)).slice(0, 5), []);
  await page.close();
}

// The first stage and the menus with a controller.
async function pad(browser) {
  const { page, run, until, read } = await open(browser),
    set = (o) =>
      read((o) => {
        window.pad ||= {
          connected: true,
          mapping: "standard",
          axes: [0, 0, 0, 0],
          buttons: Array.from({ length: 16 }, () => ({
            pressed: false,
            value: 0,
          })),
        };
        if (o.stick) [window.pad.axes[0], window.pad.axes[1]] = o.stick;
        for (const [i, on] of Object.entries(o.b || {}))
          window.pad.buttons[i] = { pressed: on, value: +on };
      }, o),
    press = async (i, n = 4) => {
      await set({ b: { [i]: true } });
      await run(n);
      await set({ b: { [i]: false } });
      await run(2);
    },
    state = () => read(() => riot.state);
  // With the moves won that have a drill in the course.
  await read(
    () => (
      (riot.save.avatars[0].level = 8),
      Object.assign(riot.save.story, {
        rook: 1,
        attic: 1,
        sump: 1,
        vane: 1,
        hopscotch: 1,
        encore: 1,
        crown: 1,
      })
    ),
  );
  await read(() => (riot.save.lesson = 4));
  await read(() => riot.openCourse());
  await run(150);
  await press(1); // B: an earlier stage
  await run(120);
  await press(1);
  await run(120);
  await press(0); // A: start it
  await run(4);
  assert.equal(await read(() => riot.script.at), 0);
  assert.equal(await state(), "play");
  assert.ok((await page.textContent("#coach .again")).includes("Select"));
  assert.ok((await page.textContent("#coach p")).includes("Left stick"));
  const turn = () => until(() => riot.script.phase === 1, "no turn");
  await turn();
  // Select shows the move again: at once, and without a pause.
  const shown = await read(() => riot.script.guide.shown);
  await until(() => !riot.script.guide.on, "still showing");
  await press(8);
  assert.equal(await state(), "play");
  await until(() => riot.script.guide.on, "shown again", 30);
  assert.ok((await read(() => riot.script.guide.shown)) > shown);
  await set({ stick: [0, -1] });
  await until(name("Skate"), "not passed");
  await read(put, ROAD);
  await set({ b: { 7: true } });
  await until(name("Boost"), "not passed");
  await set({ b: { 7: false } });
  // The speed of the last drill does not count as a start: watch, then go.
  await set({ stick: [0, 0] });
  await turn();
  assert.equal(await read(drill), "Stop");
  await set({ stick: [0, -1] });
  await run(60);
  await set({ stick: [0, 0] });
  await until(name("Stop"), "not passed");
  await read(put, ROAD);
  await set({ stick: [0, -1] });
  for (let i = 0; i < 6 && (await read(drill)) === "Air dash"; i++) {
    await run(30);
    await press(0);
    await run(12);
    await press(0);
    await run(70);
  }
  await read(put, ROAD);
  await set({ b: { 7: true } });
  await run(20);
  await press(0, 20);
  await set({ b: { 7: false }, stick: [0, 0] });
  await until(name("Boosted jump"), "not passed");
  assert.equal(await page.textContent("#msg"), "Street lines");
  // Start pauses; there Y skips the drill, and Select goes on like Start.
  await press(9);
  assert.equal(await state(), "pause");
  await press(8);
  assert.equal(await state(), "play");
  await press(9);
  const at = await read(() => riot.script.at);
  await press(3);
  await run(4);
  assert.equal(await read(() => riot.script.at), at + 1);
  assert.equal(await state(), "play");
  // Stick clicks read as clicks.
  await read(() => {
    const S = riot.script;
    while (S.step.name !== "Lock on") (S.skip(riot.sim), frames_(1));
    frames_(3);
  });
  assert.ok((await page.textContent("#coach p")).includes("Click R stick"));
  assert.equal(await page.getAttribute("#keys .k", "data-a"), "Click");
  assert.equal(await page.textContent("#keys .stick"), "R");
  // Select, Start and the rest at any moment.
  await read(() => riot.startLesson(0));
  let seed = 11;
  const rnd = (n) => (seed = (seed * 16807) % 2147483647) % n;
  for (let i = 0; i < 120 && (await state()) !== "result"; i++)
    await press([8, 9, 8, 3, 0, 9, 8, 2][rnd(8)], 1 + rnd(20));
  // Outside the course Select is the second pause button it always was.
  await read(() => riot.start(false));
  await run(3);
  await press(8);
  assert.equal(await state(), "pause");
  await press(8);
  assert.equal(await state(), "play");
  assert.deepEqual(page.errors, []);
  assert.deepEqual((await read(() => caps.wrong)).slice(0, 5), []);
  await page.close();
}
module.exports = async (browser) => {
  await pad(browser);
  await odd(browser);
  const frames = await keys(browser);
  console.log(
    `Browser: training course by keys and controller passed (${frames} frames, every cap lit with the guide)`,
  );
};
if (require.main === module)
  (async () => {
    const browser = await require("./browser.cjs")(
      require("playwright").chromium,
    );
    try {
      await module.exports(browser);
    } finally {
      await browser.close();
    }
  })().catch((e) => {
    console.error(e);
    process.exit(1);
  });
