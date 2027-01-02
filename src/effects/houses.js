// Which parts of `facade.js` make up a house: by its way of building, its floors
// and where its shop is. The same house always comes out the same.
import { FACE } from "./town-parts.js";
import { BAY, STOREY, GROUND } from "./facade.js";
const { max, round, abs } = Math;

// Colours of walls and trims, and what stands in the bays of a floor: one row is
// picked for a house, and a letter of it for every bay.
const LOOK = {
  tile: {
    wall: [0xd9a48c, 0xa9bcc4, 0xe0cfb4, 0xb8a8c8, 0x8fb0a4],
    trim: [0xf4ece0, 0x4c566c, 0xf0e4d0, 0xe8e4f0, 0xf0ead8],
    rows: ["BTBS", "TTSB", "BBST", "SBTB"],
  },
  wood: {
    wall: [0x8a5f44, 0x6f4a3a, 0x9a7450],
    trim: [0x3a261c, 0x2c1e1a, 0x4a3022],
    rows: ["LLP", "LPL", "PLL"],
  },
  plaster: {
    wall: [0xe8c89c, 0xdc9a80, 0xa8ccc0, 0xf0dcc0, 0xc8a8b8],
    trim: [0xfaf0dc, 0xf4e4d0, 0xf4f0e0, 0x8a5a48, 0xf4e8ec],
    rows: ["SBS", "SSBN", "BSSB", "SHSH"],
  },
  glass: {
    wall: [0x35557e, 0x3a4668, 0x2f6474],
    trim: [0xc4d4e8, 0xd8c8b0, 0x9ab8c8],
    rows: ["C"],
  },
  metal: {
    wall: [0x8fa4ac, 0xb0a89c, 0x6f8494],
    trim: [0x3c4a58, 0x4a4040, 0xd8e0e4],
    rows: ["RRRN", "RRNR", "R"],
  },
  edo: {
    wall: [0xf2e6cc, 0xe8d8bc, 0xf4ecdc],
    trim: [0x42291f, 0x352420, 0x4e3324],
    rows: ["LP", "PLL", "LLP"],
  },
  candy: {
    trim: [0xff6a9c, 0x3ab8e0, 0xffa82a, 0x8a6af0, 0xffffff],
    rows: ["O"],
  },
  brick: {
    wall: [0x8a4c40, 0x7a443c, 0x9a6450, 0x6e4a46, 0xa08c78],
    trim: [0x9a948a, 0x7c7870, 0xb0a490, 0x5c5450],
    rows: ["SN", "SBN", "NS", "HNS"],
  },
  white: {
    wall: [0xf2f6fa, 0xe6eef6],
    trim: [0x2f7fe0, 0x3a9ad8],
    rows: ["W", "WWWN"],
  },
  cyber: {
    wall: [0x1a2340, 0x241c44, 0x14303e],
    trim: [0x19e3f2, 0xff2f9d, 0x7a5aff, 0xffbb19],
    rows: ["YYU", "UYV", "YUYV"],
  },
  brutal: {
    wall: [0xaeaca2, 0xa09a90, 0xb8b4a8],
    trim: [0x8a8880, 0x7c7870],
    rows: ["D", "DDN", "DN"],
  },
  rust: {
    wall: [0xa8705a, 0x8a8480, 0x6f8a90, 0xb08850],
    trim: [0x4a3c38, 0x3a4044],
    rows: ["I", "IIF", "FII"],
  },
  canal: {
    wall: [0xf4e6cc, 0xf0c8ac, 0xc8e4dc, 0xf4dc9c],
    trim: [0x2f8f8a, 0xa8503a, 0x3a6a9c, 0x5a8a4a],
    rows: ["H", "HN", "HHB"],
  },
};
const PART = {
    B: "balcony",
    T: "terrace",
    S: "sash",
    N: "blank",
    L: "lattice",
    P: "plaster",
    C: "curtain",
    R: "strip",
    O: "round",
    W: "ribbon",
    Y: "cyber",
    U: "cyberbay",
    V: "cyberwall",
    D: "hood",
    I: "iron",
    F: "plate",
    H: "shutters",
  },
  // What a wall without a shop shows to the street.
  BACKS = ["back", "vents", "roller", "vents", "back"],
  QUOINS = new Set(["tile", "plaster", "canal", "metal", "white", "brick"]),
  FLAT = new Set(["edo", "wood", "cyber"]); // these have a roof edge of their own
// Shades of one side, as the painted sheets have them.
export const wallOf = (style, i, hue) =>
  style === "candy" ? hue : LOOK[style].wall[i % LOOK[style].wall.length];
export const trimOf = (style, i) =>
  LOOK[style].trim[(i + (i >> 3)) % LOOK[style].trim.length];

// `b`: middle, half sizes and top. `open`: sides with a shop, `mid(side)`: where
// its middle is. `shop`: the number of its goods.
export function house(facades, b, { style, i, open, hue, shop, mid }) {
  const wall = wallOf(style, i, hue),
    trim = trimOf(style, i),
    rows = LOOK[style].rows,
    row = rows[(i * 7 + (i >> 2)) % rows.length],
    H = Math.min(GROUND, b.top - 0.5),
    left = b.top - H,
    floors = max(1, round(left / STOREY)),
    tall = left / floors,
    home = [b.x, b.z];
  [..."nswe"].forEach((side, k) => {
    const f = FACE[side](b),
      len = f[6],
      bays = (from, to, y, h, pick) => {
        const n = max(1, round((to - from) / BAY)),
          w = (to - from) / n;
        for (let a = 0; a < n; a++)
          facades.add(
            pick(a, n),
            from + w * (a + 0.5),
            y,
            w,
            h,
            wall,
            trim,
            i * 31 + k * 7 + a * 3 + round(y) * 13,
          );
      };
    facades.wall(f, home);
    const back = (a) => BACKS[(i + k * 2 + a) % BACKS.length];
    if (open.includes(side)) {
      const w = Math.min(len, 8),
        m = mid(side);
      facades.add("shop", m, 0, w, H, wall, trim, i * 5 + k, shop);
      if (m - w / 2 > 0.3) bays(0, m - w / 2, 0, H, back);
      if (len - m - w / 2 > 0.3) bays(m + w / 2, len, 0, H, back);
    } else bays(0, len, 0, H, back);
    for (let q = 0; q < floors; q++)
      bays(0, len, H + q * tall, tall, (a, n) =>
        tall < 1.6
          ? "blank"
          : PART[
              row[(a + (abs(a * 2 - n + 1) === n - 1 ? 0 : q)) % row.length]
            ],
      );
    facades.add("band", len / 2, H, len, 1, wall, trim);
    if (!FLAT.has(style))
      facades.add("cornice", len / 2, b.top - 0.02, len + 0.6, 1, wall, trim);
    if (QUOINS.has(style)) {
      facades.add("corner", 0, 0, 1, b.top, wall, trim);
      facades.add("end", len, 0, 1, b.top, wall, trim);
    }
  });
}
