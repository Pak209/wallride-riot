// The outer districts are in wards.js; this file has the old town in the middle
// and puts both together.
//
// Kagari Ward: the town the story starts from. Not an arena, so it is not in
// MAPS: nobody fights here. Two avenues cross on the scramble in the middle and
// a ring street runs round four quarters: Lantern Alley (+x, +z), Shrine Hill
// (-x, +z), the Electric Block (-x, -z) and Bathhouse Row (+x, -z). The old
// railway deck crosses the south. The avenues go on through an arch into the
// outer wards, and each ends there at the gate of an arena.
//
// Roofs step up from one to the next, and every alley is narrow enough to kick
// from wall to wall: what is hidden up there is reached by riding.

import {
  OUTER,
  VENUES,
  OUTER_PLACES,
  OUTER_CAPSULES,
  OUTER_WALKS,
  OUTER_WARDS,
  buildOuter,
} from "./wards.js";
import { DISTRICTS } from "./districts/index.js";
import { buildSkyloop } from "./skyloop.js";
import { SPIRES, buildSpires, topOf } from "./spires.js";
import { buildThings } from "./things.js";
export { VENUES, DISTRICTS, SPIRES };
const all = (what) => DISTRICTS.flatMap((d) => d[what]);

// [x0, x1, z0, z1, top, style, front, shop]. `front` lists the faces with a shop
// front: n +z, s -z, w +x, e -x. `shop` picks what is painted there.
export const BUILDINGS = [
  // Lantern Alley
  [11, 21, 11, 22, 9, "tile", "se", "arcade"],
  [11, 21, 26, 36, 6.4, "wood", "en", "noodle"],
  [11, 21, 40, 49, 8.4, "tile", "en", "books"],
  [25, 34, 11, 19, 6.2, "wood", "sn", "izakaya"],
  [25, 34, 23, 31, 5.2, "wood", "snw", "sake"],
  [25, 34, 35, 49, 7.2, "plaster", "sn", "izakaya"],
  [38, 49, 11, 24, 10.5, "glass", "sw", "cafe"],
  [38, 49, 28, 37, 5.6, "metal", "w", "wars"],
  [38, 49, 41, 49, 12, "tile", "nw", "books"],
  // Shrine Hill
  [-20, -11, 11, 21, 6.8, "plaster", "sw", "flower"],
  [-20, -11, 25, 30, 4.8, "wood", "w", "tea"],
  [-49, -41, 11, 18, 4.6, "wood", "s", "dojo"],
  // Electric Block
  [-24, -11, -22, -11, 14, "glass", "nw", "electric"],
  [-38, -28, -22, -11, 10, "tile", "n", "boutique"],
  [-49, -42, -22, -11, 7, "plaster", "ne", "cups"],
  [-24, -11, -49, -35, 11.5, "tile", "ws", "garage"],
  [-36, -28, -49, -35, 16, "glass", "s", "electric"],
  [-49, -40, -49, -35, 8.5, "metal", "se", "records"],
  // Bathhouse Row
  [11, 23, -22, -12, 4.2, "plaster", "ne", "konbini"],
  [27, 36, -22, -11, 6.2, "tile", "n", "wheels"],
  [40, 49, -22, -11, 8, "plaster", "nw", "flower"],
  [11, 20, -49, -36, 6.6, "wood", "es", "bath"],
  [24, 32, -45, -36, 4.8, "wood", "s", "tea"],
  [36, 49, -49, -36, 9.2, "plaster", "ws", "laundry"],
  ...OUTER,
  ...all("buildings"),
];
// Drawn like houses, but too high to climb.
export const TOWERS = all("towers");

// Doors one can walk up to. `act` is what the game opens; `at` is where to
// stand, `face` the way the door looks.
export const PLACES = [
  {
    id: "shrine",
    act: "arena",
    name: "Cloud shrine gate",
    at: [0, 118],
    face: "s",
  },
  {
    id: "district",
    act: "arena",
    name: "Night district gate",
    at: [0, -118],
    face: "n",
  },
  {
    id: "harbor",
    act: "arena",
    name: "Iron harbor gate",
    at: [118, 0],
    face: "e",
  },
  {
    id: "drain",
    act: "arena",
    name: "Storm drain gate",
    at: [-118, 0],
    face: "w",
  },
  {
    id: "garage",
    act: "story",
    name: "Dez's garage",
    at: [-9.4, -42],
    face: "w",
  },
  {
    id: "wars",
    act: "wars",
    name: "Coil Duels den",
    at: [50.6, 32.5],
    face: "w",
  },
  {
    id: "cups",
    act: "cups",
    name: "Cup hall",
    at: [-45.5, -9.4],
    face: "n",
  },
  {
    id: "dojo",
    act: "course",
    name: "Training hall",
    at: [-45, 9.4],
    face: "s",
  },
  {
    id: "yard",
    act: "practice",
    name: "Practice yard",
    at: [-37.6, 9.4],
    face: "s",
  },
  {
    id: "arcade",
    act: "friends",
    name: "Friends' arcade",
    at: [16, 9.4],
    face: "s",
  },
  {
    id: "wheels",
    act: "workshop",
    name: "Coil workshop",
    at: [31.5, -9.4],
    face: "n",
  },
  {
    id: "konbini",
    act: "shop",
    name: "All-night store",
    at: [17, -10.4],
    face: "n",
  },
  {
    id: "boutique",
    act: "loadout",
    name: "Boutique",
    at: [-33, -9.4],
    face: "n",
  },
  {
    id: "pagoda",
    act: "skills",
    name: "Pagoda of forms",
    at: [-9.4, 38],
    face: "w",
  },
  {
    id: "noodle",
    act: "noodle",
    name: "Lantern noodles",
    at: [9.4, 31],
    face: "e",
  },
  {
    id: "vend1",
    act: "vend",
    name: "Drinks machine",
    at: [22.6, -10.25],
    face: "n",
  },
  {
    id: "vend2",
    act: "vend",
    name: "Drinks machine",
    at: [-21.6, 9.25],
    face: "s",
  },
  {
    id: "vend3",
    act: "vend",
    name: "Drinks machine",
    at: [-25.6, -46],
    face: "w",
  },
  {
    id: "vend4",
    act: "vend",
    name: "Drinks machine",
    at: [35.95, 46],
    face: "e",
  },
  {
    id: "jam",
    act: "jam",
    name: "Skate garden",
    at: [-33, 112],
    face: "e",
  },
  ...OUTER_PLACES,
  ...all("places"),
];

// The corners on which the three of each crew can be met: x, z.
export const CORNERS = {
  district: [
    [-51, -25],
    [-31, -53],
    [-88, -84],
  ],
  parking: [
    [-1, -96],
    [21, -94],
    [-2, -228],
  ],
  drain: [
    [57, 91],
    [91, 93],
    [-226, -252],
  ],
  metro: [
    [73, 1],
    [95, -1],
    [115, 2],
  ],
  shrine: [
    [-27, 20],
    [-1, 95],
    [174, 238],
  ],
  playhouse: [
    [-96, 79],
    [-104, 107],
    [-228, -2],
  ],
  dome: [
    [0, 248],
    [-2, 270],
    [-246, 228],
  ],
  harbor: [
    [91, -90],
    [115, -94],
    [240, -250],
  ],
};
// Where the crews of the upper tiers are at home: x, z and how high, and
// x and z of the street below. The second tier
// is on roofs that a beginner's wall ride does not reach, the third on terraces of
// the spires.
export const HIDEOUTS = {
  metro: [115, 45, 9, 121, 45],
  shrine: [156.5, 249, 9, 163.5, 249],
  playhouse: [-67.5, 115, 9.2, -61.5, 115],
  dome: [19.4, 168, 30, 16.5, 168.6],
  harbor: [81.8, 210, 52, 73.5, 213.4],
};
// The drinks machines stand in pairs, their backs against the wall: `at` is in
// front of them, this much from their middle.
const BACK = { vend1: 1.35, vend2: 1.35, vend3: 1.95, vend4: 1.6 };
export const MACHINES = PLACES.filter((q) => q.act === "vend").map((q) => {
  const [ox, oz] = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[q.face],
    d = (BACK[q.id] ?? 1.45) - 0.12;
  return { x: q.at[0] - ox * d, z: q.at[1] - oz * d, ox, oz };
});
// Hidden capsules: x, z, grade 0 to 2 (3: rare), and a height for those that are not on
// the topmost surface there. Their number is what a save remembers, so new ones
// go at the end.
export const CAPSULES = [
  // Lantern Alley
  [13, 20, 1],
  [19, 28, 0],
  [12.5, 47, 1],
  [32.5, 12.5, 0],
  [26.5, 29.5, 0],
  [32.5, 47.5, 1],
  [47.5, 22.5, 2],
  [47, 29.5, 0],
  [47.5, 47.5, 2],
  [23, 24, 0], // in the alley's crossing
  // Shrine Hill
  [-18.5, 12.5, 1],
  [-12.5, 28.5, 0],
  [-47.5, 16.5, 0],
  [-33, 43, 1], // the ridge of the shrine
  [-44.5, 45.5, 0], // behind it
  [-15.5, 38, 2], // the top of the pagoda
  // Electric Block
  [-12.5, -20.5, 2],
  [-36.5, -20.5, 1],
  [-47.5, -12.5, 1],
  [-22.5, -47.5, 1],
  [-34.5, -47.5, 2],
  [-47.5, -47.5, 1],
  // Bathhouse Row
  [12.5, -20.5, 0],
  [34.5, -20.5, 0],
  [47.5, -12.5, 1],
  [12.5, -47.5, 1],
  [30.5, -37.5, 0],
  [47.5, -47.5, 1],
  // The railway
  [36, -28.5, 0],
  [0, -29.7, 0, 0], // under the deck, in the middle of the avenue
  ...OUTER_CAPSULES,
  ...all("capsules"),
  // The rare ones, each on top of a spire.
  ...SPIRES.map((s) => {
    const [x, z, y] = topOf(s);
    return [x, z, 3, y];
  }),
];

// Where friends stand, and the streets the one who never stands still skates.
export const FRIENDS = [
  [-6, 14.5],
  [14, -31.8],
  [-30, 25, 2.4],
];
// And where the others are whom one has yet to find: one in each quarter further out.
export const HAUNTS = [
  [-62, -56],
  [69, 58],
  [84, -61],
  [-73, 58],
];
export const LOOP = [
  [0, 0],
  [55, 4],
  [55, 55],
  [4, 54],
  [-55, 55],
  [-55, -4],
  [-55, -55],
  [0, -54],
  [55, -55],
  [4, -4],
];
const { max } = Math;
export default {
  id: "town",
  name: "Kagari Ward",
  text: "Shops, friends and places to fight",
  limit: 360,
  plan: 136, // half the side of the picture of the old wards' ground
  hole: 62, // half the side of the old town, whose ground is drawn finer
  wallTop: 7,
  spawns: [[0, -14], ...FRIENDS],
  stage: [40, -46, 3.14],
  build({ block, wedge, rail, pad, thing }) {
    for (const [x0, x1, z0, z1, top] of [...BUILDINGS, ...TOWERS])
      block(x0, x1, z0, z1, top, "house");

    // Shrine Hill: a stone terrace with the hall on it, and stairs up from the
    // avenue that are smooth to skate.
    block(-47, -23, 24, 47, 2.4, "terrace");
    wedge("z", -37, -29, 15, 24, 2.4, 1, "stairs");
    block(-40, -26, 36, 45.5, 7.6, "shrine");
    block(-38.4, -37.8, 13, 13.6, 6.4, "red");
    block(-28.2, -27.6, 13, 13.6, 6.4, "red");
    block(-39.6, -26.4, 12.9, 13.7, 7.1, "torii", 6.4);
    // The pagoda: three storeys, each a ledge for the next.
    block(-20, -11, 33.5, 42.5, 5.2, "pagoda");
    block(-18.9, -12.1, 34.6, 41.4, 9.8, "pagoda");
    block(-17.8, -13.2, 35.7, 40.3, 14.4, "pagoda");

    // The railway deck, a ramp at both ends.
    block(-38, 38, -31, -26, 6, "deck", 5.3);
    for (const s of [-1, 1]) {
      block(s * 38.75 - 0.75, s * 38.75 + 0.75, -31, -26, 6, "abutment");
      for (const x of [9.6, 25])
        block(s * x - 0.6, s * x + 0.6, -29.1, -27.9, 5.3, "pillar");
    }
    wedge("x", 39.5, 51.5, -31, -26, 6, -1, "ramp");
    wedge("x", -51.5, -39.5, -31, -26, 6, 1, "ramp");

    // Arches where the avenues leave the old town, and the gates of the arenas
    // at their ends.
    for (const s of [-1, 1])
      for (const d of [57, 118]) {
        for (const e of [-1, 1]) {
          block(
            e * 6.4 - 0.4,
            e * 6.4 + 0.4,
            s * d - 0.4,
            s * d + 0.4,
            7.4,
            "gate",
          );
          block(
            s * d - 0.4,
            s * d + 0.4,
            e * 6.4 - 0.4,
            e * 6.4 + 0.4,
            7.4,
            "gate",
          );
        }
        block(-7.4, 7.4, s * d - 0.5, s * d + 0.5, 8.4, "lintel", 7.4);
        block(s * d - 0.5, s * d + 0.5, -7.4, 7.4, 8.4, "lintel", 7.4);
      }

    // Billboards on the roofs are walls to ride up there.
    block(39, 48, 17, 17.5, 15, "screen", 10.5);
    block(-23, -12, -17, -16.5, 18.5, "screen", 14);
    block(-48, -41, -42.2, -41.7, 12.5, "screen", 8.5);
    // Tanks and stair heads: steps to what is higher.
    block(12, 16, 12, 15, 11, "stairhead", 9);
    block(39.5, 42.5, 42, 45, 14.4, "stairhead", 12);
    block(-22.5, -19.5, -38.5, -35.8, 13.8, "stairhead", 11.5);
    block(44.5, 48, -41, -38, 11.6, "stairhead", 9.2);
    // The bathhouse chimney.
    block(18, 19.4, -38, -36.6, 15, "chimney", 6.6);

    // Low things on the streets: a bus shelter, planters round the scramble.
    block(-29, -23, 9.4, 11, 3.5, "shelter", 3.3);
    for (const s of [-1, 1])
      wedge("x", s * 30 - 3, s * 30, 53.5, 57.5, 1.5, 1, "kicker");
    for (const s of [-1, 1])
      wedge("x", s * 30, s * 30 + 3, 53.5, 57.5, 1.5, -1, "kicker");

    for (const { x, z, ox } of MACHINES) {
      const [hx, hz] = ox ? [0.48, 1.54] : [1.54, 0.48];
      block(x - hx, x + hx, z - hz, z + hz, 2.65, "vend");
    }

    // Parked vans, to hop onto.
    const van = (x, z, along) =>
      block(
        x - (along ? 1.2 : 2.8),
        x + (along ? 1.2 : 2.8),
        z - (along ? 2.8 : 1.2),
        z + (along ? 2.8 : 1.2),
        2.8,
        "van",
      );
    van(52.4, 21, true);
    van(-52.4, -39, true);
    van(-52.4, -15, true);
    van(16, 52.4, false);
    van(-33, 52.4, false);
    van(28, -52.6, false);

    // ----------------------------------------------------------- to grind on
    for (const z of [-30.85, -26.15])
      rail(-37.5, 6.1, z, 37.5, 6.1, z, "coping");
    for (const s of [-1, 1]) {
      rail(s * 8.3, 0.85, 12.5, s * 8.3, 0.85, 25, "street");
      rail(s * 8.3, 0.85, -24, s * 8.3, 0.85, -12.5, "street");
      rail(s * 24, 0.85, 8.3, s * 38, 0.85, 8.3, "street");
      rail(s * 24, 0.85, -8.3, s * 38, 0.85, -8.3, "street");
    }
    // Cables from roof to roof.
    const cable = (...p) => rail(...p, "cable");
    cable(21.2, 9.1, 16, 38, 10.6, 16.5 - 0.3);
    cable(29.5, 6.3, 19.2, 29.5, 5.4, 22.9);
    cable(16, 8.5, 39.8, 16, 6.6, 36.2);
    cable(34.2, 7.3, 43, 37.8, 12.1, 43.2);
    cable(43.5, 10.6, 24.2, 43.5, 5.8, 27.8);
    cable(10.8, 9.1, 15, -10.8, 7, 15);
    cable(-24.2, 14.1, -14, -27.8, 10.2, -14);
    cable(-38.2, 10.1, -16, -41.8, 7.2, -16);
    cable(-17, 14.1, -22.2, -17, 6.3, -26);
    cable(-24.2, 11.6, -42, -27.8, 16.1, -42);
    cable(-10.8, 11.6, -40, 10.8, 6.8, -40);
    cable(20.2, 6.7, -42, 23.8, 5, -42);
    cable(32.2, 4.9, -40, 35.8, 9.3, -40);
    cable(23.2, 4.4, -17, 26.8, 6.3, -17);
    cable(36.2, 6.3, -14, 39.8, 8.1, -14);
    // One launch pad, up onto the railway.
    pad(5.2, -20.5, 5.2, -28.5);
    buildOuter({ block, wedge, rail, pad });
    buildSkyloop({ block, wedge, rail, pad });
    for (const d of DISTRICTS) d.build({ block, wedge, rail, pad });
    buildSpires({ block, rail });
    buildThings({ block, rail, thing });
  },
  tags: [],
  loot: [],
  gates: [],
  props: [],
};
// Where people walk, on pavements: x0, x1, z0, z1, and how many of them.
export const WALKS = [
  [9.8, 50.2, 9.9, 50.2, 5],
  [-50.2, -9.8, 8.8, 50.2, 5],
  [-50.2, -9.8, -24.4, -9.9, 5],
  [9.8, 50.2, -24.4, -9.9, 5],
  [-50.2, -9.8, -50.2, -33, 5],
  [9.8, 50.2, -50.2, -33, 5],
  [22.4, 36.6, 21.8, 34, 3],
  ...OUTER_WALKS,
  ...all("walks"),
];
// What each part of town is called. The first that holds a place names it.
export const WARDS = [
  { id: "railway", name: "the railway", at: [-52, 52, -31.5, -25.5] },
  { id: "lantern", name: "Lantern Alley", at: [0, 61, 0, 61] },
  { id: "hill", name: "Shrine Hill", at: [-61, 0, 0, 61] },
  { id: "electric", name: "the Electric Block", at: [-61, 0, -61, 0] },
  { id: "baths", name: "Bathhouse Row", at: [0, 61, -61, 0] },
  ...OUTER_WARDS,
  ...DISTRICTS.map(({ id, name, at }) => ({ id, name, at })),
  { id: "boulevard", name: "the boulevard", at: [-360, 360, -360, 360] },
];
export const wardAt = (x, z) =>
  WARDS.find(
    ({ at: [x0, x1, z0, z1] }) => x >= x0 && x <= x1 && z >= z0 && z <= z1,
  );
// The highest thing there is over a capsule's place, or the height it names.
export const capsuleAt = ([x, z, grade, y], ground) => ({
  x,
  z,
  grade,
  y: y ?? max(0, ground(x, z, 99)),
});
