// Cloud shrine: a hillside temple by day. The floor climbs north in two long
// slopes to a pagoda, and the hall roofs reach the ground so they can be skated.
import { clamp } from "../core/math.js";
const smooth = (t) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
export default {
  id: "shrine",
  name: "Cloud shrine",
  text: "Temple roofs you can skate, up to the pagoda",
  wallTop: 15,
  terrain: (x, z) => 3 * smooth((z - 14) / 9) + 4 * smooth((z - 27) / 8),
  gridZ: [
    -30, 0, 14, 15.5, 17, 18.5, 20, 21.5, 23, 27, 28.3, 29.7, 31, 32.3, 33.7,
    35,
  ],
  spawns: [
    [0, -9],
    [-8, 3],
    [8, 4],
    [0, 11],
  ],
  stage: [31, 36, 2.75],
  build({ block, wedge, rail, pad }) {
    // Torii gates stand over the path; their beams are for grinding.
    for (const [z, y] of [
      [-13, 0],
      [11.5, 0],
      [25, 3],
    ]) {
      for (const s of [-1, 1])
        block(s * 5 - 0.35, s * 5 + 0.35, z - 0.35, z + 0.35, y + 4.6, "post");
      block(-6.8, 6.8, z - 0.5, z + 0.5, y + 5.4, "torii", y + 4.6);
      rail(-6.8, y + 5.5, z, 6.8, y + 5.5, z, "coping");
    }
    // Side halls whose roofs come down to the courtyard.
    for (const s of [-1, 1]) {
      wedge("x", s * 32 - 4, s * 32 + 4, -10, 10, 6, -s, "roof");
      wedge("x", s * 24 - 4, s * 24 + 4, -10, 10, 6, s, "roof");
      rail(s * 28, 6.1, -10, s * 28, 6.1, 10, "coping");
      // Courtyard walls carry the wall tags.
      block(s * 15 - 0.5, s * 15 + 0.5, -7, 8, 5, "slab");
      rail(s * 15, 5.1, -7, s * 15, 5.1, 8, "coping");
      // Bell and drum towers, then the upper halls.
      block(s * 23.5 - 3.5, s * 23.5 + 3.5, 18, 25, 9, "hall");
      block(s * 31 - 7, s * 31 + 7, 31, 41, 13, "hall");
      block(s * 34 - 5, s * 34 + 5, -39, -29, 9, "hall");
      rail(s * 25, 13.1, 31, s * 24, 9.1, 25, "line");
      rail(s * 27, 9.1, 18, s * 28, 6.3, 10.3, "line");
      rail(s * 29, 9.1, -29, s * 28, 6.3, -10.3, "line");
      rail(s * 2.8, 22.1, 37.4, s * 15, 5.4, 8.6, "cable");
      rail(s * 15, 5.3, -7.3, s * 12.8, 5.6, -29, "line");
      rail(s * 24.15, 13.1, 32, s * 24.15, 13.1, 40, "coping");
      rail(s * 20.15, 9.1, 18.8, s * 20.15, 9.1, 24.4, "coping");
      rail(s * 2.85, 22.1, 37.8, s * 2.85, 22.1, 40.7, "coping");
      pad(s * 11.5, 10.5, s * 22.5, 20.5);
      pad(s * 12.5, 26, s * 28, 34, 3);
      pad(s * 23.5, -19.5, s * 32, -31.5);
    }
    // The pagoda: three tiers, each a jump or a pad from the last.
    block(-8, 8, 34.5, 42, 12, "pagoda");
    block(-5.5, 5.5, 36.5, 42, 17, "pagoda");
    block(-3, 3, 37.5, 41, 22, "pagoda");
    pad(6.6, 30.4, 6.7, 36, 5);
    pad(-6.7, 38, -4.2, 39, 12);
    pad(4.8, 39, 1.6, 39.2, 17);
    // Gatehouse across the south, with a passage under its middle.
    block(-13, -4, -38, -29, 5.5, "hall");
    block(4, 13, -38, -29, 5.5, "hall");
    block(-4, 4, -36, -31, 5.5, "overpass", 4.7);
    wedge("z", -11.5, -5.5, -29, -20, 5.5, -1, "ramp");
    rail(4.4, 5.6, -29.15, 12.6, 5.6, -29.15, "coping");
    rail(-12.6, 5.6, -37.8, 12.6, 5.6, -37.8, "coping");
    pad(8.5, -21, 8.5, -32.5);
    for (const s of [-1, 1]) {
      wedge("z", s * 19 - 2, s * 19 + 2, -26, -21, 1.8, 1, "kicker");
      wedge("z", s * 19 - 2, s * 19 + 2, -21, -16, 1.8, -1, "kicker");
      rail(s * 8.5, 0.85, -8, s * 8.5, 0.85, 7, "street");
    }
  },
  tags: [
    [-15, 3.1, 0.5, "wall"],
    [15, 3.1, 0.5, "wall"],
    [0, 22, 39.2, "roof"],
    [-31, 13, 36, "roof"],
    [31, 13, 36, "roof"],
    [0, 5.5, -33.5, "roof"],
    [34, 9, -34, "roof"],
  ],
  loot: [
    [0, -4, "BAT", 0],
    [0, 5, "BOOMERANG", 0],
    [-5, -9, "item", 0],
    [5, -9, "item", 0],
    [-12, -11, "weapon", 0],
    [12, -11, "weapon", 0],
    [-17.6, 0, "item", 0],
    [17.6, 0, "item", 0],
    [0, -24, "weapon", 0],
    [-38.5, 0, "weapon", 1],
    [38.5, 0, "weapon", 1],
    [-28, -20, "item", 1],
    [28, -20, "item", 1],
    [-9, 21, "item", 1],
    [9, 21, "weapon", 1],
    [-34, 23, "weapon", 1],
    [34, 23, "item", 1],
    [-17, 34, "weapon", 1],
    [17, 34, "item", 1],
    [-28, 5, "item", 2],
    [28, -5, "weapon", 2],
    [-10, -35, "weapon", 2],
    [10, -36, "item", 2],
    [-23.5, 23, "weapon", 2],
    [24, 23, "item", 2],
    [-36, -36, "weapon", 2],
    [31, -37, "item", 2],
    [-35, 33, "item", 3],
    [-26, 39, "weapon", 3],
    [35, 33, "weapon", 3],
    [26, 39, "item", 3],
    [-6.8, 35.6, "item", 3],
    [6.8, 40, "weapon", 3],
    [-4.3, 41, "weapon", 4],
    [0, 38.4, "weapon", 4],
  ],
  gates: [
    [8.5, 2, 0],
    [17.6, 2.6, 4],
    [28, 7.2, 0],
    [32, 10, -31.5],
    [8.5, 6.6, -32.5],
    [-8.5, 4, -24],
    [-17.6, 2.6, -2],
    [-28, 7.2, 3],
    [-22.5, 10, 20.5],
    [-28, 14, 34],
    [6.7, 13, 36],
    [0.4, 23, 39.2],
    [0, 1.4, 0],
  ],
};
