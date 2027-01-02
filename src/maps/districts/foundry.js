// The Foundry, one of the new districts of Kagari: its layout. Its look is in
// src/effects/districts/foundry.js. What goes where is told in index.js beside this.
//
//   -x: saw-tooth halls, studios,      +x: saw-tooth hall, ore bins and their
//       the power house, silos             conveyor, the blast furnace
//   -x: more studios, the scrap yard   +x: wagons, gas holders, the half pipe
//
// The long ways round: up the conveyor at [114, -154], along the gallery to the
// furnace, down its roof; and down the skip bridge from its top to the wagons.

// Halls with a roof like a saw. What one sees of a tooth is the end of a long
// slope that starts inside the hall: slopes stand on the ground. `to`: the way
// they rise.
const HALLS = [
  {
    at: [38, 60, -192, -152],
    axis: "z",
    to: -1,
    style: "metal",
    front: "w",
    shop: "wheels",
  },
  {
    at: [-58, -13, -176, -153],
    axis: "x",
    to: -1,
    style: "rust",
    front: "w",
    shop: "tools",
  },
  {
    at: [-126, -72, -178, -153],
    axis: "x",
    to: 1,
    style: "metal",
    front: "s",
    shop: "electric",
  },
];
export const SAW = { low: 7, high: 10, run: 5.5, lip: 0.4 };
export const teeth = ({ at: [x0, x1, z0, z1], axis, to }) => {
  const [a, b] = axis === "x" ? [x0, x1] : [z0, z1],
    long = ((SAW.run - 0.5) * SAW.high) / (SAW.high - SAW.low),
    n = Math.floor((b - a - SAW.lip - long) / SAW.run) + 1;
  // The crest of each, from the last one back, and where its slope starts.
  return Array.from({ length: n }, (_, k) => {
    const crest = (to > 0 ? b - SAW.lip : a + SAW.lip) - to * k * SAW.run;
    return [crest, crest - to * long];
  });
};
export { HALLS };
// The half pipe of scrap runs along x between two decks: how far its slopes
// reach from where it is flat, and how steep each is.
export const PIPE = {
  x: [16, 84],
  flat: [-331, -317],
  run: 12,
  top: 6.3,
  slopes: [
    [0, 0.3],
    [3, 0.6],
    [5, 0.9],
  ],
};
// The blast furnace: its middle, and half its width and its top, stage by stage.
export const FURNACE = {
  x: 66,
  z: -230,
  stages: [
    [6, 25],
    [4.2, 34],
    [2.4, 46],
  ],
};
export const STACKS = [-208, -218, -228].map((z) => [-106, z, 2.2, 48]);
const machine = (id, x, z, face) => ({
  id: "foundry-" + id,
  act: "vend",
  name: "Drinks machine",
  at: [x, z],
  face,
});
export default {
  id: "foundry",
  name: "the Foundry",
  at: [-130, 130, -350, -148],
  ground: "#57434a",
  buildings: [
    ...HALLS.map(({ at, style, front, shop }) => [
      ...at,
      SAW.low,
      style,
      front,
      shop,
    ]),
    // Along the avenue, on the side of the furnace.
    [13, 33, -168, -153, 8, "rust", "en", "tools"],
    [13, 29, -190, -173, 12.5, "brutal", "e", "cafe"],
    [13, 34, -222, -207, 10, "brutal", "en", "records"],
    [13, 30, -243, -227, 15, "rust", "e", "wheels"],
    [13, 34, -266, -248, 6.5, "metal", "en", "konbini"],
    [106, 126, -250, -236, 9, "rust", "e", "fish"],
    // The studios: halls and stores that painters and players moved into.
    [-30, -13, -212, -197, 11, "tile", "wn", "boutique"],
    [-51, -35, -210, -197, 7, "rust", "n", "cafe"],
    [-30, -13, -233, -217, 6.5, "metal", "w", "records"],
    [-51, -34, -232, -215, 14, "tile", "e", "electric"],
    [-30, -13, -255, -238, 9, "tile", "w", "izakaya"],
    [-51, -35, -254, -237, 5.5, "metal", "e", "flower"],
    [-126, -98, -236, -200, 16, "brutal", "w", "tools"],
    [-92, -76, -212, -198, 10, "metal", "nw", "laundry"],
    [-92, -78, -236, -217, 5.5, "tile", "w", "noodle"],
    // South of the tracks.
    [-30, -13, -318, -302, 9, "metal", "wn", "electric"],
    [-30, -13, -344, -323, 13, "brutal", "w", "records"],
    [-51, -35, -314, -302, 6, "tile", "n", "tea"],
    [-51, -35, -344, -319, 11, "rust", "e", "wheels"],
    [-80, -64, -320, -302, 16, "tile", "nw", "boutique"],
    [-80, -64, -344, -325, 8, "brutal", "e", "laundry"],
  ],
  towers: [],
  places: [
    machine("vend1", 11.15, -187.6, "e"),
    machine("vend2", -11.15, -231, "w"),
    machine("vend3", -78.2, -300.15, "n"),
    machine("vend4", 53, -212.15, "n"),
  ],
  capsules: [
    [61, -231, 2], // the ledge of the furnace, at the head of the skip bridge
    [-123, -233, 2], // the power house, behind its chimneys
    [-106, -322.5, 2], // on the crane
    [115, -200, 1], // where the conveyor ends
    [-99, -260, 1], // over the silos
    [104, -292, 1], // on the large gas holder
    [107, -327, 0],
    [-43, -223, 1],
    [49, -171.6, 0], // between two teeth of the hall
    [50, -344.3, 0], // the far deck of the half pipe
    [97, -178, 0], // a bin of ore
    [-32, -235.5, 0], // the crossing of the studio lanes
  ],
  walks: [
    [10.6, 35.5, -192, -151, 4],
    [10.8, 35.4, -267.6, -205.4, 4],
    [-60, -10.8, -177.6, -151.2, 3],
    [-52.8, -10.6, -256.6, -195.4, 5],
    [-52.8, -10.8, -345.2, -300.4, 4],
    [-81.6, -62.4, -345.2, -300.1, 3],
  ],
  build({ block, wedge, rail, pad }) {
    const pipe = (...p) => rail(...p, "pipe"),
      cable = (...p) => rail(...p, "cable");
    // ------------------------------------------------- roofs like a saw
    for (const h of HALLS) {
      const [x0, x1, z0, z1] = h.at,
        { low, high, lip } = SAW;
      for (const [crest, foot] of teeth(h)) {
        const [a, b] = [Math.min(crest, foot), Math.max(crest, foot)],
          [c, d] = [
            Math.min(crest, crest + h.to * lip),
            Math.max(crest, crest + h.to * lip),
          ];
        if (h.axis === "x") {
          wedge("x", a, b, z0, z1, high, h.to, "saw");
          block(c, d, z0, z1, high, "crest", low - 0.5);
        } else {
          wedge("z", x0, x1, a, b, high, h.to, "saw");
          block(x0, x1, c, d, high, "crest", low - 0.5);
        }
      }
    }
    pipe(-58.3, 10.15, -165, -71.7, 10.15, -165);
    pipe(49, 10.15, -192.4, 52, 6.15, -213.7);

    // -------------------------------------------------- ore and conveyor
    for (const [x, z] of [
      [78, -166],
      [78, -184],
      [94, -166],
      [94, -184],
    ])
      block(x, x + 10, z, z + 12, 3.6, "bin");
    wedge("x", 72.4, 78, -163, -157, 3.6, 1, "plate");
    wedge("z", 112, 117, -194, -154, 14, -1, "conveyor");
    block(108, 121, -206, -194, 14, "gallery", 12.8);
    for (const x of [108.6, 120.4])
      for (const z of [-205.4, -194.6])
        block(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 12.8, "leg");
    block(112, 117, -227, -206, 14, "gallery", 12.8);
    block(76, 117, -232, -227, 14, "gallery", 12.8);
    block(114, 115, -230, -229, 12.8, "leg");
    block(99.5, 100.5, -230, -229, 12.8, "leg");

    // ------------------------------------------------------- the furnace
    const { x: X, z: Z, stages } = FURNACE;
    block(48, 84, -248, -214, 6, "cast");
    wedge("z", 60, 72, -214, -200, 6, -1, "plate");
    block(X - 10, X + 10, Z - 10, Z + 10, 14, "collar", 13.1);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        block(
          X + sx * 9 - 0.5,
          X + sx * 9 + 0.5,
          Z + sz * 9 - 0.5,
          Z + sz * 9 + 0.5,
          13.1,
          "leg",
          6,
        );
    for (const [r, top] of stages)
      block(X - r, X + r, Z - r, Z + r, top, "furnace");
    wedge("z", X - 2, X + 2, -272, Z - 6, 25, 1, "skip");
    for (const z of [-217, -241, -251.5])
      block(90.2, 97.8, z - 3.8, z + 3.8, 28, "stove");
    pad(50.4, -226, 59, -226, 6);
    pipe(55.8, 14.15, -222, 34.3, 10.15, -214);

    // ------------------------------------------- pipes over the streets
    pipe(21, 12.65, -190.4, 21, 10.15, -206.6);
    pipe(12.7, 15.15, -235, -12.7, 6.65, -225);
    cable(21, 10.1, -222.3, 21, 15.1, -226.7);
    cable(22, 15.1, -243.3, 22, 6.6, -247.7);
    for (const s of [-1, 1]) {
      pipe(s * 9.9, 0.95, -193, s * 9.9, 0.95, -205);
      pipe(s * 9.9, 0.95, -270, s * 9.9, 0.95, -281);
      pipe(s * 9.9, 0.95, -288, s * 9.9, 0.95, -300);
    }

    // ------------------------------------------- the studios and the yard
    cable(-21, 11.1, -212.3, -21, 6.6, -216.7);
    cable(-30.3, 6.6, -224, -33.7, 14.1, -224);
    cable(-43, 7.1, -210.3, -43, 14.1, -214.7);
    cable(-21, 6.6, -233.3, -21, 9.1, -237.7);
    cable(-75.7, 10.15, -205, -51.3, 7.15, -204);
    cable(-85, 10.1, -212.3, -85, 5.6, -216.7);
    for (const [x, z, r, h] of STACKS)
      block(x - r, x + r, z - r, z + r, h, "stack");
    // Billets in the yard, low enough to hop onto.
    for (const [x, z] of [
      [-67, -211],
      [-60, -224],
      [-67, -237],
    ]) {
      block(x - 1.4, x + 1.4, z - 5, z + 5, 1, "billet");
      for (const s of [-1, 1])
        rail(x + s * 1.3, 1.1, z - 4.9, x + s * 1.3, 1.1, z + 4.9, "street2");
    }
    wedge("z", -62.5, -57.5, -240, -236, 1.7, 1, "plate");
    wedge("z", -62.5, -57.5, -236, -232, 1.7, -1, "plate");
    // Silos, with a conveyor up to the house along their heads.
    wedge("x", -60, -17, -262.5, -257.5, 17, -1, "conveyor");
    for (const x of [-65.5, -76, -86.5, -97])
      block(x - 5, x + 5, -266, -254, 16, "silo");
    block(-102, -60, -262.5, -257.5, 17, "gallery", 16);
    pipe(-98, 17.15, -257.3, -106, 16.15, -236.4);
    pipe(-62, 17.15, -262.7, -45, 6.15, -301.6);

    // ------------------------------------------------------- the wagons
    const wagon = (x, z) => {
      block(x - 4.5, x + 4.5, z - 1.6, z + 1.6, 3.2, "wagon");
      for (const s of [-1, 1])
        rail(x - 4.3, 3.3, z + s * 1.5, x + 4.3, 3.3, z + s * 1.5, "street2");
    };
    for (const x of [-28, -39, -82, -93, -104]) wagon(x, -186);
    for (const x of [19, 30, 44, 55, 79, -20, -31, -58, -69]) wagon(x, -284);

    // ------------------------------------------------------ gas holders
    for (const [x, z, r, top] of [
      [104, -292, 12, 13],
      [107, -327, 9, 7],
    ]) {
      block(x - r, x + r, z - r, z + r, top, "holder");
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          block(
            x + sx * (r + 1.6) - 0.5,
            x + sx * (r + 1.6) + 0.5,
            z + sz * (r + 1.6) - 0.5,
            z + sz * (r + 1.6) + 0.5,
            top + 8,
            "mast",
          );
    }
    pad(85, -290, 94.5, -290);
    pipe(91.8, 13.15, -294, 83.8, 6.5, -303.6);

    // ----------------------------------------------- the pipe of scrap
    const [px0, px1] = PIPE.x,
      [f0, f1] = PIPE.flat;
    for (const [from, rise] of PIPE.slopes) {
      const h = (PIPE.run - from) * rise;
      wedge("z", px0, px1, f1 + from, f1 + PIPE.run, h, 1, "scrap");
      wedge("z", px0, px1, f0 - PIPE.run, f0 - from, h, -1, "scrap");
    }
    block(px0, px1, f1 + 12, f1 + 14.5, PIPE.top, "brink");
    block(px0, px1, f0 - 14.5, f0 - 12, PIPE.top, "brink");
    rail(px0 + 0.3, 6.4, f1 + 12.1, px1 - 0.3, 6.4, f1 + 12.1, "coping");
    rail(px0 + 0.3, 6.4, f0 - 12.1, px1 - 0.3, 6.4, f0 - 12.1, "coping");

    // --------------------------------------------------- the scrap yard
    for (const [x, z, n] of [
      [-122, -341, 3],
      [-115, -341, 2],
      [-108, -341, 1],
      [-122, -333, 2],
      [-97, -341, 1],
      [-91, -339, 2],
      [-121, -308, 1],
      [-92, -309, 2],
      [-99, -309, 1],
    ])
      block(x - 3, x + 3, z - 2.6, z + 2.6, n * 2.4, "cubes");
    block(-125, -87, -324, -321, 13.2, "crane", 12);
    for (const x of [-124, -88])
      for (const z of [-327, -318])
        block(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 12, "leg");
    for (const x of [-124, -88])
      block(x - 0.8, x + 0.8, -328, -317, 12.9, "crane", 12);
    cable(-80.3, 16.1, -312, -87.4, 13.3, -321.5);
    pad(-106, -331, -106, -322.5);
    // Frames over the avenue: the sign of the works, and a rack of pipes.
    for (const z of [-151, -210]) {
      for (const s of [-1, 1])
        block(s * 9.6 - 0.4, s * 9.6 + 0.4, z - 0.5, z + 0.5, 11.4, "portal");
      block(-10, 10, z - 0.5, z + 0.5, 11.4, "portal", 9.4);
    }
    // Walls that were put up to be painted.
    block(-35, -34.2, -209.5, -197.5, 7, "mural");
    block(-98, -97.2, -235.5, -223.5, 12, "mural");
    block(-64, -63.2, -343.5, -325.5, 8, "mural");
    block(30, 30.8, -242.5, -227.5, 12, "mural");
  },
};
