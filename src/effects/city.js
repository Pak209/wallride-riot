// Draws the night district from the collision data in core/world.js, so art can
// change freely here as long as it stays aligned with it. Everything static is
// merged or instanced: the whole city costs about twenty draw calls.
import * as T from "three";
import {
  boxes,
  rails,
  wedges,
  pads,
  tags,
  gates,
  baseAt,
  BANK,
  LIMIT,
  PERIMETER_TOP,
} from "../core/world.js";
import { RACE } from "../core/config.js";
const { abs, sin, cos, max, min, PI, round, hypot, atan2 } = Math;
const INK = 0x17132b,
  CREAM = 0xffefcc,
  GOLD = 0xffbb19,
  HOT = 0xff2f7d,
  CYAN = 0x19e3f2,
  VIOLET = 0x9a5cff,
  LIME = 0xb6ff3c;
const NEON = [GOLD, CYAN, HOT, VIOLET];
const FONT = "race, 'Arial Black', Impact, sans-serif";

function paint(w, h, draw, repeat = true) {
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
const css = (c) => "#" + c.toString(16).padStart(6, "0");
// Small repeatable random numbers, so the city looks the same every time.
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Two storeys of windows, 8 m wide and 8 m tall per repeat.
const facade = (wall, trim, lit) =>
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
const chevrons = () =>
  paint(512, 128, (g) => {
    g.fillStyle = "#1b1740";
    g.fillRect(0, 0, 512, 128);
    for (let x = 0; x < 512; x += 64) {
      g.fillStyle = x % 128 ? "#ff2f7d" : "#ffbb19";
      g.beginPath();
      g.moveTo(x, 24);
      g.lineTo(x + 24, 24);
      g.lineTo(x + 48, 64);
      g.lineTo(x + 24, 104);
      g.lineTo(x, 104);
      g.lineTo(x + 24, 64);
      g.fill();
    }
    g.fillStyle = "#ffefcc";
    g.fillRect(0, 0, 512, 9);
    g.fillRect(0, 119, 512, 9);
  });
const roadUp = () =>
  paint(256, 256, (g) => {
    g.fillStyle = "#3a3358";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#ffbb19";
    g.beginPath();
    g.moveTo(128, 50);
    g.lineTo(206, 128);
    g.lineTo(206, 182);
    g.lineTo(128, 104);
    g.lineTo(50, 182);
    g.lineTo(50, 128);
    g.fill();
    g.fillStyle = "#19e3f2";
    g.fillRect(0, 0, 8, 256);
    g.fillRect(248, 0, 8, 256);
  });
// Two rows of four signs.
const SIGNS = [
  "RIOT",
  "NIGHT LINE",
  "KICK HOUSE",
  "NOODLES",
  "ROLL 24H",
  "SKY DOJO",
  "CROWN",
  "WHEELS",
];
const signs = () =>
  paint(
    2048,
    512,
    (g) => {
      SIGNS.forEach((s, i) => {
        const x = (i % 4) * 512,
          y = i < 4 ? 0 : 256,
          c = css(NEON[(i * 3 + 1) % 4]);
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
const banner = () =>
  paint(2048, 256, (g) => {
    const k = g.createLinearGradient(0, 0, 2048, 0);
    ["#5a2a86", "#b52a6e", "#e8543a", "#b52a6e", "#5a2a86"].forEach((c, i) =>
      k.addColorStop(i / 4, c),
    );
    g.fillStyle = k;
    g.fillRect(0, 0, 2048, 256);
    // Spray-paint blobs and drips under the lettering.
    for (let i = 0; i < 46; i++) {
      const x = rnd() * 2048,
        y = 40 + rnd() * 190,
        r = 14 + rnd() * 46;
      g.fillStyle = css(NEON[(rnd() * 4) | 0]) + "66";
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
      g.fillRect(x - 3, y, 6, r + rnd() * 70);
    }
    g.font = "italic 900 170px " + FONT;
    g.textBaseline = "middle";
    g.lineJoin = "round";
    [
      ["WALLRIDE", 60],
      ["RIOT", 1130],
      ["///", 1720],
    ].forEach(([s, x]) => {
      g.strokeStyle = "#17132b";
      g.lineWidth = 34;
      g.strokeText(s, x, 134);
      g.fillStyle = "#ffefcc";
      g.fillText(s, x, 134);
    });
  });
// The street plan: asphalt, lanes, crossings, pavements and the plaza mural.
const streetPlan = () =>
  paint(
    2048,
    2048,
    (g, S) => {
      const k = S / (LIMIT * 2),
        X = (x) => (x + LIMIT) * k,
        rect = (x0, x1, z0, z1) =>
          g.fillRect(X(x0), X(z0), (x1 - x0) * k, (z1 - z0) * k);
      g.fillStyle = "#4b4270";
      g.fillRect(0, 0, S, S);
      for (let i = 0; i < 5200; i++) {
        g.fillStyle =
          rnd() < 0.5 ? "rgba(255,220,255,.05)" : "rgba(10,5,30,.09)";
        g.fillRect(rnd() * S, rnd() * S, 3 + rnd() * 9, 2 + rnd() * 5);
      }
      // Pavement round every block.
      for (const b of [...boxes, ...wedges]) {
        if (b.base || b.kind === "pillar") continue;
        const m = b.kind === "slab" || b.kind === "kicker" ? 0.6 : 1.3;
        g.fillStyle = "#8d7a9c";
        rect(b.x - b.hx - m, b.x + b.hx + m, b.z - b.hz - m, b.z + b.hz + m);
      }
      g.strokeStyle = "rgba(255,239,204,.8)";
      g.lineWidth = 0.18 * k;
      g.setLineDash([1.6 * k, 1.6 * k]);
      const line = (a, b, c, d) => {
        g.beginPath();
        g.moveTo(X(a), X(b));
        g.lineTo(X(c), X(d));
        g.stroke();
      };
      for (const z of [21.5, 40.6, -40.2]) line(-41, z, 41, z);
      for (const x of [-23.5, 24.5]) line(x, 20, x, 40);
      for (const x of [-22, 12.6, 28.5]) line(x, -40, x, -21);
      for (const x of [-33.2, 33.2]) line(x, -10, x, 12);
      g.setLineDash([]);
      // Crossings into the plaza.
      g.fillStyle = "#ffefcc";
      for (let i = -5; i <= 5; i++) {
        rect(i * 1.3 - 0.35, i * 1.3 + 0.35, 12.2, 13.6);
        rect(i * 1.3 - 0.35, i * 1.3 + 0.35, -17.4, -15.4);
      }
      // Plaza mural.
      const c = X(0),
        disc = (r, f) => {
          g.fillStyle = f;
          g.beginPath();
          g.arc(c, c, r * k, 0, 7);
          g.fill();
        };
      disc(12, "#2c2550");
      disc(11.6, "#e8543a");
      disc(10.9, "#ffbb19");
      disc(10.5, "#d8405f");
      for (let i = 0; i < 24; i++) {
        g.fillStyle = i % 2 ? "#c7355a" : "#e8543a";
        g.beginPath();
        g.moveTo(c, c);
        g.arc(c, c, 10.5 * k, (i * PI) / 12, ((i + 1) * PI) / 12);
        g.fill();
      }
      disc(5.6, "#2c2550");
      disc(5.2, "#ffefcc");
      disc(4.8, "#5a2a86");
      g.save();
      g.translate(c, c);
      g.rotate(PI); // reads upright from the south, where matches start
      g.font = `italic 900 ${3.4 * k}px ` + FONT;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.lineWidth = 0.5 * k;
      g.strokeStyle = "#17132b";
      g.strokeText("RIOT", 0, 0);
      g.fillStyle = "#ffbb19";
      g.fillText("RIOT", 0, 0);
      g.restore();
    },
    false,
  );
const roofPlan = () =>
  paint(512, 512, (g) => {
    g.fillStyle = "#6a5c8c";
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

// Collects quads as four corners, UV repeats and a tint.
class Quads {
  constructor() {
    this.p = [];
    this.uv = [];
    this.c = [];
  }
  add(a, b, c, d, u = 1, v = 1, tint = 0xffffff, dim = 1, u0 = 0, v0 = 0) {
    this.p.push(...a, ...b, ...c, ...a, ...c, ...d);
    this.uv.push(u0, v0, u, v0, u, v, u0, v0, u, v, u0, v);
    const k = new T.Color(tint),
      lo = k.clone().multiplyScalar(dim);
    for (const q of [lo, lo, k, lo, k, k]) this.c.push(q.r, q.g, q.b);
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
    g.computeVertexNormals();
    material.vertexColors = true;
    const m = new T.Mesh(g, material);
    scene.add(m);
    return m;
  }
}
// Collects tinted cubes for one instanced mesh.
class Cubes {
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
}
const glow = (o) =>
  new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    fog: false,
    ...o,
  });

function sky(scene) {
  scene.background = new T.Color(0x2a1a52);
  scene.fog = new T.Fog(0x6b3b7d, 60, 190);
  const g = new T.SphereGeometry(230, 32, 24),
    c = [],
    stops = [
      [-1, 0x7a3a78],
      [0, 0xff8a5c],
      [0.1, 0xf2557e],
      [0.24, 0x8a3a94],
      [0.5, 0x3c2570],
      [1, 0x1a1440],
    ].map(([h, k]) => [h, new T.Color(k)]),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i) / 230;
    let k = 0;
    while (k < stops.length - 2 && h > stops[k + 1][0]) k++;
    const [a, ca] = stops[k],
      [b, cb] = stops[k + 1],
      q = ca.clone().lerp(cb, min(1, max(0, (h - a) / (b - a))));
    c.push(q.r, q.g, q.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  scene.add(
    new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.BackSide,
        fog: false,
        depthWrite: false,
      }),
    ),
  );
  const s = [];
  for (let i = 0; i < 420; i++) {
    const a = rnd() * PI * 2,
      e = 0.28 + rnd() * 1.2;
    s.push(220 * cos(e) * sin(a), 220 * sin(e), 220 * cos(e) * cos(a));
  }
  const pts = new T.BufferGeometry();
  pts.setAttribute("position", new T.Float32BufferAttribute(s, 3));
  scene.add(
    new T.Points(
      pts,
      new T.PointsMaterial({
        color: 0xffe9ff,
        size: 2,
        sizeAttenuation: false,
        fog: false,
      }),
    ),
  );
  // One huge moon behind the tower: north is always readable.
  const moon = new T.Mesh(
    new T.CircleGeometry(1, 48),
    new T.MeshBasicMaterial({
      fog: false,
      map: paint(256, 256, (g) => {
        g.fillStyle = "#ffe9c2";
        g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 14; i++) {
          g.fillStyle = "rgba(240,170,130,.35)";
          g.beginPath();
          g.arc(rnd() * 256, rnd() * 256, 8 + rnd() * 26, 0, 7);
          g.fill();
        }
      }),
    }),
  );
  moon.scale.setScalar(34);
  moon.position.set(-38, 74, 200);
  moon.lookAt(0, 0, 0);
  const halo = new T.Mesh(
    new T.RingGeometry(1, 1.5, 48),
    glow({ color: 0xff9a6a, opacity: 0.22 }),
  );
  halo.scale.setScalar(34);
  halo.position.copy(moon.position);
  halo.lookAt(0, 0, 0);
  scene.add(moon, halo);
}

export function buildCity(scene) {
  sky(scene);
  const ride = new Quads(),
    ramps = new Quads(),
    roofs = new Quads(),
    banks = new Quads(),
    board = new Quads(),
    ads = new Quads(),
    walls = [0, 1, 2, 3].map(() => new Quads()),
    solid = new Cubes(),
    neon = new Cubes(),
    pools = new Cubes();
  const ROOF = [0x9d7fc4, 0x7fa3c9, 0xc98aa0, 0xb79a7a];
  const sign = (i, a, b, y0, y1) => {
    const u = (i % 4) / 4,
      v = i < 4 ? 0.5 : 0;
    ads.add(
      [a[0], y0, a[1]],
      [b[0], y0, b[1]],
      [b[0], y1, b[1]],
      [a[0], y1, a[1]],
      u + 0.25,
      v + 0.5,
      0xffffff,
      1,
      u,
      v,
    );
  };
  const edges = (b, y, color, t = 0.13) => {
    for (const s of [-1, 1]) {
      neon.add(color, b.x + s * b.hx, y, b.z, t, t, b.hz * 2 + t);
      neon.add(color, b.x, y, b.z + s * b.hz, b.hx * 2 + t, t, t);
    }
  };

  // ------------------------------------------------------------- buildings
  boxes.forEach((b, i) => {
    const tint = NEON[i % 4];
    if (b.kind === "pillar") {
      solid.add(0x57497d, b.x, b.top / 2, b.z, b.hx * 2, b.top, b.hz * 2);
      neon.add(CYAN, b.x, 2.4, b.z, b.hx * 2 + 0.06, 0.12, b.hz * 2 + 0.06);
      return;
    }
    if (b.kind === "overpass" || b.kind === "pier") {
      solid.add(
        0x4a3f6e,
        b.x,
        (b.top + b.base) / 2,
        b.z,
        b.hx * 2,
        b.top - b.base,
        b.hz * 2,
      );
      return;
    }
    if (b.kind === "slab" || b.kind === "billboard") {
      solid.add(
        INK,
        b.x,
        (b.top + b.base) / 2,
        b.z,
        b.hx * 2,
        b.top - b.base,
        b.hz * 2,
      );
      const y0 = b.base + 0.15,
        y1 = b.top - 0.15;
      for (const s of [-1, 1]) {
        const x = b.x + s * (b.hx + 0.02);
        ride.add(
          [x, y0, b.z + s * b.hz],
          [x, y0, b.z - s * b.hz],
          [x, y1, b.z - s * b.hz],
          [x, y1, b.z + s * b.hz],
          round(b.hz / 5),
          b.kind === "slab" ? 2 : 1,
          0xffffff,
        );
      }
      edges(b, b.top - 0.04, b.kind === "slab" ? GOLD : CYAN);
      if (b.base) {
        edges(b, b.base + 0.04, HOT);
        for (const s of [-1, 1])
          solid.add(
            INK,
            b.x,
            b.base / 2,
            b.z + s * (b.hz - 0.4),
            0.16,
            b.base,
            0.16,
          );
      }
      return;
    }
    // Real buildings: windows above, a painted band at riding height.
    walls[i % 4].sides(b, 0, b.top, 0.01, 8, 8, 0xffffff, 0.5);
    ride.sides(b, 0.9, min(2.5, b.top - 0.6), 0.05, 8, 1.6, 0xffffff);
    const y = b.top + 0.012;
    roofs.add(
      [b.x - b.hx, y, b.z + b.hz],
      [b.x + b.hx, y, b.z + b.hz],
      [b.x + b.hx, y, b.z - b.hz],
      [b.x - b.hx, y, b.z - b.hz],
      b.hx / 2,
      b.hz / 2,
      ROOF[i % 4],
    );
    edges(b, b.top - 0.04, tint, 0.16);
    // Signs sit flush above riding height on tall fronts.
    if (b.top > 5.5) {
      const w = min(b.hx * 0.8, 4),
        y1 = b.top - 0.5,
        y0 = max(3, y1 - w * 0.95);
      const zf = b.z - b.hz - 0.07,
        zb = b.z + b.hz + 0.07;
      sign(i % 8, [b.x + w, zf], [b.x - w, zf], y0, y1);
      sign((i + 3) % 8, [b.x - w, zb], [b.x + w, zb], y0, y1);
    }
  });
  // Overpass deck: lanes and a lit edge on both sides.
  roofs.add(
    [-30, 5.415, 19],
    [30, 5.415, 19],
    [30, 5.415, 14],
    [-30, 5.415, 14],
    15,
    1.25,
    0x8a7bb0,
  );
  for (let x = -27; x <= 27; x += 6)
    solid.add(GOLD, x, 5.42, 16.5, 2.6, 0.02, 0.16);
  for (const z of [13.97, 19.03]) neon.add(HOT, 0, 5.1, z, 60, 0.16, 0.06);
  for (let x = -24; x <= 24; x += 8)
    neon.add(0xbfe9ff, x, 4.77, 16.5, 2.4, 0.05, 0.3); // lights underneath

  // ------------------------------------------------------------- ramps
  for (const w of wedges) {
    const alongX = w.axis === "x",
      half = alongX ? w.hx : w.hz,
      side = alongX ? w.hz : w.hx,
      e = 0.02;
    // (along, across) in the ramp's own frame.
    const at = (l, c, y) =>
      alongX ? [w.x + l, y, w.z + c] : [w.x + c, y, w.z + l];
    const lo = -w.s * half,
      hi = w.s * half;
    ramps.add(
      at(lo, -side, e),
      at(lo, side, e),
      at(hi, side, w.top + e),
      at(hi, -side, w.top + e),
      max(1, round(side / 1.5)),
      max(1, round(half / 1.5)),
    );
    for (const c of [-side, side]) {
      const i = ride.p.length / 3;
      ride.add(
        at(lo, c, 0),
        at(hi, c, 0),
        at(hi, c, w.top),
        at(lo, c, 0),
        round(half / 3),
        1,
      );
      ride.uv.splice(i * 2 + 6, 6, 0, 0, 0, 0, 0, 0);
      const len = hypot(w.top, half * 2),
        tilt = new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 0, 1),
          new T.Vector3(
            alongX ? (w.s * half * 2) / len : 0,
            w.top / len,
            alongX ? 0 : (w.s * half * 2) / len,
          ),
        ),
        m = at(0, c, w.top / 2);
      neon.add(CYAN, m[0], m[1], m[2], 0.12, 0.12, len, tilt);
    }
  }

  // ------------------------------------------------------------- perimeter
  const N = 9,
    edge = LIMIT + 0.45;
  for (let k = 0; k < N; k++) {
    const d0 = BANK.from + ((edge - BANK.from) * k) / N,
      d1 = BANK.from + ((edge - BANK.from) * (k + 1)) / N,
      h0 = baseAt(d0, 0) + 0.015,
      h1 = baseAt(d1, 0) + 0.015;
    for (let s = 0; s < 4; s++) {
      const at = (u, d, h) =>
        [
          [u, h, d],
          [d, h, -u],
          [-u, h, -d],
          [-d, h, u],
        ][s];
      banks.add(
        at(-d0, d0, h0),
        at(d0, d0, h0),
        at(d1, d1, h1),
        at(-d1, d1, h1),
        1,
        1,
        k === N - 1 ? CYAN : k === 4 ? GOLD : k % 2 ? 0x6e5f98 : 0x7c6ca6,
      );
    }
  }
  const FAR = [0, 1, 2, 3].map(() => new Quads());
  for (let s = 0; s < 4; s++) {
    const at = (u, d) =>
      [
        [u, d],
        [d, -u],
        [-u, -d],
        [-d, u],
      ][s];
    for (let k = 0; k < 4; k++) {
      const a = at(edge - (k * edge) / 2, edge),
        b = at(edge - ((k + 1) * edge) / 2, edge);
      board.add(
        [a[0], 2.3, a[1]],
        [b[0], 2.3, b[1]],
        [b[0], PERIMETER_TOP, b[1]],
        [a[0], PERIMETER_TOP, a[1]],
      );
    }
    const c = at(0, edge),
      flat = s % 2 === 0;
    for (const [y, col] of [
      [PERIMETER_TOP, HOT],
      [PERIMETER_TOP + 1.4, 0x3b3160],
      [PERIMETER_TOP + 2.8, 0x3b3160],
    ])
      (y === PERIMETER_TOP ? neon : solid).add(
        col,
        c[0],
        y,
        c[1],
        flat ? edge * 2 : 0.12,
        0.12,
        flat ? 0.12 : edge * 2,
      );
    for (let u = -48; u <= 48; u += 8) {
      const q = at(u, edge);
      solid.add(0x3b3160, q[0], PERIMETER_TOP + 1.4, q[1], 0.12, 2.8, 0.12);
    }
    // Two rows of city behind the wall, taller at the back.
    for (let row = 0; row < 2; row++)
      for (let u = -76; u <= 76; u += row ? 15 : 11.5) {
        const w = (row ? 6.5 : 5) + rnd() * 1.4,
          h = (row ? 30 : 15) + rnd() * (row ? 26 : 15),
          q = at(u + rnd() * 2, row ? 82 : 61);
        const b = { x: q[0], z: q[1], hx: w, hz: w };
        const kind = (rnd() * 4) | 0;
        FAR[kind].sides(b, 0, h, 0, 8, 8, row ? 0x9a86c8 : 0xe8d4f0, 0.75);
        solid.add(0x2a2148, b.x, h + 0.3, b.z, w * 2 + 0.5, 0.6, w * 2 + 0.5);
        if (rnd() < 0.5)
          neon.add(
            NEON[(rnd() * 4) | 0],
            b.x,
            h + 0.1,
            b.z,
            w * 2 + 0.3,
            0.25,
            w * 2 + 0.3,
          );
        else {
          solid.add(0x2a2148, b.x, h + 2.4, b.z, 3, 3.4, 3);
          solid.add(0x2a2148, b.x + 2, h + 4, b.z, 0.2, 8, 0.2);
          neon.add(0xff3a3a, b.x + 2, h + 8, b.z, 0.5, 0.5, 0.5);
        }
      }
  }

  // ------------------------------------------------------------- rails
  const fwd = new T.Vector3(0, 0, 1),
    q = new T.Quaternion(),
    d = new T.Vector3();
  for (const r of rails) {
    d.set(r.dx, r.dy, r.dz);
    q.setFromUnitVectors(fwd, d);
    const at = (k) => [
      r.ax + (r.bx - r.ax) * k,
      r.ay + (r.by - r.ay) * k,
      r.az + (r.bz - r.az) * k,
    ];
    const [x, y, z] = at(0.5);
    const thin = r.kind === "cable" ? 0.11 : 0.16;
    neon.add(
      r.kind === "cable" ? LIME : GOLD,
      x,
      y - 0.03,
      z,
      thin,
      0.1,
      r.len,
      q,
    );
    if (r.kind === "street") {
      solid.add(INK, x, y - 0.14, z, 0.16, 0.14, r.len, q);
      for (let k = 0; k <= 6; k++) {
        const p = at(0.03 + (k * 0.94) / 6);
        solid.add(INK, p[0], p[1] / 2 - 0.05, p[2], 0.1, p[1], 0.1);
      }
    } else if (r.kind === "coping") {
      for (let k = 0; k <= 4; k++) {
        const p = at(0.02 + (k * 0.96) / 4);
        solid.add(INK, p[0], p[1] - 0.1, p[2], 0.08, 0.14, 0.08);
      }
    } else if (r.kind === "cable") {
      // Lanterns hang from the cables so they read from the plaza.
      const n = Math.floor(r.len / 2.6);
      for (let k = 1; k < n; k++) {
        const p = at(k / n);
        neon.add(
          [GOLD, HOT, CYAN][k % 3],
          p[0],
          p[1] - 0.45,
          p[2],
          0.3,
          0.42,
          0.3,
        );
      }
    }
  }

  // ------------------------------------------------------------- dressing
  // Lamps stand where nobody skates into them: hard against walls.
  for (const [x, z] of [
    [-22.5, 13.4],
    [22.5, 13.4],
    [-7, 25.6],
    [7, 25.6],
    [-20, -26.6],
    [13.6, -23.6],
    [-6, -29.6],
    [28.6, -21.6],
    [-24.5, 23.6],
    [25, 23.6],
    [35.6, -14.4],
    [-35.6, 10.4],
  ]) {
    solid.add(INK, x, 2.3, z, 0.12, 4.6, 0.12);
    neon.add(0xffe2a8, x, 4.7, z, 0.5, 0.26, 0.5);
    pools.add(0xff9d4a, x, 0.03, z, 4.6, 1, 4.6);
  }
  for (const x of [-20, 20]) pools.add(0xd83a86, x, 0.032, 0, 4, 1, 11);
  for (const x of [-16, 0, 16]) pools.add(0x59b8e8, x, 0.031, 16.5, 5, 1, 4);
  // Rooftop clutter hugs the edges furthest from the lines.
  for (const [x, y, z, w, h, l] of [
    [-37.2, 8.4, 25, 1.2, 1, 1.4],
    [37.2, 5, 37.2, 1.2, 1.1, 1.2],
    [5.2, 10, 38.2, 1.2, 1.2, 1.2],
    [-5.2, 10, 38.2, 1.2, 1.2, 1.2],
    [37.3, 9, -37.3, 1.1, 1.3, 1.1],
    [-36.3, 4.4, -37.3, 1.1, 1, 1.1],
  ]) {
    solid.add(0x8f82b5, x, y + h / 2, z, w, h, l);
    solid.add(0x2a2148, x, y + h + 0.04, z, w * 0.7, 0.08, l * 0.7);
  }

  // ------------------------------------------------------------- the crown
  const crown = new T.Group();
  crown.position.set(0, 23, 38.4);
  scene.add(crown);
  for (let k = 0; k < 3; k++) {
    const ring = new T.Mesh(
      new T.TorusGeometry(2.6 - k * 0.7, 0.13, 8, 36),
      new T.MeshBasicMaterial({ color: [GOLD, HOT, CYAN][k], fog: false }),
    );
    ring.rotation.x = k * 0.9;
    crown.add(ring);
  }
  solid.add(INK, 0, 18.5, 38.6, 0.35, 8, 0.35);
  const beam = new T.Mesh(
    new T.CylinderGeometry(1.4, 3.4, 60, 24, 1, true),
    glow({ color: 0xffb45c, opacity: 0.13 }),
  );
  beam.position.set(0, 52, 38.4);
  scene.add(beam);

  // A train circles behind the wall so the city is never still.
  const train = new T.Group(),
    cars = new Cubes(),
    lights = new Cubes();
  for (let k = 0; k < 4; k++) {
    cars.add(0xe9dcff, k * 11 - 16, 0, 0, 10.4, 2.8, 2.6);
    lights.add(0xffe2a0, k * 11 - 16, 0.35, 0, 9.4, 1, 2.7);
    lights.add(HOT, k * 11 - 16, -0.8, 0, 10.4, 0.2, 2.7);
  }
  cars.mesh(train, new T.MeshStandardMaterial());
  lights.mesh(train, new T.MeshBasicMaterial());
  scene.add(train);
  for (const s of [-1, 1]) {
    solid.add(0x2f2650, 0, 12.2, s * 53, 190, 0.7, 3.4);
    for (let x = -88; x <= 88; x += 16)
      solid.add(0x2f2650, x, 6, s * 53, 0.9, 12, 0.9);
  }

  // ------------------------------------------------------------- meshes
  const lit = ["#ffcf70", "#ff9d5c", "#ffb0a0", "#8fe6ff"];
  const maps = [
    facade("#a34a5e", "#e0787a", lit),
    facade("#4b4a92", "#7f8ad0", lit),
    facade("#8a5a86", "#d08ab4", lit),
    facade("#b5694c", "#f0a86c", lit),
  ];
  const two = T.DoubleSide;
  walls.forEach((w, i) =>
    w.mesh(scene, new T.MeshBasicMaterial({ map: maps[i], side: two })),
  );
  FAR.forEach((w, i) =>
    w.mesh(scene, new T.MeshBasicMaterial({ map: maps[i], side: two })),
  );
  ride.mesh(scene, new T.MeshBasicMaterial({ map: chevrons(), side: two }));
  ramps.mesh(scene, new T.MeshBasicMaterial({ map: roadUp(), side: two }));
  roofs.mesh(scene, new T.MeshBasicMaterial({ map: roofPlan(), side: two }));
  banks.mesh(scene, new T.MeshBasicMaterial({ side: two }));
  board.mesh(scene, new T.MeshBasicMaterial({ map: banner(), side: two }));
  ads.mesh(scene, new T.MeshBasicMaterial({ map: signs(), side: two }));
  solid.mesh(scene, new T.MeshStandardMaterial());
  neon.mesh(scene, new T.MeshBasicMaterial({ fog: false }));
  const disc = new T.CircleGeometry(1, 28).rotateX(-PI / 2);
  pools.mesh(
    scene,
    glow({
      opacity: 0.5,
      map: paint(
        128,
        128,
        (g) => {
          const k = g.createRadialGradient(64, 64, 4, 64, 64, 64);
          k.addColorStop(0, "#ffffff");
          k.addColorStop(1, "#000000");
          g.fillStyle = k;
          g.fillRect(0, 0, 128, 128);
        },
        false,
      ),
    }),
    disc,
  );
  const plan = streetPlan();
  plan.flipY = false;
  const floor = new T.Mesh(
    new T.PlaneGeometry(LIMIT * 2, LIMIT * 2).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ map: plan }),
  );
  // Match the canvas: +z runs down the picture.
  const uv = floor.geometry.attributes.uv,
    pos = floor.geometry.attributes.position;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(
      i,
      pos.getX(i) / (LIMIT * 2) + 0.5,
      pos.getZ(i) / (LIMIT * 2) + 0.5,
    );
  scene.add(floor);
  const ground = new T.Mesh(
    new T.PlaneGeometry(420, 420).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ color: 0x35295a }),
  );
  ground.position.y = -0.15;
  scene.add(ground);

  // ------------------------------------------------------------- live parts
  const padMap = paint(
    128,
    128,
    (g) => {
      g.fillStyle = "#0d3a4a";
      g.fillRect(0, 0, 128, 128);
      g.strokeStyle = "#19e3f2";
      g.lineWidth = 10;
      g.beginPath();
      g.arc(64, 64, 56, 0, 7);
      g.stroke();
      g.fillStyle = "#e8ffff";
      for (const y of [28, 56]) {
        g.beginPath();
        g.moveTo(64, y);
        g.lineTo(96, y + 32);
        g.lineTo(96, y + 46);
        g.lineTo(64, y + 16);
        g.lineTo(32, y + 46);
        g.lineTo(32, y + 32);
        g.fill();
      }
    },
    false,
  );
  const padDisc = new Cubes(),
    padBeam = new Cubes();
  for (const p of pads) {
    const turn = new T.Quaternion().setFromAxisAngle(
      new T.Vector3(0, 1, 0),
      atan2(p.vx, p.vz) + PI,
    );
    padDisc.add(
      0xffffff,
      p.x,
      p.y + 0.05,
      p.z,
      p.r * 1.15,
      1,
      p.r * 1.15,
      turn,
    );
    padBeam.add(CYAN, p.x, p.y + 1.6, p.z, p.r, 3.2, p.r);
  }
  padDisc.mesh(scene, new T.MeshBasicMaterial({ map: padMap }), disc);
  const tube = new T.CylinderGeometry(1, 0.85, 1, 20, 1, true),
    padGlow = glow({ opacity: 0.2 });
  padBeam.mesh(scene, padGlow, tube);

  const tagViews = tags.map((t) => {
    const g = new T.Group(),
      m = new T.MeshBasicMaterial({ color: CREAM, side: two, fog: false }),
      light = glow({ color: CREAM, opacity: 0.16 });
    g.position.set(t.x, t.y, t.z);
    if (t.kind === "wall")
      for (const s of [-1, 1]) {
        const r = new T.Mesh(new T.RingGeometry(0.85, 1.15, 5), m);
        r.position.x = s * 0.56;
        r.rotation.y = (s * PI) / 2;
        g.add(r);
      }
    else {
      const r = new T.Mesh(new T.RingGeometry(1.7, 2, 40).rotateX(-PI / 2), m);
      r.position.y = 0.05;
      g.add(r);
    }
    const star = new T.Mesh(new T.OctahedronGeometry(0.42), m);
    star.position.y = t.kind === "wall" ? 3.2 : 2.6;
    const b = new T.Mesh(
      new T.CylinderGeometry(0.5, 0.5, 26, 12, 1, true),
      light,
    );
    b.position.y = 13;
    g.add(star, b);
    scene.add(g);
    return { t, g, m, light, star };
  });
  const gate = new T.Group(),
    hoop = new T.Mesh(
      new T.TorusGeometry(RACE.radius * 0.72, 0.16, 8, 40),
      new T.MeshBasicMaterial({ color: LIME, fog: false }),
    ),
    post = new T.Mesh(
      new T.CylinderGeometry(0.7, 0.7, 60, 14, 1, true),
      glow({ color: LIME, opacity: 0.2 }),
    );
  post.position.y = 30;
  gate.add(hoop, post);
  scene.add(gate);

  // Called every drawn frame with the live match.
  return function update(sim, clock, practice, eye) {
    crown.rotation.y = clock * 0.6;
    padGlow.opacity = 0.16 + 0.08 * sin(clock * 6);
    const lap = (clock * 17) % 460;
    train.position.set(
      lap < 230 ? lap - 115 : 345 - lap,
      14.2,
      lap < 230 ? 53 : -53,
    );
    for (const v of tagViews) {
      const live = sim.goals && !practice;
      v.g.visible = !!live;
      if (!live) continue;
      const o = sim.goals.tags[v.t.id].owner,
        c = o ? o.c : CREAM;
      v.m.color.setHex(c);
      v.light.color.setHex(c);
      v.light.opacity = o ? 0.26 : 0.13;
      v.star.rotation.y = clock * 2;
    }
    gate.visible = !!practice;
    if (practice && sim.goals) {
      const n = gates[sim.goals.gate];
      gate.position.set(n.x, n.y, n.z);
      hoop.rotation.y = atan2(eye.x - n.x, eye.z - n.z);
      hoop.scale.setScalar(1 + 0.05 * sin(clock * 7));
    }
  };
}
