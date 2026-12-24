// Storm drain: a dry flood canal at sunrise. The canal is one long half-pipe,
// so speed from its floor turns into air above the streets on both sides.
// Round the old basin runs a ring road, and past it four places: the dam in
// the north, the pump works in the west, the viaduct in the south and
// warehouse row in the east. Each corner is a landmark.
import { abs, clamp } from "../core/math.js";
export const FLOOR = 11, // half width of the canal floor
  LIP = 19, // where the sides reach street level
  STREET = 4;
const smooth = (t) => t * t * (3 - 2 * t);
export default {
  id: "drain",
  name: "Storm drain",
  text: "A giant half-pipe between two streets",
  wallTop: 13,
  terrain: (x) =>
    STREET * smooth(clamp((abs(x) - FLOOR) / (LIP - FLOOR), 0, 1)),
  // Where the floor mesh needs vertices to follow the curve.
  grid: [0, 11, 12, 13, 14, 15, 16, 17, 18, 19, 30],
  spawns: [
    [0, -13],
    [-8, 8],
    [8, 9],
    [0, 14],
  ],
  stage: [32, 31, 2.75],
  build({ block, wedge, rail, pad }) {
    // Two bridges join the streets. Their ends stand on the canal sides.
    for (const s of [-1, 1]) {
      block(-14, 14, s * 20 - 2.5, s * 20 + 2.5, 4.2, "overpass", 3.6);
      for (const e of [-1, 1])
        block(
          e * 16.5 - 2.5,
          e * 16.5 + 2.5,
          s * 20 - 2.5,
          s * 20 + 2.5,
          4.2,
          "pier",
        );
      block(-0.6, 0.6, s * 20 - 0.6, s * 20 + 0.6, 3.6, "pillar");
    }
    // A funbox in the middle of the canal.
    wedge("x", -7, -2, -4, 4, 1.8, 1, "ramp");
    block(-2, 2, -4, 4, 1.8, "deck");
    wedge("x", 2, 7, -4, 4, 1.8, -1, "ramp");
    // Ride walls on both streets, each facing a building.
    for (const s of [-1, 1])
      block(s * 25 - 0.5, s * 25 + 0.5, -11, 11, 9, "slab");
    block(-41, -30, -8, 10, 10, "building");
    block(-41, -29, 24, 39, 12, "building");
    block(-38, -26, -38, -25, 8.5, "building");
    block(30, 41, -10, 8, 11, "building");
    block(27, 40, -39, -26, 13, "building");
    block(26, 38, 25, 37, 8, "building");
    // The pump house closes the north end; low blocks fill the south.
    block(-6, 6, 33, 41, 9, "tower");
    block(-3, 3, 36, 41, 14, "tower");
    block(-9, -3, -38, -32, 5, "building");
    block(3, 9, -36, -28, 7.5, "building");

    for (const s of [-1, 1]) {
      rail(s * 19.6, 4.7, -16, s * 19.6, 4.7, 16, "street");
      rail(s * 25, 9.1, -11, s * 25, 9.1, 11, "coping");
      rail(s * 2.8, 14.1, 36.8, s * 24.8, 9.4, 12, "cable");
      rail(-7, 0.85, s * 6.5, 7, 0.85, s * 6.5, "street");
      for (const e of [-2.35, 2.35])
        rail(-19, 4.3, s * 20 + e, 19, 4.3, s * 20 + e, "coping");
      rail(s * 2.85, 14.1, 37.2, s * 2.85, 14.1, 40.6, "coping");
    }
    rail(-25, 9.1, -11, -27, 8.6, -25, "line");
    rail(30.6, 13.1, -26.2, 31, 11.1, -10, "line");
    rail(31, 11.1, 8, 27, 8.1, 25, "line");
    rail(-31, 12.1, 24, -31, 10.1, 10, "line");
    rail(27.2, 13.1, -30, 8.6, 7.6, -32, "cable");
    rail(-26.2, 8.6, -33, -9, 5.2, -35, "cable");
    rail(-29.15, 12.1, 25, -29.15, 12.1, 38, "coping");
    rail(26.15, 8.1, 26, 26.15, 8.1, 36, "coping");
    rail(-30.15, 10.1, -7, -30.15, 10.1, 9, "coping");
    rail(30.15, 11.1, -9, 30.15, 11.1, 7, "coping");
    rail(-26.15, 8.6, -37, -26.15, 8.6, -26, "coping");
    rail(27.15, 13.1, -38, 27.15, 13.1, -27, "coping");

    pad(8, 11, 10, 20);
    pad(-8, -11, -10, -20);
    pad(0, 26.5, 0, 34.6);
    pad(6, -23.8, 6, -31);
    pad(5, 34, 0.8, 36.9, 9);
    pad(-23, 18, -32, 28, 4);
    pad(23, 18, 30, 28.5, 4);
    pad(-22.5, -20, -29, -29, 4);
    pad(22.5, -19, 30, -29, 4);
    pad(-27.6, 13, -34, 5, 4);
    pad(27.6, -13, 34, -5, 4);

    // ------------------------------------------------ north: the dam
    // A crest you can skate across, over three sluices with raised gates.
    block(-14, 14, 52.5, 57.5, 8, "overpass", 7.2);
    for (const s of [-1, 1]) {
      block(s * 19 - 5, s * 19 + 5, 52.5, 58.5, 8, "tower");
      block(s * 5 - 1, s * 5 + 1, 52.6, 57.4, 7.2, "pier");
    }
    block(-14, -6, 54.6, 55.4, 7.2, "gantry", 4.6);
    block(-4, 4, 54.6, 55.4, 7.2, "gantry", 3.2);
    block(6, 14, 54.6, 55.4, 7.2, "gantry", 5.2);
    block(-24, -19, 55, 58.5, 12, "tower");
    block(-41, -29, 51, 61, 11, "hall");
    block(29, 41, 50.5, 61.5, 10, "building");
    // North-west: a crane, whose jib reaches from the corner to the dam.
    block(50.5, 61.5, 50.5, 61.5, 8, "building");
    block(54, 58, 54, 58, 16, "tower");
    block(25, 61.5, 54.4, 57.6, 17, "gantry", 16);
    // North-east: a stepped tower, the highest place in the arena.
    block(-61.5, -50.5, 50.5, 61.5, 9, "building");
    block(-60.5, -52.4, 52, 60.5, 14, "tower");
    block(-59.5, -55, 55, 59.5, 19, "tower");
    rail(-23.5, 8.1, 52.65, 23.5, 8.1, 52.65, "coping");
    rail(-14, 8.1, 57.35, 14, 8.1, 57.35, "coping");
    rail(-24.6, 8.4, 52.65, -29.2, 11.1, 51.2, "line");
    rail(24.6, 8.4, 52.65, 29.2, 10.1, 50.7, "line");
    rail(-30, 11.1, 51.15, -40.6, 11.1, 51.15, "coping");
    rail(30, 10.1, 50.65, 40.6, 10.1, 50.65, "coping");
    rail(26, 17.1, 54.55, 38, 17.1, 54.55, "coping");
    rail(39.2, 17, 54, 50.9, 12.2, 26, "cable");
    rail(25.2, 17.1, 54.6, 3.2, 14.2, 41.2, "cable");
    rail(-54.6, 19.2, 56.6, -24.5, 12.3, 56.8, "cable");
    rail(0, 13.7, 44.4, 0, 8.4, 52, "cable");
    rail(-41.2, 12.2, 38.8, -52.2, 14.2, 51.9, "cable");
    rail(37, 8.1, 37.2, 37, 10.2, 50.3, "line");
    // Pads for the outer roofs stand on the inner pavement and throw across
    // the ring road, so the road itself stays clear.
    for (const s of [-1, 1]) pad(s * 5, 49.7, s * 6, 55.2);
    pad(-32, 40.8, -34, 54.5, 4);
    pad(32, 40.7, 35, 54, 4);
    pad(39.4, 60, 31.5, 56.2, 10);

    // ------------------------------------------------ west: the pump works
    // Long ride walls by the road, an alley, and the works behind it.
    block(50.5, 51.5, -22, -1, 12, "slab");
    block(50.5, 51.5, 3, 24, 12, "slab");
    block(55, 61.5, -7, 11, 14, "tower");
    block(55, 61.5, 11, 25, 9, "building");
    block(55, 61.5, -24, -7, 10.5, "hall");
    block(51, 61.5, 30, 43, 7.5, "building");
    block(51, 61.5, -43, -29, 8.5, "building");
    rail(51, 12.1, -22, 51, 12.1, 24, "coping");
    rail(51, 11.7, 25.4, 51.15, 7.7, 34, "line");
    rail(51.15, 7.6, 35, 51.15, 7.6, 42.5, "coping");
    rail(51, 11.8, -23.4, 51.15, 8.7, -31, "line");
    rail(51.15, 8.6, -32, 51.15, 8.6, -42.5, "coping");
    rail(41.2, 11.2, -7, 54.8, 14.2, 1, "cable");
    pad(41.4, -34, 55.5, -35, 4);
    pad(41, 33, 56, 36.5, 4);
    pad(58, 21, 58, 7, 9);
    // Kickers in the ring road, ridden from both sides.
    for (const [x, z] of [
      [44.8, 26],
      [-44.8, -22],
    ]) {
      wedge("z", x - 1.7, x + 1.7, z - 10, z, 5.8, 1, "ramp");
      wedge("z", x - 1.7, x + 1.7, z, z + 10, 5.8, -1, "ramp");
    }

    // ------------------------------------------------ south: the viaduct
    // A piece of motorway high over streets and canal, with a ramp up from
    // the south-west corner. It ends on the roof of the depot.
    block(-50.5, 42.8, -61, -56, 9, "overpass", 8.2);
    for (const x of [-32, -13, 13, 32])
      block(x - 0.8, x + 0.8, -59.3, -57.7, 8.2, "pillar");
    // The end pier is as high as the deck, so a wallride up it comes out on top.
    block(42.8, 44, -61, -56, 9, "pier");
    wedge("x", 44, 61.5, -61, -56, 9, -1, "ramp");
    block(-61.5, -50.5, -61.5, -50.5, 9, "building");
    block(-61.5, -55, -56, -50.5, 13.5, "tower");
    block(51, 61.5, -56, -50, 10.5, "building");
    block(55.5, 61, -55, -50.5, 17, "tower");
    block(23, 37, -56, -50.5, 6.6, "building");
    block(-39, -25, -56, -50.5, 7.6, "building");
    // The island in the canal, below it.
    wedge("z", -3.5, 3.5, -55, -50.4, 1.9, -1, "ramp");
    block(-3.5, 3.5, -58.2, -55, 1.9, "deck");
    wedge("z", -3.5, 3.5, -62.4, -58.2, 1.9, 1, "ramp");
    rail(-50, 9.1, -56.15, 43.5, 9.1, -56.15, "coping");
    rail(-50, 9.1, -60.85, 43.5, 9.1, -60.85, "coping");
    rail(55.1, 17.2, -53.6, 30, 9.5, -57.6, "cable");
    rail(35, 13.2, -39.2, 33, 9.4, -55.6, "cable");
    rail(-33, 8.7, -38.2, -34, 9.3, -55.6, "cable");
    rail(-5.6, 5.2, -38.2, -5.6, 9.3, -55.6, "line");
    for (const s of [-1, 1])
      rail(s * 5.4, 0.85, -51, s * 5.4, 0.85, -61, "street");
    pad(8.5, -50.8, 8.5, -58.2);
    pad(-44, -52, -44, -58.5, 4);
    pad(42, -52, 40, -58.5, 4);

    // ------------------------------------------------ east: warehouse row
    // Four roofs in a row, and one rail that runs along all of them.
    block(-61.5, -51, 26, 43, 10, "hall");
    block(-61.5, -51, 6, 22, 12, "building");
    block(-61.5, -56, 9, 19, 16, "tower");
    block(-61.5, -51, -14, 2, 9, "hall");
    block(-61.5, -51, -34, -18, 11, "building");
    // The loading ramp carries the south road on over the roofs.
    wedge("z", -56, -51, -53.6, -34, 11, 1, "ramp");
    const x = -51.15;
    rail(x, 10.1, 42.5, x, 10.1, 27, "coping");
    rail(x, 10.2, 26, x, 12.1, 22, "line");
    rail(x, 12.1, 21.5, x, 12.1, 6.5, "coping");
    rail(x, 12, 5.8, x, 9.2, 1.8, "line");
    rail(x, 9.1, 1.2, x, 9.1, -13.5, "coping");
    rail(x, 9.2, -14.2, x, 11.1, -18, "line");
    rail(x, 11.1, -18.6, x, 11.1, -33.4, "coping");
    rail(x, 11, -34.3, x, 9.2, -50.2, "cable");
    rail(-41.2, 10.2, 5, -50.8, 12.2, 11, "cable");
    pad(-42.4, -6, -55, -6, 4);
    pad(-41, 19.6, -54.6, 20.6, 4);
    pad(-42.4, 34, -55, 34.5, 4);
    pad(-49.2, 30, -37.5, 30, 4);
  },
  tags: [
    [-25, 7.1, 0, "wall"],
    [25, 7.1, 0, "wall"],
    [0, 14, 38.6, "roof"],
    [-35, 12, 32, "roof"],
    [58, 14, 1, "roof"],
    [33, 13, -33, "roof"],
    [0, 9, -58.5, "roof"],
  ],
  loot: [
    [3.2, -7, "BAT", 0],
    [0, 9, "BOOMERANG", 0],
    [-9.5, 0, "weapon", 0],
    [9.5, 0, "weapon", 0],
    [-6, -26, "item", 0],
    [7, 26, "item", 0],
    [-9, 36, "weapon", 0],
    [9, 38, "item", 0],
    [-22, 0, "item", 1],
    [22, 0, "weapon", 1],
    [-22, 12, "weapon", 1],
    [22, -12, "item", 1],
    [0, 0, "item", 1],
    [-6, 20, "item", 1],
    [6, -20, "weapon", 1],
    [-23, 32, "item", 1],
    [22, 32, "weapon", 1],
    [-22, -34, "weapon", 1],
    [23, -30, "item", 1],
    [-35, -4, "weapon", 2],
    [-36, 7, "item", 2],
    [36, 5, "weapon", 2],
    [35, -7, "item", 2],
    [-30, -35, "item", 2],
    [-34, -28, "weapon", 2],
    [28, 35, "item", 2],
    [35, 27, "weapon", 2],
    [4.6, 39, "item", 2],
    [-4.6, 39, "weapon", 2],
    [6, -34, "weapon", 2],
    [-33, 37, "weapon", 3],
    [-38, 27, "item", 3],
    [30, -36.5, "item", 3],
    [37.5, -29, "weapon", 3],
    [0, 37.2, "weapon", 4],
    // The rim.
    [0, 50, "item", 0],
    [0, 60, "weapon", 1],
    [19, 57, "item", 2],
    [-36, 58, "weapon", 2],
    [38, 58, "item", 2],
    [58, 56, "weapon", 4],
    [-57, 57, "item", 4],
    [53, 0, "item", 1],
    [58, 18, "weapon", 2],
    [58, -16, "item", 3],
    [57, -39, "weapon", 2],
    [58, -53, "item", 4],
    [0, -55.4, "weapon", 1],
    [-20, -58.5, "item", 2],
    [-58, -53, "weapon", 3],
    [-57, -30, "item", 2],
    [-58.5, 14, "weapon", 3],
    [-57, 39, "item", 2],
  ],
  // The grand tour: out over the dam, round the rim and home again.
  gates: [
    [0, 2.8, 0],
    [10, 5.4, 20],
    [-9, 1.6, 36],
    [-17, 9.4, 55],
    [17, 9.4, 55],
    [36, 11.4, 53],
    [46, 5.6, 43],
    [44.8, 7.4, 26],
    [47, 5.8, 2],
    [47.6, 5.8, -20],
    [52.6, 10, -37],
    [50, 7.4, -58.5],
    [24, 10.4, -58.5],
    [-2, 10.4, -58.5],
    [-28, 10.4, -58.5],
    // Along the warehouses, within reach of the roofs and of the long rail.
    [-52.4, 10.4, -53],
    [-52.8, 13.4, -26],
    [-52.8, 10.6, -6],
    [-52.4, 15.4, 14.5],
    [-52.8, 11.4, 34],
    [-51.4, 10.4, 52],
    [-24, 5.6, 17],
  ],
  // Looks only: [kind, x, z] on whatever is there.
  props: [
    // Lamps stand in the alleys, out of the road and the ride walls' lines.
    ["lamp", -28.2, 53.5],
    ["lamp", 28.2, 53.5],
    ["lamp", 52.4, 29.2],
    ["lamp", 52.4, -28.2],
    ["lamp", 52.4, 43.8],
    ["lamp", 37.8, -51.5],
    ["lamp", -39.8, -51.5],
    ["lamp", -49.7, -52.5],
    ["lamp", -52.4, -17.2],
    ["lamp", -52.4, 5.2],
    ["lamp", -52.4, 25.2],
    ["lamp", -52.4, 43.8],
    ["vent", -31, 59],
    ["vent", -39, 59.2],
    ["vent", 30.3, 60.2],
    ["vent", 60, 23],
    ["vent", 60, 14],
    ["vent", 60, -22],
    ["vent", 60, 40],
    ["vent", 60, -31],
    ["vent", -60, -20],
    ["vent", -60, -32.4],
    ["vent", -60, -12],
    ["vent", -60, 28],
    ["vent", 25, -51.5],
    ["vent", -37, -51.5],
    ["tank", 59, 33],
    ["tank", 59, -9.5],
    ["tank", -59, 0],
    ["tank", -59.3, 40.6],
    ["mast", -58.8, 58.8],
    ["mast", 60.5, 57],
    ["mast", 60, -51.2],
    ["mast", -60.8, -51.2],
    ["mast", -61, 18.4],
    ["mast", -23.4, 58],
  ],
};
