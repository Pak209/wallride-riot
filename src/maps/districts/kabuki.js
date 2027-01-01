// Lantern Row, one of the new districts of Kagari: its layout. Its look is in
// src/effects/districts/kabuki.js. What goes where is told in index.js beside this.
//
// An arch of lights opens on a street of bars that ends at the theatre, whose great
// curved roof can be skated. North and south of it lie lanes five metres wide, with
// planks and cables over them. Behind the theatre runs a canal, and behind that,
// through a tunnel of red gates, there is a garden with a shrine that few know of.
const { abs } = Math;
// Roofs that curve up to a ridge along x. Half their depth is `hz`, `bend` is how
// hollow they are: 1 is straight.
export const ROOFS = [
  { x0: -296, x1: -254, z: 236, hz: 24, low: 9, high: 21, bend: 1.5, base: 0 },
  {
    x0: -341,
    x1: -327,
    z: 333,
    hz: 6.5,
    low: 5.4,
    high: 9,
    bend: 1.45,
    base: 1.2,
  },
];
export const roofAt = (r, z) =>
  r.low + (r.high - r.low) * Math.max(0, 1 - abs(z - r.z) / r.hz) ** r.bend;
// The porch of the theatre: a wave along z over its doors.
export const PORCH = { x0: -254, x1: -247, z: 236, hz: 11, low: 5, high: 8.4 };
export const porchAt = (z) => {
  const t = Math.min(1, abs(z - PORCH.z) / PORCH.hz);
  return (
    PORCH.low +
    (PORCH.high - PORCH.low) * (0.5 + 0.5 * Math.cos(Math.PI * t ** 0.8))
  );
};
export const ARCHES = [
  [-149.4, 236, 7.4, "z"],
  [-187.5, 150.6, 0, "x"],
];
// Red gates in a row: the middle of each.
export const GATES = [265.5, 269.5, 273.5, 277.5, 281.5, 285.5, 289.5, 293.5];
export const CANAL = [-312, -306];
export default {
  id: "kabuki",
  name: "Lantern Row",
  at: [-350, -146, 146, 350],
  ground: "#5a3a56",
  buildings: [
    // South of the street, lane by lane from the east.
    [-165, -150, 152, 165, 7, "wood", "ws", "izakaya"],
    [-165, -150, 170, 186, 11, "tile", "we", "books"],
    [-165, -150, 191, 203, 6.4, "plaster", "we", "ramen"],
    [-165, -150, 208, 227, 9, "cyber", "wn", "holo"],
    [-185, -170, 153, 160, 5.4, "wood", "wn", "sake"],
    [-185, -170, 165, 178, 8.4, "plaster", "we", "izakaya"],
    [-185, -170, 183, 196, 6.4, "wood", "we", "ramen"],
    [-185, -170, 201, 228, 13, "tile", "ne", "electric"],
    [-206, -190, 153, 170, 9.6, "metal", "se", "records"],
    [-206, -190, 175, 187, 5.6, "wood", "we", "fish"],
    [-206, -190, 209, 228, 7.4, "plaster", "ne", "sweets"],
    [-227, -211, 150, 163, 6.6, "tile", "sn", "cafe"],
    [-227, -211, 168, 182, 12, "plaster", "we", "izakaya"],
    [-227, -211, 187, 200, 7, "wood", "we", "sake"],
    [-227, -211, 205, 217, 10, "cyber", "nw", "ramen"],
    [-248, -232, 152, 172, 8, "edo", "sw", "tea"],
    [-248, -232, 177, 190, 14, "tile", "we", "records"],
    [-248, -232, 195, 209, 6, "wood", "nw", "izakaya"],
    // North of it.
    [-165, -150, 244, 262, 12, "cyber", "ws", "electric"],
    [-165, -150, 267, 280, 9, "tile", "we", "crepes"],
    [-165, -150, 302, 318, 10, "metal", "we", "boutique"],
    [-165, -150, 323, 344, 6.6, "wood", "we", "fish"],
    [-185, -170, 244, 256, 15, "plaster", "se", "boutique"],
    [-185, -170, 261, 275, 9, "cyber", "we", "holo"],
    [-185, -170, 280, 296, 13, "tile", "we", "books"],
    [-185, -170, 301, 312, 7, "wood", "we", "sake"],
    [-185, -170, 317, 344, 8, "plaster", "we", "records"],
    [-206, -190, 261, 276, 7.6, "wood", "we", "ramen"],
    [-206, -190, 281, 293, 10, "tile", "we", "records"],
    [-206, -190, 298, 316, 16, "metal", "we", "laundry"],
    [-206, -190, 321, 344, 8, "plaster", "we", "tea"],
    [-227, -211, 247, 264, 8.6, "plaster", "sw", "sweets"],
    [-227, -211, 269, 281, 12, "cyber", "we", "electric"],
    [-227, -211, 286, 302, 6, "wood", "we", "izakaya"],
    [-227, -211, 324, 344, 9, "tile", "we", "cafe"],
    [-248, -232, 262, 278, 10, "tile", "sw", "izakaya"],
    [-248, -232, 283, 297, 7, "edo", "we", "fans"],
    [-248, -232, 302, 320, 14, "metal", "we", "books"],
    [-248, -232, 325, 344, 9, "wood", "we", "sake"],
    // Round the theatre, down to the canal.
    [-272, -254, 152, 170, 9, "plaster", "we", "izakaya"],
    [-272, -254, 175, 190, 6.4, "edo", "wn", "pottery"],
    [-296, -277, 152, 166, 12, "tile", "es", "cafe"],
    [-296, -277, 171, 190, 7.6, "edo", "en", "sweets"],
    [-280, -254, 195, 206, 6, "wood", "sn", "sake"],
    [-274, -254, 266, 282, 11, "cyber", "ws", "holo"],
    [-296, -279, 266, 284, 6.4, "edo", "es", "tea"],
    [-274, -254, 287, 304, 7, "wood", "we", "izakaya"],
    [-296, -279, 289, 306, 9.6, "tile", "ew", "books"],
    [-296, -268, 311, 326, 13, "plaster", "es", "boutique"],
    [-263, -254, 311, 344, 8, "metal", "we", "tools"],
    [-296, -268, 331, 344, 5.6, "edo", "es", "tea"],
    // Over the water.
    [-344, -322, 152, 168, 7, "edo", "ws", "silk"],
    [-344, -322, 173, 190, 10, "tile", "wn", "izakaya"],
    [-344, -322, 195, 212, 5.6, "edo", "ws", "pottery"],
    [-344, -322, 218, 244, 8, "wood", "w", "sake"],
    [-345, -329, 262, 292, 6.4, "edo", "s", "fans"],
  ],
  // Houses of bars, one to a floor, with a sign for each.
  towers: [
    [-203, -190, 192, 204, 27, "cyber", "we", "holo"],
    [-163, -150, 285, 297, 32, "tile", "we", "cafe"],
    [-205, -192, 244, 256, 36, "cyber", "swe", "holo"],
    [-224, -211, 307, 319, 24, "plaster", "we", "records"],
  ],
  places: [
    ["kabuki-vend1", -163.3, 228.85, "n"],
    ["kabuki-vend2", -246.2, 260.15, "s"],
    ["kabuki-vend3", -280.4, 191.85, "n"],
  ].map(([id, x, z, face]) => ({
    id,
    act: "vend",
    name: "Drinks machine",
    at: [x, z],
    face,
  })),
  capsules: [
    [-262, 236, 2], // the ridge of the theatre
    [-204, 314.4, 2],
    [-334, 341.4, 1], // behind the shrine
    [-187.5, 198.5, 0], // where two lanes meet
    [-246.4, 188.4, 1],
    [-171.6, 254.4, 2],
    [-309, 180, 0], // the crest of a bridge
    [-294.4, 342.4, 1],
    [-342.4, 219.6, 0],
  ],
  walks: [
    [-187.5, -167.5, 162.5, 180.5, 3],
    [-229.5, -208.5, 165.5, 184.5, 3],
    [-244.5, -152, 231, 241.4, 5],
    [-208.5, -187.5, 278.5, 295.5, 3],
    [-304, -298, 214, 258, 2],
    [-187.5, -167.5, 258.5, 277.5, 3],
    [-250.8, -229.5, 192.5, 211.5, 2],
  ],
  build({ block, wedge, rail, pad }) {
    const cable = (...p) => rail(...p, "cable");
    // ------------------------------------------------------------ the theatre
    // Roofs in steps of less than one notices under the skates.
    for (const r of ROOFS) {
      // The ridge itself is flat, and wide enough to stand on.
      const n = Math.ceil((r.high - r.low) / 0.36),
        flat = r.hz > 10 ? 1.1 : 0.5;
      let last = r.hz;
      for (let i = 0; last > flat; i++) {
        const to = Math.max(flat, (1 - ((i + 1) / n) ** (1 / r.bend)) * r.hz);
        // None lies over another.
        for (const s of [-1, 1])
          block(
            r.x0,
            r.x1,
            r.z + (s > 0 ? to : -last),
            r.z + (s > 0 ? last : -to),
            roofAt(r, r.z + (to + last) / 2),
            "kb-roof",
            r.base,
          );
        last = to;
      }
      block(
        r.x0,
        r.x1,
        r.z - flat,
        r.z + flat,
        roofAt(r, r.z + flat) + 0.3,
        "kb-roof",
        r.base,
      );
    }
    {
      const { x0, x1, z, hz } = PORCH,
        n = 22;
      for (let i = 0; i < n; i++) {
        const a = z - hz + (i * 2 * hz) / n;
        block(
          x0,
          x1,
          a,
          a + (2 * hz) / n,
          porchAt(a + hz / n),
          "kb-porch",
          4.3,
        );
      }
      for (const o of [-10, -4.4, 4.4, 10])
        block(x1 - 1.1, x1 - 0.3, z + o - 0.4, z + o + 0.4, 4.3, "kb-pillar");
    }
    // ------------------------------------------------------------- the arches
    for (const [x, z, hz, along] of ARCHES)
      if (along === "z") {
        for (const s of [-1, 1])
          block(
            x - 0.7,
            x + 0.7,
            z + s * hz - 0.7,
            z + s * hz + 0.7,
            8,
            "kb-arch",
          );
        block(x - 0.7, x + 0.7, z - hz - 0.7, z + hz + 0.7, 10.6, "kb-arch", 8);
        for (const [h, y] of [
          [5.6, 12.2],
          [4.2, 13.6],
          [2.4, 14.6],
        ])
          block(x - 0.5, x + 0.5, z - h, z + h, y, "kb-crest", 10.6);
      } else {
        for (const s of [-1, 1])
          block(
            x + s * 3.2 - 0.35,
            x + s * 3.2 + 0.35,
            z - 0.35,
            z + 0.35,
            6,
            "kb-arch",
          );
        block(x - 4.4, x + 4.4, z - 0.4, z + 0.4, 7.6, "kb-arch", 6);
      }
    // ------------------------------------------- over the canal, to the shrine
    for (const z of [180, 265]) {
      wedge("x", -317, -312, z - 2.2, z + 2.2, 1.3, 1, "kb-bridge");
      block(-312, -306, z - 2.2, z + 2.2, 1.3, "kb-bridge", 0.8);
      wedge("x", -306, -301, z - 2.2, z + 2.2, 1.3, -1, "kb-bridge");
      for (const s of [-2.1, 2.1])
        rail(-311.8, 1.4, z + s, -306.2, 1.4, z + s, "kb-hand");
    }
    block(-318, -317, 268.5, 345, 2.8, "kb-wall");
    block(-345, -344.2, 293, 345, 2.8, "kb-wall");
    for (const z of GATES) {
      for (const x of [-326.6, -320.4])
        block(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 4.6, "kb-post");
      block(-327.4, -319.6, z - 0.3, z + 0.3, 5.1, "kb-torii", 4.6);
    }
    block(-343, -325, 324, 343.4, 1.2, "kb-terrace");
    wedge("z", -337, -331, 317.5, 324, 1.2, 1, "kb-steps");
    // ------------------------------------------------- planks from roof to roof
    for (const p of [
      [-170, -165, 191.6, 193.2, 6.4],
      [-170, -165, 268.2, 269.8, 9],
      [-190, -185, 338, 339.6, 8],
      [-254, -248, 290, 291.6, 7],
      [-254, -248, 200, 201.6, 6],
      [-232, -227, 337, 338.6, 9],
    ])
      block(...p, "kb-plank", p[4] - 0.22);
    // ---------------------------------------------------------- street things
    // The stage before the theatre: two low banks that face each other.
    wedge("z", -226, -212, 218.6, 222.2, 1.5, -1, "kb-bank");
    block(-226, -212, 217, 218.6, 1.5, "kb-ledge");
    rail(-225.6, 1.6, 218.5, -212.4, 1.6, 218.5, "coping");
    for (const z of [226, 246]) {
      block(-243, -234, z - 0.6, z + 0.6, 0.8, "kb-ledge");
      rail(-242.6, 0.9, z, -234.4, 0.9, z, "coping");
    }
    for (const x of [-297.6]) {
      rail(x, 0.85, 212, x, 0.85, 232, "street");
      rail(x, 0.85, 240, x, 0.85, 258, "street");
    }
    for (const s of [-1, 1])
      rail(-305.2, 0.85, 236 + s * 22, -305.2, 0.85, 236 + s * 6, "street");
    wedge("z", -302, -298.6, 326, 330, 1.6, 1, "kb-bank");
    wedge("z", -302, -298.6, 330, 334, 1.6, -1, "kb-bank");
    // From a roof in the next lane one can be thrown up to the ridge.
    pad(-258, 272, -258, 236, 11);
    // ------------------------------------------------------------- cables
    cable(-165.2, 7.1, 157, -169.8, 5.5, 157);
    cable(-165.2, 11.1, 174, -169.8, 8.5, 174);
    cable(-185.2, 6.5, 185, -189.8, 5.7, 185);
    cable(-185.2, 13.1, 214, -189.8, 7.5, 214);
    cable(-206.2, 9.7, 157, -210.8, 6.7, 157);
    cable(-227.2, 12.1, 179.6, -231.8, 14.1, 179.6);
    cable(-206.2, 7.5, 212, -210.8, 10.1, 212);
    cable(-177, 13.1, 228.2, -177, 15.1, 243.8);
    cable(-157, 9.1, 227.2, -157, 12.1, 243.8);
    cable(-219, 10.1, 217.2, -219, 8.7, 246.8);
    cable(-240, 14.1, 176.8, -240, 8.1, 172.2);
    cable(-219, 7.1, 200.2, -219, 10.1, 204.8);
    cable(-219, 6.7, 163.2, -219, 12.1, 167.8);
    cable(-178, 8.5, 178.2, -178, 6.5, 182.8);
    cable(-178, 6.5, 196.2, -178, 13.1, 200.8);
    cable(-253.8, 11.1, 274, -248.2, 10.1, 274);
    cable(-264, 11.1, 265.8, -264, 9.4, 260.2);
    cable(-264, 9.4, 211.8, -264, 6.1, 206.2);
    cable(-227.2, 8.7, 263, -231.8, 10.1, 263);
    cable(-165.2, 12.1, 250, -169.8, 15.1, 250);
    cable(-178, 15.1, 256.2, -178, 9.1, 260.8);
    cable(-178, 9.1, 275.2, -178, 13.1, 279.8);
    cable(-185.2, 13.1, 288, -189.8, 10.1, 288);
    cable(-178, 13.1, 296.2, -178, 7.1, 300.8);
    cable(-198, 10.1, 293.2, -198, 16.1, 297.8);
    cable(-189.8, 16.1, 306, -185.2, 7.1, 306);
    cable(-198, 16.1, 316.2, -198, 8.1, 320.8);
    cable(-206.2, 7.7, 272, -210.8, 12.1, 272);
    cable(-219, 12.1, 281.2, -219, 6.1, 285.8);
    cable(-227.2, 6.1, 292, -231.8, 7.1, 292);
    cable(-240, 7.1, 297.2, -240, 14.1, 301.8);
    cable(-248.2, 14.1, 314, -253.8, 8.1, 314);
    cable(-263.2, 8.1, 322, -267.8, 13.1, 322);
    cable(-274.2, 7.1, 296, -278.8, 9.7, 296);
    cable(-284, 9.7, 306.2, -284, 13.1, 310.8);
    cable(-272.2, 9.1, 160, -276.8, 12.1, 160);
    cable(-264, 9.1, 170.2, -264, 6.5, 174.8);
    cable(-321.8, 10.1, 184, -296.2, 7.7, 184);
    cable(-321.8, 8.1, 240, -296.2, 9.3, 240);
    cable(-333, 10.1, 190.2, -333, 5.7, 194.8);
    cable(-333, 8.1, 244.2, -333, 6.5, 261.8);
  },
};
