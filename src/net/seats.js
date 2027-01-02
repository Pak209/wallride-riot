// Who sits where in a room, and as whom. In a free for all each of the four
// skaters is a seat. In a team match the first half of the seats is one side and
// the second half the other, and nobody meets their own double on their side.
import { OURS, THEIRS } from "../story/team.js";
export const SIZES = [0, 1, 2, 3]; // a side; 0: everybody for themselves
export const sizeOf = (n) => (SIZES.includes(+n) ? +n : 0);
export const places = (size) => size * 2 || 4;
export const sideOf = (size, seat) =>
  size ? (seat < size ? OURS : THEIRS) : 0;
// In which order a room fills: one here, one there.
export const order = (size) =>
  Array.from({ length: places(size) }, (_, i) =>
    size ? (i >> 1) + (i & 1 ? size : 0) : i,
  );
const BODIES = [0, 1, 2, 3];
// Which skaters somebody in this seat may be. `owner(seat)` is who has it.
export const bodiesFor = (size, seat, owner) =>
  size
    ? BODIES.filter((b) => {
        for (let i = 0; i < places(size); i++)
          if (i !== seat && sideOf(size, i) === sideOf(size, seat))
            if (owner(i)?.body === b) return false;
        return true;
      })
    : [seat];
// Skaters for the seats nobody has: none twice on a side, and those who are worn
// least first. `taken` has the body of each seat, or null.
export function fillBodies(size, taken, random) {
  const all = taken.slice();
  for (let i = 0; i < all.length; i++) {
    if (all[i] != null) continue;
    const free = BODIES.filter(
        (b) =>
          !all.some((v, k) => v === b && sideOf(size, k) === sideOf(size, i)),
      ),
      worn = (b) => all.filter((v) => v === b).length + random() * 0.5;
    const by = free.map((b) => [worn(b), b]).sort((p, q) => p[0] - q[0]);
    all[i] = by[0][1];
  }
  return all;
}
// Each screen has a model of each skater and some to spare. One's own skater is
// always the model itself; `first` is their place in the team.
export function castOf(bodies, first, spare = 4) {
  const out = [],
    had = new Set();
  for (const i of [first, ...bodies.keys()]) {
    if (out[i] !== undefined) continue;
    const b = bodies[i];
    out[i] = had.has(b) ? spare++ : b;
    had.add(b);
  }
  return out;
}
