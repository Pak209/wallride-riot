// Pooled effects: nothing here allocates during play.
import * as T from "three";
import { sin, cos, abs, max, min, PI, clamp, lerp } from "../core/math.js";
import { Tells } from "./tell.js";
const V = new T.Vector3(),
  Q = new T.Quaternion(),
  S = new T.Vector3(),
  M = new T.Matrix4(),
  Z = new T.Vector3(0, 0, 1),
  C = new T.Color(),
  HID = new T.Matrix4().makeScale(0, 0, 0);
class Sparks {
  constructor(scene, n = 260) {
    this.n = n;
    this.i = 0;
    this.d = new Float32Array(n * 9); // x y z vx vy vz life max size
    this.mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshBasicMaterial(),
      n,
    );
    this.mesh.frustumCulled = false;
    for (let i = 0; i < n; i++)
      (this.mesh.setMatrixAt(i, HID), this.mesh.setColorAt(i, C.set(0xffffff)));
    scene.add(this.mesh);
  }
  add(x, y, z, vx, vy, vz, life, size, color) {
    const i = this.i,
      o = i * 9,
      d = this.d;
    this.i = (i + 1) % this.n;
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = z;
    d[o + 3] = vx;
    d[o + 4] = vy;
    d[o + 5] = vz;
    d[o + 6] = d[o + 7] = life;
    d[o + 8] = size;
    this.mesh.setColorAt(i, C.set(color));
    this.mesh.instanceColor.needsUpdate = true;
  }
  update(dt) {
    const d = this.d;
    for (let i = 0; i < this.n; i++) {
      const o = i * 9;
      if (d[o + 6] <= 0) continue;
      d[o + 6] -= dt;
      if (d[o + 6] <= 0) {
        this.mesh.setMatrixAt(i, HID);
        continue;
      }
      d[o + 4] -= 26 * dt;
      d[o] += d[o + 3] * dt;
      d[o + 1] = max(0.03, d[o + 1] + d[o + 4] * dt);
      d[o + 2] += d[o + 5] * dt;
      V.set(d[o + 3], d[o + 4], d[o + 5]);
      const sp = V.length(),
        k = d[o + 6] / d[o + 7],
        w = d[o + 8] * k;
      Q.setFromUnitVectors(Z, V.multiplyScalar(1 / (sp || 1)));
      M.compose(
        V.set(d[o], d[o + 1], d[o + 2]),
        Q,
        S.set(w, w, w + sp * 0.035 * k),
      );
      this.mesh.setMatrixAt(i, M);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
// Motes that drift round a skater wearing an aura. Flat squares, so a crowd of
// them stays cheap.
class Motes {
  constructor(scene, n = 200) {
    this.n = n;
    this.i = 0;
    this.d = new Float32Array(n * 9); // x y z vx vy vz life max size
    this.mesh = new T.InstancedMesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({ side: T.DoubleSide }),
      n,
    );
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    for (let i = 0; i < n; i++)
      (this.mesh.setMatrixAt(i, HID), this.mesh.setColorAt(i, C.set(0xffffff)));
    scene.add(this.mesh);
  }
  add(x, y, z, look, size) {
    const i = this.i,
      o = i * 9,
      d = this.d,
      t = Math.random() * 2 * PI,
      s = look.spread;
    this.i = (i + 1) % this.n;
    d[o] = x + sin(t) * 0.55;
    d[o + 1] = y + (look.rise < 0 ? 1.9 : 0.1) + Math.random() * 0.9;
    d[o + 2] = z + cos(t) * 0.55;
    d[o + 3] = cos(t) * s;
    d[o + 4] = look.rise * (0.6 + Math.random() * 0.8);
    d[o + 5] = -sin(t) * s;
    d[o + 6] = d[o + 7] = 0.6 + Math.random() * 0.6;
    d[o + 8] = size * (0.6 + Math.random() * 0.7);
    this.mesh.setColorAt(i, C.set(look.colors[Math.random() < 0.5 ? 0 : 1]));
    this.mesh.instanceColor.needsUpdate = true;
    this.mesh.visible = true;
  }
  update(dt, camera) {
    if (!this.mesh.visible) return;
    const d = this.d;
    let live = false;
    for (let i = 0; i < this.n; i++) {
      const o = i * 9;
      if (d[o + 6] <= 0) continue;
      d[o + 6] -= dt;
      if (d[o + 6] <= 0) {
        this.mesh.setMatrixAt(i, HID);
        continue;
      }
      live = true;
      d[o] += d[o + 3] * dt;
      d[o + 1] += d[o + 4] * dt;
      d[o + 2] += d[o + 5] * dt;
      const k = d[o + 6] / d[o + 7],
        w = d[o + 8] * min(1, k * 2, (1 - k) * 6);
      Q.setFromAxisAngle(Z, i + k * 3).premultiply(camera.quaternion);
      M.compose(V.set(d[o], d[o + 1], d[o + 2]), Q, S.set(w, w, w));
      this.mesh.setMatrixAt(i, M);
    }
    this.mesh.visible = live;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
// Wheel light ribbon behind each skater.
class Trail {
  constructor(scene, color, n = 26) {
    this.n = n;
    this.pos = new Float32Array(n * 6);
    this.col = new Float32Array(n * 8);
    this.geo = new T.BufferGeometry();
    this.geo.setAttribute("position", new T.BufferAttribute(this.pos, 3));
    this.geo.setAttribute("color", new T.BufferAttribute(this.col, 4));
    const idx = [];
    for (let i = 0; i < n - 1; i++)
      idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    this.geo.setIndex(idx);
    this.mesh = new T.Mesh(
      this.geo,
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    this.mesh.frustumCulled = false;
    this.own = new T.Color(color);
    this.c = this.own;
    this.c2 = this.own;
    this.prism = false;
    this.heat = 0;
    this.acc = 0;
    this.loud = 0;
    scene.add(this.mesh);
  }
  // `colors` is null for the skater's own colour, "prism", or [near, far].
  // `loud` is 0 to 2: wider and brighter.
  paint(colors, loud = 0) {
    this.loud = loud;
    this.prism = colors === "prism";
    const two = Array.isArray(colors);
    this.c = two
      ? new T.Color(colors[0])
      : this.prism
        ? new T.Color()
        : this.own;
    this.c2 = two ? new T.Color(colors[1]) : this.c;
  }
  update(a, x, y, z, dt) {
    const lit =
      a.hp &&
      !a.stun &&
      (a.boosting ||
        a.sliding ||
        a.mode === "wall" ||
        a.mode === "grind" ||
        a.dashT > 0 ||
        a.flip > 0 ||
        a.turboT > 0 ||
        a.speed > 18.5 ||
        a.kickT > 0);
    this.heat += ((lit ? 1 : 0) - this.heat) * min(1, dt * (lit ? 16 : 5));
    this.mesh.visible = this.heat > 0.02;
    const p = this.pos;
    this.acc += dt;
    if (this.acc > 1 / 60) {
      this.acc = 0;
      p.copyWithin(6, 0, p.length - 6);
    }
    const w = (0.06 + 0.02 * a.flow) * (1 + this.loud * 0.75);
    const wall = a.mode === "wall";
    const ox = wall ? 0 : cos(a.yaw) * w,
      oz = wall ? 0 : -sin(a.yaw) * w,
      oy = wall ? w : 0;
    if (wall) ((x -= a.wnx * 0.38), (z -= a.wnz * 0.38));
    p[0] = x - ox;
    p[1] = y + 0.09 - oy;
    p[2] = z - oz;
    p[3] = x + ox;
    p[4] = y + 0.09 + oy;
    p[5] = z + oz;
    for (let i = 0; i < this.n; i++) {
      const f = i / (this.n - 1);
      if (this.prism) this.c.setHSL((a.phase * 0.06 + f) % 1, 1, 0.55);
      for (let j = 0; j < 2; j++) {
        const o = (i * 2 + j) * 4;
        this.col[o] = lerp(this.c.r, this.c2.r, f);
        this.col[o + 1] = lerp(this.c.g, this.c2.g, f);
        this.col[o + 2] = lerp(this.c.b, this.c2.b, f);
        this.col[o + 3] = this.heat * (0.6 + this.loud * 0.18) * (1 - f);
      }
    }
    this.geo.attributes.position.needsUpdate =
      this.geo.attributes.color.needsUpdate = true;
  }
  reset(x, y, z) {
    for (let i = 0; i < this.pos.length; i += 3)
      ((this.pos[i] = x), (this.pos[i + 1] = y), (this.pos[i + 2] = z));
    this.heat = 0;
  }
}
export class Effects {
  constructor(scene, camera, colors) {
    this.sparks = new Sparks(scene);
    this.motes = new Motes(scene);
    this.auras = colors.map(() => ({ look: null, loud: 0, due: 0 }));
    this.trails = colors.map((c) => new Trail(scene, c));
    this.rings = this.pool(scene, 7, new T.RingGeometry(0.82, 1, 40));
    this.tells = new Tells(scene);
    // Impact burst: spiky star, white core over an accent edge.
    const star = (r, r2) => {
      const s = new T.Shape(),
        n = 11;
      for (let i = 0; i < n * 2; i++) {
        const t = (i / (n * 2)) * 2 * PI,
          q = i % 2 ? r2 : r * (0.75 + ((i * 7) % 5) * 0.09);
        s[i ? "lineTo" : "moveTo"](sin(t) * q, cos(t) * q);
      }
      return new T.ShapeGeometry(s);
    };
    this.stars = this.pool(scene, 7, star(1, 0.42));
    this.cores = this.pool(scene, 7, star(0.72, 0.27));
    for (const m of [...this.stars, ...this.cores])
      m.material.depthTest = false;
    // Swing arcs
    this.arcs = this.pool(
      scene,
      5,
      new T.RingGeometry(0.62, 1, 30, 1, -1.1, 2.2),
    );
    // Speed lines live in camera space.
    this.lineN = 46;
    this.lines = new T.InstancedMesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthTest: false,
      }),
      this.lineN,
    );
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 9;
    this.seed = Float32Array.from({ length: this.lineN }, () => Math.random());
    camera.add(this.lines);
    scene.add(camera);
    this.lineAmt = 0;
    this.t = 0;
  }
  pool(scene, n, geo) {
    return Array.from({ length: n }, () => {
      const m = new T.Mesh(
        geo,
        new T.MeshBasicMaterial({
          transparent: true,
          side: T.DoubleSide,
          depthWrite: false,
        }),
      );
      m.visible = false;
      m.life = 0;
      scene.add(m);
      return m;
    });
  }
  take(pool) {
    let best = pool[0];
    for (const m of pool) if (m.life < best.life) best = m;
    best.visible = true;
    return best;
  }
  ring(x, y, z, color, size, time = 0.32, nx = 0, nz = 0) {
    const m = this.take(this.rings);
    m.position.set(x, y, z);
    if (nx || nz) m.rotation.set(0, Math.atan2(nx, nz), 0);
    else m.rotation.set(-PI / 2, 0, 0);
    m.material.color.set(color);
    m.life = m.max = time;
    m.size = size;
  }
  impact(x, y, z, color, size, time = 0.16) {
    for (const [pool, c] of [
      [this.stars, color],
      [this.cores, 0xfffbe8],
    ]) {
      const m = this.take(pool);
      m.position.set(x, y, z);
      m.material.color.set(c);
      m.life = m.max = time;
      m.size = size;
      m.spin = Math.random() * PI;
      m.renderOrder = c === color ? 5 : 6;
    }
  }
  arc(a, color, reach, dir, tilt, time) {
    const m = this.take(this.arcs);
    m.owner = a;
    m.dir = dir;
    m.tilt = tilt;
    m.size = reach;
    m.material.color.set(color);
    m.life = m.max = time;
  }
  burst(x, y, z, color, n, speed, dx = 0, dy = 0, dz = 0) {
    for (let i = 0; i < n; i++) {
      const t = Math.random() * 2 * PI,
        u = Math.random() * 2 - 0.6,
        s = speed * (0.35 + Math.random() * 0.75);
      this.sparks.add(
        x,
        y,
        z,
        sin(t) * s + dx,
        u * s * 0.8 + dy,
        cos(t) * s + dz,
        0.22 + Math.random() * 0.25,
        0.09 + Math.random() * 0.06,
        color,
      );
    }
  }
  // What a hologram leaves where it stood when it is set down elsewhere: its
  // light comes apart in rings and falls.
  scatter(x, y, z, color) {
    this.ring(x, y + 0.35, z, color, 1.1, 0.26);
    this.ring(x, y + 1.25, z, color, 1.3, 0.34);
    for (let i = 0; i < 34; i++) {
      const t = Math.random() * 2 * PI,
        r = 0.12 + Math.random() * 0.28;
      this.sparks.add(
        x + sin(t) * r,
        y + 0.1 + (i / 34) * 1.7,
        z + cos(t) * r,
        sin(t) * 1.6,
        1.5 + Math.random() * 2.5,
        cos(t) * 1.6,
        0.24 + Math.random() * 0.2,
        0.035 + Math.random() * 0.035,
        color,
      );
    }
  }
  aura(id, look, loud = 0) {
    this.auras[id].look = look && look.colors ? look : null;
    this.auras[id].loud = loud;
  }
  // One skater's motes, also used in the locker.
  shed(id, x, y, z, dt) {
    const q = this.auras[id];
    if (!q.look) return;
    q.due += dt * (13 + q.loud * 11);
    for (; q.due > 1; q.due--)
      this.motes.add(x, y, z, q.look, 0.055 + q.loud * 0.014);
  }
  reset(team) {
    for (const a of team) this.trails[a.id].reset(a.x, a.y, a.z);
    for (const p of [this.rings, this.stars, this.cores, this.arcs])
      for (const m of p) ((m.life = 0), (m.visible = false));
    this.tells.hide();
  }
  update(dt, team, player, camera) {
    this.t += dt;
    for (const a of team) {
      this.trails[a.id].update(a, a.rx, a.ry, a.rz, dt);
      if (!a.hp) continue;
      this.shed(a.id, a.rx, a.ry, a.rz, dt);
      // Wheel sparks while grinding, sliding and riding walls.
      if (
        (a.mode === "grind" || a.sliding || a.mode === "wall") &&
        Math.random() < dt * 75
      ) {
        const wall = a.mode === "wall";
        this.sparks.add(
          a.rx - (wall ? a.wnx * 0.4 : 0),
          a.ry + 0.1,
          a.rz - (wall ? a.wnz * 0.4 : 0),
          -sin(a.yaw) * a.speed * 0.35 +
            (Math.random() - 0.5) * 5 +
            (wall ? a.wnx * 3 : 0),
          1.5 + Math.random() * 4,
          -cos(a.yaw) * a.speed * 0.35 +
            (Math.random() - 0.5) * 5 +
            (wall ? a.wnz * 3 : 0),
          0.35,
          0.075,
          Math.random() < 0.5 ? 0xfff3b0 : a.c,
        );
      }
    }
    this.tells.update(team, player, camera);
    this.sparks.update(dt);
    this.motes.update(dt, camera);
    for (const m of this.rings)
      if (m.visible) {
        if ((m.life -= dt) <= 0) m.visible = false;
        const k = 1 - max(0, m.life) / m.max;
        m.scale.setScalar(max(0.01, m.size * (1 - (1 - k) * (1 - k))));
        m.material.opacity = 1 - k;
      }
    for (const p of [this.stars, this.cores])
      for (const m of p)
        if (m.visible) {
          if ((m.life -= dt) <= 0) m.visible = false;
          const k = 1 - max(0, m.life) / m.max;
          m.quaternion.copy(camera.quaternion);
          m.rotateZ(m.spin);
          m.scale.setScalar(
            max(
              0.01,
              m.size * (0.55 + 0.6 * k) * (k > 0.6 ? 1 - (k - 0.6) * 1.9 : 1),
            ),
          );
          m.material.opacity = 1;
        }
    for (const m of this.arcs)
      if (m.visible) {
        if ((m.life -= dt) <= 0) m.visible = false;
        const k = 1 - max(0, m.life) / m.max,
          a = m.owner;
        m.position.set(a.rx, a.ry + 1.05, a.rz);
        m.rotation.set(
          -PI / 2 + m.tilt,
          a.yaw - PI / 2 + m.dir * (0.5 - k * 1.1),
          0,
          "YXZ",
        );
        m.scale.setScalar(m.size);
        m.material.opacity = 0.75 * (1 - k * k);
      }
    const want = player.hp
      ? clamp((player.speed - 17) / 11, 0, 1) + (player.dashT > 0 ? 0.6 : 0)
      : 0;
    this.lineAmt += (min(1, want) - this.lineAmt) * min(1, dt * 9);
    this.lines.visible = this.lineAmt > 0.02;
    if (this.lines.visible) {
      this.lines.material.opacity = 0.34 * this.lineAmt;
      const h = Math.tan((camera.fov * PI) / 360),
        asp = camera.aspect;
      for (let i = 0; i < this.lineN; i++) {
        const s = this.seed[i],
          t = i * 2.39996 + Math.floor(this.t * 14 + s * 9) * 1.7,
          f = (this.t * (2.2 + s) + s * 7) % 1;
        const r = 0.78 + f * 0.5,
          x = cos(t) * r * h * asp,
          y = sin(t) * r * h;
        Q.setFromAxisAngle(Z, Math.atan2(y, x));
        M.compose(
          V.set(x, y, -1),
          Q,
          S.set((0.12 + 0.22 * s) * h, 0.0035 + 0.003 * s, 1),
        );
        this.lines.setMatrixAt(i, M);
      }
      this.lines.instanceMatrix.needsUpdate = true;
    }
  }
}
