export const {
  sin,
  cos,
  abs,
  min,
  max,
  hypot,
  sign,
  exp,
  atan2,
  sqrt,
  floor,
  PI,
} = Math;
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, rate, dt) => a + (b - a) * (1 - exp(-rate * dt));
export const wrap = (x) => atan2(sin(x), cos(x));
export const dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
export const angle = (a, b) => atan2(b.x - a.x, b.z - a.z);
export const smooth = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));

// True if `a` may hurt `b`. Skaters on the same side (a crew in the story)
// leave each other alone; side 0 fights everybody.
export const against = (a, b) =>
  b !== a && b.hp > 0 && !(a.side && a.side === b.side);
