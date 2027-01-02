// What a skater does about others: guards, parries, dodges and catches; what a
// blow does to a body, on the ground, in the air, against a wall and on the
// floor; and how it ends, in victory or defeat. AUTHORING.md explains the keys.
import * as T from "three";
import { COMBAT, DODGE } from "../core/config.js";
import {
  C,
  CHANNELS,
  PARTS,
  PART,
  ROUND,
  SIZE,
  STAND,
  clip,
  pose,
  play,
  lay,
  add,
} from "./clip.js";
import { nearest } from "./springs.js";
import {
  low,
  cast,
  both,
  POP,
  TURNED,
  SHOVED,
  PUSHED,
  ASIDE_R,
  ASIDE_L,
  REPELLED,
  BURST,
  DAZED,
  WORN,
  STOPPED,
} from "./hits.js";
import {
  LAUNCHED,
  THROWN,
  WHIPPED,
  FOLDED,
  SPIKED,
  BOWED,
  SPUN,
  SWEPT,
  MEETS_FRONT,
  MEETS_BACK,
  ON_HANDS,
  SPRAWLED,
  SPREAD,
  LIMP,
  MANNER,
  SPLAT,
  HUNG,
  SLUMP,
  FACED,
  KNEELS,
  TURNS,
  PEELS,
  ROLL_BACK,
  ROLL_ON,
  SLAM,
  FRONT,
  KNEES,
  OUT_BACK,
  OUT_FRONT,
} from "./falls.js";
import { groundAt } from "../core/world.js";
import {
  atan2,
  PI,
  sin,
  cos,
  abs,
  min,
  max,
  exp,
  sign,
  hypot,
  sqrt,
  floor,
  clamp,
  smooth,
  wrap,
} from "../core/math.js";

// ------------------------------------------------------------- guard, parry
// Everybody hides in their own way. Fists beside the head, not before it: that
// is where they can be seen from behind, too.
//   Kiri makes herself small behind both fists; Bo shuts both forearms before
//   his face like a door, elbows wide; Juno stands sideways, one hand out, one
//   at the chin; Vale has the shoulder up and the front hand low.
// A push is not a reason to turn for a stop, hence `turn`.
const FIRM = { turn: 0, slip: 0, bal: 1, look: 1, loose: 0.25 },
  GUARD = [
    pose({
      ...FIRM,
      high: low(0.25),
      hips: [8, -20, 0],
      chest: [27, -15, 0],
      head: [10, 0, 0],
      rs: [0.03, 0.03],
      ls: [0.05, 0.03],
      rh: [0.27, 0.19, 1.42],
      lh: [0.37, 0.17, 1.46],
      ra: [50, 12, 136, -8],
      la: [58, 10, 130, 4],
      r: [-0.24, 0.17],
      l: [0.25, 0.14],
      rToe: 24,
      lToe: 5,
      rPitch: 8,
      rLoad: 0.5,
      lLoad: 0.5,
    }),
    pose({
      ...FIRM,
      high: low(0.2),
      hips: [6, -8, 0],
      chest: [24, -6, 0],
      head: [14, 0, 0],
      rs: [0.05, 0.03],
      ls: [0.05, 0.03],
      rh: [0.36, 0.02, 1.52],
      lh: [0.42, 0.04, 1.45],
      ra: [74, 34, 122, -34],
      la: [80, 32, 120, -30],
      r: [-0.12, 0.26],
      l: [0.16, 0.26],
      rToe: 20,
      lToe: 14,
      rLoad: 0.5,
      lLoad: 0.5,
    }),
    pose({
      ...FIRM,
      high: low(0.31),
      hips: [6, -38, 0],
      chest: [15, -42, 0],
      head: [4, 0, 0],
      ls: [0.05, 0],
      rh: [0.16, 0.12, 1.32],
      lh: [0.58, 0.12, 1.3],
      ra: [38, 26, 128, -8],
      la: [74, 10, 58, 4],
      r: [-0.36, 0.17],
      l: [0.3, 0.1],
      rToe: 44,
      lToe: 0,
      rLoad: 0.6,
      lLoad: 0.4,
    }),
    pose({
      ...FIRM,
      high: low(0.2),
      hips: [0, -30, 4],
      chest: [10, -38, 8],
      head: [10, 0, -6],
      ls: [0.05, 0.03],
      rh: [0.2, 0.16, 1.5],
      lh: [0.3, -0.06, 1.12],
      ra: [48, 16, 138, -8],
      la: [30, 16, 82, -40],
      r: [-0.28, 0.16],
      l: [0.24, 0.12],
      rToe: 34,
      rLoad: 0.62,
      lLoad: 0.38,
    }),
  ],
  // The same for the arms alone, over legs that are busy stopping. Those hang on
  // the chest, so the fists go down with the head: beside the jaw, a hand's
  // breadth before it, and never above the brow.
  HIDES = { lhw: 0, loose: 0.3 },
  REAR = [
    { rhw: 0, ra: [68, 14, 130, -6] },
    { rhw: 0, ra: [78, 30, 120, -34] },
    { rhw: 0, ra: [64, 22, 128, -8] },
    { rhw: 0, ra: [68, 14, 131, -8] },
  ],
  COVER = [
    pose({ ...HIDES, ...REAR[0], la: [30, 12, 124, 6] }),
    pose({ ...HIDES, ...REAR[1], la: [38, 28, 118, -30] }),
    pose({ ...HIDES, ...REAR[2], la: [34, 14, 78, 6] }),
    pose({ ...HIDES, ...REAR[3], la: [46, 12, 84, -36] }),
  ],
  // The right one alone: it does not wait at the hip until a parry is over.
  RISES = REAR.map((p) => pose(p)),
  // The trunk is braked, the arms are not: elbows and fists run on a little, and
  // come back as he gets up.
  RUNS_ON = pose({
    ra: [13, 0, -16],
    la: [13, 0, -16],
    rs: [0.02, -0.03],
    ls: [0.02, -0.03],
  }),
  // The left hand dips across to the right, and from there the forearm sweeps
  // outwards, while hips and shoulders turn the other way behind it.
  PARRY = cast({
    lead: { chest: 0.006, hips: 0.012 },
    dur: 0.2,
    keys: [
      {
        s: 0.025,
        P: [-0.07, 0, -0.22],
        hips: [10, -8, 0],
        chest: [24, 14, -3],
        head: [6, 0, 0],
        look: 1,
        loose: 0.3,
        lh: [0.24, -0.12, 1.2],
        la: [46, 4, 100, -30],
        rh: [0.28, 0.14, 1.42],
        ra: [48, 12, 132, -8],
        r: [-0.2, 0.15],
        l: [0.2, 0.12],
        rToe: 24,
        rLoad: 0.6,
        lLoad: 0.4,
      },
      {
        s: 0.075,
        P: [-0.02, 0, -0.18],
        hips: [6, -32, 1],
        chest: [8, -38, 3],
        lh: [0.48, 0.3, 1.5],
        la: [80, 30, 84, 0],
        rh: [0, 0.27, 1.18],
        ra: [-30, 28, 118, 0],
        lw: [0, -14, 0],
        r: [-0.22, 0.15],
        l: [0.24, 0.12],
        rLoad: 0.5,
        lLoad: 0.5,
      },
      {
        s: 0.15,
        hips: [6, -34, 1],
        chest: [8, -46, 4],
        lh: [0.4, 0.48, 1.46],
        rh: [-0.06, 0.27, 1.14],
      },
      { s: 0.2, chest: [12, -40, 2], lh: [0.4, 0.42, 1.42] },
    ],
  }),
  // It has met the blow: the forearm throws it wide, the whole left side goes
  // with it, the right heel comes up; and then the right fist is cocked, for as
  // long as there is something to answer.
  COCKED = {
    P: [0, 0, -0.25],
    hips: [10, -32, 0],
    chest: [19, -50, 2],
    head: [4, 0, 0],
    lh: [0.44, 0.24, 1.28],
    la: [58, 20, 80, 0],
    rh: [-0.16, 0.27, 1.07],
    ra: [-44, 24, 104, 0],
    r: [-0.28, 0.16],
    l: [0.28, 0.13],
    rPitch: 12,
    rLoad: 0.5,
    lLoad: 0.5,
    loose: 0.8,
  },
  FISTS = pose({ rh: COCKED.rh, lh: COCKED.lh }), // where they are then
  BEAT = cast({
    dur: 0.55,
    keys: [
      {
        s: 0,
        P: [0.03, 0, -0.2],
        hips: [4, -32, 2],
        chest: [0, -38, 7],
        head: [2, 0, 0],
        look: 1,
        loose: 0.5,
        lh: [0.48, 0.5, 1.52],
        la: [84, 50, 64, 0],
        rh: [-0.06, 0.28, 1.14],
        ra: [-36, 30, 116, 0],
        r: [-0.26, 0.16],
        l: [0.26, 0.13],
        rPitch: 16,
        rLoad: 0.45,
        lLoad: 0.55,
      },
      {
        s: 0.05,
        P: [0.11, 0.03, -0.15],
        hips: [2, -40, 3],
        chest: [-4, -50, 10],
        head: [-4, 10, 0],
        lh: [0.36, 0.7, 1.42],
        la: [64, 84, 40, 0],
        rh: [-0.14, 0.28, 1.1],
        r: [-0.36, 0.16],
        l: [0.3, 0.13],
        rPitch: 28,
        rLoad: 0.3,
        lLoad: 0.7,
      },
      {
        s: 0.115,
        P: [0.07, 0.02, -0.21],
        chest: [6, -52, 6],
        lh: [0.36, 0.62, 1.2],
        la: [40, 68, 50, 0],
      },
      { s: 0.21, ...COCKED },
      { s: 0.55, ...COCKED, P: [0, 0, -0.22], chest: [17, -46, 2] },
    ],
  }),
  // In the very last moment: the same, but it goes through the roof.
  PERFECT = cast({
    dur: 0.6,
    keys: [
      {
        s: 0,
        P: [0.06, 0, -0.12],
        hips: [0, -30, 3],
        chest: [-10, -38, 12],
        head: [-8, 4, 0],
        look: 1,
        loose: 0.5,
        lh: [0.42, 0.52, 1.74],
        la: [116, 44, 40, 0],
        rh: [-0.1, 0.3, 1.12],
        ra: [-40, 34, 108, 0],
        r: [-0.3, 0.16],
        l: [0.28, 0.13],
        rPitch: 24,
        rLoad: 0.35,
        lLoad: 0.65,
      },
      {
        s: 0.055,
        P: [0.17, 0.05, -0.04],
        hips: [-4, -34, 5],
        chest: [-18, -46, 15],
        head: [-14, 16, -4],
        lh: [0.26, 0.72, 1.86],
        la: [132, 66, 12, 0],
        rh: [-0.2, 0.3, 1.04],
        r: [-0.44, 0.17],
        l: [0.32, 0.13],
        rPitch: 38,
        rLoad: 0.2,
        lLoad: 0.8,
      },
      {
        s: 0.14,
        P: [0.12, 0.03, -0.14],
        hips: [2, -36, 3],
        chest: [-6, -50, 10],
        lh: [0.28, 0.74, 1.5],
        la: [72, 94, 14, 0],
      },
      { s: 0.27, ...COCKED, P: [0.04, 0, -0.29], chest: [23, -56, 2] },
      { s: 0.6, ...COCKED },
    ],
  }),
  // The right hand goes out for the ring and gives way as it comes in.
  CATCH = pose({
    chest: [4, 14, -4],
    rh: [0.3, 0.36, 1.64],
    ra: [112, 40, 48, 0],
    la: [10, 34, 50, 0],
  });

// ------------------------------------------------------------- dodge
// One push and one glide, 0.24 seconds, and it has to be there in the first
// picture: so the first key is the extreme. The hips go first, thrown to the
// side or ahead; the head is late, and goes through low. And low it stays: one
// flat arc, with nothing in the middle that stands up. The leg that pushed
// trails long and flat, the other one carries him; at the end the outer
// skate is set down wide and catches the speed while he is deepest, and what
// comes then lets him up (see `caught`). To the right; the left one is the
// mirror of it.
const [SIDEWAYS, SIDEWAYS_L] = both({
    lead: { chest: -0.008, arm: -0.014, fore: -0.024 },
    keys: [
      {
        s: 0.02,
        P: [-0.02, -0.26, -0.26],
        lean: 0.9,
        look: 1,
        hips: [10, -8, 12],
        chest: [30, -2, -24],
        head: [0, 0, 12],
        rh: [0.26, 0.14, 1.26],
        rhw: 0,
        lhw: 0,
        ra: [44, 8, 124, 0],
        la: [18, 70, 50, 0],
        r: [0.08, 0.3],
        l: [-0.08, 0.5],
        lPitch: 24,
        rLoad: 0.35,
        lLoad: 0.65,
      },
      {
        s: 0.095,
        P: [-0.1, -0.12, -0.4],
        hips: [18, -12, 8],
        chest: [50, -10, -8],
        head: [-10, 0, 4],
        ra: [74, 6, 110, 0],
        la: [-8, 86, 30, 0],
        r: [0.17, 0.16],
        rPitch: 0,
        l: [-0.16, 0.7, 0.025],
        lPitch: 4,
        lToe: -16,
        rLoad: 1,
        lLoad: 0,
      },
      {
        s: 0.17,
        P: [-0.1, -0.05, -0.46],
        hips: [20, -8, 2],
        chest: [50, -10, 2],
        head: [-10, 0, 2],
        ra: [64, 34, 84, 0],
        la: [22, 58, 74, 0],
        r: [0.12, 0.26, 0],
        l: [-0.06, 0.46, 0.035],
        rLoad: 1,
        lLoad: 0,
      },
      {
        s: 0.23,
        P: [-0.08, 0.03, -0.42],
        hips: [18, -4, -4],
        chest: [44, -14, 6],
        head: [-6, 0, 0],
        ra: [6, 60, 60, 0],
        la: [44, 24, 104, 0],
        r: [-0.02, 0.46],
        l: [0.12, 0.12],
        lPitch: 0,
        lToe: 0,
        rLoad: 0.65,
        lLoad: 0.35,
      },
    ],
  }),
  // Ahead: under it. The trunk drops, one arm is swept up behind, one stays at
  // the chin, a deep split between the skates; and he rolls on in the split.
  AHEAD = cast({
    lead: { arm: -0.01, fore: -0.02 },
    keys: [
      {
        s: 0.025,
        P: [0.24, 0, -0.36],
        lean: 0.3,
        look: 0.9,
        rhw: 0,
        lhw: 0,
        hips: [30, -8, 0],
        chest: [66, -18, 4],
        head: [-26, 0, 0],
        ra: [-44, 24, 26, 0],
        la: [58, 8, 122, 0],
        l: [0.6, 0.1],
        r: [-0.66, 0.15],
        rPitch: 32,
        rLoad: 0.6,
        lLoad: 0.4,
      },
      {
        s: 0.1,
        P: [0.16, 0, -0.41],
        lean: 0.2,
        hips: [32, -8, 0],
        chest: [65, -22, 6],
        head: [-32, 0, 0],
        ra: [-52, 34, 8, 0],
        la: [54, 12, 116, 0],
        l: [0.56, 0.1],
        r: [-0.74, 0.15],
        rPitch: 30,
        lLoad: 0.85,
        rLoad: 0.15,
      },
      {
        s: 0.17,
        P: [0.12, 0, -0.42],
        hips: [29, -2, 0],
        chest: [62, -8, 2],
        head: [-26, 0, 0],
        ra: [-22, 36, 44, 0],
        la: [44, 18, 108, 0],
        l: [0.48, 0.11],
        r: [-0.66, 0.14],
        rPitch: 30,
      },
      {
        s: 0.24,
        P: [0.06, 0, -0.41],
        lean: 0.4,
        hips: [22, 2, 0],
        chest: [55, 2, 0],
        head: [-14, 0, 0],
        ra: [24, 26, 92, 0],
        la: [40, 20, 100, 0],
        l: [0.32, 0.11],
        r: [-0.32, 0.13, 0.07],
        rPitch: 22,
      },
    ],
  }),
  // Back: seat first, the arms are left ahead, one skate leaves the ground and
  // follows with its wheels to the enemy, and is set down again while he sits.
  BACK = cast({
    lead: { arm: -0.01, fore: -0.02 },
    keys: [
      {
        s: 0.025,
        P: [-0.34, 0, -0.22],
        lean: 0.3,
        look: 1,
        rhw: 0,
        lhw: 0,
        hips: [14, 6, 0],
        chest: [52, 10, 0],
        head: [-10, 0, 0],
        ra: [104, 14, 22, 0],
        la: [82, 22, 34, 0],
        r: [0.04, 0.12],
        l: [0.34, 0.12],
        lPitch: -14,
        rLoad: 0.7,
        lLoad: 0.3,
      },
      {
        s: 0.1,
        P: [-0.22, 0, -0.38],
        hips: [16, 10, 0],
        chest: [56, 18, 0],
        head: [-20, 0, 0],
        ra: [98, 26, 34, 0],
        la: [52, 40, 60, 0],
        r: [-0.12, 0.11],
        l: [0.4, 0.13, 0.14],
        lPitch: -16,
        rLoad: 1,
        lLoad: 0,
      },
      {
        s: 0.165,
        P: [-0.16, 0, -0.39],
        hips: [16, 6, 0],
        chest: [52, 10, 0],
        head: [-16, 0, 0],
        ra: [80, 24, 76, 0],
        la: [50, 30, 90, 0],
        r: [-0.16, 0.12],
        l: [0.32, 0.14, 0.05],
        lPitch: -6,
      },
      {
        s: 0.24,
        P: [-0.08, 0, -0.34],
        lean: 0.4,
        hips: [14, -4, 0],
        chest: [44, -2, 0],
        head: [-10, 0, 0],
        ra: [54, 18, 112, 0],
        la: [50, 20, 112, 0],
        r: [-0.2, 0.14],
        l: [0.22, 0.13, 0],
        lPitch: 0,
        rLoad: 0.5,
        lLoad: 0.5,
      },
    ],
  });

// ------------------------------------------------------------- the end
// Everybody wins in their own way, but all of them turn round to whoever has
// been behind them all the time, and roll on backwards: `turn` 180 looks into
// the camera. The turn goes to the left, as a blow of the right hand does that
// has just been swung through.
//   Kiri jumps round, pulls both fists down and then punches the sky, twice;
//   Bo comes round slowly, knocks his fists together and opens both arms;
//   Juno whirls round one and a half times on one skate, an arm goes up;
//   Vale lets himself drift round with open arms, and salutes.
const WIN = [
    clip({
      keys: [
        {
          s: 0.1,
          turn: 14,
          P: [0, 0, -0.26],
          bal: 1,
          lean: 0.3,
          look: 0,
          hips: [10, 26, 0],
          chest: [28, 52, 0],
          head: [-6, 10, 0],
          ra: [50, 2, 80, 0],
          la: [-30, 26, 90, 0],
          r: [-0.02, 0.17],
          l: [0.04, 0.17],
        },
        {
          s: 0.22,
          turn: 96,
          P: [0, 0, 0.06],
          hips: [2, 12, 0],
          chest: [4, 26, 0],
          head: [-4, 26, 0],
          ra: [64, 22, 120, 0],
          la: [58, 24, 116, 0],
          r: [-0.04, 0.14, 0.13],
          l: [0.02, 0.14, 0.11],
          rPitch: 16,
          lPitch: 10,
        },
        {
          s: 0.36,
          turn: 180,
          P: [-0.02, 0, -0.27],
          hips: [12, 0, 0],
          chest: [27, 4, 0],
          head: [-14, 4, 0],
          ra: [-24, 26, 112, 0],
          la: [-18, 28, 110, 0],
          r: [-0.06, 0.22],
          l: [0.08, 0.2],
          rToe: 16,
          lToe: 12,
          rPitch: 0,
          lPitch: 0,
        },
        {
          s: 0.47,
          turn: 180,
          P: [-0.02, 0, -0.24],
          chest: [23, 6, 0],
          ra: [-30, 26, 116, 0],
          la: [-26, 28, 114, 0],
        },
        {
          s: 0.6,
          P: [0.02, 0.05, -0.02],
          hips: [-4, 14, 4],
          chest: [-12, 24, -8],
          head: [-10, -14, 4],
          ra: [174, 10, 6, 0],
          la: [-34, 30, 104, 0],
          rs: [0.02, 0.03],
          rLoad: 0.3,
          lLoad: 0.7,
          rPitch: 14,
        },
        {
          s: 0.75,
          P: [0, 0.03, -0.1],
          hips: [2, 8, 2],
          chest: [6, 14, -2],
          head: [-8, -8, 2],
          ra: [132, 18, 76, 0],
        },
        {
          s: 0.89,
          P: [0.02, 0.05, -0.02],
          hips: [-4, 14, 4],
          chest: [-13, 24, -8],
          head: [-10, -14, 4],
          ra: [176, 8, 4, 0],
        },
        { s: 1.15, ra: [172, 10, 14, 0], chest: [-10, 22, -7] },
        {
          s: 1.6,
          P: [-0.01, 0.07, -0.03],
          hips: [0, 12, 7],
          chest: [-4, 8, -3],
          head: [-4, -8, -6],
          ra: [-14, 48, 92, 0],
          la: [-16, 46, 94, 0],
          r: [0.04, 0.2],
          l: [-0.02, 0.14],
          rToe: 26,
          rPitch: 0,
          rLoad: 0.25,
          lLoad: 0.75,
        },
      ],
    }),
    clip({
      keys: [
        {
          s: 0.14,
          turn: 24,
          slip: 1,
          P: [0, 0, -0.2],
          bal: 1,
          lean: 0.3,
          look: 0,
          hips: [8, 18, 0],
          chest: [22, 34, 0],
          head: [0, 10, 0],
          ra: [44, 14, 60, 0],
          la: [6, 46, 50, 0],
          r: [0.02, 0.24],
          l: [-0.02, 0.24],
        },
        {
          s: 0.42,
          turn: 150,
          P: [0, 0, -0.17],
          hips: [8, 8, 0],
          chest: [20, 16, 0],
          head: [0, 14, 0],
          ra: [36, 44, 76, 0],
          la: [36, 48, 76, 0],
          r: [0.02, 0.26],
          l: [-0.02, 0.26],
        },
        {
          s: 0.58,
          turn: 180,
          P: [0, 0, -0.15],
          hips: [8, 0, 0],
          chest: [16, 0, 0],
          ra: [50, 48, 96, 0],
          la: [50, 48, 96, 0],
        },
        {
          s: 0.68,
          turn: 180,
          P: [0, 0, -0.2],
          chest: [27, 0, 0],
          head: [-8, 0, 0],
          ra: [62, 10, 98, -46],
          la: [62, 10, 98, -46],
          rs: [0.05, 0.02],
          ls: [0.05, 0.02],
        },
        {
          s: 0.8,
          P: [0, 0, -0.17],
          chest: [22, 0, 0],
          ra: [56, 18, 100, -40],
          la: [56, 18, 100, -40],
        },
        {
          s: 1.08,
          P: [0.02, 0, -0.03],
          hips: [-4, 0, 0],
          chest: [-16, 0, 0],
          head: [-14, 0, 0],
          ra: [4, 84, 104, 72],
          la: [4, 84, 104, 72],
          rs: [-0.02, 0.03],
          ls: [-0.02, 0.03],
          r: [0.02, 0.28],
          l: [-0.02, 0.28],
        },
        {
          s: 1.24,
          chest: [-9, 0, 0],
          ra: [8, 78, 116, 66],
          la: [8, 78, 116, 66],
        },
        {
          s: 1.5,
          chest: [-13, 0, 0],
          ra: [4, 86, 108, 72],
          la: [4, 86, 108, 72],
        },
        {
          s: 2.1,
          P: [0, 0, -0.05],
          hips: [2, 0, 0],
          chest: [6, 0, 0],
          head: [-4, 0, 0],
          ra: [4, 26, 34, 0],
          la: [2, 26, 32, 0],
        },
      ],
    }),
    clip({
      keys: [
        {
          s: 0.12,
          turn: -16,
          P: [0, 0, -0.24],
          bal: 1,
          lean: 0.3,
          look: 0,
          hips: [8, -14, 0],
          chest: [20, -30, 0],
          head: [0, 16, 0],
          ra: [-24, 40, 60, 0],
          la: [56, 4, 84, 0],
          r: [-0.06, 0.16],
          l: [0.06, 0.12],
          rLoad: 0.4,
          lLoad: 0.6,
        },
        {
          s: 0.28,
          turn: 130,
          P: [0, 0, -0.06],
          hips: [2, 10, 0],
          chest: [4, 22, 0],
          head: [0, 26, 0],
          ra: [56, 6, 112, 0],
          la: [58, 6, 110, 0],
          r: [0.04, 0.05, 0.22],
          l: [0, 0.02],
          rPitch: 26,
          rKnee: 24,
          rLoad: 0,
          lLoad: 1,
        },
        {
          s: 0.46,
          turn: 380,
          P: [0, 0, 0],
          hips: [0, 6, 0],
          chest: [0, 10, 0],
          head: [-4, 20, 0],
          ra: [120, 6, 80, 0],
          la: [76, 4, 116, 0],
        },
        {
          s: 0.64,
          turn: 532,
          P: [0, 0, -0.02],
          hips: [-2, -4, 0],
          chest: [-6, 4, 0],
          head: [-6, 6, 0],
          // The arm further from whoever looks on: it is not before her face.
          ra: [174, 8, 14, 0],
          la: [10, 58, 40, 0],
          r: [-0.14, 0.18, 0.05],
          rPitch: 40,
          rKnee: 10,
        },
        {
          s: 0.78,
          turn: 540,
          P: [0, 0.02, -0.04],
          hips: [-2, -8, 3],
          chest: [-12, 10, -5],
          head: [-10, 4, 4],
          ra: [178, 6, 6, 0],
          la: [-10, 72, 14, 0],
          ls: [0, 0.03],
          r: [-0.3, 0.14],
          l: [0.06, 0.08],
          rToe: 34,
          rPitch: 42,
          rKnee: 0,
          rLoad: 0.15,
          lLoad: 0.85,
        },
        {
          s: 1.2,
          P: [0, 0.02, -0.05],
          chest: [-9, 9, -5],
          ra: [172, 10, 10, 0],
          la: [-6, 66, 18, 0],
        },
        {
          s: 1.75,
          P: [0, 0.03, -0.05],
          hips: [0, -12, -5],
          chest: [-2, -10, 3],
          head: [-4, 6, 4],
          ra: [4, 26, 22, 0],
          la: [-18, 44, 96, 0],
          ls: [0, 0],
        },
      ],
    }),
    clip({
      keys: [
        {
          s: 0.18,
          turn: 40,
          slip: 0.5,
          P: [0, 0.03, -0.15],
          bal: 1,
          lean: 0.4,
          look: 0,
          hips: [2, 20, -4],
          chest: [6, 38, -10],
          head: [-4, 16, -8],
          ra: [34, 62, 24, 0],
          la: [-16, 84, 16, 0],
          r: [-0.08, 0.22],
          l: [0.1, 0.18],
        },
        {
          s: 0.44,
          turn: 156,
          P: [0, 0.02, -0.12],
          hips: [-4, 14, 2],
          chest: [-10, 20, 4],
          head: [-6, 20, 4],
          ra: [26, 86, 18, 0],
          la: [18, 88, 14, 0],
          r: [0.06, 0.2],
          l: [-0.04, 0.2],
        },
        {
          s: 0.62,
          turn: 180,
          P: [-0.01, 0.05, -0.08],
          hips: [-8, 8, 8],
          chest: [-16, 6, -4],
          head: [-2, 4, -10],
          ra: [26, 70, 40, 0],
          la: [26, 70, 40, 0],
          rLoad: 0.3,
          lLoad: 0.7,
        },
        {
          s: 0.84,
          turn: 180,
          P: [-0.01, 0.06, -0.08],
          chest: [-6, 14, -4],
          head: [8, -6, -8],
          ra: [104, 30, 140, 0],
          la: [-14, 40, 92, 0],
        },
        {
          s: 0.98,
          chest: [-5, 14, -4],
          head: [9, -6, -8],
          ra: [106, 32, 142, 0],
        },
        {
          s: 1.1,
          chest: [-13, 2, -6],
          head: [-8, 4, -12],
          ra: [96, 48, 46, 0],
          rw: [-14, 0, 0],
        },
        { s: 1.35, ra: [88, 46, 58, 0], chest: [-11, 4, -6], rw: [0, 0, 0] },
        {
          s: 1.9,
          P: [-0.02, 0.08, -0.06],
          hips: [-4, 10, 9],
          chest: [-4, 4, -5],
          head: [-2, 2, -8],
          ra: [8, 30, 20, 0],
          la: [-16, 44, 94, 0],
          r: [0.12, 0.02],
          l: [-0.04, 0.13],
          rToe: -8,
          rPitch: 34,
          rLoad: 0.12,
          lLoad: 0.88,
        },
      ],
    }),
  ],
  // How much quicker it goes than it is written. The pose stands half a second
  // to .75 after the last blow has been swung through.
  PACE = [1.25, 1.5, 1.2, 1.35],
  // And how long, from where in the clip, he stands in it: until whoever has won
  // has seen it from the front.
  STAYS = [
    [1.02, 0.6],
    [1.3, 0.5],
    [1, 0.6],
    [0.92, 0.45],
  ],
  // Beaten, and still on his skates: he straightens up, lets it run out, and
  // then he hangs over his knees with both hands on them, the head down.
  spent = (stands, low, bend, more = {}) =>
    clip({
      keys: [
        {
          s: 0,
          P: [0, 0, -0.07],
          bal: 1,
          lean: 0.3,
          look: 0,
          hips: [6, 0, 0],
          chest: [10, 6, 0],
          head: [-4, 0, 0],
          rhw: 0,
          lhw: 0,
          ra: [2, 20, 24, 0],
          la: [-4, 20, 22, 0],
          r: [0.05, stands],
          l: [-0.05, stands],
          rToe: 8,
          lToe: 8,
        },
        {
          s: 0.34,
          P: [-0.04, 0, -0.1],
          hips: [16, 0, 0],
          chest: [30, 2, 0],
          head: [22, 0, 0],
          rhw: 0.1,
          lhw: 0.1,
          rh: [0.3, stands + 0.02, 0.8],
          lh: [0.28, stands + 0.02, 0.78],
          ra: [38, 10, 24, 0],
          la: [32, 10, 24, 0],
        },
        {
          s: 0.66,
          P: [-0.1, 0, low - 0.05],
          hips: [36, 0, 0],
          chest: [bend + 8, 0, 0],
          head: [44, 0, 0],
          rhw: 1,
          lhw: 1,
          rh: [0.25, stands, 0.54],
          lh: [0.2, stands, 0.55],
          rs: [0, 0.04],
          ls: [0, 0.04],
        },
        {
          s: 0.95,
          P: [-0.1, 0.01, low],
          hips: [32, 0, 0],
          chest: [bend, 0, 0],
          head: [32, 0, 0],
          rs: [0, 0.03],
          ls: [0, 0.03],
          ...more,
        },
      ],
    }),
  // Kiri is spent to the last, Bo leans on both thighs and stands wide, Juno
  // keeps her back long, and Vale has one hand to spare to hang down.
  LOST = [
    spent(0.17, -0.27, 64),
    spent(0.25, -0.24, 54, { head: [36, 0, 0] }),
    spent(0.16, -0.17, 66, { head: [20, 8, 0] }),
    spent(0.18, -0.2, 58, {
      side: 0.05,
      hips: [32, 6, 8],
      chest: [58, 14, 10],
      head: [38, -10, 8],
      rhw: 0,
      ra: [58, 4, 8, 0],
      r: [0.08, 0.2],
      rLoad: 0.25,
      lLoad: 0.75,
    }),
  ],
  PANTS = [4.6, 3.1, 3.6, 3.9], // how fast they breathe, radians a second
  // On one knee, a hand on the other, out of breath.
  BEATEN = pose({
    P: [-0.02, 0, -0.5],
    hips: [10, 0, 0],
    chest: [42, 6, 0],
    head: [24, 0, 0],
    look: 0,
    r: [0.3, 0.14],
    l: [-0.36, 0.12, 0.06],
    rLoad: 0.8,
    lLoad: 0.2,
    lPitch: 56,
    ra: [54, 6, 62, 0],
    la: [30, 14, 18, 0],
  });

// ------------------------------------------------------------- which, when
// What a hit does to the springs of the body, in radians a second for a
// middling one: this is its crack, the clips are what comes of it.
export const JOLT = { chest: 3.2, twist: 2.4, head: 5, hips: 0.5 };

// What each blow is like for whoever takes it: the way it turns his face (1 to
// his left: it was the left hand), and where it lands, 2 the head, 1 the trunk,
// 0 the legs. Those that are not here come straight at the trunk.
const BLOWS = {
    light1: [1, 2],
    light2: [-1, 2],
    light3Kiri: [-1, 1],
    light3Bo: [0, 1],
    light3Juno: [-1, 0],
    light3Vale: [-1, 2],
    side: [-1, 2],
    heavy: [-1, 1],
    upper: [-1, 2],
    counter: [-1, 2],
    knuckle: [-1, 2],
    knuckleHeavy: [-1, 2],
    knuckleBack: [1, 2],
    airLight: [-1, 1],
    finisher: [-1, 1],
    crescent: [-1, 0],
    sweep: [-1, 0],
    twist: [-1, 2],
    spin: [-1, 0],
    bat: [-1, 2],
    batHeavy: [-1, 2],
    stick: [-1, 1],
    stickHeavy: [-1, 1],
  },
  STRAIGHT = [0, 1],
  LEFT = new Set(["light1", "finisherOn"]), // its own blows of the left side
  SIDES = 1.75, // radians off its front from which it is thrown seat first
  LIES_AT = 1.42, // radians it has gone over when it lies flat, nearly
  FASTEST = 10, // radians a second it goes over at most
  TECH = 0.05, // where in the roll it begins when it rolls away in time
  HOLLOW = 0.16; // metres a body that folds round a blow goes back at once

// Every blow that it blocks is a change, also right after another one.
const BLOCKS = ["block", "blocks"];
// Thrown against a wall, which the game says by the length of the stun: another
// blow after that has its own.
const stuck = (a) => a.stunMax === COMBAT.splatStun && (a.splat > 0 || !a.hp);
// Awake again, but still on its way to the floor, unless it does something.
const falling = (a, m) =>
  a.tumble && m.mode === "air" && !a.move && !(a.dashT > 0) && !(a.dodgeT > 0);
// The match is won. First of all, though, the last blow is swung through.
const won = (a, m) =>
  a.victory &&
  m.mode === "ground" &&
  m.blow &&
  m.blow.won > (a.move ? 0.13 : 0.06);
// Or it is over, and somebody else has won it: he stops fighting, and it is out
// of him all at once.
const lost = (a, m) =>
  m.blow &&
  m.blow.over > (a.move ? 0.4 : 0.2) &&
  m.mode === "ground" &&
  !a.victory;
// What is being suffered, by name; "" for nothing. A change of it is a change
// of motion.
export const kind = (a, m) =>
  !a.hp
    ? a.ko > 0
      ? a.mode === "ground" || stuck(a)
        ? "floor"
        : "thrown"
      : "beaten"
    : a.down > 0
      ? m.mode !== "air"
        ? "floor"
        : // Down already, and only drawn a moment later.
          a.mode === "air" || m.fall.on
          ? "thrown"
          : ""
      : a.stun > 0 || falling(a, m)
        ? // For the runtime a wall is a floor: there the body goes by where it
          // is, and not by its weight any more.
          a.stun > 0 && stuck(a)
          ? "floor"
          : m.mode === "air"
            ? "thrown"
            : "hurt"
        : won(a, m)
          ? "win"
          : lost(a, m)
            ? "lost"
            : a.flip > 0 && a.mode === "ground" && m.blow && m.blow.lay
              ? "tech"
              : a.guard && m.shoveT < 0.45 && m.blow && !a.move
                ? BLOCKS[m.blow.odd ^ (m.shoveT || m.blow.seen ? 0 : 1)]
                : "";

// What a skater remembers of the blow that hit it, made once for each.
const memory = () => ({
  way: 1, // which way the face goes, 1 to the left
  at: 2, // where it landed, see BLOWS
  pop: false, // straight on, so that the head only pops back
  n: 0, // how many there were in a row
  fast: false, // it was sent off, and stays on its skates
  lost: 0, // how much of its own speed ahead it lost at once, 0 to 1
  lunge: 0, // how far its own blow had taken it ahead of its place
  own: 0, // the side its own last blow came from: 0 right, 1 left
  flew: 0, // hits since it left the ground
  wall: false, // it was thrown against a wall, and is not up again yet
  wallT: 0, // seconds since
  wx: 0, // where it was then
  wz: 0,
  yaw: 0, // and the way out from the wall
  hips: 0, // how high up its hips were
  out: 0, // how far the game has taken it from there since
  front: false, // it hit it with its front
  peels: false, // it is too high up to slide down to the floor
  lay: false, // it is on the floor, or just coming up from there
  psi: 0, // how far round from its front the way is that it goes over
  end: 0, // how far round its long axis it has turned when it lands
  turn: 0, // and how far round it lies
  air: THROWN,
  floor: SLAM,
  heading: 0, // the way it was drawn last
  face: false, // it will come down on its front
  side: 0, // which of the two mirrored clips
  beat: 9, // seconds since it has beaten a blow aside
  perfect: false, // and that was in the last moment
  counter: 0, // how long it might have answered it, a frame ago
  hp: 0, // what was left of it a picture ago
  force: 0, // how hard the last blow was that it caught with its guard, 0 to 1
  odd: 0, // the number of those, odd or even
  seen: false, // and the last one is counted
  rolls: 0, // how much its guard is that of somebody who skates, 0 to 1
  dealt: 0, // what came through its guard, as the event of it says
  hits: 0, // its own hits so far
  met: 9, // seconds since one of them met a guard
  mv: null, // and which blow that was
  went: 0, // how far it was in the last picture
  clip: null, // its own last blow, and when in it that lands
  when: 0,
  foe: null, // whose blow its forearm has just met: see `meet`
  limb: 9, // with what he struck, as in Animator.kick
  long: 0, // and how long the weapon is, from his fist
  spot: new T.Vector3(), // where that was, once it is known
  known: false,
  want: new T.Vector3(), // where its own fist has to be for that, in its frame
  gets: 0, // and how much of the way there it goes
  won: 0, // seconds since the match was won
  ends: 0, // the match is over: 1 it is his, 2 somebody else's
  over: 0, // seconds since it was lost
  kind: "", // what is being suffered, the same for all of this picture
});
// A blow has landed: what kind of thing is it going to be?
function taken(m, b) {
  const a = m.a,
    f = m.fall,
    by = a.lastHit && a.lastHit.move,
    [way, at] = (by && BLOWS[by.id]) || STRAIGHT,
    side = a.hurtSide || 0,
    { x, y, z } = m.v,
    flat = hypot(x, z),
    flies = m.mode === "air" || !a.hp;
  b.n = a.string || 1;
  // One that comes straight goes by turns.
  b.way = way || (b.n & 1 ? 1 : -1);
  b.at = at;
  b.pop = at < 2 || by.id === "light1";
  // Either it folds round the blow or its head goes back, never half of both.
  b.fast = flat > (at === 1 ? 4 : 10.5);
  // The body still has the speed that the game has just taken from it.
  b.lost = clamp(
    ((m.go.x - x) * sin(m.face) + (m.go.z - z) * cos(m.face) - 5) / 11,
    0,
    1,
  );
  b.lunge = m.com ? clamp(m.com.z / m.middle - 0.12, 0, 0.8) : 0;
  if (!flies) return;
  let swept = false;
  b.flew = f.on ? b.flew + 1 : 0;
  if (b.flew) {
    // Up there it goes on about the same axis, or back.
    const c = cos(side - b.psi);
    if (abs(c) > 0.4) f.front = sign(c);
  } else {
    // Seat first if it came from in front, else belly first; and the body comes
    // round until that is the way it goes.
    f.front = abs(side) > SIDES ? -1 : 1;
    b.psi = wrap(f.front < 0 ? side - PI : side);
    swept = at === 0 && (f.front < 0 || abs(b.psi) < 0.8);
    if (swept) {
      // The feet go the way of the blow, which is the other one for somebody who
      // is hit from behind, and the body goes over sideways.
      if (f.front > 0) b.way = -b.way;
      b.psi -= (f.front * b.way * PI) / 2;
    }
  }
  b.air =
    y < -6
      ? SPIKED
      : b.flew
        ? FOLDED
        : swept
          ? SWEPT
          : f.front > 0
            ? abs(b.psi) > 0.8
              ? SPUN
              : BOWED
            : y > flat
              ? LAUNCHED
              : at === 2 || (!a.hp && way)
                ? WHIPPED
                : THROWN;
  b.side = (b.air === SPUN ? b.psi : b.way) < 0 ? 0 : 1;
  // What folds round a fist does so about the place that was hit: the seat goes
  // back for it, the chest does not come forward. And one that is struck in the
  // back is driven ahead at the hips.
  if (b.air !== THROWN && b.air !== BOWED) return;
  m.heart.x += sin(m.face + side) * HOLLOW;
  m.heart.z += cos(m.face + side) * HOLLOW;
  m.off.x += sin(side) * HOLLOW;
  m.off.z += cos(side) * HOLLOW;
}
// Turned over by `p` radians it is belly down.
const onFront = (p) => {
  const q = p / (2 * PI) - floor(p / (2 * PI));
  return q < 0.5 && q > 0.02;
};
// A body that was knocked into the air turns at a steady rate about its own
// weight, so that it comes down on its back, or on its front if it was struck
// from behind. `m.fall` keeps count: `p` is how far it has gone over (+
// forward), `v` how fast, `front` the way it goes over, `t` and `q` the same for
// its long axis, `r` and `w` for a roll to the side.
// It runs in every frame, so this is also where things are remembered.
export function tumble(m, dt, struck) {
  const a = m.a,
    f = m.fall,
    b = (m.blow ??= memory()),
    out = !a.hp && a.ko > 0,
    what = (b.kind = kind(a, m));
  b.heading = m.face;
  if (b.wall) hang(m, b, what, dt);
  else if (struck) taken(m, b);
  if (a.move) b.own = LEFT.has(a.move.id) ? 1 : 0;
  // What it does with a blow that did not get through.
  b.beat += dt;
  if ((a.counter || 0) > b.counter + 1e-4 && a.parry > 0) {
    b.beat = 0;
    b.perfect = a.parryAge <= COMBAT.perfect + 0.017;
  }
  b.counter = a.counter || 0;
  if (m.shoveT) b.seen = false;
  else if (!b.seen) {
    // Whose it was the game does not say, but what came through: 1 of a light
    // one, 3 or more of a heavy one.
    b.force = clamp((max(b.dealt, b.hp - a.hp) - 1) / 2, 0, 1);
    b.dealt = 0;
    b.odd ^= 1;
    b.seen = true;
  }
  // The push itself does not make it skate.
  if (m.shoveT > 0.3)
    b.rolls += (smooth((m.speed - 1.5) / 3.5) - b.rolls) * (1 - exp(-16 * dt));
  b.hp = a.hp;
  b.won = a.victory ? b.won + dt : 0;
  b.over = b.ends > 1 ? b.over + dt : 0;
  // And its own blow against somebody else's guard.
  b.met = b.met < 0 ? 0 : b.met + dt;
  if (a.hits !== b.hits) {
    b.hits = a.hits;
    if (a.move && a.tgt && a.tgt.guard && !a.tgt.stun && b.met > 0.15)
      b.met = 0;
  }
  // The next blow is another one, though it may be of the same kind.
  if (!a.move || a.mt < b.went - 0.05) b.mv = null;
  b.went = a.move ? a.mt : 0;
  if (!b.met) b.mv = a.move;
  if (what !== "tech") b.lay = what === "floor" && !out;
  if (what !== "thrown") {
    // Down on the floor, or on its skates again: the clips take over.
    f.p = f.v = f.r = f.w = f.t = f.q = 0;
    f.on = false;
    return;
  }
  const time = max(0.08, out ? min(m.reach, 1.4) : m.reach);
  // At an edge or over a rail the ground comes and goes from one picture to the
  // next. It gets ready for the nearer one, and does not forget that so soon.
  f.near =
    struck || !f.on
      ? m.reach
      : f.near + clamp(m.reach - f.near, -8 * dt, 0.5 * dt);
  if (struck || !f.on) {
    // The game lets those who were not hit so hard land on their skates.
    const falls = out || a.tumble || a.down > 0,
      gone = f.p * f.front,
      sent = b.air === THROWN || b.air === BOWED || b.air === SPUN,
      spins = b.air === WHIPPED ? floor(time * 2.7 + 0.2) : 0,
      pace =
        (spins ? 2 : sent || b.air === WHIPPED ? 5.2 : out ? 5 : 3.9) *
        TURNS_OVER[a.body < 4 ? a.body : 3];
    f.on = true;
    f.to = 0;
    if (b.air === SPIKED && f.p) {
      // Beaten flat, the shortest way round.
      const k = floor((gone - LIES_AT) / PI + 0.5);
      f.to = max(0, k) * PI * f.front + LIES_AT * f.front;
      f.v = clamp((f.to - f.p) / time, -FASTEST, FASTEST);
    } else if (falls || gone > 0.6) {
      // Which way up it comes down: whatever suits a good, steady turn.
      let best = 1e9;
      for (let k = 0; k < 6; k++) {
        const go = (falls ? LIES_AT : 0) + (falls ? k : 2 * k) * PI - gone;
        if (go < 0.2) continue;
        const off = abs(go / time - pace) + (k & 1 && falls ? 0.9 : 0);
        if (off < best) ((best = off), (f.to = f.p + go * f.front));
      }
      f.v = clamp((f.to - f.p) / time, -FASTEST, FASTEST);
    } else f.v = f.front * 1.5;
    f.w = b.way * (out ? 0.7 : 0.35);
    // One that was struck high goes round its long axis like a screw, but it is
    // on its back or on its front when it comes down: so it turns by halves.
    const half = floor((f.t - b.psi) / PI + 0.5) + spins * b.way;
    b.end = b.psi + half * PI + b.way * 0.22;
    f.q = (b.end - f.t) / max(0.12, time * (spins ? 1 : 0.8));
    b.face = onFront(f.to) !== ((half & 1) === 1);
  }
  // The ground may turn out nearer or further than it looked.
  if (time > 0.1) {
    const k = 1 - exp(-5 * dt);
    f.v += (clamp((f.to - f.p) / time, -FASTEST, FASTEST) - f.v) * k;
    f.q += (clamp((b.end - f.t) / time, -FASTEST, FASTEST) - f.q) * k;
  }
  f.p += f.v * dt;
  f.r += f.w * dt;
  f.t += f.q * dt;
}
// Metres that the hand of a parry goes past lower than usual in a brake: that of
// Kiri and that of Juno, who hold it far out, was over the brow there.
const CHEEK = [0.2, 0.1, 0.2, 0.1];
// Guarding, parrying, catching, dodging: before a blow is laid on.
export function defend(o, m) {
  const a = m.a,
    b = m.blow,
    id = a.body < 4 ? a.body : 3;
  if (a.move || a.stun > 0 || a.down > 0 || !a.hp) return;
  if (a.guard) guard(o, m, id);
  const t = b ? b.beat - m.back : 9;
  if (a.parry > 0 && t > 1) {
    const high = o[C.high],
      w = b ? b.rolls : 1;
    play(PARRY[id], m.past(COMBAT.parry, a.parry), o);
    // In a brake the body is on its way down. The sweep does not hold it up, and
    // goes past the cheek that is down there, not over the head.
    o[C.high] -= max(0, o[C.high] - high) * w;
    const down = max(0, sunk(o, m, id));
    o[C.rhy] -= down + 0.1 * w;
    o[C.lhy] -= down + CHEEK[id] * w;
    lay(
      o,
      RISES[id],
      w * smooth((m.past(COMBAT.parry, a.parry) - 0.04) / 0.07),
    );
  }
  if (t < 0.85 && a.counter > 0) {
    place(o, FISTS);
    play(
      (b.perfect ? PERFECT : BEAT)[id],
      t,
      o,
      (0.62 + 0.38 * smooth(t / 0.03)) * (1 - smooth((t - 0.5) / 0.35)),
    );
  }
  if (a.catchT > 0) lay(o, CATCH, min(1, (a.catchT + m.back) * 6));
  if (a.dodgeT > 0) dodge(o, m, id);
}
// Something on a spring that is let go: from 1 back to 0, and a little too far.
const spring = (w, z) => {
    const d = w * sqrt(1 - z * z),
      k = (z * w) / d;
    return (t) => exp(-z * w * t) * (cos(d * t) + k * sin(d * t));
  },
  // The forearms are the first to be back, then the chest, then hips and skates.
  ARMS = spring(19, 0.62),
  TRUNK = spring(13, 0.5),
  SEAT = spring(10, 0.68);
// Half of a place is not a place: a hand that had none goes to this one as much
// as it is told to, and not to one that is half as high.
function place(o, { ch, x }) {
  for (let i = 0; i < ch.length; i++)
    for (const h of HANDED)
      if (ch[i] > h && ch[i] < h + 4 && !(o[h] > 0)) o[ch[i]] = x[i];
}
const HANDED = [C.rhw, C.lhw],
  // How high a head is, more or less, over such hips and such a chest.
  brow = (high, cx, cz) => high * STAND + 0.66 * cos(cx) * cos(cz),
  STANDS = GUARD.map(({ ch, x }) =>
    brow(...[C.high, C.cx, C.cz].map((c) => x[ch.indexOf(c)])),
  ),
  // How much lower it is than when he stands there and guards himself: his knees
  // give, and all of him leans back against the brake.
  sunk = (o, m, id) =>
    STANDS[id] - brow(o[C.high], o[C.cx], o[C.cz]) / hypot(1, m.s[2], m.s[4]);
function guard(o, m, id) {
  const b = m.blow,
    w = b ? b.rolls : 1,
    now = m.time - m.back,
    breath = sin(now * 2.2);
  if (w < 1) {
    place(o, GUARD[id]);
    lay(o, GUARD[id], 1 - w);
    // These fists have places in the world, beside the head of somebody who
    // stands there. As long as he is still down in his brake they are as well.
    const down = sunk(o, m, id);
    if (down > 0) {
      o[C.rhy] -= down;
      o[C.lhy] -= down;
    }
  }
  if (w > 0) {
    lay(o, COVER[id], w);
    add(o, RUNS_ON, w * smooth((-m.thrust - 14) / 30));
  }
  // Never quite still: breath, and the weight from skate to skate.
  o[C.rhy] += breath * 0.01;
  o[C.lhy] += sin(now * 2.2 - 0.3) * 0.01;
  o[C.cx] += breath * 0.03;
  o[C.high] += sin(now * 4.4) * 0.008;
  o[C.side] += sin(now * 1.5) * 0.024;
  o[C.cz] -= sin(now * 1.5 - 0.4) * 0.04;
  if (!b || m.shoveT > 0.7) return;
  // It took a blow: the fists are driven to the face, the shoulders go back and
  // up, the hips give, a skate slides back. `z`: how much of it came from ahead,
  // `x`: how much of it goes to its left.
  const big = (1 + 0.8 * b.force) * GIVES[id],
    t = max(0, m.shoveT - m.back) / (1 + 0.45 * b.force),
    z = -m.shoveZ * big,
    x = m.shoveX * big,
    arms = ARMS(t),
    trunk = TRUNK(t),
    seat = SEAT(t),
    stands = 1 - w;
  o[C.rhz] -= (0.05 * arms + 0.28 * trunk) * z;
  o[C.lhz] -= (0.1 * arms + 0.28 * trunk) * z;
  o[C.rhy] += 0.05 * arms;
  o[C.lhy] += 0.04 * arms;
  o[C.rel] += 0.24 * arms;
  o[C.lel] += 0.24 * arms;
  o[C.rsy] += 0.03 * arms;
  o[C.lsy] += 0.03 * arms;
  o[C.cx] -= 0.42 * trunk * z;
  o[C.cy] += 0.16 * trunk * z;
  o[C.nx] += 0.3 * trunk;
  o[C.hx] -= 0.2 * seat * z;
  o[C.fwd] -= 0.17 * seat * z * stands;
  o[C.high] -= 0.09 * seat * abs(big);
  o[C.rFwd] -= 0.24 * seat * z * stands;
  o[C.lFwd] -= 0.06 * seat * z * stands;
  // From the side the body rolls away from it.
  o[C.cz] -= 0.42 * trunk * x;
  o[C.hz] -= 0.14 * seat * x;
  o[C.nz] += 0.2 * trunk * x;
  o[C.side] += 0.15 * seat * x;
  o[C.lOut] += 0.12 * seat * max(0, x) * stands;
  o[C.rOut] += 0.12 * seat * max(0, -x) * stands;
}
// Bo hardly gives.
const GIVES = [1, 0.7, 1.05, 1.1];
// ------------------------------------------------------------- a clash
// A guard catches a blow, or a forearm beats it aside. Nobody is hit, so the
// rules say it by an event alone, and game.js passes that on: `by` is the
// Animator of whoever defends himself, `of` that of the one who struck, `dealt`
// what came through the guard all the same, below 0 for a blow beaten aside.
export function clash(by, of, dealt = -1) {
  const m = by.motion,
    b = (m.blow ??= memory()),
    f = (of.motion.blow ??= memory()),
    k = of.kick,
    // Online the news may come after the thing itself.
    way = k.ways[of.clip ? 0 : 1];
  b.limb = way.limb;
  b.long = k.long;
  b.known = false;
  if (dealt < 0) return void (b.foe = of);
  const c = cos(by.a.yaw),
    n = sin(by.a.yaw),
    x = by.a.x - of.a.x,
    z = by.a.z - of.a.z,
    d = hypot(x, z) || 1;
  if (m.shoveT > 0.08) m.shoveT = -1; // which begins in the next picture
  m.shoveX = (x * c - z * n) / d;
  m.shoveZ = (x * n + z * c) / d;
  b.dealt = dealt;
  // What flies was let go of long ago.
  const { move, mt } = of.a;
  if (f.met > 0.15 && move && move.dmg && mt > move.w - 0.02 && d < 7)
    f.met = -1;
}
// Where the fist, skate, shoulder or weapon of `of` is that `by` has met, in the
// world, as they were drawn last. Of a weapon it is the place nearest to his
// guard, but none between the hands that hold it.
const HILT = 0.25,
  ON = new T.Vector3(0, 0, 1),
  AIM = new T.Vector3(),
  SHAFT = new T.Vector3(),
  INV = new T.Quaternion();
export function tipOf(of, by, to) {
  const { body, motion } = of,
    m = by.motion,
    { limb, long } = m.blow;
  if (limb > 3) to.copy(body.chest).add(body.p).addScaledVector(ON, 0.2);
  else if (limb > 1) to.copy(body.legs[limb - 2].c);
  else {
    const l = body.arms[limb];
    to.copy(l.w).sub(l.e).setLength(body.fist).add(l.w);
  }
  to.applyQuaternion(motion.root).add(motion.at);
  if (!long || limb) return to;
  body.shaft(of.drawn, SHAFT).applyQuaternion(motion.root);
  AIM.set(0.05, 1.35, 0.4).applyQuaternion(m.root).add(m.at).sub(to);
  return to.addScaledVector(
    SHAFT,
    clamp(AIM.dot(SHAFT), min(HILT, long), long),
  );
}
// Whether somebody's forearm is on its way through a blow just now: he is drawn
// after the one who struck it.
export const meeting = ({ motion }) => !!(motion.blow && motion.blow.foe);
// The forearm that beats a blow aside meets it, wherever that was drawn in this
// picture: the middle of it is on the fist or the shaft, and from there it goes
// on as the clip has it. `o`: the pose with all that swings.
const MEETS = 0.02, // seconds it stays there
  PASSES = 0.07; // and takes to be back on its way
export function meet(o, by) {
  const m = by.motion,
    b = m.blow;
  if (!b) return;
  b.gets = 0;
  if (!b.foe) return;
  const k = 1 - smooth((b.beat - MEETS) / PASSES),
    { size, arms } = by.body;
  if (!k) return void (b.foe = null);
  if (!b.known) {
    tipOf(b.foe, by, b.spot);
    b.known = true;
  }
  const to = b.want
    .copy(b.spot)
    .sub(m.at)
    .applyQuaternion(INV.copy(m.root).conjugate());
  // The forearm stands up, or hangs down when it is a leg that comes.
  const y = to.y / size,
    up = 2 * smooth((y - 0.7) / 0.4) - 1,
    low = smooth((1.12 - y) / 0.36);
  to.x += 0.05 * size;
  to.y += 0.17 * up * size;
  to.z += 0.03 * size;
  // Nobody reaches further than his arm.
  b.gets =
    k *
    (1 -
      smooth(
        (AIM.copy(arms[1].s).sub(to).length() / size - 0.26 * low - 0.64) / 0.3,
      ));
  // Down to one that comes low.
  o[C.cx] += 0.42 * low * k;
  o[C.high] -= 0.13 * low * k;
  // The place itself is known when the body stands: see `reaches`.
  o[C.lhw] += (1 - o[C.lhw]) * b.gets;
}
// And there, `to` is where the pose sends the fist of that arm. Says whether it
// has to be there at once.
export function reaches(to, { blow }) {
  if (!blow || !blow.gets) return false;
  to.lerp(blow.want, blow.gets);
  return blow.beat <= MEETS;
}
// Out of the pose it struck in, and into what came of that: hand and arm go
// first, then shoulder and chest, then head and hips, the skates last. When each
// part starts, and how long it takes, in seconds.
const ORDER = PARTS.map((p) =>
    /arm|fore|wrist|hand|tool/.test(p)
      ? [0, 0.045]
      : p === "chest" || p === "head"
        ? [0.015, 0.075]
        : [0.035, 0.12],
  ),
  STRUCK = new Float32Array(SIZE),
  UNDER = new Float32Array(SIZE),
  // How much of STRUCK is left in each part.
  LEFT_OF = new Float32Array(PARTS.length),
  // The channel that says how much the place of a hand or a weapon counts, for
  // that place, and for the bends of the arm which it overrules.
  PLACES = CHANNELS.map((c) =>
    /^[rl]h[xyz]$/.test(c) ? C[c[0] + "hw"] : /^t(az|up)$/.test(c) ? C.tw : -1,
  ),
  BENDS = CHANNELS.map((c) =>
    /^[rl](a[xyz]|el)$/.test(c) ? C[c[0] + "hw"] : -1,
  );
// STRUCK over `o`. A hand that has no place in one of the two is not sent to
// where that would be, and an arm is not taken past how it would hang.
function still(o) {
  UNDER.set(o);
  for (let i = 0; i < SIZE; i++) {
    let w = LEFT_OF[PART[i]];
    const at = PLACES[i],
      bend = BENDS[i];
    if (at >= 0) {
      if (!(UNDER[at] > 0)) w = 1;
      else if (!(STRUCK[at] > 0)) w = 0;
    } else if (bend >= 0) {
      const more = STRUCK[bend] - UNDER[bend];
      if (more > 0.5) w *= w * w;
      else if (more < -0.5) w = 1 - (1 - w) ** 3;
    }
    o[i] += ((ROUND[i] ? nearest(STRUCK[i], o[i]) : STRUCK[i]) - o[i]) * w;
  }
}
// Its own blow, `c`: is it the one that a guard has caught? Then
// the arm is stopped there and thrown back the way it came, which is the last of
// that blow played backwards. The body, which nobody has stopped, runs up
// against it: shoulder and chest go back, then the hips, and the weight is on
// the rear skate. Nothing is swung through; from there it goes on skating.
const THROWS = 0.015, // seconds of the blow that the arm goes back
  STOPS = spring(15, 0.6);
export function caught(o, m, c) {
  const b = m.blow,
    { move } = m.a;
  if (!b || !c.hit) return false;
  b.clip = c;
  b.when = c.hit[0].s;
  if (b.mv !== move || b.met > 0.5 || move.multi || m.mode === "air")
    return false;
  const s = max(0, b.met - m.back),
    arm = smooth(s / 0.04),
    big = move.heavy || move.gear ? 1.25 : 0.9,
    trunk = smooth(s / 0.06) * STOPS(max(0, s - 0.07)) * big,
    seat = smooth((s - 0.015) / 0.1) * STOPS(max(0, s - 0.13)) * big,
    side = b.own ? 1 : -1, // that arm's side, 1 left
    end = move.a + move.r;
  // The arm is the first to be home again.
  STRUCK.set(o);
  play(c, b.when - THROWS * arm, STRUCK);
  const arms = 1 - smooth((s - 0.05) / 0.15),
    rest = 1 - smooth((s - 0.09) / (end - 0.1));
  for (let i = 0; i < LEFT_OF.length; i++)
    LEFT_OF[i] = ORDER[i][0] ? rest : arms;
  still(o);
  o[C.cx] -= 0.3 * trunk;
  o[C.cy] += 0.34 * trunk * side;
  o[C.nx] += 0.18 * trunk;
  o[C.hx] -= 0.08 * seat;
  o[C.hy] += 0.16 * seat * side;
  o[C.fwd] -= 0.26 * seat;
  o[C.high] -= 0.04 * seat;
  o[b.own ? C.lel : C.rel] += 0.4 * trunk;
  o[b.own ? C.lhy : C.rhy] += 0.1 * trunk;
  // The front skate comes up onto its heel.
  o[o[C.lFwd] > o[C.rFwd] ? C.lPitch : C.rPitch] -= 0.24 * seat;
  return true;
}
// In the air there is less to be seen of it.
function met(o, m) {
  const b = m.blow,
    t = max(0, b.met - m.back),
    k = smooth((t + 0.012) / 0.045) * STOPS(max(0, t - 0.04)),
    by = b.own ? 1 : -1; // that arm's side, 1 left
  if (t > 0.4) return;
  o[C.fwd] -= 0.2 * k;
  o[C.cx] -= 0.3 * k;
  o[C.cy] += 0.35 * k * by;
  o[C.hy] += 0.14 * k * by;
  o[C.nx] += 0.16 * k;
  o[C.high] -= 0.03 * k;
  o[b.own ? C.lhz : C.rhz] -= 0.12 * k;
  o[b.own ? C.lel : C.rel] += 0.5 * k;
}
// Metres that somebody is held up in the deepest moment of a dodge to the right:
// Bo, the heaviest, sat so low there that a knee was almost on the ground.
const LIFTED = [0, 0.13, 0, 0.03];
function dodge(o, m, id) {
  const a = m.a,
    t = m.past(DODGE.time, a.dodgeT),
    // By the body that is drawn: the game may have it turn meanwhile.
    c = cos(m.face),
    n = sin(m.face),
    ahead = (a.dodgeX * n + a.dodgeZ * c) / DODGE.speed,
    left = (a.dodgeX * c - a.dodgeZ * n) / DODGE.speed,
    side = left * left;
  play((ahead > 0 ? AHEAD : BACK)[id], t, o);
  if (side > 0.02)
    play((left < 0 ? SIDEWAYS : SIDEWAYS_L)[id], t, o, min(1, side));
  // Who takes longer to lean the other way stays lower until then, but nobody
  // kneels, see LIFTED.
  o[C.high] -= 0.2 * (1.2 - m.build.quick) * side * smooth((t - 0.12) / 0.08);
  if (left < 0)
    o[C.high] +=
      LIFTED[id] *
      side *
      smooth((t - 0.1) / 0.07) *
      (1 - smooth((t - 0.2) / 0.08));
}

// Whether the match is over is told anew for every picture: 0 no, 1 yes, and it
// is his, 2 somebody else's. `lens` is where it is seen from.
const LENS = new T.Vector3();
export function ending({ motion }, ends, lens) {
  (motion.blow ??= memory()).ends = ends;
  LENS.copy(lens);
}
// Whoever has won looks at who has been behind him all the time, as far round as
// a neck goes.
function smiles(o, m, w) {
  if (!m.blow.ends || !w) return;
  AIM.copy(LENS).sub(m.at).applyQuaternion(INV.copy(m.root).conjugate());
  const far = hypot(AIM.x, AIM.z),
    to = wrap(atan2(AIM.x, AIM.z) - o[C.turn] - o[C.cy]),
    up = atan2(AIM.y - 1.55 * (SIZES[m.a.body] || 1), max(1, far));
  if (abs(to) > 1.9) return;
  o[C.ny] += (clamp(to, -1.05, 1.05) - o[C.ny]) * w;
  o[C.nx] += (-0.8 * up - 0.7 * o[C.cx] - o[C.nx]) * w * 0.7;
}
// What is done to it, over everything else.
export function suffer(o, m) {
  const a = m.a,
    b = m.blow,
    t = max(0, m.hurtT - m.back),
    now = m.time - m.back,
    what = b ? b.kind : kind(a, m);
  if (a.move && b && b.met < 0.4 && m.mode === "air") met(o, m);
  if (!what || what === BLOCKS[0] || what === BLOCKS[1]) return;
  // The game goes on counting flips of its own meanwhile.
  if (what !== "win") o[C.flip] = o[C.cart] = 0;
  switch (what) {
    case "hurt": {
      reel(o, m, t);
      // Whoever is struck in the middle of a lunge is thrown back out of it, and
      // is not at home again in the picture in which it happens.
      const k =
        b && !(m.repelled && b.clip)
          ? b.lunge * (1 - smooth((t - 0.03) / 0.25))
          : 0;
      o[C.fwd] += k;
      o[C.rFwd] += k;
      o[C.lFwd] += k;
      return;
    }
    case "thrown":
      return fly(o, m, t);
    case "floor": {
      if (b.wall) return wall(o, m, b);
      const s = a.hp ? floorTime(a, m) : t;
      play(b.floor[b.side], s, o);
      over(o, b.turn);
      // It lies the way it came down, and turns to its enemy as it gets up.
      o[C.turn] = b.turn * (a.hp ? 1 - smooth((s - 0.17) / 0.25) : 1);
      return;
    }
    case "tech": {
      const s = max(0, 0.4 - a.flip + m.ahead - m.back);
      play(
        // Not back into the wall.
        (b.wall ? ROLL_ON : ROLL_BACK)[b.side],
        TECH + (0.42 - TECH) * min(1, s / 0.36),
        o,
      );
      return;
    }
    case "win": {
      const k = 0.3 + 0.7 * smooth(t / 0.14),
        turn = o[C.turn];
      const [at, stay] = STAYS[a.body] || STAYS[0],
        gone = t * (PACE[a.body] || 1);
      play(WIN[a.body] || WIN[0], min(gone, max(at, gone - stay)), o, k);
      // Which way round it is may not be a mixture: the blow may have gone all
      // the way round.
      o[C.turn] = turn + (o[C.turn] - turn) / k;
      // Out of breath, and never still: the weight goes from one skate to the
      // other, the head nods.
      const w = smooth((t - 0.9) / 0.8);
      o[C.cx] += sin(now * 3.4) * 0.045;
      o[C.raz] += sin(now * 3.4 - 0.5) * 0.03;
      o[C.laz] += sin(now * 3.4 - 0.5) * 0.03;
      o[C.side] += sin(now * 1.3) * 0.03 * w;
      o[C.hz] += sin(now * 1.3 - 0.3) * 0.05 * w;
      o[C.cz] -= sin(now * 1.3 - 0.7) * 0.05 * w;
      smiles(o, m, smooth((t - 0.45) / 0.35) * 0.85);
      o[C.nx] += sin(now * 1.9) * 0.05 * w;
      o[C.ny] += sin(now * 0.8) * 0.08 * w;
      return;
    }
    case "lost": {
      const id = a.body < 4 ? a.body : 3,
        w = smooth(t / 0.8),
        // In quickly, out slowly.
        heaves = sin(now * PANTS[id] - 0.35 * sin(now * PANTS[id])) * w;
      play(LOST[id], t, o, smooth(t / 0.4));
      o[C.cx] -= heaves * 0.075;
      o[C.high] += heaves * 0.012;
      o[C.rsy] += heaves * 0.024;
      o[C.lsy] += heaves * 0.024;
      o[C.nx] += heaves * 0.06;
      o[C.side] += sin(now * 0.9) * 0.02 * w;
      o[C.hz] += sin(now * 0.9 - 0.4) * 0.03 * w;
      return;
    }
    case "beaten":
      lay(o, BEATEN);
      o[C.cx] += sin(now * 3.1) * 0.035;
      o[C.raz] += sin(now * 3.1) * 0.02;
      return;
  }
}
// A roll goes over the way the body slides, whichever way it lies: `flip` and
// `cart` are about the axes of the skater, not of a body that is turned.
function over(o, turn) {
  const f = o[C.flip],
    c = cos(turn),
    s = sin(turn);
  if (!f) return;
  if (abs(c) >= abs(s)) o[C.flip] = f * sign(c);
  else {
    o[C.flip] = 0;
    o[C.cart] = -f * sign(s);
  }
}
// The simulation says when it may get up.
const floorTime = (a, m) => max(0, a.downMax - a.down + m.ahead - m.back);
function reel(o, m, t) {
  const a = m.a,
    b = m.blow,
    id = a.body < 4 ? a.body : 3,
    // From a tap (0) to a blow that sends him off (1).
    hard = smooth((a.stunMax - 0.2) / 0.32),
    ahead = cos(a.hurtSide),
    left = sin(a.hurtSide),
    f = ahead < 0 ? ahead * ahead : 0,
    h = ahead > 0 ? ahead * ahead : 0,
    s = left * left,
    now = m.time - m.back;
  o[C.lean] = 0.35;
  if (m.repelled) {
    // The picture that is held is that of the clash.
    if (b.clip) {
      STRUCK.set(o);
      play(b.clip, b.when, STRUCK);
    }
    play(REPELLED[b.own][id], t, o);
    if (b.clip) {
      for (let i = 0; i < LEFT_OF.length; i++)
        LEFT_OF[i] = 1 - smooth((t - ORDER[i][0]) / ORDER[i][1]);
      still(o);
    }
    return;
  }
  if (a.stunMax < 0.2 && a.inv > 0) return void play(BURST[id], t, o);
  // From in front, from behind, from the side: as much of each as there is.
  const from = b.way < 0 ? 0 : 1,
    first = b.pop ? POP[1 - from][id] : TURNED[from][id],
    away = SHOVED[from][id];
  if (f > 0.02) {
    play(b.fast ? away : first, t, o);
  }
  if (h > 0.02) play(PUSHED[from][id], t, o, f > 0.02 ? h / (f + h) : 1);
  if (s > 0.02)
    play((left < 0 ? ASIDE_R : ASIDE_L)[id], t, o, f + h > 0.02 ? s : 1);
  // Less of it for a tap from behind or from the side.
  if (h > 0.02 || s > 0.02) {
    const less = 0.7 + 0.3 * hard;
    for (let i = 0; i < SOFT.length; i++) o[SOFT[i]] *= less;
  }
  // One after another wears it down.
  if (b.n > 1)
    add(o, WORN, min(1, (b.n - 1) * 0.45) * (1 - smooth((t - 0.22) / 0.2)));
  // And if it was on its way somewhere, the skates go on.
  if (b.lost > 0)
    add(
      o,
      STOPPED,
      b.lost * smooth((t + 0.03) / 0.06) * (1 - smooth((t - 0.12) / 0.18)),
    );
  // Out on its feet for as long as it lasts, the first step away from the blow.
  const w =
    smooth((a.stunMax - 0.62) / 0.2) *
    smooth((t - 0.13) / 0.2) *
    smooth((a.stun - 0.05) / 0.25);
  if (w > 0) {
    play(DAZED[id][from], t, o, w);
    // Kiri shakes it off.
    if (!id) o[C.ny] += sin(t * 26) * 0.2 * w * smooth((t - 0.8) / 0.2);
  }
}
// On the wall: every frame, for where it hangs has to be kept from the game,
// which has let go of it at once.
const STICKS = 0.1, // seconds it stays where it is
  BROAD = [0, 0.06, 0.02, 0.05]; // how much more of a back than Kiri they have
function hang(m, b, what, dt) {
  const { sim, at, slack } = m;
  if (what !== "floor") {
    if (what !== "tech") b.wall = false;
    return;
  }
  b.wallT += dt;
  b.out = (sim.x - b.wx) * sin(b.yaw) + (sim.z - b.wz) * cos(b.yaw);
  // No flying on, no trailing behind: the wall is where it is.
  at.copy(sim);
  slack[0] = slack[1] = slack[2] = slack[3] = 0;
  m.air = 0;
  m.shift.set(0, 0, 0);
  m.flat = m.mode === "air";
}
function wall(o, m, b) {
  const a = m.a,
    { side, front } = b,
    t = max(0, b.wallT - m.back),
    down = a.down > 0 ? floorTime(a, m) : 0,
    k = m.middle * 0.96, // hips to the ground when it stands
    ground = groundAt(m.sim.x, m.sim.z, m.sim.y),
    // Thrown a little way up it, held for a moment, and then down. The living
    // have no time to lose.
    s = max(0, t - STICKS),
    y = max(
      b.hips + 0.1 * smooth(t / 0.08) - (a.hp ? 12 : 8) * s * s,
      ground + (front ? 0.38 : 0.2) * k,
    ),
    up = (y - m.at.y) / k, // the same in parts of a standing body
    legs =
      up > 0.52 ? (0.9 - up) / 0.38 : 1 + (0.52 - up) / (front ? 0.14 : 0.32),
    peel = b.peels ? smooth((t - 0.26) / 0.24) : 0,
    rises = smooth((down - 0.05) / 0.1),
    // It turns its back to the wall as it gets up.
    turn = front ? (1 - smooth((down - 0.12) / 0.27)) * (side ? PI : -PI) : 0;
  play((front ? FACED : SPLAT)[side], t, o);
  if (front) {
    o[C.rhy] += up * STAND;
    o[C.lhy] += up * STAND;
  }
  play((front ? KNEELS : HUNG)[side], legs, o);
  o[C.high] = up;
  // The speed it comes with takes it a little too far at first.
  if (!front)
    o[C.fwd] += BROAD[a.body < 4 ? a.body : 3] + 0.07 * (1 - smooth(t / 0.1));
  // From high up it does not get to the floor like this.
  if (peel > 0) lay(o, PEELS, peel);
  if (rises > 0) play((front ? TURNS : SLUMP)[side], down, o, rises);
  // The skater may still be turning, and the game takes him away from it, but
  // the wall stays where it is.
  o[C.turn] = wrap(b.yaw - m.face) * (1 - rises) + turn;
  const holds = (1 - peel) * (1 - smooth((down - 0.15) / 0.27)) * b.out,
    way = m.face + o[C.turn] - b.yaw,
    ahead = -holds * cos(way),
    left = holds * sin(way);
  o[C.fwd] += ahead;
  o[C.rFwd] += ahead;
  o[C.lFwd] += ahead;
  o[C.rhz] += ahead;
  o[C.lhz] += ahead;
  o[C.side] += left;
  o[C.rOut] -= left;
  o[C.lOut] += left;
  o[C.rhx] -= left;
  o[C.lhx] += left;
}
const SOFT = [
  C.cx,
  C.cy,
  C.cz,
  C.nx,
  C.ny,
  C.nz,
  C.hx,
  C.hy,
  C.hz,
  C.fwd,
  C.side,
];
// How much their arms and legs flap about, and how readily they turn over.
const FLAPS = [0.13, 0.1, 0.09, 0.27],
  TURNS_OVER = [1.12, 0.84, 1, 1.08];
function fly(o, m, t) {
  const a = m.a,
    f = m.fall,
    b = m.blow,
    now = m.time - m.back,
    id = a.body < 4 ? a.body : 3,
    loose = smooth((t - 0.1) / 0.3),
    flaps = FLAPS[id] * loose,
    // Struck in the back it is bent first, and goes over after that.
    p =
      (f.p - f.v * m.back) *
      (b.air === BOWED && !b.flew
        ? max(smooth(t / 0.2), smooth((0.2 - f.near) / 0.15))
        : 1);
  play(b.air[b.side], t, o);
  if (a.hp) {
    add(o, MANNER[id][b.side], smooth((t - 0.07) / 0.22));
    o[C.rel] = max(0.06, o[C.rel]);
    o[C.lel] = max(0.06, o[C.lel]);
  }
  // And then there is the ground.
  const near = f.near + m.back;
  if (!a.hp) {
    lay(o, LIMP, loose * 0.8);
    lay(o, b.face ? SPRAWLED : SPREAD, smooth((0.2 - near) / 0.18));
  } else if (f.to) {
    if (b.air !== THROWN && b.air !== SPIKED)
      lay(
        o,
        b.face ? MEETS_FRONT : MEETS_BACK,
        0.8 * smooth((0.27 - near) / 0.2),
      );
    if (b.face) lay(o, ON_HANDS, smooth((0.12 - near) / 0.1));
  }
  o[C.lean] = 0;
  o[C.loose] = 1.4;
  // Over the way it goes, which is `psi` round from its front.
  o[C.flip] = p * cos(b.psi);
  o[C.cart] = f.r - f.w * m.back - p * sin(b.psi);
  o[C.turn] = f.t - f.q * m.back;
  clear(o, m);
  // Nothing holds the arms and legs.
  o[C.rax] += sin(now * 7) * flaps;
  o[C.lax] += sin(now * 6.1 + 2) * flaps;
  o[C.rFwd] += sin(now * 6.3 + 1) * 0.4 * flaps;
  o[C.lFwd] += sin(now * 7.4 + 3) * 0.4 * flaps;
}
// Low over the ground the skates of a body that turns over drag along it, and do
// not go through it: they are lifted straight up, however it lies. body.js does
// the same for the hands.
const SIZES = [1.032, 1.028, 1.065, 1.009], // one metre of the clips on them
  PLACE = () => new Float64Array(3), // to its left, up, ahead
  HANDS = [PLACE(), PLACE()],
  CHEST = PLACE(),
  WEIGHT = PLACE();
function clear(o, m) {
  const high = m.high + m.off.y;
  if (high > 1.6) return;
  where(o);
  const k = SIZES[m.a.body] || m.middle * 0.91,
    p = o[C.flip],
    q = o[C.cart],
    r = o[C.turn],
    side = cos(p) * sin(q),
    // Up, as the body has it. It turns about its weight.
    x = side * cos(r) + sin(p) * sin(r),
    y = cos(p) * cos(q),
    z = side * sin(r) - sin(p) * cos(r),
    base = high / k - x * WEIGHT[0] - y * WEIGHT[1] - z * WEIGHT[2];
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1,
      c = i ? C.lFwd : C.rFwd,
      need = 0.04 - base - x * s * o[c + 1] - y * o[c + 2] - z * o[c];
    if (need > 0) {
      o[c] += z * need;
      o[c + 1] += s * x * need;
      o[c + 2] += y * need;
    }
  }
}
// Finds the weight of a body whose arms only their angles hold.
function where(o) {
  const w = WEIGHT;
  w[0] = w[2] = CHEST[0] = CHEST[2] = 0;
  w[1] = 0.16;
  bent(w, o, C.hx);
  CHEST[1] = 0.125;
  bent(CHEST, o, C.cx);
  CHEST[0] += w[0] + o[C.side];
  CHEST[1] += w[1] + o[C.high] * STAND + 0.066;
  CHEST[2] += w[2] + o[C.fwd];
  // Pelvis, trunk and head; the legs hang on the pelvis.
  w[0] = 0.4 * o[C.side] + 0.3 * CHEST[0];
  w[1] = 0.4 * (o[C.high] * STAND + 0.11) + 0.3 * (CHEST[1] + 0.26);
  w[2] = 0.4 * o[C.fwd] + 0.3 * CHEST[2];
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1,
      leg = i ? C.lFwd : C.rFwd,
      c = i ? C.lax : C.rax, // ahead, out, twisted
      e = o[i ? C.lel : C.rel],
      b = i ? C.lsz : C.rsz, // the shoulder is ahead, and up
      x = sin(s * o[c + 2]) * sin(e) * 0.37,
      y = -0.25 - cos(e) * 0.37,
      z = cos(o[c + 2]) * sin(e) * 0.37,
      down = x * sin(s * o[c + 1]) + y * cos(o[c + 1]),
      to = HANDS[i];
    to[0] = x * cos(o[c + 1]) - y * sin(s * o[c + 1]) + s * 0.2;
    to[1] = down * cos(o[c]) + z * sin(o[c]) + 0.1 + o[b + 1];
    to[2] = z * cos(o[c]) - down * sin(o[c]) - 0.035 + o[b];
    bent(to, o, C.cx);
    for (let n = 0; n < 3; n++) {
      to[n] += CHEST[n];
      w[n] += 0.03 * CHEST[n] + 0.02 * to[n];
    }
    w[0] += 0.1 * s * o[leg + 1];
    w[1] += 0.1 * (o[leg + 2] + 0.16);
    w[2] += 0.1 * o[leg];
  }
}
// Turns `v` the way pelvis or chest are turned, `c` is the first of their three.
function bent(v, o, c) {
  const sy = sin(o[c + 1]),
    cy = cos(o[c + 1]),
    sz = sin(o[c + 2]),
    cz = cos(o[c + 2]),
    x = v[0] * cy + v[2] * sy,
    z = v[2] * cy - v[0] * sy,
    y = x * sz + v[1] * cz;
  v[0] = x * cz - v[1] * sz;
  v[1] = y * cos(o[c]) - z * sin(o[c]);
  v[2] = y * sin(o[c]) + z * cos(o[c]);
}
// Turns the frame that a skater stands in, `by` radians to the left.
function round(m, by) {
  const { root } = m,
    { x, y, z, w } = root,
    c = cos(by / 2),
    s = sin(by / 2);
  root.set(c * x + s * z, c * y + s * w, c * z - s * x, c * w - s * y);
  m.face = wrap(m.face + by);
}
// It is on the floor: which side of it, and what comes of that.
export function landed(m) {
  const a = m.a,
    f = m.fall,
    b = (m.blow ??= memory());
  if (stuck(a) && (a.stun > 0 || !a.hp)) {
    // No floor yet, it is a wall, and right behind it.
    b.wall = true;
    b.wallT = b.out = b.turn = 0;
    b.side = b.way < 0 ? 0 : 1;
    b.wx = m.sim.x;
    b.wz = m.sim.z;
    b.yaw = a.yaw;
    b.front = f.on
      ? f.front > 0 === cos(f.t - b.psi) > 0
      : cos(a.hurtSide || PI) > 0;
    b.hips = m.sim.y + max(m.com.y - 0.1, 0.42);
    b.peels = b.hips - groundAt(b.wx, b.wz, m.sim.y) > 2.5;
    // The game has turned him about at once; the picture of the hit has not.
    round(m, wrap(b.heading - m.face));
    return;
  }
  // From the wall it slides to the floor, or it fell off and lands on its knees.
  if (b.wall && !b.peels) return;
  f.side = b.peels
    ? 1
    : f.on
      ? onFront(f.p) !== cos(f.t - b.psi) < 0
        ? 1
        : -1
      : sign(cos(a.hurtSide || PI)) || -1;
  b.turn = f.on ? wrap(f.t - f.r * sin(f.p)) : 0;
  // Its legs are still under it: that is no way to roll, it goes on its knees.
  const tall = f.side > 0 && m.com.y > 0.5 * m.middle;
  // How fast it slides, along the way it lies; the head may be at either end.
  const y = m.face + b.turn,
    on = m.v.x * sin(y) + m.v.z * cos(y),
    // Bo is not somebody who rolls.
    rolls = abs(on) > 3.4 && a.body !== 1;
  b.floor = !a.hp
    ? f.side > 0
      ? OUT_FRONT
      : OUT_BACK
    : b.peels || tall || (b.air === SPIKED && f.side > 0)
      ? KNEES
      : f.side > 0
        ? rolls && on > 0
          ? ROLL_ON
          : FRONT
        : rolls && on < 0
          ? ROLL_BACK
          : SLAM;
  // It turns round over the leg that stands first, or its thighs would cross.
  b.side = (a.hp && abs(b.turn) > 0.12 ? b.turn : b.way) < 0 ? 0 : 1;
  b.wall = b.peels = false;
}
