import { PI, sin, cos, clamp, hypot } from "../core/math.js";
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
// The angle of a boomerang's wings.
export const WING = (42 * PI) / 180;
// How each weapon is held: the hand, half the handle's thickness, and its tilt
// from straight across the palm towards the fingertips. `past` moves it out
// along the fingers. Fingers close as far as they go on a handle that is
// `round`, half as thick as that (`closed`). `wide` is a size in hands instead
// of metres. `by`: held there and not at its origin, turned by `turn`.
export const HOLD = {
  BAT: { hand: "handle", r: 0.02, tilt: 0.3, round: 0.02 },
  STICK: { hand: "handle", r: 0.024, tilt: 0.3, round: 0.024 },
  KNUCKLES: { hand: "fist", r: 0.02, tilt: PI / 2, wide: 3.7, past: 0.12 },
  BOOMERANG: {
    hand: "flat",
    r: 0.02,
    tilt: 0.1,
    size: 0.85,
    round: 0.03,
    by: [0.487, 0.445],
    turn: [-PI / 2, -PI / 2 - WING],
  },
  SLINGSHOT: { hand: "thick", r: 0.027, tilt: 0.05, size: 0.82, round: 0.027 },
};
// Metres out along the fingers and how large, for a hand `span` wide.
export const pastOf = (h, span) => (h.past || 0) * (h.wide ? span * h.wide : 1),
  sizeOf = (h, span) => (h.wide ? span * h.wide : h.size || 1);
// How far each finger joint folds until the finger lies on a handle of radius
// `r`. `pad` is half a finger's thickness, `bones` the lengths of its three
// parts. Seen along the handle: x out of the palm, y towards the fingertips.
const TIGHTEST = [1.5, 1.75, 1.2],
  SOFT = 0.003; // what skin gives
export function closed(r, pad, bones) {
  const near = r + pad - SOFT,
    out = [];
  let x = -pad,
    y = pad,
    turn = 0;
  bones.forEach((long, i) => {
    let fold = 0;
    for (; fold < TIGHTEST[i]; fold += 0.01) {
      const dx = sin(turn + fold + 0.01),
        dy = cos(turn + fold + 0.01),
        t = clamp((r - x) * dx - y * dy, 0, long);
      if (hypot(x + dx * t - r, y + dy * t) < near) break;
    }
    turn += fold;
    out.push(fold);
    x += sin(turn) * long;
    y += cos(turn) * long;
  });
  return out;
}
// What he is seen to hold: while he puts a weapon away or takes one out that is
// not what the rules have in his hand already (`fetch` in carry.js).
export const held = (a) => {
  const t = a.root.userData.tool;
  return t && t.on ? t.kind : a.gear;
};
// The shape for one hand of a skater. `left` is the hand slingshots are in,
// `own` how this skater's hands close on each weapon, `both` whether the left
// hand is on the handle too.
export function handFor(a, left, own, both) {
  const mv = a.move,
    gear = a.shot.live ? "" : held(a);
  if (gear && !(a.useT > 0 && !mv) && !a.down)
    if (left === (gear === "SLINGSHOT") || gear === "KNUCKLES" || both)
      return own?.[gear] || HAND[HOLD[gear].hand];
  if (a.useT > 0) return HAND.pinch;
  if (a.stun > 0 || a.down > 0) return HAND.open;
  if (mv) return mv.shoot ? HAND.pinch : HAND.fist;
  if (a.guard || a.parry > 0 || a.victory) return HAND.fist;
  if (a.catchT > 0 && !left) return HAND.open;
  if (a.sliding || a.mode === "wall") return left ? HAND.open : HAND.relaxed;
  if (a.mode === "air" || a.mode === "grind") return HAND.open;
  return HAND.relaxed;
}
