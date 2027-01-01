// Undercity, one of the new districts of Kagari: its layout. Its look is in
// src/effects/districts/undercity.js. What goes where is told in index.js beside this.
//
// Everything is laid out round the ventilation tower in its middle, in u and v:
// metres from there towards +x and +z. Three streets lie on top of each other:
//   the ground, with a market round the foot of the tower;
//   ONE, 7 m up: a deck round the tower, bridges, and the lower roofs;
//   TWO, 13.5 m up: the Halo, a street of 448 m all the way round, a bridge
//   through the tower and the higher roofs.
// Ramps lead from north and south to ONE, long escalators in the east and the
// west past ONE up to TWO.
export const MID = -248,
  ONE = 7,
  TWO = 13.5,
  THREE = 20.5,
  THICK = 0.8; // of a deck
const at = (u0, u1, v0, v1) => [MID + u0, MID + u1, MID + v0, MID + v1],
  // The same in one of the four quarters, seen from the middle outwards.
  turn = (sx, sz, [u0, u1, v0, v1]) =>
    at(
      sx > 0 ? u0 : -u1,
      sx > 0 ? u1 : -u0,
      sz > 0 ? v0 : -v1,
      sz > 0 ? v1 : -v0,
    ),
  // Sides: U and V look away from the middle, u and v towards it.
  sides = (sx, sz, s) =>
    [...s]
      .map(
        (k) =>
          ({
            U: sx > 0 ? "w" : "e",
            u: sx > 0 ? "e" : "w",
            V: sz > 0 ? "n" : "s",
            v: sz > 0 ? "s" : "n",
          })[k],
      )
      .join("");
export const QUARTERS = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
];
// The plots of a quarter and the sides their shops are on.
const PLOTS = {
  a: [[10, 28, 34, 50], "vV"],
  b: [[34, 50, 10, 28], "uU"],
  k: [[32, 52, 32, 52], "uv"],
  c: [[10, 26, 64, 78], "uv"],
  d: [[10, 24, 84, 96], "u"],
  e: [[32, 48, 64, 78], "vU"],
  f: [[30, 46, 82, 96], "U"],
  g: [[64, 78, 10, 26], "uv"],
  h: [[84, 96, 10, 24], "v"],
  i: [[64, 78, 32, 48], "uV"],
  j: [[82, 96, 30, 46], "V"],
  p: [[64, 78, 64, 78], "uv"],
  q: [[82, 96, 64, 78], "u"],
  r: [[64, 78, 82, 96], "v"],
  s: [[82, 96, 82, 96], "u"],
};
// What stands there, by quarter: height, way of building, shop. None: open ground.
const C = "cyber",
  G = "glass",
  M = "metal",
  B = "brutal",
  W = "white";
const ROWS = [
  {
    a: [ONE, C, "ramen"],
    b: [ONE, M, "holo"],
    k: [TWO, C, "electric"],
    c: [10, C, "records"],
    d: [14, M, "laundry"],
    e: [17, G, "holo"],
    f: [8, C, "noodle"],
    g: [11.5, C, "ramen"],
    h: [7, B, "tools"],
    i: [16, M, "boutique"],
    j: [10, C, "holo"],
  },
  {
    a: [ONE, M, "konbini"],
    b: [ONE, C, "izakaya"],
    k: [TWO, G, "holo"],
    c: [12, C, "electric"],
    d: [8, B, "noodle"],
    e: [15, C, "boutique"],
    g: [9, M, "records"],
    h: [13, C, "holo"],
    i: [17.5, C, "ramen"],
    j: [6.5, M, "laundry"],
    p: [11, C, "cafe"],
    q: [6, M, "tools"],
    s: [14, C, "records"],
  },
  {
    a: [ONE, C, "boutique"],
    b: [ONE, M, "ramen"],
    k: [TWO, C, "records"],
    c: [9, M, "holo"],
    d: [12.5, C, "electric"],
    e: [17, C, "izakaya"],
    f: [10, G, "konbini"],
    g: [13, C, "laundry"],
    i: [15.5, G, "electric"],
    j: [9, C, "noodle"],
  },
  {
    a: [ONE, M, "noodle"],
    b: [ONE, C, "konbini"],
    k: [TWO, M, "holo"],
    c: [11, C, "izakaya"],
    d: [6.5, M, "ramen"],
    e: [16, C, "records"],
    f: [12, C, "tools"],
    g: [10, G, "boutique"],
    h: [15, C, "electric"],
    i: [17, C, "holo"],
    p: [8, M, "laundry"],
    r: [13, C, "ramen"],
    s: [7, B, "cafe"],
  },
];
// The towers beyond: height, and the plot each stands on.
export const TALL = [
  { q: 46, r: 30 },
  { f: 54, r: 38 },
  { h: 44, s: 58 },
  { j: 36, q: 50 },
];
const rows = (all) =>
  all.flatMap((list, n) =>
    Object.entries(list).map(([k, [top, style, shop]]) => [
      ...turn(...QUARTERS[n], PLOTS[k][0]),
      top,
      style,
      sides(...QUARTERS[n], PLOTS[k][1]),
      shop,
    ]),
  );
// The slim towers on the corner blocks: how high each is.
export const SLIM = [42, 56, 34, 48];
const machine = (id, u, v, face) => ({
  id: "undercity-" + id,
  act: "vend",
  name: "Drinks machine",
  at: [MID + u, MID + v],
  face,
});
const cap = (u, v, grade, ...y) => [MID + u, MID + v, grade, ...y];
export default {
  id: "undercity",
  name: "Undercity",
  at: [-350, -146, -350, -146],
  ground: "#2f4a66",
  buildings: rows(ROWS),
  towers: [],
  places: [
    machine("vend1", -24, 32.15, "s"),
    machine("vend2", 24, -32.15, "n"),
    machine("vend3", 30.15, 34.4, "e"),
    machine("vend4", 8.15, 76.8, "e"),
  ],
  capsules: [
    cap(-9.5, 0, 2), // the topmost deck of the tower
    cap(34, 50, 2), // behind a slim tower
    cap(-56, 56, 1), // a corner of the Halo
    cap(-90, -40, 1),
    cap(40, 88, 1),
    cap(0, 46, 1, 0), // under the ramp's head and two streets
    cap(18, -42, 0),
    cap(-10.4, -14, 0, 0), // in the market
    cap(71, 71, 0),
    cap(-70, -70, 0),
    cap(90, -91, 1),
  ],
  walks: [
    at(-19.2, 19.2, -19.2, 19.2).concat(4),
    ...QUARTERS.map((q) => [...turn(...q, [8.7, 54, 8.7, 54]), 3]),
    at(-49.2, -29.2, 62.6, 98).concat(2),
    at(28.6, 49.4, -98, -62.4).concat(2),
  ],
  build({ block, wedge, rail, pad }) {
    const box = (u0, u1, v0, v1, top, kind, base = 0) =>
        block(...at(u0, u1, v0, v1), top, kind, base),
      deck = (u0, u1, v0, v1, top) =>
        box(u0, u1, v0, v1, top, "level", top - THICK),
      post = (u, v, top, r = 0.45) =>
        box(u - r, u + r, v - r, v + r, top - THICK, "strut"),
      line = (u0, y, v0, u1, y1, v1, kind = "street2") =>
        rail(MID + u0, y, MID + v0, MID + u1, y1, MID + v1, kind);
    // The tower, and a deck round it on every level.
    box(-8, 8, -8, 8, 52, "vent");
    for (const [r, top] of [
      [20, ONE],
      [13.5, TWO],
      [10.5, THREE],
    ]) {
      deck(-r, r, 8, r, top);
      deck(-r, r, -r, -8, top);
      deck(-r, -8, -8, 8, top);
      deck(8, r, -8, 8, top);
    }
    // Machines all round its foot.
    for (const s of [-1, 1]) {
      box(-7.4, 7.4, s > 0 ? 8 : -9, s > 0 ? 9 : -8, 2.65, "machines");
      box(s > 0 ? 8 : -9, s > 0 ? 9 : -8, -7.4, 7.4, 2.65, "machines");
    }
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        post(a * 17, b * 17, ONE);
        post(a * 17, b * 5.5, ONE);
        post(a * 5.5, b * 17, ONE);
      }
    for (const s of [-1, 1]) {
      // North and south: a ramp to ONE, and over it a bridge on TWO.
      wedge(
        "z",
        ...at(-4, 4, s > 0 ? 30 : -50, s > 0 ? 50 : -30),
        ONE,
        -s,
        "incline",
      );
      deck(-4, 4, s > 0 ? 20 : -30, s > 0 ? 30 : -20, ONE);
      deck(-3, 3, s > 0 ? 13.5 : -52, s > 0 ? 52 : -13.5, TWO);
      // East and west: escalators to TWO, with a landing on ONE half way up.
      wedge(
        "x",
        ...at(s > 0 ? 21 : -52, s > 0 ? 52 : -21, -3.5, 3.5),
        TWO,
        s,
        "escalator",
      );
      for (const e of [-1, 1])
        deck(
          s > 0 ? 34 : -40,
          s > 0 ? 40 : -34,
          e > 0 ? 3.5 : -10,
          e > 0 ? 10 : -3.5,
          ONE,
        );
      // The Halo.
      deck(-60, 60, s > 0 ? 52 : -60, s > 0 ? 60 : -52, TWO);
      deck(s > 0 ? 52 : -60, s > 0 ? 60 : -52, -52, 52, TWO);
      for (const w of [-56, -30, 30, 56]) {
        post(w, s * 56, TWO, 0.6);
        if (Math.abs(w) < 50) post(s * 56, w, TWO, 0.6);
      }
      line(-59.5, TWO + 0.1, s * 59.85, 59.5, TWO + 0.1, s * 59.85);
      line(s * 59.85, TWO + 0.1, -59.5, s * 59.85, TWO + 0.1, 59.5);
      for (const e of [-1, 1]) {
        line(e * 5, TWO + 0.1, s * 52.15, e * 30, TWO + 0.1, s * 52.15);
        line(s * 52.15, TWO + 0.1, e * 5, s * 52.15, TWO + 0.1, e * 30);
        line(e * 5, ONE + 0.1, s * 19.85, e * 11, ONE + 0.1, s * 19.85);
      }
      line(s * 19.85, ONE + 0.1, -11, s * 19.85, ONE + 0.1, 11);
    }
    // Bridges on ONE, turning round the plaza like the sails of a mill.
    deck(12, 17, 20, 34, ONE);
    deck(20, 34, -17, -12, ONE);
    deck(-17, -12, -34, -20, ONE);
    deck(-34, -20, 12, 17, ONE);
    pad(MID + 12.5, MID, MID + 9.2, MID, TWO);
    // The slim towers.
    QUARTERS.forEach((q, n) =>
      block(...turn(...q, [38, 48, 38, 48]), SLIM[n], "slim"),
    );
    QUARTERS.forEach((q, n) => {
      for (const k in TALL[n])
        block(...turn(...q, PLOTS[k][0]), TALL[n][k], "slim");
    });
    // Cables from the low roofs, under the Halo, to the blocks beyond.
    const cable = (q, [u0, y0, v0, u1, y1, v1]) =>
      line(q[0] * u0, y0, q[1] * v0, q[0] * u1, y1, q[1] * v1, "cable");
    QUARTERS.forEach((q, n) => {
      const top = ROWS[n];
      // Higher up the Halo would be in the way.
      if (top.c[0] <= 12)
        cable(q, [18, ONE + 0.1, 50.3, 18, top.c[0] + 0.1, 63.7]);
      if (top.g[0] <= 12)
        cable(q, [50.3, ONE + 0.1, 18, 63.7, top.g[0] + 0.1, 18]);
      cable(q, [26.3, top.c[0] + 0.1, 71, 31.7, top.e[0] + 0.1, 71]);
      cable(q, [71, top.g[0] + 0.1, 26.3, 71, top.i[0] + 0.1, 31.7]);
      if (top.d) cable(q, [18, top.c[0] + 0.1, 78.3, 18, top.d[0] + 0.1, 83.7]);
      if (top.h) cable(q, [78.3, top.g[0] + 0.1, 18, 83.7, top.h[0] + 0.1, 18]);
    });
    // The market under the first deck, and the night market in the north-west.
    for (const s of [-1, 1])
      for (const u of [-13.5, 13.5])
        box(u - 2, u + 2, s * 12.4 - 1.4, s * 12.4 + 1.4, 3.3, "booth");
    for (const v of [67, 76])
      for (const u of [66, 74])
        box(u - 2, u + 2, v - 1.4, v + 1.4, 3.3, "booth");
    // Open corners: a low stage with slopes on every side.
    for (const [u, v] of [[-70, -70]]) {
      box(u - 4, u + 4, v - 4, v + 4, 1.8, "stage");
      wedge("x", ...at(u - 9, u - 4, v - 4, v + 4), 1.8, 1, "incline");
      wedge("x", ...at(u + 4, u + 9, v - 4, v + 4), 1.8, -1, "incline");
      wedge("z", ...at(u - 4, u + 4, v - 9, v - 4), 1.8, 1, "incline");
      wedge("z", ...at(u - 4, u + 4, v + 4, v + 9), 1.8, -1, "incline");
    }
  },
};
