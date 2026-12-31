// Kagari Parking: a car park of three floors round an open court. Short ramps
// lead from the court to the first floor, long ones on to the second, and a
// bridge crosses the court at the top.
const ends = [-1, 1];
export default {
  id: "parking",
  name: "Kagari Parking",
  text: "Three floors of ramps, pillars and parked cars",
  limit: 38,
  bank: 0,
  ceiling: 14.5,
  wallTop: 14.5,
  spawns: [
    [0, -9],
    [0, 9],
    [-22, 9],
    [22, -9],
  ],
  stage: [-17, 10, 2.4],
  build({ block, wedge, rail, pad }) {
    // Floor 1 goes all round the court, floor 2 only along its two ends.
    for (const s of ends) {
      block(
        -38.5,
        38.5,
        s * 26.25 - 12.25,
        s * 26.25 + 12.25,
        4.6,
        "floor",
        4.1,
      );
      block(s * 32.25 - 6.25, s * 32.25 + 6.25, -14, 14, 4.6, "floor", 4.1);
      block(-38.5, 38.5, s * 31.25 - 7.25, s * 31.25 + 7.25, 9.2, "floor", 8.7);
      // From the court up to floor 1.
      wedge(
        "z",
        s * 18.5 - 4,
        s * 18.5 + 4,
        s * 8 - 6,
        s * 8 + 6,
        4.6,
        s,
        "ramp",
      );
      // From floor 1 up to floor 2. Its lower half lies below floor 1.
      wedge("x", -20, 20, s * 22 - 2, s * 22 + 2, 9.2, s, "ramp");
      // Solid cores: behind the top of each ramp, and where the long one runs
      // too low under floor 1 to stand in.
      block(s * 23 - 3, s * 23 + 3, s * 22 - 2, s * 22 + 2, 9.2, "core");
      block(s * -6 - 6, s * -6 + 6, s * 22 - 2, s * 22 + 2, 4.1, "core");
      block(
        s * 18.5 - 4,
        s * 18.5 + 4,
        s * 14.5 - 0.5,
        s * 14.5 + 0.5,
        4.1,
        "core",
      );
      block(s * 12.2 - 0.4, s * 12.2 + 0.4, -7, 7, 6.6, "slab");
      pad(s * 9.4, 0, s * 0.6, 0);
    }
    block(-4, 4, -24, 24, 9.2, "floor", 8.7);
    // Pillars carry each floor.
    for (const s of ends)
      for (const x of [-30, -15, 0, 15, 30])
        for (const [base, top] of [
          [0, 4.1],
          [4.6, 8.7],
          [9.2, 14.5],
        ])
          block(
            x - 0.45,
            x + 0.45,
            s * 29 - 0.45,
            s * 29 + 0.45,
            top,
            "column",
            base,
          );
    // Parked cars, nose to the wall.
    const car = (x, z, base) =>
      block(x - 1, x + 1, z - 2.2, z + 2.2, base + 1.45, "car", base);
    for (const [x, s, floor] of [
      [-26, 1, 0],
      [-11, 1, 0],
      [5, 1, 0],
      [22, 1, 0],
      [-22, -1, 0],
      [-5, -1, 0],
      [8, -1, 0],
      [26, -1, 0],
      [-20, 1, 1],
      [-5, 1, 1],
      [11, 1, 1],
      [26, 1, 1],
      [-26, -1, 1],
      [-11, -1, 1],
      [5, -1, 1],
      [21, -1, 1],
      [-26, 1, 2],
      [10, 1, 2],
      [-10, -1, 2],
      [26, -1, 2],
    ])
      car(x, s * 35, [0, 4.6, 9.2][floor]);
    // Rails along every open edge.
    for (const s of ends) {
      rail(-25, 4.7, s * 14.15, 25, 4.7, s * 14.15, "coping");
      rail(s * 26.15, 4.7, -13, s * 26.15, 4.7, 13, "coping");
      rail(-37, 9.3, s * 24.15, 37, 9.3, s * 24.15, "coping");
      rail(s * 3.85, 9.3, -23, s * 3.85, 9.3, 23, "coping");
      rail(s * 12.2, 6.7, -7, s * 12.2, 6.7, 7, "coping");
      rail(-8, 0.85, s * 11.4, 8, 0.85, s * 11.4, "street");
    }
  },
  tags: [
    [-12.2, 3.1, 0.5, "wall"],
    [12.2, 3.1, 0.5, "wall"],
    [0, 9.2, 0, "roof"],
    [18, 9.2, 31, "roof"],
    [-18, 9.2, -31, "roof"],
    [-32, 4.6, 0, "roof"],
    [32, 4.6, 0, "roof"],
  ],
  loot: [
    [7, -4, "BAT", 0],
    [-7, 4, "BOOMERANG", 0],
    [-8, -9.5, "item", 0],
    [8, 9.5, "item", 0],
    [23, -3, "weapon", 0],
    [-23, 3, "weapon", 0],
    [24.5, -10, "item", 1],
    [-24.5, 10, "item", 1],
    [32, 10, "weapon", 1],
    [-32, -10, "weapon", 1],
    [32, -10, "item", 1],
    [-32, 10, "item", 1],
    [-12, 17, "weapon", 2],
    [12, -17, "weapon", 2],
    [28, 18, "item", 2],
    [-28, -18, "item", 2],
    [-20, 18, "item", 2],
    [20, -18, "item", 2],
    [0, 18, "weapon", 3],
    [0, -18, "item", 3],
    [-34, 32, "item", 3],
    [34, -32, "weapon", 3],
    [34, 27, "weapon", 4],
    [-34, -27, "item", 4],
  ],
  gates: [
    [0, 2, 0],
    [18.5, 4, 8],
    [18, 6.4, 17],
    [32, 6.4, 10],
    [32, 6.4, -10],
    [18, 6.4, -17],
    [-10, 8.4, -22],
    [-23, 11, -25],
    [0, 11, -28],
    [0, 11, 0],
    [0, 11, 28],
    [23, 11, 25],
    [10, 8.4, 22],
    [-18, 6.4, 17],
    [-32, 6.4, 0],
    [-18, 6.4, -17],
    [-18.5, 4, -8],
  ],
  props: [],
};
