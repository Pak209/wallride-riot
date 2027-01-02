// Route map for bots. Nodes are the walkable surfaces of a 2 m grid: street,
// ramps, roofs and the overpass can share one cell at different heights.
// Distances to a place are worked out from there outwards, only as far as somebody
// asks, and kept for the next time.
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
  first = null; // by cell: its first node. The next cell's is one past its last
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
// The ways from node to node are rows of numbers, a town has more than a million:
// `into` has those that lead to a node, from `start[id]` to `start[id + 1]`, and
// `out` those that leave it. What kind of way one is:
const ROLL = 0, // and 1 across a corner
  UP = 2, // boosted jumps over 1 to 3 cells
  LEDGE = 5, // leaps over 2 to 4 cells
  PAD = 8, // and the number of the pad
  COST = [1, 1.4, 8, 9, 10, 2, 3, 4],
  boosts = (kind) => kind >= UP && kind < LEDGE,
  costOf = (kind) => (kind < PAD ? COST[kind] : 5);
let links = null; // while a map is being built
function link(a, b, kind) {
  if (links.n === links.from.length)
    for (const k of ["from", "to", "kind"]) {
      const more = new links[k].constructor(links.n * 2);
      more.set(links[k]);
      links[k] = more;
    }
  links.from[links.n] = a.id;
  links.to[links.n] = b.id;
  links.kind[links.n++] = kind;
}
// Rows by the node in `by`, in the order they come in.
function sorted(n, by, other, kind) {
  const start = new Uint32Array(nodes.length + 1),
    node = new Int32Array(n),
    kinds = new Uint8Array(n);
  for (let k = 0; k < n; k++) start[by[k] + 1]++;
  for (let i = 0; i < nodes.length; i++) start[i + 1] += start[i];
  const at = start.slice();
  for (let k = 0; k < n; k++) {
    const to = at[by[k]]++;
    node[to] = other[k];
    kinds[to] = kind[k];
  }
  return { start, node, kind: kinds };
}
export function nodeAt(x, y, z) {
  const ci = index(x),
    cj = index(z);
  let best = null,
    score = 1e9;
  for (let r = 0; r < 4 && !best; r++)
    for (let j = cj - r; j <= cj + r; j++)
      for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || j < 0 || i >= N || j >= N) continue;
        const c = j * N + i;
        for (let k = first[c]; k < first[c + 1]; k++) {
          const n = nodes[k];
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
    for (let i = max(0, n.i - 1); i <= min(N - 1, n.i + 1); i++) {
      const c = j * N + i;
      for (let k = first[c]; k < first[c + 1]; k++) {
        const m = nodes[k],
          s = hypot(m.x - a.x, m.z - a.z);
        if (abs(m.y - a.y) < STEP && s < score) ((score = s), (best = m));
      }
    }
  return best;
}
// Builds the route map of the current arena, or brings back one made before.
let into = null,
  out = null,
  fields = new Map();
const made = new Map();
function build() {
  const open = new Uint8Array(N * N); // nothing solid near by
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = centre(i),
        z = centre(j),
        found = [baseAt(x, z)];
      const by = near(x, z);
      first[j * N + i] = nodes.length;
      if (!by.boxes.length && !by.wedges.length) open[j * N + i] = 1;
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
        if (!blocked(x, z, y))
          nodes.push({ id: nodes.length, i, j, x, y, z, street: false });
    }
  first[N * N] = nodes.length;
  const room = nodes.length * 9 + 64;
  links = {
    n: 0,
    from: new Int32Array(room),
    to: new Int32Array(room),
    kind: new Uint8Array(room),
  };
  for (const a of nodes) {
    const free = open[a.j * N + a.i];
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = a.i + di,
          j = a.j + dj;
        if (i < 0 || j < 0 || i >= N || j >= N) continue;
        const c = j * N + i,
          // From open floor to open floor there is nothing to look out for:
          // whatever is near one of the two would be in its list.
          both = free && open[c];
        for (let q = first[c]; q < first[c + 1]; q++) {
          const b = nodes[q];
          if (
            b.y - a.y <= STEP &&
            (both || rolls(a.x, a.y, a.z, b.x, b.y, b.z))
          )
            link(a, b, di && dj ? ROLL + 1 : ROLL);
        }
        if (di && dj) continue;
        // Boosted jumps up the face of a building.
        for (let k = 1; k <= 3; k++) {
          const li = a.i + di * k,
            lj = a.j + dj * k;
          if (li < 0 || lj < 0 || li >= N || lj >= N) break;
          const c = lj * N + li;
          for (let q = first[c]; q < first[c + 1]; q++) {
            const b = nodes[q];
            if (
              b.y - a.y > 1.3 &&
              b.y - a.y <= BOOST &&
              ceilingAt(a.x, a.z, a.y) >= ROOF &&
              ceilingAt(b.x, b.z, a.y) >= ROOF &&
              b.y + 3 < ROOF &&
              groundAt((a.x + b.x) / 2, (a.z + b.z) / 2, 99) <= b.y
            )
              link(a, b, UP + k - 1);
          }
        }
        // Leaps between ledges, over the street below.
        if (a.y < 2) continue;
        for (let k = 2; k <= LEAP; k++) {
          const li = a.i + di * k,
            lj = a.j + dj * k;
          if (li < 0 || lj < 0 || li >= N || lj >= N) break;
          const c = lj * N + li;
          for (let q = first[c]; q < first[c + 1]; q++) {
            const b = nodes[q];
            if (
              b.y > 2 &&
              b.y - a.y < 1.3 &&
              a.y - b.y < 4 &&
              groundAt((a.x + b.x) / 2, (a.z + b.z) / 2, a.y) < b.y - 1 &&
              !blocked((a.x + b.x) / 2, (a.z + b.z) / 2, a.y + 1)
            )
              link(a, b, LEDGE + k - 2);
          }
        }
      }
  }
  if (pads.length > 255 - PAD) throw new Error("too many launch pads");
  for (const p of pads)
    link(nodeAt(p.x, p.y, p.z), nodeAt(p.tx, p.ty, p.tz), PAD + p.id);
  into = sorted(links.n, links.to, links.from, links.kind);
  // Ways out of a node go by the number of the node they lead to.
  const to = links.to;
  for (let i = 0; i < nodes.length; i++)
    to.fill(i, into.start[i], into.start[i + 1]);
  out = sorted(links.n, into.node, to, into.kind);
  links = null;
  // Everywhere one can roll to from the street, with no jump and no pad.
  const from = spawns[0],
    todo = [nodeAt(from.x, from.y, from.z)];
  todo[0].street = true;
  for (const n of todo)
    for (let k = out.start[n.id]; k < out.start[n.id + 1]; k++) {
      const m = nodes[out.node[k]];
      if (out.kind[k] < UP && !m.street) ((m.street = true), todo.push(m));
    }
}
onMap((map) => {
  N = floor((LIMIT * 2) / CELL);
  fields = new Map(); // those of other maps are not kept
  const old = made.get(map.id);
  if (old) return void ({ first, nodes, into, out } = old);
  first = new Uint32Array(N * N + 1);
  nodes = [];
  build();
  made.set(map.id, { first, nodes, into, out });
});
// The distances to one node, as far as they are known: `todo` has the nodes to go
// on from, by whole cells of distance, and all before `next` are done. Costs are
// 1 or more, so what is in a row or before it does not change any more.
const FIELDS = 12e6; // bytes of distances that are kept, but at least for 8 goals
function field(goal, leaps) {
  const key = leaps ? goal.id : -1 - goal.id;
  let q = fields.get(key);
  // The ones asked for last are at the end.
  if (q) fields.delete(key);
  else {
    const most = clamp(floor(FIELDS / (nodes.length * 4)), 8, 600);
    while (fields.size >= most) fields.delete(fields.keys().next().value);
    const f = new Float32Array(nodes.length).fill(Infinity);
    f[goal.id] = 0;
    q = { f, leaps, next: 0, todo: [[goal.id]] };
  }
  fields.set(key, q);
  return q;
}
// Goes on until the distance of node `id` is known, or with no `id` to the end.
function grow(q, id = -1) {
  const { f, leaps, todo } = q,
    { start, node, kind } = into;
  for (; q.next < todo.length; q.next++) {
    const c = q.next;
    if (id >= 0 && f[id] < c + 1) return f;
    const row = todo[c];
    if (!row) continue;
    for (const n of row) {
      const so = f[n];
      if (floor(so) < c) continue;
      for (let k = start[n], end = start[n + 1]; k < end; k++) {
        if (!leaps && boosts(kind[k])) continue;
        const d = so + costOf(kind[k]),
          m = node[k];
        if (d < f[m]) {
          f[m] = d;
          (todo[floor(d)] ||= []).push(m);
        }
      }
    }
    todo[c] = null;
  }
  return f;
}
// `leaps`: for somebody who can do a boosted jump.
export const fieldTo = (goal, leaps = true) => grow(field(goal, leaps));
export function distanceTo(x, y, z, gx, gy, gz) {
  const a = nodeAt(x, y, z),
    b = nodeAt(gx, gy, gz);
  return a && b ? grow(field(b, true), a.id)[a.id] : Infinity;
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
    f = grow(field(goal, leaps), n.id);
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
    let to = -1,
      edge = ROLL,
      low = Infinity;
    for (let q = out.start[n.id], end = out.start[n.id + 1]; q < end; q++) {
      const kind = out.kind[q],
        d = f[out.node[q]] + costOf(kind);
      if ((leaps || !boosts(kind)) && d < low)
        ((low = d), (to = out.node[q]), (edge = kind));
    }
    if (to < 0) break;
    const next = nodes[to];
    if (edge >= LEDGE && edge < PAD) {
      if (k > 1) break; // line up with the edge first
      way.leap = true;
      way.fx = n.x;
      way.fz = n.z;
    } else if (boosts(edge)) {
      if (k > 1) break;
      way.boost = true;
      way.fx = n.x;
      way.fz = n.z;
    } else if (edge >= PAD) {
      const p = (way.pad = pads[edge - PAD]);
      way.x = p.x;
      way.y = p.y;
      way.z = p.z;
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
