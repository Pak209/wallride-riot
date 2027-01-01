// Harborside, one of the new districts of Kagari: its layout. Its look is in
// src/effects/districts/harborside.js. What goes where is told in index.js beside
// this.
//
// The city's side has brick warehouses and a fish hall, the south a yard full of
// containers. The quay lies round the basin, 1.6 m over the water, with a bank all
// along it. The water is a hand deep: one can skate there, and slipways lead out.
const ends = [-1, 1];
export const QUAY = 1.6,
  BASIN = [264, 333, -336, -236],
  TALL = 3; // a container
// The yard from above, its north on top: how many containers stand on each other.
export const COLUMNS = [151, 165, 184, 198, 212],
  ROWS = [
    "12102",
    "32231",
    "10432",
    "43021",
    "21350",
    "34413",
    "02402",
    "53134",
    "21320",
    "34243",
  ];
// Brick warehouses: x0, x1, z0, z1, top.
export const STORES = [
  [150, 168, -206, -158, 10],
  [174, 192, -206, -158, 12],
  [200, 218, -206, -158, 9],
];
export const CRANES = [-316, -247];
export const SHIP = { x: 282, deck: 6, half: 10 };
export const LIGHT = [339, -340];
export default {
  id: "harborside",
  name: "Harborside",
  at: [146, 350, -350, -146],
  ground: "#3d5560",
  buildings: [
    [150, 166, -230, -213, 8, "rust", "n", "tools"],
    [150, 166, -254, -235, 6, "canal", "sw", "fish"],
    [171, 186, -254, -233, 9.5, "rust", "se", "wheels"],
    [191, 205, -254, -236, 7, "canal", "s", "ramen"],
    [191, 205, -231, -213, 10.5, "metal", "n", "laundry"],
    [210, 224, -231, -213, 6.4, "canal", "nw", "crepes"],
    [210, 224, -254, -236, 12, "rust", "w", "tools"],
    [298, 312, -212, -196, 7, "canal", "s", "fish"],
    [317, 329, -212, -196, 9.6, "plaster", "s", "izakaya"],
    [333, 345, -212, -196, 6, "canal", "s", "sweets"],
    [298, 312, -191, -181, 5.4, "rust", "e", "fish"],
    [317, 328, -191, -177, 11, "rust", "n", "tools"],
  ],
  towers: [
    [171, 186, -228, -213, 32, "brutal", "n", "records"],
    [298, 314, -176, -156, 46, "glass", "nw", "cafe"],
    [334, 345, -191, -177, 27, "metal", "n", "books"],
  ],
  places: [
    {
      id: "harborside-vend1",
      act: "vend",
      name: "Drinks machine",
      at: [151.9, -211.15],
      face: "n",
    },
    {
      id: "harborside-vend2",
      act: "vend",
      name: "Drinks machine",
      at: [219.85, -164],
      face: "w",
    },
    {
      id: "harborside-vend3",
      act: "vend",
      name: "Drinks machine",
      at: [251, -193.85],
      face: "s",
    },
  ],
  capsules: [
    [339, -334.4, 2], // the gallery of the lighthouse
    [303, -316, 2], // the end of the crane's boom
    [282, -290, 1], // in the hold of the ship
    [282, -258, 1], // over its bridge
    [200, -306, 1], // the highest stack
    [183, -170, 1], // a skylight of the market
    [310, -340.5, 0], // the far mole
    [154, -325, 0], // deep in the yard
    [331, -204, 0, 0], // between the houses on the fish quay
  ],
  walks: [
    [228, 236, -215, -160, 4],
    [198.1, 199.3, -205, -159, 3],
    [150.6, 224, -211, -207.6, 3],
    [250, 343, -216.6, -214, 4],
    [152, 224, -264, -257, 4],
    [298, 343, -193.9, -192.6, 2],
  ],
  build({ block, wedge, rail, pad }) {
    const k = (name) => "port " + name;
    // ---------------------------------------------------------------- the quay
    block(246, 264, -345, -224, QUAY, k("quay"));
    block(264, 333, -236, -224, QUAY, k("quay"));
    block(333, 345, -345, -224, QUAY, k("quay"));
    block(264, 333, -345, -336, QUAY, k("quay"));
    wedge("x", 240, 246, -345, -224, QUAY, 1, k("bank"));
    wedge("z", 246, 345, -224, -218, QUAY, -1, k("bank"));
    rail(263.8, QUAY + 0.12, -334, 263.8, QUAY + 0.12, -292, k("edge"));
    rail(290, QUAY + 0.12, -235.8, 316, QUAY + 0.12, -235.8, k("edge"));
    rail(333.2, QUAY + 0.12, -334, 333.2, QUAY + 0.12, -240, k("edge"));
    // Two slipways for boats, and the pontoons.
    wedge("z", 318, 326, -246, -236, QUAY, 1, k("slip"));
    wedge("z", 318, 326, -336, -326, QUAY, -1, k("slip"));
    block(308, 311, -322, -250, 0.4, k("pontoon"));
    for (const z of [-262, -282, -302]) {
      block(311, 318, z - 1, z + 1, 0.4, k("pontoon"));
      block(301, 308, z - 9, z - 7, 0.4, k("pontoon"));
    }
    for (const [x, z] of [
      [315, -268],
      [315, -288],
      [315, -308],
      [304, -276],
      [304, -296],
    ])
      block(x - 3.4, x + 3.4, z - 1.3, z + 1.3, 1.1, k("boat"));
    // ---------------------------------------------------------------- the ship
    // Its bow points south; the hold in its middle is open, a half pipe of steel.
    const D = SHIP.deck,
      X = SHIP.x;
    for (const s of ends)
      block(X + s * 8 - 2, X + s * 8 + 2, -322, -246, D, k("hull"));
    block(X - 6, X + 6, -322, -304, D, k("hull"));
    block(X - 6, X + 6, -276, -246, D, k("hull"));
    wedge("z", X - 6, X + 6, -304, -295, D, -1, k("hold"));
    wedge("z", X - 6, X + 6, -285, -276, D, 1, k("hold"));
    block(X - 8.5, X + 8.5, -326, -322, D + 1.8, k("bow"));
    block(X - 6, X + 6, -330, -326, D + 1.8, k("bow"));
    block(X - 3, X + 3, -333, -330, D + 1.8, k("bow"));
    wedge("z", X - 3, X + 3, -322, -310, D + 1.8, -1, k("foredeck"));
    // The house over the stern, its bridge wider than the rest.
    block(X - 7, X + 7, -264, -252, 13, k("house"), D);
    block(X - 7, X + 7, -268, -264, 12, k("house"), D);
    block(X - 10, X + 10, -264, -254, 18, k("wheelhouse"), 13);
    for (const s of ends)
      block(
        X + s * 8.5 - 1.2,
        X + s * 8.5 + 1.2,
        -262,
        -255,
        10.6,
        k("lifeboat"),
        8.8,
      );
    block(X - 2, X + 2, -251.5, -248, 21, k("funnel"), D);
    // Boxes on her deck.
    block(X - 9.6, X - 6.6, -302, -290, D + TALL, k("cargo"), D);
    block(X + 6.6, X + 9.6, -302, -290, D + TALL * 2, k("cargo"), D);
    block(X + 3.4, X + 9.4, -320, -308, D + TALL * 2, k("cargo"), D);
    block(X - 9.4, X - 3.4, -320, -308, D + TALL, k("cargo"), D);
    for (const s of ends)
      rail(X + s * 9.8, D + 0.15, -288, X + s * 9.8, D + 0.15, -266, k("edge"));
    for (const z of [-304, -276])
      rail(X - 5.6, D + 0.1, z, X + 5.6, D + 0.1, z, k("lip"));
    // The ways on board: along the quay, and over the stern.
    wedge("z", 258, 263.6, -286, -262, D, -1, k("gang"));
    block(258, 272, -290, -286, D, k("landing"), D - 0.5);
    wedge("z", X - 4, X + 4, -246, -232.4, D, -1, k("gang"));
    pad(257, -272 + 20, 250, -247 + 7.4, 2);
    // ------------------------------------------------------- the quay's cranes
    for (const z of CRANES) {
      for (const x of [248, 261.7])
        for (const s of ends)
          block(
            x - 0.8,
            x + 0.8,
            z + s * 8 - 0.8,
            z + s * 8 + 0.8,
            24,
            k("leg"),
          );
      block(246, 264, z + 5, z + 10, 12, k("gallery"), 11.2);
      block(244, 266, z - 4.5, z + 4.5, 26, k("gantry"), 24);
      block(266, 306, z - 1.6, z + 1.6, 26, k("boom"), 24.8);
      block(230, 244, z - 1.6, z + 1.6, 26, k("boom"), 24.8);
      block(244.6, 250, z - 3.6, z + 3.6, 29.4, k("cabin"), 26);
      for (const s of ends)
        block(
          259.4,
          260.4,
          z + s * 3.4 - 0.5,
          z + s * 3.4 + 0.5,
          40,
          k("mast"),
          26,
        );
      for (const s of ends)
        rail(267, 26.15, z + s * 1.45, 305, 26.15, z + s * 1.45, k("edge"));
      pad(252, z + 8, 255, z + 2, 12);
    }
    pad(255, -316 + 16.5, 255, -316 + 8.5, 2);
    rail(229.4, 26, -316, 224.4, 12.2, -327.6, "cable");
    // -------------------------------------------------------------- the light
    const round = (x, z, r, top, kind, base) => {
      block(x - r, x + r, z - r * 0.42, z + r * 0.42, top, kind, base);
      block(x - r * 0.42, x + r * 0.42, z - r, z + r, top, kind, base);
      block(
        x - r * 0.75,
        x + r * 0.75,
        z - r * 0.75,
        z + r * 0.75,
        top,
        kind,
        base,
      );
    };
    round(...LIGHT, 3.2, 25, k("light"));
    block(333.4, 344.6, LIGHT[1] - 5.4, LIGHT[1] + 6.6, 26, k("balcony"), 25);
    round(...LIGHT, 2.6, 30.5, k("lamp"), 26);
    pad(339, -321, 339, -334.2, 2);
    // What the southern crane has on its hook.
    block(X - 1.5, X + 1.5, -322, -310, 19, k("hung"), 16);
    // A long wire from the light down to the ship's bridge.
    rail(333.2, 26.2, -336, 292.6, 18.4, -262, "cable");
    // ----------------------------------------------------------- the container yard
    ROWS.forEach((row, r) =>
      [...row].forEach((n, c) => {
        const z = -277.5 - r * 7.5;
        if (+n)
          block(COLUMNS[c], COLUMNS[c] + 12, z, z + 3, n * TALL, k("cargo"));
      }),
    );
    // Two of them lie across the street between the blocks.
    block(174.5, 186.5, -285, -282, 9, k("cargo"), 6);
    block(174.5, 186.5, -315, -312, 15, k("cargo"), 12);
    // The yard's own crane, on wheels.
    for (const x of [181, 225.2])
      block(x - 0.7, x + 0.7, -303.4, -301.2, 18, k("wheels"));
    block(180, 226, -303.5, -301.1, 19.4, k("span"), 18);
    rail(181, 19.55, -302.3, 224, 19.55, -302.3, k("edge"));
    // ---------------------------------------------------------- the warehouses
    for (const [x0, x1, z0, z1, top] of STORES) {
      block(x0, x1, z0, z1, top, k("store"));
      for (let z = z0 + 5; z < z1 - 6; z += 14)
        block(x0 + 4, x1 - 4, z, z + 8, top + 2, k("skylight"), top);
      // Stepped gables at both ends.
      for (const z of [z0, z1 - 0.5]) {
        block(x0 + 3, x1 - 3, z, z + 0.5, top + 1.5, k("gable"), top);
        block(x0 + 6, x1 - 6, z, z + 0.5, top + 3, k("gable"), top + 1.5);
      }
    }
    block(168, 174, -196, -191, 8, k("walkway"), 7.2);
    block(192, 200, -176, -171, 7.4, k("walkway"), 6.6);
    for (const z of [-201, -187, -181, -166])
      block(194.7, 197.5, z - 2, z + 2, 3.3, k("stall"));
    // ------------------------------------------------------------ the fish hall
    block(248, 292, -192, -160, 7, k("hall"));
    block(252, 288, -186, -166, 9, k("nave"), 7);
    block(256, 284, -182, -170, 11, k("nave"), 9);
    block(263, 277, -170.6, -170, 15.4, k("fish"), 11);
    // A roof over the fish quay.
    block(290, 315, -235, -227, 5, k("canopy"), 4.6);
    rail(290.4, 5.12, -227.2, 314.6, 5.12, -227.2, k("edge"));
    // ------------------------------------------------------------- the silos
    for (const x of [323, 334]) round(x, -163, 5, 22, k("silo"));
    block(321, 336, -164.5, -161.5, 24, k("bridge"), 22.6);
    // ------------------------------------------------- what stands on the streets
    for (const x of [225.4, 240.6])
      block(x - 0.7, x + 0.7, -152.4, -151, 8, k("gate"));
    block(224, 242, -152.6, -150.8, 10, k("sign"), 8);
    const lorry = (x, z, s, along) =>
      along
        ? block(x - 1.4, x + 1.4, z - 6.4, z + 6.4, 3.9, k("lorry"))
        : block(x - 6.4, x + 6.4, z - 1.4, z + 1.4, 3.9, k("lorry"));
    lorry(228, -240, 1, true);
    lorry(228, -290, 1, true);
    lorry(238.5, -146 - 60, 1, true);
    lorry(270, -153, 1, false);
    lorry(162, -262.4 - 7.6, 1, false);
    for (const [x, z] of [
      [181, -290],
      [233, -268],
      [205, -262],
      [285, -206],
      [263, -203],
      [222.5, -184],
    ])
      block(x - 1, x + 1, z - 1.5, z + 1.5, 2.9, k("lift"));
    // Cable drums and boxes to hop on.
    wedge("z", 230, 236, -258, -254, 1.5, -1, k("kicker"));
    wedge("z", 230, 236, -262, -258, 1.5, 1, k("kicker"));
    for (const [x0, x1, z] of [
      [254, 272, -210],
      [276, 292, -210],
    ])
      rail(x0, 0.9, z, x1, 0.9, z, k("bar"));
    rail(234, 0.9, -236, 234, 0.9, -222, k("bar"));
    // ------------------------------------------------------- from roof to roof
    const cable = (...p) => rail(...p, "cable");
    cable(159, 10.1, -206.2, 159, 8.1, -212.8);
    cable(205.2, 10.6, -222, 209.8, 6.5, -222);
    cable(217, 6.5, -231.2, 217, 12.1, -235.8);
    cable(218.2, 9.1, -178, 247.8, 7.2, -178);
    cable(292.2, 7.1, -186, 297.8, 5.5, -186);
    cable(312.2, 7.1, -204, 316.8, 9.6, -204);
    cable(329.2, 9.7, -204, 332.8, 6.1, -204);
  },
};
