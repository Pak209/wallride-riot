// The measures of the motion lab, tried on bodies made of sticks: one that
// moves well must pass them all, and a fault planted in it must be found.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  measure,
  measureChain,
  measureFast,
  strip,
  spinAt,
  gapOf,
} from "../tools/motion-lab/measure.js";
import { massOf } from "../tools/motion-lab/body.js";

const { PI, hypot, sin, cos, floor, round, abs, min, max } = Math,
  NAMES = [
    ...["hips", "spine0", "spine1", "head"],
    ...["R.", "L."].flatMap((k) =>
      ["arm", "elbow", "hand", "leg", "knee", "foot"].map((n) => k + n),
    ),
  ],
  FLESH = {
    ...{ wide: 0.17, deep: 0.11, head: 0.1 },
    ...{ upperArm: 0.045, foreArm: 0.04, thigh: 0.07, shin: 0.05 },
  },
  V = (x, y, z) => new T.Vector3(x, y, z),
  // Degrees: yaw to the left, pitch forward, roll to the right.
  Q = (yaw = 0, pitch = 0, roll = 0) =>
    new T.Quaternion().setFromEuler(
      new T.Euler(
        (pitch * PI) / 180,
        (yaw * PI) / 180,
        (roll * PI) / 180,
        "YXZ",
      ),
    ),
  put = (o, q, v) => v.applyQuaternion(q).add(o);

// A body from a few angles and places. x is the skater's left, z ahead.
const STAND = {
  ...{ x: 0, y: 0, z: 0, yaw: 0, lean: 0 },
  hips: { f: 0, l: 0, down: 0.05, yaw: 0, pitch: 0 },
  chest: { yaw: 0, pitch: 0 },
  arms: [0, 1].map(() => ({ raise: 0, turn: 0, flex: 5 })),
  feet: [
    { f: 0, l: -0.13, u: 0, toe: 0 },
    { f: 0, l: 0.13, u: 0, toe: 0 },
  ],
};
function body(p) {
  const at = {},
    turn = {},
    root = V(p.x, p.y, p.z),
    face = Q(p.yaw),
    up = Q(p.yaw).multiply(Q(0, 0, p.lean)),
    wheels = [],
    front = [[], []];
  turn.hips = up.clone().multiply(Q(p.hips.yaw, p.hips.pitch));
  at.hips = put(root, up, V(p.hips.l, 0.99 - p.hips.down, p.hips.f));
  turn.spine1 = up.clone().multiply(Q(p.chest.yaw, p.chest.pitch));
  turn.spine0 = turn.hips.clone().slerp(turn.spine1, 0.5);
  at.spine0 = put(at.hips, turn.spine0, V(0, 0.12, 0));
  at.spine1 = put(at.hips, turn.spine1, V(0, 0.42, 0));
  turn.head = Q(p.yaw);
  at.head = put(at.spine1, turn.spine1, V(0, 0.16, 0));
  [-1, 1].forEach((s, i) => {
    const k = s < 0 ? "R." : "L.",
      a = p.arms[i],
      f = p.feet[i];
    turn[k + "arm"] = turn.spine1.clone().multiply(Q(a.turn, -a.raise, s * 6));
    at[k + "arm"] = put(at.spine1, turn.spine1, V(s * 0.18, 0.05, 0));
    at[k + "elbow"] = put(at[k + "arm"], turn[k + "arm"], V(0, -0.3, 0));
    turn[k + "elbow"] = turn[k + "arm"].clone().multiply(Q(0, -a.flex));
    turn[k + "hand"] = turn[k + "elbow"];
    at[k + "hand"] = put(at[k + "elbow"], turn[k + "elbow"], V(0, -0.27, 0));
    front[i][0] = V(0, 0, 0.05)
      .applyQuaternion(turn[k + "arm"])
      .toArray();
    // The leg reaches for its skate, the knee ahead.
    const hip = put(at.hips, turn.hips, V(s * 0.1, 0, 0)),
      foot = put(root, face, V(f.l, f.u + 0.12, f.f)),
      line = foot.clone().sub(hip),
      d = min(0.869, line.length()),
      along = (0.45 ** 2 - 0.42 ** 2 + d * d) / (2 * d),
      ahead = V(0, 0, 1).applyQuaternion(Q(p.yaw + f.toe));
    line.normalize();
    ahead.addScaledVector(line, -ahead.dot(line)).normalize();
    const knee = hip
        .clone()
        .addScaledVector(line, along)
        .addScaledVector(ahead, Math.sqrt(max(0, 0.45 ** 2 - along ** 2))),
      bone = (from, to) => {
        const y = from.clone().sub(to).normalize(),
          z = ahead.clone().addScaledVector(y, -ahead.dot(y)).normalize();
        return new T.Quaternion().setFromRotationMatrix(
          new T.Matrix4().makeBasis(y.clone().cross(z), y, z),
        );
      };
    at[k + "leg"] = hip;
    at[k + "knee"] = knee;
    at[k + "foot"] = foot;
    turn[k + "leg"] = bone(hip, knee);
    turn[k + "knee"] = bone(knee, foot);
    // Skates tip over with the legs; the wheels stay where they touch.
    turn[k + "foot"] = Q(p.yaw + f.toe, 0, p.lean);
    front[i][1] = V(0, 0, 0.05)
      .applyQuaternion(turn[k + "leg"])
      .toArray();
    const w = [-0.13, -0.045, 0.045, 0.13].flatMap((z) =>
      put(foot, Q(p.yaw + f.toe), V(0, -0.12, z)).toArray(),
    );
    wheels.push({ w, h: [1, 4, 7, 10].map((n) => w[n]) });
  });
  return {
    P: NAMES.flatMap((n) => at[n].toArray()),
    R: NAMES.flatMap((n) => turn[n].toArray()),
    ...{ x: p.x, y: p.y, z: p.z, sx: p.x, sz: p.z, was: [p.x, p.y, p.z] },
    ...{ yaw: (p.yaw * PI) / 180, wheels, front, scale: [1, 1, 1], tool: null },
    ...{ mode: "ground", hp: 100, down: 0, stun: 0, speed: 0, move: "", mt: 0 },
  };
}
const rest = body(STAND);
// Films `pose(t)`, seconds from the mark, as the lab writes films down.
function film(pose, { hz = 60, from = -0.5, to = 0.9, foe, events = [] } = {}) {
  const frames = [];
  for (let i = 0; i <= round((to - from) * hz); i++) {
    const t = from + i / hz,
      team = [{ id: 0, ...pose(t) }];
    if (foe) team.push({ id: 1, ...foe });
    frames.push({ t, tick: i, still: false, alpha: 1, team });
  }
  return {
    ...{ name: "sticks", who: 0, foe: 1, subject: 0, hz, rate: hz, frames },
    events: events.map(([type, t, more]) => ({
      ...{ type, a: 0, frame: round((t - from) * hz), ...more },
    })),
    bones: [NAMES, foe ? NAMES : null],
    bodies: [0, 1].map(() => ({ flesh: FLESH, rest, tall: 2 })),
  };
}
// An even step from 0 to 1, fastest at `mid`.
const step = (t, mid, long) => {
  const u = min(1, max(0, (t - mid) / long + 0.5));
  return u * u * u * (10 - 15 * u + 6 * u * u);
};

// A right straight as the books have it: hips, chest, shoulder, elbow, each a
// little after the other, contact at 0 while the fist is still fast.
const PUNCH = { w: 0.25, a: 0.09, r: 0.32 };
function punch(t, { late = 0, together = false, wrong = false } = {}) {
  t -= late;
  const go = (guard, load, hit, mid, long) =>
      guard +
      (load - guard) * step(t, -0.17, 0.15) +
      (hit - load) * step(t, together ? -0.012 : mid, long) +
      (guard - hit) * step(t, 0.27, 0.4),
    way = wrong ? -1 : 1,
    breath = sin(t * 8),
    chest = go(-20, -60 * way, 52 * way, -0.028, 0.12);
  return {
    ...STAND,
    hips: {
      f: go(0, -0.06, 0.2, -0.055, 0.13),
      l: 0,
      down: go(0.14, 0.18, 0.2, -0.055, 0.13) + 0.006 * breath,
      yaw: go(-15, -40 * way, 42 * way, -0.05, 0.12),
      pitch: 5,
    },
    chest: { yaw: chest, pitch: go(8, 6, 20, -0.028, 0.12) + 1.5 * breath },
    arms: [
      {
        raise: go(50, -40, 104, -0.01, 0.09) + breath,
        turn: go(10, 0, wrong ? 60 : -32, -0.02, 0.11),
        flex: go(105, 110, 14, -0.007, 0.07),
      },
      {
        raise: go(62, 74, 45, -0.034, 0.12) - breath,
        turn: go(-6, -10, 10, -0.034, 0.12),
        flex: go(98, 60, 112, -0.034, 0.12),
      },
    ],
    feet: [
      { f: -0.2, l: -0.15, u: 0, toe: -35 },
      { f: go(0.2, 0.2, 0.4, -0.055, 0.13), l: 0.12, u: 0, toe: 0 },
    ],
  };
}
const fistOf = (a) => {
  const at = (n) => V(...a.P.slice(NAMES.indexOf(n) * 3)),
    h = at("R.hand");
  return h.clone().add(h.clone().sub(at("R.elbow")).setLength(0.09));
};
// Plays the punch against someone whose body begins `gap` metres on.
function blow(o = {}, hz = 60, gap = 0.02) {
  // The trunk is two upright capsules, 6 cm to each side.
  const f = fistOf(body(punch(0))),
    d = 0.11 + 0.045 + gap,
    side = min(abs(f.x - 0.06), abs(f.x + 0.06)),
    foe = body({ ...STAND, z: f.z + Math.sqrt(d * d - side * side), yaw: 180 });
  const pose = (t) => {
    const a = body((o.pose || punch)(t, o)),
      mt = t + PUNCH.w;
    if (mt > -1e-6 && mt <= PUNCH.w + PUNCH.a + PUNCH.r)
      Object.assign(a, { move: "heavy", mt, ...PUNCH });
    return a;
  };
  return film(pose, {
    ...{ hz, foe },
    events: [
      ["swing", -PUNCH.w, { id: "heavy" }],
      ["contact", 0, { id: "heavy" }],
      ["hit", 0, { id: "heavy", b: 1 }],
    ],
  });
}
const all = (o, gap) => [
    ...measure(blow(o, 60, gap)),
    ...measureChain(blow(o, 240, gap)).rows,
  ],
  row = (rows, m) => rows.find((r) => r.m === m),
  bad = (rows) =>
    rows.filter((r) => !r.ok).map((r) => `${r.m} ${r.v} (${r.note || ""})`);

test("a blow that is struck well passes every measure", () => {
  const rows = all();
  assert.deepEqual(bad(rows), []);
  for (const m of ["chain", "spread", "turn", "speed", "done", "load", "reach"])
    assert.ok(row(rows, m), m + " was not measured");
  assert.match(row(rows, "speed").note, /right fist/);
});
test("the gap to the enemy is the one that was left", () => {
  for (const gap of [0.02, 0.05, 0.4])
    assert.ok(abs(row(all({}, gap), "reach").v - gap * 100) < 0.2, gap + " m");
  assert.ok(abs(row(all({}, -0.08), "deepHit").v - 8) < 0.2);
  // By hand: a point 3 to the side of a segment and 4 past its end.
  assert.equal(gapOf([3, 14, 0], [3, 14, 0], [0, 0, 0], [0, 10, 0])[0], 5);
  // A bone nowhere is a fault, not a pass.
  const lost = blow();
  lost.frames[30].team[0].P[NAMES.indexOf("R.hand") * 3] = NaN;
  assert.equal(row(measure(lost), "reach").ok, false);
  assert.equal(row(measure(lost), "broken").v, 1);
});
test("a blow that comes late, all at once or against the trunk is found", () => {
  const late = all({ late: 0.05 });
  for (const m of ["speed", "reach"])
    assert.equal(row(late, m).ok, false, m + " " + row(late, m).v);
  assert.ok(row(late, "done").v < row(all(), "done").v - 0.3);
  assert.equal(row(all({ together: true }), "spread").ok, false);
  const wrong = row(all({ wrong: true }), "turn");
  assert.ok(wrong.v < -40, "turn " + wrong.v);
});
test("a jump of one frame, a stiff elbow and a knee bent back are found", () => {
  const with1 = (change) => (t, o) => {
    const p = structuredClone(punch(t, o));
    change(p, t);
    return p;
  };
  const pop = all({
    pose: with1((p, t) => abs(t + 0.3) < 0.004 && (p.arms[1].raise += 25)),
  });
  assert.equal(row(pop, "pop").ok, false);
  assert.match(row(pop, "pop").note, /^L\./);
  assert.equal(row(pop, "jump").ok, false);
  const stiff = all({ pose: with1((p) => (p.arms[1].flex = 40)) });
  assert.equal(row(stiff, "frozen").note, "L.elbow");
  const back = all({ pose: with1((p) => (p.arms[1].flex = -20)) });
  assert.ok(abs(row(back, "hinge").v - 20) < 1, "" + row(back, "hinge").v);
});

// Skating a circle: 12 m/s, 10 m/s2 to the left.
const RADIUS = 14.4;
function curve(t, { lean = 30, toe = 0, sink = 0 } = {}) {
  const w = 12 / RADIUS,
    breath = sin(t * 9);
  return {
    ...STAND,
    ...{ x: -RADIUS + RADIUS * cos(-w * t), z: RADIUS * sin(w * t) },
    ...{ yaw: (-w * t * 180) / PI, lean },
    hips: { ...STAND.hips, down: 0.12 + 0.01 * breath },
    arms: STAND.arms.map((a, i) => ({
      ...{ raise: 20 + 8 * (i ? breath : -breath), turn: 0 },
      flex: 40 + 9 * breath,
    })),
    feet: STAND.feet.map((f, i) => ({ ...f, toe, u: i ? -sink : 0 })),
  };
}
test("skates: how deep, how far sideways, and what they hold up", () => {
  const see = (o) =>
    measure(
      film((t) => ({ ...body(curve(t, o)), speed: 12 }), { from: 0, to: 1.5 }),
    );
  // The curve goes to the right of the picture: lean that way.
  const good = see({ lean: 30 });
  assert.deepEqual(bad(good), []);
  // Between the two laws everything is right: 21 and 45 degrees.
  for (const lean of [22, 44])
    assert.equal(row(see({ lean }), "balance").ok, true, lean + " degrees");
  for (const lean of [0, -30])
    assert.equal(row(see({ lean }), "balance").ok, false, lean + " degrees");
  const slip = row(see({ toe: 20 }), "slip");
  assert.ok(abs(slip.v - 20) < 1.5, "slip " + slip.v);
  const sink = row(see({ sink: 0.05 }), "sink");
  assert.ok(abs(sink.v - 5) < 0.1, "sink " + sink.v);
});

test("on a wall: how far off, how deep, and which way the wheels point", () => {
  // A wall is measured the way a floor is, so let the floor be one.
  const see = (m, { up = 0, toe = 0 } = {}) =>
    row(
      measure(
        film(
          (t) => {
            const p = curve(t),
              a = body({
                ...p,
                feet: p.feet.map((f) => ({ ...f, toe, u: up })),
              });
            return { ...a, mode: "wall", wall: a.wheels.map((w) => w.h) };
          },
          { from: 0, to: 1.5 },
        ),
      ),
      m,
    );
  for (const m of ["wallOff", "wallIn", "wallAim"]) assert.ok(see(m).ok, m);
  assert.ok(abs(see("wallOff", { up: 0.05 }).v - 5) < 0.1);
  assert.ok(abs(see("wallIn", { up: -0.04 }).v - 4) < 0.1);
  assert.ok(abs(see("wallAim", { toe: 30 }).v - 30) < 1.5);
});

test("frames between ticks must move as well", () => {
  const see = (tick) =>
    measureFast(
      film(
        (t) => {
          const u = tick ? floor(t * 60 + 1e-6) / 60 : t;
          return body({
            ...STAND,
            arms: [0, 1].map((i) => ({
              ...{ raise: 40 * sin(u * 7 + i * PI), turn: 0 },
              flex: 50 + 20 * cos(u * 7),
            })),
          });
        },
        { hz: 144, from: 0, to: 1.5 },
      ),
    )[0];
  assert.ok(see(false).v < 0.15, "even: " + see(false).v);
  assert.equal(see(true).ok, false);
});

// In the air: turned as a whole about its centre of mass, `low` below it.
function fly(angle, tuck, { y = 3, hp = 100, low = 0 } = {}) {
  return (t) => {
    const k = tuck ? step(t, 0.3, 0.3) - step(t, 0.75, 0.3) : 0,
      a = body({
        ...{ ...STAND, y },
        arms: STAND.arms.map(() => ({
          raise: 60 * k,
          turn: 0,
          flex: 5 + 60 * k,
        })),
        feet: STAND.feet.map((f) => ({ ...f, u: 0.45 * k, f: 0.12 * k })),
      }),
      m = V(...massOf(a, NAMES)),
      q = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), angle(t));
    const turn = (l, i) =>
        put(m, q, V(...l.slice(i, i + 3)).sub(m)).toArray(l, i),
      down = V(0, low, 0);
    for (const { w, h } of a.wheels)
      for (let i = 0; i < w.length; i += 3) {
        V(...turn(w, i).slice(i, i + 3))
          .sub(down)
          .toArray(w, i);
        h[i / 3] = w[i + 1];
      }
    for (let i = 0; i < a.P.length; i += 3) {
      V(...turn(a.P, i).slice(i, i + 3))
        .sub(down)
        .toArray(a.P, i);
      const r = (i / 3) * 4;
      q.clone()
        .multiply(new T.Quaternion(...a.R.slice(r, r + 4)))
        .toArray(a.R, r);
    }
    return { ...a, hp, mode: "air" };
  };
}
test("in the air a body may quicken in a tuck, but not start or stop", () => {
  const see = (angle, tuck) =>
    row(measure(film(fly(angle, tuck), { from: 0, to: 1.05 })), "spin");
  assert.ok(see((t) => 6 * t).v < 0.3, "even");
  assert.match(see((t) => 6 * t).note, /6\.0/);
  // Half the way at twice the speed, then none.
  assert.equal(see((t) => 12 * min(t, 0.5)).ok, false);
  // What a tuck does to the speed when the momentum stays.
  const s = strip(
      film(
        fly(() => 0, true),
        { from: 0, to: 1.05 },
      ),
    ),
    pace = s.f.slice(1).map((_, i) => 1 / spinAt(s, i).I[0]),
    way = [0];
  for (const p of pace) way.push(way[way.length - 1] + (0.7 * p) / 60);
  const at = (t) => {
    const x = t * 60,
      i = min(way.length - 2, floor(x + 1e-6));
    return way[i] + (way[i + 1] - way[i]) * (x - i);
  };
  assert.ok(max(...pace) / min(...pace) > 1.4, "the tuck must matter");
  assert.equal(see(at, true).ok, true, "tuck " + see(at, true).v);
});
test("somebody knocked out comes to lie, and does not turn on like on a spit", () => {
  const see = (angle, low) =>
    row(
      measure(
        film(fly(angle, false, { y: 0, hp: 0, low }), { from: 0, to: 0.8 }),
      ),
      "lies",
    );
  assert.ok(see((t) => 10.5 * t, 0).v > 20, "a turning body");
  assert.equal(see((t) => 10.5 * t, 0).ok, false);
  assert.equal(see(() => -PI / 2, 0.85).ok, true, "on the back");
  assert.equal(see(() => -PI / 2, 0.7).ok, false, "a hand above the ground");
});
