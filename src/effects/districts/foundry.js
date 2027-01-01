// The look of the Foundry: rust, soot and everything that still glows. Its layout
// is in src/maps/districts/foundry.js; what a look is made of is told in index.js
// beside this. Undercity borrows the tools at the top.
import * as T from "three";
import {
  HALLS,
  SAW,
  teeth,
  PIPE,
  FURNACE,
  STACKS,
} from "../../maps/districts/foundry.js";
import { collide, groundAt } from "../../core/world.js";
import {
  Street,
  learn,
  box,
  rod,
  slab,
  loft,
  pipe,
  turned,
  limb,
  wheel,
  round,
} from "../street.js";
import { Quads, Cubes, paint, rnd, FONT, INK, CREAM } from "../paint.js";
import { FACE, sheet, stick, spot, fontOf, say } from "../town-parts.js";
const { sin, cos, PI, max, min, abs, sign, hypot, atan2, floor } = Math;

// ------------------------------------------------- tools for both districts
// Corners all round a shape between a circle and a square: a tower that looks
// round and fills the square block one skates against.
export const around = (r, y, n = 28, k = 5, deep = r) =>
  Array.from({ length: n }, (_, i) => {
    const a = -(i / n) * PI * 2,
      [c, s] = [cos(a), sin(a)],
      q = Math.pow(Math.pow(abs(c), k) + Math.pow(abs(s), k), -1 / k);
    return [c * q * r, y, s * q * deep];
  });
// Such a tower from [half its width, height] rows, closed on top.
export const tower = (rows, n, k) =>
  loft([
    ...rows.map(([r, y]) => around(r, y, n, k)),
    around(0.01, rows.at(-1)[1], n, k),
  ]);
// All that `draw` puts on the ground lies in one layer: for shapes that do not
// touch each other.
export const layer = (pen, draw) => {
  const n = pen.n;
  const keep = new Proxy(pen, {
    get(o, k) {
      const f = o[k];
      return typeof f !== "function"
        ? f
        : (...a) => {
            o.n = n;
            return f.apply(o, a);
          };
    },
  });
  draw(keep);
  pen.n = n + 1;
};
// A slope: what is painted on it, its sides, and a frame of struts.
// `bands`: colours of the strips it is laid with, each `step` metres long.
export function incline(kit, skin, w, o) {
  const x = w.axis === "x",
    half = x ? w.hx : w.hz,
    side = x ? w.hz : w.hx,
    at = (l, c, y) => (x ? [w.x + l, y, w.z + c] : [w.x + c, y, w.z + l]),
    lo = -w.s * half,
    long = half * 2,
    len = hypot(long, w.top),
    n = max(2, Math.round(long / (o.step || 2))),
    tilt = atan2(w.top, long),
    turn = (a) =>
      new T.Quaternion().setFromAxisAngle(
        new T.Vector3(x ? 0 : 1, 0, x ? 1 : 0),
        a * w.s * (x ? 1 : -1),
      ),
    beam = (cubes, color, t0, y0, t1, y1, c, thick, wide = thick) => {
      // From one point of the side to another: t along the slope, 0 to 1.
      const a = (t1 - t0) * long,
        b = y1 - y0,
        l = hypot(a, b),
        m = at(lo + (w.s * (t0 + t1) * long) / 2, c, (y0 + y1) / 2);
      cubes.add(
        color,
        ...m,
        x ? l : wide,
        thick,
        x ? wide : l,
        turn(atan2(b, a)),
      );
    };
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n].map((t) => [
      lo + w.s * t * long,
      w.top * t + 0.025,
    ]);
    skin.add(
      at(a[0], -side, a[1]),
      at(a[0], side, a[1]),
      at(b[0], side, b[1]),
      at(b[0], -side, b[1]),
      1,
      1,
      o.bands[i % o.bands.length],
    );
  }
  for (const c of [-side, side]) {
    skin.add(
      at(lo, c, 0),
      at(-lo, c, 0),
      at(-lo, c, w.top),
      at(lo, c, 0.001),
      1,
      1,
      o.flank,
      0.7,
    );
    const out = c + sign(c) * 0.06;
    beam(kit.solid, o.beam, 0, -0.05, 1, w.top - 0.05, out, 0.36, 0.2);
    if (o.light) beam(kit.neon, o.light, 0, 0.14, 1, w.top + 0.14, out, 0.1);
    if (!o.struts) continue;
    const m = max(2, Math.round(long / o.struts));
    for (let i = 1; i <= m; i++) {
      const t = min(0.995, i / m),
        h = w.top * t;
      if (h < 1) continue;
      beam(kit.solid, o.beam, t, 0, t + 1e-4, h - 0.2, out, 0.02, 0.01);
      kit.solid.add(
        o.beam,
        ...at(lo + w.s * t * long, out, h / 2),
        x ? 0.28 : 0.16,
        h,
        x ? 0.16 : 0.28,
      );
      beam(kit.solid, o.beam, (i - 1) / m, 0.1, t, h - 0.3, out, 0.16, 0.12);
    }
  }
  return { at, lo, long, len, tilt, turn };
}
// Puts things along a line, each at a distance from the next, wherever nothing
// solid and no way in is near. `things`: [name, room, size, ...how].
export function along(street, [x0, z0, x1, z1], step, yaw, things, off = []) {
  const len = hypot(x1 - x0, z1 - z0);
  for (let u = step / 2, i = 0; u < len; u += step, i++) {
    const [name, room, size, ...how] = things[i % things.length],
      x = x0 + ((x1 - x0) * u) / len,
      z = z0 + ((z1 - z0) * u) / len;
    if (!name) continue;
    if (collide({ x, y: 0, z }, room).hit || groundAt(x, z, 0.4) > 0.1)
      continue;
    if (off.some((q) => hypot(q[0] - x, q[1] - z) < 3.4)) continue;
    street.put(name, x, 0, z, yaw, size, ...how);
  }
}

// What lies flat on the roofs of a district, so that one can skate over it: panes
// with light below, hatches, and stripes along the edges.
// `plate`: what colour the roof is laid with, if not its own.
export function roofs(kit, rows, pane, stripe, solids, plate) {
  rows.forEach(([x0, x1, z0, z1, top], i) => {
    const w = x1 - x0,
      d = z1 - z0,
      long = w > d,
      n = max(1, floor((long ? w : d) / 6));
    if (plate)
      kit.solid.add(
        plate[i % plate.length],
        (x0 + x1) / 2,
        top + 0.008,
        (z0 + z1) / 2,
        w - 0.2,
        0.016,
        d - 0.2,
      );
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n,
        x = long ? x0 + w * t : (x0 + x1) / 2 + (i % 2 ? 1 : -1) * w * 0.12,
        z = long ? (z0 + z1) / 2 + (i % 2 ? 1 : -1) * d * 0.12 : z0 + d * t;
      if (
        solids.some(
          (b) =>
            b.top > top + 0.1 &&
            abs(x - b.x) < b.hx + 2 &&
            abs(z - b.z) < b.hz + 2,
        )
      )
        continue;
      const [a, b] = long ? [3, 2] : [2, 3];
      kit.solid.add(0x2c2a36, x, top + 0.02, z, a + 0.3, 0.04, b + 0.3);
      if ((i + k) % 4 === 3) continue;
      for (const s of [-1, 1])
        kit.neon.add(
          pane[(i + k) % pane.length],
          x + (long ? (s * a) / 4 : 0),
          top + 0.035,
          z + (long ? 0 : (s * b) / 4),
          long ? a / 2 - 0.12 : a,
          0.03,
          long ? b : b / 2 - 0.12,
        );
    }
    const c = stripe[i % stripe.length];
    for (const s of [-1, 1]) {
      kit.solid.add(
        c,
        (x0 + x1) / 2 + s * (w / 2 - 0.7),
        top + 0.02,
        (z0 + z1) / 2,
        0.35,
        0.02,
        d - 1.1,
      );
      kit.solid.add(
        c,
        (x0 + x1) / 2,
        top + 0.02,
        (z0 + z1) / 2 + s * (d / 2 - 0.7),
        w - 1.1,
        0.02,
        0.35,
      );
    }
  });
}

// ------------------------------------------------------------------ colours
const STEEL = 0x5a5660,
  DARK = 0x332e3a,
  RUST = 0xb4593a,
  OXIDE = 0x8c3d33,
  TEAL = 0x4a8a88,
  BONE = 0xd8c6ac,
  CONCRETE = 0xa8998e,
  YELLOW = 0xffb52a,
  HOT = 0xff7a26,
  WHITE_HOT = 0xffd88a;
const PAINT = [RUST, TEAL, 0xc9873a, 0x6f6670, 0xa84a3a, 0x86929a, 0x3f6f86];

// ---------------------------------------------------------- what is modelled
const hoop = (m, r, y, h, color, n = 28, k = 5, lit = 0) =>
  m.add(
    loft([
      around(r - 0.1, y - h / 2, n, k),
      around(r + 0.16, y - h / 2, n, k),
      around(r + 0.16, y + h / 2, n, k),
      around(r - 0.1, y + h / 2, n, k),
    ]),
    color,
    [0, 0, 0],
    null,
    lit,
  );
// A walk round a tower with a rail of pipe.
const gangway = (m, r, y, k = 5) => {
  hoop(m, r + 0.3, y, 0.18, DARK, 24, k);
  for (const h of [0.5, 1])
    m.add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          around(r + 0.42, y + h, 20, k).map((p) => new T.Vector3(...p)),
          true,
        ),
        40,
        0.045,
        4,
        true,
      ),
      YELLOW,
    );
  for (const p of around(r + 0.42, y + 0.5, 12, k))
    m.add(rod(0.045, 1, 5), YELLOW, p);
};
const ladder = (m, x, z, y0, y1) => {
  for (const s of [-0.28, 0.28])
    m.add(box(0.07, y1 - y0, 0.07, 0), YELLOW, [x + s, (y0 + y1) / 2, z]);
  for (let y = y0 + 0.4; y < y1; y += 0.8)
    m.add(box(0.5, 0.06, 0.06, 0), YELLOW, [x, y, z]);
};
learn({
  // The blast furnace, from the roof of the cast house up. Its stages are those
  // of FURNACE in the layout.
  furnace(m) {
    const [[a, ya], [b, yb], [c, yc]] = FURNACE.stages;
    m.add(
      tower(
        [
          [a, 5.5],
          [a, 13],
        ],
        32,
      ),
      0x443c48,
    );
    // The hearth glows through its holes, a pipe of hot wind runs round it.
    for (let i = 0; i < 4; i++)
      for (const u of [-3.6, -1.2, 1.2, 3.6]) {
        const t = (i * PI) / 2,
          p = [
            sin(t) * (a + 0.05) + cos(t) * u,
            7.7,
            cos(t) * (a + 0.05) - sin(t) * u,
          ];
        m.add(box(1.1, 1.9, 0.3, 0.12), DARK, p, [0, t, 0]);
        m.add(box(0.7, 1.4, 0.36, 0.1), HOT, p, [0, t, 0], 1);
        m.add(box(0.34, 0.9, 0.4, 0), WHITE_HOT, p, [0, t, 0], 1);
        m.add(
          limb(
            [
              [p[0] * 1.02, 8.9, p[2] * 1.02, 0.2],
              [p[0] * 1.14, 9.6, p[2] * 1.14, 0.24],
              [p[0] * 1.16, 10.6, p[2] * 1.16, 0.3],
            ],
            6,
          ),
          BONE,
        );
      }
    m.add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          around(a + 1.1, 11, 24, 4).map((p) => new T.Vector3(...p)),
          true,
        ),
        48,
        0.62,
        8,
        true,
      ),
      BONE,
    );
    // The stack: plates in rust red, hoops, and seams that let the heat out.
    m.add(
      tower(
        [
          [a, 13],
          [a - 0.1, 18],
          [a - 0.25, ya],
        ],
        32,
      ),
      RUST,
    );
    for (const y of [16.2, 18.8, 21.4, 24]) hoop(m, a, y, 0.5, OXIDE, 32);
    for (let i = 0; i < 4; i++)
      for (const [u, y0, y1] of [
        [-3.9, 16.6, 18.4],
        [-1.4, 19.2, 21],
        [1.4, 16.6, 18.4],
        [3.9, 19.2, 21],
        [-3.9, 21.8, 23.6],
        [1.4, 21.8, 23.6],
      ]) {
        const t = (i * PI) / 2,
          y = (y0 + y1) / 2,
          p = [sin(t) * a + cos(t) * u, y, cos(t) * a - sin(t) * u];
        m.add(box(1.5, y1 - y0, 0.26, 0), 0x6a3028, p, [0, t, 0]);
        for (const o of [-0.42, 0, 0.42])
          m.add(
            box(0.16, y1 - y0 - 0.3, 0.34, 0),
            o ? HOT : WHITE_HOT,
            [p[0] + cos(t) * o, y, p[2] - sin(t) * o],
            [0, t, 0],
            1,
          );
      }
    hoop(m, a, ya - 0.1, 0.24, YELLOW, 32);
    m.add(
      tower(
        [
          [b, ya],
          [b, ya + 2],
          [b - 0.5, yb],
        ],
        28,
      ),
      0xc9703c,
    );
    for (const y of [27.5, 30, 32.5]) hoop(m, b - 0.15, y, 0.4, OXIDE);
    gangway(m, b - 0.3, yb - 0.3);
    m.add(
      tower(
        [
          [c, yb],
          [c, yc],
        ],
        20,
        4,
      ),
      0x6a5f68,
    );
    for (const y of [36.5, 39.5, 42.5]) hoop(m, c, y, 0.3, DARK, 20, 4);
    gangway(m, c + 0.2, yc - 0.4, 4);
    // Four pipes take the gas off its head and come together above it.
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        m.add(
          limb(
            [
              [sx * 2.6, yb - 1, sz * 2.6, 0.75],
              [sx * 3.6, yb + 4, sz * 3.6, 0.75],
              [sx * 3.5, yb + 11, sz * 3.5, 0.75],
              [sx * 2, yb + 16, sz * 2, 0.75],
              [0, yb + 18, 0, 0.8],
            ],
            9,
          ),
          BONE,
        );
        for (const y of [yb + 5, yb + 9])
          m.add(rod(0.92, 0.3, 10), OXIDE, [sx * 3.55, y, sz * 3.55]);
      }
    m.add(rod(1.3, 4, 12), OXIDE, [0, yb + 18, 0]);
    m.add(rod(0.3, 5, 8), STEEL, [0, yb + 22, 0]);
    m.add(box(0.7, 0.7, 0.7, 0.2), 0xff3a2a, [0, yb + 24.6, 0], null, 1);
    // And one thick one brings it down to the stoves.
    m.add(
      limb(
        [
          [0, yb + 18, 0, 1.15],
          [6, yb + 19, -2, 1.15],
          [13, yb + 12, -5, 1.15],
          [22, yb - 1, -9, 1.15],
          [27, 27, -11, 1.3],
          [28, 24, -11, 1.5],
        ],
        12,
      ),
      BONE,
    );
    ladder(m, 2.4, a + 0.2, 14, ya);
  },
  // A stove for the hot wind: as high as the block is, with a dome.
  stove(m, color) {
    m.add(
      tower(
        [
          [3.8, 0],
          [3.8, 23.5],
          [3.5, 25.4],
          [2.7, 26.9],
          [1.4, 27.8],
        ],
        24,
        4.4,
      ),
      color,
    );
    for (const y of [1, 7, 13, 19, 23.6]) hoop(m, 3.72, y, 0.4, DARK, 24, 4.4);
    for (const s of [-1, 1]) {
      m.add(box(1.7, 2.3, 0.4, 0.1), DARK, [0, 2, s * 3.8]);
      m.add(box(1.2, 1.7, 0.5, 0.1), HOT, [0, 2, s * 3.82], null, 0.9);
    }
    m.add(rod(0.6, 1.2, 10), OXIDE, [0, 28.2, 0]);
    gangway(m, 3.6, 22.6, 4.4);
    ladder(m, 1.9, 3.95, 0.4, 22.6);
  },
  stack(m, h) {
    const n = 16,
      r = (y) => 2.3 - (0.75 * y) / h;
    for (let y = 0, i = 0; y < h - 1; y += 6, i++)
      m.add(
        rod(r(y), min(6, h - y), n, r(min(h, y + 6))),
        y > h - 19
          ? i % 2
            ? 0xe8dccb
            : 0xc8402e
          : i % 2
            ? 0x9a4a3c
            : 0x8c4236,
        [0, y + min(6, h - y) / 2, 0],
      );
    for (const y of [0.6, h * 0.33, h * 0.62, h - 0.4])
      m.add(rod(r(y) + 0.22, 0.7, n), 0x4a3438, [0, y, 0]);
    m.add(rod(r(h) - 0.25, 0.1, n), 0x1a1218, [0, h + 0.01, 0]);
    for (const a of [0.8, 2.9, 5])
      m.add(
        box(0.4, 0.4, 0.4, 0.1),
        0xff3a2a,
        [sin(a) * 1.9, h - 2, cos(a) * 1.9],
        null,
        1,
      );
    ladder(m, 0, 2.25, 17, h - 3);
  },
  silo(m, color, stripe) {
    m.add(
      tower(
        [
          [4.95, 0.7],
          [4.95, 15.9],
          [4.8, 16],
        ],
        28,
      ),
      color,
    );
    hoop(m, 4.86, 0.4, 0.8, DARK);
    for (let y = 4; y < 15.5; y += 1.9) hoop(m, 4.86, y, 0.12, 0x6a5c5a);
    hoop(m, 4.88, 12.4, 2, stripe);
    hoop(m, 4.9, 15.8, 0.3, DARK);
    ladder(m, 2.6, 5.1, 0.4, 15.9);
  },
  // A gas holder: a bell that goes up and down in three sleeves, 2r wide.
  holder(m, r, h) {
    for (let k = 0; k < 3; k++) {
      const y0 = (k * h) / 3,
        y1 = ((k + 1) * h) / 3,
        w = r - 0.05 - k * 0.12;
      m.add(
        tower(
          [
            [w, y0],
            [w, y1],
          ],
          36,
        ),
        [TEAL, 0x5a9a92, 0x6aa89c][k],
      );
      hoop(m, w, y1 - 0.25, 0.5, k === 2 ? BONE : 0x2f5a5c, 36);
      // Slanting rails that it screws itself up on.
      for (let i = 0; i < 4; i++)
        for (let u = -r + 1.4; u < r - 1.2; u += r / 2.6) {
          const t = (i * PI) / 2;
          m.add(
            box(0.22, hypot(y1 - y0, 1.6), 0.18, 0),
            0x2f5a5c,
            [
              sin(t) * w + cos(t) * (u + 0.5),
              (y0 + y1) / 2,
              cos(t) * w - sin(t) * (u + 0.5),
            ],
            [0, t, 0.42],
          );
        }
    }
    m.add(rod(1.1, 0.24, 14), 0x2f5a5c, [0, h + 0.02, 0]);
  },
  // One tooth of a roof, `w` wide, its glass towards +z.
  tooth(m, w, color) {
    const { high, low, lip, run } = SAW,
      h = high - low,
      deep = run - 0.5,
      a = atan2(h, deep),
      l = hypot(h, deep);
    for (let i = 0, n = Math.round(w / 1.15); i < n; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / n;
      m.add(
        box(w / n + 0.02, 0.1, l, 0),
        i % 7 === 3 ? 0x9a8f8a : color,
        [x, h / 2 - 0.03 + (i % 2) * 0.05, -deep / 2],
        [-a, 0, 0],
      );
    }
    for (const s of [-1, 1]) {
      m.add(
        slab(
          [
            [-deep, -0.3],
            [0, -0.3],
            [0, h],
            [-deep, 0],
          ],
          0.1,
          0,
        ),
        0x6a4a42,
        [s * (w / 2 - 0.02), 0, 0],
        [0, -PI / 2, 0],
      );
      m.add(
        box(0.2, 0.2, l, 0),
        DARK,
        [s * (w / 2), h / 2, -deep / 2],
        [-a, 0, 0],
      );
    }
    // A wall of glass with the lamps of the hall behind it.
    m.add(box(w, h + 0.1, 0.2, 0), 0x3a2f38, [0, h / 2, lip - 0.14]);
    const n = Math.round(w / 2.5);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / n;
      for (const [y, k] of [
        [0.95, 0.7],
        [2.1, 1],
      ])
        m.add(
          box(w / n - 0.34, 0.96, 0.1, 0),
          (i * 7 + floor(w)) % 5 === 1 ? 0x58708c : k < 1 ? 0xf0a45a : 0xffcf86,
          [x, y, lip - 0.03],
          null,
          0.85,
        );
      m.add(box(0.07, 2.1, 0.16, 0), DARK, [x, 1.5, lip - 0.02]);
    }
    m.add(box(w + 0.2, 0.26, 0.5, 0), DARK, [0, h - 0.1, lip / 2]);
  },
  // A bin of concrete full of ore, 10 m by 12 m and 3.6 m high.
  bin(m, ore) {
    m.add(box(9.9, 3.3, 11.9, 0), 0x8a7c76, [0, 1.65, 0]);
    for (const s of [-1, 1]) {
      m.add(box(0.5, 0.5, 12, 0), CONCRETE, [s * 4.75, 3.35, 0]);
      m.add(box(10, 0.5, 0.5, 0), CONCRETE, [0, 3.35, s * 5.75]);
      for (let k = -2; k <= 2; k++)
        m.add(box(0.4, 3.3, 0.5, 0), CONCRETE, [s * 4.95, 1.65, k * 2.7]);
      for (let k = -1.5; k <= 1.5; k++)
        m.add(box(0.5, 3.3, 0.4, 0), CONCRETE, [k * 2.9, 1.65, s * 5.95]);
      m.add(box(0.06, 0.5, 11.4, 0), YELLOW, [s * 5.02, 2.6, 0]);
    }
    const c = new T.Color(ore);
    for (let i = 0; i < 46; i++) {
      const x = (rnd() - 0.5) * 8,
        z = (rnd() - 0.5) * 10,
        r = 0.8 + rnd() * 1.1;
      m.add(
        new T.IcosahedronGeometry(1, 0),
        c
          .clone()
          .multiplyScalar(0.7 + rnd() * 0.55)
          .getHex(),
        [x, 3.3, z],
        [rnd() * 3, rnd() * 3, 0],
        0,
        [r, 0.4, r],
      );
    }
  },
  // A wagon for ore, 9 m by 3.2 m and 3.2 m high.
  wagon(m, color, load) {
    m.add(
      loft([
        around(2.6, 0.95, 16, 8, 0.9),
        around(4.35, 2.1, 16, 9, 1.5),
        around(4.4, 3.1, 16, 10, 1.56),
        around(4.2, 3.1, 16, 10, 1.4),
        around(4.1, 2.9, 16, 10, 1.3),
        around(0.1, 3.05, 16, 10, 0.1),
      ]),
      color,
    );
    m.add(box(8.7, 0.28, 1.5, 0), DARK, [0, 0.95, 0]);
    for (let k = 0; k < 15; k++)
      m.add(
        new T.IcosahedronGeometry(1, 0),
        load,
        [-3.6 + k * 0.51, 2.98, (k % 3) * 0.7 - 0.7],
        [k, k * 2, 0],
        0,
        [0.8, 0.26, 0.6],
      );
    for (const s of [-1, 1]) {
      for (let k = -3; k <= 3; k++)
        m.add(box(0.14, 1.3, 0.12, 0), DARK, [k * 1.35, 2.5, s * 1.57]);
      m.add(box(8.8, 0.16, 0.14, 0), BONE, [0, 3.1, s * 1.56]);
      for (const x of [-3.2, -2.1, 2.1, 3.2])
        wheel(m, x, 0.48, 0.48, 0.2, 0x8a8088, s * 0.75);
      for (const x of [-2.65, 2.65])
        m.add(box(2, 0.34, 0.16, 0.04), DARK, [x, 0.62, s * 0.95]);
    }
    for (const s of [-1, 1])
      m.add(rod(0.2, 0.3, 8), STEEL, [s * 4.5, 1, 0], [0, 0, PI / 2]);
  },
  // What is left of two or three cars.
  cubes(m, ...tones) {
    m.add(box(5.7, 2.2, 4.9, 0), DARK, [0, 1.2, 0]);
    for (let i = 0; i < 17; i++) {
      const s = i % 4,
        t = (s * PI) / 2,
        long = s % 2 ? 2.35 : 2.75,
        u = (rnd() - 0.5) * (s % 2 ? 3.6 : 3),
        out = s % 2 ? 2.75 : 2.35;
      m.add(
        box(1.5 + rnd() * 1.4, 0.5 + rnd() * 0.6, 0.5, 0.1),
        tones[i % tones.length],
        [
          sin(t) * out + cos(t) * u,
          0.35 + rnd() * 1.7,
          cos(t) * out - sin(t) * u,
        ],
        [(rnd() - 0.5) * 0.3, t, (rnd() - 0.5) * 0.35],
      );
      void long;
    }
    for (let i = 0; i < 6; i++)
      m.add(
        box(2.1, 0.22, 2.5, 0.06),
        tones[(i + 1) % tones.length],
        [-1.9 + (i % 3) * 1.9, 2.28, i < 3 ? -1.25 : 1.25],
        [0, (rnd() - 0.5) * 0.12, 0],
      );
    m.add(rod(0.4, 0.24, 12), 0x1a1a22, [1.6, 1, 2.5], [PI / 2, 0, 0]);
    m.add(rod(0.2, 0.3, 10), 0xc8ccd4, [1.6, 1, 2.52], [PI / 2, 0, 0]);
  },
  // A leg of a bridge, `h` high.
  trestle(m, h) {
    m.add(box(1.5, 0.5, 1.5, 0.08), CONCRETE, [0, 0.25, 0]);
    for (const x of [-0.36, 0.36])
      for (const z of [-0.36, 0.36])
        m.add(box(0.24, h, 0.24, 0), OXIDE, [x, h / 2, z]);
    for (let y = 1, i = 0; y < h - 0.8; y += 1.5, i++)
      for (const t of [0, PI / 2])
        for (const s of [-1, 1])
          m.add(
            box(0.1, 1.7, 0.1, 0),
            OXIDE,
            t ? [s * 0.4, y + 0.5, 0] : [0, y + 0.5, s * 0.4],
            t ? [i % 2 ? 0.5 : -0.5, 0, 0] : [0, 0, i % 2 ? 0.5 : -0.5],
          );
  },
  // The magnet of the crane on its ropes, seen from its rail down.
  magnet(m, drop) {
    m.add(box(3.4, 1.3, 2.6, 0.1), STEEL, [0, -0.7, 0]);
    for (const x of [-0.8, 0.8])
      for (const z of [-0.4, 0.4])
        m.add(rod(0.05, drop, 5), INK, [x, -drop / 2, z]);
    m.add(rod(1.9, 0.9, 20, 1.5), 0xe0a020, [0, -drop, 0]);
    m.add(rod(1.95, 0.3, 20), DARK, [0, -drop - 0.5, 0]);
    for (let i = 0; i < 5; i++)
      m.add(
        box(1.8, 0.4, 1, 0.08),
        PAINT[i],
        [cos(i * 1.3) * 0.9, -drop - 0.95 - (i % 2) * 0.3, sin(i * 1.3) * 0.9],
        [0.3 * (i % 3), i, 0.25],
      );
  },
  // A ladle on feet, full to the brim.
  ladle(m) {
    m.add(
      turned(
        [
          [0, 0.5],
          [1, 0.5],
          [1.25, 0.9],
          [1.6, 2.5],
          [1.72, 2.55],
          [1.72, 2.8],
          [1.5, 2.8],
          [1.42, 2.55],
          [0, 2.55],
        ],
        18,
      ),
      0x5a4a4c,
    );
    m.add(rod(1.45, 0.06, 18), WHITE_HOT, [0, 2.6, 0], null, 1);
    m.add(rod(1.74, 0.24, 18), OXIDE, [0, 1.6, 0]);
    for (const s of [-1, 1]) {
      m.add(box(0.5, 2, 0.8, 0.06), DARK, [s * 1.85, 1, 0]);
      m.add(rod(0.3, 0.7, 10), STEEL, [s * 1.8, 1.9, 0], [0, 0, PI / 2]);
    }
  },
  // A rack of pipes with a wheel to turn, against a wall.
  valves(m, color) {
    for (const [x, c] of [
      [-1.1, color],
      [-0.35, BONE],
      [0.5, STEEL],
    ]) {
      m.add(
        pipe(
          [
            [x, 0, 0.34],
            [x, 1.5, 0.34],
            [x, 3.6, 0.34],
            [x + 0.5, 4, 0.34],
            [x + 2.2, 4, 0.34],
          ],
          0.2,
          16,
          8,
        ),
        c,
      );
      m.add(rod(0.3, 0.16, 10), DARK, [x, 1, 0.34]);
      m.add(rod(0.3, 0.16, 10), DARK, [x, 2.9, 0.34]);
    }
    m.add(new T.TorusGeometry(0.42, 0.07, 6, 16), 0xe0402a, [-0.35, 1.9, 0.72]);
    for (const t of [0, PI / 2])
      m.add(box(0.8, 0.07, 0.07, 0), 0xe0402a, [-0.35, 1.9, 0.72], [0, 0, t]);
    m.add(rod(0.26, 0.1, 14), CREAM, [0.5, 1.9, 0.6], [PI / 2, 0, 0], 0.4);
    m.add(box(0.03, 0.2, 0.05, 0), 0xe0402a, [0.53, 1.96, 0.66], [0, 0, -0.6]);
  },
  // A drum of cable on its side.
  reel(m, color) {
    for (const s of [-1, 1])
      m.add(rod(1.15, 0.14, 20), 0xa8794a, [0, 1.15, s * 0.6], [PI / 2, 0, 0]);
    m.add(rod(0.85, 1.1, 18), color, [0, 1.15, 0], [PI / 2, 0, 0]);
    m.add(rod(0.2, 1.4, 10), DARK, [0, 1.15, 0], [PI / 2, 0, 0]);
  },
});

// -------------------------------------------------------------------- pictures
// Three murals, the inside of the cast house, and the names over the avenue.
const CELL = {
  heron: [0, 0.5, 0.5, 0.5],
  boot: [0.5, 0.5, 0.5, 0.5],
  cat: [0, 0, 0.5, 0.5],
  inside: [0.5, 0.25, 0.5, 0.25],
  name: [0.5, 0.125, 0.5, 0.125],
  number: [0.5, 0, 0.5, 0.125],
};
const pictures = () =>
  paint(
    1024,
    1024,
    (g) => {
      const into = (x, y, w, h, f) => {
          g.save();
          g.beginPath();
          g.rect(x, y, w, h);
          g.clip();
          g.translate(x, y);
          f();
          g.restore();
        },
        disc = (c, x, y, r) => {
          g.fillStyle = c;
          g.beginPath();
          g.arc(x, y, r, 0, 7);
          g.fill();
        },
        path = (c, d, wide) => {
          const p = new Path2D(d);
          if (wide) {
            g.strokeStyle = c;
            g.lineWidth = wide;
            g.lineCap = g.lineJoin = "round";
            g.stroke(p);
          } else {
            g.fillStyle = c;
            g.fill(p);
          }
        };
      // A heron with feathers of fire in front of a low sun.
      into(0, 0, 512, 512, () => {
        g.fillStyle = "#12555e";
        g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 8; i++) {
          g.fillStyle = i % 2 ? "#1a6a70" : "#15606a";
          g.fillRect(0, 330 + i * 24, 512, 13);
        }
        disc("#ff8a3a", 300, 210, 168);
        disc("#ffb548", 300, 210, 136);
        disc("#ffd98a", 300, 210, 98);
        path(
          "#0d3038",
          "M0 512 V400 H60 V330 H84 V400 H130 V360 H190 V420 H300 V380 H330 V300 H352 V380 H420 V430 H512 V512Z",
        );
        path(
          "#f6efe0",
          "M70 290 C130 190 250 190 330 250 C370 280 400 250 392 200 C384 150 350 130 352 96 C354 62 398 50 424 74 L500 92 L424 100 C400 104 396 120 412 150 C440 210 430 290 360 322 C280 358 150 350 70 290Z",
        );
        path(
          "#e0452f",
          "M60 288 C20 250 30 200 8 170 C70 180 110 220 150 244 C100 200 110 150 92 120 C150 140 190 190 220 232 C190 180 200 140 196 110 C250 150 270 210 290 262 C230 330 120 330 60 288Z",
        );
        path(
          "#ff9a3a",
          "M90 276 C70 250 66 230 56 212 C100 226 140 252 170 270 C140 240 142 210 138 190 C180 210 210 246 236 276 C190 306 130 304 90 276Z",
        );
        disc("#12333a", 398, 78, 8);
        path("#12333a", "M392 60 C360 30 330 30 300 44", 9);
        path(
          "#f0b040",
          "M250 336 L240 420 L230 486 M240 486 L206 498 M300 330 L322 400 L306 486 M306 486 L340 498",
          9,
        );
      });
      // A skate with wheels of fire.
      into(512, 0, 512, 512, () => {
        g.fillStyle = "#f0a83a";
        g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 16; i++) {
          g.fillStyle = i % 2 ? "#e8902c" : "#f6bc52";
          g.beginPath();
          g.moveTo(240, 300);
          g.arc(240, 300, 600, (i * PI) / 8, ((i + 1) * PI) / 8);
          g.fill();
        }
        g.fillStyle = "rgba(160,50,40,.9)";
        g.font = fontOf(250);
        g.textAlign = "center";
        g.fillText(say("鉄", "K"), 396, 236);
        path(
          "#2a1c34",
          "M120 40 L286 40 L292 190 C330 220 420 220 440 290 L440 342 L100 342 C90 250 130 180 120 40Z",
        );
        path(
          "#e23d6a",
          "M134 54 L272 54 L278 196 C320 232 408 236 424 292 L116 292 C112 230 142 170 134 54Z",
        );
        path("#fff3dc", "M130 84 H274 V112 H130Z M112 296 H430 V322 H112Z");
        path(
          "#fff3dc",
          "M196 140 L286 130 M200 168 L290 160 M202 196 L300 192",
          9,
        );
        path("#2a1c34", "M96 342 H446 L420 382 H130Z");
        for (const x of [142, 226, 310, 394]) {
          path(
            "#e0452f",
            `M${x + 30} 380 C${x - 20} 350 ${x - 90} 400 ${x - 120} 384 C${x - 90} 420 ${x - 110} 430 ${x - 128} 446 C${x - 70} 450 ${x - 20} 470 ${x + 10} 446Z`,
          );
          disc("#2a1c34", x, 416, 40);
          disc("#36c8c0", x, 416, 29);
          disc("#fff3dc", x, 416, 11);
        }
      });
      // A cat asleep round the chimneys.
      into(0, 512, 512, 512, () => {
        g.fillStyle = "#2b2452";
        g.fillRect(0, 0, 512, 512);
        disc("#ffe6a8", 92, 92, 56);
        disc("#2b2452", 116, 78, 50);
        for (let i = 0; i < 40; i++)
          disc("#9a8ae0", (i * 137) % 512, (i * 71) % 220, 1.5 + (i % 3));
        path(
          "#e0684a",
          "M150 400 V190 H196 V400Z M236 400 V130 H290 V400Z M336 400 V210 H380 V400Z",
        );
        path(
          "#f4e6d0",
          "M150 214 H196 V236 H150Z M236 158 H290 V182 H236Z M336 234 H380 V256 H336Z",
        );
        path(
          "#b8a8f0",
          "M172 180 C140 140 200 130 176 84 M262 120 C230 84 292 70 262 26 M358 200 C330 160 386 150 360 104",
          15,
        );
        path(
          "#f2a03c",
          "M36 400 C20 290 120 262 214 300 C300 262 470 262 486 380 C496 470 400 486 256 484 C120 486 50 470 36 400Z",
        );
        path(
          "#f2a03c",
          "M330 330 L336 262 L376 300 H424 L462 258 L470 334 C490 400 440 430 400 430 C350 430 318 392 330 330Z",
        );
        path(
          "#fff0da",
          "M364 384 C380 364 420 364 438 384 C430 420 372 420 364 384Z",
        );
        path(
          "#8c3a2a",
          "M352 350 C360 362 374 362 382 350 M418 350 C426 362 440 362 448 350 M392 378 L400 386 L408 378",
          7,
        );
        path(
          "#d86a2c",
          "M96 300 C106 330 96 350 90 366 M146 288 C158 322 148 346 142 366 M200 300 C208 328 200 350 196 366",
          17,
        );
        path("#d86a2c", "M40 420 C120 470 300 400 420 452", 34);
        path("#fff0da", "M404 446 L436 458", 30);
      });
      // Into the cast house: runners of iron, a ladle, people against the light.
      into(512, 512, 512, 256, () => {
        const k = g.createLinearGradient(0, 0, 0, 256);
        k.addColorStop(0, "#5a1f2a");
        k.addColorStop(0.45, "#e0582a");
        k.addColorStop(0.72, "#ffb04a");
        k.addColorStop(1, "#8a3426");
        g.fillStyle = k;
        g.fillRect(0, 0, 512, 256);
        g.fillStyle = "#3a1724";
        for (let x = 20; x < 512; x += 82) g.fillRect(x, 0, 13, 190);
        g.fillRect(0, 34, 512, 14);
        g.fillRect(0, 86, 512, 7);
        path(
          "#fff0b0",
          "M0 226 C140 190 190 240 300 206 C380 180 430 214 512 196 V216 C430 234 380 200 300 226 C190 260 140 210 0 246Z",
        );
        path("#2a1420", "M150 92 H250 L236 168 H164Z M196 48 H204 V92 H196Z");
        path("#fff4c0", "M156 92 H244 V100 H156Z");
        for (const x of [330, 372, 60]) {
          disc("#2a1420", x, 138, 9);
          path(
            "#2a1420",
            `M${x - 11} 150 H${x + 11} L${x + 13} 204 H${x + 3} V176 H${x - 3} V204 H${x - 13}Z`,
          );
        }
      });
      for (const [y, a, b, c, d] of [
        [768, "かがり鋳造所", "THE FOUNDRY", "#2a1a24", "#ffb52a"],
        [896, "第七高炉", "FURNACE 7", "#b4402e", "#fff0d4"],
      ])
        into(512, y, 512, 128, () => {
          g.fillStyle = c;
          g.fillRect(0, 0, 512, 128);
          g.strokeStyle = d;
          g.lineWidth = 5;
          g.strokeRect(7, 7, 498, 114);
          g.fillStyle = d;
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.font = fontOf(58);
          g.fillText(say(a, b), 256, 50, 460);
          g.font = `900 26px ${FONT}`;
          g.fillText(say(b, "EST. 1921"), 256, 100, 460);
        });
    },
    false,
  );

export default {
  kinds: [
    "saw",
    "crest",
    "bin",
    "plate",
    "conveyor",
    "gallery",
    "leg",
    "cast",
    "collar",
    "furnace",
    "skip",
    "stove",
    "stack",
    "billet",
    "silo",
    "wagon",
    "holder",
    "mast",
    "scrap",
    "brink",
    "cubes",
    "crane",
    "mural",
    "portal",
  ],
  ground(pen) {
    const WARM = "#6a4f50",
      PALE = "#7b665f",
      DIRT = "#6a4a40",
      LINE = "#f0a830";
    // The yards, and the pavement round what is built.
    layer(pen, (p) => {
      for (const s of [-1, 1])
        p.rect(WARM, s > 0 ? 9 : -130, s > 0 ? 130 : -9, -349, -148);
    });
    layer(pen, (p) => {
      for (const s of [-1, 1])
        p.rect("#c8b8a8", s * 9.3 - 0.2, s * 9.3 + 0.2, -348, -148);
      p.rect(DIRT, 70.5, 128, -192, -150); // the ore yard
      p.rect(DIRT, -128, -82, -346, -300); // the scrap yard
      p.rect("#4a3c46", 16, 84, -331, -317); // the half pipe
      p.rect("#74605c", -76, -53, -256, -197); // the yard of the studios
      p.rect("#4e3f48", 88, 128, -345, -276);
    });
    layer(pen, (p) => {
      for (const d of [
        ...HALLS.map((h) => h.at),
        [13, 33, -190, -153],
        [13, 34, -266, -207],
        [-51, -13, -255, -197],
        [-51, -13, -344, -302],
        [-80, -64, -344, -302],
        [-126, -98, -236, -200],
        [-92, -76, -236, -198],
        [48, 98, -256, -214],
        [106, 126, -250, -236],
      ])
        p.rect(PALE, d[0] - 1.7, d[1] + 1.7, d[2] - 1.7, d[3] + 1.7);
    });
    // Large slabs, poured at different times, with open joints between them.
    layer(pen, (p) => {
      for (let i = 0; i < 20; i++)
        for (let j = 0; j < 17; j++) {
          const x = -128 + i * 12 + (i > 9 ? 17 : 0),
            z = -346 + j * 11.6,
            k = (i * 7 + j * 5 + ((i * j) % 3)) % 6;
          if (x + 11.5 > 129 || (x < 9 && x + 11.5 > -9) || k > 2) continue;
          p.rect(
            ["#77585a", "#5d4650", "#7f6058"][k],
            x,
            x + 11.5,
            z,
            z + 11.1,
          );
        }
    });
    // Two lines of rails on sleepers, across the whole works.
    for (const [z, parts] of [
      [-186, [[-128, -9]]],
      [
        -284,
        [
          [-128, -9],
          [9, 88],
        ],
      ],
    ])
      for (const [x0, x1] of parts) {
        layer(pen, (p) => p.rect("#493a40", x0, x1, z - 2.1, z + 2.1));
        layer(pen, (p) => p.line("#7a5c50", 2.9, x0, z, x1, z, 0.42));
        layer(pen, (p) => {
          for (const s of [-0.75, 0.75])
            p.rect("#c4b8b8", x0, x1, z + s - 0.07, z + s + 0.07);
        });
      }
    // Steel plates, lanes and stripes of warning.
    layer(pen, (p) => {
      for (let i = 0; i < 46; i++) {
        const a = (i * 61.8) % 238,
          x = a < 119 ? 10 + a : -129 + a - 119,
          z = -152 - ((i * 37.7) % 190),
          w = 1.6 + (i % 3);
        p.rect(i % 2 ? "#6e5d66" : "#52424c", x, x + w, z, z + w * 0.7);
      }
    });
    layer(pen, (p) => {
      p.line(LINE, 0.22, 66, -150, 66, -199, 3);
      p.line(LINE, 0.22, 10, -200, 128, -200, 3);
      p.line(LINE, 0.22, 41.5, -206, 41.5, -272, 3);
      p.line(LINE, 0.22, 10, -293.5, 88, -293.5, 3);
      p.line(LINE, 0.22, 10, -275, 128, -275, 3);
      p.line(LINE, 0.22, -128, -181, -10, -181, 3);
      p.line(LINE, 0.22, -65, -150, -65, -178, 3);
      p.line(LINE, 0.22, -128, -293.5, -10, -293.5, 3);
      p.line(LINE, 0.22, -128, -273, -10, -273, 3);
      p.line(LINE, 0.22, -57.5, -302, -57.5, -345, 3);
      for (const [x0, x1, z] of [
        [60, 72, -198.6],
        [64, 68, -273.6],
        [112, 117, -152.4],
      ])
        for (let x = x0; x < x1 - 0.4; x += 1.2)
          p.shape(
            "#ffb52a",
            [x, z - 0.6],
            [x + 0.6, z - 0.6],
            [x + 1.2, z + 0.6],
            [x + 0.6, z + 0.6],
          );
    });
    pen.word("FURNACE", 66, -176, 3.4, "#f0a830", PI);
    pen.word("STUDIOS", -64, -204, 2.4, "#f4dcb0", 0);
    // Iron on its way from the cast house to the moulds, under glass.
    layer(pen, (p) => {
      for (const [x0, z0, x1, z1] of [
        [44, -256, 44, -270],
        [44, -270, 100, -270],
        [56, -211, 56, -204],
        [14, -204, 56, -204],
      ])
        p.line("#3a2a30", 1.5, x0, z0, x1, z1);
    });
    layer(pen, (p) => {
      for (const [x0, z0, x1, z1] of [
        [44, -256, 44, -270],
        [44, -270, 100, -270],
        [56, -211, 56, -204],
        [14, -204, 56, -204],
      ])
        p.line("#ff9a3a", 0.8, x0, z0, x1, z1);
    });
  },
  dress(kit, parts, mine) {
    const { scene, solid, neon, pools } = kit,
      { street, halos, wire } = parts,
      far = new Street(), // what one sees from afar: never left out
      skin = new Quads(), // plates
      art = new Quads(),
      tubes = new Cubes(),
      { boxes, wedges, rails, layout } = mine,
      tube = (color, a, b, r) => {
        const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
          l = d.length();
        tubes.add(
          color,
          (a[0] + b[0]) / 2,
          (a[1] + b[1]) / 2,
          (a[2] + b[2]) / 2,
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

    // The channels of iron light the ground beside them.
    for (let x = 18; x < 100; x += 9) {
      if (x > 44) pools.add(0xd86a30, x, 0.06, -270, 7, 1, 4);
      if (x < 56) pools.add(0xd86a30, x, 0.06, -204, 7, 1, 4);
    }
    // ------------------------------------------------------------- the blocks
    let w = 0,
      s = 0,
      c = 0,
      n = 0,
      v = 0;
    for (const b of boxes) {
      const { kind } = b;
      if (kind === "bin")
        street.put(
          "bin",
          b.x,
          0,
          b.z,
          0,
          1,
          [0x9a4a30, 0x54505c, 0xa87a48, 0x7a3a34][n++ % 4],
        );
      else if (kind === "stove") far.put("stove", b.x, 0, b.z, PI / 2, 1, TEAL);
      else if (kind === "stack") far.put("stack", b.x, 0, b.z, PI, 1, b.top);
      else if (kind === "silo")
        far.put(
          "silo",
          b.x,
          0,
          b.z,
          0,
          1,
          ...[
            [BONE, RUST],
            [0xb86a44, BONE],
            [0x86a09c, OXIDE],
            [BONE, TEAL],
          ][s++ % 4],
        );
      else if (kind === "holder")
        far.put("holder", b.x, 0, b.z, 0, 1, b.hx, b.top);
      else if (kind === "wagon") {
        street.put(
          "wagon",
          b.x,
          0,
          b.z,
          0,
          1,
          [RUST, TEAL, 0x7a6a74][w % 3],
          [0x4a3c3e, 0xa8603a][w % 2],
        );
        w++;
      } else if (kind === "cubes")
        for (let y = 0; y < b.top - 1; y += 2.4, c++)
          street.put(
            "cubes",
            b.x,
            y,
            b.z,
            c % 2 ? PI : 0,
            1,
            ...[
              [0x9a4a3a, 0x8a929a, 0x3f7f86],
              [0xd0a040, 0x6a7078, 0xb8b0a8],
              [0x4a7a9a, 0xa85a3a, 0xd8cab4],
            ][c % 3],
          );
      else if (kind === "leg")
        street.put("trestle", b.x, b.base, b.z, 0, 1, b.top - b.base);
      else if (kind === "mast") {
        tube(OXIDE, [b.x, 0, b.z], [b.x, b.top, b.z], 0.42);
        for (let y = 2; y < b.top; y += 4)
          tube(DARK, [b.x, y, b.z], [b.x, y + 0.4, b.z], 0.56);
        neon.add(0xffb060, b.x, b.top + 0.2, b.z, 0.4, 0.4, 0.4);
      } else if (kind === "gallery") {
        // A bridge of the conveyor: belt, edges, a truss below.
        whole(b, 0x5a4248);
        const long = b.hx > b.hz,
          len = (long ? b.hx : b.hz) * 2,
          wide = (long ? b.hz : b.hx) * 2,
          put = (cubes, color, u, y, q, l, h, d, rot) =>
            cubes.add(
              color,
              b.x + (long ? u : q),
              y,
              b.z + (long ? q : u),
              long ? l : d,
              h,
              long ? d : l,
              rot,
            );
        put(solid, 0x3c3440, 0, b.top + 0.015, 0, len, 0.03, wide - 1.2);
        for (const e of [-1, 1]) {
          put(
            solid,
            RUST,
            0,
            b.top - 0.3,
            e * (wide / 2 + 0.04),
            len,
            0.5,
            0.14,
          );
          put(
            neon,
            YELLOW,
            0,
            b.top - 0.02,
            e * (wide / 2 + 0.04),
            len,
            0.08,
            0.1,
          );
          put(
            solid,
            OXIDE,
            0,
            b.base - 0.95,
            e * (wide / 2 - 0.3),
            len,
            0.24,
            0.24,
          );
          for (
            let u = -len / 2 + 1.2, i = 0;
            u < len / 2 - 0.6;
            u += 2.4, i++
          ) {
            const t = new T.Quaternion().setFromAxisAngle(
              new T.Vector3(long ? 0 : 1, 0, long ? 1 : 0),
              i % 2 ? 0.95 : -0.95,
            );
            put(
              solid,
              OXIDE,
              u,
              b.base - 0.45,
              e * (wide / 2 - 0.3),
              0.14,
              1.5,
              0.14,
              t,
            );
          }
        }
        for (let u = -len / 2 + 2; u < len / 2 - 1; u += 4)
          put(solid, 0x8a7a72, u, b.top + 0.04, 0, 0.5, 0.03, wide - 1.4);
      } else if (kind === "collar") {
        whole(b, DARK);
        solid.add(
          0x7a6058,
          b.x,
          b.top + 0.012,
          b.z,
          b.hx * 2 - 0.5,
          0.024,
          b.hz * 2 - 0.5,
        );
        for (const side of "nswe") {
          const f = FACE[side](b);
          stick(solid, f, RUST, f[6] / 2, b.top - 0.42, 0.06, f[6], 0.7, 0.14);
          stick(neon, f, HOT, f[6] / 2, b.top - 0.04, 0.08, f[6], 0.09, 0.1);
          for (let u = 1; u < f[6]; u += 2)
            stick(
              solid,
              f,
              u % 4 < 2 ? YELLOW : INK,
              u,
              b.top - 0.42,
              0.15,
              1,
              0.24,
              0.05,
            );
        }
        for (let i = 0; i < 12; i++)
          neon.add(
            0xffb868,
            b.x + ((i % 4) - 1.5) * 4.6,
            b.base - 0.04,
            b.z + (i < 4 ? -8 : i < 8 ? 8 : (i - 9.5) * 3),
            1.4,
            0.06,
            0.3,
          );
      } else if (kind === "brink") {
        whole(b, 0x4a3f48, -0.1);
        solid.add(0x8a7266, b.x, b.top + 0.012, b.z, b.hx * 2, 0.024, b.hz * 2);
        // Its back is a wall of old doors and roofs.
        const f = FACE[b.z > -320 ? "n" : "s"](b);
        for (let u = 0, i = 0; u < f[6] - 0.1; i++) {
          const k = min(f[6] - u, 2.2 + ((i * 7) % 5) * 0.5);
          for (let y = 0, j = 0; y < b.top - 0.2; j++) {
            const h = min(b.top - y, 1.5 + ((i * 3 + j * 5) % 4) * 0.5);
            stick(
              solid,
              f,
              PAINT[(i * 3 + j * 2) % 7],
              u + k / 2,
              y + h / 2,
              0.05 + ((i + j) % 3) * 0.05,
              k - 0.08,
              h - 0.08,
              0.16,
            );
            y += h;
          }
          u += k;
        }
      } else if (kind === "billet") {
        whole(b, 0x6a4640, -0.04);
        for (const e of [-1, 1])
          for (let u = -4; u <= 4; u += 2)
            solid.add(0x8a5a4a, b.x + e * 1.38, 0.5, b.z + u, 0.1, 0.9, 1.7);
        neon.add(0xff8a3a, b.x, 1.005, b.z, 1.5, 0.03, 9.4);
        neon.add(WHITE_HOT, b.x, 1.012, b.z, 0.5, 0.03, 9);
        pools.add(HOT, b.x, 0.07, b.z, 5, 1, 8);
      } else if (kind === "crane") {
        whole(b, 0xe09a24);
        const len = b.hx * 2;
        if (len > 5) {
          for (const e of [-1, 1]) {
            solid.add(
              DARK,
              b.x,
              b.top - 0.5,
              b.z + e * (b.hz + 0.03),
              len,
              0.24,
              0.08,
            );
            for (let u = -len / 2 + 1; u < len / 2; u += 3)
              solid.add(
                INK,
                b.x + u,
                b.top - 0.14,
                b.z + e * (b.hz + 0.04),
                1.4,
                0.24,
                0.08,
              );
          }
          far.put("magnet", b.x + 6, b.base, b.z, 0.3, 1, 3.4);
          neon.add(0xffe2a0, b.x - 8, b.base - 0.05, b.z, 1.6, 0.1, 0.5);
          neon.add(0xffe2a0, b.x + 13, b.base - 0.05, b.z, 1.6, 0.1, 0.5);
        }
      } else if (kind === "mural") {
        whole(b, 0xc8b8a4, -0.02);
        const f = FACE.w(b),
          [x0, y0, x1, y1] = CELL[["boot", "heron", "cat", "heron"][v]],
          tall = min(1, b.top / f[6]);
        v++;
        sheet(art, f, 0.2, f[6] - 0.2, 0.3, b.top - 0.2, 0.02, [
          x0,
          y0 + ((1 - tall) * y1) / 2,
          x1,
          y1 * tall,
        ]);
        for (let u = 2; u < f[6]; u += 4) {
          stick(solid, f, DARK, u, b.top + 0.3, 0.5, 0.1, 0.1, 1);
          stick(neon, f, 0xfff0cc, u, b.top + 0.22, 1, 0.9, 0.12, 0.24);
        }
      } else if (kind === "portal") {
        whole(b, OXIDE);
        if (b.hx > 5) {
          for (const e of [-1, 1]) {
            solid.add(
              DARK,
              b.x,
              b.top + 0.1,
              b.z + e * 0.5,
              b.hx * 2 + 0.4,
              0.3,
              0.3,
            );
            solid.add(
              DARK,
              b.x,
              b.base - 0.1,
              b.z + e * 0.5,
              b.hx * 2 + 0.4,
              0.3,
              0.3,
            );
          }
          for (const side of "ns") {
            const f = FACE[side](b);
            sheet(
              art,
              f,
              5.8,
              14.2,
              b.base + 0.02,
              b.top - 0.02,
              0.06,
              CELL[b.z > -160 ? "name" : "number"],
            );
            for (const u of [3.4, 16.6]) {
              stick(
                solid,
                f,
                DARK,
                u,
                (b.top + b.base) / 2,
                0.1,
                2.4,
                1.5,
                0.1,
              );
              stick(
                neon,
                f,
                side === "n" ? 0xffb52a : HOT,
                u,
                (b.top + b.base) / 2,
                0.16,
                1.9,
                0.9,
                0.06,
              );
            }
          }
          // Pipes run along on top of it, out of reach.
          for (const [o, q, k] of [
            [-0.3, 0.42, BONE],
            [0.5, 0.3, TEAL],
          ])
            tube(
              k,
              [-14, b.top + 0.3 + q, b.z + o],
              [14, b.top + 0.3 + q, b.z + o],
              q,
            );
        } else {
          for (let y = 0.5; y < 3; y += 0.9)
            solid.add(YELLOW, b.x, y, b.z, 0.86, 0.45, 1.06);
          neon.add(0xffc98a, b.x - sign(b.x) * 0.42, 6.4, b.z, 0.08, 4.4, 0.24);
        }
      } else if (kind === "cast") {
        whole(b, 0x4c3a42, -0.5);
        solid.add(0x7a625a, b.x, b.top - 0.02, b.z, b.hx * 2, 0.06, b.hz * 2);
        const [x0, y0, x1, y1] = CELL.inside;
        for (const side of "nswe") {
          const f = FACE[side](b),
            bays = Math.round(f[6] / 6),
            l = f[6] / bays;
          for (let i = 0; i <= bays; i++) {
            const u = min(f[6] - 0.5, max(0.5, i * l));
            stick(solid, f, CONCRETE, u, 2.6, -0.02, 1, 5.2, 0.7);
            stick(solid, f, YELLOW, u, 0.9, 0.34, 1.02, 0.5, 0.05);
          }
          for (let i = 0; i < bays; i++) {
            const a = i * l + 0.5;
            sheet(art, f, a, a + l - 1, 0, 4.4, -0.2, [
              x0 + ((i % 3) * x1) / 3,
              y0,
              x1 / 3,
              y1,
            ]);
            stick(
              solid,
              f,
              DARK,
              a + l / 2 - 0.5,
              4.5,
              -0.04,
              l - 1,
              0.24,
              0.4,
            );
            stick(solid, f, DARK, a + l / 2 - 0.5, 0.45, 0, l - 1, 0.16, 0.16);
            stick(solid, f, DARK, a + l / 2 - 0.5, 1, 0, l - 1, 0.12, 0.12);
            const [px, pz] = spot(f, a + l / 2 - 0.5, 2.2);
            pools.add(HOT, px, 0.07, pz, 5, 1, 5);
          }
          stick(solid, f, RUST, f[6] / 2, 5.5, 0.1, f[6] + 0.3, 1, 0.3);
          stick(solid, f, DARK, f[6] / 2, 5.95, 0.16, f[6] + 0.4, 0.16, 0.4);
        }
      }
    }
    far.put("furnace", FURNACE.x, 0, FURNACE.z);
    halos.add(HOT, FURNACE.x, 9, FURNACE.z, 34, 24, 1);
    halos.add(HOT, FURNACE.x, 20, FURNACE.z, 24, 24, 1);
    for (const h of HALLS)
      for (const [crest] of teeth(h)) {
        const [x0, x1, z0, z1] = h.at,
          x = h.axis === "x";
        street.put(
          "tooth",
          x ? crest : (x0 + x1) / 2,
          SAW.low,
          x ? (z0 + z1) / 2 : crest,
          x ? (h.to * PI) / 2 : h.to > 0 ? 0 : PI,
          1,
          x ? z1 - z0 : x1 - x0,
          h.style === "rust" ? 0xa8583e : 0x7f8a90,
        );
      }

    roofs(
      kit,
      layout.buildings.filter((b) => b[4] !== SAW.low || b[1] - b[0] < 20),
      [0xffc27a, 0xff9a4a, 0x8fb8c8],
      [0xd89a3a, 0xb8a89a, 0xa8503c],
      boxes,
    );
    // ------------------------------------------------------------- the slopes
    for (const q of wedges) {
      if (q.kind === "plate")
        incline(kit, skin, q, {
          bands: [0x8a7670, 0x786660],
          step: 1.5,
          flank: 0x5a4248,
          beam: RUST,
          light: YELLOW,
        });
      else if (q.kind === "conveyor") {
        const { at, lo, long } = incline(kit, skin, q, {
          bands: [0x4c424e, 0x574b57, 0x4c424e, 0x8c6a4a],
          step: 1.6,
          flank: 0x6a4038,
          beam: OXIDE,
          light: YELLOW,
          struts: 4,
        });
        // Lamps on the flanks, and rollers at the edges of the belt.
        const side = q.axis === "x" ? q.hz : q.hx;
        for (let t = 0.3; t < 1; t += 0.14)
          for (const e of [-1, 1])
            neon.add(
              0xffc070,
              ...at(lo + q.s * t * long, e * (side + 0.2), q.top * t - 0.9),
              0.4,
              0.3,
              0.4,
            );
      } else if (q.kind === "skip")
        incline(kit, skin, q, {
          bands: [0x5a4a54, 0x66545c, 0x5a4a54, 0xc8742e],
          step: 1.5,
          flank: 0x4a3440,
          beam: 0xc05a34,
          light: HOT,
          struts: 3.6,
        });
    }
    // The half pipe: sheets of all colours, laid to the curve one rides on.
    {
      const [x0, x1] = PIPE.x,
        curve = [
          [0, 0],
          [3, 0.9],
          [6, 1.8],
          [9, 3.6],
          [10.5, 4.95],
          [12, 6.3],
        ],
        n = 16,
        k = (x1 - x0) / n;
      for (const [z, e] of [
        [PIPE.flat[1], 1],
        [PIPE.flat[0], -1],
      ]) {
        for (let j = 0; j < 5; j++)
          for (let i = 0; i < n; i++) {
            const [a, b] = [curve[j], curve[j + 1]],
              u = x0 + i * k,
              tint = new T.Color(
                [0xa8674c, 0x7e8a90, 0x94705c, 0x5f8a8a, 0x8f7f7a, 0xb88a4a][
                  (i * 5 + j * 7 + (e > 0 ? 0 : 3)) % 6
                ],
              ).multiplyScalar(0.9 + ((i * 3 + j) % 4) * 0.06);
            skin.add(
              [u, a[1] + 0.02, z + e * a[0]],
              [u + k, a[1] + 0.02, z + e * a[0]],
              [u + k, b[1] + 0.02, z + e * b[0]],
              [u, b[1] + 0.02, z + e * b[0]],
              1,
              1,
              tint.getHex(),
            );
            // A seam with its rivets.
            if (i) {
              const t = new T.Quaternion().setFromAxisAngle(
                new T.Vector3(1, 0, 0),
                -atan2(b[1] - a[1], e * (b[0] - a[0])),
              );
              solid.add(
                0x3a3038,
                u,
                (a[1] + b[1]) / 2 + 0.02,
                z + (e * (a[0] + b[0])) / 2,
                0.1,
                0.03,
                hypot(b[0] - a[0], b[1] - a[1]),
                t,
              );
            }
          }
        for (const x of [x0, x1]) {
          for (let j = 0; j < 5; j++) {
            const [a, b] = [curve[j], curve[j + 1]];
            skin.add(
              [x, 0, z + e * a[0]],
              [x, 0, z + e * b[0]],
              [x, b[1], z + e * b[0]],
              [x, a[1] + 0.001, z + e * a[0]],
              1,
              1,
              0x5a4048,
              0.8,
            );
          }
          for (const d of [6, 9, 12]) {
            const h = curve.find((q) => q[0] === d)[1];
            solid.add(OXIDE, x, h / 2, z + e * d, 0.3, h, 0.3);
          }
        }
        for (const x of [x0 + 2, (x0 + x1) / 2, x1 - 2]) {
          street.put(
            "lamp",
            x,
            PIPE.top,
            z + e * 13.9,
            e > 0 ? PI : 0,
            1,
            0xffd9a0,
            0x6a3a34,
            5,
            "yard",
          );
          pools.add(0xffb870, x, 0.06, z - e * 4, 9, 1, 7);
        }
      }
      for (let x = x0 + 4; x < x1; x += 6)
        for (const z of [-328, -320])
          solid.add(0x6a5860, x, 0.012, z, 3.4, 0.02, 2.2);
    }

    // ------------------------------------------------------- pipes one grinds
    for (const r of rails) {
      if (r.kind !== "pipe") continue;
      const a = [r.ax, r.ay - 0.36, r.az],
        b = [r.bx, r.by - 0.36, r.bz],
        k = r.ay < 1.2 ? 0.26 : 0.36,
        n = max(1, Math.round(r.len / 5));
      a[1] = r.ay - k;
      b[1] = r.by - k;
      tube([BONE, TEAL, 0xc8743c][r.id % 3], a, b, k);
      for (let i = 0; i <= n; i++) {
        const t = min(0.985, max(0.015, i / n)),
          p = a.map((q, j) => q + (b[j] - q) * t),
          d = [r.dx * 0.14, r.dy * 0.14, r.dz * 0.14];
        tube(
          DARK,
          p.map((q, j) => q - d[j]),
          p.map((q, j) => q + d[j]),
          k + 0.1,
        );
        if (r.ay < 1.2) solid.add(DARK, p[0], 0.24, p[2], 0.3, 0.5, 0.3);
      }
    }
    // Rings of girders round the gas holders.
    for (const b of boxes) {
      if (b.kind !== "holder") continue;
      const r = b.hx + 1.6;
      for (const y of [b.top + 3.4, b.top + 7.4])
        for (const e of [-1, 1]) {
          tube(
            OXIDE,
            [b.x - r, y, b.z + e * r],
            [b.x + r, y, b.z + e * r],
            0.2,
          );
          tube(
            OXIDE,
            [b.x + e * r, y, b.z - r],
            [b.x + e * r, y, b.z + r],
            0.2,
          );
        }
      for (const e of [-1, 1]) {
        tube(
          OXIDE,
          [b.x - r, b.top + 3.4, b.z + e * r],
          [b.x + r, b.top + 7.4, b.z + e * r],
          0.1,
        );
        tube(
          OXIDE,
          [b.x + r, b.top + 3.4, b.z + e * r],
          [b.x - r, b.top + 7.4, b.z + e * r],
          0.1,
        );
        tube(
          OXIDE,
          [b.x + e * r, b.top + 3.4, b.z - r],
          [b.x + e * r, b.top + 7.4, b.z + r],
          0.1,
        );
        tube(
          OXIDE,
          [b.x + e * r, b.top + 3.4, b.z + r],
          [b.x + e * r, b.top + 7.4, b.z - r],
          0.1,
        );
      }
    }
    // The hot wind comes from the stoves to the furnace, high over the lane.
    tube(BONE, [94, 19, -213], [94, 19, -255], 0.8);
    tube(BONE, [94, 19, -236], [73, 12, -236], 0.8);
    for (const z of [-223, -236, -247])
      tube(DARK, [94, 19, z - 0.3], [94, 19, z + 0.3], 1.05);

    // ------------------------------------------------- what stands about
    const off = [...layout.places.map((q) => q.at), ...layout.capsules],
      green = [0x4a7a4a, 0x6a9a52, 0x86a85a],
      lamp = ["lamp", 0.8, 1, 0xffcf96, 0x5a3c3a, 6, "yard"],
      heavy = [
        ["drum", 0.8, 1, 0xb8452e],
        ["reel", 1.3, 1, 0x3a3440],
        ["drum", 0.8, 1, 0x3f7f80],
        ["crates", 1, 1, 0xa8703a, 0x7a5a40, 0xc08a4a],
        ["cabinet", 1, 1],
        ["cone", 0.6, 1],
        ["ladle", 2.2, 1],
        ["drum", 0.8, 1, 0xd89a2a],
      ],
      nice = [
        ["pot", 0.8, 1.2, 0xb8603a, green],
        ["bench", 1.1, 1],
        ["bike", 1, 1, 0xe2542f],
        ["tree", 1, 0.85, 0, ...green],
        ["standing", 0.8, 1, 0xff9a3a],
        ["bins", 1, 1],
        ["trough", 1.2, 1, 0x8a6a5a, [0xff8a3a, 0xffd04a, 0xf4f0e0]],
      ];
    for (const [line, step, yaw, things] of [
      // The avenue.
      [[10.3, -152, 10.3, -346], 17, -PI / 2, [lamp]],
      [[-10.3, -160, -10.3, -346], 17, PI / 2, [lamp]],
      [[11.2, -156, 11.2, -300], 6.1, -PI / 2, [...nice, ...heavy]],
      [[-11.2, -154, -11.2, -344], 5.7, PI / 2, nice],
      // The street that ends at the furnace, and the one across.
      [[61.2, -150, 61.2, -198], 6, PI / 2, heavy],
      [
        [71.6, -152, 71.6, -196],
        9,
        -PI / 2,
        [lamp, ["reel", 1.3, 1, 0xa8703a]],
      ],
      [[36, -205, 47, -205], 5, 0, heavy],
      [
        [75, -195, 106, -195],
        7,
        PI,
        [lamp, ["drum", 0.8, 1, 0xb8452e], ["cabinet", 1, 1]],
      ],
      [[35.2, -208, 35.2, -268], 5.2, PI / 2, heavy],
      [[46.6, -214, 46.6, -250], 9, -PI / 2, [["ladle", 2, 1], lamp]],
      [
        [86.4, -216, 86.4, -268],
        8,
        -PI / 2,
        [lamp, ["ladle", 2, 1], ["cone", 0.6, 1]],
      ],
      [[100, -212, 126, -212], 6, 0, heavy],
      [
        [127.6, -152, 127.6, -345],
        12,
        -PI / 2,
        [lamp, ["drum", 0.8, 1, 0x3f7f80], ["reel", 1.3, 1, 0x3a3440]],
      ],
      // By the tracks, and round the half pipe.
      [
        [14, -279.6, 86, -279.6],
        9,
        0,
        [lamp, ["cone", 0.6, 1], ["drum", 0.8, 1, 0xd89a2a]],
      ],
      [
        [18, -300.8, 82, -300.8],
        6.3,
        0,
        [
          ["crates", 1, 1, 0xa8703a, 0x7a5a40, 0xc08a4a],
          ["reel", 1.3, 1, 0x3a3440],
          null,
          ["bins", 1, 1],
        ].map((q) => q || [0]),
      ],
      [
        [-14, -289.4, -126, -289.4],
        12,
        PI,
        [lamp, ["cone", 0.6, 1], ["reel", 1.3, 1, 0xa8703a]],
      ],
      [
        [-14, -191, -126, -191],
        11,
        PI,
        [
          lamp,
          ["drum", 0.8, 1, 0xb8452e],
          ["crates", 1, 1, 0xa8703a, 0x7a5a40, 0xc08a4a],
        ],
      ],
      // The studios: a yard to sit in.
      [[-53, -198, -53, -256], 5, -PI / 2, nice],
      [[-74.4, -198, -74.4, -256], 5.4, PI / 2, [lamp, ...nice]],
      [
        [-31.6, -200, -31.6, -254],
        7,
        0,
        [
          ["pot", 0.8, 1.2, 0x3f7f80, green],
          ["bike", 0.9, 1, 0x3fb8b0],
          ["scooter", 1, 1, 0xffc23a],
        ],
      ],
      [[-60.5, -304, -60.5, -344], 6, PI / 2, [lamp, ...heavy]],
      [[-96.3, -200, -96.3, -222], 5, -PI / 2, heavy],
      [[-128, -184, -128, -344], 11, PI / 2, [lamp, ...heavy]],
    ])
      along(street, line, step, yaw, things, off);
    for (const [x, z, yaw, form, color] of [
      [-70, -152.5, 0.1, 0, 0xc8442c],
      [-61, -171, PI / 2, 3, 0xe8b02a],
      [39.6, -198, 0, 1, 0x3f7f80],
      [104, -260, 0.2, 2, 0xd8dce2],
      [-88, -243, 0, 0, 0x7a4a9a],
      [-86, -296, 0.1, 4, 0xe8b02a],
    ])
      collide({ x, y: 0, z }, 1.6).hit ||
        street.put("car", x, 0, z, yaw, 1.15, form, color);
    // Parasols in the yard of the studios, and its lights.
    for (const [x, z, k] of [
      [-56, -212, 0xe2542f],
      [-71.5, -224, 0x3f9a94],
      [-56.5, -247, 0xf0b040],
    ])
      collide({ x, y: 0, z }, 1.4).hit ||
        street.put("parasol", x, 0, z, x, 1, k);
    for (const [x, z] of [
      [-63, -204],
      [-63, -218],
      [-63, -230],
      [-63, -246],
      [66, -160],
      [66, -185],
      [41, -215],
      [41, -235],
      [41, -256],
      [90, -262],
      [-21, -214.5],
      [-32, -224],
      [-105, -182],
      [-40, -294],
      [100, -310],
    ])
      pools.add(0xffa860, x, 0.065, z, 7, 1, 7);
    // Pipes up the sides of the works.
    for (const [x, z, yaw, k] of [
      [30.9, -224.9, PI / 2, RUST],
      [33.1, -160, PI / 2, TEAL],
      [34.1, -215, PI / 2, RUST],
      [34.1, -257, PI / 2, TEAL],
      [-29, -258.3, PI, RUST],
      [-112, -199.8, 0, TEAL],
      [-120, -199.8, 0, RUST],
      [37.9, -184, -PI / 2, RUST],
      [-97.9, -207, PI / 2, TEAL],
      [-43, -318.9, 0, RUST],
      [-30.1, -334, -PI / 2, TEAL],
    ])
      street.put("valves", x, 0, z, yaw, 1, k);
    // Wires from pole to pole along the street across.
    const poles = [
      [36.5, -193.2],
      [60, -193.2],
      [88.5, -193.2],
    ];
    poles.forEach((q, i) => {
      street.put("pole", q[0], 0, q[1], PI);
      if (i) wire(poles[i - 1], q);
    });

    // ------------------------------------------------------------------ meshes
    far.mesh(scene);
    skin.mesh(
      scene,
      new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.8 }),
    );
    art.mesh(
      scene,
      new T.MeshBasicMaterial({ map: pictures(), side: T.DoubleSide }),
    );
    tubes.mesh(
      scene,
      new T.MeshStandardMaterial({ roughness: 0.65 }),
      new T.CylinderGeometry(0.5, 0.5, 1, 12),
    );
    // Steam: a few balls that grow as they rise and drift off.
    const from = [
        ...STACKS.map(([x, z, , h]) => [x, h, z, 1.5]),
        [FURNACE.x, 52, FURNACE.z, 1],
      ],
      N = 7,
      puffs = new T.InstancedMesh(
        new T.IcosahedronGeometry(1, 1),
        new T.MeshLambertMaterial({
          color: 0xc890a8,
          emissive: 0x8a5a86,
          flatShading: true,
        }),
        from.length * N,
      ),
      m = new T.Matrix4();
    puffs.frustumCulled = false;
    scene.add(puffs);
    return (clock) => {
      from.forEach(([x, y, z, k], i) => {
        for (let j = 0; j < N; j++) {
          const t = (clock * 0.07 + j / N + i * 0.31) % 1,
            r = k * (1.2 + t * 4.5) * min(1, t * 6) * min(1, (1 - t) * 3);
          m.makeScale(r, r * 0.85, r).setPosition(
            x + t * t * 16 + sin(j * 3 + i) * t * 2,
            y + t * 17,
            z + sin(j * 2.3 + i) * t * 3,
          );
          puffs.setMatrixAt(i * N + j, m);
        }
      });
      puffs.instanceMatrix.needsUpdate = true;
    };
  },
};
