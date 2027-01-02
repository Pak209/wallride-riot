// The outer wards of Kagari: eight districts round the old town, each with a look
// of its own, and four buildings one can fight in. Between them run the avenues,
// a ring street at 51 to 61 m and a ring road at 121 m. Used by town.js alone.
//
//   Candy Hill      | Hanami Park    | Silk Lanes       +z
//   Stadium Quarter | (the old town) | Canal Market
//   Neon Core       | Concrete Yards | Rust Docks       -z
//   -x                                 +x

// As in town.js: [x0, x1, z0, z1, top, style, front, shop].
export const OUTER = [
  // Silk Lanes: wooden town houses and lanes barely wider than a door.
  [62, 73, 62, 71, 5, "edo", "sw", "silk"],
  [77, 90, 62, 73, 6.4, "edo", "sn", "sweets"],
  [94, 105, 62, 70, 4.6, "edo", "s", "tea"],
  [109, 120, 62, 75, 7.2, "edo", "se", "pottery"],
  [62, 71, 75, 88, 6.2, "edo", "ew", "fans"],
  [75, 84, 77, 90, 4.8, "edo", "w", "pottery"],
  [97, 107, 74, 84, 5.6, "edo", "ne", "silk"],
  [111, 120, 79, 92, 5, "edo", "e", "sake"],
  [62, 74, 92, 103, 5.4, "edo", "ew", "sweets"],
  [78, 88, 97, 107, 7, "edo", "sw", "fans"],
  [98, 108, 88, 100, 6.2, "edo", "es", "tea"],
  [111, 120, 96, 106, 6.6, "edo", "e", "flower"],
  [62, 72, 107, 120, 6.8, "edo", "es", "izakaya"],
  [76, 90, 111, 120, 5, "edo", "s", "silk"],
  [94, 106, 104, 120, 8, "edo", "se", "sake"],
  [110, 120, 110, 120, 5.6, "edo", "s", "pottery"],
  [88, 94, 82, 88, 11, "edo", "", "tea"], // the fire watch
  // Hanami Park
  [36, 48, 108, 118, 5, "edo", "s", "tea"],
  [12, 22, 62, 70, 4.6, "white", "s", "flower"],
  // Candy Hill
  [-73, -62, 62, 73, 6.6, "candy", "se", "candy"],
  [-88, -77, 62, 72, 8.2, "candy", "sn", "toys"],
  [-104, -92, 62, 73, 5.4, "candy", "sn", "crepes"],
  [-120, -108, 62, 74, 9, "candy", "sw", "boutique"],
  [-72, -62, 78, 90, 7.4, "candy", "we", "crepes"],
  [-120, -108, 78, 90, 6.2, "candy", "w", "candy"],
  [-72, -62, 94, 106, 5.6, "candy", "we", "toys"],
  [-120, -108, 94, 106, 8.6, "candy", "w", "boutique"],
  [-73, -62, 110, 120, 9.2, "brutal", "es", "tools"], // Recess has its roof
  [-88, -77, 112, 120, 6, "candy", "s", "crepes"],
  [-104, -92, 112, 120, 7.6, "candy", "s", "toys"],
  [-120, -108, 110, 120, 5.2, "candy", "s", "boutique"],
  // Stadium Quarter
  [-74, -62, -24, -12, 6.4, "white", "ne", "sports"],
  [-74, -62, -50, -38, 8, "white", "e", "pool"],
  [-120, -106, -50, -36, 7, "white", "nw", "sports"],
  [-120, -108, -24, -12, 9, "white", "n", "cafe"],
  // Neon Core: the feet of the towers.
  [-120, -105, -76, -62, 12, "cyber", "nw", "holo"],
  [-99, -83, -76, -62, 15, "cyber", "ns", "electric"],
  [-77, -62, -76, -62, 10, "cyber", "ne", "ramen"],
  [-120, -105, -99, -83, 15.5, "cyber", "w", "electric"],
  [-77, -62, -99, -83, 13, "cyber", "ew", "holo"],
  [-120, -105, -120, -106, 9, "cyber", "nw", "ramen"],
  [-99, -83, -120, -106, 14, "cyber", "n", "holo"],
  [-77, -62, -120, -106, 11, "cyber", "ne", "records"],
  // Concrete Yards
  [-28, -12, -73, -62, 8, "brutal", "nw", "tools"],
  [-49, -34, -73, -62, 10.5, "brutal", "n", "laundry"],
  [12, 24, -73, -62, 9, "brutal", "ne", "records"],
  [30, 50, -72, -62, 13, "brutal", "n", "tools"],
  [12, 22, -120, -106, 11, "brutal", "ne", "cafe"],
  [38, 50, -120, -104, 15, "brutal", "nw", "laundry"],
  [25, 35, -120, -112, 6, "brutal", "n", "tools"],
  // Rust Docks
  [62, 78, -80, -62, 8, "rust", "ne", "fish"],
  [62, 76, -120, -104, 9.5, "rust", "en", "tools"],
  [104, 120, -78, -62, 7, "rust", "ns", "fish"],
  [106, 120, -120, -106, 6, "rust", "n", "wheels"],
  // Canal Market
  [62, 74, 40, 50, 6.2, "canal", "s", "fish"],
  [78, 90, 40, 50, 8.4, "canal", "s", "ramen"],
  [94, 106, 40, 50, 5.6, "canal", "s", "crepes"],
  [110, 120, 40, 50, 9, "canal", "sw", "books"],
  [62, 73, -24, -12, 6, "canal", "ne", "ramen"],
  [62, 74, -50, -38, 9, "canal", "e", "fish"],
  [108, 120, -24, -12, 8, "canal", "n", "sweets"],
  [108, 120, -50, -36, 6.4, "canal", "w", "tools"],
  [80, 102, -50, -42, 10, "canal", "n", "books"],
];
// The buildings that hold a battle ground, drawn one by one. `id` is the map
// inside, the rest is as above.
export const VENUES = {
  dome: [-110, -76, 14, 48, 9],
  parking: [-48, -16, -110, -78, 14],
  playhouse: [-102, -76, 84, 106, 10],
  metro: [78, 104, -36, -14, 7],
};
const inside = (id, name, x, z, face) => ({
  id,
  act: "arena",
  venue: true,
  name,
  at: [x, z],
  face,
});
const machine = (id, x, z, face) => ({
  id,
  act: "vend",
  name: "Drinks machine",
  at: [x, z],
  face,
});
export const OUTER_PLACES = [
  inside("dome", "Kagari Dome", -93, 12.2, "s"),
  inside("parking", "Kagari Parking", -32, -76.2, "n"),
  inside("playhouse", "Kagari Old Gym", -89, 82.2, "s"),
  inside("metro", "Kagari Underground", 91, -12.2, "n"),
  machine("vend5", 100, 60.15, "s"),
  machine("vend6", -82, 60.15, "s"),
  machine("vend7", -70, -60.15, "n"),
  machine("vend8", 72, -60.15, "n"),
  machine("vend9", -20, -60.15, "n"),
  machine("vend10", 84, 38.15, "s"),
];
export const OUTER_CAPSULES = [
  // Silk Lanes
  [89.5, 83.5, 2], // on the fire watch
  [66, 66, 0],
  [82, 101, 1],
  [100, 116, 1],
  // Hanami Park
  [-34, 90, 2], // the crown of the old cherry
  [31, 99, 1], // the roof of the pavilion
  [31, 91, 0], // the crest of the bridge
  [46, 116, 0],
  // Candy Hill
  [-79, 87, 1], // a corner of the old gym
  [-89, 95, 2], // on its raised roof
  [-118, 64, 1],
  [-64, 118, 1],
  // Stadium Quarter
  [-93, 31, 2], // the top of the dome
  [-64, -48, 0],
  [-118, -14, 1],
  // Neon Core
  [-91, -119, 1],
  [-107, -97, 2],
  [-64, -64, 1],
  [-102, -114, 1], // on the sky bridge
  // Concrete Yards
  [-18, -80, 2], // the top deck of the car park
  [48, -118, 2],
  [30, -115, 0],
  [31, -90, 0], // the pyramid
  // Rust Docks
  [90, -88, 2], // the crane
  [64, -118, 1],
  [118, -64, 0],
  [98, -110, 1], // a stack of containers
  // Canal Market
  [80, 48, 1],
  [82, -34, 1], // the station
  [118, -14, 0],
];
const ends = [-1, 1];
// Cars parked along the inner side of the boulevard: x, z, 1 if they stand along z,
// and which of the shapes in street.js.
export const PARKED = [
  [-23.3, 130.3, 0, 2],
  [-33.9, 130.3, 0, 1],
  [-76.3, 130.3, 0, 3],
  [-81.6, 130.3, 0, 0],
  [-86.9, 130.3, 0, 2],
  [-92.2, 130.3, 0, 4],
  [-97.5, 130.3, 0, 1],
  [-102.8, 130.3, 0, 4],
  [28.6, 130.3, 0, 1],
  [33.9, 130.3, 0, 3],
  [44.5, 130.3, 0, 2],
  [55.1, 130.3, 0, 2],
  [65.7, 130.3, 0, 1],
  [71, 130.3, 0, 3],
  [81.6, 130.3, 0, 2],
  [86.9, 130.3, 0, 4],
  [92.2, 130.3, 0, 1],
  [102.8, 130.3, 0, 1],
  [108.1, 130.3, 0, 3],
  [130.3, 18, 1, 1],
  [130.3, 23.3, 1, 3],
  [130.3, 28.6, 1, 0],
  [130.3, 39.2, 1, 4],
  [130.3, 49.8, 1, 4],
  [130.3, 55.1, 1, 1],
  [130.3, 60.4, 1, 3],
  [130.3, 71, 1, 2],
  [130.3, 81.6, 1, 1],
  [130.3, 86.9, 1, 3],
  [130.3, 92.2, 1, 0],
  [130.3, 108.1, 1, 2],
  [130.3, -18, 1, 3],
  [130.3, -33.9, 1, 4],
  [130.3, -44.5, 1, 3],
  [130.3, -49.8, 1, 1],
  [130.3, -81.6, 1, 3],
  [130.3, -86.9, 1, 0],
  [130.3, -92.2, 1, 2],
  [130.3, -97.5, 1, 4],
  [130.3, -102.8, 1, 2],
  [49.8, -130.3, 0, 0],
  [60.4, -130.3, 0, 4],
  [92.2, -130.3, 0, 1],
  [-23.3, -130.3, 0, 1],
  [-33.9, -130.3, 0, 0],
  [-44.5, -130.3, 0, 4],
  [-65.7, -130.3, 0, 3],
  [-81.6, -130.3, 0, 4],
  [-97.5, -130.3, 0, 0],
  [-130.3, -18, 1, 3],
  [-130.3, -49.8, 1, 1],
  [-130.3, -55.1, 1, 3],
  [-130.3, -60.4, 1, 0],
  [-130.3, -65.7, 1, 2],
  [-130.3, -81.6, 1, 3],
  [-130.3, -92.2, 1, 2],
  [-130.3, -97.5, 1, 4],
  [-130.3, -102.8, 1, 2],
  [-130.3, -108.1, 1, 4],
  [-130.3, 28.6, 1, 4],
  [-130.3, 33.9, 1, 1],
  [-130.3, 49.8, 1, 3],
  [-130.3, 55.1, 1, 0],
  [-130.3, 60.4, 1, 2],
  [-130.3, 71, 1, 1],
  [-130.3, 81.6, 1, 0],
  [-130.3, 86.9, 1, 2],
];
export function buildOuter({ block, wedge, rail, pad }) {
  for (const [x, z, along] of PARKED) {
    const [hx, hz] = along ? [0.92, 2.2] : [2.2, 0.92];
    block(x - hx, x + hx, z - hz, z + hz, 1.42, "car");
  }
  for (const id in VENUES) block(...VENUES[id], id);
  const cable = (...p) => rail(...p, "cable");
  // -------------------------------------------------------------- Silk Lanes
  cable(73.2, 5.2, 66, 76.8, 6.4, 66);
  cable(84.2, 5, 84, 87.8, 11, 84.4);
  cable(94.2, 11, 85, 97.8, 6.4, 90);
  cable(102, 5.8, 84.2, 102, 6.2, 87.8);
  cable(88.2, 7.1, 103, 93.8, 8, 107);
  cable(74.2, 5.6, 98, 77.8, 7, 100);
  // ------------------------------------------------------------- Hanami Park
  // The hill, and on it the oldest tree of the ward.
  block(-40, -28, 84, 96, 3, "hill");
  wedge("x", -46, -40, 84, 96, 3, 1, "grass");
  wedge("x", -28, -22, 84, 96, 3, -1, "grass");
  wedge("z", -40, -28, 78, 84, 3, 1, "grass");
  wedge("z", -40, -28, 96, 102, 3, -1, "grass");
  block(-35, -33, 89, 91, 10, "trunk");
  // The skate garden: two banks that face each other.
  block(-46, -20, 104, 106, 2.2, "coping");
  wedge("z", -46, -20, 106, 110, 2.2, -1, "ramp");
  wedge("z", -46, -20, 114, 118, 2.2, 1, "ramp");
  block(-46, -20, 118, 120, 2.2, "coping");
  // The playground: a slide, a wall to climb and a seesaw.
  block(-42, -38, 65, 69, 2.8, "play");
  wedge("x", -38, -31, 66, 68, 2.8, -1, "slide");
  block(-26, -25, 63, 72, 4, "climber");
  // The pond's bridge and its pavilion.
  wedge("x", 16, 24, 89, 93, 2, 1, "arch");
  block(24, 38, 89, 93, 2, "arch", 1.5);
  wedge("x", 38, 46, 89, 93, 2, -1, "arch");
  block(28, 34, 96, 102, 1, "island");
  block(28, 34, 96, 102, 5, "pavilion", 4.4);
  for (const e of [89.15, 92.85]) rail(24.5, 2.1, e, 37.5, 2.1, e, "street2");
  for (const s of ends) rail(s * 10.6, 0.85, 74, s * 10.6, 0.85, 100, "street");
  // -------------------------------------------------------------- Candy Hill
  // The raised roof of the old gym, and two bare piers in the street before it.
  block(-94, -84, 90, 100, 13, "blocks");
  block(-92, -86, 92, 98, 16, "blocks");
  block(-106, -104, 76, 78, 7, "rainbow");
  block(-74, -72, 74, 76, 7, "rainbow");
  cable(-77.2, 8.3, 66, -72.8, 6.9, 66);
  cable(-91.8, 5.6, 67, -88.2, 8.2, 67);
  cable(-72.2, 7.6, 86, -75.8, 10, 88);
  cable(-102.2, 10.1, 100, -107.8, 8.9, 100);
  cable(-104.2, 7.8, 116, -107.8, 5.6, 116);
  rail(-100, 0.85, 79.6, -92, 0.85, 79.6, "street");
  rail(-86, 0.85, 79.6, -78, 0.85, 79.6, "street");
  // --------------------------------------------------------- Stadium Quarter
  block(-106, -80, 18, 44, 13, "dome2");
  block(-102, -84, 22, 40, 16, "dome2");
  // Two low stands beside the courts.
  for (const s of ends) {
    block(-91 + s * 13 - 1, -91 + s * 13 + 1, -46, -16, 2.6, "bleacher");
    wedge("x", -91 + s * 10 - 2, -91 + s * 10 + 2, -46, -16, 2.6, s, "bench");
    rail(-91 + s * 13, 2.7, -45, -91 + s * 13, 2.7, -17, "coping");
  }
  wedge("z", -94, -88, -34, -31, 1.4, 1, "kicker");
  wedge("z", -94, -88, -31, -28, 1.4, -1, "kicker");
  // --------------------------------------------------------------- Neon Core
  for (const [x, z, h, top] of [
    [-112.5, -69, 4, 38],
    [-91, -70, 4, 46],
    [-70, -69, 4, 30],
    [-113, -90, 4, 44],
    [-69, -92, 4, 40],
    [-113.5, -113, 4, 28],
    [-91, -112, 4, 34],
    [-70, -113, 4, 42],
  ])
    block(x - h, x + h, z - h, z + h, top, "spire");
  // Bridges of light from foot to foot.
  block(-106, -98, -116, -112, 9, "sky", 8.4);
  block(-84, -76, -74, -70, 10, "sky", 9.4);
  block(-84, -76, -110, -107, 11, "sky", 10.4);
  block(-112, -108, -84, -75, 12, "sky", 11.4);
  block(-74, -70, -107, -98, 11, "sky", 10.4);
  // A ring to skate in the plaza.
  for (const s of ends) {
    wedge("z", -95, -87, -91 + s * 5 - 2, -91 + s * 5 + 2, 1.6, -s, "ramp");
    rail(-91 + s * 6.6, 0.85, -97, -91 + s * 6.6, 0.85, -85, "street");
  }
  block(-95, -87, -94, -88, 1.6, "holo");
  // ---------------------------------------------------------- Concrete Yards
  // A ramp up the side of the car park, all the way to its top deck.
  wedge("x", -48, -20, -117, -112, 14, 1, "ramp");
  block(-20, -16, -117, -112, 14, "ledge");
  block(-20, -16, -112, -110, 14, "ledge");
  block(-46, -43, -94, -90, 16.8, "stairhead", 14);
  // The yard: a pyramid, ledges and banks.
  block(28, 34, -93, -87, 2, "yard");
  wedge("x", 23, 28, -93, -87, 2, 1, "ramp");
  wedge("x", 34, 39, -93, -87, 2, -1, "ramp");
  wedge("z", 28, 34, -98, -93, 2, 1, "ramp");
  wedge("z", 28, 34, -87, -82, 2, -1, "ramp");
  block(14, 16, -100, -80, 2.4, "yard");
  wedge("x", 16, 20, -100, -80, 2.4, -1, "ramp");
  block(48, 50, -100, -80, 2.4, "yard");
  wedge("x", 44, 48, -100, -80, 2.4, 1, "ramp");
  rail(15, 2.5, -99, 15, 2.5, -81, "coping");
  rail(49, 2.5, -99, 49, 2.5, -81, "coping");
  rail(26, 0.85, -103, 36, 0.85, -103, "street");
  rail(26, 0.85, -77, 36, 0.85, -77, "street");
  // -------------------------------------------------------------- Rust Docks
  const crate = (x0, x1, z0, z1, n) =>
    block(x0, x1, z0, z1, n * 2.8, "container");
  crate(84, 96, -68, -65.4, 1);
  crate(84, 96, -74, -71.4, 2);
  crate(84, 90, -80, -77.4, 3);
  crate(92, 98, -80, -77.4, 1);
  crate(66, 78, -88, -85.4, 2);
  crate(66, 72, -94, -91.4, 1);
  crate(66, 78, -100, -97.4, 3);
  crate(104, 116, -84, -81.4, 1);
  crate(108, 120, -90, -87.4, 2);
  crate(104, 110, -96, -93.4, 3);
  crate(112, 120, -102, -99.4, 1);
  crate(82, 94, -100, -97.4, 1);
  crate(92, 104, -112, -108, 2);
  crate(82, 88, -112, -108, 3);
  crate(82, 100, -120, -117.4, 1);
  // The crane over them.
  block(82, 100, -89.2, -86.8, 13, "gantry", 12);
  for (const x of [82.6, 99.4])
    block(x - 0.6, x + 0.6, -88.6, -87.4, 12, "pillar");
  cable(82, 8.4, -78.4, 78.2, 8.1, -76);
  cable(88, 12.6, -89.4, 88, 8.6, -107.8);
  cable(97, 12.6, -86.6, 104, 7.2, -78.2);
  rail(85, 5.7, -72.7, 95, 5.7, -72.7, "coping");
  rail(67, 8.5, -98.7, 77, 8.5, -98.7, "coping");
  // ------------------------------------------------------------ Canal Market
  for (const x of [78, 104]) {
    wedge("z", x - 2, x + 2, 24, 28, 1.2, 1, "arch");
    block(x - 2, x + 2, 28, 34, 1.2, "arch", 0.7);
    wedge("z", x - 2, x + 2, 34, 38, 1.2, -1, "arch");
  }
  for (const z of [13.4, 20.4])
    for (const x of [67, 73, 79, 85, 97, 103, 109, 115])
      block(x - 2, x + 2, z - 1.4, z + 1.4, 3.3, "stall");
  cable(74.2, 6.3, 45, 77.8, 8.4, 45);
  cable(90.2, 8.4, 45, 93.8, 5.8, 45);
  cable(73.2, 6.1, -18, 77.8, 7.2, -18);
  cable(104.2, 7.2, -20, 107.8, 8, -20);
  cable(91, 10, -41.8, 91, 7.2, -36.2);
  rail(80, 7.1, -14.15, 102, 7.1, -14.15, "coping");
  // The outer ring: jumps on the way round, and pads up to what is high.
  for (const s of ends)
    for (const e of ends) {
      wedge(
        "x",
        s * 90 - 3,
        s * 90,
        e * 125 - 2,
        e * 125 + 2,
        1.5,
        1,
        "kicker",
      );
      wedge(
        "x",
        s * 90,
        s * 90 + 3,
        e * 125 - 2,
        e * 125 + 2,
        1.5,
        -1,
        "kicker",
      );
    }
  pad(-55.5, -70, -64.4, -73.6);
  pad(56, 80, 65, 80);
  pad(-74, 53, -78, 64);
  pad(22.6, 99, 30, 99);
  pad(97, -110, 95, -88, 5.6);
}
// Where people walk: x0, x1, z0, z1, and how many of them.
export const OUTER_WALKS = [
  [60.6, 121.4, 60.3, 121.4, 6],
  [86, 95.6, 75.4, 94.4, 2],
  [-50, -47.4, 62, 121.4, 2],
  [10.4, 50, 72.6, 106.8, 5],
  [-121.4, -60.6, 60.3, 121.4, 6],
  [-105, -73.8, 80.8, 108.6, 4],
  [-121.4, -60.6, -51.4, -10.4, 5],
  [-121.4, -60.6, 10.4, 51.4, 4],
  [-121.4, -60.6, -121.4, -60.3, 6],
  [-102, -80, -103, -79.5, 3],
  [10.6, 51, -121.4, -60.3, 5],
  [-51, -10.6, -121.4, -60.3, 4],
  [60.6, 121.4, -121.4, -60.3, 3],
  [60.6, 121.4, 10.4, 22.9, 6],
  [60.6, 121.4, -51.4, -10.4, 5],
];
export const OUTER_WARDS = [
  { id: "silk", name: "Silk Lanes", at: [51, 130, 51, 130] },
  { id: "park", name: "Hanami Park", at: [-51, 51, 61, 130] },
  { id: "candy", name: "Candy Hill", at: [-130, -51, 51, 130] },
  { id: "stadium", name: "the Stadium Quarter", at: [-130, -61, -51, 51] },
  { id: "neon", name: "Neon Core", at: [-130, -51, -130, -51] },
  { id: "yards", name: "the Concrete Yards", at: [-51, 51, -130, -61] },
  { id: "docks", name: "Rust Docks", at: [51, 130, -130, -51] },
  { id: "canal", name: "the Canal Market", at: [61, 130, -51, 51] },
];
