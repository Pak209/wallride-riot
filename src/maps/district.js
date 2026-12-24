// Night District: the first arena. Rooftops, an overpass and a plaza in the
// middle, a ring road round them, and one more district on each side:
// skyline (north), expressway (east, -x), night market (south) and train yard
// with a parking deck (west, +x).
const { min, max } = Math;
export default {
  id: "district",
  name: "Night district",
  text: "Rooftops, an expressway and long cables",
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

    // A long line: rails joined end to end through these points.
    const line = (points, ...kinds) =>
      points.slice(1).forEach((b, i) => {
        rail(...points[i], ...b, kinds[i % kinds.length]);
      });

    // North: the skyline. A run of roofs with small steps along the front, and
    // towers behind it to wallride and climb.
    block(34.5, 47.5, 51, 61.5, 8.4, "building");
    block(19.5, 31.5, 52, 61.5, 9.6, "building");
    block(4.5, 16, 51, 56.5, 10.8, "building");
    block(4.5, 16, 56.5, 61.5, 16.5, "tower");
    block(-11.5, 1.5, 50.5, 56.5, 12, "building");
    block(-11.5, 1.5, 56.5, 61.5, 18.8, "tower");
    block(-28, -14.5, 52, 56.5, 10.8, "building");
    block(-28, -14.5, 56.5, 61.5, 15, "tower");
    block(-46, -32, 51, 61.5, 9.6, "building");
    line(
      [
        [52.4, 8.1, 52.15],
        [47.4, 8.5, 51.15],
        [35.3, 8.5, 51.15],
        [30.9, 9.7, 52.15],
        [20, 9.7, 52.15],
        [15.4, 10.9, 51.15],
        [5.4, 10.9, 51.15],
        [0.8, 12.1, 50.65],
        [-11, 12.1, 50.65],
        [-15.2, 10.9, 52.15],
        [-27.9, 10.9, 52.15],
        [-32.1, 9.7, 51.15],
        [-46, 9.7, 51.15],
        [-52.1, 8.1, 52.15],
      ],
      "line",
      "coping",
    );
    wedge("x", -5, 0, 44, 48, 2, 1, "kicker");
    wedge("x", 0, 5, 44, 48, 2, -1, "kicker");
    // Pads round the ring stand on its inner kerb, so that a skater who holds
    // boost down the middle of the road is never thrown off it.
    pad(41, 42.5, 41, 54.5);
    pad(-39, 42.5, -39, 54.5);
    pad(13, 42.5, 11, 53.8);
    // Corner blocks: stepped towers. Whoever climbs the front is still in the
    // air at the tower, and so climbs on.
    block(-61.5, -52, 52, 61.5, 8, "building");
    block(-61.2, -56.5, 55.3, 60.2, 14, "tower");
    block(52, 61.5, 52, 61.5, 8, "building");
    block(56.5, 61.2, 55.3, 60.2, 13, "tower");

    // East: the expressway, 88 m from ramp to ramp, with two blocks to ride.
    block(-57.5, -51.5, -30.5, 30.5, 6, "overpass", 5.4);
    // Closed ends, so nobody walks into a ramp from underneath. They reach up
    // to the deck's level: a climb up their sides ends on it, not inside it.
    for (const s of [-1, 1])
      block(-57.5, -51.5, s * 31.25 - 0.75, s * 31.25 + 0.75, 6, "pier");
    wedge("z", -57.5, -51.5, 32, 44, 6, -1, "road");
    wedge("z", -57.5, -51.5, -44, -32, 6, 1, "road");
    for (const z of [-24, -8, 8, 24])
      block(-55.1, -53.9, z - 0.6, z + 0.6, 5.4, "pillar");
    block(-61.8, -57.5, -26, -10, 10, "building");
    block(-61.8, -57.5, 6, 24, 11.5, "building");
    // Gantries reach over the deck from the street side only: the roof line
    // along the blocks runs past their open ends.
    for (const z of [-29, 0, 28]) {
      block(-56.6, -50.7, z - 0.5, z + 0.5, 11.2, "gantry", 10.4);
      block(-51.1, -50.7, z - 0.2, z + 0.2, 10.4, "post");
    }
    line(
      [
        [-51.65, 0.6, 43.4],
        [-51.65, 6.1, 32],
        [-51.65, 6.1, -32],
        [-51.65, 0.6, -43.4],
      ],
      "line",
      "coping",
    );
    line(
      [
        [-57.65, 10.1, -25.5],
        [-57.65, 10.1, -10.5],
        [-57.65, 11.6, 6.5],
        [-57.65, 11.6, 23.5],
      ],
      "coping",
      "line",
    );
    pad(-42.7, -14, -54.5, -14);
    // A launch bay behind the deck: one pad for each block's roof.
    pad(-59.7, -4.2, -59.7, -14.5);
    pad(-59.7, 0.4, -59.7, 10.6);

    // South: the night market. Low roofs, ramps, and a line of lanterns.
    for (const s of [-1, 1]) {
      // Ramps are as wide as their halls and shop fronts run flush, so that
      // nobody who comes off the street rails ends up in a corner.
      block(s * 39 - 5, s * 39 + 5, -61.5, -57, 3.6, "hall");
      wedge("z", s * 39 - 5, s * 39 + 5, -57, -49.5, 3.6, -1, "ramp");
      block(s * 19.5 - 7.5, s * 19.5 + 7.5, -61.5, -53.5, 4.4, "hall");
      block(s * 29 - 2, s * 29 + 2, -61.5, -53.5, 2.4, "hall");
      // Kickers in line with the street rails: grind, leap, grind.
      wedge("x", s * 19 - 5, s * 19, -51.6, -49, 1.8, 1, "kicker");
      wedge("x", s * 19, s * 19 + 5, -51.6, -49, 1.8, -1, "kicker");
      // Gates over the ring road.
      block(s * 45 - 4.6, s * 45 + 4.6, -40.5, -39.5, 8, "torii", 7.3);
      for (const x of [-4.2, 4.2])
        block(s * 45 + x - 0.3, s * 45 + x + 0.3, -40.3, -39.7, 7.3, "post");
      rail(s * 26.4, 0.85, -50.3, s * 33.4, 0.85, -50.3, "street");
    }
    block(-6, 6, -61.5, -52, 6.4, "pagoda");
    block(-4, 4, -61.2, -56.5, 10, "pagoda");
    line(
      [
        [-43.6, 3.7, -61.3],
        [-34.2, 3.7, -61.3],
        [-26.8, 4.5, -53.65],
        [-12.2, 4.5, -53.65],
        [-5.8, 6.5, -52.15],
        [5.8, 6.5, -52.15],
        [12.2, 4.5, -53.65],
        [26.8, 4.5, -53.65],
        [34.2, 3.7, -61.3],
        [43.6, 3.7, -61.3],
      ],
      "coping",
      "cable",
    );
    rail(-12, 0.85, -50.3, 12, 0.85, -50.3, "street");
    // Beside the temple, not in front: a leap off its front lands clear.
    pad(9, -42.7, 1, -54.3);
    // Corner blocks: the pagoda and the engine shed.
    block(-61.5, -51.5, -61.5, -51.5, 5, "pagoda");
    block(-60, -54, -60, -54, 9.4, "pagoda");
    block(52.5, 61.5, -61.5, -51.5, 6.6, "building");
    // Both ends of the market street: up onto the corner.
    pad(46, -49.8, 57, -56.5);
    pad(-46, -49.8, -55, -52.8);

    // West: the train yard, then the parking deck with its two levels. Cars
    // are coupled: nobody fits between them, and skates roll across the gap.
    for (const [x, z] of [
      [52.5, -34.8],
      [52.5, -22.4],
      [59, -39],
      [59, -26.6],
    ])
      block(x - 1.5, x + 1.5, z - 6, z + 6, 3.4, "car");
    // One straight line from corner to corner: over the train, down its ramp and
    // up onto the parking deck. Or stay low, between the tracks.
    wedge("z", 51, 54, -46.5, -40.8, 3.4, 1, "ramp");
    wedge("z", 51, 54, -16.4, -10.6, 3.4, -1, "ramp");
    block(57.5, 61.9, -16, -10, 10, "tower");
    // The signal gantry hangs above every jump off those ramps, at any speed.
    block(48.8, 56.6, -28.4, -27.2, 13.8, "gantry", 13);
    block(48.8, 49.2, -28, -27.6, 13, "post");
    block(50, 61.5, 4, 30, 3.6, "overpass", 3);
    block(50, 61.5, 16, 30, 8.2, "overpass", 7.6);
    block(51, 57, 4, 5, 3, "pier");
    block(57, 61, 29, 30, 7.6, "pier");
    // Both decks rest on their outer side: the inner 7 m are clear on every
    // level, from the ramp in to the drop at the far end.
    for (const x of [57.4, 60.6]) {
      block(x - 0.4, x + 0.4, 16.8, 17.6, 3, "pillar");
      block(x - 0.4, x + 0.4, 16.8, 17.6, 7.6, "post", 3.6);
    }
    wedge("z", 51, 57, -10, 4, 3.6, 1, "road");
    wedge("z", 57, 61.5, 30, 44, 8.2, -1, "road");
    line(
      [
        [51.15, 3.5, -40.6],
        [51.15, 3.5, -16.6],
        [50.15, 3.7, 4],
        [50.15, 3.7, 29.8],
      ],
      "coping",
      "line",
    );
    rail(60.35, 3.5, -44.8, 60.35, 3.5, -20.8, "coping");
    // The corner cable runs on along the top deck, right over the line below.
    rail(53.2, 8.1, 52.2, 50.4, 8.3, 30.8, "cable");
    rail(50.15, 8.3, 29.7, 50.15, 8.3, 16.3, "coping");
    pad(42.7, -12, 59.7, -13);
    pad(42.7, -30, 34.5, -30); // back in, to the tallest southern roof
    pad(56, 9, 56, 20, 3.6);
    pad(42.7, 8, 56, 21);

    // The long straights all end at a block. A kicker with a ledge behind it
    // throws whoever comes down them at its front, and a skater in the air
    // climbs the wall instead of stopping at it.
    for (const [x0, x1, front, s] of [
      [-61.5, -52, 52, 1],
      [52, 61.5, 52, 1],
      [-61.5, -51.5, -51.5, -1],
      [52.5, 61.5, -51.5, -1],
      [56.9, 61.9, -10, -1],
    ]) {
      const [ledge, foot] = [front - s * 1.5, front - s * 5];
      block(x0, x1, min(front, ledge), max(front, ledge), 1.8, "deck");
      wedge("z", x0, x1, min(ledge, foot), max(ledge, foot), 1.8, s, "kicker");
    }

    // Cables from the old roofs out over the ring road, and between corners.
    rail(3.85, 15.1, 38.8, 10.5, 11, 51, "cable");
    rail(-34, 8.5, 37.9, -39, 9.8, 50.9, "cable");
    rail(37.9, 5.1, 26, 49.9, 3.8, 11, "cable");
    rail(40.9, 7.1, -3, 57.7, 10.1, -12, "cable");
    rail(-40.9, 5.9, 8, -51.3, 6.2, 19, "cable");
    rail(-15, 6.5, -37, -19.5, 4.6, -53.4, "cable");
    rail(20, 6.1, -36, 19.5, 4.6, -53.4, "cable");
    rail(37.9, 9.1, -37, 52.8, 6.7, -52, "cable");
    rail(-55.4, 8.1, 52.2, -55.4, 6.2, 31, "cable");
    rail(-55.5, 9.5, -54.2, -55.4, 6.2, -31, "cable");
  },
  // Tags are claimed by touching them. Wall tags need a wallride.
  tags: [
    [-30, 3.1, 1, "wall"],
    [30, 3.1, 1, "wall"],
    [0, 15, 36, "roof"],
    [-33, 8.4, 32, "roof"],
    [56, 8.2, 24, "roof"],
    [0, 10, -59, "roof"],
    [20.5, 6, -32.5, "roof"],
  ],
  // Loot spots: x, z, "weapon" | "item" | a fixed weapon, and a grade from 0
  // (street) to 4 (the hardest spot). Better grades roll better tiers.
  loot: [
    [3.2, -6, "BAT", 0],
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
    [20.4, 32.6, "item", 2],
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
    // North
    [-5, 59, "weapon", 4],
    [10, 59, "item", 3],
    [-21, 59, "weapon", 3],
    [43, 58, "item", 2],
    [-59, 58, "weapon", 4],
    [59, 58, "weapon", 3],
    // East
    [-54.5, 16, "item", 1],
    [-54.5, -20, "weapon", 2],
    [-59.7, 15, "weapon", 3],
    [-59.7, -18, "item", 3],
    // South
    [-19, -58, "weapon", 1],
    [39, -59.3, "item", 1],
    [0, -54.5, "item", 2],
    [-57, -57, "weapon", 3],
    // West
    [59, -38, "item", 1],
    [59.7, -13, "weapon", 3],
    [55, 10, "item", 2],
    [57, -57, "item", 2],
  ],
  // Practice run: a grand tour through the plaza and right round the rim.
  gates: [
    [4, 1.6, -3],
    [31, 1.8, -13],
    [46, 1.6, -20],
    [52.5, 4.8, -33],
    [46, 1.6, -47],
    [20, 1.8, -47],
    [0, 7.8, -54.3],
    [-19, 5.8, -56],
    [-46, 1.6, -46],
    [-54.5, 7.4, -20],
    [-54.5, 7.4, 14],
    [-53, 1.6, 47],
    [-39, 11, 54],
    [-22, 12.2, 54],
    [-5, 13.4, 53.5],
    [10, 12.2, 53.5],
    [25, 11, 54],
    [41, 9.8, 54],
    [56, 9.6, 27],
    [44, 1.6, 14],
    [12.5, 1.6, 11.5],
  ],
  // Looks only: what stands about, on whatever is under it.
  props: [
    ["mast", -10.8, 60.8],
    ["tank", 14, 59],
    ["vent", 26, 60.3],
    ["vent", 29.6, 60.3],
    ["tank", -26, 59],
    ["vent", -34, 60.3],
    ["vent", 36.5, 60.3],
    ["mast", -60.6, 59.6],
    ["mast", 60.6, 59.6],
    ["tank", 22, 59.3],
    ["vent", -60.8, -11.4],
    ["vent", -60.8, 22.6],
    ["mast", 57.9, -15.6],
    ["vent", 54.2, -59.4],
    ["vent", 55.9, -59.4],
    ["mast", 55, -58.2],
    // Lamps and trees stand in the quiet spots, off the lines people skate.
    ["lamp", -61, 2.6],
    ["lamp", -59.4, -31.8],
    ["lamp", -60.8, 26.2],
    ["lamp", 59.1, -19.3],
    ["lamp", 62, -42.4],
    ["lamp", 61.8, 33.1],
    ["lamp", 50.8, 59.2],
    ["lamp", 33.3, 56.8],
    ["lamp", 2.6, 53.6],
    ["lamp", -13.4, 53.6],
    ["lamp", -30.9, 55.1],
    ["lamp", -9.3, -60.9],
    ["lamp", 8.4, -60.6],
    ["lamp", -31.3, -60.6],
    ["lamp", 31.3, -60.2],
    ["tree", -9.3, -57.9],
    ["tree", 10.1, -57.4],
    ["tree", -48.3, -58.9],
    ["tree", 45.4, -59.3],
    ["tree", -48.2, 58.3],
  ],
};
