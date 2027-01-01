// The look of the Campus. Its layout is in src/maps/districts/campus.js; what a
// look is made of is told in index.js beside this. `Build` is for harborside.js too.
import * as T from "three";
import { box, rod, slab, limb, learn } from "../street.js";
import { Quads, paint, FONT, rnd, INK, CREAM, GOLD } from "../paint.js";
import { FACE, spot, sheet, say, fontOf } from "../town-parts.js";
import { TRACK, SHEDS } from "../../maps/districts/campus.js";
const { sin, cos, PI, hypot, floor, max, min, round, atan2, abs } = Math;

// ------------------------------------------------------------------ large shapes
// Gathers coloured shapes that are too large for the batch in street.js, which
// leaves things out from afar: towers, ships, slopes. Square by square one mesh,
// so that what is off the screen is not drawn.
export class Build {
  constructor(cell = 102) {
    this.cell = cell;
    this.cells = new Map();
  }
  at(x, z) {
    const key = floor(x / this.cell) + "," + floor(z / this.cell);
    if (!this.cells.has(key)) this.cells.set(key, { p: [], n: [], c: [] });
    return this.cells.get(key);
  }
  // Three or more corners, against the clock for whoever sees it.
  face(color, ...corners) {
    const [a, b, d] = corners,
      u = b.map((v, i) => v - a[i]),
      v = d.map((q, i) => q - a[i]),
      n = new T.Vector3(...u).cross(new T.Vector3(...v)).normalize(),
      c = new T.Color(color),
      to = this.home || this.at(a[0], a[2]);
    for (let i = 1; i < corners.length - 1; i++)
      for (const q of [a, corners[i], corners[i + 1]]) {
        to.p.push(...q);
        to.n.push(n.x, n.y, n.z);
        to.c.push(c.r, c.g, c.b);
      }
  }
  // Any shape of Three.js or of street.js.
  add(g, color, at = [0, 0, 0], turn = null, size = 1) {
    const q = turn?.isQuaternion
        ? turn
        : new T.Quaternion().setFromEuler(new T.Euler(...(turn || [0, 0, 0]))),
      m = new T.Matrix4().compose(
        new T.Vector3(...at),
        q,
        typeof size === "number"
          ? new T.Vector3(size, size, size)
          : new T.Vector3(...size),
      ),
      flat = new T.Matrix3().getNormalMatrix(m),
      P = g.attributes.position,
      N = g.attributes.normal,
      c = new T.Color(color),
      v = new T.Vector3(),
      to = this.home || this.at(at[0], at[2]),
      n = g.index ? g.index.count : P.count;
    for (let i = 0; i < n; i++) {
      const k = g.index ? g.index.getX(i) : i;
      v.fromBufferAttribute(P, k).applyMatrix4(m);
      to.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, k).applyMatrix3(flat).normalize();
      to.n.push(v.x, v.y, v.z);
      const s = v.y < -0.4 ? 0.6 : 1;
      to.c.push(c.r * s, c.g * s, c.b * s);
    }
    return this;
  }
  box(color, x, y, z, w, h, d, turn) {
    return this.add(CUBE, color, [x, y, z], turn, [w, h, d]);
  }
  block(b, color, grow = 0) {
    return this.box(
      color,
      b.x,
      (b.top + b.base) / 2,
      b.z,
      b.hx * 2 + grow,
      b.top - b.base,
      b.hz * 2 + grow,
    );
  }
  // A beam from one point to another.
  beam(color, a, b, w = 0.2, h = w) {
    const d = new T.Vector3(...b).sub(new T.Vector3(...a)),
      len = d.length();
    return this.box(
      color,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      w,
      h,
      len,
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 0, 1),
        d.normalize(),
      ),
    );
  }
  // A box against the side of a house, as `stick` in town-parts.js.
  on(f, color, u, y, off, w, h, d) {
    const [x, z] = spot(f, u, off);
    return this.box(color, x, y, z, f[2] ? w : d, h, f[2] ? d : w);
  }
  // A shape drawn in x and y, its middle at z = 0, put on a side.
  put(f, g, color, u, y, off) {
    const [x, z] = spot(f, u, off);
    return this.add(g, color, [x, y, z], [0, atan2(f[4], f[5]), 0]);
  }
  // The edge round a block's top.
  rim(b, color, h = 0.2, out = 0.06, y = b.top - h / 2) {
    for (const s of [-1, 1]) {
      this.box(color, b.x + s * b.hx, y, b.z, out * 2, h, (b.hz + out) * 2);
      this.box(color, b.x, y, b.z + s * b.hz, (b.hx - out) * 2, h, out * 2);
    }
  }
  // A ramp: its slope, two flanks and the back.
  ramp(w, top, flank, lift = 0.012) {
    const { point: q, side } = along(w),
      up = (color, ...c) => {
        // Turned over if it looks down.
        const [a, b, d] = c.map((p) => new T.Vector3(...p));
        const n = b.clone().sub(a).cross(d.clone().sub(a));
        this.face(color, ...(n.y < 0 ? c.reverse() : c));
      },
      out = (color, dir, ...c) => {
        const [a, b, d] = c.map((p) => new T.Vector3(...p));
        const n = b.clone().sub(a).cross(d.clone().sub(a));
        this.face(color, ...(n.dot(dir) < 0 ? c.reverse() : c));
      };
    up(
      top,
      q(0, -side, lift),
      q(0, side, lift),
      q(1, side, lift),
      q(1, -side, lift),
    );
    const way = (a, b) => new T.Vector3(...b).sub(new T.Vector3(...a));
    for (const s of [-side, side])
      out(
        flank,
        way(q(0, 0, 0), q(0, s, 0)),
        [q(0, s, 0)[0], 0, q(0, s, 0)[2]],
        [q(1, s, 0)[0], 0, q(1, s, 0)[2]],
        q(1, s, lift),
      );
    const [a, b] = [q(1, -side, lift), q(1, side, lift)];
    out(
      flank,
      way(q(0, 0, 0), q(1, 0, 0)),
      [a[0], 0, a[2]],
      [b[0], 0, b[2]],
      b,
      a,
    );
  }
  // A strip on a ramp, from `t0` to `t1` of its length and `c0` to `c1` across.
  strip(w, color, t0, t1, c0, c1, lift = 0.03) {
    const { point: q } = along(w),
      c = [q(t0, c0, lift), q(t0, c1, lift), q(t1, c1, lift), q(t1, c0, lift)],
      [a, b, d] = c.map((p) => new T.Vector3(...p));
    if (b.sub(a).cross(d.sub(a)).y < 0) c.reverse();
    this.face(color, ...c);
  }
  // Real steps on a ramp that is smooth to skate.
  stairs(w, color, edge, n) {
    const { point: q, side } = along(w),
      run = (w.axis === "x" ? w.hx : w.hz) * 2;
    for (let i = 0; i < n; i++) {
      const [x, , z] = q((i + 0.5) / n, 0, 0),
        h = (w.top * (i + 0.6)) / n,
        [a, , b] = q((i + 0.06) / n, 0, 0),
        put = (c, x, y, z, l, h) =>
          w.axis === "x"
            ? this.box(c, x, y, z, l, h, side * 2)
            : this.box(c, x, y, z, side * 2, h, l);
      put(color, x, h / 2, z, run / n, h);
      put(edge, a, h - 0.02, b, 0.09, 0.07);
    }
  }
  mesh(scene, material) {
    for (const { p, n, c } of this.cells.values()) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      scene.add(new T.Mesh(g, material));
    }
  }
}
const CUBE = new T.BoxGeometry();
// Points on a ramp: `t` from its foot to its head, `c` metres across it.
export const along = (w) => {
  const x = w.axis === "x",
    half = x ? w.hx : w.hz;
  return {
    side: x ? w.hz : w.hx,
    half,
    point: (t, c, lift) => {
      const l = (t * 2 - 1) * half * w.s;
      return x
        ? [w.x + l, w.top * t + lift, w.z + c]
        : [w.x + c, w.top * t + lift, w.z + l];
    },
  };
};
// What is lit by the sky, and what shines by itself.
export const meshes = (scene, stone, shine) => {
  stone.mesh(
    scene,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }),
  );
  shine.mesh(scene, new T.MeshBasicMaterial({ vertexColors: true }));
};
// An arched opening, w wide and h high, its foot at y = 0.
export const arch = (w, h, depth = 0.1) =>
  slab(
    [
      [-w / 2, 0],
      [w / 2, 0],
      ...[...Array(9)].map((_, i) => {
        const a = (i / 8) * PI;
        return [(cos(a) * w) / 2, h - w / 2 + (sin(a) * w) / 2];
      }),
    ],
    depth,
    0,
  );
// Many flat shapes that do not cover each other, all on one level of the ground.
export const level = (pen, fn) => {
  const n = pen.n,
    each = (what) => {
      pen.n = n;
      what();
    };
  fn(each);
  pen.n = n + 1;
};

// ------------------------------------------------------------------ pictures
const BRICK = 0xb0543c,
  DARK = 0x7c3628,
  PALE = 0xf2e6cc,
  COPPER = 0x4fa88c,
  TEAL = 0x1fa8a0,
  SUN = 0xffb52e,
  CORAL = 0xff6a4a;
// One sheet: the mural above, then the clock, the score, the library's name.
const sheets = () =>
  paint(1024, 1024, (g) => {
    const sky = g.createLinearGradient(0, 0, 1024, 0);
    ["#123a5c", "#1fa8a0", "#ffb52e", "#ff6a4a", "#7a2a6a"].forEach((c, i) =>
      sky.addColorStop(i / 4, c),
    );
    g.fillStyle = sky;
    g.fillRect(0, 0, 1024, 340);
    // Waves, a low sun, and somebody small in the air over them.
    g.fillStyle = "#fff0c8";
    g.beginPath();
    g.arc(600, 176, 118, 0, 7);
    g.fill();
    for (let k = 0; k < 5; k++) {
      g.fillStyle = ["#0f2f50", "#17557a", "#1f8a9a", "#f4f0e0", "#0c2440"][k];
      g.beginPath();
      g.moveTo(0, 340);
      for (let x = 0; x <= 1024; x += 8)
        g.lineTo(
          x,
          190 + k * 30 + sin(x / (46 + k * 9) + k * 2) * (26 - k * 3),
        );
      g.lineTo(1024, 340);
      g.fill();
    }
    g.strokeStyle = "#0c1a30";
    g.lineCap = "round";
    const limbs = (w, ...p) => {
      g.lineWidth = w;
      g.beginPath();
      p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    };
    limbs(24, [606, 96], [586, 146]);
    limbs(15, [586, 146], [626, 168], [606, 204]);
    limbs(15, [586, 146], [552, 166], [566, 204]);
    limbs(11, [604, 104], [650, 92], [676, 62]);
    limbs(11, [602, 104], [560, 96], [536, 122]);
    g.fillStyle = "#0c1a30";
    g.beginPath();
    g.arc(618, 72, 17, 0, 7);
    g.fill();
    g.font = "italic 900 150px " + FONT;
    g.textBaseline = "middle";
    g.textAlign = "center";
    g.lineJoin = "round";
    for (const [s, x] of [
      ["RIDE", 230],
      ["HIGH", 850],
    ]) {
      g.lineWidth = 30;
      g.strokeStyle = "#0c1a30";
      g.strokeText(s, x, 170, 360);
      g.fillStyle = "#fff6e0";
      g.fillText(s, x, 170, 360);
    }
    // The clock.
    g.fillStyle = "#fff4d4";
    g.fillRect(0, 344, 340, 340);
    g.strokeStyle = "#2a2030";
    g.lineWidth = 14;
    g.beginPath();
    g.arc(170, 514, 150, 0, 7);
    g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2;
      g.lineWidth = i % 3 ? 7 : 16;
      g.beginPath();
      g.moveTo(170 + sin(a) * 132, 514 - cos(a) * 132);
      g.lineTo(170 + sin(a) * 106, 514 - cos(a) * 106);
      g.stroke();
    }
    limbs(16, [170, 514], [116, 470]);
    limbs(10, [170, 514], [238, 424]);
    g.fillStyle = "#b0543c";
    g.beginPath();
    g.arc(170, 514, 15, 0, 7);
    g.fill();
    // The score.
    g.fillStyle = "#0c1420";
    g.fillRect(344, 344, 680, 300);
    g.textAlign = "center";
    g.fillStyle = "#ffd45a";
    g.font = "900 150px " + FONT;
    g.fillText("21", 484, 530);
    g.fillText("18", 884, 530);
    g.fillStyle = "#ff5a4a";
    g.font = "900 70px " + FONT;
    g.fillText("4:06", 684, 530);
    g.fillStyle = "#bfe8ff";
    g.font = fontOf(52);
    g.fillText(say("あか", "RED"), 484, 410);
    g.fillText(say("しろ", "WHITE"), 884, 410);
    g.fillText(say("四周目", "LAP 4"), 684, 410);
    // Names.
    const name = (s, y, back, ink) => {
      g.fillStyle = back;
      g.fillRect(0, y, 1024, 84);
      g.fillStyle = ink;
      g.font = fontOf(58);
      g.fillText(s, 512, y + 44, 980);
    };
    name(
      say("篝大学 図書館", "KAGARI UNIVERSITY LIBRARY"),
      690,
      "#efe4cc",
      "#5a2a20",
    );
    name(say("篝学園", "KAGARI ACADEMY"), 778, "#7c3628", "#fff0cc");
    name(
      say("スケートパーク 青空", "BLUE SKY SKATE PARK"),
      866,
      "#123a5c",
      "#ffd45a",
    );
  });
const UV = (x, y, w, h) => [x / 1024, 1 - (y + h) / 1024, w / 1024, h / 1024],
  MURAL = UV(0, 0, 1024, 340),
  CLOCK = UV(4, 348, 332, 332),
  SCORE = UV(344, 344, 680, 300),
  LIBRARY = UV(0, 692, 1024, 80),
  ACADEMY = UV(0, 780, 1024, 80),
  PARK = UV(0, 868, 1024, 80);
const mesh = () =>
  paint(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128);
    g.strokeStyle = "rgba(190,214,220,.85)";
    g.lineWidth = 3;
    for (let k = -128; k <= 128; k += 32) {
      g.beginPath();
      g.moveTo(k, 0);
      g.lineTo(k + 128, 128);
      g.moveTo(k + 128, 0);
      g.lineTo(k, 128);
      g.stroke();
    }
  });

// ------------------------------------------------------------------ things
learn({
  // A table with an umbrella for a pennant: a seat outside the cafés.
  "campus table"(m, color) {
    m.add(rod(0.72, 0.08, 16), CREAM, [0, 1.02, 0]);
    m.add(rod(0.07, 1, 8), INK, [0, 0.5, 0]);
    m.add(rod(0.05, 3.1, 8), 0xe8e4dc, [0, 1.6, 0]);
    m.add(rod(1.7, 0.55, 8, 0.08), color, [0, 3.1, 0]);
    m.add(rod(1.72, 0.16, 8), CREAM, [0, 2.8, 0]);
    for (let k = 0; k < 4; k++) {
      const a = (k * PI) / 2 + 0.4;
      m.add(rod(0.28, 0.1, 10), color, [sin(a) * 1.25, 0.62, cos(a) * 1.25]);
      m.add(rod(0.06, 0.6, 6), INK, [sin(a) * 1.25, 0.3, cos(a) * 1.25]);
    }
  },
  // A pole with a long flag.
  "campus flag"(m, color, mark) {
    m.add(rod(0.22, 0.3, 10), INK, [0, 0.15, 0]);
    m.add(rod(0.07, 5.6, 8), 0xe4e8ee, [0, 2.8, 0]);
    m.add(box(1.1, 0.07, 0.07, 0), 0xe4e8ee, [0.5, 5.4, 0]);
    m.add(box(0.95, 3.5, 0.05, 0), color, [0.6, 3.6, 0], null, 0.15);
    for (const s of [-1, 1]) {
      m.add(
        rod(0.3, 0.02, 4),
        mark,
        [0.6, 4.5, s * 0.035],
        [PI / 2, 0, 0],
        0.3,
      );
      for (const y of [3.7, 3.35, 3])
        m.add(box(0.5, 0.14, 0.02, 0), mark, [0.6, y, s * 0.035], null, 0.3);
    }
  },
  // A reading lamp for a whole square, three heads on a pole.
  "campus light"(m) {
    m.add(rod(0.3, 0.4, 8, 0.2), DARK, [0, 0.2, 0]);
    m.add(rod(0.12, 9, 8, 0.08), 0x2c3a44, [0, 4.5, 0]);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * PI * 2;
      m.add(
        limb(
          [
            [0, 8.3, 0, 0.06],
            [sin(a) * 0.6, 9, cos(a) * 0.6, 0.05],
            [sin(a) * 1.2, 9.1, cos(a) * 1.2, 0.05],
          ],
          5,
        ),
        0x2c3a44,
      );
      const at = [sin(a) * 1.3, 9, cos(a) * 1.3];
      m.add(rod(0.42, 0.22, 10, 0.16), 0x2c3a44, at);
      m.add(rod(0.36, 0.06, 10), 0xfff0c8, [at[0], 8.88, at[2]], null, 1);
    }
  },
  // The dome of an observatory, 6 m across.
  "campus dome"(m) {
    m.add(rod(2.7, 1.5, 20), PALE, [0, 0.75, 0]);
    m.add(rod(2.85, 0.2, 20), BRICK, [0, 1.5, 0]);
    m.add(
      new T.SphereGeometry(2.7, 20, 8, 0, PI * 2, 0, PI / 2),
      COPPER,
      [0, 1.55, 0],
    );
    m.add(
      new T.SphereGeometry(2.74, 4, 8, 1.35, 0.45, 0.1, PI / 2 - 0.15),
      0x10182a,
      [0, 1.55, 0],
    );
    m.add(rod(0.28, 2, 10, 0.36), 0xe8ecf2, [0, 3.1, 1.9], [0.8, 0, 0]);
  },
});

const YELLOW = [0xffc83a, 0xf2ae22, 0xffdc6a, 0xe89a1c],
  PINK = [0xffb7d2, 0xffa0c4, 0xffd0e2],
  GREEN = [0x5a9c4e, 0x6fb05a, 0x4a8a48],
  kinds = [
    "foot tower belfry glass fence top stairhead gate planter edge ramp bridge steps",
    "plinth column portico hand shed net tennis stand back canopy post goal",
    "score mast hurdle pipe deck box bank lip wave wall ledge",
  ]
    .join(" ")
    .split(" ")
    .map((k) => "campus " + k);

export default {
  kinds,
  // ------------------------------------------------------------------ ground
  ground(pen) {
    const brick = "#8e5a4a",
      joint = "#7a4a3e",
      cream = "#cdbd9e",
      grass = "#5d8a48",
      concrete = "#9aa0a2";
    level(pen, (each) => {
      each(() => pen.rect(brick, -349, -148.5, 9, 129));
      each(() => pen.rect(brick, -349, -148.5, -129, -9));
    });
    // Herringbone, as rows of short strokes.
    level(pen, (each) => {
      for (let z = 15; z < 129; z += 3)
        each(() => pen.line(joint, 0.09, -349, z, -148.5, z));
      for (let z = -126; z < -9; z += 3)
        each(() => pen.line(joint, 0.09, -349, z, -148.5, z));
    });
    level(pen, (each) => {
      // Cream kerbs along the avenue, the axis of the school, the lawns.
      each(() => pen.rect(cream, -349, -148.5, 9, 13.4));
      each(() => pen.rect(cream, -349, -148.5, -13.4, -9));
      each(() => pen.rect(cream, -250, -238, 13.4, 129));
      for (const [x0, x1, z0, z1] of [
        [-275, -253, 17, 64],
        [-235, -224, 17, 64],
        [-195, -186, 60, 82],
        [-253, -251, 84, 128],
        [-237, -234.4, 84, 128],
      ])
        each(() => pen.rect(grass, x0, x1, z0, z1));
      // The lanes between the houses are flagged.
      each(() => pen.rect("#6e6a74", -346, -251, 82.4, 86.6));
      each(() => pen.rect("#6e6a74", -237, -150, 98.4, 102.6));
      each(() => pen.rect("#6e6a74", -346, -251, 98.4, 102.6));
      // The courts.
      each(() => pen.rect("#2f6f8c", -341.8, -301.2, 15, 37.8));
      each(() => pen.rect("#3f7f58", -341.8, -301.2, 38.4, 62));
      // The skate park.
      each(() => pen.rect(concrete, -240, -151, -109, -14.4));
    });
    level(pen, (each) => {
      for (let i = 0; i < 260; i++) {
        const [x0, x1, z0, z1] = [
            [-274.5, -254, 17.5, 63],
            [-234.5, -225, 37, 63],
          ][i % 3 ? 0 : 1],
          x = x0 + rnd() * (x1 - x0),
          z = z0 + rnd() * (z1 - z0);
        each(() =>
          pen.rect(
            i % 2 ? "#6a9a52" : "#527c40",
            x,
            x + 0.5,
            z,
            z + 0.16 + rnd() * 0.3,
          ),
        );
      }
      // Slabs across the axis.
      for (let z = 16; z < 128; z += 4)
        each(() => pen.rect("#b8644c", -250, -238, z, z + 0.5));
      // Basketball.
      each(() => pen.rect("#d8743a", -339, -304, 17, 36));
      for (const x of [-332.5, -311.5])
        each(() => pen.rect("#b85a3c", x - 6.6, x + 6.6, 41, 59));
      // The park: joints, then large shapes of colour.
      for (let x = -236; x < -152; x += 6)
        each(() => pen.line("#858b8e", 0.07, x, -109, x, -14.4));
      for (let z = -106; z < -15; z += 6)
        each(() => pen.line("#858b8e", 0.07, -240, z, -151, z));
    });
    level(pen, (each) => {
      for (const [c, x, z, r] of [
        ["#1f9a94", -226, -46, 11],
        ["#e8a23a", -166, -42, 8.5],
        ["#e0694a", -184, -20, 4.4],
        ["#1f9a94", -207, -18.5, 3.6],
        ["#3a6a9c", -188, -72, 6],
        ["#e8a23a", -217, -87, 10],
      ])
        each(() => pen.disc(c, x, z, r));
      // Fallen leaves of the ginkgos.
      for (let i = 0; i < 420; i++) {
        const x = -346 + rnd() * 196,
          z = (9.3 + rnd() * rnd() * 7) * (i % 2 ? 1 : -1);
        each(() =>
          pen.rect(i % 3 ? "#f0b838" : "#dc9a24", x, x + 0.22, z, z + 0.16),
        );
      }
      const w = "#e8ecf0",
        L = (...p) => each(() => pen.line(w, 0.12, ...p));
      for (const [x0, x1, z0, z1, mid] of [
        [-338, -305, 18, 35, 1],
        [-338, -327, 43, 57, 0],
        [-317, -306, 43, 57, 0],
      ]) {
        L(x0, z0, x1, z0);
        L(x0, z1, x1, z1);
        L(x0, z0, x0, z1);
        L(x1, z0, x1, z1);
        if (mid) L((x0 + x1) / 2, z0, (x0 + x1) / 2, z1);
        else {
          L(x0, z0 + 4, x1, z0 + 4);
          L(x0, z1 - 4, x1, z1 - 4);
          L((x0 + x1) / 2, z0 + 4, (x0 + x1) / 2, z1 - 4);
        }
      }
      each(() => pen.ring(w, -321.5, 26.5, 2.4, 0.12));
      for (const s of [-1, 1])
        each(() => pen.ring(w, -321.5 + s * 15.5, 26.5, 5, 0.12, 28));
    });
    level(pen, (each) => {
      for (const [c, x, z, r] of [
        ["#f4ead0", -226, -46, 7.4],
        ["#f4ead0", -166, -42, 5.6],
        ["#1f9a94", -217, -87, 7],
      ])
        each(() => pen.disc(c, x, z, r));
    });
    // The track: discs at its ends and what is between them.
    const oval = (color, r) =>
      level(pen, (each) => {
        const { x, z, half } = TRACK;
        each(() => pen.disc(color, x - half, z, r, 48));
        each(() => pen.disc(color, x + half, z, r, 48));
        each(() => pen.rect(color, x - half, x + half, z - r, z + r));
      });
    oval("#d8cbb0", TRACK.r + 0.5);
    oval("#b84a34", TRACK.r);
    const inner = TRACK.r - TRACK.lanes * TRACK.lane;
    level(pen, (each) => {
      for (let k = 0; k <= TRACK.lanes; k++) {
        const r = TRACK.r - 0.1 - k * TRACK.lane,
          { x, z, half } = TRACK;
        for (const s of [-1, 1]) {
          each(() =>
            pen.line("#f0e6dc", 0.1, x - half, z + s * r, x + half, z + s * r),
          );
          for (let i = 0; i < 20; i++) {
            const at = (k) => {
              const a = (k / 20) * PI;
              return [x + s * (half + sin(a) * r), z + cos(a) * r];
            };
            each(() => pen.line("#f0e6dc", 0.1, ...at(i), ...at(i + 1)));
          }
        }
      }
    });
    oval("#4f8a44", inner);
    level(pen, (each) => {
      for (let i = 0; i < 4; i++)
        each(() =>
          pen.rect("#5d9a4e", -323 + i * 15, -315.5 + i * 15, -110, -77),
        );
    });
    level(pen, (each) => {
      const w = "#e8f0e4",
        L = (...p) => each(() => pen.line(w, 0.14, ...p));
      for (const z of [-110, -77]) L(-325, z, -265, z);
      for (const x of [-325, -295, -265]) L(x, -110, x, -77);
      each(() => pen.ring(w, -295, -93.5, 5, 0.14));
    });
    pen.word("KAGARI", -295, -93.5, 5, "#f4f8ee", 0);
    pen.word("BLUE SKY", -190, -24.5, 0.01, "#ffffff", 0);
  },
  // -------------------------------------------------------------------- the rest
  dress(kit, parts, { layout, boxes, wedges, rails }) {
    const { scene, pools } = kit,
      { street, halos } = parts,
      stone = new Build(),
      shine = new Build(),
      pics = new Quads(),
      wire = new Quads();
    const sides = (b, fn) => {
      for (const s of "nswe") fn(FACE[s](b), s);
    };
    // A wire fence between posts, `b` a thin block.
    const fence = (b, post, top) => {
      const x = b.hx > b.hz,
        f = x ? FACE.n(b) : FACE.w(b),
        len = f[6],
        n = max(1, round(len / 3.2)),
        h = b.top - b.base;
      sheet(wire, f, 0, len, b.base + 0.1, b.top, -0.1, [
        0,
        0,
        len / 1.5,
        h / 1.5,
      ]);
      for (let i = 0; i <= n; i++)
        stone.on(f, post, (i * len) / n, b.base + h / 2, -0.1, 0.13, h, 0.13);
      for (const y of [b.base + 0.12, b.base + h * 0.5, b.top - 0.06])
        stone.on(
          f,
          y > b.top - 0.1 ? top : post,
          len / 2,
          y,
          -0.1,
          len,
          0.1,
          0.1,
        );
    };
    for (const b of boxes) {
      const k = b.kind.slice(7),
        mid = (b.top + b.base) / 2,
        tall = b.top - b.base;
      if (!b.kind.startsWith("campus ")) continue;
      if (k === "foot") {
        stone.block(b, BRICK);
        sides(b, (f) => {
          for (const u of [0.25, f[6] - 0.25])
            for (let y = 0.3; y < 6; y += 0.9)
              stone.on(f, PALE, u, y, 0.03, 0.55, 0.5, 0.1);
          stone.on(f, 0x8a8078, f[6] / 2, 0.4, 0.06, f[6] + 0.1, 0.8, 0.14);
        });
      } else if (k === "tower") {
        stone.block(b, BRICK);
        stone.rim(b, PALE, 0.6, 0.22);
        stone.rim(b, PALE, 0.35, 0.14, 6.4);
        stone.rim(b, DARK, 0.3, 0.1, 14);
        sides(b, (f, s) => {
          const wide = f[6] > 14;
          for (const u of [0.35, f[6] - 0.35])
            stone.on(f, PALE, u, mid, 0.05, 0.7, tall, 0.16);
          const n = wide ? 6 : 3;
          for (let i = 0; i < n; i++) {
            const u = 1.4 + ((i + 0.5) * (f[6] - 2.8)) / n;
            for (const [y, h] of [
              [7.6, 5],
              [15, 5.4],
            ]) {
              // Only the front and the back show their lower windows.
              if (wide && y < 14) continue;
              stone.put(f, arch(2.1, h + 0.5, 0.2), PALE, u, y - 0.25, 0.06);
              stone.put(f, arch(1.6, h, 0.1), 0x241c28, u, y, 0.14);
              shine.put(
                f,
                arch(1.35, h - 0.25, 0.04),
                (i + y + s.charCodeAt(0)) % 3 < 1 ? 0x5a7aa0 : 0xffd890,
                u,
                y + 0.12,
                0.19,
              );
              stone.on(f, 0x3a2c30, u, y + h / 2, 0.23, 0.08, h - 0.3, 0.05);
              for (const o of [0.33, 0.6])
                stone.on(f, 0x3a2c30, u, y + h * o, 0.23, 1.4, 0.08, 0.05);
              stone.on(f, PALE, u, y - 0.3, 0.2, 2.5, 0.2, 0.36);
            }
          }
          if (!wide) {
            // The arch one goes through.
            stone.put(f, arch(0.1, 0.1), DARK, 1, 1, 0);
            sheet(
              pics,
              f,
              f[6] / 2 - 5,
              f[6] / 2 + 5,
              13.45,
              14.4,
              0.2,
              ACADEMY,
            );
          }
        });
        for (const z of [63, 72, 81]) {
          shine.box(0xfff0c8, b.x, 5.94, z, 3, 0.08, 0.3);
          pools.add(0xffd8a0, b.x, 0.05, z, 3.4, 1, 4);
        }
      } else if (k === "belfry") {
        stone.block(b, BRICK);
        stone.rim(b, PALE, 0.5, 0.3);
        stone.rim(b, PALE, 0.3, 0.16, b.base + 7.2);
        sides(b, (f, s) => {
          const u = f[6] / 2;
          for (const e of [0.3, f[6] - 0.3])
            stone.on(f, PALE, e, mid, 0.04, 0.6, tall, 0.14);
          // Bells behind three open arches, a clock above them.
          for (const o of [-2, 0, 2]) {
            stone.put(f, arch(1.7, 5.4, 0.2), PALE, u + o, b.base + 1, 0.05);
            shine.put(
              f,
              arch(1.3, 5, 0.08),
              0xffbe6a,
              u + o,
              b.base + 1.1,
              0.14,
            );
            stone.on(f, GOLD, u + o, b.base + 4.1, 0.2, 0.7, 0.8, 0.06);
            stone.on(f, 0x3a2c30, u + o, b.base + 2.1, 0.22, 1.3, 0.1, 0.08);
          }
          stone.put(f, rod(2.9, 0.3, 28), PALE, 0, -50, 0);
          const [x, z] = spot(f, u, 0.1);
          stone.add(
            rod(2.95, 0.34, 28),
            PALE,
            [x, 32, z],
            [PI / 2, 0, f[2] ? 0 : PI / 2],
          );
          sheet(pics, f, u - 1.95, u + 1.95, 30.05, 33.95, 0.34, CLOCK);
          if (s === "n" || s === "s")
            halos.add(0xffe0a0, ...[x, 32, z], 15, 15, 1);
        });
        // A roof of green copper, its spire seen from everywhere.
        stone.add(
          new T.ConeGeometry(7.1, 9, 4),
          COPPER,
          [b.x, 40.5, b.z],
          [0, PI / 4, 0],
          [0.88, 1, 1.06],
        );
        stone.add(new T.ConeGeometry(1.3, 7, 8), 0x3f8f78, [b.x, 46, b.z]);
        stone.add(rod(0.09, 4, 6), GOLD, [b.x, 50.5, b.z]);
        shine.add(rod(0.3, 0.6, 8), 0xff5a3a, [b.x, 52.6, b.z]);
        for (const [x, z] of [
          [-3.7, -4.7],
          [3.7, -4.7],
          [-3.7, 4.7],
          [3.7, 4.7],
        ]) {
          stone.box(PALE, b.x + x, 36.8, b.z + z, 0.9, 1.8, 0.9);
          stone.add(
            new T.ConeGeometry(0.75, 2, 4),
            COPPER,
            [b.x + x, 38.7, b.z + z],
            [0, PI / 4, 0],
          );
        }
      } else if (k === "fence") fence(b, 0x3f8f78, 0x6fd0b0);
      else if (k === "net") fence(b, 0x2f5a50, 0x3f8f78);
      else if (k === "stairhead") {
        stone.block(b, PALE);
        stone.rim(b, BRICK, 0.4, 0.14);
        const f = FACE.s(b);
        stone.on(f, 0x2f6f8c, f[6] / 2, b.base + 1.25, 0.04, 1.4, 2.5, 0.08);
        shine.on(f, 0xffe2a0, f[6] / 2, b.base + 2.9, 0.1, 0.8, 0.16, 0.16);
      } else if (k === "glass") {
        // The greenhouse of the biology club.
        stone.block(b, 0x2f7a6c);
        sides(b, (f) => {
          const n = round(f[6] / 1.6);
          for (let i = 0; i < n; i++)
            for (const [y, c] of [
              [0.95, 0x6fbf7a],
              [2.3, 0xbff0d0],
            ])
              shine.on(
                f,
                (i * 3 + y) % 4 < 1 ? 0xffe2a0 : c,
                ((i + 0.5) * f[6]) / n,
                b.base + y,
                0.02,
                f[6] / n - 0.16,
                1.2,
                0.05,
              );
          for (let i = 0; i < n; i++)
            stone.on(
              f,
              [0x3f8a4c, CORAL, 0x5fae62, SUN][i % 4],
              ((i + 0.5) * f[6]) / n,
              b.base + 0.6,
              0.06,
              0.7,
              0.5,
              0.04,
            );
        });
        stone.rim(b, PALE, 0.2, 0.08);
      } else if (k === "gate") {
        stone.block(b, BRICK);
        stone.rim(b, PALE, 0.5, 0.16);
        stone.box(PALE, b.x, 0.3, b.z, 1.7, 0.6, 1.7);
        shine.add(new T.IcosahedronGeometry(0.5, 1), 0xffe2a0, [b.x, 5.6, b.z]);
        halos.add(0xffd890, b.x, 5.6, b.z, 5, 5, 1);
      } else if (k === "planter") {
        stone.block(b, 0xd8ccb4);
        stone.rim(b, BRICK, 0.16, 0.06);
        stone.box(
          0x4a3a2c,
          b.x,
          b.top - 0.03,
          b.z,
          b.hx * 2 - 0.5,
          0.08,
          b.hz * 2 - 0.5,
        );
        for (const o of [-4, 4])
          street.put(
            "tree",
            b.x,
            0.7,
            b.z + o,
            o + b.x,
            1.02,
            o > 0 ? 1 : 0,
            ...PINK,
          );
        street.put("trough", b.x, 0.5, b.z, PI / 2, 0.95, BRICK, [
          CORAL,
          SUN,
          0xffffff,
        ]);
      } else if (k === "bridge") {
        stone.block(b, 0x2f7a6c);
        stone.box(
          0xcdbd9e,
          b.x,
          b.top + 0.01,
          b.z,
          b.hx * 2 - 0.5,
          0.03,
          b.hz * 2,
        );
        for (const s of [-1, 1]) {
          const x = b.x + s * b.hx;
          stone.box(PALE, x, 5.65, b.z, 0.12, 0.3, b.hz * 2);
          shine.box(0x7ff0d8, x, 5.34, b.z, 0.14, 0.08, b.hz * 2);
          // An arch below it on either side, in straight pieces.
          const at = (i) => [
            x,
            5.3 - ((i - 4) / 4) ** 2 * 3.6,
            b.z - 15.6 + i * 3.9,
          ];
          for (let i = 0; i < 8; i++) {
            stone.beam(0x2f7a6c, at(i), at(i + 1), 0.34, 0.4);
            if (i) stone.beam(PALE, at(i), [x, 5.4, at(i)[2]], 0.12);
          }
        }
      } else if (k === "plinth" || k === "portico") {
        stone.block(b, 0xd0c8b8);
        stone.rim(b, PALE, 0.35, 0.2);
        if (k === "portico") {
          const f = FACE.s(b);
          sheet(
            pics,
            f,
            f[6] / 2 - 8,
            f[6] / 2 + 8,
            11.05,
            12.05,
            0.08,
            LIBRARY,
          );
          for (let x = -180; x < -156; x += 5.44)
            shine.box(0xffe8b8, x, 10.96, 28.5, 2.6, 0.06, 0.5);
          pools.add(0xffd8a0, b.x, 3.06, 28, 14, 1, 4);
          // The doors and high windows behind the columns.
          const g = [b.x + b.hx, 31.98, -1, 0, 0, -1, 30];
          for (let i = 0; i < 5; i++) {
            const u = 4.1 + i * 5.44;
            stone.on(g, 0x3a2c28, u, 6.6, 0.08, 3.4, 7, 0.2);
            shine.on(
              g,
              i === 2 ? 0xffe6a8 : 0xffd080,
              u,
              6.6,
              0.2,
              2.9,
              6.5,
              0.04,
            );
            for (const o of [-0.72, 0, 0.72])
              stone.on(g, 0x3a2c28, u + o, 6.6, 0.24, 0.1, 6.5, 0.06);
            for (const y of [5.4, 7.6])
              stone.on(g, 0x3a2c28, u, y, 0.24, 2.9, 0.12, 0.06);
          }
        }
      } else if (k === "column") {
        stone.box(PALE, b.x, 3.25, b.z, 1.5, 0.5, 1.5);
        stone.add(rod(0.62, 7, 14, 0.5), 0xe8dcc4, [b.x, 7, b.z]);
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * PI * 2;
          stone.box(
            0xc8bca4,
            b.x + sin(a) * 0.57,
            7,
            b.z + cos(a) * 0.57,
            0.07,
            6.6,
            0.07,
          );
        }
        stone.add(rod(0.52, 0.4, 14, 0.8), PALE, [b.x, 10.5, b.z]);
        stone.box(PALE, b.x, 10.85, b.z, 1.6, 0.3, 1.6);
      } else if (k === "shed") {
        stone.block(b, 0x5fc0b0);
        stone.rim(b, PALE, 0.25, 0.08);
        for (let z = b.z - b.hz + 0.4; z < b.z + b.hz; z += 4.4)
          stone.beam(0xe4e8ee, [b.x - 1.1, 0, z], [b.x - 1.1, 2.9, z], 0.13);
        shine.box(0xf0faff, b.x, 2.83, b.z, 0.16, 0.05, b.hz * 2 - 1);
      } else if (k === "back") {
        stone.block(b, 0xd0c8b8);
        const f = FACE.n(b);
        for (let u = 3; u < f[6]; u += 6) {
          stone.on(f, 0x2a3848, u, 1.5, 0.04, 2.6, 3, 0.1);
          stone.on(f, BRICK, u + 3, 2.5, 0.08, 0.6, 5, 0.2);
        }
        stone.rim(b, BRICK, 0.4, 0.12);
      } else if (k === "canopy") {
        stone.block(b, 0xf4f2ea);
        stone.rim(b, 0x1f6fa8, 0.5, 0.12, 11.3);
        for (let x = b.x - b.hx + 1; x < b.x + b.hx; x += 5) {
          stone.beam(0xc8d0d8, [x, 9.2, -49.6], [x, 10.9, -56.5], 0.2);
          shine.box(0xf4faff, x + 2.5, 10.96, -54, 2.4, 0.06, 0.3);
        }
      } else if (k === "post") stone.block(b, 0xc8d0d8);
      else if (k === "score") {
        stone.block(b, 0x1c2836);
        stone.rim(b, 0x1f6fa8, 0.5, 0.14);
        const f = FACE.w(b);
        sheet(pics, f, 0.7, f[6] - 0.7, 3.6, 9.4, 0.05, SCORE);
      } else if (k === "mast") {
        stone.add(rod(0.5, 24, 10, 0.3), 0xd8dee6, [b.x, 12, b.z]);
        stone.box(SUN, b.x, 1, b.z, 0.92, 2, 0.92);
        const to = atan2(TRACK.x - b.x, TRACK.z - b.z);
        stone.box(
          0x3a4658,
          b.x,
          25.4,
          b.z,
          5,
          3,
          0.4,
          new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), to),
        );
        for (let i = 0; i < 8; i++) {
          const u = ((i % 4) - 1.5) * 1.15,
            x = b.x + cos(to) * u + sin(to) * 0.26,
            z = b.z - sin(to) * u + cos(to) * 0.26;
          shine.add(
            rod(0.44, 0.1, 12),
            0xf8fcff,
            [x, i < 4 ? 24.8 : 26.1, z],
            new T.Quaternion().setFromUnitVectors(
              new T.Vector3(0, 1, 0),
              new T.Vector3(sin(to), 0, cos(to)),
            ),
          );
        }
        halos.add(0xe0f0ff, b.x, 25.4, b.z, 16, 16, 1);
      } else if (k === "deck") {
        stone.block(b, 0xb4b8b6);
        stone.box(
          0xd4d2c8,
          b.x,
          b.top + 0.008,
          b.z,
          b.hx * 2 - 0.3,
          0.02,
          b.hz * 2 - 0.3,
        );
        sides(b, (f) => {
          stone.on(f, TEAL, f[6] / 2, b.top - 0.75, 0.015, f[6], 0.5, 0.05);
          stone.on(f, SUN, f[6] / 2, b.top - 1.2, 0.015, f[6], 0.18, 0.05);
          // Large triangles in the colours of the park.
          const n = round(f[6] / 3.2),
            l = f[6] / n,
            h = b.top - 1.35;
          for (let i = 0; i < n && n > 1; i++)
            stone.put(
              f,
              slab(
                i % 2
                  ? [
                      [-l / 2, h],
                      [0, 0.1],
                      [l / 2, h],
                    ]
                  : [
                      [-l / 2, 0.1],
                      [l / 2, 0.1],
                      [0, h],
                    ],
                0.04,
                0,
              ),
              [CORAL, TEAL, SUN, 0x3a6a9c, PALE][(i * 2 + n) % 5],
              (i + 0.5) * l,
              0,
              0.02,
            );
        });
      } else if (k === "wall") {
        stone.block(b, 0x26303c);
        stone.rim(b, 0xd4d2c8, 0.3, 0.1);
        for (const s of "ns") {
          const f = FACE[s](b);
          sheet(pics, f, 0.2, f[6] - 0.2, 0.1, b.top - 0.35, 0.05, MURAL);
        }
      } else if (k === "box" || k === "ledge") {
        stone.block(b, k === "box" ? 0xc4c4bc : 0xe0664a);
        stone.box(
          k === "box" ? 0xd8d4c6 : 0xf0e8d8,
          b.x,
          b.top + 0.008,
          b.z,
          b.hx * 2 - 0.3,
          0.02,
          b.hz * 2 - 0.3,
        );
        stone.rim(b, k === "box" ? TEAL : 0x3a4650, 0.12, 0.05);
      }
    }
    // ------------------------------------------------------------------ slopes
    for (const w of wedges) {
      const k = w.kind.slice(7),
        { side, half } = along(w);
      if (!w.kind.startsWith("campus ")) continue;
      if (k === "steps") {
        stone.stairs(w, 0xc8bea8, PALE, round(w.top / 0.2));
        continue;
      }
      if (k === "stand") {
        stone.ramp(w, 0xb8b4ac, 0xc8c0b0, -0.15);
        for (let i = 0; i < 8; i++) {
          const t = (i + 0.5) / 8,
            z = w.z - half + t * half * 2;
          stone.box(0xd8d2c6, w.x, w.top * t - 0.2, z, side * 2, 0.4, half / 4);
          for (let x = w.x - side + 1; x < w.x + side; x += 2.9)
            stone.box(
              (i + floor((x + 400) / 11.6)) % 2 ? 0x1f6fa8 : SUN,
              x + 0.7,
              w.top * t + 0.08,
              z + 0.2,
              2.5,
              0.16,
              0.42,
            );
        }
        continue;
      }
      if (k === "goal") {
        // White posts, and a net that falls back from them.
        const f = [w.x + w.s * 1.4, w.z];
        for (const s of [-1, 1]) {
          stone.beam(
            0xffffff,
            [f[0], 0, f[1] + s * 3.5],
            [f[0], 2.8, f[1] + s * 3.5],
            0.16,
          );
          stone.beam(
            0xffffff,
            [f[0], 2.8, f[1] + s * 3.5],
            [f[0] - w.s * 2.8, 0, f[1] + s * 3.5],
            0.1,
          );
        }
        stone.beam(
          0xffffff,
          [f[0], 2.8, f[1] - 3.5],
          [f[0], 2.8, f[1] + 3.5],
          0.16,
        );
        const a = [f[0] - w.s * 2.8, 0.02],
          c = [f[0], 2.8];
        wire.add(
          [a[0], a[1], w.z - 3.5],
          [a[0], a[1], w.z + 3.5],
          [c[0], c[1], w.z + 3.5],
          [c[0], c[1], w.z - 3.5],
          6,
          3,
        );
        continue;
      }
      const look = {
        pipe: [
          w.top > 3 ? 0xe4e0d2 : w.top > 1.6 ? 0xc2cdc8 : 0xa4b6b4,
          0xb4b8b6,
        ],
        bank: [0xcfcbbd, 0xa8aca8],
        wave: [SUN, 0xe0664a],
        ramp: [0xcdbd9e, 0x2f7a6c],
      }[k];
      if (!look) continue;
      stone.ramp(w, ...look);
      if (k === "wave") stone.strip(w, 0xfff0c8, 0.72, 0.9, -side, side);
      else if (k === "pipe") {
        for (let c = -side + 4; c < side; c += 4)
          stone.strip(w, 0x8fa2a0, 0, 1, c - 0.04, c + 0.04);
        if (w.top > 3) stone.strip(w, TEAL, 0.86, 0.96, -side, side);
      } else if (k === "bank") {
        for (const c of [-side, side - 0.3])
          stone.strip(w, TEAL, 0, 1, c, c + 0.3);
        // Arrows upwards.
        if (side > 3 && half > 2)
          for (const t of [0.25, 0.5, 0.75])
            stone.strip(w, CORAL, t, t + 0.06, -1.2, 1.2);
      } else {
        for (let t = 0.06; t < 1; t += 0.09)
          stone.strip(w, 0xb8644c, t, t + 0.014, -side + 0.3, side - 0.3);
        for (const c of [-side, side])
          for (let t = 0.1; t < 1; t += 0.2) {
            const [x, y, z] = along(w).point(t, c, 0);
            stone.box(PALE, x, y / 2, z, 0.2, y, 0.3);
          }
      }
    }
    // ------------------------------------------------------- what stands about
    const TABLES = [CORAL, SUN, TEAL, 0x3a6a9c];
    // Ginkgos along the avenue, lamps and flags between them.
    for (const s of [-1, 1])
      for (let i = 0; i < 22; i++) {
        const x = -342 + i * 9;
        if (abs(x + 244) < 8 || abs(x + 219) < 5) continue;
        if (s > 0 && x > -188) continue;
        if (s < 0 && abs(x + 252) < 5) continue; // the drinks machines
        street.put("tree", x, 0, s * 13.3, i * 1.7, 1.05, i & 1, ...YELLOW);
        if (i % 2)
          street.put(
            "campus flag",
            x + 4.5,
            0,
            s * 9.5,
            0,
            1,
            [BRICK, 0x1f6fa8][(i >> 1) % 2],
            GOLD,
          );
        else {
          street.put(
            "lamp",
            x + 4.5,
            0,
            s * 9.6,
            0,
            1,
            0xffe0a8,
            0x2f5a50,
            4.4,
            "park",
          );
          pools.add(0xa87a44, x + 4.5, 0.05, s * 9.6, 4.5, 1, 4.5);
        }
      }
    for (const s of [-1, 1])
      for (const z of [18, 30, 42, 54, 90, 100, 110, 121]) {
        const x = -244 + s * 6.6;
        street.put("lamp", x, 0, z, 0, 1, 0xffe0a8, 0x2f5a50, 4, "canal");
        pools.add(0xa87a44, x, 0.05, z, 4, 1, 4);
      }
    for (const [x, z] of [
      [-270, 30],
      [-268, 44],
      [-271, 57],
      [-252, 91],
      [-236, 96.6],
      [-252, 112],
      [-252, 122],
      [-191, 69],
      [-191, 79],
      [-150.6, 70],
      [-150.6, 90],
    ])
      street.put("tree", x, 0, z, x, 1, (z | 0) & 1, ...PINK);
    for (const [x, z] of [
      [-347.5, 30],
      [-347.5, 50],
      [-347.5, 70],
      [-347.5, 110],
      [-347.5, -30],
      [-347.5, -60],
      [-347.5, -90],
      [-347.5, -118],
      [-247.5, -52],
      [-247.5, -70],
      [-247.5, -88],
      [-247.5, -106],
      [-149.6, -30],
      [-149.6, -52],
      [-149.6, -74],
      [-149.6, -96],
      [-296, 66 - 3],
      [-296, 84.5],
    ])
      street.put("tree", x, 0, z, z, 1.1, (x | 0) & 1, ...GREEN);
    for (const [x, z] of [
      [-178, 60.4],
      [-182, 60.6],
      [-163, 60.5],
      [-262, 84.4],
      [-226, 84.4],
      [-296, -11.4 - 20],
      [-303, -32.6],
      [-291, -32.4],
    ])
      street.put("campus table", x, 0, z, x, 1, TABLES[(x & 3) % 4]);
    // Bicycles in their sheds.
    for (const [x, z, , hz] of SHEDS)
      for (let o = -hz + 0.8, i = 0; o < hz - 0.5; o += 1, i++)
        street.put(
          i % 6 === 4 ? "scooter" : "bike",
          x + 0.1,
          0,
          z + o,
          0.12 * ((i % 3) - 1),
          1,
          [CORAL, 0x2f6fd8, SUN, TEAL, 0xf0f0f0][i % 5],
        );
    for (let i = 0; i < 9; i++)
      street.put(
        "bike",
        -312.6 + i * 1.1,
        0,
        -46.9 - 0 * i,
        PI / 2 - 0.1,
        1,
        [0x2f6fd8, CORAL, SUN][i % 3],
      );
    // Courts.
    for (const s of [-1, 1])
      street.put("hoop", -321.5 + s * 16.6, 0, 26.5, (-s * PI) / 2);
    for (const x of [-332, -311]) {
      stone.beam(0xf4f4f0, [x - 6.4, 1.2, 50], [x + 6.4, 1.2, 50], 0.06, 0.12);
      wire.add(
        [x - 6.4, 0.1, 50],
        [x + 6.4, 0.1, 50],
        [x + 6.4, 1.2, 50],
        [x - 6.4, 1.2, 50],
        10,
        1,
      );
      for (const s of [-1, 1])
        stone.beam(
          0x2c3a44,
          [x + s * 6.5, 0, 50],
          [x + s * 6.5, 1.3, 50],
          0.16,
        );
    }
    for (const [x, z, yaw] of [
      [-256, 19, 0],
      [-256, 36, 0],
      [-256, 52, 0],
      [-232, 19, 0],
      [-322, 39.6, PI / 2],
      [-152.6, -24, 0],
      [-152.6, -40, 0],
      [-241.6, -38, 0],
      [-241.6, -60, 0],
    ])
      street.put("bench", x, 0, z, yaw + PI / 2);
    // Light over the skate park and the courts.
    for (const [x, z] of [
      [-241, -16],
      [-208, -20],
      [-152, -58],
      [-190.5, -62],
      [-241, -64],
      [-189.5, -108],
      [-152, -108],
      [-300, 38],
      [-343.4, 38],
    ]) {
      street.put("campus light", x, 0, z, x);
      pools.add(0x8a7a5c, x, 0.05, z, 9, 1, 9);
      halos.add(0xffe6b8, x, 9, z, 7, 5, 1);
    }
    // The name of the park on a beam over its western way in.
    for (const z of [-27, -35])
      stone.beam(0x26303c, [-240.6, 0, z], [-240.6, 5.6, z], 0.3);
    stone.box(0x26303c, -240.6, 6, -31, 0.24, 1.4, 9);
    for (const s of "we")
      sheet(
        pics,
        FACE[s]({ x: -240.6, z: -31, hx: 0.12, hz: 4.5 }),
        0.2,
        8.8,
        5.45,
        6.55,
        0.03,
        PARK,
      );
    // On the science tower's neighbour and the tallest dormitory.
    street.put("campus dome", -270, 27, -23, 2.4, 1.5);
    for (const r of rails) {
      if (r.kind !== "campus hand") continue;
      for (const t of [0.04, 0.35, 0.65, 0.96]) {
        const x = r.ax + (r.bx - r.ax) * t,
          y = r.ay + (r.by - r.ay) * t,
          z = r.az + (r.bz - r.az) * t;
        stone.beam(INK, [x, max(0, y - 0.95), z], [x, y, z], 0.09);
      }
    }
    // What the pupils have on their roofs: a small court, benches and flowers.
    const on = (c, x0, x1, z0, z1, y = 14.03) =>
      stone.box(c, (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, 0.02, z1 - z0);
    on(0x2f8f86, -284, -265, 69, 79.5);
    for (const at of [
      [-284, -265, 69, 69.12],
      [-284, -265, 79.38, 79.5],
      [-284, -283.88, 69, 79.5],
      [-265.12, -265, 69, 79.5],
      [-274.56, -274.44, 69, 79.5],
    ])
      on(0xf4f4ea, ...at, 14.045);
    stone.add(
      new T.RingGeometry(1.6, 1.75, 24),
      0xf4f4ea,
      [-274.5, 14.06, 74.25],
      [-PI / 2, 0, 0],
    );
    for (const x of [-280, -270, -231, -226, -220])
      street.put("bench", x, 14, 80.6, 0);
    for (const x of [-289, -221, -210, -199])
      street.put(
        "trough",
        x,
        14,
        x < -280 ? 74 : 67,
        x < -280 ? PI / 2 : 0,
        1,
        BRICK,
        [CORAL, SUN, 0xffffff],
      );
    for (const [x, z] of [
      [-287, 42],
      [-287, 50],
      [-201, 42],
      [-201, 50],
      [-201, 58],
    ])
      for (let i = 0; i < 2; i++) {
        // Panels for the sun, leaning south.
        stone.box(0x1c3a6c, x + i * 3.2, 11.15, z, 2.8, 0.1, 2, [0.42, 0, 0]);
        stone.box(
          0x8fb4d8,
          x + i * 3.2,
          11.2,
          z,
          2.7,
          0.02,
          0.06,
          [0.42, 0, 0],
        );
      }
    // Pennants over the forecourt.
    for (const z of [22, 37, 52]) {
      for (let i = 0; i < 14; i++) {
        const t = (i + 0.5) / 14,
          x = -259.5 + t * 31,
          y = 8.2 - 4 * t * (1 - t) * 1.6;
        shine.add(
          slab(
            [
              [-0.34, 0],
              [0.34, 0],
              [0, -0.8],
            ],
            0.03,
            0,
          ),
          [CORAL, SUN, TEAL, 0xf4ead0][i % 4],
          [x, y, z],
        );
      }
      for (const s of [-1, 1])
        stone.beam(
          0xe4e8ee,
          [-244 + s * 15.5, 0.8, z],
          [-244 + s * 15.5, 8.4, z],
          0.12,
        );
    }
    meshes(scene, stone, shine);
    pics.mesh(
      scene,
      new T.MeshBasicMaterial({ map: sheets(), side: T.DoubleSide }),
    );
    const links = mesh();
    links.wrapS = links.wrapT = T.RepeatWrapping;
    wire.mesh(
      scene,
      new T.MeshBasicMaterial({
        map: links,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        opacity: 0.55,
      }),
    );
  },
};
