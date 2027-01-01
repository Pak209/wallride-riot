// The Glass Mile, one of the new districts of Kagari: its layout. Its look is in
// src/effects/districts/glassmile.js. What goes where is told in index.js beside this.
//
// The avenue and a street across it meet on a round crossing. A ring of a bridge
// runs round over it, with a ramp down to each corner. On the north-west corner
// stands the Lens, a round tower; offices stand on the roofs of the shops, and in
// the north-east a hill of gardens goes up in four steps.
const { sin, cos, sqrt, max, min, PI } = Math;
export const CROSS = { x: 0, z: 236, in: 19.5, out: 24.5, top: 6, base: 5.3 };
// Radius and top of its storeys, from the street up.
export const LENS = {
  x: 44,
  z: 270,
  steps: [
    [18, 5],
    [14.5, 10],
    [11.3, 62],
  ],
};
// Offices on the roofs: x0, x1, z0, z1, from, to, walls, head of the tower.
export const OFFICES = [
  [23, 36, 161, 175, 9, 46, "glass", "blade"],
  [80, 92, 162, 174, 11, 54, "white", "fins"],
  [80, 96, 198, 213, 10, 60, "glass", "mast"],
  [107, 120, 258, 276, 8, 48, "metal", "fins"],
  [22, 36, 303, 317, 10, 52, "white", "blade"],
  [-94, -80, 162, 177, 9, 58, "glass", "fins"],
  [-122, -110, 200, 216, 10, 44, "white", "mast"],
  [-97, -90, 258, 279, 7, 51, "glass", "blade"],
  [-84, -77, 258, 279, 7, 43, "glass", "blade"],
];
// Pictures on legs: x0, x1, z0, z1, top, foot, and which picture.
export const BOARDS = [
  [19, 40, 204.4, 205.2, 24, 14, 0],
  [-43, -19, 264, 264.8, 27.5, 15.8, 2],
  [-41, -19, 165.4, 166.2, 19.4, 9, 3],
  [-95, -76, 221.6, 222.4, 27, 18, 1],
  [75.2, 76, 250, 265, 19, 11.6, 3],
  [51, 61, 297, 297.8, 20, 14, 1],
];
// At the kerb: what, x, z, and whether it stands along z.
export const PARKED = [
  ["bus", 10.9, 171, 1],
  ["bus", -10.9, 305, 1],
  ["bus", -96, 243, 0],
  ["taxi", 10.8, 300, 1],
  ["taxi", 10.8, 306, 1],
  ["taxi", 10.8, 312, 1],
  ["taxi", -10.8, 162, 1],
  ["taxi", -10.8, 168, 1],
  ["taxi", 84, 243.2, 0],
  ["taxi", 90, 243.2, 0],
  ["taxi", -50, 229, 0],
  ["taxi", 63.4, 320, 1],
  ["taxi", -72.6, 200, 1],
];
// A disc out of slices: nowhere more than `e` metres off. None lies over another,
// or a way through the city would count the same floor twice.
function disc(x, z, r, e, put) {
  for (let a = 0, last = 0; ;) {
    let b = a;
    while (b < PI / 2 && sqrt(cos(b) ** 2 + sin(a) ** 2) * (r + e) > r - e)
      b += 0.01;
    if (b >= PI / 2) return;
    const w = (r + e) * cos(a),
      h = (r + e) * sin(b);
    if (!a) put(x - w, x + w, z - h, z + h);
    else {
      put(x - w, x + w, z + last, z + h);
      put(x - w, x + w, z - h, z - last);
    }
    a = b;
    last = h;
  }
}
// The same for a ring: slices that get thinner where it is slanting.
function ring({ x, z, in: r0, out: r1 }, e, put) {
  const U = r1 * 0.71,
    side = (u0, u1) => {
      const u = (u0 + u1) / 2,
        a = sqrt(r0 * r0 - u * u),
        b = sqrt(r1 * r1 - u * u);
      for (const s of [-1, 1]) {
        const at = (p) => (s > 0 ? [p, b] : [-b, -p]),
          [p, q] = at(a),
          [v, w] = at(max(a, U));
        put(x + p, x + q, z + u0, z + u1);
        put(x + u0, x + u1, z + v, z + w);
      }
    };
  side(-1.5, 1.5);
  for (let u = 1.5; u < U - 0.01;) {
    const t = min(3, (e * (r0 + r1)) / u, U - u);
    side(u, u + t);
    side(-u - t, -u);
    u += t;
  }
}
export default {
  id: "glassmile",
  name: "the Glass Mile",
  at: [-130, 130, 148, 350],
  ground: "#4a5680",
  buildings: [
    // West of the avenue, from the south.
    [17, 40, 154, 182, 9, "glass", "es", "cafe"],
    [45, 62, 154, 166, 6, "white", "sw", "sports"],
    [45, 62, 171, 182, 13, "glass", "nw", "electric"],
    [74, 98, 154, 180, 11, "metal", "es", "records"],
    [103, 126, 154, 166, 7.5, "white", "sw", "cafe"],
    [103, 126, 171, 183, 15, "glass", "en", "boutique"],
    [17, 42, 191, 208, 12, "glass", "en", "boutique"],
    [47, 62, 191, 204, 10, "white", "ws", "flower"],
    [47, 62, 209, 224, 17, "glass", "nw", "electric"],
    [74, 100, 192, 222, 10, "glass", "en", "books"],
    [105, 126, 192, 205, 6.5, "metal", "s", "laundry"],
    [105, 126, 210, 224, 12.5, "white", "nw", "sports"],
    [74, 96, 249, 266, 9.5, "white", "se", "crepes"],
    [74, 96, 271, 287, 14, "glass", "en", "cafe"],
    [101, 126, 249, 287, 8, "metal", "sw", "electric"],
    [17, 45, 296, 320, 10, "white", "es", "boutique"],
    [17, 45, 326, 344, 6, "glass", "en", "tea"],
    [50, 62, 296, 312, 12, "glass", "sw", "holo"],
    [50, 62, 317, 344, 8, "metal", "w", "tools"],
    [74, 100, 296, 316, 12, "white", "se", "pool"],
    [74, 100, 322, 344, 16, "glass", "en", "records"],
    [105, 126, 296, 318, 7, "glass", "s", "cafe"],
    [105, 126, 324, 344, 10, "metal", "s", "books"],
    // East of it.
    [-42, -17, 154, 168, 7, "glass", "ws", "cafe"],
    [-62, -47, 154, 180, 12, "metal", "se", "records"],
    [-42, -17, 173, 185, 11, "white", "wn", "sports"],
    [-98, -74, 154, 184, 9, "white", "sw", "books"],
    [-126, -103, 154, 168, 14, "glass", "sw", "electric"],
    [-126, -103, 173, 185, 6, "metal", "n", "flower"],
    [-45, -26, 193, 209, 9, "glass", "nw", "crepes"],
    [-62, -50, 193, 222, 14.5, "metal", "ne", "boutique"],
    [-100, -74, 192, 206, 8, "white", "sw", "tea"],
    [-96, -74, 211, 224, 16, "glass", "nw", "electric"],
    [-126, -105, 192, 224, 10, "glass", "nw", "holo"],
    [-44, -17, 262, 286, 14, "white", "wn", "boutique"],
    [-62, -49, 249, 266, 7, "glass", "se", "cafe"],
    [-62, -49, 271, 287, 11, "metal", "ne", "records"],
    [-100, -74, 250, 286, 7, "white", "sw", "sweets"],
    [-126, -105, 249, 264, 12, "glass", "sw", "books"],
    [-126, -105, 269, 287, 9, "metal", "w", "laundry"],
    [-100, -74, 296, 318, 13, "glass", "sw", "electric"],
    [-100, -74, 324, 344, 9, "white", "sw", "flower"],
    [-126, -105, 296, 312, 17, "glass", "sw", "holo"],
    [-126, -105, 318, 344, 8, "metal", "w", "tools"],
  ],
  towers: [],
  places: [
    ["glassmile-vend1", 38.6, 209.85, "n"],
    ["glassmile-vend2", -40, 260.15, "s"],
    ["glassmile-vend3", 96, 320.15, "s"],
  ].map(([id, x, z, face]) => ({
    id,
    act: "vend",
    name: "Drinks machine",
    at: [x, z],
    face,
  })),
  capsules: [
    [0, 214, 0], // on the ring, over the avenue
    [51, 280.9, 1], // behind the Lens, on its upper terrace
    [60.4, 222.4, 2],
    [-124.4, 297.6, 2],
    [-58, 342, 1], // the top garden
    [-87, 276, 1], // between the twins
    [42.5, 168.5, 0], // where two alleys meet
    [-60.4, 220.4, 2],
  ],
  walks: [
    [-14.5, 14.5, 221.5, 250.5, 5], // over the crossing, on the stripes

    [15.3, 63.6, 151.6, 186.5, 4],
    [72.4, 102.4, 189.6, 225.6, 4],
    [-64, -15.3, 151.6, 188, 4],
    [-46.4, -15.3, 259.5, 288.4, 4],
    [15.3, 47.5, 293.4, 345, 4],
    [-102.4, -72.4, 247.8, 288.4, 3],
    [98.6, 127.6, 247.4, 288.6, 3],
  ],
  build({ block, wedge, rail }) {
    const cable = (...p) => rail(...p, "cable");
    // ------------------------------------------------ the ring over the crossing
    const { x: X, z: Z, top, base } = CROSS;
    ring(CROSS, 0.28, (x0, x1, z0, z1) =>
      block(x0, x1, z0, z1, top, "gm-ring", base),
    );
    // Larger pieces inside it, for whoever looks for a way: see core/nav.js.
    for (let q = 0; q < 4; q++)
      for (const a of [29, 37, 45, 53, 61]) {
        const t = ((a + q * 90) * PI) / 180,
          x = X + sin(t) * 22,
          z = Z + cos(t) * 22;
        block(x - 1.45, x + 1.45, z - 1.45, z + 1.45, top, "gm-ring", base);
      }
    for (const [a, b] of [
      [11, 19],
      [19, 11],
    ])
      for (const s of [-1, 1])
        for (const e of [-1, 1])
          block(
            X + s * a - 0.6,
            X + s * a + 0.6,
            Z + e * b - 0.6,
            Z + e * b + 0.6,
            base,
            "gm-post",
          );
    // One ramp to each corner, each a quarter turn on from the last.
    block(17, 21.5, Z + 11, Z + 18, top, "gm-land", base);
    wedge("z", 17, 21.5, Z + 18, Z + 38, top, -1, "gm-slope");
    block(-18, -11, Z + 17, Z + 21.5, top, "gm-land", base);
    wedge("x", -38, -18, Z + 17, Z + 21.5, top, 1, "gm-slope");
    block(-21.5, -17, Z - 18, Z - 11, top, "gm-land", base);
    wedge("z", -21.5, -17, Z - 38, Z - 18, top, 1, "gm-slope");
    block(11, 18, Z - 21.5, Z - 17, top, "gm-land", base);
    wedge("x", 18, 38, Z - 21.5, Z - 17, top, -1, "gm-slope");
    // Its inner edge, to grind round and round.
    for (let k = 0; k < 20; k++) {
      const at = (i) => [
        X + sin((i * PI) / 10) * 19.95,
        top + 0.1,
        Z + cos((i * PI) / 10) * 19.95,
      ];
      rail(...at(k), ...at(k + 1), "coping");
    }
    // ------------------------------------------------------------ the Lens
    for (const [i, [r, y]] of LENS.steps.entries())
      disc(LENS.x, LENS.z, r, 0.28, (x0, x1, z0, z1) =>
        block(x0, x1, z0, z1, y, "gm-lens", i ? LENS.steps[i - 1][1] : 0),
      );
    for (const [x0, x1, z0, z1, y0, y1] of OFFICES)
      block(x0, x1, z0, z1, y1, "gm-office", y0);
    for (const [x0, x1, z0, z1, y1, y0] of BOARDS)
      block(x0, x1, z0, z1, y1, "gm-board", y0);
    for (const [what, x, z, along] of PARKED) {
      const [l, w, h] = what === "bus" ? [5.3, 1.3, 3.3] : [2.25, 0.95, 1.46],
        [a, b] = along ? [w, l] : [l, w];
      block(x - a, x + a, z - b, z + b, h, "gm-parked");
    }
    // ---------------------------------------------------- the hill of gardens
    for (let i = 0; i < 3; i++) {
      block(-62, -44, 296 + i * 8, 304 + i * 8, 3 + i * 3, "gm-garden");
      block(-36, -17, 296 + i * 8, 304 + i * 8, 3 + i * 3, "gm-garden");
    }
    block(-62, -17, 320, 344, 12, "gm-garden");
    wedge("z", -44, -36, 296, 320, 12, 1, "gm-stair");
    for (const x of [-43.3, -36.7]) rail(x, 2.4, 299, x, 12.4, 319, "gm-hand");
    block(-54, -44, 333, 341, 16.4, "gm-pavilion", 15.9);
    // ---------------------------------------------- bridges from roof to roof
    block(62, 74, 196, 200.4, 10, "gm-bridge", 9.2);
    block(62, 74, 302, 306.4, 12, "gm-bridge", 11.2);
    block(-74, -62, 254, 258.4, 7, "gm-bridge", 6.2);
    for (const [x0, x1, y, zs] of [
      [62.4, 73.6, 10.1, [196.15, 200.25]],
      [62.4, 73.6, 12.1, [302.15, 306.25]],
      [-73.6, -62.4, 7.1, [254.15, 258.25]],
    ])
      for (const z of zs) rail(x0, y, z, x1, y, z, "coping");
    // ------------------------------------------- plazas: ledges, banks, roofs
    for (const [x0, x1, z0, z1, y] of [
      [-44, -30, 213, 214.6, 0.9],
      [-44, -30, 221, 222.6, 0.9],
      [46, 58, 288.6, 290, 0.9],
      [-98, -78, 289.6, 291, 0.9],
      [78, 96, 290.6, 292, 0.9],
      [108, 122, 290.6, 292, 0.9],
      [66.4, 67.6, 160, 176, 0.9],
      [-68.6, -67.4, 164, 180, 0.9],
      [-68.6, -67.4, 300, 316, 0.9],
    ]) {
      block(x0, x1, z0, z1, y, "gm-ledge");
      const long = x1 - x0 > z1 - z0,
        x = (x0 + x1) / 2,
        z = (z0 + z1) / 2;
      if (long)
        rail(
          x0 + 0.4,
          y + 0.1,
          z0 + 0.1,
          x1 - 0.4,
          y + 0.1,
          z0 + 0.1,
          "coping",
        );
      else
        rail(
          x0 + 0.1,
          y + 0.1,
          z0 + 0.4,
          x0 + 0.1,
          y + 0.1,
          z1 - 0.4,
          "coping",
        );
    }
    for (const x of [112, -112]) {
      wedge("x", x - 5, x, 233.5, 238.5, 1.8, 1, "gm-bank");
      wedge("x", x, x + 5, 233.5, 238.5, 1.8, -1, "gm-bank");
    }
    // Banks against the blank ends of the lanes.
    wedge("x", 62, 65, 273, 285, 2.2, -1, "gm-bank");
    wedge("x", -65, -62, 273, 285, 2.2, 1, "gm-bank");
    // Glass roofs over where one waits.
    block(48, 60, 225.6, 228.4, 4.6, "gm-canopy", 4.35);
    block(-94, -80, 225.6, 228.4, 4.6, "gm-canopy", 4.35);
    block(12.6, 15.4, 322, 336, 4.6, "gm-canopy", 4.35);
    block(-15.4, -12.6, 184, 196, 4.6, "gm-canopy", 4.35);
    for (const s of [-1, 1]) {
      rail(s * 13.6, 0.85, 258, s * 13.6, 0.85, 274, "street");
      rail(s * 13.6, 0.85, s > 0 ? 190 : 200, s * 13.6, 0.85, 208, "street");
      rail(s * 104, 0.85, 229, s * 120, 0.85, 229, "street");
    }
    // ------------------------------------------------------------- cables
    cable(40.2, 9.1, 160, 44.8, 6.1, 160);
    cable(62.2, 13.1, 176, 73.8, 11.1, 176);
    cable(53, 13.1, 182.2, 53, 10.1, 190.8);
    cable(42.2, 12.1, 200, 46.8, 10.1, 200);
    cable(54, 10.1, 204.2, 54, 17.1, 208.8);
    cable(86, 11.1, 180.2, 86, 10.1, 191.8);
    cable(114, 15.1, 183.2, 114, 6.6, 191.8);
    cable(100.2, 10.1, 216, 104.8, 12.6, 216);
    cable(123, 12.6, 224.2, 123, 8.1, 248.8);
    cable(54, 17.1, 224.2, 50, 10.1, 256.2);
    cable(85, 14.1, 287.2, 85, 12.1, 295.8);
    cable(40, 10.1, 284.6, 39, 10.1, 295.8);
    cable(45.2, 10.1, 306, 49.8, 12.1, 306);
    cable(100.2, 12.1, 308, 104.8, 7.1, 308);
    cable(88, 12.1, 316.2, 88, 16.1, 321.8);
    cable(16.8, 12.1, 206.6, -25.8, 9.1, 206.6);
    cable(-16.8, 14.1, 275.6, 30, 10.1, 275.6);
    cable(-42.2, 7.1, 158, -46.8, 12.1, 158);
    cable(-34, 11.1, 185.2, -34, 9.1, 192.8);
    cable(-45.2, 9.1, 200, -49.8, 14.6, 200);
    cable(-55, 14.6, 222.2, -55, 7.1, 248.8);
    cable(-31, 9.1, 209.2, -21.7, 6.1, 221);
    cable(-62.2, 12.1, 172, -73.8, 9.1, 172);
    cable(-62.2, 14.6, 215, -73.8, 16.1, 215);
    cable(-86, 9.1, 184.2, -86, 8.1, 191.8);
    cable(-87, 16.1, 224.2, -87, 7.1, 249.8);
    cable(-30, 14.1, 286.2, -30, 3.1, 295.8);
    cable(-62.2, 12.1, 330, -73.8, 9.1, 330);
    cable(-100.2, 13.1, 304, -104.8, 17.1, 304);
    cable(-115, 9.1, 287.2, -115, 17.1, 295.8);
    cable(-100.2, 7.1, 254, -104.8, 12.1, 254);
  },
};
