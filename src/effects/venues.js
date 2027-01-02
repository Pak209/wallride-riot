// The look of the four halls one fights in: the dome, the car park, the
// old gym (`playhouse`) and the underground. Like themes.js, but with a roof over it all.
import { MARK } from "../core/name.js";
import * as T from "three";
import { Street, PAINTS } from "./street.js";
import { boxes, wedges, LIMIT, ROOF } from "../core/world.js";
import {
  INK,
  FONT,
  css,
  paint,
  rnd,
  facade,
  chevrons,
  roadUp,
  signs,
  roofPlan,
  floorPlan,
  Quads,
  Cubes,
  glow,
} from "./paint.js";
const { sin, cos, max, PI, round, abs } = Math;

const night = (background, near = 60, far = 190) => ({
  background,
  fog: [background, near, far],
  stops: [
    [-1, background],
    [1, background],
  ],
  stars: 0,
  disc: { at: [0, -60, 200], size: 1, color: "#000", spot: "#000", halo: 0 },
});
const flat = (map, o = {}) =>
  new T.MeshBasicMaterial({ map, side: T.DoubleSide, ...o });
// The roof over the whole hall, seen from below, with a picture that repeats
// every `every` metres.
function roof(scene, map, every, half = LIMIT + 0.5, y = ROOF + 0.05) {
  const q = new Quads();
  q.add(
    [-half, y, -half],
    [half, y, -half],
    [half, y, half],
    [-half, y, half],
    (half * 2) / every,
    (half * 2) / every,
  );
  return q.mesh(scene, flat(map));
}
const eachOf = (kind, f) =>
  boxes.forEach((b, i) => b.kind === kind && f(b, i, b.top - b.base));
const block = (cubes, b, color, grow = 0) =>
  cubes.add(
    color,
    b.x,
    (b.top + b.base) / 2,
    b.z,
    b.hx * 2 + grow,
    b.top - b.base,
    b.hz * 2 + grow,
  );
// A line round a block at height y.
const band = (cubes, b, color, y, h = 0.12, out = 0.03) => {
  for (const s of [-1, 1]) {
    cubes.add(color, b.x + s * (b.hx + out), y, b.z, 0.06, h, b.hz * 2 + 0.1);
    cubes.add(color, b.x, y, b.z + s * (b.hz + out), b.hx * 2 + 0.1, h, 0.06);
  }
};
const lid = (q, b, tint, scale = 4) =>
  q.add(
    [b.x - b.hx, b.top + 0.012, b.z + b.hz],
    [b.x + b.hx, b.top + 0.012, b.z + b.hz],
    [b.x + b.hx, b.top + 0.012, b.z - b.hz],
    [b.x - b.hx, b.top + 0.012, b.z - b.hz],
    (b.hx * 2) / scale,
    (b.hz * 2) / scale,
    tint,
  );
// Steps drawn into a slope that carries the skates.
const steps = (cubes, w, tones, rise = 0.24) => {
  const n = max(2, round(w.top / rise)),
    alongX = w.axis === "x",
    half = alongX ? w.hx : w.hz;
  for (let i = 0; i < n; i++) {
    const h = (w.top * (i + 0.5)) / n,
      l = w.s * (((i + 0.5) / n) * 2 - 1) * half;
    cubes.add(
      tones[i % tones.length],
      w.x + (alongX ? l : 0),
      h / 2 + 0.02,
      w.z + (alongX ? 0 : l),
      alongX ? (half * 2) / n : w.hx * 2,
      h,
      alongX ? w.hz * 2 : (half * 2) / n,
    );
  }
};
const words = (g, s, x, y, size, color, edge, wide) => {
  g.font = `italic 900 ${size}px ` + FONT;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  g.lineWidth = size * 0.16;
  if (edge) ((g.strokeStyle = edge), g.strokeText(s, x, y, wide));
  g.fillStyle = color;
  g.fillText(s, x, y, wide);
};
// A sheet of one picture in the air or on a wall, both sides.
const poster = (scene, map, w, h, x, y, z, turn = 0) => {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), flat(map, { fog: false }));
  m.position.set(x, y, z);
  m.rotation.y = turn;
  scene.add(m);
  return m;
};
const common = {
  leaves: [0x4a9a6a, 0x5fb07a],
  bulb: 0xfff0d0,
  pool: 0xffe0b0,
  tiles: () => roofPlan(),
};

// ------------------------------------------------------------------- the dome
const TEAM = [0x19b7ff, 0xff7a2a, 0xffffff, 0xffc83a];
export const dome = {
  ...common,
  here: new Set(["stage", "cube", "stand", "gantry", "tower"]),
  neon: [0xff7a2a, 0x19b7ff, 0xffffff, 0xffc83a],
  sky: night(0x0a1020, 60, 170),
  light: [0xdfeaff, 0x5a78b0, 2.3, 0xffffff, 2],
  ground: 0x0a1020,
  steel: 0x3a4a68,
  deck: [0x2a3a5c, 0x3d5078],
  banks: [0x1d3766, 0x274a86],
  roofs: [0x4a6aa0, 0x4a6aa0, 0x4a6aa0, 0x4a6aa0],
  slab: 0x0f1a30,
  facades: () =>
    ["#22345a", "#22345a", "#22345a", "#22345a"].map((c) =>
      facade(c, "#7fb4ff", ["#bfe4ff"]),
    ),
  ride: () => chevrons("#0f2148", "#ff7a2a", "#19b7ff", "#ffffff"),
  ramp: () => roadUp("#24457c", "#ff7a2a", "#ffffff"),
  roof: () => roofPlan("#5a7ab0"),
  signs: () => signs(),
  board: () =>
    paint(2048, 300, (g) => {
      // The boards round the rink.
      const sets = [
        ["#0f58c8", "#ffffff", "KAGARI DOME"],
        ["#ffffff", "#e8501a", MARK + " NIGHT"],
        ["#e8501a", "#ffffff", "ROLL ON"],
        ["#0b1a38", "#7fd8ff", "VOLT"],
      ];
      sets.forEach(([bg, ink, s], i) => {
        g.fillStyle = bg;
        g.fillRect(i * 512, 0, 512, 300);
        words(g, s, i * 512 + 256, 150, 104, ink, null, 470);
      });
      g.fillStyle = "#ffc83a";
      g.fillRect(0, 0, 2048, 14);
      g.fillStyle = "#0b1a38";
      g.fillRect(0, 280, 2048, 20);
    }),
  floor: () =>
    floorPlan((d) => {
      // Sprung boards, like a sports hall, with the rink's lines.
      d.fill("#c98a4c");
      for (let x = -42; x < 42; x += 0.5)
        for (let z = -42; z < 42; z += 3) {
          const o = (x * 2) % 2 ? 1.5 : 0;
          d.rect(
            ["#c4854a", "#cf9254", "#bd7d42", "#d49a5e"][(rnd() * 4) | 0],
            x + 0.01,
            x + 0.49,
            z + o + 0.02,
            z + o + 2.98,
          );
        }
      const w = "#fff8ea";
      d.disc("#0f58c8", 0, 0, 15.4);
      d.disc(w, 0, 0, 14.6);
      d.disc("#1a6ae0", 0, 0, 14.3);
      for (let i = 0; i < 12; i++) {
        const { g } = d;
        g.fillStyle = i % 2 ? "#0f58c8" : "#2478ee";
        g.beginPath();
        g.moveTo(d.X(0), d.X(0));
        g.arc(d.X(0), d.X(0), 14.2 * d.k, (i * PI) / 6, ((i + 1) * PI) / 6);
        g.fill();
      }
      for (const s of [-1, 1]) {
        d.line(w, 0.25, s * 25, -36, s * 25, 36);
        d.line(w, 0.25, -36, s * 25, 36, s * 25);
        d.line("#ff7a2a", 0.5, s * 27, -36, s * 27, 36);
        d.line("#ff7a2a", 0.5, -36, s * 27, 36, s * 27);
      }
      d.text("KAGARI", 0, -11.4, 3, "#fff8ea", "#0b1a38");
      d.text("DOME", 0, 11.4, 3, "#ffc83a", "#0b1a38");
    }, 2048),
  scenery({ scene, solid, neon, pools }) {
    const top = new Quads();
    eachOf("stage", (b) => {
      block(solid, b, 0x14264a);
      lid(top, b, 0x3a7af0);
      band(neon, b, 0xffc83a, b.top - 0.06);
    });
    eachOf("tower", (b) => {
      block(solid, b, 0x1c3158);
      lid(top, b, 0x5a86d8);
      for (const y of [2.6, 5, 7.4])
        band(neon, b, y === 5 ? 0xffffff : 0x19b7ff, y, 0.2);
      band(neon, b, 0xff7a2a, b.top - 0.06);
    });
    eachOf("gantry", (b) => {
      block(solid, b, 0x30415f);
      lid(top, b, 0x6a7ca8, 2);
      band(neon, b, 0xff7a2a, b.base + 0.06, 0.08);
      // Spots hang below it and throw their light on the floor.
      const along = b.hx > b.hz;
      for (let u = -24; u <= 24; u += 8) {
        const x = along ? u : b.x,
          z = along ? b.z : u;
        neon.add(0xffffff, x, b.base - 0.12, z, 0.7, 0.1, 0.7);
      }
    });
    // Seats on the front of the stands, a colour for each block of them.
    eachOf("stand", (b, i) => {
      block(solid, b, 0x20345c);
      lid(top, b, 0x86a4dc);
      band(neon, b, 0x19b7ff, b.top - 0.06);
      for (let y = 0.7; y < b.top - 0.4; y += 0.62)
        band(solid, b, y % 1.24 > 0.62 ? 0x2f6fd8 : 0xe8642a, y, 0.34, 0.04);
    });
    // The screens over the stage.
    const show = paint(
      1024,
      512,
      (g) => {
        const k = g.createLinearGradient(0, 0, 1024, 512);
        k.addColorStop(0, "#0f58c8");
        k.addColorStop(1, "#5a1ad8");
        g.fillStyle = k;
        g.fillRect(0, 0, 1024, 512);
        for (let i = 0; i < 9; i++) {
          g.fillStyle = i % 2 ? "rgba(255,122,42,.5)" : "rgba(255,255,255,.16)";
          g.beginPath();
          g.moveTo(i * 130, 0);
          g.lineTo(i * 130 + 60, 0);
          g.lineTo(i * 130 - 140, 512);
          g.lineTo(i * 130 - 200, 512);
          g.fill();
        }
        words(g, MARK + " NIGHT", 512, 190, 190, "#fff", "#0b1a38", 940);
        words(g, "LIVE FROM KAGARI", 512, 380, 88, "#ffc83a", "#0b1a38", 900);
      },
      false,
    );
    eachOf("cube", (b, i, tall) => {
      block(solid, b, 0x0b1020);
      lid(top, b, 0x4a5a80);
      for (const [x, z, t] of [
        [0, 1, 0],
        [0, -1, PI],
        [1, 0, PI / 2],
        [-1, 0, -PI / 2],
      ])
        poster(
          scene,
          show,
          b.hx * 2 - 0.3,
          tall - 0.6,
          b.x + x * (b.hx + 0.04),
          (b.top + b.base) / 2,
          b.z + z * (b.hz + 0.04),
          t,
        );
      band(neon, b, 0xffc83a, b.base + 0.1, 0.16);
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          solid.add(
            0x4a5a78,
            x * 3,
            (b.top + ROOF) / 2,
            z * 3,
            0.12,
            ROOF - b.top,
            0.12,
          );
    });
    top.mesh(scene, flat(roofPlan("#c8d4f0")));

    // The crowd: tiers behind the boards, all the way round.
    const crowd = [0, 1, 2].map(() => new Cubes()),
      skin = [0xf0c8a0, 0xc98f6c, 0x8a5a3c, 0xe8b890],
      wands = new Cubes(),
      // They face the arena, so nobody needs a back or an underside.
      fan = new T.BoxGeometry(),
      faces = [...fan.index.array];
    fan.setIndex([...faces.slice(0, 18), ...faces.slice(24, 30)]);
    for (let s = 0; s < 4; s++)
      for (let r = 0; r < 6; r++) {
        const d = LIMIT + 1.8 + r * 2.1,
          y = 6.6 + r * 1.35,
          at = (u, e = 0) =>
            [
              [u, d + e],
              [d + e, -u],
              [-u, -d - e],
              [-d - e, u],
            ][s];
        const [cx, cz] = at(0),
          inward = new T.Quaternion().setFromAxisAngle(
            new T.Vector3(0, 1, 0),
            [Math.PI, -Math.PI / 2, 0, Math.PI / 2][s],
          ),
          long = d * 2 + 1;
        solid.add(
          r % 2 ? 0x1b2c50 : 0x223660,
          cx,
          y - 1,
          cz,
          s % 2 ? 2.2 : long,
          2,
          s % 2 ? long : 2.2,
        );
        for (let u = -d + 0.6; u < d; u += 0.95) {
          if (rnd() < 0.22) continue;
          const [x, z] = at(u + rnd() * 0.3, rnd() * 0.3),
            to = crowd[(rnd() * 3) | 0],
            c =
              rnd() < 0.7
                ? TEAM[(rnd() * 4) | 0]
                : new T.Color().setHSL(rnd(), 0.5, 0.5).getHex();
          to.add(c, x, y + 0.42, z, 0.5, 0.84, 0.42, inward);
          to.add(skin[(rnd() * 4) | 0], x, y + 1.02, z, 0.3, 0.34, 0.3, inward);
          if (rnd() < 0.2)
            wands.add(
              TEAM[(rnd() * 4) | 0],
              x + 0.3,
              y + 1.4,
              z,
              0.07,
              0.5,
              0.07,
            );
        }
      }
    const rows = crowd.map((c) =>
        c.mesh(scene, new T.MeshStandardMaterial(), fan),
      ),
      light = wands.mesh(scene, new T.MeshBasicMaterial({ fog: false }));
    // Ribs under the roof, and rings of lamps.
    const far = LIMIT + 16;
    roof(
      scene,
      paint(256, 256, (g) => {
        g.fillStyle = "#18243f";
        g.fillRect(0, 0, 256, 256);
        g.strokeStyle = "#33486f";
        g.lineWidth = 10;
        g.strokeRect(0, 0, 256, 256);
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(256, 256);
        g.moveTo(256, 0);
        g.lineTo(0, 256);
        g.stroke();
      }),
      8,
      far,
      ROOF + 1.4,
    );
    for (let s = 0; s < 4; s++) {
      const q = [
        [0, far],
        [far, 0],
        [0, -far],
        [-far, 0],
      ][s];
      solid.add(
        0x131e38,
        q[0],
        11,
        q[1],
        s % 2 ? 0.4 : far * 2,
        24,
        s % 2 ? far * 2 : 0.4,
      );
    }
    for (let u = -36; u <= 36; u += 12)
      for (const [w, l, x, z] of [
        [far * 2, 0.4, 0, u],
        [0.4, far * 2, u, 0],
      ])
        solid.add(0x40557e, x, ROOF + 0.9, z, w, 0.6, l);
    for (const [r, n, c] of [
      [12, 16, 0xffffff],
      [27, 28, 0xdff0ff],
    ])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2;
        neon.add(c, cos(a) * r, ROOF + 0.5, sin(a) * r, 1.3, 0.16, 1.3);
      }
    for (const [x, z, c] of [
      [0, 0, 0xbfe0ff],
      [22, 22, 0xffb070],
      [-22, -22, 0xffb070],
      [22, -22, 0x70b8ff],
      [-22, 22, 0x70b8ff],
    ])
      pools.add(c, x, 0.04, z, 9, 1, 9);
    // Beams that sweep the hall.
    const beams = [0, 1, 2, 3].map((i) => {
      const m = new T.Mesh(
        new T.CylinderGeometry(0.2, 2.4, 22, 20, 1, true).translate(0, -11, 0),
        glow({ color: TEAM[i], opacity: 0.07 }),
      );
      m.position.set(i % 2 ? 26 : -26, ROOF + 0.6, i > 1 ? 26 : -26);
      scene.add(m);
      return m;
    });
    return (clock) => {
      rows.forEach(
        (m, i) => (m.position.y = max(0, sin(clock * 5 + i * 2.1)) * 0.16),
      );
      light.position.set(
        sin(clock * 4) * 0.12,
        max(0, sin(clock * 5)) * 0.16,
        0,
      );
      beams.forEach((m, i) =>
        m.rotation.set(
          sin(clock * 0.7 + i) * 0.5,
          0,
          cos(clock * 0.6 + i * 2) * 0.5,
        ),
      );
    };
  },
};

// --------------------------------------------------------------- the car park
const slabTop = () =>
  paint(512, 512, (g) => {
    g.fillStyle = "#8d9296";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 500; i++) {
      g.fillStyle =
        rnd() < 0.5 ? "rgba(255,255,255,.06)" : "rgba(20,25,30,.08)";
      g.fillRect(rnd() * 512, rnd() * 512, 4 + rnd() * 46, 2 + rnd() * 9);
    }
    g.strokeStyle = "rgba(30,34,40,.35)";
    g.lineWidth = 4;
    g.strokeRect(0, 0, 512, 512);
  });
const PAINT = [0xe8c22a, 0x2f8fd0, 0xd8483a]; // a colour for each floor
export const parking = {
  ...common,
  here: new Set(["floor", "column", "car", "core"]),
  neon: [0xffd23a, 0x4ac8ff, 0xff5a4a, 0xffffff],
  sky: night(0x14181c, 45, 140),
  light: [0xeef4ff, 0x6a7078, 2, 0xfff2d8, 1.5],
  ground: 0x14181c,
  steel: 0x4a5058,
  deck: [0x6a7076, 0x7a8086],
  banks: [0x6a7076, 0x6a7076],
  roofs: [0x8d9296, 0x8d9296, 0x8d9296, 0x8d9296],
  slab: 0x2a2e34,
  facades: () => [0, 1, 2, 3].map(() => facade("#6a7076", "#8d9296", ["#fff"])),
  ride: () => chevrons("#22262c", "#ffd23a", "#ffffff", "#ffd23a"),
  ramp: () => roadUp("#6a6f75", "#ffd23a", "#ffffff"),
  roof: slabTop,
  signs: () => signs(),
  board: () =>
    paint(2048, 772, (g, W, H) => {
      // Raw concrete with a painted band and the number of each floor.
      g.fillStyle = "#777d83";
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 900; i++) {
        g.fillStyle =
          rnd() < 0.5 ? "rgba(255,255,255,.05)" : "rgba(10,14,20,.07)";
        g.fillRect(rnd() * W, rnd() * H, 10 + rnd() * 90, 3 + rnd() * 26);
      }
      const y = (m) => H - (m / 14.5) * H;
      [0, 4.6, 9.2].forEach((base, f) => {
        g.fillStyle = css(PAINT[f]);
        g.fillRect(0, y(base + 1.5), W, y(base) - y(base + 1.5));
        g.fillStyle = "rgba(255,255,255,.9)";
        g.fillRect(0, y(base + 1.6), W, 5);
        for (let i = 0; i < 4; i++)
          words(
            g,
            "P" + (f + 1),
            i * 512 + 256,
            y(base + 2.75),
            108,
            css(PAINT[f]),
            "#22262c",
          );
        for (let i = 0; i < 40; i++) {
          g.fillStyle = "rgba(20,16,10,.16)";
          g.fillRect(rnd() * W, y(base + 1.5), 3 + rnd() * 6, 20 + rnd() * 60);
        }
      });
    }),
  floor: () =>
    floorPlan((d) => {
      d.fill("#565b61");
      d.speckle(3600, "rgba(230,240,255,.05)", "rgba(0,4,10,.12)");
      for (let i = 0; i < 40; i++)
        d.disc(
          "rgba(12,12,16,.2)",
          rnd() * 74 - 37,
          rnd() * 74 - 37,
          0.4 + rnd() * 1.4,
        );
      const w = "#f2f0e2";
      for (const s of [-1, 1])
        for (let x = -36; x <= 36; x += 4)
          d.rect(w, x - 0.07, x + 0.07, s > 0 ? 32 : -37.6, s > 0 ? 37.6 : -32);
      // A sunken court: brick, with an arrow on each way in.
      for (let x = -25; x < 25; x += 1)
        for (let z = -13.5; z < 13.5; z += 0.5)
          d.rect(
            ["#8a5548", "#96604f", "#7d4b41"][(rnd() * 3) | 0],
            x + ((z * 2) & 1 ? 0.5 : 0) + 0.02,
            x + ((z * 2) & 1 ? 0.5 : 0) + 0.98,
            z + 0.02,
            z + 0.48,
          );
      d.disc("#ffd23a", 0, 0, 6);
      d.disc("#22262c", 0, 0, 5.5);
      d.text("P1", 0, 0, 6, "#ffd23a", "#22262c");
      for (const s of [-1, 1]) {
        d.line("#ffd23a", 0.18, -30, s * 26, 30, s * 26, 1.4);
        d.line("#ffd23a", 0.18, s * 31, -20, s * 31, 20, 1.4);
      }
    }, 2048),
  scenery({ scene, solid, neon, pools }) {
    const tops = new Quads(),
      street = new Street();
    boxes.forEach((b, i) => {
      if (b.kind === "floor") {
        const f = b.top > 5 ? 2 : 1;
        block(solid, b, 0x7c8287);
        lid(tops, b, f === 2 ? 0xf0e4e2 : 0xe2ecf4, 5);
        band(solid, b, PAINT[f], b.top - 0.25, 0.42, 0.02);
        // Tubes under it, one to a bay.
        for (let x = b.x - b.hx + 3; x < b.x + b.hx; x += 7.5)
          for (let z = b.z - b.hz + 3; z < b.z + b.hz; z += 7)
            neon.add(
              (x * 7 + z) % 5 < 0.4 ? 0x9ab0c0 : 0xf4fbff,
              x,
              b.base - 0.06,
              z,
              2.2,
              0.06,
              0.18,
            );
      } else if (b.kind === "column") {
        const f = b.base > 9 ? 2 : b.base > 4 ? 1 : 0;
        block(solid, b, 0x9aa0a4);
        solid.add(PAINT[f], b.x, b.base + 0.8, b.z, 0.94, 1.6, 0.94);
        for (const y of [0.35, 0.95])
          solid.add(INK, b.x, b.base + y, b.z, 0.96, 0.2, 0.96);
      } else if (b.kind === "core") {
        block(solid, b, 0x656b70);
        band(solid, b, 0xffd23a, 1.1, 0.24, 0.02);
      } else if (b.kind === "car") {
        // Nose to the wall, every one a little askew.
        street.put(
          "car",
          b.x,
          b.base,
          b.z,
          (b.z > 0 ? -PI / 2 : PI / 2) + 0.05 * sin(i * 5),
          1,
          i % 5,
          i % 5 === 4 ? 0xe8b02a : PAINTS[i % 8],
        );
      }
    });
    tops.mesh(scene, flat(slabTop()));
    const cars = street.mesh(scene);
    // Bays on the floors above, too.
    for (const y of [4.6, 9.2])
      for (const s of [-1, 1])
        for (let x = -36; x <= 36; x += 4)
          solid.add(0xf2f0e2, x, y + 0.02, s * 35, 0.14, 0.02, 5);
    for (const [x, z] of [
      [-20, 0],
      [20, 0],
      [0, 10],
      [0, -10],
    ])
      pools.add(0xd8ecff, x, 0.04, z, 6, 1, 5);
    // Open sky lights over the court, ducts and pipes under the roof.
    roof(
      scene,
      paint(512, 512, (g) => {
        g.fillStyle = "#5c6267";
        g.fillRect(0, 0, 512, 512);
        g.fillStyle = "#4b5156";
        for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 34, 512);
        g.fillStyle = "rgba(255,255,255,.05)";
        for (let i = 0; i < 4; i++) g.fillRect(i * 128 + 34, 0, 6, 512);
      }),
      12,
    );
    for (const x of [-20, -10, 10, 20])
      neon.add(0xdff0ff, x, ROOF - 0.05, 0, 4, 0.1, 16);
    for (const z of [-16, 16]) {
      solid.add(0xa8b0b6, 0, ROOF - 0.5, z, 76, 0.7, 0.9);
      solid.add(0xc8442c, 0, ROOF - 0.35, z + 1.2, 76, 0.16, 0.16);
    }
    // Exit signs, one of them about to go.
    const exit = paint(256, 96, (g) => {
      g.fillStyle = "#0f8a52";
      g.fillRect(0, 0, 256, 96);
      words(g, "EXIT", 150, 50, 62, "#fff");
      g.fillStyle = "#fff";
      g.fillRect(20, 26, 30, 44);
    });
    const lit = [-1, 1].map((s) =>
      poster(scene, exit, 2.4, 0.9, s * 26.2, 3.5, 0, (s * PI) / 2),
    );
    return (clock, sim, eye) => {
      if (eye) cars(eye);
      lit[0].material.color.setScalar(
        sin(clock * 19) + sin(clock * 6.1) > 1.4 ? 0.35 : 1,
      );
    };
  },
};

// ------------------------------------------------------------- the old gym
// A sports hall that was locked up years ago: brick and concrete, court lines
// that wear off, a roof with holes, and the crew's lamp that still burns.
const RUST = [0x7a4a30, 0x8f5a36, 0x6a4230, 0x9a6a44],
  GRASS = [0x5a6a34, 0x6f7a3a, 0x48582e],
  CHALK = "#cfc8b8",
  SUN = "#f2c430"; // the crew's yellow
// Stains that run down from the top, and chips.
const grime = (g, w, h, runs, a = 0.16) => {
  for (let i = 0; i < runs; i++) {
    const x = rnd() * w,
      y = rnd() * h * 0.5,
      l = h * (0.15 + rnd() * 0.45),
      k = g.createLinearGradient(0, y, 0, y + l);
    k.addColorStop(0, `rgba(24,18,20,${a})`);
    k.addColorStop(1, "rgba(24,18,20,0)");
    g.fillStyle = k;
    g.fillRect(x, y, w * (0.006 + rnd() * 0.02), l);
  }
};
const crack = (g, x, y, l, turn, width = 3) => {
  g.strokeStyle = "rgba(20,16,20,.55)";
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 0; i < 7; i++) {
    turn += (rnd() - 0.5) * 1.3;
    g.lineTo((x += (cos(turn) * l) / 7), (y += (sin(turn) * l) / 7));
  }
  g.stroke();
};
const bricks = (g, x0, y0, w, h, a, tones, mortar) => {
  g.fillStyle = mortar;
  g.fillRect(x0, y0, w, h);
  for (let r = 0; r * a < h; r++)
    for (let c = -1; c * a * 2.5 < w; c++) {
      g.fillStyle = tones[(rnd() * tones.length) | 0];
      const x = x0 + c * a * 2.5 + (r % 2) * a * 1.25;
      g.fillRect(
        max(x0, x),
        y0 + r * a,
        Math.min(a * 2.5 - 2, x0 + w - max(x0, x)),
        Math.min(a - 2, h - r * a),
      );
    }
};
const BRICK = ["#6e3a32", "#7a4238", "#64342e", "#84493c", "#5a302c"];
// What is on the blocks: four pictures in one, so that it is one draw.
//   0 concrete   1 brick   2 lockers   3 a vaulting box
const surfaces = () =>
  paint(
    2048,
    512,
    (g) => {
      g.fillStyle = "#8d8880";
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 240; i++) {
        g.fillStyle = `rgba(${rnd() < 0.5 ? "40,34,36" : "190,184,170"},.07)`;
        g.fillRect(rnd() * 480, rnd() * 490, 12 + rnd() * 20, 4 + rnd() * 18);
      }
      g.fillStyle = "rgba(40,32,36,.4)";
      g.fillRect(0, 0, 512, 5);
      g.fillRect(0, 254, 512, 4);
      for (let i = 0; i < 4; i++)
        crack(g, 60 + i * 110, 60 + rnd() * 300, 150, rnd() * 6);
      bricks(g, 512, 0, 512, 512, 32, BRICK, "#3a2826");
      // Lockers in a green that comes off, some of them open.
      for (let i = 0; i < 6; i++) {
        const x = 1024 + i * 85.3,
          open = i === 2 || i === 5;
        g.fillStyle = open
          ? "#1a1a1c"
          : ["#4d6a5e", "#456055", "#547064"][i % 3];
        g.fillRect(x, 0, 84, 512);
        g.fillStyle = "#22282a";
        g.fillRect(x, 0, 4, 512);
        g.fillRect(x, 0, 84, 8);
        if (open) {
          g.fillStyle = "#3a4a44";
          g.fillRect(x + 4, 8, 16, 504);
          g.fillRect(x + 20, 130, 64, 8);
          continue;
        }
        for (let k = 0; k < 4; k++) g.fillRect(x + 22, 48 + k * 16, 42, 6);
        g.fillStyle = "#b8b0a0";
        g.fillRect(x + 64, 240, 9, 46);
        for (let k = 0; k < 5; k++) {
          g.fillStyle = "rgba(140,74,36,.75)";
          g.fillRect(x + 6 + rnd() * 60, 380 + rnd() * 120, 8 + rnd() * 16, 9);
        }
      }
      // A vaulting box: planks, a worn leather top.
      for (let r = 0; r < 5; r++) {
        const y = 92 + r * 84;
        g.fillStyle = ["#9a6c3e", "#8c6038", "#a07446"][r % 3];
        g.fillRect(1536, y, 512, 80);
        g.fillStyle = "#3a2618";
        g.fillRect(1536, y + 80, 512, 4);
        g.fillRect(1720, y + 26, 144, 24);
        g.fillStyle = "rgba(50,28,14,.28)";
        for (let k = 0; k < 9; k++)
          g.fillRect(1536 + rnd() * 400, y + rnd() * 74, 40 + rnd() * 110, 3);
      }
      g.fillStyle = "#4a2c26";
      g.fillRect(1536, 0, 512, 92);
      g.fillStyle = "#6a4036";
      g.fillRect(1536, 12, 512, 20);
      g.save();
      g.beginPath();
      g.rect(0, 0, 2048, 512);
      g.clip();
      grime(g, 2048, 512, 90, 0.22);
      g.restore();
    },
    false,
  );
// The four sides of a block with picture `n` of `surfaces`, `wide` metres of wall
// to a picture and `tall` up.
const clad = (q, b, n, wide, tall, tint = 0xffffff) => {
  const o = 0.012,
    h = b.top - b.base,
    X = [b.x - b.hx - o, b.x + b.hx + o],
    Z = [b.z - b.hz - o, b.z + b.hz + o],
    e = 0.002;
  for (const [x0, z0, x1, z1, k] of [
    [X[0], Z[1], X[1], Z[1], 0.82],
    [X[1], Z[0], X[0], Z[0], 1],
    [X[1], Z[1], X[1], Z[0], 0.9],
    [X[0], Z[0], X[0], Z[1], 0.74],
  ]) {
    const l = Math.hypot(x1 - x0, z1 - z0),
      across = max(1, round(l / wide)),
      up = max(1, round(h / tall)),
      c = new T.Color(tint).multiplyScalar(k).getHex();
    for (let i = 0; i < across; i++)
      for (let r = 0; r < up; r++) {
        const at = (a, y) => [
            x0 + (x1 - x0) * a,
            b.base + y,
            z0 + (z1 - z0) * a,
          ],
          a = i / across,
          d = (i + 1) / across;
        q.add(
          at(a, (h * r) / up),
          at(d, (h * r) / up),
          at(d, (h * (r + 1)) / up),
          at(a, (h * (r + 1)) / up),
          (n + 1) / 4 - e,
          1,
          c,
          1,
          n / 4 + e,
          0,
        );
      }
  }
};
// The crew's sign, as it is on the wall of their court: a block, a plus, a dot
// and a roof, `s` across, standing on x, y.
const tower = (g, x, y, s) => {
  g.fillStyle = SUN;
  g.beginPath();
  g.roundRect(x - s * 0.52, y - s * 0.55, s * 1.04, s * 0.53, s * 0.07);
  g.roundRect(x - s * 0.44, y - s * 1.28, s * 0.9, s * 0.69, s * 0.07);
  g.roundRect(x - s * 0.4, y - s * 2, s * 0.84, s * 0.68, s * 0.07);
  g.fill();
  g.beginPath();
  g.moveTo(x - s * 0.58, y - s * 2.04);
  g.lineTo(x - s * 0.1, y - s * 2.76);
  g.lineTo(x + s * 0.56, y - s * 2.16);
  g.fill();
  g.fillStyle = "#2c2424";
  g.fillRect(x - s * 0.08, y - s * 1.17, s * 0.18, s * 0.47);
  g.fillRect(x - s * 0.22, y - s * 1.02, s * 0.46, s * 0.18);
  g.beginPath();
  g.arc(x + s * 0.02, y - s * 1.66, s * 0.22, 0, 7);
  g.fill();
};
export const playhouse = {
  ...common,
  here: new Set(["soft", "abc", "tower", "bridge", "slide"]),
  neon: [0xf2c430, 0xff8a3a, 0xf2c430, 0xffd890],
  sky: night(0x2a2036, 70, 230),
  light: [0xd8c8ea, 0x7a5a58, 2.3, 0xffd8a0, 2],
  ground: 0x4a464c,
  steel: 0x6a4a38,
  deck: [0x8d8880, 0x6e6a68],
  banks: [0x7a4a30, 0x5a5458],
  roofs: [0x8d8880, 0x8d8880, 0x8d8880, 0x8d8880],
  slab: 0x332a30,
  facades: () => [0, 1, 2, 3].map(() => facade("#6e3a32", "#8d8880", ["#fc8"])),
  ride: () => chevrons("#2a2429", "#c2562a", "#e0a92c", "#a89c8c"),
  ramp: () => roadUp("#6a4c34", "#e0a92c", "#8d8880"),
  roof: () => roofPlan("#8d8880"),
  signs: () => signs(),
  board: () =>
    paint(2048, 954, (g, W, H) => {
      const foot = 600;
      bricks(g, 0, 0, W, foot, 21, BRICK, "#3a2826");
      g.fillStyle = "#77736e";
      g.fillRect(0, foot, W, H - foot);
      g.fillStyle = "#98928a";
      g.fillRect(0, foot - 14, W, 22);
      for (let x = 0; x < W; x += 256) {
        g.fillStyle = "rgba(30,24,28,.3)";
        g.fillRect(x, foot + 8, 4, H);
      }
      // High windows on the dusk, most of them broken.
      for (let i = 0; i < 6; i++) {
        const x = 90 + i * 340 + (i > 2 ? 60 : 0);
        if (i === 2) continue; // the sign is here
        g.fillStyle = "#98928a";
        g.fillRect(x - 14, 128, 228, 240);
        const k = g.createLinearGradient(0, 140, 0, 350);
        k.addColorStop(0, "#3a2f6a");
        k.addColorStop(0.6, "#a04a6a");
        k.addColorStop(1, "#f08a4a");
        for (let c = 0; c < 4; c++)
          for (let r = 0; r < 4; r++) {
            const a = x + c * 50,
              b = 140 + r * 54;
            g.fillStyle = "#1e1a24";
            g.fillRect(a, b, 50, 54);
            const what = rnd();
            g.fillStyle = what < 0.5 ? k : what < 0.75 ? "#4a4a5c" : "#7a5a3c";
            if (what < 0.5 && rnd() < 0.5) {
              // A pane with a hole in it.
              g.beginPath();
              g.moveTo(a + 4, b + 4);
              g.lineTo(a + 46, b + 4 + rnd() * 20);
              g.lineTo(a + 24 + rnd() * 10, b + 30);
              g.lineTo(a + 44, b + 50);
              g.lineTo(a + 4, b + 50);
              g.fill();
            } else g.fillRect(a + 4, b + 4, 42, 46);
          }
      }
      // Stands for the crowd that stays away, folded to the wall.
      for (const x of [60, 1500])
        for (let r = 0; r < 6; r++) {
          const y = 905 - r * 36;
          g.fillStyle = "#2a2428";
          g.fillRect(x + r * 9, y, 480 - r * 18, 36);
          g.fillStyle = ["#8a5a38", "#7a5034", "#966640"][r % 3];
          g.fillRect(x + r * 9, y, 480 - r * 18, 13);
        }
      // Doors, chained.
      g.fillStyle = "#3c4a48";
      g.fillRect(1150, 700, 220, 254);
      g.fillStyle = "#22282a";
      g.fillRect(1256, 700, 8, 254);
      for (const x of [1180, 1290]) g.fillRect(x, 740, 52, 70);
      g.strokeStyle = "#a89c8c";
      g.lineWidth = 7;
      g.strokeRect(1232, 832, 56, 18);
      tower(g, 830, 890, 220);
      // Names over names.
      g.save();
      g.translate(1040, 560);
      g.rotate(-0.05);
      words(g, MARK, 190, 0, 130, "#d8cfc0", "#2c2424");
      g.restore();
      g.save();
      g.translate(300, 590);
      g.rotate(0.03);
      words(g, "NO WHISTLE", 0, 0, 84, "#c2562a", "#2c2424");
      g.restore();
      grime(g, W, H, 150, 0.3);
      for (let i = 0; i < 9; i++)
        crack(g, rnd() * W, foot + 30 + rnd() * 200, 220, rnd() * 6, 4);
      // Weeds along the foot of the wall.
      for (let i = 0; i < 420; i++) {
        const x = rnd() * W,
          h = 14 + rnd() * 46 * (0.5 + 0.5 * sin(x / 90));
        g.strokeStyle = css(GRASS[i % 3]);
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(x, H);
        g.lineTo(x + (rnd() - 0.5) * 22, H - h);
        g.stroke();
      }
    }),
  floor: () =>
    floorPlan((d) => {
      // Red round the edge, grey where they played.
      d.fill("#6a3a34");
      d.rect("#57555c", -27, 27, -29, 29);
      d.speckle(5200, "rgba(20,16,24,.16)", "rgba(200,190,180,.07)", 16, 9);
      for (let i = 0; i < 26; i++) {
        const x = rnd() * 62 - 33,
          z = rnd() * 62 - 33;
        d.rect(
          i % 2 ? "rgba(36,34,42,.42)" : "rgba(140,134,128,.2)",
          x,
          x + 1.5 + rnd() * 4,
          z,
          z + 1.5 + rnd() * 3,
        );
      }
      const g = d.g,
        ring = (c, x, z, r, w, a = 0, e = 7) => {
          g.strokeStyle = c;
          g.lineWidth = w * d.k;
          g.beginPath();
          g.arc(d.X(x), d.X(z), r * d.k, a, e);
          g.stroke();
        };
      // The court: edge, half-way line, keys and the arcs round them.
      const w = 0.2;
      g.strokeStyle = CHALK;
      g.lineWidth = w * d.k;
      g.strokeRect(d.X(-26), d.X(-28), 52 * d.k, 56 * d.k);
      d.line(CHALK, w, -26, 0, 26, 0);
      for (const s of [-1, 1]) {
        g.strokeStyle = CHALK;
        g.strokeRect(d.X(-5), d.X(s > 0 ? 17 : -28), 10 * d.k, 11 * d.k);
        ring(CHALK, 0, s * 17, 5, w);
        ring(CHALK, 0, s * 27, 15, w, s > 0 ? PI : 0, s > 0 ? PI * 2 : PI);
      }
      ring(SUN, 0, 0, 9.4, 0.34);
      ring(CHALK, 0, 0, 14.6, w);
      // The crew's sign, sprayed on.
      for (const s of [-1, 1]) {
        g.save();
        g.translate(d.X(s * 24), d.X(s * 6));
        g.rotate(PI);
        tower(g, 0, 2.4 * d.k, 2 * d.k);
        g.restore();
      }
      d.text(MARK, 16, -25, 3, CHALK, "#3a3238");
      // What the years took off the paint.
      for (let i = 0; i < 1500; i++) {
        g.fillStyle = `rgba(${rnd() < 0.5 ? "70,68,76" : "84,80,86"},.8)`;
        g.fillRect(
          rnd() * d.S,
          rnd() * d.S,
          (0.06 + rnd() * 0.3) * d.k,
          (0.05 + rnd() * 0.18) * d.k,
        );
      }
      for (let i = 0; i < 46; i++)
        crack(
          g,
          rnd() * d.S,
          rnd() * d.S,
          (4 + rnd() * 9) * d.k,
          rnd() * 7,
          0.07 * d.k,
        );
      // Wet under the holes in the roof.
      for (const [x, z, r] of [
        [-9, 13, 2.3],
        [25, -22, 2.8],
        [-25, 24, 2],
      ]) {
        g.fillStyle = "rgba(44,38,66,.75)";
        g.beginPath();
        g.ellipse(d.X(x), d.X(z), r * d.k, r * 0.6 * d.k, 0.4, 0, 7);
        g.fill();
        g.fillStyle = "rgba(200,110,120,.3)";
        g.beginPath();
        g.ellipse(d.X(x), d.X(z), r * 0.6 * d.k, r * 0.2 * d.k, 0.4, 0, 7);
        g.fill();
      }
    }, 2048),
  scenery({ scene, solid, neon, pools }) {
    const skin = new Quads(),
      tops = new Quads(),
      // A strip that is cheap: a lid on a block.
      cap = (b, c, h = 0.18, out = 0.12) =>
        solid.add(
          c,
          b.x,
          b.top - h / 2 + 0.01,
          b.z,
          (b.hx + out) * 2,
          h,
          (b.hz + out) * 2,
        );
    let n = 0;
    boxes.forEach((b) => {
      if (b.kind === "soft") {
        const end = b.top > 4 && b.top < 5.5;
        // Lockers under the decks at the ends; in the middle, a stand of concrete.
        clad(skin, b, end ? 2 : b.top > 5.5 ? 1 : 0, end ? 5 : 4, end ? 5 : 3);
        lid(tops, b, end ? 0x9a948a : 0xa8a298);
        if (end) band(solid, b, 0xe0a92c, b.top - 0.1, 0.2, 0.04);
        else if (b.top < 4) band(solid, b, 0xe0a92c, b.top - 0.12, 0.24, 0.03);
      } else if (b.kind === "tower") {
        clad(skin, b, 1, 4, 4);
        lid(tops, b, 0x8d8880);
        cap(b, 0x8d8880, 0.3, 0.1);
        for (const y of [0.35, 4.3]) band(solid, b, 0x77736e, y, 0.5, 0.03);
        // A hoop on the side that looks along the court: board, ring, net.
        const s = -Math.sign(b.z),
          z = b.z + s * b.hz,
          y = 5.2;
        solid.add(RUST[n++ % 4], b.x, y + 0.2, z + s * 0.3, 0.3, 0.3, 0.6);
        solid.add(0xd8cfc0, b.x, y + 0.6, z + s * 0.62, 3, 1.9, 0.1);
        for (const [x, q, w, h] of [
          [0, 0.72, 1, 0.08],
          [0, 0.04, 1, 0.08],
          [-0.46, 0.38, 0.08, 0.7],
          [0.46, 0.38, 0.08, 0.7],
        ])
          solid.add(0x8a3a2a, b.x + x, y + q, z + s * 0.68, w, h, 0.04);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * PI * 2,
            turn = new T.Quaternion().setFromAxisAngle(
              new T.Vector3(0, 1, 0),
              -a,
            ),
            at = (r) => [b.x + cos(a) * r, z + s * 1.3 + sin(a) * r];
          const [x, q] = at(0.5);
          solid.add(0xc2562a, x, y, q, 0.06, 0.07, 0.34, turn);
          if (i % 2 || n % 2) {
            const [u, v] = at(0.42);
            solid.add(0xb8b0a0, u, y - 0.36, v, 0.03, 0.7, 0.03, turn);
          }
        }
      } else if (b.kind === "abc") {
        clad(skin, b, 3, 4, b.top);
        cap(b, 0x5a342c, 0.34, 0.06);
      } else if (b.kind === "bridge") {
        // A gantry of old steel, its lamps out but for one in three.
        solid.add(RUST[0], b.x, b.top - 0.06, b.z, b.hx * 2, 0.12, b.hz * 2);
        for (const s of [-1, 1]) {
          const z = b.z + s * (b.hz - 0.08);
          solid.add(RUST[2], b.x, b.base + 0.06, z, b.hx * 2, 0.12, 0.16);
          solid.add(RUST[1], b.x, b.top - 0.2, z, b.hx * 2, 0.16, 0.16);
          for (let x = -14; x <= 14; x += 2)
            solid.add(RUST[3], x, (b.top + b.base) / 2, z, 0.1, 0.6, 0.1);
        }
        solid.add(
          0x2a2428,
          b.x,
          b.base + 0.2,
          b.z,
          b.hx * 2,
          0.06,
          b.hz * 2 - 0.3,
        );
        for (let x = -12, i = 0; x <= 12; x += 4, i++) {
          const on = (i + (b.z > 0)) % 3 === 0;
          (on ? neon : solid).add(
            on ? 0xffd890 : 0x3a3438,
            x,
            b.base - 0.12,
            b.z,
            1.3,
            0.16,
            0.4,
          );
          if (on) pools.add(0xffb050, x, 0.05, b.z, 3.6, 1, 3.6);
        }
      }
    });
    // Ramps knocked together from plywood, patched with other plywood.
    for (const w of wedges) {
      if (w.kind !== "slide") continue;
      const alongX = w.axis === "x",
        half = alongX ? w.hx : w.hz,
        side = alongX ? w.hz : w.hx,
        at = (l, k, y) =>
          alongX ? [w.x + l, y, w.z + k] : [w.x + k, y, w.z + l],
        lo = -w.s * half,
        hi = w.s * half,
        rise = (t) => w.top * t + 0.02,
        go = (t) => lo + (hi - lo) * t,
        sheet = (t0, t1, k0, k1, c, up = 0) =>
          tops.add(
            at(go(t0), k0, rise(t0) + up),
            at(go(t0), k1, rise(t0) + up),
            at(go(t1), k1, rise(t1) + up),
            at(go(t1), k0, rise(t1) + up),
            1,
            1,
            c,
          );
      for (let i = 0; i < 4; i++)
        for (const [k0, k1, j] of [
          [-side, 0, 0],
          [0, side, 1],
        ])
          sheet(
            i / 4,
            (i + 1) / 4,
            k0,
            k1,
            [0xb08a5c, 0x9c7850, 0xba9668, 0x8c6a48][(i * 3 + j + w.id) % 4],
          );
      sheet(0.3, 0.46, -side * 0.7, -side * 0.1, 0x7a8078, 0.012);
      for (const k of [-side, side]) {
        tops.add(
          at(lo, k, 0),
          at(hi, k, 0),
          at(hi, k, w.top),
          at(lo, k, 0.01),
          3,
          1,
          0x6a4c34,
          0.8,
        );
        const len = Math.hypot(w.top, half * 2),
          tilt = new T.Quaternion().setFromUnitVectors(
            new T.Vector3(0, 0, 1),
            new T.Vector3(
              alongX ? (w.s * half * 2) / len : 0,
              w.top / len,
              alongX ? 0 : (w.s * half * 2) / len,
            ),
          ),
          m = at(0, k, w.top / 2 + 0.03);
        solid.add(0xe0a92c, m[0], m[1], m[2], 0.14, 0.12, len, tilt);
      }
    }
    skin.mesh(scene, flat(surfaces()));
    tops.mesh(scene, flat(roofPlan("#e8e4dc")));
    // Old mats and flat balls where the kit was kept, along both long walls.
    const mats = [0x3f5a78, 0x8a3a34, 0x4a6a5a, 0x54606e];
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const turn = new T.Quaternion().setFromAxisAngle(
          new T.Vector3(0, 1, 0),
          (rnd() - 0.5) * 0.5,
        );
        solid.add(
          mats[(i + (s > 0)) % 4],
          s * (31.4 + rnd() * 2.4),
          0.09,
          i * 2.7 - 5.4,
          3.4,
          0.18,
          2,
          turn,
        );
      }
    const balls = new Cubes();
    for (const [x, z, y] of [
      [29, 3, 1],
      [30.2, -5.4, 0.55],
      [-29.4, 1, 1],
      [-28.6, -6.6, 0.5],
      [-34.6, 7.6, 1],
      [34.8, 8, 0.6],
      [13, -27.4, 1],
      [-15.6, 27.8, 0.7],
    ])
      balls.add(0xb0592a, x, 0.15 * y, z, 0.32, 0.32 * y, 0.32);
    balls.mesh(
      scene,
      new T.MeshStandardMaterial({ roughness: 0.8 }),
      new T.SphereGeometry(0.5, 10, 7),
    );
    // Weeds that came up through the cracks and along the walls.
    const weeds = new Cubes(),
      tuft = (x, z, size) => {
        for (let i = 0; i < 5; i++) {
          const a = rnd() * 7,
            lean = new T.Quaternion().setFromEuler(
              new T.Euler((rnd() - 0.5) * 0.9, a, (rnd() - 0.5) * 0.9),
            ),
            h = size * (0.5 + rnd() * 0.7);
          weeds.add(
            GRASS[(rnd() * 3) | 0],
            x + cos(a) * 0.14,
            h * 0.42,
            z + sin(a) * 0.14,
            0.1,
            h,
            0.05,
            lean,
          );
        }
      };
    for (let i = 0; i < 64; i++) {
      const u = rnd() * 70 - 35,
        s = i % 2 ? 1 : -1;
      if (i % 4 < 2) tuft(s * 35.6, u, 0.6 + rnd() * 0.5);
      else if (abs(u) > 15) tuft(u, s * 35.6, 0.6 + rnd() * 0.5);
    }
    for (const [x, z] of [
      [-15.6, 9.4],
      [15.4, -9.6],
      [26, 24.6],
      [-26.4, -24.2],
      [9.4, 27.6],
      [-10, -27],
      [24.6, 0.8],
      [-24.4, -2],
    ])
      tuft(x, z, 0.42);
    weeds.mesh(
      scene,
      new T.MeshStandardMaterial(),
      new T.ConeGeometry(0.5, 1, 3),
    );
    // Wire before the walls, torn in places.
    const wire = new Quads();
    for (const s of [-1, 1])
      for (const [a, b] of [
        [-28, -8],
        [9, 27],
      ]) {
        const p = (u, y) => [s * 35.75, y, u];
        wire.add(p(a, 0), p(b, 0), p(b, 3.6), p(a, 3.6), (b - a) * 1.6, 5.8);
        for (let u = a; u <= b; u += (b - a) / 4)
          solid.add(RUST[1], s * 35.72, 1.85, u, 0.1, 3.7, 0.1);
        solid.add(RUST[1], s * 35.72, 3.65, (a + b) / 2, 0.1, 0.1, b - a);
      }
    wire.mesh(
      scene,
      flat(
        paint(64, 64, (g) => {
          g.strokeStyle = "#b0a090";
          g.lineWidth = 5;
          g.beginPath();
          for (const [a, b, c, e] of [
            [0, 0, 64, 64],
            [64, 0, 0, 64],
          ])
            (g.moveTo(a, b), g.lineTo(c, e));
          g.stroke();
        }),
        { alphaTest: 0.4 },
      ),
    );
    // The roof: sheet steel with holes on the dusk, and the beams that hold it.
    roof(
      scene,
      paint(
        1024,
        1024,
        (g) => {
          g.fillStyle = "#332d38";
          g.fillRect(0, 0, 1024, 1024);
          for (let x = 0; x < 1024; x += 16) {
            g.fillStyle = x % 32 ? "#2c2731" : "#3b343f";
            g.fillRect(x, 0, 9, 1024);
          }
          for (const [x, y, w, h] of [
            [330, 560, 210, 180],
            [760, 130, 170, 200],
            [90, 770, 200, 130],
            [600, 800, 130, 100],
            [150, 190, 120, 150],
          ]) {
            const k = g.createLinearGradient(x, y, x + w, y + h);
            k.addColorStop(0, "#34306e");
            k.addColorStop(0.55, "#8a447a");
            k.addColorStop(1, "#e8845a");
            g.fillStyle = k;
            g.strokeStyle = "#6a4230";
            g.lineWidth = 7;
            g.beginPath();
            for (let i = 0; i < 14; i++) {
              const a = (i / 14) * PI * 2,
                r = 0.38 + rnd() * 0.14;
              g.lineTo(x + w / 2 + cos(a) * w * r, y + h / 2 + sin(a) * h * r);
            }
            g.closePath();
            g.stroke();
            g.fill();
            g.fillStyle = "#fff4e0";
            for (let i = 0; i < 4; i++)
              g.fillRect(
                x + w * (0.32 + rnd() * 0.3),
                y + h * (0.3 + rnd() * 0.3),
                3,
                3,
              );
          }
        },
        false,
      ),
      LIMIT * 2 + 1,
    );
    for (const z of [-30, -18, -6, 6, 18, 30]) {
      solid.add(RUST[2], 0, ROOF - 0.15, z, LIMIT * 2, 0.3, 0.3);
      solid.add(RUST[0], 0, ROOF - 1.7, z, LIMIT * 2, 0.2, 0.2);
      for (let i = 0; i < 18; i++)
        solid.add(
          RUST[i % 4],
          -34 + i * 4,
          ROOF - 0.92,
          z,
          0.12,
          2.5,
          0.12,
          new T.Quaternion().setFromAxisAngle(
            new T.Vector3(0, 0, 1),
            i % 2 ? 0.9 : -0.9,
          ),
        );
    }
    // The crew's lamps, which swing, and ropes nobody climbs.
    const lamps = new T.Group(),
      metal = new T.MeshStandardMaterial({ color: 0x3a3438 }),
      bulb = new T.MeshBasicMaterial({ color: 0xffe0a0, fog: false }),
      beam = glow({ color: 0xffb050, opacity: 0.07 });
    for (const [x, z] of [
      [-11, 0],
      [11, 0],
      [0, 27],
      [0, -27],
    ]) {
      const l = new T.Group();
      l.position.set(x, ROOF - 1.7, z);
      for (const [g, m, y] of [
        [new T.CylinderGeometry(0.03, 0.03, 2, 5), metal, -1],
        [new T.CylinderGeometry(0.2, 0.85, 0.6, 14, 1, true), metal, -2.2],
        [new T.CircleGeometry(0.74, 14).rotateX(PI / 2), bulb, -2.44],
        [new T.CylinderGeometry(0.7, 4.6, 12.4, 16, 1, true), beam, -8.7],
      ]) {
        const q = new T.Mesh(g, m);
        q.position.y = y;
        l.add(q);
      }
      lamps.add(l);
      pools.add(0xffb050, x, abs(x) ? 0.05 : 5.05, z, 9, 1, 9);
    }
    metal.side = T.DoubleSide;
    scene.add(lamps);
    for (const x of [-31, -29.6, 29.6, 31])
      solid.add(
        0xa08a64,
        x,
        ROOF - 3.9,
        abs(x) > 30 ? 10 : 11,
        0.09,
        4.4,
        0.09,
      );
    return (clock) => {
      lamps.children.forEach((l, i) => {
        l.rotation.z = sin(clock * 0.9 + i * 1.7) * 0.03;
      });
      // One of them has a loose wire, and never goes out all the way.
      beam.opacity =
        0.07 - (sin(clock * 7.3) * sin(clock * 2.1) > 0.9 ? 0.02 : 0);
    };
  },
};

// ------------------------------------------------------------ the underground
const LINE = [0x2fd0a8, 0xffc23a, 0xff5a7a];
export const metro = {
  ...common,
  here: new Set([
    "platform",
    "train",
    "gallery",
    "column",
    "kiosk",
    "core",
    "board",
    "stairs",
    "escalator",
  ]),
  neon: [0x2fd0a8, 0xffc23a, 0xff5a7a, 0xffffff],
  sky: night(0x0c1a1e, 45, 150),
  light: [0xe8fff8, 0x5a7a78, 2.1, 0xfff0d0, 1.6],
  ground: 0x0c1a1e,
  steel: 0x4a6468,
  deck: [0x5a7074, 0x6a8084],
  banks: [0x5a7074, 0x5a7074],
  roofs: [0x9ab0b0, 0x9ab0b0, 0x9ab0b0, 0x9ab0b0],
  slab: 0x14282c,
  facades: () => [0, 1, 2, 3].map(() => facade("#3a5a5c", "#d8e8e0", ["#fff"])),
  ride: () => chevrons("#0f3034", "#2fd0a8", "#ffc23a", "#f4fff8"),
  ramp: () => roadUp("#4a6266", "#ffc23a", "#2fd0a8"),
  roof: () => roofPlan("#9ab0b0"),
  signs: () => signs(),
  board: () =>
    paint(2048, 780, (g, W, H) => {
      // Glazed tiles, a coloured frieze and adverts in frames.
      const y = (m) => H - (m / 13) * H;
      for (let r = 0; r < 26; r++)
        for (let c = 0; c < 64; c++) {
          const v = 205 + rnd() * 24;
          g.fillStyle = `rgb(${v - 14},${v + 4},${v - 6})`;
          g.fillRect(c * 32 + (r % 2 ? 16 : 0) - 16 + 1, r * 30 + 1, 30, 28);
        }
      g.fillStyle = "#12363a";
      g.fillRect(0, y(1), W, H);
      g.fillStyle = "#2fd0a8";
      g.fillRect(0, y(6.1), W, y(5.4) - y(6.1));
      g.fillStyle = "#ffc23a";
      g.fillRect(0, y(1.2), W, 12);
      for (let i = 0; i < 6; i++) {
        const x = 60 + i * 340,
          at = y(4.6),
          h = y(1.7) - at,
          k = g.createLinearGradient(x, at, x + 260, at + h);
        k.addColorStop(0, `hsl(${i * 61} 80% 55%)`);
        k.addColorStop(1, `hsl(${i * 61 + 60} 80% 38%)`);
        g.fillStyle = "#2a2f33";
        g.fillRect(x - 10, at - 10, 280, h + 20);
        g.fillStyle = k;
        g.fillRect(x, at, 260, h);
        words(
          g,
          ["ROLL", "NIGHT", "VOLT", "PRISM", "RIDE", "LOUD"][i],
          x + 130,
          at + h * 0.42,
          74,
          "#fff",
          null,
          230,
        );
        g.fillStyle = "rgba(255,255,255,.7)";
        g.fillRect(x + 40, at + h * 0.72, 180, 8);
        g.fillRect(x + 70, at + h * 0.82, 120, 6);
      }
      for (const x of [512, 1536])
        words(g, "KAGARI", x, y(8.4), 150, "#12363a", null, 700);
    }),
  floor: () =>
    floorPlan((d) => {
      d.fill("#5a6a6c");
      for (let x = -42; x < 42; x += 1.5)
        for (let z = -42; z < 42; z += 1.5)
          d.rect(
            ["#9aa8a6", "#a4b2ae", "#909e9c", "#a9b6b0"][(rnd() * 4) | 0],
            x + 0.03,
            x + 1.47,
            z + 0.03,
            z + 1.47,
          );
      for (const s of [-1, 1]) {
        // The track beds: ballast, sleepers and rails.
        const x0 = s * 12.4 - 4.2,
          x1 = s * 12.4 + 4.2;
        d.rect("#33393a", x0, x1, -42, 42);
        for (let i = 0; i < 2600; i++)
          d.rect(
            ["#3e4546", "#2a2f30", "#4a5152"][(rnd() * 3) | 0],
            x0 + rnd() * 8.2,
            x0 + rnd() * 8.2 + 0.2,
            rnd() * 84 - 42,
            rnd() * 84 - 41.8,
          );
        for (let z = -42; z < 42; z += 0.9)
          d.rect("#5a4636", s * 14 - 1.5, s * 14 + 1.5, z, z + 0.34);
        for (const e of [-0.75, 0.75])
          d.rect("#c4d0d4", s * 14 + e - 0.08, s * 14 + e + 0.08, -42, 42);
        d.rect(
          "#ffc23a",
          x1 * (s > 0 ? 1 : 0) + x0 * (s > 0 ? 0 : 1) - 0.25,
          x1 * (s > 0 ? 1 : 0) + x0 * (s > 0 ? 0 : 1) + 0.25,
          -42,
          42,
        );
        d.rect("#2fd0a8", s * 24 - 0.3, s * 24 + 0.3, -42, 42);
      }
    }, 2048),
  scenery({ scene, solid, neon, pools }) {
    const tops = new Quads();
    boxes.forEach((b, i) => {
      const tall = b.top - b.base;
      if (b.kind === "platform") {
        block(solid, b, 0x7a8c8c);
        lid(tops, b, 0xe8efe8, 3);
        for (const s of [-1, 1]) {
          solid.add(
            0xffd83a,
            b.x + s * (b.hx - 0.9),
            b.top + 0.02,
            b.z,
            0.5,
            0.03,
            b.hz * 2,
          );
          solid.add(
            0xffffff,
            b.x + s * (b.hx - 0.1),
            b.top + 0.015,
            b.z,
            0.2,
            0.03,
            b.hz * 2,
          );
          neon.add(
            0x2fd0a8,
            b.x + s * (b.hx + 0.02),
            b.top - 0.2,
            b.z,
            0.05,
            0.1,
            b.hz * 2,
          );
        }
      } else if (b.kind === "train") {
        // Rounded by its paint: roof, window band, doors, stripe.
        const s = Math.sign(b.x);
        solid.add(0xe8eef0, b.x, 1.95, b.z, 3.16, 2.7, b.hz * 2);
        solid.add(0x1c2428, b.x, 0.35, b.z, 2.7, 0.6, b.hz * 2 - 0.4);
        solid.add(0xb8c4c8, b.x, b.top - 0.06, b.z, 2.6, 0.12, b.hz * 2 - 0.2);
        solid.add(LINE[s > 0 ? 0 : 2], b.x, 1, b.z, 3.2, 0.34, b.hz * 2 + 0.02);
        solid.add(
          LINE[s > 0 ? 0 : 2],
          b.x,
          3.12,
          b.z,
          3.2,
          0.14,
          b.hz * 2 + 0.02,
        );
        for (let k = -2; k <= 2; k++) {
          neon.add(
            k % 2 ? 0xfff2cc : 0xffe8b0,
            b.x,
            2.2,
            b.z + k * 2.7,
            3.21,
            0.95,
            k % 2 ? 1.1 : 1.9,
          );
          if (k % 2)
            for (const e of [-0.62, 0.62])
              solid.add(0x8a989c, b.x, 1.9, b.z + k * 2.7 + e, 3.22, 2.3, 0.07);
        }
        for (const e of [-1, 1]) {
          solid.add(
            0x16323a,
            b.x,
            2.3,
            b.z + e * (b.hz + 0.01),
            2.5,
            1.1,
            0.06,
          );
          for (const x of [-1, 1])
            neon.add(
              e * s > 0 ? 0xffffff : 0xff3a3a,
              b.x + x * 1.1,
              1.2,
              b.z + e * (b.hz + 0.03),
              0.4,
              0.22,
              0.05,
            );
        }
      } else if (b.kind === "gallery") {
        block(solid, b, 0x4a6266);
        lid(tops, b, 0xf0e8d4, 3);
        band(neon, b, 0x2fd0a8, b.base + 0.08, 0.12);
        band(solid, b, 0xe8efe8, b.top - 0.14, 0.2, 0.02);
        const along = b.hx > b.hz;
        for (let u = -34; u <= 34; u += 8.5) {
          if (along && abs(u) > 28) continue;
          neon.add(
            0xf4fff4,
            along ? u : b.x,
            b.base - 0.06,
            along ? b.z : u,
            along ? 3 : 0.24,
            0.06,
            along ? 0.24 : 3,
          );
        }
      } else if (b.kind === "column") {
        block(solid, b, 0xd8e4dc);
        for (const y of [b.base + 0.5, 3.4])
          solid.add(
            0x2fa088,
            b.x,
            y,
            b.z,
            b.hx * 2 + 0.06,
            0.5,
            b.hz * 2 + 0.06,
          );
        solid.add(
          0x9ab0ac,
          b.x,
          b.top - 0.2,
          b.z,
          b.hx * 2 + 0.5,
          0.4,
          b.hz * 2 + 0.5,
        );
      } else if (b.kind === "core") {
        block(solid, b, 0x3a5054);
      } else if (b.kind === "kiosk") {
        block(solid, b, 0xc8442c);
        lid(tops, b, 0xffd0a0, 3);
        band(neon, b, 0xfff0c8, 2.2, 1.1, 0.02);
        band(solid, b, 0xffc23a, 3.4, 0.7, 0.12);
        band(solid, b, 0x7a2a1c, 1.55, 0.14, 0.2);
      } else if (b.kind === "board") {
        block(solid, b, 0x101a1c);
        for (const s of [-1, 1])
          for (const x of [-5.6, 5.6])
            solid.add(
              0x6a7a7c,
              x,
              (ROOF + b.top) / 2,
              b.z,
              0.14,
              ROOF - b.top,
              0.14,
            );
      }
    });
    for (const w of wedges) {
      if (w.kind === "stairs") steps(solid, w, [0xb8c4bc, 0x9aa8a2]);
      if (w.kind === "escalator") {
        steps(solid, w, [0x5a666a, 0x788488]);
        const len = Math.hypot(w.top, w.hz * 2),
          tilt = new T.Quaternion().setFromUnitVectors(
            new T.Vector3(0, 0, 1),
            new T.Vector3(0, w.top / len, (w.s * w.hz * 2) / len),
          );
        for (const s of [-1, 1])
          neon.add(
            0x2fd0a8,
            w.x + s * w.hx,
            w.top / 2 + 0.12,
            w.z,
            0.12,
            0.1,
            len,
            tilt,
          );
      }
    }
    tops.mesh(
      scene,
      flat(
        paint(256, 256, (g) => {
          for (let r = 0; r < 4; r++)
            for (let c = 0; c < 4; c++) {
              const v = 200 + rnd() * 36;
              g.fillStyle = `rgb(${v},${v},${v})`;
              g.fillRect(c * 64, r * 64, 64, 64);
              g.strokeStyle = "rgba(20,40,40,.25)";
              g.lineWidth = 3;
              g.strokeRect(c * 64, r * 64, 64, 64);
            }
        }),
      ),
    );
    // The departures: painted anew every second.
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 144;
    const g = c.getContext("2d"),
      map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    for (const s of [-1, 1])
      for (const e of [-1, 1])
        poster(
          scene,
          map,
          13.8,
          1.8,
          0,
          8.4,
          s * 34.4 + e * 0.54,
          e > 0 ? 0 : PI,
        );
    let last = -1;
    // An arched roof: ribs, lamps, and a map of the line on the end walls.
    roof(
      scene,
      paint(256, 256, (g) => {
        g.fillStyle = "#274045";
        g.fillRect(0, 0, 256, 256);
        g.fillStyle = "#35545a";
        for (let i = 0; i < 4; i++) g.fillRect(0, i * 64, 256, 26);
        g.fillStyle = "#1d3236";
        g.fillRect(0, 0, 16, 256);
      }),
      8,
    );
    for (const x of [-20, -9, 9, 20])
      for (let z = -36; z <= 36; z += 9)
        neon.add(0xf0fff8, x, ROOF - 0.3, z, 0.3, 0.12, 5);
    for (let z = -40; z <= 40; z += 10)
      solid.add(0x3a585c, 0, ROOF - 0.25, z, 84, 0.5, 0.6);
    for (const s of [-1, 1])
      for (const z of [-24, -8, 8, 24])
        pools.add(0xc8fff0, s * 19, 0.04, z, 5, 1, 7);
    return (clock) => {
      const t = Math.floor(clock);
      if (t === last) return;
      last = t;
      g.fillStyle = "#0a1012";
      g.fillRect(0, 0, 1024, 144);
      g.font = "900 46px " + FONT;
      g.textBaseline = "middle";
      [
        ["1  SHIOMI BAY", 60 - (t % 60), "#2fd0a8"],
        ["2  KAGARI LOOP", 150 - (t % 90), "#ffc23a"],
      ].forEach(([s, left, color], i) => {
        g.textAlign = "left";
        g.fillStyle = color;
        g.fillText(s, 30, 42 + i * 62);
        g.textAlign = "right";
        g.fillText(
          left < 12 ? (t % 2 ? "NOW" : "") : Math.ceil(left / 60) + " MIN",
          994,
          42 + i * 62,
        );
      });
      map.needsUpdate = true;
    };
  },
};
