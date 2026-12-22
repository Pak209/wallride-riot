// Drives a rigged humanoid GLB from the procedural skeleton, so every pose in
// poses.js works on it without clips. Bones are matched by name (Mixamo, Meshy
// or SMPL style) and any T-pose or A-pose rest is corrected automatically.
import * as T from "three";
import { Animator } from "./animator.js";

const DOWN = new T.Vector3(0, -1, 0);
const v1 = new T.Vector3(),
  v2 = new T.Vector3(),
  q1 = new T.Quaternion(),
  q2 = new T.Quaternion(),
  inv = new T.Matrix4();

const clean = (n) => n.toLowerCase().replace(/mixamorig|[^a-z0-9]/g, "");
// Right-hand names; the left ones are derived.
const LIMB = {
  arm: ["rightarm", "rightupperarm", "upperarmr", "rightshoulder", "rshoulder"],
  elbow: [
    "rightforearm",
    "rightlowerarm",
    "forearmr",
    "lowerarmr",
    "rightelbow",
    "relbow",
  ],
  hand: ["righthand", "handr", "rightwrist", "rwrist"],
  leg: [
    "rightupleg",
    "rightupperleg",
    "rightthigh",
    "thighr",
    "upperlegr",
    "righthip",
    "rhip",
  ],
  knee: [
    "rightleg",
    "rightlowerleg",
    "rightshin",
    "shinr",
    "calfr",
    "lowerlegr",
    "rightknee",
    "rknee",
  ],
  foot: ["rightfoot", "footr", "rightankle", "rankle"],
};
const CENTER = {
  hips: ["hips", "pelvis", "hip"],
  head: ["head"],
};
const mirror = (n) =>
  n.startsWith("right")
    ? "left" + n.slice(5)
    : n.endsWith("r") && !n.endsWith("er")
      ? n.slice(0, -1) + "l"
      : n[0] === "r"
        ? "l" + n.slice(1)
        : n;

// Boots reach further forward than shins, so the mesh itself shows its front.
// Returns +1 or -1 along z for a standing model whose arms span x.
export function meshFront(model) {
  const box = new T.Box3().setFromObject(model, true),
    tall = box.max.y - box.min.y;
  const boot = [Infinity, -Infinity],
    shin = [Infinity, -Infinity];
  model.traverse((o) => {
    if (!o.isMesh) return;
    for (let i = 0; i < o.geometry.attributes.position.count; i++) {
      o.getVertexPosition(i, v1).applyMatrix4(o.matrixWorld);
      const h = (v1.y - box.min.y) / tall;
      const part =
        h > 0.03 && h < 0.09 ? boot : h > 0.2 && h < 0.24 ? shin : null;
      if (!part) continue;
      part[0] = Math.min(part[0], v1.z);
      part[1] = Math.max(part[1], v1.z);
    }
  });
  return boot[0] + boot[1] > shin[0] + shin[1] ? 1 : -1;
}

// `reversed` swaps the sides of a rig that was fitted back to front.
export function mapBones(model, reversed = false) {
  const names = new Map();
  model.traverse((o) => o.isBone && names.set(clean(o.name), o));
  const pick = (list, what) => {
    for (const n of list) if (names.has(n)) return names.get(n);
    throw new Error("Rig has no " + what + " bone: " + [...names.keys()]);
  };
  const out = { sides: [] };
  for (const k in CENTER) out[k] = pick(CENTER[k], k);
  for (const s of [-1, 1]) {
    const limb = { s };
    for (const k in LIMB)
      limb[k] = pick(
        s < 0 !== reversed ? LIMB[k] : LIMB[k].map(mirror),
        (s < 0 ? "right " : "left ") + k,
      );
    out.sides.push(limb);
  }
  // Spine numbering differs between exporters, so follow the hierarchy: every
  // bone between the hips and the joint that carries both arms and the head.
  const above = (o) => {
    const up = [];
    for (; o; o = o.parent) up.push(o);
    return up;
  };
  const left = above(out.sides[1].arm),
    head = above(out.head);
  let o = above(out.sides[0].arm).find(
    (n) => left.includes(n) && head.includes(n),
  );
  out.spine = [];
  for (; o && o !== out.hips; o = o.parent) out.spine.unshift(o);
  if (!o || !out.spine.length)
    throw new Error("Rig has no spine above the hips");
  return out;
}

export class RetargetAnimator extends Animator {
  // `height` is the standing height in metres. The facing is read from the rig.
  constructor(a, model, height) {
    super(a);
    this.model = model;
    // The drawn body moves to the model; the old one only supplies motion.
    a.root.traverse((o) => o.isMesh && (o.visible = false));
    const stand = new T.Group();
    a.root.add(stand);
    stand.add(model);
    this.stand = stand;
    model.updateMatrixWorld(true);
    // Turn the model so its left arm is at +x. Auto-riggers sometimes fit the
    // skeleton back to front; the mesh then shows its back and the sides swap.
    const square = () => {
      const [r, l] = mapBones(model, this.reversed).sides;
      l.arm.getWorldPosition(v1).sub(r.arm.getWorldPosition(v2));
      model.rotation.y += Math.atan2(v1.z, v1.x);
      model.updateMatrixWorld(true);
    };
    this.reversed = false;
    square();
    if (meshFront(model) < 0) {
      this.reversed = true;
      square();
    }
    const box = new T.Box3().setFromObject(model, true);
    const k = height / (box.max.y - box.min.y);
    model.scale.multiplyScalar(k);
    model.position.y -= box.min.y * k;
    // Undo the per-skater stretch meant for the procedural bodies.
    this.width = this.height = 1;
    a.root.scale.set(1, 1, 1);
    a.root.position.set(0, 0, 0);
    a.root.quaternion.identity();
    a.root.updateMatrixWorld(true);

    const b = (this.bones = mapBones(model, this.reversed));
    this.links = [];
    const link = (bone, driver, child, from = null, mix = 1) => {
      const rest = bone.getWorldQuaternion(new T.Quaternion());
      if (child) {
        bone.getWorldPosition(v1);
        child.getWorldPosition(v2).sub(v1).normalize();
        rest.premultiply(q1.setFromUnitVectors(v2, DOWN));
      }
      this.links.push({ bone, driver, rest, from, mix });
    };
    link(b.hips, a.hips);
    b.spine.forEach((s, i) =>
      link(s, a.chest, null, a.hips, (i + 1) / b.spine.length),
    );
    link(b.head, a.head);
    b.sides.forEach((l, i) => {
      const d = a.limbs[i];
      link(l.arm, d.arm, l.elbow);
      link(l.elbow, d.elbow, l.hand);
      link(l.leg, d.leg, l.knee);
      link(l.knee, d.knee, l.foot);
      link(l.foot, d.foot);
    });
    const at = (o) => o.getWorldPosition(new T.Vector3());
    const l = b.sides[0];
    this.thigh = at(l.leg).distanceTo(at(l.knee));
    this.shin = at(l.knee).distanceTo(at(l.foot));
    this.ankle = at(l.foot).y;
    this.drop = at(b.hips).y - at(l.leg).y;
    // Weapons and items follow the visible palm, a little past the wrist.
    const palm = (l) => {
      const grip = new T.Object3D();
      l.hand.add(grip);
      grip.position.copy(
        l.hand.worldToLocal(
          at(l.hand).sub(at(l.elbow)).setLength(0.1).add(at(l.hand)),
        ),
      );
      return grip;
    };
    a.grip = palm(l);
    a.gripL = palm(b.sides[1]);
  }
  update(dt, x, y, z, time) {
    super.update(dt, x, y, z, time);
    const a = this.a,
      b = this.bones;
    a.root.updateMatrixWorld(true);
    // Parents come before children in `links`, so each world pose is final.
    for (const { bone, driver, rest, from, mix } of this.links) {
      driver.getWorldQuaternion(q1);
      if (mix < 1) q1.slerp(from.getWorldQuaternion(q2), 1 - mix);
      q1.multiply(rest);
      bone.parent.updateWorldMatrix(true, false);
      bone.parent.getWorldQuaternion(bone.quaternion).invert().multiply(q1);
    }
    // Plant the lower skate using this body's own leg lengths.
    let low = 0;
    for (const l of a.limbs) {
      const lift = l.leg.rotation.x;
      low = Math.max(
        low,
        (this.thigh * Math.cos(lift) +
          this.shin * Math.cos(lift + l.knee.rotation.x)) *
          Math.cos(l.leg.rotation.z),
      );
    }
    const h = a.hips.position;
    const lying =
      a.down > 0 ? Math.min(0.9, Math.max(0, -a.hips.rotation.x - 0.6)) : 0;
    v1.set(
      h.x,
      (low + this.ankle + this.drop) * (1 - lying) + 0.2 * lying,
      h.z,
    ).applyMatrix4(a.root.matrixWorld);
    b.hips.position.copy(
      v1.applyMatrix4(inv.copy(b.hips.parent.matrixWorld).invert()),
    );
    this.model.updateMatrixWorld(true);
  }
}
