// Kagari Old Gym: a sports hall that was locked up years ago. A stand with four
// plywood ramps, vaulting boxes to climb, jets that throw one onto the brick towers
// and steel gantries between them. Saves know it as "playhouse".
const ends = [-1, 1];
export default {
  id: "playhouse",
  name: "Kagari Old Gym",
  text: "A locked-up sports hall: ramps, boxes, gantries",
  limit: 36,
  bank: 0,
  ceiling: 17,
  wallTop: 17,
  spawns: [
    [9, -9],
    [-9, 9],
    [-9, -9],
    [9, 9],
  ],
  stage: [26, -10, -1.2],
  build({ block, wedge, rail, pad }) {
    block(-6, 6, -6, 6, 3, "soft");
    block(-2, 2, -2, 2, 6, "soft");
    for (const s of ends) {
      wedge("x", s * 10 - 4, s * 10 + 4, -2.5, 2.5, 3, -s, "slide");
      wedge("z", -2.5, 2.5, s * 10 - 4, s * 10 + 4, 3, -s, "slide");
      block(s * 22 - 0.5, s * 22 + 0.5, -7, 7, 6.5, "slab");
      // The upper decks at both ends, and the bridges before them.
      block(-14, 14, s * 33.25 - 3.25, s * 33.25 + 3.25, 5, "soft");
      wedge("z", -3, 3, s * 26 - 4, s * 26 + 4, 5, s, "slide");
      block(-16, 16, s * 20 - 1.3, s * 20 + 1.3, 8, "bridge", 7.3);
      for (const e of ends) {
        block(s * 20 - 4, s * 20 + 4, e * 20 - 4, e * 20 + 4, 8, "tower");
        block(s * 14 - 2, s * 14 + 2, e * 12 - 2, e * 12 + 2, 4, "abc");
        block(s * 30 - 2, s * 30 + 2, e * 30 - 2, e * 30 + 2, 4, "abc");
        block(s * 30 - 2, s * 30 + 2, e * 16 - 2, e * 16 + 2, 3, "abc");
        pad(s * 26.4, e * 11, s * 20.4, e * 19.4);
      }
    }
    for (const s of ends) {
      rail(s * 22, 6.6, -7, s * 22, 6.6, 7, "coping");
      rail(-15, 8.1, s * 18.85, 15, 8.1, s * 18.85, "coping");
      rail(-15, 8.1, s * 21.15, 15, 8.1, s * 21.15, "coping");
      rail(-13, 5.1, s * 30.15, 13, 5.1, s * 30.15, "coping");
      // Monkey bars from tower to tower, over the ride walls.
      rail(s * 20, 8.2, -15.8, s * 20, 8.2, 15.8, "cable");
      rail(-9, 0.85, s * 15.6, 9, 0.85, s * 15.6, "street");
      rail(s * 17.6, 0.85, -6, s * 17.6, 0.85, 6, "street");
    }
  },
  tags: [
    [-22, 3.1, 0.5, "wall"],
    [22, 3.1, 0.5, "wall"],
    [0, 6, 0, "roof"],
    [20, 8, 20, "roof"],
    [-20, 8, -20, "roof"],
    [0, 5, 33, "roof"],
    [0, 5, -33, "roof"],
  ],
  loot: [
    [13, -4, "BAT", 0],
    [-13, 4, "BOOMERANG", 0],
    [-10, -5, "item", 0],
    [10, 5, "item", 0],
    [19.6, -4, "weapon", 0],
    [-19.6, 4, "weapon", 0],
    [4, 4, "item", 1],
    [-4, -4, "item", 1],
    [14, 12, "weapon", 1],
    [-14, -12, "weapon", 1],
    [14, -12, "item", 1],
    [-14, 12, "item", 1],
    [28, 4, "item", 1],
    [-28, -4, "weapon", 1],
    [30, 16, "weapon", 2],
    [-30, -16, "item", 2],
    [30, -16, "item", 2],
    [-30, 16, "weapon", 2],
    [0, 20, "item", 3],
    [0, -20, "weapon", 3],
    [30, -30, "item", 2],
    [-30, 30, "item", 2],
    [20, -20, "weapon", 4],
    [-20, 20, "item", 4],
  ],
  gates: [
    [0, 4.4, 7],
    [0, 3.4, 24],
    [0, 6.8, 33],
    [22, 1.8, 28],
    [28, 1.8, 10],
    [28, 1.8, -10],
    [22, 1.8, -28],
    [0, 6.8, -33],
    [0, 3.4, -24],
    [-10, 9.8, -20],
    [-20, 9.8, -17],
    [-20, 9.8, 17],
    [-10, 9.8, 20],
    [-15, 1.8, 0],
    [0, 7.8, 0],
  ],
  props: [],
};
