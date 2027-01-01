// The look of the outer wards of Kagari: a way of building for each, 13 more
// shops, the ground, the outsides of the four halls, and all that stands about.
// Used by town.js alone; the layout is in src/maps/wards.js.
import * as T from "three";
import { boxes, wedges, groundAt, collide } from "../core/world.js";
import { PLACES, VENUES } from "../maps/town.js";
import {
  INK,
  CREAM,
  GOLD,
  HOT,
  CYAN,
  VIOLET,
  FONT,
  css,
  paint,
  rnd,
  floorPlan,
  Quads,
  Cubes,
  CELL,
  glow,
} from "./paint.js";
import {
  FACE,
  SHADE,
  spot,
  stick,
  sheet,
  grey,
  kana,
  JA,
} from "./town-parts.js";
import { PAINTS } from "./street.js";
import { sheer } from "./veil.js";
import { hall, shell } from "./halls.js";
import { TALLS, chance } from "./fittings.js";
const { sin, cos, max, min, PI, round, abs, hypot, atan2, floor } = Math;

// ------------------------------------------------------------------ shops
// As SHOPS in town.js: names, wall, light, sign, goods.
export const MORE_SHOPS = {
  silk: [
    "絹 さくら",
    "Sakura silk",
    "#4a2e24",
    "#ffe0b8",
    "#b8385a",
    "clothes",
  ],
  sweets: [
    "和菓子 月見",
    "Moonview sweets",
    "#53382a",
    "#ffe6b0",
    "#c8742a",
    "sweets",
  ],
  pottery: [
    "陶房 つち",
    "Earth & kiln",
    "#4a3a2c",
    "#ffdca0",
    "#4a6a7a",
    "pots",
  ],
  fans: ["扇 かぜ", "Windfall fans", "#3e2a26", "#ffe2b4", "#2f7a5a", "fans"],
  candy: [
    "あめ ポップ",
    "Pop! candy",
    "#ff9fc4",
    "#fff4d8",
    "#ff4f8a",
    "sweets",
  ],
  toys: ["おもちゃ箱", "The toy box", "#7fd0e8", "#fff6d0", "#ff9a2a", "toys"],
  crepes: [
    "クレープ ふわ",
    "Fluff crepes",
    "#ffd890",
    "#fff8e0",
    "#8a6af0",
    "cups",
  ],
  sports: [
    "運動具 カケル",
    "Dash sports",
    "#e8eef4",
    "#f4fcff",
    "#1f6fd8",
    "balls",
  ],
  pool: [
    "水泳場 しぶき",
    "Splash pool",
    "#d4ecf4",
    "#c8f4ff",
    "#19a8c8",
    "balls",
  ],
  holo: ["ホロ 幻", "Phantom holo", "#0c1220", "#7ff4ff", "#7a2aff", "screens"],
  ramen: ["麺 電光", "Lightning ramen", "#1a1424", "#ffc27a", "#ff2f7d", "bar"],
  tools: [
    "工具 ボルト",
    "Bolt & tool",
    "#4e5052",
    "#ffe0a0",
    "#e8a01a",
    "wheels",
  ],
  fish: ["魚 しおみ", "Shiomi fish", "#2f5a66", "#dff8ff", "#2f7fc8", "fish"],
};
export const MORE_WORDS = [
  ["着物", "SILK"],
  ["和菓子", "SWEETS"],
  ["陶器", "CLAY"],
  ["扇子", "FANS"],
  ["飴", "CANDY"],
  ["玩具", "TOYS"],
  ["甘味", "CREPES"],
  ["運動", "SPORTS"],
  ["水泳", "SWIM"],
  ["未来", "FUTURE"],
  ["麺", "NOODLES"],
  ["工具", "TOOLS"],
  ["鮮魚", "FISH"],
  ["公園", "PARK"],
  ["地下鉄", "METRO"],
  ["駐車場", "PARKING"],
];
export const MORE_SIGN = Object.fromEntries(
  Object.keys(MORE_SHOPS).map((k, i) => [k, 16 + i]),
);
export const MORE_GOODS = {
  sweets(g, w, h) {
    for (let r = 0; r < 4; r++) {
      const y = ((r + 1) * h) / 4 - 5;
      for (let x = 12; x < w; x += 19) {
        g.fillStyle = `hsl(${(rnd() * 360) | 0} 90% 70%)`;
        g.beginPath();
        g.arc(x, y - 9, 8, 0, 7);
        g.fill();
        g.fillStyle = "rgba(255,255,255,.7)";
        g.fillRect(x - 4, y - 14, 4, 3);
      }
      g.fillStyle = "rgba(90,50,40,.8)";
      g.fillRect(0, y, w, 4);
    }
  },
  pots(g, w, h) {
    for (let r = 0; r < 3; r++) {
      const y = ((r + 1) * h) / 3 - 5;
      for (let x = 18; x < w - 6; x += 34) {
        const k = 9 + rnd() * 6;
        g.fillStyle = ["#a85a34", "#4a7a8a", "#d8ccb0", "#5a6a4a"][
          (rnd() * 4) | 0
        ];
        g.beginPath();
        g.ellipse(x, y - k, k, k, 0, 0, 7);
        g.fill();
        g.fillRect(x - k * 0.5, y - k * 2.5, k, k);
      }
      g.fillStyle = "#3a2418";
      g.fillRect(0, y, w, 4);
    }
  },
  fans(g, w, h) {
    for (let r = 0; r < 2; r++)
      for (let x = 34; x < w; x += 60) {
        const y = 66 + (r * h) / 2;
        for (let i = 0; i < 6; i++) {
          g.fillStyle =
            i % 2 ? "#fff4e0" : ["#c8385a", "#2f7a8a", "#d89a2a"][(x + r) % 3];
          g.beginPath();
          g.moveTo(x, y);
          g.arc(x, y, 36, PI + (i * PI) / 6, PI + ((i + 1) * PI) / 6);
          g.fill();
        }
      }
  },
  toys(g, w, h) {
    for (let r = 0; r < 3; r++) {
      const y = ((r + 1) * h) / 3 - 5;
      for (let x = 14; x < w - 14; x += 30) {
        g.fillStyle = `hsl(${(rnd() * 360) | 0} 80% 60%)`;
        if (rnd() < 0.5) {
          for (const [a, b, c] of [
            [0, -12, 11],
            [-8, -26, 5],
            [8, -26, 5],
            [0, -20, 8],
          ]) {
            g.beginPath();
            g.arc(x + a, y + b, c, 0, 7);
            g.fill();
          }
        } else g.fillRect(x - 11, y - 22, 22, 22);
      }
      g.fillStyle = "#b87a4a";
      g.fillRect(0, y, w, 5);
    }
  },
  balls(g, w, h) {
    for (let r = 0; r < 3; r++) {
      const y = ((r + 1) * h) / 3 - 6;
      for (let x = 18; x < w; x += 32) {
        g.fillStyle = ["#f07a2a", "#ffffff", "#e8d23a", "#2f8fd8"][
          (rnd() * 4) | 0
        ];
        g.beginPath();
        g.arc(x, y - 13, 12, 0, 7);
        g.fill();
        g.strokeStyle = "rgba(20,30,50,.55)";
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x - 8, y - 13, 10, -1, 1);
        g.stroke();
      }
      g.fillStyle = "#8fa4b8";
      g.fillRect(0, y, w, 4);
    }
  },
  fish(g, w, h) {
    for (let r = 0; r < 3; r++) {
      const y = 34 + (r * h) / 3;
      g.fillStyle = "#e4f4fa";
      g.fillRect(2, y - 4, w - 4, 26);
      for (let x = 22; x < w - 10; x += 38) {
        g.fillStyle = ["#6a8aa8", "#d8685a", "#8aa8b8"][(rnd() * 3) | 0];
        g.beginPath();
        g.ellipse(x, y + 8, 14, 6, 0.15, 0, 7);
        g.fill();
        g.beginPath();
        g.moveTo(x - 12, y + 6);
        g.lineTo(x - 20, y);
        g.lineTo(x - 20, y + 13);
        g.fill();
      }
    }
  },
};

// ---------------------------------------------------------- ways of building
// Two storeys, 8 m wide and 6.4 m high, as `upper` in town.js. On a side with
// no shop they reach down to the street.
export const MORE_STYLES = [
  "edo",
  "candy",
  "white",
  "cyber",
  "brutal",
  "rust",
  "canal",
];
const CANDY = [0xffb8d4, 0xa8e4f4, 0xffe4a0, 0xc4f0c0, 0xd8c4ff, 0xffc8a8];
// What a house is tinted with: only the candy ones differ much.
export const tintOf = (style, i) =>
  style === "candy"
    ? CANDY[i % 6]
    : style === "canal"
      ? [0xffffff, 0xffe0c8, 0xd4f0ec, 0xf4ecd0][i % 4]
      : style === "rust"
        ? [0xffffff, 0xd8e4ea, 0xffdcc4][i % 3]
        : 0xffffff;
export const roofOf = (style, i) =>
  ({
    edo: [0x4a5464, 0x55525c],
    candy: [0xffc0d8, 0xb8e8f4, 0xfff0b8],
    white: [0xdce8f4, 0xc4d8ec],
    cyber: [0x2a3454, 0x342a54],
    brutal: [0xa4a49c, 0x94968f],
    rust: [0x9a6a4c, 0x7a7470],
    canal: [0x4f8a90, 0xb8705a],
  })[style]?.[i % 2];
export const moreUpper = (style) =>
  paint(768, 614, (g, W, H) => {
    const F = H / 2,
      box = (c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h)),
      streaks = (n, c) => {
        for (let i = 0; i < n; i++) {
          g.globalAlpha = rnd() * 0.16;
          box(c, rnd() * W, rnd() * H, 3 + rnd() * 6, 40 + rnd() * 130);
        }
        g.globalAlpha = 1;
      },
      light = (x, y, w, h, on, c = "#ffd98a", off = "#26304e") => {
        const k = g.createLinearGradient(0, y, 0, y + h);
        k.addColorStop(0, on ? "#fff4d0" : off);
        k.addColorStop(0.5, on ? c : off);
        k.addColorStop(1, on ? c : "#141a30");
        g.fillStyle = k;
        g.fillRect(x, y, w, h);
      };
    if (style === "edo") {
      // Dark posts, white plaster, paper windows behind a lattice.
      box("#e4d8c0", 0, 0, W, H);
      streaks(60, "#6a4a30");
      for (let f = 0; f < 2; f++) {
        const y = f * F;
        for (let i = 0; i < 4; i++) {
          const x = i * 192;
          if (i % 2 === f) {
            box("#2e1f18", x + 18, y + 70, 160, 150);
            light(x + 25, y + 77, 146, 136, rnd() < 0.75, "#ffc87a", "#5a4a40");
            for (let a = x + 25; a < x + 171; a += 12)
              box("#33221a", a, y + 77, 5, 136);
            box("#33221a", x + 25, y + 140, 146, 6);
          } else {
            box("#4a3226", x + 12, y + 190, 172, 100);
            for (let a = 0; a < 7; a++)
              box("rgba(20,10,6,.4)", x + 12, y + 190 + a * 14, 172, 3);
          }
          box("#33221a", x - 7, y, 14, F);
        }
        box("#33221a", 0, y, W, 16);
        box("#33221a", 0, y + 286, W, 18);
        box("#3d4a5e", 0, y + 24, W, 20);
        for (let a = 0; a < W; a += 16) box("#2a3446", a, y + 24, 4, 20);
      }
    } else if (style === "candy") {
      // White piping, round windows, hearts and dots on a wall that is tinted.
      box("#ffffff", 0, 0, W, H);
      for (let i = 0; i < 8; i++)
        if (i % 2) box("rgba(255,120,170,.13)", i * 96, 0, 96, H);
      for (let f = 0; f < 2; f++)
        for (let i = 0; i < 4; i++) {
          const x = i * 192 + 96,
            y = f * F + 160,
            on = rnd() < 0.7;
          g.fillStyle = "#ffffff";
          g.beginPath();
          g.arc(x, y, 74, 0, 7);
          g.fill();
          g.strokeStyle = ["#ff5a94", "#3ab8e0", "#ffa82a", "#8a6af0"][
            (i + f) % 4
          ];
          g.lineWidth = 13;
          g.stroke();
          g.fillStyle = on ? "#ffe490" : "#6aa4d8";
          g.beginPath();
          g.arc(x, y, 58, 0, 7);
          g.fill();
          box("#ffffff", x - 5, y - 58, 10, 116);
          box("#ffffff", x - 58, y - 5, 116, 10);
          box("#ff7aa8", x - 70, y + 70, 140, 18);
          for (let a = 0; a < 7; a++) {
            g.fillStyle = ["#ff5a94", "#ffd23a", "#ffffff"][a % 3];
            g.beginPath();
            g.arc(x - 60 + a * 20, y + 66, 9, 0, 7);
            g.fill();
          }
        }
      for (let f = 0; f < 2; f++)
        for (let x = 24; x < W; x += 48) {
          // Icing runs down from every floor.
          g.fillStyle = "#fffaf4";
          g.beginPath();
          g.arc(x, f * F + 12, 25, 0, PI);
          g.fill();
          box("#fffaf4", x - 24, f * F, 48, 14);
        }
    } else if (style === "white") {
      // Large white panels with a ribbon of glass.
      box("#eef3f8", 0, 0, W, H);
      for (let f = 0; f < 2; f++) {
        const y = f * F,
          k = g.createLinearGradient(0, y + 90, 0, y + 220);
        k.addColorStop(0, "#bfe6ff");
        k.addColorStop(0.5, "#4a9ae0");
        k.addColorStop(1, "#1f4a8a");
        g.fillStyle = k;
        g.fillRect(0, y + 90, W, 130);
        for (let i = 0; i < 12; i++) {
          if (rnd() < 0.45)
            box("rgba(255,246,210,.8)", i * 64, y + 90, 64, 130);
          box("#f8fbff", i * 64 - 3, y + 90, 6, 130);
        }
        box("#1f6fd8", 0, y + 228, W, 10);
        box("rgba(30,60,110,.18)", 0, y, W, 4);
        for (let i = 0; i < 4; i++)
          box("rgba(30,60,110,.14)", i * 192, y, 4, F);
      }
      streaks(24, "#5a7090");
    } else if (style === "cyber") {
      // Strips of glass in the light of one room each, closed panels between.
      box("#121936", 0, 0, W, H);
      const rooms = [
        ["#7ff4ff", "#1f7ab0"],
        ["#ff8ad0", "#8a2a8a"],
        ["#b49aff", "#4a3ab8"],
        ["#ffdca0", "#c8783a"],
      ];
      for (let f = 0; f < 2; f++)
        for (let i = 0; i < 4; i++) {
          const x = i * 192 + 16,
            y = f * F + 40,
            on = rnd() < 0.62,
            [hi, lo] = rooms[(rnd() * 4) | 0],
            k = g.createLinearGradient(0, y, 0, y + 190);
          k.addColorStop(0, on ? hi : "#26325e");
          k.addColorStop(1, on ? lo : "#0c1024");
          g.fillStyle = k;
          g.fillRect(x, y, 160, 190);
          if (on) {
            box("rgba(255,255,255,.6)", x + 8, y + 8, 144, 7);
            box("rgba(10,10,30,.5)", x + 20 + rnd() * 60, y + 110, 50, 80);
            box("rgba(10,10,30,.35)", x + 90 + rnd() * 30, y + 70, 24, 120);
          }
          for (let a = 1; a < 4; a++) box("#0c1124", x + a * 40 - 3, y, 6, 190);
          box("#0c1124", x, y + 62, 160, 5);
          for (let a = 0; a < 4; a++)
            box("#1e2850", x + 6, y + 206 + a * 13, 148, 6);
          box("#232e5c", x - 16, y - 40, 15, F);
        }
      for (const y of [0, F]) {
        box("#0a0e1c", 0, y, W, 26);
        box("#5a3aff", 0, y + 10, W, 6);
      }
    } else if (style === "brutal") {
      // Raw concrete: the marks of the boards, deep windows, tie holes.
      box("#a09e96", 0, 0, W, H);
      for (let y = 0; y < H; y += 19)
        box(
          `rgba(${rnd() < 0.5 ? "255,255,245" : "20,20,20"},${rnd() * 0.09})`,
          0,
          y,
          W,
          17,
        );
      streaks(110, "#2a2a2c");
      for (let f = 0; f < 2; f++) {
        const y = f * F;
        for (let i = 0; i < 6; i++) {
          const x = i * 128 + 22;
          box("#5e5d58", x, y + 76, 84, 160);
          box("#43423f", x, y + 76, 84, 26);
          light(x + 16, y + 102, 60, 126, rnd() < 0.42, "#ffcf7a", "#39424e");
          box("#c0beb4", x - 6, y + 232, 96, 13);
        }
        box("#87857e", 0, y, W, 34);
        box("rgba(0,0,0,.35)", 0, y + 34, W, 8);
        for (let x = 32; x < W; x += 64) box("#6a6862", x, y + 14, 7, 7);
      }
    } else if (style === "rust") {
      for (let x = 0; x < W; x += 24) {
        const k = g.createLinearGradient(x, 0, x + 24, 0);
        k.addColorStop(0, "#5e5450");
        k.addColorStop(0.5, "#948680");
        k.addColorStop(1, "#5a504c");
        g.fillStyle = k;
        g.fillRect(x, 0, 24, H);
      }
      for (let i = 0; i < 90; i++) {
        g.globalAlpha = 0.15 + rnd() * 0.4;
        box(
          ["#a8502a", "#7a3a20", "#c8743a"][(rnd() * 3) | 0],
          rnd() * W,
          rnd() * H,
          5 + rnd() * 26,
          30 + rnd() * 130,
        );
      }
      g.globalAlpha = 1;
      for (let f = 0; f < 2; f++) {
        box("#3a3634", 0, f * F + 60, W, 92);
        for (let i = 0; i < 12; i++)
          light(
            i * 64 + 6,
            f * F + 67,
            52,
            78,
            rnd() < 0.5,
            "#ffb45a",
            "#3a4a50",
          );
        box("#46403c", 0, f * F, W, 12);
      }
    } else {
      // The canal: washed walls with shutters, and a wainscot of tiles.
      box("#e8dcc4", 0, 0, W, H);
      streaks(70, "#7a6a4a");
      for (let f = 0; f < 2; f++) {
        const y = f * F;
        for (let i = 0; i < 4; i++) {
          const x = i * 192 + 52;
          box("#4a3a30", x - 6, y + 74, 100, 152);
          light(x, y + 80, 88, 140, rnd() < 0.62, "#ffd08a");
          box("#4a3a30", x + 41, y + 80, 6, 140);
          for (const s of [-46, 94]) {
            box("#2f8f8a", x + s, y + 74, 40, 152);
            for (let a = 0; a < 9; a++)
              box("rgba(0,30,40,.3)", x + s + 4, y + 82 + a * 16, 32, 5);
          }
          box("#a8503a", x - 10, y + 228, 108, 24);
          for (let a = 0; a < 10; a++) {
            g.fillStyle = ["#5aa84a", "#ff6a7a", "#ffd23a"][a % 3];
            g.beginPath();
            g.arc(x - 2 + a * 10, y + 226, 9, 0, 7);
            g.fill();
          }
        }
        for (let x = 0; x < W; x += 24) {
          box((x / 24) % 2 ? "#2f7a9a" : "#e8f0ec", x, y + 282, 24, 24);
          box((x / 24) % 2 ? "#e8f0ec" : "#2f7a9a", x + 6, y + 288, 12, 12);
        }
      }
    }
  });

// ------------------------------------------------------------------- ground
const pick = (list) => list[(rnd() * list.length) | 0];
export const outskirts = () =>
  floorPlan(
    (d) => {
      const { g, k, X } = d,
        tiles = (x0, x1, z0, z1, step, list, gap = 0.05, chance = 1) => {
          for (let x = x0; x < x1; x += step)
            for (let z = z0; z < z1; z += step)
              if (rnd() < chance)
                d.rect(
                  pick(list),
                  x + gap / 2,
                  min(x1, x + step - gap / 2),
                  z + gap / 2,
                  min(z1, z + step - gap / 2),
                );
        },
        path = (color, width, ...points) => {
          g.strokeStyle = color;
          g.lineWidth = width * k;
          g.lineCap = g.lineJoin = "round";
          g.beginPath();
          points.forEach(([x, z], i) =>
            i ? g.lineTo(X(x), X(z)) : g.moveTo(X(x), X(z)),
          );
          g.stroke();
          g.lineCap = "butt";
        },
        oval = (color, x, z, a, b) => {
          g.fillStyle = color;
          g.beginPath();
          g.ellipse(X(x), X(z), a * k, b * k, 0, 0, 7);
          g.fill();
        };
      d.fill("#2b3048");
      d.speckle(9000, "rgba(200,215,255,.05)", "rgba(0,0,10,.13)");
      const white = "rgba(235,238,255,.82)",
        yellow = "rgba(255,205,90,.85)";
      // The ring street, the ring road and the avenues out to the gates.
      for (const s of [-1, 1]) {
        d.line(yellow, 0.18, -121, s * 56, 121, s * 56, 2);
        d.line(yellow, 0.18, s * 56, -121, s * 56, 121, 2);
        d.line(white, 0.2, -128, s * 125.5, 128, s * 125.5, 3);
        d.line(white, 0.2, s * 125.5, -128, s * 125.5, 128, 3);
        for (const o of [121.6, 129.6]) {
          d.line(white, 0.16, -o, s * o, o, s * o);
          d.line(white, 0.16, s * o, -o, s * o, o);
        }
        d.line(white, 0.18, 0, s * 62, 0, s * 116, 2);
        d.line(white, 0.18, s * 62, 0, s * 116, 0, 2);
        for (const o of [-8.2, 8.2]) {
          d.line(white, 0.16, o, s * 62, o, s * 120);
          d.line(white, 0.16, s * 62, o, s * 120, o);
        }
        for (let i = -6; i <= 6; i++) {
          d.rect(
            white,
            i * 1.25 - 0.32,
            i * 1.25 + 0.32,
            s * 63.4 - 1.5,
            s * 63.4 + 1.5,
          );
          d.rect(
            white,
            s * 63.4 - 1.5,
            s * 63.4 + 1.5,
            i * 1.25 - 0.32,
            i * 1.25 + 0.32,
          );
        }
      }
      // Silk Lanes: old flags, darker in the lanes.
      d.rect("#8f8a82", 60.8, 121.2, 60.8, 121.2);
      tiles(
        61,
        121,
        61,
        121,
        1,
        ["#5c5654", "#6a625c", "#746a60", "#54504f", "#665c58"],
        0.08,
      );
      // Hanami Park.
      d.rect("#a8a08a", -51.2, 51.2, 60.8, 121.2);
      for (const s of [-1, 1]) {
        const [a, b] = s < 0 ? [-51, -9.4] : [9.4, 51];
        d.rect("#3f7a48", a, b, 61, 121);
        for (let i = 0; i < 2600; i++) {
          const x = a + rnd() * (b - a - 0.9),
            z = 61 + rnd() * 59;
          d.rect(
            pick(["#478550", "#3a7044", "#54935a", "#336740"]),
            x,
            x + 0.3 + rnd() * 0.6,
            z,
            z + 0.2 + rnd() * 0.5,
          );
        }
      }
      const sand = "#cbb78e",
        edge = "#8f7f60";
      for (const [c, w] of [
        [edge, 3.4],
        [sand, 2.9],
      ]) {
        path(
          c,
          w,
          [-9, 75],
          [-24, 75],
          [-48, 74],
          [-48.6, 104],
          [-26, 103.4],
          [-9, 103],
        );
        path(c, w, [-18, 75], [-17.4, 90], [-18, 103]);
        path(
          c,
          w,
          [9, 73],
          [30, 73.6],
          [49, 74],
          [49, 106],
          [30, 106.4],
          [9, 105],
        );
        path(c, w, [9, 91], [17, 91]);
        path(c, w, [45, 91], [49, 91]);
        path(c, w, [42, 107], [42, 104]);
        path(c, w, [17, 72], [17, 60]);
      }
      d.rect("#d8c48e", -45, -22, 61.6, 73); // the sand of the playground
      d.rect("#9aa0a8", -47, -19, 103.6, 120.6);
      // The pond, its bank of stones, deeper in the middle.
      oval("#8a8c84", 31, 91, 15.4, 13.6);
      oval("#2a6a80", 31, 91, 14.6, 12.8);
      oval("#1f5570", 31, 91, 11, 9.2);
      for (let i = 0; i < 70; i++) {
        const a = (i / 70) * PI * 2;
        d.disc(
          pick(["#a4a69c", "#7c7e78", "#94968c"]),
          31 + cos(a) * 15,
          91 + sin(a) * 13.2,
          0.3 + rnd() * 0.45,
        );
      }
      for (let i = 0; i < 900; i++)
        d.disc(
          "rgba(255,190,214,.75)",
          rnd() * 102 - 51,
          61 + rnd() * 60,
          0.09 + rnd() * 0.08,
        );
      // Candy Hill: checks of cream and pink, dots, a pinwheel.
      d.rect("#ffffff", -121.2, -60.8, 60.8, 121.2);
      for (let x = -121; x < -61; x += 2)
        for (let z = 61; z < 121; z += 2)
          d.rect(((x + z) / 2) % 2 ? "#ecc2d0" : "#f4e4cc", x, x + 2, z, z + 2);
      for (let i = 0; i < 90; i++)
        d.disc(
          pick(["#f08ab0", "#8accdc", "#f0c860", "#a894e0", "#94d0a0"]),
          -119 + rnd() * 56,
          63 + rnd() * 56,
          0.35 + rnd() * 0.5,
        );
      for (let i = 0; i < 16; i++) {
        g.fillStyle = ["#ff7aa8", "#fff4e0", "#5ac4e0", "#ffd25a"][i % 4];
        g.beginPath();
        g.moveTo(X(-89), X(79));
        g.arc(X(-89), X(79), 3.4 * k, (i * PI) / 8, ((i + 1) * PI) / 8);
        g.fill();
      }
      // The Stadium Quarter: pale stone, a blue track, two courts.
      d.rect("#f4f8fc", -121.2, -60.8, -51.2, 51.2);
      d.rect("#aeb9c8", -121, -61, -51, 51);
      tiles(-121, -61, -51, 51, 3, ["#b8c3d0", "#a6b2c2", "#b0bccb"], 0.1);
      d.rect("#8e9bb0", -121, -61, -9, 9);
      d.line(white, 0.18, -62, 0, -120, 0, 2);
      const track = (c, o) => {
        g.strokeStyle = c;
        g.lineWidth = o[1] * k;
        g.beginPath();
        g.roundRect(
          X(-93 - o[0]),
          X(31 - o[0]),
          2 * o[0] * k,
          2 * o[0] * k,
          7 * k,
        );
        g.stroke();
      };
      track("#1f62c0", [19.6, 4.2]);
      for (const o of [18, 19, 20, 21])
        track("rgba(255,255,255,.75)", [o + 0.1, 0.1]);
      for (const [z, a, b] of [
        [-39, "#d8642a", "#2f6fc8"],
        [-22, "#2f8f6a", "#d8a02a"],
      ]) {
        d.rect(a, -98, -84, z - 7.4, z + 7.4);
        d.rect(b, -96, -86, z - 5.6, z + 5.6);
        for (const [x0, z0, x1, z1] of [
          [-96, -5.6, -86, -5.6],
          [-96, 5.6, -86, 5.6],
          [-96, -5.6, -96, 5.6],
          [-86, -5.6, -86, 5.6],
          [-96, 0, -86, 0],
        ])
          d.line("#ffffff", 0.14, x0, z + z0, x1, z + z1);
      }
      // Neon Core: black glass with light in the joints.
      d.rect("#19e3f2", -121.3, -60.7, -121.3, -60.7);
      d.rect("#10142a", -121, -61, -121, -61);
      tiles(
        -121,
        -61,
        -121,
        -61,
        2,
        ["#141a34", "#10152c", "#182040", "#12182e"],
        0.07,
      );
      for (let i = 0; i < 46; i++) {
        // Paths of a circuit, always square.
        let x = round(-119 + rnd() * 56),
          z = round(-119 + rnd() * 56);
        const c = pick([
          "rgba(25,227,242,.8)",
          "rgba(255,47,157,.75)",
          "rgba(122,90,255,.85)",
        ]);
        for (let n = 0; n < 3; n++) {
          const l = (2 + ((rnd() * 5) | 0)) * (rnd() < 0.5 ? 1 : -1),
            [u, v] =
              n % 2
                ? [x, max(-120, min(-62, z + l))]
                : [max(-120, min(-62, x + l)), z];
          d.line(c, 0.12, x, z, u, v);
          ((x = u), (z = v));
        }
        d.disc(c, x, z, 0.26);
      }
      for (const [r, c] of [
        [7.2, "#19e3f2"],
        [6.9, "#10142a"],
        [5.8, "#ff2f9d"],
        [5.6, "#10142a"],
      ])
        d.disc(c, -91, -91, r);
      // The Concrete Yards: slabs with wide joints and numbers sprayed on them.
      d.rect("#6c6c66", -51.2, 51.2, -121.2, -60.8);
      for (const s of [-1, 1]) {
        const [a, b] = s < 0 ? [-51, -9.4] : [9.4, 51];
        tiles(
          a,
          b,
          -121,
          -61,
          4,
          ["#8d8c85", "#84837c", "#96958d", "#7c7b75"],
          0.16,
        );
      }
      d.rect("#4a4d55", -9.2, 9.2, -121, -61);
      d.line(white, 0.18, 0, -62, 0, -116, 2);
      for (const [s, x, z] of [
        ["07", -30, -120],
        ["12", 31, -107],
        ["K4", 18, -76],
        ["09", -44, -75.4],
      ])
        d.text(s, x, z, 3, "rgba(240,170,40,.85)", "rgba(0,0,0,0)");
      for (let i = 0; i < 30; i++)
        d.disc(
          "rgba(30,30,32,.14)",
          rnd() * 102 - 51,
          -61 - rnd() * 60,
          0.6 + rnd() * 2,
        );
      // Rust Docks: oil, rails and warning stripes.
      d.rect("#3c3a3c", 60.8, 121.2, -121.2, -60.8);
      for (let i = 0; i < 260; i++)
        d.disc(
          pick([
            "rgba(150,74,34,.13)",
            "rgba(10,10,14,.2)",
            "rgba(190,110,60,.09)",
          ]),
          61 + rnd() * 60,
          -61 - rnd() * 60,
          0.4 + rnd() * 2.4,
        );
      for (const x of [80, 102])
        for (const o of [-0.7, 0.7])
          d.line("#9a8a80", 0.14, x + o, -120, x + o, -62);
      for (let x = 81; x < 102; x += 1.4)
        for (const z of [-91.6, -84.6]) {
          g.fillStyle = "#e8a81a";
          g.beginPath();
          g.moveTo(X(x), X(z));
          g.lineTo(X(x + 0.7), X(z));
          g.lineTo(X(x + 1.2), X(z + 0.8));
          g.lineTo(X(x + 0.5), X(z + 0.8));
          g.fill();
        }
      // The Canal Market: bricks laid in a zigzag; the bed of the canal.
      d.rect("#d8c8a4", 60.8, 121.2, -51.2, 51.2);
      for (let x = 61; x < 121; x += 1)
        for (let z = -51; z < 51; z += 0.5)
          d.rect(
            pick(["#a86a50", "#b87a5c", "#9a6048", "#c08a6a"]),
            x + 0.03,
            x + 0.97,
            z + 0.03,
            z + 0.47,
          );
      d.rect("#8a6a5a", 61, 121, -9, 9);
      d.line(white, 0.18, 62, 0, 120, 0, 2);
      d.rect("#e4dcc4", 61, 121, 27.2, 34.8);
      d.rect("#1f5a68", 61, 121, 28, 34);
    },
    4096,
    136,
  );

// ------------------------------------------------------------------- halls
const boardsOf = [
  // The four halls, then the wards as they stand on the arches.
  ["dome", "かがりドーム", "KAGARI DOME", 0x19b7ff],
  ["parking", "駐車場", "KAGARI PARKING", 0xffd23a],
  ["playhouse", "あそび館", "KAGARI PLAYHOUSE", 0xff7ab0],
  ["metro", "地下鉄", "KAGARI UNDERGROUND", 0x2fd0a8],
  ["park", "花見公園", "HANAMI PARK", 0xffa0c4],
  ["silk", "絹の小路", "SILK LANES", 0xffb84a],
  ["candy", "あめの丘", "CANDY HILL", 0xff6aa8],
  ["stadium", "競技場街", "STADIUM QUARTER", 0x3a9aff],
  ["neon", "電脳街", "NEON CORE", 0x19e3f2],
  ["yards", "団地", "CONCRETE YARDS", 0xffc83a],
  ["docks", "錆の埠頭", "RUST DOCKS", 0xff7a3a],
  ["canal", "運河市場", "CANAL MARKET", 0x3ad0c0],
  ["old", "かがり旧街", "KAGARI OLD TOWN", GOLD],
];
const plates = () =>
  paint(
    1024,
    1024,
    (g) =>
      boardsOf.forEach(([, ja, en, hue], i) => {
        const y = i * 78;
        g.fillStyle = "#120e1e";
        g.fillRect(0, y, 1024, 78);
        g.fillStyle = css(hue);
        g.fillRect(0, y, 1024, 5);
        g.fillRect(0, y + 73, 1024, 5);
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillStyle = "#fffaf0";
        g.font = "italic 900 48px " + FONT;
        g.fillText(en, kana() ? 660 : 512, y + 42, 620);
        if (kana()) {
          g.font = `900 40px ${JA}`;
          g.fillText(ja, 190, y + 40, 320);
        }
      }),
    false,
  );
const plateUv = (id) => {
  const i = boardsOf.findIndex((b) => b[0] === id);
  return [0, 1 - ((i + 1) * 78) / 1024, 1, 78 / 1024];
};
export const hueOf = (id) => boardsOf.find((b) => b[0] === id)[3];
const TOP = {
  dome: 0xe4eef8,
  dome2: 0xeef6ff,
  parking: 0x9a9d9e,
  playhouse: 0xfff0d8,
  blocks: 0xffe0a0,
  metro: 0xb8d0c8,
  sky: 0x3a4a7a,
  yard: 0xa8a69c,
  coping: 0xb4bac4,
  ledge: 0xa0a29e,
  pavilion: 0x3f5a62,
  island: 0xa8a48c,
  hill: 0x55935a,
  play: 0xffc23a,
  climber: 0xff7a4a,
  bleacher: 0xd4e0ec,
  holo: 0x2a3464,
  spire: 0x161c38,
  arch: 0xc8785a,
  rainbow: 0xffffff,
  stall: 0xf0e4c8,
};
export const KINDS = [...Object.keys(TOP), "trunk", "grass", "slide", "bench"];

// ------------------------------------------------------------------ things
// What stands at the kerbs of the old wards and is painted on their streets.
// `pen` is the one of ground.js.
export function streetside({ street, fit }, pen) {
  const white = "#dfe3f2",
    yellow = "#f0b83a",
    put = (name, x, z, yaw = 0, ...how) =>
      street.put(name, x, 0, z, yaw, 1, ...how),
    // An arrow for whoever skates along `yaw`; `bend` -1 or 1: to one side.
    arrow = (x, z, yaw, bend = 0, c = white) => {
      const at = (u, v) => [
        x - u * cos(yaw) + v * sin(yaw),
        z + u * sin(yaw) + v * cos(yaw),
      ];
      pen.shape(c, at(-0.16, -2), at(0.16, -2), at(0.16, 1), at(-0.16, 1));
      if (!bend) pen.shape(c, at(-0.6, 0.9), at(0.6, 0.9), at(0, 2.3));
      else {
        pen.shape(c, at(0, 0.68), at(0, 1), at(bend, 1), at(bend, 0.68));
        pen.shape(
          c,
          at(bend * 0.95, 0.2),
          at(bend * 0.95, 1.5),
          at(bend * 2, 0.85),
        );
      }
    },
    across = (c, x, z, yaw, wide, thick = 0.45) =>
      pen.line(
        c,
        thick,
        x - (cos(yaw) * wide) / 2,
        z + (sin(yaw) * wide) / 2,
        x + (cos(yaw) * wide) / 2,
        z - (sin(yaw) * wide) / 2,
      );
  // ------------------------------------------------------------- paint
  const slow = kana() ? "徐行" : "SLOW",
    stop = kana() ? "止まれ" : "STOP";
  // Four quarters of the ring street and of the ring road, each turned on.
  for (let q = 0; q < 4; q++) {
    const yaw = (q * PI) / 2,
      // `u` along the street, `v` out from the middle of town.
      to = (u, v) => [
        round((v * cos(yaw) + u * sin(yaw)) * 100) / 100,
        round((u * cos(yaw) - v * sin(yaw)) * 100) / 100,
      ];
    // The side at +x for q = 0: one skates along it with `yaw`.
    for (const s of [-1, 1]) {
      const way = yaw + (s > 0 ? 0 : PI),
        v = 56 + s * 2.5;
      across(white, ...to(-s * 11.5, v), way, 4.4);
      pen.word(stop, ...to(-s * 14.4, v), 2, white, way);
      arrow(...to(-s * 19, v), way);
      arrow(...to(s * 30, v), way, s);
      pen.word(slow, ...to(s * 22, v), 2, yellow, way);
      pen.word("30", ...to(-s * 40, v), 2.4, yellow, way);
      // The ring road.
      const o = 125.5 + s * 2.1;
      arrow(...to(s * 52, o), way, 0);
      pen.word("KAGARI", ...to(-s * 30, o), 2.2, white, way);
      arrow(...to(-s * 74, o), way, 0);
      pen.word("40", ...to(s * 70, o), 2.4, yellow, way);
      // The avenues, on the way out and back in.
      const [a, b] = [to(-s * 3.9, 88), to(-s * 3.9, 42)],
        out = yaw + (s > 0 ? PI / 2 : -PI / 2);
      arrow(...a, out);
      arrow(...b, out, s > 0 ? 1 : 0);
      across(white, ...to(-s * 3.9, s > 0 ? 48.6 : 66.4), out, 7.2);
    }
    // Hatched ground where nobody may stand, at the corners of the ring.
    for (let k = 0; k < 5; k++) {
      const [x0, z0] = to(122.4 + k * 1.3, 129.3),
        [x1, z1] = to(129.3, 122.4 + k * 1.3);
      pen.line(yellow, 0.2, x0, z0, x1, z1);
    }
    // -------------------------------------------------------- iron lids
    for (let u = -104; u <= 104; u += 26) {
      const [x, z] = to(u + 5, u % 52 ? 53.2 : 58.6);
      if (abs(u) < 60 && clearAt(x, z, 0.3))
        put("manhole", x, z, u, abs(u / 26) % 2);
      const [a, b] = to(u - 7, 123.2);
      if (clearAt(a, b, 0.3)) put("manhole", a, b, u, 1);
      const [c, e] = to(5.6, abs(u) + 14);
      if (u > 0 && clearAt(c, e, 0.3)) put("manhole", c, e, u, 0);
    }
    // ------------------------------------------------------- at the kerbs
    // Inner and outer edge of the ring street, inner edge of the ring road.
    const KERB = [
      "guard",
      "roadsign",
      "guard",
      "rack",
      "guard",
      "bins",
      "roadsign",
      "guard",
      "trough",
      "cabinet",
    ];
    let n = q * 3;
    for (const [v, from, step, face] of [
      [50.55, 11, 5.3, 0],
      [61.1, 11, 6.1, PI],
      [120.75, 11, 8.3, 0],
    ])
      for (const s of [-1, 1])
        for (let u = from; u < (v > 100 ? 118 : 49); u += step) {
          const [x, z] = to(s * u, v),
            what = KERB[n++ % KERB.length],
            wide = what === "guard" || what === "rack",
            r = what === "roadsign" ? 0.12 : 0.3;
          if (!fit.free(x, z, r)) continue;
          if (
            wide &&
            [-1.4, 1.4].some((d) => !fit.free(...to(s * u + d, v), 0.1))
          )
            continue;
          // Its back to the houses.
          const turn = yaw + PI / 2 + face;
          if (what === "roadsign")
            put(what, x, z, yaw + (s > 0 ? PI : 0), n % 5);
          else if (what === "trough")
            put(what, x, z, turn, 0x8a92a0, [HOT, 0xffc23a, 0xffffff]);
          else if (what === "rack") {
            put(what, x, z, turn);
            for (const d of [-0.75, 0.75])
              put(
                "bike",
                ...to(s * u + d, v),
                turn + PI / 2 + 0.05,
                [CYAN, HOT, 0xffc23a, 0x7dff9a][(n + (d > 0)) % 4],
              );
          } else put(what, x, z, turn);
        }
    // A blue board over the kerb before each crossing of ring and avenue.
    for (const s of [-1, 1]) {
      const [x, z] = to(s * 9.6, 49.2);
      if (fit.free(x, z, 0.1)) put("roadsign", x, z, yaw + PI / 2 + PI, 5);
      // Mirrors look round the corners of the quarters.
      const [a, b] = to(s * 51.2, 51.2 - 0.6);
      if (s > 0 && fit.free(a, b, 0.1)) put("mirror", a, b, yaw + PI * 0.75);
    }
    // Cars, nose to tail along the far side of the ring road, by the lamps.
    for (const s of [-1, 1])
      for (let u = 18; u < 112; u += 5.3) {
        const k = round(u * 7 + q * 31 + s);
        if (chance(k, 5) < 0.58) continue;
        const [x, z] = to(s * u, 130.35);
        if (!fit.free(x, z, 0.7)) continue;
        put(
          "car",
          x,
          z,
          yaw + (s > 0 ? -PI / 2 : PI / 2),
          k % 5,
          k % 5 === 4 ? 0xe8b02a : PAINTS[k % 8],
        );
      }
    // Menders in two of the four corners, out of everybody's way.
    if (q % 2) {
      const [x, z] = to(128.4, 128.4),
        t = yaw + PI * 1.25;
      put("beacon", x, z, t);
      for (const d of [-1, 1]) {
        put(
          "works",
          x + cos(t) * d * 2.5 + sin(t) * 0.6,
          z - sin(t) * d * 2.5 + cos(t) * 0.6,
          t + d * 0.3,
        );
        put(
          "cone",
          x + cos(t) * d * 4.4 + sin(t),
          z - sin(t) * d * 4.4 + cos(t),
        );
      }
      put("drum", x - sin(t) * 1.2, z - cos(t) * 1.2, 1, 0xd8a02a);
    }
  }
}
const clearAt = (x, z, r) =>
  !collide({ x, y: 0, z }, r).touch && groundAt(x, z, 0.4) < 0.05;

// `parts`: what town.js shares: over (walls by style), roofs, lamps, halos,
// leaves, wires, lantern(), eaves(), lid(), pole(), wire().
export function wards(kit, parts) {
  const { scene, solid, neon, pools } = kit,
    { over, lid, eaves, halos, lantern, pole, wire, street, fit } = parts,
    flat = (map, o = {}) =>
      new T.MeshBasicMaterial({ map, side: T.DoubleSide, ...o }),
    names = new Quads(),
    grass = new Quads(),
    balls = new Cubes(),
    cones = new Cubes(),
    sweet = [0xff5a94, 0x3ab8e0, 0xffc23a, 0x8a6af0, 0x5ac48a];
  const block = (b, c, grow = 0) =>
      solid.add(
        c,
        b.x,
        (b.top + b.base) / 2,
        b.z,
        b.hx * 2 + grow,
        b.top - b.base,
        b.hz * 2 + grow,
      ),
    ring = (cubes, b, c, y, h = 0.12, out = 0.04) => {
      for (const s of [-1, 1]) {
        cubes.add(c, b.x + s * (b.hx + out), y, b.z, 0.08, h, b.hz * 2 + 0.16);
        cubes.add(c, b.x, y, b.z + s * (b.hz + out), b.hx * 2 + 0.16, h, 0.08);
      }
    },
    // Is there nothing solid here, at the height of the street?
    clear = (x, z, r = 0.9) =>
      !collide({ x, y: 0, z }, r).touch && groundAt(x, z, 0.4) < 0.3;

  // Kagari Parking is open on all sides: three floors, a wall to lean on, and
  // the cars behind it. What one may not skate into ends at the wall all the same.
  const garage = (b) => {
    const floors = 3,
      tall = b.top / floors,
      deep = 6.4, // from the edge to the wall behind the cars
      SIGNAL = [0x2f8fd0, 0xe8c22a, 0xd8483a];
    solid.add(
      0x6c7076,
      b.x,
      b.top / 2,
      b.z,
      b.hx * 2 - deep * 2,
      b.top - 0.1,
      b.hz * 2 - deep * 2,
    );
    for (let q = 0; q < floors; q++) {
      const y = q * tall;
      if (q) solid.add(0xb4b6b4, b.x, y - 0.2, b.z, b.hx * 2, 0.4, b.hz * 2);
      for (const side of "nswe") {
        const f = FACE[side](b),
          len = f[6],
          door = side === "n" && !q ? len / 2 : null,
          wall = (from, to) => {
            stick(
              solid,
              f,
              0xa8aaa8,
              (from + to) / 2,
              y + 0.55,
              -0.12,
              to - from,
              1.1,
              0.24,
            );
            stick(
              solid,
              f,
              SIGNAL[q],
              (from + to) / 2,
              y + 0.72,
              0.02,
              to - from,
              0.3,
              0.05,
            );
            stick(
              solid,
              f,
              0xd0d2ce,
              (from + to) / 2,
              y + 1.14,
              -0.12,
              to - from,
              0.08,
              0.34,
            );
          };
        if (door) {
          wall(0, door - 4.2);
          wall(door + 4.2, len);
        } else wall(0, len);
        // The edge of the floor above, posts, and light on the wall behind.
        stick(
          solid,
          f,
          0xc0c2be,
          len / 2,
          y + tall - 0.3,
          -0.1,
          len,
          0.6,
          0.24,
        );
        stick(
          solid,
          f,
          SIGNAL[q],
          len / 2,
          tall * q + 2.2,
          -deep + 0.03,
          len - deep * 2,
          0.5,
          0.06,
        );
        for (let u = 0.3; u <= len; u += (len - 0.6) / 4) {
          stick(solid, f, 0xb8bab6, u, y + tall / 2, -0.3, 0.6, tall, 0.6);
          stick(solid, f, 0xffd23a, u, y + 1.6, -0.3, 0.63, 0.5, 0.63);
        }
        for (let u = 3; u < len - 2; u += 4.2)
          stick(neon, f, 0xf0f6ff, u, y + tall - 0.5, -3.2, 2.2, 0.08, 0.16);
        // Cars, nose to the wall, where no door and no corner is in the way.
        for (let u = deep + 1.4, n = 0; u < len - deep - 1; u += 2.7, n++) {
          if (rnd() < 0.24 || (door && abs(u - door) < 5.6)) continue;
          const [x, z] = spot(f, u, -2.95);
          street.put(
            "car",
            x,
            y + 0.02,
            z,
            atan2(-f[5], f[4]),
            1.08,
            (n + q * 2) % 5,
            (n + q * 2) % 5 === 4 ? 0xe8b02a : PAINTS[(n * 3 + q) % 8],
          );
        }
      }
    }
  };
  // The towers of Neon Core stand on their houses, from 9 m on: a cage of
  // columns and belts round the glass, a shaft up one side, steps at the top.
  const spire = (b, i) => {
    const low = 9,
      tall = b.top - low,
      light = [CYAN, HOT, VIOLET, GOLD][i % 4],
      other = [HOT, VIOLET, CYAN, CYAN][i % 4],
      skin = [0x222c50, 0x2e2350, 0x1c3446][i % 3],
      // The side that looks at the plaza, and the one beside it.
      a = b.x < -95 ? "w" : b.x > -87 ? "e" : b.z < -91 ? "n" : "s",
      c = b.z < -91 ? (a === "n" ? "w" : "n") : a === "s" ? "e" : "s",
      belts = round(tall / 6.4);
    for (const side of "nswe") {
      const f = FACE[side](b),
        w = f[6];
      sheet(
        over.cyber,
        f,
        0,
        w,
        low,
        b.top,
        0.02,
        [0, 0, 1, tall / 6.4],
        grey(SHADE[side]),
      );
      for (let k = 0; k <= belts; k++) {
        const y = low + (tall * k) / belts;
        stick(solid, f, skin, w / 2, y - 0.1, 0.22, w + 0.5, 0.9, 0.5);
        stick(solid, f, 0x3c4a78, w / 2, y + 0.38, 0.26, w + 0.6, 0.1, 0.62);
        if (k % 2 === i % 2)
          stick(neon, f, light, w / 2, y - 0.1, 0.49, w - 1, 0.14, 0.05);
      }
      // A thin blade between the columns, boxes that breathe.
      for (const u of [w * 0.34, w * 0.66])
        stick(solid, f, skin, u, low + tall / 2, 0.14, 0.16, tall, 0.28);
      for (let k = 0; k < belts; k++) {
        const u = [0.17, 0.5, 0.83][floor(chance(i * 9 + k, 1) * 3)] * w,
          y = low + (tall * (k + 0.3)) / belts;
        if (side === a || side === c) continue;
        stick(solid, f, 0x3a4670, u, y, 0.36, 1.7, 1.3, 0.7);
        stick(solid, f, 0x10152c, u, y, 0.73, 1.4, 1, 0.04);
        stick(neon, f, other, u, y - 0.78, 0.5, 1.5, 0.06, 0.3);
      }
    }
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const u = b.x + x * b.hx,
          v = b.z + z * b.hz;
        solid.add(skin, u, low + tall / 2 + 0.5, v, 0.9, tall + 1, 0.9);
        neon.add(
          x * z > 0 ? light : other,
          u + x * 0.46,
          low + tall / 2,
          v + z * 0.46,
          0.1,
          tall,
          0.1,
        );
      }
    // The shaft goes up over the edge; one sees the lift in it.
    const g = FACE[{ n: "s", s: "n", w: "e", e: "w" }[a]](b);
    stick(solid, g, skin, 4, low + tall / 2 + 1.6, 0.8, 2.6, tall + 3.2, 1.6);
    stick(solid, g, 0x0c1124, 4, low + tall / 2, 1.62, 1.5, tall - 1, 0.06);
    for (let y = low + 1.5; y < b.top; y += 3.2)
      stick(neon, g, other, 4, y, 1.66, 1.5, 0.08, 0.04);
    stick(
      neon,
      g,
      0xfff0c0,
      4,
      low + tall * (0.3 + 0.1 * (i % 5)),
      1.68,
      1.3,
      2,
      0.05,
    );
    // Steps, a ring of light and a mast.
    for (const [q, h, y] of [
      [6.4, 1.8, 0.9],
      [4.6, 1.8, 2.7],
      [2.6, 1.6, 4.4],
    ]) {
      solid.add(skin, b.x, b.top + y, b.z, q, h, q);
      neon.add(
        q > 5 ? light : other,
        b.x,
        b.top + y + h / 2,
        b.z,
        q + 0.16,
        0.14,
        q + 0.16,
      );
    }
    solid.add(0x4a5680, b.x, b.top + 8, b.z, 0.3, 6, 0.3);
    solid.add(0x4a5680, b.x, b.top + 7, b.z, 1.8, 0.12, 0.12);
    solid.add(0x4a5680, b.x, b.top + 8.4, b.z, 0.12, 0.12, 1.2);
    neon.add(0xff3a3a, b.x, b.top + 11.1, b.z, 0.4, 0.4, 0.4);
    halos.add(light, b.x, b.top, b.z, 16, 16, 1);
    // Pictures as high as four floors.
    const h = min(12, tall - 4.5);
    for (const [side, k] of [
      [a, 0],
      [c, 3],
    ])
      fit.poster(
        TALLS[(i * 2 + k) % TALLS.length],
        FACE[side](b),
        4,
        b.top - h - 1.6,
        h * 0.375,
        0x3c4a78,
      );
  };
  let spires = 0;
  // ---------------------------------------------------- the solid things
  for (const b of boxes) {
    const { kind } = b;
    if (!(kind in TOP) && kind !== "trunk") continue;
    if (kind !== "trunk" && kind !== "stall") lid(b, TOP[kind]);
    if (kind === "dome2") {
      const low = b.top > 14 ? 13 : 9;
      solid.add(
        0xcfdcec,
        b.x,
        (low + b.top) / 2,
        b.z,
        b.hx * 2 - 0.1,
        b.top - low,
        b.hz * 2 - 0.1,
      );
      shell(b, low, parts);
      ring(neon, b, 0xffffff, b.top - 0.06);
    } else if (kind in VENUES) {
      // The halls: their doors are where PLACES has them.
      const q = PLACES.find((p) => p.id === kind),
        f = FACE[q.face](b),
        u = abs(q.at[0] - f[0]) * abs(f[2]) + abs(q.at[1] - f[1]) * abs(f[3]);
      if (kind === "parking") garage(b);
      hall(kind, b, kit, parts, q.face, u);
      ring(neon, b, hueOf(kind), b.top - 0.06);
      if (kind === "parking")
        for (const s of [-1, 1])
          for (let x = b.x - b.hx + 2; x < b.x + b.hx; x += 3)
            solid.add(
              0xf2f0e2,
              x,
              b.top + 0.025,
              b.z + s * (b.hz - 3),
              0.14,
              0.02,
              5,
            );
    } else if (kind === "blocks") {
      const c = b.top > 14 ? 0xff5a6e : 0x4a9af0;
      block(b, c);
      for (const side of "nswe") {
        const f = FACE[side](b),
          y = b.top - (b.top > 14 ? 1.5 : 1.5);
        stick(solid, f, 0xffffff, f[6] / 2, y, 0.02, f[6] - 0.5, 2.5, 0.05);
        for (let u = 1.2; u < f[6] - 0.6; u += 1.9)
          stick(solid, f, pick(sweet), u, y, 0.06, 1.2, 1.6, 0.06);
      }
      ring(neon, b, 0xffffff, b.top - 0.05);
    } else if (kind === "rainbow") {
      // A ladder of colours over the lane, like toy bricks.
      block(b, 0xffffff, -0.1);
      for (let y = 0.4, i = 0; y < b.top; y += 0.8, i++)
        solid.add(sweet[i % 5], b.x, y, b.z, 2.06, 0.76, 2.06);
    } else if (kind === "spire") {
      spire(b, spires++);
    } else if (kind === "sky") {
      block(b, 0x18203e);
      ring(neon, b, CYAN, b.base + 0.06, 0.1);
      ring(neon, b, HOT, b.top - 0.06, 0.1);
    } else if (kind === "holo") {
      block(b, 0x161c38);
      ring(neon, b, CYAN, b.top - 0.1, 0.16);
      ring(neon, b, HOT, 0.3, 0.1);
    } else if (kind === "arch") {
      block(b, 0xb83a2e);
      ring(solid, b, 0xffc860, b.top - 0.1, 0.16);
    } else if (kind === "pavilion") {
      block(b, 0x8a2f26);
      eaves(b, 0x2f4a52, 0x4a6a70, 0.7);
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          solid.add(
            0xc8382c,
            b.x + x * (b.hx - 0.3),
            2.7,
            b.z + z * (b.hz - 0.3),
            0.3,
            3.5,
            0.3,
          );
          lantern(b.x + x * b.hx, 3.9, b.z + z * b.hz, 0xffb84a, 0.2);
        }
      pools.add(0xffb060, b.x, 1.05, b.z, 3, 1, 3);
    } else if (kind === "island") {
      block(b, 0x8a8c84);
      ring(solid, b, 0xb8bab0, b.top - 0.1, 0.2);
    } else if (kind === "hill") {
      block(b, 0x3f7a48);
    } else if (kind === "trunk") {
      // The oldest cherry of the ward: roots, boughs and a crown all round.
      block(b, 0x4a3028);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * PI * 2 + 0.3,
          tilt = new T.Quaternion().setFromEuler(
            new T.Euler(cos(a) * 1.05, 0, -sin(a) * 1.05),
          );
        solid.add(
          0x4a3028,
          b.x + sin(a) * 2,
          7.6,
          b.z + cos(a) * 2,
          0.5,
          4.6,
          0.5,
          tilt,
        );
        solid.add(
          0x4a3028,
          b.x + sin(a) * 1.2,
          3.2,
          b.z + cos(a) * 1.2,
          0.7,
          0.8,
          0.7,
        );
      }
      for (let i = 0; i < 46; i++) {
        const a = i * 2.4,
          r = 1.4 + 6.8 * Math.sqrt(i / 46),
          k = 1.9 + rnd() * 0.7;
        street.put(
          "bloom",
          b.x + cos(a) * r,
          9.8 - r * 0.3 + rnd(),
          b.z + sin(a) * r,
          i,
          k,
          0xffb7d2,
          0xffa0c4,
          0xffd0e2,
          0xff8fb8,
        );
      }
      halos.add(0xffa0c8, b.x, 9, b.z, 22, 14, 1);
    } else if (kind === "stall") {
      const c = pick([0xd8483a, 0x2f8f8a, 0xe8a02a, 0x3a6ac8, 0x5a9a4a]),
        goods = pick([
          [0xff8a2a, 0xffb03a],
          [0xd8302c, 0xf05a4a],
          [0x6ab84a, 0x8ad05a],
          [0x9adcf0, 0xd8f4ff],
          [0xc89a5a, 0xe8c48a],
        ]);
      street.put("stall", b.x, 0, b.z, 0, 1, c, ...goods);
      pools.add(0xffc070, b.x, 0.05, b.z, 3, 1, 2.6);
    } else if (kind === "bleacher") {
      block(b, 0xe0eaf4);
      ring(solid, b, 0x1f6fd8, b.top - 0.3, 0.3);
    } else if (kind === "climber") {
      block(b, 0xff9a4a);
      for (const s of [-1, 1])
        for (let i = 0; i < 26; i++)
          balls.add(
            pick(sweet),
            b.x + s * (b.hx + 0.03),
            0.4 + rnd() * 3.2,
            b.z - b.hz + 0.5 + rnd() * (b.hz * 2 - 1),
            0.32,
            0.32,
            0.32,
          );
    } else if (kind === "play") {
      block(b, 0x3ab8a0);
      ring(solid, b, 0xffc23a, b.top - 0.2, 0.36);
      ring(solid, b, 0xff5a6e, 0.4, 0.5);
    } else {
      block(b, kind === "coping" ? 0x8a929e : 0x96948c);
      ring(solid, b, kind === "yard" ? 0xe8a81a : 0xc4cad4, b.top - 0.1, 0.18);
    }
  }
  // Slopes of grass, planks, toys and seats.
  for (const w of wedges) {
    if (!["grass", "arch", "slide", "bench"].includes(w.kind)) continue;
    const alongX = w.axis === "x",
      half = alongX ? w.hx : w.hz,
      side = alongX ? w.hz : w.hx,
      at = (l, c, y) =>
        alongX ? [w.x + l, y, w.z + c] : [w.x + c, y, w.z + l],
      lo = -w.s * half,
      hi = w.s * half,
      [top, flank] = {
        grass: [0x55935a, 0x3f7a48],
        arch: [0xb87a50, 0xb83a2e],
        slide: [0x4a9af0, 0xffffff],
        bench: [0xf4f8fc, 0xc0d0e0],
      }[w.kind];
    grass.add(
      at(lo, -side, 0.02),
      at(lo, side, 0.02),
      at(hi, side, w.top + 0.02),
      at(hi, -side, w.top + 0.02),
      1,
      1,
      top,
      0.9,
    );
    for (const c of [-side, side])
      grass.add(
        at(lo, c, 0),
        at(hi, c, 0),
        at(hi, c, w.top),
        at(lo, c, 0.001),
        1,
        1,
        flank,
        0.85,
      );
    if (w.kind === "bench")
      for (let i = 0; i < 6; i++) {
        const [x, , z] = at(lo + ((hi - lo) * (i + 0.6)) / 6, 0, 0);
        for (let c = -side + 0.8; c < side; c += 1.1)
          solid.add(
            i % 2 ? 0x1f6fd8 : 0xff8a3a,
            alongX ? x : w.x + c,
            (w.top * (i + 0.6)) / 6 + 0.1,
            alongX ? w.z + c : z,
            0.4,
            0.2,
            0.7,
          );
      }
    if (w.kind === "arch")
      for (let i = 1; i < 6; i++) {
        const [x, y, z] = at(
          lo + ((hi - lo) * i) / 6,
          0,
          (w.top * i) / 6 + 0.03,
        );
        solid.add(
          0x8a5638,
          x,
          y,
          z,
          alongX ? 0.1 : side * 2,
          0.03,
          alongX ? side * 2 : 0.1,
        );
      }
  }

  // ---------------------------------------------------------- hall doors
  for (const q of PLACES) {
    if (!q.venue) continue;
    const [x0, x1, z0, z1] = VENUES[q.id],
      b = {
        x: (x0 + x1) / 2,
        z: (z0 + z1) / 2,
        hx: (x1 - x0) / 2,
        hz: (z1 - z0) / 2,
      },
      f = FACE[q.face](b),
      u = abs(q.at[0] - f[0]) * abs(f[2]) + abs(q.at[1] - f[1]) * abs(f[3]),
      hue = hueOf(q.id);
    if (q.id === "parking") {
      // The way in through the car park: a lit hall, a frame of light.
      stick(solid, f, 0x10141e, u, 2, 0.06, 8.6, 4.1, 0.1);
      stick(neon, f, 0xfff0c0, u, 1.7, 0.12, 7.6, 3.2, 0.04);
      for (let i = -4; i <= 4; i++)
        stick(
          solid,
          f,
          0x1c222e,
          u + i * 0.95,
          1.7,
          0.16,
          i % 2 ? 0.08 : 0.16,
          3.3,
          0.06,
        );
      stick(solid, f, 0x1c222e, u, 2.5, 0.16, 7.7, 0.1, 0.06);
      for (const s of [-1, 1])
        stick(neon, f, hue, u + s * 4.4, 2.1, 0.2, 0.18, 4.2, 0.2);
      stick(neon, f, hue, u, 4.2, 0.2, 9, 0.18, 0.2);
    }
    const [px, pz] = spot(f, u, 2.6);
    pools.add(hue, px, 0.06, pz, 6, 1, 3.4);
    halos.add(hue, px, 3, pz, 13, 8, 1);
  }
  // Arches where the avenues leave the old town, with the name of what is
  // beyond on one side and of the old town on the other.
  for (const [id, x, z] of [
    ["park", 0, 57],
    ["yards", 0, -57],
    ["canal", 57, 0],
    ["stadium", -57, 0],
  ]) {
    const along = x === 0,
      b = { x, z, hx: along ? 7.4 : 0.4, hz: along ? 0.4 : 7.4 },
      hue = hueOf(id),
      out = along ? (z > 0 ? "n" : "s") : x > 0 ? "w" : "e";
    for (const e of [-1, 1]) {
      const px = along ? e * 6.4 : x,
        pz = along ? z : e * 6.4;
      solid.add(0x7a2a22, px, 3.7, pz, 0.8, 7.4, 0.8);
      solid.add(INK, px, 0.4, pz, 0.9, 0.8, 0.9);
      lantern(px, 5.6, pz + (along ? 0.8 : 0), hue, 0.34);
    }
    solid.add(0x7a2a22, x, 7.9, z, b.hx * 2, 1, b.hz * 2);
    solid.add(0x2f3a4c, x, 8.6, z, b.hx * 2 + 1.4, 0.3, b.hz * 2 + 1.4);
    for (const side of along ? "ns" : "we")
      sheet(
        names,
        FACE[side](b),
        0.6,
        14.2,
        7.44,
        8.36,
        0.03,
        plateUv(side === out ? "old" : id),
      );
  }
  // The wards in the corners have a board on two posts instead.
  for (const [id, sx, sz] of [
    ["silk", 1, 1],
    ["candy", -1, 1],
    ["neon", -1, -1],
    ["docks", 1, -1],
  ]) {
    const x = sx * 60.2,
      z = sz * 60.2,
      dx = sz * 0.707 * 4,
      dz = -sx * 0.707 * 4,
      hue = hueOf(id);
    for (const e of [-1, 1])
      solid.add(0x3a4258, x + dx * e, 3.2, z + dz * e, 0.22, 6.4, 0.22);
    const n = [-sx * 0.05, -sz * 0.05],
      a = [x - dx, z - dz],
      c = [x + dx, z + dz],
      [l, m] =
        (c[0] - a[0]) * n[1] - (c[1] - a[1]) * n[0] < 0 ? [c, a] : [a, c],
      uv = plateUv(id);
    for (const [p, q, s] of [
      [l, m, 1],
      [m, l, -1],
    ])
      names.add(
        [p[0] + n[0] * s, 5.4, p[1] + n[1] * s],
        [q[0] + n[0] * s, 5.4, q[1] + n[1] * s],
        [q[0] + n[0] * s, 6.1, q[1] + n[1] * s],
        [p[0] + n[0] * s, 6.1, p[1] + n[1] * s],
        uv[0] + uv[2],
        uv[1] + uv[3],
        0xffffff,
        1,
        uv[0],
        uv[1],
      );
    halos.add(hue, x, 5.7, z, 9, 5, 1);
  }

  // ------------------------------------------------------- things that stand
  const tree = (x, z, tones, y = 0, k = 1) =>
    street.put("tree", x, y, z, x * 3 + z, k, round(x + z) & 1, ...tones);
  const PINK = [0xffb7d2, 0xffa0c4, 0xffd0e2],
    GREEN = [0x4f9a58, 0x5fae62, 0x3f8450],
    MAPLE = [0xe8642a, 0xf0903a, 0xc8402a];
  const lamp = (
    x,
    z,
    light = 0xffe2b0,
    post = 0x4a5268,
    h = 5.2,
    kind = "park",
  ) => {
    // An arm reaches in over the middle of its yard.
    const yaw =
      kind === "yard" ? (x < 30 || (x > 60 && x < 90) ? PI / 2 : -PI / 2) : 0;
    street.put("lamp", x, 0, z, yaw, 1, light, post, h, kind);
    pools.add(light, x + sin(yaw) * 1.8, 0.05, z, 5.4, 1, 5.4);
    halos.add(light, x + sin(yaw) * 1.8, h + 0.3, z, 4.4, 4.4, 1);
  };
  const bench = (x, z, along) =>
    street.put("bench", x, 0, z, along ? 0 : PI / 2);
  // Hanami Park.
  for (const [x, z, t] of [
    [-49.4, 64, PINK],
    [-49.6, 84, PINK],
    [-50, 95, PINK],
    [-12, 66, PINK],
    [-12, 72, PINK],
    [-12, 80, PINK],
    [-12, 88, PINK],
    [-12, 97, PINK],
    [-12, 108, PINK],
    [-12, 116, PINK],
    [12, 78, PINK],
    [12, 85, PINK],
    [12, 98, PINK],
    [12, 110, PINK],
    [12, 118, PINK],
    [26, 64, GREEN],
    [34, 66, MAPLE],
    [42, 63, GREEN],
    [48, 68, MAPLE],
    [46, 80, MAPLE],
    [20, 80, GREEN],
    [18, 114, MAPLE],
    [25, 111, GREEN],
    [30, 117, MAPLE],
    [-20, 82, GREEN],
    [-22, 99, GREEN],
    [-46, 100, GREEN],
    [-22, 65, GREEN],
    [46, 100, GREEN],
    [22, 104, PINK],
  ])
    tree(x, z, t, 0, 0.95 + rnd() * 0.35);
  for (const [x, z] of [
    [-15, 78],
    [-15, 100],
    [-33, 72.6],
    [15, 76],
    [15, 102],
    [36, 76],
    [36, 108.4],
    [-24, 102],
  ])
    lamp(x, z);
  for (const [x, z, a] of [
    [-20, 77.4, 1],
    [-28, 77, 1],
    [24, 75.8, 1],
    [34, 75.8, 1],
    [51.4, 90, 0],
    [-15.4, 90, 0],
  ])
    bench(x, z, a);
  // Swings, a sandbox and a horse on a spring.
  street.put("swings", -32, 0, 70.6);
  // Candy Hill.
  const lolly = (x, z, c) => {
    street.put("lolly", x, 0, z, atan2(-91 - x, 94 - z), 1, c);
    pools.add(c, x, 0.05, z, 3.4, 1, 3.4);
    halos.add(c, x, 5.4, z, 6, 6, 1);
  };
  [
    [-80, 77],
    [-98, 77],
    [-107, 78],
    [-74.6, 80],
    [-74.6, 100],
    [-106, 100],
    [-90, 110],
    [-106.4, 88],
    [-76, 109],
    [-104, 109.6],
  ].forEach(([x, z], i) => clear(x, z) && lolly(x, z, sweet[i % 5]));
  // Sugar canes, and a cone as high as a house on the corner.
  for (const [x, z] of [
    [-60.6, 76],
    [-60.6, 92],
    [-60.6, 108],
    [-90, 60.6],
    [-106, 60.6],
    [-75, 60.6],
  ])
    street.put("cane", x, 0, z, x + z, 1, 0xff3a6a);
  cones.add(0xe8a85a, -81.6, 13, 95, 1.7, 3.4, 1.7);
  for (const [y, r, c] of [
    [15.2, 3.4, 0xffb0cc],
    [16.6, 2.8, 0xfff4dc],
    [17.8, 2.1, 0xa8e0c8],
  ])
    balls.add(c, -81.6, y, 95, r, r * 0.9, r);
  balls.add(0xff2a4a, -81.6, 19, 95, 0.8, 0.8, 0.8);
  // Bunting from roof to roof.
  const bunting = (x0, z0, x1, z1, y, tones) => {
    const n = round(hypot(x1 - x0, z1 - z0) / 0.9),
      turn = new T.Quaternion().setFromAxisAngle(
        new T.Vector3(0, 1, 0),
        atan2(-(z1 - z0), x1 - x0),
      );
    for (let i = 1; i < n; i++) {
      const t = i / n;
      solid.add(
        tones[i % tones.length],
        x0 + (x1 - x0) * t,
        y - 3 * t * (1 - t),
        z0 + (z1 - z0) * t,
        0.5,
        0.6,
        0.03,
        turn,
      );
    }
  };
  for (const [a, b, c, e, y] of [
    [-73, 70, -77, 70, 6],
    [-88, 66, -92, 66, 5.2],
    [-104, 70, -108, 70, 5.4],
    [-72, 82, -76, 84, 7],
    [-102, 86, -108, 86, 6],
    [-88, 116, -92, 116, 5.8],
    [-73, 114, -77, 114, 5.8],
    [-51, 70, -61, 70, 7],
    [-51, 90, -61, 90, 7],
  ])
    bunting(a, b, c, e, y, sweet);
  // The Stadium Quarter: masts of light, flags, hoops.
  for (const [x, z] of [
    [-104.6, -50],
    [-77.4, -50],
    [-104.6, -13],
    [-77.4, -13],
  ]) {
    solid.add(0xc4d0dc, x, 8, z, 0.4, 16, 0.4);
    solid.add(0x8a98a8, x, 16.4, z, 3.6, 1.8, 0.3);
    for (let i = 0; i < 8; i++)
      neon.add(
        0xf4fbff,
        x - 1.3 + (i % 4) * 0.87,
        16 + (i > 3) * 0.8,
        z + (z < -30 ? 0.2 : -0.2),
        0.6,
        0.6,
        0.1,
      );
    halos.add(0xdff0ff, x, 16.4, z, 13, 13, 1);
  }
  for (const z of [-39, -22]) {
    pools.add(0xdff0ff, -91, 0.05, z, 9, 1, 7);
    for (const s of [-1, 1]) {
      street.put("hoop", -91, 0, z + s * 6.6, s > 0 ? PI : 0);
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = -113 + i * 5;
    if (abs(x + 93) < 7) continue;
    solid.add(0xc4d0dc, x, 3.6, 11, 0.1, 7.2, 0.1);
    solid.add([0x19b7ff, 0xff7a2a, 0xffffff][i % 3], x, 5.6, 11.5, 0.05, 3, 1);
  }
  // Neon Core: lines of light in the air, and boards that lean out.
  for (const [x, z] of [
    [-102, -80],
    [-80, -80],
    [-102, -102],
    [-80, -102],
  ]) {
    neon.add(CYAN, x, 2.2, z, 0.1, 4.4, 0.1);
    neon.add(HOT, x, 4.5, z, 0.6, 0.1, 0.6);
    pools.add(0x19e3f2, x, 0.06, z, 5, 1, 5);
    halos.add(CYAN, x, 3, z, 5, 6, 1);
  }
  // The yards: planters, a tree in each, floodlights.
  for (const [x, z] of [
    [-12, -78],
    [-12, -92],
    [-12, -106],
    [12, -78],
    [12, -102],
    [36, -106],
    [27, -75],
  ]) {
    solid.add(0x86857e, x, 0.42, z, 2.6, 0.84, 2.6);
    solid.add(0x4a3a2c, x, 0.83, z, 2.2, 0.06, 2.2);
    solid.add(0xa8a79e, x, 0.8, z, 2.8, 0.12, 2.8);
    tree(x, z, GREEN, 0.8, 0.8);
  }
  for (const [x, z] of [
    [21, -79],
    [42, -79],
    [21, -102],
    [42, -102],
  ])
    lamp(x, z, 0xffd890, 0x5a5a56, 7, "yard");
  // The docks: barrels, bollards, lamps.
  for (const [x, z] of [
    [80, -70],
    [101, -78],
    [79, -92],
    [105, -92],
    [80, -104],
    [103, -103],
    [91, -115],
  ])
    clear(x, z) && lamp(x, z, 0xffa85a, 0x5a4a40, 7, "yard");
  for (const [x, z] of [
    [79.4, -64],
    [80.6, -64.6],
    [102.8, -70],
    [78, -103],
    [105, -106],
    [106, -80],
    [90, -95],
  ])
    if (clear(x, z, 0.4))
      street.put("drum", x, 0, z, x, 1, pick([0x2f6f9a, 0xc8502a, 0xd8a02a]));
  // The canal: boats, lamps, parasols.
  for (const [x, c] of [
    [68, 0xb8402f],
    [92, 0x2f7f86],
    [114, 0xc8932e],
  ]) {
    street.put("boat", x, 0.05, 31, 0, 1, c);
    for (const s of [-1, 1])
      lantern(x - 0.3 + s * 2.1, 2.2, 31, 0xffb84a, 0.24);
  }
  for (let x = 64; x < 120; x += 9) {
    if (abs(x - 78) < 3 || abs(x - 104) < 3) continue;
    for (const z of [27, 35.2])
      lamp(x + (z > 30 ? 4 : 0), z, 0xffd8a0, 0x2f4a50, 4.4, "canal");
  }
  for (const [x, z] of [
    [70, 25],
    [88, 24],
    [98, 25],
    [114, 24],
    [66, -32],
    [70, -30],
    [112, -31],
  ]) {
    street.put("parasol", x, 0, z, x, 1, pick([0xd8483a, 0x2f8f8a, 0xe8a02a]));
  }
  // Silk Lanes: lanterns over the lanes, stone lanterns, bamboo.
  for (const [x0, z0, x1, z1] of [
    [73, 64, 77, 64],
    [73, 69, 77, 69],
    [90, 66, 94, 66],
    [105, 66, 109, 66],
    [71, 80, 75, 80],
    [71, 86, 75, 86],
    [84, 86, 88, 86],
    [107, 82, 111, 82],
    [74, 96, 78, 96],
    [88, 100, 98, 98],
    [108, 92, 111, 92],
    [72, 114, 76, 114],
    [90, 114, 94, 114],
    [106, 114, 110, 114],
    [82, 107, 82, 111],
    [102, 100, 102, 104],
    [116, 92, 116, 96],
    [116, 75, 116, 79],
    [82, 73, 82, 77],
    [66, 88, 66, 92],
    [66, 71, 66, 75],
    [66, 103, 66, 107],
  ]) {
    const n = max(3, round(hypot(x1 - x0, z1 - z0) / 1.1));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      lantern(
        x0 + (x1 - x0) * t,
        4.3 - 2 * t * (1 - t),
        z0 + (z1 - z0) * t,
        i % 2 ? 0xff5a34 : 0xffc85a,
        0.29,
      );
    }
    pools.add(0xff8a4a, (x0 + x1) / 2, 0.05, (z0 + z1) / 2, 4, 1, 4);
  }
  for (const [x, z] of [
    [91, 93],
    [95, 78],
    [88, 77],
    [94, 101],
    [108, 105],
  ])
    if (clear(x, z)) {
      street.put("stone", x, 0, z);
      pools.add(0xffa050, x, 0.05, z, 2.6, 1, 2.6);
    }
  for (let i = 0; i < 60; i++) {
    const [x, z] = pick([
      [95.6, 86],
      [86, 93],
      [109, 86],
    ]);
    const a = x + rnd() * 1.6 - 0.8,
      b = z + rnd() * 3 - 1.5;
    if (!clear(a, b, 0.2)) continue;
    street.put("bamboo", a, 0, b, i, 0.8 + rnd() * 0.4);
  }
  // The bell of the fire watch.
  solid.add(0x5a3a28, 91, 12.3, 87.4, 0.14, 2.6, 0.14);
  balls.add(0xc8932e, 91, 12.6, 87, 0.8, 1, 0.8);
  // Wires along the ring street and through three of the wards.
  for (const line of [
    [
      [60.7, 74],
      [60.7, 90],
      [60.7, 105],
      [60.7, 121],
    ],
    [
      [75, 60.7],
      [92, 60.7],
      [107, 60.7],
      [121, 60.7],
    ],
    [
      [60.7, 12],
      [60.7, 25],
      [60.7, 38],
      [60.7, 51],
    ],
    [
      [60.7, -13],
      [60.7, -31],
      [60.7, -51],
    ],
    [
      [61, -60.7],
      [79, -60.7],
      [102, -60.7],
      [121, -60.7],
    ],
    [
      [-11, -60.7],
      [-31, -60.7],
      [-50, -60.7],
    ],
    [
      [11, -60.7],
      [27, -60.7],
      [50, -60.7],
    ],
  ])
    line.forEach((q, i) => (pole(...q), i && wire(line[i - 1], q)));

  // Water lilies.
  const pads = new Cubes();
  for (let i = 0; i < 40; i++) {
    const a = rnd() * PI * 2,
      r = 0.5 + rnd() * 0.42,
      x = 31 + cos(a) * r * 13,
      z = 91 + sin(a) * r * 11.4;
    if (!clear(x, z, 0.4)) continue;
    pads.add(
      pick([0x4f9a58, 0x3f8450, 0x6aae62]),
      x,
      0.08,
      z,
      0.5 + rnd() * 0.5,
      1,
      0.5 + rnd() * 0.5,
    );
    if (i % 3 === 0) balls.add(0xffb0d0, x, 0.2, z, 0.34, 0.26, 0.34);
  }
  pads.mesh(
    scene,
    new T.MeshStandardMaterial(),
    new T.CylinderGeometry(1, 1, 0.03, 14),
  );

  // ----------------------------------------------------------------- meshes
  names.mesh(scene, flat(plates(), { fog: false }));
  grass.mesh(scene, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  // Small ones get by with fewer corners.
  const shine = sheer(new T.MeshStandardMaterial({ roughness: 0.5 })),
    beads = balls.split((x, y, z, w) => w < 0.6);
  balls.mesh(scene, shine, new T.SphereGeometry(0.5, 14, 10));
  const bead = new T.SphereGeometry(0.5, 7, 5);
  for (const c of beads.cells(CELL)) c.mesh(scene, shine, bead);
  cones.mesh(
    scene,
    new T.MeshStandardMaterial(),
    new T.ConeGeometry(0.62, 1, 12),
  );
  // Water: the pond and the canal, with light that wanders over it.
  const ripple = paint(256, 256, (g) => {
    g.fillStyle = "#1f5a74";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = pick([
        "rgba(160,230,255,.35)",
        "rgba(255,190,220,.2)",
        "rgba(10,40,70,.4)",
      ]);
      g.lineWidth = 2 + rnd() * 3;
      const x = rnd() * 256,
        y = rnd() * 256,
        w = 20 + rnd() * 50;
      for (const o of [-256, 0]) {
        g.beginPath();
        g.moveTo(x + o, y);
        g.quadraticCurveTo(x + o + w / 2, y - 6, x + o + w, y);
        g.stroke();
      }
    }
  });
  const wet = new T.MeshBasicMaterial({
      map: ripple,
      transparent: true,
      opacity: 0.82,
    }),
    pond = new T.CircleGeometry(1, 48).rotateX(-PI / 2).scale(14.4, 1, 12.6),
    canal = new T.PlaneGeometry(60, 6).rotateX(-PI / 2);
  for (const [g, x, z] of [
    [pond, 31, 91],
    [canal, 91, 31],
  ]) {
    const uv = g.attributes.uv,
      p = g.attributes.position;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, p.getX(i) / 6, p.getZ(i) / 6);
    const m = new T.Mesh(g, wet);
    m.position.set(x, 0.05, z);
    scene.add(m);
  }
  // Two carp of light swim over the plaza of Neon Core.
  const body = new T.SphereGeometry(1, 14, 10).scale(0.75, 0.8, 2.6),
    tail = new T.ConeGeometry(1.1, 2, 4, 2)
      .rotateX(PI / 2)
      .scale(0.25, 1.2, 1)
      .translate(0, 0, -3.2),
    carp = [HOT, CYAN].map((c, i) => {
      const f = new T.Group(),
        skin = glow({ color: c, wireframe: true, opacity: 0.75 }),
        inner = glow({ color: c, opacity: 0.16 });
      for (const g of [body, tail])
        f.add(new T.Mesh(g, skin), new T.Mesh(g, inner));
      f.tail = f.children.slice(2);
      f.phase = i * PI;
      scene.add(f);
      return f;
    });
  const beam = new T.Mesh(
    new T.CylinderGeometry(7.5, 3.4, 9, 24, 1, true),
    glow({ color: CYAN, opacity: 0.07 }),
  );
  beam.position.set(-91, 6.1, -91);
  scene.add(beam);
  // Parcels fly between the towers.
  const drones = new Cubes();
  for (let i = 0; i < 8; i++) {
    drones.add(0x9fb4e0, 0, 0, 0, 1, 1, 1);
    drones.add(HOT, 0, 0, 0, 1, 1, 1);
  }
  const swarm = drones.mesh(scene, new T.MeshBasicMaterial({ fog: false }));
  swarm.frustumCulled = false;
  const m = new T.Matrix4();
  return (clock) => {
    ripple.offset.set(clock * 0.02, sin(clock * 0.3) * 0.05);
    carp.forEach((f) => {
      const a = clock * 0.45 + f.phase;
      f.position.set(
        -91 + sin(a) * 5,
        7.4 + sin(clock * 0.9 + f.phase) * 0.8,
        -91 + cos(a) * 5,
      );
      f.rotation.set(0, a + PI / 2, sin(clock * 1.6) * 0.1);
      for (const t of f.tail) t.rotation.y = sin(clock * 3.4 + f.phase) * 0.3;
    });
    for (let i = 0; i < 8; i++) {
      const a = clock * (0.14 + i * 0.012) + i * 0.8,
        x = -91 + sin(a) * (17 + (i % 3) * 5),
        z = -91 + cos(a * 1.1) * (17 + (i % 2) * 7),
        y = 21 + (i % 4) * 3 + sin(clock + i) * 0.6;
      swarm.setMatrixAt(
        i * 2,
        m.makeScale(0.8, 0.25, 0.8).setPosition(x, y, z),
      );
      swarm.setMatrixAt(
        i * 2 + 1,
        m.makeScale(0.3, 0.2, 0.3).setPosition(x, y - 0.25, z),
      );
    }
    swarm.instanceMatrix.needsUpdate = true;
  };
}
