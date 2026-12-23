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
      // Shallow enough that push speed, straight up the middle of the west
      // hall, drops you on the torii over the ring road and not past it.
      wedge("x", s * 23.6 - 4.4, s * 23.6 + 4.4, -10, 10, 6, s, "roof");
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
    // Push speed lands on the path, well short of the great torii: its beam and
    // the tea house beside it are for those who boost.
    wedge("z", -11.5, -5.5, -29, -18, 5.5, -1, "ramp");
    rail(4.4, 5.6, -29.15, 12.6, 5.6, -29.15, "coping");
    rail(-12.6, 5.6, -37.8, 12.6, 5.6, -37.8, "coping");
    pad(8.5, -21, 8.5, -32.5);
    for (const s of [-1, 1]) {
      wedge("z", s * 19 - 2, s * 19 + 2, -26, -21, 1.8, 1, "kicker");
      wedge("z", s * 19 - 2, s * 19 + 2, -21, -16, 1.8, -1, "kicker");
      rail(s * 8.5, 0.85, -8, s * 8.5, 0.85, 7, "street");
    }

    // ------------------------------------------------------------ the rim
    // Everything out here joins up above the street, all the way round. The
    // pads stand off the ring road, so only those who want one meet it. Rail
    // ends either meet or stay 4 m apart: the game joins all that is closer,
    // and a skater would be seen to jump sideways.
    // South: the lower garden. A long wall to skate along and on top of, a
    // great torii over the path, and two tea houses. One line runs over all of
    // it, from the drum tower to the moon-viewing steps.
    block(9, 34, -57.3, -53.7, 5, "hall");
    wedge("x", 34, 44, -57.3, -53.7, 5, -1, "ramp");
    rail(9.3, 5.1, -53.85, 19.6, 5.1, -53.85, "coping");
    rail(20, 5.1, -53.85, 33.7, 5.1, -53.85, "coping");
    rail(9.3, 5.1, -57.15, 32, 5.1, -57.15, "coping");
    for (const s of [-1, 1])
      block(s * 6 - 0.4, s * 6 + 0.4, -51.4, -50.6, 7.4, "post");
    block(-8.4, 8.4, -51.6, -50.4, 8.3, "torii", 7.4);
    rail(-8.4, 8.4, -51, 8.4, 8.4, -51, "coping");
    block(-20, -9, -59.5, -51.8, 6.5, "hall");
    block(-37, -25.5, -60.5, -53, 9, "hall");
    rail(9.2, 5.3, -55.3, -9.2, 6.6, -55.3, "line");
    rail(-12.6, 6.6, -51.95, -19.6, 6.6, -51.95, "coping");
    rail(-19.8, 6.6, -55.4, -25.7, 9.1, -55.4, "line");
    rail(-29, 9.1, -53.15, -34.3, 9.1, -53.15, "coping");
    rail(12, 5.6, -37.9, 19.6, 5.3, -52.6, "line");
    pad(30, -50.9, 17.5, -55.5);
    pad(-27, -50.7, -14.5, -55.5);
    pad(-47, -50.7, -31, -55.8);
    // South corners: the drum tower, and the moon-viewing steps.
    block(50.5, 61.5, -61.5, -50.5, 8, "hall");
    block(55.2, 61.5, -61.5, -55.2, 14, "pagoda");
    rail(33.8, 5.2, -53.8, 50.3, 8.1, -51.9, "line");
    rail(39.3, 9.1, -39.3, 51.2, 8.2, -51.2, "cable");
    pad(37, -50.9, 52.6, -53);
    pad(55, -53.2, 58.4, -58.1, 8);
    block(-61.5, -50.5, -61.5, -50.5, 3, "hall");
    block(-61.5, -54.5, -61.5, -54.5, 6, "hall");
    block(-61.5, -58, -61.5, -58, 9, "hall");
    wedge("x", -50.5, -41.5, -55.5, -52, 3, -1, "ramp");
    rail(-37.2, 9.1, -55.85, -54.3, 6.3, -56.5, "cable");

    // +x: a row of roofs, no steeper than the side halls: a skater at full
    // speed leaves the ridge for the perimeter wall, not for the sky over it.
    for (const [z0, z1, top] of [
      [-44, -31, 4.2],
      [-26, -11, 5],
      [-6, 5, 4.2],
    ]) {
      wedge("x", 50.6, 56.4, z0, z1, top, 1, "roof");
      wedge("x", 56.4, 62.2, z0, z1, top, -1, "roof");
      rail(56.4, top + 0.1, z0, 56.4, top + 0.1, z1, "coping");
    }
    block(50.5, 61.5, 14, 31, 9, "hall");
    rail(50.65, 9.1, 14.6, 50.65, 9.1, 30.4, "coping");
    rail(56.4, 4.3, 5.2, 56.4, 9.1, 13.8, "line");
    rail(27.2, 9.1, 21.5, 51, 9.2, 19, "cable");
    rail(56.4, 12.1, 50.3, 56.4, 9.2, 31.2, "line");
    pad(51.7, 6.7, 54.8, 24.4);
    wedge("z", 44, 48, -28, -22.5, 1.8, 1, "kicker");
    wedge("z", 44, 48, -22.5, -17, 1.8, -1, "kicker");

    // North: the long gallery on the high terrace. Ramps that start below the
    // floor rise out of it at both ends, and one line runs the whole front of
    // it from corner to corner, 100 m.
    for (const s of [-1, 1]) {
      block(s * 12 - 8, s * 12 + 8, 51.5, 60, 13, "hall");
      wedge("x", s * 35 - 15, s * 35 + 15, 52.5, 57.5, 13, -s, "ramp");
      rail(s * 50.3, 12.2, 51.65, s * 19.9, 13.1, 51.65, "cable");
    }
    // The two pads throw across each other, so a skater who comes along the
    // front keeps going the same way.
    pad(4, 50.6, -8.5, 55);
    pad(-4, 50.6, 8.5, 53.7);
    block(-4, 4, 52.5, 59, 13, "overpass", 12.1);
    block(8, 17, 55.8, 60, 17.5, "pagoda");
    rail(-19.6, 13.1, 51.65, 19.6, 13.1, 51.65, "coping");
    rail(-19.6, 13.1, 59.85, 7.6, 13.1, 59.85, "coping");
    pad(-2, 57.4, 11, 57.9, 13);
    // North corners: the bell terrace, and the treasure pagoda.
    block(50.5, 61.5, 50.5, 61.5, 12, "hall");
    for (const x of [54.6, 60.4])
      for (const z of [54.6, 60.4])
        block(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 16.4, "post");
    block(54, 61, 54, 61, 17.3, "overpass", 16.4);
    block(-61.5, -50.5, 50.5, 61.5, 12, "hall");
    block(-61.5, -55, 55, 61.5, 18, "pagoda");
    for (const s of [-1, 1]) {
      rail(s * 36, 13.1, 41.1, s * 51.2, 12.2, 51.4, "line");
      pad(s * 50.6, 42, s * 52, 52.2);
    }
    pad(52, 55.3, 57.4, 58.4, 12);
    pad(-52.4, 55.6, -58.8, 59.2, 12);
    rail(3.1, 22.1, 40, 53.8, 17.5, 55, "cable");
    rail(-3.1, 22.1, 40, -54.8, 18.2, 56, "cable");

    // -x: torii climb the ring road from the garden to the terrace. One rail
    // comes off the treasure pagoda, runs over them all and on to the
    // moon-viewing steps: 107 m.
    rail(-51, 12.2, 50.3, -46.1, 12.5, 38.6, "line");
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
    rail(-27.2, 9.1, 21.5, -44.9, 5.8, 11, "cable");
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
    pad(-50.9, 12.8, -55.2, 32);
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
    [3.2, -2, "BAT", 0],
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
    [31, -58.7, "weapon", 0],
    [53.5, -28.5, "weapon", 0],
    [-56, -19, "item", 0],
    [-33, 49.5, "item", 1],
    [-56, 13, "weapon", 1],
    [24, -55.5, "item", 1],
    [56.4, -18.5, "item", 2],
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
    [56.4, 6.4, -19],
    [46, 1.6, -38],
    [41, 4.6, -54.4],
    [0, 4.6, -55],
    [-14.5, 7.9, -55.5],
    [-34, 1.6, -46],
    [-46, 1.8, -25],
    [-56, 2, -10],
    [-28, 7.2, 3],
    [-17.6, 2.2, -4],
    [-22.5, 10, 20.5],
    [-34, 14.2, 38.5],
    [-51, 13.6, 51.2],
    [0, 14.4, 53.6],
    [6.7, 13.2, 36],
    [28, 14.2, 34],
    [46, 8.6, 38],
    [46, 1.8, 14],
    [24, 1.8, 13],
  ],
  // Lamps stand where nobody skates: behind the posts of the torii, and in
  // the corners between a ramp and its house.
  props: [
    ["lamp", -50, -29.2],
    ["lamp", -50, -19.2],
    ["lamp", -50, -9.2],
    ["lamp", -50, 0.8],
    ["lamp", -50, 9.2],
    ["lamp", -6, -50],
    ["lamp", 6, -50],
    ["lamp", -50.1, -55.9],
    ["lamp", -20.35, 52.15],
    ["lamp", 20.35, 52.15],
  ],
};
