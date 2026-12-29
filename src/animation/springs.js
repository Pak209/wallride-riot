// Damped springs, solved exactly, so that they do the same at any frame rate;
// and offsets that die away in a set time, for a change of state without a
// jump. Nothing here allocates.
import { exp, sin, cos, sqrt } from "../core/math.js";

// Moves s[i], whose speed is s[i + 1], towards `goal` for `dt` seconds.
//   w  how stiff, in radians a second: it has arrived after about 4 / w
//   z  damping: at 1 it comes to rest without passing the goal, below 1 it
//      swings past it and back (0.6 once, clearly; 0.4 a few times)
export function spring(s, i, goal, w, z, dt) {
  const x = s[i] - goal,
    v = s[i + 1];
  if (z >= 1) {
    const e = exp(-w * dt),
      q = v + w * x;
    s[i] = goal + (x + q * dt) * e;
    s[i + 1] = (v - w * q * dt) * e;
    return;
  }
  const d = w * sqrt(1 - z * z),
    e = exp(-z * w * dt),
    c = cos(d * dt),
    n = sin(d * dt),
    q = (v + z * w * x) / d;
  s[i] = goal + (x * c + q * n) * e;
  s[i + 1] = (v * c - (z * w * q + d * x) * n) * e;
}
// An offset that starts at `x` with speed `v` and is gone, speed and all,
// after `d` seconds. A new motion plus such an offset carries on exactly from
// where the last one was, and is still on time.
export function fade(x, v, d, t) {
  if (t >= d) return 0;
  const k = 1 - t / d;
  return (x + (v + (3 * x) / d) * t) * k * k * k;
}
// Turns `v` by whole turns to lie within half a turn of `near`.
const TURN = 2 * Math.PI;
export const nearest = (v, near) => v + TURN * Math.round((near - v) / TURN);
