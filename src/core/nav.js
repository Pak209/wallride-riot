// Route map for bots. Nodes are the walkable surfaces of a 2 m grid: street,
// ramps, roofs and the overpass can share one cell at different heights.
// Distance fields are computed once per destination and then reused.
import { abs, floor, hypot, clamp, max, min } from "./math.js";
import {
  LIMIT,
  ROOF,
  HEAD,
  wedgeTop,
  baseAt,
  groundAt,
  ceilingAt,
  pads,
  onMap,
  near,
  spawns,
} from "./world.js";
const CELL = 2,
  STEP = 1.8, // rise of the steepest ramp over one cell
  LEAP = 4, // cells a roof-to-roof jump may cross
  BOOST = 7.2; // highest ledge a boosted jump is trusted with
let N = 0, // cells along each side of the current map
  cells = [];
export let nodes = [];
const centre = (i) => -LIMIT + CELL / 2 + i * CELL;
const index = (v) => clamp(floor((v + LIMIT) / CELL), 0, N - 1);

function blocked(x, z, y, r = 0.5) {
  const by = near(x, z);
  for (const b of by.boxes)
    if (
      y < b.top - 0.4 &&
      y + HEAD > b.base &&
      abs(x - b.x) < b.hx + r &&
      abs(z - b.z) < b.hz + r
    )
      return true;
  for (const w of by.wedges)
    if (
      abs(x - w.x) < w.hx &&
      abs(z - w.z) < w.hz &&
      y < wedgeTop(w, x, z) - 0.6
    )
      return true;
  return false;
}
// Can a skater roll from a to b without jumping?
function rolls(ax, ay, az, bx, by, bz) {
  const d = hypot(bx - ax, bz - az),
    steps = Math.ceil(d / 0.7);
  let y = ay;
  for (let k = 1; k <= steps; k++) {
    const t = k / steps,
      x = ax + (bx - ax) * t,
      z = az + (bz - az) * t;
    if (blocked(x, z, y, 0.4)) return false;
    y = groundAt(x, z, y + 0.1);
  }
  return abs(y - by) < 0.6;
}
const link = (a, b, cost, kind) => b.into.push({ from: a, cost, kind });
export function nodeAt(x, y, z) {
  const ci = index(x),
    cj = index(z);
  let best = null,
    score = 1e9;
  for (let r = 0; r < 4 && !best; r++)
    for (let j = cj - r; j <= cj + r; j++)
      for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || j < 0 || i >= N || j >= N) continue;
        for (const n of cells[j * N + i]) {
          if (n.y > y + 1) continue; // stand on it, not under it
          const s = hypot(n.x - x, n.z - z) + abs(n.y - y) * 2;
          if (s < score) ((score = s), (best = n));
        }
      }
  return best;
}
// Where a skater is on the map. At the edge of a roof the cell underfoot may
// have its middle over the street: whoever stands up there is on the roof.
function under(a) {
  const n = nodeAt(a.x, a.y, a.z);
  if (!n || a.y - n.y < STEP || groundAt(a.x, a.z, a.y + 0.1) < a.y - 0.3)
    return n;
  let best = n,
    score = 1e9;
  for (let j = max(0, n.j - 1); j <= min(N - 1, n.j + 1); j++)
    for (let i = max(0, n.i - 1); i <= min(N - 1, n.i + 1); i++)
      for (const m of cells[j * N + i]) {
        const s = hypot(m.x - a.x, m.z - a.z);
        if (abs(m.y - a.y) < STEP && s < score) ((score = s), (best = m));
      }
  return best;
}
// Builds the route map of the current arena, or brings back one made before.
let out = [],
  fields = new Map();
const made = new Map();
function build() {
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = centre(i),
        z = centre(j),
        found = [baseAt(x, z)];
      const by = near(x, z);
      for (const w of by.wedges)
        if (abs(x - w.x) < w.hx && abs(z - w.z) < w.hz)
          found.push(wedgeTop(w, x, z));
      for (const b of by.boxes)
        if (
          b.hx > 0.6 &&
          b.hz > 0.6 &&
          abs(x - b.x) < b.hx &&
          abs(z - b.z) < b.hz
        )
          found.push(b.top);
      for (const y of found)
        if (!blocked(x, z, y)) {
          const n = {
            id: nodes.length,
            i,
            j,
            x,
            y,
            z,
            into: [],
            street: false,
          };
          nodes.push(n);
          cells[j * N + i].push(n);
        }
    }
  for (const a of nodes)
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = a.i + di,
          j = a.j + dj;
        if (i < 0 || j < 0 || i >= N || j >= N) continue;
        for (const b of cells[j * N + i])
          if (b.y - a.y <= STEP && rolls(a.x, a.y, a.z, b.x, b.y, b.z))
            link(a, b, di && dj ? 1.4 : 1, "roll");
        if (di && dj) continue;
        // Boosted jumps up the face of a building.
        for (let k = 1; k <= 3; k++) {
          const li = a.i + di * k,
            lj = a.j + dj * k;
          if (li < 0 || lj < 0 || li >= N || lj >= N) break;
          for (const b of cells[lj * N + li])
            if (
              b.y - a.y > 1.3 &&
              b.y - a.y <= BOOST &&
              ceilingAt(a.x, a.z, a.y) >= ROOF &&
              ceilingAt(b.x, b.z, a.y) >= ROOF &&
              b.y + 3 < ROOF &&
              groundAt((a.x + b.x) / 2, (a.z + b.z) / 2, 99) <= b.y
            )
              link(a, b, 7 + k, "boost");
        }
        // Leaps between ledges, over the street below.
        if (a.y < 2) continue;
        for (let k = 2; k <= LEAP; k++) {
          const li = a.i + di * k,
            lj = a.j + dj * k;
          if (li < 0 || lj < 0 || li >= N || lj >= N) break;
          for (const b of cells[lj * N + li])
            if (
              b.y > 2 &&
              b.y - a.y < 1.3 &&
              a.y - b.y < 4 &&
              groundAt((a.x + b.x) / 2, (a.z + b.z) / 2, a.y) < b.y - 1 &&
              !blocked((a.x + b.x) / 2, (a.z + b.z) / 2, a.y + 1)
            )
              link(a, b, k, "leap");
        }
      }
  for (const p of pads) {
    const a = nodeAt(p.x, p.y, p.z),
      b = nodeAt(p.tx, p.ty, p.tz);
    link(a, b, 5, p);
  }
  out = nodes.map(() => []);
  for (const n of nodes) for (const e of n.into) out[e.from.id].push([n, e]);
  // Everywhere one can roll to from the street, with no jump and no pad.
  const from = spawns[0],
    todo = [nodeAt(from.x, from.y, from.z)];
  todo[0].street = true;
  for (const n of todo)
    for (const [m, e] of out[n.id])
      if (e.kind === "roll" && !m.street) ((m.street = true), todo.push(m));
}
onMap((map) => {
  N = floor((LIMIT * 2) / CELL);
  const old = made.get(map.id);
  if (old) return void ({ cells, nodes, out, fields } = old);
  cells = Array.from({ length: N * N }, () => []);
  nodes = [];
  fields = new Map();
  build();
  made.set(map.id, { cells, nodes, out, fields });
});
// `leaps`: for somebody who can do a boosted jump.
export function fieldTo(goal, leaps = true) {
  const key = leaps ? goal.id : -1 - goal.id;
  let f = fields.get(key);
  if (f) return f;
  if (fields.size > 600) fields.clear();
  f = new Float32Array(nodes.length).fill(Infinity);
  f[goal.id] = 0;
  // Bucket queue: costs are small, so this stays linear.
  const buckets = [[goal]];
  for (let c = 0; c < buckets.length; c++)
    for (const n of buckets[c] || []) {
      if (floor(f[n.id]) < c) continue;
      for (const e of n.into) {
        if (!leaps && e.kind === "boost") continue;
        const d = f[n.id] + e.cost;
        if (d < f[e.from.id]) {
          f[e.from.id] = d;
          (buckets[floor(d)] ||= []).push(e.from);
        }
      }
    }
  fields.set(key, f);
  return f;
}
export function distanceTo(x, y, z, gx, gy, gz) {
  const a = nodeAt(x, y, z),
    b = nodeAt(gx, gy, gz);
  return a && b ? fieldTo(b)[a.id] : Infinity;
}
// Can anybody on the street roll up to this place?
export function rollsTo(p) {
  const n = nodeAt(p.x, p.y, p.z);
  return !!n && n.street && abs(n.y - p.y) < STEP;
}
// Next place to steer for. Returns false when no route is known. With `leap`
// or `boost`, (fx, fz) is the middle of the cell the jump starts from: the
// jump goes straight from there to (x, z), square to the edge or the wall.
// `pad` is the launch pad the way leads onto, if it does.
export const way = {
  x: 0,
  y: 0,
  z: 0,
  leap: false,
  boost: false,
  left: 0,
  fx: 0,
  fz: 0,
  pad: null,
};
// `edges`: at the edge of a roof one is still on the roof. Bots do without:
// they were tuned that way.
export function route(a, gx, gy, gz, edges = false) {
  let n = edges ? under(a) : nodeAt(a.x, a.y, a.z);
  const goal = nodeAt(gx, gy, gz);
  if (!n || !goal) return false;
  const leaps = a.can?.leap !== false,
    f = fieldTo(goal, leaps);
  if (f[n.id] === Infinity) return false;
  way.left = f[n.id] * CELL;
  way.leap = way.boost = false;
  way.pad = null;
  if (n === goal) {
    way.x = gx;
    way.y = gy;
    way.z = gz;
    return true;
  }
  way.x = n.x;
  way.y = n.y;
  way.z = n.z;
  for (let k = 0; k < 6 && n !== goal; k++) {
    let next = null,
      edge = null,
      low = Infinity;
    for (const [m, e] of out[n.id])
      if ((leaps || e.kind !== "boost") && f[m.id] + e.cost < low)
        ((low = f[m.id] + e.cost), (next = m), (edge = e));
    if (!next) break;
    if (edge.kind === "leap") {
      if (k > 1) break; // line up with the edge first
      way.leap = true;
      way.fx = n.x;
      way.fz = n.z;
    } else if (edge.kind === "boost") {
      if (k > 1) break;
      way.boost = true;
      way.fx = n.x;
      way.fz = n.z;
    } else if (edge.kind !== "roll") {
      way.pad = edge.kind;
      way.x = edge.kind.x;
      way.y = edge.kind.y;
      way.z = edge.kind.z;
      break;
    } else if (k > 0 && !rolls(a.x, a.y, a.z, next.x, next.y, next.z)) break;
    way.x = next.x;
    way.y = next.y;
    way.z = next.z;
    if (way.leap || way.boost) break;
    n = next;
  }
  return true;
}
