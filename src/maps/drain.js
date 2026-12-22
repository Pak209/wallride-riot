// Storm drain: a dry flood canal at sunrise. The canal is one long half-pipe,
// so speed from its floor turns into air above the streets on both sides.
import { abs, clamp } from "../core/math.js";
export const FLOOR = 11, // half width of the canal floor
  LIP = 19, // where the sides reach street level
  STREET = 4;
const smooth = (t) => t * t * (3 - 2 * t);
export default {
  id: "drain",
  name: "Storm drain",
  text: "A giant half-pipe between two streets",
  wallTop: 13,
  terrain: (x) =>
    STREET * smooth(clamp((abs(x) - FLOOR) / (LIP - FLOOR), 0, 1)),
  // Where the floor mesh needs vertices to follow the curve.
  grid: [0, 11, 12, 13, 14, 15, 16, 17, 18, 19, 30],
  spawns: [
    [0, -13],
    [-8, 8],
    [8, 9],
    [0, 14],
  ],
  stage: [32, 31, 2.75],
  build({ block, wedge, rail, pad }) {
    // Two bridges join the streets. Their ends stand on the canal sides.
    for (const s of [-1, 1]) {
      block(-14, 14, s * 20 - 2.5, s * 20 + 2.5, 4.2, "overpass", 3.6);
      for (const e of [-1, 1])
        block(
          e * 16.5 - 2.5,
          e * 16.5 + 2.5,
          s * 20 - 2.5,
          s * 20 + 2.5,
          4.2,
          "pier",
        );
      block(-0.6, 0.6, s * 20 - 0.6, s * 20 + 0.6, 3.6, "pillar");
    }
    // A funbox in the middle of the canal.
    wedge("x", -7, -2, -4, 4, 1.8, 1, "ramp");
    block(-2, 2, -4, 4, 1.8, "deck");
    wedge("x", 2, 7, -4, 4, 1.8, -1, "ramp");
    // Ride walls on both streets, each facing a building.
    for (const s of [-1, 1])
      block(s * 25 - 0.5, s * 25 + 0.5, -11, 11, 9, "slab");
    block(-41, -30, -8, 10, 10, "building");
    block(-41, -29, 24, 39, 12, "building");
    block(-38, -26, -38, -25, 8.5, "building");
    block(30, 41, -10, 8, 11, "building");
    block(27, 40, -39, -26, 13, "building");
    block(26, 38, 25, 37, 8, "building");
    // The pump house closes the north end; low blocks fill the south.
    block(-6, 6, 33, 41, 9, "tower");
    block(-3, 3, 36, 41, 14, "tower");
    block(-9, -3, -38, -32, 5, "building");
    block(3, 9, -36, -28, 7.5, "building");

    for (const s of [-1, 1]) {
      rail(s * 19.6, 4.7, -16, s * 19.6, 4.7, 16, "street");
      rail(s * 25, 9.1, -11, s * 25, 9.1, 11, "coping");
      rail(s * 2.8, 14.1, 36.8, s * 24.8, 9.4, 12, "cable");
      rail(-7, 0.85, s * 6.5, 7, 0.85, s * 6.5, "street");
      for (const e of [-2.35, 2.35])
        rail(-19, 4.3, s * 20 + e, 19, 4.3, s * 20 + e, "coping");
      rail(s * 2.85, 14.1, 37.2, s * 2.85, 14.1, 40.6, "coping");
    }
    rail(-25, 9.1, -11, -27, 8.6, -25, "line");
    rail(30.6, 13.1, -26.2, 31, 11.1, -10, "line");
    rail(31, 11.1, 8, 27, 8.1, 25, "line");
    rail(-31, 12.1, 24, -31, 10.1, 10, "line");
    rail(27.2, 13.1, -30, 8.6, 7.6, -32, "cable");
    rail(-26.2, 8.6, -33, -9, 5.2, -35, "cable");
    rail(-29.15, 12.1, 25, -29.15, 12.1, 38, "coping");
    rail(26.15, 8.1, 26, 26.15, 8.1, 36, "coping");
    rail(-30.15, 10.1, -7, -30.15, 10.1, 9, "coping");
    rail(30.15, 11.1, -9, 30.15, 11.1, 7, "coping");
    rail(-26.15, 8.6, -37, -26.15, 8.6, -26, "coping");
    rail(27.15, 13.1, -38, 27.15, 13.1, -27, "coping");

    pad(8, 11, 10, 20);
    pad(-8, -11, -10, -20);
    pad(0, 26.5, 0, 34.6);
    pad(6, -23.8, 6, -31);
    pad(5, 34, 0.8, 36.9, 9);
    pad(-23, 18, -32, 28, 4);
    pad(23, 18, 30, 28.5, 4);
    pad(-22.5, -20, -29, -29, 4);
    pad(22.5, -19, 30, -29, 4);
    pad(-27.6, 13, -34, 5, 4);
    pad(27.6, -13, 34, -5, 4);
  },
  tags: [
    [-25, 7.1, 0, "wall"],
    [25, 7.1, 0, "wall"],
    [0, 14, 38.6, "roof"],
    [-35, 12, 32, "roof"],
    [32, 8, 31, "roof"],
    [33, 13, -33, "roof"],
    [-6, 5, -35, "roof"],
  ],
  loot: [
    [0, -9, "BAT", 0],
    [0, 9, "BOOMERANG", 0],
    [-9.5, 0, "weapon", 0],
    [9.5, 0, "weapon", 0],
    [-6, -26, "item", 0],
    [7, 26, "item", 0],
    [-9, 36, "weapon", 0],
    [9, 38, "item", 0],
    [-22, 0, "item", 1],
    [22, 0, "weapon", 1],
    [-22, 12, "weapon", 1],
    [22, -12, "item", 1],
    [0, 0, "item", 1],
    [-6, 20, "item", 1],
    [6, -20, "weapon", 1],
    [-23, 32, "item", 1],
    [22, 32, "weapon", 1],
    [-22, -34, "weapon", 1],
    [23, -30, "item", 1],
    [-35, -4, "weapon", 2],
    [-36, 7, "item", 2],
    [36, 5, "weapon", 2],
    [35, -7, "item", 2],
    [-30, -35, "item", 2],
    [-34, -28, "weapon", 2],
    [28, 35, "item", 2],
    [35, 27, "weapon", 2],
    [4.6, 39, "item", 2],
    [-4.6, 39, "weapon", 2],
    [6, -34, "weapon", 2],
    [-33, 37, "weapon", 3],
    [-38, 27, "item", 3],
    [30, -36.5, "item", 3],
    [37.5, -29, "weapon", 3],
    [0, 37.2, "weapon", 4],
  ],
  gates: [
    [0, 2.8, 0],
    [15, 3.4, 8],
    [10, 5.4, 20],
    [22, 5.2, 14],
    [30, 9, 28],
    [27.7, 7, 0],
    [34, 12, -4],
    [30, 14, -29],
    [6, 8.6, -31],
    [-10, 5.4, -20],
    [-29, 9.6, -29],
    [-27.7, 7, 0],
    [-32, 13, 28],
    [0, 10, 34.8],
  ],
};
