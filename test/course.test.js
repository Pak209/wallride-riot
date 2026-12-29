// The training course's holograms, headless: the guide, its tapes and the
// hologram enemies it shows them on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { Sim, newIntent } from "../src/core/sim.js";
import {
  useMap,
  boxes,
  pads,
  rails,
  tags,
  groundAt,
  clearance,
  RADIUS,
} from "../src/core/world.js";
import { MAPS } from "../src/maps/index.js";
import {
  GUIDE,
  LESSON,
  COURSE,
  MATCH,
  DIFFICULTY,
  CAMERA,
  WATCH,
} from "../src/core/config.js";
import { against, ghosts, dist, clamp, lerp } from "../src/core/math.js";
import { startMove } from "../src/combat/combat.js";
import { total } from "../src/core/score.js";
import { Lesson, STEPS, find } from "../src/story/lesson.js";
import { Guide, CONTROLS, stand, swing } from "../src/story/guide.js";
import { WEAPON, newSlot, equip } from "../src/items/bag.js";
import { TAPES, DID, WHEN } from "../src/story/tapes.js";
import { pack, unpack } from "../src/net/wire.js";
const DT = 1 / 60;
const rng = (seed) => () =>
  (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const BODIES = [0, 1, 2, 3];
const SPOTS = { wall: "wall", tag: "tag", rail: "grind" };
const FIGHTS = Object.keys(TAPES).filter((k) => TAPES[k].from === "foe");
// Tapes in which nobody is touched and nobody goes anywhere.
const QUIET = ["lock", "item"];
const REST = { rest: true };
const nothing = () => {};
const stepAt = (name) => STEPS.findIndex((s) => s.name === name);
const tapeOf = (s, l) =>
  TAPES[typeof s.show === "function" ? s.show(l) : s.show];
// What the guide has shown in the place of `tape`: that, or the one it names
// for somebody who stands there or has little room.
const shownFor = (tape, g) => {
  assert.ok([tape, TAPES[tape.or]].includes(g.last), tape.name);
  return g.last;
};
// The guide with the body `id`, among the other three.
const around = (id) => {
  const rest = BODIES.filter((i) => i !== id);
  return [rest[0], rest[1], id, rest[2]];
};
const run = (s, n, held) => {
  for (let i = 0; i < n && !s.over; i++) {
    Object.assign(s.player.intent, newIntent(), held || REST);
    s.tick(DT);
    s.drain(nothing);
  }
};

// A practice match with nothing in it but what the guide shows: team[0] is the
// player, team[2] the guide, and the others stand where they are put.
function bench(ids = around(2), map = "district", seed = 7) {
  useMap(map);
  const g = new Guide(),
    random = rng(seed),
    s = new Sim(() => (s.draws++, random()));
  s.guide = g;
  s.draws = 0; // how often the match has drawn a random number
  s.watch = null; // gets every event as it happens
  s.guard = null; // whoever is to hold their guard up
  s.start(
    ids.map((id) => ({ id })),
    true,
    false,
    {
      live: false,
      begin(sim) {
        sim.team[1].hp = 0;
        g.take(sim.team[2], { kind: "BAT", tier: 0 });
      },
      intent(a, I) {
        if (s.keys && a === g.a) return (g.intent(a, I), s.keys(I), true);
        if (g.intent(a, I)) return true;
        stand(I, a === s.guard || (a === g.foe && g.stance === "guard"));
        return true;
      },
      event(sim, type, a, b, data, n) {
        g.event(sim, type, a, b, data, n);
        if (s.watch) s.watch({ type, a, b, data, n });
      },
      tick: (sim, dt) => g.tick(sim, dt),
    },
  );
  return s;
}
// The course itself, at the drill `from` (those of its stage before it are
// skipped). `guide` and `player` pick bodies.
function course(
  from,
  { map = "district", guide = 2, player, seed = 7, weapon = "BAT" } = {},
) {
  useMap(map);
  const ids = around(guide),
    at = typeof from === "string" ? stepAt(from) : from,
    l = new Lesson({ from: STEPS[at].stage }),
    s = new Sim(rng(seed)),
    event = l.event,
    intent = l.intent;
  if (player != null) ids[0] = player;
  s.lesson = l;
  s.guide = l.guide;
  s.watch = s.keys = null;
  s.touched = []; // whatever happened between the player and anybody else
  l.event = (sim, type, a, b, data, n) => {
    event.call(l, sim, type, a, b, data, n);
    if (b && (a === s.player || b === s.player)) s.touched.push(type);
    if (s.watch) s.watch({ type, a, b, data, n });
  };
  l.intent = (a, I, sim, dt) => {
    const mine = intent.call(l, a, I, sim, dt);
    if (s.keys && a === l.guide.a) s.keys(I);
    return mine;
  };
  const team = ids.map((id) => ({ id }));
  team[0].build = { loadout: { kind: weapon, tier: 0 } };
  s.start(team, true, false, l);
  while (l.at < at) (l.skip(s), run(s, 1));
  s.touched.length = 0;
  return s;
}
// Runs until the guide has finished `want` showings and says how much of the
// move it did in each, counted the way a step counts it on the player.
function showings(s, did, want = 1, limit = 40) {
  const g = s.guide,
    a = g.a,
    rule = DID[did],
    out = [];
  let c = null;
  const each = () => rule.each && c && (c.n += rule.each(c, s, DT, a));
  s.watch = (e) => {
    if (e.a !== a || (e.type !== "rez" && e.type !== "derez")) {
      if (c && rule.on) c.n += rule.on(c, s, e, a);
    } else if (e.type === "rez") c = { n: 0, flown: false };
    else (each(), out.push(c.n), (c = null));
  };
  for (let i = 0; i < limit * 60 && out.length < want && g.tape; i++) {
    run(s, 1);
    each();
  }
  s.watch = null;
  return out;
}
// Where a skater can stand, on a grid: the ground and every roof.
function* cells(grid, from = -66) {
  for (let x = from; x <= 66; x += grid)
    for (let z = from; z <= 66; z += grid)
      for (const y of new Set([groundAt(x, z, 0), groundAt(x, z, 99)]))
        if (
          !boxes.some(
            (b) =>
              Math.abs(x - b.x) < b.hx + RADIUS &&
              Math.abs(z - b.z) < b.hz + RADIUS &&
              y + 1 > b.base &&
              y + 0.2 < b.top,
          )
        )
          yield { x, y, z };
}
const put = (a, at, yaw = 0) =>
  Object.assign(a, {
    x: at.x,
    y: at.y,
    z: at.z,
    px: at.x,
    py: at.y,
    pz: at.z,
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 0,
    yaw,
    mode: "ground",
  });
// Every wall, rail or pad the lesson can mark, found by standing everywhere.
function spots(what, s) {
  const seen = new Map();
  for (let x = -67; x <= 67; x++)
    for (let z = -67; z <= 67; z++)
      for (const y of new Set([groundAt(x, z, 0), groundAt(x, z, 99)])) {
        Object.assign(s.player, { x, y, z });
        const q = find(what, s.player, s);
        if (q) seen.set([q.of.id, q.nx || 0, q.nz || 0].join(), q);
      }
  return [...seen.values()];
}
const where = (q) => [q.x, q.y, q.z].map((v) => +v.toFixed(1)).join(" ");

// ---------------------------------------------------------------- the rules
test("a hologram guide and solid skaters cannot touch each other", () => {
  const solid = { hp: 100, holo: 0, inShow: false },
    guide = { hp: 100, holo: 2, inShow: false },
    enemy = { hp: 100, holo: 1, inShow: false },
    other = { hp: 100, holo: 1, inShow: false };
  assert.ok(ghosts(solid, guide) && ghosts(guide, solid));
  assert.ok(!ghosts(solid, enemy) && !ghosts(enemy, guide));
  assert.ok(!ghosts(guide, guide) && !ghosts(solid, solid));
  // Neither may hurt, lock on to or target the other.
  assert.ok(!against(solid, guide) && !against(guide, solid));
  // A hologram enemy is anybody's to fight, and fights anybody solid.
  assert.ok(against(solid, enemy) && against(enemy, solid));
  assert.ok(against(enemy, other));
  // The guide can always hit one. It hits back only while the guide is
  // showing a move on it, and then it can hit nobody else.
  assert.ok(against(guide, enemy) && !against(enemy, guide));
  enemy.inShow = true;
  assert.ok(against(enemy, guide) && against(guide, enemy));
  assert.ok(!against(enemy, solid) && !against(enemy, other));
  // Anybody may still hit it.
  assert.ok(against(solid, enemy) && against(other, enemy));
  enemy.inShow = false;
  assert.ok(against(enemy, solid) && !against(enemy, guide));
});
test("on top of each other, the guide and the player neither push nor hit", () => {
  const s = bench(),
    p = s.player,
    g = s.guide,
    hits = [];
  s.watch = (e) => e.b && hits.push(e.type);
  put(p, p);
  g.show(s, TAPES.skate, { at: { x: p.x, y: p.y, z: p.z, yaw: 0 } });
  run(s, 2);
  assert.ok(g.on && g.a.holo === 2 && g.a.hp > 0);
  // Half a second in which both stand on one spot.
  run(s, 20);
  assert.equal(dist(p, g.a), 0);
  // A blow from each, right through the other.
  startMove(p, "heavy", s, null);
  startMove(g.a, "heavy", s, null);
  for (let i = 0; i < 90; i++) {
    put(g.a, p, p.yaw);
    run(s, 1);
  }
  assert.deepEqual(hits, []);
  assert.equal(p.hp, p.maxHp);
  assert.equal(g.a.hp, g.a.maxHp);
  // Lock-on finds no guide, but does find a hologram enemy.
  s.toggleLock(p);
  assert.equal(p.lock, null);
  s.team[1].build = { holo: 1 };
  s.place(s.team[1], { x: p.x + 3, y: p.y, z: p.z }, 0, true, true);
  s.toggleLock(p);
  assert.equal(p.lock, s.team[1]);
});
test("a guide let loose in a real match takes nothing and touches nobody", () => {
  for (const [map, seed] of [
    ["district", 3],
    ["harbor", 11],
  ]) {
    useMap(map);
    const s = new Sim(rng(seed)),
      team = BODIES.map((id) => ({ id }));
    // A bot with a guide's body: it tries everything a bot tries.
    team[3].build = { holo: 2 };
    s.start(team, false, true);
    const ghost = team[3],
      bag = JSON.stringify(ghost.bag),
      solid = (a) => team.includes(a) && a !== ghost;
    assert.equal(ghost.holo, 2);
    let events = 0;
    for (let i = 0; i < 60 * 90 && !s.over; i++) {
      s.tick(DT);
      s.drain((e) => {
        events++;
        const both = e.b && team.includes(e.b);
        assert.ok(
          !(both && (e.a === ghost) !== (e.b === ghost)),
          `${e.type} between the guide and a solid skater`,
        );
        if (e.a === ghost)
          assert.ok(
            !["pickup", "tag", "turf", "scrap", "crown", "catch"].includes(
              e.type,
            ),
            e.type + " by the guide",
          );
      });
      for (const a of team) {
        if (!solid(a)) continue;
        assert.notEqual(a.lock, ghost);
        assert.notEqual(a.tgt, ghost);
        assert.notEqual(a.brain.target, ghost);
      }
      assert.ok(!ghost.tgt && !ghost.brain.target, "the guide found a target");
      assert.notEqual(s.rush.holder, ghost);
      for (const t of s.goals.tags) assert.notEqual(t.owner, ghost);
    }
    assert.ok(events > 500, "a real match: " + events);
    assert.equal(total(ghost.tally), 0);
    assert.equal(JSON.stringify(ghost.bag), bag);
  }
});
test("ordinary matches have no holograms, and the field travels in the packet", () => {
  useMap("district");
  const a = new Sim(rng(5)),
    b = new Sim(rng(9)),
    team = () => BODIES.map((id) => ({ id }));
  a.start(team(), false, true);
  b.start(team(), false, true);
  b.remote = true;
  for (const q of a.team) assert.equal(q.holo, 0);
  unpack(b, pack(a));
  for (const q of b.team) assert.equal(q.holo, 0);
  a.team[1].holo = 1;
  a.team[2].holo = 2;
  unpack(b, pack(a));
  assert.deepEqual(
    b.team.map((q) => q.holo),
    [0, 1, 2, 0],
  );
});

// ---------------------------------------------------------------- the tapes
test("tapes are plain data and name only things that exist", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(TAPES)), TAPES);
  for (const [name, t] of Object.entries(TAPES)) {
    assert.equal(t.name, name);
    assert.ok(["lane", "wall", "tag", "rail", "foe"].includes(t.from), name);
    assert.ok(DID[t.did] && t.need > 0, name);
    const used = new Set();
    for (const c of t.cues) {
      assert.ok(!c.when || WHEN[c.when], name + " waits for " + c.when);
      for (const k of [
        ...(c.hold || []),
        ...(c.tap || []),
        ...(c.drop || []),
      ]) {
        assert.ok(CONTROLS.includes(k), name + " works " + k);
        used.add(k);
      }
    }
    // What the HUD lays out is what the tape works, and no more.
    assert.deepEqual([...t.keys].sort(), [...used].sort(), name);
    // The tape for a tighter place shows the same move, on open ground too.
    if (t.or) {
      const o = TAPES[t.or];
      assert.ok(o && !o.or, name + " or " + t.or);
      assert.ok(t.from === "lane" && o.from === "lane", name);
      assert.equal(o.did, t.did, name);
      assert.deepEqual(o.keys, t.keys, name); // the HUD's row stays as it is
    }
  }
  // Every step counts something that exists and shows a tape that exists.
  for (const s of STEPS) {
    assert.ok(DID[s.did], s.name);
    if (!s.show) continue;
    for (const modern of [true, false])
      assert.ok(tapeOf(s, { modern }), s.name + " has no tape");
  }
});
test("on open ground the guide does each move itself, with every body", () => {
  for (const [name, tape] of Object.entries(TAPES)) {
    if (tape.from !== "lane") continue;
    for (const id of BODIES) {
      const s = bench(around(id)),
        g = s.guide;
      g.show(s, tape, { loop: true });
      const did = showings(s, tape.did, 3);
      assert.equal(did.length, 3, `${name} with body ${id}`);
      const { need } = shownFor(tape, g);
      for (const n of did)
        assert.ok(n >= need - 1e-6, `${name} with body ${id}: ${n}`);
      assert.equal(g.good, 3, `${name} with body ${id}`);
      // It starts beside the player, not somewhere across the arena, or where
      // it can go past in front of them.
      const { cross } = shownFor(tape, g),
        from = cross ? Math.hypot(...cross) : GUIDE.beside;
      assert.ok(dist(g.from, s.player) < from + 0.5, name);
    }
  }
});
test("on the streets of the district there is room to show a move almost anywhere", (t) => {
  const s = bench(),
    g = s.guide,
    p = s.player,
    asked = ["skate", "boost", "stop", "brake", "dash", "slide"],
    shown = {},
    seen = new Set();
  let places = 0,
    k = 0;
  for (const name of asked) shown[name] = 0;
  for (const c of cells(9, -63)) {
    // Street level, and not on a launch pad.
    if (c.y > 0.3 || pads.some((q) => dist(q, c) < 2.5)) continue;
    places++;
    for (const name of asked) {
      const tape = TAPES[name];
      // Facing any way at all.
      put(p, c, (((k++ * 7) % 16) - 8) * 0.39);
      g.show(s, tape, {});
      for (let i = 0; i < 600 && g.tape; i++) {
        run(s, 1);
        // Two seconds of looking, and nowhere to show it.
        if (!g.shown && i > 120) break;
        if (!g.on) continue;
        seen.add(g.tape.name);
        // What it shows is the tape asked for, or the one that names.
        assert.ok(g.tape === tape || g.tape === TAPES[tape.or], name);
        assert.equal(g.asked, tape);
        assert.equal(g.keys, g.tape.keys);
      }
      g.stop(s);
      if (!g.shown) continue;
      shown[name]++;
      // Whatever it began, it did.
      assert.equal(g.good, 1, `${name} at ${where(c)}`);
    }
  }
  t.diagnostic(
    `${places} places; shown from: ` +
      asked.map((n) => `${n} ${shown[n]}`).join(", "),
  );
  assert.ok(places > 120);
  for (const name of asked)
    assert.ok(
      shown[name] >= places * (name === "slide" ? 0.7 : 0.85),
      `${name}: ${shown[name]} of ${places}`,
    );
  // Narrow streets get the tapes that need less room.
  assert.ok(seen.has("weave") && seen.has("sprint"), [...seen].join());
});
test("on a roof the guide stays on it: nothing is shown that runs off an edge", (t) => {
  const s = bench(),
    g = s.guide,
    p = s.player;
  let roofs = 0,
    shown = 0,
    k = 0;
  for (const c of cells(9, -63)) {
    if (c.y < 3) continue;
    roofs++;
    for (const name of ["dash", "slide"]) {
      const at = `${name} from ${where(c)}`;
      put(p, c, (((k++ * 7) % 16) - 8) * 0.39);
      g.show(s, TAPES[name], {});
      let low = 0,
        mode = "";
      for (let i = 0; i < 700 && g.tape; i++) {
        run(s, 1);
        // (Two tapes to look for room for.)
        if (!g.shown && i > 240) break;
        if (!g.on) continue;
        low = Math.min(low, g.a.y - g.from.y);
        mode = g.a.mode;
      }
      g.stop(s);
      if (!g.shown) continue;
      shown++;
      assert.equal(g.good, 1, at);
      // Never below the roof it started on, and on its wheels at the end.
      assert.ok(low > -GUIDE.level, `${at}: ${low.toFixed(1)} m down`);
      assert.equal(mode, "ground", at);
    }
  }
  t.diagnostic(`${roofs} places on roofs and decks, ${shown} showings`);
  // (Not more: a quarter of the ways there are lead through the rail round a
  // roof, and those it does not take.)
  assert.ok(roofs > 60 && shown > 26, `${shown} showings from ${roofs}`);
});
test("a player on the move is met where they will be", () => {
  const east = Math.PI / 2;
  for (const [name, held] of [
    ["skate", { push: true, aim: east }],
    ["boost", { push: true, aim: east, boost: true }],
    ["dash", { push: true, aim: east }],
  ]) {
    const s = bench(),
      g = s.guide,
      p = s.player,
      ahead = () =>
        (g.a.x - p.x) * Math.sin(p.yaw) + (g.a.z - p.z) * Math.cos(p.yaw);
    put(p, { x: -55, y: 0, z: 12 }, east);
    p.power = 100;
    run(s, 60, held); // up to speed, along the street into the plaza
    g.show(s, TAPES[name], {});
    for (let i = 0; i < 30 && !g.on; i++) run(s, 1, held);
    assert.ok(g.on, name);
    // It is rezzed in ahead of them, in view,
    assert.ok(ahead() > 4, `${name}: ${ahead()}`);
    // and they are level with it as it sets off.
    run(s, Math.round(GUIDE.rez * 60), held);
    assert.ok(g.on && Math.abs(ahead()) < 4, `${name}: ${ahead()}`);
    assert.ok(dist(g.a, p) < 5, name);
  }
});
test("where there is no room the guide looks once, then waits for the player to move", () => {
  const s = bench(),
    g = s.guide,
    p = s.player,
    home = { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
  // How many starts it has tried in the lab.
  let flights = 0,
    left = 0;
  const look = (n) => {
    for (let i = 0; i < n && !g.on; i++) {
      run(s, 1);
      if (g.todo.length < left) flights++;
      left = g.todo.length;
    }
  };
  // A place at street level too tight for a powerslide, though not at a glance.
  let tight = null;
  for (const c of cells(9, -63)) {
    if (c.y > 0.3 || pads.some((q) => dist(q, c) < 2.5)) continue;
    put(p, c, 0.4);
    g.show(s, TAPES.slide, { loop: true });
    flights = left = 0;
    look(400);
    if (!g.on && flights > 3) {
      tight = c;
      break;
    }
    g.stop(s);
  }
  assert.ok(tight);
  assert.ok(g.stuck);
  // Standing there, it does not fly the same starts again.
  const before = flights;
  look(600);
  assert.equal(flights, before);
  assert.equal(g.shown, 0);
  assert.equal(g.tape, TAPES.slide);
  // A turn on the spot, and it looks again.
  put(p, tight, 2);
  look(Math.round(GUIDE.gap * 60) + 300);
  assert.ok(g.on || flights > before, `${flights} flights`);
  // Back where there is room, it is there within a moment.
  put(p, home, home.yaw);
  look(Math.round(GUIDE.gap * 60) + 300);
  for (let i = 0; i < 600 && !g.good; i++) {
    put(p, home, home.yaw);
    run(s, 1);
  }
  assert.equal(g.good, 1);
});
test("in the district the guide does the move at every wall, tag and rail the lesson can mark", (t) => {
  const left = new Set();
  let n = 0;
  for (const [what, name] of Object.entries(SPOTS)) {
    const tape = TAPES[name],
      step = STEPS.find((x) => x.show === name),
      all = spots(what, bench());
    // The guide is held to what the drill asks of the player. (It takes no
    // tag, but has to be where one would be taken.)
    if (step) {
      if (what !== "tag") assert.equal(tape.did, step.did);
      if (what !== "tag") assert.equal(tape.need, step.need);
      assert.equal(step.spot, what);
    }
    assert.ok(all.length > 3, what + ": " + all.length);
    for (const q of all)
      for (const id of BODIES) {
        const s = bench(around(id)),
          g = s.guide,
          at = `${what} at ${where(q)} with body ${id}`;
        if (!g.fits(tape, q)) {
          left.add(what + " at " + where(q));
          continue;
        }
        g.show(s, tape, { spot: q, loop: true });
        const did = showings(s, tape.did, 2);
        assert.equal(did.length, 2, at);
        for (const v of did) assert.ok(v >= tape.need - 1e-6, at + ": " + v);
        // The street went as the lab said it would.
        assert.equal(g.good, 2, at);
        n++;
      }
  }
  t.diagnostic(`${n} showings; never marked: ${[...left].join(", ")}`);
  // Two market rails are 7 m long: too short for a grind worth showing.
  assert.deepEqual([...left].sort(), [
    "rail at -29.9 0.8 -50.3",
    "rail at 29.9 0.8 -50.3",
  ]);
});
test("the lesson marks only places where the guide can show the move", () => {
  for (const [what, name] of Object.entries(SPOTS))
    for (const id of BODIES) {
      const s = course(
          STEPS.findIndex((x) => x.show === name),
          { guide: id },
        ),
        l = s.lesson;
      assert.ok(s.guide.fits(TAPES[name], l.spot));
      for (const c of cells(3, -65)) {
        put(s.player, c);
        const q = l.mark(s, what);
        assert.ok(
          q && s.guide.fits(TAPES[name], q),
          `${what} from ${where(c)}`,
        );
      }
    }
});
test("every fight the guide shows lands on the hologram enemy, wherever the lesson puts it", (t) => {
  let k = 0,
    runs = 0,
    shown = 0,
    nowhere = 0;
  const none = new Set(),
    by = {},
    one = (c, name, id, yaw, seed, weapon) => {
      // In the drill that uses it: that says how far off the enemy stands.
      const drill = STEPS.find((x) => x.show === name),
        s = course(drill.name, { guide: id, seed, weapon }),
        other = drill.pair ? s.team[3] : null,
        l = s.lesson,
        g = s.guide,
        p = s.player,
        d = s.team[1],
        tape = TAPES[name],
        at = `${name} with body ${id}, player at ${where(c)}`;
      put(p, c, yaw);
      d.hp = 0;
      l.bring(s, true);
      // No room for anybody near a player on a perch: the lesson waits.
      if (!d.hp) return void nowhere++;
      assert.equal(d.holo, 1);
      runs++;
      g.show(s, tape, { foe: d, other, stage: l });
      const did = showings(s, tape.did, 1, 14);
      if (!did.length) {
        by[name] = (by[name] || 0) + 1;
        return void none.add(where(c));
      }
      shown++;
      assert.ok(did[0] >= tape.need * (other ? 2 : 1), at + ": " + did[0]);
      assert.equal(g.good, 1, at);
      // Nothing of it reaches the player.
      assert.equal(p.hp, p.maxHp, at);
      assert.deepEqual(s.touched, [], at);
      return true;
    };
  useMap("district");
  // All four bodies where the course begins, with each weapon a player can
  // bring: the guide carries the same.
  const home = put({}, bench().player);
  for (const weapon of Object.keys(WEAPON))
    for (const name of FIGHTS)
      for (const id of BODIES)
        assert.ok(
          one(home, name, id, 0, 7, weapon),
          `${name} with body ${id} and ${weapon}`,
        );
  // And from all over the arena, ground and roofs.
  for (const c of [...cells(10, -63)])
    for (const name of FIGHTS)
      one(c, name, k % 4, ((k * 5) % 8) * (Math.PI / 4), 1 + (k++ % 89));
  t.diagnostic(
    `${shown} of ${runs} fights shown and landed; not shown from: ` +
      `${[...none].join(", ")}; no room for the enemy at all: ${nowhere} runs; ` +
      JSON.stringify(by),
  );
  assert.ok(shown > 1800 && shown >= runs * 0.97, `${shown} of ${runs}`);
});
test("on a roof a fight is shown from a side that knocks nobody off it, if there is one", (t) => {
  let shown = 0,
    kept = 0,
    k = 0;
  for (const c of cells(9, -63)) {
    if (c.y < 3) continue;
    const s = course("Combo", { guide: k % 4, seed: 1 + k }),
      l = s.lesson,
      g = s.guide,
      d = s.team[1];
    put(s.player, c, (((k++ * 7) % 16) - 8) * 0.39);
    g.stop(s);
    d.hp = 0;
    l.bring(s, true);
    if (!d.hp) continue;
    g.show(s, TAPES.combo, { foe: d, stage: l });
    let pose = null;
    for (let i = 0; i < 700 && g.tape; i++) {
      run(s, 1);
      if (g.on) pose = g.from.pose;
    }
    if (!g.shown) continue;
    shown++;
    assert.equal(g.good, 1, where(c));
    // Where the enemy comes to rest, with the lesson kept from fetching it.
    for (let i = 0; i < 120; i++) {
      l.away = 0;
      run(s, 1);
    }
    if (Math.abs(d.y - pose.y) < GUIDE.fall) kept++;
  }
  t.diagnostic(`${kept} of ${shown} combos on roofs left the enemy up there`);
  assert.ok(shown > 40 && kept >= shown * 0.7, `${kept} of ${shown}`);
});

// ---------------------------------------------------------------- the player is left alone
// Everything about a skater that a match can change, as text.
const REFS = ["tgt", "lastHit", "lock", "near"];
function snap(a, team) {
  const who = (k, v) => (team.includes(v) ? "#" + team.indexOf(v) : v),
    out = [];
  for (const k of Object.keys(a).sort()) {
    const v = a[k];
    if (v === null || typeof v !== "object") out.push(k + "=" + v);
    else if (REFS.includes(k)) out.push(k + "=#" + team.indexOf(v));
    else if (k === "move" || k === "rail" || k === "wallBox")
      out.push(k + "=" + v.id);
    else if (k === "tally" || k === "bag" || k === "shot")
      out.push(k + "=" + JSON.stringify(v, who));
  }
  return out.join(";");
}
// One showing of a tape by the guide alone, written down: where it started,
// what it pressed each tick, and what its enemy did. `at` fixes the start.
function record(name, id, at = null, kind = "BAT") {
  const tape = TAPES[name],
    foe = BODIES.find((i) => i !== id),
    s = bench([id, foe, id, foe]),
    g = s.guide,
    [p, , a, d] = s.team,
    rec = { tape, id, foe, kind, at: null, keys: [], guard: [], swings: [] };
  g.take(a, { kind, tier: 0 });
  if (tape.from === "foe") {
    // A hologram of a hologram: an enemy that nothing solid can touch either.
    d.build = { windup: LESSON.windup, holo: 2 };
    s.place(d, { x: p.x, y: p.y, z: p.z + LESSON.stand }, Math.PI, true, true);
  }
  s.keys = (I) => rec.keys.push({ ...I });
  g.show(s, tape, {
    at: at && { ...at, pose: d.hp ? at.pose : null },
    spot: SPOTS[tape.from] ? find(tape.from, p, s) : null,
    foe: d.hp ? d : null,
  });
  let was = null;
  for (let i = 0; i < 60 * 20 && g.tape; i++) {
    run(s, 1);
    if (!g.on) continue;
    rec.at ||= g.from;
    if (!rec.keys.length) continue;
    rec.guard[rec.keys.length - 1] = g.stance === "guard";
    if (d.move && d.move !== was) rec.swings.push(rec.keys.length - 1);
    was = d.move;
  }
  assert.equal(g.good, 1, `${name} with body ${id}`);
  assert.equal(a.holo, 2);
  return rec;
}
// A player and a solid partner doing what was written down, tick for tick,
// from where the first of it started: with the guide showing `tapes` there,
// one after the other, or without it.
function replay(recs, tapes, extra = 0) {
  const { id, foe, at, kind } = recs[0],
    s = bench([id, foe, id, foe]),
    g = s.guide,
    [p, q, a, d] = s.team,
    frames = [],
    events = [],
    name = (x) => (s.team.includes(x) ? "#" + s.team.indexOf(x) : x ? "?" : ""),
    val = (v) => (v && typeof v === "object" ? v.id || v.kind || "" : v);
  let near = 0,
    met = 0,
    next = 0;
  // Both carry the same weapon, so that they swing alike.
  g.take(a, { kind, tier: 0 });
  p.build = { loadout: { kind, tier: 0 } };
  s.place(p, at, at.yaw, false, true);
  q.build = { windup: LESSON.windup };
  if (at.pose) s.place(q, at.pose, at.pose.yaw, true, true);
  d.build = { windup: LESSON.windup, holo: 2 };
  s.watch = (e) => {
    // Something between the guide and its own enemy.
    if ((e.a === a && e.b === d) || (e.a === d && e.b === a)) met++;
    if ([e.a, e.b].some((x) => x === p || x === q))
      events.push(
        [frames.length, e.type, name(e.a), name(e.b), val(e.data), e.n].join(),
      );
  };
  const show = () =>
    tapes &&
    g.show(s, tapes[next++ % tapes.length], { at, foe: at.pose ? d : null });
  recs.forEach((rec, i) => {
    // Each piece starts from the same two places, with both on their feet.
    if (i) {
      put(p, at, at.yaw).hp = p.maxHp;
      if (!q.hp) s.place(q, at.pose, at.pose.yaw, true, true);
      put(q, at.pose, at.pose.yaw).hp = q.maxHp;
    }
    for (let j = 0; j < rec.keys.length + extra; j++) {
      if (!g.tape) show();
      s.guard = rec.guard[j] ? q : null;
      Object.assign(p.intent, newIntent(), rec.keys[j] || REST);
      s.tick(DT);
      s.drain(nothing);
      if (rec.swings.includes(j) && q.hp) swing(s, q, p);
      if (g.on && dist(a, p) < 1) near++;
      // Chance too: one draw more would change what turns up later.
      frames.push(
        snap(p, s.team) + "|" + snap(q, s.team) + "|;draws=" + s.draws,
      );
    }
  });
  return { frames, events, near, met, shown: next };
}
const same = (x, y, what) => {
  assert.equal(x.frames.length, y.frames.length);
  for (let i = 0; i < x.frames.length; i++)
    if (x.frames[i] !== y.frames[i]) {
      const a = x.frames[i].split(";"),
        b = y.frames[i].split(";"),
        k = a.findIndex((v, j) => v !== b[j]);
      assert.fail(
        `${what}: tick ${i}: ${a[k]} with the guide, ${b[k]} without`,
      );
    }
  assert.deepEqual(x.events, y.events, what);
};
test("the guide never changes the player: every tape, done right on top of them", () => {
  let ticks = 0;
  const all = Object.keys(TAPES).map((name) => [name, "BAT"]);
  // What is thrown flies through the player too: both boomerang passes, and
  // pellets.
  all.push(["gear", "BOOMERANG"], ["gear", "SLINGSHOT"], ["crush", "STICK"]);
  for (const [name, kind] of all)
    for (const id of BODIES) {
      const rec = record(name, id, null, kind),
        what = `${name} with body ${id} and ${kind}`,
        // The player presses what the guide pressed, from where it started,
        // so the two are in one place doing one thing.
        withIt = replay([rec], [rec.tape], 420),
        without = replay([rec], null, 420);
      same(withIt, without, what);
      ticks += withIt.frames.length;
      // It was there, on top of them, and it was not idle.
      assert.ok(withIt.shown >= 2, what + ": shown " + withIt.shown);
      assert.ok(withIt.near > 30, what + ": near for " + withIt.near);
      if (QUIET.includes(name)) continue;
      if (rec.tape.from === "foe")
        assert.ok(withIt.met > 0, what + ": the guide met nobody");
      // And the player did something worth disturbing.
      assert.ok(new Set(without.frames).size > 30, what);
      if (rec.tape.from === "foe")
        assert.ok(without.events.length > 0, what + ": no events");
    }
  assert.ok(ticks > 40000);
});
test("the guide never changes the player: all its tapes around one long fight", () => {
  for (const id of [0, 3]) {
    // A player who fights, guards, parries, dodges, swings a weapon, spends
    // power and skates off and back, at a partner who swings at them.
    const first = record("combo", id),
      recs = [
        first,
        ...[
          "guard",
          "skate",
          "launch",
          "parry",
          "dash",
          "gear",
          "dodge",
          "special",
          "slide",
          "crush",
          "spin",
        ].map((name) => record(name, id, first.at)),
      ],
      all = Object.values(TAPES),
      withIt = replay(recs, all, 200),
      without = replay(recs, null, 200);
    same(withIt, without, "body " + id);
    assert.ok(withIt.shown >= all.length, "every tape: " + withIt.shown);
    assert.ok(withIt.met > 3 && withIt.near > 300);
    const types = new Set(without.events.map((e) => e.split(",")[1]));
    for (const type of ["hit", "block", "parry", "slip", "dash", "burst"])
      assert.ok(types.has(type), "the player's fight had no " + type);
  }
});
test("the guide never changes the player: looking for room and trying it in the lab", () => {
  // A player all over the district, with new inputs every half second, while
  // the guide looks for a place for one tape after another and flies each
  // start in the lab first.
  const play = (guided) => {
    const s = bench(around(1), "district", 5),
      g = s.guide,
      [p, , a, d] = s.team,
      random = rng(99),
      tapes = Object.values(TAPES),
      out = { frames: [], events: [], from: new Set(), shown: 0 };
    let held = REST,
      next = 0;
    // For the fights, an enemy that nothing solid can touch either.
    d.build = { windup: LESSON.windup, holo: 2 };
    s.place(d, { x: p.x + 5, y: p.y, z: p.z + 5 }, 0, true, true);
    s.watch = (e) => {
      if (e.a === a && e.type === "rez") out.shown++;
      if (e.a === p || e.b === p)
        out.events.push([out.frames.length, e.type, e.n].join());
    };
    for (let i = 0; i < 60 * 100; i++) {
      const fresh = i % 30 === 0;
      if (fresh)
        held = {
          push: random() < 0.8,
          aim: (random() * 2 - 1) * Math.PI,
          boost: random() < 0.3,
          brake: random() < 0.15,
          jumpHeld: random() < 0.3,
          pick: random(),
        };
      if (guided && !g.tape) {
        const tape = tapes[next++ % tapes.length],
          skip = [];
        // The nearest wall, rail or pad at which it can be shown, as the
        // lesson would mark it.
        let spot = SPOTS[tape.from] ? find(tape.from, p, s) : null;
        while (spot && !g.fits(tape, spot)) {
          skip.push(spot.of);
          spot = find(tape.from, p, s, skip);
        }
        g.show(s, tape, { spot, foe: tape.from === "foe" ? d : null });
      }
      Object.assign(p.intent, newIntent(), held, {
        rest: !held.push,
        jump: fresh && held.jumpHeld,
        light: fresh && held.pick < 0.2,
        heavy: fresh && held.pick > 0.9,
        dodge: fresh && held.pick > 0.8 && held.pick < 0.9,
      });
      s.tick(DT);
      s.drain(nothing);
      if (g.on) out.from.add(g.tape.from);
      out.frames.push(snap(p, s.team) + ";draws=" + s.draws);
    }
    return out;
  };
  const withIt = play(true),
    without = play(false);
  same(withIt, without, "a player all over the district");
  // It found room on open ground, at walls and rails, and for fights.
  assert.deepEqual([...withIt.from].sort(), [
    "foe",
    "lane",
    "rail",
    "tag",
    "wall",
  ]);
  assert.ok(withIt.shown > 20, "shown " + withIt.shown);
  assert.ok(new Set(without.frames).size > 5000);
});

// ---------------------------------------------------------------- in the lesson
test("the guide shows each step's move again and again, and watching earns nothing", () => {
  for (const step of STEPS) {
    if (!step.show) continue;
    const s = course(step.name),
      l = s.lesson,
      g = s.guide,
      p = s.player,
      d = s.team[1];
    let rez = 0,
      gone = 0,
      good = 0,
      before = 0;
    assert.equal(g.a, s.team[2]);
    assert.equal(g.a.holo, 2);
    s.watch = (e) => {
      if (e.a === d && e.type === "rez") assert.equal(e.n, 1);
      if (e.a !== g.a) return;
      if (e.type === "rez") {
        assert.equal(rez++, gone, "rezzed in twice");
        assert.equal(e.n, 2);
        assert.equal(e.data, shownFor(tapeOf(step, l), g).name);
        before = g.good;
      } else if (e.type === "derez") {
        assert.equal(++gone, rez);
        good += g.good - before;
      }
    };
    for (let i = 0; i < 60 * 22; i++) {
      run(s, 1);
      assert.equal(l.n, 0, step.name + ": the count moved");
      assert.equal(g.on, g.a.hp > 0);
      if (step.foe) assert.equal(d.holo, 1);
    }
    assert.equal(l.at, stepAt(step.name));
    assert.ok(!l.done);
    assert.ok(rez >= 2, `${step.name}: shown ${rez} times`);
    assert.ok(
      good >= 2 && good >= gone - 1,
      `${step.name}: ${good} of ${gone}`,
    );
    // A way of skating is shown without a break; a fight, once in a while.
    if (l.loops) assert.ok(rez >= 4, `${step.name}: shown ${rez} times`);
    // Only the lesson's own practice swings ever reach the player.
    if (!step.swings) assert.deepEqual(s.touched, [], step.name);
    // (The first-aid step starts them off hurt.)
    if (!step.swings && !step.hurt) assert.equal(p.hp, p.maxHp);
    // What the guide used was its own: theirs is still in the bag.
    if (step.hurt) {
      assert.equal(p.bag[3].kind, "MEDKIT");
      run(s, 1, { rest: true, slot: 4 });
      assert.ok(l.n >= 1 && p.hp > p.maxHp * 0.4 && !p.bag[3]);
      run(s, 2);
      assert.ok(l.done && !g.on && !g.tape);
    }
  }
});
// The first showing of a drill as somebody sees it who stays where the course
// has put them: `trail`, the guide in each tick, and `when`, the tick at which
// each thing first happened.
function watch(name, id, limit = 600) {
  const s = course(name, { guide: id }),
    g = s.guide,
    trail = [],
    when = {};
  s.watch = (e) => {
    if (e.a === g.a) when[e.type] ??= trail.length;
  };
  let wait = 0;
  while (!g.on && wait < limit) (run(s, 1), wait++);
  while (g.on && trail.length < limit) {
    const { x, y, z, vx, vz, mode, boosting } = g.a;
    trail.push({ x, y, z, vx, vz, mode, boosting });
    run(s, 1);
  }
  return { s, p: s.player, q: s.lesson.spot, trail, when, wait };
}
// The lens behind the player as it looks at `a`; how far off that is, whether
// anything stands between, how many of 1080 lines a skater there is tall, and
// the angle at which they go past (90 degrees: side on).
function seen(p, a) {
  const yaw = Math.atan2(a.x - p.x, a.z - p.z) + WATCH.side,
    x = p.x - Math.sin(yaw) * CAMERA.distance,
    z = p.z - Math.cos(yaw) * CAMERA.distance,
    y = p.y + CAMERA.height,
    far = Math.hypot(a.x - x, a.z - z),
    d = Math.hypot(a.x - p.x, a.z - p.z),
    close = clamp((d - WATCH.near) / (WATCH.far - WATCH.near), 0, 1),
    half = (CAMERA.fov * lerp(1, WATCH.zoom, close) * Math.PI) / 360,
    v = Math.hypot(a.vx, a.vz) || 1,
    along = Math.abs((a.vx * (a.x - x) + a.vz * (a.z - z)) / (v * far));
  return {
    d,
    far,
    free: clearance(x, y, z, a.x, a.y + 1, a.z, 0) === 1,
    lines: (1.8 * 1080) / (2 * far * Math.tan(half)),
    side: (Math.acos(Math.min(1, along)) * 180) / Math.PI,
  };
}
test("wall ride, tag and grind go past the player side on, near, and with nothing in the way", (t) => {
  const all = [];
  for (const name of ["Wall ride", "Tag", "Grind"])
    for (const id of BODIES) {
      const { p, q, trail, when } = watch(name, id),
        what = `${name} with body ${id}`,
        rail = name === "Grind",
        off = rail ? Math.abs(p.x - q.of.ax) : Math.abs(p.x - q.x);
      assert.ok(off >= 6 && off <= 10, `${what}: stands ${off} m off`);
      const on = rail ? when.grind : when.wall,
        end = rail ? trail.length - 1 : when.land;
      assert.ok(on > 15 && end > on + 40, what + ": not all of it is shown");
      // From the last stroke to the landing.
      for (let i = on - 15; i <= end; i++)
        assert.ok(seen(p, trail[i]).free, `${what}: hidden at ${i - on}`);
      let mark = on;
      const to = (a) => Math.hypot(a.x - q.x, a.z - q.z);
      for (let i = on; i <= end; i++)
        if (to(trail[i]) < to(trail[mark])) mark = i;
      // The last stroke, going onto it, the mark, the kick-off, the landing; on
      // the rail, the ride as far as the drill asks for it.
      const five = (
        rail
          ? [on - 15, on, on + 14, on + 28, on + 42]
          : [on - 15, on, mark, when.kick, end]
      ).map((i) => seen(p, trail[i]));
      for (const k of five)
        assert.ok(k.d < 16.5, `${what}: ${k.d.toFixed(1)} m from the player`);
      for (const k of five.slice(1, 4))
        assert.ok(k.lines > 200, `${what}: ${k.lines.toFixed(0)} lines`);
      assert.ok(Math.max(...trail.map((a) => seen(p, a).side)) > 80, what);
      if (!id) all.push(name + " " + five.map((k) => k.d.toFixed(1)).join(" "));
    }
  t.diagnostic("metres from the player: " + all.join(", "));
});
test("a way of skating goes past in front of a player who stands there, and through no rail", () => {
  for (const [name, does] of [
    ["Boost", "boost"],
    ["Air dash", "dash"],
    ["Boosted jump", "leap"],
    ["Powerslide", "slide"],
  ])
    for (const id of BODIES) {
      const { p, trail, when } = watch(name, id),
        what = `${name} with body ${id}`,
        near = Math.min(...trail.map((a) => dist(a, p))),
        at = trail[when[does] ?? trail.findIndex((a) => a.boosting)];
      assert.ok(near > 6 && near < 9, `${what}: passes at ${near} m`);
      const k = seen(p, at);
      assert.ok(k.d < 11 && k.side > 40 && k.free, what + ": not side on");
      assert.ok(k.lines > 200, `${what}: ${k.lines.toFixed(0)} lines`);
      for (const a of trail)
        for (const r of rails) {
          const flat = r.ay === r.by && r.ay - a.y > 0 && r.ay - a.y < 1.8;
          if (!flat || a.mode !== "ground") continue;
          const l = Math.hypot(r.bx - r.ax, r.bz - r.az),
            u =
              ((a.x - r.ax) * (r.bx - r.ax) + (a.z - r.az) * (r.bz - r.az)) / l,
            v =
              ((a.x - r.ax) * (r.bz - r.az) - (a.z - r.az) * (r.bx - r.ax)) / l;
          assert.ok(u < 0 || u > l || Math.abs(v) > 0.25, what + ": a rail");
        }
    }
});
test("the first showing of a stage waits until the name of the stage is gone", () => {
  for (const step of STEPS) {
    if (step.part || !step.show) continue;
    const { wait } = watch(step.name, 2);
    assert.ok(wait >= COURSE.title * 60 - 1, `${step.name}: after ${wait}`);
    assert.ok(wait < COURSE.title * 60 + 30, `${step.name}: after ${wait}`);
  }
});
test("where the player is put, skating at the mark and jumping there is all it takes", (t) => {
  // How far aside of the mark they aim, how far from it they press jump, how
  // many seconds they have, and how often that has to do. (At the tag they
  // come from one side: short of it will do, past it not. Two seconds are one
  // ride on the rail: a second would take longer.)
  const plain = {
    "Wall ride": [[-2, 0, 2], [1, 1.6], 3, 1],
    Tag: [[-2, -1, 0], [1, 1.6], 3, 1],
    Grind: [[-1, 0, 1], [1.5, 2, 2.5, 3], 2, 0.75],
  };
  for (const [name, [asides, near, time, least]] of Object.entries(plain)) {
    let good = 0,
      all = 0;
    for (const id of BODIES)
      for (const aside of asides)
        for (const far of near) {
          const s = course(name, { player: id, guide: (id + 1) % 4 }),
            { lesson: l, player: p } = s,
            q = l.spot;
          let down = false;
          for (let i = 0; i < 60 * time && !l.done; i++) {
            const ground = p.mode === "ground",
              // Held on a wall for a moment, only tapped for a rail.
              jump = ground
                ? Math.abs(p.x - q.x) < far
                : p.mode === "wall" && p.wallAge < 0.35;
            run(s, 1, {
              push: true,
              aim: ground ? Math.atan2(q.x - p.x, q.z + aside - p.z) : p.yaw,
              jump: jump && !down,
              jumpHeld: jump,
            });
            down = jump;
          }
          all++;
          good += l.done;
        }
    t.diagnostic(`${name}: ${good} of ${all}`);
    assert.ok(good >= all * least, `${name}: only ${good} of ${all}`);
  }
});
test("the enemy is not put behind the wall a player leans on", () => {
  let walls = 0;
  for (const b of boxes) {
    if (b.kind !== "building") continue;
    for (const [nx, nz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      // Near a corner, facing the wall: behind it there is open ground.
      const x = b.x + nx * (b.hx + 0.45) + nz * (b.hx - 1),
        z = b.z + nz * (b.hz + 0.45) + nx * (b.hz - 1);
      if (Math.max(Math.abs(x), Math.abs(z)) > 60 || groundAt(x, z, 1) > 0.1)
        continue;
      if (clearance(x, 1, z, x + nx * 12, 1, z + nz * 12, 0.6) < 1) continue;
      const s = course("Boomerang"),
        [p, d] = s.team;
      put(p, { x, y: 0, z }, Math.atan2(-nx, -nz) + 0.6);
      s.lesson.bring(s, true);
      walls++;
      assert.equal(
        clearance(p.x, 1, p.z, d.x, d.y + 1, d.z, 0),
        1,
        `at ${where(p)}: the enemy is at ${where(d)}`,
      );
    }
  }
  assert.ok(walls > 5, walls + " walls");
});
test("the course hangs a tag where it can be seen, and only for itself", () => {
  const { s, q } = watch("Tag", 2),
    hung = s.goals.tags.filter((t) => t.x !== tags[t.id].x);
  assert.equal(hung.length, 1);
  assert.ok(Math.abs(hung[0].x - q.x) < 0.6 && hung[0].z === q.z);
  s.start(s.team, false, true);
  for (const t of s.goals.tags)
    assert.deepEqual(
      [t.x, t.y, t.z],
      [tags[t.id].x, tags[t.id].y, tags[t.id].z],
    );
});
// The player placed where the guide starts, pressing what it presses a tick
// later: the two do the same thing in the same place.
function follow(s, limit = 30) {
  const l = s.lesson,
    g = s.guide,
    p = s.player,
    from = l.at,
    home = { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
  let keys = null,
    passes = 0;
  s.keys = (I) => (keys = { ...I });
  for (let i = 0; i < limit * 60 && l.at === from && !l.done; i++) {
    const was = g.on;
    Object.assign(p.intent, newIntent(), (g.on && keys) || REST);
    keys = null;
    s.tick(DT);
    s.drain(nothing);
    if (g.on && !was) {
      s.place(p, g.from, g.from.yaw, false, true);
      passes++;
    }
    // And back to where the course began, to watch the next one.
    if (was && !g.on && l.at === from) s.place(p, home, home.yaw, false, true);
  }
  return passes;
}
test("pressing what the guide presses passes the step: ways of skating", () => {
  // (Not the first-aid step: the player there is handed what they need.)
  const steps = STEPS.filter((s) => s.show && !s.foe && !s.once);
  assert.equal(steps.length, 9);
  for (const step of steps)
    for (const id of BODIES) {
      const s = course(step.name, { guide: id, player: id }),
        l = s.lesson,
        g = s.guide,
        what = `${step.name} with body ${id}`;
      let learned = false,
        left = false;
      s.watch = (e) => {
        if (e.type !== "learned" || e.data !== step) return;
        learned = true;
        // The guide has gone by the time the step is called done.
        left = !g.on && !g.tape && !g.a.hp;
      };
      const passes = follow(s);
      assert.ok(learned, `${what}: ${l.n} of ${step.need} in ${passes}`);
      // No more passes than the step asks for.
      assert.ok(
        passes <=
          Math.max(
            1,
            Math.ceil(step.need / shownFor(tapeOf(step, l), g).need),
          ) +
            1,
        `${what}: ${passes} passes`,
      );
      assert.ok(left, what + ": the guide stayed");
    }
});
test("pressing what the guide pressed passes the step: fights", () => {
  for (const name of [
    "Combo",
    "Heavy",
    "Launcher",
    "Dive kick",
    "Weapon",
    "Special",
    "Shockwave",
    "Boomerang",
  ])
    for (const id of BODIES) {
      const s = course(name, { guide: id, player: id }),
        l = s.lesson,
        g = s.guide,
        p = s.player,
        step = l.step,
        keys = [],
        what = `${name} with body ${id}`;
      let learned = false,
        passes = 0;
      // The guide's turn first.
      s.keys = (I) => keys.push({ ...I });
      for (let i = 0; i < 600 && (g.tape || !keys.length); i++) run(s, 1);
      assert.equal(g.good, 1, what);
      assert.equal(l.n, 0, what);
      const at = g.from;
      s.keys = null;
      s.watch = (e) =>
        e.type === "learned" && e.data === step && (learned = true);
      // Then the player's, from where the guide stood, on the enemy put back.
      for (; passes < 3 && !learned; passes++) {
        l.bring(s, true, at.pose);
        s.place(p, at, at.yaw, false, true);
        for (let i = 0; i < keys.length && !learned; i++) {
          Object.assign(p.intent, newIntent(), keys[i]);
          s.tick(DT);
          s.drain(nothing);
        }
      }
      assert.ok(learned, `${what}: ${l.n} of ${step.need}`);
      assert.ok(passes <= Math.ceil(step.need / tapeOf(step, l).need), what);
      assert.ok(!g.on && !g.tape, what);
    }
});
test("a showing cannot hurt a player who stands in the way", () => {
  for (const name of ["Parry", "Dodge"]) {
    const s = course(name),
      l = s.lesson,
      g = s.guide,
      p = s.player,
      d = s.team[1],
      seen = [];
    let swings = 0;
    s.watch = (e) => {
      if (e.b === p || (e.a === p && e.b)) seen.push(e.type);
      if (e.a === d && e.type === "swing" && g.on) swings++;
    };
    // In the guide's own shoes for the whole of its showing.
    for (let i = 0; i < 600 && (g.tape || !g.shown); i++) {
      if (g.on) put(p, g.a, g.a.yaw);
      run(s, 1);
      assert.equal(d.inShow, g.on);
      if (g.on) assert.equal(d.lock, g.a);
    }
    assert.equal(g.good, 1, name);
    assert.ok(swings > 0, name + ": the enemy never swung at the guide");
    assert.deepEqual(seen, [], name);
    assert.equal(p.hp, p.maxHp);
    assert.equal(l.n, 0);
    // Afterwards it is the player's turn: the enemy lets go of the guide,
    // waits a moment and swings at them.
    assert.ok(!d.inShow && d.lock === null);
    const t = s.time;
    while (!seen.length && s.time < t + 6) run(s, 1);
    // (The first swing comes at once, and takes as long as any to land.)
    const wait = s.time - t;
    assert.ok(seen.length && wait > COURSE.first && wait < 3, name + wait);
  }
});
test("a player who goes at the enemy during a showing ends it, and nothing else", () => {
  // The first blow that reaches the enemy sends the guide away, and the
  // player's own three hits pass the step while it was still showing.
  {
    const s = course("Combo"),
      l = s.lesson,
      g = s.guide,
      p = s.player,
      d = s.team[1];
    while (!g.on) run(s, 1);
    run(s, 20);
    assert.ok(g.on && d.inShow);
    put(p, { x: d.x, y: d.y, z: d.z - 1.6 });
    let hits = 0,
      left = -1;
    s.watch = (e) => {
      if (e.type === "hit" && e.a === p && e.b === d) hits++;
      if (e.type === "derez" && e.a === g.a && left < 0) left = hits;
    };
    for (let i = 0; i < 240 && l.step.name === "Combo" && !l.done; i++)
      run(s, 1, { rest: true, light: i % 8 === 0 });
    assert.equal(left, 1, "the guide left after " + left + " hits");
    assert.ok(l.done && hits >= 3, `the player's combo: ${hits} hits`);
    assert.ok(!g.on && !g.tape && !d.inShow);
    assert.equal(g.good, 0);
  }
  // Then a player who never stops: at the enemy with whatever comes to hand,
  // through every drill that is shown on it.
  let cut = 0,
    shown = 0;
  for (const step of STEPS.filter((q) => q.foe && q.show))
    for (let seed = 1; seed <= 5; seed++) {
      const s = course(step.name, {
          guide: seed % 4,
          seed,
          weapon: Object.keys(WEAPON)[seed % 5],
        }),
        l = s.lesson,
        g = s.guide,
        p = s.player,
        d = s.team[1],
        random = rng(seed * 7919),
        what = `${step.name}, seed ${seed}`;
      let held = {},
        hp = p.hp;
      s.watch = (e) => {
        // Nothing ever passes between the player and the guide.
        assert.ok(!(e.b && [e.a, e.b].includes(p) && [e.a, e.b].includes(g.a)));
        if (e.a !== g.a || e.type !== "derez") return;
        shown++;
        if (g.play.cut) cut++;
      };
      for (let i = 0; i < 60 * 25 && l.step === step; i++) {
        const fresh = i % 12 === 0,
          was = g.on;
        if (fresh)
          held = {
            push: random() < 0.7,
            aim: Math.atan2(d.x - p.x, d.z - p.z) + (random() - 0.5) * 0.4,
            pick: random(),
          };
        run(s, 1, {
          push: held.push,
          rest: !held.push,
          aim: held.aim,
          light: fresh && held.pick < 0.5,
          heavy: fresh && held.pick >= 0.5 && held.pick < 0.65,
          gear: fresh && held.pick >= 0.65 && held.pick < 0.75,
          dodge: fresh && held.pick >= 0.75 && held.pick < 0.82,
          spin: fresh && held.pick >= 0.82 && held.pick < 0.88,
          jump: fresh && held.pick >= 0.88 && held.pick < 0.94,
        });
        // The enemy is the guide's exactly as long as the guide is there,
        assert.equal(d.inShow, g.on, what);
        assert.ok(g.on || (d.lock !== g.a && !g.a.hp), what);
        // and meanwhile it cannot hurt the player.
        if (was && g.on) assert.ok(p.hp >= hp, `${what}: hurt in a showing`);
        hp = p.hp;
      }
    }
  assert.ok(shown > 40 && cut > shown * 0.6, `${cut} of ${shown} cut short`);
});
test("the guide carries what the player has in hand", () => {
  const s = course("Weapon", { weapon: "STICK" }),
    l = s.lesson,
    g = s.guide,
    p = s.player,
    shown = () => {
      g.stop(s);
      l.again(s);
      for (let i = 0; i < 60 && !g.on; i++) run(s, 1);
      assert.ok(g.on);
      return g.a.gear;
    };
  assert.equal(shown(), "STICK");
  // The player takes up a boomerang: the next showing is with one.
  p.bag[1] = newSlot(p, "BOOMERANG", 0);
  assert.ok(equip(p, 1, s));
  assert.equal(shown(), "BOOMERANG");
  // Put away, it is what they came with again.
  assert.ok(equip(p, 1, s));
  assert.equal(p.gear, null);
  assert.equal(shown(), "STICK");
  // And whatever it carries, the weapon step's showing lands.
  for (let i = 0; i < 600 && g.tape; i++) run(s, 1);
  assert.equal(g.good, 1);
});
test("a skipped step and a finished lesson send the guide away", () => {
  const s = course("Wall ride"),
    l = s.lesson,
    g = s.guide,
    log = [];
  s.watch = (e) => e.a === g.a && /rez/.test(e.type) && log.push(e.type);
  run(s, 90);
  assert.ok(g.on && g.tape === TAPES.wall);
  l.skip(s);
  assert.ok(!g.on && !g.tape && !g.a.hp);
  assert.deepEqual(log, ["rez", "derez"]);
  // The next step brings it back with the next tape.
  run(s, 30);
  assert.equal(l.step.name, "Tag");
  assert.equal(g.tape, TAPES.tag);
  // The exam is for real: nobody shows anything, and the enemy fights.
  const exam = course("Rookie");
  run(exam, 600);
  assert.ok(exam.lesson.live && !exam.guide.tape && !exam.guide.shown);
  assert.equal(exam.team[1].holo, 1);
  assert.ok(exam.team[1].hp > 0);
});
test("the enemy is rezzed in beside the player for a showing wherever it was left", () => {
  const s = course("Launcher"),
    g = s.guide,
    p = s.player,
    d = s.team[1],
    roof = boxes.find((b) => !b.base && b.top > 6 && b.hx > 3 && b.hz > 3);
  put(d, { x: roof.x, y: roof.top, z: roof.z });
  put(p, { x: roof.x + roof.hx + 3, y: 0, z: roof.z }, p.yaw);
  for (let i = 0; i < 30 && !g.on; i++) run(s, 1);
  assert.ok(g.on);
  assert.ok(Math.abs(d.y - p.y) < 0.5 && dist(d, p) < LESSON.stand + 0.1);
  assert.ok(dist(g.a, d) < GUIDE.reach + 0.1);
});

// ---------------------------------------------------------------- what the HUD reads
test("the HUD can follow the guide's controls from the script and the events", () => {
  for (const [name, tape] of Object.entries(TAPES)) {
    const s = bench(),
      g = s.guide,
      p = s.player,
      d = s.team[1],
      down = Object.fromEntries(CONTROLS.map((k) => [k, 0])),
      used = new Set();
    if (tape.from === "foe") {
      d.build = { windup: LESSON.windup, holo: 1 };
      s.place(
        d,
        { x: p.x, y: p.y, z: p.z + LESSON.stand },
        Math.PI,
        true,
        true,
      );
    }
    s.watch = (e) => {
      if (e.type !== "press" && e.type !== "release") return;
      assert.equal(e.a, g.a);
      assert.ok(tape.keys.includes(e.data), name + " pressed " + e.data);
      assert.ok(e.type === "release" || e.n === 1 || e.n === 2);
      down[e.data] = e.type === "press" ? e.n : 0;
      used.add(e.data);
    };
    g.show(s, tape, {
      spot: SPOTS[tape.from] ? find(tape.from, p, s) : null,
      foe: d.hp ? d : null,
    });
    assert.equal(g.keys, tape.keys);
    let held = 0;
    for (let i = 0; i < 60 * 15 && g.tape; i++) {
      run(s, 1);
      // What the events said is what the script says.
      assert.deepEqual({ ...g.down }, down, name);
      assert.equal(g.aim === null, !(g.on && g.down.move), name);
      if (g.down.move) held++;
    }
    assert.equal(g.good, 1, name);
    assert.deepEqual([...used].sort(), [...tape.keys].sort(), name);
    assert.equal(held > 0, tape.keys.includes("move"), name);
    // Nothing is left down when it has gone.
    for (const k of CONTROLS) assert.equal(g.down[k], 0);
    assert.deepEqual(g.keys, []);
  }
});

// ---------------------------------------------------------------- ordinary play, before and after
// Set RIOT_BASE to a checkout from before the holograms (see DEVELOPMENT.md)
// and bot-only matches are played in both, to the last event.
const BASE = process.env.RIOT_BASE;
test(
  "bot matches go exactly as they did before there were holograms",
  { skip: !BASE && "RIOT_BASE is not set" },
  async () => {
    const load = async (root) => {
        const imp = (p) => import(pathToFileURL(root + "/" + p).href);
        return {
          ...(await imp("src/core/sim.js")),
          world: await imp("src/core/world.js"),
        };
      },
      flat = (o) =>
        Object.keys(o)
          .sort()
          .filter(
            (k) =>
              // The fields a skater has gained since.
              !["holo", "inShow", "soft", "cover"].includes(k) &&
              (o[k] === null || typeof o[k] !== "object"),
          )
          .map((k) => k + "=" + o[k])
          .join(),
      play = (m, map, seed, level) => {
        m.world.useMap(map);
        const s = new m.Sim(rng(seed)),
          who = (a) => (s.team.includes(a) ? s.team.indexOf(a) : a ? "?" : ""),
          val = (d) =>
            d && typeof d === "object"
              ? d.id || [d.x, d.z, d.kind].join(":")
              : d,
          log = [];
        s.level = level;
        s.start(
          BODIES.map((k) => ({ id: (k + seed) % 4 })),
          false,
          true,
        );
        for (let n = 0; !s.over && s.time < MATCH.time + 5; n++) {
          s.tick(DT);
          s.drain((e) =>
            log.push([n, e.type, who(e.a), who(e.b), val(e.data), e.n].join()),
          );
        }
        log.push(s.time, who(s.winner));
        for (const a of s.team)
          log.push(
            flat(a),
            flat(a.tally),
            flat(a.brain),
            JSON.stringify(a.bag),
          );
        log.push(flat(s.rush), flat(s.goals), s.drops.map(flat).join("/"));
        return log;
      },
      before = await load(BASE),
      after = await load(new URL("..", import.meta.url).pathname);
    let events = 0;
    for (const m of MAPS)
      for (const [seed, level] of [
        [2, "normal"],
        [9, "hard"],
      ]) {
        const x = play(before, m.id, seed, DIFFICULTY[level]),
          y = play(after, m.id, seed, DIFFICULTY[level]);
        assert.ok(x.length > 500, m.id + ": " + x.length);
        assert.deepEqual(y, x, `${m.id}, seed ${seed}, ${level}`);
        events += x.length;
      }
    assert.ok(events > 8000);
  },
);
