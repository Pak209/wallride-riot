// Swings of bat and stick. The keys are those of strikes.js, only the arms are
// left out where both hands are on the shaft: arms.js works them out from where
// the hands are and where the weapon points.
//
// Both are heavy and long: feet and hips go first, the chest after them, then
// the hands, and the end of the weapon last of all. It is behind the hands until
// just before it lands, and then the fastest thing there is. The picture stands
// still at the contact, and that is the one everybody sees: the weapon has not
// passed him yet then, so that it shows beside the shoulder from behind.
//
// Four people swing them. Kiri snaps round and is back at once. Bo chops, sinks
// into it and has to heave the thing up again. Juno cuts one long clean line
// from low to high, and stays there. Vale lets go with one hand and twirls it.
import { arms, ground, GATHER } from "./arms.js";
import { oneHanded } from "./one-handed.js";
import { clip } from "./clip.js";
import { MOVES } from "../combat/moves.js";

const WHIP = {
    root: 0.8,
    hips: 0.5,
    leg: 0.5,
    chest: 0.8,
    head: 0.5,
    arm: 1,
    fore: 1,
    wrist: 1.2,
    hand: 1,
    tool: 1.05,
  },
  // They reach further than arms and body do: the game lets a swing land from
  // five metres off, and he rolls up to him for what he can.
  // The end of it hits, and only who stands close is met further down.
  FAR = { by: "tool", far: 5, fast: 14, slide: 0.65 },
  BLOW = { lead: 0, whip: WHIP },
  OUT = {
    leg: 2.3,
    hips: 2.4,
    root: 2.4,
    chest: 2.45,
    head: 2.3,
    arms: 2.55,
    tool: 2.55,
  },
  LATE = {
    ...OUT,
    leg: 2.6,
    hips: 2.7,
    root: 2.7,
    chest: 2.7,
    arms: 2.75,
    tool: 2.75,
  },
  // A weapon that ends on the left comes back round the front, and goes the
  // shortest way to where it is carried only from there.
  FRONT = { ...OUT, arms: 2.94, tool: 2.94 },
  // Metres between the two hands on a shaft, as in animator.js, and from the
  // right one to the end of it.
  BAT = { apart: 0.107, behind: 0.167 },
  STICK = { apart: 0.252, behind: 0.345 };
// The left skate carries him round once after a heavy swing, for whatever the
// rest of him does meanwhile.
// prettier-ignore
const PIVOT = [
    { s: 0.337, turn: 80, P: [0.18, -0.12, -0.18], lToe: 10, l: [0.2, -0.5], lLoad: 1 },
    { s: 0.354, turn: 94, P: [0.12, -0.16, -0.16], lToe: 8, l: [0.08, -0.42], lLoad: 1 },
    { s: 0.387, turn: 122, P: [0, -0.16, -0.17], lToe: 8, l: [-0.05, -0.26], lLoad: 1 },
    { s: 0.437, turn: 170, P: [-0.06, -0.1, -0.18], lToe: 8, l: [-0.06, -0.08], lLoad: 1 },
    { s: 0.507, turn: 236, P: [-0.05, -0.04, -0.16], lToe: 8, l: [-0.03, 0.04], lLoad: 1 },
    { s: 0.587, turn: 304, P: [0, 0, -0.15], lToe: 10, l: [0.06, 0.12], lLoad: 1 },
    { s: 0.657, turn: 346, P: [0.02, 0.03, -0.17], lToe: 10, l: [0.22, 0.14], lLoad: 0.6 },
    { s: 0.717, turn: 356, P: [0.01, 0.02, -0.16], lToe: 8, l: [0.24, 0.13], lLoad: 0.55 },
    { s: 0.767, turn: 360, P: [-0.01, 0.01, -0.15], lToe: 6, l: [0.24, 0.12], lLoad: 0.52 },
  ],
  round = (keys) => PIVOT.map((k, i) => ({ ...k, two: 1, ...keys[i] }));

// ------------------------------------------------------------- Kiri, and all
// prettier-ignore
const BLOWS = {
  // Flat, from behind the right shoulder to behind the left one.
  bat: {
    hit: { ...FAR, long: 0.95, side: -0.16, up: 1.26 },
    out: OUT,
    ...BLOW,
    keys: [
      { s: 0.026, P: [-0.1, -0.05, -0.21], hips: [8, -34, 3], chest: [15, -60, 5], rh: [-0.04, 0.42, 1.36], tool: [-152, 40], two: 1, // LOAD
        rToe: 28, r: [-0.2, 0.17], rLoad: 0.8, lToe: 5, lPitch: 8, l: [0.24, 0.13], lLoad: 0.2 },
      { s: 0.043, P: [-0.04, 0, -0.22], hips: [9, -4, 1], chest: [17, -36, 2], rh: [0.18, 0.46, 1.3], tool: [-128, 26], two: 1,
        rToe: 22, rPitch: 6, r: [-0.21, 0.17], rLoad: 0.6, lToe: 5, l: [0.36, 0.13], lLoad: 0.4 },
      { s: 0.057, P: [0.02, 0.06, -0.21], hips: [10, 24, -1], chest: [19, -4, -3], rh: [0.4, 0.34, 1.25], tool: [-100, 12], two: 1, // drive
        rToe: 14, rPitch: 18, r: [-0.23, 0.17], rLoad: 0.45, lToe: 7, l: [0.42, 0.13], lLoad: 0.55 },
      { s: 0.085, P: [0.09, 0.15, -0.18], hips: [10, 50, -4], chest: [20, 40, -12], rh: [0.6, -0.14, 1.22], tool: [-22, 1], two: 1, // CONTACT
        rToe: 8, rPitch: 34, r: [-0.25, 0.15], rLoad: 0.25, lToe: 12, l: [0.44, 0.14], lLoad: 0.75 },
      { s: 0.102, P: [0.1, 0.16, -0.16], hips: [9, 54, -4], chest: [18, 58, -12], rh: [0.56, -0.33, 1.24], tool: [14, 5], two: 1,
        rToe: 8, rPitch: 38, r: [-0.25, 0.14], rLoad: 0.2, lToe: 14, l: [0.44, 0.14], lLoad: 0.8 },
      { s: 0.118, P: [0.1, 0.15, -0.13], hips: [8, 55, -3], chest: [15, 72, -10], rh: [0.43, -0.48, 1.29], tool: [50, 9], two: 1 },
      { s: 0.135, P: [0.08, 0.13, -0.11], hips: [7, 55, -2], chest: [11, 80, -7], rh: [0.27, -0.53, 1.36], tool: [86, 13], two: 1 },
      { s: 0.17, P: [0.05, 0.1, -0.09], hips: [5, 53, 0], chest: [7, 86, -3], rh: [0.03, -0.46, 1.48], tool: [172, 4], two: 1, // THROUGH
        rToe: 8, rPitch: 34, r: [-0.2, 0.15], rLoad: 0.2, lToe: 14, l: [0.42, 0.13], lLoad: 0.8 },
      { s: 0.22, P: [0.03, 0.07, -0.12], hips: [5, 48, 0], chest: [8, 82, -2], rh: [-0.02, -0.4, 1.5], tool: [204, -10], two: 1 }, // round his back
      { s: 0.295, P: [0, 0.02, -0.15], hips: [7, 12, 0], chest: [14, 24, 0], rh: [0.38, -0.08, 1.42], tool: [196, 74], two: 1, // up before him
        rToe: 16, rPitch: 6, r: [-0.17, 0.15], rLoad: 0.46, lToe: 5, l: [0.3, 0.12], lLoad: 0.54 },
      { s: 0.36, P: [-0.03, 0, -0.14], hips: [7, -18, 0], chest: [14, -24, 0], rh: [0.18, 0.3, 1.4], tool: [202, 62], two: 1, // ready
        rToe: 24, r: [-0.16, 0.14], rLoad: 0.48, lToe: 5, l: [0.24, 0.12], lLoad: 0.52 },
    ],
  },
  // And back from there when it comes at once: a step, and up over the right.
  batBack: {
    hit: { ...FAR, long: 0.95, side: 0.16, up: 1.3 },
    out: OUT,
    ...BLOW,
    keys: [
      { s: 0.026, P: [0.02, 0.08, -0.2], hips: [8, 50, -3], chest: [15, 86, -4], rh: [0.06, -0.5, 1.4], tool: [196, 14], two: 1, // LOAD
        rToe: 8, rPitch: 26, r: [-0.16, 0.15, 0.02], lToe: 12, l: [0.36, 0.14], lLoad: 0.85 },
      { s: 0.043, P: [0.05, 0.04, -0.21], hips: [9, 22, 0], chest: [17, 64, -2], rh: [0.3, -0.48, 1.33], tool: [166, 14], two: 1,
        rToe: 8, rPitch: 8, r: [0.04, 0.14, 0.05], lToe: 8, l: [0.26, 0.14], lLoad: 0.85 },
      { s: 0.057, P: [0.07, -0.02, -0.2], hips: [9, -4, 2], chest: [18, 34, 3], rh: [0.46, -0.3, 1.27], tool: [128, 9], two: 1, // drive
        rToe: 10, rPitch: 0, r: [0.22, 0.14, 0.02], lToe: 6, l: [0.14, 0.15], lLoad: 0.7 },
      { s: 0.085, P: [0.1, -0.14, -0.17], hips: [9, -34, 5], chest: [19, -14, 11], rh: [0.58, 0.16, 1.22], tool: [24, 1], two: 1, // CONTACT
        rToe: 14, r: [0.34, 0.15], rLoad: 0.7, lToe: 5, lPitch: 22, l: [-0.06, 0.16], lLoad: 0.3 },
      { s: 0.102, P: [0.1, -0.15, -0.15], hips: [8, -40, 5], chest: [17, -34, 11], rh: [0.52, 0.35, 1.26], tool: [-12, 6], two: 1,
        rToe: 15, r: [0.34, 0.15], rLoad: 0.78, lToe: 5, lPitch: 28, l: [-0.08, 0.16], lLoad: 0.22 },
      { s: 0.118, P: [0.09, -0.14, -0.12], hips: [7, -42, 4], chest: [14, -48, 9], rh: [0.41, 0.49, 1.34], tool: [-48, 14], two: 1 },
      { s: 0.135, P: [0.07, -0.12, -0.1], hips: [6, -43, 3], chest: [10, -58, 6], rh: [0.26, 0.54, 1.44], tool: [-85, 25], two: 1 },
      { s: 0.17, P: [0.04, -0.09, -0.08], hips: [4, -43, 1], chest: [5, -66, 3], rh: [0.03, 0.46, 1.62], tool: [-156, 36], two: 1, // THROUGH
        rToe: 16, r: [0.3, 0.14], rLoad: 0.75, lToe: 5, lPitch: 20, l: [-0.06, 0.16], lLoad: 0.25 },
      { s: 0.225, P: [0.01, -0.05, -0.12], hips: [5, -36, 1], chest: [9, -56, 2], rh: [0.02, 0.38, 1.58], tool: [-176, 36], two: 1 },
      { s: 0.345, P: [-0.03, 0, -0.14], hips: [7, -20, 0], chest: [14, -28, 0], rh: [0.16, 0.3, 1.42], tool: [-158, 58], two: 1, // ready
        rToe: 24, r: [-0.1, 0.14], rLoad: 0.5, lToe: 5, l: [0.16, 0.13], lLoad: 0.5 },
    ],
  },
  // The home run. The knee comes up, he falls into the step, the hips fire, and
  // the bat takes him right round with it.
  batHeavy: {
    hit: { ...FAR, long: 0.95, side: -0.16, up: 1.24 },
    out: LATE,
    charged: { ...GATHER, hips: [-2, -6, 0], chest: [-7, -12, 2], rh: [-0.2, 0, 0.04], tool: [-12, -8] },
    ...BLOW,
    keys: [
      { s: 0.048, turn: -8, P: [-0.02, 0.03, -0.13], hips: [5, -8, 0], chest: [11, -14, -2], rh: [0.16, 0.28, 1.42], tool: [-168, 72], two: 1, // waggles
        rToe: 14, r: [-0.14, 0.15], rLoad: 0.45, lToe: 5, l: [0.2, 0.13], lLoad: 0.55 },
      { s: 0.115, turn: -28, P: [-0.1, -0.05, -0.17], hips: [6, -38, 3], chest: [10, -60, 3], rh: [-0.03, 0.38, 1.48], tool: [-160, 60], two: 1, // sinks
        rToe: 26, r: [-0.2, 0.14], rLoad: 1, lToe: 5, lPitch: 8, l: [0.18, 0.12, 0.12] },
      { s: 0.184, turn: -44, P: [-0.17, -0.09, -0.2], hips: [4, -54, 5], chest: [8, -88, 6], rh: [-0.2, 0.34, 1.54], tool: [-158, 52], two: 1, // LOAD
        rToe: 34, r: [-0.2, 0.14], rLoad: 1, lToe: 2, lPitch: 24, l: [0.18, 0.01, 0.36] },
      { s: 0.23, turn: -26, P: [-0.06, -0.04, -0.25], hips: [6, -34, 4], chest: [12, -88, 6], rh: [-0.18, 0.4, 1.46], tool: [-152, 42], two: 1, // falls into it
        rToe: 28, rPitch: 8, r: [-0.22, 0.15], rLoad: 1, lToe: 5, lPitch: -8, l: [0.5, 0.12, 0.06] },
      { s: 0.259, turn: 4, P: [0.05, 0.03, -0.26], hips: [9, 8, 1], chest: [16, -66, 3], rh: [0, 0.44, 1.36], tool: [-140, 26], two: 1, // plants, hips first
        rToe: 14, rPitch: 22, r: [-0.25, 0.15], rLoad: 0.5, lToe: 8, l: [0.58, 0.13], lLoad: 0.5 },
      { s: 0.283, turn: 32, P: [0.11, 0.09, -0.25], hips: [10, 46, -2], chest: [19, -22, -3], rh: [0.28, 0.4, 1.25], tool: [-116, 10], two: 1, // drive
        rToe: 2, rPitch: 38, r: [-0.24, 0.13], rLoad: 0.35, lToe: 12, l: [0.58, 0.13], lLoad: 0.65 },
      { s: 0.32, turn: 66, P: [0.15, 0.17, -0.21], hips: [10, 78, -6], chest: [20, 50, -14], rh: [0.62, -0.1, 1.2], tool: [-22, 1], two: 1, // CONTACT
        rToe: -14, rPitch: 52, r: [-0.2, 0.08], rLoad: 0.12, lToe: 20, l: [0.56, 0.14], lLoad: 0.88 },
    ].map(ground).concat(round([
      { hips: [8, 6, -5], chest: [16, -4, -12], rh: [0.52, 0.44, 1.22], tool: [-64, 5], rToe: 6, rPitch: 50, r: [-0.24, 0.02, 0.03] },
      { hips: [6, 6, -3], chest: [11, 8, -8], rh: [0.52, 0.24, 1.25], tool: [-33, 8], rToe: 8, rPitch: 44, r: [-0.32, 0.18, 0.1] },
      { hips: [2, 4, 2], chest: [4, 20, 4], rh: [0.47, 0.02, 1.28], tool: [15, 10], rToe: 14, rPitch: 30, r: [-0.3, 0.42, 0.19] }, // it pulls, he leans away
      { hips: [-2, 2, 6], chest: [-2, 32, 14], rh: [0.31, -0.12, 1.28], tool: [58, 12], rToe: 20, rPitch: 18, r: [-0.1, 0.6, 0.22] },
      { hips: [-2, 4, 5], chest: [-2, 44, 12], rh: [0.21, -0.28, 1.33], tool: [94, 14], rToe: 18, rPitch: 8, r: [0.08, 0.56, 0.16] }, // THROUGH
      { hips: [2, 14, 1], chest: [2, 60, 4], rh: [0.12, -0.4, 1.43], tool: [138, 10], rToe: 10, rPitch: 0, r: [0.06, 0.34, 0.04] },
      { hips: [5, 30, 0], chest: [7, 74, 0], rh: [0.02, -0.4, 1.51], tool: [186, -4], rToe: 12, r: [-0.12, 0.2], rLoad: 0.4 }, // round his back
      { hips: [6, 26, 0], chest: [9, 60, 0], rh: [0.1, -0.34, 1.5], tool: [200, 20], rToe: 14, r: [-0.14, 0.18], rLoad: 0.45 },
      { hips: [7, 8, 0], chest: [12, 20, 0], rh: [0.38, -0.08, 1.44], tool: [198, 70], rToe: 18, r: [-0.15, 0.16], rLoad: 0.48 },
    ])),
  },
  // A wide low sweep that comes up at the end.
  stick: {
    hit: { ...FAR, long: 1.22, side: -0.16, up: 1 },
    out: FRONT,
    ...BLOW,
    keys: [
      { s: 0.03, P: [-0.1, -0.06, -0.24], hips: [10, -34, 4], chest: [22, -58, 7], rh: [-0.02, 0.5, 1.1], tool: [-142, -8], two: 1, // LOAD
        rToe: 29, r: [-0.21, 0.18], rLoad: 0.8, lToe: 5, lPitch: 8, l: [0.26, 0.14], lLoad: 0.2 },
      { s: 0.05, P: [-0.03, 0, -0.26], hips: [11, -4, 2], chest: [25, -36, 4], rh: [0.2, 0.52, 1.04], tool: [-120, -13], two: 1,
        rToe: 22, rPitch: 8, r: [-0.23, 0.18], rLoad: 0.6, lToe: 5, l: [0.4, 0.14], lLoad: 0.4 },
      { s: 0.068, P: [0.05, 0.07, -0.26], hips: [12, 26, -1], chest: [26, -4, -3], rh: [0.45, 0.38, 1.02], tool: [-88, -13], two: 1, // drive
        rToe: 13, rPitch: 20, r: [-0.26, 0.18], rLoad: 0.42, lToe: 7, l: [0.5, 0.14], lLoad: 0.58 },
      { s: 0.1, P: [0.11, 0.17, -0.23], hips: [12, 54, -5], chest: [23, 42, -13], rh: [0.66, -0.12, 1.04], tool: [-18, -5], two: 1, // CONTACT
        rToe: 8, rPitch: 38, r: [-0.28, 0.16], rLoad: 0.2, lToe: 12, l: [0.52, 0.15], lLoad: 0.8 },
      { s: 0.116, P: [0.12, 0.18, -0.2], hips: [11, 57, -5], chest: [21, 58, -12], rh: [0.6, -0.33, 1.07], tool: [9, 0], two: 1,
        rToe: 8, rPitch: 42, r: [-0.28, 0.15], rLoad: 0.15, lToe: 14, l: [0.52, 0.15], lLoad: 0.85 },
      { s: 0.133, P: [0.12, 0.17, -0.16], hips: [9, 58, -4], chest: [17, 71, -10], rh: [0.47, -0.5, 1.15], tool: [38, 7], two: 1 },
      { s: 0.15, P: [0.11, 0.15, -0.13], hips: [8, 58, -3], chest: [13, 80, -7], rh: [0.32, -0.56, 1.24], tool: [67, 16], two: 1 },
      { s: 0.193, P: [0.07, 0.11, -0.09], hips: [5, 56, 0], chest: [6, 88, -2], rh: [0.05, -0.52, 1.46], tool: [142, 26], two: 1, // THROUGH
        rToe: 8, rPitch: 36, r: [-0.22, 0.16], rLoad: 0.18, lToe: 14, l: [0.48, 0.14], lLoad: 0.82 },
      { s: 0.243, P: [0.04, 0.07, -0.12], hips: [5, 48, 0], chest: [8, 80, 0], rh: [0.04, -0.46, 1.5], tool: [168, 26], two: 1 }, // round his back
      { s: 0.328, P: [0, 0.02, -0.16], hips: [8, 14, 0], chest: [17, 24, 0], rh: [0.36, -0.2, 1.46], tool: [116, 58], two: 1, // over before him
        rToe: 16, rPitch: 6, r: [-0.18, 0.16], rLoad: 0.46, lToe: 5, l: [0.32, 0.13], lLoad: 0.54 },
      { s: 0.41, P: [-0.03, 0, -0.17], hips: [8, -14, 0], chest: [18, -20, 0], rh: [0.42, 0.12, 1.32], tool: [20, 56], two: 1,
        rToe: 24, r: [-0.17, 0.15], rLoad: 0.48, lToe: 5, l: [0.26, 0.13], lLoad: 0.52 },
    ],
  },
  // Back again, from high on the left down through him.
  stickBack: {
    hit: { ...FAR, long: 1.22, side: 0.16, up: 1.05 },
    out: OUT,
    ...BLOW,
    keys: [
      { s: 0.03, P: [0.03, 0.09, -0.2], hips: [9, 52, -3], chest: [16, 88, -3], rh: [0.06, -0.52, 1.36], tool: [160, 20], two: 1, // LOAD
        rToe: 8, rPitch: 24, r: [-0.16, 0.16, 0.02], lToe: 12, l: [0.38, 0.15], lLoad: 0.85 },
      { s: 0.05, P: [0.06, 0.05, -0.22], hips: [10, 24, 0], chest: [20, 66, -1], rh: [0.3, -0.52, 1.24], tool: [132, 12], two: 1,
        rToe: 8, rPitch: 8, r: [0.06, 0.15, 0.05], lToe: 8, l: [0.28, 0.15], lLoad: 0.85 },
      { s: 0.068, P: [0.09, -0.02, -0.23], hips: [11, -6, 2], chest: [22, 34, 4], rh: [0.5, -0.32, 1.13], tool: [94, 4], two: 1, // drive
        rToe: 10, rPitch: 0, r: [0.26, 0.15, 0.02], lToe: 6, l: [0.16, 0.16], lLoad: 0.7 },
      { s: 0.1, P: [0.12, -0.16, -0.2], hips: [11, -38, 6], chest: [22, -18, 12], rh: [0.63, 0.16, 1.06], tool: [18, -4], two: 1, // CONTACT
        rToe: 14, r: [0.4, 0.16], rLoad: 0.74, lToe: 5, lPitch: 26, l: [-0.08, 0.17], lLoad: 0.26 },
      { s: 0.116, P: [0.12, -0.17, -0.18], hips: [10, -42, 6], chest: [21, -34, 12], rh: [0.57, 0.37, 1.08], tool: [-9, -1], two: 1,
        rToe: 15, r: [0.4, 0.16], rLoad: 0.8, lToe: 5, lPitch: 30, l: [-0.1, 0.17], lLoad: 0.2 },
      { s: 0.133, P: [0.12, -0.16, -0.15], hips: [9, -44, 5], chest: [18, -48, 10], rh: [0.43, 0.51, 1.11], tool: [-38, 4], two: 1 },
      { s: 0.15, P: [0.1, -0.13, -0.13], hips: [8, -45, 4], chest: [15, -58, 7], rh: [0.28, 0.56, 1.16], tool: [-67, 9], two: 1 },
      { s: 0.193, P: [0.05, -0.09, -0.12], hips: [7, -44, 2], chest: [13, -66, 4], rh: [0.03, 0.52, 1.22], tool: [-134, 12], two: 1, // THROUGH
        rToe: 16, r: [0.34, 0.15], rLoad: 0.75, lToe: 5, lPitch: 20, l: [-0.08, 0.17], lLoad: 0.25 },
      { s: 0.253, P: [0.02, -0.05, -0.15], hips: [8, -36, 1], chest: [15, -54, 2], rh: [0.08, 0.48, 1.16], tool: [-148, 0], two: 1 },
      { s: 0.383, P: [-0.04, 0, -0.17], hips: [8, -20, 0], chest: [18, -28, 0], rh: [0.3, 0.38, 1.1], tool: [-96, -10], two: 1, // ready
        rToe: 24, r: [-0.1, 0.15], rLoad: 0.5, lToe: 5, l: [0.18, 0.14], lLoad: 0.5 },
    ],
  },
  // The slap shot: high behind him, down onto the ground, through and up, until
  // he stands on the front skate alone.
  stickHeavy: {
    hit: { ...FAR, long: 1.22, side: -0.16, up: 0.9 },
    out: { ...OUT, leg: 2.5, hips: 2.55, root: 2.55, chest: 2.6, arms: 2.94, tool: 2.94 },
    charged: { ...GATHER, hips: [-2, -6, 0], chest: [-7, -12, 2], rh: [-0.2, 0, 0.04], tool: [-12, 8] },
    ...BLOW,
    keys: [
      { s: 0.05, P: [0, 0.03, -0.16], hips: [8, -10, 0], chest: [18, -20, -2], rh: [0.34, 0.36, 1.08], tool: [-76, -16], two: 1, // looks at it
        rToe: 16, r: [-0.16, 0.15], rLoad: 0.42, lToe: 5, l: [0.24, 0.13], lLoad: 0.58 },
      { s: 0.11, P: [-0.1, -0.05, -0.2], hips: [8, -36, 3], chest: [16, -62, 5], rh: [0.04, 0.54, 1.24], tool: [-116, 26], two: 1, // draws back
        rToe: 26, r: [-0.21, 0.16], rLoad: 0.85, lToe: 5, lPitch: 6, l: [0.18, 0.13, 0.03] },
      { s: 0.18, P: [-0.17, -0.09, -0.21], hips: [5, -48, 5], chest: [10, -90, 9], rh: [-0.2, 0.52, 1.44], tool: [-150, 56], two: 1, // LOAD
        rToe: 34, r: [-0.22, 0.16], rLoad: 1, lToe: 2, lPitch: 14, l: [0.12, 0.08, 0.14] },
      { s: 0.222, P: [-0.05, -0.02, -0.28], hips: [9, -28, 4], chest: [18, -84, 8], rh: [-0.14, 0.58, 1.3], tool: [-138, 34], two: 1, // steps
        rToe: 28, rPitch: 8, r: [-0.24, 0.17], rLoad: 0.9, lToe: 5, lPitch: -6, l: [0.48, 0.14, 0.03] },
      { s: 0.255, P: [0.07, 0.05, -0.33], hips: [14, 14, 1], chest: [26, -48, 4], rh: [0.12, 0.6, 1], tool: [-108, -20], two: 1, // down
        rToe: 14, rPitch: 24, r: [-0.28, 0.17], rLoad: 0.5, lToe: 8, l: [0.64, 0.15], lLoad: 0.5 },
      { s: 0.278, P: [0.13, 0.11, -0.34], hips: [15, 38, -2], chest: [29, -10, -4], rh: [0.42, 0.42, 0.88], tool: [-70, -26], two: 1, // along the ground
        rToe: 6, rPitch: 36, r: [-0.3, 0.16], rLoad: 0.34, lToe: 10, l: [0.64, 0.15], lLoad: 0.66 },
      { s: 0.3, P: [0.16, 0.16, -0.31], hips: [14, 58, -5], chest: [27, 30, -14], rh: [0.67, 0, 0.92], tool: [-24, -14], two: 1, // CONTACT
        rToe: 2, rPitch: 46, r: [-0.3, 0.14], rLoad: 0.18, lToe: 14, l: [0.62, 0.15], lLoad: 0.82 },
      { s: 0.317, P: [0.19, 0.17, -0.25], hips: [11, 64, -5], chest: [21, 52, -14], rh: [0.67, -0.23, 1.01], tool: [2, 0], two: 1,
        rToe: 2, rPitch: 50, r: [-0.32, 0.14], rLoad: 0.12, lToe: 16, l: [0.6, 0.15], lLoad: 0.88 },
      { s: 0.333, P: [0.22, 0.16, -0.19], hips: [8, 68, -4], chest: [14, 68, -11], rh: [0.58, -0.4, 1.17], tool: [28, 17], two: 1,
        rToe: 4, rPitch: 48, r: [-0.36, 0.16, 0.04], lToe: 16, l: [0.56, 0.15], lLoad: 0.95 },
      { s: 0.36, P: [0.24, 0.15, -0.11], hips: [5, 72, -1], chest: [4, 84, -5], rh: [0.4, -0.5, 1.42], tool: [66, 39], two: 1, // lifts him
        rToe: 6, rPitch: 40, r: [-0.44, 0.2, 0.16], lToe: 17, l: [0.5, 0.14], lLoad: 1 },
      { s: 0.42, P: [0.23, 0.13, -0.06], hips: [2, 74, 2], chest: [-4, 96, 0], rh: [0.14, -0.5, 1.72], tool: [118, 58], two: 1, // HIGH
        rToe: 8, rPitch: 34, r: [-0.46, 0.24, 0.3], lToe: 18, l: [0.44, 0.13], lLoad: 1 },
      { s: 0.5, P: [0.17, 0.1, -0.08], hips: [2, 66, 2], chest: [-3, 92, 0], rh: [0.08, -0.46, 1.72], tool: [140, 56], two: 1,
        rToe: 8, rPitch: 28, r: [-0.36, 0.24, 0.26], lToe: 16, l: [0.38, 0.13], lLoad: 1 },
      { s: 0.6, P: [0.07, 0.04, -0.15], hips: [6, 26, 0], chest: [10, 42, 0], rh: [0.32, -0.24, 1.52], tool: [96, 66], two: 1, // comes down
        rToe: 14, rPitch: 6, r: [-0.16, 0.18, 0.04], lToe: 8, l: [0.32, 0.13], lLoad: 0.9 },
      { s: 0.76, P: [-0.04, 0, -0.17], hips: [8, -20, 0], chest: [18, -24, 0], rh: [0.4, 0.24, 1.24], tool: [-30, 34], two: 1,
        rToe: 24, r: [-0.17, 0.15], rLoad: 0.48, lToe: 5, l: [0.26, 0.13], lLoad: 0.52 },
    ],
  },
};
// The keys of a swing from second `a` to `b`, for whoever begins or ends alike.
const part = (id, a, b) => BLOWS[id].keys.filter((k) => k.s >= a && k.s <= b);

// ------------------------------------------------------------- Bo
// prettier-ignore
const BO = {
  // A chop from high on the right down to the left knee.
  bat: {
    hit: { ...FAR, long: 0.95, side: -0.16, up: 1.24 },
    out: FRONT,
    keys: [
      { s: 0.026, P: [-0.11, -0.05, -0.2], hips: [6, -32, 3], chest: [9, -58, 6], rh: [-0.04, 0.4, 1.56], tool: [-150, 52], two: 1, // LOAD
        rToe: 26, r: [-0.22, 0.22], rLoad: 0.85, lToe: 5, lPitch: 8, l: [0.24, 0.18], lLoad: 0.15 },
      { s: 0.043, P: [-0.03, 0, -0.23], hips: [9, -4, 1], chest: [14, -38, 3], rh: [0.18, 0.4, 1.45], tool: [-122, 34], two: 1,
        rToe: 20, r: [-0.23, 0.22], rLoad: 0.6, lToe: 5, l: [0.4, 0.18], lLoad: 0.4 },
      { s: 0.057, P: [0.04, 0.05, -0.25], hips: [11, 22, -1], chest: [19, -8, -2], rh: [0.4, 0.22, 1.32], tool: [-86, 16], two: 1, // drive
        rToe: 14, rPitch: 16, r: [-0.25, 0.21], rLoad: 0.45, lToe: 7, l: [0.48, 0.18], lLoad: 0.55 },
      { s: 0.085, P: [0.12, 0.13, -0.24], hips: [13, 46, -4], chest: [25, 36, -11], rh: [0.6, -0.12, 1.16], tool: [-22, -4], two: 1, // CONTACT
        rToe: 8, rPitch: 32, r: [-0.27, 0.2], rLoad: 0.25, lToe: 12, l: [0.5, 0.19], lLoad: 0.75 },
      { s: 0.102, P: [0.14, 0.14, -0.24], hips: [14, 50, -4], chest: [28, 52, -11], rh: [0.54, -0.34, 1.04], tool: [20, -12], two: 1 },
      { s: 0.118, P: [0.14, 0.13, -0.24], hips: [14, 52, -3], chest: [30, 63, -9], rh: [0.4, -0.48, 0.97], tool: [56, -17], two: 1 },
      { s: 0.135, P: [0.13, 0.12, -0.24], hips: [14, 52, -2], chest: [30, 70, -7], rh: [0.26, -0.52, 0.95], tool: [88, -17], two: 1 },
      { s: 0.185, P: [0.1, 0.1, -0.25], hips: [13, 50, -1], chest: [28, 74, -4], rh: [0.14, -0.5, 0.98], tool: [130, -10], two: 1, // THROUGH, all of him on it
        rToe: 8, rPitch: 30, r: [-0.24, 0.2], rLoad: 0.2, lToe: 14, l: [0.48, 0.19], lLoad: 0.8 },
      { s: 0.25, P: [0.07, 0.07, -0.24], hips: [12, 40, 0], chest: [26, 60, -3], rh: [0.18, -0.44, 1], tool: [126, -12], two: 1 },
      { s: 0.315, P: [0.03, 0.03, -0.2], hips: [9, 12, 0], chest: [19, 20, 0], rh: [0.33, -0.22, 1.18], tool: [90, 24], two: 1, // heaves it up again
        rToe: 14, rPitch: 6, r: [-0.2, 0.2], rLoad: 0.45, lToe: 8, l: [0.32, 0.18], lLoad: 0.55 },
      { s: 0.37, P: [0, 0, -0.15], hips: [7, -8, 0], chest: [13, -14, 0], rh: [0.42, 0.04, 1.31], tool: [32, 47], two: 1,
        rToe: 16, r: [-0.16, 0.19], rLoad: 0.5, lToe: 6, l: [0.24, 0.17], lLoad: 0.5 },
    ],
  },
  // And up again from there, over the right shoulder.
  batBack: {
    keys: [
      { s: 0.026, P: [0.05, 0.09, -0.25], hips: [12, 48, -2], chest: [26, 76, -3], rh: [0.12, -0.48, 1], tool: [140, -14], two: 1, // LOAD
        rToe: 8, rPitch: 26, r: [-0.16, 0.18, 0.02], lToe: 12, l: [0.38, 0.18], lLoad: 0.85 },
      { s: 0.043, P: [0.07, 0.04, -0.25], hips: [12, 22, 0], chest: [25, 56, -1], rh: [0.32, -0.42, 1], tool: [116, -12], two: 1,
        rToe: 8, rPitch: 8, r: [0.06, 0.17, 0.05], lToe: 8, l: [0.28, 0.18], lLoad: 0.85 },
      { s: 0.057, P: [0.09, -0.01, -0.23], hips: [11, -4, 2], chest: [23, 28, 3], rh: [0.46, -0.24, 1.05], tool: [86, -8], two: 1, // drive
        rToe: 10, rPitch: 0, r: [0.26, 0.17, 0.02], lToe: 6, l: [0.16, 0.19], lLoad: 0.7 },
      { s: 0.085, P: [0.11, -0.13, -0.19], hips: [9, -34, 5], chest: [19, -14, 10], rh: [0.58, 0.16, 1.18], tool: [24, 2], two: 1, // CONTACT
        rToe: 14, r: [0.4, 0.18], rLoad: 0.72, lToe: 5, lPitch: 24, l: [-0.06, 0.2], lLoad: 0.28 },
      { s: 0.102, P: [0.1, -0.14, -0.16], hips: [8, -40, 5], chest: [15, -32, 10], rh: [0.5, 0.35, 1.3], tool: [-18, 12], two: 1 },
      { s: 0.118, P: [0.09, -0.13, -0.12], hips: [6, -42, 4], chest: [10, -45, 8], rh: [0.37, 0.46, 1.43], tool: [-54, 23], two: 1 },
      { s: 0.135, P: [0.07, -0.11, -0.09], hips: [4, -43, 3], chest: [5, -54, 5], rh: [0.23, 0.48, 1.55], tool: [-90, 33], two: 1 },
      { s: 0.18, P: [0.03, -0.08, -0.07], hips: [2, -42, 1], chest: [0, -62, 2], rh: [0.04, 0.4, 1.72], tool: [-150, 42], two: 1, // THROUGH
        rToe: 16, r: [0.36, 0.17], rLoad: 0.75, lToe: 5, lPitch: 20, l: [-0.06, 0.19], lLoad: 0.25 },
      { s: 0.24, P: [0.01, -0.05, -0.1], hips: [3, -34, 1], chest: [5, -50, 1], rh: [0.04, 0.36, 1.68], tool: [-160, 42], two: 1 },
      { s: 0.355, P: [-0.02, 0, -0.15], hips: [7, -14, 0], chest: [13, -20, 0], rh: [0.22, 0.28, 1.34], tool: [-140, 50], two: 1,
        rToe: 18, r: [-0.06, 0.19], rLoad: 0.5, lToe: 6, l: [0.16, 0.18], lLoad: 0.5 },
    ],
  },
  // A truck. No dance: he drags it far behind him, stamps, and goes straight
  // through; the other foot has to catch him.
  batHeavy: {
    hit: { ...FAR, long: 0.95, side: -0.16, up: 1.2 },
    out: {
      ...LATE,
      leg: 2.75,
      root: 2.75,
      hips: 2.75,
      chest: 2.75,
      arms: 2.94,
      tool: 2.94,
    },
    charged: { ...GATHER, high: -0.12, hips: [-2, -6, 0], chest: [-8, -10, 2], rh: [-0.24, 0, 0.02], tool: [-8, -8] },
    keys: [
      { s: 0.048, turn: 0, P: [-0.02, 0.02, -0.15], hips: [6, -10, 0], chest: [13, -22, 0], rh: [0.14, 0.34, 1.24], tool: [-150, 44], two: 1,
        rToe: 16, r: [-0.16, 0.19], rLoad: 0.5, lToe: 5, l: [0.2, 0.17], lLoad: 0.5 },
      { s: 0.12, turn: -10, P: [-0.12, -0.06, -0.21], hips: [7, -38, 3], chest: [11, -66, 4], rh: [-0.12, 0.42, 1.26], tool: [-162, 14], two: 1, // drags it back
        rToe: 28, r: [-0.23, 0.2], rLoad: 1, lToe: 4, lPitch: 6, l: [0.2, 0.16, 0.06] },
      { s: 0.2, turn: -20, P: [-0.19, -0.08, -0.25], hips: [6, -54, 4], chest: [9, -96, 6], rh: [-0.3, 0.38, 1.32], tool: [-176, 0], two: 1, // LOAD
        rToe: 34, r: [-0.23, 0.2], rLoad: 1, lToe: 2, lPitch: 12, l: [0.3, 0.15, 0.14] },
      { s: 0.245, turn: -12, P: [-0.04, -0.03, -0.31], hips: [10, -30, 3], chest: [15, -90, 5], rh: [-0.24, 0.44, 1.24], tool: [-160, -8], two: 1, // stamps
        rToe: 26, rPitch: 10, r: [-0.26, 0.2], rLoad: 0.55, lToe: 5, l: [0.54, 0.17], lLoad: 0.45 },
      { s: 0.275, turn: 4, P: [0.09, 0.05, -0.34], hips: [13, 14, 0], chest: [20, -52, 1], rh: [0.06, 0.44, 1.12], tool: [-124, -10], two: 1,
        rToe: 14, rPitch: 24, r: [-0.28, 0.2], rLoad: 0.45, lToe: 8, l: [0.56, 0.18], lLoad: 0.55 },
      { s: 0.298, turn: 18, P: [0.14, 0.1, -0.32], hips: [14, 40, -2], chest: [23, -8, -6], rh: [0.4, 0.24, 1.11], tool: [-72, -5], two: 1, // drive
        rToe: 4, rPitch: 36, r: [-0.28, 0.17], rLoad: 0.3, lToe: 11, l: [0.56, 0.18], lLoad: 0.7 },
      { s: 0.32, turn: 30, P: [0.18, 0.15, -0.28], hips: [13, 62, -5], chest: [23, 40, -13], rh: [0.62, -0.1, 1.16], tool: [-22, 1], two: 1, // CONTACT
        rToe: -2, rPitch: 46, r: [-0.28, 0.14], rLoad: 0.16, lToe: 14, l: [0.56, 0.18], lLoad: 0.84 },
      { s: 0.337, turn: 40, P: [0.2, 0.16, -0.25], hips: [11, 72, -5], chest: [20, 60, -13], rh: [0.56, -0.32, 1.22], tool: [20, 7], two: 1,
        rToe: -4, rPitch: 50, r: [-0.26, 0.14, 0.02], lToe: 16, l: [0.56, 0.18], lLoad: 1 },
      { s: 0.354, turn: 50, P: [0.21, 0.16, -0.22], hips: [9, 80, -4], chest: [17, 76, -10], rh: [0.44, -0.46, 1.28], tool: [56, 11], two: 1,
        rToe: -6, rPitch: 40, r: [-0.18, 0.14, 0.09], lToe: 18, l: [0.55, 0.18], lLoad: 1 },
      { s: 0.39, turn: 66, P: [0.23, 0.14, -0.2], hips: [8, 92, -2], chest: [13, 100, -6], rh: [0.24, -0.52, 1.34], tool: [108, 10], two: 1, // it drags him on
        rToe: -10, rPitch: 10, r: [0.14, 0.12, 0.16], lToe: 22, l: [0.46, 0.18], lLoad: 1 },
      { s: 0.44, turn: 80, P: [0.28, 0.1, -0.25], hips: [10, 100, 0], chest: [14, 118, -3], rh: [0.08, -0.46, 1.34], tool: [158, 0], two: 1, // and the right foot stamps
        rToe: -16, rPitch: -6, r: [0.6, 0.1, 0.01], rLoad: 0.45, lToe: 26, lPitch: 12, l: [0.28, 0.18], lLoad: 0.55 },
      { s: 0.52, turn: 82, P: [0.33, 0.06, -0.33], hips: [14, 94, 2], chest: [20, 120, 0], rh: [0.1, -0.44, 1.26], tool: [190, -14], two: 1, // THROUGH
        rToe: -20, r: [0.68, 0.12], rLoad: 0.7, lToe: 30, lPitch: 34, l: [0.02, 0.2], lLoad: 0.3 },
      { s: 0.63, turn: 50, P: [0.22, 0.02, -0.22], hips: [10, 58, 0], chest: [16, 70, 0], rh: [0.3, -0.3, 1.34], tool: [128, 36], two: 1, // heaves it up again
        rToe: -4, r: [0.44, 0.16], rLoad: 0.6, lToe: 18, lPitch: 14, l: [0.06, 0.19], lLoad: 0.4 },
      { s: 0.7, turn: 20, P: [0.1, 0.01, -0.18], hips: [8, 20, 0], chest: [14, 24, 0], rh: [0.4, -0.06, 1.4], tool: [50, 56], two: 1,
        rToe: 6, r: [0.2, 0.17], rLoad: 0.55, lToe: 12, lPitch: 4, l: [0.12, 0.18], lLoad: 0.45 },
      { s: 0.77, turn: 0, P: [0, 0, -0.15], hips: [7, -8, 0], chest: [13, -14, 0], rh: [0.36, 0.14, 1.38], tool: [-36, 60], two: 1,
        rToe: 16, r: [0, 0.18], rLoad: 0.5, lToe: 8, l: [0.14, 0.17], lLoad: 0.5 },
    ].map(ground),
  },
  // Like an axe.
  stick: {
    hit: { ...FAR, long: 1.22, side: -0.16, up: 1.12 },
    out: FRONT,
    keys: [
      { s: 0.03, P: [-0.1, -0.04, -0.16], hips: [5, -26, 3], chest: [3, -46, 6], rh: [0, 0.34, 1.7], tool: [-150, 50], two: 1, // LOAD
        rToe: 26, r: [-0.22, 0.21], rLoad: 0.85, lToe: 5, lPitch: 8, l: [0.26, 0.18], lLoad: 0.15 },
      { s: 0.05, P: [-0.02, 0, -0.2], hips: [8, -2, 1], chest: [11, -28, 3], rh: [0.2, 0.34, 1.62], tool: [-122, 46], two: 1,
        rToe: 20, rPitch: 6, r: [-0.23, 0.21], rLoad: 0.6, lToe: 5, l: [0.42, 0.18], lLoad: 0.4 },
      { s: 0.068, P: [0.06, 0.05, -0.25], hips: [12, 22, -1], chest: [21, -2, -2], rh: [0.42, 0.22, 1.44], tool: [-86, 32], two: 1, // drive
        rToe: 13, rPitch: 18, r: [-0.26, 0.2], rLoad: 0.42, lToe: 7, l: [0.52, 0.18], lLoad: 0.58 },
      { s: 0.1, P: [0.12, 0.12, -0.28], hips: [16, 44, -4], chest: [28, 34, -10], rh: [0.66, -0.1, 1.12], tool: [-20, -1], two: 1, // CONTACT
        rToe: 8, rPitch: 34, r: [-0.28, 0.19], rLoad: 0.2, lToe: 12, l: [0.54, 0.19], lLoad: 0.8 },
      { s: 0.116, P: [0.14, 0.13, -0.3], hips: [17, 48, -4], chest: [32, 48, -10], rh: [0.6, -0.3, 0.99], tool: [12, -12], two: 1 },
      { s: 0.133, P: [0.15, 0.13, -0.31], hips: [18, 50, -3], chest: [34, 58, -8], rh: [0.48, -0.44, 0.91], tool: [42, -18], two: 1 },
      { s: 0.15, P: [0.15, 0.13, -0.32], hips: [18, 50, -3], chest: [35, 64, -7], rh: [0.36, -0.5, 0.88], tool: [68, -19], two: 1 },
      { s: 0.2, P: [0.13, 0.11, -0.32], hips: [17, 48, -2], chest: [34, 68, -5], rh: [0.24, -0.52, 0.9], tool: [98, -16], two: 1, // THROUGH, all of him on it
        rToe: 8, rPitch: 34, r: [-0.26, 0.19], rLoad: 0.2, lToe: 14, l: [0.52, 0.19], lLoad: 0.8 },
      { s: 0.27, P: [0.1, 0.08, -0.3], hips: [15, 38, 0], chest: [31, 56, -3], rh: [0.26, -0.46, 0.94], tool: [94, -18], two: 1 },
      { s: 0.345, P: [0.03, 0.02, -0.2], hips: [10, 6, 0], chest: [20, 12, 0], rh: [0.44, -0.12, 1.12], tool: [58, 10], two: 1, // heaves it up again
        rToe: 14, rPitch: 6, r: [-0.2, 0.2], rLoad: 0.45, lToe: 8, l: [0.34, 0.18], lLoad: 0.55 },
      { s: 0.41, P: [0, 0, -0.16], hips: [8, -6, 0], chest: [15, -10, 0], rh: [0.42, 0.12, 1.18], tool: [2, 26], two: 1,
        rToe: 16, r: [-0.16, 0.19], rLoad: 0.5, lToe: 6, l: [0.24, 0.17], lLoad: 0.5 },
    ],
  },
  stickBack: {
    keys: [
      { s: 0.03, P: [0.06, 0.09, -0.29], hips: [14, 48, -2], chest: [28, 74, -3], rh: [0.18, -0.5, 0.94], tool: [112, -16], two: 1, // LOAD
        rToe: 8, rPitch: 24, r: [-0.16, 0.18, 0.02], lToe: 12, l: [0.4, 0.19], lLoad: 0.85 },
      { s: 0.05, P: [0.08, 0.05, -0.28], hips: [14, 22, 0], chest: [27, 54, -1], rh: [0.36, -0.42, 0.96], tool: [96, -14], two: 1,
        rToe: 8, rPitch: 8, r: [0.08, 0.17, 0.05], lToe: 8, l: [0.3, 0.19], lLoad: 0.85 },
      { s: 0.068, P: [0.1, -0.01, -0.26], hips: [13, -4, 2], chest: [25, 26, 4], rh: [0.5, -0.22, 1.02], tool: [72, -9], two: 1, // drive
        rToe: 10, rPitch: 0, r: [0.3, 0.17, 0.02], lToe: 6, l: [0.18, 0.2], lLoad: 0.7 },
      { s: 0.1, P: [0.12, -0.13, -0.22], hips: [11, -36, 6], chest: [21, -16, 11], rh: [0.64, 0.16, 1.14], tool: [18, 1], two: 1, // CONTACT
        rToe: 14, r: [0.46, 0.18], rLoad: 0.74, lToe: 5, lPitch: 28, l: [-0.08, 0.2], lLoad: 0.26 },
      { s: 0.116, P: [0.12, -0.14, -0.19], hips: [10, -41, 6], chest: [18, -32, 11], rh: [0.56, 0.36, 1.25], tool: [-15, 12], two: 1 },
      { s: 0.133, P: [0.11, -0.13, -0.15], hips: [8, -43, 5], chest: [13, -45, 9], rh: [0.43, 0.46, 1.38], tool: [-46, 24], two: 1 },
      { s: 0.15, P: [0.09, -0.11, -0.12], hips: [6, -44, 3], chest: [8, -54, 6], rh: [0.29, 0.5, 1.52], tool: [-76, 36], two: 1 },
      { s: 0.2, P: [0.04, -0.07, -0.1], hips: [4, -42, 1], chest: [3, -60, 3], rh: [0.08, 0.42, 1.7], tool: [-126, 50], two: 1, // THROUGH
        rToe: 16, r: [0.4, 0.17], rLoad: 0.75, lToe: 5, lPitch: 22, l: [-0.08, 0.19], lLoad: 0.25 },
      { s: 0.26, P: [0.01, -0.04, -0.13], hips: [5, -34, 1], chest: [7, -50, 2], rh: [0.1, 0.38, 1.64], tool: [-138, 50], two: 1 },
      { s: 0.385, P: [-0.02, 0, -0.16], hips: [8, -10, 0], chest: [15, -16, 0], rh: [0.3, 0.3, 1.3], tool: [-100, 36], two: 1,
        rToe: 18, r: [-0.06, 0.19], rLoad: 0.5, lToe: 6, l: [0.18, 0.18], lLoad: 0.5 },
    ],
  },
  // The axe from over his head, down into the ground. Its tilt goes on past
  // straight up: behind him it is more than 90.
  stickHeavy: {
    hit: { ...FAR, long: 1.22, side: -0.04, up: 1.5 },
    out: { ...OUT, leg: 2.65, hips: 2.65, root: 2.65, chest: 2.65, arms: 2.7, tool: 2.7 },
    charged: { ...GATHER, fwd: -0.2, hips: [-4, 0, 0], chest: [-10, -4, 0], rh: [-0.24, 0, 0.02], tool: [0, 14] },
    keys: [
      { s: 0.05, P: [-0.01, 0.02, -0.15], hips: [5, -8, 0], chest: [10, -14, 0], rh: [0.36, 0.26, 1.32], tool: [-40, 40], two: 1,
        rToe: 16, r: [-0.16, 0.2], rLoad: 0.5, lToe: 5, l: [0.22, 0.18], lLoad: 0.5 },
      { s: 0.115, P: [-0.1, -0.02, -0.1], hips: [0, -16, 1], chest: [-4, -26, 2], rh: [0.18, 0.2, 1.8], tool: [-18, 104], two: 1, // swings it up
        rToe: 24, r: [-0.22, 0.2], rLoad: 0.9, lToe: 5, lPitch: 6, l: [0.22, 0.17, 0.05] },
      { s: 0.19, P: [-0.17, -0.03, -0.06], hips: [-6, -20, 1], chest: [-17, -34, 3], rh: [-0.04, 0.1, 2.02], tool: [-14, 158], two: 1, // LOAD
        rToe: 28, r: [-0.22, 0.2], rLoad: 1, lToe: 4, lPitch: 14, l: [0.3, 0.16, 0.2] },
      { s: 0.235, P: [0, 0, -0.16], hips: [4, -8, 1], chest: [-4, -26, 2], rh: [0.06, 0.1, 2], tool: [-14, 160], two: 1, // stamps
        rToe: 22, rPitch: 14, r: [-0.25, 0.2], rLoad: 0.6, lToe: 6, l: [0.58, 0.17], lLoad: 0.4 },
      { s: 0.255, P: [0.09, 0.04, -0.24], hips: [11, 6, 0], chest: [11, -12, 0], rh: [0.28, 0.08, 1.92], tool: [-14, 122], two: 1,
        rToe: 16, rPitch: 24, r: [-0.27, 0.2], rLoad: 0.45, lToe: 8, l: [0.6, 0.18], lLoad: 0.55 },
      { s: 0.278, P: [0.16, 0.15, -0.31], hips: [17, 20, -1], chest: [26, 3, -3], rh: [0.72, 0.04, 1.6], tool: [-12, 64], two: 1, // folds up
        rToe: 10, rPitch: 34, r: [-0.29, 0.19], rLoad: 0.3, lToe: 10, l: [0.6, 0.18], lLoad: 0.7 },
      { s: 0.3, P: [0.2, 0.19, -0.34], hips: [20, 30, -3], chest: [36, 16, -6], rh: [0.95, -0.03, 1.27], tool: [-8, 20], two: 1, // CONTACT
        rToe: 6, rPitch: 42, r: [-0.3, 0.18], rLoad: 0.2, lToe: 12, l: [0.6, 0.18], lLoad: 0.8 },
      { s: 0.317, P: [0.22, 0.2, -0.36], hips: [22, 33, -3], chest: [43, 20, -6], rh: [0.95, -0.05, 0.98], tool: [-4, -8], two: 1 },
      { s: 0.333, P: [0.22, 0.2, -0.38], hips: [23, 34, -3], chest: [47, 22, -6], rh: [0.92, -0.07, 0.76], tool: [-2, -28], two: 1 }, // into the ground
      { s: 0.36, P: [0.22, 0.2, -0.39], hips: [23, 34, -2], chest: [48, 22, -5], rh: [0.91, -0.07, 0.74], tool: [-2, -28], two: 1 },
      { s: 0.42, P: [0.21, 0.18, -0.37], hips: [22, 32, -2], chest: [45, 21, -4], rh: [0.88, -0.06, 0.82], tool: [-2, -23], two: 1, // it jumps back a little
        rToe: 6, rPitch: 40, r: [-0.29, 0.18], rLoad: 0.25, lToe: 12, l: [0.59, 0.18], lLoad: 0.75 },
      { s: 0.5, P: [0.19, 0.16, -0.37], hips: [21, 30, -1], chest: [44, 19, -3], rh: [0.86, -0.05, 0.76], tool: [-2, -28], two: 1 },
      { s: 0.62, P: [0.09, 0.06, -0.22], hips: [12, 8, 0], chest: [24, 4, 0], rh: [0.62, 0.06, 0.98], tool: [-14, -14], two: 1, // heaves it up again
        rToe: 14, rPitch: 8, r: [-0.2, 0.19], rLoad: 0.45, lToe: 8, l: [0.38, 0.18], lLoad: 0.55 },
      { s: 0.76, P: [0, 0, -0.16], hips: [8, -6, 0], chest: [15, -10, 0], rh: [0.42, 0.2, 1.2], tool: [-30, 26], two: 1,
        rToe: 16, r: [-0.16, 0.19], rLoad: 0.5, lToe: 6, l: [0.24, 0.17], lLoad: 0.5 },
    ],
  },
};

// ------------------------------------------------------------- Juno
// prettier-ignore
const JUNO = {
  // One line from low behind her to high on the left, and there it stays.
  bat: {
    hit: { ...FAR, long: 0.95, side: -0.16, up: 1.26 },
    out: FRONT,
    keys: [
      { s: 0.026, P: [-0.11, -0.06, -0.27], hips: [10, -36, 4], chest: [20, -62, 6], rh: [-0.1, 0.44, 1.1], tool: [-156, -16], two: 1, // LOAD
        rToe: 30, r: [-0.24, 0.16], rLoad: 0.85, lToe: 5, lPitch: 8, l: [0.26, 0.12], lLoad: 0.15 },
      { s: 0.043, P: [-0.03, 0, -0.29], hips: [11, -4, 2], chest: [23, -38, 3], rh: [0.16, 0.48, 1.04], tool: [-128, -16], two: 1,
        rToe: 24, rPitch: 8, r: [-0.26, 0.16], rLoad: 0.6, lToe: 5, l: [0.44, 0.12], lLoad: 0.4 },
      { s: 0.057, P: [0.04, 0.06, -0.28], hips: [11, 24, -1], chest: [23, -6, -3], rh: [0.38, 0.32, 1.06], tool: [-100, -12], two: 1, // drive
        rToe: 14, rPitch: 20, r: [-0.28, 0.15], rLoad: 0.42, lToe: 7, l: [0.52, 0.12], lLoad: 0.58 },
      { s: 0.085, P: [0.11, 0.15, -0.23], hips: [10, 50, -5], chest: [20, 40, -13], rh: [0.6, -0.12, 1.2], tool: [-22, 2], two: 1, // CONTACT
        rToe: 6, rPitch: 38, r: [-0.31, 0.13], rLoad: 0.2, lToe: 12, l: [0.54, 0.13], lLoad: 0.8 },
      { s: 0.102, P: [0.13, 0.16, -0.17], hips: [7, 55, -5], chest: [14, 57, -13], rh: [0.55, -0.34, 1.34], tool: [20, 15], two: 1 },
      { s: 0.118, P: [0.14, 0.16, -0.12], hips: [5, 58, -4], chest: [7, 72, -11], rh: [0.45, -0.46, 1.48], tool: [52, 27], two: 1 },
      { s: 0.135, P: [0.14, 0.15, -0.08], hips: [3, 60, -3], chest: [1, 82, -8], rh: [0.35, -0.52, 1.62], tool: [80, 37], two: 1 },
      { s: 0.18, P: [0.13, 0.14, -0.04], hips: [1, 60, -1], chest: [-4, 90, -5], rh: [0.24, -0.5, 1.76], tool: [112, 45], two: 1, // THROUGH
        rToe: 4, rPitch: 46, r: [-0.36, 0.13], rLoad: 0.1, lToe: 14, l: [0.5, 0.12], lLoad: 0.9 },
      { s: 0.24, P: [0.12, 0.13, -0.05], hips: [1, 58, 0], chest: [-3, 90, -4], rh: [0.22, -0.5, 1.77], tool: [116, 46], two: 1 },
      { s: 0.31, P: [0.03, 0.03, -0.14], hips: [6, 14, 0], chest: [10, 24, 0], rh: [0.45, -0.2, 1.47], tool: [80, 31], two: 1,
        rToe: 16, rPitch: 6, r: [-0.2, 0.15], rLoad: 0.45, lToe: 5, l: [0.34, 0.12], lLoad: 0.55 },
      { s: 0.37, P: [0, 0, -0.16], hips: [8, -10, 0], chest: [14, -12, 0], rh: [0.46, 0.08, 1.2], tool: [22, 4], two: 1,
        rToe: 22, r: [-0.17, 0.15], rLoad: 0.5, lToe: 5, l: [0.24, 0.12], lLoad: 0.5 },
    ],
  },
  // The same line back down.
  batBack: {
    keys: [
      { s: 0.026, P: [0.04, 0.1, -0.14], hips: [6, 54, -3], chest: [6, 90, -5], rh: [0.16, -0.48, 1.66], tool: [128, 44], two: 1, // LOAD
        rToe: 8, rPitch: 28, r: [-0.18, 0.14, 0.02], lToe: 12, l: [0.38, 0.13], lLoad: 0.85 },
      { s: 0.043, P: [0.06, 0.05, -0.18], hips: [8, 24, 0], chest: [13, 66, -2], rh: [0.34, -0.42, 1.54], tool: [106, 34], two: 1,
        rToe: 8, rPitch: 8, r: [0.06, 0.13, 0.05], lToe: 8, l: [0.28, 0.13], lLoad: 0.85 },
      { s: 0.057, P: [0.08, -0.01, -0.21], hips: [10, -4, 2], chest: [18, 34, 3], rh: [0.48, -0.24, 1.4], tool: [82, 22], two: 1, // drive
        rToe: 10, rPitch: 0, r: [0.28, 0.13, 0.02], lToe: 6, l: [0.16, 0.14], lLoad: 0.7 },
      { s: 0.085, P: [0.11, -0.14, -0.22], hips: [11, -36, 5], chest: [21, -14, 11], rh: [0.6, 0.16, 1.2], tool: [22, 0], two: 1, // CONTACT
        rToe: 14, r: [0.44, 0.14], rLoad: 0.75, lToe: 5, lPitch: 28, l: [-0.12, 0.15], lLoad: 0.25 },
      { s: 0.102, P: [0.11, -0.15, -0.22], hips: [12, -42, 5], chest: [23, -32, 10], rh: [0.52, 0.38, 1.09], tool: [-20, -10], two: 1 },
      { s: 0.118, P: [0.1, -0.14, -0.22], hips: [12, -44, 4], chest: [23, -46, 8], rh: [0.38, 0.5, 1.02], tool: [-58, -16], two: 1 },
      { s: 0.135, P: [0.08, -0.12, -0.21], hips: [11, -45, 3], chest: [22, -56, 6], rh: [0.22, 0.52, 1], tool: [-96, -18], two: 1 },
      { s: 0.18, P: [0.05, -0.09, -0.21], hips: [10, -45, 2], chest: [19, -64, 4], rh: [0, 0.46, 1.05], tool: [-150, -16], two: 1, // THROUGH
        rToe: 16, r: [0.38, 0.14], rLoad: 0.75, lToe: 5, lPitch: 24, l: [-0.12, 0.15], lLoad: 0.25 },
      { s: 0.24, P: [0.03, -0.06, -0.21], hips: [10, -40, 1], chest: [18, -58, 3], rh: [-0.02, 0.44, 1.06], tool: [-160, -16], two: 1 },
      { s: 0.355, P: [-0.02, 0, -0.17], hips: [9, -20, 0], chest: [17, -28, 0], rh: [0.06, 0.4, 1.08], tool: [-156, -18], two: 1,
        rToe: 24, r: [-0.08, 0.14], rLoad: 0.5, lToe: 5, l: [0.16, 0.13], lLoad: 0.5 },
    ],
  },
  // Down in the knees, round once on the left skate with the other leg out like
  // a pair of compasses, the bat as flat as a table.
  batHeavy: {
    hit: { ...FAR, long: 0.95, side: -0.16, up: 1.12 },
    out: { ...LATE, arms: 2.94, tool: 2.94 },
    keys: [
      { s: 0.048, turn: -6, P: [-0.02, 0.02, -0.21], hips: [8, -8, 0], chest: [17, -16, 0], rh: [0.16, 0.42, 1.1], tool: [-146, -12], two: 1,
        rToe: 16, r: [-0.17, 0.15], rLoad: 0.5, lToe: 5, l: [0.22, 0.12], lLoad: 0.5 },
      { s: 0.115, turn: -26, P: [-0.1, -0.05, -0.27], hips: [9, -38, 3], chest: [17, -62, 3], rh: [-0.08, 0.46, 1.08], tool: [-160, -14], two: 1, // coils
        rToe: 28, r: [-0.22, 0.15], rLoad: 1, lToe: 4, lPitch: 4, l: [0.18, 0.14, 0.05] },
      { s: 0.184, turn: -44, P: [-0.17, -0.09, -0.31], hips: [8, -54, 4], chest: [15, -92, 5], rh: [-0.26, 0.42, 1.1], tool: [-170, -12], two: 1, // LOAD
        rToe: 36, r: [-0.22, 0.15], rLoad: 1, lToe: -6, lPitch: 6, l: [0.34, 0.24, 0.12] },
      { s: 0.23, turn: -26, P: [-0.05, -0.04, -0.35], hips: [10, -34, 3], chest: [19, -90, 5], rh: [-0.22, 0.44, 1.06], tool: [-164, -12], two: 1,
        rToe: 28, rPitch: 8, r: [-0.24, 0.15], rLoad: 1, lToe: 4, lPitch: -4, l: [0.56, 0.17, 0.04] },
      { s: 0.259, turn: 4, P: [0.06, 0.03, -0.36], hips: [13, 10, 1], chest: [23, -66, 2], rh: [-0.02, 0.44, 1.04], tool: [-146, -10], two: 1, // plants, hips first
        rToe: 14, rPitch: 26, r: [-0.27, 0.15], rLoad: 0.5, lToe: 8, l: [0.62, 0.13], lLoad: 0.5 },
      { s: 0.283, turn: 32, P: [0.12, 0.09, -0.34], hips: [13, 48, -2], chest: [23, -20, -4], rh: [0.28, 0.38, 1.05], tool: [-116, -6], two: 1, // drive
        rToe: 2, rPitch: 42, r: [-0.26, 0.12], rLoad: 0.35, lToe: 12, l: [0.6, 0.13], lLoad: 0.65 },
      { s: 0.32, turn: 66, P: [0.16, 0.17, -0.29], hips: [12, 80, -6], chest: [21, 52, -14], rh: [0.62, -0.1, 1.1], tool: [-22, 1], two: 1, // CONTACT
        rToe: -14, rPitch: 54, r: [-0.22, 0.08], rLoad: 0.12, lToe: 20, l: [0.57, 0.14], lLoad: 0.88 },
    ].map(ground).concat(round([
      { P: [0.18, -0.12, -0.28], hips: [9, 6, -5], chest: [18, -4, -12], rh: [0.5, 0.46, 1.1], tool: [-56, 3], rToe: 8, rPitch: 48, r: [-0.26, 0.06, 0.02] },
      { P: [0.12, -0.16, -0.28], hips: [8, 6, -3], chest: [15, 8, -8], rh: [0.52, 0.22, 1.1], tool: [-20, 4], rToe: 12, rPitch: 36, r: [-0.34, 0.26, 0.05] },
      { P: [0, -0.16, -0.31], hips: [6, 4, 3], chest: [12, 20, 6], rh: [0.46, -0.02, 1.08], tool: [28, 4], rToe: 20, rPitch: 10, r: [-0.28, 0.58, 0.08] },
      { P: [-0.05, -0.1, -0.34], hips: [5, 2, 8], chest: [10, 30, 14], rh: [0.32, -0.16, 1.06], tool: [62, 4], rToe: 28, r: [-0.06, 0.8, 0.09] },
      { P: [-0.05, -0.04, -0.34], hips: [5, 2, 8], chest: [9, 38, 13], rh: [0.28, -0.26, 1.08], tool: [86, 4], rToe: 22, r: [0.16, 0.78, 0.08] }, // THROUGH
      { P: [0, 0, -0.3], hips: [7, 8, 4], chest: [12, 40, 6], rh: [0.32, -0.26, 1.1], tool: [76, 2], rToe: 14, r: [0.16, 0.5, 0.03] },
      { P: [0.02, 0.03, -0.25], hips: [8, 10, 0], chest: [14, 24, 0], rh: [0.44, -0.04, 1.1], tool: [26, 0], rToe: 14, r: [-0.06, 0.24], rLoad: 0.4 },
      { P: [0.01, 0.02, -0.21], hips: [8, -4, 0], chest: [15, -6, 0], rh: [0.36, 0.28, 1.08], tool: [-38, -5], rToe: 18, r: [-0.14, 0.17], rLoad: 0.45 },
      { P: [-0.01, 0.01, -0.18], hips: [8, -16, 0], chest: [16, -22, 0], rh: [0.24, 0.4, 1.06], tool: [-98, -12], rToe: 22, r: [-0.16, 0.15], rLoad: 0.48 },
    ])),
  },
  // Flat over the ground in a long lunge.
  stick: {
    hit: { ...FAR, long: 1.22, side: -0.16, up: 0.74 },
    out: FRONT,
    keys: [
      { s: 0.03, P: [-0.11, -0.07, -0.33], hips: [12, -36, 4], chest: [26, -60, 7], rh: [-0.04, 0.5, 0.98], tool: [-150, -12], two: 1, // LOAD
        rToe: 30, r: [-0.26, 0.17], rLoad: 0.85, lToe: 5, lPitch: 8, l: [0.3, 0.13], lLoad: 0.15 },
      { s: 0.05, P: [-0.02, 0, -0.37], hips: [14, -4, 2], chest: [30, -38, 4], rh: [0.2, 0.54, 0.9], tool: [-126, -14], two: 1,
        rToe: 24, rPitch: 12, r: [-0.3, 0.17], rLoad: 0.6, lToe: 5, l: [0.5, 0.14], lLoad: 0.4 },
      { s: 0.068, P: [0.07, 0.07, -0.38], hips: [15, 26, -1], chest: [30, -4, -3], rh: [0.46, 0.4, 0.87], tool: [-90, -13], two: 1, // drive
        rToe: 13, rPitch: 28, r: [-0.36, 0.17], rLoad: 0.4, lToe: 7, l: [0.62, 0.14], lLoad: 0.6 },
      { s: 0.1, P: [0.13, 0.17, -0.37], hips: [15, 54, -5], chest: [26, 42, -13], rh: [0.68, -0.12, 0.86], tool: [-18, -7], two: 1, // CONTACT
        rToe: 6, rPitch: 50, r: [-0.44, 0.15], rLoad: 0.2, lToe: 12, l: [0.64, 0.15], lLoad: 0.8 },
      { s: 0.116, P: [0.14, 0.18, -0.36], hips: [14, 57, -5], chest: [25, 58, -12], rh: [0.6, -0.36, 0.88], tool: [15, -5], two: 1 },
      { s: 0.133, P: [0.14, 0.17, -0.35], hips: [13, 58, -4], chest: [23, 71, -10], rh: [0.46, -0.52, 0.9], tool: [47, -3], two: 1 },
      { s: 0.15, P: [0.13, 0.16, -0.34], hips: [12, 58, -3], chest: [21, 80, -7], rh: [0.3, -0.58, 0.93], tool: [78, -1], two: 1 },
      { s: 0.2, P: [0.11, 0.13, -0.32], hips: [11, 57, -1], chest: [18, 90, -3], rh: [0.1, -0.56, 0.99], tool: [130, 3], two: 1, // THROUGH
        rToe: 6, rPitch: 50, r: [-0.42, 0.16], rLoad: 0.15, lToe: 13, l: [0.6, 0.14], lLoad: 0.85 },
      { s: 0.26, P: [0.09, 0.1, -0.31], hips: [10, 52, 0], chest: [17, 84, -1], rh: [0.1, -0.52, 1.01], tool: [140, 3], two: 1 },
      { s: 0.335, P: [0.02, 0.03, -0.22], hips: [9, 12, 0], chest: [18, 18, 0], rh: [0.44, -0.14, 1.11], tool: [84, 9], two: 1,
        rToe: 16, rPitch: 8, r: [-0.24, 0.16], rLoad: 0.42, lToe: 6, l: [0.4, 0.13], lLoad: 0.58 },
      { s: 0.405, P: [-0.03, 0, -0.2], hips: [9, -14, 0], chest: [19, -20, 0], rh: [0.46, 0.16, 1.07], tool: [14, -10], two: 1,
        rToe: 22, r: [-0.18, 0.15], rLoad: 0.5, lToe: 5, l: [0.26, 0.13], lLoad: 0.5 },
    ],
  },
  stickBack: {
    hit: { ...FAR, long: 1.22, side: 0.16, up: 0.78 },
    keys: [
      { s: 0.03, P: [0.06, 0.1, -0.32], hips: [11, 52, -3], chest: [20, 90, -3], rh: [0.12, -0.54, 1.02], tool: [138, 2], two: 1, // LOAD
        rToe: 8, rPitch: 26, r: [-0.2, 0.15, 0.02], lToe: 12, l: [0.44, 0.14], lLoad: 0.85 },
      { s: 0.05, P: [0.08, 0.05, -0.34], hips: [12, 24, 0], chest: [23, 66, -1], rh: [0.34, -0.48, 0.96], tool: [122, 0], two: 1,
        rToe: 8, rPitch: 8, r: [0.08, 0.14, 0.05], lToe: 8, l: [0.32, 0.14], lLoad: 0.85 },
      { s: 0.068, P: [0.11, -0.02, -0.35], hips: [13, -6, 2], chest: [25, 34, 4], rh: [0.52, -0.3, 0.92], tool: [90, -3], two: 1, // drive
        rToe: 10, rPitch: 0, r: [0.36, 0.14, 0.02], lToe: 6, l: [0.16, 0.15], lLoad: 0.7 },
      { s: 0.1, P: [0.14, -0.16, -0.33], hips: [13, -38, 6], chest: [25, -18, 12], rh: [0.65, 0.16, 0.9], tool: [18, -6], two: 1, // CONTACT
        rToe: 14, r: [0.54, 0.15], rLoad: 0.76, lToe: 5, lPitch: 38, l: [-0.2, 0.16], lLoad: 0.24 },
      { s: 0.116, P: [0.14, -0.17, -0.32], hips: [13, -42, 6], chest: [24, -34, 12], rh: [0.57, 0.4, 0.9], tool: [-15, -6], two: 1 },
      { s: 0.133, P: [0.13, -0.16, -0.31], hips: [12, -44, 5], chest: [23, -48, 10], rh: [0.42, 0.53, 0.92], tool: [-47, -6], two: 1 },
      { s: 0.15, P: [0.11, -0.13, -0.3], hips: [11, -45, 4], chest: [22, -58, 7], rh: [0.26, 0.57, 0.95], tool: [-78, -6], two: 1 },
      { s: 0.2, P: [0.06, -0.09, -0.28], hips: [10, -44, 2], chest: [20, -66, 4], rh: [0.05, 0.5, 1], tool: [-136, -8], two: 1, // THROUGH
        rToe: 16, r: [0.46, 0.15], rLoad: 0.75, lToe: 5, lPitch: 30, l: [-0.2, 0.16], lLoad: 0.25 },
      { s: 0.26, P: [0.03, -0.05, -0.26], hips: [10, -36, 1], chest: [19, -54, 2], rh: [0.06, 0.48, 1], tool: [-146, -10], two: 1 },
      { s: 0.385, P: [-0.03, 0, -0.2], hips: [9, -18, 0], chest: [19, -26, 0], rh: [0.32, 0.36, 1.03], tool: [-70, -16], two: 1,
        rToe: 24, r: [-0.1, 0.15], rLoad: 0.5, lToe: 5, l: [0.18, 0.14], lLoad: 0.5 },
    ],
  },
  // She takes his legs away, her knee almost on the ground.
  stickHeavy: {
    hit: { ...FAR, long: 1.22, side: -0.16, up: 0.62 },
    out: { ...LATE, arms: 2.94, tool: 2.94 },
    keys: [
      { s: 0.05, P: [0, 0.02, -0.22], hips: [9, -10, 0], chest: [20, -20, -1], rh: [0.34, 0.4, 1.04], tool: [-84, -18], two: 1,
        rToe: 16, r: [-0.18, 0.15], rLoad: 0.45, lToe: 5, l: [0.26, 0.13], lLoad: 0.55 },
      { s: 0.11, P: [-0.1, -0.05, -0.28], hips: [10, -38, 3], chest: [20, -62, 4], rh: [0.04, 0.54, 1.03], tool: [-126, -10], two: 1, // draws back
        rToe: 28, r: [-0.24, 0.16], rLoad: 0.9, lToe: 5, lPitch: 4, l: [0.2, 0.13, 0.04] },
      { s: 0.18, P: [-0.17, -0.09, -0.32], hips: [9, -52, 4], chest: [17, -94, 6], rh: [-0.24, 0.48, 1.06], tool: [-162, -8], two: 1, // LOAD
        rToe: 36, r: [-0.24, 0.16], rLoad: 1, lToe: -4, lPitch: 8, l: [0.32, 0.2, 0.12] },
      { s: 0.222, P: [-0.03, -0.02, -0.4], hips: [12, -28, 3], chest: [22, -88, 6], rh: [-0.18, 0.54, 0.98], tool: [-152, -10], two: 1, // a long step
        rToe: 28, rPitch: 14, r: [-0.3, 0.17], rLoad: 0.85, lToe: 5, lPitch: -4, l: [0.62, 0.15, 0.03] },
      { s: 0.255, P: [0.11, 0.05, -0.46], hips: [16, 14, 0], chest: [28, -50, 2], rh: [0.12, 0.58, 0.86], tool: [-118, -14], two: 1,
        rToe: 14, rPitch: 40, r: [-0.46, 0.17], rLoad: 0.45, lToe: 8, l: [0.76, 0.15], lLoad: 0.55 },
      { s: 0.278, P: [0.19, 0.1, -0.48], hips: [18, 38, -2], chest: [30, -12, -4], rh: [0.48, 0.38, 0.78], tool: [-66, -14], two: 1, // drive
        rToe: 7, rPitch: 52, r: [-0.54, 0.16], rLoad: 0.3, lToe: 10, l: [0.78, 0.15], lLoad: 0.7 },
      { s: 0.3, P: [0.24, 0.15, -0.47], hips: [17, 58, -5], chest: [28, 32, -13], rh: [0.72, 0, 0.76], tool: [-24, -9], two: 1, // CONTACT
        rToe: 2, rPitch: 62, r: [-0.6, 0.14], rLoad: 0.18, lToe: 14, l: [0.78, 0.15], lLoad: 0.82 },
      { s: 0.317, P: [0.26, 0.16, -0.46], hips: [16, 63, -5], chest: [26, 54, -13], rh: [0.7, -0.26, 0.78], tool: [8, -6], two: 1 },
      { s: 0.333, P: [0.26, 0.16, -0.45], hips: [15, 66, -4], chest: [23, 70, -11], rh: [0.56, -0.46, 0.82], tool: [40, -3], two: 1 },
      { s: 0.36, P: [0.26, 0.15, -0.44], hips: [13, 68, -2], chest: [20, 88, -7], rh: [0.34, -0.56, 0.88], tool: [84, 1], two: 1 },
      { s: 0.42, P: [0.24, 0.14, -0.43], hips: [12, 68, 0], chest: [17, 98, -3], rh: [0.14, -0.52, 0.96], tool: [134, 5], two: 1, // THROUGH
        rToe: 2, rPitch: 62, r: [-0.6, 0.15], rLoad: 0.15, lToe: 16, l: [0.76, 0.14], lLoad: 0.85 },
      { s: 0.5, P: [0.22, 0.12, -0.42], hips: [12, 64, 0], chest: [16, 96, -1], rh: [0.1, -0.5, 0.98], tool: [146, 6], two: 1,
        rToe: 4, rPitch: 56, r: [-0.54, 0.15], rLoad: 0.18, lToe: 15, l: [0.72, 0.14], lLoad: 0.82 },
      { s: 0.62, P: [0.08, 0.04, -0.27], hips: [10, 24, 0], chest: [17, 38, 0], rh: [0.4, -0.26, 1.2], tool: [104, 30], two: 1, // rises
        rToe: 14, rPitch: 10, r: [-0.3, 0.16], rLoad: 0.35, lToe: 8, l: [0.46, 0.13], lLoad: 0.65 },
      { s: 0.76, P: [-0.02, 0, -0.2], hips: [9, -14, 0], chest: [19, -20, 0], rh: [0.38, 0.28, 1.06], tool: [-14, -12], two: 1,
        rToe: 22, r: [-0.18, 0.15], rLoad: 0.5, lToe: 5, l: [0.26, 0.13], lLoad: 0.5 },
    ],
  },
};

// ------------------------------------------------------------- Vale
// After the contact the left hand lets go and flies out behind him, the right
// one goes up over his head, and the weapon goes round there once by itself.
// It comes out of that where a swing begins: his second one is from the right
// again.
// prettier-ignore
const twirl = (s, by) => [
    { s: s + 0.04 * by, P: [0.02, 0.04, -0.07], hips: [2, 36, 2], chest: [-3, 46, 3], rh: [0.1, -0.1, 1.96], tool: [250, 8], two: 0, la: [-40, 88, 14, 0],
      rToe: 12, rPitch: 20, r: [-0.18, 0.16], rLoad: 0.3, lToe: 10, l: [0.34, 0.13], lLoad: 0.7 },
    { s: s + 0.08 * by, P: [0, 0.01, -0.09], hips: [3, 18, 1], chest: [0, 20, 3], rh: [0.16, 0.13, 1.94], tool: [330, 8], two: 0, la: [-26, 78, 22, 0] },
    { s: s + 0.13 * by, P: [-0.02, 0, -0.11], hips: [4, 0, 0], chest: [5, -6, 1], rh: [0.22, 0.3, 1.76], tool: [430, 14], two: 0, la: [-6, 54, 36, 0],
      rToe: 20, rPitch: 4, r: [-0.16, 0.16], rLoad: 0.46, lToe: 6, l: [0.26, 0.13], lLoad: 0.54 },
  ],
  // For feet that stand otherwise.
  above = ({ s, P, hips, chest, rh, tool, two, la }) => ({
    s,
    P,
    hips,
    chest,
    rh,
    tool,
    two,
    la,
  }),
  // prettier-ignore
  VALE = {
  bat: {
    keys: [
      ...part("bat", 0, 0.103),
      { s: 0.118, P: [0.1, 0.15, -0.12], hips: [6, 56, -3], chest: [10, 73, -9], rh: [0.44, -0.46, 1.36], tool: [60, 12], two: 1 },
      { s: 0.135, P: [0.08, 0.12, -0.09], hips: [4, 56, -1], chest: [4, 78, -5], rh: [0.27, -0.5, 1.54], tool: [104, 16], two: 0, la: [6, 26, 60, 0] },
      { s: 0.17, P: [0.05, 0.08, -0.06], hips: [2, 50, 1], chest: [-2, 70, 0], rh: [0.1, -0.34, 1.82], tool: [178, 12], two: 0, la: [-30, 62, 36, 0], // lets go
        rToe: 8, rPitch: 36, r: [-0.22, 0.15], rLoad: 0.2, lToe: 14, l: [0.42, 0.13], lLoad: 0.8 },
      ...twirl(0.17, 1),
      { s: 0.36, P: [-0.03, 0, -0.12], hips: [5, -12, 0], chest: [8, -18, 0], rh: [0.2, 0.36, 1.52], tool: [540, 46], two: 0, la: [10, 32, 50, 0],
        rToe: 22, r: [-0.16, 0.15], rLoad: 0.5, lToe: 5, l: [0.22, 0.13], lLoad: 0.5 },
    ],
  },
  batBack: {
    hit: { ...FAR, long: 0.95, side: -0.16, up: 1.24 },
    keys: [
      { s: 0.026, P: [-0.06, -0.03, -0.16], hips: [4, -26, 2], chest: [4, -48, 4], rh: [0.04, 0.4, 1.7], tool: [-142, 36], two: 0, la: [34, 40, 60, 0], // LOAD
        rToe: 20, rPitch: 4, r: [-0.12, 0.15, 0.02], lToe: 6, l: [0.26, 0.14], lLoad: 0.85 },
      { s: 0.043, P: [0.02, -0.02, -0.19], hips: [7, -4, 0], chest: [12, -30, 2], rh: [0.26, 0.42, 1.56], tool: [-116, 26], two: 0, la: [24, 44, 60, 0],
        rToe: 14, rPitch: -4, r: [0.12, 0.14, 0.05], lToe: 6, l: [0.2, 0.14], lLoad: 0.85 },
      { s: 0.057, P: [0.07, 0, -0.2], hips: [9, 18, -1], chest: [18, -4, -1], rh: [0.48, 0.3, 1.4], tool: [-86, 15], two: 0, la: [4, 48, 58, 0], // drive
        rToe: 6, r: [0.34, 0.13, 0.02], lToe: 6, lPitch: 8, l: [0.1, 0.15], lLoad: 0.7 },
      { s: 0.085, P: [0.13, 0.05, -0.18], hips: [10, 38, -4], chest: [21, 36, -10], rh: [0.76, -0.08, 1.2], tool: [-20, 0], two: 0, la: [-30, 54, 52, 0], // CONTACT
        rToe: 0, r: [0.46, 0.13], rLoad: 0.75, lToe: 8, lPitch: 28, l: [-0.08, 0.16], lLoad: 0.25 },
      { s: 0.102, P: [0.14, 0.07, -0.16], hips: [10, 42, -4], chest: [20, 54, -11], rh: [0.68, -0.36, 1.12], tool: [22, -6], two: 0, la: [-42, 66, 36, 0] },
      { s: 0.118, P: [0.13, 0.08, -0.14], hips: [9, 44, -3], chest: [16, 66, -9], rh: [0.5, -0.54, 1.09], tool: [60, -7], two: 0, la: [-50, 76, 26, 0] },
      { s: 0.135, P: [0.11, 0.08, -0.12], hips: [7, 45, -2], chest: [11, 72, -6], rh: [0.3, -0.58, 1.16], tool: [100, -3], two: 0, la: [-52, 82, 20, 0] },
      { s: 0.175, P: [0.07, 0.06, -0.08], hips: [3, 42, 0], chest: [2, 70, -1], rh: [0.08, -0.42, 1.54], tool: [178, 6], two: 0, la: [-50, 88, 16, 0], // THROUGH
        rToe: 0, r: [0.36, 0.14], rLoad: 0.75, lToe: 8, lPitch: 26, l: [-0.08, 0.16], lLoad: 0.25 },
      ...twirl(0.178, 1).map(above),
      { s: 0.365, P: [-0.03, 0, -0.12], hips: [5, -12, 0], chest: [8, -18, 0], rh: [0.2, 0.36, 1.52], tool: [540, 46], two: 0, la: [10, 32, 50, 0],
        rToe: 18, r: [0, 0.15], rLoad: 0.5, lToe: 6, l: [0.12, 0.15], lLoad: 0.5 },
    ],
  },
  // The knee as high as it goes, and out of it a turn on one leg, the bat flat
  // over his head in one hand.
  batHeavy: {
    charged: { ...GATHER, hips: [-3, -6, 0], chest: [-10, -10, 2], rh: [-0.2, 0, 0.05], tool: [-12, 6] },
    keys: [
      { s: 0.048, turn: -10, P: [-0.03, 0.02, -0.1], hips: [2, -10, 0], chest: [3, -18, -2], rh: [0.1, 0.32, 1.5], tool: [-162, 68], two: 1,
        rToe: 14, r: [-0.14, 0.16], rLoad: 0.5, lToe: 5, l: [0.18, 0.14], lLoad: 0.5 },
      { s: 0.11, turn: -32, P: [-0.13, -0.05, -0.1], hips: [-1, -44, 4], chest: [-5, -70, 6], rh: [-0.06, 0.36, 1.62], tool: [-152, 64], two: 1,
        rToe: 28, r: [-0.2, 0.14], rLoad: 1, lToe: 4, lPitch: 10, l: [0.2, 0.1, 0.28] },
      { s: 0.184, turn: -50, P: [-0.23, -0.07, -0.1], hips: [-6, -60, 6], chest: [-14, -98, 9], rh: [-0.24, 0.32, 1.72], tool: [-144, 58], two: 1, // LOAD
        rToe: 38, r: [-0.2, 0.14], rLoad: 1, lToe: 0, lPitch: 24, l: [0.42, 0.03, 0.62] },
      { s: 0.23, turn: -30, P: [-0.06, -0.03, -0.19], hips: [3, -38, 4], chest: [3, -94, 6], rh: [-0.2, 0.4, 1.56], tool: [-148, 46], two: 1, // falls into it
        rToe: 30, rPitch: 10, r: [-0.23, 0.15], rLoad: 1, lToe: 4, lPitch: -10, l: [0.66, 0.1, 0.16] },
      { s: 0.259, turn: 4, P: [0.08, 0.04, -0.25], hips: [9, 8, 0], chest: [14, -66, 3], rh: [0, 0.42, 1.4], tool: [-138, 28], two: 1, // plants, hips first
        rToe: 14, rPitch: 26, r: [-0.27, 0.15], rLoad: 0.5, lToe: 8, l: [0.66, 0.13], lLoad: 0.5 },
      { s: 0.283, turn: 32, P: [0.13, 0.1, -0.25], hips: [10, 46, -2], chest: [18, -20, -4], rh: [0.28, 0.38, 1.26], tool: [-114, 10], two: 1, // drive
        rToe: 2, rPitch: 40, r: [-0.25, 0.13], rLoad: 0.35, lToe: 12, l: [0.6, 0.13], lLoad: 0.65 },
    ].map(ground).concat(part("batHeavy", 0.3, 0.33), round([
      { hips: [8, 6, -5], chest: [14, -4, -12], rh: [0.5, 0.44, 1.24], tool: [-56, 8], rToe: 6, rPitch: 50, r: [-0.26, 0.04, 0.04] },
      { hips: [5, 6, -3], chest: [7, 8, -8], rh: [0.52, 0.2, 1.32], tool: [-20, 13], rToe: 8, rPitch: 44, r: [-0.32, 0.18, 0.16] },
      { P: [0, -0.16, -0.1], hips: [0, 4, 2], chest: [-4, 16, 5], rh: [0.44, 0, 1.58], tool: [34, 16], two: 0, la: [4, 26, 62, 0], rToe: 12, rPitch: 34, r: [-0.2, 0.24, 0.4] }, // lets go
      { P: [-0.04, -0.1, -0.06], hips: [-2, 2, 4], chest: [-6, 8, 8], rh: [0.26, 0.08, 1.86], tool: [74, 12], two: 0, la: [-28, 70, 30, 0], rToe: 24, rPitch: 40, r: [0.08, 0.18, 0.54] },
      { P: [-0.04, -0.04, -0.04], hips: [-2, 2, 3], chest: [-6, 2, 6], rh: [0.12, 0.12, 1.98], tool: [104, 8], two: 0, la: [-24, 94, 10, 0], rToe: 28, rPitch: 40, r: [0.12, 0.16, 0.56] }, // THROUGH
      { P: [0, 0, -0.05], hips: [0, 2, 1], chest: [-3, 0, 4], rh: [0.1, 0.18, 1.96], tool: [128, 9], two: 0, la: [-16, 90, 14, 0], rToe: 22, rPitch: 34, r: [0.1, 0.17, 0.46] },
      { P: [0.01, 0.02, -0.08], hips: [2, 0, 0], chest: [1, -4, 2], rh: [0.16, 0.26, 1.88], tool: [146, 16], two: 0, la: [-8, 74, 24, 0], rToe: 18, rPitch: 12, r: [0.02, 0.2, 0.18] },
      { P: [0, 0.01, -0.11], hips: [4, -8, 0], chest: [5, -12, 0], rh: [0.2, 0.33, 1.7], tool: [164, 32], two: 0, la: [4, 50, 36, 0], rToe: 20, r: [-0.1, 0.18], rLoad: 0.4 },
      { P: [-0.02, 0, -0.12], hips: [5, -12, 0], chest: [8, -18, 0], rh: [0.2, 0.36, 1.52], tool: [180, 46], two: 0, la: [10, 32, 50, 0], rToe: 22, r: [-0.14, 0.16], rLoad: 0.48 },
    ])),
  },
  stick: {
    out: FRONT,
    keys: [
      ...part("stick", 0, 0.134),
      { s: 0.15, P: [0.1, 0.13, -0.1], hips: [5, 57, -2], chest: [6, 80, -5], rh: [0.32, -0.52, 1.46], tool: [80, 20], two: 0, la: [10, 24, 62, 0] },
      { s: 0.19, P: [0.06, 0.09, -0.06], hips: [2, 52, 1], chest: [-2, 72, 0], rh: [0.12, -0.36, 1.84], tool: [158, 15], two: 0, la: [-30, 62, 36, 0], // lets go
        rToe: 8, rPitch: 38, r: [-0.24, 0.15], rLoad: 0.2, lToe: 14, l: [0.46, 0.13], lLoad: 0.8 },
      ...twirl(0.19, 1.15),
      { s: 0.347, rh: [0.25, 0.42, 1.7], tool: [448, 30], two: 0 }, // over his head
      { s: 0.405, P: [-0.03, 0, -0.13], hips: [6, -12, 0], chest: [10, -18, 0], rh: [0.18, 0.46, 1.36], tool: [524, -4], two: 0, la: [10, 36, 46, 0],
        rToe: 22, r: [-0.16, 0.15], rLoad: 0.5, lToe: 5, l: [0.22, 0.13], lLoad: 0.5 },
    ],
  },
  stickBack: {
    hit: { ...FAR, long: 1.22, side: -0.16, up: 1.02 },
    out: FRONT,
    keys: [
      { s: 0.03, P: [-0.06, -0.03, -0.18], hips: [6, -26, 2], chest: [8, -48, 4], rh: [0.04, 0.44, 1.6], tool: [-140, 24], two: 0, la: [34, 40, 60, 0], // LOAD
        rToe: 20, rPitch: 4, r: [-0.12, 0.15, 0.02], lToe: 6, l: [0.28, 0.14], lLoad: 0.85 },
      { s: 0.05, P: [0.02, -0.02, -0.2], hips: [8, -4, 0], chest: [14, -30, 2], rh: [0.26, 0.46, 1.44], tool: [-114, 14], two: 0, la: [24, 44, 60, 0],
        rToe: 14, rPitch: -4, r: [0.14, 0.14, 0.05], lToe: 6, l: [0.22, 0.14], lLoad: 0.85 },
      { s: 0.068, P: [0.07, 0, -0.21], hips: [10, 18, -1], chest: [19, -4, -1], rh: [0.5, 0.33, 1.27], tool: [-84, 5], two: 0, la: [4, 48, 58, 0], // drive
        rToe: 6, r: [0.38, 0.13, 0.02], lToe: 6, lPitch: 8, l: [0.1, 0.15], lLoad: 0.7 },
      { s: 0.1, P: [0.13, 0.06, -0.2], hips: [11, 40, -4], chest: [22, 38, -10], rh: [0.78, -0.08, 1.1], tool: [-18, -5], two: 0, la: [-30, 54, 52, 0], // CONTACT
        rToe: 0, r: [0.5, 0.13], rLoad: 0.75, lToe: 8, lPitch: 30, l: [-0.1, 0.16], lLoad: 0.25 },
      { s: 0.116, P: [0.14, 0.08, -0.18], hips: [11, 44, -4], chest: [21, 54, -11], rh: [0.7, -0.36, 1.05], tool: [15, -7], two: 0, la: [-42, 66, 36, 0] },
      { s: 0.133, P: [0.13, 0.08, -0.16], hips: [9, 46, -3], chest: [17, 66, -9], rh: [0.53, -0.55, 1.04], tool: [46, -6], two: 0, la: [-50, 76, 26, 0] },
      { s: 0.15, P: [0.12, 0.08, -0.13], hips: [7, 46, -2], chest: [12, 72, -6], rh: [0.35, -0.61, 1.1], tool: [76, -2], two: 0, la: [-52, 82, 20, 0] },
      { s: 0.195, P: [0.07, 0.06, -0.08], hips: [3, 43, 0], chest: [2, 71, -1], rh: [0.1, -0.44, 1.56], tool: [150, 8], two: 0, la: [-50, 88, 16, 0], // THROUGH
        rToe: 0, r: [0.38, 0.14], rLoad: 0.75, lToe: 8, lPitch: 26, l: [-0.1, 0.16], lLoad: 0.25 },
      ...twirl(0.198, 1.1).map(above),
      { s: 0.352, rh: [0.25, 0.42, 1.7], tool: [448, 30], two: 0 }, // over his head
      { s: 0.41, P: [-0.03, 0, -0.13], hips: [6, -12, 0], chest: [10, -18, 0], rh: [0.18, 0.46, 1.36], tool: [524, -4], two: 0, la: [10, 36, 46, 0],
        rToe: 18, r: [0, 0.15], rLoad: 0.5, lToe: 6, l: [0.12, 0.15], lLoad: 0.5 },
    ],
  },
  // As if the ball had to fly over the roof, and then he looks after it.
  stickHeavy: {
    out: { ...OUT, leg: 2.65, hips: 2.65, root: 2.65, chest: 2.65, arms: 2.94, tool: 2.94 },
    charged: { ...GATHER, hips: [-3, -6, 0], chest: [-10, -10, 2], rh: [-0.2, 0, 0.05], tool: [-12, 6] },
    keys: [
      ...part("stickHeavy", 0, 0.06),
      { s: 0.11, P: [-0.11, -0.05, -0.16], hips: [4, -38, 3], chest: [8, -64, 6], rh: [0.02, 0.5, 1.36], tool: [-122, 40], two: 1, // draws back
        rToe: 26, r: [-0.21, 0.16], rLoad: 1, lToe: 5, lPitch: 8, l: [0.2, 0.12, 0.1] },
      { s: 0.18, P: [-0.2, -0.08, -0.12], hips: [-3, -54, 5], chest: [-6, -98, 10], rh: [-0.2, 0.42, 1.68], tool: [-146, 68], two: 1, // LOAD
        rToe: 36, r: [-0.22, 0.16], rLoad: 1, lToe: 2, lPitch: 20, l: [0.32, 0.05, 0.4] },
      { s: 0.222, P: [-0.05, -0.02, -0.24], hips: [7, -32, 4], chest: [10, -88, 8], rh: [-0.14, 0.52, 1.42], tool: [-142, 42], two: 1, // steps
        rToe: 28, rPitch: 8, r: [-0.24, 0.17], rLoad: 1, lToe: 5, lPitch: -6, l: [0.56, 0.13, 0.08] },
      ...part("stickHeavy", 0.25, 0.334),
      { s: 0.36, P: [0.2, 0.14, -0.08], hips: [0, 73, 0], chest: [-6, 83, -2], rh: [0.38, -0.48, 1.56], tool: [80, 40], two: 1,
        rToe: 6, rPitch: 56, r: [-0.4, 0.16, 0.03], lToe: 17, l: [0.48, 0.13], lLoad: 0.9 },
      { s: 0.42, P: [0.13, 0.1, -0.01], hips: [-6, 72, 4], chest: [-18, 80, 6], rh: [0.12, -0.26, 1.94], tool: [138, 34], two: 0, la: [-24, 48, 40, 0], // lets go, leans back
        rToe: 10, rPitch: 62, r: [-0.36, 0.15], rLoad: 0.15, lToe: 17, l: [0.4, 0.13], lLoad: 0.85 },
      { s: 0.5, P: [0.08, 0.07, -0.01], hips: [-7, 58, 4], chest: [-19, 58, 6], rh: [0.04, -0.06, 2.02], tool: [184, 28], two: 0, la: [-44, 92, 12, 0],
        rToe: 12, rPitch: 58, r: [-0.33, 0.15], rLoad: 0.15, lToe: 14, l: [0.36, 0.13], lLoad: 0.85 },
      { s: 0.585, P: [0.03, 0.03, -0.05], hips: [-2, 34, 2], chest: [-8, 28, 4], rh: [0.1, 0.12, 1.96], tool: [260, 14], two: 0, la: [-30, 84, 18, 0],
        rToe: 16, rPitch: 28, r: [-0.24, 0.16], rLoad: 0.3, lToe: 10, l: [0.3, 0.13], lLoad: 0.7 },
      { s: 0.67, P: [0, 0.01, -0.09], hips: [2, 12, 0], chest: [0, 4, 2], rh: [0.24, 0.35, 1.95], tool: [402, 6], two: 0, la: [-10, 62, 32, 0],
        rToe: 20, rPitch: 8, r: [-0.17, 0.16], rLoad: 0.42, lToe: 7, l: [0.24, 0.13], lLoad: 0.58 },
      { s: 0.697, rh: [0.24, 0.42, 1.76], tool: [452, 32], two: 0 }, // over his head
      { s: 0.73, rh: [0.2, 0.45, 1.56], tool: [505, 14], two: 0 },
      { s: 0.76, P: [-0.03, 0, -0.12], hips: [6, -10, 0], chest: [9, -16, 0], rh: [0.18, 0.46, 1.36], tool: [532, -4], two: 0, la: [8, 40, 44, 0],
        rToe: 22, r: [-0.16, 0.15], rLoad: 0.48, lToe: 5, l: [0.22, 0.13], lLoad: 0.52 },
    ],
  },
};
const OWN = [{}, BO, JUNO, VALE];

// One of them, for skater `who`; `body` is his in ANIM.build, `it` the weapon.
export function made(id, def, it, who, body) {
  // A second way to do the same thing.
  const move = MOVES[id.replace("Back", "")],
    keys = arms(def.keys, { ...it, land: move.w }, who, body),
    c = clip({ ...def, keys }, move, body);
  // What stays in the blow to its end goes on from there with the speed it has
  // then. A way back in the last hundredth of a second would be a jerk.
  for (let i = 0; c.fade && i < c.fade.length; i += 2)
    if (c.fade[i + 1] - c.fade[i] < 0.03) c.fade.fill(9, i, i + 2);
  return c;
}
// The clips of all that skater `who` does with something in his hands.
export function armed(who, body) {
  const all = {};
  for (const id in BLOWS)
    all[id] = made(
      id,
      { ...BLOWS[id], ...OWN[who]?.[id] },
      id.startsWith("bat") ? BAT : STICK,
      who,
      body,
    );
  for (const [id, def] of Object.entries(oneHanded(who)))
    all[id] = made(id, def, null, who, body);
  return all;
}
