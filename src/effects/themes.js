// The look of each arena: colours, sky, floor plan and scenery. Nothing here
// affects play; layouts are in src/maps and shared drawing is in city.js.
import * as T from "three";
import { MARK } from "../core/name.js";
import { boxes, wedges, slopeTop, LIMIT, BANK } from "../core/world.js";
import {
  INK,
  CREAM,
  GOLD,
  HOT,
  CYAN,
  VIOLET,
  LIME,
  FONT,
  paint,
  rnd,
  facade,
  chevrons,
  roadUp,
  signs,
  banner,
  roofPlan,
  floorPlan,
  Quads,
  Cubes,
  glow,
} from "./paint.js";
import { sheer } from "./veil.js";
import { town } from "./town.js";
import { dome, parking, playhouse, metro } from "./venues.js";
import { VEIL } from "../core/config.js";
const { sin, cos, max, min, PI, round, abs } = Math;

// The street plan: asphalt, lanes, crossings, pavements and the plaza mural.
const streetPlan = () =>
  paint(
    3072,
    3072,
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
      // The night market is paved, the train yard is gravel with two tracks.
      for (let x = -62; x < 62; x += 2)
        for (let z = -62; z < -50; z += 2) {
          g.fillStyle = (x + z) % 4 ? "#7a4f7c" : "#6a4574";
          rect(x + 0.05, x + 1.95, z + 0.05, z + 1.95);
        }
      g.fillStyle = "#3a3258";
      rect(50, 62, -49, -9);
      for (const x of [52.5, 59]) {
        g.fillStyle = "#6b5a72";
        for (let z = -48.6; z < -9.4; z += 1.1)
          rect(x - 1.3, x + 1.3, z, z + 0.4);
        g.fillStyle = "#c9b8dc";
        for (const e of [-0.75, 0.75])
          rect(x + e - 0.09, x + e + 0.09, -49, -9);
      }
      // Bays under the parking deck.
      g.fillStyle = "rgba(255,239,204,.7)";
      for (let z = 6; z < 29; z += 3) rect(56.5, 61, z, z + 0.16);
      // Pavement round every block.
      for (const b of [...boxes, ...wedges]) {
        if (b.base || ["pillar", "post", "car"].includes(b.kind)) continue;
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
      // The ring road.
      for (const s of [-1, 1]) {
        line(-ROAD, s * ROAD, ROAD, s * ROAD);
        line(s * ROAD, -ROAD, s * ROAD, ROAD);
      }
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
      g.strokeText(MARK, 0, 0);
      g.fillStyle = "#ffbb19";
      g.fillText(MARK, 0, 0);
      g.restore();
    },
    false,
  );

const LIT = ["#ffcf70", "#ff9d5c", "#ffb0a0", "#8fe6ff"];
// Lamps against walls, each with a pool of light on the floor.
const lamps = (kit, list, bulb, pool, pole = INK) => {
  for (const [x, z] of list) {
    const y = slopeTop(x, z);
    kit.solid.add(pole, x, y + 2.3, z, 0.12, 4.6, 0.12);
    kit.neon.add(bulb, x, y + 4.7, z, 0.5, 0.26, 0.5);
    kit.pools.add(pool, x, y + 0.04, z, 4.6, 1, 4.6);
  }
};
// Two rows of city behind the wall, taller at the back.
export function skyline(
  kit,
  { near = 0xe8d4f0, far = 0x9a86c8, dark = 0x2a2148, neon = kit.theme.neon },
) {
  const { at, solid } = kit;
  for (let s = 0; s < 4; s++)
    for (let row = 0; row < 2; row++)
      for (let u = -LIMIT - 24; u <= LIMIT + 24; u += row ? 18 : 14) {
        const w = (row ? 6.5 : 5) + rnd() * 1.4,
          h = (row ? 30 : 15) + rnd() * (row ? 26 : 15),
          q = at(s, u + rnd() * 2, LIMIT + (row ? 34 : 13.5)),
          b = { x: q[0], z: q[1], hx: w, hz: w };
        kit.far[(rnd() * 4) | 0].sides(
          b,
          0,
          h,
          0,
          8,
          8,
          row ? far : near,
          0.75,
        );
        solid.add(dark, b.x, h + 0.3, b.z, w * 2 + 0.5, 0.6, w * 2 + 0.5);
        if (rnd() < 0.5)
          kit.neon.add(
            neon[(rnd() * 4) | 0],
            b.x,
            h + 0.1,
            b.z,
            w * 2 + 0.3,
            0.25,
            w * 2 + 0.3,
          );
        else {
          solid.add(dark, b.x, h + 2.4, b.z, 3, 3.4, 3);
          solid.add(dark, b.x + 2, h + 4, b.z, 0.2, 8, 0.2);
          kit.neon.add(0xff3a3a, b.x + 2, h + 8, b.z, 0.5, 0.5, 0.5);
        }
      }
}

// What makes each outer district of the city a place of its own.
function rim({ solid, neon }) {
  const lit = [GOLD, HOT, CYAN];
  for (const b of boxes) {
    const x0 = b.x - b.hx,
      x1 = b.x + b.hx,
      front = b.z + b.hz;
    if (b.kind === "car") {
      // Train cars: a dark skirt, a stripe, and lights at both ends.
      solid.add(INK, b.x, 0.45, b.z, 3.14, 0.9, 11.6);
      neon.add(HOT, b.x, 2.95, b.z, 3.1, 0.14, 12.06);
      for (const s of [-1, 1])
        for (const e of [-1, 1])
          neon.add(GOLD, b.x + s, 1.2, b.z + e * 6.04, 0.5, 0.3, 0.1);
      for (const s of [-1, 0, 1])
        solid.add(INK, b.x, b.top + 0.03, b.z + s * 3.6, 1.7, 0.05, 1.5);
    } else if (b.kind === "hall") {
      // Market stalls: striped awnings above head height, lanterns below.
      const n = round(b.hx),
        w = (b.hx * 2) / n;
      for (let i = 0; i < n; i++) {
        const x = x0 + (i + 0.5) * w;
        // Not where a ramp meets the roof.
        if (slopeTop(x, front + 0.5) > 0.5) continue;
        const y = min(2.95, b.top - 0.35);
        solid.add(i % 2 ? CREAM : 0xd8405f, x, y, front + 0.55, w, 0.12, 1.1);
        solid.add(
          i % 2 ? CREAM : 0xd8405f,
          x,
          y - 0.2,
          front + 1.1,
          w,
          0.4,
          0.08,
        );
        if (i % 2)
          neon.add(lit[i % 3], x, y - 0.65, front + 1.1, 0.34, 0.46, 0.34);
      }
    } else if (b.kind === "pagoda") {
      // Red columns and a row of lanterns under the eaves.
      for (let i = 0; i <= 4; i++) {
        const x = x0 + 0.4 + (i * (b.hx * 2 - 0.8)) / 4,
          y = b.top - 0.75;
        neon.add(lit[i % 3], x, y, front + 0.2, 0.4, 0.55, 0.4);
        if (b.top < 7)
          solid.add(0xc7355a, x, b.top / 2, front + 0.1, 0.4, b.top - 0.4, 0.3);
      }
    } else if (b.kind === "overpass" && b.hz > b.hx) {
      // Decks that run north to south: lanes, lit sides, lights underneath.
      const wide = b.hx > 4,
        y = b.top + 0.02;
      for (const s of [-1, 1])
        neon.add(
          HOT,
          b.x + s * (b.hx + 0.03),
          (b.top + b.base) / 2,
          b.z,
          0.06,
          0.16,
          b.hz * 2,
        );
      if (wide)
        for (let z = b.z - b.hz + 2; z < b.z + b.hz - 1; z += 3)
          solid.add(CREAM, x1 - 2.6, y, z, 4.4, 0.02, 0.14); // parking bays
      else
        for (let z = b.z - b.hz + 3; z < b.z + b.hz - 2; z += 6)
          solid.add(GOLD, b.x, y, z, 0.16, 0.02, 2.6);
      for (let z = b.z - b.hz + 4; z < b.z + b.hz - 1; z += 8)
        neon.add(0xbfe9ff, b.x, b.base - 0.03, z, 0.3, 0.05, 2.4);
    } else if (b.kind === "gantry")
      // Direction signs hang on the gantries.
      for (const s of [-1, 1]) {
        const x = b.x + s * b.hx * 0.4;
        solid.add(0x1d5a6e, x, b.top + 0.55, b.z, 2.6, 1.3, 0.2);
        for (const e of [-1, 1])
          for (const k of [0, 1])
            neon.add(
              k ? CYAN : CREAM,
              x - k * 0.3,
              b.top + 0.8 - k * 0.45,
              b.z + e * 0.12,
              1.9 - k * 0.6,
              0.18,
              0.04,
            );
      }
  }
}

const district = {
  neon: [GOLD, CYAN, HOT, VIOLET],
  sky: {
    background: 0x2a1a52,
    fog: [0x6b3b7d, 75, 225],
    stops: [
      [-1, 0x7a3a78],
      [0, 0xff8a5c],
      [0.1, 0xf2557e],
      [0.24, 0x8a3a94],
      [0.5, 0x3c2570],
      [1, 0x1a1440],
    ],
    stars: 420,
    disc: {
      at: [-38, 74, 200],
      size: 34,
      color: "#ffe9c2",
      spot: "rgba(240,170,130,.35)",
      halo: 0xff9a6a,
    },
  },
  light: [0xe6dcff, 0xff9f86, 2, 0xffd9a8, 2.1],
  ground: 0x35295a,
  bulb: 0xffe2a0,
  pool: 0xff9a4a,
  leaves: [0x4a7a6a, 0x5f8f7a],
  steel: 0x3b3160,
  deck: [0x4a3f6e, 0x57497d],
  banks: [0x6e5f98, 0x7c6ca6],
  roofs: [0x9d7fc4, 0x7fa3c9, 0xc98aa0, 0xb79a7a],
  facades: () => [
    facade("#a34a5e", "#e0787a", LIT),
    facade("#4b4a92", "#7f8ad0", LIT),
    facade("#8a5a86", "#d08ab4", LIT),
    facade("#b5694c", "#f0a86c", LIT),
  ],
  ride: () => chevrons(),
  ramp: () => roadUp(),
  roof: () => roofPlan(),
  board: () => banner(),
  signs: () => signs(),
  floor: streetPlan,
  scenery(kit) {
    const { scene, solid, neon, pools } = kit;
    skyline(kit, {});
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

    rim(kit);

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
      solid.add(0x2f2650, 0, 12.2, s * (LIMIT + 6), 230, 0.7, 3.4);
      for (let x = -104; x <= 104; x += 16)
        solid.add(0x2f2650, x, 6, s * (LIMIT + 6), 0.9, 12, 0.9);
    }

    return (clock) => {
      crown.rotation.y = clock * 0.6;
      const lap = (clock * 17) % 460;
      train.position.set(
        lap < 230 ? lap - 115 : 345 - lap,
        14.2,
        (LIMIT + 6) * (lap < 230 ? 1 : -1),
      );
    };
  },
};

// ---------------------------------------------------------------- storm drain
const concrete = (base, dark, light) =>
  paint(512, 512, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = rnd() < 0.5 ? dark : light;
      g.fillRect(rnd() * 512, rnd() * 512, 6 + rnd() * 60, 2 + rnd() * 10);
    }
    g.strokeStyle = dark;
    g.lineWidth = 5;
    for (let i = 0; i <= 512; i += 128) g.strokeRect(i, -5, 128, 522);
    for (let i = 0; i <= 512; i += 256) g.strokeRect(-5, i, 522, 256);
  });
const drain = {
  neon: [0xff7a2a, 0x1fc7b6, 0xffd23a, 0xff4f6d],
  sky: {
    background: 0xf7b98a,
    fog: [0xf3b48e, 85, 265],
    stops: [
      [-1, 0xd98a6a],
      [0, 0xffd9a0],
      [0.08, 0xffb27a],
      [0.24, 0xf08a86],
      [0.5, 0x8aa6cf],
      [1, 0x4c7fb8],
    ],
    stars: 0,
    disc: {
      at: [60, 34, 205],
      size: 30,
      color: "#fff3c4",
      spot: "rgba(255,214,140,.35)",
      halo: 0xffd9a0,
    },
  },
  light: [0xfff0dc, 0xc98a6a, 2.2, 0xffd59a, 2.6],
  ground: 0xb98a6c,
  bulb: 0xfff3c4,
  pool: 0xffd9a0,
  leaves: [0x3f8a5a, 0x57a664],
  steel: 0x5b6a72,
  deck: [0x8d8f8c, 0x7a7c7a],
  banks: [0xb9b2a2, 0xaaa394],
  roofs: [0xe0b48c, 0xa9c4bd, 0xd9a08c, 0xcfc3a0],
  facades: () => {
    const day = ["#ffe6b0", "#bfe4e6", "#ffd0a0", "#9fc9d0"];
    return [
      facade("#d98a5e", "#f6d9b0", day),
      facade("#5f9a94", "#d8efe4", day),
      facade("#e0b56a", "#fff0cc", day),
      facade("#b0605a", "#f3c9b4", day),
    ];
  },
  ride: () => chevrons("#1d4a4e", "#ff7a2a", "#ffd23a", "#fff3d8"),
  ramp: () => roadUp("#7d8582", "#ff7a2a", "#fff3d8"),
  roof: () => roofPlan("#b8a68e"),
  board: () =>
    banner(
      ["#1f6f73", "#2c9a8c", "#f0a23a", "#e8653a", "#1f6f73"],
      [0xff7a2a, 0x1fc7b6, 0xffd23a, 0xff4f6d],
    ),
  signs: () =>
    signs(
      [
        MARK,
        "PUMP 09",
        "BIKE SHOP",
        "JUICE",
        "NO DIVING",
        "LAUNDRY",
        "SUNRISE",
        "WHEELS",
      ],
      [0xff7a2a, 0x1fc7b6, 0xffd23a, 0xff4f6d],
    ),
  floor: () =>
    floorPlan((p) => {
      p.fill("#8b8478");
      ringRoad(p, "#7d766c", "#fff3d8");
      // Canal: pale worn concrete with a dark wet line down the middle.
      p.rect("#cfc6b2", -19, 19, -LIMIT, LIMIT);
      for (const s of [-1, 1])
        for (let k = 0; k < 8; k++)
          p.rect(
            k % 2 ? "#c2b9a5" : "#d6cdb9",
            s > 0 ? 11 + k : -12 - k,
            s > 0 ? 12 + k : -11 - k,
            -LIMIT,
            LIMIT,
          );
      p.rect("#8fb0ac", -2.6, 2.6, -LIMIT, LIMIT);
      p.rect("#6f9a98", -1.4, 1.4, -LIMIT, LIMIT);
      p.speckle(5200, "rgba(255,250,230,.09)", "rgba(70,60,45,.08)");
      for (let z = -66; z <= 66; z += 5.5)
        p.line("rgba(90,80,65,.35)", 0.08, -19, z, 19, z);
      // Big murals on the canal sides, and one across the floor.
      const spray = ["#ff7a2a", "#1fc7b6", "#ffd23a", "#ff4f6d", "#fff3d8"];
      for (const s of [-1, 1])
        for (let i = 0; i < 46; i++)
          p.disc(
            spray[(rnd() * 5) | 0] + "aa",
            s * (13 + rnd() * 4.4),
            -14 + rnd() * 28,
            0.4 + rnd() * 1.3,
          );
      p.text(MARK, 0, -29, 7, "#ff7a2a", "#1d3a3e");
      p.text("DRAIN", 0, 28, 6, "#1fc7b6", "#1d3a3e");
      p.text("SLUICE", 0, 45.5, 4.6, "#ffd23a", "#1d3a3e");
      // Streets.
      for (const s of [-1, 1]) {
        p.rect("#fff3d8", s * 19.1 - 0.12, s * 19.1 + 0.12, -LIMIT, LIMIT);
        p.line("#fff3d8", 0.2, s * 22.3, -62, s * 22.3, 62, 1.6);
        for (let i = 0; i < 5; i++)
          p.rect(
            "#fff3d8",
            s * 24 - 4.5 + i * 1.8,
            s * 24 - 3.6 + i * 1.8,
            15.2,
            17,
          );
      }
      for (const b of boxes)
        if (!b.base && (b.kind === "building" || b.kind === "hall"))
          p.rect(
            "#b3a68f",
            b.x - b.hx - 1,
            b.x + b.hx + 1,
            b.z - b.hz - 1,
            b.z + b.hz + 1,
          );
      edging(p, ["#ff7a2a", "#fff3d8", "#1fc7b6"]);
    }),
  scenery(kit) {
    const { solid, neon, scene } = kit;
    skyline(kit, { near: 0xfff0dc, far: 0xd8b8b0, dark: 0x8a6f68 });
    lamps(
      kit,
      [
        [-29, 12],
        [29, 10],
        [-24.5, 41],
        [24.5, 39.6],
        [-24.4, -24],
        [25.4, -24],
      ],
      0xfff3c4,
      0xffd9a0,
      0x3e4a50,
    );
    // The dam's gates: ribbed steel with a warning stripe along the foot.
    for (const b of boxes) {
      if (b.kind !== "gantry" || b.top > 9) continue;
      for (const s of [-1, 1]) {
        const z = b.z + s * (b.hz + 0.06);
        for (let x = b.x - b.hx + 0.7; x < b.x + b.hx; x += 1.3)
          solid.add(
            0x2c8f88,
            x,
            (b.top + b.base) / 2,
            z,
            0.34,
            b.top - b.base,
            0.12,
          );
        neon.add(
          0xffd23a,
          b.x,
          b.base + 0.45,
          z + s * 0.05,
          b.hx * 2,
          0.3,
          0.08,
        );
      }
    }
    // The crane: painted sides, a mast with stays, and a load on its hook.
    for (const s of [-1, 1]) {
      const z = 56 + s * 1.64;
      solid.add(0xf08a2c, 43.25, 16.5, z, 36.5, 0.72, 0.08);
      for (let x = 26.5; x < 61; x += 3)
        solid.add(0x3e4a50, x, 16.5, z + s * 0.05, 0.9, 0.74, 0.04);
      solid.add(0xf08a2c, 56, 19.4, z, 0.3, 4.8, 0.3);
      for (const [x, y] of [
        [30, 17],
        [61, 17],
      ]) {
        const v = new T.Vector3(x - 56, y - 21.7, 0),
          n = v.length();
        solid.add(
          0x3e4a50,
          (x + 56) / 2,
          (y + 21.7) / 2,
          z,
          0.09,
          0.09,
          n,
          new T.Quaternion().setFromUnitVectors(
            new T.Vector3(0, 0, 1),
            v.normalize(),
          ),
        );
      }
    }
    solid.add(0x3e4a50, 26.4, 14, 56, 0.08, 4, 0.08);
    solid.add(0x1fa396, 26.4, 11.2, 56, 1.7, 1.6, 1.7);
    neon.add(0xffd23a, 26.4, 11.2, 56, 1.74, 0.18, 1.74);
    // Outfall pipes in both ends of the canal.
    const ring = new T.TorusGeometry(1.9, 0.35, 8, 20),
      hole = new T.CircleGeometry(1.9, 20),
      pipe = new T.MeshStandardMaterial({ color: 0x6e7674 }),
      dark = new T.MeshBasicMaterial({ color: 0x1c2a2c });
    for (const s of [-1, 1])
      for (const x of [-7.5, 0, 7.5]) {
        if (s > 0 && !x) continue;
        const g = new T.Group();
        g.position.set(x, 5.6, s * (LIMIT + 0.3));
        g.rotation.y = s > 0 ? PI : 0;
        g.add(new T.Mesh(ring, pipe), new T.Mesh(hole, dark));
        scene.add(g);
      }
    // Water towers and palms on the skyline.
    for (const [x, z] of [
      [-36, 34],
      [35, -35],
    ]) {
      const y = slopeTop(x, z) + (x < 0 ? 12 : 13) - 4;
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          solid.add(0x7a4a36, x + a, y + 1.5, z + b, 0.2, 3, 0.2);
      solid.add(0xc9693e, x, y + 4.2, z, 3, 2.6, 3);
      neon.add(0xffd23a, x, y + 5.6, z, 3.1, 0.15, 3.1);
    }
    const trunk = [],
      leaf = new Cubes();
    for (let i = 0; i < 24; i++) {
      const s = i % 4,
        q = kit.at(s, -64 + ((i * 33) % 128), LIMIT + 4),
        h = 15 + rnd() * 5;
      solid.add(0x7a5a44, q[0], h / 2, q[1], 0.45, h, 0.45);
      trunk.push([q[0], h, q[1]]);
    }
    const tilt = new T.Quaternion(),
      e = new T.Euler();
    for (const [x, h, z] of trunk)
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * 2 * PI;
        tilt.setFromEuler(e.set(0.42, a, 0, "YXZ"));
        leaf.add(
          k % 2 ? 0x3f8a5a : 0x57a664,
          x + sin(a) * 1.5,
          h - 0.4,
          z + cos(a) * 1.5,
          0.75,
          0.08,
          3.4,
          tilt,
        );
      }
    leaf.mesh(scene, new T.MeshStandardMaterial());
  },
};
// The road between the inner arena and the outer blocks.
const ROAD = 46;
function ringRoad(p, base, lane) {
  for (const s of [-1, 1]) {
    p.rect(base, s * ROAD - 3.6, s * ROAD + 3.6, -ROAD - 3.6, ROAD + 3.6);
    p.rect(base, -ROAD - 3.6, ROAD + 3.6, s * ROAD - 3.6, s * ROAD + 3.6);
  }
  for (const s of [-1, 1]) {
    p.line(lane, 0.2, -ROAD, s * ROAD, ROAD, s * ROAD, 1.6);
    p.line(lane, 0.2, s * ROAD, -ROAD, s * ROAD, ROAD, 1.6);
  }
}
// Stripes where the perimeter bank begins and ends, for floors drawn as one map.
function edging(p, [a, b, c]) {
  const ring = (color, d, w) => {
    p.rect(color, -d - w, d + w, d, d + w);
    p.rect(color, -d - w, d + w, -d - w, -d);
    p.rect(color, d, d + w, -d - w, d + w);
    p.rect(color, -d - w, -d, -d - w, d + w);
  };
  ring(a, BANK.from, 0.25);
  ring(b, BANK.from + 2.4, 0.25);
  ring(c, LIMIT - 0.5, 0.5);
}

// ---------------------------------------------------------------- shrine
const timber = (wall, beam, panel) =>
  paint(512, 512, (g) => {
    g.fillStyle = wall;
    g.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 2; r++) {
      const y = r * 256;
      for (let c = 0; c < 4; c++) {
        const x = c * 128;
        if ((c + r) % 2) {
          // Paper screens glow between the beams.
          g.fillStyle = panel;
          g.fillRect(x + 22, y + 60, 84, 150);
          g.fillStyle = beam;
          for (let i = 1; i < 3; i++)
            g.fillRect(x + 22 + i * 28 - 2, y + 60, 4, 150);
          for (let i = 1; i < 4; i++)
            g.fillRect(x + 22, y + 60 + i * 38 - 2, 84, 4);
        }
        g.fillStyle = beam;
        g.fillRect(x, y, 16, 256);
      }
      g.fillRect(0, y, 512, 26);
      g.fillStyle = "#d9a441";
      g.fillRect(0, y + 26, 512, 6);
      g.fillStyle = beam;
      g.fillRect(0, y + 222, 512, 14);
    }
  });
const tiles = (base, shade, light) =>
  paint(256, 256, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32)
      for (let x = 0; x < 256; x += 32) {
        g.fillStyle = shade;
        g.fillRect(x, y, 32, 7);
        g.fillStyle = light;
        g.fillRect(x + 5, y + 9, 5, 21);
        g.fillStyle = shade;
        g.fillRect(x, y, 3, 32);
      }
  });
const PINK = [0xffb3cf, 0xff8fb8, 0xffd3e2, 0xf77ba8];
const shrine = {
  neon: [0xffc83a, 0xff5a3c, 0x37d6c0, 0xff8fb8],
  sky: {
    background: 0x9fd6ee,
    fog: [0xd9ecf2, 90, 285],
    stops: [
      [-1, 0xf4f8f6],
      [0, 0xfff3e2],
      [0.1, 0xd7eef4],
      [0.3, 0x8fcdee],
      [0.6, 0x4c9fdc],
      [1, 0x2b74bd],
    ],
    stars: 0,
    disc: {
      at: [-70, 120, 170],
      size: 15,
      color: "#fffdf0",
      spot: "rgba(255,250,220,.4)",
      halo: 0xfff6d0,
    },
  },
  light: [0xf4fbff, 0xc9b48a, 2.4, 0xfff0cf, 2.7],
  ground: 0xe4eef0,
  bulb: 0xffd98a,
  pool: 0x80704e, // faint: it is day
  leaves: [0xff8fb8, 0xffc4d8],
  steel: 0xa8402f,
  deck: [0xb0432f, 0xc24a34],
  banks: [0x9aa592, 0x8c9886],
  roofs: [0x3f7f78, 0x35706e, 0x3f7f78, 0x35706e],
  slab: 0xefe6d2,
  facades: () => {
    const a = timber("#f2e8d2", "#a83e2c", "#fff6dc"),
      b = timber("#e6d8ba", "#6a3a2a", "#ffeebf");
    return [a, b, a, b];
  },
  ride: () => chevrons("#7a2a20", "#ffc83a", "#fff3d8", "#ffe2a0"),
  ramp: () => roadUp("#a8a08c", "#ff5a3c", "#fff3d8"),
  tiles: () => tiles("#3f8a84", "#22565a", "#7cc4b8"),
  roof: () => tiles("#c8dcd6", "#8fb0ac", "#ffffff"),
  board: () =>
    paint(2048, 256, (g) => {
      // A long scroll: white wall, tiled cap, waves and red sun discs.
      g.fillStyle = "#f3ead6";
      g.fillRect(0, 0, 2048, 256);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = "#e5533a";
        g.beginPath();
        g.arc(256 + i * 512, 128, 74, 0, 7);
        g.fill();
      }
      g.lineWidth = 7;
      for (let r = 0; r < 3; r++)
        for (let x = -40; x < 2100; x += 80) {
          g.fillStyle = r % 2 ? "#dff0ee" : "#5fb0ac";
          g.strokeStyle = "#2d6f73";
          g.beginPath();
          g.arc(x + (r % 2) * 40, 262 - 0 + r * 26 - 34, 46, PI, 0);
          g.fill();
          g.stroke();
        }
      g.fillStyle = "#2f6a68";
      g.fillRect(0, 0, 2048, 26);
      g.fillStyle = "#a83e2c";
      g.fillRect(0, 26, 2048, 12);
      for (let x = 0; x < 2048; x += 256) g.fillRect(x, 26, 18, 230);
    }),
  signs: () =>
    signs(
      [MARK, "CLOUD", "BELL", "DOJO", "WIND", "TEA", "CROWN", "WHEELS"],
      [0xffc83a, 0xff5a3c, 0x37d6c0, 0xff8fb8],
    ),
  floor: () =>
    floorPlan((p) => {
      p.fill("#8fae72");
      p.speckle(6000, "rgba(210,235,150,.16)", "rgba(40,80,40,.13)");
      ringRoad(p, "#c4bba6", "rgba(176,67,47,.75)");
      // Stone courtyard and the path up the hill.
      p.rect("#cfc7b4", -20, 20, -28.5, 14);
      p.rect("#c4bba6", -7, 7, -LIMIT, 36);
      const g = p.g;
      // The rim: raked gravel round the garden walls and the bamboo, paving
      // between the roofs and on the high terrace.
      const raked = (x0, x1, z0, z1) => {
        p.rect("#d6cdb5", x0, x1, z0, z1);
        for (let x = x0 + 0.3; x < x1; x += 0.42)
          p.line("rgba(140,128,102,.3)", 0.07, x, z0, x, z1);
      };
      raked(9, 49.5, -62, -50.4);
      raked(-62, -51, -47.5, 25);
      const paved = (x0, x1, z0, z1) => {
        p.rect("#cfc7b4", x0, x1, z0, z1);
        for (let z = z0; z < z1; z += 2)
          p.line("rgba(110,98,78,.42)", 0.07, x0, z, x1, z);
        for (let x = x0; x < x1; x += 2)
          p.line("rgba(110,98,78,.42)", 0.07, x, z0, x, z1);
      };
      paved(50, 62, -46, 47);
      paved(-49, 49, 50, 62);
      paved(-50.5, -8.6, -62, -50.4);
      g.strokeStyle = "rgba(110,98,78,.42)";
      g.lineWidth = 0.07 * p.k;
      for (let z = -28; z < 14; z += 2)
        for (let x = -20; x < 20; x += 2)
          g.strokeRect(p.X(x + (z % 4 ? 1 : 0)), p.X(z), 2 * p.k, 2 * p.k);
      // Steps are painted; the slope itself is smooth to skate.
      for (let z = 14; z < 35; z += 0.75) {
        p.rect("#a79c84", -7, 7, z, z + 0.16);
        p.rect("#e6dfcd", -7, 7, z + 0.16, z + 0.3);
      }
      for (const s of [-1, 1])
        p.rect("#b0432f", s * 7.2 - 0.2, s * 7.2 + 0.2, 14, 35);
      // Raked gravel gardens either side.
      for (const s of [-1, 1]) {
        p.rect("#ece4d0", s * 28 - 9, s * 28 + 9, -27.5, -11);
        g.strokeStyle = "rgba(150,138,112,.6)";
        g.lineWidth = 0.09 * p.k;
        for (let r = 1; r < 8; r += 0.7) {
          g.beginPath();
          g.arc(p.X(s * 28), p.X(-19), r * p.k, 0, 7);
          g.stroke();
        }
      }
      p.disc("#7a2a20", 0, 0, 9.4);
      p.disc("#ffc83a", 0, 0, 9);
      p.disc("#e5533a", 0, 0, 8.6);
      p.disc("#f3ead6", 0, 0, 5);
      p.text(MARK, 0, 0, 3.4, "#e5533a", "#3a1a16");
      for (let i = 0; i < 1700; i++)
        p.disc(
          ["#ffb3cfcc", "#ff8fb8cc", "#ffe3eccc"][i % 3],
          (rnd() - 0.5) * 128,
          (rnd() - 0.5) * 128,
          0.08 + rnd() * 0.12,
        );
      for (const b of boxes)
        if (!b.base && b.kind !== "post")
          p.rect(
            "#b9ae97",
            b.x - b.hx - 0.9,
            b.x + b.hx + 0.9,
            b.z - b.hz - 0.9,
            b.z + b.hz + 0.9,
          );
      edging(p, ["#b0432f", "#fff3d8", "#37b6a4"]);
    }),
  scenery(kit) {
    const { scene, solid, neon } = kit;
    // Mountains stand in a sea of cloud.
    const peak = new Cubes(), // and their snow caps
      cloud = new Cubes();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 2 * PI + rnd() * 0.2,
        d = 140 + rnd() * 50,
        h = 45 + rnd() * 60,
        w = 34 + rnd() * 26;
      peak.add(
        i % 2 ? 0x7fa3b8 : 0x93b4c4,
        sin(a) * d,
        h / 2 - 8,
        cos(a) * d,
        w,
        h,
        w,
      );
      peak.add(
        0xffffff,
        sin(a) * d,
        h * 0.86 - 8 + 0.4,
        cos(a) * d,
        w * 0.285,
        h * 0.285,
        w * 0.285,
      );
    }
    const cone = new T.ConeGeometry(1, 1, 7);
    peak.mesh(
      scene,
      new T.MeshStandardMaterial({ flatShading: true, fog: false }),
      cone,
    );
    for (let i = 0; i < 90; i++) {
      const a = rnd() * 2 * PI,
        d = LIMIT * 1.42 + rnd() * 60,
        w = 7 + rnd() * 12,
        // The wall is square: near its corners a cloud has to stand further off.
        out = max(d, (LIMIT + w + 3) / max(abs(sin(a)), abs(cos(a))));
      cloud.add(
        0xffffff,
        sin(a) * out,
        -1 + rnd() * 7,
        cos(a) * out,
        w,
        w * 0.42,
        w,
      );
    }
    cloud.mesh(
      scene,
      new T.MeshStandardMaterial({ emissive: 0x8fa8b4, fog: false }),
      new T.OctahedronGeometry(1, 1),
    );
    // Cherry trees outside the wall, and in corners nobody skates through.
    const crown = new Cubes(),
      tree = (x, y, z, k) => {
        solid.add(0x5a3a30, x, y + 1.6 * k, z, 0.4 * k, 3.2 * k, 0.4 * k);
        for (let i = 0; i < 5; i++) {
          const a = i * 1.3;
          crown.add(
            PINK[i % 4],
            x + sin(a) * 1.1 * k * (i ? 1 : 0),
            y + (3.6 + (i % 3) * 0.6) * k,
            z + cos(a) * 1.1 * k * (i ? 1 : 0),
            1.5 * k,
            1.15 * k,
            1.5 * k,
          );
        }
      };
    for (let s = 0; s < 4; s++)
      for (let u = -62; u <= 62; u += 15.5) {
        const q = kit.at(s, u + rnd() * 5, LIMIT + 4);
        tree(q[0], 9 + rnd() * 2, q[1], 1.9 + rnd() * 0.7);
      }
    for (const [x, z] of [
      [-41, -27],
      [41, -27],
      [-41, 27],
      [41, 27],
      [-20.5, 27.5],
      [20.5, 27.5],
      [45, 61],
      [-45, 61],
      [61.5, 46.5],
      [4, -61.5],
      [-4, -61.5],
    ])
      tree(x, slopeTop(x, z), z, 1.35);
    crown.mesh(
      scene,
      sheer(
        new T.MeshStandardMaterial({
          emissive: 0x7a2a4a,
          emissiveIntensity: 0.5,
        }),
        VEIL.tree,
      ),
      new T.IcosahedronGeometry(1, 1),
    );
    // Stone lanterns.
    for (const [x, z] of [
      [-8.2, 13],
      [8.2, 13],
      [-8.2, 33.6],
      [8.2, 33.6],
      [-19.4, 13],
      [19.4, 13],
      [-14.2, -27.6],
      [14.2, -27.6],
    ]) {
      const y = slopeTop(x, z);
      solid.add(0x9a9a90, x, y + 0.7, z, 0.36, 1.4, 0.36);
      neon.add(0xffd98a, x, y + 1.7, z, 0.6, 0.6, 0.6);
      solid.add(0x7e8078, x, y + 2.15, z, 1, 0.22, 1);
    }
    // Bamboo: stalks with a few blades of leaf. They stand in clumps against
    // the bank, so the lanes behind the garden walls stay open.
    const lean = new T.Quaternion(),
      tilt = new T.Euler(),
      bamboo = (x, z) => {
        const y = slopeTop(x, z),
          h = 5.5 + rnd() * 4;
        solid.add(
          rnd() < 0.5 ? 0x5f9a4a : 0x79b356,
          x,
          y + h / 2,
          z,
          0.13,
          h,
          0.13,
        );
        // Narrow leaves droop from the upper half, all the way round.
        for (let k = 0; k < 4; k++) {
          const turn = k * 2.4 + rnd(),
            up = y + h * (0.5 + k * 0.16);
          tilt.set(0.55, turn, 0, "YXZ");
          solid.add(
            [0x86c25a, 0x6fae4c, 0xa3d672][k % 3],
            x + sin(turn) * 0.55,
            up - 0.25,
            z + cos(turn) * 0.55,
            0.34,
            0.05,
            1.3,
            lean.setFromEuler(tilt),
          );
        }
      };
    for (const [x, z] of [
      [-61.4, -25],
      [-61.4, -19.5],
      [-61.4, -14],
      [-61.4, 6],
      [-61.4, 11.5],
      [-61.4, 17],
      [13, -61.4],
      [19, -61.4],
      [25, -61.4],
      [37, -61.4],
    ])
      for (let i = 0; i < 5; i++)
        bamboo(
          x + sin(i * 2.4) * (0.25 + i * 0.12),
          z + cos(i * 2.4) * (0.25 + i * 0.12),
        );
    // Paper lanterns and blue cloth on the fronts of the tea houses.
    for (const [x0, x1, z, top] of [
      [-19.6, -9.4, -51.8, 6.5],
      [-36.6, -25.9, -53, 9],
    ]) {
      for (let x = x0 + 0.6; x < x1; x += 1.6) {
        neon.add(0xff5a3c, x, top - 1.15, z + 0.4, 0.62, 0.8, 0.62);
        solid.add(0x3a1a16, x, top - 0.7, z + 0.4, 0.4, 0.14, 0.4);
      }
      for (let k = 0; k < 5; k++)
        solid.add(
          k % 2 ? 0x2f5f86 : 0x37769f,
          (x0 + x1) / 2 - 2.6 + k * 1.3,
          top - 2.9,
          z + 0.12,
          1.22,
          1.5,
          0.1,
        );
    }
    // The great bell hangs under its roof, clear of heads.
    for (const [y, w, h, c] of [
      [14.15, 2.3, 0.3, 0x8a6a24],
      [14.95, 2, 1.3, 0xb08a34],
      [15.75, 1.5, 0.4, 0xc79c3e],
      [16.2, 0.5, 0.5, 0x6a3a2a],
    ])
      for (const turn of [0, PI / 4]) {
        tilt.set(0, turn, 0, "XYZ");
        solid.add(c, 57.5, y, 57.5, w, h, w, lean.setFromEuler(tilt));
      }
    // A gold finial and prayer flags on the pagoda.
    neon.add(0xffc83a, 0, 24.6, 39.2, 0.28, 5, 0.28);
    for (let k = 0; k < 4; k++)
      neon.add(
        0xffc83a,
        0,
        23.6 + k * 0.8,
        39.2,
        1.1 - k * 0.2,
        0.12,
        1.1 - k * 0.2,
      );
    neon.add(0xffc83a, -60.4, 20, 60.4, 0.24, 4, 0.24);
    for (let k = 0; k < 3; k++)
      neon.add(
        0xffc83a,
        -60.4,
        19.6 + k * 0.8,
        60.4,
        1 - k * 0.2,
        0.12,
        1 - k * 0.2,
      );
    // Petals drift across the arena.
    const n = 340,
      pos = new Float32Array(n * 3),
      home = Array.from({ length: n }, () => [
        (rnd() - 0.5) * 132,
        rnd() * 24,
        (rnd() - 0.5) * 132,
        rnd() * 7,
      ]),
      geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    const petals = new T.Points(
      geo,
      new T.PointsMaterial({ color: 0xffb3cf, size: 0.2 }),
    );
    petals.frustumCulled = false;
    scene.add(petals);
    return (clock) => {
      for (let i = 0; i < n; i++) {
        const h = home[i];
        pos[i * 3] =
          ((h[0] + clock * 1.6 + 1000 * 132 + 66) % 132) -
          66 +
          sin(clock + h[3]);
        pos[i * 3 + 1] = 24 - ((24 - h[1] + clock * 1.1) % 24);
        pos[i * 3 + 2] = h[2] + cos(clock * 0.8 + h[3]) * 1.2;
      }
      geo.attributes.position.needsUpdate = true;
    };
  },
};

// ---------------------------------------------------------------- harbor
export const ribs = () =>
  paint(512, 256, (g) => {
    // Grey corrugation: each container is tinted by its corners.
    for (let x = 0; x < 512; x += 16) {
      const k = g.createLinearGradient(x, 0, x + 16, 0);
      k.addColorStop(0, "#8c8c8c");
      k.addColorStop(0.45, "#f4f4f4");
      k.addColorStop(1, "#a4a4a4");
      g.fillStyle = k;
      g.fillRect(x, 0, 16, 256);
    }
    g.fillStyle = "#5c5c5c";
    g.fillRect(0, 0, 512, 12);
    g.fillRect(0, 244, 512, 12);
    g.fillRect(0, 0, 10, 256);
    g.fillRect(502, 0, 10, 256);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = "rgba(70,40,25,.28)";
      g.fillRect(rnd() * 512, rnd() * 200, 3 + rnd() * 5, 20 + rnd() * 50);
    }
    g.font = "italic 900 74px " + FONT;
    g.fillStyle = "rgba(255,255,255,.9)";
    g.textBaseline = "middle";
    g.fillText(MARK + " LINE", 40, 104);
    g.font = "900 26px " + FONT;
    g.fillText("WR 0427", 372, 210);
  });
const plates = () =>
  paint(512, 512, (g) => {
    g.fillStyle = "#1f3546";
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#b5402f";
    g.fillRect(0, 330, 512, 182);
    g.fillStyle = "#f2ead8";
    g.fillRect(0, 316, 512, 16);
    g.strokeStyle = "rgba(0,0,0,.3)";
    g.lineWidth = 4;
    for (let y = 0; y < 512; y += 128)
      for (let x = -64; x < 512; x += 128)
        g.strokeRect(x + (y % 256 ? 64 : 0), y, 128, 128);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = "rgba(170,90,50,.25)";
      g.fillRect(rnd() * 512, rnd() * 460, 4, 14 + rnd() * 60);
    }
  });
const harbor = {
  neon: [0xff9a1f, 0x2fe0c8, 0xffe14a, 0x4aa8ff],
  sky: {
    background: 0x0d2230,
    fog: [0x1f4a5a, 70, 235],
    stops: [
      [-1, 0x12303c],
      [0, 0x3f8a8c],
      [0.08, 0x2a6b78],
      [0.25, 0x17405a],
      [0.55, 0x0e2440],
      [1, 0x08142a],
    ],
    stars: 300,
    disc: {
      at: [80, 88, 180],
      size: 20,
      color: "#eafcff",
      spot: "rgba(150,200,215,.4)",
      halo: 0x7fe0e8,
    },
  },
  light: [0xe2f6ff, 0x5a93a0, 2.3, 0xffd2a0, 2.1],
  ground: 0x0f2c3a,
  bulb: 0xfff0c0,
  pool: 0xffb45c,
  leaves: [0x3a6a5a, 0x4a7f6a],
  steel: 0x2b4552,
  deck: [0x3a5260, 0xe0812a],
  banks: [0x3c5563, 0x466372],
  roofs: [0x7f97a3, 0x8fa9ad, 0x9aa79a, 0xa89a88],
  crates: [0xff7a3a, 0x3fb8c4, 0xffcb45, 0x5b86e0, 0xe0505e, 0x74c072],
  facades: () => {
    const lit = ["#ffe6a8", "#ffd27a", "#bdf4ff", "#ffcf90"];
    return [
      facade("#dfe6e4", "#ff9a1f", lit),
      facade("#33566a", "#7fc4cf", lit),
      facade("#46616b", "#e0b26a", lit),
      facade("#2f4a5c", "#8ab4c4", lit),
    ];
  },
  ribs,
  plates,
  ride: () => chevrons("#15232c", "#ffe14a", "#ff9a1f", "#f2ead8"),
  ramp: () => roadUp("#33474f", "#ffe14a", "#ff9a1f"),
  roof: () => roofPlan("#a9bcc4"),
  board: () =>
    banner(
      ["#123a4c", "#1d6b78", "#e08a2a", "#1d6b78", "#123a4c"],
      [0xff9a1f, 0x2fe0c8, 0xffe14a, 0x4aa8ff],
    ),
  signs: () =>
    signs(
      [
        MARK,
        "PIER 7",
        "FISH BAR",
        "CARGO",
        "OPEN 24H",
        "LOAD ZONE",
        "CROWN",
        "WHEELS",
      ],
      [0xff9a1f, 0x2fe0c8, 0xffe14a, 0x4aa8ff],
    ),
  floor: () =>
    floorPlan((p) => {
      p.fill("#41596b");
      p.speckle(5600, "rgba(190,230,255,.05)", "rgba(0,10,20,.12)");
      ringRoad(p, "#374c5c", "#ffe14a");
      // Puddles catch the crane lights.
      for (let i = 0; i < 80; i++) {
        const x = (rnd() - 0.5) * 122,
          z = (rnd() - 0.5) * 122;
        for (let k = 0; k < 4; k++)
          p.disc(
            "rgba(110,190,205,.10)",
            x + rnd() * 2,
            z + rnd() * 2,
            0.8 + rnd() * 1.6,
          );
      }
      // Crane tracks, lanes and bay markings.
      for (const s of [-1, 1]) {
        for (const e of [-0.9, 0.9])
          p.rect("#1b2a33", s * 22 + e - 0.12, s * 22 + e + 0.12, -40, 29);
        p.line("#ffe14a", 0.2, s * 25.5, -40, s * 25.5, 29, 1.6);
        p.line("#ffe14a", 0.2, s * 14.6, -20, s * 14.6, 19, 1.6);
      }
      for (const b of boxes)
        if (b.kind === "container") {
          p.g.strokeStyle = "#e9e2cc";
          p.g.lineWidth = 0.16 * p.k;
          p.g.strokeRect(
            p.X(b.x - b.hx - 0.7),
            p.X(b.z - b.hz - 0.7),
            (b.hx * 2 + 1.4) * p.k,
            (b.hz * 2 + 1.4) * p.k,
          );
        }
      // Sleepers and rails of the yard, under the flatcars and between them.
      for (const x of [-59.2, -55.7, -52.2]) {
        for (let z = -48; z < 48; z += 1.4)
          p.rect("#2c3a40", x - 1.25, x + 1.25, z, z + 0.45);
        for (const e of [-0.72, 0.72])
          p.rect("#93a7ad", x + e - 0.08, x + e + 0.08, -48, 48);
      }
      // Hatched loading square.
      p.g.save();
      p.g.beginPath();
      p.g.rect(p.X(-10.5), p.X(-6.5), 21 * p.k, 13 * p.k);
      p.g.clip();
      for (let i = -24; i < 24; i += 1.6)
        p.line("rgba(255,154,31,.75)", 0.42, i, -8, i + 16, 8);
      p.g.restore();
      p.rect("#ff9a1f", -10.8, 10.8, -6.8, -6.4);
      p.rect("#ff9a1f", -10.8, 10.8, 6.4, 6.8);
      p.disc("#22333f", 0, 0, 5.2);
      p.disc("#ff9a1f", 0, 0, 4.9);
      p.disc("#22333f", 0, 0, 4.5);
      p.text(MARK, 0, 0, 3.2, "#ffe14a", "#101c24");
    }),
  scenery(kit) {
    const { scene, solid, neon } = kit;
    skyline(kit, { near: 0x9cc4d0, far: 0x5f8c9c, dark: 0x122430 });
    lamps(
      kit,
      [
        [-28.2, -9],
        [28.2, -12],
        [-13.4, 26.2],
        [13.4, -21.6],
        [-24.8, -28.6],
        [28.6, 18],
        [-28.2, 11.4],
      ],
      0xfff0c0,
      0xffb45c,
      0x22343e,
    );
    // Crane bodies above the beams, clear of anyone skating on top.
    for (const s of [-1, 1]) {
      const x = s * 22;
      for (const z of [-13, 13])
        for (const e of [-2.4, 2.4])
          solid.add(0xe0812a, x + e * 0.5, 6.2, z, 0.22, 12.4, 0.22);
      solid.add(0xe0812a, x, 23, 13, 0.7, 14, 0.7);
      solid.add(0xe0812a, x, 23, -13, 0.7, 14, 0.7);
      solid.add(0xe0812a, x, 29.6, 0, 0.9, 0.9, 27);
      neon.add(0xff3a3a, x, 30.6, 13, 0.6, 0.6, 0.6);
      neon.add(0xff3a3a, x, 30.6, -13, 0.6, 0.6, 0.6);
      for (const z of [-8, 0, 8]) {
        neon.add(0xfff0c0, x, 12.3, z, 1.2, 0.12, 1.6);
        kit.pools.add(0xffc06a, x, 0.035, z, 5.5, 1, 5.5);
      }
    }
    // Ship's funnel, mast and railings on the bridge.
    solid.add(0xb5402f, 25.5, 15.4, 40, 3, 6.6, 1.6);
    solid.add(0xf2ead8, 25.5, 17.2, 40, 3.1, 1, 1.7);
    solid.add(0x22343e, 21, 17, 40.4, 0.3, 10, 0.3);
    neon.add(0xff3a3a, 21, 22, 40.4, 0.5, 0.5, 0.5);
    // Flatcars: a dark bed on bogies under the long containers.
    for (const b of boxes)
      if (b.kind === "container" && b.x < -50 && b.hz > 10) {
        solid.add(
          0x141f26,
          b.x,
          0.45,
          b.z,
          b.hx * 2 + 0.16,
          0.3,
          b.hz * 2 + 0.3,
        );
        for (const e of [-0.8, 0.8])
          solid.add(
            0x141f26,
            b.x,
            0.2,
            b.z + e * b.hz,
            b.hx * 2 + 0.24,
            0.4,
            2.6,
          );
      }
    // The quay crane's frame and its boom, out over the water.
    for (const x of [36, 59.8]) {
      solid.add(0xe0812a, x, 20.4, 59, 0.7, 14, 0.7);
      solid.add(0xe0812a, x, 27.4, 72, 0.7, 0.8, 34);
      neon.add(0xff3a3a, x, 28.2, 88.5, 0.7, 0.7, 0.7);
    }
    solid.add(0xe0812a, 47.9, 27.4, 59, 24.5, 0.9, 0.9);
    solid.add(0xe0812a, 47.9, 27.4, 84, 24.5, 0.7, 0.7);
    solid.add(0xf2ead8, 47.9, 25.6, 66, 4, 2.6, 4);
    neon.add(0xffe6a8, 47.9, 25.6, 63.95, 3.2, 1.1, 0.1);
    // The harbour light: painted bands and a lantern on four posts.
    solid.add(0xf2ead8, -58, 8.9, 58, 5.06, 12.18, 5.06);
    for (const y of [6, 8.6, 11.2, 13.8])
      solid.add(0xd8452f, -58, y, 58, 5.12, 1.3, 5.12);
    for (const a of [-2.3, 2.3])
      for (const b of [-2.3, 2.3])
        solid.add(0xf2ead8, -58 + a, 17, 58 + b, 0.25, 4, 0.25);
    solid.add(0xf2ead8, -58, 19.1, 58, 5.4, 0.3, 5.4);
    neon.add(0xfff3c0, -58, 20.3, 58, 2.6, 2.1, 2.6);
    solid.add(0xd8452f, -58, 21.7, 58, 4, 0.7, 4);
    solid.add(0xd8452f, -58, 22.4, 58, 2.2, 0.8, 2.2);
    // A freighter crosses beyond the wall.
    const ship = new T.Group(),
      hull = new Cubes(),
      lights = new Cubes();
    hull.add(0x17303e, 0, 0, 0, 60, 7, 9);
    hull.add(0xb5402f, 0, -3, 0, 60.2, 2, 9.2);
    for (let i = 0; i < 9; i++)
      hull.add(
        harbor.crates[i % 6],
        -24 + i * 5,
        5 + (i % 3) * 1.3,
        0,
        4.7,
        3.4 + (i % 3) * 2.6,
        8,
      );
    hull.add(0xdfe6e4, 25, 9, 0, 7, 12, 8);
    lights.add(0xffe6a8, 21.4, 13, 0, 0.2, 1.2, 7);
    lights.add(0xffe6a8, 25, 11, -4.05, 6, 0.8, 0.2);
    lights.add(0xff3a3a, 25, 16, 0, 0.6, 0.6, 0.6);
    hull.mesh(ship, new T.MeshStandardMaterial());
    lights.mesh(ship, new T.MeshBasicMaterial());
    scene.add(ship);
    return (clock) =>
      ship.position.set(((clock * 5) % 300) - 150, 10, LIMIT + 20.5);
  },
};
export const THEMES = {
  district,
  drain,
  shrine,
  harbor,
  dome,
  parking,
  playhouse,
  metro,
  town,
};
