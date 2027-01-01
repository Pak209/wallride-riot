// The ground of the new districts: flat shapes in one mesh, coloured by their
// corners, so that an edge is sharp from near by and no large picture is needed.
// Each shape lies a hair above those before it.
import * as T from "three";
import { paint, FONT, css, CELL } from "./paint.js";
const { sin, cos, PI, hypot, floor, max, round } = Math;
const LIFT = 0.0006; // metres from one shape to the next
export class Ground {
  constructor() {
    this.cells = new Map(); // by square, so that what is off the screen is left out
    this.words = [];
    this.n = 0;
  }
  shape(color, ...corners) {
    const c = new T.Color(color),
      y = 0.004 + LIFT * this.n++,
      [x, z] = corners[0],
      key = floor(x / CELL) + "," + floor(z / CELL);
    if (!this.cells.has(key)) this.cells.set(key, { p: [], c: [] });
    const to = this.cells.get(key);
    for (let i = 1; i < corners.length - 1; i++)
      for (const [a, b] of [corners[0], corners[i], corners[i + 1]]) {
        to.p.push(a, y, b);
        to.c.push(c.r, c.g, c.b);
      }
  }
  // Large ones are cut along the squares.
  rect(color, x0, x1, z0, z1) {
    const n = this.n;
    for (let x = x0; x < x1;) {
      const to = Math.min(x1, (floor(x / CELL + 1e-6) + 1) * CELL);
      for (let z = z0; z < z1;) {
        const on = Math.min(z1, (floor(z / CELL + 1e-6) + 1) * CELL);
        this.n = n;
        this.shape(color, [x, z], [x, on], [to, on], [to, z]);
        z = on;
      }
      x = to;
    }
    this.n = n + 1;
  }
  line(color, width, x0, z0, x1, z1, dash = 0) {
    const len = hypot(x1 - x0, z1 - z0),
      dx = (x1 - x0) / len,
      dz = (z1 - z0) / len,
      [w, h] = [(dz * width) / 2, (-dx * width) / 2],
      step = dash ? dash * 2 : 24,
      n = this.n;
    for (let a = 0; a < len; a += step) {
      const b = Math.min(len, a + (dash || 24)),
        at = (t, s) => [x0 + dx * t + w * s, z0 + dz * t + h * s];
      this.n = n;
      this.shape(color, at(a, -1), at(a, 1), at(b, 1), at(b, -1));
    }
    this.n = n + 1;
  }
  disc(color, x, z, r, n = max(12, round(r * 4))) {
    this.shape(
      color,
      ...[...Array(n)].map((_, i) => [
        x + sin((i / n) * 2 * PI) * r,
        z + cos((i / n) * 2 * PI) * r,
      ]),
    );
  }
  ring(color, x, z, r, width, n = max(16, round(r * 4))) {
    const at = (i, q) => [
        x + sin((i / n) * 2 * PI) * q,
        z + cos((i / n) * 2 * PI) * q,
      ],
      y = this.n;
    for (let i = 0; i < n; i++) {
      this.n = y;
      this.shape(
        color,
        at(i, r - width / 2),
        at(i, r + width / 2),
        at(i + 1, r + width / 2),
        at(i + 1, r - width / 2),
      );
    }
    this.n = y + 1;
  }
  // A kerbed block of pavement with joints between its slabs.
  paving(color, joint, x0, x1, z0, z1, slab = 2) {
    this.rect("#c9ccd4", x0 - 0.18, x1 + 0.18, z0 - 0.18, z1 + 0.18);
    this.rect(color, x0, x1, z0, z1);
    for (let x = x0 + slab; x < x1 - 0.1; x += slab)
      this.line(joint, 0.05, x, z0, x, z1);
    for (let z = z0 + slab; z < z1 - 0.1; z += slab)
      this.line(joint, 0.05, x0, z, x1, z);
  }
  // Stripes to cross a street on, `along` x or z.
  zebra(x0, x1, z0, z1, along = "x") {
    const [a, b] = along === "x" ? [x0, x1] : [z0, z1];
    for (let u = a + 0.3; u < b - 0.4; u += 1.1)
      along === "x"
        ? this.rect("#dfe3f2", u, u + 0.55, z0, z1)
        : this.rect("#dfe3f2", x0, x1, u, u + 0.55);
  }
  // Lettering `size` metres high, read by whoever looks along `yaw`.
  word(text, x, z, size, color = "#e6e9f6", yaw = 0) {
    this.words.push([text, x, z, size, color, yaw]);
  }
  mesh(scene) {
    const material = new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    });
    for (const { p, c } of this.cells.values()) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      scene.add(new T.Mesh(g, material));
    }
    if (!this.words.length) return;
    // All the words in one picture, a row each.
    const rows = [...new Set(this.words.map((w) => w[0] + "|" + w[4]))],
      H = 2 ** Math.ceil(Math.log2(rows.length * 64)),
      map = paint(
        512,
        H,
        (g) => {
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.font = "900 54px " + FONT;
          rows.forEach((r, i) => {
            const [t, c] = r.split("|");
            g.fillStyle = c.startsWith("#") ? c : css(+c);
            g.fillText(t, 256, i * 64 + 34, 500);
          });
        },
        false,
      ),
      p = [],
      uv = [],
      y = 0.006 + LIFT * this.n;
    for (const [t, x, z, size, color, yaw] of this.words) {
      const i = rows.indexOf(t + "|" + color),
        [s, c] = [sin(yaw), cos(yaw)],
        // +x is on the left of whoever looks along +z.
        at = (u, v) => [
          x - u * size * 4 * c + v * size * 0.5 * s,
          y,
          z + u * size * 4 * s + v * size * 0.5 * c,
        ],
        [v0, v1] = [1 - ((i + 1) * 64) / H, 1 - (i * 64) / H];
      p.push(...at(-1, -1), ...at(1, -1), ...at(1, 1));
      p.push(...at(-1, -1), ...at(1, 1), ...at(-1, 1));
      uv.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    scene.add(
      new T.Mesh(
        g,
        new T.MeshBasicMaterial({
          map,
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
        }),
      ),
    );
  }
}
