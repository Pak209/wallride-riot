// What every weapon and power-up looks like in use: swing ribbons, impacts,
// the moment of use, and the glow while a power-up lasts.
import * as T from "three";
import { TIERS } from "../core/config.js";
import { sin, cos, PI } from "../core/math.js";
import { Motes, Lightning, Blade, heart, boltShape, ember } from "./shapes.js";
import { middle } from "./place.js";
const rnd = (n = 1) => (Math.random() - 0.5) * 2 * n,
  P = new T.Vector3(),
  Q = new T.Vector3();
// Inner and outer end of each weapon's ribbon, along the weapon's own axis.
const EDGE = {
  BAT: [0.35, 1.15],
  STICK: [0.6, 1.42],
  KNUCKLES: [0, 0.3],
  BOOMERANG: [-0.1, 0.5],
};
export const LOOK = {
  KNUCKLES: 0x35e6ff,
  BAT: 0xff6a2a,
  STICK: 0xb7ff3c,
  BOOMERANG: 0x00dafa,
  SLINGSHOT: 0xffc46b,
  MEDKIT: 0x3dffa2,
  ENERGY: 0x5a8bff,
  TURBO: 0xff7a1f,
  SHIELD: 0x5fd4ff,
  RAGE: 0xff2f86,
};
export class ItemFx {
  constructor(scene, fx, team) {
    this.fx = fx;
    this.hearts = new Motes(scene, heart(), 40);
    this.bolts = new Motes(scene, boltShape(), 40);
    this.embers = new Motes(scene, ember(), 150);
    this.arcs = new Lightning(scene);
    this.blades = team.map(() => new Blade(scene));
    this.beat = team.map(() => 0);
  }
  reset() {
    for (const o of [this.hearts, this.bolts, this.embers, this.arcs])
      o.clear();
    for (const b of this.blades) b.clear();
  }
  hand(a, i, out) {
    const l = a.limbs[i];
    return ((i ? a.gripL : a.grip) || l.hand).getWorldPosition(out);
  }
  // Sparks of lightning crawling over a body.
  crackle(a, color, r = 0.55, width = 0.035) {
    const at = middle(a, P),
      y = at.y + 0.3 + Math.random() * 1.4,
      t = Math.random() * 2 * PI,
      u = t + rnd(1.4);
    this.arcs.add(
      at.x + sin(t) * r,
      y,
      at.z + cos(t) * r,
      at.x + sin(u) * r,
      y + rnd(0.7),
      at.z + cos(u) * r,
      color,
      width,
      0.12,
    );
  }
  use(a, kind, tier) {
    const fx = this.fx,
      c = LOOK[kind],
      big = 1 + tier * 0.12,
      { x, y, z } = a;
    fx.ring(x, y + 0.15, z, c, 3.2 * big, 0.45);
    fx.ring(x, y + 0.2, z, TIERS[tier].color, 2 * big, 0.35);
    if (kind === "MEDKIT") {
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * 2 * PI;
        this.hearts.add(
          x + sin(t) * 0.75,
          y + 0.2 + (i % 3) * 0.35,
          z + cos(t) * 0.75,
          a.vx * 0.95 + sin(t) * 0.6,
          2.6 + Math.random() * 1.6,
          a.vz * 0.95 + cos(t) * 0.6,
          0.9 + Math.random() * 0.4,
          0.2 + Math.random() * 0.14,
          i % 3 ? c : 0xeafff4,
          1.5,
        );
      }
    } else if (kind === "ENERGY") {
      for (let i = 0; i < 4; i++) {
        const t = (i / 4) * 2 * PI + 0.4;
        this.arcs.add(
          x + sin(t) * 1.7,
          y + 2.9,
          z + cos(t) * 1.7,
          x + sin(t) * 0.25,
          y + 0.9,
          z + cos(t) * 0.25,
          c,
          0.05,
          0.26,
        );
      }
      for (let i = 0; i < 8; i++)
        this.bolts.add(
          x + rnd(0.5),
          y + 1 + rnd(0.7),
          z + rnd(0.5),
          a.vx * 0.95 + rnd(3),
          3 + rnd(1.5),
          a.vz * 0.95 + rnd(3),
          0.7,
          0.34,
          i % 2 ? 0xffd23a : c,
          -2,
          rnd(1),
        );
    } else if (kind === "TURBO") {
      for (let i = 0; i < 26; i++)
        this.embers.add(
          x + rnd(0.3),
          y + 0.12,
          z + rnd(0.3),
          -sin(a.yaw) * (5 + Math.random() * 9) + rnd(2.5),
          Math.random() * 3,
          -cos(a.yaw) * (5 + Math.random() * 9) + rnd(2.5),
          0.35 + Math.random() * 0.3,
          0.3 + Math.random() * 0.25,
          i % 3 ? c : 0xffe27a,
          5,
          3,
        );
      fx.ring(x, y + 0.7, z, 0xffe27a, 2.6, 0.3, sin(a.yaw), cos(a.yaw));
    } else if (kind === "SHIELD") {
      for (let i = 0; i < 3; i++)
        fx.ring(
          x,
          y + 0.3 + i * 0.75,
          z,
          i % 2 ? 0xffffff : c,
          1.9,
          0.3 + i * 0.1,
        );
      for (let i = 0; i < 14; i++) {
        const t = (i / 14) * 2 * PI;
        // Shards fly inwards and snap into the shell.
        this.embers.add(
          x + sin(t) * 2.4,
          y + 0.3 + (i % 4) * 0.5,
          z + cos(t) * 2.4,
          -sin(t) * 5 + a.vx,
          0.6,
          -cos(t) * 5 + a.vz,
          0.4,
          0.26,
          i % 2 ? c : 0xffffff,
        );
      }
    } else if (kind === "RAGE") {
      fx.impact(x, y + 1.2, z, c, "rage");
      for (let i = 0; i < 24; i++) {
        const t = Math.random() * 2 * PI;
        this.embers.add(
          x + sin(t) * 0.5,
          y + Math.random() * 1.2,
          z + cos(t) * 0.5,
          a.vx * 0.95 + sin(t) * 2,
          2.5 + Math.random() * 3,
          a.vz * 0.95 + cos(t) * 2,
          0.5 + Math.random() * 0.3,
          0.24 + Math.random() * 0.24,
          i % 3 ? c : 0xffa14d,
          3,
          2,
        );
      }
    }
  }
  pickup(a, tier, d) {
    const c = TIERS[tier].color,
      n = 8 + tier * 5;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 2 * PI;
      this.embers.add(
        d.x + sin(t) * 0.3,
        d.y + 0.6,
        d.z + cos(t) * 0.3,
        sin(t) * (2 + tier * 0.6),
        1.5 + Math.random() * 3,
        cos(t) * (2 + tier * 0.6),
        0.45 + tier * 0.08,
        0.2 + tier * 0.02,
        i % 4 ? c : 0xffffff,
        1,
        2,
      );
    }
    if (tier > 2)
      this.fx.ring(d.x, d.y + 0.1, d.z, 0xffffff, 3 + tier * 0.5, 0.5);
  }
  // The strike itself, whether or not it lands.
  contact(a, mv) {
    if (!mv.gear) return;
    const fx = this.fx,
      s = sin(a.yaw),
      c = cos(a.yaw);
    if (mv.pose === "stick" || mv.pose === "stickHeavy") {
      // The blade scrapes the ground.
      const n = mv.heavy ? 18 : 9;
      for (let i = 0; i < n; i++) {
        const t = a.yaw + (mv.heavy ? (i / n) * 2 * PI : rnd(0.9));
        this.embers.add(
          a.x + sin(t) * 1.7,
          a.y + 0.12,
          a.z + cos(t) * 1.7,
          sin(t) * 6,
          1.5 + Math.random() * 2,
          cos(t) * 6,
          0.35,
          0.22,
          i % 3 ? LOOK.STICK : 0xffffff,
          -4,
          2,
        );
      }
    } else if (mv.pose === "knuckle" || mv.pose === "knuckleHeavy") {
      const n = mv.heavy ? 4 : 2;
      this.hand(a, 0, P);
      for (let i = 0; i < n; i++)
        this.arcs.add(
          P.x,
          P.y,
          P.z,
          a.x + s * (2 + rnd(0.4)) + rnd(0.7),
          a.y + 1.2 + rnd(0.6),
          a.z + c * (2 + rnd(0.4)) + rnd(0.7),
          LOOK.KNUCKLES,
          mv.heavy ? 0.1 : 0.06,
          0.14,
        );
    } else if (mv.heavy)
      fx.ring(a.x + s, a.y + 1, a.z + c, LOOK.BAT, 2.8, 0.24, s, c);
  }
  // A blow that landed on `b`, at the given point.
  hit(a, b, mv, x, y, z) {
    const fx = this.fx;
    if (b.shield > 0) this.guard(b, x, y, z);
    if (mv.id === "pellet") {
      fx.ring(x, y, z, LOOK.SLINGSHOT, 1.3, 0.18, sin(a.yaw), cos(a.yaw));
      for (let i = 0; i < 6; i++)
        this.embers.add(
          x,
          y,
          z,
          rnd(5),
          rnd(4) + 1,
          rnd(5),
          0.3,
          0.17,
          0xffe2a8,
          -9,
          3,
        );
      return;
    }
    if (mv.id === "ring") {
      fx.ring(x, y, z, LOOK.BOOMERANG, 1.8, 0.22, sin(a.yaw), cos(a.yaw));
      for (let i = 0; i < 8; i++)
        this.embers.add(
          x,
          y,
          z,
          rnd(6),
          rnd(5),
          rnd(6),
          0.3,
          0.2,
          i % 2 ? LOOK.BOOMERANG : 0xffffff,
          0,
          3,
        );
      return;
    }
    if (!mv.gear) return;
    if (mv.close) {
      // Shock: arcs run over the victim.
      for (let i = 0; i < (mv.heavy ? 6 : 3); i++)
        this.crackle(b, LOOK.KNUCKLES, 0.6, 0.06);
      for (let i = 0; i < (mv.heavy ? 6 : 3); i++)
        this.bolts.add(
          x,
          y,
          z,
          rnd(5),
          2 + rnd(3),
          rnd(5),
          0.45,
          0.32,
          i % 2 ? 0xffe14d : LOOK.KNUCKLES,
          -6,
          rnd(2),
        );
    } else {
      const c =
        mv.pose === "bat" || mv.pose === "batHeavy" ? LOOK.BAT : LOOK.STICK;
      fx.ring(x, y, z, c, mv.heavy ? 3.6 : 2, 0.26, sin(a.yaw), cos(a.yaw));
      const n = mv.heavy ? 18 : 8;
      for (let i = 0; i < n; i++)
        this.embers.add(
          x,
          y,
          z,
          sin(a.yaw) * 7 + rnd(6),
          2 + rnd(5),
          cos(a.yaw) * 7 + rnd(6),
          0.4,
          0.24,
          i % 3 ? c : 0xfff3c0,
          -7,
          4,
        );
    }
    if (a.rageT > 0)
      fx.ring(x, y, z, LOOK.RAGE, 2.2, 0.2, sin(a.yaw), cos(a.yaw));
  }
  // Ripples on a shell that soaks a blow. It lights up there, see `cover` in
  // loot.js.
  guard(b, x, y, z) {
    b.shellHit = 1;
    (b.shellAt ||= new T.Vector3()).set(x, y, z);
    this.fx.ring(x, y, z, 0xbdf0ff, 1.5, 0.25, b.rx - x, b.rz - z);
  }
  shellBreak(a) {
    const at = middle(a, P);
    for (let i = 0; i < 22; i++) {
      const t = Math.random() * 2 * PI,
        u = Math.random() * 1.8;
      this.embers.add(
        at.x + sin(t),
        at.y + 0.2 + u,
        at.z + cos(t),
        sin(t) * 6,
        2 + rnd(3),
        cos(t) * 6,
        0.6,
        0.34,
        i % 3 ? LOOK.SHIELD : 0xffffff,
        -9,
        5,
      );
    }
  }
  shoot(a) {
    const s = sin(a.yaw),
      c = cos(a.yaw);
    for (let i = 0; i < 5; i++)
      this.embers.add(
        a.x + s,
        a.y + 1.25,
        a.z + c,
        s * 9 + rnd(3),
        rnd(2),
        c * 9 + rnd(3),
        0.2,
        0.17,
        0xffe2a8,
        0,
        2,
      );
  }
  // Runs each frame, after the weapons have been placed in the hands.
  // `real` as in fx.js: embers and bolts fly on while a hit is held.
  update(dt, team, held, camera, real = dt) {
    for (const a of team) {
      const o = held[a.id],
        blade = this.blades[a.id],
        kind = a.shot.live ? "BOOMERANG" : a.gear,
        edge = o.visible && EDGE[kind],
        mv = a.move,
        on =
          !!edge &&
          (a.shot.live ||
            !!(
              mv &&
              mv.gear &&
              a.mt > mv.w * 0.72 &&
              a.mt < mv.w + mv.a + 0.05
            ));
      if (edge) {
        P.set(0, edge[0], 0).applyMatrix4(o.matrixWorld);
        Q.set(0, edge[1], 0).applyMatrix4(o.matrixWorld);
        blade.color.set(a.rageT > 0 ? LOOK.RAGE : LOOK[kind]);
        if (a.tier > 2)
          blade.color.lerp(this.gild.set(TIERS[a.tier].color), 0.5);
      }
      blade.update(dt, on, P, Q);
      if (!(a.hp > 0) || !dt) continue;
      // Lasting glows, about 30 beats a second at any frame rate.
      this.beat[a.id] += dt;
      if (this.beat[a.id] < 1 / 30) continue;
      this.beat[a.id] = 0;
      const calm = Math.random();
      if (a.energyT > 0) {
        if (calm < 0.35) this.crackle(a, LOOK.ENERGY);
        if (calm > 0.9)
          this.bolts.add(
            a.rx + rnd(0.5),
            a.ry + 0.4,
            a.rz + rnd(0.5),
            a.vx * 0.7,
            2.5,
            a.vz * 0.7,
            0.6,
            0.22,
            0xffd23a,
            0,
          );
      }
      if (a.turboT > 0)
        for (let i = 0; i < 2; i++) {
          a.limbs[i].foot.getWorldPosition(P);
          this.embers.add(
            P.x - sin(a.yaw) * 0.25,
            P.y - 0.02,
            P.z - cos(a.yaw) * 0.25,
            a.vx * 0.35 + rnd(0.6),
            0.6 + Math.random(),
            a.vz * 0.35 + rnd(0.6),
            0.3,
            0.2 + Math.random() * 0.16,
            calm < 0.35 ? 0xffe27a : LOOK.TURBO,
            4,
            2,
          );
        }
      if (a.rageT > 0) {
        this.hand(a, calm < 0.5 ? 0 : 1, P);
        this.embers.add(
          P.x + rnd(0.08),
          P.y,
          P.z + rnd(0.08),
          a.vx * 0.75 + rnd(0.4),
          1.2,
          a.vz * 0.75 + rnd(0.4),
          0.38,
          0.22 + Math.random() * 0.12,
          calm < 0.3 ? 0xffa14d : LOOK.RAGE,
          4,
          2,
        );
      }
      if (kind === "KNUCKLES" && !a.shot.live && calm < 0.12) {
        this.hand(a, 0, P);
        this.arcs.add(
          P.x + rnd(0.2),
          P.y + rnd(0.2),
          P.z + rnd(0.2),
          P.x + rnd(0.3),
          P.y + rnd(0.3),
          P.z + rnd(0.3),
          LOOK.KNUCKLES,
          0.025,
          0.1,
        );
      }
    }
    for (const o of [this.hearts, this.bolts, this.embers, this.arcs])
      o.update(real, camera);
  }
  gild = new T.Color();
}
