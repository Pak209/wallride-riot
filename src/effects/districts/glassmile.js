// The look of the Glass Mile. Its layout is in src/maps/districts/glassmile.js; what a
// look is made of is told in index.js beside this.
import * as T from "three";
import { paint, rnd, Quads, FONT, INK, HOT, CYAN, GOLD } from "../paint.js";
import {
  FACE,
  SHADE,
  spot,
  stick,
  sheet,
  grey,
  say,
  fontOf,
} from "../town-parts.js";
import { learn, box, rod, slab, wheel } from "../street.js";
import { BAY, STOREY, afar } from "../facade.js";
import { groundAt, collide } from "../../core/world.js";
import layout, {
  CROSS,
  LENS,
  OFFICES,
  BOARDS,
  PARKED,
} from "../../maps/districts/glassmile.js";
import { flat } from "./kabuki.js";
const { sin, cos, PI, max, min, round, atan2, abs } = Math;
const WHITE = 0xf1f4fa,
  PALE = 0xc9d3e6,
  STEEL = 0x6c7896,
  NIGHT = 0x1c2440,
  SEA = 0x2fd0c8,
  LEAF = [0x4f9a68, 0x63b57c, 0x3d8258],
  ROSE = [0xff9fc0, 0xffc0d4, 0xff82ac];

// ------------------------------------------------------------------ pictures
// One sheet: four wide pictures, four tall ones, and a line of news. All names
// and figures are made up.
const WIDE = (i) => [(i % 2) / 2, i < 2 ? 0.75 : 0.5, 0.5, 0.25],
  TALL = (i) => [i / 4, 0.125, 0.25, 0.375];
const pictures = () =>
  paint(1024, 1024, (g) => {
    const at = (x, y, w, h, draw) => {
        g.save();
        g.beginPath();
        g.rect(x, y, w, h);
        g.clip();
        g.translate(x, y);
        draw(w, h);
        g.restore();
      },
      fade = (w, h, ...c) => {
        const k = g.createLinearGradient(0, 0, w * 0.3, h);
        c.forEach((q, i) => k.addColorStop(i / (c.length - 1), q));
        g.fillStyle = k;
        g.fillRect(0, 0, w, h);
      },
      dot = (c, x, y, r, s = 1) => {
        g.fillStyle = c;
        g.beginPath();
        g.ellipse(x, y, r, r * s, 0, 0, 7);
        g.fill();
      },
      poly = (c, ...p) => {
        g.fillStyle = c;
        g.beginPath();
        p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.fill();
      },
      text = (
        s,
        x,
        y,
        px,
        c,
        font = "italic 900 " + px + "px " + FONT,
        wide = 480,
      ) => {
        g.font = font;
        g.fillStyle = c;
        g.fillText(s, x, y, wide);
      };
    g.textBaseline = "middle";
    // Puffkin, a round fellow with headphones, before rays of colour.
    at(0, 0, 512, 256, (w, h) => {
      fade(w, h, "#ffd23c", "#ff8a3c");
      for (let i = 0; i < 12; i++)
        poly(
          i % 2 ? "#ffe26a" : "#ff9f45",
          [150, 140],
          [150 + cos(i / 1.91) * 600, 140 + sin(i / 1.91) * 600],
          [150 + cos((i + 1) / 1.91) * 600, 140 + sin((i + 1) / 1.91) * 600],
        );
      dot("#2a1c48", 52, 138, 34, 1.3);
      dot("#2a1c48", 248, 138, 34, 1.3);
      g.strokeStyle = "#2a1c48";
      g.lineWidth = 18;
      g.beginPath();
      g.arc(150, 138, 100, PI, 0);
      g.stroke();
      dot("#ffffff", 150, 152, 96, 0.92);
      dot("#2a1c48", 112, 142, 12, 1.5);
      dot("#2a1c48", 188, 142, 12, 1.5);
      dot("#ffffff", 116, 134, 4);
      dot("#ffffff", 192, 134, 4);
      dot("#ff9fb8", 84, 172, 15, 0.7);
      dot("#ff9fb8", 216, 172, 15, 0.7);
      g.lineWidth = 7;
      g.beginPath();
      g.arc(150, 162, 22, 0.3, PI - 0.3);
      g.stroke();
      text("PUFFKIN", 286, 110, 66, "#2a1c48", undefined, 216);
      text(
        say("まるい音", "SOUND IS ROUND"),
        288,
        168,
        30,
        "#ffffff",
        fontOf(30),
        210,
      );
    });
    // Zippelo wheels: a comet over a night of hills.
    at(512, 0, 512, 256, (w, h) => {
      fade(w, h, "#1a1a5e", "#5a2a9c", "#ff5a8a");
      for (let i = 0; i < 40; i++)
        dot("#ffffff", rnd() * w, rnd() * 150, 1 + rnd() * 1.6);
      for (let i = 0; i < 6; i++)
        poly(
          ["#19e3f2", "#ffffff", "#ffbb19", "#ff2f7d", "#19e3f2", "#ffffff"][i],
          [512, -10 + i * 14],
          [370, 84 + i * 9],
          [370, 92 + i * 9],
          [512, 2 + i * 14],
        );
      dot("#10122e", 340, 112, 62);
      dot("#ffbb19", 340, 112, 48);
      dot("#10122e", 340, 112, 24);
      dot("#ffffff", 340, 112, 10);
      for (let i = 0; i < 5; i++)
        dot("#10122e", 340 + cos(i * 1.257) * 36, 112 + sin(i * 1.257) * 36, 6);
      poly(
        "#141238",
        [0, 256],
        [0, 200],
        [110, 170],
        [230, 214],
        [360, 186],
        [512, 222],
        [512, 256],
      );
      text("ZIPPELO", 26, 84, 70, "#ffffff", undefined, 250);
      text(
        say("星より速く", "FASTER THAN STARS"),
        30,
        140,
        28,
        "#ffd23c",
        fontOf(28),
        240,
      );
    });
    // Aeroloon: airships over the clouds.
    at(0, 256, 512, 256, (w, h) => {
      fade(w, h, "#2ab8e8", "#9be8f0", "#fff0d0");
      for (const [x, y, r] of [
        [60, 226, 50],
        [140, 240, 64],
        [250, 236, 58],
        [350, 246, 70],
        [460, 230, 62],
      ])
        dot("#ffffff", x, y, r, 0.7);
      for (const [x, y, k, c] of [
        [368, 104, 1, "#ff5a4a"],
        [470, 46, 0.34, "#ffbb19"],
      ]) {
        poly(
          "#2a3a6e",
          [x + 90 * k, y - 40 * k],
          [x + 138 * k, y - 56 * k],
          [x + 130 * k, y + 56 * k],
          [x + 90 * k, y + 36 * k],
        );
        dot(c, x, y, 112 * k, 0.46);
        dot("#ffffff", x, y + 2 * k, 112 * k, 0.12);
        g.fillStyle = "#2a3a6e";
        g.fillRect(x - 34 * k, y + 48 * k, 68 * k, 20 * k);
      }
      text("AEROLOON", 20, 74, 54, "#14305e", undefined, 230);
      text(
        say("雲の上でお茶を", "TEA ABOVE CLOUDS"),
        24,
        122,
        26,
        "#ffffff",
        fontOf(26),
        220,
      );
    });
    // Starwhale: a whale that carries a town through the deep.
    at(512, 256, 512, 256, (w, h) => {
      fade(w, h, "#04284e", "#0a7a8c", "#19d8c0");
      for (let i = 0; i < 26; i++) {
        g.strokeStyle = "rgba(255,255,255,.35)";
        g.lineWidth = 2;
        g.beginPath();
        g.arc(rnd() * w, rnd() * h, 3 + rnd() * 9, 0, 7);
        g.stroke();
      }
      poly(
        "#123a78",
        [330, 130],
        [440, 60],
        [506, 40],
        [480, 92],
        [508, 140],
        [430, 130],
      );
      dot("#1d56a8", 250, 140, 150, 0.46);
      dot("#e8f6ff", 220, 176, 118, 0.24);
      dot("#ffffff", 150, 130, 9);
      dot("#04284e", 149, 130, 5);
      for (let i = 0; i < 7; i++) {
        const a = 190 + i * 20,
          b = 18 + ((i * 37) % 30);
        g.fillStyle = i % 2 ? "#ffe2a0" : "#ff8ab0";
        g.fillRect(a, 82 - b, 16, b + 6);
        g.fillStyle = "#04284e";
        g.fillRect(a + 4, 88 - b, 4, 5);
      }
      text("STARWHALE", 24, 222, 50, "#ffffff", undefined, 300);
      text(
        say("深海ライブ", "LIVE AT DEPTH"),
        340,
        224,
        24,
        "#ffe2a0",
        fontOf(24),
        160,
      );
    });
    // Tall ones. Somebody in mirror glasses.
    at(0, 512, 256, 384, (w, h) => {
      fade(w, h, "#ff3f7a", "#ffa03c");
      dot("#ffd84a", 128, 150, 104);
      poly(
        "#1a1438",
        [40, 384],
        [64, 290],
        [110, 268],
        [150, 268],
        [196, 292],
        [222, 384],
      );
      poly(
        "#f2b48c",
        [104, 210],
        [152, 210],
        [156, 284],
        [128, 300],
        [102, 284],
      );
      dot("#f2b48c", 128, 168, 52, 1.24);
      poly(
        "#1a1438",
        [66, 180],
        [62, 110],
        [100, 74],
        [160, 70],
        [198, 108],
        [192, 180],
        [178, 130],
        [120, 118],
        [82, 136],
      );
      poly(
        "#19e3f2",
        [76, 156],
        [182, 150],
        [176, 184],
        [140, 186],
        [128, 168],
        [116, 188],
        [82, 186],
      );
      poly("#ffffff", [90, 158], [108, 157], [96, 184], [86, 184]);
      poly("#c8324e", [112, 212], [128, 206], [146, 212], [128, 222]);
      text("MIRELLO", 20, 344, 50, "#ffffff", undefined, 216);
    });
    // A can of Fizzaru.
    at(256, 512, 256, 384, (w, h) => {
      fade(w, h, "#9cf23c", "#12b88a");
      for (let i = 0; i < 34; i++)
        dot("rgba(255,255,255,.5)", rnd() * w, rnd() * h, 3 + rnd() * 11);
      g.save();
      g.translate(128, 196);
      g.rotate(-0.16);
      g.fillStyle = "#d8dce8";
      g.fillRect(-54, -126, 108, 250);
      g.fillStyle = "#ff3a5a";
      g.fillRect(-60, -108, 120, 214);
      g.fillStyle = "#ffffff";
      g.fillRect(-50, -108, 12, 214);
      dot("#ffe23c", 0, -6, 48);
      dot("#ff8a1a", 0, -6, 36);
      g.restore();
      text("FIZZARU", 20, 344, 50, "#0c3a34", undefined, 216);
    });
    // Echodrome: a night of music.
    at(512, 512, 256, 384, (w, h) => {
      fade(w, h, "#16083c", "#3a1a8c");
      for (let i = 0; i < 13; i++) {
        const b = 40 + abs(sin(i * 1.9) * 150);
        for (let y = 0; y < b; y += 13) {
          g.fillStyle = `hsl(${180 + i * 11 + y * 0.4} 95% 62%)`;
          g.fillRect(14 + i * 18, 268 - y, 13, 9);
        }
      }
      for (let r = 1; r < 5; r++) {
        g.strokeStyle = "#ffffff" + "4c";
        g.lineWidth = 3;
        g.beginPath();
        g.arc(128, 86, r * 15, 0, 7);
        g.stroke();
      }
      dot("#ff2f9d", 128, 86, 14);
      text("ECHODROME", 16, 318, 40, "#ffffff", undefined, 224);
      text(
        say("終電まで", "TILL LAST TRAIN"),
        18,
        356,
        22,
        "#19e3f2",
        fontOf(22),
        210,
      );
    });
    // Numora: towers of paper, quiet and white.
    at(768, 512, 256, 384, (w, h) => {
      fade(w, h, "#f4f8ff", "#b8d4f8");
      poly("#3a6af0", [50, 284], [50, 130], [110, 80], [110, 284]);
      poly("#6a9aff", [110, 284], [110, 80], [150, 116], [150, 284]);
      poly("#ff5a7a", [150, 284], [150, 170], [206, 130], [206, 284]);
      dot("#ffbb19", 192, 76, 28);
      text("NUMORA", 20, 326, 50, "#1a2a5e", undefined, 216);
      text(
        say("街をつくる紙", "CITIES OF PAPER"),
        22,
        362,
        20,
        "#3a6af0",
        fontOf(20),
        210,
      );
    });
    // The news that runs round the ring.
    at(0, 896, 1024, 128, (w, h) => {
      g.fillStyle = "#0a0e24";
      g.fillRect(0, 0, w, h);
      text("KAGARI TONIGHT", 20, 66, 74, "#19e3f2", undefined, 400);
      text(
        say("すべる人に道をゆずろう", "GIVE WAY TO SKATERS"),
        450,
        66,
        60,
        "#ffbb19",
        fontOf(60),
        380,
      );
      poly(
        "#ff2f7d",
        [864, 26],
        [904, 64],
        [864, 102],
        [894, 102],
        [934, 64],
        [894, 26],
      );
      poly(
        "#ff2f7d",
        [924, 26],
        [964, 64],
        [924, 102],
        [954, 102],
        [994, 64],
        [954, 26],
      );
    });
  });

// A wall of glass from afar, over the whole width of a sheet: four storeys by eight
// bays of 2.6 m, the evening sky in it, and somebody still at work here and there.
// Below it eight shop windows.
const PANES = (w, floors) => [0, 0.5, w / 20.8, floors / 8],
  WINDOW = (i) => [(i % 4) / 4, i < 4 ? 0.25 : 0, 0.25, 0.25];
const panes = () =>
  paint(1024, 1024, (g) => {
    for (let r = 0; r < 4; r++) {
      const y = r * 128,
        k = g.createLinearGradient(0, y, 0, y + 128);
      k.addColorStop(0, "#9fd4f2");
      k.addColorStop(0.5, "#5a9ccc");
      k.addColorStop(1, "#3c74aa");
      g.fillStyle = k;
      g.fillRect(0, y, 1024, 128);
      for (let c = 0; c < 16; c++) {
        const t = rnd();
        if (t > 0.78) {
          g.fillStyle = t > 0.95 ? "#c8fbff" : "#ffdf9e";
          g.fillRect(c * 64, y + 24, 64, 84);
          g.fillStyle = "rgba(90,60,70,.4)";
          g.fillRect(c * 64, y + 72 + rnd() * 20, 64, 36);
        } else {
          g.fillStyle = `rgba(${t < 0.4 ? "255,255,255" : "20,40,100"},${0.04 + rnd() * 0.14})`;
          g.fillRect(c * 64, y, 64, 128);
        }
      }
      g.fillStyle = "#27507e";
      g.fillRect(0, y + 108, 1024, 20);
      g.fillStyle = "#e4f4ff";
      g.fillRect(0, y + 104, 1024, 5);
    }
    for (let c = 0; c < 16; c++) {
      g.fillStyle = c % 2 ? "#4a84b4" : "#dcefff";
      g.fillRect(c * 64, 0, c % 2 ? 3 : 7, 512);
    }
    const oval = (c, x, y, a, b = a) => {
        g.fillStyle = c;
        g.beginPath();
        g.ellipse(x, y, a, b, 0, 0, 7);
        g.fill();
      },
      rect = (c, ...q) => {
        g.fillStyle = c;
        g.fillRect(...q);
      },
      shape = (c, ...q) => {
        g.fillStyle = c;
        g.beginPath();
        q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.fill();
      };
    const backs = [
      ["#ffe9c8", "#ffb87a"],
      ["#d8f6ff", "#6ac4f0"],
      ["#ffe0ee", "#ff8ab8"],
      ["#f0ffd8", "#8ad08a"],
      ["#fff6d0", "#ffc84a"],
      ["#e8e0ff", "#9a7af0"],
      ["#ffe4d0", "#ff8a5a"],
      ["#d8fff4", "#4ac8b8"],
    ];
    backs.forEach(([a, b], i) => {
      g.save();
      g.beginPath();
      g.rect((i % 4) * 256, 512 + (i > 3) * 256, 256, 256);
      g.clip();
      g.translate((i % 4) * 256, 512 + (i > 3) * 256);
      const k = g.createRadialGradient(128, 70, 10, 128, 120, 190);
      k.addColorStop(0, a);
      k.addColorStop(1, b);
      g.fillStyle = k;
      g.fillRect(0, 0, 256, 256);
      rect("rgba(60,30,60,.22)", 0, 214, 256, 42);
      if (i === 0 || i === 5)
        // Dolls in coats.
        for (const [x, c, d] of i
          ? [
              [78, "#2a2c5a", "#19d8c8"],
              [176, "#ff5a7a", "#ffffff"],
            ]
          : [
              [64, "#2f6f9a", "#ffbb19"],
              [132, "#e8452f", "#2a1c48"],
              [200, "#3a8a6a", "#ffe2a0"],
            ]) {
          oval("#fff6ee", x, 62, 13, 17);
          rect("#fff6ee", x - 5, 74, 10, 14);
          shape(c, [x - 24, 90], [x + 24, 90], [x + 32, 168], [x - 32, 168]);
          shape(d, [x - 7, 90], [x + 7, 90], [x, 128]);
          rect("#3a2a48", x - 15, 168, 11, 54);
          rect("#3a2a48", x + 4, 168, 11, 54);
          oval("rgba(40,20,50,.3)", x, 224, 30, 6);
        }
      else if (i === 1 || i === 6)
        // Skates on steps.
        for (let q = 0; q < 6; q++) {
          const x = 46 + (q % 3) * 82,
            y = q < 3 ? 104 : 204,
            c = [
              "#ff3a6a",
              "#2a5af0",
              "#ffbb19",
              "#19c8a8",
              "#7a3af0",
              "#ff7a2a",
            ][(q + i) % 6];
          rect("#ffffff", x - 34, y, 68, 9);
          shape(
            c,
            [x - 20, y - 56],
            [x + 3, y - 56],
            [x + 6, y - 32],
            [x + 28, y - 22],
            [x + 28, y - 13],
            [x - 22, y - 13],
          );
          rect("#22243a", x - 22, y - 13, 50, 4);
          for (const o of [-15, -1, 13, 25])
            oval("#22243a", x + o - 2, y - 5, 5);
        }
      else if (i === 2 || i === 7)
        // Bags and bottles on plinths.
        for (const [x, h] of [
          [58, 70],
          [132, 110],
          [202, 50],
        ]) {
          rect("#ffffff", x - 30, 222 - h, 60, h);
          const c = i === 2 ? "#c8245a" : "#1a5a8a";
          if (x === 132) {
            oval(c, x, 84, 24, 28);
            rect("#ffe2a0", x - 8, 42, 16, 18);
            oval("rgba(255,255,255,.6)", x - 8, 76, 6, 12);
          } else {
            g.strokeStyle = c;
            g.lineWidth = 6;
            g.beginPath();
            g.arc(x, 176 - h, 16, PI, 0);
            g.stroke();
            shape(
              c,
              [x - 24, 176 - h],
              [x + 24, 176 - h],
              [x + 29, 222 - h],
              [x - 29, 222 - h],
            );
            rect("#ffe2a0", x - 6, 188 - h, 12, 10);
          }
        }
      else if (i === 3)
        // Plants.
        for (let q = 0; q < 5; q++) {
          const x = 30 + q * 49,
            h = 60 + ((q * 47) % 70);
          for (let t = -3; t < 4; t++)
            shape(
              t % 2 ? "#2f8f4a" : "#4ab05a",
              [x - 4, 190],
              [x + t * 15, 190 - h + abs(t) * 12],
              [x + 5, 190],
            );
          shape(
            "#ffffff",
            [x - 17, 186],
            [x + 17, 186],
            [x + 12, 220],
            [x - 12, 220],
          );
        }
      // Cakes in three rows.
      else
        for (let q = 0; q < 12; q++) {
          const x = 40 + (q % 4) * 58,
            y = 84 + Math.floor(q / 4) * 62;
          if (q % 4 === 0) rect("#ffffff", 8, y, 240, 6);
          rect(
            ["#ff8ab0", "#8a4a2a", "#fff6ea", "#8ad0a0"][(q * 3) % 4],
            x - 18,
            y - 24,
            36,
            24,
          );
          rect("#fffaf0", x - 18, y - 30, 36, 8);
          oval("#e8243a", x, y - 34, 6);
        }
      shape("rgba(255,255,255,.2)", [30, 0], [84, 0], [20, 256], [-34, 256]);
      g.restore();
    });
  });

learn({
  // A town bus, 10.6 m long, its nose towards +x.
  "gm-bus"(m, color) {
    m.add(
      slab(
        [
          [-5.25, 0.45],
          [-5.3, 3],
          [-5, 3.28],
          [4.9, 3.28],
          [5.2, 3],
          [5.3, 1.3],
          [5.22, 0.45],
        ],
        2.56,
        0.14,
      ),
      WHITE,
    );
    m.add(box(10.5, 0.62, 2.62, 0.08), color, [0, 0.82, 0]);
    m.add(box(8.6, 0.16, 2, 0.05), 0xaeb8cc, [-0.4, 3.32, 0]);
    for (const s of [-1, 1]) {
      m.add(box(9.9, 1.34, 0.04, 0), NIGHT, [-0.05, 2.08, s * 1.285]);
      for (let k = 0; k < 6; k++)
        m.add(
          box(1.28, 1.02, 0.03, 0),
          k % 4 === 1 ? 0xffd590 : 0xffecc0,
          [-4.1 + k * 1.52, 2.08, s * 1.305],
          null,
          0.7,
        );
      for (const x of [-1.9, 3.4]) {
        m.add(box(1.25, 2.3, 0.05, 0), 0x27314f, [x, 1.62, s * 1.31]);
        m.add(box(0.05, 2.2, 0.03, 0), PALE, [x, 1.62, s * 1.34]);
      }
      for (const x of [-3.3, 2]) wheel(m, x, 0.5, 0.5, 0.3, 0xd0d6e0, s * 1.16);
      m.add(box(0.06, 0.26, 0.5, 0), 0xfff3cc, [5.3, 0.95, s * 0.86], null, 1);
      m.add(box(0.06, 0.5, 0.24, 0), 0xff3030, [-5.29, 1.2, s * 1], null, 0.9);
      m.add(box(0.14, 0.5, 0.3, 0.04), INK, [5.25, 2.1, s * 1.5]);
    }
    m.add(box(0.06, 1.5, 2.2, 0), 0x22304e, [5.22, 2.06, 0], [0, 0, 0.06]);
    m.add(box(0.06, 0.34, 1.7, 0), 0xffb02a, [5.24, 3.02, 0], null, 1);
    m.add(box(0.06, 1.1, 2, 0), 0x22304e, [-5.29, 2.3, 0]);
  },
  // A bed of white stone with a bush of light in it, `long` metres along x.
  "gm-bed"(m, long, ...tones) {
    m.add(box(long, 0.62, 1.5, 0.12), WHITE, [0, 0.31, 0]);
    m.add(box(long - 0.3, 0.1, 1.2, 0), 0x3a3040, [0, 0.62, 0]);
    m.add(box(long - 0.2, 0.06, 1.54, 0), 0xffe2a8, [0, 0.1, 0], null, 1);
    for (let x = -long / 2 + 0.6; x < long / 2 - 0.3; x += 0.85)
      m.leaves(x, 0.92, (rnd() - 0.5) * 0.3, 0.52, tones, 34, 0.8, 0.28);
  },
  // A slim lamp: two blades of light on one mast.
  "gm-lamp"(m, h) {
    m.add(rod(0.3, 0.16, 12), STEEL, [0, 0.08, 0]);
    m.add(rod(0.1, h, 8, 0.06), WHITE, [0, h / 2, 0]);
    for (const [y, l, s] of [
      [h - 0.1, 2.2, 1],
      [h - 1.1, 1.3, -1],
    ]) {
      m.add(
        box(0.2, 0.1, l, 0.03),
        WHITE,
        [0, y, (s * l) / 2],
        [s * -0.1, 0, 0],
      );
      m.add(
        box(0.15, 0.05, l * 0.8, 0),
        0xe8f6ff,
        [0, y - 0.07, (s * l) / 2],
        [s * -0.1, 0, 0],
        1,
      );
    }
  },
});

// -------------------------------------------------------------------- ground
function ground(pen) {
  const PAVE = "#8791b2",
    JOINT = "#747e9f",
    LINE = "#e9edfa",
    ROAD = "#2a3150";
  pen.rect("#333b5e", -130, 130, 150, 346);
  pen.rect(ROAD, -12, 12, 150, 346);
  pen.rect(ROAD, -130, 130, 228, 244);
  pen.rect(ROAD, 64, 72, 150, 346);
  pen.rect(ROAD, -72, -64, 150, 346);
  for (const s of [-1, 1]) {
    const a = s > 0 ? [13, 63.9] : [-63.9, -13],
      b = s > 0 ? [72.1, 128.5] : [-128.5, -72.1];
    for (const [z0, z1] of [
      [151, 186.6],
      [189.4, 227.4],
      [244.6, 289],
      [292.6, 345.4],
    ]) {
      pen.paving(PAVE, JOINT, ...a, z0, z1, 3);
      pen.paving(PAVE, JOINT, ...b, z0, z1, 3);
    }
    pen.line("#e8b84a", 0.18, s * 68, 152, s * 68, 226, 2);
    pen.line("#e8b84a", 0.18, s * 68, 246, s * 68, 344, 2);
    pen.line(LINE, 0.18, s * 32, 236, s * 128, 236, 3);
    for (const o of [-7.4, 7.4])
      pen.line(LINE, 0.16, s * 32, 236 + o, s * 129, 236 + o);
    for (const [z0, z1] of [
      [152, 208],
      [264, 345],
    ])
      pen.line(LINE, 0.16, s * 11.5, z0, s * 11.5, z1);
    // A band of inlaid stone towards the crossing, and light between the slabs.
    for (const z of [209.5, 262.5])
      pen.line("#dfe6f6", 0.7, s * 14, z, s * 46, z);
  }
  // The crossing: a disc, a collar of stone round it, and stripes straight over
  // and both ways across.
  pen.disc("#dfe6f6", 0, 236, 30.5, 96);
  pen.disc("#5b6790", 0, 236, 29.6, 96);
  pen.disc("#232a48", 0, 236, 27.5, 96);
  pen.ring("#3fd6ea", 0, 236, 28.6, 0.35, 96);
  const stripes = (turn, half, wide, from = 0) => {
    const s = sin(turn),
      c = cos(turn);
    for (const e of from ? [-1, 1] : [1])
      for (let u = from || -half; u < half; u += 1.5)
        pen.line(
          LINE,
          0.78,
          e * u * s - (c * wide) / 2,
          236 + e * u * c + (s * wide) / 2,
          e * u * s + (c * wide) / 2,
          236 + e * u * c - (s * wide) / 2,
        );
  };
  stripes(PI / 4, 23, 4.4);
  stripes(-PI / 4, 23, 4.4, 3.4);
  for (const s of [-1, 1]) {
    pen.zebra(-10.5, 10.5, 236 + s * 23 - 2, 236 + s * 23 + 2);
    pen.zebra(s * 24 - 2, s * 24 + 2, 229, 243, "z");
  }
  pen.disc("#3fd6ea", 0, 236, 3, 40);
  pen.disc("#232a48", 0, 236, 2.6, 40);
  pen.disc("#ffbb19", 0, 236, 1.3, 30);
  for (const s of [-1, 1]) {
    pen.zebra(s * 68 - 4, s * 68 + 4, 225, 227.6);
    pen.zebra(s * 68 - 4, s * 68 + 4, 244.4, 247);
  }
  // What years of wheels leave: patches, lids, arrows; a lane for skates.
  for (const s of [-1, 1])
    for (let z = 156, k = 0; z < 344; z += 11, k++) {
      if (abs(z - 236) < 34) continue;
      pen.rect(
        k % 3 ? "#303858" : "#252c49",
        s * 6 - 2 + (k % 4),
        s * 6 + 1 + (k % 4),
        z,
        z + 4 + (k % 3) * 2,
      );
      if (k % 2) {
        pen.disc("#4a5478", s * 3, z + 5, 0.62, 18);
        pen.disc("#39426a", s * 3, z + 5, 0.46, 18);
      }
      if (k % 4 === 1) {
        pen.line(LINE, 0.28, s * 7.6, z - 1.6, s * 7.6, z + 1);
        pen.shape(
          LINE,
          [s * 7.6 - 0.8, z + s * 0.7 - 0.3],
          [s * 7.6 + 0.8, z + s * 0.7 - 0.3],
          [s * 7.6, z - 0.3 + s * 2.4],
        );
      }
    }
  for (const s of [-1, 1]) {
    for (const [z0, z1] of [
      [151, 205],
      [267, 346],
    ]) {
      pen.rect("#1f7f92", s > 0 ? 12.1 : -13, s > 0 ? 13 : -12.1, z0, z1);
      pen.line("#8ff2ff", 0.1, s * 12.1, z0, s * 12.1, z1);
    }
    for (let x = 36, k = 0; x < 126; x += 13, k++) {
      pen.rect(
        k % 2 ? "#303858" : "#252c49",
        s * x - 3,
        s * x + 2,
        230 + (k % 3) * 3,
        233 + (k % 3) * 3,
      );
      pen.disc("#4a5478", s * x + 4, 239, 0.62, 18);
      pen.disc("#39426a", s * x + 4, 239, 0.46, 18);
    }
  }
  // Bays for taxis and the bus.
  pen.line("#ffbb19", 0.2, 9.5, 297, 9.5, 315.5);
  pen.line("#ffbb19", 0.2, 80, 241.8, 94, 241.8);
  pen.word("TAXI", 10.7, 294, 1.6, "#ffbb19");
  pen.word("BUS", 10.7, 163, 1.6, "#ffbb19");
  pen.word("GLASS MILE", 0, 156, 2.4, "#dfe6f6");
  // Round the Lens: rings in the paving.
  for (const r of [19.2, 21, 23.4])
    pen.ring(r === 21 ? "#3fd6ea" : "#c5cfe6", LENS.x, LENS.z, r, 0.3, 80);
}

// --------------------------------------------------------------------- dress
function dress(kit, parts, { boxes, wedges }) {
  const { scene, solid, neon, pools } = kit,
    { street, over, facades, halos } = parts,
    hull = new Quads(), // whatever is curved or slanting, lit by the sun
    shine = new Quads(), // and what shines by itself
    ads = new Quads(),
    news = new Quads(),
    screen = new Quads(),
    glass = new Quads(),
    shops = new Quads();
  // A surface round (x, z), from one radius and height to the next.
  const round_ = (
    to,
    color,
    x,
    z,
    r0,
    y0,
    r1,
    y1,
    n = 64,
    a0 = 0,
    a1 = PI * 2,
    uv,
  ) => {
    for (let k = 0; k < n; k++) {
      const a = a0 + ((a1 - a0) * k) / n,
        b = a0 + ((a1 - a0) * (k + 1)) / n,
        [u0, v0, u, v] = uv
          ? [
              uv[0] + (uv[2] * k) / n,
              uv[1],
              uv[0] + (uv[2] * (k + 1)) / n,
              uv[1] + uv[3],
            ]
          : [0, 0, 1, 1],
        y = (q, t) => (typeof q === "function" ? q(t) : q);
      to.add(
        [x + sin(a) * r0, y(y0, a), z + cos(a) * r0],
        [x + sin(b) * r0, y(y0, b), z + cos(b) * r0],
        [x + sin(b) * r1, y(y1, b), z + cos(b) * r1],
        [x + sin(a) * r1, y(y1, a), z + cos(a) * r1],
        u,
        v,
        color,
        1,
        u0,
        v0,
      );
    }
  };
  // One wall of glass or stone between two heights: modelled bays near by, and a
  // sheet with the same windows further off.
  // The picture is four storeys high, so a tower takes several.
  const far = (f, home, y0, y1, w, floors, tint, from = 0) => {
    glass.home = home;
    for (let q = 0; q < floors; q += 4) {
      const n = min(4, floors - q),
        [u, v, uw, vh] = PANES(w, n);
      sheet(
        glass,
        f,
        0,
        f[6],
        y0 + ((y1 - y0) * q) / floors,
        y0 + ((y1 - y0) * (q + n)) / floors,
        0.02,
        [u + from, v, uw, vh],
        tint,
        0.95,
      );
    }
  };
  const ROWS = {
      glass: ["curtain"],
      white: ["ribbon", "ribbon", "ribbon", "blank"],
      metal: ["strip"],
    },
    wall = (f, home, y0, y1, style, color, trim, seed, tint = grey(0.95)) => {
      const floors = max(1, round((y1 - y0) / STOREY)),
        tall = (y1 - y0) / floors,
        n = max(1, round(f[6] / BAY)),
        w = f[6] / n,
        row = ROWS[style];
      facades.wall(f, home);
      for (let q = 0; q < floors; q++)
        for (let a = 0; a < n; a++)
          facades.add(
            row[(a + seed) % row.length],
            w * (a + 0.5),
            y0 + q * tall,
            w,
            tall,
            color,
            trim,
            seed * 31 + q * 13 + a * 3,
          );
      if (style === "glass") return far(f, home, y0, y1, n * BAY, floors, tint);
      over[style].home = home;
      sheet(
        over[style],
        f,
        0,
        f[6],
        y0,
        y1,
        0.02,
        [0, 0, max(1, round(f[6] / 8)), floors / 2],
        tint,
        0.9,
      );
    },
    band = (cubes, b, color, y, h, out) => {
      for (const s of [-1, 1]) {
        cubes.add(
          color,
          b.x + s * (b.hx + out / 2),
          y,
          b.z,
          out,
          h,
          b.hz * 2 + out * 2,
        );
        cubes.add(color, b.x, y, b.z + s * (b.hz + out / 2), b.hx * 2, h, out);
      }
    },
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
    picture = (f, u0, u1, y0, y1, uv, off = 0.16) => {
      stick(
        solid,
        f,
        INK,
        (u0 + u1) / 2,
        (y0 + y1) / 2,
        off / 2,
        u1 - u0 + 0.5,
        y1 - y0 + 0.5,
        off,
      );
      sheet(ads, f, u0, u1, y0, y1, off + 0.03, uv);
    };

  // ---------------------------------------------------- offices on the roofs
  const COLORS = {
    glass: [
      [0x2f6f9a, 0xd8ecff],
      [0x3a5f9c, 0xffe0b0],
      [0x2a7f86, 0xe0f8f0],
    ],
    white: [
      [0xf4f6fb, 0x3ab0d8],
      [0xfff0e4, 0xff8a6a],
    ],
    metal: [[0xb8c4d8, 0x3a4a72]],
  };
  OFFICES.forEach(([x0, x1, z0, z1, y0, y1, style, head], i) => {
    const b = {
        x: (x0 + x1) / 2,
        z: (z0 + z1) / 2,
        hx: (x1 - x0) / 2,
        hz: (z1 - z0) / 2,
        base: y0,
        top: y1,
      },
      [color, trim] = COLORS[style][i % COLORS[style].length],
      glow = [CYAN, 0xffc46a, SEA, HOT][i % 4],
      home = [b.x, b.z];
    solid.add(
      0x141a30,
      b.x,
      (y0 + y1) / 2,
      b.z,
      b.hx * 2 - 1.6,
      y1 - y0,
      b.hz * 2 - 1.6,
    );
    for (const side of "nswe") {
      const f = FACE[side](b);
      wall(
        f,
        home,
        y0,
        y1,
        style,
        color,
        trim,
        i + "nswe".indexOf(side),
        grey(SHADE[side] * 1.1),
      );
      // Ribs all the way up, so that the tower reads as standing.
      if (head !== "mast")
        for (let u = 0; u <= f[6] + 0.01; u += f[6] / 3)
          stick(solid, f, trim, u, (y0 + y1) / 2, 0.14, 0.26, y1 - y0, 0.28);
    }
    for (let y = y0 + 12.4; y < y1 - 4; y += 12.4) {
      band(solid, b, WHITE, y, 0.5, 0.34);
      band(neon, b, glow, y - 0.3, 0.1, 0.3);
    }
    band(solid, b, WHITE, y0 + 0.25, 0.5, 0.2);
    band(solid, b, WHITE, y1 - 0.1, 0.7, 0.5);
    band(neon, b, glow, y1 - 0.6, 0.16, 0.42);
    solid.add(0x39456a, b.x, y1 + 0.05, b.z, b.hx * 2, 0.1, b.hz * 2);
    if (head === "blade") {
      // A head of glass cut off at a slant.
      const [a, c, d, e] = [b.x - b.hx, b.x + b.hx, b.z - b.hz, b.z + b.hz],
        up = (x) => y1 + 1.2 + (6.5 * (i % 2 ? x - a : c - x)) / (c - a),
        q = [
          [a, e],
          [c, e],
          [c, d],
          [a, d],
        ];
      q.forEach(([x, z], k) => {
        const [u, v] = q[(k + 1) % 4];
        hull.add(
          [x, y1, z],
          [u, y1, v],
          [u, up(u), v],
          [x, up(x), z],
          1,
          1,
          k % 2 ? 0x8ecbe8 : 0x6aa6d0,
          0.5,
        );
      });
      hull.add(...q.map(([x, z]) => [x, up(x), z]), 1, 1, 0xbfe4f4);
      for (const z of [d, e])
        shine.add(
          [a, up(a) - 0.3, z + (z > b.z ? 0.06 : -0.06)],
          [c, up(c) - 0.3, z + (z > b.z ? 0.06 : -0.06)],
          [c, up(c), z + (z > b.z ? 0.06 : -0.06)],
          [a, up(a), z + (z > b.z ? 0.06 : -0.06)],
          1,
          1,
          glow,
        );
    } else if (head === "fins") {
      for (const side of "nswe") {
        const f = FACE[side](b);
        for (let u = 0.3; u < f[6]; u += 1.45)
          stick(solid, f, WHITE, u, y1 + 2.4, -0.3, 0.22, 5, 0.6);
        stick(neon, f, glow, f[6] / 2, y1 + 4.9, -0.3, f[6], 0.2, 0.66);
      }
      solid.add(STEEL, b.x, y1 + 1.5, b.z, b.hx, 3, b.hz);
    } else {
      // Two steps and a mast.
      for (const [k, h] of [
        [0.72, 4],
        [0.42, 8],
      ]) {
        solid.add(color, b.x, y1 + h / 2, b.z, b.hx * 2 * k, h, b.hz * 2 * k);
        for (const s of [-1, 1])
          neon.add(
            glow,
            b.x,
            y1 + h - 0.2,
            b.z + s * b.hz * k,
            b.hx * 2 * k + 0.1,
            0.2,
            0.1,
          );
        for (const s of [-1, 1])
          neon.add(
            glow,
            b.x + s * b.hx * k,
            y1 + h - 0.2,
            b.z,
            0.1,
            0.2,
            b.hz * 2 * k + 0.1,
          );
      }
      solid.add(WHITE, b.x, y1 + 14, b.z, 0.35, 13, 0.35);
      neon.add(0xff3a3a, b.x, y1 + 20.6, b.z, 0.6, 0.6, 0.6);
    }
    halos.add(glow, b.x, y1, b.z, 20, 14, 1);
  });
  // Tall pictures down their sides: which office, which side, which picture.
  for (const [i, side, k, y] of [
    [0, "s", 2, 20],
    [0, "e", 0, 22],
    [1, "e", 1, 24],
    [2, "n", 0, 26],
    [2, "e", 3, 26],
    [4, "s", 3, 24],
    [4, "e", 1, 24],
    [5, "s", 0, 24],
    [5, "w", 3, 26],
    [6, "w", 2, 18],
    [3, "s", 1, 20],
    [7, "s", 2, 22],
  ]) {
    const [x0, x1, z0, z1] = OFFICES[i],
      f = FACE[side]({
        x: (x0 + x1) / 2,
        z: (z0 + z1) / 2,
        hx: (x1 - x0) / 2,
        hz: (z1 - z0) / 2,
      }),
      w = min(4.6, f[6] / 2 - 0.5);
    picture(f, f[6] / 2 - w, f[6] / 2 + w, y, y + w * 3, TALL(k), 0.4);
  }

  // ---------------------------------------------------------------- the Lens
  {
    const { x, z, steps } = LENS,
      home = [x, z];
    const storey = (r, y0, y1, part, color, trim, sheetOf) => {
      const n = round((2 * PI * r) / BAY),
        floors = max(1, round((y1 - y0) / STOREY));
      for (let k = 0; k < n; k++) {
        const a = ((k + 0.5) * 2 * PI) / n,
          w = 2 * r * Math.tan(PI / n),
          [ox, oz] = [sin(a), cos(a)],
          f = [
            x + ox * r - (oz * w) / 2,
            z + oz * r + (ox * w) / 2,
            oz,
            -ox,
            ox,
            oz,
            w,
          ];
        facades.wall(f, home);
        for (let q = 0; q < floors; q++)
          facades.add(
            part,
            w / 2,
            y0 + (q * (y1 - y0)) / floors,
            w,
            (y1 - y0) / floors,
            color,
            trim,
            k * 5 + q * 11,
          );
        const tint = grey(0.86 + 0.24 * max(0, -oz));
        if (sheetOf === "glass") far(f, home, y0, y1, BAY, floors, tint, k / 8);
        else {
          over[sheetOf].home = home;
          sheet(
            over[sheetOf],
            f,
            0,
            w,
            y0,
            y1,
            0.02,
            [(k % 3) / 3, 0, 1 / 3, floors / 2],
            tint,
            0.9,
          );
        }
      }
    };
    const [[r0, y0], [r1, y1], [r2, y2]] = steps;
    storey(r0, 0, y0 - 0.5, "ribbon", 0xf6f8fc, 0x2fa8c8, "white");
    storey(r1, y0, y1 - 0.5, "ribbon", 0xf6f8fc, 0x2fa8c8, "white");
    storey(r2 - 0.1, y1, 40, "curtain", 0x2c86a8, 0xe8f6ff, "glass");
    storey(r2 - 0.1, 41, y2, "curtain", 0x2c6fa8, 0xe8f6ff, "glass");
    for (const [r, y] of steps.slice(0, 2)) {
      // A rim of white stone, a line of light under it, gardens on top.
      round_(hull, WHITE, x, z, r + 0.15, y - 0.55, r + 0.28, y - 0.08);
      round_(hull, 0xb9c6de, x, z, r + 0.15, y - 0.55, r - 0.2, y - 0.6);
      round_(hull, WHITE, x, z, r + 0.28, y + 0.02, r - 0.5, y + 0.03);
      round_(hull, 0x93a2c2, x, z, r - 0.5, y + 0.02, r2 - 1, y + 0.02);
      round_(shine, 0x58e6f4, x, z, r + 0.2, y - 0.72, r + 0.2, y - 0.6);
    }
    for (let y = 16; y < y2; y += 6.2) {
      round_(hull, WHITE, x, z, r2 + 0.2, y, r2 + 0.2, y + 0.32, 48);
      round_(hull, 0xa8b8d4, x, z, r2 - 0.1, y, r2 + 0.2, y, 48);
    }
    round_(hull, WHITE, x, z, r2 + 0.5, 40, r2 + 0.5, 41, 48);
    round_(hull, WHITE, x, z, r2 + 0.5, 41, r2 - 0.4, 41, 48);
    round_(shine, 0xffc46a, x, z, r2 + 0.56, 40.3, r2 + 0.56, 40.6, 48);
    // The screen looks at the crossing and a little down the avenue.
    const mid = atan2(CROSS.x - x, CROSS.z - z),
      from = mid + 1.12,
      to = mid - 1.12;
    round_(
      hull,
      0x10142c,
      x,
      z,
      r2 + 0.3,
      13.4,
      r2 + 0.3,
      27.4,
      40,
      from + 0.05,
      to - 0.05,
    );
    round_(
      screen,
      0xffffff,
      x,
      z,
      r2 + 0.38,
      14,
      r2 + 0.38,
      26.8,
      40,
      to,
      from,
      [0, 0, 0.5, 0.25],
    );
    for (const y of [13.5, 27.3])
      round_(
        shine,
        0xffffff,
        x,
        z,
        r2 + 0.42,
        y - 0.1,
        r2 + 0.42,
        y + 0.1,
        40,
        to - 0.05,
        from + 0.05,
      );
    // A crown cut off at a slant, lit along its edge.
    const up = (a) => y2 + 5.5 + 4.2 * cos(a - mid);
    round_(hull, 0x86c4e4, x, z, r2, y2, r2 - 0.4, up, 48);
    round_(hull, 0x3a6a94, x, z, r2 - 0.9, y2, r2 - 0.9, up, 48);
    round_(shine, 0xbff4ff, x, z, r2 - 0.35, up, r2 - 0.95, up, 48);
    round_(hull, 0x39456a, x, z, r2 - 0.8, y2 + 0.5, 0, y2 + 0.5, 48);
    for (const [o, h] of [
      [-3, 16],
      [0, 22],
      [3, 13],
    ]) {
      solid.add(WHITE, x + o, y2 + h / 2, z + o * 0.4, 0.4, h, 0.4);
      neon.add(0xff3a3a, x + o, y2 + h, z + o * 0.4, 0.5, 0.5, 0.5);
    }
    halos.add(CYAN, x, 64, z, 34, 24, 1);
    halos.add(0xffc46a, x - 8, 20, z - 6, 30, 20, 1);
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * 2 * PI + 0.2;
      pools.add(
        0x8fe8ff,
        x + sin(a) * 19.8,
        0.05,
        z + cos(a) * 19.8,
        3.4,
        1,
        3.4,
      );
      if (k % 2)
        street.put(
          "gm-bed",
          x + sin(a) * 16.6,
          5,
          z + cos(a) * 16.6,
          a,
          1,
          2.6,
          ...(k % 4 === 1 ? ROSE : LEAF),
        );
      else if (k % 4 === 0)
        street.put(
          "tree",
          x + sin(a) * 16.4,
          5,
          z + cos(a) * 16.4,
          k,
          0.62,
          k & 1,
          ...LEAF,
        );
    }
  }

  // ---------------------------------------------------- the ring and its ramps
  {
    const { x, z, in: a, out: b, top, base } = CROSS,
      N = 96;
    round_(hull, 0xdfe7f5, x, z, b, top + 0.02, a, top + 0.02, N);
    round_(hull, 0x4b78b8, x, z, b - 1.2, top + 0.03, a + 1.2, top + 0.03, N);
    round_(hull, 0x8896b8, x, z, a, base - 0.05, b, base - 0.05, N);
    round_(hull, 0x6b7ca6, x, z, a + 1, base - 0.5, b - 1, base - 0.5, N);
    round_(hull, 0x6b7ca6, x, z, a + 1, base - 0.5, a + 1, base, N);
    round_(hull, 0x6b7ca6, x, z, b - 1, base, b - 1, base - 0.5, N);
    for (const [r, q] of [
      [b + 0.03, 6],
      [a - 0.03, 5],
    ])
      for (let k = 0; k < q; k++)
        round_(
          news,
          0xffffff,
          x,
          z,
          r,
          base - 0.12,
          r,
          top - 0.04,
          16,
          ((r > b ? k : k + 1) * 2 * PI) / q,
          ((r > b ? k + 1 : k) * 2 * PI) / q,
          [0, 0, 1, 0.125],
        );
    for (const r of [b + 0.06, a - 0.06]) {
      round_(shine, 0x7ff0ff, x, z, r, top - 0.03, r, top + 0.06, N);
      round_(shine, 0xff5a9a, x, z, r, base - 0.2, r, base - 0.12, N);
    }
    // Lights along the walk, and under it.
    for (let k = 0; k < 24; k++) {
      const t = ((k + 0.5) / 24) * 2 * PI,
        turn = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), t);
      neon.add(
        0xfff2d0,
        x + sin(t) * 22,
        base - 0.54,
        z + cos(t) * 22,
        2.2,
        0.06,
        0.4,
        turn,
      );
      neon.add(
        k % 2 ? 0xffffff : 0x8ff2ff,
        x + sin(t) * 22,
        top + 0.03,
        z + cos(t) * 22,
        0.3,
        0.02,
        1.5,
        turn,
      );
      if (k % 2)
        pools.add(
          0xffe2b0,
          x + sin(t) * 22,
          0.06,
          z + cos(t) * 22,
          4.6,
          1,
          4.6,
        );
    }
  }
  const plane = (w, color, rim, sides, wide = 0.9) => {
    const alongX = w.axis === "x",
      half = alongX ? w.hx : w.hz,
      side = alongX ? w.hz : w.hx,
      lo = -w.s * half,
      hi = w.s * half,
      at = (l, c, y) =>
        alongX ? [w.x + l, y, w.z + c] : [w.x + c, y, w.z + l],
      strip = (to, c0, c1, lift, tone) =>
        to.add(
          at(lo, c0, lift),
          at(lo, c1, lift),
          at(hi, c1, w.top + lift),
          at(hi, c0, w.top + lift),
          1,
          1,
          tone,
        );
    strip(hull, -side, side, 0.02, rim);
    strip(hull, -side * wide, side * wide, 0.035, color);
    for (const c of [-side, side]) {
      hull.add(
        at(lo, c, 0),
        at(hi, c, 0),
        at(hi, c, w.top),
        at(lo, c, 0.001),
        1,
        1,
        sides,
      );
      shine.add(
        at(lo, c * 1.004, 0),
        at(hi, c * 1.004, w.top - 0.16),
        at(hi, c * 1.004, w.top + 0.02),
        at(lo, c * 1.004, 0.04),
        1,
        1,
        0x58e6f4,
      );
    }
    return {
      at: (t, c, y = 0.05) => at(lo + (hi - lo) * t, c, w.top * t + y),
      side,
      half,
    };
  };
  for (const w of wedges) {
    if (w.kind === "gm-slope") {
      const q = plane(w, 0x4b78b8, 0xdfe7f5, 0xb9c6de, 0.72);
      // Arrows that lead up, and panels along the sides.
      for (let k = 1; k < 9; k++) {
        const t = k / 9.2,
          d = 0.34 / q.half;
        for (const s of [-1, 1])
          hull.add(
            q.at(t - d * 1.6, s * 1.1),
            q.at(t - d * 0.4, s * 1.1),
            q.at(t + d * 1.2, 0),
            q.at(t, 0),
            1,
            1,
            0xffffff,
          );
      }
      // The sides: dark glass, and tubes of light that grow with the ramp.
      for (const s of [-1, 1]) {
        const c = s * (q.side + 0.03);
        hull.add(
          q.at(0.12, c, -0.5),
          q.at(1, c, -5.6),
          q.at(1, c, -0.5),
          q.at(0.12, c, -0.45),
          1,
          1,
          0x27325c,
        );
        for (let k = 5; k < 30; k++) {
          const [x, y, z] = q.at(k / 30, c, -0.7),
            long = w.axis === "x";
          if (y > 0.5)
            (k % 5 ? neon : solid).add(
              k % 5 ? [0x2f7fd0, 0x38a8d8, 0x58e6f4, 0xff6aa0][k % 4] : WHITE,
              x,
              y / 2 + 0.15,
              z,
              long ? 0.16 : 0.08,
              y - 0.3,
              long ? 0.08 : 0.16,
            );
        }
      }
    } else if (w.kind === "gm-bank") plane(w, 0xaebad6, WHITE, 0x8b9abd, 0.86);
    else if (w.kind === "gm-stair") {
      const q = plane(w, 0x6f86b8, WHITE, 0xaab6d0, 0.5);
      // Steps down both sides of the smooth middle.
      for (let k = 0; k < 32; k++) {
        const t = (k + 0.5) / 32;
        for (const s of [-1, 1]) {
          const [x, y, z] = q.at(t, s * 3, -0.1);
          solid.add(k % 2 ? 0xdbe3f2 : 0xc3cee4, x, y, z, 1.9, 0.34, 0.74);
        }
        if (k % 4 === 0) {
          const [x, y, z] = q.at(t, 0, 0.06);
          neon.add(0x8ff2ff, x, y, z, 3.6, 0.03, 0.1);
        }
      }
    }
  }

  // ------------------------------------------------------- solids of its own
  for (const b of boxes) {
    const { kind } = b,
      along = b.hx > b.hz;
    if (kind === "gm-post") {
      round_(hull, WHITE, b.x, b.z, 0.62, 0, 0.5, 2.6, 16);
      round_(hull, WHITE, b.x, b.z, 0.5, 2.6, 1.5, b.top, 16);
      round_(shine, 0x58e6f4, b.x, b.z, 0.66, 0.5, 0.65, 0.62, 16);
      pools.add(0x8fe8ff, b.x, 0.05, b.z, 3.6, 1, 3.6);
    } else if (kind === "gm-land") {
      block(b, 0xb9c6de, -0.04);
      solid.add(0xdfe7f5, b.x, b.top, b.z, b.hx * 2, 0.02, b.hz * 2);
      for (const e of [-1, 1])
        solid.add(
          0x8f9dc0,
          b.x + (along ? e * (b.hx - 1) : 0),
          2.6,
          b.z + (along ? 0 : e * (b.hz - 1)),
          0.5,
          5.3,
          0.5,
        );
    } else if (kind === "gm-board") {
      const [, , , , y1, y0, art] = BOARDS.find(
        (q) =>
          abs((q[0] + q[1]) / 2 - b.x) < 0.1 &&
          abs((q[2] + q[3]) / 2 - b.z) < 0.1,
      );
      block(b, 0x141a34);
      for (const side of along ? "ns" : "we") {
        const f = FACE[side](b);
        sheet(ads, f, 0.3, f[6] - 0.3, y0 + 0.3, y1 - 0.3, 0.03, WIDE(art));
        for (const y of [y0 + 0.12, y1 - 0.12])
          stick(neon, f, 0xeafcff, f[6] / 2, y, 0.05, f[6], 0.14, 0.08);
        for (const u of [0.12, f[6] - 0.12])
          stick(neon, f, 0xeafcff, u, (y0 + y1) / 2, 0.05, 0.14, y1 - y0, 0.08);
        // Lamps that lean out over it.
        for (let u = 2; u < f[6]; u += 4)
          stick(solid, f, STEEL, u, y1 + 0.3, 0.7, 0.14, 0.14, 1.5);
      }
      const floor = groundAt(b.x, b.z, y0 - 0.5);
      for (const s of [-0.8, -0.27, 0.27, 0.8])
        solid.add(
          STEEL,
          b.x + (along ? s * b.hx : 0),
          (floor + y0) / 2,
          b.z + (along ? 0 : s * b.hz),
          0.3,
          y0 - floor,
          0.3,
        );
      halos.add(
        [0xffb23c, 0xc06aff, 0x8fe8ff, 0x2fe0d0][art],
        b.x,
        (y0 + y1) / 2,
        b.z,
        26,
        18,
        1,
      );
    } else if (kind === "gm-parked") continue;
    else if (kind === "gm-garden") {
      const level = b.top;
      for (const side of "nswe") {
        const f = FACE[side](b);
        // Shops under each garden, where there is a front to the south.
        if (
          side === "s" ||
          (side === "w" && b.x + b.hx > -18) ||
          (side === "e" && b.x - b.hx < -61) ||
          (side === "n" && level === 12)
        )
          wall(
            f,
            [b.x, b.z],
            side === "s" ? max(0, level - 3) : 0,
            level - 0.5,
            "white",
            0xffefe0,
            0xff8a6a,
            level,
            grey(1),
          );
        else sheet(hull, f, 0, f[6], 0, level, 0, undefined, 0xc3cee4, 0.75);
      }
      hull.add(
        [b.x - b.hx, level + 0.015, b.z + b.hz],
        [b.x + b.hx, level + 0.015, b.z + b.hz],
        [b.x + b.hx, level + 0.015, b.z - b.hz],
        [b.x - b.hx, level + 0.015, b.z - b.hz],
        1,
        1,
        0x93a2c2,
      );
      const f = FACE.s(b);
      stick(solid, f, WHITE, f[6] / 2, level - 0.25, 0.05, f[6], 0.5, 0.3);
      stick(neon, f, 0xffc46a, f[6] / 2, level - 0.56, 0.1, f[6], 0.1, 0.1);
      // Grass, beds and trees, clear of the way along the edge.
      const deep = level === 12 ? 0 : 1;
      if (deep)
        solid.add(
          0x58a468,
          b.x,
          level + 0.02,
          b.z + 1.9,
          b.hx * 2 - 3,
          0.05,
          3,
        );
      for (let u = -b.hx + 2.4, k = 0; u < b.hx - 1.5; u += 4.3, k++)
        if (deep)
          street.put(
            k % 2 ? "tree" : "gm-bed",
            b.x + u,
            level,
            b.z + 2,
            0,
            k % 2 ? 0.66 : 1,
            ...(k % 2
              ? [k & 1, ...(level === 6 ? ROSE : LEAF)]
              : [3, ...(level === 6 ? LEAF : ROSE)]),
          );
      if (!deep) {
        for (const [x0, x1, z0, z1] of [
          [-60, -56, 322, 332],
          [-32, -19, 324, 330],
          [-32, -19, 334, 342],
        ])
          solid.add(
            0x58a468,
            (x0 + x1) / 2,
            level + 0.02,
            (z0 + z1) / 2,
            x1 - x0,
            0.05,
            z1 - z0,
          );
        for (const [x, z, t] of [
          [-58, 325, LEAF],
          [-58, 330.5, ROSE],
          [-30, 326, ROSE],
          [-24, 328, LEAF],
          [-20.5, 325, ROSE],
          [-30, 340, LEAF],
          [-22, 336, ROSE],
          [-20, 341, LEAF],
        ])
          street.put("tree", x, level, z, x + z, 0.9, abs(x) & 1, ...t);
        for (const x of [-30, -24]) street.put("bench", x, level, 331.6, PI);
      }
    } else if (kind === "gm-pavilion") {
      // A wave of glass on four thin legs.
      hull.add(
        [b.x - b.hx, b.top, b.z + b.hz],
        [b.x + b.hx, b.top, b.z + b.hz],
        [b.x + b.hx, b.top, b.z - b.hz],
        [b.x - b.hx, b.top, b.z - b.hz],
        1,
        1,
        WHITE,
      );
      block(b, WHITE, -0.02);
      band(neon, b, 0xffd08a, b.base + 0.02, 0.1, 0.06);
      for (const s of [-1, 1])
        for (const e of [-1, 1])
          solid.add(
            WHITE,
            b.x + s * 4.4,
            13.95,
            b.z + e * 3.4,
            0.22,
            3.9,
            0.22,
          );
      pools.add(0xffd08a, b.x, 12.06, b.z, 6, 1, 5);
    } else if (kind === "gm-bridge") {
      block(b, 0xdfe7f5);
      solid.add(
        0x4b78b8,
        b.x,
        b.top + 0.01,
        b.z,
        b.hx * 2,
        0.02,
        b.hz * 2 - 1.1,
      );
      for (const s of [-1, 1]) {
        sheet(
          news,
          FACE[s > 0 ? "n" : "s"](b),
          0,
          12,
          b.base + 0.06,
          b.top - 0.06,
          0.03,
          [0, 0, 1, 0.125],
        );
        for (let u = -5; u <= 5; u += 2)
          solid.add(STEEL, b.x + u, b.base - 0.5, b.z + s * 1.7, 0.12, 1, 0.12);
        solid.add(STEEL, b.x, b.base - 1, b.z + s * 1.7, 12, 0.16, 0.16);
      }
      for (let u = -4; u <= 4; u += 4)
        neon.add(0xfff2d0, b.x + u, b.base - 0.04, b.z, 2, 0.06, 0.5);
    } else if (kind === "gm-ledge") {
      block(b, 0xe6ecf8);
      solid.add(
        0x58e6f4,
        b.x,
        0.07,
        b.z,
        b.hx * 2 + 0.08,
        0.06,
        b.hz * 2 + 0.08,
      );
      solid.add(
        0x3a3040,
        b.x,
        b.top + 0.01,
        b.z,
        max(0.3, b.hx * 2 - 0.7),
        0.03,
        max(0.3, b.hz * 2 - 0.7),
      );
      const long = max(b.hx, b.hz);
      for (let u = -long + 1; u <= long - 1; u += 1.9)
        street.put(
          "gm-bush",
          b.x + (along ? u : 0),
          b.top,
          b.z + (along ? 0 : u),
          u,
          1,
        );
    } else if (kind === "gm-canopy") {
      block(b, 0xbfe6f6);
      band(solid, b, WHITE, b.top - 0.1, 0.26, 0.1);
      band(neon, b, 0x8ff2ff, b.base, 0.08, 0.06);
      const long = along ? b.hx : b.hz;
      for (let u = -long + 1; u <= long; u += 3.4) {
        solid.add(
          WHITE,
          b.x + (along ? u : b.hx * 0.5),
          2.2,
          b.z + (along ? b.hz * 0.5 : u),
          0.18,
          4.4,
          0.18,
        );
        neon.add(
          0xfff2d0,
          b.x + (along ? u : 0),
          b.base - 0.04,
          b.z + (along ? 0 : u),
          along ? 1.6 : 0.2,
          0.05,
          along ? 0.2 : 1.6,
        );
      }
      pools.add(
        0xcfeaff,
        b.x,
        0.05,
        b.z,
        along ? long : 2.6,
        1,
        along ? 2.6 : long,
      );
    }
  }
  PARKED.forEach(([what, x, z, along], i) => {
    const yaw = along ? (x > 0 ? -PI / 2 : PI / 2) : 0;
    if (what === "bus")
      street.put("gm-bus", x, 0, z, yaw, 1, [0x1fae9a, 0xff6a4a, 0x3a7af0][i]);
    else street.put("car", x, 0, z, yaw, 1, 4, i % 3 ? 0x19b8a4 : 0xffbb19);
  });

  // The pictures shine on the wet road.
  for (const [x, z, r, c] of [
    [16, 250, 10, 0xff9a4a],
    [6, 244, 8, 0xff5a9a],
    [-16, 252, 9, 0x9a5aff],
    [-20, 226, 8, 0x2fb8e8],
    [18, 222, 9, 0xffb23c],
    [-4, 228, 7, 0x2fe0d0],
    [0, 178, 9, 0x2fe0d0],
    [4, 196, 9, 0xffa03c],
    [-4, 286, 9, 0x8f6aff],
    [5, 318, 9, 0xff6a8a],
    [56, 236, 9, 0xff5a8a],
    [-58, 238, 9, 0x8fe84a],
    [92, 237, 9, 0x2fd0e8],
    [-90, 234, 9, 0xb06aff],
  ])
    pools.add(
      new T.Color(c).multiplyScalar(0.6).getHex(),
      x,
      0.05,
      z,
      r * 0.7,
      1,
      r,
    );

  // ------------------------------------------------------- along the pavements
  const clear = (x, z, r) =>
      !collide({ x, y: 0, z }, r).touch && groundAt(x, z, 0.4) < 0.1,
    free = (x, z, r = 0.9) =>
      [-r, r].every((a) => [-r, r].every((c) => clear(x + a, z + c, 0.2)));
  const put = (what, x, z, yaw, size = 1, ...how) =>
    free(x, z, 0.5) && street.put(what, x, 0, z, yaw, size, ...how);
  for (const s of [-1, 1]) {
    let k = s > 0 ? 0 : 3;
    for (let z = 153; z < 345; z += 7.2, k++) {
      if (abs(z - 236) < 27) continue;
      const x = s * 13.4,
        yaw = s > 0 ? -PI / 2 : PI / 2;
      if (k % 3 === 0) {
        put("gm-lamp", x, z, yaw, 1, 8);
        pools.add(0xe8f2ff, s * 11, 0.05, z, 6, 1, 6);
        halos.add(0xdff0ff, s * 12.4, 7.8, z, 6, 6, 1);
      } else if (k % 3 === 1)
        put("tree", x, z, k, 0.86, k & 1, ...(k % 2 ? LEAF : ROSE));
      else
        put(
          ["bench", "bins", "standing", "trough"][((k / 3) % 4) | 0],
          x,
          z,
          yaw,
          1,
          ...[[], [], [0x19c8d8], [0xe6ecf8, [0xffffff, 0xff7aa8]]][
            ((k / 3) % 4) | 0
          ],
        );
    }
    for (let x = 34; x < 128; x += 9.4, k++)
      for (const [z, yaw] of [
        [226.6, 0],
        [245.6, PI],
      ]) {
        if (abs(x - 68) < 6) continue;
        if ((k + (z > 236)) % 2) {
          put("gm-lamp", s * x, z, yaw, 1, 7);
          pools.add(0xe8f2ff, s * x, 0.05, z + cos(yaw) * 2, 5.4, 1, 5.4);
        } else put("tree", s * x, z, x, 0.8, k & 1, ...(k % 4 ? LEAF : ROSE));
      }
    for (let z = 156; z < 345; z += 12.5, k++) {
      if (abs(z - 236) < 14) continue;
      put(
        ["gm-lamp", "bike", "bollard", "gm-lamp", "cabinet"][k % 5],
        s * 72.9,
        z,
        s > 0 ? -PI / 2 : PI / 2,
        1,
        ...[[6], [0x19c8d8], [], [6], []][k % 5],
      );
    }
  }
  for (const a of [-1, 1])
    for (const c of [-1, 1]) {
      const x = a * 20.5,
        z = 236 + c * 24.6;
      if (free(x, z, 0.3))
        street.put(
          "traffic",
          x,
          0,
          z,
          c > 0 ? (a > 0 ? PI : -PI / 2) : a > 0 ? PI / 2 : 0,
        );
    }
  // Video walls and lit entrances on shop fronts that look at the crossing.
  const faceOf = (x0, x1, z0, z1, side) =>
    FACE[side]({
      x: (x0 + x1) / 2,
      z: (z0 + z1) / 2,
      hx: (x1 - x0) / 2,
      hz: (z1 - z0) / 2,
    });
  // Shop windows beside the doors, wherever a front looks at a wide street.
  layout.buildings.forEach(([x0, x1, z0, z1, top, , open], i) => {
    for (const side of "nswe") {
      const f = faceOf(x0, x1, z0, z1, side),
        len = f[6],
        wide = spot(f, len / 2, 6);
      if (!clear(wide[0], wide[1], 1.4)) continue;
      for (const [a, e] of open.includes(side)
        ? [
            [0.4, len / 2 - 4],
            [len / 2 + 4, len - 0.4],
          ]
        : [[0.4, len - 0.4]]) {
        const n = round((e - a) / 3.6),
          w = (e - a) / n;
        for (let k = 0; k < n; k++) {
          const u = a + w * (k + 0.5),
            [px, pz] = spot(f, u, 1.6);
          if (
            layout.places.some(
              (q) => abs(q.at[0] - px) + abs(q.at[1] - pz) < 4.4,
            )
          )
            continue;
          const c = [0x19c8d8, 0xff6a8a, 0xffbb4a, 0x8a7af0][
            (i + "nswe".indexOf(side)) % 4
          ];
          stick(solid, f, 0xdfe7f5, u, 1.86, 0.16, w - 0.1, 3.72, 0.32);
          stick(solid, f, NIGHT, u, 1.96, 0.18, w - 0.5, 3.1, 0.32);
          sheet(
            shops,
            f,
            u - w / 2 + 0.36,
            u + w / 2 - 0.36,
            0.55,
            3.38,
            0.36,
            WINDOW((i * 3 + k + "nswe".indexOf(side) * 2) % 8),
          );
          stick(solid, f, c, u, 3.62, 0.5, w - 0.2, 0.14, 0.9);
          stick(neon, f, 0xfff4dc, u, 3.5, 0.6, w - 0.8, 0.05, 0.3);
          if (k % 2) pools.add(0xffe2c0, px, 0.05, pz, 3.2, 1, 3.2);
        }
      }
    }
  });
  picture(faceOf(-44, -17, 262, 286, "s"), 3, 24, 4.4, 13.2, WIDE(1), 0.24);
  picture(faceOf(17, 42, 191, 208, "n"), 15, 24, 5, 11, WIDE(2), 0.24);
  picture(faceOf(47, 62, 209, 224, "e"), 3.4, 11.6, 4.8, 15.6, TALL(0), 0.24);
  picture(faceOf(-62, -50, 193, 222, "w"), 2, 10, 4.2, 14, TALL(1), 0.24);
  picture(faceOf(-96, -74, 211, 224, "w"), 3, 11, 4.8, 15, TALL(2), 0.24);

  // -------------------------------------------------------------------- meshes
  const two = T.DoubleSide,
    map = pictures(),
    copy = () => {
      const t = map.clone();
      t.needsUpdate = true;
      return t;
    },
    run = copy(),
    show = copy();
  hull.mesh(scene, new T.MeshStandardMaterial({ side: two, roughness: 0.55 }));
  shine.mesh(scene, new T.MeshBasicMaterial({ side: two, fog: false }));
  const window_ = panes();
  glass.mesh(scene, afar(new T.MeshBasicMaterial({ map: window_, side: two })));
  shops.mesh(scene, new T.MeshBasicMaterial({ map: window_, side: two }));
  ads.mesh(scene, new T.MeshBasicMaterial({ map, side: two, fog: false }));
  news.mesh(
    scene,
    new T.MeshBasicMaterial({ map: run, side: two, fog: false }),
  );
  screen.mesh(
    scene,
    new T.MeshBasicMaterial({ map: show, side: two, fog: false }),
  );
  return (clock) => {
    run.offset.x = (clock * 0.045) % 1;
    // The great screen shows each picture for six seconds.
    const k = Math.floor(clock / 6) % 4;
    show.offset.set((k % 2) / 2, k < 2 ? 0.75 : 0.5);
  };
}
learn({
  "gm-bush"(m) {
    m.leaves(0, 0.34, 0, 0.6, LEAF, 36, 0.72, 0.3);
  },
});
export default {
  kinds: [
    "gm-ring",
    "gm-post",
    "gm-land",
    "gm-lens",
    "gm-office",
    "gm-board",
    "gm-parked",
    "gm-garden",
    "gm-pavilion",
    "gm-bridge",
    "gm-ledge",
    "gm-canopy",
    "gm-slope",
    "gm-stair",
    "gm-bank",
  ],
  ground: flat(ground),
  dress,
};
