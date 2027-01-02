// The Kick Coils, KC-01: two fat wheels with a ring of light in each, a steel bridge
// between them, plates over a dark knitted boot, and a brace round the heel. Built
// here out of shapes that are traced from the drawing, and put into the body of each
// skater in place of the boots it was modelled with (`refit`), so that they cost no
// draw call and finishes, holograms and the lighter models have them too.
//
// A skate stands in a space of its own: metres on a body 1.8 m tall, x to the left,
// y up from the ground, z to the toes, the middle of its base at 0. Shapes on its
// sides are given in points of the drawing: 835 of them from heel to toe.
import * as T from "three";
import { footing } from "./footing.js";
const { sin, cos, abs, min, max, hypot, sign, asin, PI } = Math,
  mix = (a, b, k) => a + (b - a) * k,
  smooth = (x) => ((x = min(1, max(0, x))), x * x * (3 - 2 * x));
export const LIGHT = 0x2fe6ff;
// Plates and brace of each skater's own pair.
const OWN = [
  { plate: 0x2b2a31, brace: 0xe2a92f },
  { plate: 0x35222a, brace: 0xa3203f },
  { plate: 0xf1f2f5, brace: 0x2cc3ea },
  { plate: 0x2a2735, brace: 0x7443cf },
];
// The old boots are not drawn below this height; the collar hides the edge.
const CUT = 0.28,
  ROUND = 0.72; // how square a slice through the boot is: 1 is an ellipse
export const KNIT = 0x17171d,
  SOLE = 0x34363f,
  TYRE = 0x1c1d23,
  STEEL = 0xa4acb8,
  LACE = 0x3b3d47,
  CREAM = 0xf3ead8;
// It is drawn large. This is its size on a foot: across, up to the ankle, along; and
// how high the collar then ends up.
const SIZE = [0.78, 0.84, 0.84],
  ANKLE = 0.17,
  TOP = 0.3;
const lift = (y) =>
  y < ANKLE
    ? y * SIZE[1]
    : ANKLE * SIZE[1] +
      ((y - ANKLE) * (TOP - ANKLE * SIZE[1])) / (0.342 - ANKLE);
// The leg in the collar: the old boot that is left above it is drawn in to a sock.
const SOCK = { from: 0.385, to: 0.335, thin: 0.74 };
// Up to this height it has the colour of a sock (models.js), for each skater.
export const SOCKS = [0.374, 0.366, 0.376, 0.364];
// What a point is, in the fourth number of its colour (models.js reads it).
export const KIND = { paint: 1, brace: 0.75, light: 0.5 };

// Slices: height, the front, the back, half the width.
const SLICES = [
  [0.0, 0.18, -0.18, 0.058],
  [0.06, 0.194, -0.19, 0.061],
  [0.09, 0.2, -0.195, 0.063],
  [0.118, 0.2, -0.2, 0.063],
  [0.14, 0.186, -0.2, 0.061],
  [0.155, 0.158, -0.199, 0.059],
  [0.17, 0.118, -0.197, 0.057],
  [0.187, 0.082, -0.193, 0.056],
  [0.212, 0.05, -0.186, 0.056],
  [0.25, 0.018, -0.178, 0.058],
  [0.29, 0, -0.168, 0.062],
  [0.36, 0, -0.16, 0.064],
];
function slice(y) {
  let i = 1;
  while (i < SLICES.length - 1 && SLICES[i][0] < y) i++;
  const a = SLICES[i - 1],
    b = SLICES[i],
    k = min(1, max(0, (y - a[0]) / (b[0] - a[0])));
  return [mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)];
}
const PX = 0.4 / 835;
// Height and place along the boot of a point of the drawing. Above the ankle it is
// drawn taller, to reach as far up the leg as the old boots did.
const high = (py) => {
  const y = (690 - py) * PX;
  return y < 0.17 ? y : 0.17 + (y - 0.17) * 1.3;
};
const along = (px) => (518 - px) * PX;

export class Skate {
  // `leg`: what goes in at the top: its middle (x, z) and half its width and depth.
  // `rough`: for far away, a tenth of it and none of the small things.
  constructor(leg, side, { plate, brace }, rough = false) {
    Object.assign(this, { leg, side, plate, brace });
    this.at = [];
    this.normal = [];
    this.color = [];
    this.index = [];
    this.rough = rough;
    this.small = false; // what is added now is left out of a rough one
  }
  // A place on the boot: `a` goes round it, 0 on its left, PI / 2 at the toes.
  skin(a, y, out = 0) {
    const p = this.bare(a, y);
    if (!out) return p;
    const e = 0.004,
      q = this.bare(a + 0.02, y),
      r = this.bare(a - 0.02, y),
      s = this.bare(a, y + e),
      t = this.bare(a, y - e),
      u = q.map((v, i) => v - r[i]),
      w = s.map((v, i) => v - t[i]),
      n = [
        w[1] * u[2] - w[2] * u[1],
        w[2] * u[0] - w[0] * u[2],
        w[0] * u[1] - w[1] * u[0],
      ],
      l = hypot(...n) || 1;
    return p.map((v, i) => v + (n[i] / l) * out);
  }
  bare(a, y) {
    const [f, b, w] = slice(y),
      { leg } = this,
      k = smooth((y - 0.19) / 0.12),
      mid = mix((f + b) / 2, leg.z, k),
      deep = mix((f - b) / 2, leg.deep, k),
      wide = mix(w, leg.wide, k),
      c = cos(a),
      s = sin(a);
    return [
      leg.x * k + wide * sign(c) * abs(c) ** ROUND,
      y,
      mid + deep * sign(s) * abs(s) ** ROUND,
    ];
  }
  // The same for a point of the drawing; `s` is the side, 1 or -1.
  spot([px, py], s) {
    const y = high(py),
      [f, b] = [this.bare(PI / 2, y)[2], this.bare(-PI / 2, y)[2]],
      t = min(1, max(-1, (2 * along(px) - f - b) / (f - b))),
      a = sign(t) * asin(abs(t) ** (1 / ROUND));
    return [s > 0 ? a : PI - a, y];
  }
  add(at, index, color, kind, normal) {
    if (this.small && this.rough) return;
    const from = this.at.length / 3,
      c = new T.Color(color),
      g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
    if (!normal) {
      g.setIndex(index);
      g.computeVertexNormals();
      normal = g.attributes.normal.array;
    }
    for (const v of at) this.at.push(v);
    for (const v of normal) this.normal.push(v);
    for (const i of index) this.index.push(from + i);
    for (let i = 0; i < at.length; i += 3)
      this.color.push(c.r, c.g, c.b, KIND[kind]);
  }
  geo(g, color, kind = "paint") {
    const n = g.attributes.position.count;
    this.add(
      [...g.attributes.position.array],
      g.index ? [...g.index.array] : [...Array(n).keys()],
      color,
      kind,
      [...g.attributes.normal.array],
    );
  }
  // A plate on one side: its outline, `out` from the boot, and its edge.
  plateOn(s, outline, out, color, kind = "paint", holes = [], fine = 0.03) {
    const to = (p) => this.spot(p, s);
    this.patch(
      [outline, ...holes].map((l) => l.map(to)),
      out,
      color,
      kind,
      fine,
    );
  }
  // The same by places round the boot. `lines`: the outline, then holes in it.
  patch(lines, out, color, kind, fine = 0.03) {
    if (this.rough) ((fine = 0.1), (out += 0.006));
    const V = (l) => l.map((p) => new T.Vector2(...p)),
      flat = lines.flat().map((p) => [...p]);
    let tris = T.ShapeUtils.triangulateShape(
      V(lines[0]),
      lines.slice(1).map(V),
    );
    const where = flat.map((p) => this.skin(p[0], p[1], out)),
      cut = new Map(),
      half = (i, j) => {
        const key = i < j ? i * 65536 + j : j * 65536 + i;
        if (!cut.has(key)) {
          const a = where[i],
            b = where[j];
          if (hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < fine)
            cut.set(key, -1);
          else {
            const m = [0, 1].map((k) => (flat[i][k] + flat[j][k]) / 2);
            cut.set(key, flat.push(m) - 1);
            where.push(this.skin(m[0], m[1], out));
          }
        }
        return cut.get(key);
      };
    for (let n = 0; n < 5; n++) {
      const next = [];
      for (let [a, b, c] of tris) {
        let [x, y, z] = [half(a, b), half(b, c), half(c, a)];
        const many = (x >= 0) + (y >= 0) + (z >= 0);
        if (!many) next.push([a, b, c]);
        else if (many === 3)
          next.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]);
        else {
          // Turned until the first edge is cut, and the last is not.
          while (x < 0 || z >= 0) {
            [a, b, c] = [b, c, a];
            [x, y, z] = [y, z, x];
          }
          if (many === 1) next.push([a, x, c], [x, b, c]);
          else next.push([x, b, y], [a, x, y], [a, y, c]);
        }
      }
      if (next.length === tris.length) break;
      tris = next;
    }
    // Which way round they have to go to face outwards.
    const area = tris.reduce((t, [a, b, c]) => {
        const [p, q, r] = [flat[a], flat[b], flat[c]];
        return (
          t + (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
        );
      }, 0),
      back = area > 0;
    this.add(
      where.flat(),
      tris.flatMap(([a, b, c]) => (back ? [a, c, b] : [a, b, c])),
      color,
      kind,
    );
    // The edge: from every border down to the boot.
    const count = new Map();
    for (const t of tris)
      for (let k = 0; k < 3; k++) {
        const i = t[k],
          j = t[(k + 1) % 3],
          key = min(i, j) * 65536 + max(i, j);
        count.set(key, count.has(key) ? null : [i, j]);
      }
    const at = [],
      index = [];
    for (const e of count.values()) {
      if (!e) continue;
      const [i, j] = back ? e : [e[1], e[0]],
        n = at.length / 3,
        low = (q) => this.skin(flat[q][0], flat[q][1], -0.002);
      at.push(...where[i], ...where[j], ...low(i), ...low(j));
      index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    }
    const was = this.small;
    this.small = true;
    this.add(at, index, color, kind);
    this.small = was;
  }
  // A cord through places.
  cord(list, r, color, kind = "paint") {
    const path = new T.CatmullRomCurve3(list.map((p) => new T.Vector3(...p)));
    const g = new T.TubeGeometry(path, list.length * 2, r, 5, false);
    this.geo(g, color, kind);
  }
  // A shape in the side view, `half` its width to either side.
  across(list, half, color) {
    const s = new T.Shape(
        list.map(([x, y]) => new T.Vector2(along(x), high(y))),
      ),
      g = new T.ExtrudeGeometry(s, { depth: half * 2, bevelEnabled: false });
    // From x, y, depth to z, y, x.
    g.translate(0, 0, -half).rotateY(-PI / 2);
    this.geo(g, color);
  }
  wheel(z, r, half) {
    const turn = (g) => g.rotateZ(PI / 2).translate(0, r, z),
      rim = [
        [0.4, -1],
        [0.84, -1],
        [0.95, -0.86],
        [1, -0.5],
        [1, 0.5],
        [0.95, 0.86],
        [0.84, 1],
        [0.4, 1],
      ].map(([a, b]) => new T.Vector2(a * r, b * half));
    this.geo(
      turn(
        new T.LatheGeometry(
          this.rough ? [rim[0], rim[2], rim[5], rim[7]] : rim,
          this.rough ? 10 : 22,
        ),
      ),
      TYRE,
    );
    for (const s of [-1, 1]) {
      const face = (g) =>
        g.rotateY((s * PI) / 2).translate(s * (half + 0.0012), r, z);
      this.geo(
        face(new T.CircleGeometry(r * 0.72, this.rough ? 8 : 20)),
        0x2a2c35,
      );
      // Light in three pieces, and the hub.
      for (const [from, long] of [
        [0.5, 1.5],
        [2.5, 1.1],
        [4.2, 1.9],
      ])
        this.geo(
          face(
            new T.RingGeometry(
              r * 0.49,
              r * 0.67,
              this.rough ? 2 : 8,
              1,
              from,
              long,
            ),
          ).translate(s * 0.0012, 0, 0),
          LIGHT,
          "light",
        );
      if (!this.rough)
        this.geo(
          new T.CylinderGeometry(r * 0.2, r * 0.26, 0.008, 10)
            .rotateZ((-s * PI) / 2)
            .translate(s * (half + 0.003), r, z),
          0x4a4e5a,
        );
    }
  }
  // `rolls`: with its wheels and the bridge.
  build(rolls = true) {
    // The knitted boot with its padded collar.
    const heights = [
        0.088, 0.105, 0.122, 0.14, 0.155, 0.17, 0.187, 0.21, 0.24, 0.27, 0.3,
        0.322, 0.336, 0.342, 0.338, 0.32,
      ],
      outs = [
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0.001, 0.003, 0.005, 0.003, -0.002, -0.008,
        -0.011,
      ],
      N = this.rough ? 10 : 28,
      at = [],
      index = [];
    if (this.rough)
      for (const l of [heights, outs])
        l.splice(0, l.length, ...[0, 3, 5, 7, 10, 13].map((i) => l[i]));
    heights.forEach((h, j) => {
      for (let i = 0; i < N; i++) {
        const a = (i / N) * 2 * PI,
          p = this.skin(a, h, outs[j]);
        // The tongue stands higher than the rest.
        p[1] += 0.016 * smooth((h - 0.27) / 0.06) * max(0, sin(a)) ** 2;
        at.push(...p);
      }
    });
    for (let j = 0; j < heights.length - 1; j++)
      for (let i = 0; i < N; i++) {
        const a = j * N + i,
          b = j * N + ((i + 1) % N);
        index.push(a, a + N, b, b, a + N, b + N);
      }
    // Its underside.
    const mid = at.length / 3;
    at.push(0, 0.088, 0);
    for (let i = 0; i < N; i++) index.push(mid, i, (i + 1) % N);
    this.add(at, index, KNIT, "paint");

    if (rolls) {
      this.wheel(0.108, 0.059, 0.047);
      this.wheel(-0.114, 0.062, 0.049);
      this.across(
        [
          [450, 640],
          [470, 565],
          [500, 530],
          [715, 500],
          [722, 612],
          [690, 590],
          [620, 572],
          [560, 580],
          [500, 610],
        ],
        0.04,
        STEEL,
      );
    }
    for (const s of [-1, 1]) {
      // The sole with its bumper.
      this.plateOn(
        s,
        [
          [98, 492],
          [180, 517],
          [412, 468],
          [480, 497],
          [700, 448],
          [800, 410],
          [800, 480],
          [700, 508],
          [590, 515],
          [505, 540],
          [470, 562],
          [435, 535],
          [335, 532],
          [225, 572],
          [110, 562],
        ],
        0.008,
        SOLE,
      );
      // The plates: over the toes, and along the side with a bolt cut out.
      this.plateOn(
        s,
        [
          [96, 490],
          [100, 435],
          [140, 380],
          [212, 362],
          [325, 342],
          [424, 393],
          [408, 464],
          [180, 512],
        ],
        0.007,
        this.plate,
        "paint",
        [
          [
            [285, 462],
            [325, 440],
            [392, 430],
            [372, 447],
          ],
        ],
      );
      this.plateOn(
        s,
        [
          [433, 395],
          [500, 352],
          [560, 322],
          [690, 255],
          [842, 320],
          [845, 365],
          [765, 428],
          [700, 444],
          [482, 492],
          [418, 464],
        ],
        0.0085,
        this.plate,
        "paint",
        [
          [
            [488, 458],
            [535, 405],
            [612, 365],
            [772, 322],
            [660, 398],
            [585, 440],
            [590, 425],
          ],
        ],
      );
      // Its edge in the colour of the brace.
      this.small = true;
      this.plateOn(
        s,
        [
          [478, 470],
          [488, 458],
          [590, 425],
          [585, 440],
          [660, 398],
          [772, 322],
          [680, 400],
          [572, 462],
          [576, 445],
        ],
        0.0105,
        this.brace,
        "brace",
      );
      this.plateOn(
        s,
        [
          [275, 468],
          [285, 462],
          [372, 447],
          [392, 430],
          [380, 458],
        ],
        0.009,
        this.brace,
        "brace",
      );
      this.small = false;
      // The brace: a frame behind the heel that runs out over the wheel.
      this.plateOn(
        s,
        [
          [940, 120],
          [886, 148],
          [845, 225],
          [803, 268],
          [846, 322],
          [848, 372],
          [768, 434],
          [738, 500],
          [703, 556],
          [726, 606],
          [778, 506],
          [850, 470],
          [890, 522],
          [945, 440],
          [945, 380],
        ],
        0.0125,
        this.brace,
        "brace",
        [
          [
            [884, 240],
            [862, 285],
            [866, 332],
            [900, 378],
            [906, 330],
          ],
        ],
      );
      // The eyelets, and the band with the letters.
      this.plateOn(
        s,
        [
          [618, 95],
          [668, 82],
          [692, 92],
          [694, 150],
          [658, 182],
          [614, 172],
        ],
        0.006,
        this.plate,
      );
      this.plateOn(
        s,
        [
          [694, 130],
          [905, 158],
          [905, 212],
          [694, 186],
        ],
        0.006,
        0x0c0c10,
      );
      this.small = true;
      // So that they read from the left on both sides.
      const word = (list) =>
        list.map(([x, y]) => [
          s > 0 ? x : 1566 - x,
          s > 0 ? y : y + (783 - x) * 0.27,
        ]);
      for (const l of [
        [
          [752, 160],
          [760, 161],
          [757, 190],
          [749, 189],
        ],
        [
          [772, 163],
          [781, 164],
          [766, 176],
          [775, 192],
          [766, 191],
          [757, 176],
        ],
        [
          [788, 165],
          [810, 168],
          [809, 174],
          [794, 172],
          [790, 189],
          [805, 191],
          [804, 197],
          [781, 194],
        ],
      ])
        this.plateOn(s, word(l), 0.0072, CREAM, "paint", [], 0.05);
      this.plateOn(
        s,
        word([
          [817, 165],
          [823, 166],
          [814, 200],
          [808, 199],
        ]),
        0.0072,
        this.brace,
        "brace",
        [],
        0.05,
      );
      this.small = false;
      // The strap, with its buckle.
      this.plateOn(
        s,
        [
          [425, 262],
          [425, 180],
          [505, 192],
          [580, 208],
          [706, 262],
          [662, 328],
          [560, 284],
          [500, 258],
        ],
        0.0135,
        this.brace,
        "brace",
      );
      for (const [l, out, c] of [
        [
          [
            [588, 206],
            [704, 248],
            [660, 332],
            [552, 292],
          ],
          0.016,
          0x0e0e13,
        ],
        [
          [
            [580, 203],
            [598, 210],
            [562, 296],
            [544, 289],
          ],
          0.019,
          STEEL,
        ],
      ])
        this.plateOn(s, l, out, c);
      this.plateOn(
        s,
        [
          [618, 228],
          [668, 246],
          [638, 312],
          [590, 294],
        ],
        0.0185,
        this.brace,
        "brace",
      );
    }
    // Two arrows of light on the back of the brace.
    for (const y of [0.235, 0.203]) {
      const line = [-1, 0, 1].map((k) => [
        -PI / 2 + k * 0.62,
        y + abs(k) * 0.02,
      ]);
      this.patch(
        [[...line, ...line.map(([a, h]) => [a, h - 0.0125]).reverse()]],
        0.0145,
        LIGHT,
        "light",
      );
    }
    this.small = true;
    // Laces, from side to side over the tongue.
    [
      [0.166, 0.176],
      [0.183, 0.176],
      [0.187, 0.2],
      [0.258, 0.272],
      [0.282, 0.27],
      [0.3, 0.3],
    ].forEach(([l, r]) => {
      const list = [];
      for (let i = 0; i <= 8; i++) {
        const k = i / 8;
        list.push(this.skin(mix(0.75, PI - 0.75, k), mix(l, r, k), 0.005));
      }
      this.cord(list, 0.0052, LACE);
    });
    // The loop to pull them on by.
    const top = this.skin(-PI / 2, 0.29, 0.006),
      loop = [
        [0, -0.012, 0],
        [0, 0.035, 0.002],
        [0, 0.062, -0.002],
        [0, 0.066, -0.014],
        [0, 0.05, -0.021],
        [0, 0, -0.014],
        [0, -0.03, -0.008],
      ].map((p) => p.map((v, i) => v + top[i]));
    for (const x of [-0.006, 0, 0.006])
      this.cord(
        loop.map(([a, b, c]) => [a + x, b, c]),
        0.0045,
        this.brace,
        "brace",
      );
    for (let i = 0; i < this.at.length; i += 3) {
      const up = this.at[i + 1] < ANKLE ? SIZE[1] : lift(2) - lift(1),
        by = [SIZE[0], up, SIZE[2]],
        n = by.map((v, k) => this.normal[i + k] / v),
        l = hypot(...n) || 1;
      for (let k = 0; k < 3; k++) this.normal[i + k] = n[k] / l;
      this.at[i] *= SIZE[0];
      this.at[i + 1] = lift(this.at[i + 1]);
      this.at[i + 2] *= SIZE[2];
    }
    return this;
  }
}
// Both skates on the body, in its resting pose, in metres. `points`: of the body, x y
// z one after the other. `front`: 1 if it looks to +z. `ankles`: of the left and of
// the right foot.
export function pair(id, points, front, ankles, own = OWN[id]) {
  return ankles.map((ankle) => {
    const side = sign(ankle.x),
      low = [],
      leg = [],
      p = new T.Vector3();
    for (let i = 0; i < points.length; i += 3) {
      p.fromArray(points, i);
      if (p.x * side <= 0) continue;
      if (p.y < ankle.y * 0.12) low.push(p.clone().sub(ankle));
      else if (p.y > CUT - 0.03 && p.y < CUT + 0.012) leg.push(p.clone());
    }
    const { turn, sole } = footing(low),
      back = turn.clone().invert(),
      // From the skate's space to the body's.
      out = new T.Matrix4()
        .compose(ankle, back, new T.Vector3(1, 1, 1))
        .multiply(new T.Matrix4().makeTranslation(sole))
        .multiply(new T.Matrix4().makeScale(front, 1, front)),
      into = out.clone().invert(),
      box = new T.Box3().setFromPoints(leg.map((q) => q.applyMatrix4(into))),
      mid = box.getCenter(new T.Vector3()),
      size = box.getSize(new T.Vector3()),
      hold = {
        x: mid.x / SIZE[0],
        z: mid.z / SIZE[2],
        wide: (size.x / 2 + 0.006) / SIZE[0],
        deep: (size.z / 2 + 0.008) / SIZE[2],
      },
      skate = new Skate(hold, side, own).build(),
      rough = new Skate(hold, side, own, true).build(),
      first = skate.at.length / 3,
      m = new T.Matrix3().getNormalMatrix(out),
      at = new Float32Array([...skate.at, ...rough.at]),
      normal = new Float32Array([...skate.normal, ...rough.normal]);
    for (let i = 0; i < at.length; i += 3) {
      p.fromArray(at, i).applyMatrix4(out).toArray(at, i);
      p.fromArray(normal, i).applyMatrix3(m).normalize().toArray(normal, i);
    }
    return {
      out,
      at,
      normal,
      color: [...skate.color, ...rough.color],
      index: skate.index,
      far: rough.index.map((i) => i + first),
    };
  });
}
// Draws the legs in where the old boots end.
function thin(points) {
  for (const side of [1, -1]) {
    const box = new T.Box3(),
      p = new T.Vector3(),
      mine = [];
    for (let i = 0; i < points.length; i += 3) {
      p.fromArray(points, i);
      if (p.x * side <= 0 || p.y > SOCK.from || p.y < 0.24) continue;
      mine.push(i);
      if (p.y > CUT && p.y < SOCK.to) box.expandByPoint(p);
    }
    box.getCenter(p);
    for (const i of mine) {
      const k =
        1 -
        (1 - SOCK.thin) *
          smooth((SOCK.from - points[i + 1]) / (SOCK.from - SOCK.to));
      points[i] = p.x + (points[i] - p.x) * k;
      points[i + 2] = p.z + (points[i + 2] - p.z) * k;
    }
  }
}
// Takes the boots off the body of a skater that `hang` has seen to, and puts these on.
// Where the skates of each skater are: from a skate's space, in its size on the foot,
// to the body's. What is mounted on them (gear.js) goes by it.
export const FEET = [];
// It changes the geometry itself, which copies of the skater share.
export function refit(id, mesh, front) {
  const g = mesh.geometry,
    { position } = g.attributes,
    n = position.count,
    points = new Float32Array(n * 3),
    p = new T.Vector3(),
    names = mesh.skeleton.bones.map((b) => b.name);
  for (let i = 0; i < n; i++)
    p.fromBufferAttribute(position, i)
      .applyMatrix4(mesh.bindMatrix)
      .toArray(points, i * 3);
  thin(points);
  const sides = ["Left", "Right"],
    ankles = sides.map((s) =>
      mesh.skeleton.rest[names.indexOf(s + "Foot")].at.clone(),
    ),
    kicks = pair(id, points, front, ankles),
    more = kicks.reduce((t, k) => t + k.at.length / 3, 0),
    all = n + more,
    grown = {};
  for (const k in g.attributes) {
    const a = g.attributes[k],
      array = new a.array.constructor(all * a.itemSize);
    if (a.isInterleavedBufferAttribute)
      for (let i = 0; i < n; i++)
        for (let c = 0; c < a.itemSize; c++)
          array[i * a.itemSize + c] =
            a.data.array[i * a.data.stride + a.offset + c];
    else array.set(a.array);
    grown[k] = new T.BufferAttribute(array, a.itemSize, a.normalized);
  }
  const color = new Uint8Array(all * 4),
    index = [],
    less = [],
    into = mesh.bindMatrix.clone().invert(),
    turn = new T.Matrix3().getNormalMatrix(into);
  for (let i = 0; i < n; i++) {
    if (points[i * 3 + 1] > SOCK.from || points[i * 3 + 1] < 0.24) continue;
    p.fromArray(points, i * 3)
      .applyMatrix4(into)
      .clampScalar(-1, 1);
    grown.position.setXYZ(i, p.x, p.y, p.z);
  }
  FEET[id] = kicks.map((k) => k.out);
  let from = n;
  kicks.forEach((k, s) => {
    const foot = names.indexOf(sides[s] + "Foot"),
      shin = names.indexOf(sides[s] + "Leg"),
      many = k.at.length / 3;
    for (let i = 0; i < many; i++) {
      const o = from + i;
      p.fromArray(k.at, i * 3);
      // The collar gives with the leg, the rest is one with the foot.
      const w = Math.round(255 * smooth((p.y - 0.2) / 0.12));
      p.applyMatrix4(into);
      // Packed places go from -1 to 1 and would come out at the other end.
      p.clampScalar(-1, 1);
      grown.position.setXYZ(o, p.x, p.y, p.z);
      p.fromArray(k.normal, i * 3)
        .applyMatrix3(turn)
        .normalize();
      grown.normal.setXYZ(o, p.x, p.y, p.z);
      grown.skinIndex.array.set([foot, shin, 0, 0], o * 4);
      grown.skinWeight.array.set([255 - w, w, 0, 0], o * 4);
      for (let c = 0; c < 4; c++)
        // As its root, or dark paint would have too few steps in a byte.
        color[o * 4 + c] = Math.round(
          (c < 3 ? Math.sqrt(k.color[i * 4 + c]) : k.color[i * 4 + c]) * 255,
        );
    }
    for (const i of k.index) index.push(from + i);
    for (const i of k.far) less.push(from + i);
    from += many;
  });
  for (const k in grown) g.setAttribute(k, grown[k]);
  g.setAttribute("kick", new T.BufferAttribute(color, 4, true));
  // What is left of a list of the body's own triangles, with the skates.
  const bare = (list, far = false) => {
    const out = [];
    for (let i = 0; i < list.length; i += 3)
      if (
        points[list[i] * 3 + 1] > CUT ||
        points[list[i + 1] * 3 + 1] > CUT ||
        points[list[i + 2] * 3 + 1] > CUT
      )
        out.push(list[i], list[i + 1], list[i + 2]);
    const full = out.concat(far ? less : index);
    return new T.BufferAttribute(
      all > 65535 ? new Uint32Array(full) : new Uint16Array(full),
      1,
    );
  };
  g.userData.body = n; // points of the model itself, which the rest is measured by
  g.userData.shod = bare;
  g.setIndex(bare(g.index.array));
}
