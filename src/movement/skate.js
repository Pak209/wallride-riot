// Momentum skating. Velocity (vx, vy, vz) is the truth and `yaw` is where the
// skates point; grip pulls one toward the other. Players and bots share this.
import {
  MOVE,
  START,
  AIR,
  WALL,
  RAIL,
  BRUSH,
  DODGE,
  POWER,
  FLOW,
  PAD,
  LEAP,
  ITEM,
  FUEL,
  STUNT,
  STYLE,
} from "../core/config.js";
import {
  sin,
  cos,
  abs,
  min,
  max,
  hypot,
  sign,
  exp,
  atan2,
  PI,
  clamp,
  lerp,
  damp,
  wrap,
} from "../core/math.js";
import {
  groundAt,
  floorAt,
  heightOn,
  wedgeRate,
  slopeAt,
  slopeTop,
  baseAt,
  topOf,
  ceilingAt,
  pads,
  LIMIT,
  PERIMETER_TOP,
  HEAD,
  blocker,
  collide,
  brush,
  near,
} from "../core/world.js";
import { canBoost, burn, fuelTick, refuel } from "./fuel.js";
import { stuntTick, landStunts, dropStunt, breakChain } from "./stunts.js";
export { canBoost } from "./fuel.js";

export const speedOf = (a) =>
  a.mode === "grind"
    ? abs(a.rv)
    : a.mode === "wall"
      ? hypot(a.wt, a.vy)
      : hypot(a.vx, a.vz);
const setHeading = (a, sp) => {
  a.vx = sin(a.yaw) * sp;
  a.vz = cos(a.yaw) * sp;
};
export function addFlow(a, sim, trick) {
  if (a.lastTrick === trick) a.flowT = max(a.flowT, FLOW.time * 0.6);
  else {
    a.flow = min(FLOW.max, a.flow + 1);
    a.flowT = FLOW.time;
    a.lastTrick = trick;
    if (a.flow > a.bestFlow) a.bestFlow = a.flow;
  }
  sim.emit("trick", a, null, trick);
}
const gain = (a, n, dt) => {
  a.power = min(
    POWER.max,
    a.power + n * dt * (1 + a.flow * FLOW.power) * a.comeback,
  );
};
// What the skater has won (progress/moves.js) decides these.
export const pushOf = (a) => (a.can.boost ? MOVE.push : START.push);
export const capOf = (a) => (a.can.top ? MOVE.maxSpeed : START.maxSpeed);
// The long ride: for who has won it while there is fuel for the climb, and for
// anybody on Lift.
const rides = (a) => a.lifted || (a.can.ride && !a.dry);
const wallTime = (a) => (rides(a) ? WALL.time : START.wall) * a.prof.wall;
// With the second dash everybody has two, and what parts and skills add on top.
export const dashesOf = (a) => {
  const { dashes } = a.prof,
    more = a.mods.dashes || 0;
  if (!a.can.dash) return 0;
  return a.can.second ? max(2, dashes - more) + more : min(1, dashes);
};
const topSpeed = (a) =>
  a.prof.top * (1 + a.flow * FLOW.speed) * (a.turboT > 0 ? ITEM.turbo : 1);

// Bends momentum toward the skates. Turning redirects speed instead of deleting
// it; only momentum opposing the skates is really lost.
// A direction from the stick or the keys, if the skater is steered that way.
const aimed = (I) => I.aim != null;
// A body at full speed has more to turn than one that rolls: from `slow`, kept
// up to MOVE.carveSlow, to `fast`, kept from the speed of a push on.
const byWeight = (sp, slow, fast) =>
  lerp(
    slow,
    fast,
    clamp((sp - MOVE.carveSlow) / (MOVE.push - MOVE.carveSlow), 0, 1),
  );
function applyGrip(a, grip, dt) {
  const sp = hypot(a.vx, a.vz);
  if (sp < 0.05) return;
  const fx = sin(a.yaw),
    fz = cos(a.yaw);
  const k = 1 - exp(-grip * dt);
  const dot = (a.vx * fx + a.vz * fz) / sp;
  const nx = a.vx + (fx * sp - a.vx) * k,
    nz = a.vz + (fz * sp - a.vz) * k;
  const ns = hypot(nx, nz);
  const kept =
    dot > 0 ? lerp(ns, sp, byWeight(sp, MOVE.carveKeep, MOVE.carveFast)) : ns;
  const m = ns > 0.01 ? kept / ns : 0;
  a.vx = nx * m;
  a.vz = nz * m;
}
function drive(a, target, accel, dt) {
  const sp = hypot(a.vx, a.vz);
  let n = sp;
  if (sp < target) n = min(target, sp + accel * dt);
  else n = target + (sp - target) * exp(-MOVE.overspeedDrag * dt);
  n = min(n, capOf(a));
  if (sp < 0.5) return setHeading(a, n);
  a.vx *= n / sp;
  a.vz *= n / sp;
}
export function leaveGround(a) {
  a.mode = "air";
  a.sliding = false;
}
export function jump(a, sim, vy = AIR.jump) {
  leaveGround(a);
  a.vy = max(vy, a.vy * 0.5 + vy);
  a.y += 0.02;
  a.jumping = true;
  a.jumpBuf = a.coyote = 0;
  a.leapT = LEAP.window;
  a.leapHeld = 0;
  sim.emit("jump", a);
}
// The boosted jump throws a skater most of the way up a building.
function leap(a, sim, trick) {
  if (!a.turboT) burn(a, FUEL.leap * a.prof.boostCost, sim);
  a.boostCool = max(0.4, LEAP.cooldown - a.mods.leapCool);
  a.vy = LEAP.speed * a.mods.leap;
  a.leapT = 0;
  a.jumpBuf = 0;
  a.jumping = false;
  a.padT = 0;
  a.flip = 0.6;
  addFlow(a, sim, trick);
  sim.emit("leap", a);
}
function airDash(a, I, sim) {
  a.padT = 0;
  a.dashes--;
  a.jumpBuf = 0;
  const steer = aimed(I) ? wrap(I.aim - a.yaw) : I.steer * 1.05;
  a.yaw = wrap(a.yaw + steer);
  const sp = clamp(hypot(a.vx, a.vz) + AIR.dash, AIR.dashMin, capOf(a));
  setHeading(a, sp);
  a.vy = max(a.vy * 0.4, AIR.dashLift);
  a.dashT = AIR.dashTime;
  a.jumping = false;
  dropStunt(a);
  addFlow(a, sim, "Air dash");
  sim.emit("dash", a);
}
function dodge(a, I, sim) {
  a.power -= DODGE.cost;
  a.fade = DODGE.cooldown;
  a.inv = max(a.inv, DODGE.invulnerable);
  a.dodgeT = DODGE.time;
  a.stun = 0;
  a.tumble = false;
  sim.cancelAttack(a);
  let off = 0;
  if (I.aim != null) off = wrap(I.aim - a.yaw);
  else if (abs(I.steer) > 0.25) off = (sign(I.steer) * PI) / 2;
  else if (I.brake) off = PI;
  a.dodgeSide = abs(sin(off)) > 0.4 ? sign(sin(off)) : 0;
  a.dodgeX = sin(a.yaw + off) * DODGE.speed;
  a.dodgeZ = cos(a.yaw + off) * DODGE.speed;
  if (a.mode === "wall") kick(a, sim, null);
  sim.emit("dodge", a);
}

// ---------------------------------------------------------------- walls
// On a wall the skater keeps full 2D momentum: wt along the wall, vy up it.
function attach(a, c, I, sim, corner) {
  const tx = -c.nz,
    tz = c.nx;
  const into = max(0, -(a.vx * c.nx + a.vz * c.nz));
  let along = a.vx * tx + a.vz * tz;
  const same = a.wallId === c.id && !corner;
  if (corner) along = (sign(along) || 1) * max(abs(along), corner);
  a.vy = corner
    ? a.vy
    : clamp(
        max(a.vy, 0) * 0.55 +
          into * WALL.climb +
          (abs(along) > 3 ? WALL.minLift : 1),
        WALL.minLift,
        WALL.climbMax,
      );
  a.wt = along;
  a.mode = "wall";
  a.sliding = false;
  dropStunt(a);
  a.wnx = c.nx;
  a.wnz = c.nz;
  a.wallTop = c.top;
  a.wallBox = c.box;
  if (!corner) {
    a.lifted = a.lift > 0 ? 1 : 0;
    if (!same && a.airWalls) {
      a.wt += sign(a.wt || 1) * (abs(a.wt) > 3 ? WALL.chainSpeed : 0);
      a.vy = min(WALL.climbMax, a.vy + 1.2);
    }
    a.airWalls++;
    a.wall = wallTime(a) * (same ? 0.5 : 1);
    a.wallAge = 0;
    a.wallHold = I.jumpHeld;
    a.dashes = dashesOf(a);
    if (a.mods.cloud) ((a.boostCool = 0), (a.skyUsed = false));
    addFlow(a, sim, a.airWalls > 1 ? "Wall chain x" + a.airWalls : "Wallride");
    sim.emit("wall", a);
  }
  a.wallId = c.id;
  a.jumpBuf = 0;
  a.jumping = false;
}
function detach(a, push) {
  a.mode = "air";
  a.vx = -a.wnz * a.wt + a.wnx * push;
  a.vz = a.wnx * a.wt + a.wnz * push;
  a.wall = 0;
  // Lift is spent by a ride that was one, not by brushing a wall.
  if (a.lifted && a.wallAge > 0.35) a.lift = 0;
  a.lifted = 0;
  a.wallCool = WALL.cooldown;
  if (hypot(a.vx, a.vz) > 2) a.yaw = atan2(a.vx, a.vz);
}
function kick(a, sim, I) {
  const headOn = abs(a.wt) < 5,
    up = max(0, a.vy);
  if (!a.can.launch) {
    detach(a, START.kick);
    a.vy = START.kickUp;
    a.kickT = 0.55;
    sim.emit("kick", a);
    return;
  }
  detach(a, headOn ? WALL.kickHeadOn : WALL.kick);
  a.vy = WALL.kickUp + up * 0.3;
  a.kickT = 0.55;
  a.flip = headOn ? 0.55 : 0;
  // Leaves toward the stick, as long as that is away from the wall.
  if (I && aimed(I)) {
    const x = sin(I.aim),
      z = cos(I.aim),
      out = x * a.wnx + z * a.wnz;
    if (out > -0.35) {
      const sp = max(hypot(a.vx, a.vz), WALL.kick);
      a.yaw = atan2(x + a.wnx * 0.45, z + a.wnz * 0.45);
      setHeading(a, sp);
    }
  }
  sim.emit("kick", a);
}
function wallMove(a, I, dt, sim) {
  const tx = -a.wnz,
    tz = a.wnx,
    oy = a.y;
  a.wall -= dt;
  a.wallAge += dt;
  const boost = I.boost && canBoost(a);
  // Turning rotates momentum on the wall: steer into it to climb.
  const th = -a.turn * (rides(a) ? WALL.steer : START.steer) * dt,
    c = cos(th),
    s = sin(th);
  const wt = a.wt * c - a.vy * s;
  a.vy = a.vy * c + a.wt * s;
  a.wt = wt;
  if (!rides(a))
    a.vy = min(a.vy, START.climb * START.again ** max(0, a.airWalls - 1));
  const life = clamp(a.wallAge / wallTime(a), 0, 1);
  const g =
    (rides(a)
      ? lerp(WALL.gravityStart, WALL.gravityEnd, life * life)
      : START.wallPull) *
    (boost ? 0.6 : 1) *
    (I.push && a.vy < 6 ? 0.75 : 1);
  a.vy = max(a.vy - g * dt, -16);
  const goal = WALL.speed * topSpeed(a) + (boost ? 7 : 0);
  if (abs(a.wt) > 2.5 && abs(a.wt) < goal)
    a.wt += sign(a.wt) * min(goal - abs(a.wt), WALL.accel * dt);
  if (boost && rides(a) && abs(a.wt) <= 2.5)
    a.vy = min(WALL.climbMax, a.vy + 14 * dt);
  a.x += tx * a.wt * dt;
  a.z += tz * a.wt * dt;
  a.y += a.vy * dt;
  // Up costs fuel. On Lift it is free.
  if (a.vy > 0 && rides(a) && !a.lifted && !(a.turboT > 0))
    burn(a, FUEL.climb * a.prof.boostCost * a.vy * dt, sim);
  // The side of a ramp that leans on this wall ends the ride.
  if (slopeTop(a.x, a.z) > max(oy, a.y) + 0.6) {
    a.x -= tx * a.wt * dt;
    a.z -= tz * a.wt * dt;
    a.wt *= -0.2;
    return detach(a, 4);
  }
  gain(a, POWER.wall * a.mods.linePower, dt);
  const want =
    abs(a.wt) > 3 ? atan2(tx * a.wt, tz * a.wt) : atan2(-a.wnx, -a.wnz);
  a.yaw = wrap(a.yaw + wrap(want - a.yaw) * (1 - exp(-14 * dt)));
  if (!I.jumpHeld && a.wallHold) {
    a.wallHold = false;
    if (a.wallAge >= WALL.tap) return kick(a, sim, I);
  }
  if (a.jumpBuf && a.wallAge > 0.05 && !a.wallHold) {
    a.jumpBuf = 0;
    return kick(a, sim, I);
  }
  if (a.wall <= 0) {
    if (!a.can.ride && !a.lifted) sim.emit("shut", a, null, "ride");
    return detach(a, 3.5);
  }
  const solid = a.wallBox;
  if (solid && solid.wedge) {
    a.wallTop = topOf(solid, a.x, a.z);
    if (a.y > a.wallTop + 0.15 && a.vy <= 0) return detach(a, 0);
  }
  // Hanging billboards have a bottom edge to fall off.
  if (solid && solid.base && a.y < solid.base - 1) return detach(a, 1);
  // Over the top: grind the coping, vault the deck or pop off the lip.
  if (a.y >= a.wallTop - 0.05 && a.vy > 0) {
    if (!a.wallBox) {
      detach(a, 5);
      a.vy = max(a.vy, 7.5);
      a.flip = 0.6;
      addFlow(a, sim, "Lip air");
      sim.emit("lip", a);
      return;
    }
    a.y = a.wallTop + 0.1;
    if (abs(a.wt) > 5) {
      const up = a.vy;
      detach(a, 0);
      a.railCool = 0;
      a.vy = 0;
      a.x -= a.wnx * 0.9;
      a.z -= a.wnz * 0.9;
      if (!I.plain && tryRail(a, sim, 1.4)) return;
      a.vy = max(4, up * 0.6);
      return;
    }
    detach(a, -max(7, abs(a.vy)));
    a.vy = 3.6;
    addFlow(a, sim, "Vault");
    sim.emit("lip", a);
    return;
  }
  const h = groundAt(a.x, a.z, a.y);
  if (a.y <= h && a.vy < 0) {
    // Riding down turns falling speed into ground speed.
    const out = min(-a.vy, 14) * 0.9 + 1.5;
    detach(a, out);
    a.y = h;
    a.vy = 0;
    touchDown(a, sim, 3);
    return;
  }
  // Banks rise under a skater riding low; decks overhead stop the climb.
  a.y = max(a.y, slopeAt(a.x, a.z, a.y));
  const roof = ceilingAt(a.x, a.z, oy) - HEAD;
  if (a.y > roof) {
    a.y = roof;
    a.vy = min(0, a.vy);
    // Nowhere to climb and no way along: let go instead of hanging there.
    if (abs(a.wt) < 2.5) a.wall = min(a.wall, WALL.stall);
  }
  // Follow the surface, turn inner corners, fly off open ends.
  const b = a.wallBox;
  if (b) {
    if (a.wnx) a.x = b.x + a.wnx * (b.hx + 0.45);
    else a.z = b.z + a.wnz * (b.hz + 0.45);
  } else if (a.wnx) a.x = -a.wnx * LIMIT;
  else a.z = -a.wnz * LIMIT;
  // Another solid across the path is an inner corner: carry on along it.
  const n = blocker(a, b);
  if (n) {
    const old = abs(a.wt),
      go = a.wnx ? tz * a.wt : tx * a.wt,
      s = -sign(go),
      to = a.wnx ? n.z + s * (n.hz + 0.45) : n.x + s * (n.hx + 0.45);
    // Only a face right in front is a corner. Anything else is overhead.
    if (abs(to - (a.wnx ? a.z : a.x)) > 1.2) return detach(a, 1);
    a.vx = a.wnx * old;
    a.vz = a.wnz * old;
    if (a.wnx) a.z = to;
    else a.x = to;
    const c = {
      nx: a.wnx ? 0 : s,
      nz: a.wnx ? s : 0,
      top: n.top,
      box: n,
      id: n.id * 4 + (a.wnx ? (s > 0 ? 12 : 13) : s > 0 ? 10 : 11),
    };
    return attach(a, c, I, sim, old);
  }
  const side = a.wnx ? abs(a.z) : abs(a.x);
  if (b && side <= LIMIT) {
    if (a.wnx ? abs(a.z - b.z) > b.hz + 0.3 : abs(a.x - b.x) > b.hx + 0.3) {
      detach(a, 0);
      a.vy = max(a.vy, 3.5);
      return;
    }
  } else {
    // The outer wall: so it does in its corners, and from a building's side.
    if (side > LIMIT - 0.05) {
      const old = abs(a.wt),
        nx = a.wnx,
        nz = a.wnz;
      a.vx = nx * old;
      a.vz = nz * old;
      const n = a.wnx
        ? { nx: 0, nz: -sign(a.z), id: a.z > 0 ? 2 : 3 }
        : { nx: -sign(a.x), nz: 0, id: a.x > 0 ? 0 : 1 };
      a.x = clamp(a.x, -LIMIT, LIMIT);
      a.z = clamp(a.z, -LIMIT, LIMIT);
      n.top = PERIMETER_TOP;
      n.box = null;
      attach(a, n, I, sim, old);
    }
  }
}

// ---------------------------------------------------------------- rails
export function tryRail(a, sim, reach) {
  const sp = hypot(a.vx, a.vz);
  // Nobody lands on a rail head first: not before the trick is as good as done.
  if (sp < 4 || (a.stunt && a.stuntT > STUNT.slack)) return false;
  // Whichever of the two reaches is meant below.
  for (const r of near(a.x, a.z, max(reach, RAIL.groundSnap)).rails) {
    if (r.id === a.railId && a.railCool > 0) continue;
    const s = (a.x - r.ax) * r.dx + (a.y - r.ay) * r.dy + (a.z - r.az) * r.dz;
    if (s < 0 || s > r.len) continue;
    const qx = r.ax + r.dx * s,
      qy = r.ay + r.dy * s,
      qz = r.az + r.dz * s;
    const gap = hypot(a.x - qx, a.z - qz),
      dy = a.y - qy;
    const flat = hypot(r.dx, r.dz),
      al = (a.vx * r.dx + a.vz * r.dz) / (sp * flat);
    const grounded = a.mode === "ground";
    if (
      grounded
        ? gap > RAIL.groundSnap ||
          dy < -1 ||
          dy > 0.4 ||
          abs(al) < RAIL.groundAlign
        : gap > reach || dy < -0.9 || dy > 1 || abs(al) < RAIL.align
    )
      continue;
    const dir = sign(al),
      left = dir > 0 ? r.len - s : s;
    if (left < 0.8) continue;
    a.mode = "grind";
    a.sliding = false;
    // A rail is a clean landing.
    landStunts(a, sim, addFlow);
    a.rail = r;
    a.rs = s;
    a.rv = dir * clamp(sp, 10, capOf(a));
    a.vy = 0;
    a.dashes = dashesOf(a);
    a.airWalls = 0;
    a.jumping = false;
    addFlow(
      a,
      sim,
      a.transfer > 0 && r.id !== a.railId ? "Rail transfer" : "Grind",
    );
    a.railId = r.id;
    a.transfer = 0;
    sim.emit("grind", a);
    return true;
  }
  return false;
}
export function offRail(a, vy) {
  const r = a.rail,
    sp = abs(a.rv),
    f = hypot(r.dx, r.dz),
    d = sign(a.rv);
  a.vx = (r.dx / f) * d * sp;
  a.vz = (r.dz / f) * d * sp;
  a.vy = vy;
  a.railCool = 0.35;
  a.mode = "air";
  a.rail = null;
}
function grindMove(a, I, dt, sim) {
  const r = a.rail,
    d = sign(a.rv);
  const boost = I.boost && canBoost(a);
  const goal =
    (a.can.rail
      ? (boost ? RAIL.boost : RAIL.speed) * a.mods.grind
      : boost
        ? START.railBoost
        : START.rail) * topSpeed(a);
  if (abs(a.rv) < goal) a.rv += d * RAIL.accel * dt;
  a.rv -= r.dy * 14 * dt;
  a.rs += a.rv * dt;
  a.x = r.ax + r.dx * a.rs;
  a.y = r.ay + r.dy * a.rs;
  a.z = r.az + r.dz * a.rs;
  const want = atan2(r.dx * d, r.dz * d);
  a.yaw = wrap(a.yaw + wrap(want - a.yaw) * (1 - exp(-20 * dt)));
  gain(a, POWER.grind * a.mods.linePower, dt);
  if (a.jumpBuf) {
    const off = aimed(I) ? wrap(I.aim - want) : I.steer,
      side = abs(off) > (aimed(I) ? 0.5 : 0.25) ? sign(off) : 0;
    offRail(a, 0);
    a.yaw = want;
    if (side) {
      a.vx += cos(want) * side * RAIL.side;
      a.vz -= sin(want) * side * RAIL.side;
      a.yaw = atan2(a.vx, a.vz);
    }
    if (a.can.rail) {
      a.transfer = RAIL.transferTime;
      a.turboT = max(a.turboT, a.mods.railTurbo);
    }
    jump(a, sim, RAIL.jump);
    return;
  }
  if (a.rs <= 0 || a.rs >= r.len) {
    offRail(a, 0);
    a.yaw = want;
    // Join a rail whose end is close to this one's and roughly ahead. Measured
    // from the end of the rail, not from however far past it this tick went,
    // so the same two rails link at any speed or never.
    const last = a.rs > 0,
      lx = last ? r.bx : r.ax,
      ly = last ? r.by : r.ay,
      lz = last ? r.bz : r.az;
    for (const n of near(lx, lz, RAIL.link).rails) {
      if (n === r) continue;
      for (const end of [0, 1]) {
        const ex = end ? n.bx : n.ax,
          ey = end ? n.by : n.ay,
          ez = end ? n.bz : n.az;
        if (hypot(ex - lx, ey - ly, ez - lz) > RAIL.link) continue;
        const nd = end ? -1 : 1,
          f = hypot(n.dx, n.dz) * hypot(a.vx, a.vz);
        if (((a.vx * n.dx + a.vz * n.dz) * nd) / f < 0.05) continue;
        a.mode = "grind";
        a.rail = n;
        a.railId = n.id;
        a.rs = end ? n.len - 0.05 : 0.05;
        a.rv = nd * hypot(a.vx, a.vz);
        addFlow(a, sim, "Line link");
        return;
      }
    }
    a.vy = 5.2;
    sim.emit("jump", a);
  }
}

// ---------------------------------------------------------------- ground and air
export function touchDown(a, sim, impact) {
  a.mode = "ground";
  a.land = clamp(impact / 40, 0.08, 0.32);
  a.dashes = dashesOf(a);
  a.wallId = -1;
  a.airWalls = 0;
  a.jumping = false;
  a.dashT = 0;
  a.transfer = 0;
  a.rise = 0;
  a.skyUsed = false;
  if (impact > AIR.softFall && !a.tumble)
    a.power = min(POWER.max, a.power + a.mods.landPower);
  // The weight of a fall, unless a trick rolled it off.
  const rolled = a.owed || (a.stunt && a.stuntT <= STUNT.slack),
    weight =
      a.tumble || a.stun || a.auto
        ? 0
        : clamp((impact - AIR.hard) / (AIR.crash - AIR.hard), 0, 1);
  if (weight) {
    const k = 1 - weight * AIR.jolt * (rolled ? AIR.rolled : 1);
    a.vx *= k;
    a.vz *= k;
  }
  const clean =
    a.tumble ||
    a.stun ||
    (landStunts(a, sim, addFlow) && (weight < 1 || rolled));
  sim.emit("land", a, null, impact);
  if (a.tumble) sim.knockDown(a);
  else if (!clean) {
    sim.knockDown(a);
    a.down = a.downMax = STUNT.fall;
    a.vx *= STUNT.keep / 0.45;
    a.vz *= STUNT.keep / 0.45;
    a.flow = a.flowT = 0;
    a.lastTrick = "";
    sim.emit("wipeout", a);
  }
}
// How much of a ramp's climb rate the launch gets, by speed over the ground.
export const rampPop = (sp) =>
  lerp(
    AIR.rampPop,
    AIR.rampPopFast,
    clamp((sp - AIR.rampSlow) / (AIR.rampFast - AIR.rampSlow), 0, 1),
  );
function groundMove(a, I, dt, sim, control) {
  const p = a.prof;
  let sp = hypot(a.vx, a.vz);
  const boost = control && I.boost && canBoost(a) && !I.brake;
  if (control) {
    if (boost && !a.boosting && a.igniteT <= 0) {
      a.igniteT = 0.9;
      // A burst goes where the stick points, at once.
      if (aimed(I) && !a.engage) {
        a.yaw = I.aim;
        setHeading(a, sp);
      }
      drive(
        a,
        sp + (a.can.boost ? MOVE.igniteKick : START.igniteKick),
        999,
        dt,
      );
      sim.emit("boost", a);
    }
    if (
      aimed(I) &&
      !a.sliding &&
      !I.brake &&
      !a.move &&
      sp > 5 &&
      a.reverseT <= 0 &&
      abs(wrap(I.aim - atan2(a.vx, a.vz))) > MOVE.cut
    ) {
      a.yaw = I.aim;
      sp *= byWeight(sp, MOVE.cutKeep, MOVE.cutFast);
      setHeading(a, sp);
      a.reverseT = MOVE.cutRest;
      sim.emit("reverse", a);
    }
    if (I.reverse && sp > 4 && a.reverseT <= 0) {
      a.yaw = wrap(a.yaw + PI);
      a.vx *= -MOVE.reverseKeep;
      a.vz *= -MOVE.reverseKeep;
      a.reverseT = 0.5;
      a.sliding = false;
      sim.emit("reverse", a);
    }
    // With the stick, a slide lasts as long as the brake is held.
    const wants =
      I.brake && !a.move && (abs(I.steer) > 0.25 || (a.sliding && aimed(I)));
    if (!a.sliding && wants && sp > MOVE.slideMin) {
      a.sliding = true;
      a.slideT = 0;
      a.slideDir = sign(I.steer);
      sim.emit("slide", a);
    }
    if (a.sliding) {
      a.slideT += dt;
      if (!wants || sp < 4) {
        a.sliding = false;
        if (a.slideT > MOVE.slideCharge && !I.brake) {
          setHeading(
            a,
            min(
              capOf(a),
              sp + min(MOVE.slideBurstMax, MOVE.slideBurst + a.slideT * 4),
            ),
          );
          addFlow(a, sim, "Slide burst");
          sim.emit("burst", a);
        }
      } else {
        gain(a, POWER.slide, dt);
        a.vx *= exp(-MOVE.slideDrag * dt);
        a.vz *= exp(-MOVE.slideDrag * dt);
      }
    }
    applyGrip(
      a,
      a.sliding
        ? MOVE.slideGrip
        : (aimed(I) ? MOVE.aimGrip : MOVE.grip) * p.grip,
      dt,
    );
    if (!a.sliding) {
      if (I.brake) {
        const k = exp(-MOVE.brake * dt);
        a.vx *= k;
        a.vz *= k;
      } else if (I.idle) {
        const k = exp(-3 * dt);
        a.vx *= k;
        a.vz *= k;
      } else if (I.rest && !boost) {
        const k = sp < MOVE.glideStop ? exp(-9 * dt) : exp(-MOVE.glide * dt);
        a.vx *= k;
        a.vz *= k;
      } else {
        const target =
          (boost
            ? (a.can.boost ? MOVE.boost : START.boost) * a.mods.boost
            : I.push
              ? pushOf(a)
              : MOVE.coast) * topSpeed(a);
        const low = sp < MOVE.lowSpeed ? MOVE.accelLow : 1;
        drive(a, target, MOVE.accel * low * p.accel * (boost ? 1.3 : 1), dt);
      }
    }
  } else {
    const k = exp(-MOVE.stunFriction * dt);
    a.vx *= k;
    a.vz *= k;
  }
  a.boosting = boost;
  // Skating into a corner with nowhere to go: turn about and push off.
  const stuck =
    control &&
    !I.brake &&
    !I.idle &&
    !I.rest &&
    !a.move &&
    !a.engage &&
    sp < MOVE.pinned;
  a.pinT = stuck ? a.pinT + dt : 0;
  if (a.pinT > MOVE.pinTime) {
    a.pinT = 0;
    a.yaw = wrap(a.yaw + PI);
    setHeading(a, MOVE.pinPush);
    sim.emit("reverse", a);
  }
  // Slopes: gravity feeds momentum downhill.
  const ox = a.x,
    oy = a.y,
    oz = a.z,
    from = floorAt(ox, oz, oy);
  a.x += a.vx * dt;
  a.z += a.vz * dt;
  const to = floorAt(a.x, a.z, oy),
    h = heightOn(to, a.x, a.z);
  const ballistic = oy + a.rise * dt - 0.5 * AIR.gravityUp * dt * dt;
  if ((a.rise > 2 && ballistic > h + 0.015) || oy - h > 0.5) {
    const up = max(0, a.rise);
    leaveGround(a);
    a.vy = up * rampPop(hypot(a.vx, a.vz));
    a.y = max(ballistic, h);
    a.coyote = AIR.coyote;
    if (up > 3) {
      addFlow(a, sim, "Ramp air");
      sim.emit("lip", a);
    }
    return;
  }
  // The climb is measured along one surface at a time: the one left behind
  // and the one now underfoot. A kerb or the low side of a ramp between them
  // is a step to roll over, not a slope, so it throws nobody into the air, and
  // neither does being set back on a roof the head's clearance pushed you into.
  let left = heightOn(from, a.x, a.z) - heightOn(from, ox, oz);
  // A ramp that ends inside this tick still throws at its full rate.
  if (left > 0 && from && from.wedge) left = wedgeRate(from, a.vx, a.vz) * dt;
  const met = h - heightOn(to, ox, oz),
    step = abs(left) > abs(met) ? left : met;
  sp = hypot(a.vx, a.vz);
  a.rise = clamp(step / dt, -sp, sp); // nothing is steeper than 1 in 1
  a.y = h;
  if (step && sp > 1) {
    const slope = a.rise / sp;
    const n = max(2, sp - slope * MOVE.slopePull * (slope > 0 ? 0.45 : 1) * dt);
    a.vx *= n / sp;
    a.vz *= n / sp;
  }
  a.coyote = AIR.coyote;
  if (control && (a.jumpBuf || (I.trick && !a.move))) {
    const up = max(0, a.rise) * 0.6;
    jump(a, sim, (a.jumpBuf ? AIR.jump : STUNT.hop) + up);
    if (I.trick) a.jumping = false; // as high as it goes, whatever is held
  }
}
function airMove(a, I, dt, sim, control) {
  a.boosting = false;
  a.rise = 0;
  if (!control) dropStunt(a);
  if (control) {
    stuntTick(a, dt, sim, addFlow);
    applyGrip(
      a,
      a.dashT > 0 || a.padT > 0 || a.stunt
        ? 0
        : aimed(I)
          ? AIR.aimGrip
          : AIR.grip,
      dt,
    );
    const ready = I.boost && canBoost(a) && !(a.boostCool > 0);
    if (a.leapT > 0 && a.jumping && I.jumpHeld && ready) {
      a.leapHeld += dt;
      if (a.leapHeld >= LEAP.hold) {
        if (a.can.leap) leap(a, sim, "Boosted jump");
        else ((a.leapT = 0), sim.emit("shut", a, null, "leap"));
      }
    }
    if (
      a.jumpBuf &&
      a.can.leap &&
      a.mods.skyLeap &&
      ready &&
      !a.skyUsed &&
      a.coyote <= 0
    ) {
      a.skyUsed = true;
      leap(a, sim, "Sky jump");
    }
    if (a.jumping && !I.jumpHeld && a.vy > 0) {
      a.vy *= AIR.cut;
      a.jumping = false;
    }
    if (a.jumpBuf) {
      if (a.coyote > 0) jump(a, sim);
      else if (a.dashes > 0 && a.airT > 0.06) airDash(a, I, sim);
      else if (I.jump && !a.can.dash && a.airT > 0.2)
        sim.emit("shut", a, null, "dash");
    }
  }
  const g =
    a.dashT > 0
      ? 3
      : a.vy > 0
        ? AIR.gravityUp
        : a.juggled
          ? AIR.gravityUp
          : AIR.gravityDown *
            (a.mods.glide && control && I.jumpHeld ? AIR.glide : 1);
  if (a.featherT > 0) a.vy = max(a.vy, -STYLE.float);
  a.vy = max(a.vy - g * dt, -AIR.terminal);
  a.x += a.vx * dt;
  a.z += a.vz * dt;
  const oy = a.y;
  a.y += a.vy * dt;
  const h = groundAt(a.x, a.z, max(oy, a.y));
  if (a.y <= h && a.vy <= 0) {
    const impact = -a.vy;
    // A body knocked into a bank slides up it and into the wall.
    if (a.tumble && h > 0.1 && h === baseAt(a.x, a.z)) {
      const climb = (baseAt(a.x + a.vx * 0.05, a.z + a.vz * 0.05) - h) / 0.05;
      if (climb > 1) {
        a.y = h + 0.01;
        a.vy = climb;
        return;
      }
    }
    // Landing on a downslope keeps some of the fall as speed.
    const ahead = groundAt(a.x + a.vx * 0.03, a.z + a.vz * 0.03, h);
    if (ahead < h - 0.02) {
      const sp = hypot(a.vx, a.vz) || 1,
        n = min(capOf(a), sp + impact * 0.22);
      a.vx *= n / sp;
      a.vz *= n / sp;
    }
    a.y = h;
    a.vy = 0;
    touchDown(a, sim, ahead < h - 0.02 ? impact * AIR.sloped : impact);
  }
}

// Launch pads throw a skater along a fixed arc to a roof.
function launch(a, sim) {
  for (const p of pads) {
    if (hypot(a.x - p.x, a.z - p.z) > p.r || abs(a.y - p.y) > 0.5) continue;
    leaveGround(a);
    a.x = p.x;
    a.z = p.z;
    a.y = p.y + 0.02;
    a.vx = p.vx;
    a.vy = p.vy;
    a.vz = p.vz;
    a.yaw = atan2(p.vx, p.vz);
    a.padT = p.time * PAD.hold;
    a.coyote = a.jumpBuf = 0;
    a.jumping = false;
    a.dashes = dashesOf(a);
    a.flip = 0.6;
    a.railCool = 0;
    a.power = min(POWER.max, a.power + PAD.power);
    refuel(a, FUEL.pad);
    addFlow(a, sim, "Launch");
    sim.emit("pad", a);
    return;
  }
}
// Small things in the street turn a skater aside, who keeps most of the speed:
// round a post, along a bench, and out from the wall it stands against. Whoever
// gets nowhere all the same is let through. How long that has been is kept
// here and not on the skater, whose numbers all go over the wire: the arenas
// have no such things.
const rubbed = new WeakMap();
function brushPast(a, I, control, dt) {
  const c = brush(a);
  if (!c) return;
  let r = rubbed.get(a);
  if (!r) rubbed.set(a, (r = { x: a.x, z: a.z, t: 0, free: 0 }));
  if (r.free > 0) {
    r.free -= dt;
    return;
  }
  if (hypot(a.x - r.x, a.z - r.z) > BRUSH.far || I.idle || I.brake || !control)
    ((r.x = a.x), (r.z = a.z), (r.t = 0));
  else if ((r.t += dt) > BRUSH.patience) {
    r.t = 0;
    r.free = BRUSH.free;
    return;
  }
  const total = hypot(a.vx, a.vz),
    { nx, nz, wx, wz, thing: t } = c,
    out = min(c.depth, (total + BRUSH.push) * dt);
  a.x += nx * out;
  a.z += nz * out;
  const into = -(a.vx * nx + a.vz * nz);
  if (into <= 0) return;
  let tx = -nz,
    tz = nx,
    side = a.vx * tx + a.vz * tz;
  // Straight into the middle: round the nearer end.
  if (abs(side) < total * 0.08)
    side =
      (a.x - (t.ax + t.bx) / 2) * tx + (a.z - (t.az + t.bz) / 2) * tz ||
      sin(a.yaw) * tx + cos(a.yaw) * tz;
  if (side < 0) ((tx = -tx), (tz = -tz));
  // Along the wall it stands against there is only the way out.
  const back = tx * wx + tz * wz,
    off = a.vx * wx + a.vz * wz;
  if (
    back < -0.2 &&
    (a.vx - off * wx) * nx + (a.vz - off * wz) * nz < -0.3 * total
  )
    ((tx = -tx), (tz = -tz));
  const n = lerp(abs(a.vx * tx + a.vz * tz), total, BRUSH.keep);
  a.vx = tx * n;
  a.vz = tz * n;
  if (control && total > 0.3)
    a.yaw = wrap(a.yaw + wrap(atan2(tx, tz) - a.yaw) * BRUSH.turn);
}
export function moveActor(a, I, dt, sim) {
  const ox = a.x,
    oz = a.z,
    oy = a.y;
  if (I.jump) a.jumpBuf = AIR.buffer;
  const control = !a.stun && !a.down;
  // A trick from a wall or a rail starts with the jump off it; on the ground
  // see groundMove.
  if (I.trick && control) {
    a.stuntNext = I.trick;
    a.stuntBuf = STUNT.buffer;
    if (a.mode === "wall" || a.mode === "grind") a.jumpBuf = AIR.buffer;
  }
  if (
    I.dodge &&
    !a.fade &&
    a.power >= DODGE.cost &&
    !a.down &&
    !(a.stun > 0 && a.splat)
  )
    dodge(a, I, sim);
  let steer = control ? I.steer : 0;
  if (control && I.aim != null) steer = clamp(wrap(I.aim - a.yaw) * 2.6, -1, 1);
  if (control && a.lock && !steer && !a.move && a.mode !== "wall")
    steer = clamp(
      wrap(atan2(a.lock.x - a.x, a.lock.z - a.z) - a.yaw) * 3.5,
      -1,
      1,
    );
  a.turn = damp(a.turn, steer, MOVE.steerResponse, dt);
  const sp = hypot(a.vx, a.vz);
  if (
    control &&
    !a.engage &&
    !a.stunt &&
    (a.mode === "ground" || a.mode === "air")
  ) {
    const rate =
      a.mode === "air"
        ? AIR.steer
        : a.sliding
          ? MOVE.slideTurn
          : lerp(MOVE.turnSlow, MOVE.turnFast, clamp(sp / MOVE.boost, 0, 1));
    if (aimed(I)) {
      const top =
          a.mode === "air"
            ? AIR.aim
            : a.sliding
              ? MOVE.aimSlide
              : lerp(MOVE.aimSlow, MOVE.aimFast, clamp(sp / MOVE.boost, 0, 1)),
        most = top * a.prof.turn * dt,
        off = wrap(I.aim - a.yaw) * (1 - exp(-MOVE.aimSnap * dt));
      a.yaw = wrap(a.yaw + clamp(off, -most, most));
    } else a.yaw = wrap(a.yaw + a.turn * rate * a.prof.turn * dt + I.look);
  } else if (a.mode === "wall") a.turn = clamp(a.turn + I.look * 12, -1.3, 1.3);
  a.airT = a.mode === "air" ? a.airT + dt : 0;
  if (control && a.mode === "ground" && !a.padT && !a.engage) launch(a, sim);

  if (a.engage && sim.engageMove(a, dt)) {
    /* combat is steering this tick */
  } else if (a.mode === "wall")
    control ? wallMove(a, I, dt, sim) : detach(a, 2);
  else if (a.mode === "grind")
    control ? grindMove(a, I, dt, sim) : offRail(a, 2);
  else if (a.mode === "ground") groundMove(a, I, dt, sim, control);
  else airMove(a, I, dt, sim, control);

  // Heads stop at the underside of bridges and billboards.
  if (a.y > oy) {
    const top = ceilingAt(a.x, a.z, oy) - HEAD;
    if (a.y > top) {
      a.y = max(top, oy - 0.05);
      a.vy = min(0, a.vy);
    }
  }
  if (a.dodgeT > 0) {
    const k = a.dodgeT / DODGE.time;
    a.x += a.dodgeX * k * dt;
    a.z += a.dodgeZ * k * dt;
  }
  if (a.mode !== "wall" && a.mode !== "grind") {
    const vx = a.vx,
      vz = a.vz;
    const c = collide(
      a,
      control && I.jumpHeld && !(a.move && a.mode === "ground")
        ? WALL.reach
        : 0.04,
    );
    if (c.hit) {
      const into = -(vx * c.nx + vz * c.nz),
        total = hypot(vx, vz);
      const fresh = c.id !== a.wallId || a.wallCool <= 0;
      const free =
        control &&
        a.dodgeT <= 0 &&
        !a.engage &&
        a.y < c.top - 0.35 &&
        total > WALL.min;
      const grab =
        a.mode === "air"
          ? (into > 0 || I.jumpHeld) && a.vy > -24 && (!I.plain || I.climb)
          : I.jumpHeld ||
            (I.boost && into > total * 0.35) ||
            // Rolling up a bank carries straight on into the wall.
            (!I.brake &&
              !I.plain &&
              a.rise > WALL.bankRise &&
              baseAt(a.x, a.z) > 0.6);
      if (free && fresh && grab && into > -2) {
        if (a.mode === "ground") a.vy = max(0, a.rise);
        attach(a, c, I, sim);
      } else if (c.touch && into > 0) {
        if (a.tumble && into > sim.splatSpeed) sim.wallSplat(a, c);
        else {
          // Glance along the wall and keep most of the speed.
          a.vx += c.nx * into;
          a.vz += c.nz * into;
          const s2 = hypot(a.vx, a.vz);
          if (s2 > 0.3 && control) {
            const n = lerp(s2, total, 0.75 * min(1, s2 / total + 0.25));
            a.vx *= n / s2;
            a.vz *= n / s2;
            a.yaw = wrap(a.yaw + wrap(atan2(a.vx, a.vz) - a.yaw) * 0.22);
          } else if (control) {
            const turn = wrap(atan2(-c.nz, c.nx) - a.yaw);
            a.yaw = wrap(
              a.yaw + (abs(turn) < PI / 2 ? turn : wrap(turn + PI)) * 0.15,
            );
          }
          if (into > 6) sim.emit("bump", a, null, into);
        }
      }
    }
    brushPast(a, I, control, dt);
    // Dodges, pushes and slow climbs must not sink into a bank or ramp.
    a.y = max(a.y, slopeAt(a.x, a.z, a.y));
    if (
      control &&
      !a.engage &&
      !(a.padT > 0) &&
      !I.plain && // auto-skate takes no rail on its way
      (a.mode === "ground" ? !I.brake : a.vy <= 2.5)
    )
      tryRail(a, sim, a.transfer > 0 ? RAIL.transferSnap : RAIL.snap);
  }
  const lit =
    I.boost &&
    control &&
    speedOf(a) > 5 &&
    canBoost(a) &&
    a.mode !== "air" &&
    !I.brake;
  fuelTick(a, lit, dt, sim);
  gain(a, POWER.trickle + (a.energyT > 0 ? ITEM.energyGain : 0), dt);
  if (a.mode === "ground" && !a.sliding) {
    a.flowT -= dt;
    if (a.flowT <= 0 && a.flow) {
      a.flow--;
      a.flowT = FLOW.time * 0.4;
      if (!a.flow) ((a.lastTrick = ""), breakChain(a));
    }
  }
  a.mx = (a.x - ox) / dt;
  a.mz = (a.z - oz) / dt;
  a.speed = speedOf(a);
  a.phase += dt * (2.2 + min(a.speed, 24) * 0.34) * a.prof.tempo;
}
