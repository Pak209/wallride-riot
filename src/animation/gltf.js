// Adapter for rigged GLB skaters. Same `update` signature as Animator.
//   const anim = new GltfAnimator(actor, gltf.scene, gltf.animations)
// Clip names match stateOf() in poses.js; missing clips use FALLBACK.
import * as T from "three";
import { stateOf } from "./poses.js";
import { Strands } from "./sway.js";
export const FALLBACK = {
  slip: "side",
  slipFast: "weave",
  slipVeil: "side",
  circuit: "weave",
  circuitUp: "upper",
  barge: "shoulder",
  wreck: "shove",
  bulwark: "shoulder",
  demolish: "heavy",
  lift: "twist",
  whirl: "twist",
  feather: "twist",
  skyfall: "airEnd",
  fake: "light2",
  fakeShow: "light2",
  fakeSmoke: "light2",
  fakeHit: "light3Vale",
  curtain: "counter",
  slowSkate: "idle",
  fastSkate: "slowSkate",
  sprint: "fastSkate",
  carveLeft: "fastSkate",
  carveRight: "fastSkate",
  brake: "guard",
  powerslide: "brake",
  jump: "fastSkate",
  fall: "jump",
  land: "slowSkate",
  roll: "jump",
  wallLeft: "fastSkate",
  wallRight: "wallLeft",
  grind: "powerslide",
  dodge: "fastSkate",
  light1: "attack",
  light2: "light1",
  light3Kiri: "light3",
  light3Bo: "light3",
  light3Juno: "light3",
  light3Vale: "light3",
  light3: "light1",
  side: "light2",
  heavy: "light1",
  upper: "heavy",
  shoulder: "heavy",
  airLight: "light1",
  airEnd: "heavy",
  dive: "airLight",
  slam: "heavy",
  elbow: "light2",
  crescent: "light3",
  counter: "heavy",
  finisher: "heavy",
  spin: "light3",
  weave: "light3",
  shove: "heavy",
  sweep: "light3",
  twist: "light3",
  weaponSwing: "heavy",
  weaponThrow: "light1",
  weaponCatch: "idle",
  guard: "idle",
  parry: "guard",
  hit: "idle",
  knockdown: "hit",
  recovery: "idle",
  victory: "idle",
  defeat: "knockdown",
  attack: "idle",
};
const FADE = {
  hit: 0.04,
  dodge: 0.05,
  parry: 0.03,
  land: 0.05,
  idle: 0.2,
  slowSkate: 0.2,
  fastSkate: 0.18,
  sprint: 0.18,
};
export class GltfAnimator {
  constructor(a, model, clips, handName = "RightHand") {
    this.a = a;
    this.model = model;
    this.strands = new Strands(model);
    this.mixer = new T.AnimationMixer(model);
    this.actions = new Map(
      clips.map((c) => [c.name, this.mixer.clipAction(c)]),
    );
    this.hand =
      model.getObjectByName(handName) ||
      model.getObjectByName("mixamorig" + handName) ||
      null;
    this.current = null;
    this.state = "";
  }
  resolve(name) {
    for (let i = 0; i < 12 && name; i++) {
      if (this.actions.has(name)) return this.actions.get(name);
      name = FALLBACK[name];
    }
    return null;
  }
  update(dt, x, y, z) {
    const a = this.a,
      state = stateOf(a);
    if (state !== this.state) {
      const next = this.resolve(state);
      if (next && next !== this.current) {
        next.reset().setEffectiveWeight(1).play();
        if (this.current)
          this.current.crossFadeTo(next, FADE[state] ?? 0.07, false);
        this.current = next;
      }
      this.state = state;
    }
    if (this.current) {
      const mv = a.move,
        len = this.current.getClip().duration;
      // Attack clips are stretched to the gameplay timing so contact lines up.
      this.current.timeScale = mv
        ? len / (mv.w + mv.a + mv.r)
        : state.endsWith("Skate") || state === "sprint"
          ? 0.6 + a.speed / 18
          : 1;
    }
    this.mixer.update(dt);
    this.model.position.set(x, y, z);
    this.model.rotation.set(0, a.yaw, -a.turn * 0.25, "YXZ");
    // Hair and cloth of a model packed with them follow whatever clip it is.
    this.model.updateMatrixWorld(true);
    this.strands.update(dt, this.model.position);
  }
}
