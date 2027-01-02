// What a skater's body feels: where it really goes, how hard it is pushed and
// how soon it lands, read from the simulation and from nothing else. All of it
// belongs to the drawing; the simulation never sees it.
import * as T from "three";
import { ANIM, AIR, DODGE } from "../core/config.js";
import { groundAt, floorAt, heightOn } from "../core/world.js";
import { along, FOUND } from "./ground.js";
import { spring } from "./springs.js";
import { far as dist } from "./turns.js";
import { Room } from "./room.js";
import {
  sin,
  cos,
  abs,
  min,
  max,
  exp,
  sqrt,
  atan2,
  floor,
  ceil,
  clamp,
  lerp,
  smooth,
  wrap,
} from "../core/math.js";

export const STEP = 1 / 60; // seconds the simulation moves at a time
const UP = new T.Vector3(),
  FWD = new T.Vector3(),
  HEART = new T.Vector3(),
  SIDE = new T.Vector3(),
  M = new T.Matrix4(),
  WANT = new T.Quaternion(),
  Q = new T.Quaternion(),
  PAIR = new Float64Array(4);

// Turns `q`, which is turning at `v` (radians a second about the world's
// axes), towards `want`: a critically damped spring for a rotation. Returns
// how far there was to go.
export function turnTo(q, v, want, w, dt) {
  Q.copy(want).conjugate().premultiply(q);
  const s = Q.w < 0 ? -1 : 1,
    n = dist(Q.x, Q.y, Q.z),
    a = 2 * atan2(n, Q.w * s),
    k = n > 1e-9 ? (a * s) / n : 2 * s,
    e = exp(-w * dt);
  let x = Q.x * k,
    y = Q.y * k,
    z = Q.z * k;
  const p = v[0] + w * x,
    r = v[1] + w * y,
    t = v[2] + w * z;
  x = (x + p * dt) * e;
  y = (y + r * dt) * e;
  z = (z + t * dt) * e;
  v[0] = (v[0] - w * p * dt) * e;
  v[1] = (v[1] - w * r * dt) * e;
  v[2] = (v[2] - w * t * dt) * e;
  const left = dist(x, y, z),
    h = left > 1e-9 ? sin(left / 2) / left : 0.5;
  q.set(x * h, y * h, z * h, cos(left / 2)).multiply(want);
  return a;
}

export class Motion {
  constructor(a) {
    this.a = a;
    this.build = ANIM.build[a.body] || ANIM.build[3];
    // The frame the body stands in: +y away from what it skates on, +z ahead.
    this.root = new T.Quaternion();
    this.spin = new Float64Array(3);
    this.left = 0; // radians it still has to turn
    this.sim = new T.Vector3(); // where the game has the skater
    this.at = new T.Vector3(); // and where the skates are drawn, see `lean`
    this.line = new T.Vector3(); // the same without what a blow adds to it
    this.v = new T.Vector3(); // how the game moves it, metres a second
    // The same as it is seen, without the steps the game goes in; and the way
    // the body faces, by the game and as it is drawn.
    this.go = new T.Vector3();
    this.heading = this.face = 0;
    this.stepped = true; // the game has moved since the last frame
    this.part = 1; // how much of its last step is drawn, 0 to 1
    // How fast it went up before that step and after it, and where it faced.
    this.step = new Float64Array(4);
    this.axis = new T.Vector3(0, 1, 0); // the long axis of the body, leaning
    this.still = new T.Vector3(0, 1, 0); // and if nothing pushed it
    this.share = 1; // how much of a push it answers
    this.tilted = false; // on a slope
    this.flat = false; // on a wall or a rail: there is no ground to look for
    this.railed = 0; // 1 on a rail
    // Springs, each a value and its speed:
    //   0 how far the hips have sunk        2, 4 lean of the hips, x and z
    //   6, 8 the same for the chest        10 whether the legs are at work
    //   12 how much it is on a wall     14, 16 the lean, late: see `lean`
    //   18 the speed it skates for: hard work at low speed looks like speed
    //   20 how much it is getting away from a stand
    //   22 how much it skates in crossovers, in a bend that goes on and on
    //   24 how much it skates for a boost
    //   26, 28 the way off the wall it is on, x and z
    this.s = new Float64Array(30);
    // How far the drawing is behind the game, each with its speed, and the speed
    // the game had.
    this.slack = new Float64Array(6);
    this.lift = new Float64Array(2); // and how far above it
    this.stiff = this.rises = ANIM.legs.soft; // of the knees: now, and coming up
    this.falls = false; // they are still going down in a landing
    this.ready = this.snap = false;
    this.fx = this.fz = 0; // speed as it is felt, a little late
    this.ax = this.az = 0; // acceleration, metres a second squared
    this.mode = ""; // what it is seen to do: the simulation's word for it
    this.late = 0; // seconds that is behind by
    this.phase = 0; // something of the simulation's that changes with each step
    this.since = 0; // seconds drawn since then
    this.wait = 0;
    this.rate = 1; // below 1 in slow motion
    this.ahead = 0; // seconds the drawing is past the last step
    this.back = 0; // seconds to look back, see `Animator.compose`
    this.time = 0;
    this.round = 0; // the stride's own clock, in rounds of two pushes
    this.pace = 0; // rounds a second
    this.airT = this.landT = 9; // seconds since it left the ground, and came down
    this.impact = 0; // how hard it came down, metres a second
    this.rose = 0; // how fast it went up when it left the ground
    this.lead = 1; // the leg that is ahead in the air: 1 left, -1 right
    this.air = 0; // 1 off the ground
    this.down = false; // knocked out, and on the ground
    this.reach = 0; // seconds until the skates are down again
    this.rising = 0; // how fast it went up in the last picture
    this.along = 0; // it rides along the wall (1) and not straight up (0)
    this.soon = 0; // as the body has it, which is not taken by surprise at once
    this.high = 0; // metres until then
    this.hard = 0; // and how hard they will land
    this.speed = 0;
    this.thrust = 0; // acceleration ahead, along the way it goes
    this.side = 0; // how far the body leans to its left, as a slope
    this.boosted = false;
    this.boostT = 9; // seconds since the boost was lit
    this.unlit = 9; // seconds since it last burned
    this.flip = 0; // what the simulation's flip clock said last
    this.flipMax = 0.6; // and what it started from
    this.turn = 0;
    this.bend = 0; // `side` in the last frame
    this.bentT = 0; // seconds it has been leaning to that side
    this.yaw = 0; // the way it faced in the last frame
    this.swung = 0; // how far that has just gone round
    this.sharp = 0; // how far the last sudden turn went, to the left
    this.sharpT = 9; // seconds since
    this.hurtT = 0; // seconds since the last hit, or what came of it
    this.repelled = false; // that was its own blow, beaten aside
    // A shove by a blow that was blocked: seconds since, and which way it went,
    // to the left and ahead.
    this.shoveT = 9;
    this.shoveX = this.shoveZ = 0;
    // How a body tumbles that was knocked into the air, see reactions.js.
    this.fall = {
      on: false,
      p: 0,
      v: 0,
      r: 0,
      w: 0,
      to: 0,
      front: -1,
      side: -1,
      far: 0,
    };
    // Where the weight is in the air, against where it is when standing up:
    // a body that will land on its back has to be lower by then.
    this.middle = 1;
    this.fell = 0; // metres it came down since the last frame
    // What it is drawn on: a ramp, a roof, or null for the arena's floor; whether
    // it is on the ground, and was in the last frame; and how much higher that is
    // there than where the game has it. See `level`.
    this.floor = null;
    this.stood = this.stands = false;
    this.up = 0;
    this.erect = 1; // 0: his frame lies on its side, as on a wall
    this.none = { top: 0 }; // where there is no arena: the figure in the menu
    // The rail it was on in the last frame, how far beside that it was when it came
    // from another one, and how high it is on its way over.
    this.over = "";
    this.rail = null;
    this.gap = this.hop = 0;
    this.shift = new T.Vector3();
    // It flies on from where it was when the skates left the ground, however far
    // the body leant: `heart` is where it is from there, in the world, `float`
    // how fast that changes, `off` the same place in the skater's frame and
    // `com` where the body was drawn (see Body.com).
    this.heart = new T.Vector3(0, 1, 0);
    this.float = new T.Vector3();
    this.off = new T.Vector3(0, 1, 0);
    this.com = null;
    this.touch = false; // the skates have just come down
    this.wall = 1; // the side the wall is on: 1 left, -1 right
    this.wx = this.wz = 0; // the way off the wall that it is on, one metre long
    this.wy = 0.55; // how much the body is up on it
    this.room = new Room(); // walls close by
  }
  // How far the hips have sunk into the knees, metres.
  get sink() {
    return this.s[0];
  }
  // How much the legs are at work: 1 pushing, 0 letting it roll.
  get drive() {
    return clamp(this.s[10], 0, 1);
  }
  // The speed a skater looks as if it had, and 1 in the first pushes.
  get effort() {
    return this.s[18];
  }
  get start() {
    return clamp(this.s[20], 0, 1);
  }
  get crossing() {
    return clamp(this.s[22], 0, 1);
  }
  get surge() {
    return clamp(this.s[24], 0, 1);
  }
  // Where the stride is, 0 to 1. In the first half the right leg pushes.
  get stride() {
    const r = this.round - this.back * this.pace;
    return r - floor(r);
  }
  // Seconds since a timer of the simulation, which counts down, was set.
  past(from, left) {
    return max(0, from - left + this.ahead - this.back);
  }
  // `ahead`: how far the screen is into the next step, 0 to 1, if known.
  // `still`: the picture will be held, for somebody has been hit.
  update(dt, x, y, z, time, ahead, still) {
    const a = this.a,
      s = this.s,
      far = dist(x - this.sim.x, y - this.sim.y, z - this.sim.z),
      was = this.mode,
      rose = this.v.y,
      { x: px, z: pz } = this.v,
      // The screen may be behind the simulation by most of a step: it has landed
      // when the skates that are drawn have.
      late =
        was === "air" &&
        a.mode === "ground" &&
        this.late < STEP &&
        y > groundAt(x, z, y) + 0.03,
      on = a.mode !== "air" && !late,
      out = !a.hp && a.ko > 0,
      // Put somewhere else, or drawn for the first time: take the pose at once.
      snap = (this.snap =
        !this.ready || dt >= 0.5 || far > 3 + this.v.length() * dt * 2);
    this.late = late ? this.late + dt : 0;
    this.moves();
    // One who is hit in this very step has got a push out of it already. In the
    // picture of the blow he is still where it met him.
    const met = still && a.stun > 0;
    this.trail(snap ? 0 : dt, x, z, px, pz, met);
    // It takes hold of a rail or a wall from some way off.
    if (snap) this.lift.fill(0);
    else {
      if (dt && on && a.mode !== "ground") {
        const up = (y - this.sim.y) / dt,
          more =
            up -
            clamp(
              up,
              1.1 * min(0, rose, this.v.y),
              1.1 * max(0, rose, this.v.y),
            );
        if (abs(more) > ANIM.trail.jump) this.lift[0] -= more * dt;
      }
      if (!met) spring(this.lift, 0, 0, ANIM.trail.onto, 1, dt);
      else this.lift[0] += this.sim.y - y + min(0, rose) * dt;
    }
    this.fell = this.sim.y - y;
    HEART.copy(this.com || UP.set(0, this.middle, 0)).applyQuaternion(
      this.root,
    );
    this.sim.set(x, y, z);
    this.at.copy(this.sim);
    this.time = time;
    this.back = 0;
    this.clock(snap ? 0 : dt, ahead);
    this.velocity();
    this.room.look(this.sim, this.go);
    if (late) this.v.y = this.go.y = rose;
    if (snap) {
      // Whatever it did before is forgotten.
      dt = 0;
      s.fill(0);
      this.spin.fill(0);
      this.fx = this.v.x;
      this.fz = this.v.z;
      this.airT = this.landT = this.boostT = this.sharpT = this.shoveT = 9;
      this.unlit = 9;
      this.round = this.impact = this.hurtT = this.bentT = 0;
      this.yaw = a.yaw;
      this.swung = 0;
      this.lead = 1;
      this.boosted = !!a.boosting;
      this.fall.on = this.down = this.falls = false;
    }
    // The acceleration comes from a speed that trails the one that is drawn: it
    // is smooth, and still adds up to every change there was.
    const felt = ANIM.lean.felt,
      k = 1 - exp(-felt * dt),
      vx = this.v.x + this.slack[1],
      vz = this.v.z + this.slack[3];
    this.ax = (vx - this.fx) * felt;
    this.az = (vz - this.fz) * felt;
    this.fx += (vx - this.fx) * k;
    this.fz += (vz - this.fz) * k;
    this.airT += dt;
    this.landT += dt;
    this.boostT += dt;
    this.unlit += dt;
    // Who holds it on with nothing left gets a spark of it every few steps.
    if (a.boosting && !this.boosted && this.unlit > 0.3) {
      // It starts with a push of the leg whose turn is next.
      this.boostT = 0;
      this.round = ceil(this.round * 2 - 0.3) / 2;
    }
    this.boosted = !!a.boosting;
    if (a.boosting) this.unlit = 0;
    // A blow that the guard has caught begins in this picture, see `clash` in
    // reactions.js. Where nobody says so, the push of it does.
    this.shoveT = this.shoveT < 0 ? 0 : this.shoveT + dt;
    if (a.guard && !a.stun && !snap && this.shoveT > 0.15) {
      const jx = this.v.x - px,
        jz = this.v.z - pz,
        j = dist(jx, jz);
      if (j > 3) {
        const c = cos(a.yaw),
          n = sin(a.yaw);
        this.shoveT = 0;
        this.shoveX = (jx * c - jz * n) / j;
        this.shoveZ = (jx * n + jz * c) / j;
      }
    }
    // How far the way it faces has just gone round.
    this.swung =
      (this.swung + wrap(a.yaw - this.yaw)) * exp(-ANIM.turn.felt * dt);
    this.yaw = a.yaw;
    this.sharpT += dt;
    if (abs(this.swung) > ANIM.turn.sharp && a.mode === "ground" && !a.move) {
      if (this.sharpT > 0.3) this.sharpT = this.sharp = 0;
      if (this.sharpT < 0.12 && abs(this.swung) > abs(this.sharp))
        this.sharp = this.swung;
    }
    if (a.flip > this.flip + 1e-3) this.flipMax = a.flip;
    this.flip = a.flip || 0;
    // Knocked out, it flies on until it meets the ground, and stays there.
    this.down =
      out && (this.down || (this.v.y < 0 && y < groundAt(x, z, y) + 0.05));
    // A wall is met with the side of the body first; the skates follow.
    this.touch = !snap && on && was === "air" && a.mode !== "wall";
    if (this.touch) {
      this.landT = 0;
      this.impact = max(0, this.v.y - rose);
      // The front leg makes the next push, from the bottom of the landing.
      this.round = this.lead > 0 ? 0.3 : 0.8;
    }
    // It may jump in the very step it lands, too.
    const off = !on && (was !== "air" || this.v.y > max(rose, 0) + 3);
    if (off) {
      this.airT = snap ? 9 : 0;
      this.rose = this.v.y;
      // The leg that pushed last trails.
      this.lead = this.speed > 1.5 && this.stride > 0.5 ? -1 : 1;
    }
    const rail = a.mode === "grind";
    this.railed =
      rail && (snap || was === "air")
        ? 1
        : clamp(this.railed + (rail ? 10 : -10) * dt, 0, 1);
    const flew = this.air > 0;
    this.knees(dt, on, was, snap ? 0 : this.v.y - rose);
    this.mode = on ? a.mode : "air";
    this.landing(on, dt);
    this.soon =
      snap || on || off
        ? this.reach
        : lerp(max(0, this.soon - dt), this.reach, 1 - exp(-20 * dt));
    const along = smooth((abs(a.wt) - 3) / 3);
    this.along +=
      (along - this.along) * (was === "wall" ? 1 - exp(-14 * dt) : 1);
    this.weight(dt, on, snap);
    this.surface(dt, snap);
    this.fly(dt, on, flew);
    this.lean(dt, on, snap);
    this.strokes(dt, on);
    this.ready = true;
  }
  // The game may give a skater another speed at once. What is drawn carries on
  // as it was and has caught up after a moment.
  trail(dt, x, z, px, pz, met) {
    const k = this.slack,
      a = this.a,
      T = ANIM.trail;
    if (this.snap) return void (k.fill(0), (this.hop = this.gap = 0));
    if (!dt) return;
    let vx = (x - this.sim.x) / dt,
      vz = (z - this.sim.z) / dt;
    // Between the speed it had and the speed it has, or slower than that: this
    // is how it may have moved.
    const dx = this.v.x - px,
      dz = this.v.z - pz,
      t = clamp(
        ((vx - px) * dx + (vz - pz) * dz) / (dx * dx + dz * dz + 1e-6),
        0,
        1,
      ),
      cx = px + dx * t,
      cz = pz + dz * t,
      s = clamp((vx * cx + vz * cz) / (cx * cx + cz * cz + 1e-6), 0, 1.1),
      ex = cx * s - vx,
      ez = cz * s - vz;
    if (dist(ex, ez) > T.jump) {
      // It was put there: on a rail, against a wall, off somebody's toes.
      k[0] += ex * dt;
      k[2] += ez * dt;
      vx += ex;
      vz += ez;
    }
    k[1] += k[4] - vx;
    k[3] += k[5] - vz;
    k[4] = vx;
    k[5] = vz;
    const mv = a.move,
      w = met
        ? 1
        : a.stun > 0
          ? T.hit
          : mv && a.mt < mv.w
            ? clamp(T.blow / max(0.03, mv.w - a.mt), T.w, T.hit)
            : a.dodgeT > 0
              ? T.dodge
              : T.w;
    this.hop = 0;
    if (a.mode === "wall") this.across(a.wnx, a.wnz, w, dt);
    else if (a.mode === "grind" && a.rail) {
      const off = abs(this.across(a.rail.dz, -a.rail.dx, w, dt));
      // The game links a rail to the next one across a gap. He hops over that.
      if (this.rail !== a.rail) this.gap = this.mode === "air" ? -1 : 0;
      if (this.gap >= 0) this.gap = off < 0.02 ? 0 : max(this.gap, off);
      if (this.gap > T.gap) {
        const u = off / this.gap;
        this.hop = 4 * u * (1 - u) * min(T.hop, this.gap / 5);
      }
    } else {
      spring(k, 0, 0, w, 1, dt);
      spring(k, 2, 0, w, 1, dt);
    }
  }
  // The same on a wall that faces that way, or on a rail that runs across it:
  // it is there soon, and never inside the wall. Returns how far it is from that.
  across(x, z, w, dt) {
    const k = this.slack,
      n = sqrt(x * x + z * z) || 1;
    x /= n;
    z /= n;
    PAIR[0] = k[0] * x + k[2] * z;
    PAIR[1] = k[1] * x + k[3] * z;
    PAIR[2] = k[2] * x - k[0] * z;
    PAIR[3] = k[3] * x - k[1] * z;
    spring(PAIR, 0, 0, ANIM.trail.onto, 1, dt);
    spring(PAIR, 2, 0, w, 1, dt);
    if (this.a.mode === "wall" && PAIR[0] < 0) PAIR[0] = PAIR[1] = 0;
    k[0] = PAIR[0] * x - PAIR[2] * z;
    k[1] = PAIR[1] * x - PAIR[3] * z;
    k[2] = PAIR[0] * z + PAIR[2] * x;
    k[3] = PAIR[1] * z + PAIR[3] * x;
    return PAIR[0];
  }
  // The simulation moves 60 times a second and the screen draws when it can:
  // this is how far the drawing is past the last step. Timers read with it run
  // smoothly at any frame rate and in slow motion.
  clock(dt, ahead) {
    const a = this.a,
      // Something or other changes with every step.
      now = (a.phase || 0) + (a.mt || 0) + (a.stun || 0) + (a.vy || 0);
    this.stepped = now !== this.phase;
    this.phase = now;
    if (ahead != null) {
      this.part = clamp(ahead, 0, 1);
      // 1 is a picture right at a step, with none of the next one gone.
      this.ahead = this.part < 1 ? this.part * STEP : 0;
      return;
    }
    // Nobody said: keep the same count as the game does.
    const one = dt * this.rate;
    this.since += one;
    this.wait += dt;
    if (this.stepped) {
      const r = this.wait > 0 ? STEP / this.wait : 1;
      this.rate = r < 0.6 ? r : 1;
      this.wait = 0;
      this.since -= STEP * max(1, floor(this.since / STEP + 0.3));
      // The step has come since the last frame: it cannot be further on.
      this.since = min(this.since, one);
    }
    this.since = clamp(this.since, 0, STEP * 0.99);
    this.ahead = this.since;
    this.part = this.since > 1e-5 ? this.since / STEP : 1;
  }
  // How the game moves it.
  moves() {
    const a = this.a;
    let x = a.vx || 0,
      y = 0,
      z = a.vz || 0;
    if (!a.hp && a.ko > 0) {
      x = a.kvx || 0;
      y = a.kvy || 0;
      z = a.kvz || 0;
    } else if (a.mode === "wall") {
      x = -a.wnz * a.wt;
      y = a.vy;
      z = a.wnx * a.wt;
    } else if (a.mode === "grind" && a.rail) {
      x = a.rail.dx * a.rv;
      y = a.rail.dy * a.rv;
      z = a.rail.dz * a.rv;
    } else {
      y = (a.mode === "air" ? a.vy : a.rise) || 0;
      if (a.dodgeT > 0) {
        const k = a.dodgeT / DODGE.time;
        x += a.dodgeX * k;
        z += a.dodgeZ * k;
      }
    }
    this.v.set(x, y, z);
  }
  // And how that looks.
  velocity() {
    const a = this.a,
      { x, y, z } = this.v;
    this.turn = a.turn || 0;
    // The screen shows the skater on the way from one step to the next.
    const k = this.slack,
      s = this.step;
    // A jump is not on its way: it is made at once.
    if (this.stepped) ((s[0] = abs(y - s[1]) > 1.5 ? y : s[1]), (s[2] = s[3]));
    s[1] = y;
    s[3] = a.yaw;
    if (this.snap) ((s[0] = y), (s[2] = a.yaw));
    this.go.set(x + k[1], lerp(s[0], y, this.part), z + k[3]);
    this.heading = s[2] + wrap(a.yaw - s[2]) * this.part;
    this.speed = dist(this.go.x, this.go.z);
  }
  // The knees give when the ground comes up faster than the body, and push
  // back. `more`: how much faster it rises than a moment ago.
  knees(dt, on, was, more) {
    const a = this.a,
      s = this.s,
      L = ANIM.legs,
      B = this.build;
    if (on && was === "air") {
      // The hips go on as fast as they fell, and the knees stop them: the harder
      // it lands, the deeper it goes, and the slower it comes up again.
      const v = min(this.impact, L.worst),
        deep = L.fall * (1 - exp(-v / L.deep)) * B.land;
      if (v > 1) {
        this.stiff = clamp((v * L.first) / deep, L.soft, 40);
        this.rises =
          (L.slow + (L.soft - L.slow) * exp(-max(0, v - 4) / 7)) * B.quick;
        s[1] = v;
        this.falls = true;
        // The skates touched down somewhere within this frame.
        dt = max(0, dt - max(0, this.fell) / v);
      }
    } else if (on && was === a.mode)
      this.give(clamp(more, -9, 12) * (abs(more) > 6 ? 1 : L.ramp));
    else if (!on && more > 0) s[1] -= min(more * 0.2, L.push);
    if (a.mode === "wall" && was !== "wall" && was)
      this.give(max(0, -(this.fx * a.wnx + this.fz * a.wnz)) * L.wall);
    if (this.falls) {
      // When it is at its lowest, which may well be between two frames.
      const w = this.stiff,
        d = w * sqrt(1 - L.damp ** 2),
        t = atan2(max(0, s[1]) * d, w * (w * s[0] + L.damp * s[1])) / d;
      if (t <= dt) {
        spring(s, 0, 0, w, L.damp, t);
        dt -= t;
        this.falls = false;
        this.stiff = this.rises;
      }
    } else if (this.landT > 0.8) this.stiff = L.soft;
    spring(s, 0, 0, this.stiff, L.damp, dt);
    // A deep landing is caught, not folded up.
    if (s[0] > L.most) ((s[0] = L.most), (s[1] = min(s[1], 0)));
    else if (s[0] < -L.lift) ((s[0] = -L.lift), (s[1] = max(s[1], 0)));
    // On its skates, or not.
    const up = !this.down && !on;
    if (this.snap) this.air = up ? 1 : 0;
    else if (up) this.air = min(1, this.air + dt / ANIM.ground.off);
    else if (this.touch) this.air = 0;
    else
      this.air = max(
        0,
        this.air - dt / (a.mode === "wall" ? ANIM.ground.wall : ANIM.ground.on),
      );
  }
  // A body turned on its back needs less room under it than one that stands, so
  // its weight comes down by that much on the way: evenly, which is still the
  // curve of a free fall.
  weight(dt, on, snap) {
    const a = this.a,
      s = this.shift;
    let y = 0,
      z = 0,
      time = max(0.1, this.reach * 0.7);
    if (on) {
      if (this.air > 0) return;
    } else if (a.splat > 0) ((z = -0.27), (y = -0.12), (time = 0.05));
    // Whoever tumbles falls on his back, even if he has come to himself again.
    else if (
      !a.hp ||
      (a.tumble && !a.move && !(a.dashT > 0) && !(a.dodgeT > 0))
    )
      ((y = 0.24 - this.middle), (time = max(0.02, this.reach)));
    const k = snap || (on && !this.air) ? 1 : min(1, dt / time);
    s.y += (y - s.y) * k;
    s.z += (z - s.z) * k;
  }
  // The path of the weight in the air: a free fall that starts where the weight
  // was, and ends above the skates.
  fly(dt, on, flew) {
    const h = this.heart,
      v = this.float;
    if (this.snap) (h.set(0, this.middle, 0), v.set(0, 0, 0));
    else if (this.air > 0) {
      if (!flew) (h.copy(HEART), v.set(0, 0, 0));
      // At an edge the ground is still close for a moment: no hurry then.
      const left = on ? 0.1 : clamp(this.reach, 0.1, 1),
        k = 1 - exp(-14 * dt),
        most = ANIM.trail.float;
      v.x += (clamp(-h.x / left, -most, most) - v.x) * k;
      v.y += (clamp((this.middle - h.y) / left, -most, most) - v.y) * k;
      v.z += (clamp(-h.z / left, -most, most) - v.z) * k;
      h.addScaledVector(v, dt);
    }
    this.off
      .copy(h)
      .applyQuaternion(Q.copy(this.root).conjugate())
      .add(this.shift);
  }
  // Lets the hips down by `L.depth` metres for each metre a second of `v`.
  give(v) {
    // What a spring with this damping needs to get that far.
    this.s[1] += v * ANIM.legs.depth * this.stiff * 1.92;
  }
  // Seconds until the skates are down again, from the fall the game will give.
  // That may be on a roof higher up than it is now, so it follows the flight.
  landing(on, dt) {
    const a = this.a,
      // Not after a jump or a hit in the air, and at the start of it.
      same = !this.snap && this.reach > 0 && this.v.y - this.rising < 1,
      later = same ? this.reach + ANIM.legs.later * dt : 9;
    this.rising = this.v.y;
    this.reach = on ? 0 : 9;
    this.hard = this.high = 0;
    if (on || this.down) return;
    const { x, y, z } = this.sim,
      up = a.hp ? AIR.gravityUp : ANIM.fall.g,
      g = a.hp ? (a.juggled ? up : AIR.gravityDown) : ANIM.fall.g;
    this.high = y - groundAt(x, z, y);
    const v = this.v.y,
      top = max(0, v) / up,
      peak = y + (top * v) / 2,
      step = max(0.03, (this.drop(this.high, up, g) - top) / 6);
    let last = peak,
      h = 0;
    for (let n = 1; n < 12; n++) {
      const s = n * step,
        next = peak + min(0, v) * s - (g * s * s) / 2;
      h = groundAt(x + this.v.x * (top + s), z + this.v.z * (top + s), last);
      if (next <= h) break;
      last = next;
    }
    // Over a rail and at an edge the ground comes and goes from one picture to
    // the next. It gets ready for the nearer one, and forgets that slowly.
    const t = (this.reach = min(this.drop(y - h, up, g), later));
    this.hard = v > 0 ? g * (t - top) : g * t - v;
  }
  // How long a fall from `h` metres up takes, with other weights going up than
  // coming down.
  drop(h, up, g) {
    const v = this.v.y;
    return v > 0
      ? v / up + sqrt((2 * max(0, h + (v * v) / (2 * up))) / g)
      : (v + sqrt(v * v + 2 * g * max(0, h))) / g;
  }
  // The frame the skater stands in: away from the surface, and ahead.
  surface(dt, snap) {
    const a = this.a,
      R = ANIM.turn;
    let w = 0;
    UP.set(0, 1, 0);
    this.flat = false;
    if (a.mode === "wall") {
      UP.set(a.wnx, 0, a.wnz);
      // Straight up a wall and back down again a skater keeps facing up.
      if (abs(a.wt) < 4) FWD.set(0, 1, 0);
      else FWD.set(-a.wnz * a.wt, clamp(a.vy, -6, 9), a.wnx * a.wt);
      w = R.wall;
      this.flat = true;
      this.wall = a.wnx * cos(a.yaw) - a.wnz * sin(a.yaw) > 0 ? -1 : 1;
    } else {
      FWD.set(sin(this.heading), 0, cos(this.heading));
      if (a.mode === "ground") {
        const e = 0.22,
          { x, y, z } = this.sim,
          h = groundAt(x, z, y + 0.1),
          p = (h - groundAt(x + e, z, y + e)) / e,
          q = (h - groundAt(x, z + e, y + e)) / e;
        // Kerbs and edges are not slopes.
        if (abs(p) <= 1 && abs(q) <= 1) UP.set(p, 1, q);
      } else if (a.mode === "grind" && a.rail) {
        const r = a.rail,
          f = dist(r.dx, r.dz) || 1,
          c = r.dy / f;
        UP.set((-r.dx / f) * c, 1, (-r.dz / f) * c);
        w = R.wall;
        this.flat = true;
      }
    }
    UP.normalize();
    this.tilted = UP.y < 0.999;
    SIDE.crossVectors(UP, FWD).normalize();
    FWD.crossVectors(SIDE, UP);
    WANT.setFromRotationMatrix(M.makeBasis(SIDE, UP, FWD));
    if (snap) {
      this.root.copy(WANT);
      this.left = 0;
      return;
    }
    const mv = a.move;
    if (a.splat > 0) w = R.splat;
    else if (mv && a.mt < mv.w)
      w = max(R.blow, 3.2 / max(0.03, (mv.w - a.mt) / (a.windup || 1)));
    // Half a turn at once takes its time.
    else if (!w)
      w = lerp(R.quick, R.slow, smooth((this.left - R.from) / (R.to - R.from)));
    this.left = turnTo(this.root, this.spin, WANT, w, dt);
  }
  // Leans the body along what it feels. The springs live in the world: when a
  // skater turns about at once, what was a lean ahead is now a lean against
  // the old way, and swings over with the body.
  lean(dt, on, snap) {
    const a = this.a,
      s = this.s,
      L = ANIM.lean,
      wall = a.mode === "wall";
    // The way the drawn body faces, not the game's: that may jump.
    FWD.set(0, 0, 1).applyQuaternion(this.root).setY(0);
    if (FWD.lengthSq() < 0.01) FWD.set(sin(a.yaw), 0, cos(a.yaw));
    FWD.normalize();
    this.face = atan2(FWD.x, FWD.z);
    this.thrust = this.ax * FWD.x + this.az * FWD.z;
    this.side = s[2] * FWD.z - s[4] * FWD.x;
    let x = wall ? 0 : this.ax,
      z = wall ? 0 : this.az;
    x = this.room.props(x, 0);
    z = this.room.props(z, 2);
    if (!on) ((x *= L.air), (z *= L.air));
    const r = dist(x, z);
    if (r > 1e-6) {
      // In a gentle bend along gravity and the push together. The game turns far
      // harder than people can, and there the lean comes near to what looks
      // possible and never gets there: less ahead than sideways.
      const side = (x * FWD.z - z * FWD.x) / r,
        most = 1 / dist(side / L.side, sqrt(max(0, 1 - side * side)) / L.fore),
        k = this.share / (L.g + r / Math.tan(most));
      x *= k;
      z *= k;
    }
    const I = a.intent,
      // (auto-skate pushes for a player whose own keys are at rest)
      work = I && !a.auto && (I.rest || I.idle || I.brake) && !I.boost ? 0 : 1;
    if (snap) {
      s[2] = s[6] = s[14] = x;
      s[4] = s[8] = s[16] = z;
      s[10] = work;
      s[12] = wall ? 1 : 0;
    }
    const quick = this.build.quick,
      hips = L.hips[0] * quick,
      chest = L.chest[0] * quick,
      loose = L.chest[1] * this.build.damp;
    spring(s, 2, x, hips, L.hips[1], dt);
    spring(s, 4, z, hips, L.hips[1], dt);
    spring(s, 6, s[2], chest, loose, dt);
    spring(s, 8, s[4], chest, loose, dt);
    spring(s, 10, work, 9, 1, dt);
    if (wall) {
      // Round a corner to the next wall it goes with the body, see `surface`.
      if (snap || s[12] < 0.05)
        ((s[26] = a.wnx), (s[28] = a.wnz), (s[27] = s[29] = 0));
      spring(s, 26, a.wnx, ANIM.turn.wall, 1, dt);
      spring(s, 28, a.wnz, ANIM.turn.wall, 1, dt);
    }
    spring(s, 12, wall ? 1 : 0, 28, 1, dt);
    // A body that falls into a turn keeps its weight where it was at first: it
    // is the skates that shoot out from under it.
    spring(s, 14, s[2], L.late, 1, dt);
    spring(s, 16, s[4], L.late, 1, dt);
    let ox = (s[14] - s[2]) * L.throw,
      oz = (s[16] - s[4]) * L.throw;
    const o = dist(ox, oz),
      k =
        ((1 - this.air) * (1 - s[12]) * L.out * Math.tanh(o / L.out)) /
        (o || 1);
    if (a.mode !== "grind") {
      this.at.x += ox * k;
      this.at.z += oz * k;
    }
    this.at.x += this.slack[0];
    this.at.y += this.lift[0] + this.hop;
    this.at.z += this.slack[2];
    // On a wall the body stands off it, tipped up against its own weight.
    if (wall) {
      const up = abs(a.wt) < 4 ? 0.12 : 0.55,
        n = dist(s[26], s[28]),
        // From a wall straight to the one across he comes up in between.
        k = smooth(n / 0.6) / max(n, 1e-3);
      this.wx = s[26] * k;
      this.wz = s[28] * k;
      this.wy = snap ? up : lerp(this.wy, up, 1 - exp(-12 * dt));
    }
    const q = s[12],
      out = 0.85 * q;
    this.still.set(this.wx * out, 1 - q + this.wy * q, this.wz * out);
    // Beside a wall there is only so much room to lean over to it.
    const { cut } = this.room;
    this.room.lean(s[2], s[4], this, dt, snap);
    this.side += cut.x * FWD.z - cut.z * FWD.x;
  }
  // Whoever is drawn beside his place stands on the ground there: on a slope that
  // is higher or lower. In the air he comes to it as he comes down, and lets it go
  // as he leaves it. Returns how much.
  level(dt) {
    const { at, sim, mode, up: was } = this,
      stands = mode === "ground" || this.down,
      r = mode === "grind" ? this.a.rail : null;
    let to = 0,
      up = 0;
    this.floor = floorAt(sim.x, sim.z, sim.y + 0.1);
    // Whoever comes off a wall is beside a roof there, and not yet above it.
    this.erect = smooth(
      (0.4 - 2 * (this.root.x ** 2 + this.root.z ** 2)) / 0.25,
    );
    this.stood = this.stands && stands && !this.snap;
    if (stands || mode === "air") {
      let y = heightOn(this.floor, sim.x, sim.z);
      if (stands && abs(y - sim.y) > ANIM.ledge)
        ((this.floor = this.none), (y = this.none.top = sim.y));
      const { high, soon } = ANIM.level,
        near = stands
          ? 1 - this.air
          : this.erect *
            (1 - smooth(min((sim.y - y) / high, this.reach / soon)));
      if (near > 0) {
        to = (along(this.floor, sim, at) - y) * near;
        this.floor = FOUND.floor;
      }
    }
    // Along a rail that goes up or down it is the same.
    else if (r) {
      const { slack: k } = this;
      to = ((k[0] * r.dx + k[2] * r.dz) * r.dy) / (r.dx * r.dx + r.dz * r.dz);
    }
    if (stands || this.snap) up = to;
    // What the change to a rail, a wall or the air makes of it at once goes like
    // the rest that he is off by, from the next picture on.
    else if (mode !== this.over || r !== this.rail)
      this.lift[0] += (up = was) - to;
    else {
      // A kerb or an edge that he flies over does not throw him up.
      const most = ANIM.level.fast * dt;
      if (mode === "air") to = clamp(to, was - most, was + most);
      up = to;
    }
    this.stands = stands;
    this.over = mode;
    this.rail = r;
    this.up = to;
    at.y += up;
    return up;
  }
  // The axis of a body that takes this `share` in the lean. It is the push that
  // is felt less, for what a blow kept out must not come back after it.
  tilt(share) {
    const s = this.s,
      { cut } = this.room;
    this.share = share;
    this.axis.copy(this.still).add(SIDE.set(s[2] + cut.x, 0, s[4] + cut.z));
  }
  // The stride keeps its own time: a push takes about half a second, longer
  // when it rolls slowly and much shorter in the first steps out of a stand.
  strokes(dt, on) {
    // Up a wall it skates too.
    const v = this.a.mode === "wall" ? this.v.length() : this.speed,
      s = this.s,
      S = ANIM.stride,
      hard = v + clamp(this.thrust / 5, 0, 5),
      away = smooth((this.thrust - 7) / 14) * (1 - smooth((v - 3) / 9)),
      slow = lerp(S.slow, S.cruise, smooth((v - 4) / 7)),
      quick = lerp(slow, S.sprint, smooth((v - 11) / 6)),
      rolls = lerp(quick, S.race, smooth((v - 20) / 6)),
      // A boost is skated for as long as it burns, however fast that is. Who
      // holds it on with nothing left gets a spark of it every few steps.
      I = this.a.intent,
      lit = this.boosted || (this.unlit < 0.3 && !(I && !I.boost)) ? 1 : 0,
      B = this.build;
    if (this.snap) ((s[18] = hard), (s[20] = away), (s[24] = lit));
    spring(s, 18, hard, 16, 1, dt);
    spring(s, 20, away, 20, 1, dt);
    spring(s, 24, lit, S.change, 1, dt);
    const time = lerp(rolls, B.push * B.pace, this.surge);
    // Long bends at a good speed are skated in crossovers.
    const bent = abs(this.side) > 0.2 && on && !this.flat;
    this.bentT = bent && this.side * this.bend > 0 ? this.bentT + dt : 0;
    this.bend = this.side;
    const over =
      this.bentT > S.cross[0] && v > S.cross[1] && v < S.cross[2] ? 1 : 0;
    if (this.snap) s[22] = over;
    spring(s, 22, over, 11, 1, dt);
    // Whoever turns round pushes as hard for longer than one who starts from a
    // stand. He does not run on the spot for it.
    const start = min(this.start, S.hardest);
    this.pace = B.pace / (2 * lerp(time, S.start, start));
    if (on) this.round += dt * this.pace;
    // Standing still it waits where a push begins.
    if (v < 0.4 && away < 0.01) this.round = floor(this.round * 2 + 0.5) / 2;
    if (this.round > 1e3) this.round -= 1e3;
  }
}
