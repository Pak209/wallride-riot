// What stands about in the streets of Kagari: machines, trees, lamps, vans and
// smaller things, each a sculpted shape in its own right. A skater is 2.25 m tall,
// so all of it is about a third larger than it would be in a real street.
//
// A shape is made once, with its colours and its shade baked into the corners, and
// every copy goes into one batch: however many things stand about, they take one
// draw call, and what is off the screen is left out. Looks only; what is solid is
// in the maps.
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { INK, CREAM, GOLD, rnd } from "./paint.js";
import { sheer } from "./veil.js";
const { sin, cos, PI, max, min, floor, hypot } = Math,
  V = (x, y, z) => new T.Vector3(x, y, z),
  STEEL = 0x8f98ac,
  IRON = 0x2c3342,
  WOOD = 0x8a5a38,
  BARK = 0x4a3028,
  STONE = 0x8d92a0,
  RUBBER = 0x16181f,
  GLASS = 0x1b2c44;

// ------------------------------------------------------------------ shapes
const box = (w, h, d, r = 0.05) =>
    r && min(w, h, d) > 0.09
      ? new RoundedBoxGeometry(w, h, d, 1, min(r, min(w, h, d) * 0.45))
      : new T.BoxGeometry(w, h, d),
  rod = (r, h, n = 10, top = r) => new T.CylinderGeometry(top, r, h, n),
  ball = (r, n = 10) => new T.SphereGeometry(r, n, max(5, (n * 0.7) | 0)),
  ring = (r, t, n = 18) => new T.TorusGeometry(r, t, 6, n),
  turned = (profile, n = 16) =>
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      n,
    ),
  pipe = (points, r, n = 14, sides = 6) =>
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((p) => V(...p))),
      n,
      r,
      sides,
    ),
  // A side view with thickness, middle at z = 0.
  slab = (points, depth, bevel = 0.05) => {
    const s = new T.Shape();
    points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    const g = new T.ExtrudeGeometry(s, {
      depth: depth - bevel * 2,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: 2,
    });
    return g.translate(0, 0, bevel - depth / 2);
  },
  // A skin over rings of as many corners each.
  loft = (rings) => {
    const n = rings[0].length,
      g = new T.BufferGeometry(),
      index = [];
    for (let i = 0; i < rings.length - 1; i++)
      for (let k = 0; k < n; k++) {
        const a = i * n + k,
          b = i * n + ((k + 1) % n);
        index.push(a, b, a + n, b, b + n, a + n);
      }
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute(rings.flat(2), 3),
    ).setIndex(index);
    g.computeVertexNormals();
    return g;
  };
// A limb that gets thinner on its way through `points`: [x, y, z, radius].
const limb = (points, sides = 7) =>
  loft(
    points.map(([x, y, z, r], i) => {
      const a = points[max(0, i - 1)],
        b = points[min(points.length - 1, i + 1)],
        way = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(),
        q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), way);
      return Array.from({ length: sides }, (_, k) => {
        const t = (-k / sides) * PI * 2;
        return V(cos(t) * r, 0, sin(t) * r)
          .applyQuaternion(q)
          .add(V(x, y, z))
          .toArray();
      });
    }),
  );

// Gathers coloured shapes into one. `lit`: how much of its colour shines by itself.
class Mold {
  constructor() {
    Object.assign(this, { p: [], n: [], c: [], l: [], i: [], fine: [] });
  }
  add(g, color, at = [0, 0, 0], turn = null, lit = 0, size = 1) {
    const m = new T.Matrix4().compose(
        V(...at),
        new T.Quaternion().setFromEuler(new T.Euler(...(turn || [0, 0, 0]))),
        typeof size === "number" ? V(size, size, size) : V(...size),
      ),
      flat = new T.Matrix3().getNormalMatrix(m),
      from = this.p.length / 3,
      first = this.i.length,
      room = BOX.makeEmpty(),
      P = g.attributes.position,
      N = g.attributes.normal,
      paint = new T.Color(color),
      v = V(0, 0, 0);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m);
      this.p.push(v.x, v.y, v.z);
      room.expandByPoint(v);
      const y = v.y;
      v.fromBufferAttribute(N, i).applyMatrix3(flat).normalize();
      this.n.push(v.x, v.y, v.z);
      // Dark towards the ground and underneath, bright on top.
      const k = lit
        ? 1
        : (0.6 + 0.4 * min(1, max(0, y) / 0.7)) *
          (v.y < -0.4 ? 0.62 : 1 + max(0, v.y) * 0.14);
      this.c.push(paint.r * k, paint.g * k, paint.b * k);
      this.l.push(lit);
    }
    if (g.index) for (const k of g.index.array) this.i.push(from + k);
    else for (let k = 0; k < P.count; k++) this.i.push(from + k);
    room.getSize(v);
    if (max(v.x, v.y, v.z) < FINE) this.fine.push([first, this.i.length]);
    return this;
  }
  // Leaves round a middle: a dark core with hundreds of small blades on it.
  leaves(x, y, z, r, tones, n = 120, squash = 0.78, blade = 0.3) {
    const dark = new T.Color(tones[0]).multiplyScalar(0.55).getHex();
    this.add(
      new T.IcosahedronGeometry(1, 1),
      dark,
      [x, y, z],
      [rnd() * 3, rnd() * 3, 0],
      0,
      [r * 0.86, r * 0.86 * squash, r * 0.86],
    );
    const out = V(0, 0, 0),
      u = V(0, 0, 0),
      w = V(0, 0, 0),
      c = new T.Color();
    for (let i = 0; i < n; i++) {
      // Evenly over a ball, by the golden angle.
      const h = 1 - (2 * (i + 0.5)) / n,
        a = i * 2.39996 + rnd() * 0.5,
        s = Math.sqrt(1 - h * h);
      out.set(cos(a) * s, h, sin(a) * s);
      u.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5)
        .cross(out)
        .normalize();
      w.crossVectors(out, u);
      const k = r * (0.84 + rnd() * 0.24),
        b = blade * (0.7 + rnd() * 0.7),
        m = [x + out.x * k, y + out.y * k * squash, z + out.z * k],
        from = this.p.length / 3,
        lift = out.clone().multiplyScalar(b * 0.45);
      c.set(tones[floor(rnd() * tones.length)]).multiplyScalar(
        0.62 + 0.5 * (h * 0.5 + 0.5) + rnd() * 0.12,
      );
      // A blade: four corners, bent up at its tip.
      for (const [e, f, g] of [
        [0, -0.6, 0],
        [0.42, 0.05, 0.4],
        [0, 0.8, 1],
        [-0.42, 0.05, 0.4],
      ]) {
        this.p.push(
          m[0] + (u.x * e + w.x * f) * b + lift.x * g,
          m[1] + (u.y * e + w.y * f) * b + lift.y * g,
          m[2] + (u.z * e + w.z * f) * b + lift.z * g,
        );
        this.n.push(out.x, out.y, out.z);
        this.c.push(c.r, c.g, c.b);
        this.l.push(0.1);
      }
      this.i.push(from, from + 1, from + 2, from, from + 2, from + 3);
    }
    return this;
  }
  geometry() {
    const g = new T.BufferGeometry(),
      put = (name, list, n) =>
        g.setAttribute(name, new T.Float32BufferAttribute(list, n));
    put("position", this.p, 3);
    put("normal", this.n, 3);
    put("color", this.c, 3);
    put("lit", this.l, 1);
    g.setIndex(this.i);
    return g;
  }
  // The same without its small pieces, or null if that saves too little.
  simple() {
    const few = new Mold(),
      to = new Map();
    let k = 0;
    for (const [a, b] of [...this.fine, [this.i.length]]) {
      for (; k < a; k++) {
        const i = this.i[k];
        if (!to.has(i)) {
          to.set(i, few.l.length);
          for (const q of ["p", "n", "c"])
            few[q].push(...this[q].slice(i * 3, i * 3 + 3));
          few.l.push(this.l[i]);
        }
        few.i.push(to.get(i));
      }
      k = b;
    }
    return few.i.length && few.i.length < this.i.length * 0.7
      ? few.geometry()
      : null;
  }
}
const wheel = (m, x, y, r, wide, hub = STEEL, z = 0) => {
  m.add(rod(r, wide, 18), RUBBER, [x, y, z], [PI / 2, 0, 0]);
  m.add(rod(r * 0.62, wide + 0.03, 14), hub, [x, y, z], [PI / 2, 0, 0]);
  m.add(rod(r * 0.2, wide + 0.07, 8), IRON, [x, y, z], [PI / 2, 0, 0]);
};
const round = (n, f) => {
  for (let k = 0; k < n; k++) f((k / n) * PI * 2, k);
};

// ------------------------------------------------------------------ things
// Each stands on y = 0 and looks towards +z.
const THINGS = {
  // A machine that sells cans all night: 1.5 m wide and 2.65 m high.
  vend(m, color, shine = 0xf4fbff) {
    m.add(box(1.5, 2.5, 0.92, 0.09), color, [0, 1.35, 0]);
    m.add(box(1.36, 0.14, 0.8, 0), IRON, [0, 0.07, 0]);
    m.add(box(1.5, 0.12, 1.02, 0.04), 0xf2f4f8, [0, 2.6, 0.02]);
    // The sign on top, and the case with three shelves of cans.
    m.add(box(1.34, 0.26, 0.06, 0.02), CREAM, [0, 2.38, 0.47], null, 0.9);
    m.add(box(0.5, 0.1, 0.08, 0), color, [-0.32, 2.38, 0.48], null, 0.5);
    m.add(box(0.3, 0.1, 0.08, 0), INK, [0.3, 2.38, 0.48]);
    m.add(box(1.36, 1.14, 0.06, 0.02), IRON, [0, 1.62, 0.46]);
    m.add(box(1.26, 1.04, 0.04, 0), shine, [0, 1.62, 0.48], null, 0.75);
    const can = [0xe23a2a, 0x2f8f5a, 0xf2b52a, 0x3a6ad8, 0x9a5ac8, 0x1fb0b8];
    for (let r = 0; r < 3; r++) {
      const y = 1.17 + r * 0.35;
      m.add(box(1.26, 0.035, 0.12, 0), STEEL, [0, y, 0.54]);
      for (let c = 0; c < 7; c++) {
        const x = -0.51 + c * 0.17,
          k = can[(r * 2 + c) % 6];
        m.add(rod(0.057, 0.2, 8), k, [x, y + 0.13, 0.55], null, 0.3);
        m.add(rod(0.05, 0.03, 8, 0.036), 0xe8ecf4, [x, y + 0.245, 0.55]);
        m.add(
          box(0.09, 0.035, 0.03, 0),
          c % 3 ? 0x7dffb0 : 0xff5a4a,
          [x, y - 0.045, 0.6],
          null,
          0.9,
        );
      }
    }
    // Where the money goes in, and where the cans come out.
    m.add(box(0.34, 0.42, 0.05, 0.02), 0xd8dde8, [0.44, 0.78, 0.47]);
    m.add(box(0.22, 0.09, 0.03, 0), 0x7dffb0, [0.44, 0.9, 0.5], null, 0.9);
    m.add(box(0.05, 0.14, 0.04, 0), IRON, [0.44, 0.73, 0.5]);
    m.add(box(0.78, 0.32, 0.08, 0.03), IRON, [-0.24, 0.46, 0.46]);
    m.add(box(0.68, 0.22, 0.04, 0), 0x0c0e16, [-0.24, 0.45, 0.5]);
    m.add(box(1.52, 0.07, 0.94, 0), 0xffffff, [0, 0.98, 0]);
  },
  // Balls with a toy in them, eight to a wall.
  capsules(m, color) {
    for (const y of [0.62, 1.62])
      for (const x of [-0.72, -0.24, 0.24, 0.72]) {
        m.add(box(0.45, 0.42, 0.55, 0.05), color, [x, y - 0.26, 0]);
        m.add(
          box(0.41, 0.46, 0.48, 0.05),
          0xe8f6ff,
          [x, y + 0.2, 0],
          null,
          0.25,
        );
        for (let k = 0; k < 7; k++)
          m.add(
            ball(0.085, 7),
            [0xff5a94, 0x3ab8e0, 0xffc23a, 0x7ddc8a][k % 4],
            [x - 0.12 + (k % 3) * 0.12, y + 0.06 + floor(k / 3) * 0.14, 0.2],
            null,
            0.2,
          );
        m.add(rod(0.085, 0.07, 10), CREAM, [x, y - 0.22, 0.3], [PI / 2, 0, 0]);
        m.add(box(0.13, 0.035, 0.04, 0), IRON, [x, y - 0.22, 0.35]);
        m.add(box(0.2, 0.1, 0.03, 0), IRON, [x, y - 0.38, 0.28]);
      }
    m.add(box(2.04, 0.14, 0.62, 0.03), IRON, [0, 0.07, 0]);
    m.add(box(2.04, 0.42, 0.5, 0.05), color, [0, 2.3, 0]);
    m.add(box(1.86, 0.26, 0.04, 0), 0xfff3b0, [0, 2.3, 0.26], null, 0.95);
  },
  // Lamps: `park` has a roof over a glass, `yard` an arm, `canal` two globes.
  lamp(m, light, post, h, kind) {
    m.add(
      turned(
        [
          [0, 0],
          [0.3, 0],
          [0.32, 0.12],
          [0.2, 0.2],
          [0.17, 0.75],
          [0.12, 0.85],
          [0.1, 1],
        ],
        12,
      ),
      post,
    );
    m.add(rod(0.1, h - 1, 10, 0.07), post, [0, (h + 1) / 2, 0]);
    m.add(rod(0.13, 0.08, 10), GOLD, [0, 1.05, 0]);
    if (kind === "yard") {
      m.add(
        pipe(
          [
            [0, h - 0.5, 0],
            [0, h + 0.1, 0.25],
            [0, h + 0.25, 1],
            [0, h + 0.2, 1.5],
          ],
          0.065,
        ),
        post,
      );
      m.add(box(0.5, 0.16, 1, 0.06), post, [0, h + 0.2, 1.8]);
      m.add(box(0.4, 0.06, 0.84, 0), light, [0, h + 0.1, 1.8], null, 1);
    } else if (kind === "canal") {
      m.add(rod(0.05, 1.5, 8), post, [0, h - 0.1, 0], [0, 0, PI / 2]);
      for (const s of [-1, 1]) {
        m.add(
          pipe(
            [
              [0, h - 0.7, 0],
              [s * 0.35, h - 0.62, 0],
              [s * 0.62, h - 0.2, 0],
            ],
            0.035,
            8,
            5,
          ),
          post,
        );
        m.add(ball(0.27, 14), light, [s * 0.7, h + 0.24, 0], null, 1);
        m.add(rod(0.15, 0.08, 10), post, [s * 0.7, h - 0.04, 0]);
        m.add(new T.ConeGeometry(0.16, 0.16, 10), post, [s * 0.7, h + 0.56, 0]);
      }
      m.add(ball(0.09, 8), GOLD, [0, h + 0.05, 0]);
    } else {
      m.add(rod(0.17, 0.1, 8, 0.26), post, [0, h + 0.05, 0]);
      m.add(rod(0.23, 0.62, 8, 0.31), light, [0, h + 0.41, 0], null, 1);
      round(4, (t) =>
        m.add(box(0.045, 0.66, 0.045, 0), post, [
          cos(t) * 0.28,
          h + 0.41,
          sin(t) * 0.28,
        ]),
      );
      m.add(rod(0.46, 0.26, 8, 0.12), post, [0, h + 0.86, 0]);
      m.add(ball(0.09, 8), GOLD, [0, h + 1.04, 0]);
    }
  },
  // A pole for the wires: these hang at 8.5 m.
  pole(m) {
    m.add(rod(0.24, 9.4, 12, 0.17), 0x8a90a2, [0, 4.7, 0]);
    m.add(rod(0.27, 1.5, 12, 0.26), 0x2a2d38, [0, 0.75, 0]);
    for (let k = 0; k < 4; k++)
      m.add(rod(0.275, 0.17, 12), 0xffc23a, [0, 0.3 + k * 0.34, 0]);
    for (let k = 0; k < 12; k++)
      m.add(
        rod(0.025, 0.36, 5),
        IRON,
        [k % 2 ? 0.24 : -0.24, 2.4 + k * 0.42, 0],
        [0, 0, PI / 2],
      );
    m.add(box(2.1, 0.15, 0.15, 0.02), 0x5a6074, [0, 8.4, 0]);
    m.add(box(0.15, 0.15, 1.9, 0.02), 0x5a6074, [0, 7.8, 0]);
    for (const x of [-0.9, -0.45, 0.45, 0.9]) {
      m.add(rod(0.05, 0.12, 8), 0xe8ecf4, [x, 8.54, 0]);
      m.add(rod(0.085, 0.05, 8), 0xe8ecf4, [x, 8.6, 0]);
    }
    for (const x of [-0.45, 0.45]) {
      m.add(rod(0.34, 0.95, 14), 0x9aa2b4, [x, 7, 0.42]);
      m.add(rod(0.36, 0.08, 14), 0x6a7286, [x, 7.5, 0.42]);
      m.add(rod(0.36, 0.08, 14), 0x6a7286, [x, 6.52, 0.42]);
      for (const o of [-0.12, 0.12])
        m.add(rod(0.05, 0.2, 7), CREAM, [x + o, 7.62, 0.42]);
    }
    m.add(box(1.3, 0.1, 0.5, 0), 0x5a6074, [0, 6.44, 0.3]);
    m.add(box(0.5, 0.75, 0.3, 0.04), 0xa8aebc, [0, 3.4, -0.3]);
    m.add(rod(0.035, 3.2, 6), IRON, [0.12, 5.3, -0.22]);
    m.add(
      pipe(
        [
          [0, 5.5, 0],
          [0, 5.95, 0.3],
          [0, 6, 0.9],
          [0, 5.92, 1.3],
        ],
        0.05,
        10,
        5,
      ),
      0x6a7286,
    );
    m.add(box(0.36, 0.14, 0.66, 0.05), 0x6a7286, [0, 5.9, 1.55]);
    m.add(box(0.28, 0.05, 0.54, 0), 0xfff0c8, [0, 5.82, 1.55], null, 1);
    // Bills stuck on it, and the number of the street.
    m.add(box(0.3, 0.8, 0.02, 0), 0x2f6fd8, [0, 2.5, 0.235]);
    m.add(box(0.2, 0.5, 0.03, 0), 0xffffff, [0, 2.5, 0.235]);
  },
  // The arm reaches 4.4 m along +x; the lamps look along +z.
  traffic(m) {
    m.add(rod(0.32, 0.25, 12, 0.24), IRON, [0, 0.12, 0]);
    m.add(rod(0.17, 7.2, 12, 0.12), STEEL, [0, 3.6, 0]);
    m.add(
      pipe(
        [
          [0, 6.3, 0],
          [0.5, 6.95, 0],
          [2, 7.15, 0],
          [4.3, 7.15, 0],
        ],
        0.085,
        16,
        8,
      ),
      STEEL,
    );
    m.add(box(2.3, 0.86, 0.34, 0.16), 0xdfe4ec, [3.5, 6.85, 0]);
    m.add(box(2.16, 0.72, 0.06, 0.02), IRON, [3.5, 6.85, 0.16]);
    [
      [0x35e08a, 1],
      [0x5a451a, 0.1],
      [0x5a1c20, 0.1],
    ].forEach(([c, lit], k) => {
      const x = 2.8 + k * 0.7;
      m.add(rod(0.27, 0.06, 18), c, [x, 6.85, 0.2], [PI / 2, 0, 0], lit);
      m.add(
        new T.CylinderGeometry(0.31, 0.31, 0.32, 16, 1, false, PI / 2, PI),
        0xdfe4ec,
        [x, 6.86, 0.32],
        [PI / 2, 0, 0],
      );
    });
    // For those on foot.
    m.add(box(0.6, 1.2, 0.34, 0.08), 0xdfe4ec, [0, 3.6, 0.3]);
    m.add(box(0.48, 0.48, 0.05, 0), 0x4a1a1e, [0, 3.88, 0.47]);
    m.add(box(0.48, 0.48, 0.05, 0), 0x0c3a28, [0, 3.32, 0.47]);
    m.add(ball(0.06, 7), 0x35e08a, [0, 3.48, 0.5], null, 1);
    m.add(box(0.12, 0.26, 0.03, 0), 0x35e08a, [0, 3.29, 0.5], null, 1);
    m.add(box(0.36, 0.5, 0.2, 0.05), 0xffc23a, [0, 1.5, 0.22]);
    m.add(rod(0.08, 0.06, 10), 0xd8302c, [0, 1.46, 0.34], [PI / 2, 0, 0], 0.4);
  },
  bike(m, color) {
    for (const x of [-0.74, 0.74]) {
      m.add(ring(0.46, 0.045, 22), RUBBER, [x, 0.5, 0]);
      m.add(ring(0.41, 0.02, 22), 0xc8d0dc, [x, 0.5, 0]);
      round(8, (t) =>
        m.add(rod(0.008, 0.82, 3), 0xc8d0dc, [x, 0.5, 0], [0, 0, t / 2]),
      );
      m.add(rod(0.05, 0.16, 8), STEEL, [x, 0.5, 0], [PI / 2, 0, 0]);
      m.add(
        new T.TorusGeometry(0.53, 0.035, 5, 12, 2.2),
        color,
        [x, 0.5, 0],
        [0, 0, x < 0 ? 1.2 : 0.7],
      );
    }
    const bar = (a, b, r = 0.035, c = color) =>
      m.add(
        pipe([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], b], r, 3, 6),
        c,
      );
    bar([-0.74, 0.5, 0], [-0.12, 0.48, 0], 0.025);
    bar([-0.74, 0.5, 0], [-0.3, 1.1, 0], 0.025);
    bar([-0.12, 0.48, 0], [-0.34, 1.28, 0]);
    bar([-0.12, 0.48, 0], [0.55, 1.16, 0], 0.045);
    bar([0.74, 0.5, 0], [0.5, 1.42, 0]);
    m.add(rod(0.13, 0.03, 12), STEEL, [-0.12, 0.48, 0.06], [PI / 2, 0, 0]);
    m.add(box(0.42, 0.1, 0.24, 0.05), 0x2a2228, [-0.38, 1.34, 0]);
    m.add(
      pipe(
        [
          [0.32, 1.5, 0.36],
          [0.5, 1.5, 0.2],
          [0.52, 1.46, 0],
          [0.5, 1.5, -0.2],
          [0.32, 1.5, -0.36],
        ],
        0.025,
        12,
        5,
      ),
      STEEL,
    );
    m.add(box(0.42, 0.05, 0.46, 0), 0x7c8696, [0.84, 1.1, 0]);
    for (const [w, d, x, z] of [
      [0.42, 0.03, 0.84, 0.22],
      [0.42, 0.03, 0.84, -0.22],
      [0.03, 0.46, 1.04, 0],
      [0.03, 0.46, 0.64, 0],
    ])
      for (const y of [1.2, 1.32, 1.42])
        m.add(box(w, 0.035, d, 0), 0xa8b2c2, [x, y, z]);
    m.add(box(0.5, 0.03, 0.26, 0), IRON, [-0.86, 1.08, 0]);
    m.add(ball(0.07, 8), 0xfff0c0, [0.98, 0.98, 0], null, 0.8);
    m.add(box(0.05, 0.08, 0.1, 0), 0xff3a3a, [-1.14, 1.02, 0], null, 0.8);
  },
  scooter(m, color) {
    wheel(m, -0.78, 0.34, 0.34, 0.2);
    wheel(m, 0.86, 0.34, 0.34, 0.18);
    m.add(
      slab(
        [
          [-1.22, 0.72],
          [-1.1, 0.98],
          [-0.2, 0.98],
          [-0.05, 0.5],
          [0.42, 0.4],
          [0.42, 0.26],
          [-0.4, 0.26],
          [-0.56, 0.62],
        ],
        0.52,
        0.1,
      ),
      color,
    );
    m.add(
      slab(
        [
          [0.36, 0.3],
          [0.62, 1.42],
          [0.78, 1.42],
          [0.92, 0.84],
          [0.6, 0.62],
          [0.5, 0.3],
        ],
        0.56,
        0.1,
      ),
      color,
    );
    m.add(
      new T.TorusGeometry(0.42, 0.07, 6, 12, 2.2),
      color,
      [0.86, 0.36, 0],
      [0, 0, 0.5],
    );
    m.add(box(1.02, 0.18, 0.44, 0.08), 0x241c22, [-0.66, 1.08, 0]);
    m.add(box(0.5, 0.42, 0.52, 0.1), 0xf2f4f8, [-1.18, 1.34, 0]);
    m.add(box(0.52, 0.05, 0.54, 0), color, [-1.18, 1.36, 0]);
    m.add(rod(0.03, 0.86, 7), IRON, [0.62, 1.52, 0], [PI / 2, 0, 0]);
    m.add(box(0.26, 0.2, 0.36, 0.07), color, [0.68, 1.5, 0]);
    m.add(rod(0.1, 0.06, 12), 0xfff3c8, [0.83, 1.5, 0], [0, 0, PI / 2], 1);
    m.add(box(0.05, 0.1, 0.24, 0), 0xff3a3a, [-1.2, 0.84, 0], null, 0.9);
    for (const s of [-1, 1]) {
      m.add(rod(0.012, 0.3, 4), IRON, [0.6, 1.66, s * 0.32]);
      m.add(ball(0.09, 8), IRON, [0.6, 1.84, s * 0.34], null, 0, [0.4, 1, 1]);
    }
  },
  // A small van, 5.6 m by 2.4 m and 2.8 m high, its nose towards +x.
  van(m, color) {
    const side = [
      [-2.74, 0.5],
      [-2.8, 0.9],
      [-2.72, 2.5],
      [-2.5, 2.74],
      [1.7, 2.74],
      [2.05, 2.6],
      [2.56, 1.62],
      [2.78, 1.4],
      [2.8, 0.5],
    ];
    m.add(slab(side, 2.34, 0.14), color);
    m.add(box(5.4, 0.36, 2.1, 0.05), IRON, [0, 0.5, 0]);
    // Glass all round.
    m.add(
      slab(
        [
          [-2.74, 1.62],
          [-2.7, 2.42],
          [1.72, 2.42],
          [2.34, 1.62],
        ],
        2.37,
        0,
      ),
      GLASS,
    );
    for (const s of [-1, 1]) {
      for (const x of [-1.5, 0.05])
        m.add(box(0.13, 0.86, 0.03, 0), color, [x, 2.02, s * 1.185]);
      m.add(box(0.1, 1.0, 0.03, 0), color, [1.42, 2.02, s * 1.185], [0, 0, 0]);
      // Light in the panes.
      for (const x of [-2.1, -0.7, 0.75])
        m.add(
          box(0.16, 0.92, 0.015, 0),
          0x5a7ca4,
          [x, 2.02, s * 1.187],
          [0, 0, -0.5],
        );
      m.add(box(5.2, 0.1, 0.05, 0), CREAM, [-0.05, 1.32, s * 1.17]);
      for (const x of [-1.5, 0.05, 1.42])
        m.add(box(0.025, 1.0, 0.02, 0), IRON, [x, 1.06, s * 1.175]);
      for (const x of [-1.25, 0.3])
        m.add(box(0.26, 0.06, 0.05, 0), STEEL, [x, 1.48, s * 1.19]);
      for (const x of [-1.75, 1.75]) {
        m.add(
          rod(0.6, 0.06, 20),
          0x12141c,
          [x, 0.56, s * 1.155],
          [PI / 2, 0, 0],
        );
        wheel(m, x, 0.46, 0.46, 0.3, 0xd0d6e0, s * 1.05);
        round(5, (t) =>
          m.add(
            rod(0.045, 0.02, 6),
            IRON,
            [x + cos(t) * 0.17, 0.46 + sin(t) * 0.17, s * 1.22],
            [PI / 2, 0, 0],
          ),
        );
      }
      m.add(
        box(0.06, 0.3, 0.46, 0.02),
        0xfff3cc,
        [2.79, 1.12, s * 0.82],
        null,
        0.95,
      );
      m.add(
        box(0.05, 0.14, 0.2, 0),
        0xffa030,
        [2.8, 0.84, s * 0.98],
        null,
        0.7,
      );
      m.add(
        box(0.05, 0.62, 0.2, 0),
        0xff3030,
        [-2.8, 1.26, s * 1.0],
        null,
        0.85,
      );
      m.add(box(0.1, 0.34, 0.22, 0.04), IRON, [2.0, 1.86, s * 1.32]);
      m.add(rod(0.035, 3.6, 6), STEEL, [-0.5, 2.8, s * 0.95], [0, 0, PI / 2]);
    }
    const lean = Math.atan2(0.62, 0.8);
    m.add(
      box(0.05, 1.02, 1.96, 0),
      GLASS,
      [2.29, 2.06, 0],
      [0, 0, lean * 0.74],
    );
    m.add(
      box(0.03, 0.9, 0.2, 0),
      0x5a7ca4,
      [2.33, 2.06, 0.4],
      [0.35, 0, lean * 0.74],
    );
    m.add(box(0.05, 0.8, 1.9, 0), GLASS, [-2.75, 2.02, 0]);
    m.add(box(0.05, 0.2, 1.06, 0), IRON, [2.8, 1.12, 0]);
    for (const x of [-2.82, 2.82]) {
      m.add(box(0.2, 0.26, 2.3, 0.07), 0xc4cad6, [x, 0.62, 0]);
      m.add(box(0.03, 0.2, 0.56, 0), 0xffe07a, [x * 1.035, 0.66, 0]);
    }
    for (let x = -2.1; x < 1.2; x += 0.55)
      m.add(box(0.06, 0.04, 1.9, 0), STEEL, [x, 2.78, 0]);
  },
  // A parked car 4.4 m long, its nose towards +x. 0 saloon, 1 hatchback, 2 a low
  // coupe with a wing, 3 a small tall box, 4 a taxi. Half sizes in metres.
  car(m, form, color) {
    const [L, wide, bonnet, belt, roof, a0, a1, b1, b0] = [
      [2.2, 0.94, 0.86, 0.95, 1.42, 0.92, 0.28, -1.02, -1.5],
      [2.02, 0.92, 0.9, 0.98, 1.45, 0.96, 0.36, -1.5, -1.86],
      [2.18, 0.96, 0.74, 0.86, 1.2, 0.72, -0.08, -0.98, -1.72],
      [1.78, 0.84, 1.02, 1.08, 1.72, 1.3, 1.02, -1.56, -1.72],
      [2.25, 0.94, 0.88, 0.97, 1.46, 0.98, 0.4, -1.06, -1.5],
    ][form];
    // The body from the side, its corners rounded off.
    m.add(
      slab(
        [
          [-L, 0.34],
          [-L - 0.02, belt - 0.16],
          [-L + 0.1, belt],
          [b0, belt + 0.02],
          [a0, belt],
          [L - 0.34, bonnet],
          [L - 0.02, bonnet - 0.16],
          [L, 0.34],
        ],
        wide * 2,
        0.09,
      ),
      color,
    );
    m.add(box(L * 2 - 0.3, 0.2, wide * 2 - 0.16, 0), 0x12141c, [0, 0.27, 0]);
    // The glass house leans in on all sides; roof and posts are of the body.
    const rim = (y, x0, x1, z) => [
        [x0, y, z],
        [x1, y, z],
        [x1, y, -z],
        [x0, y, -z],
      ],
      low = wide - 0.1,
      high = wide - 0.27,
      glass = loft([
        rim(belt - 0.02, b0, a0, low),
        rim(roof - 0.05, b1, a1, high),
      ]).toNonIndexed();
    glass.computeVertexNormals();
    glass.setIndex(
      [...glass.attributes.position.array.keys()].filter(
        (i) => i < glass.attributes.position.count,
      ),
    );
    m.add(glass, GLASS);
    m.add(box(a1 - b1 + 0.14, 0.08, high * 2 + 0.06, 0.03), color, [
      (a1 + b1) / 2,
      roof - 0.02,
      0,
    ]);
    const post = (x0, x1, t = 0.07) => {
      for (const s of [-1, 1])
        m.add(
          limb(
            [
              [x0, belt - 0.02, s * low, t],
              [x1, roof - 0.04, s * high, t * 0.8],
            ],
            4,
          ),
          color,
        );
    };
    post(a0, a1);
    post(b0, b1, 0.1);
    post((a0 + b0) / 2 - 0.1, (a1 + b1) / 2, 0.055);
    // Light in the windscreen and the side panes.
    for (const s of [-1, 1]) {
      const tilt = Math.atan2(low - high, roof - belt);
      for (const x of [0.3, -0.55])
        m.add(
          box(0.12, (roof - belt) * 0.8, 0.012, 0),
          0x6f94bc,
          [
            (a1 + b1) / 2 + x,
            (belt + roof) / 2 - 0.02,
            s * ((low + high) / 2 + 0.012),
          ],
          [-s * tilt, 0, -0.5],
        );
      // Sill, door lines, handles and mirrors.
      m.add(box(L * 1.1, 0.09, 0.05, 0), IRON, [0, 0.38, s * (wide - 0.01)]);
      m.add(box(L * 1.7, 0.035, 0.02, 0), 0x20242e, [
        0,
        belt - 0.2,
        s * (wide + 0.002),
      ]);
      for (const x of [a0 - 0.25, (a0 + b0) / 2 - 0.1])
        m.add(box(0.018, belt - 0.5, 0.012, 0), IRON, [
          x,
          belt / 2 + 0.22,
          s * (wide + 0.002),
        ]);
      m.add(box(0.16, 0.035, 0.03, 0), STEEL, [
        (a0 + b0) / 2 + 0.06,
        belt - 0.11,
        s * (wide + 0.005),
      ]);
      m.add(box(0.12, 0.11, 0.16, 0.03), color, [
        a0 - 0.16,
        belt + 0.07,
        s * (wide + 0.05),
      ]);
      // Wheels in dark arches.
      for (const x of [-L * 0.62, L * 0.62]) {
        m.add(
          rod(0.41, 0.03, 18),
          0x12141c,
          [x, 0.38, s * (wide - 0.004)],
          [PI / 2, 0, 0],
        );
        wheel(
          m,
          x,
          0.32,
          0.32,
          0.22,
          form === 2 ? 0xffd27a : 0xd0d6e0,
          s * (wide - 0.1),
        );
      }
      // Lamps at both ends.
      m.add(
        box(0.06, 0.15, form === 3 ? 0.24 : 0.4, 0.02),
        0xfff3cc,
        [L - 0.01, bonnet - 0.26, s * (wide - 0.34)],
        null,
        0.9,
      );
      m.add(
        box(0.05, 0.1, 0.1, 0),
        0xffa030,
        [L - 0.02, bonnet - 0.28, s * (wide - 0.07)],
        null,
        0.6,
      );
      m.add(
        box(0.05, 0.15, 0.42, 0),
        0xff2a2a,
        [-L - 0.01, belt - 0.26, s * (wide - 0.3)],
        null,
        0.85,
      );
    }
    m.add(box(0.04, 0.13, wide * 0.8, 0), IRON, [L + 0.005, bonnet - 0.27, 0]);
    for (const x of [-L - 0.03, L + 0.03]) {
      m.add(
        box(0.14, 0.17, wide * 2 - 0.04, 0.05),
        form === 3 ? CREAM : 0x3a404e,
        [x, 0.42, 0],
      );
      m.add(box(0.03, 0.12, 0.4, 0), 0xf4f2e4, [x * 1.032, 0.47, 0]);
    }
    if (form === 2) {
      for (const s of [-1, 1])
        m.add(box(0.06, 0.2, 0.05, 0), IRON, [
          -L + 0.22,
          belt + 0.08,
          s * 0.62,
        ]);
      m.add(box(0.3, 0.05, wide * 1.8, 0.02), color, [
        -L + 0.18,
        belt + 0.19,
        0,
      ]);
      for (const s of [-0.24, 0.24])
        m.add(
          box(1.1, 0.012, 0.2, 0),
          CREAM,
          [1.35, bonnet + 0.055, s],
          [0, 0, -0.1],
        );
    } else if (form === 4) {
      m.add(
        box(0.3, 0.17, 0.62, 0.05),
        0xfff0b0,
        [-0.2, roof + 0.1, 0],
        null,
        0.9,
      );
      for (const s of [-1, 1])
        m.add(box(2.9, 0.16, 0.012, 0), 0x1f8f6a, [
          -0.1,
          0.62,
          s * (wide + 0.004),
        ]);
    } else if (form === 1)
      m.add(box(0.16, 0.05, high * 2, 0.02), color, [b1 - 0.1, roof + 0.01, 0]);
    else if (form === 3)
      for (const s of [-0.5, 0.5])
        m.add(rod(0.025, 2, 5), STEEL, [-0.3, roof + 0.06, s], [0, 0, PI / 2]);
  },
  // The box of a cooler on a wall, its back at z = 0.
  cooler(m) {
    m.add(box(1.3, 0.95, 0.46, 0.06), 0xc8ccd6, [0, 0, 0.3]);
    m.add(rod(0.38, 0.03, 20), 0x23262f, [-0.2, 0, 0.53], [PI / 2, 0, 0]);
    round(5, (t) =>
      m.add(
        box(0.15, 0.3, 0.015, 0),
        0x5a6070,
        [-0.2 - sin(t) * 0.18, cos(t) * 0.18, 0.55],
        [0, 0.3, t],
      ),
    );
    for (const r of [0.38, 0.25, 0.12])
      m.add(ring(r, 0.016, 18), 0xdfe3ea, [-0.2, 0, 0.57]);
    for (let k = 0; k < 6; k++)
      m.add(box(0.26, 0.03, 0.02, 0), 0x7c8090, [0.44, 0.3 - k * 0.11, 0.535]);
    for (const x of [-0.45, 0.45])
      m.add(box(0.07, 0.07, 0.6, 0), IRON, [x, -0.52, 0.3]);
    m.add(
      pipe(
        [
          [0.6, -0.2, 0.16],
          [0.82, -0.3, 0.1],
          [0.82, -0.9, 0.09],
          [0.82, -1.7, 0.09],
        ],
        0.05,
        10,
        6,
      ),
      0xa8aebc,
    );
  },
  meters(m) {
    m.add(box(1.0, 1.05, 0.12, 0.03), 0x6a7286, [0, 0, 0.06]);
    for (const x of [-0.25, 0.25]) {
      m.add(box(0.4, 0.66, 0.26, 0.07), 0xc4cad4, [x, 0.08, 0.2]);
      m.add(
        rod(0.14, 0.04, 14),
        0xf4f8ff,
        [x, 0.18, 0.34],
        [PI / 2, 0, 0],
        0.25,
      );
      m.add(box(0.02, 0.1, 0.02, 0), 0xd8302c, [x, 0.21, 0.37], [0, 0, 0.6]);
      m.add(rod(0.04, 1.6, 6), 0x8f96a8, [x, -1, 0.14]);
    }
  },
  // Three crates of bottles, not quite square on each other.
  crates(m, a, b, c) {
    [a, b, c].forEach((color, k) => {
      const y = k * 0.52,
        t = (k - 1) * 0.09;
      m.add(box(1.12, 0.09, 0.78, 0.02), color, [0, y + 0.05, 0], [0, t, 0]);
      for (const s of [-1, 1]) {
        for (const h of [0.2, 0.44]) {
          m.add(
            box(1.12, 0.11, 0.06, 0.02),
            color,
            [sin(t) * s * 0.36, y + h, cos(t) * s * 0.36],
            [0, t, 0],
          );
          m.add(
            box(0.06, 0.11, 0.78, 0.02),
            color,
            [cos(t) * s * 0.53, y + h, -sin(t) * s * 0.53],
            [0, t, 0],
          );
        }
        for (const e of [-1, 1])
          m.add(
            box(0.1, 0.48, 0.1, 0.02),
            color,
            [s * 0.52, y + 0.26, e * 0.35],
            [0, t, 0],
          );
      }
      for (let i = 0; i < 8; i++) {
        const x = -0.38 + (i % 4) * 0.255,
          z = i > 3 ? 0.17 : -0.17;
        m.add(rod(0.09, 0.34, 7), 0x3a5a34, [x, y + 0.27, z], null, 0.05);
        if (k === 2) {
          m.add(rod(0.075, 0.18, 7, 0.035), 0x3a5a34, [x, y + 0.53, z]);
          m.add(rod(0.045, 0.05, 7), GOLD, [x, y + 0.64, z]);
        }
      }
    });
  },
  // A pot with a bush; `long`, a trough of flowers.
  pot(m, color, tones) {
    m.add(
      turned(
        [
          [0, 0],
          [0.34, 0],
          [0.4, 0.06],
          [0.5, 0.62],
          [0.56, 0.64],
          [0.56, 0.76],
          [0.48, 0.76],
          [0.46, 0.66],
          [0, 0.66],
        ],
        14,
      ),
      color,
    );
    m.add(
      limb(
        [
          [0, 0.6, 0, 0.07],
          [0.04, 1, 0.02, 0.05],
          [0, 1.4, 0, 0.03],
        ],
        5,
      ),
      BARK,
    );
    m.leaves(0, 1.32, 0, 0.62, tones, 150, 1.05, 0.2);
    m.leaves(0.22, 1.86, 0.06, 0.36, tones, 70, 1.05, 0.17);
  },
  trough(m, color, blooms) {
    m.add(
      slab(
        [
          [-1.1, 0.1],
          [-1.2, 0.72],
          [1.2, 0.72],
          [1.1, 0.1],
        ],
        0.8,
        0.06,
      ),
      color,
    );
    m.add(box(2.5, 0.12, 0.9, 0.04), color, [0, 0.72, 0]);
    for (const x of [-0.8, 0.8])
      m.add(box(0.2, 0.14, 0.7, 0), IRON, [x, 0.07, 0]);
    for (const x of [-0.8, -0.27, 0.27, 0.8]) {
      m.leaves(x, 0.86, 0, 0.36, [0x4f9a58, 0x3f8450, 0x6aae62], 46, 0.8, 0.17);
      for (let k = 0; k < 6; k++) {
        const t = k * 1.05 + x,
          c = blooms[(k + floor(x * 3 + 9)) % blooms.length],
          at = [x + cos(t) * 0.24, 1.14 + sin(k * 7) * 0.06, sin(t) * 0.24];
        m.add(ball(0.095, 6), c, at, null, 0.18, [1, 0.6, 1]);
        m.add(ball(0.04, 5), GOLD, [at[0], at[1] + 0.05, at[2]], null, 0.3);
      }
    }
  },
  // Today's dishes in chalk.
  menu(m) {
    for (const s of [-1, 1]) {
      const turn = [s * -0.16, 0, 0],
        z = s * 0.17;
      m.add(box(0.98, 1.6, 0.07, 0.02), WOOD, [0, 0.86, z], turn);
      m.add(box(0.8, 1.28, 0.03, 0), 0x1c2a26, [0, 0.94, z + s * 0.035], turn);
      [0.62, 0.4, 0.55, 0.34, 0.5].forEach((w, k) =>
        m.add(
          box(w, k ? 0.045 : 0.1, 0.012, 0),
          k ? 0xe8efe0 : 0xffc84a,
          [
            -0.08 * (k % 2),
            1.42 - k * 0.2,
            z + s * (0.055 - (1.42 - k * 0.2 - 0.94) * 0.16),
          ],
          turn,
          0.2,
        ),
      );
    }
  },
  // A sign with a light in it, on wheels.
  standing(m, color) {
    m.add(box(0.9, 0.14, 0.62, 0.03), IRON, [0, 0.13, 0]);
    m.add(box(0.94, 1.78, 0.46, 0.06), IRON, [0, 1.1, 0]);
    m.add(box(0.8, 1.6, 0.5, 0.03), color, [0, 1.12, 0], null, 0.85);
    for (const s of [-1, 1]) {
      m.add(
        rod(0.26, 0.03, 18),
        CREAM,
        [0, 1.52, s * 0.255],
        [PI / 2, 0, 0],
        0.9,
      );
      for (const [w, y] of [
        [0.5, 1.06],
        [0.56, 0.86],
        [0.4, 0.66],
      ])
        m.add(box(w, 0.09, 0.02, 0), CREAM, [0, y, s * 0.258], null, 0.9);
    }
  },
  // A red box for letters.
  post(m) {
    m.add(rod(0.2, 0.7, 12), 0xa8261f, [0, 0.35, 0]);
    m.add(rod(0.36, 0.1, 14), 0x6a1a16, [0, 0.05, 0]);
    m.add(box(1.0, 1.2, 0.76, 0.12), 0xd8322a, [0, 1.3, 0]);
    m.add(box(1.06, 0.1, 0.82, 0.04), 0xb8281f, [0, 1.92, 0]);
    for (const x of [-0.24, 0.24]) {
      m.add(box(0.4, 0.1, 0.05, 0), 0x14101a, [x, 1.62, 0.38]);
      m.add(box(0.42, 0.04, 0.12, 0), 0xf0f0f0, [x, 1.7, 0.4]);
    }
    m.add(box(0.6, 0.42, 0.03, 0), 0xf6f2e6, [0, 1.16, 0.39]);
    for (const [w, h, y] of [
      [0.24, 0.05, 1.28],
      [0.24, 0.05, 1.19],
      [0.05, 0.22, 1.1],
    ])
      m.add(box(w, h, 0.02, 0), 0xd8322a, [0, y, 0.41]);
  },
  // Three bins for cans, bottles and paper.
  bins(m) {
    [0x2f7fd0, 0x3aa86a, 0xe8a02a].forEach((c, k) => {
      const x = (k - 1) * 0.72;
      m.add(box(0.66, 1.16, 0.66, 0.08), 0xbcc4d0, [x, 0.62, 0]);
      m.add(box(0.7, 0.3, 0.7, 0.1), c, [x, 1.32, 0]);
      m.add(rod(0.15, 0.03, 14), 0x10121a, [x, 1.32, 0.35], [PI / 2, 0, 0]);
      m.add(box(0.42, 0.36, 0.02, 0), c, [x, 0.78, 0.335]);
      m.add(ring(0.09, 0.022, 12), 0xffffff, [x, 0.78, 0.35]);
      m.add(box(0.6, 0.08, 0.6, 0), IRON, [x, 0.04, 0]);
    });
  },
  hydrant(m) {
    m.add(
      turned(
        [
          [0, 0],
          [0.36, 0],
          [0.36, 0.1],
          [0.22, 0.14],
          [0.22, 1.05],
          [0.29, 1.08],
          [0.29, 1.16],
          [0.2, 1.32],
          [0.08, 1.4],
          [0, 1.4],
        ],
        14,
      ),
      0xd8322a,
    );
    for (const s of [-1, 1]) {
      m.add(rod(0.13, 0.24, 10), 0xb8281f, [s * 0.28, 0.84, 0], [0, 0, PI / 2]);
      m.add(rod(0.09, 0.08, 6), GOLD, [s * 0.43, 0.84, 0], [0, 0, PI / 2]);
    }
    m.add(rod(0.16, 0.2, 10), 0xb8281f, [0, 0.72, 0.26], [PI / 2, 0, 0]);
    m.add(rod(0.1, 0.09, 6), GOLD, [0, 0.72, 0.39], [PI / 2, 0, 0]);
    m.add(rod(0.07, 0.1, 6), GOLD, [0, 1.44, 0]);
  },
  // A grey cabinet for the wires under the street, with stickers.
  cabinet(m) {
    m.add(box(1.7, 1.9, 0.8, 0.06), 0x6f8a80, [0, 1.05, 0]);
    m.add(box(1.8, 0.1, 0.9, 0.03), 0x58716a, [0, 2.03, 0]);
    m.add(box(1.6, 0.14, 0.7, 0), IRON, [0, 0.07, 0]);
    m.add(box(0.03, 1.7, 0.03, 0), 0x3c4f49, [0, 1.05, 0.4]);
    for (const x of [-0.45, 0.45])
      for (let k = 0; k < 5; k++)
        m.add(box(0.5, 0.035, 0.03, 0), 0x3c4f49, [x, 0.36 + k * 0.08, 0.4]);
    m.add(box(0.05, 0.26, 0.06, 0), STEEL, [0.1, 1.16, 0.42]);
    for (const [x, y, w, h, c, t] of [
      [-0.5, 1.5, 0.36, 0.36, 0xff4fae, 0.2],
      [-0.22, 1.32, 0.3, 0.2, 0xffc23a, -0.15],
      [0.5, 1.56, 0.42, 0.24, 0x19e3f2, 0.1],
      [0.62, 1.3, 0.22, 0.3, CREAM, -0.25],
    ])
      m.add(box(w, h, 0.015, 0), c, [x, y, 0.405], [0, 0, t], 0.12);
  },
  cone(m) {
    m.add(box(0.72, 0.09, 0.72, 0.03), 0x2a2228, [0, 0.05, 0]);
    m.add(rod(0.26, 1.02, 14, 0.06), 0xff6a24, [0, 0.58, 0]);
    m.add(rod(0.2, 0.2, 14, 0.165), 0xffffff, [0, 0.56, 0], null, 0.2);
    m.add(rod(0.135, 0.13, 14, 0.11), 0xffffff, [0, 0.85, 0], null, 0.2);
  },
  bollard(m) {
    m.add(
      turned(
        [
          [0, 0],
          [0.24, 0],
          [0.24, 0.08],
          [0.15, 0.12],
          [0.15, 0.92],
          [0.19, 0.96],
          [0.19, 1.04],
          [0.12, 1.16],
          [0, 1.2],
        ],
        12,
      ),
      IRON,
    );
    m.add(rod(0.16, 0.12, 12), GOLD, [0, 0.78, 0], null, 0.4);
  },
  bench(m) {
    for (let k = 0; k < 4; k++)
      m.add(box(2.9, 0.08, 0.15, 0.02), WOOD, [0, 0.64, -0.24 + k * 0.18]);
    for (let k = 0; k < 3; k++)
      m.add(
        box(2.9, 0.15, 0.07, 0.02),
        WOOD,
        [0, 0.88 + k * 0.2, -0.38 - k * 0.05],
        [-0.22, 0, 0],
      );
    for (const x of [-1.2, 0, 1.2]) {
      m.add(
        pipe(
          [
            [x, 0, 0.32],
            [x, 0.36, 0.26],
            [x, 0.58, 0.3],
          ],
          0.05,
          6,
          6,
        ),
        IRON,
      );
      m.add(
        pipe(
          [
            [x, 0, -0.42],
            [x, 0.4, -0.3],
            [x, 0.7, -0.36],
            [x, 1.4, -0.54],
          ],
          0.05,
          8,
          6,
        ),
        IRON,
      );
      m.add(box(0.1, 0.06, 0.66, 0), IRON, [x, 0.57, -0.02]);
      if (x)
        m.add(
          pipe(
            [
              [x, 0.98, -0.42],
              [x, 1.0, 0.1],
              [x, 0.92, 0.32],
              [x, 0.6, 0.32],
            ],
            0.045,
            10,
            6,
          ),
          IRON,
        );
    }
  },
  // A lantern of stone, 2.9 m high.
  stone(m) {
    m.add(rod(0.78, 0.26, 6), 0x7d8292, [0, 0.13, 0]);
    m.add(rod(0.58, 0.2, 6, 0.5), STONE, [0, 0.36, 0]);
    m.add(
      turned(
        [
          [0.36, 0.44],
          [0.27, 0.6],
          [0.25, 1],
          [0.31, 1.05],
          [0.31, 1.13],
          [0.25, 1.18],
          [0.27, 1.5],
          [0.38, 1.62],
        ],
        14,
      ),
      STONE,
    );
    m.add(rod(0.42, 0.2, 6, 0.64), STONE, [0, 1.7, 0]);
    m.add(rod(0.36, 0.52, 6), 0xffcc80, [0, 2.06, 0], null, 1);
    round(6, (t) =>
      m.add(
        box(0.13, 0.56, 0.13, 0),
        0x7d8292,
        [sin(t) * 0.4, 2.06, cos(t) * 0.4],
        [0, t, 0],
      ),
    );
    m.add(rod(0.96, 0.16, 6, 0.9), 0x7d8292, [0, 2.4, 0]);
    m.add(rod(0.9, 0.36, 6, 0.2), STONE, [0, 2.64, 0]);
    round(6, (t) =>
      m.add(ball(0.12, 6), 0x7d8292, [sin(t) * 0.9, 2.5, cos(t) * 0.9]),
    );
    m.add(
      turned(
        [
          [0.2, 0],
          [0.26, 0.1],
          [0.12, 0.16],
          [0.2, 0.3],
          [0.1, 0.46],
          [0, 0.56],
        ],
        10,
      ),
      STONE,
      [0, 2.8, 0],
    );
  },
  drum(m, color) {
    m.add(
      turned(
        [
          [0, 0],
          [0.5, 0],
          [0.52, 0.04],
          [0.5, 0.08],
          [0.5, 0.46],
          [0.54, 0.5],
          [0.5, 0.54],
          [0.5, 0.94],
          [0.54, 0.98],
          [0.5, 1.02],
          [0.5, 1.4],
          [0.52, 1.45],
          [0.48, 1.48],
          [0.46, 1.42],
          [0, 1.42],
        ],
        18,
      ),
      color,
    );
    m.add(rod(0.09, 0.05, 8), STEEL, [0.24, 1.45, 0.1]);
    m.add(box(0.5, 0.3, 0.03, 0), 0xffc23a, [0, 0.74, 0.5]);
    m.add(box(0.2, 0.2, 0.04, 0), IRON, [0, 0.74, 0.505], [0, 0, PI / 4]);
  },
  // A table under a paper parasol, two stools.
  parasol(m, color) {
    m.add(rod(0.42, 0.12, 14), 0x5a5048, [0, 0.06, 0]);
    m.add(rod(0.055, 3.5, 8), 0x8a6a4a, [0, 1.75, 0]);
    const n = 16;
    for (let k = 0; k < n; k++) {
      const g = new T.ConeGeometry(
        2,
        0.75,
        2,
        1,
        true,
        (k / n) * PI * 2,
        (PI * 2) / n,
      );
      m.add(g, k % 2 ? CREAM : color, [0, 3.35, 0], null, 0.12);
      m.add(
        g,
        k % 2 ? 0xb8a888 : 0x5a3028,
        [0, 3.34, 0],
        null,
        0.02,
        [-0.995, 1, 0.995],
      );
    }
    m.add(ball(0.1, 8), GOLD, [0, 3.78, 0]);
    m.add(rod(0.82, 0.08, 20), 0xe8dcc0, [0, 1.02, 0]);
    m.add(rod(0.84, 0.05, 20), WOOD, [0, 0.96, 0]);
    m.add(rod(0.09, 0.14, 8, 0.11), 0xffffff, [0.3, 1.13, 0.2]);
    m.add(rod(0.17, 0.05, 10, 0.24), 0x9ad0e0, [-0.28, 1.09, -0.12]);
    for (const s of [-1, 1]) {
      m.add(rod(0.32, 0.12, 14), color, [s * 1.2, 0.68, 0.1]);
      round(3, (t) =>
        m.add(
          rod(0.035, 0.66, 5),
          IRON,
          [s * 1.2 + cos(t) * 0.2, 0.33, 0.1 + sin(t) * 0.2],
          [sin(t) * 0.16, 0, -cos(t) * 0.16],
        ),
      );
    }
  },
  lolly(m, color) {
    m.add(rod(0.42, 0.16, 14, 0.36), color, [0, 0.08, 0]);
    for (let k = 0; k < 9; k++)
      m.add(rod(0.12, 0.46, 10), k % 2 ? color : 0xffffff, [
        0,
        0.36 + k * 0.45,
        0,
      ]);
    m.add(rod(1.28, 0.4, 32), 0xffffff, [0, 5.4, 0], [PI / 2, 0, 0], 0.12);
    m.add(ring(1.28, 0.2, 32), color, [0, 5.4, 0], null, 0.15);
    for (const s of [-1, 1]) {
      const swirl = [];
      for (let k = 0; k <= 30; k++) {
        const t = k * 0.42,
          r = 0.08 + (k / 30) * 1.12;
        swirl.push([cos(t) * r * s, 5.4 + sin(t) * r, s * 0.21]);
      }
      m.add(pipe(swirl, 0.1, 70, 6), color, [0, 0, 0], null, 0.2);
    }
    // A bow under it.
    for (const s of [-1, 1])
      m.add(
        new T.ConeGeometry(0.28, 0.56, 10),
        0xffffff,
        [s * 0.34, 4.05, 0.12],
        [0, 0, (s * PI) / 2],
        0.1,
        [1, 1, 0.5],
      );
    m.add(ball(0.15, 8), color, [0, 4.05, 0.16]);
  },
  cane(m, color) {
    const at = (t) =>
      t < 0.68
        ? [0, (t / 0.68) * 3.7, 0]
        : [
            0.62 - cos((t - 0.68) * 9.8) * 0.62,
            3.7 + sin((t - 0.68) * 9.8) * 0.62,
            0,
          ];
    const n = 22;
    for (let k = 0; k < n; k++)
      m.add(
        pipe([at(k / n), at((k + 0.5) / n), at((k + 1.02) / n)], 0.2, 3, 10),
        k % 2 ? 0xffffff : color,
        [0, 0, 0],
        null,
        0.12,
      );
    m.add(rod(0.46, 0.18, 14, 0.4), 0xffffff, [0, 0.09, 0]);
  },
  swings(m) {
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) {
        m.add(
          rod(0.11, 4.05, 10),
          0xffc23a,
          [s * 3.7, 1.95, e * 0.72],
          [e * -0.36, 0, 0],
        );
        m.add(rod(0.2, 0.08, 10), IRON, [s * 3.7, 0.04, e * 1.44]);
      }
      m.add(rod(0.06, 1.5, 8), 0xffc23a, [s * 3.7, 1.7, 0], [PI / 2, 0, 0]);
    }
    m.add(rod(0.12, 7.8, 12), 0xff5a6e, [0, 3.86, 0], [0, 0, PI / 2]);
    for (const x of [-2.3, 0, 2.3]) {
      for (const o of [-0.38, 0.38]) {
        m.add(ring(0.07, 0.025, 8), STEEL, [x + o, 3.7, 0]);
        for (let k = 0; k < 14; k++)
          m.add(
            ring(0.05, 0.016, 6),
            0xd0d8e4,
            [x + o, 3.58 - k * 0.2, 0],
            [0, (k % 2) * (PI / 2), 0],
            0,
            [0.7, 2, 0.7],
          );
      }
      m.add(box(0.95, 0.1, 0.42, 0.04), 0x3ab8e0, [x, 0.8, 0]);
    }
  },
  // The board looks towards +z.
  hoop(m) {
    m.add(box(0.8, 0.3, 1.1, 0.06), 0x2a6fd0, [0, 0.15, -0.7]);
    m.add(
      pipe(
        [
          [0, 0.2, -0.8],
          [0, 2.6, -0.8],
          [0, 3.9, -0.6],
          [0, 4.4, -0.1],
        ],
        0.13,
        16,
        8,
      ),
      0x2a6fd0,
    );
    m.add(box(2.5, 1.6, 0.1, 0.03), 0xf6f9fd, [0, 4.7, 0]);
    for (const [w, h, x, y] of [
      [2.5, 0.09, 0, 5.46],
      [2.5, 0.09, 0, 3.94],
      [0.09, 1.6, 1.21, 4.7],
      [0.09, 1.6, -1.21, 4.7],
      [0.86, 0.07, 0, 4.92],
      [0.86, 0.07, 0, 4.3],
      [0.07, 0.66, 0.4, 4.61],
      [0.07, 0.66, -0.4, 4.61],
    ])
      m.add(box(w, h, 0.03, 0), 0xff6a2a, [x, y, 0.06]);
    m.add(
      ring(0.38, 0.045, 20),
      0xff5a1a,
      [0, 4.15, 0.52],
      [PI / 2, 0, 0],
      0.2,
    );
    m.add(box(0.3, 0.12, 0.16, 0), 0xff5a1a, [0, 4.15, 0.1]);
    round(12, (t, k) => {
      for (const s of [-1, 1])
        m.add(
          pipe(
            [
              [cos(t) * 0.36, 4.12, 0.52 + sin(t) * 0.36],
              [cos(t + s * 0.3) * 0.28, 3.85, 0.52 + sin(t + s * 0.3) * 0.28],
              [cos(t + s * 0.5) * 0.2, 3.52, 0.52 + sin(t + s * 0.5) * 0.2],
            ],
            0.012,
            3,
            3,
          ),
          0xffffff,
        );
    });
  },
  // A tank for water on legs, or a cooler with two fans.
  tank(m) {
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        m.add(rod(0.06, 0.8, 6), STEEL, [x * 0.6, 0.4, z * 0.6]);
    m.add(box(1.7, 0.1, 1.7, 0.02), 0x5a6074, [0, 0.8, 0]);
    m.add(
      turned(
        [
          [0, 0],
          [0.9, 0],
          [0.94, 0.1],
          [0.9, 0.2],
          [0.9, 0.7],
          [0.94, 0.76],
          [0.9, 0.82],
          [0.9, 1.4],
          [0.94, 1.46],
          [0.88, 1.56],
          [0.3, 1.86],
          [0.3, 1.94],
          [0, 1.96],
        ],
        20,
      ),
      0xd8dce4,
      [0, 0.85, 0],
    );
    m.add(rod(0.95, 0.16, 20), 0x3a8ac0, [0, 1.95, 0]);
    for (const x of [-0.18, 0.18])
      m.add(rod(0.03, 2.5, 5), IRON, [x, 1.25, 0.98]);
    for (let k = 0; k < 7; k++)
      m.add(
        rod(0.025, 0.36, 5),
        IRON,
        [0, 0.3 + k * 0.34, 0.98],
        [0, 0, PI / 2],
      );
  },
  chiller(m) {
    m.add(box(1.9, 1.5, 1.2, 0.08), 0xb8bec8, [0, 0.95, 0]);
    for (const x of [-0.8, 0.8])
      m.add(box(0.14, 0.3, 1.2, 0), IRON, [x, 0.13, 0]);
    for (let k = 0; k < 10; k++)
      m.add(box(1.7, 0.05, 0.04, 0), 0x6a7080, [0, 0.4 + k * 0.12, 0.6]);
    for (const x of [-0.46, 0.46]) {
      m.add(
        turned(
          [
            [0.44, 0],
            [0.42, 0.2],
            [0.36, 0.2],
            [0.36, 0.02],
            [0, 0.02],
          ],
          18,
        ),
        IRON,
        [x, 1.68, 0],
      );
      round(5, (t) =>
        m.add(
          box(0.12, 0.02, 0.32, 0),
          0x8f96a8,
          [x + sin(t) * 0.18, 1.8, cos(t) * 0.18],
          [0.3, t, 0],
        ),
      );
      m.add(ring(0.22, 0.016, 14), 0xdfe3ea, [x, 1.88, 0], [PI / 2, 0, 0]);
      m.add(ring(0.38, 0.02, 16), 0xdfe3ea, [x, 1.88, 0], [PI / 2, 0, 0]);
    }
    m.add(
      pipe(
        [
          [-0.95, 0.6, 0],
          [-1.2, 0.6, 0],
          [-1.25, 0.2, 0],
          [-1.25, 0.06, 0],
        ],
        0.07,
        8,
        6,
      ),
      0xa8aebc,
    );
  },
  aerial(m) {
    m.add(rod(0.05, 4, 7), STEEL, [0, 2, 0]);
    for (const [y, w] of [
      [3.9, 1.3],
      [3.6, 1.1],
      [3.3, 0.9],
      [3.0, 0.7],
    ])
      m.add(rod(0.022, w, 5), STEEL, [0, y, 0], [0, 0, PI / 2]);
    m.add(
      turned(
        [
          [0, 0],
          [0.24, 0.03],
          [0.42, 0.12],
          [0.5, 0.24],
        ],
        16,
      ),
      0xdfe3ea,
      [0.1, 1.5, 0.06],
      [1.1, 0, 0],
    );
    m.add(
      turned(
        [
          [0.5, 0.25],
          [0.42, 0.13],
          [0.24, 0.04],
          [0, 0.01],
        ],
        16,
      ),
      0xb0b6c4,
      [0.1, 1.5, 0.06],
      [1.1, 0, 0],
    );
    m.add(rod(0.02, 0.5, 5), IRON, [0.1, 1.62, 0.3], [1.1, 0, 0]);
  },
  // A boat 7.6 m long, with a roof.
  boat(m, color) {
    const hull = (k, y0, y1) =>
      loft(
        Array.from({ length: 13 }, (_, i) => {
          const t = i / 6 - 1,
            w =
              1.2 * Math.pow(max(0, 1 - Math.pow(Math.abs(t), 3)), 0.6) * k +
              0.03,
            up = 0.5 * t * t * t * t;
          return [
            [-w, y1 + up],
            [-w * 0.82, (y0 + y1) / 2 + up * 0.6],
            [-w * 0.35, y0 + up * 0.5],
            [w * 0.35, y0 + up * 0.5],
            [w * 0.82, (y0 + y1) / 2 + up * 0.6],
            [w, y1 + up],
          ].map(([z, y]) => [t * 3.8 * k, y, z]);
        }),
      );
    m.add(hull(1, -0.1, 0.92), color);
    // Its inside faces up: the deck.
    m.add(
      new T.CylinderGeometry(1, 1, 0.05, 24),
      WOOD,
      [0, 0.72, 0],
      null,
      0,
      [3.5, 1, 1.12],
    );
    m.add(
      new T.TorusGeometry(1, 0.05, 6, 30),
      CREAM,
      [0, 0.94, 0],
      [PI / 2, 0, 0],
      0,
      [3.45, 1.16, 1.3],
    );
    for (const x of [-1.6, 0, 1.6])
      m.add(box(0.34, 0.1, 1.9, 0.03), 0xa8764a, [x, 1.02, 0]);
    for (const x of [-1.9, 1.3])
      for (const z of [-0.88, 0.88])
        m.add(rod(0.06, 1.9, 7), 0x5a3a28, [x, 1.7, z]);
    m.add(
      slab(
        [
          [-1.25, 0],
          [-1.1, 0.26],
          [0, 0.42],
          [1.1, 0.26],
          [1.25, 0],
        ],
        3.9,
        0.04,
      ),
      color,
      [-0.3, 2.62, 0],
      [0, PI / 2, 0],
    );
    m.add(box(4.1, 0.09, 2.66, 0.02), CREAM, [-0.3, 2.62, 0]);
  },
  // A stall 4 m by 2.8 m, its roof at 3.3 m; open in front and behind.
  stall(m, color, a, b) {
    m.add(box(4, 1.1, 1.9, 0.05), WOOD, [0, 0.58, 0]);
    for (let k = 0; k < 8; k++)
      for (const s of [-1, 1])
        m.add(box(0.03, 0.96, 0.03, 0), 0x4a2e1c, [
          -1.75 + k * 0.5,
          0.58,
          s * 0.955,
        ]);
    m.add(box(4.1, 0.1, 2.1, 0.03), 0xb07a4a, [0, 1.16, 0]);
    m.add(box(3.7, 1.7, 0.14, 0.02), 0x5a3a26, [0, 2, 0]);
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        m.add(rod(0.09, 3.1, 8), 0x5a3a28, [x * 1.92, 1.55, z * 1.28]);
    // A striped roof with a scalloped edge.
    for (let k = 0; k < 10; k++) {
      const x = -1.98 + (k + 0.5) * 0.42 - 0.12,
        c = k % 2 ? CREAM : color;
      for (const s of [-1, 1]) {
        m.add(
          box(0.42, 0.07, 1.62, 0),
          c,
          [x, 3.27, s * 0.8],
          [s * 0.09, 0, 0],
          0.06,
        );
        m.add(
          rod(0.21, 0.05, 10),
          c,
          [x, 3.06, s * 1.62],
          [PI / 2, 0, 0],
          0.06,
        );
        m.add(box(0.42, 0.2, 0.05, 0), c, [x, 3.13, s * 1.62], null, 0.06);
      }
    }
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const x = (k - 1) * 1.26;
        m.add(
          box(1.16, 0.2, 0.72, 0.02),
          0xc89a62,
          [x, 1.32, s * 0.62],
          [s * 0.24, 0, 0],
        );
        for (let i = 0; i < 14; i++)
          m.add(
            ball(0.15, 8),
            (i + k) % 3 ? a : b,
            [
              x - 0.42 + (i % 5) * 0.21,
              1.5 + (i > 9 ? 0.16 : 0) - (floor(i / 5) % 3) * 0.045,
              s * (0.42 + (floor(i / 5) % 3) * 0.2),
            ],
            null,
            0.1,
          );
        m.add(
          box(0.36, 0.26, 0.02, 0),
          0xfff6dc,
          [x + 0.3, 1.5, s * 1.0],
          [s * -0.2, 0, 0],
          0.15,
        );
        m.add(
          box(0.22, 0.06, 0.03, 0),
          0xd8302c,
          [x + 0.3, 1.5, s * 1.012],
          [s * -0.2, 0, 0],
          0.15,
        );
      }
      for (const x of [-1.2, 1.2]) {
        m.add(ball(0.19, 10), 0xffe2a0, [x, 2.72, s * 1.0], null, 1);
        m.add(rod(0.012, 0.4, 4), INK, [x, 3, s * 1.0]);
      }
      for (let k = 0; k < 5; k++)
        m.add(
          box(0.5, 0.5, 0.03, 0),
          k % 2 ? color : CREAM,
          [-1.1 + k * 0.55, 2.5, s * 0.12],
          null,
          0.08,
        );
    }
  },
  // A roof to wait for the bus under: 6 m by 1.6 m, its underside at 3.3 m.
  shelter(m) {
    m.add(box(6, 0.2, 1.6, 0.06), 0x35506a, [0, 3.4, 0]);
    m.add(box(5.8, 0.05, 0.18, 0), 0xe6f6ff, [0, 3.28, 0.1], null, 1);
    for (const x of [-2.85, -0.95, 0.95, 2.85])
      m.add(rod(0.075, 3.3, 8), 0xb0bacb, [x, 1.65, -0.68]);
    for (const x of [-1.9, 0, 1.9]) {
      m.add(box(1.74, 0.06, 0.06, 0), 0xb0bacb, [x, 0.5, -0.68]);
      m.add(box(1.74, 0.06, 0.06, 0), 0xb0bacb, [x, 2.7, -0.68]);
      for (const o of [-0.5, 0.1])
        m.add(
          box(0.09, 2.3, 0.02, 0),
          0x86b4d8,
          [x + o, 1.6, -0.68],
          [0, 0, -0.3],
          0.12,
        );
    }
    m.add(box(1.5, 2.1, 0.16, 0.04), IRON, [1.9, 1.6, -0.58]);
    m.add(box(1.34, 1.94, 0.04, 0), 0xff5a94, [1.9, 1.6, -0.48], null, 0.7);
    m.add(
      rod(0.42, 0.02, 20),
      0xfff1cf,
      [1.9, 1.9, -0.45],
      [PI / 2, 0, 0],
      0.9,
    );
    m.add(box(1.0, 0.14, 0.02, 0), 0xfff1cf, [1.9, 1.18, -0.45], null, 0.9);
    m.add(box(0.7, 0.1, 0.02, 0), 0xffe45a, [1.9, 0.94, -0.45], null, 0.9);
    m.add(box(3.4, 0.1, 0.56, 0.03), WOOD, [-0.9, 0.66, -0.24]);
    for (const x of [-2.3, 0.5])
      m.add(box(0.1, 0.62, 0.44, 0), IRON, [x, 0.31, -0.24]);
    m.add(rod(0.06, 3.2, 8), 0xb0bacb, [-2.75, 1.6, 0.6]);
    m.add(
      rod(0.44, 0.06, 20),
      0x2f7fd0,
      [-2.75, 2.8, 0.66],
      [PI / 2, 0, 0],
      0.4,
    );
    m.add(
      rod(0.32, 0.07, 20),
      0xffffff,
      [-2.75, 2.8, 0.665],
      [PI / 2, 0, 0],
      0.5,
    );
    m.add(box(0.7, 0.95, 0.06, 0), 0xf6f2e6, [-2.75, 1.75, 0.66], null, 0.2);
  },
  // A tree about 7 m high. `form` 0 or 1: how it has grown.
  tree(m, form, ...tones) {
    const far = this.far;
    const lean = form ? -0.35 : 0.3,
      s = form ? 1 : -1;
    m.add(
      limb(
        [
          [0, -0.1, 0, 0.52],
          [0, 0.3, 0, 0.34],
          [lean * 0.5, 1.4, 0.06, 0.27],
          [lean, 2.7, 0.1 * s, 0.23],
          [lean * 0.7, 3.9, 0.1, 0.15],
          [lean * 0.4, 5, 0, 0.06],
        ],
        9,
      ),
      BARK,
    );
    round(5, (t) =>
      m.add(
        limb(
          [
            [cos(t) * 0.24, 0.32, sin(t) * 0.24, 0.13],
            [cos(t) * 0.5, 0.12, sin(t) * 0.5, 0.1],
            [cos(t) * 0.82, -0.03, sin(t) * 0.82, 0.03],
          ],
          5,
        ),
        BARK,
      ),
    );
    const crown = [[0, 5.6, 0, 1.35]];
    round(5, (a, k) => {
      const t = a + form * 0.6,
        r = 1.5 + (k % 2) * 0.35,
        y = 4.2 + ((k * 2 + form) % 3) * 0.32;
      m.add(
        limb(
          [
            [lean * 0.95, 2.5 + (k % 3) * 0.3, 0, 0.13],
            [lean + cos(t) * 0.8, 3.5, sin(t) * 0.8, 0.09],
            [cos(t) * r, y, sin(t) * r, 0.04],
          ],
          5,
        ),
        BARK,
      );
      crown.push([
        cos(t) * r,
        y + 0.2,
        sin(t) * r,
        1.2 + ((k + form) % 3) * 0.12,
      ]);
    });
    crown.push([lean * -1.6, 4.9, 0.8 * s, 1.05]);
    for (const [x, y, z, r] of crown)
      far
        ? m.leaves(x, y, z, r, tones, 26, 0.74, 1.05)
        : m.leaves(x, y, z, r, tones, 190, 0.74, 0.42);
  },
  // A cloud of blossom, 1 m round, to be scaled.
  bloom: (m, ...tones) => m.leaves(0, 0, 0, 1, tones, 150, 0.72, 0.24),
  bamboo(m) {
    m.add(rod(0.09, 7, 7, 0.05), 0x7aa84a, [0, 3.5, 0]);
    for (let y = 0.6; y < 6.8; y += 0.62)
      m.add(rod(0.105, 0.05, 7), 0xa8c86a, [0, y, 0]);
    for (const [x, y, z] of [
      [0.35, 5.2, 0.1],
      [-0.3, 6, -0.2],
      [0.1, 6.8, 0.25],
    ])
      m.leaves(x, y, z, 0.5, [0x6aa84a, 0x86bc58, 0x5a9440], 34, 0.7, 0.34);
  },
};

// ------------------------------------------------------------------ the batch
const FAR = " far",
  SQUARE = 24, // metres to the side of what is looked at as one
  NEAR = 42, // metres from the lens to where a thing gets its simple shape
  // and beyond which small things are left out: times their radius, and at most
  LAST = 45,
  MOST = 190,
  // and pieces of a thing that are less than this across are not in that shape
  FINE = 0.34,
  BOX = new T.Box3();
export const PAINTS = [
  0xd8dce2, 0xc8442c, 0x2a6ab8, 0xe8b02a, 0x3a3f48, 0x4f9a72, 0xf0ece0,
  0x7a4a9a,
];
export class Street {
  constructor() {
    this.kinds = new Map();
    this.all = [];
  }
  // Puts a thing at x, y, z, turned by `yaw`, `size` times as large. What it is
  // made with, its colours for example, comes last.
  put(name, x, y, z, yaw = 0, size = 1, ...how) {
    const key = [name, ...how].join();
    if (!this.kinds.has(key)) {
      const make = (far) => {
        const m = new Mold();
        THINGS[name].call({ far }, m, ...how);
        return m;
      };
      const m = make(false);
      this.kinds.set(key, m.geometry());
      // A second one for far away: of trees with a seventh of the leaves, of all
      // else without what is small.
      const far = name === "tree" ? make(true).geometry() : m.simple();
      if (far) this.kinds.set(key + FAR, far);
    }
    this.all.push([
      key,
      new T.Matrix4().compose(
        V(x, y, z),
        new T.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw),
        typeof size === "number" ? V(size, size, size) : V(...size),
      ),
    ]);
  }
  mesh(scene) {
    let corners = 0,
      index = 0;
    for (const g of this.kinds.values()) {
      corners += g.attributes.position.count;
      index += g.index.count;
    }
    const skin = sheer(
        new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }),
      ),
      thin = skin.onBeforeCompile;
    skin.onBeforeCompile = (s) => {
      thin(s);
      s.vertexShader =
        "attribute float lit;\nvarying float vLit;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvLit = lit;",
        );
      s.fragmentShader =
        "varying float vLit;\n" +
        s.fragmentShader
          .replace(
            "#include <color_fragment>",
            "#include <color_fragment>\nvec3 shine = diffuseColor.rgb * vLit;\ndiffuseColor.rgb *= 1.0 - vLit;",
          )
          .replace(
            "#include <emissivemap_fragment>",
            "#include <emissivemap_fragment>\ntotalEmissiveRadiance += shine;",
          );
    };
    // Which of them are in the picture is found out here, by squares: one by one
    // takes too long for thousands.
    const batch = new T.BatchedMesh(this.all.length * 2, corners, index, skin),
      ids = new Map(),
      wide = new Map();
    // Nothing here is seen through, so the order does not matter.
    batch.sortObjects = false;
    batch.perObjectFrustumCulled = false;
    for (const [key, g] of this.kinds) {
      g.computeBoundingSphere();
      wide.set(key, g.boundingSphere.radius);
      ids.set(key, batch.addGeometry(g));
      g.dispose();
    }
    const squares = new Map(),
      ball = new T.Sphere(),
      add = (key, m, from, to) => {
        const id = batch.addInstance(ids.get(key)),
          e = m.elements,
          at = floor(e[12] / SQUARE) + "," + floor(e[14] / SQUARE);
        batch.setMatrixAt(id, m);
        batch.setVisibleAt(id, false);
        if (!squares.has(at))
          squares.set(at, { room: new T.Box3(), things: [], any: false });
        const q = squares.get(at);
        batch.getBoundingSphereAt(ids.get(key), ball).applyMatrix4(m);
        q.room.union(ball.getBoundingBox(BOX));
        q.things.push({ id, x: e[12], z: e[14], from, to, on: false });
      };
    for (const [key, m] of this.all) {
      const reach = key.startsWith("tree,")
        ? MOST
        : min(MOST, wide.get(key) * m.getMaxScaleOnAxis() * LAST);
      if (ids.has(key + FAR) && reach > NEAR) {
        add(key, m, 0, NEAR);
        add(key + FAR, m, NEAR, reach);
      } else add(key, m, 0, reach);
    }
    this.all = [];
    this.kinds.clear();
    batch.frustumCulled = false;
    scene.add(batch);
    const all = [...squares.values()],
      view = new T.Frustum(),
      both = new T.Matrix4();
    let lens = null;
    batch.onBeforeRender = function (renderer, _, camera, ...more) {
      const eye = lens || camera.position;
      view.setFromProjectionMatrix(
        both.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
      for (const q of all) {
        const { min: a, max: b } = q.room,
          dx = max(0, a.x - eye.x, eye.x - b.x),
          dz = max(0, a.z - eye.z, eye.z - b.z),
          seen = dx * dx + dz * dz < MOST * MOST && view.intersectsBox(q.room);
        if (!seen && !q.any) continue;
        q.any = seen;
        for (const t of q.things) {
          const d = seen ? hypot(t.x - eye.x, t.z - eye.z) : 0,
            on = seen && d >= t.from && d < t.to;
          if (on !== t.on) batch.setVisibleAt(t.id, (t.on = on));
        }
      }
      T.BatchedMesh.prototype.onBeforeRender.call(
        this,
        renderer,
        _,
        camera,
        ...more,
      );
    };
    // Call it with where the lens is.
    return (eye) => (lens = eye);
  }
}
// For districts with things of their own: what they are modelled with, and how
// `put` comes to know them. `make(m, ...how)` gets a Mold, as those above do.
export { box, rod, slab, loft, pipe, turned, limb, wheel, round };
export const learn = (things) => Object.assign(THINGS, things);
