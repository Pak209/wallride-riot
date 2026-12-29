// What is done with one hand: knuckles, boomerang, slingshot. The keys are those
// of strikes.js; where an arm is left out arms.js works it out from the place of
// its hand, with the elbow towards `re` or `le` ([ahead, out, up]).
//
// Knuckles are short and brutal, and the whole body is behind them. Kiri snaps
// in and out and jumps after her uppercut. Bo digs into the ribs, clubs him from
// above, and rams him with a straight. Juno has one line from the rear skate to
// the fist, and stands still in it. Vale leaps in, slaps him with the back of
// the hand, and turns his back on him before the big one.
import { ground, GATHER } from "./arms.js";

const OUT = {
    leg: 2.25,
    hips: 2.35,
    root: 2.35,
    chest: 2.4,
    head: 2.3,
    arms: 2.5,
  },
  LATE = { ...OUT, leg: 2.6, hips: 2.65, root: 2.65, chest: 2.7, arms: 2.75 },
  FIST = { by: "rh" },
  // A throw swings on long after the game is done with it (see carry.js), and
  // the legs are the first to skate again.
  AFTER = { leg: 2.9, hips: 3.1, root: 3.1, chest: 3.5, head: 3.3, arms: 3.9 },
  // Shot while skating: nothing below the hips.
  ABOVE = {
    lead: 0,
    out: { hips: 2.3, chest: 2.4, head: 2.2, arms: 2.5 },
    share: { leg: 0, root: 0, hips: 0.5 },
  },
  STILL = [0, 0, -0.12],
  // The left arm: before the chin, drawn back beside the ribs, ready ahead.
  CHIN = [24, 14, 134, -30],
  RIBS = [-82, -4, 137, 4],
  LEAD = [10, 42, 128, 4];

// ------------------------------------------------------------- Kiri, and all
// prettier-ignore
const BLOWS = {
  // A straight that turns in from below and goes on up.
  knuckle: {
    hit: FIST,
    out: OUT,
    keys: [
      { s: 0.038, P: [0.06, -0.05, -0.26], hips: [10, -26, 3], chest: [24, -40, 8], ra: [-49, 8, 138, 26], rh: [0.18, 0.5, 1.07], la: [0, 44, 133, 25], // LOAD
        rToe: 25, rPitch: 6, r: [-0.16, 0.16], rLoad: 0.68, lToe: 5, l: [0.42, 0.12], lLoad: 0.32 },
      { s: 0.073, P: [0.3, 0.05, -0.29], hips: [13, 20, -1], chest: [31, -3, -3], ra: [-14, 4, 128, 51], rh: [0.72, 0.44, 1.12], la: [-36, 45, 129, 9], // drive
        rToe: 14, rPitch: 26, r: [-0.21, 0.18], rLoad: 0.48, lToe: 5, l: [0.68, 0.1], lLoad: 0.52 },
      { s: 0.1, P: [0.51, 0.18, -0.28], hips: [14, 52, -5], chest: [35, 51, -20], ra: [-49, 98, 60, 141], rh: [1.5, 0, 1.28], la: [-97, 44, 137, 30], // CONTACT
        rToe: 10, rPitch: 46, r: [-0.18, 0.1], rLoad: 0.2, lToe: 12, l: [0.84, 0.24], lLoad: 0.8 },
      { s: 0.135, P: [0.56, 0.2, -0.28], hips: [14, 62, -5], chest: [37, 88, -20], ra: [40, 135, 29, 65], rh: [1.61, -0.08, 1.28], la: [-82, -17, 137, -1], // deep
        rToe: 9, rPitch: 46, r: [-0.1, 0.1], rLoad: 0.12, lToe: 15, l: [0.86, 0.25], lLoad: 0.88 },
      { s: 0.18, P: [0.53, 0.16, -0.26], hips: [12, 64, -3], chest: [34, 100, -8], ra: [-43, 78, 105, 92], rh: [1.16, -0.5, 1.24], la: [-82, -4, 137, 4], // through
        rToe: 8, rPitch: 35, r: [-0.01, 0.19], rLoad: 0.18, lToe: 15, l: [0.82, 0.19], lLoad: 0.82 },
      { s: 0.28, P: [0.3, 0.07, -0.2], hips: [9, 26, 0], chest: [22, 48, -2], ra: [12, 46, 123, -24], rh: [0.7, -0.28, 1.18], la: [39, -3, 102, -33], // back
        rToe: 13, rPitch: 15, r: [0.01, 0.17], rLoad: 0.4, lToe: 5, l: [0.58, 0.11], lLoad: 0.6 },
      { s: 0.46, P: [-0.05, 0, -0.12], hips: [6, -25, 0], chest: [14, -20, 0], ra: [14, 25, 138, -22], rh: [0.31, 0.11, 1.47], la: LEAD, // stance
        rToe: 25, r: [-0.16, 0.14], rLoad: 0.45, lToe: 5, l: [0.22, 0.12], lLoad: 0.55 },
    ],
  },
  // Again at once: the back of the fist, elbow first.
  knuckleBack: {
    hit: FIST,
    out: OUT,
    keys: [
      { s: 0.045, P: [0.46, 0.07, -0.24], hips: [11, 38, -2], chest: [26, 82, -4], ra: [79, 43, 89, -54], rh: [0.82, -0.56, 1.34], la: [-84, 9, 137, 9], // LOAD
        rToe: 11, rPitch: 17, r: [0.08, 0.18], rLoad: 0.36, lToe: 7, l: [0.8, 0.09], lLoad: 0.64 },
      { s: 0.075, P: [0.48, 0.02, -0.23], hips: [10, 6, 0], chest: [24, 66, 0], ra: [94, 35, 67, -57], rh: [1.04, -0.44, 1.39], la: [14, -7, 124, -45], // drive
        rToe: 15, rPitch: 9, r: [0.11, 0.17], rLoad: 0.48, lToe: 5, l: [0.8, 0.09], lLoad: 0.52 },
      { s: 0.1, P: [0.52, 0, -0.22], hips: [9, -18, 2], chest: [24, 36, 3], ra: [109, 36, 40, -54], rh: [1.44, 0, 1.37], la: [17, 9, 132, -32], // CONTACT
        rToe: 22, rPitch: 9, r: [0.11, 0.16], rLoad: 0.55, lToe: 5, l: [0.82, 0.09], lLoad: 0.45 },
      { s: 0.14, P: [0.51, -0.04, -0.22], hips: [9, -38, 2], chest: [20, -20, 4], ra: [99, 20, 28, -33], rh: [1.16, 0.56, 1.36], la: [-18, 22, 126, 51], // deep
        rToe: 29, rPitch: 3, r: [0.14, 0.16], rLoad: 0.58, lToe: 5, l: [0.82, 0.09], lLoad: 0.42 },
      { s: 0.24, P: [0.28, -0.02, -0.18], hips: [7, -34, 0], chest: [17, -38, 2], ra: [-14, 25, 112, 12], rh: [0.5, 0.5, 1.18], la: [-6, 44, 135, 25], // back
        rToe: 28, r: [0.04, 0.15], rLoad: 0.52, lToe: 5, l: [0.54, 0.11], lLoad: 0.48 },
      { s: 0.42, P: [-0.05, 0, -0.12], hips: [6, -25, 0], chest: [14, -20, 0], ra: [14, 25, 138, -22], rh: [0.31, 0.11, 1.47], la: LEAD, // stance
        rToe: 25, r: [-0.16, 0.14], rLoad: 0.45, lToe: 5, l: [0.22, 0.12], lLoad: 0.55 },
    ],
  },
  // From low behind the hip, through him and straight up, and off the ground
  // after it.
  knuckleHeavy: {
    hit: FIST,
    out: { ...LATE, arms: 2.6 },
    charged: { ...GATHER, hips: [-2, -8, 0], chest: [-6, -12, 2], rh: [-0.26, 0.04, 0] },
    keys: [
      { s: 0.08, P: [-0.1, -0.06, -0.22], hips: [10, -36, 3], chest: [18, -46, 8], ra: [-53, 31, 133, 11], rh: [0.02, 0.42, 1.04], la: [-10, 40, 137, 31], // sinks
        rToe: 29, r: [-0.2, 0.16], rLoad: 0.74, lToe: 5, l: [0.26, 0.12], lLoad: 0.26 },
      { s: 0.168, P: [-0.18, -0.09, -0.37], hips: [14, -48, 4], chest: [24, -80, 14], ra: [-36, 0, 91, 23], rh: [-0.5, 0.36, 0.82], la: [-31, 66, 100, 142], // LOAD
        rToe: 33, r: [-0.24, 0.17], rLoad: 0.86, lToe: 5, lPitch: 15, l: [0.25, 0.12], lLoad: 0.14 },
      { s: 0.212, P: [0.06, -0.04, -0.38], hips: [15, -14, 2], chest: [27, -46, 8], ra: [-13, -3, 73, 52], rh: [-0.19, 0.52, 0.79], la: [3, 55, 131, 84], // bite
        rToe: 21, rPitch: 12, r: [-0.28, 0.18], rLoad: 0.66, lToe: 5, l: [0.58, 0.11], lLoad: 0.34 },
      { s: 0.246, P: [0.32, 0.06, -0.3], hips: [11, 28, -1], chest: [27, 10, -2], ra: [-38, -46, 133, 56], rh: [0.53, 0.41, 0.94], la: [-35, 36, 129, 7], // drive
        rToe: 13, rPitch: 32, r: [-0.27, 0.18], rLoad: 0.44, lToe: 5, l: [0.74, 0.15], lLoad: 0.56 },
      { s: 0.28, P: [0.5, 0.17, -0.17], hips: [7, 56, -4], chest: [21, 60, -14], ra: [33, 77, 58, 37], rh: [1.47, 0, 1.34], la: [-88, 27, 137, 17], // CONTACT
        rToe: 9, rPitch: 52, r: [-0.1, 0.1], rLoad: 0.15, lToe: 13, l: [0.74, 0.2], lLoad: 0.85 },
      { s: 0.315, P: [0.54, 0.19, -0.05], hips: [1, 68, -4], chest: [6, 86, -14], rh: [1.4, -0.12, 1.76], re: [0.4, 0.6, -0.6], la: [-89, 30, 137, 19], // deep
        rToe: 8, rPitch: 40, r: [0.2, 0.22, 0.2], rKnee: -20, lToe: 16, lPitch: 34, l: [0.68, 0.2], lLoad: 1 },
      { s: 0.35, P: [0.54, 0.19, 0.03], hips: [-5, 74, -1], chest: [-6, 98, -11], rh: [0.98, -0.18, 2.14], re: [0.6, 0.6, 0], la: [-60, 40, 120, 0], // off the ground
        rToe: 8, rPitch: 20, r: [0.64, 0.1, 0.62], rKnee: -34, lToe: 16, lPitch: 48, l: [0.54, 0.2, 0.05] },
      { s: 0.42, P: [0.51, 0.18, 0.1], hips: [-7, 76, 1], chest: [-10, 102, -6], rh: [0.82, -0.16, 2.24], re: [0.6, 0.6, 0], la: [-36, 48, 96, -16],
        rToe: 8, rPitch: 14, r: [0.66, 0.1, 0.62], rKnee: -30, lToe: 14, lPitch: 44, l: [0.36, 0.2, 0.16] },
      { s: 0.49, P: [0.46, 0.15, 0.12], hips: [-4, 68, 1], chest: [-6, 98, 0], rh: [0.78, -0.18, 2.14], re: [0.6, 0.6, 0], la: [-20, 52, 80, -20],
        rToe: 8, rPitch: 10, r: [0.58, 0.12, 0.46], rKnee: -16, lToe: 12, lPitch: 34, l: [0.26, 0.2, 0.2] },
      { s: 0.57, P: [0.39, 0.1, 0.07], hips: [2, 44, 0], chest: [8, 62, 0], rh: [0.76, -0.22, 1.7], re: [0.4, 0.8, -0.2], la: [6, 44, 90, -20],
        rToe: 12, rPitch: 14, r: [0.48, 0.18, 0.16], lToe: 8, lPitch: 22, l: [0.26, 0.18, 0.12] },
      { s: 0.65, P: [0.31, 0.05, -0.1], hips: [8, 18, 0], chest: [20, 24, 0], rh: [0.7, -0.12, 1.3], re: [0, 0.8, -0.8], la: [26, 30, 104, -20], // lands
        rToe: 16, rPitch: 6, r: [0.4, 0.17], rLoad: 0.55, lToe: 6, lPitch: 10, l: [0.22, 0.15], lLoad: 0.45 },
      { s: 0.72, P: [0.2, 0.01, -0.22], hips: [9, 0, 0], chest: [22, 4, 0], rh: [0.54, 0, 1.26], la: [20, 38, 120, -8],
        rToe: 20, r: [0.22, 0.16], rLoad: 0.5, lToe: 5, l: [0.22, 0.12], lLoad: 0.5 },
      { s: 0.86, P: [-0.05, 0, -0.12], hips: [6, -25, 0], chest: [14, -20, 0], ra: [14, 25, 138, -22], rh: [0.31, 0.11, 1.47], la: LEAD, // stance
        rToe: 25, r: [-0.16, 0.14], rLoad: 0.45, lToe: 5, l: [0.22, 0.12], lLoad: 0.55 },
    ],
  },
  // Boomerang. It flies in the first frame, and at hip height: the arm was
  // cocked while it was carried (carry.js), comes down over it, and all the rest
  // is what is left of that. Over the shoulder; the right leg flies up behind.
  toss: {
    out: AFTER,
    lead: 0,
    keys: [
      { s: 0.033, P: [0.2, 0.05, -0.15], hips: [10, 34, -3], chest: [26, 34, -12], rh: [0.88, 0.06, 1.2], re: [0.2, 1, 0.3], la: [-40, 30, 110, 0], // RELEASE
        rToe: 12, rPitch: 36, r: [-0.22, 0.14], rLoad: 0.2, lToe: 6, l: [0.42, 0.13], lLoad: 0.8 },
      { s: 0.075, P: [0.3, 0.08, -0.18], hips: [15, 54, -3], chest: [37, 72, -10], rh: [0.7, -0.42, 0.88], re: [0.3, 1, 0.4], la: [-68, 32, 84, 0], // across
        rToe: 10, rPitch: 76, r: [-0.34, 0.16, 0.24], lToe: 8, l: [0.44, 0.15], lLoad: 1 },
      { s: 0.13, P: [0.33, 0.07, -0.15], hips: [21, 60, 0], chest: [42, 88, -4], rh: [0.3, -0.52, 0.8], re: [0.3, 1, 0.3], la: [-66, 48, 54, 0], // leg up
        rToe: 10, rPitch: 98, r: [-0.52, 0.2, 0.62], lToe: 8, l: [0.42, 0.15], lLoad: 1 },
      { s: 0.2, P: [0.3, 0.04, -0.12], hips: [19, 54, 2], chest: [34, 82, 0], rh: [0.2, -0.48, 0.88], re: [0.2, 1, 0], la: [-54, 54, 46, 0],
        rToe: 12, rPitch: 96, r: [-0.5, 0.22, 0.64], lToe: 8, l: [0.38, 0.14], lLoad: 1 },
      { s: 0.3, P: [0.18, 0.02, -0.12], hips: [12, 30, 1], chest: [22, 42, 0], rh: [0.3, -0.22, 1], re: [0, 1, -0.4], la: [-20, 44, 66, 0],
        rToe: 14, rPitch: 58, r: [-0.3, 0.2, 0.3], lToe: 8, l: [0.26, 0.13], lLoad: 1 },
      { s: 0.44, P: [0, 0, -0.12], hips: [6, 0, 0], chest: [14, 4, 0], rh: [0.26, 0.28, 1], la: [0, 32, 76, 0],
        rToe: 16, r: [-0.1, 0.15], rLoad: 0.5, lToe: 8, l: [0.14, 0.13], lLoad: 0.5 },
      { s: 0.62, P: [0, 0, -0.12], hips: [6, 0, 0], chest: [14, 0, 0], rh: [0.2, 0.32, 0.98], la: [0, 32, 70, 0] },
    ],
  },
  // Slingshot. The left arm points and stays there; the right hand draws from
  // the fork past the cheek, and flies open as it goes off.
  sling: {
    ...ABOVE,
    keys: [
      { s: 0.045, P: STILL, hips: [5, -30, 0], chest: [10, -44, 2], lh: [0.62, 0.12, 1.26], le: [0, 1, -0.6], rh: [0.48, -0.08, 1.42], re: [0, 1, 0.2] },
      { s: 0.09, P: STILL, hips: [4, -38, 0], chest: [7, -62, 4], lh: [0.74, 0.1, 1.31], le: [0, 1, -0.6], rh: [0.22, 0.14, 1.52], re: [-0.5, 1, 0.3] },
      { s: 0.14, P: STILL, hips: [3, -44, 0], chest: [3, -76, 6], lh: [0.78, 0.1, 1.32], le: [0, 1, -0.6], rh: [-0.05, 0.26, 1.56], re: [-1, 0.6, 0.35] }, // RELEASE
      { s: 0.17, P: STILL, hips: [2, -46, 0], chest: [0, -84, 9], lh: [0.66, 0.16, 1.46], le: [0, 1, -0.5], rh: [-0.34, 0.44, 1.62], re: [-0.4, 0.6, -0.8] },
      { s: 0.24, P: STILL, hips: [3, -42, 0], chest: [4, -78, 6], lh: [0.64, 0.14, 1.38], le: [0, 1, -0.6], rh: [-0.3, 0.52, 1.44], re: [-0.5, 0.6, -0.8] },
      { s: 0.38, P: STILL, hips: [5, -22, 0], chest: [12, -28, 1], lh: [0.46, 0.1, 1.2], rh: [0.1, 0.36, 1.1] },
    ],
  },
};

// ------------------------------------------------------------- Bo
// prettier-ignore
const BO = {
  // Drops onto the right skate and digs in under the ribs, elbow at the hip.
  knuckle: {
    hit: { by: "rh", up: 1.14 },
    keys: [
      { s: 0.036, P: [0.02, -0.1, -0.26], hips: [10, -30, 5], chest: [22, -50, 14], rh: [0.06, 0.58, 0.98], re: [-1, 0.6, -0.3], la: CHIN, // LOAD
        rToe: 30, r: [-0.18, 0.24], rLoad: 0.85, lToe: 6, l: [0.34, 0.18], lLoad: 0.15 },
      { s: 0.072, P: [0.26, 0.04, -0.3], hips: [13, 14, 0], chest: [28, -10, 2], rh: [0.54, 0.6, 0.92], re: [-1, 0.5, -0.3], la: CHIN, // drive
        rToe: 20, rPitch: 18, r: [-0.2, 0.26], rLoad: 0.5, lToe: 8, l: [0.62, 0.19], lLoad: 0.5 },
      { s: 0.1, P: [0.48, 0.2, -0.28], hips: [13, 50, -6], chest: [25, 42, -21], rh: [1.4, 0.02, 1.1], re: [-0.6, 0.6, -0.6], la: CHIN, // CONTACT
        rToe: 12, rPitch: 40, r: [-0.14, 0.2], rLoad: 0.2, lToe: 14, l: [0.76, 0.29], lLoad: 0.8 },
      { s: 0.125, P: [0.56, 0.24, -0.25], hips: [12, 62, -7], chest: [24, 70, -20], rh: [1.4, -0.24, 1.22], re: [-0.5, 0.8, -0.5], la: CHIN, // and lifts
        rToe: 10, rPitch: 44, r: [-0.1, 0.2], rLoad: 0.12, lToe: 16, l: [0.76, 0.29], lLoad: 0.88 },
      { s: 0.16, P: [0.57, 0.25, -0.22], hips: [10, 66, -5], chest: [20, 88, -16], rh: [1.06, -0.5, 1.36], re: [-0.2, 1, -0.2], la: CHIN },
      { s: 0.215, P: [0.5, 0.2, -0.22], hips: [10, 60, -3], chest: [21, 86, -10], rh: [0.84, -0.48, 1.32], re: [0, 1, -0.3], la: CHIN, // through
        rToe: 12, rPitch: 30, r: [-0.06, 0.24], rLoad: 0.25, lToe: 14, l: [0.7, 0.27], lLoad: 0.75 },
      { s: 0.32, P: [0.28, 0.08, -0.21], hips: [9, 20, 0], chest: [20, 30, -2], rh: [0.62, -0.14, 1.28], la: CHIN, // back
        rToe: 16, rPitch: 8, r: [-0.02, 0.22], rLoad: 0.42, lToe: 8, l: [0.5, 0.18], lLoad: 0.58 },
      { s: 0.48, P: [-0.03, 0, -0.15], hips: [7, -18, 0], chest: [17, -16, 0], rh: [0.36, 0.16, 1.38], la: LEAD, // stance
        rToe: 22, r: [-0.14, 0.2], rLoad: 0.48, lToe: 6, l: [0.22, 0.17], lLoad: 0.52 },
    ],
  },
  // Up over the left shoulder and down on him like a hammer.
  knuckleBack: {
    hit: { by: "rh", up: 1.44 },
    keys: [
      { s: 0.045, P: [0.42, 0.1, -0.16], hips: [6, 46, -3], chest: [6, 76, -6], rh: [0.66, -0.3, 1.8], re: [0.7, 0.5, 0.4], la: RIBS, // LOAD
        rToe: 14, rPitch: 14, r: [0.02, 0.22, 0.05], lToe: 12, l: [0.7, 0.2], lLoad: 1 },
      { s: 0.075, P: [0.46, 0.04, -0.15], hips: [8, 18, 0], chest: [11, 46, 2], rh: [1.02, -0.06, 1.98], re: [0.6, 0.8, 0.3], la: RIBS, // over the top
        rToe: 16, r: [0.22, 0.21, 0.05], lToe: 10, l: [0.66, 0.2], lLoad: 1 },
      { s: 0.1, P: [0.54, 0, -0.24], hips: [13, -10, 3], chest: [26, 16, 6], rh: [1.46, 0.06, 1.54], re: [0, 1, 0.2], la: CHIN, // CONTACT
        rToe: 18, r: [0.4, 0.21], rLoad: 0.5, lToe: 8, lPitch: 10, l: [0.6, 0.2], lLoad: 0.5 },
      { s: 0.125, P: [0.58, -0.04, -0.32], hips: [17, -24, 4], chest: [38, -6, 10], rh: [1.36, 0.26, 1.06], re: [-0.4, 1, 0.2], la: CHIN,
        rToe: 20, r: [0.44, 0.21], rLoad: 0.6, lToe: 8, lPitch: 14, l: [0.58, 0.2], lLoad: 0.4 },
      { s: 0.16, P: [0.57, -0.07, -0.36], hips: [18, -32, 4], chest: [43, -24, 10], rh: [1, 0.52, 0.74], re: [-0.8, 0.8, 0.2], la: CHIN }, // past the knee
      { s: 0.215, P: [0.5, -0.06, -0.33], hips: [16, -32, 3], chest: [39, -28, 7], rh: [0.7, 0.58, 0.76], re: [-0.8, 0.8, 0], la: CHIN, // THROUGH
        rToe: 22, r: [0.36, 0.21], rLoad: 0.62, lToe: 8, lPitch: 12, l: [0.5, 0.2], lLoad: 0.38 },
      { s: 0.32, P: [0.26, -0.02, -0.22], hips: [10, -24, 0], chest: [24, -22, 2], rh: [0.44, 0.4, 1.06], la: CHIN,
        rToe: 22, r: [0.1, 0.2], rLoad: 0.52, lToe: 7, l: [0.4, 0.18], lLoad: 0.48 },
      { s: 0.46, P: [-0.03, 0, -0.15], hips: [7, -18, 0], chest: [17, -16, 0], rh: [0.36, 0.16, 1.38], la: LEAD, // stance
        rToe: 22, r: [-0.12, 0.2], rLoad: 0.48, lToe: 6, l: [0.24, 0.17], lLoad: 0.52 },
    ],
  },
  // The ram. The left hand measures him, the fist waits far behind the hip; then
  // a stamp, and all of Bo goes straight through him and a step further.
  knuckleHeavy: {
    hit: FIST,
    out: LATE,
    charged: { ...GATHER, high: -0.12, hips: [-2, -6, 0], chest: [-8, -10, 2], rh: [-0.26, 0.04, 0.02] },
    keys: [
      { s: 0.08, P: [-0.06, -0.05, -0.2], hips: [8, -34, 3], chest: [14, -52, 6], rh: [-0.02, 0.48, 1.12], re: [-1, 0.5, 0], la: [40, 20, 60, 0], // sinks
        rToe: 28, r: [-0.22, 0.21], rLoad: 0.8, lToe: 5, l: [0.24, 0.18], lLoad: 0.2 },
      { s: 0.168, P: [-0.2, -0.12, -0.33], hips: [10, -52, 5], chest: [12, -94, 12], rh: [-0.46, 0.4, 1.12], re: [-1, 0.5, 0.1], la: [40, 74, 10, 0], // LOAD
        rToe: 34, r: [-0.26, 0.23], rLoad: 1, lToe: 3, lPitch: -12, l: [0.26, 0.17, 0.12] },
      { s: 0.208, P: [0.04, -0.02, -0.33], hips: [13, -22, 2], chest: [20, -78, 8], rh: [-0.26, 0.42, 1.08], re: [-1, 0.5, 0.1], la: [30, 66, 24, 0], // stamps
        rToe: 26, rPitch: 12, r: [-0.3, 0.23], rLoad: 0.5, lToe: 5, l: [0.66, 0.2], lLoad: 0.5 },
      { s: 0.246, P: [0.32, 0.1, -0.27], hips: [15, 26, -2], chest: [22, -12, -4], rh: [0.36, 0.42, 1.14], re: [-1, 0.5, 0], la: [-10, 40, 100, 0], // drive
        rToe: 16, rPitch: 30, r: [-0.22, 0.18], rLoad: 0.4, lToe: 9, l: [0.84, 0.26], lLoad: 0.6 },
      { s: 0.28, P: [0.62, 0.2, -0.2], hips: [15, 54, -4], chest: [23, 52, -15], rh: [1.62, 0, 1.3], re: [-0.2, 0.8, -0.6], la: RIBS, // CONTACT
        rToe: 10, rPitch: 48, r: [-0.08, 0.12], rLoad: 0.2, lToe: 14, l: [0.9, 0.28], lLoad: 0.8 },
      { s: 0.31, P: [0.77, 0.2, -0.2], hips: [15, 62, -4], chest: [27, 72, -14], rh: [1.76, -0.04, 1.28], re: [-0.2, 0.8, -0.6], la: RIBS, // on through him
        rToe: 6, rPitch: 40, r: [0, 0.12, 0.05], lToe: 16, l: [0.9, 0.28], lLoad: 1 },
      { s: 0.36, P: [0.92, 0.14, -0.24], hips: [15, 58, -1], chest: [30, 80, -8], rh: [1.76, -0.08, 1.22], re: [-0.2, 0.9, -0.5], la: RIBS,
        rToe: 6, rPitch: 6, r: [0.5, 0.16, 0.13], lToe: 18, lPitch: 10, l: [0.84, 0.26], lLoad: 1 },
      { s: 0.42, P: [0.98, 0.05, -0.33], hips: [18, 40, 2], chest: [34, 68, -2], rh: [1.6, -0.14, 1.06], re: [-0.2, 1, -0.4], la: [-60, 14, 120, 0], // stamps, and stands
        rToe: 10, r: [1.3, 0.22], rLoad: 0.7, lToe: 18, lPitch: 36, l: [0.56, 0.22], lLoad: 0.3 },
      { s: 0.5, P: [0.92, 0.03, -0.35], hips: [18, 30, 2], chest: [37, 56, 0], rh: [1.36, -0.16, 0.96], re: [-0.3, 1, -0.4], la: [-40, 24, 110, 0],
        rToe: 12, r: [1.24, 0.22], rLoad: 0.68, lToe: 16, lPitch: 34, l: [0.46, 0.22], lLoad: 0.32 },
      { s: 0.62, P: [0.5, 0.01, -0.26], hips: [11, 4, 0], chest: [26, 14, 0], rh: [0.8, -0.04, 1.1], la: [4, 40, 116, 0], // gets up
        rToe: 18, r: [0.64, 0.21], rLoad: 0.55, lToe: 10, lPitch: 12, l: [0.32, 0.19], lLoad: 0.45 },
      { s: 0.8, P: [-0.02, 0, -0.15], hips: [7, -18, 0], chest: [17, -16, 0], rh: [0.36, 0.16, 1.38], la: LEAD, // stance
        rToe: 22, r: [-0.02, 0.2], rLoad: 0.48, lToe: 6, l: [0.16, 0.17], lLoad: 0.52 },
    ],
  },
  // From far behind and round the outside, like a hammer: the arm wraps round
  // him and the right skate comes after it.
  toss: {
    out: { ...AFTER, leg: 3.6, root: 3.6, hips: 3.6 },
    lead: 0,
    keys: [
      { s: 0.033, P: [0.14, 0.08, -0.2], hips: [8, 40, -6], chest: [16, 32, -14], rh: [0.8, 0.2, 1.16], re: [-0.3, 1, -0.3], la: [-20, 60, 60, 0], // RELEASE
        rToe: 16, rPitch: 24, r: [-0.2, 0.22], rLoad: 0.35, lToe: 10, l: [0.4, 0.24], lLoad: 0.65 },
      { s: 0.08, P: [0.24, 0.13, -0.23], hips: [8, 66, -5], chest: [18, 84, -14], rh: [0.62, -0.52, 1.22], re: [0.2, 1, 0], la: [-48, 62, 50, 0],
        rToe: 10, rPitch: 50, r: [-0.16, 0.24, 0.04], lToe: 14, l: [0.42, 0.25], lLoad: 1 },
      { s: 0.145, P: [0.28, 0.13, -0.22], hips: [8, 86, -3], chest: [16, 114, -6], rh: [0.12, -0.78, 1.28], re: [0.8, 0.6, 0], la: [-56, 60, 46, 0], // round
        rToe: 0, rPitch: 16, r: [0.34, 0.26, 0.1], lToe: 16, l: [0.36, 0.24], lLoad: 1 },
      { s: 0.225, P: [0.28, 0.07, -0.24], hips: [9, 86, 0], chest: [18, 122, 0], rh: [-0.02, -0.72, 1.22], re: [0.8, 0.6, -0.2], la: [-54, 54, 52, 0], // stamps
        rToe: 4, r: [0.56, 0.2], rLoad: 0.7, lToe: 16, l: [0.26, 0.24], lLoad: 0.3 },
      { s: 0.34, P: [0.18, 0.02, -0.21], hips: [8, 48, 0], chest: [18, 66, 0], rh: [0.3, -0.42, 1.06], re: [0.2, 1, -0.3], la: [-30, 46, 60, 0],
        rToe: 10, r: [0.38, 0.2], rLoad: 0.6, lToe: 14, l: [0.1, 0.22], lLoad: 0.4 },
      { s: 0.5, P: [0, 0, -0.14], hips: [6, 6, 0], chest: [14, 10, 0], rh: [0.3, 0.16, 0.96], la: [-6, 36, 60, 0],
        rToe: 12, r: [0.1, 0.2], rLoad: 0.5, lToe: 12, l: [0, 0.2], lLoad: 0.5 },
      { s: 0.7, P: [0, 0, -0.14], hips: [6, 0, 0], chest: [14, 0, 0], rh: [0.18, 0.38, 0.92], la: [0, 34, 56, 0] },
    ],
  },
  // Held low before the chest and pulled apart; it throws his arm up.
  sling: {
    ...ABOVE,
    keys: [
      { s: 0.045, P: STILL, hips: [8, -22, 0], chest: [18, -28, 2], lh: [0.5, 0.06, 1.14], le: [0, 1, -0.3], rh: [0.46, -0.08, 1.28], re: [0, 1, 0] },
      { s: 0.09, P: STILL, hips: [8, -30, 0], chest: [20, -44, 4], lh: [0.62, 0.08, 1.16], le: [0, 1, -0.3], rh: [0.28, 0.18, 1.32], re: [-0.3, 1, 0] },
      { s: 0.14, P: STILL, hips: [8, -36, 0], chest: [20, -56, 6], lh: [0.68, 0.08, 1.17], le: [0, 1, -0.3], rh: [0.02, 0.38, 1.34], re: [-1, 0.8, 0] }, // RELEASE
      { s: 0.172, P: STILL, hips: [3, -40, 0], chest: [6, -66, 12], lh: [0.5, 0.18, 1.5], le: [0, 1, -0.4], rh: [-0.2, 0.62, 1.3], re: [-0.6, 0.8, -0.6] },
      { s: 0.25, P: STILL, hips: [5, -36, 0], chest: [10, -60, 8], lh: [0.52, 0.16, 1.4], le: [0, 1, -0.5], rh: [-0.18, 0.64, 1.16], re: [-0.6, 0.8, -0.6] },
      { s: 0.4, P: STILL, hips: [7, -16, 0], chest: [15, -20, 1], lh: [0.42, 0.12, 1.12], rh: [0.12, 0.42, 1] },
    ],
  },
};

// ------------------------------------------------------------- Juno
// prettier-ignore
const JUNO = {
  // A lunge with a straight back: from the hip, and the other hand to the hip.
  // She stands still in it for a moment.
  knuckle: {
    hit: { by: "rh", up: 1.24 },
    keys: [
      { s: 0.036, P: [0.1, -0.04, -0.25], hips: [6, -24, 2], chest: [8, -44, 2], rh: [0.12, 0.32, 1.02], re: [-1, 0.2, 0], la: [66, 14, 26, 0], // LOAD
        rToe: 26, r: [-0.3, 0.16], rLoad: 0.6, lToe: 3, l: [0.56, 0.1], lLoad: 0.4 },
      { s: 0.072, P: [0.42, 0.05, -0.36], hips: [6, 14, 0], chest: [8, -8, 0], rh: [0.66, 0.28, 1.02], re: [-1, 0.2, -0.3], la: [16, 14, 90, 0], // drive
        rToe: 18, rPitch: 22, r: [-0.34, 0.17], rLoad: 0.4, lToe: 3, l: [0.86, 0.1], lLoad: 0.6 },
      { s: 0.1, P: [0.6, 0.16, -0.38], hips: [6, 48, -1], chest: [8, 52, -8], rh: [1.52, 0, 1.22], re: [-0.2, 0.4, -1], la: [-64, 8, 118, 0], // CONTACT
        rToe: 14, rPitch: 42, r: [-0.24, 0.08], rLoad: 0.2, lToe: 4, l: [0.98, 0.2], lLoad: 0.8 },
      { s: 0.13, P: [0.64, 0.17, -0.39], hips: [6, 52, -1], chest: [8, 60, -8], rh: [1.62, -0.02, 1.22], re: [-0.2, 0.4, -1], la: [-70, 6, 122, 0], // deep
        rToe: 14, rPitch: 46, r: [-0.2, 0.08], rLoad: 0.18, lToe: 4, l: [0.98, 0.2], lLoad: 0.82 },
      { s: 0.19, P: [0.62, 0.16, -0.38], hips: [6, 52, -1], chest: [7, 58, -7], rh: [1.54, -0.02, 1.24], re: [-0.2, 0.4, -1], la: [-68, 6, 120, 0] },
      { s: 0.26, P: [0.48, 0.1, -0.33], hips: [6, 32, 0], chest: [8, 26, 0], rh: [0.8, 0.1, 1.2], re: [-0.6, 0.6, -0.8], la: [-30, 20, 116, 0], // straight back
        rToe: 18, rPitch: 22, r: [-0.26, 0.16], rLoad: 0.35, lToe: 4, l: [0.82, 0.16], lLoad: 0.65 },
      { s: 0.44, P: [-0.04, 0, -0.17], hips: [6, -24, 0], chest: [10, -24, 0], rh: [0.32, 0.12, 1.36], la: LEAD, // stance
        rToe: 25, r: [-0.18, 0.13], rLoad: 0.46, lToe: 3, l: [0.24, 0.1], lLoad: 0.54 },
    ],
  },
  // Side on, the back of the fist: one line from hand to hand.
  knuckleBack: {
    hit: { by: "rh", up: 1.38 },
    keys: [
      { s: 0.045, P: [0.5, 0.08, -0.34], hips: [5, 52, -2], chest: [6, 86, -4], rh: [0.7, -0.3, 1.24], re: [1, 0.8, 0], la: [34, 10, 110, -20], // LOAD
        rToe: 14, rPitch: 16, r: [-0.3, 0.17], rLoad: 0.25, lToe: 5, l: [0.86, 0.1], lLoad: 0.75 },
      { s: 0.075, P: [0.54, 0.03, -0.32], hips: [5, 24, 0], chest: [5, 68, 0], rh: [1, -0.24, 1.33], re: [0.8, 1, 0], la: [-4, 40, 60, 0], // elbow first
        rToe: 18, rPitch: 12, r: [-0.22, 0.17], rLoad: 0.35, lToe: 5, l: [0.86, 0.1], lLoad: 0.65 },
      { s: 0.1, P: [0.6, -0.01, -0.32], hips: [4, -4, 1], chest: [4, 42, 2], rh: [1.56, 0.03, 1.38], re: [0.2, 1, -0.4], la: [-34, 66, 14, 0], // CONTACT
        rToe: 22, rPitch: 8, r: [-0.16, 0.17], rLoad: 0.42, lToe: 5, l: [0.86, 0.1], lLoad: 0.58 },
      { s: 0.13, P: [0.6, -0.02, -0.32], hips: [4, -14, 1], chest: [3, 24, 3], rh: [1.5, 0.4, 1.4], re: [0, 1, -0.5], la: [-38, 76, 8, 0] },
      { s: 0.19, P: [0.56, -0.02, -0.31], hips: [4, -20, 1], chest: [3, 10, 3], rh: [1.26, 0.72, 1.38], re: [-0.2, 1, -0.6], la: [-36, 78, 10, 0], // THROUGH
        rToe: 26, rPitch: 4, r: [-0.14, 0.17], rLoad: 0.5, lToe: 5, l: [0.82, 0.1], lLoad: 0.5 },
      { s: 0.28, P: [0.32, -0.01, -0.25], hips: [5, -22, 0], chest: [7, -14, 1], rh: [0.6, 0.42, 1.24], re: [-0.6, 0.8, -0.8], la: [-4, 50, 90, 0],
        rToe: 26, r: [-0.14, 0.15], rLoad: 0.5, lToe: 4, l: [0.54, 0.1], lLoad: 0.5 },
      { s: 0.44, P: [-0.04, 0, -0.17], hips: [6, -24, 0], chest: [10, -24, 0], rh: [0.32, 0.12, 1.36], la: LEAD, // stance
        rToe: 25, r: [-0.18, 0.13], rLoad: 0.46, lToe: 3, l: [0.24, 0.1], lLoad: 0.54 },
    ],
  },
  // From the ground: she sits on the right heel with the other leg long, and
  // rises into one line from the skate behind her to the fist above her.
  knuckleHeavy: {
    hit: FIST,
    out: LATE,
    charged: { ...GATHER, high: -0.05, hips: [-2, -6, 0], chest: [-6, -10, 2], rh: [-0.26, 0.04, 0] },
    keys: [
      { s: 0.08, P: [-0.1, -0.05, -0.3], hips: [10, -34, 3], chest: [18, -46, 6], rh: [-0.04, 0.38, 0.86], re: [-1, 0.4, 0], la: [40, 20, 50, 0], // sinks
        rToe: 28, r: [-0.18, 0.15], rLoad: 0.8, lToe: 3, l: [0.32, 0.1], lLoad: 0.2 },
      { s: 0.168, P: [-0.2, -0.09, -0.58], hips: [16, -46, 4], chest: [32, -78, 12], rh: [-0.52, 0.34, 0.6], re: [-1, 0.3, 0.4], la: [66, 40, 10, 0], // LOAD
        rToe: 34, rPitch: 18, r: [-0.22, 0.15], rLoad: 0.9, lToe: 3, lPitch: 0, l: [0.56, 0.1], lLoad: 0.1 },
      { s: 0.212, P: [0.08, -0.04, -0.52], hips: [16, -14, 2], chest: [32, -44, 7], rh: [-0.2, 0.42, 0.62], re: [-1, 0.4, 0.2], la: [50, 40, 30, 0],
        rToe: 22, rPitch: 26, r: [-0.28, 0.16], rLoad: 0.6, lToe: 4, l: [0.66, 0.1], lLoad: 0.4 },
      { s: 0.246, P: [0.36, 0.06, -0.38], hips: [12, 28, -1], chest: [27, 10, -2], rh: [0.52, 0.36, 0.86], re: [-1, 0.4, -0.3], la: [4, 40, 90, 0], // drive
        rToe: 14, rPitch: 36, r: [-0.22, 0.12], rLoad: 0.4, lToe: 5, l: [0.72, 0.15], lLoad: 0.6 },
      { s: 0.28, P: [0.54, 0.15, -0.22], hips: [10, 54, -3], chest: [19, 56, -13], rh: [1.48, 0, 1.34], re: [-0.2, 0.5, -1], la: [-60, 14, 110, 0], // CONTACT
        rToe: 10, rPitch: 54, r: [-0.12, 0.08], rLoad: 0.12, lToe: 8, l: [0.74, 0.19], lLoad: 0.88 },
      { s: 0.315, P: [0.6, 0.17, -0.1], hips: [12, 62, -3], chest: [12, 78, -13], rh: [1.5, -0.1, 1.74], re: [0, 0.5, -1], la: [-66, 20, 60, 0], // and up
        rToe: 10, rPitch: 62, r: [-0.3, 0.08, 0.12], lToe: 10, l: [0.7, 0.19], lLoad: 1 },
      { s: 0.36, P: [0.62, 0.17, -0.04], hips: [18, 64, -2], chest: [6, 86, -11], rh: [1.3, -0.12, 2.02], re: [0.2, 0.6, -0.8], la: [-56, 30, 26, 0], // one line
        rToe: 10, rPitch: 74, r: [-0.48, 0.08, 0.44], lToe: 10, l: [0.68, 0.19], lLoad: 1 },
      { s: 0.44, P: [0.62, 0.17, -0.03], hips: [21, 64, -1], chest: [5, 88, -9], rh: [1.24, -0.12, 2.06], re: [0.2, 0.6, -0.8], la: [-50, 36, 16, 0], // held
        rToe: 10, rPitch: 80, r: [-0.54, 0.08, 0.58], lToe: 10, l: [0.66, 0.19], lLoad: 1 },
      { s: 0.54, P: [0.46, 0.12, -0.14], hips: [12, 40, 0], chest: [14, 54, 0], rh: [0.92, -0.14, 1.64], re: [0, 0.8, -0.8], la: [-20, 44, 60, 0],
        rToe: 14, rPitch: 42, r: [-0.36, 0.1, 0.2], lToe: 7, l: [0.54, 0.17], lLoad: 1 },
      { s: 0.66, P: [0.18, 0.04, -0.3], hips: [8, -4, 0], chest: [18, 0, 0], rh: [0.5, 0, 1.2], la: [0, 40, 110, 0], // sinks into the landing
        rToe: 22, rPitch: 6, r: [-0.18, 0.14], rLoad: 0.45, lToe: 4, l: [0.4, 0.13], lLoad: 0.55 },
      { s: 0.82, P: [-0.04, 0, -0.17], hips: [6, -24, 0], chest: [10, -24, 0], rh: [0.32, 0.12, 1.36], la: LEAD, // stance
        rToe: 25, r: [-0.18, 0.13], rLoad: 0.46, lToe: 3, l: [0.24, 0.1], lLoad: 0.54 },
    ],
  },
  // A flick from the hip, side-on, and the arm stays where it has sent it: one
  // line from the rear skate to the fingers.
  toss: {
    out: { ...AFTER, leg: 3.4, hips: 3.5, root: 3.5, chest: 3.7 },
    lead: 0,
    keys: [
      { s: 0.033, P: [0.24, 0.1, -0.26], hips: [4, 50, -2], chest: [5, 46, -6], rh: [0.94, 0.08, 1.18], re: [-0.2, 0.4, -1], la: [-60, 24, 26, 0], // RELEASE
        rToe: 14, rPitch: 14, r: [-0.24, 0.09], rLoad: 0.25, lToe: 8, l: [0.56, 0.16], lLoad: 0.75 },
      { s: 0.075, P: [0.38, 0.14, -0.33], hips: [3, 64, -2], chest: [3, 74, -7], rh: [1.06, 0.08, 1.38], re: [0, 0.6, -1], la: [-74, 34, 8, 0],
        rToe: 14, rPitch: 20, r: [-0.18, 0.08], rLoad: 0.2, lToe: 8, l: [0.68, 0.18], lLoad: 0.8 },
      { s: 0.14, P: [0.41, 0.14, -0.34], hips: [3, 66, -2], chest: [2, 80, -6], rh: [1.05, 0.1, 1.44], re: [0, 0.6, -1], la: [-76, 38, 4, 0], // stands
        rToe: 14, rPitch: 22, r: [-0.16, 0.08], rLoad: 0.18, lToe: 8, l: [0.69, 0.18], lLoad: 0.82 },
      { s: 0.24, P: [0.38, 0.13, -0.32], hips: [3, 62, -2], chest: [3, 76, -5], rh: [1, 0.12, 1.42], re: [0, 0.6, -1], la: [-74, 38, 8, 0],
        rToe: 14, rPitch: 20, r: [-0.16, 0.08], rLoad: 0.2, lToe: 8, l: [0.64, 0.17], lLoad: 0.8 },
      { s: 0.38, P: [0.16, 0.05, -0.2], hips: [5, 26, 0], chest: [8, 34, -2], rh: [0.6, 0.26, 1.18], re: [-0.2, 0.8, -0.8], la: [-46, 34, 30, 0],
        rToe: 14, r: [-0.12, 0.1], rLoad: 0.45, lToe: 8, l: [0.32, 0.13], lLoad: 0.55 },
      { s: 0.54, P: [0, 0, -0.13], hips: [5, 0, 0], chest: [12, 2, 0], rh: [0.24, 0.32, 1], la: [-10, 28, 50, 0],
        rToe: 14, r: [-0.06, 0.12], rLoad: 0.5, lToe: 8, l: [0.12, 0.12], lLoad: 0.5 },
      { s: 0.68, P: [0, 0, -0.13], hips: [5, 0, 0], chest: [12, 0, 0], rh: [0.18, 0.3, 0.98], la: [0, 26, 52, 0] },
    ],
  },
  // An archer: upright, side-on, drawn past the ear, and nothing moves but the
  // right hand, straight back.
  sling: {
    ...ABOVE,
    out: { hips: 2.5, chest: 2.6, head: 2.4, arms: 2.7 },
    keys: [
      { s: 0.045, P: STILL, hips: [3, -44, 0], chest: [2, -62, 0], lh: [0.76, 0.02, 1.34], le: [0, 0.6, -1], rh: [0.56, -0.04, 1.46], re: [0, 1, 0.5] },
      { s: 0.09, P: STILL, hips: [2, -52, 0], chest: [0, -80, 0], lh: [0.82, 0.03, 1.37], le: [0, 0.6, -1], rh: [0.2, 0.06, 1.53], re: [-1, 0.6, 0.5] },
      { s: 0.14, P: STILL, hips: [2, -56, 0], chest: [-2, -88, 0], lh: [0.84, 0.03, 1.38], le: [0, 0.6, -1], rh: [-0.13, 0.12, 1.57], re: [-1, 0.2, 0.4] }, // RELEASE
      { s: 0.17, P: STILL, hips: [2, -57, 0], chest: [-3, -92, 1], lh: [0.82, 0.03, 1.41], le: [0, 0.6, -1], rh: [-0.46, 0.14, 1.6], re: [-0.6, 0.6, -0.8] },
      { s: 0.27, P: STILL, hips: [2, -54, 0], chest: [-2, -88, 1], lh: [0.8, 0.04, 1.38], le: [0, 0.6, -1], rh: [-0.56, 0.2, 1.52], re: [-0.4, 0.6, -0.8] },
      { s: 0.44, P: STILL, hips: [4, -22, 0], chest: [8, -30, 0], lh: [0.46, 0.08, 1.2], rh: [0, 0.32, 1.06] },
    ],
  },
};

// ------------------------------------------------------------- Vale
// prettier-ignore
const VALE = {
  // Leaps in: the right leg kicks back in the air as the fist goes.
  knuckle: {
    hit: { by: "rh", up: 1.42 },
    keys: [
      { s: 0.036, P: [0.06, -0.03, -0.22], hips: [6, -22, 2], chest: [8, -40, 8], rh: [-0.02, 0.52, 1.18], re: [-0.8, 0.8, 0], la: [60, 40, 40, 0], // LOAD
        rToe: 24, r: [-0.08, 0.2, 0.05], lToe: 8, l: [0.32, 0.14], lLoad: 1 },
      { s: 0.072, P: [0.36, 0.08, -0.08], hips: [10, 14, -1], chest: [14, -6, -2], rh: [0.52, 0.6, 1.46], re: [-0.5, 1, 0.1], la: [30, 54, 50, 0], // takes off
        rToe: 16, rPitch: 46, r: [-0.16, 0.25, 0.22], lToe: 10, lPitch: 38, l: [0.34, 0.18], lLoad: 1 },
      { s: 0.1, P: [0.62, 0.18, -0.01], hips: [14, 44, -6], chest: [23, 48, -23], rh: [1.56, 0.02, 1.44], re: [-0.3, 1, -0.2], la: [-46, 52, 34, 0], // CONTACT
        rToe: 10, rPitch: 74, r: [-0.4, 0.2, 0.48], lToe: 12, lPitch: 44, l: [0.52, 0.22, 0.07] },
      { s: 0.13, P: [0.74, 0.2, -0.02], hips: [15, 54, -6], chest: [29, 70, -20], rh: [1.62, -0.24, 1.28], re: [-0.1, 1, 0], la: [-54, 60, 26, 0],
        rToe: 10, rPitch: 84, r: [-0.36, 0.24, 0.6], lToe: 12, lPitch: 14, l: [0.76, 0.24, 0.05] },
      { s: 0.17, P: [0.74, 0.2, -0.13], hips: [12, 58, -4], chest: [28, 86, -15], rh: [1.2, -0.56, 1.06], re: [0.2, 1, 0], la: [-48, 66, 26, 0], // lands on the left
        rToe: 14, rPitch: 80, r: [-0.24, 0.36, 0.54], lToe: 12, l: [0.84, 0.25], lLoad: 1 },
      { s: 0.24, P: [0.58, 0.15, -0.25], hips: [9, 48, -2], chest: [24, 76, -8], rh: [0.86, -0.54, 1], re: [0.2, 1, -0.3], la: [-30, 62, 44, 0],
        rToe: 18, rPitch: 50, r: [-0.16, 0.32, 0.26], lToe: 10, l: [0.72, 0.22], lLoad: 1 },
      { s: 0.34, P: [0.28, 0.07, -0.18], hips: [7, 12, 0], chest: [17, 24, -2], rh: [0.56, -0.2, 1.06], la: [4, 48, 80, 0],
        rToe: 22, rPitch: 10, r: [-0.12, 0.22, 0.02], lToe: 8, l: [0.46, 0.18], lLoad: 0.9 },
      { s: 0.5, P: [-0.04, 0, -0.11], hips: [5, -22, 0], chest: [11, -20, 2], rh: [0.34, 0.2, 1.12], la: [14, 38, 90, 0], // stance
        rToe: 24, r: [-0.14, 0.17], rLoad: 0.5, lToe: 8, l: [0.22, 0.14], lLoad: 0.5 },
    ],
  },
  // A slap with the back of the hand, leaning away from it; the arm flies on.
  knuckleBack: {
    hit: { by: "rh", up: 1.42 },
    keys: [
      { s: 0.045, P: [0.52, 0.09, -0.2], hips: [6, 48, -2], chest: [11, 90, -8], rh: [0.64, -0.5, 1.08], re: [1, 0.5, 0.2], la: [-24, 44, 60, 0], // LOAD
        rToe: 14, rPitch: 20, r: [0, 0.22, 0.04], lToe: 12, l: [0.74, 0.14], lLoad: 1 },
      { s: 0.075, P: [0.54, 0.02, -0.18], hips: [3, 14, 1], chest: [2, 64, 3], rh: [1.02, -0.34, 1.28], re: [0.9, 1, 0.2], la: [-34, 40, 60, 0], // elbow first
        rToe: 18, rPitch: 8, r: [0.16, 0.22, 0.03], lToe: 10, l: [0.72, 0.14], lLoad: 1 },
      { s: 0.1, P: [0.55, -0.03, -0.17], hips: [0, -14, 3], chest: [-6, 34, 11], rh: [1.52, 0.02, 1.42], re: [0.2, 1, -0.2], la: [-40, 34, 70, 0], // CONTACT
        rToe: 22, r: [0.3, 0.22], rLoad: 0.5, lToe: 8, lPitch: 10, l: [0.68, 0.14], lLoad: 0.5 },
      { s: 0.13, P: [0.54, -0.06, -0.16], hips: [-2, -28, 4], chest: [-9, 0, 16], rh: [1.26, 0.64, 1.6], re: [0, 1, -0.4], la: [-40, 30, 74, 0] },
      { s: 0.18, P: [0.48, -0.07, -0.15], hips: [-2, -38, 4], chest: [-8, -34, 16], rh: [0.66, 1, 1.66], re: [-0.3, 0.8, -0.7], la: [-34, 30, 76, 0], // THROUGH
        rToe: 26, r: [0.28, 0.22], rLoad: 0.6, lToe: 8, lPitch: 16, l: [0.62, 0.15], lLoad: 0.4 },
      { s: 0.28, P: [0.26, -0.03, -0.14], hips: [2, -34, 2], chest: [2, -42, 8], rh: [0.26, 0.84, 1.3], re: [-0.5, 0.8, -0.8], la: [-10, 36, 84, 0],
        rToe: 26, r: [0.08, 0.2], rLoad: 0.55, lToe: 8, lPitch: 4, l: [0.46, 0.14], lLoad: 0.45 },
      { s: 0.46, P: [-0.04, 0, -0.11], hips: [5, -22, 0], chest: [11, -20, 2], rh: [0.34, 0.2, 1.12], la: [14, 38, 90, 0], // stance
        rToe: 24, r: [-0.14, 0.17], rLoad: 0.5, lToe: 8, l: [0.22, 0.14], lLoad: 0.5 },
    ],
  },
  // He turns away from him, looks back over the shoulder, and round comes the
  // fist, back first and with a long arm. All of it as seen from the ground.
  knuckleHeavy: {
    hit: { by: "rh", up: 1.42 },
    out: LATE,
    charged: { high: -0.1, fwd: 0.2, hips: [2, 6, 0], chest: [8, 14, 4], rh: [0.1, 0, 0], r: [0, 0, 0.08] },
    keys: [
      { s: 0.045, turn: 4, P: [0.02, 0.03, -0.15], hips: [4, 8, 0], chest: [8, 32, -5], rh: [0.44, -0.12, 1.14], la: [16, 40, 80, 0], // the other way first
        rToe: 14, r: [-0.12, 0.17], rLoad: 0.35, lToe: 8, l: [0.28, 0.14], lLoad: 0.65 },
      { s: 0.105, turn: -84, P: [0.14, 0.02, -0.2], hips: [6, -104, 2], chest: [10, -70, 6], rh: [0.36, 0.12, 1.2], la: [24, 26, 100, 0], // away
        rToe: 0, rPitch: 20, r: [-0.02, 0.2, 0.06], lToe: 8, l: [0.4, 0.03], lLoad: 1 },
      { s: 0.168, turn: -196, P: [0.3, 0.05, -0.26], hips: [7, -214, 1], chest: [20, -182, 8], rh: [0.08, 0, 1.2], la: [30, 22, 110, 0], // LOAD, his back to him
        rToe: 0, rPitch: 24, r: [0.46, -0.12, 0.16], lToe: 8, l: [0.4, 0.04], lLoad: 1 },
      { s: 0.212, turn: -236, P: [0.42, 0.07, -0.26], hips: [6, -262, -1], chest: [18, -226, 3], rh: [0.34, 0.02, 1.26], re: [1, 0, 0.2], la: [10, 50, 80, 0],
        rToe: 0, rPitch: 4, r: [0.78, 0.02, 0.09], lToe: 8, l: [0.4, 0.05], lLoad: 1 },
      { s: 0.246, turn: -264, P: [0.54, 0.1, -0.25], hips: [4, -296, -2], chest: [12, -258, -5], rh: [0.86, -0.12, 1.34], re: [1, 0.3, 0.2], la: [0, 74, 40, 0], // steps, elbow first
        rToe: 0, r: [0.98, 0.12], rLoad: 0.45, lToe: 8, lPitch: 20, l: [0.36, 0.06], lLoad: 0.55 },
      { s: 0.28, turn: -290, P: [0.64, 0.13, -0.22], hips: [2, -322, -4], chest: [2, -288, -14], rh: [1.66, 0.02, 1.44], re: [0.3, 0.6, -0.6], la: [-6, 88, 14, 0], // CONTACT
        rToe: 0, r: [1, 0.16], rLoad: 0.6, lToe: 8, lPitch: 44, l: [0.24, 0.1], lLoad: 0.4 },
      { s: 0.31, turn: -314, P: [0.68, 0.12, -0.19], hips: [-2, -340, 2], chest: [-4, -318, -2], rh: [1.56, 0.56, 1.52], re: [0, 1, -0.5], la: [-14, 90, 14, 0],
        rToe: 0, r: [1, 0.16], rLoad: 0.8, lToe: 8, lPitch: 58, l: [0.14, 0.14, 0.08] },
      { s: 0.36, turn: -342, P: [0.68, 0.08, -0.16], hips: [-3, -360, 5], chest: [-8, -356, 14], rh: [1.06, 1, 1.62], re: [-0.3, 1, -0.5], la: [-24, 84, 20, 0], // it flies on
        rToe: 0, r: [0.94, 0.16], rLoad: 1, lToe: 8, lPitch: 72, l: [0.12, 0.26, 0.34] },
      { s: 0.45, turn: -364, P: [0.58, 0.02, -0.16], hips: [1, -378, 2], chest: [-3, -396, 14], rh: [0.48, 1.02, 1.44], re: [-0.5, 1, -0.6], la: [-26, 72, 34, 0], // THROUGH
        rToe: 0, r: [0.72, 0.16], rLoad: 1, lToe: 8, lPitch: 54, l: [0.18, 0.26, 0.28] },
      { s: 0.58, turn: -362, P: [0.24, -0.01, -0.16], hips: [4, -380, 0], chest: [8, -394, 4], rh: [0.28, 0.62, 1.16], la: [0, 52, 70, 0],
        rToe: 16, r: [0.28, 0.17], rLoad: 0.75, lToe: 8, lPitch: 10, l: [0.26, 0.15], lLoad: 0.25 },
      { s: 0.78, turn: -360, P: [-0.04, 0, -0.11], hips: [5, -382, 0], chest: [11, -380, 2], rh: [0.34, 0.2, 1.12], la: [14, 38, 90, 0], // stance
        rToe: 24, r: [-0.14, 0.17], rLoad: 0.5, lToe: 8, l: [0.22, 0.14], lLoad: 0.5 },
    ].map(ground),
  },
  // With the back of the hand from his left hip: the arm opens, he leans away
  // from it and lets it go as if it did not matter.
  toss: {
    out: AFTER,
    lead: 0,
    keys: [
      { s: 0.033, P: [0.16, 0.04, -0.13], hips: [3, 2, 1], chest: [6, 26, 3], rh: [0.86, -0.06, 1.2], re: [0.4, 1, 0], la: [-16, 34, 80, 0], // RELEASE
        rToe: 16, r: [-0.06, 0.2], rLoad: 0.4, lToe: 8, l: [0.38, 0.14], lLoad: 0.6 },
      { s: 0.075, P: [0.18, 0, -0.13], hips: [-2, -26, 3], chest: [-4, -24, 12], rh: [0.72, 0.62, 1.38], re: [0, 1, -0.5], la: [-24, 50, 56, 0], // opens
        rToe: 24, r: [0.06, 0.22], rLoad: 0.8, lToe: 8, lPitch: 14, l: [0.4, 0.14], lLoad: 0.2 },
      { s: 0.135, P: [0.12, -0.05, -0.12], hips: [-6, -48, 4], chest: [-13, -62, 17], rh: [0, 0.96, 1.62], re: [-0.5, 0.8, -0.8], la: [-18, 62, 40, 0], // leans back
        rToe: 28, r: [0.06, 0.22], rLoad: 1, lToe: 6, lPitch: -10, l: [0.5, 0.12, 0.2] },
      { s: 0.21, P: [0.08, -0.06, -0.12], hips: [-6, -52, 4], chest: [-14, -72, 17], rh: [-0.2, 0.9, 1.66], re: [-0.5, 0.8, -0.8], la: [-14, 60, 44, 0],
        rToe: 28, r: [0.04, 0.22], rLoad: 1, lToe: 6, lPitch: -12, l: [0.52, 0.12, 0.24] },
      { s: 0.33, P: [0.04, -0.03, -0.12], hips: [0, -30, 1], chest: [0, -40, 6], rh: [0.02, 0.76, 1.32], re: [-0.5, 0.8, -0.8], la: [-6, 44, 60, 0],
        rToe: 24, r: [0, 0.2], rLoad: 1, lToe: 8, lPitch: 0, l: [0.32, 0.14, 0.06] },
      { s: 0.5, P: [0, 0, -0.12], hips: [5, -2, 0], chest: [10, -4, 0], rh: [0.2, 0.46, 1.02], la: [0, 38, 60, 0],
        rToe: 18, r: [-0.04, 0.17], rLoad: 0.5, lToe: 10, l: [0.14, 0.15], lLoad: 0.5 },
      { s: 0.68, P: [0, 0, -0.12], hips: [5, 0, 0], chest: [12, 0, 0], rh: [0.18, 0.4, 0.96], la: [0, 38, 54, 0] },
    ],
  },
  // Held flat, leaning back from it; the right hand flicks off over his head.
  sling: {
    ...ABOVE,
    keys: [
      { s: 0.045, P: STILL, hips: [0, -26, 2], chest: [2, -34, 4], lh: [0.6, 0.12, 1.3], le: [0, 1, -0.2], lw: [0, 0, 8], rh: [0.46, -0.06, 1.38], re: [0, 1, -0.2] },
      { s: 0.09, P: STILL, hips: [-2, -34, 3], chest: [-5, -48, 9], lh: [0.74, 0.14, 1.36], le: [0, 1, -0.2], lw: [0, 0, 14], rh: [0.2, 0.18, 1.4], re: [-0.2, 1, -0.5] },
      { s: 0.14, P: STILL, hips: [-4, -40, 4], chest: [-11, -58, 13], lh: [0.78, 0.15, 1.38], le: [0, 1, -0.2], lw: [0, 0, 16], rh: [-0.08, 0.32, 1.4], re: [-0.6, 0.8, -0.6] }, // RELEASE
      { s: 0.172, P: STILL, hips: [-5, -42, 4], chest: [-14, -64, 16], lh: [0.68, 0.24, 1.56], le: [0, 1, -0.2], lw: [0, 0, 6], rh: [-0.24, 0.5, 1.72], re: [-0.4, 1, -0.4] },
      { s: 0.25, P: STILL, hips: [-3, -38, 3], chest: [-8, -56, 12], lh: [0.62, 0.22, 1.48], le: [0, 1, -0.3], lw: [0, 0, 0], rh: [-0.26, 0.6, 1.84], re: [-0.3, 1, -0.4] },
      { s: 0.4, P: STILL, hips: [3, -16, 1], chest: [6, -20, 2], lh: [0.44, 0.16, 1.2], lw: [0, 0, 0], rh: [0.04, 0.46, 1.16] },
    ],
  },
};
const OWN = [{}, BO, JUNO, VALE];

// What skater `who` does with one hand, before the arms are worked out.
export const oneHanded = (who) =>
  Object.fromEntries(
    Object.entries(BLOWS).map(([id, def]) => [
      id,
      { ...def, ...(OWN[who] || {})[id] },
    ]),
  );
