// Canvas textures and batching helpers shared by every arena's art.
import { FIRST, MARK } from "../core/name.js";
import * as T from "three";
import { LIMIT } from "../core/world.js";
const { max, min, abs, floor, round, hypot, sqrt } = Math;
export const INK = 0x17132b,
  CREAM = 0xffefcc,
  GOLD = 0xffbb19,
  HOT = 0xff2f7d,
  CYAN = 0x19e3f2,
  VIOLET = 0x9a5cff,
  LIME = 0xb6ff3c;
export const FONT = "race, 'Arial Black', Impact, sans-serif";
export function paint(w, h, draw, repeat = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export const css = (c) => "#" + c.toString(16).padStart(6, "0");
// Small repeatable random numbers, so the city looks the same every time.
let seed = 7;
export const reseed = () => (seed = 7);
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Two storeys of windows, 8 m wide and 8 m tall per repeat.
export const facade = (wall, trim, lit) =>
  paint(512, 512, (g) => {
    g.fillStyle = wall;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(0,0,0,${0.03 + rnd() * 0.06})`;
      g.fillRect(rnd() * 512, rnd() * 512, 20 + rnd() * 50, 6);
    }
    for (let r = 0; r < 2; r++) {
      g.fillStyle = trim;
      g.fillRect(0, r * 256, 512, 16);
      g.fillStyle = "rgba(0,0,0,.35)";
      g.fillRect(0, r * 256 + 16, 512, 8);
      for (let c = 0; c < 4; c++) {
        const x = c * 128 + 24,
          y = r * 256 + 62,
          on = rnd() < 0.55;
        g.fillStyle = "#120e22";
        g.fillRect(x - 6, y - 6, 92, 138);
        const k = g.createLinearGradient(0, y, 0, y + 126);
        if (on) {
          const l = lit[(rnd() * lit.length) | 0];
          k.addColorStop(0, "#fff6d8");
          k.addColorStop(0.35, l);
          k.addColorStop(1, l);
        } else {
          k.addColorStop(0, "#4a4380");
          k.addColorStop(1, "#272148");
        }
        g.fillStyle = k;
        g.fillRect(x, y, 80, 126);
        g.fillStyle = "#120e22";
        g.fillRect(x + 37, y, 6, 126);
        g.fillRect(x, y + 58, 80, 6);
        if (on && rnd() < 0.4) {
          g.fillStyle = "rgba(20,14,34,.55)"; // half-drawn blind
          g.fillRect(x, y, 80, 30 + rnd() * 40);
        }
        g.fillStyle = trim;
        g.fillRect(x - 10, y + 132, 100, 10);
      }
    }
  });
export const chevrons = (
  base = "#1b1740",
  a = "#ff2f7d",
  b = "#ffbb19",
  line = "#ffefcc",
) =>
  paint(512, 128, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 128);
    for (let x = 0; x < 512; x += 64) {
      g.fillStyle = x % 128 ? a : b;
      g.beginPath();
      g.moveTo(x, 24);
      g.lineTo(x + 24, 24);
      g.lineTo(x + 48, 64);
      g.lineTo(x + 24, 104);
      g.lineTo(x, 104);
      g.lineTo(x + 24, 64);
      g.fill();
    }
    g.fillStyle = line;
    g.fillRect(0, 0, 512, 9);
    g.fillRect(0, 119, 512, 9);
  });
export const roadUp = (base = "#3a3358", arrow = "#ffbb19", edge = "#19e3f2") =>
  paint(256, 256, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = arrow;
    g.beginPath();
    g.moveTo(128, 50);
    g.lineTo(206, 128);
    g.lineTo(206, 182);
    g.lineTo(128, 104);
    g.lineTo(50, 182);
    g.lineTo(50, 128);
    g.fill();
    g.fillStyle = edge;
    g.fillRect(0, 0, 8, 256);
    g.fillRect(248, 0, 8, 256);
  });
// Two rows of four signs.
const SIGNS = [
  MARK,
  "NIGHT LINE",
  "KICK HOUSE",
  "NOODLES",
  "ROLL 24H",
  "SKY DOJO",
  "CROWN",
  "WHEELS",
];
export const signs = (words = SIGNS, neon = [GOLD, CYAN, HOT, VIOLET]) =>
  paint(
    2048,
    512,
    (g) => {
      words.forEach((s, i) => {
        const x = (i % 4) * 512,
          y = i < 4 ? 0 : 256,
          c = css(neon[(i * 3 + 1) % 4]);
        g.fillStyle = "#140f2a";
        g.fillRect(x, y, 512, 256);
        g.strokeStyle = c;
        g.lineWidth = 14;
        g.strokeRect(x + 22, y + 22, 468, 212);
        g.font = "italic 900 120px " + FONT;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.shadowColor = c;
        g.shadowBlur = 34;
        g.fillStyle = "#fff8e6";
        g.fillText(s, x + 256, y + 134, 410);
        g.shadowBlur = 0;
      });
    },
    false,
  );
export const banner = (
  sweep = ["#5a2a86", "#b52a6e", "#e8543a", "#b52a6e", "#5a2a86"],
  neon = [GOLD, CYAN, HOT, VIOLET],
) =>
  paint(2048, 256, (g) => {
    const k = g.createLinearGradient(0, 0, 2048, 0);
    sweep.forEach((c, i) => k.addColorStop(i / 4, c));
    g.fillStyle = k;
    g.fillRect(0, 0, 2048, 256);
    // Spray-paint blobs and drips under the lettering.
    for (let i = 0; i < 46; i++) {
      const x = rnd() * 2048,
        y = 40 + rnd() * 190,
        r = 14 + rnd() * 46;
      g.fillStyle = css(neon[(rnd() * 4) | 0]) + "66";
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
      g.fillRect(x - 3, y, 6, r + rnd() * 70);
    }
    g.font = "italic 900 170px " + FONT;
    g.textBaseline = "middle";
    g.lineJoin = "round";
    [
      [FIRST.toUpperCase(), 60],
      [MARK, 1130],
      ["///", 1720],
    ].forEach(([s, x]) => {
      g.strokeStyle = "#17132b";
      g.lineWidth = 34;
      g.strokeText(s, x, 134);
      g.fillStyle = "#ffefcc";
      g.fillText(s, x, 134);
    });
  });
export const roofPlan = (base = "#6a5c8c") =>
  paint(512, 512, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(20,12,45,.35)";
    g.lineWidth = 4;
    for (let i = 0; i <= 512; i += 128) {
      g.strokeRect(i, -5, 128, 522);
      g.strokeRect(-5, i, 522, 128);
    }
    for (let i = 0; i < 160; i++) {
      g.fillStyle = "rgba(255,230,255,.06)";
      g.fillRect(rnd() * 512, rnd() * 512, 30, 5);
    }
  });

// ------------------------------------------------------- for large maps only
// What is drawn of a town depends on where the lens is. Each of the ways to draw
// below that looks at that gives back a function for it, to be called with the
// place of the lens in every picture.

// How far the lens is from a square whose middle is x, z, at least.
const offSquare = (eye, x, z, half) =>
  hypot(max(0, abs(eye.x - x) - half), max(0, abs(eye.z - z) - half));
// The numbers in `list` by the square of the floor their place is in.
function bySquare(n, size, at) {
  const all = new Map();
  for (let i = 0; i < n; i++) {
    const [x, z] = at(i),
      a = floor(x / size),
      b = floor(z / size),
      key = a + "," + b;
    let q = all.get(key);
    if (!q)
      all.set(key, (q = { x: (a + 0.5) * size, z: (b + 0.5) * size, of: [] }));
    q.of.push(i);
  }
  return [...all.values()];
}

// Collects quads as four corners, UV repeats and a tint.
export class Quads {
  constructor() {
    this.p = [];
    this.uv = [];
    this.c = [];
    this.home = null; // see `afar` in facade.js
    this.h = [];
  }
  add(a, b, c, d, u = 1, v = 1, tint = 0xffffff, dim = 1, u0 = 0, v0 = 0) {
    this.p.push(...a, ...b, ...c, ...a, ...c, ...d);
    this.uv.push(u0, v0, u, v0, u, v, u0, v0, u, v, u0, v);
    const k = new T.Color(tint),
      lo = k.clone().multiplyScalar(dim);
    for (const q of [lo, lo, k, lo, k, k]) this.c.push(q.r, q.g, q.b);
    if (this.home) for (let i = 0; i < 6; i++) this.h.push(...this.home);
  }
  // Four outer sides of an axis-aligned block, `out` metres off its faces.
  sides(b, y0, y1, out, scale, tall, tint, dim = 1) {
    const x0 = b.x - b.hx - out,
      x1 = b.x + b.hx + out,
      z0 = b.z - b.hz - out,
      z1 = b.z + b.hz + out,
      shade = (k) => new T.Color(tint).multiplyScalar(k).getHex();
    const go = (a, c, k) =>
      this.add(
        [a[0], y0, a[1]],
        [c[0], y0, c[1]],
        [c[0], y1, c[1]],
        [a[0], y1, a[1]],
        max(1, round(hypot(c[0] - a[0], c[1] - a[1]) / scale)),
        (y1 - y0) / tall,
        shade(k),
        dim,
      );
    go([x0, z1], [x1, z1], 0.82);
    go([x1, z0], [x0, z0], 1);
    go([x1, z1], [x1, z0], 0.92);
    go([x0, z0], [x0, z1], 0.72);
  }
  mesh(scene, material) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3));
    if (this.h.length)
      g.setAttribute("home", new T.Float32BufferAttribute(this.h, 2));
    g.computeVertexNormals();
    material.vertexColors = true;
    const m = new T.Mesh(g, material);
    scene.add(m);
    return m;
  }
  // All in one call, but cut into squares: only those in the picture are drawn,
  // and none that is further off than `reach` metres.
  squares(scene, material, reach = 1e9) {
    const n = this.p.length / 18;
    if (!n) return () => {};
    const { p, uv, c, h } = this,
      cells = bySquare(n, CELL, (i) => [
        (p[i * 18] + p[i * 18 + 6]) / 2,
        (p[i * 18 + 2] + p[i * 18 + 8]) / 2,
      ]),
      batch = new T.BatchedMesh(cells.length, n * 6, 0, material);
    for (const q of cells) {
      const g = new T.BufferGeometry(),
        take = (name, from, size) => {
          const to = new Float32Array(q.of.length * 6 * size);
          q.of.forEach((i, k) => {
            for (let a = 0; a < 6 * size; a++)
              to[k * 6 * size + a] = from[i * 6 * size + a];
          });
          g.setAttribute(name, new T.BufferAttribute(to, size));
        };
      take("position", p, 3);
      take("uv", uv, 2);
      take("color", c, 3);
      if (h.length) take("home", h, 2);
      q.id = batch.addInstance(batch.addGeometry(g));
      batch.setMatrixAt(q.id, new T.Matrix4());
      q.of = null;
    }
    this.p = this.uv = this.c = this.h = null; // it is on its way to the chip
    material.vertexColors = true;
    batch.sortObjects = false;
    batch.frustumCulled = false; // each square is looked at by itself
    scene.add(batch);
    return (eye) => {
      for (const q of cells)
        batch.setVisibleAt(q.id, offSquare(eye, q.x, q.z, CELL / 2) < reach);
    };
  }
}
// Metres to the side of a square of `cells`, for the town.
export const CELL = 92;
const WIDE = 120, // the same for cubes
  SIGHT = 200, // a cube is drawn up to so many times its size
  REACH = 680, // and a square no further than this: the lens sees 720 metres
  STIR = 6; // metres the lens goes until what is round it is looked up again
// Collects tinted cubes for one instanced mesh.
export class Cubes {
  constructor() {
    this.m = [];
    this.c = [];
  }
  add(color, x, y, z, w, h, d, rot) {
    this.m.push(
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        rot ? rot.clone() : new T.Quaternion(),
        new T.Vector3(w, h, d),
      ),
    );
    this.c.push(new T.Color(color));
  }
  // Takes out the cubes that `test` picks by where their middle is, and how wide.
  split(test) {
    const out = new Cubes(),
      { m, c } = this;
    this.m = [];
    this.c = [];
    m.forEach((q, i) => {
      const [x, y, z] = q.elements.slice(12),
        to = test(x, y, z, hypot(...q.elements.slice(0, 3))) ? out : this;
      to.m.push(q);
      to.c.push(c[i]);
    });
    return out;
  }
  // The same in squares of `cell` metres, so that what is off the screen is not
  // drawn. For maps too large to be drawn whole.
  cells(cell) {
    if (!cell) return [this];
    const all = new Map();
    this.m.forEach((m, i) => {
      const e = m.elements,
        key = Math.floor(e[12] / cell) + "," + Math.floor(e[14] / cell);
      if (!all.has(key)) all.set(key, new Cubes());
      const to = all.get(key);
      to.m.push(m);
      to.c.push(this.c[i]);
    });
    return [...all.values()];
  }
  mesh(scene, material, geometry = new T.BoxGeometry()) {
    const i = new T.InstancedMesh(geometry, material, this.m.length);
    this.m.forEach((m, k) => {
      i.setMatrixAt(k, m);
      i.setColorAt(k, this.c[k]);
    });
    i.computeBoundingSphere();
    scene.add(i);
    return i;
  }
  // In squares, and of each square only what is large enough to be made out from
  // where the lens is.
  squares(scene, material, geometry = new T.BoxGeometry()) {
    const size = this.m.map((m) => {
        const e = m.elements,
          [, b, c] = [0, 4, 8]
            .map((k) => hypot(e[k], e[k + 1], e[k + 2]))
            .sort((a, b) => a - b);
        return sqrt(b * c);
      }),
      cells = bySquare(this.m.length, WIDE, (i) => [
        this.m[i].elements[12],
        this.m[i].elements[14],
      ]).map(({ x, z, of }) => {
        of.sort((a, b) => size[b] - size[a]);
        const to = new Cubes();
        for (const i of of) (to.m.push(this.m[i]), to.c.push(this.c[i]));
        return {
          x,
          z,
          mesh: to.mesh(scene, material, geometry),
          // From here on a cube is too small, in the order of the cubes.
          until: Float32Array.from(of, (i) => min(REACH, size[i] * SIGHT)),
        };
      });
    this.m = [];
    this.c = [];
    return (eye) => {
      for (const { x, z, mesh, until } of cells) {
        const d = offSquare(eye, x, z, WIDE / 2);
        let a = 0,
          b = until.length;
        while (a < b) {
          const k = (a + b) >> 1;
          if (until[k] > d) a = k + 1;
          else b = k;
        }
        mesh.count = a;
        mesh.visible = a > 0;
      }
    };
  }
  // Only those up to `reach` metres round the lens, in one call or, if there is
  // a simpler shape for those further off than `from`, in two.
  around(scene, material, reach, geometry, simple = null, from = reach) {
    const n = this.m.length,
      at = new Float32Array(n * 16),
      tint = new Float32Array(n * 3),
      kinds = [[geometry, 0, simple ? from : reach]];
    if (simple) kinds.push([simple, from, reach]);
    this.m.forEach((m, i) => m.toArray(at, i * 16));
    this.c.forEach((c, i) => c.toArray(tint, i * 3));
    this.m = [];
    this.c = [];
    const meshes = kinds.map(([g, a, b]) => {
      const mesh = new T.InstancedMesh(g, material, n);
      mesh.instanceColor = new T.InstancedBufferAttribute(
        new Float32Array(n * 3),
        3,
      );
      for (const q of [mesh.instanceMatrix, mesh.instanceColor])
        q.setUsage(T.DynamicDrawUsage);
      mesh.count = 0;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return { mesh, a, b };
    });
    let x = 1e9,
      z = 1e9;
    return (eye) => {
      if (hypot(eye.x - x, eye.z - z) < STIR) return;
      ((x = eye.x), (z = eye.z));
      for (const q of meshes) q.mesh.count = 0;
      for (let i = 0; i < n; i++) {
        const d = hypot(at[i * 16 + 12] - x, at[i * 16 + 14] - z);
        for (const { mesh, a, b } of meshes)
          if (d >= a && d < b) {
            const k = mesh.count++,
              M = mesh.instanceMatrix.array,
              C = mesh.instanceColor.array;
            for (let e = 0; e < 16; e++) M[k * 16 + e] = at[i * 16 + e];
            for (let e = 0; e < 3; e++) C[k * 3 + e] = tint[i * 3 + e];
          }
      }
      for (const { mesh } of meshes) {
        mesh.visible = mesh.count > 0;
        for (const [b, size] of [
          [mesh.instanceMatrix, 16],
          [mesh.instanceColor, 3],
        ]) {
          b.clearUpdateRanges();
          b.addUpdateRange(0, mesh.count * size);
          b.needsUpdate = true;
        }
      }
    };
  }
}
export const glow = (o) =>
  new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    fog: false,
    ...o,
  });

// A square plan of the floor, `half` metres from its middle to its edge. `draw`
// gets a pen that works in metres.
export const floorPlan = (draw, S = 3072, half = LIMIT) =>
  paint(
    S,
    S,
    (g) => {
      const k = S / (half * 2),
        X = (v) => (v + half) * k;
      draw({
        g,
        S,
        k,
        X,
        fill(color) {
          g.fillStyle = color;
          g.fillRect(0, 0, S, S);
        },
        rect(color, x0, x1, z0, z1) {
          g.fillStyle = color;
          g.fillRect(X(x0), X(z0), (x1 - x0) * k, (z1 - z0) * k);
        },
        line(color, width, x0, z0, x1, z1, dash) {
          g.strokeStyle = color;
          g.lineWidth = width * k;
          g.setLineDash(dash ? [dash * k, dash * k] : []);
          g.beginPath();
          g.moveTo(X(x0), X(z0));
          g.lineTo(X(x1), X(z1));
          g.stroke();
          g.setLineDash([]);
        },
        disc(color, x, z, r) {
          g.fillStyle = color;
          g.beginPath();
          g.arc(X(x), X(z), r * k, 0, 7);
          g.fill();
        },
        speckle(n, a, b, w = 9, h = 5) {
          for (let i = 0; i < n; i++) {
            g.fillStyle = rnd() < 0.5 ? a : b;
            g.fillRect(rnd() * S, rnd() * S, 3 + rnd() * w, 2 + rnd() * h);
          }
        },
        // Upright from the south, where matches start.
        text(s, x, z, size, color, edge) {
          g.save();
          g.translate(X(x), X(z));
          g.rotate(Math.PI);
          g.font = `italic 900 ${size * k}px ` + FONT;
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.lineJoin = "round";
          g.lineWidth = size * 0.15 * k;
          g.strokeStyle = edge;
          g.strokeText(s, 0, 0);
          g.fillStyle = color;
          g.fillText(s, 0, 0);
          g.restore();
        },
      });
    },
    false,
  );
