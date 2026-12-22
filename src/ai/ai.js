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
} from "../core/math.js";
import { boxes, rails, wedges, wedgeTop } from "../core/world.js";
import { COMBAT } from "../core/config.js";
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
const goal = { x: 0, z: 0 };
// Lines worth skating when a bot wants speed and power: rails that start low,
// ramps onto the rooftops and decks, and the kickers into the alleys.
const RUNS = [];
for (const q of rails)
  for (const e of [0, 1]) {
    if ((e ? q.by : q.ay) > 2) continue;
    const s = e ? 1 : -1;
    RUNS.push({
      x: (e ? q.bx : q.ax) + s * q.dx * 3,
      z: (e ? q.bz : q.az) + s * q.dz * 3,
      ex: e ? q.ax : q.bx,
      ez: e ? q.az : q.bz,
    });
  }
for (const w of wedges)
  RUNS.push({
    x: w.x,
    z: w.z - w.s * (w.hz + 1.5),
    ex: w.x,
    ez: w.z + w.s * (w.hz + 6),
  });
// The rooftops and their ramps split the floor into a court and two sides,
// joined at the middle and at both far ends.
const side = (x) => (x < -14 ? -1 : x > 14 ? 1 : 0);
function route(a, y) {
  const high = y > 2.5 && a.y < 1.5;
  if (high && abs(goal.x) > 13 && abs(goal.x) < 23) {
    // Someone is on a roof: take its ramp.
    const x = 18 * sign(goal.x),
      s = sign(goal.z);
    if (abs(a.x - x) > 2.5 || a.z * s < 1) ((goal.x = x), (goal.z = s * 1.5));
    return;
  }
  if (high && abs(goal.x) < 8 && abs(goal.z) > 27) {
    const s = sign(goal.z);
    if (abs(a.x) > 5.5 && a.z * s > 19.5) ((goal.x = 0), (goal.z = s * 19));
    return;
  }
  if (a.y > 2.5) return;
  const from = side(a.x),
    to = side(goal.x);
  if (from === to) return;
  const wall = 18 * (from || to),
    t = (wall - a.x) / (goal.x - a.x || 1),
    z = a.z + (goal.z - a.z) * t;
  if (abs(z) < 2.5 || abs(z) > 26) return;
  let best = 0,
    cost = 1e9;
  for (const g of [0, 27.5, -27.5]) {
    const c = hypot(wall - a.x, g - a.z) + hypot(goal.x - wall, goal.z - g);
    if (c < cost) ((cost = c), (best = g));
  }
  // Line up with the gap first, then go through it.
  goal.x =
    abs(a.z - best) < 2
      ? wall + 6 * (to || -from)
      : wall - 6 * (from ? -from : to);
  goal.z = best;
}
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
      false;
}
function pickTarget(a, sim) {
  let best = null,
    score = 1e9;
  for (const b of sim.team) {
    if (b === a || !b.hp) continue;
    // Weak, close and recently hostile rivals draw attention.
    const s =
      dist(a, b) +
      b.hp * 0.08 -
      (a.lastHit === b ? 7 : 0) -
      (b === a.brain.target ? 3 : 0) +
      abs(b.y - a.y) * 2;
    if (s < score) ((score = s), (best = b));
  }
  return best;
}
export function botIntent(a, I, sim, dt) {
  clear(I);
  const n = a.brain,
    p = PERSONALITY[a.prof.ai],
    lv = sim.level,
    R = sim.random;
  n.t -= dt;
  n.modeT -= dt;
  if (I.jumpHeld && (n.holdT -= dt) <= 0) I.jumpHeld = false;
  if (I.heavyHeld && (n.chargeT -= dt) <= 0) I.heavyHeld = false;
  const think = n.t <= 0;
  if (think) {
    n.t = lv.react * (0.8 + R() * 0.4);
    n.target = pickTarget(a, sim);
  }
  const b = n.target;
  if (!b || !b.hp) return;
  const d = dist(a, b),
    r = hypot(a.x, a.z),
    zone = sim.zone - 2.5;
  // One rival (two on hard) may press the player at once; the rest orbit.
  let pressing = 0;
  for (const o of sim.team)
    if (
      o !== a &&
      o.bot &&
      o.hp &&
      o.brain.target === sim.player &&
      o.brain.mode === "attack"
    )
      pressing++;
  const allowed = b !== sim.player || pressing < lv.attackers;
  if (think && n.modeT <= 0) {
    n.run = null;
    const x = R();
    n.side = R() < 0.5 ? -1 : 1;
    if (a.hp < p.retreat && x < 0.55 && d < 9)
      ((n.mode = "route"), (n.modeT = 1.8));
    else if (!allowed) ((n.mode = "circle"), (n.modeT = 0.9));
    else if (!a.gear && x < 0.35) ((n.mode = "gear"), (n.modeT = 2.2));
    else if (d > 9 && a.power < 60 && x < p.route + 0.3)
      ((n.mode = "route"), (n.modeT = 2.6));
    else ((n.mode = "attack"), (n.modeT = 1.6 + R() * 1.6));
  }
  if (n.mode === "attack" && !allowed) n.mode = "circle";
  goal.x = b.x;
  goal.z = b.z;
  if (r > zone) {
    goal.x = goal.z = 0;
    I.boost = r > zone + 2 && a.power > 10;
  } else if (n.mode === "circle") {
    const t = angle(b, a) + n.side * 0.8;
    goal.x = b.x + sin(t) * 8.5;
    goal.z = b.z + cos(t) * 8.5;
  } else if (n.mode === "gear") {
    let bd = 26;
    for (const g of sim.drops)
      if (
        sim.time >= g.ready &&
        g.y < a.y + 1.5 &&
        hypot(g.x, g.z) < zone &&
        dist(a, g) < bd
      )
        ((bd = dist(a, g)), (goal.x = g.x), (goal.z = g.z));
    if (a.gear || bd === 26) n.modeT = 0;
  } else if (n.mode === "route") {
    // Commit to one line: reach its start, then follow it to the end.
    if (!n.run) {
      let bd = 26;
      for (const q of RUNS) {
        const dd = hypot(q.x - a.x, q.z - a.z) * (0.6 + R() * 0.8);
        if (dd < bd && hypot(q.x, q.z) < zone && hypot(q.ex, q.ez) < zone)
          ((bd = dd), (n.run = q), (n.onRun = false));
      }
    }
    const q = n.run;
    if (!q) n.modeT = 0;
    else {
      if (hypot(q.x - a.x, q.z - a.z) < 2.2) n.onRun = true;
      goal.x = n.onRun ? q.ex : q.x;
      goal.z = n.onRun ? q.ez : q.z;
      if (n.onRun && hypot(q.ex - a.x, q.ez - a.z) < 3) n.modeT = 0;
    }
    I.boost = a.power > 30;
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
    I.boost = d > 8 && a.power > 25 && lv.aggression > 0.4;
  }
  if (n.mode !== "route" || !n.onRun)
    route(a, n.mode === "attack" && r <= zone ? b.y : 0);
  let want = atan2(goal.x - a.x, goal.z - a.z);
  // Steer around solids; sometimes run up them.
  if (a.mode === "ground") {
    const px = a.x + sin(a.yaw) * 5,
      pz = a.z + cos(a.yaw) * 5;
    for (const q of boxes)
      if (
        abs(px - q.x) < q.hx + 1.2 &&
        abs(pz - q.z) < q.hz + 1.2 &&
        a.y < q.top - 0.5 &&
        !(a.y > 0.2 && q.kind !== "slab" && abs(a.x - q.x) < q.hx - 0.5) // on its ramp
      ) {
        if (think && R() < p.route * 0.6 && a.speed > 11)
          ((I.jump = I.jumpHeld = true), (n.holdT = 0.75));
        else if (q.hx < q.hz) want = goal.z > a.z ? 0 : PI;
        else want = goal.x > a.x ? PI / 2 : -PI / 2;
      }
    for (const w of wedges) {
      const ahead = clamp(pz, w.z - w.hz, w.z + w.hz);
      if (
        abs(px - w.x) < w.hx + 0.8 &&
        abs(pz - w.z) < w.hz &&
        abs(a.x - w.x) > w.hx &&
        wedgeTop(w, ahead) > a.y + 0.7
      ) {
        if (think && R() < p.route * 0.5 && a.speed > 11)
          ((I.jump = I.jumpHeld = true), (n.holdT = 0.75));
        else want = w.s > 0 ? PI : 0; // round the low end
      }
    }
    if (
      think &&
      n.mode !== "attack" &&
      max(abs(px), abs(pz)) > 35 &&
      a.speed > 11 &&
      R() < p.route
    )
      ((I.jump = I.jumpHeld = true), (n.holdT = 0.6 + R() * 0.5));
  }
  // Wedged in a corner: back out towards the open floor for a moment.
  const pinned = a.mode === "ground" && a.speed < 1.5 && !a.stun && !a.down;
  n.pinT = pinned && !a.move ? n.pinT + dt : 0;
  if (n.pinT > 0.2) n.awayT = 0.6;
  if (n.awayT > 0) {
    n.awayT -= dt;
    want = atan2(a.x * 0.5 + sign(a.x) * 6 - a.x, a.z * 0.55 - a.z);
  }
  const off = wrap(want - a.yaw);
  I.steer = clamp(off * 2.4, -1, 1);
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

  // Defence reacts to the attacker's windup, at human-like delay.
  const threat =
    b.move &&
    b.mt < b.move.w &&
    b.move.w > lv.react * 0.35 &&
    d < b.move.reach + 2.5 &&
    abs(wrap(angle(b, a) - b.yaw)) < 1.4;
  if (threat && n.read !== b.moveCount) {
    n.read = b.moveCount;
    const x = R();
    if (x < lv.parry)
      n.parryAt = max(0.01, b.move.w - b.mt - 0.02 - R() * 0.12);
    else if (x < lv.parry + p.dodge * lv.aggression * 0.6 && a.power > 25)
      ((I.dodge = true), (I.steer = n.side));
    else if (x < lv.parry + p.dodge * 0.6 + p.guard) n.guardT = 0.45;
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
  if (!allowed || a.stun || a.down || r > zone + 1) return;
  const facing = abs(wrap(angle(a, b) - a.yaw));
  const level = abs(a.y - b.y) < 2;
  if (a.landed && a.move && a.hitT > 0) {
    // Finish strings: attack again, launch, or take the reward and leave.
    if (think)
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
    const near = countNear(a, sim, 5);
    if (near > 1 && a.power >= COMBAT.spinCost + 20 && R() < 0.5) I.spin = true;
    else if (a.power > 75 && R() < 0.35) I.signature = true;
    else if (a.gear === "BAT" && R() < 0.65) I.gear = true;
    else if (R() < p.heavy)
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
    a.prof.ai === "trickster" &&
    facing < 0.5 &&
    R() < 0.3
  )
    ((I.jump = I.jumpHeld = true), (n.holdT = 0.25));
}
function countNear(a, sim, r) {
  let n = 0;
  for (const b of sim.team) if (b !== a && b.hp && dist(a, b) < r) n++;
  return n;
}
export const newBrain = () => ({
  t: 0,
  modeT: 0,
  mode: "attack",
  side: 1,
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
});
