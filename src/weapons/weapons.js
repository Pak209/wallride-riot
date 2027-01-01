// Pickups on the map and everything that flies: the boomerang and pellets.
import { TIERS, LOOT, COMBAT } from "../core/config.js";
import {
  sin,
  cos,
  abs,
  max,
  min,
  hypot,
  damp,
  dist,
  angle,
  wrap,
  against,
} from "../core/math.js";
import { near, slopeTop, groundAt, LIMIT, loot } from "../core/world.js";
import { strikeDrones } from "../core/rush.js";
import { hit } from "../combat/combat.js";
import {
  WEAPON,
  ITEMS,
  isWeapon,
  roll,
  take,
  spend,
  sync,
} from "../items/bag.js";
export { WEAPON };
export const tierDamage = (a) => TIERS[a.tier].damage;
const flying = (id, o) => ({
  id,
  up: 2.5,
  arc: 4,
  stun: 0.4,
  stop: 0.045,
  heavy: false,
  ...o,
});
export const RING_MOVE = flying("ring", { dmg: WEAPON.BOOMERANG.power, kb: 3 });
export const PELLET_MOVE = flying("pellet", {
  dmg: WEAPON.SLINGSHOT.power,
  kb: 4,
  up: 1.5,
  stun: 0.28,
  stop: 0.03,
});

export const dropHeight = (x, z) => groundAt(x, z, 99);
export const newDrops = () =>
  loot.map((spot) => ({
    spot,
    x: spot.x,
    y: dropHeight(spot.x, spot.z),
    z: spot.z,
    grade: spot.grade,
    type: spot.kind,
    tier: 0,
    luck: 1,
    ready: 0,
    fresh: true, // roll new contents before it is shown
  }));
export const newShot = () => ({
  live: false,
  back: false,
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  age: 0,
  seen: 0,
  hitMask: 0,
  tier: 0,
  turned: false,
  target: null,
});
export const newPellets = () =>
  Array.from({ length: 24 }, () => ({
    live: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    age: 0,
    tier: 0,
    owner: null,
  }));
// Best rival inside a cone, nearest to the line of aim.
function aimAt(a, sim, range, cone, level) {
  let best = null,
    score = cone;
  for (const b of sim.team) {
    if (!against(a, b) || dist(a, b) > range) continue;
    if (level && abs(b.y - a.y) > dist(a, b) + 2) continue;
    const off = abs(wrap(angle(a, b) - a.yaw));
    if (b === a.lock && off < cone * 2) return b;
    if (off < score) ((score = off), (best = b));
  }
  return best;
}
export function throwRing(a, sim) {
  const best = aimAt(a, sim, 18, 0.6, false);
  Object.assign(a.shot, {
    live: true,
    back: false,
    x: a.x,
    y: a.y,
    z: a.z,
    age: 0,
    seen: 0,
    tier: a.tier,
    target: best,
    yaw: best ? angle(a, best) : a.yaw,
  });
  spend(a, sim);
  sim.emit("throw", a);
}
export function fireSling(a, sim) {
  const w = WEAPON.SLINGSHOT;
  let q = sim.pellets[0];
  for (const p of sim.pellets)
    if (!p.live) {
      q = p;
      break;
    }
  const b = aimAt(a, sim, w.reach, w.aim, true),
    d = b ? dist(a, b) : w.reach,
    t = d / w.speed;
  let yaw = a.yaw,
    rise = 0;
  if (b) {
    // Lead the target by half its travel, so a change of line still dodges.
    const tx = b.x + b.mx * t * 0.5,
      tz = b.z + b.mz * t * 0.5;
    yaw = Math.atan2(tx - a.x, tz - a.z);
    rise = (b.y - a.y) / max(t, 0.05);
  }
  q.live = true;
  q.age = 0;
  q.owner = a;
  q.tier = a.tier;
  q.x = a.x + sin(yaw) * 0.6;
  q.y = a.y + 1.2;
  q.z = a.z + cos(yaw) * 0.6;
  q.vx = sin(yaw) * w.speed;
  q.vz = cos(yaw) * w.speed;
  q.vy = rise;
  spend(a, sim);
  sim.emit("shoot", a);
}
export const spendGear = spend;
// Is a small object at this point inside something solid?
export function solidAt(x, y, z) {
  if (max(abs(x), abs(z)) > LIMIT - 0.5 || slopeTop(x, z) > y + 0.2)
    return true;
  for (const b of near(x, z).boxes)
    if (y < b.top && y > b.base && abs(x - b.x) < b.hx && abs(z - b.z) < b.hz)
      return true;
  return false;
}
// No room for this, and none of the same kind to compare it with.
const full = (a, d) =>
  isWeapon(d.type)
    ? a.bag[1] && a.bag[2] && !a.bag.some((s) => s && s.kind === d.type)
    : a.bag[3] && a.bag[4];
export function weaponTick(sim, dt) {
  for (const d of sim.drops) {
    if (sim.time < d.ready) continue;
    if (d.fresh) {
      if (sim.remote) continue; // the host rolls
      const r = roll(d.spot, sim.random);
      d.type = r.type;
      d.tier = r.tier;
      d.luck = sim.random(); // one draw per find, so waiting on it is no help
      d.fresh = false;
    }
    for (const a of sim.team) {
      // Crews fight with what they brought; the finds are the player's. The
      // course's holograms leave them lying too.
      if (
        !a.hp ||
        a.side ||
        a.holo ||
        dist(d, a) > LOOT.reach + a.mods.magnet ||
        a.y < d.y - 0.5 - a.mods.magnet ||
        a.y > d.y + 1.4 + a.mods.magnet
      )
        continue;
      if (sim.remote) {
        if (full(a, d)) a.near = d; // the host hands out finds
        continue;
      }
      const tier = d.tier;
      if (tier < 4 && d.luck < a.mods.lucky) d.tier++;
      if (!take(a, d, a.intent.swap, sim)) {
        d.tier = tier;
        if (full(a, d)) a.near = d; // offered to the HUD: hold swap to trade
        continue;
      }
      d.ready = sim.time + LOOT.respawn[d.grade];
      d.fresh = true;
      sim.emit("pickup", a, d, d.type, d.tier);
      break;
    }
  }
  for (const a of sim.team) ringTick(a, sim, dt);
  for (const q of sim.pellets) if (q.live) pelletTick(q, sim, dt);
}
function pelletTick(q, sim, dt) {
  const w = WEAPON.SLINGSHOT,
    a = q.owner;
  q.age += dt;
  // Two steps a tick: fast shots must not pass through thin walls.
  for (let k = 0; k < 2; k++) {
    q.vy -= 4 * dt * 0.5;
    q.x += q.vx * dt * 0.5;
    q.y += q.vy * dt * 0.5;
    q.z += q.vz * dt * 0.5;
    if (q.age > 0.9 || solidAt(q.x, q.y, q.z)) {
      q.live = false;
      sim.emit("pelletEnd", a, null, q);
      return;
    }
    if (
      strikeDrones(
        sim,
        a,
        q.x,
        q.y - 1,
        q.z,
        0.4,
        w.power * TIERS[q.tier].damage,
      )
    ) {
      q.live = false;
      return;
    }
    for (const b of sim.team) {
      if (
        !against(a, b) ||
        hypot(b.x - q.x, b.z - q.z) > w.radius ||
        q.y < b.y - 0.2 ||
        q.y > b.y + 2.1
      )
        continue;
      q.live = false;
      const r = hit(a, b, PELLET_MOVE, sim, {
        power: TIERS[q.tier].damage,
        yaw: Math.atan2(q.vx, q.vz),
      });
      if (r === "parried") a.stun = 0;
      if (!r) q.live = true; // dodged clean through
      if (!q.live) return;
    }
  }
}
function ringTick(a, sim, dt) {
  const q = a.shot;
  if (!q.live) return;
  if (!a.hp) {
    q.live = false;
    return;
  }
  const w = WEAPON.BOOMERANG;
  q.age += dt;
  let blocked =
    max(abs(q.x), abs(q.z)) > LIMIT - 0.5 || slopeTop(q.x, q.z) > q.y + 1.2;
  for (const b of near(q.x, q.z).boxes)
    if (
      q.y + 1 < b.top &&
      q.y + 1 > b.base &&
      abs(q.x - b.x) < b.hx &&
      abs(q.z - b.z) < b.hz
    )
      blocked = true;
  if (!q.back && (q.age > w.outTime || blocked)) {
    q.back = true;
    sim.emit("ringTurn", a);
  }
  if (q.back && !q.turned) ((q.turned = true), (q.seen = 0));
  if (!q.back) q.turned = false;
  if (q.back && (dist(q, a) < 1.2 || q.age > 2)) {
    q.live = false;
    a.power = min(100, a.power + 5);
    a.catchT = COMBAT.catches;
    sync(a);
    sim.emit("catch", a);
    return;
  }
  const yaw = q.back ? angle(q, a) : q.yaw,
    v = dt * (q.back ? w.back : w.out);
  q.x += sin(yaw) * v;
  q.z += cos(yaw) * v;
  q.y = damp(q.y, q.back ? a.y : q.target ? q.target.y : q.y, 10, dt);
  q.hitMask = q.seen;
  strikeDrones(
    sim,
    a,
    q.x,
    q.y,
    q.z,
    0.8,
    w.power * TIERS[q.tier].damage,
    7,
    q,
  );
  q.seen = q.hitMask;
  for (const b of sim.team)
    if (
      against(a, b) &&
      !(q.seen & (1 << b.id)) &&
      dist(q, b) < w.radius &&
      abs(q.y - b.y) < 2
    ) {
      q.seen |= 1 << b.id;
      const power = TIERS[q.tier].damage;
      if (hit(a, b, RING_MOVE, sim, { power, yaw }) === "parried") {
        q.live = false;
        a.stun = 0;
        break;
      }
    }
}
