// The spires of Kagari: skyscrapers one can get to the top of. Used by town.js,
// drawn by src/effects/spires.js.
//
// Each storey of terraces leaves a strip free on one side of the tower, and the
// next one a strip on the side after it, so that they wind up round it like a
// stair. From one strip to the next it is RISE metres up the wall, at the corner
// ahead: a ride on Lift for who has only just begun (three different tricks,
// landed, and again on every terrace), a boosted jump or a tank of fuel for who
// has won the moves. At the top lies a capsule of the rare kind.
export const RISE = 7, // no more: what nav.js trusts a boosted jump with
  HEAD_ROOM = 9; // metres of mast and light over the last roof, out of reach
// `at`: x0, x1, z0, z1, all of it. `from`: the height it starts at, the roof of
// the building that bears it, or 0 for one that stands on a lot of its own.
// `turns`: how many terraces. `deep`: how wide a terrace is. `side`: which side
// has the first one, and the others follow clockwise, seen from above.
export const SPIRES = [
  {
    id: "needle",
    name: "the Needle",
    at: [17, 39.4, 154.6, 182],
    from: 9,
    turns: 6,
    deep: 4.8,
    side: 0,
    hue: 0x19e3f2,
  },
  {
    id: "crown",
    name: "the Crown",
    at: [74.6, 99.4, 192.6, 222],
    from: 10,
    turns: 7,
    deep: 4.8,
    side: 1,
    hue: 0xffc029,
  },
  {
    id: "beacon",
    name: "the Beacon",
    at: [-342, -314, -44, -16],
    from: 11,
    turns: 5,
    deep: 4.8,
    side: 0,
    hue: 0xff5ad0,
  },
  {
    id: "comet",
    name: "Comet Tower",
    at: [188, 212, -118, -94],
    from: 0,
    turns: 5,
    deep: 4.8,
    side: 2,
    hue: 0xff7ab8,
  },
  {
    id: "stack",
    name: "the Stack",
    at: [-121, -97, -301, -277],
    from: 0,
    turns: 5,
    deep: 4.8,
    side: 3,
    hue: 0xff8a3a,
  },
];
// The storeys of a spire from the lowest up: [x0, x1, z0, z1, from, to]. What is
// left of each on top of it is a terrace, and the last is the roof.
export function storeys({ at, from, turns, deep, side }) {
  const r = [...at],
    out = [];
  let y = from;
  if (!from) {
    out.push([...r, 0, RISE]);
    y = RISE;
  }
  for (let k = 0; k < turns; k++) {
    const s = (side + k) % 4; // n +z, w +x, s -z, e -x
    if (s === 0) r[3] -= deep;
    else if (s === 1) r[1] -= deep;
    else if (s === 2) r[2] += deep;
    else r[0] += deep;
    out.push([...r, y, (y += RISE)]);
  }
  return out;
}
// The middle of the last roof, where the rare capsule lies.
export const topOf = (s) => {
  const [x0, x1, z0, z1, , y] = storeys(s).at(-1);
  return [(x0 + x1) / 2, (z0 + z1) / 2, y];
};
export function buildSpires({ block, rail }) {
  for (const s of SPIRES) {
    const all = storeys(s);
    for (const [x0, x1, z0, z1, y0, y1] of all)
      block(x0, x1, z0, z1, y1, "storey", y0);
    // Kerbs to grind on, out along every terrace: a link for the combo.
    let below = s.from ? s.at : all.shift();
    let y = s.from || RISE;
    for (const r of all) {
      const [x0, x1, z0, z1] = below,
        h = y + 0.1;
      if (r[3] < z1) rail(x0 + 3, h, z1 - 0.15, x1 - 3, h, z1 - 0.15, "coping");
      else if (r[2] > z0)
        rail(x0 + 3, h, z0 + 0.15, x1 - 3, h, z0 + 0.15, "coping");
      else if (r[1] < x1)
        rail(x1 - 0.15, h, z0 + 3, x1 - 0.15, h, z1 - 3, "coping");
      else rail(x0 + 0.15, h, z0 + 3, x0 + 0.15, h, z1 - 3, "coping");
      below = r;
      y = r[5];
    }
  }
}
