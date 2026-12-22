// Blends poses over time and applies them to the procedural rig from art.js.
import * as T from "three";
import { groundAt } from "../core/world.js";
import { mergeJoints } from "./merge.js";
import { J, JOINTS, targetPose } from "./poses.js";
import {
  sin,
  cos,
  abs,
  max,
  min,
  exp,
  PI,
  clamp,
  damp,
  smooth,
  wrap,
} from "../core/math.js";
const up = new T.Vector3(),
  fwd = new T.Vector3(),
  side = new T.Vector3(),
  basis = new T.Matrix4(),
  want = new T.Quaternion();
const lean = new T.Quaternion(),
  axis = new T.Vector3(0, 0, 1);
export class Animator {
  constructor(a) {
    this.a = a;
    mergeJoints(a.root);
    this.now = new Float32Array(JOINTS.length);
    this.goal = new Float32Array(JOINTS.length);
    this.quat = new T.Quaternion();
    this.squash = 0;
    this.roll = 0;
    a.root.rotation.order = "YXZ";
    this.height = a.root.scale.y;
    this.width = a.root.scale.x;
  }
  update(dt, x, y, z, time) {
    const a = this.a,
      o = this.now,
      g = this.goal;
    if (a.useT > 0) a.useT -= dt; // only drawn, so the rules never see it
    const k = 1 - exp(-targetPose(a, g, time) * dt);
    for (let i = 0; i < o.length; i++) o[i] += (g[i] - o[i]) * k;
    // Root: stand on whatever surface is being skated.
    if (a.mode === "wall") {
      up.set(a.wnx * 0.9, abs(a.wt) < 4 ? 0.12 : 0.5, a.wnz * 0.9).normalize();
      fwd.set(-a.wnz * a.wt, a.vy, a.wnx * a.wt);
      if (fwd.lengthSq() < 1) fwd.set(0, 1, 0);
    } else {
      up.set(0, 1, 0);
      if (a.mode === "ground") {
        const h = groundAt(a.x, a.z, a.y);
        up.set(
          (h - groundAt(a.x + 0.2, a.z, a.y + 0.2)) / 0.2,
          1,
          (h - groundAt(a.x, a.z + 0.2, a.y + 0.2)) / 0.2,
        );
        // Ledges are not slopes.
        if (abs(up.x) > 1 || abs(up.z) > 1) up.set(0, 1, 0);
        up.normalize();
      }
      fwd.set(sin(a.yaw), 0, cos(a.yaw));
    }
    side.crossVectors(up, fwd).normalize();
    fwd.crossVectors(side, up);
    want.setFromRotationMatrix(basis.makeBasis(side, up, fwd));
    this.quat.slerp(
      want,
      1 - exp(-(a.reverseT > 0.2 ? 13 : a.mode === "wall" ? 20 : 30) * dt),
    );
    const bank =
      a.mode === "ground" || a.mode === "air"
        ? -a.turn * clamp(a.speed / 16, 0, 1) * (a.sliding ? 0.5 : 0.36) -
          a.dodgeSide * (a.dodgeT > 0 ? 0.45 : 0)
        : 0;
    this.roll = damp(this.roll, bank, 14, dt);
    a.root.quaternion
      .copy(this.quat)
      .multiply(lean.setFromAxisAngle(axis, this.roll));
    a.root.position.set(x, y, z);
    if (a.mode === "wall") {
      a.root.position.x -= a.wnx * 0.42;
      a.root.position.z -= a.wnz * 0.42;
    }
    // Stretch on launch, squash on landing.
    const sq =
      a.land > 0
        ? -a.land * 0.45
        : a.mode === "air"
          ? clamp(abs(a.vy) * 0.006, 0, 0.1)
          : a.dashT > 0
            ? 0.1
            : 0;
    this.squash = damp(this.squash, sq, 20, dt);
    a.root.scale.set(
      this.width * (1 - this.squash * 0.5),
      this.height * (1 + this.squash),
      1 - this.squash * 0.5,
    );

    const { hips, chest, head, limbs } = a;
    let spin = 0;
    const mv = a.move;
    if (mv && a.mt >= mv.w) {
      const p = clamp((a.mt - mv.w) / (mv.a + mv.r * 0.5), 0, 1),
        turns =
          {
            spin: 2,
            twist: 2,
            sweep: 1,
            light3Juno: 1,
            light3Kiri: 1,
            light3Vale: 1,
            batHeavy: 1,
            stickHeavy: 1,
            finisher: 1,
          }[mv.id] || 0;
      spin = -turns * 2 * PI * (p < 1 ? 1 - (1 - p) * (1 - p) : 0);
    }
    const flip = a.flip > 0 ? -(1 - clamp(a.flip / 0.6, 0, 1)) * 2 * PI : 0;
    hips.rotation.set(o[J.hx] + flip, o[J.hy] + spin, o[J.hz], "YXZ");
    chest.rotation.set(o[J.cx], o[J.cy], o[J.cz]);
    head.rotation.set(o[J.nx], clamp(o[J.ny], -0.9, 0.9), 0);
    let low = 0;
    const bend = 0.16 + o[J.crouch] * 1.1;
    for (const l of limbs) {
      const R = l.s < 0;
      const lx = o[R ? J.rlx : J.llx],
        lz = o[R ? J.rlz : J.llz],
        ly = o[R ? J.rly : J.lly],
        kn = o[R ? J.rkn : J.lkn];
      l.leg.rotation.set(lx - bend, ly, l.s * lz);
      l.knee.rotation.x = clamp(kn + bend * 1.95, 0, 2.5);
      l.foot.rotation.set(
        clamp(-l.leg.rotation.x - l.knee.rotation.x - o[J.hx] * 0.6, -0.9, 0.7),
        0,
        -l.s * lz * 0.75,
      );
      const reach =
        0.146 +
        (0.43 * cos(l.leg.rotation.x) +
          0.4 * cos(l.leg.rotation.x + l.knee.rotation.x)) *
          cos(lz);
      low = max(low, reach);
      l.arm.rotation.set(o[R ? J.rax : J.lax], 0, l.s * o[R ? J.raz : J.laz]);
      l.elbow.rotation.x = o[R ? J.rel : J.lel];
    }
    const lying = clamp(-o[J.hx] - 0.6, 0, 0.9) * (a.down > 0 ? 1 : 0);
    hips.position.set(-o[J.sway], low * (1 - lying) + 0.2 * lying, 0);
  }
}
