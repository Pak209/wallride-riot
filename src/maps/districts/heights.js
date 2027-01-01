// Cedar Heights, one of the new districts of Kagari: its layout. Its look is in
// src/effects/districts/heights.js. What goes where is told in index.js beside this.
//
// A hill in four terraces of 4 m, its lips at z 186, 224, 262 and 300 and the
// temple on top. Two slopes run straight down it, flush with every lip: the
// hundred steps (x 250 to 260) and the chute (x 332 to 342). Between them the
// Cedar Run winds down in four legs, and the back way climbs the west side.
// A wedge always begins at the street, so that the lower part of a leg is buried
// in the terrace it leads to.
export const RISE = 4;
// [x0, x1, z0, z1, top]
export const TIERS = [
  [184, 346, 186, 346, 4],
  [196, 346, 224, 346, 8],
  [206, 346, 262, 346, 12],
  [212, 300, 300, 346, 16],
];
// Where a leg starts: flat pieces at the height of the terrace above.
export const LANDINGS = [
  [260, 268, 291, 300, 16],
  [312, 324, 252, 262, 12],
  [262, 272, 214, 224, 8],
  [316, 328, 176, 186, 4],
  [176, 184, 240, 250, 4],
  [188, 196, 296, 306, 8],
];
// Family houses up on the terraces: [x0, x1, z0, z1, floor, height over it].
export const HOMES = [
  [190, 200, 196, 206, 4, 6],
  [205, 216, 196, 206, 4, 6.6],
  [221, 231, 196, 206, 4, 3.6],
  [236, 246, 196, 206, 4, 6.2],
  [200, 211, 212, 222, 4, 6.6],
  [216, 227, 212, 222, 4, 6],
  [232, 243, 212, 222, 4, 6.4],
  [264, 275, 196, 206, 4, 6.2],
  [280, 291, 196, 206, 4, 6.8],
  [296, 307, 196, 206, 4, 3.8],
  [200, 210, 232, 243, 8, 6.2],
  [215, 226, 232, 243, 8, 3.7],
  [231, 242, 232, 243, 8, 6.6],
  [206, 217, 248, 258, 8, 6.4],
  [222, 233, 248, 258, 8, 6],
  [282, 293, 232, 243, 8, 6.4],
  [211, 221, 270, 281, 12, 6],
  [226, 236, 270, 281, 12, 6.6],
  [216, 227, 286, 296, 12, 3.7],
  [232, 243, 286, 296, 12, 6.2],
  [280, 291, 270, 281, 12, 6.4],
  [316, 327, 270, 281, 12, 3.8],
];
export const CEDAR = [324, 322, 12]; // the oldest tree: its middle and its foot
export const HALL = { x: 255, z: 332.5, floor: 17.2, eaves: 22.8 };
// The roof of the hall in steps of a knee's height: half sizes and top.
export const ROOF = [
  [13.5, 11, 22.8],
  [11.4, 9.2, 23.6],
  [8.8, 7.2, 24.4],
  [6.4, 5, 25.3],
  [4.2, 2.4, 26.2],
];
export const GATES = [
  [255, 156.8, 0, 7.2, 9], // x, z, foot, half the way between its posts, height
  [255, 303.4, 16, 6, 6.6],
];
export const BELL = [288, 310, 16];
export default {
  id: "heights",
  name: "Cedar Heights",
  at: [146, 350, 146, 350],
  ground: "#4a5a4e",
  buildings: [
    // Along the boulevard
    [150, 163, 150, 162, 7.2, "edo", "es", "tea"],
    [150, 163, 166, 177, 5.6, "wood", "ew", "sweets"],
    [150, 163, 181, 193, 8.2, "plaster", "w", "laundry"],
    [150, 163, 197, 208, 6.4, "edo", "e", "pottery"],
    [150, 163, 212, 224, 5, "wood", "ew", "izakaya"],
    [150, 163, 228, 239, 7.6, "edo", "e", "flower"],
    [150, 163, 243, 255, 9, "tile", "ew", "books"],
    [150, 163, 259, 270, 6, "wood", "e", "sake"],
    [150, 163, 274, 286, 7.4, "edo", "w", "fans"],
    [150, 163, 290, 301, 5.2, "plaster", "e", "bath"],
    [150, 163, 305, 317, 8, "wood", "ew", "tea"],
    [150, 163, 321, 333, 6.6, "edo", "e", "records"],
    // At the foot of the hill, its west side
    [171, 181, 150, 161, 6.4, "wood", "s", "crepes"],
    [171, 181, 165, 176, 8.4, "tile", "", "tea"],
    [171, 181, 180, 191, 7, "edo", "e", "silk"],
    [171, 181, 256, 267, 7.4, "plaster", "e", "flower"],
    [171, 181, 271, 282, 9, "wood", "", "tea"],
    [171, 181, 286, 297, 6.6, "edo", "e", "sake"],
    [171, 181, 301, 312, 8.2, "tile", "", "tea"],
    [171, 181, 316, 327, 5.8, "wood", "e", "pottery"],
    // and its south side
    [187, 199, 150, 162, 6.8, "edo", "s", "izakaya"],
    [203, 215, 150, 162, 8.4, "plaster", "s", "konbini"],
    [219, 231, 150, 162, 5.4, "wood", "s", "noodle"],
    [235, 247, 150, 162, 7.6, "edo", "s", "sweets"],
    [187, 199, 166, 179, 7.6, "wood", "", "tea"],
    [203, 215, 166, 179, 5.2, "edo", "", "tea"],
    [219, 231, 166, 179, 8.6, "tile", "", "tea"],
    [235, 247, 166, 179, 6.2, "plaster", "", "tea"],
    [280, 292, 150, 162, 6.4, "wood", "s", "flower"],
    [296, 308, 150, 162, 8, "tile", "s", "toys"],
    [312, 326, 150, 162, 5.6, "edo", "s", "tea"],
  ],
  towers: [],
  places: [
    {
      id: "heights-vend1",
      act: "vend",
      name: "Drinks machine",
      at: [148.15, 187],
      face: "e",
    },
    {
      id: "heights-vend2",
      act: "vend",
      name: "Drinks machine",
      at: [169.15, 170.5],
      face: "e",
    },
    {
      id: "heights-vend3",
      act: "vend",
      name: "Drinks machine",
      at: [302, 163.85],
      face: "n",
    },
  ],
  capsules: [
    [255, 332.5, 2], // the ridge of the temple
    [255, 156.8, 2], // on the stone gate
    [288, 310, 1, 16], // under the bell
    [324, 328.6, 0], // behind the old cedar
    [305, 238, 1], // the top of the slide
    [220.5, 237.5, 1],
    [182.5, 289, 0], // between a house and the wall
    [161, 247, 1],
  ],
  walks: [
    [148.6, 164.4, 195, 335, 5],
    [169.6, 182.5, 254.6, 329, 4],
    [185.4, 233, 148.5, 164, 4],
    [278.5, 327.8, 148.5, 167, 4],
    [201, 233, 164, 181.5, 2],
  ],
  build({ block, wedge, rail, pad }) {
    for (const t of TIERS) block(...t, "hTier");
    for (const t of LANDINGS) block(...t, "hLanding");
    for (const [x0, x1, z0, z1, y, h] of HOMES) {
      block(x0, x1, z0, z1, y + h, "hHome");
      // The upper half of its roof.
      if (h > 5) block(x0 + 2, x1 - 2, z0 + 2, z1 - 2, y + h + 1.5, "hAttic");
      // A garden wall towards the street, with a gate in it.
      const m = (x0 + x1) / 2;
      if ((z0 - 186) % 38 > 10) continue;
      block(x0 - 1, m - 1.2, z0 - 2, z0 - 1.6, y + 1.3, "hWall");
      block(m + 1.2, x1 + 1, z0 - 2, z0 - 1.6, y + 1.3, "hWall");
    }
    // ------------------------------------------------------------ the slopes
    wedge("z", 250, 260, 148, 300, 16, 1, "hSteps");
    wedge("z", 332, 342, 148, 262, 12, 1, "hChute");
    wedge("x", 268, 346, 291, 300, 16, -1, "hRoad");
    wedge("x", 210, 312, 253, 262, 12, 1, "hRoad");
    wedge("x", 272, 344, 215, 224, 8, -1, "hRoad");
    wedge("x", 276, 316, 177, 186, 4, 1, "hRoad");
    // The back way.
    wedge("z", 176, 184, 204, 240, 4, 1, "hRoad");
    wedge("z", 188, 196, 228, 296, 8, 1, "hRoad");
    wedge("z", 198, 206, 246, 336, 12, 1, "hRoad");
    // ------------------------------------------------------------ the temple
    block(240, 270, 318, 346, HALL.floor, "hBase");
    wedge("z", 250.5, 259.5, 263, 318, HALL.floor, 1, "hSteps");
    block(244, 266, 324, 341, 22, "hHall");
    block(232, 240, 328, 340, 20.8, "hAnnex");
    ROOF.forEach(([hx, hz, top], i) =>
      block(
        HALL.x - hx,
        HALL.x + hx,
        HALL.z - hz,
        HALL.z + hz,
        top,
        "hRoof",
        i ? top - 1 : 22,
      ),
    );
    for (const [x, z, y, half, h] of GATES) {
      const t = h > 8 ? 0.8 : 0.5;
      for (const s of [-1, 1])
        block(x + s * half - t, x + s * half + t, z - t, z + t, y + h, "hGate");
      block(
        x - half - 2,
        x + half + 2,
        z - t,
        z + t,
        y + h + t * 2,
        "hLintel",
        y + h,
      );
    }
    const [bx, bz, by] = BELL;
    for (const s of [-1, 1])
      for (const e of [-1, 1])
        block(
          bx + s * 3.2 - 0.3,
          bx + s * 3.2 + 0.3,
          bz + e * 3.2 - 0.3,
          bz + e * 3.2 + 0.3,
          by + 4.8,
          "hPost",
        );
    block(bx - 4.4, bx + 4.4, bz - 4.4, bz + 4.4, by + 5.6, "hBell", by + 4.8);
    const [cx, cz, cy] = CEDAR;
    block(cx - 2, cx + 2, cz - 2, cz + 2, cy + 16, "hTrunk");
    // ---------------------------------------------------------- the playground
    block(303, 307, 236, 240, 10.8, "hPlay");
    block(311, 315, 232, 236, 11.2, "hGym");
    block(320, 326, 240, 246, 8.4, "hSand");
    // ------------------------------------------------------------ to grind on
    // Down the steps in one go: the gaps are short enough to link.
    const down = (x, from, to, foot, kind) => {
      for (let z = from; z < to; z += 38) {
        const a = z + 1.5,
          b = Math.min(z + 36.5, to);
        rail(
          x,
          ((a - foot) * RISE) / 38 + 0.85,
          a,
          x,
          ((b - foot) * RISE) / 38 + 0.85,
          b,
          kind,
        );
      }
    };
    down(255, 148, 299, 148, "street");
    down(332.4, 148, 260, 148, "street");
    // Along the lips of the terraces, and the outer side of every leg.
    const lip = (x0, x1, z, y) =>
      rail(x0, y + 0.85, z, x1, y + 0.85, z, "street");
    lip(186, 216, 186.5, 4);
    lip(219, 248, 186.5, 4);
    lip(264, 288, 186.5, 4);
    lip(291, 314, 186.5, 4);
    lip(199, 222, 224.5, 8);
    lip(225, 248, 224.5, 8);
    lip(274, 300, 224.5, 8);
    lip(303, 330, 224.5, 8);
    lip(209, 248, 262.5, 12);
    lip(264, 309, 262.5, 12);
    lip(214, 247, 300.5, 16);
    lip(270, 298, 300.5, 16);
    const leg = (x0, y0, x1, y1, z) =>
      rail(x0, y0 + 0.85, z, x1, y1 + 0.85, z, "street");
    leg(268.5, 15.9, 286.5, 12.2, 291.4);
    leg(311, 11.88, 280, 8.24, 253.4);
    leg(273, 7.89, 306, 4.22, 215.4);
    leg(315, 3.9, 280, 0.4, 177.4);
    // Cables from roof to roof and up to the terraces.
    const cable = (...p) => rail(...p, "cable");
    cable(163.2, 7.3, 156, 170.8, 6.5, 156);
    cable(163.2, 8.3, 187, 170.8, 7.1, 187);
    cable(163.2, 9.1, 249, 170.8, 7.5, 260);
    cable(163.2, 7.5, 280, 170.8, 9.1, 277);
    cable(163.2, 8.1, 311, 170.8, 8.3, 307);
    cable(181.2, 9.1, 276, 195.6, 8.3, 276);
    cable(199.2, 6.9, 156, 202.8, 8.5, 156);
    cable(231.2, 5.5, 156, 234.8, 7.7, 156);
    cable(225, 8.7, 179.2, 225, 7.7, 195.8);
    cable(292.2, 6.5, 156, 295.8, 8.1, 156);
    cable(286, 10.9, 206.2, 288, 11.8, 222);
    pad(167, 222, 190, 238);
  },
};
