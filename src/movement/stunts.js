// Tricks in the air. The stick says which when the trick button goes down, and
// from then on the skater is committed: the flight goes on as it was, and a
// landing in the middle of it is a fall. Different tricks in a row make a chain,
// and every clean landing pays fuel and health for it. No DOM, no Three.js.
import { STUNTS, STUNT, FLOW, AIR } from "../core/config.js";
import { atan2, floor, PI, min, max, hypot, wrap, exp } from "../core/math.js";
import { groundAt } from "../core/world.js";
import { refuel } from "./fuel.js";

// Which trick a stick means: x to the right, y ahead, as the player sees it.
const ROUND = [2, 7, 5, 9, 3, 8, 4, 6]; // from straight ahead to the right
export const stuntFor = (x, y) =>
  hypot(x, y) < 0.3 ? 1 : ROUND[(floor(atan2(x, y) / (PI / 4) + 0.5) + 8) % 8];

// The same trick pressed again while it begins: a flip or spin goes round twice,
// and a grab becomes the skater's own trick, or the one off a wall.
export const DOUBLE = 8, // further on in STUNTS than the single one
  OWN = 18;
export function moreOf(a, id, asked) {
  const q = STUNTS[id];
  if (!q || id > STUNT.plain || q.name !== STUNTS[asked]?.name) return 0;
  if (id > 1) return a.style > 0 ? id + DOUBLE : 0;
  if (a.style < 2) return 0;
  return OWN + a.body + (a.style > 2 && a.offWall ? 4 : 0);
}

// Seconds until somebody in the air is down again, if nothing is in the way.
export function airLeft(a) {
  const up = max(0, a.vy) / AIR.gravityUp,
    g = AIR.gravityDown,
    drop =
      a.y +
      (a.vy > 0 ? (a.vy * up) / 2 : 0) -
      groundAt(a.x + a.vx * 0.4, a.z + a.vz * 0.4, a.y + 1),
    v = max(0, -a.vy);
  return up + (-v + Math.sqrt(v * v + 2 * g * max(0, drop))) / g;
}
function begin(a, sim, id) {
  a.stunt = id;
  a.stuntT = STUNTS[id].time;
  a.stuntN++;
  a.stuntBuf = a.stuntNext = 0;
  a.jumping = false;
  a.offWall = a.wallCool > 0;
  sim.emit("stunt", a, null, STUNTS[id].name, id);
}
export function dropStunt(a) {
  a.stunt = a.stuntT = a.stuntBuf = a.stuntNext = 0;
}
const fresh = (a, name) =>
  ![a.did1, a.did2].some((id) => id && STUNTS[id].name === name);
function complete(a, sim, addFlow) {
  const { name } = STUNTS[a.stunt];
  // One of the last two again is worth points, but is no new link.
  if (fresh(a, name)) {
    a.chain = min(STUNT.chain, a.chain + 1);
    a.owed++;
  }
  a.did2 = a.did1;
  a.did1 = a.stunt;
  a.stunt = a.stuntT = 0;
  addFlow(a, sim, name);
}
// In the air, before the body moves. `addFlow` is the skating's own.
export function stuntTick(a, dt, sim, addFlow) {
  if (a.stunt) {
    if (a.move || a.dashT > 0 || a.dodgeT > 0) return dropStunt(a);
    const q = STUNTS[a.stunt],
      gone = q.time - a.stuntT,
      more =
        a.stuntBuf > 0 && gone < q.time * STUNT.again
          ? moreOf(a, a.stunt, a.stuntNext)
          : 0;
    if (more) {
      a.stunt = more;
      a.stuntT = STUNTS[more].time - gone;
      a.stuntBuf = a.stuntNext = 0;
      sim.emit("stunt", a, null, STUNTS[more].name, more);
    }
    if ((a.stuntT -= dt) <= 0) complete(a, sim, addFlow);
    else if (hypot(a.vx, a.vz) > 3)
      a.yaw = wrap(
        a.yaw + wrap(atan2(a.vx, a.vz) - a.yaw) * (1 - exp(-STUNT.align * dt)),
      );
  }
  if (!a.stunt && a.stuntBuf > 0 && a.stuntNext && !a.move && !a.dodgeT)
    begin(a, sim, a.stuntNext);
}
// Down again. False: in the middle of a trick, and that is a fall.
export function landStunts(a, sim, addFlow) {
  if (a.stunt && (a.move || a.dashT > 0 || a.dodgeT > 0)) dropStunt(a);
  if (a.stunt) {
    if (a.stuntT > STUNT.slack) {
      dropStunt(a);
      breakChain(a);
      return false;
    }
    complete(a, sim, addFlow);
  }
  if (a.owed) {
    const links = a.chain - 1,
      n = a.owed;
    refuel(a, n * (STUNT.fuel + STUNT.fuelChain * links));
    if (a.chain >= STUNT.lift) {
      if (!(a.lift > 0)) sim.emit("lift", a);
      a.lift = STUNT.liftTime;
    }
    const was = a.hp;
    // A crew in the story gets its breath back, not its health: fights with one
    // went on half as long again.
    if (!a.sore && !(a.bot && sim.script))
      a.hp = min(a.maxHp, a.hp + n * STUNT.heal * links);
    a.owed = 0;
    a.flowT = max(a.flowT, FLOW.time);
    sim.emit("nailed", a, null, a.chain, a.hp - was);
  }
  return true;
}
export function breakChain(a) {
  a.chain = a.owed = a.did1 = a.did2 = 0;
}
