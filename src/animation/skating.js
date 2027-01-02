// How the skaters skate: standing, the stride, curves, slides, in the air, on
// walls and rails, and coming down again. AUTHORING.md explains the poses.
// Everything a blow or a hit does not say about the body comes from here.
import {
  C,
  PARTS,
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
import { fly, land, alongWall, alongRail } from "./air.js";
import {
  PI,
  sin,
  cos,
  abs,
  min,
  max,
  floor,
  exp,
  hypot,
  atan2,
  clamp,
  smooth,
  wrap,
  against,
} from "../core/math.js";
import { spring } from "./springs.js";
import { ANIM, DODGE } from "../core/config.js";
const DEG = PI / 180,
  STEP = 1 / 60, // seconds the game moves at a time
  // `high` for hips that are so many metres lower than on straight legs.
  low = (m) => 1 - m / TALL,
  // A motion that no blow gives its beats: when each part goes back to the
  // stride, `out`, is in seconds here. Arms, legs, hips, chest and head.
  once = ({ out, ...def }) => {
    const c = clip(def),
      from = (p) =>
        /leg$/.test(p)
          ? out.leg
          : /^[rl](arm|fore|wrist|hand)$/.test(p)
            ? out.arms
            : (out[p] ?? out.hips);
    c.fade = Float32Array.from(
      PARTS.flatMap((p) => [min(c.dur - 0.01, from(p)), c.dur]),
    );
    return c;
  };

// ------------------------------------------------------------- standing
// The pose all others are laid over, so it says something about everything.
const STAND = pose({
    high: low(0.04),
    bal: 1,
    lean: 1,
    look: 1,
    loose: 1,
    hips: [2, -6, 1],
    chest: [5, -4, 0],
    head: [0, 0, 0],
    ra: [-20, 26, 74, -8],
    la: [-22, 28, 70, -4],
    rw: [0, 0, 0],
    lw: [0, 0, 0],
    r: [-0.03, 0.13],
    l: [0.09, 0.15],
    rToe: 18,
    lToe: 5,
    rPitch: 0,
    lPitch: 0,
    rEdge: 0,
    lEdge: 0,
    rKnee: 0,
    lKnee: 0,
    rLoad: 0.62,
    lLoad: 0.38,
  }),
  // Letting it roll: both skates down, one ahead of the other, hands low.
  GLIDE = pose({
    high: low(0.13),
    bal: 1,
    hips: [9, -10, 0],
    chest: [28, -6, 0],
    ra: [0, 33, 62, 0],
    la: [-20, 33, 74, 8],
    r: [-0.12, 0.11],
    l: [0.14, 0.09],
    rToe: 2,
    lToe: 1,
    rLoad: 0.48,
    lLoad: 0.52,
  }),
  // The same when it is fast: folded up small, hands before the knees.
  TUCK = pose({
    high: low(0.23),
    bal: 1,
    hips: [20, -6, 0],
    chest: [55, -4, 0],
    ra: [14, 30, 112, -6],
    la: [10, 32, 118, 4],
    r: [-0.12, 0.1],
    l: [0.16, 0.09],
    rToe: 2,
    lToe: 1,
    rLoad: 0.5,
    lLoad: 0.5,
  });

// Faster than anybody can skate, and no boost any more: who does not push has to
// be small. Down until the trunk is nearly level, both skates on the ground, one
// ahead, and what the ground does goes into the knees. Kiri has her fists before
// her chin, as on skis; Bo leans on both thighs; Juno has a forearm on one and
// the other hand on her back; Vale has both of them there.
const small = (p) =>
    pose({
      high: low(0.37),
      bal: 1,
      fwd: 0,
      hips: [40, -5, 0],
      chest: [72, -6, 0],
      head: [-4, 0, 0],
      r: [-0.13, 0.1],
      l: [0.17, 0.09],
      rToe: 2,
      lToe: 1,
      rPitch: 0,
      lPitch: 0,
      ...p,
    }),
  SMALL = [
    small({ ra: [102, 2, 106, -20], la: [108, 0, 102, -18] }),
    small({
      chest: [66, -5, 0],
      ra: [62, 20, 84, -10],
      la: [70, 20, 78, -10],
      r: [-0.12, 0.14],
      l: [0.17, 0.13],
    }),
    small({ ra: [70, 14, 84, -14], la: [-28, 24, 128, -84] }),
    small({ ra: [-24, 24, 112, -86], la: [-30, 28, 122, -82] }),
  ];

// ------------------------------------------------------------- waiting
// Nobody stands like anybody else. `about` is with nobody near, `ready` with a
// foe in reach; both go round and round, in so many seconds. `beat`: how often
// a second it goes down in the knees, and how many metres.
const WAIT = [
  // Kiri cannot keep still: from skate to skate, fists half up, wheels rolling.
  {
    time: 3.1,
    beat: [2.1, 0.009],
    about: loop({
      lead: { chest: -0.025, arm: -0.03, fore: -0.05, head: -0.05 },
      keys: [
        {
          at: 0,
          high: low(0.07),
          hips: [5, -12, -6],
          chest: [12, 0, 6],
          head: [-2, 2, -5],
          ra: [-22, 24, 58, 2],
          la: [30, 14, 116, -24],
          r: [-0.06, 0.11],
          l: [0.17, 0.15],
          rToe: 16,
          lToe: 8,
          rLoad: 0.88,
          lLoad: 0.12,
        },
        {
          at: 0.26,
          high: low(0.055),
          hips: [4, -8, -6],
          chest: [9, 4, 6],
          ra: [-14, 23, 64, 0],
          la: [22, 15, 120, -20],
          r: [-0.05, 0.11],
          l: [0.02, 0.16],
          rLoad: 0.86,
          lLoad: 0.14,
        },
        { at: 0.37, high: low(0.03), hips: [4, 0, 0], chest: [8, 0, 0] },
        {
          at: 0.5,
          high: low(0.07),
          hips: [5, 8, 6],
          chest: [12, -6, -6],
          head: [-2, -4, 5],
          ra: [32, 14, 116, -24],
          la: [-24, 24, 58, 2],
          r: [0.13, 0.16],
          l: [-0.02, 0.11],
          rLoad: 0.12,
          lLoad: 0.88,
        },
        {
          at: 0.76,
          high: low(0.055),
          hips: [4, 2, 6],
          chest: [9, -10, -6],
          ra: [24, 15, 120, -20],
          la: [-16, 23, 64, 0],
          r: [-0.03, 0.16],
          l: [0, 0.11],
          rLoad: 0.14,
          lLoad: 0.86,
        },
        { at: 0.88, high: low(0.03), hips: [4, -4, 0], chest: [8, -2, 0] },
      ],
    }),
    // Never on her heels: on to the front skate, off it again, light in between,
    // sideways on, the fists going round.
    ready: loop({
      lead: { chest: -0.03, arm: -0.045, fore: -0.07, head: -0.02 },
      keys: [
        {
          at: 0,
          high: low(0.18),
          hips: [9, -32, -4],
          chest: [18, -32, 6],
          head: [0, 0, -3],
          ra: [26, 16, 138, -14],
          la: [60, 4, 100, -18],
          r: [-0.22, 0.12],
          l: [0.12, 0.12],
          rToe: 30,
          lToe: -2,
          rPitch: 6,
          rLoad: 0.86,
          lLoad: 0.14,
        },
        {
          at: 0.2,
          high: low(0.07),
          hips: [6, -26, 0],
          chest: [12, -24, 0],
          ra: [38, 12, 130, -18],
          la: [46, 8, 122, -16],
          r: [-0.15, 0.12],
          l: [0.24, 0.11],
          rPitch: 16,
          rLoad: 0.5,
          lLoad: 0.5,
        },
        {
          at: 0.38,
          high: low(0.19),
          hips: [11, -16, 5],
          chest: [25, -8, -8],
          head: [0, 0, 4],
          ra: [54, 6, 118, -26],
          la: [30, 14, 132, -14],
          r: [-0.06, 0.13],
          l: [0.3, 0.1],
          rPitch: 22,
          rLoad: 0.2,
          lLoad: 0.8,
        },
        {
          at: 0.56,
          high: low(0.1),
          hips: [8, -20, 2],
          chest: [17, -16, -3],
          ra: [40, 12, 128, -20],
          la: [40, 10, 124, -16],
          r: [-0.08, 0.12],
          l: [0.25, 0.11],
          rPitch: 18,
          rLoad: 0.4,
          lLoad: 0.6,
        },
        {
          at: 0.7,
          high: low(0.17),
          hips: [9, -26, -2],
          chest: [19, -26, 3],
          r: [-0.17, 0.12],
          l: [0.18, 0.12],
          rPitch: 10,
          rLoad: 0.64,
          lLoad: 0.36,
        },
        {
          at: 0.86,
          high: low(0.1),
          hips: [7, -30, -3],
          chest: [14, -32, 4],
          ra: [30, 14, 134, -14],
          la: [54, 6, 108, -18],
          r: [-0.21, 0.12],
          l: [0.12, 0.12],
          rPitch: 6,
        },
      ],
    }),
  },
  // Bo stands like a door, wide, and breathes. Now and then his neck cracks.
  {
    time: 6.2,
    beat: [0, 0],
    about: loop({
      lead: { chest: -0.01, arm: -0.02, fore: -0.03 },
      keys: [
        {
          at: 0,
          high: low(0.09),
          hips: [3, -5, -3],
          chest: [7, -6, 2],
          head: [6, 0, 0],
          ra: [-2, 22, 34, -6],
          la: [4, 24, 38, -8],
          r: [-0.05, 0.25],
          l: [0.09, 0.27],
          rToe: 22,
          lToe: 16,
          rKnee: 4,
          lKnee: 4,
          rLoad: 0.7,
          lLoad: 0.3,
        },
        {
          at: 0.18,
          high: low(0.07),
          hips: [1, -5, -3],
          chest: [-4, -4, 2],
          head: [2, 2, 0],
          ra: [-10, 33, 26, 8],
          la: [-6, 35, 28, 6],
          rLoad: 0.68,
          lLoad: 0.32,
        },
        {
          at: 0.36,
          high: low(0.1),
          hips: [4, 2, 3],
          chest: [8, 2, -2],
          head: [8, -2, 0],
          ra: [4, 22, 40, -8],
          la: [-2, 21, 34, -6],
          rLoad: 0.3,
          lLoad: 0.7,
        },
        {
          at: 0.52,
          chest: [-2, 6, -3],
          head: [6, 6, 14],
          ra: [-6, 28, 34, 0],
          la: [-20, 36, 52, 4],
        },
        {
          at: 0.62,
          high: low(0.075),
          chest: [-3, -2, 0],
          head: [-4, 0, 2],
          ra: [-16, 34, 48, 4],
          la: [-14, 34, 46, 4],
        },
        {
          at: 0.72,
          chest: [0, -8, 3],
          head: [6, -6, -14],
          ra: [-20, 36, 52, 4],
          la: [-4, 28, 34, 0],
          rLoad: 0.34,
          lLoad: 0.66,
        },
        { at: 0.86, high: low(0.1), chest: [8, -6, 1], head: [9, 0, 0] },
      ],
    }),
    // Low and square, from one leg to the other like a bear, both paws open, one
    // ahead and one wide.
    ready: loop({
      lead: { chest: -0.025, arm: -0.05, fore: -0.08, head: -0.03 },
      keys: [
        {
          at: 0,
          high: low(0.21),
          hips: [11, -18, -5],
          chest: [23, -22, 9],
          head: [2, 0, -6],
          ra: [16, 46, 66, 2],
          la: [66, 26, 62, -10],
          r: [-0.16, 0.25],
          l: [0.17, 0.24],
          rToe: 26,
          lToe: 6,
          rLoad: 0.86,
          lLoad: 0.14,
        },
        {
          at: 0.25,
          high: low(0.12),
          hips: [7, -12, 0],
          chest: [12, -12, 0],
          ra: [38, 50, 60, 2],
          la: [40, 50, 58, 0],
          rLoad: 0.5,
          lLoad: 0.5,
        },
        {
          at: 0.5,
          high: low(0.22),
          hips: [12, -6, 5],
          chest: [26, 4, -9],
          head: [2, 0, 6],
          ra: [68, 24, 60, -12],
          la: [18, 46, 68, 2],
          r: [-0.13, 0.25],
          l: [0.21, 0.24],
          rLoad: 0.16,
          lLoad: 0.84,
        },
        {
          at: 0.75,
          high: low(0.13),
          hips: [8, -12, 0],
          chest: [14, -10, 0],
          ra: [42, 48, 62, 2],
          la: [36, 50, 60, 0],
          rLoad: 0.5,
          lLoad: 0.5,
        },
      ],
    }),
  },
  // Juno stands as at the bar: one skate turned out behind the other, a hand on
  // her hip, chin up. She hardly moves, and she knows it.
  {
    time: 7,
    beat: [0, 0],
    about: loop({
      lead: { chest: -0.01, arm: -0.03, fore: -0.05, wrist: -0.08 },
      keys: [
        {
          at: 0,
          high: low(0.02),
          hips: [0, -20, -6],
          chest: [-2, -10, 6],
          head: [-5, 4, -4],
          ra: [-6, 17, 20, -18],
          rw: [16, 0, 0],
          la: [-32, 48, 98, -52],
          r: [-0.12, 0.05],
          l: [0.11, 0.07],
          rToe: 62,
          lToe: 0,
          lKnee: 0,
          rLoad: 0.84,
          lLoad: 0.16,
        },
        {
          at: 0.28,
          high: low(0.012),
          hips: [-1, -22, -7],
          chest: [-5, -12, 7],
          head: [-7, 10, -5],
          ra: [-2, 20, 18, -14],
          rw: [22, 0, 0],
          la: [-34, 52, 98, -52],
          l: [0.13, 0.07],
        },
        {
          at: 0.52,
          high: low(0.022),
          hips: [1, -14, -4],
          chest: [-2, -2, 4],
          head: [-5, -16, 2],
          ra: [6, 16, 30, -24],
          rw: [8, 0, 0],
          la: [-30, 46, 98, -52],
          l: [0.06, 0.08],
          rLoad: 0.72,
          lLoad: 0.28,
        },
        {
          at: 0.78,
          high: low(0.012),
          hips: [0, -16, -5],
          chest: [-4, -4, 5],
          head: [-7, -8, 0],
          ra: [0, 18, 24, -20],
          rw: [18, 0, 0],
          la: [-32, 50, 98, -52],
          l: [0.08, 0.08],
          rLoad: 0.78,
          lLoad: 0.22,
        },
      ],
    }),
    // Tall and side on. The front hand measures him, comes back, and asks him in;
    // she rolls on to the front skate with it and off again, without any haste.
    ready: loop({
      lead: {
        chest: -0.03,
        arm: -0.05,
        fore: -0.09,
        wrist: -0.13,
        head: -0.02,
      },
      keys: [
        {
          at: 0,
          high: low(0.045),
          hips: [3, -40, -5],
          chest: [4, -40, 7],
          head: [-4, 0, -4],
          ra: [8, 24, 126, -10],
          la: [80, 6, 26, -8],
          lw: [22, 0, 0],
          r: [-0.22, 0.08],
          l: [0.2, 0.05],
          rToe: 48,
          lToe: 0,
          rLoad: 0.86,
          lLoad: 0.14,
        },
        {
          at: 0.18,
          high: low(0.06),
          chest: [5, -38, 5],
          la: [74, 8, 44, -8],
          lw: [-30, 0, 0],
        },
        {
          at: 0.44,
          high: low(0.14),
          hips: [8, -26, 4],
          chest: [17, -20, -6],
          head: [-2, 0, 4],
          ra: [48, 10, 104, -26],
          la: [36, 18, 96, -4],
          lw: [0, 0, 0],
          r: [-0.13, 0.08],
          l: [0.31, 0.05],
          rLoad: 0.24,
          lLoad: 0.76,
        },
        {
          at: 0.62,
          high: low(0.125),
          hips: [7, -28, 3],
          chest: [14, -24, -4],
          ra: [40, 14, 110, -22],
          la: [44, 14, 84, -6],
          r: [-0.15, 0.08],
          l: [0.29, 0.05],
          rLoad: 0.34,
          lLoad: 0.66,
        },
        {
          at: 0.84,
          high: low(0.055),
          hips: [4, -38, -4],
          chest: [6, -38, 5],
          ra: [14, 22, 124, -12],
          la: [74, 6, 44, -10],
          lw: [6, 0, 0],
          r: [-0.21, 0.08],
          l: [0.21, 0.05],
          rLoad: 0.78,
          lLoad: 0.22,
        },
      ],
    }),
  },
  // Vale hangs in his hip and hears music.
  {
    time: 5,
    beat: [1.6, 0.011],
    about: loop({
      lead: { chest: -0.02, arm: -0.04, fore: -0.07, head: -0.03 },
      keys: [
        {
          at: 0,
          high: low(0.075),
          fwd: 0.03,
          hips: [-5, 8, -10],
          chest: [6, -8, 9],
          head: [4, -4, -10],
          ra: [-18, 32, 26, -16],
          la: [14, 28, 30, -10],
          r: [-0.03, 0.12],
          l: [0.16, 0.2],
          rToe: 10,
          lToe: 26,
          lKnee: 10,
          rLoad: 0.88,
          lLoad: 0.12,
        },
        {
          at: 0.4,
          high: low(0.065),
          hips: [-4, 2, -11],
          chest: [9, -14, 10],
          head: [6, 8, -6],
          ra: [-4, 30, 30, -12],
          la: [2, 30, 24, -14],
          rLoad: 0.86,
          lLoad: 0.14,
        },
        {
          at: 0.56,
          high: low(0.09),
          hips: [-5, -10, 9],
          chest: [8, 10, -8],
          head: [3, 6, 9],
          ra: [16, 28, 32, -10],
          la: [-16, 33, 26, -16],
          r: [0.05, 0.16],
          l: [0.05, 0.15],
          rToe: 20,
          lToe: 14,
          rLoad: 0.2,
          lLoad: 0.8,
        },
        {
          at: 0.84,
          high: low(0.07),
          hips: [-4, -4, 9],
          chest: [6, 14, -9],
          head: [5, -8, 6],
          ra: [4, 30, 26, -14],
          la: [-6, 31, 28, -12],
          rLoad: 0.24,
          lLoad: 0.76,
        },
      ],
    }),
    // Hands low, and never where they were: he ducks under blows that nobody has
    // struck yet, from one side to the other.
    ready: loop({
      lead: {
        chest: -0.04,
        arm: -0.07,
        fore: -0.11,
        wrist: -0.14,
        head: -0.03,
      },
      keys: [
        {
          at: 0,
          high: low(0.13),
          hips: [4, -30, -8],
          chest: [12, -38, 13],
          head: [0, 0, -8],
          ra: [24, 24, 120, -14],
          la: [34, 28, 54, -10],
          r: [-0.17, 0.17],
          l: [0.19, 0.16],
          rToe: 30,
          lToe: 4,
          rLoad: 0.86,
          lLoad: 0.14,
        },
        {
          at: 0.26,
          high: low(0.27),
          hips: [14, -18, 0],
          chest: [36, -18, 1],
          head: [-4, 0, 0],
          ra: [44, 22, 104, -20],
          la: [6, 38, 66, 0],
          rLoad: 0.52,
          lLoad: 0.48,
        },
        {
          at: 0.5,
          high: low(0.13),
          hips: [5, -8, 8],
          chest: [15, 6, -13],
          head: [0, 0, 8],
          ra: [56, 12, 96, -26],
          la: [-8, 38, 80, 2],
          r: [-0.13, 0.17],
          l: [0.23, 0.15],
          rLoad: 0.14,
          lLoad: 0.86,
        },
        {
          at: 0.76,
          high: low(0.26),
          hips: [14, -20, 0],
          chest: [34, -18, 1],
          head: [-4, 0, 0],
          ra: [34, 26, 112, -14],
          la: [22, 34, 60, -4],
          rLoad: 0.48,
          lLoad: 0.52,
        },
      ],
    }),
  },
];

// ------------------------------------------------------------- four ways to skate
// One stride is written below, and each of the four makes their own of it:
//   Kiri  small and quick, on springs: short pushes, heels up behind her, the
//         elbows folded and close, fists before her like a runner
//   Bo    heavy, low and wide: all of him goes over onto each skate and rolls
//         there, long arms sweep slowly past it, skates hardly leave the ground
//   Juno  tall and exact, on a narrow line: she stands long on one skate, the
//         other leg stretched behind; one hand on her back, one arm that swings
//   Vale  loose: hips low and thrown from side to side, the left shoulder ahead
//         and that arm trailing, a foot that crosses behind, an elbow thrown up
//         and out as each push ends
// How much of it is `way` in ANIM.build. The arms are written out here: in front,
// on the way back, behind, and on the way ahead; `end` is where it goes from
// there before it comes back. For rolling, striding, sprinting, with boost, and
// racing.
// prettier-ignore
const ARMS = [
  { lag: 0.5, wrist: [8, -6], at: [
    [[38, 0, 92, -24], [14, 24, 76, -8], [-14, 30, 62, 2], [12, 26, 72, -8]],
    [[60, -2, 94, -28], [28, 30, 76, -4], [-6, 40, 58, 6], [26, 32, 76, -2]],
    [[78, -4, 98, -30], [42, 36, 74, 0], [0, 46, 52, 8], [40, 38, 74, 0]],
    [[96, -4, 98, -28], [56, 38, 76, 2], [4, 50, 48, 10], [50, 40, 76, 2]],
    [[92, -4, 98, -28], [56, 40, 74, 2], [10, 50, 50, 10], [52, 42, 74, 4]],
  ] },
  { lag: 1.35, wrist: [10, -20], at: [
    [[44, 2, 42, -16], [6, 30, 30, -4], [-42, 46, 14, 4], [6, 28, 34, -6]],
    [[80, 0, 50, -22], [22, 46, 34, 0], [-52, 60, 12, 8], [20, 45, 44, -4]],
    [[102, -4, 60, -26], [36, 51, 42, 2], [-50, 64, 10, 8], [36, 51, 50, 0]],
    [[122, -4, 66, -26], [44, 52, 46, 4], [-50, 66, 8, 8], [40, 51, 54, 2]],
    [[108, -2, 66, -26], [44, 48, 46, 4], [-40, 62, 10, 8], [44, 47, 52, 2]],
  ] },
  { lag: 1, wrist: [2, -8], at: [
    [[22, 18, 34, -8], [2, 26, 30, 0], [-26, 36, 26, 4], [2, 26, 30, -2]],
    [[52, 4, 44, -16], [20, 28, 36, -2], [-34, 46, 24, 6], [20, 28, 36, -4]],
    [[70, 0, 48, -18], [30, 32, 40, 0], [-38, 50, 22, 8], [32, 32, 42, -2]],
    [[92, -4, 50, -18], [42, 34, 44, 0], [-42, 54, 22, 8], [40, 34, 48, -2]],
    [[84, -2, 52, -18], [44, 34, 44, 0], [-34, 50, 22, 8], [44, 34, 46, 0]],
  ] },
  { lag: 1.7, wrist: [18, -30], end: [14, 24, 30, 14], at: [
    [[26, 4, 70, -16], [0, 28, 46, 4], [-26, 44, 40, 18], [4, 24, 50, -4]],
    [[56, 0, 80, -22], [14, 38, 54, 6], [-34, 52, 46, 22], [12, 34, 56, 0]],
    [[78, -2, 86, -24], [24, 45, 56, 8], [-36, 58, 44, 24], [26, 40, 60, 4]],
    [[102, -4, 88, -24], [36, 48, 58, 10], [-38, 62, 42, 24], [32, 44, 64, 6]],
    [[88, -2, 86, -22], [40, 48, 58, 10], [-28, 58, 42, 20], [38, 45, 60, 6]],
  ] },
];
// When each of those is, in rounds; with boost all of it is earlier.
const SWUNG = [0.31, 0.45, 0.52, 0.6, 0.81, 0.95, 0.1],
  SHOT = [0.2, 0.35, 0.44, 0.53, 0.7, 0.86, 0.03],
  mean = (p, q, k = 0.5) => p.map((x, i) => x + (q[i] - x) * k),
  swings = ({ at, wrist, end }, n) => {
    const [front, back, behind, ahead] = at[n],
      T = n === 3 ? SHOT : SWUNG,
      past = mean(front, back);
    // Past the thigh that comes up, and not through it.
    past[1] = max(past[1], 18);
    return [
      { at: T[0], ra: front, rw: [wrist[0], 0, 0] },
      { at: T[1], ra: mean(front, back, 0.12) },
      { at: T[2], ra: past },
      { at: T[3], ra: back },
      { at: T[4], ra: behind, rw: [wrist[1], 0, 0] },
      {
        at: T[5],
        ra: end ? behind.map((x, i) => x + end[i]) : mean(behind, ahead, 0.08),
      },
      { at: T[6], ra: ahead },
    ];
  },
  // The leg while it is off the ground, by the keys of the cycles below: how
  // much of what `late` and `cross` say each of them gets.
  FREE_LEG = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, 1, 1, 0.6, 0],
  // `def` as skater `id` does it; it is stride number `n` of those above. The
  // last one, out of a stand, has arms of its own for everybody.
  own = (def, n, { way }, id) => {
    const some = way.share[n],
      times = (x) => 1 + (x - 1) * some;
    return cycle({
      ...def,
      lead: Object.fromEntries(
        Object.entries(def.lead).map(([part, x]) => [
          part,
          /arm|fore|wrist/.test(part) ? x * ARMS[id].lag : x,
        ]),
      ),
      leg: def.leg.map((k, i) => {
        const [z, x, y] = k.r,
          free = n < 5 ? FREE_LEG[i] * some : 0;
        return {
          ...k,
          at: k.at + free * way.late,
          r: [
            z < 0 ? z * times(way.back) : z,
            x * times(way.out) - free * way.cross,
            y * times(way.lift),
          ],
          rKnee: way.knee * some,
        };
      }),
      body: def.body.map((k) => ({
        ...k,
        high: k.high - way.down[n] / TALL,
        ...(k.hips && {
          hips: [k.hips[0] + way.hips[n], k.hips[1], k.hips[2] * way.drop],
        }),
        ...(k.chest && {
          chest: [k.chest[0] + way.chest[n], k.chest[1], k.chest[2]],
        }),
      })),
      arm: n < 5 ? swings(ARMS[id], n) : def.arm,
    });
  },
  four = (n, def) => ANIM.build.map((B, id) => own(def, n, B, id)),
  // What is not the same on both sides: Juno's hand lies on her back, Vale's left
  // arm trails, and so does the shoulder over it.
  ASIDE = [
    null,
    null,
    pose({ la: [-38, 32, 122, -76], lw: [0, 0, 0] }),
    pose({ la: [-34, 48, 34, 16], lw: [-22, 0, 0] }),
  ],
  SLOUCH = pose({ hips: [0, -5, 0], chest: [0, -4, 3], head: [0, 3, 4] });

// ------------------------------------------------------------- the stride
// One round is a push of the right leg and one of the left. The leg is written
// once, for the right one; `at` 0 is where its push begins.
//   .65        its skate is put down under the body, close to the middle
//   .75 - .95  it carries all the weight and glides, the knee at its deepest
//   .95 - .02  the body falls to the other side, the skate steers out
//   .02 - .30  the push: to the side, faster and faster, until the leg is long.
//              From .15 the other skate is down and takes over the weight:
//              that is what makes it a push and not a kick
//   .30 - .65  off the ground, round behind in half a circle, close past the
//              other knee, and down under the body again
// The hips go to the side by themselves (`bal` 0 that way): they are over the
// skate that carries before it needs them there, and leave before it pushes.
// Ahead and back it is the balance that finds their place.
const SIDEWAYS = [0, 1],
  // The trunk follows the hips, the arms follow the trunk, the hands the arms.
  AFTER = {
    chest: -0.025,
    arm: -0.015,
    fore: -0.045,
    wrist: -0.075,
    head: -0.03,
  };
// How each of them is written: the hips go with the push, fast, and then stay
// over the skate that carries; so does everything above them. The pelvis drops
// on the side that pushes while the trunk goes over to the other, and the two
// turn against each other. An arm that goes back goes OUT too: from behind an
// arm that only swings back and forth cannot be seen.
// prettier-ignore
const STROLL = four(0, {
    lead: AFTER,
    leg: [
      { at: 0.65, r: [0.09, 0.04, 0], rToe: 3, rPitch: 0, rLoad: 0.1 },
      { at: 0.75, r: [0.1, 0.08, 0], rToe: 4, rLoad: 1 },
      { at: 0.85, r: [0.08, 0.115, 0], rToe: 5, rLoad: 1 },
      { at: 0.95, r: [0.05, 0.155, 0], rToe: 8, rLoad: 1 },
      { at: 0.02, r: [0.02, 0.2, 0], rToe: 10, rLoad: 1 },
      { at: 0.08, r: [-0.02, 0.27, 0], rToe: 13, rLoad: 1 },
      { at: 0.15, r: [-0.07, 0.36, 0], rToe: 13, rPitch: 0, rLoad: 0.6 },
      { at: 0.22, r: [-0.13, 0.43, 0], rToe: 12, rPitch: 4, rLoad: 0.25 },
      { at: 0.3, r: [-0.2, 0.49, 0], rToe: 10, rPitch: 14, rLoad: 0 },
      { at: 0.36, r: [-0.3, 0.42, 0.06], rToe: 8, rPitch: 24, rLoad: 0 },
      { at: 0.42, r: [-0.335, 0.3, 0.11], rToe: 4, rPitch: 28, rLoad: 0 },
      { at: 0.48, r: [-0.25, 0.17, 0.105], rToe: 0, rPitch: 18, rLoad: 0 },
      { at: 0.54, r: [-0.1, 0.09, 0.065], rToe: 0, rPitch: 7, rLoad: 0 },
      { at: 0.6, r: [0.055, 0.05, 0.02], rToe: 0, rPitch: 0, rLoad: 0 },
    ],
    body: [
      { at: 0, bal: SIDEWAYS, side: -0.075, high: low(0.1), hips: [8, 4, -3], chest: [16, -12, 7] },
      { at: 0.08, side: -0.045, high: low(0.08), hips: [8, -1, 0], chest: [15, -5, 4] },
      { at: 0.15, side: 0, high: low(0.072), hips: [8, -5, 3], chest: [15, 4, -1] },
      { at: 0.23, side: 0.05, high: low(0.09), hips: [8, -6, 6], chest: [17, 11, -6] },
      { at: 0.32, side: 0.082, high: low(0.118), hips: [8, -5, 6], chest: [18, 15, -9] },
      { at: 0.42, side: 0.09, high: low(0.122), hips: [8, -4, 4], chest: [17, 15, -9] },
    ],
    arm: [
      { at: 0.31, ra: [26, -10, 66, -24], rw: [10, 0, 0] },
      { at: 0.45, ra: [22, -6, 64, -20] },
      { at: 0.6, ra: [2, 16, 48, -4] },
      { at: 0.81, ra: [-30, 30, 20, 4], rw: [-14, 0, 0] },
      { at: 0.95, ra: [-26, 30, 22, 4] },
      { at: 0.1, ra: [4, 12, 48, -10] },
    ],
  }),
  // At about 12 metres a second.
  STRIDE = four(1, {
    lead: AFTER,
    leg: [
      { at: 0.65, r: [0.076, 0.04, 0], rToe: 1, rPitch: 0, rLoad: 0.1 },
      { at: 0.75, r: [0.09, 0.09, 0], rToe: 2, rLoad: 1 },
      { at: 0.85, r: [0.075, 0.14, 0], rToe: 3, rLoad: 1 },
      { at: 0.95, r: [0.045, 0.19, 0], rToe: 4, rLoad: 1 },
      { at: 0.02, r: [0.01, 0.245, 0], rToe: 6, rLoad: 1 },
      { at: 0.08, r: [-0.04, 0.325, 0], rToe: 7, rLoad: 1 },
      { at: 0.15, r: [-0.1, 0.42, 0], rToe: 7, rPitch: 0, rLoad: 0.6 },
      { at: 0.22, r: [-0.17, 0.5, 0], rToe: 6, rPitch: 6, rLoad: 0.25 },
      { at: 0.3, r: [-0.25, 0.565, 0], rToe: 6, rPitch: 18, rLoad: 0 },
      { at: 0.36, r: [-0.4, 0.5, 0.08], rToe: 4, rPitch: 33, rLoad: 0 },
      { at: 0.42, r: [-0.46, 0.36, 0.155], rToe: 2, rPitch: 40, rLoad: 0 },
      { at: 0.48, r: [-0.37, 0.2, 0.165], rToe: 0, rPitch: 31, rLoad: 0 },
      { at: 0.54, r: [-0.17, 0.09, 0.11], rToe: 0, rPitch: 14, rLoad: 0 },
      { at: 0.6, r: [0.026, 0.04, 0.03], rToe: 0, rPitch: 2, rLoad: 0 },
    ],
    body: [
      { at: 0, bal: SIDEWAYS, side: -0.115, high: low(0.19), hips: [18, 5, -4], chest: [35, -12, 9] },
      { at: 0.08, side: -0.07, high: low(0.165), hips: [18, -1, 0], chest: [33, -5, 5] },
      { at: 0.15, side: -0.005, high: low(0.155), hips: [18, -6, 4], chest: [33, 4, -1] },
      { at: 0.23, side: 0.07, high: low(0.175), hips: [19, -8, 7], chest: [36, 11, -7] },
      { at: 0.32, side: 0.118, high: low(0.21), hips: [19, -7, 7], chest: [38, 15, -12] },
      { at: 0.42, side: 0.135, high: low(0.215), hips: [18, -5, 5], chest: [37, 15, -12] },
    ],
    arm: [
      { at: 0.31, ra: [56, -14, 92, -34], rw: [12, 0, 0] },
      { at: 0.45, ra: [50, -8, 92, -28] },
      { at: 0.6, ra: [6, 24, 60, 0] },
      { at: 0.81, ra: [-44, 42, 22, 6], rw: [-16, 0, 0] },
      { at: 0.95, ra: [-40, 42, 26, 6] },
      { at: 0.1, ra: [8, 20, 60, -8] },
    ],
  }),
  SPRINT = four(2, {
    lead: AFTER,
    leg: [
      { at: 0.65, r: [0.076, 0.04, 0], rToe: 1, rPitch: 0, rLoad: 0.1 },
      { at: 0.75, r: [0.09, 0.1, 0], rToe: 2, rLoad: 1 },
      { at: 0.85, r: [0.075, 0.155, 0], rToe: 2, rLoad: 1 },
      { at: 0.95, r: [0.04, 0.21, 0], rToe: 4, rLoad: 1 },
      { at: 0.02, r: [0, 0.275, 0], rToe: 5, rLoad: 1 },
      { at: 0.08, r: [-0.06, 0.37, 0], rToe: 6, rLoad: 1 },
      { at: 0.15, r: [-0.135, 0.475, 0], rToe: 6, rPitch: 0, rLoad: 0.6 },
      { at: 0.22, r: [-0.215, 0.56, 0], rToe: 5, rPitch: 8, rLoad: 0.25 },
      { at: 0.3, r: [-0.31, 0.62, 0], rToe: 5, rPitch: 22, rLoad: 0 },
      { at: 0.36, r: [-0.48, 0.55, 0.1], rToe: 4, rPitch: 40, rLoad: 0 },
      { at: 0.42, r: [-0.56, 0.4, 0.195], rToe: 2, rPitch: 50, rLoad: 0 },
      { at: 0.48, r: [-0.46, 0.22, 0.205], rToe: 0, rPitch: 40, rLoad: 0 },
      { at: 0.54, r: [-0.22, 0.1, 0.135], rToe: 0, rPitch: 19, rLoad: 0 },
      { at: 0.6, r: [0.02, 0.04, 0.036], rToe: 0, rPitch: 3, rLoad: 0 },
    ],
    body: [
      { at: 0, bal: SIDEWAYS, side: -0.13, high: low(0.255), hips: [27, 6, -4], chest: [50, -12, 10] },
      { at: 0.08, side: -0.08, high: low(0.232), hips: [27, 0, 0], chest: [48, -5, 5] },
      { at: 0.15, side: -0.005, high: low(0.225), hips: [27, -6, 4], chest: [48, 4, -1] },
      { at: 0.23, side: 0.08, high: low(0.245), hips: [28, -9, 7], chest: [51, 12, -8] },
      { at: 0.32, side: 0.135, high: low(0.28), hips: [28, -8, 7], chest: [53, 16, -13] },
      { at: 0.42, side: 0.15, high: low(0.285), hips: [27, -6, 5], chest: [52, 16, -13] },
    ],
    arm: [
      { at: 0.31, ra: [80, -16, 102, -36], rw: [14, 0, 0] },
      { at: 0.45, ra: [72, -8, 100, -30] },
      // Past the thigh that comes up, and not through it.
      { at: 0.52, ra: [49, 16, 87, -12] },
      { at: 0.6, ra: [13, 32, 66, 2] },
      { at: 0.81, ra: [-50, 46, 18, 8], rw: [-18, 0, 0] },
      { at: 0.95, ra: [-46, 46, 22, 8] },
      { at: 0.1, ra: [20, 26, 70, -5] },
    ],
  }),
  // With boost, however fast that is: every push is like the one that lights it
  // (LAUNCH), low, long and over in .15 seconds; the leg stays out behind for a
  // moment and is back under the hips in as long again. Between two pushes it
  // glides, folded up over one skate. What the hips go up in a push the trunk
  // goes down, so that the head stays where it is.
  SURGE = four(3, {
    lead: AFTER,
    leg: [
      { at: 0.6, r: [0.1, 0.06, 0], rToe: 2, rPitch: 0, rLoad: 0.1 },
      { at: 0.69, r: [0.13, 0.105, 0], rToe: 3, rLoad: 1 },
      { at: 0.8, r: [0.11, 0.15, 0], rToe: 3, rLoad: 1 },
      { at: 0.91, r: [0.07, 0.2, 0], rToe: 5, rLoad: 1 },
      { at: 0.98, r: [0.01, 0.265, 0], rToe: 8, rLoad: 1 },
      { at: 0.05, r: [-0.09, 0.375, 0], rToe: 10, rPitch: 0, rLoad: 0.9 },
      { at: 0.11, r: [-0.2, 0.49, 0], rToe: 10, rPitch: 6, rLoad: 0.5 },
      { at: 0.17, r: [-0.32, 0.585, 0], rToe: 9, rPitch: 18, rLoad: 0.15 },
      { at: 0.225, r: [-0.43, 0.63, 0.01], rToe: 8, rPitch: 30, rLoad: 0 },
      { at: 0.3, r: [-0.56, 0.57, 0.1], rToe: 6, rPitch: 44, rLoad: 0 },
      { at: 0.365, r: [-0.6, 0.41, 0.2], rToe: 3, rPitch: 52, rLoad: 0 },
      { at: 0.43, r: [-0.46, 0.23, 0.21], rToe: 0, rPitch: 40, rLoad: 0 },
      { at: 0.49, r: [-0.2, 0.11, 0.14], rToe: 0, rPitch: 18, rLoad: 0 },
      { at: 0.55, r: [0.04, 0.055, 0.036], rToe: 0, rPitch: 3, rLoad: 0 },
    ],
    body: [
      { at: 0, bal: SIDEWAYS, side: -0.08, high: low(0.325), hips: [30, 7, -4], chest: [53, -12, 8] },
      { at: 0.07, side: -0.025, high: low(0.29), hips: [30, -1, 2], chest: [57, -2, 2] },
      { at: 0.13, side: 0.02, high: low(0.275), hips: [30, -7, 6], chest: [59, 9, -4] },
      { at: 0.2, side: 0.065, high: low(0.285), hips: [30, -10, 8], chest: [59, 15, -8] },
      { at: 0.3, side: 0.095, high: low(0.315), hips: [30, -9, 7], chest: [56, 17, -10] },
      { at: 0.41, side: 0.1, high: low(0.33), hips: [30, -7, 5], chest: [53, 16, -9] },
    ],
    arm: [
      { at: 0.2, ra: [118, -14, 98, -32], rw: [14, 0, 0] },
      { at: 0.35, ra: [110, -8, 98, -28] },
      // Past the thigh that comes up, and not through it.
      { at: 0.44, ra: [72, 18, 92, -10] },
      { at: 0.53, ra: [14, 34, 66, 3] },
      { at: 0.7, ra: [-52, 54, 14, 8], rw: [-20, 0, 0] },
      { at: 0.86, ra: [-48, 52, 18, 8] },
      { at: 0.03, ra: [20, 28, 84, -6] },
    ],
  }),
  // Who has all that speed and no boost any more lets it roll: long, deep, slow
  // pushes, as those who race over ten thousand metres make them.
  RACE = four(4, {
    lead: AFTER,
    leg: [
      { at: 0.65, r: [0.105, 0.05, 0], rToe: 1, rPitch: 0, rLoad: 0.1 },
      { at: 0.75, r: [0.12, 0.105, 0], rToe: 2, rLoad: 1 },
      { at: 0.85, r: [0.105, 0.155, 0], rToe: 2, rLoad: 1 },
      { at: 0.95, r: [0.075, 0.205, 0], rToe: 3, rLoad: 1 },
      { at: 0.02, r: [0.03, 0.265, 0], rToe: 4, rLoad: 1 },
      { at: 0.08, r: [-0.03, 0.35, 0], rToe: 4, rLoad: 1 },
      { at: 0.15, r: [-0.1, 0.45, 0], rToe: 4, rPitch: 0, rLoad: 0.6 },
      { at: 0.22, r: [-0.18, 0.54, 0], rToe: 4, rPitch: 5, rLoad: 0.25 },
      { at: 0.3, r: [-0.27, 0.61, 0], rToe: 4, rPitch: 16, rLoad: 0 },
      { at: 0.36, r: [-0.41, 0.55, 0.09], rToe: 3, rPitch: 30, rLoad: 0 },
      { at: 0.42, r: [-0.48, 0.41, 0.185], rToe: 1, rPitch: 38, rLoad: 0 },
      { at: 0.48, r: [-0.4, 0.24, 0.2], rToe: 0, rPitch: 31, rLoad: 0 },
      { at: 0.54, r: [-0.18, 0.12, 0.13], rToe: 0, rPitch: 14, rLoad: 0 },
      { at: 0.6, r: [0.055, 0.055, 0.034], rToe: 0, rPitch: 2, rLoad: 0 },
    ],
    body: [
      { at: 0, bal: SIDEWAYS, side: -0.13, high: low(0.285), hips: [33, 5, -4], chest: [57, -11, 10] },
      { at: 0.08, side: -0.08, high: low(0.265), hips: [33, 0, 0], chest: [55, -5, 5] },
      { at: 0.15, side: -0.005, high: low(0.258), hips: [33, -5, 4], chest: [55, 4, -1] },
      { at: 0.23, side: 0.08, high: low(0.275), hips: [34, -8, 7], chest: [58, 11, -8] },
      { at: 0.32, side: 0.14, high: low(0.305), hips: [34, -7, 7], chest: [60, 14, -12] },
      { at: 0.42, side: 0.16, high: low(0.31), hips: [33, -5, 5], chest: [59, 14, -12] },
    ],
    arm: [
      { at: 0.31, ra: [94, -12, 98, -34], rw: [12, 0, 0] },
      { at: 0.45, ra: [86, -4, 98, -26] },
      { at: 0.52, ra: [62, 24, 86, -8] },
      { at: 0.6, ra: [20, 35, 66, 4] },
      { at: 0.81, ra: [-40, 48, 16, 8], rw: [-16, 0, 0] },
      { at: 0.95, ra: [-38, 48, 18, 8] },
      { at: 0.1, ra: [28, 30, 72, -2] },
    ],
  }),
  // Out of a stand: the body falls ahead, the skates are turned out, and each
  // push goes back until the leg is long and in one line with the trunk.
  START = four(5, {
    lead: { chest: -0.01, arm: -0.01, fore: -0.03, wrist: -0.05 },
    leg: [
      { at: 0.62, r: [0.32, 0.1, 0.02], rToe: 20, rPitch: 0, rLoad: 0 },
      { at: 0.69, r: [0.33, 0.11, 0], rToe: 26, rPitch: 0, rLoad: 0.5 },
      { at: 0.8, r: [0.26, 0.12, 0], rToe: 30, rLoad: 1 },
      { at: 0.94, r: [0.08, 0.17, 0], rToe: 36, rPitch: 0, rLoad: 1 },
      { at: 0.06, r: [-0.2, 0.27, 0], rToe: 40, rPitch: 12, rLoad: 0.9 },
      { at: 0.16, r: [-0.46, 0.38, 0], rToe: 42, rPitch: 30, rLoad: 0.3 },
      { at: 0.26, r: [-0.62, 0.44, 0.04], rToe: 40, rPitch: 42, rLoad: 0 },
      { at: 0.36, r: [-0.6, 0.36, 0.13], rToe: 34, rPitch: 46, rLoad: 0 },
      { at: 0.46, r: [-0.3, 0.2, 0.14], rToe: 26, rPitch: 30, rLoad: 0 },
      { at: 0.55, r: [0.14, 0.11, 0.06], rToe: 20, rPitch: 2, rLoad: 0 },
    ],
    body: [
      {
        at: 0,
        bal: [0.4, 0.8],
        fwd: 0.06,
        side: -0.05,
        high: low(0.25),
        hips: [18, 6, -3],
        chest: [46, -10, 7],
      },
      { at: 0.12, fwd: 0.1, side: 0, high: low(0.2), hips: [17, -6, 4] },
      {
        at: 0.24,
        fwd: 0.12,
        side: 0.05,
        high: low(0.2),
        hips: [16, -10, 7],
        chest: [44, 14, -7],
      },
      { at: 0.4, fwd: 0.07, side: 0.07, high: low(0.24), chest: [47, 14, -9] },
    ],
    arm: [
      { at: 0.2, ra: [88, -14, 98, -32] },
      { at: 0.36, ra: [78, -8, 96, -28] },
      // Past the thigh that comes up, and not through it.
      { at: 0.52, ra: [20, 34, 66, 0] },
      { at: 0.7, ra: [-42, 42, 24, 6] },
      { at: 0.86, ra: [-38, 40, 28, 6] },
      { at: 0.03, ra: [24, 32, 74, -6] },
    ],
  });
// Lighting the boost: the body folds up over the skate that is under it, and
// is shot off it, one line from that skate to the crown. Then it comes down
// into the stride, which had this push as its own (`stride`). The right leg.
const LAUNCH = once({
    lead: { chest: -0.01, arm: -0.01, fore: -0.03, wrist: -0.05 },
    out: { leg: 0.24, hips: 0.24, chest: 0.26, arms: 0.27, head: 0.24 },
    dur: 0.42,
    keys: [
      {
        s: 0.045,
        bal: SIDEWAYS,
        side: -0.03,
        fwd: -0.02,
        high: low(0.36),
        hips: [30, 6, -2],
        chest: [64, -8, 4],
        ra: [-10, 34, 74, 0],
        la: [26, 42, 78, 2],
        r: [-0.04, 0.2, 0],
        rToe: 16,
        rPitch: 0,
        rLoad: 0.9,
        l: [0.18, 0.08, 0.03],
        lLoad: 0.1,
      },
      {
        s: 0.125,
        P: [0.16, 0.05, -0.19],
        hips: [26, -10, 7],
        chest: [46, 14, -9],
        ra: [100, -14, 92, -32],
        la: [-44, 40, 12, 8],
        // Long, and it bears nothing any more: it would hold the hips down.
        r: [-0.56, 0.38, 0.01],
        rToe: 22,
        rPitch: 40,
        rLoad: 0,
        l: [0.37, 0.09, 0],
        lLoad: 1,
      },
      {
        s: 0.19,
        P: [0.1, 0.09, -0.24],
        hips: [27, -10, 8],
        chest: [50, 16, -12],
        ra: [98, -12, 98, -32],
        la: [-46, 46, 12, 8],
        r: [-0.68, 0.42, 0.1],
        rToe: 14,
        rPitch: 46,
        rLoad: 0,
        l: [0.33, 0.11, 0],
      },
      {
        s: 0.3,
        P: [0.02, 0.09, -0.28],
        hips: [28, -6, 6],
        chest: [52, 12, -11],
        ra: [66, -4, 92, -26],
        la: [-34, 46, 22, 8],
        r: [-0.5, 0.22, 0.17],
        rToe: 4,
        rPitch: 40,
        rLoad: 0,
        l: [0.19, 0.11, 0],
      },
    ],
  }),
  LAUNCH_L = flipped(LAUNCH);

// ------------------------------------------------------------- curves
// To the left, on both skates. The lean itself comes from what the body feels
// (motion.js); these stand in the frame of the leaning body. The inner skate
// leads, the outer one is wide and long. The trunk turns into the bend and stays
// more upright than the legs, the inner hand hangs towards the ground, the outer
// arm is up and out against it.
const CURVE = pose({
    high: low(0.21),
    bal: 1,
    side: 0,
    hips: [11, 6, 5],
    chest: [27, 16, 9],
    ra: [-24, 52, 50, 12],
    la: [34, 26, 30, -10],
    r: [-0.15, 0.28],
    l: [0.19, 0.09],
    rToe: 1,
    lToe: 1,
    lKnee: 5,
    rLoad: 0.58,
    lLoad: 0.42,
  }),
  // As far over as it goes: the hips hang inside over a folded leg, the outer
  // one is long and holds it all, the inner hand is nearly on the ground.
  DEEP = pose({
    high: low(0.35),
    hips: [15, 8, 7],
    chest: [34, 20, 10],
    ra: [-22, 82, 28, 14],
    la: [30, 36, 10, 0],
    r: [-0.12, 0.45],
    l: [0.2, 0.09],
    lKnee: 14,
    rLoad: 0.62,
    lLoad: 0.38,
  }),
  // A bend that goes on and on is skated in crossovers: the right skate is
  // lifted, passes in front, its knee high, and is put down inside of the left
  // one, which pushes out under the body until it is long and comes back to the
  // inside. The body falls into the bend all the time, so its weight is not over
  // every single step. The hips are deep in both pushes and rise in between; the
  // outer arm swings.
  CROSS = loop({
    lead: { chest: -0.02, arm: -0.03, fore: -0.06, wrist: -0.08 },
    keys: [
      {
        at: 0,
        bal: [0.45, 1],
        side: 0,
        high: low(0.25),
        hips: [13, 0, 9],
        chest: [33, 20, 2],
        ra: [54, 4, 92, -24],
        la: [-2, 36, 40, 2],
        r: [-0.28, 0.5, 0],
        rToe: 6,
        rPitch: 14,
        rLoad: 0,
        l: [0.13, 0.03],
        lPitch: 0,
        lKnee: 6,
        lLoad: 1,
      },
      { at: 0.1, r: [-0.28, 0.42, 0.1], rToe: 8, rPitch: 26, rLoad: 0 },
      {
        at: 0.25,
        rToe: 0,
        high: low(0.17),
        hips: [12, 20, 4],
        chest: [29, 12, 8],
        r: [0.16, 0.06, 0.23],
        rPitch: 4,
        rLoad: 0,
        l: [0.03, -0.05],
        lLoad: 1,
      },
      { at: 0.36, r: [0.38, -0.15, 0.09], rPitch: -4, rLoad: 0 },
      {
        at: 0.43,
        high: low(0.23),
        r: [0.38, -0.22, 0],
        rPitch: 0,
        rLoad: 0.3,
        l: [-0.09, -0.19],
        lLoad: 0.8,
      },
      {
        at: 0.57,
        high: low(0.29),
        hips: [15, 16, -3],
        chest: [35, 2, 13],
        ra: [-46, 56, 20, 12],
        la: [44, 20, 42, -14],
        r: [0.23, -0.19],
        rLoad: 0.9,
        l: [-0.28, -0.4],
        lPitch: 18,
        lKnee: 0,
        lLoad: 0.15,
      },
      {
        at: 0.66,
        r: [0.14, -0.08],
        rLoad: 1,
        l: [-0.4, -0.36, 0.08],
        lPitch: 36,
        lLoad: 0,
      },
      // It comes back behind the heel of the other one.
      {
        at: 0.75,
        r: [0.07, 0.04],
        l: [-0.42, -0.17, 0.14],
        lPitch: 30,
        lLoad: 0,
      },
      {
        at: 0.82,
        high: low(0.18),
        r: [0, 0.17],
        rLoad: 1,
        l: [-0.26, 0, 0.14],
        lPitch: 18,
      },
      {
        at: 0.88,
        r: [-0.08, 0.29],
        l: [0.01, 0.06, 0.07],
        lPitch: 6,
        lLoad: 0,
      },
      {
        at: 0.94,
        r: [-0.17, 0.41],
        rPitch: 3,
        rLoad: 0.55,
        l: [0.14, 0.05],
        lPitch: 0,
        lLoad: 0.5,
      },
    ],
  }),
  // Where the way turns at once, by a quarter or more: the head is round first,
  // then the skates, the outer one thrown wide; the hips hang inside and low;
  // the chest, which wants to go on, comes last. And the leg that held it all
  // pushes it out into the new way, long and flat, until the stride has it (see
  // `past`). To the left.
  SHARP = once({
    lead: { chest: -0.02, arm: -0.03, fore: -0.05 },
    out: { leg: 0.36, hips: 0.34, chest: 0.38, arms: 0.4, head: 0.3 },
    dur: 0.54,
    keys: [
      {
        s: 0.06,
        bal: 1,
        side: 0,
        fwd: 0,
        high: low(0.27),
        hips: [12, -34, 6],
        chest: [28, -54, 8],
        ra: [26, 34, 74, -8],
        la: [-26, 48, 58, 8],
        r: [0.03, 0.42],
        l: [-0.04, 0.07],
        rToe: 24,
        rPitch: 0,
        rLoad: 0.64,
        lLoad: 0.36,
        slip: 0.7,
      },
      {
        s: 0.15,
        high: low(0.33),
        hips: [16, -4, 7],
        chest: [36, -14, 3],
        ra: [-24, 74, 36, 14],
        la: [36, 46, 10, 0],
        r: [-0.1, 0.46],
        l: [0.22, 0.1],
        rToe: 14,
        rPitch: 0,
        rLoad: 0.6,
        lLoad: 0.4,
        slip: 0.35,
      },
      {
        s: 0.28,
        high: low(0.25),
        hips: [19, -2, 5],
        chest: [42, 12, -5],
        ra: [66, -6, 94, -28],
        la: [-30, 44, 24, 6],
        r: [-0.34, 0.52, 0],
        rToe: 10,
        rPitch: 16,
        rLoad: 0.4,
        l: [0.21, 0.1],
        lLoad: 0.75,
        slip: 0,
      },
      {
        s: 0.37,
        high: low(0.24),
        hips: [19, -8, 7],
        chest: [43, 15, -10],
        r: [-0.5, 0.54, 0.05],
        rToe: 6,
        rPitch: 32,
        rLoad: 0,
        l: [0.12, 0.13],
        lLoad: 1,
      },
      {
        s: 0.48,
        high: low(0.27),
        hips: [18, -6, 6],
        chest: [42, 11, -9],
        ra: [56, -2, 90, -24],
        la: [-28, 44, 28, 5],
        r: [-0.5, 0.3, 0.14],
        rToe: 3,
        rPitch: 38,
        l: [0.09, 0.14],
      },
    ],
  }),
  // Right round, back to where it came from. The body is there at once, and its
  // speed is not: the outer leg is thrown out behind, across the old way, and
  // takes it all; a hand goes down; then the same leg shoots it off. To the left.
  ROUND = once({
    lead: { chest: -0.02, arm: -0.03, fore: -0.05 },
    out: { leg: 0.42, hips: 0.4, chest: 0.42, arms: 0.42, head: 0.36 },
    dur: 0.6,
    keys: [
      {
        s: 0.06,
        bal: [1, 0.5],
        side: 0,
        fwd: 0.02,
        high: low(0.31),
        hips: [16, -34, 4],
        chest: [30, -56, 6],
        ra: [24, 52, 56, 0],
        la: [-24, 66, 40, 0],
        r: [-0.34, 0.36],
        l: [0.11, 0.11],
        rToe: 58,
        lToe: 30,
        rPitch: 0,
        rLoad: 0.6,
        lLoad: 0.4,
        slip: 1,
      },
      { s: 0.1, la: [22, 66, 30, 0] },
      {
        s: 0.15,
        fwd: 0.03,
        high: low(0.36),
        hips: [26, -12, 2],
        chest: [54, -10, -4],
        ra: [-52, 62, 14, 10],
        // Down outside of the knee.
        la: [68, 42, 6, 0],
        r: [-0.46, 0.34],
        // Where the hips are going, or the knee is far ahead of the toes.
        l: [0.34, 0.14],
        rToe: 66,
        lToe: 26,
        rPitch: 6,
        rLoad: 0.45,
        lLoad: 0.55,
        slip: 1,
      },
      {
        s: 0.27,
        fwd: 0.05,
        high: low(0.32),
        hips: [20, -8, 5],
        chest: [46, 14, -8],
        ra: [88, -14, 96, -32],
        la: [-26, 58, 24, 6],
        r: [-0.54, 0.36, 0],
        l: [0.36, 0.1],
        rToe: 38,
        lToe: 6,
        rPitch: 36,
        rLoad: 0.2,
        lLoad: 0.9,
        slip: 0.2,
      },
      {
        s: 0.38,
        fwd: 0.05,
        high: low(0.27),
        hips: [19, -9, 7],
        chest: [47, 16, -12],
        r: [-0.7, 0.44, 0.1],
        l: [0.2, 0.12],
        rToe: 20,
        lToe: 2,
        rPitch: 44,
        rLoad: 0,
        lLoad: 1,
        slip: 0,
      },
      {
        s: 0.52,
        high: low(0.29),
        hips: [18, -5, 5],
        chest: [45, 11, -9],
        ra: [62, -4, 88, -24],
        la: [-26, 44, 30, 4],
        r: [-0.5, 0.22, 0.18],
        l: [0.12, 0.13],
        rToe: 4,
        rPitch: 40,
      },
    ],
  }),
  CURVE_R = turned(CURVE),
  DEEP_R = turned(DEEP),
  CROSS_R = flipped(CROSS),
  SHARP_R = flipped(SHARP),
  ROUND_R = flipped(ROUND);

// ------------------------------------------------------------- slide, stop
// The powerslide, turned to the right: hips across the way, the chest looking
// along it. `turn` takes the skates along; their places are given in the turned
// body: the way lies to its left. The left leg is long and leads, the right one
// is folded under the hips, and all of it hangs back from where it is going. It
// is thrown in, light at first and then down on its edges, comes up a little and
// sinks for as long as it lasts.
const SLIDE_R = clip({
    lead: { chest: -0.03, arm: -0.045, fore: -0.07, wrist: -0.09 },
    keys: [
      {
        s: 0.03,
        turn: -26,
        slip: 1,
        high: low(0.17),
        bal: 1,
        side: 0,
        lean: 1,
        hips: [12, -8, 0],
        chest: [28, 20, -4],
        ra: [34, 34, 76, -6],
        la: [-20, 34, 64, 4],
        r: [-0.03, 0.09],
        l: [0.08, 0.3],
        rToe: -4,
        lToe: 8,
        rLoad: 0.5,
        lLoad: 0.5,
      },
      {
        s: 0.14,
        turn: -72,
        high: low(0.43),
        side: -0.06,
        lean: 1.15,
        hips: [18, 10, 6],
        chest: [32, 46, 2],
        ra: [-30, 36, 8, 6],
        la: [50, 33, 22, -4],
        r: [-0.05, 0.05],
        l: [0.34, 0.82],
        rKnee: 8,
        // Thrown out, it bears nothing yet: it would pull the hips down.
        rLoad: 0.97,
        lLoad: 0.03,
      },
      {
        s: 0.27,
        high: low(0.36),
        hips: [15, 6, 9],
        chest: [26, 40, 7],
        ra: [-20, 44, 14, 6],
        la: [36, 28, 44, -6],
        l: [0.29, 0.76],
        rLoad: 0.84,
        lLoad: 0.16,
      },
      {
        s: 0.8,
        high: low(0.43),
        hips: [18, 9, 8],
        chest: [31, 46, 4],
        ra: [-28, 38, 10, 6],
        la: [47, 35, 28, -4],
        l: [0.34, 0.82],
      },
    ],
  }),
  SLIDE = flipped(SLIDE_R),
  // The hockey stop: both skates across the way and far apart, all the weight
  // thrown back against it. The arms belong to the guard.
  STOP = pose({
    turn: -74,
    slip: 1,
    high: low(0.31),
    bal: 1,
    lean: 1.35,
    hips: [10, 2, 6],
    chest: [18, 44, 4],
    r: [-0.05, 0.16],
    l: [0.07, 0.5],
    rToe: -6,
    lToe: 8,
    rKnee: 6,
    rLoad: 0.5,
    lLoad: 0.5,
  });
// Nobody pushes any more, and it rolls out: each of them has a way to get rid of
// the speed. `fast` is while there is much of it, `slow` just before it is gone;
// `steps` is the skate that is brought in at the end. Who does not brake from the
// start does it in `brakes`, when he has let it roll for a while. `ends`: below
// how many m/s he straightens up, and how long he may still take for it when
// the skates stand.
const EASE = [
  // Kiri drags a skate behind, turned across, open to that side.
  {
    fast: pose({
      slip: 1,
      high: low(0.25),
      bal: 1,
      fwd: 0.02,
      lean: 0.45,
      hips: [12, -34, 6],
      chest: [27, -22, -5],
      head: [0, 0, 3],
      ra: [-34, 50, 30, 8],
      la: [30, 30, 58, -12],
      r: [-0.62, 0.04],
      l: [0.13, 0.09],
      rToe: 80,
      lToe: 0,
      rPitch: 0,
      rKnee: -24,
      rLoad: 0.12,
      lLoad: 0.88,
    }),
    slow: pose({
      high: low(0.06),
      fwd: 0.03,
      hips: [2, -22, 4],
      chest: [3, -8, -3],
      head: [0, 0, 0],
      ra: [-12, 30, 34, 4],
      la: [-10, 28, 54, -2],
      r: [-0.44, 0.05],
      l: [0.13, 0.09],
      rToe: 74,
      rKnee: -24,
    }),
    steps: C.rUp,
    ends: [1.8, 0.5],
  },
  // Bo lets himself sink, and it rolls, shoulders hanging. Then all of him goes
  // over to the right skate, and the left one scrapes along behind on its toe.
  {
    fast: pose({
      high: low(0.27),
      bal: 1,
      lean: 0.9,
      hips: [17, -6, 0],
      chest: [38, -5, 0],
      head: [2, 0, 0],
      ra: [-8, 15, 26, -4],
      la: [24, 12, 76, -34],
      r: [-0.08, 0.2],
      l: [0.16, 0.19],
      rToe: 3,
      lToe: 2,
      rPitch: 0,
      lPitch: 0,
      rLoad: 0.55,
      lLoad: 0.45,
    }),
    brakes: pose({
      slip: 0.5,
      high: low(0.2),
      hips: [12, 12, -5],
      chest: [25, 3, 5],
      ra: [-14, 18, 24, -4],
      la: [28, 10, 86, -40],
      r: [0.1, 0.12],
      l: [-0.5, 0.17],
      rToe: 2,
      lToe: 6,
      lPitch: 34,
      rLoad: 0.88,
      lLoad: 0.12,
    }),
    slow: pose({
      high: low(0.11),
      hips: [5, 2, -4],
      chest: [11, -4, 3],
      ra: [-6, 21, 30, -6],
      la: [10, 20, 56, -20],
      r: [0.02, 0.19],
      l: [-0.22, 0.24],
      rToe: 12,
      lToe: 14,
      lPitch: 20,
    }),
    steps: C.lUp,
    ends: [3, 0.16],
    grunts: 5 * DEG,
  },
  // Juno does as Kiri does, but as if it cost her nothing: tall, the leg long,
  // a hand to either side.
  {
    fast: pose({
      slip: 1,
      high: low(0.11),
      bal: 1,
      fwd: 0.04,
      lean: 0.35,
      hips: [5, -40, 5],
      chest: [11, -30, -3],
      head: [-3, 6, 0],
      ra: [-36, 58, 12, 20],
      rw: [-20, 0, 0],
      la: [34, 46, 22, -20],
      lw: [-16, 0, 0],
      r: [-0.68, 0.02],
      l: [0.12, 0.07],
      rToe: 82,
      lToe: 0,
      rPitch: 0,
      rKnee: -28,
      rLoad: 0.1,
      lLoad: 0.9,
    }),
    slow: pose({
      high: low(0.02),
      fwd: 0.03,
      hips: [0, -26, 2],
      chest: [-1, -16, -1],
      head: [-5, 8, 0],
      ra: [-14, 30, 14, 4],
      la: [6, 28, 22, -10],
      r: [-0.4, 0.03],
      l: [0.12, 0.07],
      rToe: 72,
      rKnee: -28,
    }),
    steps: C.rUp,
    ends: [1.8, 0.5],
  },
  // Vale lets it roll as well, hands low, and closes with a T that he can hardly
  // be bothered to do.
  {
    fast: pose({
      high: low(0.24),
      bal: 1,
      lean: 0.7,
      hips: [9, -12, 0],
      chest: [27, -10, 3],
      head: [4, 4, -4],
      ra: [22, 10, 82, -38],
      la: [-12, 16, 20, 2],
      r: [-0.12, 0.12],
      l: [0.2, 0.1],
      rToe: 4,
      lToe: 0,
      rPitch: 0,
      lPitch: 0,
      rLoad: 0.5,
      lLoad: 0.5,
    }),
    brakes: pose({
      slip: 1,
      high: low(0.14),
      hips: [4, -30, 5],
      chest: [11, -22, -6],
      head: [4, 2, -5],
      ra: [16, 12, 86, -40],
      la: [-16, 18, 22, 2],
      r: [-0.42, 0.05],
      l: [0.12, 0.08],
      rToe: 78,
      rKnee: -24,
      rLoad: 0.12,
      lLoad: 0.88,
    }),
    slow: pose({
      high: low(0.06),
      hips: [1, -18, 5],
      chest: [4, -11, -5],
      ra: [4, 14, 60, -24],
      la: [-10, 20, 24, 0],
      r: [-0.24, 0.05],
      rToe: 60,
      rKnee: -18,
    }),
    steps: C.rUp,
    ends: [3, 0.16],
  },
];

// ------------------------------------------------------------- which, when
// The kinds of skating that a skater does not glide between, for the change
// from one to the next. The names are those of ANIM.blend.
export const kind = (a, mode = a.mode) =>
  mode === "air"
    ? a.dashT > 0 || a.flip > 0
      ? "dash"
      : "air"
    : a.mode === "wall"
      ? "wall"
      : a.mode === "grind"
        ? "rail"
        : a.sliding
          ? "slide"
          : a.boosting
            ? "boost"
            : "ride";

// Writes the whole pose. `m` is what the body feels (motion.js).
export function ride(o, m) {
  const a = m.a;
  meet(m);
  lay(o, STAND);
  if (m.mode === "air") return fly(o, m);
  if (a.mode === "wall") return alongWall(o, m);
  if (a.mode === "grind") return alongRail(o, m);
  if (a.sliding) slide(o, m);
  else roll(o, m);
  land(o, m);
}
function roll(o, m) {
  const a = m.a,
    B = m.build,
    now = m.time - m.back,
    was = past(m),
    // Hard work shows at once, before the body has any speed from it.
    hard = m.speed + clamp(m.thrust / 5, 0, 5) * was.wish,
    v = max(m.effort - was.fake[0], hard),
    // Who lets it roll out is on his way up as soon as he has braked enough: he
    // does not go through a glide first.
    still = EASE[a.body]?.brakes ? (1 - m.drive) * (1 - smooth(was.drag)) : 0,
    moves = smooth((v - 0.8) / 3.2) * (1 - still),
    // How far the whole body leans ahead.
    ahead = m.s[2] * sin(m.face) + m.s[4] * cos(m.face);
  if (moves < 1) {
    wait(o, m, 1 - moves, was);
    rise(o, a, now - was.held, 1 - moves);
  }
  if (moves > 0 || was.drag > 0) {
    // The harder the bend, the less stride there is in it.
    const left = was.into,
      bend = abs(left),
      lean = abs(m.side),
      // A dodge ends low, on an outer skate that is set down wide: that catches
      // its speed, and only then the body comes up into the stride.
      since = now - was.dodged,
      caught = since < 0.42 ? 1 - smooth((since - 0.1) / 0.32) : 0,
      deep =
        smooth((lean - 0.56) / 0.34) *
        (m.side * left > 0 ? bend : 0) *
        (1 - 0.6 * caught),
      // Going over from one side to the other, or up out of a bend.
      over = smooth(
        (abs(m.s[3] * cos(m.face) - m.s[5] * sin(m.face)) - 2.5) / 5,
      ),
      u = m.stride + was.off,
      cross = smooth(was.over) * bend,
      // Holding a speed takes less of a push than getting there, and downhill
      // there is little to push for.
      up = smooth(was.hill / 0.3),
      down = smooth(-was.hill / 0.3),
      hold = (0.9 + 0.1 * smooth(m.thrust / 6)) * (1 - 0.45 * down),
      fast = smooth((v - 17) / 8),
      // More speed than legs can give, and nothing that burns: it is let roll.
      rolls =
        smooth((m.speed - 20.5) / 3) *
        (1 - m.surge) *
        (1 - smooth(m.thrust / 6)) *
        m.drive,
      work = moves * max(m.drive, was.kick) * (1 - bend) * hold * (1 - rolls);
    lay(o, GLIDE, moves);
    if (fast > 0) lay(o, TUCK, fast * moves);
    if (down > 0) lay(o, TUCK, 0.6 * down * moves);
    if (rolls > 0) {
      const w = rolls * moves,
        slow = sin(2 * PI * m.stride) * w;
      lay(o, SMALL[a.body] || SMALL[3], w);
      // From skate to skate, and the ground comes up into the knees.
      o[C.side] += slow * 0.035;
      o[C.cz] -= slow * 0.05;
      o[C.rLoad] -= slow * 0.2;
      o[C.lLoad] += slow * 0.2;
      o[C.high] -= (sin(now * 21) * 0.6 + sin(now * 34) * 0.4) * 0.013 * w;
    }
    // Nobody drives it any more. The slower it gets, the taller the body.
    const idle = (1 - m.drive) * (1 - bend);
    if (idle > 0) {
      const E = EASE[a.body] || EASE[3],
        drag = idle * smooth(was.drag),
        // Rolling, then braking, then up: or braking from the start.
        halts = E.brakes ? 1 - smooth((m.speed - 5) / 3.5) : 0,
        slow =
          1 -
          (E.brakes
            ? smooth((m.speed - 0.4) / 3.6)
            : smooth((m.speed - 1.5) / 8)),
        // It is never quite in balance: the hips go, then the trunk, then the
        // arms.
        sways = idle * moves * (E.brakes ? 0.35 : 1),
        w = sin(now * 3.7 + a.body) * sways,
        after = sin(now * 3.7 + a.body - 0.7) * sways,
        last = sin(now * 3.7 + a.body - 1.3) * sways,
        rough = sin(now * 63) * (1 - slow) * drag,
        // The skate it has dragged along is lifted in.
        step = drag * (1 - drag) * 4 * slow + halts * (1 - halts) * 4 * drag;
      lay(o, E.fast, drag);
      if (halts > 0) lay(o, E.brakes, drag * halts);
      if (slow > 0) lay(o, E.slow, drag * slow);
      o[E.steps] += step * 0.05;
      // It costs him something: the shoulders go down against it, and back.
      if (E.grunts)
        o[C.cx] +=
          E.grunts * sin(2 * PI * clamp((7 - m.speed) / 4.4, 0, 1)) * drag;
      o[C.high] += rough * 0.004 - abs(w) * 0.012;
      o[C.side] += w * 0.026;
      o[C.cz] -= after * 0.065;
      o[C.cy] += after * 0.06;
      o[C.raz] += last * 0.17 + rough * 0.03;
      o[C.laz] -= last * 0.15;
      o[C.rax] -= after * 0.1;
      o[C.lax] += after * 0.12;
    }
    if (work > 0) stride(o, m, was, v, u, work, up);
    // Hands that lay on the back come round the body, not through it.
    const round = 4 * m.surge * rolls * moves;
    if (round > 0) {
      o[C.raz] += round * 0.42;
      o[C.laz] += round * 0.42;
    }
    // Uphill it hangs ahead, from the skates to the head; downhill it sits
    // back a little and is small.
    if (up > 0) {
      o[C.hx] += 0.12 * up * moves;
      o[C.cx] += 0.2 * up * moves;
      o[C.fwd] += 0.05 * up * moves;
    }
    if (down > 0) {
      o[C.high] -= 0.05 * down * moves;
      o[C.fwd] -= 0.03 * down * moves;
    }
    if (caught > 0) {
      const w = caught * moves;
      lay(o, was.aside < 0 ? CURVE : CURVE_R, w * min(1, abs(was.aside)));
    }
    if (bend > 0) {
      lay(o, left > 0 ? CURVE : CURVE_R, bend * moves);
      if (deep > 0) lay(o, left > 0 ? DEEP : DEEP_R, deep * moves);
      if (cross > 0) {
        // The outer leg has just pushed when a round begins, in both.
        const c = u - (left > 0 ? 0.25 : 0.75);
        play(left > 0 ? CROSS : CROSS_R, c - floor(c), o, cross);
        o[C.high] -= 0.05 * deep * cross;
      }
      // Held on its edges it is never still. About every half second it lets
      // itself down onto the outer leg and presses that out long, comes up again
      // slowly, and gets as much out of the bend as there is in it. The hand
      // that skims the ground swings ahead out of the way, the arm outside
      // answers a moment later, the knees spring all the time, and wheels that
      // are near their end chatter. First of all the trunk throws itself in.
      const held = bend * (1 - cross) * (1 - caught) * moves,
        t = max(0, m.bentT - m.back),
        way = left > 0 ? 1 : -1,
        out = left > 0 ? C.rOut : C.lOut,
        arm = left > 0 ? C.raz : C.laz,
        hand = left > 0 ? C.lax : C.rax,
        fold = left > 0 ? C.lel : C.rel,
        hard = held * (0.55 + 0.45 * deep),
        pump = pumps(t - 0.1) * hard,
        late = pumps(t - 0.19) * hard,
        dive = smooth(t / 0.24) * (1 - 0.55 * smooth((t - 0.3) / 0.4)) * bend,
        rough = sin(now * 71) * smooth((lean - 0.62) / 0.24) * held;
      o[C.high] -= pump * 0.085 + sin(now * 23) * 0.014 * hard + rough * 0.003;
      o[out] += pump * 0.1;
      o[C.cx] += (late * 0.13 + dive * 0.05) * moves;
      o[C.cz] -= way * (dive * 0.16 - late * 0.1) * moves;
      o[C.cy] += way * late * 0.12;
      o[arm] += late * 0.34 - 0.1 * hard + rough * 0.02;
      o[hand] += pump * 0.62;
      o[fold] += pump * 0.42;
      // Low speeds bend less, high ones more.
      o[C.cx] += (smooth((v - 12) / 14) * 0.4 - 0.05) * bend * moves;
    }
    // What knows by itself how high it is: see the end.
    let own = 0;
    const t = max(0, m.sharpT - m.back);
    if (t < ROUND.dur) {
      const far = abs(m.sharp),
        w = smooth((far - 0.4) / 0.45) * smooth(t / 0.075) * moves,
        round = smooth((far - 1.9) / 0.4);
      if (w > 0 && round < 1 && t < SHARP.dur)
        play(
          m.sharp > 0 ? SHARP : SHARP_R,
          t,
          o,
          (w * (1 - round)) / (1 - w * round),
        );
      if (w > 0 && round > 0)
        play(m.sharp > 0 ? ROUND : ROUND_R, t, o, w * round);
      own = w * (1 - smooth((t - 0.3) / 0.25));
    }
    // Upright a body is taller than in a bend. From one into the other it does
    // not stand up for that, it would take time that nobody has: the skates are
    // light under a body that stays low, and swing through below.
    if (over > 0 || caught > 0) {
      const w = max(over, caught) * moves,
        // After a dodge it is lower still; and the longer it takes to lean the
        // other way, the lower, or it would come up in between.
        most =
          (0.69 - caught * (0.15 + 0.2 * (1.2 - B.quick))) *
            hypot(1, m.s[2], m.s[4]) +
          (caught * B.low) / TALL,
        up = o[C.high] - most;
      if (up > 0) o[C.high] -= (up - 0.12 * (1 - exp(-up / 0.12)) * 0.5) * w;
      o[C.hx] += 0.09 * w * (1 - bend);
      o[C.cx] += 0.16 * w * (1 - bend);
    }
    // Shot out of a slide: from the coil on it is as when a boost is lit. But it
    // comes from further down, and stays there for the push; and the leg that
    // made it lets go of the ground at once, or it would hold the hips back.
    const out = now - was.slid;
    if (out < 0.4 && was.shot > 0) {
      const { shot, from } = was,
        leg = from > 0 ? C.lPlant : C.rPlant,
        gone =
          shot *
          0.6 *
          smooth((out - 0.035) / 0.04) *
          (1 - smooth((out - 0.2) / 0.15));
      play(from > 0 ? LAUNCH_L : LAUNCH, out + 0.04, o, shot);
      o[leg] -= gone;
      o[leg + 1] -= gone;
      o[C.high] -=
        shot * 0.13 * smooth(out / 0.05) * (1 - smooth((out - 0.08) / 0.24));
      own = max(own, shot * (1 - smooth((out - 0.15) / 0.25)));
    }
    const b = m.boostT - m.back;
    if (b < LAUNCH.dur && out > 0.4) {
      // The leg whose push it was when the boost was lit.
      const from = m.stride - b * m.pace + 0.25;
      play(
        from - floor(from) < 0.5 ? LAUNCH : LAUNCH_L,
        max(0, b),
        o,
        smooth(b / 0.03),
      );
      // An arm that did not swing takes its time to come from where it was.
      aside(o, m, m.speed, 1 - smooth(b / 0.16));
    }
    // A speed that settles pulls the body back. One that goes on skating hard
    // keeps its chest down in it. And one that is thrown ahead whole keeps its
    // trunk in line with the leg that pushes, its eyes up, and enough leg under
    // it: the lean alone brings the knee ahead of the toes.
    const w = -ahead * moves * (1 - deep);
    if (w > 0) {
      o[C.cx] += w * m.drive * 1.2;
      o[C.hx] += w * m.drive * 0.8;
      o[C.fwd] += w * m.drive * 0.25;
    } else {
      o[C.cx] += w * 0.55;
      o[C.high] -= w * 0.2 * (1 - own);
    }
    // Nobody skates with the head below the hips.
    const flat = o[C.cx] - 68 * DEG;
    if (flat > 0) o[C.cx] -= (flat - 0.24 * (1 - exp(-flat / 0.24))) * moves;
    // Arms that work do not trail, whatever drives the body.
    o[C.loose] *= 1 - 0.75 * smooth((m.thrust - 8) / 22) * was.wish;
  }
  // When the skates stand, he stands: he does not rock after them. Unless he
  // throws his weight into a blow.
  if (EASE[a.body]?.brakes && ahead < 0 && !a.move)
    o[C.lean] *=
      1 -
      0.7 *
        smooth(-ahead / 0.08) *
        (1 - m.drive) *
        (1 - smooth((m.speed - 2) / 3));
  if (a.guard && !a.stun) {
    // Until all of it stands still, not just the skates.
    const w = max(
      smooth((m.speed - 1.5) / 3),
      smooth((-m.thrust - 9) / 14) * smooth(m.speed / 0.4),
    );
    if (w > 0) {
      lay(o, STOP, w);
      o[C.high] += sin(now * 88) * 0.004 * w;
    }
  }
  // Each of them has a way of doing it.
  o[C.high] -= (B.low / TALL) * moves;
  o[C.rOut] += B.wide * 0.3 * moves;
  o[C.lOut] += B.wide * 0.3 * moves;
  o[C.cx] += B.lean * DEG * moves;
  const swing = 1 + (B.swing - 1) * moves,
    out = B.arms[0] * DEG * moves,
    bent = B.arms[1] * DEG * moves;
  o[C.rax] *= swing;
  o[C.lax] *= swing;
  o[C.raz] += out;
  o[C.laz] += out;
  o[C.rel] = folds(o[C.rel] + bent);
  o[C.lel] = folds(o[C.lel] + bent);
  // Folded up over its thighs, a body has its arms pass beside them.
  const tight = smooth((o[C.cx] - 60 * DEG) / (16 * DEG)) * moves;
  if (tight > 0) {
    o[C.raz] += beside(o[C.rax]) * tight;
    o[C.laz] += beside(o[C.lax]) * tight;
  }
  // The flatter the trunk, the less an arm goes back against it: a hand above
  // the head behind is a salute.
  const most = o[C.cx] + ahead - (100 + 7 * m.surge) * DEG;
  if (o[C.rax] < most) o[C.rax] = most + (o[C.rax] - most) * 0.3;
  if (o[C.lax] < most) o[C.lax] = most + (o[C.lax] - most) * 0.3;
}
// How far down it is in a bend, `t` seconds after it began to work there: down
// in .15 s, and up again until the next time.
const BEAT = 0.5,
  pumps = (t) => {
    if (t <= 0) return 0;
    const u = t / BEAT - floor(t / BEAT);
    return u < 0.3 ? smooth(u / 0.3) : 1 - smooth((u - 0.3) / 0.7);
  };
// No elbow opens beyond straight, or folds up flat, whatever is laid on it.
const folds = (x) =>
  x > 2.2 ? 2.2 + 0.3 * (1 - exp((2.2 - x) / 0.3)) : max(0.08, x);
// How much further out an arm at `x` goes for that.
const beside = (x) => 0.42 * exp(-(((x - 0.68) / 0.48) ** 2));
// Those who are drawn, and when they last were: who stands about looks at the
// nearest foe among them. `FOE`: which way that is, how sure, and how close.
const SEEN = [],
  WHEN = [],
  FOE = { yaw: 0, look: 0, near: 0 };
function meet(m) {
  const { a } = m,
    now = m.time;
  SEEN[a.id] = a;
  WHEN[a.id] = now;
  let x = 0,
    z = 0,
    most = 0,
    near = 0;
  for (let i = 0; i < SEEN.length; i++) {
    const b = SEEN[i];
    if (!b) continue;
    // Somebody of another round, or not in this one any more.
    if (WHEN[i] > now || now - WHEN[i] > 0.15) {
      SEEN[i] = null;
      continue;
    }
    if (b === a || !against(a, b) || !(abs(b.ry - a.ry) <= 3)) continue;
    const dx = b.rx - a.rx,
      dz = b.rz - a.rz,
      d = max(0.3, hypot(dx, dz)),
      // The closer one counts for far more, but eyes do not jump between two.
      w = smooth((16 - d) / 6) / (d * d * d);
    x += (dx / d) * w;
    z += (dz / d) * w;
    most = max(most, smooth((16 - d) / 6));
    near = max(near, smooth((8 - d) / 3));
  }
  FOE.near = near;
  FOE.yaw = most ? wrap(atan2(x, z) - m.face) : 0;
  // Behind the back there is a side it would have to turn to.
  FOE.look = most * smooth((2.5 - abs(FOE.yaw)) / 0.6);
}
// Standing, as far as `w` says.
function wait(o, m, w, was) {
  const { a } = m,
    now = m.time - m.back,
    W = WAIT[a.body] || WAIT[3],
    { near } = was,
    u = now / W.time + a.body * 0.37,
    // Ready goes round faster.
    r = (now * 2.3) / W.time + a.body * 0.2;
  if (near < 1)
    play(W.about, u - floor(u), o, (w * (1 - near)) / (1 - w * near));
  if (near > 0) play(W.ready, r - floor(r), o, w * near);
  // Breath, and the beat.
  const breath = sin(now * 1.9 + a.body),
    beat = sin(now * 2 * PI * W.beat[0]) * (1 + 0.5 * near);
  o[C.cx] += (breath * 0.02 + beat * W.beat[1] * 2) * w;
  o[C.high] -= (beat * W.beat[1] - breath * 0.003) * w;
  o[C.raz] += breath * 0.02 * w;
  o[C.laz] += breath * 0.02 * w;
  if (a.body === 3) {
    // His head is on it, and so is the free skate.
    const tap = 1 - near;
    o[C.nx] += beat * 0.09 * w * tap;
    o[C.lPitch] -= max(0, beat) * 0.22 * w * tap * (1 - o[C.lLoad]);
  }
  if (!a.lock) {
    // Eyes first, then the shoulders, and the hips a little.
    const to = was.trunk * w;
    const chest = to * 0.3 * (0.4 + 0.6 * near);
    o[C.ny] += clamp(was.eyes * 1.05 * w - chest, -1.1, 1.1);
    o[C.cy] += chest;
    o[C.hy] += to * 0.12 * near;
  }
}
// How each of them stands behind a guard (GUARD in reactions.js), but for the
// arms.
const braced = (body, leg) => ({
    body: pose({ bal: 1, lLoad: 0.5, ...body }),
    leg: pose({ rLoad: 0.5, ...leg }),
  }),
  BRACED = [
    braced(
      {
        high: low(0.25),
        hips: [8, -20, 0],
        chest: [27, -15, 0],
        l: [0.25, 0.14],
        lToe: 5,
      },
      { r: [-0.24, 0.17], rToe: 24, rPitch: 8 },
    ),
    braced(
      {
        high: low(0.2),
        hips: [6, -8, 0],
        chest: [24, -6, 0],
        l: [0.16, 0.26],
        lToe: 14,
      },
      { r: [-0.12, 0.26], rToe: 20 },
    ),
    braced(
      {
        high: low(0.31),
        hips: [6, -38, 0],
        chest: [15, -42, 0],
        l: [0.3, 0.1],
        lToe: 0,
      },
      { r: [-0.36, 0.17], rToe: 44 },
    ),
    braced(
      {
        high: low(0.2),
        hips: [0, -30, 4],
        chest: [10, -38, 8],
        l: [0.24, 0.12],
      },
      { r: [-0.28, 0.16], rToe: 34 },
    ),
  ];
// Whoever lets his guard down stands up out of it, `t` seconds ago: the hands
// are down first, then the weight goes on to the front skate, the one behind is
// lifted in, and the body comes up, a little too far.
function rise(o, a, t, w) {
  if (t > 0.9) return;
  const B = BRACED[a.body] || BRACED[3],
    step = smooth((t - 0.16) / 0.24),
    air = 4 * step * (1 - step);
  lay(o, B.body, (1 - smooth((t - 0.03) / 0.5)) * w);
  lay(o, B.leg, (1 - step) * w);
  o[C.rUp] += 0.05 * air * w;
  o[C.rPitch] += 0.16 * air * w;
  o[C.rLoad] *= 1 - air * w;
  o[C.high] += 0.012 * sin(PI * clamp((t - 0.35) / 0.5, 0, 1)) * w;
}
// What each of them did a moment ago, as far as the way it skates on depends on
// it. `off`: how far it is ahead of the clock that the body keeps for its stride,
// in rounds. Out of a bend it is the outer leg that pushes, the one that held it
// all, so the stride has to go on from there; what that has changed is given
// back little by little. `slid`: when it last slid, `from` which side, and how
// hard it was `shot` out of that; `way` until the stride knows. `hill`: how
// steeply it goes up, as the body has got used to it. `over`: how far it is in
// crossovers. `turns`: whether it leans for a bend. Coming up out of one, to
// `leant` and until `when`, a body swings a little too far, and that is no bend
// to the other side: it only looks like one if there is a real push behind it.
// `held`: when it last held up its guard. `near`, `eyes` and `trunk`: how ready it
// is for the foe who is near, and which way it looks and turns for him; somebody
// who rushes past does not make it twitch. `into`: how much of its pose belongs
// to a bend, to the left if it is above 0. `drag`: the same for rolling out and
// for the stop at the end of that, out of which a body has to stand up first.
// `kick`: the same for a stride that has to be there before anything moves, and
// `start` for how it looks then. A push may stop at once; legs may not.
const PAST = new WeakMap(),
  // Where the stride is when a bend to the left lets go, and when the leg comes
  // off the ground that pushed it out of a sudden turn.
  LET_GO = 0.1,
  PUSHED = 0.36;
function past(m) {
  let s = PAST.get(m);
  if (!s)
    PAST.set(
      m,
      (s = {
        off: 0,
        time: 0,
        bend: 0,
        sharp: 0,
        spent: 0,
        slid: -9,
        way: 0,
        from: 0,
        shot: 0,
        hill: 0,
        over: 0,
        turns: 1,
        leant: 0,
        when: -9,
        held: -9,
        near: 0,
        eyes: 0,
        trunk: 0,
        into: 0,
        drag: 0,
        kick: 0,
        start: 0,
        wish: 1,
        dodged: -9,
        aside: 0,
        fake: new Float64Array(2),
      }),
    );
  // Asked for once more, for a moment ago.
  if (m.back) return s;
  const dt = clamp(m.time - s.time, 0, 0.1),
    // Legs that hurry a little are at work; legs that wait hang in the air.
    most = dt * (s.off > 0 ? 0.14 : 0.32),
    { side, a } = m;
  let to = 0;
  if (m.snap || m.time < s.time)
    ((s.slid = s.held = -9), (s.hill = s.over = 0));
  const eye = clamp(FOE.yaw, -1.3, 1.3) * FOE.look;
  if (m.snap) ((s.near = FOE.near), (s.eyes = s.trunk = eye));
  else {
    s.near +=
      (FOE.near - s.near) * (1 - exp(-(FOE.near > s.near ? 7 : 1.3) * dt));
    // They go to him at once, and leave him slowly.
    s.eyes +=
      (eye - s.eyes) * (1 - exp(-(abs(eye) > abs(s.eyes) ? 13 : 6) * dt));
    s.trunk += (eye - s.trunk) * (1 - exp(-5 * dt));
  }
  if (a.guard && !a.stun && !a.move && m.mode === "ground") s.held = m.time;
  // Whoever has just dodged, and how much of that went to his left.
  if (m.snap || m.time < s.dodged || a.move || a.stun > 0) s.dodged = -9;
  else if (a.dodgeT > 0) {
    s.dodged = m.time;
    s.aside = (a.dodgeX * cos(m.face) - a.dodgeZ * sin(m.face)) / DODGE.speed;
  }
  const steep =
    m.mode === "ground" ? clamp(m.go.y / max(4, m.speed), -0.5, 0.5) : 0;
  s.hill += (steep - s.hill) * (1 - exp(-10 * dt));
  s.time = m.time;
  const push = m.ax * cos(m.face) - m.az * sin(m.face);
  if (m.snap) ((s.turns = 1), (s.when = -9));
  else if (abs(side) < 0.1) s.turns = 0;
  else if (
    push * side >
    (s.leant * side < 0 && m.time - s.when < 0.7 ? 6 : 1.2) * abs(side)
  )
    s.turns = min(1, s.turns + dt / 0.06);
  if (abs(side) > 0.3 && s.turns > 0.5) ((s.leant = side), (s.when = m.time));
  // The leg that pushes it out of a sudden turn comes off the ground then,
  // however long the bend goes on.
  const into =
    smooth((abs(side) - 0.11) / 0.32) *
    smooth(s.turns) *
    (1 - smooth(s.spent)) *
    (side < 0 ? -1 : 1);
  s.into += (into - s.into) * (m.snap ? 1 : 1 - exp(-22 * dt));
  if (abs(s.into) < 0.002) s.into = 0;
  // Someone who is braked while he rolls backwards is pushed ahead as well, and
  // does nothing for it. `fake`: how much harder than he does he seems to work.
  const I = a.intent;
  if (!I || I.boost || a.auto || !(I.rest || I.idle || I.brake)) s.wish = 1;
  else s.wish = m.snap ? 0 : max(0, s.wish - dt / 0.15);
  const fake = clamp(m.thrust / 5, 0, 5) * (1 - s.wish);
  if (m.snap) ((s.fake[0] = fake), (s.fake[1] = 0));
  else spring(s.fake, 0, fake, 16, 1, dt);
  s.kick = max(
    smooth((m.thrust - 4) / 14) * s.wish,
    m.snap ? 0 : s.kick - dt / 0.3,
  );
  s.start = max(
    smooth((m.thrust - 5) / 14) * (1 - smooth((m.speed - 10) / 8)) * s.wish,
    m.snap ? 0 : s.start - dt / 0.2,
  );
  const { ends, brakes } = EASE[a.body] || EASE[3];
  s.drag = max(
    smooth(m.speed / ends[0]),
    0.7 *
      smooth((-m.thrust - 3) / 8) *
      (brakes ? smooth(m.speed / ends[0]) : 1),
    m.snap || m.mode !== "ground" ? 0 : s.drag - dt / ends[1],
  );
  s.off -= clamp(s.off, -most, most) * (1 - 0.8 * s.over);
  // Here the clock itself was just set.
  if (m.snap || m.speed < 0.4 || m.boostT < 0.02 || m.landT < 0.02) s.off = 0;
  if (a.sliding && m.mode === "ground") {
    s.slid = m.time;
    s.way = s.from = a.slideDir < 0 ? -1 : 1;
    s.shot = s.bend = s.sharp = s.over = 0;
    return s;
  }
  const out = m.time - s.slid;
  // The game gives it the speed at once, long before any of it is seen.
  if (out < 0.1) {
    s.shot = max(s.shot, smooth((hypot(m.v.x, m.v.z) - m.speed - 1) / 3));
    // The leg that was folded shoots it out. The stride has to know at once, or
    // its legs would first go where they had been before the slide.
    if (s.way && s.shot > 0.3) {
      to = (s.way > 0 ? PUSHED + 0.5 : PUSHED) + (out - 0.18) * m.pace;
      s.way = 0;
    }
  } else s.way = 0;
  if (m.sharpT < 0.1)
    ((s.sharp = abs(m.sharp) > 0.55 ? m.sharp : 0), (s.spent = 0));
  else if (s.sharp && m.sharpT > 0.38) {
    to = (s.sharp > 0 ? PUSHED : PUSHED + 0.5) + (m.sharpT - 0.38) * m.pace;
    s.sharp = s.bend = 0;
    s.spent = 1;
  }
  // The leg that has just pushed it out of a sudden turn does not do it twice.
  if (m.sharpT > 0.62) s.spent = max(0, s.spent - dt / 0.2);
  if (abs(side) > 0.42 && !s.spent) s.bend = side;
  else if (s.bend) {
    // How long ago that was: pictures come when they like.
    const late =
      dt * clamp((0.42 - abs(side)) / max(0.01, abs(s.bend - side)), 0, 1);
    if (!to && !s.sharp && m.crossing < 0.4 && !(s.over && m.speed > 19))
      to = (s.bend > 0 ? LET_GO : LET_GO + 0.5) + late * m.pace;
    s.bend = 0;
  }
  // As far over as it goes it holds that for a while. Not when it is fast: it
  // has sunk down onto its outer leg then, and drives straight out of that into
  // the first crossover. They begin where both skates are down and apart, or one
  // leg would go through the other; not when the bend is as good as over.
  const lean = abs(side),
    quick = smooth((m.speed - 17) / 4),
    deep = smooth((lean - 0.56) / 0.34),
    long = m.bentT > max(0.34 - 0.13 * quick, 0.5 * deep * (1 - quick)),
    may = m.crossing > 0.1 || quick > 0.5,
    more = (m.s[3] * cos(m.face) - m.s[5] * sin(m.face)) * (side > 0 ? 1 : -1);
  if (long && may && (s.over || (lean > 0.42 && more > -0.8))) {
    if (!s.over) to = (side > 0 ? 0.25 : 0.75) + 0.88;
    s.over = min(1, s.over + dt / 0.2);
  } else s.over = max(0, s.over - dt / 0.2);
  if (to) {
    // Rather in a hurry afterwards than slower.
    const off = to - m.stride;
    s.off = off - floor(off + 0.6);
  }
  return s;
}
// Two motions that go over into each other: `k` of the second. Together they are
// as heavy as `w`, always; one laid over the other would count for more than one
// alone, and all of it would jump where the second begins.
function both(a, b, k, t, o, w) {
  if (k < 1) play(a, t, o, (w * (1 - k)) / (1 - w * k));
  if (k > 0) play(b, t, o, w * k);
}
// The arm that does not swing with the other, where he has one.
function aside(o, m, v, w) {
  const p = ASIDE[m.a.body];
  if (p) lay(o, p, m.build.way.aside * smooth((v - 6) / 5) * w);
}
// The stride for a speed of `v`, at `at` of its round, as far as `work` says.
// `up`: how much of a climb it is.
function stride(o, m, was, v, at, work, up) {
  const B = m.build,
    id = m.a.body,
    one = STRIDE[id] ? id : 3,
    now = m.time - m.back,
    // No two pushes are alike: how deep, how wide and how soon they are drifts
    // a little, and never comes round to where it was.
    p = sin(now * 1.7 + id * 2.1) * 0.6 + sin(now * 2.9 + id) * 0.4,
    q = sin(now * 1.3 + id * 1.3) * 0.5 + sin(now * 2.3 + id * 3) * 0.5,
    // Out of a stand the first push is over almost before it has begun.
    // And so is each one uphill, toes out.
    start = max(was.start, 0.55 * up),
    cruise = smooth((v - 4.5) / 6),
    sprint = smooth((v - 12.5) / 6),
    race = smooth((v - 21) / 5);
  // And the push that lights a boost is over in no time. After it the stride
  // takes its time until it is where its clock is.
  const b = m.boostT - m.back,
    lit =
      0.17 * (1 - m.surge) * smooth(b / 0.17) * (1 - smooth((b - 0.3) / 1.2)),
    // Slow as somebody may still be, what he does for a boost is the same.
    surge = m.surge * smooth((v - 6) / 6);
  let u = at + lit + B.skip * sin(2 * PI * at) + q * 0.012;
  u -= floor(u);
  if (start > 0) u += 0.03 * start * sin(2 * PI * u) ** 2;
  if (surge < 1) {
    const rest = (work * (1 - surge)) / (1 - work * surge);
    if (race > 0) both(SPRINT[one], RACE[one], race, u, o, rest);
    else if (sprint > 0) both(STRIDE[one], SPRINT[one], sprint, u, o, rest);
    else both(STROLL[one], STRIDE[one], cruise, u, o, rest);
  }
  if (surge > 0) play(SURGE[one], u, o, work * surge);
  if (start > 0) play(START[one], u, o, work * start);
  const sway = 1 + work * (B.sway * (1 + p * 0.1) - 1),
    tilt = 1 + work * (B.tilt * (1 + q * 0.12) - 1);
  o[C.side] *= sway;
  o[C.cz] *= tilt;
  o[C.cy] *= tilt;
  aside(o, m, v, work);
  if (one === 3) add(o, SLOUCH, work);
  // For a boost the head stays where it is.
  o[C.high] -=
    (B.bob * (1 - 0.7 * surge) * cos(4 * PI * (u - 0.37)) + p * 0.006) * work;
  o[C.cx] += q * 0.03 * work;
}
function slide(o, m) {
  const a = m.a,
    way = a.slideDir < 0 ? -1 : 1,
    now = m.time - m.back,
    t = max(0, a.slideT - STEP + m.ahead - m.back),
    B = m.build;
  past(m);
  play(way > 0 ? SLIDE : SLIDE_R, t, o, 1);
  // The skater already points some way into the bend.
  const off = m.speed > 1 ? wrap(m.face - atan2(m.go.x, m.go.z)) * way : 0;
  o[C.turn] *= clamp(1 - off / (74 * DEG), 0.14, 1);
  // Wheels that go sideways chatter, and all of the body with them.
  const fast = smooth((m.speed - 4) / 6),
    rough = sin(now * 69),
    other = sin(now * 57 + 1),
    // In a bend the lean alone brings it down to the ground. And turned into it,
    // it would lean over its own toes: so it stands up against that.
    into = smooth((m.side * way - 0.25) / 0.55);
  o[C.lean] *= 1 - into * 0.4;
  o[C.cx] -= into * 0.3;
  o[C.hx] -= into * 0.12;
  o[C.high] += rough * 0.005 * fast - B.low / TALL + into * 0.05;
  o[way > 0 ? C.rOut : C.lOut] += other * 0.012 * fast;
  o[C.cx] += rough * 0.008 * fast;
  o[C.raz] += other * 0.025 * fast + B.arms[0] * DEG * 0.5;
  o[C.laz] += rough * 0.025 * fast + B.arms[0] * DEG * 0.5;
}
