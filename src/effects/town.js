// The look of Kagari Ward: painted shop fronts, vertical signs, wires, lanterns,
// the shrine, the railway, people on the pavements and the hidden capsules.
// Nothing here affects play; the layout is in src/maps/town.js.
import * as T from "three";
import {
  boxes,
  wedges,
  rails,
  map,
  LIMIT,
  collide,
  groundAt,
} from "../core/world.js";
import {
  BUILDINGS,
  TOWERS,
  DISTRICTS,
  PLACES,
  MACHINES,
  CAPSULES,
  WALKS,
} from "../maps/town.js";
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
  roofPlan,
  roadUp,
  floorPlan,
  Quads,
  Cubes,
  glow,
} from "./paint.js";
import {
  FACE,
  SHADE,
  spot,
  stick,
  sheet,
  grey,
  radial,
  shade,
  kana,
  say,
  fontOf,
  JA,
} from "./town-parts.js";
import {
  MORE_SHOPS,
  MORE_WORDS,
  MORE_SIGN,
  MORE_GOODS,
  MORE_STYLES,
  KINDS,
  moreUpper,
  tintOf,
  roofOf,
  outskirts,
  wards,
  streetside,
} from "./wards.js";
import { skyline, ribs } from "./themes.js";
import { Street } from "./street.js";
import { Fittings, chance } from "./fittings.js";
import { Ground } from "./ground.js";
import { ROAD, streets as roads, skyloop } from "./skyloop.js";
import { spires } from "./spires.js";
import { LOOKS as LOOKS_OF } from "./districts/index.js";
import { Facades, afar } from "./facade.js";
import { Turf } from "./turf.js";
import { house } from "./houses.js";
import { sheer } from "./veil.js";
import { steps } from "../characters/steps.js";
import { loadTownsfolk } from "./townsfolk.js";
import { LOOKS } from "./townsfolk-looks.js";
import { drawSpot, colorOf } from "../ui/spots.js";
import { SIGNS } from "../core/config.js";
const { sin, cos, max, min, PI, round, abs, hypot, floor, atan2 } = Math;
// ------------------------------------------------------------ shop fronts
// Japanese name, English name, wall, light inside, sign, what is on show.
const SHOPS = {
  arcade: [
    "遊技場",
    "Friends' arcade",
    "#2b1d52",
    "#c58bff",
    "#ff3f97",
    "screens",
  ],
  noodle: [
    "かがりラーメン",
    "Lantern noodles",
    "#5a2a20",
    "#ffc27a",
    "#e23a2a",
    "bar",
  ],
  books: [
    "夜明書店",
    "Daybreak books",
    "#28463f",
    "#ffe0a0",
    "#2f8f72",
    "books",
  ],
  izakaya: [
    "居酒屋 月",
    "Izakaya Moon",
    "#4a2c1c",
    "#ffb35c",
    "#d6452b",
    "bar",
  ],
  sake: [
    "酒舗 三日月",
    "Crescent sake",
    "#3c2a22",
    "#ffd08a",
    "#23406e",
    "bottles",
  ],
  cafe: [
    "喫茶 雨やどり",
    "Cafe Shelter",
    "#274a4c",
    "#ffdca0",
    "#dba54a",
    "cups",
  ],
  wars: ["部品横丁", "Parts Wars", "#241c22", "#ff7a4a", "#ff5630", "wheels"],
  flower: [
    "花 ことり",
    "Little Bird flowers",
    "#3f5a3c",
    "#fff0c8",
    "#ff8fb0",
    "flowers",
  ],
  tea: [
    "茶 みどり",
    "Green tea house",
    "#31452c",
    "#ffe7a8",
    "#5f9a3c",
    "cups",
  ],
  dojo: ["稽古場", "Training hall", "#40302a", "#ffd79a", "#8c1f2a", "hall"],
  electric: [
    "電気 イナズマ",
    "Lightning electric",
    "#1c2f58",
    "#9fe4ff",
    "#19b7f2",
    "screens",
  ],
  boutique: [
    "古着 ネオン",
    "Neon threads",
    "#4a2450",
    "#ffc4f0",
    "#ff4fae",
    "clothes",
  ],
  records: [
    "音盤 深夜",
    "Midnight records",
    "#2c2444",
    "#ffc88a",
    "#f29a2e",
    "books",
  ],
  garage: ["デズ車庫", "Dez's garage", "#3a3f4a", "#ffe2a0", "#ffbb19", "hall"],
  konbini: [
    "夜間商店",
    "All-night store",
    "#d9e4e8",
    "#f4ffff",
    "#19a87a",
    "bottles",
  ],
  wheels: [
    "車輪工房",
    "Coil workshop",
    "#34404e",
    "#ffe0a8",
    "#19e3f2",
    "wheels",
  ],
  bath: ["ほたる湯", "Firefly baths", "#4d3a30", "#ffd9a0", "#2f6fb8", "bath"],
  laundry: [
    "洗濯 あわ",
    "Bubble laundry",
    "#39607a",
    "#e6fbff",
    "#7fd6ff",
    "washers",
  ],
  ...MORE_SHOPS,
};
const KEYS = Object.keys(SHOPS),
  COLS = 4,
  ROWS = 10,
  CW = 640,
  CH = 320;
const GOODS = {
  ...MORE_GOODS,
  // Each draws into a lit window of w x h at 0, 0.
  bottles(g, w, h) {
    for (let r = 0; r < 4; r++) {
      const y = ((r + 1) * h) / 4 - 4;
      for (let x = 4; x < w - 8; x += 11) {
        g.fillStyle = ["#2f8f5a", "#c8492c", "#e8c34a", "#3d78c8", "#f4efe0"][
          (rnd() * 5) | 0
        ];
        const k = 16 + rnd() * 14;
        g.fillRect(x, y - k, 8, k);
        g.fillRect(x + 2, y - k - 5, 4, 6);
      }
      g.fillStyle = "rgba(40,25,20,.8)";
      g.fillRect(0, y, w, 4);
    }
  },
  books(g, w, h) {
    for (let r = 0; r < 4; r++) {
      const y = ((r + 1) * h) / 4 - 3;
      for (let x = 2; x < w - 5;) {
        const t = 4 + rnd() * 6,
          k = 22 + rnd() * 14;
        g.fillStyle = `hsl(${(rnd() * 360) | 0} 45% ${30 + rnd() * 30}%)`;
        g.fillRect(x, y - k, t, k);
        x += t + 1;
      }
      g.fillStyle = "#3a2418";
      g.fillRect(0, y, w, 4);
    }
  },
  screens(g, w, h) {
    const n = max(2, floor(w / 70));
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < n; i++) {
        const x = (i * w) / n + 6,
          y = (r * h) / 2 + 10,
          a = w / n - 12,
          b = h / 2 - 24;
        g.fillStyle = "#0b0d1a";
        g.fillRect(x - 3, y - 3, a + 6, b + 14);
        const k = g.createLinearGradient(x, y, x + a, y + b),
          u = rnd() * 360;
        k.addColorStop(0, `hsl(${u} 95% 62%)`);
        k.addColorStop(1, `hsl(${u + 70} 95% 45%)`);
        g.fillStyle = k;
        g.fillRect(x, y, a, b);
        g.fillStyle = "rgba(255,255,255,.75)";
        g.fillRect(x + 5, y + b * 0.6, a * (0.3 + rnd() * 0.5), 4);
        g.fillRect(x + 5, y + b * 0.75, a * 0.3, 4);
      }
  },
  bar(g, w, h) {
    // Guests at the counter, seen against the light, and menu strips.
    for (let x = 6; x < w - 14; x += 22) {
      g.fillStyle = "#fff3d2";
      g.fillRect(x, 6, 13, 44);
      g.fillStyle = "#a3281c";
      for (let y = 11; y < 44; y += 8) g.fillRect(x + 4, y, 5, 5);
    }
    g.fillStyle = "#5b3018";
    g.fillRect(0, h * 0.66, w, 12);
    for (let x = 22; x < w - 10; x += 46) {
      g.fillStyle = "#2a1712";
      g.beginPath();
      g.arc(x, h * 0.48, 11, 0, 7);
      g.fill();
      g.beginPath();
      g.ellipse(x, h * 0.72, 17, 26, 0, 0, 7);
      g.fill();
    }
  },
  cups(g, w, h) {
    g.fillStyle = "rgba(70,40,20,.75)";
    g.fillRect(0, h * 0.7, w, 8);
    for (let x = 20; x < w; x += 60) {
      g.fillStyle = "#3b2418";
      g.fillRect(x - 2, h * 0.7, 5, h * 0.3);
      g.fillStyle = "#fff6e4";
      g.fillRect(x - 8, h * 0.7 - 11, 16, 11);
      g.fillStyle = "#d9762c";
      g.beginPath();
      g.arc(x, 22, 12, 0, PI);
      g.fill();
      g.fillRect(x - 1, 0, 2, 22);
    }
  },
  wheels(g, w, h) {
    for (let r = 0; r < 3; r++)
      for (let x = 24; x < w - 10; x += 46) {
        const y = 28 + (r * h) / 3;
        g.strokeStyle = ["#19e3f2", "#ffbb19", "#ff2f7d", "#b6ff3c"][
          (rnd() * 4) | 0
        ];
        g.lineWidth = 8;
        g.beginPath();
        g.arc(x, y, 15, 0, 7);
        g.stroke();
        g.fillStyle = "#e8eef4";
        g.beginPath();
        g.arc(x, y, 5, 0, 7);
        g.fill();
      }
  },
  flowers(g, w, h) {
    for (let r = 0; r < 3; r++) {
      const y = ((r + 1) * h) / 3 - 6;
      for (let i = 0; i < w / 5; i++) {
        g.fillStyle =
          rnd() < 0.4 ? "#3e8a46" : `hsl(${300 + rnd() * 110} 85% 68%)`;
        g.beginPath();
        g.arc(rnd() * w, y - 12 - rnd() * 22, 4 + rnd() * 4, 0, 7);
        g.fill();
      }
      g.fillStyle = "#6a4630";
      for (let x = 4; x < w - 20; x += 30) g.fillRect(x, y - 14, 22, 16);
    }
  },
  clothes(g, w, h) {
    g.fillStyle = "#30202c";
    g.fillRect(0, 20, w, 4);
    for (let x = 8; x < w - 22; x += 27) {
      g.fillStyle = `hsl(${rnd() * 360} 65% 55%)`;
      g.beginPath();
      g.moveTo(x + 6, 26);
      g.lineTo(x + 18, 26);
      g.lineTo(x + 25, 42);
      g.lineTo(x + 20, 46);
      g.lineTo(x + 21, 92);
      g.lineTo(x + 3, 92);
      g.lineTo(x + 4, 46);
      g.lineTo(x - 1, 42);
      g.fill();
    }
    g.fillStyle = "#3a2430";
    for (const x of [w * 0.3, w * 0.7]) {
      g.beginPath();
      g.arc(x, h * 0.58, 9, 0, 7);
      g.fill();
      g.fillRect(x - 12, h * 0.64, 24, 46);
    }
  },
  hall(g, w, h) {
    // A deep room: boards running away, a rack on the back wall.
    g.fillStyle = "rgba(80,45,20,.55)";
    g.fillRect(0, h * 0.62, w, h);
    g.strokeStyle = "rgba(40,20,10,.6)";
    g.lineWidth = 2;
    for (let i = -6; i <= 6; i++) {
      g.beginPath();
      g.moveTo(w / 2 + i * 14, h * 0.62);
      g.lineTo(w / 2 + i * 60, h);
      g.stroke();
    }
    for (let i = 0; i < 5; i++) {
      g.fillStyle = ["#8c1f2a", "#34506e", "#c8932e"][i % 3];
      g.fillRect(w * 0.12 + i * w * 0.17, h * 0.2, w * 0.08, h * 0.3);
    }
  },
  bath(g, w, h) {
    g.fillStyle = "#6db2d8";
    g.fillRect(0, 0, w, h * 0.55);
    g.fillStyle = "#e9f4fa";
    g.beginPath();
    g.moveTo(w * 0.2, h * 0.55);
    g.lineTo(w * 0.5, h * 0.1);
    g.lineTo(w * 0.8, h * 0.55);
    g.fill();
    for (let r = 0; r < 3; r++)
      for (let x = 2; x < w; x += 24) {
        g.fillStyle = "#8a5a34";
        g.fillRect(x, h * 0.6 + r * 18, 21, 15);
      }
  },
  washers(g, w, h) {
    for (let r = 0; r < 2; r++)
      for (let x = 4; x < w - 30; x += 46) {
        const y = 8 + (r * h) / 2;
        g.fillStyle = "#f2f6f8";
        g.fillRect(x, y, 40, h / 2 - 14);
        g.fillStyle = "#2a4c66";
        g.beginPath();
        g.arc(x + 20, y + h * 0.24, 13, 0, 7);
        g.fill();
        g.fillStyle = "#9fdcf4";
        g.beginPath();
        g.arc(x + 17, y + h * 0.27, 7, 0, 7);
        g.fill();
      }
  },
};
function pane(g, x, y, w, h, light, goods) {
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  const k = g.createLinearGradient(0, 0, 0, h);
  k.addColorStop(0, "#fffbe8");
  k.addColorStop(0.3, light);
  k.addColorStop(1, light);
  g.fillStyle = k;
  g.fillRect(0, 0, w, h);
  goods && GOODS[goods](g, w, h);
  // The street in the glass.
  g.fillStyle = "rgba(255,255,255,.13)";
  g.beginPath();
  g.moveTo(w * 0.1, 0);
  g.lineTo(w * 0.3, 0);
  g.lineTo(w * 0.05, h);
  g.lineTo(-w * 0.15, h);
  g.fill();
  g.restore();
}
const fronts = () =>
  paint(
    COLS * CW,
    ROWS * CH,
    (g) => {
      for (let i = 0; i < COLS * ROWS; i++) {
        g.save();
        g.translate((i % COLS) * CW, floor(i / COLS) * CH);
        g.beginPath();
        g.rect(0, 0, CW, CH);
        g.clip();
        const key = KEYS[i];
        if (key) front(g, key);
        else if (i === KEYS.length) plainFront(g);
        else if (i === KEYS.length + 1) shutter(g);
        else backDoor(g, i - KEYS.length - 2);
        g.restore();
      }
    },
    false,
  );
// What one sees at the back of each shop: its goods, twice along the wall.
const goods = () =>
  paint(
    1536,
    768,
    (g) => {
      KEYS.forEach((key, i) => {
        const [, , , light, , what] = SHOPS[key];
        g.save();
        g.translate((i % 8) * 192, floor(i / 8) * 128);
        pane(g, 0, 0, 192, 128, light, what);
        g.restore();
      });
    },
    false,
  );
const grime = (g, n = 90) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(0,0,0,${0.03 + rnd() * 0.07})`;
    g.fillRect(rnd() * CW, rnd() * CH, 6 + rnd() * 50, 2 + rnd() * 14);
  }
};
function front(g, key) {
  const [ja, en, wall, light, sign, goods] = SHOPS[key];
  g.fillStyle = wall;
  g.fillRect(0, 0, CW, CH);
  grime(g);
  // Tiles or boards below the windows.
  g.fillStyle = "rgba(0,0,0,.35)";
  g.fillRect(0, CH - 46, CW, 46);
  g.strokeStyle = "rgba(255,255,255,.1)";
  g.lineWidth = 2;
  for (let x = 0; x < CW; x += 20) g.strokeRect(x, CH - 46, 20, 23);
  for (let x = 0; x < CW; x += 20) g.strokeRect(x, CH - 23, 20, 23);
  // Windows left and right, a sliding door in the middle.
  for (const x of [26, 432]) {
    g.fillStyle = "#17110f";
    g.fillRect(x - 7, 89, 196, 192);
    pane(g, x, 96, 182, 178, light, goods);
    g.fillStyle = "#17110f";
    g.fillRect(x + 88, 96, 6, 178);
    g.fillRect(x, 126, 182, 4);
  }
  g.fillStyle = "#17110f";
  g.fillRect(224, 84, 192, CH);
  pane(g, 232, 92, 176, 222, light, goods === "hall" ? "hall" : null);
  g.fillStyle = "#17110f";
  g.fillRect(317, 92, 7, 222);
  for (const y of [160, 236]) g.fillRect(232, y, 176, 4);
  // A split curtain over the door.
  for (let i = 0; i < 4; i++) {
    g.fillStyle = sign;
    g.fillRect(232 + i * 44, 92, 42, 62 + (i % 2) * 3);
    g.fillStyle = "rgba(0,0,0,.18)";
    g.fillRect(232 + i * 44 + 34, 92, 8, 62);
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff8e6";
  const mark = kana() ? [...ja.replace(/\s/g, "")].slice(0, 2) : [];
  mark.forEach((c, i) => {
    g.font = fontOf(36);
    g.fillText(c, 276 + i * 88, 124);
  });
  // The board over it all.
  g.fillStyle = "#120d18";
  g.fillRect(10, 6, CW - 20, 74);
  g.fillStyle = sign;
  g.fillRect(15, 11, CW - 30, 64);
  g.shadowColor = "rgba(0,0,0,.45)";
  g.shadowBlur = 7;
  g.fillStyle = "#fffaf0";
  g.font = fontOf(kana() ? 38 : 52);
  g.fillText(kana() ? ja : en, CW / 2, kana() ? 32 : 45, CW - 60);
  g.shadowBlur = 0;
  if (kana()) {
    g.font = "italic 800 18px " + FONT;
    g.fillText(en.toUpperCase(), CW / 2, 64, CW - 60);
  }
  // A menu, a poster and a meter, so that the wall is lived in.
  g.fillStyle = "#f6ecd2";
  g.fillRect(212, 168, 9, 60);
  g.fillStyle = "#e8d6b0";
  g.fillRect(419, 176, 9, 46);
}
function plainFront(g) {
  g.fillStyle = "#4a4658";
  g.fillRect(0, 0, CW, CH);
  grime(g, 200);
  g.strokeStyle = "rgba(0,0,0,.28)";
  g.lineWidth = 3;
  for (let y = 0; y < CH; y += 40)
    for (let x = (y / 40) % 2 ? -40 : 0; x < CW; x += 80)
      g.strokeRect(x, y, 80, 40);
  // Bills pasted over each other, a few in one place.
  for (const [a, n] of [
    [40, 3],
    [430, 2],
  ])
    for (let i = 0; i < n; i++) bill(g, a + i * 40, 120 + rnd() * 34);
}
function bill(g, x, y) {
  g.fillStyle = ["#d8b04a", "#b8483a", "#3a7a8a", "#d8d0c0", "#7a5a9a"][
    (rnd() * 5) | 0
  ];
  g.fillRect(x, y, 46, 64);
  g.fillStyle = "rgba(255,255,255,.8)";
  g.fillRect(x + 6, y + 8, 34, 7);
  g.fillRect(x + 6, y + 48, 24, 5);
  g.fillStyle = "rgba(20,10,40,.6)";
  g.beginPath();
  g.arc(x + 23, y + 32, 10, 0, 7);
  g.fill();
}
// The back of a house: kitchen doors, barred windows, a tiny bar, gas meters.
function backDoor(g, n) {
  plainWall(g, ["#4c4438", "#3d4654", "#54443f", "#3f4a46"][n % 4]);
  const window = (x, y, w, h, light) => {
    g.fillStyle = "#17110f";
    g.fillRect(x - 6, y - 6, w + 12, h + 12);
    pane(g, x, y, w, h, light, null);
    g.fillStyle = "#17110f";
    for (let a = x + 12; a < x + w; a += 14) g.fillRect(a, y, 4, h);
  };
  const door = (x, color, lamp) => {
    g.fillStyle = "#15121a";
    g.fillRect(x - 5, 118, 92, CH);
    g.fillStyle = color;
    g.fillRect(x, 124, 82, CH);
    g.fillStyle = "rgba(255,255,255,.14)";
    g.fillRect(x + 8, 132, 66, 74);
    g.fillStyle = "#d8dce4";
    g.fillRect(x + 66, 224, 9, 9);
    g.fillStyle = lamp;
    g.fillRect(x + 26, 100, 30, 11);
  };
  if (n % 2) {
    // The tiny bar: light through a curtain, a crate for a stool.
    g.fillStyle = "#17110f";
    g.fillRect(190, 96, 250, CH);
    pane(g, 198, 104, 234, CH - 104, "#ffb060", "bar");
    for (let i = 0; i < 5; i++) {
      g.fillStyle = n % 4 === 1 ? "#23406e" : "#8c2f3a";
      g.fillRect(200 + i * 46, 104, 44, 58 + (i % 2) * 4);
    }
    g.fillStyle = "#fff1cf";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = fontOf(30);
    g.fillText(say("呑", "BAR"), 315, 134);
    door(500, "#5a6a5e", "#ffe2a0");
    window(48, 130, 90, 60, "#ffdc9a");
  } else {
    door(80, "#6a4a3a", "#ffe2a0");
    window(230, 128, 130, 64, "#ffd08a");
    window(430, 128, 70, 64, "#bfe8ff");
    bill(g, 540, 140);
    g.fillStyle = "#8f98a8";
    for (const x of [238, 296]) {
      g.fillRect(x, 226, 38, 48);
      g.fillStyle = "#22262f";
      g.fillRect(x + 8, 234, 22, 10);
      g.fillStyle = "#8f98a8";
    }
  }
}
function plainWall(g, color) {
  g.fillStyle = color;
  g.fillRect(0, 0, CW, CH);
  grime(g, 200);
  g.fillStyle = "rgba(0,0,0,.28)";
  g.fillRect(0, CH - 40, CW, 40);
  g.fillStyle = "rgba(255,255,255,.07)";
  for (let y = 0; y < CH; y += 26) g.fillRect(0, y, CW, 2);
}
function shutter(g) {
  g.fillStyle = "#5d6a80";
  g.fillRect(0, 0, CW, CH);
  for (let y = 0; y < CH; y += 12) {
    g.fillStyle = "rgba(0,0,0,.25)";
    g.fillRect(0, y, CW, 4);
    g.fillStyle = "rgba(255,255,255,.12)";
    g.fillRect(0, y + 5, CW, 2);
  }
  for (const [x, c] of [
    [150, "#ff4fae"],
    [330, "#19e3f2"],
    [480, "#ffbb19"],
  ]) {
    g.fillStyle = c + "cc";
    g.beginPath();
    g.arc(x, 180, 74, 0, 7);
    g.fill();
  }
  g.font = "italic 900 150px " + FONT;
  g.textAlign = "center";
  g.lineWidth = 18;
  g.strokeStyle = "#17132b";
  g.strokeText("KAGARI", CW / 2, 230);
  g.fillStyle = "#fff1cf";
  g.fillText("KAGARI", CW / 2, 230);
  grime(g, 60);
}
const cell = (i) => [
  (i % COLS) / COLS,
  1 - (floor(i / COLS) + 1) / ROWS,
  1 / COLS,
  1 / ROWS,
];

// ------------------------------------------------------------ upper floors
// Two storeys of 3.2 m by 8 m, one picture for each way of building.
const STYLES = {
  tile: ["#8f8a9a", "#b8b2c0", 4],
  wood: ["#4b3226", "#7a5236", 5],
  plaster: ["#a8937e", "#cdb79c", 3],
  glass: ["#243a5c", "#5f86b4", 6],
  metal: ["#4e5f66", "#7e949a", 3],
};
const upper = (style) =>
  paint(768, 614, (g, W, H) => {
    const [wall, trim, n] = STYLES[style],
      F = H / 2,
      lit = ["#ffd98a", "#ffbe72", "#bfe8ff", "#ffc9c0", "#d6ffc9"];
    g.fillStyle = wall;
    g.fillRect(0, 0, W, H);
    if (style === "tile")
      for (let y = 0; y < H; y += 12)
        for (let x = 0; x < W; x += 24) {
          g.fillStyle = `rgba(${rnd() < 0.5 ? "255,255,255" : "0,0,0"},${rnd() * 0.09})`;
          g.fillRect(x + 1, y + 1, 22, 10);
        }
    if (style === "wood")
      for (let y = 0; y < H; y += 16) {
        g.fillStyle = `rgba(0,0,0,${0.1 + rnd() * 0.16})`;
        g.fillRect(0, y, W, 3);
        g.fillStyle = `rgba(255,200,140,${rnd() * 0.07})`;
        g.fillRect(0, y + 3, W, 12);
      }
    if (style === "metal")
      for (let x = 0; x < W; x += 16) {
        g.fillStyle = "rgba(0,0,0,.18)";
        g.fillRect(x, 0, 5, H);
        g.fillStyle = "rgba(255,255,255,.09)";
        g.fillRect(x + 6, 0, 3, H);
      }
    // Rain streaks under everything.
    for (let i = 0; i < 80; i++) {
      g.fillStyle = `rgba(10,8,20,${rnd() * 0.12})`;
      g.fillRect(rnd() * W, rnd() * H, 3 + rnd() * 5, 40 + rnd() * 120);
    }
    for (let f = 0; f < 2; f++) {
      const y0 = f * F;
      for (let i = 0; i < n; i++) {
        const w = W / n,
          x = i * w,
          on = rnd() < 0.56,
          l = lit[(rnd() * lit.length) | 0],
          gap = style === "glass" ? 4 : 22,
          wx = x + gap,
          ww = w - gap * 2,
          wy = y0 + (style === "glass" ? 10 : 62),
          wh = style === "glass" ? F - 34 : 150;
        g.fillStyle = "#15121c";
        g.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);
        const k = g.createLinearGradient(0, wy, 0, wy + wh);
        k.addColorStop(0, on ? "#fff4d0" : "#4b5c86");
        k.addColorStop(0.45, on ? l : "#2a3358");
        k.addColorStop(1, on ? l : "#191d38");
        g.fillStyle = k;
        g.fillRect(wx, wy, ww, wh);
        if (style === "wood") {
          // Paper screens.
          g.fillStyle = "#2a1a12";
          for (let a = 1; a < 4; a++)
            g.fillRect(wx + (ww * a) / 4 - 2, wy, 4, wh);
          for (let a = 1; a < 5; a++)
            g.fillRect(wx, wy + (wh * a) / 5 - 2, ww, 3);
        } else {
          g.fillStyle = "#15121c";
          g.fillRect(wx + ww / 2 - 3, wy, 6, wh);
          if (on && rnd() < 0.5) {
            g.fillStyle = "rgba(60,30,30,.5)";
            g.fillRect(wx, wy, ww * (0.2 + rnd() * 0.3), wh); // a curtain
          }
          if (on && rnd() < 0.35) {
            g.fillStyle = "rgba(25,15,25,.8)"; // somebody at home
            g.beginPath();
            g.arc(wx + ww * 0.7, wy + wh * 0.42, 12, 0, 7);
            g.fill();
            g.fillRect(wx + ww * 0.7 - 18, wy + wh * 0.5, 36, wh * 0.5);
          }
        }
        if (style === "plaster" || style === "tile") {
          // A balcony rail with washing on it now and then.
          g.fillStyle = trim;
          g.fillRect(wx - 12, wy + wh - 48, ww + 24, 7);
          g.fillStyle = "rgba(20,18,30,.75)";
          for (let a = wx - 10; a < wx + ww + 10; a += 9)
            g.fillRect(a, wy + wh - 41, 3, 45);
          if (rnd() < 0.4)
            for (let a = 0; a < 3; a++) {
              g.fillStyle = ["#e9eef4", "#d8685a", "#6a9ad0"][(rnd() * 3) | 0];
              g.fillRect(wx + 6 + a * 32, wy + wh - 46, 25, 32);
            }
        }
      }
      g.fillStyle = trim;
      g.fillRect(0, y0, W, 9);
      g.fillStyle = "rgba(0,0,0,.4)";
      g.fillRect(0, y0 + 9, W, 7);
    }
  });

// ------------------------------------------------------------- hanging signs
const WORDS = [
  ["酒場", "BAR"],
  ["ラーメン", "RAMEN"],
  ["書店", "BOOKS"],
  ["喫茶", "CAFE"],
  ["銭湯", "BATHS"],
  ["電気", "VOLTS"],
  ["カラオケ", "SING"],
  ["焼鳥", "GRILL"],
  ["夜市", "NIGHT"],
  ["古着", "THREADS"],
  ["道場", "DOJO"],
  ["車輪", "WHEELS"],
  ["花屋", "FLOWERS"],
  ["茶屋", "TEA"],
  ["音楽", "MUSIC"],
  ["洗濯", "LAUNDRY"],
  ...MORE_WORDS,
];
// Which of them hangs at which shop; upstairs is somebody else.
const SIGN = {
  arcade: 6,
  noodle: 1,
  books: 2,
  izakaya: 0,
  sake: 0,
  cafe: 3,
  wars: 11,
  flower: 12,
  tea: 13,
  dojo: 10,
  electric: 5,
  boutique: 9,
  records: 14,
  garage: 11,
  konbini: 8,
  wheels: 11,
  bath: 4,
  laundry: 15,
  ...MORE_SIGN,
};
const UPSTAIRS = [7, 6, 3, 14, 8, 0];
const HUES = [HOT, CYAN, GOLD, 0xff5a3c, 0x7dff9a, VIOLET, 0xff8ad0, 0x5a9cff];
const hanging = () =>
  paint(
    4096,
    512,
    (g) => {
      WORDS.forEach(([ja, en], i) => {
        const x = i * 128,
          c = css(HUES[i % 8]),
          dark = i % 3 !== 1;
        g.fillStyle = dark ? "#14101f" : c;
        g.fillRect(x, 0, 128, 512);
        g.strokeStyle = dark ? c : "#fff8e6";
        g.lineWidth = 9;
        g.strokeRect(x + 10, 10, 108, 492);
        g.fillStyle = "#fffaf0";
        g.shadowColor = dark ? c : "#fff";
        g.shadowBlur = 12;
        g.textAlign = "center";
        g.textBaseline = "middle";
        if (kana()) {
          const list = [...ja],
            size = min(92, 440 / list.length);
          g.font = `900 ${size}px ${JA}`;
          list.forEach((s, k) =>
            // Long vowels stand upright when written downwards.
            s === "ー"
              ? g.fillRect(
                  x + 59,
                  256 + (k - (list.length - 1) / 2) * size * 1.1 - size * 0.34,
                  10,
                  size * 0.68,
                )
              : g.fillText(
                  s,
                  x + 64,
                  256 + (k - (list.length - 1) / 2) * size * 1.1,
                ),
          );
        } else {
          g.save();
          g.translate(x + 66, 256);
          g.rotate(PI / 2);
          g.font = "italic 900 96px " + FONT;
          g.fillText(en, 0, 0, 440);
          g.restore();
        }
        g.shadowBlur = 0;
      });
    },
    false,
  );
// Three big screens on the roofs and the boards on the gates, four on each half.
const GATES = {
  shrine: ["雲の社", "CLOUD SHRINE", 0x6fe0c0],
  district: ["夜の街", "NIGHT DISTRICT", HOT],
  harbor: ["鉄の港", "IRON HARBOR", 0xffa03c],
  drain: ["嵐の水路", "STORM DRAIN", 0x4ab4ff],
};
const boards = () =>
  paint(
    2048,
    1024,
    (g) => {
      Object.values(GATES).forEach(([ja, en, hue], i) => {
        const y = i * 128;
        g.fillStyle = "#120e1e";
        g.fillRect(0, y, 2048, 128);
        g.fillStyle = css(hue);
        g.fillRect(0, y, 2048, 9);
        g.fillRect(0, y + 119, 2048, 9);
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.shadowColor = css(hue);
        g.shadowBlur = 26;
        g.fillStyle = "#fffaf0";
        g.font = "italic 900 92px " + FONT;
        g.fillText(en, kana() ? 1200 : 1024, y + 69);
        if (kana()) {
          g.font = `900 78px ${JA}`;
          g.fillText(ja, 480, y + 66);
        }
        g.shadowBlur = 0;
      });
      [
        ["ROLL", say("今夜もすべれ", "ROLL TONIGHT"), "#ff2f7d", "#5a1ad8"],
        ["PRISM", say("光をまとえ", "WEAR THE LIGHT"), "#19e3f2", "#1a3ad8"],
        [
          "VOLT",
          say("しびれる一本", "ONE CAN, ONE JOLT"),
          "#ffbb19",
          "#d8341a",
        ],
      ].forEach(([big, small, a, b], i) => {
        const x = i * 682,
          k = g.createLinearGradient(x, 512, x + 682, 1024);
        k.addColorStop(0, a);
        k.addColorStop(1, b);
        g.fillStyle = k;
        g.fillRect(x, 512, 682, 512);
        g.fillStyle = "rgba(255,255,255,.14)";
        for (let r = 0; r < 6; r++) {
          g.beginPath();
          g.arc(x + 520, 700, 60 + r * 46, 0, 7);
          g.fill();
        }
        g.textAlign = "left";
        g.fillStyle = "#fffaf0";
        g.font = "italic 900 220px " + FONT;
        g.fillText(big, x + 40, 790, 600);
        g.font = fontOf(56);
        g.fillText(small, x + 46, 920, 590);
        g.fillStyle = "rgba(0,0,0,.12)";
        for (let y = 512; y < 1024; y += 8) g.fillRect(x, y, 682, 3);
      });
    },
    false,
  );
const board = () =>
  paint(2048, 256, (g) => {
    g.fillStyle = "#232a48";
    g.fillRect(0, 0, 2048, 256);
    for (let x = 0; x < 2048; x += 14) {
      g.fillStyle = x % 28 ? "rgba(0,0,0,.2)" : "rgba(255,255,255,.05)";
      g.fillRect(x, 0, 6, 256);
    }
    // Waves and a sun, painted along the noise barrier.
    for (let i = 0; i < 26; i++)
      for (let r = 4; r > 0; r--) {
        g.fillStyle =
          r % 2 ? "#e9e2f4" : ["#2f7fc0", "#a83a7a", "#2f9f9a"][i % 3];
        g.beginPath();
        g.arc(i * 80, 256, r * 19, PI, 0);
        g.fill();
      }
    for (const x of [330, 1350]) {
      g.fillStyle = "#e2452f";
      g.beginPath();
      g.arc(x, 108, 72, 0, 7);
      g.fill();
    }
    g.textBaseline = "middle";
    g.textAlign = "center";
    g.lineJoin = "round";
    g.lineWidth = 26;
    g.strokeStyle = "#141a30";
    g.font = "italic 900 130px " + FONT;
    for (const [s, x] of [
      ["KAGARI", 800],
      ["WARD", 1760],
    ]) {
      g.strokeText(s, x, 100);
      g.fillStyle = "#fff1cf";
      g.fillText(s, x, 100);
    }
  });

// ------------------------------------------------------------------ streets
// The old town; the wards round it are in wards.js.
const streets = () =>
  floorPlan(
    (d) => {
      d.fill("#2b3048");
      d.speckle(7000, "rgba(200,215,255,.05)", "rgba(0,0,10,.13)");
      const { g, k, X } = d;
      // Puddles: patches of sky in the asphalt.
      for (let i = 0; i < 90; i++) {
        const a = [rnd() * 124 - 62, rnd() * 124 - 62];
        g.fillStyle = [
          "rgba(90,130,220,.13)",
          "rgba(220,80,170,.09)",
          "rgba(80,210,220,.09)",
        ][i % 3];
        g.beginPath();
        g.ellipse(
          X(a[0]),
          X(a[1]),
          (0.5 + rnd() * 1.8) * k,
          (0.3 + rnd()) * k,
          rnd() * 3,
          0,
          7,
        );
        g.fill();
      }
      // Pavements round the quarters, with the yellow line for the blind.
      const pave = (x0, x1, z0, z1) => {
        d.rect("#a9adc0", x0 - 0.18, x1 + 0.18, z0 - 0.18, z1 + 0.18);
        d.rect("#5e6078", x0, x1, z0, z1);
        for (let x = x0; x < x1; x += 1)
          for (let z = z0; z < z1; z += 1)
            if (rnd() < 0.42)
              d.rect(
                rnd() < 0.5 ? "#686b84" : "#555770",
                x + 0.04,
                min(x1, x + 0.96),
                z + 0.04,
                min(z1, z + 0.96),
              );
      };
      const quarters = [
        [9, 51, 9, 51],
        [-51, -9, 9, 51],
        [-51, -9, -25, -9],
        [9, 51, -25, -9],
        [-51, -9, -51, -32],
        [9, 51, -51, -32],
      ];
      for (const q of quarters) pave(...q);
      // Alleys in Lantern Alley and by the baths are cobbled.
      for (const [x0, x1, z0, z1] of [
        [21, 25, 10, 50],
        [34, 38, 10, 50],
        [11, 49, 22, 26],
        [11, 34, 31, 35],
        [20, 24, -50, -33],
        [32, 36, -50, -33],
      ])
        for (let x = x0; x < x1; x += 0.5)
          for (let z = z0; z < z1; z += 0.5)
            d.rect(
              ["#4a4358", "#564d64", "#403a4e", "#5f5468"][(rnd() * 4) | 0],
              x + 0.03,
              x + 0.47,
              z + 0.03,
              z + 0.47,
            );
      // Lanes.
      const white = "rgba(235,238,255,.82)";
      for (const s of [-1, 1]) {
        d.line(white, 0.16, s * 0.0001, s * 15, s * 0.0001, s * 48, 1.5);
        d.line(white, 0.16, s * 15, 0, s * 48, 0, 1.5);
        for (const o of [-7.6, 7.6]) {
          d.line(white, 0.14, o, s * 14, o, s * 50);
          d.line(white, 0.14, s * 14, o, s * 50, o);
        }
        d.line("rgba(255,205,90,.85)", 0.16, -56, s * 56, 56, s * 56, 2);
        d.line("rgba(255,205,90,.85)", 0.16, s * 56, -56, s * 56, 56, 2);
      }
      // The scramble: stripes on all four sides and both ways across.
      d.rect("#22263c", -8.4, 8.4, -8.4, 8.4);
      const bars = (x, z, turn, n, long) => {
        g.save();
        g.translate(X(x), X(z));
        g.rotate(turn);
        g.fillStyle = "rgba(244,245,255,.9)";
        for (let i = 0; i < n; i++)
          g.fillRect(
            (i - n / 2) * 1.15 * k,
            (-long / 2) * k,
            0.6 * k,
            long * k,
          );
        g.restore();
      };
      for (const s of [-1, 1]) {
        bars(0, s * 11, 0, 13, 3.4);
        bars(s * 11, 0, PI / 2, 13, 3.4);
        bars(0, 0, (s * PI) / 4, 17, 2.6);
      }
      for (const [x, z] of [
        [-5, -18],
        [4.6, 21],
        [30, 5],
        [-28, -4.4],
        [23, 20],
        [54, 34],
        [-54, -20],
        [-4, 44],
      ]) {
        d.disc("#1b1e30", x, z, 0.62);
        d.disc("#6b708c", x, z, 0.54);
        d.disc("#3b3f58", x, z, 0.42);
        d.disc("#7f84a2", x, z, 0.14);
      }
      d.text(say("止まれ", "STOP"), 4.2, -17.5, 1.7, white, "rgba(0,0,0,0)");
    },
    3072,
    map.hole,
  );

// ----------------------------------------------------------- shared shapes
// ------------------------------------------------------------------- people
// They keep to the pavements and step aside for whoever skates at them.
// WALKS in src/maps/town.js has the loops.
// Who keeps which door, and in which of their coats (townsfolk-looks.js).
const KEEPERS = {
  noodle: ["cook", 0],
  konbini: ["clerk", 0],
  boutique: ["boutique", 0],
  wheels: ["mechanic", 1],
  arcade: ["clerk", 1],
  wars: ["city", 1],
  garage: ["mechanic", 0],
  dojo: ["teacher", 0],
  dome: ["city", 0],
  parking: ["mechanic", 0],
  playhouse: ["boutique", 0],
  metro: ["clerk", 0],
};
const OUT = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] };
const STROLL = 0.44, // how far a leg swings, in radians
  PACES = 4.3, // radians of a stride to the metre, so that no shoe slides
  FAR = 64; // metres from the lens beyond which nobody is drawn
class People {
  constructor(scene) {
    this.list = [];
    const met = Object.keys(LOOKS).filter((k) => LOOKS[k].walks);
    for (const [i, w] of WALKS.entries())
      for (let k = 0; k < w[4]; k++) {
        const round = 2 * (w[1] - w[0] + w[3] - w[2]),
          // Nobody meets a double on the same pavement.
          look = met[(i * 2 + k) % met.length],
          { coats, tall } = LOOKS[look];
        this.list.push({
          w,
          at: ((k + rnd() * 0.7) / w[4]) * round,
          round,
          pace: (1 + rnd() * 0.5) * (k % 2 ? 1 : -1),
          size: (tall / 1.8) * (0.96 + rnd() * 0.08),
          look,
          coat: coats[(i + k) % coats.length],
          brolly: rnd() < 0.3 ? HUES[(rnd() * 8) | 0] : 0,
          off: 0,
          fear: 0,
        });
      }
    for (const q of PLACES) {
      const c = KEEPERS[q.id];
      if (!c) continue;
      const [ox, oz] = OUT[q.face],
        look = LOOKS[c[0]];
      this.list.push({
        x: q.at[0] - ox * 0.7 + oz * 1.9,
        z: q.at[1] - oz * 0.7 + ox * 1.9,
        yaw: atan2(ox, oz),
        out: [ox, oz],
        pace: 0,
        size: look.tall / 1.8,
        look: c[0],
        coat: look.coats[c[1]],
        brolly: 0,
        off: 0,
        fear: 0,
      });
    }
    // Umbrellas: a scalloped canopy, and a stick with a grip.
    const canopy = new T.SphereGeometry(0.62, 16, 5, 0, PI * 2, 0, PI * 0.36),
      at = canopy.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i),
        z = at.getZ(i),
        r = hypot(x, z),
        rib = 1 - 0.07 * r * abs(sin(atan2(z, x) * 4));
      at.setXYZ(
        i,
        x * 1.15 * rib,
        (at.getY(i) - 0.62) * 0.85 + 0.85,
        z * 1.15 * rib,
      );
    }
    canopy.computeVertexNormals();
    const n = this.list.length,
      toon = (more) => new T.MeshToonMaterial({ gradientMap: steps, ...more });
    this.brolly = new T.InstancedMesh(canopy, toon({ side: T.DoubleSide }), n);
    this.stick = new T.InstancedMesh(
      new T.CylinderGeometry(0.011, 0.014, 1, 6).translate(0, 0.38, 0),
      toon({ color: 0x22222c }),
      n,
    );
    for (const m of [this.brolly, this.stick]) {
      m.count = 0;
      m.frustumCulled = false;
      scene.add(m);
    }
    this.still = this.list.filter((p) => !p.pace);
    // A soft shadow under each.
    this.shade = new T.InstancedMesh(
      new T.PlaneGeometry(1.15, 1.15).rotateX(-PI / 2),
      new T.MeshBasicMaterial({
        color: 0x05040f,
        alphaMap: radial(),
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
      n,
    );
    this.shade.count = 0;
    this.shade.frustumCulled = false;
    scene.add(this.shade);
    this.last = 0;
    this.root = new T.Matrix4();
    this.m = new T.Matrix4();
    this.v = new T.Vector3();
    this.hue = new T.Color();
    this.crowds = null;
    loadTownsfolk(this.list).then(
      (crowds) => {
        this.crowds = crowds;
        for (const k in crowds) scene.add(crowds[k].mesh);
      },
      // The town works without them.
      (e) => console.warn("No townspeople:", e),
    );
  }
  // `scene`: somebody talks in a close-up; nobody walks through that.
  update(clock, me, eye, scene) {
    const dt = min(0.05, max(0, clock - this.last));
    this.last = clock;
    if (!this.crowds) return;
    for (const k in this.crowds) this.crowds[k].begin();
    let shades = 0;
    const ahead = me && eye ? hypot(me.x - eye.x, me.z - eye.z) : 0;
    this.shade.count = 0;
    this.list.forEach((p, i) => {
      let { x, z, yaw } = p;
      if (p.pace) {
        p.at = (p.at + p.pace * dt * (1 + p.fear) + p.round) % p.round;
        const [x0, x1, z0, z1] = p.w,
          a = x1 - x0,
          b = z1 - z0;
        let u = p.at,
          dir = 0;
        if (u < a) ((x = x0 + u), (z = z0), (dir = PI / 2));
        else if ((u -= a) < b) ((x = x1), (z = z0 + u), (dir = 0));
        else if ((u -= b) < a) ((x = x1 - u), (z = z1), (dir = -PI / 2));
        else ((u -= a), (x = x0), (z = z1 - u), (dir = PI));
        yaw = p.pace > 0 ? dir : dir + PI;
        // Round the corners rather than on the spot.
        p.yaw ??= yaw;
        p.yaw += atan2(sin(yaw - p.yaw), cos(yaw - p.yaw)) * min(1, dt * 7);
        yaw = p.yaw;
      }
      // Further off than anybody is drawn, they only walk on.
      if (eye && hypot(x - eye.x, z - eye.z) > FAR + 2) {
        p.fear = p.off = 0;
        return;
      }
      // Out of the way, square to where they are going.
      const sx = cos(yaw),
        sz = -sin(yaw),
        px = me ? me.x - x : 99,
        pz = me ? me.z - z : 99,
        far = hypot(px, pz),
        close = me && abs(me.y) < 2.4 && far < 3 ? 1 : 0,
        // Round whoever stands at a door, on the side of the road.
        met =
          p.pace &&
          this.still.find((o) => abs(o.x - x) < 1.5 && abs(o.z - z) < 1.5),
        right = (qx, qz) => (qx * sx + qz * sz > 0 ? -1 : 1),
        want = !p.pace
          ? 0
          : close
            ? right(px, pz) * 0.95
            : met
              ? right(-met.out[0], -met.out[1]) * 0.75
              : 0;
      p.off += (want - p.off) * min(1, dt * 8);
      p.fear +=
        (close * min(1, (me?.speed || 0) / 9) - p.fear) * min(1, dt * 6);
      x += sx * p.off;
      z += sz * p.off;
      // They look at whoever comes near, as far as a neck turns.
      const side = atan2(px, pz) - yaw,
        turn = atan2(sin(side), cos(side)),
        see = far < 7 && abs(turn) < 1.7 ? max(-0.9, min(0.9, turn)) : 0;
      p.gaze = (p.gaze ?? 0) + (see - (p.gaze ?? 0)) * min(1, dt * 5);
      // The lens looks at the player: whoever is well behind it is not drawn.
      if (eye) {
        const ex = x - eye.x,
          ez = z - eye.z;
        if (hypot(ex, ez) > FAR) return;
        if (scene && p.pace && hypot(ex, ez) < 4.5) return;
        if (me && ex * (me.x - eye.x) + ez * (me.z - eye.z) < -3 * ahead)
          return;
      }
      this.root
        .makeRotationY(yaw)
        .setPosition(x, 0, z)
        .scale(this.v.setScalar(p.size));
      this.m.copy(this.root).setPosition(x, 0.035, z);
      this.shade.setMatrixAt(this.shade.count++, this.m);
      const wave = p.pace
          ? 0
          : max(0, min(1, (sin(clock * 0.9 + i * 2) - 0.8) * 9)),
        hand = this.crowds[p.look].add(p.k, this.root, {
          step: p.pace ? p.at * PACES * (p.pace > 0 ? 1 : -1) : 0,
          swing: p.pace ? STROLL * (1 + p.fear * 0.3) : 0,
          up: p.fear,
          wave: wave * (1 + sin(clock * 9) * 0.12),
          hold: !!p.brolly,
          look: p.gaze + sin(clock * 0.5 + i * 1.7) * 0.12,
          nod: sin(clock * 0.7 + i) * 0.03,
          idle: p.pace ? 0 : sin(clock * 0.8 + i),
        });
      if (!p.brolly) return;
      this.m.makeTranslation(hand.x, hand.y, hand.z).premultiply(this.root);
      this.brolly.setMatrixAt(shades, this.m);
      this.brolly.setColorAt(shades, this.hue.set(p.brolly));
      this.stick.setMatrixAt(shades++, this.m);
    });
    for (const k in this.crowds) this.crowds[k].end();
    this.shade.instanceMatrix.needsUpdate = true;
    for (const m of [this.brolly, this.stick]) {
      m.count = shades;
      m.instanceMatrix.needsUpdate = true;
    }
    if (this.brolly.instanceColor) this.brolly.instanceColor.needsUpdate = true;
  }
}

// ----------------------------------------------------------------- capsules
const SHELL = [0xf4f0ff, 0x19e3f2, 0xffbb19, 0xff3d9a],
  GLINT = 150; // metres from the lens beyond which none is drawn
class Capsules {
  constructor(scene) {
    const half = (top) =>
      new T.SphereGeometry(0.42, 20, 8, 0, PI * 2, top ? 0 : PI / 2, PI / 2);
    this.low = new T.InstancedMesh(
      half(false),
      new T.MeshStandardMaterial({ roughness: 0.3, emissive: 0x332a44 }),
      CAPSULES.length,
    );
    this.high = new T.InstancedMesh(
      half(true),
      new T.MeshStandardMaterial({
        roughness: 0.05,
        transparent: true,
        opacity: 0.42,
        color: 0xe8f6ff,
      }),
      CAPSULES.length,
    );
    this.core = new T.InstancedMesh(
      new T.OctahedronGeometry(0.2),
      new T.MeshBasicMaterial({ fog: false }),
      CAPSULES.length,
    );
    this.ring = new T.InstancedMesh(
      new T.PlaneGeometry(3.4, 3.4).rotateX(-PI / 2),
      glow({ map: radial(), opacity: 0.55 }),
      CAPSULES.length,
    );
    this.all = [this.low, this.high, this.core, this.ring];
    this.hues = SHELL.map((c) => new T.Color(c));
    for (const m of [this.low, this.core, this.ring])
      m.setColorAt(0, this.hues[0]);
    for (const m of this.all) {
      m.frustumCulled = false;
      scene.add(m);
    }
    this.m = new T.Matrix4();
    this.q = new T.Quaternion();
    this.up = new T.Vector3(0.2, 1, 0).normalize();
    this.v = new T.Vector3();
    this.s = new T.Vector3(1, 1, 1);
  }
  update(clock, script, eye) {
    const list = script?.capsules;
    for (const m of this.all) m.visible = !!list && !!eye;
    if (!list || !eye) return;
    let n = 0;
    for (const c of list) {
      // Only those that are still there, near enough to be made out.
      if (script.found.has(c.i) || hypot(c.x - eye.x, c.z - eye.z) > GLINT)
        continue;
      const i = n++,
        y = c.y + 0.75 + sin(clock * 2 + c.i) * 0.09;
      this.q.setFromAxisAngle(this.up, clock * 1.3 + c.i);
      this.m.compose(this.v.set(c.x, y, c.z), this.q, this.s);
      this.low.setMatrixAt(i, this.m);
      this.high.setMatrixAt(i, this.m);
      this.core.setMatrixAt(i, this.m);
      this.m.makeTranslation(c.x, c.y + 0.06, c.z);
      this.ring.setMatrixAt(i, this.m);
      for (const m of [this.low, this.core, this.ring])
        m.setColorAt(i, this.hues[c.grade]);
    }
    for (const m of this.all) {
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}

// ------------------------------------------------------------------ the ground
// The shapes of a Ground in one flat mesh, one painted over the other in the order
// they were laid. Each lies a hair above those before it, which shows the order,
// but thousands of hairs are a step, and far off too thin for the chip to tell.
function paved(pen, scene) {
  const all = [];
  for (const { p, c } of pen.cells.values())
    for (let i = 0; i < p.length; i += 9)
      all.push({ y: p[i + 1], i, p, c, n: all.length });
  all.sort((a, b) => a.y - b.y || a.n - b.n);
  const place = new Float32Array(all.length * 9),
    color = new Float32Array(all.length * 9);
  all.forEach(({ i, p, c }, k) => {
    for (let q = 0; q < 9; q++) {
      place[k * 9 + q] = q % 3 === 1 ? 0.004 : p[i + q];
      color[k * 9 + q] = c[i + q];
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(place, 3));
  g.setAttribute("color", new T.BufferAttribute(color, 3));
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      depthFunc: T.AlwaysDepth,
    }),
  );
  m.renderOrder = -1;
  scene.add(m);
  pen.cells.clear();
  pen.n = 0;
}

// ------------------------------------------------------------------ scenery
const HERE = new Set([
  "house",
  "terrace",
  "shrine",
  "pagoda",
  "red",
  "torii",
  "deck",
  "abutment",
  "pillar",
  "gate",
  "lintel",
  "screen",
  "stairhead",
  "chimney",
  "shelter",
  "stairs",
  "van",
  "car",
  "vend",
  "storey",
  ...KINDS,
  ...ROAD,
  ...DISTRICTS.flatMap(({ id }) => LOOKS_OF[id].kinds),
]);
// The street level of a house. Its doors have to let a skater of 2.25 m in.
const GROUND = 4.3;
function scenery(kit) {
  const { scene, solid, neon, pools, sights } = kit;
  skyline(kit, {
    near: 0x9aa6d8,
    far: 0x5a68a8,
    dark: 0x151a34,
    neon: [HOT, CYAN, 0xff5a3c, VIOLET],
  });
  const flat = (map, o = {}) =>
      new T.MeshBasicMaterial({ map, side: T.DoubleSide, ...o }),
    shop = new Quads(),
    over = {},
    roofs = new Quads(),
    pale = new Quads(),
    signs = new Quads(),
    flicker = new Quads(),
    big = new Quads(),
    spill = new Quads(),
    lamps = new Cubes(), // paper lanterns
    halos = new Cubes(),
    leaves = new Cubes(),
    street = new Street(),
    fit = new Fittings(street),
    parts = new Facades(),
    nameplates = new Quads(), // the boards over the shops
    wires = [];
  for (const k of [...Object.keys(STYLES), ...MORE_STYLES])
    over[k] = new Quads();
  const lantern = (x, y, z, color = 0xff4a2c, r = 0.24) => {
    lamps.add(color, x, y, z, r * 2, r * 2.5, r * 2);
    solid.add(INK, x, y + r * 1.25, z, r * 1.1, 0.06, r * 1.1);
    solid.add(INK, x, y - r * 1.25, z, r * 1.1, 0.06, r * 1.1);
  };
  // `bright`: on a pale plan, for the outer wards.
  const lid = (b, tint, bright = false, y = b.top + 0.012) =>
    (bright ? pale : roofs).add(
      [b.x - b.hx, y, b.z + b.hz],
      [b.x + b.hx, y, b.z + b.hz],
      [b.x + b.hx, y, b.z - b.hz],
      [b.x - b.hx, y, b.z - b.hz],
      b.hx / 2,
      b.hz / 2,
      tint,
    );
  const eaves = (b, rim, edge, d = 0.5) => {
    for (const s of [-1, 1]) {
      solid.add(
        rim,
        b.x + s * (b.hx + d / 2),
        b.top - 0.13,
        b.z,
        d,
        0.2,
        b.hz * 2 + d * 2,
      );
      solid.add(
        rim,
        b.x,
        b.top - 0.13,
        b.z + s * (b.hz + d / 2),
        b.hx * 2,
        0.2,
        d,
      );
      solid.add(
        edge,
        b.x + s * (b.hx + d),
        b.top - 0.12,
        b.z,
        0.12,
        0.28,
        b.hz * 2 + d * 2,
      );
      solid.add(
        edge,
        b.x,
        b.top - 0.12,
        b.z + s * (b.hz + d),
        b.hx * 2 + d * 2,
        0.28,
        0.12,
      );
    }
  };
  const at3 = (f, u, off, y = 0) => {
    const [x, z] = spot(f, u, off);
    return [x, y, z];
  };
  const doorAt = (b, side) => {
    const f = FACE[side](b);
    for (const q of PLACES) {
      if (q.face !== side || q.act === "vend" || q.act === "arena") continue;
      const u = (q.at[0] - f[0]) * f[2] + (q.at[1] - f[1]) * f[3],
        off = (q.at[0] - f[0]) * f[4] + (q.at[1] - f[1]) * f[5];
      if (u > 0 && u < f[6] && off > 0 && off < 3) return u;
    }
    return null;
  };

  // ------------------------------------------------------------- buildings
  [...BUILDINGS, ...TOWERS].forEach(
    ([x0, x1, z0, z1, top, style, open, key], i) => {
      const b = {
          x: (x0 + x1) / 2,
          z: (z0 + z1) / 2,
          hx: (x1 - x0) / 2,
          hz: (z1 - z0) / 2,
          top,
        },
        H = min(GROUND, top - 0.5),
        K1 = H / GROUND,
        floors =
          top - H < 2.4 ? (top - H) / 3.2 : max(1, round((top - H) / 3.1)),
        [, , , light, sign] = SHOPS[key],
        index = KEYS.indexOf(key),
        // Houses of the outer wards are built the same down to the street.
        outer = !(style in STYLES),
        hue = tintOf(style, i),
        plain = (w, h) => [0, 0, max(1, round(w)) / 8, h / 6.4];
      // What is behind the windows: nothing comes out further than this.
      solid.add(
        0x1a1726,
        b.x,
        top / 2,
        b.z,
        b.hx * 2 - 2,
        top - 0.04,
        b.hz * 2 - 2,
      );
      const middle = (side) => {
        const len = FACE[side](b)[6],
          w = min(len, 8);
        return min(len - w / 2, max(w / 2, doorAt(b, side) ?? len / 2));
      };
      house(parts, b, { style, i, open, hue, shop: index, mid: middle });
      shop.home = over[style].home = [b.x, b.z];
      for (const side of "nswe") {
        const f = FACE[side](b),
          len = f[6],
          isOpen = open.includes(side),
          k = outer ? shade(hue, SHADE[side]) : grey(SHADE[side]);
        // The street level.
        if (isOpen) {
          const w = min(len, 8),
            mid = middle(side),
            c = cell(index),
            [px, py, pw, ph] = cell(KEYS.length),
            [sx, sy, sw, sh] = cell(KEYS.length + 1);
          sheet(
            shop,
            f,
            mid - w / 2,
            mid + w / 2,
            0,
            H,
            0.02,
            c,
            grey(SHADE[side]),
          );
          for (const [a, e] of [
            [0, mid - w / 2],
            [mid + w / 2, len],
          ])
            if (e - a > 0.05 && outer)
              sheet(over[style], f, a, e, 0, H, 0.02, plain(e - a, H), k);
            else if (e - a > 0.05)
              sheet(
                shop,
                f,
                a,
                e,
                0,
                H,
                0.02,
                e - a > 2.5
                  ? [sx, sy, sw, sh]
                  : [px, py, (pw * (e - a)) / 8, ph],
                k,
              );
          // Its board stands out of the wall, near and far.
          const by = (H * 3.24) / GROUND,
            [nx, ny, nw, nh] = c;
          nameplates.add(
            at3(f, mid - w / 2 + 0.1, 0.25, by),
            at3(f, mid + w / 2 - 0.1, 0.25, by),
            at3(f, mid + w / 2 - 0.1, 0.25, H - 0.06),
            at3(f, mid - w / 2 + 0.1, 0.25, H - 0.06),
            nx + nw * 0.982,
            ny + nh * 0.978,
            0xffffff,
            1,
            nx + nw * 0.018,
            ny + nh * 0.752,
          );
          // Light falls out of the windows onto the wet street.
          sheet(spill, f, mid - w / 2, mid + w / 2, 0, 0, 0, undefined, light);
          const n = spill.p.length;
          const far = [
              spot(f, mid + w / 2 + 1, 5.4),
              spot(f, mid - w / 2 - 1, 5.4),
            ],
            put = (at, [x, z], y = 0.045) => {
              spill.p[at] = x;
              spill.p[at + 1] = y;
              spill.p[at + 2] = z;
            };
          // Corners a, b, c, a, c, d: the last two lie out in the street.
          for (const [v, p] of [
            [0, spot(f, mid - w / 2, 0.05)],
            [1, spot(f, mid + w / 2, 0.05)],
            [2, far[0]],
            [3, spot(f, mid - w / 2, 0.05)],
            [4, far[0]],
            [5, far[1]],
          ])
            put(n - 18 + v * 3, p);
          // Cloth or steel over the windows; wooden houses have a curtain in
          // the door and a lantern on each pier instead.
          const tone = new T.Color(sign).getHex(),
            yaw = atan2(f[4], f[5]),
            form = [0, 2, 1, 0][i % 4];
          if (style === "wood" || style === "edo") {
            street.put("noren", ...at3(f, mid, 0.02, 2.86 * K1), yaw, 1, tone);
            for (const s of [-1, 1]) {
              const [x, z] = spot(f, mid + s * (w / 2 - 0.16), 0.52);
              lantern(x, 2.66 * K1, z, i % 3 ? 0xff4a2c : 0xffb84a, 0.34);
            }
          } else {
            fit.awning(
              form,
              f,
              mid,
              3.24 * K1,
              round((w - 0.5) * 2) / 2,
              tone,
              form === 1
                ? new T.Color(light).getHex()
                : i % 2
                  ? shade(tone, 0.72)
                  : CREAM,
            );
            if (form !== 1)
              stick(
                neon,
                f,
                new T.Color(light).getHex(),
                mid,
                3.08 * K1,
                0.12,
                w - 1,
                0.06,
                0.08,
              );
          }
          // Lamps on bent arms over its board.
          if (i % 3 !== 1 && top > 5)
            for (const o of [-0.34, 0, 0.34])
              street.put(
                "gooseneck",
                ...at3(f, mid + o * w, 0.12, H + 0.1),
                yaw,
              );
          // What stands in front, right against the wall.
          for (const [u, what] of [
            [mid - 3.35, i % 5],
            [mid + 3.3, (i + 2) % 5],
          ]) {
            if (u < 0.7 || u > len - 0.7) continue;
            const [x, z] = spot(f, u, what === 1 ? 0.5 : 0.72);
            if (what === 0)
              street.put(
                "pot",
                x,
                0,
                z,
                u,
                1,
                [0xb8603a, 0x3a5a78, 0x8a92a0][i % 3],
                [0x3f8a4c, 0x5fae62, 0x7ac070],
              );
            else if (what === 1)
              street.put(
                "crates",
                x,
                0,
                z,
                yaw,
                1,
                0xd8a03a,
                0x3a7ac8,
                0xc8483a,
              );
            else if (what === 2) street.put("menu", x, 0, z, yaw + 0.25);
            else if (what === 3)
              street.put(
                "standing",
                x,
                0,
                z,
                yaw + 0.5,
                1,
                new T.Color(sign).getHex(),
              );
            else
              street.put(
                "capsules",
                ...at3(f, u, 0.36),
                yaw,
                0.92,
                HUES[i % 8],
              );
          }
        } else if (outer)
          sheet(over[style], f, 0, len, 0, H, 0.02, plain(len, H), k, 0.75);
        else {
          for (let a = 0; a < len; a += 8) {
            const e = min(len, a + 8),
              pick = (i * 3 + "nswe".indexOf(side) + a / 8) % 5,
              [px, py, pw, ph] = cell(
                KEYS.length + (pick === 4 ? 0 : 2 + pick),
              );
            sheet(
              shop,
              f,
              a,
              e,
              0,
              H,
              0.02,
              [px, py, (pw * (e - a)) / 8, ph],
              grey(SHADE[side] * 0.9),
            );
          }
        }
        // The floors above.
        sheet(
          over[style],
          f,
          0,
          len,
          H,
          top,
          0.02,
          [0, 0, max(1, round(len / 8)), floors / 2],
          k,
          0.86,
        );
        stick(solid, f, 0x1a1726, len / 2, H, 0.05, len, 0.16, 0.1);
        // Sides without a shop: units with a fan, pipes, meters.
        if (!isOpen) {
          for (let u = 1.8; u < len - 1.6; u += 3.6) {
            if (rnd() < 0.3) continue;
            const y = H + 0.9 + (rnd() < 0.5 && top > 8 ? 3.1 : 0);
            if (y > top - 0.8) continue;
            street.put("cooler", ...at3(f, u, 0.02, y), atan2(f[4], f[5]));
          }
          stick(solid, f, 0x6d7488, 0.5, top / 2, 0.09, 0.13, top - 0.2, 0.13);
          if (!outer || style === "rust" || style === "brutal")
            street.put(
              "meters",
              ...at3(f, len - 1, 0.02, 1.9),
              atan2(f[4], f[5]),
            );
        }
        // Signs stand out from the wall above head height.
        if (isOpen && top > 5.8) {
          const w = 0.92,
            h = min(3.7, top - 4.1),
            tall = top > 7 ? 2 : 1;
          // Everybody who rents a room upstairs, on one rack.
          const rack = tall > 1 && chance(i, side.charCodeAt(0)) < 0.5;
          if (rack)
            fit.stack(f, len - 0.5, 3.9, min(7, floor((top - 4.2) / 0.62)), i);
          for (let q = 0; q < (rack ? 1 : tall); q++) {
            const u = q ? len - 0.55 : 0.55,
              word = q ? UPSTAIRS[(i + "nswe".indexOf(side)) % 6] : SIGN[key],
              a = spot(f, u, 0.12),
              c = spot(f, u, 0.12 + w),
              y0 = 3.9,
              to = (i + q) % 7 === 3 ? flicker : signs;
            for (const e of [-1, 1]) {
              // Which end is on the left for whoever looks at this side.
              const nx = f[2] * e,
                nz = f[3] * e,
                [l, m] = (f[4] * nz - f[5] * nx > 0 ? [a, c] : [c, a]).map(
                  ([x, z]) => [x + nx * 0.075, z + nz * 0.075],
                );
              to.add(
                [l[0], y0, l[1]],
                [m[0], y0, m[1]],
                [m[0], y0 + h, m[1]],
                [l[0], y0 + h, l[1]],
                (word + 1) / 32,
                1,
                0xffffff,
                1,
                word / 32,
                0,
              );
            }
            stick(
              solid,
              f,
              INK,
              u,
              y0 + h / 2,
              0.12 + w / 2,
              0.13,
              h + 0.1,
              w + 0.06,
            );
            const [hx, hz] = spot(f, u, 0.7);
            halos.add(HUES[word % 8], hx, y0 + h / 2, hz, 3.4, h + 3, 1);
          }
        }
      }
      // Roofs: a parapet that is only a line, so that nobody trips, and clutter
      // against the edges.
      lid(
        b,
        roofOf(style, i) ?? [0x5d6480, 0x6a5a68, 0x56707a, 0x6b6478][i % 4],
        outer,
      );
      if (style === "wood" || style === "edo")
        eaves(b, 0x2f3a4c, 0x46566e, 0.42);
      else if (style === "canal") eaves(b, 0x2f6a72, 0x5a9aa0, 0.36);
      else if (style === "brutal" || style === "rust")
        eaves(
          b,
          style === "rust" ? 0x5a3a2c : 0x8a8880,
          style === "rust" ? 0x7a4a34 : 0xb4b2a8,
          0.16,
        );
      else {
        const c =
          style === "white"
            ? 0x6ac0ff
            : style === "candy"
              ? 0xffffff
              : HUES[(i * 3) % 8];
        for (const s of [-1, 1]) {
          neon.add(c, b.x + s * b.hx, top - 0.05, b.z, 0.1, 0.1, b.hz * 2);
          neon.add(c, b.x, top - 0.05, b.z + s * b.hz, b.hx * 2, 0.1, 0.1);
        }
      }
      // The new districts may ask for the same with `fit.adorn`.
      if (max(abs(b.x), abs(b.z)) < 124) fit.adorn(b, i, style, open, H);
      else fit.roof(b, i, style);
    },
  );

  // ------------------------------------------------- shrine, pagoda, railway
  const TILE = 0x2f4a52,
    RED = 0xc8382c,
    STONE = 0x7d8292;
  let vans = 0;
  for (const b of boxes) {
    const mid = (b.top + b.base) / 2,
      tall = b.top - b.base,
      block = (c, grow = 0) =>
        solid.add(c, b.x, mid, b.z, b.hx * 2 + grow, tall, b.hz * 2 + grow);
    if (b.kind === "terrace") {
      block(STONE);
      for (const side of "nswe") {
        const f = FACE[side](b);
        for (let r = 0; r < 4; r++)
          for (let u = (r % 2) * 0.8 + 0.8; u < f[6] - 0.5; u += 1.6)
            if (rnd() < 0.6)
              stick(
                solid,
                f,
                rnd() < 0.5 ? 0x8d92a2 : 0x6a6f80,
                u,
                0.3 + r * 0.58,
                0.02,
                1.5,
                0.52,
                0.05,
              );
        stick(solid, f, 0xa3a8b6, f[6] / 2, b.top - 0.1, 0.04, f[6], 0.2, 0.12);
      }
      lid(b, 0x9a96a0);
      solid.add(0xb9b6ba, -33, b.top + 0.02, 30, 4, 0.03, 12);
    } else if (b.kind === "shrine") {
      block(0xe9dfc8);
      for (const side of "nswe") {
        const f = FACE[side](b),
          n = round(f[6] / 2.3);
        for (let q = 0; q <= n; q++)
          stick(
            solid,
            f,
            RED,
            0.2 + (q * (f[6] - 0.4)) / n,
            4.8,
            0.1,
            0.4,
            4.9,
            0.34,
          );
        for (const y of [3.1, 6.3])
          stick(solid, f, RED, f[6] / 2, y, 0.08, f[6], 0.26, 0.24);
        for (let q = 0; q < n; q++) {
          const u = 0.2 + ((q + 0.5) * (f[6] - 0.4)) / n;
          stick(
            neon,
            f,
            0xffd79a,
            u,
            4.7,
            0.03,
            (f[6] - 0.4) / n - 0.7,
            2.6,
            0.04,
          );
          for (const o of [-0.4, 0, 0.4])
            stick(solid, f, 0x3a221a, u + o, 4.7, 0.07, 0.07, 2.6, 0.05);
          for (const y of [4.1, 4.7, 5.3])
            stick(solid, f, 0x3a221a, u, y, 0.07, 1.4, 0.06, 0.05);
          stick(solid, f, GOLD, u, 6.75, 0.12, 0.26, 0.26, 0.06);
        }
      }
      eaves(b, TILE, 0x4a6a70, 1.3);
      eaves({ ...b, top: b.top - 0.26 }, 0x8c2a22, GOLD, 0.8);
      lid(b, 0x55808a);
      solid.add(0x3d5f68, b.x, b.top + 0.04, b.z, b.hx * 2 - 1, 0.1, 0.5);
      // The rope and the offering box, and lanterns on both sides.
      solid.add(0x5a3422, -33, 2.85, 34.6, 1.8, 0.9, 0.9);
      solid.add(0xe8d8a8, -33, 5.1, 35.4, 0.16, 3, 0.16);
      for (const s of [-1, 1])
        for (const o of [2.4, 4, 5.6])
          lantern(-33 + s * o, 5.6, 35.2, 0xffd9a0, 0.32);
    } else if (b.kind === "pagoda") {
      block(0x6a3a2a);
      for (const side of "nswe") {
        const f = FACE[side](b),
          y0 = b.top < 6 ? 0 : b.top - 4.5,
          y1 = b.top;
        for (let q = 0; q <= 4; q++)
          stick(
            solid,
            f,
            RED,
            0.2 + (q * (f[6] - 0.4)) / 4,
            (y0 + y1) / 2,
            0.08,
            0.32,
            y1 - y0,
            0.24,
          );
        for (let q = 0; q < 4; q++) {
          const door = b.top < 6 && side === "w" && (q === 1 || q === 2);
          const u = 0.2 + ((q + 0.5) * (f[6] - 0.4)) / 4;
          stick(
            neon,
            f,
            door ? 0xffe9b0 : 0xffb868,
            u,
            y0 + (door ? 1.5 : 2.2),
            0.03,
            f[6] / 4 - 0.55,
            door ? 3 : 1.5,
            0.04,
          );
          for (const o of [-0.3, 0.3])
            stick(solid, f, 0x2a1712, u + o, y0 + 2, 0.06, 0.06, 3, 0.04);
        }
        stick(solid, f, RED, f[6] / 2, y1 - 0.7, 0.08, f[6], 0.24, 0.2);
        for (const u of [0.1, f[6] - 0.1]) {
          const [x, z] = spot(f, u, 0.75);
          lantern(x, y1 - 0.75, z, 0xffb84a, 0.2);
        }
      }
      eaves(b, TILE, 0x4a6a70, 0.85);
      lid(b, 0x55808a);
      if (b.top > 14) {
        // The spire stands on one corner of the ridge, off the capsule.
        solid.add(GOLD, b.x + 1.6, b.top + 2, b.z - 1.6, 0.12, 4, 0.12);
        for (let q = 0; q < 5; q++)
          solid.add(
            GOLD,
            b.x + 1.6,
            b.top + 1.2 + q * 0.5,
            b.z - 1.6,
            0.7 - q * 0.09,
            0.08,
            0.7 - q * 0.09,
          );
      }
    } else if (b.kind === "red") {
      block(RED);
      solid.add(INK, b.x, 0.35, b.z, 0.82, 0.7, 0.82);
    } else if (b.kind === "torii") {
      block(RED);
      solid.add(INK, b.x, b.top + 0.02, b.z, b.hx * 2 + 1.3, 0.2, 1.1);
      for (const s of [-1, 1])
        solid.add(
          INK,
          b.x + s * (b.hx + 0.65),
          b.top + 0.14,
          b.z,
          0.6,
          0.2,
          1.1,
        );
      solid.add(RED, b.x, 5.4, b.z, b.hx * 2 - 1.6, 0.34, 0.4);
      solid.add(INK, b.x, 5.9, b.z, 0.9, 0.7, 0.3);
      neon.add(GOLD, b.x, 5.9, b.z, 0.66, 0.46, 0.34);
    } else if (b.kind === "deck" || b.kind === "abutment") {
      block(b.kind === "deck" ? 0x3b4a64 : STONE);
      lid(b, 0x6a6470);
      if (b.kind !== "deck") continue;
      for (const s of [-1, 1]) {
        for (let x = b.x - b.hx + 1; x < b.x + b.hx; x += 2)
          solid.add(
            0x55688a,
            x,
            mid,
            b.z + s * (b.hz + 0.05),
            0.16,
            tall + 0.1,
            0.1,
          );
        neon.add(
          CYAN,
          b.x,
          b.base + 0.04,
          b.z + s * (b.hz + 0.05),
          b.hx * 2,
          0.07,
          0.07,
        );
      }
      for (let x = b.x - b.hx + 0.8; x < b.x + b.hx; x += 0.9)
        solid.add(0x4a3a34, x, b.top + 0.018, b.z, 0.3, 0.02, 2.6);
      for (const s of [-0.7, 0.7])
        solid.add(0xaab4c8, b.x, b.top + 0.035, b.z + s, b.hx * 2, 0.04, 0.1);
      for (let x = b.x - b.hx + 3; x < b.x + b.hx; x += 6) {
        neon.add(0xdff2ff, x, b.base - 0.04, b.z, 1.8, 0.05, 0.25);
        solid.add(
          0x2c384e,
          x + 3,
          b.base - 0.14,
          b.z,
          0.3,
          0.28,
          b.hz * 2 - 0.2,
        );
      }
    } else if (b.kind === "pillar") {
      block(0x4c5a74);
      neon.add(GOLD, b.x, 1.5, b.z, b.hx * 2 + 0.05, 0.1, b.hz * 2 + 0.05);
      neon.add(GOLD, b.x, 1.2, b.z, b.hx * 2 + 0.05, 0.1, b.hz * 2 + 0.05);
    } else if (b.kind === "stairhead") {
      block(0x8a8c9c);
      lid(b, 0x6a7088);
      const f = FACE.n(b);
      stick(solid, f, 0x3a4258, f[6] / 2, b.base + 1, 0.03, 1, 1.9, 0.06);
      stick(neon, f, 0xffe2a0, f[6] / 2, b.base + 2.15, 0.08, 0.6, 0.12, 0.12);
    } else if (b.kind === "chimney") {
      block(0x8d6a58);
      for (let y = b.base + 0.6; y < b.top; y += 0.9)
        solid.add(
          0x6e4f42,
          b.x,
          y,
          b.z,
          b.hx * 2 + 0.05,
          0.07,
          b.hz * 2 + 0.05,
        );
      solid.add(
        0xd8d2c8,
        b.x,
        b.top - 0.3,
        b.z,
        b.hx * 2 + 0.24,
        0.5,
        b.hz * 2 + 0.24,
      );
      neon.add(0xff3a3a, b.x, b.top + 0.05, b.z, 0.3, 0.2, 0.3);
    } else if (b.kind === "shelter") {
      street.put("shelter", b.x, 0, b.z);
      pools.add(0x9fc8ff, b.x, 0.05, b.z, 4, 1, 2.4);
    } else if (b.kind === "van") {
      // Each in the box of a van: no two the same.
      const [what, ...how] = [
        ["truck", 0x2f6fb8, 0xe8ecf2],
        ["snackvan", 0x3f8f8a, 0xffc23a],
        ["minibus", 0xf0ece0, 0x2f8f5a],
        ["van", 0xe0b040],
        ["truck", 0xd8483a, 0xf0e4c8],
        ["snackvan", 0xe8a0b4, 0xd8302c],
      ][vans++ % 6];
      street.put(what, b.x, 0, b.z, b.hz > b.hx ? PI / 2 : 0, 1, ...how);
    } else if (b.kind === "screen") {
      block(INK);
      const n = ["39", "-23", "-48"].indexOf(String(round(b.x - b.hx))),
        uv = [(max(0, n) * 682) / 2048, 0, 682 / 2048, 0.5];
      for (const side of "ns")
        sheet(
          big,
          FACE[side](b),
          0.12,
          b.hx * 2 - 0.12,
          b.base + 0.12,
          b.top - 0.12,
          0.03,
          uv,
        );
      for (const s of [-1, 1])
        solid.add(
          0x3a4258,
          b.x + s * (b.hx - 0.3),
          b.base - 0.1,
          b.z,
          0.2,
          0.4,
          0.3,
        );
      halos.add(
        [HOT, CYAN, GOLD][max(0, n)],
        b.x,
        mid,
        b.z,
        b.hx * 3.4,
        tall * 2.4,
        1,
      );
    }
  }
  // The gates: a frame in the arena's colour, its name both ways, and a curtain
  // of light to skate into.
  const veils = [];
  const names = Object.keys(GATES);
  PLACES.filter((q) => q.act === "arena" && !q.venue).forEach((q) => {
    const [, , hue] = GATES[q.id],
      along = q.at[0] === 0,
      [x, z] = q.at,
      row = names.indexOf(q.id),
      uv = [0.12, 1 - (row + 1) / 8, 0.76, 1 / 8];
    for (const e of [-1, 1]) {
      const px = along ? e * 6.4 : x,
        pz = along ? z : e * 6.4;
      solid.add(0x1c2036, px, 3.7, pz, 0.8, 7.4, 0.8);
      for (const o of [-1, 1])
        neon.add(
          hue,
          px + (along ? 0 : o * 0.42),
          3.7,
          pz + (along ? o * 0.42 : 0),
          0.16,
          7,
          0.16,
        );
    }
    const b = { x, z, hx: along ? 7.4 : 0.5, hz: along ? 0.5 : 7.4 };
    solid.add(INK, x, 7.9, z, b.hx * 2, 1, b.hz * 2);
    for (const side of along ? "ns" : "we")
      sheet(big, FACE[side](b), 0.1, 14.7, 7.42, 8.38, 0.03, uv);
    const m = new T.Mesh(
      new T.PlaneGeometry(12, 7.2),
      glow({ map: curtain(), color: hue, opacity: 0.8 }),
    );
    m.position.set(x, 3.6, z);
    if (!along) m.rotation.y = PI / 2;
    scene.add(m);
    veils.push(m);
    pools.add(hue, x, 0.05, z, 8, 1, 8);
  });
  // Steps drawn into the ramp that carries the skates.
  for (const w of wedges)
    if (w.kind === "stairs")
      for (let i = 0; i < 14; i++) {
        const h = (w.top * (i + 0.5)) / 14,
          z = w.z - w.s * w.hz + (w.s * (i + 0.5) * w.hz * 2) / 14;
        solid.add(
          i % 2 ? 0x9aa0b0 : 0x8a8fa0,
          w.x,
          h / 2 + 0.02,
          z,
          w.hx * 2,
          h,
          (w.hz * 2) / 14,
        );
      }
  for (const x of [-36.6, -29.4]) {
    const tilt = new T.Quaternion().setFromAxisAngle(
      new T.Vector3(1, 0, 0),
      -atan2(2.4, 9),
    );
    solid.add(RED, x, 2.1, 19.5, 0.12, 0.12, 9.4, tilt);
  }

  // ------------------------------------------------------- things in the street
  // Stone lanterns up the way to the shrine.
  for (const [x, z, y] of [
    [-38.6, 14.6, 0],
    [-27.4, 14.6, 0],
    [-36.4, 26, 2.4],
    [-29.6, 26, 2.4],
    [-36.4, 31, 2.4],
    [-29.6, 31, 2.4],
  ]) {
    street.put("stone", x, y, z);
    pools.add(0xffa050, x, y + 0.05, z, 2.6, 1, 2.6);
  }
  // Cherry trees.
  const petal = [0xffb7d2, 0xffa0c4, 0xffd0e2];
  for (const [x, z, y] of [
    [-45, 27, 2.4],
    [-45, 34, 2.4],
    [-24.6, 29, 2.4],
    [-24.6, 46, 2.4],
    [-52, 24, 0],
    [-52, 33, 0],
    [-52, 42, 0],
    [-43.2, 40.5, 2.4],
  ]) {
    street.put(
      "tree",
      x,
      y,
      z,
      x * 3 + z,
      0.95 + rnd() * 0.2,
      (x + z) & 1,
      ...petal,
    );
  }
  // Poles with a transformer, and slack wires from one to the next.
  const poles = [
    [10.4, 24],
    [10.4, 38],
    [10.4, 50.4],
    [20.4, 50.4],
    [38.6, 50.4],
    [50.4, 50.4],
    [50.4, 39],
    [50.4, 26],
    [50.4, 10.4],
    [38.6, 10.4],
    [20.4, 10.4],
  ];
  const pole = (x, z) => {
    // Its lamp hangs over the street.
    const far =
        abs(x) > 60 || abs(z) > 60
          ? 60.7
          : abs(x) > 48 || abs(z) > 48
            ? 50.4
            : 10.4,
      in_ = far === 10.4,
      yaw =
        abs(abs(x) - far) < 0.1
          ? x > 0 === in_
            ? -PI / 2
            : PI / 2
          : z > 0 === in_
            ? PI
            : 0;
    street.put("pole", x, 0, z, yaw);
    pools.add(0xffc27a, x, 0.05, z, 3.6, 1, 3.6);
  };
  const wire = (a, b) => {
    for (const o of [-0.7, 0, 0.7])
      for (let k = 0; k < 10; k++)
        for (const t of [k / 10, (k + 1) / 10])
          wires.push(
            a[0] + (b[0] - a[0]) * t + o * 0.7,
            8.5 - 4 * t * (1 - t) * (0.7 + abs(o) * 0.5),
            a[1] + (b[1] - a[1]) * t + o * 0.7,
          );
  };
  for (const [sx, sz, last] of [
    [1, 1, 11],
    [-1, 1, 6],
  ]) {
    const line = poles.slice(0, last).map(([x, z]) => [x * sx, z * sz]);
    line.forEach((q, i) => (pole(...q), i && wire(line[i - 1], q)));
  }
  for (const s of [-1, 1]) {
    const line = [
      [s * 10.4, -23.6],
      [s * 10.4, -10.4],
      [s * 28.6, -10.4],
      [s * 42.6, -10.4],
      [s * 50.4, -10.4],
    ];
    line.forEach((q, i) => (pole(...q), i && wire(line[i - 1], q)));
    const low = [
      [s * 10.4, -34],
      [s * 10.4, -50.4],
      [s * 29, -50.4],
      [s * 50.4, -50.4],
      [s * 50.4, -34],
    ];
    low.forEach((q, i) => (pole(...q), i && wire(low[i - 1], q)));
    wire(line[0], low[0]);
  }
  // Traffic lights on the four corners of the scramble.
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const x = a * 9.6,
        z = b * 9.6;
      // Two arms, one for each way.
      street.put(
        "traffic",
        x,
        0,
        z,
        b > 0 ? (a > 0 ? PI : -PI / 2) : a > 0 ? PI / 2 : 0,
      );
    }
  // Machines that sell cans all night, their backs against the wall.
  const BACKS = [
    ...poles.flatMap(([x, z]) => [
      [x, z],
      [-x, z],
      [x, -z],
      [-x, -z],
    ]),
  ];
  for (const { x, z, ox, oz } of MACHINES) {
    [-0.79, 0.79].forEach((o, k) =>
      street.put(
        "vend",
        x + oz * o,
        0,
        z + ox * o,
        atan2(ox, oz),
        1,
        [0xd8302c, 0x2f6fd8][k],
      ),
    );
    pools.add(0xbfe6ff, x + ox, 0.055, z + oz, 4.4, 1, 4.4);
    halos.add(0x9fd8ff, x + ox * 0.7, 1.6, z + oz * 0.7, 4.4, 3.2, 1);
  }
  // Bicycles and scooters against walls.
  for (const [i, [x, z, along]] of [
    [10.5, 43, 0],
    [10.5, 45.4, 0],
    [28.5, 10.5, 1],
    [44, 10.5, 1],
    [-10.5, 13, 0],
    [-10.5, 28.6, 0],
    [-46.5, -10.5, 1],
    [-10.5, -37, 0],
    [42, -10.5, 1],
    [10.5, -45.6, 0],
    [10.5, -48, 0],
  ].entries()) {
    street.put(
      i % 3 === 1 ? "scooter" : "bike",
      x,
      0,
      z,
      (along ? 0 : PI / 2) + 0.06,
      1,
      HUES[(rnd() * 8) | 0],
    );
  }
  // Strings of lanterns across Lantern Alley, over everybody's head.
  for (const [x0, z0, x1, z1] of [
    [21, 13, 25, 13],
    [21, 20, 25, 18.5],
    [21, 28, 25, 28],
    [21, 42, 25, 42],
    [34, 13, 38, 13],
    [34, 30, 38, 30],
    [34, 44, 38, 44],
    [13, 22, 13, 26],
    [28, 19, 28, 23],
    [28, 31, 28, 35],
    [14, 36, 14, 40],
  ])
    for (let k = 1; k < 5; k++) {
      const t = k / 5;
      const [x, y, z] = [
        x0 + (x1 - x0) * t,
        4.7 - 4 * t * (1 - t) * 0.5,
        z0 + (z1 - z0) * t,
      ];
      lantern(x, y - 0.3, z, k % 2 ? 0xff4a2c : 0xffc04a, 0.29);
    }
  for (let k = 0; k < 2; k++)
    for (const z of [16, 28, 42])
      pools.add(0xff6a3a, 23 + k * 13, 0.05, z, 4, 1, 5);

  // Along the kerbs of the two avenues, where nothing else is.
  const KERB = [
      "bins",
      "trough",
      "post",
      "bollard",
      "hydrant",
      "cabinet",
      "tree",
      "standing",
      "trough",
      "bollard",
      "cone",
    ],
    open = (x, z, r) =>
      !collide({ x, y: 0, z }, r).touch &&
      groundAt(x, z, 0.4) < 0.1 &&
      !PLACES.some((q) => hypot(q.at[0] - x, q.at[1] - z) < 5) &&
      !BACKS.some(([a, b]) => hypot(a - x, b - z) < 2.2);
  let turnOf = 0;
  for (const alongX of [0, 1])
    for (const s of [-1, 1])
      for (let u = -108; u <= 108; u += 5.4) {
        // Beyond the arches the avenues are the wards' own.
        if (abs(u) < 13 || abs(abs(u) - 57) < 5) continue;
        const [x, z] = alongX ? [u, s * 9.35] : [s * 9.35, u],
          what = KERB[turnOf++ % KERB.length];
        if (!open(x, z, 0.8)) continue;
        const yaw = alongX ? (s > 0 ? PI : 0) : s > 0 ? -PI / 2 : PI / 2,
          how =
            what === "trough"
              ? [0x8a92a0, [HOT, 0xffc23a, 0xffffff]]
              : what === "standing"
                ? [HUES[turnOf % 8]]
                : what === "tree"
                  ? [
                      turnOf & 1,
                      ...(u > 0 === !alongX
                        ? petal
                        : [0x4f9a58, 0x5fae62, 0x3f8450]),
                    ]
                  : [];
        street.put(what, x, 0, z, yaw, what === "tree" ? 0.82 : 1, ...how);
      }

  const tools = {
    street,
    over,
    lid: (b, tint) => lid(b, tint, true),
    eaves,
    leaves,
    halos,
    lantern,
    pole,
    wire,
    signs,
    shop,
    roofs,
    spill,
    facades: parts,
    fit,
    goodsOf: (key) => KEYS.indexOf(key),
  };
  const outer = wards(kit, tools);
  skyloop(kit, tools);
  spires(kit, tools);
  const pen = new Ground();
  roads(pen);
  streetside(tools, pen);
  const moving = DISTRICTS.map((layout) => {
    const look = LOOKS_OF[layout.id],
      [x0, x1, z0, z1] = layout.at,
      mine = (b) => b.x > x0 && b.x < x1 && b.z > z0 && b.z < z1;
    look.ground(pen);
    return look.dress(kit, tools, {
      layout,
      boxes: boxes.filter(mine),
      wedges: wedges.filter(mine),
      rails: rails.filter((r) =>
        mine({ x: (r.ax + r.bx) / 2, z: (r.az + r.bz) / 2 }),
      ),
    });
  }).filter(Boolean);
  paved(pen, scene);
  pen.mesh(scene); // its words

  // ------------------------------------------------------------------ meshes
  const ground = new T.Mesh(
      new T.PlaneGeometry(map.hole * 2, map.hole * 2).rotateX(-PI / 2),
      new T.MeshBasicMaterial({ map: streets() }),
    ),
    guv = ground.geometry.attributes.uv;
  for (let i = 0; i < guv.count; i++) guv.setY(i, 1 - guv.getY(i));
  ground.material.map.flipY = false;
  scene.add(ground);
  const store = flat(fronts());
  // Fog hides all there is on a wall from 330 metres on.
  const draw = (quads, material, reach = 340) =>
    sights.push(quads.squares(scene, material, reach));
  draw(nameplates, store, 240);
  draw(shop, afar(store.clone()));
  const walls = parts.mesh(scene, goods(), 0x2a3a78, 0xff9a6a);
  for (const k in over)
    if (over[k].p.length)
      draw(over[k], afar(flat((k in STYLES ? upper : moreUpper)(k))));
  const plan = roofPlan("#8a8a98");
  draw(roofs, flat(plan));
  draw(pale, flat(roofPlan("#dcdce4")));
  const words = hanging();
  draw(signs, flat(words, { fog: false }));
  const blink = flat(words, { fog: false });
  draw(flicker, blink);
  draw(big, flat(boards(), { fog: false }), 680);
  const fall = paint(
    8,
    64,
    (g) => {
      const k = g.createLinearGradient(0, 64, 0, 0);
      k.addColorStop(0, "#fff");
      k.addColorStop(0.25, "#777");
      k.addColorStop(1, "#000");
      g.fillStyle = k;
      g.fillRect(0, 0, 8, 64);
    },
    false,
  );
  draw(
    spill,
    glow({
      map: fall,
      opacity: 0.34,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    160,
  );
  const paper = sheer(new T.MeshBasicMaterial({ fog: false })),
    // Paper over hoops: a barrel with ribs, and one without for far off.
    globe = (n, sides) =>
      new T.LatheGeometry(
        [...Array(n + 1)].map((_, k) => {
          const t = k / n,
            r = 0.5 * Math.pow(sin(PI * (0.1 + t * 0.8)), 0.6);
          return new T.Vector2(r * (k % 2 || n < 9 ? 1 : 0.93), t - 0.5);
        }),
        sides,
      );
  sights.push(lamps.around(scene, paper, 150, globe(14, 12), globe(4, 6), 26));
  const leaf = sheer(
      new T.MeshStandardMaterial({
        flatShading: true,
        roughness: 1,
        emissive: 0x2a1420,
      }),
    ),
    tuft = new T.IcosahedronGeometry(0.5, 1);
  sights.push(
    leaves.around(scene, leaf, 190, tuft, new T.IcosahedronGeometry(0.5), 30),
    street.mesh(scene),
    walls,
  );
  sights.push(fit.mesh(scene));
  // Halos turn to the lens by themselves: points, one size for each.
  const at = [],
    tint = [],
    size = [];
  halos.m.forEach((m, i) => {
    const e = m.elements;
    at.push(e[12], e[13], e[14]);
    size.push(max(e[0], e[5]));
    tint.push(...halos.c[i].toArray());
  });
  const cloud = new T.BufferGeometry();
  cloud.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  cloud.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  cloud.setAttribute("wide", new T.Float32BufferAttribute(size, 1));
  const haze = new T.PointsMaterial({
    map: radial(),
    vertexColors: true,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    blending: T.AdditiveBlending,
    fog: false,
    size: 1,
  });
  haze.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float wide;")
      .replace("gl_PointSize = size;", "gl_PointSize = size * wide;");
  };
  scene.add(new T.Points(cloud, haze));
  const lines = new T.BufferGeometry();
  lines.setAttribute("position", new T.Float32BufferAttribute(wires, 3));
  scene.add(
    new T.LineSegments(lines, new T.LineBasicMaterial({ color: 0x0c0e1a })),
  );

  // Petals on the wind over Shrine Hill.
  const N = 260,
    seeds = [...Array(N)].map(() => [
      -56 + rnd() * 50,
      rnd() * 11,
      8 + rnd() * 46,
      rnd() * 7,
    ]),
    drift = new T.BufferGeometry(),
    where = new T.Float32BufferAttribute(new Float32Array(N * 3), 3);
  drift.setAttribute("position", where);
  const petals = new T.Points(
    drift,
    new T.PointsMaterial({ color: 0xffc4dc, size: 0.13 }),
  );
  petals.frustumCulled = false;
  scene.add(petals);
  // Steam from the bathhouse chimney and the noodle shop.
  const puffs = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshBasicMaterial({
      color: 0x9aa6c8,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
    }),
    16,
  );
  puffs.frustumCulled = false;
  scene.add(puffs);
  // A lit train on the line behind the wall.
  const train = new T.Group(),
    cars = new Cubes(),
    glass = new Cubes();
  for (let k = 0; k < 5; k++) {
    cars.add(0xd8e2ee, k * 11.2 - 22, 0, 0, 10.8, 3, 2.7);
    cars.add(0x2f9f6a, k * 11.2 - 22, -0.9, 0, 10.85, 0.5, 2.75);
    for (let q = 0; q < 6; q++)
      glass.add(0xfff0c0, k * 11.2 - 26 + q * 1.62, 0.35, 0, 1.25, 1, 2.78);
  }
  cars.mesh(train, new T.MeshStandardMaterial());
  glass.mesh(train, new T.MeshBasicMaterial());
  scene.add(train);
  for (const s of [-1, 1]) {
    solid.add(0x222a44, 0, 11.4, s * (LIMIT + 6), LIMIT * 2 + 94, 0.8, 3.6);
    for (let x = -LIMIT - 36; x <= LIMIT + 36; x += 16)
      solid.add(0x222a44, x, 5.6, s * (LIMIT + 6), 0.9, 11.2, 0.9);
  }
  const marks = new Signs(scene),
    turf = new Turf(scene, solid),
    people = new People(scene),
    capsules = new Capsules(scene),
    m = new T.Matrix4();
  return (clock, sim, eye) => {
    const p = sim?.player;
    people.update(clock, p, eye, sim?.script?.scene);
    if (sim?.script?.beaten) turf.show(sim.script.beaten);
    marks.update(clock, sim?.script?.town ? sim.script : null, eye);
    capsules.update(clock, sim?.script?.town ? sim.script : null, eye);
    outer(clock);
    for (const f of moving) f(clock, eye);
    for (const [i, [x, y, z, a]] of seeds.entries())
      where.setXYZ(
        i,
        x + sin(clock * 0.7 + a) * 1.6 + ((clock * 0.5 + a) % 4),
        (((y - clock * 0.75) % 11) + 11) % 11,
        z + cos(clock * 0.5 + a * 2) * 1.2,
      );
    where.needsUpdate = true;
    for (let i = 0; i < 16; i++) {
      const bath = i < 10,
        t = (clock * (bath ? 0.16 : 0.3) + i / (bath ? 10 : 6)) % 1,
        r = (bath ? 0.4 + t * 1.7 : 0.15 + t * 0.5) * sin(t * PI);
      m.makeScale(r, r, r).setPosition(
        (bath ? 18.7 : 11.4) + sin(i * 3 + t * 4) * 0.4 - t * (bath ? 2 : 0.3),
        (bath ? 15.2 : 6.6) + t * (bath ? 7 : 2.4),
        (bath ? -37.3 : 29) + cos(i * 5 + t * 3) * 0.4,
      );
      puffs.setMatrixAt(i, m);
    }
    puffs.instanceMatrix.needsUpdate = true;
    veils.forEach((v, i) => {
      v.material.opacity = 0.78 + 0.16 * sin(clock * 2.2 + i);
      v.material.map.offset.y = -clock * 0.12;
    });
    // A tube that is about to go.
    const f = sin(clock * 23) + sin(clock * 7.3);
    blink.color.setScalar(f > 1.35 ? 0.3 : 1);
    const way = LIMIT * 2 + 124,
      lap = (clock * 24) % (way * 2);
    train.position.set(
      lap < way ? lap - way / 2 : way * 1.5 - lap,
      13.4,
      (LIMIT + 6) * (lap < way ? 1 : -1),
    );
  };
}
// A sign floats over everything there is to do, and a ring of light lies where
// one has to stand for it. The next chapter's comes and goes with the story.
class Signs {
  constructor(scene) {
    this.scene = scene;
    this.all = new Map();
    this.ring = new T.RingGeometry(1.05, 1.3, 40).rotateX(-PI / 2);
  }
  make(q) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    drawSpot(c.getContext("2d"), q, 64, 64, 56);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    const sign = new T.Sprite(
        new T.SpriteMaterial({ map, transparent: true, fog: false }),
      ),
      ring = new T.Mesh(
        this.ring,
        glow({ color: new T.Color(colorOf(q)), opacity: 0.8, fog: false }),
      );
    this.scene.add(sign, ring);
    const s = { sign, ring };
    this.all.set(q.id, s);
    return s;
  }
  update(clock, town, eye) {
    for (const s of this.all.values()) s.sign.visible = s.ring.visible = false;
    if (!town || !eye) return;
    for (const q of town.places) {
      const { sign, ring } = this.all.get(q.id) || this.make(q),
        d = hypot(q.x - eye.x, q.y + SIGNS.high - eye.y, q.z - eye.z),
        big = q.act === "chapter" ? 1.35 : q.act === "vend" ? 0.7 : 1,
        see = min(1, (SIGNS.far - d) / 12, max(0.25, d / SIGNS.near));
      if (see <= 0) continue;
      sign.visible = ring.visible = true;
      sign.material.opacity = see;
      sign.position.set(
        q.x,
        q.y + SIGNS.high + 0.12 * sin(clock * 2 + q.x),
        q.z,
      );
      sign.scale.setScalar(max(SIGNS.size, d * SIGNS.grow) * big);
      const beat = 1 + 0.06 * sin(clock * 3 + q.z);
      ring.position.set(q.x, q.y + 0.07, q.z);
      ring.scale.set(beat * big, 1, beat * big);
    }
  }
}
const curtain = () =>
  paint(256, 256, (g) => {
    g.fillStyle = "#1a1a1a";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) {
      const y = rnd() * 256,
        k = (rnd() * 150) | 0;
      g.fillStyle = `rgb(${k},${k},${k})`;
      g.fillRect(rnd() * 256, y, 2 + rnd() * 3, 14 + rnd() * 60);
    }
  });

export const town = {
  here: HERE,
  neon: [GOLD, CYAN, HOT, VIOLET],
  sky: {
    background: 0x3a2f6a,
    fog: [0x5a4488, 70, 330],
    stops: [
      [-1, 0x2a2450],
      [0, 0xffa26e],
      [0.07, 0xf0709a],
      [0.18, 0x9a5cc0],
      [0.38, 0x4a4cb0],
      [0.7, 0x2a3488],
      [1, 0x1a2264],
    ],
    stars: 520,
    disc: {
      at: [-52, 128, 170],
      size: 17,
      color: "#fff6dc",
      spot: "rgba(200,190,170,.3)",
      halo: 0xaab8ff,
    },
  },
  light: [0xd8dcff, 0xffb48a, 2.5, 0xffe2c4, 2.1],
  ground: 0x151a30,
  bulb: 0xffe2a0,
  pool: 0xff9a4a,
  leaves: [0xffb7d2, 0xffa0c4],
  steel: 0x3a4464,
  deck: [0x3b4a64, 0x4c5a74],
  banks: [0x343c60, 0x3e4872],
  roofs: [0x5d6480, 0x6a5a68, 0x56707a, 0x6b6478],
  cable: 0xff9a3c,
  crates: [0xb8502e, 0x2f7f86, 0xc8932e, 0x44608a, 0x8a3a3a, 0x5f7a4a],
  ribs: () => ribs(),
  facades: () => ["tile", "plaster", "glass", "metal"].map(upper),
  ride: () =>
    paint(256, 64, (g) => {
      g.fillStyle = "#4a5068";
      g.fillRect(0, 0, 256, 64);
      g.fillStyle = "#7f86a2";
      g.fillRect(0, 0, 256, 6);
    }),
  ramp: () => roadUp("#474d68", "#ffbb19", "#19e3f2"),
  roof: () => roofPlan("#8a8a98"),
  board,
  signs: () => paint(4, 4, () => {}, false),
  floor: outskirts,
  scenery,
};
