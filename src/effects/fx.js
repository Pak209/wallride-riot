// Pooled effects: nothing here allocates during play.
import * as T from "three";
import { Wakes } from "./wake.js";
import { sin, cos, abs, max, min, PI, clamp, lerp } from "../core/math.js";
import { CONTACT, STAR, STREAK } from "../core/config.js";
import { faint } from "./veil.js";
import { groundAt } from "../core/world.js";
import { Tells } from "./tell.js";
import { middle, nearer } from "./place.js";
const AHEAD = 0.03; // seconds that sparks have flown when they are first seen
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
  update(dt, camera) {
    const d = this.d,
      eye = camera.position;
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
        // One that passes the lens would be as large as a skater.
        far = Math.hypot(d[o] - eye.x, d[o + 1] - eye.y, d[o + 2] - eye.z),
        k = (d[o + 6] / d[o + 7]) * clamp((far - 1.5) / 2.5, 0, 1),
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
// How far ahead of x, z point `i` of a streak lies along vx, vz, times the speed.
const ahead = (p, i, x, z, vx, vz) =>
  ((p[i * 6] + p[i * 6 + 3]) / 2 - x) * vx +
  ((p[i * 6 + 2] + p[i * 6 + 5]) / 2 - z) * vz;
// The streak of paint behind a skater. It comes from the wheels that carry him,
// see `Contact`, and lies where they rolled.
class Trail {
  constructor(scene, color, n = STREAK.points) {
    this.n = n;
    this.pos = new Float32Array(n * 6);
    this.col = new Float32Array(n * 8);
    this.at = new Float64Array(n); // when each point was laid
    this.lies = new Uint8Array(n); // and whether it lies on the ground
    this.clock = 0;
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
    this.mesh.material.onBeforeCompile = nearer;
    this.mesh.frustumCulled = false;
    this.own = new T.Color(color);
    this.c = this.own;
    this.c2 = this.own;
    this.prism = false;
    this.heat = 0;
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
  // `from`: the skater's `Contact`.
  update(a, from, dt) {
    const lit =
      a.hp &&
      !a.stun &&
      (a.boosting ||
        a.sliding ||
        a.mode === "wall" ||
        a.mode === "grind" ||
        a.dashT > 0 ||
        a.flip > 0 ||
        a.stunt > 0 ||
        a.turboT > 0 ||
        a.speed > 18.5 ||
        a.kickT > 0);
    this.heat += ((lit ? 1 : 0) - this.heat) * min(1, dt * (lit ? 16 : 5));
    this.mesh.visible = this.heat > 0.02;
    const { pos: p, at, n } = this;
    this.clock += dt;
    // The first point stays at the wheels, until it is far enough from the next.
    if (
      at[0] - at[1] >= STREAK.every &&
      Math.hypot(p[0] - p[6], p[1] - p[7], p[2] - p[8]) >= STREAK.apart
    ) {
      p.copyWithin(6, 0, p.length - 6);
      at.copyWithin(1, 0, n - 1);
      this.lies.copyWithin(1, 0, n - 1);
    }
    at[0] = this.clock;
    this.lies[0] = from.down ? 1 : 0;
    const w = (0.06 + 0.02 * a.flow) * (1 + this.loud * 0.75),
      { x, y, z } = from.paint;
    this.clear(x, z, a.vx, a.vz);
    // It is as wide as it is across the way he goes, on what he rolls on.
    V.set(a.vx, a.mode === "ground" ? 0 : a.vy, a.vz);
    if (V.lengthSq() < 1) V.set(sin(a.yaw), 0, cos(a.yaw));
    V.crossVectors(from.out, V).normalize().multiplyScalar(w);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        px = x + V.x * s,
        pz = z + V.z * s;
      p[i * 3] = px;
      p[i * 3 + 1] = y + V.y * s;
      p[i * 3 + 2] = pz;
      if (!from.down || !this.mesh.visible) continue;
      const g = groundAt(px, pz, y + 0.3) + CONTACT.above;
      if (abs(g - y) < w + 0.05) p[i * 3 + 1] = g;
    }
    this.even(dt);
    for (let i = 0; i < n; i++) {
      const f = min(1, (this.clock - at[i]) / STREAK.life);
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
  // His weight goes from skate to skate, a blow takes him to his prey at once, and
  // a jump leaves the ground: each is a corner at first, and runs out into a bend.
  even(dt) {
    const { pos: p, lies, n } = this,
      k = (1 - Math.exp(-STREAK.even * dt)) / 2;
    for (let i = 1; i < n - 1; i++) {
      const flat = lies[i - 1] && lies[i] && lies[i + 1];
      for (let o = i * 6; o < i * 6 + 6; o += 3) {
        // Over a kerb or the edge of a roof it stays where it is.
        const bump = p[o - 5] + p[o + 7] - 2 * p[o + 1];
        if (flat && abs(bump) > STREAK.edge) continue;
        for (let j = o; j < o + 3; j++)
          p[j] += (p[j - 6] + p[j + 6] - 2 * p[j]) * k;
      }
    }
  }
  // His weight may go to a skate that is further back. Then what was laid in
  // front of its wheels goes, or the streak would fold over itself.
  clear(x, z, vx, vz) {
    const { pos: p, at, n } = this,
      v = Math.hypot(vx, vz);
    if (v < 1 || ahead(p, 0, x, z, vx, vz) <= 0) return;
    let k = 0;
    while (k < n - 2) {
      const far = ahead(p, k + 1, x, z, vx, vz) / v;
      if (far <= 0 || far >= STREAK.back) break;
      k++;
    }
    if (!k) return;
    const end = at[n - 1];
    p.copyWithin(6, 6 + k * 6);
    at.copyWithin(1, 1 + k);
    this.lies.copyWithin(1, 1 + k);
    for (let j = (n - k) * 6; j < n * 6; j++) p[j] = p[j - 6];
    at.fill(end, n - k);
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
    this.contacts = []; // of the skaters, from game.js
    this.rings = this.pool(scene, 7, new T.RingGeometry(0.82, 1, 40));
    for (const m of this.rings) faint(m.material);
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
    for (const m of [...this.stars, ...this.cores]) m.at = new T.Vector3();
    this.wakes = new Wakes(scene, colors);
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
  // `kind` is a line of STAR.
  impact(x, y, z, color, kind, k = 1) {
    const [size, time, near = STAR.near] = STAR[kind];
    for (const [pool, c] of [
      [this.stars, color],
      [this.cores, 0xfffbe8],
    ]) {
      const m = this.take(pool);
      m.at.set(x, y, z);
      m.material.color.set(c);
      m.life = m.max = time;
      m.size = size * k;
      m.near = near;
      m.spin = Math.random() * PI;
      m.renderOrder = c === color ? 5 : 6;
    }
    // The back of whoever strikes may hide a star as small as this one: what
    // flies off tells him that a guard has caught his blow.
    if (kind === "block") this.burst(x, y, z, color, 5, 6);
  }
  burst(x, y, z, color, n, speed, dx = 0, dy = 0, dz = 0) {
    for (let i = 0; i < n; i++) {
      const t = Math.random() * 2 * PI,
        u = Math.random() * 2 - 0.6,
        s = speed * (0.35 + Math.random() * 0.75),
        vx = sin(t) * s + dx,
        vy = u * s * 0.8 + dy,
        vz = cos(t) * s + dz;
      // On their way already, so that they do not begin as one lump.
      this.sparks.add(
        x + vx * AHEAD,
        y + vy * AHEAD,
        z + vz * AHEAD,
        vx,
        vy,
        vz,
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
    for (const p of [this.rings, this.stars, this.cores])
      for (const m of p) ((m.life = 0), (m.visible = false));
    this.wakes.reset();
    this.tells.hide();
  }
  // While a hit is held `dt` hardly passes, as for the skaters. What flies off
  // it goes by `real`, the time on the screen: they stop, the sparks do not.
  // `anims`: who draws the skaters, for what comes from their limbs.
  update(dt, team, player, camera, real = dt, anims = null) {
    this.t += dt;
    for (const a of team) {
      if (anims) this.wakes.update(a, anims[a.id], camera, real);
      const at = a.root.position;
      this.trails[a.id].update(a, this.contacts[a.id], dt);
      if (!a.hp) continue;
      middle(a, V);
      this.shed(a.id, V.x, V.y, V.z, dt);
      // Wheel sparks while grinding, sliding and riding walls.
      if (
        (a.mode === "grind" || a.sliding || a.mode === "wall") &&
        Math.random() < dt * 75
      ) {
        const wall = a.mode === "wall";
        this.sparks.add(
          at.x + (wall ? a.wnx * 0.04 : 0),
          at.y + 0.1,
          at.z + (wall ? a.wnz * 0.04 : 0),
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
    this.sparks.update(real, camera);
    this.motes.update(dt, camera);
    for (const m of this.rings)
      if (m.visible) {
        if ((m.life -= real) <= 0) m.visible = false;
        const k = 1 - max(0, m.life) / m.max;
        m.scale.setScalar(max(0.01, m.size * (1 - (1 - k) * (1 - k))));
        m.material.opacity = 1 - k;
      }
    for (const p of [this.stars, this.cores])
      for (const m of p)
        if (m.visible) {
          // Full at once, then it shuts.
          const k = 1 - m.life / m.max,
            far = V.subVectors(camera.position, m.at).length(),
            near = min(m.near, far / 2),
            size = m.size * min(1, (far - near) / STAR.close);
          m.position.copy(m.at).addScaledVector(V.normalize(), near);
          m.quaternion.copy(camera.quaternion);
          m.rotateZ(m.spin);
          m.scale.setScalar(size * max(0.01, 1 - k * k * k));
          if ((m.life -= real) <= 0) m.visible = false;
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
