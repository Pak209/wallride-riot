// Range of motion: poses the skin must survive whatever the pose library does,
// and the numbers that show where it does not. No page and no files in here, so
// both tools/skin-lab.cjs (pictures) and test/skin.test.js (limits) use it.
import * as T from "three";
import { HAND } from "../src/animation/hands.js";
import { STEEP } from "../src/characters/skin.js";
import { SWAY } from "../src/core/config.js";

const RAD = Math.PI / 180,
  { min, max, abs, hypot, sqrt } = Math;
// Angles in degrees. Directions are [outward, up, forward] as the chest (arms)
// or the pelvis (legs) sees them.
//   chest: bend forward, turn left, lean right    head and hips: the same
//   arm:   `to` where the upper arm points, `fold` where the forearm goes
//          when the elbow closes, `bend` the elbow, `wrist` towards the palm,
//          towards the little finger, rolled palm up; `hand` a shape in HAND
//   leg:   `to` where the thigh points, `front` where the kneecap looks,
//          `bend` the knee, `foot` toes up, toes out, sole out
//   level: the skates stand flat, straight ahead
// `arm` and `leg` set both sides; `right` and `left` in front of them one.
const DOWN = { to: [0.16, -1, 0.02], fold: [0, 0, 1], bend: 12 },
  STAND = { to: [0.1, -1, 0], front: [0, 0, 1], bend: 4 };
const arm = (to, fold, bend = 10, wrist, hand) => ({
    to,
    fold,
    bend,
    wrist,
    hand,
  }),
  leg = (to, front, bend = 5, foot) => ({ to, front, bend, foot });
const fwd = [0, 0, 1],
  back = [0, 0, -1],
  up = [0, 1, 0],
  inn = [-1, 0, 0];
// `see` is what a picture should look at.
export const ROM = {
  stand: { see: "body" },
  // ---- trunk and head
  bend30: { chest: [30], see: "body" },
  bend60: { chest: [60], see: "body" },
  arch30: { chest: [-30], see: "body" },
  lean35: { chest: [0, 0, 35], see: "body" },
  twist70L: { chest: [0, 70], see: "body" },
  twist70R: { chest: [0, -70], see: "body" },
  bendTwistL: { chest: [55, 70], see: "body" },
  bendTwistR: { chest: [55, -70], see: "body" },
  headTurn: { head: [0, 80], see: "head" },
  headDown: { head: [45], see: "head" },
  headUp: { chest: [60], head: [-60], see: "head" },
  headTilt: { head: [0, 0, 35], see: "head" },
  // ---- shoulders
  armsDown: { arm: arm([0.08, -1, 0], fwd, 5), see: "chest" },
  armsT: { arm: arm([1, 0, 0], fwd, 5), see: "chest" },
  armsFront: { arm: arm([0.05, 0, 1], up, 5), see: "chest" },
  armsUpSide: { arm: arm([0.2, 1, 0], inn, 10), see: "chest" },
  armsUpFront: { arm: arm([0.1, 1, 0.12], [-0.4, 0, -1], 20), see: "chest" },
  armsBehind: {
    arm: arm([0.25, -0.62, -0.74], [0.2, -1, 0], 10),
    see: "chest",
  },
  armsFarBack: {
    arm: arm([0.45, -0.2, -0.87], [0.3, -1, 0], 10),
    see: "chest",
  },
  armsWideBack: { arm: arm([0.8, 0.05, -0.6], fwd, 15), see: "chest" },
  rightAcross: {
    rightarm: arm([-0.62, 0.05, 0.78], [-1, 0.5, 0], 25),
    see: "chest",
  },
  leftAcrossUp: {
    leftarm: arm([-0.5, 0.5, 0.7], [-1, 0, -0.4], 60),
    see: "chest",
  },
  armsRollIn: { arm: arm([1, 0, 0], [0, -1, 0.15], 90), see: "chest" },
  armsRollOut: { arm: arm([1, 0, 0], [0, 1, 0.15], 90), see: "chest" },
  // ---- elbows
  elbows45: { arm: arm([0.3, -1, 0.1], fwd, 45), see: "chest" },
  elbows90: { arm: arm([0.3, -1, 0.1], fwd, 90), see: "chest" },
  elbows120: { arm: arm([0.3, -1, 0.1], fwd, 120), see: "chest" },
  elbows145: { arm: arm([0.3, -1, 0.1], fwd, 145), see: "chest" },
  guard145: {
    arm: arm([0.15, -0.35, 1], [-0.25, 1, 0], 145, 0, "fist"),
    see: "chest",
  },
  tricep145: { arm: arm([0.3, 1, 0.15], [-0.5, 0, -1], 145), see: "chest" },
  // ---- wrists and hands
  wristIn: { arm: arm([0.9, -0.5, 0.3], fwd, 20, [70]), see: "hands" },
  wristOut: { arm: arm([0.9, -0.5, 0.3], fwd, 20, [-70]), see: "hands" },
  wristSide: { arm: arm([0.9, -0.5, 0.3], fwd, 20, [0, 30]), see: "hands" },
  rollUp: { arm: arm([0.3, -1, 0.1], fwd, 90, [0, 0, 90]), see: "hands" },
  rollDown: { arm: arm([0.3, -1, 0.1], fwd, 90, [0, 0, -70]), see: "hands" },
  fists: { arm: arm([0.3, -1, 0.1], fwd, 100, [0], "fist"), see: "hands" },
  grips: { arm: arm([0.3, -1, 0.1], fwd, 100, [0], "handle"), see: "hands" },
  // ---- hips
  thigh30: { rightleg: leg([0.08, -0.87, 0.5], fwd, 30), see: "hips" },
  thigh60: { rightleg: leg([0.08, -0.5, 0.87], up, 60), see: "hips" },
  thigh90: { rightleg: leg([0.08, 0, 1], up, 90), see: "hips" },
  thigh120: { rightleg: leg([0.1, 0.5, 0.87], up, 100), see: "hips" },
  thighBack40: { rightleg: leg([0.08, -0.77, -0.64], fwd, 20), see: "hips" },
  spread60: { leg: leg([0.87, -0.5, 0], fwd, 5), see: "hips" },
  frog: { leg: leg([0.72, -0.2, 0.66], [0.6, 0.8, 0], 100), see: "hips" },
  cross25: { rightleg: leg([-0.42, -0.9, 0.25], fwd, 15), see: "hips" },
  thighRollIn: {
    rightleg: leg([0.05, -0.3, 0.95], [-0.7, 0.7, 0], 80),
    see: "hips",
  },
  thighRollOut: {
    rightleg: leg([0.05, -0.3, 0.95], [0.7, 0.7, 0], 80),
    see: "hips",
  },
  // ---- knees
  knees45: { leg: leg([0.1, -1, 0.1], fwd, 45), see: "legs" },
  knees90: { leg: leg([0.1, -1, 0.1], fwd, 90), see: "legs" },
  knees120: { leg: leg([0.1, -1, 0.1], fwd, 120), see: "legs" },
  knees140: { leg: leg([0.1, -1, 0.1], fwd, 140), see: "legs" },
  // ---- skates
  toesUp: { leg: leg([0.1, -1, 0], fwd, 4, [35]), see: "feet" },
  toesDown: { leg: leg([0.1, -1, 0], fwd, 4, [-45]), see: "feet" },
  toesOut: { leg: leg([0.1, -1, 0], fwd, 4, [0, 35]), see: "feet" },
  edges: { leg: leg([0.1, -1, 0], fwd, 4, [0, 0, 20]), see: "feet" },
  squat: {
    leg: leg([0.25, -0.35, 0.9], [0.2, 0.4, 0.9], 105),
    level: true,
    see: "legs",
  },
  // ---- all at once, as in the new motion
  crouch: {
    chest: [40],
    head: [-30],
    leg: leg([0.2, 0.5, 0.87], [0.1, 1, 0], 140, [22]),
    arm: arm([0.35, -0.6, 0.7], [-0.3, 0.6, 0.6], 60),
    see: "body",
  },
  tuck: {
    chest: [60],
    head: [35],
    leg: leg([0.12, 0.64, 0.77], [0, 1, 0], 145, [-20]),
    arm: arm([0.1, -0.7, 0.75], [-0.5, 0.5, 0.6], 80),
    see: "body",
  },
  oneLeg: {
    chest: [55, 25],
    head: [-45],
    rightleg: leg([0.05, -0.17, 0.98], up, 95, [10]),
    leftleg: leg([0.5, -0.62, -0.6], [0.5, 0, 0.8], 10, [-15, 20]),
    rightarm: arm([0.4, -0.45, -0.8], [0.3, -1, 0], 15),
    leftarm: arm([-0.35, -0.3, 0.9], [-1, 0.4, 0], 50),
    see: "body",
  },
  lunge: {
    chest: [35, -50],
    rightleg: leg([0.1, 0, 1], up, 95),
    leftleg: leg([0.2, -0.8, -0.58], [0.2, 0, 1], 25, [-30]),
    rightarm: arm([0.3, -0.2, -0.95], [0, -1, 0.2], 60, 0, "fist"),
    leftarm: arm([-0.2, 0, 1], up, 8, 0, "fist"),
    see: "body",
  },
  batBack: {
    chest: [25, -70],
    rightarm: arm([0.75, 0, -0.65], [0.2, 1, 0.3], 115, [0, 20], "handle"),
    leftarm: arm([-0.62, 0.05, 0.78], [-0.6, 0.7, 0], 50, [0, 20], "handle"),
    leg: leg([0.45, -0.6, 0.66], [0.3, 0.6, 0.5], 75, [20]),
    see: "body",
  },
  batRound: {
    chest: [20, 70],
    rightarm: arm([-0.66, 0.15, 0.74], [-1, 0.2, 0], 60, [0, 20], "handle"),
    leftarm: arm([0.6, -0.3, -0.74], [0.2, -0.4, -0.6], 50, [0, 20], "handle"),
    leg: leg([0.45, -0.75, 0.48], [0.3, 0.5, 0.7], 55, [18]),
    see: "body",
  },
  kickHigh: {
    hips: [-18],
    chest: [10, 35],
    rightleg: leg([0.05, 0.45, 0.89], up, 4),
    leftleg: leg([0.12, -0.96, 0.2], fwd, 25),
    arm: arm([0.6, -0.5, -0.4], [0, 0, 1], 40, 0, "fist"),
    see: "body",
  },
  kickSide: {
    hips: [0, 0, 35],
    chest: [0, 0, 25],
    rightleg: undefined,
    leftleg: leg([0.95, 0.3, 0.1], [0, 0.35, 1], 5),
    arm: arm([0.4, -0.5, 0.7], [-0.4, 0.8, 0], 100, 0, "fist"),
    see: "body",
  },
  kickBack: {
    hips: [45],
    chest: [15, 20],
    head: [-40],
    rightleg: leg([0.1, -0.72, -0.68], fwd, 5),
    leftleg: leg([0.1, -0.7, 0.7], [0, 0.6, 0.7], 30),
    see: "body",
  },
  star: {
    chest: [-20],
    arm: arm([0.75, 0.65, -0.1], inn, 5, 0, "open"),
    leg: leg([0.8, -0.6, 0.1], fwd, 5),
    see: "body",
  },
  smash: {
    chest: [-25, 20],
    head: [10],
    arm: arm([0.05, 0.95, -0.3], [-0.2, -0.2, -1], 100, [-20], "handle"),
    leg: leg([0.15, -0.5, 0.86], up, 110, [-30]),
    see: "body",
  },
};

const X = new T.Vector3(1, 0, 0),
  Y = new T.Vector3(0, 1, 0),
  Z = new T.Vector3(0, 0, 1),
  a1 = new T.Vector3(),
  a2 = new T.Vector3(),
  a3 = new T.Vector3(),
  m = new T.Matrix4(),
  q = new T.Quaternion(),
  q2 = new T.Quaternion();
const spin = (o, [x = 0, y = 0, z = 0] = []) =>
  o.quaternion
    .setFromAxisAngle(X, x * RAD)
    .multiply(q.setFromAxisAngle(Y, y * RAD))
    .multiply(q.setFromAxisAngle(Z, z * RAD));
// Turns `o` so that its -y points along `to`, and its z as near `front` as can be.
function aim(o, s, to, front) {
  a2.set(-s * to[0], -to[1], -to[2]).normalize();
  a3.set(s * front[0], front[1], front[2]);
  a3.addScaledVector(a2, -a3.dot(a2)).normalize();
  a1.crossVectors(a2, a3);
  o.quaternion.setFromRotationMatrix(m.makeBasis(a1, a2, a3));
}
// Puts a skater in one of the poses through its animator's own retargeting, and
// nothing else of it: no pose library, no foot on the ground, no reaching hand.
export function strike(anim, name) {
  const p = ROM[name],
    a = anim.a;
  spin(a.hips, p.hips);
  spin(a.chest, p.chest);
  spin(a.head, p.head);
  for (const [i, l] of a.limbs.entries()) {
    const side = l.s < 0 ? "right" : "left",
      A = p[side + "arm"] || p.arm || DOWN,
      L = p[side + "leg"] || p.leg || STAND,
      [flex = 0, dip = 0, roll = 0] = A.wrist || [];
    aim(l.arm, l.s, A.to, A.fold);
    l.elbow.quaternion.setFromAxisAngle(X, -A.bend * RAD);
    // The hand hangs with its palm to the thigh and its thumb in front.
    l.hand.quaternion
      .setFromAxisAngle(Y, l.s * roll * RAD)
      .multiply(q.setFromAxisAngle(Z, -l.s * flex * RAD))
      .multiply(q.setFromAxisAngle(X, dip * RAD));
    aim(l.leg, l.s, L.to, L.front);
    l.knee.quaternion.setFromAxisAngle(X, L.bend * RAD);
    const [u = 0, o = 0, e = 0] = L.foot || [];
    spin(l.foot, [-u, l.s * o, l.s * e]);
    if (!anim.arms) continue;
    anim.arms[i].now.set(HAND[A.hand || "relaxed"]);
    anim.arms[i].now[3] = anim.arms[i].now[4] = 0;
  }
  a.root.position.set(0, 0, 0);
  a.root.quaternion.identity();
  a.root.scale.set(1, 1, 1);
  if (p.level)
    for (const l of a.limbs)
      l.foot.quaternion.copy(l.knee.getWorldQuaternion(q).invert());
  a.root.updateMatrixWorld(true);
  for (const { bone, driver, rest, from, mix } of anim.links) {
    if (bone === anim.bones.sides[0].arm) anim.collars();
    driver.getWorldQuaternion(q);
    if (mix < 1) q.slerp(from.getWorldQuaternion(q2), 1 - mix);
    anim.face(bone, q.multiply(rest));
  }
  anim.hands(0);
  // Copies of the game from before the wrists followed the driver's hands.
  if (anim.arms && !anim.arms[0].roll)
    for (const f of anim.arms)
      anim.face(f.hand, f.d.hand.getWorldQuaternion(q).multiply(f.hang));
  a.root.updateMatrixWorld(true);
}

// The loose parts bent by hand, as far as src/animation/sway.js lets them go: for
// each link of a strand, from its root, degrees forward, turned to the left,
// leant to the right.
const full = (name, ...way) => ({
    [name]: SWAY[name].reach.map((r) => way.map((w) => w * r)),
  }),
  openLeft = {
    ...full("LeftFlap", -0.55, 0, -0.84),
    ...full("LeftSide", 0, 0, -1),
  },
  openRight = {
    ...full("RightFlap", -0.55, 0, 0.84),
    ...full("RightSide", 0, 0, 1),
  },
  openBack = full("Hem", 1, 0, 0);
export const SWAYS = {
  tailUp: { ...full("Tail", 1, 0, 0), see: "head" },
  tailLeft: { ...full("Tail", 0, 0, -1), see: "head" },
  tailRight: { ...full("Tail", 0, 0, 1), see: "head" },
  scarfOut: { ...full("Scarf", -1, 0, 0), see: "chest" },
  bobOut: {
    ...full("Bob", 1, 0, 0),
    ...full("Wing", 0, 0, -1),
    ...full("Lock", -1, 0, 0),
    see: "head",
  },
  bobBack: { ...full("Bob", 1, 0, 0), see: "head" },
  bobLeft: { ...full("Wing", 0, 0, -1), see: "head" },
  jacketOut: { ...openLeft, ...openRight, ...openBack, see: "hips" },
  jacketLeft: { ...openLeft, see: "hips" },
  jacketRight: { ...openRight, see: "hips" },
  jacketBack: { ...openBack, see: "hips" },
  strapOut: { ...full("Strap", -1, 0, 0), see: "hips" },
};
// Bends some loose part of a skater and lets the others hang as they were made.
export function flick(anim, name) {
  const turn = anim.model.getWorldQuaternion(new T.Quaternion()),
    back = turn.clone().invert();
  for (const { bones } of anim.strands.list)
    for (const [j, o] of bones.entries()) {
      const way = SWAYS[name]?.[o.name.slice(0, -1)]?.[j];
      if (way) spin(o, way).premultiply(back).multiply(turn);
      else o.quaternion.identity();
    }
  anim.a.root.updateMatrixWorld(true);
}

// ---------------------------------------------------------------- measuring
// Parts that must keep their shape whatever the skater does, as the resting
// body shows them, 1.8 m tall: x to its left, y up, z to its front.
const cap =
  (x, y, z, r = 0.055) =>
  (p) =>
    abs(abs(p[0]) - x) < 0.04 && abs(p[1] - y) < r && p[2] > z;
const skate = (p) => p[1] < 0.14;
export const STIFF = {
  kiri: {
    skate,
    head: (p) => p[1] > 1.6 || (p[1] > 1.46 && p[2] < -0.14),
    pad: cap(0.12, 0.64, 0.035),
  },
  bo: { skate, head: (p) => p[1] > 1.66, pad: cap(0.139, 0.61, 0.07) },
  juno: {
    skate,
    head: (p) =>
      p[1] > 1.6 || (p[1] > 1.572 && hypot(p[0], p[2] + 0.05) > 0.075),
    pad: cap(0.133, 0.655, 0.035),
  },
  vale: { skate, head: (p) => p[1] > 1.64, pad: cap(0.135, 0.625, 0.05) },
};
const v = new T.Vector3(),
  ease = (t) => ((t = max(0, min(1, t))), t * t * (3 - 2 * t));
// Eigenvalues of a symmetric 3x3 matrix, largest first.
function spread([a, b, c, d, e, f]) {
  // a b c
  // . d e
  // . . f
  const off = b * b + c * c + e * e,
    t = (a + d + f) / 3;
  if (off < 1e-30) return [a, d, f].sort((x, y) => y - x);
  const p = sqrt(((a - t) ** 2 + (d - t) ** 2 + (f - t) ** 2 + 2 * off) / 6),
    A = (a - t) / p,
    D = (d - t) / p,
    F = (f - t) / p,
    B = b / p,
    C = c / p,
    E = e / p,
    r = (A * (D * F - E * E) - B * (B * F - E * C) + C * (B * E - D * C)) / 2,
    phi = Math.acos(max(-1, min(1, r))) / 3,
    hi = t + 2 * p * Math.cos(phi),
    lo = t + 2 * p * Math.cos(phi + (2 * Math.PI) / 3);
  return [hi, 3 * t - hi - lo, lo];
}
// The skin of one skater as a surface: points that share a place are one,
// whatever their texture seam. Make it before the skater is first posed. All
// places are in the resting body's own units.
export class Skin {
  constructor(anim, name) {
    let mesh;
    anim.model.traverse((o) => o.isSkinnedMesh && (mesh = o));
    this.anim = anim;
    this.mesh = mesh;
    const g = mesh.geometry,
      count = g.attributes.position.count,
      ix = g.index.array,
      seen = new Map(),
      weld = new Uint32Array(count),
      from = [];
    this.turn = anim.reversed ? -1 : 1;
    for (let i = 0; i < count; i++) {
      v.fromBufferAttribute(g.attributes.position, i);
      const k = [v.x, v.y, v.z].map((c) => c.toFixed(6)).join();
      let n = seen.get(k);
      if (n === undefined) {
        seen.set(k, (n = from.length));
        from.push(i);
      }
      weld[i] = n;
    }
    this.from = from;
    this.weld = weld;
    const n = (this.n = from.length),
      R = (this.rest = this.points()),
      tri = [],
      edges = [],
      had = new Set();
    for (let i = 0; i < ix.length; i += 3) {
      const t = [weld[ix[i]], weld[ix[i + 1]], weld[ix[i + 2]]];
      if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
      tri.push(...t);
      for (let k = 0; k < 3; k++) {
        const a = t[k],
          b = t[(k + 1) % 3],
          key = min(a, b) * 1e6 + max(a, b);
        if (had.has(key)) continue;
        had.add(key);
        edges.push(a, b);
      }
    }
    this.tri = Uint32Array.from(tri);
    this.edges = Uint32Array.from(edges);
    this.long = this.lengths(R);
    // Each triangle's own frame at rest, and the skin that each point stands for.
    const m = tri.length / 3;
    this.area = new Float32Array(m);
    this.flat = new Float32Array(m * 3);
    this.skin = new Float32Array(n);
    for (let i = 0; i < m; i++) {
      const [a, b, c] = [
          tri[i * 3] * 3,
          tri[i * 3 + 1] * 3,
          tri[i * 3 + 2] * 3,
        ],
        ux = R[b] - R[a],
        uy = R[b + 1] - R[a + 1],
        uz = R[b + 2] - R[a + 2],
        wx = R[c] - R[a],
        wy = R[c + 1] - R[a + 1],
        wz = R[c + 2] - R[a + 2],
        l = hypot(ux, uy, uz) || 1e-9,
        x = (ux * wx + uy * wy + uz * wz) / l,
        y = sqrt(max(1e-16, wx * wx + wy * wy + wz * wz - x * x));
      this.flat.set([1 / l, -x / (l * y), 1 / y], i * 3);
      this.area[i] = (l * y) / 2;
      for (const p of [a, b, c]) this.skin[p / 3] += (l * y) / 6;
    }
    // Which bones hold each point, and how firmly.
    const J = g.attributes.skinIndex,
      W = g.attributes.skinWeight,
      bones = mesh.skeleton.bones;
    this.bone = new Uint8Array(n * 4);
    this.share = new Float32Array(n * 4);
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 4; k++) {
        this.bone[i * 4 + k] = J.getComponent(from[i], k);
        this.share[i * 4 + k] = W.getComponent(from[i], k);
      }
    this.names = bones.map((b) => b.name);
    // Slices through the limbs and the trunk, 2 cm apart.
    const b = anim.bones,
      at = (o) => this.own(o.getWorldPosition(new T.Vector3())),
      [arm, elbow, hand, leg, foot] = [
        "arm",
        "elbow",
        "hand",
        "leg",
        "foot",
      ].map((k) => b.sides.map((l) => at(l[k])));
    this.slices = new Map();
    this.near = new Uint8Array(n); // 1 armpit, 2 elbow, 3 groin, 4 knee
    const knee = b.sides.map((l) => at(l.knee)),
      into = (k, i) => {
        if (!this.slices.has(k)) this.slices.set(k, []);
        this.slices.get(k).push(i);
      };
    for (let i = 0; i < n; i++) {
      const x = R[i * 3],
        y = R[i * 3 + 1],
        z = R[i * 3 + 2],
        s = x < 0 ? 0 : 1,
        X = abs(x),
        reach = X - abs(arm[s][0]),
        side = s ? "left " : "right ";
      if (reach > 0.05 && X < abs(hand[s][0]) && y > leg[s][1] + 0.2)
        into(side + "arm " + ((X * 50) | 0) * 2, i);
      else if (y > foot[s][1] + 0.2 && y < leg[s][1] - 0.12)
        into(side + "leg " + ((y * 50) | 0) * 2, i);
      else if (y > leg[s][1] && y < arm[s][1] - 0.12 && X < 0.26)
        into("trunk " + ((y * 50) | 0) * 2, i);
      const d = (p) => hypot(x - p[s][0], y - p[s][1], z - p[s][2]);
      [arm, elbow, leg, knee].forEach((p, k) => {
        if (d(p) < [0.17, 0.13, 0.2, 0.17][k]) this.near[i] = k + 1;
      });
    }
    for (const [k, l] of this.slices) if (l.length < 12) this.slices.delete(k);
    this.wide = new Map([...this.slices].map(([k, l]) => [k, this.disc(l, R)]));
    this.stiff = Object.entries(STIFF[name] ?? {}).flatMap(([k, test]) =>
      (k === "head" ? [0] : [-1, 1]).map((s) => {
        const list = [];
        for (let i = 0; i < n; i++)
          if (R[i * 3] * s >= 0 && test(R.subarray(i * 3, i * 3 + 3)))
            list.push(i);
        return [(s < 0 ? "right " : s ? "left " : "") + k, list];
      }),
    );
    this.free = this.hidden(R).map((w) => (w === 0 ? 1 : 0));
    // Tips of hair and thin hems are drawn with light from elsewhere. That is not
    // the pose's doing.
    this.fair = this.faces(R).map((c) => (c < 0.82 ? 0 : 1));
  }
  // A place in the world as the resting body has it.
  own(p) {
    const s = this.anim.model.scale.x;
    this.anim.stand.worldToLocal(p).sub(v.copy(this.anim.model.position));
    return [p.x / s, p.y / s, p.z / s];
  }
  // And back.
  world(p) {
    const { model, stand } = this.anim;
    return stand.localToWorld(
      p.multiplyScalar(model.scale.x).add(model.position),
    );
  }
  // Where every point is now.
  points(out = new Float32Array(this.n * 3)) {
    const { mesh, from, turn } = this;
    mesh.skeleton.update();
    for (let i = 0; i < from.length; i++) {
      mesh.getVertexPosition(from[i], v);
      out[i * 3] = v.x * turn;
      out[i * 3 + 1] = v.y;
      out[i * 3 + 2] = v.z * turn;
    }
    return out;
  }
  lengths(P) {
    const E = this.edges,
      out = new Float32Array(E.length / 2);
    for (let i = 0; i < out.length; i++) {
      const a = E[i * 2] * 3,
        b = E[i * 2 + 1] * 3;
      out[i] = hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]);
    }
    return out;
  }
  // How much room a slice takes across its two widest directions.
  disc(list, P) {
    let w = 0,
      x = 0,
      y = 0,
      z = 0;
    for (const i of list) {
      const a = this.skin[i];
      w += a;
      x += P[i * 3] * a;
      y += P[i * 3 + 1] * a;
      z += P[i * 3 + 2] * a;
    }
    x /= w;
    y /= w;
    z /= w;
    const m = [0, 0, 0, 0, 0, 0];
    for (const i of list) {
      const a = this.skin[i] / w,
        X = P[i * 3] - x,
        Y = P[i * 3 + 1] - y,
        Z = P[i * 3 + 2] - z;
      m[0] += a * X * X;
      m[1] += a * X * Y;
      m[2] += a * X * Z;
      m[3] += a * Y * Y;
      m[4] += a * Y * Z;
      m[5] += a * Z * Z;
    }
    const [p, q] = spread(m);
    return sqrt(max(0, p * q));
  }
  // Which way the skin faces at each point.
  normals(P) {
    const N = new Float32Array(this.n * 3),
      t = this.tri;
    for (let i = 0; i < t.length; i += 3) {
      const a = t[i] * 3,
        b = t[i + 1] * 3,
        c = t[i + 2] * 3,
        ux = P[b] - P[a],
        uy = P[b + 1] - P[a + 1],
        uz = P[b + 2] - P[a + 2],
        wx = P[c] - P[a],
        wy = P[c + 1] - P[a + 1],
        wz = P[c + 2] - P[a + 2],
        x = uy * wz - uz * wy,
        y = uz * wx - ux * wz,
        z = ux * wy - uy * wx;
      for (const p of [a, b, c]) {
        N[p] += x;
        N[p + 1] += y;
        N[p + 2] += z;
      }
    }
    for (let i = 0; i < N.length; i += 3) {
      const l = hypot(N[i], N[i + 1], N[i + 2]) || 1;
      N[i] /= l;
      N[i + 1] /= l;
      N[i + 2] /= l;
    }
    return N;
  }
  // Which way the shader lights each point: the sums are those of
  // src/characters/skin.js, in the mesh's own space.
  lit() {
    const { mesh, from: first, bone, share } = this,
      g = mesh.geometry.attributes,
      { from, shift } = mesh.skeleton,
      out = new Float32Array(this.n * 3),
      [way, spin, bent] = [a1, a2, a3],
      held = [0, 1, 2, 3].map(() => new T.Vector3()),
      moved = [new T.Vector3(), new T.Vector3()],
      n = new T.Vector3(),
      c = new T.Vector3(),
      arm = new T.Vector3(),
      W = [0, 0, 0, 0];
    for (let i = 0; i < this.n; i++) {
      const p = first[i],
        // The bones' turns, each so much of it.
        blend = (to) => {
          to.set(0, 0, 0, 0);
          for (let k = 0; k < 4; k++) {
            const t = from[bone[i * 4 + k]];
            to.x += t.x * W[k];
            to.y += t.y * W[k];
            to.z += t.z * W[k];
            to.w += t.w * W[k];
          }
          return to;
        };
      for (let k = 0; k < 4; k++) W[k] = share[i * 4 + k];
      const size = blend(q).length();
      q.normalize();
      n.fromBufferAttribute(g.normal, p).normalize();
      c.fromBufferAttribute(g.skinCenter, p);
      arm.fromBufferAttribute(g.position, p).applyMatrix4(mesh.bindMatrix);
      arm.sub(c).applyQuaternion(q);
      for (let k = 0; k < 4; k++) {
        const b = bone[i * 4 + k];
        held[k].copy(c).applyQuaternion(from[b]).add(shift[b]);
      }
      const s = n.z < 0 ? -1 : 1,
        a = -1 / (s + n.z),
        b = n.x * n.y * a;
      for (let r = 0; r < 2; r++) {
        if (r) way.set(b, s + n.y * n.y * a, -n.y);
        else way.set(1 + s * n.x * n.x * a, s * b, -s * n.x);
        const l = r ? g.skinAcross : g.skinAlong;
        for (let k = 0; k < 4; k++) W[k] = l.getComponent(p, k) * STEEP;
        blend(q2);
        spin.crossVectors(q, q2).addScaledVector(q2, q.w);
        spin
          .addScaledVector(q, -q2.w)
          .multiplyScalar(2 / size)
          .cross(arm);
        moved[r].copy(way).applyQuaternion(q).add(spin);
        for (let k = 0; k < 4; k++) moved[r].addScaledVector(held[k], W[k]);
      }
      n.applyQuaternion(q);
      bent.crossVectors(moved[0], moved[1]);
      const wide = bent.length();
      bent.normalize();
      const f = max(ease(bent.dot(n) / 0.35), ease((wide - 1.2) / 0.8));
      n.lerp(bent, f)
        .normalize()
        .toArray(out, i * 3);
    }
    return out;
  }
  // The cosine between the ways that each triangle faces and is lit.
  faces(P) {
    const { tri: t, turn } = this,
      F = this.lit(),
      out = new Float32Array(t.length / 3);
    for (let i = 0; i < out.length; i++) {
      const a = t[i * 3] * 3,
        b = t[i * 3 + 1] * 3,
        c = t[i * 3 + 2] * 3;
      a1.fromArray(P, a);
      a2.fromArray(P, b).sub(a1);
      a3.fromArray(P, c).sub(a1);
      a1.crossVectors(a2, a3).normalize();
      a2.fromArray(F, a).add(a3.fromArray(F, b)).add(a3.fromArray(F, c));
      a2.set(a2.x * turn, a2.y, a2.z * turn).normalize();
      out[i] = a1.dot(a2);
    }
    return out;
  }
  // How many layers of body lie over each point, 3 mm out from the skin: 0 in
  // the open. Counts the surfaces straight above it, in as many as out.
  hidden(P) {
    const N = this.normals(P),
      t = this.tri,
      cell = 0.014,
      wide = 160,
      grid = new Map(),
      out = new Int8Array(this.n);
    for (let i = 0; i < t.length; i += 3) {
      const a = t[i] * 3,
        b = t[i + 1] * 3,
        c = t[i + 2] * 3,
        x0 = Math.floor(min(P[a], P[b], P[c]) / cell),
        x1 = Math.floor(max(P[a], P[b], P[c]) / cell),
        z0 = Math.floor(min(P[a + 2], P[b + 2], P[c + 2]) / cell),
        z1 = Math.floor(max(P[a + 2], P[b + 2], P[c + 2]) / cell);
      for (let x = x0; x <= x1; x++)
        for (let z = z0; z <= z1; z++) {
          const k = x * wide * 4 + z;
          const l = grid.get(k);
          if (l) l.push(i);
          else grid.set(k, [i]);
        }
    }
    for (let i = 0; i < this.n; i++) {
      // A hair to the side, so that no ray runs along an edge.
      const x = P[i * 3] + N[i * 3] * 0.003 + 1.3e-6,
        y = P[i * 3 + 1] + N[i * 3 + 1] * 0.003,
        z = P[i * 3 + 2] + N[i * 3 + 2] * 0.003 + 0.7e-6,
        l = grid.get(Math.floor(x / cell) * wide * 4 + Math.floor(z / cell));
      if (!l) continue;
      let w = 0;
      for (const j of l) {
        const a = t[j] * 3,
          b = t[j + 1] * 3,
          c = t[j + 2] * 3,
          ax = P[a] - x,
          az = P[a + 2] - z,
          bx = P[b] - x,
          bz = P[b + 2] - z,
          cx = P[c] - x,
          cz = P[c + 2] - z,
          A = bx * cz - bz * cx,
          B = cx * az - cz * ax,
          C = ax * bz - az * bx;
        if ((A < 0 || B < 0 || C < 0) && (A > 0 || B > 0 || C > 0)) continue;
        const s = A + B + C;
        if (!s) continue;
        if ((A * P[a + 1] + B * P[b + 1] + C * P[c + 1]) / s > y)
          w += s < 0 ? 1 : -1;
      }
      out[i] = max(-9, min(9, w));
    }
    return out;
  }
  // How far a part is from being the same part, moved: the mean and the worst
  // distance of its points from the best rigid fit, in mm.
  bent(list, P) {
    const R = this.rest,
      n = list.length;
    if (n < 4) return [0, 0];
    const a = [0, 0, 0],
      b = [0, 0, 0];
    for (const i of list)
      for (let c = 0; c < 3; c++) {
        a[c] += R[i * 3 + c] / n;
        b[c] += P[i * 3 + c] / n;
      }
    const S = new Float64Array(9);
    for (const i of list)
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 3; c++)
          S[r * 3 + c] += (R[i * 3 + r] - a[r]) * (P[i * 3 + c] - b[c]);
    // The turn that fits best is the largest eigenvector of this (Horn, 1987).
    const [xx, xy, xz, yx, yy, yz, zx, zy, zz] = S,
      M = [
        [xx + yy + zz, yz - zy, zx - xz, xy - yx],
        [yz - zy, xx - yy - zz, xy + yx, zx + xz],
        [zx - xz, xy + yx, yy - xx - zz, yz + zy],
        [xy - yx, zx + xz, yz + zy, zz - xx - yy],
      ],
      far = max(...M.map((r) => r.reduce((s, x) => s + abs(x), 0)));
    let best = [1, 0, 0, 0],
      top = -Infinity;
    // From four starts, for one may stand square to the answer.
    for (let k = 0; k < 4; k++) {
      let w = [0.1, 0.1, 0.1, 0.1];
      w[k] = 1;
      for (let j = 0; j < 90; j++) {
        w = M.map((r, i) => r.reduce((s, x, c) => s + x * w[c], far * w[i]));
        const l = hypot(...w) || 1;
        w = w.map((x) => x / l);
      }
      const e = M.reduce(
        (s, r, i) => s + w[i] * r.reduce((q, x, c) => q + x * w[c], 0),
        0,
      );
      if (e > top) ((top = e), (best = w));
    }
    const q = new T.Quaternion(best[1], best[2], best[3], best[0]);
    let sum = 0,
      worst = 0;
    for (const i of list) {
      v.set(R[i * 3] - a[0], R[i * 3 + 1] - a[1], R[i * 3 + 2] - a[2]);
      v.applyQuaternion(q);
      const d = hypot(
        v.x + b[0] - P[i * 3],
        v.y + b[1] - P[i * 3 + 1],
        v.z + b[2] - P[i * 3 + 2],
      );
      sum += d;
      worst = max(worst, d);
    }
    return [(sum / n) * 1000, worst * 1000];
  }
  // What shows without a pose. `jumps`: neighbours that share less than half of
  // their bones, so that the skin between them tears; not in hands, whose joints
  // are no further apart than the points, and the links of one strand count as
  // one bone, for each bends little against the next. Nor at the middle of a wall
  // that closes a cut (tools/sever.mjs), where a hundred edges meet: that is
  // inside and may stretch. `crossed`: skin, in cm2, that a limb on the other
  // side pulls at.
  stray() {
    const { edges: E, bone, share, rest: R, skin, names } = this;
    let jumps = 0,
      crossed = 0;
    const hand = names.map((n) => /Hand|Finger|Thumb/.test(n)),
      one = names.map((n) =>
        names.indexOf(n.replace(/^([A-Za-z]+)\d$/, "$11")),
      ),
      meet = new Uint16Array(this.n),
      held = (p) =>
        [0, 1, 2, 3].reduce(
          (s, k) => s + (hand[bone[p * 4 + k]] ? share[p * 4 + k] : 0),
          0,
        );
    for (const p of E) meet[p]++;
    for (let i = 0; i < E.length; i += 2) {
      if (held(E[i]) + held(E[i + 1]) > 0.5) continue;
      if (max(meet[E[i]], meet[E[i + 1]]) > 100) continue;
      let same = 0;
      for (let a = E[i] * 4; a < E[i] * 4 + 4; a++)
        for (let b = E[i + 1] * 4; b < E[i + 1] * 4 + 4; b++)
          if (one[bone[a]] === one[bone[b]]) same += min(share[a], share[b]);
      if (same < 0.5) jumps++;
    }
    // Where the bones of each side are: rigs may be fitted back to front.
    const left = this.turn > 0 ? 1 : -1;
    for (let i = 0; i < this.n; i++) {
      if (abs(R[i * 3]) < 0.03) continue;
      for (let k = i * 4; k < i * 4 + 4; k++) {
        const n = names[bone[k]],
          s = n.startsWith("Left") ? left : n.startsWith("Right") ? -left : 0;
        if (s * R[i * 3] < 0 && share[k] > 0.05) {
          crossed += skin[i] * 1e4;
          break;
        }
      }
    }
    return { jumps, crossed };
  }
  // Everything that is wrong with the skin as it stands now. Areas are cm2 of
  // resting skin.
  survey() {
    const { tri: t, area, flat } = this,
      P = this.points(),
      face = this.faces(P),
      out = {
        long: 0, // stretched to more than 1.7 times
        torn: 0, // and more than 2.6 times
        flat: 0, // squeezed to less than a third
        over: 0, // turned inside out
        shade: 0, // lit as if it faced more than 35 degrees elsewhere
        thin: 1, // the thinnest slice: its area against the same one's at rest
        thinAt: "",
        pits: [0, 0, 0, 0, 0], // skin inside the body: elsewhere, armpit,
        // elbow, groin, knee
        bent: {}, // stiff parts: how far from stiff, in mm
      };
    for (let i = 0; i < area.length; i++) {
      const a = t[i * 3] * 3,
        b = t[i * 3 + 1] * 3,
        c = t[i * 3 + 2] * 3,
        ux = P[b] - P[a],
        uy = P[b + 1] - P[a + 1],
        uz = P[b + 2] - P[a + 2],
        wx = P[c] - P[a],
        wy = P[c + 1] - P[a + 1],
        wz = P[c + 2] - P[a + 2],
        p = flat[i * 3],
        q = flat[i * 3 + 1],
        r = flat[i * 3 + 2],
        // The two sides of the unit square that the resting triangle lay in.
        ex = ux * p,
        ey = uy * p,
        ez = uz * p,
        fx = ux * q + wx * r,
        fy = uy * q + wy * r,
        fz = uz * q + wz * r,
        E = ex * ex + ey * ey + ez * ez,
        G = fx * fx + fy * fy + fz * fz,
        H = ex * fx + ey * fy + ez * fz,
        mid = (E + G) / 2,
        d = sqrt(((E - G) / 2) ** 2 + H * H),
        hi = sqrt(mid + d),
        lo = sqrt(max(0, mid - d));
      if (hi > 1.7) out.long += area[i];
      if (hi > 2.6) out.torn += area[i];
      if (lo < 0.33) out.flat += area[i];
      if (!this.fair[i]) continue;
      if (face[i] < 0) out.over += area[i];
      if (face[i] < 0.82) out.shade += area[i];
    }
    for (const k of ["long", "torn", "flat", "over", "shade"]) out[k] *= 1e4;
    for (const [k, l] of this.slices) {
      const s = this.disc(l, P) / this.wide.get(k);
      if (s < out.thin) ((out.thin = s), (out.thinAt = k));
    }
    const inside = this.hidden(P);
    for (let i = 0; i < this.n; i++)
      if (this.free[i] && inside[i] > 0)
        out.pits[this.near[i]] += this.skin[i] * 1e4;
    for (const [k, l] of this.stiff) out.bent[k] = this.bent(l, P);
    return out;
  }
}
