// Rushes: something new to chase every half minute or so, and to fight over.
//   drones  three couriers fly about; smash them for volts and gear
//   race    a line of rings; the first skater through them all wins
//   crown   hold it to earn, hit the holder hard to take it
// Winning pays in score, volts, XP and hype, which doubles all points.
// The training course's guide (holo 2) is only shown: it takes no part.
// Pure simulation, no DOM or Three.js.
import { RUSH, POWER, TIERS, FUEL } from "./config.js";
import { sin, cos, abs, min, max, hypot, atan2, wrap, damp } from "./math.js";
import { gates, loot, groundAt, clearance } from "./world.js";
import { capOf } from "../movement/skate.js";
import { refuel } from "../movement/fuel.js";
import { take, ITEMS, WEAPON } from "../items/bag.js";
import { pay } from "./score.js";

export const KINDS = ["", "drones", "race", "crown"];
export const DRONES = [
  { name: "Volt drone", color: 0xffc62b },
  { name: "Supply drone", color: 0x19e3f2 },
  { name: "Gold drone", color: 0xff5ad0 },
];
const newDrone = () => ({
  live: false,
  type: 0,
  x: 0,
  y: 0,
  z: 0,
  tx: 0, // where it is flying to
  ty: 0,
  tz: 0,
  yaw: 0,
  v: 0,
  hp: 0,
  hurt: 0,
});
export const newRush = () => ({
  kind: 0,
  wait: 0, // seconds of warning left before it starts
  left: 0,
  next: RUSH.first,
  last: 0,
  count: 0,
  path: Array(RUSH.rings).fill(-1), // gates of the race, in order
  drones: Array.from({ length: RUSH.drones }, newDrone),
  x: 0, // the crown, while nobody has it
  y: 0,
  z: 0,
  holder: null,
  safe: 0,
});
// `later`: seconds from now at which the closing ring must still hold it.
const inside = (sim, p, room = 5, later = 0) =>
  hypot(p.x, p.z) < sim.zoneAt(sim.time + later) - room;
// Places worth flying over or fighting for.
const spots = () => loot;
export const ringAt = (r, i) => (r.path[i] >= 0 ? gates[r.path[i]] : null);
export const ringCount = (r) => {
  let n = 0;
  while (n < r.path.length && r.path[n] >= 0) n++;
  return n;
};

// ------------------------------------------------------------------ start
function begin(sim, r) {
  const kinds = sim.script
    ? [sim.script.rush]
    : [1, 2, 3].filter((k) => k !== r.last);
  let kind = kinds[(sim.random() * kinds.length) | 0];
  if (kind === 2 && !layRace(sim, r)) kind = r.last === 1 ? 3 : 1;
  r.kind = r.last = kind;
  r.count++;
  r.wait = RUSH.warn;
  r.left = RUSH.time[kind];
  r.holder = null;
  for (const a of sim.team) a.ring = 0;
  if (kind === 1)
    r.drones.forEach((d, i) => {
      const s = pickSpot(sim, null) || { x: 0, z: 0 };
      Object.assign(d, newDrone(), {
        live: true,
        type: i === 0 && sim.random() < RUSH.gold ? 2 : i === 2 ? 1 : 0,
        x: s.x,
        z: s.z,
        y: groundAt(s.x, s.z, 99) + 14,
      });
      d.hp = RUSH.droneHp * (d.type === 2 ? 1.5 : 1);
      aimDrone(sim, d);
    });
  else if (kind === 3) {
    const s = pickSpot(sim, null, r.wait + r.left) || { x: 0, z: 0 };
    r.x = s.x;
    r.z = s.z;
    r.y = groundAt(s.x, s.z, 99);
  }
  sim.emit("rush", null, null, KINDS[kind], RUSH.warn);
}
// Consecutive gates make a line people can skate. Run it either way.
function layRace(sim, r) {
  const n = gates.length,
    from = (sim.random() * n) | 0,
    step = sim.random() < 0.5 ? 1 : n - 1;
  r.path.fill(-1);
  const end = RUSH.warn + RUSH.time[2]; // the ring must still hold them then
  let k = 0;
  for (let i = 0; i < n && k < r.path.length; i++) {
    const g = (from + i * step) % n;
    if (inside(sim, gates[g], 8, end)) r.path[k++] = g;
  }
  return k >= RUSH.fewest;
}
// A little way off from whoever may chase it, but never across the arena:
// within RUSH.far of one of them, as long as there is such a place at all.
function pickSpot(sim, d, later = 0) {
  const all = spots();
  let best = null,
    score = -1e9,
    nearest = null,
    least = 1e9;
  for (const s of all) {
    if (!inside(sim, s, 5, later)) continue;
    let near = 1e9,
      v = sim.random() * 12;
    for (const a of sim.team)
      if (a.hp && !a.side && a.holo !== 2)
        near = min(near, hypot(a.x - s.x, a.z - s.z));
    if (near < least) ((least = near), (nearest = s));
    if (near > RUSH.far) continue;
    v += min(near, 18) * 0.6;
    if (d) {
      const y = groundAt(s.x, s.z, 99) + RUSH.hover;
      if (hypot(s.x - d.x, s.z - d.z) < 8) v -= 20;
      if (clearance(d.x, d.y, d.z, s.x, y, s.z, 0.6) < 1) v -= 30;
      // Mostly over the street, where everybody can reach it.
      v -= y * RUSH.highCost;
    }
    if (v > score) ((score = v), (best = s));
  }
  return best || nearest;
}
function aimDrone(sim, d) {
  const s = pickSpot(sim, d);
  if (!s) return ((d.tx = d.tz = 0), (d.ty = 3));
  d.tx = s.x;
  d.tz = s.z;
  d.ty = groundAt(s.x, s.z, 99) + RUSH.hover;
}

// ------------------------------------------------------------------- tick
function stop(sim, r) {
  r.kind = 0;
  r.holder = null;
  for (const d of r.drones) d.live = false;
  r.next = sim.time + (sim.script ? RUSH.storyGap : RUSH.gap);
}
export function rushTick(sim, dt) {
  const r = sim.rush;
  for (const a of sim.team) if (a.hypeT > 0) a.hypeT = max(0, a.hypeT - dt);
  if (!r.kind) {
    if (!sim.remote && sim.time >= r.next) begin(sim, r);
    return;
  }
  if (r.wait > 0) {
    r.wait = max(0, r.wait - dt);
    if (r.kind === 1) for (const d of r.drones) fly(sim, d, dt, true);
    return;
  }
  r.left -= dt;
  if (r.kind === 1) {
    let live = 0;
    for (const d of r.drones) if (d.live) (live++, fly(sim, d, dt, false));
    if (!live && !sim.remote) return stop(sim, r);
  } else if (r.kind === 2) raceRings(sim, r);
  else crownTick(sim, r, dt);
  if (r.kind && r.left <= 0 && !sim.remote) {
    if (r.kind === 3 && r.holder) win(sim, r.holder, "Crown", RUSH.crown);
    else sim.emit("rushEnd", null, null, KINDS[r.kind]);
    stop(sim, r);
  }
}
// The prize for coming out on top of a rush.
function win(sim, a, label, prize) {
  a.hypeT = RUSH.hype;
  a.tally.purse += prize.volts;
  a.tally.xp += prize.xp;
  a.tally.rushes++;
  a.power = POWER.max;
  refuel(a, FUEL.tank * 9);
  sim.emit("rushWon", a, null, label, prize.volts);
  pay(sim, a, "goal", label, prize.score);
}

// ----------------------------------------------------------------- drones
function fly(sim, d, dt, arriving) {
  if (!d.live) return;
  d.hurt = max(0, d.hurt - dt);
  let near = 99;
  for (const a of sim.team)
    if (a.hp && a.holo !== 2)
      near = min(near, hypot(a.x - d.x, a.y + 1 - d.y, a.z - d.z));
  const dx = d.tx - d.x,
    dz = d.tz - d.z,
    far = hypot(dx, dz);
  // They bolt when somebody closes in, but a boosting skater is faster.
  // A fresh hit leaves one stunned and easy to follow up.
  const want = d.hurt > 0 ? 2 : near < RUSH.scare ? RUSH.flee : RUSH.cruise;
  d.v = damp(d.v, want, d.hurt > 0 ? 14 : 3, dt);
  d.yaw = wrap(d.yaw + wrap(atan2(dx, dz) - d.yaw) * (1 - Math.exp(-5 * dt)));
  const step = min(d.v * dt, far);
  // Over whatever is on the way, never through it: climb in good time, and
  // wait at the wall while still too low.
  let over = 0;
  if (far > 0.01) {
    const ux = dx / far,
      uz = dz / far;
    for (let k = 1; k <= 4; k++) {
      const q = min(far, k * RUSH.ahead);
      over = max(over, groundAt(d.x + ux * q, d.z + uz * q, 99) + 1.4);
      if (k > 1) continue;
      if (over - 0.2 > d.y) break;
      d.x += ux * step;
      d.z += uz * step;
    }
  }
  // Stay above whatever is below, and come down to meet people.
  const floor = groundAt(d.x, d.z, 99) + 1.2,
    y = max(floor, over, far > 12 ? d.ty + 1.5 : d.ty),
    aim = arriving ? max(y, d.ty + 3) : y;
  d.y = max(floor, damp(d.y, aim, over > d.y ? RUSH.climb : 2.2, dt));
  if (far < 1.5 && !sim.remote) aimDrone(sim, d);
}
// Damage from a blow, a boomerang or a pellet. True if it touched.
export function strikeDrones(
  sim,
  a,
  x,
  y,
  z,
  reach,
  dmg,
  arc = 7,
  bits = null,
) {
  const r = sim.rush;
  // Crews spare their own drones.
  if (!r || r.kind !== 1 || r.wait > 0 || a.side || a.holo === 2) return false;
  let any = false;
  for (let i = 0; i < r.drones.length; i++) {
    const d = r.drones[i];
    if (!d.live || (bits && bits.hitMask & (1 << (8 + i)))) continue;
    const far = hypot(d.x - x, d.z - z);
    if (far > reach + RUSH.size || abs(d.y - 1 - y) > 2.6) continue;
    if (far > 1 && arc < 3 && abs(wrap(atan2(d.x - x, d.z - z) - a.yaw)) > arc)
      continue;
    if (bits) bits.hitMask |= 1 << (8 + i);
    any = true;
    a.power = min(POWER.max, a.power + 5);
    a.hitT = 0.5;
    if (sim.remote) continue; // the host keeps the drone's health
    d.hp -= dmg;
    d.hurt = 0.4;
    a.tally.purse += RUSH.chip;
    sim.emit("zap", a, null, d, dmg);
    if (d.hp <= 0) scrap(sim, a, d);
  }
  return any;
}
function scrap(sim, a, d) {
  d.live = false;
  const prize = RUSH.prize[d.type];
  a.tally.purse += prize.volts;
  a.tally.xp += prize.xp;
  a.tally.rushes++;
  sim.emit("scrap", a, null, d, d.type);
  pay(sim, a, "goal", DRONES[d.type].name, prize.score);
  if (d.type === 1) {
    const list = Object.keys(sim.random() < 0.65 ? ITEMS : WEAPON),
      find = {
        type: list[(sim.random() * list.length) | 0],
        tier: 2 + ((sim.random() * (TIERS.length - 2)) | 0),
      };
    if (take(a, find, false, sim))
      sim.emit("pickup", a, null, find.type, find.tier);
    else a.hp = min(a.maxHp, a.hp + RUSH.heal); // no room: patched up instead
  } else if (d.type === 2) a.hypeT = RUSH.hype;
}
// Nearest drone in front, so swings home in on it like on a rival.
export function droneNear(sim, a, range, face) {
  const r = sim.rush;
  if (!r || r.kind !== 1 || r.wait > 0 || a.side || a.holo === 2) return null;
  let best = null,
    score = range;
  for (const d of r.drones) {
    if (!d.live || abs(d.y - 1 - a.y) > 3) continue;
    const far = hypot(d.x - a.x, d.z - a.z);
    const off = abs(wrap(atan2(d.x - a.x, d.z - a.z) - face));
    if (far > 2.4 && off > RUSH.assistArc) continue;
    if (far < score) ((score = far), (best = d));
  }
  return best;
}

// ------------------------------------------------------------------- race
function raceRings(sim, r) {
  const n = ringCount(r);
  for (const a of sim.team) {
    if (!a.hp || a.stun || a.down || a.ring >= n || a.holo === 2) continue;
    const g = ringAt(r, a.ring);
    if (hypot(a.x - g.x, a.y + 1 - g.y, a.z - g.z) > RUSH.ringSize) continue;
    if (sim.remote) continue; // the host decides who was first
    a.ring++;
    // Through the ring: a shove forward, some turbo and a little power.
    a.turboT = max(a.turboT, RUSH.ringTurbo);
    a.power = min(POWER.max, a.power + RUSH.ringPower);
    a.boostCool = 0;
    refuel(a, FUEL.pad);
    surge(a);
    a.tally.xp += RUSH.ringXp;
    sim.emit("ring", a, null, a.ring, n);
    pay(sim, a, "goal", "Ring", RUSH.ringScore * a.ring);
    if (a.ring >= n) {
      win(sim, a, "Race", RUSH.race);
      stop(sim, r);
      return;
    }
  }
}
function surge(a) {
  if (a.mode === "grind") {
    a.rv += Math.sign(a.rv) * RUSH.surge;
    return;
  }
  if (a.mode === "wall") {
    a.wt += Math.sign(a.wt || 1) * RUSH.surge;
    return;
  }
  const sp = hypot(a.vx, a.vz),
    n = min(capOf(a), sp + RUSH.surge);
  if (sp > 1) ((a.vx *= n / sp), (a.vz *= n / sp));
  else ((a.vx = sin(a.yaw) * n), (a.vz = cos(a.yaw) * n));
}

// ------------------------------------------------------------------ crown
function crownTick(sim, r, dt) {
  r.safe = max(0, r.safe - dt);
  const h = r.holder;
  if (h) {
    r.x = h.x;
    r.y = h.y;
    r.z = h.z;
    if (!h.hp) {
      r.holder = null;
      r.y = groundAt(h.x, h.z, h.y);
      return;
    }
    // Paid in whole lumps so the score does not tick every frame.
    h.crownT += dt;
    if (h.crownT >= 1 && !sim.remote) {
      h.crownT -= 1;
      h.tally.purse += RUSH.holdVolts;
      h.tally.xp += RUSH.holdXp;
      pay(sim, h, "goal", "Crown", RUSH.holdScore);
    }
    return;
  }
  if (sim.remote || r.safe) return;
  for (const a of sim.team)
    if (
      a.hp &&
      !a.stun &&
      !a.down &&
      a.holo !== 2 &&
      hypot(a.x - r.x, a.z - r.z) < RUSH.grab &&
      abs(a.y - r.y) < 2.5
    )
      return crownTo(sim, r, a);
}
function crownTo(sim, r, a) {
  const from = r.holder;
  r.holder = a;
  r.safe = RUSH.safe;
  a.crownT = 0;
  sim.emit("crown", a, from);
}
// Any clean hit on the holder passes the crown on.
export function rushEvent(sim, type, a, b) {
  const r = sim.rush;
  if (
    !r ||
    r.kind !== 3 ||
    sim.remote ||
    r.holder !== b ||
    !a ||
    a === b ||
    a.holo === 2
  )
    return;
  if (type === "hit" && r.safe) return;
  if ((type === "hit" || type === "ko" || type === "splat") && a.hp)
    crownTo(sim, r, a);
}
// Where a skater should be heading, for the screen and for bots.
const spot = { x: 0, y: 0, z: 0, d: 0, thing: null };
export function rushGoal(sim, a) {
  const r = sim.rush;
  if (!r || !r.kind || (r.kind === 1 && a.side) || a.holo === 2) return null;
  let t = null;
  if (r.kind === 1) {
    let best = 1e9;
    for (const d of r.drones) {
      if (!d.live) continue;
      const far = hypot(d.x - a.x, d.y - a.y, d.z - a.z);
      if (far < best) ((best = far), (t = d));
    }
  } else if (r.kind === 2) t = ringAt(r, min(a.ring, ringCount(r) - 1));
  else t = r.holder || r;
  if (!t || t === a) return null;
  spot.x = t.x;
  spot.y = t.y + (r.kind === 3 && r.holder ? 2.6 : 0);
  spot.z = t.z;
  spot.d = hypot(t.x - a.x, t.y - a.y, t.z - a.z);
  spot.thing = t;
  return spot;
}
