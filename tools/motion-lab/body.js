// Weights and balance of a body, from the bones the lab writes down. Pure.
// Shares of the whole: legs 32 %, trunk 46 %, arms 10 %, head 8 %, weapon 4 %.
const PARTS = [
  // from, to, how far along, share
  ["R.leg", "R.knee", 0.43, 0.1],
  ["L.leg", "L.knee", 0.43, 0.1],
  ["R.knee", "R.foot", 0.43, 0.045],
  ["L.knee", "L.foot", 0.43, 0.045],
  ["R.foot", "R.foot", 0, 0.015],
  ["L.foot", "L.foot", 0, 0.015],
  ["hips", "hips", 0, 0.14],
  ["hips", "top", 0.6, 0.32],
  ["R.arm", "R.elbow", 0.44, 0.028],
  ["L.arm", "L.elbow", 0.44, 0.028],
  ["R.elbow", "R.hand", 0.43, 0.016],
  ["L.elbow", "L.hand", 0.43, 0.016],
  ["R.hand", "R.hand", 0, 0.006],
  ["L.hand", "L.hand", 0, 0.006],
  ["head", "head", 0, 0.08],
];
const cache = new Map();
// Bone numbers of the parts, for one list of bone names.
export function partsOf(names) {
  let p = cache.get(names);
  if (p) return p;
  const spine = names.filter((n) => n.startsWith("spine")),
    at = (n) => names.indexOf(n === "top" ? spine[spine.length - 1] : n);
  p = PARTS.map(([a, b, t, m]) => [at(a), at(b), t, m]);
  cache.set(names, p);
  return p;
}
const names1 = (names) => (typeof names[0] === "string" ? names : flat(names));
const flats = new Map();
function flat(list) {
  let f = flats.get(list);
  if (!f) flats.set(list, (f = list.map((b) => b[0])));
  return f;
}
const TOOL = 0.04;
// The centre of mass of a noted frame. `names`: the bones, in order.
export function massOf(f, names) {
  const P = f.P,
    out = [0, 0, 0];
  let sum = 0;
  for (const [a, b, t, m] of partsOf(names1(names))) {
    for (let k = 0; k < 3; k++)
      out[k] += m * (P[a * 3 + k] * (1 - t) + P[b * 3 + k] * t);
    sum += m;
  }
  if (f.tool) {
    for (let k = 0; k < 3; k++)
      out[k] += TOOL * (f.tool[k] * 0.5 + f.tool[3 + k] * 0.5);
    sum += TOOL;
  }
  for (let k = 0; k < 3; k++) out[k] /= sum;
  return out;
}
// The skates that stand on something: heel and toe on the ground.
export const DOWN = 0.03; // metres above it that still count as standing
export function supportOf(f) {
  const out = [];
  f.wheels.forEach(({ w, h }, side) => {
    if (Math.min(...h) > DOWN) return;
    const n = w.length - 3;
    out.push({ side, heel: w.slice(0, 3), toe: w.slice(n, n + 3) });
  });
  return out;
}
