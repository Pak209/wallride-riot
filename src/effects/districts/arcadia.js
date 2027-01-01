// The look of Arcadia. Its layout is in src/maps/districts/arcadia.js; what a
// look is made of is told in index.js beside this.
//
// Three things turn: the wheel with its cabins, the carousel and the swings. All
// the rest stands still, in a few meshes of its own or in what town.js gathers.
import * as T from "three";
import {
  TRACK,
  STRUTS,
  WHEEL,
  CAROUSEL,
  SWINGS,
  STATION,
  FUNHOUSE,
  TENT,
  BOOTHS,
  STATUES,
  CAPS,
} from "../../maps/districts/arcadia.js";
import { collide, groundAt } from "../../core/world.js";
import { learn, box, rod, pipe, turned, limb, loft, round } from "../street.js";
import { Quads, paint, rnd, FONT, INK, CREAM, GOLD, HOT } from "../paint.js";
import { FACE, sheet, fontOf, say, kana } from "../town-parts.js";
import { poly, beam, made, layers, shower } from "./heights.js";
const { PI, sin, cos, abs, min, max, hypot, atan2, floor } = Math;

const CORAL = 0xff5f6e,
  MINT = 0x4fd0b0,
  SKY = 0x3fa8f0,
  LILAC = 0xa47af0,
  SUN = 0xffc23a,
  MILK = 0xfff4dc,
  PLUM = 0x4a2a6a,
  BULB = 0xfff0b0,
  GAY = [CORAL, SUN, MINT, SKY, LILAC],
  CABINS = 16,
  UP = 40; // shapes that turn are modelled so high: the ground darkens the rest

// ------------------------------------------------------------------ shapes
const ball = (r, n = 12) => new T.SphereGeometry(r, n, max(6, (n * 0.7) | 0)),
  bulb = new T.OctahedronGeometry(1),
  star = (r, deep = 0.3, n = 5) => {
    const s = new T.Shape();
    for (let i = 0; i < n * 2; i++) {
      const a = (i / n) * PI,
        q = i % 2 ? r * 0.48 : r;
      i ? s.lineTo(sin(a) * q, cos(a) * q) : s.moveTo(sin(a) * q, cos(a) * q);
    }
    s.closePath();
    return new T.ExtrudeGeometry(s, {
      depth: deep,
      bevelEnabled: false,
    }).translate(0, 0, -deep / 2);
  };
// A striped tent roof with a wavy edge: `n` strips, from r at y to the top.
const canopy = (m, r, y, rise, n, a, b, lit = 0.1, sag = 0.18) => {
  for (let k = 0; k < n; k++) {
    const [s, e] = [(k / n) * PI * 2, ((k + 1) / n) * PI * 2],
      mid = (s + e) / 2,
      c = k % 2 ? a : b,
      at = (t, q, h) => [sin(t) * q, h, cos(t) * q],
      low = y + rise * (0.5 - sag);
    m.add(
      poly(at(s, r, y), at(e, r, y), at(e, r * 0.5, low), at(s, r * 0.5, low)),
      c,
      [0, 0, 0],
      null,
      lit,
    );
    m.add(
      poly(at(s, r * 0.5, low), at(e, r * 0.5, low), [0, y + rise, 0]),
      c,
      [0, 0, 0],
      null,
      lit,
    );
    m.add(
      poly(
        at(s, r, y),
        at(s, r, y - 0.35),
        at(mid, r * 1.01, y - 0.75),
        at(e, r, y - 0.35),
        at(e, r, y),
      ),
      k % 2 ? b : a,
      [0, 0, 0],
      null,
      lit,
    );
  }
};
const flag = (m, x, y, z, h, c) => {
  m.add(rod(0.06, h, 6), MILK, [x, y + h / 2, z]);
  m.add(ball(0.14, 8), GOLD, [x, y + h, z], null, 0.4);
  m.add(
    poly(
      [x, y + h - 0.1, z],
      [x + 1.5, y + h - 0.5, z + 0.25],
      [x, y + h - 0.95, z],
    ),
    c,
    [0, 0, 0],
    null,
    0.15,
  );
};
// The side of the track at a corner: square to both of its pieces.
const N = TRACK.length,
  across = TRACK.map((p, i) => {
    const a = TRACK[(i + N - 1) % N],
      b = TRACK[(i + 1) % N],
      u = [b[0] - p[0], b[2] - p[2]],
      v = [p[0] - a[0], p[2] - a[2]],
      [lu, lv] = [hypot(...u), hypot(...v)],
      d = [u[0] / lu + v[0] / lv, u[1] / lu + v[1] / lv],
      l = hypot(...d);
    return [d[1] / l, -d[0] / l];
  });

learn({
  // ------------------------------------------------------------ the wheel
  aFrame(m) {
    const { r } = WHEEL;
    for (const s of [-1, 1]) {
      for (const [q, t, c] of [
        [r, 0.34, MILK],
        [r - 3, 0.24, CORAL],
        [9.4, 0.2, SUN],
      ])
        m.add(
          new T.TorusGeometry(q, t, 6, 72),
          c,
          [s * 1.5, UP, 0],
          [0, PI / 2, 0],
          0.12,
        );
      round(CABINS, (a, k) => {
        beam(
          m,
          [s * 2.2, UP + sin(a) * 2, cos(a) * 2],
          [s * 1.5, UP + sin(a) * r, cos(a) * r],
          0.3,
          0.3,
          k % 2 ? MILK : SKY,
          0.1,
        );
        // Lattice between the two rims.
        for (const o of [0.25, 0.75]) {
          const e = a + (o * PI * 2) / CABINS,
            f = a + (0.5 * PI * 2) / CABINS;
          beam(
            m,
            [s * 1.5, UP + sin(e) * r, cos(e) * r],
            [s * 1.5, UP + sin(f) * (r - 3), cos(f) * (r - 3)],
            0.16,
            0.16,
            MILK,
            0.1,
          );
        }
      });
      m.add(rod(2.6, 0.5, 28), CORAL, [s * 2.3, UP, 0], [0, 0, PI / 2]);
      m.add(star(2.3, 0.3), GOLD, [s * 2.7, UP, 0], [0, PI / 2, 0], 0.3);
    }
    round(CABINS, (a) => {
      for (const q of [r, r - 3])
        m.add(
          rod(0.16, 3, 6),
          MILK,
          [0, UP + sin(a) * q, cos(a) * q],
          [0, 0, PI / 2],
        );
    });
    m.add(rod(0.9, 7, 16), PLUM, [0, UP, 0], [0, 0, PI / 2]);
  },
  // Its lamps; every other one is in the second set.
  aBulbs(m, half) {
    const { r } = WHEEL;
    for (const s of [-1, 1]) {
      for (let k = half; k < 96; k += 2) {
        const a = (k / 96) * PI * 2;
        m.add(
          bulb,
          GAY[floor(k / 2) % 5],
          [s * 1.95, UP + sin(a) * r, cos(a) * r],
          null,
          1,
          0.42,
        );
      }
      round(CABINS, (a, k) => {
        for (let q = 4 + half; q < r - 1; q += 2)
          m.add(
            bulb,
            k % 2 ? BULB : GAY[floor(k / 2) % 5],
            [s * 1.95, UP + sin(a) * q, cos(a) * q],
            null,
            1,
            0.27,
          );
      });
    }
  },
  aCabin(m) {
    m.add(
      turned(
        [
          [0, -3.3],
          [0.8, -3.25],
          [1.3, -2.8],
          [1.4, -2.1],
          [1.32, -2.05],
        ],
        14,
      ).translate(0, UP, 0),
      0xffffff,
    );
    m.add(rod(1.24, 0.9, 14), 0xffe2a0, [0, UP - 1.6, 0], null, 0.9);
    m.add(
      turned(
        [
          [1.55, -1.16],
          [1.3, -0.8],
          [0.7, -0.45],
          [0, -0.35],
        ],
        14,
      ).translate(0, UP, 0),
      0xffffff,
    );
    round(6, (a) =>
      m.add(rod(0.07, 1, 5), MILK, [cos(a) * 1.3, UP - 1.6, sin(a) * 1.3]),
    );
    m.add(rod(0.1, 0.6, 6), 0xd0d4e0, [0, UP - 0.15, 0]);
  },
  // What holds it: four legs on pillars of stone, and the place to get on.
  aStand(m) {
    const { y: h } = WHEEL;
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) {
        const [x, z] = [s * 8, e * 16];
        m.add(box(2.8, 8, 3.2, 0.2), 0xe8dcf0, [x, 4, z]);
        m.add(box(3.1, 1, 3.5, 0.1), PLUM, [x, 0.5, z]);
        m.add(box(3.2, 0.5, 3.6, 0.1), CORAL, [x, 7.8, z]);
        for (const t of [2.4, 4.2, 6]) {
          m.add(box(2.86, 0.28, 3.26, 0), MINT, [x, t, z]);
          m.add(star(0.6, 0.1), SUN, [x, t + 0.9, z + e * 1.63], null, 0.8);
        }
        m.add(
          limb(
            [
              [x, 8, z, 1.05],
              [s * 6, h * 0.55, e * 7.6, 0.85],
              [s * 3.8, h, 0, 0.7],
            ],
            10,
          ),
          MILK,
        );
        for (let k = 1; k < 9; k++) {
          const t = k / 9;
          m.add(
            bulb,
            GAY[k % 5],
            [
              s * (8 - 4.2 * t + 1.1),
              8 + (h - 8) * t,
              e * 16 * (1 - t) + e * 0.2,
            ],
            null,
            1,
            0.34,
          );
        }
      }
      for (const t of [0.35, 0.62]) {
        const z = 16 * (1 - t) + 0.4,
          x = s * (8 - 4.2 * t);
        beam(m, [x, 8 + 28 * t, -z], [x, 8 + 28 * t, z], 0.6, 0.6, CORAL);
      }
      m.add(rod(1.7, 1.6, 20), PLUM, [s * 4.2, h, 0], [0, 0, PI / 2]);
    }
  },
  // ------------------------------------------------------------ the Comet
  // Two rails, a spine below, and a tie every 1.3 m; `part` of 3.
  aTrack(m, part) {
    const size = Math.ceil(N / 3);
    for (let i = part * size; i < min(N, (part + 1) * size); i++) {
      const j = (i + 1) % N,
        [a, b] = [TRACK[i], TRACK[j]],
        at = (p, n, o, h) => [p[0] + n[0] * o, p[1] + h, p[2] + n[1] * o],
        len = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      for (const s of [-1, 1])
        beam(
          m,
          at(a, across[i], s * 0.62, -0.1),
          at(b, across[j], s * 0.62, -0.1),
          0.17,
          0.17,
          MILK,
          0.15,
        );
      beam(
        m,
        at(a, across[i], 0, -0.72),
        at(b, across[j], 0, -0.72),
        0.36,
        0.36,
        CORAL,
        0.1,
      );
      const n = Math.round(len / 1.3);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n,
          p = a.map((v, q) => v + (b[q] - v) * t),
          w = across[i].map((v, q) => v + (across[j][q] - v) * t);
        for (const s of [-1, 1])
          beam(
            m,
            at(p, w, 0, -0.66),
            at(p, w, s * 0.62, -0.14),
            0.12,
            0.1,
            SUN,
          );
        if (k % 2)
          m.add(bulb, GAY[(i + k) % 5], at(p, w, 0, -1.02), null, 1, 0.17);
      }
    }
  },
  // Three cars, each with a star on its nose: 12 m along x, 1.8 m high.
  aTrain(m) {
    for (let k = 0; k < 3; k++) {
      const x = -3.9 + k * 3.9,
        c = [SKY, LILAC, CORAL][k];
      m.add(box(3.4, 0.9, 1.8, 0.25), c, [x, 0.7, 0]);
      m.add(box(3.3, 0.16, 1.86, 0), SUN, [x, 0.62, 0], null, 0.3);
      for (const o of [-0.8, 0.5]) {
        m.add(box(0.3, 1, 1.5, 0.1), 0x2a2240, [x + o, 1.4, 0]);
        m.add(box(0.7, 0.24, 1.5, 0.08), 0x2a2240, [x + o + 0.45, 1.06, 0]);
        m.add(
          new T.TorusGeometry(0.5, 0.06, 6, 12, PI),
          MILK,
          [x + o + 0.7, 1.2, 0],
          [0, PI / 2, 0],
        );
      }
      for (const o of [-1.1, 1.1])
        for (const s of [-1, 1])
          m.add(
            rod(0.28, 0.16, 12),
            INK,
            [x + o, 0.26, s * 0.8],
            [PI / 2, 0, 0],
          );
    }
    m.add(ball(0.9), CORAL, [5.5, 0.75, 0], null, 0.05, [1, 0.6, 1]);
    m.add(star(0.8, 0.2), SUN, [6.3, 0.9, 0], [0, PI / 2, 0], 0.8);
  },
  // ------------------------------------------------------------ rides
  aCarousel(m) {
    m.add(rod(8.2, 0.5, 36, 8), 0x8a4a9a, [0, 0.25, 0]);
    m.add(rod(8.3, 0.14, 36), SUN, [0, 0.5, 0], null, 0.3);
    m.add(rod(3, 5.4, 16), 0xffe6b8, [0, 3, 0], null, 0.3);
    round(16, (a, k) => {
      m.add(
        box(0.9, 3.4, 0.08, 0),
        k % 2 ? 0xbfe8ff : 0xff9ac0,
        [sin(a) * 3.02, 3, cos(a) * 3.02],
        [0, a, 0],
        0.75,
      );
      m.add(rod(0.1, 5.2, 8), GOLD, [sin(a) * 7.7, 3, cos(a) * 7.7], null, 0.2);
      for (let q = 0; q < 2; q++)
        m.add(
          bulb,
          BULB,
          [sin(a + q * 0.196) * 8.35, 5.15, cos(a + q * 0.196) * 8.35],
          null,
          1,
          0.16,
        );
      m.add(
        box(3.25, 1, 0.12, 0.03),
        k % 2 ? CORAL : MILK,
        [sin(a + 0.196) * 8, 5.5, cos(a + 0.196) * 8],
        [0, a + 0.196, 0],
        0.12,
      );
      m.add(
        star(0.36, 0.1),
        k % 2 ? MILK : SUN,
        [sin(a + 0.196) * 8.1, 5.5, cos(a + 0.196) * 8.1],
        [0, a + 0.196, 0],
        0.6,
      );
    });
    m.add(rod(8, 0.1, 32), 0x7a3a6a, [0, 5.1, 0]);
    canopy(m, 8.3, 6, 4.2, 20, CORAL, MILK);
    m.add(ball(0.6), GOLD, [0, 10.2, 0], null, 0.4);
    flag(m, 0, 10.4, 0, 2.4, SKY);
  },
  aHorses(m) {
    round(12, (a, k) => {
      const c = [MILK, 0xffb0d0, 0xa8d8ff, 0xffdc90][k % 4],
        trim = GAY[k % 5],
        r = k % 2 ? 6.4 : 4.8,
        y = UP + 1.9 + 0.35 * sin(k * 2.1),
        // Along the ring: forward is the way round.
        at = (f, h, o = 0) => [
          sin(a) * (r + o) + cos(a) * f,
          y + h,
          cos(a) * (r + o) - sin(a) * f,
        ],
        turn = [0, a, 0];
      m.add(ball(0.5), c, at(0, 0), turn, 0, [1.7, 0.85, 0.8]);
      m.add(
        limb(
          [
            [...at(0.55, 0.1), 0.32],
            [...at(0.9, 0.65), 0.24],
            [...at(1.02, 1), 0.2],
          ],
          7,
        ),
        c,
      );
      m.add(ball(0.24, 9), c, at(1.2, 1), turn, 0, [1.7, 0.95, 0.9]);
      m.add(ball(0.3, 8), trim, at(0.72, 0.72), turn, 0.1, [0.5, 1.6, 0.4]);
      m.add(ball(0.26, 8), trim, at(-0.95, 0), turn, 0.1, [0.7, 1.7, 0.6]);
      m.add(box(0.7, 0.16, 0.9, 0.05), trim, at(-0.05, 0.42), turn, 0.1);
      for (const [f, o, g] of [
        [0.55, -0.22, 0.3],
        [0.55, 0.22, -0.2],
        [-0.55, -0.22, -0.3],
        [-0.55, 0.22, 0.25],
      ])
        m.add(
          limb(
            [
              [...at(f, -0.2, o), 0.15],
              [...at(f + g, -0.6, o), 0.1],
              [...at(f + g * 0.6, -1.05, o), 0.09],
            ],
            5,
          ),
          c,
        );
      m.add(rod(0.05, 4.6, 6), GOLD, [sin(a) * r, UP + 2.8, cos(a) * r]);
    });
  },
  aMast(m) {
    m.add(rod(4, 0.9, 28, 3.6), 0x7a3a9a, [0, 0.45, 0]);
    m.add(rod(4.1, 0.16, 28), SUN, [0, 0.84, 0], null, 0.3);
    for (let k = 0; k < 9; k++) {
      const y = 1.5 + k * 1.4;
      m.add(rod(1.25, 1.4, 16), k % 2 ? MILK : SKY, [0, y + 0.1, 0]);
      round(6, (a) =>
        m.add(
          bulb,
          GAY[k % 5],
          [sin(a + k * 0.5) * 1.32, y, cos(a + k * 0.5) * 1.32],
          null,
          1,
          0.17,
        ),
      );
    }
  },
  aChairs(m) {
    m.add(
      turned(
        [
          [1.3, UP - 0.9],
          [6.6, UP - 0.5],
          [7, UP + 0.3],
          [6.4, UP + 0.5],
        ],
        28,
      ),
      0x6a3a9a,
    );
    m.add(
      new T.TorusGeometry(7, 0.16, 6, 40),
      SUN,
      [0, UP + 0.3, 0],
      [PI / 2, 0, 0],
    );
    canopy(
      { add: (g, c, at, t, lit) => m.add(g, c, [0, UP, 0], t, lit) },
      6.7,
      0.5,
      3.4,
      18,
      SKY,
      MILK,
      0.12,
    );
    round(28, (a, k) =>
      m.add(
        bulb,
        k % 2 ? BULB : CORAL,
        [sin(a) * 7.15, UP - 0.1, cos(a) * 7.15],
        null,
        1,
        0.2,
      ),
    );
    round(14, (a, k) => {
      const at = (r, h, o = 0) => [
        sin(a) * r + cos(a) * o,
        UP + h,
        cos(a) * r - sin(a) * o,
      ];
      for (const o of [-0.3, 0.3])
        beam(m, at(6.5, -0.4, o), at(8.9, -5, o), 0.04, 0.04, 0xd8dcea);
      m.add(box(0.8, 0.14, 0.6, 0), GAY[k % 5], at(9, -5.05), [0, a, 0]);
      m.add(box(0.8, 0.8, 0.12, 0), GAY[k % 5], at(8.7, -4.6), [0, a, 0]);
    });
  },
  // ------------------------------------------------------- fun house, tent
  aFun(m) {
    const [x0, x1, z0, z1, top] = FUNHOUSE,
      [w, d] = [x1 - x0, z1 - z0];
    m.add(box(w, top, d, 0), 0x5a3a9a, [0, top / 2, 0]);
    // Diamonds all over it, and a cornice of bulbs.
    for (const [len, off, turn] of [
      [w, d / 2, 0],
      [w, d / 2, PI],
      [d, w / 2, PI / 2],
      [d, w / 2, -PI / 2],
    ]) {
      const on = (u, y, o) => [
        cos(turn) * u + sin(turn) * (off + o),
        y,
        -sin(turn) * u + cos(turn) * (off + o),
      ];
      const n = Math.round(len / 3);
      for (let k = 0; k < n; k++)
        for (let r = 0; r < 3; r++) {
          const u = ((k + 0.5) / n - 0.5) * len;
          m.add(
            box(1.86, 1.86, 0.1, 0),
            (k + r) % 2 ? 0x38b8b0 : 0xf06a9a,
            on(u, 1.5 + r * 3, 0.03),
            [0, turn, PI / 4, "YXZ"].slice(0, 3),
          );
        }
      m.add(box(len + 0.7, 0.5, 0.4, 0), SUN, on(0, top - 0.25, 0.14), [
        0,
        turn,
        0,
      ]);
      for (let u = -len / 2 + 0.4; u < len / 2; u += 1.05)
        m.add(bulb, BULB, on(u, top - 0.25, 0.42), null, 1, 0.17);
      m.add(box(len + 0.2, 0.5, 0.2, 0), 0x2a1a4a, on(0, 0.25, 0.06), [
        0,
        turn,
        0,
      ]);
      // Windows of odd shapes.
      if (turn)
        for (let k = 0; k < 3; k++) {
          const u = (k - 1) * len * 0.3,
            c = [0xffe08a, 0x9af0ff, 0xffa8d0][k];
          m.add(
            k % 2 ? star(1.7, 0.2) : rod(1.35, 0.2, 20),
            MILK,
            on(u, 5 + (k % 2) * 0.6, 0.12),
            k % 2 ? [0, turn, 0] : [PI / 2, 0, -turn],
          );
          m.add(
            k % 2 ? star(1.3, 0.2) : rod(1.05, 0.22, 20),
            c,
            on(u, 5 + (k % 2) * 0.6, 0.18),
            k % 2 ? [0, turn, 0] : [PI / 2, 0, -turn],
            0.95,
          );
        }
    }
    // The face: it looks north, and one goes in by its mouth.
    const z = d / 2;
    for (const s of [-1, 1]) {
      m.add(ball(2, 20), MILK, [s * 4.2, 6.5, z], null, 0.25, [1, 1.1, 0.5]);
      m.add(
        ball(1.1, 16),
        0x24c0d8,
        [s * 3.8, 6.3, z + 0.72],
        null,
        0.3,
        [1, 1.1, 0.35],
      );
      m.add(
        ball(0.6, 12),
        INK,
        [s * 3.7, 6.3, z + 1.02],
        null,
        0,
        [1, 1.1, 0.3],
      );
      m.add(ball(0.24, 8), 0xffffff, [s * 3.7 + 0.3, 6.75, z + 1.15], null, 1);
      m.add(
        pipe(
          [
            [s * 2.2, 8.7, z + 0.5],
            [s * 4, 9.5, z + 0.7],
            [s * 6, 8.5, z + 0.5],
          ],
          0.34,
          12,
          8,
        ),
        HOT,
        [0, 0, 0],
        null,
        0.15,
      );
      m.add(
        ball(1.1, 14),
        0xff9ab8,
        [s * 6.6, 4.3, z],
        null,
        0.1,
        [1, 0.75, 0.3],
      );
    }
    m.add(ball(1, 18), 0xff3a4a, [0, 5.3, z + 0.5], null, 0.3);
    m.add(ball(0.25, 8), 0xffffff, [0.35, 5.7, z + 1.3], null, 1);
    m.add(
      new T.TorusGeometry(3.1, 0.55, 10, 26, PI),
      CORAL,
      [0, 0.3, z + 0.05],
      null,
      0.15,
      [1, 1.15, 0.7],
    );
    m.add(
      new T.CircleGeometry(2.9, 24, 0, PI),
      0xffb35a,
      [0, 0.1, z + 0.12],
      null,
      0.9,
      [1, 1.2, 1],
    );
    m.add(
      new T.CircleGeometry(1.7, 20, 0, PI),
      0x3a1030,
      [0, 0, z + 0.16],
      null,
      0,
      [1, 1.5, 1],
    );
    for (let k = -2; k <= 2; k++)
      m.add(
        box(0.72, 0.9, 0.24, 0.08),
        0xffffff,
        [k * 0.84, 3.1 - abs(k) * 0.34, z + 0.24],
        null,
        0.2,
      );
    // Its hat, in two storeys of stripes.
    for (const [r, y0, y1, a, b, o] of [
      [6, top, 12.6, CORAL, MILK, 0],
      [4, 12.6, 16.4, SKY, MILK, 0],
    ]) {
      const n = Math.round(r * 1.5);
      for (let k = 0; k < n; k++) {
        const u = ((k + 0.5) / n - 0.5) * r * 2;
        for (const s of [-1, 1]) {
          m.add(
            box((r * 2) / n, y1 - y0, 0.12, 0),
            k % 2 ? a : b,
            [u, (y0 + y1) / 2, s * r + o],
            null,
            0.06,
          );
          m.add(
            box(0.12, y1 - y0, (r * 2) / n, 0),
            k % 2 ? a : b,
            [s * r, (y0 + y1) / 2, u],
            null,
            0.06,
          );
        }
      }
      m.add(box(r * 2 + 0.9, 0.3, r * 2 + 0.9, 0.05), SUN, [0, y1 - 0.13, 0]);
      for (let k = 0; k < 8; k++)
        for (const s of [-1, 1]) {
          const u = (k / 7 - 0.5) * r * 2;
          m.add(bulb, BULB, [u, y1 - 0.13, s * (r + 0.5)], null, 1, 0.17);
          m.add(bulb, BULB, [s * (r + 0.5), y1 - 0.13, u], null, 1, 0.17);
        }
    }
    flag(m, 3, 16.4, -3, 4, CORAL);
    flag(m, -3, 16.4, -3, 3.4, SUN);
  },
  aTent(m) {
    const { half, z0, z1, top } = TENT,
      long = z1 - z0,
      n = 15;
    for (let k = 0; k < n; k++) {
      const a = -long / 2 + (k * long) / n,
        b = a + long / n,
        c = k % 2 ? MILK : CORAL;
      for (const s of [-1, 1]) {
        m.add(
          poly(
            [s * half, 0.02, a],
            [s * half, 0.02, b],
            [0, top, b],
            [0, top, a],
          ),
          c,
          [0, 0, 0],
          null,
          0.12,
        );
        // A band of blue half way up, and a seam.
        const at = (h, z) => [s * half * (1 - h / top) + s * 0.03, h + 0.03, z];
        m.add(
          poly(at(6.1, a), at(6.1, b), at(7, b), at(7, a)),
          k % 2 ? SKY : SUN,
          [0, 0, 0],
          null,
          0.15,
        );
        beam(m, at(0, a), at(top, a), 0.1, 0.06, 0xd8406a);
      }
    }
    for (const s of [-1, 1]) {
      const z = (s * long) / 2 + s * 0.02;
      for (let k = 0; k < 13; k++) {
        const a = -half + k * 2,
          h = (x) => top * (1 - abs(x) / half),
          p = [
            [a, 0, z],
            [a + 2, 0, z],
            [a + 2, h(a + 2), z],
          ];
        if (a < 0 && a + 2 > 0) p.push([0, top, z]);
        p.push([a, h(a), z]);
        m.add(poly(...p), k % 2 ? MILK : CORAL, [0, 0, 0], null, 0.12);
      }
      // The way in, with light behind it.
      m.add(
        new T.CircleGeometry(2.7, 20, 0, PI),
        0xffd27a,
        [0, 0, z + s * 0.05],
        [0, s < 0 ? PI : 0, 0],
        0.95,
        [1, 1.5, 1],
      );
      for (const e of [-1, 1]) {
        m.add(
          poly(
            [0, 4.5, z + s * 0.12],
            [e * 3.1, 4.2, z + s * 0.12],
            [e * 3.3, 0, z + s * 0.16],
            [e * 2, 0, z + s * 0.2],
            [e * 1.6, 2.2, z + s * 0.3],
          ),
          SKY,
          [0, 0, 0],
          null,
          0.1,
        );
      }
      m.add(star(1, 0.2), SUN, [0, 6.2, z + s * 0.15], null, 0.9);
      for (let k = 0; k < 11; k++) {
        const t = k / 10;
        for (const e of [-1, 1])
          m.add(
            bulb,
            GAY[k % 5],
            [e * half * (1 - t), top * t + 0.15, z],
            null,
            1,
            0.2,
          );
      }
      flag(m, 0, top, s * (long / 2 - 0.4), 4, s < 0 ? SUN : SKY);
    }
    flag(m, 0, top, 0, 5, MINT);
    beam(
      m,
      [0, top + 0.02, -long / 2],
      [0, top + 0.02, long / 2],
      0.34,
      0.2,
      SUN,
    );
  },
  // A little tent on a roof.
  aCap(m, a, b) {
    for (let k = 0; k < 8; k++)
      for (const s of [-1, 1]) {
        m.add(box(0.5, 1.7, 0.1, 0), k % 2 ? a : b, [
          -1.75 + k * 0.5,
          0.85,
          s * 1.96,
        ]);
        m.add(box(0.1, 1.7, 0.5, 0), k % 2 ? a : b, [
          s * 1.96,
          0.85,
          -1.75 + k * 0.5,
        ]);
      }
    canopy(m, 2.9, 1.9, 4.2, 12, a, b, 0.14);
    m.add(ball(0.24, 8), GOLD, [0, 6.1, 0], null, 0.5);
    flag(m, 0, 6.1, 0, 1.9, a);
    round(12, (t) =>
      m.add(bulb, BULB, [sin(t) * 2.95, 1.75, cos(t) * 2.95], null, 1, 0.13),
    );
  },
  // A booth 4.2 m wide that looks along +z. `form`: 0 prizes, 1 sweets, 2 rings.
  aBooth(m, color, form) {
    m.add(box(4.2, 1.1, 2.6, 0.06), color, [0, 0.55, -0.1]);
    for (let k = 0; k < 7; k++)
      m.add(box(0.3, 0.9, 0.06, 0), MILK, [-1.8 + k * 0.6, 0.55, 1.22]);
    m.add(box(4.4, 0.14, 0.7, 0.03), 0xf0c080, [0, 1.15, 1.05]);
    m.add(box(4.1, 2.2, 0.16, 0), PLUM, [0, 2.2, -1.35]);
    for (const s of [-1, 1]) {
      m.add(box(0.14, 2.2, 2.4, 0), color, [s * 2, 2.2, -0.2]);
      m.add(rod(0.09, 2.2, 8), MILK, [s * 2, 2.2, 1.3]);
    }
    // Its back is painted as well.
    for (let k = 0; k < 7; k++)
      m.add(box(0.3, 3.2, 0.05, 0), MILK, [-1.8 + k * 0.6, 1.65, -1.44]);
    m.add(rod(0.95, 0.06, 20), PLUM, [0, 1.8, -1.48], [PI / 2, 0, 0]);
    m.add(star(0.75, 0.08), SUN, [0, 1.8, -1.52], null, 0.3);
    // What is on show.
    for (let r = 0; r < 2; r++) {
      m.add(box(3.8, 0.08, 0.5, 0), 0xf0c080, [0, 1.55 + r * 0.75, -1.05]);
      for (let k = 0; k < 6; k++) {
        const x = -1.6 + k * 0.64,
          y = 1.6 + r * 0.75,
          c = GAY[(k * 2 + r + form) % 5];
        if (form === 0) {
          m.add(ball(0.24, 7), c, [x, y + 0.22, -1], null, 0.15);
          m.add(ball(0.17, 6), c, [x, y + 0.5, -0.98], null, 0.15);
          for (const e of [-1, 1])
            m.add(bulb, c, [x + e * 0.13, y + 0.64, -1], null, 0.15, 0.08);
        } else if (form === 1) {
          m.add(rod(0.16, 0.42, 9, 0.2), c, [x, y + 0.22, -1], null, 0.15);
          m.add(ball(0.24, 8), 0xfff0f6, [x, y + 0.52, -1], null, 0.25);
        } else {
          m.add(rod(0.1, 0.46, 8, 0.05), c, [x, y + 0.24, -1], null, 0.15);
          m.add(
            new T.TorusGeometry(0.17, 0.04, 5, 10),
            SUN,
            [x, y + 0.1, -1],
            [PI / 2, 0, 0],
            0.2,
          );
        }
      }
    }
    // Awning, edge, board and bulbs.
    for (let k = 0; k < 9; k++) {
      const x = -2.1 + (k + 0.5) * (4.2 / 9),
        c = k % 2 ? MILK : color;
      m.add(box(4.2 / 9, 0.08, 3.5, 0), c, [x, 3.45, 0.15], [0.16, 0, 0], 0.12);
      m.add(rod(0.233, 0.06, 10), c, [x, 3.0, 1.88], [PI / 2, 0, 0], 0.12);
      m.add(bulb, BULB, [x, 3.3, 1.95], null, 1, 0.09);
    }
    m.add(box(3.2, 0.9, 0.16, 0.05), PLUM, [0, 4.1, 0.9]);
    m.add(box(3, 0.7, 0.18, 0), color, [0, 4.1, 0.92], null, 0.55);
    for (const x of [-1, 0, 1])
      m.add(star(0.28, 0.1), MILK, [x, 4.1, 1.05], null, 1);
    m.add(box(3.9, 0.06, 0.2, 0), BULB, [0, 3.2, 0.2], null, 1);
  },
  // ------------------------------------------------------------ big figures
  aPlinth(m, r, color) {
    m.add(box(r * 2, 0.9, r * 2, 0.15), 0x6a4a8a, [0, 0.45, 0]);
    m.add(box(r * 2 + 0.1, 0.16, r * 2 + 0.1, 0), SUN, [0, 0.82, 0], null, 0.3);
    for (const s of [-1, 1])
      for (let k = 0; k < 5; k++) {
        const u = (k / 4 - 0.5) * (r * 2 - 0.5);
        m.add(bulb, color, [u, 0.4, s * (r + 0.06)], null, 1, 0.16);
        m.add(bulb, color, [s * (r + 0.06), 0.4, u], null, 1, 0.16);
      }
  },
  // Momo, with a balloon.
  aAxolotl(m) {
    const P = 0xff9ec2,
      D = 0xf0588e;
    m.add(ball(1.6, 20), P, [0, 2.3, 0], null, 0.06, [1, 1.05, 0.95]);
    m.add(ball(1.1, 16), 0xffe2ea, [0, 2.2, 0.75], null, 0.08, [1, 1.1, 0.8]);
    m.add(ball(1.9, 22), P, [0, 4.9, 0.1], null, 0.06, [1.25, 0.9, 1]);
    for (const s of [-1, 1]) {
      // Three feathers on each side of the head.
      for (const [t, l] of [
        [0.75, 1.9],
        [0.2, 2.1],
        [-0.35, 1.7],
      ]) {
        const a = [s * 2, 5 + t * 0.6, -0.2],
          b = [s * (2 + cos(t) * l), 5 + t * 0.6 + sin(t) * l, -0.5];
        m.add(
          limb(
            [
              [...a, 0.36],
              [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.15, -0.3, 0.27],
              [...b, 0.1],
            ],
            7,
          ),
          D,
          [0, 0, 0],
          null,
          0.1,
        );
        for (let k = 1; k < 5; k++)
          m.add(
            ball(0.22, 7),
            0xff7aa8,
            a.map((v, i) => v + ((b[i] - v) * k) / 4.6 + (i === 1 ? 0.24 : 0)),
            null,
            0.1,
          );
      }
      m.add(ball(0.3, 12), INK, [s * 1.15, 5, 1.72]);
      m.add(ball(0.1, 6), 0xffffff, [s * 1.15 + 0.1, 5.14, 1.98], null, 1);
      m.add(
        ball(0.34, 10),
        D,
        [s * 1.6, 4.45, 1.55],
        null,
        0.15,
        [1, 0.6, 0.4],
      );
      m.add(
        limb([
          [s * 1.2, 2.9, 0.5, 0.42],
          [s * 1.9, s > 0 ? 3.5 : 2.2, 1, 0.34],
          [s * 2.1, s > 0 ? 4 : 1.9, 1.4, 0.28],
        ]),
        P,
      );
      m.add(ball(0.6, 12), P, [s * 0.9, 1.15, 0.7], null, 0, [1, 0.6, 1.4]);
    }
    m.add(
      pipe(
        [
          [-0.5, 4.5, 1.86],
          [0, 4.28, 1.96],
          [0.5, 4.5, 1.86],
        ],
        0.07,
        10,
        6,
      ),
      0x8a2a4a,
    );
    m.add(
      limb([
        [0, 1.7, -1.1, 0.7],
        [0.3, 1.3, -2, 0.45],
        [1, 1.6, -2.4, 0.12],
      ]),
      P,
    );
    m.add(rod(0.03, 2.6, 5), MILK, [2.1, 5.2, 1.4]);
    m.add(ball(0.75, 16), SKY, [2.1, 7, 1.4], null, 0.3, [1, 1.15, 1]);
  },
  // Gelo, whose house is a cone of ice.
  aSnail(m) {
    const S = 0xffe0a0;
    m.add(
      limb(
        [
          [-3, 1.1, 0, 0.2],
          [-1.6, 1.4, 0, 0.75],
          [0.6, 1.5, 0, 0.95],
          [2, 2, 0, 0.85],
          [2.5, 3.4, 0, 0.7],
          [2.55, 4.1, 0, 0.5],
        ],
        14,
      ),
      S,
      [0, 0, 0],
      null,
      0.05,
      [1, 1, 1.3],
    );
    m.add(ball(1, 16), S, [2.5, 4.2, 0], null, 0.05);
    for (const s of [-1, 1]) {
      m.add(
        limb([
          [2.5, 4.8, s * 0.4, 0.16],
          [2.7, 5.9, s * 0.7, 0.12],
        ]),
        S,
      );
      m.add(ball(0.36, 12), 0xffffff, [2.72, 6.1, s * 0.72], null, 0.2);
      m.add(ball(0.19, 8), INK, [3, 6.14, s * 0.74]);
      m.add(ball(0.24, 8), 0xff8a8a, [3.2, 4, s * 0.55], null, 0.15);
    }
    m.add(
      new T.TorusGeometry(0.35, 0.06, 5, 10, PI),
      0x8a4a3a,
      [3.44, 4, 0],
      [0, PI / 2, PI],
    );
    // Three scoops, a wafer and a cherry.
    for (const [y, r, c] of [
      [3, 2.1, 0xff8fb8],
      [4.6, 1.7, 0xfff2d8],
      [5.9, 1.25, 0x8fe0c8],
    ]) {
      m.add(ball(r, 20), c, [-0.6, y, 0], null, 0.08, [1, 0.8, 1]);
      round(9, (a) =>
        m.add(
          ball(r * 0.27, 8),
          c,
          [-0.6 + cos(a) * r * 0.86, y - r * 0.42, sin(a) * r * 0.86],
          null,
          0.08,
        ),
      );
      round(7, (a, k) =>
        m.add(
          box(0.34, 0.1, 0.1, 0),
          GAY[k % 5],
          [-0.6 + cos(a * 1.7) * r * 0.8, y + r * 0.5, sin(a * 1.7) * r * 0.8],
          [a, a, 0.5],
          0.3,
        ),
      );
    }
    m.add(ball(0.42, 12), 0xe8203a, [-0.6, 7.05, 0], null, 0.25);
    m.add(rod(0.36, 2.2, 10), 0xd89a52, [-1.7, 6.5, 0.5], [0, 0, 0.5]);
  },
  // Umi, who blows a fountain of stars.
  aWhale(m) {
    const B = 0x3f8ae8;
    m.add(ball(3, 26), B, [0.1, 3.3, 0], null, 0.05, [1.08, 0.82, 0.95]);
    m.add(
      ball(2.8, 22),
      0xe8f4ff,
      [0.5, 2.7, 0],
      null,
      0.08,
      [1.02, 0.7, 0.93],
    );
    for (let k = -3; k <= 3; k++)
      m.add(
        pipe(
          [
            [3.2, 2.6, k * 0.5],
            [2.2, 1.35, k * 0.6],
            [0.6, 0.95, k * 0.62],
          ],
          0.06,
          8,
          4,
        ),
        0x9ac0e8,
      );
    for (const s of [-1, 1]) {
      m.add(ball(0.42, 12), 0xffffff, [2.3, 3.9, s * 2.05], null, 0.2);
      m.add(ball(0.27, 10), INK, [2.52, 3.9, s * 2.24]);
      m.add(ball(0.09, 6), 0xffffff, [2.66, 4.05, s * 2.42], null, 1);
      m.add(
        ball(0.45, 10),
        0xff9ab0,
        [2.7, 3.1, s * 1.75],
        null,
        0.15,
        [1, 0.6, 0.6],
      );
      m.add(
        ball(1, 12),
        0x2f70d0,
        [0.2, 2.2, s * 2.9],
        [s * 0.6, 0.4, 0],
        0,
        [0.8, 0.25, 1.1],
      );
      m.add(
        ball(1, 12),
        0x2f70d0,
        [-3.4, 5.4, s * 0.9],
        [s * -0.5, s * 0.5, 0.3],
        0,
        [0.7, 0.25, 1.15],
      );
    }
    m.add(
      limb([
        [-2, 3.3, 0, 1.6],
        [-3, 4, 0, 0.9],
        [-3.3, 5.3, 0, 0.45],
      ]),
      B,
    );
    m.add(rod(0.12, 1.4, 8), 0xbfe8ff, [0.2, 6.3, 0], null, 0.9);
    round(5, (a, k) => {
      m.add(
        pipe(
          [
            [0.2, 6.9, 0],
            [0.2 + cos(a) * 0.8, 7.5, sin(a) * 0.8],
            [0.2 + cos(a) * 1.5, 6.9, sin(a) * 1.5],
          ],
          0.09,
          8,
          5,
        ),
        0xbfe8ff,
        [0, 0, 0],
        null,
        0.9,
      );
      m.add(
        star(0.36, 0.12),
        GAY[k],
        [0.2 + cos(a) * 1.6, 6.7, sin(a) * 1.6],
        [0, a, 0],
        0.9,
      );
    });
  },
  // ------------------------------------------------------------ small things
  // A lamp with a star and three globes, 5.6 m high.
  aLamp(m, color) {
    m.add(rod(0.34, 0.5, 12, 0.24), PLUM, [0, 0.25, 0]);
    for (let k = 0; k < 9; k++)
      m.add(rod(0.11, 0.5, 10), k % 2 ? color : MILK, [0, 0.72 + k * 0.5, 0]);
    round(3, (a, k) => {
      m.add(
        pipe(
          [
            [0, 4.6, 0],
            [sin(a) * 0.5, 4.5, cos(a) * 0.5],
            [sin(a) * 0.75, 4.8, cos(a) * 0.75],
          ],
          0.05,
          8,
          5,
        ),
        GOLD,
      );
      m.add(
        ball(0.27, 12),
        [0xfff0c0, 0xffc8d8, 0xc8f0ff][k],
        [sin(a) * 0.75, 5.05, cos(a) * 0.75],
        null,
        1,
      );
    });
    m.add(star(0.5, 0.16), SUN, [0, 5.7, 0], null, 0.9);
  },
  aBalloons(m) {
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4,
        r = 0.24 * Math.sqrt(k) + 0.05,
        y = 3.4 + ((k * 7) % 5) * 0.28;
      beam(
        m,
        [0, 1.1, 0],
        [cos(a) * r, y - 0.4, sin(a) * r],
        0.015,
        0.015,
        MILK,
      );
      m.add(
        ball(0.36, 10),
        GAY[k % 5],
        [cos(a) * r * 1.3, y, sin(a) * r * 1.3],
        null,
        0.3,
        [1, 1.18, 1],
      );
    }
    m.add(box(0.5, 1, 0.5, 0.06), CORAL, [0, 0.5, 0]);
    m.add(box(0.56, 0.1, 0.56, 0), SUN, [0, 1, 0]);
  },
  // A cart with popcorn under glass.
  aCart(m, color) {
    m.add(box(1.9, 0.9, 1.1, 0.08), color, [0, 1.05, 0]);
    m.add(box(1.6, 1.1, 0.9, 0), 0xfff0b8, [0, 2.05, 0], null, 0.85);
    for (let k = 0; k < 18; k++)
      m.add(
        ball(0.15, 6),
        k % 3 ? 0xfff8e0 : 0xffe08a,
        [-0.7 + (k % 6) * 0.28, 1.62 + floor(k / 6) * 0.14, 0.47],
        null,
        0.5,
      );
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        m.add(box(0.1, 1.2, 0.1, 0), SUN, [x * 0.82, 2.1, z * 0.48]);
    canopy(
      { add: (g, c, at, t, lit) => m.add(g, c, [0, 0, 0], t, lit) },
      1.4,
      2.95,
      0.9,
      12,
      color,
      MILK,
    );
    for (const s of [-1, 1]) {
      m.add(new T.TorusGeometry(0.5, 0.06, 6, 18), SUN, [-0.3, 0.55, s * 0.64]);
      round(6, (a) =>
        m.add(rod(0.025, 0.96, 4), SUN, [-0.3, 0.55, s * 0.64], [0, 0, a / 2]),
      );
    }
    beam(m, [0.9, 1.2, 0], [1.7, 1.45, 0], 0.5, 0.08, MILK);
  },
  // A boat like a strawberry, to pedal about in.
  aBoat(m, color) {
    m.add(
      turned(
        [
          [0, 0],
          [1.1, 0.05],
          [1.6, 0.45],
          [1.66, 0.8],
          [1.45, 0.82],
          [1.3, 0.5],
          [0, 0.45],
        ],
        20,
      ),
      MILK,
    );
    m.add(
      new T.TorusGeometry(1.64, 0.12, 6, 24),
      color,
      [0, 0.66, 0],
      [PI / 2, 0, 0],
    );
    for (const s of [-1, 1])
      m.add(rod(0.07, 1.4, 6), MILK, [s * 1.1, 1.4, -0.3]);
    m.add(ball(1.5, 18), color, [0, 2, 0], null, 0.08, [1, 0.62, 1]);
    for (let k = 0; k < 14; k++) {
      const a = k * 2.4,
        h = 0.15 + (k / 14) * 0.7,
        q = Math.sqrt(1 - h * h) * 1.5;
      m.add(
        ball(0.09, 6),
        SUN,
        [cos(a) * q, 2 + h * 0.95, sin(a) * q],
        null,
        0.3,
      );
    }
    round(6, (a) =>
      m.add(
        ball(0.5, 8),
        0x4fb05a,
        [cos(a) * 0.5, 2.92, sin(a) * 0.5],
        [0, -a, -0.25],
        0.05,
        [1, 0.2, 0.45],
      ),
    );
  },
  // All that is made of planks: decks, ramps, the station.
  aPlanks(m, boxes, wedges) {
    const tones = [0xc08a5c, 0xb07a50, 0xcc9a6a, 0xa87048];
    for (const b of boxes) {
      if (b.kind !== "aDeck" && b.kind !== "aStation") continue;
      const long = b.hx > b.hz ? "x" : "z",
        len = (long === "x" ? b.hx : b.hz) * 2,
        wide = (long === "x" ? b.hz : b.hx) * 2,
        n = Math.round(len / 0.62);
      m.add(box(b.hx * 2 - 0.3, b.top - 0.1, b.hz * 2 - 0.3, 0), 0x5a3a4a, [
        b.x,
        b.top / 2 - 0.05,
        b.z,
      ]);
      for (let k = 0; k < n; k++) {
        const u = ((k + 0.5) / n - 0.5) * len;
        m.add(
          long === "x"
            ? box(len / n - 0.05, 0.14, wide + 0.2, 0)
            : box(wide + 0.2, 0.14, len / n - 0.05, 0),
          tones[(k * 7 + (k >> 2)) % 4],
          long === "x"
            ? [b.x + u, b.top - 0.07, b.z]
            : [b.x, b.top - 0.07, b.z + u],
        );
      }
      // Posts, and a lit board along both sides.
      for (const s of [-1, 1]) {
        const o = (s * wide) / 2;
        m.add(
          long === "x" ? box(len, 0.3, 0.12, 0) : box(0.12, 0.3, len, 0),
          b.kind === "aDeck" ? MINT : CORAL,
          long === "x"
            ? [b.x, b.top - 0.32, b.z + o]
            : [b.x + o, b.top - 0.32, b.z],
          null,
          0.25,
        );
        for (let u = -len / 2 + 0.6; u < len / 2; u += 3)
          m.add(
            rod(0.17, b.top, 8),
            0x7a4a3a,
            long === "x"
              ? [b.x + u, b.top / 2 - 0.1, b.z + o]
              : [b.x + o, b.top / 2 - 0.1, b.z + u],
          );
      }
    }
    for (const w of wedges) {
      if (w.kind !== "aRamp") continue;
      const x = w.axis === "x",
        half = x ? w.hx : w.hz,
        side = x ? w.hz : w.hx,
        n = Math.round((half * 2) / 0.62),
        tilt = atan2(w.top, half * 2) * w.s;
      for (let k = 0; k < n; k++) {
        const u = ((k + 0.5) / n - 0.5) * half * 2,
          y = (w.top * (u * w.s + half)) / (2 * half);
        m.add(
          x
            ? box((half * 2) / n - 0.05, 0.12, side * 2, 0)
            : box(side * 2, 0.12, (half * 2) / n - 0.05, 0),
          k % 4 === 1 ? SUN : tones[(k * 7) % 4],
          x ? [w.x + u, y - 0.05, w.z] : [w.x, y - 0.05, w.z + u],
          x ? [0, 0, tilt] : [-tilt, 0, 0],
        );
      }
      for (const s of [-1, 1]) {
        const at = (u, y) =>
          x ? [w.x + u, y, w.z + s * side] : [w.x + s * side, y, w.z + u];
        m.add(
          poly(
            at(-half * w.s, 0),
            at(half * w.s, 0),
            at(half * w.s, w.top - 0.02),
          ),
          CORAL,
        );
      }
    }
  },
});

// ------------------------------------------------------------------ signs
const WORDS = [
    ["アルカディア", "ARCADIA", "#ff3f7a", "#fff6d8"],
    ["びっくり館", "FUN HOUSE", "#3a1f7a", "#7ff4e0"],
    ["大天幕", "BIG TOP", "#d8324a", "#fff0c0"],
    ["彗星号", "THE COMET", "#1f3f9a", "#ffd84a"],
    ["大観覧車", "SKY WHEEL", "#1a8a8a", "#fff6d8"],
    ["回転木馬", "CAROUSEL", "#b83a8a", "#fff0c0"],
  ],
  words = () =>
    paint(
      1024,
      512,
      (g) =>
        WORDS.forEach(([ja, en, back, ink], i) => {
          const [x, y] = [(i % 2) * 512, floor(i / 2) * 170];
          g.fillStyle = back;
          g.fillRect(x, y, 512, 170);
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillStyle = ink;
          for (let k = 0; k < 20; k++)
            for (const h of [11, 159]) {
              g.beginPath();
              g.arc(x + 13 + k * 25.6, y + h, 5, 0, 7);
              g.fill();
            }
          g.shadowColor = ink;
          g.shadowBlur = 16;
          g.font = "italic 900 86px " + FONT;
          g.fillText(en, x + 256, y + (kana() ? 68 : 86), 470);
          g.shadowBlur = 0;
          if (kana()) {
            g.font = fontOf(36);
            g.fillText(say(ja, en), x + 256, y + 127, 440);
          }
        }),
      false,
    );

export default {
  kinds: [
    "aPost",
    "aArch",
    "aStrut",
    "aStation",
    "aRamp",
    "aRoof",
    "aPole",
    "aTrain",
    "aCap",
    "aDeck",
    "aKerb",
    "aPylon",
    "aBoat",
    "aCarousel",
    "aFoot",
    "aMast",
    "aFun",
    "aHat",
    "aTent",
    "aBooth",
    "aStatue",
  ],
  ground(pen) {
    const on = layers(pen),
      rays = (x, z, r, n, a, b, k = 3) => {
        for (let i = 0; i < n; i++) {
          const [s, e] = [(i / n) * PI * 2, ((i + 1) / n) * PI * 2];
          on(k).shape(
            i % 2 ? a : b,
            [x, z],
            [x + sin(s) * r, z + cos(s) * r],
            [x + sin(e) * r, z + cos(e) * r],
          );
        }
      },
      checks = (x0, x1, z0, z1, a, b, d = 3) => {
        on(2).rect(a, x0, x1, z0, z1);
        for (let x = x0, i = 0; x < x1 - 0.1; x += d, i++)
          for (let z = z0 + (i % 2) * d; z < z1 - 0.1; z += d * 2)
            on(3).rect(b, x, min(x1, x + d), z, min(z1, z + d));
      };
    for (const s of [-1, 1]) {
      const lot = (c, x0, x1, a, b) =>
        on(0).rect(c, x0, x1, min(s * a, s * b), max(s * a, s * b));
      lot(s > 0 ? "#8f6fa8" : "#b86a72", 148, 346, 10.6, 130);
      // The edge of the avenue, striped like a sweet.
      for (let x = 148; x < 346; x += 2)
        on(1).rect(
          (x / 2) % 2 ? "#ff7a90" : "#fff0dc",
          x,
          x + 2,
          min(s * 9.2, s * 10.6),
          max(s * 9.2, s * 10.6),
        );
    }
    // Paving in big diamonds, every third one a little lighter.
    for (const s of [-1, 1])
      for (let i = 0; i < 33; i++)
        for (let j = 0; j < 40; j++) {
          if ((i + j) % 2 || (i * 2 + j) % 3) continue;
          const [x, z] = [151 + i * 6, s * (14 + j * 2.9)];
          on(1).shape(
            s > 0 ? "#9f80b8" : "#c87c80",
            [x - 5.6, z],
            [x, z - 2.6],
            [x + 5.6, z],
            [x, z + 2.6],
          );
        }
    // Painted stars here and there.
    for (let i = 0; i < 44; i++) {
      const x = 181 + ((i * 53) % 132),
        z = (i % 2 ? 1 : -1) * (26 + ((i * 37) % 92)),
        r = 1 + (i % 3) * 0.5,
        c =
          z > 0
            ? ["#ffd27a", "#f6b0d0", "#9ae0e0"]
            : ["#ffd27a", "#ffe8d0", "#8ab0f0"];
      for (let k = 0; k < 5; k++) {
        const at = (t, q) => [x + sin(t + i) * q, z + cos(t + i) * q],
          a = (k / 5) * PI * 2;
        on(1).shape(
          c[i % 3],
          [x, z],
          at(a - PI / 5, r * 0.48),
          at(a, r),
          at(a + PI / 5, r * 0.48),
        );
      }
    }
    // Ways that lead to the rides.
    on(2).rect("#f4e2c8", 199, 226, 56, 61);
    on(2).rect("#f4e2c8", 199, 236, 108, 112);
    on(2).rect("#f4e2c8", 293, 312, 58, 64);
    rays(218, 110, 7, 16, "#ffc86a", "#7a5ab0");
    rays(304, 104, 5.5, 14, "#7ad8c8", "#fff0dc");
    rays(214, -48, 5.5, 14, "#ffc86a", "#fff0dc");
    rays(300, -36, 6, 16, "#7ab8f0", "#fff0dc");
    // North: a checkered lane past the arcades, the basin, planks of stone.
    checks(167, 176, 12, 124, "#f4e2c8", "#4fb0a8");
    checks(148.4, 151.6, 26, 122, "#f4e2c8", "#e87a94", 1.6);
    checks(316, 329, 11, 128, "#f0d8c0", "#a884d0", 3.25);
    checks(244, 286, 11, 31, "#f4e2c8", "#ff8f9a", 3);
    on(2).rect("#f8ecd8", 235.6, 293, 31, 97);
    on(3).rect("#1f9ab8", 236, 292, 32, 96);
    on(4).rect("#2fb4c8", 238.5, 289.5, 34.5, 93.5);
    for (const [x, z, r] of [
      [264, 62, 22],
      [264, 62, 16],
      [264, 62, 10],
      [246, 44, 5],
      [283, 88, 5],
      [284, 40, 3.6],
      [247, 84, 4],
    ])
      on(5).ring("#7fe0e4", x, z, r, 0.35);
    for (let i = 0; i < 46; i++)
      on(5).line(
        i % 3 ? "#a8f0ee" : "#ffd8a0",
        0.14,
        239 + ((i * 17) % 46),
        36 + ((i * 29) % 56),
        242 + ((i * 17) % 46),
        36 + ((i * 29) % 56),
      );
    rays(...CAROUSEL, 13, 24, "#ffd27a", "#f06a8a");
    on(4).ring("#fff4dc", ...CAROUSEL, 13, 0.5);
    rays(...SWINGS, 13.5, 20, "#7ac8f0", "#f4ecff");
    on(4).ring("#5a3a9a", ...SWINGS, 13.5, 0.5);
    rays(192, 17, 5.4, 16, "#ffd27a", "#fff4dc");
    // South: coral ground, a blue way through, a ring between house and tent.
    checks(167, 169.2, -124, -10.6, "#f4e2c8", "#5a7ad0", 1.1);
    checks(184.4, 186, -124, -58, "#f4e2c8", "#5a7ad0", 0.8);
    checks(316, 329, -128, -11, "#f0d8c0", "#e0a04a", 3.25);
    on(2).rect("#f0d0a8", 190, 300, -70, -55);
    rays(254, -82, 10.5, 20, "#5ac0d8", "#f4f0dc");
    on(4).ring("#3a2a7a", 254, -82, 10.5, 0.5);
    on(2).rect("#e8b878", 236, 288, -22, -10.6);
    for (let x = 238; x < 288; x += 4)
      on(3).line("#d0905a", 0.3, x, -21.6, x + 2, -11);
    on(2).rect("#f4e2c8", 168, 312, 117.6, 120.8);
    // Scattered confetti and stars.
    for (let i = 0; i < 150; i++) {
      const x = 150 + ((i * 47) % 194),
        z = (i % 2 ? 1 : -1) * (12 + ((i * 31) % 116));
      on(1).disc(
        ["#ffc23a", "#4fd0b0", "#3fa8f0", "#fff0dc", "#ff8fb0"][i % 5],
        x,
        z,
        0.16 + (i % 3) * 0.08,
        6,
      );
    }
    for (let x = 156; x < 340; x += 26) {
      on(5).ring("#ffd27a", x, -14, 0.01, 0.01);
    }
    on(7);
  },
  dress(kit, parts, { boxes, wedges }) {
    const { scene, solid, neon, pools } = kit,
      { street, halos } = parts,
      show = shower(scene),
      add = (name, x, y, z, ...how) => show(made(name, ...how), x, y, z);

    // ------------------------------------------------------------ the wheel
    const W = WHEEL,
      wheel = new T.Group(),
      within = shower(wheel);
    within(made("aFrame"), 0, -UP, 0);
    const sets = [0, 1].map((k) => {
      const g = made("aBulbs", k),
        m = new T.Mesh(
          g,
          new T.MeshBasicMaterial({ vertexColors: true, fog: false }),
        );
      m.position.y = -UP;
      wheel.add(m);
      return m.material;
    });
    wheel.position.set(W.x, W.y, W.z);
    scene.add(wheel);
    const cabins = new T.InstancedMesh(
        made("aCabin").translate(0, -UP, 0).scale(1.55, 1.55, 1.55),
        new T.MeshLambertMaterial({
          vertexColors: true,
          side: T.DoubleSide,
          emissive: 0x3a2a20,
        }),
        CABINS,
      ),
      put = new T.Matrix4(),
      turnCabins = (a) => {
        for (let k = 0; k < CABINS; k++) {
          const t = a + (k / CABINS) * PI * 2;
          put.makeTranslation(W.x, W.y - sin(t) * W.r, W.z + cos(t) * W.r);
          cabins.setMatrixAt(k, put);
        }
        cabins.instanceMatrix.needsUpdate = true;
      };
    for (let k = 0; k < CABINS; k++)
      cabins.setColorAt(k, new T.Color(GAY[k % 5]));
    turnCabins(0);
    cabins.frustumCulled = false;
    scene.add(cabins);
    add("aStand", W.x, 0, W.z);
    halos.add(0xffd27a, W.x, W.y, W.z, 30, 30, 1);
    for (const [y, z] of [
      [60, 62],
      [36, 86],
      [36, 38],
    ])
      halos.add(0xff8ab0, W.x, y, z, 14, 14, 1);

    // ------------------------------------------------------------ the Comet
    for (let k = 0; k < 3; k++) add("aTrack", 0, 0, 0, k);
    for (const [x, y, z] of STRUTS) {
      const h = y - 0.7;
      solid.add(MILK, x, h / 2, z, 0.56, h, 0.56);
      solid.add(PLUM, x, 0.3, z, 1, 0.6, 1);
      solid.add(CORAL, x, h - 0.1, z, 0.9, 0.3, 0.9);
      for (let q = 3; q < h - 1; q += 3)
        solid.add(SKY, x, q, z, 0.64, 0.4, 0.64);
      pools.add(0xffc890, x, 0.07, z, 3, 1, 3);
    }
    const [s0, s1, sz] = STATION,
      mid = (s0 + s1) / 2;
    for (const b of boxes) {
      if (b.kind === "aRoof") {
        solid.add(CORAL, b.x, 5.9, b.z, b.hx * 2, 0.5, b.hz * 2);
        for (let k = 0; k < 10; k++)
          solid.add(
            k % 2 ? MILK : CORAL,
            b.x - b.hx + ((k + 0.5) * b.hx) / 5,
            6.17,
            b.z,
            b.hx / 5,
            0.06,
            b.hz * 2 + 0.3,
          );
        for (const s of [-1, 1]) {
          solid.add(SUN, b.x, 5.9, b.z + s * b.hz, b.hx * 2 + 0.3, 0.64, 0.16);
          for (let u = -b.hx + 0.5; u < b.hx; u += 1.2)
            neon.add(
              BULB,
              b.x + u,
              5.9,
              b.z + s * (b.hz + 0.12),
              0.24,
              0.24,
              0.1,
            );
        }
        neon.add(0xffe8b0, b.x, 5.56, b.z, b.hx * 1.8, 0.06, 0.24);
      } else if (b.kind === "aPole")
        solid.add(MILK, b.x, 2.8, b.z, 0.4, 5.6, 0.4);
      else if (b.kind === "aTrain") street.put("aTrain", b.x, 6.2, b.z, PI);
      else if (b.kind === "aKerb") {
        solid.add(0xf8ecd8, b.x, 0.2, b.z, b.hx * 2, 0.4, b.hz * 2);
        solid.add(MINT, b.x, 0.38, b.z, b.hx * 2 + 0.1, 0.08, b.hz * 2 + 0.1);
      } else if (b.kind === "aBoat")
        street.put(
          "aBoat",
          b.x,
          0.02,
          b.z,
          b.x,
          1,
          [CORAL, LILAC, SKY][Math.round(b.x) % 3],
        );
    }
    pools.add(0xffd090, mid, 0.06, sz + 4, 16, 1, 7);
    halos.add(0xffc070, mid, 5, sz + 5, 20, 8, 1);

    // ------------------------------------------------- what else is large
    add("aPlanks", 0, 0, 0, boxes, wedges);
    add("aCarousel", CAROUSEL[0], 0, CAROUSEL[1]);
    const horses = add("aHorses", CAROUSEL[0], -UP, CAROUSEL[1]);
    add("aMast", SWINGS[0], 0, SWINGS[1]);
    const chairs = add("aChairs", SWINGS[0], 14 - UP, SWINGS[1]);
    const F = FUNHOUSE;
    add("aFun", (F[0] + F[1]) / 2, 0, (F[2] + F[3]) / 2);
    add("aTent", TENT.x, 0, (TENT.z0 + TENT.z1) / 2);
    halos.add(0xffb070, CAROUSEL[0], 4, CAROUSEL[1], 24, 12, 1);
    pools.add(0xffc080, ...[CAROUSEL[0], 0.07, CAROUSEL[1]], 14, 1, 14);
    halos.add(0xff8ac0, 234, 6, -70, 20, 12, 1);
    pools.add(0xff9ac0, 234, 0.07, -69, 9, 1, 6);
    CAPS.forEach(([x, z, y], i) =>
      street.put(
        "aCap",
        x,
        y,
        z,
        0,
        [0.77, 1, 0.77],
        [CORAL, SKY, LILAC, MINT][i % 4],
        MILK,
      ),
    );
    BOOTHS.forEach(([x, z, way], i) => {
      const yaw = { 1: 0, "-1": PI, 2: PI / 2, "-2": -PI / 2 }[way];
      street.put("aBooth", x, 0, z, yaw, 1, GAY[i % 5], i % 3);
      pools.add(
        0xffd090,
        x + sin(yaw) * 2.4,
        0.08,
        z + cos(yaw) * 2.4,
        3.6,
        1,
        3.6,
      );
    });
    STATUES.forEach(([who, x, z, r], i) => {
      const yaw = [-PI * 0.6, PI / 2, -PI / 2][i];
      street.put("aPlinth", x, 0, z, 0, 1, r, [0xffb0d0, BULB, 0xa0e8ff][i]);
      street.put(
        { axolotl: "aAxolotl", snail: "aSnail", whale: "aWhale" }[who],
        x,
        0.1,
        z,
        yaw,
      );
      halos.add([0xff9ac0, 0xffd08a, 0x8ac8ff][i], x, 4, z, 10, 10, 1);
    });

    // ------------------------------------------------- the arch, and boards
    const plates = new Quads(),
      plate = (i, b, side, y0, y1, w = FACE[side](b)[6]) => {
        const f = FACE[side](b),
          u = f[6] / 2,
          [px, py] = [(i % 2) / 2, 1 - ((floor(i / 2) + 1) * 170) / 512];
        sheet(plates, f, u - w / 2, u + w / 2, y0, y1, 0.12, [
          px + 0.002,
          py + 0.004,
          0.496,
          0.324,
        ]);
      };
    for (const b of boxes) {
      if (b.kind === "aPost") {
        for (let k = 0; k < 10; k++)
          solid.add(
            k % 2 ? MILK : CORAL,
            b.x,
            k + 0.5,
            b.z,
            b.hx * 2 + (k % 2) * 0.1,
            1,
            b.hz * 2 + (k % 2) * 0.1,
          );
        for (const s of [-1, 1])
          for (let k = 0; k < 9; k++)
            neon.add(GAY[k % 5], b.x + s * 1.3, 1 + k, b.z, 0.1, 0.36, 0.36);
        pools.add(0xffb0c0, b.x, 0.07, b.z, 6, 1, 6);
      } else if (b.kind === "aArch") {
        solid.add(PLUM, b.x, 12, b.z, b.hx * 2, 4, b.hz * 2);
        solid.add(SUN, b.x, 13.9, b.z, b.hx * 2 + 0.3, 0.3, b.hz * 2 + 0.4);
        solid.add(SUN, b.x, 10.1, b.z, b.hx * 2 + 0.3, 0.3, b.hz * 2 + 0.4);
        for (const side of "we") plate(0, b, side, 10.35, 13.65, 12);
        for (const s of [-1, 1])
          for (let k = -9; k <= 9; k++) {
            if (abs(k) < 5) continue;
            neon.add(
              GAY[(k + 9) % 5],
              b.x + s * 1.3,
              12 + (k % 2 ? 0.8 : -0.8),
              b.z + k * 1.42,
              0.1,
              0.7,
              0.7,
              new T.Quaternion().setFromEuler(new T.Euler(PI / 4, 0, 0)),
            );
          }
        for (let z = -13; z <= 13; z += 1.3)
          for (const y of [10.1, 13.9])
            for (const s of [-1, 1])
              neon.add(BULB, b.x + s * 1.38, y, z, 0.12, 0.26, 0.26);
        halos.add(0xff6a9a, b.x, 12, 0, 26, 14, 1);
      }
    }
    const board = (i, x, y, z, w, h, side) => {
      const wide = side === "n" || side === "s",
        b = { x, z, hx: wide ? w / 2 : 0.1, hz: wide ? 0.1 : w / 2 };
      solid.add(SUN, x, y, z, b.hx * 2 + 0.3, h + 0.3, b.hz * 2);
      plate(i, b, side, y - h / 2, y + h / 2);
    };
    board(1, 234, 10.8, -75.7, 9, 2.6, "n");
    board(2, TENT.x, 8.3, TENT.z1 + 0.1, 6, 1.5, "n");
    board(3, mid + 2, 7.1, sz + 6.4, 9, 2.2, "n");
    board(4, 264, 9.4, 48.5 - 2, 9, 2.4, "s");
    board(5, CAROUSEL[0], 7.4, CAROUSEL[1] - 7.3, 6, 1.6, "s");
    for (const s of [-1, 1])
      solid.add(MILK, 264 + s * 4.9, 9.4, 46.5, 3.6, 0.5, 0.5);
    plates.mesh(
      scene,
      new T.MeshBasicMaterial({
        map: words(),
        side: T.DoubleSide,
        fog: false,
      }),
    );

    // ------------------------------------------------------ strings of light
    const string = (x0, y0, z0, x1, y1, z1, sag = 1.4, flags = false) => {
      const n = Math.round(hypot(x1 - x0, z1 - z0) / (flags ? 0.95 : 1.15)),
        turn = new T.Quaternion().setFromAxisAngle(
          new T.Vector3(0, 1, 0),
          atan2(-(z1 - z0), x1 - x0),
        );
      for (let i = 1; i < n; i++) {
        const t = i / n,
          at = [
            x0 + (x1 - x0) * t,
            y0 + (y1 - y0) * t - 4 * sag * t * (1 - t),
            z0 + (z1 - z0) * t,
          ];
        flags
          ? solid.add(GAY[i % 5], ...at, 0.5, 0.62, 0.03, turn)
          : neon.add(i % 3 ? BULB : GAY[i % 5], ...at, 0.2, 0.26, 0.2);
      }
    };
    // Over the avenue, over the lanes between the arcades, along the pier.
    for (const x of [172, 188, 236, 252, 268, 284])
      string(x, 9.4, -12, x + 4, 9.4, 12, 1.8, x % 3 === 0);
    for (const z of [34, 50, 66, 82, 98, 114])
      string(166.2, 6, z, 176.5, 5.4, z + 3, 0.9, z % 4 === 2);
    for (const z of [-34, -50, -66, -82, -98, -114]) {
      string(166, 5.4, z, 170, 5.3, z, 0.4, z % 4 === 0);
      string(150, 5.4, z + 2, 152, 5.4, z + 2, 0.1);
    }
    for (const x of [227, 235])
      for (const z of [36, 48, 68, 80]) string(x, 6.4, z, x, 6.4, z + 12, 1);
    for (const z of [58.3, 65.7]) string(236, 6.4, z, 258, 6.4, z, 1.2);
    for (const [x, z] of [
      [326, -14],
      [326, -50],
      [326, -88],
      [326, 34],
      [326, 68],
      [326, 102],
    ])
      string(330, 5.3, z, 316.5, 5.4, z + 6, 1.2, z % 3 === 0);
    for (const a of [0, 1, 2, 3, 4, 5]) {
      const t = (a / 6) * PI * 2 + 0.3;
      string(
        CAROUSEL[0] + sin(t) * 7,
        7.5,
        CAROUSEL[1] + cos(t) * 7,
        CAROUSEL[0] + sin(t) * 13,
        5.2,
        CAROUSEL[1] + cos(t) * 13,
        0.5,
      );
    }

    // ------------------------------------------------- what stands about
    const open = (x, z, y = 0, r = 0.6) =>
      !collide({ x, y, z }, r).touch && abs(groundAt(x, z, y + 0.4) - y) < 0.1;
    const lamp = (x, z, y = 0) => {
      if (!open(x, z, y, 0.3)) return;
      street.put("aLamp", x, y, z, x + z, 1, GAY[abs(Math.round(x + z)) % 5]);
      pools.add(0xffd8a0, x, y + 0.08, z, 5, 1, 5);
      halos.add(0xffd0a0, x, y + 5.1, z, 4.6, 4.6, 1);
    };
    for (let x = 158; x < 344; x += 15)
      for (const s of [-1, 1]) lamp(x, s * 10.9);
    for (const x of [227, 235])
      for (const z of [36, 48, 56, 68, 80, 92]) lamp(x, z, 1.5);
    for (const z of [58.3, 65.7]) for (const x of [247, 257]) lamp(x, z, 1.5);
    for (const [x, z] of [
      [176.6, 44],
      [176.6, 72],
      [199, 40],
      [199, 78],
      [176, 108],
      [198, 112],
      [244, 30],
      [284, 30],
      [294, 40],
      [294, 88],
      [318, 30],
      [318, 84],
      [318, 118],
      [212, 118],
      [248, 118.4],
      [284, 118.4],
      [190, -62],
      [190, -84],
      [190, -108],
      [212, -60],
      [250, -58],
      [264, -62],
      [292, -66],
      [292, -98],
      [250, -98],
      [226, -98],
      [264, -98],
      [316, -34],
      [316, -66],
      [310, -116],
      [240, -118],
      [212, -116],
      [276, -118],
      [186, -16],
      [234, -16],
      [290, -16],
    ])
      lamp(x, z);
    for (const [x, z] of [
      [172, 27],
      [246, 27],
      [282, 27],
      [197, 90],
      [297, 78],
      [250, -71],
      [262, -72],
      [214, -94],
      [188, 11.5],
      [234, -12],
      [312, -78],
      [318, 50],
    ])
      if (open(x, z)) street.put("aBalloons", x, 0, z, x);
    [
      [250, 14],
      [278, 14],
      [173, 52],
      [199, 103],
      [190, -72],
      [252, -94],
      [294, 27],
      [318, 96],
      [312, -56],
    ].forEach(
      ([x, z], i) =>
        open(x, z) &&
        street.put("aCart", x, 0, z, x * 2, 1, [CORAL, SKY, MINT][i % 3]),
    );
    [
      [250, 24],
      [255, 28],
      [273, 28],
      [279, 23],
      [296, 46],
      [297, 84],
      [212, -64],
      [206, 112],
      [214, 34],
      [216, 44],
      [214, 54],
      [240, 104],
      [292, 106],
      [300, -40],
      [292, -42],
      [284, -38],
      [214, -38],
      [226, -40],
      [238, -38],
      [214, 107],
      [222, 107],
      [214, 113],
      [222, 113],
      [300, 104],
      [307, 101],
    ].forEach(
      ([x, z], i) =>
        open(x, z, 0, 1.4) &&
        street.put(
          "parasol",
          x,
          0,
          z,
          x,
          1,
          [CORAL, 0x2f9fd8, 0x8a5ae0, 0xf0a02a][i % 4],
        ),
    );
    for (const [x, z, yaw] of [
      [224.6, 40, -PI / 2],
      [224.6, 52, -PI / 2],
      [224.6, 74, -PI / 2],
      [294.4, 48, PI / 2],
      [294.4, 74, PI / 2],
      [200, 58, -PI / 2],
      [172, 90, PI / 2],
      [256, -72, 0],
      [252, -93, PI],
      [190, -96, PI / 2],
      [326, -44, -PI / 2],
      [326, 40, -PI / 2],
      [326, 92, -PI / 2],
    ])
      if (open(x, z, 0, 0.3)) street.put("bench", x, 0, z, yaw);
    // Trees like sweets, in tubs, where there is room for them.
    const TREES = [
      [0xff9ac8, 0xffb8dc, 0xf47ab0],
      [0x6ad0b8, 0x8ae0c4, 0x4ab8a0],
      [0xb89af4, 0xd0b8ff, 0x9a7ae0],
      [0xffc86a, 0xffdc90, 0xf0a84a],
    ];
    [
      [246, 12.6],
      [283, 12.6],
      [208, 34],
      [214, 66],
      [214, 78],
      [222, 104],
      [298, 98],
      [304, 112],
      [310, 30],
      [310, 46],
      [310, 60],
      [310, 74],
      [198, 124],
      [190, 118],
      [194, -74],
      [194, -90],
      [200, -112],
      [222, -116],
      [258, -100],
      [292, -84],
      [312, -28],
      [314, -84],
      [298, -32],
      [258, -36],
      [272, -38],
      [246, -36],
      [206, -36],
      [188, -126],
      [308, -128],
      [306, 124],
      [209, 104],
      [227, 104],
      [209, 116],
      [227, 116],
      [204, 96],
      [232, 112],
      [207, -48],
      [222, -48],
      [306, -42],
      [296, 106],
    ].forEach(([x, z], i) => {
      if (!open(x, z, 0, 1)) return;
      street.put(
        "tree",
        x,
        0,
        z,
        x + z,
        0.95 + rnd() * 0.3,
        i & 1,
        ...TREES[i % 4],
      );
      street.put("aTub", x, 0, z, 0, 1, GAY[i % 5]);
    });
    [
      [155, 11],
      [167.6, 20],
      [186, 24],
      [228, 21],
      [244, 20],
      [286.6, 14],
      [317, 17],
      [150.8, 42],
      [150.8, 90],
      [167.4, 42],
      [167.4, 106],
      [168, -42],
      [168, -58],
      [168, -90],
      [328.8, 26],
      [328.8, 60],
      [328.8, 94],
      [328.8, -26],
      [328.8, -44],
      [328.8, -94],
    ].forEach(([x, z], i) => {
      if (!open(x, z, 0, 0.1)) return;
      if (i % 3 === 0) street.put("bins", x, 0, z, x);
      else if (i % 3 === 1)
        street.put("trough", x, 0, z, abs(z) < 25 ? 0 : PI / 2, 1, LILAC, [
          HOT,
          SUN,
          0xffffff,
        ]);
      else street.put("cane", x, 0, z, x, 0.9, CORAL);
    });
    // Water that leaps in the basin.
    for (const [x, z, h] of [
      [244, 88, 5],
      [286, 54, 5],
      [286, 78, 4],
      [244, 50, 4],
      [254, 38, 3.4],
      [272, 38, 3.4],
      [262, 91, 3.4],
      [272, 91, 3.4],
    ]) {
      neon.add(0xc8f6ff, x, h / 2, z, 0.16, h, 0.16);
      round(6, (a) => {
        for (let k = 1; k < 4; k++)
          neon.add(
            k % 2 ? 0x9ae8f4 : 0xe8fdff,
            x + cos(a) * k * 0.34,
            h * (1 - (k * k) / 14),
            z + sin(a) * k * 0.34,
            0.14,
            0.22 + k * 0.1,
            0.14,
          );
      });
      pools.add(0x9af0ff, x, 0.08, z, 3, 1, 3);
    }

    // ------------------------------------------------------------ what moves
    return (clock, eye) => {
      if (eye && hypot(eye.x - W.x, eye.z - W.z) > 420) return;
      const a = clock * 0.07;
      wheel.rotation.x = a;
      turnCabins(a);
      const beat = sin(clock * 3);
      sets[0].color.setScalar(beat > 0 ? 1 : 0.45);
      sets[1].color.setScalar(beat > 0 ? 0.45 : 1);
      horses.rotation.y = clock * 0.5;
      chairs.rotation.y = -clock * 0.7;
    };
  },
};
learn({
  aTub(m, color) {
    m.add(rod(1, 0.7, 14, 1.15), color, [0, 0.35, 0]);
    m.add(rod(1.2, 0.12, 14), MILK, [0, 0.7, 0]);
    for (const a of [0.2, 0.6])
      m.add(rod(1.05 + a * 0.12, 0.08, 14), SUN, [0, a, 0]);
  },
});
