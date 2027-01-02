// The page behind tools/skin-lab.cjs: one skater at a time, in any pose, with
// numbers for how much the skin is pulled about. POSES come from the game's own
// pose library; ROM (rom.js) is a range of motion of its own, and SWAYS bends
// what hangs loose.
import * as Save from "../src/progress/save.js";
import * as T from "three";
import { scene, skater } from "../art.js";
import { Sim } from "../src/core/sim.js";
import { MOVES } from "../src/combat/moves.js";
import { loadModel } from "../src/characters/models.js";
import { bend } from "../src/characters/skin.js";
import { RetargetAnimator } from "../src/animation/retarget.js";
import { Loot } from "../src/effects/loot.js";
import { loadItems } from "../src/effects/item-models.js";
import { newSlot, sync } from "../src/items/bag.js";
import { ROM, SWAYS, Skin, flick, strike } from "./rom.js";

const NAMES = ["kiri", "bo", "juno", "vale"];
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
  slide: { speed: 16, sliding: true, slideDir: 1, slideT: 0.5 },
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
let anims, skins;
const puts = []; // dresses each of them
const ready = Promise.all([
  Promise.all(
    roster.map(async (a, i) => {
      const m = await loadModel(i, colors[i]);
      puts[i] = m.put;
      return new RetargetAnimator(a, m.model, m.height);
    }),
  ).then((l) => {
    anims = l;
    skins = l.map((a, i) => new Skin(a, NAMES[i]));
  }),
  loadItems().then((m) => loot.adopt(m)),
]);
const restOf = [];
function pose(id, name) {
  const a = roster[id],
    rom = name in ROM || name in SWAYS,
    { gear, ...set } = rom ? {} : POSES[name];
  Object.assign(
    a,
    fresh[id],
    { x: 0, y: 0, z: 0, yaw: 0, victory: false, move: null },
    // In a training match only two of them are up.
    { hp: a.maxHp },
    set,
  );
  // He goes where he looks, as fast as the pose says.
  a.vx = 0;
  a.vz = a.speed || 0;
  a.gear = "";
  a.bag.fill(null);
  if (gear) {
    a.bag[1] = newSlot(a, gear, 0);
    a.hand = 1;
    sync(a);
    a.gear = gear;
  }
  roster.forEach((b, i) => (b.root.visible = b.pad.visible = i === id));
  a.pad.visible = !rom;
  // Resting bones, put back afterwards: the animator leaves some alone.
  const bones = skins[id].mesh.skeleton.bones,
    keep = (restOf[id] ??= bones.map((b) => [
      b.position.clone(),
      b.quaternion.clone(),
    ]));
  bones.forEach((b, i) => {
    b.position.copy(keep[i][0]);
    b.quaternion.copy(keep[i][1]);
  });
  if (name in SWAYS) flick(anims[id], name);
  else if (rom) strike(anims[id], name);
  else if (name !== "rest")
    for (let i = 0; i < 90; i++) anims[id].update(1 / 60, 0, a.y, 0, 1);
  a.root.updateMatrixWorld(true);
  roster.forEach((b, i) =>
    loot.hold(b, i === id && !rom && name !== "rest", 1, 1),
  );
  return a;
}
// `look` is a point: "body" (all of it, whatever the pose), "chest", "hips",
// "legs", "feet", "head", "neck", "hands", "right" or "left" (a hand), "knee" or "elbow"
// (the right one). `turn` in degrees, 0 from the front and 90 from the skater's
// left; `tilt` from above. "holdR" and "holdL" look at a hand from its own palm. `mode`: "heat" shows stretch, "clay" the bare shape,
// "bones" what follows which bone.
const FAR = {
  neck: 0.95,
  knee: 1.5,
  elbow: 1.3,
  right: 1.25,
  left: 1.25,
  holdR: 0.75,
  holdL: 0.75,
  hands: 2.6,
  chest: 2.3,
  hips: 2.5,
  legs: 2.5,
  feet: 2.2,
  head: 1.7,
};
const clay = new T.MeshStandardMaterial({ color: 0xcfc6ba, roughness: 0.85 }),
  hot = new T.MeshBasicMaterial({ vertexColors: true, side: 2 }),
  box = new T.Box3(),
  v = new T.Vector3(),
  w = new T.Vector3();
// These bend the way the skater's own material does.
clay.onBeforeCompile = hot.onBeforeCompile = (s) => {
  s.vertexShader = bend(s.vertexShader);
};
let heat = null;
function draw(id, name, turn, look = "body", size = 420, mode = "", tilt = 7) {
  const skin = skins[id],
    m0 = skin.mesh;
  m0.userData.skin ??= m0.material;
  m0.material = m0.userData.skin;
  if (mode === "clay") m0.material = clay;
  if (mode === "bones") {
    m0.geometry.setAttribute("color", new T.BufferAttribute(owners(skin), 3));
    m0.material = hot;
  }
  if (mode === "heat") {
    stretch(id, name);
    m0.geometry.setAttribute("color", new T.BufferAttribute(heat, 3));
    m0.material = hot;
  }
  const a = pose(id, name),
    b = anims[id].bones;
  let far = FAR[look];
  const put = (o) => o.getWorldPosition(v),
    half = (o, p) => put(o).lerp(p.getWorldPosition(w), 0.5);
  if (look === "body") {
    const P = skin.points();
    box.makeEmpty();
    for (let i = 0; i < P.length; i += 3) box.expandByPoint(w.fromArray(P, i));
    box.getCenter(v);
    far = Math.max(1.2, box.getSize(w).length()) * 1.8;
    skin.world(v);
  } else if (look === "knee") put(b.sides[0].knee);
  else if (look === "elbow") put(b.sides[0].elbow);
  else if (look.startsWith("hold")) put(a.root);
  else if (look === "right") put(b.sides[0].hand);
  else if (look === "left") put(b.sides[1].hand);
  else if (look === "hands") half(b.sides[0].hand, b.sides[1].hand);
  else if (look === "chest") put(b.spine[b.spine.length - 1]);
  else if (look === "neck") put(b.head).add(w.set(0, -0.03, 0));
  else if (look === "head") put(b.head).add(w.set(0, 0.06, 0));
  else if (look === "hips") put(b.hips).add(w.set(0, -0.12, 0));
  else if (look === "legs") half(b.sides[0].knee, b.sides[1].knee);
  else half(b.sides[0].foot, b.sides[1].foot);
  const t = (turn / 180) * Math.PI,
    e = (tilt / 180) * Math.PI;
  camera.position.set(
    v.x + Math.sin(t) * Math.cos(e) * far,
    v.y + Math.sin(e) * far,
    v.z + Math.cos(t) * Math.cos(e) * far,
  );
  if (look === "holdR" || look === "holdL") {
    // Seen from the hand itself, thumb up: 0 from the palm, 90 from the
    // fingertips, 180 from the back of the hand.
    const g = look === "holdR" ? a.grip : a.gripL,
      q = g.getWorldQuaternion(new T.Quaternion());
    camera.up.set(0, 0, 1).applyQuaternion(q);
    g.getWorldPosition(v);
    camera.position
      .set(
        g.userData.palm * Math.cos(t) * Math.cos(e),
        -Math.sin(t) * Math.cos(e),
        Math.sin(e),
      )
      .multiplyScalar(far)
      .applyQuaternion(q)
      .add(v);
  } else camera.up.set(0, 1, 0);
  camera.lookAt(v);
  sun.position.copy(camera.position).add(w.set(1, 3, 1));
  renderer.setSize(size, size, false);
  renderer.render(scene, camera);
  return canvas.toDataURL("image/jpeg", 0.9);
}
// Every bone in a colour of its own, mixed where bones share a point.
function owners(s) {
  const c = new T.Color(),
    hue = s.names.map((_, i) =>
      c.setHSL((i * 0.381966) % 1, 0.85, [0.35, 0.5, 0.68][i % 3]).toArray(),
    ),
    out = new Float32Array(s.weld.length * 3);
  s.weld.forEach((p, i) => {
    for (let k = 0; k < 4; k++)
      for (let j = 0; j < 3; j++)
        out[i * 3 + j] += s.share[p * 4 + k] * hue[s.bone[p * 4 + k]][j];
  });
  return out;
}
// How far each edge is from its resting length, and which bones own the worst.
function stretch(id, name) {
  pose(id, name);
  const s = skins[id],
    now = s.lengths(s.points()),
    g = s.mesh.geometry,
    by = {},
    warm = new Float32Array(s.n * 3).fill(0.75);
  let bad = 0,
    awful = 0,
    worst = 0;
  for (let i = 0; i < now.length; i++) {
    // Tiny edges double without anybody seeing it.
    if (s.long[i] < 0.002) continue;
    const r = now[i] / s.long[i];
    if (r > 1.3)
      for (const p of [s.edges[i * 2] * 3, s.edges[i * 2 + 1] * 3]) {
        const q = Math.max(0, 0.75 - (r - 1.3) * 0.8);
        warm[p] = 1;
        warm[p + 1] = Math.min(warm[p + 1], q);
        warm[p + 2] = Math.min(warm[p + 2], q);
      }
    if (r > 1.6) {
      bad++;
      const p = s.edges[i * 2] * 4;
      let top = 0;
      for (let k = 1; k < 4; k++)
        if (s.share[p + k] > s.share[p + top]) top = k;
      const bone = s.names[s.bone[p + top]];
      by[bone] = (by[bone] || 0) + 1;
    }
    if (r > 2.5) awful++;
    worst = Math.max(worst, r);
  }
  heat = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < s.weld.length; i++)
    for (let c = 0; c < 3; c++) heat[i * 3 + c] = warm[s.weld[i] * 3 + c];
  return { bad, awful, worst, by };
}
window.lab = {
  wear: (id, kind, what) =>
    puts[id]({ ...Save.lookFor(Save.newSave(), id), [kind]: what }),
  ready,
  draw,
  stretch,
  survey(id, name) {
    pose(id, name);
    return skins[id].survey();
  },
  stray: (id) => skins[id].stray(),
  POSES,
  ROM,
  SWAYS,
  pose,
  anims: () => anims,
  skins: () => skins,
  roster,
  loot,
  T,
  scene,
  camera,
  renderer,
};
