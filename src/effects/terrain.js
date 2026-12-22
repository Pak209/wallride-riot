// Draws the gameplay terrain in core/world.js. The shapes come from that data,
// so art can change freely here as long as it stays aligned with it.
import * as T from "three";
import {
  boxes,
  rails,
  wedges,
  baseAt,
  APRON,
  BANK,
  LIMIT,
} from "../core/world.js";
const INK = 0x19182c,
  CREAM = 0xffefcc,
  GOLD = 0xffbb19,
  CLAY = 0xb9583c,
  TEAL = 0x1f8f9c,
  SAND = 0xd98f63;

function paint(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"));
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// Chevrons mark every wall made for riding.
const rideWall = () =>
  paint(512, 256, (g) => {
    g.fillStyle = "#1f2a4d";
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#ffbb19";
    for (let x = -40; x < 560; x += 128) {
      g.beginPath();
      g.moveTo(x, 60);
      g.lineTo(x + 44, 60);
      g.lineTo(x + 90, 128);
      g.lineTo(x + 44, 196);
      g.lineTo(x, 196);
      g.lineTo(x + 46, 128);
      g.fill();
    }
    g.fillStyle = "#ffefcc";
    g.fillRect(0, 0, 512, 14);
    g.fillRect(0, 242, 512, 14);
  });
// Arrows point up the ramp.
const rampTop = () =>
  paint(256, 256, (g) => {
    g.fillStyle = "#e84222";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#ffefcc";
    g.beginPath();
    g.moveTo(128, 60);
    g.lineTo(208, 140);
    g.lineTo(208, 190);
    g.lineTo(128, 110);
    g.lineTo(48, 190);
    g.lineTo(48, 140);
    g.fill();
    g.fillStyle = "#ffbb19";
    g.fillRect(0, 0, 10, 256);
    g.fillRect(246, 0, 10, 256);
  });
const roofTop = () =>
  paint(512, 768, (g) => {
    g.fillStyle = "#c9694a";
    g.fillRect(0, 0, 512, 768);
    g.strokeStyle = "#ffefcc";
    g.lineWidth = 12;
    g.strokeRect(30, 30, 452, 708);
    g.beginPath();
    g.arc(256, 384, 120, 0, 7);
    g.stroke();
    g.fillStyle = "#19182c";
    g.font = "italic 900 120px sans-serif";
    g.textAlign = "center";
    g.fillText("RIOT", 250, 425);
  });

// Builds a mesh from quads given as four corners plus UV repeats.
class Quads {
  constructor() {
    this.p = [];
    this.uv = [];
    this.c = [];
  }
  add(a, b, c, d, u = 1, v = 1, color = 0xffffff) {
    this.p.push(...a, ...b, ...c, ...a, ...c, ...d);
    this.uv.push(0, 0, u, 0, u, v, 0, 0, u, v, 0, v);
    const k = new T.Color(color);
    for (let i = 0; i < 6; i++) this.c.push(k.r, k.g, k.b);
  }
  mesh(scene, material) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(g, material);
    scene.add(m);
    return m;
  }
}

export function buildTerrain(scene) {
  const walls = new Quads(),
    ramps = new Quads(),
    roofs = new Quads(),
    slopes = new Quads();
  const two = T.DoubleSide;

  // Perimeter banks: concentric bands, mitred at the corners.
  const bands = [CLAY, CLAY, CLAY, SAND, SAND, SAND, CREAM, SAND, SAND, GOLD];
  const N = bands.length;
  for (let k = 0; k < N; k++) {
    const d0 = BANK.from + ((LIMIT + 0.5 - BANK.from) * k) / N,
      d1 = BANK.from + ((LIMIT + 0.5 - BANK.from) * (k + 1)) / N;
    const h0 = baseAt(d0, 0) + 0.015,
      h1 = baseAt(d1, 0) + 0.015;
    for (let s = 0; s < 4; s++) {
      const at = (u, d, h) =>
        [
          [u, h, d],
          [d, h, -u],
          [-u, h, -d],
          [-d, h, u],
        ][s];
      slopes.add(
        at(-d0, d0, h0),
        at(d0, d0, h0),
        at(d1, d1, h1),
        at(-d1, d1, h1),
        1,
        1,
        bands[k],
      );
    }
  }
  // Aprons against the rooftops' inner faces.
  const A = APRON,
    AX = 5,
    AZ = 16;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (let i = 0; i < AX; i++)
        for (let j = 0; j < AZ; j++) {
          const at = (a, b) => {
            const x = A.from + ((A.to - A.from) * a) / AX,
              z = A.z0 + ((A.z1 - A.z0) * b) / AZ;
            return [sx * x, baseAt(x, z) + 0.012, sz * z];
          };
          slopes.add(
            at(i, j),
            at(i + 1, j),
            at(i + 1, j + 1),
            at(i, j + 1),
            1,
            1,
            i === AX - 1 ? CREAM : i % 2 ? SAND : CLAY,
          );
        }

  const cubes = { ink: [], trim: [], deck: [], teal: [] };
  const put = (list, x, y, z, w, h, d, rot) =>
    list.push(
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        rot ? rot.clone() : new T.Quaternion(),
        new T.Vector3(w, h, d),
      ),
    );
  for (const b of boxes) {
    const body =
      b.kind === "slab"
        ? cubes.ink
        : b.kind === "roof"
          ? cubes.teal
          : cubes.deck;
    put(body, b.x, b.top / 2, b.z, b.hx * 2, b.top, b.hz * 2);
    // Trim runs round the edge so the top stays visible.
    for (const s of [-1, 1]) {
      const y = b.top - 0.05;
      put(cubes.trim, b.x + s * b.hx, y, b.z, 0.14, 0.14, b.hz * 2 + 0.14);
      put(cubes.trim, b.x, y, b.z + s * b.hz, b.hx * 2 + 0.14, 0.14, 0.14);
    }
    // Ride markings on each long or exposed face.
    const y0 = 0.25,
      y1 = b.top - 0.25;
    for (const s of [-1, 1]) {
      const x = b.x + s * (b.hx + 0.02),
        z = b.z + s * (b.hz + 0.02);
      if (b.hz > 1.5)
        walls.add(
          [x, y0, b.z + s * b.hz],
          [x, y0, b.z - s * b.hz],
          [x, y1, b.z - s * b.hz],
          [x, y1, b.z + s * b.hz],
          b.hz / 3,
          1,
        );
      if (b.hx > 1.5)
        walls.add(
          [b.x - s * b.hx, y0, z],
          [b.x + s * b.hx, y0, z],
          [b.x + s * b.hx, y1, z],
          [b.x - s * b.hx, y1, z],
          b.hx / 3,
          1,
        );
    }
    if (b.kind !== "slab") {
      const y = b.top + 0.015,
        w = b.hx - 0.1,
        d = b.hz - 0.1;
      if (b.kind === "roof")
        roofs.add(
          [b.x - w, y, b.z + d],
          [b.x + w, y, b.z + d],
          [b.x + w, y, b.z - d],
          [b.x - w, y, b.z - d],
        );
    }
  }
  for (const w of wedges) {
    const lo = w.z - w.s * w.hz,
      hi = w.z + w.s * w.hz,
      l = w.x - w.hx,
      r = w.x + w.hx,
      e = 0.02;
    ramps.add(
      [l, e, lo],
      [r, e, lo],
      [r, w.top + e, hi],
      [l, w.top + e, hi],
      Math.round((w.hx * 2) / 3),
      Math.round((w.hz * 2) / 3),
    );
    for (const x of [l, r]) {
      // The chevrons shrink with the ramp, so the wedge reads as one arrow.
      const i = walls.p.length / 3;
      walls.add(
        [x, 0, lo],
        [x, 0, hi],
        [x, w.top, hi],
        [x, 0, lo],
        w.hz / 3,
        1,
      );
      walls.uv.splice(i * 2 + 6, 6, 0, 0, 0, 0, 0, 0);
    }
    const len = Math.hypot(w.top, w.hz * 2),
      tilt = new T.Quaternion().setFromAxisAngle(
        new T.Vector3(1, 0, 0),
        -w.s * Math.atan2(w.top, w.hz * 2),
      );
    for (const x of [l, r])
      put(cubes.trim, x, w.top / 2, w.z, 0.12, 0.12, len, tilt);
  }

  const up = new T.Vector3(0, 0, 1),
    q = new T.Quaternion(),
    d = new T.Vector3();
  for (const r of rails) {
    if (r.kind === "street") continue; // drawn by art.js
    d.set(r.dx, r.dy, r.dz);
    q.setFromUnitVectors(up, d);
    const x = (r.ax + r.bx) / 2,
      y = (r.ay + r.by) / 2,
      z = (r.az + r.bz) / 2;
    const thin = r.kind === "cable" ? 0.12 : 0.18;
    put(cubes.trim, x, y - 0.03, z, thin, 0.1, r.len, q);
    if (r.kind === "coping") continue;
    if (r.kind !== "cable")
      put(cubes.ink, x, y - 0.12, z, 0.12, 0.14, r.len, q);
    if (r.kind === "line")
      for (const k of [0.3, 0.7]) {
        const h = r.ay + r.dy * r.len * k;
        put(
          cubes.ink,
          r.ax + r.dx * r.len * k,
          h / 2 - 0.1,
          r.az + r.dz * r.len * k,
          0.16,
          h - 0.2,
          0.16,
        );
      }
    if (r.kind === "cable") {
      // Pennants make the thin line readable from the court.
      for (let k = 1; k < 9; k++) {
        const s = (r.len * k) / 9;
        put(
          k % 2 ? cubes.deck : cubes.teal,
          r.ax + r.dx * s,
          r.ay + r.dy * s - 0.33,
          r.az,
          0.5,
          0.42,
          0.03,
        );
      }
    }
  }

  slopes.mesh(
    scene,
    new T.MeshStandardMaterial({ vertexColors: true, side: two }),
  );
  ramps.mesh(scene, new T.MeshStandardMaterial({ map: rampTop(), side: two }));
  roofs.mesh(scene, new T.MeshStandardMaterial({ map: roofTop() }));
  walls.mesh(scene, new T.MeshBasicMaterial({ map: rideWall(), side: two }));
  const cube = new T.BoxGeometry();
  for (const [list, color] of [
    [cubes.ink, INK],
    [cubes.trim, GOLD],
    [cubes.deck, CLAY],
    [cubes.teal, TEAL],
  ]) {
    const i = new T.InstancedMesh(
      cube,
      new T.MeshStandardMaterial({ color }),
      list.length,
    );
    list.forEach((m, k) => i.setMatrixAt(k, m));
    i.computeBoundingSphere();
    scene.add(i);
  }
}
