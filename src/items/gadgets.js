// Gadgets: one each, charged by tricks and not by waiting, set down with the Swap
// button whenever there is nothing to swap. None of them does damage: a fight is
// still won by hand. All can be seen, and got round.
//   ramp    throws whoever skates over it into the air, its owner as well
//   decoy   a copy of its owner that skates on; rivals go after it, one blow ends it
//   clamp   sits on a rail and throws off the next rival who grinds past
// Pure simulation: no DOM, no Three.js, and no luck but the bots'.
import { GADGET, AIR, SCORE } from "../core/config.js";
import {
  sin,
  cos,
  abs,
  min,
  max,
  hypot,
  sign,
  wrap,
  dist,
  against,
} from "../core/math.js";
import {
  LIMIT,
  near,
  rails,
  groundAt,
  collide,
  clearance,
} from "../core/world.js";
import { addFlow, leaveGround, dashesOf, offRail } from "../movement/skate.js";
import { pay } from "../core/score.js";

// By number, as a skater carries them (`tool`): 0 is none.
export const GADGETS = [
  null,
  {
    id: "ramp",
    name: "Pop-up ramp",
    short: "Ramp",
    text: "Throws anyone who skates over it into the air, you too",
  },
  {
    id: "decoy",
    name: "Decoy",
    short: "Decoy",
    text: "A copy of you skates on. Rivals chase it until they hit it",
  },
  {
    id: "clamp",
    name: "Rail clamp",
    short: "Clamp",
    text: "Sits on a rail. The next rival to grind past is thrown off",
  },
];
const RAMP = 1,
  DECOY = 2,
  CLAMP = 3;
export const gadgetNo = (id) =>
  max(
    1,
    GADGETS.findIndex((g) => g?.id === id),
  );
export const isGadget = (id) => GADGETS.some((g) => g?.id === id);

// Each skater has one out at most: the one at their place in the team.
export const newTrap = () => ({
  live: false,
  kind: 0,
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  age: 0,
  rail: 0, // number of the rail, and how far along it
  at: 0,
  v: 0, // of a decoy: speed, and how fast it falls
  vy: 0,
});
export const lifeOf = (t) => GADGET.time[t.kind];
const enemies = (a, b) => b !== a && !(a.side && a.side === b.side);

// Called for everything that happens: tricks fill it, the same one again less.
export function gadgetEvent(sim, type, a, name) {
  if (type !== "trick" || !a.tool || name === GADGET.trick) return;
  const again = (a.tally.seen.get(name) || 1) - 1;
  const was = a.kit;
  a.kit = min(GADGET.full, a.kit + GADGET.gain / (1 + again));
  if (a.kit === GADGET.full && was < GADGET.full) sim.emit("charged", a);
}
// The place on a rail for a clamp: under them, or the nearest they can reach.
function railFor(a) {
  if (a.mode === "grind") return { r: a.rail, s: a.rs };
  let best = null,
    least = GADGET.reach;
  for (const r of near(a.x, a.z, GADGET.reach).rails) {
    const s = min(
        r.len - 1,
        max(1, (a.x - r.ax) * r.dx + (a.y - r.ay) * r.dy + (a.z - r.az) * r.dz),
      ),
      d = hypot(
        r.ax + r.dx * s - a.x,
        r.ay + r.dy * s - a.y,
        r.az + r.dz * s - a.z,
      );
    if (d < least) ((least = d), (best = { r, s }));
  }
  return best;
}
// Where a ramp can open: on level ground ahead, as far as nothing is in the way.
function spotFor(a) {
  if (a.mode !== "ground") return null;
  const go = hypot(a.mx, a.mz) > 2 ? Math.atan2(a.mx, a.mz) : a.yaw;
  for (const far of GADGET.ahead) {
    const x = a.x + sin(go) * far,
      z = a.z + cos(go) * far,
      y = groundAt(x, z, a.y + 0.4);
    if (
      max(abs(x), abs(z)) < LIMIT - GADGET.wide &&
      abs(y - a.y) < 0.35 &&
      clearance(a.x, a.y + 0.6, a.z, x, a.y + 0.6, z, 0) >= 1
    )
      return { x, y, z, yaw: go };
  }
  return null;
}
// Could they set theirs down here and now?
export function canPlace(a) {
  if (!a.tool || a.kit < GADGET.full || a.stun || a.down || !a.hp) return false;
  return a.tool === RAMP
    ? !!spotFor(a)
    : a.tool === CLAMP
      ? !!railFor(a)
      : true;
}
function place(sim, a) {
  const t = sim.traps[sim.team.indexOf(a)];
  if (!t) return;
  if (!canPlace(a)) {
    if (a.kit >= GADGET.full) sim.emit("noGadget", a, null, null, a.tool);
    return;
  }
  Object.assign(t, newTrap(), { live: true, kind: a.tool });
  if (a.tool === RAMP) Object.assign(t, spotFor(a));
  else if (a.tool === CLAMP) {
    const { r, s } = railFor(a);
    Object.assign(t, {
      rail: r.id,
      at: s,
      x: r.ax + r.dx * s,
      y: r.ay + r.dy * s,
      z: r.az + r.dz * s,
      yaw: Math.atan2(r.dx, r.dz),
    });
  } else {
    const fast = hypot(a.vx, a.vz);
    Object.assign(t, {
      x: a.x,
      y: a.y,
      z: a.z,
      yaw: fast > 2 ? Math.atan2(a.vx, a.vz) : a.yaw,
      v: max(GADGET.pace, min(fast, GADGET.pace * 1.5)),
    });
    for (const c of sim.team) {
      if (!against(a, c)) continue;
      if (c.lock === a) c.lock = null;
      // A guest does not know who was taken in: the host's bots show it.
      if (
        c.bot &&
        !sim.remote &&
        c.brain.target === a &&
        dist(a, c) < GADGET.seen &&
        sim.random() < GADGET.fools
      )
        c.brain.fool = sim.traps.indexOf(t) + 1;
    }
  }
  a.kit = 0;
  sim.emit("gadget", a, null, null, a.tool);
}
function rampTick(sim, t) {
  for (const a of sim.team) {
    if (
      !a.hp ||
      a.mode !== "ground" ||
      a.stun ||
      a.down ||
      a.speed < 4 ||
      hypot(a.x - t.x, a.z - t.z) > GADGET.wide ||
      abs(a.y - t.y) > 0.6
    )
      continue;
    leaveGround(a);
    a.vy = GADGET.throw;
    a.y = max(a.y, t.y) + 0.02;
    a.coyote = a.jumpBuf = 0;
    a.jumping = false;
    a.dashes = dashesOf(a);
    a.flip = 0.5;
    addFlow(a, sim, GADGET.trick);
    sim.emit("ramp", a);
  }
}
function decoyTick(sim, t, own, dt) {
  const nx = t.x + sin(t.yaw) * t.v * dt,
    nz = t.z + cos(t.yaw) * t.v * dt;
  t.x = nx;
  t.z = nz;
  const c = collide(t);
  // Along the wall it has met, the way it was going, and a little off it.
  if (c.hit || abs(t.x - nx) + abs(t.z - nz) > 0.02) {
    const { nx: wx, nz: wz } = c,
      along = sin(t.yaw) * wz - cos(t.yaw) * wx,
      s = sign(along) || 1;
    t.yaw = Math.atan2(wz * s + wx * 0.25, -wx * s + wz * 0.25);
  }
  const floor = groundAt(t.x, t.z, t.y + 0.5);
  t.vy -= AIR.gravityDown * dt;
  t.y += t.vy * dt;
  if (t.y <= floor) ((t.y = floor), (t.vy = 0));
  // The blow that was already on its way goes to its owner.
  if (t.age < GADGET.clear) return;
  for (const b of sim.team) {
    const mv = b.move;
    if (
      !mv ||
      !b.hp ||
      !enemies(own, b) ||
      b.mt < mv.w ||
      b.mt > mv.w + mv.a + dt ||
      dist(b, t) > max(2, min(mv.reach || 0, 4)) ||
      abs(b.y - t.y) > 2.3 ||
      (dist(b, t) > 0.8 && abs(turnTo(b, t)) > (mv.arc ?? 1))
    )
      continue;
    t.live = false;
    pay(sim, own, "combat", "Fooled", SCORE.fooled);
    sim.emit("fooled", own, b);
    return;
  }
}
function clampTick(sim, t, own, dt) {
  for (const c of sim.team) {
    if (!c.hp || c.mode !== "grind" || c.railId !== t.rail) continue;
    if (!enemies(own, c)) continue;
    // Passed during this tick, or about to touch it.
    const was = c.rs - c.rv * dt;
    if ((was - t.at) * (c.rs - t.at) > 0 && abs(c.rs - t.at) > 0.5) continue;
    t.live = false;
    offRail(c, GADGET.hop);
    c.vx *= GADGET.keep;
    c.vz *= GADGET.keep;
    c.stun = c.stunMax = GADGET.stun;
    c.transfer = 0;
    pay(sim, own, "combat", "Clamped", SCORE.clamped);
    sim.emit("clamped", own, c);
    return;
  }
}
export function gadgetTick(sim, dt) {
  sim.team.forEach((a, i) => {
    if (a.intent.gadget && a.hp) place(sim, a);
    const t = sim.traps[i];
    if (!t.live) return;
    t.age += dt;
    // A copy of somebody who is out fools nobody.
    if (t.age >= lifeOf(t) || (t.kind === DECOY && !a.hp)) t.live = false;
    else if (t.kind === RAMP) rampTick(sim, t);
    else if (t.kind === DECOY) decoyTick(sim, t, a, dt);
    else clampTick(sim, t, a, dt);
  });
}

// ------------------------------------------------------------------- bots
// The copy a bot is after instead of its owner, or null.
export function fooledBy(sim, a) {
  const t = sim.traps[a.brain.fool - 1];
  if (t?.live && t.kind === DECOY) return t;
  a.brain.fool = 0;
  return null;
}
// Called each time a bot thinks. `d`: how far the rival is.
export function botGadget(sim, a, b, d) {
  if (!canPlace(a)) return false;
  const R = sim.random();
  if (a.tool === RAMP) return a.speed > 11 && !a.move && d > 7 && R < 0.25;
  if (a.tool === DECOY)
    return (
      b.brain.target === a && d < 14 && R < (a.hp < a.maxHp / 2 ? 0.5 : 0.12)
    );
  return R < (a.mode === "grind" ? 0.3 : 0.08);
}
// A clamp on the rail just ahead of somebody who grinds.
export function clampAhead(sim, a) {
  if (a.mode !== "grind") return null;
  return (
    sim.traps.find((t, i) => {
      const way = (t.at - a.rs) * sign(a.rv);
      return (
        t.live &&
        t.kind === CLAMP &&
        t.rail === a.railId &&
        enemies(sim.team[i], a) &&
        way > 0 &&
        way < abs(a.rv) * 0.35
      );
    }) || null
  );
}
export const railOf = (t) => rails[t.rail];
export const turnTo = (a, t) => wrap(Math.atan2(t.x - a.x, t.z - a.z) - a.yaw);
