// Bots write the same intent object as a human controller, so they obey the
// same physics, power costs and attack timing.
import {
  sin,
  cos,
  abs,
  hypot,
  clamp,
  wrap,
  dist,
  angle,
  sign,
  PI,
  atan2,
  max,
  against,
} from "../core/math.js";
import {
  near,
  rails,
  wedges,
  groundAt,
  baseAt,
  LIMIT,
  onMap,
} from "../core/world.js";
import { route, way } from "../core/nav.js";
import { rushGoal } from "../core/rush.js";
import {
  COMBAT,
  MOVE,
  BAG,
  TIERS,
  STUNTS,
  STUNT,
  JAM,
  STYLE,
} from "../core/config.js";
import { WEAPON, isWeapon } from "../items/bag.js";
import { tankOf } from "../movement/fuel.js";
import { fooledBy, botGadget, clampAhead, turnTo } from "../items/gadgets.js";
import { airLeft, moreOf } from "../movement/stunts.js";
import { clearance } from "../core/world.js";
export const PERSONALITY = {
  rusher: {
    range: 3.4,
    heavy: 0.15,
    guard: 0.15,
    flank: 0.35,
    route: 0.25,
    retreat: 18,
    dodge: 0.35,
  },
  bruiser: {
    range: 3.7,
    heavy: 0.5,
    guard: 0.4,
    flank: 0.2,
    route: 0.08,
    retreat: 0,
    dodge: 0.1,
  },
  evader: {
    range: 3.5,
    heavy: 0.2,
    guard: 0.15,
    flank: 0.75,
    route: 0.45,
    retreat: 35,
    dodge: 0.6,
  },
  trickster: {
    range: 3.4,
    heavy: 0.35,
    guard: 0.1,
    flank: 0.55,
    route: 0.5,
    retreat: 22,
    dodge: 0.4,
  },
};
const goal = { x: 0, y: 0, z: 0 };
// Lines worth skating when a bot wants speed and power: every rail from
// either end, and the kickers.
const RUNS = [];
onMap(() => {
  RUNS.length = 0;
  for (const q of rails)
    for (const e of [0, 1]) {
      const s = e ? 1 : -1,
        y0 = e ? q.by : q.ay,
        y1 = e ? q.ay : q.by;
      if (y1 > y0 + 1) continue; // rails are not ridden uphill
      RUNS.push({
        x: (e ? q.bx : q.ax) + s * q.dx * (q.kind === "street" ? 3 : 0),
        y: y0,
        z: (e ? q.bz : q.az) + s * q.dz * (q.kind === "street" ? 3 : 0),
        ex: e ? q.ax : q.bx,
        ey: y1,
        ez: e ? q.az : q.bz,
      });
    }
  for (const w of wedges)
    if (w.kind === "kicker")
      RUNS.push({
        x: w.x,
        y: baseAt(w.x, w.z),
        z: w.z - w.s * (w.hz + 1.5),
        ex: w.x,
        ey: baseAt(w.x, w.z),
        ez: w.z + w.s * (w.hz + 8),
      });
});
function clear(I) {
  I.steer = 0;
  I.look = 0;
  I.aim = null;
  I.push = true;
  I.boost =
    I.brake =
    I.jump =
    I.light =
    I.heavy =
    I.dodge =
    I.parry =
    I.spin =
    I.signature =
    I.gear =
    I.reverse =
    I.idle =
    I.rest =
    I.next =
    I.quick =
    I.drop =
    I.swap =
    I.call =
    I.gadget =
      false;
  I.slot = I.trick = 0;
}
function pickTarget(a, sim) {
  let best = null,
    score = 1e9;
  for (const b of sim.team) {
    if (!against(a, b)) continue;
    // Weak, close and recently hostile rivals draw attention.
    const s =
      dist(a, b) +
      b.hp * 0.08 -
      (a.lastHit === b ? 7 : 0) -
      (b === a.brain.target ? 3 : 0) -
      // Whoever holds the crown or just won a rush has everybody after them.
      (b.hypeT > 0 ? 8 : 0) -
      (sim.rush.holder === b ? 10 : 0) +
      abs(b.y - a.y) * 0.8;
    if (s < score) ((score = s), (best = b));
  }
  return best;
}
// The best weapon for this distance: heavy hands up close, throws from afar.
function arm(a, d, I) {
  if (a.shot.live || a.move) return;
  let best = -1,
    score = 0;
  for (let i = 0; i < BAG.weapons; i++) {
    const s = a.bag[i];
    if (!s || s.uses <= 0) continue;
    const w = WEAPON[s.kind],
      far = w.reach > 10;
    const v =
      w.power *
      TIERS[s.tier].damage *
      (d > 7 ? (far ? 3 : 0.5) : far ? 0.5 : 1);
    const k = i === a.hand ? v * 1.5 : v; // no fidgeting between two
    if (k > score) ((score = k), (best = i));
  }
  if (best >= 0 && best !== a.hand) I.slot = best + 1;
}
// Uses a power-up when it helps, not when it is found.
function consume(a, n, d, I) {
  for (let i = BAG.weapons; i < BAG.weapons + BAG.items; i++) {
    const s = a.bag[i];
    if (!s) continue;
    const fight = n.mode === "attack" && d < 9;
    if (
      (s.kind === "MEDKIT" && a.hp < a.maxHp * 0.55) ||
      (s.kind === "ENERGY" && a.power < 35) ||
      (s.kind === "TURBO" && d > 9) ||
      (s.kind === "SHIELD" && fight && a.hp < a.maxHp * 0.85 && !a.shield) ||
      (s.kind === "RAGE" && fight)
    )
      return void (I.slot = i + 1);
  }
}
const wants = (a, g) => {
  if (!isWeapon(g.type)) return !a.bag[3] || !a.bag[4];
  if (!a.bag[1] || !a.bag[2]) return true;
  return a.bag[1].tier < g.tier && a.bag[1].kind === g.type;
};
// A trick, if there is time for it before the ground and nobody close to punish
// it. Now and then one of them misjudges that.
export function showOff(a, I, sim, d, keen) {
  showMore(a, I);
  if (a.mode !== "air" || a.stunt || a.stuntBuf > 0 || a.move || a.stun) return;
  if (a.airT < 0.05 || d < 9 || sim.random() > 0.004 + keen * 0.03) return;
  const id = 1 + ((sim.random() * STUNT.plain) | 0);
  if (airLeft(a) > STUNTS[id].time - 0.06 + sim.random() * 0.3) I.trick = id;
}
// More of a trick that has begun, if the flight is long enough for it.
function showMore(a, I) {
  if (!a.style || !a.stunt || I.trick) return;
  const q = STUNTS[a.stunt],
    gone = q.time - a.stuntT,
    more = moreOf(a, a.stunt, a.stunt);
  if (
    more &&
    gone > 0.06 &&
    gone < 0.1 &&
    airLeft(a) > STUNTS[more].time - gone + 0.1
  )
    I.trick = a.stunt;
}
export function botIntent(a, I, sim, dt) {
  clear(I);
  const n = a.brain,
    p = a.traits || PERSONALITY[a.prof.ai],
    lv = a.wits || sim.level,
    R = sim.random;
  // How full the tank is. A burn is finished once begun, not stuttered.
  const gas =
    a.turboT > 0 ? 1 : a.dry ? 0 : a.fuel / tankOf(a) + (a.boosting ? 0.2 : 0);
  n.t -= dt;
  n.modeT -= dt;
  if (I.jumpHeld && (n.holdT -= dt) <= 0) I.jumpHeld = false;
  if (I.heavyHeld && (n.chargeT -= dt) <= 0) I.heavyHeld = false;
  const think = n.t <= 0,
    jam = sim.script?.jam;
  if (think) {
    n.t = lv.react * (0.8 + R() * 0.4);
    // In a jam there is nobody to fight, only somebody to outdo.
    n.target = jam
      ? sim.team.find((o) => o !== a)
      : sim.script?.target?.(sim, a) || pickTarget(a, sim);
  }
  const b = n.target;
  if (!b || !b.hp) return;
  // Somebody grinds towards a clamp: whoever sees it in time hops over.
  if (think || n.hopAt > 0) {
    const t = clampAhead(sim, a);
    if (!t) n.hopAt = 0;
    else if (!n.hopAt) n.hopAt = R() < 0.25 + lv.parry ? 1 : 2;
    if (t && n.hopAt === 1) I.jump = I.jumpHeld = true;
  }
  const ghost = n.fool ? fooledBy(sim, a) : null;
  if (ghost) return chase(a, I, ghost, think);
  const d = dist(a, b),
    r = hypot(a.x, a.z),
    zone = sim.zone - 4;
  // One rival (two on hard) may press a player at once; the rest orbit.
  let pressing = 0;
  for (const o of sim.team)
    if (
      o !== a &&
      o.bot &&
      o.hp &&
      !(o.traits && o.traits.kite) &&
      o.brain.target === b &&
      o.brain.mode === "attack"
    )
      pressing++;
  const allowed =
    !jam &&
    (p.kite ||
      (sim.script?.press
        ? pressing < sim.script.press(sim, b)
        : (b.bot && b !== sim.player) || pressing < lv.attackers));
  // In a team match: somebody to help up, or to stay with.
  const errand = sim.script?.errand?.(sim, a) || null;
  // Tags only matter where the rules of the match count them.
  const turf = !sim.script || sim.script.turf;
  if (think && n.modeT <= 0) {
    n.run = null;
    const x = R();
    n.side = R() < 0.5 ? -1 : 1;
    if (jam) ((n.mode = "route"), (n.modeT = 6));
    else if (a.hp < p.retreat && x < 0.55 && d < 9)
      ((n.mode = "route"), (n.modeT = 1.8));
    else if (!allowed) ((n.mode = "circle"), (n.modeT = 0.9));
    else if (!a.side && x < (a.gear ? 0.2 : 0.4) && d > 5)
      ((n.mode = "gear"), (n.modeT = 6), (n.drop = null));
    else if (
      d > 7 &&
      x < p.route * 0.4 + (a.power < 40 || gas < 0.3 ? 0.35 : 0)
    )
      ((n.mode = "route"), (n.modeT = 4));
    else if (turf && d > 7 && x < p.route * 0.4 + 0.2)
      ((n.mode = "tag"), (n.modeT = 6));
    else ((n.mode = "attack"), (n.modeT = 2.4 + R() * 2));
  }
  // A rush draws most of them away from what they were doing.
  const rush = sim.rush && sim.rush.kind ? rushGoal(sim, a) : null;
  if (rush && think && n.rushed !== sim.rush.count) {
    n.rushed = sim.rush.count;
    n.keen = R() < 0.45 + lv.aggression * 0.25;
  }
  if (rush && n.keen && a.hp > p.retreat && !(n.mode === "attack" && d < 7))
    ((n.mode = "rush"), (n.modeT = 0.5));
  else if (n.mode === "rush")
    // It is over: settle it with whoever is close.
    ((n.mode = "attack"), (n.modeT = 5));
  if (n.mode === "attack" && !allowed) n.mode = "circle";
  // Shooters keep their distance and hold a line of fire.
  if (p.kite && n.mode === "attack") n.mode = "kite";
  // Everybody turns on a skater who is about to win on turf.
  const chief = sim.goals.leader;
  if (chief && against(a, chief) && think && n.mode !== "tag" && R() < 0.4)
    ((n.mode = "tag"), (n.modeT = 6));
  goal.x = b.x;
  goal.y = b.y;
  goal.z = b.z;
  if (r > zone) {
    goal.x = goal.y = goal.z = 0;
    I.boost = r > zone + 2 && gas > 0.1;
  } else if (errand) {
    goal.x = errand.x;
    goal.y = errand.y;
    goal.z = errand.z;
    I.boost = gas > 0.15 && hypot(errand.x - a.x, errand.z - a.z) > 14;
  } else if (n.mode === "rush" && rush) {
    goal.x = rush.x;
    goal.y =
      sim.rush.kind === 3 && sim.rush.holder
        ? sim.rush.holder.y
        : groundAt(rush.x, rush.z, rush.y + 0.5);
    goal.z = rush.z;
    I.boost = rush.d > 6 && gas > 0.2;
    const kind = sim.rush.kind;
    if (kind === 1 && rush.d < 5 && think && !sim.rush.wait) I.light = true;
    // Rings hang at head height or higher.
    if (kind === 2 && rush.d < 7 && rush.y > a.y + 2.4 && a.mode === "ground")
      ((I.jump = I.jumpHeld = true), (n.holdT = 0.4));
  } else if (n.mode === "kite") {
    const t = angle(b, a) + (d < p.kite ? 0 : n.side * 0.5);
    // Turn round to shoot once there is room.
    if (d < p.kite || d > p.kite * 1.9) {
      goal.x = b.x + sin(t) * p.kite * 1.4;
      goal.z = b.z + cos(t) * p.kite * 1.4;
    }
    I.boost = d < p.kite * 0.6 && gas > 0.25;
  } else if (n.mode === "circle") {
    const t = angle(b, a) + n.side * 0.8;
    goal.x = b.x + sin(t) * 8.5;
    goal.z = b.z + cos(t) * 8.5;
  } else if (n.mode === "gear") {
    // Rooftops hold the good loot, so height is worth a detour.
    if (!n.drop || sim.time < n.drop.ready) {
      let bd = 34;
      const had = n.drop;
      n.drop = null;
      if (!had)
        for (const g of sim.drops) {
          if (sim.time < g.ready || !wants(a, g) || hypot(g.x, g.z) > zone)
            continue;
          const dd = dist(a, g) + max(0, g.y - a.y) * 1.2 - g.grade * 5;
          if (dd < bd) ((bd = dd), (n.drop = g));
        }
    }
    const g = n.drop;
    if (g) ((goal.x = g.x), (goal.y = g.y), (goal.z = g.z));
    else n.modeT = 0;
    I.boost = gas > 0.4 && d > 5;
  } else if (n.mode === "route") {
    // Commit to one line: reach its start, then follow it to the end.
    if (!n.run) {
      let bd = 26;
      for (const q of RUNS) {
        const dd =
          (hypot(q.x - a.x, q.z - a.z) + max(0, q.y - a.y)) * (0.6 + R() * 0.8);
        if (dd < bd && hypot(q.x, q.z) < zone && hypot(q.ex, q.ez) < zone)
          ((bd = dd), (n.run = q), (n.onRun = false));
      }
    }
    const q = n.run;
    if (!q) n.modeT = 0;
    else {
      if (hypot(q.x - a.x, q.z - a.z) < 2.4 && abs(a.y - q.y) < 1.5)
        n.onRun = true;
      goal.x = n.onRun ? q.ex : q.x;
      goal.y = n.onRun ? q.ey : q.y;
      goal.z = n.onRun ? q.ez : q.z;
      if (n.onRun && hypot(q.ex - a.x, q.ez - a.z) < 3) n.modeT = 0;
    }
    I.boost = gas > 0.3;
  } else if (n.mode === "tag") {
    const ours = (t) => t.owner && !against(a, t.owner);
    if (!n.tag || ours(n.tag)) {
      let bd = 1e9;
      n.tag = null;
      for (const t of sim.goals.tags) {
        if (ours(t) || hypot(t.x, t.z) > zone) continue;
        const dd =
          hypot(t.x - a.x, t.z - a.z) +
          abs(t.y - a.y) -
          (chief && t.owner === chief ? 20 : 0);
        if (dd < bd) ((bd = dd), (n.tag = t));
      }
    }
    const t = n.tag;
    if (!t) n.modeT = 0;
    else {
      goal.x = t.x;
      goal.y = t.kind === "wall" ? baseAt(t.x, t.z) : t.y;
      goal.z = t.z;
      if (t.kind === "wall") {
        // Run in along the wall, then jump onto it.
        const s = sign(a.x - t.x) || 1;
        goal.x = t.x + s * (abs(a.z - t.z) > 6 ? 2 : -1);
        if (abs(a.x - t.x) < 3 && abs(a.z - t.z) < 5 && a.mode === "ground")
          ((I.jump = I.jumpHeld = true), (n.holdT = 0.6));
      }
    }
    I.boost = gas > 0.4;
  } else {
    // Lead a moving target instead of chasing where it was.
    const lead = clamp(d / max(8, a.speed + 6), 0, 0.7);
    goal.x += b.mx * lead;
    goal.z += b.mz * lead;
    if (d > 7 && p.flank > 0.3) {
      const t = angle(a, b) + (n.side * PI) / 2;
      goal.x += sin(t) * p.flank * 4;
      goal.z += cos(t) * p.flank * 4;
    }
    I.boost = d > 6 && gas > 0.25 && lv.aggression > 0.4;
  }
  // Close and level: go straight. Otherwise follow the route map.
  const riding = n.mode === "route" && n.onRun;
  const direct =
    riding || (abs(goal.y - a.y) < 1 && hypot(goal.x - a.x, goal.z - a.z) < 5);
  if (direct) {
    n.wx = goal.x;
    n.wz = goal.z;
    n.leap = n.boost = false;
    n.navT = 0;
  } else if ((n.navT -= dt) <= 0) {
    n.navT = 0.1;
    if (route(a, goal.x, goal.y, goal.z)) {
      n.wx = way.x;
      n.wz = way.z;
      n.leap = way.leap;
      n.boost = way.boost;
    } else ((n.wx = goal.x), (n.wz = goal.z), (n.leap = n.boost = false));
  }
  let want = atan2(n.wx - a.x, n.wz - a.z);
  if (a.mode === "ground") {
    const s = sin(a.yaw),
      c = cos(a.yaw);
    // The route goes up a building: boosted jump at its foot.
    if (
      n.boost &&
      a.boostCool <= 0 &&
      gas * tankOf(a) > 12 &&
      a.speed > 4 &&
      abs(wrap(want - a.yaw)) < 0.6
    ) {
      I.jump = I.jumpHeld = true;
      n.holdT = 0.45;
      n.riseT = 0.4;
    }
    // Leave a ledge at full speed when the route crosses a gap.
    if (n.leap && abs(wrap(want - a.yaw)) < 0.5) {
      const edge = groundAt(a.x + s * 1.6, a.z + c * 1.6, a.y);
      if (edge < a.y - 1) ((I.jump = I.jumpHeld = true), (n.holdT = 0.5));
    }
    // Walls on the way are for riding, more so for the showy skaters.
    if (think && !errand && a.speed > 11 && R() < p.route) {
      const px = a.x + s * 5,
        pz = a.z + c * 5;
      let wall = max(abs(px), abs(pz)) > LIMIT;
      for (const q of near(px, pz, 1.2).boxes)
        if (
          abs(px - q.x) < q.hx + 1.2 &&
          abs(pz - q.z) < q.hz + 1.2 &&
          a.y < q.top - 1.5 &&
          a.y + 3 > q.base
        )
          wall = true;
      if (wall && (n.mode !== "attack" || d > 8))
        ((I.jump = I.jumpHeld = true), (n.holdT = 0.6 + R() * 0.5));
    }
  }
  // Ordinary hops must not turn into boosted ones by accident.
  if (n.riseT > 0) ((n.riseT -= dt), (I.boost = true));
  else if (I.jumpHeld && a.mode !== "wall" && a.mode !== "grind")
    I.boost = false;
  if (think && a.tool) I.gadget = botGadget(sim, a, b, d);
  if (think) {
    arm(a, d, I);
    if (!I.slot) consume(a, n, d, I);
  }
  // Wedged in a corner: back out towards the open floor for a moment.
  // Close enough to whoever lies there to take care, with nothing in between.
  const close =
    errand &&
    a.mode === "ground" &&
    abs(errand.y - a.y) < errand.high &&
    hypot(errand.x - a.x, errand.z - a.z) < errand.turn &&
    clearance(a.x, a.y + 0.6, a.z, errand.x, errand.y + 0.6, errand.z, 0) >= 1;
  const pinned =
    !close && a.mode === "ground" && a.speed < 1.5 && !a.stun && !a.down;
  n.pinT = pinned && !a.move ? n.pinT + dt : 0;
  if (n.pinT > 0.2 && !(n.awayT > 0)) {
    n.awayT = 0.5;
    n.awayYaw = wrap(a.yaw + PI + (R() - 0.5) * 1.6);
  }
  if (n.awayT > 0) {
    n.awayT -= dt;
    want = n.awayYaw;
  }
  const off = wrap(want - a.yaw);
  I.steer = a.padT > 0 ? 0 : clamp(off * 2.4, -1, 1);
  if (
    abs(off) > 2.4 &&
    a.speed > 9 &&
    a.mode === "ground" &&
    think &&
    R() < 0.6
  )
    I.reverse = true;
  // Fighters leave a wall soon; others ride it out.
  if (
    a.mode === "wall" &&
    !I.jumpHeld &&
    think &&
    R() < (n.mode === "attack" ? 0.55 : 0.2)
  )
    I.jump = true;
  if (a.mode === "grind" && d < 6 && think && R() < 0.5)
    I.jump = I.jumpHeld = true;

  showOff(a, I, sim, jam ? 99 : d, jam ? 1 : p.route);
  if (
    jam &&
    think &&
    a.mode === "ground" &&
    a.speed > 8 &&
    !I.jumpHeld &&
    R() < JAM.hop[0] + JAM.hop[1] * lv.aggression
  )
    I.trick = 1 + ((R() * 5) | 0); // one that a plain jump has time for

  // Defence reacts to the attacker's windup, at human-like delay.
  // It may come from anybody, not only from the rival being chased.
  let foe = null;
  for (const o of sim.team)
    if (
      against(a, o) &&
      o.move &&
      o.mt < o.move.w &&
      o.move.w > lv.react * 0.35 &&
      dist(a, o) < o.move.reach + 2.5 &&
      abs(wrap(angle(o, a) - o.yaw)) < 1.4 &&
      (!foe || o === b)
    )
      foe = o;
  const seen = foe ? foe.moveCount * 8 + foe.id : 0;
  if (foe && n.read !== seen) {
    n.read = seen;
    const x = R();
    const parry = lv.parry + (p.parry || 0);
    if (x < parry)
      n.parryAt = max(
        0.01,
        (foe.move.w - foe.mt) / foe.windup - 0.02 - R() * 0.12,
      );
    else if (x < parry + p.dodge * lv.aggression * 0.6 && a.power > 25)
      ((I.dodge = true), (I.steer = n.side));
    else if (x < parry + p.dodge * 0.6 + p.guard) n.guardT = p.turtle || 0.45;
  }
  if (n.parryAt > 0 && (n.parryAt -= dt) <= 0) I.parry = true;
  if (n.guardT > 0) {
    n.guardT -= dt;
    I.brake = true;
    I.steer = 0;
    return;
  }
  if (a.stun > 0.25 && think && a.power > 40 && a.string >= 3 && R() < lv.parry)
    I.dodge = true;
  if (errand) {
    // Helping takes both hands, and whoever comes too fast only skates past.
    I.trick = 0;
    if (a.mode === "grind") I.jump = I.jumpHeld = true;
    else if (close) {
      const far = hypot(errand.x - a.x, errand.z - a.z) - errand.stay,
        // Not facing them: stop and turn, or it becomes a circle round them.
        wide = abs(off) > 0.5;
      if (far < 0 || wide || far < (a.speed - errand.slow) / MOVE.brake) {
        I.push = I.boost = I.jump = false;
        // Braking in a curve is a slide, and a slide keeps its speed.
        if (far < 0 || a.speed > errand.slow) ((I.brake = true), (I.steer = 0));
        else if (wide) I.idle = true;
        else I.push = true;
      }
    }
    return;
  }
  if (!allowed || a.stun || a.down || r > zone + 1) return;
  const facing = abs(wrap(angle(a, b) - a.yaw));
  const level = abs(a.y - b.y) < 2;
  if (a.landed && a.move && a.hitT > 0) {
    // Finish strings: attack again, launch, or take the reward and leave.
    if (think && a.style && a.move.style === "on") I.light = R() < 0.8;
    else if (think && a.style && !a.move.style && R() < STYLE.bot)
      I.parry = true;
    else if (think)
      R() < 0.2 + p.heavy * 0.6
        ? (I.heavy = true)
        : R() < 0.65 * lv.aggression + 0.2
          ? (I.light = true)
          : 0;
    return;
  }
  if (!think || n.wait > sim.time) return;
  if (
    level &&
    d < p.range + (a.speed > 18 ? 1 : 0) &&
    facing < 1.1 &&
    b.inv <= 0
  ) {
    n.wait = sim.time + (1.1 - lv.aggression * 0.6) * (0.7 + R() * 0.8);
    const many = countNear(a, sim, 5);
    if (many > 1 && a.power >= COMBAT.spinCost + 20 && R() < 0.5) I.spin = true;
    else if (a.power > 75 && R() < 0.35) I.signature = true;
    else if (a.gear && WEAPON[a.gear].heavy && R() < 0.55) I.gear = true;
    else if (R() < (b.waryT > 0 ? 0.75 : p.heavy))
      ((I.heavy = I.heavyHeld = true), (n.chargeT = R() * 0.45));
    else I.light = true;
  } else if (
    a.gear === "BOOMERANG" &&
    !a.shot.live &&
    d > 5 &&
    d < 14 &&
    facing < 0.4 &&
    R() < 0.45
  )
    ((I.gear = true), (n.wait = sim.time + 1.2));
  else if (
    a.gear === "SLINGSHOT" &&
    d > 6 &&
    d < 26 &&
    facing < 0.35 &&
    R() < 0.35 &&
    clearance(a.x, a.y + 1.2, a.z, b.x, b.y + 1.2, b.z, 0) > 0.95
  )
    ((I.gear = true), (n.wait = sim.time + 0.9 - lv.aggression * 0.3));
  else if (
    a.mode === "air" &&
    a.y > 1.6 &&
    d < 6 &&
    b.y < a.y - 0.8 &&
    R() < 0.6
  )
    I.heavy = true;
  else if (
    d < 7 &&
    d > 4 &&
    (p.hop || a.prof.ai === "trickster") &&
    facing < 0.5 &&
    R() < (p.hop || 0.3)
  )
    ((I.jump = I.jumpHeld = true), (n.holdT = 0.25));
}
// After a copy of the rival, until a blow goes through it.
function chase(a, I, t, think) {
  const off = turnTo(a, t),
    d = dist(a, t);
  I.steer = clamp(off * 2.4, -1, 1);
  I.boost = d > 8 && !a.dry;
  if (a.mode === "wall" || a.mode === "grind") I.jump = think;
  if (think && d < 2.6 && abs(off) < 1.2) I.light = true;
}
function countNear(a, sim, r) {
  let n = 0;
  for (const b of sim.team) if (against(a, b) && dist(a, b) < r) n++;
  return n;
}
export const newBrain = () => ({
  t: 0,
  modeT: 0,
  mode: "attack",
  side: 1,
  rushed: 0,
  keen: false,
  target: null,
  wait: 1.2,
  holdT: 0,
  chargeT: 0,
  parryAt: 0,
  guardT: 0,
  read: -1,
  run: null,
  onRun: false,
  pinT: 0,
  awayT: 0,
  awayYaw: 0,
  navT: 0,
  wx: 0,
  wz: 0,
  leap: false,
  boost: false,
  riseT: 0,
  drop: null,
  tag: null,
  fool: 0, // whose decoy it is after, by place in the team
  hopAt: 0, // a clamp ahead: 1 it was seen, 2 it was not
});
