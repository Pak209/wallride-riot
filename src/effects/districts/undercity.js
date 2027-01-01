// The look of Undercity: three streets on top of each other in teal, magenta and
// amber light. Its layout is in src/maps/districts/undercity.js; what a look is
// made of is told in index.js beside this.
import * as T from "three";
import {
  MID,
  ONE,
  TWO,
  THREE,
  THICK,
  QUARTERS,
} from "../../maps/districts/undercity.js";
import { collide } from "../../core/world.js";
import { Street, learn, box, rod, loft, turned, limb } from "../street.js";
import { Quads, Cubes, paint, glow, FONT, INK } from "../paint.js";
import {
  FACE,
  SHADE,
  grey,
  sheet,
  stick,
  spot,
  fontOf,
  say,
} from "../town-parts.js";
import { afar } from "../facade.js";
import { trimOf } from "../houses.js";
import { BUILDINGS } from "../../maps/town.js";
import { around, tower, layer, incline, along, roofs } from "./foundry.js";
const { sin, cos, PI, max, min, abs, sign, hypot, floor } = Math;

const TEAL = 0x2ff0e0,
  PINK = 0xff3fa8,
  AMBER = 0xffb43a,
  VIOLET = 0x8f6aff,
  ICE = 0xd8f6ff,
  SHELL = 0x6f86a8, // plates of decks and ducts
  DEEP = 0x243352,
  NIGHT = 0x18213c,
  LEVEL = {
    [ONE]: [0x4c7f92, TEAL],
    [TWO]: [0x6a659c, PINK],
    [THREE]: [0x8c7462, AMBER],
  };

// ---------------------------------------------------------- what is modelled
learn({
  // The ventilation tower, from the street to 62 m. Its block is 16 m wide and 52 m
  // high; what stands out further does so above everybody's reach.
  vent(m) {
    const n = 32,
      k = 9;
    m.add(
      tower(
        [
          [7.95, 0],
          [7.95, 24],
        ],
        n,
        k,
      ),
      0x3d5878,
    );
    m.add(
      tower(
        [
          [7.95, 24],
          [7.3, 26],
          [7.3, 38],
          [8.2, 41],
        ],
        n,
        k,
      ),
      0x4d6a8c,
    );
    // A collar that opens like a flower, and the dark mouth in it.
    m.add(
      loft([
        around(8.2, 41, n, 6),
        around(9, 44, n, 5),
        around(12.6, 50, n, 4),
        around(13, 53, n, 4),
        around(11.8, 53.4, n, 4),
        around(8, 47, n, 4),
        around(0.1, 46, n, 4),
      ]),
      0x8aa6c4,
    );
    for (const [r, y, c] of [
      [9, 43.4, PINK],
      [12.3, 49, TEAL],
      [13.1, 52.6, PINK],
    ])
      m.add(
        loft([
          around(r, y, n, 4),
          around(r + 0.3, y, n, 4),
          around(r + 0.3, y + 0.5, n, 4),
          around(r, y + 0.5, n, 4),
        ]),
        c,
        [0, 0, 0],
        null,
        1,
      );
    for (let i = 0; i < 4; i++) {
      const t = (i * PI) / 2,
        at = (u, y, out) => [
          sin(t) * out + cos(t) * u,
          y,
          cos(t) * out - sin(t) * u,
        ],
        put = (g, c, u, y, out, lit = 0, tilt = 0) =>
          m.add(g, c, at(u, y, out), [0, t, tilt], lit);
      // Louvres on the way up, with light between them.
      for (const [y0, y1] of [
        [3.4, 5.8],
        [8.2, 12.2],
        [14.6, 19],
      ]) {
        put(box(11, y1 - y0, 0.2, 0), 0x9ff4ea, 0, (y0 + y1) / 2, 7.92, 0.9);
        for (let y = y0 + 0.3; y < y1; y += 0.62)
          put(box(11.3, 0.26, 0.5, 0), DEEP, 0, y, 8);
        for (const s of [-1, 0, 1])
          put(
            box(0.5, y1 - y0 + 0.4, 0.6, 0),
            SHELL,
            s * 5.6,
            (y0 + y1) / 2,
            8,
          );
      }
      // The housing of a great fan; what turns in it is drawn by itself.
      m.add(new T.TorusGeometry(5.6, 0.75, 8, 32), 0xa8c0d8, at(0, 31.5, 8.1), [
        0,
        t,
        0,
      ]);
      m.add(
        new T.TorusGeometry(5, 0.14, 5, 32),
        TEAL,
        at(0, 31.5, 8.8),
        [0, t, 0],
        1,
      );
      m.add(rod(5.2, 0.3, 28), 0x0e1830, at(0, 31.5, 7.4), [PI / 2, 0, -t]);
      put(box(11, 0.5, 0.3, 0), 0x0e1830, 0, 31.5, 7.3);
      // Fins at the corners, thick pipes on both sides.
      for (const s of [-1, 1]) {
        put(box(0.9, 18, 1.2, 0.1), 0x8aa6c4, s * 7.1, 32, 8);
        put(box(0.16, 17, 0.2, 0), s > 0 ? PINK : TEAL, s * 7.1, 32, 8.65, 1);
        put(box(0.16, 20.5, 0.16, 0), i % 2 ? TEAL : AMBER, s * 7.5, 11, 8, 1);
        m.add(
          limb(
            [
              [...at(s * 3.6, 21, 8.2), 0.5],
              [...at(s * 4.4, 23.6, 9), 0.5],
              [...at(s * 9.6, 25, 9.4), 0.55],
              [...at(s * 9.9, 30, 9.9), 0.55],
              [...at(s * 9.9, 42, 9.9), 0.55],
            ],
            8,
          ),
          0xc08a5a,
        );
      }
    }
    m.add(rod(0.35, 12, 8), SHELL, [0, 52, 0]);
    m.add(box(0.9, 0.9, 0.9, 0.2), 0xff4a5a, [0, 58.4, 0], null, 1);
  },
  blades(m) {
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      m.add(
        box(1.9, 4.2, 0.14, 0.04),
        i % 2 ? 0xe4f2fa : 0x9fc4dc,
        [-sin(a) * 2.7, cos(a) * 2.7, 0],
        [0.32 * cos(a), 0.32 * sin(a), a],
      );
    }
    m.add(rod(1.1, 0.7, 16), 0xffc23a, [0, 0, 0.1], [PI / 2, 0, 0]);
  },
  // A slim tower of rooms plugged into a core, 10 m wide, from `y` up to `h`.
  needle(m, y, h, form, a, b) {
    if (y < 1) {
      // Its foot stands in the street: a lit hall behind pillars, under a roof.
      m.add(box(9.4, 4.6, 9.4, 0), 0x22304e, [0, 2.3, 0]);
      for (let i = 0; i < 4; i++) {
        const t = (i * PI) / 2,
          put = (g, c, u, v, out, lit = 0) =>
            m.add(
              g,
              c,
              [sin(t) * out + cos(t) * u, v, cos(t) * out - sin(t) * u],
              [0, t, 0],
              lit,
            );
        put(box(8, 3, 0.1, 0), i % 2 ? 0xffdca4 : 0xbdf2f4, 0, 1.9, 4.72, 0.85);
        for (const u of [-3, -1, 1, 3])
          put(box(0.16, 3.1, 0.16, 0), DEEP, u, 1.9, 4.78);
        put(box(8.2, 0.14, 0.16, 0), DEEP, 0, 2.5, 4.78);
        put(box(1.9, 2.5, 0.12, 0), i % 2 ? a : b, 0, 1.3, 4.8, 0.7);
        for (const u of [-4.4, 4.4])
          put(box(1.1, 4.4, 0.5, 0), SHELL, u, 2.2, 4.75);
        put(box(9.9, 0.5, 0.3, 0), SHELL, 0, 3.7, 4.85);
        put(box(8.6, 0.12, 0.1, 0), i % 2 ? b : a, 0, 3.7, 5.02, 1);
      }
      y = 4.6;
    }
    const S = 3.3,
      floors = floor((h - y) / S),
      side = (i, f) => {
        const t = (i * PI) / 2;
        f(
          (u, v, out) => [
            sin(t) * out + cos(t) * u,
            v,
            cos(t) * out - sin(t) * u,
          ],
          [0, t, 0],
        );
      };
    m.add(box(9.3, h - y, 9.3, 0), NIGHT, [0, (h + y) / 2, 0]);
    for (const [x, z] of [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ])
      m.add(box(0.9, h - y, 0.9, 0), SHELL, [x * 4.55, (h + y) / 2, z * 4.55]);
    for (let q = 0; q < floors; q++) {
      const at = y + q * S,
        free = at > 20;
      m.add(box(9.9, 0.34, 9.9, 0), q % 4 ? 0x4a5c80 : SHELL, [
        0,
        at + S - 0.17,
        0,
      ]);
      for (let i = 0; i < 4; i++)
        side(i, (to, turn) => {
          const s = (q * 7 + i * 5 + form * 3) % 11;
          if (i === form % 4 && q % 1 === 0) {
            // The side with the lift: a seam of light all the way up.
            m.add(box(1.5, S, 0.3, 0), DEEP, to(0, at + S / 2, 4.75), turn);
            m.add(box(0.5, S, 0.2, 0), a, to(0, at + S / 2, 4.95), turn, 1);
            for (const u of [-2.6, 2.6])
              m.add(
                box(2.4, 1.5, 0.12, 0),
                (q + u) % 3 > 0 ? 0xffd9a0 : 0x8fd4f0,
                to(u, at + 1.5, 4.7),
                turn,
                0.85,
              );
            return;
          }
          if (free && s < 4) {
            // A room that sticks out.
            const u = s % 2 ? -1.6 : 1.6,
              out = 1.5 + (s % 3) * 0.5,
              c = [0xe8eef6, 0xff9ac0, 0x6fd8d0, 0xf4c070][(q + i) % 4];
            m.add(
              box(4.6, 2.9, out, 0.3),
              c,
              to(u, at + 1.6, 4.6 + out / 2),
              turn,
            );
            m.add(
              box(3.6, 1.5, 0.12, 0),
              s === 2 ? 0x2a3c60 : 0xfff0c4,
              to(u, at + 1.7, 4.62 + out),
              turn,
              0.9,
            );
            m.add(
              box(0.14, 1.5, 0.18, 0),
              c,
              to(u, at + 1.7, 4.64 + out),
              turn,
            );
            m.add(
              box(4.2, 0.1, 0.1, 0),
              b,
              to(u, at + 0.2, 4.6 + out),
              turn,
              1,
            );
            return;
          }
          for (const u of [-2.8, 0, 2.8]) {
            const on = (q * 13 + i * 7 + u * 5 + 40) % 7;
            m.add(
              box(2.3, 1.6, 0.14, 0),
              on < 2 ? 0x2c3d62 : on < 5 ? 0xffd9a0 : 0x8fe0f0,
              to(u, at + 1.55, 4.68),
              turn,
              on < 2 ? 0.3 : 0.85,
            );
          }
          if (s === 7)
            m.add(box(9, 0.9, 0.5, 0), 0x46587c, to(0, at + 0.5, 4.75), turn);
        });
    }
    // Four different heads.
    m.add(box(10.6, 0.7, 10.6, 0.1), SHELL, [0, h, 0]);
    m.add(box(10.7, 0.16, 10.7, 0), b, [0, h - 0.1, 0], null, 1);
    if (form === 0) {
      m.add(box(6, 3, 6, 0.2), 0x4a5c80, [0, h + 1.6, 0]);
      m.add(
        new T.TorusGeometry(6.4, 0.4, 8, 36),
        a,
        [0, h + 5.4, 0],
        [PI / 2 + 0.25, 0, 0],
        1,
      );
      m.add(rod(0.22, 11, 6), SHELL, [0, h + 7, 0]);
    } else if (form === 1)
      for (const s of [-1, 1]) {
        m.add(
          loft([
            [
              [s * 5, h, -4.6],
              [s * 5, h, 4.6],
              [s * 4, h, 4.6],
              [s * 4, h, -4.6],
            ],
            [
              [s * 5, h + 9 + s * 3, -4.6],
              [s * 5, h + 4, 4.6],
              [s * 4, h + 4, 4.6],
              [s * 4, h + 9 + s * 3, -4.6],
            ],
          ]),
          0x8a9cc0,
        );
        m.add(
          box(0.2, 8 + s * 2, 0.2, 0),
          a,
          [s * 5.1, h + 4.4, -4.5],
          null,
          1,
        );
      }
    else if (form === 2) {
      m.add(rod(2.4, 4, 16), 0x4a5c80, [0, h + 2, 0]);
      m.add(
        turned(
          [
            [0, 0],
            [3, 0.3],
            [6.6, 2],
            [7.2, 2.6],
            [6.4, 2.8],
            [0, 1.4],
          ],
          28,
        ),
        0xa8b8d4,
        [0, h + 3.6, 0],
      );
      m.add(
        turned(
          [
            [7.1, 2.3],
            [7.45, 2.45],
            [7.3, 2.8],
            [7, 2.7],
          ],
          28,
        ),
        a,
        [0, h + 3.6, 0],
        null,
        1,
      );
      m.add(rod(0.16, 9, 6), SHELL, [0, h + 8, 0]);
    } else {
      for (let i = 0; i < 4; i++) {
        m.add(
          box(8 - i * 1.9, 2.4, 8 - i * 1.9, 0.1),
          i % 2 ? 0x5a6c94 : 0x7a8cb4,
          [0, h + 1.5 + i * 2.4, 0],
        );
        m.add(
          box(8.1 - i * 1.9, 0.16, 8.1 - i * 1.9, 0),
          i % 2 ? a : b,
          [0, h + 2.6 + i * 2.4, 0],
          null,
          1,
        );
      }
      m.add(rod(0.2, 8, 6), SHELL, [0, h + 13, 0]);
    }
    m.add(
      box(0.5, 0.5, 0.5, 0),
      0xff4a5a,
      [0, h + (form === 0 ? 12.6 : form === 1 ? 1 : form === 2 ? 12.6 : 17), 0],
      null,
      1,
    );
  },
  // One of many machines in a row: a tenth of the corners of the one in street.js.
  slot(m, color, shine) {
    m.add(box(1.5, 2.55, 0.9, 0), color, [0, 1.32, 0]);
    m.add(box(1.34, 1.24, 0.06, 0), shine, [0, 1.66, 0.45], null, 0.8);
    for (let k = 0; k < 3; k++) {
      m.add(box(1.3, 0.05, 0.1, 0), DEEP, [0, 1.14 + k * 0.4, 0.5]);
      for (let i = 0; i < 5; i++)
        m.add(
          box(0.16, 0.25, 0.08, 0),
          [0xe23a2a, 0x2f8f5a, 0xf2b52a, 0x3a6ad8, 0x9a5ac8][(i + k * 2) % 5],
          [-0.48 + i * 0.24, 1.3 + k * 0.4, 0.51],
          null,
          0.3,
        );
    }
    m.add(box(1.4, 0.2, 0.06, 0), 0xfff6dc, [0, 2.44, 0.45], null, 0.95);
    m.add(box(0.8, 0.3, 0.06, 0), 0x0c0e16, [-0.2, 0.5, 0.45]);
    m.add(box(0.26, 0.5, 0.06, 0), 0xd8dde8, [0.48, 0.66, 0.45]);
    m.add(box(0.16, 0.08, 0.04, 0), 0x7dffb0, [0.48, 0.78, 0.5], null, 1);
  },
  // A stall of the market: 4 m by 2.8 m, its roof at 3.3 m, open to both sides.
  mart(m, color, hue, ...goods) {
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        m.add(box(0.16, 3.1, 0.16, 0), SHELL, [x * 1.88, 1.55, z * 1.24]);
    m.add(box(4, 1.05, 2, 0.06), DEEP, [0, 0.55, 0]);
    m.add(box(4.1, 0.1, 2.2, 0), 0xa8bcd8, [0, 1.13, 0]);
    m.add(box(3.9, 1.9, 0.12, 0), 0x31466c, [0, 2.1, 0]);
    for (let k = 0; k < 6; k++)
      m.add(
        box(0.69, 0.16, 2.84, 0),
        k % 2 ? 0xf4f0e6 : color,
        [-1.725 + k * 0.69, 3.2, 0],
        null,
        0.15,
      );
    for (const s of [-1, 1]) {
      m.add(box(3.9, 0.1, 0.1, 0), hue, [0, 0.95, s * 1.02], null, 1);
      m.add(box(3.6, 0.12, 0.3, 0), 0xfff0d0, [0, 3.06, s * 0.7], null, 1);
      m.add(box(2.2, 0.62, 0.12, 0), hue, [-0.6, 2.62, s * 1.34], null, 0.9);
      m.add(box(1.7, 0.16, 0.14, 0), 0xffffff, [-0.6, 2.7, s * 1.35], null, 1);
      m.add(box(1, 0.1, 0.14, 0), DEEP, [-0.9, 2.5, s * 1.35]);
      for (let k = 0; k < 4; k++) {
        const x = -1.42 + k * 0.95;
        m.add(
          box(0.86, 0.2, 0.72, 0),
          0xc89a62,
          [x, 1.26, s * 0.62],
          [s * 0.2, 0, 0],
        );
        for (let i = 0; i < 6; i++)
          m.add(
            new T.IcosahedronGeometry(0.17, 0),
            goods[(i + k) % goods.length],
            [x - 0.26 + (i % 3) * 0.26, 1.42, s * (0.46 + floor(i / 3) * 0.28)],
            [i, k, 0],
            0.15,
          );
        m.add(
          box(0.5, 0.66, 0.05, 0),
          goods[k % goods.length],
          [x, 2.2, s * 0.1],
          null,
          0.25,
        );
      }
    }
  },
  // What carries the decks: `h` high, with a ring of light and a wide head.
  column(m, h, r, hue) {
    m.add(
      tower(
        [
          [r * 1.5, 0],
          [r * 1.5, 0.5],
          [r, 0.9],
          [r, h - 1.6],
          [r * 2.6, h - 0.1],
          [r * 2.6, h],
        ],
        16,
        4,
      ),
      0x8296b6,
    );
    m.add(
      tower(
        [
          [r * 1.06, 2.5],
          [r * 1.06, 2.9],
        ],
        16,
        4,
      ),
      hue,
      [0, 0, 0],
      null,
      1,
    );
    m.add(
      tower(
        [
          [r * 1.06, 1.1],
          [r * 1.06, 1.7],
        ],
        16,
        4,
      ),
      0xffc23a,
    );
    for (const s of [-1, 1])
      m.add(
        box(0.1, h - 4.6, 0.1, 0),
        hue,
        [s * r * 1.02, h / 2 + 0.6, 0],
        null,
        1,
      );
  },
  // A box with a fan on a wall or a roof, large.
  fan(m, color) {
    m.add(box(2.6, 2.6, 0.9, 0.12), color, [0, 1.3, 0.45]);
    m.add(rod(1.05, 0.06, 22), 0x0e1830, [0, 1.3, 0.92], [PI / 2, 0, 0]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2;
      m.add(
        box(0.42, 0.86, 0.05, 0),
        0xb8cce0,
        [-sin(a) * 0.5, 1.3 + cos(a) * 0.5, 0.97],
        [0, 0.3, a],
      );
    }
    m.add(
      new T.TorusGeometry(1.08, 0.07, 6, 24),
      TEAL,
      [0, 1.3, 0.96],
      null,
      0.9,
    );
  },
});

// -------------------------------------------------------------------- pictures
// One sheet: eight upright signs above, four pictures of light and two boards below.
const WORDS = [
  ["電脳街", "CYBER", "#0d2f4a", "#48f0e4"],
  ["夜市", "MARKET", "#5a1038", "#ffd24a"],
  ["麺", "NOODLE", "#ffb43a", "#5a1430"],
  ["地下層", "LOWER", "#ff3f98", "#fff4f8"],
  ["修理", "REPAIR", "#12a89e", "#f4fffc"],
  ["湯", "BATHS", "#f2f8ff", "#2a4ad0"],
  ["換気塔", "VENT", "#2c1a5c", "#ff8ad0"],
  ["遊", "PLAY", "#7a3aff", "#fff07a"],
];
const SIGN = (i) => [i / 8, 0.5, 1 / 8, 0.5],
  HOLO = (i) => [i / 4, 0.25, 1 / 4, 0.25],
  BOARD = (i) => [(i % 2) / 2, i < 2 ? 0.125 : 0, 0.5, 0.125];
const pictures = () =>
  paint(
    1024,
    1024,
    (g) => {
      WORDS.forEach(([ja, en, back, ink], i) => {
        const x = i * 128;
        g.fillStyle = back;
        g.fillRect(x, 0, 128, 512);
        g.strokeStyle = ink;
        g.lineWidth = 7;
        g.strokeRect(x + 9, 9, 110, 494);
        g.fillStyle = ink;
        g.textAlign = "center";
        g.textBaseline = "middle";
        const word = [...say(ja, en)],
          n = word.length,
          size = min(96, 400 / n);
        g.font = fontOf(size);
        word.forEach((c, k) =>
          g.fillText(c, x + 64, 226 + (k - (n - 1) / 2) * size * 1.12),
        );
        g.fillRect(x + 24, 440, 80, 6);
        g.beginPath();
        if (i % 2) g.arc(x + 64, 470, 13, 0, 7);
        else {
          g.moveTo(x + 64, 484);
          g.lineTo(x + 46, 458);
          g.lineTo(x + 82, 458);
        }
        g.fill();
      });
      // Light only: black is not there.
      g.fillStyle = "#000";
      g.fillRect(0, 512, 1024, 256);
      g.lineCap = g.lineJoin = "round";
      const line = (c, w, d) => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.stroke(new Path2D(d));
      };
      const fill = (c, d) => {
        g.fillStyle = c;
        g.fill(new Path2D(d));
      };
      // A koi.
      g.save();
      g.translate(0, 512);
      fill(
        "#c8346a",
        "M28 138 C60 70 150 60 196 118 L244 76 C236 120 236 150 246 190 L196 146 C150 206 70 200 28 138Z",
      );
      fill(
        "#ffb0c8",
        "M76 92 C100 76 130 84 140 104 C120 130 90 124 76 92Z M150 160 C164 140 184 140 192 132 C186 158 168 170 150 160Z",
      );
      line(
        "#ffe0ec",
        5,
        "M28 138 C60 70 150 60 196 118 L244 76 C236 120 236 150 246 190 L196 146 C150 206 70 200 28 138Z M70 96 C86 120 86 156 70 178 M120 84 L140 48 L162 90",
      );
      fill("#fff", "M50 126 h12 v12 h-12Z");
      g.restore();
      // A skate wheel with wings.
      g.save();
      g.translate(256, 512);
      for (const [r, c, w] of [
        [62, "#2ff0e0", 18],
        [38, "#d8fffb", 6],
        [14, "#2ff0e0", 12],
      ]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.arc(128, 134, r, 0, 7);
        g.stroke();
      }
      line(
        "#9ffaf2",
        8,
        "M62 104 C40 70 24 64 8 62 M58 126 C36 104 20 102 6 102 M62 150 C40 140 26 142 12 146 M194 104 C216 70 232 64 248 62 M198 126 C220 104 236 102 250 102 M194 150 C216 140 230 142 244 146",
      );
      g.restore();
      // A bowl with steam.
      g.save();
      g.translate(512, 512);
      fill(
        "#b8641a",
        "M34 130 H222 C218 190 180 222 128 222 C76 222 38 190 34 130Z",
      );
      line(
        "#ffd88a",
        7,
        "M34 130 H222 C218 190 180 222 128 222 C76 222 38 190 34 130Z M60 116 C80 96 100 128 122 106 C142 90 160 128 196 110 M150 112 L214 30 M166 116 L236 44",
      );
      line(
        "#ffb43a",
        7,
        "M84 84 C66 64 104 52 86 26 M124 80 C106 60 144 48 126 20",
      );
      g.restore();
      // A face that watches over the plaza: a fox mask.
      g.save();
      g.translate(768, 512);
      fill(
        "#5a2ac0",
        "M40 30 L96 74 H160 L216 30 L210 130 C204 180 160 216 128 232 C96 216 52 180 46 130Z",
      );
      line(
        "#d8c4ff",
        7,
        "M40 30 L96 74 H160 L216 30 L210 130 C204 180 160 216 128 232 C96 216 52 180 46 130Z",
      );
      fill(
        "#ff6ac0",
        "M66 122 L112 140 L76 146Z M190 122 L144 140 L180 146Z M116 200 H140 L128 212Z M128 84 L138 110 L128 122 L118 110Z",
      );
      line(
        "#ff9ad8",
        5,
        "M56 160 L92 168 M58 178 L92 180 M200 160 L164 168 M198 178 L164 180",
      );
      g.restore();
      // Boards, 4 to 1.
      for (const [i, ja, en, back, ink] of [
        [0, "アンダーシティ", "UNDERCITY", "#101c38", "#4af4e8"],
        [1, "上層 ヘイロー", "THE HALO", "#3a0c34", "#ff7ac8"],
        [2, "夜市 二十四時", "NIGHT MARKET", "#5a2410", "#ffd060"],
        [3, "昇降口", "WAY UP", "#0e4650", "#f0fffc"],
      ]) {
        const x = (i % 2) * 512,
          y = i < 2 ? 768 : 896;
        g.fillStyle = back;
        g.fillRect(x, y, 512, 128);
        g.strokeStyle = ink;
        g.lineWidth = 6;
        g.strokeRect(x + 8, y + 8, 496, 112);
        g.fillStyle = ink;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = fontOf(54);
        g.fillText(say(ja, en), x + 256, y + 50, 440);
        g.font = `900 27px ${FONT}`;
        g.fillText(say(en, "///"), x + 256, y + 98, 440);
      }
    },
    false,
  );

// Walls of the dark houses: a column for each colour of their frames, two bays wide
// and four floors high.
const dark = () =>
  paint(512, 512, (g) => {
    ["#19e3f2", "#ff2f9d", "#7a5aff", "#ffbb19"].forEach((c, i) => {
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 2; x++) {
          const [a, b] = [i * 128 + x * 64, y * 128],
            lit = (x * 5 + y * 3 + i) % 4;
          g.fillStyle = "#1c2544";
          g.fillRect(a, b, 64, 128);
          g.fillStyle = lit < 2 ? "#e8c89c" : lit === 2 ? "#35507c" : "#8fc0d4";
          g.fillRect(a + 7, b + 24, 50, 68);
          g.fillStyle = "#121a30";
          g.fillRect(a + 30, b + 24, 4, 68);
          g.fillRect(a + 7, b + 66, 24, 26);
          g.fillStyle = c;
          g.fillRect(a, b, 64, 5);
          g.fillRect(a, b, 4, 128);
        }
    });
  });

export default {
  kinds: [
    "vent",
    "level",
    "strut",
    "incline",
    "escalator",
    "slim",
    "machines",
    "booth",
    "stage",
  ],
  ground(pen) {
    const at = (u0, u1, v0, v1) => [MID + u0, MID + u1, MID + v0, MID + v1],
      all = (f) => QUARTERS.forEach(([a, b]) => f(a, b));
    layer(pen, (p) => p.rect("#36506f", ...at(-101, 101, -101, 101)));
    layer(pen, (p) => {
      p.rect("#4f7390", ...at(-32, 32, -32, 32)); // the plaza
      for (const s of [-1, 1]) {
        p.rect("#3f5f80", ...at(-50, 50, s * 56 - 6, s * 56 + 6));
        p.rect("#3f5f80", ...at(s * 56 - 6, s * 56 + 6, -50, 50));
      }
      all((a, b) => {
        for (const [u, v, d, e] of [
          [42, 42, 13, 13],
          [18, 42, 9.6, 9.6],
          [42, 18, 9.6, 9.6],
          [29, 80, 21, 18],
          [80, 29, 18, 21],
          [80, 80, 18, 18],
        ])
          p.rect("#587c98", ...at(a * u - d, a * u + d, b * v - e, b * v + e));
      });
    });
    layer(pen, (p) => {
      // Slabs of two tones in the plaza, like a board for a game.
      for (let i = -4; i < 4; i++)
        for (let j = -4; j < 4; j++)
          if ((i + j) % 2)
            p.rect("#587f9c", ...at(i * 8, i * 8 + 8, j * 8, j * 8 + 8));
      all((a, b) => {
        for (let k = 0; k < 9; k++)
          p.rect(
            "#4e708c",
            ...at(
              a * (64 + (k % 3) * 11) - 2,
              a * (64 + (k % 3) * 11) + 2,
              b * (64 + floor(k / 3) * 11) - 2,
              b * (64 + floor(k / 3) * 11) + 2,
            ),
          );
      });
    });
    // Light in the ground: rings round the tower and lines to follow.
    layer(pen, (p) => {
      p.ring("#62f0e4", MID, MID, 27.5, 0.36, 72);
      p.ring("#ff6ab8", MID, MID, 29, 0.2, 72);
      for (const s of [-1, 1])
        for (const e of [-1, 1]) {
          for (const [o, c] of [
            [6.2, "#62f0e4"],
            [8.4, "#ff6ab8"],
          ]) {
            p.line(
              c,
              0.2,
              MID + e * o,
              MID + s * 31,
              MID + e * o,
              MID + s * 98,
            );
            p.line(
              c,
              0.2,
              MID + s * 31,
              MID + e * o,
              MID + s * 98,
              MID + e * o,
            );
          }
          p.line(
            "#ffc86a",
            0.2,
            MID - 49,
            MID + s * (56 + e * 3),
            MID + 49,
            MID + s * (56 + e * 3),
            2,
          );
          p.line(
            "#ffc86a",
            0.2,
            MID + s * (56 + e * 3),
            MID - 49,
            MID + s * (56 + e * 3),
            MID + 49,
            2,
          );
        }
    });
    layer(pen, (p) => {
      for (const s of [-1, 1]) {
        p.zebra(...at(-9, -4.4, s * 56 - 6, s * 56 - 3.4));
        p.zebra(...at(4.4, 9, s * 56 - 6, s * 56 - 3.4));
        for (let k = 0; k < 5; k++)
          for (const [x, z, dx, dz] of [
            [MID, MID + s * (54 + k * 3), 0, -s],
            [MID + s * (12 + k * 1.7), MID, s, 0],
          ])
            p.shape(
              "#ffc86a",
              [x + dx * 1, z + dz * 1],
              [x - dz * 1.5 - dx * 0.5, z + dx * 1.5 - dz * 0.5],
              [x - dx * 0.1, z - dz * 0.1],
              [x + dz * 1.5 - dx * 0.5, z - dx * 1.5 - dz * 0.5],
            );
      }
    });
    for (const s of [-1, 1]) {
      pen.word("UNDERCITY", MID, MID + s * 84, 3.6, "#8ffff4", s > 0 ? PI : 0);
      pen.word(
        "UP TO TWO",
        MID + s * 15.6,
        MID + 5.4,
        1.4,
        "#ffc86a",
        (s * PI) / 2,
      );
    }
  },
  dress(kit, parts, mine) {
    const { scene, solid, neon, pools } = kit,
      { street, halos, wire, lantern } = parts,
      { boxes, wedges, layout } = mine,
      far = new Street(),
      skin = new Quads(),
      art = new Quads(),
      light = new Quads(),
      tubes = new Cubes(),
      X = (u) => MID + u,
      tube = (color, a, b, r) => {
        const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
          l = d.length();
        tubes.add(
          color,
          X((a[0] + b[0]) / 2),
          (a[1] + b[1]) / 2,
          X((a[2] + b[2]) / 2),
          r * 2,
          l,
          r * 2,
          new T.Quaternion().setFromUnitVectors(
            new T.Vector3(0, 1, 0),
            d.normalize(),
          ),
        );
      },
      whole = (b, c, grow = 0) =>
        solid.add(
          c,
          b.x,
          (b.top + b.base) / 2,
          b.z,
          b.hx * 2 + grow,
          b.top - b.base,
          b.hz * 2 + grow,
        );

    // ------------------------------------------------------------- the decks
    const flush = (x, z, top, not) =>
      boxes.some(
        (o) =>
          o !== not &&
          abs(o.top - top) < 0.05 &&
          abs(x - o.x) < o.hx &&
          abs(z - o.z) < o.hz,
      );
    for (const b of boxes) {
      const { kind } = b;
      if (kind === "level") {
        const [floorOf, hue] = LEVEL[b.top],
          long = b.hx > b.hz;
        whole(b, SHELL, -0.02);
        solid.add(floorOf, b.x, b.top + 0.008, b.z, b.hx * 2, 0.016, b.hz * 2);
        // Joints across it, and a lane of light along the long ones.
        const len = max(b.hx, b.hz) * 2,
          wide = min(b.hx, b.hz) * 2,
          put = (cubes, c, u, y, q, l, h, d) =>
            cubes.add(
              c,
              b.x + (long ? u : q),
              y,
              b.z + (long ? q : u),
              long ? l : d,
              h,
              long ? d : l,
            );
        for (let u = -len / 2 + 4; u < len / 2 - 1; u += 4)
          put(solid, 0x3a4a70, u, b.top + 0.018, 0, 0.1, 0.01, wide - 0.8);
        if (len > 30)
          for (let u = -len / 2 + 3; u < len / 2; u += 6)
            put(neon, 0xffd48a, u, b.top + 0.02, 0, 2.6, 0.02, 0.2);
        // A blue ceiling for the street below.
        neon.add(
          b.top === ONE ? 0x35587a : 0x3b4a7a,
          b.x,
          b.base - 0.012,
          b.z,
          b.hx * 2 - 0.1,
          0.02,
          b.hz * 2 - 0.1,
        );
        // Panels of light below: the street under it is no cellar.
        for (let u = -len / 2 + 2; u < len / 2; u += 5)
          for (const q of wide > 9 ? [-wide / 4, wide / 4] : [0])
            put(
              neon,
              b.top === ONE ? 0xfff0d0 : ICE,
              u,
              b.base - 0.03,
              q,
              2.2,
              0.06,
              0.7,
            );
        for (const q of [-wide / 2 + 0.7, wide / 2 - 0.7])
          put(solid, 0x4a5f86, 0, b.base - 0.22, q, len - 0.2, 0.44, 0.4);
        // Its edge shines wherever it does not go on into something else.
        for (const side of "nswe") {
          const f = FACE[side](b);
          let from = null;
          for (let u = 0; u <= f[6] + 0.01; u += 0.5) {
            const [x, z] = spot(f, min(u + 0.25, f[6]), 0.4),
              open = u < f[6] - 0.01 && !flush(x, z, b.top, b);
            if (open && from === null) from = u;
            if (!open && from !== null) {
              const l = min(u, f[6]) - from,
                m = from + l / 2;
              stick(solid, f, 0xa8bcd8, m, b.top - 0.4, 0.05, l, 0.62, 0.12);
              stick(neon, f, hue, m, b.top - 0.04, 0.07, l, 0.1, 0.12);
              stick(neon, f, hue, m, b.base + 0.1, 0.1, l, 0.12, 0.08);
              from = null;
            }
          }
        }
      } else if (kind === "strut") {
        street.put(
          "column",
          b.x,
          0,
          b.z,
          0,
          1,
          b.top,
          b.hx,
          b.top < ONE ? TEAL : PINK,
        );
        pools.add(b.top < ONE ? 0x8ff8ee : 0xff9ad0, b.x, 0.06, b.z, 5, 1, 5);
      } else if (kind === "machines") {
        // Nine machines side by side, in all colours.
        const x = b.hx > b.hz,
          out = x ? [0, sign(b.z - MID)] : [sign(b.x - MID), 0];
        for (let i = 0; i < 9; i++) {
          const u = (i - 4) * 1.62;
          street.put(
            "slot",
            b.x + (x ? u : 0),
            0,
            b.z + (x ? 0 : u),
            Math.atan2(out[0], out[1]),
            1,
            [0x19a8b8, 0xe8407a, 0xf0a030, 0x5a4ae0, 0xe8eef6, 0x2f9f6a][
              (i * 5 + (x ? 0 : 2)) % 6
            ],
            [0xd8f6ff, 0xfff0d0, 0xffd8ec][i % 3],
          );
        }
        pools.add(
          0x5f8a98,
          b.x + out[0] * 2.4,
          0.06,
          b.z + out[1] * 2.4,
          x ? 9 : 4,
          1,
          x ? 4 : 9,
        );
      } else if (kind === "booth") {
        const i = floor(abs(b.x * 3 + b.z)) % 4;
        street.put(
          "mart",
          b.x,
          0,
          b.z,
          0,
          1,
          [0xe8407a, 0x12a89e, 0xf0a030, 0x6a4ae0][i],
          [AMBER, PINK, TEAL, AMBER][i],
          ...[
            [0xff8a2a, 0xffd03a],
            [0xff5a7a, 0xffb0c0],
            [0x6ad8c0, 0xd8fff4],
            [0xffc04a, 0xe8684a],
          ][i],
        );
        pools.add(0xb07840, b.x, 0.06, b.z, 4.4, 1, 3.6);
      } else if (kind === "stage") {
        whole(b, 0x4a6088);
        solid.add(0x7a6fb0, b.x, b.top + 0.01, b.z, b.hx * 2, 0.02, b.hz * 2);
        neon.add(PINK, b.x, b.top + 0.02, b.z, 4, 0.02, 0.3);
        neon.add(PINK, b.x, b.top + 0.02, b.z, 0.3, 0.02, 4);
        pools.add(0xff9ad0, b.x, 0.07, b.z, 15, 1, 15);
      } else if (kind === "vent") {
        far.put("vent", b.x, 0, b.z);
        halos.add(TEAL, b.x, 31, b.z, 40, 34, 1);
        halos.add(PINK, b.x, 51, b.z, 40, 20, 1);
      }
    }
    boxes
      .filter((b) => b.kind === "slim")
      .forEach((b, n) => {
        const hue = [
          [TEAL, PINK],
          [PINK, AMBER],
          [AMBER, TEAL],
          [VIOLET, TEAL],
        ][(n + (n >> 2)) % 4];
        // Those on a corner roof start there, the others in the street.
        far.put(
          "needle",
          b.x,
          0,
          b.z,
          0,
          [b.hx / 5, 1, b.hz / 5],
          n < 4 ? TWO : 0,
          b.top,
          (n * 3 + (n >> 2)) % 4,
          ...hue,
        );
        halos.add(hue[0], b.x, b.top + 4, b.z, 26, 22, 1);
      });

    // ------------------------------------------------------------- the slopes
    for (const q of wedges) {
      if (q.kind === "incline")
        incline(kit, skin, q, {
          bands: [0x5a8ca0, 0x6a9cb0],
          step: 2,
          flank: 0x3a5478,
          beam: 0xa8bcd8,
          light: q.top > 4 ? TEAL : PINK,
        });
      else if (q.kind === "escalator") {
        const { at, lo, long } = incline(kit, skin, q, {
            bands: [0x56688e, 0x8090b4, 0x56688e, 0x7080a6],
            step: 0.8,
            flank: 0x4a648c,
            beam: 0xb8cae4,
            light: PINK,
            struts: 5.2,
          }),
          p = (t, c, y) => at(lo + q.s * t * long, c, y);
        // Two dark belts between three flights of steps, and boards on its sides.
        for (const c of [-1.15, 1.15])
          skin.add(
            p(0, c - 0.1, 0.05),
            p(0, c + 0.1, 0.05),
            p(1, c + 0.1, q.top + 0.05),
            p(1, c - 0.1, q.top + 0.05),
            1,
            1,
            0xffb43a,
          );
        for (const e of [-1, 1])
          for (const [t, i] of [
            [0.5, 3],
            [0.76, 1],
          ]) {
            const y = q.top * t - 4.4,
              c = e * (q.hz + 0.22),
              [a, b] = [-4, 4].map((o) => p(t, 0, 0)[0] + o * -e);
            art.add(
              [b, y, q.z + c],
              [a, y, q.z + c],
              [a, y + 2, q.z + c],
              [b, y + 2, q.z + c],
              BOARD(i)[0],
              BOARD(i)[1] + BOARD(i)[3],
              0xffffff,
              1,
              BOARD(i)[0] + BOARD(i)[2],
              BOARD(i)[1],
            );
            solid.add(
              INK,
              (a + b) / 2,
              y + 1,
              q.z + e * (q.hz + 0.1),
              8.2,
              2.2,
              0.18,
            );
          }
      }
    }

    // ------------------------------------------------------- signs and holograms
    const blade = (u, v, y, h, out, i) => {
      // A sign on an arm: `out` is the way it stands off its wall.
      const w = h / 4,
        [ox, oz] = out,
        c = [X(u) + ox * (w / 2 + 0.4), X(v) + oz * (w / 2 + 0.4)],
        uv = SIGN(i);
      solid.add(
        INK,
        c[0],
        y + h / 2,
        c[1],
        ox ? w + 0.16 : 0.24,
        h + 0.16,
        oz ? w + 0.16 : 0.24,
      );
      for (const k of [0.15, 0.85])
        solid.add(
          SHELL,
          X(u) + ox * 0.3,
          y + h * k,
          X(v) + oz * 0.3,
          ox ? 1 : 0.14,
          0.14,
          oz ? 1 : 0.14,
        );
      for (const e of [-1, 1]) {
        // Left and right for whoever reads this side.
        const nx = oz ? e : 0,
          nz = ox ? e : 0,
          l = [c[0] - (nz * w) / 2, c[1] + (nx * w) / 2],
          r = [c[0] + (nz * w) / 2, c[1] - (nx * w) / 2],
          [a, b] = [l, r].map(([x, z]) => [x + nx * 0.14, z + nz * 0.14]);
        art.add(
          [b[0], y, b[1]],
          [a[0], y, a[1]],
          [a[0], y + h, a[1]],
          [b[0], y + h, b[1]],
          uv[0],
          uv[1] + uv[3],
          0xffffff,
          1,
          uv[0] + uv[2],
          uv[1],
        );
      }
      halos.add(
        [TEAL, AMBER, AMBER, PINK, TEAL, ICE, PINK, VIOLET][i],
        c[0],
        y + h / 2,
        c[1],
        h * 1.3,
        h * 1.3,
        1,
      );
    };
    QUARTERS.forEach(([a, b], q) => {
      // On the towers over the corner roofs, large, and by the streets.
      blade(a * 38, b * 46, 21, 11, [-a, 0], (q * 3) % 8);
      blade(a * 46, b * 38, 24, 8, [0, -b], (q * 3 + 4) % 8);
      blade(a * 32, b * 50, 8, 4.6, [-a, 0], (q * 2 + 1) % 8);
      blade(a * 50, b * 32, 7.6, 5, [0, -b], (q * 2 + 6) % 8);
      blade(a * 10, b * 66, 4.8, 4, [-a, 0], (q + 2) % 8);
      blade(a * 66, b * 10, 4.8, 4.4, [0, -b], (q + 5) % 8);
      blade(a * 32, b * 77, 5, 4.2, [-a, 0], (q + 3) % 8);
      // Pipes up the walls and over the alleys.
      const p = (u, y, v) => [a * u, y, b * v];
      tube(0xc08a5a, p(28, 5.4, 36), p(32, 5.4, 36), 0.3);
      tube(SHELL, p(28, 6, 44), p(32, 6, 44), 0.42);
      tube(SHELL, p(36, 5.6, 28), p(36, 5.6, 32), 0.42);
      tube(0xc08a5a, p(44, 6.1, 28), p(44, 6.1, 32), 0.26);
      tube(0xc08a5a, p(31.7, 0, 51.6), p(31.7, 13, 51.6), 0.24);
      tube(SHELL, p(31.7, 0, 50.9), p(31.7, 13, 50.9), 0.3);
      // Bundles below the Halo, and wires across the street under it.
      for (const [o, k, c] of [
        [57.6, 0.26, 0xc08a5a],
        [58.3, 0.2, 0xe8407a],
        [54.2, 0.3, SHELL],
      ]) {
        tube(c, p(5, TWO - THICK - 0.7, o), p(55, TWO - THICK - 0.7, o), k);
        tube(c, p(o, TWO - THICK - 0.7, 5), p(o, TWO - THICK - 0.7, 55), k);
      }
      for (const u of [13, 24, 36, 46])
        wire([X(a * u), X(b * 50)], [X(a * (u + 1)), X(b * 64)]);
      for (const v of [14, 40])
        wire([X(a * 50), X(b * v)], [X(a * 64), X(b * (v + 1))]);
      // Lanterns over the alleys.
      for (let k = 0; k < 4; k++) {
        lantern(
          X(a * 30),
          4.3,
          X(b * (35 + k * 4.4)),
          [0xff5a9a, 0x3fe0d4, 0xffc04a][k % 3],
          0.34,
        );
        lantern(
          X(a * (35 + k * 4.4)),
          4.3,
          X(b * 30),
          [0xffc04a, 0xff5a9a, 0x3fe0d4][k % 3],
          0.34,
        );
      }
      for (const [u, v, c, r] of [
        [30, 42, 0xff9ad0, 6],
        [42, 30, 0x8ff8ee, 6],
        [18, 57, 0xffd090, 9],
        [57, 18, 0xffd090, 9],
        [40, 57, 0x8ff8ee, 9],
        [57, 40, 0xff9ad0, 9],
        [57, 57, 0xffd090, 11],
        [29, 71, 0xff9ad0, 7],
        [71, 29, 0x8ff8ee, 7],
        [56, 84, 0x8ff8ee, 10],
        [84, 56, 0xff9ad0, 10],
        [20, 22, 0x4fa8b0, 8],
        [13, 13, 0xa87a50, 7],
      ])
        pools.add(c, X(a * u), 0.065, X(b * v), r, 1, r);
    });
    // Pictures of light over the plaza and the roofs: seen from both sides.
    const holo = (i, u, v, y, size, along) => {
      const d = size / 2,
        uv = HOLO(i),
        a = along ? [X(u) + d, X(v)] : [X(u), X(v) - d],
        b = along ? [X(u) - d, X(v)] : [X(u), X(v) + d];
      light.add(
        [a[0], y, a[1]],
        [b[0], y, b[1]],
        [b[0], y + size, b[1]],
        [a[0], y + size, a[1]],
        uv[0] + uv[2],
        uv[1] + uv[3],
        0xffffff,
        1,
        uv[0],
        uv[1],
      );
    };
    holo(0, 23, 24, 15, 13, true);
    holo(3, -24, 24, 15, 13, true);
    holo(2, -24, -24, 15, 12, true);
    holo(1, 24, -24, 15, 13, false);
    holo(3, 71, 71, 17, 14, true);
    holo(0, -71, -71, 9, 16, false);
    // Names over the ways in, on the edge of the Halo.
    for (const s of [-1, 1]) {
      const north = { x: MID, z: X(s * 56), hx: 8, hz: 4.2 },
        east = { x: X(s * 56), z: MID, hx: 4.2, hz: 8 };
      for (const [b, side, i] of [
        [north, s > 0 ? "n" : "s", 0],
        [north, s > 0 ? "s" : "n", 1],
        [east, s > 0 ? "w" : "e", 0],
      ]) {
        const f = FACE[side](b);
        stick(solid, f, INK, 8, TWO - 1.5, 0.12, 12.4, 3.1, 0.3);
        sheet(art, f, 2, 14, TWO - 3, TWO, 0.3, BOARD(i));
      }
    }

    // --------------------------------------------------------- roofs and crowns
    roofs(
      kit,
      layout.buildings,
      [0x6ff0e4, 0xff7ac0, 0xffd090],
      [0x5a86a0, 0x8a78b8, 0x4a9a98],
      boxes,
      [0x3c5876, 0x4a4a78, 0x35626c],
    );
    // From afar: the walls of the dark houses, as facade.js builds them near by.
    const walls = new Quads();
    for (const row of layout.buildings) {
      const [x0, x1, z0, z1, top, style] = row;
      if (style !== "cyber") continue;
      const b = {
          x: (x0 + x1) / 2,
          z: (z0 + z1) / 2,
          hx: (x1 - x0) / 2,
          hz: (z1 - z0) / 2,
        },
        k = BUILDINGS.indexOf(row),
        hue = [TEAL, 0xff2f9d, 0x7a5aff, 0xffbb19].indexOf(trimOf("cyber", k)),
        H = 4.3,
        floors = max(1, Math.round((top - H) / 3.1));
      walls.home = [b.x, b.z];
      for (const side of "nswe") {
        const f = FACE[side](b),
          n = max(1, Math.round(f[6] / 5.2));
        for (let i = 0; i < n; i++)
          sheet(
            walls,
            f,
            (i * f[6]) / n,
            ((i + 1) * f[6]) / n,
            H,
            top,
            0.06,
            [max(0, hue) / 4 + 0.001, 0, 0.248, floors / 4],
            grey(SHADE[side]),
          );
      }
    }
    walls.mesh(
      scene,
      afar(new T.MeshBasicMaterial({ map: dark(), side: T.DoubleSide })),
    );

    // ------------------------------------------------- what stands about
    const off = [...layout.places.map((q) => q.at), ...layout.capsules],
      lamp = ["lamp", 0.8, 1, 0xd8fbff, 0x4a5f86, 4.6, "canal"],
      warm = ["lamp", 0.8, 1, 0xffdca0, 0x5a4a80, 4.4, "canal"],
      leaf = [0x3fa88a, 0x5ac89a, 0x2f8a80],
      things = [
        ["pot", 0.8, 1.2, 0x6a4ae0, leaf],
        ["standing", 0.8, 1, PINK],
        ["scooter", 1, 1, 0x19c8c0],
        ["bins", 1, 1],
        ["cabinet", 1, 1],
        ["trough", 1.2, 1, 0x5a7090, [0xff6ab8, 0x8ffff4, 0xffd070]],
        ["standing", 0.8, 1, 0x19c8c0],
        ["scooter", 1, 1, 0xff4a8a],
        ["crates", 0.9, 1, 0xe8407a, 0x12a89e, 0xf0a030],
      ];
    for (const [a, b] of QUARTERS) {
      const go = (u0, v0, u1, v1, step, face, list) =>
        along(
          street,
          [X(a * u0), X(b * v0), X(a * u1), X(b * v1)],
          step,
          Math.atan2(a * face[0], b * face[1]),
          list,
          off,
        );
      go(9.3, 34, 9.3, 98, 5.4, [-1, 0], [lamp, ...things]);
      go(34, 9.3, 98, 9.3, 5.4, [0, -1], [warm, ...things]);
      go(50.8, 12, 50.8, 50, 6.2, [1, 0], [...things].reverse());
      go(12, 50.8, 50, 50.8, 6.2, [0, 1], [...things].reverse());
      go(61.8, 12, 61.8, 98, 8.3, [-1, 0], [warm, ...things]);
      go(12, 61.8, 98, 61.8, 8.3, [0, -1], [lamp, ...things]);
      go(
        31.2,
        33,
        31.2,
        50,
        4.4,
        [-1, 0],
        [
          ["crates", 0.9, 1, 0xe8407a, 0x12a89e, 0xf0a030],
          ["bins", 0.9, 1],
          ["standing", 0.8, 1, AMBER],
        ],
      );
      go(50, 64, 50, 97, 7, [1, 0], [lamp, ["bench", 1, 1], ...things]);
      go(64, 50, 97, 50, 7, [0, 1], [warm, ["bench", 1, 1], ...things]);
      go(98.6, 12, 98.6, 97, 12, [1, 0], [lamp]);
      go(12, 98.6, 97, 98.6, 12, [0, 1], [warm]);
      go(30, 15, 30, 29, 7, [-1, 0], [["tree", 1.1, 0.8, 1, ...leaf]]);
      // Large fans against the walls.
      for (const [u, v, yaw] of [
        [28.1, 40, [1, 0]],
        [40, 28.1, [0, 1]],
        [26.1, 72, [1, 0]],
        [72, 26.1, [0, 1]],
      ])
        street.put(
          "fan",
          X(a * u),
          3.1,
          X(b * v),
          Math.atan2(a * yaw[0], b * yaw[1]),
          0.9,
          0x6f86a8,
        );
    }
    for (const [u, v, yaw, form, color] of [
      [55, -70, PI / 2, 3, 0x19c8c0],
      [-55, 74, PI / 2, 2, 0xff4a8a],
      [72, 57, 0, 4, 0xf0b030],
      [-76, -55, 0, 1, 0xe8eef6],
      [-46, 57.6, 0, 2, 0x6a4ae0],
    ])
      collide({ x: X(u), y: 0, z: X(v) }, 1.5).hit ||
        street.put("car", X(u), 0, X(v), yaw, 1.1, form, color);

    // ------------------------------------------------------------------ meshes
    far.mesh(scene);
    skin.mesh(
      scene,
      new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.7 }),
    );
    const map = pictures();
    art.mesh(
      scene,
      new T.MeshBasicMaterial({ map, side: T.DoubleSide, fog: false }),
    );
    const beam = glow({ map, opacity: 0.75 });
    light.mesh(scene, beam);
    tubes.mesh(
      scene,
      new T.MeshStandardMaterial({ roughness: 0.6 }),
      new T.CylinderGeometry(0.5, 0.5, 1, 10),
    );
    // The four fans of the tower.
    const fans = [0, 1, 2, 3].map((i) => {
      const one = new T.Group(),
        s = new Street();
      s.put("blades", 0, 0, 0);
      s.mesh(one);
      const t = (i * PI) / 2;
      one.position.set(MID + sin(t) * 8.1, 31.5, MID + cos(t) * 8.1);
      one.rotation.order = "YXZ";
      one.rotation.y = t;
      scene.add(one);
      return one;
    });
    return (clock, eye) => {
      if (eye && hypot(eye.x - MID, eye.z - MID) < 260)
        for (const f of fans) f.rotation.z = -clock * 1.1;
      beam.opacity = 0.68 + 0.1 * sin(clock * 1.7) * sin(clock * 5.3);
    };
  },
};
