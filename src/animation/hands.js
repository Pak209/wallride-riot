import { PI } from "../core/math.js";
// What the hands are doing: how far each joint is folded and how the wrist is
// set. The animator eases towards these, so a grip closes and lets go.
//   fingers: the three joints from the knuckle out, in radians
//   wrist:   tilt towards the little finger, then towards the palm
//   thumb:   where its two bones point, in a hand held palm down: along the
//            fingers, up, and towards the thumb's side
export const HAND = {
  //        fingers              wrist    thumb
  relaxed: [0.3, 0.42, 0.28, 0, 0.08, 0.75, -0.35, 0.55, 0.85, -0.4, 0.3],
  open: [-0.12, 0.06, 0.05, 0, -0.3, 0.6, 0, 0.8, 0.7, 0, 0.7],
  fist: [1.5, 1.65, 1.1, 0, 0, 0.6, -0.78, 0.1, 0.3, -0.25, -0.92],
  handle: [0.95, 1.35, 1, 0.5, 0, 0.5, -0.85, 0.15, 0.85, -0.3, -0.45],
  thick: [0.75, 1.05, 0.8, 0.45, 0, 0.4, -0.9, 0.2, 0.8, -0.5, -0.3],
  flat: [1.15, 1.2, 0.7, 0.2, 0, 0.6, -0.75, 0.25, 0.9, -0.3, 0],
  pinch: [1, 1, 0.5, 0, 0, 0.75, -0.6, 0.3, 0.95, -0.3, 0],
};
export const PARTS = HAND.fist.length;
// How each weapon is held: the hand, the handle's radius, and its tilt from
// straight across the palm towards the fingertips. `past` moves it out along
// the fingers.
export const HOLD = {
  BAT: { hand: "handle", r: 0.032, tilt: 0.3 },
  STICK: { hand: "handle", r: 0.036, tilt: 0.3 },
  KNUCKLES: { hand: "fist", r: 0.02, tilt: PI / 2, size: 0.46, past: 0.055 },
  BOOMERANG: { hand: "flat", r: 0.03, tilt: 0.1 },
  SLINGSHOT: { hand: "thick", r: 0.042, tilt: 0.05, size: 0.82 },
};
// What he is seen to hold: while he puts a weapon away or takes one out that is
// not what the rules have in his hand already (`fetch` in carry.js).
export const held = (a) => {
  const t = a.root.userData.tool;
  return t && t.on ? t.kind : a.gear;
};
// The shape for one hand of a skater. `left` is the hand slingshots are in.
export function handFor(a, left) {
  const mv = a.move,
    gear = a.shot.live ? "" : held(a);
  if (gear && !(a.useT > 0 && !mv) && !a.down)
    if (left === (gear === "SLINGSHOT") || gear === "KNUCKLES")
      return HAND[HOLD[gear].hand];
  if (a.useT > 0) return HAND.pinch;
  if (a.stun > 0 || a.down > 0) return HAND.open;
  if (mv) return mv.shoot ? HAND.pinch : HAND.fist;
  if (a.guard || a.parry > 0 || a.victory) return HAND.fist;
  if (a.catchT > 0 && !left) return HAND.open;
  if (a.sliding || a.mode === "wall") return left ? HAND.open : HAND.relaxed;
  if (a.mode === "air" || a.mode === "grind") return HAND.open;
  return HAND.relaxed;
}
