// What the hands hold between two blows: how each weapon is carried, how it
// hangs behind what the body does, how it is held as a guard; and power-ups.
// strikes.js has the blows.
//
// A weapon is heavy. Where it points is a spring that the body drags along: it
// stays behind when the skater sets off, swings on when he stops, and drops
// when he lands.
import * as T from "three";
import { USE_TIME } from "./poses.js";
import { spring, nearest } from "./springs.js";
import { far as dist } from "./turns.js";
import { over } from "./body.js";
import { C, PART, STAND, clip, pose, play, lay } from "./clip.js";
import { arms } from "./arms.js";
import { made } from "./armed.js";
import { oneHanded } from "./one-handed.js";
import { ANIM, COMBAT } from "../core/config.js";
import { WEAPON } from "../items/bag.js";
import {
  PI,
  sin,
  cos,
  min,
  max,
  abs,
  exp,
  atan2,
  clamp,
  lerp,
  smooth,
  wrap,
  against,
} from "../core/math.js";

const DEG = PI / 180,
  TAU = 2 * PI;

// ------------------------------------------------------------- directions
const V = new Float64Array(3); // left, up, ahead
// Turns V the way hips and chest are turned: about its own length first, then
// to the side, then forward.
function spin(x, z, y) {
  let c = cos(y),
    s = sin(y);
  const l = V[0] * c + V[2] * s;
  V[2] = V[2] * c - V[0] * s;
  c = cos(z);
  s = sin(z);
  V[0] = l * c - V[1] * s;
  const u = l * s + V[1] * c;
  c = cos(x);
  s = sin(x);
  V[1] = u * c - V[2] * s;
  V[2] = u * s + V[2] * c;
}
// Where the right hand is, as far as the arm's own angles take it, on Kiri's
// body: so that a weapon has a hand to be held in (see `Animator.grasp`), and
// the arm still hangs from the chest. `w`: how much it is held to that.
const UPPER = 0.26,
  FORE = 0.366,
  HELD = 0.15;
function place(o, w) {
  const bend = o[C.rel];
  V[0] = 0;
  V[1] = -UPPER - FORE * cos(bend);
  V[2] = FORE * sin(bend);
  spin(-o[C.rax], -o[C.raz], -o[C.ray]);
  V[0] -= 0.2;
  V[1] += 0.215;
  V[2] -= 0.036;
  spin(o[C.cx], o[C.cz], o[C.cy]);
  const x = V[0],
    y = V[1],
    z = V[2];
  V[0] = V[2] = 0;
  V[1] = 0.19;
  spin(o[C.hx], o[C.hz], 0);
  o[C.rhx] = -(x + V[0] + o[C.side]);
  o[C.rhy] = y + V[1] + o[C.high] * STAND;
  o[C.rhz] = z + V[2] + o[C.fwd];
  o[C.rhw] = w;
}

// How far from the hand each of them ends, on Kiri's body.
const LONG = { BAT: 1.12, STICK: 1.45 };
// How far up the weapon in the right hand has to point for its end to be
// `clear` metres over the ground, however the skater leans.
const AXIS = new T.Vector3(),
  ROOT = new T.Quaternion();
function level(o, m, long, clear) {
  AXIS.copy(m.axis).applyQuaternion(ROOT.copy(m.root).conjugate()).normalize();
  // The world's up, as the leaning and turned body has it.
  const c = cos(o[C.turn]),
    s = sin(o[C.turn]),
    left = AXIS.z * s - AXIS.x * c,
    ahead = -AXIS.x * s - AXIS.z * c,
    // The hand goes down with the hips when the knees give (body.js).
    sunk = m.sink * smooth((o[C.high] * STAND - 0.34) / 0.36),
    high = (o[C.rhy] - sunk) * AXIS.y - o[C.rhx] * left + o[C.rhz] * ahead,
    flat = left * sin(o[C.taz]) + ahead * cos(o[C.taz]),
    all = Math.sqrt(AXIS.y * AXIS.y + flat * flat);
  return (
    Math.asin(clamp((clear - high) / long / all, -1, 0.9)) - atan2(flat, AXIS.y)
  );
}

// ------------------------------------------------------------- ways to hold it
// `tool`: where it points, from straight ahead to the left (what is on the
// right is negative, all the way round to behind), and up. `on`: as it lies
// against the chest; else in the frame the skater stands in. `hang`: the arm
// hangs down however far the chest is bent. `rests`: it lies on the shoulder and
// cannot sink further. `glide`: its end stays on the ground. `work`: how the arm
// goes with the strides, see `haul`: what `ra` says more when the hand is ahead
// as far as it goes, and as much less when it is back.
const STILL = [0, 0, 0, 0];
function way({
  tool,
  on = 0,
  hang = 0,
  rests = 0,
  glide = 0,
  two = 0,
  work = STILL,
  ...arms
}) {
  return {
    arms: pose({ ...arms, two }),
    az: tool[0] * DEG,
    up: tool[1] * DEG,
    on,
    hang,
    rests,
    glide,
    both: two,
    work: work.map((x) => x * DEG),
  };
}
// Metres between the hands, and from the right one to the end behind it.
const BAT_END = { apart: 0.11, behind: 0.172 },
  STICK_END = { apart: 0.26, behind: 0.356 };
// One for both hands, of which only the place of the right one is said, standing
// upright: the arms are worked out for the body of skater `who`.
function both(kind, who, { rh, re, le, tool, ...k }) {
  const none = [0, 0, 0],
    at = { P: none, hips: none, chest: none, rh, re, le, tool, two: 1 },
    it = kind === "BAT" ? BAT_END : STICK_END,
    [{ ra, la, tool: to }] = arms([at], it, who, ANIM.build[who]);
  return way({ ...k, ra, la, tool: to, two: 1 });
}
function take(o, h, w) {
  if (w <= 0) return;
  lay(o, h.arms, w);
  o[C.rax] += h.hang * o[C.cx] * w;
  if (h.both) o[C.lax] += h.hang * o[C.cx] * w;
  point(o, h, w);
  NOW.rests = lerp(NOW.rests, h.rests, w);
  NOW.glide = lerp(NOW.glide, h.glide, w);
  for (let i = 0; i < 4; i++) NOW.work[i] = lerp(NOW.work[i], h.work[i], w);
}
// Which way the weapon points, `w` of it.
function point(o, h, w) {
  let { az, up } = h;
  if (h.on) {
    const c = cos(up);
    V[0] = sin(az) * c;
    V[1] = sin(up);
    V[2] = cos(az) * c;
    spin(NOW.cx, NOW.cz, NOW.cy);
    az = nearest(atan2(V[0], V[2]), az);
    up = Math.asin(clamp(V[1], -1, 1));
  }
  o[C.taz] = lerp(o[C.taz], az, w);
  o[C.tup] = lerp(o[C.tup], up, w);
}
// `cx, cz, cy`: how the chest is turned, as the weapon has noticed it by now.
const NOW = {
  rests: 0,
  glide: 0,
  work: new Float64Array(4),
  cx: 0,
  cz: 0,
  cy: 0,
};

// ------------------------------------------------------------- how it is felt
// What somebody who carries something keeps in mind from frame to frame.
// Springs, each a value and its speed:
//   0 how far the weapon is above where it should point     2 to the left of it
//   4 how near a foe is                6 how much there is somebody to throw at
//   8 how far the weapon has come up to guard him
//   10 the swing of his arm in the stride, as the end of the weapon has it
//   12, 14, 16 the same of his chest: pitch, roll and turn
const MIND = new WeakMap(),
  LAG = { w: 12, z: 0.36, pull: 0.016, drop: 0.34, most: 0.7 },
  // Everybody who is drawn, and when that was last.
  SEEN = [],
  WHEN = [];
let clock = 0;
function mind(m) {
  const a = m.a;
  let k = MIND.get(m);
  if (!k) {
    k = { t: -9, dt: 0, since: 9, deep: 0, walled: 9, on: 0, bag: 0 };
    k.hands = [0, 1].map(() => ({
      tool: "",
      u: 0,
      du: 0,
      low: 0,
      got: 9,
      gone: 0,
    }));
    k.struck = "";
    k.move = null;
    k.count = k.mt = 0;
    k.tool = { on: false, kind: "", tier: 0, size: 1, gone: 0 };
    a.root.userData.tool = k.tool;
    // Seconds since the ring was thrown, and since it was caught; and where it
    // came from, against the way he faces.
    k.thrown = k.caught = 9;
    k.left = k.from = 0;
    k.s = new Float64Array(18);
    k.fresh = true;
    MIND.set(m, k);
  }
  const s = k.s,
    up = a.guard || a.parry > 0 ? 1 : 0,
    dt = m.time - k.t;
  k.dt = 0;
  if (m.back) return k;
  if (dt < 0 || dt > 0.25) {
    // Only just put there: everything is at rest.
    s.fill(0);
    s[4] = s[6] = -1;
    s[8] = up;
    k.fresh = true;
    k.deep = 0;
    k.since = k.thrown = k.caught = k.walled = 9;
    fetch(a, k, true);
  }
  if (!dt) return k;
  k.t = m.time;
  k.dt = clamp(dt, 0, 0.05);
  k.since += k.dt;
  // Since he left a wall on his right, and how long he has been on one.
  const right = a.mode === "wall" && m.wall < 0;
  k.walled = right ? 0 : k.walled + k.dt;
  k.on = right ? k.on + k.dt : 0;
  k.caught += k.dt;
  if (a.catchT > k.left) k.caught = m.past(CATCH_TIME, a.catchT);
  k.left = a.catchT;
  k.thrown = a.move && a.move.id === "toss" ? a.mt + m.ahead : k.thrown + k.dt;
  k.deep = max(
    k.deep - k.dt * 2.6,
    m.mode === "air" ? 0 : smooth((abs(m.side) - 0.28) / 0.34),
  );
  fetch(a, k, false);
  let far = 99;
  for (let i = 0; i < SEEN.length; i++) {
    const b = SEEN[i];
    if (!b || !against(a, b) || abs(WHEN[i] - m.time) > 0.2) continue;
    far = min(far, dist(b.rx - a.rx, b.rz - a.rz) + max(0, b.ry - a.ry - 1));
  }
  const near = 1 - smooth((far - 4) / 3.5),
    seen = 1 - smooth((far - 17) / 5);
  if (s[4] < 0) ((s[4] = near), (s[6] = seen), (s[5] = s[7] = 0));
  spring(s, 4, near, 8, 1, k.dt);
  spring(s, 6, seen, 7, 1, k.dt);
  spring(s, 8, up, 24, 1, k.dt);
  return k;
}
// ---------------------------------------------------- putting away, taking out
// Bat and stick go over the right shoulder on to his back, the others to the hip
// on the side of their hand, and that is where they come from. The rules know
// nothing of it: for them he has it at once. So for a moment he is seen to hold
// something else than they say (`held` in hands.js), and whatever needs his
// weapon, a blow above all, finds it in his hand and as large as it is.
// For each hand: `tool` what is in it, `u` how far it is on the way there (1: it
// is there), `du` how fast that goes, `low` which place it is (1: the hip), `got`
// how long ago it took something out, and `gone` how long what is in it is no
// longer his: a blow that has used it up is struck to its end first, and it
// burns away in his hand meanwhile.
const KINDS = Object.keys(WEAPON),
  bit = (kind) => 1 << KINDS.indexOf(kind),
  hip = (kind) => (kind === "BAT" || kind === "STICK" ? 0 : 1);
// What there is in his bag, a bit for each kind; `full`: not what is used up.
function inBag({ bag }, full) {
  let n = 0;
  for (let i = 0; i < bag.length; i++) {
    const s = bag[i],
      kind = s ? KINDS.indexOf(s.kind) : -1;
    if (kind >= 0 && (!full || s.uses > 0)) n |= 1 << kind;
  }
  return n;
}
function fetch(a, k, now) {
  const W = ANIM.carry.way,
    gear = a.gear || "",
    had = k.bag,
    full = inBag(a, true);
  // While a hit holds the picture, nothing burns away.
  const still = a.move && a.mt === k.mt;
  k.mt = a.mt;
  if (now || a.move !== k.move || a.moveCount !== k.count) k.struck = gear;
  k.move = a.move;
  k.count = a.moveCount;
  k.bag = inBag(a, false);
  // The end of the blow that has used up its weapon.
  const last =
      a.move && k.struck && k.struck !== gear && !(full & bit(k.struck)),
    // Somebody who strikes, blocks, reels or eats has no hand free for that.
    busy =
      now ||
      (a.move && !last) ||
      a.guard ||
      a.parry > 0 ||
      a.stun > 0 ||
      a.down > 0 ||
      a.useT > 0 ||
      !a.hp;
  let on = false;
  for (let i = 0; i < 2; i++) {
    const h = k.hands[i],
      want = (gear === "SLINGSHOT") === !!i ? gear : "",
      was = h.u;
    h.got += k.dt;
    if (a.shot.live) {
      // What he catches is the ring, even if it was the last throw.
      h.tool = i ? "" : "BOOMERANG";
      h.u = h.gone = 0;
    } else if (want && h.tool !== want && !(had & bit(want))) {
      // What he picks up comes into his hand from where it was.
      h.tool = want;
      h.u = h.gone = 0;
      if (!now) k.since = 0;
    } else if (busy) {
      h.tool = want;
      h.u = h.gone = 0;
    } else if (h.tool === want) {
      h.gone = 0;
      if (h.u) h.u = max(0, h.u - k.dt / (want ? W.out : W.home));
    } else if (h.tool && !(full & bit(h.tool))) {
      if (!still) h.gone += k.dt;
      if (h.gone >= W.gone) h.tool = "";
    } else if (!last) {
      const to = hip(h.tool || want);
      if (!h.u) h.low = to;
      h.low += clamp(to - h.low, -k.dt / W.over, k.dt / W.over);
      h.u = min(1, h.u + k.dt / (h.tool ? W.away : W.reach));
      if (h.u === 1 && h.tool) h.tool = "";
      else if (h.u === 1 && h.low === to && !k.hands[1 - i].tool) {
        h.tool = want;
        h.got = 0;
      }
    }
    h.du = k.dt && !busy ? (h.u - was) / k.dt : 0;
    on ||= !a.shot.live && (h.u > 0 || h.tool !== want);
  }
  // What is seen of it: it is gone, or there, in the last of the way.
  const t = k.tool,
    h = k.hands[k.hands[0].tool ? 0 : 1];
  t.on = on;
  t.kind = h.tool;
  if (h.tool === gear) t.tier = a.tier;
  else if (a.shot.live) t.tier = a.shot.tier;
  t.gone = h.tool ? h.gone / W.gone : 0;
  t.size =
    (1 - smooth(t.gone)) *
    smooth(((1 - h.u) * (h.du > 0 ? W.away : W.out)) / W.shrink);
}
// Where hand and weapon are when it is put away: forward, out, bend and twist of
// the arm, and which way it points then.
const BACK = way({ ra: [129, 33, 134, 4], tool: [-200, -76], on: 1 }),
  HIP = [-42, 19, 62, -15].map((x) => x * DEG),
  OVER = [129, 33, 134, 4].map((x) => x * DEG),
  ARM = [
    [C.rax, C.raz, C.rel, C.ray],
    [C.lax, C.laz, C.lel, C.lay],
  ],
  // The pose without anything in his hands.
  BARE = new Float64Array(256);
function stowed(o, m, h, i) {
  const u = clamp(h.u - h.du * m.back, 0, 1);
  if (u > 0) {
    if (h.tool) {
      const w = smooth(u);
      for (let n = 0; n < o.length; n++) o[n] = lerp(o[n], BARE[n], w);
    }
    // The elbow leads and the hand comes after it. What is drawn is a little
    // later than what is said here, so on the way there it is said early.
    const early = h.du > 0 ? 1.7 : 1.15,
      elbow = smooth(u * early),
      hand = smooth(u * early - 0.12);
    for (let n = 0; n < 4; n++) {
      const c = ARM[i][n];
      o[c] = lerp(o[c], lerp(OVER[n], HIP[n], h.low), n < 2 ? elbow : hand);
    }
    const high = elbow * (1 - h.low);
    o[i ? C.lhw : C.rhw] *= 1 - elbow;
    o[C.rsy] += 0.03 * high;
    o[C.cy] -= (i ? -0.1 : 0.1) * elbow;
    if (!i && !hip(h.tool || "BAT")) {
      NOW.cx = o[C.cx];
      NOW.cz = o[C.cz];
      NOW.cy = o[C.cy];
      point(o, BACK, elbow * (1 - h.low));
      // It lies firmly in his hand only when that has closed.
      if (h.tool && h.du <= 0) o[C.tw] = smooth((1 - u) / 0.35);
      place(o, HELD * elbow);
    }
  }
  // Its weight arrives, and the shoulder gives way to it.
  const got = h.got - m.back;
  if (got < 0.4 && h.tool) {
    const K = ANIM.carry[h.tool],
      w = sin(PI * clamp((got - 0.06) / 0.32, 0, 1)) ** 2 * (K ? K.dips : 0.3);
    o[C.cz] += (i ? -1 : 1) * ANIM.carry.way.dip * w;
    o[i ? C.lsy : C.rsy] -= 0.02 * w;
    o[C.high] -= 0.012 * w;
  }
}
// Lets the weapon hang behind what the body does, across the way it points.
function drag(o, m, k) {
  const s = k.s,
    az = o[C.taz],
    up = o[C.tup];
  if (k.dt) {
    const left = clamp(m.side, -1.2, 1.2) * 16,
      ahead = clamp(m.thrust, -26, 26),
      p = LAG.pull * m.build.loose,
      w = LAG.w * m.build.quick,
      z = LAG.z * m.build.damp,
      lift = m.mode === "air" ? 0.2 : 0;
    if (m.landT <= k.dt && m.impact > 1) {
      s[1] -= min(m.impact, 15) * LAG.drop * cos(up);
      s[3] -= min(m.impact, 15) * 0.05;
    }
    spring(
      s,
      0,
      (left * sin(az) + ahead * cos(az)) * sin(up) * p + lift * cos(up),
      w,
      z,
      k.dt,
    );
    spring(
      s,
      2,
      ((ahead * sin(az) - left * cos(az)) * p) / max(0.5, cos(up)),
      w,
      z,
      k.dt,
    );
  }
  const low = lerp(LAG.most, 0.03, NOW.rests);
  o[C.tup] += clamp(s[0] - s[1] * m.back, -low, LAG.most);
  o[C.taz] += clamp(s[2] - s[3] * m.back, -LAG.most, LAG.most);
}

// The stride swings an arm with something in it as well, less far for the weight
// of it. The hand goes with the arm; the end of the weapon has all of it a moment
// later, and goes to and fro in a flat eight: down as the skate leaves the ground
// and the weight falls over to the other one, up again while that one rolls. It
// reads the swing of the arms off the stride itself, so it keeps time with the
// legs whatever they do. `NOW.work` says how the arm goes, `w` is how much.
const GOES = { hand: 0, end: 0, dip: 0 };
function haul(o, m, k, kind, w) {
  const K = ANIM.carry[kind],
    s = k.s,
    { back } = m,
    swing = clamp((o[C.rax] - o[C.lax]) / 2 / ANIM.carry.full, -1.2, 1.2) * w;
  if (k.fresh) {
    s[10] = swing;
    s[12] = o[C.cx];
    s[14] = o[C.cz];
    s[16] = o[C.cy];
    s[11] = s[13] = s[15] = s[17] = 0;
    k.fresh = false;
  } else if (k.dt) {
    const stiff = K.late * (0.5 + 0.5 * m.build.quick);
    s[16] = nearest(s[16], o[C.cy]);
    spring(s, 10, swing, stiff, 1, k.dt);
    spring(s, 12, o[C.cx], stiff, 1, k.dt);
    spring(s, 14, o[C.cz], stiff, 1, k.dt);
    spring(s, 16, o[C.cy], stiff, 1, k.dt);
  }
  const more = ANIM.carry.who[m.a.body] || 1;
  GOES.hand = swing * more * K.arm;
  GOES.end = (s[10] - s[11] * back) * more;
  // Where in its round the end is, its own speed says.
  GOES.dip = (-2 * GOES.end * s[11] * more) / (TAU * max(0.4, m.pace));
  NOW.cx = s[12] - s[13] * back;
  NOW.cz = s[14] - s[15] * back;
  NOW.cy = s[16] - s[17] * back;
}
// Lays that over the arm that carries it.
function swung(o, w) {
  const x = GOES.hand * w;
  o[C.rax] += NOW.work[0] * x;
  o[C.raz] += NOW.work[1] * x;
  o[C.rel] += NOW.work[2] * x;
  o[C.ray] += NOW.work[3] * x;
  o[C.rsz] += 0.025 * x;
  o[C.rsy] += 0.014 * GOES.dip * w;
}

// ------------------------------------------------------------- weapons at rest
// For each of the four: standing about, skating, flat out, and with somebody
// near enough to hit. That last one is where the light swing starts from.
const BAT = [
    // Kiri: over the shoulder, and it never lies still.
    {
      rest: way({ ra: [24, 28, 136, 14], tool: [-160, 40], on: 1, rests: 1 }),
      run: way({
        ra: [30, 26, 92, 14],
        tool: [-154, 40],
        on: 1,
        rests: 1,
        work: [17, -7, -15, 0],
      }),
      fast: way({
        ra: [-20, 20, 50, 82],
        tool: [-124, 8],
        hang: 1,
        work: [20, -6, -9, 0],
      }),
      ready: both("BAT", 0, { rh: [0.2, 0.34, 1.58], tool: [-158, 60], on: 1 }),
    },
    // Bo: it hangs from a long arm, as if it weighed nothing.
    {
      rest: way({ ra: [-4, 27, 16, 0], tool: [-28, -50], hang: 1 }),
      run: way({
        ra: [-24, 32, 62, 6],
        tool: [-50, -32],
        hang: 1,
        work: [17, -6, 14, 0],
      }),
      fast: way({
        ra: [-14, 24, 46, 78],
        tool: [-118, 0],
        hang: 1,
        work: [20, -6, -9, 0],
      }),
      ready: both("BAT", 1, { rh: [0.21, 0.43, 1.7], tool: [-150, 44], on: 1 }),
    },
    // Juno: low behind her, out of sight of whoever stands in front.
    {
      rest: way({ ra: [-8, 30, 12, 74], tool: [-154, -26], hang: 1 }),
      run: way({
        ra: [-10, 20, 50, 84],
        tool: [-124, -8],
        hang: 1,
        work: [16, -5, -9, 0],
      }),
      fast: way({
        ra: [-22, 16, 48, 84],
        tool: [-130, 8],
        hang: 1,
        work: [20, -6, -9, 0],
      }),
      ready: both("BAT", 2, { rh: [0.3, 0.34, 1.16], tool: [-108, -8], on: 1 }),
    },
    // Vale: across both shoulders, a wrist over the end; then swinging free.
    {
      rest: way({ ra: [18, 34, 136, 28], tool: [-172, 30], on: 1, rests: 1 }),
      run: way({
        ra: [28, 32, 92, 24],
        tool: [-142, 32],
        on: 1,
        rests: 0.6,
        work: [17, -8, -15, 0],
      }),
      fast: way({
        ra: [-10, 28, 52, 78],
        tool: [-112, 14],
        hang: 1,
        work: [20, -7, -9, 0],
      }),
      ready: way({
        ra: [16, 52, 116, 34],
        la: [72, 14, 24, 0],
        tool: [-164, 46],
        on: 1,
      }),
    },
  ],
  STICK = [
    // Kiri: the blade stays on the ground before her, as if after a puck.
    {
      rest: way({ ra: [42, 22, 16, 44], tool: [-82, -44], hang: 1, glide: 1 }),
      run: way({
        ra: [34, 14, 48, 66],
        tool: [-62, -36],
        hang: 1,
        glide: 1,
        work: [14, -6, -9, 0],
      }),
      fast: way({
        ra: [34, 14, 50, 66],
        tool: [-68, -26],
        hang: 1,
        glide: 0.8,
        work: [18, -7, -9, 0],
      }),
      ready: both("STICK", 0, {
        rh: [0.4, 0.34, 1.2],
        tool: [-60, -8],
        on: 1,
      }),
    },
    // Bo: over the shoulder like an axe.
    {
      rest: way({ ra: [26, 34, 126, 10], tool: [-166, 30], on: 1, rests: 1 }),
      run: way({
        ra: [26, 34, 94, 10],
        tool: [-156, 38],
        on: 1,
        rests: 1,
        work: [18, -8, -16, 0],
      }),
      fast: way({
        ra: [-14, 24, 48, 80],
        tool: [-122, 4],
        hang: 1,
        work: [20, -6, -9, 0],
      }),
      ready: both("STICK", 1, {
        rh: [0.4, 0.3, 1.4],
        tool: [-77, 0],
        on: 1,
      }),
    },
    // Juno: both hands on it, low before her, and it turns with her shoulders.
    {
      rest: both("STICK", 2, {
        rh: [0.36, 0.34, 1.15],
        tool: [-68, -28],
        on: 1,
      }),
      run: both("STICK", 2, {
        rh: [0.35, 0.39, 1.38],
        tool: [-90, -13],
        on: 1,
        work: [14, -5, -10, 0],
      }),
      fast: way({
        ra: [-22, 16, 48, 86],
        tool: [-130, 6],
        hang: 1,
        work: [20, -6, -9, 0],
      }),
      ready: both("STICK", 2, {
        rh: [0.38, 0.28, 1.2],
        tool: [-60, 0],
        on: 1,
      }),
    },
    // Vale: lets it trail behind him.
    {
      rest: way({ ra: [2, 38, 10, 80], tool: [-126, -40], hang: 1, glide: 1 }),
      run: way({
        ra: [-4, 43, 12, 100],
        tool: [-136, -30],
        hang: 1,
        glide: 1,
        work: [14, -5, 4, 0],
      }),
      fast: way({
        ra: [-20, 40, 18, 76],
        tool: [-138, -8],
        hang: 1,
        work: [18, -8, 8, 0],
      }),
      ready: both("STICK", 3, {
        rh: [0.4, 0.32, 1.28],
        tool: [-60, 2],
        on: 1,
      }),
    },
  ],
  // Off the ground: Kiri cocked for the next one, Bo lets it hang wide, Juno
  // sweeps it back, Vale makes a wing of it.
  AIR = {
    BAT: [
      way({ ra: [26, 62, 62, 46], tool: [-140, 52] }),
      way({ ra: [10, 40, 22, 40], tool: [-104, 2] }),
      way({ ra: [-26, 36, 14, 74], tool: [-146, 14] }),
      way({ ra: [22, 78, 26, 38], tool: [-104, 24] }),
    ],
    STICK: [
      way({ ra: [20, 51, 26, 40], tool: [-108, 14] }),
      way({ ra: [24, 40, 116, 14], tool: [-150, 32], on: 1 }),
      both("STICK", 2, { rh: [0.36, 0.32, 1.32], tool: [-76, -2], on: 1 }),
      way({ ra: [8, 66, 18, 44], tool: [-126, 2] }),
    ],
  },
  // In a hard bend to the left or to the right, on a wall to the left or to the
  // right, on a rail, sliding.
  ELSE = {
    BAT: {
      out: way({
        ra: [12, 49, 26, 52],
        tool: [-132, 24],
        work: [28, -12, -14, 8],
      }),
      in: way({
        ra: [27, 26, 120, 18],
        tool: [-152, 42],
        on: 1,
        work: [28, -20, -34, 0],
      }),
      left: way({ ra: [12, 48, 18, 40], tool: [-116, 18] }),
      // The wall is on that side: over both shoulders, behind the neck.
      right: way({ ra: [24, 59, 97, 104], tool: [-268, 0], on: 1 }),
      rail: way({ ra: [16, 57, 22, 26], tool: [-96, 16] }),
      slide: way({ ra: [10, 46, 32, 70], tool: [-140, 30] }),
    },
    STICK: {
      out: way({
        ra: [20, 48, 20, 42],
        tool: [-114, 10],
        work: [28, -12, -12, 8],
      }),
      in: way({
        ra: [44, 26, 56, 0],
        tool: [-34, 26],
        work: [28, -16, -24, 0],
      }),
      left: way({ ra: [12, 47, 18, 34], tool: [-104, 4] }),
      right: way({ ra: [52, 0, 66, -28], tool: [62, 10] }),
      rail: way({ ra: [18, 53, 22, 26], tool: [-92, 4] }),
      slide: way({ ra: [18, 45, 22, 54], tool: [-126, 10] }),
    },
  },
  // Fists: Kiri a boxer, Bo a wall, Juno side-on with one arm long, Vale with
  // his hands down.
  KNUCKLES = [
    { ra: [38, 12, 134, -8], la: [62, 10, 112, 4] },
    { ra: [14, 34, 100, -24], la: [26, 32, 96, -22] },
    { ra: [-34, 18, 112, 6], la: [60, 6, 48, 0] },
    { ra: [16, 40, 128, 14], la: [28, 18, 52, -10] },
  ].map(pose),
  // The boomerang is carried beside the hip, clear of the legs. With somebody to
  // throw at it is drawn back already, each in his own way (see one-handed.js),
  // for it flies the moment the button is down.
  LOW = [
    { ra: [-20, 46, 88, 52] },
    { ra: [-20, 42, 80, 46] },
    { ra: [-16, 34, 88, 42] },
    { ra: [-12, 50, 84, 56] },
  ].map(pose),
  LOW_WORK = [16, -5, 12, -6].map((x) => x * DEG),
  COCKED = [
    { ra: [-22, 84, 72, 74] },
    { ra: [-46, 52, 44, 34] },
    { ra: [-24, 20, 98, 34] },
    { ra: [54, 12, 94, -46] },
  ].map(pose),
  // The slingshot: Kiri before her belt, Bo hanging, Juno close, Vale wide.
  SLING = [
    { la: [0, 46, 90, 18] },
    { la: [-8, 46, 74, 16] },
    { la: [2, 36, 92, 10] },
    { la: [-4, 48, 84, 22] },
  ].map(pose),
  AIMED = [
    { la: [40, 12, 92, 0] },
    { la: [24, 26, 80, 0] },
    { la: [58, 6, 62, 0] },
    { la: [34, 32, 96, 10] },
  ].map(pose);
function armed(o, m, k, kind) {
  const a = m.a,
    list = kind === "BAT" ? BAT : STICK,
    h = list[a.body] || list[3],
    other = ELSE[kind],
    now = m.time - m.back,
    near = k.s[4] - k.s[5] * m.back,
    run = smooth((m.effort - 1.5) / 5),
    fast = smooth((m.effort - 15) / 7),
    K = ANIM.carry[kind];
  haul(o, m, k, kind, m.mode === "ground" ? run : 0);
  o[C.tw] = 1;
  NOW.rests = NOW.glide = 0;
  take(o, h.rest, 1);
  take(o, h.run, run);
  take(o, h.fast, fast);
  swung(o, 1 - near);
  o[C.taz] += GOES.end * K.wide;
  // What lies on the shoulder comes off it on the way up, and down on it again.
  o[C.tup] += (GOES.dip + NOW.rests * max(0, abs(GOES.end))) * K.dip;
  // Standing about: a tap on the shoulder now and then.
  if (run < 1) {
    const t = (now * 0.42 + a.body * 0.3) % 1,
      tap = t < 0.24 ? sin((t / 0.24) * PI) : 0;
    o[C.tup] += (tap * tap * 0.24 + sin(now * 1.7) * 0.02) * (1 - run);
    o[C.rel] -= tap * tap * 0.12 * (1 - run);
  }
  if (near > 0) {
    take(o, h.ready, near);
    // It never lies still in the hands of somebody who is about to swing.
    o[C.tup] += sin(now * 6.4) * 0.08 * near;
    o[C.taz] += cos(now * 6.4) * 0.1 * near;
    o[C.cy] -= 0.2 * near;
  }
  // Leaning over far, one side of the body is close to the ground. From one
  // bend into the other the weapon goes across, and not down between them.
  if (k.deep > 0 && a.mode === "ground" && !a.sliding) {
    const out = smooth((m.side + 0.25) / 0.5);
    take(o, other.in, k.deep);
    take(o, other.out, k.deep * out);
    // The arm goes with every push of a crossover, as it does with a stride.
    for (let i = 0; i < 4; i++)
      NOW.work[i] = lerp(other.in.work[i], other.out.work[i], out);
    swung(o, k.deep);
    o[C.taz] += ANIM.carry.bend.wide * GOES.end * K.wide * k.deep;
    o[C.tup] += ANIM.carry.bend.dip * GOES.dip * K.dip * k.deep;
  }
  if (m.mode === "air") {
    take(o, AIR[kind][a.body] || AIR[kind][3], 1);
    // Off a wall on his right it comes round behind him, the way it went there.
    take(o, other.right, 1 - smooth((k.walled - 0.08) / 0.3));
  } else if (a.mode === "wall") {
    const az = o[C.taz];
    take(o, m.wall > 0 ? other.left : other.right, 1);
    // Across his shoulders it gets round behind him, after the hand is up there;
    // the short way would be through his face.
    if (m.wall < 0)
      o[C.taz] = lerp(az, o[C.taz], smooth((k.on - m.back) / 0.16));
  } else if (a.mode === "grind") {
    const r = o[C.rax],
      z = o[C.raz];
    take(o, other.rail, 1);
    // The arm balances as it would without; the end tips against it.
    o[C.rax] += r * 0.5;
    o[C.raz] += (z - o[C.raz]) * 0.5;
    o[C.tup] += o[C.cz] * 1.2;
  } else if (a.sliding) take(o, other.slide, 1);
  drag(o, m, k);
  place(o, HELD);
  if (m.mode !== "ground") return;
  // Never into the ground, and softly there.
  // The blade of the stick hangs from its end when that is in front.
  const hook = kind === "STICK" ? 0.4 * smooth((cos(o[C.taz]) + 0.5) / 0.7) : 0,
    least = level(o, m, LONG[kind], 0.04 + hook);
  o[C.tup] = least + over(o[C.tup] - least, 0.12) * (1 - NOW.glide);
}
// An arm that holds something up goes with the strides all the same, a little,
// and breathes; `side` 1 the left one.
function live(o, m, side, w) {
  const now = m.time - m.back,
    on = side ? C.lax : C.rax,
    s = side ? -1 : 1;
  o[on] +=
    w *
    (sin(TAU * m.stride - 0.6) * s * 0.17 * m.drive + sin(now * 2.1) * 0.025);
  o[side ? C.lel : C.rel] +=
    w *
    (sin(TAU * 2 * m.stride - 1.2) * 0.09 * m.drive -
      sin(now * 2.1 - 0.5) * 0.03);
}
// Somebody near enough to hit, and standing about: lower, the left skate ahead
// and the shoulders half turned away. How far, for each of the four.
const STANCE = [
  [-24, -22, 8, 0],
  [-10, -8, 12, 0],
  [-40, -36, 2, 0],
  [-30, -28, -4, 5],
];
function stance(o, m, near) {
  const w =
      near *
      (1 - smooth((m.speed - 0.6) / 2.4)) *
      (m.mode === "ground" && !m.a.sliding ? 1 : 0),
    now = m.time - m.back,
    [chest, hips, down, side] = STANCE[m.a.body] || STANCE[0],
    // Kiri is never still, Bo hardly moves.
    beat = 3.2 * m.build.quick,
    hop = m.build.quick - 0.6;
  if (w <= 0) return;
  o[C.cy] += chest * DEG * w;
  o[C.hy] += hips * DEG * w;
  o[C.cx] += down * DEG * w;
  o[C.cz] += side * DEG * w;
  o[C.rFwd] -= 0.15 * w;
  o[C.lFwd] += 0.13 * w;
  o[C.rOut] += 0.03 * w;
  o[C.high] -= (0.06 + 0.022 * hop * (1 - cos(now * beat * 2))) * w;
  o[C.fwd] += 0.02 * sin(now * beat) * w;
  o[C.side] += 0.025 * sin(now * beat * 0.5 + 0.7) * w;
}
// Whatever is picked up is scooped up: the shoulder dips for it, and the arm
// that was stretched for it comes up with it.
const TAKEN = 0.42;
function scoop(o, t) {
  const w = sin(PI * clamp(t / TAKEN, 0, 1)) ** 2;
  o[C.cx] += 0.24 * w;
  o[C.cy] -= 0.2 * w;
  o[C.cz] += 0.14 * w;
  o[C.high] -= 0.035 * w;
  o[C.rel] *= 1 - 0.6 * w;
}
export function hold(o, m) {
  const a = m.a;
  // Another match: whoever was there before is not.
  if (m.time < clock) SEEN.length = 0;
  clock = m.time;
  SEEN[a.id] = a;
  WHEN[a.id] = m.time;
  const k = mind(m),
    kind = k.tool.on ? k.tool.kind : a.gear;
  if (!ELSE[kind]) {
    // A long weapon that he picks up comes in from his right.
    o[C.tw] = 1;
    o[C.taz] = -1.7;
    o[C.tup] = 0.15;
  }
  if (a.shot.live || a.stun > 0 || a.down > 0) return;
  if (k.tool.on) BARE.set(o);
  if (kind) carried(o, m, k, kind);
  for (let i = 0; i < 2; i++) stowed(o, m, k.hands[i], i);
  if (kind && k.since < TAKEN) scoop(o, k.since - m.back);
}
function carried(o, m, k, kind) {
  const a = m.a,
    seen = k.s[6] - k.s[7] * m.back;
  stance(o, m, k.s[4] - k.s[5] * m.back);
  if (ELSE[kind]) armed(o, m, k, kind);
  else if (kind === "KNUCKLES") {
    const near = k.s[4] - k.s[5] * m.back,
      w = max(near, 0.85 - 0.6 * smooth((m.speed - 1) / 6));
    o[C.rhw] *= 1 - w;
    o[C.lhw] *= 1 - w;
    lay(o, KNUCKLES[a.body] || KNUCKLES[0], w);
    live(o, m, 0, w);
    live(o, m, 1, w);
  } else if (kind === "BOOMERANG") {
    // No hand on the knee or on the ground with that in it.
    o[C.rhw] = 0;
    haul(o, m, k, kind, m.mode === "ground" ? smooth((m.effort - 1.5) / 5) : 0);
    lay(o, LOW[a.body] || LOW[0], 1);
    lay(o, COCKED[a.body] || COCKED[0], seen);
    NOW.work.set(LOW_WORK);
    // In a hard bend the arms do more, and it weighs nothing.
    swung(o, (1 - 0.7 * seen) * (1 + ANIM.carry.bend.light * k.deep));
    // It is light, and the wrist lets it hang behind.
    o[C.rwx] -= GOES.end * ANIM.carry[kind].wide;
    o[C.rwz] += GOES.dip * ANIM.carry[kind].dip;
    live(o, m, 0, seen);
  } else if (kind === "SLINGSHOT") {
    o[C.lhw] = 0;
    lay(o, SLING[a.body] || SLING[0], 1);
    lay(o, AIMED[a.body] || AIMED[0], 0.8 * seen);
    live(o, m, 1, 0.8);
  }
}

// ------------------------------------------------------------- the boomerang
// The game is done with a throw after .22 seconds, the body is not.
const THROW = ANIM.build.map((body, who) =>
    made("toss", oneHanded(who).toss, null, who, body),
  ),
  // It comes back at hip height and faster than anybody skates. The hand and
  // the eyes go out to meet it so many seconds before, the hand gives way as it
  // comes in, and what is left of its flight carries on up to where it is held.
  SOON = 0.2,
  CATCH_TIME = COMBAT.catches,
  caught = (keys, who) =>
    clip({
      lead: { chest: 0.012, head: 0.02 },
      out: { hips: 0.16, chest: 0.2, head: 0.14, arms: 0.26 },
      keys: arms(
        keys.map((k) => ({ P: [0, 0, -0.14], ...k })),
        {},
        who,
        ANIM.build[who],
      ).map(({ P, ...k }) => k),
    });
// All as if it came from straight ahead; the first key is where it is met.
// prettier-ignore
const CAUGHT = [
  // Kiri snaps it up over her head.
  caught([
    { s: 0, hips: [8, 10, 0], chest: [14, 24, -4], head: [4, 0, 0], rh: [0.7, 0.12, 1.2], re: [0, 1, -0.6], la: [-24, 40, 60, 0] },
    { s: 0.045, hips: [6, -8, 0], chest: [8, -10, 3], head: [2, 0, 0], rh: [0.42, 0.34, 1.2], re: [-0.4, 1, -0.4], la: [8, 44, 60, 0] },
    { s: 0.1, hips: [2, -20, 0], chest: [-2, -36, 8], head: [-6, 0, 0], rh: [0.12, 0.56, 1.52], re: [-0.6, 1, -0.4], la: [26, 48, 50, 0] },
    { s: 0.165, hips: [0, -16, 0], chest: [-8, -26, 6], head: [-10, 0, 0], rh: [0.1, 0.36, 1.98], re: [-0.4, 1, 0], la: [20, 46, 50, 0] },
    { s: 0.25, hips: [4, -10, 0], chest: [4, -18, 2], head: [0, 0, 0], rh: [0.02, 0.42, 1.76], re: [-0.4, 1, 0], la: [4, 34, 60, 0] },
    { s: 0.42, hips: [6, 0, 0], chest: [14, -6, 0], rh: [0.04, 0.42, 1.66], re: [-0.4, 1, 0], la: [0, 30, 60, 0] },
  ], 0),
  // Bo stops it like a wall: the hand hardly moves, the trunk takes it.
  caught([
    { s: 0, hips: [10, 8, 0], chest: [20, 18, -3], head: [6, 0, 0], rh: [0.7, 0.18, 1.2], re: [0, 1, -0.4], la: [-10, 44, 70, 0] },
    { s: 0.04, hips: [6, 2, 0], chest: [6, 2, 3], head: [10, 0, 0], rh: [0.54, 0.22, 1.2], re: [0, 1, -0.4], la: [2, 50, 70, 0] },
    { s: 0.09, hips: [2, -4, 0], chest: [-2, -8, 5], head: [12, 0, 0], rh: [0.5, 0.26, 1.2], re: [0, 1, -0.4], la: [8, 52, 66, 0] },
    { s: 0.19, hips: [6, -6, 0], chest: [10, -10, 2], head: [4, 0, 0], rh: [0.46, 0.34, 1.14], re: [-0.2, 1, -0.4], la: [0, 44, 60, 0] },
    { s: 0.32, hips: [7, -4, 0], chest: [16, -10, 0], rh: [0.12, 0.6, 0.98], re: [-0.4, 1, 0], la: [-4, 36, 56, 0] },
    { s: 0.48, hips: [6, 0, 0], chest: [16, -4, 0], rh: [-0.14, 0.58, 1], re: [-0.4, 1, 0], la: [-4, 34, 54, 0] },
  ], 1),
  // Juno goes round with it, low and wide.
  caught([
    { s: 0, hips: [6, 12, 0], chest: [10, 32, -4], head: [2, 0, 0], rh: [0.76, 0.06, 1.17], re: [0, 1, -0.8], la: [-40, 30, 30, 0] },
    { s: 0.05, hips: [6, -12, 0], chest: [10, -12, 1], rh: [0.46, 0.5, 1.08], re: [-0.2, 1, -0.6], la: [0, 50, 24, 0] },
    { s: 0.11, hips: [6, -38, 1], chest: [9, -54, 6], rh: [-0.1, 0.74, 1.02], re: [-0.4, 0.8, 0.4], la: [34, 60, 16, 0] },
    { s: 0.19, hips: [5, -52, 1], chest: [8, -76, 6], rh: [-0.46, 0.5, 1.12], re: [-0.4, 0.8, 0.6], la: [52, 54, 14, 0] },
    { s: 0.3, hips: [5, -30, 0], chest: [9, -44, 3], rh: [-0.24, 0.5, 1.08], re: [-1, 0.6, 0], la: [28, 40, 36, 0] },
    { s: 0.48, hips: [6, 0, 0], chest: [12, -4, 0], rh: [0.04, 0.44, 1.1], re: [-1, 0.3, 0], la: [0, 28, 50, 0] },
  ], 2),
  // Vale does not even look: out to the side with the hand, and away from it.
  caught([
    { s: 0, hips: [4, 2, 1], chest: [6, 8, 4], head: [-4, 26, 0], rh: [0.62, 0.36, 1.22], re: [0, 1, -0.6], la: [-10, 40, 50, 0] },
    { s: 0.05, hips: [0, -10, 2], chest: [-2, -14, 10], head: [-6, 30, 4], rh: [0.32, 0.6, 1.2], re: [-0.2, 1, -0.5], la: [-14, 50, 44, 0] },
    { s: 0.12, hips: [-2, -20, 3], chest: [-8, -34, 14], head: [-8, 30, 6], rh: [-0.08, 0.76, 1.36], re: [-0.4, 1, -0.5], la: [-14, 56, 40, 0] },
    { s: 0.21, hips: [-1, -16, 2], chest: [-5, -30, 10], head: [-4, 20, 4], rh: [0.04, 0.58, 1.72], re: [-0.3, 1, -0.5], la: [-8, 50, 46, 0] },
    { s: 0.32, hips: [3, -6, 0], chest: [6, -8, 3], head: [0, 0, 0], rh: [0.36, 0.16, 1.56], re: [0.2, 1, -0.2], la: [0, 42, 50, 0] },
    { s: 0.48, hips: [5, 0, 0], chest: [12, 2, 0], rh: [0.3, -0.2, 1.24], re: [0.2, 1, -0.2], la: [0, 38, 54, 0] },
  ], 3),
];
// Turns the right hand's place about the middle of the body, `by` to the left,
// and takes the shoulders and the head along.
function facing(o, by, w, look) {
  const c = cos(by),
    s = sin(by),
    out = o[C.rhx],
    on = o[C.rhz];
  o[C.rhx] = lerp(out, out * c - on * s, w);
  o[C.rhz] = lerp(on, on * c + out * s, w);
  o[C.cy] += clamp(by * 0.55, -1.1, 0.9) * w;
  o[C.hy] += clamp(by * 0.25, -0.5, 0.4) * w;
  o[C.look] *= 1 - look * w;
  o[C.ny] += clamp(by, -1.2, 1.2) * look * w;
}
function ring(o, m, k) {
  const a = m.a,
    q = a.shot,
    who = CAUGHT[a.body] ? a.body : 0,
    c = CAUGHT[who],
    // Vale looks elsewhere.
    look = who === 3 ? 0 : 1;
  if (k.thrown < THROW[who].dur) play(THROW[who], k.thrown - m.back, o);
  if (q.live && q.back) {
    const x = q.x - a.rx,
      z = q.z - a.rz,
      left = (dist(x, z) - 1.2) / WEAPON.BOOMERANG.back + m.back,
      w = 1 - smooth(left / SOON);
    k.from = clamp(wrap(atan2(x, z) - m.face), -2.4, 1.3);
    if (w <= 0) return;
    play(c, 0, o, w);
    facing(o, k.from, w, look);
  } else if (k.caught < c.dur) {
    const t = max(0, k.caught - m.back);
    play(c, t, o);
    // The trunk is pushed back, and the knees give.
    const push = smooth(t / 0.05) * (1 - smooth((t - 0.07) / 0.2));
    o[C.fwd] -= 0.05 * push;
    if (m.mode === "ground") o[C.high] -= 0.035 * push;
    facing(o, k.from, 1 - smooth(t / 0.2), look);
  }
}

// ------------------------------------------------------------- behind a weapon
// Braking is guarding, so this is seen all the time: the weapon goes between him
// and whoever comes. The body is that of reactions.js; only the arms are ours.
// `wide`: the left hand that far up the shaft from the right one, for a bar that
// is held at both ends, or below it.
const behind = (kind, { wide, ...k }, who) => {
    const it = kind === "BAT" ? BAT_END : STICK_END,
      body = ANIM.build[who],
      at = { P: [0, 0, -0.2], hips: [8, -16, 0], chest: [20, -16, 0], ...k };
    let [q] = arms([at], it, who, body);
    if (wide) {
      const [az, up] = q.tool.map((x) => x * DEG),
        [ahead, out, high] = q.rh;
      q.lh = [
        ahead + cos(az) * cos(up) * wide,
        sin(az) * cos(up) * wide - out,
        high + sin(up) * wide,
      ];
      [q] = arms([q], {}, who, body);
    }
    const { P, hips, chest, re, le, ...hands } = q;
    return hands;
  },
  each = (kind, list) =>
    list.map((k, who) => {
      const hands = behind(kind, k, who),
        [az, up] = hands.tool;
      return Object.assign(pose(hands), { az: az * DEG, up: up * DEG });
    }),
  SHIELD = {
    BAT: each("BAT", [
      // Kiri: upright before her face, both hands low.
      { rh: [0.44, 0.02, 1.16], tool: [62, 64], two: 0, wide: -0.11 },
      // Bo: a bar.
      { rh: [0.46, 0.36, 1.32], tool: [90, 13], two: 0, wide: 0.68 },
      // Juno: hands high at the temple, the end hangs down before her.
      {
        rh: [0.36, 0.26, 1.54],
        tool: [56, -28],
        two: 0,
        wide: -0.11,
        re: [0, 1, 0.3],
      },
      // Vale: in one hand, and he hides behind it.
      { rh: [0.48, 0.14, 1.2], tool: [40, 74], two: 0, la: [24, 44, 60, 0] },
    ]),
    STICK: each("STICK", [
      { rh: [0.44, 0.3, 1.14], tool: [84, 34], two: 0, wide: 0.7 },
      { rh: [0.5, 0.38, 1.3], tool: [90, 10], two: 0, wide: 0.74 },
      {
        rh: [0.36, 0.32, 1.5],
        tool: [62, -26],
        two: 0,
        wide: -0.26,
        re: [0, 1, 0.3],
      },
      { rh: [0.46, 0.22, 1.12], tool: [60, 62], two: 0, wide: 0.5 },
    ]),
    BOOMERANG: pose({
      rh: [0.62, 0.16, 1.33],
      ra: [70, 22, 56, 0],
      rw: [0, 0, 72],
    }),
    SLINGSHOT: pose({ lh: [0.54, 0.1, 1.24], la: [50, 20, 68, 0] }),
  };
// A long weapon is slower than the hands: it goes to its guard, and back, on a
// way of its own, over his head or, if it hangs down there, round before him.
function bring(o, az, up, w) {
  const c = cos(o[C.tup]),
    d = cos(up),
    bow = 4 * w * (1 - w),
    low = up < -0.2 ? bow : 0,
    x = lerp(sin(o[C.taz]) * c, sin(az) * d, w) - 0.5 * low,
    y = lerp(sin(o[C.tup]), sin(up), w) + 0.9 * bow - 1.1 * low,
    z = lerp(cos(o[C.taz]) * c, cos(az) * d, w) + 0.85 * low;
  o[C.taz] = atan2(x, z);
  o[C.tup] = atan2(y, dist(x, z));
}
// Out of a swing it goes back to where it is carried on the shortest way through
// the air, from `az` and `up`, where it would be without the swing. Its two
// angles, each on its own, lose their way where the two are opposite each other.
export function homeward(o, c, t, az, up) {
  const p = PART[C.taz],
    w = smooth((t - c.fade[2 * p]) / (c.fade[2 * p + 1] - c.fade[2 * p])),
    m = (1 - w) * (c.share ? c.share[p] : 1);
  if (!w || m < 0.02) return;
  // Where the swing has it.
  const to = az + 2 * PI * Math.round((o[C.taz] - az) / (2 * PI)),
    a = to + (o[C.taz] - to) / m,
    b = up + (o[C.tup] - up) / m,
    angle = Math.acos(
      clamp(sin(b) * sin(up) + cos(b) * cos(up) * cos(a - az), -1, 1),
    );
  if (angle < 0.02) return;
  const s = sin(m * angle),
    r = sin((1 - m) * angle),
    x = s * sin(a) * cos(b) + r * sin(az) * cos(up),
    z = s * cos(a) * cos(b) + r * cos(az) * cos(up),
    // From the one side to the other it goes over his head.
    y =
      s * sin(b) + r * sin(up) + 4 * m * (1 - m) * smooth((angle - 2.2) / 0.8);
  o[C.taz] = atan2(x, z);
  o[C.tup] = atan2(y, dist(x, z));
}
function block(o, m, k) {
  const a = m.a,
    s = SHIELD[a.gear],
    b = m.blow,
    beat = b && a.counter > 0 ? b.beat - m.back : 9;
  if (!s || a.shot.live) return;
  if (beat < 0.85) {
    // His forearm has thrown the blow aside (reactions.js). The weapon sweeps
    // across before him with it, and is drawn back for the answer.
    if (!ELSE[a.gear]) return;
    const w = smooth(beat / 0.14);
    o[C.taz] = lerp(1, -2.5, w);
    o[C.tup] = lerp(0.9, 0.3, w) - 0.5 * sin(PI * w);
    o[C.two] = 0;
    return;
  }
  const long = ELSE[a.gear],
    his = Array.isArray(s) ? s[a.body] || s[0] : s,
    az = o[C.taz],
    tilt = o[C.tup],
    up = long ? clamp(k.s[8] - k.s[9] * m.back, 0, 1) : 0;
  if (!a.guard && !(a.parry > 0)) {
    // It goes back to where it is carried.
    if (up > 0.01) bring(o, his.az, his.up, up);
    return;
  }
  const now = m.time - m.back,
    t = a.parry > 0 ? m.past(COMBAT.parry, a.parry) / COMBAT.parry : 1,
    // It comes up with a swing, out to meet something, and settles.
    meet = smooth(t / 0.4) * (1 - smooth((t - 0.4) / 0.6)),
    hurt = max(0, m.shoveT - m.back),
    push = hurt < 0.8 ? exp(-9 * hurt) * cos(15 * hurt) : 0,
    give = 0.13 * meet - 0.16 * push * max(0.3, -m.shoveZ),
    lift = 0.05 * meet + 0.05 * push + sin(now * 2.2) * 0.01;
  lay(o, his, 1);
  o[C.rhz] += give;
  o[C.lhz] += give;
  o[C.rhy] += lift;
  o[C.lhy] += lift;
  if (long) {
    o[C.taz] -= 0.5 * meet - 0.3 * push * (m.shoveX || 0.4);
    o[C.tup] += 0.2 * meet + 0.22 * push + sin(now * 2.2 - 0.6) * 0.03;
  }
  // However far he turns aside to stop, it stays between him and where he goes.
  const c = cos(o[C.turn]),
    n = sin(o[C.turn]),
    r = o[C.rhx],
    l = o[C.lhx];
  o[C.rhx] = r * c + o[C.rhz] * n;
  o[C.rhz] = o[C.rhz] * c - r * n;
  o[C.lhx] = l * c - o[C.lhz] * n;
  o[C.lhz] = o[C.lhz] * c + l * n;
  if (!long) return;
  const to = o[C.taz] - o[C.turn],
    high = o[C.tup];
  o[C.taz] = az;
  o[C.tup] = tilt;
  bring(o, to, high, up);
}

// ------------------------------------------------------------- power-ups
// Played over the top half, so that skating never stops: hips and legs only
// give a little. What is used is in the left hand (loot.js draws it, and it is
// gone after .3 seconds), so that hand does it; the chest leads, the elbow
// follows, the hand comes last, and the right arm answers a moment later.
const TOP = { leg: 0, root: 0, hips: 0.35 },
  LATE = { chest: 0.022, head: 0.008, hips: 0.03, fore: -0.016, wrist: -0.035 },
  use = (keys, dip) =>
    Object.assign(clip({ keys, share: TOP, lead: LATE }), { dip });
// `dip`: when the knees give, and how far.
// prettier-ignore
const USE = {
  // Slapped onto the chest; then a deep breath, one shoulder after the other.
  MEDKIT: use([
    { s: 0, look: 0.3, lw: [0, 0, 0] },
    { s: 0.09, hips: [2, 14, 0], chest: [-2, 20, 4], head: [12, 8, 0], la: [34, 64, 96, 22], ra: [-14, 30, 62, 0] },
    { s: 0.175, hips: [6, -12, 0], chest: [22, -16, -5], head: [22, -4, 0], lh: [0.2, -0.05, 1.34], la: [46, 26, 124, -24], lw: [18, 0, 0], ra: [-30, 34, 70, 0] },
    { s: 0.25, chest: [25, -14, -5], head: [20, -4, 0], lh: [0.18, -0.06, 1.33], la: [46, 24, 126, -24], ra: [-28, 36, 66, 0] },
    { s: 0.37, hips: [-2, 8, 0], chest: [-13, 14, 5], head: [-16, 4, 0], lhw: 0, la: [2, 74, 38, 14], lw: [-20, 0, 0], ra: [-22, 44, 46, 0] },
    { s: 0.47, chest: [-8, -8, -3], head: [-8, 0, 0], la: [-12, 48, 44, 8], ra: [-8, 66, 40, 12] },
    { s: 0.62, chest: [10, -4, 0], head: [0, 0, 0], look: 1, la: [-16, 30, 66, 0], ra: [-14, 34, 60, 0], lw: [0, 0, 0] },
  ], [0.18, 0.05]),
  // Knocked back in one gulp and thrown over the shoulder; the other fist.
  ENERGY: use([
    { s: 0, look: 0.1 },
    { s: 0.07, chest: [12, 8, 0], head: [12, 6, 0], la: [40, 42, 104, 0], ra: [-6, 26, 60, 0] },
    { s: 0.15, hips: [-2, 0, 0], chest: [-8, 10, -6], head: [-24, 4, -6], lh: [0.2, 0.05, 1.67], la: [82, 50, 132, -4], ra: [-22, 32, 48, 0] },
    { s: 0.26, chest: [-15, 12, -8], head: [-38, 4, -8], lh: [0.17, 0.05, 1.72], la: [92, 54, 134, -4], ra: [-28, 36, 44, 0] },
    { s: 0.34, chest: [4, 30, 4], head: [-6, 10, 0], lhw: 0, la: [34, 92, 66, 40], lw: [-30, 0, 0], ra: [10, 24, 92, 0] },
    { s: 0.41, hips: [6, -6, 0], chest: [18, -14, -4], head: [8, -4, 0], la: [-26, 72, 22, 16], lw: [24, 0, 0], ra: [70, 20, 116, 0] },
    { s: 0.49, chest: [20, -20, -4], head: [6, 0, 0], la: [-34, 42, 40, 0], ra: [36, 22, 122, 0] },
    { s: 0.62, chest: [12, -4, 0], head: [0, 0, 0], look: 1, la: [-18, 30, 66, 0], ra: [-10, 32, 64, 0], lw: [0, 0, 0] },
  ], [0.41, 0.045]),
  // Rammed home at the hip, and off: both arms are left behind, one longer.
  TURBO: use([
    { s: 0, look: 0.5 },
    { s: 0.08, chest: [8, 14, 4], head: [6, 0, 0], la: [44, 52, 104, 10], ra: [14, 28, 70, 0] },
    { s: 0.17, hips: [12, -8, 0], chest: [38, 10, -10], head: [-10, 0, 0], lh: [-0.02, 0.3, 0.98], la: [2, 26, 44, 0], ra: [48, 18, 104, 0] },
    { s: 0.24, chest: [44, 8, -8], head: [-18, 0, 0], lh: [-0.04, 0.3, 0.97], la: [-2, 26, 40, 0], ra: [38, 20, 100, 0] },
    { s: 0.33, hips: [16, 0, 0], chest: [54, -4, 2], head: [-34, 0, 0], lhw: 0, la: [-62, 34, 8, 0], lw: [-26, 0, 0], ra: [-28, 34, 36, 0] },
    { s: 0.41, chest: [52, 4, -2], head: [-34, 0, 0], la: [-56, 40, 14, 0], lw: [-10, 0, 0], ra: [-66, 40, 12, 0], rw: [-24, 0, 0] },
    { s: 0.62, chest: [26, -4, 0], head: [-6, 0, 0], look: 1, la: [-16, 32, 60, 0], ra: [-18, 34, 50, 0], lw: [0, 0, 0], rw: [0, 0, 0] },
  ], [0.19, 0.08]),
  // Forearms crossed before the face, then thrown open: one up, one down.
  SHIELD: use([
    { s: 0, look: 0.6 },
    { s: 0.07, chest: [2, 10, 0], head: [2, 0, 0], la: [40, 62, 84, 10], ra: [30, 52, 70, 6] },
    { s: 0.16, hips: [8, -6, 0], chest: [26, -8, 0], head: [16, 0, 0], lh: [0.36, -0.12, 1.54], la: [78, 6, 104, -16], rh: [0.32, -0.12, 1.42], ra: [70, 4, 108, -16] },
    { s: 0.25, chest: [29, -10, 0], head: [18, 0, 0], lh: [0.33, -0.14, 1.52], la: [76, 4, 108, -16], rh: [0.3, -0.13, 1.4], ra: [68, 2, 112, -16] },
    { s: 0.33, hips: [-2, 6, 0], chest: [-6, 18, 10], head: [-10, 6, 0], lhw: 0, la: [64, 82, 24, 20], lw: [-22, 0, 0], rhw: 0, ra: [14, 44, 40, 0] },
    { s: 0.41, chest: [-10, 14, 10], head: [-10, 4, 0], la: [54, 96, 16, 20], lw: [-26, 0, 0], ra: [-22, 62, 14, 0], rw: [-26, 0, 0] },
    { s: 0.62, chest: [12, -4, 0], head: [0, 0, 0], look: 1, la: [-10, 36, 64, 0], ra: [-14, 34, 60, 0], lw: [0, 0, 0], rw: [0, 0, 0] },
  ], [0.17, 0.06]),
  // Curls up around it, and roars.
  RAGE: use([
    { s: 0, look: 0.2 },
    { s: 0.08, chest: [10, 8, 0], head: [8, 0, 0], la: [40, 40, 100, 0], ra: [24, 40, 90, 0] },
    { s: 0.18, hips: [10, -8, 0], chest: [38, -12, 0], head: [30, 0, 0], lh: [0.24, -0.02, 1.2], la: [42, 14, 118, -20], rh: [0.26, 0.04, 1.3], ra: [48, 14, 120, -20] },
    { s: 0.25, chest: [40, -14, 0], head: [32, 0, 0], lh: [0.22, -0.02, 1.18], la: [40, 14, 120, -20], rh: [0.24, 0.04, 1.29], ra: [46, 14, 122, -20] },
    { s: 0.34, hips: [-6, 6, 0], chest: [-20, 10, 4], head: [-32, 0, 4], lhw: 0, la: [-8, 74, 92, 24], rhw: 0, ra: [-20, 48, 70, 0] },
    { s: 0.41, chest: [-24, 8, 4], head: [-38, 0, 4], la: [-14, 78, 100, 24], ra: [-34, 66, 84, 10] },
    { s: 0.5, chest: [-16, 4, 2], head: [-26, 0, 2], la: [-14, 66, 96, 14], ra: [-34, 56, 80, 4] },
    { s: 0.62, chest: [12, -4, 0], head: [0, 0, 0], look: 1, la: [-14, 34, 68, 0], ra: [-14, 36, 62, 0] },
  ], [0.19, 0.08]),
};
export function useItem(o, m) {
  const a = m.a,
    k = MIND.get(m),
    c = USE[a.useKind],
    free = !(a.move || a.stun > 0 || a.down > 0 || a.guard || a.dodgeT > 0);
  if (k && free && !(a.parry > 0)) ring(o, m, k);
  if (!(a.move || a.stun > 0 || a.down > 0 || a.dodgeT > 0)) block(o, m, k);
  if (!(a.useT > 0) || a.move || a.stun > 0 || !c) return;
  const t = clamp(USE_TIME - a.useT - m.back, 0, USE_TIME),
    w = smooth((USE_TIME - t) / 0.16),
    [at, far] = c.dip;
  o[C.rhw] *= 1 - w;
  o[C.lhw] *= 1 - w;
  o[C.tw] *= 1 - w;
  o[C.two] *= 1 - w;
  play(c, t, o, w);
  if (m.mode === "ground")
    o[C.high] -=
      far * smooth((t - at + 0.11) / 0.11) * smooth((at + 0.17 - t) / 0.17);
  // Every muscle of it.
  if (a.useKind === "RAGE")
    o[C.cz] +=
      sin(t * 84) *
      0.035 *
      smooth((t - 0.31) / 0.04) *
      smooth((0.52 - t) / 0.1);
}
