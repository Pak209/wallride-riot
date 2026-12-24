// Pooled building blocks for item effects: lightning, drifting shapes and the
// ribbon behind a swung or thrown weapon. Nothing here allocates during play.
import * as T from "three";
import { sin, max, min, PI } from "../core/math.js";
const A = new T.Vector3(),
  B = new T.Vector3(),
  D = new T.Vector3(),
  E = new T.Vector3(),
  W = new T.Vector3(),
  Q = new T.Quaternion(),
  R = new T.Quaternion(),
  S = new T.Vector3(),
  M = new T.Matrix4(),
  Z = new T.Vector3(0, 0, 1),
  C = new T.Color(),
  HID = new T.Matrix4().makeScale(0, 0, 0);
// Light that belongs behind the bodies is drawn after the arena and before the
// skaters: whatever they cover of it is gone, wherever it is, so it never lies
// over a face. The renderer puts a material there that is not `transparent` but
// has a blending of its own.
export const BEHIND = 1,
  BODY = 2;
export const forward = (o) =>
  o.traverse((m) => m.isMesh && (m.renderOrder = BODY));
export const glow = (o) =>
  new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    ...o,
  });

// Flat shapes that face the camera and drift: hearts, bolts and embers.
export class Motes {
  constructor(scene, geo, n = 60) {
    this.n = n;
    this.i = 0;
    this.live = 0;
    this.d = new Float32Array(n * 11); // x y z vx vy vz life max size lift spin
    this.mesh = new T.InstancedMesh(geo, glow({ opacity: 0.95 }), n);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    for (let i = 0; i < n; i++)
      (this.mesh.setMatrixAt(i, HID), this.mesh.setColorAt(i, C.set(0xffffff)));
    scene.add(this.mesh);
  }
  add(x, y, z, vx, vy, vz, life, size, color, lift = 0, spin = 0) {
    const i = this.i,
      d = this.d,
      o = i * 11;
    this.i = (i + 1) % this.n;
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = z;
    d[o + 3] = vx;
    d[o + 4] = vy;
    d[o + 5] = vz;
    d[o + 6] = d[o + 7] = life;
    d[o + 8] = size;
    d[o + 9] = lift;
    d[o + 10] = spin;
    this.mesh.setColorAt(i, C.set(color));
    this.mesh.instanceColor.needsUpdate = true;
    this.live = max(this.live, life);
  }
  update(dt, camera) {
    this.live -= dt;
    this.mesh.visible = this.live > 0;
    if (!this.mesh.visible) return;
    const d = this.d,
      drag = Math.exp(-1.3 * dt);
    for (let i = 0; i < this.n; i++) {
      const o = i * 11;
      if (d[o + 6] <= 0) continue;
      d[o + 6] -= dt;
      if (d[o + 6] <= 0) {
        this.mesh.setMatrixAt(i, HID);
        continue;
      }
      d[o + 4] += d[o + 9] * dt;
      for (let k = 0; k < 3; k++) {
        d[o + 3 + k] *= drag;
        d[o + k] += d[o + 3 + k] * dt;
      }
      const k = d[o + 6] / d[o + 7],
        near = A.set(d[o], d[o + 1], d[o + 2]).distanceTo(camera.position),
        w =
          d[o + 8] *
          min(1, (1 - k) * 8) *
          min(1, k * 2.4) *
          max(0, min(1, (near - 1.5) / 5)); // shrink before they fill the lens
      Q.copy(camera.quaternion).multiply(
        R.setFromAxisAngle(Z, d[o + 10] * (1 - k)),
      );
      this.mesh.setMatrixAt(
        i,
        M.compose(A.set(d[o], d[o + 1], d[o + 2]), Q, S.setScalar(w)),
      );
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  clear() {
    this.live = 0;
    for (let i = 0; i < this.n; i++) {
      this.d[i * 11 + 6] = 0;
      this.mesh.setMatrixAt(i, HID);
    }
  }
}
export function heart() {
  const s = new T.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(-0.75, 0.02, -0.5, 0.55, -0.22, 0.5);
  s.bezierCurveTo(-0.08, 0.48, 0, 0.36, 0, 0.25);
  s.bezierCurveTo(0, 0.36, 0.08, 0.48, 0.22, 0.5);
  s.bezierCurveTo(0.5, 0.55, 0.75, 0.02, 0, -0.5);
  return new T.ShapeGeometry(s, 6);
}
export function boltShape() {
  const s = new T.Shape();
  [
    [0.12, 0.5],
    [-0.3, -0.06],
    [-0.04, -0.06],
    [-0.14, -0.5],
    [0.3, 0.1],
    [0.03, 0.1],
  ].forEach(([x, y], i) => s[i ? "lineTo" : "moveTo"](x, y));
  return new T.ShapeGeometry(s);
}
// A four-pointed spark, longer than it is wide.
export function ember() {
  const s = new T.Shape();
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * 2 * PI,
      r = i % 2 ? 0.17 : i % 4 ? 0.34 : 0.62;
    s[i ? "lineTo" : "moveTo"](sin(t) * r, sin(t + PI / 2) * r);
  }
  return new T.ShapeGeometry(s);
}

// Jagged lightning between two points, redrawn many times a second.
export class Lightning {
  constructor(scene, n = 14, segs = 7) {
    this.n = n;
    this.segs = segs;
    this.i = 0;
    this.live = 0;
    this.t = 0;
    this.d = new Float32Array(n * 9); // ax ay az bx by bz life max width
    const verts = n * (segs + 1) * 2;
    this.pos = new Float32Array(verts * 3);
    this.col = new Float32Array(verts * 4);
    const g = (this.geo = new T.BufferGeometry());
    g.setAttribute("position", new T.BufferAttribute(this.pos, 3));
    g.setAttribute("color", new T.BufferAttribute(this.col, 4));
    const idx = [];
    for (let b = 0; b < n; b++)
      for (let s = 0; s < segs; s++) {
        const o = (b * (segs + 1) + s) * 2;
        idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      }
    g.setIndex(idx);
    this.mesh = new T.Mesh(
      g,
      glow({ vertexColors: true, blending: T.AdditiveBlending }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }
  add(ax, ay, az, bx, by, bz, color, width = 0.07, life = 0.16) {
    const o = this.i * 9;
    this.d.set([ax, ay, az, bx, by, bz, life, life, width], o);
    C.set(color).lerp(WHITE, 0.35);
    const first = this.i * (this.segs + 1) * 2;
    for (let v = 0; v < (this.segs + 1) * 2; v++) {
      const c = (first + v) * 4;
      this.col[c] = C.r;
      this.col[c + 1] = C.g;
      this.col[c + 2] = C.b;
    }
    this.i = (this.i + 1) % this.n;
    this.live = max(this.live, life);
    this.t = 0;
  }
  update(dt, camera) {
    this.live -= dt;
    this.mesh.visible = this.live > 0;
    if (!this.mesh.visible) return;
    this.t -= dt;
    const jump = this.t <= 0;
    if (jump) this.t = 0.035;
    for (let b = 0; b < this.n; b++) {
      const o = b * 9,
        first = b * (this.segs + 1) * 2,
        was = this.d[o + 6];
      if (was <= -1) continue;
      this.d[o + 6] = was - dt;
      const k = max(0, this.d[o + 6] / this.d[o + 7]);
      if (!k) this.d[o + 6] = -1;
      for (let v = 0; v < (this.segs + 1) * 2; v++)
        this.col[(first + v) * 4 + 3] = k;
      if (!jump) continue;
      A.fromArray(this.d, o);
      B.fromArray(this.d, o + 3);
      D.subVectors(B, A);
      const long = D.length();
      W.subVectors(camera.position, A).cross(D).normalize();
      for (let s = 0; s <= this.segs; s++) {
        const f = s / this.segs,
          loose = sin(f * PI) * long * 0.17,
          w = this.d[o + 8] * (0.35 + sin(f * PI) * 0.65);
        E.copy(A).addScaledVector(D, f);
        E.x += (Math.random() - 0.5) * 2 * loose;
        E.y += (Math.random() - 0.5) * 2 * loose;
        E.z += (Math.random() - 0.5) * 2 * loose;
        S.copy(E)
          .addScaledVector(W, w)
          .toArray(this.pos, (first + s * 2) * 3);
        S.copy(E)
          .addScaledVector(W, -w)
          .toArray(this.pos, (first + s * 2 + 1) * 3);
      }
    }
    this.geo.attributes.position.needsUpdate =
      this.geo.attributes.color.needsUpdate = true;
  }
  clear() {
    this.live = 0;
    for (let b = 0; b < this.n; b++) this.d[b * 9 + 6] = -1;
  }
}
const WHITE = new T.Color(0xffffff);

// Ribbon between the two ends of a weapon. A swing lasts only a few frames, so
// the path is smoothed between them.
const KEEP = 9,
  FINE = 4;
export class Blade {
  constructor(scene) {
    const n = (this.n = (KEEP - 1) * FINE + 1);
    this.path = new Float32Array(KEEP * 6);
    this.heat = new Float32Array(KEEP);
    this.pos = new Float32Array(n * 6);
    this.col = new Float32Array(n * 8);
    const g = (this.geo = new T.BufferGeometry());
    g.setAttribute("position", new T.BufferAttribute(this.pos, 3));
    g.setAttribute("color", new T.BufferAttribute(this.col, 4));
    const idx = [];
    for (let i = 0; i < n - 1; i++)
      idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(idx);
    this.mesh = new T.Mesh(
      g,
      glow({ vertexColors: true, blending: T.AdditiveBlending }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.color = new T.Color();
    this.fresh = true;
    this.acc = 0;
    scene.add(this.mesh);
  }
  // `a` and `b` are the inner and outer ends in the world.
  update(dt, on, a, b) {
    const p = this.path,
      h = this.heat;
    if (!on && !this.mesh.visible) return void (this.fresh = true);
    if (this.fresh)
      for (let i = 0; i < KEEP; i++) {
        a.toArray(p, i * 6);
        b.toArray(p, i * 6 + 3);
        h[i] = 0;
      }
    this.fresh = false;
    this.acc += dt;
    if (this.acc > 1 / 75) {
      this.acc = 0;
      p.copyWithin(6, 0, p.length - 6);
      h.copyWithin(1, 0, KEEP - 1);
    }
    a.toArray(p, 0);
    b.toArray(p, 3);
    h[0] = on ? 1 : 0;
    let any = false;
    const c = this.color;
    for (let i = 0; i < this.n; i++) {
      const s = min(KEEP - 2, (i / FINE) | 0),
        t = i / FINE - s,
        s0 = max(0, s - 1) * 6,
        s1 = s * 6,
        s2 = (s + 1) * 6,
        s3 = min(KEEP - 1, s + 2) * 6;
      for (let k = 0; k < 6; k++) {
        const a0 = p[s0 + k],
          a1 = p[s1 + k],
          a2 = p[s2 + k],
          a3 = p[s3 + k];
        this.pos[i * 6 + k] =
          a1 +
          0.5 *
            t *
            (a2 -
              a0 +
              t *
                (2 * a0 -
                  5 * a1 +
                  4 * a2 -
                  a3 +
                  t * (3 * (a1 - a2) + a3 - a0)));
      }
      const f = i / (this.n - 1),
        warm = h[s] + (h[s + 1] - h[s]) * t,
        alpha = warm * (1 - f) * (1 - f);
      if (alpha > 0.01) any = true;
      for (let e = 0; e < 2; e++) {
        const o = (i * 2 + e) * 4,
          white = e ? 0.55 * (1 - f) : 0;
        this.col[o] = c.r + (1 - c.r) * white;
        this.col[o + 1] = c.g + (1 - c.g) * white;
        this.col[o + 2] = c.b + (1 - c.b) * white;
        this.col[o + 3] = alpha * (e ? 0.95 : 0.12);
      }
    }
    this.mesh.visible = any || on;
    this.geo.attributes.position.needsUpdate =
      this.geo.attributes.color.needsUpdate = true;
  }
  clear() {
    this.fresh = true;
    this.mesh.visible = false;
  }
}
