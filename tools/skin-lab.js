// The page behind tools/skin-lab.cjs: one skater at a time, in any pose, with
// numbers for how much the skin is pulled about.
import * as T from "three";
import { scene, skater } from "../art.js";
import { Sim } from "../src/core/sim.js";
import { MOVES } from "../src/combat/moves.js";
import { loadModel } from "../src/characters/models.js";
import { RetargetAnimator } from "../src/animation/retarget.js";
import { Loot } from "../src/effects/loot.js";
import { loadItems } from "../src/effects/item-models.js";
import { newSlot, sync } from "../src/items/bag.js";

const at = (id, k) => ({ move: MOVES[id], mt: MOVES[id].w + k });
export const POSES = {
  rest: { speed: 0 },
  idle: { speed: 0 },
  bat: { speed: 0, gear: "BAT" },
  stick: { speed: 0, gear: "STICK" },
  knuckles: { speed: 0, gear: "KNUCKLES" },
  sling: { speed: 0, gear: "SLINGSHOT" },
  boomerang: { speed: 0, gear: "BOOMERANG" },
  strideR: { speed: 14, phase: 1.6 },
  strideL: { speed: 14, phase: 4.7, gear: "BAT" },
  boost: { speed: 24, phase: 1, boosting: true },
  slide: { speed: 16, sliding: true, slideDir: 1 },
  rise: { speed: 14, mode: "air", vy: 8, y: 2 },
  fall: { speed: 14, mode: "air", vy: -8, y: 2 },
  grind: { speed: 14, mode: "grind" },
  wall: { speed: 14, mode: "wall", wnx: -1, wnz: 0, wt: 12 },
  guard: { speed: 0, guard: true },
  parry: { speed: 0, parry: 0.1 },
  jab: at("light1", 0.02),
  cross: at("light2", 0.02),
  heavyWind: { move: MOVES.heavy, mt: MOVES.heavy.w * 0.9 },
  heavy: at("heavy", 0.02),
  upper: at("upper", 0.03),
  batWind: { move: MOVES.batHeavy, mt: MOVES.batHeavy.w * 0.9, gear: "BAT" },
  batHit: { ...at("batHeavy", 0.03), gear: "BAT" },
  sweep: at("sweep", 0.03),
  shoot: { move: MOVES.sling, mt: 0.05, gear: "SLINGSHOT" },
  hurt: { stun: 0.4, stunMax: 0.4, hurtSide: 0.4 },
  victory: { speed: 0, victory: true },
};
const canvas = document.querySelector("canvas"),
  renderer = new T.WebGLRenderer({ canvas, antialias: true }),
  camera = new T.PerspectiveCamera(30, 1, 0.05, 50),
  sim = new Sim(() => 0.5);
scene.background = new T.Color(0x8d93a5);
scene.fog = null;
scene.add(new T.HemisphereLight(0xffffff, 0x8a8fa8, 2.2));
const sun = new T.DirectionalLight(0xfff2e0, 2.4);
sun.position.set(2, 4, 3);
scene.add(sun);
sim.start(
  [0, 1, 2, 3].map((id) => ({ id })),
  true,
);
const colors = [0xffbb19, 0xff2470, 0x12cddf, 0x9751eb],
  roster = colors.map((c, i) => Object.assign(sim.team[i], skater(i, c))),
  loot = new Loot(scene, [], roster),
  fresh = roster.map((a) =>
    Object.fromEntries(
      Object.entries(a).filter(([, v]) => typeof v !== "object" || !v),
    ),
  );
let anims;
const ready = Promise.all([
  Promise.all(
    roster.map(async (a, i) => {
      const m = await loadModel(i, colors[i]);
      return new RetargetAnimator(a, m.model, m.height);
    }),
  ).then((l) => (anims = l)),
  loadItems().then((m) => loot.adopt(m)),
]);
const meshOf = (id) => {
  let m;
  anims[id].model.traverse((o) => o.isSkinnedMesh && (m = o));
  return m;
};
const restOf = [];
function pose(id, name) {
  const a = roster[id],
    { gear, ...set } = POSES[name];
  Object.assign(
    a,
    fresh[id],
    { x: 0, y: 0, z: 0, yaw: 0, victory: false, move: null },
    set,
  );
  a.gear = "";
  a.bag.fill(null);
  if (gear) {
    a.bag[1] = newSlot(a, gear, 0);
    a.hand = 1;
    sync(a);
    a.gear = gear;
  }
  roster.forEach((b, i) => (b.root.visible = b.pad.visible = i === id));
  // Resting bones, put back afterwards: the animator leaves some alone.
  const bones = meshOf(id).skeleton.bones,
    keep = (restOf[id] ??= bones.map((b) => [
      b.position.clone(),
      b.quaternion.clone(),
    ]));
  bones.forEach((b, i) => {
    b.position.copy(keep[i][0]);
    b.quaternion.copy(keep[i][1]);
  });
  if (name === "rest") {
    a.root.updateMatrixWorld(true);
    roster.forEach((b) => loot.hold(b, false, 1, 1));
    return a;
  }
  for (let i = 0; i < 90; i++) anims[id].update(1 / 60, 0, a.y, 0, 1);
  a.root.updateMatrixWorld(true);
  roster.forEach((b, i) => loot.hold(b, i === id, 1, 1));
  return a;
}
// `look` is a point: "body", "hands", "hips" or "chest"; `turn` in degrees.
let heat = null;
function draw(id, name, turn, look = "body", size = 420, hot = false) {
  const m0 = meshOf(id);
  m0.userData.skin ??= m0.material;
  m0.material = m0.userData.skin;
  if (hot) {
    stretch(id, name);
    m0.geometry.setAttribute("color", new T.BufferAttribute(heat, 3));
    m0.material = new T.MeshBasicMaterial({ vertexColors: true, side: 2 });
  }
  const a = pose(id, name),
    b = anims[id].bones,
    v = new T.Vector3(),
    far = { body: 4.9, right: 1.25, left: 1.25, chest: 2.1, hips: 2.3 }[look];
  if (look === "body") v.set(0, a.y + 1, 0);
  else
    ({
      right: b.sides[0].hand,
      left: b.sides[1].hand,
      chest: b.spine[b.spine.length - 1],
      hips: b.hips,
    })[look].getWorldPosition(v);
  const t = (turn / 180) * Math.PI;
  camera.position.set(
    v.x + Math.sin(t) * far,
    v.y + far * 0.12,
    v.z + Math.cos(t) * far,
  );
  camera.lookAt(v);
  renderer.setSize(size, size, false);
  renderer.render(scene, camera);
  return canvas.toDataURL("image/jpeg", 0.9);
}
// How far each edge is from its resting length, and which bones own the worst.
const rest = [];
function edges(id) {
  if (rest[id]) return rest[id];
  const m = meshOf(id),
    g = m.geometry,
    p = g.attributes.position,
    ix = g.index.array,
    seen = new Set(),
    list = [];
  for (let i = 0; i < ix.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const u = ix[i + k],
        w = ix[i + ((k + 1) % 3)],
        key = Math.min(u, w) * 1e6 + Math.max(u, w);
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(u, w);
    }
  const a = new T.Vector3(),
    c = new T.Vector3(),
    long = new Float32Array(list.length / 2);
  for (let i = 0; i < long.length; i++)
    long[i] = a
      .fromBufferAttribute(p, list[i * 2])
      .distanceTo(c.fromBufferAttribute(p, list[i * 2 + 1]));
  return (rest[id] = { m, list, long });
}
function stretch(id, name) {
  pose(id, name);
  const { m, list, long } = edges(id),
    n = m.geometry.attributes.position.count,
    P = new Float32Array(n * 3),
    v = new T.Vector3(),
    W = m.geometry.attributes.skinWeight,
    I = m.geometry.attributes.skinIndex;
  for (let i = 0; i < n; i++)
    m.getVertexPosition(i, v)
      .applyMatrix4(m.matrixWorld)
      .toArray(P, i * 3);
  const scale = m.getWorldScale(v).x,
    by = {};
  let bad = 0,
    awful = 0,
    worst = 0;
  heat = new Float32Array(n * 3).fill(0.75);
  for (let i = 0; i < long.length; i++) {
    const a = list[i * 2] * 3,
      b = list[i * 2 + 1] * 3,
      now = Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]),
      was = long[i] * scale;
    // Tiny edges double without anybody seeing it.
    if (was < 0.002) continue;
    const r = now / was;
    if (r > 1.3)
      for (const k of [a, b]) {
        const g = Math.max(0, 0.75 - (r - 1.3) * 0.8);
        heat[k] = 1;
        heat[k + 1] = Math.min(heat[k + 1], g);
        heat[k + 2] = Math.min(heat[k + 2], g);
      }
    if (r > 1.6) {
      bad++;
      let top = 0;
      for (let k = 1; k < 4; k++)
        if (W.getComponent(a / 3, k) > W.getComponent(a / 3, top)) top = k;
      const bone = m.skeleton.bones[I.getComponent(a / 3, top)].name;
      by[bone] = (by[bone] || 0) + 1;
    }
    if (r > 2.5) awful++;
    worst = Math.max(worst, r);
  }
  return { bad, awful, worst, by };
}
// Where every bone is in every pose, for tools/rig-fix.mjs.
const bones = (id) =>
  Object.keys(POSES)
    .filter((k) => k !== "rest")
    .map((k) => {
      pose(id, k);
      return Object.fromEntries(
        meshOf(id).skeleton.bones.map((b) => [
          b.name,
          b.matrixWorld.elements.map((v) => +v.toFixed(5)),
        ]),
      );
    });
window.lab = {
  bones,
  ready,
  draw,
  stretch,
  POSES,
  pose,
  anims: () => anims,
  roster,
  loot,
  meshOf,
  T,
  scene,
  camera,
  renderer,
};
