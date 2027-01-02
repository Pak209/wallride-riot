// Moves a skater. Every frame it asks what the skater is doing, reads the clips
// for that into one pose, carries on from the pose before without a jump, lets
// head, chest and arms swing after, and has the body stand up in it (body.js).
// The clips are in skating.js, strikes.js and reactions.js; AUTHORING.md is
// about writing them. It drives the procedural skeleton of art.js, which rigged
// models follow (retarget.js).
import * as T from "three";
import { ANIM, COMBAT } from "../core/config.js";
import { groundAt } from "../core/world.js";
import { mergeJoints } from "./merge.js";
import { Motion, STEP } from "./motion.js";
import { Body, STILL, over, across, halt } from "./body.js";
import { C, CHANNELS, SIZE, PART, PARTS, ROUND, ANGLE, STAND } from "./clip.js";
import { spring, fade, nearest } from "./springs.js";
import { far as dist, byX, byY, basis } from "./turns.js";
import { held } from "./hands.js";
import * as Skating from "./skating.js";
import * as Strikes from "./strikes.js";
import * as Reactions from "./reactions.js";
import {
  PI,
  sin,
  cos,
  abs,
  min,
  max,
  ceil,
  floor,
  atan2,
  clamp,
  lerp,
  sign,
  smooth,
  wrap,
  sqrt,
  against,
} from "../core/math.js";

const B = ANIM.blend,
  L = ANIM.loose,
  R = ANIM.reach,
  TURN = 2 * PI,
  // How long a part takes over a change, against the others: arms trail.
  LAG = PARTS.map((p) =>
    /arm|fore|wrist|hand|tool/.test(p)
      ? 1.12
      : p === "head"
        ? 1.2
        : /hips|leg/.test(p)
          ? 0.92
          : 1,
  ),
  // Places of the hands and of a weapon only count while something is to go
  // there: the channel, and the one that says how much.
  PLACE = [
    ["rhx", "rhw"],
    ["rhy", "rhw"],
    ["rhz", "rhw"],
    ["lhx", "lhw"],
    ["lhy", "lhw"],
    ["lhz", "lhw"],
    ["taz", "tw"],
    ["tup", "tw"],
  ].map((p) => p.map((c) => C[c])),
  // What hangs on springs: channel, which spring, and how far it goes.
  SWAY = [
    ["cx", L.chest, 0.55],
    ["cy", L.chest, 0.6],
    ["cz", L.chest, 0.5],
    ["nx", L.head, 0.65],
    ["ny", L.head, 0.6],
    ["nz", L.head, 0.5],
    ["rax", L.arm, 0.9],
    ["raz", L.arm, 0.9],
    ["rel", L.arm, 0.8],
    ["lax", L.arm, 0.9],
    ["laz", L.arm, 0.9],
    ["lel", L.arm, 0.8],
    ["side", L.hips, 0.24],
    ["fwd", L.hips, 0.24],
  ].map(([c, [w, z], most], i) => ({ name: c, c: C[c], i: i * 2, w, z, most })),
  BESIDE = 0.15, // how far out from the body an arm hangs at least
  NECK = 0.48, // from the hips to the neck
  HEAD = 1.3, // and how much further it is to the middle of the head
  AT = Object.fromEntries(SWAY.map((q) => [q.name, q.i])),
  LIMBS = ["rh", "lh", "r", "l"],
  FREE = /^(rh|lh|body)$/, // blows for which a hand leaves a weapon's shaft
  // How far a channel may be from where its speed was taking it, and how hard
  // it may speed up, before that counts as a jump: see `leapt`.
  SHARE = CHANNELS.map((c) =>
    /hw$|Plant$|Load$|^bal|^tw$|^two$|look|lean|slip|loose/.test(c),
  ),
  // Those that go from nothing to all of it, and never beyond.
  WHOLE = CHANNELS.map((c) =>
    /^(bal[xz]|look|two|tw|[rl](hw|Plant|Load))$/.test(c),
  ),
  JUMP = ANGLE.map((angle, i) => (angle ? 0.12 : SHARE[i] ? 0.45 : 0.05)),
  HASTE = ANGLE.map((angle, i) => (angle ? 420 : SHARE[i] ? 0 : 120)),
  // How fast the rest of a turn of the whole body is made, in radians a second.
  SPIN = CHANNELS.map((c) => ({ turn: 26, flip: 18, cart: 18 })[c] || 0),
  // What is left of a speed carries a channel this far at most, times ten.
  SWING = ANGLE.map((angle, i) => (angle ? 2.4 : SHARE[i] ? 1.1 : 1.5)),
  DAMP = 1 - Math.exp(-40 * STEP), // see `nearer`
  A1 = new T.Vector3(),
  A2 = new T.Vector3(),
  A3 = new T.Vector3(),
  A4 = new T.Vector3(),
  A5 = new T.Vector3(),
  A6 = new T.Vector3(),
  AY = new T.Vector3(0, 1, 0),
  WAS = new T.Vector3(),
  WAYS = new Float64Array(4), // two ways to hold a shaft, see `twist`
  SHAFT = new T.Vector3(),
  Q1 = new T.Quaternion(),
  Q2 = new T.Quaternion(),
  BENT = new T.Quaternion(),
  INV = new T.Quaternion(),
  EU = new T.Euler();

// A place in somebody's chest, seen from where he is.
const inChest = ({ root, hips, chest }, p) =>
  p
    .applyQuaternion(chest.quaternion)
    .add(chest.position)
    .applyQuaternion(hips.quaternion)
    .add(hips.position)
    .applyQuaternion(root.quaternion);
// The bodies in art.js come in widths and heights. Bones may not be stretched,
// so the shape goes into the joints and meshes, and the root stays as it is.
function bake(root) {
  const s = root.scale.clone();
  root.scale.set(1, 1, 1);
  root.traverse((o) => {
    if (o === root) return;
    o.position.multiply(s);
    if (o.isMesh) o.scale.multiply(s);
  });
  return s;
}

export class Animator {
  constructor(a) {
    this.a = a;
    // Whom the blow is meant for, and all the skaters of its match, if it is in
    // one: see `guess`.
    this.prey = null;
    this.others = null;
    // Where the game had it when it was drawn last, for those who look for it.
    this.place = a.root.userData.place = new T.Vector3();
    this.shy = 1; // how much his weapon keeps clear of his neck
    // How much closer somebody has him come who is about to hit him, in the world
    // and by the picture in which that lands, and how many pictures that takes.
    this.come = a.root.userData.come = { by: new T.Vector3(), left: 0 };
    mergeJoints(a.root);
    this.stretch = bake(a.root);
    a.root.rotation.order = "YXZ";
    this.motion = new Motion(a);
    this.body = new Body();
    this.twin = new Body(); // as it will be at the contact of a blow
    this.measure();
    const list = () => new Float32Array(SIZE);
    this.goal = list(); // what the clips say
    this.past = list(); // and said a moment ago
    this.older = list(); // and a moment before that
    this.pose = list(); // the goal, and what is left of the last motion
    this.vel = list(); // how fast that changes
    this.drawn = list(); // the same with everything that swings
    this.kept = new Float32Array(PLACE.length); // where hands were last sent
    this.said = list(); // the goal of the last frame
    this.went = list(); // and how fast it changed
    this.calm = 0; // frames since the last change of any kind
    // What was left at the last change: how much, its speed, and for how long.
    this.from = list();
    this.push = list();
    this.last = list();
    this.age = 9; // seconds since then
    this.since = 0; // the same in the frame it is noticed
    this.due = 0; // how long a change takes that has just come
    this.spun = false; // the body is going all the way round in a blow
    this.dt = 0;
    this.stopped = false; // it was 0
    this.woke = false; // and is not any more, for the first time
    this.still = false; // it will be, from the next picture on
    // What went on in the last frame.
    this.seen = {
      move: null,
      count: 0,
      base: "",
      gear: "",
      use: "",
      guard: 0,
      dodge: false,
      stunt: 0,
      hurt: "",
      stun: 0,
      string: 0,
      down: 0,
      by: null,
      side: 0,
    };
    this.clip = null; // the blow that is being struck
    this.struck = null; // the one before it
    this.rested = 9; // seconds since that was over
    this.peak = list(); // and its pose at the contact
    this.tail = null; // the dive that has hit, while he is still on his foe
    this.met = 0; // and when that was, by `mt`
    this.mt = 0; // its clock: smooth, and on time at the contact
    this.mtWas = 0;
    this.hit = 0; // when it was drawn, by the simulation's clock
    this.now = 0; // what that says
    this.pace = 1; // and how fast it runs
    this.restart = false;
    this.charge = 0; // how far a heavy blow was charged
    this.held = false; // and whether that is going on
    this.sway = new Float64Array(SWAY.length * 2);
    this.pull = new Float64Array(SWAY.length); // what the springs settle at
    this.gaze = new Float64Array(4); // where the head looks: to the left, up
    this.whip = new Float64Array(3); // what is left of its last way round
    this.stay = new Float64Array(4); // see `stand`
    // The fist, skate or weapon that is to land on somebody, see `aim`.
    this.kick = {
      hit: null, // which contact of the clip that is, the one from `from` on
      n: 0,
      from: 0,
      was: 0, // the time in the last picture
      run: 0, // and how much of the way was over by then
      s: 0, // when it lands
      long: 0, // metres from the fist to the end of a weapon
      slid: 0, // and how much nearer to the hand he is hit
      along: new T.Vector3(), // and which way it points there
      spot: 0, // where on his spine, see `target`
      dir: new T.Vector3(), // the way to him
      mark: new T.Vector3(), // where the clip has it at the contact
      end: new T.Vector3(), // and how far the arm or leg gets
      hand: new T.Vector3(), // the hand alone, if there is a weapon in it
      joint: new T.Vector3(), // the shoulder or hip it hangs on
      most: 1, // and how long it is
      near: 1, // 0 if he is too far off for it
      t: 0, // how much of the way there the arm or leg helps by now
      on: false, // there is somebody to hit
      who: null, // and that is him
      set: false, // it has landed, or found nobody
      at: 0, // and when that was
      met: 0, // and how far from him it was then
      // The whole body rolls up to him for it, in the world: how far, how much
      // of that by now, and what is left of the last time with its speed.
      go: new T.Vector3(),
      // In how many pictures it lands, 0 in that very one; below 0 if it does not,
      // or not so soon. How far the game takes the body until then, and how much
      // of the step in which it lands that picture shows.
      left: -1,
      way: new T.Vector3(),
      share: 1,
      pics: 1, // the same in pictures, however soon that is
      one: STEP, // and how long such a picture is
      gone: 0,
      rest: new Float64Array(8),
      shown: new T.Vector3(), // where all that had it in the last picture
      // How far the body goes up or down for it, on top of what the game does by
      // then (`fall`, metres down), and what it may.
      up: 0,
      fall: 0,
      low: 0,
      high: 0,
      // The same for a turn towards him, when he is off to the side.
      face: 0,
      to: 0, // and where that will be when it lands
      // What an arm or leg adds to its clip to land there, and what is left of
      // that from the contact before.
      ways: [0, 1].map(() => ({
        limb: 9, // 0 right fist, 1 left, 2 right skate, 3 left, 9 none
        both: false, // two hands do it
        miss: new T.Vector3(),
        w: 0,
        top: 0, // what `w` was when the next one began
        age: 0,
        // Whom it has landed on and how long ago, how much his body stops it,
        // his hips and head, and the way in: here, and in the world.
        who: null,
        since: 0,
        stop: 0,
        low: new T.Vector3(),
        high: new T.Vector3(),
        crown: new T.Vector3(),
        dir: new T.Vector3(),
        in: new T.Vector3(),
      })),
    };
    // How far the drawn body is behind, its speed, and where it should have been:
    // see `weigh`.
    this.path = new Float64Array(6);
    // How far the drawn body is above where the game has it for a blow at somebody
    // higher up, or below for one from above, and how fast that grows: see `leap`.
    this.hop = new Float64Array(2);
    this.climbs = false; // he is on a wall, or was until now
    this.steep = 0; // how far a weapon is swung up at him instead of across
    this.halted = false; // whether the last picture was that of a contact
    // Whose hits hold the picture, those he deals and those he takes. Set by the
    // game, for the picture that is held is that of the hit's own step.
    this.hero = null;
    this.clutch = 0; // how much the right hand holds a weapon with a shaft
    this.handle = 0; // and how far apart two hands are on it
    this.hilt = [0, 1].map(() => ({
      lean: new Float64Array(1), // how the shaft is tilted in the hand
      at: new T.Vector3(),
      // Turn and bend of the wrist, each with its speed, and the turn it goes to.
      now: new Float64Array(5),
      last: new Float64Array(5),
      on: false, // whether the hand is on it, and whether it was not
      off: true,
    }));
  }
  // The procedural skeleton's bones, as `bake` left them.
  measure() {
    const b = this.body,
      { head, limbs } = this.a;
    limbs.forEach((l, i) => {
      b.hip[i].copy(l.leg.position);
      b.thigh[i] = -l.knee.position.y;
      b.shin[i] = -l.foot.position.y;
      b.sole[i].set(0, -0.146 * this.stretch.y, 0.05);
      b.shoulder[i].copy(l.arm.position);
      b.upper[i] = -l.elbow.position.y;
      b.fore[i] = -l.hand.position.y;
    });
    b.neck.copy(head.position);
    b.ready();
    this.twin.like(b);
  }
  // `x, y, z`: where the skater is drawn. `ahead`: how far the screen is into
  // the simulation's next step, 0 to 1. `dt` is 0 while a hit holds the
  // picture still, and 1 for a skater who has just been put there. `still`:
  // this is the picture that is going to be held.
  update(dt, x, y, z, time, ahead, still = false) {
    const a = this.a,
      m = this.motion,
      { sim } = m;
    // A place that is no number would stay in the springs for good. The last
    // picture stays until there is a better one.
    if (!Number.isFinite(x + y + z + a.yaw)) return;
    // The game goes on one picture after a hit-stop is over: until then it is
    // still the same moment.
    const stopped = this.stopped;
    this.stopped = !dt;
    this.woke = stopped && dt < 1;
    if (stopped && dt < 1 && x === sim.x && y === sim.y && z === sim.z) dt = 0;
    this.still = still;
    this.place.set(x, y, z);
    if (a.useT > 0) a.useT -= dt; // only drawn, so the rules never see it
    m.middle = this.body.middle;
    m.com = this.body.com;
    m.update(dt, x, y, z, time, ahead, still);
    const snap = m.snap;
    if (snap) dt = 0;
    this.dt = dt;
    this.prey = this.whom();
    this.count(dt, snap);
    this.watch(dt, snap);
    this.compose(this.goal, 0);
    const leapt = this.leapt(dt, snap);
    if (leapt) this.due = B.any;
    this.blend(dt, snap, leapt);
    this.drawn.set(this.pose);
    this.swing(dt, snap);
    m.tilt(this.drawn[C.lean]);
    this.aim(dt, snap);
    this.press(dt);
    Reactions.meet(this.drawn, this);
    if (snap) this.body.fresh = true;
    this.body.solve(this.drawn, m, dt, this.kick.ways);
    this.beside(dt, snap);
    this.look(dt, snap);
    for (let i = 0; i < 2; i++) {
      const g = this.hilt[i];
      g.last.set(g.now);
      g.off = !g.on;
      g.on = false;
    }
    this.grasp(null);
    this.write();
  }

  // ------------------------------------------------------------- clocks
  // The simulation's clock of a blow goes in steps, and its contact comes with
  // the first step past the windup. This one runs smoothly, and is at the
  // contact in that very frame.
  count(dt, snap) {
    this.onward(snap);
    const a = this.a,
      mv = this.blow,
      s = this.seen,
      was = this.mtWas;
    this.restart =
      snap ||
      mv !== s.move ||
      a.moveCount !== s.count ||
      (!this.tail && a.mt < was - 1e-6);
    // A heavy blow that is being charged stays where it is in the windup.
    const waited = this.held;
    if (this.restart || a.mt !== was) this.held = false;
    else if (a.charge > this.charge) this.held = true;
    this.charge = a.charge;
    this.mtWas = a.move ? a.mt : 0;
    if (!mv) return void (this.mt = 0);
    if (this.tail) {
      this.mt = max(mv.w, this.mt + dt);
      if (!this.met) this.met = this.mt;
      return;
    }
    const w = mv.w,
      // A slow windup is slow only until the contact.
      wind = a.mt < w ? a.windup || 1 : 1,
      // What the simulation's clock would say in this very moment.
      now = a.mt + (this.held ? 0 : this.motion.ahead * wind);
    let t;
    if (this.restart || this.held || waited) this.pace = this.motion.rate;
    else if (dt)
      this.pace = clamp((now - this.now) / (dt * wind), 0.05, 1.5) || 1;
    if (a.mt < w) {
      // The contact will be drawn in the first frame after its step. So many
      // frames are left, and all of them are to be as long as this one.
      const hit = a.mt + this.steps() * STEP * wind,
        one = max(1e-4, dt * this.pace * wind),
        left = max(1, ceil((hit - now) / one - 0.02));
      this.hit = 0;
      if (!dt || this.held) t = this.mt;
      else if (this.restart) t = ((hit - min(hit, left * one)) / hit) * w;
      else t = this.mt + (w - this.mt) / (left + 1);
    } else {
      // The frame of it; from here on until the blow is over.
      if (!this.hit) this.hit = now;
      // The picture that is held is that of the step itself, all others are on the
      // way to the next one. The first after it would skip a whole step, and in slow
      // motion that is eight pictures of the blow in one.
      else if (this.woke && dt) this.hit += max(0, now - this.now - dt * wind);
      const end = w + mv.a + mv.r;
      t = w + ((now - this.hit) * (end - w)) / max(0.01, end + STEP - this.hit);
    }
    if (!this.restart) {
      if (abs(t - this.mt) > 0.08)
        this.due = B.guard; // put right online
      // Never back; and it does not stand still when the picture was ahead.
      else t = max(t, this.mt + (a.mt < w ? 0 : dt * 0.35));
    }
    this.now = now;
    this.mt = t;
  }
  // The blow that is being struck. For the game a dive is over as soon as it has
  // hit; what he does on whom he hit, and the push off him, is only drawn. It ends
  // when he does something else, and soon if the push takes him up a wall.
  get blow() {
    return this.a.move || this.tail;
  }
  onward(snap) {
    const a = this.a,
      { move } = this.seen,
      busy =
        snap ||
        a.move ||
        (a.mode !== "air" && a.mode !== "wall") ||
        !a.hp ||
        a.stun > 0 ||
        a.dodgeT > 0 ||
        a.dashT > 0;
    if (this.tail) {
      const end = R.tread[a.mode === "wall" ? 1 : 2],
        // A blow may have begun and ended since the last picture.
        other = a.moveCount !== this.seen.count;
      if (busy || other || this.mt > this.met + end) this.tail = null;
    } else if (!busy && move && move.plunge && a.landed) {
      this.tail = move;
      this.met = 0;
      this.seen.count = a.moveCount;
    }
  }
  // Where in its clip a blow is, `back` seconds before now. A dive stays as it is
  // in the moment before it meets somebody, however long it takes to get there.
  when(back) {
    const a = this.a,
      mv = this.blow,
      t = this.mt - back * (a.move && a.mt < mv.w ? a.windup || 1 : 1);
    if (!mv.plunge || t < mv.w) return max(0, t);
    return mv.w + (this.tail ? max(0, t - this.met) : 0);
  }
  // How many steps until the contact, added up as the simulation does it.
  steps() {
    const { mt, move, windup } = this.a;
    let n = 0;
    for (let t = mt; t < move.w && n < 60; t += STEP * (windup || 1)) n++;
    return n;
  }

  // ------------------------------------------------------------- changes
  // Has something begun or ended? The pose may not jump then, and `due` is how
  // long what is left of the last motion takes to go. The last word counts, so
  // this goes from the least urgent to the most.
  watch(dt, snap) {
    const a = this.a,
      m = this.motion,
      s = this.seen,
      mv = this.blow,
      busy = mv || a.stun > 0,
      use = a.useT > 0 && !busy ? a.useKind : "",
      gear = a.shot.live ? "" : a.gear || "",
      base = Skating.kind(a, m.mode),
      // A parry may begin before the guard is up, and end after it.
      guard = busy
        ? 0
        : (a.guard ? 1 : 0) + (a.parry > 0 ? 2 : a.catchT > 0 ? 4 : 0),
      dodge = a.dodgeT > 0 && !busy,
      hurt = Reactions.kind(a, m);
    if (use !== s.use) this.due = B.use;
    if (gear !== s.gear) this.due = B.carry;
    if (base !== s.base) this.due = B[base];
    if (guard !== s.guard)
      this.due = guard & 2 && !(s.guard & 2) ? B.parry : B.guard;
    if (dodge !== s.dodge) this.due = dodge ? B.dodge : B.ride;
    const stunt = a.stunt ? a.stuntN : 0;
    if (stunt !== s.stunt) this.due = B.any;
    s.stunt = stunt;
    this.rested = snap ? 9 : mv && !this.restart ? 0 : this.rested + dt;
    if (this.restart) {
      if (this.clip) this.struck = this.clip;
      const above = this.above(mv);
      this.clip = mv
        ? Strikes.clipOf(
            mv,
            a,
            this.rested < 0.5 ? this.struck : null,
            this.pose[C.turn] + this.pose[C.hy],
            above,
          )
        : null;
      this.steep = mv && mv.gear ? smooth((above - R.low) / R.low) : 0;
      this.foresee(0);
      // A blow has to be on time, however short its windup.
      this.due = mv
        ? clamp(
            (this.steps() * STEP - m.ahead) * B.blow,
            B.blowLeast,
            B.blowMost,
          )
        : B.end;
    }
    // A light blow need not lengthen a stun that is long already. It counts for
    // a string, though.
    const more = a.stun > s.stun + 1e-4,
      again = a.stun > 0 && (a.stringT || 0) > s.string + 1e-4,
      struck = more || again,
      floored = a.down > s.down + 1e-4;
    // How long ago it was, for it need not have been just now.
    this.since = dt;
    if (this.restart && mv && a.mt < mv.w)
      this.since = min(dt, a.mt / (a.windup || 1) + m.ahead);
    if (struck) {
      this.since = min(dt, (more ? a.stunMax - a.stun : 0) + m.ahead);
      // A blow that was parried leaves its owner reeling, and nobody hit him.
      m.repelled =
        !again && !!s.move && a.lastHit === s.by && a.hurtSide === s.side;
    }
    m.hurtT += dt;
    if (hurt !== s.hurt || (hurt && (struck || floored))) {
      this.due = !hurt ? B.end : hurt === "floor" ? B.down : B.hurt;
      m.hurtT = 0;
      if (hurt === "floor") {
        Reactions.landed(m);
        if (!snap) this.settle();
      }
    }
    // It comes down on its skates before it has turned all the way.
    else if (m.touch && !snap) this.settle();
    if (struck && !snap) this.jolt();
    Reactions.tumble(m, dt, struck);
    s.move = mv;
    s.count = a.moveCount;
    s.use = use;
    s.gear = gear;
    s.base = base;
    s.guard = guard;
    s.dodge = dodge;
    s.hurt = hurt;
    s.stun = a.stun;
    s.string = a.stringT || 0;
    s.down = a.down;
    s.by = a.lastHit;
    s.side = a.hurtSide;
  }
  // A body that flies is turned as a whole, about its weight; one on the floor
  // lies there by its hips and chest. Where it comes down, this says the same
  // pose the other way, so that nothing jumps.
  settle() {
    const o = this.pose,
      v = this.vel,
      b = this.body,
      m = this.motion,
      size = 1 / b.size,
      f = v[C.flip];
    if (abs(nearest(o[C.flip], 0)) + abs(nearest(o[C.cart], 0)) < 0.15) return;
    // From the flying body's frame to that of one that only faces somewhere.
    A1.copy(m.axis).applyQuaternion(INV.copy(m.root).conjugate()).normalize();
    INV.setFromUnitVectors(AY, A1)
      .multiply(Q1.setFromAxisAngle(AY, o[C.turn]))
      .conjugate();
    Q2.copy(INV).multiply(b.frame);
    for (let i = 0; i < 2; i++) {
      const c = i ? C.cx : C.hx; // pitch, turn, roll
      Q1.setFromEuler(EU.set(o[c], o[c + 1], o[c + 2], "XZY")).premultiply(Q2);
      EU.setFromQuaternion(Q1, "XZY");
      o[c] = EU.x;
      o[c + 1] = EU.y;
      o[c + 2] = EU.z;
      v[c] += f;
    }
    // Hips and skates, from where they were drawn last.
    A1.copy(b.mid).applyQuaternion(b.qh).add(b.p).applyQuaternion(INV);
    o[C.side] = A1.x * size;
    o[C.high] = A1.y / b.stand;
    o[C.fwd] = A1.z * size;
    o[C.balx] = o[C.balz] = v[C.balx] = v[C.balz] = 0;
    const y = A1.y,
      z = A1.z;
    v[C.high] = v[C.fwd] = v[C.side] = 0;
    for (let i = 0; i < 2; i++) {
      const c = i ? C.lFwd : C.rFwd;
      A1.copy(b.legs[i].c).applyQuaternion(INV);
      o[c] = A1.z * size;
      o[c + 1] = A1.x * (i ? size : -size);
      o[c + 2] = A1.y * size;
      v[c] = (A1.y - y) * f * size;
      v[c + 1] = 0;
      v[c + 2] = -(A1.z - z) * f * size;
    }
    o[C.flip] = o[C.cart] = v[C.flip] = v[C.cart] = 0;
    m.air = 0;
    m.shift.set(0, 0, 0);
    b.even.fill(0);
  }
  // The pose the clips give, `back` seconds before now.
  compose(o, back) {
    const m = this.motion;
    m.back = back;
    o.fill(0);
    Skating.ride(o, m);
    Strikes.hold(o, m);
    Reactions.defend(o, m);
    Strikes.useItem(o, m);
    const up = this.hop[0] * (1 - m.air);
    if (up > 0.01) Strikes.hang(o, up);
    if (this.clip) {
      // One that a guard has caught is not swung through.
      if (!Reactions.caught(o, m, this.clip)) {
        // As it lands, it is all blow.
        const on = o === this.peak ? 1 : this.kick.gone;
        Strikes.swing(o, m, this.clip, this.when(back), on);
        if (up > 0.01 && !this.clip.hop) Strikes.hang(o, up);
        if (this.steep)
          Strikes.raise(o, this.clip, this.when(back), this.steep);
      }
      // Whoever carries a bat in both hands and punches lets go with one.
      const h = this.clip.hit && this.clip.hit[0];
      if (h && FREE.test(h.by)) o[C.two] = 0;
    }
    Reactions.suffer(o, m);
    m.back = 0;
    // A hand that is not told to be anywhere keeps its last place in mind.
    for (let i = 0; i < PLACE.length; i++) {
      const c = PLACE[i][0];
      if (o[PLACE[i][1]] < 1e-3) o[c] = this.kept[i];
      else if (o === this.goal) this.kept[i] = o[c];
    }
  }
  // Has the goal jumped, and nobody said why? Whatever a clip or the game may do
  // at once, the body does not.
  leapt(dt, snap) {
    if (!dt && !snap) return false;
    const g = this.goal,
      s = this.said,
      v = this.went;
    // Blows and hits are as quick as they are written.
    if (snap || this.due || this.clip || this.seen.hurt) this.calm = 0;
    else this.calm++;
    let jump = false;
    for (let i = 0; i < SIZE; i++) {
      const d = g[i] - (ROUND[i] ? nearest(s[i], g[i]) : s[i]);
      if (this.calm && abs(d - v[i] * dt) > JUMP[i] + HASTE[i] * dt * dt)
        jump = true;
      v[i] = this.calm ? d / dt : 0;
      s[i] = g[i];
    }
    if (jump) this.calm = 0;
    return jump;
  }
  // The new motion, plus what is left of the last one. That starts with the
  // place and the speed every joint had, and is gone after a while.
  blend(dt, snap, leapt = false) {
    const o = this.pose,
      g = this.goal,
      v = this.vel,
      x = this.from,
      p = this.push,
      d = this.last;
    if (snap) {
      o.set(g);
      v.fill(0);
      d.fill(0);
      this.due = 0;
      return;
    }
    if (this.due) {
      const h = 1 / 120,
        { since } = this,
        free = this.clip && this.clip.free;
      this.compose(this.past, h);
      if (leapt) this.compose(this.older, 2 * h);
      for (let i = 0; i < SIZE; i++) {
        const now = g[i],
          then = ROUND[i] ? nearest(this.past[i], now) : this.past[i];
        let speed = (now - then) / h;
        // A jump that fell into just that moment is no speed: it went on as fast
        // as it did before.
        if (leapt && abs(now - then) > JUMP[i]) {
          const d =
            then - (ROUND[i] ? nearest(this.older[i], then) : this.older[i]);
          if (abs(d) < abs(now - then) / 2) speed = d / h;
        }
        this.went[i] = speed;
        // A limb that was stopped short does not fly on for long.
        const most = SWING[i] / (this.due * LAG[PART[i]]);
        p[i] = WHOLE[i] ? 0 : clamp(v[i] - speed, -most, most);
        x[i] = o[i] + v[i] * (dt - since) - (now - speed * since);
        d[i] = this.due * LAG[PART[i]];
        if (free && free[PART[i]]) d[i] = max(d[i], B.free);
        if (ROUND[i]) {
          // Whole turns are finished the way they are going, never unwound. A
          // body that only stood aside comes back the way it went.
          const on = SPIN[i] && (i !== C.turn || this.spun) ? 0.12 : 0.03;
          x[i] -= TURN * Math.round((x[i] + clamp(p[i], -14, 14) * on) / TURN);
          if (SPIN[i]) d[i] = max(d[i], abs(x[i]) / SPIN[i]);
        }
        // A weapon that is not swung comes round the front, in its own time.
        if (i === C.taz && !this.clip && abs(p[i]) < 14) {
          const to = wrap(now),
            way = wrap(now + x[i]) - to;
          x[i] = way - (abs(way) > 4.4 ? TURN * sign(way) : 0);
          d[i] = max(d[i], abs(x[i]) / 28);
        }
      }
      // The chest goes round with the hips, not on its own.
      x[C.cy] -= TURN * Math.round((x[C.cy] - x[C.hy]) / TURN);
      for (let i = 0; i < PLACE.length; i++)
        if (o[PLACE[i][1]] < 0.02) x[PLACE[i][0]] = p[PLACE[i][0]] = 0;
      // A blow shows on whom it hits before the picture stands still.
      this.age =
        (this.still || !dt) && this.seen.hurt
          ? this.due * B.held - dt
          : since - dt;
      this.due = 0;
    }
    this.age += dt;
    this.spun = this.clip ? this.clip.spins : this.spun && this.age < d[C.turn];
    for (let i = 0; i < SIZE; i++) {
      let now = g[i] + fade(x[i], p[i], d[i], this.age);
      if (ROUND[i]) now = nearest(now, o[i]);
      else if (WHOLE[i]) now = clamp(now, 0, 1);
      if (dt > 0) v[i] = (now - o[i]) / dt;
      o[i] = now;
    }
  }

  // ------------------------------------------------------------- springs
  // A blow shoves chest, head and hips the way it goes.
  jolt() {
    const a = this.a,
      s = this.sway,
      J = Reactions.JOLT,
      hard = clamp(a.stunMax / 0.5, 0.5, 1.5) * this.motion.build.quick,
      ahead = cos(a.hurtSide) * hard,
      left = sin(a.hurtSide) * hard;
    s[AT.cx + 1] += J.chest * ahead;
    s[AT.cz + 1] -= J.chest * left;
    s[AT.cy + 1] += J.twist * left;
    s[AT.nx + 1] += J.head * ahead;
    s[AT.nz + 1] -= J.head * left;
    s[AT.fwd + 1] += J.hips * ahead;
    s[AT.side + 1] += J.hips * left;
  }
  swing(dt, snap) {
    const m = this.motion,
      n = m.s,
      s = this.sway,
      g = this.pull,
      o = this.drawn,
      loose = o[C.loose] * m.build.loose;
    if (snap) s.fill(0);
    INV.copy(m.root).conjugate();
    // The chest is behind the hips when the body leans over.
    A1.set(n[6] - n[2], 0, n[8] - n[4]).applyQuaternion(INV);
    o[C.cx] += clamp(A1.z * 0.6, -0.3, 0.3);
    o[C.cz] -= clamp(A1.x * 0.6, -0.4, 0.4);
    // Arms trail what the shoulders do.
    A2.set(m.ax, 0, m.az)
      .applyQuaternion(INV)
      .multiplyScalar(1 / ANIM.lean.g);
    const ahead = clamp(A2.z, -1.6, 1.6) * L.trail * loose,
      left = clamp(A2.x, -1.6, 1.6) * L.trail * loose;
    g[AT.rax >> 1] = g[AT.lax >> 1] = -ahead;
    g[AT.raz >> 1] = left;
    g[AT.laz >> 1] = -left;
    g[AT.rel >> 1] = g[AT.lel >> 1] = -abs(ahead) * 0.4;
    if (dt && m.landT <= dt) {
      // They go on falling when the skates have stopped.
      const v = min(m.impact, 14) * loose;
      s[AT.raz + 1] -= v * L.drop;
      s[AT.laz + 1] -= v * L.drop;
      s[AT.nx + 1] += v * L.nod;
    }
    const right = min(o[C.raz], BESIDE),
      other = min(o[C.laz], BESIDE);
    for (let k = 0; k < SWAY.length; k++) {
      const q = SWAY[k];
      spring(s, q.i, g[k], q.w * m.build.quick, q.z * m.build.damp, dt);
      o[q.c] += clamp(s[q.i], -q.most, q.most);
    }
    // An arm that drops comes to a stop beside the body.
    o[C.raz] = right + over(o[C.raz] - right, 0.15);
    o[C.laz] = other + over(o[C.laz] - other, 0.15);
    // An elbow does not bend backwards.
    o[C.rel] = max(o[C.rel], 0.05);
    o[C.lel] = max(o[C.lel], 0.05);
  }
  // The head stays level and looks where the skater goes, or at the opponent.
  look(dt, snap) {
    const a = this.a,
      m = this.motion,
      b = this.body,
      o = this.drawn,
      s = this.gaze,
      K = ANIM.look,
      foe = a.lock || (a.engaged || this.blow ? a.tgt : null);
    INV.copy(m.root).conjugate();
    let yaw, up;
    if (foe && foe.hp > 0 && foe.rx != null) {
      A1.set(foe.rx, foe.ry, foe.rz).sub(m.at).applyQuaternion(INV);
      yaw = atan2(A1.x, A1.z);
      up = atan2(A1.y, max(0.8, dist(A1.x, A1.z)));
    } else {
      // Where it is going, and a little further round the bend.
      A1.copy(m.go).applyQuaternion(INV);
      yaw = A1.z > 0 ? atan2(A1.x, max(1, A1.z)) : 0;
      yaw =
        clamp(yaw, -0.7, 0.7) * smooth((m.speed - 2) / 4) + m.turn * K.ahead;
      up = m.mode === "air" ? clamp(m.go.y * 0.03, -0.5, 0.35) : 0;
    }
    // What is right behind is seen over the shoulder it is seen over now.
    if (abs(yaw) > 2.5 && yaw * s[0] < 0) yaw = -yaw;
    yaw = clamp(yaw, -1.5, 1.5);
    up = clamp(up, -K.up, K.up);
    if (snap) ((s[0] = yaw), (s[2] = up), (s[1] = s[3] = 0));
    spring(s, 0, yaw, K.w, 0.9, dt);
    spring(s, 2, up, K.w, 0.9, dt);
    // Level, but for some of the body's lean; and not when it is upside down.
    A1.set(0, 1, 0).applyQuaternion(b.qc);
    A2.set(0, 1, 0).applyQuaternion(INV);
    const share = clamp(o[C.look], 0, 1) * smooth((A1.dot(A2) + 0.1) / 0.6);
    A2.lerp(A1, 0.3 + 0.25 * clamp(m.s[12], 0, 1)).normalize();
    Q1.setFromUnitVectors(A1.set(0, 1, 0), A2);
    Q1.multiply(Q2.setFromEuler(EU.set(-s[2], s[0], 0, "YXZ")));
    b.qn
      .copy(b.qc)
      .slerp(Q1, share)
      .multiply(Q2.setFromEuler(EU.set(o[C.nx], o[C.ny], o[C.nz], "YXZ")));
    // No further than a neck goes. When the body turns away under it, the head
    // stays where it is as long as it can, and then whips round.
    Q1.copy(b.qc).conjugate().multiply(b.qn);
    EU.setFromQuaternion(Q1, "YXZ");
    const n = this.whip,
      y = clamp(EU.y, -K.side, K.side);
    if (snap) n.fill(0);
    else if (abs(y - n[2]) > K.side) n[0] += n[2] - y;
    n[2] = y;
    spring(n, 0, 0, K.whip, 1, dt);
    EU.set(clamp(EU.x, -1, 0.75), y + n[0], clamp(EU.z, -0.6, 0.6), "YXZ");
    b.qn.copy(b.qc).multiply(Q1.setFromEuler(EU));
  }

  // ------------------------------------------------------------- places
  // Looks ahead to a contact of the blow that has just begun, the first or a
  // later one: how far will its fist, skate or weapon get?
  foresee(n) {
    const k = this.kick,
      hits = this.clip && this.clip.hit,
      h = hits && hits[n];
    this.leave();
    k.set = k.on = false;
    k.who = this.prey;
    k.hit = h || null;
    k.s = h ? h.s : 0;
    // What the last one still pulls at lets go.
    k.ways.reverse();
    const way = k.ways[0],
      old = k.ways[1];
    old.top = old.w;
    old.age = way.w = way.stop = 0;
    way.limb = 9;
    way.who = null;
    if (!h) return;
    const mt = this.mt;
    k.long = k.slid = k.face = k.to = 0;
    k.up = k.fall = k.low = k.high = 0;
    k.n = n;
    k.from = k.was = n ? mt : 0;
    k.run = 0;
    STILL.air = this.a.mode === "air" ? 1 : 0;
    if (h.by === "body") {
      // The body itself: a place that is always there in it.
      k.mark.set(h.at[1], h.at[2], h.at[0]).multiplyScalar(this.body.size);
      k.end.copy(k.mark);
    } else {
      way.limb = h.by === "tool" ? 0 : LIMBS.indexOf(h.by);
      way.both = !!h.both;
      if (h.by === "tool") k.long = h.long || 0;
      this.mt = h.s;
      this.compose(this.peak, 0);
      this.mt = mt;
      this.twin.fresh = true;
      this.twin.solve(this.peak, STILL, 0, null);
      this.twin.tip(k, way.limb, this.peak, STILL);
      if (k.long) this.twin.shaft(this.peak, k.along);
    }
    STILL.air = 0;
  }
  // A blow that has somebody in front of it lands on him. The body rolls up to
  // him for what the clip would be short, and the arm or leg does the rest.
  aim(dt, snap) {
    const m = this.motion,
      k = this.kick,
      { rest, go } = k;
    m.line.copy(m.at);
    this.rooted(dt, snap);
    if (snap) ((k.gone = 0), rest.fill(0));
    if (!m.air) rest[2] = rest[3] = 0;
    for (let i = 0; i < 8; i += 2) spring(rest, i, 0, R.home, 1, dt);
    if (k.set && this.mt - k.at > (this.tail ? R.tread[1] : 0.045)) {
      // On to the next one, if there are more.
      if (k.n + 1 < this.clip.hit.length) this.foresee(k.n + 1);
      else this.leave();
    }
    const h = k.hit,
      way = k.ways[0],
      old = k.ways[1];
    old.age += dt;
    old.w = old.top * (1 - smooth(old.age / 0.1));
    way.w = 0;
    k.left = -1;
    if (h && !k.set) {
      // He moves until he is hit. After that the blow goes on where it went.
      let on = !!this.prey && this.prey.rx != null && !!this.blow;
      const by = on ? this.meets() : 0;
      this.may(on);
      on = on && by < 9 && this.target(h, way.miss, k.dir, by);
      // Somebody who only now comes within reach is not leapt at, and of one who
      // is gone the body lets go.
      if (k.on !== on || k.who !== this.prey) {
        this.leave();
        k.from = k.was = this.restart ? 0 : this.mt - max(1e-3, this.dt);
        k.run = 0;
      }
      if (!on) k.left = -1;
      k.on = on;
      k.who = this.prey;
      // The way there is always done in time. When it is needed sooner or later
      // than it seemed, it goes on from where it is, and faster or slower.
      const w = max(1e-3, k.s - k.from),
        step = max(1e-6, this.mt - k.was);
      k.was = this.mt;
      k.run += min(
        ((1 - k.run) * step) / max(step, k.s - this.mt + step),
        step / R.least,
      );
      const t = clamp((k.run - 0.1) / 0.9, 0, 1),
        most = min(h.roll ?? R.roll, w * (h.fast ?? R.fast)),
        // It turns to him, unless he is right behind.
        // Out of a dive it turns to him wherever he is.
        side = on ? atan2(k.dir.x, k.dir.z) : 0,
        over = this.blow && this.blow.plunge > 0,
        round =
          (over
            ? side
            : clamp(side, -R.face, R.face) *
              (1 - smooth((abs(side) - 1.9) / 0.7))) - k.face,
        now = R.round * dt,
        later = R.round * max(0, k.s - this.mt);
      k.gone = on ? smooth(t) : 0;
      k.t = t ** 4;
      k.face += clamp(round, -now, now);
      k.to = k.face + clamp(round, -later, later);
      A1.copy(way.miss).sub(this.mark(k.end, A2));
      // A blow that lands throws him back in the same picture. It aims at where
      // he will be, unless he stands behind his guard, but never so far that it
      // is in him a picture too soon.
      const { landed } = this.a,
        move = this.blow,
        gives =
          landed || k.n || !on || this.prey.guard
            ? 0
            : min(h.gives ?? R.gives, 14 * STEP * k.share),
        want = A1.dot(k.dir) - by + gives,
        // The body does not go back in the picture of the contact because he
        // folds towards it. A little of that is up to the arm or leg.
        short =
          landed && way.limb < 4
            ? max(
                want,
                min(
                  want + (move && move.plunge ? 0 : 0.1),
                  go
                    .copy(k.shown)
                    .applyQuaternion(INV.copy(m.root).conjugate())
                    .dot(k.dir),
                ),
              )
            : want;
      // Of a weapon, whoever stands close is hit with a place nearer to the hands.
      k.slid = k.long ? clamp(-short, 0, h.slide || 0) : 0;
      go.copy(k.dir).multiplyScalar(
        clamp(
          min(short + k.slid, on ? this.close(by) : 9),
          -(h.back ?? R.back),
          most,
        ),
      );
      // A body that is thrown at him goes to the side for it as well.
      if (way.limb > 3)
        go.add(
          A2.copy(A1)
            .addScaledVector(k.dir, -A1.dot(k.dir))
            .setY(0)
            .clampLength(0, 0.4),
        );
      // Up or down it goes by itself for some blows, see `leap`.
      const own = k.low < 0 || k.high > 0;
      k.up = on && own ? clamp(A1.y, k.low, k.high) : 0;
      go.setY(own ? 0 : clamp(A1.y, -most, most) * m.air);
      go.applyQuaternion(m.root);
      this.bound(go);
      // What the arm or leg has to do when both are where they will be then: as
      // far as it goes, less if he came all of a sudden, and not at all for one
      // who is nowhere near.
      way.miss
        .sub(A3.copy(go).applyQuaternion(INV.copy(m.root).conjugate()))
        .sub(this.mark(k.mark, A2))
        .addScaledVector(k.dir, gives - by)
        .addScaledVector(A2.copy(k.along).applyAxisAngle(AY, k.to), k.slid);
      way.miss.y -= k.up;
      this.invite(way);
      const near = on ? 1 - smooth((way.miss.length() - R.most) / 0.6) : 0,
        slow = dt / R.sure;
      // Not up and down with every picture, and in the end only down.
      k.near =
        landed || !k.gone
          ? near
          : clamp(near, k.near - slow, k.near + (k.gone < 0.8 ? slow : 0));
      way.miss.clampLength(0, min(R.most, 0.2 + 12 * w));
      // The game may find him a little later than at the first moment.
      const open = !landed && !k.n && move && this.a.mt <= move.w + move.a;
      k.set = this.mt > k.s - 1e-6 && !open;
      k.at = this.mt;
      if (k.set && k.near && !k.long && !h.low && landed) {
        way.who = k.who;
        way.since = 0;
        way.in.copy(k.dir).applyQuaternion(m.root);
      }
    }
    const q = 1 - k.gone;
    this.drawn[C.turn] += rest[6] * q + k.face * k.gone;
    A3.set(rest[0] * q, rest[2] * q, rest[4] * q).addScaledVector(go, k.gone);
    this.bound(A3);
    // Nobody is thrown ahead faster than a lunge.
    // Only the picture of a contact shows him there whatever happens.
    if (!snap) {
      const more = k.set && this.mt === k.at ? R.jolt : 0;
      A3.sub(k.shown)
        .clampLength(0, dt && R.rush * dt + more)
        .add(k.shown);
      // What it has not made of the way by then he does not make up any more: that
      // would carry him on into whom he has hit.
      if (more) go.copy(A3);
    }
    k.shown.copy(A3);
    m.at.add(A3);
    if (h) way.w = k.near * k.t * (1 - smooth((this.mt - k.at - 0.04) / 0.12));
    if (this.prey && !snap) this.apart();
    this.weigh(dt, snap);
    this.leap(dt, snap);
    // On a slope that takes him up or down, and the arm or leg makes up for it.
    const up = m.level(dt);
    if (h && this.mt === k.at) this.short(0, up, 0);
    if (dt) this.come.left = 0;
  }
  // What an arm or a leg is too short for he comes closer, so that the two meet.
  // That is asked of him anew in every picture until it lands.
  invite({ miss, limb }) {
    const { kick: k, motion: m, prey: foe } = this,
      come = k.on && k.left > 0 && foe.root && foe.root.userData.come;
    if (!come) return;
    const go = A4.copy(miss);
    if (limb < 4) {
      go.add(this.mark(k.hand, A5)).sub(this.mark(k.joint, A5));
      const far = go.length();
      go.multiplyScalar(max(0, 1 - k.most / max(1e-6, far)));
    }
    go.applyQuaternion(m.root);
    if (foe.mode !== "air") go.y = 0;
    // No further than that, and no faster. Up or down it is less: he may be on
    // the ground or at a wall in the next moment.
    go.clampLength(0, min(R.come, R.pull * this.dt * k.left));
    go.y = clamp(go.y, -0.4 * R.come, 0.4 * R.come);
    come.by.copy(go).negate();
    come.left = k.left;
    miss.sub(go.applyQuaternion(INV.copy(m.root).conjugate()));
  }
  // How far above the ground he will be whom a blow is meant for, as it lands.
  above(mv) {
    const { a, prey: foe } = this;
    if (!mv || !foe || foe.rx == null || a.mode !== "ground") return 0;
    const left = this.steps() * STEP;
    return (
      foe.ry - a.ry + (foe.mode === "air" ? (foe.vy - 11 * left) * left : 0)
    );
  }
  // How far the body may go up or down by itself for the blow that is on its way,
  // from where it is now: up from the ground to somebody who hangs in the air, and
  // down out of a dive, whom the game lets hit from a body's length above.
  may(on) {
    const { a, prey: foe, kick: k, motion: m } = this;
    k.low = k.high = 0;
    if (!on) return;
    if (!m.air && !this.blow.plunge)
      k.high = (k.hit.hop ?? R.hop) * smooth((foe.ry - a.ry - R.low) / R.low);
    else if (this.blow.plunge) {
      k.low = -k.fall - min(R.stoop, max(0, this.under - k.fall));
      k.high = clamp(foe.ry - a.ry, 0.2, R.rise) - k.fall;
    } else if (k.ways[0].limb > 3)
      // An elbow with the whole body behind it does not get up by itself to one who
      // is as high as he is: it goes under him, and the head into him.
      k.high = clamp(
        foe.ry +
          STAND -
          this.mark(k.mark, A1).applyQuaternion(m.root).y -
          m.at.y,
        0,
        R.rise,
      );
  }
  // How much room there is below him. A dive may end at a wall, high above the
  // one it has hit.
  get under() {
    const { mode, high, at } = this.motion;
    return mode === "wall"
      ? max(0, at.y - groundAt(at.x, at.z, at.y) - 0.4)
      : high;
  }
  // Up from the ground for a blow at somebody who hangs in the air, and down on
  // whoever is dived at: the way there is made in the last moment before it lands.
  // Then he hangs and falls, and his knees take it. Out of a dive one knee gives on
  // the one below and pushes off, and he is soon where the game has him.
  leap(dt, snap) {
    const q = this.hop,
      m = this.motion,
      k = this.kick,
      [give, off] = R.tread,
      was = q[0];
    if (snap) return void q.fill(0);
    if (k.hit && k.on && (!k.set || this.mt === k.at) && k.low !== k.high) {
      const left = max(0, k.s - this.mt),
        one = max(1e-6, dt * this.pace);
      if (left < min(R.spring, k.s - k.from + 1e-6)) {
        // From where it is, and as fast as it is, to where it has to be, and at rest
        // there. The curve is drawn anew in every picture, for the game may find him
        // a step sooner or later than it looked.
        const u = one / (left + one),
          go = k.up + k.fall - was;
        q[0] += (1 - u) ** 2 * q[1] * dt + u * u * (3 - 2 * u) * go;
        if (dt) q[1] = (1 - u) * ((1 - 3 * u) * q[1] + (6 * u * u * go) / dt);
        // It hangs for a moment before it falls.
        if (k.set && !this.tail) q[1] = q[0] > 0.05 ? R.hang : 0;
        return this.lift();
      }
    }
    if (dt) {
      const t = this.tail ? this.mt - this.met : 9;
      // Whoever has lost him on the way up gets no higher than a hop goes.
      q[1] = min(q[1], sqrt(2 * R.drop * max(0, R.hop - q[0])));
      if (t < off) {
        // In the world, whatever the game does with him meanwhile.
        const v =
          t < give
            ? -R.sink * (1 - t / give)
            : (R.push * (t - give)) / (off - give);
        q[0] = min(0.3, q[0] + v * dt + m.fell);
        q[1] = (q[0] - was) / dt;
      } else if (m.mode === "air" && this.come.left > 0) {
        const most = max(0.4 * R.come, abs(was));
        q[0] = clamp(was + this.come.by.y / this.come.left, -most, most);
        q[1] = 0;
      } else if (m.mode === "air" || q[0] < 0) spring(q, 0, 0, R.home, 1, dt);
      else if (q[0] > 0) {
        q[1] -= R.drop * dt;
        q[0] += q[1] * dt;
        if (q[0] <= 0) {
          // Down again, and the knees take it.
          m.give(-q[1] * R.knees);
          q.fill(0);
        }
      }
    }
    this.lift();
  }
  // Draws the body that much higher or lower: in the air all of it, and on the
  // ground hips, skates and hands, for there the rest goes by the ground.
  lift() {
    const m = this.motion,
      o = this.drawn,
      { stand, size } = this.body,
      q = this.hop;
    q[0] = max(q[0], -this.under);
    // Who comes from a wall has no legs under him yet that could do it.
    if (m.mode === "wall") this.climbs = true;
    else if (m.mode !== "air" || m.air > 0.99) this.climbs = false;
    const up = this.climbs ? 0 : q[0] * (1 - m.air);
    m.at.y += q[0] - up;
    if (!up) return;
    o[C.high] += up / stand;
    for (const c of [C.rUp, C.lUp, C.rhy, C.lhy]) o[c] += up / size;
  }
  // A body has weight. Whatever the game, a lunge or somebody in its way do with
  // it at once, on top of what the pose does, its hips take a few pictures to get
  // to that speed. They catch up as fast as they can stop again. Only a hit
  // throws a body, or stops it dead.
  weigh(dt, snap) {
    const p = this.path,
      m = this.motion,
      k = this.kick,
      { at } = m;
    // Where the pose has the hips, if they do not follow the skates.
    this.aside(this.drawn, this.drawn[C.turn], A2);
    const x = at.x + A2.x,
      z = at.z + A2.z,
      // The picture of a contact, and the one after it.
      now = k.hit && this.mt === k.at,
      struck = this.halted,
      { left } = k,
      { come } = this;
    this.halted = now && k.set && this.a.landed;
    if (snap || !m.ready) {
      p.fill(0);
      p[2] = m.v.x;
      p[3] = m.v.z;
    } else if (dt) {
      const vx = (x - p[4]) / dt,
        vz = (z - p[5]) / dt,
        far = dist(p[0], p[1]),
        most = R.haste * dt,
        held = m.mode === "wall" || m.mode === "grind",
        // This fast it may come nearer and still stop there. Whoever is thrown
        // flies from where he is drawn, and is soon where the game has him.
        home = held
          ? min(ANIM.trail.onto, 1 / dt)
          : far > 1e-6
            ? this.halted
              ? 1 / dt
              : min(
                  1 / dt,
                  this.a.stun > 0 ? R.thrown : 99,
                  (0.4 * (sqrt(most * most + 8 * R.haste * far) - most)) / far,
                )
            : 0;
      if (left >= 0 && !held && !struck && !(this.a.stun > 0)) {
        // Somebody is about to be hit. The hips go faster by the same amount in
        // every picture until then, and are there just in time.
        const n = left + 1,
          part = 2 / (n * (n + 1) * dt);
        if (left) {
          A3.copy(k.way).add(k.go).sub(k.shown);
          if (k.hit.by !== "body")
            A3.add(this.aside(this.peak, this.peak[C.turn] + k.to, A1)).sub(A2);
        } else A3.set(0, 0, 0);
        p[2] += (x + A3.x - p[4] - p[0] - p[2] * n * dt) * part;
        p[3] += (z + A3.z - p[5] - p[1] - p[3] * n * dt) * part;
      } else {
        // On his way to a blow he does not go back to where the game has him, and
        // no further from there than he may: there he waits for it.
        const pull = come.left > 0 && !held ? 1 / (come.left * dt) : 0;
        if (pull) {
          A3.set(p[0], 0, p[1]).add(come.by).setY(0);
          A3.clampLength(0, max(far, R.come)).sub(A1.set(p[0], 0, p[1]));
        }
        let dx = vx + (pull ? A3.x * pull : -p[0] * home) - p[2],
          dz = vz + (pull ? A3.z * pull : -p[1] * home) - p[3];
        const by = dist(dx, dz),
          may =
            held || struck || this.a.stun > 0
              ? 1e9
              : most + (this.halted ? R.jolt / dt : 0);
        if (by > may) ((dx *= may / by), (dz *= may / by));
        p[2] += dx;
        p[3] += dz;
      }
      p[0] += (p[2] - vx) * dt;
      p[1] += (p[3] - vz) * dt;
    }
    p[4] = x;
    p[5] = z;
    if (k.on && (now || !k.set) && !snap) this.bump(x, z, dt);
    const { shift } = m.room;
    at.x += p[0] + shift.x;
    at.z += p[1] + shift.z;
    if (now) this.short(p[0] + shift.x, 0, p[1] + shift.z);
  }
  // The one it is about to hit is as solid as it is: hips that go on by their
  // weight stop beside his. `x` and `z`: where they are without that.
  bump(x, z, dt) {
    const { path: p, prey: foe, a } = this;
    if (!foe?.root || abs(foe.ry - a.ry) > 0.8) return;
    this.spine(foe, A4, A5, A6);
    const dx = x + p[0] - A4.x,
      dz = z + p[1] - A4.z,
      d = dist(dx, dz),
      deep = this.berth(foe) - d;
    if (deep < -0.1 || d < 1e-3) return;
    const by = min(over(deep, 0.1), R.part * dt) / d;
    p[0] += dx * by;
    p[1] += dz * by;
  }
  // How near its hips and his come to each other before a blow has landed.
  berth(foe) {
    const { build } = ANIM;
    return (
      R.beside +
      max(build[this.a.body]?.girth || 0, build[foe.body]?.girth || 0)
    );
  }
  // The arm or the leg that lands has that much more to do.
  short(x, y, z) {
    A1.set(x, y, z).applyQuaternion(INV.copy(this.motion.root).conjugate());
    this.kick.ways[0].miss.sub(A1).clampLength(0, R.most);
  }
  // No part of the body is in a wall beside it: it is held off by as much as
  // hips, shoulders and head need. `weigh` has moved it by as much as in the last
  // picture; this is what has changed since.
  beside(dt, snap) {
    const b = this.body,
      m = this.motion,
      { room } = m,
      { x, z } = room.shift;
    room.keep(b, INV.setFromUnitVectors(this.upright(), AY));
    if (!room.hold(b, m, dt, snap)) return;
    const dx = room.shift.x - x,
      dz = room.shift.z - z;
    b.moveTo(dx, dz);
    if (this.kick.hit && this.mt === this.kick.at) this.short(dx, 0, dz);
    this.press(0);
  }
  // The way the body's long axis points, seen from its root.
  upright() {
    const m = this.motion;
    return A1.copy(m.axis)
      .applyQuaternion(INV.copy(m.root).conjugate())
      .normalize();
  }
  // How far to the side and ahead of the skates a pose has the hips, in the world.
  aside(o, turn, to) {
    const { size } = this.body,
      out = o[C.side] * (1 - o[C.balx]) * size,
      on = o[C.fwd] * (1 - o[C.balz]) * size,
      s = sin(turn),
      c = cos(turn);
    return to
      .set(out * c + on * s, 0, on * c - out * s)
      .applyQuaternion(this.motion.root);
  }
  // Skates come down where the ground is.
  bound(go) {
    const m = this.motion;
    go.y = max(go.y, -m.high) * smooth(m.reach / 0.25);
    return go;
  }
  // What has landed on somebody stays on his skin for a moment, see `halt`.
  press(dt) {
    const m = this.motion;
    INV.copy(m.root).conjugate();
    for (const q of this.kick.ways) {
      if (!q.who) continue;
      q.stop = 1 - smooth((q.since - 0.12) / 0.1);
      q.since += dt;
      if (!q.stop) q.who = null;
      else {
        this.spine(q.who, q.low, q.high, q.crown);
        q.low.sub(m.at).applyQuaternion(INV);
        q.high.sub(m.at).applyQuaternion(INV);
        q.crown.sub(m.at).applyQuaternion(INV);
        q.dir.copy(q.in).applyQuaternion(INV);
      }
    }
  }
  // In the air the body goes by its weight, wherever that is in its pose. The
  // skates stay where they come down, and roll from there to where the game has
  // them.
  rooted(dt, snap) {
    const s = this.stay,
      m = this.motion;
    if (snap) s.fill(0);
    else if (m.touch) {
      // What was left of the last landing is still in it.
      A2.copy(this.body.shift).applyQuaternion(m.root);
      s[0] += A2.x;
      s[2] += A2.z;
    }
    spring(s, 0, 0, R.home, 1, dt);
    spring(s, 2, 0, R.home, 1, dt);
    m.at.x += s[0];
    m.at.z += s[2];
  }
  // Nobody is drawn inside of the one he hits. The roll of a blow, and the way
  // on of a body that the game stops short, bring him nearer than the game lets
  // the two come. He is held off, and what that took goes home like a landing.
  apart() {
    const { a, prey: foe, kick: k, motion: m, stay: s } = this,
      { root } = foe;
    if (!root || foe.rx == null) return;
    const place = root.userData.place || root.position,
      x = m.at.x - (root.position.x + foe.rx - place.x),
      z = m.at.z - (root.position.z + foe.rz - place.z),
      d = dist(x, z),
      off = abs(foe.ry - a.ry);
    let near = min(R.near, dist(a.rx - foe.rx, a.rz - foe.rz)),
      free = 1 - smooth((off - 0.8) / 0.6);
    if (k.hit) {
      // A blow comes as near as it has to. From there on he gives way.
      if (!k.set || this.mt === k.at) ((k.met = d), (free *= 1 - k.gone));
      else
        near = lerp(
          min(k.met - 0.25, near),
          near,
          smooth((this.mt - k.at) / 0.1),
        );
    }
    const over = near + 0.25 - d;
    if (over <= 0 || !free || d < 1e-3) return;
    const by =
      min((over < 0.5 ? over ** 2 : over - 0.25) * free, R.part * this.dt) / d;
    s[0] += x * by;
    s[2] += z * by;
    m.at.x += x * by;
    m.at.z += z * by;
  }
  // From here on it rolls back to where the game has it.
  leave() {
    const { rest, go, gone, face } = this.kick,
      q = 1 - gone;
    if (!gone) return;
    for (let i = 0; i < 8; i++) rest[i] *= q;
    rest[0] += go.x * gone;
    rest[2] += go.y * gone;
    rest[4] += go.z * gone;
    rest[6] += face * gone;
    this.kick.gone = 0;
  }
  // Whom a blow is drawn at: the one it has hit. The game finds out at the
  // contact, see `attackTick` in combat.js, and that is not always the one it was
  // steered at; until then this is a guess.
  whom() {
    const { a, others, prey } = this,
      last = this.tail || this.seen.move,
      // For the game a dive is over as soon as it has hit.
      mv = a.move || (a.landed && last && last.plunge ? last : null);
    if (!mv || !mv.dmg || !others) return a.tgt;
    if (a.landed) {
      let best = null,
        least = 99;
      for (const b of others) {
        if (b === a || b.rx == null || !(a.hitMask & (1 << b.id))) continue;
        // It went through this one, who was dodging, and on to the next.
        if (b.inv > 0 && !(b.stun > 0) && b.hp) continue;
        if (b === prey) return b;
        const d = dist(b.rx - a.rx, b.rz - a.rz);
        if (d < least) ((least = d), (best = b));
      }
      return best || prey || a.tgt;
    }
    if (a.mt > mv.w + mv.a) return a.tgt;
    // Not from one to the other with every picture.
    return (
      this.guess(0) ||
      a.tgt ||
      (prey && prey.hp > 0 && this.guess(0.5) === prey && prey) ||
      this.guess(0.2)
    );
  }
  // Whom it will find within its reach, give or take `more` metres: the first who
  // is there, and of two in the same step the first in the game's order.
  guess(more) {
    const { a, others } = this,
      mv = a.move,
      left = max(0, mv.w - a.mt) / (a.windup || 1),
      far = mv.reach + more;
    let best = null,
      least = 99;
    for (let i = 0; i < others.length; i++) {
      const b = others[i];
      if (!against(a, b) || b.rx == null) continue;
      if (mv.plunge) {
        const t = this.falls(b, mv, left);
        if (t < least) ((least = t), (best = b));
        continue;
      }
      const vx = (b.mx || 0) - a.vx,
        vz = (b.mz || 0) - a.vz;
      let x = b.rx - a.rx + vx * left,
        z = b.rz - a.rz + vz * left,
        t = 0;
      const over = x * x + z * z - far * far;
      if (over > 0) {
        const to = x * vx + z * vz,
          q = to * to - (vx * vx + vz * vz) * over;
        if (to >= 0 || q < 0) continue;
        t = over / (sqrt(q) - to);
      }
      // It goes right through one who is still dodging then.
      if (t > mv.a || b.inv > left + t) continue;
      x += vx * t;
      z += vz * t;
      const d = dist(x, z),
        // The nearest one, if it hits them all.
        n = mv.all ? d : ceil(t / STEP - 0.01);
      if (
        n >= least ||
        abs(b.ry - a.ry) > 2.3 + more ||
        (d > 0.8 && abs(wrap(atan2(x, z) - a.yaw)) > mv.arc + more)
      )
        continue;
      least = n;
      best = b;
    }
    return best;
  }
  // How long after its windup a dive finds somebody, in seconds, or 99: he has to
  // be near enough both ways, see `attackTick` in combat.js. `left`: seconds to the
  // end of the windup.
  falls(b, mv, left) {
    const { a, motion: m } = this,
      x = b.rx - a.rx + ((b.mx || 0) - a.vx) * left,
      z = b.rz - a.rz + ((b.mz || 0) - a.vz) * left,
      d = dist(x, z),
      now = max(0, a.mt - mv.w),
      // From then on it goes down at one speed, and ahead at this one.
      ahead = max(9, a.speed * 0.8),
      s = d > 1e-3 ? 1 / d : 0,
      close = max(1, ahead - ((b.mx || 0) * x + (b.mz || 0) * z) * s),
      high = a.ry - b.ry + min(0, a.vy) * left,
      t = max((high - 2.6) / mv.plunge, (d - mv.reach) / close, 0);
    if (
      high < -2.6 ||
      now + t > mv.a ||
      // It goes right through one who is still dodging then.
      b.inv > left + t ||
      (t > 0 && t * mv.plunge > m.high + 0.3) ||
      // It turns to him as it goes down, and then no more.
      (now > 0 && d > 0.8 && abs(wrap(atan2(x, z) - a.yaw)) > mv.arc)
    )
      return 99;
    return now + t;
  }
  // How far it may go along `kick.dir` until its hips are next to his, when the
  // game has brought the two closer by `by`. Until it lands nobody is drawn in
  // the other one: what is missing then is up to the arm or the leg.
  close(by) {
    const { a, prey: foe, kick: k, motion: m } = this;
    if (!foe.root || abs(foe.ry - a.ry) > 0.8) return 9;
    this.spine(foe, A4, A5, A6);
    A4.sub(m.at);
    A5.copy(this.body.p).setY(0).applyQuaternion(m.root);
    A4.sub(A5).setY(0);
    A5.copy(k.dir).applyQuaternion(m.root);
    const on = A4.dot(A5),
      wide = this.berth(foe),
      side = A4.lengthSq() - on * on;
    if (side >= wide * wide) return 9;
    return on - by - sqrt(wide * wide - side);
  }
  // Finds the step of the game in which it meets him: the one that ends the
  // windup, or a later one if he comes within its reach only then. Says how much
  // closer the two will be in the picture of it, or 9 if he will not be reached.
  meets() {
    const { a, prey: foe, kick: k, motion: m, mt } = this,
      move = this.blow;
    if (k.n) return this.nearer(k.s);
    if (move.plunge) return this.dives(foe, move);
    if (a.landed) {
      k.s = min(k.s, mt);
      k.left = 0;
      return 0;
    }
    const x = foe.rx - a.rx,
      z = foe.rz - a.rz,
      d = dist(x, z) || 1,
      windup = a.mt < move.w,
      first = windup ? this.steps() : 1,
      // It looks for him once more after the time it says.
      last = floor(
        (windup
          ? move.a - (a.mt + first * STEP * (a.windup || 1) - move.w)
          : move.w + move.a - a.mt) /
          STEP +
          (windup ? first : 0) +
          1.01,
      );
    // Step by step from where the game has the two now. In each it looks for him
    // first, and moves them then. It steers an attacker as `engageMove` does it in
    // combat.js.
    let v = ((a.vx - (foe.mx || 0)) * x + (a.vz - (foe.mz || 0)) * z) / d,
      now = dist((foe.x ?? foe.rx) - a.x, (foe.z ?? foe.rz) - a.z),
      was = now,
      n = 1,
      // At the end of the windup, for one who will not be reached at all.
      then = now,
      there = now;
    for (; n <= last; n++) {
      const hits = n >= first && now <= move.reach;
      if (a.engaged) {
        const go =
          hits && move.kb >= 8
            ? 0
            : clamp(
                (now - COMBAT.gap) / max(0.04, (first - n) * STEP),
                -6,
                COMBAT.lunge,
              );
        v += (go - v) * DAMP;
      }
      was = now;
      now -= v * STEP;
      if (n === first) ((then = was), (there = now));
      if (hits) break;
    }
    if (n > last) {
      if (!windup) return 9;
      n = first;
      was = then;
      now = there;
    }
    this.expect(n);
    k.s = windup ? move.w + (n - first) * STEP : mt + k.pics * k.one;
    const by = d - lerp(was, now, k.share);
    k.way
      .set(x, 0, z)
      .multiplyScalar(by / d)
      .add(
        A1.set(foe.mx || 0, 0, foe.mz || 0).multiplyScalar(
          (n + k.share - m.part) * STEP,
        ),
      );
    return by;
  }
  // In how many pictures the one is due that shows step `n` from now, and how much
  // of that step it shows. A hit that stops the game holds the picture of its own
  // step. Of all others a picture may show less.
  expect(n) {
    const { a, prey: foe, kick: k, motion: m } = this,
      time = n * STEP - m.ahead;
    k.one = max(1e-4, this.dt * this.pace);
    k.pics = max(1, ceil(time / k.one - 0.02));
    k.share =
      a === this.hero || foe === this.hero
        ? 1
        : clamp((k.pics * k.one) / STEP + m.part - n, 0, 1);
    k.left = this.held || time > R.ahead ? -1 : k.pics;
  }
  // The same for a dive, and how far down it will have gone by then. It goes on
  // as it does until the windup is over, and then down and towards him.
  dives(foe, mv) {
    const { a, kick: k, motion: m, mt } = this;
    k.fall = 0;
    if (a.landed) {
      k.s = min(k.s, mt);
      k.left = 0;
      return 0;
    }
    const windup = a.mt < mv.w,
      first = windup ? this.steps() : 1,
      wait = windup ? first * STEP : 0,
      t = this.falls(foe, mv, wait);
    if (t > 9) return 9;
    const later = max(0, ceil((t - max(0, a.mt - mv.w)) / STEP - 0.01));
    this.expect(first + later);
    k.s = windup ? mv.w + later * STEP : mt + max(1, k.pics) * k.one;
    k.fall =
      max(0, k.s - max(mt, mv.w)) * mv.plunge -
      min(0, a.vy) * max(0, mv.w - a.mt);
    const x = foe.rx - a.rx,
      z = foe.rz - a.rz,
      d = dist(x, z) || 1,
      time = (first + later + k.share - m.part) * STEP,
      now = min(time, wait),
      then = time - now,
      // The game turns him to whom it hits, by so much at most.
      yaw = a.yaw + clamp(wrap(atan2(x, z) - a.yaw), -1.2, 1.2),
      fast = max(9, a.speed * 0.8);
    k.way.set(
      a.vx * now + (windup ? sin(yaw) * fast : a.vx) * then,
      0,
      a.vz * now + (windup ? cos(yaw) * fast : a.vz) * then,
    );
    return (
      ((k.way.x - (foe.mx || 0) * time) * x +
        (k.way.z - (foe.mz || 0) * time) * z) /
      d
    );
  }
  // How much closer the two will be by the time `s` of the blow, when he has been
  // hit already.
  nearer(s) {
    const { a, prey: foe } = this,
      x = foe.rx - a.rx,
      z = foe.rz - a.rz,
      v = (a.vx - (foe.mx || 0)) * x + (a.vz - (foe.mz || 0)) * z;
    return (v / (dist(x, z) || 1)) * max(0, s - this.mt);
  }
  // Where he is to be hit: a place on his body, and the way there, as the
  // attacker sees it. `by`: how much closer the two will be then.
  target(h, to, dir, by) {
    const m = this.motion,
      foe = this.prey;
    const far = dist(foe.rx - m.at.x, foe.rz - m.at.z),
      over = this.blow.plunge > 0;
    // Right on top of him nobody strikes, but up or down.
    if (
      (far < 0.3 && !over && this.kick.high < 0.5) ||
      far - by > (h.far ?? R.far + this.kick.long)
    )
      return false;
    INV.copy(m.root).conjugate();
    if (h.low) {
      // Low over the ground, against the shin that is nearer.
      this.shin(foe, to).sub(m.at);
      dir.set(to.x, 0, to.z);
      if (dir.length() < 0.3) return false;
      to.addScaledVector(dir.normalize(), -R.shin).applyQuaternion(INV);
      dir.applyQuaternion(INV);
      return true;
    }
    // As high up on him as the clip says when both stand. If he is higher up it
    // is a leg that is hit, and if he is lower down the head.
    this.spine(foe, A4, A5, A6);
    A6.sub(A5);
    A5.sub(A4);
    const k = this.kick,
      up = ((h.up ?? R.up) - STAND) / NECK,
      long = A5.lengthSq() * R.high,
      // How high it gets by itself, and as far as the body goes up or down for it.
      own = this.mark(k.mark, A1).applyQuaternion(m.root).y + m.at.y,
      y = clamp(A4.y + A5.y * up, own + k.low, own + k.high),
      // Whoever is hit folds up in the same picture. The blow stays at the place
      // on him that it was aimed at.
      t =
        this.a.landed && k.on && !k.n && k.who === foe
          ? k.spot
          : clamp(
              (long * up - A5.y * (A4.y - y)) / (A5.y * A5.y + long),
              // An elbow has nothing to go to below his hips but the air.
              m.air && k.ways[0].limb > 3 ? 0 : min(up, -1),
              max(up, HEAD),
            );
    k.spot = t;
    to.copy(A5)
      .multiplyScalar(min(t, 1))
      .addScaledVector(A6, max(0, t - 1) / (HEAD - 1))
      .add(A4)
      .sub(m.at);
    dir.set(to.x, 0, to.z);
    if (dir.length() < 0.3) dir.set(foe.rx - m.at.x, 0, foe.rz - m.at.z);
    if (dir.length() < 0.3) dir.set(0, 0, 1).applyQuaternion(m.root).setY(0);
    dir.normalize();
    // On his skin, that is.
    const w = smooth((t - 0.85) / 0.3);
    A5.setLength(1 - w).addScaledVector(A6.normalize(), w);
    // From below on his belly, or whatever he turns to the ground; from above on
    // his shoulder. Whoever hides behind his forearms is hit on them.
    A1.copy(dir);
    if (k.high > 0.5 && (over || !m.air)) A1.multiplyScalar(0.4).setY(0.92);
    else if (over) A1.setY(-0.8).normalize();
    to.addScaledVector(
      across(A1, A5, A4),
      -R.skin - (foe.guard || foe.parry > 0 ? R.shield : 0),
    );
    dir.applyQuaternion(INV);
    to.applyQuaternion(INV).addScaledVector(
      A1.set(dir.z, 0, -dir.x),
      h.side || 0,
    );
    return true;
  }
  // A place in the body that `foresee` found, in one that leans as this one does
  // and is turned to whom it hits.
  mark(at, to) {
    const { limb } = this.kick.ways[0];
    return this.body.leant(
      A3.copy(at).applyAxisAngle(AY, this.kick.to),
      this.motion,
      to,
      limb > 1 && limb < 4,
    );
  }
  // A hand above the ankle of the leg that is nearer, if he stands on it.
  shin(foe, to) {
    const { root, limbs } = foe,
      { at } = this.motion;
    if (!root || !limbs) return to.set(foe.rx, foe.ry + 0.2, foe.rz);
    const by = root.userData.place || root.position;
    let least = 99;
    for (const l of limbs) {
      l.foot.getWorldPosition(A4);
      l.knee.getWorldPosition(A5);
      A4.lerp(A5, 0.12).sub(by);
      A4.x += foe.rx;
      A4.y += foe.ry;
      A4.z += foe.rz;
      const far =
        dist(A4.x - at.x, A4.z - at.z) + 2 * max(0, A4.y - foe.ry - 0.35);
      if (far < least) ((least = far), to.copy(A4));
    }
    return to;
  }
  // Somebody's hips, neck and head in the pose he was last drawn in, there where
  // he is by now.
  spine(foe, low, high, top) {
    const { root, hips, chest, head } = foe;
    low.set(foe.rx, foe.ry, foe.rz);
    top.set(0, NECK * (HEAD - 1), 0.02);
    if (!root || !head) {
      high.copy(low).y += STAND + NECK;
      low.y += STAND;
      top.add(high);
      return;
    }
    low.sub(root.userData.place || root.position).add(root.position);
    high.copy(head.position);
    top.applyQuaternion(head.quaternion).add(high);
    inChest(foe, high).add(low);
    inChest(foe, top).add(low);
    low.add(A3.copy(hips.position).applyQuaternion(root.quaternion));
  }
  // Where the fist, skate or weapon is that lands now, in the world, for the
  // effects. False if nobody was aimed at.
  lands(to) {
    const k = this.kick;
    if (!k.hit || !k.on) return false;
    this.tip(k.ways[0].limb, to);
    return true;
  }
  // The same for `limb`, whoever is there: 0 and 1 are the fists, 2 and 3 the
  // skates, 9 is the shoulder or elbow of a blow with the whole body.
  tip(limb, to) {
    const k = this.kick,
      b = this.body,
      m = this.motion;
    if (limb > 3) this.mark(k.mark, to);
    else if (limb > 1) to.copy(b.legs[limb - 2].c);
    else {
      const l = b.arms[limb];
      to.copy(l.w).sub(l.e).setLength(b.fist).add(l.w);
      if (k.long) to.addScaledVector(b.shaft(this.drawn, A1), k.long - k.slid);
    }
    return to.applyQuaternion(m.root).add(m.at);
  }
  // Moves `to`, a place in the world, to the nearest one on the skin of this
  // body as it was drawn last.
  touch(to) {
    const b = this.body,
      m = this.motion;
    to.sub(m.at).applyQuaternion(INV.copy(m.root).conjugate());
    let least = 9;
    const nearest = (from, end) => {
      A2.copy(end).sub(from);
      const t = A1.copy(to).sub(from).dot(A2) / max(1e-6, A2.lengthSq());
      A2.multiplyScalar(clamp(t, 0, 1)).add(from);
      const far = A2.distanceTo(to);
      if (far < least) ((least = far), A3.copy(A2));
    };
    const all = () => {
      A4.copy(b.neck).applyQuaternion(b.qc).add(b.chest).add(b.p);
      nearest(b.p, A4);
      nearest(
        A4,
        A5.set(0, 0.2 * b.size, 0)
          .applyQuaternion(b.qn)
          .add(A4),
      );
      for (const l of b.legs) (nearest(l.h, l.k), nearest(l.k, l.c));
    };
    all();
    A1.copy(to).applyQuaternion(m.root);
    A2.copy(A3).applyQuaternion(m.root);
    if (least > R.loose && A1.y - A2.y > R.sag) {
      // What has not got as far as him shows on him as high up as it is, and not
      // lower down on the knee that he holds out to it.
      to.copy(A1);
      A1.copy(b.p).applyQuaternion(m.root);
      A2.copy(to).sub(A1).setY(0).clampLength(0, 0.2);
      to.set(A1.x + A2.x, to.y, A1.z + A2.z).applyQuaternion(INV);
      least = 9;
      all();
    }
    return to
      .sub(A3)
      .clampLength(0, 0.16)
      .add(A3)
      .applyQuaternion(m.root)
      .add(m.at);
  }
  // The two arms: hands go where the pose wants them, or on to the target, and
  // a weapon is held so that it points where the pose says. `from`: where the
  // shoulders really are, if they are elsewhere (retarget.js).
  grasp(from) {
    const b = this.body,
      o = this.drawn,
      m = this.motion,
      { ways, near, gone } = this.kick,
      kind = held(this.a),
      armed = !this.a.shot.live && HANDLE[kind];
    // A hand whose weapon is gone turns home, and not all at once.
    if (armed) ((this.clutch = clamp(o[C.tw], 0, 1)), (this.handle = armed));
    else if (!from)
      this.clutch = m.snap ? 0 : max(0, this.clutch - this.dt / 0.12);
    const tool = this.clutch,
      long = armed ? END[kind].length() : 0;
    if (!from)
      this.shy = m.snap
        ? +!this.a.move
        : clamp(this.shy + this.dt / (this.a.move ? -0.06 : 0.16), 0, 1);
    if (tool && armed) this.grips();
    if (tool) b.shaft(o, SHAFT);
    // Once its blow has landed an arm is like any other.
    const past = this.kick.set && this.mt - this.kick.at > 0.045;
    for (let i = 0; i < 2; i++) {
      b.grab(i, A1, 0, from ? from[i] : null);
      const w = clamp(o[i ? C.lhw : C.rhw], 0, 1);
      b.arms[i].lands = 0;
      b.arms[i].hits = false;
      b.arms[i].tied = false;
      for (let n = 0; n < 2; n++)
        if (ways[n].limb === i || (ways[n].both && ways[n].limb < 2)) {
          b.arms[i].hits ||= !!this.a.move && (n ? ways[n].w > 0 : !past);
          b.arms[i].lands = max(
            b.arms[i].lands,
            ways[n].w,
            n ? 0 : near * gone,
          );
        }
      // A weapon points where the pose says, also in a hand that is only where
      // its arm has it.
      if (w > 0 || (!i && tool)) {
        const to = b.place(i, o, m, A3).add(b.moved);
        // What is still missing is up to the arm.
        for (let n = 0; n < 2; n++) {
          const q = ways[n];
          if (q.w && (q.limb === i || (q.both && q.limb < 2)))
            to.addScaledVector(A2.copy(q.miss).sub(b.moved), q.w);
        }
        // The forearm that beats a blow aside is there when that lands.
        b.arms[1].free = i > 0 && Reactions.reaches(to, m);
        if (!i && tool) {
          this.wield(0, to, tool, w);
          // Not through his own neck, unless he strikes: that way is his own.
          if (armed && b.past(b.arms[0].w, SHAFT, long, this.shy))
            this.wield(0, to, tool, w);
          for (let n = 0; n < 4 && armed && this.sunk(); n++)
            this.wield(0, to, tool, w);
        } else this.put(i, to, w);
      }
      for (let n = 0; n < 2; n++) {
        const q = ways[n],
          l = b.arms[i];
        if (!q.stop || !(q.limb === i || (q.both && q.limb < 2))) continue;
        A3.copy(l.w).sub(l.e).setLength(b.fist).add(l.w);
        if (halt(A3, q)) this.put(i, A3, 1);
      }
      const dt = from ? null : m.snap ? -1 : this.dt;
      this.brace(i, i || !tool, dt);
      if (!i) b.settle(0, tool > 0, dt, m.touch);
      const both = i && tool && o[C.two] > 0;
      if (both) {
        // On the same shaft, below the other hand.
        const l = b.arms[0];
        A3.copy(this.hilt[0].at)
          .applyQuaternion(l.qw)
          .add(l.w)
          .addScaledVector(SHAFT, -this.handle);
        const two = clamp(o[C.two], 0, 1) * (armed ? 1 : tool);
        b.arms[1].tied = two > 0.99;
        this.wield(1, A3, two, two);
      }
      const holds = both || (!i && tool > 0);
      if (i) b.settle(1, holds, dt, m.touch);
      b.clear(i, m, holds, dt);
    }
  }
  // Whoever is thrown at a wall has his hand on it first, flat. The arm gives as
  // the shoulder comes after it, and is stretched as he pushes himself off.
  brace(i, free, dt) {
    const { a, body: b, motion: m } = this,
      { room } = m,
      l = b.arms[i],
      R = ANIM.room,
      full = b.upper[i] + b.fore[i],
      busy = !free || l.hits || a.stun > 0 || a.down > 0 || !a.hp || a.guard,
      on = room.rests(l.s, i ? 1 : -1, b.qc, m);
    // A hand that has something else to do leaves the wall quickly, but not at once.
    if (dt !== null)
      l.rests =
        dt < 0
          ? 0
          : clamp(
              busy ? 0 : on,
              l.rests - dt / (busy ? R.takes : R.lets),
              l.rests + dt / R.takes,
            );
    const w = (l.flat = smooth(l.rests));
    if (w < 1e-3) return;
    // Where the wall ends, or he turns away from it, the hand is let go from
    // where it was last, and just as softly.
    if (on) {
      // As long as it does not get there the arm is not quite stretched.
      l.stay.copy(room.spot).sub(l.s);
      l.stay.setLength(min(l.stay.length(), full * 0.94));
      // The palm on it, the fingers up.
      A1.copy(room.off).multiplyScalar(i ? 1 : -1);
      A2.copy(room.up).negate();
      basis(l.palm, A1, A2, A3.crossVectors(A1, A2));
    }
    A2.copy(l.s).add(l.stay);
    b.room(i, A2);
    WAS.copy(l.w);
    b.grab(i, b.part(i, WAS, A2, w), 1, null);
    l.qw.slerp(l.palm, w);
  }
  // Whether the far end of a weapon is in the ground, or in the wall that is
  // ridden. Then its shaft is raised by as much. Beside a wall it is turned until
  // it lies along it.
  sunk() {
    const m = this.motion,
      b = this.body,
      l = b.arms[0];
    A4.copy(END[held(this.a)]).applyQuaternion(l.qw);
    const long = A4.length(),
      off = m.room.clear(A5.copy(l.w).add(A4), ANIM.room.tool, 0.05, m) > 0.004;
    if (off) SHAFT.addScaledVector(m.room.out, 1 / long).normalize();
    if (m.mode === "grind") return off;
    const low = b.above(A5, m) - 0.01;
    if (low >= 0) return off;
    A4.set(0, 1, 0);
    if (m.mode !== "wall") A4.applyQuaternion(Q1.copy(m.root).conjugate());
    SHAFT.addScaledVector(A4, -low / long).normalize();
    return true;
  }
  // Sends the knuckles of hand `i` to `to`.
  put(i, to, w) {
    const b = this.body,
      l = b.arms[i];
    WAS.copy(l.w);
    for (let n = 0; n < 2; n++) {
      A2.copy(to).sub(n ? l.e : l.s);
      A2.multiplyScalar(-b.fist / max(0.05, A2.length())).add(to);
      b.room(i, A2);
      b.grab(i, b.part(i, WAS, A2, w), 1, null);
    }
  }
  // How a weapon lies in the hands of the procedural skeleton (loot.js).
  grips() {
    const { move } = this.a;
    this.hilt[0].lean[0] =
      (move && move.gear ? 2.7 : held(this.a) === "BAT" ? 2.5 : 1.75) - PI / 2;
    this.hilt[1].lean[0] = 1.13;
  }
  // Holds the shaft in hand `i` so that it points along SHAFT, with the grip at
  // `to`. The forearm turns over until the shaft lies in the plane of thumb and
  // forearm, as fast as forearms do; what is missing meanwhile is up to the
  // wrist, so that the weapon never leaves its path. `w`: how much, `arm`: how
  // much of the way the hand goes there.
  wield(i, to, w, arm) {
    const b = this.body,
      l = b.arms[i],
      g = this.hilt[i];
    g.on = true;
    WAS.copy(l.w);
    BENT.copy(l.qe).conjugate().multiply(l.qw);
    for (let n = 0; n < 3; n++) {
      this.twist(g, l);
      byX(byY(Q1.copy(l.qe), g.now, 0), g.now, 2);
      byX(Q1, g.lean, 0);
      A1.set(0, 0, 1).applyQuaternion(Q1);
      byX(Q1, g.lean, 0, -1);
      Q1.premultiply(Q2.setFromUnitVectors(A1, SHAFT));
      l.qw.copy(l.qe).multiply(BENT).slerp(Q1, w);
      if (n === 2) return;
      A2.copy(g.at).applyQuaternion(l.qw).negate().add(to);
      b.room(i, A2);
      b.grab(i, b.part(i, WAS, A2, arm), 1, null);
    }
  }
  // How far the forearm has turned over for that, `now[0]`, and how far the
  // wrist is bent, `now[2]`.
  twist(g, l) {
    const { now, last } = g,
      // A hand that was not on it takes it the way that is easiest there.
      snap = this.motion.snap || g.off,
      was = last[4];
    A1.copy(SHAFT).applyQuaternion(Q1.copy(l.qe).conjugate());
    const { x, y, z } = A1,
      flat = sqrt(x * x + z * z),
      up = atan2(-y, flat),
      // Two ways to hold the same line: the hand turned over by half a turn.
      // It stays with the one it goes to until the other is much easier.
      p = was + wrap(atan2(x, z) - was),
      same = abs(p - was) <= PI / 2;
    WAYS[0] = same ? p : p - PI * sign(p - was);
    WAYS[1] = same ? up : PI - up;
    WAYS[2] = WAYS[0] - PI * (sign(WAYS[0]) || 1);
    WAYS[3] = same ? PI - up : up;
    const ease = this.strain(g, 0) - this.strain(g, 2),
      want = WAYS[ease > (snap ? 0 : R.over) ? 2 : 0],
      // Along the forearm any turn will do, and the right one is hard to tell.
      far = lerp(last[0], want, smooth((flat - 0.1) / 0.5));
    now.set(last);
    now[4] = want;
    if (snap) ((now[0] = want), (now[1] = 0));
    else spring(now, 0, far, R.turn, 1, this.dt);
    // While the hand turns over, the wrist bends for a forearm that has only
    // come so far, and the short way there, also past the far side of the hand.
    const bend = atan2(-y, x * sin(now[0]) + z * cos(now[0])) - g.lean[0],
      lean = last[2] + wrap(bend - last[2]);
    if (snap) ((now[2] = lean), (now[3] = 0));
    else spring(now, 2, lean, R.turn, 1, this.dt);
  }
  // How awkward it is to hold a shaft like that: turning the forearm round
  // further than it goes, or bending the wrist too far.
  strain(g, i) {
    const turn = WAYS[i],
      up = WAYS[i + 1] - g.lean[0] - 0.25;
    return (
      abs(turn - g.last[0]) * 0.2 +
      max(0, abs(turn) - 1.75) * 3 +
      max(0, abs(up) - 0.75) * 2
    );
  }

  // ------------------------------------------------------------- the skeleton
  write() {
    const { root, hips, chest, head, limbs } = this.a,
      b = this.body,
      m = this.motion,
      wall = m.s[12] * R.wall;
    root.quaternion.copy(m.root);
    root.position.copy(m.at);
    // The game keeps a skater half a body's width off a wall; the wheels stand
    // on it.
    root.position.x -= m.wx * wall;
    root.position.z -= m.wz * wall;
    hips.position.copy(b.p);
    hips.quaternion.copy(b.qh);
    Q2.copy(b.qh).conjugate();
    chest.position.copy(b.chest).applyQuaternion(Q2);
    chest.quaternion.copy(Q2).multiply(b.qc);
    head.quaternion.copy(b.qc).conjugate().multiply(b.qn);
    for (let i = 0; i < 2; i++) {
      const l = limbs[i],
        g = b.legs[i];
      l.leg.quaternion.copy(b.qh).conjugate().multiply(g.qt);
      l.knee.quaternion.copy(g.qt).conjugate().multiply(g.qs);
      l.foot.quaternion.copy(g.qs).conjugate().multiply(g.qf);
      this.bend(i);
    }
  }
  bend(i) {
    const l = this.a.limbs[i],
      g = this.body.arms[i];
    l.arm.position.copy(this.body.shoulder[i]).add(this.body.push[i]);
    l.arm.quaternion.copy(this.body.qc).conjugate().multiply(g.qa);
    l.elbow.quaternion.copy(g.qa).conjugate().multiply(g.qe);
    l.hand.quaternion.copy(g.qe).conjugate().multiply(g.qw);
  }
}
// Weapons with a shaft for two hands, and how far apart those are on it.
const HANDLE = { BAT: 0.11, STICK: 0.26 };
// Their far ends, from the wrist, as the right hand has them.
const END = {
  BAT: new T.Vector3(0.1, -0.93, 0.73),
  STICK: new T.Vector3(0.09, -1.34, 0.7),
};
