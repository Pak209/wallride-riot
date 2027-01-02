// Auto-skate: a skater who is locked on rides to the foe by itself, and the
// player keeps every other control.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, newIntent } from "../src/core/sim.js";
import {
  useMap,
  MAPS,
  spawns,
  loot,
  tags,
  pads,
  rails,
  groundAt,
  ceilingAt,
  LIMIT,
  ROOF,
} from "../src/core/world.js";
import { AUTO, COMBAT, MOVE, NET, POWER } from "../src/core/config.js";
import { route, way } from "../src/core/nav.js";
import { Input } from "../src/core/input.js";
import { KEYS, ACTS, keyName } from "../src/ui/keys.js";
import * as Save from "../src/progress/save.js";
import { newSlot, sync } from "../src/items/bag.js";
import { Host, Guest, pair, PROTOCOL } from "../src/net/room.js";
import {
  pack,
  unpack,
  writeIntent,
  readIntent,
  clearTaps,
  TAPS,
} from "../src/net/wire.js";

const DT = 1 / 60,
  { abs, atan2, hypot, sin, cos, max, PI } = Math;
const rng = (seed) => () =>
  (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
// (Within reach at the start of a tick, it may be a little past at its end.)
const gap = (a, b) => hypot(a.x - b.x, a.z - b.z);

// Every place of an arena where somebody may stand: starts, loot and turf.
function spots(map) {
  useMap(map);
  return [...spawns, ...loot, ...tags].map((s) => ({
    x: s.x,
    z: s.z,
    y: groundAt(s.x, s.z, (s.y ?? 99) + 0.5),
  }));
}
// The player at `from`, locked on a foe who stands at `to`.
function scene(map, from, to) {
  useMap(map);
  const s = new Sim(rng(7));
  s.start(
    [0, 1, 2, 3].map((id) => ({ id })),
    true,
  );
  const p = s.player,
    e = s.team[1];
  Object.assign(p, from, { px: from.x, py: from.y, pz: from.z });
  Object.assign(e, to, { px: to.x, py: to.y, pz: to.z });
  p.yaw = atan2(e.x - p.x, e.z - p.z);
  p.power = POWER.max;
  p.lock = e;
  return { s, p, e };
}
// Switches auto-skate on and lets it ride for at most `secs`. `hands(i, I)`
// are the player's own buttons, `foe(i)` moves the foe. Returns why it ended
// (or "never"), after how long, and everything that happened to the player.
function ride({ s, p }, secs = 40, { hands, foe } = {}) {
  const seen = [],
    out = { why: "never", t: secs, seen, top: 0, wild: "" };
  let asked = -9,
    climbing = false;
  for (let i = 0; i < secs * 60 && out.why === "never"; i++) {
    Object.assign(p.intent, newIntent(), { rest: true });
    if (!i) p.intent.auto = true;
    hands?.(i, p.intent);
    foe?.(i);
    // A boosted jump is its own only where the route map asks for one.
    if (p.lock && route(p, p.lock.x, p.lock.y, p.lock.z, true) && way.boost)
      asked = i;
    // A wall is its own only on such a climb, and where a pad throws it.
    const up = i - asked < 45 || p.padT > 0;
    s.tick(DT);
    out.top = max(out.top, hypot(p.vx, p.vz));
    s.drain((ev) => {
      if (ev.a !== p) return;
      seen.push(ev.type === "trick" ? ev.data : ev.type);
      if (ev.type === "auto" && ev.data !== "on")
        ((out.why = ev.data), (out.t = (i + 1) * DT));
      // (Once the skating is the player's again, a rail is a rail.)
      if (out.why !== "never") return;
      if (ev.type === "leap" && i - asked > 30) out.wild = "boosted jump";
      if (ev.type === "grind") out.wild = "grind";
      if (ev.type === "land") climbing = false;
      if (ev.type === "trick" && /^(Wall|Vault)/.test(ev.data)) {
        if (up || climbing) climbing = true;
        else out.wild = ev.data;
      }
    });
  }
  return out;
}
// A level 20 m of street with nothing on it, for timing, or null: a small
// hall may have none.
function straight(map) {
  useMap(map);
  const r = rng(3);
  for (let k = 0; k < 4000; k++) {
    const ax = (r() - 0.5) * 2 * (LIMIT - 13),
      az = (r() - 0.5) * 2 * (LIMIT - 13),
      t = r() * PI * 2;
    let ok = max(abs(ax + sin(t) * 20), abs(az + cos(t) * 20)) < LIMIT - 10;
    for (let d = -2; d <= 22 && ok; d += 0.5)
      for (const w of [-1.5, 0, 1.5]) {
        const x = ax + sin(t) * d + cos(t) * w,
          z = az + cos(t) * d - sin(t) * w;
        if (groundAt(x, z, 30) !== 0 || ceilingAt(x, z, 0) < Math.min(90, ROOF))
          ok = false;
        for (const q of pads) if (hypot(q.x - x, q.z - z) < 2.5) ok = false;
      }
    if (ok)
      return [
        { x: ax, y: 0, z: az },
        { x: ax + sin(t) * 20, y: 0, z: az + cos(t) * 20 },
      ];
  }
  return null;
}
// Every arena that has one, with its two ends.
const STRAIGHTS = MAPS.map(({ id }) => ({ id, ends: straight(id) })).filter(
  (q) => q.ends,
);
test("most arenas have a straight to time it on, all the open ones among them", () => {
  const ids = STRAIGHTS.map((q) => q.id);
  for (const m of MAPS)
    if (!m.limit) assert.ok(ids.includes(m.id), m.id + " has none");
  assert.ok(ids.length >= 5, ids.join());
});

test("it rides to a foe who stands still, from every place on every arena", () => {
  let all = 0,
    short = 0;
  for (const { id } of MAPS) {
    const list = spots(id);
    let n = 0,
      there = 0;
    for (const from of list)
      for (const to of list) {
        const d = gap(from, to);
        if (from === to || d < 7 || d > 24) continue;
        const sc = scene(id, from, to),
          r = ride(sc),
          at = `${id} (${from.x}, ${from.y}, ${from.z}) to (${to.x}, ${to.y}, ${to.z})`;
        n++;
        // It gets there, or says that it cannot and gives the skating back:
        // it never rides on with no end.
        assert.notEqual(r.why, "never", at + " rides for ever");
        assert.ok(!sc.p.auto, at);
        assert.equal(r.wild, "", at + ": " + r.wild);
        if (r.why === "there") {
          there++;
          assert.ok(
            gap(sc.p, sc.e) < AUTO.reach + 0.4,
            `${at}: ${gap(sc.p, sc.e)} m`,
          );
        } else {
          // Between the two ends of the car park the way is so long that
          // the lock does not hold.
          const ends = id === "parking" ? ["stuck", "lost"] : ["stuck"];
          assert.ok(ends.includes(r.why), at + " " + r.why);
        }
        // From the street to the street there is always a way.
        if (from.y < 0.5 && to.y < 0.5) assert.equal(r.why, "there", at);
      }
    assert.ok(n > (LIMIT < 60 ? 100 : 300), id + " has " + n + " ways");
    assert.ok(there >= n * 0.98, `${id}: ${there} of ${n} arrive`);
    all += n;
    short += n - there;
  }
  // Known: a boosted jump over a gap that flies too far (district), a seam
  // between two kickers that the route map takes for a way (shrine), three to
  // the platforms' ends (metro) and six from end to end of the car park. Seven
  // go to the ridge of the shrine, 22 m up: more than a tank of fuel climbs.
  assert.ok(short <= 18, short + " of " + all + " stop short");
});

test("it catches a foe who skates off, on every arena", () => {
  for (const { id } of MAPS) {
    const list = spots(id).filter((q) => q.y < 0.5);
    let n = 0;
    for (const from of list) {
      // The foe patrols between the two places furthest from here that are
      // still in reach of a lock, by the route map, without pushing.
      const near = list
        .filter((q) => q !== from && gap(q, from) > 10 && gap(q, from) < 24)
        .sort((a, b) => gap(b, from) - gap(a, from));
      if (near.length < 2 || n >= 5) continue;
      const far = list
        .filter((q) => gap(q, near[0]) > 25)
        .sort((a, b) => gap(a, near[0]) - gap(b, near[0]))[0];
      if (!far) continue;
      n++;
      const sc = scene(id, from, near[0]),
        e = sc.e;
      e.bot = false;
      let goal = far,
        moved = 0;
      const r = ride(sc, 30, {
        foe() {
          if (gap(e, goal) < 4) goal = goal === far ? near[0] : far;
          Object.assign(e.intent, newIntent());
          e.intent.aim = route(e, goal.x, goal.y, goal.z)
            ? atan2(way.x - e.x, way.z - e.z)
            : atan2(goal.x - e.x, goal.z - e.z);
          moved += hypot(e.vx, e.vz) * DT;
        },
      });
      const at = `${id} from (${from.x}, ${from.z})`;
      assert.equal(r.why, "there", at + " after " + r.t.toFixed(1) + " s");
      assert.ok(moved > 4, at + ": the foe moved " + moved.toFixed(1) + " m");
      assert.ok(gap(sc.p, e) < AUTO.reach + 0.4, `${at}: ${gap(sc.p, e)} m`);
    }
    assert.ok(n >= 3, id + " has " + n + " chases");
  }
});

test("steering, braking, a stagger and a knock-down give the skating back at once", () => {
  for (const { id, ends } of STRAIGHTS) {
    const [from, to] = ends;
    const taken = {
      steer: (I) => (I.steer = 1),
      stick: (I) => (I.aim = 2),
      brake: (I) => (I.brake = true),
      again: (I) => (I.auto = true),
    };
    for (const [name, press] of Object.entries(taken)) {
      const sc = scene(id, from, to),
        r = ride(sc, 3, { hands: (i, I) => i === 20 && press(I) });
      assert.ok(r.seen.includes("auto"), name);
      assert.equal(r.t, 21 * DT, `${id} ${name}: in the same tick`);
      assert.equal(r.why, name === "again" ? "off" : "hands", name);
      assert.ok(!sc.p.auto && sc.p.lock === sc.e, "the lock stays");
    }
    // What the player presses then is what the skater does.
    const sc = scene(id, from, to),
      yaw = sc.p.yaw;
    ride(sc, 3, {
      hands: (i, I) => i >= 20 && ((I.aim = yaw + 2), (I.push = true)),
    });
    for (let i = 0; i < 20; i++) {
      Object.assign(sc.p.intent, newIntent(), { aim: yaw + 2, push: true });
      sc.s.tick(DT);
    }
    const off = sc.p.yaw - (yaw + 2);
    // (In a small hall he is at a wall before the turn is done.)
    if (LIMIT > 60)
      assert.ok(abs(atan2(sin(off), cos(off))) < 0.2, "turns where he steers");
    const hurt = {
      hit: (p) => (p.stun = p.stunMax = 0.4),
      down: (p, s) => s.knockDown(p),
    };
    for (const [name, blow] of Object.entries(hurt)) {
      const sc = scene(id, from, to),
        r = ride(sc, 3, { hands: (i) => i === 20 && blow(sc.p, sc.s) });
      assert.equal(r.why, "hit", name);
      assert.equal(r.t, 21 * DT, `${id} ${name}: in the same tick`);
    }
  }
});

test("it ends when the lock is lost, and never starts without one", () => {
  const [from, to] = straight("district");
  // The foe is knocked out on the way.
  let sc = scene("district", from, to),
    r = ride(sc, 3, { hands: (i) => i === 20 && (sc.e.hp = 0) });
  assert.equal(r.why, "lost");
  assert.equal(sc.p.lock, null);
  // The player lets go of the lock.
  sc = scene("district", from, to);
  r = ride(sc, 3, { hands: (i, I) => i === 20 && (I.lock = true) });
  assert.equal(r.why, "lost");
  // With nobody locked on, the tap takes the nearest foe first.
  sc = scene("district", from, to);
  sc.p.lock = null;
  r = ride(sc, 5);
  assert.equal(r.why, "there");
  // Nobody near enough to lock on to: nothing happens.
  sc = scene("district", from, { x: from.x + 60, y: 0, z: from.z });
  sc.p.lock = null;
  r = ride(sc, 1);
  assert.ok(!r.seen.includes("auto") && !sc.p.auto && !sc.p.lock);
  // A foe who is in reach already needs no ride.
  sc = scene("district", from, { x: from.x + 3, y: 0, z: from.z });
  r = ride(sc, 1);
  assert.ok(!r.seen.includes("auto") && !sc.p.auto);
  // While it rides, the lock holds further than it does by hand.
  assert.ok(AUTO.leash > COMBAT.lock);
});

test("blows, jump, dodge, parry and items stay with the player while it rides", () => {
  const [from, to] = straight("district");
  const press = (key, more = {}) => {
    const sc = scene("district", from, to),
      p = sc.p;
    let did = null;
    const r = ride(sc, 0.75, {
      hands(i, I) {
        if (i === 12) Object.assign(I, { [key]: true }, more);
        if (i > 12 && i < 20 && more.jumpHeld) I.jumpHeld = true;
        did ||= i > 12 && {
          move: p.move && p.move.id,
          air: p.mode === "air",
          fade: p.fade > 0,
          parry: p.parryT > 0 || p.parry > 0,
        };
      },
    });
    return { r, did, p };
  };
  let q = press("light");
  assert.ok(q.did.move, "a light blow starts");
  assert.ok(!q.r.seen.includes("hands") && q.r.why === "never", q.r.why);
  q = press("heavy");
  assert.ok(q.did.move, "a heavy blow starts");
  assert.equal(q.r.why, "never");
  q = press("jump", { jumpHeld: true });
  assert.ok(q.did.air && q.r.seen.includes("jump"), "a jump");
  assert.equal(q.r.why, "never");
  q = press("dodge");
  assert.ok(q.r.seen.includes("dodge"), "a dodge");
  assert.equal(q.r.why, "never");
  q = press("parry");
  assert.equal(q.r.why, "never");
  // And it is still riding after each of them.
  assert.ok(q.p.auto && hypot(q.p.vx, q.p.vz) > 10);
  // A power-up from the bag.
  const sc = scene("district", from, to);
  sc.p.bag[3] = newSlot(sc.p, "SHIELD", 0);
  sync(sc.p);
  const r = ride(sc, 0.5, { hands: (i, I) => i === 12 && (I.slot = 4) });
  assert.ok(sc.p.shield > 0 && sc.p.auto && r.why === "never");
});

test("it pushes and never boosts, so skating by hand stays faster", () => {
  for (const { id, ends } of STRAIGHTS) {
    const [from, to] = ends;
    const time = (hands, auto = false) => {
      const sc = scene(id, from, to);
      if (auto) return ride(sc, 10);
      let top = 0;
      for (let i = 0; i < 600; i++) {
        Object.assign(sc.p.intent, newIntent(), hands, {
          aim: atan2(sc.e.x - sc.p.x, sc.e.z - sc.p.z),
        });
        sc.s.tick(DT);
        top = max(top, hypot(sc.p.vx, sc.p.vz));
        if (gap(sc.p, sc.e) < AUTO.reach) return { t: (i + 1) * DT, top };
      }
      return { t: 99, top };
    };
    const auto = time(null, true),
      push = time({ push: true }),
      boost = time({ push: true, boost: true });
    assert.equal(auto.why, "there");
    // The boost stays the player's own: held down, the ride is as fast as
    // skating by hand with it.
    const sc = scene(id, from, to),
      held = ride(sc, 10, { hands: (i, I) => (I.boost = true) });
    // It gets there when a player who only pushes does, but for the moment
    // it takes to slow down at the end.
    assert.ok(auto.t >= push.t && auto.t < push.t + 0.15, `${id}: ${auto.t}`);
    assert.ok(auto.top <= push.top + 0.01, "top speed " + auto.top);
    assert.ok(auto.top <= MOVE.push * 1.1);
    assert.ok(boost.t < auto.t - 0.25, `${id}: by hand ${boost.t}, ${auto.t}`);
    assert.ok(!auto.seen.includes("boost") && !auto.seen.includes("jump"));
    assert.ok(held.top > auto.top + 3, "the player's own boost still works");
  }
});

test("it comes in slowly, and rolls out short of the foe if nothing is pressed", () => {
  for (const { id, ends } of STRAIGHTS) {
    const [from, to] = ends,
      sc = scene(id, from, to),
      r = ride(sc, 10);
    assert.equal(r.why, "there");
    const v = hypot(sc.p.vx, sc.p.vz);
    assert.ok(v < AUTO.arrive + 2, `${id}: comes in at ${v} m/s`);
    let bumps = 0;
    for (let i = 0; i < 180; i++) {
      Object.assign(sc.p.intent, newIntent(), { rest: true });
      sc.s.tick(DT);
      sc.s.drain((e) => e.type === "bump" && bumps++);
    }
    const d = gap(sc.p, sc.e);
    assert.ok(hypot(sc.p.vx, sc.p.vz) < 0.1 && !bumps, id + " stands");
    assert.ok(d > 0.9 && d < AUTO.reach, `${id}: ${d} m from the foe`);
    assert.ok(sc.p.lock === sc.e, "still locked on, for the blow");
  }
  // A foe who skates off at his own speed is not waited for.
  const [from, to] = straight("district"),
    sc = scene("district", from, to),
    e = sc.e;
  e.bot = false;
  const yaw = atan2(to.x - from.x, to.z - from.z);
  let slowest = 99;
  ride(sc, 1.2, {
    foe(i) {
      Object.assign(e.intent, newIntent(), { aim: yaw });
      if (i > 30) slowest = Math.min(slowest, hypot(sc.p.vx, sc.p.vz));
    },
  });
  assert.ok(slowest > MOVE.push - 1, "keeps pushing: " + slowest);
});

test("it takes no rail on its way, not even one the player hops on to", () => {
  // Along every rail near the ground, with a hop that lands on it.
  for (const { id } of MAPS) {
    useMap(id);
    let n = 0,
      byHand = 0;
    for (const q of rails) {
      if (max(q.ay, q.by) > 1.5) continue;
      const k = hypot(q.dx, q.dz),
        ux = q.dx / k,
        uz = q.dz / k,
        at = (x, z) => ({ x, z, y: groundAt(x, z, 9) }),
        from = at(q.ax - ux * 3.4, q.az - uz * 3.4),
        to = at(q.bx + uz * 1.5, q.bz - ux * 1.5); // beside its far end
      if (from.y > 0.5 || to.y > 0.5) continue;
      n++;
      const hop = (p, I) => {
        const d = hypot(q.ax - p.x, q.az - p.z);
        if (d < 2.6 && d > 2.2 && p.mode === "ground") I.jump = true;
        I.jumpHeld = d < 2.6;
      };
      // By hand that is a grind,
      const a = scene(id, from, to);
      let ground = false;
      for (let i = 0; i < 150; i++) {
        Object.assign(a.p.intent, newIntent(), { push: true });
        a.p.intent.aim = atan2(to.x - a.p.x, to.z - a.p.z);
        hop(a.p, a.p.intent);
        a.s.tick(DT);
        a.s.drain((e) => (ground ||= e.a === a.p && e.type === "grind"));
      }
      if (ground) byHand++;
      // and on the ride it is not.
      const b = scene(id, from, to),
        r = ride(b, 6, { hands: (i, I) => hop(b.p, I) });
      assert.equal(r.wild, "", id);
      assert.equal(r.why, "there", id);
      assert.ok(r.seen.includes("jump"), "the hop is the player's own");
    }
    // Halls are small: some have no rail with room before and behind it.
    assert.ok(
      LIMIT < 60 ? byHand || !n : n >= 2 && byHand >= 1,
      `${id}: ${byHand} of ${n} rails by hand`,
    );
  }
});

test("a wall that a jump carries it into is glanced off, unless the jump is held", () => {
  // Against the arena's east wall, as the wallride tests of sim.test.js do.
  useMap("district");
  const fly = (held, plain) => {
    const sc = scene(
        "district",
        { x: LIMIT - 4, y: 0, z: -20 },
        { x: 0, y: 0, z: 20 },
      ),
      { s, p } = sc;
    p.lock = null;
    p.yaw = PI / 2;
    p.vx = 18;
    let wall = false;
    for (let i = 0; i < 40; i++) {
      Object.assign(p.intent, newIntent(), { push: true }, held);
      if (!i) p.intent.jump = true;
      if (plain) Object.assign(p.intent, plain);
      s.tick(DT);
      wall ||= p.mode === "wall";
    }
    return wall;
  };
  assert.ok(fly({}), "by hand it rides the wall");
  assert.ok(!fly({}, { plain: true }), "the pilot's skater does not");
  assert.ok(fly({}, { plain: true, climb: true }), "but on a climb it does");
});

test("switched on in the middle of a grind, it steps off the rail and rides", () => {
  for (const { id } of MAPS) {
    useMap(id);
    let n = 0;
    for (const q of rails) {
      if (max(q.ay, q.by) > 1.5 || q.len < 8) continue;
      const k = hypot(q.dx, q.dz),
        ux = q.dx / k,
        uz = q.dz / k,
        at = (x, z) => ({ x, z, y: groundAt(x, z, 9) }),
        from = at(q.ax - ux * 3.4, q.az - uz * 3.4),
        // The foe stands off to one side of the rail's middle.
        to = at((q.ax + q.bx) / 2 + uz * 12, (q.az + q.bz) / 2 - ux * 12);
      if (from.y > 0.5 || to.y > 0.5 || max(abs(to.x), abs(to.z)) > LIMIT - 10)
        continue;
      n++;
      const sc = scene(id, from, to),
        { s, p } = sc;
      p.yaw = atan2(ux, uz);
      for (let i = 0; i < 150 && !(p.mode === "grind" && p.rs > 1.5); i++) {
        const I = Object.assign(p.intent, newIntent(), { push: true }),
          d = hypot(q.ax - p.x, q.az - p.z);
        I.aim = atan2(ux, uz);
        if (d < 2.6 && d > 2.2 && p.mode === "ground") I.jump = true;
        I.jumpHeld = d < 2.6;
        s.tick(DT);
      }
      assert.equal(p.mode, "grind", id + ": on the rail by hand");
      s.drain(() => {});
      let off = 0;
      const r = ride(sc, 8, {
        hands: (i) => p.mode === "grind" && (off = i + 1),
      });
      assert.equal(r.why, "there", id);
      assert.ok(off <= 2, `${id}: off the rail after ${off} ticks`);
      assert.ok(!r.seen.includes("Wallride") && !r.wild, id + ": " + r.seen);
    }
    assert.ok(n >= 1 || LIMIT < 60, id + ": a rail to try it on");
  }
});

test("bots do not use it, and one who takes over for a player rides no further", () => {
  useMap("district");
  const s = new Sim(rng(4));
  s.start(
    [0, 1, 2, 3].map((id) => ({ id })),
    false,
    true,
  );
  let seen = 0;
  for (let i = 0; i < 60 * 20 && !s.over; i++) {
    s.tick(DT);
    s.drain((e) => e.type === "auto" && seen++);
    for (const a of s.team) assert.ok(!a.auto && !a.intent.auto);
  }
  assert.equal(seen, 0);
  // A player who rode and then left: the bot in his place steers by itself.
  const [from, to] = straight("district"),
    sc = scene("district", from, to);
  ride(sc, 0.3);
  assert.ok(sc.p.auto);
  sc.p.bot = true;
  sc.s.practice = false;
  sc.s.tick(DT);
  assert.ok(!sc.p.auto);
});

test("the switch is one press on the line, and what it steers by is in the packet", () => {
  assert.ok(TAPS.includes("auto"));
  assert.equal(typeof newIntent().auto, "boolean");
  // All switches of an intent travel as the bits of one 32-bit float.
  const flags = Object.values(newIntent()).filter(
    (v) => typeof v === "boolean",
  );
  assert.ok(flags.length <= 24, flags.length + " switches");
  const I = { ...newIntent(), auto: true, lock: true, swap: true, slot: 2 },
    f = new Float32Array(5),
    J = newIntent();
  writeIntent(I, f);
  readIntent(J, f);
  assert.deepEqual(J, I);
  clearTaps(J);
  assert.ok(!J.auto && J.swap);
  assert.ok(PROTOCOL >= 6, "guests of an older version are turned away");
  // A copy of the match made from a packet rides on like the original.
  const [from, to] = straight("district"),
    a = scene("district", from, to),
    b = scene("district", to, from);
  ride(a, 0.4);
  unpack(b.s, pack(a.s));
  for (const k of ["auto", "autoLeft", "autoLag", "autoT", "autoUp"])
    assert.ok(abs(b.p[k] - a.p[k]) < 1e-4, k);
  assert.ok(b.p.auto && b.p.lock === b.e);
  for (let i = 0; i < 30; i++) {
    for (const q of [a, b]) {
      Object.assign(q.p.intent, newIntent(), { rest: true });
      q.s.tick(DT);
    }
  }
  assert.ok(hypot(a.p.x - b.p.x, a.p.z - b.p.z) < 0.01);
});

test("online, a guest's ride is the host's ride", () => {
  useMap("district");
  const [from, to] = straight("district");
  const hs = new Sim(rng(3)),
    seen = { host: [], guest: [] },
    begin = (sim, plan, you) => {
      sim.start(
        plan.team.map((t) => ({ id: t.id, build: t.build })),
        false,
      );
      sim.team.forEach((a, i) => (a.bot = plan.team[i].bot));
      sim.player = sim.team[you];
    },
    host = new Host(hs, Save.newSave(), "Host", {
      lobby() {},
      start: (plan) => begin(hs, plan, 0),
      event: (e) => e.type === "auto" && seen.host.push(e.data),
    }),
    wire = pair({ delay: 0.06, jitter: 0.03, loss: 0.08, random: rng(11) }),
    gs = new Sim(rng(50));
  host.add(wire.a);
  let tick = 0;
  const g = new Guest(
    gs,
    Save.newSave(),
    "Guest",
    {
      lobby() {},
      start: (plan, you) => begin(gs, plan, you),
      event: (e) => e.type === "auto" && seen.guest.push([e.data, tick]),
      closed: (why) => assert.fail(why),
    },
    wire.b,
    1,
  );
  const trail = [];
  let worst = 0,
    sum = 0,
    n = 0;
  const run = (ticks, hands = () => {}) => {
    for (let i = 0; i < ticks; i++, tick++) {
      wire.run(DT);
      if (host.playing)
        host.tick(DT, (I) => Object.assign(I, newIntent(), { idle: true }));
      g.tick(DT, (I) => {
        Object.assign(I, newIntent(), { rest: true });
        hands(i, I);
      });
      const me = gs.player,
        his = hs.team && hs.team[1];
      if (!me || !his || !his.auto) continue;
      // Where the host has the guest is where the guest was a moment ago.
      trail.push([me.x, me.z]);
      let best = 1e9;
      for (const [x, z] of trail.slice(-24))
        best = Math.min(best, hypot(his.x - x, his.z - z));
      worst = max(worst, best);
      sum += best;
      n++;
    }
  };
  run(40);
  host.set({ bots: false });
  run(40);
  assert.ok(host.start());
  run(60);
  // The two of them 20 m apart on a clear street; the guest hears of it.
  Object.assign(hs.team[0], from, { vx: 0, vz: 0 });
  Object.assign(hs.team[1], to, { vx: 0, vz: 0 });
  for (const a of hs.team) a.power = POWER.max;
  run(40);
  const at = tick;
  run(60 * 4, (i, I) => (I.auto = i === 0));
  // The guest sees it go on in the tick of the press, the host a moment later.
  assert.deepEqual(seen.guest[0], ["on", at]);
  assert.deepEqual(seen.host, ["on", "there"]);
  assert.equal(seen.guest.filter(([why]) => why === "on").length, 1);
  assert.ok(seen.guest.some(([why]) => why === "there"));
  for (const sim of [hs, gs]) {
    assert.ok(!sim.team[1].auto);
    assert.ok(gap(sim.team[0], sim.team[1]) < AUTO.reach + 1);
  }
  assert.ok(hypot(gs.player.x - hs.team[1].x, gs.player.z - hs.team[1].z) < 1);
  // Both copies steered it alike on the way.
  assert.ok(n > 40 && sum / n < 0.35, "average gap " + sum / n + " in " + n);
  assert.ok(worst < 2, "worst gap " + worst);
  assert.ok(g.pending.length < NET.ahead);
});

test("T switches it, and a way that was held when it went on does not take it back", () => {
  const i = new Input(),
    I = newIntent(),
    a = { yaw: 0, lock: {}, auto: false };
  i.down("KeyT");
  i.read(I, a, 0, 0);
  assert.ok(I.auto && I.aim === null);
  i.up("KeyT");
  i.read(I, a, 0, 0);
  assert.ok(!I.auto, "one press, once");
  // Skating ahead with W down, then T: W is at rest from that very tick.
  i.down("KeyW");
  i.read(I, a, 0, 0);
  assert.ok(I.aim !== null && I.push);
  i.down("KeyT");
  i.read(I, a, 0, 0);
  assert.ok(I.auto && I.aim === null && I.rest && !I.push);
  a.auto = true;
  i.up("KeyT");
  for (let k = 0; k < 30; k++) i.read(I, a, k * 0.1, 0); // the camera turns
  assert.ok(I.aim === null && !I.brake && !I.steer);
  // Another way pressed takes over.
  i.down("KeyA");
  i.read(I, a, 0, 0);
  assert.ok(I.aim !== null);
  i.up("KeyA");
  // And so does W, once it has been let go.
  i.read(I, a, 0, 0);
  assert.ok(I.aim === null);
  i.up("KeyW");
  i.read(I, a, 0, 0);
  i.down("KeyW");
  i.read(I, a, 0, 0);
  assert.ok(I.aim !== null && I.push);
  // When the ride is over, a way that is still down counts again.
  i.down("KeyT");
  a.auto = false;
  i.read(I, a, 0, 0);
  assert.ok(I.auto && I.aim === null);
  i.read(I, a, 0, 0); // nobody to lock on to: it did not go on
  assert.ok(I.aim !== null);
  // Classic steering: A that was down is at rest too, S brakes it.
  const c = new Input();
  c.modern = false;
  c.down("KeyA");
  c.down("KeyT");
  c.read(I, a, 0, 0);
  assert.ok(I.auto && !I.steer);
  a.auto = true;
  c.down("KeyS");
  c.read(I, a, 0, 0);
  assert.ok(I.brake && !I.steer);
  // The left stick: at rest until it moves or is let go.
  const s = new Input();
  a.auto = false;
  s.raw = { axes: [0, -1, 0, 0], buttons: [] };
  s.read(I, a, 0, 0);
  assert.ok(I.aim !== null);
  s.down("KeyT");
  s.read(I, a, 0, 0);
  assert.ok(I.auto && I.aim === null);
  a.auto = true;
  s.raw.axes = [0.2, -0.95, 0, 0];
  s.read(I, a, 0, 0);
  assert.ok(I.aim === null, "a thumb that wanders a little");
  s.raw.axes = [1, 0, 0, 0];
  s.read(I, a, 0, 0);
  assert.ok(I.aim !== null, "pushed another way");
  s.raw.axes = [0, -1, 0, 0];
  s.read(I, a, 0, 0);
  assert.ok(I.aim !== null, "and it stays with the player");
});

test("the right stick: a click locks on, held down it switches auto-skate", () => {
  const press = (a, ticks) => {
    const i = new Input(),
      I = newIntent(),
      log = [];
    i.raw = { axes: [0, 0, 0, 0], buttons: [] };
    i.pad[11] = true;
    i.tap.add("pad:lock");
    for (let k = 0; k < ticks + 3; k++) {
      if (k === ticks) i.pad[11] = false;
      i.read(I, a, 0, 0);
      if (I.lock) log.push("lock " + k);
      if (I.auto) log.push("auto " + k);
    }
    return log;
  };
  const hold = Math.round(AUTO.press * 60);
  // Nobody locked: it locks on at once, as it always did.
  assert.deepEqual(press({ lock: null }, 5), ["lock 0"]);
  assert.deepEqual(press({ lock: null }, 0), ["lock 0"]);
  // Held on, auto-skate follows, to the foe it has just taken.
  assert.deepEqual(press({ lock: null }, 40), ["lock 0", "auto " + (hold - 1)]);
  // Somebody locked: a click lets go when the stick comes up,
  assert.deepEqual(press({ lock: {} }, 5), ["lock 5"]);
  assert.deepEqual(press({ lock: {} }, 0), ["lock 0"]);
  // and a hold keeps him and rides to him.
  assert.deepEqual(press({ lock: {} }, 40), ["auto " + (hold - 1)]);
  assert.ok(AUTO.press >= 0.2 && AUTO.press <= 0.4);
});

test("the control has a name on keys and on a controller", () => {
  assert.deepEqual(KEYS.auto, ["T", "Hold R stick"]);
  assert.equal(ACTS.auto, "Auto-skate");
  assert.equal(keyName("auto", false), "T");
  assert.equal(keyName("auto", true), "Hold R stick");
  // T is nobody else's key.
  for (const k in KEYS) if (k !== "auto") assert.notEqual(KEYS[k][0], "T");
});

test("whole matches played with auto-skate break no rule", async () => {
  const { run } = await import("../tools/playtest.mjs");
  const { report, rows } = run({ styles: ["rider"], matches: 24 });
  assert.deepEqual(
    [...report.found].map(([k, f]) => [k, f.text[0]]),
    [],
  );
  assert.ok(report.seen.auto > 100, "it was used: " + report.seen.auto);
  assert.equal(rows[0].matches, 24);
  // A full pass does not play it: its count of matches stays what it was.
  assert.equal(run({ matches: 0 }).rows.length, 6);
});
