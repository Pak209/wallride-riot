// The outsides of the halls that hold a battle ground: Kagari Dome with its
// ribs, the playhouse of toy blocks, the arches of the underground. Bays are
// modelled once and put side by side; the rooms behind the glass are those of
// facade.js. Far away the plain blocks behind them are left, in the same
// colours. Used by wards.js alone.
import * as T from "three";
import { box, rod, slab, pipe, round, learn } from "./street.js";
import { FACE, spot, stick } from "./town-parts.js";
import { GOLD } from "./paint.js";
const { sin, cos, PI, max, abs, atan2, hypot } = Math;
const INK = 0x1c222e,
  WHITE = 0xf4f8fc,
  GREEN = 0x1f5a50,
  TILE = 0xd4e6dc,
  STONE = 0xeee8d8;
const flat = (w, h, d) => box(w, h, d, 0);

// The outline of an opening with its middle at x, y.
const outline = (P, kind, x, y, w, h) => {
  const p = new P(),
    a = w / 2,
    b = h / 2;
  if (kind === "round") p.absarc(x, y, a, 0, PI * 2, false);
  else if (kind === "arch") {
    p.moveTo(x - a, y - b);
    p.lineTo(x + a, y - b);
    p.lineTo(x + a, y + b - a);
    p.absarc(x, y + b - a, a, 0, PI, false);
    p.lineTo(x - a, y - b);
  } else {
    const r = a * 0.34;
    p.moveTo(x - a + r, y - b);
    p.lineTo(x + a - r, y - b);
    p.absarc(x + a - r, y - b + r, r, -PI / 2, 0, false);
    p.absarc(x + a - r, y + b - r, r, 0, PI / 2, false);
    p.absarc(x - a + r, y + b - r, r, PI / 2, PI, false);
    p.absarc(x - a + r, y - b + r, r, PI, PI * 1.5, false);
  }
  return p;
};
const pushed = (shape, depth, bevel = 0) =>
  new T.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 1,
    curveSegments: 9,
  }).translate(0, 0, bevel);
// A wall w by h from z0 on, `depth` thick, with openings in it.
const pierced = (w, h, depth, holes, bevel = 0) => {
  const s = new T.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h);
  s.lineTo(-w / 2, h);
  for (const q of holes) s.holes.push(outline(T.Path, ...q));
  return pushed(s, depth, bevel);
};
const rim = (kind, x, y, w, h, t, depth) => {
  const s = outline(T.Shape, kind, x, y, w + t * 2, h + t * 2);
  s.holes.push(outline(T.Path, kind, x, y, w, h));
  return pushed(s, depth, 0.03);
};
// A profile given as [out, up], drawn along the wall.
const along = (m, points, wide, color, at = [0, 0, 0], lit = 0, bevel = 0) =>
  m.add(slab(points, wide, bevel), color, at, [0, -PI / 2, 0], lit);

const TOYS = [0xff5a6e, 0xffc23a, 0x3ac4a0, 0x4a9af0, 0x9a6af0, 0xff8a4a];
learn({
  // ------------------------------------------------------------------- dome
  // A rib like the bow of a ship, 9 m high.
  domerib(m) {
    along(
      m,
      [
        [-0.6, 0],
        [0.16, 0],
        [0.2, 2.6],
        [0.42, 5],
        [0.82, 7.3],
        [0.84, 8.1],
        [0.5, 8.9],
        [-0.6, 8.98],
      ],
      0.42,
      WHITE,
      [0, 0, 0],
      0,
      0.05,
    );
    // Light runs up its edge.
    for (const [a, b] of [
      [
        [0.2, 0.6],
        [0.22, 2.6],
      ],
      [
        [0.22, 2.6],
        [0.44, 5],
      ],
      [
        [0.44, 5],
        [0.84, 7.3],
      ],
    ])
      m.add(
        flat(0.1, hypot(b[0] - a[0], b[1] - a[1]), 0.05),
        0x7fd8ff,
        [0, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2 + 0.01],
        [atan2(b[0] - a[0], b[1] - a[1]), 0, 0],
        0.95,
      );
  },
  // What is between two ribs, `w` wide: a plinth, a floor, and the bowl's edge.
  domebay(m, w, ticker, open) {
    if (!open) {
      m.add(flat(w, 0.55, 0.6), 0x8a98ac, [0, 0.27, -0.28]);
      m.add(flat(w, 0.06, 0.1), 0xdfe8f2, [0, 0.58, 0]);
      m.add(flat(w, 0.42, 0.5), WHITE, [0, 3.72, -0.28]);
      m.add(flat(w, 0.1, 0.08), 0xff7a2a, [0, 3.72, -0.01], null, 0.35);
      for (const y of [4.22, 4.5])
        m.add(flat(w, 0.045, 0.045), 0xc4d4e4, [0, y, -0.08]);
      for (const x of [-w / 3, 0, w / 3])
        m.add(flat(0.05, 0.62, 0.05), 0xc4d4e4, [x, 4.22, -0.08]);
    }
    // The edge leans out and back in again, with seams and a ticker.
    along(
      m,
      [
        [-0.6, 6.7],
        [0, 6.7],
        [0.34, 7.25],
        [0.34, 8.2],
        [0.08, 8.9],
        [-0.6, 8.9],
      ],
      w,
      0xe6eef8,
    );
    m.add(flat(w, 0.56, 0.05), INK, [0, 7.72, 0.345]);
    m.add(flat(w, 0.07, 0.07), 0x19b7ff, [0, 8.08, 0.36], null, 1);
    m.add(flat(w, 0.05, 0.07), 0xff7a2a, [0, 7.38, 0.36], null, 1);
    for (let i = 0; i < 9; i++) {
      // Dots of light that could be the score.
      const x = (i / 9 - 0.44) * w;
      for (let k = 0; k < 3; k++)
        if ((i * 5 + k * 3 + ticker * 7) % 4)
          m.add(
            flat(0.24, 0.07, 0.03),
            k === 1 ? 0xffe9a0 : 0x7fd8ff,
            [x, 7.58 + k * 0.14, 0.375],
            null,
            1,
          );
    }
    m.add(flat(0.04, 0.9, 0.02), 0x9ab0c8, [0, 8.5, 0.24], [-0.36, 0, 0]);
    // Lamps under it wash the glass.
    for (const x of [-w / 4, w / 4])
      m.add(flat(0.5, 0.06, 0.24), 0xe8f8ff, [x, 6.67, -0.2], null, 1);
  },
  // A scale of the roof's shell, `w` by `h`, its lower edge out in the air.
  shell(m, w, h, blue) {
    const c = blue ? 0xa8d0f4 : WHITE;
    along(
      m,
      [
        [-0.2, 0.1],
        [0.62, 0.35],
        [0.7, 0.5],
        [0.14, h - 0.1],
        [-0.2, h - 0.04],
      ],
      w - 0.16,
      c,
      [0, 0, 0],
      0,
      0.04,
    );
    m.add(
      flat(w - 0.3, 0.06, 0.4),
      0x7fd8ff,
      [0, 0.2, 0.24],
      [-0.3, 0, 0],
      0.95,
    );
    const a = atan2(0.56, h - 0.6);
    for (const x of [-w * 0.28, 0, w * 0.28])
      m.add(
        flat(0.07, h - 0.8, 0.05),
        blue ? 0x7fb4e4 : 0xc8d8ea,
        [x, h / 2 + 0.2, 0.44],
        [-a, 0, 0],
      );
  },
  // A wing over the door, 12 m wide, on two slanting struts.
  domewing(m) {
    for (const s of [-1, 1]) {
      along(
        m,
        [
          [-0.3, 4.35],
          [2.5, 4.55],
          [2.9, 4.72],
          [2.5, 4.84],
          [-0.3, 5],
        ],
        6,
        WHITE,
        [s * 3, 0, 0],
        0,
        0.05,
      );
      m.add(
        flat(0.12, 0.12, 3.1),
        0x9ab0c8,
        [s * 5.2, 5.9, 1.05],
        [0.66, 0, 0],
      );
      m.add(flat(5.6, 0.05, 0.1), 0x19b7ff, [s * 2.95, 4.72, 2.9], null, 1);
      for (let i = 0; i < 3; i++)
        m.add(
          flat(1.3, 0.04, 0.18),
          0xf4fbff,
          [s * (1.2 + i * 1.8), 4.42, 1.3],
          [-0.07, 0, 0],
          1,
        );
    }
  },
  // A ball with a flame in a ring: the sign of the dome.
  domemark(m) {
    m.add(
      new T.TorusGeometry(1.45, 0.17, 7, 30),
      0xff7a2a,
      [0, 0, 0.3],
      null,
      0.7,
    );
    m.add(rod(1.3, 0.16, 28), 0x0f2a6a, [0, 0, 0.16], [PI / 2, 0, 0]);
    for (const [x, y, k, c] of [
      [0, 0.02, 1, 0xffb01a],
      [0.06, -0.22, 0.56, 0xfff4c8],
    ])
      m.add(
        slab(
          [
            [0, 1],
            [0.42, 0.32],
            [0.5, -0.2],
            [0.3, -0.66],
            [0, -0.8],
            [-0.34, -0.64],
            [-0.52, -0.14],
            [-0.3, 0.2],
            [-0.24, 0.52],
          ].map(([a, b]) => [a * k, b * k]),
          0.16,
          0.03,
        ),
        c,
        [x, y, 0.3 + (1 - k) * 0.22],
        null,
        0.85,
      );
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        m.add(
          flat(1.7 - i * 0.4, 0.13, 0.12),
          i % 2 ? WHITE : 0x19b7ff,
          [s * (2.5 - i * 0.2), 0.3 - i * 0.3, 0.2],
          null,
          0.8,
        );
  },

  // -------------------------------------------------------------- playhouse
  // A toy block w by h with a window in it, its face at z = 0.
  toyblock(m, w, h, kind, color, edge) {
    const a = kind === "round" ? 2.5 : 2.3,
      b = kind === "arch" ? 3 : a,
      y = h / 2 + (kind === "arch" ? 0.05 : 0);
    m.add(
      pierced(w - 0.07, h - 0.07, 0.62, [[kind, 0, y, a, b]], 0.09),
      color,
      [0, 0.035, -0.56],
    );
    m.add(rim(kind, 0, y, a, b, 0.24, 0.34), edge, [0, 0.03, -0.1]);
    // A cross of bars, and studs in the corners.
    m.add(flat(0.12, b, 0.12), edge, [0, y + 0.03, -0.3]);
    m.add(flat(a, 0.12, 0.12), edge, [0, y + 0.03, -0.3]);
    for (const x of [-1, 1])
      for (const q of [0.42, h - 0.42])
        m.add(
          rod(0.17, 0.14, 12),
          edge,
          [x * (w / 2 - 0.42), q, 0.1],
          [PI / 2, 0, 0],
        );
  },
  // Icing along the edge of the roof, `w` wide, 0.9 m high.
  icing(m, w, drops) {
    m.add(box(w, 0.44, 0.84, 0.12), 0xfffaf4, [0, 0.68, -0.06]);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * w,
        l = [0.5, 0.95, 0.35, 0.7, 0.55][(i + drops) % 5];
      m.add(rod(w / n / 2, l, 10), 0xfffaf4, [x, 0.66 - l / 2, 0.02]);
      m.add(new T.SphereGeometry(w / n / 2, 10, 6), 0xfffaf4, [
        x,
        0.66 - l,
        0.02,
      ]);
      m.add(
        rod(0.045, 0.2, 5),
        TOYS[(i * 2 + drops) % 6],
        [x + 0.1, 0.74, 0.37],
        [0, 0, i * 1.3],
        0.2,
      );
    }
  },
  // A wax crayon as high as the house.
  crayon(m, color) {
    m.add(rod(0.46, 7.6, 14), color, [0, 3.8, 0]);
    for (const y of [0.5, 6.9]) m.add(rod(0.48, 0.2, 14), INK, [0, y, 0]);
    m.add(rod(0.475, 4.2, 14), 0xfffaf0, [0, 3.7, 0]);
    m.add(rod(0.485, 1.2, 14), color, [0, 3.7, 0]);
    m.add(rod(0.44, 1.2, 14, 0.17), color, [0, 8.2, 0]);
    m.add(rod(0.17, 0.14, 10), color, [0, 8.86, 0]);
  },
  // A rainbow over the door, and somebody with round ears in it.
  playgate(m) {
    [0xff4f6a, 0xff9a3a, 0xffd83a, 0x3ac47a, 0x3a9af0].forEach((c, i) =>
      m.add(
        new T.TorusGeometry(5.15 - i * 0.46, 0.26, 8, 30, PI),
        c,
        [0, 4.5, 0.36 - i * 0.02],
        null,
        0.25,
        [1, 0.94, 1.3],
      ),
    );
    m.add(box(11.6, 0.5, 1.7, 0.16), 0xfffaf4, [0, 4.4, 0.7]);
    m.add(flat(11.2, 0.06, 0.08), 0xfff0a0, [0, 4.4, 1.56], null, 1);
    for (const s of [-1, 1])
      for (const [x, y, r] of [
        [4.3, 4.95, 0.62],
        [5, 4.9, 0.5],
        [3.65, 4.88, 0.46],
      ])
        m.add(
          new T.SphereGeometry(r, 12, 8),
          0xffffff,
          [s * x, y, 0.7],
          null,
          0.15,
        );
    const fur = 0xffb04a;
    m.add(
      new T.SphereGeometry(1, 20, 14),
      fur,
      [0, 6.95, 0.45],
      null,
      0,
      [1.5, 1.28, 0.9],
    );
    for (const s of [-1, 1]) {
      m.add(
        new T.SphereGeometry(0.58, 14, 10),
        fur,
        [s * 1.12, 8, 0.35],
        null,
        0,
        [1, 1, 0.6],
      );
      m.add(
        new T.SphereGeometry(0.36, 12, 8),
        0xff8aa0,
        [s * 1.12, 8, 0.62],
        null,
        0,
        [1, 1, 0.4],
      );
      m.add(
        new T.SphereGeometry(0.2, 12, 8),
        0x1c1620,
        [s * 0.52, 7.14, 1.26],
        null,
        0,
        [1, 1.3, 0.5],
      );
      m.add(
        new T.SphereGeometry(0.07, 8, 5),
        0xffffff,
        [s * 0.52 - 0.06, 7.24, 1.37],
        null,
        1,
      );
      m.add(
        new T.SphereGeometry(0.24, 10, 6),
        0xff7a8a,
        [s * 0.95, 6.66, 1.06],
        null,
        0.15,
        [1, 0.7, 0.4],
      );
    }
    m.add(
      new T.SphereGeometry(0.6, 14, 9),
      0xfff0d8,
      [0, 6.68, 1.14],
      null,
      0,
      [1, 0.72, 0.55],
    );
    m.add(
      new T.SphereGeometry(0.17, 10, 7),
      0x1c1620,
      [0, 6.9, 1.46],
      null,
      0,
      [1.3, 0.9, 0.7],
    );
    m.add(
      new T.TorusGeometry(0.2, 0.035, 5, 10, PI),
      0x1c1620,
      [0, 6.66, 1.45],
      [0.15, 0, PI],
    );
  },

  // ------------------------------------------------------------ underground
  // A bay with an arch, `w` wide and 7 m high, a pillar at its left.
  archbay(m, w) {
    const hole = ["arch", 0, 2.66, 2.9, 4.24];
    m.add(pierced(w, 7, 0.44, [hole]), TILE, [0, 0, -0.44]);
    m.add(rim(...hole, 0.22, 0.26), STONE, [0, 0, -0.1]);
    m.add(
      slab(
        [
          [-0.2, 0],
          [0.2, 0],
          [0.3, 0.7],
          [-0.3, 0.7],
        ],
        0.4,
        0.03,
      ),
      STONE,
      [0, 4.6, 0.06],
    );
    // Iron in the window: a fan above, posts below.
    for (const x of [-0.72, 0, 0.72])
      m.add(flat(0.09, 2.9, 0.1), GREEN, [x, 1.95, -0.26]);
    for (const y of [1.55, 3.33])
      m.add(flat(2.9, 0.1, 0.1), GREEN, [0, y, -0.26]);
    m.add(new T.TorusGeometry(0.72, 0.045, 5, 12, PI), GREEN, [0, 3.33, -0.26]);
    for (let i = 1; i < 6; i++) {
      const a = (i * PI) / 6;
      m.add(
        flat(0.07, 0.72, 0.07),
        GREEN,
        [cos(a) * 1.08, 3.33 + sin(a) * 1.08, -0.26],
        [0, 0, a - PI / 2],
      );
    }
    // Rows of tiles catch the light.
    for (const y of [1.2, 1.9, 2.6, 3.3, 4])
      for (const s of [-1, 1])
        m.add(flat((w - 2.9) / 2 - 0.24, 0.045, 0.02), 0xb4ccc0, [
          s * (w / 4 + 0.72 + 0.02),
          y,
          0,
        ]);
    m.add(flat(w, 0.56, 0.1), GREEN, [0, 0.28, 0.02]);
    m.add(flat(w, 0.09, 0.18), 0x3f8a7a, [0, 0.58, 0.04]);
    // The pillar, its foot and its head.
    const x = -w / 2;
    m.add(flat(0.62, 5.5, 0.2), STONE, [x, 2.95, 0.06]);
    m.add(flat(0.78, 0.62, 0.22), 0xc4beb0, [x, 0.31, 0.08]);
    m.add(flat(0.36, 4, 0.05), 0x2fa890, [x, 3, 0.17]);
    m.add(flat(0.8, 0.14, 0.3), STONE, [x, 5.45, 0.1]);
    m.add(flat(0.94, 0.16, 0.4), STONE, [x, 5.6, 0.14]);
    m.add(rod(0.21, 0.1, 14), GOLD, [x, 5.05, 0.18], [PI / 2, 0, 0]);
    // The edge of the roof, with teeth under it.
    m.add(flat(w, 0.34, 0.16), GREEN, [0, 5.92, 0.06]);
    along(
      m,
      [
        [-0.3, 6.1],
        [0.16, 6.1],
        [0.46, 6.5],
        [0.46, 6.84],
        [-0.3, 6.92],
      ],
      w,
      0x2f9a86,
    );
    const n = 9;
    for (let i = 0; i < n; i++)
      m.add(flat(0.2, 0.2, 0.24), STONE, [
        ((i + 0.5) / n - 0.5) * w,
        6.2,
        0.24,
      ]);
  },
  // Iron and glass over the stairs, 11 m wide.
  marquee(m) {
    const n = 10,
      w = 11,
      a = atan2(0.75, 2.9);
    for (let i = 0; i <= n; i++) {
      const x = (i / n - 0.5) * w;
      m.add(flat(0.1, 0.14, 3), GREEN, [x, 4.83, 1.45], [a, 0, 0]);
      if (i < n)
        m.add(
          flat(w / n - 0.1, 0.03, 2.9),
          i % 2 ? 0xbff0e0 : 0xe8fff4,
          [x + w / n / 2, 4.84, 1.45],
          [a, 0, 0],
          0.42,
        );
      // Drops of glass along its edge.
      if (i < n)
        m.add(
          new T.CylinderGeometry(
            w / n / 2 - 0.05,
            w / n / 2 - 0.05,
            0.06,
            9,
            1,
            false,
            -PI / 2,
            PI,
          ),
          0x2fd0a8,
          [x + w / n / 2, 4.36, 2.9],
          [PI / 2, 0, 0],
          0.55,
        );
    }
    m.add(flat(w + 0.2, 0.2, 0.14), GREEN, [0, 4.46, 2.88]);
    m.add(flat(w + 0.2, 0.07, 0.16), GOLD, [0, 4.57, 2.9], null, 0.3);
    for (const s of [-1, 1]) {
      m.add(
        pipe(
          [
            [s * 4.9, 3.2, 0],
            [s * 4.9, 3.5, 0.7],
            [s * 4.9, 4.2, 1.5],
            [s * 4.9, 4.5, 2.5],
          ],
          0.07,
          10,
          6,
        ),
        GREEN,
      );
      m.add(
        new T.TorusGeometry(0.34, 0.045, 5, 14),
        GREEN,
        [s * 4.9, 4.14, 0.55],
        [0, PI / 2, 0],
      );
      // Globes at both ends.
      m.add(rod(0.05, 0.4, 6), GREEN, [s * 5.4, 4.16, 2.88]);
      m.add(
        new T.SphereGeometry(0.28, 12, 9),
        0xfff4d0,
        [s * 5.4, 3.82, 2.88],
        null,
        1,
      );
    }
  },
  // A clock that hangs out over the street, seen from both sides.
  clock(m) {
    m.add(
      pipe(
        [
          [0, 1.1, 0],
          [0, 1.25, 0.6],
          [0, 0.95, 1.1],
        ],
        0.07,
        8,
        6,
      ),
      GREEN,
    );
    m.add(rod(0.86, 0.34, 24), GREEN, [0, 0, 1.1], [0, 0, PI / 2]);
    for (const s of [-1, 1]) {
      const on = (g, c, x, y, z, turn, lit = 0) =>
        m.add(g, c, [s * x, y, 1.1 + z], turn, lit);
      on(rod(0.74, 0.02, 24), 0xfff6dc, 0.175, 0, 0, [0, 0, PI / 2], 0.95);
      round(12, (t, k) =>
        on(
          flat(0.02, k % 3 ? 0.1 : 0.17, 0.05),
          INK,
          0.19,
          cos(t) * 0.6,
          sin(t) * 0.6,
          [t, 0, 0],
        ),
      );
      on(flat(0.02, 0.4, 0.07), INK, 0.2, 0.14, 0.1, [0.62, 0, 0]);
      on(flat(0.02, 0.56, 0.05), INK, 0.2, 0.2, -0.16, [-0.68, 0, 0]);
    }
    m.add(rod(0.05, 0.3, 8, 0.2), GOLD, [0, 1.05, 1.1]);
  },
  // ------------------------------------------------------------- their doors
  // The mouth of a hall, 8.4 m wide and 4.1 m high: it goes 1.3 m in, to a row
  // of glass doors. What is behind these, facade.js knows.
  mouth(m, hue, wall) {
    const w = 8.4,
      h = 4.1,
      d = 1.34;
    m.add(flat(w, 0.05, d), 0x5a6274, [0, 0.03, -d / 2]);
    for (let i = 0; i < 5; i++)
      m.add(
        flat(w - 1, 0.02, 0.06),
        hue,
        [0, 0.065, -0.14 - i * 0.24],
        null,
        0.35,
      );
    for (const s of [-1, 1]) {
      m.add(flat(0.2, h, d), wall, [s * (w / 2 + 0.1), h / 2, -d / 2]);
      m.add(flat(0.34, h + 0.2, 0.3), INK, [
        s * (w / 2 + 0.12),
        h / 2 + 0.1,
        0.04,
      ]);
      m.add(
        flat(0.12, h, 0.08),
        hue,
        [s * (w / 2 + 0.1), h / 2, 0.22],
        null,
        1,
      );
      m.add(
        flat(0.03, 1.5, 0.8),
        0xfff4d8,
        [s * (w / 2 - 0.02), 2.2, -0.62],
        null,
        0.7,
      );
      m.add(
        flat(0.04, 1.2, 0.6),
        hue,
        [s * (w / 2 - 0.04), 2.2, -0.62],
        null,
        0.5,
      );
    }
    m.add(flat(w, 0.16, d), wall, [0, h, -d / 2]);
    m.add(flat(w + 0.6, 0.3, 0.3), INK, [0, h + 0.1, 0.04]);
    m.add(flat(w, 0.1, 0.08), hue, [0, h + 0.06, 0.22], null, 1);
    for (let i = 0; i < 4; i++)
      m.add(
        flat(1.3, 0.05, 0.4),
        0xfffbe8,
        [(i - 1.5) * 2.1, h - 0.1, -0.6],
        null,
        1,
      );
    // Four pairs of doors with handles, lights over them.
    const z = -1.2;
    m.add(flat(w, 0.16, 0.16), INK, [0, 3, z]);
    m.add(flat(w, 0.14, 0.14), INK, [0, 0.1, z]);
    for (let i = 0; i <= 8; i++)
      m.add(flat(i % 2 ? 0.1 : 0.2, 3.9, 0.14), INK, [
        (i / 8 - 0.5) * w,
        1.95,
        z,
      ]);
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1])
        m.add(flat(0.05, 0.8, 0.07), 0xe8ecf4, [
          (i - 1.5) * 2.1 + s * 0.16,
          1.45,
          z + 0.12,
        ]);
  },
  // A lit P on a post that stands out from the corner of the car park.
  parkmark(m) {
    m.add(box(1.9, 1.9, 0.5, 0.16), 0x1f5fd0, [0, 0, 0.42], null, 0.35);
    m.add(box(2.06, 2.06, 0.34, 0.16), WHITE, [0, 0, 0.36]);
    m.add(flat(0.3, 1.3, 0.1), WHITE, [-0.36, 0, 0.7], null, 1);
    m.add(
      new T.TorusGeometry(0.36, 0.15, 6, 14, PI),
      WHITE,
      [0.1, 0.3, 0.7],
      [0, 0, -PI / 2],
      1,
      [1, 1, 0.34],
    );
    for (const y of [0.66, -0.06])
      m.add(flat(0.44, 0.3, 0.1), WHITE, [-0.08, y, 0.7], null, 1);
  },
});

const NAME = {
  dome: "KAGARI DOME",
  parking: "KAGARI PARKING",
  playhouse: "PLAYHOUSE",
  metro: "KAGARI UNDERGROUND",
};
// What one sees through their doors: the goods of a shop.
const INSIDE = {
  dome: "sports",
  parking: "garage",
  playhouse: "toys",
  metro: "konbini",
};

// Draws the outside of the hall `id` on its box `b`. `f`, `u`: the side with the
// door and how far along it is. `mouth` and `name` are drawn for all four.
export function hall(id, b, kit, { street, facades, fit, goodsOf }, side, u) {
  const { solid, neon, pools } = kit,
    home = [b.x, b.z],
    f = FACE[side](b),
    yawOf = (f) => atan2(f[4], f[5]),
    put = (name, f, u, y, off = 0, size = 1, ...how) => {
      const [x, z] = spot(f, u, off);
      street.put(name, x, y, z, yawOf(f), size, ...how);
    },
    // A block that is smaller than the hall all round, and bands out to its edge.
    core = (c, by, y0 = 0, y1 = b.top) =>
      solid.add(
        c,
        b.x,
        (y0 + y1) / 2,
        b.z,
        (b.hx - by) * 2,
        y1 - y0,
        (b.hz - by) * 2,
      ),
    // Rooms behind glass, `w` wide.
    room = (f, u, y, w, h, wall, trim, seed, off, goods = -1) =>
      facades.add("curtain", u, y, w, h, wall, trim, seed, goods, off),
    door = (hue, wall) => {
      put("mouth", f, u, 0, 0, 1, hue, wall);
      facades.wall(f, home);
      for (let i = 0; i < 4; i++)
        room(
          f,
          u + (i - 1.5) * 2.1,
          0.06,
          2.1,
          3.96,
          0x2a3040,
          INK,
          i,
          -1.18,
          goodsOf(INSIDE[id]),
        );
      // The same light from further off.
      stick(neon, f, 0xffe8bc, u, 2, -1.42, 8.3, 3.8, 0.05);
    };
  // A strip along a side for who is far away, but not across the mouth.
  const strip = (q, c, y, h) => {
    const g = FACE[q](b),
      parts =
        q === side
          ? [
              [1, u - 4.4],
              [u + 4.4, g[6] - 1],
            ]
          : [[1, g[6] - 1]];
    for (const [a, e] of parts)
      stick(solid, g, c, (a + e) / 2, y, -0.95, e - a, h, 0.1);
  };
  if (id === "parking") {
    // Its walls are in wards.js. The name stands on the edge of the first floor.
    fit.letters(NAME[id], f, u, 5.02, 1.15, 0xfff4d0, 0.06, 0x1f4a8a);
    put("parkmark", f, u - 8.6, 5.6, 0.02, 1);
    put("parkmark", f, u + 8.6, 5.6, 0.02, 1);
    return;
  }
  if (id === "dome") {
    core(0x20406e, 1.55);
    core(0xe0eaf6, 0.35, 6.7, 8.9);
    core(0x8a98ac, 0.3, 0, 0.5);
    for (const q of "nswe") {
      const g = FACE[q](b),
        n = 8,
        w = g[6] / n;
      facades.wall(g, home);
      // Windows from far away.
      strip(q, 0x3f7ab8, 2.1, 3);
      stick(solid, g, 0x5f9ad4, g[6] / 2, 5.3, -0.95, g[6] - 2, 2.7, 0.05);
      for (let i = 0; i <= n; i++) {
        const at = i * w,
          open = q === side && abs(at - u) < 4.4;
        if (!open) put("domerib", g, Math.min(g[6] - 0.2, max(0.2, at)), 0);
      }
      for (let i = 0; i < n; i++) {
        const at = (i + 0.5) * w,
          open = q === side && abs(at - u) < 4.3;
        put("domebay", g, at, 0, 0, 1, +w.toFixed(3), i % 4, open);
        if (open) continue;
        for (const s of [-0.25, 0.25]) {
          room(
            g,
            at + s * w,
            0.5,
            w / 2,
            3.05,
            0xdfe8f2,
            0xf4f8fc,
            i * 5 + s * 4 + 40,
            -0.34,
          );
          room(
            g,
            at + s * w,
            3.9,
            w / 2,
            2.85,
            0xdfe8f2,
            0xf4f8fc,
            i * 7 + s * 4 + 60,
            -0.34,
          );
        }
      }
    }
    door(0x19b7ff, 0xdfe8f2);
    put("domewing", f, u, 0);
    fit.letters(NAME[id], f, u, 4.78, 1.3, 0xffffff, 2.3, 0x1f4a9a);
    return;
  }
  if (id === "playhouse") {
    core(0x6a4a7a, 1.55);
    for (const q of "nswe") {
      const g = FACE[q](b),
        n = Math.round(g[6] / 4.35),
        w = g[6] / n,
        k = "nswe".indexOf(q);
      facades.wall(g, home);
      for (const [r, y, h] of [
        [0, 0, 4.7],
        [1, 4.7, 4.7],
      ])
        for (let i = 0; i < n; i++) {
          const at = (i + 0.5) * w,
            tone = (i * 2 + r * 3 + k) % 6;
          // The door, and the rainbow over it.
          if (q === side && abs(at - u) < 4) continue;
          // Far away, a plain wall in the same colours.
          stick(solid, g, TOYS[tone], at, y + h / 2, -0.95, w, h, 0.1);
          stick(neon, g, 0xffe0a0, at, y + h / 2, -0.88, 1.7, 1.7, 0.05);
          put(
            "toyblock",
            g,
            at,
            y,
            0,
            [w / 4.35, 1, 1],
            4.35,
            h,
            ["round", "square", "arch"][(i + r * 2 + k) % 3],
            TOYS[tone],
            r + (i % 2) === 1 ? 0xfffaf4 : 0xfff0b0,
          );
          room(
            g,
            at,
            y + 0.5,
            w - 0.4,
            h - 0.9,
            TOYS[(tone + 2) % 6],
            0xfffaf4,
            i * 3 + r * 11 + k * 5,
            -0.5,
          );
        }
      for (let i = 0; i < n; i++)
        put("icing", g, (i + 0.5) * w, 9.1, 0, [w / 4.35, 1, 1], 4.35, i % 5);
    }
    // A plain front behind the rainbow.
    stick(solid, f, 0x8ad4f4, u, 6.9, -0.2, 9, 4.8, 0.4);
    for (const s of [-1, 1])
      stick(solid, f, 0xfffaf4, u + s * 4.42, 2.35, -0.3, 0.66, 4.7, 0.6);
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].forEach(([x, z], i) =>
      street.put(
        "crayon",
        b.x + x * (b.hx - 0.2),
        0,
        b.z + z * (b.hz - 0.2),
        0,
        1,
        TOYS[(i * 2 + 1) % 6],
      ),
    );
    door(0xff7ab0, 0xffe4b0);
    put("playgate", f, u, 0);
    fit.letters(NAME[id], f, u, 4.64, 1.05, 0xfff4c0, 1.1, 0xc8286a);
    return;
  }
  core(0x24484a, 1.55);
  core(0xc4dcd0, 0.2, 5.6, 6.9);
  for (const q of "nswe") {
    const g = FACE[q](b),
      n = Math.round(g[6] / 4.35),
      w = g[6] / n;
    facades.wall(g, home);
    strip(q, 0xb8d0c4, 3, 5.6);
    for (let i = 0; i < n; i++) {
      const at = (i + 0.5) * w;
      if (q === side && abs(at - u) < 4.3) continue;
      stick(neon, g, 0xffd890, at, 2.6, -0.88, 2.4, 3.8, 0.05);
      put("archbay", g, at, 0, 0, [w / 4.35, 1, 1], 4.35);
      room(g, at, 0.4, 3.1, 4.6, GREEN, 0x17463f, i * 7 + 3, -0.5);
    }
  }
  // Over the door the wall goes on without an arch.
  stick(solid, f, TILE, u, 5.5, -0.2, 8.7, 2.5, 0.4);
  stick(solid, f, 0x2f9a86, u, 6.5, 0.1, 8.7, 0.7, 0.7);
  stick(solid, f, GREEN, u, 5.92, 0.02, 8.7, 0.34, 0.16);
  door(0x2fd0a8, TILE);
  put("marquee", f, u, 0);
  fit.letters(NAME[id], f, u, 4.64, 0.82, 0xfff8e0, 2.78, 0x17463f);
  for (const s of [-1, 1]) put("clock", f, u + s * 6.5, 5.6, 0.2);
  const [px, pz] = spot(f, u, 4);
  pools.add(0xffd890, px, 0.055, pz, 9, 1, 4);
}
// The steps of the dome's roof.
export function shell(b, low, { street }) {
  for (const side of "nswe") {
    const f = FACE[side](b),
      n = Math.round(f[6] / 3.1),
      w = f[6] / n,
      yaw = atan2(f[4], f[5]);
    for (let i = 0; i < n; i++) {
      const [x, z] = spot(f, (i + 0.5) * w, 0);
      street.put(
        "shell",
        x,
        low,
        z,
        yaw,
        [w / 3.1, 1, 1],
        3.1,
        b.top - low,
        i % 2,
      );
    }
  }
}
