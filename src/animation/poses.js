// What a skater is doing, by name. The clips themselves are in skating.js,
// strikes.js and reactions.js; these names are for the adapter that plays a
// rig's own clips (gltf.js) and for tests.
import { sin, cos, abs } from "../core/math.js";
// How bodies move that the rules have let go of, which the motion lab does as
// the game does.
export { knocked, flung, rolled } from "./falls.js";
export { clash, meeting, ending } from "./reactions.js";

export const USE_TIME = 0.62; // seconds a power-up is held up and used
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
