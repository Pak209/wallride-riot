// Every blow with the body; armed.js has those with a weapon, carry.js throws,
// power-ups and how weapons are carried. AUTHORING.md explains the keys. All
// places are metres from the skater's own spot on the ground, on Kiri's body:
// ahead, out to the side, up. The one who is hit stands about 1.8 ahead; the fist
// or skate named by `hit` finds him by itself, and takes the hips along. `gives`
// says how far the place it hits goes back in the picture in which it lands, or
// comes nearer if he folds round the blow (below 0).
//
// A blow needs no key for where it starts: it begins wherever the body is.
import { ANIM } from "../core/config.js";
import { MOVES } from "../combat/moves.js";
import { armed } from "./armed.js";
import { GATHER } from "./arms.js";
import { homeward } from "./carry.js";
import { C, STAND, clip, flipped, play, add } from "./clip.js";
import { sin, cos, clamp, max, smooth } from "../core/math.js";

// Hips turn before the chest and the chest before the fist: that is in the keys.

// When each part goes back to skating, in beats: 2 is the end of the blow, 3 the
// end of the recovery. The legs first, the hands last.
const OUT = {
    leg: 2.25,
    hips: 2.35,
    root: 2.35,
    chest: 2.4,
    head: 2.3,
    arms: 2.94,
  },
  // A body that goes right round is let go when it is nearly there.
  ROUND = { ...OUT, leg: 2.6, hips: 2.7, root: 2.7, chest: 2.7 },
  AIR = { leg: 2.3, hips: 2.4, root: 2.5, chest: 2.4, arms: 2.94 },
  // Up at somebody who hangs in the air: the legs are his until he is down again.
  HOP = { leg: 2.8, hips: 2.8, root: 2.8, chest: 2.7, head: 2.3, arms: 2.94 };

const CLIPS = {
  // Jab. The rear skate pushes out to the side, as skates do, and throws the
  // body over the front one; it slips to the right of its own fist, so that the
  // arm can be seen from behind. Nothing is wound up.
  light1: {
    hit: { by: "lh", up: 1.42 },
    out: OUT,
    // prettier-ignore
    keys: [
      { s: 0.02, P: [0.06, -0.06, -0.18], hips: [8, -24, 3], chest: [16, -30, 6], ra: [84, 17, 115, -54], rh: [0.34, 0.16, 1.4], la: [-35, 39, 122, 64], lh: [0.5, 0.22, 1.24], // bite
        rToe: 35, r: [-0.2, 0.26], rLoad: 0.66, lToe: 5, l: [0.34, 0.12], lLoad: 0.34 },
      { s: 0.045, P: [0.29, -0.11, -0.21], hips: [9, -40, 5], chest: [17, -52, 12], ra: [100, -4, 108, -59], rh: [0.56, 0.18, 1.4], la: [-34, 30, 111, 104], lh: [0.8, 0.2, 1.3], // drive
        rToe: 42, rPitch: 10, r: [-0.16, 0.32], rLoad: 0.5, lToe: 5, l: [0.64, 0.1], lLoad: 0.5 },
      { s: 0.07, P: [0.56, -0.15, -0.21], hips: [10, -48, 7], chest: [19, -66, 16], ra: [104, -15, 132, -61], rh: [0.7, 0.14, 1.38], la: [12, 109, 20, 64], lh: [1.4, 0.01, 1.4], // CONTACT
        rToe: 46, rPitch: 26, r: [-0.08, 0.38], rLoad: 0.3, lToe: 5, l: [0.88, 0.08], lLoad: 0.7 },
      { s: 0.1, P: [0.59, -0.16, -0.24], hips: [10, -50, 7], chest: [22, -74, 19], ra: [118, -21, 136, -51], rh: [0.7, 0.12, 1.37], la: [38, 118, 20, 41], lh: [1.57, 0.02, 1.44], // deep
        rToe: 46, rPitch: 30, r: [-0.02, 0.38], rLoad: 0.2, lToe: 5, l: [0.92, 0.08], lLoad: 0.8 },
      { s: 0.15, P: [0.56, -0.12, -0.24], hips: [10, -46, 6], chest: [21, -66, 15], ra: [103, -6, 135, -52], rh: [0.7, 0.14, 1.38], la: [41, 112, 36, 27], lh: [1.36, 0.06, 1.41], // through
        rToe: 40, rPitch: 18, r: [0.04, 0.33], rLoad: 0.4, lToe: 5, l: [0.86, 0.1], lLoad: 0.6 },
      { s: 0.22, P: [0.26, -0.02, -0.18], hips: [8, -30, 0], chest: [17, -28, 2], ra: [66, 16, 119, -34], rh: [0.54, 0.16, 1.42], la: [52, 50, 101, -2], lh: [0.8, 0.12, 1.36], // back
        rToe: 30, rPitch: 6, r: [-0.02, 0.24], rLoad: 0.48, lToe: 5, l: [0.56, 0.12], lLoad: 0.52 },
      { s: 0.38, P: [-0.05, 0, -0.14], hips: [6, -25, 0], chest: [14, -20, 0], ra: [64, 10, 103, -33], rh: [0.31, 0.13, 1.44], la: [59, 32, 97, -18], lh: [0.45, 0.08, 1.4], // stance
        rToe: 25, r: [-0.18, 0.2], rLoad: 0.45, lToe: 5, l: [0.22, 0.14], lLoad: 0.55 },
    ],
  },
  // Cross. The rear skate pushes out to the side, the hip comes round, the
  // shoulder follows and the left hand is pulled back. The body is thrown to the
  // left of its own fist, the other way from the jab.
  light2: {
    hit: { by: "rh", up: 1.38, gives: 0 },
    out: OUT,
    // prettier-ignore
    keys: [
      { s: 0.03, P: [0.46, 0, -0.23], hips: [9, -2, 1], chest: [20, -26, 4], ra: [116, 94, 114, -69], rh: [0.66, 0.4, 1.42], la: [44, 40, 88, -6], lh: [1.06, 0.11, 1.15], // bite
        rToe: 36, rPitch: 20, r: [0, 0.34], rLoad: 0.56, lToe: 5, l: [0.82, 0.12], lLoad: 0.44 },
      { s: 0.055, P: [0.52, 0.09, -0.24], hips: [9, 32, -4], chest: [19, 26, -8], ra: [90, 123, 91, -44], rh: [0.98, 0.3, 1.44], la: [4, 40, 112, -8], lhw: 0, // drive
        rToe: 44, rPitch: 32, r: [-0.02, 0.37], rLoad: 0.38, lToe: 7, l: [0.84, 0.15], lLoad: 0.62 },
      { s: 0.075, P: [0.62, 0.13, -0.22], hips: [10, 50, -7], chest: [20, 56, -13], ra: [-1, 106, 35, 49], rh: [1.44, 0.02, 1.35], la: [-30, 26, 116, 0], // CONTACT
        rToe: 30, rPitch: 44, r: [0.06, 0.38], rLoad: 0.22, lToe: 10, l: [0.9, 0.18], lLoad: 0.78 },
      { s: 0.105, P: [0.68, 0.17, -0.25], hips: [10, 56, -7], chest: [23, 76, -16], ra: [9, 119, 20, 34], rh: [1.58, -0.2, 1.3], la: [-38, 26, 112, 0], // deep
        rToe: 24, rPitch: 47, r: [0.11, 0.38], rLoad: 0.15, lToe: 12, l: [0.92, 0.18], lLoad: 0.85 },
      { s: 0.145, P: [0.63, 0.14, -0.24], hips: [9, 56, -5], chest: [24, 86, -14], ra: [103, 106, 88, -78], rh: [1.3, -0.4, 1.06], la: [-36, 28, 108, 0], // through
        rToe: 24, rPitch: 38, r: [0.14, 0.34], rLoad: 0.15, lToe: 11, l: [0.9, 0.16], lLoad: 0.85 },
      { s: 0.24, P: [0.28, 0.05, -0.18], hips: [8, 20, 0], chest: [18, 32, -4], ra: [35, 52, 99, -18], rh: [0.82, -0.02, 1.16], la: [-4, 38, 110, -10], // back
        rToe: 26, rPitch: 15, r: [0.02, 0.25], rLoad: 0.4, lToe: 5, l: [0.56, 0.13], lLoad: 0.6 },
      { s: 0.4, P: [-0.05, 0, -0.14], hips: [6, -25, 0], chest: [14, -20, 0], ra: [64, 10, 103, -33], rh: [0.31, 0.13, 1.44], la: [12, 34, 118, -8], // stance
        rToe: 25, r: [-0.18, 0.2], rLoad: 0.45, lToe: 5, l: [0.22, 0.14], lLoad: 0.55 },
    ],
  },
  // Roundhouse, turning on from the cross. The hips stay left of the line and
  // the trunk goes down to the left, the arms fly out: from behind the leg is
  // seen past her, and she is a star, not a post. Lands wide, then closes.
  light3Kiri: {
    hit: { by: "r", gives: -0.1 },
    out: ROUND,
    // prettier-ignore
    keys: [
      { s: 0.05, P: [0.25, -0.39, -0.2], turn: 76, hips: [9, 0, 2], chest: [25, -4, 0], ra: [24, 26, 92, 0], rh: [0.68, 0.72, 1.05], la: [72, 16, 86, -20], lh: [0.8, -0.27, 1.31], // chamber
        rToe: 8, rKnee: 23, r: [-0.38, 0.53, 0.72], lToe: 8, l: [0.27, -0.51] },
      { s: 0.1, P: [0.12, -0.6, -0.09], turn: 98, hips: [16, 0, -12], chest: [41, -26, -16], ra: [-40, 48, 24, 0], rhw: 0, la: [120, 24, 34, 0], lhw: 0, // CONTACT
        rToe: 8, r: [-0.23, 1.62, 1.34], lToe: 8, lPitch: 8, l: [0.07, -0.51] },
      { s: 0.13, P: [-0.19, -0.54, -0.1], turn: 130, hips: [16, 0, 3], chest: [39, -24, 9], ra: [-34, 42, 32, 0], la: [112, 30, 44, 0], // deep
        rToe: 8, rKnee: 14, r: [-0.44, 1.49, 1.28], lToe: 8, lPitch: 8, l: [-0.2, -0.46] },
      { s: 0.17, P: [-0.43, -0.15, -0.13], turn: 174, hips: [1, 0, 6], chest: [-3, -12, 14], ra: [8, 58, 54, -10], la: [54, 54, 56, -10], // past
        rToe: 8, r: [-0.64, 1.03, 0.92], lToe: 8, l: [-0.45, -0.15] },
      { s: 0.26, P: [0.02, 0.22, -0.24], turn: 266, hips: [5, 0, -8], chest: [10, -4, -25], ra: [6, 60, 62, -10], la: [30, 66, 58, -10], // lands wide
        rToe: 8, rPitch: 16, r: [0.22, 0.25], rLoad: 0.4, lToe: 8, l: [-0.05, 0.46], lLoad: 0.6 },
      { s: 0.37, P: [0.06, 0.07, -0.14], turn: 338, hips: [5, 0, -4], chest: [11, 10, -9], ra: [22, 30, 112, -14], la: [38, 34, 104, -16], // round
        rToe: 8, rPitch: 14, r: [-0.13, 0.27], rLoad: 0.3, lToe: 8, l: [0.19, 0.23], lLoad: 0.7 },
      { s: 0.54, P: [-0.05, -0.02, -0.13], turn: 335, hips: [5, 0, -3], chest: [13, 4, -6], ra: [8, 28, 136, -10], la: [30, 36, 116, -15], // stance
        rToe: 8, r: [-0.09, 0.19], rLoad: 0.45, lToe: 8, l: [0.15, 0.2], lLoad: 0.55 },
    ],
  },
  // Bo swings his whole arm back out of the cross, like a gate: the right leg
  // steps through, the trunk unwinds to the right, the forearm sweeps him away.
  light3Bo: {
    hit: { by: "rh", up: 1.36, gives: -0.05 },
    out: OUT,
    // prettier-ignore
    keys: [
      { s: 0.05, P: [0.46, 0.13, -0.34], hips: [12, 46, -4], chest: [32, 80, -12], ra: [117, 2, 95, -130], rh: [0.62, -0.42, 0.98], la: [-22, 44, 90, 0], lh: [0.14, 0.41, 0.96], // load, the cross has wound him up
        rToe: 30, r: [0.16, 0.34, 0.14], lToe: 10, l: [0.8, 0.2] },
      { s: 0.092, P: [0.62, 0.06, -0.33], hips: [14, 6, 2], chest: [32, 42, 0], ra: [109, -42, 20, -133], rh: [0.98, -0.5, 1.12], la: [0, 46, 80, 0], lhw: 0, // drive
        rToe: 14, r: [0.78, 0.3, 0.08], lToe: 22, lPitch: 14, l: [0.56, 0.26] },
      { s: 0.13, P: [0.92, -0.03, -0.26], hips: [13, -20, 5], chest: [26, 14, 8], ra: [140, 20, 81, -105], rh: [1.46, 0.08, 1.36], la: [-10, 56, 66, 0], // CONTACT
        rToe: 8, r: [1.24, 0.26], rLoad: 0.72, lToe: 44, lPitch: 34, l: [0.3, 0.4], lLoad: 0.28 },
      { s: 0.165, P: [1, -0.07, -0.27], hips: [14, -44, 7], chest: [24, -52, 16], ra: [109, 33, 74, -46], rh: [1.32, 0.62, 1.46], la: [6, 52, 72, 0], // deep
        rToe: 8, r: [1.3, 0.26], rLoad: 0.84, lToe: 26, lPitch: 42, l: [0.38, 0.4], lLoad: 0.16 },
      { s: 0.225, P: [0.96, -0.09, -0.27], hips: [13, -50, 6], chest: [22, -80, 13], ra: [86, 35, 20, 13], rh: [0.7, 0.86, 1.36], la: [24, 44, 84, 0], // through
        rToe: 8, r: [1.24, 0.26], rLoad: 0.84, lToe: 26, lPitch: 34, l: [0.44, 0.36], lLoad: 0.16 },
      { s: 0.36, P: [0.42, -0.03, -0.24], hips: [10, -14, 1], chest: [22, -30, 4], ra: [-38, 5, 121, 60], rh: [0.36, 0.56, 1.22], la: [30, 38, 100, -6], // back
        rToe: 6, r: [0.66, 0.24], rLoad: 0.6, lToe: 26, lPitch: 10, l: [0.18, 0.28], lLoad: 0.4 },
      { s: 0.56, P: [0, 0, -0.16], hips: [7, 18, 0], chest: [16, 12, 0], ra: [31, 34, 117, -16], rh: [0.44, 0.16, 1.38], la: [32, 36, 108, -8], // stance, right skate in front
        rToe: 5, r: [0.22, 0.22], rLoad: 0.55, lToe: 25, l: [-0.16, 0.24], lLoad: 0.45 },
    ],
  },
  // Low sweep: down on the left leg with the left hand at the ground and the
  // right one high, the other leg long. She stays low for the landing, right leg
  // out to the side, and rises out of it with a straight back.
  light3Juno: {
    hit: { by: "r", gives: -0.28, far: 3.9 },
    out: ROUND,
    // prettier-ignore
    keys: [
      { s: 0.055, P: [0.27, -0.41, -0.38], turn: 68, hips: [17, 0, -5], chest: [42, -6, -15], ra: [-20, 60, 50, 0], rh: [0.42, 1.04, 0.86], la: [58, 12, 34, -20], lh: [0.76, -0.2, 0.52], // drops
        rToe: 8, rKnee: 30, r: [-0.63, 0.73, 0.24], lToe: 8, lPitch: 12, l: [0.31, -0.44] },
      { s: 0.11, P: [0.04, -0.52, -0.44], turn: 94, hips: [20, 0, -1], chest: [52, -10, -4], ra: [-54, 74, 14, 0], rhw: 0, la: [54, 28, 14, 0], lhw: 0, // CONTACT
        rToe: 8, rKnee: 17, r: [-0.15, 1.55, 0.3], lToe: 8, lPitch: 17, l: [0.11, -0.47] },
      { s: 0.18, P: [-0.41, -0.11, -0.43], turn: 170, hips: [17, 0, 7], chest: [40, -10, 17], ra: [-50, 74, 16, 0], la: [48, 24, 20, -30], // past
        rToe: 8, r: [-0.05, 1.09, 0.3], lToe: 8, lPitch: 17, l: [-0.31, -0.13] },
      { s: 0.27, P: [-0.07, 0.21, -0.42], turn: 258, hips: [-7, 0, -5], chest: [-20, -8, -16], ra: [-30, 76, 24, 0], la: [36, 24, 50, -20], // lands low
        rToe: 8, rPitch: 6, r: [0.42, 0.34], rLoad: 0.24, lToe: 8, l: [-0.11, 0.32], lLoad: 0.76 },
      { s: 0.42, P: [0.07, 0.05, -0.22], turn: 338, hips: [3, 0, -1], chest: [6, 6, -3], ra: [2, 58, 66, 0], la: [34, 36, 84, -14], // rises
        rToe: 8, r: [-0.13, 0.33], rLoad: 0.44, lToe: 8, l: [0.18, 0.26], lLoad: 0.56 },
      { s: 0.58, P: [-0.04, -0.01, -0.1], turn: 335, hips: [3, 0, -1], chest: [6, 6, -2], ra: [14, 34, 112, -14], la: [32, 30, 108, -18], // stance
        rToe: 8, r: [-0.08, 0.18], rLoad: 0.46, lToe: 8, l: [0.16, 0.19], lLoad: 0.54 },
    ],
  },
  // Off his axis: the trunk falls to the left while the hop takes him up, the
  // right leg comes over the top and the left one goes after it like scissors.
  light3Vale: {
    hit: { by: "r", gives: 0.08 },
    out: ROUND,
    // prettier-ignore
    keys: [
      { s: 0.05, P: [0.25, -0.42, -0.3], turn: 64, hips: [20, 0, 0], chest: [48, -4, 4], ra: [30, 8, 58, 0], rh: [0.58, 0.7, 0.6], la: [24, 42, 70, 0], lh: [0.69, 0, 0.72], // dips
        rToe: 8, rPitch: 41, r: [-0.08, 0.35], rLoad: 0.22, lToe: 8, l: [0.38, -0.51], lLoad: 0.78 },
      { s: 0.092, P: [0.11, -0.53, -0.12], turn: 84, hips: [30, 0, 0], chest: [56, -5, 7], ra: [52, 44, 40, 0], rhw: 0, la: [-4, 70, 38, 0], lhw: 0, // swings
        rToe: 8, rKnee: 61, r: [-0.74, 1.09, 0.86], lToe: 8, lPitch: 26, l: [0.14, -0.43] },
      { s: 0.12, P: [-0.05, -0.54, 0.02], turn: 100, hips: [34, 0, 0], chest: [60, -4, 7], ra: [58, 72, 24, 0], la: [-16, 84, 24, 0], // CONTACT
        rToe: 8, rKnee: 41, r: [-0.3, 1.58, 1.2], lToe: 8, l: [-0.02, -0.42, 0.3] },
      { s: 0.17, P: [-0.47, -0.12, 0.06], turn: 170, hips: [30, 0, 0], chest: [50, -6, 8], ra: [34, 74, 36, 0], la: [-10, 78, 34, 0], // scissors
        rToe: 8, r: [-0.26, 1.12, 0.93], lToe: 8, lKnee: 47, l: [-1.43, -0.08, 0.99] },
      { s: 0.26, P: [-0.02, 0.3, -0.2], turn: 268, hips: [10, 0, 0], chest: [26, -6, 4], ra: [4, 66, 54, 0], la: [18, 68, 54, 0], // lands
        rToe: 8, rPitch: 12, r: [0.01, -0.25], lToe: 8, l: [-0.03, 0.85, 0.26] },
      { s: 0.37, P: [0.11, -0.02, -0.21], turn: 324, hips: [9, 0, 9], chest: [22, 4, 16], ra: [-6, 56, 56, 0], la: [26, 60, 50, 0], // slides out
        rToe: 8, r: [0.06, 0.08], rLoad: 0.8, lToe: 8, l: [0.05, 0.61], lLoad: 0.2 },
      { s: 0.54, P: [-0.02, -0.02, -0.13], turn: 336, hips: [5, 0, 1], chest: [12, 8, -4], ra: [10, 40, 78, -6], la: [30, 38, 80, -10], // stance
        rToe: 8, r: [-0.08, 0.2], rLoad: 0.5, lToe: 8, l: [0.18, 0.2], lLoad: 0.5 },
    ],
  },
  // Hook. Out to the side and round with the elbow level; the body is thrown the
  // other way, off a skate that pushes out to the right.
  side: {
    hit: { by: "rh", up: 1.36, far: 3.8, fast: 17 },
    out: OUT,
    // prettier-ignore
    keys: [
      { s: 0.035, P: [0.1, -0.08, -0.2], hips: [8, -24, 3], chest: [16, -44, 9], ra: [94, 112, 100, -76], rh: [0, 0.64, 1.34], la: [58, 38, 96, -14], lh: [0.64, -0.2, 1.31], // load
        rToe: 36, rPitch: 4, r: [-0.14, 0.28], rLoad: 0.7, lToe: 5, l: [0.42, 0.12], lLoad: 0.3 },
      { s: 0.066, P: [0.38, 0.03, -0.22], hips: [10, 20, -2], chest: [18, 14, -3], ra: [78, 120, 69, -52], rh: [0.74, 0.58, 1.4], la: [22, 40, 108, -8], lhw: 0, // drive
        rToe: 42, rPitch: 20, r: [-0.12, 0.34], rLoad: 0.46, lToe: 6, l: [0.7, 0.14], lLoad: 0.54 },
      { s: 0.09, P: [0.68, 0.1, -0.21], hips: [10, 50, -5], chest: [19, 48, -10], ra: [61, 112, 77, -32], rh: [1.38, 0.08, 1.34], la: [2, 36, 114, -4], // CONTACT
        rToe: 30, rPitch: 38, r: [0.14, 0.35], rLoad: 0.24, lToe: 12, l: [0.94, 0.18], lLoad: 0.76 },
      { s: 0.12, P: [0.72, 0.12, -0.24], hips: [10, 57, -5], chest: [22, 78, -12], ra: [-6, 135, 71, 24], rh: [1.32, -0.48, 1.3], la: [-18, 30, 112, 0], // deep
        rToe: 23, rPitch: 44, r: [0.14, 0.38], rLoad: 0.16, lToe: 16, l: [0.94, 0.18], lLoad: 0.84 },
      { s: 0.165, P: [0.66, 0.14, -0.24], hips: [10, 57, -4], chest: [22, 98, -10], ra: [108, 27, 55, -106], rh: [0.84, -0.72, 1.18], la: [-28, 28, 106, 0], // through
        rToe: 23, rPitch: 36, r: [0.18, 0.34], rLoad: 0.18, lToe: 16, l: [0.92, 0.17], lLoad: 0.82 },
      { s: 0.27, P: [0.32, 0.05, -0.19], hips: [8, 24, 0], chest: [18, 44, -4], ra: [39, 37, 113, -34], rh: [0.7, -0.2, 1.18], la: [6, 40, 104, -10], // back
        rToe: 26, rPitch: 14, r: [0.06, 0.26], rLoad: 0.4, lToe: 6, l: [0.6, 0.14], lLoad: 0.6 },
      { s: 0.42, P: [-0.05, 0, -0.14], hips: [6, -25, 0], chest: [14, -20, 0], ra: [67, 14, 103, -35], rh: [0.31, 0.13, 1.44], la: [12, 34, 118, -8], // stance
        rToe: 25, r: [-0.18, 0.2], rLoad: 0.45, lToe: 5, l: [0.22, 0.14], lLoad: 0.55 },
    ],
  },
  // The big right, for all to read: the body goes back over the rear skate, the
  // fist up behind the head with the elbow out, the left hand points at him. It
  // holds there while it is charged; then all of it goes in, and through.
  heavy: {
    hit: { by: "rh", up: 1.36, gives: -0.04, far: 4.2 },
    out: OUT,
    // What a full charge adds to the load.
    charged: {
      ...GATHER,
      high: -0.12,
      side: -0.08,
      hips: [0, -10, 5],
      chest: [-6, -20, 10],
      rh: [-0.3, 0.08, 0.05],
    },
    // prettier-ignore
    keys: [
      { s: 0.055, P: [-0.1, -0.1, -0.22], hips: [6, -36, 4], chest: [12, -38, 8], ra: [48, 88, 117, -37], rh: [0.02, 0.54, 1.24], la: [62, 40, 78, -24], lh: [0.5, -0.19, 1.25], // sinks
        rToe: 34, r: [-0.2, 0.32], rLoad: 0.76, lToe: 4, l: [0.26, 0.12], lLoad: 0.24 },
      { s: 0.144, P: [-0.24, -0.2, -0.26], hips: [2, -50, 7], chest: [0, -66, 17], ra: [142, 32, 49, -67], rh: [-0.36, 0.72, 1.6], la: [92, 60, 14, -50], lhw: 0, // LOAD
        rToe: 44, r: [-0.24, 0.4], rLoad: 0.92, lToe: 0, lPitch: -22, l: [0.34, 0.08], lLoad: 0.08 },
      { s: 0.182, P: [0.06, -0.12, -0.28], hips: [7, -24, 4], chest: [12, -58, 11], ra: [143, 45, 20, -79], rh: [-0.12, 0.76, 1.58], la: [84, 58, 34, -46], // bite
        rToe: 46, rPitch: 10, r: [-0.22, 0.4], rLoad: 0.72, lToe: 2, l: [0.58, 0.1], lLoad: 0.28 },
      { s: 0.213, P: [0.42, 0.02, -0.25], hips: [10, 26, -3], chest: [18, 10, -3], ra: [67, 131, 57, -20], rh: [0.62, 0.56, 1.58], la: [40, 48, 96, -22], // drive
        rToe: 50, rPitch: 28, r: [-0.14, 0.4], rLoad: 0.46, lToe: 6, l: [0.82, 0.14], lLoad: 0.54 },
      { s: 0.24, P: [0.74, 0.1, -0.2], hips: [11, 52, -6], chest: [22, 52, -11], ra: [38, 112, 66, -9], rh: [1.5, 0.02, 1.34], la: [-22, 24, 114, 0], // CONTACT
        rToe: 28, rPitch: 46, r: [0.22, 0.35], rLoad: 0.16, lToe: 14, l: [1, 0.2], lLoad: 0.84 },
      { s: 0.28, P: [0.84, 0.13, -0.27], hips: [14, 60, -7], chest: [32, 80, -14], ra: [15, 130, 59, 7], rh: [1.64, -0.38, 1.18], la: [-32, 22, 106, 0], // deep
        rToe: 20, rPitch: 48, r: [0.32, 0.36], rLoad: 0.08, lToe: 20, l: [1.08, 0.2], lLoad: 0.92 },
      { s: 0.335, P: [0.84, 0.14, -0.31], hips: [15, 60, -6], chest: [42, 100, -12], ra: [92, 52, 56, -101], rh: [1.14, -0.72, 0.8], la: [-32, 24, 98, 0], // through
        rToe: 20, rPitch: 44, r: [0.28, 0.36], rLoad: 0.08, lToe: 22, l: [1.04, 0.2], lLoad: 0.92 },
      { s: 0.45, P: [0.58, 0.09, -0.27], hips: [12, 46, -3], chest: [35, 80, -7], ra: [44, 31, 77, -48], rh: [0.8, -0.5, 0.88], la: [-14, 26, 100, 0], // caught
        rToe: 26, rPitch: 24, r: [0.18, 0.3], rLoad: 0.3, lToe: 12, l: [0.84, 0.18], lLoad: 0.7 },
      { s: 0.65, P: [0.1, 0.01, -0.17], hips: [7, -14, 0], chest: [18, -4, 0], ra: [38, 41, 113, -34], rh: [0.48, 0.14, 1.2], la: [30, 38, 108, -10], // nearly
        rToe: 26, rPitch: 4, r: [-0.08, 0.22], rLoad: 0.46, lToe: 5, l: [0.34, 0.14], lLoad: 0.54 },
      { s: 0.8, P: [-0.05, 0, -0.14], hips: [6, -25, 0], chest: [14, -20, 0], ra: [67, 14, 103, -35], rh: [0.31, 0.13, 1.44], la: [12, 34, 118, -8], // stance
        rToe: 25, r: [-0.18, 0.2], rLoad: 0.45, lToe: 5, l: [0.22, 0.14], lLoad: 0.55 },
    ],
  },
  // Uppercut. Ducks under him to the left, and comes up through him with hip and
  // knee; the stretch is the take-off.
  upper: {
    hit: { by: "rh", up: 1.42, far: 3.7 },
    out: { ...OUT, arms: 2.2 },
    // prettier-ignore
    keys: [
      { s: 0.065, P: [0.24, -0.12, -0.42], hips: [20, -30, 6], chest: [38, -44, 16], ra: [44, 58, 97, -87], rh: [0.26, 0.42, 0.66], la: [58, 42, 118, -20], lh: [0.76, -0.29, 0.94], // LOAD
        rToe: 34, rPitch: 14, r: [-0.12, 0.3], rLoad: 0.62, lToe: 5, l: [0.56, 0.14], lLoad: 0.38 },
      { s: 0.115, P: [0.6, 0, -0.3], hips: [12, 14, 0], chest: [24, 2, 0], ra: [-24, 48, 108, 13], rh: [0.9, 0.34, 0.88], la: [16, 44, 112, -10], lhw: 0, // drive
        rToe: 38, rPitch: 34, r: [0, 0.32], rLoad: 0.4, lToe: 6, l: [0.86, 0.14], lLoad: 0.6 },
      { s: 0.16, P: [0.88, 0.09, -0.11], hips: [0, 46, -5], chest: [2, 54, -12], ra: [26, 54, 85, 52], rh: [1.46, 0.05, 1.54], la: [-24, 32, 108, 0], // CONTACT
        rToe: 24, rPitch: 40, r: [0.4, 0.24, 0.12], lToe: 8, lPitch: 24, l: [0.96, 0.14] },
      { s: 0.19, P: [0.9, 0.11, -0.02], hips: [-5, 56, -5], chest: [-12, 70, -14], ra: [6, 117, 20, 78], rh: [1.36, 0, 2], la: [-36, 34, 90, 0], // deep
        rToe: 10, rKnee: -10, r: [0.9, 0.18, 0.4], lToe: 8, lPitch: 44, l: [0.88, 0.12, 0.02] },
      { s: 0.245, P: [0.74, 0.1, 0.06], hips: [-8, 54, -2], chest: [-20, 70, -9], ra: [6, 134, 20, 63], rh: [0.96, 0, 2.26], la: [-44, 38, 64, 0], // stretch
        rToe: 8, rKnee: -24, r: [0.98, 0.14, 0.62], lToe: 8, l: [0.5, 0.08, 0.02] },
      { s: 0.4, P: [0.16, 0.02, -0.08], hips: [6, 8, 0], chest: [14, 14, -2], ra: [-55, 107, 98, 114], rh: [0.56, 0.2, 1.66], la: [10, 46, 84, -4], // guard again
        rToe: 12, r: [0.36, 0.16, 0.3], lToe: 6, l: [-0.02, 0.12, 0.2] },
    ],
  },
  // The right shoulder goes in with the whole skater behind it, chin behind the
  // shoulder, the other arm flung back; then up and through him. The rush was the
  // windup. Most are met in the first step, so it is there by then; whoever comes
  // later runs into it.
  shoulder: {
    hit: { by: "body", at: [1.06, -0.04, 0.99], s: 0.05, gives: 0, fast: 22 },
    out: { ...OUT, leg: 2.4, arms: 2.55 },
    // prettier-ignore
    keys: [
      { s: 0.05, P: [0.6, 0.04, -0.33], hips: [28, 28, -4], chest: [62, 50, -10], head: [-10, 0, 0], ra: [36, 28, 124, -46], rh: [0.93, -0.24, 0.86], la: [22, 46, 25, -56], lh: [0.3, 0.52, 1], // CONTACT
        rToe: 30, rPitch: 34, r: [-0.06, 0.36], rLoad: 0.4, lToe: 8, l: [1.02, 0.15], lLoad: 0.6 },
      { s: 0.1, P: [0.74, 0.06, -0.26], hips: [28, 40, -7], chest: [58, 68, -16], head: [-8, 0, 0], ra: [42, 32, 126, -48], rhw: 0, la: [35, 42, 20, -70], lhw: 0, // drives on
        rToe: 28, rPitch: 42, r: [0.08, 0.37], rLoad: 0.26, lToe: 10, l: [1.08, 0.16], lLoad: 0.74 },
      { s: 0.155, P: [0.86, 0.09, -0.17], hips: [20, 47, -8], chest: [42, 86, -20], head: [-6, 0, 0], ra: [52, 38, 128, -50], la: [57, 42, 20, -99], // up and through
        rToe: 24, rPitch: 48, r: [0.22, 0.37], rLoad: 0.16, lToe: 14, l: [1.1, 0.18], lLoad: 0.84 },
      { s: 0.24, P: [0.78, 0.09, -0.17], hips: [18, 47, -7], chest: [40, 84, -15], ra: [46, 44, 122, -40], la: [52, 40, 20, -98], // leans on him
        rToe: 24, rPitch: 40, r: [0.18, 0.34], rLoad: 0.22, lToe: 14, l: [1.04, 0.16], lLoad: 0.78 },
      { s: 0.35, P: [0.42, 0.06, -0.19], hips: [8, 26, -1], chest: [22, 40, -4], ra: [-6, 50, 84, 4], la: [-10, 40, 80, -4], // opens out
        rToe: 24, rPitch: 18, r: [0.04, 0.26], rLoad: 0.4, lToe: 6, l: [0.68, 0.14], lLoad: 0.6 },
      { s: 0.52, P: [-0.05, 0, -0.14], hips: [6, -25, 0], chest: [14, -20, 0], ra: [66, 12, 102, -34], la: [12, 34, 118, -8], // stance
        rToe: 25, r: [-0.18, 0.2], rLoad: 0.45, lToe: 5, l: [0.22, 0.14], lLoad: 0.55 },
    ],
  },
  // Flies off the wall into him: one line from the skate that kicked to the
  // elbow. The kick was the windup, so the elbow is out in the first step; then
  // it comes over and down on him with the weight of the trunk.
  elbow: {
    hit: {
      by: "body",
      at: [0.94, -0.06, 1.16],
      s: 0.05,
      gives: 0,
      far: 3.6,
      fast: 30,
    },
    out: AIR,
    // prettier-ignore
    keys: [
      { s: 0.05, P: [0.24, 0.02, -0.04], hips: [38, 18, -3], chest: [56, 38, -8], ra: [175, 22, 130, -89], rh: [0.6, -0.1, 1.42], la: [26, 53, 35, -53], lh: [0.1, 0.6, 1.14], // CONTACT
        rToe: 16, rPitch: 60, r: [-0.6, 0.16, 0.48], lToe: 5, lPitch: 34, l: [0.08, 0.14, 0.56] },
      { s: 0.105, P: [0.36, 0.07, -0.13], hips: [54, 38, -5], chest: [80, 72, -14], ra: [153, -5, 123, -124], rhw: 0, la: [49, 26, 20, -63], lhw: 0, // through
        rToe: 16, rPitch: 60, r: [-0.58, 0.16, 0.64], lToe: 5, lPitch: 40, l: [-0.06, 0.14, 0.62] },
      { s: 0.25, P: [0.24, 0.04, -0.08], hips: [34, 26, -2], chest: [52, 46, -6], ra: [139, 66, 137, -120], la: [28, 67, 55, -56], // over him
        rToe: 12, rPitch: 30, r: [-0.34, 0.16, 0.46], lToe: 5, lPitch: 16, l: [0.1, 0.14, 0.42] },
      { s: 0.44, P: [0.02, 0, -0.06], hips: [10, 0, 0], chest: [20, 0, 0], ra: [10, 50, 70, 0], la: [16, 48, 66, 0], // opens for the ground
        rToe: 8, r: [-0.1, 0.18, 0.2], lToe: 5, l: [0.16, 0.16, 0.24] },
    ],
  },
  // Out of a dodge or a slide, at full speed: up on the left leg while the long
  // right one draws an arc from low on the right over the front to the left. The
  // trunk hangs back, away from the leg, wherever that is. It sends the wave.
  crescent: {
    whip: { arm: 0.5, fore: 0.5, rleg: 1.1 },
    out: ROUND,
    // prettier-ignore
    keys: [
      { s: 0.03, P: [0.11, 0.09, -0.3], lean: 0.2, turn: 6, hips: [11, 0, -13], chest: [21, -22, -28], ra: [-34, 46, 58, 0], rh: [0.01, 0.41, 1.04], la: [60, 24, 66, -20], lh: [0.73, 0.31, 0.96], // bite
        rToe: 8, r: [-0.27, 0.64, 0.26], lToe: 8, l: [0.33, 0.11] },
      { s: 0.07, P: [0.25, -0.23, -0.16], lean: 0.1, turn: 70, hips: [13, 0, -17], chest: [31, -24, -43], ra: [-46, 62, 18, 0], rhw: 0, la: [84, 40, 22, 0], lhw: 0, // CONTACT
        rToe: 8, r: [0.33, 1.37, 1.14], lToe: 8, lPitch: 12, l: [0.27, -0.28] },
      { s: 0.12, P: [-0.2, -0.23, -0.1], lean: 0.1, turn: 146, hips: [10, 0, -7], chest: [28, -20, -16], ra: [-50, 66, 20, 0], la: [66, 50, 26, 0], // past
        rToe: 8, r: [0.11, 1.28, 1.08], lToe: 8, lPitch: 14, l: [-0.23, -0.27] },
      { s: 0.18, P: [-0.21, 0.12, -0.14], lean: 0.25, turn: 216, hips: [2, 0, -6], chest: [9, -14, -13], ra: [-20, 66, 34, 0], la: [40, 54, 48, -10], // round
        rToe: 8, r: [-0.02, 0.88, 0.7], lToe: 8, lPitch: 6, l: [-0.27, 0.14] },
      { s: 0.27, P: [0.04, 0.16, -0.27], lean: 0.4, turn: 292, hips: [3, 0, -12], chest: [8, -6, -31], ra: [-24, 70, 36, 0], la: [44, 44, 66, -12], // lands
        rToe: 8, rPitch: 12, r: [0.25, 0.55], rLoad: 0.36, lToe: 8, l: [0.03, 0.35], lLoad: 0.64 },
      { s: 0.37, P: [0.09, 0.14, -0.25], lean: 0.6, turn: 332, hips: [9, 0, -9], chest: [27, 4, -21], ra: [-30, 44, 52, 0], la: [50, 24, 84, -14], // pushes off
        rToe: 8, rPitch: 12, r: [-0.19, 0.62], rLoad: 0.3, lToe: 8, l: [0.25, 0.25], lLoad: 0.7 },
      { s: 0.52, P: [0, 0.02, -0.18], turn: 344, hips: [8, 0, 0], chest: [22, 6, 0], ra: [-6, 38, 70, 0], la: [36, 28, 92, -14], // rides on
        rToe: 8, r: [-0.24, 0.3], rLoad: 0.4, lToe: 8, l: [0.2, 0.16], lLoad: 0.6 },
    ],
  },
  // Out of the parry, whose pose is the load: the longest right of all, off the
  // rear skate, with everything behind it.
  counter: {
    hit: { by: "rh", up: 1.36, gives: -0.04 },
    out: OUT,
    // prettier-ignore
    keys: [
      { s: 0.03, P: [0.36, 0, -0.24], hips: [10, 6, 0], chest: [17, -6, 0], ra: [42, 115, 87, -1], rh: [0.66, 0.46, 1.5], la: [40, 46, 88, -10], lh: [0.88, 0.3, 1.15], // drive
        rToe: 46, rPitch: 20, r: [-0.14, 0.36], rLoad: 0.5, lToe: 5, l: [0.74, 0.12], lLoad: 0.5 },
      { s: 0.05, P: [0.68, 0.1, -0.2], hips: [11, 52, -6], chest: [22, 52, -11], ra: [-25, 121, 20, 48], rh: [1.54, 0.02, 1.34], la: [24, 42, 96, -6], lhw: 0, // CONTACT
        rToe: 28, rPitch: 44, r: [0.22, 0.35], rLoad: 0.2, lToe: 12, l: [1.02, 0.18], lLoad: 0.8 },
      { s: 0.085, P: [0.84, 0.13, -0.25], hips: [13, 58, -7], chest: [30, 80, -14], ra: [0, 131, 39, 18], rh: [1.68, -0.38, 1.22], la: [-10, 34, 100, 0], // deep
        rToe: 22, rPitch: 48, r: [0.34, 0.36], rLoad: 0.08, lToe: 18, l: [1.08, 0.2], lLoad: 0.92 },
      { s: 0.15, P: [0.86, 0.13, -0.28], hips: [13, 58, -6], chest: [36, 100, -12], ra: [104, 50, 57, -113], rh: [1.18, -0.72, 0.9], la: [-28, 28, 94, 0], // through
        rToe: 22, rPitch: 44, r: [0.3, 0.36], rLoad: 0.08, lToe: 20, l: [1.04, 0.2], lLoad: 0.92 },
      { s: 0.32, P: [0.38, 0.06, -0.21], hips: [9, 24, -1], chest: [22, 46, -4], ra: [36, 37, 106, -42], rh: [0.74, -0.24, 1.06], la: [2, 44, 90, -6], // back
        rToe: 26, rPitch: 16, r: [0.1, 0.28], rLoad: 0.36, lToe: 8, l: [0.66, 0.16], lLoad: 0.64 },
      { s: 0.55, P: [-0.05, 0, -0.14], hips: [6, -25, 0], chest: [14, -20, 0], ra: [67, 14, 103, -35], rh: [0.31, 0.13, 1.44], la: [12, 34, 118, -8], // stance
        rToe: 25, r: [-0.18, 0.2], rLoad: 0.45, lToe: 5, l: [0.22, 0.14], lLoad: 0.55 },
    ],
  },
  // The biggest kick there is, and it stands still for a sixth of a second: a
  // deep wind-up over the right leg, then one line from the head, low on the
  // left, to the skate at his jaw. Ends in a low, wide landing that is held.
  finisher: {
    hit: { by: "r", far: 4.6 },
    out: ROUND,
    // prettier-ignore
    keys: [
      { s: 0.055, P: [0.05, -0.05, -0.36], turn: -26, hips: [12, 0, 3], chest: [33, -30, 4], ra: [-44, 48, 66, 0], rh: [-0.25, 0.48, 0.82], la: [44, 22, 88, 10], lh: [0.68, 0.04, 0.88], // LOAD
        rToe: 8, rPitch: 9, r: [0.01, 0.3], rLoad: 0.62, lToe: 8, l: [0.28, 0.29], lLoad: 0.38 },
      { s: 0.115, P: [0.32, -0.19, -0.2], turn: 46, hips: [7, 0, -4], chest: [21, -10, -15], ra: [-4, 48, 58, 0], rhw: 0, la: [66, 20, 72, -20], lhw: 0, // chamber
        rToe: 8, rKnee: 18, r: [-0.25, 0.66, 0.68], lToe: 8, l: [0.43, -0.28] },
      { s: 0.16, P: [0.14, -0.63, -0.04], turn: 98, hips: [23, 0, -17], chest: [51, -30, -21], ra: [-46, 46, 12, 0], la: [128, 26, 20, 0], // CONTACT
        rToe: 8, r: [-0.23, 1.66, 1.42], lToe: 8, lPitch: 20, l: [0.1, -0.52] },
      { s: 0.19, P: [-0.18, -0.58, -0.04], turn: 128, hips: [24, 0, 1], chest: [52, -30, 8], ra: [-42, 44, 16, 0], la: [122, 32, 26, 0], // deep
        rToe: 8, rKnee: 18, r: [-0.43, 1.56, 1.36], lToe: 8, lPitch: 20, l: [-0.16, -0.48] },
      { s: 0.26, P: [-0.35, 0.09, -0.24], turn: 200, hips: [1, 0, -8], chest: [-5, -18, -21], ra: [-10, 78, 34, 0], la: [40, 78, 34, 0], // past
        rToe: 8, r: [-0.6, 0.89, 0.74], lToe: 8, lPitch: 6, l: [-0.43, 0.09] },
      { s: 0.4, P: [0.09, 0.1, -0.41], turn: 290, hips: [8, 0, -10], chest: [21, -8, -33], ra: [-20, 68, 36, 0], la: [34, 66, 50, -10], // lands wide
        rToe: 8, rPitch: 18, r: [0.14, 0.5], rLoad: 0.34, lToe: 8, l: [0.1, 0.45], lLoad: 0.66 },
      { s: 0.52, P: [0.1, 0.03, -0.36], turn: 326, hips: [9, 0, -4], chest: [27, 0, -13], ra: [-14, 58, 52, 0], la: [32, 54, 66, -10], // holds
        rToe: 8, rPitch: 12, r: [-0.16, 0.44], rLoad: 0.4, lToe: 8, l: [0.29, 0.32], lLoad: 0.6 },
      { s: 0.84, P: [-0.05, -0.02, -0.13], turn: 335, hips: [5, 0, -3], chest: [13, 4, -6], ra: [8, 28, 136, -10], la: [30, 36, 116, -15], // stance
        rToe: 8, r: [-0.09, 0.19], rLoad: 0.45, lToe: 8, l: [0.15, 0.2], lLoad: 0.55 },
    ],
  },
  // Out of a kick that is still turning: his back is to the foe, so the left
  // heel goes straight out while the trunk goes down on the other side.
  finisherOn: {
    hit: { by: "l", gives: 0.1, far: 4.6 },
    out: ROUND,
    // prettier-ignore
    keys: [
      { s: 0.055, P: [-0.43, 0.11, -0.32], turn: 194, hips: [-6, 0, -1], chest: [-10, -16, -11], ra: [20, 40, 86, -10], rh: [-0.2, 0.29, 1.16], la: [30, 34, 96, -20], lh: [-0.05, 0.24, 1.16], // right skate down
        rToe: 8, rPitch: 6, r: [-0.51, -0.19], rLoad: 0.66, lToe: 8, lPitch: 17, l: [-0.32, -0.04], lLoad: 0.34 },
      { s: 0.11, P: [-0.24, 0.44, -0.22], turn: 232, hips: [11, 0, -6], chest: [29, -18, -18], ra: [44, 34, 86, -10], rhw: 0, la: [22, 24, 104, -20], lhw: 0, // chamber, back to him
        rToe: 8, r: [-0.3, -0.45], lToe: 8, l: [-0.49, 0.69, 0.6] },
      { s: 0.16, P: [0.08, 0.6, -0.08], lean: 0.15, turn: 262, hips: [28, 0, 10], chest: [60, -14, 12], ra: [96, 40, 20, 0], la: [-36, 46, 14, 0], // CONTACT
        rToe: 8, rPitch: 15, r: [0, -0.46], lToe: 8, l: [-0.27, 1.62, 1.36] },
      { s: 0.19, P: [0.18, 0.59, -0.08], lean: 0.15, turn: 272, hips: [25, 0, 15], chest: [59, -14, 22], ra: [102, 44, 16, 0], la: [-42, 50, 12, 0], // deep
        rToe: 8, rPitch: 15, r: [0.08, -0.46], lToe: 8, l: [-0.02, 1.72, 1.38] },
      { s: 0.26, P: [0.32, 0.48, -0.2], lean: 0.25, turn: 300, hips: [11, 0, 2], chest: [25, -8, 1], ra: [40, 76, 26, 0], la: [-10, 74, 26, 0], // leg swings down
        rToe: 8, rPitch: 10, r: [0.3, -0.29], lToe: 8, l: [0.36, 1.3, 0.62] },
      { s: 0.37, P: [0.38, 0.33, -0.42], turn: 326, hips: [9, 0, -11], chest: [33, 6, -30], ra: [-34, 62, 30, 0], la: [26, 72, 44, -10], // lands wide
        rToe: 8, rPitch: 20, r: [0.11, 0.34], rLoad: 0.34, lToe: 8, l: [0.63, 0.71], lLoad: 0.66 },
      { s: 0.5, P: [0.37, 0.25, -0.37], turn: 332, hips: [10, 0, -7], chest: [30, 6, -20], ra: [-22, 54, 48, 0], la: [28, 60, 60, -10], // holds
        rToe: 8, rPitch: 14, r: [0.05, 0.31], rLoad: 0.4, lToe: 8, l: [0.61, 0.55], lLoad: 0.6 },
      { s: 0.84, P: [-0.05, -0.02, -0.13], turn: 335, hips: [5, 0, -3], chest: [13, 4, -6], ra: [8, 28, 136, -10], la: [30, 36, 116, -15], // stance
        rToe: 8, r: [-0.09, 0.19], rLoad: 0.45, lToe: 8, l: [0.15, 0.2], lLoad: 0.55 },
    ],
  },
  // Winds up low with both arms wrapped to the right, then flings them out: all
  // of the speed is there at once and runs out over the one round. Kiri goes up
  // on the toe of the left skate, with the right leg out level.
  // A sweep: he glides in on the left skate, and the right one takes the feet away.
  spin: {
    hit: { by: "r", low: true, gives: 0, far: 3.4 },
    whip: { arm: 1.1, fore: 1.1, rleg: 0.5 },
    out: ROUND,
    // prettier-ignore
    keys: [
      { s: 0.055, P: [0.02, 0.02, -0.36], turn: -44, hips: [14, 0, 3], chest: [28, -42, 9], ra: [-30, 36, 70, 10], rh: [-0.25, 0.38, 0.77], la: [56, -4, 92, -50], lh: [0.3, -0.29, 1.04], // LOAD
        rToe: 22, rPitch: 6, r: [-0.12, 0.3], rLoad: 0.6, lToe: 10, l: [0.18, 0.2], lLoad: 0.4 },
      { s: 0.12, P: [0.06, 0.1, -0.1], turn: 80, hips: [12, 0, -14], chest: [14, -20, -20], ra: [-6, 88, 10, 0], rhw: 0, la: [22, 86, 12, 0], lhw: 0, // CONTACT
        rToe: 16, rPitch: 6, r: [-0.24, 0.8, 0.17], lToe: 8, lPitch: 20, l: [0.02, 0.02] },
      { s: 0.19, P: [0.02, 0.1, 0.04], turn: 202, hips: [10, 0, -22], chest: [10, -8, -24], ra: [4, 96, 8, 0], la: [8, 86, 8, 0], // round
        rToe: 12, rPitch: 10, r: [-0.08, 0.86, 0.66], lToe: 8, lPitch: 24, l: [0, 0, 0.1], lLoad: 0.6 },
      { s: 0.26, P: [0, 0.06, -0.08], turn: 294, hips: [8, 0, -12], chest: [12, 4, -14], ra: [12, 88, 18, 0], la: [0, 82, 18, 0], // slower
        rToe: 10, rPitch: 6, r: [0.02, 0.68, 0.34], lToe: 8, l: [0.02, 0.02] },
      { s: 0.35, P: [0.02, -0.08, -0.15], turn: 342, hips: [8, 0, 5], chest: [16, 24, 4], ra: [30, 60, 56, -10], la: [-18, 62, 44, 0], // catches it
        rToe: 14, r: [0.06, 0.26], rLoad: 0.85, lToe: 14, lPitch: 16, l: [-0.14, 0.2], lLoad: 0.15 },
      { s: 0.5, P: [-0.05, 0, -0.12], turn: 338, hips: [6, 0, 0], chest: [14, 5, 0], ra: [40, 20, 112, -28], la: [22, 36, 110, -14], // stance
        rToe: 8, r: [-0.12, 0.22], rLoad: 0.45, lToe: 8, l: [0.18, 0.2], lLoad: 0.55 },
    ],
  },
  // Flying side kick: he turns side on, the trunk falls back in one line with
  // the leg, the other knee is drawn up under him. The next one is the mirror,
  // so the body swings through from one side to the other.
  airLight: {
    hit: { by: "r" },
    out: AIR,
    // prettier-ignore
    keys: [
      { s: 0.025, P: [0.19, -0.07, 0.02], turn: 26, hips: [-2, 0, -5], chest: [5, -4, -6], ra: [8, 46, 70, 0], rh: [0.49, 0.54, 1.3], la: [34, 42, 70, 0], lh: [0.63, 0.38, 1.36], // chamber
        rToe: 8, rKnee: 16, r: [0.44, 0.51, 0.86], lToe: 8, lKnee: 20, l: [0.15, -0.01, 0.4] },
      { s: 0.06, P: [0.34, -0.38, 0], turn: 60, hips: [-2, 0, -24], chest: [1, -14, -47], ra: [-30, 54, 30, 0], rhw: 0, la: [40, 76, 30, 0], lhw: 0, // CONTACT
        rToe: 8, r: [0.77, 1.38, 1.2], lToe: 8, lKnee: 26, l: [0.19, -0.37, 0.6] },
      { s: 0.09, P: [0.31, -0.46, 0], turn: 68, hips: [0, 0, -26], chest: [8, -16, -51], ra: [-36, 54, 26, 0], la: [46, 80, 26, 0], // deep
        rToe: 8, r: [0.61, 1.52, 1.24], lToe: 8, lKnee: 28, l: [0.15, -0.42, 0.62] },
      { s: 0.16, P: [0.3, -0.2, 0.02], turn: 40, hips: [-2, 0, -7], chest: [3, -8, -10], ra: [0, 52, 56, 0], la: [36, 60, 52, 0], // folds
        rToe: 8, rKnee: 14, r: [0.51, 0.64, 0.74], lToe: 8, lKnee: 18, l: [0.3, -0.17, 0.46] },
      { s: 0.28, P: [0.1, -0.01, 0], turn: 4, hips: [4, 0, 0], chest: [16, 0, 1], ra: [10, 46, 76, 0], la: [18, 46, 74, 0], // tuck
        rToe: 8, r: [0.15, 0.13, 0.35], lToe: 8, l: [0.17, 0.11, 0.31] },
    ],
  },
  // Both fists, from high over the right shoulder down across him. The body is
  // a bow bent back to the right, then it snaps shut round to the left.
  airEnd: {
    hit: { by: "rh", both: true },
    out: AIR,
    // prettier-ignore
    keys: [
      { s: 0.03, P: [0.08, 0, 0.02], cart: 4, hips: [3, -12, 4], chest: [2, -22, 12], ra: [116, 59, 112, -83], rh: [0.3, 0.34, 1.6], la: [74, 61, 121, -43], lh: [0.38, -0.08, 1.64], // hands go up
        rToe: 8, r: [-0.24, 0.16, 0.42], lToe: 8, l: [-0.1, 0.14, 0.4] },
      { s: 0.058, P: [0.16, -0.03, 0.02], cart: 12, hips: [6, -26, 8], chest: [-28, -44, 26], ra: [161, -7, 53, -33], rh: [-0.2, 0.44, 1.8], la: [174, 48, 91, -67], lh: [-0.12, -0.32, 1.84], // BOW
        rToe: 8, rKnee: 12, r: [-0.5, 0.2, 0.58], lToe: 8, lKnee: 14, l: [-0.36, 0.16, 0.54] },
      { s: 0.088, P: [0.32, -0.02, 0], cart: 0, hips: [4, 2, 2], chest: [2, -8, 4], ra: [153, 15, 46, -70], rh: [0.48, 0.18, 2], la: [153, -2, 30, -68], lh: [0.52, -0.1, 2], // drive
        rToe: 8, r: [-0.44, 0.24, 0.44], lToe: 8, l: [0.1, 0.16, 0.36] },
      { s: 0.11, P: [0.46, 0, 0], cart: -16, hips: [14, 18, -12], chest: [46, 16, -28], ra: [113, 59, 47, -73], rh: [1.28, 0, 1.32], la: [138, -40, 20, -125], lh: [1.28, 0.1, 1.32], // CONTACT
        rToe: 8, r: [-0.44, 0.42, 0.5], lToe: 8, lKnee: 12, l: [0.42, 0.16, 0.42] },
      { s: 0.14, P: [0.48, 0.02, 0], cart: -25, hips: [22, 28, -16], chest: [62, 30, -34], ra: [84, 42, 68, -50], rh: [1.08, -0.2, 0.84], la: [125, -27, 20, -132], lh: [1.08, 0.3, 0.84], // deep
        rToe: 8, r: [-0.4, 0.48, 0.62], lToe: 8, lKnee: 12, l: [0.5, 0.16, 0.46] },
      { s: 0.185, P: [0.44, 0.04, 0], cart: -24, hips: [24, 30, -13], chest: [60, 36, -28], ra: [65, -19, 20, -35], rh: [0.6, -0.34, 0.7], la: [98, 29, 37, -122], lh: [0.56, 0.56, 0.72], // through
        rToe: 8, r: [-0.14, 0.44, 0.62], lToe: 8, l: [0.46, 0.18, 0.46] },
      { s: 0.27, P: [0.32, 0.03, 0], cart: -13, hips: [16, 18, -6], chest: [38, 22, -12], ra: [-22, 80, 26, 0], rhw: 0, la: [-34, 86, 20, 0], lhw: 0, // flung open
        rToe: 8, r: [0.2, 0.3, 0.5], lToe: 8, l: [0.3, 0.2, 0.4] },
      { s: 0.4, P: [0.12, 0, 0], cart: 0, hips: [8, 4, 0], chest: [20, 6, 0], ra: [6, 66, 48, 0], rhw: 0, la: [10, 68, 44, 0], lhw: 0, // opens
        rToe: 8, r: [0.24, 0.17, 0.26], lToe: 8, l: [0.02, 0.17, 0.3] },
    ],
  },
  // Out of the sky on somebody. Knees to the chest and arms up, then the right leg
  // goes out long and slanting and the trunk falls back behind it. That is how it
  // stays on the way down (`Animator.when`). The game takes him up again as soon as
  // it has hit; so on the one below the knee gives first, and pushes off, and the
  // arms go up for the leap (`Animator.leap` does the way of the hips).
  dive: {
    hit: {
      by: "r",
      up: 1.42,
      gives: -0.4,
      far: 4.4,
      roll: 1.4,
      back: 1.6,
      fast: 20,
    },
    out: AIR,
    // prettier-ignore
    keys: [
      { s: 0.045, P: [0, 0, 0.04], hips: [-2, 6, 0], chest: [34, 4, 2], head: [-6, 0, 0], ra: [168, 34, 44, 0], rhw: 0, la: [160, 38, 48, 0], lhw: 0, // gathers
        rToe: 8, rKnee: 8, r: [0.44, 0.1, 0.84], lToe: 8, lKnee: 18, l: [0.38, 0.1, 0.84] },
      { s: 0.09, P: [0, 0, 0], hips: [-32, 14, 2], chest: [-46, 20, 8], head: [28, 0, 0], ra: [112, 62, 22, 0], la: [36, 84, 40, 0], // CONTACT
        rToe: 8, rPitch: -14, r: [0.66, 0.03, 0.34], lToe: 8, lKnee: 26, l: [0.36, 0.1, 0.88] },
      { s: 0.135, P: [0, 0, 0], hips: [-14, 10, 2], chest: [-14, 14, 6], head: [18, 0, 0], ra: [-10, 58, 56, 0], la: [-6, 66, 54, 0], // his knee gives
        rToe: 8, rPitch: -6, rKnee: 8, r: [0.46, 0.04, 0.5], lToe: 8, lKnee: 22, l: [0.3, 0.12, 0.84] },
      { s: 0.2, P: [0, 0, 0], hips: [2, 4, 0], chest: [-14, 6, 2], head: [0, 0, 0], ra: [150, 34, 18, 0], la: [146, 40, 22, 0], // pushes off
        rToe: 8, rPitch: 34, r: [0.1, 0.05, 0.02], lToe: 8, lKnee: 12, l: [0.36, 0.11, 0.62] },
      { s: 0.29, P: [0, 0, 0], hips: [4, 0, 0], chest: [-8, 0, 0], ra: [138, 58, 24, 0], la: [128, 64, 30, 0], // up and away
        rToe: 8, rPitch: 40, r: [-0.16, 0.1, 0.1], lToe: 8, lKnee: 8, l: [0.24, 0.12, 0.42] },
      { s: 0.44, P: [0, 0, 0], hips: [8, 0, 0], chest: [14, 0, 0], ra: [30, 66, 44, 0], la: [34, 68, 44, 0], // opens
        rToe: 8, r: [-0.02, 0.15, 0.24], lToe: 8, l: [0.16, 0.14, 0.3] },
    ],
  },
  // Comes down over the front skate with the fist into the ground, the other
  // leg stretched out to the side and the free arm high behind. It stays there
  // for a moment, head up, and rises out of the legs.
  slam: {
    // The ground takes the blow: nobody is reached for.
    hit: { by: "rh", both: 1, far: 0 },
    out: OUT,
    // prettier-ignore
    keys: [
      { s: 0, pin: 1, P: [0, 0.02, -0.05], hips: [14, 4, 2], chest: [46, 2, 8], ra: [67, 13, 20, -73], rh: [0.48, 0.16, 0.64], la: [10, 70, 40, 0], lh: [0.31, 0.71, 1.18], // touch
        rToe: 34, rPitch: 10, r: [-0.2, 0.32], rLoad: 0.42, lToe: 5, l: [0.28, 0.15], lLoad: 0.58 },
      { s: 0.006, pin: 1, P: [0.08, 0.04, -0.54], hips: [28, 14, 6], chest: [70, 28, 10], ra: [74, 40, 37, -64], rh: [0.52, 0.12, 0.15], la: [-34, 84, 20, 0], lhw: 0, // CONTACT
        rToe: 44, rPitch: 14, r: [-0.34, 0.6], rLoad: 0.3, lToe: 5, l: [0.36, 0.16], lLoad: 0.7 },
      { s: 0.05, P: [0.08, 0.04, -0.57], hips: [30, 16, 6], chest: [73, 34, 12], ra: [58, 67, 79, -50], rh: [0.52, 0.12, 0.2], la: [-48, 92, 14, 0], // deep
        rToe: 46, rPitch: 14, r: [-0.36, 0.64], rLoad: 0.28, lToe: 5, l: [0.36, 0.16], lLoad: 0.72 },
      { s: 0.13, P: [0.07, 0.04, -0.56], hips: [28, 14, 6], chest: [70, 32, 11], ra: [61, 61, 67, -54], rh: [0.51, 0.13, 0.19], la: [-44, 88, 20, 0], // holds
        rToe: 44, rPitch: 12, r: [-0.34, 0.62], rLoad: 0.3, lToe: 5, l: [0.35, 0.16], lLoad: 0.7 },
      { s: 0.26, P: [0, 0.02, -0.32], hips: [15, 0, 3], chest: [32, 6, 4], ra: [28, 66, 72, -38], rh: [0.4, 0.4, 0.72], la: [-6, 58, 60, 0], // rises
        rToe: 32, rPitch: 6, r: [-0.22, 0.38], rLoad: 0.42, lToe: 5, l: [0.3, 0.16], lLoad: 0.58 },
      { s: 0.46, P: [-0.04, 0, -0.14], hips: [6, -18, 0], chest: [14, -12, 0], ra: [39, 45, 108, -36], rh: [0.32, 0.22, 1.24], la: [14, 40, 104, -6], // stance
        rToe: 25, r: [-0.17, 0.2], rLoad: 0.45, lToe: 5, l: [0.22, 0.13], lLoad: 0.55 },
    ],
  },
  // For somebody who hangs in the air above him, out of a launcher: he jumps. The
  // knees dip, the arm goes straight up with all of him under it, and the fist is
  // in his belly. How high that is comes from `Animator.leap`; the places are those
  // of a body whose skates have just left the ground. The next fist finds him in
  // the air as a rule, and goes with the turn of the hips alone.
  hopJab: {
    hit: { by: "lh", up: 1.2, gives: 0, far: 4 },
    out: HOP,
    // prettier-ignore
    keys: [
      { s: 0.022, P: [0.08, -0.03, -0.32], hips: [14, -14, 2], chest: [28, -26, 6], ra: [24, 44, 112, -20], rhw: 0, la: [-24, 26, 124, 30], lh: [0.2, 0.26, 0.9], // dips
        rToe: 26, rPitch: 14, r: [-0.16, 0.2], lToe: 5, l: [0.2, 0.14] },
      { s: 0.048, P: [0.24, -0.06, -0.06], hips: [0, -34, 4], chest: [2, -42, 10], ra: [-10, 44, 110, -10], la: [74, 30, 100, 20], lh: [0.44, 0.14, 1.52], // off
        rToe: 14, rPitch: 40, r: [-0.24, 0.17, 0.05], lToe: 5, l: [0.2, 0.12, 0.2] },
      { s: 0.07, P: [0.36, -0.08, 0.04], hips: [-10, -44, 6], chest: [-20, -58, 14], head: [-16, 0, 0], ra: [-34, 42, 112, 0], la: [164, 12, 6, 0], lh: [0.5, 0, 2.24], ls: [0.02, 0.03], // CONTACT
        rToe: 8, rPitch: 44, r: [-0.24, 0.14, 0.1], lToe: 5, lKnee: 6, l: [0.3, 0.1, 0.5] },
      { s: 0.1, P: [0.38, -0.08, 0.05], hips: [-12, -48, 6], chest: [-22, -66, 16], ra: [-36, 44, 108, 0], la: [168, 10, 6, 0], lh: [0.44, -0.04, 2.3], ls: [0.02, 0.03], // hangs
        rToe: 8, rPitch: 44, r: [-0.28, 0.14, 0.12], lToe: 5, lKnee: 6, l: [0.32, 0.1, 0.52] },
      { s: 0.17, P: [0.28, -0.03, 0], hips: [0, -22, 2], chest: [2, -26, 4], head: [0, 0, 0], ra: [16, 56, 84, -10], la: [84, 58, 60, 0], lhw: 0, ls: [0, 0], // comes down
        rToe: 10, rPitch: 26, r: [-0.16, 0.16, 0.06], lToe: 5, lPitch: 14, l: [0.14, 0.14, 0.12] },
      { s: 0.27, P: [0.12, 0, -0.2], hips: [14, -14, 0], chest: [26, -12, 0], ra: [14, 58, 78, 0], la: [26, 58, 74, 0], // the knees take it
        rToe: 16, r: [-0.14, 0.22], lToe: 10, l: [0.2, 0.18] },
      { s: 0.38, P: [-0.05, 0, -0.14], hips: [6, -25, 0], chest: [14, -20, 0], ra: [64, 10, 103, -33], la: [59, 32, 97, -18], // stance
        rToe: 25, r: [-0.18, 0.2], lToe: 5, l: [0.22, 0.14] },
    ],
  },
  hopCross: {
    hit: { by: "rh", up: 1.2, gives: 0, far: 4 },
    out: HOP,
    // prettier-ignore
    keys: [
      { s: 0.03, P: [0.26, 0, -0.1], hips: [4, -16, 1], chest: [8, -38, 5], ra: [34, 58, 122, -30], rh: [0.16, 0.44, 1.26], la: [112, 26, 40, 0], lhw: 0, // winds up behind the other fist
        rToe: 8, rPitch: 20, r: [-0.2, 0.17, 0.12], lToe: 5, l: [0.24, 0.12, 0.16] },
      { s: 0.055, P: [0.32, 0.05, -0.02], hips: [-3, 24, -3], chest: [-6, 12, -4], ra: [84, 58, 78, 0], rh: [0.44, 0.28, 1.66], la: [40, 36, 96, 0], // the hips turn
        rToe: 8, r: [0.06, 0.14, 0.32], lToe: 8, lPitch: 24, l: [-0.02, 0.13, 0.08] },
      { s: 0.075, P: [0.36, 0.08, 0.04], hips: [-10, 46, -6], chest: [-20, 58, -14], head: [-16, 0, 0], ra: [164, 12, 6, 0], rh: [0.5, 0, 2.24], rs: [0.02, 0.03], la: [-34, 42, 112, 0], // CONTACT
        rToe: 5, rKnee: 6, r: [0.3, 0.1, 0.5], lToe: 8, lPitch: 44, l: [-0.24, 0.14, 0.1] },
      { s: 0.105, P: [0.38, 0.08, 0.05], hips: [-12, 52, -6], chest: [-22, 68, -16], ra: [168, 10, 6, 0], rh: [0.44, -0.04, 2.3], rs: [0.02, 0.03], la: [-36, 44, 108, 0], // hangs
        rToe: 5, rKnee: 6, r: [0.32, 0.1, 0.52], lToe: 8, lPitch: 44, l: [-0.28, 0.14, 0.12] },
      { s: 0.175, P: [0.28, 0.03, 0], hips: [0, 22, -2], chest: [2, 30, -4], head: [0, 0, 0], ra: [84, 58, 60, 0], rhw: 0, rs: [0, 0], la: [16, 56, 84, -10], // comes down
        rToe: 8, rPitch: 14, r: [0.12, 0.14, 0.12], lToe: 10, lPitch: 26, l: [-0.16, 0.16, 0.06] },
      { s: 0.275, P: [0.12, 0, -0.2], hips: [14, 0, 0], chest: [26, 6, 0], ra: [26, 58, 74, 0], la: [14, 58, 78, 0], // the knees take it
        rToe: 16, r: [-0.1, 0.22], lToe: 10, l: [0.18, 0.18] },
      { s: 0.4, P: [-0.05, 0, -0.14], hips: [6, -25, 0], chest: [14, -20, 0], ra: [64, 10, 103, -33], la: [12, 34, 118, -8], // stance
        rToe: 25, r: [-0.18, 0.2], lToe: 5, l: [0.22, 0.14] },
    ],
  },
  // The third goes up with the leg: he lies back under him, the right skate goes
  // straight up, and the left one hangs.
  hopKick: {
    hit: { by: "r", up: 1.2, gives: 0, far: 4, hop: 1.3 },
    out: HOP,
    // prettier-ignore
    keys: [
      { at: 0.42, P: [0.2, -0.04, -0.2], hips: [10, 0, 0], chest: [26, 8, 0], ra: [50, 50, 90, 0], rhw: 0, la: [24, 52, 90, 0], lhw: 0, // dips
        rToe: 8, rPitch: 30, r: [-0.2, 0.16, 0.08], lToe: 8, l: [0.22, 0.1] },
      { at: 0.74, P: [0.26, -0.05, -0.02], hips: [-16, 6, 0], chest: [-10, 4, 0], ra: [-10, 56, 60, 0], la: [40, 60, 56, 0], // knee up
        rToe: 8, rKnee: 4, r: [0.42, 0.08, 0.92], lToe: 8, lPitch: 24, l: [0.12, 0.11, 0.08] },
      { at: 1, P: [0.32, -0.06, 0.04], hips: [-46, 10, -4], chest: [-54, 8, -6], head: [26, 0, 0], ra: [-54, 46, 26, 0], la: [30, 86, 24, 0], // CONTACT
        rToe: 8, r: [0.7, 0.03, 1.98], lToe: 8, lKnee: 4, lPitch: 20, l: [0.14, 0.11, 0.22] },
      { at: 1, plus: 0.03, P: [0.34, -0.06, 0.05], hips: [-50, 10, -4], chest: [-60, 8, -6], ra: [-58, 48, 22, 0], la: [34, 90, 20, 0], // deep
        rToe: 8, r: [0.6, 0.03, 2.05], lToe: 8, lKnee: 4, lPitch: 24, l: [0.14, 0.11, 0.24] },
      { at: 1, plus: 0.1, P: [0.28, -0.02, 0], hips: [-12, 4, 0], chest: [-4, 4, 0], head: [0, 0, 0], ra: [10, 70, 50, 0], la: [30, 74, 46, 0], // folds
        rToe: 8, rKnee: 6, r: [0.42, 0.1, 0.72], lToe: 8, lPitch: 26, l: [0.02, 0.13, 0.06] },
      { at: 1, plus: 0.2, P: [0.12, 0, -0.2], hips: [14, 0, 0], chest: [26, 0, 0], ra: [14, 60, 70, 0], la: [24, 60, 70, 0], // the knees take it
        rToe: 12, r: [0.14, 0.2, 0.04], lToe: 12, l: [-0.02, 0.18] },
      { at: 3, P: [-0.05, 0, -0.14], hips: [6, -25, 0], chest: [14, -20, 0], ra: [64, 10, 103, -33], la: [12, 34, 118, -8], // stance
        rToe: 25, r: [-0.18, 0.2], lToe: 5, l: [0.22, 0.14] },
    ],
  },
  // Four of them in one flow, up the whole of him: the body slips away from the
  // hand that hits, dips under and comes up on the other side. After the first
  // he is less than a metre away, so the others are short and come from below.
  weave: {
    hit: [
      { by: "lh", up: 1.42 },
      { by: "rh", s: 0.172, up: 1.18 },
      { by: "lh", s: 0.287, up: 1.24 },
      { by: "rh", s: 0.402, up: 1.2 },
    ],
    out: OUT,
    // prettier-ignore
    keys: [
      { s: 0.026, P: [0.28, 0.02, -0.32], hips: [11, 0, 0], chest: [24, 14, -4], ra: [34, 24, 122, -30], rhw: 0, la: [56, 71, 127, 0], lh: [0.56, 0.3, 1.3], // left hand back
        rToe: 30, rPitch: 10, r: [-0.12, 0.3], rLoad: 0.5, lToe: 5, l: [0.64, 0.2], lLoad: 0.5 },
      { s: 0.06, P: [0.5, -0.15, -0.23], hips: [9, -36, 3], chest: [18, -50, 14], ra: [34, 24, 122, -30], rhw: 0, la: [-19, 121, 20, 70], lh: [1.42, 0.02, 1.52], // LEFT 1
        rToe: 36, rPitch: 24, r: [0, 0.28], rLoad: 0.42, lToe: 5, l: [0.86, 0.24], lLoad: 0.58 },
      { s: 0.08, P: [0.5, -0.17, -0.25], hips: [9, -40, 4], chest: [19, -58, 16], ra: [30, 26, 118, -28], rhw: 0, la: [-2, 119, 20, 53], lh: [1.5, -0.02, 1.52], // deep
        rToe: 36, rPitch: 26, r: [0, 0.29], rLoad: 0.46, lToe: 5, l: [0.86, 0.25], lLoad: 0.54 },
      { s: 0.126, P: [0.24, 0.02, -0.42], hips: [16, -10, 0], chest: [32, -34, 6], ra: [-71, 63, 86, 30], rh: [0.04, 0.46, 0.84], la: [57, 123, 104, 35], lh: [0.66, 0.2, 1.34], // under
        rToe: 32, rPitch: 14, r: [-0.18, 0.32], rLoad: 0.56, lToe: 6, l: [0.62, 0.22], lLoad: 0.44 },
      { s: 0.172, P: [0.18, 0.16, -0.27], hips: [8, 44, -6], chest: [15, 46, -17], ra: [18, 96, 53, 49], rh: [0.86, 0.06, 1.46], la: [34, 26, 124, -26], lhw: 0, // RIGHT 2
        rToe: 44, rPitch: 38, r: [-0.26, 0.34], rLoad: 0.24, lToe: 14, l: [0.42, 0.26], lLoad: 0.76 },
      { s: 0.198, P: [0.18, 0.18, -0.24], hips: [7, 52, -6], chest: [12, 66, -19], ra: [19, 121, 31, 48], rh: [0.88, -0.12, 1.6], la: [30, 28, 122, -24], lhw: 0, // deep
        rToe: 46, rPitch: 42, r: [-0.24, 0.34], rLoad: 0.2, lToe: 16, l: [0.42, 0.26], lLoad: 0.8 },
      { s: 0.242, P: [0.12, 0.05, -0.4], hips: [15, 14, 0], chest: [28, 36, -6], ra: [54, 124, 120, 30], rh: [0.5, 0.04, 1.3], la: [-88, 47, 116, 64], lh: [0.02, 0.5, 0.96], // under
        rToe: 32, rPitch: 16, r: [-0.24, 0.3], rLoad: 0.48, lToe: 10, l: [0.4, 0.24], lLoad: 0.52 },
      { s: 0.287, P: [0.16, -0.16, -0.22], hips: [6, -38, 5], chest: [9, -44, 16], ra: [36, 26, 122, -28], rhw: 0, la: [-19, 116, 20, 63], lh: [0.86, 0.06, 1.58], // LEFT 3
        rToe: 40, rPitch: 10, r: [-0.26, 0.32], rLoad: 0.7, lToe: 12, lPitch: 20, l: [0.38, 0.28], lLoad: 0.3 },
      { s: 0.314, P: [0.16, -0.18, -0.2], hips: [6, -44, 5], chest: [7, -64, 18], ra: [30, 28, 120, -26], rhw: 0, la: [10, 123, 29, 36], lh: [0.84, -0.16, 1.66], // deep
        rToe: 40, rPitch: 10, r: [-0.26, 0.32], rLoad: 0.74, lToe: 14, lPitch: 24, l: [0.38, 0.28], lLoad: 0.26 },
      { s: 0.358, P: [0.06, -0.08, -0.44], hips: [17, -36, 4], chest: [33, -50, 12], ra: [18, 61, 85, -66], rh: [-0.06, 0.42, 0.66], la: [44, 34, 112, -20], lhw: 0, // all the way down
        rToe: 38, rPitch: 14, r: [-0.28, 0.32], rLoad: 0.66, lToe: 6, l: [0.36, 0.24], lLoad: 0.34 },
      { s: 0.402, P: [0.24, 0.08, -0.1], hips: [0, 48, -5], chest: [4, 54, -12], ra: [65, 76, 67, 13], rh: [0.84, 0.05, 1.66], la: [10, 36, 104, -6], lhw: 0, // RIGHT 4
        rToe: 34, rPitch: 46, r: [-0.12, 0.28], rLoad: 0.24, lToe: 10, lPitch: 14, l: [0.36, 0.2], lLoad: 0.76 },
      { s: 0.445, P: [0.26, 0.1, -0.01], hips: [-5, 58, -5], chest: [-10, 74, -14], ra: [13, 120, 20, 70], rh: [0.76, 0, 2.04], la: [-20, 36, 92, 0], lhw: 0, // up through him
        rToe: 30, rPitch: 56, r: [0, 0.24], rLoad: 0.12, lToe: 10, lPitch: 34, l: [0.36, 0.18], lLoad: 0.88 },
      { s: 0.505, P: [0.2, 0.09, -0.02], hips: [-5, 54, -3], chest: [-12, 72, -10], ra: [13, 138, 20, 59], rh: [0.5, 0.02, 2.16], la: [-24, 38, 84, 0], lhw: 0, // stretch
        rToe: 28, rPitch: 48, r: [0, 0.22], rLoad: 0.2, lToe: 8, lPitch: 28, l: [0.32, 0.16], lLoad: 0.8 },
      { s: 0.62, P: [0.04, 0.02, -0.15], hips: [6, 6, 0], chest: [12, 14, -2], ra: [109, 66, 89, -58], rh: [0.5, 0.2, 1.56], la: [14, 38, 100, -8], lhw: 0, // back
        rToe: 26, rPitch: 10, r: [-0.08, 0.22], rLoad: 0.42, lToe: 5, l: [0.28, 0.15], lLoad: 0.58 },
      { s: 0.76, P: [-0.05, 0, -0.14], hips: [6, -25, 0], chest: [14, -20, 0], ra: [67, 14, 103, -35], rh: [0.31, 0.13, 1.44], la: [12, 34, 118, -8], lhw: 0, // stance
        rToe: 25, r: [-0.18, 0.2], rLoad: 0.45, lToe: 5, l: [0.22, 0.14], lLoad: 0.55 },
    ],
  },
  // Sits deep with both hands low at his hips and the elbows out, and comes up
  // out of the legs: both palms under his ribs, and on until the arms are long.
  // Then the arms fly apart, and he rolls on with his chest out: well?
  shove: {
    // The right hand is as far beside his middle as the left one.
    hit: { by: "rh", both: true, up: 1.26, side: -0.13, gives: 0.03 },
    out: OUT,
    // prettier-ignore
    keys: [
      { s: 0.055, P: [-0.06, 0, -0.32], hips: [16, -10, 0], chest: [26, -8, 0], ra: [6, 61, 97, -11], rh: [0.34, 0.42, 0.96], la: [-19, 60, 104, 18], lh: [0.4, 0.4, 0.96], // sinks
        rToe: 26, r: [-0.24, 0.3], rLoad: 0.6, lToe: 14, l: [0.26, 0.26], lLoad: 0.4 },
      { s: 0.13, P: [-0.12, 0, -0.46], hips: [24, 0, 0], chest: [38, 0, 0], ra: [-58, 29, 97, 28], rh: [0, 0.5, 0.7], rw: [-20, 0, 0], la: [-58, 29, 97, 28], lh: [0, 0.5, 0.7], lw: [-20, 0, 0], // LOAD
        rToe: 30, rPitch: 6, r: [-0.3, 0.34], rLoad: 0.66, lToe: 16, l: [0.3, 0.28], lLoad: 0.34 },
      { s: 0.172, P: [0.3, 0, -0.36], hips: [16, 0, 0], chest: [36, 0, 0], ra: [19, 66, 101, -24], rh: [0.76, 0.34, 0.86], la: [19, 66, 101, -24], lh: [0.76, 0.34, 0.86], // drive
        rToe: 28, rPitch: 22, r: [-0.24, 0.34], rLoad: 0.5, lToe: 10, l: [0.72, 0.26], lLoad: 0.5 },
      { s: 0.2, P: [0.76, 0, -0.24], hips: [10, 0, 0], chest: [30, 0, 0], ra: [119, 12, 41, -73], rh: [1.46, 0.13, 1.36], rw: [-62, 0, 0], la: [119, 12, 41, -73], lh: [1.46, 0.13, 1.36], lw: [-62, 0, 0], // CONTACT
        rToe: 26, rPitch: 44, r: [0.08, 0.3], rLoad: 0.26, lToe: 8, l: [0.98, 0.22], lLoad: 0.74 },
      { s: 0.245, P: [0.88, 0, -0.18], hips: [4, 0, 0], chest: [18, 0, 0], ra: [103, 3, 20, -68], rh: [1.64, 0.15, 1.38], rw: [-64, 0, 0], la: [103, 3, 20, -68], lh: [1.64, 0.15, 1.38], lw: [-64, 0, 0], // deep
        rToe: 26, rPitch: 48, r: [0.24, 0.3], rLoad: 0.12, lToe: 8, l: [1.06, 0.22], lLoad: 0.88 },
      { s: 0.3, P: [0.84, 0, -0.17], hips: [0, 0, 0], chest: [4, 4, 0], ra: [83, 40, 20, -62], rh: [1.4, 0.52, 1.36], rw: [-40, 0, 0], la: [84, 31, 20, -64], lh: [1.4, 0.5, 1.36], lw: [-40, 0, 0], // throws off
        rToe: 26, rPitch: 42, r: [0.24, 0.29], rLoad: 0.16, lToe: 8, l: [1.03, 0.22], lLoad: 0.84 },
      { s: 0.4, P: [0.58, 0.02, -0.17], hips: [-2, -4, 2], chest: [-8, 8, 4], ra: [-10, 62, 36, -30], rhw: 0, rw: [-10, 0, 0], la: [-6, 60, 38, -30], lhw: 0, lw: [-10, 0, 0], // well?
        rToe: 26, rPitch: 24, r: [0.14, 0.3], rLoad: 0.3, lToe: 8, l: [0.84, 0.22], lLoad: 0.7 },
      { s: 0.54, P: [0.24, 0.01, -0.17], hips: [2, -8, 0], chest: [4, -4, 0], ra: [-2, 52, 48, -20], rhw: 0, rw: [0, 0, 0], la: [2, 52, 48, -20], lhw: 0, lw: [0, 0, 0], // rolls on
        rToe: 26, rPitch: 6, r: [0, 0.28], rLoad: 0.44, lToe: 8, l: [0.5, 0.22], lLoad: 0.56 },
      { s: 0.8, P: [-0.05, 0, -0.14], hips: [6, -25, 0], chest: [14, -20, 0], ra: [14, 36, 84, -8], rhw: 0, la: [18, 36, 84, -8], lhw: 0, // stance
        rToe: 25, r: [-0.18, 0.28], rLoad: 0.45, lToe: 5, l: [0.24, 0.22], lLoad: 0.55 },
    ],
  },
  // Once round on one leg, as low as she goes: left hand at the ground, right
  // arm high behind, the other leg long all the way. Then she folds, and rises
  // with a straight back.
  sweep: {
    hit: { by: "r", gives: -0.1, far: 4.1, fast: 18 },
    out: ROUND,
    // prettier-ignore
    keys: [
      { s: 0.045, P: [0.2, 0.03, -0.36], turn: 16, hips: [15, 0, -8], chest: [31, -14, -22], ra: [-40, 60, 44, 0], rh: [0.15, 0.58, 1.06], la: [52, 14, 40, -20], lh: [0.74, 0.18, 0.61], // drops
        rToe: 8, rKnee: 18, r: [-0.22, 0.85, 0.22], lToe: 8, lPitch: 9, l: [0.37, 0.04] },
      { s: 0.09, P: [0.17, -0.37, -0.46], turn: 74, hips: [20, 0, -4], chest: [51, -10, -10], ra: [-56, 74, 14, 0], rhw: 0, la: [54, 28, 12, 0], lhw: 0, // CONTACT
        rToe: 8, r: [0.26, 1.4, 0.3], lToe: 8, lPitch: 17, l: [0.25, -0.28] },
      { s: 0.17, P: [-0.26, -0.25, -0.47], turn: 146, hips: [19, 0, 4], chest: [47, -10, 9], ra: [-54, 78, 12, 0], la: [50, 24, 14, 0], // left
        rToe: 8, r: [0.29, 1.15, 0.3], lToe: 8, lPitch: 17, l: [-0.15, -0.27] },
      { s: 0.25, P: [-0.26, 0.15, -0.46], turn: 214, hips: [16, 0, 1], chest: [40, -10, 5], ra: [-50, 76, 16, 0], la: [44, 28, 26, -20], // behind
        rToe: 8, r: [0.34, 0.71, 0.3], lToe: 8, lPitch: 17, l: [-0.18, 0.05] },
      { s: 0.34, P: [0.06, 0.19, -0.42], turn: 286, hips: [14, 0, 2], chest: [33, -8, 1], ra: [-36, 66, 36, 0], la: [20, 46, 60, -14], // right
        rToe: 8, r: [0.86, 0.41, 0.28], lToe: 8, lPitch: 15, l: [0.1, 0.14] },
      { s: 0.44, P: [0.08, 0.06, -0.34], turn: 332, hips: [8, 0, -2], chest: [20, 0, -4], ra: [-10, 56, 64, 0], la: [32, 38, 80, -14], // folds
        rToe: 8, rPitch: 8, r: [-0.02, 0.39], rLoad: 0.3, lToe: 8, l: [0.16, 0.2], lLoad: 0.7 },
      { s: 0.64, P: [-0.04, -0.02, -0.11], turn: 335, hips: [3, 0, -1], chest: [6, 6, -2], ra: [14, 34, 112, -14], la: [32, 30, 108, -18], // rises
        rToe: 8, r: [-0.08, 0.19], rLoad: 0.45, lToe: 8, l: [0.15, 0.19], lLoad: 0.55 },
    ],
  },
  // A corkscrew: the whole of him leans over to the left and turns about that
  // line with the legs wide, so that a skate comes round every half turn: right,
  // left, right. Last he stretches, one hand high and one at the heart, and falls
  // open.
  twist: {
    hit: [
      { by: "r", far: 4.1, fast: 18 },
      { by: "l", s: 0.243, far: 4.1 },
      { by: "r", s: 0.408, far: 4.1 },
    ],
    out: AIR,
    // prettier-ignore
    keys: [
      { s: 0.035, P: [0.08, 0.01, -0.34], turn: 4, hips: [15, 0, -7], chest: [27, -20, -12], ra: [-40, 50, 86, 0], rh: [0.08, 0.33, 1.02], la: [40, 20, 96, -20], lh: [0.6, 0.17, 0.88], // coils
        rToe: 8, r: [0.01, 0.5, 0.24], lToe: 8, l: [0.32, 0.08] },
      { s: 0.08, P: [0.18, -0.31, 0], turn: 76, cart: -24, hips: [6, 0, -16], chest: [15, -14, -32], ra: [-40, 70, 26, 0], rhw: 0, la: [84, 60, 30, 0], lhw: 0, // RIGHT 1
        rToe: 8, rKnee: -10, r: [0.32, 1.38, 0.98], lToe: 8, lKnee: 10, l: [0.06, 0.18, 0.42] },
      { s: 0.163, P: [-0.22, -0.02, 0.04], turn: 174, cart: -46, hips: [9, 0, -7], chest: [19, -10, -14], ra: [30, 40, 90, -10], la: [60, 40, 90, -10], // wide
        rToe: 8, r: [-0.07, 0.91, 0.86], lToe: 8, lKnee: 20, l: [-0.18, 0.6, 0.72] },
      { s: 0.247, P: [0.01, 0.35, 0], turn: 262, cart: -52, hips: [12, 0, 12], chest: [26, -8, 25], ra: [84, 60, 30, 0], la: [-40, 70, 26, 0], // LEFT 2
        rToe: 8, rKnee: 10, r: [0.12, 0.14, 0.46], lToe: 8, l: [-0.22, 1.4, 0.98] },
      { s: 0.33, P: [0.22, 0.02, 0.04], turn: 354, cart: -48, hips: [3, 0, -6], chest: [5, -10, -11], ra: [60, 40, 90, -10], la: [30, 40, 90, -10], // wide
        rToe: 8, rKnee: 20, r: [0.21, 0.64, 0.74], lToe: 8, l: [0.08, 0.91, 0.86] },
      { s: 0.413, P: [0.16, -0.32, 0], turn: 440, cart: -34, hips: [11, 0, -16], chest: [23, -14, -32], ra: [-36, 74, 26, 0], la: [104, 60, 30, 0], // RIGHT 3
        rToe: 8, rKnee: -10, r: [0.23, 1.4, 1], lToe: 8, lKnee: 10, l: [0.07, 0.17, 0.42] },
      { s: 0.54, P: [-0.08, 0.14, 0.02], turn: 600, cart: -10, hips: [0, 0, 0], chest: [0, -2, 0], ra: [160, 12, 24, 0], la: [64, 12, 122, -40], // closes
        rToe: 8, r: [0.01, -0.1, 0.08], lToe: 8, l: [-0.13, 0.06, 0.04] },
      { s: 0.74, P: [0.06, 0.01, 0], turn: 712, cart: 0, hips: [6, -6, 0], chest: [20, 10, 6], ra: [58, 86, 26, 0], la: [-16, 68, 40, 0], // falls open
        rToe: 8, r: [-0.16, 0.26, 0.26], lToe: 8, l: [0.3, 0.2, 0.2] },
    ],
  },
};

// The style moves are made of blows there are: the same way through the body, in
// the time of the move. Everything up to the contact `was` takes `now` seconds,
// and what follows comes as much later.
const late = (c, was, now, o = {}, k = 1) => {
  const at = (s) => (s <= was ? (s * now) / was : now + (s - was) * k),
    hit = [c.hit].flat().map((h) => (h.s ? { ...h, s: at(h.s) } : h));
  return {
    ...c,
    hit: hit.length > 1 ? hit : hit[0],
    keys: c.keys.map((k) => (k.s ? { ...k, s: at(k.s) } : k)),
    ...o,
  };
};
const few = (c, n) => ({ ...c, hit: c.hit.slice(0, n) }),
  once = { ...CLIPS.twist, hit: CLIPS.twist.hit[0] };
Object.assign(CLIPS, {
  slip: late(CLIPS.side, MOVES.side.w, MOVES.slip.w),
  slipVeil: late(CLIPS.side, MOVES.side.w, MOVES.slipVeil.w),
  slipFast: late(
    few(CLIPS.weave, 3),
    MOVES.weave.w,
    MOVES.slipFast.w,
    {},
    MOVES.slipFast.multi / MOVES.weave.multi,
  ),
  circuit: few(CLIPS.weave, 3),
  circuitUp: CLIPS.upper,
  barge: late(CLIPS.shoulder, MOVES.shoulder.w, MOVES.barge.w),
  bulwark: late(CLIPS.shoulder, MOVES.shoulder.w, MOVES.bulwark.w),
  wreck: CLIPS.shove,
  demolish: late(CLIPS.heavy, MOVES.heavy.w, MOVES.demolish.w, {
    charged: undefined,
  }),
  lift: late(once, MOVES.twist.w, MOVES.lift.w, {}, 0.63),
  whirl: late(once, MOVES.twist.w, MOVES.whirl.w, {}, 0.63),
  feather: late(once, MOVES.twist.w, MOVES.feather.w, {}, 0.63),
  skyfall: CLIPS.airEnd,
  fake: late(CLIPS.light2, MOVES.light2.w, MOVES.fake.w),
  fakeShow: late(CLIPS.light2, MOVES.light2.w, MOVES.fakeShow.w),
  fakeSmoke: late(CLIPS.light2, MOVES.light2.w, MOVES.fakeSmoke.w),
  fakeHit: CLIPS.light3Vale,
  curtain: late(CLIPS.counter, MOVES.counter.w, MOVES.curtain.w),
});

// What each of the four does in a way of their own: what they say here is laid
// over the keys above, one after the other.
const OWN = [
  // Kiri
  {
    // She jumps on him: knees to the chin, then both skates stamp down through
    // him, and she is thrown up off him with her arms open.
    airEnd: {
      hit: { by: "r", up: 1.44 },
      out: AIR,
      // prettier-ignore
      keys: [
        { s: 0.035, P: [0.08, 0, 0.1], hips: [-14, 0, 0], chest: [28, 0, 0], ra: [58, 40, 84, 0], rh: [0.52, 0.38, 1.56], la: [64, 40, 80, 0], lh: [0.53, 0.4, 1.59], // knees up
          rToe: 8, rKnee: 12, r: [0.42, 0.1, 0.86], lToe: 8, lKnee: 12, l: [0.4, 0.1, 0.84] },
        { s: 0.068, P: [0.2, 0, 0.26], hips: [-30, 0, 0], chest: [40, 0, 0], ra: [52, 34, 70, 0], rhw: 0, la: [58, 34, 66, 0], lhw: 0, // BALL
          rToe: 8, rKnee: 12, r: [0.56, 0.09, 1.3], lToe: 8, lKnee: 12, l: [0.52, 0.09, 1.26] },
        { s: 0.11, P: [0.5, 0, 0.36], hips: [-22, 0, 0], chest: [0, 4, 3], ra: [108, 66, 24, 0], la: [122, 56, 20, 0], // CONTACT
          rToe: 8, r: [1.22, 0.08, 1], lToe: 8, l: [1.18, 0.1, 0.94] },
        { s: 0.14, P: [0.5, 0, 0.42], hips: [-8, 0, 0], chest: [12, 4, 5], ra: [128, 58, 14, 0], la: [146, 46, 12, 0], // deep
          rToe: 8, r: [1.02, 0.1, 0.62], lToe: 8, l: [0.96, 0.12, 0.58] },
        { s: 0.185, P: [0.42, 0, 0.4], hips: [8, 0, 0], chest: [14, 6, 8], ra: [112, 70, 16, 0], la: [150, 44, 14, 0], // through
          rToe: 8, r: [0.5, 0.12, 0.44], lToe: 8, l: [0.4, 0.14, 0.46] },
        { s: 0.27, P: [0.26, 0, 0.2], hips: [4, 6, 0], chest: [8, 10, 6], ra: [30, 76, 26, 0], la: [96, 70, 24, 0], // flung open
          rToe: 8, r: [0.02, 0.2, 0.42], lToe: 8, lKnee: 12, l: [0.34, 0.16, 0.54] },
        { s: 0.4, P: [0.1, 0, 0.04], hips: [6, 4, 0], chest: [18, 4, 0], ra: [10, 64, 48, 0], la: [16, 64, 46, 0], // opens
          rToe: 8, r: [0.22, 0.16, 0.26], lToe: 8, l: [0.04, 0.16, 0.3] },
      ],
    },
  },
  // Bo
  {
    // Bo hardly leaves the ground: he grows. Long legs, up on his toes, and the
    // whole of his arm. The third is no kick: both palms, as if he put him on a shelf.
    // prettier-ignore
    hopJab: [
      { P: [0.06, -0.02, -0.4], hips: [18, -12, 2], chest: [36, -20, 6], ra: [0, 56, 90, 0], la: [-34, 44, 104, 20], lh: [0.1, 0.42, 0.8], r: [-0.18, 0.3], l: [0.24, 0.24] },
      { P: [0.2, -0.04, -0.1], hips: [4, -26, 3], chest: [10, -34, 10], ra: [-16, 56, 80, 0], lh: [0.46, 0.24, 1.44], r: [-0.22, 0.27, 0.03], l: [0.18, 0.22, 0.03], lPitch: 26 },
      { P: [0.32, -0.05, 0.02], hips: [-6, -34, 6], chest: [-12, -48, 16], ra: [-30, 56, 74, 0], la: [160, 20, 10, 0], lh: [0.5, 0.06, 2.24], ls: [0.04, 0.03], r: [-0.14, 0.24, 0.05], l: [0.16, 0.2, 0.05], lKnee: 0, lPitch: 40 },
      { P: [0.34, -0.05, 0.03], hips: [-8, -38, 6], chest: [-14, -54, 18], ra: [-32, 58, 70, 0], lh: [0.46, 0.02, 2.3], ls: [0.04, 0.03], r: [-0.16, 0.24, 0.05], l: [0.16, 0.2, 0.05], lKnee: 0, lPitch: 40 },
      { chest: [6, -20, 6], ra: [10, 62, 64, 0], la: [70, 70, 50, 0], r: [-0.14, 0.25, 0.04], l: [0.16, 0.23, 0.04] },
      { P: [0.1, 0, -0.28], hips: [18, -8, 0], chest: [36, -8, 0], ra: [6, 62, 66, 0], la: [14, 62, 66, 0], r: [-0.16, 0.3], l: [0.22, 0.27] },
      { r: [-0.18, 0.28], l: [0.24, 0.22] },
    ],
    // prettier-ignore
    hopCross: [
      { P: [0.22, -0.02, -0.22], hips: [10, -12, 1], chest: [18, -32, 6], ra: [10, 74, 104, -10], rh: [0.04, 0.56, 1.06], la: [104, 40, 50, 0], r: [-0.18, 0.26, 0.03], l: [0.2, 0.23, 0.03] },
      { P: [0.28, 0.04, -0.06], chest: [2, 12, -6], rh: [0.42, 0.36, 1.6], r: [-0.12, 0.25, 0.04], l: [0.1, 0.24, 0.04] },
      { P: [0.32, 0.05, 0.02], hips: [-6, 38, -6], chest: [-12, 50, -16], ra: [160, 20, 10, 0], rh: [0.5, 0.06, 2.24], rs: [0.04, 0.03], la: [-30, 56, 74, 0], rKnee: 0, r: [0.14, 0.2, 0.05], rPitch: 40, l: [-0.14, 0.24, 0.05] },
      { P: [0.34, 0.05, 0.03], hips: [-8, 42, -6], chest: [-14, 58, -18], rh: [0.46, 0.02, 2.3], rs: [0.04, 0.03], la: [-32, 58, 70, 0], rKnee: 0, r: [0.14, 0.2, 0.05], rPitch: 40, l: [-0.16, 0.24, 0.05] },
      { chest: [6, 22, -6], ra: [70, 70, 50, 0], la: [10, 62, 64, 0], r: [0.12, 0.23, 0.04], l: [-0.14, 0.25, 0.04] },
      { P: [0.1, 0, -0.28], hips: [18, 0, 0], chest: [36, 4, 0], ra: [14, 62, 66, 0], la: [6, 62, 66, 0], r: [-0.12, 0.3], l: [0.2, 0.27] },
      { r: [-0.18, 0.28], l: [0.24, 0.22] },
    ],
    hopKick: {
      hit: { by: "rh", both: true, up: 1.2, gives: 0, far: 4 },
      out: HOP,
      // prettier-ignore
      keys: [
        { at: 0.46, P: [0.12, 0, -0.42], hips: [20, 0, 0], chest: [34, 0, 0], ra: [36, 70, 128, -30], rh: [0.36, 0.36, 1.2], rw: [-30, 0, 0], la: [36, 70, 128, -30], lh: [0.36, 0.36, 1.2], lw: [-30, 0, 0], // under the weight
          rToe: 24, r: [-0.12, 0.3], lToe: 24, l: [0.14, 0.3] },
        { at: 0.76, P: [0.22, 0, -0.16], hips: [4, 0, 0], chest: [6, 0, 0], ra: [90, 60, 110, -30], rh: [0.46, 0.3, 1.66], la: [90, 60, 110, -30], lh: [0.46, 0.3, 1.66], // out of the legs
          rToe: 16, rPitch: 20, r: [-0.14, 0.27, 0.02], lToe: 16, lPitch: 16, l: [0.1, 0.27, 0.02] },
        { at: 1, P: [0.3, 0, 0.02], hips: [-6, 0, 0], chest: [-16, 0, 0], head: [-14, 0, 0], ra: [162, 14, 8, 0], rh: [0.48, 0.16, 2.22], rw: [-70, 0, 0], rs: [0.02, 0.03], la: [162, 14, 8, 0], lh: [0.48, 0.16, 2.22], lw: [-70, 0, 0], ls: [0.02, 0.03], // CONTACT
          rToe: 12, rPitch: 46, r: [-0.12, 0.23, 0.05], lToe: 12, lPitch: 40, l: [0.1, 0.23, 0.05] },
        { at: 1, plus: 0.035, P: [0.32, 0, 0.04], hips: [-8, 0, 0], chest: [-20, 0, 0], ra: [166, 14, 5, 0], rh: [0.44, 0.17, 2.3], rw: [-70, 0, 0], la: [166, 14, 5, 0], lh: [0.44, 0.17, 2.3], lw: [-70, 0, 0], // and up with him
          rToe: 12, rPitch: 48, r: [-0.14, 0.23, 0.05], lToe: 12, lPitch: 42, l: [0.1, 0.23, 0.05] },
        { at: 1, plus: 0.12, P: [0.24, 0, -0.02], hips: [4, 0, 0], chest: [4, 0, 0], head: [0, 0, 0], ra: [110, 80, 40, 0], rhw: 0, rw: [0, 0, 0], rs: [0, 0], la: [110, 80, 40, 0], lhw: 0, lw: [0, 0, 0], ls: [0, 0], // lets go
          rToe: 14, rPitch: 24, r: [-0.14, 0.26, 0.03], lToe: 14, lPitch: 20, l: [0.12, 0.26, 0.03] },
        { at: 1, plus: 0.22, P: [0.1, 0, -0.26], hips: [18, 0, 0], chest: [34, 0, 0], ra: [16, 66, 60, 0], la: [16, 66, 60, 0], // the knees take it
          rToe: 20, r: [-0.14, 0.3], lToe: 14, l: [0.2, 0.28] },
        { at: 3, P: [-0.05, 0, -0.14], hips: [6, -25, 0], chest: [14, -20, 0], ra: [50, 30, 96, -20], la: [40, 40, 96, -10], // stance
          rToe: 25, r: [-0.18, 0.28], lToe: 5, l: [0.24, 0.22] },
      ],
    },
    // prettier-ignore
    light1: [
      { P: [0.02, -0.04, -0.24], chest: [24, -26, 4], la: [-28, 46, 131, 52], rToe: 45, r: [-0.22, 0.36], l: [0.34, 0.22] },
      { P: [0.28, -0.08, -0.28], hips: [12, -36, 4], chest: [30, -38, 8], ra: [99, 12, 124, -53], la: [-18, 38, 135, 89], rToe: 52, rPitch: 4, r: [-0.2, 0.44], l: [0.64, 0.2] },
      { P: [0.6, -0.1, -0.31], hips: [14, -44, 6], chest: [36, -54, 13], ra: [87, 7, 109, -67], rh: [0.98, 0.26, 1.2], la: [-25, 134, 20, 108], lh: [1.6, 0.01, 1.32], rToe: 50, rPitch: 14, r: [-0.12, 0.5], l: [0.92, 0.18] },
      { P: [0.68, -0.11, -0.33], hips: [14, -46, 6], chest: [40, -62, 14], ra: [85, 3, 110, -68], rh: [1.06, 0.26, 1.16], la: [-6, 134, 20, 91], lh: [1.74, 0.02, 1.32], rToe: 50, rPitch: 18, r: [-0.04, 0.5], l: [0.98, 0.18] },
      { P: [0.66, -0.08, -0.32], hips: [13, -42, 4], chest: [38, -54, 10], ra: [81, 15, 113, -63], rh: [1.04, 0.26, 1.18], la: [-11, 114, 59, 85], lh: [1.52, 0.08, 1.3], rToe: 50, rPitch: 10, r: [0.06, 0.44], l: [0.96, 0.2] },
      { P: [0.34, -0.02, -0.24], chest: [26, -28, 3], ra: [49, 40, 119, -45], rh: [0.68, 0.24, 1.24], la: [21, 43, 126, 19], lh: [0.86, 0.18, 1.3], r: [0, 0.32], l: [0.6, 0.22] },
      { ra: [47, 10, 105, -40], la: [43, 23, 99, -22], r: [-0.18, 0.28], l: [0.24, 0.22] },
    ],
    // prettier-ignore
    light2: [
      { P: [0.54, 0, -0.29], chest: [32, -22, 3], ra: [-40, 34, 131, 90], rh: [0.7, 0.5, 1.36], rToe: 46, rPitch: 16, r: [0.02, 0.42], l: [0.9, 0.2] },
      { P: [0.62, 0.07, -0.29], hips: [12, 30, -4], chest: [34, 12, -7], ra: [-47, 47, 96, 117], rh: [1, 0.48, 1.42], la: [16, 46, 116, -8], rToe: 50, rPitch: 26, r: [0.02, 0.44], l: [0.96, 0.2] },
      { P: [0.7, 0.12, -0.3], hips: [13, 44, -6], chest: [36, 50, -13], ra: [-17, 134, 20, 76], rh: [1.66, 0.02, 1.34], la: [-16, 44, 120, -8], rToe: 36, rPitch: 40, r: [0.12, 0.43], l: [1.02, 0.22] },
      { P: [0.76, 0.13, -0.31], hips: [14, 50, -6], chest: [40, 66, -15], ra: [-9, 140, 20, 58], rh: [1.76, -0.16, 1.26], la: [-22, 44, 118, -8], rToe: 26, rPitch: 42, r: [0.18, 0.43], l: [1.06, 0.22] },
      { P: [0.74, 0.12, -0.3], hips: [13, 50, -5], chest: [40, 74, -11], ra: [-55, 117, 105, 79], la: [-20, 46, 114, -8], rToe: 26, rPitch: 32, r: [0.22, 0.38], l: [1.04, 0.2] },
      { P: [0.38, 0.04, -0.23], chest: [27, 30, -4], ra: [25, 44, 122, -28], r: [0.08, 0.32], l: [0.66, 0.2] },
      { ra: [47, 10, 105, -40], r: [-0.18, 0.28], l: [0.24, 0.22] },
    ],
    // prettier-ignore
    heavy: [
      { P: [-0.08, -0.1, -0.3], hips: [10, -34, 4], chest: [24, -34, 8], ra: [-62, 64, 110, 49], rh: [-0.02, 0.66, 1.06], rToe: 45, r: [-0.22, 0.42], l: [0.3, 0.22] },
      { P: [-0.2, -0.2, -0.36], hips: [8, -46, 8], chest: [14, -62, 22], ra: [-32, 125, 47, 110], rh: [-0.34, 0.9, 1.5], la: [72, 52, 50, -40], rToe: 54, r: [-0.26, 0.52], l: [0.38, 0.22] },
      { P: [0.08, -0.12, -0.36], hips: [12, -22, 5], chest: [24, -54, 14], ra: [-28, 115, 20, 91], rh: [-0.1, 0.94, 1.52], la: [66, 52, 60, -40], rToe: 54, r: [-0.24, 0.5], l: [0.64, 0.22] },
      { P: [0.44, 0.02, -0.34], hips: [14, 24, -3], chest: [30, 8, -4], ra: [64, 129, 20, 1], rh: [0.6, 0.7, 1.6], la: [30, 54, 96, -20], rToe: 56, r: [-0.14, 0.48], l: [0.88, 0.22] },
      { P: [0.72, 0.1, -0.31], hips: [16, 48, -6], chest: [38, 46, -13], ra: [25, 125, 66, 25], rh: [1.56, 0.02, 1.33], la: [-10, 48, 108, 0], rToe: 32, r: [0.2, 0.44], l: [1.06, 0.26] },
      { P: [0.86, 0.12, -0.39], hips: [21, 54, -7], chest: [52, 72, -16], ra: [29, 139, 93, 17], rh: [1.66, -0.32, 0.98], la: [-20, 52, 100, 0], rToe: 26, r: [0.3, 0.44], l: [1.14, 0.26] },
      { P: [0.88, 0.13, -0.44], hips: [23, 54, -6], chest: [64, 86, -14], ra: [-18, 110, 88, 16], rh: [1.46, -0.44, 0.46], la: [-16, 58, 92, 0], rToe: 26, r: [0.28, 0.44], l: [1.1, 0.26] },
      { P: [0.66, 0.09, -0.4], hips: [19, 46, -3], chest: [54, 68, -8], ra: [72, 77, 91, -77], rh: [1.22, -0.24, 0.56], la: [0, 54, 96, 0], r: [0.18, 0.38], l: [0.9, 0.24] },
      { P: [0.14, 0.02, -0.26], hips: [10, -10, 0], chest: [30, 0, 0], ra: [-1, 51, 115, -26], rh: [0.46, 0.2, 0.98], r: [-0.08, 0.32], l: [0.4, 0.22] },
      { ra: [48, 12, 105, -41], r: [-0.18, 0.28], l: [0.24, 0.22] },
    ],
    // prettier-ignore
    side: [
      { P: [0.08, -0.1, -0.28], hips: [10, -24, 4], chest: [26, -42, 13], ra: [-66, 81, 64, 57], rh: [-0.06, 0.84, 1.12], rToe: 48, r: [-0.16, 0.42], l: [0.44, 0.22] },
      { P: [0.4, 0.02, -0.3], hips: [12, 18, -2], chest: [28, 8, -4], ra: [-70, 78, 22, 91], rh: [0.68, 0.8, 1.24], la: [26, 50, 108, -8], rToe: 52, r: [-0.12, 0.46], l: [0.76, 0.22] },
      { P: [0.68, 0.09, -0.3], hips: [14, 46, -5], chest: [32, 44, -13], ra: [34, 115, 73, 12], rh: [1.48, 0.08, 1.34], la: [6, 48, 114, -4], rToe: 34, r: [0.14, 0.44], l: [0.98, 0.24] },
      { P: [0.8, 0.12, -0.34], hips: [15, 54, -5], chest: [38, 74, -16], ra: [-4, 141, 91, 35], rh: [1.44, -0.44, 1.12], la: [-8, 46, 112, 0], rToe: 26, r: [0.18, 0.44], l: [1.02, 0.24] },
      { P: [0.76, 0.14, -0.34], hips: [15, 54, -4], chest: [40, 92, -13], ra: [63, -23, 20, -35], rh: [0.84, -0.7, 0.92], la: [-14, 48, 106, 0], rToe: 26, r: [0.22, 0.42], l: [1, 0.24] },
      { P: [0.38, 0.05, -0.26], hips: [11, 24, 0], chest: [30, 40, -4], ra: [19, 29, 109, -53], rh: [0.68, -0.14, 1], la: [12, 50, 104, -8], r: [0.08, 0.34], l: [0.68, 0.22] },
      { ra: [48, 12, 105, -41], r: [-0.18, 0.28], l: [0.24, 0.22] },
    ],
    // prettier-ignore
    upper: [
      { P: [0.22, -0.12, -0.5], hips: [26, -28, 6], chest: [54, -36, 16], ra: [43, 24, 42, -84], rh: [0.26, 0.48, 0.44], la: [40, 60, 110, -20], lh: [0.77, -0.2, 0.59], rToe: 48, r: [-0.14, 0.42], l: [0.58, 0.24] },
      { P: [0.6, 0, -0.38], hips: [18, 12, 0], chest: [38, 2, 0], ra: [-27, 40, 97, 3], rh: [0.86, 0.38, 0.72], la: [14, 56, 112, -10], rToe: 50, r: [-0.02, 0.42], l: [0.88, 0.24] },
      { P: [0.9, 0.08, -0.16], hips: [6, 42, -5], chest: [12, 50, -12], ra: [30, 38, 114, 41], la: [-14, 48, 108, 0], r: [0.34, 0.36, 0.06], l: [1, 0.22] },
      { P: [0.92, 0.1, -0.06], hips: [0, 52, -5], chest: [-4, 66, -14], ra: [125, 77, 69, -36], la: [-24, 52, 90, 0], rKnee: 10, r: [0.62, 0.32, 0.3], l: [0.9, 0.2, 0.02] },
      { P: [0.76, 0.1, 0.03], hips: [-2, 50, -2], chest: [-12, 66, -9], ra: [10, 121, 63, 70], rh: [0.94, 0.02, 2.2], la: [-30, 56, 70, 0], rKnee: 14, r: [0.66, 0.28, 0.44], l: [0.44, 0.2, 0.16] },
      { P: [0.18, 0.02, -0.1], chest: [22, 12, -2], ra: [78, 78, 123, -16], la: [14, 54, 88, -4], r: [0.34, 0.24, 0.3], l: [0.02, 0.2, 0.24] },
    ],
    // prettier-ignore
    counter: [
      { P: [0.34, 0, -0.32], hips: [12, 6, 0], chest: [28, -8, 0], ra: [99, 122, 89, -46], rh: [0.6, 0.6, 1.46], la: [44, 54, 88, -10], lh: [0.89, 0.32, 1.02], rToe: 54, r: [-0.14, 0.44], l: [0.78, 0.2] },
      { P: [0.72, 0.1, -0.3], hips: [15, 48, -6], chest: [36, 48, -13], ra: [17, 124, 59, 28], rh: [1.58, 0.02, 1.33], la: [18, 54, 96, -6], rToe: 32, r: [0.22, 0.43], l: [1.06, 0.24] },
      { P: [0.92, 0.13, -0.36], hips: [19, 53, -7], chest: [48, 74, -16], ra: [35, 136, 97, 10], rh: [1.7, -0.32, 1.04], la: [-8, 52, 100, 0], rToe: 26, r: [0.34, 0.44], l: [1.14, 0.26] },
      { P: [0.94, 0.13, -0.42], hips: [22, 53, -6], chest: [60, 88, -13], ra: [-45, 102, 86, 39], rh: [1.48, -0.44, 0.48], la: [-14, 56, 94, 0], rToe: 26, r: [0.32, 0.44], l: [1.12, 0.26] },
      { P: [0.48, 0.06, -0.32], hips: [15, 26, -1], chest: [42, 44, -4], ra: [53, 43, 70, -58], rh: [1.02, -0.12, 0.7], la: [6, 54, 92, -6], r: [0.12, 0.36], l: [0.76, 0.24] },
      { ra: [48, 12, 105, -41], r: [-0.18, 0.28], l: [0.24, 0.22] },
    ],
    // prettier-ignore
    finisher: [
      { P: [0.07, -0.08, -0.42], turn: -30, hips: [17, 0, 2], chest: [42, -34, 1], ra: [-50, 60, 50, 0], rh: [-0.28, 0.57, 0.97], la: [50, 30, 84, 10], lh: [0.75, 0.04, 0.74], rPitch: 9, r: [0.06, 0.38], l: [0.25, 0.37] },
      { P: [0.32, -0.16, -0.26], turn: 46, hips: [11, 0, -5], chest: [33, -10, -21], ra: [-14, 66, 40, 0], la: [60, 40, 60, -20], r: [-0.28, 0.66, 0.6], l: [0.46, -0.25] },
      { P: [0.2, -0.61, -0.12], turn: 98, hips: [30, 0, -10], chest: [69, -28, -4], ra: [-60, 62, 8, 0], la: [122, 52, 12, 0], r: [-0.23, 1.66, 1.3], l: [0.13, -0.52] },
      { P: [-0.13, -0.6, -0.12], turn: 128, hips: [28, 0, 9], chest: [59, -28, 31], ra: [-56, 62, 10, 0], la: [116, 56, 16, 0], r: [-0.43, 1.56, 1.24], l: [-0.13, -0.49] },
      { P: [-0.35, 0.09, -0.32], turn: 200, hips: [-5, 0, -8], chest: [-20, -16, -20], ra: [-10, 84, 20, 0], la: [40, 84, 20, 0], r: [-0.6, 0.89, 0.62], l: [-0.44, 0.08] },
      { P: [0.13, 0.14, -0.48], turn: 296, hips: [12, 0, -16], chest: [31, -2, -49], ra: [-14, 76, 22, 0], la: [28, 76, 34, -10], rPitch: 20, r: [0.16, 0.59], l: [0.12, 0.52] },
      { P: [0.16, 0.05, -0.43], turn: 330, hips: [17, 0, -7], chest: [43, 6, -22], ra: [-10, 68, 34, 0], la: [26, 66, 46, -10], rPitch: 14, r: [-0.17, 0.54], l: [0.34, 0.38] },
      {},
    ],
    // prettier-ignore
    spin: [
      { P: [0, -0.06, -0.34], turn: -50, hips: [14, 0, 5], chest: [30, -52, 12], ra: [-34, 60, 44, 10], rh: [-0.49, 0.48, 0.99], la: [62, -8, 84, -50], lh: [0.24, -0.44, 1.07], rToe: 34, r: [-0.16, 0.42], l: [0.22, 0.3] },
      { P: [0.04, 0.04, -0.28], turn: 70, hips: [8, 0, -4], chest: [14, -14, -10], ra: [-8, 90, 6, 0], la: [18, 88, 8, 0], rToe: 22, r: [-0.26, 0.62, 0.12], l: [0.2, 0.26] },
      { P: [0, 0.06, -0.28], turn: 186, hips: [8, 0, -7], chest: [12, -4, -14], ra: [2, 92, 6, 0], la: [6, 88, 6, 0], rToe: 14, r: [0.02, 0.56, 0.1], l: [0.06, 0.18] },
      { P: [0.02, 0.02, -0.32], turn: 286, hips: [12, 0, -3], chest: [20, 8, -8], ra: [10, 88, 10, 0], la: [-4, 84, 12, 0], r: [0.14, 0.52, 0.02], l: [0, 0.24] },
      { P: [0.1, -0.08, -0.38], turn: 346, hips: [18, 0, 4], chest: [38, 30, 6], ra: [40, 62, 40, -20], la: [-30, 66, 34, 0], r: [0.18, 0.46], rLoad: 0.7, l: [-0.1, 0.32], lLoad: 0.3 },
      { P: [-0.02, 0, -0.18], turn: 338, hips: [8, 0, 0], chest: [20, 6, 0], ra: [34, 26, 104, -24], la: [18, 40, 104, -14], r: [-0.14, 0.26], l: [0.2, 0.22] },
    ],
    // prettier-ignore
    crescent: [
      { P: [0.09, 0.13, -0.34], turn: 6, hips: [14, 0, -17], chest: [29, -26, -31], ra: [-40, 60, 40, 0], rh: [-0.06, 0.39, 1.22], la: [64, 40, 60, -20], lh: [0.73, 0.47, 0.78], r: [-0.26, 0.72, 0.16], l: [0.34, 0.19] },
      { P: [0.36, -0.23, -0.24], turn: 70, hips: [25, 0, -13], chest: [56, -20, -29], ra: [-56, 80, 12, 0], la: [70, 58, 18, 0], r: [0.26, 1.31, 0.9], l: [0.36, -0.27] },
      { P: [-0.2, -0.32, -0.22], turn: 148, hips: [17, 0, 1], chest: [48, -18, 1], ra: [-54, 80, 14, 0], la: [60, 64, 22, 0], r: [0.12, 1.25, 0.86], l: [-0.22, -0.33] },
      { P: [-0.24, 0.15, -0.28], turn: 220, hips: [-3, 0, -5], chest: [-4, -10, -17], ra: [-20, 76, 24, 0], la: [36, 66, 40, -10], r: [-0.04, 0.83, 0.46], l: [-0.3, 0.17] },
      { P: [0.1, 0.2, -0.38], turn: 296, hips: [7, 0, -14], chest: [19, -2, -40], ra: [-20, 72, 34, 0], la: [36, 60, 50, -12], rPitch: 14, r: [0.26, 0.57], rLoad: 0.5, l: [0.02, 0.46], lLoad: 0.5 },
      { P: [0.13, 0.15, -0.32], turn: 334, hips: [11, 0, -10], chest: [34, 6, -21], rPitch: 12, r: [-0.19, 0.62], rLoad: 0.3, l: [0.27, 0.31], lLoad: 0.7 },
      {},
    ],
    // prettier-ignore
    airLight: [
      { P: [0.12, -0.01, 0.02], turn: 6, hips: [-10, 0, -1], chest: [4, 0, 0], ra: [-16, 58, 76, 0], rh: [0.33, 0.5, 1.2], la: [-10, 60, 76, 0], lh: [0.37, 0.49, 1.24], rKnee: 14, r: [0.51, 0.15, 1], lKnee: 26, l: [0.02, 0.16, 0.38] },
      { P: [0.46, -0.13, 0], turn: 20, hips: [-25, 0, -13], chest: [-25, -8, -18], ra: [-50, 76, 44, 0], la: [-42, 80, 44, 0], r: [1.44, 0.55, 1.18], lKnee: 34, l: [0.34, 0.07, 0.56] },
      { P: [0.5, -0.17, 0], turn: 24, hips: [-26, 0, -16], chest: [-28, -8, -21], ra: [-56, 78, 40, 0], la: [-48, 82, 40, 0], r: [1.46, 0.65, 1.2], lKnee: 36, l: [0.37, 0.03, 0.58] },
      { P: [0.34, -0.05, 0.02], turn: 12, hips: [-7, 0, -4], chest: [5, -4, -3], ra: [-16, 62, 64, 0], la: [-8, 66, 64, 0], rKnee: 14, r: [0.74, 0.28, 0.7], lKnee: 24, l: [0.27, 0.13, 0.48] },
      { P: [0.08, 0, 0], turn: 2, hips: [6, 0, 0], chest: [22, 0, 1], ra: [6, 54, 76, 0], la: [12, 54, 76, 0], r: [0.15, 0.19, 0.36], l: [0.13, 0.18, 0.32] },
    ],
    // prettier-ignore
    dive: [
      { hips: [-2, 0, 0], chest: [30, 0, 0], ra: [150, 56, 76, -30], la: [150, 56, 76, -30], rKnee: 24, r: [0.4, 0.15, 0.78], lKnee: 24, l: [0.38, 0.15, 0.8] },
      { hips: [-34, 0, 0], chest: [-42, 0, 0], head: [28, 0, 0], ra: [84, 92, 60, 0], la: [84, 92, 60, 0], rKnee: 8, r: [0.62, 0.1, 0.36], lKnee: 8, l: [0.58, 0.12, 0.4] },
      { hips: [-10, 0, 0], chest: [8, 0, 0], ra: [16, 72, 70, 0], la: [16, 72, 70, 0], rKnee: 26, r: [0.36, 0.13, 0.58], lKnee: 26, l: [0.34, 0.14, 0.6] },
      { hips: [2, 0, 0], chest: [-6, 0, 0], ra: [128, 56, 40, 0], la: [128, 56, 40, 0], rKnee: 8, r: [0.1, 0.12, 0.03], lKnee: 8, l: [0.06, 0.13, 0.05] },
      { chest: [-2, 0, 0], ra: [100, 78, 44, 0], la: [100, 78, 44, 0], r: [-0.08, 0.17, 0.12], l: [0.08, 0.18, 0.2] },
      { ra: [24, 70, 50, 0], la: [24, 70, 50, 0] },
    ],
    // prettier-ignore
    slam: [
      { P: [0.02, 0, -0.06], hips: [26, 0, 0], chest: [66, 0, 0], head: [-20, 0, 0], ra: [83, 3, 20, -83], rh: [0.66, 0.1, 0.52], la: [84, 3, 20, -83], lh: [0.66, 0.1, 0.54], rToe: 26, rPitch: 0, r: [0.18, 0.28], rLoad: 0.6, lToe: 24, lPitch: 24, lKnee: -10, l: [-0.22, 0.27], lLoad: 0.4 },
      { P: [0.04, 0, -0.55], hips: [36, 0, 0], chest: [76, 0, 0], head: [-34, 0, 0], ra: [86, -1, 20, -76], rh: [0.6, 0.09, 0.09], la: [86, -1, 20, -76], lh: [0.6, 0.09, 0.1], lhw: 1, rToe: 34, rPitch: 0, r: [0.24, 0.4], rLoad: 0.65, lToe: 26, lPitch: 70, lKnee: -30, l: [-0.5, 0.32], lLoad: 0.35 },
      { P: [0.04, 0, -0.59], hips: [38, 0, 0], chest: [80, 0, 0], head: [-38, 0, 0], ra: [90, -3, 20, -77], rh: [0.6, 0.09, 0.12], la: [91, -3, 20, -77], lh: [0.6, 0.09, 0.13], rToe: 34, rPitch: 0, r: [0.24, 0.42], rLoad: 0.65, lToe: 26, lPitch: 76, lKnee: -30, l: [-0.54, 0.33], lLoad: 0.35 },
      { P: [0.03, 0, -0.58], hips: [36, 0, 0], chest: [74, 0, 0], head: [-36, 0, 0], ra: [86, -1, 20, -78], rh: [0.59, 0.1, 0.13], la: [86, -1, 20, -78], lh: [0.59, 0.1, 0.14], rToe: 34, rPitch: 0, r: [0.24, 0.42], rLoad: 0.65, lToe: 26, lPitch: 74, lKnee: -30, l: [-0.53, 0.33], lLoad: 0.35 },
      { P: [0, 0, -0.36], hips: [18, 0, 0], chest: [32, 0, 0], head: [-16, 0, 0], ra: [18, 44, 70, 0], rhw: 0, la: [22, 44, 72, 0], lhw: 0, rToe: 26, rPitch: 0, r: [0.2, 0.32], rLoad: 0.58, lToe: 28, lPitch: 26, lKnee: -8, l: [-0.32, 0.29], lLoad: 0.42 },
      { hips: [6, 12, 0], chest: [14, 8, 0], head: [0, 0, 0], ra: [18, 34, 104, -6], rhw: 0, lhw: 0, rToe: 5, r: [0.2, 0.15], rLoad: 0.55, lToe: 25, l: [-0.16, 0.22], lLoad: 0.45 },
    ],
    // prettier-ignore
    shoulder: [
      { P: [0.6, 0.04, -0.36], hips: [30, 27, -4], chest: [64, 50, -8], head: [-4, 0, 0], ra: [30, 34, 136, -40], rh: [0.96, -0.18, 0.83], la: [-9, 34, 118, -27], rToe: 32, rPitch: 42, r: [-0.14, 0.46], l: [0.98, 0.26] },
      { P: [0.76, 0.06, -0.3], hips: [32, 38, -6], chest: [62, 64, -12], head: [-2, 0, 0], ra: [36, 36, 136, -44], la: [-12, 19, 129, -2], rToe: 30, rPitch: 48, r: [-0.02, 0.46], l: [1.06, 0.27] },
      { P: [0.9, 0.09, -0.12], hips: [8, 46, -8], chest: [14, 84, -24], head: [0, 0, 0], ra: [70, 66, 90, -50], la: [29, 122, 83, -72], rToe: 26, rPitch: 48, r: [0.2, 0.46], l: [1.12, 0.28] },
      { P: [0.82, 0.09, -0.15], hips: [10, 45, -6], chest: [20, 78, -18], ra: [44, 80, 64, -30], la: [40, 95, 63, -90], rToe: 26, r: [0.18, 0.42], l: [1.06, 0.26] },
      { P: [0.42, 0.06, -0.24], hips: [12, 24, -1], chest: [30, 36, -4], ra: [0, 66, 64, 4], la: [-6, 60, 62, -4], rToe: 28, r: [0.04, 0.36], l: [0.68, 0.24] },
      {},
    ],
    // prettier-ignore
    elbow: [
      { ra: [168, 1, 126, -92], la: [86, 68, 160, -113], r: [-0.4, 0.3, 0.66], lKnee: 20, l: [0.2, 0.28, 0.7] },
      { ra: [128, -23, 101, -127], la: [126, 50, 133, -143], r: [-0.42, 0.3, 0.76], lKnee: 20, l: [0.06, 0.28, 0.74] },
      { ra: [102, 50, 126, -108], la: [65, 70, 115, -90], r: [-0.26, 0.3, 0.52], l: [0.14, 0.28, 0.5] },
      {},
    ],
  },
  // Juno
  {
    // Juno: one line from the toe that hangs to the fist, and in the third the leg
    // stands straight up beside her like the hand of a clock.
    // prettier-ignore
    hopJab: [
      { P: [0.08, -0.02, -0.28], chest: [16, -24, 4], ra: [-10, 24, 90, 0], la: [-20, 14, 110, 20], lh: [0.24, 0.18, 0.96] },
      { P: [0.24, -0.04, -0.04], chest: [-4, -40, 6], ra: [-30, 24, 60, 0], r: [-0.18, 0.12, 0.04], l: [0.14, 0.09, 0.12] },
      { P: [0.36, -0.05, 0.05], hips: [-12, -50, 4], chest: [-22, -70, 8], ra: [-44, 26, 20, 0], la: [172, 6, 2, 0], r: [-0.3, 0.1, 0.12], lKnee: 0, l: [0.12, 0.07, 0.34] },
      { P: [0.38, -0.05, 0.06], hips: [-14, -54, 4], chest: [-24, -78, 10], ra: [-46, 28, 16, 0], la: [174, 6, 2, 0], r: [-0.34, 0.1, 0.14], lKnee: 0, l: [0.12, 0.07, 0.36] },
      { chest: [0, -30, 2], ra: [0, 60, 30, 0], la: [110, 60, 20, 0], r: [-0.18, 0.12, 0.06], l: [0.1, 0.1, 0.1] },
      { chest: [16, -12, 0], ra: [10, 64, 40, 0], la: [30, 62, 40, 0] },
      {},
    ],
    // prettier-ignore
    hopCross: [
      { chest: [2, -36, 3], ra: [30, 40, 116, -20], la: [130, 20, 16, 0], r: [-0.2, 0.12, 0.12], l: [0.16, 0.09, 0.14] },
      { chest: [-10, 14, -3], la: [50, 40, 50, 0], r: [-0.02, 0.1, 0.24], l: [-0.04, 0.1, 0.08] },
      { P: [0.36, 0.05, 0.05], hips: [-12, 52, -4], chest: [-22, 72, -8], ra: [172, 6, 2, 0], la: [-44, 26, 20, 0], rKnee: 0, r: [0.12, 0.07, 0.34], l: [-0.3, 0.1, 0.12] },
      { P: [0.38, 0.05, 0.06], hips: [-14, 56, -4], chest: [-24, 80, -10], ra: [174, 6, 2, 0], la: [-46, 28, 16, 0], rKnee: 0, r: [0.12, 0.07, 0.36], l: [-0.34, 0.1, 0.14] },
      { chest: [0, 32, -2], ra: [110, 60, 20, 0], la: [0, 60, 30, 0], r: [0.1, 0.1, 0.1], l: [-0.18, 0.12, 0.06] },
      { chest: [16, 8, 0], ra: [30, 62, 40, 0], la: [10, 64, 40, 0] },
      {},
    ],
    // prettier-ignore
    hopKick: [
      { P: [0.18, -0.02, -0.2], chest: [14, 6, 0], ra: [30, 50, 50, 0], la: [30, 50, 50, 0], r: [-0.26, 0.12, 0.1], l: [0.18, 0.08] },
      { hips: [-8, 4, 0], chest: [-4, 2, 0], ra: [10, 70, 30, 0], la: [30, 70, 30, 0], rKnee: 0, r: [0.5, 0.05, 0.8], l: [0.1, 0.08, 0.03] },
      { P: [0.34, -0.04, 0.05], hips: [-36, 6, -2], chest: [-34, 4, -2], head: [14, 0, 0], ra: [-20, 84, 6, 0], la: [20, 84, 6, 0], r: [0.62, 0.02, 2.04], lKnee: 0, lPitch: 34, l: [0.04, 0.07, 0.07] },
      { P: [0.35, -0.04, 0.06], hips: [-40, 6, -2], chest: [-38, 4, -2], ra: [-22, 88, 4, 0], la: [22, 88, 4, 0], r: [0.52, 0.02, 2.1], lKnee: 0, lPitch: 36, l: [0.03, 0.07, 0.08] },
      { hips: [-10, 2, 0], chest: [-6, 2, 0], ra: [0, 80, 16, 0], la: [20, 80, 16, 0], rKnee: 0, r: [0.56, 0.06, 0.78], l: [0, 0.09, 0.04] },
      { chest: [16, 0, 0], ra: [0, 68, 34, 0], la: [20, 68, 34, 0] },
      {},
    ],
    // prettier-ignore
    light1: [
      { P: [0.06, -0.04, -0.24], hips: [4, -40, 2], chest: [8, -50, 3], ra: [10, 62, 66, 0], rh: [-0.13, 0.66, 1.1], la: [-51, 22, 123, 87], rToe: 48, r: [-0.24, 0.2] },
      { P: [0.3, -0.06, -0.31], hips: [4, -56, 3], chest: [8, -68, 6], ra: [-6, 80, 40, 0], rhw: 0, la: [-55, 26, 105, 123], rToe: 54, rPitch: 0, r: [-0.26, 0.24], l: [0.74, 0.06] },
      { P: [0.58, -0.07, -0.36], hips: [4, -66, 3], chest: [9, -84, 8], ra: [-12, 98, 14, 0], rhw: 0, la: [37, 119, 20, 23], rToe: 56, rPitch: 6, r: [-0.24, 0.26], l: [1.06, 0.04] },
      { P: [0.63, -0.08, -0.38], hips: [4, -68, 3], chest: [10, -90, 9], ra: [-14, 104, 10, 0], rhw: 0, la: [48, 125, 20, 13], rToe: 56, rPitch: 8, r: [-0.18, 0.26], l: [1.12, 0.04] },
      { P: [0.6, -0.07, -0.36], hips: [4, -64, 3], chest: [9, -84, 8], ra: [-12, 98, 18, 0], rhw: 0, la: [43, 124, 20, 7], lh: [1.42, 0.05, 1.42], rToe: 54, rPitch: 6, r: [-0.1, 0.26], l: [1.08, 0.05] },
      { P: [0.28, -0.02, -0.24], hips: [5, -42, 0], chest: [9, -44, 2], ra: [8, 66, 60, 0], rhw: 0, la: [13, 61, 105, 40], rToe: 50, r: [-0.06, 0.2], l: [0.6, 0.1] },
      { ra: [22, 44, 84, -10], rhw: 0 },
    ],
    // prettier-ignore
    light2: [
      { P: [0.5, 0, -0.34], hips: [5, -8, 0], chest: [10, -36, 3], ra: [-47, 103, 88, 100], rh: [0.56, 0.44, 1.46], la: [58, 40, 60, 0], lh: [1.18, 0.13, 1.12], r: [-0.02, 0.28], l: [0.96, 0.1] },
      { P: [0.56, 0.06, -0.35], hips: [5, 34, -2], chest: [10, 10, -4], ra: [-13, 119, 45, 52], rh: [0.98, 0.36, 1.5], la: [10, 44, 84, 0], r: [-0.04, 0.32], l: [0.98, 0.12] },
      { P: [0.64, 0.1, -0.36], hips: [5, 60, -4], chest: [11, 62, -9], ra: [-5, 113, 20, 45], la: [-8, 58, 72, 0], rToe: 20, rPitch: 48, r: [0, 0.34], l: [1.02, 0.14] },
      { P: [0.69, 0.11, -0.38], hips: [5, 66, -4], chest: [12, 80, -11], la: [-14, 74, 34, 0], rToe: 14, rPitch: 52, r: [0.04, 0.34], l: [1.05, 0.14] },
      { P: [0.64, 0.1, -0.35], hips: [5, 64, -3], chest: [12, 92, -8], ra: [-65, 75, 72, 85], la: [-12, 84, 14, 0], rToe: 16, rPitch: 40, r: [0.1, 0.3], l: [1, 0.13] },
      { P: [0.32, 0.04, -0.23], hips: [5, 24, 0], chest: [10, 38, -2], ra: [16, 52, 102, -5], la: [8, 70, 56, 0], l: [0.62, 0.12] },
      { la: [24, 44, 84, -10] },
    ],
    // prettier-ignore
    heavy: [
      { P: [-0.08, -0.06, -0.24], hips: [4, -48, 2], chest: [6, -58, 3], ra: [117, 62, 115, -81], rh: [-0.02, 0.36, 1.44], la: [60, 70, 40, -10], lh: [0.69, 0.05, 1.25], rToe: 48, r: [-0.24, 0.24], l: [0.36, 0.08] },
      { P: [-0.2, -0.12, -0.34], hips: [2, -64, 3], chest: [2, -84, 8], ra: [111, 32, 71, -23], rh: [-0.42, 0.44, 1.56], la: [12, 92, 6, 0], rToe: 58, r: [-0.28, 0.28], lPitch: -24, l: [0.54, 0.05] },
      { P: [0.1, -0.08, -0.36], hips: [4, -34, 2], chest: [6, -74, 6], ra: [128, 38, 34, -47], rh: [-0.14, 0.52, 1.56], la: [14, 90, 12, 0], rToe: 58, r: [-0.28, 0.3], l: [0.82, 0.06] },
      { P: [0.48, 0, -0.36], hips: [5, 26, -1], chest: [9, 4, -2], ra: [69, 129, 84, -11], rh: [0.6, 0.42, 1.52], la: [20, 76, 40, 0], rToe: 54, r: [-0.2, 0.32], l: [1.06, 0.1] },
      { P: [0.78, 0.05, -0.36], hips: [5, 55, -3], chest: [11, 62, -8], ra: [-11, 120, 20, 25], rh: [1.58, 0.02, 1.34], la: [-10, 82, 12, 0], rToe: 25, rPitch: 34, r: [0.1, 0.32], l: [1.2, 0.12] },
      { P: [0.92, 0.07, -0.41], hips: [5, 60, -4], chest: [12, 86, -9], ra: [10, 122, 20, 1], rh: [1.78, -0.22, 1.28], la: [-14, 92, 4, 0], rToe: 20, rPitch: 32, r: [0.16, 0.32], l: [1.3, 0.12] },
      { P: [0.9, 0.07, -0.42], hips: [5, 60, -3], chest: [13, 92, -8], ra: [22, 127, 51, -21], rh: [1.62, -0.34, 1.2], la: [-12, 94, 6, 0], rToe: 20, rPitch: 30, r: [0.14, 0.32], l: [1.28, 0.12] },
      { P: [0.62, 0.05, -0.34], hips: [5, 44, -2], chest: [12, 66, -4], ra: [-29, 77, 127, 39], rh: [1.02, -0.2, 1.12], la: [-2, 86, 22, 0], r: [0.12, 0.28], l: [0.98, 0.12] },
      { P: [0.12, 0, -0.2], hips: [5, -12, 0], chest: [10, 0, 0], rh: [0.5, 0.14, 1.24], la: [18, 62, 62, -6], l: [0.4, 0.1] },
      { la: [24, 44, 84, -10] },
    ],
    // prettier-ignore
    side: [
      { P: [0.1, -0.06, -0.28], hips: [4, -34, 2], chest: [7, -58, 5], ra: [102, 66, 49, -67], rh: [-0.12, 0.66, 1.4], la: [30, 76, 40, 0], lh: [0.87, 0.1, 1.12], rToe: 50, r: [-0.18, 0.26], l: [0.56, 0.08] },
      { P: [0.42, 0.02, -0.33], hips: [5, 18, -1], chest: [9, 6, -2], ra: [13, 111, 20, 24], rh: [0.62, 0.68, 1.46], la: [12, 74, 60, 0], rToe: 54, r: [-0.18, 0.3], l: [0.88, 0.1] },
      { P: [0.72, 0.08, -0.34], hips: [5, 52, -3], chest: [11, 50, -8], ra: [41, 114, 65, -17], la: [-8, 78, 40, 0], rToe: 28, r: [0.06, 0.32], l: [1.08, 0.13] },
      { P: [0.78, 0.09, -0.37], hips: [5, 59, -4], chest: [12, 84, -9], ra: [148, 35, 20, -148], rh: [1.4, -0.52, 1.36], la: [-14, 88, 14, 0], rToe: 21, r: [0.08, 0.32], l: [1.12, 0.13] },
      { P: [0.72, 0.09, -0.36], hips: [5, 60, -3], chest: [12, 102, -8], ra: [123, 16, 20, -134], rh: [0.92, -0.84, 1.32], la: [-14, 92, 8, 0], rToe: 20, r: [0.1, 0.3], l: [1.08, 0.13] },
      { P: [0.36, 0.04, -0.26], hips: [5, 28, 0], chest: [10, 52, -3], ra: [56, 25, 93, -36], rh: [0.72, -0.3, 1.24], la: [4, 78, 40, 0], l: [0.72, 0.12] },
      { la: [24, 44, 84, -10] },
    ],
    // prettier-ignore
    upper: [
      { P: [0.24, -0.08, -0.48], hips: [10, -40, 3], chest: [18, -58, 8], ra: [50, 43, 69, -109], rh: [0.16, 0.4, 0.62], la: [50, 70, 60, 0], lh: [1.02, -0.06, 0.92], rToe: 50, r: [-0.16, 0.28], l: [0.6, 0.12] },
      { P: [0.6, 0, -0.34], hips: [6, 12, 0], chest: [12, 0, 0], ra: [-8, 51, 92, -7], la: [16, 70, 70, 0], r: [-0.02, 0.3], l: [0.9, 0.12] },
      { P: [0.88, 0.07, -0.1], hips: [-2, 50, -4], chest: [0, 58, -8], ra: [16, 56, 82, 58], la: [-16, 62, 60, 0] },
      { P: [0.9, 0.08, 0], hips: [-6, 64, -4], chest: [-12, 82, -9], ra: [28, 126, 20, 45], rh: [1.34, 0, 2.04], la: [-24, 54, 30, 0], rKnee: -14, r: [0.92, 0.12, 0.56], l: [0.86, 0.08, 0.02] },
      { P: [0.76, 0.07, 0.08], hips: [-8, 66, -2], chest: [-18, 88, -6], ra: [25, 152, 20, 29], rh: [0.9, 0, 2.32], la: [-26, 36, 12, 0], rKnee: -6, r: [0.92, 0.1, 0.78], l: [0.62, 0.05, 0.02] },
      { P: [0.18, 0.02, -0.06], chest: [8, 20, -2], ra: [90, 86, 106, -39], la: [4, 66, 50, 0], r: [0.42, 0.14, 0.4] },
    ],
    // prettier-ignore
    counter: [
      { P: [0.4, 0, -0.33], hips: [5, 4, 0], chest: [9, -16, 0], ra: [9, 115, 86, 36], rh: [0.6, 0.38, 1.5], la: [30, 78, 40, 0], lh: [0.86, 0.63, 1.09], rToe: 56, r: [-0.2, 0.3], l: [0.98, 0.1] },
      { P: [0.76, 0.05, -0.36], hips: [5, 54, -3], chest: [11, 60, -8], ra: [-17, 119, 20, 31], rh: [1.58, 0.02, 1.34], la: [0, 80, 24, 0], rToe: 26, rPitch: 34, r: [0.12, 0.32], l: [1.2, 0.12] },
      { P: [0.92, 0.07, -0.4], hips: [5, 59, -4], chest: [12, 88, -9], ra: [9, 123, 20, 1], rh: [1.74, -0.24, 1.28], la: [-12, 92, 6, 0], rToe: 21, rPitch: 34, r: [0.2, 0.32], l: [1.3, 0.12] },
      { P: [0.92, 0.07, -0.41], hips: [5, 59, -3], chest: [13, 94, -8], ra: [37, 139, 75, -32], rh: [1.56, -0.34, 1.22], la: [-14, 94, 4, 0], rToe: 21, rPitch: 32, r: [0.2, 0.32], l: [1.3, 0.12] },
      { P: [0.46, 0.04, -0.28], hips: [5, 28, -1], chest: [11, 48, -3], ra: [17, 53, 117, -15], rh: [0.86, -0.14, 1.12], la: [2, 82, 34, 0], r: [0.1, 0.26], l: [0.84, 0.12] },
      { la: [24, 44, 84, -10] },
    ],
    // prettier-ignore
    finisher: [
      { P: [0.04, -0.03, -0.34], turn: -28, hips: [8, 0, 2], chest: [15, -36, 3], ra: [-34, 28, 88, 0], rh: [-0.07, 0.36, 0.74], la: [62, 20, 96, 0], lh: [0.58, -0.03, 1.24], rPitch: 9, r: [-0.03, 0.29], l: [0.31, 0.28] },
      { P: [0.33, -0.22, -0.16], turn: 48, hips: [6, 0, -5], chest: [16, -10, -15], ra: [4, 24, 100, -20], la: [70, 14, 92, -20], r: [-0.1, 0.63, 0.86], l: [0.41, -0.3] },
      { P: [0.11, -0.62, -0.02], turn: 98, hips: [17, 0, -8], chest: [42, -34, -8], ra: [-52, 18, 8, 0], la: [72, 12, 112, -30], r: [-0.24, 1.7, 1.4], l: [0.06, -0.51] },
      { P: [-0.12, -0.6, -0.02], turn: 120, hips: [18, 0, 1], chest: [39, -34, 9], ra: [-48, 20, 14, 0], la: [70, 14, 110, -30], r: [-0.49, 1.57, 1.4], l: [-0.13, -0.48] },
      { P: [-0.42, -0.03, -0.12], turn: 184, hips: [0, 0, 2], chest: [-2, -20, 4], ra: [-20, 46, 60, 0], la: [54, 40, 90, -20], rKnee: 12, r: [-0.56, 0.62, 0.94], l: [-0.44, -0.03] },
      { P: [0.04, 0.11, -0.32], turn: 292, hips: [2, 0, -6], chest: [5, -6, -13], ra: [-20, 46, 60, 0], la: [44, 40, 84, -14], rPitch: 14, r: [0.07, 0.48], l: [0.08, 0.42] },
      { P: [0.07, 0.04, -0.26], turn: 330, hips: [3, 0, -2], chest: [9, 2, -5], ra: [-6, 34, 90, -10], la: [46, 30, 98, -16], rPitch: 10, r: [-0.21, 0.4], l: [0.28, 0.28] },
      {},
    ],
    // prettier-ignore
    finisherOn: [
      { P: [-0.43, 0.11, -0.28], turn: 194, hips: [-4, 0, -1], chest: [-5, -16, -5], ra: [30, 26, 104, -14], rh: [-0.17, 0.15, 1.25], la: [44, 24, 104, -20], lh: [-0.1, 0.19, 1.3], rPitch: 6, r: [-0.51, -0.19], lPitch: 17, l: [-0.32, -0.04] },
      { P: [-0.26, 0.43, -0.16], turn: 232, hips: [9, 0, -5], chest: [21, -18, -12], ra: [56, 20, 104, -16], la: [34, 20, 112, -20], r: [-0.3, -0.45], l: [-0.5, 0.67, 0.74] },
      { P: [0.08, 0.6, -0.04], turn: 262, hips: [23, 0, 7], chest: [49, -14, 7], ra: [70, 14, 112, -30], la: [-44, 18, 8, 0], rPitch: 12, r: [-0.02, -0.46], l: [-0.25, 1.66, 1.38] },
      { P: [0.14, 0.61, -0.04], turn: 268, hips: [22, 0, 9], chest: [50, -14, 12], ra: [72, 14, 112, -30], la: [-48, 20, 6, 0], rPitch: 12, r: [0.02, -0.46], l: [-0.1, 1.74, 1.4] },
      { P: [0.29, 0.5, -0.14], turn: 296, hips: [8, 0, 2], chest: [15, -8, 1], ra: [40, 44, 80, -10], la: [-6, 48, 50, 0], rPitch: 8, r: [0.27, -0.33], lKnee: 10, l: [0.27, 1, 0.76] },
      { P: [0.39, 0.31, -0.33], turn: 326, hips: [6, 0, -6], chest: [14, 4, -12], ra: [-26, 40, 60, 0], la: [34, 46, 76, -12], rPitch: 14, r: [0.12, 0.25], l: [0.62, 0.66] },
      { P: [0.35, 0.23, -0.28], turn: 332, hips: [5, 0, -3], chest: [12, 4, -7], ra: [-10, 32, 88, -10], la: [40, 36, 90, -14], rPitch: 10, r: [0.09, 0.25], l: [0.57, 0.51] },
      {},
    ],
    // prettier-ignore
    spin: [
      { P: [0.02, 0.02, -0.4], turn: -46, hips: [10, 0, 2], chest: [18, -46, 5], ra: [-20, 50, 60, 10], rh: [-0.27, 0.49, 0.79], la: [50, 10, 84, -50], lh: [0.33, -0.29, 0.92], r: [-0.1, 0.36], l: [0.16, 0.16] },
      { P: [-0.08, 0.02, -0.52], turn: 84, hips: [14, 0, -4], chest: [16, -20, -5], ra: [4, 88, 6, 0], la: [16, 88, 6, 0], rToe: 40, rPitch: 0, r: [0.24, 0.84, 0.1], l: [0.02, 0.02] },
      { P: [-0.1, 0.03, -0.56], turn: 206, hips: [14, 0, -5], chest: [14, -6, -6], ra: [6, 90, 4, 0], la: [8, 90, 4, 0], rToe: 40, r: [0.34, 0.86, 0.07], l: [0.02, 0] },
      { P: [-0.06, 0.02, -0.48], turn: 296, hips: [14, 0, -3], chest: [16, 4, -4], ra: [8, 88, 8, 0], la: [2, 86, 8, 0], rToe: 30, r: [0.22, 0.74, 0.03], l: [0.02, 0.03] },
      { P: [0, -0.02, -0.3], turn: 340, hips: [10, 0, 0], chest: [18, 14, 0], ra: [20, 62, 50, -8], la: [-8, 66, 44, 0], r: [-0.04, 0.4], l: [0.12, 0.14] },
      {},
    ],
    // prettier-ignore
    crescent: [
      { P: [0.16, 0.1, -0.4], turn: 8, hips: [8, 0, -15], chest: [13, -20, -33], ra: [-40, 58, 50, 0], rh: [0.03, 0.43, 1.07], la: [44, 14, 50, -20], lh: [0.72, 0.19, 0.74], r: [-0.26, 0.69, 0.14], l: [0.36, 0.11] },
      { P: [0.33, -0.25, -0.5], turn: 72, hips: [24, 0, -10], chest: [59, -12, -25], ra: [-54, 78, 10, 0], la: [52, 12, 8, 0], r: [0.28, 1.38, 0.36], lPitch: 14, l: [0.32, -0.27] },
      { P: [-0.23, -0.28, -0.5], turn: 152, hips: [20, 0, 3], chest: [50, -10, 12], ra: [-50, 78, 12, 0], la: [48, 12, 14, 0], r: [0.12, 1.29, 0.34], lPitch: 14, l: [-0.24, -0.27] },
      { P: [-0.22, 0.18, -0.46], turn: 224, hips: [-3, 0, 0], chest: [-13, -8, 7], ra: [-20, 74, 26, 0], la: [30, 54, 40, -10], r: [0.1, 0.85, 0.26], l: [-0.25, 0.2] },
      { P: [0.05, 0.17, -0.38], turn: 294, hips: [1, 0, -8], chest: [3, -4, -21], rPitch: 10, r: [0.28, 0.61], rLoad: 0.3, l: [0.06, 0.37], lLoad: 0.7 },
      { P: [0.09, 0.14, -0.31], turn: 332, hips: [5, 0, -7], chest: [16, 4, -13], rPitch: 8, r: [-0.21, 0.68], rLoad: 0.3, l: [0.25, 0.25], lLoad: 0.7 },
      {},
    ],
    // One fist, and the whole of her in one line behind it, from the knuckles to
    // the skate she kicks out at the back: straight down into him.
    airEnd: {
      hit: { by: "rh", up: 1.42 },
      out: AIR,
      // prettier-ignore
      keys: [
        { s: 0.032, P: [0.06, 0, 0.06], hips: [6, -20, 2], chest: [4, -32, 6], ra: [-53, -12, 132, 62], rh: [0.04, 0.34, 1.46], la: [-5, 67, 159, 36], lh: [0.5, 0.04, 1.44], // drawn back
          rToe: 8, r: [-0.24, 0.14, 0.56], lToe: 8, lKnee: 8, l: [0.2, 0.12, 0.56] },
        { s: 0.064, P: [0.14, -0.02, 0.2], hips: [14, -32, 4], chest: [6, -56, 12], ra: [67, 56, 58, 144], rh: [-0.2, 0.32, 1.68], la: [-24, -9, 165, 113], lh: [0.62, 0.06, 1.5], // LOAD
          rToe: 8, r: [-0.48, 0.12, 0.8], lToe: 8, lKnee: 10, l: [0.36, 0.1, 0.78] },
        { s: 0.11, P: [0.42, 0.02, 0.3], flip: 34, hips: [56, 14, -4], chest: [70, 24, -8], ra: [28, 184, 20, 73], rh: [1.46, 0, 1.42], la: [-9, 41, 100, -25], lh: [0.5, 0.3, 1.26], // CONTACT
          rToe: 8, r: [-0.56, 0.1, 1.3], lToe: 8, lKnee: 6, l: [0.42, 0.11, 0.86] },
        { s: 0.142, P: [0.46, 0.02, 0.3], flip: 44, hips: [60, 20, -4], chest: [76, 34, -8], ra: [42, 199, 20, 67], rh: [1.5, -0.04, 1.32], la: [13, 33, 78, -40], lh: [0.46, 0.34, 1.26], // deep
          rToe: 8, r: [-0.54, 0.1, 1.34], lToe: 8, lKnee: 6, l: [0.4, 0.11, 0.86] },
        { s: 0.19, P: [0.42, 0.02, 0.24], flip: 36, hips: [46, 16, -4], chest: [64, 24, -6], ra: [70, 14, 16, 0], rhw: 0, la: [-46, 24, 70, 0], lhw: 0, // through
          rToe: 8, r: [-0.46, 0.12, 1.08], lToe: 8, lKnee: 6, l: [0.36, 0.13, 0.7] },
        { s: 0.29, P: [0.28, 0.01, 0.08], flip: 10, hips: [18, 8, 0], chest: [32, 10, 0], ra: [6, 34, 40, 0], rhw: 0, la: [-8, 40, 60, 0], lhw: 0, // comes upright
          rToe: 8, r: [-0.16, 0.14, 0.52], lToe: 8, l: [0.26, 0.14, 0.46] },
        { s: 0.4, P: [0.12, 0, 0], flip: 0, hips: [6, 4, 0], chest: [16, 4, 0], ra: [8, 46, 60, 0], rhw: 0, la: [14, 46, 60, 0], lhw: 0, // opens
          rToe: 8, r: [0.1, 0.13, 0.28], lToe: 8, l: [0.14, 0.13, 0.3] },
      ],
    },
    // prettier-ignore
    airLight: [
      { P: [0.15, -0.11, 0.04], turn: 42, hips: [-3, 0, -8], chest: [2, -6, -11], ra: [30, 16, 104, 0], rh: [0.48, 0.31, 1.58], la: [62, 6, 116, -10], lh: [0.37, 0.12, 1.71], rKnee: 12, r: [0.3, 0.51, 0.94], lKnee: 8, l: [0.19, -0.15, 0.56] },
      { P: [0.13, -0.46, 0.06], turn: 80, hips: [-3, 0, -42], chest: [-3, -6, -62], ra: [4, 12, 12, 0], la: [56, 2, 124, -10], r: [0.28, 1.6, 1.2], lKnee: 6, l: [0.14, -0.71, 0.78] },
      { P: [0.11, -0.51, 0.06], turn: 84, hips: [-1, 0, -44], chest: [1, -6, -66], ra: [2, 12, 8, 0], la: [56, 2, 126, -10], r: [0.2, 1.67, 1.22], lKnee: 6, l: [0.1, -0.75, 0.8] },
      { P: [0.24, -0.24, 0.05], turn: 50, hips: [-7, 0, -12], chest: [-9, -4, -16], ra: [20, 22, 70, 0], la: [48, 12, 110, -10], rKnee: 10, r: [0.42, 0.66, 0.8], lKnee: 8, l: [0.31, -0.31, 0.6] },
      { P: [0.1, -0.01, 0.02], turn: 6, hips: [4, 0, 0], chest: [12, 0, 1], ra: [20, 28, 92, -8], la: [28, 28, 92, -8], r: [0.17, 0.11, 0.36], l: [0.17, 0.07, 0.32] },
    ],
    // prettier-ignore
    dive: [
      { hips: [-4, 0, 0], chest: [22, 0, 0], ra: [176, 10, 20, 0], la: [176, 10, 20, 0], rKnee: 2, r: [0.4, 0.06, 0.8], lKnee: 4, l: [0.36, 0.07, 0.82] },
      { hips: [-36, 6, 0], chest: [-54, 8, 2], head: [34, 0, 0], ra: [172, 12, 4, 0], la: [-6, 22, 6, 0], r: [0.7, 0.02, 0.36], lKnee: 6, l: [0.42, 0.08, 0.92] },
      { hips: [-16, 4, 0], chest: [-20, 6, 2], ra: [70, 40, 30, 0], la: [-20, 40, 20, 0], r: [0.48, 0.03, 0.5], lKnee: 6, l: [0.36, 0.08, 0.88] },
      { hips: [0, 2, 0], chest: [-18, 4, 0], ra: [168, 14, 6, 0], la: [168, 14, 6, 0], r: [0.06, 0.04, 0], lKnee: 2, l: [0.34, 0.07, 0.6] },
      { chest: [-14, 0, 0], ra: [160, 34, 8, 0], la: [160, 34, 8, 0], r: [-0.12, 0.06, 0.06], lKnee: 2, l: [0.16, 0.08, 0.3] },
      { ra: [40, 62, 26, 0], la: [40, 62, 26, 0] },
    ],
    // prettier-ignore
    slam: [
      { P: [0, 0.06, -0.05], hips: [12, 4, 6], chest: [42, 8, 14], ra: [58, 30, 20, -73], rh: [0.4, 0.26, 0.64], la: [10, 70, 20, 0], lh: [0.19, 0.78, 1.36], rToe: 40, rPitch: 6, r: [-0.08, 0.4], rLoad: 0.3, lToe: 6, l: [0.18, 0.06], lLoad: 0.7 },
      { P: [0.04, 0.16, -0.58], hips: [26, 14, 14], chest: [66, 24, 22], ra: [79, 49, 20, -81], rh: [0.42, 0.24, 0.12], la: [-10, 98, 6, 0], rToe: 60, rPitch: 8, r: [-0.1, 0.74], rLoad: 0.2, lToe: 8, l: [0.22, 0], lLoad: 0.8 },
      { P: [0.04, 0.17, -0.62], hips: [28, 16, 14], chest: [70, 28, 24], ra: [87, 72, 51, -87], rh: [0.42, 0.24, 0.14], la: [-16, 104, 4, 0], rToe: 62, rPitch: 8, r: [-0.1, 0.78], rLoad: 0.18, lToe: 8, l: [0.22, 0], lLoad: 0.82 },
      { P: [0.04, 0.17, -0.61], hips: [26, 15, 14], chest: [66, 26, 22], ra: [79, 65, 39, -80], rh: [0.42, 0.25, 0.15], la: [-14, 102, 6, 0], rToe: 62, rPitch: 8, r: [-0.1, 0.77], rLoad: 0.18, lToe: 8, l: [0.22, 0], lLoad: 0.82 },
      { P: [0.02, 0.08, -0.34], hips: [14, 0, 5], chest: [28, 4, 6], ra: [7, 73, 87, -22], rh: [0.38, 0.32, 0.8], la: [6, 60, 60, 0], rToe: 36, rPitch: 4, r: [-0.14, 0.42], rLoad: 0.35, lToe: 6, l: [0.24, 0.08], lLoad: 0.65 },
      {},
    ],
    // prettier-ignore
    shoulder: [
      { P: [0.6, 0.03, -0.38], hips: [28, 28, -2], chest: [62, 50, -6], head: [-14, 0, 0], ra: [18, 8, 136, -30], rh: [1, -0.15, 0.84], la: [-13, 36, 113, -94], rToe: 26, rPitch: 46, r: [-0.12, 0.25], l: [1, 0.1] },
      { P: [0.78, 0.04, -0.38], hips: [28, 38, -4], chest: [60, 62, -8], head: [-14, 0, 0], ra: [18, 8, 138, -30], la: [-1, 45, 122, -108], rToe: 26, rPitch: 50, r: [0.06, 0.26], l: [1.16, 0.1] },
      { P: [0.95, 0.05, -0.37], hips: [26, 42, -4], chest: [56, 68, -8], head: [-12, 0, 0], ra: [18, 8, 138, -30], la: [4, 47, 128, -114], rToe: 24, rPitch: 52, r: [0.22, 0.26], l: [1.3, 0.12] },
      { P: [0.88, 0.05, -0.37], hips: [24, 41, -3], chest: [54, 64, -6], head: [-10, 0, 0], ra: [18, 10, 134, -28], la: [-4, 47, 127, -106], rToe: 24, rPitch: 48, r: [0.16, 0.25], l: [1.22, 0.12] },
      { P: [0.44, 0.04, -0.28], hips: [12, 24, 0], chest: [28, 34, -2], ra: [14, 18, 112, -14], la: [-34, 24, 84, 0], rToe: 24, rPitch: 22, r: [0, 0.2], l: [0.7, 0.1] },
      {},
    ],
    // prettier-ignore
    elbow: [
      { la: [14, 16, 20, -52], r: [-0.62, 0.09, 0.46], lPitch: 56, l: [-0.44, 0.1, 0.34] },
      { la: [31, 10, 20, -78], r: [-0.58, 0.09, 0.66], lPitch: 58, l: [-0.4, 0.1, 0.52] },
      { la: [6, 44, 52, -49], r: [-0.4, 0.1, 0.46], lPitch: 30, l: [-0.06, 0.11, 0.4] },
      { r: [-0.12, 0.12, 0.2], l: [0.16, 0.12, 0.24] },
    ],
  },
  // Vale
  {
    // Vale throws himself at it and looks back over his shoulder; the third goes over
    // his head like scissors, the left leg first.
    // prettier-ignore
    hopJab: [
      { P: [0.06, -0.04, -0.32], hips: [10, -20, 2], chest: [22, -36, 12], ra: [10, 60, 60, 0], la: [-30, 40, 90, 20], lh: [0.12, 0.36, 0.86] },
      { chest: [-4, -50, 18], ra: [-10, 74, 40, 0], r: [-0.3, 0.2, 0.1], l: [0.24, 0.14, 0.26] },
      { P: [0.36, -0.1, 0.05], hips: [-16, -48, 10], chest: [-30, -72, 28], ra: [-10, 98, 16, 0], la: [160, 16, 6, 0], r: [-0.4, 0.2, 0.28], lKnee: 14, l: [0.32, 0.12, 0.6] },
      { P: [0.38, -0.1, 0.06], hips: [-18, -52, 10], chest: [-34, -82, 32], ra: [-10, 104, 12, 0], r: [-0.44, 0.2, 0.32], lKnee: 14, l: [0.34, 0.12, 0.62] },
      { chest: [-6, -28, 10], ra: [14, 84, 30, 0], la: [84, 88, 24, 0], r: [-0.22, 0.2, 0.12], l: [0.18, 0.16, 0.2] },
      { chest: [20, -14, 0], ra: [16, 74, 44, 0], la: [26, 74, 44, 0] },
      { ra: [14, 34, 80, -6], la: [-8, 43, 97, -1] },
    ],
    // prettier-ignore
    hopCross: [
      { chest: [2, -44, 12], ra: [20, 76, 96, -20], rh: [0.04, 0.56, 1.3], la: [104, 60, 20, 0], r: [-0.26, 0.2, 0.2], l: [0.26, 0.14, 0.26] },
      { chest: [-12, 14, -8], la: [40, 80, 40, 0], r: [0.06, 0.18, 0.36], l: [-0.08, 0.16, 0.14] },
      { P: [0.36, 0.1, 0.05], hips: [-16, 50, -10], chest: [-30, 74, -28], ra: [160, 16, 6, 0], la: [-10, 98, 16, 0], rKnee: 14, r: [0.32, 0.12, 0.6], l: [-0.4, 0.2, 0.28] },
      { P: [0.38, 0.1, 0.06], hips: [-18, 56, -10], chest: [-34, 84, -32], la: [-10, 104, 12, 0], rKnee: 14, r: [0.34, 0.12, 0.62], l: [-0.44, 0.2, 0.32] },
      { chest: [-6, 30, -10], ra: [84, 88, 24, 0], la: [14, 84, 30, 0], r: [0.18, 0.16, 0.2], l: [-0.22, 0.2, 0.12] },
      { chest: [20, 8, 0], ra: [26, 74, 44, 0], la: [16, 74, 44, 0] },
      { ra: [45, 10, 57, -60], la: [14, 38, 78, 0] },
    ],
    // prettier-ignore
    hopKick: [
      { P: [0.18, 0, -0.24], hips: [8, 0, 0], chest: [22, 0, 0], ra: [40, 70, 50, 0], la: [40, 70, 50, 0], r: [-0.12, 0.16], rPitch: 10, l: [0.1, 0.14, 0.14] },
      { P: [0.24, 0, 0], hips: [-34, 0, 0], chest: [-40, 0, 0], ra: [0, 96, 20, 0], la: [0, 96, 20, 0], rKnee: 0, r: [0.16, 0.1, 0.36], l: [0.72, 0.08, 1.46] },
      { P: [0.28, 0, 0.06], hips: [-62, 0, -4], chest: [-78, 0, -8], head: [34, 0, 0], ra: [-6, 112, 12, 0], la: [-6, 112, 12, 0], r: [0.54, 0.03, 2.04], lKnee: 0, l: [0.86, 0.12, 1.02] },
      { P: [0.28, 0, 0.08], hips: [-68, 0, -4], chest: [-86, 0, -8], ra: [-8, 118, 10, 0], la: [-8, 118, 10, 0], r: [0.42, 0.03, 2.08], lKnee: 0, l: [0.78, 0.12, 0.8] },
      { P: [0.24, 0, 0.02], hips: [-24, 0, 0], chest: [-22, 0, 0], ra: [6, 100, 26, 0], la: [6, 100, 26, 0], r: [0.6, 0.12, 1.1], l: [0.24, 0.14, 0.24] },
      { chest: [22, 0, 0], ra: [12, 82, 40, 0], la: [12, 82, 40, 0], r: [0.2, 0.18, 0.06], l: [-0.04, 0.2] },
      { ra: [45, 10, 57, -60], la: [14, 38, 78, 0] },
    ],
    // prettier-ignore
    light1: [
      { P: [0.02, 0, -0.16], hips: [6, -22, -2], chest: [8, -26, 8], ra: [6, 34, 74, 0], rh: [0.16, 0.49, 0.96], la: [-19, 25, 60, 3], lh: [0.36, 0.34, 0.92] },
      { P: [0.22, -0.02, -0.18], hips: [6, -38, 0], chest: [10, -46, 18], ra: [-6, 38, 66, 0], rhw: 0, la: [-17, 30, 65, 51], lh: [0.84, 0.3, 1.1] },
      { P: [0.44, -0.04, -0.2], hips: [6, -48, 2], chest: [12, -70, 28], ra: [-22, 46, 44, 0], rhw: 0, la: [84, 98, 20, -2], r: [-0.12, 0.36] },
      { P: [0.48, -0.05, -0.21], hips: [6, -52, 2], chest: [13, -80, 31], ra: [-30, 52, 34, 0], rhw: 0, la: [85, 115, 20, 2], r: [-0.06, 0.36] },
      { P: [0.46, -0.04, -0.21], hips: [6, -46, 1], chest: [13, -68, 26], ra: [-26, 52, 38, 0], rhw: 0, la: [-41, 54, 59, 111], lh: [1.28, 0.1, 1.34] },
      { chest: [12, -28, 4], ra: [2, 42, 62, 0], rhw: 0, la: [-51, 27, 114, 23], lh: [0.62, 0.24, 1.06] },
      { ra: [14, 34, 80, -6], rhw: 0, la: [-8, 43, 97, -1], lh: [0.4, 0.22, 1.1] },
    ],
    // prettier-ignore
    light2: [
      { chest: [14, -30, 10], ra: [-37, 69, 70, 9], rh: [0.3, 0.6, 0.98], la: [30, 48, 70, 0], lh: [1.1, 0.19, 1.08] },
      { P: [0.5, 0.06, -0.22], chest: [16, 8, -8], ra: [88, 117, 56, -65], rh: [0.8, 0.62, 1.5], la: [4, 42, 80, 0] },
      { P: [0.6, 0.1, -0.21], hips: [8, 50, -4], chest: [20, 50, -20], ra: [70, 114, 58, -39], rh: [1.42, 0.06, 1.42], la: [-28, 48, 56, 0] },
      { P: [0.58, 0.12, -0.24], hips: [9, 58, -4], chest: [26, 72, -23], ra: [-10, 127, 20, 32], rh: [1.5, -0.42, 1.28], la: [-24, 60, 40, 0], rToe: 22 },
      { P: [0.54, 0.1, -0.23], hips: [8, 60, -3], chest: [28, 92, -18], ra: [47, 72, 65, -25], rh: [1.06, -0.66, 0.96], la: [-18, 62, 46, 0], rToe: 20 },
      { chest: [18, 40, -6], ra: [13, 14, 77, -32], rh: [0.62, -0.2, 0.96], la: [-2, 52, 64, 0] },
      { ra: [45, 10, 57, -60], rh: [0.34, 0.2, 1.08], la: [14, 38, 78, 0] },
    ],
    // prettier-ignore
    heavy: [
      { P: [-0.06, -0.06, -0.15], hips: [0, -34, 4], chest: [2, -40, 12], ra: [32, 53, 69, -74], rh: [-0.08, 0.5, 0.94], la: [66, 44, 60, -20], lh: [0.56, -0.1, 1.41], rLoad: 1, lToe: -10, lKnee: 4, l: [0.24, 0.02, 0.24] },
      { P: [-0.16, -0.17, -0.17], hips: [-8, -58, 8], chest: [-10, -76, 26], ra: [-3, 137, 107, -3], rh: [-0.52, 0.66, 1.2], la: [106, 54, 20, -40], rToe: 48, r: [-0.18, 0.34], lToe: -18, lPitch: 6, lKnee: 8, l: [0.36, -0.08, 0.5] },
      { P: [0.1, -0.12, -0.22], hips: [2, -36, 6], chest: [4, -68, 22], ra: [106, 48, 42, -19], rh: [-0.34, 0.76, 1.5], la: [98, 56, 30, -40], rToe: 50, r: [-0.16, 0.36], lToe: -8, l: [0.68, 0.05, 0.22] },
      { P: [0.44, 0.02, -0.25], hips: [8, 22, -2], chest: [14, 4, -2], ra: [38, 138, 27, 41], rh: [0.46, 0.5, 1.82], la: [44, 50, 80, -10], rToe: 52, r: [-0.12, 0.38], l: [0.92, 0.12] },
      { P: [0.7, 0.1, -0.22], hips: [11, 54, -6], chest: [26, 52, -22], ra: [83, 120, 68, -44], rh: [1.54, 0.02, 1.35], la: [-14, 44, 80, 0], rToe: 26 },
      { P: [0.82, 0.14, -0.27], hips: [16, 68, -8], chest: [44, 84, -27], ra: [82, 150, 101, -39], rh: [1.6, -0.42, 1], la: [-26, 48, 64, 0], rToe: 12, r: [0.3, 0.4, 0.16], l: [1.04, 0.18] },
      { P: [0.8, 0.16, -0.28], hips: [20, 76, -8], chest: [58, 104, -24], ra: [31, 50, 45, -8], rh: [0.94, -0.76, 0.6], la: [-24, 54, 56, 0], rToe: 6, rKnee: 10, r: [0.16, 0.5, 0.48], l: [1, 0.18] },
      { P: [0.6, 0.12, -0.24], hips: [15, 56, -4], chest: [42, 84, -12], ra: [27, 13, 42, -26], rh: [0.68, -0.52, 0.76], la: [-10, 52, 60, 0], rToe: 20, r: [0.2, 0.42, 0.3], l: [0.84, 0.16] },
      { P: [0.12, 0.02, -0.16], hips: [6, -8, 0], chest: [16, 4, 0], ra: [10, 38, 83, -40], rh: [0.44, 0.18, 0.98], la: [12, 44, 78, 0], r: [-0.02, 0.28], l: [0.36, 0.14] },
      { ra: [45, 10, 57, -60], rh: [0.34, 0.2, 1.08], la: [14, 38, 78, 0] },
    ],
    // prettier-ignore
    side: [
      { P: [0.08, -0.08, -0.2], hips: [7, -24, 4], chest: [20, -40, 15], ra: [33, 44, 20, -89], rh: [-0.2, 0.6, 0.86], la: [40, 44, 98, -10], lh: [0.64, -0.17, 1.17] },
      { P: [0.36, 0.03, -0.23], hips: [9, 18, -2], chest: [20, 8, -8], ra: [68, 108, 20, -49], rh: [0.6, 0.74, 1.5], la: [16, 46, 92, -4] },
      { P: [0.66, 0.1, -0.22], hips: [9, 50, -6], chest: [22, 46, -26], ra: [113, 125, 76, -74], rh: [1.42, 0.1, 1.36], la: [-10, 50, 60, 0], r: [0.12, 0.38] },
      { P: [0.7, 0.13, -0.26], hips: [10, 62, -7], chest: [28, 82, -31], ra: [60, 140, 98, -19], rh: [1.36, -0.54, 1.22], la: [-20, 58, 44, 0], rToe: 18, r: [0.12, 0.42] },
      { P: [0.64, 0.15, -0.26], hips: [10, 66, -6], chest: [32, 108, -26], ra: [66, 42, 63, -36], rh: [0.76, -0.84, 1.02], la: [-18, 62, 44, 0], rToe: 14, r: [0.16, 0.4] },
      { P: [0.32, 0.06, -0.2], chest: [20, 48, -8], ra: [17, 9, 79, -38], rh: [0.58, -0.3, 0.98], la: [2, 52, 64, 0] },
      { ra: [45, 10, 57, -60], rh: [0.34, 0.2, 1.08], la: [14, 38, 78, 0] },
    ],
    // Vale goes up in a pirouette.
    upper: {
      hit: { by: "rh", up: 1.42, far: 3.7 },
      out: { ...OUT, arms: 2.2 },
      // prettier-ignore
      keys: [
        { s: 0.065, P: [0.22, -0.16, -0.42], turn: 0, hips: [16, -34, 8], chest: [32, -56, 24], ra: [47, 21, 24, -101], rh: [0.02, 0.56, 0.6], la: [54, 46, 80, -20], lh: [0.83, -0.45, 0.74], // LOAD
          rToe: 34, rPitch: 14, r: [-0.12, 0.3], rLoad: 0.62, lToe: 5, l: [0.56, 0.14], lLoad: 0.38 },
        { s: 0.115, P: [0.58, -0.02, -0.3], turn: 0, hips: [10, 10, 0], chest: [20, -4, 4], ra: [-6, 47, 74, -18], rh: [0.8, 0.44, 0.78], la: [20, 48, 84, -10], lhw: 0, // drive
          rToe: 38, rPitch: 34, r: [0, 0.32], rLoad: 0.4, lToe: 6, l: [0.86, 0.14], lLoad: 0.6 },
        { s: 0.16, P: [0.86, 0.08, -0.11], turn: 0, hips: [0, 46, -5], chest: [0, 54, -16], ra: [8, 34, 96, 70], rh: [1.46, 0.05, 1.54], la: [-24, 48, 70, 0], // CONTACT
          rToe: 24, rPitch: 40, r: [0.4, 0.24, 0.12], lToe: 8, lPitch: 24, l: [0.96, 0.14] },
        { s: 0.19, P: [0.64, -0.61, -0.01], turn: 50, hips: [7, 20, -1], chest: [22, 26, -2], ra: [0, 160, 50, 162], rh: [0.85, 1.01, 2.04], la: [-30, 60, 40, 0], // deep
          rToe: 10, rKnee: 6, r: [0.51, 0.77, 0.46], lToe: 8, lPitch: 44, l: [0.62, -0.58, 0.02] },
        { s: 0.209, side: -0.85, fwd: 0.04, rFwd: -0.15, rOut: 0.81, lFwd: 0.07, lOut: -0.77 },
        { s: 0.225, side: -0.62, fwd: -0.49, rFwd: -0.53, rOut: 0.39, lFwd: -0.39, lOut: -0.59 },
        { s: 0.245, P: [-0.71, -0.11, 0.08], turn: 176, hips: [-2, 10, 4], chest: [-7, 16, 13], ra: [6, 207, 20, 53], rh: [-0.91, 0.1, 2.3], la: [-20, 74, 24, 0], // stretch
          rToe: 8, rKnee: 14, r: [-0.51, -0.08, 0.42], lToe: 8, l: [-0.61, -0.18, 0.04] },
        { s: 0.273, side: 0.38, fwd: -0.48, rFwd: -0.23, rOut: -0.39, lFwd: -0.46, lOut: 0.23 },
        { s: 0.301, side: 0.48, fwd: -0.05, rFwd: 0.14, rOut: -0.38, lFwd: -0.16, lOut: 0.34 },
        { s: 0.333, side: 0.26, fwd: 0.21, rFwd: 0.35, rOut: -0.12, lFwd: 0.01, lOut: 0.24 },
        { s: 0.4, P: [0.16, 0.02, -0.06], turn: 360, hips: [6, 0, 0], chest: [16, 8, -4], ra: [-55, 18, 144, 78], rh: [0.42, 0.36, 1.5], la: [6, 66, 52, 0], // guard again
          rToe: 12, r: [0.28, 0.2, 0.3], lToe: 6, l: [0, 0.16, 0.18] },
      ],
    },
    // prettier-ignore
    counter: [
      { P: [0.36, 0, -0.24], hips: [8, 12, -1], chest: [13, 4, 0], ra: [74, 130, 86, -21], rh: [0.56, 0.52, 1.64], la: [38, 50, 78, -8], lh: [0.8, 0.45, 1.16] },
      { P: [0.7, 0.1, -0.22], hips: [11, 54, -6], chest: [26, 50, -22], ra: [81, 116, 67, -42], rh: [1.54, 0.02, 1.35], la: [26, 50, 76, -4], rToe: 26 },
      { P: [0.86, 0.14, -0.27], hips: [15, 68, -8], chest: [40, 84, -27], ra: [84, 157, 106, -34], rh: [1.62, -0.4, 1.1], la: [-16, 50, 66, 0], rToe: 12, r: [0.36, 0.4, 0.14], l: [1.08, 0.18] },
      { P: [0.86, 0.16, -0.28], hips: [19, 76, -8], chest: [52, 104, -24], ra: [27, 42, 57, -2], rh: [1, -0.76, 0.68], la: [-22, 54, 58, 0], rToe: 6, rKnee: 10, r: [0.24, 0.5, 0.46], l: [1.04, 0.18] },
      { P: [0.42, 0.08, -0.2], hips: [9, 28, -2], chest: [24, 50, -8], ra: [2, 16, 93, -43], rh: [0.6, -0.26, 0.98], la: [0, 50, 66, 0], r: [0.1, 0.36, 0.14], l: [0.7, 0.16] },
      { ra: [45, 10, 57, -60], rh: [0.34, 0.2, 1.08], la: [14, 38, 78, 0] },
    ],
    // prettier-ignore
    finisher: [
      { P: [0.06, -0.08, -0.34], turn: -34, hips: [16, 0, 6], chest: [39, -42, 12], ra: [-50, 62, 46, 0], rh: [-0.4, 0.5, 1.03], la: [64, 32, 56, 0], lh: [0.8, -0.13, 0.76], rPitch: 9, r: [0.05, 0.28], l: [0.21, 0.33] },
      { P: [0.3, -0.15, -0.18], turn: 44, hips: [7, 0, -13], chest: [22, -14, -34], ra: [-16, 56, 44, 0], la: [84, 34, 50, -20], r: [-0.38, 0.69, 0.76], l: [0.44, -0.26] },
      { P: [0.13, -0.54, 0], turn: 98, hips: [22, 0, -25], chest: [49, -36, -50], ra: [-30, 62, 26, 0], la: [152, 42, 20, 0], r: [-0.23, 1.62, 1.54], lPitch: 26, l: [0.08, -0.52] },
      { P: [-0.18, -0.5, 0], turn: 130, hips: [29, 0, -7], chest: [63, -36, -15], ra: [-26, 62, 30, 0], la: [142, 48, 26, 0], r: [-0.42, 1.53, 1.48], lPitch: 26, l: [-0.19, -0.46] },
      { P: [-0.31, 0.14, -0.14], turn: 208, hips: [10, 0, -10], chest: [27, -22, -26], ra: [0, 84, 30, 0], la: [60, 76, 30, 0], r: [-0.67, 0.84, 0.94], l: [-0.4, 0.14] },
      { P: [0.14, 0.03, -0.32], turn: 304, hips: [14, 0, 5], chest: [37, -4, 6], ra: [-10, 60, 44, 0], la: [40, 74, 30, -10], rPitch: 8, r: [0.1, 0.17], rLoad: 0.75, l: [-0.11, 0.58], lLoad: 0.25 },
      { P: [0.08, -0.03, -0.24], turn: 338, hips: [4, 0, 9], chest: [13, 6, 23], ra: [6, 44, 60, 0], la: [34, 66, 40, -10], r: [0.07, 0.08], rLoad: 0.8, l: [0.17, 0.5], lLoad: 0.2 },
      {},
    ],
    // prettier-ignore
    finisherOn: [
      { P: [-0.41, 0.1, -0.32], turn: 194, hips: [-3, 0, 3], chest: [-5, -18, 3], ra: [16, 52, 70, -10], rh: [-0.21, 0.46, 0.96], la: [24, 42, 80, -20], lh: [0.06, 0.26, 1.05], rPitch: 6, r: [-0.51, -0.19], lPitch: 17, l: [-0.32, -0.06] },
      { P: [-0.21, 0.42, -0.2], turn: 234, hips: [16, 0, 1], chest: [39, -20, -4], ra: [50, 48, 66, -10], la: [10, 38, 80, -20], r: [-0.29, -0.46], l: [-0.45, 0.71, 0.66] },
      { P: [0.09, 0.52, -0.04], turn: 262, hips: [25, 0, 23], chest: [56, -16, 43], ra: [140, 46, 20, 0], la: [-30, 60, 24, 0], rPitch: 18, r: [0, -0.46], l: [-0.27, 1.6, 1.5] },
      { P: [0.2, 0.51, -0.04], turn: 274, hips: [20, 0, 27], chest: [48, -16, 54], ra: [146, 50, 16, 0], la: [-34, 64, 22, 0], rPitch: 18, r: [0.09, -0.45], l: [0.02, 1.68, 1.52] },
      { P: [0.31, 0.42, -0.16], turn: 304, hips: [4, 0, 8], chest: [12, -8, 18], ra: [60, 84, 24, 0], la: [-6, 80, 26, 0], rPitch: 10, r: [0.32, -0.26], l: [0.36, 1.28, 0.72] },
      { P: [0.31, 0.3, -0.34], turn: 330, hips: [0, 0, -12], chest: [4, 6, -33], ra: [-6, 74, 30, 0], la: [20, 62, 44, -10], rPitch: 14, r: [0.25, 0.32], rLoad: 0.25, l: [0.52, 0.51], lLoad: 0.75 },
      { P: [0.28, 0.21, -0.26], turn: 336, hips: [-1, 0, -8], chest: [-1, 8, -22], ra: [2, 66, 40, 0], la: [20, 48, 60, -10], rPitch: 8, r: [0.17, 0.34], rLoad: 0.2, l: [0.48, 0.35], lLoad: 0.8 },
      {},
    ],
    // prettier-ignore
    spin: [
      { P: [0, -0.04, -0.34], turn: -50, hips: [12, 0, 4], chest: [28, -56, 14], ra: [-30, 46, 60, 10], rh: [-0.44, 0.38, 0.87], la: [70, 0, 84, -50], lh: [0.25, -0.43, 1.08], r: [-0.14, 0.32], l: [0.2, 0.2] },
      { P: [0.04, 0.06, -0.18], turn: 82, hips: [-2, 0, -8], chest: [-6, -26, -20], ra: [10, 128, 12, 0], la: [4, 54, 14, 0], rToe: 20, rPitch: 24, r: [-0.3, 0.62, 0.17], l: [0.04, 0.02] },
      { P: [0.04, 0.05, -0.14], turn: 204, hips: [-6, 0, -8], chest: [-18, -8, -20], head: [-10, 0, 0], ra: [6, 142, 14, 0], la: [-4, 58, 12, 0], rToe: 20, rPitch: 50, r: [-0.36, 0.44, 0.4], l: [0, 0] },
      { P: [0.02, 0.03, -0.16], turn: 298, hips: [-2, 0, -4], chest: [-8, 8, -12], head: [-4, 0, 0], ra: [16, 116, 24, 0], la: [-10, 62, 16, 0], rPitch: 30, r: [-0.18, 0.4, 0.22], l: [0, 0.02] },
      { P: [0, 0.02, -0.18], turn: 344, hips: [6, 0, 2], chest: [8, 24, 6], head: [0, 0, 6], ra: [46, 62, 40, -10], la: [-30, 56, 30, 0], r: [0.2, 0.04], rLoad: 0.6, lToe: 20, l: [-0.08, 0.12], lLoad: 0.4 },
      { P: [-0.04, 0.01, -0.12], turn: 340, hips: [5, 0, 1], chest: [12, 8, 2], ra: [36, 22, 104, -20], la: [16, 38, 96, -10] },
    ],
    // prettier-ignore
    crescent: [
      { P: [0.07, 0.08, -0.28], turn: 4, hips: [9, 0, -13], chest: [18, -28, -29], ra: [-20, 40, 70, 0], rh: [0.08, 0.38, 1.06], la: [80, 30, 50, -20], lh: [0.75, 0.39, 1.08], r: [-0.28, 0.6, 0.3], l: [0.31, 0.1] },
      { P: [0.22, -0.14, -0.12], turn: 66, hips: [4, 0, -26], chest: [8, -32, -56], ra: [-36, 60, 30, 0], la: [110, 48, 24, 0], r: [0.39, 1.36, 1.3], lPitch: 16, l: [0.27, -0.27] },
      { P: [-0.15, -0.17, -0.06], turn: 142, hips: [8, 0, -16], chest: [22, -28, -43], ra: [-44, 70, 26, 0], la: [90, 64, 24, 0], r: [0.16, 1.27, 1.24], lPitch: 18, l: [-0.2, -0.26] },
      { P: [-0.17, 0.11, -0.1], turn: 214, hips: [7, 0, -10], chest: [24, -18, -25], ra: [-20, 70, 40, 0], la: [54, 70, 40, -10], r: [-0.08, 0.91, 0.84], l: [-0.25, 0.12] },
      { P: [0.07, 0.1, -0.22], turn: 294, hips: [7, 0, -6], chest: [18, -4, -16], ra: [-20, 66, 44, 0], la: [30, 60, 50, -12], rPitch: 12, r: [0.2, 0.53], rLoad: 0.5, l: [0.04, 0.38], lLoad: 0.5 },
      { P: [0.09, 0.1, -0.2], turn: 336, hips: [5, 0, -9], chest: [16, 10, -23], ra: [-30, 50, 40, 0], la: [40, 36, 70, -14], rPitch: 12, r: [-0.25, 0.57], rLoad: 0.25, l: [0.25, 0.22], lLoad: 0.75 },
      {},
    ],
    // An axe kick: the leg goes up beside his ear while he lies back in the air,
    // falls through him like a tree, and throws him over backwards for a moment.
    airEnd: {
      hit: { by: "r", up: 1.5 },
      out: AIR,
      // prettier-ignore
      keys: [
        { s: 0.034, P: [0.06, 0, 0.06], hips: [-16, 8, 0], chest: [-6, 10, 2], ra: [-10, 66, 40, 0], rh: [0.24, 0.65, 1.32], la: [40, 70, 36, 0], lh: [0, 0.74, 1.55], // leg goes up
          rToe: 8, rKnee: 8, r: [0.56, 0.12, 1.12], lToe: 8, l: [-0.02, 0.12, 0.34] },
        { s: 0.07, P: [0.16, 0, 0.14], hips: [-40, 10, -4], chest: [-26, 16, -14], ra: [-46, 48, 26, 0], rhw: 0, la: [84, 118, 16, 0], lhw: 0, // beside his ear
          rToe: 8, r: [0.6, 0.08, 1.9], lToe: 8, l: [-0.2, 0.12, 0.42] },
        { s: 0.11, P: [0.44, 0, 0.2], hips: [-28, 8, 0], chest: [-34, 6, -4], ra: [30, 102, 18, 0], la: [40, 96, 14, 0], // CONTACT
          rToe: 8, r: [1.24, 0, 1.34], lToe: 8, lKnee: 12, l: [-0.1, 0.14, 0.62] },
        { s: 0.142, P: [0.48, 0, 0.2], hips: [-10, 4, 0], chest: [-24, 0, 6], ra: [90, 112, 14, 0], la: [-6, 74, 16, 0], // deep
          rToe: 8, r: [1.16, 0.02, 0.76], lToe: 8, lKnee: 12, l: [0.02, 0.14, 0.66] },
        { s: 0.19, P: [0.4, 0, 0.18], flip: -14, hips: [-4, -2, 0], chest: [-22, -4, 12], ra: [120, 90, 12, 0], la: [-34, 58, 20, 0], // falls through
          rToe: 8, r: [0.72, 0.06, 0.34], lToe: 8, lKnee: 12, l: [0.16, 0.14, 0.58] },
        { s: 0.28, P: [0.24, 0, 0.1], flip: -22, hips: [-6, -2, 0], chest: [-18, -4, 10], ra: [96, 96, 18, 0], la: [-26, 62, 30, 0], // lies back
          rToe: 8, r: [0.4, 0.14, 0.3], lToe: 8, lKnee: 12, l: [0.3, 0.16, 0.52] },
        { s: 0.42, P: [0.1, 0, 0.02], flip: 0, hips: [4, 4, 0], chest: [12, 6, 0], ra: [10, 72, 40, 0], la: [16, 74, 36, 0], // opens
          rToe: 8, r: [0.24, 0.17, 0.26], lToe: 8, l: [0.02, 0.17, 0.3] },
      ],
    },
    // prettier-ignore
    airLight: [
      { P: [0.12, -0.07, 0.06], turn: 38, hips: [-6, 0, -15], chest: [-3, -10, -28], ra: [-20, 70, 50, 0], rh: [0.14, 0.64, 1.6], la: [60, 64, 44, 0], lh: [0.5, 0.66, 1.33], rKnee: 16, r: [0.15, 0.55, 1.06], lKnee: 14, l: [0.07, 0.05, 0.42] },
      { P: [0.24, -0.36, 0.08], turn: 70, hips: [-4, 0, -47], chest: [-1, -16, -78], ra: [-30, 88, 14, 0], la: [84, 84, 14, 0], r: [0.46, 1.39, 1.44], lKnee: 20, l: [0.08, -0.1, 0.5] },
      { P: [0.2, -0.43, 0.08], turn: 80, hips: [3, 0, -49], chest: [14, -18, -84], ra: [-36, 92, 10, 0], la: [90, 88, 10, 0], r: [0.28, 1.47, 1.5], lKnee: 22, l: [0.06, -0.13, 0.52] },
      { P: [0.23, -0.25, 0.06], turn: 54, hips: [-7, 0, -17], chest: [-7, -10, -27], ra: [-6, 84, 34, 0], la: [50, 84, 30, 0], rKnee: 14, r: [0.37, 0.75, 0.92], lKnee: 18, l: [0.19, -0.16, 0.5] },
      { P: [0.1, -0.01, 0.02], turn: 8, hips: [2, 0, 0], chest: [8, 0, 1], ra: [6, 66, 54, 0], la: [16, 66, 52, 0], r: [0.16, 0.18, 0.36], l: [0.16, 0.12, 0.31] },
    ],
    // prettier-ignore
    dive: [
      { hips: [-6, 10, 0], chest: [26, 14, 4], ra: [140, 70, 50, 0], la: [120, 80, 50, 0], rKnee: 12, r: [0.42, 0.12, 0.82], lKnee: 26, l: [0.32, 0.14, 0.86] },
      { hips: [-32, 26, 8], chest: [-44, 34, 20], head: [28, 0, 0], ra: [70, 108, 14, 0], la: [20, 104, 14, 0], r: [0.7, 0.02, 0.38], lKnee: 44, l: [0.24, 0.22, 0.88] },
      { hips: [-18, 18, 4], chest: [-22, 24, 12], ra: [20, 96, 24, 0], la: [-10, 92, 24, 0], r: [0.48, 0.04, 0.52], lKnee: 38, l: [0.2, 0.2, 0.84] },
      { hips: [-4, 6, 0], chest: [-24, 8, 4], head: [-8, 0, 0], ra: [140, 60, 12, 0], la: [120, 82, 12, 0], r: [0.08, 0.05, 0.02], lKnee: 20, l: [0.3, 0.14, 0.66] },
      { chest: [-26, 0, 4], ra: [104, 98, 12, 0], la: [96, 104, 12, 0], r: [-0.2, 0.1, 0.16], lKnee: 10, l: [0.2, 0.14, 0.5] },
      { ra: [16, 84, 30, 0], la: [20, 84, 30, 0] },
    ],
    // prettier-ignore
    slam: [
      { P: [0, 0, -0.05], hips: [4, -6, -2], chest: [10, -8, -4], ra: [30, 84, 20, 0], rh: [0.05, 0.78, 1.46], la: [26, 86, 20, 0], lh: [0.24, 0.8, 1.33], rToe: 4, rPitch: 0, r: [0.32, 0.12], rLoad: 0.65, lToe: 26, lPitch: 26, lKnee: -8, l: [-0.28, 0.28], lLoad: 0.35 },
      { P: [-0.03, 0.04, -0.42], hips: [12, -8, -3], chest: [34, -16, -8], ra: [-20, 84, 14, 0], rhw: 0, la: [-20, 82, 14, 0], rToe: 22, rPitch: 0, rKnee: 16, r: [0.38, 0.2], rLoad: 0.7, lToe: 38, lPitch: 66, lKnee: -16, l: [-0.42, 0.38], lLoad: 0.3 },
      { P: [-0.04, 0.05, -0.45], hips: [12, -8, -4], chest: [30, -18, -10], ra: [-56, 76, 10, 0], rhw: 0, la: [-56, 74, 10, 0], rToe: 24, rPitch: 0, rKnee: 18, r: [0.38, 0.22], rLoad: 0.7, lToe: 40, lPitch: 72, lKnee: -16, l: [-0.46, 0.42], lLoad: 0.3 },
      { P: [-0.04, 0.05, -0.44], hips: [8, -8, -4], chest: [16, -18, -9], ra: [-50, 82, 12, 0], rhw: 0, la: [-50, 80, 12, 0], rToe: 24, rPitch: 0, rKnee: 18, r: [0.38, 0.22], rLoad: 0.7, lToe: 40, lPitch: 70, lKnee: -16, l: [-0.45, 0.41], lLoad: 0.3 },
      { P: [0, 0, -0.3], hips: [8, -4, -2], chest: [16, -4, -2], ra: [-6, 64, 44, 0], rhw: 0, la: [-10, 60, 44, 0], rToe: 5, rPitch: 0, r: [0.3, 0.14], rLoad: 0.6, lToe: 32, lPitch: 26, lKnee: -4, l: [-0.3, 0.32], lLoad: 0.4 },
      { hips: [6, 12, 0], chest: [14, 8, 0], ra: [18, 34, 104, -6], rhw: 0, rToe: 5, r: [0.2, 0.13], rLoad: 0.55, lToe: 25, l: [-0.16, 0.2], lLoad: 0.45 },
    ],
    // Vale does not stop for him. He bumps him, rolls round him on his back, and
    // comes out of the turn with his arms open.
    shoulder: {
      hit: { by: "body", at: [1.06, -0.04, 0.99], s: 0.05, gives: 0, fast: 22 },
      out: ROUND,
      // prettier-ignore
      keys: [
        { s: 0.05, P: [0.6, 0.04, -0.32], turn: 0, hips: [26, 30, -6], chest: [58, 54, -14], head: [-6, 0, 0], ra: [30, 40, 112, -44], rh: [0.88, -0.27, 0.76], la: [28, 66, 20, -79], lh: [0.25, 0.55, 1.21], // CONTACT
          rToe: 30, rPitch: 34, r: [-0.06, 0.34], rLoad: 0.4, lToe: 8, l: [1.02, 0.15], lLoad: 0.6 },
        { s: 0.1, P: [0.37, -0.66, -0.22], turn: 62, hips: [10, 0, 10], chest: [25, 26, 25], ra: [14, 70, 60, -20], rhw: 0, la: [-30, 80, 24, 0], lhw: 0, // rolls round him
          r: [0.01, 0.22, 0.1], l: [0.61, -0.85] },
        { s: 0.128, side: -0.81, fwd: -0.2, rFwd: 0.13, rOut: 0.51, lFwd: -0.16, lOut: -1.01 },
        { s: 0.155, P: [-0.73, -0.49, -0.15], turn: 150, hips: [0, 0, 4], chest: [-12, 16, 16], ra: [-8, 92, 24, 0], la: [-18, 88, 16, 0], // back to him
          r: [-0.28, 0.76, 0.34], l: [-0.81, -0.6] },
        { s: 0.18, side: 0.08, fwd: -0.86, rFwd: -0.64, rOut: 0.34, lFwd: -1.02, lOut: 0.06 },
        { s: 0.207, side: 0.6, fwd: -0.57, rFwd: -0.5, rOut: -0.23, lFwd: -0.74, lOut: 0.74 },
        { s: 0.24, P: [-0.05, 0.76, -0.18], turn: 268, hips: [0, 0, -2], chest: [0, 8, -4], ra: [20, 92, 16, 0], la: [-10, 84, 20, 0], // comes round
          r: [-0.03, -0.38], rLoad: 0.4, l: [-0.1, 1.06], lLoad: 0.6 },
        { s: 0.285, side: 0.54, fwd: 0.37, rFwd: 0.26, rOut: -0.12, lFwd: 0.49, lOut: 0.84 },
        { s: 0.36, P: [0.4, 0.12, -0.15], turn: 344, hips: [2, 0, -1], chest: [-6, 8, 2], ra: [6, 84, 34, 0], la: [14, 84, 34, 0], // arms open
          rPitch: 6, r: [0.12, 0.26], rLoad: 0.4, l: [0.59, 0.34], lLoad: 0.6 },
        { s: 0.52, P: [-0.05, 0, -0.14], turn: 360, hips: [6, -25, 0], chest: [14, -20, 0], ra: [66, 12, 102, -34], la: [12, 34, 118, -8], // stance
          rToe: 25, r: [-0.18, 0.2], rLoad: 0.45, lToe: 5, l: [0.22, 0.14], lLoad: 0.55 },
      ],
    },
    // prettier-ignore
    elbow: [
      { ra: [176, 7, 129, -93], la: [-29, 71, 20, -29], r: [-0.6, 0.2, 0.7], lPitch: 10, lKnee: 10, l: [0.36, 0.14, 0.62] },
      { ra: [143, -17, 115, -131], la: [48, 43, 20, -80], r: [-0.62, 0.2, 0.86], lPitch: 12, lKnee: 10, l: [0.3, 0.14, 0.66] },
      { ra: [121, 67, 139, -121], la: [47, 59, 20, -78], r: [-0.46, 0.2, 0.58], lPitch: 8, l: [0.26, 0.15, 0.5] },
      { ra: [4, 74, 40, 0], la: [10, 72, 36, 0] },
    ],
  },
];
// Key by key over what all share, or a blow of another kind in full.
const own = (id, who) => {
  const def = CLIPS[id],
    mine = OWN[who][id];
  if (!Array.isArray(mine)) return mine || def;
  return { ...def, keys: def.keys.map((k, i) => ({ ...k, ...mine[i] })) };
};

// One set of keys makes four people's blows (ANIM.build).
const build = () =>
    ANIM.build.map((body, who) => {
      const all = {};
      for (const id in CLIPS)
        all[id] = clip(
          own(id, who),
          MOVES[id === "hopKick" ? THIRD[who] : OF[id] || id],
          body,
        );
      for (const id of ["hopJab", "hopCross", "hopKick"]) all[id].hop = true;
      all.dive.then = all.slam;
      all.dive.under = clip(
        { ...own("slam", who), share: LOWER },
        MOVES.slam,
        body,
      );
      all.airLeft = flipped(all.airLight);
      all.sideLeft = flipped(all.side);
      return Object.assign(all, armed(who, body));
    }),
  LOWER = { chest: 0, head: 0, arms: 0, tool: 0, other: 0 },
  DOWN = 0.12, // seconds before the ground at which a dive becomes a slam
  UNDER = 0.03, // and at which its legs are there
  HELD = 0.6, // share of the windup at which a heavy blow waits (combat.js)
  // Second ways to strike the same blow, and which of the game's moves that is.
  OF = { finisherOn: "finisher", hopJab: "light1", hopCross: "light2" },
  THIRD = ["light3Kiri", "light3Bo", "light3Juno", "light3Vale"],
  // How far up somebody has to be, in metres, before he is jumped at.
  UP = 1.1,
  AGAIN = { bat: "batBack", knuckle: "knuckleBack", stick: "stickBack" },
  BUILT = build();
// The clip for the blow that has just begun. `last` is the one before it, if
// that was only just now, and `turn` how far round the hips are, in radians.
// `above`: how much higher up the other one will be, if this one stands.
export function clipOf(mv, a, last, turn, above = 0) {
  const all = BUILT[a.body] || BUILT[3];
  let id = mv.id;
  if (above > UP) {
    if (id === "light1") return all.hopJab;
    if (id === "light2") return all.hopCross;
    if (id === THIRD[a.body]) return all.hopKick;
  }
  // The other leg.
  if (id === "airLight" && a.step % 2) id = "airLeft";
  // Round the way the body turns already.
  else if (id === "side" && a.turn < -0.1) id = "sideLeft";
  // Back the way it came. A heavy swing ends on the left as well.
  else if (
    AGAIN[id] &&
    (last === all[id] || (id !== "knuckle" && last === all[id + "Heavy"]))
  )
    id = AGAIN[id];
  // Out of a turning kick his back is to the foe: the other heel is nearer.
  else if (id === "finisher" && -cos(turn) > 0.5) id = "finisherOn";
  return all[id] || all.light2;
}
// Off the ground by `up` metres for a blow at somebody high up (`Animator.leap`):
// legs that were written to stand hang under the hips, one behind and one drawn up,
// and come together where they are going to land.
export function hang(o, up) {
  const w = smooth(up / 0.4),
    low = max(0.03, (o[C.high] - 1) * STAND + 0.08),
    open = 0.4 + 0.6 * w;
  for (let i = 0; i < 2; i++) {
    const c = i ? C.lFwd : C.rFwd,
      to = (k, v) => (o[c + k] += (v - o[c + k]) * w);
    to(0, o[C.fwd] + (i ? 0.08 : -0.22) * open);
    to(1, 0.13 + (i ? 1 : -1) * o[C.side]);
    to(2, low + (i ? 0.26 : 0.04) * open);
    to(4, i ? 0.2 : 0.6);
    to(7, 0);
  }
}
// A weapon is swung up at somebody who hangs in the air, by `w`, and not across:
// the hands higher, the tip higher still, and the trunk leans back under it.
export function raise(o, c, t, w) {
  w *=
    clamp(o[C.tw], 0, 1) *
    smooth(t / (c.w * 0.7)) *
    (1 - smooth((t - c.w - 0.06) / 0.2));
  if (!w) return;
  o[C.rhy] += 0.5 * w;
  o[C.lhy] += 0.5 * w;
  o[C.tup] += 0.62 * w;
  o[C.hx] -= 0.22 * w;
  o[C.cx] -= 0.45 * w;
}
// A heavy blow that is held back: drawn further back the longer it is held, and
// all of that is in the blow by the time it lands. The tremble grows with it, of
// the fist most and of the trunk against it; two beats, so that it never repeats.
function gather(o, m, c, t) {
  const G = ANIM.gather,
    { charge } = m.a,
    left = 1 - smooth((t / c.w - 0.62) / 0.3),
    // Pictures between letting go and the blow.
    kick = clamp((t - c.w * HELD) / G.kick, 0, 1),
    back = G.back * charge * sin(kick * Math.PI),
    ahead = cos(o[C.turn]); // one who turns his back gathers the other way
  // Most of it at once, for he stands up out of his brake in that time.
  add(o, c.charged, (1 - (1 - charge) ** 1.5) * left);
  // Just before it is full, and goes off by itself, he drops into it: the trunk
  // folds over it, and all of him trembles more.
  const taut = left * smooth((charge - G.full) / (1 - G.full)),
    w =
      left * clamp((charge - G.from) / (1 - G.from), 0, 1) +
      (G.taut - 1) * taut,
    time = m.time - m.back,
    by = w * (sin(time * G.beats) + 0.6 * sin(time * G.beats * 1.37 + 1)),
    across = w * sin(time * G.beats * 1.17);
  o[C.rhy] += (by * G.fist) / 1.6;
  o[C.rhx] += across * G.fist * 0.7;
  o[C.tup] -= by * G.trunk;
  o[C.cz] -= by * G.trunk * 0.6;
  o[C.cy] += across * G.trunk;
  o[C.high] -= G.dip * taut;
  o[C.cx] += G.fold * taut;
  o[C.high] -= back * 0.4;
  o[C.fwd] -= back * ahead;
  o[C.rhz] -= back * ahead;
}
// Lays the blow over what the body does otherwise. `t`: seconds into it. `on`: how
// far it is on its way to somebody who is going to be hit, 0 to 1.
export function swing(o, m, c, t, on = 0) {
  const a = m.a,
    az = o[C.taz],
    up = o[C.tup];
  play(c, t, o);
  if (c.fade && o[C.tw] > 0) homeward(o, c, t, az, up);
  // A dive at nobody ends in a slam that hits as it touches the ground, so the way
  // there is made on the way down: first the skates come under him, then the fist
  // comes over.
  if (c.then && on < 1 && a.move && a.move.plunge) {
    const left = (t < c.w ? c.w - t : m.back) + m.high / a.move.plunge,
      near = max(0, DOWN - left);
    play(c.under, 0, o, smooth(near / (DOWN - UNDER)) * (1 - on));
    play(c.then, 0, o, (near / DOWN) ** 2 * (1 - on));
  }
  if (a.charge > 0 && c.charged) gather(o, m, c, t);
  // Loose swinging is for the way out of a blow, not for the way in.
  o[C.loose] *= t < c.w ? 0.25 : 0.4 + 0.6 * smooth((t - c.w - 0.05) / 0.2);
}

// What the hands hold between two blows, and power-ups.
export { hold, useItem } from "./carry.js";
