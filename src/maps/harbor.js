// Iron harbor: a container port at night. Tight alleys between stacks at
// street level, and two cranes with long cables high above them.
export default {
  id: "harbor",
  name: "Iron harbor",
  text: "Container alleys under two cranes",
  wallTop: 11,
  spawns: [
    [0, -14],
    [-7, 3],
    [7, 4],
    [0, 13],
  ],
  stage: [-22, 35, 2.75],
  build({ block, wedge, rail, pad }) {
    const stack = (x0, x1, z0, z1, top) => {
      block(x0, x1, z0, z1, top, "container");
      if (top < 5) return;
      // Long edges are for grinding.
      if (x1 - x0 > z1 - z0)
        for (const z of [z0 + 0.15, z1 - 0.15])
          rail(x0 + 1, top + 0.1, z, x1 - 1, top + 0.1, z, "coping");
      else
        for (const x of [x0 + 0.15, x1 - 0.15])
          rail(x, top + 0.1, z0 + 1, x, top + 0.1, z1 - 1, "coping");
    };
    // Barrier walls edge the loading square.
    for (const s of [-1, 1]) {
      block(s * 12 - 0.5, s * 12 + 0.5, -8, 8, 5, "slab");
      rail(s * 12, 5.1, -8, s * 12, 5.1, 8, "coping");
      rail(-7, 0.85, s * 7.5, 7, 0.85, s * 7.5, "street");
      wedge("z", s * 17 - 2, s * 17 + 2, -5, 0, 2, 1, "kicker");
      wedge("z", s * 17 - 2, s * 17 + 2, 0, 5, 2, -1, "kicker");
      // Crane: a long beam on two legs.
      block(s * 22 - 1.1, s * 22 + 1.1, -14, 14, 13.4, "gantry", 12.4);
      for (const z of [-13, 13])
        block(s * 22 - 0.6, s * 22 + 0.6, z - 0.6, z + 0.6, 12.4, "pillar");
      for (const e of [-0.95, 0.95])
        rail(s * 22 + e, 13.5, -13, s * 22 + e, 13.5, 13, "coping");
      rail(s * 20.7, 13.4, 9, s * 12.1, 5.4, -8.4, "cable");
      pad(s * 17, 14, s * 22, 6);
    }
    // The ship: a deck, a bridge tower and cargo.
    block(-32, 32, 30, 41, 6, "hull");
    block(20, 31, 32, 41, 12, "tower");
    stack(-12, 0, 33, 38, 8.8);
    stack(-28, -16, 32.5, 39, 11.6);
    wedge("z", 6, 12, 20, 30, 6, 1, "ramp");
    // Stacks along both sides.
    stack(-41, -29, -8, -2, 5.6);
    stack(-41, -29, 3, 9, 8.4);
    stack(-41, -29, 14, 20, 2.8);
    stack(29, 41, -11, -5, 8.4);
    stack(29, 41, 0, 6, 5.6);
    stack(29, 41, 11, 17, 11.2);
    // The yard to the south.
    stack(-38, -26, -24, -19, 2.8);
    stack(-38, -26, -38, -30, 8.4);
    stack(-20, -8, -27, -22, 5.6);
    stack(-20, -8, -38, -32, 11.2);
    stack(-3, 9, -37, -30, 5.6);
    stack(14, 19, -38, -26, 8.4);
    stack(24, 38, -25, -19, 5.6);
    stack(25, 37, -38, -31, 8.4);
    stack(-26, -14, 20, 25, 5.6);
    stack(18, 28, 20, 25, 2.8);
    wedge("z", -36, -28, -19, -11, 2.8, -1, "ramp");

    rail(22, 13.5, 14, 22, 12.2, 32, "line");
    rail(-22, 13.5, 14, -22, 11.8, 32.5, "line");
    rail(22, 13.5, -14, 18.7, 8.6, -26.2, "cable");
    rail(-22, 13.5, -14, -14, 11.4, -32, "cable");
    rail(-31.8, 6.1, 30.15, 5, 6.1, 30.15, "coping");
    rail(13, 6.1, 30.15, 31.8, 6.1, 30.15, "coping");

    pad(-8, 25, -6, 35.5);
    pad(-9, 31.4, -20, 35.5, 6);
    pad(14.5, 36, 24, 36.5, 6);
    pad(3, -23.5, 3, -33.5);
    pad(-14, -16, -14, -24.5);
    pad(-11, -24.5, -13, -35, 5.6);
    pad(31, -14.6, 31, -22);
    pad(33.5, -22, 33, -34.5, 5.6);
    pad(16.5, -19.5, 16.5, -31);
    pad(-25.5, 0.5, -34, 5.5);
    pad(24.6, 8.5, 31.5, 13.5);
    pad(24.6, -4, 32, -8);
  },
  tags: [
    [-12, 3.1, 0, "wall"],
    [12, 3.1, 0, "wall"],
    [-22, 13.4, 0, "roof"],
    [22, 13.4, 0, "roof"],
    [25.5, 12, 36.5, "roof"],
    [-14, 11.2, -35, "roof"],
    [31, 8.4, -34.5, "roof"],
  ],
  loot: [
    [0, -10, "BAT", 0],
    [0, 4, "BOOMERANG", 0],
    [-9, 0, "item", 0],
    [9, 0, "item", 0],
    [0, -19, "weapon", 0],
    [0, 22, "weapon", 0],
    [-26, -5, "item", 0],
    [26, -8, "weapon", 0],
    [-35, 0.5, "weapon", 1],
    [35, -2.5, "weapon", 1],
    [-35, 11.5, "item", 1],
    [35, 8.5, "item", 1],
    [-23, -34, "item", 1],
    [21.5, -34, "weapon", 1],
    [-5.5, -34, "item", 1],
    [11.5, -33, "weapon", 1],
    [-35, 17, "weapon", 1],
    [23, 22.5, "item", 1],
    [-32, -21.5, "item", 1],
    [-35, -5, "item", 2],
    [35, 3, "weapon", 2],
    [6, -34, "item", 2],
    [28, -22, "item", 2],
    [-17, -24.5, "weapon", 2],
    [-20, 22.5, "weapon", 2],
    [3, 36, "weapon", 2],
    [16, 39, "item", 2],
    [-30, 36, "item", 2],
    [-32, -34, "weapon", 3],
    [35, -8, "item", 3],
    [-38, 6, "weapon", 3],
    [16.5, -35, "item", 3],
    [38, 14, "weapon", 3],
    [-26, 36, "item", 3],
    [22, 7, "item", 3],
    [-22, -7, "weapon", 4],
    [29, 39, "weapon", 4],
  ],
  gates: [
    [0, 1.4, 0],
    [14.6, 2.6, 0],
    [22, 14.4, 6],
    [24, 13, 36.5],
    [3, 7, 36],
    [-20, 12.6, 35.5],
    [-22, 14.4, 0],
    [-34, 9.4, 5.5],
    [-32, 3.4, -20],
    [-14, 6.6, -24.5],
    [-13, 12.2, -35],
    [3, 6.6, -33.5],
    [16.5, 9.4, -31],
    [31, 6.6, -22],
  ],
};
