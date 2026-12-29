// The lab's own arena: a flat floor, with one of everything else in a lane of
// its own. Lanes run along +z. Seen by somebody looking that way, +x is left.
export const LANE = {
  flat: 0, // nothing for 60 m either way
  ramp: 20, // 6 m long, 2 m high, and open behind
  hill: 28, // up 12 m, a deck, down 12 m
  kerb: -20, // a step of 18 cm
  wallLeft: 35.4, // a long wall on the skater's left
  wallRight: 38.6, // and the same one on the right
  vault: 50, // a block 3 m high to go up and over
  drop1: -28,
  drop3: -36,
  drop5: -62,
  drop8: -44,
  rail: -53,
  pad: 62, // a plate that throws whoever rolls over it, 14 m far
};
export const EDGE = 0; // z at which ramps begin and drops end
export const STAGE = {
  id: "lab",
  name: "Motion lab",
  text: "",
  wallTop: 9,
  spawns: [
    [0, -50],
    [3, -50],
    [6, -50],
    [9, -50],
  ],
  stage: [0, 0, 0],
  build({ block, wedge, rail, pad }) {
    wedge("z", 17, 23, 0, 6, 2, 1, "ramp");
    wedge("z", 25, 31, 0, 12, 3, 1, "ramp");
    block(25, 31, 12, 20, 3, "deck");
    wedge("z", 25, 31, 20, 32, 3, -1, "ramp");
    block(-23, -17, 0, 12, 0.18, "deck");
    block(36, 38, -55, 55, 9, "wall");
    block(46, 54, 0, 4, 3, "deck");
    for (const [x, h] of [
      [LANE.drop1, 1],
      [LANE.drop3, 3],
      [LANE.drop5, 5],
      [LANE.drop8, 8],
    ])
      block(x - 3, x + 3, -55, 0, h, "deck");
    rail(LANE.rail, 0.75, 0, LANE.rail, 0.75, 40, "rail");
    pad(LANE.pad, 0, LANE.pad, 22);
  },
  tags: [[0, -58, 0, "roof"]].map(([x, z, y, kind]) => [x, y, z, kind]),
  loot: [],
  gates: [
    [0, 1, 58],
    [4, 1, 58],
  ],
  props: [],
};
