// How much room a body has beside it. The rules keep the middle of a skater .45 m
// off a wall and know nothing of a head that leans over, of a shoulder that is
// thrown at it or of a bat. This looks once in every picture for the walls close
// by, and then says of any place in the body how far it has to go to be out of
// them. Far from walls, which is most of the time, it costs one look at what is
// solid near by and nothing else. Nothing here allocates once it is made.
import * as T from "three";
import { ANIM, WALL } from "../core/config.js";
import {
  within,
  wedgeTop,
  LIMIT,
  RADIUS,
  PERIMETER_TOP,
} from "../core/world.js";
import { over } from "./body.js";
import { spring } from "./springs.js";
import { abs, min, max, exp, sqrt, clamp, smooth } from "../core/math.js";

const MOST = 6, // walls at a time
  STEP = 0.45, // the rules lift him onto what is no higher than this
  TALL = 2.3, // nothing of him is higher up than that
  EDGE = RADIUS - 0.03,
  N = ANIM.room,
  P = new T.Vector3(),
  Q = new T.Quaternion(),
  WAY = new T.Vector3(),
  ALONG = new T.Vector3(),
  RISE = new T.Vector3(),
  SOLIDS = [],
  RAMPS = [];

export class Room {
  constructor() {
    this.n = 0; // how many walls there are
    this.near = false; // whether there were any in the last picture
    // Each is a level way off it, how far along that it is, what it is as long
    // and as high as, and how far before its end it is taken in.
    this.walls = Array.from({ length: MOST }, () => ({
      x: 0,
      z: 0,
      off: 0,
      mid: 0,
      half: 0,
      base: 0,
      top: 0,
      ends: 0,
      far: 0, // from the skater's middle
      wedge: null,
    }));
    // How far a place has to go to be out of all of them, in the world.
    this.out = new T.Vector3();
    this.speed = 0; // and how fast he comes towards those
    // The same by the four ways, for a few places, and how fast they come.
    this.most = new Float64Array(4);
    this.fast = new Float64Array(4);
    this.shift = new T.Vector3(); // how far the whole body is held off them
    this.soft = N.soft; // and how far before it touches that begins
    this.cut = new T.Vector3(); // and how much of its lean is not to be had
    this.less = new Float64Array(4); // that, each way with its speed
    // Whoever is thrown at a wall puts his hands on it. By the four ways: whether
    // that is so now, how much they are there, and for how long still.
    this.thrown = new Float64Array(4);
    this.time = new Float64Array(4); // seconds until his shoulders are there
    this.brace = new Float64Array(8);
    this.spot = new T.Vector3(); // where on it, seen from the root: the wrist
    this.off = new T.Vector3(); // and the way off the wall there
    this.up = new T.Vector3(); // and that of the fingers
    // Head and shoulders in a body that does not lean, as it was drawn last: from
    // these it is known how far the next one may.
    this.top = [0, 1, 2].map(() => new T.Vector3(0, 1.5, 0));
    // Where the places are that it is held off by, and how fast they move: hips,
    // shoulders, knees and head, one after the other.
    this.was = new Float64Array(36);
  }
  // Finds the walls round the place `p` of somebody who moves like `v`.
  look(p, v) {
    const { x, y, z } = p,
      near = N.near + N.ahead * sqrt(v.x * v.x + v.z * v.z);
    this.n = 0;
    for (const b of within(x - near, x + near, z - near, z + near, SOLIDS)) {
      const gx = abs(x - b.x) - b.hx,
        gz = abs(z - b.z) - b.hz;
      if (gx > near || gz > near || y > b.top - STEP || y + TALL < b.base)
        continue;
      // Past its corner it is the side he will be beside of, not the one that he
      // is about to pass. And when he is past all of it, it is the one that he
      // came along: a leg behind him is still beside that, and not in front of
      // the end of it.
      const dx = x < b.x ? -1 : 1,
        dz = z < b.z ? -1 : 1,
        tx = this.until(gx, -dx * v.x),
        tz = this.until(gz, -dz * v.z),
        past = tx === 99 && tz === 99,
        more = past ? abs(v.z) - abs(v.x) : 0;
      if (tx > tz || (tx === tz && (abs(more) > 1 ? more > 0 : gx > gz)))
        this.add(dx, 0, dx * b.x + b.hx, gx, b.z, b.hz, b.base, b.top, v.z);
      else this.add(0, dz, dz * b.z + b.hz, gz, b.x, b.hx, b.base, b.top, v.x);
    }
    within(x - near, x + near, z - near, z + near, RAMPS, "wedges");
    for (const w of RAMPS) {
      const dx = x - w.x,
        dz = z - w.z,
        on = w.axis === "x",
        gap = on ? abs(dz) - w.hz : abs(dx) - w.hx;
      if (gap > near || gap < 0.2) continue;
      if ((on ? abs(dx) - w.hx : abs(dz) - w.hz) > near) continue;
      if (y > wedgeTop(w, x, z) - 0.2) continue;
      if (on) {
        const s = dz < 0 ? -1 : 1;
        this.add(0, s, s * w.z + w.hz, gap, w.x, w.hx, 0, w.top, v.x, w);
      } else {
        const s = dx < 0 ? -1 : 1;
        this.add(s, 0, s * w.x + w.hx, gap, w.z, w.hz, 0, w.top, v.z, w);
      }
    }
    // Nobody is outside, but for a body that is only being tried.
    const L = LIMIT + RADIUS,
      gx = L - abs(x),
      gz = L - abs(z);
    if (gx < near && gx > -1)
      this.add(x > 0 ? -1 : 1, 0, -L, gx, 0, L, 0, PERIMETER_TOP, 0);
    if (gz < near && gz > -1)
      this.add(0, z > 0 ? -1 : 1, -L, gz, 0, L, 0, PERIMETER_TOP, 0);
  }
  // Seconds until he is level with a side `gap` metres away.
  until(gap, speed) {
    return gap < EDGE ? 0 : speed > 0.5 ? (gap - EDGE) / speed : 99;
  }
  add(x, z, off, far, mid, half, base, top, along, wedge = null) {
    let w = this.walls[this.n];
    if (this.n < MOST) this.n++;
    else {
      w = this.walls[0];
      for (const q of this.walls) if (q.far > w.far) w = q;
      if (w.far < far) return;
    }
    w.x = x;
    w.z = z;
    w.off = off;
    w.far = far;
    w.mid = mid;
    w.half = half;
    w.base = base || -9;
    w.top = top;
    w.ends = 0.15 + N.ahead * abs(along);
    w.wedge = wedge;
  }
  // How much of the wall `w` there is at a place in the world: all of it beside
  // it, and less and less before it begins, after it has ended and above it.
  part(w, p) {
    const along = abs((w.x ? p.z : p.x) - w.mid) - w.half,
      top = w.wedge ? wedgeTop(w.wedge, p.x, p.z) : w.top,
      high = max(p.y - top, w.base - p.y);
    if (along >= w.ends || high >= 0.3) return 0;
    if (along <= 0 && high <= 0) return 1;
    return (1 - smooth(along / w.ends)) * (1 - smooth(high / 0.3));
  }
  // Puts a place of the body, seen from its root, into the world: on a wall the
  // whole body is moved up to it, see `Animator.write`.
  place(p, m) {
    P.copy(p).applyQuaternion(m.root).add(m.at);
    const wall = m.s[12] * ANIM.reach.wall;
    P.x -= m.wx * wall;
    P.z -= m.wz * wall;
    return P;
  }
  // How far the place `p`, with `r` metres of flesh round it, has to go to be out
  // of every wall: `out`, seen from the root as `p` is. It begins `soft` metres
  // before it touches, and sooner when he comes fast, unless it is `sent` there.
  // Returns how far that is.
  clear(p, r, soft, m, sent = 0) {
    const { out } = this;
    out.set(0, 0, 0);
    this.speed = 0;
    if (!this.n) return 0;
    this.place(p, m);
    for (let i = 0; i < this.n; i++) {
      const w = this.walls[i],
        deep = w.off + r - P.x * w.x - P.z * w.z,
        fast = -(m.go.x * w.x + m.go.z * w.z),
        first = soft + clamp(fast, 0, 20) * N.slows * (1 - sent);
      if (deep <= -first) continue;
      this.speed = max(this.speed, fast);
      const by = over(deep, first) * this.part(w, P);
      out.x += w.x * by;
      out.z += w.z * by;
    }
    const far = sqrt(out.x * out.x + out.z * out.z);
    if (far) out.applyQuaternion(Q.copy(m.root).conjugate());
    return far;
  }
  // Takes a limb's way off a wall from what it was, `push`, towards what it should
  // be, `want`: no faster than the wall comes, `fast`, and a little, and softly
  // home when that ends.
  ease(push, want, fast, dt) {
    const back = want.lengthSq() < push.lengthSq();
    want.sub(push);
    if (back) want.multiplyScalar(1 - exp(-N.home * dt));
    else want.clampLength(0, (N.give + fast) * dt);
    push.add(want);
  }
  // The same for several places of a body that is held off as a whole: takes the
  // most of each way. The faster place `i` comes, the earlier it is slowed down.
  take(i, p, r, m, dt) {
    const { was } = this;
    this.place(p, m);
    i *= 6;
    if (dt)
      for (let k = 0; k < 3; k++) {
        const now = k ? (k > 1 ? P.z : P.y) : P.x;
        was[i + 3 + k] = dt < 0 ? 0 : (now - was[i + k]) / dt;
        was[i + k] = now;
      }
    for (let j = 0; j < this.n; j++) {
      const w = this.walls[j],
        deep = w.off + r - P.x * w.x - P.z * w.z,
        fast = -(was[i + 3] * w.x + was[i + 5] * w.z),
        soft = this.soft + clamp(fast, 0, 20) * N.brake;
      if (deep <= -soft - 0.6) continue;
      const k = w.x ? (w.x > 0 ? 0 : 1) : w.z > 0 ? 2 : 3;
      this.most[k] = max(this.most[k], over(deep, soft) * this.part(w, P));
      this.fast[k] = max(this.fast[k], fast);
      if ((i !== 6 && i !== 12) || this.rides(m.a, w)) continue;
      // Its shoulders will be there in a moment, or are.
      const time = max(0, -deep) / max(fast, 1),
        now =
          smooth((fast - 4) / 3) * (1 - smooth((time - N.sees + 0.05) / 0.05));
      this.time[k] = min(this.time[k], time);
      this.thrown[k] = max(
        this.thrown[k],
        max(now, smooth((deep - 0.1) / 0.1)) * this.part(w, P),
      );
    }
  }
  // Whether he may be about to ride the wall `w`, as the rules have it: in the air
  // any will do; on the ground he would be on it by now if he wanted to, when it
  // is as near as that. The wall does not stop him then, and he needs no hand.
  rides(a, w) {
    if (a.mode !== "ground" && a.mode !== "air") return true;
    if (a.dodgeT > 0 || a.engage || a.stun > 0 || a.down > 0) return false;
    if (a.vx * a.vx + a.vz * a.vz < WALL.min * WALL.min) return false;
    if (a.mode === "air") return !(a.wallCool > 0);
    const into = -(a.vx * w.x + a.vz * w.z);
    return (
      w.far > RADIUS + WALL.reach ||
      (a.boosting && into > 0.35 * sqrt(a.vx * a.vx + a.vz * a.vz))
    );
  }
  // How far the body that has just been solved has to be moved to be outside with
  // hips, shoulders, head and knees. It comes on as fast as the body does, and
  // goes home softly.
  hold(b, m, dt, snap) {
    const { most, shift } = this,
      // Whoever is thrown flat against it is as near as his flesh lets him.
      flat = m.a.splat > 0,
      k = b.size * (flat ? N.flat : 1);
    this.soft = flat ? N.soft * 0.4 : N.soft;
    // The first time that there is one, nobody knows how fast it comes.
    const t = snap || !this.near ? -1 : dt;
    this.near = this.n > 0;
    if (!this.n && !shift.x && !shift.z) return false;
    const wx = shift.x,
      wz = shift.z;
    most.fill(0);
    this.fast.fill(0);
    this.thrown.fill(0);
    this.time.fill(9);
    if (this.n && m.mode !== "grind") {
      // What it was moved by for the last picture is in it already.
      m.at.x -= wx;
      m.at.z -= wz;
      this.take(0, b.p, N.hips * k, m, t);
      for (let i = 0; i < 2; i++) {
        this.take(1 + i, b.arms[i].s, N.shoulder * k, m, t);
        this.take(3 + i, b.legs[i].k, N.knee * k, m, t);
      }
      this.take(5, b.crown, N.head * k, m, t);
      m.at.x += wx;
      m.at.z += wz;
    }
    for (let i = 0; i < 4; i++) {
      // Whoever rides it has something else to do with his hands.
      const s = this.brace,
        rides = m.mode === "wall",
        on = rides ? 0 : this.thrown[i];
      s[i + 4] = snap || rides ? 0 : on > 0.5 ? N.holds : max(0, s[i + 4] - dt);
      // It gets there with him, and has more time for it when he is slow.
      const before = s[i],
        takes = clamp(this.time[i], N.takes, N.sees);
      s[i] = snap
        ? 0
        : clamp(s[i + 4] ? 1 : on, s[i] - dt / N.lets, s[i] + dt / takes);
      // With his weight on that arm his knees give as well.
      if (before < 1 && s[i] === 1) m.give(min(this.fast[i], 14) * N.knees);
    }
    const left = snap ? 0 : exp(-(flat ? N.press : N.home) * dt);
    shift.x = this.go(0, wx, left, snap ? 9 : dt);
    shift.z = this.go(2, wz, left, snap ? 9 : dt);
    m.at.x += shift.x - wx;
    m.at.z += shift.z - wz;
    return abs(shift.x - wx) + abs(shift.z - wz) > 1e-4;
  }
  // No faster than it comes, and a little: a wall may be there all of a sudden,
  // round a corner.
  go(i, was, left, dt) {
    const { most, fast } = this,
      to = clamp(
        most[i] - most[i + 1],
        was - (N.give + fast[i + 1]) * dt,
        was + (N.give + fast[i]) * dt,
      );
    if (abs(to) >= abs(was) || to * was < 0) return to;
    const now = to + (was - to) * left;
    return abs(now) < 1e-4 ? 0 : now;
  }
  // What is left to lean against of a push `by`, along x (`i` 0) or z (2): the
  // wall that stops him holds him up, too.
  props(by, i) {
    return by * (1 - N.props * this.brace[by > 0 ? i : i + 1]);
  }
  // How much the hand of an arm on side `s` (1 left) is on a wall whose shoulder
  // is at `p`, or on its way there while that is out of reach; `spot`, `off` and
  // `up` say where and how. `qc`: how the chest is
  // turned, for a hand gets to the wall beside it or ahead of it, not to one
  // behind.
  rests(p, s, qc, m) {
    let best = 0;
    if (!this.n) return 0;
    this.place(p, m);
    for (let i = 0; i < this.n; i++) {
      const w = this.walls[i],
        k = w.x ? (w.x > 0 ? 0 : 1) : w.z > 0 ? 2 : 3,
        far = P.x * w.x + P.z * w.z - w.off;
      let on = this.brace[k];
      if (!on || far > 1.8) continue;
      WAY.set(w.x, 0, w.z).applyQuaternion(Q.copy(m.root).conjugate());
      ALONG.copy(WAY).applyQuaternion(Q.copy(qc).conjugate());
      on *=
        smooth((0.1 - 0.8 * s * ALONG.x - 0.9 * ALONG.z) / 0.5) *
        (1 - smooth((far - 1.2) / 0.6)) *
        this.part(w, P);
      if (on <= best) continue;
      best = on;
      this.off.copy(WAY);
      RISE.set(0, 1, 0).applyQuaternion(Q.copy(m.root).conjugate());
      // Ahead of the shoulder on a wall beside him, and out from it on one in
      // front: so far that the elbow is never folded up.
      ALONG.set(0, 0, 1).addScaledVector(WAY, -WAY.z);
      const front = smooth((abs(WAY.z) - 0.5) / 0.4),
        wide = sqrt(max(0.02, 0.09 - far * far));
      ALONG.multiplyScalar(1 - front);
      ALONG.x += s * front * 0.5;
      ALONG.addScaledVector(WAY, -ALONG.dot(WAY));
      this.up
        .copy(RISE)
        .addScaledVector(ALONG, 0.5 * (1 - front))
        .normalize();
      this.spot
        .copy(p)
        .addScaledVector(WAY, 0.06 - far)
        .addScaledVector(ALONG, wide)
        .addScaledVector(RISE, front * 0.1 - 0.05);
    }
    return best;
  }
  // How much of the lean that is felt there is no room for. `x` and `z`: that
  // lean, as slopes; the body stands at `m.at` and is as tall as it was last.
  lean(x, z, m, dt, snap) {
    const { cut, less } = this;
    cut.set(0, 0, 0);
    if (this.n && m.air < 1) this.tall(x, z, m);
    if (snap) ((less[0] = cut.x), (less[2] = cut.z), (less[1] = less[3] = 0));
    spring(less, 0, cut.x, N.stiff, 1, dt);
    spring(less, 2, cut.z, N.stiff, 1, dt);
    cut.set(less[0], 0, less[2]);
  }
  tall(x, z, m) {
    const { cut } = this,
      steep = sqrt(1 + x * x + z * z);
    Q.copy(m.root);
    for (let i = 0; i < this.n; i++) {
      const w = this.walls[i],
        to = -(x * w.x + z * w.z);
      if (to <= 0) continue;
      const v = -(m.go.x * w.x + m.go.z * w.z),
        far = m.at.x * w.x + m.at.z * w.z - w.off,
        // Where it will be in a few pictures; the rules let it come so near.
        room = max(min(far, RADIUS), far - max(0, v) * N.early) + N.lean;
      let most = 9,
        here = 0;
      for (let k = 0; k < 3; k++) {
        P.copy(this.top[k]).applyQuaternion(Q);
        const on = P.x * w.x + P.z * w.z,
          tall = max(0.5, P.y),
          r = k ? N.shoulder : N.head;
        most = min(most, (room - r + on) / tall);
        if (!k) here = this.part(w, P.add(m.at));
      }
      const may = clamp(most, 0, 0.9) * steep,
        less = over(to - may, 0.08) * here * (1 - m.air);
      cut.x += w.x * less;
      cut.z += w.z * less;
    }
  }
  // Remembers head and shoulders for that. `INV`: turns the body upright.
  keep(b, upright) {
    this.top[0].copy(b.crown).applyQuaternion(upright);
    this.top[1].copy(b.arms[0].s).applyQuaternion(upright);
    this.top[2].copy(b.arms[1].s).applyQuaternion(upright);
  }
}
