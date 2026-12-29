// Works out the arms of a pose from where its hands are. Whoever writes a blow
// with a weapon says where the right hand is and where the weapon points; how
// shoulder and elbow get there, and where the other hand is on the shaft, is
// arithmetic. Done once, when the clips are built, and for each body on its
// own: broad shoulders reach less far across, and the end of a stick has less
// room before a broad chest.
import * as T from "three";
import { STAND } from "./clip.js";
import {
  PI,
  sin,
  cos,
  min,
  max,
  abs,
  atan2,
  clamp,
  lerp,
  wrap,
} from "../core/math.js";

const DEG = PI / 180,
  // Of the four, in the metres of a pose: from the middle to a shoulder, how
  // much of the way up to it goes with the hips and how much with the chest,
  // how far back it is; shoulder to elbow, elbow to the palm.
  SHAPE = [
    [0.194, 0.206, 0.196, -0.036, 0.259, 0.314],
    [0.254, 0.266, 0.256, -0.03, 0.235, 0.32],
    [0.182, 0.217, 0.208, -0.046, 0.253, 0.303],
    [0.234, 0.247, 0.246, -0.033, 0.247, 0.332],
  ],
  // Half the width and half the depth of the trunk, how thick an arm is.
  FLESH = [
    [0.204, 0.121, 0.06],
    [0.229, 0.167, 0.065],
    [0.143, 0.104, 0.055],
    [0.23, 0.149, 0.065],
  ],
  HEAD = 0.13,
  // From the middle of a shaft to skin, at least.
  SPARE = 0.035,
  // How far a weapon may be moved for that, in metres, and turned, in radians.
  MOVED = 0.13,
  AWAY = 0.35,
  // An elbow is never quite straight.
  REACH = 0.965,
  Q = new T.Quaternion(),
  E = new T.Euler(),
  vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  // Turned about its own length first, then to the side, then forward.
  turned = (v, x, y, z) =>
    v.applyQuaternion(Q.setFromEuler(E.set(x * DEG, y * DEG, z * DEG, "XZY")));
// The shoulder of side `s` (1 left, -1 right, 0 the middle) in the pose `k`.
function shoulder(k, s, [half, low, high, back], yaw) {
  const [cx, , cz] = k.chest,
    [hx, , hz] = k.hips,
    [ahead, left, up] = k.P,
    [on, lift] = (s > 0 ? k.ls : s && k.rs) || [0, 0];
  return turned(vec(half * s, high + (lift || 0), s && back + on), cx, yaw, cz)
    .add(turned(vec(0, low, 0), hx, 0, hz))
    .add(vec(left, STAND + up, ahead));
}
// Which way the upper arm goes and which way the forearm, for a palm at `at`
// with the elbow towards `elbow` ([ahead, out, up]) from the line between
// shoulder and hand.
function bend(from, at, elbow, s, [, , , , UPPER, FORE]) {
  const way = at.clone().sub(from),
    far = clamp(way.length(), 0.12, (UPPER + FORE) * 0.995);
  way.normalize();
  // How far along the line the elbow is, and how far off it.
  const on = (UPPER * UPPER + far * far - FORE * FORE) / (2 * far),
    off = Math.sqrt(max(0, UPPER * UPPER - on * on)),
    side = vec(elbow[1] * s, elbow[2], elbow[0]);
  side.addScaledVector(way, -side.dot(way)).normalize();
  const upper = way
    .clone()
    .multiplyScalar(on)
    .addScaledVector(side, off)
    .normalize();
  return [
    upper,
    way.multiplyScalar(far).addScaledVector(upper, -UPPER).normalize(),
  ];
}
// [forward, out, bend, twist] for that arm.
function arm(k, s, at, elbow, shape, yaw) {
  const [upper, fore] = bend(shoulder(k, s, shape, yaw), at, elbow, s, shape),
    bent = Math.acos(clamp(upper.dot(fore), -1, 1));
  // As the chest sees them.
  Q.setFromEuler(
    E.set(k.chest[0] * DEG, yaw * DEG, k.chest[2] * DEG, "XZY"),
  ).conjugate();
  upper.applyQuaternion(Q);
  fore.applyQuaternion(Q);
  const out = Math.asin(clamp(upper.x * s, -1, 1)),
    fwd = atan2(upper.z, -upper.y);
  Q.setFromEuler(E.set(-fwd, 0, out * s, "XZY")).conjugate();
  fore.applyQuaternion(Q);
  const twist = atan2(fore.x * s, fore.z);
  return [fwd, out, bent, twist].map((x) => Math.round(x / DEG));
}
// How far a place inside the trunk has to move to be out of it, or null: rather
// to the front than to the back.
function trunk(p, k, yaw, shape, [wide, deep]) {
  const low = vec(k.P[1], STAND + k.P[2], k.P[0]),
    by = shoulder(k, 0, shape, yaw).sub(low),
    long = by.length(),
    q = p.clone().sub(low);
  by.divideScalar(long);
  const up = q.dot(by),
    t = clamp(up / long, 0, 1),
    above = abs(up - t * long) / (deep + SPARE);
  if (above >= 1) return null;
  const bx = turned(
    vec(1),
    ...[0, 1, 2].map((i) => lerp(k.hips[i], i === 1 ? yaw : k.chest[i], t)),
  );
  bx.addScaledVector(by, -bx.dot(by)).normalize();
  const bz = bx.clone().cross(by),
    // Its ends are round.
    full = Math.sqrt(1 - above * above),
    x = q.dot(bx) / (wide + SPARE),
    z = q.dot(bz) / (deep + SPARE);
  if (x * x + z * z >= full * full) return null;
  const c = -0.2 * full,
    d = Math.hypot(x, z - c) || 1e-3,
    b = (c * (z - c)) / d,
    s = Math.sqrt(b * b - c * c + full * full) - b;
  return bx
    .multiplyScalar(((x / d) * s - x) * (wide + SPARE))
    .addScaledVector(bz, (c + ((z - c) / d) * s - z) * (deep + SPARE));
}
// The same for what lies within `r` of the line from `a` to `b`.
function near(p, a, b, r) {
  const d = b.clone().sub(a),
    t = clamp(p.clone().sub(a).dot(d) / max(1e-6, d.lengthSq()), 0, 1),
    q = p.clone().sub(d.multiplyScalar(t).add(a)),
    l = q.length();
  return l < r ? q.multiplyScalar((r - l) / max(l, 1e-3)) : null;
}
// How awkward a hand has it on a shaft along `dir` with these two halves of its
// arm. A forearm turns over by a right angle and little more, and a wrist gives
// from in line with it to square across; further on it looks broken. The same
// measure as `strain` in animator.js, which has to hold what is asked for here.
const FLAT = vec(),
  CROSS = vec();
function awkward(upper, fore, dir) {
  FLAT.copy(fore).multiplyScalar(upper.dot(fore)).sub(upper).normalize();
  CROSS.copy(FLAT).cross(fore);
  const x = dir.dot(CROSS),
    z = dir.dot(FLAT),
    turn = max(0, abs(atan2(x, z)) - 1.5) * min(1, 2 * Math.hypot(x, z)),
    wrist = max(0, Math.acos(clamp(dir.dot(fore), -1, 1)) - 1.35);
  return 4 * turn * turn + 5 * wrist * wrist;
}
// Where the elbows of one arm go from key to key: round the line from shoulder
// to hand as the hand has it easiest, not into the body, near to where the author
// wants them, and never across from one picture to the next.
const ROUND = 24;
function elbows(list, s, shape, flesh) {
  let best = null,
    last = -1;
  for (const one of list) {
    const { from, at, dir, low, yaw, k } = one,
      way = at.clone().sub(from).normalize(),
      side = one.hint.clone();
    side.addScaledVector(way, -side.dot(way)).normalize();
    const over = way.clone().cross(side),
      next = [];
    for (let i = 0; i < ROUND; i++) {
      const a = (2 * PI * i) / ROUND,
        to = side.clone().multiplyScalar(cos(a)).addScaledVector(over, sin(a)),
        [upper, fore] = bend(from, at, [to.z, to.x * s, to.y], s, shape),
        elbow = from.clone().addScaledVector(upper, shape[4]),
        middle = elbow.clone().addScaledVector(fore, shape[5] / 2);
      let cost =
        0.4 * (1 - cos(a)) +
        awkward(upper, fore, dir) +
        // An elbow over the shoulder is one before the face.
        40 * max(0, elbow.y - from.y + 0.04) ** 2;
      for (const p of [elbow, middle]) {
        const push = trunk(p, low, yaw, shape, flesh);
        if (push) cost += 12 * push.length();
      }
      let was = null;
      if (best) {
        let least = Infinity;
        for (const q of best) {
          const quick = q.elbow.distanceTo(elbow) / (0.05 + 12 * (k.s - last)),
            sum = q.sum + 0.4 * quick * quick;
          if (sum < least) ((least = sum), (was = q));
        }
        cost = least + cost;
      }
      next.push({ sum: cost, elbow, to, was, one });
    }
    best = next;
    last = k.s;
  }
  if (!best) return;
  let q = best.reduce((a, b) => (b.sum < a.sum ? b : a));
  for (; q; q = q.was) q.one.hint.copy(q.to);
}
// Fills in `ra` and, with both hands on the shaft, `la` of the keys that do not
// say them, for the body `body` of ANIM.build, skater `who`. A place that one of
// the hands cannot reach is brought nearer, and a weapon that would go into the
// body stays before it: `apart` metres between the hands, `behind` from the right
// one to its end. At `land` seconds it lands, and points where the key says.
// A key may say where its elbows go: `re`, `le`, as [ahead, out, up].
export function arms(keys, { apart = 0, behind = 0, land }, who, body) {
  const shape = SHAPE[who] || SHAPE[0],
    flesh = FLESH[who] || FLESH[0],
    most = (shape[4] + shape[5]) * REACH,
    from = vec(),
    p = vec(),
    done = keys.map((k) => ({ ra: !k.ra, la: !k.la })),
    all = [];
  keys = keys.map(({ re, le, ...k }) => {
    if (!k.rh || !k.chest || !k.hips || !k.P) return k;
    // As clip.js will have the body: see `twist` and `depth` there.
    const wide = abs(k.chest[1]) < 137 ? body.twist : 1,
      [z, x, y] = k.rh,
      one = {
        k,
        yaw: k.chest[1] * wide,
        low: {
          ...k,
          P: [k.P[0], k.P[1], k.P[2] * (k.P[2] < 0 ? body.depth : 1)],
        },
        two: k.two && k.tool,
        // Elbows, right and left, as a direction from the line they turn round.
        hints: [
          [-1, re || [-0.4, 0.5, -0.8]],
          [1, le || [-0.2, 0.5, -0.9]],
        ].map(([s, [a, o, u]]) => vec(o * s, u, a)),
        at: vec(-x, y, z),
        first: vec(-x, y, z),
        along: vec(),
        dir: vec(),
      };
    if (k.tool) {
      const [az, up] = k.tool.map((a) => a * DEG);
      one.along.set(sin(az) * cos(up), sin(up), cos(az) * cos(up));
      one.dir.copy(one.along);
    }
    all.push(one);
    return k;
  });
  const turnedTo = (v, s) => [v.z, v.x * s, v.y];
  // Hands first, then the elbows they want, then the hands once more: the shaft
  // has to be clear of the arms where they are now.
  for (let round = 0; round < 2; round++) {
    for (const { k, yaw, low, two, hints, at, first, along, dir } of all)
      for (let n = 0; n < 24; n++) {
        if (k.tool) {
          // The end behind the hands, before the body.
          for (const t of [1, 0.75, 0.5]) {
            const push = trunk(
              p.copy(at).addScaledVector(dir, -behind * t),
              low,
              yaw,
              shape,
              flesh,
            );
            if (push) at.addScaledVector(push, 0.6);
          }
          // All of it, beside the head.
          const chin = shoulder(low, 0, shape, yaw),
            top = turned(vec(0, 0.3, 0.02), k.chest[0] / 2, 0, k.chest[2] / 2);
          chin.addScaledVector(top, 0.7);
          top.multiplyScalar(0.45).add(chin);
          for (let t = -behind; t < 0.7; t += 0.08) {
            const push = near(
              p.copy(at).addScaledVector(dir, t),
              chin,
              top,
              HEAD + SPARE,
            );
            if (push) at.addScaledVector(push, 0.4);
          }
          at.sub(first).clampLength(0, MOVED).add(first);
          // And clear of the arms, which it is turned away from.
          if (k.s !== land)
            for (const s of two ? [-1, 1] : [-1]) {
              const a = shoulder(low, s, shape, yaw),
                hand = s < 0 ? at : at.clone().addScaledVector(dir, -apart),
                to = turnedTo(hints[s < 0 ? 0 : 1], s),
                [upper] = bend(a, hand, to, s, shape),
                b = a.clone().addScaledVector(upper, shape[4]);
              p.copy(at).addScaledVector(dir, -behind);
              const push = near(p, a, b, flesh[2] + SPARE);
              if (!push) continue;
              dir.copy(at).sub(p.addScaledVector(push, 0.5)).normalize();
              const off = dir.angleTo(along);
              if (off > AWAY) dir.lerp(along, 1 - AWAY / off).normalize();
            }
        }
        for (let s = -1; s < (two ? 2 : 1); s += 2) {
          from.copy(at).sub(shoulder(low, s, shape, yaw));
          if (s > 0) from.addScaledVector(dir, -apart);
          const over = from.length() - most;
          if (over > 0) at.addScaledVector(from.normalize(), -over);
        }
      }
    if (!round)
      for (const s of [-1, 1])
        elbows(
          all
            .filter((q) => q.k.tool && (s < 0 || q.two))
            .filter((q) => !(s < 0 ? q.k.ra : q.k.la))
            .map((q) => ({
              ...q,
              hint: q.hints[s < 0 ? 0 : 1],
              from: shoulder(q.low, s, shape, q.yaw),
              at: s < 0 ? q.at : q.at.clone().addScaledVector(q.dir, -apart),
            })),
          s,
          shape,
          flesh,
        );
  }
  for (const { k, yaw, low, two, hints, at, along, dir } of all) {
    const [right, left] = [-1, 1].map((s, i) => turnedTo(hints[i], s));
    k.rh = [at.z, -at.x, at.y].map((v) => Math.round(v * 1000) / 1000);
    if (k.tool && dir.angleTo(along) > 0.01) k.tool = said(dir, k.tool);
    if (!k.ra) k.ra = arm(low, -1, at, right, shape, yaw);
    if (two && !k.la)
      k.la = arm(low, 1, at.addScaledVector(dir, -apart), left, shape, yaw);
    else if (k.lh && !k.la) {
      at.set(k.lh[1], k.lh[2], k.lh[0]);
      k.la = arm(low, 1, at, left, shape, yaw);
    }
  }
  for (const name of ["ra", "la"]) shortest(keys, name, done);
  return keys;
}
// Where elbow and hand of an arm with these angles are, from its shoulder.
function reach([f, o, b, t], to) {
  const x = sin(b * DEG),
    y = -cos(b * DEG),
    side = x * sin(t * DEG),
    ahead = x * cos(t * DEG),
    c = cos(o * DEG),
    s = sin(o * DEG),
    cf = cos(f * DEG),
    sf = sin(f * DEG),
    down = side * s + y * c;
  to[0] = s;
  to[1] = -c * cf;
  to[2] = c * sf;
  to[3] = s + side * c - y * s;
  to[4] = -c * cf + down * cf + ahead * sf;
  to[5] = c * sf + ahead * cf - down * sf;
  return to;
}
// How far they go on the way from the angles `a` to `b`.
const AT = new Float64Array(6),
  WAS = new Float64Array(6),
  STEPS = 5;
function travel(a, b) {
  let sum = 0;
  reach(a, WAS);
  for (let i = 1; i <= STEPS; i++) {
    reach(
      a.map((x, j) => lerp(x, b[j], i / STEPS)),
      AT,
    );
    for (let j = 0; j < 6; j += 3)
      sum += Math.hypot(
        AT[j] - WAS[j],
        AT[j + 1] - WAS[j + 1],
        AT[j + 2] - WAS[j + 2],
      );
    WAS.set(AT);
  }
  return sum;
}
// The same arm can be said in two ways, and every turn a whole round on. Of all
// these the ones that make the shortest way from key to key, for the angles in
// between are to be those of an arm as well; and it comes from hanging and goes
// back to that. What the author of a key says stays as it is.
function shortest(keys, name, done) {
  const REST = [0, 30, 60, 0];
  let best = [{ at: REST, sum: 0, way: [] }];
  const list = keys.filter((k) => k[name]);
  for (const k of list) {
    const [f, o, b, t] = k[name],
      all = [];
    if (!done[keys.indexOf(k)][name]) all.push(k[name]);
    else
      for (const [f1, o1, t1] of [
        [f, o, t],
        [f + 180, (o < 0 ? -180 : 180) - o, t + 180],
      ])
        for (let i = f1 - 360; i < 230; i += 360)
          for (let j = t1 - 360; j < 230; j += 360)
            if (i > -180 && j > -230) all.push([i, o1, b, j]);
    best = all.map((at) => {
      let sum = Infinity,
        way;
      for (const q of best) {
        const s = q.sum + travel(q.at, at);
        if (s < sum) ((sum = s), (way = q.way));
      }
      return { at, sum, way: [...way, at] };
    });
  }
  for (const q of best) q.sum += travel(q.at, REST);
  best.sort((a, b) => a.sum - b.sum);
  list.forEach((k, i) => (k[name] = best[0].way[i]));
}
// A direction the way a key says it, as close as may be to what it said before:
// it may have gone round more than once, or over the top.
function said(dir, [az, up]) {
  const over = abs(up) > 90,
    tilt = Math.asin(clamp(dir.y, -1, 1)) / DEG,
    to = atan2(dir.x, dir.z) / DEG + (over ? 180 : 0);
  return [
    az + wrap((to - az) * DEG) / DEG,
    over ? Math.sign(up) * 180 - tilt : tilt,
  ].map((v) => Math.round(v * 10) / 10);
}
// A key whose places and directions are those of the ground he stands on, for a
// body that turns by `turn`: a pose wants them as the turned body has them.
export function ground(k) {
  const t = k.turn * DEG,
    c = cos(t),
    s = sin(t),
    // [ahead, left] and what comes after.
    at = ([z, x, ...up]) => [z * c + x * s, x * c - z * s, ...up],
    right = ([z, x, ...up]) => {
      const [a, l] = at([z, -x]);
      return [a, -l, ...up];
    },
    face = ([x, y, z]) => [x, y - k.turn, z];
  return {
    ...k,
    P: at(k.P),
    hips: face(k.hips),
    chest: face(k.chest),
    ...(k.rh && { rh: right(k.rh) }),
    ...(k.r && { r: right(k.r), rToe: (k.rToe || 0) + k.turn }),
    ...(k.l && { l: at(k.l), lToe: (k.lToe || 0) - k.turn }),
    ...(k.tool && { tool: [k.tool[0] - k.turn, k.tool[1]] }),
  };
}
// What a heavy blow gathers while it is held back, whatever the hand holds: the
// hips go down and back over the rear skate, and the front one comes up. He
// brakes for it, and leans back less and less as he gets slower; that is made up
// for here and in the chest of each.
export const GATHER = {
  high: -0.1,
  fwd: -0.17,
  side: -0.04,
  l: [0.03, 0, 0.08],
  lPitch: -6,
};
