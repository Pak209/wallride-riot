// What the courier sees in the intro: Magnus going up the Crown, the tower in
// Glassmile, with every mod there is on their skates. Nothing of it is played: it is
// a track of places by the clock, and says what a skater on it would be doing.
import { atan2, max, min, PI } from "../core/math.js";
// [seconds, x, y, z, what they do from here on]. The west side of the tower is two
// walls with a terrace between them, at 24 and at 52 metres (maps/spires.js).
// The lowest storey sticks out by half a metre.
const BASE = 73.55 - 0.5,
  WALL = 74.15 - 0.5,
  UPPER = 78.95 - 0.5;
const TRACK = [
  [0, 61, 0, 245, "ground"],
  [1.3, 71, 0, 219.5, "air"],
  [1.55, BASE, 2.2, 217.4, "wall"],
  [2.14, BASE, 10.2, 214.4, "wall"],
  [2.26, WALL, 12, 213.8, "wall"],
  [3, WALL, 22, 210, "air"],
  [3.35, 71.6, 26.5, 208.4, "dash"],
  [3.75, 74.5, 29.5, 207.4, "dash"],
  [4.1, UPPER, 31, 207, "wall"],
  [5.6, UPPER, 50.5, 213, "air"],
  [6.1, 78.2, 57, 214, "dash"],
  [6.55, 82, 62.5, 212.4, "air"],
  [7.05, 86, 59, 210.5, "ground"],
  [7.7, 86.3, 59, 210, "ground"],
  [11, 86.3, 59, 210, "ground"],
];
export const LONG = 10.2; // seconds of it
// The moments something is heard: a step off a wall, or a rocket.
export const CUES = [0, 1.55, 3, 3.35, 3.75, 4.1, 5.6, 6.1, 7.05];
const at = (t, k) => {
  let i = TRACK.length - 2;
  while (i && TRACK[i][0] > t) i--;
  const a = TRACK[i],
    b = TRACK[i + 1],
    long = b[0] - a[0],
    u = min(1, max(0, (t - a[0]) / long)),
    // Straight on a wall, and round through the air.
    slope = (j) => {
      const p = TRACK[max(0, j - 1)],
        q = TRACK[min(TRACK.length - 1, j + 1)];
      return ((q[k] - p[k]) / (q[0] - p[0])) * long;
    },
    free = a[4] === "air" || a[4] === "dash",
    line = b[k] - a[k],
    m = free ? slope(i) : line,
    n = free ? slope(i + 1) : line,
    v = u * u,
    w = v * u;
  return (
    (2 * w - 3 * v + 1) * a[k] +
    (w - 2 * v + u) * m +
    (3 * v - 2 * w) * b[k] +
    (w - v) * n
  );
};
export const placeAt = (t) => ({ x: at(t, 1), y: at(t, 2), z: at(t, 3) });
// Puts skater `a` where they are after `t` seconds.
export function lead(a, t) {
  const q = placeAt(t),
    p = placeAt(max(0, t - 0.02)),
    step = TRACK.findLast((s) => s[0] <= t) || TRACK[0],
    what = step[4],
    since = t - step[0];
  a.x = q.x;
  a.y = q.y;
  a.z = q.z;
  a.vx = (q.x - p.x) / 0.02;
  a.vy = (q.y - p.y) / 0.02;
  a.vz = (q.z - p.z) / 0.02;
  a.mode = what === "dash" ? "air" : what;
  a.speed = Math.hypot(a.vx, a.vz);
  a.airT = a.mode === "air" ? since : 0;
  a.jumping = a.mode === "air";
  a.boosting = t < 7;
  a.flip = what === "dash" ? max(0, 0.45 - since) : 0;
  a.turn = 0;
  if (a.mode === "wall") {
    a.wnx = -1;
    a.wnz = 0;
    a.vx = 0;
    a.wt = -a.vz;
    a.wallAge = since;
    a.wall = 1;
    a.wallTop = a.y + 9;
    a.yaw = a.vz > 0 ? 0 : PI;
  } else if (t > 7.7)
    // They stand on the edge and look down at the city, and at the courier.
    a.yaw += Math.atan2(Math.sin(-2.2 - a.yaw), Math.cos(-2.2 - a.yaw)) * 0.08;
  else if (a.speed > 1) a.yaw = atan2(a.vx, a.vz);
}
// Where the lens is: [from second, where it stands, what it looks at], the second and
// third as functions of the time and of the place `c` of who climbs.
const near = (c, x, y, z) => [c.x + x, c.y + y, c.z + z];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const SHOTS = [
  // Low in the plaza: somebody shoots past and straight up.
  [0, () => [66.5, 0.8, 226], (c) => near(c, 0, 0.8, 0)],
  // Up along the wall, just below the skates.
  [
    1.75,
    (c, k) => near(c, -3.4, -2.6 + k, 3.4),
    (c) => near(c, 0.2, 0.9, -0.4),
  ],
  // Beside them, over the city, off the wall and back on to it.
  [
    3.05,
    (c, k) => near(c, -3.8, 0.3 + k * 0.8, -4.2 + k * 1.5),
    (c) => near(c, 0.6, 0.8, 0),
  ],
  // The skates themselves.
  [
    4.35,
    (c, k) => near(c, -1.5 - k * 0.5, 0.1, -1.5),
    (c) => near(c, 0, 0.35, 0.1),
  ],
  // From out in the air: over the edge, and down on to the roof.
  [
    5.5,
    (c, k) => mix([66, 55, 221], [80, 59.8, 206], k ** 1.3),
    (c) => near(c, 0, 1, 0),
  ],
  // All that is on them, up to the face, and there they stand over the city.
  [
    7.5,
    (c, k) => mix([84.9, 59.35, 208.9], [84, 59.7, 207.7], k),
    (c, k) => near(c, 0, 0.3 + 0.9 * max(0, k * 1.6 - 0.6), 0),
  ],
  [
    9,
    (c, k) => mix([82.6, 59.5, 205.6], [80, 59.9, 202.6], k),
    (c) => near(c, 0, 1.5, 0),
  ],
];
export function lens(t) {
  let i = SHOTS.length - 1;
  while (i && SHOTS[i][0] > t) i--;
  const [from, eye, look] = SHOTS[i],
    to = SHOTS[i + 1]?.[0] ?? LONG,
    k = min(1, (t - from) / (to - from)),
    c = placeAt(t);
  return { eye: eye(c, k), at: look(c, k) };
}
