// Drives a rigged humanoid GLB from the procedural skeleton, so every clip works
// on it. The skeleton takes on the measures of the rig, so that skates, fists
// and weapons end up where the clips put them. Bones are matched by name
// (Mixamo, Meshy or SMPL style) and any T-pose or A-pose rest is corrected
// automatically.
import * as T from "three";
import { Animator } from "./animator.js";
import { HAND, HOLD, PARTS, closed, handFor, held, pastOf } from "./hands.js";
import { Strands } from "./sway.js";
import { quick } from "./turns.js";
import { exp } from "../core/math.js";

const DOWN = new T.Vector3(0, -1, 0);
const v1 = new T.Vector3(),
  v2 = new T.Vector3(),
  q1 = new T.Quaternion(),
  q2 = new T.Quaternion(),
  q3 = new T.Quaternion(),
  inv = new T.Matrix4(),
  X = new T.Vector3(1, 0, 0),
  Y = new T.Vector3(0, 1, 0),
  Z = new T.Vector3(0, 0, 1),
  ONE = new T.Quaternion();
// How much of the arm's swing the collarbone joins, more as the arm goes up or
// forward; how much of its twist the shoulder end of the upper arm takes, and
// the hip end of the thigh; and how much of the head's turn the neck.
const COLLAR = [0.28, 0.17, 0.07],
  TWIST = 0.3,
  HIP = 0.25,
  NECK = 0.5;
// The part of a turn that is about the length of a limb.
const roll = (q, share = 1) => {
  q.set(0, q.y, 0, q.w);
  if (q.w < 0) q.set(0, -q.y, 0, -q.w);
  return q.lengthSq() < 1e-8
    ? q.identity()
    : q.normalize().slerp(ONE, 1 - share);
};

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
    // Measured at rest: a body can arrive while its skater is on the move, and
    // must not take over the way they are turned just then.
    a.root.position.set(0, 0, 0);
    a.root.quaternion.identity();
    a.root.updateMatrixWorld(true);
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
    const box = new T.Box3().setFromObject(model, true),
      k = height / (box.max.y - box.min.y);
    model.scale.multiplyScalar(k);
    model.position.y -= box.min.y * k;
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
    this.arms = b.sides.map((l, i) => this.flesh(l, a.limbs[i]));
    b.sides.forEach((l, i) => {
      const d = a.limbs[i];
      link(l.arm, d.arm, l.elbow);
      link(l.elbow, d.elbow, l.hand);
      link(l.leg, d.leg, l.knee);
      link(l.knee, d.knee, l.foot);
      link(l.foot, d.foot);
      // Boots were modelled toes out; wheels roll straight ahead.
      this.links.at(-1).rest.copy(this.arms[i].skate);
    });
    const at = (o) => o.getWorldPosition(new T.Vector3()),
      l = b.sides[0];
    this.fit(at);
    // Weapons and items follow the visible palm, a little past the wrist.
    const palm = (l, i) => {
      const f = this.arms[i],
        grip = new T.Object3D();
      if (f.fingers.length) return this.palm(l, f);
      l.hand.add(grip);
      grip.position.copy(
        l.hand.worldToLocal(
          at(l.hand).sub(at(l.elbow)).setLength(0.1).add(at(l.hand)),
        ),
      );
      return grip;
    };
    a.grip = palm(l, 0);
    a.gripL = palm(b.sides[1], 1);
    // Where a weapon's grip is in a hand that hangs down, from the wrist.
    this.arms.forEach((f, i) => {
      const g = i ? a.gripL : a.grip;
      f.held = g.position
        .clone()
        .multiply(f.hand.getWorldScale(new T.Vector3()))
        .applyQuaternion(f.hang);
      f.side = g.userData.palm || 0;
      f.holds = {};
      if (f.fingers.length < 3) return;
      const pad = this.pad(f),
        [j0, j1, j2] = f.fingers.map(at),
        long = [j0.distanceTo(j1), j1.distanceTo(j2), j1.distanceTo(j2) * 0.8];
      for (const k in HOLD)
        if (HOLD[k].round) {
          const own = (f.holds[k] = [...HAND[HOLD[k].hand]]);
          closed(HOLD[k].round, pad, long).forEach((x, j) => (own[j] = x));
        }
    });
    // From here on every bone is asked for its turn in every frame.
    a.root.traverse((o) => o.isMesh || quick(o));
    this.strands = new Strands(model);
  }
  // Gives the skeleton that drives this rig the rig's own measures.
  fit(at) {
    const a = this.a,
      b = this.bones,
      d = this.body,
      hips = at(b.hips),
      top = b.spine.at(-1),
      chest = at(top);
    d.spine = b.spine.map((s, i) => ({
      at: at(s).sub(i ? at(b.spine[i - 1]) : hips),
      mix: (i + 1) / b.spine.length,
    }));
    // The neck, not the head: that is where it hinges.
    d.neck.copy(at(b.head).sub(chest));
    d.trunk.copy(d.neck).multiplyScalar(0.75);
    b.sides.forEach((l, i) => {
      const [arm, elbow, hand, leg, knee, foot] = [
        l.arm,
        l.elbow,
        l.hand,
        l.leg,
        l.knee,
        l.foot,
      ].map(at);
      d.hip[i].copy(leg).sub(hips);
      d.thigh[i] = leg.distanceTo(knee);
      d.shin[i] = knee.distanceTo(foot);
      d.shoulder[i].copy(arm).sub(chest);
      d.upper[i] = arm.distanceTo(elbow);
      d.fore[i] = elbow.distanceTo(hand);
      const f = this.arms[i];
      // From the ankle to the middle of the wheels, toes straight ahead.
      d.sole[i].copy(f.sole);
      if (f.fingers.length) d.fist = at(f.fingers[0]).distanceTo(hand) + 0.02;
      // The driver's joints.
      const j = a.limbs[i];
      j.leg.position.copy(d.hip[i]);
      j.knee.position.set(0, -d.thigh[i], 0);
      j.foot.position.set(0, -d.shin[i], 0);
      j.arm.position.copy(d.shoulder[i]);
      j.elbow.position.set(0, -d.upper[i], 0);
      j.hand.position.set(0, -d.fore[i], 0);
    });
    a.head.position.copy(d.neck);
    this.girth(hips.y, chest.y);
    d.ready();
    this.twin.like(d);
    this.shoulders = [new T.Vector3(), new T.Vector3()];
  }
  // How thick trunk, forearms and thighs are: the skin that hangs mostly on
  // those bones, but for a few odd ends of clothes.
  girth(low, high) {
    const b = this.bones,
      d = this.body,
      l = b.sides[0],
      { roll, thigh } = this.arms[0], // they take a limb's twist: same flesh
      wide = [],
      deep = [],
      around = [[], []],
      limbs = [
        [l.elbow, l.hand, roll],
        [l.leg, l.knee, thigh],
      ].map(([from, to, too]) => {
        const a = from.getWorldPosition(new T.Vector3());
        return [from, a, to.getWorldPosition(new T.Vector3()).sub(a), too];
      });
    this.model.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      const { position, skinIndex, skinWeight } = o.geometry.attributes,
        { bones } = o.skeleton;
      for (let i = 0; i < position.count; i++) {
        let top = 0;
        for (let k = 1; k < 4; k++)
          if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, top))
            top = k;
        const bone = bones[skinIndex.getComponent(i, top)];
        o.getVertexPosition(i, v1).applyMatrix4(o.matrixWorld);
        if (bone === b.hips || b.spine.includes(bone)) {
          if (v1.y < low || v1.y > high) continue;
          wide.push(v1.x);
          deep.push(v1.z);
        }
        limbs.forEach(([from, a, way, too], k) => {
          if (bone !== from && bone !== too) return;
          const at = v1.sub(a).dot(way) / way.lengthSq();
          if (at > 0.1 && at < 0.9)
            around[k].push(v1.addScaledVector(way, -at).length());
        });
      }
    });
    const part = (list, k) =>
      list.sort((p, q) => p - q)[Math.floor((list.length - 1) * k)];
    if (wide.length < 40) return;
    d.girth = [wide, deep].map((q) => (part(q, 0.95) - part(q, 0.05)) / 2);
    d.girth.push(0);
    if (around.every((q) => q.length > 8))
      d.flesh = around.map((q) => part(q, 0.6));
  }
  // The parts of one side beyond its main bones: collarbone, the bones that take
  // a limb's twist, wrist, fingers and thumb. tools/rig-fix.mjs adds them; other
  // rigs may lack some.
  flesh(l, d) {
    const side = clean(l.arm.name).replace(/arm$/, ""),
      find = (n) => {
        let hit = null;
        this.model.traverse((o) => {
          if (o.isBone && clean(o.name) === side + n) hit = o;
        });
        return hit;
      },
      turn = (o) => o.getWorldQuaternion(new T.Quaternion()),
      way = (a, b) =>
        b
          .getWorldPosition(new T.Vector3())
          .sub(a.getWorldPosition(v1))
          .normalize(),
      // A resting bone as it is when its limb hangs down.
      hung = (bone, child) =>
        turn(bone).premultiply(q1.setFromUnitVectors(way(bone, child), DOWN)),
      f = {
        d,
        l,
        out: d.s, // the side of the body, as the sign of x
        collar: find("shoulder"),
        twist: find("armtwist"),
        roll: find("forearmtwist"),
        thigh: find("uplegtwist"),
        foreHang: hung(l.elbow, l.hand),
        legHang: hung(l.leg, l.knee),
        hand: l.hand,
        fingers: ["finger1", "finger2", "finger3"].map(find).filter(Boolean),
        thumb: ["thumb1", "thumb2"].map(find).filter(Boolean),
        now: Float32Array.from(HAND.relaxed),
        reach: way(l.arm, l.elbow),
      };
    if (f.thumb.length === 2) f.point = way(...f.thumb);
    if (f.collar === l.arm) f.collar = null;
    if (f.collar) f.collarRest = turn(f.collar);
    f.armRest = turn(l.arm);
    // Fingers and thumb turn about the axes of the resting hand.
    f.handRest = turn(l.hand);
    f.handBack = f.handRest.clone().invert();
    // The hand as it is when the arm hangs down.
    f.hang = f.handRest
      .clone()
      .premultiply(q1.setFromUnitVectors(way(l.elbow, l.hand), DOWN));
    // The skates were modelled toes out and a little up or down. A driver's foot
    // that is straight and level puts all wheels on the ground.
    const w = this.wheels(l.foot);
    f.skate = turn(l.foot).premultiply(w.turn);
    f.sole = w.sole;
    const { head } = this.bones,
      neck = head.parent;
    if (neck.isBone && !this.bones.spine.includes(neck))
      this.neck = { neck, head, rest: turn(neck), headRest: turn(head) };
    return f;
  }
  // `turn` puts a skate straight ahead, its first and last wheel level; `sole`
  // is then the middle of its base, from the ankle, as low as the lowest wheel.
  // The wheels are the lowest part of the mesh, and it is longest the way they
  // roll.
  wheels(foot) {
    const ankle = foot.getWorldPosition(new T.Vector3()),
      low = [],
      turn = new T.Quaternion();
    this.model.traverse((o) => {
      if (!o.isMesh) return;
      for (let i = 0; i < o.geometry.attributes.position.count; i++) {
        o.getVertexPosition(i, v1).applyMatrix4(o.matrixWorld);
        if (v1.y < ankle.y * 0.12 && v1.x * ankle.x > 0)
          low.push(v1.clone().sub(ankle));
      }
    });
    if (low.length < 8) return { turn, sole: new T.Vector3(0, -ankle.y, 0) };
    const mean = (f) => low.reduce((s, p) => s + f(p), 0) / low.length,
      x = mean((p) => p.x),
      z = mean((p) => p.z),
      xx = mean((p) => (p.x - x) ** 2),
      zz = mean((p) => (p.z - z) ** 2),
      xz = mean((p) => (p.x - x) * (p.z - z));
    turn.setFromAxisAngle(Y, -0.5 * Math.atan2(2 * xz, zz - xx));
    for (const p of low) p.applyQuaternion(turn);
    // The first and the last wheel, where they touch the ground.
    low.sort((a, b) => a.z - b.z);
    const wheel = (low.at(-1).z - low[0].z) / 5,
      touch = (l) => l.reduce((m, p) => (p.y < m.y ? p : m)),
      back = touch(low.filter((p) => p.z < low[0].z + wheel)),
      front = touch(low.filter((p) => p.z > low.at(-1).z - wheel)),
      slope = Math.atan2(front.y - back.y, front.z - back.z);
    turn.premultiply(q1.setFromAxisAngle(X, slope));
    for (const p of low) p.applyQuaternion(q1);
    const sole = new T.Vector3(
      mean((p) => p.x),
      touch(low).y,
      (front.z + back.z) / 2,
    );
    return { turn, sole };
  }
  // A frame in the palm: -y along the fingers, +z towards the thumb.
  palm(l, f) {
    const grip = new T.Object3D(),
      knuckle = f.fingers[0].getWorldPosition(new T.Vector3()),
      wrist = l.hand.getWorldPosition(v2);
    const pad = this.pad(f);
    grip.position.copy(
      l.hand.worldToLocal(
        wrist
          .sub(knuckle)
          .setLength(pad)
          .add(knuckle)
          .setY(knuckle.y - pad),
      ),
    );
    grip.quaternion.copy(f.hang).invert();
    grip.userData.palm = -f.out; // the way the palm faces along x
    grip.userData.span = f.span = this.span(f);
    l.hand.add(grip);
    return grip;
  }
  // How wide the hand is across its knuckles.
  span(f) {
    let lo = 1,
      hi = -1;
    f.hand.getWorldPosition(v2);
    this.model.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      const { skinIndex: bone, skinWeight: w } = o.geometry.attributes,
        mine = o.skeleton.bones.indexOf(f.fingers[0]);
      for (let i = 0; i < bone.count; i++)
        for (let k = 0; k < 4; k++)
          if (w.getComponent(i, k) > 0.5 && bone.getComponent(i, k) === mine) {
            o.getVertexPosition(i, v1).applyMatrix4(o.matrixWorld).sub(v2);
            v1.applyQuaternion(q1.copy(f.handBack)).applyQuaternion(f.hang);
            lo = Math.min(lo, v1.z);
            hi = Math.max(hi, v1.z);
          }
    });
    return hi > lo ? hi - lo : 0.1;
  }
  // From the middle of the knuckles to the skin of the palm.
  pad(f) {
    const k = f.fingers[0].getWorldPosition(new T.Vector3()),
      m = f.fingers.at(-1).getWorldPosition(v1);
    return k.distanceTo(m) * 0.2;
  }
  // Collarbones follow the arms, so they come before them. The neck shares the
  // head's turn with it; the head hangs on the neck and is set again.
  collars() {
    this.a.chest.getWorldQuaternion(q2);
    const { neck: n } = this;
    if (n) {
      this.a.head.getWorldQuaternion(q3);
      this.face(n.neck, q1.copy(q2).slerp(q3, NECK).multiply(n.rest));
      this.face(n.head, q3.multiply(n.headRest));
    }
    for (const f of this.arms) {
      f.d.arm.getWorldQuaternion(q1);
      // Where the arm points, as the chest sees it.
      v1.copy(DOWN).applyQuaternion(q1).applyQuaternion(q3.copy(q2).invert());
      f.swing ??= new T.Quaternion();
      f.swing.setFromUnitVectors(f.reach, v1);
      if (!f.collar) continue;
      const lift =
        COLLAR[0] +
        COLLAR[1] * Math.max(0, v1.y) +
        COLLAR[2] * Math.max(0, v1.z);
      q1.copy(ONE).slerp(f.swing, lift).premultiply(q2);
      this.face(f.collar, q1.multiply(f.collarRest));
    }
  }
  face(bone, world) {
    bone.parent.updateWorldMatrix(true, false);
    bone.parent.getWorldQuaternion(bone.quaternion).invert().multiply(world);
  }
  hands(dt) {
    const a = this.a,
      k = 1 - exp(-dt * 18);
    this.a.chest.getWorldQuaternion(q2);
    this.arms.forEach((f, i) => {
      const want =
          this.body.arms[i].flat > 0.3
            ? HAND.open
            : handFor(a, i === 1, f.holds, this.body.arms[i].tied),
        n = f.now;
      for (let j = 0; j < PARTS; j++) n[j] += (want[j] - n[j]) * k;
      if (f.twist) {
        // The arm without its twist, then part of the way to the arm with it.
        q1.copy(q2).multiply(f.swing).multiply(f.armRest);
        this.bones.sides[i].arm.getWorldQuaternion(q3);
        this.face(f.twist, q1.slerp(q3, TWIST));
      }
      // The driver's hand sets the wrist, the grip tilts it further.
      f.d.hand.getWorldQuaternion(q1);
      q1.multiply(q3.setFromAxisAngle(X, n[3]));
      q1.multiply(q3.setFromAxisAngle(Z, -f.out * n[4]));
      if (f.roll) {
        // The wrist end of the forearm turns over with the hand.
        roll(f.d.elbow.getWorldQuaternion(q3).invert().multiply(q1));
        f.roll.quaternion
          .copy(f.foreHang)
          .invert()
          .multiply(q3)
          .multiply(f.foreHang);
      }
      this.face(f.hand, q1.multiply(f.hang));
      if (f.thigh) {
        // The hip end of the thigh stays behind when the thigh turns over.
        this.a.hips.getWorldQuaternion(q1).invert();
        roll(q1.multiply(f.d.leg.getWorldQuaternion(q3)), HIP - 1);
        f.thigh.quaternion
          .copy(f.legHang)
          .invert()
          .multiply(q1)
          .multiply(f.legHang)
          .premultiply(f.l.leg.quaternion);
      }
      for (let j = 0; j < f.fingers.length; j++)
        this.fold(f, f.fingers[j], q1.setFromAxisAngle(Z, -f.out * n[j]));
      if (f.thumb.length < 2) return;
      v1.set(f.out * n[5], n[6], n[7]).normalize();
      this.fold(f, f.thumb[0], q1.setFromUnitVectors(f.point, v1));
      // The second bone turns with the first, so take that turn off again.
      q3.copy(q1).invert();
      v1.set(f.out * n[8], n[9], n[10]).normalize();
      q1.setFromUnitVectors(f.point, v1).premultiply(q3);
      this.fold(f, f.thumb[1], q1);
    });
  }
  // Turns a bone the way `turn` would turn the resting hand.
  fold(f, bone, turn) {
    bone.quaternion.copy(f.handBack).multiply(turn).multiply(f.handRest);
  }
  // Where a weapon lies in these hands (HOLD), and how they are tilted for it.
  grips() {
    const h = HOLD[held(this.a)];
    for (let i = 0; i < 2; i++) {
      const f = this.arms[i],
        g = this.hilt[i];
      g.lean[0] = h.tilt + f.now[3];
      g.at
        .copy(f.held)
        .add(v1.set(f.side * h.r, -pastOf(h, f.span), 0))
        .applyQuaternion(q1.setFromAxisAngle(Z, -f.out * f.now[4]))
        .applyQuaternion(q1.setFromAxisAngle(X, f.now[3]));
    }
  }
  update(dt, x, y, z, time, ahead, still) {
    super.update(dt, x, y, z, time, ahead, still);
    const a = this.a,
      b = this.bones,
      { root } = a;
    root.updateMatrixWorld(true);
    // Parents come before children in `links`, so each world pose is final.
    for (const l of this.links) {
      if (l.bone === b.sides[0].arm) {
        this.collars();
        this.shrug();
      }
      this.follow(l);
      if (l.bone === b.hips)
        // From here on every joint is where the skeleton has it.
        l.bone.position.copy(
          v1
            .copy(a.hips.position)
            .applyMatrix4(root.matrixWorld)
            .applyMatrix4(inv.copy(l.bone.parent.matrixWorld).invert()),
        );
    }
    this.hands(dt);
    this.model.updateMatrixWorld(true);
    this.strands.update(dt, a.root.position, this.motion.snap);
  }
  follow({ bone, driver, rest, from, mix }) {
    driver.getWorldQuaternion(q1);
    if (mix < 1) q1.slerp(from.getWorldQuaternion(q2), 1 - mix);
    q1.multiply(rest);
    bone.parent.updateWorldMatrix(true, false);
    bone.parent.getWorldQuaternion(bone.quaternion).invert().multiply(q1);
  }
  // A blow takes its shoulder along: the collarbone turns that far.
  advance(i) {
    const { collar } = this.arms[i],
      p = this.body.push[i];
    if (!collar || p.lengthSq() < 1e-6) return;
    collar.updateWorldMatrix(true, false);
    this.bones.sides[i].arm.getWorldPosition(v1);
    v1.sub(v2.setFromMatrixPosition(collar.matrixWorld));
    // As far ahead and up as it says, and inwards by what that takes: a
    // collarbone keeps its length.
    this.a.chest.getWorldQuaternion(q2);
    v2.copy(v1).applyQuaternion(q3.copy(q2).invert());
    const side = Math.sign(v2.x),
      long = v2.lengthSq();
    v2.y += p.y;
    v2.z += p.z;
    v2.x = side * Math.sqrt(Math.max(1e-4, long - v2.y ** 2 - v2.z ** 2));
    v2.applyQuaternion(q2);
    q1.setFromUnitVectors(v1.normalize(), v2.normalize());
    this.face(collar, q1.multiply(collar.getWorldQuaternion(q3)));
  }
  // The collarbones have moved the shoulders, so the arms start from there and
  // reach for the same places again.
  shrug() {
    const a = this.a;
    inv.copy(a.root.matrixWorld).invert();
    for (let i = 0; i < 2; i++) {
      const { arm } = this.bones.sides[i];
      this.advance(i);
      arm.updateWorldMatrix(true, false);
      this.shoulders[i].setFromMatrixPosition(arm.matrixWorld);
      this.shoulders[i].applyMatrix4(inv);
    }
    this.grasp(this.shoulders);
    for (let i = 0; i < 2; i++) {
      this.bend(i);
      a.limbs[i].arm.updateMatrixWorld(true);
    }
  }
}
