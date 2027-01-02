// How the skaters leave the ground and come back to it: jumps, tricks, falls,
// walls, rails and landings. AUTHORING.md explains the poses. skating.js calls
// what is exported here for everything that is not on the ground.
import * as T from "three";
import {
  C,
  PARTS,
  PART,
  SIZE,
  STAND as TALL,
  cycle,
  loop,
  clip,
  pose,
  turned,
  flipped,
  play,
  lay,
  add,
} from "./clip.js";
import { Body, STILL } from "./body.js";
import { AIR, STUNTS } from "../core/config.js";
import { clearance } from "../core/world.js";
import { PI, sin, cos, min, max, clamp, smooth, wrap } from "../core/math.js";
const DEG = PI / 180,
  // `high` for hips that are so many metres lower than on straight legs.
  low = (m) => 1 - m / TALL,
  // Off the ground: a straight body, and no skate that stands on anything.
  UP = { high: 1, rPlant: 0, lPlant: 0 };

// ------------------------------------------------------------- free fall
// Up here places are metres from each other, not from the ground: the weight
// keeps to its path, and `high` 1 with skates at 0 is a straight body.
//
// And there is nothing to push against. Knees that come up pull the trunk down
// over them; legs that swing to one side send the shoulders to the other. The
// poses say what the limbs do. What the whole body does about it is worked out
// here, once: it is taken to the pose from the one it will land in, and turned
// back by as much as its limbs have turned it. That is the `flip`, `cart` and
// `turn` of every pose of a flight, and why its spin keeps its pace.
const MODEL = new Body(),
  FALLING = { ...STILL, air: 1 },
  // Weights on the lines between two joints, each cut in two halves that swing
  // like a rod. The trunk and the pelvis have some width.
  WIDE = 0.12,
  at = (p, q, u) => new T.Vector3().lerpVectors(p, q, u),
  half = (m, p, q) => [
    [m / 2, at(p, q, 0.21)],
    [m / 2, at(p, q, 0.79)],
  ],
  broad = (m, p, q) =>
    [-WIDE, WIDE].map((x) => [
      m / 2,
      new T.Vector3(x, 0, 0).applyQuaternion(q).add(p),
    ]);
function weights(o) {
  const b = MODEL;
  b.fresh = true;
  b.solve(o, FALLING, 0);
  const neck = b.neck.clone().applyQuaternion(b.qc).add(b.p).add(b.chest);
  return [
    ...broad(0.14, b.p, b.qh),
    ...broad(0.32, at(b.p, neck, 0.45), b.qc),
    [0.08, neck],
    ...b.legs.flatMap((l) => [
      ...half(0.1, l.h, l.k),
      ...half(0.045, l.k, l.a),
      [0.015, l.a],
    ]),
    ...b.arms.flatMap((l) => [
      ...half(0.028, l.s, l.e),
      ...half(0.016, l.e, l.w),
      [0.006, l.w],
    ]),
  ];
}
const middle = (w) =>
  w.reduce((s, [m, v]) => s.addScaledVector(v, m), new T.Vector3());
// How far a body in free fall turns by itself while its limbs go from pose `p`
// to pose `q`: radians about x, z and y, which are flip, cart and turn.
function answer(p, q) {
  const N = 8,
    o = new Float32Array(SIZE),
    sum = new T.Vector3(),
    L = new T.Vector3();
  let was = null;
  for (let n = 0; n <= N; n++) {
    for (let i = 0; i < SIZE; i++) o[i] = p[i] + ((q[i] - p[i]) * n) / N;
    const now = weights(o),
      c = middle(now);
    for (const w of now) w[1].sub(c);
    if (was) {
      const I = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      L.set(0, 0, 0);
      now.forEach(([m, v], k) => {
        const { x, y, z } = v;
        L.addScaledVector(at(v, v, 0).cross(at(v, was[k][1], 1).sub(v)), -m);
        I[0] += m * (y * y + z * z);
        I[4] += m * (x * x + z * z);
        I[8] += m * (x * x + y * y);
        I[1] = I[3] -= m * x * y;
        I[2] = I[6] -= m * x * z;
        I[5] = I[7] -= m * y * z;
      });
      sum.add(L.applyMatrix3(new T.Matrix3().set(...I).invert()));
    }
    was = now;
  }
  return [sum.x, sum.z, sum.y];
}
const whole = (...list) => {
  const o = new Float32Array(SIZE);
  for (const p of list) lay(o, p);
  return o;
};
// A pose of a flight that ends in `meet`.
function flown(def, meet) {
  const to = { ...UP, flip: 0, cart: 0, turn: 0 },
    from = whole(meet);
  for (let n = 0; n < 4; n++) {
    const more = answer(from, whole(meet, pose({ ...to, ...def })));
    ["flip", "cart", "turn"].forEach((k, i) => (to[k] -= more[i] / DEG));
  }
  return pose({ ...to, ...def });
}

// Not all of a body changes at once: legs and hips begin, then come the chest,
// the head and the arms, one after the other. A pose is laid in these pieces,
// each with a share of its own. A hand that takes hold of something does so when
// its arm has brought it there, and is the first to let go.
const OF = {
    ...{ chest: 1, head: 2, rarm: 3, rfore: 3, rwrist: 3 },
    ...{ larm: 4, lfore: 4, lwrist: 4, rhand: 5, lhand: 6 },
  },
  PIECE = PARTS.map((p) => OF[p] ?? 0),
  PIECES = [0, 1, 2, 3, 4, 5, 6],
  BEHIND = [0, 0.03, 0.05, 0.05, 0.075, 0.11, 0.13], // seconds
  FIRST = [0, 0.03, 0.05, 0.05, 0.075, -0.03, -0.02],
  SHARE = new Float64Array(7),
  cut = (p) =>
    PIECES.map((k) => {
      const mine = [...p.ch.keys()].filter((i) => PIECE[PART[p.ch[i]]] === k);
      return {
        ch: Uint8Array.from(mine, (i) => p.ch[i]),
        x: Float32Array.from(mine, (i) => p.x[i]),
      };
    }),
  // For the left leg ahead, as it is written, and for the right one.
  sides = (p) => [cut(p), cut(turned(p))];
// A clip that no blow belongs to: it hands each part back to the skating from
// `out` seconds on, and is gone at `dur`. Left as it is written, and mirrored.
const sidesOf = ({ out, ...def }) => {
  const c = clip(def),
    last = def.dur - 0.01;
  c.fade = Float32Array.from(
    PARTS.flatMap((p, i) => [
      min(
        last,
        PIECE[i] > 2 ? out.arms : (out[p] ?? out[p.slice(1)] ?? out.hips),
      ),
      def.dur,
    ]),
  );
  return [c, flipped(c)];
};
function put(o, p, w = 1) {
  for (let i = 0; i < 7; i++)
    if (SHARE[i] * w > 0) lay(o, p[i], min(1, SHARE[i] * w));
}
// Sets those shares: the pose comes `at` seconds into something, within `time`;
// and it goes again, by the time since or by the time that is left. `late` is how
// much one piece is behind the other.
function since(t, at, time, late) {
  for (let i = 0; i < 7; i++)
    SHARE[i] = smooth((t - at - BEHIND[i] * late) / time);
}
function until(t, at, time, late) {
  for (let i = 0; i < 7; i++)
    SHARE[i] *= 1 - smooth((t - at - FIRST[i] * late) / time);
}
function before(left, at, time, late) {
  for (let i = 0; i < 7; i++)
    SHARE[i] *= smooth((left - at + FIRST[i] * late) / time);
}

// ------------------------------------------------------------- the four, flying
// Each of them has a way to fly. All of it is for the left leg ahead; the right
// one pushed last and trails.
//   meet    legs that reach for the ground, arms high enough to come down on it
//   go      the take-off: one long line from the trailing skate to the fist
//   a, b    the way up and over: early, and late in a long flight
//   drop    a long way down, the arms on the air
//   hold    a trick, the hand on the skate, and what becomes of it
const MEET = {
    high: low(0.07),
    hips: [12, -14, 5],
    chest: [22, 10, -7],
    head: [2, 0, 0],
    ra: [-12, 112, 56, 10],
    la: [50, 40, 54, 10],
    r: [-0.2, 0.17, 0.05],
    l: [0.26, 0.11, 0],
    rPitch: 14,
    lPitch: -4,
    rToe: 4,
    lToe: 4,
    rLoad: 0.5,
    lLoad: 0.5,
    rPlant: 1,
    lPlant: 1,
  },
  four = [
    // Kiri: off like a spring, one fist straight up, the other elbow and a knee
    // close; folds up at once and bursts open late. She lands with her fists up.
    {
      meet: { ra: [24, 58, 92, 0], la: [46, 30, 92, 0] },
      go: {
        hips: [-8, -18, -5],
        chest: [-4, 24, 6],
        head: [-8, 0, 0],
        ra: [166, 12, 14, 0],
        la: [-28, 22, 104, 0],
        r: [-0.36, 0.1, 0.1],
        l: [0.26, 0.1, 0.62],
        rPitch: 54,
        lPitch: 14,
      },
      a: {
        hips: [4, -38, 12],
        chest: [24, 12, -10],
        head: [-6, 0, 0],
        ra: [76, 20, 96, -10],
        la: [-34, 100, 34, 0],
        l: [0.24, -0.04, 0.62],
        r: [-0.2, 0.22, 0.58],
        rPitch: 46,
        lPitch: 12,
        lKnee: 8,
      },
      b: {
        hips: [-4, 26, -10],
        chest: [8, -18, 10],
        ra: [150, 36, 50, 0],
        la: [20, 60, 96, 10],
        l: [0.26, 0.26, 0.6],
        r: [-0.36, 0.16, 0.46],
        rPitch: 66,
        lPitch: 8,
      },
      // A stag: one knee high and out, one arm up over the other leg.
      drop: {
        hips: [4, -20, 10],
        chest: [8, 14, -14],
        head: [0, 0, 6],
        ra: [-14, 166, 34, 10],
        la: [-30, 58, 50, 10],
        r: [-0.36, 0.14, 0.12],
        l: [0.12, 0.56, 0.54],
        rPitch: 50,
        lPitch: 14,
        lKnee: 38,
      },
      // Right hand on the right skate; then the skate shoots out to the side.
      hold: [
        {
          hips: [20, 12, 8],
          chest: [48, 0, 22],
          ra: [58, 26, 20, 0],
          rh: [0.2, 0.36, 0.72],
          la: [-30, 106, 30, 0],
          r: [0.12, 0.3, 0.68],
          l: [0.3, 0.06, 0.62],
          rPitch: 10,
          lPitch: 12,
          rKnee: 10,
        },
        {
          hips: [12, 26, 14],
          chest: [44, 0, 26],
          ra: [58, 26, 20, 0],
          rh: [0.1, 0.36, 0.74],
          la: [-20, 128, 16, 0],
          r: [0.02, 0.3, 0.7],
          l: [0.5, 0.42, 0.52],
          rPitch: 14,
          lPitch: 34,
          rKnee: 10,
        },
      ],
    },
    // Bo: heaves himself up with both arms, out from his sides; knees wide, arms
    // wide, no hurry.
    {
      meet: {
        hips: [12, -8, 3],
        chest: [24, 8, -5],
        ra: [8, 122, 34, 0],
        la: [34, 70, 40, 0],
        r: [-0.12, 0.3, 0.03],
        l: [0.22, 0.27, 0],
        rPitch: 8,
        rKnee: 14,
        lKnee: 10,
      },
      go: {
        hips: [-4, -14, -4],
        chest: [-4, 18, 6],
        head: [-6, 0, 0],
        ra: [34, 96, 56, 10],
        la: [-10, 80, 56, 8],
        r: [-0.26, 0.3, 0.08],
        l: [0.22, 0.36, 0.42],
        rPitch: 34,
        lPitch: 8,
        rKnee: 18,
        lKnee: 28,
      },
      a: {
        hips: [0, 14, 0],
        chest: [0, -14, 12],
        ra: [28, 124, 46, 10],
        la: [-18, 52, 50, 0],
        l: [0.14, 0.42, 0.52],
        r: [-0.04, 0.36, 0.38],
        rPitch: 24,
        lPitch: 8,
        rKnee: 26,
        lKnee: 30,
      },
      b: {
        hips: [8, -10, 0],
        chest: [22, 10, 2],
        ra: [14, 76, 46, 0],
        la: [36, 100, 42, 0],
        l: [0.22, 0.34, 0.56],
        r: [0.06, 0.36, 0.5],
        rPitch: 12,
        lPitch: 8,
        rKnee: 30,
        lKnee: 30,
      },
      drop: {
        hips: [4, -14, 0],
        chest: [10, 8, 6],
        ra: [4, 126, 38, 6],
        la: [-10, 78, 44, 0],
        r: [-0.16, 0.36, 0.26],
        l: [0.24, 0.36, 0.3],
        rPitch: 20,
        lPitch: 6,
        rKnee: 14,
        lKnee: 14,
      },
      // A cannonball: both hands on both skates; then he spreads them.
      hold: [
        {
          hips: [20, 0, 0],
          chest: [46, -4, 0],
          ra: [46, 46, 34, 0],
          rh: [0.3, 0.42, 0.76],
          la: [46, 46, 34, 0],
          lh: [0.3, 0.42, 0.76],
          r: [0.22, 0.34, 0.72],
          l: [0.22, 0.34, 0.74],
          rPitch: 8,
          lPitch: 8,
          rKnee: 6,
          lKnee: 6,
        },
        {
          hips: [14, 0, 0],
          chest: [44, -4, 0],
          ra: [52, 60, 14, 0],
          rh: [0.36, 0.68, 0.84],
          la: [52, 60, 14, 0],
          lh: [0.36, 0.68, 0.84],
          r: [0.3, 0.6, 0.8],
          l: [0.3, 0.6, 0.82],
          rPitch: 20,
          lPitch: 20,
          rKnee: 10,
          lKnee: 10,
        },
      ],
    },
    // Juno: a leap, both legs long, one ahead and one behind, and one line from
    // hand to hand; then one leg far out.
    {
      meet: {
        high: low(0.05),
        hips: [8, -16, 3],
        chest: [14, 14, -5],
        ra: [104, 58, 10, 0],
        la: [-44, 58, 8, 0],
        r: [-0.36, 0.1, 0.07],
        l: [0.28, 0.09, 0],
        rPitch: 32,
      },
      go: {
        hips: [-10, -22, -4],
        chest: [-12, 20, 4],
        head: [-8, 0, 0],
        ra: [104, 44, 4, 0],
        la: [-34, 78, 4, 0],
        r: [-0.66, 0.12, 0.2],
        l: [0.62, 0.12, 0.46],
        rPitch: 72,
        lPitch: 46,
      },
      a: {
        hips: [0, 26, 10],
        chest: [2, -8, -8],
        ra: [-20, 84, 6, 0],
        la: [128, 54, 10, 0],
        l: [0.14, 0.08, 0.64],
        r: [-0.34, 0.7, 0.36],
        rPitch: 62,
        lPitch: 44,
      },
      b: {
        hips: [-2, 50, -4],
        chest: [0, 6, 2],
        ra: [100, 34, 8, 0],
        la: [-36, 92, 8, 0],
        l: [0.46, 0.4, 0.42],
        r: [-0.44, 0.52, 0.3],
        rPitch: 70,
        lPitch: 44,
      },
      drop: {
        hips: [2, -24, 0],
        chest: [4, 8, 4],
        ra: [-6, 112, 14, 0],
        la: [16, 104, 14, 0],
        r: [-0.44, 0.12, 0.26],
        l: [0.24, 0.12, 0.38],
        rPitch: 52,
        lPitch: 20,
      },
      // The right hand on the left skate, the right leg long behind.
      hold: [
        {
          hips: [14, 14, 2],
          chest: [40, 24, 4],
          ra: [70, 4, 20, 0],
          rh: [0.36, 0.06, 0.74],
          la: [-60, 60, 10, 0],
          l: [0.3, -0.02, 0.7],
          r: [-0.16, 0.42, 0.44],
          rPitch: 40,
          lPitch: 10,
          lKnee: 20,
        },
        {
          hips: [8, 24, 8],
          chest: [34, 26, 8],
          ra: [74, 4, 10, 0],
          rh: [0.38, 0.06, 0.78],
          la: [-30, 110, 6, 0],
          l: [0.32, -0.02, 0.74],
          r: [-0.3, 0.74, 0.4],
          rPitch: 62,
          lPitch: 14,
          lKnee: 20,
        },
      ],
    },
    // Vale: no more than a flick of the ankles. An arm trails, the other floats
    // up; legs thrown to one side, then to the other, lying back in it.
    {
      meet: {
        hips: [6, -22, 10],
        chest: [12, 14, -15],
        ra: [-20, 128, 30, 0],
        la: [34, 34, 50, 10],
        r: [-0.12, 0.05, 0],
        l: [0.26, 0.24, 0.07],
        rPitch: 6,
        lPitch: 4,
      },
      go: {
        hips: [-14, -34, -16],
        chest: [-18, 14, 16],
        head: [4, 0, 8],
        ra: [-40, 34, 34, 14],
        la: [24, 96, 30, 0],
        r: [-0.3, -0.02, 0.14],
        l: [0.2, 0.3, 0.46],
        rPitch: 44,
        lPitch: 30,
      },
      a: {
        hips: [-8, 42, -16],
        chest: [-12, -4, 14],
        ra: [-34, 30, 12, 0],
        la: [24, 134, 26, 0],
        l: [0.04, -0.26, 0.52],
        r: [-0.18, 0.58, 0.48],
        rPitch: 34,
        lPitch: 36,
      },
      b: {
        hips: [2, -38, 14],
        chest: [2, 8, -12],
        ra: [30, 124, 30, 0],
        la: [-40, 40, 20, 0],
        l: [0.24, 0.52, 0.56],
        r: [0, -0.1, 0.62],
        rPitch: 36,
        lPitch: 24,
      },
      drop: {
        hips: [0, -28, 8],
        chest: [4, 14, -14],
        ra: [-20, 130, 30, 10],
        la: [20, 84, 40, 10],
        r: [-0.36, 0.22, 0.3],
        l: [0.3, 0.26, 0.4],
        rPitch: 36,
        lPitch: 10,
      },
      // Skates thrown up behind him, the left hand back to one, chest open.
      hold: [
        {
          hips: [8, 30, -14],
          chest: [4, 10, -16],
          ra: [30, 90, 40, 0],
          la: [-40, 26, 24, 0],
          lh: [-0.26, 0.24, 0.74],
          l: [-0.28, 0.16, 0.66],
          r: [-0.26, 0.12, 0.62],
          rPitch: 30,
          lPitch: 30,
        },
        {
          hips: [-10, 40, -22],
          chest: [-18, 16, -20],
          head: [-10, 0, 0],
          ra: [60, 136, 20, 0],
          la: [-50, 26, 14, 0],
          lh: [-0.42, 0.26, 0.8],
          l: [-0.44, 0.18, 0.72],
          r: [-0.42, 0.16, 0.64],
          rPitch: 50,
          lPitch: 50,
        },
      ],
    },
  ],
  // Where a hand will take hold is known from the start; it only does not go
  // there yet.
  FREE = { rhw: 0, rh: [0.2, 0.36, 0.72], lhw: 0, lh: [0.2, 0.36, 0.72] },
  FOUR = four.map((q) => {
    const [{ rh = FREE.rh, lh = FREE.lh }] = q.hold,
      meet = pose({ ...MEET, ...q.meet, ...FREE, rh, lh }),
      fly = (d) => sides(flown(d, meet));
    return {
      meet: sides(meet),
      go: fly(q.go),
      a: fly(q.a),
      b: fly(q.b),
      drop: fly(q.drop),
      hold: q.hold.map(fly),
    };
  });

// ------------------------------------------------------------- other flights
// What the reach still lacks while the ground is a third of a second away.
const STRETCH = [1, 0].map((left) => {
    const p = pose({
      hips: [4, 0, 0],
      ra: [10, -34, 16, 0],
      la: [-12, -16, 18, 0],
      r: [0, 0, 0.16],
      l: [0, 0, 0.09],
      rPitch: 10,
      lPitch: 6,
    });
    return left ? p : turned(p);
  }),
  // Under a blow in the air: its legs, if it has no plan for them.
  FOLD = sides(
    pose({
      ...UP,
      hips: [4, 0, 0],
      chest: [24, 4, 0],
      ra: [-16, 34, 76, 18],
      la: [6, 40, 78, 10],
      r: [0.02, 0.11, 0.29],
      l: [0.22, 0.11, 0.4],
      rPitch: 14,
      lPitch: 4,
    }),
  ),
  // From a stand both legs push, and both arms go up.
  HOP = sides(
    flown(
      {
        hips: [-8, -6, 0],
        chest: [-8, 6, 2],
        head: [-8, 0, 0],
        ra: [158, 26, 24, 0],
        la: [140, 30, 30, 0],
        r: [-0.16, 0.1, 0.02],
        l: [-0.02, 0.12, 0.06],
        rPitch: 50,
        lPitch: 44,
      },
      pose(MEET),
    ),
  ),
  // The dash: laid on the air behind one fist, one leg long, one knee under it.
  DASH = sides(
    pose({
      ...UP,
      hips: [48, -20, 0],
      chest: [68, 16, 10],
      head: [-14, 0, 0],
      ra: [156, 10, 8, 0],
      la: [-46, 26, 18, 0],
      r: [-0.82, 0.12, 0.42],
      l: [-0.12, 0.14, 0.54],
      rPitch: 40,
      lPitch: 20,
    }),
  ),
  // Going over backwards, as small as each of them gets.
  BALLS = [
    {
      hips: [14, 0, 0],
      chest: [58, 0, 0],
      head: [24, 0, 0],
      look: 0,
      ra: [60, 12, 70, -10],
      la: [60, 12, 70, -10],
      r: [0.24, 0.09, 0.62],
      l: [0.28, 0.09, 0.66],
      rPitch: 14,
      lPitch: 14,
    },
    {
      hips: [8, 0, 0],
      chest: [40, 0, 0],
      head: [14, 0, 0],
      look: 0,
      ra: [40, 40, 90, 10],
      la: [48, 44, 84, 10],
      r: [0.16, 0.3, 0.52],
      l: [0.2, 0.32, 0.56],
      rPitch: 14,
      lPitch: 14,
      rKnee: 24,
      lKnee: 24,
    },
    {
      hips: [-6, 0, 0],
      chest: [6, 0, 0],
      head: [-14, 0, 0],
      look: 0,
      ra: [60, -20, 110, -20],
      la: [56, -14, 116, -20],
      r: [-0.08, 0.08, 0.03],
      l: [-0.02, 0.08, 0.05],
      rPitch: 50,
      lPitch: 50,
    },
    {
      hips: [6, 14, -10],
      chest: [40, -6, 8],
      head: [10, 0, 0],
      look: 0,
      ra: [40, 60, 40, 0],
      la: [70, 14, 70, 0],
      r: [-0.02, 0.24, 0.4],
      l: [0.3, 0.02, 0.66],
      rPitch: 30,
      lPitch: 14,
    },
  ].map((p) => sides(flown(p, pose(MEET)))),
  // When each of them is that small, in shares of the flight: from, within,
  // until, within.
  TUCKED = [
    [0.1, 0.2, 0.5, 0.28],
    [0.17, 0.22, 0.56, 0.26],
    [0.05, 0.2, 0.62, 0.26],
    [0.14, 0.26, 0.52, 0.32],
  ],
  LONG = 0.1, // and off a wall he is long for so much more of it
  tucked = (u, id) =>
    smooth((u - TUCKED[id][0]) / TUCKED[id][1]) *
    (1 - smooth((u - TUCKED[id][2]) / TUCKED[id][3])),
  // How far round it is by then. All that turns a body up there is what it left
  // the ground with: slowly as long as it is long, quickly while it is small.
  PARTED = 64,
  turning = (late) => (ball, id) => {
    const heavy = (...list) => {
        const w = weights(whole(...list)),
          c = middle(w);
        return w.reduce(
          (sum, [m, v]) => sum + m * ((v.y - c.y) ** 2 + (v.z - c.z) ** 2),
          0,
        );
      },
      { go, meet } = FOUR[id],
      first = heavy(...meet[0], ...go[0]),
      last = heavy(...meet[0]),
      small = heavy(...meet[0], ...ball[0]),
      way = new Float32Array(PARTED + 1);
    for (let n = 0; n < PARTED; n++) {
      const u = (n + 0.5) / PARTED,
        k = tucked(u - late, id),
        long = first + (last - first) * smooth(u);
      way[n + 1] = way[n] + 1 / (long + (small - long) * k);
    }
    return way.map((x) => x / way[PARTED]);
  },
  TURNED = BALLS.map(turning(0)),
  BACKED = BALLS.map(turning(LONG)),
  THROWN = sides(pose({ ra: [24, 108, 14, 0], la: [-16, 116, 12, 0] })),
  ALL = SHARE.map(() => 1),
  // For the tricks that the player picks: drawn in tight to spin, and opened
  // wide as a star to go over sideways.
  TIGHT = sides(
    pose({
      ...UP,
      hips: [6, 0, 0],
      chest: [10, 0, 0],
      head: [-4, 0, 0],
      look: 0,
      ra: [58, -24, 116, -30],
      la: [50, -18, 120, -30],
      r: [-0.1, 0.05, 0.3],
      l: [0.04, 0.03, 0.08],
      rPitch: 34,
      lPitch: 22,
    }),
  ),
  STAR = sides(
    pose({
      ...UP,
      hips: [0, 0, 0],
      chest: [-4, 0, 0],
      head: [-10, 0, 0],
      look: 0,
      ra: [6, 128, 10, 0],
      la: [6, 128, 10, 0],
      r: [0.04, 0.5, 0.16],
      l: [0.04, 0.5, 0.16],
      rPitch: 26,
      lPitch: 26,
    }),
  );

// What a flight has to remember, for each skater. Not in `m`: an object that is
// given new fields on the way makes the engine box every number it stores.
const FLIGHTS = new WeakMap();
function flightOf(m) {
  let f = FLIGHTS.get(m);
  // How long it has to go over once, 0 if it does not; off a wall, head on?
  // And what it came off: 1 a kick, 2 a wall, 3 a rail. The game's own clocks
  // for that stop before the body is done with it.
  if (!f) FLIGHTS.set(m, (f = { over: 0, backed: false, off: 0 }));
  return f;
}
export function fly(o, m) {
  const a = m.a,
    f = flightOf(m),
    t = max(0, m.airT - m.back),
    left = m.soon + m.back,
    all = t + left,
    P = FOUR[a.body] || FOUR[3],
    k = m.lead > 0 ? 0 : 1,
    late = m.build.gap,
    // A step off a kerb is not a jump, and rolling off a roof is none either.
    hop = smooth((all - 0.14) / 0.3),
    jump = smooth((m.rose - 1.5) / 4),
    long = smooth((all - 0.75) / 0.4);
  // Whether it goes over is settled as it leaves the ground, and how long it has
  // for that. The game's own clock for it runs out long before it is down again.
  if (t < 0.1) {
    f.over = a.flip > 0 ? room(a, left) + t - 0.03 : 0;
    f.backed = a.kickT > 0 && m.along < 0.5;
    f.off = a.kickT > 0 ? 1 : a.wallCool > 0 ? 2 : a.railCool > 0 ? 3 : 0;
    // With the stick towards the wall he will be there again soon.
    const I = a.intent;
    if (f.backed && I && I.aim != null)
      if (sin(I.aim) * a.wnx + cos(I.aim) * a.wnz < -0.2)
        f.over = min(f.over, 0.62);
    if (f.over < 0.5) f.over = 0;
  }
  if (a.move || a.stun > 0 || a.dashT > 0 || a.stunt) f.over = 0;
  SHARE.fill(0.4 + 0.6 * hop);
  SHARE[0] = 1;
  put(o, P.meet[k]);
  // It goes on reaching until it is there: longer legs, arms higher and higher.
  sway(o, STRETCH[k], hop * min(1, left / 0.36), hop * min(1, left / 0.36));
  if (a.move) {
    since(t, 0.02, 0.17, 0);
    before(left, 0.05, 0.2, 0);
    return put(o, FOLD[k], hop);
  }
  if (a.dashT > 0) {
    SHARE.set(ALL);
    return put(o, DASH[k]);
  }
  // Over the top.
  since(t, 0.09, 0.24, late);
  before(left, 0.1, 0.26, late);
  put(o, P.a[k], hop * jump);
  since(t, min(0.42, 0.3 * all), min(0.5, 0.6 * all), late);
  before(left, 0.1 + 0.06 * long, 0.26, late);
  put(o, P.b[k], hop * jump);
  // Down again: whoever falls faster has the arms higher.
  const fall = smooth((-m.go.y - 5) / 11);
  since(t, 0.02, 0.26, late);
  before(left, 0.1, 0.34, late);
  const drop = hop * max(1 - jump, fall);
  put(o, P.drop[k], drop);
  // In a long one the arms go round to keep the body up, and the legs tread air.
  if (drop > 0.01) {
    since(t, 0.12, 0.3, 0);
    before(left, 0.12, 0.25, 0);
    tread(o, m, t, drop * SHARE[0]);
  }
  let trick = 0;
  // A trick, if there is time for one and somebody is in the mood: the hand
  // finds the skate on the way up, then it is stretched as far as it goes, held
  // for a moment, and let go of in time for the ground.
  if (!f.over && a.flow > 2 && (!a.gear || a.gear === "KNUCKLES")) {
    const big = 0.11,
      room = all - big,
      w = smooth((room - 0.52) / 0.12);
    if (w > 0) {
      const go = min(0.34 + 0.16 * room, 0.5);
      trick = w;
      since(t, big - 0.02, 0.17, 0.5);
      until(t, big + 1.05, 0.3, late);
      before(left, go - 0.2, 0.2, 0.5);
      put(o, P.hold[0][k], w);
      since(t, big + 0.17, 0.2, 0);
      until(t, big + 1.05, 0.3, late);
      before(left, go - 0.17, 0.2, 0.5);
      put(o, P.hold[1][k], w);
    }
  }
  // Off the ground.
  if (t < 0.5 && jump > 0) {
    const two = 1 - smooth((m.speed - 1) / 2.5);
    SHARE.set(ALL);
    until(t, 0.1, 0.2, late);
    before(left, 0.05, 0.18, 0);
    // An arm that is wanted for a trick has no time to go all the way up.
    for (let i = 3; i < 7; i++)
      SHARE[i] *= 1 - trick * smooth((t - 0.03) / 0.13);
    if (two < 1) put(o, P.go[k], hop * jump);
    if (two > 0) put(o, HOP[k], hop * jump * two);
  }
  leaving(o, m, t, left, P);
  if (a.stunt) return stunt(o, m, k, P);
  if (f.over) over(o, m, k, f.backed, t / min(f.over, max(0.1, all - 0.03)), t);
}
// A trick of the player's (movement/stunts.js): goes round by itself in the time
// it has, slowly at both ends and quickly while the body is small.
function stunt(o, m, k, P) {
  const a = m.a,
    q = STUNTS[a.stunt],
    t = q.time - a.stuntT + m.ahead - m.back,
    u = clamp(t / q.time, 0, 1),
    p = u - (0.55 * sin(2 * PI * u)) / (2 * PI),
    small = smooth(u / 0.24) * (1 - smooth((u - 0.68) / 0.32)),
    id = BALLS[a.body] ? a.body : 3;
  SHARE.set(ALL);
  if (q.flip) put(o, q.turn || q.tight ? TIGHT[k] : BALLS[id][k], small);
  else if (q.turn) put(o, TIGHT[k], small);
  else if (q.roll) put(o, STAR[k], small);
  else put(o, P.hold[1][k], small);
  o[C.flip] += 2 * PI * (q.flip || 0) * p;
  o[C.turn] += 2 * PI * (q.turn || 0) * p;
  o[C.cart] -= 2 * PI * (q.roll || 0) * p;
  // Arms thrown out stop the spin.
  put(
    o,
    THROWN[k],
    smooth((u - 0.66) / 0.16) * (1 - smooth((u - 0.86) / 0.14)),
  );
  if (q.flip || q.roll) o[C.look] *= smooth(0.5 + 0.8 * cos(2 * PI * p));
}
// One arm down while the other goes up, a leg ahead while the other goes back:
// what one does to the body the other takes back.
const ROUND_IN = [0.62, 0.95, 0.85, 0.74], // seconds for once around
  ROUND_OF = [
    // forward and out in degrees, legs in metres
    [30, 20, 0.1],
    [18, 12, 0.06],
    [16, 22, 0.12],
    [36, 18, 0.11],
  ];
function tread(o, m, t, w) {
  const id = FOUR[m.a.body] ? m.a.body : 3,
    fore = ROUND_OF[id][0],
    out = ROUND_OF[id][1],
    leg = ROUND_OF[id][2],
    p = (2 * PI * t) / ROUND_IN[id],
    s = sin(p) * w,
    c = cos(p) * w,
    s2 = sin(p + 2.5) * w,
    c2 = cos(p + 2.5) * w;
  o[C.rax] += fore * DEG * s;
  o[C.raz] += out * DEG * c;
  o[C.lax] += fore * DEG * s2;
  o[C.laz] += out * DEG * c2;
  o[C.rel] += 14 * DEG * c2;
  o[C.lel] += 14 * DEG * c;
  o[C.cy] += 7 * DEG * c;
  o[C.hy] -= 7 * DEG * c;
  o[C.rFwd] += leg * s;
  o[C.lFwd] -= leg * s;
  o[C.rUp] += leg * (c + w) * 0.7;
  o[C.lUp] += leg * (w - c) * 0.7;
}
// How long somebody who has just left the ground flies on: until he is down
// again in `left` seconds, if no wall is in the way before that.
const LEGS = 4;
function room(a, left) {
  const top = max(0, a.vy) / AIR.gravityUp;
  let was = 0,
    y = a.y + 0.4;
  for (let i = 1; i <= LEGS; i++) {
    const now = (left * i) / LEGS,
      up = min(now, top),
      down = now - up,
      next =
        a.y +
        0.4 +
        a.vy * now -
        (top ? (AIR.gravityUp * up * up) / 2 + a.vy * down : 0) -
        (AIR.gravityDown * down * down) / 2,
      free = clearance(
        a.x + a.vx * was,
        y,
        a.z + a.vz * was,
        a.x + a.vx * now,
        next,
        a.z + a.vz * now,
        0.5,
      );
    if (free < 1) return was + (now - was) * free;
    was = now;
    y = next;
  }
  return left;
}
// Over once, backwards, in as much time as there is. `u` is how much of the
// flight is behind it.
function over(o, m, k, backed, u, t) {
  const id = BALLS[m.a.body] ? m.a.body : 3,
    x = clamp(u, 0, 1) * PARTED,
    n = min(PARTED - 1, Math.floor(x)),
    way = (backed ? BACKED : TURNED)[id],
    p = way[n] + (way[n + 1] - way[n]) * (x - n);
  SHARE.set(ALL);
  put(o, BALLS[id][k], tucked(backed ? u - LONG : u, id));
  if (backed) offWall(o, m, p, u, t);
  else o[C.flip] -= 2 * PI * p;
  // Juno goes round once more, about herself, with her arms held close; and to
  // stop that she throws them out wide.
  if (id === 2) {
    const v = backed ? u - LONG : u;
    o[C.turn] += m.lead * 2 * PI * smooth((u - 0.14) / 0.62);
    put(o, THROWN[k], smooth((v - 0.52) / 0.2) * (1 - smooth((v - 0.8) / 0.2)));
  }
  // Nobody looks where he is going while the world is upside down.
  o[C.look] *= smooth(0.5 + 0.8 * cos(2 * PI * p));
}

// Straight off a wall it is about the wall that he goes over, not about his own
// hips: he pushes off facing it and comes down facing away, so half a twist is
// spread over the way. And he does not begin upright.
const LEFT_AT = 1.15, // how far over he is as he leaves
  EU = new T.Euler(0, 0, 0, "XZY"),
  QA = new T.Quaternion(),
  QB = new T.Quaternion(),
  ACROSS = new T.Vector3(),
  UPWARD = new T.Vector3(0, 1, 0);
function offWall(o, m, p, u, t) {
  const x = m.a.wnx,
    z = m.a.wnz,
    up = m.axis,
    // The rig leans him by so much already.
    lean = Math.atan2(up.x * x + up.z * z, max(0.05, up.y)),
    facing = Math.atan2(-x, -z),
    half = (m.lead * PI) / 2,
    way = wrap(m.face - facing - half) + half;
  ACROSS.set(z, 0, -x).applyAxisAngle(UPWARD, -m.face);
  const gone = LEFT_AT + (2 * PI - LEFT_AT) * p;
  upright(o, gone, t, 9);
  QA.setFromAxisAngle(ACROSS, gone - lean * (1 - smooth((u - 0.5) / 0.5)));
  QA.multiply(
    QB.setFromAxisAngle(
      UPWARD,
      facing + way * smooth((u - 0.1) / 0.75) - m.face,
    ),
  );
  QA.multiply(QB.setFromEuler(EU.set(o[C.flip], o[C.turn], o[C.cart])));
  EU.setFromQuaternion(QA);
  o[C.flip] = EU.x;
  o[C.turn] = EU.y;
  o[C.cart] = EU.z;
}

// ------------------------------------------------------------- walls
// The wall is the ground here: "up" is away from it, "ahead" the way along it.
// All of it is for a wall on the right, whose upper side is to the right too:
// the right skate is the upper one. The body leans up the wall by a third of a
// right angle, so a hand is on the wall where `up` is .65 times `out`.
const WALL = {
    high: low(0.24),
    bal: 1,
    lean: 1,
    slip: 0,
    hips: [16, 10, 4],
    chest: [36, 14, 14],
    head: [-8, 0, 0],
    ra: [44, 46, 40, 10],
    la: [-10, 66, 50, 10],
    rToe: 0,
    lToe: 0,
    rPitch: 0,
    lPitch: 0,
    // Where the hand will touch the wall, when it does.
    rhw: 0,
    rh: [0.42, 0.92, 0.62],
    lhw: 0,
    lh: [0.42, 0.6, 0.8],
  },
  // One round: the lower leg pushes down the wall until it is long, and is
  // brought up again; then a short step of the upper one, passing in front.
  STROKE = {
    lead: { chest: -0.03, arm: -0.05, fore: -0.1, head: -0.02 },
    keys: [
      {
        at: 0,
        ...WALL,
        high: low(0.32),
        r: [0.14, 0.08, 0],
        rLoad: 0.9,
        l: [0.1, 0.16, 0],
        lPitch: 16,
        lKnee: -10,
        lLoad: 0.6,
        ra: [30, 52, 56, 10],
        la: [34, 44, 70, 0],
      },
      {
        at: 0.16,
        high: low(0.22),
        r: [0.1, 0.06, 0],
        rLoad: 1,
        l: [-0.2, 0.5, 0],
        lPitch: 8,
        lKnee: -14,
        lLoad: 0.3,
        chest: [36, 24, 8],
      },
      { at: 0.24, l: [-0.34, 0.56, 0.05], lPitch: 26, lKnee: -10, lLoad: 0 },
      {
        at: 0.34,
        high: low(0.2),
        r: [0.06, 0.06, 0],
        rPitch: 4,
        rLoad: 1,
        l: [-0.42, 0.34, 0.2],
        lPitch: 42,
        lKnee: 0,
        lLoad: 0,
        ra: [66, 40, 40, 0],
        la: [-44, 58, 30, 10],
      },
      { at: 0.46, l: [-0.12, 0.08, 0.16], lPitch: 20, lLoad: 0 },
      {
        at: 0.55,
        high: low(0.3),
        r: [0.06, 0.12, 0],
        rPitch: 8,
        rLoad: 0.7,
        l: [0.18, 0.06, 0],
        lPitch: 0,
        lLoad: 0.5,
        chest: [36, 8, 16],
      },
      {
        at: 0.68,
        high: low(0.26),
        r: [-0.04, 0.38, 0],
        rPitch: 6,
        rLoad: 0.2,
        l: [0.12, 0.06, 0],
        lLoad: 1,
        ra: [14, 56, 50, 10],
        la: [30, 50, 66, 0],
      },
      {
        at: 0.8,
        r: [-0.22, 0.32, 0.12],
        rPitch: 26,
        rLoad: 0,
        l: [0.08, 0.1, 0],
        lLoad: 1,
      },
      { at: 0.92, r: [0.1, 0.06, 0.05], rPitch: 4, rLoad: 0, lLoad: 1 },
    ],
  },
  STROKE_R = loop(STROKE),
  STROKE_L = flipped(STROKE_R),
  // What each of them makes of it: how much more of what.
  STYLE = [
    // Kiri: small, fists before her, elbows bent.
    {
      high: -0.05,
      chest: [6, 0, 4],
      ra: [24, -26, 58, -10],
      la: [30, -38, 66, -14],
    },
    // Bo: heavy on his feet, bent over them, one paw on the wall all the way and
    // the other hanging like a weight.
    {
      high: -0.03,
      hips: [6, 0, 0],
      chest: [16, 0, 6],
      ra: [0, 10, 10, 0],
      rhw: 0.85,
      la: [16, -24, 6, 0],
      l: [0, 0.08],
      lUp: 0,
      lPlant: 0,
      lLoad: 0,
    },
    // Juno: tall, one long line from hand to hand.
    {
      high: 0.07,
      hips: [-8, 0, 0],
      chest: [-14, 0, -14],
      ra: [-16, 26, -36, 0],
      la: [-6, 34, -28, 0],
    },
    // Vale: lies back in it, one hand trailing beside his hip, the other arm up
    // in the air.
    {
      hips: [-8, -10, -14],
      chest: [-26, -14, 18],
      head: [10, 0, 0],
      ra: [-50, -16, 14, 20],
      la: [-10, 56, -18, 10],
    },
  ].map((p) => [pose(p), turned(pose(p))]),
  // Coming on: the knees take it, the hand slaps the wall.
  MOUNT_R = pose({
    ...WALL,
    high: low(0.36),
    hips: [22, 14, 8],
    chest: [46, 20, 30],
    ra: [40, 60, 30, 0],
    rhw: 1,
    la: [-30, 86, 40, 10],
    r: [0.16, 0.14],
    l: [-0.2, 0.16],
    rLoad: 0.5,
    lLoad: 0.5,
  }),
  MOUNT_L = turned(MOUNT_R),
  // Winding up to kick off, as long as the button is held.
  COIL_R = pose({
    ...WALL,
    high: low(0.46),
    hips: [30, 16, 4],
    chest: [58, 6, 18],
    head: [-20, 0, 0],
    ra: [-34, 50, 40, 10],
    la: [-50, 54, 30, 10],
    r: [0.14, 0.15],
    l: [-0.16, 0.15],
    rLoad: 0.5,
    lLoad: 0.5,
  }),
  COIL_L = turned(COIL_R),
  // Straight up a wall. The trunk is upright an arm's length from it, which is
  // bent far ahead in this frame, and the skates are below: one leg drives down
  // the wall until it is long, the other knee comes up high, and the hand across
  // from it reaches for the next hold.
  CLIMB = cycle({
    lead: { chest: -0.02, arm: -0.04, fore: -0.06 },
    leg: [
      { at: 0, r: [0.3, 0.15, 0], rToe: 2, rPitch: 6, rKnee: 16, rLoad: 1 },
      { at: 0.14, r: [0.12, 0.14, 0], rToe: 3, rPitch: 20, rKnee: 6, rLoad: 1 },
      {
        at: 0.32,
        r: [-0.22, 0.14, 0],
        rToe: 5,
        rPitch: 40,
        rKnee: 0,
        rLoad: 1,
      },
      { at: 0.46, r: [-0.46, 0.14, 0], rToe: 5, rPitch: 54, rLoad: 0.6 },
      { at: 0.56, r: [-0.52, 0.14, 0.1], rToe: 4, rPitch: 56, rLoad: 0 },
      {
        at: 0.72,
        r: [-0.2, 0.18, 0.3],
        rToe: 6,
        rPitch: 48,
        rKnee: 22,
        rLoad: 0,
      },
      {
        at: 0.86,
        r: [0.2, 0.2, 0.24],
        rToe: 8,
        rPitch: 16,
        rKnee: 34,
        rLoad: 0,
      },
      {
        at: 0.95,
        r: [0.34, 0.17, 0.08],
        rToe: 6,
        rPitch: -4,
        rKnee: 26,
        rLoad: 0,
      },
    ],
    arm: [
      { at: 0.02, ra: [40, 26, 104, 0], rh: [0.62, 0.34, 0.3] },
      { at: 0.24, ra: [6, 32, 96, 0], rh: [0.36, 0.36, 0.46] },
      { at: 0.5, ra: [124, 14, 50, 0], rh: [1.06, 0.24, 0.2] },
      { at: 0.66, ra: [152, 10, 10, 0], rh: [1.3, 0.2, 0.06] },
      { at: 0.86, ra: [110, 20, 70, 0], rh: [0.94, 0.28, 0.12] },
    ],
    body: [
      {
        at: 0,
        bal: 0,
        fwd: 0.14,
        side: -0.02,
        high: low(0.5),
        hips: [70, 12, 10],
        chest: [102, -12, -8],
        head: [-44, 0, 0],
      },
      {
        at: 0.2,
        bal: 0,
        fwd: 0.22,
        side: -0.03,
        high: low(0.46),
        hips: [74, 2, 5],
        chest: [105, -18, -11],
      },
      {
        at: 0.38,
        bal: 0,
        fwd: 0.27,
        side: -0.01,
        high: low(0.45),
        hips: [76, -10, -7],
        chest: [105, 2, 2],
      },
    ],
  }),
  // What the kick to come does to it: both skates on the wall, wound up.
  CLING = pose({
    high: low(0.56),
    fwd: 0.16,
    hips: [66, 0, 0],
    chest: [96, 0, 0],
    r: [0.02, 0.15],
    l: [0.22, 0.15],
    rPitch: 12,
    lPitch: 0,
  });

export function alongWall(o, m) {
  const a = m.a,
    { along } = m,
    left = m.wall > 0,
    age = max(0, a.wallAge + m.ahead - m.back),
    on = 1 - smooth((age - 0.1) / 0.22),
    // It is wound up while the button is down; a short press is no kick.
    wind = a.wallHold ? smooth((age - 0.06) / 0.3) : 0;
  if (along < 1) {
    const u = (age * m.build.pace) / 0.5 + (m.lead > 0 ? 0.9 : 0.4);
    play(CLIMB, u - Math.floor(u), o, 1);
    if (wind > 0) lay(o, CLING, 0.2 * wind);
  }
  if (along > 0) stroking(o, m, left, age, on, wind);
  // The body has to come round to the wall first: a place on it is out of reach
  // until then, and an arm that was sent there would be pulled out straight. And
  // whoever is about to push himself off head on lets go of it before.
  const there = smooth((age - 0.07) / 0.12) * (1 - wind * (1 - along));
  o[C.rhw] *= there;
  o[C.lhw] *= there;
}
function stroking(o, m, left, age, on, wind) {
  const a = m.a,
    { along } = m,
    life = clamp(a.wallAge / (1.6 * (a.prof.wall || 1)), 0, 1);
  // The first push comes out of the landing on the wall.
  const u = (age * m.build.pace) / 0.72 + 0.84;
  play(left ? STROKE_L : STROKE_R, u - Math.floor(u), o, along);
  // Later the wall lets go: smaller pushes, lower, the hand down on it again.
  lay(
    o,
    left ? MOUNT_L : MOUNT_R,
    along * max(on, 0.36 * smooth((life - 0.6) / 0.3)),
  );
  if (wind > 0) lay(o, left ? COIL_L : COIL_R, along * 0.45 * wind);
  // His own way comes last: he keeps it while he lands on the wall and while he
  // winds up, and with the button down that is the whole ride.
  add(
    o,
    STYLE[STYLE[a.body] ? a.body : 3][left ? 1 : 0],
    along * (1 - 0.5 * on) * (1 - 0.2 * wind),
  );
}

// ------------------------------------------------------------- leaving a wall
// Shot off a wall on the right: both legs long against it, the shoulders
// already on their way, the arms thrown across.
const KICK = sides(
    pose({
      ...UP,
      hips: [6, 18, -4],
      chest: [10, 40, -8],
      head: [0, 0, 0],
      ra: [-30, 60, 30, 0],
      la: [128, 60, 20, 0],
      r: [-0.34, 0.26, 0.04],
      l: [-0.16, -0.06, 0.16],
      rPitch: 30,
      lPitch: 24,
    }),
  ),
  // Let go by it: the skates stay behind, the arms look for something to hold.
  PEEL = sides(
    pose({
      ...UP,
      hips: [6, 10, -8],
      chest: [12, -6, -14],
      ra: [40, 110, 40, 10],
      la: [10, 84, 40, 10],
      r: [-0.1, 0.3, 0.2],
      l: [-0.24, 0, 0.14],
      rPitch: 20,
      lPitch: 24,
    }),
  ),
  // Over the edge: the hand pushes down on it while it goes by, the hips come
  // up over it, and both legs swing through on the other side.
  // (The free hand keeps a trace of weight: without any, the place it had up the
  // wall would go on pulling, and that is at his feet once he is upright.)
  VAULT = sidesOf({
    lead: { chest: 0.01, head: -0.04 },
    out: { leg: 0.2, hips: 0.18, chest: 0.2, arms: 0.16 },
    dur: 0.42,
    keys: [
      {
        s: 0,
        ...UP,
        flip: 26,
        hips: [30, 0, 0],
        chest: [40, 0, 0],
        head: [-20, 0, 0],
        ra: [60, 24, 40, 0],
        rh: [0.46, 0.3, 1.02],
        la: [90, 30, 50, 0],
        lhw: 0.03,
        lh: [0.62, 0.36, 1.12],
        r: [-0.3, 0.14, 0.24],
        l: [-0.02, 0.14, 0.44],
        rPitch: 40,
        lPitch: 20,
      },
      {
        s: 0.09,
        ...UP,
        flip: 34,
        cart: 20,
        hips: [40, -16, 14],
        chest: [48, 10, 22],
        ra: [-10, 24, 6, 0],
        rh: [-0.06, 0.42, 0.62],
        la: [40, 110, 30, 0],
        lhw: 0.03,
        lh: [0.4, 0.76, 1.1],
        r: [-0.1, -0.24, 0.72],
        l: [0.1, 0.5, 0.74],
        rPitch: 30,
        lPitch: 30,
      },
      {
        s: 0.2,
        ...UP,
        flip: 4,
        cart: 10,
        hips: [10, -10, 8],
        chest: [28, 12, 8],
        ra: [-50, 34, 10, 0],
        rhw: 0,
        rh: [-0.5, 0.5, 0.7],
        la: [50, 104, 40, 0],
        lhw: 0.03,
        lh: [0.2, 0.7, 1.24],
        r: [0.16, -0.04, 0.44],
        l: [0.36, 0.36, 0.48],
        rPitch: 8,
        lPitch: 4,
      },
    ],
  }),
  // Straight off it, over backwards: the legs shoot out, the arms are still at
  // the wall and come over last. `upright` does the trunk.
  SHOVE = sidesOf({
    lead: { fore: -0.02 },
    out: { leg: 0.12, hips: 0.12, chest: 0.14, arms: 0.15 },
    dur: 0.32,
    keys: [
      {
        s: 0,
        ...UP,
        hips: [0, 0, 0],
        chest: [4, 0, 0],
        head: [-14, 0, 0],
        ra: [124, 24, 36, 0],
        la: [100, 26, 60, 0],
        r: [0.24, 0.13, 0.4],
        l: [0.26, 0.15, 0.5],
        rPitch: 0,
        lPitch: 0,
      },
      {
        s: 0.034,
        ...UP,
        hips: [0, 0, 0],
        chest: [6, 0, 0],
        head: [-18, 0, 0],
        ra: [130, 26, 26, 0],
        la: [112, 28, 40, 0],
        r: [-0.02, 0.13, 0.01],
        l: [0.1, 0.13, 0.04],
        rPitch: 38,
        lPitch: 24,
      },
      {
        s: 0.13,
        ...UP,
        hips: [-4, 0, 0],
        chest: [-4, 0, 0],
        head: [-20, 0, 0],
        ra: [150, 32, 14, 0],
        la: [142, 30, 18, 0],
        r: [-0.08, 0.13, 0.05],
        l: [0.06, 0.13, 0.08],
        rPitch: 46,
        lPitch: 36,
      },
      {
        s: 0.24,
        ...UP,
        hips: [0, 0, 0],
        chest: [4, 0, 0],
        head: [-12, 0, 0],
        ra: [156, 34, 18, 0],
        la: [158, 32, 18, 0],
        r: [0.06, 0.13, 0.2],
        l: [0.14, 0.13, 0.26],
        rPitch: 36,
        lPitch: 30,
      },
    ],
  }),
  // Off the end of a rail, or off its middle: both legs spring.
  SPRING = sides(
    pose({
      ...UP,
      turn: -34,
      hips: [-2, 0, -6],
      chest: [4, 30, -4],
      ra: [20, 118, 24, 10],
      la: [70, 84, 24, 0],
      r: [-0.1, 0.24, 0.06],
      l: [0.14, 0.22, 0.12],
      rPitch: 34,
      lPitch: 26,
    }),
  );
// On the wall he was upright, and off it his skates point at it: the trunk goes
// over after the legs, at the pace of the whole. `over` is how far they are.
function upright(o, over, t, most) {
  const x = over - min(most, (11 * t * t) / (t + 0.025) + 0.1);
  if (x <= 0) return;
  const more = (x * x) / (x + 0.25);
  o[C.hx] += 0.7 * more;
  o[C.cx] += more;
}
function leaving(o, m, t, left, P) {
  const a = m.a,
    { off, over } = flightOf(m),
    // For a wall on the right the poses are written, 1 is their mirror.
    k = m.wall > 0 ? 1 : 0;
  if (t > 0.6 || !off) return;
  // It leaves the wall lying on its side, and nothing turns it up at once out
  // here: it rolls over in almost half a second, the skates coming down under
  // it. The rig is faster than that; what it is ahead is taken back.
  if (off < 3 && m.along > 0) {
    const up = m.axis,
      away = -m.wall * (up.x * cos(m.face) - up.z * sin(m.face)),
      // Leaning to the other side by now is not ahead of it: nothing is taken
      // back for that, and so nothing is left of all this when it is over.
      now = max(0, Math.atan2(away, max(0.05, up.y))),
      due = 0.75 * (1 - smooth(t / min(0.45, 0.6 * (t + left))));
    o[C.cart] += m.wall * max(0, due - now) * m.along;
  }
  if (off === 1) {
    // 1 along the wall, 0 head on.
    const side = smooth(m.along);
    SHARE.set(ALL);
    until(t, 0.13, 0.22, 1);
    before(left, 0.05, 0.15, 0);
    if (side > 0) put(o, KICK[k], side);
    if (side < 1) play(SHOVE[m.lead > 0 ? 0 : 1], t, o, 1 - side);
    if (side < 1 && !over) {
      const up = m.axis,
        lean = Math.atan2(up.x * a.wnx + up.z * a.wnz, max(0.05, up.y));
      upright(o, lean * (1 - side) * (1 - smooth((t - 0.4) / 0.2)), t, 0.45);
    }
  } else if (off === 2) {
    if (m.along < 0.5)
      return play(VAULT[m.lead > 0 ? 0 : 1], t, o, smooth(left / 0.12));
    // Off the end of it, still going up, it is a leap from the lower leg. When
    // the wall lets go of somebody, he only falls off.
    const up = smooth((m.rose - 2) / 3);
    SHARE.set(ALL);
    until(t, 0.12, 0.24, 1);
    before(left, 0.05, 0.15, 0);
    if (up > 0) put(o, P.go[1 - k], up);
    SHARE.set(ALL);
    until(t, 0.08, 0.26, 1);
    before(left, 0.05, 0.15, 0);
    if (up < 1) put(o, PEEL[k], 1 - up);
  } else {
    SHARE.set(ALL);
    until(t, 0.08, 0.2, 1);
    before(left, 0.05, 0.15, 0);
    put(o, SPRING[0]);
  }
}

// ------------------------------------------------------------- rails
// Across the rail, the left skate ahead, looking along it. The skates stay
// where they are: hips, knees and arms do the balancing, and that is never
// done. `fwd` is across the rail here, `side` along it.
const RAIL = {
    turn: -66,
    slip: 1,
    high: low(0.26),
    bal: 1,
    hips: [8, 0, -4],
    chest: [18, 30, -8],
    head: [0, 0, 0],
    r: [-0.08, 0.25],
    l: [0.08, 0.25],
    rToe: -20,
    rKnee: -12,
    lToe: -6,
    rLoad: 0.48,
    lLoad: 0.52,
  },
  RAILS = [
    // Kiri: a surfer, low, the arm behind her up and bent.
    {
      high: low(0.31),
      chest: [24, 34, -10],
      ra: [-30, 100, 62, 20],
      la: [58, 52, 44, 0],
    },
    // Bo: feet wide, seat down, arms like a bear's.
    {
      high: low(0.34),
      hips: [16, 0, -2],
      chest: [30, 22, -4],
      ra: [24, 70, 56, 30],
      la: [34, 72, 60, 20],
      r: [-0.08, 0.31],
      l: [0.08, 0.31],
    },
    // Juno: tall, long arms, one far ahead and one far behind.
    {
      high: low(0.17),
      hips: [2, 0, -2],
      chest: [6, 38, -4],
      ra: [-44, 82, 6, 0],
      la: [80, 40, 6, 0],
      r: [-0.06, 0.2],
      l: [0.06, 0.26],
    },
    // Vale: leans back on the rear skate as if it were a sofa.
    {
      high: low(0.27),
      side: -0.07,
      hips: [-2, 0, -14],
      chest: [2, 30, 6],
      ra: [-16, 60, 30, 10],
      la: [50, 88, 20, 0],
      rLoad: 0.62,
      lLoad: 0.38,
      l: [0.08, 0.3],
    },
  ].map((p) => pose({ ...RAIL, ...p })),
  // Tipping towards the toes, and what is done about it: the seat goes back, the
  // chest down, the arms round the other way. As much again when it is the heels.
  TIP = pose({
    fwd: 0.06,
    hips: [-15, 0, 0],
    chest: [18, 6, 0],
    ra: [34, 22, 10, 0],
    la: [-38, 24, -10, 0],
  }),
  // The weight goes to the skate in front, and back again.
  PRESS = pose({
    side: 0.08,
    hips: [0, 6, -9],
    chest: [0, -8, 8],
    ra: [0, -26, 0, 0],
    la: [0, 26, 0, 0],
    rLoad: -0.22,
    lLoad: 0.22,
  }),
  // Coming down on it, or losing it for a moment: right down, arms up.
  ONTO = pose({
    high: low(0.42),
    hips: [22, 0, -4],
    chest: [42, 24, -8],
    ra: [4, 124, 36, 20],
    la: [34, 116, 36, 0],
  }),
  // For a blow he stands along the rail, one skate behind the other: it is
  // written for somebody who faces the front, and says nothing about the turn.
  BOUT = pose({
    turn: 0,
    slip: 0,
    high: low(0.2),
    hips: [10, 0, 0],
    chest: [22, 0, 0],
    r: [-0.26, 0.03],
    l: [0.26, 0.03],
    rToe: 0,
    lToe: 0,
    rKnee: 0,
    rLoad: 0.5,
    lLoad: 0.5,
  }),
  // How restless each of them stands: once around, how far, how often a slip.
  FIDGET = [
    [1.35, 1, 1.5],
    [0.85, 0.8, 2.3],
    [1.05, 0.55, 3.1],
    [0.95, 1.15, 1.9],
  ];
// Never the same twice: two waves that have nothing to do with each other.
const waver = (t, rate, id) =>
  0.8 * sin(2 * PI * rate * t + id) +
  0.5 * sin(2 * PI * rate * 0.61 * t + id * 2.3);
function sway(o, p, body, arms) {
  for (let i = 0; i < p.ch.length; i++) {
    const c = p.ch[i];
    o[c] += p.x[i] * (PIECE[PART[c]] > 2 ? arms : body);
  }
}
export function alongRail(o, m) {
  const id = RAILS[m.a.body] ? m.a.body : 3,
    rate = FIDGET[id][0],
    far = FIDGET[id][1],
    every = FIDGET[id][2],
    now = m.time - m.back + id * 0.7,
    t = max(0, m.landT - m.back),
    // It takes a moment to have it.
    big = far * (1 + 0.9 * Math.exp(-t * 2.6)),
    // Now and then a skate slips: down it goes, and up again slower.
    slip = (now / every) % 1,
    lost = smooth(slip / 0.07) * (1 - smooth((slip - 0.09) / 0.26));
  lay(o, RAILS[id]);
  const w = waver(now, rate, id) * big + 0.7 * lost,
    // The arms are behind what the hips do.
    late = waver(now - 0.08, rate, id) * big - 0.6 * lost;
  sway(o, TIP, w, late);
  const p = sin(now * 2.9 + id * 1.3) * far;
  sway(o, PRESS, p, p);
  lay(o, ONTO, max(1 - smooth((t - 0.08) / 0.3), 0.55 * lost * smooth(t)));
  o[C.high] -= (0.05 * (0.5 - 0.5 * sin(now * 5.3 + id)) + 0.03 * w * w) / TALL;
  // The rail hums.
  o[C.high] += sin(now * 88) * 0.002;
  const mv = m.a.move;
  if (mv)
    lay(o, BOUT, 1 - smooth((m.a.mt - m.back - mv.w - mv.a) / (mv.r || 0.2)));
}

// ------------------------------------------------------------- landing
// How deep the knees give is up to a spring (ANIM.legs): it depends on how hard
// it lands, and the hips are lowest after 0.08 to 0.12 seconds. What the rest
// does about it is here, in three strengths that are mixed by the impact. `s` is
// seconds after the skates touch. The ankles and knees go first, then the hips,
// the trunk .03 later, the head nods, and the arms come down past the body and
// swing up again. From the bottom of it the front leg makes the next push.
// `rise` and `arms`: what the arms do on the way up, and until when.
const down = ({
    deep,
    then,
    rise,
    hold,
    up,
    end,
    legs,
    arms = up * 0.62,
    fall,
  }) =>
    sidesOf({
      lead: {
        leg: 0.03,
        chest: -0.03,
        head: -0.055,
        arm: -0.045,
        fore: -0.06,
        hand: -0.045,
      },
      out: { leg: legs, hips: up, chest: up, head: up, arms },
      dur: end,
      keys: [
        // As it came down, see MEET.
        {
          s: 0,
          high: low(0.05),
          hips: [6, -8, 0],
          chest: [14, 6, 0],
          head: [4, 0, 0],
          ra: [0, 92, 46, 10],
          la: [40, 56, 36, 10],
          r: [-0.16, 0.14],
          l: [0.24, 0.15],
          rPitch: 0,
          rToe: 3,
          lToe: 3,
          rLoad: 0.5,
          lLoad: 0.5,
        },
        // As one brakes: most of the way at once.
        ...(fall ? [{ s: 0.045, high: 1 - 0.82 * (1 - deep.high) }] : []),
        { s: 0.11, ...deep },
        { s: 0.12 + hold, ...deep, ...then },
        {
          s: up,
          high: low(0.19),
          hips: [12, 2, 0],
          chest: [36, -4, 0],
          head: [-6, 0, 0],
          ra: [42, 50, 50, 0],
          la: [-24, 52, 40, 0],
          r: [-0.12, 0.13],
          l: [0.16, 0.12],
          rPitch: 0,
          rLoad: 0.35,
          lLoad: 0.65,
          ...rise,
        },
      ],
    }),
  // From low down the arms are still out when the knees have given already; then
  // one swings ahead and one back, into the next push.
  SOFT = down({
    hold: 0,
    up: 0.27,
    end: 0.56,
    legs: 0.24,
    arms: 0.33,
    // All of him goes over onto the front leg: the other one pushes next.
    rise: {
      side: 0.07,
      hips: [14, 10, -5],
      chest: [32, 20, -13],
      head: [-4, 0, 6],
      ra: [66, 12, 84, 0],
      la: [-62, 52, 14, 0],
      r: [-0.16, 0.15],
      l: [0.12, 0.08],
      rLoad: 0.2,
      lLoad: 0.8,
    },
    deep: {
      high: low(0.16),
      hips: [12, -8, -2],
      chest: [28, 10, 4],
      head: [6, 0, 0],
      ra: [2, 72, 30, 0],
      la: [36, 54, 40, 0],
      r: [-0.18, 0.14],
      l: [0.2, 0.14],
      rPitch: 0,
      rLoad: 0.45,
      lLoad: 0.55,
    },
  }),
  HARD = down({
    hold: 0.05,
    up: 0.42,
    end: 0.6,
    legs: 0.22,
    deep: {
      high: low(0.27),
      hips: [24, -4, 0],
      chest: [50, 12, 2],
      head: [2, 0, 0],
      ra: [20, 72, 24, 0],
      la: [-34, 58, 30, 0],
      r: [-0.28, 0.1],
      l: [0.24, 0.17],
      rPitch: 34,
      rKnee: -6,
      rLoad: 0.45,
      lLoad: 0.55,
    },
  }),
  // From really high up: a hand on the ground, the other arm up behind, and
  // for a moment it goes no further. For the hand to get there the shoulder has
  // to: the trunk lies level, over to that side. While it is down there all of
  // it still gives, the elbow too, and the head is up again first. Everybody in
  // their own way.
  HARDEST = [
    // Kiri: three points and up again.
    {
      hold: 0.08,
      up: 0.44,
      end: 0.62,
      legs: 0.24,
      deep: {
        high: low(0.55),
        hips: [30, 14, 4],
        chest: [73, 32, 14],
        head: [-8, -8, 0],
        ra: [76, 26, 36, 0],
        rh: [0.42, 0.2, 0],
        rw: [-74, 0, 0],
        la: [-62, 40, 30, 0],
        l: [0.3, 0.17],
        r: [-0.5, 0.09],
        rPitch: 66,
        rKnee: -4,
        fwd: 0.1,
        rLoad: 0.3,
        lLoad: 0.7,
      },
      then: {
        high: low(0.58),
        chest: [76, 38, 18],
        head: [-26, -14, 0],
        la: [-80, 52, 28, 0],
      },
    },
    // Bo: a fist into the ground, and a long heave.
    {
      hold: 0.13,
      up: 0.56,
      end: 0.8,
      legs: 0.34,
      deep: {
        high: low(0.57),
        hips: [30, 6, 6],
        chest: [78, 26, 23],
        head: [-10, 0, 0],
        ra: [60, 60, 34, 0],
        rh: [0.36, 0.32, 0.03],
        rw: [-52, 0, 0],
        la: [-26, 70, 56, 0],
        l: [0.28, 0.28],
        r: [-0.54, 0.2],
        rPitch: 64,
        rKnee: -4,
        lKnee: 6,
        fwd: 0.1,
        rLoad: 0.32,
        lLoad: 0.68,
      },
      then: {
        high: low(0.62),
        chest: [83, 32, 29],
        head: [-26, -6, 0],
        la: [-42, 80, 48, 0],
      },
    },
    // Juno: a lunge, one leg long behind her, arms like wings.
    {
      hold: 0.1,
      up: 0.5,
      end: 0.7,
      legs: 0.28,
      deep: {
        high: low(0.57),
        hips: [30, 10, 6],
        chest: [76, 24, 21],
        head: [-10, 0, 0],
        ra: [56, 52, 30, 0],
        rh: [0.36, 0.28, 0.03],
        rw: [-44, 0, 0],
        la: [-38, 84, 28, 0],
        l: [0.26, 0.12],
        r: [-0.62, 0.1],
        rPitch: 68,
        rKnee: -4,
        rLoad: 0.26,
        lLoad: 0.74,
      },
      then: {
        high: low(0.6),
        chest: [80, 32, 28],
        head: [-26, -8, 0],
        la: [-54, 96, 26, 0],
      },
    },
    // Vale: to one side, a leg long beside him, the other arm up at the sky.
    {
      hold: 0.1,
      up: 0.5,
      end: 0.74,
      legs: 0.28,
      deep: {
        high: low(0.52),
        hips: [32, 4, 10],
        chest: [72, 26, 24],
        head: [-12, 6, -6],
        ra: [56, 58, 34, 0],
        rh: [0.32, 0.32, 0.02],
        rw: [-60, 0, 0],
        la: [-20, 118, 32, 0],
        l: [0.22, 0.66],
        r: [-0.12, 0.12],
        rPitch: 12,
        lToe: 14,
        rLoad: 0.8,
        lLoad: 0.2,
      },
      then: {
        high: low(0.55),
        chest: [74, 38, 30],
        head: [-26, 10, -10],
        la: [-34, 138, 28, 0],
      },
    },
  ].map((q) =>
    down({ ...q, fall: true }).map((c) =>
      // When the hand pushes off again.
      Object.assign(c, { lets: 0.15 + q.hold }),
    ),
  );

export function land(o, m) {
  const t = max(0, m.landT - m.back),
    hit = m.impact,
    k = m.lead > 0 ? 0 : 1,
    hard = smooth((hit - 7) / 8),
    // Even from low down everybody lands a little like themselves.
    most = 0.4 * smooth((hit - 6) / 6) + 0.6 * smooth((hit - 14) / 7),
    H = HARDEST[m.a.body] || HARDEST[3];
  if (hit < 1.5 || t > H[k].dur) return;
  if (hard < 1) play(SOFT[k], t, o, smooth((hit - 1.5) / 6) * during(SOFT, t));
  if (hard > 0) play(HARD[k], t, o, hard * during(HARD, t));
  if (most > 0) play(H[k], t, o, most);
  // The knees give by themselves when a body comes down (motion.js). That is a
  // part of the depth written here and not more of it: legs fold only so far.
  const sunk = max(0, m.s[0]);
  o[C.high] = min(1, o[C.high] + (sunk * most) / TALL);
  // Hands go down with the hips then. The ground does not.
  o[C.rhy] += sunk;
  o[C.lhy] += sunk;
  // The ground is out of reach until the knees have given and the trunk is down.
  // Who does not go down that far only lets the arm hang.
  const reach =
    smooth((t - 0.05) / 0.08) *
    (1 - smooth((t - H[k].lets) / 0.12)) *
    smooth((most - 0.45) / 0.4);
  // A hand that carries something stays where it carries it: what is in it
  // would be in the ground first.
  const gear = m.a.gear,
    left = gear === "SLINGSHOT";
  o[C.rhw] *= gear && gear !== "KNUCKLES" && !left ? 0 : reach;
  o[C.lhw] *= left ? 0 : reach;
}
const during = (c, t) => (t < c[0].dur ? 1 : 0);
