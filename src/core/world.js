// Collision data for the arena. effects/terrain.js draws the same data, so art
// can be replaced without touching physics.
import { abs, max, hypot, clamp } from "./math.js";
export const RADIUS = 0.45;
export const LIMIT = 35.5;
export const PERIMETER_TOP = 8.5;
// Curved banks run along the whole perimeter and feed skaters into the wall.
export const BANK = { from: 30, height: 2.4 };
// Shallow banks against the inner faces of the rooftops, tapered at the ends.
export const APRON = {
  from: 11,
  to: 14,
  height: 1.2,
  z0: 11,
  z1: 27,
  taper: 2.5,
};
const box = (x, z, hx, hz, top, kind) => ({ x, z, hx, hz, top, kind });
export const boxes = [];
for (const sx of [-1, 1])
  for (const sz of [-1, 1])
    boxes.push(box(sx * 28.5, sz * 19, 0.5, 8, 4.6, "slab"));
for (const sz of [-1, 1]) boxes.push(box(0, sz * 31.75, 7, 3.75, 3, "deck"));
for (const sx of [-1, 1])
  for (const sz of [-1, 1])
    boxes.push(box(sx * 18, sz * 19, 4, 6, 4.4, "roof"));
boxes.forEach((b, i) => (b.id = i));
// Ramps rise along z towards `s`. Their sides are walls.
export const wedges = [];
const wedge = (x, hx, from, to, top, s, kind) =>
  wedges.push({
    id: wedges.length,
    x,
    hx,
    z: (s * (from + to)) / 2,
    hz: (to - from) / 2,
    top,
    s,
    kind,
    wedge: true,
  });
for (const s of [-1, 1]) {
  for (const sx of [-1, 1]) {
    wedge(sx * 18, 4, 3, 13, 4.4, s, "roof");
    wedge(sx * 26, 2, -5, 0, 2, -s, "kicker");
  }
  wedge(0, 7, 21, 28, 3, s, "deck");
}
export const wedgeTop = (w, z) =>
  w.top * clamp(((z - w.z) * w.s + w.hz) / (2 * w.hz), 0, 1);
// Height of a solid's upper edge beside the point z.
export const topOf = (b, z) => (b.wedge ? wedgeTop(b, z) : b.top);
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
for (const s of [-1, 1]) rail(s * 10, 0.85, -10, s * 10, 0.85, 10, "street");
for (const sx of [-1, 1])
  for (const sz of [-1, 1]) {
    rail(sx * 28.5, 4.7, sz * 11, sx * 28.5, 4.7, sz * 27, "coping");
    rail(sx * 28.2, 4.7, sz * 27.6, sx * 7.4, 3.15, sz * 30.2, "line");
    for (const x of [14.15, 21.85])
      rail(sx * x, 4.5, sz * 13, sx * x, 4.5, sz * 25, "coping");
    rail(sx * 14.15, 0.35, sz * 3.4, sx * 14.15, 4.5, sz * 12.8, "ledge");
  }
// Cables cross the court from roof to roof, sagging in the middle.
for (const sz of [-1, 1])
  for (const sx of [-1, 1])
    rail(sx * 14.3, 4.7, sz * 19, 0, 3.7, sz * 19, "cable");
// Smooth ground: flat court, perimeter banks and rooftop aprons.
export function baseAt(x, z) {
  const ax = abs(x),
    az = abs(z);
  let t = clamp((max(ax, az) - BANK.from) / (LIMIT - BANK.from), 0, 1);
  let h = BANK.height * t * t;
  const A = APRON;
  if (ax > A.from && ax <= A.to && az > A.z0 && az < A.z1) {
    t = (ax - A.from) / (A.to - A.from);
    const end = clamp(Math.min(az - A.z0, A.z1 - az) / A.taper, 0, 1);
    h = max(h, A.height * t * t * end);
  }
  return h;
}
// The solid other than `skip` that a skater at p has run into, if any.
export function blocker(p, skip) {
  for (const b of boxes)
    if (
      b !== skip &&
      p.y < b.top - 0.4 &&
      abs(p.x - b.x) < b.hx + RADIUS - 0.02 &&
      abs(p.z - b.z) < b.hz + RADIUS - 0.02
    )
      return b;
  return null;
}
// Highest sloped surface at a point, whatever the height of the asker.
export function slopeTop(x, z) {
  let h = baseAt(x, z);
  for (const w of wedges)
    if (abs(x - w.x) <= w.hx && abs(z - w.z) <= w.hz)
      h = max(h, wedgeTop(w, z));
  return h;
}
// Ground under a skater whose feet are at height y.
export function groundAt(x, z, y) {
  let h = baseAt(x, z);
  for (const w of wedges) {
    if (abs(x - w.x) > w.hx + 0.1 || abs(z - w.z) > w.hz) continue;
    const top = wedgeTop(w, z);
    if (top > h && y >= top - 0.6) h = top;
  }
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
// Pushes p out of solids and reports the wall touched within `margin`.
const contact = {
  hit: false,
  touch: false,
  nx: 0,
  nz: 0,
  top: 0,
  id: 0,
  box: null,
};
export function collide(p, margin = 0) {
  contact.hit = contact.touch = false;
  let best = margin;
  const note = (gap, nx, nz, top, id, b) => {
    if (gap < 0) contact.touch = true;
    if (gap <= best) {
      best = gap;
      contact.hit = true;
      contact.nx = nx;
      contact.nz = nz;
      contact.top = top;
      contact.id = id;
      contact.box = b;
    }
  };
  for (const b of boxes) {
    if (p.y > b.top - 0.4) continue;
    const dx = p.x - b.x,
      dz = p.z - b.z;
    const gx = abs(dx) - b.hx - RADIUS,
      gz = abs(dz) - b.hz - RADIUS;
    if (gx > margin || gz > margin) continue;
    if (gx > gz) {
      if (gz > -RADIUS * 0.5 && gx >= 0) continue;
      const s = dx < 0 ? -1 : 1;
      note(gx, s, 0, b.top, s > 0 ? b.id * 4 + 10 : b.id * 4 + 11, b);
      if (gx < 0) p.x = b.x + s * (b.hx + RADIUS);
    } else {
      if (gx > -RADIUS * 0.5 && gz >= 0) continue;
      const s = dz < 0 ? -1 : 1;
      note(gz, 0, s, b.top, s > 0 ? b.id * 4 + 12 : b.id * 4 + 13, b);
      if (gz < 0) p.z = b.z + s * (b.hz + RADIUS);
    }
  }
  for (const w of wedges) {
    if (abs(p.z - w.z) > w.hz) continue;
    const top = wedgeTop(w, p.z);
    if (p.y > top - 0.6) continue;
    const dx = p.x - w.x,
      gap = abs(dx) - w.hx - RADIUS;
    if (gap > margin) continue;
    if (gap < -1.2) {
      p.y = top; // far inside: stand on it rather than jump sideways
      continue;
    }
    const s = dx < 0 ? -1 : 1;
    note(gap, s, 0, top, 200 + w.id * 2 + (s > 0 ? 1 : 0), w);
    if (gap < 0) p.x = w.x + s * (w.hx + RADIUS);
  }
  if (abs(p.x) > LIMIT - margin) {
    const s = p.x < 0 ? -1 : 1,
      gap = LIMIT - abs(p.x);
    note(gap, -s, 0, PERIMETER_TOP, s > 0 ? 0 : 1, null);
    p.x = clamp(p.x, -LIMIT, LIMIT);
  }
  if (abs(p.z) > LIMIT - margin) {
    const s = p.z < 0 ? -1 : 1,
      gap = LIMIT - abs(p.z);
    note(gap, 0, -s, PERIMETER_TOP, s > 0 ? 2 : 3, null);
    p.z = clamp(p.z, -LIMIT, LIMIT);
  }
  return contact;
}
// 0..1 share of the segment that is clear of solids. Used by the camera.
export function clearance(ax, ay, az, bx, by, bz, pad = 0.35) {
  let t = 1;
  const lim = 35.75;
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az;
  if (abs(bx) > lim && dx)
    t = Math.min(t, max(0, ((bx > 0 ? lim : -lim) - ax) / dx));
  if (abs(bz) > lim && dz)
    t = Math.min(t, max(0, ((bz > 0 ? lim : -lim) - az) / dz));
  for (const b of boxes) {
    let lo = 0,
      hi = t,
      ok = true;
    for (const [o, d, mn, mx] of [
      [ax, dx, b.x - b.hx - pad, b.x + b.hx + pad],
      [ay, dy, -1, b.top + pad],
      [az, dz, b.z - b.hz - pad, b.z + b.hz + pad],
    ]) {
      if (abs(d) < 1e-6) {
        if (o < mn || o > mx) ok = false;
        continue;
      }
      let t0 = (mn - o) / d,
        t1 = (mx - o) / d;
      if (t0 > t1) [t0, t1] = [t1, t0];
      lo = max(lo, t0);
      hi = Math.min(hi, t1);
      if (lo > hi) ok = false;
    }
    if (ok && lo > 0) t = Math.min(t, lo);
  }
  // Slopes are not boxes, so step along the line instead.
  for (let k = 1; k <= 14; k++) {
    const f = k / 14;
    if (f > t) break;
    if (ay + dy * f < slopeTop(ax + dx * f, az + dz * f) + 0.2)
      return Math.min(t, (k - 1) / 14);
  }
  return t;
}
