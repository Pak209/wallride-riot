// A body that nothing holds up any more: struck into the air, thrown, flat
// against a wall, on the floor, and knocked out. In the air the clips say only
// what trunk and limbs do; how the whole of it turns is `tumble` in
// reactions.js. As in hits.js the first key is written twice as big as it looks.
import { groundAt, collide } from "../core/world.js";
import { sin, cos, min, max, hypot, atan2 } from "../core/math.js";
import { ANIM, COMBAT } from "../core/config.js";
import { clip, pose, flipped, turned } from "./clip.js";

const two = (def) => {
    const c = clip(def);
    return [c, flipped(c)];
  },
  // And they no longer point where skating would have them: knees turn with them.
  LOOSE = { rPlant: 0, lPlant: 0, rToe: 0, lToe: 0, rEdge: 0, lEdge: 0 };

// ------------------------------------------------------------- knocked out
const F = ANIM.fall,
  SPOT = { x: 0, y: 0, z: 0 };
// The rules have let go of a skater who is knocked out, and these two move what
// is left. It is sent off as hard as it was hit: a tap drops it close by. And
// whoever struck it, `by`, comes after it as fast as he is: it has to be faster
// than that, or he would go right through it.
export function knocked(a, by) {
  const v = hypot(a.vx, a.vz);
  a.ko = F.lies;
  a.mode = "air";
  if (a.splat > 0 && a.stunMax === COMBAT.splatStun) {
    // By the wall that it has just hit: it stays at the foot of it.
    a.kvx = a.vx * 0.2;
    a.kvz = a.vz * 0.2;
    a.kvy = a.vy;
    return;
  }
  a.stun = a.stunMax = 1;
  const k = v > 0.5 ? max(1.1, 5 / v) : 10;
  a.kvx = k * (v > 0.5 ? a.vx : sin(a.koDir));
  a.kvz = k * (v > 0.5 ? a.vz : cos(a.koDir));
  a.kvy = a.vy < -6 ? a.vy : max(a.vy, min(8, 3 + 0.32 * k * v));
  if (!by || by === a) return;
  const x = a.x - by.x,
    z = a.z - by.z,
    d = hypot(x, z);
  // Online a guest sees the striker ahead of the game, past the body already:
  // away from him would be back against the blow.
  if (d < 0.1 || d > F.close || (v > 0.5 && x * a.vx + z * a.vz < 0)) return;
  const more =
    (max(0, by.vx * x + by.vz * z) - a.kvx * x - a.kvz * z) / d + F.flees;
  if (more <= 0) return;
  a.kvx += (more * x) / d;
  a.kvz += (more * z) / d;
}
// A body that flies, comes down with a bounce, slides as far as the ground lets
// it and stays there. It does not go through walls. `dt` is 0 while the picture
// is held still.
export function flung(a, dt) {
  a.flip = 0;
  if (!dt) return;
  a.kvy -= F.g * dt;
  SPOT.x = a.rx + a.kvx * dt;
  SPOT.y = a.ry;
  SPOT.z = a.rz + a.kvz * dt;
  const wall = collide(SPOT),
    into = a.kvx * wall.nx + a.kvz * wall.nz;
  if (wall.touch && into < -7 && a.mode === "air" && a.stunMax === 1) {
    // Flat against it. That is said the way the rules say it of the living: by
    // the length of the stun.
    a.stun = a.stunMax = COMBAT.splatStun;
    a.yaw = atan2(wall.nx, wall.nz);
    a.kvx = wall.nx * 0.3;
    a.kvz = wall.nz * 0.3;
    a.kvy = max(1.5, a.kvy * 0.3);
  } else if (wall.touch && into < 0) {
    // A little of what went into the wall comes back, and it drags along it.
    a.kvx = (a.kvx - into * wall.nx) * 0.6 - into * wall.nx * 0.2;
    a.kvz = (a.kvz - into * wall.nz) * 0.6 - into * wall.nz * 0.2;
  }
  a.rx = SPOT.x;
  a.rz = SPOT.z;
  a.ry += a.kvy * dt;
  const h = groundAt(a.rx, a.rz, a.ry + 0.1);
  // For motion.js it is down from here on, and nobody is half in the air.
  if (a.ry > h + (a.mode === "air" && a.kvy < 0 ? 0.05 : 0)) return;
  a.ry = h;
  // On the ground it is tilted like the ground.
  a.mode = "ground";
  if (a.kvy < -3) {
    a.kvy *= -0.2;
    a.kvx *= 0.62;
    a.kvz *= 0.62;
    return;
  }
  a.kvy = 0;
  const v = hypot(a.kvx, a.kvz),
    k = v > 0 ? max(0, v - F.rub * dt) / v : 0;
  a.kvx *= k;
  a.kvz *= k;
}

// The match is over and the rules stand still, but nobody freezes: the last blow
// is swung to its end, and whoever is left rolls out from where he was drawn.
export function rolled(a, dt) {
  if (!dt || (a.mode !== "ground" && a.mode !== "air")) return;
  const { move } = a;
  if (move && (a.mt += dt) > move.w + move.a + move.r) a.move = null;
  a.stun = max(0, a.stun - dt);
  a.down = max(0, a.down - dt);
  SPOT.x = a.rx + a.vx * dt;
  SPOT.y = a.ry;
  SPOT.z = a.rz + a.vz * dt;
  const wall = collide(SPOT),
    into = a.vx * wall.nx + a.vz * wall.nz;
  if (wall.touch && into < 0) {
    a.vx -= into * wall.nx;
    a.vz -= into * wall.nz;
  }
  a.rx = SPOT.x;
  a.rz = SPOT.z;
  a.vy -= F.g * dt;
  a.ry += a.vy * dt;
  const h = groundAt(a.rx, a.rz, a.ry + 0.3);
  // It goes down slopes with them, and off edges.
  if (a.ry > h + (a.mode === "ground" ? 0.25 : 0)) return void (a.mode = "air");
  a.ry = h;
  a.vy = 0;
  a.mode = "ground";
  const v = hypot(a.vx, a.vz),
    k = v > 0 ? max(0, v - (F.stops + F.brakes * v) * dt) / v : 0;
  a.vx *= k;
  a.vz *= k;
  a.speed = v * k;
}

// ------------------------------------------------------------- in the air
// Struck up from below: chin and chest first, bent like a bow, everything else
// still hangs. Then one arm floats up over the head and one stays behind, the
// legs go by one after the other, and all that while it turns over backwards.
export const LAUNCHED = two({
  keys: [
    {
      s: 0,
      high: 1,
      hips: [-16, 10, 0],
      chest: [-54, 26, -8],
      head: [-56, 26, -10],
      look: 0,
      ra: [-34, 26, 24, 0],
      la: [-46, 30, 16, 0],
      r: [-0.1, 0.12, 0.02],
      l: [-0.02, 0.12, 0.14],
      rPitch: 44,
      lPitch: 40,
      ...LOOSE,
    },
    {
      s: 0.05,
      hips: [-18, 10, 0],
      chest: [-50, 22, -8],
      head: [-46, 20, -8],
      ra: [-26, 24, 18, 0],
      la: [-44, 32, 20, 0],
      r: [-0.34, 0.14, 0.1],
      l: [-0.16, 0.12, 0.03],
    },
    {
      s: 0.15,
      hips: [-14, 6, 4],
      chest: [-34, 12, 4],
      head: [-34, 14, -4],
      ra: [34, 26, 34, 0],
      la: [-36, 36, 34, 0],
      r: [-0.44, 0.16, 0.26],
      l: [-0.1, 0.13, 0.05],
      rPitch: 38,
      lPitch: 34,
    },
    {
      s: 0.3,
      hips: [-8, -4, 6],
      chest: [-22, -12, 10],
      head: [-28, -8, 4],
      ra: [122, 18, 42, 0],
      la: [-14, 42, 58, 0],
      r: [-0.42, 0.18, 0.42],
      l: [0.2, 0.14, 0.12],
    },
    {
      s: 0.5,
      hips: [0, -8, 2],
      chest: [-10, -20, 4],
      head: [-24, -14, 6],
      ra: [166, 12, 30, 0],
      la: [28, 36, 86, 0],
      r: [-0.18, 0.2, 0.46],
      l: [0.48, 0.15, 0.42],
      rPitch: 28,
      lPitch: 14,
    },
    {
      s: 0.75,
      hips: [4, 4, -4],
      chest: [-6, 8, -8],
      head: [-16, 8, -4],
      ra: [140, 28, 24, 0],
      la: [84, 24, 64, 0],
      r: [0.16, 0.2, 0.3],
      l: [0.54, 0.18, 0.6],
    },
    {
      s: 1,
      hips: [-4, 0, 2],
      chest: [-16, -6, 4],
      head: [-14, -8, 4],
      ra: [112, 32, 34, 0],
      la: [128, 30, 30, 0],
      r: [-0.1, 0.2, 0.26],
      l: [0.3, 0.18, 0.38],
    },
  ],
});
// Sent off: folded round the blow, seat first, arms and legs left behind on the
// side it came from, one leg high; the shoulders go round with the blow, and
// one hand is out for the ground when it comes.
export const THROWN = two({
  keys: [
    {
      s: 0,
      high: 1,
      hips: [24, -14, 0],
      chest: [61, -34, 8],
      head: [30, -26, 10],
      look: 0,
      ra: [102, 10, 6, 0],
      la: [84, 34, 10, 0],
      r: [0.36, 0.14, 0.24],
      l: [0.7, 0.14, 0.52],
      rPitch: 8,
      lPitch: -8,
      ...LOOSE,
    },
    {
      s: 0.05,
      hips: [34, -16, 0],
      chest: [82, -34, 8],
      head: [20, -20, 8],
      ra: [114, 12, 4, 0],
      la: [98, 26, 8, 0],
      r: [0.46, 0.14, 0.3],
      l: [0.92, 0.12, 0.84],
    },
    {
      s: 0.13,
      hips: [24, -20, 4],
      chest: [62, -42, 14],
      head: [-6, -10, 8],
      ra: [112, 58, 14, 0],
      la: [112, 8, 14, 0],
      r: [0.34, 0.2, 0.2],
      l: [0.94, 0.12, 0.98],
      rPitch: 18,
      lPitch: 0,
    },
    {
      s: 0.22,
      hips: [10, -18, 6],
      chest: [30, -34, 14],
      head: [16, 0, 0],
      ra: [58, 86, 26, 0],
      la: [84, 20, 26, 0],
      r: [0.5, 0.24, 0.3],
      l: [0.84, 0.13, 0.84],
      rPitch: 24,
      lPitch: 8,
    },
    {
      s: 0.42,
      hips: [2, 4, -4],
      chest: [6, 10, -10],
      head: [-14, 14, -6],
      ra: [82, 66, 24, 0],
      la: [128, 34, 30, 0],
      r: [0.06, 0.22, 0.26],
      l: [0.56, 0.18, 0.46],
      rPitch: 32,
    },
    {
      s: 0.75,
      hips: [8, -4, 4],
      chest: [18, -10, 8],
      head: [-4, -10, 4],
      ra: [116, 40, 30, 0],
      la: [66, 74, 30, 0],
      r: [0.44, 0.2, 0.44],
      l: [0.16, 0.2, 0.24],
    },
  ],
});
// Struck high and sent off: the head goes round first, then shoulders and trunk
// with it, over backwards; the feet, which nobody has told, go on ahead, up and
// over it; one arm is flung across, one stays where it was.
export const WHIPPED = two({
  keys: [
    {
      s: 0,
      high: 1,
      hips: [-4, -14, 6],
      chest: [-26, -50, 16],
      head: [-34, -54, 18],
      look: 0,
      ra: [-16, 32, 50, 0],
      la: [66, 8, 54, 0],
      r: [-0.04, 0.13, 0.03],
      l: [0.16, 0.14, 0.12],
      rPitch: 26,
      lPitch: 0,
      ...LOOSE,
    },
    {
      s: 0.05,
      hips: [2, -22, 8],
      chest: [-36, -56, 18],
      head: [-42, -40, 14],
      ra: [-14, 44, 36, 0],
      la: [94, 2, 26, 0],
      r: [0.18, 0.14, 0.14],
      l: [0.44, 0.14, 0.4],
    },
    {
      s: 0.14,
      hips: [12, -28, 4],
      chest: [-22, -48, 10],
      head: [-18, -10, 0],
      ra: [8, 70, 30, 0],
      la: [120, 10, 14, 0],
      r: [0.42, 0.16, 0.44],
      l: [0.68, 0.14, 0.88],
      rPitch: 14,
      lPitch: -8,
    },
    {
      s: 0.26,
      hips: [8, -14, 0],
      chest: [-12, -22, 4],
      head: [8, 6, -4],
      ra: [60, 56, 40, 0],
      la: [152, 18, 20, 0],
      r: [0.3, 0.19, 0.42],
      l: [0.6, 0.17, 0.86],
    },
    {
      s: 0.46,
      hips: [-2, 0, -4],
      chest: [-16, 6, -8],
      head: [-18, 12, -6],
      ra: [124, 26, 44, 0],
      la: [112, 42, 24, 0],
      r: [-0.12, 0.2, 0.34],
      l: [0.42, 0.18, 0.48],
      rPitch: 30,
      lPitch: 10,
    },
    {
      s: 0.8,
      hips: [4, -4, 4],
      chest: [6, -10, 6],
      head: [-6, -10, 4],
      ra: [150, 24, 26, 0],
      la: [60, 40, 50, 0],
      r: [0.36, 0.2, 0.42],
      l: [0.1, 0.2, 0.24],
    },
  ],
});
// Hit again while it is up there: it shuts like a knife round it, hands and feet
// ahead, and springs open behind it.
export const FOLDED = two({
  keys: [
    {
      s: 0,
      high: 1,
      hips: [36, -12, 0],
      chest: [98, -28, 10],
      head: [44, -10, 6],
      look: 0,
      ra: [98, -4, 10, 0],
      la: [70, 12, 48, 0],
      r: [0.56, 0.12, 0.5],
      l: [0.74, 0.13, 0.7],
      rPitch: 6,
      lPitch: -4,
      ...LOOSE,
    },
    {
      s: 0.06,
      hips: [36, -12, 0],
      chest: [92, -26, 10],
      head: [32, -6, 4],
      ra: [110, 0, 4, 0],
      la: [92, 8, 18, 0],
      r: [0.58, 0.13, 0.56],
      l: [0.84, 0.13, 0.84],
    },
    {
      s: 0.16,
      hips: [14, -4, 4],
      chest: [38, -4, 10],
      head: [-6, 4, 2],
      ra: [136, 12, 10, 0],
      la: [106, 26, 16, 0],
      r: [0.28, 0.16, 0.28],
      l: [0.62, 0.14, 0.56],
      rPitch: 20,
      lPitch: 8,
    },
    {
      s: 0.29,
      hips: [-14, 6, 2],
      chest: [-28, 14, -2],
      head: [-34, 14, -6],
      ra: [160, 22, 16, 0],
      la: [44, 48, 34, 0],
      r: [-0.28, 0.19, 0.16],
      l: [0.1, 0.15, 0.1],
      rPitch: 38,
      lPitch: 30,
    },
    {
      s: 0.46,
      hips: [-14, 4, 0],
      chest: [-32, 10, -6],
      head: [-26, 10, -6],
      ra: [128, 32, 44, 0],
      la: [-6, 40, 54, 0],
      r: [-0.44, 0.2, 0.36],
      l: [0, 0.16, 0.08],
    },
    {
      s: 0.75,
      hips: [-2, -4, 4],
      chest: [-10, -12, 8],
      head: [-12, -10, 6],
      ra: [152, 22, 30, 0],
      la: [66, 32, 66, 0],
      r: [0, 0.2, 0.34],
      l: [0.42, 0.17, 0.4],
      rPitch: 24,
      lPitch: 18,
    },
  ],
});
// Struck down out of the air: head and one shoulder are driven down first and
// the back is round, then the trunk is gone and arms and legs stream after it.
export const SPIKED = two({
  keys: [
    {
      s: 0,
      high: 1,
      hips: [28, 10, 0],
      chest: [86, 28, -34],
      head: [58, 18, -26],
      look: 0,
      ra: [106, 8, 10, 0],
      la: [84, 26, 34, 0],
      r: [0.52, 0.15, 0.54],
      l: [0.7, 0.15, 0.8],
      rPitch: 10,
      lPitch: 0,
      ...LOOSE,
    },
    {
      s: 0.07,
      hips: [20, 8, 0],
      chest: [62, 22, -26],
      head: [54, 12, -14],
      ra: [116, 16, 4, 0],
      la: [100, 34, 6, 0],
      r: [0.56, 0.16, 0.7],
      l: [0.72, 0.16, 0.96],
    },
    {
      s: 0.2,
      hips: [8, 0, 0],
      chest: [20, 4, 0],
      head: [34, 0, 0],
      ra: [100, 34, 14, 0],
      la: [90, 50, 14, 0],
      r: [0.6, 0.18, 0.62],
      l: [0.76, 0.17, 0.86],
    },
  ],
});
// Struck from behind: the hips are driven ahead, and everything else is left
// behind them, the back bent like a bow. Then the head is whipped back, arms and
// legs fly open and trail after it, and one hand after the other comes over for
// the ground.
export const BOWED = two({
  keys: [
    {
      s: 0,
      high: 1,
      hips: [-38, 10, 0],
      chest: [-84, 22, -8],
      head: [-34, -8, 8],
      look: 0,
      ra: [-50, 62, 44, 0],
      la: [-40, 84, 50, 0],
      r: [-0.26, 0.14, 0.05],
      l: [-0.36, 0.15, 0.3],
      rPitch: 44,
      lPitch: 40,
      ...LOOSE,
    },
    {
      s: 0.05,
      hips: [-34, 8, 0],
      chest: [-64, 16, -8],
      head: [-62, -8, 6],
      ra: [-48, 84, 22, 0],
      la: [-44, 92, 26, 0],
      r: [-0.48, 0.16, 0.2],
      l: [-0.54, 0.18, 0.5],
    },
    {
      s: 0.13,
      hips: [-28, 0, 0],
      chest: [-58, 0, 4],
      head: [-50, 0, 0],
      ra: [16, 104, 14, 0],
      la: [-40, 92, 14, 0],
      r: [-0.6, 0.2, 0.36],
      l: [-0.52, 0.22, 0.56],
    },
    {
      s: 0.26,
      hips: [-16, -8, 0],
      chest: [-40, -14, 6],
      head: [-40, 4, 0],
      ra: [146, 34, 14, 0],
      la: [54, 86, 26, 0],
      r: [-0.52, 0.2, 0.4],
      l: [-0.42, 0.2, 0.28],
    },
    {
      s: 0.6,
      hips: [6, 4, 0],
      chest: [16, 8, 4],
      head: [-20, 0, 0],
      ra: [110, 50, 24, 0],
      la: [132, 36, 20, 0],
      r: [-0.3, 0.2, 0.4],
      l: [-0.14, 0.18, 0.2],
    },
  ],
});
// Struck from its left: it folds sideways round that, and is spun about, until
// it flies on belly first, hands ahead of it.
export const SPUN = two({
  keys: [
    {
      s: 0,
      high: 1,
      hips: [0, -4, 14],
      chest: [12, -14, -40],
      head: [0, -30, -26],
      look: 0,
      ra: [50, 0, 50, 0],
      la: [14, 116, 10, 0],
      r: [0.06, -0.1, 0.06],
      l: [-0.02, 0.5, 0.2],
      rPitch: 20,
      lPitch: 20,
      ...LOOSE,
    },
    {
      s: 0.05,
      hips: [0, -10, 16],
      chest: [14, -24, -42],
      head: [-4, -36, -20],
      ra: [66, 10, 40, 0],
      la: [20, 112, 8, 0],
      r: [0.04, -0.2, 0.14],
      l: [-0.06, 0.62, 0.34],
    },
    {
      s: 0.14,
      hips: [-10, -14, 4],
      chest: [-12, -34, -14],
      head: [-26, -16, 0],
      ra: [96, 56, 24, 0],
      la: [-10, 96, 20, 0],
      r: [-0.4, 0.12, 0.24],
      l: [-0.3, 0.34, 0.42],
      rPitch: 36,
      lPitch: 36,
    },
    {
      s: 0.26,
      hips: [-4, -6, 0],
      chest: [-10, -10, 0],
      head: [-30, 0, 0],
      ra: [140, 26, 18, 0],
      la: [112, 50, 30, 0],
      r: [-0.46, 0.18, 0.28],
      l: [-0.48, 0.2, 0.44],
    },
  ],
});
// Its feet are taken away to its right. The skate that is hit goes first, across
// the other, which is taken along a moment later; the hips drop and tip, and the
// trunk, which was still upright, falls to the left over nothing. The arms, which
// have only just heard of it, go up and out.
export const SWEPT = two({
  keys: [
    {
      s: 0,
      high: 0.9,
      hips: [2, -8, -40],
      chest: [10, 6, 4],
      head: [6, 0, 14],
      look: 0.3,
      ra: [30, 44, 46, 0],
      la: [26, 52, 44, 0],
      r: [0.02, 0.2, 0.02],
      l: [0.16, -0.72, 0.26],
      rPitch: 6,
      lPitch: 10,
      ...LOOSE,
    },
    {
      s: 0.045,
      hips: [4, -10, -50],
      chest: [12, 6, -14],
      head: [6, 0, 22],
      ra: [48, 74, 34, 0],
      la: [28, 84, 26, 0],
      r: [0.1, 0.52, 0.16],
      l: [0.2, -0.74, 0.5],
    },
    {
      s: 0.1,
      hips: [6, -10, -54],
      chest: [16, 6, -42],
      head: [8, 0, 10],
      ra: [70, 104, 16, 0],
      la: [32, 122, 10, 0],
      r: [0.18, 0.78, 0.54],
      l: [0.2, -0.6, 0.62],
    },
    {
      s: 0.2,
      hips: [10, -4, -26],
      chest: [20, 8, -34],
      head: [8, 6, -4],
      look: 0,
      ra: [104, 78, 14, 0],
      la: [36, 108, 22, 0],
      r: [0.3, 0.54, 0.66],
      l: [0.28, -0.2, 0.58],
    },
    {
      s: 0.38,
      hips: [8, 0, 0],
      chest: [18, 4, -8],
      head: [10, 0, 0],
      ra: [92, 66, 34, 0],
      la: [44, 88, 30, 0],
      r: [0.5, 0.2, 0.4],
      l: [0.34, 0.2, 0.62],
    },
  ],
});
// Nobody falls like anybody else. On top of all that Kiri pulls herself together
// like a cat; Bo is too stiff for it, arms and legs stand off; Juno stays long
// and closed; and Vale comes apart.
export const MANNER = [
  pose({
    hips: [6, 0, 0],
    chest: [14, 0, 0],
    head: [10, 0, 0],
    ra: [16, -8, 36],
    la: [12, -10, 34],
    rFwd: 0.1,
    lFwd: 0.06,
    rOut: -0.02,
    lOut: -0.02,
    rUp: 0.15,
    lUp: 0.12,
  }),
  pose({
    chest: [-12, 0, 0],
    head: [-8, 0, 0],
    ra: [-8, 22, -8],
    la: [-6, 24, -8],
    rFwd: -0.02,
    lFwd: -0.1,
    rOut: 0.09,
    lOut: 0.1,
    rUp: -0.12,
    lUp: -0.18,
  }),
  pose({
    chest: [-4, 12, 0],
    head: [8, 0, 0],
    ra: [18, -18, 24],
    la: [-26, -16, 30],
    rFwd: -0.08,
    lFwd: -0.12,
    rOut: -0.06,
    lOut: -0.06,
    rUp: -0.12,
    lUp: -0.16,
    rPitch: 18,
    lPitch: 18,
  }),
  pose({
    chest: [-10, -12, 14],
    head: [-16, 16, 12],
    ra: [38, 10, -14],
    la: [-28, 28, -12],
    rFwd: -0.22,
    lFwd: 0.14,
    rOut: 0.05,
    lOut: 0.05,
    rUp: 0.06,
    lUp: 0.1,
  }),
].map((p) => [p, turned(p)]);
// Awake, it looks for the ground: with both hands, or it tucks its chin and has
// an arm out to beat on it.
export const MEETS_FRONT = pose({
  hips: [8, 0, 0],
  chest: [22, 6, -4],
  head: [-36, 0, 0],
  look: 0,
  ra: [104, 24, 30, 0],
  la: [92, 32, 54, 0],
  r: [-0.44, 0.17, 0.34],
  l: [-0.3, 0.18, 0.2],
  rPitch: 40,
  lPitch: 40,
});
// An arm that hangs down when the belly arrives would hold the whole body up:
// by then the elbows are bent and out, or, if nobody bends them, swept aside.
export const ON_HANDS = pose({
  head: [-42, 0, 0],
  ra: [4, 46, 98, 0],
  la: [16, 52, 86, 0],
});
export const SPRAWLED = pose({
  chest: [-14, 0, 0],
  head: [-20, 24, 0],
  ra: [164, 34, 26, 0],
  la: [10, 74, 64, 0],
  r: [-0.52, 0.2, 0.46],
  l: [-0.36, 0.2, 0.24],
  rPitch: 40,
  lPitch: 40,
});
export const SPREAD = pose({
  chest: [10, 0, 0],
  head: [26, 14, 0],
  ra: [36, 66, 30, 0],
  la: [128, 40, 26, 0],
  r: [0.34, 0.22, 0.24],
  l: [0.52, 0.2, 0.42],
  rPitch: 16,
  lPitch: 10,
});
export const MEETS_BACK = pose({
  hips: [8, 0, 0],
  chest: [26, -8, 6],
  head: [34, 0, 0],
  look: 0,
  ra: [16, 66, 24, 0],
  la: [72, 26, 40, 0],
  r: [0.4, 0.2, 0.3],
  l: [0.62, 0.16, 0.56],
  rPitch: 10,
  lPitch: 0,
});
// Out cold in the air: nothing holds anything.
export const LIMP = pose({
  hips: [-4, 0, 6],
  chest: [-22, 10, 12],
  head: [-30, 24, 14],
  look: 0,
  ra: [96, 58, 24, 0],
  la: [128, 30, 18, 0],
  r: [-0.26, 0.21, 0.2],
  l: [0.3, 0.17, 0.26],
  rPitch: 34,
  lPitch: 26,
  ...LOOSE,
});

// How everything ends that was on the floor: low, on both skates, ready to rise.
const UP = {
  P: [-0.05, 0, -0.38],
  hips: [18, -12, 0],
  chest: [42, -10, 0],
  head: [-4, 0, 0],
  look: 1,
  lean: 0.4,
  rhw: 0,
  lhw: 0,
  ra: [28, 26, 80, -10],
  la: [16, 28, 104, 10],
  r: [-0.34, 0.16],
  l: [0.2, 0.14],
  rPitch: 24,
  lPitch: 0,
  rKnee: 0,
  lKnee: 0,
  rLoad: 0.45,
  lLoad: 0.55,
};
const FLOOR = { look: 0, lean: 0, loose: 0.6, ...LOOSE };

// ------------------------------------------------------------- a wall
// Flat against it: the seat is on it already, then back, arms and head slap on,
// one arm up, one down; it sticks there; the head falls forward, the arms drag
// down along the wall, and it ends as a heap at the foot of it. The clips are in
// the frame of the wall: it is 0.45 behind the middle, the back of the hips 0.27.
// How high it hangs is worked out in reactions.js.
export const SPLAT = two({
  keys: [
    {
      s: 0,
      bal: 0,
      lean: 0,
      chest: [3, 10, -13],
      head: [5, 52, -20],
      look: 0,
      loose: 0.5,
      ra: [-14, 138, 34, 40],
      la: [-12, 70, 56, 60],
    },
    {
      s: 0.06,
      chest: [4, 8, -11],
      head: [6, 44, -17],
      ra: [-12, 128, 28, 40],
      la: [-10, 60, 46, 60],
    },
    {
      s: 0.15,
      chest: [5, 6, -7],
      head: [12, 28, -8],
      ra: [-10, 104, 34, 40],
      la: [-8, 46, 38, 50],
    },
    {
      s: 0.25,
      chest: [10, 2, 3],
      head: [40, 10, 8],
      ra: [-2, 60, 36, 30],
      la: [6, 30, 34, 20],
    },
    {
      s: 0.36,
      chest: [18, 0, 9],
      head: [50, 2, 12],
      ra: [8, 30, 22, 0],
      la: [20, 24, 26, 0],
    },
    { s: 0.5, chest: [14, 0, 8], head: [42, 0, 11] },
    { s: 0.95, chest: [20, 0, 13], head: [50, -6, 16] },
  ],
});
// Hips and legs go by how high up it is: `s` is 0 where the legs can hang, 1
// where they are folded, 2 with the seat on the floor.
export const HUNG = two({
  keys: [
    {
      s: 0,
      P: [-0.25, 0, -0.1],
      hips: [-1, 5, -5],
      ...LOOSE,
      rhw: 0,
      lhw: 0,
      r: [-0.2, 0.28, 0.05],
      l: [0.08, 0.25, 0.34],
      rPitch: 30,
      lPitch: 18,
      rToe: 24,
      lToe: 20,
    },
    {
      s: 1,
      P: [-0.25, 0, -0.5],
      hips: [-5, 5, -5],
      rhw: 0,
      lhw: 0,
      r: [0.2, 0.26, 0.08],
      l: [0.34, 0.2, 0.34],
      rPitch: 14,
      lPitch: 4,
    },
    {
      s: 2,
      P: [-0.14, 0, -0.85],
      hips: [-26, 0, 3],
      // One hand on the floor beside it, one in its lap.
      rh: [-0.02, 0.46, 0.05],
      lh: [0.2, 0.2, 0.3],
      lhw: 0.8,
      r: [0.68, 0.32, 0.06],
      l: [0.42, 0.24, 0.05],
      rPitch: -8,
      lPitch: 0,
      rToe: 36,
      lToe: 10,
    },
  ],
});
// The same with the front of it: a cheek and both hands on the wall, which is
// ahead now, and down on its knees.
export const FACED = two({
  keys: [
    {
      s: 0,
      bal: 0,
      lean: 0,
      chest: [-4, 6, -12],
      head: [-14, 74, -8],
      look: 0,
      loose: 0.5,
      // How high over its hips the hands are. They hold on to the wall.
      rh: [0.35, 0.42, 0.86],
      lh: [0.37, 0.6, 0.34],
      ra: [172, 38, 26, 0],
      la: [56, 96, 40, 0],
    },
    {
      s: 0.06,
      chest: [0, 5, -10],
      head: [-4, 72, -4],
      rh: [0.36, 0.42, 0.9],
      lh: [0.38, 0.58, 0.36],
      ra: [160, 40, 34, 0],
      la: [58, 88, 48, 0],
    },
    {
      s: 0.16,
      chest: [-3, 4, -5],
      head: [4, 60, 4],
      rh: [0.36, 0.38, 0.97],
      lh: [0.38, 0.52, 0.5],
      ra: [148, 34, 30, 0],
      la: [70, 70, 50, 0],
    },
    {
      s: 0.28,
      chest: [8, 0, 3],
      head: [16, 40, 8],
      rh: [0.36, 0.28, 0.98],
      lh: [0.38, 0.4, 0.7],
      ra: [140, 26, 26, 0],
      la: [96, 40, 50, 0],
    },
    {
      s: 0.42,
      chest: [16, 0, 6],
      head: [22, 34, 10],
      rh: [0.36, 0.26, 0.78],
      lh: [0.38, 0.34, 0.5],
      ra: [104, 24, 40, 0],
      la: [72, 26, 60, 0],
    },
    {
      s: 0.95,
      chest: [22, 0, 10],
      head: [26, 40, 12],
      rh: [0.36, 0.24, 0.42],
      lh: [0.37, 0.28, 0.26],
      ra: [56, 24, 60, 0],
      la: [40, 26, 60, 0],
    },
  ],
});
// `s` is 0 where the legs can hang, 1 where they are folded, knees apart, 2
// where it kneels.
export const KNEELS = two({
  keys: [
    {
      s: 0,
      P: [0.28, 0, -0.1],
      hips: [-6, 4, -4],
      ...LOOSE,
      r: [0.16, 0.24, 0.04],
      l: [0.02, 0.32, 0.36],
      rPitch: 34,
      lPitch: 40,
      rKnee: 16,
      lKnee: 60,
    },
    {
      s: 1,
      P: [0.27, 0, -0.42],
      hips: [-4, 4, -4],
      r: [-0.06, 0.28, 0.1],
      l: [-0.1, 0.32, 0.36],
      rPitch: 46,
      lPitch: 50,
      rKnee: 44,
      lKnee: 60,
    },
    {
      s: 2,
      P: [0.1, 0, -0.66],
      hips: [10, 0, 2],
      r: [-0.3, 0.2, 0.09],
      l: [-0.34, 0.24, 0.09],
      rPitch: 66,
      lPitch: 66,
      rKnee: 10,
      lKnee: 14,
    },
  ],
});
// It hangs too high to get to the floor like that: it falls off, face first.
export const PEELS = pose({
  hips: [22, 0, 0],
  chest: [58, 6, 6],
  head: [26, 0, 0],
  rhw: 0,
  lhw: 0,
  ra: [58, 34, 20, 0],
  la: [72, 26, 16, 0],
  r: [-0.24, 0.2, 0.06],
  l: [-0.04, 0.2, 0.16],
  rPitch: 34,
  lPitch: 28,
});
// Out of the heap: a hand on the floor, a skate pulled in, and off the wall.
export const SLUMP = two({
  keys: [
    {
      s: 0,
      P: [-0.14, 0, -0.85],
      hips: [-26, 0, 3],
      chest: [18, 0, 9],
      head: [50, 2, 12],
      bal: 0,
      ...FLOOR,
      rh: [-0.02, 0.46, 0.05],
      lh: [0.2, 0.2, 0.3],
      lhw: 0.8,
      ra: [8, 30, 22, 0],
      la: [20, 24, 26, 0],
      r: [0.68, 0.32, 0.06],
      l: [0.42, 0.24, 0.05],
      rPitch: -8,
      lPitch: 0,
      rToe: 36,
      lToe: 10,
    },
    {
      s: 0.13,
      P: [-0.12, 0.02, -0.84],
      hips: [-16, -2, 0],
      chest: [26, -8, 4],
      head: [34, 12, 4],
      rh: [-0.12, 0.46, 0.05],
      lhw: 0,
      ra: [-16, 34, 24, 0],
      la: [34, 24, 50, 0],
      r: [0.5, 0.24, 0.05],
      // It carries him when he is up on it, not before.
      l: [0.28, 0.18, 0.01],
      lPlant: 0,
      rToe: 20,
      lToe: 0,
    },
    {
      s: 0.25,
      P: [0.02, 0.04, -0.62],
      hips: [26, -14, 4],
      chest: [58, -18, 8],
      head: [0, 8, 0],
      look: 0.4,
      rh: [0, 0.44, 0.05],
      ra: [6, 34, 16, 0],
      la: [62, 22, 40, 0],
      r: [0.02, 0.2, 0.07],
      l: [0.26, 0.16],
      rPitch: 30,
      lPlant: 1,
      lLoad: 0.8,
      rLoad: 0.2,
    },
    { s: 0.42, ...UP },
  ],
});

// Up from its knees, pushed off the wall with both hands, and round.
export const TURNS = two({
  keys: [
    {
      s: 0,
      P: [0.1, 0, -0.66],
      hips: [10, 0, 2],
      chest: [16, 0, 6],
      head: [22, 34, 10],
      bal: 0,
      ...FLOOR,
      rh: [0.36, 0.27, 1.2],
      lh: [0.38, 0.36, 0.98],
      ra: [104, 24, 40, 0],
      la: [80, 26, 60, 0],
      r: [-0.3, 0.2, 0.09],
      l: [-0.34, 0.24, 0.09],
      rPitch: 66,
      lPitch: 66,
    },
    {
      s: 0.12,
      P: [0.06, 0, -0.62],
      hips: [14, 6, 0],
      chest: [22, 14, 0],
      head: [6, 30, 0],
      rh: [0.31, 0.2, 1.04],
      lh: [0.38, 0.3, 0.94],
      ra: [88, 16, 60, 0],
      la: [84, 16, 64, 0],
    },
    // Off it goes, and they let go of the wall.
    { s: 0.17, rhw: 0, lhw: 0, ra: [54, 4, 110, 0], la: [64, 26, 40, 0] },
    {
      s: 0.26,
      P: [0, 0.04, -0.52],
      hips: [18, 6, 4],
      chest: [40, 20, 6],
      head: [-4, 26, 0],
      look: 0.5,
      ra: [40, 8, 100, 0],
      la: [10, 44, 40, 0],
      r: [-0.2, 0.2, 0.08],
      l: [0.16, 0.2],
      rPitch: 50,
      lPitch: 0,
      lPlant: 1,
      lLoad: 0.8,
      rLoad: 0.2,
    },
    { s: 0.42, ...UP },
  ],
});
// ------------------------------------------------------------- on the floor
// All of it takes 0.42 seconds. While it lies there `flip` turns pelvis, chest
// and head, but not the places of skates and hips: those are written for each
// moment of a roll.
// Over backwards: seat, back, and with the speed it still has over the right
// shoulder, legs overhead and down behind it, hands push, and it stands on its
// skates, rolling on, one hand on the ground.
export const ROLL_BACK = two({
  keys: [
    {
      s: 0,
      flip: 0,
      P: [-0.04, 0, -0.84],
      hips: [-76, -4, 0],
      chest: [-44, -6, 4],
      head: [34, 0, 0],
      ...FLOOR,
      ra: [30, 84, 22, 0],
      la: [76, 30, 26, 0],
      r: [0.46, 0.2, 0.36],
      l: [0.72, 0.16, 0.74],
      rPitch: 0,
      lPitch: 0,
    },
    {
      s: 0.05,
      flip: -14,
      P: [0, 0, -0.95],
      hips: [-84, -6, 4],
      chest: [-58, -14, 6],
      head: [32, 0, -10],
      ra: [4, 78, 10, 0],
      la: [66, 44, 30, 0],
      r: [0.5, 0.2, 0.62],
      l: [0.42, 0.16, 1.06],
    },
    {
      s: 0.115,
      flip: -90,
      P: [0.02, 0.02, -0.72],
      hips: [-62, -14, 4],
      chest: [-4, -24, -8],
      head: [44, 0, -20],
      ra: [14, 80, 30, 0],
      la: [10, 78, 24, 0],
      r: [0.16, 0.18, 1.14],
      l: [0, 0.2, 1.36],
    },
    {
      s: 0.18,
      flip: -190,
      P: [-0.04, 0.02, -0.42],
      hips: [-20, -14, -4],
      chest: [40, -18, -24],
      head: [42, 0, -22],
      ra: [128, 34, 124, 0],
      la: [120, 40, 126, 0],
      r: [-0.66, 0.15, 0.9],
      l: [-0.5, 0.22, 1.12],
    },
    {
      s: 0.245,
      flip: -286,
      P: [-0.2, 0, -0.44],
      hips: [6, -8, 0],
      chest: [30, -8, 2],
      head: [16, 0, 0],
      ra: [138, 28, 84, 0],
      la: [132, 34, 80, 0],
      r: [-0.82, 0.16, 0.2],
      l: [-0.78, 0.2, 0.52],
      rPitch: 20,
      lPitch: 20,
    },
    {
      s: 0.31,
      flip: -346,
      P: [-0.36, 0, -0.52],
      hips: [14, -10, 0],
      chest: [48, -10, 4],
      head: [-10, 0, 0],
      look: 0.6,
      ra: [84, 30, 20, 0],
      la: [96, 40, 30, 0],
      r: [-0.72, 0.17],
      l: [-0.5, 0.2, 0.17],
      rToe: 28,
      rPitch: 34,
      lPitch: 14,
      rLoad: 1,
      lLoad: 0,
    },
    { s: 0.342, l: [-0.2, 0.19, 0.13] },
    {
      s: 0.37,
      flip: -360,
      P: [-0.24, 0, -0.5],
      hips: [18, -14, 0],
      chest: [56, -16, 8],
      head: [-14, 0, 0],
      look: 1,
      ra: [70, 24, 16, 0],
      la: [-10, 60, 50, 0],
      r: [-0.56, 0.17],
      l: [-0.02, 0.18],
      rPitch: 30,
      lPitch: 0,
      rLoad: 0.5,
      lLoad: 0.5,
    },
    { s: 0.42, flip: -360, ...UP },
  ],
});
// Down flat, like a sack: pelvis, then back, arms and head, a bounce, the legs
// last. It slides, rolls over on the right elbow, gets a hand and a skate under
// itself and pushes up, the other hand on its knee.
export const SLAM = two({
  keys: [
    {
      s: 0,
      P: [-0.04, 0, -0.84],
      hips: [-72, 6, 4],
      chest: [-42, 8, 4],
      head: [30, 0, 0],
      ...FLOOR,
      lhw: 0,
      ra: [56, 54, 24, 0],
      la: [84, 56, 24, 0],
      r: [0.62, 0.16, 0.56],
      l: [0.5, 0.2, 0.42],
      rPitch: 0,
      lPitch: 4,
    },
    {
      s: 0.045,
      P: [0, 0, -0.95],
      hips: [-88, 8, 0],
      chest: [-92, 10, 0],
      head: [-26, 8, 0],
      ra: [-8, 78, 12, 0],
      la: [6, 88, 10, 0],
      r: [0.7, 0.16, 0.6],
      l: [0.7, 0.22, 0.3],
    },
    {
      s: 0.11,
      P: [0, 0, -0.82],
      hips: [-74, 10, 0],
      chest: [-66, 14, 0],
      head: [26, 10, 0],
      ra: [22, 62, 34, 0],
      la: [34, 70, 36, 0],
      r: [0.92, 0.18, 0.26],
      l: [0.74, 0.24, 0.08],
    },
    {
      s: 0.18,
      P: [0, 0, -0.9],
      hips: [-76, -10, 10],
      chest: [-66, -14, 10],
      head: [16, 6, 0],
      lh: [0.12, 0.14, 0.76],
      lhw: 0,
      ra: [-14, 62, 60, 0],
      la: [30, 40, 60, 0],
      r: [0.8, 0.14, 0.12],
      l: [0.5, 0.24, 0.05],
      lKnee: 10,
    },
    {
      s: 0.26,
      P: [0, 0, -0.8],
      hips: [-30, -34, 26],
      chest: [6, -44, 28],
      head: [8, 10, 0],
      rh: [0.08, 0.52, 0.06],
      lh: [0.31, 0.03, 0.72],
      lhw: 1,
      ra: [30, 46, 50, -20],
      la: [44, 20, 70, 0],
      r: [0.4, 0.02, 0.1],
      l: [0.38, 0.22],
      rKnee: 46,
      lLoad: 1,
      rLoad: 0,
    },
    // Round to the side with that knee, the skate goes through under him.
    { s: 0.3, r: [-0.08, 0.04, 0.14], rKnee: 64 },
    {
      s: 0.34,
      P: [-0.05, 0.02, -0.56],
      hips: [22, -18, 8],
      chest: [52, -18, 8],
      head: [-6, 0, 0],
      look: 0.6,
      rh: [0.32, 0.32, 0.06],
      lh: [0.38, 0.13, 0.7],
      ra: [66, 20, 8, -20],
      la: [30, 26, 96, 0],
      r: [-0.46, 0.16, 0.13],
      l: [0.22, 0.17],
      rPitch: 44,
      rKnee: 14,
      lLoad: 0.75,
      rLoad: 0.25,
    },
    { s: 0.42, ...UP },
  ],
});
// On its front: hands, then chest and belly, legs last; it slides, draws its
// hands in, pushes up and pulls a skate through.
export const FRONT = two({
  keys: [
    {
      s: 0,
      P: [0.02, 0, -0.8],
      hips: [78, 0, 0],
      chest: [76, 0, 0],
      head: [-42, 0, 0],
      ...FLOOR,
      rh: [0.7, 0.32, 0.05],
      lh: [0.76, 0.36, 0.05],
      // The hands take the ground, and the elbows give way out and up.
      ra: [46, 56, 90, 0],
      la: [52, 58, 80, 0],
      r: [-0.7, 0.17, 0.56],
      l: [-0.62, 0.18, 0.76],
      rPitch: 48,
      lPitch: 48,
    },
    {
      s: 0.05,
      P: [0, 0, -0.94],
      hips: [88, 0, 0],
      chest: [90, 0, 0],
      head: [-14, 30, 0],
      rh: [0.68, 0.38, 0.04],
      lh: [0.76, 0.38, 0.04],
      ra: [18, 72, 112, 0],
      la: [24, 72, 106, 0],
      r: [-0.84, 0.17, 0.5],
      l: [-0.78, 0.16, 0.62],
    },
    {
      s: 0.115,
      P: [0, 0, -0.89],
      hips: [79, 0, 0],
      chest: [80, 0, 0],
      head: [-24, 20, 0],
      r: [-0.98, 0.18, 0.14],
      l: [-0.94, 0.17, 0.24],
    },
    {
      s: 0.18,
      P: [0, 0, -0.91],
      hips: [84, 0, 0],
      chest: [76, 0, 0],
      head: [-34, 0, 0],
      rh: [0.46, 0.32, 0.04],
      lh: [0.48, 0.32, 0.04],
      ra: [30, 58, 112, 0],
      la: [32, 58, 112, 0],
      r: [-0.96, 0.18, 0.09],
      l: [-0.96, 0.17, 0.09],
    },
    {
      s: 0.26,
      P: [-0.08, 0, -0.74],
      hips: [74, -6, 0],
      chest: [48, -8, 0],
      head: [-30, 0, 0],
      look: 0.4,
      rh: [0.46, 0.28, 0.04],
      lh: [0.46, 0.3, 0.04],
      ra: [84, 22, 24, 0],
      la: [84, 24, 24, 0],
      r: [-0.9, 0.17, 0.08],
      l: [-0.42, 0.22, 0.16],
      lPitch: 30,
      lKnee: 24,
    },
    {
      s: 0.34,
      P: [-0.08, 0, -0.52],
      hips: [38, -12, 0],
      chest: [54, -12, 4],
      head: [-20, 0, 0],
      look: 0.8,
      rh: [0.42, 0.28, 0.05],
      lhw: 0,
      ra: [72, 18, 12, 0],
      la: [34, 30, 70, 0],
      r: [-0.66, 0.15, 0.03],
      l: [0.16, 0.17],
      lPitch: 0,
      lKnee: 6,
      rPitch: 40,
      lLoad: 0.85,
      rLoad: 0.15,
    },
    { s: 0.42, ...UP },
  ],
});
// Headlong with speed: hands, shoulder, over the back and up again.
export const ROLL_ON = two({
  keys: [
    {
      s: 0,
      flip: 0,
      P: [0, 0, -0.74],
      hips: [66, 0, 0],
      chest: [78, 6, -6],
      head: [36, 0, 0],
      ...FLOOR,
      ra: [146, 22, 34, 0],
      la: [120, 30, 60, 0],
      r: [-0.62, 0.16, 0.74],
      l: [-0.74, 0.18, 0.52],
      rPitch: 40,
      lPitch: 40,
    },
    {
      s: 0.06,
      flip: 66,
      P: [0.02, 0, -0.58],
      hips: [50, 14, -24],
      chest: [94, 34, -58],
      head: [40, -10, -22],
      ra: [110, 40, 80, 0],
      la: [84, 50, 90, 0],
      r: [-0.32, 0.15, 1.24],
      l: [-0.52, 0.18, 1.06],
    },
    {
      s: 0.125,
      flip: 170,
      P: [0.02, 0, -0.7],
      hips: [16, 14, -26],
      chest: [80, 24, -54],
      head: [40, -6, -22],
      ra: [50, 60, 70, 0],
      la: [44, 62, 70, 0],
      r: [0.34, 0.15, 1.06],
      l: [0.12, 0.18, 1.26],
      rPitch: 10,
      lPitch: 10,
    },
    {
      s: 0.19,
      flip: 270,
      P: [0, 0, -0.95],
      hips: [-2, 6, -6],
      chest: [46, 8, -14],
      head: [34, 0, -6],
      ra: [56, 40, 40, 0],
      la: [60, 44, 40, 0],
      r: [0.6, 0.15, 0.42],
      l: [0.42, 0.18, 0.66],
      rPitch: 0,
      lPitch: 0,
    },
    {
      s: 0.255,
      flip: 332,
      P: [-0.1, 0, -0.76],
      hips: [4, -4, 0],
      chest: [54, 0, 0],
      head: [6, 0, 0],
      look: 0.4,
      ra: [84, 26, 20, 0],
      la: [70, 34, 30, 0],
      r: [0.34, 0.16],
      l: [0.2, 0.18, 0.12],
      rLoad: 1,
      lLoad: 0,
    },
    {
      s: 0.33,
      flip: 360,
      P: [-0.02, 0, -0.56],
      hips: [16, -8, 0],
      chest: [58, -6, 2],
      head: [-10, 0, 0],
      look: 0.9,
      ra: [66, 26, 30, 0],
      la: [40, 40, 50, 0],
      r: [0.06, 0.16],
      l: [0.28, 0.16],
      rLoad: 0.55,
      lLoad: 0.45,
    },
    { s: 0.42, flip: 360, ...UP },
  ],
});
// Off a wall and down on its knees, then on its hands; the head hangs; and up.
export const KNEES = two({
  keys: [
    {
      s: 0,
      P: [0.06, 0, -0.5],
      hips: [26, 0, 0],
      chest: [64, 4, 4],
      head: [34, 0, 0],
      ...FLOOR,
      ra: [44, 34, 20, 0],
      la: [50, 30, 18, 0],
      r: [-0.26, 0.17, 0.05],
      l: [-0.14, 0.2, 0.05],
      rPitch: 30,
      lPitch: 26,
    },
    {
      s: 0.06,
      P: [0.12, 0, -0.68],
      hips: [38, 0, 0],
      chest: [74, 4, 4],
      head: [28, 0, 0],
      rh: [0.66, 0.24, 0.16],
      lh: [0.6, 0.3, 0.22],
      ra: [84, 20, 14, 0],
      la: [80, 26, 20, 0],
      r: [-0.36, 0.17, 0.1],
      l: [-0.32, 0.2, 0.1],
      rPitch: 50,
      lPitch: 50,
    },
    {
      s: 0.12,
      P: [0.12, 0, -0.7],
      hips: [52, 0, 0],
      chest: [88, 6, 4],
      head: [30, 0, 0],
      rh: [0.68, 0.26, 0.04],
      lh: [0.62, 0.32, 0.04],
      ra: [84, 24, 40, 0],
      la: [80, 30, 44, 0],
    },
    {
      s: 0.21,
      P: [0.08, 0, -0.68],
      hips: [50, 0, 0],
      chest: [72, 0, 0],
      head: [36, 0, 0],
      ra: [82, 20, 10, 0],
      la: [82, 24, 10, 0],
      r: [-0.38, 0.17, 0.09],
      l: [-0.3, 0.22, 0.12],
    },
    {
      s: 0.32,
      P: [0.04, 0, -0.56],
      hips: [34, -10, 0],
      chest: [62, -10, 4],
      head: [-10, 0, 0],
      look: 0.6,
      rh: [0.56, 0.28, 0.05],
      lhw: 0,
      ra: [76, 20, 14, 0],
      la: [48, 24, 50, 0],
      r: [-0.5, 0.16, 0.08],
      l: [0.18, 0.18],
      rPitch: 46,
      lPitch: 0,
      lLoad: 0.8,
      rLoad: 0.2,
    },
    { s: 0.42, ...UP },
  ],
});
// Knocked out, on its back: hips, shoulders, head and arms come down one after
// the other, the legs last; and what is left of the speed lets go of them. It
// lies flat: arms and legs bend along the ground and not away from it.
export const OUT_BACK = two({
  dur: 1.1,
  keys: [
    {
      s: 0,
      P: [-0.02, 0, -0.84],
      hips: [-70, 10, 4],
      chest: [-44, 8, 4],
      head: [26, 0, 0],
      ...FLOOR,
      loose: 0.4,
      rhw: 0,
      lhw: 0,
      ra: [50, 50, 24, 60],
      la: [130, 40, 20, -60],
      r: [0.66, 0.2, 0.56],
      l: [0.56, 0.26, 0.4],
      rPitch: 10,
      lPitch: 10,
    },
    {
      s: 0.05,
      P: [0, 0, -0.95],
      hips: [-88, 12, 0],
      chest: [-90, 8, 0],
      head: [-20, 10, 0],
      ra: [26, 72, 20, 86],
      la: [150, 40, 24, -86],
      r: [0.78, 0.2, 0.62],
      l: [0.74, 0.3, 0.3],
      lKnee: 30,
    },
    {
      s: 0.13,
      P: [0, 0, -0.88],
      hips: [-80, 14, 0],
      chest: [-76, 10, 0],
      head: [14, 20, 0],
      rh: [-0.36, 0.76, 0.03],
      lh: [-1, 0.14, 0.03],
      rhw: 0,
      lhw: 0,
      ra: [-12, 66, 40, 88],
      la: [190, 38, 50, -88],
      r: [0.98, 0.22, 0.28],
      l: [0.8, 0.4, 0.14],
      rKnee: 10,
      lKnee: 70,
    },
    {
      s: 0.19,
      rhw: 0.2,
      lhw: 0.2,
      ra: [0, 66, 36, 88],
      la: [182, 38, 56, -88],
    },
    {
      s: 0.25,
      P: [0, 0, -0.95],
      hips: [-88, 16, 0],
      chest: [-90, 6, 0],
      head: [-6, 34, 0],
      rhw: 1,
      lhw: 1,
      ra: [-14, 64, 42, 88],
      la: [194, 36, 62, -88],
      r: [1.02, 0.24, 0.1],
      l: [0.8, 0.46, 0.07],
      rKnee: 62,
      lKnee: 88,
    },
    {
      s: 0.6,
      P: [0, 0, -0.95],
      hips: [-88, 16, 0],
      chest: [-90, 4, 0],
      head: [-4, 52, 0],
      ra: [-14, 60, 46, 88],
      la: [194, 33, 66, -88],
      r: [1.02, 0.28, 0.09],
      l: [0.76, 0.5, 0.06],
      rKnee: 80,
    },
  ],
});
// And on its front.
export const OUT_FRONT = two({
  dur: 1.1,
  keys: [
    {
      s: 0,
      P: [0.02, 0, -0.82],
      hips: [64, 0, 0],
      chest: [50, 4, 6],
      head: [-20, 0, 0],
      ...FLOOR,
      loose: 0.4,
      rhw: 0,
      lhw: 0,
      ra: [150, 34, 24, -40],
      la: [6, 64, 40, -40],
      r: [-0.74, 0.18, 0.6],
      l: [-0.8, 0.2, 0.4],
      rPitch: 48,
      lPitch: 48,
    },
    {
      s: 0.05,
      P: [0, 0, -0.95],
      hips: [88, 0, 0],
      chest: [90, 4, 0],
      head: [-4, 40, 0],
      ra: [186, 34, 30, -80],
      la: [-24, 60, 40, -80],
      r: [-0.76, 0.2, 0.72],
      l: [-0.86, 0.22, 0.4],
    },
    {
      s: 0.13,
      P: [0, 0, -0.89],
      hips: [82, 0, 0],
      chest: [80, 4, 0],
      head: [-20, 50, 0],
      rh: [0.98, 0.05, 0.03],
      lh: [-0.05, 0.34, 0.03],
      rhw: 0,
      lhw: 0,
      ra: [160, 30, 56, -88],
      la: [16, 50, 40, -88],
      r: [-0.96, 0.22, 0.26],
      l: [-0.92, 0.28, 0.13],
      rKnee: 30,
      lKnee: 50,
    },
    {
      s: 0.19,
      rhw: 0.2,
      lhw: 0.2,
      ra: [172, 28, 62, -88],
      la: [4, 48, 42, -88],
    },
    {
      s: 0.25,
      P: [0, 0, -0.95],
      hips: [89, 0, 0],
      chest: [89, 4, 0],
      head: [-6, 62, 0],
      rhw: 1,
      lhw: 1,
      ra: [164, 27, 68, -88],
      la: [14, 44, 46, -88],
      r: [-1, 0.24, 0.09],
      l: [-0.84, 0.42, 0.07],
      // More than this lifts the knee off the ground.
      rKnee: 66,
      lKnee: 86,
    },
    {
      s: 0.6,
      ra: [164, 25, 74, -88],
      la: [14, 40, 50, -88],
      r: [-1, 0.25, 0.08],
      l: [-0.8, 0.46, 0.06],
      rKnee: 66,
      lKnee: 90,
    },
  ],
});
