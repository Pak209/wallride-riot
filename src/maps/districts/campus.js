// The Campus, one of the new districts of Kagari: its layout. Its look is in
// src/effects/districts/campus.js. What goes where is told in index.js beside this.
//
// North of the avenue the school: two wings round a forecourt and a clock tower
// one can skate through, the library east of it, and behind them the lanes of the
// students' town. South of it the sports ground and the skate park.
const ends = [-1, 1];
export const TRACK = {
  x: -295,
  z: -93.5,
  half: 14,
  r: 32,
  lanes: 6,
  lane: 1.4,
};
// Racks for bicycles under a roof: middle, half sizes.
export const SHEDS = [
  [-190, 47, 1.5, 7],
  [-196, 92.5, 1.5, 5],
  [-283, -49.4, 0, 0], // against the stand, without a roof
].filter((s) => s[2]);
export default {
  id: "campus",
  name: "the Campus",
  at: [-350, -148, -130, 130],
  ground: "#7c5a50",
  buildings: [
    // The school and its library
    [-292, -276, 36, 66, 10.5, "white", "", "books"],
    [-292, -250, 66, 82, 14, "white", "", "books"],
    [-238, -196, 66, 82, 14, "white", "", "books"],
    [-212, -196, 36, 66, 10.5, "white", "", "books"],
    [-184, -154, 32, 58, 13, "brutal", "", "books"],
    // Houses beside the library
    [-186, -172, 63, 78, 8, "tile", "sw", "cafe"],
    [-167, -153, 63, 78, 6.2, "plaster", "sw", "crepes"],
    [-186, -172, 83, 98, 10, "tile", "ne", "records"],
    [-167, -153, 83, 98, 7.4, "wood", "nw", "noodle"],
    // Clubs beside the courts
    [-342, -326, 67, 81, 6, "plaster", "s", "sports"],
    [-321, -299, 67, 81, 9.6, "metal", "s", "pool"],
    // The lane behind the school
    [-342, -328, 87, 98, 7.4, "tile", "n", "laundry"],
    [-323, -309, 87, 98, 5.2, "wood", "n", "noodle"],
    [-304, -290, 87, 98, 8.6, "plaster", "n", "books"],
    [-285, -271, 87, 98, 6, "tile", "n", "crepes"],
    [-266, -253, 87, 98, 7.6, "plaster", "nw", "cafe"],
    [-235, -222, 87, 98, 6.6, "tile", "ne", "tea"],
    [-217, -201, 87, 98, 9, "plaster", "n", "toys"],
    // The dormitories
    [-319, -301, 103, 126, 15.5, "tile", "s", "laundry"],
    [-296, -278, 103, 126, 11, "plaster", "s", "konbini"],
    [-273, -255, 103, 126, 17, "tile", "s", "records"],
    [-233, -215, 103, 126, 12.4, "plaster", "s", "izakaya"],
    [-210, -192, 103, 126, 16, "tile", "s", "flower"],
    [-165, -152, 103, 126, 9.4, "plaster", "s", "boutique"],
    // South of the avenue
    [-342, -314, -44, -16, 11, "metal", "n", "sports"],
    [-308, -286, -30, -14, 6, "canal", "n", "crepes"],
    [-308, -286, -46, -35, 8.4, "tile", "n", "noodle"],
    [-280, -262, -46, -37, 7, "plaster", "n", "tools"],
    [-257, -246, -46, -14, 10, "brutal", "w", "pottery"],
    // Round the skate park
    [-176, -156, -76, -62, 7, "cyber", "n", "wheels"],
    [-240, -224, -127, -111, 8, "rust", "n", "tools"],
    [-219, -202, -127, -111, 11.6, "tile", "n", "records"],
    [-197, -180, -127, -111, 6.4, "plaster", "n", "cafe"],
  ],
  towers: [
    [-342, -324, 103, 126, 30, "plaster", "s", "laundry"],
    [-187, -170, 103, 126, 38, "tile", "s", "konbini"],
    [-280, -262, -32, -14, 27, "glass", "n", "electric"],
    [-175, -154, -127, -111, 42, "tile", "n", "konbini"],
  ],
  places: [
    {
      id: "campus-vend1",
      act: "vend",
      name: "Drinks machine",
      at: [-251.5, -12.15],
      face: "n",
    },
    {
      id: "campus-vend2",
      act: "vend",
      name: "Drinks machine",
      at: [-230.9, 101.15],
      face: "s",
    },
    {
      id: "campus-vend3",
      act: "vend",
      name: "Drinks machine",
      at: [-158.6, -60.15],
      face: "n",
    },
  ],
  capsules: [
    [-244, 64, 2], // the ledge of the clock tower
    [-295, -49, 2], // the roof of the grandstand
    [-217, -87, 0], // the middle of the bowl
    [-289, 79, 1], // a corner of the school's roof
    [-156, 56, 1], // the library
    [-257, 124, 1], // the highest dormitory
    [-264, -44, 0],
    [-339, -46.6, 0], // behind the gym
    [-194, -125, 1],
  ],
  walks: [
    [-338, -156, 9.8, 12.8, 5],
    [-338, -156, -12.3, -9.8, 4],
    [-255, -233, 19, 58, 5],
    [-340, -256, 99.6, 101.4, 3],
    [-338, -253, -124, -63, 4],
    [-245, -241.4, -106, -20, 3],
  ],
  build({ block, wedge, rail, pad }) {
    const k = (name) => "campus " + name;
    // --------------------------------------------------------- the clock tower
    // The way from the avenue to the dormitories goes through its foot.
    for (const s of ends)
      block(-244 + s * 4.5 - 1.5, -244 + s * 4.5 + 1.5, 62, 82, 6, k("foot"));
    block(-250, -238, 62, 82, 22, k("tower"), 6);
    block(-248, -240, 68, 78, 36, k("belfry"), 22);
    pad(-257, 70, -249, 65, 14);
    // On the roofs of the school: fences with a rail on top, open in the middle.
    for (const [x0, x1] of [
      [-291.6, -277],
      [-265, -252],
      [-236, -223],
      [-211, -196.4],
    ]) {
      block(x0, x1, 81.5, 81.7, 16.4, k("fence"), 14);
      rail(x0 + 0.2, 16.5, 81.6, x1 - 0.2, 16.5, 81.6, k("top"));
    }
    block(-236.5, -232, 74, 78.5, 17.4, k("stairhead"), 14);
    block(-262, -257.5, 74, 78.5, 17.4, k("stairhead"), 14);
    block(-216, -204, 70, 77, 17.2, k("glass"), 14);
    // ----------------------------------------------------------- the forecourt
    for (const s of ends) {
      block(
        -244 + s * 7.6 - 0.7,
        -244 + s * 7.6 + 0.7,
        14.2,
        15.6,
        5,
        k("gate"),
      );
      for (const z of [24, 43]) {
        const x = -244 + s * 15.5;
        block(x - 1.6, x + 1.6, z - 7, z + 7, 0.8, k("planter"));
        for (const e of ends)
          rail(x + e * 1.5, 0.9, z - 6.6, x + e * 1.5, 0.9, z + 6.6, k("edge"));
      }
    }
    // The footbridge from the school to the skate park.
    wedge("z", -222, -216, 16, 36, 6, -1, k("ramp"));
    wedge("z", -222, -216, -36, -16, 6, 1, k("ramp"));
    block(-222, -216, -16, 16, 6, k("bridge"), 5.3);
    for (const e of ends)
      rail(
        -219 + e * 2.85,
        6.15,
        -15.5,
        -219 + e * 2.85,
        6.15,
        15.5,
        k("edge"),
      );
    // ------------------------------------------------------------- the library
    wedge("z", -184, -154, 15, 24, 3, 1, k("steps"));
    block(-184, -154, 24, 32, 3, k("plinth"));
    for (let i = 0; i < 6; i++)
      block(
        -182.6 + i * 5.44 - 0.6,
        -182.6 + i * 5.44 + 0.6,
        24.6,
        25.8,
        11,
        k("column"),
      );
    block(-184, -154, 24, 32, 12.4, k("portico"), 11);
    for (const x of [-176.4, -161.6])
      rail(x, 0.95, 15.2, x, 3.95, 24.2, k("hand"));
    for (const [x, z, hx, hz] of SHEDS)
      block(x - hx, x + hx, z - hz, z + hz, 3.1, k("shed"), 2.85);
    // -------------------------------------------------------------- the courts
    const net = (x0, x1, z0, z1) => block(x0, x1, z0, z1, 3.8, k("net"));
    net(-342.2, -342, 15, 62);
    net(-340, -328, 14.9, 15.1);
    net(-318, -302, 14.9, 15.1);
    net(-301.1, -300.9, 17, 34);
    net(-301.1, -300.9, 42, 62);
    net(-339, -326, 38, 38.2);
    net(-319, -303, 38, 38.2);
    for (const x of [-332, -311])
      rail(x - 6.4, 1.3, 50, x + 6.4, 1.3, 50, k("tennis"));
    // ------------------------------------------------------- the sports ground
    wedge("z", -325, -265, -60, -52, 5, 1, k("stand"));
    block(-325, -265, -52, -50, 5, k("back"));
    block(-327, -263, -57, -47, 11.6, k("canopy"), 11);
    for (const x of [-326.4, -305, -285, -263.6])
      block(x - 0.4, x + 0.4, -49.9, -49.1, 11, k("post"));
    rail(-326.5, 11.75, -56.8, -263.5, 11.75, -56.8, k("edge"));
    pad(-258, -52, -266, -52);
    for (const x of [-321, -269])
      wedge("x", x - 1.4, x + 1.4, -97, -90, 2.8, x < -295 ? 1 : -1, k("goal"));
    block(-342.4, -341.4, -101, -86, 10, k("score"), 3);
    for (const z of [-99, -88])
      block(-342.3, -341.5, z - 0.4, z + 0.4, 3, k("post"));
    for (const [x, z] of [
      [-340, -65],
      [-250.5, -65],
      [-340, -123],
      [-250.5, -123],
    ])
      block(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 24, k("mast"));
    for (const z of [-66, -69.4])
      for (const x of [-310, -300, -290, -280])
        rail(x, 1.1, z, x, 1.1, z + 2.4, k("hurdle"));
    // ---------------------------------------------------------- the skate park
    // A quarter pipe: three slopes, each steeper and shorter than the last, that
    // end together at `end` and rise towards `s`.
    const pipe = (axis, end, s, a0, a1, h) => {
      for (const [len, top] of [
        [6, 1.2],
        [4.4, 2.2],
        [3.2, 3.2],
      ]) {
        const l = (len * h) / 3.2,
          [u0, u1] = s > 0 ? [end - l, end] : [end, end + l];
        axis === "x"
          ? wedge("x", u0, u1, a0, a1, (top * h) / 3.2, s, k("pipe"))
          : wedge("z", a0, a1, u0, u1, (top * h) / 3.2, s, k("pipe"));
      }
    };
    // The bowl: a deck all round it, and a small volcano in the middle.
    const B = { x0: -234, x1: -200, z0: -103, z1: -71, h: 3.2 };
    block(-238, -234, -106, -67, B.h, k("deck"));
    block(-200, -196, -106, -67, B.h, k("deck"));
    block(-234, -200, -106, -103, B.h, k("deck"));
    block(-234, -200, -71, -67, B.h, k("deck"));
    pipe("x", B.x0, -1, B.z0, B.z1, B.h);
    pipe("x", B.x1, 1, B.z0, B.z1, B.h);
    pipe("z", B.z0, -1, B.x0, B.x1, B.h);
    pipe("z", B.z1, 1, B.x0, B.x1, B.h);
    const cone = (x, z, r, l, h) => {
      block(x - r, x + r, z - r, z + r, h, k("box"));
      wedge("x", x - r - l, x - r, z - r, z + r, h, 1, k("bank"));
      wedge("x", x + r, x + r + l, z - r, z + r, h, -1, k("bank"));
      wedge("z", x - r, x + r, z - r - l, z - r, h, 1, k("bank"));
      wedge("z", x - r, x + r, z + r, z + r + l, h, -1, k("bank"));
    };
    cone(-217, -87, 2.2, 3, 1.3);
    for (const z of [B.z0, B.z1])
      rail(B.x0 + 1, 3.3, z, B.x1 - 1, 3.3, z, k("lip"));
    for (const x of [B.x0, B.x1])
      rail(x, 3.3, B.z0 + 1, x, 3.3, B.z1 - 1, k("lip"));
    wedge("z", -227, -207, -67, -59, B.h, -1, k("bank"));
    wedge("x", -196, -188, -100, -86, B.h, -1, k("bank"));
    // The half pipe.
    block(-182, -154, -106, -103, 4, k("deck"));
    block(-182, -154, -85, -82, 4, k("deck"));
    pipe("z", -103, -1, -182, -154, 4);
    pipe("z", -85, 1, -182, -154, 4);
    wedge("x", -188, -182, -106, -103, 4, 1, k("bank"));
    wedge("x", -188, -182, -85, -82, 4, 1, k("bank"));
    for (const z of [-103, -85]) rail(-181, 4.1, z, -155, 4.1, z, k("lip"));
    // Waves, one after the other.
    for (let i = 0; i < 5; i++) {
      const x = -201 + i * 9;
      wedge("x", x - 3, x, -58, -53, 1.1, 1, k("wave"));
      wedge("x", x, x + 3, -58, -53, 1.1, -1, k("wave"));
    }
    // The square: a pyramid, a terrace with steps, ledges, a wall with a bank.
    cone(-226, -46, 4, 5, 1.7);
    rail(-226, 2.5, -51, -226, 2.5, -41, k("hand"));
    block(-204, -188, -48, -30, 2, k("box"));
    wedge("x", -188, -180, -45, -33, 2, -1, k("steps"));
    wedge("x", -210, -204, -45, -33, 2, 1, k("bank"));
    wedge("z", -202, -190, -30, -24, 2, -1, k("bank"));
    for (const z of [-44, -39, -34])
      rail(-189, 2.95, z, -179.6, 0.85, z, k("hand"));
    rail(-203, 2.1, -47.9, -189, 2.1, -47.9, k("edge"));
    block(-178, -156, -21, -20, 7.5, k("wall"));
    wedge("z", -178, -156, -28, -21, 2.4, 1, k("bank"));
    for (const [x0, x1, z0, z1] of [
      [-174, -160, -48, -46.4],
      [-174, -160, -38, -36.4],
      [-240, -229, -30, -28.4],
      [-240, -229, -22, -20.4],
    ]) {
      block(x0, x1, z0, z1, 0.75, k("ledge"));
      for (const z of [z0 + 0.1, z1 - 0.1])
        rail(x0 + 0.2, 0.85, z, x1 - 0.2, 0.85, z, k("edge"));
    }
    rail(-173, 1, -42.2, -161, 1, -42.2, k("hand"));
    // ------------------------------------------------------- from roof to roof
    const cable = (...p) => rail(...p, "cable");
    cable(-301.2 + 0.4, 15.6, 114, -296.2, 11.2, 114);
    cable(-277.8, 11.1, 112, -273.2, 17, 112);
    cable(-254.8, 17.1, 108, -233.2, 12.5, 108);
    cable(-214.8, 12.5, 116, -210.2, 16.1, 116);
    cable(-195.8, 14.2, 76, -186.2, 8.2, 74);
    cable(-169, 13.2, 58.2, -169, 8.1 - 1.7, 62.8);
    cable(-285.8, 8.5, -41, -280.2, 7.1, -41);
    cable(-261.8, 7.1, -41, -257.2, 10.1, -41);
    cable(-245.8, 10.1, -20, -222.2, 6.2, -14);
  },
};
