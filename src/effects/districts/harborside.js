// The look of Harborside. Its layout is in src/maps/districts/harborside.js; what a
// look is made of is told in index.js beside this.
import * as T from "three";
import { box, rod, slab, loft, pipe, limb, wheel, learn } from "../street.js";
import { Quads, paint, FONT, rnd, INK, CREAM, GOLD } from "../paint.js";
import { FACE, spot, sheet, say, fontOf } from "../town-parts.js";
import {
  BASIN,
  QUAY,
  TALL,
  STORES,
  CRANES,
  SHIP,
  LIGHT,
} from "../../maps/districts/harborside.js";
import { Build, meshes, arch, level } from "./campus.js";
const { sin, cos, PI, floor, max, round, atan2, abs } = Math;

const NAVY = 0x1c3352,
  WHITE = 0xf2f4f0,
  RED = 0xd8402c,
  ORANGE = 0xf0702a,
  YELLOW = 0xffc22e,
  STEEL = 0x8c9aa6,
  BRICK = 0x9c4a38,
  DEEP = 0x5c2a26,
  STONE = 0xa8aca8,
  BOXES = [
    0xd8482c, 0x1f7f96, 0xf0a52a, 0x2f5a9c, 0x3f9a6a, 0xe4e0d4, 0xa83a5a,
    0xf07a3a,
  ],
  NIGHT = 0x141c2a;

// ------------------------------------------------------------------ pictures
// Rows of 64: lettering for boxes, doors and the ship; the last has the stripes.
const LINES = [
    ["KAGARI LINE", "#ffffff", "#00000000"],
    ["TIDE 88", "#ffffff", "#00000000"],
    ["ORCA", "#ffffff", "#00000000"],
    ["HOSHIO", "#ffffff", "#00000000"],
    ["KAGARI MARU", "#ffffff", "#00000000"],
    [["篝港", "PORT OF KAGARI"], "#ffe2a0", "#123048"],
    [["魚市場", "FISH MARKET"], "#ffffff", "#c8362a"],
    [["赤煉瓦市場", "BRICK MARKET"], "#ffe2a0", "#33201e"],
    ["1", "#ffe2a0", "#00000000"],
    ["2", "#ffe2a0", "#00000000"],
    ["3", "#ffe2a0", "#00000000"],
    ["KG-01", "#ffffff", "#00000000"],
    ["KG-02", "#ffffff", "#00000000"],
    [["朝どれ", "FRESH TODAY"], "#1c3352", "#ffffff"],
    [["徐行", "SLOW"], "#1c1c20", "#ffc22e"],
  ],
  row = (i, wide = 1) => [
    0.5 - wide / 2,
    1 - ((i + 1) * 64) / 1024,
    wide,
    64 / 1024,
  ];
const words = () =>
  paint(
    1024,
    1024,
    (g) => {
      g.textAlign = "center";
      g.textBaseline = "middle";
      LINES.forEach(([s, ink, back], i) => {
        g.fillStyle = back;
        g.fillRect(0, i * 64, 1024, 64);
        g.fillStyle = ink;
        g.font = Array.isArray(s) ? fontOf(50) : "italic 900 54px " + FONT;
        g.fillText(Array.isArray(s) ? say(...s) : s, 512, i * 64 + 35, 1000);
      });
    },
    false,
  );
// The water from above: long crests, and the lights of the town broken on them.
const waves = () =>
  paint(512, 512, (g) => {
    g.fillStyle = "#14506a";
    g.fillRect(0, 0, 512, 512);
    const crest = (c, n, w, l) => {
      g.strokeStyle = c;
      for (let i = 0; i < n; i++) {
        const x = rnd() * 512,
          y = rnd() * 512,
          h = l * (0.5 + rnd());
        g.lineWidth = w * (0.5 + rnd());
        for (const ox of [-512, 0, 512])
          for (const oy of [-512, 0, 512]) {
            g.beginPath();
            g.moveTo(x + ox - h, y + oy);
            g.quadraticCurveTo(x + ox, y + oy - h * 0.28, x + ox + h, y + oy);
            g.stroke();
          }
      }
    };
    crest("#0e3c56", 70, 14, 50);
    crest("#1f7286", 70, 7, 36);
    crest("#4ab0b0", 46, 3.4, 24);
    crest("#ff9a7a", 16, 3, 15);
    crest("#ffe0b0", 12, 2.4, 10);
  });

// ------------------------------------------------------------------ things
learn({
  // 12.8 m long, 2.8 m wide and 3.9 m high, its nose towards +x.
  "port lorry"(m, cab, load) {
    m.add(box(12, 0.34, 1.5, 0.04), INK, [-0.2, 0.95, 0]);
    m.add(box(8.9, 2.75, 2.66, 0.06), load, [-1.9, 2.5, 0]);
    for (let k = 0; k < 11; k++)
      for (const s of [-1, 1])
        m.add(box(0.16, 2.5, 0.08, 0), load, [-5.9 + k * 0.8, 2.5, s * 1.36]);
    for (const y of [1.2, 3.84])
      m.add(box(9, 0.14, 2.8, 0), 0xe8ecf0, [-1.9, y, 0]);
    m.add(
      slab(
        [
          [2.95, 0.55],
          [2.95, 3.5],
          [3.3, 3.75],
          [5.1, 3.5],
          [6, 2.1],
          [6.35, 1.9],
          [6.38, 0.55],
        ],
        2.6,
        0.14,
      ),
      cab,
    );
    m.add(
      slab(
        [
          [3.9, 2.1],
          [3.9, 3.15],
          [4.95, 3.15],
          [5.6, 2.1],
        ],
        2.64,
        0,
      ),
      0x1b2c44,
    );
    m.add(box(0.06, 1.35, 2.2, 0), 0x24405c, [5.62, 2.75, 0], [0, 0, 0.57]);
    m.add(box(0.1, 0.8, 1.7, 0.03), INK, [6.36, 1.3, 0]);
    for (let k = 0; k < 4; k++)
      m.add(box(0.06, 0.07, 1.6, 0), 0xe8ecf0, [6.42, 1.05 + k * 0.17, 0]);
    m.add(box(0.3, 0.36, 2.7, 0.08), 0xe8ecf0, [6.3, 0.66, 0]);
    for (const s of [-1, 1]) {
      m.add(
        box(0.08, 0.3, 0.42, 0.02),
        0xfff3cc,
        [6.44, 1.25, s * 1.05],
        null,
        1,
      );
      m.add(
        box(0.06, 0.2, 0.5, 0),
        0xff3030,
        [-6.28, 1.1, s * 0.95],
        null,
        0.9,
      );
      m.add(rod(0.11, 2.6, 8), 0xd8dee6, [3.1, 2.9, s * 1.15]);
      for (const x of [5.2, 2.6, 1.3, -3.6, -4.9])
        wheel(m, x, 0.56, 0.56, 0.42, 0xd0d6e0, s * 1.12);
      for (let k = 0; k < 6; k++)
        m.add(
          box(0.16, 0.1, 0.05, 0),
          0xffa030,
          [-5.6 + k * 1.6, 1.12, s * 1.4],
          null,
          0.9,
        );
    }
    for (let k = 0; k < 5; k++)
      m.add(
        box(0.1, 0.1, 0.2, 0),
        0xffb040,
        [4.2, 3.72, -0.9 + k * 0.45],
        null,
        1,
      );
  },
  // 2 m wide, 3 m long with its forks, which point towards +z.
  "port lift"(m, color) {
    m.add(box(1.6, 0.8, 1.7, 0.14), color, [0, 0.85, -0.5]);
    m.add(box(1.5, 0.75, 0.5, 0.12), 0x2c3442, [0, 1.25, -1.15]);
    m.add(box(0.7, 0.2, 0.6, 0.08), INK, [0, 1.35, -0.45]);
    m.add(box(0.7, 0.7, 0.16, 0.06), INK, [0, 1.75, -0.8]);
    for (const s of [-1, 1]) {
      m.add(rod(0.05, 1.7, 6), INK, [s * 0.72, 2, 0.28], [-0.12, 0, 0]);
      m.add(rod(0.05, 1.7, 6), INK, [s * 0.72, 2, -1.1]);
      m.add(box(0.14, 2.7, 0.16, 0), 0x3a4454, [s * 0.45, 1.5, 0.62]);
      m.add(box(0.18, 0.07, 1.3, 0), 0xb0bac6, [s * 0.4, 0.28, 1.2]);
      for (const z of [0.15, -1.05])
        m.add(
          rod(0.36, 0.3, 14),
          0x16181f,
          [s * 0.82, 0.36, z],
          [0, 0, PI / 2],
        );
      for (const z of [0.15, -1.05])
        m.add(
          rod(0.18, 0.34, 10),
          0xe8ecf0,
          [s * 0.82, 0.36, z],
          [0, 0, PI / 2],
        );
      m.add(
        rod(0.12, 0.08, 10),
        0xfff3cc,
        [s * 0.6, 1.3, 0.38],
        [PI / 2, 0, 0],
        1,
      );
    }
    for (const y of [0.9, 2, 2.75])
      m.add(box(1.05, 0.14, 0.12, 0), 0x3a4454, [0, y, 0.62]);
    m.add(box(1.6, 0.1, 1.6, 0.03), color, [0, 2.84, -0.4]);
    m.add(rod(0.12, 0.2, 8), 0xffa030, [0, 2.98, -0.9], null, 1);
    // A pallet of boxes on the forks.
    m.add(box(1.5, 0.14, 1.1, 0), 0xa87848, [0, 0.42, 1.25]);
    for (const x of [-0.37, 0.37])
      m.add(box(0.68, 0.6, 0.95, 0.03), 0xc89a60, [x, 0.8, 1.25]);
  },
  "port bollard"(m) {
    m.add(rod(0.42, 0.12, 12), INK, [0, 0.06, 0]);
    m.add(rod(0.26, 0.6, 12, 0.22), 0x2c3a4a, [0, 0.36, 0]);
    m.add(rod(0.24, 0.24, 12, 0.38), 0x2c3a4a, [0, 0.72, 0]);
    m.add(rod(0.385, 0.08, 12), YELLOW, [0, 0.84, 0]);
  },
  // A drum of cable on its side.
  "port spool"(m, color) {
    for (const s of [-1, 1]) {
      m.add(rod(1.05, 0.14, 18), 0xb08050, [0, 1.05, s * 0.55], [PI / 2, 0, 0]);
      m.add(rod(0.24, 0.2, 10), INK, [0, 1.05, s * 0.56], [PI / 2, 0, 0]);
      for (let k = 0; k < 3; k++)
        m.add(
          box(1.9, 0.1, 0.04, 0),
          0x8a5c34,
          [0, 1.05, s * 0.64],
          [0, 0, (k * PI) / 3],
        );
    }
    for (let k = 0; k < 5; k++)
      m.add(
        rod(0.78, 0.17, 16),
        color,
        [0, 1.05, -0.38 + k * 0.19],
        [PI / 2, 0, 0],
      );
  },
  "port pallets"(m) {
    for (let k = 0; k < 6; k++) {
      const t = ((k * 7) % 5) * 0.03 - 0.06;
      for (let i = 0; i < 5; i++)
        m.add(
          box(0.24, 0.05, 1.3, 0),
          0xb08858,
          [-0.56 + i * 0.28, 0.2 + k * 0.22, 0],
          [0, t, 0],
        );
      for (const z of [-0.55, 0, 0.55])
        m.add(
          box(1.36, 0.14, 0.12, 0),
          0x8a6238,
          [0, 0.1 + k * 0.22, z],
          [0, t, 0],
        );
    }
  },
  // Boxes of ice with what came in this morning.
  "port catch"(m, color) {
    for (const [x, y, z] of [
      [-0.62, 0, 0],
      [0.62, 0, 0.1],
      [-0.5, 0.42, 0],
    ]) {
      m.add(box(1.16, 0.4, 0.8, 0.05), color, [x, y + 0.2, z]);
      m.add(box(1.02, 0.06, 0.66, 0), 0xe4f6ff, [x, y + 0.39, z], null, 0.25);
      for (let k = 0; k < 4; k++) {
        m.add(
          limb(
            [
              [-0.3, 0, 0, 0.02],
              [-0.1, 0, 0, 0.09],
              [0.14, 0, 0, 0.07],
              [0.28, 0, 0, 0.02],
              [0.38, 0, 0, 0.07],
            ],
            6,
          ),
          [0x7a9ab8, 0xd86a5a, 0x9ab4c4][k % 3],
          [x - 0.25 + (k % 2) * 0.5, y + 0.45, z - 0.16 + (k >> 1) * 0.3],
          [0, 0.3 * (k - 1.5), 0],
        );
      }
    }
  },
  "port gull"(m) {
    m.add(
      limb(
        [
          [0, 0.3, -0.42, 0.02],
          [0, 0.32, -0.15, 0.12],
          [0, 0.36, 0.1, 0.13],
          [0, 0.5, 0.24, 0.08],
          [0, 0.58, 0.32, 0.075],
          [0, 0.56, 0.44, 0.02],
        ],
        7,
      ),
      0xf8f8f4,
    );
    for (const s of [-1, 1]) {
      m.add(box(0.05, 0.14, 0.5, 0), 0x9aa6b4, [s * 0.13, 0.36, -0.1]);
      m.add(rod(0.015, 0.24, 4), ORANGE, [s * 0.05, 0.12, 0]);
    }
    m.add(box(0.04, 0.04, 0.16, 0), YELLOW, [0, 0.55, 0.46]);
  },
  // Light on a tall mast for the yard.
  "port light"(m) {
    m.add(rod(0.3, 0.9, 10), YELLOW, [0, 0.45, 0]);
    m.add(rod(0.16, 13, 8, 0.1), STEEL, [0, 6.5, 0]);
    m.add(box(3, 0.16, 0.3, 0), 0x3a4454, [0, 12.9, 0]);
    for (const x of [-1.2, -0.4, 0.4, 1.2])
      for (const s of [-1, 1]) {
        m.add(
          box(0.6, 0.5, 0.2, 0.04),
          0x3a4454,
          [x, 12.7, s * 0.3],
          [s * 0.6, 0, 0],
        );
        m.add(
          box(0.48, 0.38, 0.05, 0),
          0xfff0d0,
          [x, 12.64, s * 0.4],
          [s * 0.6, 0, 0],
          1,
        );
      }
  },
});

const kinds = [
  "quay bank slip pontoon boat hull hold bow foredeck house wheelhouse funnel",
  "lifeboat cargo hung gang landing leg gallery gantry boom cabin mast light",
  "balcony lamp wheels span store skylight gable walkway stall hall nave fish",
  "canopy silo bridge gate sign lorry lift kicker",
]
  .join(" ")
  .split(" ")
  .map((k) => "port " + k);

export default {
  kinds,
  // ------------------------------------------------------------------ ground
  ground(pen) {
    const white = "#dfe6ea",
      hazard = "#f0b42a";
    level(pen, (each) => {
      // All but the basin, which has water of its own.
      for (const at of [
        [146.5, BASIN[0], -349, -146.5],
        [BASIN[0], BASIN[1], BASIN[3], -146.5],
        [BASIN[0], BASIN[1], -349, BASIN[2]],
        [BASIN[1], 349, -349, -146.5],
      ])
        each(() => pen.rect("#3a4650", ...at));
    });
    level(pen, (each) => {
      // Setts before the market, old concrete in the yard and by the fish hall.
      each(() => pen.rect("#6a5650", 147, 226, -212, -148));
      each(() => pen.rect("#5c676c", 147, 225, -346, -267));
      each(() => pen.rect("#55707a", 245, 347, -218, -148));
    });
    level(pen, (each) => {
      for (let z = -211; z < -148; z += 1.6)
        each(() => pen.line("#594640", 0.08, 147, z, 226, z));
      for (let x = 150; x < 225; x += 7)
        each(() => pen.line("#4c575c", 0.1, x, -346, x, -267));
      for (let z = -342; z < -268; z += 7.5)
        each(() => pen.line("#4c575c", 0.1, 147, z, 225, z));
      for (let x = 250; x < 347; x += 5)
        each(() => pen.line("#4a646e", 0.1, x, -218, x, -148));
      for (let i = 0; i < 110; i++) {
        // Puddles and patches of oil.
        const x = 150 + rnd() * 92,
          z = -345 + rnd() * 190;
        each(() =>
          pen.disc(i % 3 ? "#34404a" : "#4a6a7c", x, z, 0.4 + rnd() * 1.3, 9),
        );
      }
    });
    level(pen, (each) => {
      // The harbour road, its lanes and arrows; the bays of the yard.
      for (const x of [226.4, 239.6])
        each(() => pen.line(hazard, 0.2, x, -345, x, -154));
      each(() => pen.line(white, 0.18, 233, -345, 233, -154, 3));
      for (const z of [-255, -267])
        each(() => pen.line(hazard, 0.2, 148, z, 225, z));
      each(() => pen.line(white, 0.18, 148, -261, 225, -261, 3));
      for (const z of [-170, -210, -282, -330])
        for (const s of [-1, 1])
          each(() =>
            pen.shape(
              white,
              [233 + s * 3.2 - 0.9, z],
              [233 + s * 3.2, z + s * 2],
              [233 + s * 3.2 + 0.9, z],
            ),
          );
      for (let r = 0; r < 10; r++)
        for (const x of [151, 165, 184, 198, 212]) {
          const z = -277.5 - r * 7.5;
          each(() =>
            pen.line(hazard, 0.12, x - 0.4, z - 0.4, x + 12.4, z - 0.4),
          );
          each(() =>
            pen.line(hazard, 0.12, x - 0.4, z + 3.4, x + 12.4, z + 3.4),
          );
        }
      // Stripes where the lorries come out.
      for (let i = 0; i < 9; i++)
        each(() =>
          pen.shape(
            hazard,
            [226.8 + i * 1.4, -268.6],
            [227.5 + i * 1.4, -268.6],
            [228.9 + i * 1.4, -270.8],
            [228.2 + i * 1.4, -270.8],
          ),
        );
    });
    for (const z of [-184, -246, -300])
      pen.word(say("徐行", "SLOW"), 229.8, z, 2.2, "#dfe6ea", 0);
  },
  // -------------------------------------------------------------------- the rest
  dress(kit, parts, { boxes, wedges }) {
    const { scene, pools } = kit,
      { street, halos, lantern } = parts,
      stone = new Build(),
      shine = new Build(),
      pics = new Quads(),
      sides = (b, fn) => {
        for (const s of "nswe") fn(FACE[s](b), s);
      },
      // Writing on a side, its letters `h` metres high, `i` the row of LINES.
      write = (f, u, y, h, i, off = 0.04, wide = 0.5) =>
        sheet(
          pics,
          f,
          u - h * 8 * wide,
          u + h * 8 * wide,
          y - h / 2,
          y + h / 2,
          off,
          row(i, wide),
        ),
      hazard = (b, y, h = 0.5) => {
        for (let k = 0; k < 4; k++)
          stone.box(
            k % 2 ? 0x1a1c24 : YELLOW,
            b.x,
            y + (k + 0.5) * h,
            b.z,
            b.hx * 2 + 0.06,
            h,
            b.hz * 2 + 0.06,
          );
      },
      railing = (b, color, y = b.top, gaps = "") =>
        sides(b, (f, s) => {
          if (gaps.includes(s)) return;
          for (
            let u = 0.1;
            u <= f[6];
            u += (f[6] - 0.2) / max(1, round(f[6] / 2.4))
          )
            stone.on(f, color, u, y + 0.5, -0.08, 0.07, 1, 0.07);
          for (const h of [0.5, 1])
            stone.on(f, color, f[6] / 2, y + h, -0.08, f[6], 0.06, 0.06);
        });
    // One container: posts at its corners, ribs in its sides, doors at one end.
    let count = 0;
    const cargo = (b, y, last) => {
      const n = count++,
        c = BOXES[(n * 5 + (n >> 2) * 3) % BOXES.length],
        x = b.hx > b.hz,
        y1 = y + TALL - 0.04,
        dark = new T.Color(c).multiplyScalar(0.72).getHex(),
        rib = new T.Color(c).multiplyScalar(0.84).getHex();
      stone.box(
        c,
        b.x,
        (y + y1) / 2,
        b.z,
        b.hx * 2 - 0.22,
        TALL - 0.1,
        b.hz * 2 - 0.22,
      );
      sides(b, (f) => {
        const len = f[6];
        for (const u of [0.1, len - 0.1])
          stone.on(f, dark, u, (y + y1) / 2, -0.1, 0.2, TALL - 0.04, 0.2);
        for (const v of [y + 0.1, y1 - 0.1])
          stone.on(f, dark, len / 2, v, -0.07, len - 0.3, 0.2, 0.14);
        if (len > 6) {
          for (let u = 0.62; u < len - 0.4; u += 0.72)
            stone.on(f, rib, u, (y + y1) / 2, -0.07, 0.34, TALL - 0.5, 0.1);
          if (n % 3 !== 1) write(f, len / 2, y + 1.9, 0.95, n % 4, 0, 0.7);
        } else {
          for (const u of [0.8, 1.25, 1.75, 2.2])
            stone.on(
              f,
              0xd8dee2,
              u,
              (y + y1) / 2,
              -0.05,
              0.06,
              TALL - 0.5,
              0.08,
            );
          stone.on(
            f,
            dark,
            len / 2,
            (y + y1) / 2,
            -0.09,
            0.07,
            TALL - 0.4,
            0.06,
          );
        }
      });
      if (last) {
        stone.box(c, b.x, y1 + 0.02, b.z, b.hx * 2 - 0.3, 0.03, b.hz * 2 - 0.3);
        for (let u = -5; u <= 5; u += 1.25)
          stone.box(
            dark,
            b.x + (x ? u : 0),
            y1 + 0.035,
            b.z + (x ? 0 : u),
            x ? 0.14 : b.hx * 2 - 0.5,
            0.03,
            x ? b.hz * 2 - 0.5 : 0.14,
          );
      }
    };
    const storeOf = (b) => STORES.findIndex((s) => b.x === (s[0] + s[1]) / 2);

    for (const b of boxes) {
      if (!b.kind.startsWith("port ")) continue;
      const k = b.kind.slice(5),
        mid = (b.top + b.base) / 2,
        tall = b.top - b.base;
      if (k === "quay") {
        stone.block(b, 0x77848a);
        stone.box(
          0x93a0a4,
          b.x,
          b.top + 0.008,
          b.z,
          b.hx * 2 - 0.9,
          0.02,
          b.hz * 2 - 0.9,
        );
        stone.rim(b, 0xd0d4cc, 0.3, 0.05);
      } else if (k === "pontoon") {
        stone.block(b, 0xb08a5c);
        for (let i = -1; i <= 1; i += 0.125)
          b.hz > b.hx
            ? stone.box(
                0x8a6a44,
                b.x,
                b.top + 0.01,
                b.z + i * b.hz,
                b.hx * 2,
                0.02,
                0.08,
              )
            : stone.box(
                0x8a6a44,
                b.x + i * b.hx,
                b.top + 0.01,
                b.z,
                0.08,
                0.02,
                b.hz * 2,
              );
      } else if (k === "boat")
        street.put("boat", b.x, 0, b.z, 0, 0.92, BOXES[count++ % 5]);
      else if (k === "hull" || k === "bow") {
        // Plates are drawn below; this is what one stands on.
        stone.box(0x3c7a68, b.x, b.top - 0.02, b.z, b.hx * 2, 0.08, b.hz * 2);
        if (k === "hull") {
          stone.box(NAVY, b.x, 3, b.z, b.hx * 2 - 0.04, 5.9, b.hz * 2 - 0.04);
          for (const e of [-1, 1]) {
            const out = b.x + e * b.hx;
            if (abs(out - SHIP.x) < 9) continue;
            stone.box(RED, out, 0.8, b.z, 0.1, 1.6, b.hz * 2);
            stone.box(WHITE, out, 1.72, b.z, 0.12, 0.2, b.hz * 2);
            stone.box(WHITE, out, 5.8, b.z, 0.14, 0.4, b.hz * 2);
            for (let z = b.z - b.hz + 3; z < b.z + b.hz; z += 6)
              stone.box(0x29456a, out, 3.9, z, 0.08, 3.6, 0.14);
          }
        }
      } else if (k === "house" || k === "wheelhouse") {
        stone.block(b, WHITE);
        stone.rim(b, k === "house" ? 0xd0d8dc : ORANGE, 0.3, 0.12);
        const high = k === "wheelhouse",
          rows = high ? [b.top - 1.5] : [8, 10.6];
        sides(b, (f, s) => {
          for (const y of rows) {
            if (high) {
              stone.on(f, NIGHT, f[6] / 2, y, 0.02, f[6] - 0.8, 1.5, 0.1);
              for (let u = 1; u < f[6] - 0.8; u += 1.7)
                shine.on(
                  f,
                  (u | 0) % 3 ? 0x8fd8e8 : 0xffe2a0,
                  u + 0.4,
                  y,
                  0.09,
                  1.3,
                  1.2,
                  0.04,
                );
              stone.on(
                f,
                0xd0d8dc,
                f[6] / 2,
                b.top - 3.2,
                0.04,
                f[6],
                0.16,
                0.14,
              );
              continue;
            }
            for (let u = 1.2; u < f[6] - 0.6; u += 1.9) {
              stone.on(f, 0xb8c4cc, u, y, 0.03, 1.1, 1.1, 0.12);
              shine.on(
                f,
                (floor(u * 3) + y) % 4 > 1 ? 0xffe2a0 : 0x38566e,
                u,
                y,
                0.1,
                0.8,
                0.8,
                0.04,
              );
            }
            stone.on(f, 0xd0d8dc, f[6] / 2, y + 1.2, 0.04, f[6], 0.14, 0.14);
          }
          if (high && s === "n") write(f, f[6] / 2, 14.1, 1.3, 4, 0.05, 0.6);
        });
        if (high) {
          stone.box(
            0x3c7a68,
            b.x,
            b.top + 0.004,
            b.z,
            b.hx * 2 - 0.6,
            0.02,
            b.hz * 2 - 0.6,
          );
          // The mast with its radar.
          stone.beam(
            0xe8ecf0,
            [b.x + 7, 18, b.z - 3],
            [b.x + 7, 27, b.z - 3],
            0.4,
          );
          stone.box(0xe8ecf0, b.x + 7, 22.4, b.z - 3, 4.2, 0.2, 0.4);
          stone.box(ORANGE, b.x + 7, 24.6, b.z - 3, 3, 0.4, 0.3);
          shine.box(0xff4a3a, b.x + 7, 27.2, b.z - 3, 0.4, 0.4, 0.4);
          halos.add(0xff4a3a, b.x + 7, 27.2, b.z - 3, 5, 5, 1);
          stone.box(ORANGE, b.x, b.top + 0.02, b.z, 5, 0.03, 0.5);
          stone.box(ORANGE, b.x, b.top + 0.02, b.z, 0.5, 0.03, 5);
        }
      } else if (k === "funnel") {
        stone.block(b, ORANGE);
        for (const [y, c] of [
          [17.4, WHITE],
          [18.6, NAVY],
          [20.6, INK],
        ])
          stone.box(
            c,
            b.x,
            y,
            b.z,
            b.hx * 2 + 0.1,
            y > 20 ? 0.9 : 1.1,
            b.hz * 2 + 0.1,
          );
      } else if (k === "lifeboat") {
        const out = b.x > SHIP.x ? 1 : -1;
        stone.add(
          new T.CapsuleGeometry(1.05, 4.9, 4, 10),
          ORANGE,
          [b.x, 9.6, b.z],
          [PI / 2, 0, 0],
          [1, 1, 0.84],
        );
        stone.box(WHITE, b.x, 9.66, b.z, 2.2, 0.16, 6.2);
        for (const z of [-2.4, 2.4])
          stone.beam(
            0xd0d8dc,
            [b.x - out * 1.3, 11.6, b.z + z],
            [b.x + out * 0.9, 10.8, b.z + z],
            0.22,
          );
      } else if (k === "cargo" || k === "hung") {
        for (let y = b.base; y < b.top - 0.1; y += TALL)
          cargo(b, y, y + TALL > b.top - 0.1);
        if (k === "hung") {
          stone.box(YELLOW, b.x, b.top + 0.3, b.z, 2.6, 0.5, 9);
          for (const x of [-1, 1])
            for (const z of [-3, 3])
              stone.beam(
                INK,
                [b.x + x, b.top + 0.4, b.z + z],
                [b.x + x, 25, b.z + z * 0.4],
                0.09,
              );
        }
      } else if (k === "landing") {
        stone.block(b, STEEL);
        stone.rim(b, YELLOW, 0.16, 0.06);
      } else if (k === "leg") {
        const c = b.z < -280 ? ORANGE : 0x2f8fb0;
        stone.block(b, c);
        hazard(b, QUAY, 0.55);
        stone.rim(b, WHITE, 0.3, 0.08, 23);
        for (const z of [-1.1, 1.1])
          stone.add(
            rod(0.5, 0.7, 12),
            INK,
            [b.x, QUAY + 0.5, b.z + z],
            [0, 0, PI / 2],
          );
      } else if (k === "gallery") {
        stone.block(b, 0x3a4a58);
        stone.rim(b, YELLOW, 0.2, 0.06);
        for (let x = b.x - b.hx + 2; x < b.x + b.hx; x += 3.4)
          shine.box(0xfff0d0, x, b.base - 0.04, b.z, 1.2, 0.06, 0.3);
      } else if (k === "gantry" || k === "boom" || k === "cabin") {
        const c = b.z < -280 ? ORANGE : 0x2f8fb0,
          pale = b.z < -280 ? 0xff9a4a : 0x5fbcd4;
        stone.block(b, c);
        stone.rim(b, pale, 0.25, 0.08);
        if (k === "gantry")
          sides(b, (f, s) => {
            if (s === "n" || s === "s")
              write(f, f[6] / 2, mid, 1.5, b.z < -280 ? 11 : 12, 0.06, 0.4);
            shine.on(
              f,
              0xfff0d0,
              f[6] / 2,
              b.base - 0.03,
              -0.4,
              f[6] * 0.7,
              0.06,
              0.3,
            );
          });
        else if (k === "boom") {
          for (const s of [-1, 1]) {
            const z = b.z + s * b.hz;
            for (let x = b.x - b.hx + 1; x < b.x + b.hx - 2; x += 3)
              stone.beam(
                pale,
                [x, b.base + 0.1, z],
                [x + 1.5, b.top - 0.2, z],
                0.12,
                0.2,
              );
            for (let x = b.x - b.hx + 3; x < b.x + b.hx; x += 6)
              shine.box(0xffe0a0, x, b.base + 0.5, z, 0.3, 0.3, 0.12);
          }
          const end = b.x > 260 ? b.x + b.hx : b.x - b.hx;
          shine.box(0xff4a3a, end, b.top - 0.5, b.z, 0.2, 0.5, 1);
          halos.add(0xff4a3a, end, b.top, b.z, 6, 6, 1);
        } else
          sides(b, (f) => {
            stone.on(
              f,
              NIGHT,
              f[6] / 2,
              mid + 0.4,
              0.02,
              f[6] - 0.8,
              1.5,
              0.08,
            );
            for (let u = 1.1; u < f[6] - 0.6; u += 1.5)
              shine.on(f, 0xffe2a0, u, mid + 0.4, 0.07, 1.2, 1.2, 0.04);
          });
      } else if (k === "mast") stone.block(b, b.z < -280 ? ORANGE : 0x2f8fb0);
      else if (k === "wheels") {
        stone.block(b, YELLOW);
        hazard(b, 0, 0.5);
      } else if (k === "span") {
        stone.block(b, YELLOW);
        stone.rim(b, 0xffe08a, 0.2, 0.06);
        for (const s of [-1, 1])
          for (let x = b.x - b.hx + 1; x < b.x + b.hx - 2; x += 3)
            stone.beam(
              0xb88414,
              [x, 18.1, b.z + s * 1.24],
              [x + 1.5, 19.2, b.z + s * 1.24],
              0.1,
              0.16,
            );
        for (let x = b.x - 18; x < b.x + 20; x += 9)
          shine.box(0xfff0d0, x, 17.96, b.z, 2, 0.06, 0.5);
      } else if (k === "walkway" || k === "bridge") {
        stone.block(b, 0x3a5a66);
        stone.rim(b, k === "bridge" ? YELLOW : 0x6fb0b0, 0.2, 0.06);
        shine.box(0xffd890, b.x, b.base - 0.03, b.z, b.hx * 1.4, 0.05, 0.3);
      } else if (k === "stall") {
        const c = BOXES[count++ % 5];
        street.put("stall", b.x, 0, b.z, PI / 2, 1, c, 0x9adcf0, 0xe86a5a);
        pools.add(0xffc070, b.x, 0.05, b.z, 3.4, 1, 3.4);
      } else if (k === "canopy") {
        stone.block(b, 0xe4efe8);
        stone.rim(b, 0x1f8f96, 0.4, 0.1);
        for (const x of [-11.5, -4, 4, 11.5])
          for (const z of [-3.4, 3.4])
            stone.beam(
              0x1f8f96,
              [b.x + x, QUAY, b.z + z],
              [b.x + x, 4.6, b.z + z],
              0.22,
            );
        for (let x = -10; x <= 10; x += 4) {
          shine.box(0xfff4dc, b.x + x, 4.56, b.z, 2, 0.06, 0.3);
          street.put(
            "port catch",
            b.x + x,
            QUAY,
            b.z + 0.6,
            0,
            1,
            [0x2f6fa8, 0xf0f0ec, 0x1f8f96][(abs(x / 2) % 3) | 0],
          );
        }
        for (const s of "ns") write(FACE[s](b), 12.5, 4.8, 0.42, 13, 0.12);
        pools.add(0xffe8c0, b.x, QUAY + 0.05, b.z, 13, 1, 4.6);
      } else if (k === "gate") {
        stone.block(b, NAVY);
        hazard(b, 0, 0.5);
      } else if (k === "sign") {
        stone.block(b, NAVY);
        stone.rim(b, YELLOW, 0.14, 0.06);
        stone.rim(b, YELLOW, 0.14, 0.06, b.base + 0.1);
        for (const s of "ns") write(FACE[s](b), 9, 9, 1.5, 5, 0.06, 0.7);
      } else if (k === "lorry") {
        const z = b.hz > b.hx;
        street.put(
          "port lorry",
          b.x,
          0,
          b.z,
          z ? PI / 2 : 0,
          1,
          [RED, 0x2f6fa8, YELLOW, 0x3f9a6a][count % 4],
          BOXES[(count++ * 3 + 1) % 8],
        );
      } else if (k === "lift")
        street.put(
          "port lift",
          b.x,
          0,
          b.z,
          b.x > 250 ? 0 : PI,
          1,
          [YELLOW, ORANGE][count++ % 2],
        );
      else if (k === "store") {
        // Brick: the wall lies a little back between its piers and under arches.
        const n = storeOf(b),
          tone = [BRICK, 0xa8553c, 0x8f4238][n];
        stone.box(tone, b.x, mid, b.z, b.hx * 2 - 0.5, tall, b.hz * 2 - 0.5);
        stone.box(
          0x6a5e5c,
          b.x,
          b.top + 0.006,
          b.z,
          b.hx * 2 - 0.4,
          0.02,
          b.hz * 2 - 0.4,
        );
        sides(b, (f, s) => {
          const bays = round(f[6] / 5.4),
            w = f[6] / bays;
          for (let i = 0; i <= bays; i++) {
            const u = i * w;
            stone.on(f, tone, u, mid, -0.14, 1, tall, 0.3);
            stone.on(f, 0xd8c8ac, u, 0.5, -0.1, 1.1, 1, 0.34);
            stone.on(f, 0xd8c8ac, u, b.top - 1.1, -0.1, 1.1, 0.3, 0.34);
          }
          stone.on(f, tone, f[6] / 2, b.top - 0.35, -0.14, f[6], 0.7, 0.3);
          stone.on(
            f,
            0xd8c8ac,
            f[6] / 2,
            b.top - 0.08,
            0,
            f[6] + 0.2,
            0.16,
            0.4,
          );
          stone.on(f, DEEP, f[6] / 2, 5.3, -0.12, f[6], 0.3, 0.26);
          // Dentils under the edge.
          for (let u = 0.5; u < f[6]; u += 0.9)
            stone.on(f, DEEP, u, b.top - 0.85, -0.1, 0.45, 0.28, 0.3);
          for (let i = 0; i < bays; i++) {
            const u = (i + 0.5) * w,
              open = (i + n) % 2 === 0;
            stone.put(f, arch(3.9, 4.5, 0.2), 0xd8c8ac, u, 0, -0.2);
            stone.put(f, arch(3.3, 4.2, 0.1), 0x241a1e, u, 0, -0.1);
            if (open) {
              // A shop of the market, lit to the back.
              shine.put(
                f,
                arch(3, 4, 0.04),
                [0xffd890, 0xffc878, 0xffe8b0][(i + n) % 3],
                u,
                0.06,
                -0.04,
              );
              stone.on(f, 0x4a3428, u, 0.55, 0, 3, 1.1, 0.16);
              for (let a = 0; a < 5; a++)
                stone.on(
                  f,
                  BOXES[(a + i * 2) % 7],
                  u - 1.15 + a * 0.57,
                  1.3,
                  0.02,
                  0.45,
                  0.4 + (a % 3) * 0.16,
                  0.1,
                );
              for (const y of [2.1, 2.85]) {
                stone.on(f, 0x4a3428, u, y, 0, 2.9, 0.08, 0.1);
                for (let a = 0; a < 7; a++)
                  stone.on(
                    f,
                    BOXES[(a * 3 + i) % 7],
                    u - 1.2 + a * 0.4,
                    y + 0.22,
                    0,
                    0.26,
                    0.36,
                    0.08,
                  );
              }
              const c = BOXES[(i * 3 + n) % 5];
              for (let a = 0; a < 6; a++)
                stone.on(
                  f,
                  a % 2 ? c : CREAM,
                  u - 1.6 + a * 0.64,
                  3.5,
                  0.5,
                  0.64,
                  0.1,
                  1,
                );
              stone.on(f, c, u, 3.36, 1, 3.84, 0.28, 0.06);
              const [x, z] = spot(f, u, 1.6);
              pools.add(0xffc878, x, 0.05, z, 3, 1, 3);
              if (i % 4 === 0)
                street.put(
                  i % 8 ? "crates" : "menu",
                  ...[spot(f, u + 2.4, 0.75)].map(([x, z]) => [x, 0, z])[0],
                  atan2(f[4], f[5]),
                  1,
                  ...(i % 8 ? [YELLOW, 0x1f7f96, RED] : []),
                );
            } else {
              // Double doors with crossed planks.
              const c = [0x1f6a70, 0x2f5a84, 0x7a3a2a][n];
              for (const e of [-0.78, 0.78]) {
                stone.on(f, c, u + e, 1.45, -0.05, 1.48, 2.9, 0.1);
                for (const y of [0.25, 1.45, 2.7])
                  stone.on(f, CREAM, u + e, y, 0, 1.4, 0.14, 0.06);
                stone.on(f, INK, u + e * 0.22, 1.5, 0.02, 0.08, 0.5, 0.08);
              }
              shine.on(f, 0xffdc98, u, 3.5, -0.05, 1.6, 0.5, 0.05);
              stone.on(f, INK, u, 4.72, 0.1, 0.5, 0.16, 0.5);
              shine.on(f, 0xffe2a0, u, 4.6, 0.25, 0.36, 0.1, 0.3);
            }
            // The floor above: a pair of arched windows.
            if (b.top > 9.5)
              for (const e of [-0.95, 0.95]) {
                const h = b.top - 7.4;
                stone.put(
                  f,
                  arch(1.6, h + 0.2, 0.18),
                  0xd8c8ac,
                  u + e,
                  5.75,
                  -0.2,
                );
                ((i * 2 + (e > 0) + n) % 3 ? shine : stone).put(
                  f,
                  arch(1.25, h, 0.06),
                  (i * 2 + (e > 0) + n) % 3 ? 0xffd080 : 0x2a3c50,
                  u + e,
                  5.85,
                  -0.08,
                );
                stone.on(
                  f,
                  DEEP,
                  u + e,
                  5.85 + h / 2,
                  -0.03,
                  0.08,
                  h - 0.1,
                  0.05,
                );
                stone.on(f, DEEP, u + e, 5.85 + h / 2, -0.03, 1.2, 0.08, 0.05);
              }
          }
          if (s === "n" || s === "s") write(f, f[6] / 2, 5.3, 1, 7, 0.1, 0.8);
        });
      } else if (k === "gable") {
        stone.block(b, [BRICK, 0xa8553c, 0x8f4238][storeOf(b)]);
        stone.rim(b, 0xd8c8ac, 0.2, 0.08);
        if (b.base > 11 || b.hx < 4)
          for (const s of "ns") {
            const f = FACE[s](b),
              [x, z] = spot(f, f[6] / 2, 0.02);
            stone.add(
              rod(0.66, 0.1, 18),
              0xd8c8ac,
              [x, b.base - 0.1, z],
              [PI / 2, 0, 0],
            );
            write(f, f[6] / 2, b.base + 0.75, 1.3, 8 + storeOf(b), 0.08, 0.12);
          }
      } else if (k === "skylight" || k === "nave") {
        const nave = k === "nave";
        stone.block(b, nave ? 0xd8ece4 : 0x3a5a5c);
        stone.rim(b, nave ? 0x1f8f96 : 0x6fb0a4, 0.3, nave ? 0.3 : 0.14);
        sides(b, (f) => {
          const n = round(f[6] / 1.7);
          for (let i = 0; i < n; i++) {
            const u = ((i + 0.5) * f[6]) / n;
            shine.on(
              f,
              (i * 7 + round(f[6])) % 5 > 1 ? 0xffe2a0 : 0xe8b878,
              u,
              b.base + tall * 0.42,
              0.02,
              f[6] / n - 0.2,
              tall * 0.5,
              0.05,
            );
          }
        });
      } else if (k === "hall") {
        // The fish hall is open between its columns: cold light, blue and white.
        stone.box(0x18424e, b.x, mid, b.z, b.hx * 2 - 3, tall, b.hz * 2 - 3);
        stone.box(0xd8ece4, b.x, b.top - 1, b.z, b.hx * 2, 2, b.hz * 2);
        stone.rim(b, 0x1f8f96, 0.5, 0.2);
        stone.rim(b, 0xf0faf6, 0.16, 0.1, b.top - 1.9);
        sides(b, (f, s) => {
          const n = round(f[6] / 5.6),
            w = f[6] / n;
          for (let i = 0; i <= n; i++) {
            const u = Math.min(f[6] - 0.35, max(0.35, i * w));
            stone.on(f, 0xe4f4ee, u, 2.6, -0.34, 0.66, 5.2, 0.66);
            stone.on(f, 0x1f8f96, u, 0.5, -0.3, 0.8, 1, 0.7);
          }
          for (let i = 0; i < n; i++) {
            const u = (i + 0.5) * w;
            // The back of the bay, a counter with ice, lamps in a row.
            shine.on(f, 0xbfe8f0, u, 3.1, -1.46, w - 0.9, 3.4, 0.04);
            stone.on(f, 0x2f6a78, u, 1.9, -1.4, w - 0.9, 0.14, 0.1);
            for (let a = 0; a < 6; a++)
              stone.on(
                f,
                BOXES[(a * 3 + i) % 7],
                u - 1.9 + a * 0.76,
                2.5,
                -1.4,
                0.6,
                1,
                0.08,
              );
            stone.on(f, 0xe8f4f4, u, 0.55, -0.55, w - 0.9, 1.1, 0.9);
            stone.on(f, 0x2f8fb0, u, 0.5, -0.08, w - 0.9, 0.5, 0.05);
            shine.on(f, 0xe4f8ff, u, 1.12, -0.55, w - 1, 0.06, 0.8);
            for (let a = 0; a < 5; a++)
              stone.on(
                f,
                [0x6a8aa8, 0xd8685a, 0x9ab4c4][(a + i) % 3],
                u - 1.7 + a * 0.85,
                1.22,
                -0.5,
                0.55,
                0.16,
                0.24,
              );
            shine.on(f, 0xfff4dc, u, 4.9, -0.4, 0.5, 0.3, 0.3);
            stone.on(
              f,
              (i + s.charCodeAt(0)) % 2 ? RED : 0x1f6f9c,
              u,
              4.55,
              0.05,
              w - 1.2,
              0.9,
              0.06,
            );
            const [x, z] = spot(f, u, 2);
            pools.add(0xbfeaff, x, 0.05, z, 3.6, 1, 3.6);
          }
          write(f, f[6] / 2, 6, 1.3, 6, 0.12, 0.8);
        });
      } else if (k === "fish") {
        // The fish on the roof, all of steel and light.
        const body = limb(
          [
            [-5.6, 0, 0, 0.1],
            [-4.6, 0.1, 0, 0.9],
            [-2.4, 0.3, 0, 1.75],
            [0.4, 0.3, 0, 1.7],
            [3, 0, 0, 0.9],
            [4.6, -0.1, 0, 0.35],
          ],
          12,
        );
        stone.add(body, 0xff7a4a, [b.x, 13.2, b.z], null, [1, 1, 0.34]);
        stone.add(
          slab(
            [
              [4.3, 0],
              [6.6, 1.9],
              [6, 0],
              [6.6, -1.9],
            ],
            0.3,
            0,
          ),
          0xffb04a,
          [b.x, 13.1, b.z],
        );
        stone.add(
          slab(
            [
              [-2.4, 1.8],
              [1.8, 1.7],
              [0.6, 3],
            ],
            0.24,
            0,
          ),
          0xffb04a,
          [b.x, 13.2, b.z],
        );
        for (const s of [-1, 1]) {
          shine.add(
            rod(0.42, 0.1, 14),
            0xffffff,
            [b.x - 3.9, 13.6, b.z + s * 0.5],
            [PI / 2, 0, 0],
          );
          stone.add(
            rod(0.2, 0.14, 10),
            INK,
            [b.x - 3.95, 13.6, b.z + s * 0.52],
            [PI / 2, 0, 0],
          );
          for (const x of [-1.8, -0.4, 1, 2.2])
            shine.add(
              new T.TorusGeometry(0.8, 0.07, 5, 10, 2),
              0xffe2a0,
              [b.x + x, 13.4, b.z + s * (0.62 - abs(x) * 0.06)],
              [0, 0, -1],
            );
        }
        for (const x of [-2.6, 2])
          stone.beam(0x1f6f78, [b.x + x, 11, b.z], [b.x + x, 12, b.z], 0.3);
        halos.add(0xff9a5a, b.x, 13.2, b.z, 15, 12, 1);
      } else if (k === "balcony") {
        stone.block(b, 0xe8ecf0);
        stone.rim(b, RED, 0.4, 0.14);
        railing(b, 0xd8402c, b.top, "n");
      }
    }
    // ------------------------------------------------- what is round, drawn once
    const [lx, lz] = LIGHT;
    for (let i = 0; i < 6; i++) {
      const h = 23.4 / 6,
        r = (t) => 3.9 - t * 0.14;
      stone.add(rod(r(i), h, 24, r(i + 1)), i % 2 ? RED : WHITE, [
        lx,
        QUAY + h * (i + 0.5),
        lz,
      ]);
    }
    stone.add(rod(4.2, 1, 24), 0x8a949a, [lx, QUAY + 0.5, lz]);
    for (const y of [6, 12, 18])
      for (const a of [0, PI / 2]) {
        const r = 3.72 - y * 0.03;
        shine.box(0xffdc90, lx + sin(a) * r, y, lz + cos(a) * r, 0.9, 1.5, 0.9);
      }
    stone.add(arch(1.7, 3, 0.3), 0x1f5a70, [lx, QUAY, lz + 3.95]);
    shine.add(rod(2.3, 3.4, 16), 0xfff0b8, [lx, 28, lz]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2;
      stone.beam(
        INK,
        [lx + sin(a) * 2.5, 26, lz + cos(a) * 2.5],
        [lx + sin(a) * 2.5, 30, lz + cos(a) * 2.5],
        0.16,
      );
    }
    stone.add(rod(3, 0.5, 16), RED, [lx, 30, lz]);
    stone.add(new T.SphereGeometry(2.7, 16, 6, 0, PI * 2, 0, PI / 2), RED, [
      lx,
      30.2,
      lz,
    ]);
    stone.beam(INK, [lx, 32, lz], [lx, 36, lz], 0.14);
    halos.add(0xfff0b0, lx, 28, lz, 34, 34, 1);
    for (const x of [323, 334]) {
      stone.add(rod(5.1, 22, 28), 0xc4ccd0, [x, 11, -163]);
      for (let y = 2.4; y < 22; y += 2.8)
        stone.add(rod(5.18, 0.22, 28), y > 14 && y < 17 ? ORANGE : 0x98a4ac, [
          x,
          y,
          -163,
        ]);
      stone.add(rod(5.2, 0.4, 28), ORANGE, [x, 21.8, -163]);
      for (const s of [-1, 1]) {
        stone.beam(
          0x3a4454,
          [x + 3 + s * 0.4, 0, -158.6],
          [x + 3 + s * 0.4, 22, -158.6],
          0.1,
        );
        write(
          [x + 5, -163 + s * 5.14, s, 0, 0, s, 10],
          s * -5,
          12,
          1.6,
          2,
          0.02,
          0.24,
        );
      }
      for (let y = 0.6; y < 22; y += 0.7)
        stone.box(0x3a4454, x + 3, y, -158.6, 0.8, 0.07, 0.07);
    }
    // ------------------------------------------------------- the cranes' rigging
    for (const z of CRANES) {
      const c = z < -280 ? ORANGE : 0x2f8fb0;
      for (const s of [-1, 1]) {
        const a = z + s * 8;
        stone.beam(c, [248, 11.6, a], [261.7, 11.6, a], 0.9, 1);
        stone.beam(c, [248, 12, a], [261.7, 23.6, a], 0.4);
        stone.beam(c, [261.7, 12, a], [248, 23.6, a], 0.4);
        stone.beam(c, [248, 23.4, a], [261.7, 23.4, a], 0.9, 1);
        const m = z + s * 3.4;
        for (const x of [284, 303])
          stone.beam(0x2c3a4a, [260, 39.6, m], [x, 26.2, z + s * 1.5], 0.16);
        stone.beam(0x2c3a4a, [260, 39.6, m], [233, 26.2, z + s * 1.5], 0.16);
        stone.beam(c, [260, 39.4, m], [251, 29.4, m], 0.4);
      }
      for (const x of [248, 261.7]) {
        stone.beam(c, [x, 23.4, z - 8], [x, 23.4, z + 8], 0.9, 1);
      }
      stone.box(c, 259.9, 39.6, z, 1.2, 0.8, 8);
      shine.box(0xff4a3a, 259.9, 40.4, z, 0.6, 0.6, 0.6);
      halos.add(0xff4a3a, 259.9, 40.4, z, 7, 7, 1);
      for (const s of [-1, 1]) {
        halos.add(0xfff0d0, 255, 23.6, z + s * 6, 12, 9, 1);
        pools.add(0xffe8c0, 255, QUAY + 0.05, z + s * 6, 10, 1, 9);
      }
    }
    // ---------------------------------------------------- the ship's bow and name
    const bow = (dir, y) => {
      const edge = [
        [10.02, -321.6, 9.6, -321.6],
        [9.3, -325.4, 7.6, -325],
        [7.2, -329.4, 4.6, -328.6],
        [4.1, -332.6, 2, -331.2],
        [0, -334.4, 0, -332.4],
      ];
      return edge.map(([x1, z1, x0, z0]) => [
        SHIP.x + dir * (x0 + (x1 - x0) * y),
        z0 + (z1 - z0) * y,
      ]);
    };
    const skin = (t0, t1, y0, y1, color) => {
      for (const d of [-1, 1]) {
        const a = bow(d, t0),
          b = bow(d, t1);
        for (let i = 0; i < 4; i++) {
          const c = [
            [a[i][0], y0, a[i][1]],
            [a[i + 1][0], y0, a[i + 1][1]],
            [b[i + 1][0], y1, b[i + 1][1]],
            [b[i][0], y1, b[i][1]],
          ];
          stone.face(color, ...(d > 0 ? c : c.reverse()));
        }
      }
    };
    skin(0, 0.1, 0, 1.6, RED);
    skin(0.1, 0.13, 1.6, 1.85, WHITE);
    skin(0.13, 0.9, 1.85, 7.1, NAVY);
    skin(0.9, 1, 7.1, 7.9, WHITE);
    const top = [...bow(1, 1), ...bow(-1, 1).reverse()].map(([x, z]) => [
      x,
      7.8,
      z,
    ]);
    stone.face(0x3c7a68, ...top);
    for (const d of [-1, 1]) {
      const f =
        d > 0
          ? [292.06, -300, 0, -1, 1, 0, 20]
          : [271.94, -320, 0, 1, -1, 0, 20];
      write(f, 10, 4, 2, 4, 0.06, 0.55);
    }
    write([272, -245.98, 1, 0, 0, 1, 20], 3, 4.2, 0.9, 4, 0.04, 0.5);
    // Ropes from her to the quay.
    for (const [x0, y0, z0, x1, z1] of [
      [272, 6, -250, 263.2, -240],
      [272, 6, -318, 263.2, -302],
      [274, 7.6, -326, 263.2, -333],
    ])
      stone.add(
        pipe(
          [
            [x0, y0, z0],
            [(x0 + x1) / 2, (y0 + 2.4) / 2 - 1, (z0 + z1) / 2],
            [x1, 2.3, z1],
          ].map(([x, y, z]) => [x - 270, y, z + 290]),
          0.09,
          10,
          5,
        ),
        0xd8c8a0,
        [270, 0, -290],
      );
    // ------------------------------------------------------------------ slopes
    for (const w of wedges) {
      if (!w.kind.startsWith("port ")) continue;
      const k = w.kind.slice(5),
        side = w.axis === "x" ? w.hz : w.hx;
      const [up, flank] = {
        bank: [0x8a979a, 0x6a777c],
        slip: [0x7a8a84, 0x5c6a68],
        hold: [0xb0603c, 0x7c3a2a],
        foredeck: [0x3c7a68, NAVY],
        gang: [0xa4b0b4, 0x4a5a64],
        kicker: [YELLOW, INK],
      }[k];
      stone.ramp(w, up, flank);
      if (k === "bank") {
        stone.strip(w, 0xd0d4cc, 0.9, 1, -side, side);
        for (let c = -side + 3; c < side; c += 6)
          stone.strip(w, 0x6a777c, 0, 0.9, c - 0.05, c + 0.05);
        for (let c = -side + 12; c < side; c += 24) {
          stone.strip(w, YELLOW, 0.25, 0.4, c - 1.6, c + 1.6);
          stone.strip(w, YELLOW, 0.5, 0.65, c - 1.6, c + 1.6);
        }
      } else if (k === "hold")
        for (let t = 0.1; t < 1; t += 0.15)
          stone.strip(w, 0xc8744a, t, t + 0.02, -side, side);
      else if (k === "gang") {
        for (let t = 0.05; t < 1; t += 0.06)
          stone.strip(w, 0x76858c, t, t + 0.015, -side + 0.3, side - 0.3);
        for (const c of [-side, side - 0.25])
          stone.strip(w, YELLOW, 0, 1, c, c + 0.25);
      } else if (k === "slip")
        for (let t = 0.1; t < 1; t += 0.12)
          stone.strip(w, 0x5c6a68, t, t + 0.03, -side, side);
      else if (k === "kicker")
        for (let t = 0.2; t < 1; t += 0.3)
          stone.strip(w, INK, t, t + 0.14, -side, side);
    }
    // The bottom of the hold.
    const X = SHIP.x;
    stone.box(0x8a4630, X, 0.03, -290, 12, 0.06, 10);
    stone.add(
      new T.RingGeometry(2.6, 3.1, 28),
      YELLOW,
      [X, 0.08, -290],
      [-PI / 2, 0, 0],
    );
    for (const s of [-1, 1]) {
      stone.box(0x7c3a2a, X + s * 5.96, 3, -290, 0.1, 6, 28);
      for (let z = -302; z <= -278; z += 4)
        stone.box(0xa4543a, X + s * 5.9, 3, z, 0.16, 6, 0.3);
      for (const z of [-298, -290, -282])
        shine.box(0xffd890, X + s * 5.86, 4.6, z, 0.1, 0.3, 1.4);
    }
    pools.add(0xffb070, X, 0.1, -290, 7, 1, 7);
    halos.add(0xffb070, X, 4, -290, 14, 9, 1);

    // ------------------------------------------------------- what stands about
    for (let z = -330; z < -238; z += 9) {
      if (!(z > -288 && z < -260)) street.put("port bollard", 263, QUAY, z);
      street.put("port bollard", 334, QUAY, z);
      if (z % 2) street.put("port gull", 334, QUAY + 0.86, z, z);
    }
    for (let x = 268; x < 318; x += 8)
      if (abs(x - 282) > 5) street.put("port bollard", x, QUAY, -235);
    // Lines, numbers and joints on the quay.
    const line = (c, x0, x1, z0, z1, y = QUAY + 0.03) =>
      stone.box(c, (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, 0.02, z1 - z0);
    for (let z = -342; z < -228; z += 6) {
      line(0x7c8a90, 246.5, 263.5, z - 0.05, z + 0.05, QUAY + 0.022);
      line(0x7c8a90, 333.5, 344.5, z - 0.05, z + 0.05, QUAY + 0.022);
      line(0xe8ecec, 254.7, 255, z + 0.8, z + 3.6);
    }
    for (let x = 268; x < 333; x += 6) {
      line(0x7c8a90, x - 0.05, x + 0.05, -235.5, -224.5, QUAY + 0.022);
      line(0x7c8a90, x - 0.05, x + 0.05, -344.5, -336.5, QUAY + 0.022);
    }
    for (const x of [249.6, 260]) line(YELLOW, x - 0.09, x + 0.09, -344, -225);
    for (const z of [-297, -230]) {
      // Where a box is set down: a frame with crossed corners.
      for (const e of [-1, 1]) {
        line(YELLOW, 251, 258.6, z + e * 5, z + e * 5 + 0.2);
        line(
          YELLOW,
          254.8 + e * 3.8 - 0.1,
          254.8 + e * 3.8 + 0.1,
          z - 5,
          z + 5,
        );
      }
    }
    line(YELLOW, 265, 332, -226, -225.8);
    // Rails of the quay cranes, and tyres on its edge.
    for (const x of [248, 261.7])
      stone.box(0x3a4448, x, QUAY + 0.02, -285, 0.3, 0.05, 118);
    for (let z = -333; z < -238; z += 4.5) {
      stone.add(
        new T.TorusGeometry(0.5, 0.2, 6, 12),
        INK,
        [264.1, 0.8, z],
        [0, PI / 2, 0],
      );
      stone.add(
        new T.TorusGeometry(0.5, 0.2, 6, 12),
        INK,
        [332.9, 0.8, z],
        [0, PI / 2, 0],
      );
    }
    for (const [x, z] of [
      [225.3, -268.6],
      [225.3, -290],
      [225.3, -344.6],
      [149.6, -269],
      [149.6, -307],
      [149.6, -345.6],
      [180.6, -271],
      [180.6, -344],
      [242.6, -222],
      [294.6, -214.6],
      [345.8, -222],
      [241, -156],
      [148.2, -232.6],
      [295, -152],
    ]) {
      street.put("port light", x, 0, z, z);
      halos.add(0xffe8c0, x, 12.6, z, 9, 7, 1);
      pools.add(0x9a8058, x, 0.05, z, 11, 1, 11);
    }
    for (const [x, z, c] of [
      [224.7, -262.6, ORANGE],
      [224.7, -264.9, 0x1f7f96],
      [242.4, -215.5, RED],
      [149, -257, 0x1f7f96],
      [295.8, -178, YELLOW],
      [295.8, -181, RED],
      [344, -215.5, 0x2f5a9c],
    ])
      street.put("port spool", x, 0, z, PI / 2, 1, c);
    for (const [x, z] of [
      [188.4, -256],
      [207.5, -255.2],
      [168.6, -240],
      [207.6, -222],
      [247, -183],
      [247, -170],
      [295, -166],
      [315.5, -200],
      [331, -210],
      [179, -333],
    ])
      street.put("port pallets", x, 0, z, x);
    for (const [x, z] of [
      [254, -194.6],
      [262, -194.4],
      [271, -194.6],
      [283, -194.4],
      [300, -194.6],
      [309, -213.4],
      [341, -214],
    ])
      street.put(
        "port catch",
        x,
        0,
        z,
        0,
        1,
        [0x2f6fa8, 0xf0f0ec, 0x1f8f96][x % 3],
      );
    for (const [x, z] of [
      [169.6, -230],
      [189, -215],
      [148.6, -200],
      [148.6, -165],
      [224.6, -156],
      [315, -179],
      [346.5, -160],
    ])
      street.put("drum", x, 0, z, x, 1, [0x2f6f9a, RED, YELLOW][(x % 3) | 0]);
    // Lanterns over the lanes of the market.
    for (const [x0, x1, y] of [
      [168, 174, 6.3],
      [192, 200, 6.2],
    ])
      for (let z = -203; z < -159; z += 5.5) {
        stone.beam(INK, [x0, y + 0.3, z], [x1, y + 0.3, z], 0.04);
        for (let i = 1; i < 5; i++)
          lantern(
            x0 + ((x1 - x0) * i) / 5,
            y - 0.3 - (i % 3 ? 0.25 : 0),
            z,
            [0xffb04a, 0xff6a3a, 0xfff0d0][((i + round(z)) % 3) | 0] ??
              0xffb04a,
            0.3,
          );
      }
    meshes(scene, stone, shine);
    pics.mesh(
      scene,
      new T.MeshBasicMaterial({
        map: words(),
        alphaTest: 0.4,
        side: T.DoubleSide,
      }),
    );
    // The water, and the beam that goes round over it.
    const [x0, x1, z0, z1] = BASIN,
      sea = waves(),
      water = new Quads();
    water.add(
      [x0, 0.06, z1],
      [x1, 0.06, z1],
      [x1, 0.06, z0],
      [x0, 0.06, z0],
      (x1 - x0) / 17,
      (z1 - z0) / 17,
    );
    water.mesh(
      scene,
      new T.MeshBasicMaterial({ map: sea, side: T.DoubleSide }),
    );
    const beam = new T.Group(),
      cone = new T.ConeGeometry(6, 70, 20, 1, true)
        .translate(0, -35, 0)
        .rotateX(-PI / 2),
      fade = [],
      P = cone.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const k = max(0, 1 - abs(P.getZ(i)) / 70) ** 2 * 0.16;
      fade.push(k, k * 0.92, k * 0.66);
    }
    cone.setAttribute("color", new T.Float32BufferAttribute(fade, 3));
    const ray = new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
      side: T.DoubleSide,
    });
    for (const a of [0, PI]) {
      const one = new T.Mesh(cone, ray);
      one.rotation.y = a;
      beam.add(one);
    }
    beam.position.set(lx, 28, lz);
    scene.add(beam);
    return (clock) => {
      sea.offset.set(sin(clock * 0.13) * 0.1, clock * 0.012);
      beam.rotation.y = clock * 0.35;
    };
  },
};
