// Pose library. A pose is a set of named joint angles, so the same gameplay
// state can drive the procedural skaters now and rigged models later.
import {
  sin,
  cos,
  abs,
  min,
  max,
  PI,
  clamp,
  lerp,
  smooth,
  wrap,
  sign,
} from "../core/math.js";
export const JOINTS = [
  "cx",
  "cy",
  "cz",
  "hx",
  "hy",
  "hz",
  "sway",
  "crouch",
  "nx",
  "ny",
  "rax",
  "ray",
  "raz",
  "rel",
  "lax",
  "lay",
  "laz",
  "lel",
  "rlx",
  "rly",
  "rlz",
  "rkn",
  "llx",
  "lly",
  "llz",
  "lkn",
];
export const J = Object.fromEntries(JOINTS.map((k, i) => [k, i]));
const P = (o) =>
  Object.entries(o).map(([k, v]) => {
    if (!(k in J)) throw Error("Unknown joint " + k);
    return [J[k], v];
  });
// arms: x negative raises forward, z positive opens outward, elbow negative bends
// legs: x negative lifts the thigh forward, z positive opens outward, knee positive bends
const wind = {
  jab: P({
    cy: -0.5,
    cx: 0.35,
    lax: 0.6,
    lel: -2.1,
    laz: 0.35,
    rax: -1,
    rel: -1.9,
    hy: -0.2,
  }),
  cross: P({
    cy: 0.75,
    cx: 0.32,
    rax: 0.75,
    rel: -2.1,
    raz: 0.5,
    lax: -1,
    lel: -1.8,
    hy: 0.3,
  }),
  hook: P({
    cy: 0.95,
    cx: 0.3,
    rax: -0.3,
    raz: 1.4,
    rel: -1.4,
    lax: -1,
    lel: -1.9,
    hy: 0.4,
  }),
  spinKick: P({
    cy: 0.9,
    cx: 0.25,
    hy: 1.2,
    rlx: 0.4,
    rkn: 1.4,
    raz: 0.9,
    laz: 0.9,
    rel: -1.2,
    lel: -1.2,
  }),
  shove: P({
    cx: -0.15,
    rax: 0.5,
    lax: 0.5,
    rel: -2.3,
    lel: -2.3,
    raz: 0.5,
    laz: 0.5,
    crouch: 0.35,
  }),
  sweep: P({
    crouch: 0.75,
    cx: 0.6,
    hy: 1.3,
    rlx: 0.3,
    rlz: 0.4,
    rkn: 1.2,
    raz: 1.2,
    laz: 1.1,
  }),
  twist: P({
    cy: 0.9,
    hy: 1,
    crouch: 0.4,
    raz: 0.5,
    laz: 0.5,
    rel: -2,
    lel: -2,
  }),
  heavy: P({
    cy: 1.15,
    cx: -0.1,
    rax: 1.15,
    raz: 0.7,
    rel: -1.7,
    lax: -1.25,
    lel: -0.7,
    hy: 0.45,
    crouch: 0.3,
  }),
  upper: P({
    cy: 0.7,
    cx: 0.75,
    crouch: 0.8,
    rax: 0.9,
    rel: -1,
    lax: -0.8,
    lel: -1.9,
  }),
  shoulder: P({ cy: -0.5, cx: 0.6, crouch: 0.35, rel: -2.2, lel: -2.2 }),
  airKick: P({
    hx: -0.2,
    rlx: -1.2,
    rkn: 2.1,
    llx: 0.2,
    lkn: 1.2,
    raz: 0.9,
    laz: 0.9,
    cy: 0.4,
  }),
  spike: P({
    hx: -0.7,
    cx: -0.5,
    rax: -2.9,
    lax: -2.9,
    rel: -0.7,
    lel: -0.7,
    rkn: 1.5,
    lkn: 1.5,
  }),
  dive: P({
    hx: -0.4,
    rlx: -1.7,
    rkn: 2.2,
    llx: -0.8,
    lkn: 2,
    raz: 1.3,
    laz: 1.3,
  }),
  slam: P({ crouch: 0.8, cx: 0.9 }),
  elbow: P({ cy: 0.9, rax: -1.4, rel: -2.4, raz: 0.9, lax: 0.5 }),
  spin: P({
    cy: 1.1,
    crouch: 0.45,
    raz: 0.3,
    laz: 0.3,
    rel: -2,
    lel: -2,
    hy: 0.5,
  }),
  bat: P({
    cy: 1.15,
    cx: 0.2,
    rax: -0.7,
    ray: 0.2,
    raz: 1.3,
    rel: -1,
    lax: -1.35,
    lel: -1,
    hy: 0.4,
  }),
  batHeavy: P({
    cy: 1.4,
    cx: -0.12,
    rax: -1.7,
    raz: 1.1,
    rel: -1.3,
    lax: -1.9,
    lel: -1,
    hy: 0.6,
    crouch: 0.35,
    llx: -0.8,
    lkn: 1.1,
  }),
  // Coil low, then drive the shocked fist through.
  knuckle: P({
    cy: 1.05,
    cx: 0.45,
    crouch: 0.3,
    rax: 0.95,
    rel: -2.2,
    raz: 0.35,
    lax: -1.35,
    lel: -0.9,
    hy: 0.4,
    llx: -0.6,
    lkn: 0.8,
  }),
  // Winds the whole body up for a rising haymaker.
  knuckleHeavy: P({
    cy: 1.35,
    cx: 0.65,
    crouch: 0.65,
    rax: 1.25,
    raz: 0.55,
    rel: -1.5,
    lax: -1.1,
    lel: -1.6,
    hy: 0.6,
  }),
  // Two hands, blade drawn back low like a slap shot.
  stick: P({
    cy: 1.3,
    cx: 0.45,
    crouch: 0.25,
    rax: 0.55,
    raz: 0.95,
    rel: -0.35,
    lax: -0.75,
    laz: -0.35,
    lel: -0.7,
    hy: 0.45,
    llx: -0.55,
    lkn: 0.6,
  }),
  // Stick held wide and level before a full turn.
  stickHeavy: P({
    cy: 1.2,
    cx: 0.3,
    crouch: 0.5,
    rax: -0.9,
    raz: 1.45,
    rel: -0.25,
    lax: -1.1,
    lel: -1.1,
    hy: 0.7,
  }),
  toss: P({
    cy: 1.25,
    cx: -0.05,
    rax: 0.35,
    raz: 1.35,
    rel: -1.2,
    lax: -1.3,
    lel: -0.2,
    hy: 0.5,
    llx: -0.7,
    lkn: 0.7,
  }),
  sling: P({
    cy: 0.75,
    cx: 0.2,
    lax: -1.6,
    lel: -0.05,
    rax: -1.35,
    raz: 0.95,
    rel: -2.3,
    hy: 0.4,
  }),
  weave: P({ crouch: 0.6, cx: 0.75, rel: -2.2, lel: -2.2, cz: 0.4 }),
};
const strike = {
  jab: P({
    cy: 0.65,
    cx: 0.42,
    lax: -1.6,
    lel: -0.05,
    laz: 0,
    rax: -0.7,
    rel: -2.1,
    hy: 0.25,
    llx: -0.9,
    lkn: 0.9,
  }),
  cross: P({
    cy: -0.85,
    cx: 0.5,
    rax: -1.65,
    rel: -0.03,
    raz: -0.05,
    lax: -0.4,
    lel: -2.1,
    hy: -0.35,
    rlx: 0.35,
    rkn: 0.4,
  }),
  hook: P({
    cy: -1.15,
    cx: 0.35,
    rax: -1.5,
    raz: 0.15,
    rel: -0.75,
    lax: 0.6,
    lel: -1,
    hy: -0.6,
  }),
  spinKick: P({
    cy: -0.7,
    cx: -0.35,
    hy: -0.9,
    rlx: -1.65,
    rkn: 0.02,
    rlz: 0.25,
    raz: 1.2,
    laz: 1.2,
    rel: -0.6,
    lel: -0.6,
  }),
  shove: P({
    cx: 0.75,
    rax: -1.55,
    lax: -1.55,
    rel: -0.05,
    lel: -0.05,
    raz: 0.1,
    laz: 0.1,
    rlx: 0.6,
    rkn: 0.25,
    llx: -0.9,
    lkn: 1,
  }),
  sweep: P({
    crouch: 0.95,
    cx: 0.65,
    hy: -1.5,
    rlx: -1.3,
    rlz: 0.7,
    rkn: 0.02,
    llx: -1.4,
    lkn: 2.2,
    raz: 1.3,
    laz: 0.8,
    rel: -0.2,
  }),
  twist: P({
    cx: -0.3,
    hy: -1.6,
    hz: 0.45,
    rlx: -1.55,
    rkn: 0.02,
    llx: 0.3,
    lkn: 1.2,
    raz: 1.45,
    laz: 1.45,
    rel: -0.2,
    lel: -0.2,
  }),
  heavy: P({
    cy: -1.1,
    cx: 0.8,
    rax: -1.75,
    rel: -0.03,
    raz: 0,
    lax: 0.8,
    lel: -1.2,
    hy: -0.5,
    llx: -1.05,
    lkn: 1.15,
    rlx: 0.65,
    rkn: 0.3,
  }),
  upper: P({
    cy: -0.6,
    cx: -0.4,
    rax: -2.95,
    rel: -0.35,
    lax: 0.4,
    lel: -1.6,
    llx: -1.1,
    lkn: 1.7,
    crouch: -0.3,
  }),
  shoulder: P({
    cy: 1.15,
    cx: 0.75,
    crouch: 0.45,
    rax: -0.5,
    rel: -2.35,
    raz: -0.1,
    lax: 0.7,
    lel: -0.6,
    llx: -1.1,
    lkn: 1.2,
    rlx: 0.7,
    rkn: 0.2,
  }),
  airKick: P({
    hx: -0.35,
    cx: -0.1,
    rlx: -1.6,
    rkn: 0,
    llx: -0.3,
    lkn: 1.9,
    raz: 1.1,
    laz: 1.1,
    rax: 0.4,
    lax: 0.4,
  }),
  spike: P({
    hx: 0.55,
    cx: 0.8,
    rax: -0.7,
    lax: -0.7,
    rel: -0.1,
    lel: -0.1,
    rlx: 0.5,
    llx: 0.5,
    rkn: 0.8,
    lkn: 0.8,
  }),
  dive: P({
    hx: -0.75,
    cx: 0.1,
    rlx: -1.05,
    rkn: 0,
    llx: -1.6,
    lkn: 2.3,
    raz: 1.5,
    laz: 1.2,
    rax: 0.7,
    lax: 0.7,
    rel: -0.2,
    lel: -0.4,
  }),
  slam: P({
    crouch: 1.05,
    cx: 1,
    rax: -1.1,
    rel: -0.05,
    laz: 1.3,
    lax: 0.6,
    rlz: 0.5,
    llz: 0.6,
  }),
  elbow: P({
    cy: -1.2,
    cx: 0.35,
    rax: -1.5,
    rel: -2.5,
    raz: 0.9,
    lax: 0.6,
    laz: 0.7,
    hy: -0.5,
  }),
  spin: P({
    crouch: 0.3,
    cx: 0.2,
    raz: 1.55,
    laz: 1.55,
    rel: -0.05,
    lel: -0.05,
    rax: 0,
    lax: 0,
    rlx: -0.6,
    rlz: 0.6,
    rkn: 0.2,
  }),
  bat: P({
    cy: -1.25,
    cx: 0.4,
    rax: -1.45,
    raz: -0.45,
    rel: -0.08,
    lax: -1.2,
    lel: -1.3,
    hy: -0.55,
    llx: -0.8,
    lkn: 0.9,
  }),
  batHeavy: P({
    cy: -1.6,
    cx: 0.45,
    rax: -1.75,
    raz: -0.6,
    rel: -0.03,
    lax: -1.4,
    lel: -0.9,
    hy: -0.9,
    llx: -1,
    lkn: 1,
    rlx: 0.7,
    rkn: 0.3,
  }),
  knuckle: P({
    cy: -1.15,
    cx: 0.7,
    crouch: 0.35,
    rax: -1.62,
    rel: 0,
    raz: -0.1,
    lax: 0.55,
    lel: -1.9,
    hy: -0.5,
    llx: -1.05,
    lkn: 1.1,
    rlx: 0.7,
    rkn: 0.15,
  }),
  knuckleHeavy: P({
    cy: -1,
    cx: -0.3,
    crouch: -0.2,
    rax: -2.75,
    rel: -0.3,
    raz: 0.1,
    lax: 0.9,
    lel: -1,
    hy: -0.6,
    rlx: -0.9,
    rkn: 1.5,
    llx: 0.25,
  }),
  stick: P({
    cy: -1.35,
    cx: 0.55,
    crouch: 0.35,
    rax: -1,
    raz: -0.35,
    rel: -0.05,
    lax: -1.15,
    laz: 0.25,
    lel: -0.7,
    hy: -0.65,
    llx: -0.9,
    lkn: 0.95,
    rlx: 0.55,
    rkn: 0.2,
  }),
  stickHeavy: P({
    cy: -0.9,
    cx: 0.4,
    crouch: 0.7,
    rax: -1.2,
    raz: 1.1,
    rel: 0,
    lax: -1.2,
    lel: -0.5,
    hy: -0.4,
    llz: 0.55,
    rlz: 0.55,
  }),
  toss: P({
    cy: -1.25,
    cx: 0.55,
    rax: -1.5,
    raz: -0.35,
    rel: 0,
    hy: -0.55,
    lax: 0.7,
    laz: 0.6,
    rlx: 0.6,
    rkn: 0.9,
  }),
  sling: P({
    cy: 0.85,
    cx: 0.15,
    lax: -1.6,
    lel: -0.02,
    rax: -0.5,
    raz: 1.5,
    rel: -1.2,
    hy: 0.4,
  }),
  weave: P({
    crouch: 0.6,
    cx: 0.8,
    rax: -1.5,
    rel: -0.1,
    lax: -0.6,
    lel: -2.1,
    cz: -0.5,
  }),
};
// Where a weapon swing carries on to before the skater recovers.
const follow = {
  bat: P({
    cy: -1.6,
    cx: 0.25,
    rax: -1.9,
    raz: -0.95,
    rel: -1.5,
    lax: -1.7,
    lel: -1.6,
  }),
  batHeavy: P({
    cy: -1.9,
    cx: 0.1,
    rax: -2.3,
    raz: -0.9,
    rel: -1.7,
    lax: -2,
    lel: -1.6,
  }),
  stick: P({
    cy: -1.7,
    cx: 0.2,
    rax: -2.1,
    raz: -0.7,
    rel: -0.6,
    lax: -1.7,
    lel: -1.2,
  }),
  stickHeavy: P({
    cy: -1.3,
    cx: 0.1,
    rax: -2.4,
    raz: 0.4,
    rel: -0.7,
    lax: -1.2,
    lel: -1.1,
  }),
  knuckle: P({ cy: -0.9, cx: 0.55, rax: -1.3, rel: -1, lax: -0.7, lel: -2 }),
  knuckleHeavy: P({
    cy: -0.7,
    cx: -0.15,
    rax: -2.4,
    rel: -1.4,
    lax: 0.4,
    lel: -1.6,
  }),
  toss: P({ cy: -1.3, cx: 0.45, rax: -0.7, raz: -0.6, rel: -0.5, lax: 0.4 }),
};
// How each weapon is carried between attacks.
const CARRY = {
  BAT: P({ rax: -0.35, rel: -2.05, raz: 0.3 }),
  STICK: P({ rax: 0.35, rel: -0.7, raz: 0.5 }),
  KNUCKLES: P({ rax: -0.75, rel: -1.95, raz: 0.15, lax: -0.6, lel: -1.9 }),
  BOOMERANG: P({ rax: 0.15, rel: -1.1, raz: 0.45 }),
  SLINGSHOT: P({ lax: -0.35, lel: -1.25, laz: 0.3 }),
};
// Using a power-up is played over the top half, so skating never stops.
const USE = {
  MEDKIT: [
    P({
      cx: 0.45,
      lax: -1.15,
      lel: -1.75,
      laz: -0.3,
      rax: -1.15,
      rel: -1.75,
      raz: -0.3,
    }),
    P({
      cx: -0.35,
      lax: -0.6,
      lel: -0.5,
      laz: 1.35,
      rax: -0.6,
      rel: -0.5,
      raz: 1.35,
    }),
  ],
  ENERGY: [
    P({ cx: -0.2, lax: -1.95, lel: -2.15, laz: 0.15, rax: 0.2, rel: -1.4 }),
    P({
      cx: 0.1,
      lax: 0.7,
      lel: -0.3,
      laz: 0.9,
      rax: -2.7,
      rel: -0.9,
      raz: 0.3,
    }),
  ],
  TURBO: [
    P({
      cx: 1.15,
      crouch: 0.75,
      lax: -0.75,
      lel: -0.15,
      rax: -0.75,
      rel: -0.15,
    }),
    P({
      cx: 0.7,
      crouch: 0.35,
      lax: 1.05,
      lel: -0.15,
      laz: 0.55,
      rax: 1.05,
      rel: -0.15,
      raz: 0.55,
    }),
  ],
  SHIELD: [
    P({
      cx: 0.5,
      crouch: 0.35,
      lax: -1.45,
      lel: -1.55,
      laz: -0.55,
      rax: -1.45,
      rel: -1.55,
      raz: -0.55,
    }),
    P({
      cx: -0.1,
      lax: -0.35,
      lel: -0.35,
      laz: 1.2,
      rax: -0.35,
      rel: -0.35,
      raz: 1.2,
    }),
  ],
  RAGE: [
    P({
      cx: 0.4,
      lax: -1.3,
      lel: -1.7,
      laz: -0.2,
      rax: -1.05,
      rel: -1.95,
      raz: -0.35,
    }),
    P({
      cx: -0.3,
      crouch: 0.3,
      lax: -0.35,
      lel: -2.2,
      laz: 0.95,
      rax: -0.35,
      rel: -2.2,
      raz: 0.95,
    }),
  ],
};
export const USE_TIME = 0.62;
const STANCE = [
  { lean: 0.62, wide: 0.17, crouch: 0.3, swing: 1.1 },
  { lean: 0.38, wide: 0.36, crouch: 0.2, swing: 0.75 },
  { lean: 0.44, wide: 0.13, crouch: 0.14, swing: 0.95 },
  { lean: 0.5, wide: 0.22, crouch: 0.22, swing: 1 },
];
const set = (o, k, v) => (o[J[k]] = v);
const add = (o, k, v) => (o[J[k]] += v);
function overlay(o, pose, w) {
  for (let i = 0; i < pose.length; i++)
    o[pose[i][0]] = lerp(o[pose[i][0]], pose[i][1], w);
}
// Name of the current animation state, shared with the GLB adapter.
export function stateOf(a) {
  if (!a.hp) return "defeat";
  if (a.victory) return "victory";
  if (a.down > 0) return a.down < a.downMax * 0.4 ? "recovery" : "knockdown";
  if (a.stun > 0) return "hit";
  if (a.dodgeT > 0) return "dodge";
  if (a.move) {
    if (a.move.id === "toss" || a.move.shoot) return "weaponThrow";
    if (a.move.gear) return "weaponSwing";
    return a.move.id;
  }
  if (a.catchT > 0) return "weaponCatch";
  if (a.parry > 0) return "parry";
  if (a.guard) return a.speed > 3 ? "brake" : "guard";
  if (a.mode === "wall")
    return a.wnx * cos(a.yaw) - a.wnz * sin(a.yaw) > 0
      ? "wallRight"
      : "wallLeft";
  if (a.mode === "grind") return "grind";
  if (a.flip > 0) return "roll";
  if (a.mode === "air") return a.vy > 0 ? "jump" : "fall";
  if (a.sliding) return "powerslide";
  if (a.land > 0.1) return "land";
  if (a.speed < 1) return "idle";
  if (abs(a.turn) > 0.55 && a.speed > 8)
    return a.turn > 0 ? "carveLeft" : "carveRight";
  return a.speed < 9 ? "slowSkate" : a.speed < 18 ? "fastSkate" : "sprint";
}
// Writes the target pose for actor `a` and returns how fast to blend to it.
export function targetPose(a, o, time) {
  o.fill(0);
  const S = STANCE[a.id],
    sp = a.speed,
    k = clamp(sp / 14, 0, 1),
    fast = clamp((sp - 13) / 10, 0, 1);
  const c = a.phase,
    st = sin(c);
  let rate = 16;
  // Inline stride: glide low on one leg while the other sweeps out and back.
  const pushR = max(0, st),
    pushL = max(0, -st),
    amp = k * (1 - fast * 0.35);
  set(
    o,
    "crouch",
    S.crouch + k * 0.16 + fast * 0.14 + (1 - k) * 0.03 * sin(time * 2.6 + a.id),
  );
  set(o, "cx", S.lean * k + fast * 0.24 + 0.07);
  set(o, "cy", st * 0.3 * S.swing * amp);
  set(o, "cz", -st * 0.1 * amp);
  set(o, "hy", -st * 0.16 * amp);
  set(o, "sway", st * 0.13 * amp);
  set(o, "rlx", 0.05 + pushR * 0.72 * amp - pushL * 0.34 * amp);
  set(o, "llx", 0.05 + pushL * 0.72 * amp - pushR * 0.34 * amp);
  set(o, "rlz", S.wide + pushR * 0.52 * amp);
  set(o, "llz", S.wide + pushL * 0.52 * amp);
  set(o, "rly", -pushR * 0.6 * amp);
  set(o, "lly", pushL * 0.6 * amp);
  set(o, "rkn", pushL * 0.3 * amp + max(0, cos(c)) * pushR * 0.5);
  set(o, "lkn", pushR * 0.3 * amp + max(0, -cos(c)) * pushL * 0.5);
  set(o, "rax", 0.25 * k - st * 0.95 * S.swing * amp);
  set(o, "lax", 0.25 * k + st * 0.95 * S.swing * amp);
  set(o, "raz", 0.3 + 0.12 * k);
  set(o, "laz", 0.3 + 0.12 * k);
  set(o, "rel", -0.75 - 0.35 * k);
  set(o, "lel", -0.75 - 0.35 * k);
  // Carving: inside hand reaches for the ground, legs scissor.
  const t = a.turn * k;
  add(o, "cz", -t * 0.28);
  add(o, "cy", t * 0.35);
  add(o, "crouch", abs(t) * 0.17);
  add(o, "laz", max(0, t) * 0.75);
  add(o, "raz", max(0, -t) * 0.75);
  add(o, "llx", -t * 0.28);
  add(o, "rlx", t * 0.28);
  if (a.boosting && !a.move) {
    overlay(o, BOOST, 0.75);
    add(o, "crouch", 0.05 * st);
  }
  if (a.sliding) {
    overlay(o, SLIDE, 1);
    if (a.slideDir < 0) mirror(o);
    rate = 20;
  }
  if (a.mode === "air" && !a.stun) {
    const up = clamp(a.vy / 9, -1, 1);
    overlay(o, up > 0 ? RISE : FALL, 0.95);
    add(o, "crouch", 0.12 * abs(up));
    add(o, "hx", a.dashT > 0 ? 0.75 : 0);
    if (a.dashT > 0) overlay(o, DASH, 1);
    if (a.flow > 2 && a.airT > 0.12 && !a.move)
      overlay(o, GRAB, clamp((a.airT - 0.12) * 5, 0, 0.85));
    rate = 14;
  }
  if (a.mode === "wall") {
    if (abs(a.wt) < 4) {
      add(o, "crouch", 0.12);
      add(o, "raz", 0.35);
      add(o, "laz", 0.35);
    } else {
      overlay(o, WALLPOSE, 0.9);
      if (a.wnx * cos(a.yaw) - a.wnz * sin(a.yaw) > 0) mirror(o);
    }
    rate = 18;
  }
  if (a.mode === "grind") {
    overlay(o, GRIND, 1);
    const w = sin(time * 7 + a.id) * 0.13;
    add(o, "raz", w * 2);
    add(o, "laz", -w * 2);
    add(o, "cz", w - a.turn * 0.35);
    rate = 16;
  }
  if (a.land > 0) {
    add(o, "crouch", a.land * 3);
    add(o, "cx", a.land * 1.4);
    add(o, "raz", a.land * 2.6);
    add(o, "laz", a.land * 2.6);
    rate = 26;
  }
  const held = a.gear && CARRY[a.gear];
  if (held && !a.move && !a.shot.live && !a.stun && a.mode !== "wall")
    overlay(o, held, a.mode === "ground" && !a.sliding ? 0.8 : 0.45);
  if (a.guard) (overlay(o, GUARD, 1), (rate = 26));
  if (a.parry > 0) (overlay(o, PARRY, 1), (rate = 45));
  if (a.catchT > 0 && !a.move) (overlay(o, CATCH, a.catchT * 4), (rate = 30));
  if (a.dodgeT > 0 && !a.move) {
    overlay(o, SLIP, 1);
    add(o, "cz", -a.dodgeSide * 0.6);
    add(o, "hz", -a.dodgeSide * 0.35);
    rate = 32;
  }
  if (a.useT > 0 && !a.move && !a.stun) {
    const [open, burst] = USE[a.useKind],
      p = 1 - a.useT / USE_TIME;
    overlay(o, p < 0.5 ? open : burst, p < 0.85 ? 1 : (1 - p) / 0.15);
    rate = p < 0.5 ? 26 : 34;
  }
  const mv = a.move;
  if (mv) {
    const w = wind[mv.pose],
      s = strike[mv.pose] || strike.jab;
    if (a.mt < mv.w) {
      if (w) overlay(o, w, smooth(a.mt / (mv.w * 0.7)));
      if (a.charge)
        (add(o, "cz", sin(time * 60) * 0.035 * a.charge),
          add(o, "crouch", a.charge * 0.15));
      rate = 34;
    } else {
      const rec = clamp((a.mt - mv.w - mv.a) / mv.r, 0, 1);
      overlay(o, s, 1 - smooth(rec) * 0.85);
      if (follow[mv.pose] && rec > 0)
        overlay(o, follow[mv.pose], sin(min(1, rec * 1.15) * PI) * 0.9);
      rate = rec > 0 ? 15 : 60;
      if (mv.id === "weave") {
        const f = sin(a.mt * 60);
        if (f > 0) mirrorArms(o);
        add(o, "cz", f * 0.4);
      }
    }
  }
  if (a.stun > 0) {
    const f = clamp(a.stun / (a.stunMax || 1), 0, 1),
      fr = cos(a.hurtSide),
      si = sin(a.hurtSide);
    overlay(o, HURT, 1);
    // Reel along the direction of the blow.
    set(o, "cx", (fr > 0 ? 0.9 : -0.85) * (0.35 + f * 0.65));
    set(o, "cz", -si * 0.7 * f);
    set(o, "nx", (fr > 0 ? 0.5 : -0.6) * f);
    if (a.mode === "air") {
      overlay(o, AIRHURT, 0.9);
      set(o, "hx", -1.15 + (1 - f) * 0.4);
    }
    if (a.splat > 0) overlay(o, SPLAT, 1);
    rate = 34;
  }
  if (a.down > 0) {
    const up = 1 - clamp(a.down / (a.downMax * 0.45), 0, 1);
    overlay(o, FLOOR, 1 - smooth(up));
    rate = 22;
  }
  if (a.victory)
    (overlay(o, WIN, 1), add(o, "crouch", abs(sin(time * 6)) * 0.12));
  add(o, "nx", -o[J.cx] * 0.72 - o[J.hx] * 0.4);
  add(o, "ny", a.turn * 0.45 - o[J.cy] * 0.8 - o[J.hy] * 0.6);
  return rate;
}
const BOOST = P({
  crouch: 0.52,
  cx: 0.98,
  rax: 0.95,
  lax: 0.95,
  raz: 0.42,
  laz: 0.42,
  rel: -0.25,
  lel: -0.25,
});
const SLIDE = P({
  hy: 1.15,
  cy: -0.55,
  crouch: 0.85,
  cx: 0.5,
  cz: -0.35,
  llx: -1.15,
  llz: 0.55,
  lkn: 0.35,
  rlx: -0.75,
  rlz: 0.35,
  rkn: 1.6,
  laz: 1.5,
  lax: 0.2,
  lel: -0.15,
  rax: -0.7,
  raz: 1.1,
  rel: -0.7,
});
const RISE = P({
  cx: 0.05,
  crouch: 0.2,
  rlx: -0.95,
  rkn: 1.55,
  llx: 0.3,
  lkn: 0.95,
  raz: 1.05,
  laz: 1.05,
  rax: -0.5,
  lax: 0.3,
  rel: -0.5,
  lel: -0.5,
  rlz: 0.12,
  llz: 0.15,
});
const FALL = P({
  cx: 0.3,
  crouch: 0.25,
  rlx: -0.75,
  rkn: 1.0,
  llx: -0.35,
  lkn: 0.85,
  raz: 1.45,
  laz: 1.45,
  rax: -0.15,
  lax: -0.15,
  rel: -0.35,
  lel: -0.35,
  rlz: 0.3,
  llz: 0.3,
});
const DASH = P({
  cx: 0.35,
  rlx: 0.45,
  rkn: 0.35,
  llx: -0.5,
  lkn: 1.4,
  rax: 1.25,
  lax: 1.25,
  raz: 0.3,
  laz: 0.3,
  rel: -0.1,
  lel: -0.1,
});
const GRAB = P({
  cx: 0.55,
  rlx: -1.5,
  rkn: 1.9,
  llx: -1.25,
  lkn: 1.7,
  rax: -0.55,
  raz: 0.35,
  rel: -0.2,
  laz: 1.7,
  lax: 0.4,
  lel: -0.2,
  llz: 0.4,
  rlz: 0.35,
});
const WALLPOSE = P({
  crouch: 0.5,
  cx: 0.45,
  cy: 0.35,
  llx: -0.75,
  lkn: 0.9,
  rlx: 0.35,
  rkn: 0.9,
  llz: 0.2,
  rlz: 0.32,
  laz: 1.35,
  lax: 0.1,
  lel: -0.2,
  raz: 0.75,
  rax: -0.7,
  rel: -0.7,
});
const GRIND = P({
  hy: 1.05,
  cy: -0.6,
  crouch: 0.62,
  cx: 0.32,
  llx: -0.45,
  lkn: 0.4,
  llz: 0.42,
  rlx: -0.15,
  rkn: 0.35,
  rlz: 0.42,
  raz: 1.4,
  laz: 1.4,
  rax: 0.1,
  lax: -0.2,
  rel: -0.35,
  lel: -0.35,
});
const GUARD = P({
  crouch: 0.4,
  cx: 0.25,
  cy: 0.2,
  rax: -1.25,
  lax: -1.25,
  rel: -1.9,
  lel: -1.9,
  raz: -0.15,
  laz: -0.15,
  llx: -0.5,
  lkn: 0.5,
  rlz: 0.4,
  llz: 0.25,
});
const PARRY = P({
  crouch: 0.3,
  cy: -0.7,
  lax: -1.7,
  laz: 0.55,
  lel: -0.75,
  rax: 0.3,
  rel: -1.8,
  hy: -0.2,
});
const CATCH = P({ rax: -2.1, raz: 0.5, rel: -0.3, cy: 0.4 });
const SLIP = P({ crouch: 0.75, cx: 0.5, rel: -2, lel: -2, raz: 0.4, laz: 0.4 });
const HURT = P({
  crouch: 0.3,
  raz: 0.95,
  laz: 0.95,
  rax: -0.5,
  lax: -0.5,
  rel: -0.6,
  lel: -0.6,
  rlx: 0.2,
  llx: -0.45,
  rkn: 0.4,
  lkn: 0.7,
});
const AIRHURT = P({
  rlx: -0.7,
  llx: -0.45,
  rkn: 0.7,
  lkn: 0.4,
  rax: -1.5,
  lax: -1.3,
  raz: 0.7,
  laz: 0.7,
  crouch: 0.05,
});
const SPLAT = P({
  hx: 0,
  cx: -0.35,
  raz: 1.7,
  laz: 1.7,
  rlz: 0.5,
  llz: 0.5,
  rax: 0,
  lax: 0,
});
const FLOOR = P({
  hx: -1.5,
  crouch: 1.1,
  cx: 0.1,
  rlx: -0.35,
  llx: -0.7,
  rkn: 0.4,
  lkn: 1.1,
  raz: 1.2,
  laz: 1.2,
  rax: 0,
  lax: 0,
});
const WIN = P({
  rax: -3,
  raz: 0.25,
  rel: -0.15,
  laz: 0.7,
  lel: -2,
  cx: -0.15,
  cy: 0.2,
  rlz: 0.25,
  llz: 0.25,
});
const PAIRS = [
  ["rax", "lax"],
  ["raz", "laz"],
  ["rel", "lel"],
  ["rlx", "llx"],
  ["rlz", "llz"],
  ["rkn", "lkn"],
].map(([a, b]) => [J[a], J[b]]);
const FLIPS = ["cy", "cz", "hy", "hz", "sway", "ny"].map((k) => J[k]);
function swap(o, n) {
  for (let i = 0; i < n; i++) {
    const [a, b] = PAIRS[i],
      v = o[a];
    o[a] = o[b];
    o[b] = v;
  }
}
const mirrorArms = (o) => swap(o, 3);
function mirror(o) {
  swap(o, 6);
  for (const i of FLIPS) o[i] = -o[i];
}
