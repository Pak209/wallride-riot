// Night District: the first arena. Rooftops, an overpass and a plaza.
export default {
  id: "district",
  name: "Night district",
  text: "Rooftops, an overpass and long cables",
  wallTop: 9,
  spawns: [
    [0, -13],
    [-7, 2],
    [7, 4],
    [0, 12],
  ],
  stage: [-13.5, 27.2, 2.75],
  build({ block, wedge, rail, pad }) {
    // Overpass across the whole district, with a street underneath.
    block(-28, 28, 14, 19, 5.4, "overpass", 4.8);
    for (const s of [-1, 1]) {
      block(s * 29 - 1, s * 29 + 1, 14, 19, 5.4, "pier");
      for (const x of [9, 20])
        block(s * x - 0.6, s * x + 0.6, 15.9, 17.1, 4.8, "pillar");
    }
    // North skyline: every roof is a jump, a wallride or a pad from the next.
    block(-38, -26, 24, 38, 8.4, "building");
    block(-21, -10, 24, 36, 6.6, "building");
    block(-6, 6, 26, 39, 10, "tower");
    block(-4, 4, 31, 39, 15, "tower");
    block(11, 22, 24, 35, 7.2, "building");
    block(27, 38, 24, 38, 5, "building");
    // South blocks, lower and joined by cables.
    block(-37, -25, -38, -24, 4.4, "building");
    block(-19, -8, -37, -27, 6.4, "building");
    block(-2, 10, -38, -30, 3, "deck");
    block(15, 26, -36, -24, 6, "building");
    block(31, 38, -38, -22, 9, "building");
    // Side streets: a ride wall facing a building makes a wall-kick alley.
    for (const s of [-1, 1])
      block(s * 30 - 0.5, s * 30 + 0.5, -9, 11, 5, "slab");
    block(36, 41, -14, 8, 7, "building");
    block(-41, -36, -6, 10, 5.8, "building");
    // Billboards hang over the plaza's edges. Skaters pass beneath them.
    for (const s of [-1, 1])
      block(s * 20 - 0.25, s * 20 + 0.25, -9, 9, 6.2, "billboard", 2);

    wedge("x", 30, 42, 14, 19, 5.4, -1, "road");
    wedge("x", -42, -30, 14, 19, 5.4, 1, "road");
    wedge("z", -37, -25, -24, -12, 4.4, -1, "ramp");
    wedge("z", -2, 10, -30, -21, 3, -1, "ramp");
    for (const s of [-1, 1]) {
      wedge("z", s * 25 - 2, s * 25 + 2, -5, 0, 2, 1, "kicker");
      wedge("z", s * 25 - 2, s * 25 + 2, 0, 5, 2, -1, "kicker");
    }
    for (const s of [-1, 1]) {
      rail(s * 10, 0.85, -10, s * 10, 0.85, 10, "street");
      rail(s * 30, 5.1, -9, s * 30, 5.1, 11, "coping");
      rail(s * 30, 5.1, 11, s * 28.4, 5.5, 14, "line");
      // The long slide: tower crown, over the skyline, down to the ride wall.
      rail(s * 3.7, 15.1, 30.8, s * 29.9, 5.4, 12.6, "cable");
      rail(s * 3.85, 15.1, 32, s * 3.85, 15.1, 38.5, "coping");
      rail(s * 20, 6.3, -9, s * 20, 6.3, 9, "coping");
    }
    for (const z of [14.15, 18.85]) rail(-28, 5.5, z, 28, 5.5, z, "coping");
    rail(11.15, 7.3, 25, 11.15, 7.3, 34, "coping");
    rail(21.85, 7.3, 25, 21.85, 7.3, 34, "coping");
    rail(-20.85, 6.7, 25, -20.85, 6.7, 35, "coping");
    rail(-10.15, 6.7, 25, -10.15, 6.7, 35, "coping");
    rail(15.15, 6.1, -35, 15.15, 6.1, -25, "coping");
    rail(25.85, 6.1, -35, 25.85, 6.1, -25, "coping");
    rail(-18.85, 6.5, -36, -18.85, 6.5, -28, "coping");
    rail(-8.15, 6.5, -36, -8.15, 6.5, -28, "coping");
    rail(30, 5.1, -9, 25.9, 6.1, -24, "line");
    rail(-30, 5.1, -9, -18.9, 6.5, -27, "line");
    rail(14.8, 6.1, -31, 5, 3.3, -34, "cable");
    rail(-7.8, 6.5, -31, 3, 3.3, -34, "cable");
    rail(31, 9.1, -23, 25.9, 6.2, -26, "cable");

    pad(-14, -16, -13.5, -31);
    pad(20.5, -14.5, 20.5, -29);
    pad(3, 21.5, 16, 29.5);
    pad(0, 17.4, 0, 28.6, 5.4);
    pad(-24, 17.4, -31, 30, 5.4);
    pad(18, 27, 1.2, 34, 7.2);
    pad(-34, 24.8, -14, 30, 8.4);
    pad(-17, 27, -1.2, 34, 6.6);
    for (const s of [-1, 1]) pad(s * 33.3, 9, s * 24, 16.5);
  },
  // Tags are claimed by touching them. Wall tags need a wallride.
  tags: [
    [-30, 3.1, 1, "wall"],
    [30, 3.1, 1, "wall"],
    [0, 15, 36, "roof"],
    [-33, 8.4, 32, "roof"],
    [33, 5, 32, "roof"],
    [-13.5, 6.4, -33.5, "roof"],
    [20.5, 6, -32.5, "roof"],
  ],
  // Loot spots: x, z, "weapon" | "item" | a fixed weapon, and a grade from 0
  // (street) to 4 (the hardest spot). Better grades roll better tiers.
  loot: [
    [0, -10, "BAT", 0],
    [0, 4, "BOOMERANG", 0],
    [-15, 0, "weapon", 0],
    [15, 0, "weapon", 0],
    [-7, -9, "item", 0],
    [7, -9, "item", 0],
    [-10, 16.5, "item", 1],
    [10, 16.5, "weapon", 1],
    [0, -32, "weapon", 1],
    [8, -36, "item", 1],
    [-34, -35, "weapon", 1],
    [-28, -27, "item", 1],
    [29, 27, "item", 1],
    [36, 35, "weapon", 1],
    [-18.5, 33, "weapon", 2],
    [-12.5, 33.5, "item", 2],
    [13.5, 32.5, "weapon", 2],
    [20, 26, "item", 2],
    [-10, -29, "weapon", 2],
    [-17, -35, "item", 2],
    [17.5, -26.5, "weapon", 2],
    [24, -34.5, "item", 2],
    [38.5, -10, "weapon", 2],
    [38.5, 4, "item", 2],
    [-38.5, 7, "weapon", 2],
    [-38.5, -2, "item", 2],
    [-28.5, 34, "weapon", 3],
    [-35, 28, "item", 3],
    [4.6, 28, "weapon", 3],
    [-4.6, 28, "item", 3],
    [34.5, -34, "weapon", 3],
    [34.5, -26, "item", 3],
    [0, 33, "weapon", 4],
  ],
  // Practice run: one lap that uses every kind of terrain.
  gates: [
    [10, 1.6, 4],
    [33.2, 2.6, -2],
    [20.5, 7, -29],
    [4, 4, -34],
    [-13.5, 7.4, -31],
    [-31, 3, -18],
    [-33.3, 2.6, 4],
    [-24, 6.4, 16.5],
    [-31, 9.4, 31],
    [-14, 7.6, 30],
    [0, 16, 35],
    [22, 9.6, 18.2],
    [0, 1.2, 0],
  ],
};
