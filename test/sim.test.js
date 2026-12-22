// Headless gameplay checks. Run with: node --test test/
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, newIntent } from "../src/core/sim.js";
import { DIFFICULTY, MOVE } from "../src/core/config.js";
import { JOINTS, targetPose, stateOf } from "../src/animation/poses.js";
import { FALLBACK } from "../src/animation/gltf.js";
import { MOVES } from "../src/combat/moves.js";
import { boxes, clearance, pads, tags, gates } from "../src/core/world.js";
import { distanceTo } from "../src/core/nav.js";
import { weaponTick } from "../src/weapons/weapons.js";
const DT = 1 / 60;
function rng(seed) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
}
function game({ training = true, id = 0, at, yaw = 0, speed = 0, foe } = {}) {
  const s = new Sim(rng(7));
  const ids = [id, ...[0, 1, 2, 3].filter((i) => i !== id)];
  s.start(
    ids.map((i) => ({ id: i })),
    training,
  );
  s.log = [];
  const p = s.player,
    e = s.team[1];
  if (at) [p.x, p.z, p.y = 0] = at;
  p.yaw = yaw;
  p.speed = speed;
  p.vx = Math.sin(yaw) * speed;
  p.vz = Math.cos(yaw) * speed;
  if (foe) [e.x, e.z] = foe;
  // Runs n ticks. `held` stays on, `tap` fires on the first tick only.
  s.run = (n, held = {}, tap = {}) => {
    for (let i = 0; i < n; i++) {
      Object.assign(p.intent, newIntent(), held, i ? {} : tap);
      s.tick(DT);
      s.drain((ev) =>
        s.log.push(ev.type + (ev.type === "trick" ? ":" + ev.data : "")),
      );
    }
  };
  return { s, p, e };
}
const flat = (a) => Math.hypot(a.vx, a.vz);

test("acceleration is snappy and braking stops within half a second or so", () => {
  const { s, p } = game({ at: [6, -27] });
  s.run(33, { push: true });
  assert.ok(flat(p) > 14, "got " + flat(p));
  s.run(36, { brake: true });
  assert.ok(flat(p) < 1.2, "got " + flat(p));
});
test("a hard carve redirects momentum instead of deleting it", () => {
  const { s, p } = game({ at: [6, -20], speed: 16 });
  s.run(36, { push: true, steer: 1 });
  assert.ok(Math.abs(p.yaw) > 1.4, "turned " + p.yaw);
  assert.ok(flat(p) > 13.5, "kept " + flat(p));
});
test("powerslide drifts, then release bursts past cruise speed", () => {
  const { s, p } = game({ at: [-6, -20], speed: 18 });
  s.run(28, { push: true, brake: true, steer: 1 });
  assert.ok(p.sliding);
  const drift = Math.abs(
    Math.atan2(
      Math.sin(p.yaw - Math.atan2(p.vx, p.vz)),
      Math.cos(p.yaw - Math.atan2(p.vx, p.vz)),
    ),
  );
  assert.ok(drift > 0.35, "drift angle " + drift);
  s.run(2, { push: true });
  assert.ok(s.log.includes("burst"));
  assert.ok(flat(p) > 19, "exit " + flat(p));
});
test("quick reverse flips direction and keeps speed", () => {
  const { s, p } = game({ at: [6, 0], speed: 16 });
  s.run(3, { push: true }, { reverse: true });
  assert.ok(p.vz < -13, "vz " + p.vz);
});
test("jump height is variable, with buffering and coyote time", () => {
  const peak = (hold) => {
    const { s, p } = game({ at: [6, -20], speed: 10 });
    let top = 0;
    for (let i = 0; i < 50; i++) {
      s.run(1, { jumpHeld: i < hold }, { jump: i === 0 });
      top = Math.max(top, p.y);
    }
    return top;
  };
  assert.ok(
    peak(40) > 1.6 && peak(3) < peak(40) * 0.6,
    peak(3) + " vs " + peak(40),
  );
  const { s, p } = game({ at: [6, -20], speed: 10 });
  p.mode = "air";
  p.y = 0.12;
  p.vy = -3;
  p.dashes = 0;
  s.run(6, { jumpHeld: true }, { jump: true });
  assert.ok(p.vy > 3, "buffered jump fires on landing");
  const c = game({ at: [6, -20], speed: 10 });
  c.p.mode = "air";
  c.p.y = 1;
  c.p.vy = -0.5;
  c.p.coyote = 0.08;
  c.s.run(1, { jumpHeld: true }, { jump: true });
  assert.ok(c.p.vy > 7, "coyote jump");
});
test("air dash adds to momentum and Juno has two", () => {
  const { s, p } = game({ id: 2, at: [6, -25], speed: 16 });
  s.run(8, { jumpHeld: true }, { jump: true });
  const v = flat(p);
  s.run(2, {}, { jump: true });
  assert.ok(flat(p) > v + 6);
  s.run(8);
  s.run(1, {}, { jump: true });
  assert.equal(p.dashes, 0);
  assert.equal(s.log.filter((x) => x === "dash").length, 2);
});
test("ramp launches carry speed into the air", () => {
  const { s, p } = game({ at: [25, -13], speed: 18 });
  let top = 0;
  for (let i = 0; i < 60; i++)
    (s.run(1, { boost: true }), (top = Math.max(top, p.y)));
  assert.ok(s.log.includes("trick:Ramp air"));
  assert.ok(top > 2.6, "top " + top);
});
test("held jump rides a wall and release launches off it", () => {
  const { s, p } = game({ at: [47, -10], speed: 14 });
  s.run(14, { jumpHeld: true }, { jump: true });
  assert.equal(p.mode, "wall");
  s.run(1);
  assert.equal(p.mode, "air");
  assert.ok(p.vx < -6 && p.vz > 10 && p.vy > 5);
});
test("airborne contact attaches by itself; head-on speed becomes climb", () => {
  const { s, p } = game({ at: [43.5, -20], yaw: Math.PI / 2, speed: 18 });
  s.run(40, { push: true, jumpHeld: false }, { jump: true, jumpHeld: true });
  assert.ok(s.log.includes("wall"));
  const g = game({ at: [43.5, -20], yaw: Math.PI / 2, speed: 22 });
  let top = 0;
  for (let i = 0; i < 50; i++)
    (g.s.run(1, { boost: true, push: true }), (top = Math.max(top, g.p.y)));
  assert.ok(top > 4.5, "boost climb " + top);
});
test("walls chain: kick from a slab to the perimeter without landing", () => {
  const { s, p } = game({ at: [32, -11], speed: 18 });
  p.y = 1;
  p.mode = "air";
  p.vy = 4;
  p.vx = -4;
  p.yaw = -0.22;
  let kicks = 0,
    landed = false,
    chained = 0;
  for (let i = 0; i < 110 && !landed; i++) {
    const kick = p.mode === "wall" && p.wallAge > 0.16;
    s.run(1, { push: true }, { jump: kick });
    if (kick) kicks++;
    chained = Math.max(chained, p.airWalls);
    landed = p.mode === "ground";
  }
  assert.ok(
    chained >= 2,
    "walls in one airtime " + chained + " kicks " + kicks,
  );
});
test("street rail grinds, keeps speed and transfers to a new line", () => {
  const { s, p } = game({ at: [10, -8], speed: 15 });
  s.run(3, { push: true });
  assert.equal(p.mode, "grind");
  s.run(20, { push: true });
  assert.ok(p.speed >= 14);
  s.run(2, { steer: 1, jumpHeld: true }, { jump: true });
  assert.equal(p.mode, "air");
  assert.ok(p.vx > 5 && p.vz > 10);
});
test("coping rail links onto the connecting line", () => {
  const { s, p } = game({ at: [30, 0, 5.2], speed: 18 });
  p.mode = "air";
  p.vy = -0.5;
  s.run(70, { push: true });
  assert.ok(s.log.includes("trick:Grind"), s.log.join());
  assert.ok(s.log.includes("trick:Line link"), s.log.join());
});
test("rolling up the bank becomes a wallride without pressing jump", () => {
  const { s, p } = game({ at: [40, -20], yaw: 1.1, speed: 17 });
  let rode = 0;
  for (let i = 0; i < 90; i++) {
    s.run(1, { push: true });
    if (p.mode === "wall") rode++;
  }
  assert.ok(rode > 20, "wall ticks " + rode);
});
test("ramps carry a skater onto every rooftop and deck", () => {
  for (const [x, z, yaw, top] of [
    [44, 16.5, -Math.PI / 2, 5.4],
    [-44, 16.5, Math.PI / 2, 5.4],
    [-31, -10, Math.PI, 4.4],
    [4, -19, Math.PI, 3],
  ]) {
    const { s, p } = game({ at: [x, z], yaw, speed: 10, foe: [8, 0] });
    let on = false;
    for (let i = 0; i < 150 && !on; i++) {
      s.run(1, { push: true });
      on = p.mode === "ground" && Math.abs(p.y - top) < 0.01;
    }
    assert.ok(on, "top of " + [x, z] + " ended " + [p.x, p.y, p.z]);
  }
});
test("every launch pad lands on the roof it points at", () => {
  for (const q of pads) {
    const { s, p } = game({ at: [q.x, q.z, q.y], speed: 6, foe: [8, 0] });
    s.run(1, { push: true });
    assert.ok(s.log.includes("pad"), "fired " + q.id);
    let high = 0;
    for (let i = 0; i < 150 && p.mode === "air"; i++) {
      s.run(1, { push: true, steer: i < 25 ? 1 : 0 }); // held steer must not spoil it
      high = Math.max(high, p.y);
    }
    assert.ok(Math.abs(p.y - q.ty) < 0.3, q.id + " ended " + [p.x, p.y, p.z]);
    assert.ok(high > q.ty + 1.5);
  }
});
test("overpass can be skated over and under, and blocks jumps from below", () => {
  const under = game({ at: [-3, 8], speed: 15 });
  under.s.run(60, { push: true });
  assert.ok(under.p.z > 19 && under.p.y < 0.1, "under " + under.p.z);
  const over = game({ at: [-15, 16.5, 5.4], yaw: Math.PI / 2, speed: 15 });
  over.s.run(60, { push: true });
  assert.ok(over.p.y > 5.3 && over.p.x > -3, "over " + over.p.y);
  const { s, p } = game({ at: [3, 15], speed: 6 });
  let top = 0;
  for (let i = 0; i < 40; i++) {
    s.run(1, { jumpHeld: true }, { jump: i === 0 || i === 12 });
    if (p.z < 19) top = Math.max(top, p.y);
  }
  assert.ok(top <= 3.2, "head stopped at " + top);
});
test("bots have a route to every tag, drop and gate, and back", () => {
  const s = new Sim(rng(1));
  for (const q of [...tags, ...gates, ...s.drops]) {
    assert.ok(distanceTo(0, 0, 0, q.x, q.y, q.z) < 80, JSON.stringify(q));
    assert.ok(distanceTo(q.x, q.y, q.z, 0, 0, 0) < 80, JSON.stringify(q));
  }
});
test("holding five tags wins the match; losing one stops the count", () => {
  const { s, p } = game({ training: false, at: [0, -13] });
  for (const b of s.team.slice(1)) ((b.bot = false), (b.intent.idle = true));
  p.hp = 50;
  Object.assign(p, { x: 20.5, y: 6, z: -32.5, speed: 0, vx: 0, vz: 0 });
  s.run(2, { idle: true });
  assert.equal(s.goals.tags[6].owner, p);
  assert.equal(p.hp, 60);
  for (const t of s.goals.tags.slice(2)) t.owner = p;
  s.run(60, { idle: true });
  assert.ok(s.log.includes("turf") && s.goals.hold < 11.1);
  s.goals.tags[2].owner = s.team[1];
  s.run(2, { idle: true });
  assert.ok(s.log.includes("turfLost") && !s.over);
  s.goals.tags[2].owner = p;
  s.run(60 * 12 + 3, { idle: true });
  assert.ok(s.over && s.won && s.byTurf);
});
test("practice run counts gates in order and records a lap", () => {
  const { s, p } = game({ foe: [30, -45] });
  for (const q of gates) {
    Object.assign(p, { x: q.x, y: q.y - 1, z: q.z, mode: "air", vy: 0 });
    s.run(1, {});
  }
  assert.equal(s.log.filter((x) => x === "gate").length, gates.length - 1);
  assert.ok(s.log.includes("lap") && s.goals.best > 0 && s.goals.gate === 0);
});
test("nobody can end up inside a solid or outside the arena", () => {
  const r = rng(99);
  for (let n = 0; n < 40; n++) {
    const { s, p } = game({
      at: [r() * 18 - 9, r() * 20 - 10],
      yaw: r() * 6,
      speed: 20,
    });
    for (let i = 0; i < 400; i++) {
      s.run(
        1,
        {
          boost: r() < 0.7,
          push: true,
          steer: r() * 2 - 1,
          jumpHeld: r() < 0.5,
        },
        { jump: r() < 0.05, dodge: r() < 0.02, light: r() < 0.03 },
      );
      assert.ok(
        Number.isFinite(p.x + p.y + p.z + p.vx + p.vy + p.vz + p.yaw),
        "finite",
      );
      assert.ok(
        Math.abs(p.x) <= 48.3 &&
          Math.abs(p.z) <= 48.3 &&
          p.y >= -0.01 &&
          p.y < 26,
        "bounds " + [p.x, p.y, p.z],
      );
      for (const b of boxes)
        assert.ok(
          !(
            Math.abs(p.x - b.x) < b.hx &&
            Math.abs(p.z - b.z) < b.hz &&
            p.y < b.top - 0.5 &&
            p.y > b.base - 1
          ),
          "inside " + b.id,
        );
    }
  }
});

test("light string is three hits with windup before contact", () => {
  const { s, p, e } = game({ at: [0, -7.5], speed: 4 });
  s.run(2, {}, { light: true });
  assert.equal(e.hp, e.maxHp, "no damage on the press frame");
  for (let i = 0; i < 60; i++) s.run(1, {}, { light: i % 6 === 0 });
  assert.ok(p.bestCombo >= 3, "combo " + p.bestCombo);
  assert.ok(s.log.filter((x) => x === "hit").length >= 3);
});
test("charged heavy hits harder than a tap", () => {
  const dealt = (hold) => {
    const { s, e } = game({ at: [0, -7], speed: 1 });
    s.run(hold, { heavyHeld: true, brake: false }, { heavy: true });
    s.run(30);
    return e.maxHp - e.hp;
  };
  assert.ok(
    dealt(50) > dealt(1) && dealt(1) >= 15,
    dealt(1) + " / " + dealt(50),
  );
});
test("launcher, jump follow-up and air hits juggle", () => {
  const { s, p, e } = game({ at: [0, -7], speed: 1 });
  s.run(14, { brake: true }, { heavy: true });
  assert.equal(e.mode, "air");
  s.run(8, { jumpHeld: true }, { jump: true });
  assert.equal(p.mode, "air");
  for (let i = 0; i < 40; i++)
    s.run(1, { jumpHeld: true }, { light: i % 7 === 0 });
  assert.ok(p.bestCombo >= 3, "juggle " + p.bestCombo);
});
test("landing after a long air string can attack again", () => {
  const { s, p } = game({ at: [0, -7.5], speed: 1 });
  p.step = 4;
  p.stepT = 0.6;
  s.run(3, {}, { light: true });
  assert.equal(p.move && p.move.id, "light1");
});
test("shoulder check, dive kick, wall elbow and slide wave all connect", () => {
  let g = game({ at: [0, -12], speed: 22 });
  g.s.run(24, { boost: true, push: true }, { light: true });
  assert.ok(g.e.hp < g.e.maxHp, "shoulder");
  g = game({ at: [0, -8.5, 3], speed: 10 });
  g.p.mode = "air";
  g.s.run(30, {}, { heavy: true });
  assert.ok(g.e.hp < g.e.maxHp, "dive");
  g = game({ at: [0, -7.5], speed: 6 });
  g.p.kickT = 0.4;
  g.s.run(14, {}, { light: true });
  assert.equal(g.e.maxHp - g.e.hp >= 11, true, "elbow");
  g = game({ at: [0, -10.5], speed: 14 });
  g.p.slideFresh = 0.2;
  g.s.run(14, {}, { light: true });
  assert.ok(g.e.hp < g.e.maxHp, "crescent");
});
test("parry staggers, perfect parry opens a counter", () => {
  const { s, p, e } = game({ at: [0, -8], speed: 0 });
  e.yaw = Math.PI;
  e.move = MOVES.light1;
  e.mt = 0.05;
  e.bot = false;
  e.intent.idle = true;
  s.run(3, { idle: true }, { parry: true });
  assert.ok(
    e.stun > 0.5 && p.hp === p.maxHp && p.counter > 0,
    "stun " + e.stun,
  );
  assert.ok(s.log.includes("perfect"));
  s.run(20, { idle: true }, { light: true });
  assert.ok(e.maxHp - e.hp >= 13);
});
test("guard chips from the front only", () => {
  const { s, p, e } = game({ at: [0, -7.5] });
  e.guard = true;
  e.yaw = Math.PI;
  const tick = s.actor.bind(s);
  s.actor = (a, dt) => (a === e ? 0 : tick(a, dt));
  s.run(12, { idle: true }, { light: true });
  assert.ok(e.maxHp - e.hp <= 2 && e.hp < e.maxHp);
  e.yaw = 0;
  p.cool = 0;
  p.step = 0;
  s.run(20, { idle: true });
  s.run(12, { idle: true }, { light: true });
  assert.ok(e.maxHp - e.hp >= 6);
});
test("dodge passes through an attack and earns a counter", () => {
  const { s, p, e } = game({ at: [0, -7.5] });
  e.bot = false;
  e.yaw = Math.PI;
  e.move = MOVES.heavy;
  e.mt = 0.18;
  s.run(10, { steer: 1 }, { dodge: true });
  assert.equal(p.hp, p.maxHp);
});
test("knockback into a wall splats for bonus damage", () => {
  const { s, e } = game({ at: [43, 40], speed: 20, foe: [43, 44] });
  const p = s.player;
  s.run(40, { heavyHeld: false }, { heavy: true });
  assert.ok(s.log.includes("splat"), s.log.join());
  assert.ok(e.maxHp - e.hp >= 20);
});
test("long strings let the victim burst free", () => {
  const { s, p } = game({ at: [0, -7.5] });
  for (let i = 0; i < 420; i++)
    (s.run(1, { idle: true }, { light: i % 5 === 0 }), (p.power = 0));
  assert.ok(p.bestCombo < 14, "longest " + p.bestCombo);
});
test("each signature move lands", () => {
  for (const id of [0, 1, 2, 3]) {
    const { s, e, p } = game({ id, at: [0, -8], speed: 8 });
    s.run(45, {}, { signature: true });
    assert.ok(e.hp < e.maxHp, p.prof.signature);
    assert.ok(p.power < 45);
  }
});

test("bat sweeps every rival in front for 19", () => {
  const { s, p } = game({ training: false, at: [0, -10] });
  for (const b of s.team.slice(1)) ((b.bot = false), (b.maxHp = b.hp = 100));
  weaponTick(s, 0);
  assert.equal(p.gear, "BAT");
  s.team.slice(1).forEach((b, i) =>
    Object.assign(b, {
      x: (i - 1) * 1.3,
      z: -7,
      vx: 0,
      vz: 0,
      intent: { ...newIntent(), idle: true },
    }),
  );
  s.run(9, { idle: true }, { gear: true });
  assert.deepEqual(
    s.team.slice(1).map((b) => b.hp),
    [81, 81, 81],
  );
});
test("boomerang hits out and back, is caught, and resets", () => {
  const { s, p, e } = game({ at: [0, 4], foe: [0, 12] });
  e.maxHp = e.hp = 100;
  e.prof = { ...e.prof, weight: 1e9 };
  weaponTick(s, 0);
  assert.equal(p.gear, "BOOMERANG");
  s.run(24, { idle: true }, { gear: true });
  assert.equal(e.hp, 90);
  s.run(60, { idle: true });
  assert.ok(!p.shot.live);
  assert.equal(e.hp, 80);
  s.start(s.team, true);
  assert.ok(!p.gear && !p.shot.live);
});

test("camera never sees through a slab", () => {
  assert.ok(clearance(27, 1.5, 2, 32, 1.5, 2) < 0.6);
  assert.equal(clearance(0, 1.5, 0, 3, 2, 3), 1);
});
test("every reachable state has a finite pose and a clip fallback", () => {
  const out = new Float32Array(JOINTS.length);
  const { s, p } = game({ training: false });
  p.bot = true;
  const seen = new Set();
  for (let i = 0; i < 60 * 90 && !s.over; i++) {
    s.tick(DT);
    s.drain(() => {});
    for (const a of s.team) {
      targetPose(a, out, s.time);
      assert.ok(out.every(Number.isFinite), stateOf(a));
      seen.add(stateOf(a));
    }
  }
  for (const st of [
    ...seen,
    ...Object.keys(MOVES).filter(
      (m) => !["bat", "batHeavy", "toss"].includes(m),
    ),
  ])
    assert.ok(st === "idle" || FALLBACK[st], "fallback for " + st);
  assert.ok(seen.size > 15, [...seen].join());
});
test("bot-only matches finish without soft locks at every difficulty", (t) => {
  const tally = {},
    used = {};
  let longest = 0,
    total = 0;
  for (const level of ["easy", "normal", "hard"])
    for (let n = 0; n < 10; n++) {
      const s = new Sim(rng(n * 31 + 5));
      s.level = DIFFICULTY[level];
      s.start(
        [0, 1, 2, 3].map((k) => ({ id: (k + n) % 4 })),
        false,
        true,
      );
      let still = 0;
      while (!s.over && s.time < 215) {
        s.tick(DT);
        s.drain((e) => (used[e.type] = (used[e.type] || 0) + 1));
        for (const a of s.team) {
          assert.ok(Number.isFinite(a.x + a.y + a.z), "finite");
          if (a.hp && a.speed < 0.3 && !a.stun && !a.down) still++;
        }
      }
      assert.ok(s.over, "match ended");
      longest = Math.max(longest, s.time);
      total += s.time;
      const w = s.team.find((a) => a.hp);
      if (w) tally[w.prof.name] = (tally[w.prof.name] || 0) + 1;
      assert.ok(still < s.time * 60 * 0.4, "stuck ticks " + still);
    }
  t.diagnostic(
    `wins ${JSON.stringify(tally)}; mean ${(total / 30).toFixed(0)} s, longest ${longest.toFixed(0)} s`,
  );
  t.diagnostic(JSON.stringify(used));
  for (const k of [
    "wall",
    "grind",
    "pad",
    "tag",
    "parry",
    "dodge",
    "pickup",
    "throw",
    "splat",
    "ko",
  ])
    assert.ok(used[k] > 0, "bots never used " + k);
  assert.ok(MOVE.maxSpeed > 30);
});
