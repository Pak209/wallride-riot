// How the skaters move: what the animation promises, whatever a match does to
// them. The procedural skeleton plays the same motions as the rigs do, so all
// of it is checked on that; retarget.test.js looks at the rigs.
import { test } from "node:test";
import assert from "node:assert/strict";
import v8 from "node:v8";
import vm from "node:vm";
import * as T from "three";
import { ANIM, COMBAT, STORY } from "../src/core/config.js";
import { groundAt, collide, useMap, MAPS, boxes } from "../src/core/world.js";
import { MOVES } from "../src/combat/moves.js";
import { startMove } from "../src/combat/combat.js";
import { spring, fade } from "../src/animation/springs.js";
import {
  C,
  CHANNELS,
  ROUND,
  SIZE,
  clip,
  cycle,
  flipped,
  mirror,
  play,
  pose,
} from "../src/animation/clip.js";
import { clipOf } from "../src/animation/strikes.js";
import { knocked, flung, rolled } from "../src/animation/falls.js";
import { ending, tipOf } from "../src/animation/reactions.js";
import { stateOf, USE_TIME } from "../src/animation/poses.js";
import { held } from "../src/animation/hands.js";
import { FALLBACK } from "../src/animation/gltf.js";
import { Stage, Animator, WHO, skater, jointsOf, at, fight } from "./stage.js";

const { abs, min, max, hypot, sin, cos, PI } = Math,
  TURN = 2 * PI;
const near = (a, b, by, text) =>
  assert.ok(abs(a - b) <= by, `${text}: ${a} is not ${b}`);
const finite = (a, text) =>
  a.root.traverse((o) => {
    const { x, y, z, w } = o.quaternion;
    assert.ok(
      Number.isFinite(
        o.position.x + o.position.y + o.position.z + x + y + z + w,
      ),
      `${text}: ${o.name || o.type} is nowhere`,
    );
  });
// The value that a share of a list is below.
const most = (list, share = 0.5) =>
  Float64Array.from(list).sort()[Math.floor((list.length - 1) * share)];
const placesOf = (a) => {
  a.root.updateMatrixWorld(true);
  return Object.values(jointsOf(a)).map((o) => at(o));
};

// ------------------------------------------------------------- the maths
test("springs come to the same at any frame rate", () => {
  for (const z of [0.3, 0.7, 1]) {
    const ends = [30, 60, 144, 1].map((hz) => {
      const s = new Float64Array([1, -4]),
        n = hz === 1 ? 1 : hz / 2;
      for (let i = 0; i < n; i++) spring(s, 0, 3, 11, z, 0.5 / n);
      return s;
    });
    for (const s of ends) {
      near(s[0], ends[0][0], 1e-9, "place, damping " + z);
      near(s[1], ends[0][1], 1e-8, "speed, damping " + z);
    }
  }
});
test("what is left of a motion starts with its place and speed, and ends at rest", () => {
  const h = 1e-6;
  for (const [x, v, d] of [
    [0.4, 3, 0.1],
    [-1, 0, 0.3],
    [0, -9, 0.06],
  ]) {
    near(fade(x, v, d, 0), x, 1e-12, "place");
    near((fade(x, v, d, h) - x) / h, v, 1e-3, "speed");
    assert.equal(fade(x, v, d, d), 0);
    near(fade(x, v, d, d - h) / h, 0, 1e-3, "rest");
  }
});

// ------------------------------------------------------------- the format
test("a pose says what it means, and nothing else", () => {
  assert.throws(() => pose({ elbow: 20 }), /no elbow/);
  assert.throws(() => pose({ ra: 20 }), /list/);
  assert.throws(() => pose({ ra: [1, 2, 3, 4, 5] }), /Too many/);
  assert.throws(() => pose({ high: NaN }), /No number/);
  const o = new Float32Array(SIZE),
    p = pose({ r: [0.2, 0.3], l: [0, 0.1, 0.2], rh: [0.5, 0, 1.2] });
  p.ch.forEach((c, i) => (o[c] = p.x[i]));
  assert.deepEqual([o[C.rPlant], o[C.rLoad], o[C.rUp]], [1, 1, 0]);
  assert.deepEqual([o[C.lPlant], o[C.lLoad]], [0, 0], "a skate in the air");
  assert.equal(o[C.rhw], 1, "a hand that is given a place goes there");
});
test("a clip says what it means, too: a slip of the pen does not pass", () => {
  const m = { w: 0.1, a: 0.05, r: 0.2 },
    make = (more, key) =>
      clip(
        {
          hit: { by: "r" },
          keys: [
            { s: 0.05, r: [0.5, 0.1, 0.7], rPitch: 10 },
            { at: 1, r: [1.5, 0, 1.1], rPitch: -5, ...key },
            { at: 3, r: [0.1, 0.1] },
          ],
          ...more,
        },
        m,
      ),
    at = (c, t) => {
      const o = new Float32Array(SIZE);
      play(c, t, o);
      return [...o];
    };
  assert.throws(() => make({ whips: { leg: 2 } }), /no whips/);
  assert.throws(() => make({ whip: { knee: 2 } }), /no knee/);
  assert.throws(() => make({ hit: { by: "rf" } }), /rf/);
  assert.throws(() => make({ hit: { by: "r", hight: 1 } }), /no hight/);
  assert.throws(() => make({}, { at: undefined }), /neither/);
  assert.throws(() => make({}, { s: 0.05, at: undefined }), /Two keys/);
  assert.throws(() => make({}, { v: { foot: 1 } }), /no foot/);
  // "legs" is as good as "leg", wherever a part of the body is named.
  for (const [k, x] of [
    ["lead", 0.02],
    ["whip", 1.5],
    ["out", 2.2],
    ["share", 0.4],
  ])
    for (const t of [0.04, 0.09, 0.2, 0.3])
      assert.deepEqual(
        at(make({ [k]: { legs: x } }), t),
        at(make({ [k]: { rleg: x, lleg: x } }), t),
        k,
      );
});
test("a clip meets its contact exactly, at speed, and is the same in a mirror", () => {
  const m = { w: 0.1, a: 0.05, r: 0.2 },
    c = clip(
      {
        keys: [
          { at: 0.5, ra: [-20, 10, 120], chest: [0, -30, 0] },
          { at: 1, ra: [90, 0, 8], chest: [0, 40, 0] },
          { at: 3, ra: [10, 10, 60], chest: [0, 0, 0] },
        ],
        hit: { by: "rh" },
      },
      m,
    ),
    read = (t, k = c) => {
      const o = new Float32Array(SIZE);
      play(k, t, o);
      return o;
    };
  near(read(m.w)[C.rax], PI / 2, 1e-6, "arm at the contact");
  near(read(m.w)[C.cy], (40 * PI) / 180, 1e-6, "chest at the contact");
  const h = 1e-4,
    fast = (read(m.w)[C.rel] - read(m.w - h)[C.rel]) / h,
    usual = (read(m.w)[C.rel] - read(m.w * 0.5)[C.rel]) / (m.w * 0.5);
  // A clip that says nothing has what every blow of the game has, 1.1 (it was 2.4,
  // which no clip used and which went past the key).
  assert.ok(
    fast / usual > 1.05,
    "the elbow is at its fastest: " + fast / usual,
  );
  // And if it goes further the same way there is no corner in it.
  const on = clip(
      {
        keys: [
          { at: 0.5, ra: [-20, 10, 120] },
          { at: 1, ra: [70, 0, 20] },
          { at: 2, ra: [110, 0, 10] },
          { at: 3, ra: [10, 10, 60] },
        ],
        hit: { by: "rh" },
      },
      m,
    ),
    way = (t) => (read(t + h, on)[C.rax] - read(t, on)[C.rax]) / h;
  near(way(m.w) / way(m.w - h), 1, 0.05, "its speed after the contact");
  for (let t = 0; t <= c.dur; t += 0.01) {
    const a = read(t),
      b = read(t, flipped(c));
    mirror(b);
    for (let i = 0; i < SIZE; i++) near(b[i], a[i], 1e-6, CHANNELS[i]);
  }
});
test("both halves of a stride are the same, left for right", () => {
  const c = cycle({
      leg: [
        { at: 0, r: [0.1, 0.1] },
        { at: 0.4, r: [-0.2, 0.5] },
        { at: 0.7, r: [-0.1, 0.2, 0.2] },
      ],
      arm: [
        { at: 0.1, ra: [30, 10, 40] },
        { at: 0.6, ra: [-30, 10, 20] },
      ],
      body: [{ at: 0.2, hips: [10, 8, 4], side: 0.1 }],
    }),
    a = new Float32Array(SIZE),
    b = new Float32Array(SIZE);
  for (let t = 0; t < 0.5; t += 0.05) {
    a.fill(0);
    b.fill(0);
    play(c, t, a);
    play(c, t + 0.5, b);
    mirror(b);
    for (let i = 0; i < SIZE; i++)
      if (!ROUND[i]) near(b[i], a[i], 1e-5, CHANNELS[i] + " at " + t);
  }
});

// ------------------------------------------------------------- blows
test("every blow has a clip of its own, for everybody", () => {
  for (const id in MOVES)
    for (const a of WHO.keys()) {
      const c = clipOf(
          MOVES[id],
          { id: a, body: a, turn: 0, step: 0 },
          null,
          0,
        ),
        other = clipOf(
          MOVES.light2,
          { id: a, body: a, turn: 0, step: 0 },
          null,
          0,
        ),
        o = new Float32Array(SIZE);
      if (id !== "light2") assert.notEqual(c, other, id + " has no clip");
      near(c.w, MOVES[id].w, 1e-9, id + " is timed by its move");
      assert.ok(c.dur >= MOVES[id].w + MOVES[id].a, id + " is long enough");
      for (let t = 0; t <= c.dur; t += 0.004) {
        play(c, t, o);
        assert.ok(o.every(Number.isFinite), `${id} at ${t}`);
      }
    }
});
test("every blow lands in the first picture after its contact, at any frame rate", () => {
  for (const hz of [30, 60, 144])
    for (const id in MOVES) {
      const s = new Stage({ hz }),
        a = s.alone(0, 8),
        m = MOVES[id],
        an = s.anims[0];
      s.run(0.3 + (id.length % 3) / 144);
      if (id === "dive") ((a.mode = "air"), (a.y = a.py = 9));
      startMove(a, id, s.sim, a.intent);
      assert.equal(a.move, m, id);
      let was = 0,
        landed = false;
      const steps = [];
      for (let i = 0; i < hz * 2 && a.move === m && !landed; i++) {
        s.frame();
        if (a.move !== m) break;
        landed = a.mt >= m.w;
        if (landed)
          assert.ok(
            an.mt >= m.w - 1e-9 && an.mt < m.w + 1.5 / 60,
            `${id} at ${hz} Hz is at ${an.mt}, its contact is at ${m.w}`,
          );
        else assert.ok(an.mt < m.w, `${id} at ${hz} Hz is early: ${an.mt}`);
        assert.ok(an.mt >= was, id + " runs back");
        if (i) steps.push(an.mt - was);
        was = an.mt;
      }
      assert.ok(landed, id + " never lands");
      if (steps.length > 3)
        assert.ok(
          max(...steps) < 2.2 * most(steps) + 1e-3,
          `${id} at ${hz} Hz goes in jerks: ${steps.map((x) => x.toFixed(4))}`,
        );
    }
});
test("a blow touches whom it hits in the picture that is held, and goes no deeper", () => {
  // How far a fist is from the line through his hips and neck, and from the one
  // through his head.
  const from = (s, a, b) => {
    b.root.updateMatrixWorld(true);
    const [p, q] = [b.hips, b.head].map((o) => at(o)),
      top = b.head.localToWorld(new T.Vector3(0, 0.2, 0)),
      to = new T.Vector3(),
      far = (p, q) =>
        new T.Line3(p, q)
          .closestPointToPoint(to, true, new T.Vector3())
          .distanceTo(to);
    assert.ok(s.anims[a.id].lands(to), "it lands");
    return [far(p, q), far(q, top)];
  };
  for (const [k, id] of [
    [0, "light1"],
    [1, "light1"],
    [2, "light2"],
    [3, "light2"],
    [1, "shove"],
    [0, "heavy"],
    [3, "heavy"],
    [2, "side"],
    [0, "counter"],
  ])
    for (const hz of [60, 144]) {
      const s = new Stage({ hz }),
        a = s.alone(k),
        b = s.team[(k + 1) % 4],
        text = `${WHO[k]}'s ${id} at ${hz} Hz`;
      s.shown = [a, b];
      b.hp ||= a.hp;
      s.put(b, 0, -28.1);
      b.yaw = PI;
      s.run(0.3);
      startMove(a, id, s.sim, a.intent);
      let met = 0;
      s.met = () => met++;
      for (let i = 0; i < hz && !met; i++) s.frame();
      assert.ok(met, text + " hits nobody");
      const off = from(s, a, b).map((far) => far - ANIM.reach.skin);
      assert.ok(Math.min(...off.map(abs)) < 0.07, text + " is off by " + off);
      for (let t = 0; t < 0.12 && a.move; t += 1 / hz) {
        s.frame();
        const deep = ANIM.reach.skin - from(s, a, b)[0];
        assert.ok(deep < 0.09, `${text}: ${deep} m deep after ${t} s`);
      }
    }
});

test("a blow is drawn at the one it hits, not at the one it was meant for", () => {
  for (const hz of [60, 120]) {
    const s = new Stage({ hz }),
      [a, b, c] = s.team;
    s.alone(0);
    s.shown = [a, b, c];
    for (const o of [b, c]) o.hp ||= a.hp;
    s.run(0.3);
    s.put(a, 0, -30);
    s.put(b, -0.5, -28.4);
    s.put(c, 0.8, -28.1);
    startMove(a, "light1", s.sim, a.intent);
    a.tgt = b;
    s.frame();
    assert.ok(s.anims[0].prey === b, "it is meant for him");
    s.before = () => (b.inv = 0.2); // who is dodging when it comes
    let met = null;
    s.met = (e) => (met = e.b);
    for (let i = 0; i < hz && !met; i++) s.frame();
    assert.ok(met === c, "the game hits the other one");
    const to = new T.Vector3(),
      on = new T.Vector3();
    assert.ok(s.anims[0].prey === c, "and he is the one it is drawn at");
    assert.ok(s.anims[0].lands(to), "it lands");
    s.anims[c.id].touch(on.copy(to));
    assert.ok(to.distanceTo(on) < 0.12, `${to.distanceTo(on)} m beside him`);
  }
});

// ------------------------------------------------------------- the match
test("every state a skater can be in is drawn, and bones keep their length", () => {
  const s = new Stage(),
    seen = new Set(),
    states = [
      { move: MOVES.toss, mt: 0.02 },
      { hp: 0, ko: 0.6 },
      { victory: true },
      { down: 0.4, downMax: 0.42 },
      { down: 0.1, downMax: 0.42 },
      { stun: 0.3, stunMax: 0.4, hurtSide: 2 },
      { dodgeT: 0.2 },
      { catchT: 0.2, gear: "BOOMERANG" },
      { parry: 0.1 },
      { guard: true },
      { guard: true, vz: 9 },
      { mode: "wall", wnx: 1, wnz: 0, y: 3, vz: 12 },
      { mode: "wall", wnx: -1, wnz: 0, y: 3, vz: 12 },
      { mode: "grind", y: 1, vz: 12 },
      { mode: "air", y: 4, vy: 3, flip: 0.5 },
      { mode: "air", y: 4, vy: 3 },
      { mode: "air", y: 4, vy: -3 },
      { sliding: true, vz: 14 },
      { land: 0.2, vz: 6 },
      { vz: 0 },
      { vz: 5 },
      { vz: 14 },
      { vz: 24 },
      { vz: 14, turn: 1 },
      { vz: 14, turn: -1 },
      ...["MEDKIT", "ENERGY", "TURBO", "SHIELD", "RAGE"].map((useKind) => ({
        useKind,
        useT: 0.4,
      })),
      ...["BAT", "STICK", "KNUCKLES", "BOOMERANG", "SLINGSHOT"].map((gear) => ({
        gear,
        vz: 8,
      })),
      ...Object.values(MOVES).map((move) => ({ move, mt: move.w, vz: 6 })),
    ],
    calm = {
      hp: 100,
      ko: 0,
      victory: false,
      down: 0,
      stun: 0,
      dodgeT: 0,
      move: null,
      mt: 0,
      catchT: 0,
      parry: 0,
      guard: false,
      mode: "ground",
      flip: 0,
      sliding: false,
      land: 0,
      turn: 0,
      gear: "",
      useT: 0,
      y: 0,
      vy: 0,
      vz: 0,
    };
  for (const a of s.team) {
    const an = s.anims[a.id],
      long = new Map();
    a.root.traverse((o) => long.set(o, o.position.length()));
    for (const set of states) {
      Object.assign(a, calm, set);
      a.speed = abs(a.vz);
      seen.add(stateOf(a));
      for (let i = 0; i < 9; i++) {
        a.z += a.vz / 60;
        a.y += a.vy / 60;
        if (a.move) a.mt += 1 / 60;
        an.update([1 / 60, 1 / 144, 0, 1 / 30][i % 4], a.x, a.y, a.z, i / 60);
      }
      finite(a, WHO[a.id] + " " + stateOf(a));
      // The hips and what hangs on them may move, the rest only turns.
      const free = new Set([a.root, jointsOf(a).hips]);
      for (const { knee, foot, elbow, hand } of a.limbs)
        for (const o of [knee, foot, elbow, hand])
          near(o.position.length(), long.get(o), 1e-6, "a bone's length");
      for (const o of free) assert.ok(o.scale.x === 1 && o.scale.y === 1);
    }
  }
  const missing = Object.keys(FALLBACK).filter(
    (k) => !seen.has(k) && !["attack", "light3", "weaponSwing"].includes(k),
  );
  assert.deepEqual(missing, [], "states that nobody was in");
});
test("a whole turn goes on the way it goes, and ends facing the front", () => {
  const turning = Object.keys(MOVES).filter(
    (id) =>
      clipOf(MOVES[id], { id: 0, body: 0, turn: 0, step: 0 }, null, 0).spins,
  );
  assert.ok(turning.length > 5, "blows that turn: " + turning);
  for (const id of turning)
    for (const stop of [0, 0.5, 1, 1.5, 2]) {
      // Left to end, or broken off by a hit when it is this far on.
      const s = new Stage(),
        a = s.alone(0, 6),
        o = s.anims[0].drawn,
        m = MOVES[id];
      s.run(0.3);
      startMove(a, id, s.sim, a.intent);
      const from = o[C.turn];
      let last = from,
        cut = null,
        way = 0,
        back = 0;
      s.run(1.4, () => {
        const by = o[C.turn] - last;
        way ||= abs(by) > 0.05 && abs(o[C.turn] - from) > 1 ? Math.sign(by) : 0;
        if (by * way < 0) back -= by * way;
        last = o[C.turn];
        if (stop && a.move === m && a.mt >= stop * m.w) {
          cut = last;
          a.move = null;
          a.stun = a.stunMax = 0.3;
          a.hurtSide = 2.5;
        }
      });
      const text = `${id}, broken off at ${stop}`;
      near(last / TURN, Math.round(last / TURN), 0.01, text + ", in turns");
      if (cut == null) assert.ok(abs(last - from) > 6, text + " goes round");
      // A blow may turn back a body that has not come half the way round.
      // Half a turn, what its own speed carries it on, and as far as a body in the
      // air is turned by its limbs.
      else assert.ok(abs(last - cut) < PI + 2, text + " goes the short way");
      if (cut == null || abs(cut - from) > PI + 0.3)
        assert.ok(back < 0.3, `${text} unwinds by ${back}`);
    }
});
for (const wild of [false, true])
  test(
    wild
      ? "nothing pops, whatever interrupts what, at any frame rate"
      : "a fight is drawn without pops",
    (t) => {
      const by = { hips: [], limbs: [] };
      let worst = { by: 0 };
      fight({ frames: 60 * 60, hz: wild ? 0 : 60, wild }, (q) => {
        by[q.k === "hips" ? "hips" : "limbs"].push(q.by);
        if (q.by > worst.by)
          worst = { ...q, who: WHO[q.a.id], state: stateOf(q.a), s: 0, a: 0 };
      });
      t.diagnostic(
        `limbs against the hips, m/s: half under ${most(by.limbs).toFixed(1)}, 99 % ${most(by.limbs, 0.99).toFixed(0)}, 99.9 % ${most(by.limbs, 0.999).toFixed(0)}, most ${JSON.stringify(worst)}`,
      );
      // A fist in a blow does 25 to 50. A pop is a metre in one picture.
      assert.ok(most(by.limbs, 0.99) < (wild ? 27 : 23), "limbs, 99 %");
      // The wild one cuts blows and hits off wherever they are.
      assert.ok(most(by.limbs, 0.999) < (wild ? 52 : 38), "limbs, 99.9 %");
      const hips = most(by.hips, 0.99);
      assert.ok(hips < (wild ? 23 : 20), "hips, 99 %: " + hips);
      // The one that is most is a punch of .067 s at somebody who goes by at
      // 35 m/s: whether hips or fist make up for him is a matter of where the
      // arm was in the bend before. 61 for the hips, or 72 for the fist.
      // The most is a rush that is stopped by whom it hits, at 144 pictures.
      // Which fight one gets hangs on every rule of the game. Over eight of them
      // the worst was 64 to 114, and 64 to 158 for the wild one, with tricks or
      // without; the shares above are what stays the same.
      assert.ok(worst.by < (wild ? 165 : 115), JSON.stringify(worst));
    },
  );
test("a body takes a few pictures to get to another speed, and is there soon", () => {
  // A dash straight back at full speed: the game does that in one step.
  for (const hz of [30, 60, 144])
    for (const [from, to] of [
      [16, -30],
      [0, 28],
      [30, 0],
    ]) {
      const s = new Stage();
      s.hz = hz;
      const a = s.alone(1, 0),
        m = s.anims[1].motion;
      s.hold(a, from);
      s.run(0.6);
      let last = m.at.z,
        speed = null;
      const text = `from ${from} to ${to} at ${hz}`;
      s.step = () => {
        a.vz = to;
        a.px = a.x;
        a.pz = a.z;
        a.z += to / 60;
      };
      s.run(0.5, () => {
        const v = (m.at.z - last) * hz;
        if (speed != null)
          assert.ok(
            abs(v - speed) < (ANIM.reach.haste / hz) * 1.02 + 0.1,
            `${text}: ${speed.toFixed(1)}, ${v.toFixed(1)}`,
          );
        speed = v;
        last = m.at.z;
      });
      near(m.at.z, a.rz ?? a.z, 0.2, text);
    }
});
test("on the way to whom it hits a body gets faster evenly, and is there in time", () => {
  // The screen draws as often as it likes, and anywhere between two steps.
  for (const hz of [60, 90, 120, 144])
    for (const phase of [0, 0.4])
      for (const [k, id, away] of [
        [0, "light1", 3],
        [2, "light1", 4],
        [3, "light1", 4],
        [1, "heavy", 4],
      ]) {
        const s = new Stage({ hz }),
          a = s.alone(k, 8),
          b = s.team[k === 1 ? 2 : 1],
          text = `${WHO[k]}'s ${id} from ${away} m at ${hz} Hz and ${phase}`;
        s.shown = [a, b];
        s.acc = phase / 60;
        s.hero = s.anims[k].hero = a;
        b.hp ||= a.hp;
        s.run(0.3);
        const there = a.z + away;
        s.before = () => {
          s.put(b, 0, there);
          b.mx = b.mz = 0;
          b.yaw = PI;
        };
        s.before();
        a.vz = a.speed = 8;
        startMove(a, id, s.sim, a.intent);
        let met = 0,
          last = at(jointsOf(a).hips).z;
        const steps = [];
        s.met = () => met++;
        for (let i = 0; i < hz && !met; i++) {
          s.frame();
          const { z } = at(jointsOf(a).hips);
          steps.push(z - last);
          last = z;
        }
        assert.ok(met, text + " hits nobody");
        const to = new T.Vector3();
        assert.ok(s.anims[k].lands(to), text + " is aimed at nobody");
        b.root.updateMatrixWorld(true);
        const spine = new T.Line3(at(b.hips), at(b.head)),
          far = spine
            .closestPointToPoint(to, true, new T.Vector3())
            .distanceTo(to);
        assert.ok(far < ANIM.reach.skin + 0.2, `${text} is off by ${far}`);
        for (let i = 1; i < steps.length; i++)
          assert.ok(
            steps[i] < steps[i - 1] * 1.5 + 0.08,
            `${text}: ${steps.map((d) => Math.round(d * 100))} cm`,
          );
      }
});
test("planted skates stand on the ground and roll along their own path", () => {
  const high = [],
    aside = [],
    p = new T.Vector3(),
    was = [0, 1].map(() => new T.Vector3());
  for (const id of WHO.keys())
    for (const [v, turn] of [
      [7, 0],
      [14, 0],
      [24, 0],
      [12, 1.1],
      [16, -1.6],
    ]) {
      const s = new Stage(),
        a = s.alone(id, v),
        an = s.anims[id],
        m = an.motion;
      s.hold(a, v, turn);
      s.run(2.2, (t) => {
        a.root.updateMatrixWorld(true);
        an.body.legs.forEach((l, i) => {
          // Its wheels in the world: at the end of a push the heel is up and
          // those in front carry the skate.
          const { matrixWorld } = a.limbs[i].foot;
          const low = [-1, 0, 1].map((end) => {
            p.copy(an.body.sole[i]);
            p.z += end * an.body.wheel;
            p.applyMatrix4(matrixWorld);
            return p.y - groundAt(p.x, p.z, a.y + 0.3);
          });
          p.copy(an.body.sole[i]).applyMatrix4(matrixWorld);
          const go = p.clone().sub(was[i]);
          was[i].copy(p);
          if (t < 1 || l.plant < 0.98) return;
          high.push(abs(Math.min(...low)));
          // Which way it points, against which way it went.
          p.set(0, 0, 1).transformDirection(matrixWorld);
          const speed = hypot(go.x, go.z) * 60;
          if (speed < 1) return;
          let off = Math.atan2(p.x, p.z) - Math.atan2(go.x, go.z);
          off = abs(off - PI * Math.round(off / PI));
          aside.push(off);
        });
      });
      assert.ok(m.mode === "ground", WHO[id] + " stays on the ground");
    }
  assert.ok(high.length > 1500, "planted " + high.length);
  assert.ok(most(high, 0.95) < 0.012, "above it: " + most(high, 0.95));
  assert.ok(most(aside) < 0.05, "half are off by " + most(aside));
  assert.ok(most(aside, 0.95) < 0.3, "95 % are off by " + most(aside, 0.95));
});
test("the weight is over the skates, or as far in as a bend asks for", () => {
  for (const id of WHO.keys())
    for (const [v, turn] of [
      [0, 0],
      [12, 0],
      [9, 1.2],
      [13, 1.2],
      [13, -1.2],
      [16, 1.6],
    ]) {
      const s = new Stage(),
        a = s.alone(id, v),
        an = s.anims[id],
        b = an.body,
        m = an.motion,
        off = [],
        tilt = [],
        side = new T.Vector3();
      s.hold(a, v, turn);
      s.run(4, (t) => {
        if (t < 2) return;
        // To the left, seen from the skater's own place.
        side.copy(m.axis).applyQuaternion(m.root.clone().conjugate());
        off.push(
          b.com.x - b.support.x - (side.x / side.y) * (b.com.y - b.support.y),
        );
        tilt.push(Math.atan2(side.x, side.y));
      });
      const text = `${WHO[id]} at ${v} m/s, ${turn} rad/s`,
        mean = off.reduce((x, y) => x + y, 0) / off.length;
      near(mean, 0, 0.03, text + ": weight off the skates");
      // Along gravity and the push of the bend together, and in hard bends
      // short of what skates can hold.
      const { g, side: hold } = ANIM.lean,
        push = v * turn,
        want = Math.atan(push / (g + abs(push) / Math.tan(hold)));
      near(most(tilt) / (want || 1), want && 1, 0.09, text + ": lean");
    }
});
test("a deeper fall is caught deeper, and never all the way down", () => {
  for (const id of WHO.keys()) {
    const deep = [1, 3, 8].map((h) => {
      const s = new Stage(),
        a = s.alone(id, 9),
        m = s.anims[id].motion;
      let sink = 0;
      s.run(0.3);
      a.mode = "air";
      a.y = a.py = a.y + h;
      s.run(2.2, () => (sink = max(sink, m.s[0])));
      return sink;
    });
    assert.ok(deep[0] > 0.03 && deep[1] > deep[0] && deep[2] > deep[1], deep);
    assert.ok(deep[2] <= ANIM.legs.most + 1e-6, deep);
  }
});
// Falls from `h` metres up, or is thrown up with `vy`, and calls `each` for every
// picture until some time after it is down. `lead`: which leg is ahead, 1 left.
const fly = (id, { h = 0, vy = 0, flip = 0, gear = "", lead = 1 }, each) => {
  const s = new Stage(),
    a = s.alone(id, 9),
    m = s.anims[id].motion;
  a.gear = gear;
  s.run(0.3);
  Object.assign(a, { mode: "air", vy, flip, flow: 0 });
  a.y = a.py = a.y + h;
  s.run(2.6, () => {
    if (m.mode === "air") m.lead = lead;
    a.root.updateMatrixWorld(true);
    each(jointsOf(a), m, a, s.anims[id]);
  });
};
test("from high up a hand goes to the ground, if there is nothing in it", () => {
  // How low the hands come, and how much they are meant to. (These figures fold
  // lower than the rigs do. How deep those go is for the lab to say.)
  const landing = (id, lead, gear) => {
    const hands = [9, 9],
      told = [0, 0];
    fly(id, { h: 8, gear, lead }, (J, m, a, an) => {
      if (m.mode !== "ground" || m.landT > 0.5) return;
      [J.rightHand, J.leftHand].forEach((o, i) => {
        hands[i] = Math.min(hands[i], at(o).y - a.ry);
        told[i] = max(told[i], an.goal[i ? C.lhw : C.rhw]);
      });
    });
    return { hands, told };
  };
  for (const id of WHO.keys())
    for (const lead of [1, -1]) {
      const { hands, told } = landing(id, lead),
        // The one beside the leg that trails.
        i = lead > 0 ? 0 : 1;
      assert.ok(hands[i] < 0.2, `${WHO[id]}: hands at ${hands}`);
      assert.ok(told[i] > 0.9 && told[1 - i] < 0.05, `${WHO[id]}: ${told}`);
      // What is in it would be in the ground first.
      const full = landing(id, lead, ["BOOMERANG", "SLINGSHOT"][i]);
      assert.ok(full.told[i] < 0.01, `${WHO[id]}, full hand: ${full.told}`);
    }
});
test("whoever goes over in the air is round when he comes down, or stays upright", () => {
  const up = new T.Vector3(),
    q = new T.Quaternion();
  for (const id of WHO.keys())
    for (const [vy, over] of [
      [13, true],
      [3, false],
    ]) {
      let least = 1,
        down = null;
      fly(id, { vy, flip: 0.6 }, (J, m) => {
        const y = up
          .set(0, 1, 0)
          .applyQuaternion(J.hips.getWorldQuaternion(q)).y;
        if (m.mode === "air") least = Math.min(least, y);
        else down ??= y;
      });
      const text = `${WHO[id]}, thrown up with ${vy} m/s`;
      if (over)
        assert.ok(least < -0.6, `${text} is never upside down: ${least}`);
      else assert.ok(least > 0.4, `${text} has no time for that: ${least}`);
      assert.ok(down > 0.7, `${text} comes down at ${down}`);
    }
});
test("a blow on a rail goes along it, and the skates stay on it", () => {
  for (const id of WHO.keys()) {
    const s = new Stage(),
      a = s.alone(id, 12);
    Object.assign(a, { mode: "grind", y: 2, py: 2, railId: 0 });
    s.step = () => {
      a.py = a.y;
      a.pz = a.z;
      a.z += 12 / 60;
      if (a.move && (a.mt += 1 / 60) > 0.31) a.move = null;
    };
    s.run(0.8);
    startMove(a, "light1", s.sim, a.intent);
    let ahead = 0;
    s.run(0.3, () => {
      a.root.updateMatrixWorld(true);
      const J = jointsOf(a);
      for (const k of ["rightFoot", "leftFoot"])
        near(at(J[k]).x, a.rx, 0.25, `${WHO[id]}, ${k} across the rail`);
      for (const k of ["rightHand", "leftHand"])
        ahead = max(ahead, at(J[k]).z - a.rz);
    });
    assert.ok(ahead > 0.65, `${WHO[id]} strikes ${ahead} m ahead`);
  }
});
// ------------------------------------------------------------- weapons
// Hand and far end of what is carried, as the hand holds it.
const shaftOf = (a, an, long) => {
  a.root.updateMatrixWorld(true);
  const { hand } = a.limbs[0],
    lean = an.hilt[0].lean[0],
    from = at(hand);
  return [
    from,
    new T.Vector3(0, -Math.sin(lean) * long, Math.cos(lean) * long)
      .applyQuaternion(hand.getWorldQuaternion(new T.Quaternion()))
      .add(from),
  ];
};
const FAR = { BAT: 1.18, STICK: 1.51 };
// How far a wave of one round is behind another, as a share of that round.
const behind = (y, x, round) => {
  const at = (list) => {
    const mid = list.reduce((a, b) => a + b, 0) / list.length;
    let c = 0,
      s = 0;
    list.forEach((v, i) => {
      c += (v - mid) * Math.cos(TURN * round[i]);
      s += (v - mid) * Math.sin(TURN * round[i]);
    });
    return Math.atan2(s, c) / TURN;
  };
  const by = at(y) - at(x);
  return by - Math.round(by);
};
test("the arm that carries a weapon skates along, and the end of it comes late", () => {
  for (const id of WHO.keys())
    for (const gear of ["BAT", "STICK"]) {
      const s = new Stage(),
        a = s.alone(id, 16),
        an = s.anims[id],
        bend = [],
        way = [],
        chest = [],
        round = [];
      a.gear = gear;
      s.hold(a, 16);
      s.run(3);
      const from = an.motion.round;
      let last = null,
        gone = 0;
      for (let was = from; gone < 2;) {
        s.frame();
        const now = an.motion.round;
        gone += (now - was + 1) % 1;
        was = now;
        const [hand, end] = shaftOf(a, an, FAR[gear]),
          { arm, elbow } = a.limbs[0],
          e = at(elbow),
          v = end.sub(hand);
        bend.push((at(arm).sub(e).angleTo(hand.sub(e)) * 180) / PI);
        let az = Math.atan2(v.x, v.z);
        if (last != null)
          az = last + Math.atan2(Math.sin(az - last), Math.cos(az - last));
        way.push((last = az));
        chest.push(an.drawn[C.cy]);
        round.push(now);
      }
      const text = `${WHO[id]} with a ${gear}`,
        works = max(...bend) - Math.min(...bend),
        late = (behind(way, chest, round) / an.motion.pace) * 1000;
      assert.ok(works > 10, `${text}: the elbow works ${works.toFixed(1)} deg`);
      assert.ok(late > 40 && late < 170, `${text}: ${late.toFixed(0)} ms late`);
    }
});
test("a weapon is put away behind the back, and is there at once for a blow", () => {
  const slot = (kind, uses = 9) => ({ kind, tier: 1, uses, max: 9 });
  for (const id of WHO.keys()) {
    const s = new Stage(),
      a = s.alone(id, 14),
      tool = () => a.root.userData.tool,
      // Where his right hand is, seen from the shoulder: up, and ahead.
      hand = () => {
        a.root.updateMatrixWorld(true);
        const v = at(a.limbs[0].hand).sub(at(a.limbs[0].arm));
        return v.applyQuaternion(
          a.chest.getWorldQuaternion(new T.Quaternion()).invert(),
        );
      };
    a.bag = [slot("BAT"), slot("STICK"), null, null, null];
    a.gear = "BAT";
    s.hold(a, 14);
    s.run(1);
    assert.equal(held(a), "BAT");
    a.gear = "STICK";
    let gone = 0,
      back = 9;
    s.run(0.6, (t) => {
      if (held(a) === "STICK") return;
      gone = t;
      if (held(a) === "BAT" && tool().size < 0.6)
        back = Math.min(back, hand().z);
    });
    assert.ok(gone > 0.08 && gone < 0.2, `${WHO[id]}: it takes ${gone} s`);
    assert.ok(back < 0.05, `${WHO[id]}: the hand is ${back} ahead of him`);
    assert.equal(held(a), "STICK");
    assert.equal(tool().on, false);
    // A blow that comes meanwhile finds it in his hand, as large as it is.
    a.gear = "BAT";
    s.run(0.05);
    assert.equal(held(a), "STICK");
    startMove(a, "bat", s.sim, a.intent);
    s.frame();
    assert.equal(held(a), "BAT");
    assert.equal(tool().on, false);
    // And one that uses it up is struck with it to the end of its way.
    a.bag[0].uses = 0;
    a.gear = "STICK";
    s.run(0.2);
    assert.equal(held(a), "BAT", "it stays while a hit holds the picture");
    s.run(0.2, () => (a.mt += 1 / 60));
    assert.equal(held(a), "");
    a.move = null;
    s.run(0.5);
    assert.equal(held(a), "STICK");
  }
});
test("a hit holds the picture still, and a skater put somewhere is there at once", () => {
  const s = new Stage(),
    a = s.alone(1, 12),
    an = s.anims[1];
  s.run(0.8);
  startMove(a, "light2", s.sim, a.intent);
  s.run(0.05);
  for (let i = 0, was = placesOf(a); i < 5; i++) {
    an.update(0, a.rx, a.ry, a.rz, s.time, 1);
    const now = placesOf(a);
    now.forEach((p, k) => near(p.distanceTo(was[k]), 0, 1e-3, "still"));
    was = now;
  }
  // What was going on before leaves no trace.
  a.move = null;
  s.put(a, 5, 5);
  s.draw(1);
  const put = placesOf(a);
  s.anims[1] = new Animator(a);
  s.draw(1);
  placesOf(a).forEach((p, i) => near(p.distanceTo(put[i]), 0, 0.02, "put"));
});
test("no joint turns while a hit holds the picture, whatever is in the air", () => {
  for (const id of WHO.keys())
    for (const move in MOVES) {
      const s = new Stage(),
        a = s.alone(id, 12),
        joints = [];
      s.run(0.6);
      a.root.traverse((o) => joints.push(o));
      for (const next of [move, "light2"]) {
        startMove(a, next, s.sim, a.intent);
        for (let k = 0; k < 6; k++) {
          s.run(0.04);
          s.draw(0);
          const was = joints.map((o) => o.quaternion.clone());
          s.draw(0);
          joints.forEach((o, i) =>
            near(o.quaternion.angleTo(was[i]), 0, 0.03, `${WHO[id]}, ${next}`),
          );
        }
      }
    }
});
test("it looks the same at 30, 60 and 120 pictures a second", () => {
  const films = [30, 60, 120].map((hz) => {
    const s = new Stage({ hz, seed: 5 }),
      a = s.alone(2, 10),
      shots = [];
    let step = 0;
    s.before = () => {
      step++;
      a.yaw += step > 60 && step < 110 ? 0.03 : 0;
      if (step === 20 || step === 140)
        startMove(a, step > 99 ? "heavy" : "light1", s.sim, a.intent);
      if (step === 32) startMove(a, "light2", s.sim, a.intent);
      if (step === 180) ((a.vy = 8), (a.mode = "air"));
    };
    for (let i = 0; i < hz * 5; i++) {
      s.frame();
      // Pictures that show the same moment, just after a step. Not of the first
      // quarter of a second: who is put there at full speed still stands in a
      // picture that comes before the first step, and starts off from that.
      if (step > 15 && (hz === 120 ? i % 4 === 3 : (i + 1) % (hz / 30) === 0))
        shots.push(placesOf(a).map((p) => p.sub(a.root.position)));
    }
    return shots;
  });
  for (const other of [0, 2]) {
    const by = films[1].flatMap((shot, i) =>
      shot.map((p, k) => p.distanceTo(films[other][i][k])),
    );
    assert.ok(most(by) < 0.02, `half are off by ${most(by)}`);
    // At 30 a second a landing may be seen a sixtieth later, and hands that come
    // down with 9 m/s are 15 cm further by then.
    assert.ok(most(by, 0.95) < 0.15, `95 % are off by ${most(by, 0.95)}`);
  }
});
test("drawing leaves next to nothing for the garbage collector", () => {
  v8.setFlagsFromString("--expose-gc");
  const gc = vm.runInNewContext("gc"),
    s = new Stage(),
    a = s.alone(0, 12),
    an = s.anims[0],
    heap = () => process.memoryUsage().heapUsed;
  const draw = (n) => {
    for (let i = 0; i < n; i++) {
      a.rz = a.z += 0.2;
      a.px = a.x;
      a.pz = a.z;
      an.update(1 / 60, a.x, a.y, a.z, i / 60, 1);
    }
  };
  draw(3000);
  const by = [];
  for (let k = 0; k < 9; k++) {
    gc();
    const was = heap();
    draw(100);
    by.push((heap() - was) / 100);
  }
  // Numbers that V8 boxes between functions; there are no objects of ours.
  assert.ok(most(by) < 7000, `${most(by).toFixed(0)} bytes a picture`);
});
test("the figure in the menu stands there", () => {
  for (const id of WHO.keys()) {
    // The menu starts a round that never goes on, and sets no more than this.
    const a = new Stage().alone(id),
      an = new Animator(a);
    Object.assign(a, { x: 3, y: 2, z: 2, yaw: 1, speed: 0, vx: 0, vz: 0 });
    for (let i = 0; i < 90; i++) an.update(1 / 60, a.x, a.y, a.z, i / 60);
    finite(a, WHO[id]);
    a.root.updateMatrixWorld(true);
    const J = jointsOf(a);
    near(at(J.hips).y, 3, 0.2, WHO[id] + " stands");
    for (const foot of [J.rightFoot, J.leftFoot])
      near(at(foot).distanceTo(new T.Vector3(3, 2.1, 2)), 0, 0.45, "feet");
  }
});

// ------------------------------------------------------------- what is done to them
// Two of them face to face, `a` strikes and `b` is ready for it. `ready` is
// called before each step, `each` for every picture from the clash on, with the
// seconds since.
function clashOf(i, j, id, { hz = 60, ready, each }) {
  const s = new Stage({ hz }),
    a = s.alone(i),
    b = s.team[j];
  s.shown = [a, b];
  b.hp ||= a.hp;
  s.put(b, 0, -28.1);
  b.yaw = PI;
  s.before = () => ready(b, a);
  s.run(0.4);
  startMove(a, id, s.sim, a.intent);
  let met = null;
  s.told = (e) => {
    if (e.type === "block" || e.type === "perfect" || e.type === "parry")
      met ??= e.type;
  };
  const text = `${WHO[i]}'s ${id} against ${WHO[j]} at ${hz} Hz`;
  for (let k = 0; k < hz && !met; k++) (each(s, a, b, -1), s.frame());
  assert.ok(met, text + " meets nobody");
  for (let t = 0; t < 0.75; t += 1 / hz) (each(s, a, b, t), s.frame());
  return text;
}
// How far ahead of where `a` stands a place is, as he faces: that of his neck,
// and that of whatever he strikes `b` with.
const FROM = new T.Vector3();
const ahead = (a) =>
  (FROM.x - a.rx) * sin(a.yaw) + (FROM.z - a.rz) * cos(a.yaw);
const neckOf = ({ anims }, a) => {
  const { motion, body } = anims[a.id];
  FROM.copy(body.neck).applyQuaternion(body.qc).add(body.chest).add(body.p);
  FROM.applyQuaternion(motion.root).add(motion.at);
  return ahead(a);
};
const fistOf = ({ anims }, a, b) => {
  tipOf(anims[a.id], anims[b.id], FROM);
  return ahead(a);
};
test("a guard gives way under every blow and comes back, and the blow stops at it", () => {
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++)
      for (const [id, least, hz] of [
        ["light1", 0.1, 60],
        ["heavy", 0.25, 60],
        ["heavy", 0.25, 120],
      ]) {
        if (i === j) continue;
        let was,
          fist,
          back = 0,
          end = 0,
          on = 0;
        const text = clashOf(i, j, id, {
          hz,
          ready: (b) => (b.intent.brake = true),
          each(s, a, b, t) {
            const at = neckOf(s, b);
            if (t < 0) return void (was = at);
            const hand = fistOf(s, a, b);
            end = was - at;
            back = max(back, end);
            // From the second picture on, for the first is that of the contact.
            if (t < 1.5 / hz) fist = hand;
            else if (t < 0.2) on = max(on, hand - fist);
          },
        });
        assert.ok(back > least, `${text}: the chest gives ${back} m`);
        assert.ok(end < 0.22, `${text}: still ${end} m back`);
        assert.ok(on < 0.12, `${text}: the fist goes ${on} m on`);
      }
});
test("the forearm that beats a blow aside is on it in the picture of the clash", () => {
  const p = new T.Vector3(),
    q = new T.Vector3();
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++)
      for (const [id, most] of [
        ["light1", 0.33],
        ["heavy", 0.2],
      ]) {
        if (i === j) continue;
        let off = 9;
        const text = clashOf(i, j, id, {
          ready: (b, a) => {
            if (a.move && a.mt > a.move.w - 0.06) b.parry = 0.1;
          },
          each(s, a, b, t) {
            if (t < 0 || t > 1.5 / 60) return;
            const an = s.anims[j],
              l = an.body.arms[1];
            // The line from the elbow to the wrist.
            p.copy(l.e).applyQuaternion(an.motion.root).add(an.motion.at);
            q.copy(l.w).applyQuaternion(an.motion.root).add(an.motion.at);
            const arm = new T.Line3(p, q);
            fistOf(s, a, b);
            off = min(
              off,
              arm
                .closestPointToPoint(FROM, true, new T.Vector3())
                .distanceTo(FROM),
            );
          },
        });
        assert.ok(off < most, `${text}: ${off} m beside it`);
      }
});
test("whoever is knocked out leaves faster than he comes who did it", () => {
  const a = { vx: 1, vz: 2, vy: 0, koDir: 0, splat: 0, x: 0, z: 0 },
    by = { x: 0.3, z: -1.2, vx: 0, vz: 17 },
    d = hypot(0.3, 1.2);
  knocked(a, by);
  const to = (vx, vz) => (vx * -0.3 + vz * 1.2) / d;
  assert.ok(to(a.kvx, a.kvz) > to(by.vx, by.vz) + 3, "he goes through him");
  // From afar it was something thrown, and nobody comes after it.
  const b = { ...a, vx: 1, vz: 2, mode: "ground" };
  knocked(b, { ...by, z: -12 });
  assert.ok(hypot(b.kvx, b.kvz) < 9, "sent off by nobody");
  // Online a guest sees himself ahead of the game, past the body already. It
  // goes where the blow has sent it, not back at him.
  const c = { ...b, vx: 0, vz: 12 };
  knocked(c, { x: 0.2, z: 1.5, vx: 0, vz: 17 });
  assert.ok(c.kvz > 8, `it goes back against the blow: ${c.kvz}`);
});
test("a body thrown at a wall stays before it and comes to lie", () => {
  assert.ok(
    ANIM.fall.lies < STORY.waveGap,
    "the next wave may need his skater",
  );
  let thrown = 0,
    flat = 0;
  for (const m of MAPS) {
    useMap(m.id);
    for (const w of boxes) {
      if (w.base > 0.5 || w.top < 4 || w.hx < 2 || w.hz < 2) continue;
      for (const [nx, nz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const x = w.x + nx * (w.hx + 3),
          z = w.z + nz * (w.hz + 3),
          a = { x, z, rx: x, rz: z, ry: groundAt(x, z, 1), splat: 0 },
          y = a.ry;
        a.y = y;
        // Only where there is room before it.
        if (y > 0.5 || collide({ x, y, z }).touch) continue;
        knocked(Object.assign(a, { vx: -nx * 16, vz: -nz * 16, vy: 0 }), null);
        thrown++;
        for (let t = 0; t < 2; t += 1 / 60) {
          flung(a, 1 / 60);
          const { rx, rz } = a;
          assert.ok(
            abs(rx - w.x) > w.hx - 0.01 ||
              abs(rz - w.z) > w.hz - 0.01 ||
              a.ry > w.top - 0.01,
            `${m.id}, box ${w.id}: in the wall after ${t} s`,
          );
        }
        if (a.stunMax === COMBAT.splatStun) flat++;
        assert.ok(
          a.mode === "ground" && hypot(a.kvx, a.kvz) < 0.1,
          `${m.id}, box ${w.id}: still on its way at ${a.kvx}, ${a.kvz}`,
        );
      }
    }
  }
  useMap(MAPS[0].id);
  assert.ok(thrown > 40 && flat > thrown / 2, `${flat} of ${thrown}`);
});
test("when a match is over the last blow is swung to its end and he rolls out", () => {
  const s = new Stage(),
    a = s.alone(2, 14);
  s.run(0.2);
  startMove(a, "light1", s.sim, a.intent);
  let still = 9;
  for (let t = 0; t < 3; t += 1 / 60) {
    rolled(a, 1 / 60);
    if (a.speed < 0.01) still = min(still, t);
  }
  assert.ok(!a.move, "he strikes for ever");
  assert.ok(still > 0.4 && still < 2, `he stands after ${still} s`);
});
test("a power-up that is used is put away again", () => {
  const s = new Stage(),
    a = s.alone(0),
    hand = () => at(a.limbs[1].hand).y - a.ry;
  s.run(0.5);
  const low = hand();
  Object.assign(a, { useT: USE_TIME, useKind: "SHIELD", useTier: 1 });
  let high = 0;
  s.run(USE_TIME + 0.1, () => (high = max(high, hand())));
  assert.ok(high > low + 0.15, `it is not held up: ${low} m, ${high} m`);
  assert.ok(a.useT <= 0, `${a.useT} s are left`);
});
test("whoever has won turns round and shows it, whoever has lost hangs over his knees", () => {
  const lens = new T.Vector3(1.5, 1.6, -10);
  for (let i = 0; i < 4; i++) {
    const s = new Stage(),
      a = s.alone(i),
      an = s.anims[i],
      up = (o) => at(o).y - a.ry,
      end = (ends, seconds, each) => {
        for (let t = 0; t < seconds; t += 1 / 60) {
          ending(an, ends, lens);
          s.frame();
          a.root.updateMatrixWorld(true);
          if (each) each(t);
        }
      };
    s.put(a, 0, -6);
    end(0, 1);
    const tall = up(a.head);
    // Both hands are on the knees, but for the one that Vale lets hang.
    end(2, 1.4);
    const far = a.limbs.map((l) => at(l.hand).distanceTo(at(l.knee)));
    const bent = up(a.head);
    assert.ok(bent < tall - 0.2, `${WHO[i]} bends from ${tall} to ${bent} m`);
    assert.ok(
      (i === 3 ? min : max)(...far) < 0.24,
      `${WHO[i]}: hands ${far} m off his knees`,
    );
    // He looks where he came from, and one arm at least goes up.
    end(0, 1);
    a.victory = true;
    let high = 0;
    end(1, 1.2, (t) => {
      if (t > 0.6) high = max(high, ...a.limbs.map((l) => up(l.hand)));
    });
    const nose = new T.Vector3(0, 0, 1).transformDirection(a.head.matrixWorld);
    assert.ok(nose.z < -0.6, `${WHO[i]} looks away: ${nose.z}`);
    assert.ok(high > tall - 0.15, `${WHO[i]}'s hands are at ${high} m`);
  }
});

test("whoever gets up after a blow from the side does not cross his legs", () => {
  // How near two stretches come to each other.
  const near = (a, b, c, d) => {
      let far = 9;
      for (let i = 0; i <= 8; i++)
        for (let j = 0; j <= 8; j++)
          far = min(
            far,
            a
              .clone()
              .lerp(b, i / 8)
              .distanceTo(c.clone().lerp(d, j / 8)),
          );
      return far;
    },
    // A leg without the part of it that is next to the other one anyway.
    leg = (l) => {
      const knee = at(l.knee);
      return [at(l.leg).lerp(knee, 0.35), knee, at(l.foot)];
    };
  for (let i = 0; i < 4; i++)
    for (const [side, yaw] of [
      ["right", PI / 2],
      ["left", -PI / 2],
    ]) {
      const s = new Stage(),
        a = s.alone(i),
        by = s.team[(i + 1) % 4];
      by.hp ||= a.hp;
      s.shown = [a, by];
      s.put(a, 0, -6);
      a.yaw = yaw;
      s.put(by, 0, -4);
      by.yaw = PI;
      s.run(0.5);
      startMove(by, "heavy", s.sim, by.intent);
      let hit = 9,
        worst = 9;
      s.told = (e) => e.type === "hit" && (hit = min(hit, s.time));
      s.run(1.2, () => {
        const t = s.time - hit;
        if (t < 0.3 || t > 0.9) return;
        a.root.updateMatrixWorld(true);
        const [h, k, n] = leg(a.limbs[0]),
          [H, K, N] = leg(a.limbs[1]);
        worst = min(
          worst,
          near(h, k, H, K),
          near(k, n, K, N),
          near(h, k, K, N),
          near(k, n, H, K),
        );
      });
      assert.ok(
        worst > 0.12 && worst < 9,
        `${WHO[i]}, struck from the ${side}: ${worst} m between the legs`,
      );
    }
});
test("a place that is no number is forgotten with its picture", () => {
  const s = new Stage(),
    a = s.alone(1, 8),
    an = s.anims[1];
  s.run(0.3);
  for (const k of ["x", "yaw"]) {
    const was = a[k];
    a[k] = NaN;
    an.update(1 / 60, a.x, a.y, a.z, s.time, 1);
    a[k] = was;
    s.run(0.2);
    const P = at(jointsOf(a).head);
    assert.ok(P.distanceTo(a.root.position) < 2.2, k + ": he is gone");
  }
});
