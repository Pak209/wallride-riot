// The ground under a body that is drawn a little beside the place the rules have
// for it. A ramp is higher there or lower, a kerb may lie between the two, and
// past the edge of a roof there is nothing. So it is looked for on the way over.
import { ANIM } from "../core/config.js";
import { floorAt, heightOn } from "../core/world.js";
import { far } from "./turns.js";
import { abs, min, ceil, lerp } from "../core/math.js";

// What was found last: the solid it stands on there, null for the arena's floor.
export const FOUND = { floor: null };

// How high the ground is at `to` for somebody who stands on `floor` at `from`,
// not far from there. Ramps and kerbs are followed; past an edge it goes on as it
// was before that.
export function along(floor, from, to) {
  const n = min(9, ceil(far(to.x - from.x, to.z - from.z) / 0.3));
  let y = heightOn(floor, from.x, from.z);
  for (let i = 1; i <= n; i++) {
    const u = lerp(from.x, to.x, i / n),
      w = lerp(from.z, to.z, i / n),
      next = floorAt(u, w, y + 0.1),
      h = heightOn(next, u, w);
    y = heightOn(floor, u, w);
    if (next !== floor && abs(h - y) < ANIM.ledge) ((floor = next), (y = h));
  }
  FOUND.floor = floor;
  return y;
}

// How much of the way up from `on` to `to` was made at once, on a kerb or on the
// side of a ramp. What a slope does is not that: the one it has left (`old`), or
// the one that it is on now (`floor`).
export function kerb(old, on, floor, to) {
  const left = heightOn(old, to.x, to.z) - heightOn(old, on.x, on.z),
    met = heightOn(floor, to.x, to.z) - heightOn(floor, on.x, on.z);
  return to.y - on.y - (abs(left) > abs(met) ? left : met);
}
