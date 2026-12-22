import {
  sin,
  cos,
  abs,
  max,
  min,
  damp,
  dist,
  angle,
  wrap,
} from "../core/math.js";
import { boxes, slopeTop, groundAt, LIMIT } from "../core/world.js";
import { hit } from "../combat/combat.js";
export const GEAR = { BAT: "BAT", RING: "BOOMERANG" };
export const WEAPON = {
  BAT: { uses: 8 },
  BOOMERANG: {
    uses: 8,
    out: 35,
    back: 48,
    outTime: 0.43,
    radius: 1.5,
    damage: 10,
  },
};
const RING_MOVE = {
  id: "ring",
  dmg: 10,
  kb: 3,
  up: 2.5,
  arc: 4,
  stun: 0.4,
  stop: 0.045,
  heavy: false,
};
export const DROPS = [
  [0, -10, "BAT"],
  [0, 4, "BOOMERANG"],
  [-7, -9, "BOOMERANG"],
  [7, -9, "BOOMERANG"],
  [-15, 0, "BAT"],
  [15, 0, "BAT"],
  // High spots reward a climb.
  [-10, 15.6, "BOOMERANG"],
  [4, -36, "BAT"],
  [-31, -32, "BOOMERANG"],
  [33, 0, "BAT"],
  [-4.5, 28.5, "BAT"],
  [16.5, 32, "BOOMERANG"],
];
export const dropHeight = (x, z) => groundAt(x, z, 99);
export const newShot = () => ({
  live: false,
  back: false,
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  age: 0,
  seen: 0,
});
export function throwRing(a, sim) {
  let best = null,
    score = 0.6;
  for (const b of sim.team) {
    if (b === a || !b.hp || dist(a, b) > 18) continue;
    const off = abs(wrap(angle(a, b) - a.yaw));
    if (off < score) ((score = off), (best = b));
  }
  Object.assign(a.shot, {
    live: true,
    back: false,
    x: a.x,
    y: a.y,
    z: a.z,
    age: 0,
    seen: 0,
    target: best,
    yaw: best ? angle(a, best) : a.yaw,
  });
  a.uses--;
  sim.emit("throw", a);
}
export function spendGear(a, sim) {
  if (--a.uses > 0) return;
  a.gear = null;
  sim.emit("break", a);
}
export function weaponTick(sim, dt) {
  for (const d of sim.drops) {
    if (sim.time < d.ready) continue;
    for (const a of sim.team)
      if (
        a.hp &&
        !a.shot.live &&
        !(a.move && a.move.gear) &&
        a.gear !== d.type &&
        dist(d, a) < 1.35 &&
        a.y > d.y - 0.5 &&
        a.y < d.y + 1.4
      ) {
        a.gear = d.type;
        a.uses = WEAPON[d.type].uses;
        d.ready = sim.time + 7;
        sim.emit("pickup", a, null, d.type);
        break;
      }
  }
  for (const a of sim.team) {
    const q = a.shot;
    if (!q.live) continue;
    if (!a.hp) {
      q.live = false;
      continue;
    }
    const w = WEAPON.BOOMERANG;
    q.age += dt;
    let blocked =
      max(abs(q.x), abs(q.z)) > LIMIT - 0.5 || slopeTop(q.x, q.z) > q.y + 1.2;
    for (const b of boxes)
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
      a.catchT = 0.25;
      sim.emit("catch", a);
      if (a.uses <= 0) {
        a.gear = null;
        sim.emit("break", a);
      }
      continue;
    }
    const yaw = q.back ? angle(q, a) : q.yaw,
      v = dt * (q.back ? w.back : w.out);
    q.x += sin(yaw) * v;
    q.z += cos(yaw) * v;
    q.y = damp(q.y, q.back ? a.y : q.target ? q.target.y : q.y, 10, dt);
    for (const b of sim.team)
      if (
        b !== a &&
        b.hp &&
        !(q.seen & (1 << b.id)) &&
        dist(q, b) < w.radius &&
        abs(q.y - b.y) < 2
      ) {
        q.seen |= 1 << b.id;
        if (hit(a, b, RING_MOVE, sim, { power: 1, yaw }) === "parried") {
          q.live = false;
          a.stun = 0;
          break;
        }
      }
  }
}
