// The look of Cedar Heights. Its layout is in src/maps/districts/heights.js; what a
// look is made of is told in index.js beside this.
//
// Walls of stone hold up the terraces; tiled roofs, cherry trees and cedars stand
// on them. The hill itself, the roofs and the old cedar are a few meshes of their
// own, all else goes into what town.js gathers.
import * as T from "three";
import {
  TIERS,
  LANDINGS,
  HOMES,
  CEDAR,
  HALL,
  GATES,
  BELL,
} from "../../maps/districts/heights.js";
import { collide, groundAt } from "../../core/world.js";
import {
  Street,
  learn,
  box,
  rod,
  pipe,
  turned,
  limb,
  round,
} from "../street.js";
import { Ground } from "../ground.js";
import { Quads, paint, rnd, INK, CREAM, GOLD } from "../paint.js";
import { FACE, SHADE, sheet, stick, grey, fontOf, say } from "../town-parts.js";
import { wallOf, trimOf } from "../houses.js";
const { PI, sin, cos, abs, min, max, hypot, atan2, floor } = Math,
  V = (p) => new T.Vector3(...p);

const PINK = [0xffb7d2, 0xffa0c4, 0xffd0e2],
  ROSE = [0xf48ab4, 0xff9ec6, 0xffc2da],
  MOSS = [0x6a9a58, 0x86b466, 0x548548],
  MAPLE = [0xe8642a, 0xf0903a, 0xc8402a],
  STONES = [0x8f948f, 0x7f8788, 0x9ea096, 0x737c80, 0xa9a89a, 0x868a7c],
  CAP = 0xc9c6b6,
  TILES = [0x3d5a78, 0x4d6a70, 0x9a5240, 0x4a5068, 0x5c7350],
  VERMILION = 0xd0442e,
  COPPER = 0x3f7a70,
  RAILING = 0x3a2a22;

// ------------------------------------------------------------------ shapes
// A flat piece through its corners. Arcadia is modelled with these tools as well.
export const poly = (...at) => {
  const g = new T.BufferGeometry(),
    n = V(at[1])
      .sub(V(at[0]))
      .cross(V(at[2]).sub(V(at[0])))
      .normalize(),
    index = [];
  for (let i = 1; i < at.length - 1; i++) index.push(0, i, i + 1);
  g.setAttribute("position", new T.Float32BufferAttribute(at.flat(), 3));
  g.setAttribute(
    "normal",
    new T.Float32BufferAttribute(
      at.flatMap(() => n.toArray()),
      3,
    ),
  );
  return g.setIndex(index);
};
// A beam from a to b, `w` wide and `h` high.
export const beam = (m, a, b, w, h, color, lit = 0) => {
  const d = b.map((v, i) => v - a[i]),
    flat = hypot(d[0], d[2]);
  m.add(
    new T.BoxGeometry(hypot(flat, d[1]), h, w),
    color,
    a.map((v, i) => v + d[i] / 2),
    [0, atan2(-d[2], d[0]), atan2(d[1], flat)],
    lit,
  );
};
// A stone with worn edges, seen from in front only.
const STONE = (() => {
  const o = [
      [-0.5, -0.5, 0],
      [0.5, -0.5, 0],
      [0.5, 0.5, 0],
      [-0.5, 0.5, 0],
    ],
    f = o.map(([x, y]) => [x * 0.84, y * 0.76, 1]),
    sides = [
      poly(...f),
      ...o.map((p, i) => poly(p, o[(i + 1) % 4], f[(i + 1) % 4], f[i])),
    ],
    g = new T.BufferGeometry();
  for (const name of ["position", "normal"])
    g.setAttribute(
      name,
      new T.Float32BufferAttribute(
        sides.flatMap((s) => [...s.attributes[name].array]),
        3,
      ),
    );
  return g.setIndex(
    sides.flatMap((s, i) => [...s.index.array].map((k) => k + i * 4)),
  );
})();
// A roof of tiles over a rectangle: rings of half sizes, a height, and how far
// its corners turn up. `n` pieces to a side, a rib of tiles every `gap` metres.
const tiles = (m, x, z, rings, color, n = 1, gap = 0.55) => {
  const at = ([hx, hz, y, lift = 0], side, t) => {
      const u = 1 - 2 * t,
        up = y + lift * abs(u) ** 3;
      return side === 0
        ? [x + hx * u, up, z - hz]
        : side === 1
          ? [x - hx, up, z - hz * u]
          : side === 2
            ? [x - hx * u, up, z + hz]
            : [x + hx, up, z + hz * u];
    },
    light = new T.Color(color).lerp(new T.Color(0xffffff), 0.16).getHex();
  for (let side = 0; side < 4; side++)
    for (let i = 0; i < rings.length - 1; i++) {
      const [a, b] = [rings[i], rings[i + 1]];
      for (let k = 0; k < n; k++)
        m.add(
          poly(
            at(a, side, k / n),
            at(a, side, (k + 1) / n),
            at(b, side, (k + 1) / n),
            at(b, side, k / n),
          ),
          color,
        );
      const ribs = Math.round(((side % 2 ? a[1] : a[0]) * 2) / gap);
      for (let k = 0; k <= ribs; k++) {
        const edge = k === 0 || k === ribs,
          t = k / ribs,
          [p, q] = [at(a, side, t), at(b, side, t)],
          w = edge ? 0.13 : 0.07,
          up = edge ? 0.2 : 0.1,
          [sx, sz] = side % 2 ? [0, w] : [w, 0],
          mid = (r) => [r[0], r[1] + up, r[2]];
        for (const s of [-1, 1])
          m.add(
            poly([p[0] + sx * s, p[1], p[2] + sz * s], mid(p), mid(q), [
              q[0] + sx * s,
              q[1],
              q[2] + sz * s,
            ]),
            edge ? light : color,
          );
      }
    }
};
// Where the earth of the hill reaches up to, without what stands on it.
const ROADS = ["hSteps", "hChute", "hRoad"];
const earth = (wedges, x, z) => {
  let h = 0;
  for (const [x0, x1, z0, z1, top] of [...TIERS, ...LANDINGS])
    if (x > x0 && x < x1 && z > z0 && z < z1) h = max(h, top);
  for (const w of wedges)
    if (abs(x - w.x) < w.hx && abs(z - w.z) < w.hz) h = max(h, slope(w, x, z));
  return h;
};
const slope = (w, x, z) => {
  const [d, half] = w.axis === "x" ? [x - w.x, w.hx] : [z - w.z, w.hz];
  return (w.top * (d * w.s + half)) / (2 * half);
};

// ------------------------------------------------------------------ things
learn({
  // A tall cedar: skirts of branches, one over the other.
  hCedar(m, tone, dark) {
    m.add(
      limb(
        [
          [0, -0.1, 0, 0.62],
          [0, 0.6, 0, 0.38],
          [0.05, 5, 0, 0.28],
          [0, 11, 0, 0.08],
        ],
        8,
      ),
      0x6a4030,
    );
    for (let k = 0; k < 8; k++) {
      const y = 2.5 + k * 1.22,
        r = 2.5 - k * 0.28,
        n = 9;
      // Each skirt is a star whose points hang down.
      for (let i = 0; i < n; i++) {
        const a = ((i + (k % 2) * 0.5) / n) * PI * 2,
          e = PI / n,
          tip = r * (0.9 + 0.2 * rnd()),
          p = (t, q, h) => [cos(t) * q, y + h, sin(t) * q];
        for (const s of [-1, 1])
          m.add(
            poly(
              [0, y + 1.9, 0],
              p(a + s * e, r * 0.62, 0.22),
              p(a, tip, -0.42),
            ),
            (i + k + (s > 0)) % 3 ? tone : dark,
          );
        m.add(
          poly(
            [0, y + 0.5, 0],
            p(a - e, r * 0.62, 0.22),
            p(a, tip, -0.42),
            p(a + e, r * 0.62, 0.22),
          ),
          0x1d3a30,
        );
      }
    }
  },
  hHedge(m, ...tones) {
    m.add(box(2.3, 0.9, 0.7, 0), 0x2c4a30, [0, 0.5, 0]);
    for (const x of [-0.85, 0, 0.85])
      m.leaves(x, 0.72, 0, 0.58, tones, 44, 0.9, 0.3);
  },
  // A bush of hydrangeas.
  hBush(m, a, b) {
    m.leaves(0, 0.5, 0, 0.75, MOSS, 60, 0.8, 0.32);
    round(7, (t, k) =>
      m.add(
        new T.IcosahedronGeometry(0.24, 1),
        k % 2 ? a : b,
        [cos(t) * 0.5, 0.85 + (k % 3) * 0.14, sin(t) * 0.5],
        [t, 0, 0],
        0.15,
      ),
    );
  },
  // A mirror for who comes round the corner.
  hMirror(m) {
    m.add(rod(0.09, 4, 10), 0xff7a1e, [0, 2, 0]);
    m.add(rod(0.2, 0.3, 10), INK, [0, 0.15, 0]);
    for (const s of [-1, 1]) {
      m.add(
        rod(0.66, 0.12, 24),
        0xff7a1e,
        [s * 0.62, 3.75, 0.14],
        [PI / 2, 0, s * -0.35],
      );
      m.add(
        new T.SphereGeometry(0.6, 18, 8, 0, PI * 2, 0, 1.1),
        0xcfe8ff,
        [s * 0.62, 3.75, -0.06],
        [PI / 2, 0, s * -0.35],
        0.55,
      );
      m.add(box(1.1, 0.06, 0.34, 0), 0xff7a1e, [s * 0.62, 4.42, 0.26]);
    }
    m.add(box(0.5, 0.7, 0.05, 0), 0xffd23a, [0, 2.5, 0.1], null, 0.2);
  },
  // Road signs: 0 stop, 1 a steep slope, 2 a blue one for those on foot.
  hSign(m, form) {
    m.add(rod(0.06, 3.6, 8), 0xdfe3ea, [0, 1.8, 0]);
    if (form === 0) {
      const tri = (r, z, c, lit) =>
        m.add(
          poly(
            ...[0, 1, 2].map((k) => [
              sin((k / 3) * PI * 2 + PI) * r,
              3.5 + cos((k / 3) * PI * 2 + PI) * r,
              z,
            ]),
          ),
          c,
          [0, 0, 0],
          null,
          lit,
        );
      tri(0.85, 0.09, 0xffffff, 0.25);
      tri(0.72, 0.1, 0xd8281f, 0.25);
      tri(0.85, 0.06, 0x8a8f9a, 0);
      m.add(box(0.5, 0.12, 0.02, 0), 0xffffff, [0, 3.62, 0.11], null, 0.3);
    } else if (form === 1) {
      m.add(box(1, 1, 0.05, 0), INK, [0, 3.4, 0.08], [0, 0, PI / 4]);
      m.add(
        box(0.9, 0.9, 0.05, 0),
        0xffc81e,
        [0, 3.4, 0.1],
        [0, 0, PI / 4],
        0.25,
      );
      m.add(poly([-0.4, 3.2, 0.14], [0.4, 3.2, 0.14], [0.4, 3.62, 0.14]), INK);
    } else {
      m.add(
        rod(0.58, 0.05, 24),
        0xffffff,
        [0, 3.3, 0.08],
        [PI / 2, 0, 0],
        0.25,
      );
      m.add(
        rod(0.52, 0.06, 24),
        0x2468d0,
        [0, 3.3, 0.09],
        [PI / 2, 0, 0],
        0.25,
      );
      m.add(rod(0.1, 0.02, 10), 0xffffff, [0, 3.6, 0.13], [PI / 2, 0, 0], 0.3);
      m.add(box(0.2, 0.42, 0.02, 0), 0xffffff, [0, 3.24, 0.13], null, 0.3);
    }
  },
  // A climbing tower with a roof, 4 m square, its floor at 2.8 m.
  hTower(m) {
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        m.add(rod(0.14, 5, 10), 0xffb82a, [x * 1.8, 2.5, z * 1.8]);
    m.add(box(4, 0.3, 4, 0.05), 0x2f9fd0, [0, 2.65, 0]);
    for (const s of [-1, 1])
      for (let k = 0; k < 6; k++) {
        m.add(box(0.5, 2.2, 0.12, 0), k % 2 ? 0xff6a5a : 0xfff0c8, [
          -1.45 + k * 0.58,
          1.3,
          s * 1.9,
        ]);
        m.add(box(0.12, 2.2, 0.5, 0), k % 2 ? 0x58c08a : 0xfff0c8, [
          s * 1.9,
          1.3,
          -1.45 + k * 0.58,
        ]);
      }
    tiles(
      m,
      0,
      0,
      [
        [2.5, 2.5, 5],
        [0.2, 0.2, 6.6],
      ],
      0xff5a6e,
      1,
      0.8,
    );
    m.add(new T.SphereGeometry(0.28, 10, 8), GOLD, [0, 6.8, 0], null, 0.4);
    // Its slide goes down along -x.
    for (const s of [-1, 1])
      beam(m, [-2, 2.9, s * 0.7], [-6.4, 0.3, s * 0.7], 0.1, 0.5, 0xffb82a);
    beam(m, [-2, 2.75, 0], [-6.4, 0.15, 0], 1.3, 0.1, 0x6ad0f0);
  },
  // A dome of rungs to climb on, 4 m wide and 3.2 m high.
  hDome(m) {
    const at = (a, h) => {
      const t = (h * PI) / 2;
      return [cos(a) * cos(t) * 2.1, 0.1 + sin(t) * 3, sin(a) * cos(t) * 2.1];
    };
    for (let h = 0; h < 4; h++)
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * PI * 2,
          b = ((k + 1) / 8) * PI * 2,
          c = [0xff5a6e, 0x2f9fd0, 0xffb82a, 0x58c08a][(h + k) % 4];
        beam(m, at(a, h / 4), at(b, h / 4), 0.1, 0.1, c);
        beam(m, at(a, h / 4), at(h % 2 ? b : a, (h + 1) / 4), 0.1, 0.1, c);
      }
  },
  // Paper lanterns in a frame on a post, for the way up to the temple.
  hLamp(m) {
    m.add(box(0.5, 0.3, 0.5, 0.04), 0x8f948f, [0, 0.15, 0]);
    m.add(box(0.16, 2.3, 0.16, 0), RAILING, [0, 1.4, 0]);
    m.add(box(0.62, 0.82, 0.62, 0), 0xffc470, [0, 2.9, 0], null, 1);
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        m.add(box(0.07, 0.9, 0.07, 0), RAILING, [x * 0.31, 2.9, z * 0.31]);
    for (const y of [2.47, 2.9, 3.33])
      m.add(box(0.68, 0.05, 0.68, 0), RAILING, [0, y, 0]);
    tiles(
      m,
      0,
      0,
      [
        [0.6, 0.6, 3.36],
        [0.08, 0.08, 3.75],
      ],
      0x3d4a5a,
      1,
      0.6,
    );
  },
  // The whole of the hill in four pieces, each with its own stones.
  hHill(m, qx, qz, wedges) {
    const here = (x, z) => x > 265 === !!qx && z > 250 === !!qz;
    // One side of a block or a slope, from a to b, looking along n.
    const wall = ([ax, az], [bx, bz], [nx, nz], top) => {
      const len = hypot(bx - ax, bz - az),
        [dx, dz] = [(bx - ax) / len, (bz - az) / len],
        yaw = atan2(nx, nz),
        at = (u, o = 0) => [ax + dx * u + nx * o, az + dz * u + nz * o],
        foot = (u) => earth(wedges, ...at(min(len - 0.05, max(0.05, u)), 0.4)),
        steps = max(1, Math.ceil(len / 2));
      for (let k = 0; k < steps; k++) {
        const [u, v] = [(len * k) / steps, (len * (k + 1)) / steps],
          mid = (u + v) / 2,
          low = foot(mid);
        if (!here(...at(mid)) || top(mid) < low + 0.08) continue;
        const [p, q] = [at(u), at(v)];
        m.add(
          poly(
            [p[0], min(low, top(u)), p[1]],
            [q[0], min(low, top(v)), q[1]],
            [q[0], top(v), q[1]],
            [p[0], top(u), p[1]],
          ),
          0x4f5654,
        );
        // Its cap reaches a hand's width out.
        const [c, d] = [at(u, -0.16), at(v, -0.16)];
        beam(
          m,
          [c[0], top(u) - 0.11, c[1]],
          [d[0], top(v) - 0.11, d[1]],
          0.62,
          0.28,
          k % 2 ? CAP : 0xbab8a8,
        );
      }
      for (let row = 0; row < 18; row++) {
        const high = 0.96,
          drop = 0.28 + row * high;
        let u = -((row * 0.77) % 1.3);
        while (u < len) {
          const w = 1.35 + rnd() * 1.1,
            a = max(0, u),
            b = min(len, u + w),
            mid = (a + b) / 2;
          u += w;
          if (b - a < 0.35 || !here(...at(mid))) continue;
          // Rows are level: they end where a slope cuts them.
          const y = max(top(0), top(len)) - drop;
          if (y > min(top(a), top(b)) - 0.2 || y < foot(mid)) continue;
          const [x, z] = at(mid);
          m.add(
            STONE,
            STONES[floor(rnd() * 6)],
            [x, y - high / 2, z],
            [0, yaw, 0],
            0,
            [b - a - 0.05, high - 0.05, 0.1 + rnd() * 0.1],
          );
        }
      }
    };
    const around = (x0, x1, z0, z1, top) => {
      wall([x0, z0], [x1, z0], [0, -1], (u) => top(x0 + u, z0));
      wall([x0, z1], [x1, z1], [0, 1], (u) => top(x0 + u, z1));
      wall([x0, z0], [x0, z1], [-1, 0], (u) => top(x0, z0 + u));
      wall([x1, z0], [x1, z1], [1, 0], (u) => top(x1, z0 + u));
    };
    for (const [x0, x1, z0, z1, top] of [...TIERS, ...LANDINGS])
      around(x0, x1, z0, z1, () => top);
    for (const w of wedges) {
      if (!ROADS.includes(w.kind)) continue;
      around(w.x - w.hx, w.x + w.hx, w.z - w.hz, w.z + w.hz, (x, z) =>
        slope(w, x, z),
      );
      // What one skates on, drawn only where it comes out of the hill.
      const x = w.axis === "x",
        half = x ? w.hx : w.hz,
        side = x ? w.hz : w.hx,
        at = (u, v, up = 0.015) => {
          const p = x ? [w.x + u, w.z + v] : [w.x + v, w.z + u];
          return [p[0], slope(w, ...p) + up, p[1]];
        },
        out = (u) => {
          const p = at(u, 0),
            under = [...TIERS, ...LANDINGS].reduce(
              (h, [a, b, c, d, top]) =>
                p[0] > a && p[0] < b && p[2] > c && p[2] < d ? max(h, top) : h,
              0,
            );
          return p[1] > under - 0.1 && here(p[0], p[2]);
        },
        strip = (u, v, a, b, c, up) =>
          m.add(
            poly(at(u, a, up), at(u, b, up), at(v, b, up), at(v, a, up)),
            c,
          );
      if (w.kind === "hSteps") {
        const n = Math.round((half * 2) / 1.5),
          d = (half * 2) / n;
        for (let k = 0; k < n; k++) {
          const u = -half + (k + 0.5) * d;
          if (!out(u)) continue;
          const [px, py, pz] = at(u, 0);
          m.add(
            box(side * 2 - 0.9, 0.34, d + 0.02, 0),
            [0xb4b2a4, 0xa9a89c, 0xbdbaac][k % 3],
            [px, py - 0.13, pz],
          );
          m.add(box(side * 2 - 0.9, 0.05, 0.16, 0), 0xdcd8c8, [
            px,
            py + 0.045,
            pz - (d / 2 - 0.08),
          ]);
        }
        for (const s of [-1, 1])
          for (let u = -half; u < half - 0.1; u += 4) {
            const v = min(half, u + 4);
            if (out((u + v) / 2))
              beam(
                m,
                at(u, s * (side - 0.25), 0.05),
                at(v, s * (side - 0.25), 0.05),
                0.5,
                0.36,
                CAP,
              );
          }
        continue;
      }
      const chute = w.kind === "hChute";
      for (let u = -half; u < half - 0.1; u += 2) {
        const v = min(half, u + 2),
          k = Math.round((u + half) / 2);
        if (!out((u + v) / 2)) continue;
        strip(
          u,
          v,
          -side,
          side,
          chute ? (k % 2 ? 0x3f8fa8 : 0x3a86a0) : k % 2 ? 0x565c6c : 0x525868,
        );
        for (const s of [-1, 1])
          strip(
            u,
            v,
            s * (side - 0.9),
            s * (side - 1.1),
            chute ? 0xffe9b8 : 0xe4e6ee,
            0.03,
          );
        // Arrows that point down the hill.
        if (k % 3 === 0)
          for (const s of [-1, 1]) {
            const tip = w.s > 0 ? u : v,
              back = w.s > 0 ? v : u,
              p = (e) => tip + (back - tip) * e;
            m.add(
              poly(
                at(p(0), 0, 0.04),
                at(p(0.35), 0, 0.04),
                at(p(1), s * 1.5, 0.04),
                at(p(0.65), s * 1.5, 0.04),
              ),
              chute ? (k % 2 ? 0xff7aa8 : 0xffc84a) : 0xf0c04a,
            );
          }
      }
    }
  },
  // The roofs of all the houses up there.
  hRoofs(m) {
    HOMES.forEach(([x0, x1, z0, z1, y, h], i) => {
      const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2],
        [hx, hz] = [(x1 - x0) / 2, (z1 - z0) / 2],
        top = y + h,
        c = TILES[(i * 3 + (i >> 2)) % 5];
      tiles(
        m,
        x,
        z,
        [
          [hx + 0.95, hz + 0.95, top - 0.42, 0.16],
          [hx - 0.1, hz - 0.1, top + 0.08],
        ],
        c,
        4,
      );
      // Under the eaves.
      for (const [a, b, w, d] of [
        [0, hz + 0.45, hx * 2 + 1.7, 0.9],
        [0, -hz - 0.45, hx * 2 + 1.7, 0.9],
        [hx + 0.45, 0, 0.9, hz * 2],
        [-hx - 0.45, 0, 0.9, hz * 2],
      ])
        m.add(box(w, 0.12, d, 0), 0x6a4a38, [x + a, top - 0.46, z + b]);
      if (h > 5) {
        tiles(
          m,
          x,
          z,
          [
            [hx - 1.55, hz - 1.55, top + 0.02, 0.1],
            [hx - 2.3, hz - 2.3, top + 1.5],
          ],
          c,
          3,
        );
        m.add(box(hx * 2 - 4.5, 0.12, hz * 2 - 4.5, 0), c, [x, top + 1.45, z]);
        m.add(box(hx * 2 - 4.2, 0.3, 0.4, 0.05), 0xd8d4c4, [x, top + 1.6, z]);
        // A short roof over the door, towards the south.
        tiles(
          m,
          x,
          z0 - 0.5,
          [
            [2.4, 1.1, y + 3],
            [1.9, 0.5, y + 3.5],
          ],
          c,
          1,
        );
        m.add(box(3.8, 0.1, 1, 0), c, [x, y + 3.48, z0 - 0.5]);
      }
    });
  },
  // The temple, the gates and the bell.
  hTemple(m) {
    const { x, z, floor: y, eaves } = HALL,
      hx = 11,
      hz = 8.5,
      cz = 332.5;
    // The platform: dressed stone under a white band.
    for (const [a, b, w, d] of [
      [x, 318, 30, 0.3],
      [x - 15, 332, 0.3, 28],
      [x + 15, 332, 0.3, 28],
    ]) {
      m.add(box(w + 0.1, 0.9, d, 0), 0x9ea096, [a, 16.45, b]);
      m.add(box(w + 0.5, 0.3, d + 0.5, 0.05), 0xe4dfcc, [a, y - 0.13, b]);
    }
    m.add(box(30, 0.04, 28, 0), 0xb9ac92, [x, y + 0.01, 332]);
    for (let k = -14; k < 15; k += 2)
      m.add(box(0.06, 0.05, 28, 0), 0x8f836c, [x + k, y + 0.015, 332]);
    // Walls of the hall: posts, white panels, doors with light behind paper.
    m.add(box(hx * 2 - 0.2, 5, hz * 2 - 0.2, 0), 0xefe6d0, [x, y + 2.4, cz]);
    for (const [n, alongX] of [
      [8, true],
      [6, false],
    ])
      for (const s of [-1, 1])
        for (let k = 0; k <= n; k++) {
          const u = -1 + (2 * k) / n,
            at = alongX ? [x + u * hx, cz + s * hz] : [x + s * hx, cz + u * hz];
          m.add(rod(0.3, 4.9, 12), VERMILION, [at[0], y + 2.45, at[1]]);
          m.add(rod(0.42, 0.24, 12), 0x9ea096, [at[0], y + 0.12, at[1]]);
          // Brackets under the eaves, three steps of them.
          for (let q = 0; q < 3; q++)
            m.add(
              box(
                alongX ? 0.5 + q * 0.34 : 0.5 + q * 0.7,
                0.2,
                alongX ? 0.5 + q * 0.7 : 0.5 + q * 0.34,
                0,
              ),
              q % 2 ? 0x2f8f7a : VERMILION,
              [at[0], y + 4.05 + q * 0.24, at[1]],
            );
          if (k === n) continue;
          const w = (alongX ? hx : hz) * (2 / n) - 0.7,
            mid = u + 1 / n,
            c = alongX
              ? [x + mid * hx, cz + s * (hz + 0.02)]
              : [x + s * (hx + 0.02), cz + mid * hz],
            door = k >= n / 2 - 2 && k < n / 2 + 2,
            size = (a, b, d) => (alongX ? [a, b, d] : [d, b, a]);
          m.add(
            box(...size(w, 2.9, 0.12), 0),
            door ? 0xffd38a : 0x7a4a30,
            [c[0], y + 1.7, c[1]],
            null,
            door ? 0.95 : 0,
          );
          for (let q = 0; q < 6; q++) {
            const o = (q / 5 - 0.5) * w;
            m.add(box(...size(0.07, 2.9, 0.2), 0), 0x4a2a20, [
              c[0] + (alongX ? o : 0),
              y + 1.7,
              c[1] + (alongX ? 0 : o),
            ]);
          }
          for (const h of [0.3, 1.1, 2.1, 3.15])
            m.add(box(...size(w, 0.09, 0.22), 0), 0x4a2a20, [
              c[0],
              y + h,
              c[1],
            ]);
        }
    for (const s of [-1, 1]) {
      m.add(box(hx * 2 + 0.7, 0.3, 0.34, 0), VERMILION, [
        x,
        y + 3.75,
        cz + s * hz,
      ]);
      m.add(box(0.34, 0.3, hz * 2 + 0.7, 0), VERMILION, [
        x + s * hx,
        y + 3.75,
        cz,
      ]);
      // Rafters with white ends.
      for (let u = -12.8; u <= 12.9; u += 0.64) {
        m.add(box(0.2, 0.2, 2.6, 0), 0xa8402c, [
          x + u,
          eaves - 0.72,
          cz + s * 9.9,
        ]);
        m.add(box(0.22, 0.22, 0.06, 0), 0xfff4dc, [
          x + u,
          eaves - 0.72,
          cz + s * 11.22,
        ]);
      }
      for (let u = -10; u <= 10.1; u += 0.64) {
        m.add(box(2.6, 0.2, 0.2, 0), 0xa8402c, [
          x + s * 12.4,
          eaves - 0.72,
          cz + u,
        ]);
        m.add(box(0.06, 0.22, 0.22, 0), 0xfff4dc, [
          x + s * 13.72,
          eaves - 0.72,
          cz + u,
        ]);
      }
    }
    m.add(box(27, 0.3, 22, 0), 0x6a3428, [x, eaves - 0.45, z]);
    // The roof sweeps up over the steps of the layout.
    tiles(
      m,
      x,
      z,
      [
        [14.7, 12.2, eaves - 0.45, 1.25],
        [13.3, 10.8, eaves + 0.05, 0.8],
        [11.2, 9, eaves + 0.82, 0.4],
        [8.6, 7, eaves + 1.65, 0.15],
        [6.2, 4.8, eaves + 2.6],
        [4.3, 2.2, eaves + 3.45],
      ],
      COPPER,
      10,
      0.72,
    );
    m.add(box(8.6, 0.5, 4.4, 0), COPPER, [x, 26.0, z]);
    m.add(box(10.4, 0.62, 0.7, 0.08), 0x2c5a54, [x, 26.3, z]);
    m.add(box(10.5, 0.12, 0.5, 0), GOLD, [x, 26.62, z], null, 0.3);
    for (const s of [-1, 1]) {
      m.add(
        limb([
          [x + s * 5, 26.3, z, 0.34],
          [x + s * 5.5, 27.1, z, 0.28],
          [x + s * 5.2, 27.9, z, 0.18],
          [x + s * 4.7, 28.3, z, 0.05],
        ]),
        GOLD,
        [0, 0, 0],
        null,
        0.25,
      );
      for (const e of [-1, 1])
        m.add(
          new T.SphereGeometry(0.26, 10, 8),
          GOLD,
          [x + s * 14.6, eaves + 0.95, z + e * 12.1],
          null,
          0.3,
        );
    }
    // The thick rope over the door, and a box for coins.
    m.add(
      pipe(
        [
          [x - 4, y + 3.9, cz - hz - 0.5],
          [x - 2, y + 3.35, cz - hz - 0.6],
          [x, y + 3.15, cz - hz - 0.62],
          [x + 2, y + 3.35, cz - hz - 0.6],
          [x + 4, y + 3.9, cz - hz - 0.5],
        ],
        0.24,
        24,
        8,
      ),
      0xe8d49a,
    );
    for (const u of [-2.6, -0.9, 0.9, 2.6])
      for (let k = 0; k < 3; k++)
        m.add(box(0.34, 0.34, 0.03, 0), 0xffffff, [
          x + u + (k % 2) * 0.2,
          y + 2.95 - k * 0.32,
          cz - hz - 0.66,
        ]);
    // The low wing beside it.
    const ax = 236,
      az = 334;
    m.add(box(8, 4.8, 12, 0), 0xefe6d0, [ax, 18.4, az]);
    for (const s of [-1, 1])
      for (let k = 0; k <= 4; k++)
        m.add(box(0.3, 4.7, 0.3, 0), 0x6a3428, [
          ax + s * 4,
          18.35,
          az - 6 + k * 3,
        ]);
    for (const o of [-2, 2]) {
      m.add(
        box(3, 2.4, 0.1, 0),
        0xffd9a0,
        [ax + o, 17.7, az - 6.02],
        null,
        0.9,
      );
      for (let k = 0; k < 7; k++)
        m.add(box(0.07, 2.4, 0.2, 0), 0x4a2a20, [
          ax + o - 1.5 + k * 0.5,
          17.7,
          az - 6.02,
        ]);
    }
    tiles(
      m,
      ax,
      az,
      [
        [5, 7, 20.45, 0.3],
        [3.9, 5.9, 20.85],
      ],
      COPPER,
      5,
    );
    m.add(box(7.8, 0.1, 11.8, 0), 0x4f857c, [ax, 20.77, az]);
    // Gates: of grey stone below, red and black on top.
    GATES.forEach(([gx, gz, foot, half, h], i) => {
      const c = i ? VERMILION : 0x9a9c94,
        edge = i ? INK : 0x7c8078,
        t = i ? 0.5 : 0.8,
        over = foot + h;
      for (const s of [-1, 1]) {
        m.add(rod(t * 1.25, h, 14, t), c, [gx + s * half, foot + h / 2, gz]);
        m.add(box(t * 3, 0.9, t * 3, 0.08), edge, [
          gx + s * half,
          foot + 0.45,
          gz,
        ]);
        m.add(rod(t * 1.35, 0.3, 14), edge, [gx + s * half, over - 0.5, gz]);
      }
      m.add(box(half * 2 + 3.2, t * 1.1, t * 1.2, 0.05), c, [
        gx,
        over - 1.9 * t - 0.4,
        gz,
      ]);
      // The upper beam bends up at its ends.
      for (let k = 0; k < 12; k++) {
        const at = (q) => {
          const u = q / 6 - 1;
          return [
            gx + u * (half + 2.4),
            over + t + 0.1 + 0.55 * abs(u) ** 2.4,
            gz,
          ];
        };
        beam(m, at(k), at(k + 1), t * 2, t * 1.5, c);
        beam(
          m,
          at(k).map((v, j) => v + (j === 1 ? t : 0)),
          at(k + 1).map((v, j) => v + (j === 1 ? t : 0)),
          t * 2.7,
          0.3,
          edge,
        );
      }
      m.add(box(0.7, 1.1 * t + 0.6, t, 0), c, [gx, over - 0.5, gz]);
      if (i) return;
      // Moss on the old one, and a rope with paper.
      m.add(
        pipe(
          [-1, -0.5, 0, 0.5, 1].map((u) => [
            gx + u * half,
            over - 2.1 - (1 - u * u) * 0.8,
            gz - 1,
          ]),
          0.2,
          24,
          7,
        ),
        0xe8d49a,
      );
      for (const u of [-0.6, -0.2, 0.2, 0.6])
        for (let k = 0; k < 3; k++)
          m.add(box(0.36, 0.36, 0.03, 0), 0xffffff, [
            gx + u * half + (k % 2) * 0.2,
            over - 3.1 + u * u * 0.8 - k * 0.34,
            gz - 1.02,
          ]);
    });
    // The bell under its roof.
    const [bx, bz, by] = BELL;
    for (const s of [-1, 1])
      for (const e of [-1, 1]) {
        m.add(rod(0.3, 4.8, 12), VERMILION, [
          bx + s * 3.2,
          by + 2.4,
          bz + e * 3.2,
        ]);
        m.add(box(1, 0.4, 1, 0.05), 0x9ea096, [
          bx + s * 3.2,
          by + 0.2,
          bz + e * 3.2,
        ]);
      }
    for (const s of [-1, 1]) {
      m.add(box(7.4, 0.34, 0.3, 0), VERMILION, [bx, by + 4.1, bz + s * 3.2]);
      m.add(box(0.3, 0.34, 7.4, 0), VERMILION, [bx + s * 3.2, by + 4.1, bz]);
    }
    m.add(box(8.8, 0.3, 8.8, 0), 0x6a3428, [bx, by + 4.95, bz]);
    tiles(
      m,
      bx,
      bz,
      [
        [5.5, 5.5, by + 4.9, 0.9],
        [4.2, 4.2, by + 5.5, 0.3],
        [2.4, 2.4, by + 6.3],
        [0.3, 0.3, by + 7.7],
      ],
      COPPER,
      6,
      0.7,
    );
    m.add(
      new T.SphereGeometry(0.34, 10, 8),
      GOLD,
      [bx, by + 7.9, bz],
      null,
      0.3,
    );
    m.add(
      turned(
        [
          [0, 2.3],
          [0.5, 2.25],
          [0.85, 1.9],
          [0.95, 0.9],
          [1.05, 0.2],
          [1.12, 0],
          [0.9, 0],
        ],
        20,
      ),
      0x5a7a58,
      [bx, by + 1.9, bz],
    );
    for (const h of [0.5, 1.3])
      m.add(rod(1.04, 0.1, 20), 0x86a070, [bx, by + 1.9 + h, bz]);
    m.add(rod(0.06, 1, 6), INK, [bx, by + 4.5, bz]);
  },
  // The oldest tree of the quarter: 46 m high.
  hOld(m) {
    const bark = (from, to, n) => {
      const ring = (y) => {
        const r =
          y < 3 ? 2.2 + (3 - y) ** 2 * 0.16 : 2.2 * (1 - (y - 3) / 46) + 0.1;
        return Array.from({ length: 22 }, (_, k) => {
          const a = (k / 22) * PI * 2 + y * 0.012,
            q = r * (k % 2 ? 1.07 : 0.9);
          return [cos(a) * q, y, sin(a) * q];
        });
      };
      for (let i = 0; i < n; i++) {
        const [a, b] = [0, 1].map((k) =>
          ring(from + ((to - from) * (i + k)) / n),
        );
        a.forEach((p, k) => {
          const e = (k + 1) % 22;
          m.add(poly(p, b[k], b[e], a[e]), k % 2 ? 0x6e4434 : 0x8a5a42);
        });
      }
    };
    bark(0, 3, 4);
    bark(3, 42, 9);
    round(7, (t, k) =>
      m.add(
        limb(
          [
            [cos(t) * 2, 1.5, sin(t) * 2, 0.6],
            [cos(t) * 3.2, 0.4, sin(t) * 3.2, 0.5],
            [cos(t) * (4.4 + (k % 2)), -0.2, sin(t) * (4.4 + (k % 2)), 0.15],
          ],
          6,
        ),
        0x7a4e3a,
      ),
    );
    const tones = [0x3f8a5c, 0x55a068, 0x2f7450, 0x76b870];
    for (let k = 0; k < 11; k++) {
      const y = 17 + k * 2.6,
        r = 8.6 * (1 - k / 11.5) + 0.8,
        n = max(1, Math.round(7 - k * 0.5));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2 + k * 1.1,
          q = r * (0.55 + 0.3 * ((i + k) % 2)),
          size = 2.1 + r * 0.24;
        m.add(
          limb(
            [
              [0, y - 1.4, 0, 0.4],
              [cos(a) * q * 0.6, y - 0.6, sin(a) * q * 0.6, 0.26],
              [cos(a) * q, y - 0.5, sin(a) * q, 0.1],
            ],
            5,
          ),
          0x6e4434,
        );
        m.leaves(cos(a) * q, y, sin(a) * q, size, tones, 64, 0.5, 1.25);
      }
    }
    m.leaves(0, 46, 0, 1.6, tones, 50, 1.7, 1);
    // A rope round it, for it is holy.
    m.add(
      new T.TorusGeometry(2.5, 0.3, 8, 30),
      0xe8d49a,
      [0, 3.6, 0],
      [PI / 2, 0, 0],
    );
    round(8, (t) => {
      for (let k = 0; k < 3; k++)
        m.add(
          box(0.5, 0.5, 0.04, 0),
          0xffffff,
          [cos(t) * 2.85, 2.95 - k * 0.45, sin(t) * 2.85],
          [0, PI / 2 - t + (k % 2) * 0.3, 0],
        );
    });
  },
});

// A shape of its own instead of one of many.
export const made = (name, ...how) => {
  const s = new Street();
  s.put(name, 0, 0, 0, 0, 1, ...how);
  return [...s.kinds.values()][0];
};

// Puts a shape of its own into the picture, its lit faces apart. Gives back both.
// `clear`: how much of the haze it is spared, for what shows the way from afar.
export const shower = (scene, clear = 0) => {
  const skin = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    }),
    shine = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  if (clear) {
    for (const m of [skin, shine]) {
      m.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          "#include <fog_fragment>",
          T.ShaderChunk.fog_fragment.replace(
            /fogFactor \)/g,
            `fogFactor * ${(1 - clear).toFixed(2)} )`,
          ),
        );
      };
      m.customProgramCacheKey = () => "clear" + clear;
    }
  }
  return (g, x = 0, y = 0, z = 0) => {
    const lit = g.attributes.lit.array,
      [dull, bright] = [[], []];
    for (let i = 0; i < g.index.count; i += 3) {
      const q = [0, 1, 2].map((k) => g.index.array[i + k]);
      (lit[q[0]] > 0.5 ? bright : dull).push(...q);
    }
    const all = new T.Group();
    for (const [index, material] of [
      [dull, skin],
      [bright, shine],
    ])
      if (index.length)
        all.add(new T.Mesh(g.clone().setIndex(index), material));
    all.position.set(x, y, z);
    scene.add(all);
    return all;
  };
};

// ------------------------------------------------------------------ signs
const BOARDS = [
  ["杉の寺", "CEDAR TEMPLE", "#1c2a26", "#ffd98a"],
  ["杉ヶ丘", "CEDAR HEIGHTS", "#2c4a3c", "#fff2d0"],
  ["下り坂", "DOWNHILL", "#1f6f8a", "#fff2d0"],
  ["児童公園", "PLAYGROUND", "#c84a4a", "#fff6e0"],
];
const boards = () =>
  paint(
    512,
    512,
    (g) =>
      BOARDS.forEach(([ja, en, back, ink], i) => {
        const y = i * 128;
        g.fillStyle = back;
        g.fillRect(0, y, 512, 128);
        g.strokeStyle = ink;
        g.lineWidth = 6;
        g.strokeRect(9, y + 9, 494, 110);
        g.fillStyle = ink;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = fontOf(58);
        g.fillText(say(ja, en), 256, y + (say(1, 0) ? 52 : 66), 460);
        if (say(1, 0)) {
          g.font = "900 22px sans-serif";
          g.fillText(en, 256, y + 99, 460);
        }
      }),
    false,
  );

// Layers of paint: what does not overlap may lie at the same height, so that the
// ground does not rise with every line on it.
export const layers = (pen) => {
  const from = pen.n;
  return (k) => ((pen.n = from + k), pen);
};

export default {
  kinds: [
    "hTier",
    "hLanding",
    "hHome",
    "hAttic",
    "hWall",
    "hSteps",
    "hChute",
    "hRoad",
    "hBase",
    "hHall",
    "hAnnex",
    "hRoof",
    "hGate",
    "hLintel",
    "hPost",
    "hBell",
    "hTrunk",
    "hPlay",
    "hGym",
    "hSand",
  ],
  ground(pen) {
    const on = layers(pen),
      green = "#55705a",
      stone = "#a8a596",
      joint = "#8a8878";
    on(0).rect("#4a5260", 146, 346, 146, 186);
    on(0).rect("#4a5260", 146, 184, 186, 346);
    // Pavements round the houses, and the lanes between them in cobbles.
    for (const [x0, x1, z0, z1] of [
      [147.4, 164.6, 148.2, 335],
      [169.4, 183.8, 148.2, 193],
      [169.4, 183.8, 254, 346],
      [185.4, 248.4, 148.2, 186],
      [278.4, 328, 148.2, 166],
    ]) {
      on(1).rect("#d0cdbd", x0 - 0.16, x1 + 0.16, z0 - 0.16, z1 + 0.16);
      on(2).rect(stone, x0, x1, z0, z1);
      for (let x = x0 + 2.4; x < x1 - 0.5; x += 2.4)
        on(3).line(joint, 0.06, x, z0, x, z1);
      for (let z = z0 + 2.4; z < z1 - 0.5; z += 2.4)
        on(3).line(joint, 0.06, x0, z, x1, z);
    }
    // A lane of darker setts along the foot of the hill.
    for (let x = 186; x < 248; x += 1.1)
      for (const z of [163.1, 164.3, 180.6, 181.8, 183])
        on(4).rect(
          ((x * 10) | 0) % 3 ? "#8d8f88" : "#9b9a8c",
          x + (z > 164 && z < 182 ? 0.3 : 0),
          x + 0.95,
          z,
          z + 1.05,
        );
    for (const [x0, x1, z0, z1] of [
      [170, 183.6, 197, 203],
      [264, 276, 150, 176],
      [343, 346, 146, 186],
      [164.8, 169.2, 336, 346],
    ])
      on(3).rect(green, x0, x1, z0, z1);
    on(4).line("#eef0f6", 0.18, 167, 150, 167, 340, 2);
    for (const z of [148.5, 196, 252])
      on(4).rect("#f2f3f8", 164.9, 169.1, z, z + 0.5);
    for (let z = 204; z < 250; z += 15) {
      on(4).disc("#3a414e", 167, z, 0.7);
      on(5).ring("#6a7282", 167, z, 0.5, 0.1);
    }
    // The square before the steps.
    on(2).rect("#b9b4a2", 248.6, 261.4, 146, 149);
    for (let k = 0; k < 6; k++)
      on(3).rect(
        k % 2 ? "#c9c4b0" : "#a39e8e",
        249 + k * 2,
        251 + k * 2,
        146,
        148.4,
      );
    on(4).rect("#fff0c8", 332.5, 341.5, 147, 147.6);
    on(4);
    for (let x = 250; x < 260; x += 1.2)
      on(4).rect("#dfe3f2", x, x + 0.6, 140, 144.6);
    on(7);
  },
  dress(kit, parts, { boxes, wedges }) {
    const { scene, solid, neon, pools } = kit,
      { street, facades, over, lid, lantern, halos } = parts,
      show = shower(scene);
    for (const qx of [0, 1])
      for (const qz of [0, 1]) show(made("hHill", qx, qz, wedges));
    show(made("hRoofs"));
    const far = shower(scene, 0.5);
    far(made("hTemple"));
    far(made("hOld"), ...[CEDAR[0], CEDAR[2], CEDAR[1]]);

    // ------------------------------------------------- the ground up there
    const level = (y, draw) => {
      const pen = new Ground();
      draw(layers(pen), pen);
      return [y, pen];
    };
    const paved = (on, x0, x1, z0, z1, c = "#aaa796", j = "#8d8a7a") => {
      on(1).rect(c, x0, x1, z0, z1);
      for (let x = x0 + 2.5; x < x1 - 0.4; x += 2.5)
        on(2).line(j, 0.06, x, z0, x, z1);
      for (let z = z0 + 2.5; z < z1 - 0.4; z += 2.5)
        on(2).line(j, 0.06, x0, z, x1, z);
    };
    const road = (on, x0, x1, z0, z1, along) => {
      on(3).rect("#565c6c", x0, x1, z0, z1);
      const [m, n] = [(x0 + x1) / 2, (z0 + z1) / 2];
      if (along === "x") {
        on(4).line("#f0c04a", 0.16, x0, n, x1, n, 2);
        for (const z of [z0 + 0.5, z1 - 0.5])
          on(4).line("#e4e6ee", 0.14, x0, z, x1, z);
      } else {
        on(4).line("#f0c04a", 0.16, m, z0, m, z1, 2);
        for (const x of [x0 + 0.5, x1 - 0.5])
          on(4).line("#e4e6ee", 0.14, x, z0, x, z1);
      }
    };
    const lawn = "#5f8a5a",
      tops = [
        level(4, (on) => {
          on(0).rect(lawn, 184, 346, 186, 224);
          on(0).rect(lawn, 184, 196, 224, 346);
          paved(on, 184, 346, 186, 193.6);
          paved(on, 184, 196, 193.6, 346, "#9d9f94");
          paved(on, 196, 249.8, 206.4, 211.6, "#b6ad98");
          road(on, 308, 330, 206, 223.8, "x");
          road(on, 316, 328, 176, 206, "z");
          on(1).rect("#74a066", 262, 314, 207, 214);
        }),
        level(8, (on) => {
          on(0).rect(lawn, 196, 346, 224, 262);
          on(0).rect(lawn, 188, 206, 262, 346);
          paved(on, 196, 346, 224, 231.6);
          paved(on, 196, 206, 244, 346, "#9d9f94");
          road(on, 262, 282, 246, 261.6, "x");
          road(on, 262, 272, 214, 246, "z");
          // The playground: sand, and soft ground in colours.
          on(1).rect("#e0b070", 298, 329, 232, 250);
          on(2).disc("#f0c88a", 313, 234, 4.6);
          on(2).disc("#7ac0a8", 302, 239, 5);
          on(3).disc("#9ad8c0", 302, 239, 3.6);
          on(2).disc("#e88a70", 322, 234, 3.8);
        }),
        level(12, (on) => {
          on(0).rect(lawn, 206, 346, 262, 300);
          on(0).rect("#527a52", 300, 346, 300, 346);
          on(0).rect(lawn, 206, 212, 300, 346);
          paved(on, 206, 346, 262, 268.6);
          road(on, 284, 324, 290.5, 300, "x");
          road(on, 312, 324, 252, 290.5, "z");
          // A path of earth from the road to the tree.
          on(1).rect("#8a7a58", 314.5, 321.5, 299.6, 316);
          for (let z = 301; z < 316; z += 1.7)
            on(4).rect(
              "#b9b6a8",
              316.4 + ((z * 10) % 7) / 9,
              319 + ((z * 10) % 7) / 9,
              z,
              z + 1.1,
            );
          on(4).rect("#c9c6b6", 284, 324, 299.7, 300.2);
          on(1).disc("#8a7a58", CEDAR[0], CEDAR[1], 8);
          on(2).ring("#c9c6b6", CEDAR[0], CEDAR[1], 8, 0.7);
          on(3).ring("#a39e8e", CEDAR[0], CEDAR[1], 6.4, 0.16);
        }),
        level(16, (on) => {
          on(0).rect("#cfc7ae", 212, 300, 300, 346);
          on(0).rect("#cfc7ae", 260, 268, 291, 300);
          // Raked gravel beside a way of slabs.
          for (let z = 302; z < 346; z += 0.9) {
            on(1).line("#bdb498", 0.1, 213, z, 250, z);
            on(1).line("#bdb498", 0.1, 260, z, 299, z);
          }
          for (let z = 300; z < 318; z += 2)
            for (let x = 250; x < 260; x += 2.5)
              on(2).rect(
                (x * 2 + z) % 3 ? "#a8a596" : "#b9b6a8",
                x + 0.06,
                x + 2.44,
                z + 0.06,
                z + 1.94,
              );
          on(1).disc("#6f9a5c", 222, 318, 5.5);
          on(2).ring("#8d8f88", 222, 318, 5.5, 0.5);
          on(1).disc("#6f9a5c", 224, 336, 4);
        }),
      ],
      p = [],
      c = [];
    for (const [y, pen] of tops)
      for (const cell of pen.cells.values()) {
        cell.p.forEach((v, i) => p.push(i % 3 === 1 ? v + y : v));
        c.push(...cell.c);
      }
    const turf = new T.BufferGeometry();
    turf.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    turf.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    scene.add(
      new T.Mesh(
        turf,
        new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
      ),
    );

    // ------------------------------------------------------ family houses
    const WAYS = ["plaster", "tile", "wood", "edo", "plaster"],
      UPPER = ["BSB", "SBS", "TTS", "BBS", "SHS"],
      LOWER = ["SDS", "DSS", "LDL", "SSD", "TDS"],
      PART = {
        B: "balcony",
        T: "terrace",
        S: "sash",
        L: "lattice",
        H: "shutters",
        D: "back",
        N: "blank",
      };
    HOMES.forEach(([x0, x1, z0, z1, y, h], i) => {
      const b = {
          x: (x0 + x1) / 2,
          z: (z0 + z1) / 2,
          hx: (x1 - x0) / 2,
          hz: (z1 - z0) / 2,
          top: y + h,
        },
        style = WAYS[i % 5],
        wall = wallOf(style, i * 3 + 1),
        trim = trimOf(style, i),
        floors = h > 5 ? 2 : 1,
        tall = h / floors;
      solid.add(
        0x1a1726,
        b.x,
        y + h / 2,
        b.z,
        b.hx * 2 - 2,
        h - 0.04,
        b.hz * 2 - 2,
      );
      over[style].home = [b.x, b.z];
      [..."nswe"].forEach((side, k) => {
        const f = FACE[side](b),
          len = f[6],
          n = max(1, Math.round(len / 2.6));
        facades.wall(f, [b.x, b.z]);
        for (let q = 0; q < floors; q++)
          for (let a = 0; a < n; a++) {
            const row =
              side === "s" || side === "n"
                ? (q ? UPPER : LOWER)[i % 5]
                : ["SNS", "NSS"][(i + k) % 2];
            facades.add(
              PART[row[a % 3]],
              (len * (a + 0.5)) / n,
              y + q * tall,
              len / n,
              tall,
              wall,
              trim,
              i * 31 + k * 7 + a * 3 + q * 13,
            );
          }
        if (floors > 1)
          facades.add("band", len / 2, y + tall, len, 1, wall, trim);
        facades.add("corner", 0, y, 1, h, wall, trim);
        facades.add("end", len, y, 1, h, wall, trim);
        sheet(
          over[style],
          f,
          0,
          len,
          y,
          y + h,
          0.02,
          [0, 0, max(1, Math.round(len)) / 8, h / 6.4],
          grey(SHADE[side]),
          0.8,
        );
      });
      lid(b, TILES[(i * 3 + (i >> 2)) % 5]);
      // The garden.
      for (const [o, name, ...how] of [
        [-b.hx + 1.4, "hHedge", 0x4f8a4c, 0x6aa85a, 0x3f7444],
        [b.hx - 1.4, "hHedge", 0x4f8a4c, 0x6aa85a, 0x3f7444],
      ])
        if ((z0 - 186) % 38 < 11)
          street.put(name, b.x + o, y, z0 - 1.05, 0, [1, 1, 0.8], ...how);
      if (i % 3 === 0)
        street.put(
          "bike",
          b.x + 1.9,
          y,
          z0 - 0.6,
          0.06,
          1,
          [0x3ab8e0, 0xff6a5a, 0xf4f0e0][i % 2],
        );
      if (floors < 2) street.put("chiller", b.x + 2, y + h, b.z + 2, i);
      street.put("aerial", x0 + 1.1, y + h, z1 - 1.1, i);
      pools.add(0xffc27a, b.x, y + 0.06, z0 - 2, 5, 1, 4);
    });
    for (const b of boxes) {
      if (b.kind !== "hWall") continue;
      const y = b.top - 1.3;
      solid.add(0xe8dcc2, b.x, y + 0.62, b.z, b.hx * 2, 1.24, b.hz * 2);
      solid.add(
        0x7f8788,
        b.x,
        y + 0.16,
        b.z,
        b.hx * 2 + 0.06,
        0.32,
        b.hz * 2 + 0.06,
      );
      solid.add(0x3f4c5c, b.x, y + 1.24, b.z, b.hx * 2 + 0.2, 0.12, 0.74);
      solid.add(0x55657a, b.x, y + 1.36, b.z, b.hx * 2 + 0.2, 0.12, 0.3);
    }

    // ------------------------------------------------- what stands about
    const open = (x, z, y = 0, r = 0.5) =>
        !collide({ x, y, z }, r).touch &&
        abs(groundAt(x, z, y + 0.4) - y) < 0.1,
      tree = (x, z, y, tones, k = 1) =>
        open(x, z, y) &&
        street.put(
          "tree",
          x,
          y,
          z,
          x * 3 + z,
          k,
          Math.round(x + z) & 1,
          ...tones,
        ),
      cedar = (x, z, y, k = 1) =>
        open(x, z, y) &&
        street.put(
          "hCedar",
          x,
          y,
          z,
          x + z,
          [k, k * (0.95 + rnd() * 0.3), k],
          ...[
            [0x3f8a66, 0x2f6e58],
            [0x4f9460, 0x3a7850],
          ][(x + z) & 1],
        ),
      lamp = (x, z, y) => {
        street.put("lamp", x, y, z, 0, 1, 0xffe2b0, 0x3a4a48, 4.8, "park");
        pools.add(0xffd090, x, y + 0.06, z, 5, 1, 5);
        halos.add(0xffd090, x, y + 5.1, z, 4.2, 4.2, 1);
      };
    // Cherry trees along the lips and the steps; dark cedars behind the temple.
    for (const [x, z, y, k] of [
      [187, 209, 4, 1.15],
      [187.5, 222, 4, 1],
      [247.4, 189, 4, 1.2],
      [262.6, 190, 4, 1.15],
      [262.6, 209, 4, 1.1],
      [312, 200, 4, 1.15],
      [330, 196, 4, 1],
      [344, 196, 4, 1.1],
      [344, 212, 4, 1.1],
      [247.4, 228, 8, 1.2],
      [262.8, 251, 8, 0.9],
      [246, 246, 8, 1.1],
      [277, 235, 8, 1.15],
      [296, 228.5, 8, 1],
      [330, 244, 8, 1.1],
      [344, 232, 8, 1.1],
      [344, 250, 8, 1],
      [209, 266, 12, 1.1],
      [223.5, 268, 12, 1],
      [247.4, 266, 12, 1.2],
      [262.6, 267, 12, 1.2],
      [262.6, 284, 12, 1],
      [296, 268, 12, 1.1],
      [248, 284, 12, 1],
      [222, 318, 16, 1.5],
      [224, 336, 16, 1.1],
      [245.5, 308, 16, 1.2],
      [265, 308, 16, 1.2],
      [276, 322, 16, 1.25],
      [296, 322, 16, 1],
      [215, 304, 16, 1],
    ])
      tree(x, z, y, (x + z) % 2 ? PINK : ROSE, k);
    for (const [x, z, k] of [
      [266, 152, 1.1],
      [274, 158, 1],
      [265.6, 166, 1.1],
      [173, 200, 1],
      [180, 199.6, 0.9],
      [344.4, 160, 1],
      [344.4, 176, 1.1],
      [166.8, 342, 1],
      [330, 168, 0.9],
    ])
      tree(x, z, 0, [MOSS, PINK, MAPLE][((x + z) % 3) | 0], k);
    for (let i = 0; i < 64; i++) {
      // Round the temple, and the grove round the old one.
      const [x, z, y] =
        i < 14
          ? [214 + (i % 2) * 3 + rnd(), 322 + i * 1.7, 16]
          : i < 32
            ? [272 + ((i * 5) % 27), 326 + ((i * 7) % 19), 16]
            : [303 + ((i * 13) % 42), 302 + ((i * 17) % 43), 12];
      if (y === 12 && hypot(x - CEDAR[0], z - CEDAR[1]) < 10) continue;
      if (hypot(x - 276, z - 322) < 4) continue;
      cedar(x, z, y, 1 + rnd() * 0.5);
    }
    for (const [x, z, y] of [
      [186, 340, 4],
      [186, 322, 4],
      [193, 334, 4],
      [198, 341, 8],
      [208, 342, 12],
      [208.5, 320, 12],
      [343, 276, 12],
      [343, 290, 12],
      [334, 292, 12],
      [343, 262, 8],
      [330, 218, 4],
      [174, 334, 0],
      [180, 338, 0],
      [172, 343, 0],
      [155, 340, 0],
      [160, 343, 0],
      [150, 342, 0],
    ])
      cedar(x, z, y, 1.05 + rnd() * 0.3);
    for (const [x, z, y] of [
      [200, 190.5, 4],
      [232, 190.5, 4],
      [278, 190.5, 4],
      [308, 209, 4],
      [204, 209, 4],
      [226, 209, 4],
      [212, 228.5, 8],
      [236, 228.5, 8],
      [290, 228.5, 8],
      [330.6, 236, 8],
      [300, 250, 8],
      [220, 246, 8],
      [224, 266, 12],
      [276, 266, 12],
      [310, 286, 12],
      [230, 284, 12],
      [330, 300, 12],
      [312, 312, 12],
      [165.6, 205, 0],
      [165.6, 241, 0],
      [165.6, 272, 0],
      [165.6, 304, 0],
      [169, 196, 0],
      [201, 164.6, 0],
      [233, 164.6, 0],
      [294, 168, 0],
      [263, 175, 0],
    ])
      if (open(x, z, y)) lamp(x, z, y);
    // Lanterns up both sides of the steps.
    for (let z = 150; z < 300; z += 9.5) {
      const y = ((z - 148) * 4) / 38;
      for (const s of [-1, 1]) {
        street.put("hLamp", 255 + s * 4.45, y, z);
        if (z % 19 < 9.5)
          pools.add(0xffa860, 255 + s * 3.6, y + 0.12, z, 2.6, 1, 2.6);
      }
    }
    for (const [x, z, y] of [
      [247, 304.5, 16],
      [263, 304.5, 16],
      [247.5, 314, 16],
      [262.5, 314, 16],
      [318, 314, 12],
      [330, 314, 12],
      [231, 322, 16],
    ]) {
      street.put("stone", x, y, z);
      pools.add(0xffa050, x, y + 0.06, z, 2.8, 1, 2.8);
    }
    const near = HALL.z - 9.6;
    for (let k = -3; k <= 3; k++)
      if (k) lantern(HALL.x + k * 3, HALL.floor + 3.4, near, 0xffb04a, 0.36);
    halos.add(0xffb060, HALL.x, 20, near - 1, 26, 12, 1);
    halos.add(0xffa050, BELL[0], 19, BELL[1], 8, 8, 1);

    // Lanterns on a ring of ropes about the old cedar, and light from below.
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * PI * 2,
        y = CEDAR[2] + 5.6 - 0.5 * abs(sin(a * 2.5));
      lantern(
        CEDAR[0] + cos(a) * 6.4,
        y,
        CEDAR[1] + sin(a) * 6.4,
        0xffb04a,
        0.34,
      );
    }
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * PI * 2,
        [x, z] = [CEDAR[0] + cos(a) * 6.4, CEDAR[1] + sin(a) * 6.4];
      solid.add(RAILING, x, CEDAR[2] + 2.9, z, 0.16, 5.8, 0.16);
    }
    halos.add(0xffb060, CEDAR[0], CEDAR[2] + 20, CEDAR[1], 30, 34, 1);
    // The playground.
    street.put("hTower", 305, 8, 238, 0);
    street.put("hDome", 313, 8, 234);
    street.put("swings", 322, 8, 234.4, 0, 0.72);
    for (const b of boxes)
      if (b.kind === "hSand") {
        solid.add(0x9a6a44, b.x, 8.2, b.z, b.hx * 2, 0.44, b.hz * 2);
        solid.add(
          0xf4dc9c,
          b.x,
          8.42,
          b.z,
          b.hx * 2 - 0.6,
          0.06,
          b.hz * 2 - 0.6,
        );
        solid.add(0xff5a6e, b.x - 1, 8.75, b.z + 0.6, 0.5, 0.5, 0.5);
        solid.add(0x3ab8e0, b.x + 1.2, 8.7, b.z - 1, 0.4, 0.4, 0.4);
      }
    for (const [x, z, y, yaw] of [
      [300, 248, 8, 0],
      [310, 248, 8, PI],
      [298.6, 232, 8, PI / 2],
      [216, 312, 16, PI / 2],
      [241, 310, 16, -PI / 2],
      [270, 305, 16, PI / 2],
      [208, 228, 8, PI],
      [194, 191.5, 4, PI],
      [285, 266.5, 12, PI],
      [326, 332, 12, PI],
      [176, 204, 0, PI / 2],
    ])
      if (open(x, z, y)) street.put("bench", x, y, z, yaw);
    // Mirrors and signs at the bends, pots at the doors, bushes on the lips.
    for (const [x, z, y, yaw] of [
      [329.4, 207, 4, -2.2],
      [261.4, 246, 8, 2.2],
      [325.6, 290, 12, -2.3],
      [263, 177, 0, 2.3],
      [165.2, 194.6, 0, 2.4],
      [184.6, 164.4, 0, -PI / 2],
    ])
      if (open(x, z, y, 0.1)) street.put("hMirror", x, y, z, yaw);
    for (const [x, z, y, yaw, form] of [
      [265.4, 149, 0, PI, 0],
      [165.4, 149, 0, PI, 0],
      [330.6, 149, 0, PI, 1],
      [330.8, 258, 8, 0, 1],
      [286, 289.2, 12, PI, 1],
      [326, 250, 8, 0, 0],
      [248.6, 148.6, 0, PI, 2],
      [185, 149.4, 0, PI, 2],
      [310, 225.6, 8, PI, 2],
      [169.2, 252.6, 0, PI, 0],
    ])
      if (open(x, z, y, 0.05)) street.put("hSign", x, y, z, yaw, 1, form);
    for (let i = 0; i < 70; i++) {
      const [z, y] = [
          [187.4, 4],
          [225.4, 8],
          [263.4, 12],
        ][i % 3],
        x = 200 + ((i * 29) % 144);
      if (!open(x, z, y, 0.35) || abs(x - 255) < 7 || abs(x - 337) < 7)
        continue;
      street.put(
        "hBush",
        x,
        y,
        z,
        i,
        0.8 + rnd() * 0.3,
        ...[
          [0x6a8af0, 0xa08af4],
          [0xf08ac0, 0xffc0dc],
        ][i % 2],
      );
    }
    for (const [x, z] of [
      [164, 168],
      [164, 214],
      [164, 217],
      [170.2, 183],
      [170.2, 275],
      [201, 149.4],
      [217, 149.4],
      [233, 149.4],
      [294, 149.4],
      [310, 149.4],
      [200.6, 168],
      [216.6, 170],
      [232.6, 176],
      [149.2, 164],
      [149.2, 210],
      [149.2, 257],
    ])
      if (open(x, z, 0, 0.1))
        street.put(
          "pot",
          x,
          0,
          z,
          x,
          0.9,
          (x + z) % 2 ? 0xb8603a : 0x3a5a78,
          [0x3f8a4c, 0x5fae62, 0x7ac070],
        );
    for (const [x, z, yaw, form, color] of [
      [166, 226, PI / 2, 3, 0xf0ece0],
      [165.9, 262, PI / 2, 1, 0x4f9a72],
      [166, 318, PI / 2, 0, 0xc8442c],
      [286, 165.4, 0, 3, 0xe8b02a],
      [316, 165.4, 0, 1, 0x2a6ab8],
    ])
      street.put("car", x, 0, z, yaw, 1.1, form, color);
    street.put("post", 184.6, 0, 148.8, PI);
    street.put("scooter", 202, 0, 165.2, PI / 2, 1, 0x3aa8a0);
    street.put("bike", 234, 0, 168, PI / 2, 1, 0xff8a3a);

    // Poles and slack wires up the hill from terrace to terrace.
    const wires = [],
      line = (list) =>
        list.forEach(([x, z, y, yaw = 0], i) => {
          street.put("pole", x, y, z, yaw);
          pools.add(
            0xffc27a,
            x + sin(yaw) * 1.5,
            y + 0.06,
            z + cos(yaw) * 1.5,
            3.4,
            1,
            3.4,
          );
          if (!i) return;
          const [a, b, c] = list[i - 1];
          for (const o of [-0.9, -0.45, 0.45, 0.9])
            for (let k = 0; k < 10; k++)
              for (const t of [k / 10, (k + 1) / 10])
                wires.push(
                  a + (x - a) * t + o * 0.7,
                  c +
                    (y - c) * t +
                    8.6 -
                    4 * t * (1 - t) * (0.9 + abs(o) * 0.4),
                  b + (z - b) * t + o * 0.7,
                );
        });
    line([
      [169, 163, 0, -PI / 2],
      [169, 178, 0, -PI / 2],
      [169, 194.5, 0, -PI / 2],
      [169, 224, 0, -PI / 2],
      [169, 254.4, 0, -PI / 2],
      [169, 269, 0, -PI / 2],
      [169, 299, 0, -PI / 2],
      [169, 329, 0, -PI / 2],
    ]);
    line([
      [233, 163.6, 0, PI],
      [217, 181.6, 0, PI],
      [218.6, 193.8, 4, PI],
      [214, 208, 4, PI],
      [212.6, 231, 8, PI],
      [219.4, 246, 8, PI],
      [223.6, 268.4, 12, PI],
      [229.6, 284.6, 12, PI],
    ]);
    line([
      [294, 164, 0, 0],
      [293.6, 193.8, 4, PI],
      [293.6, 210, 4, PI],
      [295.4, 231, 8, PI],
      [294.6, 269, 12, PI],
      [327.6, 290.4, 12, -PI / 2],
    ]);
    const strings = new T.BufferGeometry();
    strings.setAttribute("position", new T.Float32BufferAttribute(wires, 3));
    scene.add(
      new T.LineSegments(strings, new T.LineBasicMaterial({ color: 0x141826 })),
    );

    // Boards: on the gate, at the temple, where the chute begins.
    const plates = new Quads(),
      plate = (i, x, y, z, w, h, side = "s") => {
        const b = { x, z, hx: w / 2, hz: 0.06 },
          f = FACE[side](b);
        solid.add(RAILING, x, y, z, w + 0.2, h + 0.2, 0.1);
        sheet(plates, f, 0, w, y - h / 2, y + h / 2, 0.02, [
          0,
          0.75 - i / 4,
          1,
          0.25,
        ]);
      };
    plate(1, 255, 8.4, 155.7, 4.8, 1.2);
    plate(0, 255, 21.1, 302.6, 4, 1);
    plate(0, 255, HALL.floor + 4.15, 323.2, 5.2, 1.3);
    for (const x of [326.6, 330.4])
      solid.add(RAILING, x, 13.6, 264.4, 0.16, 3.2, 0.16);
    plate(2, 328.5, 14.7, 264.4, 4, 1, "n");
    for (const x of [297.9, 301.9])
      solid.add(RAILING, x, 9.3, 230.8, 0.16, 2.6, 0.16);
    plate(3, 299.9, 10.2, 230.8, 4, 1);
    plates.mesh(
      scene,
      new T.MeshBasicMaterial({ map: boards(), side: T.DoubleSide }),
    );
    neon.add(CREAM, 255, 9.25, 155.9, 5, 0.08, 0.1);
  },
};
