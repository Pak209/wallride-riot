// The pictures on the billboards of Kagari: 29 of them for firms that do not
// exist, painted into one sheet. Used by fittings.js alone.
import { FONT, paint } from "./paint.js";
import { JA, kana, say } from "./town-parts.js";
const { sin, cos, PI, min } = Math;

const S = 2048,
  WIDE = [682, 341],
  SQUARE = [341, 341],
  TALL = [256, 683],
  SMALL = [256, 85];
// Where each one lies on the sheet: name, x, y, w, h in dots.
const CELLS = {};
const lay = (names, [w, h], x0, y0, across) =>
  names.forEach((n, i) => {
    CELLS[n] = [x0 + (i % across) * w, y0 + ((i / across) | 0) * h, w, h];
  });
export const WIDES = [
  "donburi",
  "flyingfish",
  "catbank",
  "festival",
  "soda",
  "orbit",
  "radio",
  "lasttrain",
  "wheels",
];
export const SQUARES = ["moon", "owl", "kiwi", "volt", "comic", "peach"];
export const TALLS = ["gardener", "visor", "lips", "lemon", "carp", "noodles"];
export const SMALLS = [
  "sing",
  "teeth",
  "fortune",
  "tiles",
  "talk",
  "drinks",
  "yoga",
  "backs",
  "comics",
  "drugs",
  "park",
  "hotel",
  "hair",
  "pawn",
  "club",
  "cats",
];
lay(WIDES, WIDE, 0, 0, 3);
lay(SQUARES, SQUARE, 0, 1023, 6);
lay(TALLS, TALL, 0, 1365, 6);
lay(SMALLS, SMALL, 1536, 1365, 2);
// As `sheet` in town-parts.js wants it. A hair less than the cell, so that
// nothing of the one beside it shows.
export const artUv = (name) => {
  const [x, y, w, h] = CELLS[name];
  return [(x + 2) / S, 1 - (y + h - 2) / S, (w - 4) / S, (h - 4) / S];
};
// Width by height.
export const shapeOf = (name) => CELLS[name][2] / CELLS[name][3];

// ------------------------------------------------------------------- tools
let g;
const fill = (c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h)),
  grad = (x, y, w, h, list, across = false) => {
    const k = g.createLinearGradient(
      x,
      y,
      across ? x + w : x,
      across ? y : y + h,
    );
    list.forEach((c, i) => k.addColorStop(i / (list.length - 1), c));
    fill(k, x, y, w, h);
  },
  disc = (c, x, y, r, q = r) => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, r, q, 0, 0, 7);
    g.fill();
  },
  ring = (c, x, y, r, t) => {
    g.strokeStyle = c;
    g.lineWidth = t;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.stroke();
  },
  shape = (c, ...p) => {
    g.fillStyle = c;
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.fill();
  },
  // A soft shape: from corner to corner by way of the middles of its sides.
  soft = (c, ...p) => {
    g.fillStyle = c;
    g.beginPath();
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    g.moveTo(...mid(p.at(-1), p[0]));
    p.forEach((q, i) =>
      g.quadraticCurveTo(...q, ...mid(q, p[(i + 1) % p.length])),
    );
    g.fill();
  },
  rays = (c, x, y, r, n, turn = 0) => {
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * PI * 2,
        b = a + PI / n;
      shape(
        c,
        [x, y],
        [x + cos(a) * r, y + sin(a) * r],
        [x + cos(b) * r, y + sin(b) * r],
      );
    }
  },
  // Lettering: `s` in dots. `edge`: a dark line round it.
  text = (
    s,
    x,
    y,
    size,
    color,
    { align = "left", wide, edge, ja, tilt } = {},
  ) => {
    g.save();
    g.translate(x, y);
    if (tilt) g.rotate(tilt);
    g.font = ja ? `900 ${size}px ${JA}` : `italic 900 ${size}px ${FONT}`;
    g.textAlign = align;
    g.textBaseline = "middle";
    g.lineJoin = "round";
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = size * 0.17;
      g.strokeText(s, 0, 0, wide);
    }
    g.fillStyle = color;
    g.fillText(s, 0, 0, wide);
    g.restore();
  },
  two = (ja, en, x, y, size, color, o = {}) =>
    text(say(ja, en), x, y, size, color, { ...o, ja: kana() }),
  // Letters under each other.
  down = (ja, en, x, y, size, color, tall) => {
    if (!kana()) {
      text(en, x, y + tall / 2, size, color, {
        align: "center",
        wide: tall,
        tilt: PI / 2,
      });
      return;
    }
    const list = [...ja],
      step = min(size * 1.08, tall / list.length);
    list.forEach((c, i) =>
      c === "ー"
        ? fill(
            color,
            x - size * 0.06,
            y + step * (i + 0.16),
            size * 0.12,
            step * 0.68,
          )
        : text(c, x, y + step * (i + 0.5), size, color, {
            align: "center",
            ja: true,
          }),
    );
  };

// Somebody looks out of a poster: `s` is half the height of the head.
function face(x, y, s, { skin, dark, hair, shine, eye, wear, tone }) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  // Hair behind, neck and shoulders.
  soft(
    hair,
    [-0.95, -0.9],
    [0.95, -0.9],
    [1.1, 0.5],
    [0.8, 1.5],
    [-0.8, 1.5],
    [-1.1, 0.5],
  );
  soft(
    tone,
    [-0.5, 1.05],
    [0.5, 1.05],
    [1.5, 1.5],
    [1.9, 2.8],
    [-1.9, 2.8],
    [-1.5, 1.5],
  );
  shape(dark, [-0.22, 0.6], [0.22, 0.6], [0.3, 1.3], [0, 1.55], [-0.3, 1.3]);
  // The face, in the shade of its fringe.
  g.beginPath();
  g.moveTo(-0.64, -0.5);
  g.bezierCurveTo(-0.7, 0.3, -0.52, 0.62, -0.06, 0.93);
  g.quadraticCurveTo(0, 0.97, 0.06, 0.93);
  g.bezierCurveTo(0.52, 0.62, 0.7, 0.3, 0.64, -0.5);
  g.closePath();
  g.fillStyle = skin;
  g.fill();
  g.save();
  g.clip();
  soft(
    dark,
    [-0.9, -0.9],
    [0.9, -0.9],
    [0.8, -0.02],
    [0.3, 0.02],
    [0, -0.14],
    [-0.4, 0.03],
    [-0.8, -0.02],
  );
  shape(dark, [0.42, 0.2], [0.8, 0], [0.8, 1], [0.1, 1]);
  g.restore();
  if (wear !== "visor")
    for (const e of [-1, 1]) {
      const a = e * 0.3;
      soft(
        "#ffffff",
        [a - 0.21, 0.06],
        [a + 0.21, 0.06],
        [a + 0.18, 0.36],
        [a - 0.18, 0.36],
      );
      disc(eye, a, 0.2, 0.105, 0.145);
      disc("#14101c", a, 0.19, 0.05, 0.08);
      disc("#ffffff", a - 0.045, 0.13, 0.04);
      g.strokeStyle = "#1a1220";
      g.lineCap = "round";
      g.lineWidth = 0.055;
      g.beginPath();
      g.moveTo(a - e * 0.17, 0.11);
      g.quadraticCurveTo(a, -0.03, a + e * 0.22, 0.1);
      g.stroke();
      g.lineWidth = 0.03;
      g.beginPath();
      g.moveTo(a - e * 0.16, -0.12);
      g.lineTo(a + e * 0.18, -0.14);
      g.stroke();
    }
  g.strokeStyle = "#a8404a";
  g.lineWidth = 0.035;
  g.beginPath();
  g.moveTo(-0.12, 0.64);
  g.quadraticCurveTo(0.02, 0.72, 0.15, 0.61);
  g.stroke();
  shape(dark, [0, 0.36], [0.05, 0.48], [-0.02, 0.48]);
  // The fringe, in locks, with a band of light on it.
  const lock = (...p) => shape(hair, ...p);
  soft(
    hair,
    [-0.8, -1.05],
    [0.8, -1.05],
    [0.86, -0.4],
    [0, -0.5],
    [-0.86, -0.4],
  );
  for (const [a, b, tip, low] of [
    [-0.84, -0.44, -0.72, 0.5],
    [-0.62, -0.2, -0.42, 0.04],
    [-0.3, 0.16, -0.06, 0.02],
    [0.06, 0.5, 0.26, 0.08],
    [0.42, 0.84, 0.74, 0.56],
  ])
    lock([a, -0.66], [b, -0.66], [b - 0.02, -0.34], [tip, low], [a, -0.3]);
  g.strokeStyle = shine;
  g.lineWidth = 0.07;
  g.beginPath();
  g.arc(0, 0.1, 0.82, PI * 1.24, PI * 1.7);
  g.stroke();
  if (wear === "phones") {
    g.strokeStyle = "#f6f2ea";
    g.lineWidth = 0.13;
    g.beginPath();
    g.arc(0, -0.02, 0.95, PI * 1.02, PI * 1.98);
    g.stroke();
    for (const e of [-1, 1]) {
      soft(
        "#f6f2ea",
        [e * 0.78, -0.2],
        [e * 1.14, -0.2],
        [e * 1.14, 0.44],
        [e * 0.78, 0.44],
      );
      disc("#ff4f6a", e * 1.0, 0.12, 0.1, 0.17);
    }
  } else if (wear === "visor") {
    shape(
      "#14101c",
      [-0.78, -0.06],
      [0.78, -0.06],
      [0.7, 0.36],
      [0.16, 0.42],
      [0, 0.32],
      [-0.16, 0.42],
      [-0.7, 0.36],
    );
    const k = g.createLinearGradient(-0.7, 0, 0.7, 0.4);
    k.addColorStop(0, "#19e3f2");
    k.addColorStop(0.5, "#8a6aff");
    k.addColorStop(1, "#ff4fae");
    shape(
      k,
      [-0.7, 0],
      [0.7, 0],
      [0.63, 0.3],
      [0.17, 0.35],
      [0, 0.25],
      [-0.17, 0.35],
      [-0.63, 0.3],
    );
    shape(
      "rgba(255,255,255,.75)",
      [-0.56, 0.03],
      [-0.3, 0.03],
      [-0.46, 0.28],
      [-0.6, 0.25],
    );
  }
  g.restore();
}
const city = (c, w, y, h, n, k = 1) => {
  for (let i = 0; i < n; i++) {
    const t = ((i * 37 * k) % 11) / 11,
      b = w / n;
    fill(c, i * b, y - h * (0.35 + 0.65 * t), b * 0.86, h * 2);
  }
};
const bowl = (x, y, r, a, b) => {
  g.fillStyle = a;
  g.beginPath();
  g.arc(x, y, r, 0, PI);
  g.fill();
  fill(a, x - r * 0.42, y + r * 0.9, r * 0.84, r * 0.2);
  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, PI);
  g.clip();
  for (let i = -5; i < 6; i++) {
    ring(b, x + i * r * 0.24, y + r * 0.24, r * 0.085, r * 0.045);
  }
  fill(b, x - r, y + r * 0.42, r * 2, r * 0.06);
  g.restore();
};

// ---------------------------------------------------------------- pictures
// Each is drawn from 0, 0 to w, h.
const ART = {
  donburi(w, h) {
    fill("#c81e1c", 0, 0, w, h);
    rays("#e8402a", 455, 190, 620, 16, 0.1);
    disc("#ffc23a", 455, 165, 148);
    disc("#f6e8c8", 455, 196, 150, 38);
    disc("#b8641e", 455, 196, 136, 31);
    for (let i = 0; i < 7; i++) ring("#ffdf8a", 370 + i * 20, 196, 22, 5);
    disc("#fffaf0", 530, 180, 36, 24);
    disc("#ff9a1a", 530, 178, 18, 13);
    disc("#fffaf0", 400, 176, 28, 19);
    ring("#ff6a94", 400, 176, 10, 5);
    shape("#3f8a4c", [440, 110], [486, 96], [494, 186], [450, 190]);
    bowl(455, 200, 150, "#1c2a5a", "#f6e8c8");
    g.save();
    g.translate(600, 40);
    g.rotate(0.62);
    fill("#3a1a14", 0, 0, 11, 230);
    fill("#3a1a14", 24, -6, 11, 230);
    g.restore();
    two("丼王", "BOWL", 26, 96, 122, "#fffaf0", { edge: "#5a0c10", wide: 260 });
    text("DONBURI KING", 26, 206, 62, "#ffd25a", {
      edge: "#5a0c10",
      wide: 270,
    });
    fill("#fffaf0", 26, 262, 236, 50);
    text("LARGE FOR SMALL", 38, 289, 32, "#c81e1c", { wide: 212 });
  },
  flyingfish(w, h) {
    grad(0, 0, w, h, ["#0f8fc0", "#5ad0e0", "#fff0c8"]);
    disc("#ffffff", 560, 120, 76);
    disc("#ffe9a0", 560, 120, 64);
    for (const [x, y, k] of [
      [90, 70, 1],
      [380, 44, 0.7],
      [650, 220, 0.9],
    ])
      for (const [a, b, r] of [
        [0, 0, 30],
        [34, 8, 24],
        [-34, 10, 22],
      ])
        disc(
          "rgba(255,255,255,.85)",
          x + a * k,
          y + b * k,
          r * k * 1.3,
          r * k * 0.62,
        );
    for (let r = 0; r < 3; r++)
      for (let i = -1; i < 12; i++)
        for (let q = 4; q > 0; q--)
          disc(
            q % 2 ? ["#1f6fb0", "#175a98", "#0f447c"][r] : "#d8f4ff",
            i * 66 + (r % 2) * 33,
            300 + r * 24,
            q * 10,
          );
    // The fish: a long body, a wing like a fan, a forked tail.
    g.save();
    g.translate(390, 168);
    g.rotate(-0.24);
    shape(
      "#f4faff",
      [-10, -8],
      [-110, -130],
      [-20, -120],
      [40, -104],
      [86, -60],
      [70, -4],
    );
    for (let i = 0; i < 6; i++)
      shape(
        "rgba(20,90,160,.28)",
        [30, -4],
        [-100 + i * 32, -126 + i * 9],
        [-92 + i * 32, -124 + i * 9],
      );
    soft(
      "#12346a",
      [-190, 0],
      [-60, -46],
      [90, -34],
      [180, 2],
      [90, 34],
      [-60, 34],
    );
    soft(
      "#e8f6ff",
      [-150, 10],
      [-40, 8],
      [90, 6],
      [170, 8],
      [80, 32],
      [-60, 32],
    );
    shape("#12346a", [-160, 0], [-236, -62], [-206, 0], [-246, 54]);
    disc("#ffffff", 136, -6, 13);
    disc("#101828", 139, -6, 7);
    g.restore();
    text("TOBIUO", 28, 226, 108, "#ffffff", { edge: "#0f447c", wide: 330 });
    two(
      "空の島へ、ひととび",
      "ONE LEAP TO THE ISLANDS",
      30,
      296,
      34,
      "#ffffff",
      {
        edge: "#0f447c",
        wide: 380,
      },
    );
  },
  catbank(w, h) {
    fill("#ffc81e", 0, 0, w, h);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 15; x++)
        disc("#ffb400", x * 48 + (y % 2) * 24, y * 46, 8);
    // A very large cat looks over the lower edge.
    shape("#1a1620", [60, 210], [88, 64], [190, 138]);
    shape("#1a1620", [380, 210], [352, 64], [250, 138]);
    shape("#ff8a9a", [92, 170], [102, 100], [150, 138]);
    shape("#ff8a9a", [348, 170], [338, 100], [290, 138]);
    disc("#1a1620", 220, 262, 178, 150);
    for (const s of [-1, 1]) {
      disc("#c8ff5a", 220 + s * 76, 222, 46, 42);
      disc("#101018", 220 + s * 76, 222, 13, 38);
      disc("#ffffff", 232 + s * 76, 204, 9);
      for (const a of [-16, 6, 28])
        shape(
          "#fffaf0",
          [220 + s * 70, 290 + a * 0.3],
          [220 + s * 216, 272 + a],
          [220 + s * 216, 276 + a],
        );
      soft(
        "#fffaf0",
        [220 + s * 150 - 46, 300],
        [220 + s * 150 + 46, 300],
        [220 + s * 150 + 52, 360],
        [220 + s * 150 - 52, 360],
      );
    }
    shape("#ff8a9a", [204, 268], [236, 268], [220, 286]);
    text("NEKOMARU", 400, 92, 86, "#1a1620", { wide: 262 });
    two("ねこまる銀行", "THE SAVINGS BANK", 402, 164, 42, "#1a1620", {
      wide: 258,
    });
    fill("#d8302c", 402, 206, 250, 58);
    two("貯めて、寝る。", "SAVE. NAP. REPEAT.", 416, 237, 34, "#fffaf0", {
      wide: 224,
    });
  },
  festival(w, h) {
    grad(0, 0, w, h, ["#1a0c3a", "#6a1a8a", "#ff4f7a"]);
    // Two towers of loudspeakers and hands in the air.
    for (const s of [0, 1]) {
      const x = s ? 540 : 20;
      fill("#120a20", x, 40, 124, 320);
      for (let k = 0; k < 3; k++) {
        disc("#3a2a5a", x + 62, 92 + k * 100, 46);
        disc("#120a20", x + 62, 92 + k * 100, 35);
        ring(k % 2 ? "#19e3f2" : "#ff4fae", x + 62, 92 + k * 100, 24, 7);
        disc("#f6f2ea", x + 62, 92 + k * 100, 9);
      }
    }
    for (let i = 0; i < 15; i++) {
      const x = 150 + i * 28,
        y = 300 - ((i * 29) % 46);
      soft("#120a20", [x - 9, y], [x + 9, y], [x + 11, 360], [x - 11, 360]);
      for (let f = -2; f < 3; f++)
        shape(
          "#120a20",
          [x + f * 4 - 3, y + 8],
          [x + f * 7 - 2, y - 20 + Math.abs(f) * 5],
          [x + f * 7 + 3, y - 20 + Math.abs(f) * 5],
          [x + f * 4 + 3, y + 8],
        );
    }
    text("NOISE", 341, 104, 122, "#ffffff", {
      align: "center",
      edge: "#1a0c3a",
      wide: 370,
    });
    text("GARDEN", 341, 198, 108, "#19e3f2", {
      align: "center",
      edge: "#1a0c3a",
      wide: 370,
    });
  },
  soda(w, h) {
    grad(0, 0, w, h, ["#ff7a1a", "#ff3a6a"], true);
    for (let i = 0; i < 46; i++)
      ring(
        "rgba(255,255,255,.6)",
        (i * 97) % w,
        (i * 61) % h,
        5 + ((i * 7) % 20),
        4,
      );
    g.save();
    g.translate(486, 176);
    g.rotate(0.24);
    grad(
      -76,
      -140,
      152,
      290,
      ["#0f9a8a", "#3ae0c0", "#eafff8", "#2ac8a8", "#0a7a70"],
      true,
    );
    fill("#d8dee8", -66, -156, 132, 20);
    fill("#eef2f8", -72, -140, 144, 8);
    fill("#d8dee8", -70, 146, 140, 14);
    disc("#ffe03a", 0, -10, 62);
    text("SHUWA", 0, -8, 52, "#d8281c", {
      align: "center",
      wide: 130,
      tilt: -0.1,
    });
    for (const [x, y] of [
      [-50, 60],
      [36, 84],
      [-20, 108],
      [50, -96],
      [-44, -100],
    ])
      disc("rgba(255,255,255,.9)", x, y, 9, 12);
    g.restore();
    for (const [x, y, r] of [
      [380, 70, 26],
      [352, 120, 15],
      [610, 290, 24],
      [376, 262, 18],
    ])
      disc("#fff4e0", x, y, r, r * 1.2);
    two("シュワッ！", "FIZZ!", 24, 108, 104, "#fffaf0", {
      edge: "#a81a3a",
      wide: 330,
    });
    text("WAKES THE TONGUE", 28, 214, 50, "#fff0a0", {
      edge: "#a81a3a",
      wide: 300,
    });
    text("SHUWA SODA", 28, 280, 44, "#fffaf0", { wide: 260 });
  },
  orbit(w, h) {
    grad(0, 0, w, h, ["#04061c", "#141a5a", "#3a1a7a"]);
    for (let i = 0; i < 90; i++)
      fill(
        "rgba(255,255,255,.8)",
        (i * 131) % w,
        (i * 77) % h,
        1 + (i % 3),
        1 + (i % 3),
      );
    const k = g.createRadialGradient(440, 120, 10, 480, 170, 160);
    k.addColorStop(0, "#ffe9b0");
    k.addColorStop(0.5, "#ff6a8a");
    k.addColorStop(1, "#4a1a9a");
    g.save();
    g.translate(480, 170);
    g.rotate(-0.34);
    for (const [r, c, t] of [
      [210, "#19e3f2", 14],
      [184, "#fff4d0", 7],
      [234, "#ff4fae", 5],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = t;
      g.beginPath();
      g.ellipse(0, 0, r, r * 0.24, 0, PI, PI * 2);
      g.stroke();
    }
    g.restore();
    disc(k, 480, 170, 118);
    g.save();
    g.translate(480, 170);
    g.rotate(-0.34);
    for (const [r, c, t] of [
      [210, "#19e3f2", 14],
      [184, "#fff4d0", 7],
      [234, "#ff4fae", 5],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = t;
      g.beginPath();
      g.ellipse(0, 0, r, r * 0.24, 0, 0, PI);
      g.stroke();
    }
    g.restore();
    text("ORBITA", 28, 120, 104, "#ffffff", { wide: 260 });
    text("NINE", 28, 208, 76, "#19e3f2", { wide: 240 });
    two("宇宙まで、圏内。", "SIGNAL TO THE STARS", 30, 290, 34, "#ffe9b0", {
      wide: 320,
    });
  },
  radio(w, h) {
    grad(0, 0, w, h, ["#0fb4a8", "#8af0c8"], true);
    rays("rgba(255,255,255,.22)", 500, 190, 640, 18);
    for (let i = 0; i < 4; i++)
      ring("rgba(255,255,255,.55)", 500, 190, 150 + i * 46, 9);
    face(500, 186, 138, {
      skin: "#ffe0c8",
      dark: "#f0a890",
      hair: "#e8406a",
      shine: "#ffb0c0",
      eye: "#1f8f8a",
      wear: "phones",
      tone: "#ffc81e",
    });
    text("KOTO", 26, 96, 132, "#ffffff", { edge: "#0a4a5a", wide: 310 });
    text("81.9 FM", 30, 200, 82, "#ffe03a", { edge: "#0a4a5a", wide: 290 });
    fill("#0a4a5a", 28, 262, 290, 50);
    two("夜どおし、いい音", "GOOD SOUND ALL NIGHT", 40, 288, 32, "#ffffff", {
      wide: 266,
    });
  },
  lasttrain(w, h) {
    grad(0, 0, w, h, ["#1f2a6a", "#a84a9a", "#ff8a5a", "#ffd88a"]);
    disc("#fff4d0", 470, 226, 82);
    city("#7a3a86", w, 270, 110, 22, 3);
    city("#3a2060", w, 320, 110, 16, 5);
    // A train on its viaduct, its windows lit.
    fill("#160e2c", 0, 262, w, 14);
    for (let x = 20; x < w; x += 88) fill("#160e2c", x, 270, 16, 90);
    shape(
      "#160e2c",
      [190, 262],
      [190, 214],
      [640, 214],
      [668, 240],
      [668, 262],
    );
    for (let i = 0; i < 12; i++) fill("#ffe9a0", 202 + i * 35, 224, 24, 17);
    // Two who will not make it.
    for (const [x, c] of [
      [70, 1],
      [134, 0.86],
    ]) {
      const q = (a, b) => [x + a * c, 262 - b * c];
      disc("#160e2c", ...q(6, 92), 12 * c);
      shape("#160e2c", q(-8, 80), q(12, 82), q(8, 42), q(-12, 42));
      shape(
        "#160e2c",
        q(8, 46),
        q(30, 24),
        q(42, 4),
        q(30, 0),
        q(20, 18),
        q(-6, 38),
      );
      shape(
        "#160e2c",
        q(-10, 46),
        q(0, 40),
        q(-22, 20),
        q(-44, 24),
        q(-46, 14),
        q(-18, 10),
      );
      shape(
        "#160e2c",
        q(6, 80),
        q(30, 62),
        q(38, 76),
        q(44, 72),
        q(32, 50),
        q(6, 66),
      );
      shape(
        "#160e2c",
        q(-4, 80),
        q(-30, 66),
        q(-36, 48),
        q(-28, 46),
        q(-22, 58),
        q(0, 66),
      );
    }
    text("LAST TRAIN TO SUMMER", 341, 62, 72, "#ffffff", {
      align: "center",
      edge: "#1f1a4a",
      wide: 630,
    });
    two("夏ゆき最終電車", "IN EVERY THEATRE", 341, 126, 38, "#ffe9a0", {
      align: "center",
      wide: 420,
    });
  },
  wheels(w, h) {
    fill("#c8f02a", 0, 0, w, h);
    shape("#101014", [0, 341], [250, 0], [470, 0], [220, 341]);
    for (let i = 0; i < 9; i++)
      shape(
        "#ffffff",
        [0, 30 + i * 36],
        [430 - i * 14, 26 + i * 36],
        [430 - i * 14, 31 + i * 36],
        [0, 38 + i * 36],
      );
    disc("#101014", 500, 172, 158);
    disc("#ff5a1a", 500, 172, 146);
    disc("#ff8a3a", 490, 160, 118);
    disc("#101014", 500, 172, 72);
    disc("#e8ecf4", 500, 172, 58);
    for (let i = 0; i < 6; i++)
      disc("#101014", 500 + cos(i * 1.047) * 38, 172 + sin(i * 1.047) * 38, 10);
    disc("#101014", 500, 172, 17);
    text("GRIT", 24, 116, 168, "#101014", { edge: "#ffffff", wide: 330 });
    text("78A WHEELS", 30, 236, 72, "#ff4a1a", { edge: "#ffffff", wide: 300 });
    two("道をつかめ", "HOLD THE ROAD", 32, 304, 36, "#101014", {
      edge: "#c8f02a",
      wide: 280,
    });
  },
  // ------------------------------------------------------------ square ones
  moon(w, h) {
    fill("#12203e", 0, 0, w, h);
    ring("#e8c87a", 170, 140, 104, 6);
    disc("#f6e2a0", 170, 140, 88);
    disc("#12203e", 206, 122, 74);
    shape("#f6f0e0", [112, 150], [226, 150], [214, 204], [126, 204]);
    ring("#f6f0e0", 232, 172, 18, 8);
    two("半月珈琲", "HALF MOON", 170, 272, 58, "#f6e2a0", {
      align: "center",
      wide: 300,
    });
    text("COFFEE TILL DAWN", 170, 318, 28, "#ffffff", {
      align: "center",
      wide: 280,
    });
  },
  owl(w, h) {
    fill("#f2efe6", 0, 0, w, h);
    shape(
      "#7a3a1a",
      [60, 30],
      [124, 76],
      [216, 76],
      [280, 30],
      [272, 230],
      [170, 262],
      [68, 230],
    );
    for (const x of [112, 228]) {
      disc("#ffffff", x, 130, 60);
      ring("#101014", x, 130, 60, 15);
      disc("#ffb01a", x, 130, 32);
      disc("#101014", x, 130, 17);
      disc("#ffffff", x - 10, 118, 8);
    }
    fill("#101014", 158, 124, 24, 11);
    shape("#ffb01a", [154, 160], [186, 160], [170, 196]);
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 5 - r; i++)
        disc("#a85a2a", 118 + r * 13 + i * 26, 212 + r * 20, 13, 9);
    two("ふくろう眼鏡", "OWL OPTICS", 170, 302, 48, "#101014", {
      align: "center",
      wide: 310,
    });
  },
  kiwi(w, h) {
    fill("#ffffff", 0, 0, w, h);
    disc("#6a4a2a", 170, 150, 142);
    disc("#9ad02a", 170, 150, 130);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * PI * 2;
      g.strokeStyle = "#c8ec6a";
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(170 + cos(a) * 40, 150 + sin(a) * 40);
      g.lineTo(170 + cos(a) * 118, 150 + sin(a) * 118);
      g.stroke();
      disc("#1a1a14", 170 + cos(a + 0.14) * 62, 150 + sin(a + 0.14) * 62, 5, 7);
    }
    disc("#f4f8d0", 170, 150, 36, 30);
    fill("#3f8a1a", 0, 262, w, 80);
    text("KIWI KIWI", 170, 304, 72, "#ffffff", { align: "center", wide: 300 });
  },
  volt(w, h) {
    fill("#101018", 0, 0, w, h);
    rays("#1f1a3a", 170, 170, 300, 12);
    shape(
      "#ffe01a",
      [206, 20],
      [84, 190],
      [160, 190],
      [126, 322],
      [262, 132],
      [182, 132],
    );
    shape("#ffffff", [196, 46], [112, 176], [136, 176]);
    two("ビリ", "ZAP", 70, 60, 72, "#19e3f2", {
      align: "center",
      wide: 120,
      tilt: -0.2,
    });
    text("BIRI-BIRI", 236, 296, 52, "#ffffff", { align: "center", wide: 190 });
  },
  comic(w, h) {
    fill("#ff4fae", 0, 0, w, h);
    for (let y = 0; y < 14; y++)
      for (let x = 0; x < 14; x++)
        disc("#ff7ac4", x * 26 + (y % 2) * 13, y * 26, 7);
    const p = [];
    for (let i = 0; i < 28; i++) {
      const r = i % 2 ? 108 : 158,
        a = (i / 28) * PI * 2;
      p.push([170 + cos(a) * r, 160 + sin(a) * r * 0.9]);
    }
    shape("#14101c", ...p.map(([x, y]) => [x + 8, y + 9]));
    shape("#ffffff", ...p);
    two("漫画", "POW!", 170, 142, 96, "#14101c", {
      align: "center",
      wide: 200,
    });
    text("24 HOURS", 170, 216, 44, "#d8302c", { align: "center", wide: 170 });
    text("COMIC CAVE", 170, 318, 40, "#ffffff", {
      align: "center",
      edge: "#14101c",
      wide: 300,
    });
  },
  peach(w, h) {
    grad(0, 0, w, h, ["#ffe4ec", "#ffb0c4"]);
    fill("#7a4a2a", 164, 16, 11, 48);
    soft("#5aa84a", [172, 44], [214, 4], [290, 22], [236, 66]);
    soft("#3f8a4c", [164, 48], [120, 10], [56, 34], [108, 68]);
    // Not quite round, with its seam on one side.
    soft(
      "#ff8aa4",
      [36, 60],
      [170, 30],
      [304, 60],
      [300, 236],
      [170, 276],
      [40, 236],
    );
    soft("#ffb4a0", [190, 60], [300, 70], [292, 226], [190, 262], [250, 160]);
    soft("#ffd4dc", [74, 84], [126, 70], [104, 136], [70, 156]);
    g.strokeStyle = "#e85a7e";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(168, 58);
    g.quadraticCurveTo(262, 130, 196, 236);
    g.stroke();
    text("MOMO", 170, 288, 78, "#c8284e", { align: "center", wide: 240 });
  },
  // -------------------------------------------------------------- tall ones
  gardener(w, h) {
    grad(0, 0, w, h, ["#06122e", "#1f4a7a", "#3a9a8a"]);
    disc("#fff4d0", 128, 210, 104);
    disc("#ffe08a", 128, 210, 92);
    for (let i = 0; i < 60; i++)
      fill("rgba(255,255,255,.35)", (i * 53) % w, (i * 97) % h, 2, 22);
    // An umbrella, a long coat, a can for the flowers.
    g.fillStyle = "#c81e3a";
    g.beginPath();
    g.arc(132, 258, 78, PI, 0);
    for (let i = 0; i < 4; i++) g.arc(190.5 - i * 39, 258, 19.5, 0, PI, true);
    g.fill();
    fill("#0a0e1c", 130, 182, 5, 240);
    disc("#0a0e1c", 124, 300, 22, 25);
    shape("#0a0e1c", [102, 322], [146, 322], [176, 500], [74, 500]);
    shape("#0a0e1c", [92, 496], [116, 496], [114, 560], [92, 560]);
    shape("#0a0e1c", [134, 496], [158, 496], [156, 560], [136, 560]);
    shape("#0a0e1c", [140, 338], [196, 410], [188, 418], [136, 372]);
    shape("#8ae0d0", [180, 410], [220, 410], [214, 446], [186, 446]);
    for (let i = 0; i < 30; i++) {
      const x = (i * 41) % w,
        y = 540 + ((i * 23) % 60);
      fill("#1a5a3a", x - 2, y, 4, 90);
      for (let a = 0; a < 5; a++)
        disc(
          ["#ffb0d0", "#ffe9a0", "#8ae8ff"][i % 3],
          x + cos(a * 1.26) * 9,
          y + sin(a * 1.26) * 9,
          7,
        );
      disc("#ff8a1a", x, y, 5);
    }
    text("THE MIDNIGHT", 128, 46, 44, "#ffffff", {
      align: "center",
      wide: 232,
    });
    text("GARDENER", 128, 92, 60, "#ffd25a", { align: "center", wide: 236 });
    fill("rgba(6,18,46,.8)", 0, 632, w, 51);
    two("真夜中の庭師", "ONLY IN THE DARK", 128, 658, 34, "#ffffff", {
      align: "center",
      wide: 230,
    });
  },
  visor(w, h) {
    grad(0, 0, w, h, ["#ffd21a", "#ff5a2a"]);
    for (let i = 0; i < 9; i++)
      shape(
        "rgba(255,255,255,.2)",
        [0, i * 90],
        [w, i * 90 - 120],
        [w, i * 90 - 84],
        [0, i * 90 + 36],
      );
    face(128, 250, 112, {
      skin: "#e8b08a",
      dark: "#b87050",
      hair: "#1f2a5a",
      shine: "#5a7ad8",
      eye: "#3a2a1a",
      wear: "visor",
      tone: "#101018",
    });
    fill("#101018", 0, 440, w, 243);
    text("KAZE", 128, 502, 112, "#ffffff", { align: "center", wide: 230 });
    text("EYEWEAR", 128, 576, 54, "#ffd21a", { align: "center", wide: 220 });
    two("風を見ろ", "SEE THE WIND", 128, 636, 38, "#ff8a5a", {
      align: "center",
      wide: 220,
    });
  },
  lips(w, h) {
    grad(0, 0, w, h, ["#2a0610", "#a80f2e"]);
    soft(
      "rgba(255,120,140,.28)",
      [-40, 120],
      [180, 40],
      [320, 220],
      [120, 330],
      [-60, 260],
    );
    // A stick of red in gold.
    shape("#e8183a", [92, 196], [150, 132], [164, 150], [164, 330], [92, 330]);
    shape("#ff6a7e", [102, 196], [128, 166], [128, 330], [102, 330]);
    grad(82, 326, 92, 74, ["#8a5a1a", "#ffe9a0", "#c88a2a"], true);
    grad(72, 398, 112, 150, ["#14060a", "#6a2a34", "#1a080c"], true);
    fill("#ffd88a", 72, 398, 112, 8);
    down("紅", "BENI", 212, 60, 74, "#ffe9d8", 180);
    text("BENI", 128, 598, 92, "#ffffff", { align: "center", wide: 210 });
    text("RED NO. 7", 128, 654, 34, "#ffb0b8", { align: "center", wide: 200 });
  },
  lemon(w, h) {
    grad(0, 0, w, h, ["#f8ffe0", "#ffe93a"]);
    for (const [x, y, r] of [
      [40, 120, 54],
      [224, 250, 62],
      [30, 440, 60],
      [226, 500, 44],
    ]) {
      disc("#f0b800", x, y, r);
      disc("#fffbe0", x, y, r * 0.88);
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785;
        shape(
          "#ffd81a",
          [x + cos(a) * r * 0.1, y + sin(a) * r * 0.1],
          [x + cos(a + 0.1) * r * 0.78, y + sin(a + 0.1) * r * 0.78],
          [x + cos(a + 0.68) * r * 0.78, y + sin(a + 0.68) * r * 0.78],
        );
      }
    }
    shape(
      "#1f8a4a",
      [106, 90],
      [150, 90],
      [150, 210],
      [184, 270],
      [184, 540],
      [72, 540],
      [72, 270],
      [106, 210],
    );
    shape("#6ad07a", [84, 276], [112, 226], [112, 530], [84, 530]);
    fill("#e8302c", 102, 72, 52, 26);
    fill("#ffffff", 72, 320, 112, 140);
    disc("#ffd81a", 128, 372, 34, 26);
    text("REMON", 128, 430, 38, "#1f8a4a", { align: "center", wide: 100 });
    fill("#1f8a4a", 0, 576, w, 107);
    two("すっぱい夏", "SOUR SUMMER", 128, 628, 48, "#fffbe0", {
      align: "center",
      wide: 230,
    });
  },
  carp(w, h) {
    fill("#101a4a", 0, 0, w, h);
    for (let r = 0; r < 20; r++)
      for (let i = -1; i < 5; i++)
        for (let q = 3; q > 0; q--)
          disc(
            q % 2 ? "#1c2c6e" : "#101a4a",
            i * 64 + (r % 2) * 32,
            20 + r * 36,
            q * 10,
          );
    for (const [x, y, t, c] of [
      [92, 210, -0.3, "#ff4a2a"],
      [164, 430, 2.84, "#ffffff"],
    ]) {
      g.save();
      g.translate(x, y);
      g.rotate(t);
      shape(c, [0, 120], [-60, 200], [-6, 176], [44, 206]);
      soft(
        c,
        [-20, -140],
        [20, -140],
        [58, -60],
        [34, 130],
        [-34, 130],
        [-58, -60],
      );
      for (const s of [-1, 1]) {
        shape(c, [s * 44, -50], [s * 96, -4], [s * 46, 6]);
        disc("#101a4a", s * 24, -106, 7);
      }
      const spot = c === "#ffffff" ? "#ff4a2a" : "#ffffff";
      soft(spot, [-30, -70], [26, -84], [36, -30], [-10, -12]);
      soft(spot, [-26, 40], [22, 24], [26, 76], [-16, 84]);
      g.restore();
    }
    down("鯉の湯", "CARP BATHS", 52, 400, 70, "#ffd25a", 250);
    text("KOI BATHS", 128, 46, 54, "#ffffff", { align: "center", wide: 226 });
  },
  noodles(w, h) {
    fill("#14100e", 0, 0, w, h);
    rays("#3a1a10", 128, 420, 640, 20);
    for (let i = 0; i < 9; i++) {
      g.strokeStyle = i % 2 ? "#ffe29a" : "#ffc85a";
      g.lineWidth = 11;
      g.beginPath();
      g.moveTo(84 + i * 11, 470);
      g.bezierCurveTo(60 + i * 14, 400, 110 + i * 5, 340, 88 + i * 10, 256);
      g.stroke();
    }
    g.save();
    g.translate(20, 268);
    g.rotate(-0.16);
    fill("#d8302c", 0, 0, 250, 12);
    fill("#d8302c", 0, 26, 250, 12);
    g.restore();
    disc("#f6e8c8", 128, 474, 112, 26);
    disc("#a84a14", 128, 474, 98, 19);
    disc("#fffaf0", 182, 466, 24, 15);
    disc("#ff9a1a", 182, 465, 11, 7);
    bowl(128, 478, 112, "#d8302c", "#ffe29a");
    down("深夜麺", "NOODLES", 62, 20, 70, "#fffaf0", 226);
    text("AFTER", 178, 60, 50, "#ffc85a", { align: "center", wide: 130 });
    text("TWELVE", 178, 110, 50, "#ffc85a", { align: "center", wide: 130 });
    text("SHINYA MEN", 128, 648, 46, "#ffffff", { align: "center", wide: 226 });
  },
};
// Small boards that hang one over the other: paper, ink, and what they say.
const BOARD = [
  ["#ff3a7a", "#ffffff", "カラオケ", "SING"],
  ["#ffffff", "#1f8fd0", "歯科", "TEETH"],
  ["#3a1a6a", "#ffd25a", "占い", "FORTUNE"],
  ["#1f8a4a", "#ffffff", "麻雀", "TILES"],
  ["#ffd21a", "#14101c", "英会話", "TALK"],
  ["#c8201c", "#ffffff", "居酒屋", "DRINKS"],
  ["#8ae0c0", "#14344a", "ヨガ", "YOGA"],
  ["#f6f2ea", "#c8201c", "整体", "BACKS"],
  ["#14101c", "#19e3f2", "漫画", "COMICS"],
  ["#ff7a1a", "#ffffff", "くすり", "DRUGS"],
  ["#1f5fd0", "#ffffff", "Ｐ", "PARK"],
  ["#14101c", "#ff8ad0", "ホテル", "HOTEL"],
  ["#ffffff", "#14101c", "美容室", "HAIR"],
  ["#14344a", "#ffe9a0", "質", "PAWN"],
  ["#6a2aff", "#ffffff", "倶楽部", "CLUB"],
  ["#ffe9d0", "#a8401a", "猫カフェ", "CATS"],
];
const board = (i, w, h) => {
  const [paper, ink, ja, en] = BOARD[i];
  fill(paper, 0, 0, w, h);
  fill(ink, 0, 0, 12, h);
  fill(ink, w - 6, 0, 6, h);
  if (kana()) {
    text(ja, 22, h / 2 - 1, 52, ink, { ja: true, wide: 144 });
    text(en, 244, h / 2 + 2, 30, ink, { align: "right", wide: 70 });
  } else text(en, 130, h / 2 + 2, 66, ink, { align: "center", wide: 220 });
};
let made = null;
export const adverts = () =>
  (made ??= paint(
    S,
    S,
    (pen) => {
      g = pen;
      for (const name in CELLS) {
        const [x, y, w, h] = CELLS[name],
          i = SMALLS.indexOf(name);
        g.save();
        g.translate(x, y);
        g.beginPath();
        g.rect(0, 0, w, h);
        g.clip();
        i < 0 ? ART[name](w, h) : board(i, w, h);
        g.restore();
      }
      g = null;
    },
    false,
  ));
