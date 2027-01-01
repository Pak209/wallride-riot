// Auto-skate. A skater who is locked on and has it switched on rides to the
// foe by itself, and in town to the marked place: the plain route at push speed, with a jump or a boost only
// where the route map says the way needs one. Everything else stays with the
// player, and so does the skating the moment they steer or brake.
//
// It works from the skater's own fields alone (`auto`, `lock`, the timers
// below), which all travel in the match packet, so the host and a guest who
// plays ahead steer alike. No DOM and no Three.js.
import { AUTO, AIR, MOVE } from "../core/config.js";
import { abs, min, max, hypot, atan2, sin, cos, wrap } from "../core/math.js";
import { groundAt, pads } from "../core/world.js";
import { route, way } from "../core/nav.js";

// What moves the skater while it rides: the player's own buttons, with the
// steering filled in. `plain` keeps it off rails and banked walls on the way.
const drive = { plain: true };
const goal = { x: 0, y: 0, z: 0, mx: 0, mz: 0 };
// Where it is going, and how that moves, in metres a second: the foe, or, with
// nobody locked on, the place that the script of the match sends the player to
// (`ride`: the town's marker). Rooms have no script, so guests agree.
export function autoGoal(a, sim) {
  const b = a.lock || (a === sim.player && sim.script?.ride?.(a));
  if (!b) return null;
  goal.x = b.x;
  goal.y = b.y;
  goal.z = b.z;
  goal.mx = b.mx || 0;
  goal.mz = b.mz || 0;
  return goal;
}
// How far a skater at `v` metres a second flies before it is `drop` metres
// above where it left the ground, on the way down. `up` is the speed it leaves
// with and `hold` how long the jump stays down, as the air has it in skate.js.
function carry(v, up, drop, hold, dt) {
  let y = 0,
    vy = up,
    t = 0,
    held = up > 0;
  while (t < 4) {
    if (held && t >= hold && vy > 0) ((vy *= AIR.cut), (held = false));
    vy = max(
      vy - (vy > 0 ? AIR.gravityUp : AIR.gravityDown) * dt,
      -AIR.terminal,
    );
    y += vy * dt;
    t += dt;
    if (y <= drop && vy <= 0) break;
  }
  return v * t;
}
// Which way to go for (wx, wy, wz). A launch pad that lies on the way, and is
// not `onto`, the one the way leads onto, would throw it somewhere else: it
// goes round.
function heading(a, wx, wy, wz, onto) {
  const dx = wx - a.x,
    dz = wz - a.z,
    d = hypot(dx, dz) || 1,
    ux = dx / d,
    uz = dz / d;
  for (const p of pads) {
    // On its own level, or on one it may come down on along the way.
    const level = abs(p.y - a.y) <= 1;
    if (p === onto || (!level && (p.y > a.y || p.y < wy - 1))) continue;
    const px = p.x - a.x,
      pz = p.z - a.z,
      along = px * ux + pz * uz,
      side = px * uz - pz * ux;
    // Only one that lies across the line. On its own level it sees the pad
    // coming and the line ends where the way turns; one on a level below
    // is where it comes down, and the air leaves no time to go round.
    if (
      along <= 0 ||
      along >= (level ? min(d, AUTO.ahead) : d + p.r) ||
      abs(side) > p.r + 0.15
    )
      continue;
    // Past it on the side it is on already.
    const k = (side > 0 ? -1 : 1) * (p.r + AUTO.berth);
    return atan2(px + uz * k, pz - ux * k);
  }
  return atan2(dx, dz);
}
// In reach of the goal: a blow closes the rest.
const there = (a, g) =>
  hypot(g.x - a.x, g.z - a.z) < AUTO.reach && abs(g.y - a.y) < AUTO.level;
function begin(a, sim) {
  a.auto = true;
  a.autoLeft = 1e4;
  a.autoLag = 0;
  a.autoWall = false;
  sim.emit("auto", a, a.lock, "on", 1);
}
// `why`: off, lost, hit, hands, there or stuck.
function end(a, sim, why) {
  a.auto = a.autoWall = false;
  a.autoT = a.autoUp = a.autoLag = a.autoLeft = 0;
  sim.emit("auto", a, null, why, 0);
}
// Returns the buttons that move `a` in this tick: `I` itself, or `I` with the
// way to the foe steered in.
export function autoSkate(a, I, sim, dt) {
  // Bots find their own way. One that takes over from a player who left
  // does not ride on for them.
  if (a.bot) return (a.auto && end(a, sim, "off"), I);
  if (I.auto) {
    if (a.auto) end(a, sim, "off");
    else {
      // With nobody locked on, it takes the nearest foe first. One who is in
      // reach already needs no ride.
      if (!a.lock) sim.toggleLock(a);
      const to = autoGoal(a, sim);
      if (to && !there(a, to)) begin(a, sim);
    }
  }
  if (!a.auto) return I;
  const g = autoGoal(a, sim);
  if (!g) return (end(a, sim, "lost"), I);
  if (a.stun || a.down) return (end(a, sim, "hit"), I);
  if (I.brake || I.aim != null || I.steer) return (end(a, sim, "hands"), I);
  const far = hypot(g.x - a.x, g.z - a.z),
    up = g.y - a.y;
  // A place is reached standing: one who comes in fast, or in the air, lands
  // and brakes first. A foe is met at any speed.
  const halt =
    there(a, g) &&
    !a.lock &&
    (a.mode !== "ground" || hypot(a.vx, a.vz) > AUTO.arrive + 1);
  if (there(a, g) && !halt) return (end(a, sim, "there"), I);
  let wx = g.x,
    wy = g.y,
    wz = g.z,
    left = far,
    leap = false,
    boost = false,
    onto = null,
    square = 0; // which way a boosted jump meets its wall head-on
  if (!(far < AUTO.near && abs(up) < 1) && route(a, g.x, g.y, g.z, true)) {
    wx = way.x;
    wy = way.y;
    wz = way.z;
    left = way.left;
    leap = way.leap;
    boost = way.boost;
    onto = way.pad;
    if (boost) square = atan2(wx - way.fx, wz - way.fz);
  }
  Object.assign(drive, I);
  drive.steer = drive.look = 0;
  drive.push = true;
  drive.rest = drive.idle = false;
  // Off the ground it keeps the course it left on. The route map knows the
  // ground under a jump and not where the jump is going, and a launch pad
  // throws where the pad points.
  const want =
    a.mode === "air"
      ? hypot(a.vx, a.vz) > 1
        ? atan2(a.vx, a.vz)
        : a.yaw
      : heading(a, wx, wy, wz, onto);
  drive.aim = want;
  if (a.mode === "ground") {
    const off = abs(wrap(want - a.yaw));
    // A wall is ridden only on the way up a climb that the route asks for,
    // and where a launch pad throws it: one that a fall or a hop carries it
    // into is glanced off.
    a.autoWall = boost && wy > a.y + 1;
    // The way goes up the face of a building: a boosted jump at its foot.
    if (boost && wy > a.y + 1) {
      if (a.boostCool > 0 || (a.fuel <= AUTO.fuel && !(a.turboT > 0))) {
        // Not again so soon, or not on so little: roll out and wait for it.
        // (For fuel only as long as its patience lasts.)
        drive.push = false;
        drive.rest = true;
        if (a.boostCool > 0) a.autoLag = 0;
      } else if (a.speed > 4 && off < AUTO.face) {
        // Head-on: the burst of the boost goes where it points, and a wall
        // met askew is ridden along and throws it off sideways at the top.
        // A low step it takes as it comes, or it is thrown clean across.
        if (wy - a.y > AUTO.step) drive.aim = square;
        drive.jump = true;
        a.autoT = AUTO.hop;
        a.autoUp = AUTO.rise;
      }
    } else if ((leap || wy < a.y - 1) && off < AUTO.face) {
      // An edge, with the way going on across a gap or on a level below. It
      // rolls off, or jumps as high as it takes, whichever comes down nearest
      // the far side; and if it is too fast for either it slows down first.
      const sx = sin(a.yaw),
        sz = cos(a.yaw);
      let edge = 0;
      for (let e = 0.4; e <= AUTO.ahead && !edge; e += 0.4)
        if (groundAt(a.x + sx * e, a.z + sz * e, a.y) < a.y - 1) edge = e;
      if (edge) {
        const v = hypot(a.vx, a.vz),
          over = hypot(wx - a.x, wz - a.z),
          drop = wy - a.y,
          run = max(0, edge - AUTO.edge); // it jumps this far on
        let hold = -1,
          miss = drop < 0 ? edge + carry(v, 0, drop, 0, dt) - over : 1e9;
        if (leap)
          for (let h = 0; h <= AUTO.hop; h += 0.05) {
            const m = run + carry(v, AIR.jump, drop, h, dt) - over;
            if (abs(m) < abs(miss)) ((miss = m), (hold = h));
          }
        if (miss > AUTO.miss) {
          drive.brake = true;
          drive.push = false;
        } else if (hold >= 0 && !run) {
          drive.jump = true;
          a.autoT = hold;
        } else if (miss > 0) {
          drive.push = false;
          drive.rest = true;
        }
      }
    } else if (abs(up) < AUTO.level && left < far + AUTO.near) {
      // The last stretch. It comes in at a speed from which it rolls out
      // short of the foe if the player does nothing; a foe who skates off
      // is followed at his own speed on top of that.
      const v = hypot(a.vx, a.vz),
        off = (g.mx * (g.x - a.x) + g.mz * (g.z - a.z)) / (far || 1),
        slow = AUTO.arrive + max(0, off);
      if (v > slow && far - AUTO.reach < (v - slow) / MOVE.brake) {
        drive.brake = true;
        drive.push = false;
      }
    }
  }
  if (halt && a.mode === "ground") {
    drive.brake = true;
    drive.push = drive.jump = false;
  }
  // Switched on in the middle of a grind, it steps off the rail.
  if (a.mode === "grind") drive.jump = true;
  if (a.padT > 0) a.autoWall = true;
  // (A jump the player holds down into a wall is the player's own wallride.)
  drive.climb = a.autoWall || I.jumpHeld;
  // Its own jumps are held for their height, in the air only: a jump that is
  // still down on a wall would kick off it when let go.
  if (a.autoT > 0 && a.mode === "air") drive.jumpHeld = true;
  if (a.autoUp > 0) drive.boost = true;
  // A hop over a gap must not turn into a boosted jump because Shift is down.
  else if (a.autoT > 0) drive.boost = false;
  // It has to get nearer, by the route map's count of what is left of the
  // way. A foe who moves off takes that count with him: chasing is not being
  // stuck. Going round in a circle is, and so is leaning on a wall.
  a.autoLeft += hypot(g.mx, g.mz) * dt;
  if (left < a.autoLeft - AUTO.gain) {
    a.autoLeft = left;
    a.autoLag = 0;
  } else if (a.move || a.engage)
    a.autoLag = 0; // a blow moves the skater itself
  else if ((a.autoLag += dt) > AUTO.patience) return (end(a, sim, "stuck"), I);
  return drive;
}
