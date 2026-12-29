// What a blow does to somebody on their skates. It pushes one end of a chain and
// the rest follows: head and chest first, then the pelvis, then a skate that
// goes out and catches the weight, then hands and balance, then the guard. The
// arms have not been hit: they stay where they were, so they fly towards the
// blow.
//
// The keys start when it lands. The picture is held in that moment, and then
// shows about half of the first key: so that one is written twice as big as it
// is meant to look, and the second key is the real extreme.
import { STAND, clip, pose, flipped } from "./clip.js";

export const low = (m) => 1 - m / STAND;
// Where all of them end: the guard, or nearly.
export const BACK_UP = {
  P: [-0.07, 0, -0.16],
  hips: [7, -17, 0],
  chest: [18, -12, 0],
  head: [0, 0, 0],
  look: 1,
  ra: [34, 20, 126, -10],
  la: [36, 24, 124, 6],
  r: [-0.18, 0.15],
  l: [0.2, 0.13],
  rToe: 16,
  lToe: 4,
  rPitch: 0,
  lPitch: 0,
  rLoad: 0.5,
  lLoad: 0.5,
};

// ------------------------------------------------------------- four people
// One set of keys, four bodies. `far`: how far they are thrown about by it;
// `late`: how long they take to come back; `out`: how far their arms fly.
//   Kiri whips and is back at once; Bo gives little, and late, and it takes him
//   long; Juno bends far and comes back gracefully with open arms; Vale is
//   loose, and one arm comes home late.
const CAST = [
  { far: 1, late: 0.9, out: 0, open: 1 },
  { far: 0.74, late: 1.2, out: 4, open: 0.85 },
  { far: 1.12, late: 1.06, out: 8, open: 1.1 },
  { far: 1.08, late: 1.02, out: 6, open: 1.15 },
];
const lean = (v, home, k) => v.map((x, i) => home[i] + (x - home[i]) * k);
function played(key, who) {
  const { far, late, out, open } = CAST[who],
    k = { ...key };
  if (k.s > 0.03) k.s = 0.03 + (k.s - 0.03) * late;
  if (k.P)
    k.P = [
      BACK_UP.P[0] + (k.P[0] - BACK_UP.P[0]) * far,
      k.P[1] * far,
      k.P[2] == null ? k.P[2] : k.P[2] * (far < 1 ? 1.06 : 1),
    ];
  if (k.chest) k.chest = lean(k.chest, [14, -8, 0], far);
  if (k.hips) k.hips = lean(k.hips, [6, -10, 0], far);
  if (k.head) k.head = k.head.map((x) => x * far);
  for (const a of ["ra", "la"])
    if (k[a]) {
      const [fore, side, bend, ...turn] = k[a];
      k[a] = [
        25 + (fore - 25) * open,
        side + out * (a === "la" && who === 3 ? 2 : 1),
        bend,
        ...turn,
      ];
    }
  return k;
}
// The four versions of a clip.
export const cast = (def) =>
  CAST.map((_, who) =>
    clip({
      ...def,
      dur: def.dur && def.dur * Math.max(1, CAST[who].late),
      keys: def.keys.map((k) => played(k, who)),
      lead:
        who === 3
          ? { larm: -0.03, lfore: -0.045, ...def.lead }
          : who === 1
            ? { hips: -0.01, arm: -0.015, fore: -0.02, ...def.lead }
            : def.lead,
    }),
  );
export const both = (def) => {
  const list = cast(def);
  return [list, list.map((c) => flipped(c))];
};

// ------------------------------------------------------------- to the head
// A straight one, from its right: the head pops back and to the left, the
// shoulders rock after it, the left arm is thrown wide; the right skate goes
// back to catch all that, and it is over soon.
export const POP = both({
  dur: 0.36,
  keys: [
    {
      s: 0,
      P: [-0.12, 0.02, -0.08],
      hips: [-6, 4, 0],
      chest: [-24, 26, -14],
      head: [-50, 50, -26],
      look: 0,
      ra: [10, 22, 54, 0],
      la: [14, 56, 30, 0],
      r: [-0.18, 0.15],
      l: [0.18, 0.13],
      rLoad: 0.55,
      lLoad: 0.45,
    },
    {
      s: 0.035,
      P: [-0.21, 0.02, -0.11],
      hips: [-9, 2, 0],
      chest: [-23, 24, -13],
      head: [-40, 42, -22],
      look: 0,
      ra: [20, 20, 58, 0],
      la: [16, 66, 22, 0],
      rPitch: 10,
    },
    {
      s: 0.09,
      P: [-0.26, 0.02, -0.17],
      hips: [0, -8, 0],
      chest: [2, 6, -7],
      head: [-4, 26, -10],
      look: 0.2,
      ra: [34, 20, 72, 0],
      la: [36, 58, 24, 0],
      r: [-0.38, 0.18, 0.07],
      l: [0.12, 0.13],
      rPitch: 14,
      rLoad: 0,
      lLoad: 1,
    },
    {
      s: 0.15,
      P: [-0.22, 0, -0.24],
      hips: [11, -20, 0],
      chest: [34, -10, 2],
      head: [14, 4, 0],
      look: 0.6,
      ra: [42, 20, 98, 0],
      la: [52, 28, 74, 0],
      r: [-0.46, 0.18],
      rPitch: 0,
      rToe: 28,
      rLoad: 0.7,
      lLoad: 0.3,
    },
    {
      s: 0.24,
      P: [-0.13, 0, -0.21],
      hips: [9, -19, 0],
      chest: [27, -14, 0],
      head: [4, 0, 0],
      look: 1,
      r: [-0.32, 0.17],
    },
    { s: 0.34, ...BACK_UP },
  ],
});
// A cross, a hook or a swing on its left cheek: the face goes round to the
// right, the shoulders after it, the hips after them, the right skate behind it
// all; the left arm is thrown across, the right one flies back, and the head
// comes home last.
export const TURNED = both({
  dur: 0.44,
  keys: [
    {
      s: 0,
      P: [-0.1, -0.04, -0.09],
      hips: [0, -10, 0],
      chest: [-14, -46, 14],
      head: [-24, -68, 30],
      look: 0,
      ra: [-40, 46, 50, 0],
      la: [44, 40, 34, 0],
      r: [-0.18, 0.15],
      l: [0.18, 0.14],
      rLoad: 0.55,
      lLoad: 0.45,
    },
    {
      s: 0.035,
      P: [-0.17, -0.08, -0.13],
      hips: [0, -26, 2],
      chest: [-10, -54, 16],
      head: [-16, -58, 26],
      look: 0,
      ra: [-36, 54, 40, 0],
      la: [62, 26, 28, 0],
      rPitch: 10,
    },
    {
      s: 0.09,
      P: [-0.22, -0.13, -0.19],
      hips: [6, -44, 3],
      chest: [10, -68, 12],
      head: [2, -50, 16],
      look: 0,
      ra: [-30, 52, 46, 0],
      la: [68, 0, 32, -14],
      r: [-0.34, 0.26, 0.08],
      l: [0.14, 0.12],
      rPitch: 16,
      rLoad: 0,
      lLoad: 1,
    },
    {
      s: 0.15,
      P: [-0.22, -0.14, -0.26],
      hips: [14, -46, 0],
      chest: [36, -60, 4],
      head: [18, -26, 4],
      look: 0.3,
      ra: [0, 42, 70, 0],
      la: [52, 0, 60, -10],
      r: [-0.46, 0.28],
      l: [0.14, 0.11],
      rPitch: 0,
      rToe: 34,
      rLoad: 0.7,
      lLoad: 0.3,
    },
    {
      s: 0.25,
      P: [-0.15, -0.07, -0.23],
      hips: [11, -29, 0],
      chest: [33, -27, -3],
      head: [6, -4, 0],
      look: 0.8,
      ra: [34, 28, 106, 0],
      la: [44, 16, 100, 0],
      r: [-0.32, 0.22],
      rLoad: 0.58,
      lLoad: 0.42,
    },
    { s: 0.4, ...BACK_UP },
  ],
});

// ------------------------------------------------------------- to the trunk
// Kicked or shoved away for good, and still on its skates: folded round it,
// arms and head behind; then a long skid, down on one hand, eyes on the enemy;
// and up out of that.
export const SHOVED = both({
  dur: 0.6,
  keys: [
    {
      s: 0,
      P: [-0.12, 0, -0.14],
      hips: [22, -10, 0],
      chest: [56, -20, 6],
      head: [30, 0, 0],
      look: 0,
      ra: [96, 14, 6, 0],
      la: [84, 22, 16, 0],
      r: [0, 0.16],
      l: [0.3, 0.14],
      rLoad: 0.6,
      lLoad: 0.4,
      lPitch: -12,
    },
    {
      s: 0.05,
      P: [-0.3, 0, -0.24],
      hips: [28, -12, 0],
      chest: [66, -18, 6],
      head: [6, 4, 0],
      look: 0.1,
      ra: [104, 14, 6, 0],
      la: [94, 20, 12, 0],
      r: [-0.1, 0.17],
      l: [0.34, 0.15],
      rLoad: 0.7,
      lLoad: 0.3,
      lPitch: -10,
    },
    {
      s: 0.13,
      P: [-0.3, -0.03, -0.42],
      hips: [24, -20, 4],
      chest: [62, -26, 14],
      head: [-10, 6, -4],
      look: 0.7,
      rh: [0.2, 0.42, 0.14],
      ra: [70, 34, 14, 0],
      la: [-24, 66, 30, 0],
      r: [-0.36, 0.22],
      l: [0.36, 0.17],
      lPitch: 0,
      rToe: 34,
      lToe: 10,
      rLoad: 0.66,
      lLoad: 0.34,
    },
    {
      s: 0.26,
      P: [-0.24, -0.02, -0.46],
      hips: [22, -22, 4],
      chest: [64, -24, 15],
      head: [-14, 4, -4],
      look: 1,
      rh: [0.24, 0.44, 0.09],
      rhw: 1,
      ra: [66, 34, 12, 0],
      la: [-34, 58, 44, 0],
      r: [-0.36, 0.22],
      l: [0.34, 0.17],
    },
    {
      s: 0.4,
      P: [-0.14, 0, -0.32],
      hips: [16, -20, 0],
      chest: [44, -16, 2],
      head: [-4, 0, 0],
      rhw: 0,
      ra: [34, 26, 90, 0],
      la: [14, 34, 100, 0],
      r: [-0.28, 0.18],
      l: [0.26, 0.15],
      rLoad: 0.52,
      lLoad: 0.48,
    },
    { s: 0.56, ...BACK_UP },
  ],
});

// ------------------------------------------------------------- from behind
// The head stays where it was, the belly goes first and the arms are left
// behind; the left skate shoots out to catch it, the trunk swings down over that
// knee, one arm down in front, one up behind, and comes up again.
export const PUSHED = both({
  dur: 0.56,
  keys: [
    {
      s: 0,
      P: [0.12, 0, -0.08],
      hips: [-20, 6, 0],
      chest: [-32, 26, -6],
      head: [-52, -14, 10],
      look: 0,
      ra: [-54, 34, 40, 0],
      la: [-24, 62, 60, 0],
      r: [-0.12, 0.14],
      l: [0.12, 0.13],
      rLoad: 0.5,
      lLoad: 0.5,
    },
    {
      s: 0.04,
      P: [0.22, 0, -0.1],
      hips: [-16, 8, 0],
      chest: [-28, 20, -5],
      head: [-42, -10, 8],
      look: 0,
      ra: [-58, 40, 34, 0],
      la: [-44, 58, 44, 0],
      rPitch: 16,
    },
    {
      s: 0.1,
      P: [0.26, 0.02, -0.17],
      hips: [2, 0, 0],
      chest: [10, 2, 2],
      head: [-10, 0, 0],
      look: 0.1,
      ra: [-8, 54, 30, 0],
      la: [-58, 54, 22, 0],
      r: [-0.26, 0.13],
      l: [0.44, 0.15, 0.08],
      rPitch: 32,
      lPitch: -10,
      rLoad: 1,
      lLoad: 0,
    },
    {
      s: 0.17,
      P: [0.26, 0.02, -0.3],
      hips: [20, -8, 0],
      chest: [54, -22, 6],
      head: [16, 0, 0],
      look: 0.4,
      ra: [66, 26, 10, 0],
      la: [-52, 64, 20, 0],
      r: [-0.34, 0.13],
      l: [0.5, 0.16],
      rPitch: 40,
      lPitch: 0,
      rLoad: 0.2,
      lLoad: 0.8,
    },
    {
      s: 0.28,
      P: [0.17, 0, -0.29],
      hips: [18, -14, 0],
      chest: [48, -20, 3],
      head: [2, 0, 0],
      look: 0.9,
      ra: [58, 22, 44, 0],
      la: [-18, 50, 56, 0],
      r: [-0.22, 0.14],
      l: [0.38, 0.15],
      rPitch: 14,
      rLoad: 0.35,
      lLoad: 0.65,
    },
    { s: 0.5, ...BACK_UP },
  ],
});

// ------------------------------------------------------------- from the side
// Struck on its left. The trunk goes over to the right, the head after the
// blow, the left arm stays behind and then whips across; the right skate jumps
// out to the side, the left one is dragged after it.
export const [ASIDE_R, ASIDE_L] = both({
  dur: 0.56,
  keys: [
    {
      s: 0,
      P: [-0.02, -0.04, -0.1],
      hips: [4, -6, 4],
      chest: [8, -14, 34],
      head: [6, -34, 34],
      look: 0,
      ra: [20, 14, 70, 0],
      la: [20, 74, 40, 0],
      r: [-0.08, 0.17],
      l: [0.1, 0.14],
      rLoad: 0.55,
      lLoad: 0.45,
    },
    {
      s: 0.04,
      P: [-0.03, -0.1, -0.12],
      hips: [4, -8, 10],
      chest: [10, -20, 32],
      head: [4, -28, 30],
      look: 0,
      ra: [2, 34, 72, 0],
      la: [34, 72, 28, 0],
    },
    {
      s: 0.1,
      P: [-0.04, -0.24, -0.17],
      hips: [6, -12, 8],
      chest: [16, -28, 20],
      head: [6, -12, 6],
      look: 0.3,
      ra: [-16, 66, 60, 0],
      la: [54, 20, 24, 0],
      r: [0.02, 0.46, 0.06],
      l: [0.06, 0.12],
      lEdge: 6,
      rLoad: 0,
      lLoad: 1,
    },
    {
      s: 0.17,
      P: [-0.06, -0.32, -0.27],
      hips: [12, -14, -2],
      chest: [36, -26, -4],
      head: [8, 0, -6],
      look: 0.7,
      ra: [6, 62, 40, 0],
      la: [52, -14, 40, 0],
      r: [0.02, 0.58],
      l: [0.02, 0.02],
      rToe: 12,
      rLoad: 0.82,
      lLoad: 0.18,
    },
    {
      s: 0.29,
      P: [-0.06, -0.24, -0.23],
      hips: [10, -14, 0],
      chest: [30, -18, -6],
      head: [0, 0, 0],
      look: 1,
      ra: [30, 40, 90, 0],
      la: [42, 14, 90, 0],
      r: [-0.06, 0.44],
      l: [0.14, -0.06],
      rLoad: 0.66,
      lLoad: 0.34,
    },
    { s: 0.5, ...BACK_UP },
  ],
});

// ------------------------------------------------------------- its own blow
// Beaten aside. The arm that struck is thrown up and out and takes the
// shoulder, and then the whole body, with it; the other one flies out against
// it, and for a moment everything is open. Two steps back on wheels that will
// not hold, bent double, and up. Written for the right arm.
export const REPELLED = both({
  dur: 0.95,
  keys: [
    {
      s: 0,
      P: [-0.06, -0.03, -0.04],
      hips: [-6, -16, 0],
      chest: [-26, -36, 12],
      head: [-26, -14, 14],
      look: 0.1,
      ra: [140, 58, 24, 0],
      la: [18, 74, 40, 0],
      r: [-0.2, 0.17],
      l: [0.2, 0.16],
      rLoad: 0.6,
      lLoad: 0.4,
    },
    {
      s: 0.05,
      P: [-0.14, -0.06, -0.05],
      hips: [-12, -26, 2],
      chest: [-32, -46, 14],
      head: [-20, 0, 8],
      look: 0.2,
      ra: [114, 80, 14, 0],
      la: [14, 84, 24, 0],
      l: [0.22, 0.17],
      lPitch: -12,
    },
    {
      s: 0.13,
      P: [-0.28, -0.08, -0.12],
      hips: [-8, -32, 0],
      chest: [-24, -46, 4],
      head: [-10, 14, 0],
      look: 0.4,
      ra: [42, 84, 20, 0],
      la: [42, 62, 30, 0],
      r: [-0.5, 0.26, 0.07],
      l: [0.08, 0.15],
      lPitch: 0,
      rPitch: 14,
      rLoad: 0,
      lLoad: 1,
    },
    {
      s: 0.21,
      P: [-0.38, -0.06, -0.21],
      hips: [4, -28, -2],
      chest: [4, -32, -8],
      head: [8, 14, -4],
      look: 0.4,
      ra: [-14, 56, 26, 0],
      la: [74, 34, 40, 0],
      r: [-0.62, 0.23],
      l: [0.04, 0.15],
      rPitch: 0,
      rToe: 30,
      rLoad: 0.85,
      lLoad: 0.15,
    },
    {
      s: 0.32,
      P: [-0.36, 0.04, -0.18],
      hips: [8, -4, 5],
      chest: [16, 4, 12],
      head: [12, 0, -8],
      look: 0.4,
      ra: [-24, 34, 30, 0],
      la: [22, 70, 30, 0],
      r: [-0.5, 0.18],
      l: [-0.26, 0.36, 0.11],
      lPitch: 16,
      rLoad: 1,
      lLoad: 0,
    },
    {
      s: 0.44,
      P: [-0.32, 0.07, -0.31],
      hips: [24, 6, 0],
      chest: [58, 16, 4],
      head: [24, 0, 0],
      look: 0.2,
      ra: [44, 22, 14, 0],
      la: [22, 34, 26, 0],
      r: [-0.36, 0.2],
      l: [-0.3, 0.3],
      lPitch: 0,
      rLoad: 0.4,
      lLoad: 0.6,
    },
    {
      s: 0.6,
      P: [-0.2, 0, -0.28],
      hips: [18, -6, 0],
      chest: [48, -4, -3],
      head: [12, 0, 0],
      look: 0.6,
      ra: [52, 22, 36, 0],
      la: [44, 28, 44, 0],
      r: [-0.28, 0.18],
      l: [0.02, 0.2],
    },
    { s: 0.86, ...BACK_UP },
  ],
});
// Out on its feet, when somebody breaks its guard or it has taken too much. The
// weight goes over to one side, the skate there rolls out and catches it, the
// knees nearly give; the trunk comes after, too late and too far, and takes it
// over to the other side; then it rights itself so hard that it all but falls on
// its back. It is over when the game says so.
const LOST = [
  {
    s: 0.12,
    P: [-0.2, 0.02, -0.2],
    hips: [8, 0, 4],
    chest: [20, 4, 8],
    head: [2, 6, 10],
    look: 0,
    r: [-0.16, 0.17],
    l: [0.12, 0.18],
    rLoad: 0.5,
    lLoad: 0.5,
  },
  {
    s: 0.3,
    P: [-0.18, 0.13, -0.24],
    hips: [2, 6, 7],
    chest: [28, 6, 15],
    head: [8, -10, 24],
    r: [-0.12, 0.19, 0.03],
    l: [0.02, 0.28],
    lToe: 14,
    rLoad: 0,
    lLoad: 1,
  },
  {
    s: 0.45,
    P: [-0.08, 0.19, -0.37],
    hips: [18, 14, -5],
    chest: [56, 10, -15],
    head: [26, 14, -22],
    r: [-0.26, 0.12, 0.06],
    l: [0.1, 0.29],
    rPitch: 16,
    rLoad: 0,
    lLoad: 1,
  },
  {
    s: 0.61,
    P: [-0.03, 0, -0.25],
    hips: [15, 0, -7],
    chest: [45, -6, -14],
    head: [16, -2, -26],
    r: [0.1, 0.3, 0.05],
    l: [-0.02, 0.22],
    rPitch: 0,
    rToe: 20,
    rLoad: 0,
    lLoad: 1,
  },
  {
    s: 0.76,
    P: [-0.02, -0.18, -0.35],
    hips: [18, -16, 6],
    chest: [53, -18, 15],
    head: [24, -16, 24],
    r: [0.16, 0.3],
    l: [-0.22, 0.12, 0.05],
    lPitch: 16,
    rLoad: 1,
    lLoad: 0,
  },
  {
    s: 0.93,
    P: [-0.15, -0.05, -0.17],
    hips: [-5, -6, 2],
    chest: [2, -4, 5],
    head: [-24, 2, 8],
    r: [0.16, 0.22],
    l: [-0.32, 0.2],
    lPitch: 0,
    lToe: 26,
    rLoad: 0.45,
    lLoad: 0.55,
  },
  {
    s: 1.1,
    P: [-0.08, 0.03, -0.27],
    hips: [13, -4, 0],
    chest: [40, 2, -4],
    head: [22, 12, -8],
    look: 0.2,
    r: [-0.02, 0.19],
    l: [-0.1, 0.2],
    lToe: 12,
    rLoad: 0.5,
    lLoad: 0.5,
  },
  {
    s: 1.25,
    P: [-0.08, 0, -0.2],
    hips: [9, -12, 0],
    chest: [27, -8, 0],
    head: [4, -8, 2],
    look: 0.8,
    r: [-0.12, 0.16],
    l: [0.1, 0.16],
  },
  { s: 1.42, ...BACK_UP },
];
// What the arms do about it. Kiri has a hand at her head and shakes it, Bo's
// just hang there, Juno holds her side and keeps the other hand out, Vale's go
// wherever he does.
const HANGS = [
  [
    [40, 40, 60, 0],
    [66, 30, 112, -6],
    [84, 24, 138, -12],
    [80, 26, 138, -12],
    [84, 22, 140, -12],
    [66, 34, 128, -8],
    [78, 24, 136, -12],
    [50, 22, 128, -10],
  ],
  [
    [20, 46, 40, 0],
    [16, 66, 30, 0],
    [48, 50, 24, 0],
    [26, 70, 28, 0],
    [54, 36, 30, 0],
    [-6, 56, 40, 0],
    [36, 28, 74, 0],
    [40, 24, 116, 0],
  ],
  [
    [16, 22, 30, 0],
    [26, 26, 16, 0],
    [60, 12, 8, 0],
    [54, 2, 14, 0],
    [56, 16, 10, 0],
    [2, 22, 20, 0],
    [44, 12, 22, 0],
    [40, 18, 96, 0],
  ],
  [
    [16, 24, 30, 0],
    [22, 12, 18, 0],
    [62, 16, 6, 0],
    [48, 22, 12, 0],
    [58, 8, 10, 0],
    [0, 24, 18, 0],
    [46, 14, 20, 0],
    [42, 20, 92, 0],
  ],
  [
    [20, 40, 40, 0],
    [14, 58, 24, 0],
    [44, 48, 18, 0],
    [30, 64, 20, 0],
    [50, 44, 18, 0],
    [-4, 54, 28, 0],
    [38, 30, 60, 0],
    [40, 22, 112, -4],
  ],
  [
    [30, 26, 70, -30],
    [32, 14, 96, -58],
    [50, 12, 96, -62],
    [44, 12, 98, -62],
    [50, 12, 96, -62],
    [18, 16, 94, -58],
    [40, 14, 98, -56],
    [38, 22, 118, -10],
  ],
  [
    [10, 46, 30, 0],
    [-24, 58, 24, 0],
    [70, 34, 6, 0],
    [58, -4, 16, 0],
    [40, 60, 8, 0],
    [-46, 50, 16, 0],
    [66, 20, 14, 0],
    [50, 18, 86, 0],
  ],
  [
    [10, 50, 30, 0],
    [36, 14, 26, 0],
    [84, 52, 8, 0],
    [30, 66, 12, 0],
    [76, 10, 10, 0],
    [-38, 62, 14, 0],
    [60, 26, 18, 0],
    [34, 30, 70, 0],
  ],
];
// How long they take over it: the stun lasts as long for all of them.
const TAKES = [1, 1.06, 1.02, 1.02];
const lost = (who) =>
  clip({
    dur: 1.5,
    keys: LOST.map((k, i) => ({
      ...played({ ...k, s: (k.s * TAKES[who]) / CAST[who].late }, who),
      ...(i < 8 && { ra: HANGS[2 * who][i], la: HANGS[2 * who + 1][i] }),
    })),
    lead: { hips: 0.02, leg: 0.02, head: -0.05, arm: -0.03, fore: -0.06 },
  });
export const DAZED = [0, 1, 2, 3].map((who) => {
  const c = lost(who);
  return [c, flipped(c)];
});
// Worn down by one blow after another: lower, rounder, arms further down.
export const WORN = pose({
  high: -0.07,
  hips: [4, 0, 0],
  chest: [12, 0, 0],
  head: [6, 0, 0],
  ra: [-8, 2, -26],
  la: [-8, 2, -26],
});
// It was going the other way: the skates go on, the trunk does not.
export const STOPPED = pose({
  fwd: -0.24,
  high: -0.06,
  hips: [-12, 0, 0],
  chest: [-14, 0, 0],
  ra: [26, 10, -14],
  la: [22, 12, -14],
  rFwd: 0.2,
  lFwd: 0.3,
});
// Enough of it: everything flies open.
export const BURST = cast({
  dur: 0.4,
  keys: [
    {
      s: 0,
      P: [-0.02, 0, -0.2],
      hips: [6, 0, 0],
      chest: [-30, 0, 0],
      head: [-20, 0, 0],
      look: 0.3,
      ra: [10, 86, 20, 0],
      la: [10, 86, 20, 0],
      r: [-0.12, 0.26],
      l: [0.12, 0.26],
    },
    {
      s: 0.08,
      P: [-0.1, 0, -0.26],
      chest: [-26, 0, 0],
      ra: [-16, 72, 26, 0],
      la: [-16, 72, 26, 0],
    },
    { s: 0.36, ...BACK_UP },
  ],
});
