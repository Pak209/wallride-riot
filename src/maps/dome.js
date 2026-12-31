// Kagari Dome: a skate stadium under one roof. A stage in the middle with a ramp
// on each side, stands to ride on all round, four towers in the corners and a
// catwalk from one to the next, under the lamps.
const ends = [-1, 1];
export default {
  id: "dome",
  name: "Kagari Dome",
  text: "A packed stadium: stage, stands and catwalks",
  limit: 42,
  ceiling: 20,
  wallTop: 7,
  spawns: [
    [14, -14],
    [-14, 14],
    [-14, -14],
    [14, 14],
  ],
  stage: [22, 13, -2.3],
  build({ block, wedge, rail, pad }) {
    block(-6, 6, -6, 6, 1.8, "stage");
    // The big screens hang over it.
    block(-3.6, 3.6, -3.6, 3.6, 14, "cube", 10);
    for (const s of ends) {
      wedge("x", s * 9 - 3, s * 9 + 3, -4, 4, 1.8, -s, "ramp");
      wedge("z", -4, 4, s * 9 - 3, s * 9 + 3, 1.8, -s, "ramp");
      // A ride wall on both sides, and a jump before each stand.
      block(s * 20 - 0.5, s * 20 + 0.5, -8, 8, 7, "slab");
      wedge("z", -4, 4, s * 18.5 - 1.5, s * 18.5 + 1.5, 1.4, s, "kicker");
      wedge("z", -4, 4, s * 21.5 - 1.5, s * 21.5 + 1.5, 1.4, -s, "kicker");
      // The stands: low ones at the ends, high ones along the sides.
      block(-24, 24, s * 37.25 - 5.25, s * 37.25 + 5.25, 4, "stand");
      wedge("z", -8, 8, s * 28.5 - 3.5, s * 28.5 + 3.5, 4, s, "ramp");
      block(s * 37.25 - 5.25, s * 37.25 + 5.25, -14, 14, 6, "stand");
      for (const e of ends) {
        wedge(
          "z",
          s * 36 - 3,
          s * 36 + 3,
          e * 19 - 5,
          e * 19 + 5,
          6,
          -e,
          "ramp",
        );
        block(s * 32 - 4, s * 32 + 4, e * 32 - 4, e * 32 + 4, 9, "tower");
        pad(s * 22.5, e * 22.5, s * 31.4, e * 31.4);
      }
      block(-28, 28, s * 33 - 1.2, s * 33 + 1.2, 9, "gantry", 8.3);
      block(s * 33 - 1.2, s * 33 + 1.2, -28, 28, 9, "gantry", 8.3);
    }
    // From the catwalk onto the screens.
    for (const s of ends) {
      pad(s * 33, 0, s * 2, 0, 9);
      rail(s * 20, 7.1, -8, s * 20, 7.1, 8, "coping");
      rail(-9, 0.85, s * 14.6, 9, 0.85, s * 14.6, "street");
      rail(s * 14.6, 0.85, -9, s * 14.6, 0.85, 9, "street");
      rail(-23, 4.1, s * 32.15, 23, 4.1, s * 32.15, "coping");
      rail(s * 32.15, 6.1, -13, s * 32.15, 6.1, 13, "coping");
      for (const e of [-1.05, 1.05]) {
        rail(-27, 9.1, s * 33 + e, 27, 9.1, s * 33 + e, "coping");
        rail(s * 33 + e, 9.1, -27, s * 33 + e, 9.1, 27, "coping");
      }
    }
  },
  tags: [
    [-20, 3.1, 0.5, "wall"],
    [20, 3.1, 0.5, "wall"],
    [0, 14, 0, "roof"],
    [0, 4, 39, "roof"],
    [0, 4, -39, "roof"],
    [-33, 9, 33, "roof"],
    [33, 9, -33, "roof"],
  ],
  loot: [
    [4, -2, "BAT", 0],
    [-4, 2, "BOOMERANG", 0],
    [9, -15, "item", 0],
    [-9, 15, "item", 0],
    [-16.5, 3, "weapon", 0],
    [16.5, -3, "weapon", 0],
    [-24, 0, "item", 1],
    [24, 0, "item", 1],
    [-12, 24, "weapon", 1],
    [12, -24, "weapon", 1],
    [12, 24, "item", 1],
    [-12, -24, "item", 1],
    [18, 38, "weapon", 2],
    [-18, -38, "weapon", 2],
    [-18, 38, "item", 2],
    [18, -38, "item", 2],
    [38, 0, "item", 2],
    [-38, 0, "item", 2],
    [31, 31, "weapon", 3],
    [-31, -31, "weapon", 3],
    [33, 4, "item", 3],
    [-33, -4, "item", 3],
    [31, -31, "item", 3],
    [-31, 31, "weapon", 4],
  ],
  gates: [
    [0, 3.6, 6.5],
    [0, 2.6, 20],
    [0, 5.6, 35],
    [20, 5.8, 36],
    [27.5, 2, 26],
    [36, 5, 19],
    [37, 7.8, 0],
    [36, 5, -19],
    [27.5, 2, -26],
    [20, 5.8, -36],
    [0, 5.6, -35],
    [0, 2.6, -20],
    [-14.6, 2, -9],
    [-22.5, 2, 0],
    [-14.6, 2, 9],
  ],
  props: [],
};
