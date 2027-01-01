// Collision for the current arena. The layouts live in src/maps; effects/city.js
// draws the same data, so art can be replaced without touching physics. +z is north, +x is west on screen
// when looking north; heights are metres above the plaza.
import { abs, max, min, hypot, clamp, sqrt } from "./math.js";
import { AIR } from "./config.js";
import { MAPS, TOWN } from "../maps/index.js";
export const RADIUS = 0.45;
export const HEAD = 1.7; // clearance needed to pass under something
// Metres from the middle to the outer wall, and the height of the roof over the
// whole map. Both belong to the current map.
export let LIMIT = 68;
export let PERIMETER_TOP = 9;
const OPEN = 1e9;
export let ROOF = OPEN;
let terrain = null; // a map may shape its own floor
// Curved banks run along the whole perimeter and feed skaters into the wall.
export const BANK = { from: LIMIT - 5.5, height: 2.4 };

// ---------------------------------------------------------------- solids
export const boxes = [];
function block(x0, x1, z0, z1, top, kind, base = 0) {
  boxes.push({
    id: boxes.length,
    x: (x0 + x1) / 2,
    z: (z0 + z1) / 2,
    hx: (x1 - x0) / 2,
    hz: (z1 - z0) / 2,
    base,
    top,
    kind,
  });
}
// Ramps rise along one axis towards `s`. Their sides are walls.
export const wedges = [];
function wedge(axis, x0, x1, z0, z1, top, s, kind) {
  wedges.push({
    id: wedges.length,
    axis,
    x: (x0 + x1) / 2,
    z: (z0 + z1) / 2,
    hx: (x1 - x0) / 2,
    hz: (z1 - z0) / 2,
    top,
    s,
    kind,
    wedge: true,
  });
}
export const wedgeTop = (w, x, z) => {
  const d = w.axis === "x" ? x - w.x : z - w.z,
    h = w.axis === "x" ? w.hx : w.hz;
  return w.top * clamp((d * w.s + h) / (2 * h), 0, 1);
};
// How fast a skater moving at (vx, vz) climbs a ramp.
export const wedgeRate = (w, vx, vz) =>
  w.axis === "x"
    ? (w.top / (2 * w.hx)) * w.s * vx
    : (w.top / (2 * w.hz)) * w.s * vz;
// Height of a solid's upper edge beside the point (x, z).
export const topOf = (b, x, z) => (b.wedge ? wedgeTop(b, x, z) : b.top);

// ---------------------------------------------------------------- rails
export const rails = [];
function rail(ax, ay, az, bx, by, bz, kind) {
  const len = hypot(bx - ax, by - ay, bz - az);
  rails.push({
    id: rails.length,
    ax,
    ay,
    az,
    bx,
    by,
    bz,
    len,
    kind,
    dx: (bx - ax) / len,
    dy: (by - ay) / len,
    dz: (bz - az) / len,
  });
}
// ---------------------------------------------------------------- small things
// Lamp posts, benches, bicycles: bars with round ends that stand on a floor.
// They turn a skater aside instead of stopping one (`brush`), nobody stands on
// them, and neither routes, nor the camera, nor a blow take notice of them.
export const things = [];
function thing(ax, az, bx, bz, r, top, kind, base = 0) {
  things.push({
    id: things.length,
    ax,
    az,
    bx,
    bz,
    r,
    base,
    top,
    kind,
    // Out of the wall behind it, if nobody fits between the two.
    wx: 0,
    wz: 0,
  });
}
// Where nobody fits between two of them the gap is closed, so that a skater
// slides past both and not into the corner. What stands against a wall knows
// the way out from it.
const span = [0, 0, 0, 0];
function closest(a, b) {
  // One of the four ends is always part of the shortest way between two bars
  // that do not cross.
  let least = Infinity;
  const ask = (x, z, t, turned) => {
    const k = along(t, x, z),
      qx = t.ax + (t.bx - t.ax) * k,
      qz = t.az + (t.bz - t.az) * k,
      d = hypot(qx - x, qz - z);
    if (d >= least) return;
    least = d;
    if (turned) ((span[0] = qx), (span[1] = qz), (span[2] = x), (span[3] = z));
    else ((span[0] = x), (span[1] = z), (span[2] = qx), (span[3] = qz));
  };
  ask(a.ax, a.az, b, false);
  ask(a.bx, a.bz, b, false);
  ask(b.ax, b.az, a, true);
  ask(b.bx, b.bz, a, true);
  return least;
}
// Where along a bar, 0 to 1, a point is nearest to it.
const along = (t, x, z) => {
  const dx = t.bx - t.ax,
    dz = t.bz - t.az,
    l = dx * dx + dz * dz;
  return l ? clamp(((x - t.ax) * dx + (z - t.az) * dz) / l, 0, 1) : 0;
};
function settle() {
  const close = RADIUS * 2 + 0.1,
    gaps = [];
  for (const a of things)
    for (const b of near((a.ax + a.bx) / 2, (a.az + a.bz) / 2).things) {
      if (b.id <= a.id || abs(a.base - b.base) > 0.5) continue;
      const gap = closest(a, b) - a.r - b.r;
      if (gap > 0.02 && gap < close)
        gaps.push([
          ...span,
          min(a.r, b.r),
          min(a.top, b.top),
          "gap",
          max(a.base, b.base),
        ]);
    }
  for (const g of gaps) thing(...g);
  sort();
  const p = { x: 0, y: 0, z: 0 };
  for (const t of things)
    for (const k of [0, 1, 0.5]) {
      p.x = t.ax + (t.bx - t.ax) * k;
      p.z = t.az + (t.bz - t.az) * k;
      p.y = t.base + 0.1;
      const c = collide(p, t.r + RADIUS + 0.1);
      if (!c.hit || c.top < t.base + 1) continue;
      t.wx = c.nx;
      t.wz = c.nz;
      break;
    }
}
// ---------------------------------------------------------------- launch pads
const GU = AIR.gravityUp,
  GD = AIR.gravityDown;
export const pads = [];
function pad(x, z, tx, tz, from = 0) {
  const y = groundAt(x, z, from + 0.2),
    ty = groundAt(tx, tz, 99),
    rise = max(0, ty - y) + 2.4, // apex clears the edge it is aimed at
    vy = sqrt(2 * GU * rise),
    time = vy / GU + sqrt((2 * (y + rise - ty)) / GD);
  pads.push({
    id: pads.length,
    x,
    y,
    z,
    tx,
    ty,
    tz,
    vx: (tx - x) / time,
    vy,
    vz: (tz - z) / time,
    time,
    r: 1.3,
  });
}
// ---------------------------------------------------------------- objectives
export const tags = [];
export const loot = [];
export const gates = [];
export const spawns = [];

// ---------------------------------------------------------------- maps
export { MAPS };
export let map = null;
const listeners = [];
// Runs `fn` now and whenever the map changes: route maps, bot lines.
export function onMap(fn) {
  listeners.push(fn);
  if (map) fn(map);
}
const refill = (list, items) => {
  list.length = 0;
  for (const v of items) list.push(v);
};
// Swaps the arena. The lists above keep their identity and change contents.
export function useMap(id) {
  const next = id === TOWN.id ? TOWN : MAPS.find((m) => m.id === id) || MAPS[0];
  if (next === map) return map;
  map = next;
  LIMIT = map.limit || 68;
  BANK.from = LIMIT - 5.5;
  BANK.height = map.bank ?? 2.4;
  ROOF = map.ceiling || OPEN;
  PERIMETER_TOP = map.wallTop;
  terrain = map.terrain || null;
  boxes.length = wedges.length = rails.length = pads.length = 0;
  things.length = 0;
  cells = null; // launch pads ask for the ground while it is being laid
  map.build({ block, wedge, rail, pad, thing });
  sort();
  if (things.length) settle();
  refill(
    tags,
    map.tags.map(([x, y, z, kind], id) => ({ id, x, y, z, kind })),
  );
  refill(
    loot,
    map.loot.map(([x, z, kind, grade]) => ({ x, z, kind, grade })),
  );
  refill(
    gates,
    map.gates.map(([x, y, z]) => ({ x, y, z })),
  );
  refill(
    spawns,
    map.spawns.map(([x, z, y = 0]) => ({ x, y: groundAt(x, z, y), z })),
  );
  for (const fn of listeners) fn(map);
  return map;
}

// ---------------------------------------------------------------- what is near
// Every solid and every rail by the squares of the floor it touches or nearly
// does, so that a question about one point does not go through the whole city.
const SQUARE = 8,
  PAD = 3; // metres round a square that still count as in it
let cells = null,
  across = 0,
  counted = 0;
const ALL = { boxes, wedges, rails, things },
  none = () => ({ boxes: [], wedges: [], rails: [], things: [] }),
  marks = none(); // the last look that found each
let look = 0;
const count = () => boxes.length + wedges.length + rails.length + things.length;
function sort() {
  across = Math.ceil((LIMIT * 2) / SQUARE) + 2;
  cells = Array.from({ length: across * across }, () => null);
  counted = count();
  look = 0;
  const put = (what, b, x0, x1, z0, z1) => {
    const [i0, i1] = [at(x0 - PAD), at(x1 + PAD)],
      [j0, j1] = [at(z0 - PAD), at(z1 + PAD)];
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++)
        (cells[j * across + i] ||= none())[what].push(b);
  };
  for (const what of ["boxes", "wedges"])
    for (const b of ALL[what])
      put(what, b, b.x - b.hx, b.x + b.hx, b.z - b.hz, b.z + b.hz);
  for (const what of ["rails", "things"])
    for (const r of ALL[what])
      put(
        what,
        r,
        min(r.ax, r.bx),
        max(r.ax, r.bx),
        min(r.az, r.bz),
        max(r.az, r.bz),
      );
  for (const what in marks) marks[what] = new Uint32Array(ALL[what].length);
}
const at = (v) => clamp(Math.floor((v + LIMIT) / SQUARE) + 1, 0, across - 1);
const NONE = none();
// The solids and rails at most `r` metres from a point, and a few more: in the
// order of `boxes`, `wedges` and `rails`.
export function near(x, z, r = 0) {
  if (!cells || r > PAD || counted !== count()) return ALL;
  const i = Math.floor((x + LIMIT) / SQUARE) + 1,
    j = Math.floor((z + LIMIT) / SQUARE) + 1;
  if (!(i >= 0 && j >= 0 && i < across && j < across)) return ALL;
  return cells[j * across + i] || NONE;
}
// All `what` that touch a stretch of the floor and a few more, each once and in
// the order of their list.
const inTurn = (a, b) => a.id - b.id;
export function within(x0, x1, z0, z1, out = [], what = "boxes") {
  out.length = 0;
  if (!cells || counted !== count()) {
    for (const b of ALL[what]) out.push(b);
    return out;
  }
  const mark = marks[what],
    i0 = at(x0),
    i1 = at(x1),
    j0 = at(z0),
    j1 = at(z1);
  look++;
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const c = cells[j * across + i];
      if (c)
        for (const b of c[what])
          if (mark[b.id] !== look) ((mark[b.id] = look), out.push(b));
    }
  if (i0 !== i1 || j0 !== j1) out.sort(inTurn);
  return out;
}

// ---------------------------------------------------------------- ground
export function baseAt(x, z) {
  const t = clamp(
    (max(abs(x), abs(z)) - BANK.from) / (LIMIT - BANK.from),
    0,
    1,
  );
  const bank = BANK.height * t * t;
  return terrain ? terrain(x, z) + bank : bank;
}
// Highest sloped surface at a point, whatever the height of the asker.
// The solid a skater at height y stands on at (x, z): a block, a ramp, or
// null for the arena's own floor. heightOn gives the height of that one
// surface anywhere, so a slope can be told from a step between two surfaces;
// at the point itself it equals groundAt.
export function floorAt(x, z, y) {
  let h = baseAt(x, z),
    on = null;
  for (const w of near(x, z).wedges) {
    if (
      abs(x - w.x) > w.hx + (w.axis === "z" ? 0.1 : 0) ||
      abs(z - w.z) > w.hz + (w.axis === "x" ? 0.1 : 0)
    )
      continue;
    const top = wedgeTop(w, x, z);
    if (top > h && y >= top - 0.6) ((h = top), (on = w));
  }
  for (const b of near(x, z).boxes)
    if (
      b.top > h &&
      y >= b.top - 0.45 &&
      abs(x - b.x) <= b.hx + 0.2 &&
      abs(z - b.z) <= b.hz + 0.2
    )
      ((h = b.top), (on = b));
  return on;
}
export const heightOn = (on, x, z) => (on ? topOf(on, x, z) : baseAt(x, z));
export function slopeTop(x, z) {
  let h = baseAt(x, z);
  for (const w of near(x, z).wedges)
    if (abs(x - w.x) <= w.hx && abs(z - w.z) <= w.hz)
      h = max(h, wedgeTop(w, x, z));
  return h;
}
// Banks and ramps under a skater whose feet are at height y.
export function slopeAt(x, z, y) {
  let h = baseAt(x, z);
  for (const w of near(x, z).wedges) {
    if (
      abs(x - w.x) > w.hx + (w.axis === "z" ? 0.1 : 0) ||
      abs(z - w.z) > w.hz + (w.axis === "x" ? 0.1 : 0)
    )
      continue;
    const top = wedgeTop(w, x, z);
    if (top > h && y >= top - 0.6) h = top;
  }
  return h;
}
// The same, with roofs and decks.
export function groundAt(x, z, y) {
  let h = slopeAt(x, z, y);
  for (const b of near(x, z).boxes)
    if (
      b.top > h &&
      y >= b.top - 0.45 &&
      abs(x - b.x) <= b.hx + 0.2 &&
      abs(z - b.z) <= b.hz + 0.2
    )
      h = b.top;
  return h;
}
// Underside of whatever hangs over a skater at height y.
export function ceilingAt(x, z, y) {
  let c = ROOF;
  for (const b of near(x, z).boxes)
    if (
      b.base &&
      b.base < c &&
      y + HEAD <= b.base + 0.1 &&
      abs(x - b.x) < b.hx + 0.2 &&
      abs(z - b.z) < b.hz + 0.2
    )
      c = b.base;
  return c;
}
// A head may graze an underside: ceilingAt() brings it down, and pushing the
// skater out sideways from there would throw them a long way.
const GRAZE = 0.06;
const beside = (b, y) =>
  y < b.top - 0.4 && y + HEAD > b.base + (b.base && GRAZE);
// The solid other than `skip` that a skater at p has run into, if any.
export function blocker(p, skip) {
  for (const b of near(p.x, p.z).boxes)
    if (
      b !== skip &&
      beside(b, p.y) &&
      abs(p.x - b.x) < b.hx + RADIUS - 0.02 &&
      abs(p.z - b.z) < b.hz + RADIUS - 0.02
    )
      return b;
  return null;
}
// Pushes p out of solids and reports the nearest wall within `margin`.
const contact = {
  hit: false,
  touch: false,
  nx: 0,
  nz: 0,
  top: 0,
  id: 0,
  box: null,
};
let best = 0;
function note(gap, nx, nz, top, id, b) {
  if (gap < 0) contact.touch = true;
  if (gap > best) return;
  best = gap;
  contact.hit = true;
  contact.nx = nx;
  contact.nz = nz;
  contact.top = top;
  contact.id = id;
  contact.box = b;
}
export function collide(p, margin = 0) {
  contact.hit = contact.touch = false;
  best = margin;
  const by = near(p.x, p.z, margin + RADIUS * 2);
  for (const b of by.boxes) {
    if (!beside(b, p.y)) continue;
    const dx = p.x - b.x,
      dz = p.z - b.z;
    const gx = abs(dx) - b.hx - RADIUS,
      gz = abs(dz) - b.hz - RADIUS;
    if (gx > margin || gz > margin) continue;
    if (gx > gz) {
      if (gz > -RADIUS * 0.5 && gx >= 0) continue;
      const s = dx < 0 ? -1 : 1;
      note(gx, s, 0, b.top, b.id * 4 + (s > 0 ? 10 : 11), b);
      if (gx < 0) p.x = b.x + s * (b.hx + RADIUS);
    } else {
      if (gx > -RADIUS * 0.5 && gz >= 0) continue;
      const s = dz < 0 ? -1 : 1;
      note(gz, 0, s, b.top, b.id * 4 + (s > 0 ? 12 : 13), b);
      if (gz < 0) p.z = b.z + s * (b.hz + RADIUS);
    }
  }
  for (const w of by.wedges) {
    const alongX = w.axis === "x";
    if (alongX ? abs(p.x - w.x) > w.hx : abs(p.z - w.z) > w.hz) continue;
    const top = wedgeTop(w, p.x, p.z);
    if (p.y > top - 0.6) continue;
    const d = alongX ? p.z - w.z : p.x - w.x,
      half = alongX ? w.hz : w.hx,
      gap = abs(d) - half - RADIUS;
    if (gap > margin) continue;
    if (gap < -1.2) {
      p.y = top; // far inside: stand on it rather than jump sideways
      continue;
    }
    const s = d < 0 ? -1 : 1,
      id = 1000 + w.id * 2 + (s > 0 ? 1 : 0);
    if (alongX) note(gap, 0, s, top, id, w);
    else note(gap, s, 0, top, id, w);
    if (gap < 0) {
      if (alongX) p.z = w.z + s * (half + RADIUS);
      else p.x = w.x + s * (half + RADIUS);
    }
  }
  if (abs(p.x) > LIMIT - margin) {
    const s = p.x < 0 ? -1 : 1;
    note(LIMIT - abs(p.x), -s, 0, PERIMETER_TOP, s > 0 ? 0 : 1, null);
    p.x = clamp(p.x, -LIMIT, LIMIT);
  }
  if (abs(p.z) > LIMIT - margin) {
    const s = p.z < 0 ? -1 : 1;
    note(LIMIT - abs(p.z), 0, -s, PERIMETER_TOP, s > 0 ? 2 : 3, null);
    p.z = clamp(p.z, -LIMIT, LIMIT);
  }
  return contact;
}
// The small thing a skater at p is deepest in, or null: how deep, and the way
// out of it. (wx, wz) leads away from a wall that leaves no room to pass
// between the two; the way out never goes into that wall.
const touch = { thing: null, depth: 0, nx: 0, nz: 0, wx: 0, wz: 0 },
  probe = { x: 0, y: 0, z: 0 };
export function brush(p) {
  if (!things.length) return null;
  const c = touch;
  c.thing = null;
  c.depth = c.wx = c.wz = 0;
  let qx = 0,
    qz = 0;
  for (const t of near(p.x, p.z).things) {
    if (p.y > t.top - 0.35 || p.y + HEAD < t.base) continue;
    const k = along(t, p.x, p.z),
      x = t.ax + (t.bx - t.ax) * k,
      z = t.az + (t.bz - t.az) * k,
      depth = t.r + RADIUS - hypot(p.x - x, p.z - z);
    if (depth <= c.depth) continue;
    c.thing = t;
    c.depth = depth;
    qx = x;
    qz = z;
  }
  const t = c.thing;
  if (!t) return null;
  c.nx = p.x - qx;
  c.nz = p.z - qz;
  const d = hypot(c.nx, c.nz),
    l = hypot(t.bx - t.ax, t.bz - t.az);
  if (d > 1e-4) ((c.nx /= d), (c.nz /= d));
  // Right in the middle: out across the bar.
  else ((c.nx = l ? (t.bz - t.az) / l : 1), (c.nz = l ? (t.ax - t.bx) / l : 0));
  probe.x = p.x;
  probe.y = p.y;
  probe.z = p.z;
  const room = RADIUS * 2 + 0.1,
    w = collide(probe, room);
  if (!w.hit) return c;
  // `best` is how far the skater's side is from it.
  const gap = best + RADIUS + (qx - p.x) * w.nx + (qz - p.z) * w.nz - t.r;
  if (gap > room) return c;
  c.wx = w.nx;
  c.wz = w.nz;
  const back = c.nx * w.nx + c.nz * w.nz;
  if (back < 0) {
    c.nx -= back * w.nx;
    c.nz -= back * w.nz;
    const n = hypot(c.nx, c.nz);
    if (n > 0.05) ((c.nx /= n), (c.nz /= n));
    else ((c.nx = w.nx), (c.nz = w.nz));
  }
  return c;
}
// How far to the side (sx, sz) somebody on foot at (x, z), whose way leads past
// some small thing, has to step to get by: 0 if nothing is in the way. They
// begin and end a little before and after it.
export function aside(x, z, sx, sz) {
  let lo = 0,
    hi = 0,
    left = true,
    right = true;
  for (let round = 0; round < 3; round++) {
    const before = hi - lo;
    for (const t of near(x, z).things) {
      if (t.base > 1 || t.top < 0.3 || t.kind === "gap") continue;
      // Its ends, seen along the way and to the side of it.
      const r = t.r + 0.3,
        far = r + 0.5,
        ax = t.ax - x,
        az = t.az - z,
        bx = t.bx - x,
        bz = t.bz - z,
        a0 = ax * sz - az * sx,
        b0 = bx * sz - bz * sx,
        a1 = ax * sx + az * sz,
        b1 = bx * sx + bz * sz;
      if (min(a0, b0) > far || max(a0, b0) < -far) continue;
      // The part of it that is near, from one side to the other.
      const at = (q) =>
          abs(b0 - a0) < 1e-6
            ? q < 0
              ? a1
              : b1
            : a1 + (b1 - a1) * min(1, max(0, (q * far - a0) / (b0 - a0))),
        s0 = at(-1),
        s1 = at(1),
        from = min(s0, s1) - r,
        to = max(s0, s1) + r;
      if (from > hi || to < lo) continue;
      const wall = t.wx * sx + t.wz * sz;
      // Not between it and its wall.
      if (wall > 0.5) left = false;
      if (wall < -0.5) right = false;
      lo = min(lo, from);
      hi = max(hi, to);
    }
    if (hi - lo === before) break;
  }
  if (!lo && !hi) return 0;
  const p = { x: 0, y: 0, z: 0 },
    free = (s) => {
      p.x = x + sx * s;
      p.z = z + sz * s;
      return s && !collide(p, -0.2).touch;
    },
    one = (left && -lo < hi) || !right ? lo : hi,
    other = one === lo ? hi : lo;
  const off = free(one) || !free(other) ? one : other;
  // Too far for a step: it is only brushed, at a corner.
  return abs(off) < 3 ? off : 0;
}
// 0..1 share of the segment that is clear of solids. Used by the camera.
let lo = 0,
  hi = 1;
function slab(o, d, mn, mx) {
  if (abs(d) < 1e-6) return o >= mn && o <= mx;
  let t0 = (mn - o) / d,
    t1 = (mx - o) / d;
  if (t0 > t1) {
    const k = t0;
    t0 = t1;
    t1 = k;
  }
  lo = max(lo, t0);
  hi = min(hi, t1);
  return lo <= hi;
}
// Can a blow pass between two bodies, or is something solid in the way?
export const canReach = (a, b) =>
  clearance(a.x, a.y + 1.1, a.z, b.x, b.y + 1.1, b.z, 0) >= 1;
const WAY = [];
// Posts narrower than `thin` both ways do not count. Whoever asks for many ways
// at once gives the first `n` of a `list` of the boxes near by, and looks at
// slopes in fewer steps.
export function clearance(
  ax,
  ay,
  az,
  bx,
  by,
  bz,
  pad = 0.35,
  thin = 0,
  list = within(
    min(ax, bx) - pad,
    max(ax, bx) + pad,
    min(az, bz) - pad,
    max(az, bz) + pad,
    WAY,
  ),
  n = list.length,
  steps = 14,
) {
  let t = 1;
  const lim = LIMIT + 0.25;
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az;
  if (abs(bx) > lim && dx)
    t = min(t, max(0, ((bx > 0 ? lim : -lim) - ax) / dx));
  if (abs(bz) > lim && dz)
    t = min(t, max(0, ((bz > 0 ? lim : -lim) - az) / dz));
  if (by > ROOF - 0.3 && dy > 0) t = min(t, max(0, (ROOF - 0.3 - ay) / dy));
  for (let i = 0; i < n; i++) {
    const b = list[i];
    if (b.hx < thin && b.hz < thin) continue;
    lo = 0;
    hi = t;
    if (
      slab(ax, dx, b.x - b.hx - pad, b.x + b.hx + pad) &&
      slab(ay, dy, b.base ? b.base - pad : -1, b.top + pad) &&
      slab(az, dz, b.z - b.hz - pad, b.z + b.hz + pad) &&
      lo > 0
    )
      t = min(t, lo);
  }
  // Slopes are not boxes, so step along the line instead.
  for (let k = 1; k <= steps; k++) {
    const f = k / steps;
    if (f > t) break;
    if (ay + dy * f < slopeTop(ax + dx * f, az + dz * f) + 0.2)
      return min(t, (k - 1) / steps);
  }
  return t;
}

useMap(MAPS[0].id);
