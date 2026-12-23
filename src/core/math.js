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

// The training course draws two kinds of skater as holograms (`holo`): 1 is
// an enemy to practise on, 2 is the guide that shows the moves. The guide and
// a solid skater (holo 0) are not there for each other.
export const ghosts = (a, b) =>
  (a.holo === 2 && !b.holo) || (b.holo === 2 && !a.holo);
// A hologram enemy that the course has locked on to the guide is part of the
// show: it goes for the guide and for nobody else. Otherwise it leaves the
// guide alone.
const staged = (a) => a.holo === 1 && !!a.lock && a.lock.holo === 2;
// True if `a` may hurt `b`. Skaters on the same side (a crew in the story)
// leave each other alone; side 0 fights everybody.
export const against = (a, b) =>
  b !== a &&
  b.hp > 0 &&
  !(a.side && a.side === b.side) &&
  !(
    (a.holo || b.holo) &&
    (ghosts(a, b) || (a.holo === 1 && (b.holo === 2) !== staged(a)))
  );
