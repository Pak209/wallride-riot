// Kagari Underground: the last station of the line. Two trains stand at a
// platform between them, a concourse crosses over the tracks, galleries run
// along both sides and stairs join them.
const ends = [-1, 1];
export default {
  id: "metro",
  name: "Kagari Underground",
  text: "Platform, parked trains and a concourse above",
  limit: 42,
  bank: 0,
  ceiling: 13,
  wallTop: 13,
  spawns: [
    [10.2, -14],
    [-10.2, 14],
    [18, 10],
    [-18, -10],
  ],
  stage: [18, -12, 0.4],
  build({ block, wedge, rail, pad }) {
    // The platform, with a slope at each end.
    block(-8, 8, -30, 30, 1.1, "platform");
    for (const s of ends) {
      wedge("z", -8, 8, s * 32 - 2, s * 32 + 2, 1.1, -s, "ramp");
      for (const [z0, z1] of [
        [22, 36],
        [5.5, 19.5],
      ])
        for (const e of ends)
          block(
            s * 14 - 1.6,
            s * 14 + 1.6,
            Math.min(e * z0, e * z1),
            Math.max(e * z0, e * z1),
            3.5,
            "train",
          );
      // Up from the platform to the concourse.
      wedge("z", -2.5, 2.5, s * 11.5 - 7.5, s * 11.5 + 7.5, 6, -s, "escalator");
      block(-1.6, 1.6, s * 25 - 1.6, s * 25 + 1.6, 3.9, "kiosk");
      for (const z of [10, 21]) {
        for (const e of ends)
          block(
            e * 5.6 - 0.4,
            e * 5.6 + 0.4,
            s * z - 0.4,
            s * z + 0.4,
            13,
            "column",
          );
      }
      // Stairs from the ground beside the tracks.
      for (const e of ends)
        wedge(
          "z",
          s * 26.5 - 2.5,
          s * 26.5 + 2.5,
          e * 12 - 8,
          e * 12 + 8,
          6,
          -e,
          "stairs",
        );
      block(s * 36.25 - 6.25, s * 36.25 + 6.25, -42.5, 42.5, 6, "gallery", 5.4);
      for (const z of [-34, -17, 17, 34])
        block(
          s * 31.2 - 0.45,
          s * 31.2 + 0.45,
          z - 0.45,
          z + 0.45,
          5.4,
          "column",
        );
      block(s * 20 - 0.5, s * 20 + 0.5, s * 29 - 7, s * 29 + 7, 6, "slab");
      for (const e of ends) pad(s * 23, e * 31, s * 33.6, e * 31);
    }
    block(-30, 30, -4, 4, 6, "gallery", 5.4);
    // Solid under the head of each flight.
    block(-2.5, 2.5, -4, 4, 5.4, "core");
    for (const s of ends)
      block(s * 26.5 - 2.5, s * 26.5 + 2.5, -4, 4, 5.4, "core");
    // The clock and the boards hang over the platform ends.
    for (const s of ends)
      block(-7, 7, s * 34.4 - 0.5, s * 34.4 + 0.5, 9.4, "board", 7.4);
    for (const s of ends) {
      rail(-29, 6.1, s * 3.85, 29, 6.1, s * 3.85, "coping");
      rail(s * 30.15, 6.1, 5, s * 30.15, 6.1, 41, "coping");
      rail(s * 30.15, 6.1, -5, s * 30.15, 6.1, -41, "coping");
      rail(-29.6, 6.5, s * 28, 29.6, 6.5, s * 28, "cable");
      rail(s * 7.85, 1.2, 5, s * 7.85, 1.2, 29, "coping");
      rail(s * 7.85, 1.2, -5, s * 7.85, 1.2, -29, "coping");
      rail(s * 20, 6.1, s * 22, s * 20, 6.1, s * 36, "coping");
      for (const e of ends)
        rail(s * 12.6, 3.6, e * 6, s * 12.6, 3.6, e * 19, "coping");
    }
  },
  tags: [
    [20, 3.1, 29, "wall"],
    [-20, 3.1, -29, "wall"],
    [0, 6, 0, "roof"],
    [36, 6, -30, "roof"],
    [-36, 6, 30, "roof"],
    [14, 3.5, -29, "roof"],
    [-14, 3.5, 29, "roof"],
  ],
  loot: [
    [6, -7, "BAT", 0],
    [-6, 7, "BOOMERANG", 0],
    [10.2, 8, "item", 0],
    [-10.2, -8, "item", 0],
    [18.5, 0.5, "weapon", 0],
    [-18.5, -0.5, "weapon", 0],
    [5, 27, "item", 1],
    [-5, -27, "item", 1],
    [14, 12, "weapon", 1],
    [-14, -12, "weapon", 1],
    [14, 29, "item", 1],
    [-14, -29, "item", 1],
    [23, 36, "item", 1],
    [-23, -36, "weapon", 1],
    [20, -20, "item", 1],
    [-20, 20, "item", 1],
    [0, 38, "weapon", 2],
    [0, -38, "item", 2],
    [35, 14, "item", 2],
    [-35, -14, "weapon", 2],
    [36, 33, "weapon", 3],
    [-36, -33, "item", 3],
    [36, -8, "weapon", 3],
    [-36, 8, "item", 3],
    [0, 25, "weapon", 3],
    [0, -25, "item", 4],
  ],
  gates: [
    [5, 2.9, 0],
    [5, 2.9, 18],
    [0, 2.4, 32],
    [20, 1.8, 39],
    [26.5, 1.8, 24],
    [26.5, 5, 10],
    [33, 7.8, 0],
    [36, 7.8, -20],
    [23, 1.8, -31],
    [14, 5.3, -14],
    [0, 7.8, 0],
    [-14, 5.3, 14],
    [-23, 1.8, 31],
    [-36, 7.8, 20],
    [-33, 7.8, 0],
    [-26.5, 5, -10],
    [-20, 1.8, -39],
    [0, 2.4, -32],
  ],
  props: [],
};
