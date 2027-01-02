// The hologram guide: a skater the training course rezzes in to show a move.
// It plays a tape (see tapes.js) through the same intent object and the same
// controller as everybody else, so what it shows is what the controls do.
// A move on the street is first flown in a match of its own, where nobody
// sees it: a start from which the guide cannot finish is never shown.
// Pure rules, no DOM.
import { GUIDE, BAG } from "../core/config.js";
import {
  sin,
  cos,
  abs,
  max,
  hypot,
  PI,
  clamp,
  wrap,
  angle,
} from "../core/math.js";
import {
  groundAt,
  clearance,
  blocker,
  rails,
  tags,
  RADIUS,
  map,
} from "../core/world.js";
import { Sim } from "../core/sim.js";
import { startMove, cancelAttack } from "../combat/combat.js";
import { newSlot } from "../items/bag.js";
import { DID, WHEN, TAPES } from "./tapes.js";

export const CONTROLS = [
  "move",
  "boost",
  "guard",
  "jump",
  "light",
  "heavy",
  "dodge",
  "parry",
  "gear",
  "special",
  "spin",
  "item",
  "lock",
  "swap",
  "weapon",
];
// Things that happen to a skater who has left the line of a move.
const STRAY = ["bump", "pad", "grind", "wall", "lip", "reverse"];
const PART = { wall: "wall", tag: "wall", rail: "grind" };
// And to a hologram enemy that has been knocked out of a fight.
const AWAY = ["pad", "grind", "wall"];
// A blow that reached somebody, whether or not they had their guard up.
const TOUCH = ["hit", "block"];
const event = { type: "", a: null, b: null, data: null, n: 0 };

// One showing of a tape: which cue is next, what is pressed, what was done.
class Showing {
  constructor() {
    this.down = {}; // each control: 0 up, 1 tapped, 2 held
    this.edge = {}; // pressed since the last tick
    this.tapT = {};
    // For the screen: what is down now, and the taps since the showing began.
    this.held = {};
    this.taps = {};
    this.clear();
    this.tape = this.a = this.foe = this.other = null;
    this.over = true;
  }
  clear() {
    for (const k of CONTROLS) {
      this.down[k] = this.tapT[k] = this.taps[k] = 0;
      this.edge[k] = this.held[k] = false;
    }
  }
  // `at`: the start, with the mark its cues may wait for.
  // `other`: the second enemy, where the move is shown on two.
  begin(tape, a, foe, at, other = null) {
    this.tape = tape;
    this.a = a;
    this.foe = foe;
    this.other = other;
    this.need = tape.need * (other ? 2 : 1);
    this.yaw = this.aim = at.yaw;
    this.mx = at.mx;
    this.mz = at.mz;
    this.y = at.y;
    this.flip = at.flip;
    this.rate = 0; // radians a second by which `aim` keeps turning
    this.cue = 0;
    this.met = false;
    this.t = this.clock = 0;
    this.pause = GUIDE.rez;
    this.n = 0; // how much of the move it has done, as a step counts it
    this.fast = false;
    this.over = this.won = this.stray = this.cut = false;
    this.up = false; // off the ground
    this.sprang = 9; // seconds since it last pressed jump
    this.ask = ""; // what the hologram enemy has been asked for
    this.stance = tape.foe || "stand";
    this.clear();
  }
  press(k, how, sim) {
    this.down[k] = how;
    this.edge[k] = this.held[k] = true;
    if (how === 1) this.taps[k]++;
    this.tapT[k] = how === 1 ? GUIDE.tap : 0;
    if (k === "jump") this.sprang = 0;
    sim.emit("press", this.a, null, k, how);
  }
  lift(k, sim) {
    if (!this.down[k]) return;
    this.down[k] = this.tapT[k] = 0;
    this.held[k] = false;
    sim.emit("release", this.a, null, k);
  }
  // Which way `move` is pushed: 0 not at all, 1 ahead, 3 right, 5 back, 7
  // left of the way it set off. On classic keys (`tank`): 1 straight on, 8
  // and 2 on and turning left or right, 7 and 3 only turning, as when braking.
  dir(tank) {
    if (this.over || !this.down.move) return 0;
    if (!tank)
      return ((8 - Math.round((wrap(this.aim - this.yaw) * 4) / PI)) % 8) + 1;
    if (!this.tape.turns) return 1;
    const off = wrap(this.aim - this.a.yaw),
      only = this.down.guard > 0;
    if (abs(off) < GUIDE.bend) return only ? 0 : 1;
    return off > 0 ? (only ? 7 : 8) : only ? 3 : 2;
  }
  // The controls as an intent, the way a pad would send them.
  write(I) {
    const d = this.down,
      e = this.edge,
      move = d.move > 0;
    I.look = 0;
    I.aim = move ? this.aim : null;
    I.push = move;
    I.rest = !move;
    I.boost = d.boost > 0;
    I.brake = d.guard > 0;
    I.steer =
      I.brake && move ? clamp(wrap(this.aim - this.a.yaw) * 1.6, -1, 1) : 0;
    I.jump = e.jump;
    I.jumpHeld = d.jump > 0;
    I.light = e.light;
    I.heavy = e.heavy;
    I.heavyHeld = d.heavy > 0;
    I.dodge = e.dodge;
    I.parry = e.parry;
    I.spin = e.spin;
    I.signature = e.special;
    I.gear = e.gear;
    I.lock = e.lock;
    I.slot = e.item ? 4 : e.weapon ? 2 : 0;
    I.swap = d.swap > 0;
    I.reverse = I.idle = I.next = I.quick = I.drop = false;
    for (const k of CONTROLS) e[k] = false;
  }
  event(sim, type, a, b, data, n) {
    if (this.over) return;
    if (a === this.a ? this.avoid(type) : this.foes(a) && AWAY.includes(type)) {
      const c = this.tape.cues[this.cue];
      if (c.anyway) return this.end(sim, this.n >= this.need - 1e-6);
      this.stray = true;
    }
    // Somebody else has started on the enemy: the guide steps aside. (One
    // enemy knocked into the other is still the guide's doing.)
    if (this.foes(b) && a !== this.a && !this.foes(a) && TOUCH.includes(type))
      this.cut = true;
    const on = DID[this.tape.did].on;
    if (!on) return;
    event.type = type;
    event.a = a;
    event.b = b;
    event.data = data;
    event.n = n;
    this.n += on(this, sim, event, this.a);
  }
  foes(x) {
    return !!x && (x === this.foe || x === this.other);
  }
  avoid(type) {
    return STRAY.includes(type) && type !== PART[this.tape.from];
  }
  // Called once a tick, after everybody has moved.
  step(sim, dt) {
    if (this.over) return;
    if (this.cut) return this.end(sim, false);
    if (this.pause > 0) return void (this.pause -= dt);
    const tape = this.tape,
      a = this.a;
    this.clock += dt;
    this.t += dt;
    const each = DID[tape.did].each;
    if (each) this.n += each(this, sim, dt, a);
    this.sprang += dt;
    if (tape.from === "lane") {
      // On open ground it keeps to the level it started on, and leaves the
      // ground only by its own jump: never over an edge.
      const up = a.mode !== "ground";
      if (
        up
          ? !this.up && this.sprang > GUIDE.spring
          : abs(a.y - this.y) > GUIDE.level
      )
        this.stray = true;
      this.up = up;
      if (!up && railed(a)) this.stray = true;
    }
    for (const k of CONTROLS)
      if (this.tapT[k] > 0 && (this.tapT[k] -= dt) <= 1e-6) this.lift(k, sim);
    this.aim = wrap(this.aim + this.rate * dt);
    // One cue a tick at most, so the next one sees what this one did.
    const c = tape.cues[this.cue];
    if (c.when && !this.met) {
      const late = this.t > (c.within ?? GUIDE.patience);
      if (WHEN[c.when](this, sim) || (late && c.anyway))
        ((this.met = true), (this.t = 0));
      else if (late) return this.end(sim, false);
    }
    if ((this.met || !c.when) && this.t >= (c.wait || 0) - 1e-6) {
      if (c.count) this.n = 0;
      if (c.aim != null) this.aim = wrap(this.yaw + c.aim * this.flip);
      if (c.turn != null) this.rate = c.turn * this.flip;
      if (c.drop) for (const k of c.drop) this.lift(k, sim);
      if (c.hold) for (const k of c.hold) this.press(k, 2, sim);
      if (c.tap) for (const k of c.tap) this.press(k, 1, sim);
      if (c.foe === "swing") this.ask = c.foe;
      else if (c.foe) this.stance = c.foe;
      this.cue++;
      this.met = false;
      this.t = 0;
    }
    if (this.cue >= tape.cues.length) this.end(sim, this.n >= this.need - 1e-6);
    else if (this.clock > (tape.time || GUIDE.time)) this.end(sim, false);
  }
  end(sim, won) {
    this.over = true;
    this.won = won;
    for (const k of CONTROLS) {
      this.lift(k, sim);
      this.taps[k] = 0;
    }
  }
}

// ---------------------------------------------------------------- the lab
// A match with nobody in it but stand-ins for the guide and, in a fight, for
// the hologram enemy. Nothing a solid skater does can reach the guide, so a
// showing goes on the street exactly as it went here, unless somebody goes
// for the hologram enemy meanwhile; then the guide steps aside.
let lab = null;
const nobody = { id: 0, build: null },
  stooge = { id: 0, build: null },
  ghost = { id: 0, build: null },
  second = { id: 0, build: null },
  trial = new Showing(),
  nothing = () => {};
const alone = {
  live: false,
  begin() {},
  intent(a, I) {
    if (a === ghost) trial.write(I);
    else stand(I, trial.stance === "guard");
    return true;
  },
  event: (sim, type, a, b, data, n) => trial.event(sim, type, a, b, data, n),
  tick(sim, dt) {
    trial.step(sim, dt);
    serve(sim, trial);
  },
};
// What a tape hands the guide as it is rezzed in (`kit`).
function hand(a, tape) {
  const k = tape.kit;
  if (!k) return;
  if (k.item) a.bag[BAG.weapons] = newSlot(a, k.item, 1);
  if (k.weapon) a.bag[1] = newSlot(a, k.weapon, 0);
  if (k.hp) a.hp = Math.round(a.maxHp * k.hp);
}
// Flies `tape` from the start `at`, for the body and gear of `a`. In a fight
// the enemy `foe` stands at `at.pose`; otherwise where it is. 0: the guide
// does not do the move from there; 1: it does; 2: and everybody stays on the
// level they started on. `other`: a second enemy, at `at.pose.other`.
function flies(tape, at, a, dt, foe = null, other = null) {
  const pose = foe && (at.pose || foe),
    two = other && pose.other;
  // Nobody is rezzed in inside something solid: they would be pushed out of
  // it, to wherever that leaves them.
  if (blocker(at) || (pose && blocker(pose))) return 0;
  if (!lab) lab = new Sim(() => 0.5);
  if (lab.map !== map || lab.script !== alone) {
    // The same places in line as on the street: player, enemy, guide.
    lab.start([nobody, stooge, ghost, second], true, false, alone);
    lab.drops.length = 0;
  }
  nobody.hp = stooge.hp = second.hp = 0;
  for (const q of lab.pellets) q.live = false; // nothing left from last time
  if (foe) {
    stooge.id = foe.id;
    stooge.body = foe.body;
    stooge.build = foe.build;
    lab.place(stooge, pose, pose.yaw, true, true);
  }
  if (two) {
    second.id = other.id;
    second.body = other.body;
    second.build = other.build;
    lab.place(second, two, two.yaw, true, true);
  }
  ghost.id = a.id;
  ghost.body = a.body;
  ghost.build = a.build;
  lab.place(ghost, at, at.yaw, true, true);
  hand(ghost, tape);
  if (foe) ((stooge.lock = ghost), (stooge.inShow = true));
  // The course may have hung a tag somewhere else than the arena does.
  for (const t of lab.goals.tags) {
    const { x, y, z } = at.tag && at.tag.id === t.id ? at.tag : tags[t.id];
    Object.assign(t, { x, y, z });
  }
  lab.over = false;
  trial.begin(tape, ghost, foe ? stooge : null, at, two ? second : null);
  for (let t = 0; t < GUIDE.time + 2 && !trial.over; t += dt) {
    lab.tick(dt);
    lab.drain(nothing);
  }
  if (!trial.won || trial.stray) return 0;
  if (!foe) return 2;
  // In a fight it is better still if nobody goes off the roof they stand on:
  // the guide by the end, the enemy by the time it has come to rest.
  if (abs(ghost.y - at.y) > GUIDE.fall) return 1;
  for (
    let t = 0;
    t < GUIDE.settle || (stooge.mode !== "ground" && t < 2 * GUIDE.settle);
    t += dt
  ) {
    lab.tick(dt);
    lab.drain(nothing);
  }
  return abs(stooge.y - pose.y) > GUIDE.fall ||
    (two && abs(second.y - two.y) > GUIDE.fall)
    ? 1
    : 2;
}
// The hologram enemy swings when the tape has asked for it.
function serve(sim, play) {
  if (!play.ask || !play.foe || !able(play.foe)) return;
  swing(sim, play.foe, play.a);
  play.ask = "";
}

// ---------------------------------------------------------------- where to start
// Is this skater on the ground just going through a rail? Nothing stops them,
// but it is not a thing to show.
function railed(a) {
  for (const r of rails) {
    const dx = r.bx - r.ax,
      dz = r.bz - r.az,
      t = clamp(
        ((a.x - r.ax) * dx + (a.z - r.az) * dz) / (dx * dx + dz * dz),
        0,
        1,
      ),
      up = r.ay + (r.by - r.ay) * t - a.y;
    if (
      up > 0 &&
      up < GUIDE.tall &&
      hypot(r.ax + dx * t - a.x, r.az + dz * t - a.z) < GUIDE.clear
    )
      return true;
  }
  return false;
}
// A start: a place, a heading, the mark the tape's cues may wait for, and
// `flip`: -1 if the tape's turns are to be mirrored.
const start = (x, y, z, yaw, ahead = 0, flip = 1) => ({
  x,
  y,
  z,
  yaw,
  mx: x + sin(yaw) * ahead,
  mz: z + cos(yaw) * ahead,
  flip,
});
const fan = (i, step) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) * step;
// Open, level ground by the player for a tape or, failing that, for the one it
// names as needing less room (`or`): beside them or, where that is too tight,
// just ahead. The way they are heading comes first, then the way the street
// runs (every arena is built square), then round the clock. Each start is
// flown a tick after the one before, so a player on the move is met where
// they will be by the time it sets off.
// On the right, clear of the card, if there is room; turning to the right.
const STRAIGHT = [-1, 1, 0],
  SIDES = [-1, -1, 1, 0, 1, 0],
  TURN = [-1, 1, -1, -1, 1, 1];
function lanes(p, tape, dt, out) {
  const py = groundAt(p.x, p.z, p.y + 0.1),
    street = Math.round(p.yaw / (PI / 2)) * (PI / 2);
  if (hypot(p.vx, p.vz) < GUIDE.calm)
    for (let t = tape; t; t = TAPES[t.or]) if (t.cross) across(p, py, t, out);
  // First everything on the right that heads roughly the player's way.
  for (let n = 0; n < 40; n++) {
    const i = n % 20;
    const h =
      i === 1
        ? street
        : i > 16
          ? wrap(street + ((i - 16) * PI) / 2)
          : wrap(p.yaw + fan(i && i - 1, PI / 8));
    // Already among the sixteen round the clock.
    if ((i === 1 || i > 16) && onFan(h - p.yaw)) continue;
    for (let t = tape; t; t = TAPES[t.or])
      // Either way round, if the tape turns at all.
      for (let k = 0; k < (t.turns ? 6 : 3); k++) {
        const side = (t.turns ? SIDES : STRAIGHT)[k],
          lead = GUIDE.rez + (out.length + 1) * dt;
        if ((side < 0 && i < 5) !== n < 20) continue;
        let ox = p.x + p.vx * lead,
          oz = p.z + p.vz * lead;
        if (
          abs(groundAt(ox, oz, py + 0.6) - py) > 0.3 ||
          clearance(p.x, py + 1, p.z, ox, py + 1, oz, 0.5) < 1
        )
          ((ox = p.x), (oz = p.z));
        const x = ox + (side ? cos(h) * side : sin(h)) * GUIDE.beside,
          z = oz + (side ? -sin(h) * side : cos(h)) * GUIDE.beside,
          y = groundAt(x, z, py + 0.6);
        if (
          abs(y - py) > 0.3 ||
          clearance(ox, py + 1, oz, x, y + 1, z, 0.5) < 1 ||
          clearance(
            x,
            y + 1,
            z,
            x + sin(h) * t.run,
            y + 1,
            z + cos(h) * t.run,
            0.6,
          ) < 1
        )
          continue;
        // Turns go to the right first: away from the card, and not behind
        // the player.
        const at = start(x, y, z, h, 0, TURN[k]);
        // A player right up against a wall hides it from clearance().
        if (blocker(at)) continue;
        at.tape = t;
        out.push(at);
      }
  }
}
// Past somebody who stands there, in front of them: from their left to their
// right, or the other way round, and turning towards them.
function across(p, py, tape, out) {
  const [front, before] = tape.cross;
  for (const view of GUIDE.views)
    for (const s of [1, -1]) {
      const yaw = p.yaw + view,
        h = wrap(yaw - (s * PI) / 2),
        x = p.x + sin(yaw) * front - sin(h) * before,
        z = p.z + cos(yaw) * front - cos(h) * before,
        y = groundAt(x, z, py + 0.6),
        ex = x + sin(h) * tape.run,
        ez = z + cos(h) * tape.run;
      // All of it on their level, and in their sight.
      if (
        abs(y - py) > 0.3 ||
        abs(groundAt(ex, ez, py + 0.6) - py) > 0.3 ||
        clearance(p.x, py + 1, p.z, x, y + 1, z, 0.5) < 1 ||
        clearance(p.x, py + 1, p.z, ex, y + 1, ez, 0.5) < 1 ||
        clearance(x, y + 1, z, ex, y + 1, ez, 0.6) < 1
      )
        continue;
      const at = start(x, y, z, h, 0, -s);
      if (blocker(at)) continue;
      at.tape = tape;
      out.push(at);
    }
}
const onFan = (turn) => {
  const k = wrap(turn) / (PI / 8);
  return abs(k - Math.round(k)) < 0.02;
};
// The run laid out by hand for a wall (COURSE.sets).
function setRun(q, out) {
  const off = RADIUS + GUIDE.wallGap,
    tx = -q.nz,
    tz = q.nx,
    x = q.x - tx * q.back + q.nx * off,
    z = q.z - tz * q.back + q.nz * off,
    at = start(x, groundAt(x, z, q.low + 0.6), z, Math.atan2(tx, tz), q.run);
  at.tag = q.tag;
  out.push(at);
}
// Along the marked face, either way: a run-up from before it begins, or, where
// something stands there, from beside the wall itself.
function wallRuns(q, out) {
  const b = q.of,
    half = q.nx ? b.hz : b.hx,
    off = RADIUS + GUIDE.wallGap;
  for (const s of [1, -1]) {
    const tx = -q.nz * s,
      tz = q.nx * s,
      yaw = Math.atan2(tx, tz);
    for (const back of GUIDE.wallRuns) {
      const x = q.x - tx * (half + back) + q.nx * off,
        z = q.z - tz * (half + back) + q.nz * off,
        y = groundAt(x, z, q.y - 1.4);
      if (abs(y - (q.y - 2)) > 0.3) continue;
      out.push(start(x, y, z, yaw, max(back + 1, GUIDE.runUp)));
    }
  }
}
// Past the tag on the marked face, either way, jumping at the wall just short
// of it.
function tagRuns(q, out) {
  const off = RADIUS + GUIDE.wallGap;
  for (const jump of GUIDE.tagRuns)
    for (const s of [1, -1])
      for (const run of [GUIDE.runUp * 1.5, GUIDE.runUp, GUIDE.runUp / 2]) {
        const tx = -q.nz * s,
          tz = q.nx * s,
          x = q.x - tx * (jump * GUIDE.tagRun + run) + q.nx * off,
          z = q.z - tz * (jump * GUIDE.tagRun + run) + q.nz * off,
          y = groundAt(x, z, 1);
        if (abs(y - q.low) > 0.3) continue;
        out.push(start(x, y, z, Math.atan2(tx, tz), run));
      }
}
// In line with the rail, from beyond either end, with a hop onto it.
function railRuns(q, out) {
  const r = q.of,
    flat = Math.hypot(r.dx, r.dz);
  for (const s of [1, -1]) {
    const dx = (r.dx / flat) * s,
      dz = (r.dz / flat) * s,
      ex = s > 0 ? r.ax : r.bx,
      ez = s > 0 ? r.az : r.bz,
      ey = s > 0 ? r.ay : r.by;
    for (const back of [
      GUIDE.runUp + GUIDE.hop,
      GUIDE.runUp * 0.7 + GUIDE.hop,
    ]) {
      const x = ex - dx * back,
        z = ez - dz * back,
        y = groundAt(x, z, ey);
      if (ey - y > 1.2 || ey - y < 0) continue;
      out.push(start(x, y, z, Math.atan2(dx, dz), back - GUIDE.hop));
    }
  }
}
// Beside the hologram enemy where it stands at `pose`, so that the player sees
// both and no blow sends the enemy their way.
function sides(pose, p, out, reach = GUIDE.reach) {
  if (blocker(pose)) return;
  const to = angle(pose, p);
  if (pose.other) {
    // Between the two of them, facing the way the player does.
    const m = pose.mid,
      at = start(m.x, m.y, m.z, wrap(angle(m, p) + PI));
    at.pose = pose;
    if (!blocker(at) && !blocker(pose.other)) out.push(at);
    return;
  }
  for (const turn of GUIDE.sides) {
    const t = to + turn * PI,
      x = pose.x + sin(t) * reach,
      z = pose.z + cos(t) * reach,
      y = groundAt(x, z, pose.y + 0.6);
    if (
      abs(y - pose.y) > 0.3 ||
      clearance(pose.x, pose.y + 1, pose.z, x, y + 1, z, 0.5) < 1
    )
      continue;
    const at = start(x, y, z, wrap(t + PI));
    if (blocker(at)) continue;
    at.pose = pose;
    out.push(at);
  }
}
// The start for a marked spot is worked out once and kept.
const plans = new Map(),
  list = [];
function planFor(tape, q, a, dt) {
  const of = q.of,
    key = [
      map.id,
      tape.name,
      a.id,
      of.id,
      q.nx || 0,
      q.nz || 0,
      !!q.run,
    ].join();
  if (plans.has(key)) return plans.get(key);
  list.length = 0;
  if (q.run) setRun(q, list);
  else if (tape.from === "wall") wallRuns(q, list);
  else if (tape.from === "tag") tagRuns(q, list);
  else railRuns(q, list);
  const at = list.find((c) => flies(tape, c, a, dt)) || null;
  plans.set(key, at);
  return at;
}

// ---------------------------------------------------------------- the guide
const NONE = [];
const poseOf = (d) => ({ x: d.x, y: d.y, z: d.z, yaw: d.yaw });
export class Guide {
  constructor() {
    this.a = null; // its skater: `holo` 2, out of the match until it shows
    this.tape = null; // what it is showing, or is about to
    this.asked = null; // what it was asked for: `tape`, or the one that names it
    this.last = null; // and which of them it showed last
    this.on = false; // true while it is there
    this.from = null; // where it was rezzed in: x, y, z, yaw
    this.play = new Showing();
    this.down = this.play.down; // the controls: 0 up, 1 tapped, 2 held
    this.shown = 0; // showings so far of this tape
    this.good = 0; // and those in which it did the move itself
    this.dt = 1 / 60;
    this.wait = 0;
    this.todo = []; // starts still to be flown in the lab
    this.spare = null; // one that works, though it sends somebody off a roof
    this.stuck = false; // no room where the player stands: sx, sz, sYaw
    this.tried = 0; // looks for room in a row that found none
    this.none = false; // the last look found none; whoever reads it clears it
  }
  // The controls the tape works, in order: what the HUD lays out.
  get keys() {
    return this.tape ? this.tape.keys : NONE;
  }
  // Where `move` points, or null while it is not held.
  get aim() {
    return this.on && this.down.move ? this.play.aim : null;
  }
  // How the hologram enemy stands during a showing: "stand" or "guard".
  get stance() {
    return this.on ? this.play.stance : "stand";
  }
  // `a` becomes the guide, carrying `loadout`.
  take(a, loadout) {
    this.a = a || null;
    if (!a) return;
    a.build = { holo: 2, loadout };
    a.holo = 2;
    a.hp = 0;
  }
  // The start from which the move can be shown at this marked spot, if any.
  plan(tape, spot) {
    return this.a ? planFor(tape, spot, this.a, this.dt) : null;
  }
  fits(tape, spot) {
    return !!this.plan(tape, spot);
  }
  // Starts showing `tape`: at `spot` (from find), on `foe`, or beside `by`.
  // With `loop` it goes on until stop(); otherwise once. `at` fixes the start:
  // a plan, or just a place and a heading.
  // `stage` is whoever puts the enemy down: places(sim) lists where it could
  // stand, best first, and bring(sim, true, pose) rezzes it in there. `other`
  // is a second enemy, which stands at a place's `other`. With `now` the enemy
  // may still be busy: it is rezzed in afresh all the same.
  show(
    sim,
    tape,
    {
      spot = null,
      foe = null,
      other = null,
      by = sim.player,
      loop,
      at,
      stage,
      now,
    } = {},
  ) {
    this.stop(sim);
    if (!this.a) return;
    this.tape = this.asked = tape;
    this.last = null;
    this.spot = spot;
    this.foe = foe;
    this.other = other;
    this.now = !!now;
    this.by = by;
    this.loop = !!loop;
    this.at = at || null;
    this.stage = stage || null;
    this.shown = this.good = 0;
    this.wait = 0;
    this.todo.length = 0;
    this.spare = null;
    this.stuck = this.none = false;
    this.tried = 0;
  }
  // Looks for room for the next showing straight away.
  hurry() {
    this.wait = this.tried = 0;
    this.stuck = this.none = false;
  }
  stop(sim) {
    if (this.on) this.leave(sim);
    this.tape = null;
  }
  intent(a, I) {
    if (a !== this.a) return false;
    this.play.write(I);
    return true;
  }
  event(sim, type, a, b, data, n) {
    if (this.on) this.play.event(sim, type, a, b, data, n);
  }
  tick(sim, dt) {
    this.dt = dt;
    if (!this.tape) return;
    const p = this.play;
    if (this.on) {
      p.step(sim, dt);
      serve(sim, p);
      if (p.over) this.leave(sim);
      return;
    }
    if ((this.wait -= dt) > 0) return;
    const at = this.seek(sim, dt);
    if (at) this.rez(sim, at);
  }
  // A start for the next showing. A marked spot has its plan; on open ground
  // and in a fight one start is flown in the lab each tick.
  seek(sim, dt) {
    const tape = this.tape,
      todo = this.todo,
      d = this.foe;
    const set = this.at;
    if (set) return set.flip ? set : start(set.x, set.y, set.z, set.yaw);
    if (tape.from !== "lane" && tape.from !== "foe") {
      const at = this.spot && planFor(tape, this.spot, this.a, dt);
      if (!at) this.tape = null;
      return at;
    }
    if (!todo.length) {
      if (tape.from === "lane") {
        // Where there was no room a moment ago there is none now.
        const by = this.by;
        if (
          this.stuck &&
          hypot(by.x - this.sx, by.z - this.sz) < GUIDE.stir &&
          abs(wrap(by.yaw - this.sYaw)) < GUIDE.veer
        )
          return null;
        this.stuck = false;
        lanes(by, tape, dt, todo);
        this.sx = by.x;
        this.sz = by.z;
        this.sYaw = by.yaw;
      }
      // A fight waits until the enemy is on its feet and has nothing on.
      else if (!d || !(this.now || able(d))) return null;
      else {
        const all = this.stage ? this.stage.places(sim) : [poseOf(d)];
        for (let i = 0; i < all.length && i < GUIDE.poses; i++)
          sides(all[i], this.by, todo, tape.reach);
      }
      todo.reverse();
      if (!todo.length) this.rest();
      return null;
    }
    const at = todo.pop(),
      v = flies(at.tape || tape, at, this.a, dt, d, this.other);
    // A start that works is kept in case none turns out better.
    if (v === 1 && !this.spare) this.spare = at;
    if (v === 2 || (!todo.length && this.spare)) {
      const use = v === 2 ? at : this.spare;
      todo.length = 0;
      this.spare = null;
      if (use.tape) this.tape = use.tape;
      return use;
    }
    if (!todo.length) this.rest();
    return null;
  }
  // Nowhere to show it from here: on open ground there may be once the
  // player has moved on or turned. It costs a trial match for each start, so
  // the looks get rarer while the player finds no better place.
  rest() {
    this.none = true;
    if (this.tape.from !== "lane") return void (this.tape = null);
    this.wait = GUIDE.gap * Math.min(++this.tried, GUIDE.tries);
    this.stuck = true;
  }
  rez(sim, at) {
    const a = this.a,
      d = this.foe;
    // In a fight the enemy is rezzed in afresh, as it was in the lab.
    if (d && at.pose) {
      if (this.stage) this.stage.bring(sim, true, at.pose);
      else sim.place(d, at.pose, at.pose.yaw, true, true);
    }
    sim.place(a, at, at.yaw, true, true);
    hand(a, this.tape);
    this.play.begin(this.tape, a, d, at, this.other);
    this.from = at;
    this.last = this.tape;
    this.on = true;
    this.none = false;
    this.tried = 0;
    this.shown++;
    // The enemy turns to the guide, and can hit nobody else meanwhile.
    if (d) ((d.lock = a), (d.inShow = true));
    if (this.other) this.other.inShow = true;
    sim.emit("rez", a, null, this.tape.name, 2);
  }
  leave(sim) {
    const a = this.a,
      d = this.foe,
      p = this.play;
    if (!p.over) p.end(sim, false);
    if (p.won) this.good++;
    if (d && d.inShow) {
      if (d.move) cancelAttack(d);
      d.inShow = false;
      if (d.lock === a) d.lock = null;
    }
    if (this.other) this.other.inShow = false;
    a.hp = 0;
    // Nothing it threw outlasts it. (Its boomerang goes with its health.)
    for (const q of sim.pellets) if (q.owner === a) q.live = false;
    this.on = false;
    sim.emit("derez", a, null, this.tape.name, 2);
    if (this.loop) ((this.wait = GUIDE.gap), (this.tape = this.asked));
    else this.tape = null;
  }
}

// ---------------------------------------------------------------- hologram enemies
// What a hologram enemy does in a drill: it stands, with its guard up or down.
export function stand(I, guard) {
  I.idle = true;
  I.brake = guard;
  I.aim = null;
  I.steer = I.look = I.slot = I.trick = 0;
  I.push = I.rest = I.boost = I.jump = I.jumpHeld = false;
  I.light = I.heavy = I.heavyHeld = I.dodge = I.parry = I.spin = false;
  I.signature = I.gear = I.reverse = I.lock = false;
  I.next = I.quick = I.drop = I.swap = false;
}
export const able = (d) =>
  d.hp > 0 && !d.stun && !d.down && !d.move && d.mode === "ground";
// A slow, honest swing at `at`. One aimed at the guide can land on nobody else.
export function swing(sim, d, at) {
  d.lock = at.holo === 2 ? at : null;
  d.yaw = angle(d, at);
  startMove(d, "heavy", sim, null);
}
