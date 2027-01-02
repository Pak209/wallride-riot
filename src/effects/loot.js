// Draws pickups, held weapons, pellets and shells. Everything on the ground is
// instanced: one draw call per kind of item, whatever the number of spots.
import * as T from "three";
import { weapon } from "../../art.js";
import { mergeJoints } from "../animation/merge.js";
import { FIGHTERS, HOLO, TIERS } from "../core/config.js";
import { MAPS } from "../core/world.js";
import { WEAPON, ITEMS } from "../items/bag.js";
import {
  sin,
  atan2,
  hypot,
  min,
  max,
  PI,
  clamp,
  lerp,
  smooth,
} from "../core/math.js";
import { itemMaterial } from "./item-models.js";
import { Shells, pop } from "./shell.js";
import { lights } from "./safe.js";
import { faint } from "./veil.js";
import { USE_TIME } from "../animation/poses.js";
import { HOLD, held, pastOf, sizeOf } from "../animation/hands.js";
const M = new T.Matrix4(),
  P = new T.Vector3(),
  Q = new T.Quaternion(),
  S = new T.Vector3(),
  E = new T.Euler(),
  FLAT = new T.Euler(0, 0, 0, "YXZ"),
  C = new T.Color(),
  V = new T.Vector3(),
  A = new T.Vector3(),
  B = new T.Vector3(),
  FWD = new T.Vector3(0, 0, 1),
  UP = new T.Vector3(0, 1, 0),
  VIEW = new T.Frustum(),
  BALL = new T.Sphere(P, 1);
const kinds = [...Object.keys(WEAPON), ...Object.keys(ITEMS)];
const colors = TIERS.map((t) => new T.Color(t.color));
// Small shapes stay out of the distance; their beams still mark the spot.
// Nothing outside the picture is drawn either: instances are not culled one
// by one, and a dozen pickups behind the camera cost as much as a skater.
const FAR = 40,
  NEAR = 15, // from here on in the full model, beyond it a lighter one
  HEAVY = { TURBO: 10 }, // three times the triangles of any other
  LARGEST = 1.12 * 1.1, // a flourish, as a pickup pops into place
  FLY = 0.32; // seconds for a pickup to reach the skater
export const hex = (n) => "#" + n.toString(16).padStart(6, "0");

export class Loot {
  constructor(scene, drops, roster) {
    this.drops = drops;
    this.material = itemMaterial(null);
    this.clock = 0;
    // Items on their way into a bag: kind, start and who picked them up.
    this.flying = Array.from({ length: 8 }, () => ({ t: 1, a: null }));
    this.geo = {};
    this.items = {};
    this.lights = {}; // the same pickups, further away
    this.reach = {}; // how far a pickup's model goes from its middle
    const n = max(...MAPS.map((m) => m.loot.length));
    const inst = (geo, mat, count) => {
      const m = new T.InstancedMesh(geo, mat, count);
      m.frustumCulled = false;
      m.count = 0;
      scene.add(m);
      return m;
    };
    for (const k of kinds) {
      const g = weapon(k);
      mergeJoints(g);
      this.geo[k] = g.children[0].geometry;
      this.items[k] = inst(this.geo[k], this.material, n + 12);
      this.lights[k] = inst(this.geo[k], this.material, n);
      for (let i = 0; i < n + 12; i++) this.items[k].setColorAt(i, C);
      for (let i = 0; i < n; i++) this.lights[k].setColorAt(i, C);
      this.measure(k);
    }
    const glow = (opacity) =>
      new T.MeshBasicMaterial({
        transparent: true,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
      });
    this.rings = inst(
      new T.RingGeometry(0.82, 1, 40).rotateX(-PI / 2),
      new T.MeshBasicMaterial({ side: T.DoubleSide }),
      n,
    );
    // Beams fade towards the top, so rooftops can be read from the street.
    const beam = new T.CylinderGeometry(0.16, 0.3, 1, 8, 1, true).translate(
        0,
        0.5,
        0,
      ),
      c = new Float32Array(beam.attributes.position.count * 3);
    for (let i = 0; i < c.length; i += 3)
      c.fill(beam.attributes.position.getY(i / 3) > 0.5 ? 0 : 1, i, i + 3);
    beam.setAttribute("color", new T.BufferAttribute(c, 3));
    const lit = faint(glow(0.5));
    lit.vertexColors = true;
    this.beams = inst(beam, lit, n);
    this.pellets = inst(
      new T.SphereGeometry(0.11, 8, 6),
      new T.MeshBasicMaterial(),
      24,
    );
    this.shells = new Shells(scene, roster);
    this.bands = inst(
      new T.CylinderGeometry(0.018, 0.018, 1, 5).rotateX(PI / 2),
      new T.MeshBasicMaterial({ color: 0xff4920 }),
      8,
    );
    for (let i = 0; i < n; i++)
      (this.rings.setColorAt(i, C), this.beams.setColorAt(i, C));
    for (let i = 0; i < 24; i++) this.pellets.setColorAt(i, C);
    this.held = roster.map((a) => {
      const m = new T.Mesh(this.geo.BAT, itemMaterial(null));
      m.paint = m.material;
      m.paint.userData.safe = lights[a.id].light;
      m.light = null;
      m.visible = false;
      m.kind = "";
      m.drawn = 1;
      m.size = 1; // less than that while he puts it away or takes it out
      m.out = -1; // seconds since it was thrown, below 0 if it was not
      m.held = 0; // and how much of that it still was in the hand
      m.spin = 0;
      m.tilt = 0;
      m.from = new T.Quaternion();
      m.turn = 0; // how far it still is turned as it came flying
      m.was = new T.Quaternion();
      scene.add(m);
      return m;
    });
  }
  measure(k) {
    this.geo[k].computeBoundingSphere();
    const { center, radius } = this.geo[k].boundingSphere;
    this.reach[k] = center.length() + radius;
  }
  // Swaps the simple shapes for the real models once they have loaded.
  adopt({ geo, far, bare, map }) {
    this.material = itemMaterial(map);
    this.bare = bare;
    this.thin = far;
    for (const k of kinds) {
      if (!geo[k]) continue;
      this.geo[k] = this.items[k].geometry = geo[k];
      this.lights[k].geometry = far[k];
      this.items[k].material = this.lights[k].material = this.material;
      this.measure(k);
    }
    for (const [id, m] of this.held.entries()) {
      m.paint = itemMaterial(map);
      m.paint.userData.safe = lights[id].light;
      m.material = m.light || m.paint;
      m.kind = "";
    }
  }
  // A hologram's weapon is drawn in the same light as its body. `light` is
  // that material, or null for the weapon's own paint.
  shine(id, light) {
    const m = this.held[id];
    m.light = light;
    m.material = light || m.paint;
  }
  collect(a, kind, tier, d) {
    let f = this.flying[0];
    for (const o of this.flying) if (o.t > f.t) f = o;
    f.t = 0;
    f.a = a;
    f.kind = kind;
    f.tier = tier;
    f.x = d.x;
    f.y = d.y + 0.6;
    f.z = d.z;
  }
  place(kind, tier, x, y, z, scale, m = this.items[kind]) {
    m.setColorAt(m.count, colors[tier]);
    m.setMatrixAt(m.count++, M.compose(P.set(x, y, z), Q, S.setScalar(scale)));
  }
  update(sim, clock, camera, show = true) {
    const dt = clamp(clock - this.clock, 0, 0.1),
      eye = (this.eye = camera.position);
    this.clock = clock;
    camera.updateMatrixWorld();
    VIEW.setFromProjectionMatrix(
      M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const k of kinds) this.items[k].count = this.lights[k].count = 0;
    let n = 0;
    if (show)
      for (const d of this.drops) {
        if (sim.time < d.ready || d.fresh) continue;
        Q.identity();
        this.rings.setMatrixAt(
          n,
          M.compose(P.set(d.x, d.y + 0.06, d.z), Q, S.set(1, 1, 1)),
        );
        this.rings.setColorAt(n, colors[d.tier]);
        const tall = 3 + d.tier * 2.5;
        this.beams.setMatrixAt(
          n,
          M.compose(P, Q, S.set(1 + d.tier * 0.2, tall, 1 + d.tier * 0.2)),
        );
        this.beams.setColorAt(n, colors[d.tier]);
        n++;
        const far = hypot(d.x - eye.x, d.z - eye.z);
        if (far < 3.2 || far > FAR) continue; // never block the lens
        const weapon = d.type in WEAPON,
          size = weapon ? 1.15 : 1.3;
        BALL.center.set(d.x, d.y + 0.62, d.z);
        BALL.radius = this.reach[d.type] * size * LARGEST + 0.1;
        if (!VIEW.intersectsSphere(BALL)) continue;
        const near = hypot(far, d.y - eye.y) < (HEAVY[d.type] || NEAR),
          grown = pop(clamp((sim.time - d.ready) * 2.6, 0, 1));
        // Turn as it hangs, with a quick flourish now and then.
        const t = clock * 1.4 + d.x,
          kick = max(0, sin(clock * 0.9 + d.z) - 0.86) * 7;
        Q.setFromEuler(
          E.set(
            sin(t * 1.3) * 0.12,
            t + kick * kick * 1.6 + (1 - grown) * 6,
            weapon ? -0.5 : sin(t * 0.9) * 0.1,
          ),
        );
        this.place(
          d.type,
          d.tier,
          d.x,
          d.y + 0.62 + sin(clock * 2.6 + d.x) * 0.1,
          d.z,
          grown * size * (1 + kick * 0.12),
          near ? this.items[d.type] : this.lights[d.type],
        );
      }
    for (const f of this.flying) {
      if (f.t >= 1) continue;
      f.t = min(1, f.t + dt / FLY);
      const k = f.t * f.t;
      Q.setFromEuler(E.set(f.t * 5, f.t * 12, 0));
      this.place(
        f.kind,
        f.tier,
        f.x + (f.a.rx - f.x) * k,
        f.y + (f.a.ry + 1.1 - f.y) * k + sin(f.t * PI) * 0.9,
        f.z + (f.a.rz - f.z) * k,
        1.3 * (1 - k * 0.85),
      );
    }
    // A power-up in use is held up in the left hand until it bursts.
    let n2 = 0;
    for (const a of sim.team) {
      if (a.hp > 0 && a.useT > 0) {
        const p = 1 - a.useT / USE_TIME;
        (a.gripL || a.limbs[1].hand).getWorldPosition(A);
        Q.setFromEuler(
          E.set(0, a.yaw + p * 5, a.useKind === "ENERGY" ? p * 2 : 0),
        );
        if (p < 0.62)
          this.place(
            a.useKind,
            a.useTier,
            A.x,
            A.y - 0.1,
            A.z,
            0.75 * pop(min(1, p * 5)) * (p > 0.45 ? (0.62 - p) / 0.17 : 1),
          );
      }
      // Slingshot bands run from the fork to the drawing hand.
      const o = this.held[a.id],
        mv = a.move;
      if (o.visible && mv && mv.shoot && a.mt < mv.w + 0.03) {
        (a.grip || a.limbs[0].hand).getWorldPosition(B);
        for (const s of [-1, 1]) {
          A.set(s * 0.2, 0.47, 0).applyMatrix4(o.matrixWorld);
          P.copy(B).sub(A);
          const long = P.length() || 0.01;
          Q.setFromUnitVectors(FWD, P.divideScalar(long));
          P.copy(A).add(B).multiplyScalar(0.5);
          this.bands.setMatrixAt(n2++, M.compose(P, Q, S.set(1, 1, long)));
        }
      }
    }
    this.bands.count = n2;
    this.bands.instanceMatrix.needsUpdate = true;
    for (const k of kinds) {
      const a = this.items[k],
        b = this.lights[k];
      a.instanceMatrix.needsUpdate = a.instanceColor.needsUpdate = true;
      b.instanceMatrix.needsUpdate = b.instanceColor.needsUpdate = true;
    }
    for (const m of [this.rings, this.beams]) {
      m.count = n;
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
    n = 0;
    for (const q of sim.pellets) {
      if (!q.live) continue;
      Q.setFromUnitVectors(FWD, P.set(q.vx, q.vy, q.vz).normalize());
      this.pellets.setMatrixAt(
        n,
        M.compose(P.set(q.x, q.y, q.z), Q, S.set(1, 1, 7)),
      );
      this.pellets.setColorAt(n++, colors[q.tier]);
    }
    this.pellets.count = n;
    this.pellets.instanceMatrix.needsUpdate =
      this.pellets.instanceColor.needsUpdate = true;
    this.shells.update(sim.team, clock, dt);
  }
  // Weapons are carried by the hand so every swing pose moves them.
  hold(a, seen, clock, dt = 0) {
    const o = this.held[a.id],
      // Not always what the rules have there: he may be putting it away.
      kind = a.shot.live ? "BOOMERANG" : held(a),
      way = a.root.userData.tool,
      own = !a.shot.live && way && way.on,
      mv = a.move;
    o.visible = !!(seen && kind) && !(a.useT > 0 && !mv);
    if (!o.visible) return void (o.kind = "");
    if (o.kind !== kind) {
      o.kind = kind;
      o.drawn = 0;
    }
    const off = this.eye && o.position.distanceTo(this.eye) > FIGHTERS.tool;
    o.geometry =
      (o.light && this.bare?.[kind]) ||
      (off && this.thin?.[kind]) ||
      this.geo[kind];
    o.size = own ? max(0.001, way.size) : 1;
    // One that is picked up grows into the hand, but no blow waits for that.
    o.drawn = own || (mv && mv.gear) ? 1 : min(1, o.drawn + dt * 5);
    o.paint.userData.tint.value.copy(
      colors[a.shot.live ? a.shot.tier : own ? way.tier : a.tier],
    );
    const swing = mv && mv.gear;
    o.paint.userData.heat.value =
      (a.rageT > 0 ? 0.5 : 0) +
      (swing ? 0.5 : 0) +
      (a.charge || 0) * 0.8 +
      (own ? way.gone : 0);
    if (o.light) {
      const u = o.light.uniforms;
      u.tint.value.copy(o.paint.userData.tint.value);
      u.heat.value = o.paint.userData.heat.value * HOLO.heat;
    }
    if (!a.shot.live) {
      this.grasp(a, o, kind, swing);
      // What came flying flat is turned upright by the hand that took it.
      if (o.out >= 0) ((o.out = -1), (o.turn = kind === "BOOMERANG" ? 1 : 0));
      if (o.turn > 0) {
        o.quaternion.slerp(o.was, smooth((o.turn -= dt * 9)));
        o.updateMatrixWorld();
      }
      return;
    }
    // The rules let it start from the middle of him and end there. It is drawn
    // to leave from the fingertips, and to come into the hand that waits for it.
    const q = a.shot;
    this.grasp(a, o, kind, true);
    if (o.out < 0) ((o.out = 0), (o.tilt = 0.25));
    else o.out += dt;
    const gone = smooth((o.out - 0.005) / 0.16),
      // Seconds until it is caught: the rules see it a step after it is there.
      left =
        (hypot(q.x - a.x, q.z - a.z) - 1.2) / WEAPON.BOOMERANG.back + 0.016,
      w = q.back ? min(gone, smooth(left / 0.04)) : gone;
    // It spins from the moment it is let go, and banks over as it turns for home.
    if (gone < 0.1) {
      o.from.copy(o.quaternion);
      V.set(0, 1, 0).applyQuaternion(o.quaternion);
      o.spin = atan2(V.x, V.z);
      o.held = o.out;
    }
    o.tilt += ((q.back ? -0.4 : 0.25) - o.tilt) * min(1, dt * 14);
    o.was
      .copy(o.from)
      .slerp(Q.setFromEuler(FLAT.set(PI / 2 + o.tilt, o.spin, 0)), gone);
    o.quaternion.setFromAxisAngle(UP, (o.out - o.held) * 32).multiply(o.was);
    o.was.copy(o.quaternion);
    P.set(0, -0.28, 0).applyQuaternion(o.quaternion);
    P.x += q.x;
    P.y += q.y + 1.1;
    P.z += q.z;
    o.position.lerp(P, w);
    o.scale.setScalar(lerp(o.scale.x, 1.25, w));
    o.updateMatrixWorld();
  }
  // Puts it into the hand.
  grasp(a, o, kind, swing) {
    const mv = a.move,
      left = kind === "SLINGSHOT",
      hand = a.limbs[left ? 1 : 0].hand;
    // It grows into the hand and comes down into it from above, for a whole turn
    // would take it through his legs and the ground.
    o.scale.setScalar(pop(o.drawn) * o.size);
    const grip = (left ? a.gripL : a.grip) || hand,
      real = HOLD[kind];
    grip.getWorldPosition(o.position);
    if (grip.userData.palm) {
      // A hand that closes: the handle lies in the palm, across the fingers.
      grip.getWorldQuaternion(o.quaternion);
      o.position.addScaledVector(
        V.set(
          grip.userData.palm * real.r,
          -pastOf(real, grip.userData.span),
          0,
        ).applyQuaternion(o.quaternion),
        1,
      );
      o.scale.multiplyScalar(sizeOf(real, grip.userData.span));
      o.rotateX(PI / 2 + real.tilt + (o.drawn - 1) * 1.2);
      if (real.by) {
        o.rotateY(real.turn[0]);
        o.rotateZ(real.turn[1]);
        V.set(-real.by[0], -real.by[1], 0).multiply(o.scale);
        o.position.add(V.applyQuaternion(o.quaternion));
      }
      o.updateMatrixWorld();
      return;
    }
    hand.getWorldQuaternion(o.quaternion);
    const tilt =
      kind === "KNUCKLES"
        ? PI
        : left
          ? mv && mv.shoot
            ? 1.55
            : 1.2
          : swing
            ? 2.7
            : kind === "BAT"
              ? 2.5
              : 1.75;
    o.rotateX(tilt + (o.drawn - 1) * 1.2);
    o.updateMatrixWorld();
  }
}
