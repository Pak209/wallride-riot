// A bare blow shows the way of the limb that strikes, drawn from the places where
// the skater was drawn. Weapons have ribbons of their own (item-fx.js).
import * as T from "three";
import { min, max, clamp } from "../core/math.js";
import { COMBAT, WAKE } from "../core/config.js";
import { BEHIND, glow } from "./shapes.js";

const A = new T.Vector3(),
  B = new T.Vector3(),
  D = new T.Vector3(),
  E = new T.Vector3(),
  S = new T.Vector3(),
  V = new T.Vector3(),
  W = new T.Vector3();
// The way of a fist, a skate, a shoulder or an elbow to the place it hits: a
// thin ribbon that faces the camera, wide and white at the limb and nothing at
// the end. The faster the limb, the longer and wider. It lies behind the bodies.
const PLACES = 9, // that it remembers, a ninetieth of a second apart or more
  ALONG = 24; // and what is drawn of them
export class Streak {
  constructor(scene) {
    this.path = new Float32Array(PLACES * 3);
    this.times = new Float32Array(PLACES);
    this.line = new Float32Array(ALONG * 3);
    this.count = 0;
    this.left = 0; // 1 until it has landed, then on its way to 0
    this.wide = 0;
    this.color = new T.Color();
    this.pos = new Float32Array(ALONG * 9);
    this.col = new Float32Array(ALONG * 12);
    const g = (this.geo = new T.BufferGeometry());
    g.setAttribute("position", new T.BufferAttribute(this.pos, 3));
    g.setAttribute("color", new T.BufferAttribute(this.col, 4));
    const idx = [];
    for (let i = 0; i < ALONG - 1; i++)
      for (let e = 0; e < 2; e++) {
        const o = i * 3 + e;
        idx.push(o, o + 1, o + 3, o + 1, o + 4, o + 3);
      }
    g.setIndex(idx);
    this.mesh = new T.Mesh(
      g,
      glow({
        vertexColors: true,
        transparent: false,
        blending: T.CustomBlending,
        fog: false,
      }),
    );
    this.mesh.renderOrder = BEHIND;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }
  start(color, wide) {
    this.count = 0;
    this.left = 1;
    this.wide = wide;
    this.color.set(color);
  }
  // The limb is at `p` when its blow is `t` seconds old.
  add(p, t) {
    const { path, times } = this;
    if (this.count < 2 || times[0] - times[1] > 1 / 90) {
      path.copyWithin(3, 0, (PLACES - 1) * 3);
      times.copyWithin(1, 0, PLACES - 1);
      this.count = min(PLACES, this.count + 1);
    }
    p.toArray(path, 0);
    times[0] = t;
  }
  // Whoever it is meant for has moved on that far, and its way with him: what
  // counts is how it comes at him.
  carry(x, y, z) {
    const p = this.path;
    for (let i = 0; i < this.count * 3; i += 3)
      ((p[i] += x), (p[i + 1] += y), (p[i + 2] += z));
  }
  draw(camera) {
    const { path, times, count, line, pos, col, color: c, left } = this,
      span = count > 1 ? min(WAKE.lead * left, times[0] - times[count - 1]) : 0;
    this.mesh.visible = left > 0 && span > 0.004;
    if (!this.mesh.visible) return;
    // Round through the places it was drawn in, evenly in time: no longer than
    // it may be, and only since it last turned round, for that is the blow.
    let s = 0,
      long = 0,
      bend = 0,
      end = ALONG;
    for (let i = 0; i < ALONG; i++) {
      const t = times[0] - (span * i) / (ALONG - 1);
      while (s < count - 2 && times[s + 1] > t) s++;
      const u = clamp((times[s] - t) / (times[s] - times[s + 1] || 1), 0, 1),
        s0 = max(0, s - 1) * 3,
        s1 = s * 3,
        s3 = min(count - 1, s + 2) * 3;
      for (let k = 0; k < 3; k++) {
        const a0 = path[s0 + k],
          a1 = path[s1 + k],
          a2 = path[s1 + 3 + k],
          a3 = path[s3 + k];
        line[i * 3 + k] =
          a1 +
          0.5 *
            u *
            (a2 -
              a0 +
              u *
                (2 * a0 -
                  5 * a1 +
                  4 * a2 -
                  a3 +
                  u * (3 * (a1 - a2) + a3 - a0)));
      }
      if (!i) continue;
      A.fromArray(line, i * 3).sub(B.fromArray(line, i * 3 - 3));
      long += A.length();
      if (i > 1) bend += A.angleTo(D);
      D.copy(A);
      if (end === ALONG && (long > WAKE.most || bend > WAKE.bend))
        end = max(2, i);
    }
    for (let i = 0; i < ALONG; i++) {
      const f = min(1, i / (end - 1)),
        at = min(i, end - 1);
      E.fromArray(line, at * 3);
      D.fromArray(line, max(0, at - 1) * 3).sub(
        A.fromArray(line, min(end - 1, at + 1) * 3),
      );
      W.copy(camera.position).sub(E);
      S.crossVectors(D, W);
      const fast = D.length(),
        side = S.length() / max(1e-6, fast * W.length()),
        // Seen from its end it is a dot, and a limb that rests leaves nothing.
        w =
          0.5 *
          min(this.wide, long * 0.25) *
          (1 - f) *
          min(1, 0.4 + f * 9) *
          min(1, fast / 0.025) *
          min(1, side / 0.25),
        bright = (1 - f) * (0.4 + 0.6 * left);
      S.setLength(w);
      for (let e = 0; e < 3; e++) {
        const o = (i * 3 + e) * 4,
          mid = e === 1,
          white = mid ? 0.9 * max(0, 1 - f * 2.4) : 0;
        A.copy(E)
          .addScaledVector(S, e - 1)
          .toArray(pos, (i * 3 + e) * 3);
        col[o] = c.r + (1 - c.r) * white;
        col[o + 1] = c.g + (1 - c.g) * white;
        col[o + 2] = c.b + (1 - c.b) * white;
        col[o + 3] = min(1, bright * 1.8);
      }
    }
    this.geo.attributes.position.needsUpdate =
      this.geo.attributes.color.needsUpdate = true;
  }
  clear() {
    this.count = this.left = 0;
    this.mesh.visible = false;
  }
}

export class Wakes {
  constructor(scene, colors) {
    // Two ribbons each: a cross begins before what the jab left is gone, and Bo
    // shoves with both hands.
    this.of = colors.map(() => ({
      light: 0, // its colour, if it is not the skater's own
      of: -1, // which contact of which blow it is about
      on: false, // the limb is on its way there
      next: 0,
      both: false,
      by: null, // whom it is carried along with, and where he was
      x: 0,
      y: 0,
      z: 0,
      list: [new Streak(scene), new Streak(scene)],
    }));
  }
  // A hologram strikes in its own light; 0 is the skater's colour.
  paint(id, light) {
    this.of[id].light = light;
  }
  reset() {
    for (const q of this.of) {
      q.on = false;
      for (const w of q.list) w.clear();
    }
  }
  // The limb of `a` that strikes leaves its way behind it, from a moment before
  // the contact until that is drawn. Then it goes by the clock of the screen, for
  // the skaters stand still in a hit. `anim` knows which limb it is and where.
  update(a, anim, camera, real) {
    const q = this.of[a.id],
      k = anim.kick,
      mv = a.move,
      strikes =
        !!(mv && mv.dmg && !mv.gear && k.hit) &&
        a.hp > 0 &&
        anim.mt > k.s - WAKE.lead,
      of = strikes ? a.moveCount * 8 + k.n : -1,
      { limb, both } = k.ways[0];
    if (strikes && !k.set && of !== q.of) {
      const big = mv.heavy || mv.kb >= COMBAT.tumble || mv.up >= 7,
        wide = !big
          ? WAKE.light
          : limb > 3
            ? WAKE.body
            : limb > 1
              ? WAKE.skate
              : WAKE.fist;
      q.of = of;
      q.on = true;
      q.both = both;
      q.by = null;
      q.next = both ? 0 : 1 - q.next;
      for (let i = 0; i < 2; i++)
        if (both || i === q.next) q.list[i].start(q.light || a.c, wide);
    }
    if (of !== q.of) ((q.on = false), (q.of = -1));
    // On its way it goes along with whom it is meant for, else with its owner,
    // but not down with him: a dive is a blow by the way he falls.
    const by = q.on && k.on && !k.set ? k.who : a,
      same = q.by === by,
      dx = same ? by.rx - q.x : 0,
      dy = same && by !== a ? by.ry - q.y : 0,
      dz = same ? by.rz - q.z : 0;
    q.by = by;
    q.x = by.rx;
    q.y = by.ry;
    q.z = by.rz;
    for (let i = 0; i < 2; i++) {
      const w = q.list[i];
      if (!(w.left > 0)) continue;
      w.carry(dx, dy, dz);
      if (q.on && (q.both || i === q.next))
        w.add(anim.tip(q.both ? i : limb, V), anim.mt);
      else w.left -= real / WAKE.gone;
      w.draw(camera);
    }
    if (k.set) q.on = false;
  }
}
