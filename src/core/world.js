// Collision data for the district. effects/city.js draws the same data, so art
// can be replaced without touching physics. +z is north, +x is west on screen
// when looking north; heights are metres above the plaza.
import { abs, max, min, hypot, clamp, sqrt } from "./math.js";
import { AIR } from "./config.js";
export const RADIUS = 0.45;
export const HEAD = 1.7; // clearance needed to pass under something
export const LIMIT = 47.5;
export const PERIMETER_TOP = 9;
// Curved banks run along the whole perimeter and feed skaters into the wall.
export const BANK = { from: 42, height: 2.4 };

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
// Overpass across the whole district, with a street underneath.
block(-28, 28, 14, 19, 5.4, "overpass", 4.8);
for (const s of [-1, 1]) {
  block(s * 29 - 1, s * 29 + 1, 14, 19, 5.4, "pier");
  for (const x of [9, 20])
    block(s * x - 0.6, s * x + 0.6, 15.9, 17.1, 4.8, "pillar");
}
// North skyline: every roof is a jump, a wallride or a pad from the next.
block(-38, -26, 24, 38, 8.4, "building");
block(-21, -10, 24, 36, 6.6, "building");
block(-6, 6, 26, 39, 10, "tower");
block(-4, 4, 31, 39, 15, "tower");
block(11, 22, 24, 35, 7.2, "building");
block(27, 38, 24, 38, 5, "building");
// South blocks, lower and joined by cables.
block(-37, -25, -38, -24, 4.4, "building");
block(-19, -8, -37, -27, 6.4, "building");
block(-2, 10, -38, -30, 3, "deck");
block(15, 26, -36, -24, 6, "building");
block(31, 38, -38, -22, 9, "building");
// Side streets: a ride wall facing a building makes a wall-kick alley.
for (const s of [-1, 1]) block(s * 30 - 0.5, s * 30 + 0.5, -9, 11, 5, "slab");
block(36, 41, -14, 8, 7, "building");
block(-41, -36, -6, 10, 5.8, "building");
// Billboards hang over the plaza's edges. Skaters pass beneath them.
for (const s of [-1, 1])
  block(s * 20 - 0.25, s * 20 + 0.25, -9, 9, 6.2, "billboard", 2);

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
wedge("x", 30, 42, 14, 19, 5.4, -1, "road");
wedge("x", -42, -30, 14, 19, 5.4, 1, "road");
wedge("z", -37, -25, -24, -12, 4.4, -1, "ramp");
wedge("z", -2, 10, -30, -21, 3, -1, "ramp");
for (const s of [-1, 1]) {
  wedge("z", s * 25 - 2, s * 25 + 2, -5, 0, 2, 1, "kicker");
  wedge("z", s * 25 - 2, s * 25 + 2, 0, 5, 2, -1, "kicker");
}
export const wedgeTop = (w, x, z) => {
  const d = w.axis === "x" ? x - w.x : z - w.z,
    h = w.axis === "x" ? w.hx : w.hz;
  return w.top * clamp((d * w.s + h) / (2 * h), 0, 1);
};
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
for (const s of [-1, 1]) {
  rail(s * 10, 0.85, -10, s * 10, 0.85, 10, "street");
  rail(s * 30, 5.1, -9, s * 30, 5.1, 11, "coping");
  rail(s * 30, 5.1, 11, s * 28.4, 5.5, 14, "line");
  // The long slide: tower crown, over the skyline, down to the ride wall.
  rail(s * 3.7, 15.1, 30.8, s * 29.9, 5.4, 12.6, "cable");
  rail(s * 3.85, 15.1, 32, s * 3.85, 15.1, 38.5, "coping");
  rail(s * 20, 6.3, -9, s * 20, 6.3, 9, "coping");
}
for (const z of [14.15, 18.85]) rail(-28, 5.5, z, 28, 5.5, z, "coping");
rail(11.15, 7.3, 25, 11.15, 7.3, 34, "coping");
rail(21.85, 7.3, 25, 21.85, 7.3, 34, "coping");
rail(-20.85, 6.7, 25, -20.85, 6.7, 35, "coping");
rail(-10.15, 6.7, 25, -10.15, 6.7, 35, "coping");
rail(15.15, 6.1, -35, 15.15, 6.1, -25, "coping");
rail(25.85, 6.1, -35, 25.85, 6.1, -25, "coping");
rail(-18.85, 6.5, -36, -18.85, 6.5, -28, "coping");
rail(-8.15, 6.5, -36, -8.15, 6.5, -28, "coping");
rail(30, 5.1, -9, 25.9, 6.1, -24, "line");
rail(-30, 5.1, -9, -18.9, 6.5, -27, "line");
rail(14.8, 6.1, -31, 5, 3.3, -34, "cable");
rail(-7.8, 6.5, -31, 3, 3.3, -34, "cable");
rail(31, 9.1, -23, 25.9, 6.2, -26, "cable");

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
pad(-14, -16, -13.5, -31);
pad(20.5, -14.5, 20.5, -29);
pad(3, 21.5, 16, 29.5);
pad(0, 17.4, 0, 28.6, 5.4);
pad(-24, 17.4, -31, 30, 5.4);
pad(18, 27, 1.2, 34, 7.2);
pad(-34, 24.8, -14, 30, 8.4);
pad(-17, 27, -1.2, 34, 6.6);
for (const s of [-1, 1]) pad(s * 33.3, 9, s * 24, 16.5);

// ---------------------------------------------------------------- objectives
// Tags are claimed by touching them. Wall tags need a wallride.
export const tags = [
  [-30, 3.1, 1, "wall"],
  [30, 3.1, 1, "wall"],
  [0, 15, 36, "roof"],
  [-33, 8.4, 32, "roof"],
  [33, 5, 32, "roof"],
  [-13.5, 6.4, -33.5, "roof"],
  [20.5, 6, -32.5, "roof"],
].map(([x, y, z, kind], id) => ({ id, x, y, z, kind }));
// Loot spots: x, z, "weapon" | "item" | a fixed weapon, and a grade from 0
// (street) to 4 (tower crown). Better grades roll better tiers.
export const loot = [
  [0, -10, "BAT", 0],
  [0, 4, "BOOMERANG", 0],
  [-15, 0, "weapon", 0],
  [15, 0, "weapon", 0],
  [-7, -9, "item", 0],
  [7, -9, "item", 0],
  [-10, 16.5, "item", 1],
  [10, 16.5, "weapon", 1],
  [0, -32, "weapon", 1],
  [8, -36, "item", 1],
  [-34, -35, "weapon", 1],
  [-28, -27, "item", 1],
  [29, 27, "item", 1],
  [36, 35, "weapon", 1],
  [-18.5, 33, "weapon", 2],
  [-12.5, 33.5, "item", 2],
  [13.5, 32.5, "weapon", 2],
  [20, 26, "item", 2],
  [-10, -29, "weapon", 2],
  [-17, -35, "item", 2],
  [17.5, -26.5, "weapon", 2],
  [24, -34.5, "item", 2],
  [38.5, -10, "weapon", 2],
  [38.5, 4, "item", 2],
  [-38.5, 7, "weapon", 2],
  [-38.5, -2, "item", 2],
  [-28.5, 34, "weapon", 3],
  [-35, 28, "item", 3],
  [4.6, 28, "weapon", 3],
  [-4.6, 28, "item", 3],
  [34.5, -34, "weapon", 3],
  [34.5, -26, "item", 3],
  [0, 33, "weapon", 4],
].map(([x, z, kind, grade]) => ({ x, z, kind, grade }));
// Practice run: one lap that uses every kind of terrain.
export const gates = [
  [10, 1.6, 4],
  [33.2, 2.6, -2],
  [20.5, 7, -29],
  [4, 4, -34],
  [-13.5, 7.4, -31],
  [-31, 3, -18],
  [-33.3, 2.6, 4],
  [-24, 6.4, 16.5],
  [-31, 9.4, 31],
  [-14, 7.6, 30],
  [0, 16, 35],
  [22, 9.6, 18.2],
  [0, 1.2, 0],
].map(([x, y, z]) => ({ x, y, z }));

// ---------------------------------------------------------------- ground
export function baseAt(x, z) {
  const t = clamp(
    (max(abs(x), abs(z)) - BANK.from) / (LIMIT - BANK.from),
    0,
    1,
  );
  return BANK.height * t * t;
}
// Highest sloped surface at a point, whatever the height of the asker.
export function slopeTop(x, z) {
  let h = baseAt(x, z);
  for (const w of wedges)
    if (abs(x - w.x) <= w.hx && abs(z - w.z) <= w.hz)
      h = max(h, wedgeTop(w, x, z));
  return h;
}
// Banks and ramps under a skater whose feet are at height y.
export function slopeAt(x, z, y) {
  let h = baseAt(x, z);
  for (const w of wedges) {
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
  for (const b of boxes)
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
  let c = 1e9;
  for (const b of boxes)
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
const beside = (b, y) => y < b.top - 0.4 && y + HEAD > b.base;
// The solid other than `skip` that a skater at p has run into, if any.
export function blocker(p, skip) {
  for (const b of boxes)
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
  for (const b of boxes) {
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
  for (const w of wedges) {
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
export function clearance(ax, ay, az, bx, by, bz, pad = 0.35) {
  let t = 1;
  const lim = LIMIT + 0.25;
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az;
  if (abs(bx) > lim && dx)
    t = min(t, max(0, ((bx > 0 ? lim : -lim) - ax) / dx));
  if (abs(bz) > lim && dz)
    t = min(t, max(0, ((bz > 0 ? lim : -lim) - az) / dz));
  for (const b of boxes) {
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
  for (let k = 1; k <= 14; k++) {
    const f = k / 14;
    if (f > t) break;
    if (ay + dy * f < slopeTop(ax + dx * f, az + dz * f) + 0.2)
      return min(t, (k - 1) / 14);
  }
  return t;
}
