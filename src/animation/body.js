// Puts a body into a pose so that it could stand there: skates on the ground,
// legs that reach them, and the hips where the whole weight is over the skates
// that carry it. Works in the root's frame: +x left, +y away from the surface,
// +z ahead. Nothing here allocates once a body is made.
import * as T from "three";
import { ANIM } from "../core/config.js";
import { groundAt, heightOn } from "../core/world.js";
import { along, kerb, FOUND } from "./ground.js";
import { spring } from "./springs.js";
import { far as dist, byX, byY, byZ, basis, lower } from "./turns.js";
import { C, SIZE, STAND } from "./clip.js";
import {
  PI,
  sin,
  cos,
  abs,
  min,
  max,
  exp,
  sqrt,
  atan2,
  clamp,
  lerp,
  smooth,
  wrap,
} from "../core/math.js";

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  QT = () => new T.Quaternion(),
  DOWN = V(0, -1, 0),
  UP = V(0, 1, 0),
  a1 = V(),
  a2 = V(),
  a3 = V(),
  a4 = V(),
  bx = V(),
  by = V(),
  bz = V(),
  AXIS = V(),
  LEFT = V(),
  AHEAD = V(),
  SIDE = V(),
  CM = V(),
  PUSH = V(), // see `outside`
  WANT = V(),
  INTO = V(), // see `halt`
  UPWARD = V(), // see `above`
  BASE = V(),
  FROM = V(),
  HOME = V(),
  AIR = V(),
  q1 = QT(),
  q2 = QT(),
  q3 = QT(),
  q4 = QT(),
  INV = QT(),
  // Numbers one step hands to the next: how the boot is pitched and rolled, the
  // turn of the body (cosine and sine), and how steep a leg has to stay.
  N = new Float64Array(5),
  PITCH = 0,
  ROLL = 1,
  CT = 2,
  ST = 3,
  STEEP = 4;

// How the weight is shared out: legs 32 %, trunk 46, arms 10, head 8.
const HIPS = 0.14,
  TRUNK = 0.32,
  HEAD = 0.08,
  UPPER = 0.028,
  FORE = 0.016,
  HAND = 0.006,
  THIGH = 0.1,
  SHIN = 0.045,
  SHOE = 0.015,
  TOP = HIPS + TRUNK + HEAD + 2 * (UPPER + FORE + HAND),
  // Of a shift of the hips this much reaches the whole body: skates stay.
  FOLLOW = 0.86,
  // Skate boots hold the shin a little forward.
  CUFF = 0.16,
  FOLD = 2.5, // radians a knee bends at most
  ELBOW = 0.6, // between the forearm and the upper arm, when it is bent most
  HEEL = 0.85, // and a heel comes up
  RIM = 0.05, // from the axle of a wheel to the ground
  AHEAD_MOST = 0.85, // radians a shin leans over a skate that stands flat
  BACK_MOST = -0.45,
  POINT = 0.42, // and how far toes point down from the shin
  OTHER = 0.25, // radians a boot tips the other way before that is all that counts
  KNEES = 0.15, // metres between them, middle to middle
  LEVEL = 0.13; // a skate this far up hangs free
const MEASURES =
  "hip thigh shin sole wheel spine shoulder neck trunk upper fore palm fist girth flesh tool leg stand size mid middle".split(
    " ",
  );
// How much of a way along `d` is level, squared.
const wide = (d) => max(0.2, d.x * d.x + d.z * d.z);
// From the hip to the ankle of a leg that is folded as far as it goes.
const folded = (A, B) => sqrt(A * A + B * B + 2 * A * B * cos(FOLD));
// What is left of a distance `d` when a limb can only stretch to `top`: eased
// in from `from`, so that a joint slows down before it is straight.
const reach = (d, from, top) =>
  d <= from ? d : from + (top - from) * (1 - exp(-(d - from) / (top - from)));
// Zero below -m, x above m, and round in between.
export const over = (x, m) =>
  x <= -m ? 0 : x >= m ? x : ((x + m) * (x + m)) / (4 * m);

// An angle that has to be `to` at least, the way that is. One that is the other way
// keeps out of it, and more so the further it is.
const atLeast = (angle, to) => {
  const way = to < 0 ? -1 : 1,
    has = way * angle;
  return angle + way * max(0, way * to - max(0, has)) * smooth(1 + has / OTHER);
};
// The shortest way from a line to `to`.
const beside = (to, from, end, out) => {
  a3.copy(end).sub(from);
  const t = out.copy(to).sub(from).dot(a3) / max(1e-6, a3.lengthSq());
  return out.addScaledVector(a3, -clamp(t, 0, 1));
};
// The part of the way `dir` that goes across a line, a metre long: into the
// chest of somebody who stands, and up into it when he is bent over the fist.
export const across = (dir, line, out) => {
  out
    .copy(dir)
    .addScaledVector(line, -dir.dot(line) / max(1e-6, line.lengthSq()));
  out.addScaledVector(dir, max(0, 0.2 - out.length()));
  return out.normalize();
};
// A fist or a skate that has landed on somebody pushes him along and does not
// go through him. Takes `to` back to his skin, as far as `q.stop` says, if it is
// right in front of him. `q.low` to `q.high` is his trunk, from there to
// `q.crown` his head, and `q.dir` the way in.
export function halt(to, q) {
  beside(to, q.high, q.crown, a2);
  across(q.dir, a3, INTO);
  const far = a2.lengthSq();
  beside(to, q.low, q.high, a4);
  if (far < a4.lengthSq()) a4.copy(a2);
  else across(q.dir, a3, INTO);
  const { skin, give } = ANIM.reach,
    deep = a4.dot(INTO),
    past = sqrt(max(0, a4.lengthSq() - deep * deep)),
    front = 1 - smooth((past - 0.18) / 0.14),
    back = over(deep + skin - give, 0.06) * q.stop * front;
  to.addScaledVector(INTO, -back);
  return back > 1e-4;
}
const follow = (s, i, to, dt) => {
  if (dt >= 0) return spring(s, i, to, ANIM.clear, 1, dt);
  s[i] = to;
  s[i + 1] = 0;
};

export class Body {
  constructor() {
    // The body's own measures, for now those of the procedural skeleton.
    // Index 0 is the right side.
    this.hip = [V(-0.132), V(0.132)]; // joints, in the hips' frame
    this.thigh = [0.43, 0.43];
    this.shin = [0.4, 0.4];
    this.sole = [V(0, -0.146, 0.05), V(0, -0.146, 0.05)]; // ankle to wheels
    this.wheel = 0.15; // from their middle to the first and the last
    this.spine = []; // joints between hips and chest: { at, mix }
    this.shoulder = [V(-0.28, 0.48), V(0.28, 0.48)]; // in the chest's frame
    this.push = [V(), V()]; // how far a blow takes them along
    this.neck = V(0, 0.77);
    this.trunk = V(0, 0.5); // the top end of the trunk's weight
    this.upper = [0.325, 0.325];
    this.fore = [0.31, 0.31];
    this.palm = [V(0, -0.07, 0), V(0, -0.07, 0)]; // from the wrist, in the hand
    this.fist = 0.09; // from the wrist to the front of the knuckles
    // The trunk is an oval pipe: half its width, half its depth, and how far it
    // goes up from the chest's joint. Then half a forearm and half a thigh.
    this.girth = [0.17, 0.115, 0.42];
    this.flesh = [0.045, 0.085];
    this.tool = 0; // share of the weight that is in the right hand

    // The solved pose, in the root's frame.
    this.frame = QT(); // the body's axis and its turn
    this.p = V(); // hips
    this.qh = QT();
    this.qc = QT();
    this.qn = QT();
    this.chest = V(); // the chest's joint, from the hips
    this.arms = [0, 1].map(() => ({
      last: V(), // the wrist as it was drawn, from the shoulder in the chest
      // The line there and the hinge of the elbow, too: of this skeleton, and of
      // the same with its shoulders elsewhere (retarget.js).
      was: [0, 1].map(() => ({
        line: V(0, -1),
        hinge: V(1),
        sent: V(0, -1), // where the hand should have been, seen from there
        held: 0, // and how much it is held back
        bent: 0, // half of how far the elbow is folded
        way: V(0, -1), // the line that `slow` asked for, and its fold
        fold: 0,
        wrist: new T.Quaternion(), // how the hand was turned against its forearm
        up: 0, // how far it is lifted off the ground
        rest: 0, // and how far the elbow is swung up from there
        push: V(), // how far its hand is held off a wall
        off: new Float64Array(8), // how far it is kept off the body, see `clear`
      })),
      most: 9, // radians the elbow may go round that line in this picture
      free: false, // it goes where it has to be at once
      rush: 0, // how far the arm that strikes is let go of that
      dt: 0,
      lands: 0, // how far it is on its way to somebody
      hits: false, // whether it is the one that strikes
      tied: false, // whether it holds a shaft together with the other one
      flat: 0, // how much its hand is flat on a wall
      rests: 0, // the same before it is made smooth
      stay: V(), // where it is on it, from the shoulder,
      palm: new T.Quaternion(), // and which way the hand lies there
      slip: new Float64Array(6), // what is left of a jump of its place
      s: V(), // shoulder, elbow, wrist
      e: V(),
      w: V(),
      own: V(0, -1), // the way of the upper arm by its angles alone
      hinge: V(1), // what its elbow turns about
      hang: V(0, -1), // and the way to its hand
      qa: QT(),
      qe: QT(),
      qw: QT(),
    }));
    this.legs = [0, 1].map(() => ({
      c: V(), // the middle of the wheels
      h: V(),
      k: V(),
      a: V(),
      qt: QT(),
      qs: QT(),
      qf: QT(),
      qr: QT(), // the boot when it hangs free
      low: 0, // the ground under it
      bed: -9, // the same for one that hangs free, also in the air
      plant: 0,
      flat: 0, // how much the boot is held to the ground
      load: 0,
      far: 0, // from the hip to the ankle
      long: 0, // the same as it was drawn last
      down: 0, // how much lower the hips have to be for that
      out: 0, // how far it is turned out in the hip
      way: new Float64Array(3), // where the skate points, its speed; the slope
      step: 0, // what is left of a kerb
      last: 0, // how far the ground was above it or below
      floor: null, // what it stood on, and where
      on: V(),
      was: V(), // where it was in the world
      seen: V(), // where it was drawn, from where the game has the skater
      gap: new Float64Array(6), // how far it still is from where it should stand
      push: V(), // and how far it is held off a wall
      tip: new Float64Array(3), // heel up (+) or toe up, for the ankle's sake
      // How far its heel may come up, by the shin; and by that of the last picture.
      most: HEEL,
      next: HEEL,
      v: V(), // and how fast it moves there
      // The way from the hip to the ankle and the way its knee bends, as they
      // were drawn last, in the hips; now; and how much of a second there is.
      line: V(0, -1),
      side: V(0, 0, 1),
      bent: V(0, 0, 1),
      time: 9,
    }));
    this.com = V();
    this.crown = V(); // the middle of the head
    this.support = V();
    this.moved = V(); // what knees and balance added to the hips' place
    this.even = new Float64Array(4); // what the balance did, with its speed
    this.plumb = V(0, 1); // the way up from the ground under the skates
    this.bump = new Float64Array(2); // what is left of a kerb for the hips
    this.spot = V(); // the hips as they were, from where the game has him
    this.shift = V(); // how far the body was moved in the air, to keep its weight
    this.over = new Float64Array(6); // and what is left of that after a landing
    this.low = 0; // how far the hips came down for the legs, last time
    this.tall = 0; // and how high over the skates they were then
    this.first = 1; // the left skate is ahead on a rail, -1 the right one
    this.behind = new Float64Array(2); // see `file`
    this.rise = 0;
    this.upright = 1; // 0: the hips lie
    this.fresh = true;
    this.ready();
  }
  // Call after changing the measures.
  ready() {
    const mean = (l) => (l[0] + l[1]) / 2;
    this.leg = mean(this.thigh) + mean(this.shin);
    this.stand = this.leg - (this.sole[0].y + this.sole[1].y) / 2;
    this.size = this.stand / STAND;
    this.mid = V(
      0,
      (this.hip[0].y + this.hip[1].y) / 2,
      (this.hip[0].z + this.hip[1].z) / 2,
    );
    // How high the weight is when standing: the point a body turns about in
    // the air.
    const o = new Float32Array(SIZE);
    o[C.high] = 0.96;
    o[C.balx] = o[C.balz] = 1;
    o[C.rOut] = o[C.lOut] = 0.14;
    o[C.rPlant] = o[C.lPlant] = o[C.rLoad] = o[C.lLoad] = 1;
    this.middle = 1;
    this.fresh = true;
    this.solve(o, STILL, 1);
    this.middle = this.com.y;
    this.fresh = true;
  }
  // A second body with the measures of the first.
  like(b) {
    for (const k of MEASURES) this[k] = b[k];
  }
  // `o`: the pose. `m`: the frame it is in, see Motion. `ways`: how far a fist
  // or skate goes out of its way to land on somebody, see Animator.aim.
  solve(o, m, dt, ways) {
    const k = this.size,
      air = m.air,
      turn = o[C.turn],
      ct = (N[CT] = cos(turn)),
      st = (N[ST] = sin(turn)),
      frame = this.frame;
    this.whole(o, m, frame);
    q1.setFromUnitVectors(UP, AXIS);
    LEFT.set(ct, 0, -st).applyQuaternion(q1);
    AHEAD.set(st, 0, ct).applyQuaternion(q1);
    byY(byZ(byX(this.qh.copy(frame), o, C.hx), o, C.hz), o, C.hy);
    byY(byZ(byX(this.qc.copy(frame), o, C.cx), o, C.cz), o, C.cy);
    byZ(byX(byY(this.qn.copy(this.qc), o, C.ny), o, C.nx), o, C.nz);
    this.top(o);
    a1.copy(UP).applyQuaternion(this.qh);
    this.upright = smooth((a1.dot(AXIS) - 0.2) / 0.5);
    // Skates.
    let sum = 0;
    this.support.set(0, 0, 0);
    if (this.fresh) this.bump.fill(0);
    else spring(this.bump, 0, 0, ANIM.kerb, 1, dt);
    let step = 0;
    if (m.railed) this.file(o, m, dt);
    // On the ground his frame stands on it like he does. In the air it still turns.
    this.plumb.copy(UP);
    if (m.mode === "air") this.plumb.applyQuaternion(INV);
    for (let i = 0; i < 2; i++) {
      this.skate(i, o, m, dt);
      const l = this.legs[i],
        w = max(0, l.load) + 1e-4;
      for (let n = 0; ways && n < 2; n++)
        if (ways[n].limb === i + 2) {
          l.c.addScaledVector(ways[n].miss, ways[n].w);
          if (!ways[n].stop) continue;
          // In the air all of it moves on by about as much as last time.
          l.c.addScaledVector(this.shift, air);
          halt(l.c, ways[n]);
          l.c.addScaledVector(this.shift, -air);
        }
      // What carries the body is the ground under a skate, not a lifted skate.
      this.support.addScaledVector(l.c, w);
      this.support.y += (l.low - l.c.y) * w;
      step += l.step * w;
      sum += w;
    }
    this.support.multiplyScalar(1 / sum);
    // The hips take a kerb more softly than the skates.
    this.support.y += (this.bump[0] - step / sum) * (1 - air);
    // Hips: where the pose has them, as high as it says, along the body's axis;
    // and moved so far (`even`) that the weight is over the support.
    const sx = o[C.side] * k,
      sz = o[C.fwd] * k,
      tall = o[C.high] * this.stand,
      // Knees that are bent already have less left to give.
      sink = m.sink * (1 - air) * smooth((tall / k - 0.34) / 0.36),
      over = this.over,
      high = max(0.1, tall - sink),
      c = this.even;
    a1.copy(this.mid).applyQuaternion(this.qh);
    BASE.set(sx * ct + sz * st, this.support.y, sz * ct - sx * st);
    HOME.copy(BASE).addScaledVector(AXIS, high).sub(a1);
    if (air) {
      a2.set(sx, high - this.middle, sz)
        .applyQuaternion(frame)
        .add(AIR)
        .sub(a1);
      HOME.lerp(a2, air);
    }
    if (this.fresh)
      ((c[0] = this.support.x * o[C.balx]),
        (c[2] = this.support.z * o[C.balz]));
    BASE.x += this.support.x;
    BASE.z += this.support.z;
    this.moved.copy(AXIS).multiplyScalar(-sink);
    // Where the skates come down the hips go on from where they were.
    if (this.fresh) over.fill(0);
    else if (m.touch) {
      a2.copy(this.spot)
        .add(m.sim)
        .sub(m.at)
        .applyQuaternion(INV)
        .sub(HOME)
        .addScaledVector(AXIS, -sink);
      over.fill(0);
      over[0] = a2.x - c[0];
      over[2] = a2.y;
      over[4] = a2.z - c[2];
    } else for (let i = 0; i < 6; i += 2) spring(over, i, 0, ANIM.poise, 1, dt);
    HOME.x += over[0];
    HOME.y += over[2];
    HOME.z += over[4];
    for (let i = 0; i < 2; i++) {
      const l = this.legs[i];
      // One that stands goes where it has to, and one that kicks as it is told.
      l.time =
        this.fresh || (ways && ways[0].limb === i + 2)
          ? 9
          : dt / max(1e-3, 1 - l.plant);
    }
    // The first pass tells where the weight is. Then the hips come down as far as
    // the legs need it.
    let low = this.fresh ? 0 : this.low;
    for (let n = 0; n < 4; n++) {
      this.p.copy(HOME).addScaledVector(AXIS, -low);
      this.p.x += c[0];
      this.p.z += c[2];
      let drop = 0;
      this.rise = 0;
      for (let i = 0; i < 2; i++) {
        this.stretch(i, o, m, max(0, n - 1));
        drop = max(drop, this.legs[i].down);
      }
      this.weigh();
      if (n === 3) break;
      this.lie(1 - air);
      if (!n || this.fresh) this.poise(o, dt, air);
      low = n ? low + (this.rise ? -this.rise : drop) : 0;
      // What lies or kneels is stopped by the ground, but not thrown up by it; and
      // it sinks back from there as a body does that is let go.
      if (this.fresh) continue;
      const most = HOME.y - BASE.y - this.tall - ANIM.legs.shove * dt;
      low = max(low, min(0, most / AXIS.y));
      if (this.low < 0) low = min(low, this.low * exp(-ANIM.legs.settle * dt));
    }
    this.low = low;
    this.tall = this.p.y - BASE.y;
    q1.copy(this.qh).conjugate();
    for (const l of this.legs) {
      l.line.copy(l.a).sub(l.h).normalize().applyQuaternion(q1);
      l.side.copy(l.bent).applyQuaternion(q1);
    }
    this.moved.addScaledVector(AXIS, -low);
    this.moved.x += c[0];
    this.moved.z += c[2];
    this.apart();
    // In the air the weight keeps to its path, whatever the limbs do.
    if (air) {
      a1.copy(AIR).sub(this.com).multiplyScalar(air);
      if (m.a.mode === "wall")
        for (const l of this.legs) {
          const into = this.into(l, m) + a1.dot(a4);
          if (into < 0) a1.addScaledVector(a4, -into);
        }
      // Whoever comes down on his head or back meets the ground with it, and
      // does not go through until the game has him landed.
      if (this.upright < 1 && m.mode === "air") {
        this.rise = 0;
        this.lie(air, m.sim.y - m.at.y - m.high - a1.y, true);
        a1.y += this.rise;
      }
      this.shift.copy(a1);
      this.p.add(a1);
      this.com.add(a1);
      this.moved.add(a1);
      for (const l of this.legs)
        (l.c.add(a1), l.h.add(a1), l.k.add(a1), l.a.add(a1));
    }
    for (const l of this.arms)
      (l.s.add(this.p), l.e.add(this.p), l.w.add(this.p));
    this.crown
      .set(0, 0.13 * k, 0.02 * k)
      .add(this.neck)
      .applyQuaternion(this.qc)
      .add(this.chest)
      .add(this.p);
    this.spot.copy(this.p).applyQuaternion(m.root).add(m.at).sub(m.sim);
    for (let i = 0; i < 2; i++) {
      const l = this.legs[i];
      // A free one hangs where the leg has got it to.
      if (l.flat < 1) l.seen.copy(this.sole[i]).applyQuaternion(l.qf).add(l.a);
      else l.seen.copy(l.c);
      l.seen.applyQuaternion(m.root).add(m.at).sub(m.sim);
    }
    this.fresh = false;
  }
  // The whole of it is held off a wall by so much, in the world, after all.
  moveTo(x, z) {
    this.spot.x += x;
    this.spot.z += z;
    for (const l of this.legs) ((l.seen.x += x), (l.seen.z += z));
  }
  // A boot holds the shin: it lets it lean ahead some way and back a little.
  // What is more than that lifts the heel off the ground, or the toe, from the
  // next picture on.
  ankle(l) {
    const y = l.way[0];
    a1.copy(l.k).sub(l.a);
    const lean = atan2(a1.x * sin(y) + a1.z * cos(y), max(0.02, a1.y));
    l.tip[2] =
      min(HEEL, max(0, lean - AHEAD_MOST)) +
      max(-0.5, min(0, lean - BACK_MOST));
    l.next = max(0.05, lean + POINT + CUFF);
    if (this.fresh) ((l.tip[0] = l.tip[2]), (l.tip[1] = 0), (l.most = l.next));
  }
  // A knee rests on the ground, not in it; and a body on the floor lies on it:
  // hips, shoulders and head all have their thickness. `y`: how high the
  // ground is there. `all`: the skates do not go into it either.
  lie(w, y = 0, all = false) {
    const k = this.size,
      hips = this.p.y - y;
    let up = 0;
    // A knee has its pad in front: one that kneels rests on it, one that lies on its
    // back or its side does not.
    const pad = max(0.09 * k, this.flesh[1] * 1.15),
      bare = max(0.065 * k, this.flesh[1] * 0.7);
    for (const l of this.legs) {
      const knee = pad + (bare - pad) * smooth(l.bent.y / 0.5 + 0.8);
      up = max(up, knee + y - l.k.y);
    }
    if (!all) this.rise = max(this.rise, up * w);
    else for (const l of this.legs) up = max(up, y - l.c.y);
    if (this.upright === 1) return;
    up = max(up, this.thick(this.qh) - hips);
    a2.set(0, 0.4 * this.neck.y, 0).applyQuaternion(this.qc);
    up = max(up, this.thick(this.qc) - a2.y - this.chest.y - hips);
    for (const l of this.arms) up = max(up, 0.08 * k - l.s.y - hips);
    // One that is tucked in is not where the neck points.
    a2.copy(UP)
      .applyQuaternion(this.qn)
      .multiplyScalar(0.12 * k);
    a2.add(a3.copy(this.neck).applyQuaternion(this.qc));
    up = max(up, 0.1 * k - a2.y - this.chest.y - hips);
    this.rise = max(this.rise, up * w * (1 - this.upright));
  }
  // How far it is from the middle of the trunk, turned like `q`, down to its
  // skin. What lies on the ground is pressed a little flat.
  thick(q) {
    a3.copy(UP).applyQuaternion(q1.copy(q).conjugate());
    a3.x *= this.girth[0];
    a3.y *= 0.12 * this.size;
    a3.z *= this.girth[1];
    return 0.85 * a3.length();
  }
  // Moves the hips towards where the weight is over the skates, as far as the
  // pose wants to be balanced. It takes them a moment: a skate that is put down
  // or lifted moves the support at once, and the body follows.
  poise(o, dt, air) {
    const c = this.even;
    a1.copy(this.com).sub(BASE);
    // Only level: of a body that leans, that is less than the whole way.
    const w = 1 - air,
      was = c[0] * LEFT.x + c[2] * LEFT.z,
      at = c[0] * AHEAD.x + c[2] * AHEAD.z,
      left = (o[C.balx] * (was - a1.dot(LEFT) / FOLLOW) * w) / wide(LEFT),
      ahead = (o[C.balz] * (at - a1.dot(AHEAD) / FOLLOW) * w) / wide(AHEAD),
      gx = LEFT.x * left + AHEAD.x * ahead,
      gz = LEFT.z * left + AHEAD.z * ahead;
    if (this.fresh) ((c[0] = gx), (c[2] = gz), (c[1] = c[3] = 0));
    else {
      spring(c, 0, gx, ANIM.poise, 1, dt);
      spring(c, 2, gz, ANIM.poise, 1, dt);
    }
  }
  // The long axis of the body, and the body turned about it.
  whole(o, m, to) {
    INV.copy(m.root).conjugate();
    AXIS.copy(m.axis).applyQuaternion(INV).normalize();
    AIR.copy(m.off || UP).multiplyScalar(m.off ? 1 : this.middle);
    to.setFromUnitVectors(UP, AXIS);
    if (o[C.flip]) byX(to, o, C.flip);
    if (o[C.cart]) byZ(to, o, C.cart);
    if (o[C.turn]) byY(to, o, C.turn);
  }
  // Where the pose sends the fist of arm `i`, in the root's frame.
  place(i, o, m, to, frame = this.frame) {
    const c = i ? C.lhz : C.rhz; // ahead, out, up
    to.set((i ? 1 : -1) * o[c + 1], o[c + 2], o[c]).multiplyScalar(this.size);
    // In the air everything turns about the middle of the body.
    to.y -= this.middle * m.air;
    return to.applyQuaternion(frame).addScaledVector(AIR, m.air);
  }
  // Which way the pose has the weapon point.
  shaft(o, to, frame = this.frame) {
    const y = o[C.taz],
      up = o[C.tup],
      c = cos(up);
    return to.set(sin(y) * c, sin(up), cos(y) * c).applyQuaternion(frame);
  }
  // How far the pose just solved takes limb `i`, which is to land: `mark` is
  // where the pose wants it, `end` where it gets to. `hand` is the same as `mark`
  // without the weapon in it, `joint` what it hangs on, and `most` its length.
  tip(aim, i, o, m) {
    const { mark, end, hand, joint } = aim,
      arm = i < 2,
      l = arm ? this.arms[i] : this.legs[i - 2],
      from = arm ? l.s : l.h,
      most = arm
        ? this.upper[i] + this.fore[i] + this.fist
        : this.thigh[i - 2] + this.shin[i - 2] - this.sole[i - 2].y;
    if (arm) this.place(i, o, m, mark);
    else mark.copy(l.c);
    end.copy(mark).sub(from);
    end.multiplyScalar(min(1, (most * 0.97) / max(0.01, end.length())));
    end.add(from);
    hand.copy(mark);
    joint.copy(from);
    aim.most = most * 0.97;
    if (!aim.long) return;
    this.shaft(o, a1).multiplyScalar(aim.long);
    mark.add(a1);
    end.add(a1);
  }
  // A place in an upright body, for one that leans as this one did last. `skate`:
  // on the ground those are where the pose has them, however he leans over them.
  leant(at, m, to, skate) {
    AIR.set(0, this.middle, 0);
    to.copy(at).addScaledVector(AIR, -m.air);
    INV.copy(m.root).conjugate();
    AXIS.copy(m.axis).applyQuaternion(INV).normalize();
    to.applyQuaternion(q1.setFromUnitVectors(UP, AXIS)).addScaledVector(
      m.off,
      m.air,
    );
    return skate ? to.lerp(at, 1 - m.air) : to;
  }
  // Everything above the hips, measured from them.
  top(o) {
    const up = this.chest.set(0, 0, 0);
    let from = this.qh;
    for (const s of this.spine) {
      up.add(a1.copy(s.at).applyQuaternion(from));
      from = s.mix < 1 ? q3.copy(this.qh).slerp(this.qc, s.mix) : this.qc;
    }
    // Weights: the hips' are at zero.
    CM.copy(this.trunk)
      .applyQuaternion(this.qc)
      .add(up)
      .multiplyScalar(TRUNK * 0.6);
    a1.copy(this.neck).applyQuaternion(this.qc).add(up);
    CM.addScaledVector(a1, HEAD);
    for (let i = 0; i < 2; i++) {
      const l = this.arms[i],
        s = i ? 1 : -1,
        c = i ? C.lax : C.rax,
        w = i ? C.lwx : C.rwx;
      const go = this.push[i].set(0, o[c + 4], o[c + 3]);
      go.multiplyScalar(this.size);
      l.s.copy(this.shoulder[i]).add(go).applyQuaternion(this.qc).add(up);
      // Forward, then out, then twisted about its own length.
      byX(l.qa.copy(this.qc), o, c, -1);
      byY(byZ(l.qa, o, c + 1, s), o, c + 2, s);
      this.back(l.qa, s);
      byX(l.qe.copy(l.qa), o, i ? C.lel : C.rel, -1);
      byY(l.qw.copy(l.qe), o, w + 2, -s);
      byZ(byX(l.qw, o, w + 1), o, w, -s);
      lower(l.e, l.qa, this.upper, i, l.s);
      lower(l.w, l.qe, this.fore, i, l.e);
      l.own.copy(l.e).sub(l.s).normalize();
      l.hinge.set(1, 0, 0).applyQuaternion(l.qa);
      l.hang.copy(l.w).sub(l.s).normalize();
      const at = UPPER * 0.56,
        mid = UPPER * 0.44 + FORE * 0.57,
        end = FORE * 0.43 + HAND + (i ? 0 : this.tool);
      CM.x += l.s.x * at + l.e.x * mid + l.w.x * end;
      CM.y += l.s.y * at + l.e.y * mid + l.w.y * end;
      CM.z += l.s.z * at + l.e.z * mid + l.w.z * end;
    }
  }
  // An upper arm goes only so far back, less the higher it is held.
  back(qa, s) {
    q1.copy(this.qc).conjugate();
    a2.copy(DOWN).applyQuaternion(qa).applyQuaternion(q1);
    const back = Math.asin(clamp(-a2.z, -1, 1)),
      most = lerp(0.45, 1, smooth((0.3 - a2.y) / 1.3)),
      more = over(back - most, 0.15);
    if (more < 1e-3) return;
    // One that points straight back comes down beside the body.
    const w = smooth(more / 0.3);
    a3.set(a2.x + 0.1 * s * w, a2.y - 0.2 * w, 0).normalize();
    a3.multiplyScalar(cos(back - more)).setZ(-sin(back - more));
    q3.setFromUnitVectors(a2, a3).multiply(q1).premultiply(this.qc);
    qa.premultiply(q3);
  }
  // A rail is no wider than a skate: whatever the pose, one stands behind the
  // other. How much further apart they have to be for that.
  file(o, m, dt) {
    const r = C.rFwd,
      l = C.lFwd,
      s = this.behind,
      k = this.size,
      gap = (o[l] - o[r]) * N[CT] - (o[l + 1] + o[r + 1]) * N[ST];
    if (abs(gap) > 0.08 || this.fresh) this.first = gap < 0 ? -1 : 1;
    const more = (max(0, 0.4 - gap * this.first) * this.first * k) / 2;
    if (this.fresh || m.touch) ((s[0] = more), (s[1] = 0));
    else spring(s, 0, more, ANIM.trail.onto, 1, dt);
  }
  // Where one skate is, and where it points.
  skate(i, o, m, dt) {
    const l = this.legs[i],
      ct = N[CT],
      st = N[ST],
      s = i ? 1 : -1,
      b = i ? C.lFwd : C.rFwd,
      k = this.size,
      air = m.air,
      fwd = o[b] * k,
      out = s * o[b + 1] * k,
      // What is left of another pose may swing past the ground.
      up = max(o[b + 2], min(o[b + 2], 0) * air) * k,
      w = this.wheel;
    // One that is still on its way down carries nobody.
    l.plant = clamp(o[b + 7], 0, 1) * (1 - air) * (1 - smooth(up / 0.15));
    l.load = o[b + 8];
    if (!this.fresh) {
      spring(l.tip, 0, l.tip[2], ANIM.legs.heel, 1, dt);
      l.most += (l.next - l.most) * (1 - exp(-ANIM.legs.heel * dt));
    }
    // Close to the ground a skate is held the way it is going to stand.
    // Not that of a body that lies on the floor.
    l.flat = max(l.plant, (1 - air) * (1 - smooth(up / LEVEL)) * this.upright);
    l.c.set(out * ct + fwd * st, 0, fwd * ct - out * st);
    if (m.railed) {
      // On its line, however far a blow or his weight has the rest of him drawn
      // beside it.
      const on = m.railed * l.plant;
      a1.copy(m.at).sub(m.line).applyQuaternion(INV);
      l.c.x -= (l.c.x + a1.x) * on;
      l.c.z += s * this.behind[0] * on;
    }
    let slope = 0;
    if (!m.flat && air < 1) {
      // The ground right there, slopes and kerbs included. Beyond an edge the
      // skate stays level with the other.
      a1.copy(l.c).applyQuaternion(m.root).add(m.at);
      const y = along(m.floor, m.at, a1);
      let h = y - a1.y;
      a1.y = y;
      if (!m.stands && abs(h) > ANIM.ledge) h = 0;
      // Over the edge of a kerb it goes up at once, and is drawn up to it.
      const more =
        m.stands && m.stood ? kerb(l.floor, l.on, FOUND.floor, a1) : h - l.last;
      if (this.fresh || m.touch) l.step = 0;
      else if (abs(more) > 0.025) {
        l.step -= more;
        this.bump[0] -= more * clamp(l.load, 0, 1);
      }
      l.floor = FOUND.floor;
      l.on.copy(a1);
      l.last = h;
      l.step *= exp(-ANIM.steps * dt);
      if (abs(l.step) < 1e-4) l.step = 0;
      const rise = (h + l.step) * (1 - air);
      if (abs(rise) > 0.004 || m.tilted) {
        const way = l.way[0],
          front = a2.set(sin(way) * w, 0, cos(way) * w).applyQuaternion(m.root),
          p = groundAt(a1.x + front.x, a1.z + front.z, y + 0.3),
          q = groundAt(a1.x - front.x, a1.z - front.z, y + 0.3),
          d = p - q - 2 * front.y;
        // With one end on a kerb it stays as it is.
        slope = atan2(-d, 2 * w) * (1 - smooth((abs(d) / w - 0.4) / 0.2));
      }
      l.c.add(a2.set(0, rise, 0).applyQuaternion(INV));
    }
    l.way[2] += (slope - l.way[2]) * (this.fresh ? 1 : 1 - exp(-40 * dt));
    l.low = l.c.y;
    l.c.y += up * (1 - air);
    if (air) {
      a1.set(out, up - this.middle, fwd)
        .applyQuaternion(this.frame)
        .add(AIR);
      l.c.lerp(a1, air);
    }
    // Rail or roof may come sooner than the legs were told. They get there fast,
    // and not at once.
    const g = l.gap;
    a1.copy(l.c).applyQuaternion(m.root).add(m.at);
    if (this.fresh) g.fill(0);
    else if (m.touch) {
      a2.copy(l.seen).add(m.sim).sub(a1);
      // Not into the ground, though, but for one that hung below a roof or a rail.
      if (a2.y < 0) a2.y = a2.y > -0.15 ? 0 : min(0, a2.y + max(0, m.fell));
      g.fill(0);
      if (a2.length() < 1.5) ((g[0] = a2.x), (g[2] = a2.y), (g[4] = a2.z));
    } else
      for (let n = 0; n < 6; n += 2) spring(g, n, 0, ANIM.trail.onto, 1, dt);
    a2.set(g[0], g[2], g[4]);
    a1.add(a2);
    l.c.add(a2.applyQuaternion(INV));
    let wall = -9;
    if (m.a.mode === "wall") {
      const into = this.into(l, m);
      // How high the wall is under it, while he is on his way there as well.
      if (a4.y > 0.5) wall = l.c.y - into / a4.y;
      if (into < 0) l.c.addScaledVector(a4, -into);
      l.push.set(0, 0, 0);
    } else if (!m.room || m.mode === "grind") l.push.set(0, 0, 0);
    else if (m.room.n || l.push.lengthSq() > 1e-6) {
      // Beside a wall neither end of it goes into that. It is not thrown off one
      // either, nor back when that ends.
      const { room } = m;
      let fast = 0;
      FROM.copy(l.c);
      for (let n = -1; n < 2; n += 2) {
        const y = l.way[0];
        a4.set(sin(y), 0, cos(y)).multiplyScalar(n * w);
        if (room.clear(a4.add(l.c), ANIM.room.skate, 0.04, m)) {
          l.c.add(room.out);
          fast = max(fast, room.speed);
        }
      }
      BASE.copy(l.c).sub(FROM);
      if (this.fresh) l.push.copy(BASE);
      else room.ease(l.push, BASE, fast, dt);
      l.c.copy(FROM).add(l.push);
      a1.copy(l.c).applyQuaternion(m.root).add(m.at);
    }
    l.bed = m.flat ? wall : m.mode === "air" ? this.below(m) : l.low;
    // A wheel rolls where it points: a planted skate looks along its own path
    // over the ground.
    const want = o[C.turn] + s * o[b + 3];
    if (this.fresh || dt > 0) {
      if (this.fresh || a2.copy(a1).sub(l.was).length() > 2 + dt * 60)
        l.v.copy(m.v);
      else l.v.lerp(a2.multiplyScalar(1 / dt), 1 - exp(-ANIM.path * dt));
      l.was.copy(a1);
    }
    a2.copy(l.v).applyQuaternion(INV);
    const speed = dist(a2.x, a2.z);
    let way = want;
    if (l.plant && speed > 1) {
      let d = wrap(atan2(a2.x, a2.z) - want);
      if (abs(d) > PI / 2) d = wrap(d + PI); // rolls backwards
      way +=
        clamp(d, -1.05, 1.05) *
        l.plant *
        clamp(1 - o[C.slip], 0, 1) *
        smooth((speed - 1) / 2.5) *
        smooth((cos(d) - 0.3) / 0.3);
    }
    const was = l.way[0];
    if (this.fresh) ((l.way[0] = way), (l.way[1] = l.out = 0));
    else spring(l.way, 0, was + wrap(way - was), ANIM.path, 1, dt);
    if (this.fresh || dt) this.turnout(l, s, o[C.turn] + o[C.hy], was, dt);
  }
  // How high the ground is at `a1`, as seen from where he is drawn, for one in the
  // air. Beside a roof there is nothing, and one that he only comes up to does not
  // count yet.
  below(m) {
    const { floor, at } = m,
      over = at.y - heightOn(floor, at.x, at.z),
      y = along(floor, at, a1),
      on = FOUND.floor,
      edge = on
        ? min(on.hx - abs(a1.x - on.x), on.hz - abs(a1.z - on.z)) / 0.1
        : 1;
    return y - at.y - 1 + smooth(1 + over / 0.2) * smooth(edge) * m.erect;
  }
  // A leg turns only so far in its hip: a body that goes round takes its skates
  // along, on the side they come from. `was`: where this one pointed last.
  turnout(l, s, hip, was, dt) {
    const { out, into } = ANIM.hip,
      now = l.out + wrap(s * (l.way[0] - hip) - l.out),
      more = (over(now - out, 0.12) - over(-now - into, 0.12)) * this.upright;
    l.out = clamp(now - more, -PI, PI);
    if (abs(more) < 1e-4) return;
    l.way[0] -= s * more;
    if (dt) l.way[1] = (l.way[0] - was) / dt;
  }
  // How far a skate is from the wall that is ridden, the nearer end of it, and
  // the way off the wall (`a4`). A wall is met with the wheels: neither they nor
  // the toes go into it on the way there.
  into(l, m) {
    const { wnx, wnz } = m.a,
      y = l.way[0];
    a4.set(sin(y), 0, cos(y)).multiplyScalar(this.wheel);
    a4.applyQuaternion(m.root);
    const end = abs(a4.x * wnx + a4.z * wnz);
    a4.copy(l.c).applyQuaternion(m.root).add(m.at).sub(m.sim);
    const off = a4.x * wnx + a4.z * wnz - end;
    a4.set(wnx, 0, wnz).applyQuaternion(INV);
    // The rest of the way there the whole body is moved, see `Animator.write`.
    return off + ANIM.reach.wall * (1 - m.s[12] * (m.wx * wnx + m.wz * wnz));
  }
  // Bends one leg from the hip to its skate. `l.down` is how much lower the hips
  // have to be for it to get there. In pieces, for what is big is slow.
  stretch(i, o, m, pass) {
    const l = this.legs[i],
      { flat } = l;
    l.h.copy(this.hip[i]).applyQuaternion(this.qh).add(this.p);
    if (flat) this.boot(i, o);
    if (flat < 1) {
      this.hang(i, pass);
      if (flat) l.a.copy(a3).lerp(a2, flat);
      else l.a.copy(a3);
    } else l.a.copy(a2);
    this.span(i, pass);
    this.knee(i, o);
    // While a hit holds the picture it stays as long as it was drawn, too.
    if (!l.time) l.a.copy(l.h).addScaledVector(a1, (l.far = l.long));
    if (l.time < 1) this.calm(i);
    this.bones(i, a1, a3);
    if (flat < 1) {
      this.loose(i, o);
      // From right below the hip a skate does not go far to the side: it might be
      // on the other one in the next picture. That of somebody who lies there may
      // come up a little higher than his hips.
      const up = a1.dot(this.plumb),
        wide = min(1, 1.5 * sqrt(max(0, 1 - up * up)));
      N[STEEP] = max(
        up,
        0.35 * wide * (1 - this.upright) * (1 - m.air) - sqrt(1 - wide * wide),
      );
      // Another leg has another boot at its end. Where it wants to go is asked of
      // the leg as it was, or the two would swing to and fro.
      q3.copy(l.qr);
      for (let n = 0; l.time && n < 3 && this.keep(i, m.air); n++) {
        this.bones(i, a1, a3);
        this.loose(i, o);
      }
      l.qr.copy(q3);
    } else l.qf.copy(q2);
    l.long = l.far;
    l.bent.copy(a3);
    // Nothing gives while a hit holds the picture.
    if (l.time) this.ankle(l);
  }
  // A skate that swings past close to its own hip would whip the leg about. It
  // turns no faster than a leg can there, and the knee goes round it no faster
  // than a knee does. Changes `a1` and `a3`, the two ways that `knee` leaves,
  // and not `q2`, which is still the boot's.
  calm(i) {
    const l = this.legs[i],
      { time, far } = l,
      { knee, swing } = ANIM.reach,
      A = this.thigh[i],
      full = A + this.shin[i];
    a2.copy(l.line).applyQuaternion(this.qh);
    const turn = Math.acos(clamp(a1.dot(a2), -1, 1)),
      // Stretched it may swing like a kick.
      fast = swing * (1 + smooth((far / full - 0.5) / 0.4)) * time;
    if (turn > fast) {
      q1.setFromUnitVectors(a2, a1);
      q4.identity().slerp(q1, fast / turn);
      a1.copy(a2).applyQuaternion(q4);
      a3.applyQuaternion(q1.conjugate()).applyQuaternion(q4);
      l.a.copy(l.h).addScaledVector(a1, far);
    }
    // How far the knee is from the line, for the speed that it has.
    const u = (A * A - this.shin[i] ** 2 + far * far) / (2 * far),
      h = sqrt(max(1e-4, A * A - u * u)),
      most = (knee * time) / h;
    q1.setFromUnitVectors(a2, a1);
    a4.copy(l.side).applyQuaternion(this.qh).applyQuaternion(q1);
    const by = atan2(bx.crossVectors(a4, a3).dot(a1), a4.dot(a3));
    if (abs(by) > most)
      a3.applyQuaternion(q1.setFromAxisAngle(a1, clamp(by, -most, most) - by));
  }
  // A boot stands flat on its wheels and tips over them as the leg leans.
  // `a2`: where its ankle is, `q2`: how it is turned.
  boot(i, o) {
    const l = this.legs[i],
      level = byX(byY(q1.identity(), l.way, 0), l.way, 2);
    a1.copy(l.h).sub(l.c).applyQuaternion(q3.copy(level).conjugate());
    this.tips(i, o);
    a2.applyQuaternion(level).add(l.c);
    byZ(byX(q2.copy(level), N, PITCH), N, ROLL);
  }
  // How far, and where that has the ankle, `a2`: as if the skate stood at 0, looking
  // ahead. `a1`: the hip.
  tips(i, o) {
    const l = this.legs[i],
      s = i ? 1 : -1,
      b = i ? C.lFwd : C.rFwd,
      full = this.thigh[i] + this.shin[i],
      sole = this.sole[i],
      wh = this.wheel,
      tip = max(-1.05, min(1.05, atan2(a1.x, max(0.1, a1.y)) * 0.94)),
      roll = s * o[b + 5] - tip,
      c = cos(roll),
      n = sin(roll),
      x = sole.y * n - sole.x * c,
      y = -sole.x * n - sole.y * c - RIM;
    // The heel or the toe comes up as far as the ankle needs, see there.
    let pitch = atLeast(o[b + 4], l.tip[0]);
    if (pitch > -OTHER) {
      // A leg that would be too short for it: the heel comes up before the knee
      // locks, if the body is ahead of the skate.
      const now = max(0, pitch),
        z = -sole.z - wh,
        hx = a1.x - x,
        hy = a1.y - RIM,
        hz = a1.z - wh,
        up = hy - y * cos(now) + z * sin(now),
        on = hz - y * sin(now) - z * cos(now),
        long = sqrt(hx * hx + up * up + on * on),
        far = long - over(long - full * 0.985, full * 0.02);
      if (far < long) {
        const r2 = y * y + z * z,
          w2 = hy * hy + hz * hz,
          q = (hx * hx + w2 + r2 - far * far) / (2 * sqrt(r2 * w2)),
          turn = atan2(y, z) - atan2(hy, hz) - Math.acos(max(-1, min(1, q))),
          most = HEEL * smooth((a1.z + 0.12) / 0.3);
        pitch = atLeast(pitch, max(0, min(turn, most)));
      }
    }
    // No further than the toe can point away from the shin.
    if (pitch > 0) pitch = max(0, pitch - over(pitch - l.most, 0.1));
    // It turns about the axle of the wheel at the end it stands on.
    const end = pitch < 0 ? -wh : wh,
      z = -sole.z - end;
    a2.x = x;
    a2.y = y * cos(pitch) - z * sin(pitch) + RIM;
    a2.z = y * sin(pitch) + z * cos(pitch) + end;
    N[PITCH] = pitch;
    N[ROLL] = roll;
  }
  // A free one hangs from its leg. `a3`: where its ankle is.
  hang(i, pass) {
    const l = this.legs[i],
      sole = this.sole[i];
    if (!pass) {
      a3.copy(l.h).sub(l.c);
      a3.multiplyScalar(sole.length() / max(0.05, a3.length())).add(l.c);
    } else a3.copy(l.c).sub(a4.copy(sole).applyQuaternion(l.qr));
    // Where a skate would go right through the hip, the knee comes up in front.
    const least = folded(this.thigh[i], this.shin[i]),
      deep = 1 - a3.distanceTo(l.h) / (1.5 * least);
    if (deep > 0)
      a3.addScaledVector(
        a4.set(0, 0, 1).applyQuaternion(this.qh),
        least * smooth(deep),
      );
  }
  // Hip to ankle: `a1` the way, `l.far` how far. Joints slow down before they
  // are straight, and a leg on the ground has the hips come down for it.
  span(i, pass) {
    const l = this.legs[i],
      A = this.thigh[i],
      B = this.shin[i],
      full = A + B,
      bears = l.plant * smooth(l.load * 3),
      least = folded(A, B),
      d = a1.copy(l.a).sub(l.h);
    let far = max(1e-4, d.length());
    d.multiplyScalar(1 / far);
    l.down = 0;
    if (pass < 2 && bears) {
      const c = -d.dot(AXIS),
        // How high the hip is over the ankle, and how high it may be.
        high = far * c,
        most = far - over(far - full * 0.978, full * 0.018),
        fits = most * most - far * far + high * high;
      l.down = bears * max(0, high - sqrt(max(fits, (0.3 * full) ** 2)));
      // And up again for one that is folded as far as it goes, also when they
      // have come right through its ankle and are below that.
      const need = sqrt(max(0, least * least - far * far + high * high));
      if (high < need) this.rise = max(this.rise, bears * (need - high));
    }
    far = lerp(
      reach(far, full * 0.95, full * 0.992),
      min(far, full * 0.9985),
      bears,
    );
    l.far = max(far, least);
    l.a.copy(l.h).addScaledVector(d, l.far);
  }
  // Which way the knee points: with the skate, mostly, and with the hips. `a3`.
  knee(i, o) {
    const l = this.legs[i];
    q1.copy(this.qh).conjugate();
    q3.setFromUnitVectors(DOWN, a2.copy(a1).applyQuaternion(q1));
    if (l.plant) {
      a3.x = sin(l.way[0]);
      a3.y = 0;
      a3.z = cos(l.way[0]);
      a3.applyQuaternion(q1).applyQuaternion(q1.copy(q3).conjugate());
    }
    this.bends(i, o, l.plant);
    a3.applyQuaternion(q3).applyQuaternion(this.qh);
  }
  // The same as seen from the leg, and so is the skate until then.
  bends(i, o, plant) {
    const s = i ? 1 : -1,
      b = i ? C.lFwd : C.rFwd;
    let bend = s * wrap(o[b + 3] - s * wrap(o[C.hy]));
    if (plant) {
      // A skate that points back, or along the leg itself, says nothing about the
      // knee: which side it is on turns over from one picture to the next.
      const seen = atan2(a3.x, a3.z),
        tells = smooth((dist(a3.x, a3.z) - 0.15) / 0.35);
      bend = lerp(bend, seen * smooth((PI - abs(seen)) / 1.24), plant * tells);
    }
    bend = clamp(bend * 0.8, -0.95, 0.95) + s * o[b + 6];
    a3.x = sin(bend);
    a3.y = 0;
    a3.z = cos(bend);
  }
  // The boot of a leg that is off the ground, or on its way there.
  loose(i, o) {
    const l = this.legs[i],
      b = i ? C.lFwd : C.rFwd;
    // Toes only point so far in a boot.
    const down = o[b + 4] - CUFF;
    N[PITCH] = max(-AHEAD_MOST, down - over(down - POINT, 0.1));
    byX(l.qr.copy(l.qs), N, PITCH);
    l.qf.copy(l.qr);
    if (l.flat) l.qf.slerp(q2, l.flat);
  }
  // Neither end of it goes into the ground, however the leg swings and whether he
  // stands, kneels, falls or is just taking off: the knee gives; folded as far as it
  // goes the leg swings to the side, and from there on the hips come up. Changes
  // `l.a`, `l.far`, `a1` and `a3`. True if it had to.
  keep(i, air) {
    const l = this.legs[i],
      { a, h, bed } = l,
      up = this.plumb;
    if (bed < -8) return false;
    const end = abs(a4.set(0, 0, this.wheel).applyQuaternion(l.qf).dot(up)),
      sole = a4.copy(this.sole[i]).applyQuaternion(l.qf).dot(up),
      deep = bed + end - sole - a.dot(up) - air * this.shift.dot(up),
      // One that hangs far below that hangs beside it.
      more = deep * (1 - smooth((deep - 0.5) / 0.3));
    if (more < 1e-3) return false;
    // How high it is over the hip then, and how far beside it.
    a4.copy(a).sub(h);
    const least = folded(this.thigh[i], this.shin[i]),
      high = a4.dot(up) + more;
    a4.addScaledVector(up, -a4.dot(up));
    const wide = a4.length(),
      far = max(sqrt(high * high + wide * wide), least),
      to = clamp(high / far, -1, N[STEEP]);
    this.rise = max(this.rise, high - to * far);
    a4.multiplyScalar(sqrt(1 - to * to) / max(1e-4, wide));
    a4.addScaledVector(up, to).normalize();
    a3.applyQuaternion(q1.setFromUnitVectors(a1, a4));
    a.copy(h).addScaledVector(a1.copy(a4), far);
    l.far = far;
    return true;
  }
  // Thigh and shin of leg `i`: `l.far` along `d` from the hip to the ankle, the
  // knee out towards `to`.
  bones(i, d, to) {
    const l = this.legs[i],
      A = this.thigh[i],
      B = this.shin[i],
      { far } = l,
      u = (A * A - B * B + far * far) / (2 * far),
      h = sqrt(max(0, A * A - u * u));
    l.k.copy(l.h).addScaledVector(d, u).addScaledVector(to, h);
    // Both bones turn about the same hinge.
    bx.crossVectors(to, d).normalize();
    by.copy(l.h)
      .sub(l.k)
      .multiplyScalar(1 / A);
    bz.crossVectors(bx, by);
    basis(l.qt, bx, by, bz);
    by.copy(l.k)
      .sub(l.a)
      .multiplyScalar(1 / B);
    bz.crossVectors(bx, by);
    basis(l.qs, bx, by, bz);
  }
  // Knees pass each other, but not through each other.
  apart() {
    const r = this.legs[0],
      l = this.legs[1],
      need = max(KNEES * this.size, this.flesh[1] * 1.6) - l.k.distanceTo(r.k);
    if (need <= 0) return;
    // Sideways, as the hips see it; the lighter leg gives way more.
    SIDE.set(1, 0, 0).applyQuaternion(this.qh);
    const push = need * 1.2,
      share = r.load / (r.load + l.load + 1e-3);
    for (let i = 0; i < 2; i++) {
      const g = this.legs[i],
        w = lerp(0.8, 0.2, i ? 1 - share : share);
      a1.copy(g.a).sub(g.h);
      g.far = a1.length();
      a1.multiplyScalar(1 / g.far);
      a3.copy(g.k)
        .addScaledVector(SIDE, (i ? 1 : -1) * push * w)
        .sub(g.h);
      a3.addScaledVector(a1, -a3.dot(a1));
      if (a3.lengthSq() < 4e-4) continue;
      q3.copy(g.qs).conjugate();
      a3.normalize();
      const free = g.flat < 1;
      if (free) q2.copy(q3).multiply(g.qf);
      this.bones(i, a1, a3);
      if (free) g.qf.slerp(q1.copy(g.qs).multiply(q2), 1 - g.flat);
    }
  }
  // Where the whole weight is.
  weigh() {
    const top = TOP + this.tool,
      sum = top + 2 * (THIGH + SHIN + SHOE),
      hip = THIGH * 0.57,
      knee = THIGH * 0.43 + SHIN * 0.57,
      foot = SHIN * 0.43 + SHOE,
      { h, k, a } = this.legs[0],
      { h: H, k: K, a: A } = this.legs[1],
      { p, com } = this;
    com.x = CM.x + p.x * top + (h.x + H.x) * hip + (k.x + K.x) * knee;
    com.y = CM.y + p.y * top + (h.y + H.y) * hip + (k.y + K.y) * knee;
    com.z = CM.z + p.z * top + (h.z + H.z) * hip + (k.z + K.z) * knee;
    com.x = (com.x + (a.x + A.x) * foot) / sum;
    com.y = (com.y + (a.y + A.y) * foot) / sum;
    com.z = (com.z + (a.z + A.z) * foot) / sum;
  }
  // Brings the wrist of arm `i` to `to`, as far as `w` says. The whole arm swings
  // there from where its angles have it, by the shortest way and with its elbow
  // on the same side; then it bends or stretches. `from`: the shoulder, if it
  // is elsewhere.
  grab(i, to, w, from) {
    const l = this.arms[i],
      A = this.upper[i],
      B = this.fore[i],
      full = A + B;
    if (from) {
      a1.copy(from).sub(l.s);
      (l.s.add(a1), l.e.add(a1), l.w.add(a1));
    }
    if (w <= 0) return;
    const was = a2.copy(l.w).sub(l.s),
      d = a1.copy(to).sub(l.s),
      far0 = max(1e-4, sqrt(was.x * was.x + was.y * was.y + was.z * was.z)),
      far1 = max(1e-4, sqrt(d.x * d.x + d.y * d.y + d.z * d.z));
    was.normalize();
    d.normalize();
    // Sent the other way from where its angles have it, the arm does not turn
    // over as a whole: the elbow keeps to its side.
    const over = smooth((0.1 - was.dot(d)) / 0.5) * w;
    q1.setFromUnitVectors(was, d);
    if (w < 1) q1.slerp(q2.identity(), 1 - w);
    d.copy(was).applyQuaternion(q1);
    const near = full * 0.94,
      gap = full * 0.055;
    let far = far0 + (far1 - far0) * w;
    const close = smooth((0.42 - far / full) / 0.22);
    if (close > 0) a3.copy(l.s).addScaledVector(d, far);
    // The elbow slows down before it is straight. An arm that was straighter by
    // its angles stays so.
    if (far > near)
      far = max(min(far, far0), near + gap * (1 - exp((near - far) / gap)));
    far = max(far, abs(A - B) + 0.06);
    const u = (A * A - B * B + far * far) / (2 * far),
      h = sqrt(max(0, A * A - u * u));
    q3.copy(l.qe).conjugate().multiply(l.qw); // the wrist keeps its bend
    // The hinge of the elbow goes along; the elbow is behind it.
    bx.set(1, 0, 0).applyQuaternion(l.qa).applyQuaternion(q1);
    if (over > 0)
      bx.lerp(a2.crossVectors(d, l.own).normalize(), over).normalize();
    l.w.copy(l.s).addScaledVector(d, far);
    l.e.copy(l.s).addScaledVector(d, u);
    l.e.addScaledVector(a2.crossVectors(bx, d), h);
    if (close > 0) {
      // Right at the shoulder the elbow is where the arm's own angles have it,
      // and only the forearm turns to the place. It would whip round otherwise.
      a2.copy(l.e).sub(l.s).normalize().lerp(l.own, close).normalize();
      l.e.copy(l.s).addScaledVector(a2, A);
      a3.sub(l.e).normalize();
      // It does not fold up flat: a hand never gets into its own shoulder.
      const c = -a3.dot(a2),
        more = smooth((c - cos(ELBOW) + 0.1) / 0.2);
      if (more > 0) {
        // Sent through the shoulder it goes by on the side the arm bends to.
        const bent = Math.acos(min(1, c)),
          to = lerp(bent, max(ELBOW, bent), more);
        a3.addScaledVector(a2, c);
        a3.addScaledVector(bz.crossVectors(l.hinge, a2), -0.15 * more);
        a3.addScaledVector(a2, -a3.dot(a2)).normalize();
        a3.multiplyScalar(sin(to)).addScaledVector(a2, -cos(to));
      }
      l.w.copy(l.e).addScaledVector(a3, B);
      bx.crossVectors(a3, a2).normalize();
    }
    by.copy(l.s)
      .sub(l.e)
      .multiplyScalar(1 / A);
    bz.crossVectors(bx, by);
    basis(l.qa, bx, by, bz);
    by.copy(l.e)
      .sub(l.w)
      .multiplyScalar(1 / B);
    bz.crossVectors(bx, by);
    basis(l.qe, bx, by, bz);
    l.qw.copy(l.qe).multiply(q3);
  }

  // No hand gets into its own shoulder: a place in there moves out to where the
  // arm has its hand by its angles. And none is pulled at harder because its
  // place is far out of reach.
  room(i, to) {
    const l = this.arms[i],
      full = this.upper[i] + this.fore[i],
      least = full * 0.3,
      far = to.distanceTo(l.s),
      deep = 1 - far / (2 * least);
    if (deep > 0) to.addScaledVector(l.hang, least * smooth(deep));
    else if (far > full)
      to.sub(l.s)
        .multiplyScalar(full / far)
        .add(l.s);
  }
  // `to` becomes a part of the way there from `from`, for the wrist of arm `i`:
  // round the shoulder, for straight through it the arm would have to fold up
  // on the way. One that comes from right behind goes past the hip.
  part(i, from, to, w) {
    if (w > 0.999) return to;
    const { s } = this.arms[i],
      far = a1.copy(from).sub(s).length(),
      long = to.sub(s).length();
    a1.multiplyScalar(1 / max(0.01, far));
    to.multiplyScalar(1 / max(0.01, long));
    const back = (1 - a1.dot(to)) * w * (1 - w);
    to.multiplyScalar(w).addScaledVector(a1, 1 - w);
    a1.set(i ? 0.7 : -0.7, -0.7, 0).applyQuaternion(this.qc);
    to.addScaledVector(a1, back).normalize();
    // The elbow bends evenly.
    const full = this.upper[i] + this.fore[i],
      bent = lerp(
        Math.acos(min(1, far / full)),
        Math.acos(min(1, long / full)),
        w,
      );
    return to.multiplyScalar(full * cos(bent)).add(s);
  }
  // Where a body comes down, the places of its hands are counted from the
  // ground and no longer from its middle. They go on from where they were.
  settle(i, holds, dt, touch) {
    const l = this.arms[i],
      g = l.slip;
    if (dt !== null) {
      if (dt < 0) g.fill(0);
      else if (touch) {
        a4.copy(l.s)
          .sub(l.w)
          .applyQuaternion(q2.copy(this.qc).conjugate())
          .add(l.last);
        g.fill(0);
        ((g[0] = a4.x), (g[2] = a4.y), (g[4] = a4.z));
      } else
        for (let n = 0; n < 6; n += 2) spring(g, n, 0, ANIM.trail.onto, 1, dt);
    }
    if (abs(g[0]) + abs(g[2]) + abs(g[4]) < 1e-3) return;
    q4.copy(l.qw);
    a4.set(g[0], g[2], g[4]).applyQuaternion(this.qc).add(l.w);
    this.grab(i, a4, 1, null);
    if (holds) l.qw.copy(q4);
  }
  // Neck and head are as solid as the trunk, for what he carries as well: a shaft
  // that goes from `at` along `way`, `long` metres, passes them on the side on
  // which it is, and behind them if that is hard to tell. `w`: how much of that.
  // True if it had to be turned.
  past(at, way, long, w) {
    const k = this.size;
    a1.copy(this.neck).applyQuaternion(this.qc);
    a2.set(0, 0.2 * k, 0)
      .applyQuaternion(this.qn)
      .addScaledVector(a1, 0.28);
    a1.multiplyScalar(0.72).add(this.chest).add(this.p); // from there to the crown
    a3.copy(at).sub(a1);
    const e = a2.lengthSq(),
      b = way.dot(a2),
      c = way.dot(a3),
      f = a2.dot(a3),
      t = clamp((f - b * c) / max(1e-4, e - b * b), 0, 1),
      s = clamp(b * t - c, 0.1, long);
    a3.addScaledVector(way, s).addScaledVector(a2, -t);
    a3.add(a4.set(0, 0, -0.05 * k).applyQuaternion(this.qc));
    const gap = a3.length(),
      more = over(ANIM.carry.neck * k - gap, 0.03) * w;
    if (more < 1e-3) return false;
    way.addScaledVector(a3, more / max(1e-3, gap) / max(0.2, s)).normalize();
    return true;
  }
  // Keeps arm `i` out of the trunk and off the thighs. A hand that would go in
  // slides around them, unless it `holds` something in its place; and the elbow
  // swings out about the line from the shoulder to the wrist. All of it on stiff
  // springs, for a hand may cross the body in no time. Below 0, `dt` stands for
  // a fresh start; null does the same again for a shoulder that has moved.
  clear(i, m, holds, dt) {
    const l = this.arms[i],
      again = dt === null,
      was = l.was[again ? 1 : 0],
      { off } = was;
    if (again) dt = l.dt;
    else {
      l.dt = dt;
      l.most = dt < 0 || l.free ? 9 : dt * ANIM.reach.elbow;
      // What it is behind when a blow begins it makes up bit by bit.
      l.rush =
        l.hits || l.lands || l.tied
          ? dt < 0
            ? 1
            : min(1, l.rush + dt / 0.04)
          : 0;
    }
    WANT.set(0, 0, 0);
    if (!holds) {
      this.outside(a4.copy(l.w), i);
      this.beside(a4);
      WANT.copy(a4).sub(l.w);
    }
    follow(off, 0, WANT.x, dt);
    follow(off, 2, WANT.y, dt);
    follow(off, 4, WANT.z, dt);
    if (abs(off[0]) + abs(off[2]) + abs(off[4]) > 1e-4)
      this.grab(i, a4.set(off[0], off[2], off[4]).add(l.w), 1, null);
    this.lift(i, m, holds, was);
    const { push } = was,
      had = push.length();
    this.fend(i, m, holds, push, dt);
    // What a wall does to it is not held back.
    if (l.most < 3) this.slow(l, i, was, holds, 3 * abs(push.length() - had));
    a1.copy(l.w).sub(l.s);
    was.bent = Math.acos(min(1, a1.length() / (this.upper[i] + this.fore[i])));
    a1.normalize();
    follow(off, 6, this.swing(l, i), dt);
    this.round(l, off[6], holds);
    const most = l.most + this.prop(l, m, holds, was);
    if (l.most < 3) this.round(l, this.late(l, was, most), holds);
    // Nor does a wrist flip over from one picture to the next.
    q2.copy(l.qe).conjugate().multiply(l.qw);
    if (l.most < 3 && !(holds && l.hits)) {
      const by = was.wrist.angleTo(q2),
        most = (l.most * ANIM.reach.wrist) / ANIM.reach.elbow;
      if (by > most) {
        q2.copy(q3.copy(was.wrist).slerp(q2, most / by));
        l.qw.copy(l.qe).multiply(q2);
      }
    }
    was.wrist.copy(q2);
    q2.copy(this.qc).conjugate();
    was.line.copy(a1).applyQuaternion(q2);
    was.hinge.set(1, 0, 0).applyQuaternion(l.qa).applyQuaternion(q2);
    if (l.most >= 3) (was.way.copy(was.line), (was.fold = was.bent));
    if (!again) l.last.copy(l.w).sub(l.s).applyQuaternion(q2);
  }
  // How far a place in the root's frame is above the ground, or off the wall
  // that is ridden. `UPWARD` is the way there.
  above(p, m) {
    if (m.mode === "grind") return 9;
    UPWARD.set(0, 1, 0);
    if (m.mode === "wall") return p.y + ANIM.reach.wall * (1 - m.s[12]);
    if (p.y > 0.6 && !m.air) return 9;
    UPWARD.applyQuaternion(INV);
    a3.copy(p).applyQuaternion(m.root).add(m.at);
    const h = groundAt(a3.x, a3.z, m.at.y);
    // What is higher than a kerb is a wall beside him.
    return h > m.at.y + ANIM.ledge ? 9 : a3.y - h;
  }
  // A hand does not go into the ground, it is lifted. At the edge of something
  // it does not jump, either.
  lift(i, m, holds, was) {
    const l = this.arms[i],
      dt = l.most / ANIM.reach.elbow,
      near = !m.air || m.high < 3;
    if (!near && !was.up) return;
    q4.copy(l.qw);
    let sum = 0;
    for (let n = 0; n < 2; n++) {
      // The knuckles may be lower than the wrist.
      a4.copy(l.w).sub(l.e).setLength(this.fist).add(l.w);
      const low = min(this.above(a4, m), this.above(l.w, m)),
        need = sum + (near ? max(0, 0.04 * this.size - low) : 0),
        up = clamp(need, was.up - 6 * dt, was.up + 30 * dt) - sum;
      if (abs(up) < 1e-3) break;
      sum += up;
      this.grab(i, a4.copy(l.w).addScaledVector(UPWARD, up), 1, null);
      if (holds) l.qw.copy(q4);
    }
    was.up = max(0, sum);
  }
  // Nor does it go into a wall beside him: it slides along it.
  // When the wall ends, or he goes over it, the hand is let go softly.
  fend(i, m, holds, push, dt) {
    const { room } = m,
      l = this.arms[i];
    if (!room.n && push.lengthSq() < 1e-5) return void push.set(0, 0, 0);
    q4.copy(l.qw);
    FROM.copy(l.w);
    for (let n = 0; n < 2 && room.n; n++) {
      a4.set(0, -this.fist, 0).applyQuaternion(l.qw).add(l.w);
      let far = room.clear(a4, ANIM.room.hand, 0.04, m, l.flat);
      BASE.copy(room.out);
      if (room.clear(l.w, ANIM.room.hand, 0.04, m, l.flat) > far)
        far = BASE.copy(room.out).length();
      if (far < 1e-3) break;
      this.grab(i, a4.copy(l.w).add(BASE), 1, null);
      if (holds || l.flat) l.qw.copy(q4);
    }
    // Nor is it thrown off a wall faster than that comes, and a little.
    BASE.copy(l.w).sub(FROM);
    if (dt >= 0) {
      room.ease(push, BASE, room.speed, dt);
      this.grab(i, a4.copy(FROM).add(push), 1, null);
      if (holds || l.flat) l.qw.copy(q4);
    } else push.copy(BASE);
  }
  // The same for the elbow, which swings up beside it, round the line from the
  // shoulder, `a1`. Says how far it was moved since the last picture.
  prop(l, m, holds, was) {
    const { room } = m;
    if (m.air && m.high > 3 && !was.rest && !room.n) return 0;
    let up = max(0.045 * this.size, this.flesh[0] * 0.8) - this.above(l.e, m),
      by = 0,
      // The ground is quicker than an arm.
      quick = 2.5;
    // A wall beside it is the same as the ground under it.
    if (room.n && room.clear(l.e, ANIM.room.elbow, 0.04, m) > max(up, 1e-3)) {
      up = room.out.length();
      quick = 1;
      UPWARD.copy(room.out).multiplyScalar(1 / up);
    }
    if (up > 0) {
      a2.copy(l.e).sub(l.s);
      a2.addScaledVector(a1, -a2.dot(a1));
      // How high it gets on its way round, and where it is high enough.
      const p = a2.dot(UPWARD),
        q = a3.crossVectors(a1, a2).dot(UPWARD),
        r = sqrt(p * p + q * q),
        top = atan2(q, p),
        off = Math.acos(clamp((p + up) / max(r, 0.02), -1, 1)),
        one = wrap(top - off),
        two = wrap(top + off);
      by = abs(one) < abs(two) ? one : two;
      // Not from one side to the other.
      if (by * was.rest < 0 && abs(abs(one) - abs(two)) < 1)
        by = one + two - by;
    }
    const last = was.rest,
      most = (abs(by) < abs(last) ? 0.4 : quick) * l.most;
    was.rest = clamp(by, last - most, last + most);
    this.round(l, was.rest, holds);
    return abs(was.rest - last);
  }
  // A hand that is sent past its own shoulder is on the other side of it from
  // one picture to the next. It goes round instead, and is let go bit by bit:
  // but for one that is about to land, which has to be there in time. And no arm
  // but the one that strikes goes round its shoulder, or folds, as fast as it
  // likes.
  slow(l, i, was, holds, more) {
    const far = a1.copy(l.w).sub(l.s).length(),
      full = this.upper[i] + this.fore[i],
      dt = l.most / ANIM.reach.elbow,
      fast = l.rush === 1 ? 9 : ANIM.reach.hand * dt * (1 + 3 * l.rush) + more,
      bent = Math.acos(min(1, far / full)),
      fold = clamp(bent, was.fold - fast / 2, was.fold + fast / 2);
    a1.multiplyScalar(1 / far);
    a2.copy(was.sent).applyQuaternion(this.qc);
    const leap = Math.acos(clamp(a1.dot(a2), -1, 1));
    was.sent.copy(a1).applyQuaternion(q2.copy(this.qc).conjugate());
    was.held =
      leap > 0.5 + 30 * dt && far < 0.55 * full
        ? 1 - l.lands
        : max(0, was.held - dt / 0.1);
    a2.copy(was.way).applyQuaternion(this.qc);
    const turn = Math.acos(clamp(a1.dot(a2), -1, 1)),
      most = min(fast, was.held ? (l.most * 1.5) / was.held : 9);
    q3.copy(this.qc).conjugate();
    was.way.copy(a1).applyQuaternion(q3);
    was.fold = fold;
    if (turn <= most && fold === bent) return;
    q1.setFromUnitVectors(a2, a1);
    q2.identity().slerp(q1, min(1, most / max(1e-6, turn)));
    q4.copy(l.qw);
    a4.copy(a2).applyQuaternion(q2);
    // Right at the shoulder a hand does not get all the way to where it is sent.
    // Measured from where it got to, it would creep on while the picture is held.
    was.way.copy(a4).applyQuaternion(q3);
    a4.multiplyScalar(fold === bent ? far : full * cos(fold)).add(l.s);
    this.grab(i, a4, 1, null);
    if (holds) l.qw.copy(q4);
  }
  // Swings the elbow round the line from the shoulder to the wrist, `a1`.
  round(l, by, holds) {
    if (abs(by) < 1e-3) return;
    q1.setFromAxisAngle(a1, by);
    l.e.sub(l.s).applyQuaternion(q1).add(l.s);
    l.qa.premultiply(q1);
    l.qe.premultiply(q1);
    if (!holds) l.qw.premultiply(q1);
  }
  // How far the elbow has to stay behind so that it goes round that line by no
  // more than `most` in this picture, measured from how the arm `was`. A hand
  // that passes close to its shoulder, or turns to the other side of it, would
  // make it whip round.
  late(l, was, most) {
    bx.set(1, 0, 0).applyQuaternion(l.qa);
    a2.copy(was.line).applyQuaternion(this.qc);
    q1.setFromUnitVectors(a2, a1);
    a2.copy(was.hinge).applyQuaternion(this.qc).applyQuaternion(q1);
    const back = atan2(a3.crossVectors(bx, a2).dot(a1), bx.dot(a2));
    return back - clamp(back, -most, most);
  }
  // How far the elbow has to swing round `a1` to be out of the trunk, and the
  // forearm with it, which has to be out of the thighs as well.
  swing(l, i) {
    const e = WANT.copy(l.e);
    let turn = 0;
    for (let n = 0; n < 2; n++) {
      this.outside(a4.copy(e), i);
      a2.copy(PUSH);
      this.outside(a4.copy(e).lerp(l.w, 0.5), i);
      // The middle of the forearm goes half as far as the elbow.
      a3.copy(PUSH).multiplyScalar(2);
      this.astride(e, l.w);
      const p = a2.length(),
        q = a3.length(),
        r = PUSH.length(),
        all = p + q + r;
      if (all < 1e-4) break;
      a2.multiplyScalar(p / all).addScaledVector(a3, q / all);
      a2.addScaledVector(PUSH, r / all);
      a3.copy(e).sub(l.s);
      a3.addScaledVector(a1, -a3.dot(a1));
      const h = sqrt(a3.x * a3.x + a3.y * a3.y + a3.z * a3.z);
      if (h < 0.01) break;
      a2.add(a3);
      const side = bx.crossVectors(a3, a2).dot(a1),
        more = clamp(atan2(side, a3.dot(a2)), -0.9, 0.9) * smooth(h / 0.06);
      turn += more;
      e.sub(l.s).applyQuaternion(q1.setFromAxisAngle(a1, more)).add(l.s);
    }
    return clamp(turn, -1, 1);
  }
  // Moves `p` out of the trunk; PUSH says how far. Not straight away from the
  // middle: what is inside goes forward and to its own side.
  outside(p, i) {
    PUSH.set(0, 0, 0);
    const r = this.flesh[0] * 0.75,
      wide = this.girth[0] + r,
      deep = this.girth[1] + r;
    by.set(0, this.girth[2], 0).applyQuaternion(this.qc).add(this.chest);
    const long = by.length();
    by.multiplyScalar(1 / long);
    a3.copy(p).sub(this.p);
    const up = a3.dot(by),
      at = clamp(up / long, 0, 1),
      above = (up - at * long) / deep;
    if (abs(above) >= 1) return;
    bx.set(1, 0, 0).applyQuaternion(q2.copy(this.qh).slerp(this.qc, at));
    bx.addScaledVector(by, -bx.dot(by)).normalize();
    bz.crossVectors(bx, by);
    // Its ends are round.
    const full = sqrt(1 - above * above) + 0.01,
      cx = (i ? -0.4 : 0.4) * full,
      cz = -0.35 * full,
      x = a3.dot(bx) / wide - cx,
      z = a3.dot(bz) / deep - cz,
      d2 = max(1e-4, x * x + z * z),
      b = cx * x + cz * z,
      // 0 in the middle, 1 at the skin.
      n = d2 / (sqrt(b * b + d2 * (full * full - cx * cx - cz * cz)) - b),
      more = over(1 - n, 0.12) / max(n, 0.08);
    if (more <= 0) return;
    PUSH.copy(bx)
      .multiplyScalar(x * more * wide)
      .addScaledVector(bz, z * more * deep);
    p.add(PUSH);
  }
  // How far a forearm from `e` to `w` lies in a thigh. PUSH says what that is for
  // its elbow. What is inside goes out at the front.
  astride(e, w) {
    PUSH.set(0, 0, 0);
    const r = this.flesh[0] * 0.75 + this.flesh[1],
      u = bx.copy(w).sub(e),
      a = u.lengthSq();
    for (let i = 0; i < 2; i++) {
      const g = this.legs[i],
        v = by.copy(g.k).sub(g.h),
        x = bz.copy(e).sub(g.h),
        c = v.lengthSq(),
        b = u.dot(v),
        d = u.dot(x),
        f = v.dot(x),
        // Where the two are closest: this far down the thigh, which is round at
        // the knee, and down the forearm.
        t = min(1, (a * f - b * d) / max(1e-4, a * c - b * b)),
        s = clamp((b * t - d) / a, 0, 0.75);
      if (t < 0.1) continue;
      x.addScaledVector(u, s).addScaledVector(v, -t);
      const far = x.lengthSq();
      if (far > r * r) continue;
      v.copy(x)
        .addScaledVector(g.bent, 0.4 * r)
        .normalize();
      const at = x.dot(v),
        more = over(sqrt(max(0, at * at - far + r * r)) - at, 0.03);
      PUSH.addScaledVector(v, (more / (1 - s)) * smooth((t - 0.1) / 0.15));
    }
  }
  // The same for a hand and the thighs.
  beside(p) {
    PUSH.set(0, 0, 0);
    const r = this.flesh[0] * 0.75 + this.flesh[1];
    for (let i = 0; i < 2; i++) {
      const g = this.legs[i];
      a1.copy(g.k).sub(g.h);
      a2.copy(p).sub(g.h);
      // Round at the knee.
      const at = min(1, a2.dot(a1) / a1.lengthSq());
      if (at < 0.1) continue;
      a2.addScaledVector(a1, -at);
      const d = max(0.02, a2.length()),
        more = over(r - d, 0.02) * smooth((at - 0.1) / 0.15);
      a2.multiplyScalar(more / d);
      p.add(a2);
      PUSH.add(a2);
    }
  }
}
// Standing still on level ground.
export const STILL = {
  a: { mode: "ground" },
  root: QT(),
  at: V(),
  sim: V(),
  axis: V(0, 1, 0),
  v: V(),
  air: 0,
  sink: 0,
  flat: true,
  tilted: false,
};
