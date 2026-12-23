// Cloud shrine: a hillside temple by day. The floor climbs north in two long
// slopes to a pagoda, and the hall roofs reach the ground so they can be skated.
// Round it runs a ring road, and outside that a second ring of places joined up
// high: the lower garden (south), a row of roofs (+x), the bell terrace and long
// gallery (north), and the bamboo garden with its torii stairway (-x).
import { clamp } from "../core/math.js";
const smooth = (t) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
// Where the torii stand over the ring road, and the height of their beams.
const STAIR = [
  [38, 12.4],
  [24, 8.4],
  [10, 5.4],
  [0, 5.4],
  [-10, 5.4],
  [-20, 5.4],
  [-30, 5.4],
];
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
      block(s * 34 - 5.5, s * 34 + 5.5, -39.5, -28.5, 9, "hall");
      rail(s * 25, 13.1, 31, s * 24, 9.1, 25, "line");
      rail(s * 27, 9.1, 18, s * 28, 6.3, 10.3, "line");
      rail(s * 29, 9.1, -28.6, s * 28, 6.3, -10.3, "line");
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

    // ------------------------------------------------------------ the rim
    // South: the lower garden. A long wall to skate along and on top of, a
    // great torii over the path, and two tea houses.
    block(9, 41, -56.3, -53.7, 5, "hall");
    wedge("x", 41, 49.5, -56.3, -53.7, 5, -1, "ramp");
    rail(9.3, 5.1, -53.85, 40.7, 5.1, -53.85, "coping");
    rail(9.3, 5.1, -56.15, 40.7, 5.1, -56.15, "coping");
    for (const s of [-1, 1])
      block(s * 6 - 0.4, s * 6 + 0.4, -51.4, -50.6, 7.4, "post");
    block(-8.4, 8.4, -51.6, -50.4, 8.3, "torii", 7.4);
    rail(-8.4, 8.4, -51, 8.4, 8.4, -51, "coping");
    block(-20, -9, -59.5, -51.8, 6.5, "hall");
    block(-37, -25.5, -60.5, -53, 9, "hall");
    rail(9.2, 5.3, -55, -9.2, 6.6, -55, "line");
    rail(-12.6, 6.6, -51.95, -19.6, 6.6, -51.95, "coping");
    rail(-19.8, 6.6, -57, -25.7, 9.1, -57, "line");
    rail(-27.4, 9.1, -53.15, -34.8, 9.1, -53.15, "coping");
    rail(12, 5.6, -37.9, 14, 5.3, -54, "line");
    pad(28, -48.2, 28, -55);
    pad(-14.5, -47.4, -14.5, -55.5);
    pad(-31, -47.6, -31, -57);
    // South corners: the drum tower, and the moon-viewing steps.
    block(50.5, 61.5, -61.5, -50.5, 8, "hall");
    block(54.6, 60.4, -60.4, -54.6, 14, "pagoda");
    rail(39.3, 9.1, -39.3, 51.2, 8.2, -51.2, "cable");
    pad(47.8, -47.8, 52.9, -52.9);
    pad(52.8, -59, 57.3, -57.5, 8);
    block(-61.5, -50.5, -61.5, -50.5, 3, "hall");
    block(-61.5, -54.5, -61.5, -54.5, 6, "hall");
    block(-61.5, -58, -61.5, -58, 9, "hall");
    wedge("x", -50.5, -41.5, -61, -57.6, 3, -1, "ramp");
    rail(-37.2, 9.1, -56.5, -54.3, 6.3, -56.5, "cable");

    // +x: a row of roofs. Skate up one side, down the other into the bank.
    for (const [z0, z1, top] of [
      [-44, -31, 5.5],
      [-26, -11, 6.5],
      [-6, 9, 5.5],
    ]) {
      wedge("x", 50.8, 56, z0, z1, top, 1, "roof");
      wedge("x", 56, 61.2, z0, z1, top, -1, "roof");
      rail(56, top + 0.1, z0, 56, top + 0.1, z1, "coping");
    }
    block(50.5, 61.5, 14, 31, 9, "hall");
    rail(50.65, 9.1, 14.6, 50.65, 9.1, 30.4, "coping");
    rail(56, 5.6, 9.2, 56, 9.1, 13.8, "line");
    rail(27.2, 9.1, 21.5, 51, 9.2, 19, "cable");
    rail(56, 12.1, 50.3, 56, 9.2, 31.2, "line");
    pad(48.4, 25, 54, 25);
    wedge("z", 44, 48, -28, -22.5, 1.8, 1, "kicker");
    wedge("z", 44, 48, -22.5, -17, 1.8, -1, "kicker");

    // North: the long gallery on the high terrace. Ramps that start below the
    // floor rise out of it at both ends.
    for (const s of [-1, 1]) {
      block(s * 12.5 - 7.5, s * 12.5 + 7.5, 51.5, 60, 13, "hall");
      wedge("x", s * 35 - 15, s * 35 + 15, 52.5, 57.5, 13, -s, "ramp");
      pad(s * 13, 47.6, s * 13, 53.4);
    }
    block(-5, 5, 52.5, 59, 13, "overpass", 12.1);
    block(8, 17, 55.8, 60, 17.5, "pagoda");
    rail(-19.6, 13.1, 51.65, 19.6, 13.1, 51.65, "coping");
    rail(-19.6, 13.1, 59.85, 7.6, 13.1, 59.85, "coping");
    pad(5.6, 54.2, 10.6, 57.6, 13);
    // North corners: the bell terrace, and the treasure pagoda.
    block(50.5, 61.5, 50.5, 61.5, 12, "hall");
    for (const x of [54.6, 60.4])
      for (const z of [54.6, 60.4])
        block(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 16.4, "post");
    block(54, 61, 54, 61, 17.3, "overpass", 16.4);
    block(-61.5, -50.5, 50.5, 61.5, 12, "hall");
    block(-61.5, -55, 55, 61.5, 18, "pagoda");
    for (const s of [-1, 1]) {
      pad(s * 47.6, 47.6, s * 52.9, 52.9);
      rail(s * 36, 13.1, 41.1, s * 51.2, 12.2, 51.4, "line");
    }
    pad(52.2, 57.6, 56.4, 57.6, 12);
    pad(-53, 58, -57.8, 58, 12);
    rail(3.1, 22.1, 40, 53.8, 17.5, 55, "cable");
    rail(-3.1, 22.1, 40, -54.8, 18.2, 56, "cable");

    // -x: torii climb the ring road from the garden to the terrace. One rail
    // runs over them all, 68 m long, and on to the moon-viewing steps.
    STAIR.forEach(([z, y], i) => {
      for (const s of [-1, 1])
        block(
          -46.35 + s * 4,
          -45.65 + s * 4,
          z - 0.35,
          z + 0.35,
          y - 0.8,
          "post",
        );
      block(-51.2, -40.8, z - 0.5, z + 0.5, y, "torii", y - 0.8);
      if (i)
        rail(
          -46,
          STAIR[i - 1][1] + 0.1,
          STAIR[i - 1][0],
          -46,
          y + 0.1,
          z,
          "line",
        );
    });
    rail(-46, 5.5, -30, -54, 6.3, -54.2, "line");
    rail(-27.2, 9.1, 21.5, -44.6, 8.8, 19.6, "cable");
    // The bamboo garden: walls set in a zigzag, for wall to wall chains.
    for (const [x, z0, z1, top] of [
      [-53.5, -44, -24, 5.5],
      [-58.5, -28, -8, 6.5],
      [-53.5, -13, 7, 5.5],
      [-58.5, 3, 23, 8],
    ]) {
      block(x - 0.4, x + 0.4, z0, z1, top, "slab");
      rail(x, top + 0.1, z0, x, top + 0.1, z1, "coping");
    }
    block(-61.5, -57, -45, -34, 4.5, "hall");
    block(-61, -52, 29, 43, 12, "hall");
    rail(-52.15, 12.1, 29.6, -52.15, 12.1, 42.4, "coping");
    pad(-55.4, -47.6, -59.2, -40);
    pad(-48.4, 31.5, -55, 33.5);
  },
  tags: [
    [-15, 3.1, 0.5, "wall"],
    [15, 3.1, 0.5, "wall"],
    [0, 22, 39.2, "roof"],
    [-31, 13, 36, "roof"],
    [0, 5.5, -33.5, "roof"],
    [56, 9, 21, "roof"],
    [-31, 9, -56.8, "roof"],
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
    // The rim: street level first, then what a climb is worth.
    [0, -57, "item", 0],
    [31, -60, "weapon", 0],
    [53.5, -28.5, "weapon", 0],
    [-56, -19, "item", 0],
    [-33, 49.5, "item", 1],
    [-56, 13, "weapon", 1],
    [20, -55, "item", 1],
    [56, -18.5, "item", 2],
    [-17, -57.5, "weapon", 2],
    [-59, -43, "item", 2],
    [52.6, -56, "item", 2],
    [-14, 57, "weapon", 3],
    [58.5, 28, "item", 3],
    [-56.5, 39, "weapon", 3],
    [-60, -60, "item", 3],
    [57.5, -57, "weapon", 4],
    [58, 58, "item", 4],
    [-59, 59, "weapon", 4],
  ],
  // A grand tour: over the side hall, round the south rim, through the bamboo,
  // up the towers to the gallery and the pagoda, and down the road again.
  gates: [
    [8.5, 2, 0],
    [28, 7.2, 0],
    [46, 1.6, -6],
    [56, 7.7, -19],
    [46, 1.6, -38],
    [28, 6.4, -55],
    [0, 1.8, -51],
    [-14.5, 7.9, -55.5],
    [-34, 1.6, -46],
    [-46, 1.8, -25],
    [-56, 2, -10],
    [-28, 7.2, 3],
    [-17.6, 2.2, -4],
    [-22.5, 10, 20.5],
    [-28, 14, 34],
    [-28, 8.6, 47],
    [-12, 14.4, 54],
    [6.7, 13.2, 36],
    [28, 14.2, 34],
    [46, 8.6, 38],
    [46, 1.8, 14],
    [24, 1.8, 13],
  ],
  props: [
    ["lamp", 50.2, 42],
    ["lamp", 6.4, 50.6],
    ["lamp", -6.4, 50.6],
    ["lamp", -55.8, 26],
    ["lamp", 30, -52.4],
    ["lamp", -51.6, -48.4],
    ["lamp", 8, -48.6],
    ["lamp", -8, -48.6],
    ["lamp", 43, -51.2],
    ["lamp", -40, -51.2],
    ["lamp", -22.7, -51.4],
    ["lamp", 50, -46],
    ["lamp", 49.6, -28.5],
    ["lamp", 49.6, -8.5],
    ["lamp", 49.6, 11.5],
    ["lamp", 49.6, 34],
    ["lamp", 21.5, 50.4],
    ["lamp", -21.5, 50.4],
    ["lamp", 41, 50.4],
    ["lamp", -41, 50.4],
    ["lamp", -51.4, 10],
    ["lamp", -51.4, -18.5],
  ],
};
