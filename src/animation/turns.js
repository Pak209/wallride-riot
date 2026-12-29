// Rotations for the parts of the animation that run for every bone in every
// frame. A number that is handed to a function, or back from one, may be put in
// a box and thrown away; so these read their angles from where they are kept,
// and write into what they are given.
import { Quaternion } from "three";
import { sin, cos, sqrt } from "../core/math.js";

// As Math.hypot, which throws something away each time.
export const far = (x, y, z = 0) => sqrt(x * x + y * y + z * z);

// Turn `q` on about its own x, y or z by `o[i]`, or the other way (`s` -1).
export function byX(q, o, i, s = 1) {
  const h = (o[i] * s) / 2,
    n = sin(h),
    c = cos(h),
    { x, y, z, w } = q;
  return q.set(x * c + w * n, y * c + z * n, z * c - y * n, w * c - x * n);
}
export function byY(q, o, i, s = 1) {
  const h = (o[i] * s) / 2,
    n = sin(h),
    c = cos(h),
    { x, y, z, w } = q;
  return q.set(x * c - z * n, y * c + w * n, z * c + x * n, w * c - y * n);
}
export function byZ(q, o, i, s = 1) {
  const h = (o[i] * s) / 2,
    n = sin(h),
    c = cos(h),
    { x, y, z, w } = q;
  return q.set(x * c + y * n, y * c - x * n, z * c + w * n, w * c - z * n);
}
// The rotation whose axes are these three, which stand square on each other.
export function basis(q, a, b, c) {
  const t = a.x + b.y + c.z;
  if (t > 0) {
    const s = 0.5 / sqrt(t + 1);
    return q.set((b.z - c.y) * s, (c.x - a.z) * s, (a.y - b.x) * s, 0.25 / s);
  }
  if (a.x > b.y && a.x > c.z) {
    const s = 0.5 / sqrt(1 + a.x - b.y - c.z);
    return q.set(0.25 / s, (b.x + a.y) * s, (c.x + a.z) * s, (b.z - c.y) * s);
  }
  if (b.y > c.z) {
    const s = 0.5 / sqrt(1 + b.y - a.x - c.z);
    return q.set((b.x + a.y) * s, 0.25 / s, (c.y + b.z) * s, (c.x - a.z) * s);
  }
  const s = 0.5 / sqrt(1 + c.z - a.x - b.y);
  return q.set((c.x + a.z) * s, (c.y + b.z) * s, 0.25 / s, (a.y - b.x) * s);
}
// The lower end of a bone of length `long[i]` that hangs from `from`.
export function lower(to, q, long, i, from) {
  const l = 2 * long[i],
    { x, y, z, w } = q;
  to.x = from.x - (x * y - w * z) * l;
  to.y = from.y - (0.5 - x * x - z * z) * l;
  to.z = from.z - (y * z + w * x) * l;
}
// three.js takes the whole matrix of a bone apart to tell how it is turned in
// the world. Ours are scaled evenly, so the turns of its parents say the same.
const W = new Quaternion();
function turned(q) {
  W.copy(this.quaternion);
  for (let p = this.parent; p; p = p.parent) W.premultiply(p.quaternion);
  return q.copy(W);
}
export const quick = (bone) => {
  bone.getWorldQuaternion = turned;
};
