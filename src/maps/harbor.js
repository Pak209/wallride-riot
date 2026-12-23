// Iron harbor: a container port at night. Tight alleys between stacks at
// street level, and two cranes with long cables high above them. Around it
// runs a ring road with a place on every side: a freighter at the second quay
// (z+), a rail yard (x-), warehouses (z-) and the tall stacks (x+).
export default {
  id: "harbor",
  name: "Iron harbor",
  text: "Container alleys, rail yard and quays under the cranes",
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
      // Each throws you the way the crane's long lines run.
      pad(s * 17, s * -14, s * 22, s * -6);
    }
    // The ship: a deck, a bridge tower and cargo.
    block(-32, 32, 30, 41, 6, "hull");
    block(20, 31, 32, 41, 12, "tower");
    stack(-12, 0, 33, 38, 8.8);
    stack(-28, -16, 32.5, 39, 11.6);
    // Steep enough that push speed alone carries over the ship to the second
    // freighter, every time, and boost to its wheelhouse.
    wedge("z", 6, 12, 20.5, 30, 6, 1, "ramp");
    // Stacks along both sides.
    stack(-41, -29, -8, -2, 5.6);
    stack(-41, -29, 3, 9, 8.4);
    stack(-41, -29, 14, 20, 2.8);
    stack(29, 41, -11, -5, 8.4);
    stack(29, 41, 0, 6, 5.6);
    stack(29, 41, 11, 17.4, 11.2);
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
    // Back from the ship's bridge to the crane.
    pad(29.6, 35.2, 22, 9, 12);

    // The rim. Pads stand at the edges of the ring road and throw you along
    // the roof beside it, so the middle of the road is free for a full loop.
    // City.js gives every fourth solid the same facade. The buildings below
    // are placed in that rhythm, so they share the ship's and cost no draws.
    // ---------------------------------------------- the second quay, z+
    // A freighter you can skate from ramp to ramp, with cargo and a bridge.
    block(-27, 21, 51.5, 60.5, 4.4, "hull");
    block(8, 17, 54.5, 60, 10.4, "tower");
    wedge("x", -36, -27, 51.5, 60.5, 4.4, 1, "ramp");
    wedge("x", 21, 30, 51.5, 60.5, 4.4, -1, "ramp");
    rail(-26, 4.5, 51.65, 20, 4.5, 51.65, "coping");
    stack(-24, -12, 55, 60, 7.2);
    stack(-7, 3, 55, 60, 10);
    // High lines from the old ship: its cargo and its bridge both lead to the
    // edge of the wheelhouse, where the tag is.
    rail(16, 10.5, 54.65, 9, 10.5, 54.65, "coping");
    rail(-16.6, 12.1, 39.4, -7.2, 10.4, 54.2, "cable");
    rail(22.6, 12.5, 41.4, 17.2, 10.8, 53.7, "cable");
    pad(-10, 48.9, -0.5, 52.8);
    pad(4.4, 58.4, 11.6, 57.3, 4.4);

    // Corner: the quay crane, its beam on a machine house and one leg.
    block(35, 61, 57.9, 60.1, 13.4, "gantry", 12.4);
    block(51, 61, 51, 61, 8.4, "tower");
    for (const x of [36, 59.8])
      block(x - 0.6, x + 0.6, 58.4, 59.6, 12.4, "pillar");
    for (const e of [-0.95, 0.95])
      rail(36, 13.5, 59 + e, 60, 13.5, 59 + e, "coping");
    rail(34.6, 13.4, 59, 20.5, 10.9, 57.5, "cable");
    pad(43.5, 50.4, 53, 54.2);
    pad(59.4, 55.5, 50, 59, 8.4);

    // Corner: the harbour light, on a terrace as high as the flatcars. A
    // slipway from the rail yard and a ramp from the freighter lead over it.
    // Both end short of the road's middle, so you can also go straight on.
    block(-60.5, -55.5, 55.5, 60.5, 15, "pier");
    block(-61, -50.6, 50.6, 61, 2.8, "building");
    wedge("z", -61, -50.6, 45.4, 50.6, 2.8, 1, "ramp");
    wedge("x", -50.6, -45.9, 51.5, 60.5, 2.8, -1, "ramp");
    rail(-55.2, 15.4, 57.5, -24.4, 7.7, 55.9, "cable");
    rail(-58.5, 15.4, 55.2, -60.85, 6.1, 42, "cable");
    pad(-58.6, 52, -58, 57.4, 2.8);

    // -------------------------------------------------- the rail yard, x-
    // Two long flatcars by the road and double stacks behind. A gap between
    // the cars lets you into the yard, and the rails run on across it.
    block(-54, -50.4, -41, -8, 2.8, "container");
    block(-54, -50.4, -3, 37, 2.8, "container");
    for (const x of [-50.55, -53.85]) rail(x, 2.9, -40, x, 2.9, 36, "coping");
    wedge("z", -54, -50.4, -47, -41, 2.8, 1, "ramp");
    wedge("z", -54, -50.4, 37, 43, 2.8, -1, "ramp");
    stack(-61, -57.4, -42, -14, 5.6);
    // The signal box, with a footbridge to it from the old stacks.
    block(-61, -56, 1, 11, 8.4, "building");
    stack(-61, -57.4, 18, 42, 5.6);
    block(-56, -41, 4, 8, 8.4, "overpass", 7.6);
    for (const z of [4.15, 7.85]) rail(-55.5, 8.5, z, -41.5, 8.5, z, "line");
    pad(-48.3, 20, -57, 7.4);
    pad(-59.5, -9.5, -59.4, -20);
    // A jump off this goes under the footbridge, a boosted jump over it.
    wedge("z", -47.6, -44.4, 24, 29, 1.5, 1, "kicker");
    wedge("z", -47.6, -44.4, 29, 34, 1.5, -1, "kicker");

    // -------------------------------------------------- warehouses, z-
    // Corner: a mountain of containers.
    block(50, 55.5, -61, -50, 2.8, "container");
    // Two ridges on the long roof throw you towards the cold store. The roof is
    // long enough that push speed off the first always comes down on it.
    block(-26, 12.5, -61, -51, 5.6, "building");
    wedge("x", -38, -26, -61, -51, 5.6, 1, "ramp");
    for (const x of [-14, -2]) {
      wedge("x", x - 12, x, -60.9, -54.4, 7.6, 1, "ramp");
      wedge("x", x, x + 12, -60.9, -54.4, 7.6, -1, "ramp");
    }
    rail(-25, 5.7, -51.15, -9, 5.7, -51.15, "coping");
    rail(-1, 5.7, -51.15, 9.5, 5.7, -51.15, "coping");
    rail(10.3, 5.8, -51.3, 14.7, 7.1, -52, "line");
    rail(-14, 11.7, -38.4, -14, 6.2, -50.7, "cable");
    pad(-24.5, -48.4, -14.5, -52.3);
    pad(-23, -42.7, -13.5, -35);
    wedge("x", -3, 2, -47.6, -44.4, 1.5, 1, "kicker");
    wedge("x", 2, 7, -47.6, -44.4, 1.5, -1, "kicker");

    // The top of the mountain.
    block(55.5, 61, -55.5, -50, 8.4, "container");
    block(55.5, 61, -61, -55.5, 14, "container");
    rail(50.15, 2.9, -60, 50.15, 2.9, -51, "coping");
    rail(55.2, 14.5, -57, 35.4, 7.5, -56.5, "cable");
    pad(58, -43.5, 57.2, -52.8);
    pad(59.7, -51.4, 57.8, -58.3, 8.4);

    // Corner: the scrapyard, a spine under a wall to ride.
    block(-61, -60, -61, -50, 12, "billboard");
    rail(-60.5, 12.1, -60, -60.5, 12.1, -51, "coping");
    // It leaves the lane from the flatcars free, for the turn to the ramp.
    wedge("x", -60, -56.5, -60, -53, 2, 1, "kicker");
    wedge("x", -56.5, -53, -60, -53, 2, -1, "kicker");
    rail(-60.4, 12.3, -49.6, -60.85, 6.1, -42, "cable");
    rail(-56.8, 6.1, -42.6, -26.2, 6, -51.6, "cable");

    // The cold store.
    block(15, 35, -61, -52, 7, "tower");
    rail(15.5, 7.1, -52.15, 34, 7.1, -52.15, "coping");
    rail(31, 8.9, -38.4, 28, 7.5, -51.7, "cable");
    pad(33, -48.5, 23, -54);
    pad(16.5, -36, 24, -56, 8.4);

    // -------------------------------------------------- tall stacks, x+
    stack(50.5, 61, -38, -32, 11.2);
    block(52, 61, -24, -18, 14, "container");
    stack(50.5, 61, -8, 6, 5.6);
    stack(50.5, 61, 10, 16, 8.4);
    block(50.5, 61, 22, 28, 14, "container");
    stack(50.5, 61, 36, 42, 8.4);
    // The gantry between the two tallest, 46 m of beam over the bays.
    block(55.9, 58.1, -21, 25, 15.4, "gantry", 14);
    for (const e of [-0.95, 0.95])
      rail(57 + e, 15.5, -20, 57 + e, 15.5, 24, "coping");
    rail(53, 14.1, -23.85, 60, 14.1, -23.85, "coping");
    rail(51.5, 14.1, 27.85, 60, 14.1, 27.85, "coping");
    // Lines run on from it: down to the crane's machine house one way, over
    // the next stack to the mountain the other way.
    rail(57, 15.7, 25.5, 57.5, 8.9, 35.6, "cable");
    rail(57.5, 8.8, 42.4, 57.5, 8.8, 48.8, "line");
    rail(57.5, 11.6, -38.4, 57.5, 8.9, -49.6, "cable");
    // Or over the corner of the road, to the edges of cold store, warehouse
    // and yard stacks: one grind along the whole south side.
    rail(50.2, 11.6, -38.3, 34.6, 7.5, -51.9, "cable");
    // A road bridge and a cable from the old stacks.
    block(41, 50.5, 0.5, 5.5, 5.6, "overpass", 4.8);
    for (const z of [0.65, 5.35]) rail(41.5, 5.7, z, 50, 5.7, z, "line");
    rail(41.4, 11.7, 11.7, 50.2, 8.8, 11, "cable");
    pad(52.5, -44, 53, -35);
    pad(57.5, -33.4, 56.1, -17.5, 11.2);
    pad(54, -12, 54, -21);
    pad(48.9, 29.5, 55.5, 38.7);
  },
  tags: [
    [-12, 3.1, 0, "wall"],
    [12, 3.1, 0, "wall"],
    [-22, 13.4, 0, "roof"],
    [22, 13.4, 0, "roof"],
    [12.6, 10.4, 57.3, "roof"],
    [-14, 11.2, -35, "roof"],
    [27, 7, -57, "roof"],
  ],
  loot: [
    [3.2, -6, "BAT", 0],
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
    // The rim: streets, then decks and flatcars, then the tops.
    [-46, -20, "weapon", 0],
    [46, -14, "item", 0],
    [40, 46, "weapon", 0],
    [-55.7, -28, "item", 1],
    [-30, -46, "item", 1],
    [60, -13, "weapon", 1],
    [-48.5, 6, "weapon", 2],
    [-9.5, 57.5, "item", 1],
    [-52.2, -36, "item", 2],
    [-18, 57.5, "weapon", 2],
    [5, -52.3, "weapon", 2],
    [-59.2, 32, "item", 2],
    [54, 2, "item", 2],
    [-2, 57.5, "item", 3],
    [57, 2, "weapon", 3],
    [58.5, 39, "item", 3],
    [40, 59, "weapon", 4],
    [-59, 59, "item", 4],
  ],
  // A grand tour, out over the freighter, round the rim and back.
  gates: [
    [0, 1.4, 0],
    [22, 14.4, 2],
    [25, 13, 36.5],
    [15.4, 11.8, 57],
    [-2, 5.8, 53],
    [-22, 5.8, 53],
    [-53, 4.4, 54],
    [-52.2, 4.2, 30],
    [-52.2, 4.2, 5],
    [-52.2, 4.2, -20],
    [-50, 2.2, -54.5],
    [-23, 7, -53.5],
    [-1, 7.6, -54],
    [-13, 12.2, -35],
    [3, 6.6, -33.5],
    [16.5, 9.4, -31],
    [22, 8.4, -56],
    [53, 4.2, -53],
    [55.4, 12.6, -35],
    [57, 7, -2],
    [44, 7, 3],
    [17, 3.4, 0],
  ],
  props: [
    // By the freighter.
    ["lamp", -34.5, 50.6],
    ["lamp", 28.5, 50.6],
    ["vent", -25, 59.9],
    ["mast", 8.8, 59.4],
    ["vent", 18.2, 59.9],
    ["vent", 60.2, 51.8],
    // The rail yard.
    ["lamp", -61.5, -45.5],
    ["lamp", -49.6, -1],
    ["lamp", -57, 11.8],
    ["lamp", -61.6, 43.4],
    ["vent", -57, 1.8],
    ["mast", -60, 10],
    ["mast", -54.6, 60.4],
    // The warehouses.
    ["lamp", -37, -50.3],
    ["lamp", 16.5, -51.3],
    ["lamp", 35.7, -51.4],
    ["vent", -8, -60.3],
    ["tank", 33, -59],
    ["vent", 16.5, -59.5],
    ["lamp", 45, -60],
    // The tall stacks.
    ["lamp", 51.3, -31.2],
    ["lamp", 51.3, -17.2],
    ["lamp", 51.3, 21.2],
    ["lamp", 51.3, 35.2],
    ["lamp", 51.3, 42.8],
    ["mast", 60, -19],
    ["mast", 60.2, 22.8],
    ["mast", 60, -60],
    ["vent", 60, 15],
  ],
};
