// The look of Lantern Row. Its layout is in src/maps/districts/kabuki.js; what a
// look is made of is told in index.js beside this.
import * as T from "three";
import {
  paint,
  rnd,
  Quads,
  FONT,
  INK,
  HOT,
  CYAN,
  GOLD,
  VIOLET,
} from "../paint.js";
import {
  FACE,
  SHADE,
  spot,
  stick,
  sheet,
  grey,
  say,
  kana,
  fontOf,
  JA,
} from "../town-parts.js";
import { learn, box, rod, turned, limb } from "../street.js";
import { BAY, STOREY } from "../facade.js";
import { groundAt, collide } from "../../core/world.js";
import layout, {
  ROOFS,
  roofAt,
  PORCH,
  porchAt,
  ARCHES,
  CANAL,
} from "../../maps/districts/kabuki.js";
const { sin, cos, PI, max, min, round, hypot, atan2, abs } = Math;
const RED = 0xd23a2c,
  DARK = 0x3a1f2c,
  PLASTER = 0xf3e4cc,
  TILE = 0x2c5566,
  RIB = 0x4a7c8c,
  PAPER = 0xffd79a,
  LANTERNS = [0xff4a2c, 0xffb84a, 0xff4a2c, 0xff6a9a],
  MAPLE = [0xe8642a, 0xf0903a, 0xc8402a],
  PINK = [0xffb7d2, 0xffa0c4, 0xffd0e2],
  MOSS = [0x4a8a50, 0x5c9c5c, 0x3c7446];

// ------------------------------------------------------------------ pictures
// Signs that hang down, four bills of the theatre and the name of the street. All
// houses, plays and faces are made up.
const SIGNS = [
  ["酒処 月兎", "MOONHARE", "#ff3a5a", 1],
  ["麺屋 火花", "SPARK BOWL", "#ffbb19", 0],
  ["歌声 千夜", "SONG 1000", "#c05aff", 1],
  ["猫の隠家", "CAT'S NOOK", "#19e3f2", 1],
  ["串焼 とんび", "KITE GRILL", "#ff6a2a", 0],
  ["占い 星読", "STARSAYER", "#9a6aff", 1],
  ["地酒 ふくろう", "OWL CASK", "#3ad88a", 1],
  ["夜更珈琲", "LATE COFFEE", "#ff8ad0", 0],
];
const art = () =>
  paint(
    1024,
    1024,
    (g) => {
      const dot = (c, x, y, r, k = 1) => {
          g.fillStyle = c;
          g.beginPath();
          g.ellipse(x, y, r, r * k, 0, 0, 7);
          g.fill();
        },
        poly = (c, ...p) => {
          g.fillStyle = c;
          g.beginPath();
          p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
          g.fill();
        },
        curve = (c, w, ...p) => {
          g.strokeStyle = c;
          g.lineWidth = w;
          g.lineCap = "round";
          g.beginPath();
          g.moveTo(...p[0]);
          g.bezierCurveTo(...p[1], ...p[2], ...p[3]);
          g.stroke();
        };
      g.textAlign = "center";
      g.textBaseline = "middle";
      SIGNS.forEach(([ja, en, c, dark], i) => {
        const x = i * 128;
        g.fillStyle = dark ? "#170f20" : c;
        g.fillRect(x, 0, 128, 512);
        g.fillStyle = dark ? c : "#fff6e0";
        g.fillRect(x + 6, 6, 116, 88);
        g.fillRect(x + 6, 498, 116, 8);
        for (const a of [6, 115]) g.fillRect(x + a, 94, 7, 404);
        // A mark of the house on top.
        const m = dark ? "#170f20" : c,
          y = 50;
        if (i === 0) (dot(m, x + 64, y, 32), dot(c, x + 76, y - 8, 28));
        else if (i === 1)
          for (let k = 0; k < 8; k++)
            poly(
              m,
              [x + 64, y],
              [x + 64 + cos(k * 0.785) * 36, y + sin(k * 0.785) * 36],
              [
                x + 64 + cos(k * 0.785 + 0.3) * 18,
                y + sin(k * 0.785 + 0.3) * 18,
              ],
            );
        else if (i === 2)
          (dot(m, x + 50, y + 18, 13),
            dot(m, x + 84, y + 12, 13),
            poly(
              m,
              [x + 56, y + 18],
              [x + 56, y - 30],
              [x + 97, y - 36],
              [x + 97, y + 12],
              [x + 89, y + 12],
              [x + 89, y - 20],
              [x + 63, y - 15],
              [x + 63, y + 18],
            ));
        else if (i === 3)
          (dot(m, x + 64, y + 6, 29, 0.86),
            poly(m, [x + 37, y], [x + 38, y - 36], [x + 62, y - 14]),
            poly(m, [x + 91, y], [x + 90, y - 36], [x + 66, y - 14]));
        else if (i === 5)
          for (let k = 0; k < 5; k++)
            poly(
              m,
              [x + 64, y - 36 + k * 0],
              [
                x + 64 + cos(k * 1.257 - 1.57) * 38,
                y + sin(k * 1.257 - 1.57) * 38,
              ],
              [
                x + 64 + cos(k * 1.257 - 0.94) * 16,
                y + sin(k * 1.257 - 0.94) * 16,
              ],
              [x + 64, y],
              [
                x + 64 + cos(k * 1.257 - 2.2) * 16,
                y + sin(k * 1.257 - 2.2) * 16,
              ],
            );
        else if (i === 6)
          (dot(m, x + 64, y, 34),
            dot(c, x + 51, y - 6, 11),
            dot(c, x + 77, y - 6, 11),
            dot(m, x + 51, y - 6, 5),
            dot(m, x + 77, y - 6, 5));
        else
          (poly(
            m,
            [x + 34, y - 18],
            [x + 88, y - 18],
            [x + 82, y + 30],
            [x + 40, y + 30],
          ),
            dot(m, x + 90, y - 2, 14));
        g.fillStyle = dark ? "#fffaf0" : "#2a1420";
        g.shadowColor = dark ? c : "transparent";
        g.shadowBlur = dark ? 16 : 0;
        if (kana()) {
          const list = [...ja.replace(" ", "")],
            size = min(84, 384 / list.length);
          g.font = `900 ${size}px ${JA}`;
          list.forEach((s, k) =>
            g.fillText(s, x + 64, 298 + (k - (list.length - 1) / 2) * size),
          );
        } else {
          g.save();
          g.translate(x + 66, 298);
          g.rotate(PI / 2);
          g.font = "italic 900 74px " + FONT;
          g.fillText(en, 0, 0, 380);
          g.restore();
        }
        g.shadowBlur = 0;
      });
      const bill = (i, back, draw, ja, en) => {
        g.save();
        g.beginPath();
        g.rect(i * 256, 512, 256, 384);
        g.clip();
        g.translate(i * 256, 512);
        g.fillStyle = back;
        g.fillRect(0, 0, 256, 384);
        draw();
        g.fillStyle = "#1c1020";
        g.fillRect(0, 326, 256, 58);
        g.fillStyle = "#ffe2a0";
        g.font = fontOf(34);
        g.fillText(say(ja, en), 128, 356, 236);
        g.strokeStyle = "#e8b84a";
        g.lineWidth = 10;
        g.strokeRect(5, 5, 246, 374);
        g.restore();
      };
      // The thunder player: a white face with lines of red, hair like a storm.
      bill(
        0,
        "#e8a82a",
        () => {
          for (let k = 0; k < 14; k++)
            poly(
              k % 2 ? "#f6c84a" : "#d8862a",
              [128, 170],
              [128 + cos(k * 0.449) * 300, 170 + sin(k * 0.449) * 300],
              [
                128 + cos(k * 0.449 + 0.449) * 300,
                170 + sin(k * 0.449 + 0.449) * 300,
              ],
            );
          poly(
            "#1c1020",
            [128, 30],
            [196, 46],
            [246, 120],
            [226, 250],
            [190, 300],
            [66, 300],
            [30, 250],
            [10, 120],
            [60, 46],
          );
          dot("#fff6ea", 128, 180, 70, 1.3);
          for (const s of [-1, 1]) {
            curve(
              "#d8302c",
              15,
              [128 + s * 14, 150],
              [128 + s * 30, 110],
              [128 + s * 60, 116],
              [128 + s * 62, 90],
            );
            curve(
              "#d8302c",
              12,
              [128 + s * 20, 196],
              [128 + s * 44, 210],
              [128 + s * 56, 180],
              [128 + s * 64, 190],
            );
            curve(
              "#1c1020",
              9,
              [128 + s * 14, 162],
              [128 + s * 26, 150],
              [128 + s * 40, 152],
              [128 + s * 50, 140],
            );
            dot("#1c1020", 128 + s * 27, 168, 8);
          }
          curve("#d8302c", 9, [100, 240], [114, 228], [142, 228], [156, 240]);
          poly(
            "#2f8f8a",
            [60, 326],
            [84, 268],
            [128, 300],
            [172, 268],
            [196, 326],
          );
        },
        "雷太鼓",
        "THUNDER DRUM",
      );
      // The wave and the heron.
      bill(
        1,
        "#f2e6d0",
        () => {
          dot("#e8452f", 176, 96, 54);
          for (let r = 0; r < 4; r++)
            for (let x = -1; x < 6; x++)
              for (let k = 3; k > 0; k--)
                dot(
                  k % 2 ? "#1f5f9a" : "#e8f4f8",
                  x * 56 + (r % 2) * 28,
                  330 - r * 26 + 14,
                  k * 11,
                );
          curve("#ffffff", 26, [60, 236], [40, 150], [120, 170], [110, 84]);
          dot("#ffffff", 84, 210, 46, 0.62);
          poly("#ffffff", [50, 200], [4, 150], [110, 180]);
          poly("#e8a02a", [118, 78], [166, 70], [118, 92]);
          dot("#1c1020", 110, 80, 4);
        },
        "白鷺渡り",
        "HERON CROSSING",
      );
      // The fox who wore a moon.
      bill(
        2,
        "#2a1a5a",
        () => {
          dot("#ffe8a8", 128, 130, 92);
          for (let k = 0; k < 24; k++)
            dot("#ffffff", rnd() * 256, rnd() * 320, 2);
          poly(
            "#fff6ea",
            [62, 120],
            [52, 40],
            [104, 92],
            [152, 92],
            [204, 40],
            [194, 120],
            [170, 200],
            [128, 252],
            [86, 200],
          );
          poly("#d8302c", [66, 66], [64, 100], [88, 92]);
          poly("#d8302c", [190, 66], [192, 100], [168, 92]);
          for (const s of [-1, 1]) {
            curve(
              "#1c1020",
              8,
              [128 + s * 18, 166],
              [128 + s * 28, 150],
              [128 + s * 40, 148],
              [128 + s * 54, 138],
            );
            curve(
              "#d8302c",
              6,
              [128 + s * 30, 196],
              [128 + s * 42, 192],
              [128 + s * 50, 184],
              [128 + s * 54, 172],
            );
          }
          dot("#1c1020", 128, 236, 9);
          dot("#d8302c", 128, 122, 9, 1.8);
        },
        "月かぶり狐",
        "FOX IN THE MOON",
      );
      // A hundred umbrellas in the rain.
      bill(
        3,
        "#1f6f7a",
        () => {
          for (let k = 0; k < 26; k++)
            curve(
              "#8fd8d8",
              2,
              [k * 11, 0],
              [k * 11 - 6, 100],
              [k * 11 - 12, 200],
              [k * 11 - 20, 326],
            );
          for (const [x, y, r, c] of [
            [66, 90, 50, "#e8452f"],
            [190, 130, 58, "#ffbb19"],
            [84, 226, 66, "#ff8ab0"],
            [206, 262, 48, "#fff6ea"],
          ]) {
            dot(c, x, y, r);
            for (let k = 0; k < 10; k++)
              curve(
                "rgba(30,16,32,.55)",
                2,
                [x, y],
                [x, y],
                [x + cos(k * 0.628) * r, y + sin(k * 0.628) * r],
                [x + cos(k * 0.628) * r, y + sin(k * 0.628) * r],
              );
            dot("#1c1020", x, y, 6);
          }
        },
        "百の傘",
        "HUNDRED PARASOLS",
      );
      const k = g.createLinearGradient(0, 0, 1024, 0);
      [..."0123"].forEach((_, i) =>
        k.addColorStop(i / 3, ["#d8203a", "#ff5a2a", "#ff5a2a", "#d8203a"][i]),
      );
      g.fillStyle = k;
      g.fillRect(0, 896, 1024, 128);
      g.fillStyle = "#fff6dc";
      g.font = "italic 900 84px " + FONT;
      g.fillText("LANTERN ROW", kana() ? 690 : 512, 964, 560);
      if (kana()) {
        g.font = `900 88px ${JA}`;
        g.fillText("灯籠横丁", 210, 962);
      }
    },
    false,
  );
const SIGN = (i) => [i / 8, 0.5, 1 / 8, 0.5],
  BILL = (i) => [i / 4, 0.125, 0.25, 0.375],
  NAME = [0, 0, 1, 0.125];
// Small things at the street: sixteen plates and eight fronts of bars.
const BARS = [
  ["月見酒", "TSUKI"],
  ["どんぐり", "ACORN"],
  ["黒猫", "INKCAT"],
  ["三毛", "CALICO"],
  ["灯", "WICK"],
  ["ほろよい", "TIPSY"],
  ["小雨", "DRIZZLE"],
  ["狸", "TANUKI"],
  ["金魚", "GOLDFISH"],
  ["夜汽車", "NIGHT TRAIN"],
  ["蛍", "FIREFLY"],
  ["風鈴", "CHIME"],
  ["椿", "CAMELLIA"],
  ["六畳", "SIX MATS"],
  ["鯨", "WHALE"],
  ["仮面", "MASK"],
];
const fronts = () =>
  paint(
    1024,
    1024,
    (g) => {
      const tones = [
        "#d8302c",
        "#1f4f8a",
        "#e8a02a",
        "#7a2a8a",
        "#1f8a7a",
        "#e85a8a",
        "#2a1c30",
        "#f2e6d0",
      ];
      g.textAlign = "center";
      g.textBaseline = "middle";
      BARS.forEach(([ja, en], i) => {
        const [x, y] = [(i % 4) * 256, Math.floor(i / 4) * 128],
          pale = i % 8 === 7 || i % 8 === 2;
        g.fillStyle = tones[i % 8];
        g.fillRect(x, y, 256, 128);
        g.strokeStyle = pale ? "#3a1f2c" : "#ffe2a0";
        g.lineWidth = 7;
        g.strokeRect(x + 9, y + 9, 238, 110);
        g.fillStyle = pale ? "#2a1420" : "#fffaf0";
        g.font = fontOf(kana() ? 66 : 54);
        g.fillText(say(ja, en), x + 128, y + 66, 216);
      });
      for (let i = 0; i < 8; i++) {
        const x = (i % 4) * 256,
          y = 512 + Math.floor(i / 4) * 256,
          c = tones[(i * 3 + 1) % 7];
        g.save();
        g.beginPath();
        g.rect(x, y, 256, 256);
        g.clip();
        g.translate(x, y);
        g.fillStyle = ["#4a2c20", "#3a2430", "#54382a", "#2f2a3c"][i % 4];
        g.fillRect(0, 0, 256, 256);
        g.fillStyle = "rgba(0,0,0,.25)";
        for (let a = 0; a < 256; a += 16) g.fillRect(a, 0, 2, 256);
        // An open door with a bar and guests behind a curtain.
        const light = g.createLinearGradient(0, 30, 0, 256);
        light.addColorStop(0, "#fff0c0");
        light.addColorStop(1, i % 3 === 2 ? "#ff8ac0" : "#ff9c48");
        const [a, w] = i % 2 ? [14, 150] : [92, 150];
        g.fillStyle = "#1a1014";
        g.fillRect(a - 7, 20, w + 14, 236);
        g.fillStyle = light;
        g.fillRect(a, 27, w, 229);
        for (let k = 0; k < 7; k++) {
          g.fillStyle = ["#2f8f5a", "#c8492c", "#f4efe0", "#3d78c8"][
            (k + i) % 4
          ];
          g.fillRect(a + 8 + k * 20, 92 - ((k * 7) % 11), 11, 26);
        }
        g.fillStyle = "#6a3418";
        g.fillRect(a, 118, w, 6);
        g.fillRect(a, 176, w, 14);
        for (const k of i % 3 ? [40, 104] : [34, 76, 118]) {
          g.fillStyle = "#2a1420";
          g.beginPath();
          g.arc(a + k, 148, 15, 0, 7);
          g.ellipse(a + k, 196, 23, 36, 0, 0, 7);
          g.fill();
          g.fillRect(a + k - 15, 226, 5, 30);
          g.fillRect(a + k + 10, 226, 5, 30);
        }
        for (let k = 0; k < 4; k++) {
          g.fillStyle = c;
          g.fillRect(a + k * (w / 4) + 1, 27, w / 4 - 3, 62 + (k % 2) * 4);
          g.fillStyle = "rgba(255,246,220,.9)";
          g.beginPath();
          g.arc(a + (k + 0.5) * (w / 4), 60, 9, 0, 7);
          g.fill();
        }
        // Beside it a round window, or strips with the dishes of the night.
        const b = i % 2 ? 214 : 44;
        if (i % 4 < 2) {
          g.fillStyle = "#1a1014";
          g.beginPath();
          g.arc(b, 104, 35, 0, 7);
          g.fill();
          g.fillStyle = "#ffcf7a";
          g.beginPath();
          g.arc(b, 104, 28, 0, 7);
          g.fill();
          g.fillStyle = "#1a1014";
          for (const k of [-12, 10])
            (g.fillRect(b + k, 74, 4, 60), g.fillRect(b - 30, 104 + k, 60, 4));
        } else
          for (let k = 0; k < 4; k++) {
            g.fillStyle = k % 2 ? "#fff3d2" : "#ffe08a";
            g.fillRect(b - 34 + k * 18, 70, 13, 78);
            g.fillStyle = "#a3281c";
            for (let q = 78; q < 140; q += 13)
              g.fillRect(b - 31 + k * 18, q, 7, 8);
          }
        g.fillStyle = "#5a4a50";
        g.fillRect(b - 36, 196, 72, 60);
        g.restore();
      }
    },
    false,
  );
const PLATE = (i) => [
    (i % 4) / 4,
    1 - (Math.floor(i / 4) + 1) / 8,
    1 / 4,
    1 / 8,
  ],
  FRONT = (i) => [(i % 4) / 4, i < 4 ? 0.25 : 0, 1 / 4, 1 / 4];

learn({
  // A fox of stone that sits and waits, a red cloth round its neck.
  "kb-fox"(m) {
    const S = 0xb9bcc4;
    m.add(box(1, 0.9, 1.3, 0.06), 0x8d92a0, [0, 0.45, 0]);
    m.add(box(1.16, 0.16, 1.46, 0.04), 0xa4a8b4, [0, 0.94, 0]);
    m.add(
      limb(
        [
          [0, 1, -0.34, 0.34],
          [0, 1.5, -0.24, 0.33],
          [0, 2, 0.02, 0.24],
          [0, 2.3, 0.1, 0.17],
        ],
        9,
      ),
      S,
    );
    m.add(
      limb(
        [
          [0, 2.28, 0.02, 0.2],
          [0, 2.42, 0.2, 0.2],
          [0, 2.36, 0.46, 0.1],
          [0, 2.32, 0.6, 0.04],
        ],
        8,
      ),
      S,
    );
    for (const s of [-1, 1]) {
      m.add(
        limb(
          [
            [s * 0.15, 1.85, 0.16, 0.12],
            [s * 0.15, 1.4, 0.34, 0.09],
            [s * 0.15, 1.02, 0.36, 0.1],
          ],
          7,
        ),
        S,
      );
      m.add(new T.ConeGeometry(0.09, 0.36, 5), S, [s * 0.12, 2.7, 0.08]);
      m.add(
        box(0.05, 0.03, 0.04, 0),
        0xd23a2c,
        [s * 0.09, 2.45, 0.36],
        null,
        0.5,
      );
    }
    m.add(
      limb(
        [
          [0, 1.1, -0.5, 0.12],
          [0.16, 1.5, -0.74, 0.22],
          [0.1, 2.1, -0.72, 0.2],
          [0, 2.55, -0.54, 0.04],
        ],
        8,
      ),
      S,
    );
    m.add(rod(0.3, 0.2, 12, 0.24), 0xd23a2c, [0, 2.02, 0.06], [0.25, 0, 0]);
    m.add(box(0.3, 0.4, 0.05, 0), 0xd23a2c, [0, 1.84, 0.28], [-0.2, 0, 0]);
  },
  // Gold for the ends of a ridge: a flame that curls back on itself.
  "kb-flame"(m) {
    m.add(box(1, 0.8, 1, 0.1), 0x2a1c30, [0, 0.4, 0]);
    m.add(
      limb(
        [
          [0, 0.6, 0, 0.5],
          [0.3, 1.3, 0, 0.46],
          [0.1, 2.1, 0, 0.32],
          [-0.5, 2.6, 0, 0.18],
          [-0.9, 2.4, 0, 0.04],
        ],
        8,
      ),
      0xf0b02a,
      [0, 0, 0],
      null,
      0.25,
    );
    for (const s of [-1, 1])
      m.add(
        limb(
          [
            [0, 0.9, s * 0.2, 0.24],
            [0.2, 1.4, s * 0.6, 0.16],
            [-0.1, 1.9, s * 0.8, 0.03],
          ],
          6,
        ),
        0xf0b02a,
        [0, 0, 0],
        null,
        0.25,
      );
  },
  // Three rows of straw casks.
  "kb-casks"(m) {
    for (let r = 0; r < 3; r++)
      for (let k = 0; k < 4; k++) {
        const x = (k - 1.5) * 0.92,
          y = 0.5 + r * 0.86;
        m.add(
          turned(
            [
              [0, -0.42],
              [0.36, -0.42],
              [0.43, -0.2],
              [0.44, 0.2],
              [0.36, 0.42],
              [0, 0.42],
            ],
            12,
          ),
          0xf0e0bc,
          [x, y, 0],
          null,
          0.12,
        );
        m.add(
          rod(0.3, 0.03, 12),
          [0xd23a2c, 0x2a5a9a, 0x2f8f6a][(k + r) % 3],
          [x, y, 0.42],
          [PI / 2, 0, 0],
          0.3,
        );
        for (const o of [-0.26, 0.26])
          m.add(rod(0.45, 0.05, 12), 0xa87a3a, [x, y + o, 0]);
      }
    m.add(box(3.9, 0.12, 0.9, 0), 0x4a2c20, [0, 0.06, 0]);
  },
});

// -------------------------------------------------------------------- ground
// The pen lifts every shape a hair over the last one. With thousands of slabs that
// would come up to the knees, so here a shape only goes over those it covers.
const covers = (p, q) => {
  // Two shapes without hollows are apart when a side of one has all of the other
  // beyond it.
  for (const [a, b] of [
    [p, q],
    [q, p],
  ])
    for (let i = 0; i < a.length; i++) {
      const [x, z] = a[i],
        [u, v] = a[(i + 1) % a.length],
        side = ([s, t]) => (u - x) * (t - z) - (v - z) * (s - x),
        own = Math.sign(a.reduce((n, c) => n + side(c), 0));
      if (own && b.every((c) => side(c) * own < 1e-3)) return false;
    }
  return true;
};
export const flat = (draw) => (pen) => {
  const base = pen.n,
    put = pen.shape,
    squares = new Map();
  let top = base,
    last = -1,
    call = 0;
  pen.shape = function (color, ...corners) {
    // Parts of one line or ring come with the same number, and may touch.
    if (this.n !== last) call++;
    last = this.n;
    const [xs, zs] = [0, 1].map((k) => corners.map((c) => c[k])),
      me = {
        x0: min(...xs),
        x1: max(...xs),
        z0: min(...zs),
        z1: max(...zs),
        level: base,
        call,
        corners,
      };
    for (let x = Math.floor(me.x0 / 16); x <= me.x1 / 16; x++)
      for (let z = Math.floor(me.z0 / 16); z <= me.z1 / 16; z++) {
        const key = x + "," + z;
        if (!squares.has(key)) squares.set(key, []);
        for (const o of squares.get(key))
          if (
            o.level >= me.level &&
            o.call !== call &&
            o.x0 < me.x1 - 0.001 &&
            o.x1 > me.x0 + 0.001 &&
            o.z0 < me.z1 - 0.001 &&
            o.z1 > me.z0 + 0.001 &&
            covers(o.corners, corners)
          )
            me.level = o.level + 1;
        squares.get(key).push(me);
      }
    this.n = me.level;
    put.call(this, color, ...corners);
    top = max(top, this.n);
    this.n = last + 1;
  };
  draw(pen);
  delete pen.shape;
  pen.n = top;
};
function ground(pen) {
  const LANE = "#4b3c58";
  pen.rect("#33283f", -346, -147, 148, 346);
  // The lanes: worn slabs, a gutter down the middle.
  const lane = (x0, x1, z0, z1, color = LANE) => {
    pen.rect(color, x0, x1, z0, z1);
    const along = z1 - z0 > x1 - x0,
      [a, b] = along ? [z0, z1] : [x0, x1];
    for (let u = a, k = 0; u < b - 0.8; u += 1.6, k++) {
      const t = ["#55455f", "#443650", "#5d4a62", "#4e3e59"][
          (k * 7 + (k >> 2)) % 4
        ],
        m = along ? (x0 + x1) / 2 : (z0 + z1) / 2,
        w = ((along ? x1 - x0 : z1 - z0) - 0.9) / 2;
      for (const s of [-1, 1]) {
        const c = m + s * (w / 2 + 0.3),
          q = (k + (s > 0)) % 2 ? t : "#584860";
        along
          ? pen.rect(q, c - w / 2, c + w / 2, u + 0.05, u + 1.55)
          : pen.rect(q, u + 0.05, u + 1.55, c - w / 2, c + w / 2);
      }
    }
    along
      ? pen.rect("#2a2034", (x0 + x1) / 2 - 0.18, (x0 + x1) / 2 + 0.18, z0, z1)
      : pen.rect("#2a2034", x0, x1, (z0 + z1) / 2 - 0.18, (z0 + z1) / 2 + 0.18);
  };
  for (const [x0, x1] of [
    [-170, -165],
    [-190, -185],
    [-211, -206],
    [-232, -227],
  ]) {
    lane(x0, x1, 148, 229);
    lane(x0, x1, 243, 346);
  }
  lane(-254, -248, 148, 212);
  lane(-254, -248, 260, 346);
  lane(-277, -272, 148, 195);
  lane(-279, -274, 262, 311);
  // The street itself: bands of warm stone, a carpet of pattern down the middle.
  pen.rect("#6b3a50", -247, -147, 229.4, 242.6);
  for (let x = -246, k = 0; x < -148; x += 2, k++) {
    // Two rows of slabs on each side, set off against each other.
    for (let q = 0; q < 4; q++) {
      const z = [229.8, 232, 238, 240.2][q];
      pen.rect(
        ["#7e4356", "#74405a", "#864a58", "#6a3a54"][
          (k * 3 + q * 2 + (k >> 2)) % 4
        ],
        x + 0.04 + (q % 2) * 0.6,
        x + 1.94 + (q % 2) * 0.6,
        z + 0.04,
        z + 2.16,
      );
    }
    // Between them a carpet of scales, like waves drawn by a child.
    pen.rect(k % 2 ? "#4b2c48" : "#53304c", x, x + 2, 234.3, 237.9);
    for (const o of [-0.9, 0.9]) {
      const [cx, cz] = [x + 1, 236.1 + o];
      pen.disc((k + (o > 0)) % 2 ? "#e0884a" : "#c04a50", cx, cz, 0.84, 18);
      pen.disc("#4b2c48", cx, cz, 0.6, 16);
      pen.disc("#ffd08a", cx, cz, 0.34, 12);
    }
  }
  for (const z of [234.25, 237.95]) pen.line("#c98a4a", 0.12, -246, z, -147, z);
  for (const z of [229.6, 242.4]) pen.line("#ffc46a", 0.22, -247, z, -147, z);
  // The square before the theatre: a great lantern in rings of stone.
  pen.rect("#5d3349", -248, -228, 217.6, 254);
  for (let x = -247, k = 0; x < -211; x += 2.4, k++)
    for (let q = 0; q < 5; q++)
      pen.rect(
        ["#6a3a54", "#74405a", "#623650"][(k + q * 2) % 3],
        x + 0.04,
        min(-211.2, x + 2.36),
        217.4 + q * 2.4,
        219.76 + q * 2.4,
      );
  pen.disc("#e8c48a", -238, 236, 9.6, 60);
  pen.disc("#a8323c", -238, 236, 9.2, 60);
  for (let k = -3; k <= 3; k++)
    pen.line(
      "#c8484a",
      0.5,
      -238 - Math.sqrt(84 - k * k * 6.5),
      236 + k * 2.5,
      -238 + Math.sqrt(84 - k * k * 6.5),
      236 + k * 2.5,
    );
  pen.disc("#ffd79a", -238, 236, 4.2, 40);
  pen.disc("#a8323c", -238, 236, 3.6, 40);
  pen.shape(
    "#ffd79a",
    [-238, 233.4],
    [-235.6, 236],
    [-238, 238.6],
    [-240.4, 236],
  );
  // The quay, the water, and the far side.
  pen.paving("#7d7488", "#675f74", -304.6, -296.2, 148, 346, 1.6);
  pen.paving("#7d7488", "#675f74", -321.8, -313.2, 148, 262, 1.6);
  pen.paving("#7d7488", "#675f74", -345.6, -322, 244.6, 261.6, 1.6);
  for (let k = 0; k < 4; k++)
    pen.disc("#c9bfae", -323.5, 260 - k * 2.6, 0.95, 12);
  const [a, b] = CANAL;
  pen.rect("#b8b0b4", a - 0.7, b + 0.7, 148, 346);
  pen.rect("#123a5a", a, b, 148, 346);
  pen.rect("#1b5a78", a + 0.8, b - 0.8, 148, 346);
  for (let z = 149, k = 0; z < 345; z += 1.7, k++) {
    const x = a + 1 + ((k * 37) % 41) / 10;
    pen.line(
      ["#3f9ab0", "#ff9a5a", "#2a7a98", "#ffd08a"][(k * 5) % 4],
      0.13,
      x,
      z,
      x + 0.5 + (k % 3) * 0.5,
      z,
    );
  }
  // The hidden garden: moss, raked gravel, a path of stones and a pond.
  pen.rect("#3f6a48", -344.2, -318, 262, 345.4);
  pen.rect("#c9bfae", -327.4, -319.6, 262, 298);
  pen.rect("#cfc6b4", -342, -320, 299, 322);
  for (let z = 300; z < 322; z += 0.9)
    pen.line("#b3a894", 0.1, -342, z, -320, z);
  pen.disc("#3f6a48", -339, 304, 3.4);
  pen.ring("#b3a894", -339, 304, 3.9, 0.12);
  pen.disc("#8d92a0", -323.4, 308.6, 3.3);
  pen.disc("#1b5a78", -323.4, 308.6, 2.9);
  pen.disc("#2f86a0", -323.8, 308.9, 1.9);
  for (let k = 0; k < 12; k++)
    pen.disc("#8d92a0", -326 - k * 0.7, 297 + k * 1.7, 0.62, 9);
}

// --------------------------------------------------------------------- dress
function dress(kit, parts, { boxes, wedges }) {
  const { scene, solid, neon, pools } = kit,
    { street, over, facades, halos, lantern, wire } = parts,
    hull = new Quads(),
    shine = new Quads(),
    signs = new Quads(),
    small = new Quads(),
    clear = (x, z, r = 0.3) =>
      !collide({ x, y: 0, z }, r).touch && groundAt(x, z, 0.4) < 0.1,
    block = (b, color, grow = 0) =>
      solid.add(
        color,
        b.x,
        (b.top + b.base) / 2,
        b.z,
        b.hx * 2 + grow,
        b.top - b.base,
        b.hz * 2 + grow,
      ),
    turn = new T.Quaternion(),
    // A thin bar from one point to another.
    bar = (cubes, color, p, q, t, h = t) => {
      const d = new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]),
        l = d.length();
      turn.setFromUnitVectors(new T.Vector3(0, 0, 1), d.divideScalar(l));
      cubes.add(
        color,
        (p[0] + q[0]) / 2,
        (p[1] + q[1]) / 2,
        (p[2] + q[2]) / 2,
        t,
        h,
        l,
        turn,
      );
    };

  // --------------------------------------------------- roofs that curve
  const roof = (r, { tile, rib, edge, gable, over: out }) => {
    const N = 14,
      z = (s, t) => r.z + s * t,
      y = (t) =>
        (t > r.hz ? r.low - (t - r.hz) * 0.05 : roofAt(r, r.z + t)) + 0.03,
      at = [...Array(N + 1)].map((_, k) => (r.hz * k) / N),
      n = round((r.x1 - r.x0) / 0.84),
      w = (r.x1 - r.x0) / n;
    at.push(r.hz + out);
    for (const s of [-1, 1])
      for (let k = 0; k < at.length - 1; k++) {
        const [a, b] = [at[k], at[k + 1]],
          flip = (p, q, u, v, c) =>
            hull.add(...(s > 0 ? [p, q, u, v] : [q, p, v, u]), 1, 1, c);
        // Bowed tiles side by side: two planes to each.
        for (let i = 0; i < n; i++) {
          const x = r.x0 + i * w,
            c = (i + k) % 7 ? tile : 0x34667a;
          flip(
            [x, y(b), z(s, b)],
            [x + w * 0.36, y(b) + 0.13, z(s, b)],
            [x + w * 0.36, y(a) + 0.13, z(s, a)],
            [x, y(a), z(s, a)],
            rib,
          );
          flip(
            [x + w * 0.36, y(b) + 0.13, z(s, b)],
            [x + w, y(b), z(s, b)],
            [x + w, y(a), z(s, a)],
            [x + w * 0.36, y(a) + 0.13, z(s, a)],
            c,
          );
        }
        // The gable: a wall under the curve, and the board along its edge.
        for (const e of [-1, 1]) {
          const x = (e > 0 ? r.x1 : r.x0) + e * 0.02,
            o = x + e * 0.5,
            q = (p, l, m, c, to = hull) =>
              to.add(
                [p, y(a) + l, z(s, a)],
                [p, y(b) + l, z(s, b)],
                [p, y(b) + m, z(s, b)],
                [p, y(a) + m, z(s, a)],
                1,
                1,
                c,
              );
          if (b <= r.hz)
            hull.add(
              [x, r.low - 0.5, z(s, a)],
              [x, r.low - 0.5, z(s, b)],
              [x, y(b), z(s, b)],
              [x, y(a), z(s, a)],
              1,
              1,
              gable,
              0.86,
            );
          const d = r.hz > 10 ? 1 : 0.55;
          q(o, -d, 0.16, edge);
          q(o + e * 0.03, -d * 0.34, -d * 0.16, 0xf0b02a);
          q(o + e * 0.03, -d, -d * 0.86, PAPER, shine);
          hull.add(
            [x, y(a) + 0.14, z(s, a)],
            [x, y(b) + 0.14, z(s, b)],
            [o, y(b) + 0.16, z(s, b)],
            [o, y(a) + 0.16, z(s, a)],
            1,
            1,
            rib,
          );
          hull.add(
            [x, y(a) - d, z(s, a)],
            [x, y(b) - d, z(s, b)],
            [o, y(b) - d, z(s, b)],
            [o, y(a) - d, z(s, a)],
            1,
            1,
            0x8a2f26,
          );
        }
      }
    // Eaves: the thickness of the edge, rafters under it.
    for (const s of [-1, 1]) {
      const e = r.z + s * (r.hz + out);
      solid.add(
        edge,
        (r.x0 + r.x1) / 2,
        y(r.hz + out) - 0.16,
        e,
        r.x1 - r.x0 + 1,
        0.34,
        0.14,
      );
      solid.add(
        0xf0b02a,
        (r.x0 + r.x1) / 2,
        y(r.hz + out) - 0.02,
        e,
        r.x1 - r.x0 + 1,
        0.08,
        0.2,
      );
      hull.add(
        [r.x0, r.low - 0.36, e],
        [r.x1, r.low - 0.36, e],
        [r.x1, r.low - 0.42, r.z + s * r.hz],
        [r.x0, r.low - 0.42, r.z + s * r.hz],
        1,
        1,
        0x8a3a2c,
      );
      for (let x = r.x0 + 0.5; x < r.x1; x += 1.4)
        solid.add(
          RED,
          x,
          r.low - 0.48,
          r.z + s * (r.hz + out / 2),
          0.2,
          0.2,
          out,
        );
    }
    const top = roofAt(r, r.z + (r.hz > 10 ? 1.1 : 0.5)) + 0.3,
      wide = r.hz > 10 ? 2.2 : 1;
    solid.add(
      0x21424f,
      (r.x0 + r.x1) / 2,
      top - 0.4,
      r.z,
      r.x1 - r.x0 + 1,
      0.8,
      wide,
    );
    for (const s of [-1, 1])
      solid.add(
        0xf0b02a,
        (r.x0 + r.x1) / 2,
        top - 0.12,
        r.z + (s * wide) / 2,
        r.x1 - r.x0 + 1.1,
        0.1,
        0.1,
      );
    for (const e of [0, 1])
      street.put(
        "kb-flame",
        e ? r.x1 + 0.9 : r.x0 - 0.9,
        top - 0.9,
        r.z,
        e ? 0 : PI,
        r.hz > 10 ? 1.5 : 0.6,
      );
  };
  // A disc that stands on a wall across x.
  const medal = (to, color, x, y, z, r, n = 28, inner = 0) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 2 * PI,
        b = ((k + 1) / n) * 2 * PI,
        at = (t, q) => [x, y + cos(t) * q, z + sin(t) * q];
      to.add(at(a, inner), at(b, inner), at(b, r), at(a, r), 1, 1, color);
    }
  };
  // A wall out of modelled bays, and its painted sheet for afar.
  const wall = (b, side, y0, y1, style, part, color, trim) => {
    const f = FACE[side](b),
      floors = max(1, round((y1 - y0) / STOREY)),
      tall = (y1 - y0) / floors,
      n = max(1, round(f[6] / BAY)),
      w = f[6] / n;
    facades.wall(f, [b.x, b.z]);
    for (let q = 0; q < floors; q++)
      for (let a = 0; a < n; a++)
        facades.add(
          part[(a + q) % part.length],
          w * (a + 0.5),
          y0 + q * tall,
          w,
          tall,
          color,
          trim,
          q * 13 + a * 3,
        );
    over[style].home = [b.x, b.z];
    sheet(
      over[style],
      f,
      0,
      f[6],
      y0,
      y1,
      0.02,
      [0, 0, max(1, round(f[6] / 8)), floors / 2],
      grey(SHADE[side]),
      0.9,
    );
    return f;
  };
  const sizeOf = (x0, x1, z0, z1, top = 0) => ({
    x: (x0 + x1) / 2,
    z: (z0 + z1) / 2,
    hx: (x1 - x0) / 2,
    hz: (z1 - z0) / 2,
    top,
  });

  // -------------------------------------------------------------- the theatre
  {
    const r = ROOFS[0],
      b = sizeOf(r.x0, r.x1, r.z - r.hz, r.z + r.hz, r.low);
    roof(r, { tile: TILE, rib: RIB, edge: RED, gable: PLASTER, over: 1.2 });
    solid.add(
      DARK,
      b.x,
      r.low / 2,
      b.z,
      b.hx * 2 - 1.6,
      r.low - 0.2,
      b.hz * 2 - 1.6,
    );
    for (const side of "nswe") {
      const f = wall(
          b,
          side,
          0,
          r.low - 0.5,
          "wood",
          ["plaster", "lattice", "lattice"],
          0xf0dcc0,
          0x7a2a22,
        ),
        n = round(f[6] / 4.4);
      // Red posts on stone feet, beams, and gold where they meet.
      for (let q = 0; q <= n; q++) {
        const u = 0.3 + (q * (f[6] - 0.6)) / n;
        stick(solid, f, RED, u, r.low / 2, 0.12, 0.6, r.low, 0.34);
        stick(solid, f, 0x8d92a0, u, 0.25, 0.14, 0.8, 0.5, 0.4);
        stick(solid, f, 0xf0b02a, u, 4.6, 0.3, 0.5, 0.34, 0.06);
      }
      for (const y of [4.6, r.low - 0.3])
        stick(solid, f, RED, f[6] / 2, y, 0.1, f[6], 0.4, 0.24);
      // Lanterns in a row under the eaves.
      for (let u = 1.6; u < f[6] - 1; u += side === "w" ? 1.5 : 2.2) {
        const [x, z] = spot(f, u, 0.72);
        lantern(x, r.low - 1.1, z, round(u) % 3 ? 0xff4a2c : 0xffd08a, 0.36);
      }
    }
    // The bills of the season on both sides of the doors.
    const f = FACE.w(b);
    for (const [u, k] of [
      [3.4, 0],
      [8.6, 1],
      [f[6] - 8.6, 2],
      [f[6] - 3.4, 3],
    ]) {
      stick(solid, f, 0xf0b02a, u, 3.9, 0.14, 4.5, 6.6, 0.24);
      sheet(signs, f, u - 2.05, u + 2.05, 0.8, 7, 0.3, BILL(k));
      stick(neon, f, 0xfff0c8, u, 7.35, 0.5, 4, 0.1, 0.2);
      const [x, z] = spot(f, u, 2.6);
      pools.add(0xffb060, x, 0.05, z, 3, 1, 3.4);
    }
    // In both gables: a lattice, a great crest, and light behind it.
    for (const e of [-1, 1]) {
      const x = e > 0 ? r.x1 : r.x0,
        o = e * 0.1;
      for (let z = -14; z <= 14; z += 2) {
        const h = roofAt(r, r.z + z) - 1.2;
        if (h > r.low + 0.4)
          solid.add(RED, x + o, (r.low + h) / 2, r.z + z, 0.2, h - r.low, 0.24);
      }
      solid.add(RED, x + o, 11.2, r.z, 0.24, 0.34, 27);
      medal(hull, 0xf0b02a, x + e * 0.26, 14, r.z, 3.5);
      medal(hull, 0x8a1f2c, x + e * 0.29, 14, r.z, 3.1);
      medal(shine, PAPER, x + e * 0.32, 14, r.z, 2.1);
      medal(shine, 0xff5a34, x + e * 0.35, 14, r.z, 1.6);
      for (const y of [-0.9, -0.3, 0.3, 0.9])
        neon.add(PAPER, x + e * 0.36, 14 + y, r.z, 0.06, 0.1, 2.7);
      for (const y of [-1.9, 1.9])
        solid.add(DARK, x + e * 0.36, 14 + y, r.z, 0.1, 0.5, 1.6);
      halos.add(0xff8a4a, x + e * 2, 13, r.z, 30, 22, 1);
    }
    // Banners down the front, in the three colours of the house.
    for (const s of [-1, 1])
      [0x6a2a8a, 0xf0a02a, 0x1f8a7a].forEach((c, k) => {
        const z = r.z + s * (12.1 + k * 1);
        solid.add(c, r.x1 + 0.3, 5.9, z, 0.06, 4.6, 0.94);
      });
    for (const z of [r.z - 19, r.z + 19])
      street.put(
        "kb-casks",
        r.x1 + 0.1,
        0,
        z < r.z ? 213.6 : 258.4,
        PI / 2,
        0.9,
      );
  }
  {
    // The porch: a wave of tiles on posts, gold along its edge, doors of light.
    const { x0, x1, z, hz } = PORCH,
      N = 32;
    for (let k = 0; k < N; k++) {
      const a = z - hz - 0.4 + (k * (2 * hz + 0.8)) / N,
        b = z - hz - 0.4 + ((k + 1) * (2 * hz + 0.8)) / N,
        [p, q] = [porchAt(a) + 0.03, porchAt(b) + 0.03],
        o = x1 + 0.3;
      hull.add(
        [x0, p, a],
        [o, p, a],
        [o, q, b],
        [x0, q, b],
        1,
        1,
        k % 2 ? TILE : RIB,
      );
      hull.add(
        [o, p - 0.5, a],
        [o, q - 0.5, b],
        [o, q + 0.05, b],
        [o, p + 0.05, a],
        1,
        1,
        0xf0b02a,
      );
      hull.add(
        [o - 0.1, 4.3, a],
        [o - 0.1, 4.3, b],
        [o - 0.1, q - 0.5, b],
        [o - 0.1, p - 0.5, a],
        1,
        1,
        0x8a1f2c,
      );
      shine.add(
        [o + 0.03, p - 0.62, a],
        [o + 0.03, q - 0.62, b],
        [o + 0.03, q - 0.52, b],
        [o + 0.03, p - 0.52, a],
        1,
        1,
        PAPER,
      );
    }
    solid.add(0xa83a2c, (x0 + x1) / 2, 4.4, z, x1 - x0, 0.22, hz * 2);
    medal(hull, 0xf0b02a, x1 + 0.34, 6.3, z, 1.35);
    medal(shine, 0xff5a34, x1 + 0.38, 6.3, z, 1.05);
    for (const y of [-0.5, 0, 0.5])
      neon.add(PAPER, x1 + 0.4, 6.3 + y, z, 0.05, 0.1, 1.7);
    solid.add(DARK, x0 + 0.1, 2.1, z, 0.3, 4.2, 9);
    neon.add(0xffcf8a, x0 + 0.27, 1.9, z, 0.06, 3.6, 8.2);
    for (let k = -4; k <= 4; k++)
      solid.add(
        k % 2 ? 0x5a2420 : DARK,
        x0 + 0.34,
        1.9,
        z + k * 1,
        0.08,
        3.7,
        k % 2 ? 0.1 : 0.2,
      );
    for (let k = 0; k < 8; k++)
      solid.add(
        [0x6a2a8a, 0xf0a02a, 0x1f8a7a][k % 3],
        x0 + 0.5,
        3.6,
        z - 3.9 + k * 1.1,
        0.05,
        1.1,
        1.06,
      );
    for (let k = -4; k <= 4; k++)
      lantern(x1 - 0.2, 3.75, z + k * 2.2, k % 2 ? 0xffd08a : 0xff4a2c, 0.4);
    for (const s of [-1, 1]) lantern(x1 - 2.6, 3.3, z + s * 2, 0xff5a34, 0.7);
    pools.add(0xffb060, x1 + 1, 0.05, z, 9, 1, 11);
    halos.add(0xffa050, x1, 5, z, 22, 14, 1);
  }

  // --------------------------------------------------------------- the shrine
  {
    const r = ROOFS[1],
      b = sizeOf(r.x0 + 1, r.x1 - 1, r.z - 4.6, r.z + 4.6);
    roof(r, {
      tile: 0x3a6a5a,
      rib: 0x5a9078,
      edge: 0xb83226,
      gable: PLASTER,
      over: 0.9,
    });
    solid.add(
      0x5a2a22,
      (r.x0 + r.x1) / 2,
      3.3,
      r.z,
      r.x1 - r.x0 - 0.3,
      4.2,
      r.hz * 2 - 0.3,
    );
    const whole = sizeOf(r.x0, r.x1, r.z - r.hz, r.z + r.hz);
    for (const side of "nswe") {
      const f = FACE[side](whole),
        n = round(f[6] / 2.4);
      for (let q = 0; q <= n; q++)
        stick(
          solid,
          f,
          RED,
          0.2 + (q * (f[6] - 0.4)) / n,
          3.3,
          0,
          0.36,
          4.2,
          0.36,
        );
      for (const y of [1.5, 4.9])
        stick(solid, f, RED, f[6] / 2, y, 0.02, f[6], 0.28, 0.26);
      for (let q = 0; q < n; q++) {
        const u = 0.2 + ((q + 0.5) * (f[6] - 0.4)) / n;
        stick(neon, f, 0xffdca0, u, 3.2, -0.08, 1.6, 2.6, 0.1);
        for (const o of [-0.5, 0, 0.5])
          stick(solid, f, 0x3a221a, u + o, 3.2, 0, 0.07, 2.6, 0.06);
        for (const y of [2.5, 3.2, 3.9])
          stick(solid, f, 0x3a221a, u, y, 0, 1.6, 0.06, 0.06);
      }
    }
    // The rope, its bell, the box for coins.
    const z = r.z - r.hz - 0.5;
    solid.add(0xe8d8a8, b.x, 4.6, z, 5, 0.36, 0.36);
    for (const k of [-1.6, -0.5, 0.5, 1.6])
      solid.add(0xffffff, b.x + k, 4.2, z, 0.3, 0.6, 0.05);
    solid.add(0xd23a2c, b.x, 3.2, z, 0.14, 2.6, 0.14);
    neon.add(GOLD, b.x, 4.4, z - 0.1, 0.5, 0.5, 0.5);
    solid.add(0x5a3422, b.x, 1.7, z - 0.1, 2, 1, 0.8);
    for (const s of [-1, 1]) {
      street.put("kb-fox", b.x + s * 4.6, 0, 319.6, PI);
      lantern(b.x + s * 3, 4.5, z, 0xffd08a, 0.34);
      street.put("stone", b.x + s * 7.2, 0, 316.4);
    }
    halos.add(0xffb060, b.x, 4, z - 1, 18, 12, 1);
    pools.add(0xffb060, b.x, 1.24, 325.2, 7, 1, 3);
    for (const [x, z, t, k] of [
      [-339, 304, MAPLE, 1.45],
      [-321.6, 303, PINK, 0.9],
      [-341.6, 313, MAPLE, 0.9],
      [-321, 316, MOSS, 1],
      [-321.4, 340, PINK, 1.15],
      [-322.6, 332, MAPLE, 0.8],
    ])
      street.put("tree", x, 0, z, x + z, k, abs(round(z)) & 1, ...t);
    for (const [x, z] of [
      [-325.6, 313.2],
      [-328, 300],
      [-335.4, 300],
    ]) {
      street.put("stone", x, 0, z);
      pools.add(0xffa050, x, 0.05, z, 2.6, 1, 2.6);
    }
    for (let i = 0; i < 52; i++) {
      const along = i < 30,
        x = along ? -343.4 + rnd() * 1.2 : -319.2 + rnd() * 0.8,
        z = along ? 294 + rnd() * 29 : 300 + rnd() * 44;
      if (clear(x, z, 0.1)) street.put("bamboo", x, 0, z, i, 0.9 + rnd() * 0.5);
    }
  }

  // ------------------------------------------------------- solids of its own
  for (const b of boxes) {
    const { kind } = b;
    if (kind === "kb-pillar") {
      block(b, RED);
      solid.add(0x8d92a0, b.x, 0.3, b.z, 1, 0.6, 1);
      solid.add(0xf0b02a, b.x, 3.9, b.z, 1, 0.34, 1);
    } else if (kind === "kb-bridge") {
      block(b, RED);
      solid.add(
        0x9a5a3c,
        b.x,
        b.top + 0.015,
        b.z,
        b.hx * 2,
        0.03,
        b.hz * 2 - 0.3,
      );
      for (let u = -2.6; u < 3; u += 0.65)
        solid.add(
          0x7a432c,
          b.x + u,
          b.top + 0.035,
          b.z,
          0.06,
          0.02,
          b.hz * 2 - 0.3,
        );
      for (const s of [-1, 1]) {
        for (const u of [-2.9, 0, 2.9])
          (solid.add(
            RED,
            b.x + u,
            b.top + 0.1,
            b.z + s * 2.16,
            0.24,
            1.1,
            0.16,
          ),
            solid.add(
              0xf0b02a,
              b.x + u,
              b.top + 0.68,
              b.z + s * 2.16,
              0.26,
              0.12,
              0.2,
            ));
        lantern(b.x - s * 2.9, b.top - 0.9, b.z + s * 2.4, 0xffb84a, 0.3);
      }
      pools.add(0xff9a5a, b.x, 0.05, b.z + 3.4, 4, 1, 3);
    } else if (kind === "kb-wall") {
      block(b, PLASTER);
      const long = b.hz * 2;
      for (let u = -b.hz + 1; u < b.hz; u += 3.2)
        solid.add(0x4a2c24, b.x, 1.4, b.z + u, b.hx * 2 + 0.1, 2.8, 0.22);
      solid.add(0x5a5260, b.x, 0.35, b.z, b.hx * 2 + 0.12, 0.7, long);
      solid.add(TILE, b.x, b.top - 0.02, b.z, b.hx * 2 + 0.5, 0.14, long);
      solid.add(0x21424f, b.x, b.top + 0.1, b.z, 0.3, 0.14, long);
    } else if (kind === "kb-post") {
      block(b, RED);
      solid.add(INK, b.x, 0.35, b.z, 0.6, 0.7, 0.6);
    } else if (kind === "kb-torii") {
      block(b, RED);
      solid.add(INK, b.x, b.top + 0.06, b.z, b.hx * 2 + 0.7, 0.16, 0.8);
      for (const s of [-1, 1])
        solid.add(
          INK,
          b.x + s * (b.hx + 0.3),
          b.top + 0.17,
          b.z,
          0.5,
          0.16,
          0.8,
        );
      solid.add(RED, b.x, 3.8, b.z, b.hx * 2 - 0.6, 0.28, 0.26);
      solid.add(0xf0b02a, b.x, 4.2, b.z - 0.2, 0.6, 0.66, 0.1);
      for (const s of [-1, 1])
        if (round(b.z) % 8 < 4)
          lantern(b.x + s * 2.2, 3.1, b.z, 0xffb84a, 0.28);
      pools.add(0xff7a4a, b.x, 0.05, b.z + 2, 3.6, 1, 2);
    } else if (kind === "kb-terrace") {
      block(b, 0x8d8a92);
      solid.add(
        0xb0acb0,
        b.x,
        b.top - 0.06,
        b.z,
        b.hx * 2 + 0.2,
        0.16,
        b.hz * 2 + 0.2,
      );
      for (const side of "nswe") {
        const f = FACE[side](b);
        for (let u = 0.9; u < f[6]; u += 1.9)
          stick(
            solid,
            f,
            round(u * 7) % 2 ? 0x9c98a0 : 0x7c7882,
            u,
            0.5,
            0.02,
            1.7,
            0.8,
            0.06,
          );
      }
    } else if (kind === "kb-plank") {
      block(b, 0x9a6a44);
      for (const s of [-0.5, 0, 0.5])
        solid.add(
          0x6a4430,
          b.x,
          b.top + 0.01,
          b.z + s * 0.8,
          b.hx * 2,
          0.02,
          0.05,
        );
      for (const e of [-1, 1])
        solid.add(
          0x5a5f72,
          b.x + e * (b.hx - 0.3),
          b.top + 0.02,
          b.z,
          0.16,
          0.05,
          b.hz * 2,
        );
      for (let k = -1; k <= 1; k++)
        lantern(b.x + k * 1.5, b.base - 0.5, b.z, LANTERNS[k + 1], 0.27);
    } else if (kind === "kb-ledge") {
      block(b, 0x8a5a5a);
      solid.add(
        0xd8a46a,
        b.x,
        b.top - 0.05,
        b.z,
        b.hx * 2 + 0.12,
        0.14,
        b.hz * 2 + 0.12,
      );
      neon.add(
        0xffb060,
        b.x,
        0.06,
        b.z,
        b.hx * 2 + 0.06,
        0.06,
        b.hz * 2 + 0.06,
      );
    }
  }
  for (const w of wedges) {
    if (!["kb-bridge", "kb-steps", "kb-bank"].includes(w.kind)) continue;
    const alongX = w.axis === "x",
      half = alongX ? w.hx : w.hz,
      side = alongX ? w.hz : w.hx,
      at = (l, c, y) =>
        alongX ? [w.x + l, y, w.z + c] : [w.x + c, y, w.z + l],
      lo = -w.s * half,
      hi = w.s * half,
      [top, flank] = {
        "kb-bridge": [0x9a5a3c, RED],
        "kb-steps": [0xb0acb0, 0x8d8a92],
        "kb-bank": [0xa8706a, 0x7a4650],
      }[w.kind];
    hull.add(
      at(lo, -side, 0.02),
      at(lo, side, 0.02),
      at(hi, side, w.top + 0.02),
      at(hi, -side, w.top + 0.02),
      1,
      1,
      top,
    );
    for (const c of [-side, side])
      hull.add(
        at(lo, c, 0),
        at(hi, c, 0),
        at(hi, c, w.top),
        at(lo, c, 0.001),
        1,
        1,
        flank,
      );
    const n = w.kind === "kb-bridge" ? 7 : 9;
    for (let k = 1; k < n; k++) {
      const q = (c) => at(lo + ((hi - lo) * k) / n, c, (w.top * k) / n + 0.05);
      bar(
        solid,
        w.kind === "kb-bank" ? 0xd8a46a : 0x7a432c,
        q(-side),
        q(side),
        0.1,
        0.03,
      );
    }
    if (w.kind === "kb-bridge")
      for (const s of [-1, 1]) {
        bar(
          solid,
          RED,
          at(lo * 0.9, s * side, 0.5),
          at(hi, s * side, w.top + 0.6),
          0.12,
        );
        for (const k of [0.1, 0.6]) {
          const [x, y, z] = at(lo + (hi - lo) * k, s * side, w.top * k);
          solid.add(RED, x, y + 0.3, z, 0.16, 0.8, 0.16);
        }
      }
  }

  // --------------------------------------------------------------- the arches
  for (const [x, z, hz, along] of ARCHES) {
    if (along !== "z") {
      const b = sizeOf(x - 4.4, x + 4.4, z - 0.4, z + 0.4);
      for (const s of [-1, 1]) {
        solid.add(RED, x + s * 3.2, 3, z, 0.7, 6, 0.7);
        solid.add(INK, x + s * 3.2, 0.4, z, 0.84, 0.8, 0.84);
        for (const o of [-0.38, 0.38])
          neon.add(PAPER, x + s * 3.2, 3.3, z + o, 0.12, 4.6, 0.06);
        lantern(x + s * 2.1, 5.2, z, 0xff4a2c, 0.5);
      }
      solid.add(INK, x, 6.8, z, 8.8, 1.6, 0.8);
      for (const side of "ns") {
        const f = FACE[side](b);
        sheet(signs, f, 0.25, 8.55, 6.2, 7.4, 0.03, NAME);
        for (const y of [6.08, 7.52])
          stick(neon, f, GOLD, 4.4, y, 0.05, 8.8, 0.1, 0.1);
      }
      solid.add(TILE, x, 7.7, z, 9.6, 0.2, 1.5);
      pools.add(0xff8a4a, x, 0.05, z, 5, 1, 4);
      continue;
    }
    // The great one: a gate of bulbs, a fan of light over it.
    for (const s of [-1, 1]) {
      const q = z + s * hz;
      solid.add(0xb02a34, x, 4, q, 1.4, 8, 1.4);
      solid.add(INK, x, 0.5, q, 1.6, 1, 1.6);
      for (const e of [-1, 1]) {
        for (let y = 1.5; y < 7.8; y += 0.62)
          neon.add(
            round(y * 10) % 4 < 2 ? 0xfff0c0 : 0xffb03a,
            x + e * 0.74,
            y,
            q - s * 0.5,
            0.14,
            0.2,
            0.2,
          );
        sheet(
          signs,
          FACE[e > 0 ? "w" : "e"](sizeOf(x - 0.7, x + 0.7, q - 0.7, q + 0.7)),
          0.3,
          1.1,
          2,
          7,
          0.04,
          SIGN(s > 0 ? 2 : 0),
        );
      }
      lantern(x, 6.3, q - s * 1.5, 0xff4a2c, 0.75);
      lantern(x, 6.3, q + s * 1.5, 0xffb84a, 0.6);
    }
    solid.add(INK, x, 9.3, z, 1.4, 2.6, hz * 2 + 1.4);
    for (const e of [-1, 1]) {
      const f = FACE[e > 0 ? "w" : "e"](
          sizeOf(x - 0.7, x + 0.7, z - hz - 0.7, z + hz + 0.7),
        ),
        px = x + e * 0.78;
      sheet(signs, f, 0.5, f[6] - 0.5, 8.35, 10.25, 0.05, NAME);
      for (let u = 0.3, k = 0; u < f[6]; u += 0.55, k++)
        for (const y of [8.12, 10.48])
          stick(
            neon,
            f,
            k % 2 ? 0xfff0c0 : 0xff5a8a,
            u,
            y,
            0.08,
            0.2,
            0.2,
            0.14,
          );
      // The fan: blades of colour round a lantern.
      for (let k = 0; k < 14; k++) {
        const a = -PI / 2 + (k * PI) / 14,
          b = a + PI / 14,
          at = (t, r) => [
            px - e * 0.2,
            10.6 + cos(t) * r * 0.78,
            z + sin(t) * r,
          ];
        shine.add(
          at(a, 1.8),
          at(b, 1.8),
          at(b, 5.6),
          at(a, 5.6),
          1,
          1,
          [0xff3a5a, 0xffbb19, 0xff7a2a, 0xffe2a0][k % 4],
        );
      }
      medal(hull, 0xb02a34, px - e * 0.1, 10.9, z, 2.1);
      medal(shine, PAPER, px - e * 0.06, 10.9, z, 1.5);
      medal(shine, 0xff4a2c, px - e * 0.02, 10.9, z, 1.1);
      halos.add(0xff7a4a, x + e * 2, 9.5, z, 24, 16, 1);
    }
    for (let k = -2; k <= 2; k++)
      lantern(x, 7.2, z + k * 1.9, k % 2 ? 0xffd08a : 0xff4a2c, 0.5);
    pools.add(0xff8a4a, x, 0.05, z, 9, 1, 9);
  }

  // ----------------------------------------------------- signs, one over another
  let turnOf = 0;
  const hang = (f, u, y, h, w = 1) => {
    const k = (turnOf++ * 5) % 8,
      a = spot(f, u, 0.15),
      c = spot(f, u, 0.15 + w),
      uv = SIGN(k);
    for (const e of [-1, 1]) {
      const nx = f[2] * e,
        nz = f[3] * e,
        [l, m] = (f[4] * nz - f[5] * nx > 0 ? [a, c] : [c, a]).map(([x, z]) => [
          x + nx * 0.1,
          z + nz * 0.1,
        ]);
      signs.add(
        [l[0], y, l[1]],
        [m[0], y, m[1]],
        [m[0], y + h, m[1]],
        [l[0], y + h, l[1]],
        uv[0] + uv[2],
        uv[1] + uv[3],
        0xffffff,
        1,
        uv[0],
        uv[1],
      );
    }
    stick(solid, f, INK, u, y + h / 2, 0.15 + w / 2, 0.18, h + 0.12, w + 0.1);
    if (turnOf % 3 === 0) {
      const [x, z] = spot(f, u, 0.8);
      halos.add([HOT, GOLD, VIOLET, CYAN][k % 4], x, y + h / 2, z, 5, h + 2, 1);
    }
  };
  for (const [x0, x1, z0, z1, top, , open] of layout.towers) {
    const b = sizeOf(x0, x1, z0, z1, top);
    for (const side of open) {
      const f = FACE[side](b);
      // A column of signs on both corners, a plate for every floor between.
      for (let y = 8.2; y < top - 4; y += 4.1)
        for (const u of [0.6, f[6] - 0.6]) hang(f, u, y, 3.8, 1.25);
      for (let y = 5.2, k = 0; y < top - 2; y += 3.1, k++) {
        const u = f[6] / 2 + (k % 2 ? 1.6 : -1.6);
        stick(solid, f, INK, u, y, 0.18, 4, 1.5, 0.34);
        sheet(
          small,
          f,
          u - 1.9,
          u + 1.9,
          y - 0.65,
          y + 0.65,
          0.37,
          PLATE((k * 5 + turnOf) % 16),
        );
      }
    }
    // A bill or a name on the roof, held up on a frame.
    const f = FACE[open[0]](b);
    for (const u of [2, f[6] - 2])
      stick(solid, f, 0x4a4258, u, top + 2.6, -1.4, 0.24, 5.2, 0.24);
    stick(solid, f, INK, f[6] / 2, top + 3.6, -1.1, f[6], 3.2, 0.4);
    for (const s of ["f", "b"]) {
      const g =
          s === "f" ? f : FACE[{ n: "s", s: "n", w: "e", e: "w" }[open[0]]](b),
        o = s === "f" ? -0.86 : 1.34 - (abs(f[2]) ? z1 - z0 : x1 - x0);
      sheet(
        small,
        g,
        0.3,
        f[6] - 0.3,
        top + 2.2,
        top + 5,
        o,
        PLATE((turnOf * 3) % 16),
      );
      for (const y of [top + 2.05, top + 5.15])
        stick(neon, g, HOT, f[6] / 2, y, o, f[6], 0.14, 0.1);
    }
    halos.add(HOT, b.x, top + 3, b.z, 18, 14, 1);
  }
  // Every front of a house that looks at a lane: small bars beside its shop, a plate
  // and a lantern over each, and signs above.
  const taken = (x, z) =>
    layout.places.some((q) => hypot(q.at[0] - x, q.at[1] - z) < 3.6);
  layout.buildings.forEach(([x0, x1, z0, z1, top, , open], i) => {
    const b = sizeOf(x0, x1, z0, z1, top);
    for (const side of "nswe") {
      const f = FACE[side](b),
        len = f[6],
        shop = open.includes(side),
        out = spot(f, len / 2, 2.2);
      if (!clear(out[0], out[1], 0.2)) continue;
      const gaps = shop
        ? [
            [0, len / 2 - 4],
            [len / 2 + 4, len],
          ]
        : [[0, len]];
      for (const [a, e] of gaps) {
        const n = Math.floor((e - a - 0.5) / 3.3);
        for (let k = 0; k < n; k++) {
          const u = a + ((k + 0.5) * (e - a)) / n,
            [px, pz] = spot(f, u, 1.5);
          if (taken(px, pz) || (!shop && (k + i) % 3 === 0)) continue;
          const q = (i * 3 + k * 5 + side.charCodeAt(0)) % 16;
          // One dark frame holds both the front and the plate over it.
          stick(solid, f, INK, u, 2.1, 0.13, 3, 4.2, 0.26);
          sheet(small, f, u - 1.42, u + 1.42, 0.05, 3.1, 0.28, FRONT(q % 8));
          sheet(small, f, u - 1.38, u + 1.38, 3.28, 4.14, 0.28, PLATE(q));
          if (q % 4 === 0) {
            const [lx, lz] = spot(f, u + 1.55, 0.5);
            lantern(lx, 2.9, lz, LANTERNS[q % 4], 0.33);
          }
          if (q % 3 === 0) pools.add(0xffa050, px, 0.05, pz, 2.6, 1, 2.6);
        }
      }
      if (shop && top > 7.9)
        for (let u = 3.2; u < len - 2.4; u += 4.6)
          hang(f, u, 4.9 + ((u * 7 + i) % 3) * 0.5, min(3.4, top - 5.9), 0.95);
    }
  });

  // --------------------------------------------- lanterns over street and lanes
  const string = (x0, z0, x1, z1, y, n, r = 0.3, sag = 1) => {
    let last;
    for (let k = 0; k <= n; k++) {
      const t = k / n,
        q = [x0 + (x1 - x0) * t, y - 4 * t * (1 - t) * sag, z0 + (z1 - z0) * t];
      if (last && (k % 2 === 0 || k === n))
        (hull.add(
          [last[0], last[1] - 0.03, last[2]],
          [q[0], q[1] - 0.03, q[2]],
          [q[0], q[1] + 0.03, q[2]],
          [last[0], last[1] + 0.03, last[2]],
          1,
          1,
          0x1a1420,
        ),
          (last = q));
      last ??= q;
      if (k && k < n) lantern(q[0], q[1] - r * 1.4, q[2], LANTERNS[k % 4], r);
    }
  };
  for (let x = -157, k = 0; x > -246; x -= 9, k++)
    string(x, 228, x - (k % 2 ? 3 : -3), 244, 7.4, 9, 0.42, 1.3);
  for (const [x, zs] of [
    [-167.5, [156, 176, 198, 216, 250, 274, 291, 310, 334]],
    [-187.5, [156, 170, 190, 212, 224, 250, 266, 290, 305, 328]],
    [-208.5, [157, 178, 193, 214, 254, 270, 288, 312, 332]],
    [-229.5, [157, 172, 186, 204, 256, 274, 290, 316, 330]],
    [-251, [158, 182, 204, 272, 296, 312, 334]],
  ])
    for (const z of zs) string(x - 2.6, z, x + 2.6, z + 1.4, 5, 4, 0.3, 0.5);
  for (const z of [158, 184, 300]) string(-277, z, -272, z, 5, 4, 0.3, 0.5);

  // ------------------------------------------------------------ the waterside
  for (let z = 154, k = 0; z < 344; z += 9.5, k++) {
    for (const [x, t] of [
      [-297.3, PINK],
      [-314.4, MAPLE],
    ]) {
      if (!clear(x, z, 0.5) || (x < -310 && z > 260)) continue;
      if ((k + (x < -310)) % 2)
        street.put("tree", x, 0, z, k, 0.94, k & 1, ...t);
      else {
        street.put("lamp", x, 0, z, 0, 1, 0xffc88a, 0x3a2a3a, 4.4, "park");
        pools.add(0xffb878, x, 0.05, z, 5, 1, 5);
        halos.add(0xffb878, x, 4.8, z, 4.4, 4.4, 1);
      }
    }
    if (k % 2 && clear(-305.3, z, 0.2)) street.put("bollard", -305.3, 0, z);
  }
  for (const [x, z, a] of [
    [-299, 221, 1],
    [-299, 249, 1],
    [-316, 228, 0],
  ])
    street.put("bench", x, 0, z, a ? -PI / 2 : PI / 2);

  // ------------------------------------------------------ poles, wires, clutter
  for (const line of [
    [
      [-166, 149.5],
      [-166, 167],
      [-166, 189],
      [-166, 206],
    ],
    [
      [-189, 263],
      [-189, 279],
      [-189, 297],
      [-189, 318],
    ],
    [
      [-210, 166],
      [-210, 185],
      [-210, 203],
    ],
    [
      [-231, 281],
      [-231, 300],
      [-231, 322],
    ],
  ])
    line.forEach(
      (q, i) => (
        street.put("pole", q[0], 0, q[1], PI / 2),
        i && wire(line[i - 1], q)
      ),
    );
  const things = [
    ["crates", 0xd8a03a, 0x3a7ac8, 0xc8483a],
    ["standing", 0xff5a34],
    ["menu"],
    ["pot", 0xb8603a, ...MOSS],
    ["bike", 0x3ab8a0],
    ["standing", 0xc05aff],
    ["bins"],
    ["scooter", 0xe85a4a],
    ["pot", 0x3a5a78, ...PINK],
    ["drum", 0x2f6f9a],
  ];
  layout.buildings.forEach(([x0, x1, z0, z1], i) => {
    const b = sizeOf(x0, x1, z0, z1);
    [..."nswe"].forEach((side, k) => {
      const f = FACE[side](b),
        u = (i * 3 + k * 5) % 2 ? 0.9 : f[6] - 0.9,
        [what, ...how] = things[(i * 3 + k * 7) % things.length],
        flat = what === "bike" || what === "scooter",
        [x, z] = spot(f, flat ? max(1.6, min(f[6] - 1.6, u)) : u, 0.75),
        [fx, fz] = spot(f, u, 2);
      if (!clear(fx, fz, 0.1) || !clear(x, z, 0.1) || taken(x, z)) return;
      street.put(
        what,
        x,
        0,
        z,
        atan2(f[4], f[5]) + (flat ? 0 : 0.2),
        0.92,
        ...how,
      );
    });
  });
  for (const z of [230.6, 241.6])
    for (let x = -160, k = 0; x > -244; x -= 14, k++)
      if (clear(x, z, 0.3))
        street.put(
          ...[
            ["trough", x, 0, z, 0, 1, 0x7a4650, [0xffc23a, 0xff6a9a]],
            ["bench", x, 0, z, z > 236 ? PI : 0],
          ][k % 2],
        );
  // Colour on the wet stones.
  for (const [x, z, c] of [
    [-158, 234, HOT],
    [-172, 239, VIOLET],
    [-188, 233, GOLD],
    [-200, 239, CYAN],
    [-214, 234, HOT],
    [-226, 239, 0xff7a3a],
    [-167.5, 300, VIOLET],
    [-187.5, 300, HOT],
    [-208.5, 310, CYAN],
    [-229.5, 268, HOT],
    [-187.5, 208, CYAN],
    [-208.5, 200, HOT],
    [-167.5, 180, GOLD],
    [-251, 190, VIOLET],
    [-251, 300, GOLD],
    [-309, 200, 0xff9a5a],
    [-309, 236, 0xff6a5a],
    [-309, 290, 0xffb060],
  ])
    pools.add(new T.Color(c).multiplyScalar(0.7).getHex(), x, 0.05, z, 5, 1, 7);

  // -------------------------------------------------------------------- meshes
  const two = T.DoubleSide;
  hull.mesh(scene, new T.MeshStandardMaterial({ side: two, roughness: 0.7 }));
  shine.mesh(scene, new T.MeshBasicMaterial({ side: two, fog: false }));
  signs.mesh(
    scene,
    new T.MeshBasicMaterial({ map: art(), side: two, fog: false }),
  );
  small.mesh(scene, new T.MeshBasicMaterial({ map: fronts(), side: two }));
}
export default {
  kinds: [
    "kb-roof",
    "kb-porch",
    "kb-pillar",
    "kb-arch",
    "kb-crest",
    "kb-bridge",
    "kb-wall",
    "kb-post",
    "kb-torii",
    "kb-terrace",
    "kb-steps",
    "kb-plank",
    "kb-bank",
    "kb-ledge",
  ],
  ground: flat(ground),
  dress,
};
