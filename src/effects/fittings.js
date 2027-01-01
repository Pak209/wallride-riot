// What is fixed to the houses of Kagari and stands at its kerbs: billboards on
// scaffolds, stacks of signs, ducts, railings, awnings, lettering that stands
// out of a wall, road signs, barriers and lorries. Looks only. Nothing here is
// solid, so it belongs above 3.2 m on a wall, over an edge, or has to be thin.
//
// town.js makes one `Fittings` and hands it to the wards and the districts as
// `parts.fit`. A wall is given as FACE in town-parts.js has it: `u` metres along
// it, `y` up. Pictures are named in adverts.js: WIDES (2 to 1), SQUARES, TALLS
// (3 to 8) and SMALLS (3 to 1).
//
//   billboard(art, x, y, z, yaw, w)   on a scaffold with its feet at y; the
//                                     picture starts 2.7 m over them
//   poster(art, f, u, y, w)           framed on a wall, lamps over it
//   stack(f, u, y, n, seed)           n small signs over each other, across the wall
//   letters(text, f, u, y, size, color, out)   lit letters, `size` metres high
//   duct(f, u, y0, y1)                an air duct up a wall and over the edge
//   pipes(f, u, y0, y1)               three pipes up a wall
//   railing(x0, z0, x1, z1, y)        bars along the edge of a roof
//   edge(b, gaps)                     the same all round a roof, but not where
//                                     something lands or is in the way
//   awning(form, f, u, y, w, a, b)    0 canvas, 1 flat steel, 2 barrel
//   roof(b, i, style)                 clutter for one roof, by its number
//   adorn(b, i, style, open, low)     all of this for one house, by its number;
//                                     town.js calls it for the old wards
//   free(x, z, r, y)                  is nothing there: solid, rail, door, prop?
//
// And by name for `street.put`: cistern, shed, dish, solar, fan, guard, mirror,
// roadsign (form 0 to 5), rack, works, beacon, pots, manhole, gooseneck, noren,
// truck, minibus and snackvan (these three fill the box of a parked van).
import * as T from "three";
import { boxes, rails, collide, groundAt } from "../core/world.js";
import { PLACES, CAPSULES } from "../maps/town.js";
import { Quads } from "./paint.js";
import { sheer } from "./veil.js";
import { FACE, spot } from "./town-parts.js";
import { box, rod, slab, pipe, turned, wheel, round, learn } from "./street.js";
import {
  adverts,
  artUv,
  shapeOf,
  WIDES,
  SQUARES,
  TALLS,
  SMALLS,
} from "./adverts.js";
export { WIDES, SQUARES, TALLS, SMALLS };
const { sin, cos, PI, max, min, abs, hypot, atan2, ceil, floor } = Math;
const INK = 0x17161f,
  STEEL = 0x8f98ac,
  IRON = 0x2c3342,
  GALV = 0xa9b2c0,
  CREAM = 0xffefcc;
// The same number between 0 and 1 for the same house, whatever else is drawn.
export const chance = (i, n = 0) => {
  const v = sin(i * 127.1 + n * 311.7 + 7.3) * 43758.5453;
  return v - floor(v);
};
const flat = (w, h, d) => box(w, h, d, 0);
// A bar from a to b.
const bar = (m, a, b, t, color, lit = 0) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    len = hypot(...d),
    q = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      new T.Vector3(...d).divideScalar(len),
    ),
    e = new T.Euler().setFromQuaternion(q);
  m.add(
    flat(t, len, t),
    color,
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    [e.x, e.y, e.z],
    lit,
  );
};
// A lamp on an arm that looks back at what is under it.
const spotlight = (m, x, y, z, out, color = IRON) => {
  bar(m, [x, y, z], [x, y + 0.32, z + out], 0.05, color);
  m.add(flat(0.34, 0.1, 0.24), color, [x, y + 0.3, z + out], [0.5, 0, 0]);
  m.add(
    flat(0.28, 0.04, 0.18),
    0xfff4d0,
    [x, y + 0.235, z + out - 0.035],
    [0.5, 0, 0],
    1,
  );
};

// ------------------------------------------------------------------ letters
// Strokes on a field of 10 by 10.
const STROKES = {
  A: "0,0 5,10 10,0|2,3.4 8,3.4",
  B: "0,0 0,10 8,10 10,8.2 8,5.3 0,5.3|8,5.3 10,3 8,0 0,0",
  C: "10,8 8,10 2,10 0,8 0,2 2,0 8,0 10,2",
  D: "0,0 0,10 7,10 10,7 10,3 7,0 0,0",
  E: "10,10 0,10 0,0 10,0|0,5 8,5",
  F: "10,10 0,10 0,0|0,5 8,5",
  G: "10,8 8,10 2,10 0,8 0,2 2,0 8,0 10,2 10,5 6,5",
  H: "0,0 0,10|10,0 10,10|0,5 10,5",
  I: "0,0 0,10",
  J: "10,10 10,2 8,0 2,0 0,2",
  K: "0,0 0,10|10,10 0,4.5|3.5,6 10,0",
  L: "0,10 0,0 10,0",
  M: "0,0 0,10 5,4 10,10 10,0",
  N: "0,0 0,10 10,0 10,10",
  O: "2,0 0,2 0,8 2,10 8,10 10,8 10,2 8,0 2,0",
  P: "0,0 0,10 8,10 10,8 10,6.5 8,4.5 0,4.5",
  Q: "2,0 0,2 0,8 2,10 8,10 10,8 10,2 8,0 2,0|6,3 10,-1",
  R: "0,0 0,10 8,10 10,8 10,6.5 8,4.5 0,4.5|5,4.5 10,0",
  S: "10,8 8,10 2,10 0,8 0,6.8 2,5.3 8,4.7 10,3.2 10,2 8,0 2,0 0,2",
  T: "0,10 10,10|5,10 5,0",
  U: "0,10 0,2 2,0 8,0 10,2 10,10",
  V: "0,10 5,0 10,10",
  W: "0,10 2.5,0 5,7 7.5,0 10,10",
  X: "0,0 10,10|0,10 10,0",
  Y: "0,10 5,5 10,10|5,5 5,0",
  Z: "0,10 10,10 0,0 10,0",
  1: "0,8 4,10 4,0",
  2: "0,8 2,10 8,10 10,8 10,6.5 0,0 10,0",
  3: "0,10 10,10 5,6 8,6 10,4 10,2 8,0 2,0 0,2",
  4: "8,0 8,10 0,3 10,3",
  5: "10,10 1,10 0,5.5 8,6 10,4 10,2 8,0 2,0 0,2",
  6: "9,10 3,10 0,6 0,2 2,0 8,0 10,2 10,4 8,6 0,5.5",
  7: "0,10 10,10 4,0",
  8: "2,5.3 0,7.5 2,10 8,10 10,7.5 8,5.3 2,5.3 0,3 2,0 8,0 10,3 8,5.3",
  9: "1,0 7,0 10,4 10,8 8,10 2,10 0,8 0,6 2,4 10,4.5",
};
STROKES[0] = STROKES.O;
const wideOf = (c) =>
  c === " "
    ? 0.4
    : c === "I"
      ? 0.2
      : c === "1"
        ? 0.38
        : "MW".includes(c)
          ? 0.8
          : 0.62;
const LETTER = 0.27; // from one letter to the next, and as thick as a stroke

// ------------------------------------------------------------------ things
learn({
  // One letter, 1 m high, its back at z = 0: a dark case with light in front.
  glyph(m, c, face, side) {
    const w = wideOf(c) / 10;
    for (const line of STROKES[c].split("|")) {
      const p = line.split(" ").map((q) => q.split(",").map(Number));
      for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]].map(([x, y]) => [
            (x - 5) * w,
            0.115 + y * 0.077,
          ]),
          len = hypot(b[0] - a[0], b[1] - a[1]),
          turn = [0, 0, atan2(b[1] - a[1], b[0] - a[0])],
          at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        m.add(flat(len + 0.24, 0.27, 0.2), side, [...at, 0.14], turn);
        m.add(flat(len + 0.17, 0.2, 0.05), face, [...at, 0.245], turn, 0.92);
      }
    }
  },
  // A picture's frame w by h on a scaffold, its legs 2.7 m high.
  hoarding(m, w, h, color = 0x3c4658) {
    const y0 = 2.7,
      y1 = y0 + h,
      back = -1.15,
      n = max(2, Math.round(w / 2));
    m.add(flat(w, h, 0.12), INK, [0, y0 + h / 2, 0]);
    // From behind: sheets of steel on ribs, not a black hole.
    m.add(flat(w, h, 0.03), 0x77839a, [0, y0 + h / 2, -0.075]);
    for (let y = y0 + 0.35; y < y1; y += 0.7)
      m.add(flat(w, 0.1, 0.05), 0x98a4ba, [0, y, -0.11]);
    for (const s of [-1, 1]) {
      m.add(flat(0.16, h + 0.32, 0.3), GALV, [
        s * (w / 2 + 0.08),
        y0 + h / 2,
        0.02,
      ]);
      m.add(flat(w, 0.16, 0.3), GALV, [
        0,
        y0 + h / 2 + s * (h / 2 + 0.08),
        0.02,
      ]);
    }
    for (let i = 0; i <= n; i++) {
      const x = -w / 2 + 0.1 + (i * (w - 0.2)) / n,
        next = x + (w - 0.2) / n;
      bar(m, [x, 0, -0.1], [x, y1 - 0.1, -0.1], 0.12, color);
      bar(m, [x, 0, back], [x, y1 - 0.5, back], 0.1, color);
      bar(m, [x, 0.1, back], [x, y0, -0.1], 0.07, color);
      for (let k = 0; k < 2; k++) {
        const y = y0 + (k * h) / 2;
        bar(m, [x, y, back], [x, y, -0.1], 0.07, color);
        bar(m, [x, y, back], [x, y + h / 2 - 0.2, -0.1], 0.06, color);
      }
      if (i < n) {
        bar(m, [x, 0.1, back], [next, y0, back], 0.06, color);
        bar(m, [x, y0 + h / 2, back], [next, y0, back], 0.06, color);
        spotlight(m, (x + next) / 2, y1 + 0.16, 0.05, 0.85);
      }
    }
    for (const y of [y0, y0 + h / 2, y1 - 0.5])
      bar(m, [-w / 2, y, back], [w / 2, y, back], 0.08, color);
    // Where the man who changes the picture stands.
    m.add(flat(w + 0.3, 0.06, 0.7), GALV, [0, y0 - 0.28, 0.4]);
    for (const y of [y0 + 0.02, y0 + 0.28])
      bar(m, [-w / 2 - 0.15, y, 0.75], [w / 2 + 0.15, y, 0.75], 0.04, color);
    for (let i = 0; i <= n; i++) {
      const x = -w / 2 - 0.13 + (i * (w + 0.26)) / n;
      bar(m, [x, y0 - 0.28, 0.75], [x, y0 + 0.3, 0.75], 0.05, color);
      bar(m, [x, y0 - 0.9, -0.1], [x, y0 - 0.3, 0.7], 0.06, color);
    }
  },
  // The frame of a picture on a wall, which is z = 0. Lamps lean over it.
  poster(m, w, h, color = GALV) {
    m.add(flat(w, h, 0.16), INK, [0, h / 2, 0.1]);
    for (const s of [-1, 1]) {
      m.add(flat(0.12, h + 0.24, 0.3), color, [
        s * (w / 2 + 0.06),
        h / 2,
        0.15,
      ]);
      m.add(flat(w, 0.12, 0.3), color, [0, h / 2 + s * (h / 2 + 0.06), 0.15]);
    }
    const n = max(2, Math.round(w / 1.5));
    for (let i = 0; i < n; i++)
      spotlight(m, ((i + 0.5) / n - 0.5) * w, h + 0.1, 0.2, 0.62);
  },
  // Boxes for small signs at a right angle to the wall, which is z = 0.
  signrack(m, n) {
    const tall = n * 0.62;
    m.add(rod(0.06, tall + 0.5, 6), STEEL, [0, tall / 2, 0.16]);
    m.add(rod(0.05, tall + 0.2, 6), STEEL, [0, tall / 2, 1.86]);
    for (let i = 0; i < n; i++) {
      m.add(flat(0.24, 0.56, 1.62), INK, [0, i * 0.62 + 0.31, 1.01]);
      m.add(flat(0.3, 0.05, 1.7), GALV, [0, i * 0.62 + 0.61, 1.01]);
    }
    for (const y of [0.1, tall - 0.1]) {
      bar(m, [0, y, 0], [0, y, 0.3], 0.08, STEEL);
      bar(m, [0, y + 0.5, 0], [0, y, 0.9], 0.04, STEEL);
    }
  },
  // An air duct, 1.5 m of it; its ends turn into the wall and over the roof.
  duct(m) {
    m.add(flat(0.62, 1.5, 0.46), GALV, [0, 0.75, 0.36]);
    m.add(flat(0.72, 0.09, 0.56), 0xc4ccd8, [0, 0.05, 0.36]);
    m.add(flat(0.72, 0.09, 0.56), 0xc4ccd8, [0, 1.45, 0.36]);
    bar(m, [-0.28, 0.14, 0.6], [0.28, 1.36, 0.6], 0.03, 0x8a94a6);
    bar(m, [0.28, 0.14, 0.6], [-0.28, 1.36, 0.6], 0.03, 0x8a94a6);
    m.add(flat(0.84, 0.07, 0.14), IRON, [0, 0.75, 0.07]);
  },
  ductfoot(m) {
    m.add(
      slab(
        [
          [0, 0],
          [0.34, 0],
          [0.6, 0.3],
          [0.6, 0.6],
          [0.14, 0.6],
          [0, 0.5],
        ],
        0.62,
        0,
      ),
      GALV,
      [0, 0, 0],
      [0, -PI / 2, 0],
    );
  },
  // Over the edge of the roof to a hood with slats.
  ducthead(m) {
    m.add(flat(0.62, 0.95, 0.46), GALV, [0, 0.47, 0.36]);
    m.add(flat(0.62, 0.5, 1.5), GALV, [0, 1.14, -0.16]);
    m.add(flat(0.72, 0.6, 0.09), 0xc4ccd8, [0, 1.14, 0.1]);
    m.add(flat(0.86, 0.74, 0.3), 0x7c8698, [0, 1.14, -0.98]);
    for (let i = 0; i < 4; i++)
      m.add(
        flat(0.76, 0.05, 0.1),
        IRON,
        [0, 0.9 + i * 0.16, -1.14],
        [0.5, 0, 0],
      );
  },
  // Three pipes side by side, 3 m of them, with a valve.
  pipes(m, color = 0xb0563c) {
    for (const [x, r, c] of [
      [-0.26, 0.09, color],
      [0.02, 0.07, GALV],
      [0.25, 0.05, 0x5f8a78],
    ])
      m.add(rod(r, 3, 7), c, [x, 1.5, 0.16]);
    for (const y of [0.4, 1.9])
      m.add(flat(0.74, 0.08, 0.3), IRON, [0, y, 0.13]);
    m.add(
      new T.TorusGeometry(0.15, 0.03, 5, 10),
      0xd8302c,
      [-0.26, 1.25, 0.34],
    );
    m.add(rod(0.03, 0.2, 5), IRON, [-0.26, 1.25, 0.25], [PI / 2, 0, 0]);
  },
  // Bars along a roof, 1 m of them from -0.5 to 0.5: stretched to length.
  bars(m, n) {
    for (const [y, t] of [
      [1.06, 0.07],
      [0.6, 0.035],
      [0.14, 0.045],
    ])
      m.add(flat(n, t, t), 0xc4ccd8, [0, y, 0]);
    for (let i = 0; i < n * 3; i++)
      if (i % 3)
        m.add(flat(0.025, 0.92, 0.025), 0x98a2b4, [i / 3 - n / 2, 0.6, 0]);
    for (let i = 0; i < n; i++) {
      m.add(flat(0.07, 1.06, 0.07), 0xc4ccd8, [i - n / 2, 0.53, 0]);
      m.add(flat(0.16, 0.05, 0.16), IRON, [i - n / 2, 0.03, 0]);
    }
  },
  // ---------------------------------------------------------------- roofs
  // A tank of panels on a frame.
  cistern(m) {
    for (const x of [-0.85, 0, 0.85])
      for (const z of [-0.65, 0.65])
        m.add(flat(0.1, 0.8, 0.1), IRON, [x, 0.4, z]);
    m.add(flat(2.1, 0.12, 1.6), IRON, [0, 0.8, 0]);
    m.add(flat(2, 1.7, 1.5), 0xe4e2d4, [0, 1.7, 0]);
    for (const s of [-1, 1]) {
      for (const x of [-0.66, 0, 0.66])
        for (const y of [1.28, 2.12])
          m.add(box(0.54, 0.7, 0.05, 0.02), 0xf2f0e2, [x, y, s * 0.765]);
      for (const z of [-0.37, 0.37])
        for (const y of [1.28, 2.12])
          m.add(box(0.05, 0.7, 0.6, 0.02), 0xf2f0e2, [s * 1.015, y, z]);
      m.add(rod(0.03, 2.5, 5), STEEL, [1.14, 1.4, s * 0.17]);
    }
    for (let k = 0; k < 7; k++)
      m.add(
        rod(0.02, 0.34, 4),
        STEEL,
        [1.14, 0.35 + k * 0.33, 0],
        [PI / 2, 0, 0],
      );
    m.add(rod(0.3, 0.14, 10), 0x6f8aa0, [-0.4, 2.62, 0]);
    m.add(
      pipe(
        [
          [-1, 1.1, 0.3],
          [-1.25, 1.1, 0.3],
          [-1.3, 0.8, 0.3],
          [-1.3, 0.02, 0.3],
        ],
        0.07,
        8,
        5,
      ),
      0x3a7ac0,
    );
  },
  // The little house at the head of the stairs.
  shed(m, color = 0xb8b4a8) {
    m.add(flat(1.9, 2.5, 1.7), color, [0, 1.25, 0]);
    m.add(flat(2.2, 0.14, 2.1), 0x6a7286, [0, 2.56, 0.06], [0.06, 0, 0]);
    m.add(flat(0.94, 2, 0.06), IRON, [-0.3, 1.04, 0.86]);
    m.add(flat(0.8, 1.88, 0.06), 0x5f8a98, [-0.3, 1, 0.89]);
    m.add(flat(0.3, 0.4, 0.03), 0xffd99a, [-0.3, 1.5, 0.925], null, 0.9);
    m.add(flat(0.07, 0.2, 0.08), STEEL, [0, 1, 0.94]);
    m.add(flat(0.26, 0.12, 0.2), 0xffe9b0, [0.55, 2.1, 0.94], null, 1);
    m.add(flat(0.5, 0.5, 0.06), STEEL, [0.58, 1.2, 0.87]);
    for (let k = 0; k < 3; k++)
      m.add(flat(0.44, 0.04, 0.08), IRON, [0.58, 1.05 + k * 0.14, 0.91]);
    m.add(rod(0.16, 0.5, 8), GALV, [0.6, 2.85, -0.4]);
    m.add(rod(0.05, 0.16, 8, 0.28), GALV, [0.6, 3.14, -0.4]);
  },
  // A dish that looks up at the sky.
  dish(m, r = 0.9) {
    m.add(flat(0.9, 0.08, 0.9), IRON, [0, 0.04, 0]);
    m.add(rod(0.08, 1.3, 8), STEEL, [0, 0.65, 0]);
    const curve = [0, 0.35, 0.7, 1].map((t) => [
        max(0.001, t * r),
        t * t * r * 0.34,
      ]),
      tilt = [0.85, 0, 0],
      at = [0, 1.35, 0.1];
    m.add(turned(curve, 16), 0xf0f2f6, at, tilt);
    m.add(
      turned(
        [...curve].reverse().map(([x, y]) => [x, y - 0.03]),
        16,
      ),
      0xa9b2c0,
      at,
      tilt,
    );
    for (let k = 0; k < 3; k++) {
      const a = k * 2.094;
      bar(
        m,
        [
          cos(a) * r * 0.8,
          1.35 + r * 0.16 - sin(a) * r * 0.58,
          0.1 + sin(a) * r * 0.5 + r * 0.2,
        ],
        [0, 1.35 + r * 0.6, 0.1 + r * 0.72],
        0.03,
        IRON,
      );
    }
    m.add(
      rod(0.08, 0.2, 8),
      0xd8302c,
      [0, 1.35 + r * 0.6, 0.1 + r * 0.72],
      tilt,
    );
  },
  // Panels for sunlight in a row of two.
  solar(m) {
    for (const x of [-0.85, 0.85]) {
      m.add(flat(1.6, 0.07, 1.3), GALV, [x, 0.62, 0], [0.5, 0, 0]);
      m.add(flat(1.5, 0.03, 1.2), 0x1c3a78, [x, 0.66, 0.02], [0.5, 0, 0], 0.15);
      for (const o of [-0.37, 0, 0.37])
        m.add(
          flat(0.02, 0.02, 1.2),
          0x8fb0e0,
          [x + o, 0.68, 0.025],
          [0.5, 0, 0],
        );
      m.add(flat(1.5, 0.02, 0.02), 0x8fb0e0, [x, 0.68, 0.02], [0.5, 0, 0]);
      for (const o of [-0.6, 0.6])
        m.add(flat(0.05, 0.9, 0.05), IRON, [x + o, 0.45, -0.5]);
    }
  },
  // A ventilator on a curb.
  fan(m) {
    m.add(flat(0.9, 0.36, 0.9), 0x8a94a6, [0, 0.18, 0]);
    m.add(rod(0.3, 0.4, 12), GALV, [0, 0.55, 0]);
    m.add(
      new T.SphereGeometry(0.42, 12, 6, 0, PI * 2, 0, PI * 0.6),
      0xc4ccd8,
      [0, 0.82, 0],
    );
    round(8, (t) =>
      m.add(
        flat(0.05, 0.34, 0.03),
        0x7c8698,
        [cos(t) * 0.41, 0.82, sin(t) * 0.41],
        [0, -t, 0],
      ),
    );
  },
  // ------------------------------------------------------------ shop fronts
  // Hangs from a wall, its upper edge at y = 0 and z = 0.
  awning(m, form, w, a, b) {
    const n = max(3, Math.round(w / 0.62)),
      s = w / n;
    if (form === 1) {
      // A thin roof of steel with lamps let into it.
      m.add(flat(w, 0.14, 1.05), 0x30343f, [0, -0.07, 0.52]);
      m.add(flat(w + 0.04, 0.24, 0.05), a, [0, -0.08, 1.07]);
      m.add(flat(w - 0.3, 0.04, 0.03), b, [0, -0.17, 1.1], null, 0.95);
      for (let i = 0; i < n; i += 2)
        m.add(
          flat(0.26, 0.03, 0.26),
          0xfff0c0,
          [(i + 0.5) * s - w / 2, -0.15, 0.6],
          null,
          1,
        );
      for (const x of [-w / 2 + 0.3, w / 2 - 0.3])
        m.add(flat(0.1, 0.1, 1), GALV, [x, 0.04, 0.5]);
      return;
    }
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * s - w / 2,
        c = i % 2 ? b : a;
      if (form === 2) {
        // A barrel of cloth over hoops.
        for (let k = 0; k < 4; k++) {
          const t = (k + 0.5) * (PI / 8);
          m.add(
            flat(s, 0.36, 0.04),
            c,
            [x, -0.72 + sin(t) * 0.78, cos(t) * 0.92],
            [t - PI, 0, 0],
          );
        }
        m.add(flat(s, 0.07, 0.05), CREAM, [x, -0.74, 0.95]);
      } else {
        m.add(flat(s, 0.045, 1.2), c, [x, -0.22, 0.54], [0.4, 0, 0]);
        // Its edge hangs down in tongues.
        m.add(flat(s, 0.2, 0.035), c, [x, -0.53, 1.1]);
        m.add(
          new T.CylinderGeometry(s / 2, s / 2, 0.035, 8, 1, false, -PI / 2, PI),
          c,
          [x, -0.63, 1.1],
          [PI / 2, 0, 0],
        );
      }
    }
    for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) {
      bar(m, [x, -0.62, 0], [x, -0.5, 1.04], 0.05, IRON);
      if (!form)
        m.add(
          slab(
            [
              [0, 0],
              [1.08, -0.46],
              [1.08, -0.5],
              [0, -0.5],
            ],
            0.03,
            0,
          ),
          a,
          [x, 0, 0],
          [0, -PI / 2, 0],
        );
    }
  },
  // A short split curtain over a door, 2.3 m wide, its rod at y = 0.
  noren(m, color) {
    m.add(rod(0.035, 2.5, 6), 0x5a3a24, [0, 0, 0.1], [0, 0, PI / 2]);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.46;
      m.add(
        flat(0.44, 0.66, 0.03),
        color,
        [x, -0.34, 0.1 + 0.02 * (i % 2)],
        [0.05 * ((i % 3) - 1), 0, 0],
      );
      m.add(
        rod(0.11, 0.015, 12),
        CREAM,
        [x, -0.3, 0.13 + 0.02 * (i % 2)],
        [PI / 2, 0, 0],
        0.1,
      );
    }
  },
  // A lamp on a bent arm, over a board: from z = 0 out to 0.9.
  gooseneck(m, color = IRON) {
    m.add(
      pipe(
        [
          [0, 0, 0],
          [0, 0.34, 0.16],
          [0, 0.42, 0.52],
          [0, 0.16, 0.74],
        ],
        0.03,
        8,
        5,
      ),
      color,
    );
    m.add(rod(0.24, 0.2, 10, 0.08), color, [0, 0.08, 0.77], [-0.35, 0, 0]);
    m.add(rod(0.19, 0.03, 10), 0xfff0c0, [0, -0.02, 0.735], [-0.35, 0, 0], 1);
  },
  // ------------------------------------------------------------- at the kerb
  // White rails between posts, 3 m of them.
  guard(m, color = 0xf0f2f4) {
    for (const x of [-1.42, 0, 1.42]) {
      m.add(rod(0.07, 1.02, 7), color, [x, 0.51, 0]);
      m.add(rod(0.11, 0.05, 7), 0xffa020, [x, 1.04, 0], null, 0.4);
    }
    for (const y of [0.9, 0.34]) m.add(flat(3, 0.08, 0.06), color, [0, y, 0]);
    // A bow in each half.
    for (const x of [-0.71, 0.71]) {
      m.add(
        new T.TorusGeometry(0.56, 0.028, 4, 10, PI),
        color,
        [x, 0.34, 0],
        null,
        0,
        [1.1, 0.95, 1],
      );
      for (const o of [-0.34, 0.34])
        m.add(flat(0.035, 0.52, 0.035), color, [x + o, 0.6, 0]);
    }
  },
  // Two round mirrors for a blind corner.
  mirror(m) {
    m.add(rod(0.08, 3.9, 8), 0xff7a1a, [0, 1.95, 0]);
    m.add(rod(0.13, 0.3, 8), IRON, [0, 0.15, 0]);
    for (const s of [-1, 1]) {
      const turn = [PI / 2 + 0.16, 0, -s * 0.5],
        x = s * 0.5;
      m.add(rod(0.5, 0.1, 18), 0xff7a1a, [x, 3.5, 0.16], turn);
      m.add(
        rod(0.43, 0.03, 18),
        0x9ac4ea,
        [x + s * 0.025, 3.49, 0.215],
        turn,
        0.42,
      );
      m.add(
        rod(0.2, 0.01, 12),
        0xffd0b0,
        [x + s * 0.13, 3.38, 0.235],
        turn,
        0.5,
      );
      bar(m, [0, 3.2, 0], [x, 3.4, 0.1], 0.06, 0xff7a1a);
    }
    m.add(flat(0.44, 0.24, 0.03), 0xffd21a, [0, 2.7, 0.09]);
    m.add(flat(0.3, 0.06, 0.02), INK, [0, 2.7, 0.11]);
  },
  // 0 no entry, 1 a triangle to slow down, 2 turn, 3 a crossing, 4 no parking,
  // 5 a blue board with the ways on over the street.
  roadsign(m, form = 0) {
    m.add(rod(0.06, form === 5 ? 4.9 : 3.5, 8), 0xd8dde6, [
      0,
      form === 5 ? 2.45 : 1.75,
      0,
    ]);
    m.add(rod(0.1, 0.34, 8), IRON, [0, 0.17, 0]);
    const on = (g, c, y, z, turn = [PI / 2, 0, 0], x = 0) =>
        m.add(g, c, [x, y, z], turn, 0.22),
      y = 3.1;
    if (form === 0) {
      on(rod(0.48, 0.05, 20), 0xffffff, y, 0.08);
      on(rod(0.45, 0.02, 20), 0xd8201c, y, 0.11);
      on(flat(0.62, 0.14, 0.02), 0xffffff, y, 0.125, [0, 0, 0]);
    } else if (form === 1) {
      const tri = (r, c, z) =>
        on(new T.CylinderGeometry(r, r, 0.03, 3), c, y + 0.06, z, [
          PI / 2,
          0,
          0,
        ]);
      tri(0.64, 0xffffff, 0.08);
      tri(0.56, 0xd8201c, 0.1);
      on(flat(0.4, 0.08, 0.02), 0xffffff, y + 0.13, 0.125, [0, 0, 0]);
      on(flat(0.08, 0.3, 0.02), 0xffffff, y + 0.02, 0.125, [0, 0, 0]);
    } else if (form === 2 || form === 4) {
      on(rod(0.48, 0.05, 20), form === 2 ? 0xffffff : 0xd8201c, y, 0.08);
      on(rod(0.42, 0.02, 20), 0x1f5fd0, y, 0.11);
      if (form === 4)
        on(flat(0.86, 0.1, 0.02), 0xd8201c, y, 0.125, [0, 0, -0.8]);
      else {
        on(flat(0.1, 0.5, 0.02), 0xffffff, y - 0.05, 0.125, [0, 0, 0]);
        on(
          new T.CylinderGeometry(0.17, 0.17, 0.02, 3),
          0xffffff,
          y + 0.2,
          0.125,
        );
      }
    } else if (form === 3) {
      on(new T.CylinderGeometry(0.62, 0.62, 0.04, 5), 0xffffff, y, 0.08, [
        PI / 2,
        0,
        0,
      ]);
      on(new T.CylinderGeometry(0.55, 0.55, 0.02, 5), 0x1f5fd0, y, 0.105, [
        PI / 2,
        0,
        0,
      ]);
      on(rod(0.07, 0.02, 10), 0xffffff, y + 0.24, 0.125);
      on(flat(0.1, 0.28, 0.02), 0xffffff, y + 0.03, 0.125, [0, 0, 0.14]);
      on(flat(0.07, 0.3, 0.02), 0xffffff, y - 0.22, 0.125, [0, 0, 0.5], -0.08);
      on(flat(0.07, 0.3, 0.02), 0xffffff, y - 0.22, 0.125, [0, 0, -0.5], 0.08);
    } else {
      m.add(rod(0.05, 2, 6), 0xd8dde6, [0.8, 4.7, 0], [0, 0, PI / 2]);
      m.add(box(2.3, 1.2, 0.08, 0.03), 0xffffff, [1.05, 4.5, 0.1], null, 0.2);
      on(flat(2.18, 1.08, 0.02), 0x1550b8, 4.5, 0.15, [0, 0, 0], 1.05);
      for (const [x, w, h, a, b] of [
        [1.0, 0.11, 0.8, 4.4, 0],
        [1.42, 0.8, 0.11, 4.34, 0],
        [0.5, 0.5, 0.08, 4.8, 0],
        [0.42, 0.34, 0.06, 4.66, 0],
        [1.7, 0.5, 0.08, 4.7, 0],
      ])
        on(flat(w, h, 0.02), 0xffffff, a, 0.165, [0, 0, b], x);
      on(
        new T.CylinderGeometry(0.16, 0.16, 0.02, 3),
        0xffffff,
        4.84,
        0.165,
        [PI / 2, 0, 0],
        1,
      );
      on(
        new T.CylinderGeometry(0.16, 0.16, 0.02, 3),
        0xffffff,
        4.34,
        0.165,
        [PI / 2, PI / 2, 0],
        1.84,
      );
      return;
    }
    m.add(flat(0.5, 0.26, 0.03), 0xffffff, [0, 2.42, 0.08], null, 0.15);
    m.add(flat(0.36, 0.05, 0.02), 0x1f3a8a, [0, 2.46, 0.1]);
    m.add(flat(0.28, 0.04, 0.02), 0x1f3a8a, [0, 2.37, 0.1]);
  },
  // Hoops to lock a bicycle to.
  rack(m, n = 4) {
    for (let i = 0; i < n; i++)
      m.add(
        pipe(
          [
            [(i - (n - 1) / 2) * 0.75, 0, -0.36],
            [(i - (n - 1) / 2) * 0.75, 0.82, -0.32],
            [(i - (n - 1) / 2) * 0.75, 0.98, 0],
            [(i - (n - 1) / 2) * 0.75, 0.82, 0.32],
            [(i - (n - 1) / 2) * 0.75, 0, 0.36],
          ],
          0.045,
          10,
          5,
        ),
        0xc4ccd8,
      );
    m.add(flat(n * 0.75 + 0.1, 0.05, 0.1), IRON, [0, 0.03, -0.36]);
    m.add(flat(n * 0.75 + 0.1, 0.05, 0.1), IRON, [0, 0.03, 0.36]);
  },
  // A barrier of the road menders, 2.2 m wide, with a lamp at each end.
  works(m) {
    for (const x of [-0.85, 0.85]) {
      bar(m, [x, 0, 0.34], [x, 1.16, 0], 0.07, 0xffc21a);
      bar(m, [x, 0, -0.34], [x, 1.16, 0], 0.07, 0xffc21a);
      m.add(rod(0.1, 0.18, 8), 0xff4a1a, [x, 1.3, 0], null, 1);
    }
    for (const y of [1.0, 0.56]) {
      m.add(flat(2.2, 0.28, 0.05), 0xffd21a, [0, y, 0.06]);
      for (let i = 0; i < 5; i++)
        m.add(
          slab(
            [
              [-0.2, -0.14],
              [0, -0.14],
              [0.16, 0.14],
              [-0.04, 0.14],
            ],
            0.06,
            0,
          ),
          INK,
          [-0.84 + i * 0.44, y, 0.065],
        );
    }
  },
  // A lit arrow on a stand, and a heap of tools beside a hole nobody fills.
  beacon(m) {
    m.add(flat(1.3, 0.1, 0.7), IRON, [0, 0.12, 0]);
    m.add(flat(0.1, 1.3, 0.1), STEEL, [0, 0.7, 0]);
    m.add(flat(1.5, 1, 0.12), INK, [0, 1.75, 0]);
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1])
        m.add(
          flat(0.42, 0.12, 0.04),
          0xffa01a,
          [-0.4 + i * 0.42, 1.75 + s * 0.14, 0.08],
          [0, 0, -s * 0.8],
          i ? 1 : 0.35,
        );
  },
  // Flower pots, all of other sizes, as people put them before their doors.
  pots(m, seed = 0) {
    for (let i = 0; i < 5; i++) {
      const k = 0.16 + 0.1 * chance(seed, i),
        x = (i - 2) * 0.46,
        z = 0.1 * (chance(seed, i + 9) - 0.5),
        h = k * 1.7,
        c = [0xb8603a, 0x8a5138, 0x3a5a78, 0xe8e0d0][
          floor(chance(seed, i + 20) * 4)
        ];
      m.add(rod(k * 0.72, h, 9, k), c, [x, h / 2, z]);
      m.add(rod(k * 1.1, 0.06, 9), c, [x, h, z]);
      const tones = [0x4f9a58, 0x5fae62, 0x3f8450];
      if (i % 2) m.leaves(x, h + k * 1.3, z, k * 1.7, tones, 34, 1.2, 0.17);
      else {
        m.leaves(x, h + k * 0.5, z, k * 1.3, tones, 22, 0.8, 0.15);
        const b = [0xff5a7a, 0xffd23a, 0xffffff, 0xb07aff][
          floor(chance(seed, i + 30) * 4)
        ];
        for (let q = 0; q < 5; q++)
          m.add(
            new T.IcosahedronGeometry(0.075, 0),
            b,
            [x + cos(q * 1.26) * k, h + k * 1.35, z + sin(q * 1.26) * k],
            null,
            0.15,
          );
      }
    }
  },
  // An iron lid in the street, with a wheel cast on it.
  manhole(m, form = 0) {
    m.add(rod(0.68, 0.02, 24), 0x8a90a6, [0, 0.014, 0]);
    m.add(rod(0.6, 0.03, 24), 0x4a5068, [0, 0.016, 0]);
    const rib = (g, at, turn) => m.add(g, 0xa0a6bc, at, turn);
    for (const r of form ? [0.5, 0.2] : [0.5, 0.32])
      rib(
        new T.RingGeometry(r - 0.03, r + 0.03, 24),
        [0, 0.034, 0],
        [-PI / 2, 0, 0],
      );
    round(form ? 6 : 12, (t) =>
      rib(
        flat(form ? 0.26 : 0.15, 0.006, 0.045),
        [cos(t) * (form ? 0.35 : 0.41), 0.034, sin(t) * (form ? 0.35 : 0.41)],
        [0, -t, 0],
      ),
    );
    if (form)
      round(6, (t) =>
        m.add(rod(0.08, 0.006, 8), [0xe8622a, 0x2fa0b8][((t * 2) | 0) % 2], [
          cos(t + 0.52) * 0.36,
          0.034,
          sin(t + 0.52) * 0.36,
        ]),
      );
    else rib(rod(0.13, 0.006, 6), [0, 0.034, 0]);
  },
  // ---------------------------------------------------- as large as a van:
  // 5.6 m by 2.4 m and 2.8 m high, the nose towards +x.
  truck(m, color, load) {
    chassis(m);
    // The cab sits over its wheels; the box is higher.
    m.add(
      slab(
        [
          [1.15, 0.55],
          [1.15, 2.3],
          [1.35, 2.42],
          [2.2, 2.42],
          [2.72, 1.5],
          [2.78, 0.55],
        ],
        2.2,
        0.08,
      ),
      color,
    );
    cabin(m, 1.3, 2.05, 2.7, 1.52, 2.26, color, 1.1);
    m.add(flat(3.8, 2.02, 2.36), load, [-0.88, 1.79, 0]);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++)
        m.add(flat(0.05, 1.86, 0.03), 0xffffff, [
          -2.6 + i * 0.43,
          1.79,
          s * 1.185,
        ]);
      m.add(flat(3.8, 0.1, 0.05), GALV, [-0.88, 0.82, s * 1.18]);
      m.add(flat(3.8, 0.1, 0.05), GALV, [-0.88, 2.75, s * 1.18]);
      m.add(flat(2.5, 0.72, 0.03), color, [-0.88, 1.86, s * 1.205]);
      for (const x of [-1.6, -1.2, -0.8])
        m.add(
          slab(
            [
              [0, 0],
              [0.24, 0],
              [0.44, 0.24],
              [0.24, 0.48],
              [0, 0.48],
              [0.2, 0.24],
            ],
            0.02,
            0,
          ),
          CREAM,
          [x, 1.62, s * 1.225],
          null,
          0.2,
        );
    }
    m.add(flat(0.04, 1.86, 2.1), 0xdfe3ea, [-2.79, 1.79, 0]);
    for (const z of [-0.06, 0.06])
      m.add(flat(0.05, 1.8, 0.05), IRON, [-2.81, 1.79, z * 3]);
  },
  // A small bus with a row of panes.
  minibus(m, color, stripe) {
    chassis(m);
    m.add(
      slab(
        [
          [-2.76, 0.5],
          [-2.8, 2.5],
          [-2.6, 2.74],
          [2.3, 2.74],
          [2.62, 2.5],
          [2.8, 1.3],
          [2.78, 0.5],
        ],
        2.34,
        0.12,
      ),
      color,
    );
    for (const s of [-1, 1]) {
      m.add(flat(5.3, 0.3, 0.03), stripe, [-0.03, 1.12, s * 1.17]);
      for (let i = 0; i < 5; i++) {
        m.add(box(0.86, 0.86, 0.03, 0.02), 0x1b2c44, [
          -2.2 + i * 0.95,
          1.94,
          s * 1.17,
        ]);
        m.add(
          flat(0.12, 0.7, 0.01),
          0x6f94bc,
          [-2.3 + i * 0.95, 1.94, s * 1.188],
          [0, 0, -0.5],
        );
      }
      m.add(flat(0.3, 0.34, 0.04), IRON, [2.35, 1.86, s * 1.3]);
    }
    m.add(flat(0.05, 1.1, 2), 0x1b2c44, [2.68, 1.92, 0], [0, 0, 0.16]);
    m.add(flat(0.06, 0.26, 1.5), 0xffb03a, [2.6, 2.58, 0], [0, 0, 0.3], 0.9);
    m.add(flat(0.05, 0.9, 1.9), 0x1b2c44, [-2.79, 2, 0]);
  },
  // Sells snacks out of its side.
  snackvan(m, color, cloth) {
    chassis(m);
    m.add(
      slab(
        [
          [-2.76, 0.5],
          [-2.8, 2.6],
          [-2.66, 2.74],
          [1.5, 2.74],
          [1.8, 2.5],
          [2.1, 1.5],
          [2.76, 1.3],
          [2.78, 0.5],
        ],
        2.3,
        0.1,
      ),
      color,
    );
    cabin(m, 1.1, 1.72, 2.02, 1.55, 2.4, color, 1.16);
    for (const s of [-1, 1]) {
      m.add(
        flat(2.9, 1.02, 0.04),
        0xffdf9a,
        [-1.05, 1.9, s * 1.15],
        null,
        0.85,
      );
      m.add(flat(3, 0.1, 0.34), 0x8a5a38, [-1.05, 1.36, s * 1.26]);
      for (let i = 0; i < 6; i++) {
        m.add(
          flat(0.48, 0.04, 0.52),
          i % 2 ? CREAM : cloth,
          [-2.25 + i * 0.48, 2.5, s * 1.3],
          [s * 0.5, 0, 0],
        );
        m.add(rod(0.1, 0.24, 7), [0xd8302c, 0xffc23a, 0x3a8a5a][i % 3], [
          -2.2 + i * 0.42,
          1.53,
          s * 1.2,
        ]);
      }
      m.add(
        rod(0.3, 0.05, 14),
        cloth,
        [0.7, 1.1, s * 1.16],
        [PI / 2, 0, 0],
        0.2,
      );
      m.add(flat(2.9, 0.16, 0.03), cloth, [-1.05, 0.95, s * 1.16]);
    }
    m.add(rod(0.2, 0.06, 10), GALV, [-2, 2.77, 0.3]);
  },
});
const chassis = (m) => {
  m.add(flat(5.3, 0.34, 1.96), IRON, [0, 0.5, 0]);
  for (const s of [-1, 1]) {
    for (const x of [-1.75, 1.8]) {
      m.add(rod(0.58, 0.05, 16), 0x12141c, [x, 0.56, s * 1.16], [PI / 2, 0, 0]);
      wheel(m, x, 0.46, 0.46, 0.28, 0xd0d6e0, s * 1.06);
    }
    m.add(flat(0.06, 0.26, 0.42), 0xfff3cc, [2.79, 0.98, s * 0.8], null, 0.95);
    m.add(flat(0.05, 0.3, 0.18), 0xff3030, [-2.81, 0.86, s * 0.98], null, 0.85);
  }
  for (const x of [-2.8, 2.8]) {
    m.add(flat(0.16, 0.24, 2.2), 0xc4cad6, [x, 0.6, 0]);
    m.add(flat(0.03, 0.18, 0.5), 0xffe07a, [x * 1.032, 0.62, 0]);
  }
};
// Side windows and windscreen of a cab, from x0 on to where it slants.
const cabin = (m, x0, x1, x2, y0, y1, color, half) => {
  for (const s of [-1, 1]) {
    m.add(
      slab(
        [
          [x0, y0],
          [x2 - 0.16, y0],
          [x1 + 0.02, y1],
          [x0, y1],
        ],
        0.03,
        0,
      ),
      0x1b2c44,
      [0, 0, s * (half + 0.012)],
    );
    m.add(flat(0.28, 0.3, 0.08), IRON, [
      x2 - 0.3,
      y0 + 0.25,
      s * (half + 0.18),
    ]);
  }
  const a = atan2(x2 - x1, y1 - y0);
  m.add(
    flat(0.04, hypot(x2 - x1, y1 - y0) * 0.92, half * 2 - 0.2),
    0x1b2c44,
    [(x1 + x2) / 2 + 0.05, (y0 + y1) / 2 + 0.03, 0],
    [0, 0, a],
  );
};

// ------------------------------------------------------------- putting it up
const HALF = { w: 1.5, h: 0.62 }; // of a small sign
// Shallow copies of rails as points, to keep what stands on roofs off them.
let beads = null;
const along = () =>
  (beads ??= rails.flatMap((r) => {
    const n = ceil(hypot(r.bx - r.ax, r.bz - r.az) / 0.8);
    return [...Array(n + 1)].map((_, k) => {
      const t = k / n;
      return [
        r.ax + (r.bx - r.ax) * t,
        r.ay + (r.by - r.ay) * t,
        r.az + (r.bz - r.az) * t,
      ];
    });
  }));
export class Fittings {
  constructor(street) {
    this.hung = 0;
    beads = null;
    this.street = street;
    this.art = new Quads();
  }
  // A picture, its middle at x, y, z and its face towards `yaw`.
  picture(art, x, y, z, yaw, w, h) {
    const rx = (cos(yaw) * w) / 2,
      rz = (-sin(yaw) * w) / 2,
      uv = artUv(art);
    this.art.add(
      [x - rx, y - h / 2, z - rz],
      [x + rx, y - h / 2, z + rz],
      [x + rx, y + h / 2, z + rz],
      [x - rx, y + h / 2, z - rz],
      uv[0] + uv[2],
      uv[1] + uv[3],
      0xffffff,
      0.86,
      uv[0],
      uv[1],
    );
  }
  billboard(art, x, y, z, yaw, w = 7, color) {
    const h = w / shapeOf(art);
    this.street.put(
      "hoarding",
      x,
      y,
      z,
      yaw,
      1,
      w,
      +h.toFixed(2),
      ...(color ? [color] : []),
    );
    this.picture(
      art,
      x + sin(yaw) * 0.08,
      y + 2.7 + h / 2,
      z + cos(yaw) * 0.08,
      yaw,
      w,
      h,
    );
  }
  poster(art, f, u, y, w, color) {
    const h = w / shapeOf(art),
      yaw = atan2(f[4], f[5]),
      [x, z] = spot(f, u, 0.02),
      [px, pz] = spot(f, u, 0.215);
    this.street.put(
      "poster",
      x,
      y,
      z,
      yaw,
      1,
      w,
      +h.toFixed(2),
      ...(color ? [color] : []),
    );
    this.picture(art, px, y + h / 2, pz, yaw, w, h);
    return h;
  }
  stack(f, u, y, n, seed = 0) {
    const yaw = atan2(f[4], f[5]),
      [x, z] = spot(f, u, 0);
    this.street.put("signrack", x, y, z, yaw, 1, n);
    for (let i = 0; i < n; i++) {
      const name = SMALLS[(seed * 5 + i * 7) % SMALLS.length],
        [cx, cz] = spot(f, u, 1.01);
      for (const s of [-1, 1])
        this.picture(
          name,
          cx + f[2] * s * 0.128,
          y + i * 0.62 + 0.31,
          cz + f[3] * s * 0.128,
          atan2(f[2] * s, f[3] * s),
          HALF.w,
          0.5,
        );
    }
  }
  letters(text, f, u, y, size, color = 0xfff4dc, out = 0, side = 0x2a2c38) {
    const list = [...text.toUpperCase()],
      yaw = atan2(f[4], f[5]);
    let at = -list.reduce((n, c) => n + wideOf(c) + LETTER, -LETTER) / 2;
    for (const c of list) {
      const w = wideOf(c);
      if (STROKES[c]) {
        const [x, z] = spot(f, u + (at + w / 2) * size, out);
        this.street.put("glyph", x, y, z, yaw, size, c, color, side);
      }
      at += w + LETTER;
    }
  }
  // How wide that comes out.
  static width(text, size) {
    return [...text].reduce((n, c) => n + wideOf(c) + LETTER, -LETTER) * size;
  }
  duct(f, u, y0, y1) {
    const yaw = atan2(f[4], f[5]),
      [x, z] = spot(f, u, 0),
      n = max(1, Math.round((y1 - y0 - 0.55) / 1.5)),
      k = (y1 - y0 - 0.55) / n / 1.5;
    this.street.put("ductfoot", x, y0, z, yaw);
    for (let i = 0; i < n; i++)
      this.street.put("duct", x, y0 + 0.55 + i * 1.5 * k, z, yaw, [1, k, 1]);
    this.street.put("ducthead", x, y1, z, yaw);
  }
  pipes(f, u, y0, y1, color) {
    const yaw = atan2(f[4], f[5]),
      [x, z] = spot(f, u, 0),
      n = max(1, Math.round((y1 - y0) / 3)),
      k = (y1 - y0) / n / 3;
    for (let i = 0; i < n; i++)
      this.street.put(
        "pipes",
        x,
        y0 + i * 3 * k,
        z,
        yaw,
        [1, k, 1],
        ...(color ? [color] : []),
      );
  }
  railing(x0, z0, x1, z1, y) {
    const len = hypot(x1 - x0, z1 - z0),
      n = max(1, Math.round(len / 4)),
      yaw = atan2(-(z1 - z0), x1 - x0);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      this.street.put(
        "bars",
        x0 + (x1 - x0) * t,
        y,
        z0 + (z1 - z0) * t,
        yaw,
        [len / n / 4, 1, 1],
        4,
      );
    }
  }
  // Does a rail or a cable come within `r` of here, between two heights?
  wired(x, z, y0, y1, r) {
    return along().some(
      ([a, b, c]) =>
        b > y0 &&
        b < y1 &&
        abs(a - x) < r &&
        abs(c - z) < r &&
        hypot(a - x, c - z) < r,
    );
  }
  // Something solid that reaches over `y` here?
  built(x, z, y, r) {
    return boxes.some(
      (o) =>
        o.top > y + 0.1 && abs(x - o.x) < o.hx + r && abs(z - o.z) < o.hz + r,
    );
  }
  edge(b, gaps = []) {
    for (const side of "nswe") {
      if (gaps.includes(side)) continue;
      const f = FACE[side](b),
        n = max(1, Math.round((f[6] - 0.5) / 2)),
        step = (f[6] - 0.5) / n;
      // Runs of pieces with nothing in the way.
      let from = null;
      for (let i = 0; i <= n; i++) {
        const u = 0.25 + (i + 0.5) * step,
          [x, z] = spot(f, u, -0.25),
          ok =
            i < n &&
            !this.wired(x, z, b.top - 1, b.top + 2.6, 1.9) &&
            !this.built(x, z, b.top, 0.5);
        if (ok && from === null) from = u - step / 2;
        if (!ok && from !== null) {
          const a = spot(f, from, -0.25),
            c = spot(f, u - step / 2, -0.25);
          this.railing(...a, ...c, b.top);
          from = null;
        }
      }
    }
  }
  awning(form, f, u, y, w, a, b = CREAM) {
    const [x, z] = spot(f, u, 0.06);
    this.street.put("awning", x, y, z, atan2(f[4], f[5]), 1, form, w, a, b);
  }
  // Is a door or another thing of the street within `r`?
  near(x, z, r, y = 0) {
    return (
      PLACES.some((q) => hypot(q.at[0] - x, q.at[1] - z) < r + 1.5) ||
      this.street.all.some(
        ([, { elements: e }]) =>
          abs(e[13] - y) < 1.5 && hypot(e[12] - x, e[14] - z) < r,
      )
    );
  }
  // Nothing on the ground within `r` and a skater's half: solid, kerb rail, door, or another thing.
  free(x, z, r = 0.8, y = 0) {
    return (
      !collide({ x, y, z }, r).touch &&
      abs(groundAt(x, z, y + 0.4) - y) < 0.1 &&
      !PLACES.some((q) => hypot(q.at[0] - x, q.at[1] - z) < 3.6) &&
      !CAPSULES.some((c) => hypot(c[0] - x, c[1] - z) < 1.4 + r) &&
      !this.wired(x, z, y - 0.5, y + 1.8, r + 0.7) &&
      !this.street.all.some(([key, m]) => {
        const e = m.elements;
        return (
          abs(e[13] - y) < 2 &&
          hypot(e[12] - x, e[14] - z) <
            r + (key.startsWith("manhole") ? 0 : 0.7)
        );
      })
    );
  }
  // Takes away what `street` has on a stretch of wall.
  sweep(f, u0, u1, y0, y1, names = ["cooler"]) {
    const all = this.street.all;
    for (let i = all.length - 1; i >= 0; i--) {
      const [key, m] = all[i];
      if (!names.includes(key)) continue;
      const e = m.elements,
        u = (e[12] - f[0]) * f[2] + (e[14] - f[1]) * f[3],
        off = (e[12] - f[0]) * f[4] + (e[14] - f[1]) * f[5];
      if (abs(off) < 0.6 && u > u0 && u < u1 && e[13] > y0 && e[13] < y1)
        all.splice(i, 1);
    }
  }
  // A roof by the number of its house: one large thing in a corner, smaller ones
  // along an edge, a mast, and bars all round on some.
  roof(b, i, style) {
    const { top } = b,
      wooden = style === "wood" || style === "edo",
      sx = i % 2 ? 1 : -1,
      sz = i % 3 ? 1 : -1,
      free = (x, z, r = 0.9) =>
        !this.built(x, z, top, r) &&
        !CAPSULES.some((c) => hypot(c[0] - x, c[1] - z) < 1.1 + r) &&
        !this.wired(x, z, top - 1, top + 3, r + 0.7),
      put = (name, x, z, yaw = 0, r = 0.9, ...how) => {
        if (!free(x, z, r)) return false;
        this.street.put(name, x, top, z, yaw, 1, ...how);
        return true;
      },
      cx = b.x + sx * (b.hx - 1.35),
      cz = b.z + sz * (b.hz - 1.35),
      // Towards the middle of the roof.
      in_ =
        abs(b.hx) > abs(b.hz) ? (sx > 0 ? -PI / 2 : PI / 2) : sz > 0 ? PI : 0,
      big = wooden
        ? ["chiller", "tank"][floor(chance(i, 1) * 2)]
        : ["chiller", "tank", "cistern", "shed", "shed", "cistern"][
            floor(chance(i, 1) * 6)
          ];
    put(
      big,
      cx,
      cz,
      in_,
      1,
      ...(big === "shed" ? [[0xb8b4a8, 0xc89a80, 0x8fa4b0][i % 3]] : []),
    );
    const ex = b.x - sx * (b.hx - 0.75),
      ez = b.z + sz * (b.hz - 0.75);
    if (chance(i, 2) < 0.5) put("aerial", ex, ez, i, 0.5);
    else
      put("dish", ex, ez, i * 1.7, 0.6, ...(chance(i, 3) < 0.5 ? [1.05] : []));
    // The other long edge: coolers, ventilators or panels in a row.
    if (wooden) return;
    const row = ["fan", "solar", "chiller", "fan"][floor(chance(i, 4) * 4)],
      gap = { fan: 1.5, solar: 3.6, chiller: 2.6 }[row],
      n = { fan: 3, solar: 2, chiller: 2 }[row],
      alongX = b.hx > b.hz;
    for (let k = 0; k < n; k++) {
      const u = (k - (n - 1) / 2) * gap,
        v = -sz * ((alongX ? b.hz : b.hx) - 1.1);
      if (abs(u) > (alongX ? b.hx : b.hz) - 2.6) continue;
      alongX
        ? put(row, b.x + u, b.z + v, v > 0 ? PI : 0, 0.8)
        : put(row, b.x + v, b.z + u, v > 0 ? -PI / 2 : PI / 2, 0.8);
    }
  }
  // All that a house of the old wards carries beside its walls and its shop:
  // a roof, perhaps bars and a billboard on it, a poster, a duct or pipes.
  // `low`: where its upper floors begin; `open`: the sides with a shop.
  adorn(b, i, style, open, low) {
    const { top } = b,
      wooden = style === "wood" || style === "edo",
      tall = top - low;
    // The houses round the scramble carry more than the rest.
    const middle = hypot(b.x, b.z) < 46;
    const shown = [];
    if (!wooden && (middle || chance(i, 11) < 0.66))
      shown.push(this.crown(b, i, open, shown));
    if (!wooden && middle) shown.push(this.crown(b, i + 2, open, shown));
    if (!wooden && style !== "canal" && chance(i, 12) < 0.6)
      this.edge(b, shown.filter(Boolean));
    this.roof(b, i, style);
    let posters = 0;
    [..."nswe"].forEach((side, k) => {
      const f = FACE[side](b),
        len = f[6],
        luck = chance(i, 20 + k),
        shop = open.includes(side);
      // Pictures on the wall.
      if (
        !wooden &&
        posters < 2 &&
        tall > 3.4 &&
        len > 8.5 &&
        luck < (shop ? (middle ? 0.8 : 0.34) : 0.6)
      ) {
        const upright = tall > 5.2,
          name = upright
            ? TALLS[(i * 5 + k) % TALLS.length]
            : chance(i, 30 + k) < 0.5
              ? WIDES[(i * 4 + k * 3) % WIDES.length]
              : SQUARES[(i + k * 2) % SQUARES.length],
          h = min(upright ? 8 : 3, floor((tall - 0.9) * 2) / 2),
          w = h * shapeOf(name),
          u = shop ? len / 2 : len * (luck < 0.3 ? 0.36 : 0.62);
        if (w < len - 3) {
          this.sweep(f, u - w / 2 - 1.1, u + w / 2 + 0.9, low, top);
          this.poster(name, f, u, low + 0.45, w);
          posters++;
          return;
        }
      }
      // Flower pots by the back door.
      if (!shop && luck < 0.5 && len > 5) {
        const [x, z] = spot(f, len * 0.5 + 1.6, 0.42);
        if (!this.near(x, z, 2))
          this.street.put("pots", x, 0, z, atan2(f[4], f[5]), 1, i % 4);
      }
      if (shop || tall < 1.2) return;
      // Air and water go up where there is no shop.
      const u = len - 2.2;
      if (len > 6 && luck > 0.72) {
        this.sweep(f, u - 1.3, u + 1, low - 1, top);
        this.duct(f, u, low + 0.35, top + 0.05);
      } else if (luck > 0.42)
        this.pipes(
          f,
          1.1,
          low + 0.2,
          top - 0.15,
          [0xb0563c, 0x6f7a90, 0x3f7a8a][i % 3],
        );
    });
  }
  // A billboard on the edge of a roof, where nobody lands and nothing higher
  // stands behind. Gives back its side.
  crown(b, i, open, not = []) {
    const sides = [..."nswe"]
      .map((side, k) => {
        const f = FACE[side](b),
          [x, z] = spot(f, f[6] / 2, 11);
        // Best over a shop, over an open street, and towards the middle of town.
        return [
          side,
          (open.includes(side) ? 1 : 0) +
            (this.built(x, z, b.top - 1, 2) ? -2 : 0) +
            (b.x * f[4] + b.z * f[5] < 0 ? 0.8 : 0) +
            chance(i, 40 + k) * 0.7,
        ];
      })
      .sort((a, c) => c[1] - a[1]);
    for (const [side] of sides) {
      if (not.includes(side)) continue;
      const f = FACE[side](b),
        long = f[6] > 8.4,
        w = long ? min(8, floor(f[6] - 1.6)) : 4.5,
        h = long ? w / 2 : w,
        name = long
          ? WIDES[(this.hung * 4) % WIDES.length]
          : SQUARES[(this.hung * 5) % SQUARES.length];
      if (w > f[6] - 1) continue;
      for (const t of [0.5, 0.42, 0.58]) {
        const u = min(f[6] - w / 2 - 0.5, max(w / 2 + 0.5, f[6] * t));
        let ok = true;
        for (let q = 0; ok && q <= 4; q++)
          for (const off of [-1.6, -0.4, 0.9]) {
            const [x, z] = spot(f, u + (q / 4 - 0.5) * w, off);
            if (
              this.wired(x, z, b.top - 1.5, b.top + 3.4 + h, 1) ||
              this.built(x, z, b.top, 0.3) ||
              CAPSULES.some((c) => hypot(c[0] - x, c[1] - z) < 1.1)
            )
              ok = false;
          }
        if (!ok) continue;
        const [x, z] = spot(f, u, -0.42);
        this.hung++; // the next one shows something else
        this.billboard(name, x, b.top, z, atan2(f[4], f[5]), w);
        return side;
      }
    }
    return null;
  }
  // In squares, so that what is off the screen is left out.
  mesh(scene) {
    return this.art.squares(
      scene,
      sheer(new T.MeshBasicMaterial({ map: adverts(), fog: false })),
    );
  }
}
