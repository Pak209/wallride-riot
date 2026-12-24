// Turns what engine.js wrote down into numbers. Pure: it reads a record and
// touches nothing else, so tests can feed it bodies made of sticks.
//
// Every measure gives rows { m, v, lim, ok, at, note }: `v` and `lim` in the
// unit of METERS below, `at` in seconds from the mark, `note` what it was.
import { massOf, partsOf } from "./body.js";
const { hypot, abs, min, max, acos, asin, atan2, PI, sqrt, floor } = Math,
  DEG = 180 / PI;

// name: [what it is, unit, limit, smaller is better]
export const METERS = {
  broken: ["Frames with a bone that is nowhere (NaN)", "", 0],
  pop: ["M1 worst jump in speed, as a share of the peak near it", "", 0.75],
  pops: ["M1 frames a second with such a jump", "/s", 1],
  jump: ["M1 change in one frame, as a share of what may be (CAPS)", "", 1],
  rough: ["M1 jerk, as the pace of an even swing that has as much", "Hz", 9],
  frozen: ["M1 joints that never move while the rest does", "", 0],
  dead: ["M1 longest time with the whole body quite still", "s", 0.2],
  hover: ["M2 lower skate above the ground (95 %)", "cm", 1.5],
  sink: ["M2 skate under the ground (98 %)", "cm", 1],
  tilt: ["M2 a standing skate's wheels off the ground (90 %)", "cm", 2],
  slip: ["M2 a standing skate going sideways (90 %)", "deg", 9],
  slipBlow: ["M2 the same during blows", "deg", 25],
  wallOff: ["M2 lower skate off the wall that is ridden (95 %)", "cm", 2],
  wallIn: ["M2 skate inside the wall (98 %)", "cm", 2],
  wallAim: ["M2 skate on a wall, across the way it rides (80 %)", "deg", 20],
  balance: ["M3 centre of mass outside the support (80 %)", "cm", 6],
  balanceBlow: ["M3 the same during blows", "cm", 30],
  chain: ["M4 links of the chain out of order", "", 0],
  spread: ["M4 from the pelvis' peak to the end's (at least)", "ms", -15],
  turn: ["M4 the trunk turns into the blow (at least)", "deg", -10],
  speed: ["M4 speed into contact as a share of the peak (at least)", "", -0.75],
  done: [
    "M4 share of its way the end has gone at contact (at least)",
    "",
    -0.35,
  ],
  reach: ["M5 gap between fist, skate or weapon and the body", "cm", 6],
  deepHit: ["M5 how far inside the body it is", "cm", 14],
  load: ["M6 back-swing (at least)", "cm", -4],
  drive: ["M6 way from there to contact (at least)", "cm", -35],
  follow: ["M6 way on after contact (at least)", "cm", -5],
  settle: ["M6 time to come to rest after the blow", "s", 0.75],
  hinge: ["M7 elbow or knee bent backwards", "deg", 4],
  bend: ["M7 elbow or knee bent sideways", "deg", 22],
  joint: ["M7 past a joint's limit", "deg", 5],
  stretch: ["M7 body or limb stretched or squashed", "%", 3],
  through: ["M8 one part of the body inside another", "cm", 4],
  floor: ["M8 part of the body under the ground", "cm", 4],
  lies: ["M8 a body that lies on the ground, above it", "cm", 4],
  spin: ["M9 spin gained or lost in free flight", "rad/s", 2.5],
  drift: ["M9 centre of mass off its curve in free flight", "cm", 8],
  judder: ["144 Hz: frames that alternate between still and fast", "", 0.6],
  rate: ["30 Hz: how far from the pose at 60 Hz (90 %)", "cm", 5],
  cost: ["M10 four animators, a frame", "us", 1000],
  waste: ["M10 left for the garbage collector by one update", "bytes", 64],
};

// ------------------------------------------------------------- little helpers
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ],
  len = (a) => hypot(a[0], a[1], a[2]),
  unit = (a) => {
    const l = len(a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  clamp = (v, a, b) => max(a, min(b, v)),
  mid = (a, b, k = 0.5) => add(a, sub(b, a), k);
// Quaternions as [x, y, z, w].
const qmul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ],
  qinv = (a) => [-a[0], -a[1], -a[2], a[3]],
  qrot = (q, v) => {
    const t = cross(q, v).map((x) => x * 2),
      c = cross(q, t);
    return [
      v[0] + q[3] * t[0] + c[0],
      v[1] + q[3] * t[1] + c[1],
      v[2] + q[3] * t[2] + c[2],
    ];
  };
// The turn a quaternion stands for, as axis times angle.
export function turnOf(q) {
  const s = hypot(q[0], q[1], q[2]),
    k = s < 1e-9 ? 2 : (2 * atan2(s, abs(q[3]))) / s;
  return [q[0], q[1], q[2]].map((x) => x * k * (q[3] < 0 ? -1 : 1));
}
export const rank = (list, p) => {
  if (!list.length) return 0;
  const l = Float64Array.from(list).sort();
  return l[clamp(Math.ceil(p * l.length) - 1, 0, l.length - 1)];
};
// Shortest way between two segments: [distance, where on a, where on b].
export function gapOf(p1, q1, p2, q2) {
  const d1 = sub(q1, p1),
    d2 = sub(q2, p2),
    r = sub(p1, p2),
    a = dot(d1, d1),
    e = dot(d2, d2),
    f = dot(d2, r);
  let s = 0,
    t = 0;
  if (a < 1e-9 && e < 1e-9) return [len(r), 0, 0];
  if (a < 1e-9) t = clamp(f / e, 0, 1);
  else {
    const c = dot(d1, r);
    if (e < 1e-9) s = clamp(-c / a, 0, 1);
    else {
      const b = dot(d1, d2),
        den = a * e - b * b;
      s = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) ((t = 0), (s = clamp(-c / a, 0, 1)));
      else if (t > 1) ((t = 1), (s = clamp((b - c) / a, 0, 1)));
    }
  }
  return [len(sub(add(p1, d1, s), add(p2, d2, t))), s, t];
}

// ------------------------------------------------------------- the record
// One skater's frames as they move: frames in which nothing moves because the
// picture stands still in a hit-stop are left out, and `c` counts the seconds.
export function strip(rec, id = rec.subject) {
  const n = rec.bones.find((b, i) => [rec.who, rec.foe][i] === id),
    body = rec.bodies[[rec.who, rec.foe].indexOf(id)],
    out = [];
  let c = 0;
  rec.frames.forEach((f, i) => {
    const a = f.team.find((b) => b.id === id);
    if (!a) return;
    const last = out[out.length - 1];
    if (f.still && last) {
      // The first still frame may hold a new pose: then it is a real one.
      let most = 0;
      for (let k = 0; k < a.R.length; k += 4) {
        const w =
          a.R[k] * last.a.R[k] +
          a.R[k + 1] * last.a.R[k + 1] +
          a.R[k + 2] * last.a.R[k + 2] +
          a.R[k + 3] * last.a.R[k + 3];
        most = max(most, 1 - abs(w));
      }
      if (most < 1e-7) return;
    }
    if (last) c += 1 / rec.hz;
    out.push({ a, c, t: f.t, i, still: f.still });
  });
  const at = {};
  n.forEach((k, i) => (at[k] = i));
  const tops = n.filter((k) => k.startsWith("spine"));
  at.top = at[tops[tops.length - 1]];
  return { f: out, n, at, body, dt: 1 / rec.hz, rec, id };
}
const P = (a, k) => [a.P[k * 3], a.P[k * 3 + 1], a.P[k * 3 + 2]],
  R = (a, k) => [a.R[k * 4], a.R[k * 4 + 1], a.R[k * 4 + 2], a.R[k * 4 + 3]],
  root = (a) => [a.x, a.y, a.z];
// Each joint and the one it hangs from.
const JOINTS = [
  ["spine0", "hips"],
  ["top", "hips"],
  ["head", "top"],
  ["R.arm", "top"],
  ["R.elbow", "R.arm"],
  ["R.hand", "R.elbow"],
  ["L.arm", "top"],
  ["L.elbow", "L.arm"],
  ["L.hand", "L.elbow"],
  ["R.leg", "hips"],
  ["R.knee", "R.leg"],
  ["R.foot", "R.knee"],
  ["L.leg", "hips"],
  ["L.knee", "L.leg"],
  ["L.foot", "L.knee"],
];
// Frames in which something from outside may jolt a body: a blow taken, a
// wall, the ground. `legs` for touching down, which only legs and hips feel.
function jolts(s) {
  const all = new Set(),
    legs = new Set(),
    mark = (set, frame, n) => {
      const k = s.f.findIndex((f) => f.i >= frame);
      if (k >= 0) for (let i = -1; i < n; i++) set.add(k + i);
    },
    slow = max(1, Math.round(s.rec.hz / 60));
  for (const e of s.rec.events) {
    const mine = e.a === s.id,
      me = e.b === s.id;
    if (e.type === "hit" || e.type === "ko") {
      if (me) mark(all, e.frame, 3 * slow);
      else if (mine) mark(all, e.frame, 2 * slow);
    } else if (e.type === "splat" && (mine || me)) mark(all, e.frame, 3 * slow);
    else if (["parry", "perfect", "block"].includes(e.type))
      mark(all, e.frame, 3 * slow);
    else if (["land", "wall", "grind", "lip"].includes(e.type) && mine)
      mark(legs, e.frame, 4 * slow);
    // A skater put somewhere else.
    else if (e.type === "spawn" && mine) mark(all, e.frame, 3 * slow);
    // Nothing is smooth in three frames: the rules leave no more time here.
    else if (e.type === "swing" && mine) {
      const w = s.f.find((f) => f.i >= e.frame)?.a.w ?? 1;
      if (w < 0.06) mark(all, e.frame, Math.ceil(w * s.rec.hz) + 1);
    }
  }
  return { all, legs };
}

// ------------------------------------------------------------- M1 continuity
// A smooth motion gets up to speed over several frames. A jump is a change of
// speed within one frame, set against the peak speed around it: 1 is a start at
// full speed, 2 a full reversal; an even swing twice a second gives 0.2.
const QUIET = { joint: 4, hand: 2.5, foot: 2.5, hips: 0.9, head: 1.2, tip: 6 };
// The most that may change from one frame to the next at 60 Hz: metres a second
// for places, degrees turned for joints, more while they swing a blow.
export const CAPS = {
  hand: 12,
  foot: 12,
  hips: 3,
  head: 6,
  tip: 35,
  joint: 25,
  blow: 50,
};
export function continuity(s) {
  const { f, at, dt } = s,
    n = f.length,
    out = [];
  if (n < 6) return out;
  const { all, legs } = jolts(s),
    tracks = [];
  for (const [j, p] of JOINTS) {
    if (at[j] == null || (j === "spine0" && at.spine0 === at.top)) continue;
    const v = [[0, 0, 0]];
    let was = qmul(qinv(R(f[0].a, at[p])), R(f[0].a, at[j]));
    for (let i = 1; i < n; i++) {
      const now = qmul(qinv(R(f[i].a, at[p])), R(f[i].a, at[j]));
      v.push(turnOf(qmul(qinv(was), now)).map((x) => x / dt));
      was = now;
    }
    v[0] = v[1];
    const leg = /leg|knee|foot/.test(j);
    tracks.push({ name: j, v, quiet: QUIET.joint, leg, joint: true });
  }
  // Speeds against the skater's own place, and in the world. A place may ride
  // smoothly over a kerb that the skater's own place jumps, or go along when a
  // take-off throws it: only what jumps both ways is a jump. But a body that is
  // lifted over the kerb like a parcel is one, too.
  const stepped = f.map(({ a }, i) => {
    const y = (k) => f[clamp(i + k, 0, n - 1)].a.y,
      up = y(0) - y(-1);
    return (
      a.mode === "ground" &&
      abs(up - (y(-1) - y(-2))) > 0.06 &&
      abs(up - (y(1) - y(0))) > 0.06
    );
  });
  const point = (name, quiet, get, leg) => {
    const speeds = (own) => {
      const v = [];
      for (let i = 1; i < n; i++) {
        const a = get(f[i].a),
          b = get(f[i - 1].a);
        v.push(
          a && b
            ? sub(
                sub(a, own ? root(f[i].a) : [0, 0, 0]),
                sub(b, own ? root(f[i - 1].a) : [0, 0, 0]),
              ).map((x) => x / dt)
            : [0, 0, 0],
        );
      }
      return [v[0], ...v];
    };
    tracks.push({ name, v: speeds(true), world: speeds(false), quiet, leg });
  };
  const own = (k) => (a) => P(a, at[k]);
  point("hips", QUIET.hips, own("hips"), true);
  point("head", QUIET.head, own("head"), true);
  for (const k of ["R.hand", "L.hand"]) point(k, QUIET.hand, own(k), false);
  for (const k of ["R.foot", "L.foot"]) point(k, QUIET.foot, own(k), true);
  point("tip", QUIET.tip, (a) => a.tool && a.tool.slice(3));

  const near = max(4, Math.round(0.08 / dt)),
    bad = new Set(),
    pace = 60 * dt; // frames of 60 Hz in one of these
  let worst = { v: 0 },
    leap = { v: 0 };
  s.tracks = tracks;
  for (const tr of tracks) {
    const speed = tr.v.map(len);
    for (let i = 2; i < n; i++) {
      if (all.has(i) || all.has(i - 1)) continue;
      if (tr.leg && (legs.has(i) || legs.has(i - 1))) continue;
      const there = tr.world && len(sub(tr.world[i], tr.world[i - 1])),
        here = len(sub(tr.v[i], tr.v[i - 1])),
        lifted = tr.world && (stepped[i] || stepped[i - 1]),
        jump = !tr.world ? here : lifted ? there : min(here, there),
        over = tr.joint
          ? (speed[i] * DEG) / 60 / CAPS[f[i].a.move ? "blow" : "joint"]
          : jump / pace / CAPS[tr.name.replace(/^[RL]\./, "")];
      if (over > leap.v)
        leap = {
          v: over,
          at: f[i].t,
          note: tr.joint
            ? tr.name + " turns " + (speed[i] * dt * DEG).toFixed(0) + " deg"
            : tr.name + " changes by " + jump.toFixed(1) + " m/s",
        };
      if (jump < tr.quiet * 0.5) continue;
      let peak = lifted ? max(tr.quiet, jump) : tr.quiet;
      for (let k = max(1, i - near); k <= min(n - 1, i + near); k++)
        peak = max(peak, speed[k]);
      const v = jump / peak;
      if (v > METERS.pop[2]) bad.add(i);
      // Of two equal shares the one that covers more ground is worse.
      if (v * (1 + 0.02 * min(20, jump / tr.quiet)) > (worst.score || 0))
        worst = {
          score: v * (1 + 0.02 * min(20, jump / tr.quiet)),
          v,
          at: f[i].t,
          note: lifted
            ? tr.name + " goes up or down with a step of the ground at once"
            : tr.name +
              " " +
              speed[i - 1].toFixed(1) +
              " to " +
              speed[i].toFixed(1) +
              (tr.joint ? " rad/s" : " m/s"),
        };
    }
  }
  out.push({ m: "pop", v: worst.v, at: worst.at, note: worst.note });
  out.push({ m: "pops", v: bad.size / (n * dt), note: bad.size + " frames" });
  out.push({ m: "jump", ...leap });

  // Jerk against speed, for hands, feet, hips and head together.
  let j2 = 0,
    v2 = 0;
  for (const tr of tracks) {
    if (tr.joint || tr.name === "tip") continue;
    for (let i = 3; i < n - 1; i++) {
      if (all.has(i) || legs.has(i) || all.has(i + 1) || legs.has(i + 1))
        continue;
      const jerk = (v) =>
        [0, 1, 2].reduce(
          (q, k) =>
            q + ((v[i - 1][k] - 2 * v[i][k] + v[i + 1][k]) / dt / dt) ** 2,
          0,
        );
      j2 += min(jerk(tr.v), jerk(tr.world));
      v2 += dot(tr.v[i], tr.v[i]);
    }
  }
  if (v2 / n > 0.02)
    out.push({ m: "rough", v: sqrt(sqrt(j2 / v2)) / (2 * PI) });

  // Joints that do nothing while the others work.
  const rms = tracks
    .filter((t) => t.joint)
    .map((t) => [
      t.name,
      sqrt(t.v.reduce((q, v) => q + dot(v, v), 0) / t.v.length),
    ]);
  const busy = rank(
      rms.map((r) => r[1]),
      0.6,
    ),
    stuck = rms.filter(
      ([k, v]) => v < 0.03 && busy > 0.3 && !/foot|hand/.test(k),
    );
  out.push({
    m: "frozen",
    v: stuck.length,
    note: stuck.map((r) => r[0]).join(" "),
  });
  let run = 0,
    most = 0,
    when = 0;
  for (let i = 1; i < n; i++) {
    const still = tracks.every((t) => len(t.v[i]) < (t.joint ? 0.06 : 0.015));
    run = still ? run + dt : 0;
    if (run > most) ((most = run), (when = f[i].t));
  }
  out.push({ m: "dead", v: most, at: when - most });
  return out;
}
// Drawn oftener than the game ticks, does the body move on every frame?
export function judder(s) {
  if (!s.tracks) continuity(s);
  let up = 0,
    down = 0,
    worst = { v: 0 };
  for (const t of s.tracks || []) {
    let a = 0,
      b = 0;
    for (let i = 2; i < t.v.length; i++) {
      const v = len(t.v[i]);
      if (v < t.quiet * 0.25 && len(t.v[i - 1]) < t.quiet * 0.25) continue;
      a += len(sub(t.v[i], t.v[i - 1]));
      b += v;
    }
    up += a / t.quiet;
    down += b / t.quiet;
    if (b > t.quiet * 10 && a / b > worst.v)
      worst = { v: a / b, note: "worst " + t.name + " " + (a / b).toFixed(2) };
  }
  return down > 5 ? [{ m: "judder", v: up / down, note: worst.note }] : [];
}

// ------------------------------------------------------------- M2 skates
const FLOOR = 0.03; // closer to the ground than this is standing on it
function grounded(a) {
  return a.mode === "ground" && !(a.down > 0) && !a.splat && a.hp > 0;
}
export function skates(s) {
  const { f, dt } = s,
    n = f.length,
    hover = [],
    sink = [],
    tilt = [],
    slip = [],
    blow = [],
    off = [],
    into = [],
    across = [],
    top = (l, p) => {
      const v = rank(
          l.map((x) => x[0]),
          p,
        ),
        at = l.find((x) => x[0] >= v);
      return { v, at: at && at[1], note: at && at[2] };
    },
    low = f.map(({ a }) => a.wheels.map((w) => min(...w.h)));
  // Times when skates may skid: slides, stops, a sudden change of direction.
  let loose = 0,
    // In a blow the rear skate may well stand on its front wheels.
    calm = 1;
  const skid = f.map(({ a }, i) => {
    const b = f[max(0, i - 1)].a,
      turned = abs(atan2(Math.sin(a.yaw - b.yaw), Math.cos(a.yaw - b.yaw)));
    if (turned > 0.3 || a.reverseT > 0) loose = 0.3;
    else if (a.sliding || a.guard || a.dodgeT > 0 || a.stun > 0) loose = 0.12;
    else if (a.mode !== "ground") loose = 0.1;
    else loose -= dt;
    return loose > 0;
  });
  let ride = 0;
  for (let i = 1; i < n - 1; i++) {
    const { a, t } = f[i];
    calm = a.move ? 0 : calm + dt;
    // The legs may take a moment to find the wall.
    ride = a.wall ? ride + dt : 0;
    if (ride > 0.12) {
      const d = a.wall.map((h) => min(...h));
      off.push([max(0, min(...d) * 100), t]);
      d.forEach((v, k) =>
        into.push([max(0, -v * 100), t, k ? "left" : "right"]),
      );
      // Wheels roll along the wall, or straight up it, but never into it.
      const k = d[0] < d[1] ? 0 : 1,
        w = a.wheels[k].w,
        e = w.length - 3,
        on = unit([w[e] - w[0], w[e + 1] - w[1], w[e + 2] - w[2]]),
        go = sub(root(a), root(f[i - 1].a));
      if (len(go) / dt > 3)
        across.push([
          Math.acos(min(1, abs(dot(on, unit(go))))) * DEG,
          t,
          k ? "left" : "right",
        ]);
    }
    // The tick of a landing still has the legs of the flight.
    if (!grounded(a) || !grounded(f[i - 1].a) || a.stun > 0) continue;
    hover.push([max(0, min(...low[i]) * 100), t]);
    [0, 1].forEach((k) => {
      const name = k ? "left" : "right";
      sink.push([max(0, -low[i][k] * 100), t, name]);
      const stands = (q) => q >= 0 && q < n && low[q][k] < FLOOR,
        w = a.wheels[k].w,
        h = a.wheels[k].h,
        c = middle(w),
        b = middle(f[i - 1].a.wheels[k].w),
        up = abs(c[1] - b[1]) / dt;
      if (![-2, -1, 0, 1, 2].every((d) => stands(i + d)) || up > 0.4) return;
      if (calm > 0.3) tilt.push([(max(...h) - min(...h)) * 100, t, name]);
      if (skid[i]) return;
      // Which way it points and which way it goes, seen from above.
      const e = w.length - 3,
        hx = w[e] - w[0],
        hz = w[e + 2] - w[2],
        l = hypot(hx, hz) || 1,
        vx = (c[0] - b[0]) / dt,
        vz = (c[2] - b[2]) / dt,
        side = abs(vx * hz - vz * hx) / l,
        v = hypot(vx, vz);
      // Under walking pace the angle says little: count the speed instead.
      const deg = asin(min(1, side / max(v, 2))) * DEG;
      (a.move ? blow : slip).push([
        deg,
        t,
        name + " " + side.toFixed(2) + " m/s at " + v.toFixed(1),
      ]);
    });
  }
  const out = [];
  if (hover.length > 5) {
    out.push({ m: "hover", ...top(hover, 0.95) });
    out.push({ m: "sink", ...top(sink, 0.98) });
  }
  if (tilt.length > 5) out.push({ m: "tilt", ...top(tilt, 0.9) });
  if (slip.length > 5) out.push({ m: "slip", ...top(slip, 0.9) });
  if (blow.length > 5) out.push({ m: "slipBlow", ...top(blow, 0.9) });
  if (off.length > 5) {
    out.push({ m: "wallOff", ...top(off, 0.95) });
    out.push({ m: "wallIn", ...top(into, 0.98) });
    if (across.length > 5) out.push({ m: "wallAim", ...top(across, 0.8) });
  }
  return out;
}
function middle(w) {
  const n = w.length / 3,
    c = [0, 0, 0];
  for (let i = 0; i < w.length; i++) c[i % 3] += w[i] / n;
  return c;
}

// ------------------------------------------------------------- M3 balance
// People cannot lean further than this, whatever the game does to them.
const LEAN = { side: 0.84, fore: 0.44 },
  // Two laws are about: what people feel (9.81, cut off at the limits), and the
  // game's own gravity (26), which eases into them. A body may hang anywhere
  // between the two.
  LAWS = [
    (a, most) => clamp(Math.atan(a / 9.81), -most, most),
    (a, most) => most * Math.tanh(Math.atan(a / 26) / most),
  ];
// The ways a body may hang at frame i, from the steepest lean to the slightest:
// gravity and the push it feels, seen from over `span` seconds. Unit vectors.
export function pullAt(s, i, span = 0.1) {
  const { f, dt } = s,
    k = max(2, Math.round(span / dt)),
    a = max(0, i - k),
    b = min(f.length - 1, i + k),
    m = (a + b) >> 1;
  if (b - a < 4) return [[0, -1, 0]];
  const p = [a, m, b].map((q) => com(s, q)),
    h1 = (m - a) * dt,
    h2 = (b - m) * dt,
    acc = [0, 2].map(
      (c) =>
        (2 * ((p[2][c] - p[1][c]) / h2 - (p[1][c] - p[0][c]) / h1)) / (h1 + h2),
    ),
    yaw = f[i].a.yaw,
    sn = Math.sin(yaw),
    cs = Math.cos(yaw),
    ahead = -acc[0] * sn - acc[1] * cs,
    left = -acc[0] * cs + acc[1] * sn,
    [hard, soft] = LAWS.map((law) => [
      law(ahead, LEAN.fore),
      law(left, LEAN.side),
    ]);
  return [0, 0.5, 1].map((q) => {
    const fore = Math.tan(hard[0] + (soft[0] - hard[0]) * q),
      side = Math.tan(hard[1] + (soft[1] - hard[1]) * q);
    return unit([fore * sn + side * cs, -1, fore * cs - side * sn]);
  });
}
export function com(s, i) {
  s.mass ??= [];
  return (s.mass[i] ??= massOf(s.f[i].a, s.n));
}
// How far, on the ground, the point under the centre of mass is from what the
// skates cover.
export function offBalance(m, pull, wheels, wide = 0.02) {
  const pts = [];
  let base = 0;
  wheels.forEach(({ w, h }) => {
    if (min(...h) > FLOOR) return;
    for (let k = 0; k < h.length; k++)
      if (h[k] < FLOOR + 0.02) {
        pts.push([w[k * 3], w[k * 3 + 2]]);
        base += w[k * 3 + 1];
      }
  });
  if (!pts.length) return null;
  base /= pts.length;
  const t = (m[1] - base) / max(0.3, -pull[1]),
    q = [m[0] + pull[0] * t, m[2] + pull[2] * t];
  return max(0, outside(q, hull(pts)) - wide);
}
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    turn = (o, a, b) =>
      (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]),
    half = (l) => {
      const h = [];
      for (const q of l) {
        while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0)
          h.pop();
        h.push(q);
      }
      h.pop();
      return h;
    };
  if (p.length < 3) return p;
  return [...half(p), ...half(p.reverse())];
}
function outside(q, h) {
  let inside = h.length > 2,
    d = Infinity;
  h.forEach((a, i) => {
    const b = h[(i + 1) % h.length],
      ex = b[0] - a[0],
      ey = b[1] - a[1],
      t = clamp(
        ((q[0] - a[0]) * ex + (q[1] - a[1]) * ey) / (ex * ex + ey * ey || 1),
        0,
        1,
      );
    d = min(d, hypot(a[0] + ex * t - q[0], a[1] + ey * t - q[1]));
    if (ex * (q[1] - a[1]) - ey * (q[0] - a[0]) < 0) inside = false;
  });
  return inside ? 0 : d;
}
export function balance(s) {
  const { f, dt } = s,
    calm = [],
    blow = [];
  let since = 0;
  for (let i = 3; i < f.length - 3; i++) {
    const { a, t } = f[i];
    since = grounded(a) && !(a.stun > 0) ? since + dt : 0;
    if (since < 0.15) continue;
    // The body may answer a push a little early or late.
    let d = Infinity;
    for (const o of [-0.16, -0.08, 0, 0.06]) {
      const j = clamp(i + Math.round(o / dt), 2, f.length - 3);
      for (const pull of pullAt(s, j)) {
        const v = offBalance(com(s, i), pull, a.wheels);
        if (v != null && v < d) d = v;
      }
    }
    if (d < Infinity) (a.move ? blow : calm).push([d * 100, t]);
  }
  const out = [];
  for (const [l, m] of [
    [calm, "balance"],
    [blow, "balanceBlow"],
  ]) {
    if (l.length < 6) continue;
    const v = rank(
      l.map((x) => x[0]),
      0.8,
    );
    out.push({ m, v, at: l.find((x) => x[0] >= v)[1] });
  }
  return out;
}

// ------------------------------------------------------------- blows
// What strikes in each move: the fist, the skate, the elbow or the shoulder, or
// the weapon; 0 is the right one, 1 the left, and a move may be mirrored.
// `both`: two hands at once. `whirl`: the whole body turns or drives on, so
// there is no chain to look for. `wave`: it is not the limb that reaches the
// enemy. `held`: it lasts until something is hit.
const HITS = {
  light1: { part: "fist", likely: 1 },
  light2: { part: "fist", likely: 0 },
  light3Kiri: { part: "foot", likely: 0 },
  light3Bo: { part: "fist", likely: 0 },
  light3Juno: { part: "foot", likely: 0 },
  light3Vale: { part: "foot", likely: 0 },
  side: { part: "fist", likely: 0 },
  heavy: { part: "fist", likely: 0 },
  upper: { part: "fist", likely: 0 },
  counter: { part: "fist", likely: 0 },
  finisher: { part: "foot", likely: 0 },
  shoulder: { part: "shoulder", likely: 0, whirl: true },
  elbow: { part: "elbow", likely: 0, whirl: true },
  airLight: { part: "foot" },
  airEnd: { part: "fist", both: true },
  dive: { part: "foot", likely: 0, whirl: true, held: true },
  slam: { part: "foot", whirl: true, wave: true, held: true },
  crescent: { part: "foot", likely: 0, wave: true },
  spin: { part: "fist", whirl: true, wave: true },
  weave: { part: "fist", whirl: true },
  shove: { part: "fist", both: true },
  sweep: { part: "foot", likely: 0, whirl: true },
  twist: { part: "foot", whirl: true },
  bat: { part: "tip" },
  batHeavy: { part: "tip" },
  stick: { part: "tip" },
  stickHeavy: { part: "tip" },
  knuckle: { part: "fist", likely: 0 },
  knuckleHeavy: { part: "fist", likely: 0 },
  toss: { part: "fist", likely: 0, throw: true },
};
// Where a weapon hits, in metres from the hand.
const EDGE = { BAT: [0.35, 9], STICK: [0.6, 9] };
const SIDE = ["R.", "L."];
// The striking surface at one frame: a segment and how thick it is.
function surface(s, a, part, side) {
  const { at } = s,
    k = SIDE[side];
  if (part === "tip") {
    if (!a.tool) return null;
    const h = a.tool.slice(0, 3),
      e = a.tool.slice(3),
      l = len(sub(e, h)),
      [from] = EDGE[a.gear] || [0];
    return [add(h, sub(e, h), min(0.8, from / l)), e, 0.035];
  }
  if (part === "fist") {
    const e = P(a, at[k + "elbow"]),
      h = P(a, at[k + "hand"]);
    // The knuckles are a hand's length past the wrist.
    return [h, add(h, unit(sub(h, e)), 0.09), 0.045];
  }
  if (part === "foot") {
    const w = a.wheels[side].w,
      heel = w.slice(0, 3),
      toe = w.slice(w.length - 3),
      up = scale(sub(P(a, at[k + "foot"]), mid(heel, toe)), 0.4);
    return [add(heel, up), add(toe, up), 0.06];
  }
  if (part === "elbow") {
    const e = P(a, at[k + "elbow"]);
    return [e, mid(e, P(a, at[k + "arm"]), 0.2), 0.05];
  }
  const q = P(a, at[k + "arm"]);
  return [q, q, 0.08];
}
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
// The body as capsules: [from, to, radius, name].
export function capsules(s, a) {
  const { at, body } = s,
    q = body.flesh,
    p = (k) => P(a, at[k]),
    chest = R(a, at.top),
    rest = qinv(R({ R: body.rest.R }, at.top)),
    // The trunk is wider than deep, so it is two capsules side by side.
    out = max(0, q.wide - q.deep),
    x = qrot(qmul(chest, rest), [out, 0, 0]),
    hx = qrot(qmul(R(a, at.hips), qinv(R({ R: body.rest.R }, at.hips))), [
      out,
      0,
      0,
    ]),
    head = p("head"),
    neck = p("top"),
    up = unit(sub(head, neck)),
    l = [
      [add(p("hips"), hx), add(neck, x), q.deep, "trunk"],
      [add(p("hips"), hx, -1), add(neck, x, -1), q.deep, "trunk"],
      [add(head, up, 0.02), add(head, up, 0.12), q.head, "head"],
    ];
  for (const k of SIDE) {
    l.push([p(k + "arm"), p(k + "elbow"), q.upperArm, k + "upper arm"]);
    l.push([p(k + "elbow"), p(k + "hand"), q.foreArm, k + "forearm"]);
    l.push([p(k + "leg"), p(k + "knee"), q.thigh, k + "thigh"]);
    l.push([p(k + "knee"), p(k + "foot"), q.shin, k + "shin"]);
  }
  return l;
}
// Every blow this skater strikes in the record: frames, contact, what strikes.
export function blows(s) {
  const { f, rec } = s,
    out = [];
  for (const e of rec.events) {
    if (e.type !== "swing" || e.a !== s.id || !HITS[e.id]) continue;
    const from = f.findIndex((q) => q.i >= e.frame);
    if (from < 0 || f[from].a.move !== e.id) continue;
    let to = from;
    while (
      to < f.length - 1 &&
      f[to + 1].a.move === e.id &&
      f[to + 1].a.mt >= f[to].a.mt
    )
      to++;
    const hits = rec.events.filter(
        (h) =>
          h.type === "hit" &&
          h.a === s.id &&
          h.id === e.id &&
          h.frame >= e.frame &&
          h.frame <= f[to].i,
      ),
      touch = rec.events.find(
        (h) =>
          h.type === "contact" &&
          h.a === s.id &&
          h.id === e.id &&
          h.frame >= e.frame &&
          h.frame <= f[to].i,
      );
    if (!touch) continue;
    // The frame that shows the contact. An animator that stands still in the
    // hit-stop shows it with the pose of the frame before.
    let c = f.findIndex((q) => q.i >= touch.frame);
    if (c < 0) c = to;
    if (f[c].i !== touch.frame && c > from) c--;
    const next = rec.events.find(
      (h) => h.type === "swing" && h.a === s.id && h.frame > e.frame,
    );
    out.push({
      id: e.id,
      from,
      to,
      c,
      hits,
      charged: f.slice(from, c + 1).some((q) => q.a.charge > 0.2),
      // How long it may be watched: until the next blow begins.
      end: next
        ? max(to, f.findIndex((q) => q.i >= next.frame) - 1)
        : f.length - 1,
      ...HITS[e.id],
    });
  }
  return out;
}
// Which side strikes: the one that gains most ground, height and length from any
// moment of the blow to a later one, and that comes nearest to the enemy, if one
// is there to see it. The usual side has a head start.
function sideOf(s, b, foe) {
  if (b.part === "tip") return 0;
  if (b.side != null) return b.side;
  const { f, at } = s,
    few = (sec) => Math.round(sec / s.dt),
    last = min(b.to, b.c + few(0.1)),
    base = b.part === "foot" ? "leg" : "arm",
    how = (i, k) => {
      const a = f[i].a,
        [p, q] = surface(s, a, b.part, k),
        ahead = (v) =>
          (v[0] - a.x) * Math.sin(a.yaw) + (v[2] - a.z) * Math.cos(a.yaw);
      return (
        max(ahead(p), ahead(q)) +
        0.6 * (max(p[1], q[1]) - a.y) +
        len(sub(p, P(a, at[SIDE[k] + base])))
      );
    },
    gap = (i, k) => {
      const v = s.rec.frames[f[i].i].team.find((q) => q.id === foe.id);
      if (!v) return 2;
      const [p, q, r] = surface(s, f[i].a, b.part, k);
      return min(
        ...capsules(foe, v).map((c) => gapOf(p, q, c[0], c[1])[0] - r - c[2]),
      );
    };
  let most = -Infinity;
  for (const k of [0, 1]) {
    let low = Infinity,
      gain = 0,
      near = 2;
    for (let i = b.from; i <= last; i++) {
      const v = how(i, k);
      low = min(low, v);
      gain = max(gain, v - low);
      if (foe && i >= b.c - few(0.03)) near = min(near, gap(i, k));
    }
    const v = gain - 1.5 * near + (b.likely === k ? 0.6 : 0);
    if (v > most) ((most = v), (b.side = k));
  }
  return b.side;
}
// How far the trunk turns into the blow while the end is fastest, in degrees.
// For fists: how far the striking shoulder comes ahead of the other one. For
// weapons and legs: how far chest or hips turn the way the end goes round.
function turnInto(s, b, side, k) {
  const { f, at, dt } = s,
    few = (sec) => Math.round(sec / dt),
    from = max(b.from, k - few(0.06)),
    to = min(f.length - 1, k + few(0.025)),
    fist = b.part === "fist",
    pair = b.part === "foot" ? "leg" : "arm",
    turn = (get) => {
      let sum = 0,
        was = null;
      for (let i = from; i <= to; i++) {
        const a = f[i].a,
          [x, z] = get(a),
          now = atan2(x, z) - a.yaw;
        if (was != null) sum += atan2(Math.sin(now - was), Math.cos(now - was));
        was = now;
      }
      return sum * DEG;
    },
    // From above, + is to the left.
    trunk = turn((a) => {
      const u = sub(P(a, at["L." + pair]), P(a, at["R." + pair]));
      return [u[0], u[2]];
    });
  if (fist) return { v: side ? -trunk : trunk, way: "" };
  const swing = turn((a) => {
    const [p, q] = surface(s, a, b.part, side),
      e = b.part === "tip" ? q : mid(p, q),
      h = P(a, at.hips);
    return [e[0] - h[0], e[2] - h[2]];
  });
  return abs(swing) < 20
    ? null
    : {
        v: swing > 0 ? trunk : -trunk,
        way: ", goes round to the " + (swing > 0 ? "left" : "right"),
      };
}
// Speeds of the links, pelvis to end, frame by frame. Turning speeds in rad/s,
// the end's in m/s.
export function links(s, b, side) {
  const { f, at, dt } = s,
    k = SIDE[side],
    leg = b.part === "foot",
    from = max(1, b.from - Math.round(0.05 / dt)),
    to = min(b.end, f.length - 1),
    way = (a, x, y) => unit(sub(P(a, at[y]), P(a, at[x]))),
    swing = (x, y) => (i) => {
      const u = way(f[i - 1].a, x, y),
        v = way(f[i].a, x, y);
      return atan2(len(cross(u, v)), dot(u, v)) / dt;
    },
    turn = (x) => (i) =>
      len(turnOf(qmul(R(f[i].a, at[x]), qinv(R(f[i - 1].a, at[x]))))) / dt,
    // A straight blow hardly turns the forearm: it is the elbow that opens.
    inner = (a, x, y, z) => {
      const u = way(a, y, x),
        v = way(a, y, z);
      return atan2(len(cross(u, v)), dot(u, v));
    },
    opens = (x, y, z) => (i) =>
      max(0, inner(f[i].a, x, y, z) - inner(f[i - 1].a, x, y, z)) / dt,
    end = (i) => {
      const p = surface(s, f[i].a, b.part, side),
        q = surface(s, f[i - 1].a, b.part, side);
      if (!p || !q) return 0;
      const [m, w] =
        b.part === "foot"
          ? [mid(p[0], p[1]), mid(q[0], q[1])]
          : b.part === "tip"
            ? [p[1], q[1]]
            : [p[0], q[0]];
      return len(sub(sub(m, root(f[i].a)), sub(w, root(f[i - 1].a)))) / dt;
    },
    list = leg
      ? [
          ["pelvis", turn("hips")],
          ["thigh", swing(k + "leg", k + "knee")],
          ["knee", opens(k + "leg", k + "knee", k + "foot")],
          ["end", end],
        ]
      : [
          ["pelvis", turn("hips")],
          ["chest", turn("top")],
          ["upper arm", swing(k + "arm", k + "elbow")],
          ["elbow", opens(k + "arm", k + "elbow", k + "hand")],
          ["end", end],
        ];
  return {
    from,
    t: Array.from({ length: to - from + 1 }, (_, i) => (from + i - b.c) * dt),
    curves: list.map(([name, fn]) => {
      const v = [];
      for (let i = from; i <= to; i++) v.push(fn(i));
      return { name, v: smooth(v, 0.006 / dt) };
    }),
  };
}
// A light touch, so that one odd frame does not pass for a peak.
function smooth(v, r) {
  const k = floor(r);
  if (!k) return v;
  return v.map((_, i) => {
    let a = 0,
      n = 0;
    for (let j = -k; j <= k; j++) if (v[i + j] != null) ((a += v[i + j]), n++);
    return a / n;
  });
}
// The time of a peak, between frames if need be.
function peak(v, t, from, to) {
  let k = from;
  for (let i = from; i <= to; i++) if (v[i] > v[k]) k = i;
  let o = 0;
  if (k > 0 && k < v.length - 1) {
    const a = v[k - 1],
      b = v[k],
      c = v[k + 1],
      d = a - 2 * b + c;
    if (d < -1e-9) o = clamp((0.5 * (a - c)) / d, -0.5, 0.5);
  }
  return { t: t[k] + o * (t[1] - t[0]), v: v[k], k };
}
// M4 and M6 of every blow, best on a record with many frames a second.
export function chain(s, foe) {
  const rows = [],
    seen = [],
    { dt, f } = s,
    few = (sec) => max(1, Math.round(sec / dt));
  let last = null;
  for (const b of blows(s)) {
    if (b.held) continue;
    const side = sideOf(s, b, foe),
      { from, t, curves } = links(s, b, side),
      names = curves.map((c) => c.name),
      zero = b.c - from,
      start = b.from - from,
      stop = min(t.length - 1, zero + few(0.13)),
      end = curves[curves.length - 1],
      best = peak(end.v, t, start, stop),
      when = f[b.c].t,
      name = b.id + (b.charged ? " charged" : ""),
      row = (m, v, note) =>
        rows.push({ m, v, at: when, note: name + " " + note });
    // Peaks of the links before the end, on the way to that blow.
    const peaks = curves.map((c, i) =>
      i === curves.length - 1
        ? best
        : peak(c.v, t, start, min(stop, best.k + few(0.05))),
    );
    seen.push({
      id: b.id,
      side: b.part === "tip" ? "" : side ? "left" : "right",
      part: b.part,
      contact: when,
      charged: b.charged,
      t: t.map((x) => +x.toFixed(4)),
      curves: curves.map((c) => ({
        name: c.name,
        v: c.v.map((x) => +x.toFixed(2)),
      })),
      peaks: peaks.map((p) => [Math.round(p.t * 1000), +p.v.toFixed(1)]),
    });
    // The end's way, seen from the body. `hit` and `top` count from its start.
    const path = [];
    for (let i = max(0, b.from - 1); i <= b.end; i++) {
      const p = surface(s, f[i].a, b.part, side);
      path.push(
        p &&
          sub(
            b.part === "foot"
              ? mid(p[0], p[1])
              : b.part === "tip"
                ? p[1]
                : p[0],
            root(f[i].a),
          ),
      );
    }
    if (path.some((p) => !p) || path.length < 4) continue;
    const first = max(0, b.from - 1),
      hit = b.c - first,
      top = clamp(from + best.k - first, 1, path.length - 1),
      way = unit(sub(path[top], path[max(0, top - few(0.012))])),
      along = path.map((p) => dot(sub(p, path[0]), way)),
      step = (i) => len(sub(path[i], path[i - 1]));

    // How fast it comes in over the last 12 ms, along its way.
    const n = min(hit, few(0.012)),
      into = b.whirl
        ? rank(end.v.slice(max(0, zero - n + 1), zero + 1), 0.5)
        : max(0, (along[hit] - along[hit - n]) / (n * dt));
    row(
      "speed",
      best.v ? min(1, into / best.v) : 0,
      into.toFixed(1) +
        " of " +
        best.v.toFixed(1) +
        " m/s, " +
        (side ? "left " : b.part === "tip" ? "" : "right ") +
        b.part +
        ", peak " +
        Math.round(best.t * 1000) +
        " ms",
    );
    if (!b.whirl) {
      let back = 0;
      for (let i = 0; i <= max(hit, top); i++)
        if (along[i] < along[back]) back = i;
      // Nobody sees a back-swing of four frames, and within a string the end of
      // one blow is the back-swing of the next.
      if (f[b.from].a.w > 0.082 && when - (last ?? -1e9) > 0.45)
        row(
          "load",
          max(0, -along[back]) * 100,
          "over " + Math.round(back * dt * 1000) + " ms",
        );
      let go = 0;
      for (let i = back + 1; i <= hit; i++) go += step(i);
      row(
        "drive",
        go * 100,
        "in " + Math.round(max(0, hit - back) * dt * 1000) + " ms",
      );
      // How much of the way, from furthest back to furthest on, is behind it.
      let far = back;
      for (let i = back; i <= min(path.length - 1, hit + few(0.16)); i++)
        if (along[i] > along[far]) far = i;
      // An arm that still goes back at contact has done nothing yet, however
      // far ahead it is.
      row(
        "done",
        back >= hit
          ? 0
          : clamp(
              (along[hit] - along[back]) / max(0.05, along[far] - along[back]),
              0,
              1,
            ),
        "furthest " +
          Math.round((f[first + far].t - when) * 1000) +
          " ms after contact, hit-stop included",
      );
    }
    if (!b.whirl && !b.both) {
      const t = turnInto(
        s,
        b,
        side,
        clamp(from + best.k, b.from, f.length - 1),
      );
      if (t)
        row(
          "turn",
          t.v,
          (b.part === "tip" ? "weapon" : (side ? "left " : "right ") + b.part) +
            t.way,
        );
    }
    last = when;
    if (!b.whirl && !b.throw) {
      // A hook keeps its elbow bent: then that is no link.
      const used = peaks.filter(
          (p, i) => !/elbow|knee/.test(names[i]) || p.v > 5,
        ),
        order = used
          .map((p) => names[peaks.indexOf(p)] + " " + Math.round(p.t * 1000))
          .join(", ");
      // The straighter an arm, the less its elbow moves the fist: there the
      // fist may be at its fastest a little before the elbow is.
      let bad = 0;
      for (let i = 1; i < used.length; i++) {
        const gap = (used[i].t - used[i - 1].t) * 1000,
          last = i === used.length - 1 && used.length === peaks.length;
        if (gap < (last ? -18 : -4) || gap > 90) bad++;
      }
      row("chain", bad, order);
      row("spread", max(0, best.t - peaks[0].t) * 1000, order);
    }
    // On from the contact until it has lost most of its speed.
    let on = 0,
      i = hit + 1;
    for (; i < path.length; i++) {
      if (step(i) / dt < best.v * 0.2 && i > hit + few(0.02)) break;
      on += step(i);
    }
    row("follow", on * 100, "in " + Math.round((i - hit) * dt * 1000) + " ms");
    // Only when nothing else follows, and the film is long enough to tell.
    if (b.end === f.length - 1)
      for (let k = path.length - 1; k > hit; k--)
        if (step(k) / dt > max(1, best.v * 0.08)) {
          row("settle", (k - hit) * dt, "the end is slow from then on");
          break;
        }
  }
  return { rows, seen };
}
// M5 of every blow that landed, on the frame that the hit-stop holds.
export function reach(s, foe) {
  const rows = [],
    { rec } = s;
  for (const b of blows(s)) {
    if (b.wave || b.throw || !b.hits.length) continue;
    const list = [];
    for (const h of b.hits) {
      const frame = rec.frames[h.frame],
        a = frame.team.find((q) => q.id === s.id),
        v = frame.team.find((q) => q.id === h.b);
      if (!a || !v) continue;
      // The victim has already been thrown for one tick when the picture stops.
      // That tick is not the animator's to mend, so it is taken back.
      const body = capsules(foe, v),
        knock = sub(root(v), v.was),
        thrown = len(knock),
        near = (side) => {
          const e = surface(s, a, b.part, side);
          if (!e) return null;
          let best = { d: Infinity };
          for (const c of body)
            for (const k of thrown < 1 ? [0, -1] : [0]) {
              const d =
                gapOf(e[0], e[1], add(c[0], knock, k), add(c[1], knock, k))[0] -
                e[2] -
                c[2];
              if (d < best.d) best = { d, on: c[3] };
            }
          return { ...best, thrown };
        },
        // Whichever side is nearer, for whirls; else the one that strikes.
        g = b.whirl
          ? [near(0), near(1)].sort((x, y) => x.d - y.d)[0]
          : near(sideOf(s, b, foe));
      if (g)
        list.push({
          ...g,
          t: frame.t,
          apart: hypot(a.sx - v.sx, a.sz - v.sz),
        });
    }
    if (!list.length) continue;
    // A whirl may miss with a limb now and then: its middle hit counts.
    list.sort((x, y) => x.d - y.d);
    const g = list[(list.length - 1) >> 1],
      note =
        b.id +
        " to the " +
        g.on +
        ", " +
        g.apart.toFixed(2) +
        " m apart, thrown " +
        Math.round(g.thrown * 100) +
        " cm" +
        (b.whirl ? ", whirl" : "");
    rows.push({ m: "reach", v: max(0, g.d) * 100, at: g.t, note });
    rows.push({ m: "deepHit", v: max(0, -g.d) * 100, at: g.t, note });
  }
  return rows;
}

// ------------------------------------------------------------- M7 joints
// How one part stands to another, against the rest pose, in the rest pose's
// axes: x to the left, y up, z ahead.
function relative(s, a, child, parent) {
  const { at, body } = s,
    r = { R: body.rest.R },
    p = qmul(R(a, at[parent]), qinv(R(r, at[parent]))),
    c = qmul(R(a, at[child]), qinv(R(r, at[child])));
  return qmul(qinv(p), c);
}
export function limits(s) {
  const { f, at, body } = s,
    worst = {
      hinge: { v: 0 },
      bend: { v: 0 },
      joint: { v: 0 },
      stretch: { v: 0 },
    },
    put = (m, v, t, note) => {
      if (v > worst[m].v) worst[m] = { v, at: t, note };
    },
    long = (r, x, y) => len(sub(P(r, at[x]), P(r, at[y]))),
    rest = { P: body.rest.P, R: body.rest.R },
    bones = SIDE.flatMap((k) => [
      [k + "arm", k + "elbow"],
      [k + "elbow", k + "hand"],
      [k + "leg", k + "knee"],
      [k + "knee", k + "foot"],
    ]).map(([x, y]) => [x, y, long(rest, x, y)]);
  for (const { a, t } of f) {
    SIDE.forEach((k, side) => {
      for (const [leg, x, y, z] of [
        [0, k + "arm", k + "elbow", k + "hand"],
        [1, k + "leg", k + "knee", k + "foot"],
      ]) {
        const u = unit(sub(P(a, at[y]), P(a, at[x]))),
          v = unit(sub(P(a, at[z]), P(a, at[y]))),
          b = a.front[side][leg],
          ahead = unit(add(b, u, -dot(b, u))),
          across = cross(u, ahead),
          // Forearms fold forward, shins fold back.
          fold = atan2(dot(v, ahead) * (leg ? -1 : 1), dot(u, v)) * DEG;
        if (len(b) < 0.01) continue;
        // Folded right up, the sign and the sideways part mean little.
        if (abs(fold) < 120) put("hinge", -fold, t, y);
        else put("joint", 180 - 150 - (180 - abs(fold)), t, y + " folded up");
        if (abs(fold) < 100)
          put("bend", abs(asin(clamp(dot(v, across), -1, 1))) * DEG, t, y);
      }
      // The upper arm as the chest sees it: out to its side, up, ahead.
      const q = qmul(R(a, at.top), qinv(R(rest, at.top))),
        w = qrot(
          qinv(q),
          unit(sub(P(a, at[k + "elbow"]), P(a, at[k + "arm"]))),
        ),
        o = w[0] * (side ? 1 : -1),
        back = asin(clamp(-w[2], -1, 1)) * DEG,
        over = w[1] > 0 ? 25 : 45 + 20 * -w[1];
      put("joint", back - over, t, k + "upper arm behind the back");
      put(
        "joint",
        asin(clamp(-o, -1, 1)) * DEG - 50,
        t,
        k + "upper arm across the chest",
      );
      const g = qrot(
          qinv(qmul(R(a, at.hips), qinv(R(rest, at.hips)))),
          unit(sub(P(a, at[k + "knee"]), P(a, at[k + "leg"]))),
        ),
        out = g[0] * (side ? 1 : -1);
      put("joint", atan2(-g[2], -g[1]) * DEG - 45, t, k + "thigh behind");
      put("joint", asin(clamp(-out, -1, 1)) * DEG - 35, t, k + "thigh across");
      put(
        "joint",
        asin(clamp(out, -1, 1)) * DEG - 80,
        t,
        k + "thigh to the side",
      );
      // The cuff of a boot lets the shin lean forward, and little else.
      const q2 = relative(s, a, k + "foot", k + "knee"),
        toe = qrot(q2, [0, 0, 1]),
        wing = qrot(q2, [1, 0, 0]),
        nod = asin(clamp(toe[1], -1, 1)) * DEG;
      put("joint", nod - 45, t, k + "ankle, shin too far forward");
      put("joint", -nod - 25, t, k + "ankle, toe pointing down");
      put(
        "joint",
        abs(asin(clamp(wing[1], -1, 1))) * DEG - 20,
        t,
        k + "ankle, over the side",
      );
      put(
        "joint",
        abs(atan2(toe[0], toe[2])) * DEG - 30,
        t,
        k + "ankle, twisted",
      );
      const line = unit(sub(P(rest, at[k + "hand"]), P(rest, at[k + "elbow"]))),
        bent = qrot(relative(s, a, k + "hand", k + "elbow"), line);
      put(
        "joint",
        acos(clamp(dot(line, bent), -1, 1)) * DEG - 75,
        t,
        k + "wrist",
      );
    });
    const neck = turnOf(relative(s, a, "head", "top")),
      trunk = turnOf(relative(s, a, "top", "hips"));
    put("joint", len(neck) * DEG - 75, t, "neck");
    put("joint", abs(trunk[1]) * DEG - 50, t, "trunk twisted");
    put("joint", -trunk[0] * DEG - 35, t, "trunk bent back");
    put("joint", trunk[0] * DEG - 75, t, "trunk bent forward");
    put("joint", abs(trunk[2]) * DEG - 40, t, "trunk bent sideways");
    for (const [x, y, l] of bones)
      put("stretch", abs(long(a, x, y) / l - 1) * 100, t, x);
    a.scale.forEach((k, i) =>
      put("stretch", abs(k - 1) * 100, t, "body " + "xyz"[i]),
    );
  }
  return Object.entries(worst).map(([m, r]) => ({ m, ...r }));
}

// ------------------------------------------------------------- M8 in the way
const APART = [
  ["forearm", "trunk"],
  ["forearm", "head"],
  ["forearm", "thigh"],
  ["forearm", "forearm"],
  ["upper arm", "head"],
  ["shin", "shin"],
  ["shin", "thigh"],
  ["thigh", "thigh"],
];
// How high the ground is where the skates are.
const groundOf = (a) => min(...a.wheels.map((w) => w.w[1] - w.h[0]));
export function through(s) {
  const { f, at, body } = s,
    worst = { v: 0 },
    under = { v: 0 },
    lying = [],
    rest = { P: Float32Array.from(body.rest.P), R: body.rest.R },
    pairs = [],
    kind = (n) => n.replace(/^[RL]\./, "");
  const base = capsules(s, rest),
    pick = (x, y) =>
      APART.some(
        ([p, q]) =>
          (kind(x) === p && kind(y) === q) || (kind(x) === q && kind(y) === p),
      );
  base.forEach((x, i) =>
    base.forEach((y, j) => {
      if (j <= i || !pick(x[3], y[3])) return;
      // Not a limb's own two halves.
      if (x[3][0] === y[3][0] && x[3][1] === "." && kind(x[3]) !== kind(y[3])) {
        const set = [kind(x[3]), kind(y[3])].sort().join();
        if (set === "shin,thigh") return;
      }
      pairs.push([i, j]);
    }),
  );
  let fell = 0;
  // Thighs meet at the hips: only their lower halves count.
  const cut = (c) =>
      kind(c[3]) === "thigh" ? [mid(c[0], c[1], 0.5), c[1], c[2], c[3]] : c,
    deep = (x, y) => {
      const p = cut(x),
        q = cut(y);
      return p[2] + q[2] - gapOf(p[0], p[1], q[0], q[1])[0];
    },
    // Thick clothes touch at rest already.
    free = pairs.map(([i, j]) => max(0, deep(base[i], base[j])));
  for (const { a, t } of f) {
    const c = capsules(s, a);
    pairs.forEach(([i, j], k) => {
      const v = (deep(c[i], c[j]) - free[k]) * 100;
      if (v > worst.v)
        Object.assign(worst, { v, at: t, note: c[i][3] + " in " + c[j][3] });
    });
    // Skates against each other and against the other leg.
    const boots = [0, 1].map((k) => surface(s, a, "foot", k)),
      sole = gapOf(boots[0][0], boots[0][1], boots[1][0], boots[1][1])[0],
      v = (0.085 - sole) * 100;
    if (v > worst.v) Object.assign(worst, { v, at: t, note: "skate in skate" });
    if (a.tool && (a.gear === "BAT" || a.gear === "STICK")) {
      const h = a.tool.slice(0, 3),
        e = a.tool.slice(3),
        l = len(sub(e, h)),
        from = add(h, sub(e, h), min(0.6, 0.3 / l));
      for (const q of c) {
        if (/arm/.test(q[3]) && q[3].startsWith("R.")) continue;
        const v = (q[2] + 0.03 - gapOf(from, e, q[0], q[1])[0]) * 100;
        if (v > worst.v)
          Object.assign(worst, { v, at: t, note: "weapon in " + q[3] });
      }
    }
    // Hands, knees, elbows, hips and head must stay above the ground. The lab
    // writes down how high the ground is only under the skates: that will do.
    const g = groundOf(a);
    let low = min(...a.wheels.flatMap((w) => w.h));
    // The knocked out fly off and come down; the rules no longer know of them.
    const out = a.hp <= 0 && a.y - g < 0.02;
    fell = out ? fell + s.dt : 0;
    if (a.mode === "ground" || out) {
      for (const [k, r] of [
        ["head", 0.09],
        ["hips", body.flesh.deep * 0.8],
        ["top", body.flesh.deep * 0.7],
        ...SIDE.flatMap((q) => [
          [q + "hand", 0.03],
          [q + "elbow", body.flesh.foreArm * 0.8],
          [q + "knee", body.flesh.shin * 0.8],
        ]),
      ]) {
        const v = (g + r - a.P[at[k] * 3 + 1]) * 100;
        if (v > under.v) Object.assign(under, { v, at: t, note: k });
        low = min(low, -v / 100);
      }
      // The last part of it is spent getting up.
      if (a.down > a.downMax * 0.4 || fell > 0.1)
        lying.push([max(0, low) * 100, t]);
    }
  }
  lying.sort((p, q) => p[0] - q[0]);
  const half = lying[lying.length >> 1];
  return [
    { m: "through", ...worst },
    { m: "floor", ...under },
    ...(half ? [{ m: "lies", v: half[0], at: half[1] }] : []),
  ];
}

// ------------------------------------------------------------- M9 in flight
// Nothing can be pushed against in the air: what turns keeps turning. The body's
// angular momentum must stay, so it spins faster in a tuck and slower stretched.
// To have it in rad/s it is set against the flight's middle inertia.
export function flight(s) {
  const { f, dt } = s,
    rows = [],
    spans = [];
  let from = -1;
  const hard = new Set();
  for (const e of s.rec.events)
    if (
      [
        "hit",
        "dash",
        "splat",
        "kick",
        "jump",
        "leap",
        "contact",
        "swing",
      ].includes(e.type) &&
      (e.a === s.id || e.b === s.id)
    )
      hard.add(f.findIndex((q) => q.i >= e.frame));
  for (let i = 0; i <= f.length; i++) {
    const a = f[i] && f[i].a,
      free =
        a &&
        a.mode === "air" &&
        (a.hp > 0 || a.y - groundOf(a) > 0.02) &&
        !a.move &&
        !(a.dashT > 0) &&
        !f[i].still &&
        !hard.has(i);
    if (free && from < 0) from = i;
    if (!free && from >= 0) {
      // The first and last frames still feel the ground.
      const k = Math.ceil(0.06 / dt);
      if (i - from > 2 * k + 8) spans.push([from + k, i - k]);
      from = -1;
    }
  }
  let spin = { v: 0 },
    drift = { v: 0 };
  for (const [x, y] of spans) {
    const w = [];
    for (let i = x; i < y - 1; i++) w.push(spinAt(s, i));
    if (w.length < 6) continue;
    const sum = [0, 1, 2].map((k) => w.reduce((q, v) => q + v.L[k], 0)),
      axis = unit(sum),
      heavy = w.reduce((q, v) => q + about(v.I, axis), 0) / w.length,
      mean = scale(sum, 1 / w.length / heavy),
      v = rank(
        w.map((q) => len(sub(scale(q.L, 1 / heavy), mean))),
        0.9,
      );
    if (v >= spin.v)
      spin = { v, at: f[x].t, note: "mean " + len(mean).toFixed(1) + " rad/s" };
    // Height of the centre of mass above the skater's own curve.
    const h = [];
    for (let i = x; i < y; i++) h.push(com(s, i)[1] - f[i].a.y);
    const d = (rank(h, 0.95) - rank(h, 0.05)) * 50;
    if (d >= drift.v) drift = { v: d, at: f[x].t, note: "either way" };
  }
  if (spans.length) {
    rows.push({ m: "spin", ...spin });
    rows.push({ m: "drift", ...drift });
  }
  return rows;
}
// Inertia about an axis.
const about = (I, [x, y, z]) =>
  I[0] * x * x +
  I[1] * y * y +
  I[2] * z * z +
  2 * (I[3] * x * y + I[4] * x * z + I[5] * y * z);
// Angular momentum and inertia about the centre of mass, for a body of mass 1.
// Limbs as rods, the trunk as a thick one.
export function spinAt(s, i) {
  const { f, dt, n, at } = s,
    A = f[i].a,
    B = f[i + 1].a,
    ca = com(s, i),
    cb = com(s, i + 1),
    vc = scale(sub(cb, ca), 1 / dt),
    L = [0, 0, 0];
  const I = [0, 0, 0, 0, 0, 0]; // xx yy zz xy xz yz
  const put = (m, p, v) => {
    const l = cross(p, v);
    for (let k = 0; k < 3; k++) L[k] += m * l[k];
    I[0] += m * (p[1] * p[1] + p[2] * p[2]);
    I[1] += m * (p[0] * p[0] + p[2] * p[2]);
    I[2] += m * (p[0] * p[0] + p[1] * p[1]);
    I[3] -= m * p[0] * p[1];
    I[4] -= m * p[0] * p[2];
    I[5] -= m * p[1] * p[2];
  };
  const wide = s.body.flesh.wide * 0.7;
  for (const [x, y, , m] of partsOf(n)) {
    // Two halves at the ends of the middle third weigh like a rod.
    for (const e of x === y ? [0] : [0.21, 0.79]) {
      const pa = mid(P(A, x), P(A, y), e),
        pb = mid(P(B, x), P(B, y), e),
        v = sub(scale(sub(pb, pa), 1 / dt), vc),
        share = x === y ? m : m / 2;
      // Trunk, pelvis and head have width: put their mass out to the sides.
      const w =
        x === at.hips || x === at.head ? (x === at.head ? 0.08 : wide) : 0;
      if (!w) {
        put(share, sub(pa, ca), v);
        continue;
      }
      const bone = x === at.head ? at.head : e > 0.5 ? at.top : at.hips,
        rest = qinv(R({ R: s.body.rest.R }, bone)),
        oa = qrot(qmul(R(A, bone), rest), [w, 0, 0]),
        ob = qrot(qmul(R(B, bone), rest), [w, 0, 0]);
      for (const k of [-1, 1])
        put(
          share / 2,
          add(sub(pa, ca), oa, k),
          add(v, scale(sub(ob, oa), 1 / dt), k),
        );
    }
  }
  return { L, I };
}

// ------------------------------------------------------------- all of it
export function judge(row) {
  const lim = METERS[row.m][2];
  row.lim = abs(lim);
  // A bone in an impossible place must not pass for a good one.
  if (!Number.isFinite(row.v))
    return Object.assign(row, {
      ...{ v: 9999, ok: false, bad: 9999 },
      note: "NOT A NUMBER " + (row.note || ""),
    });
  // A negative limit is a least value.
  row.ok = lim < 0 ? row.v >= -lim : row.v <= lim + 1e-9;
  // How bad: 1 is at the limit. The wrong way is worse than nothing at all.
  row.bad =
    lim >= 0
      ? row.v / (lim || 0.34)
      : row.v > -lim / 9
        ? -lim / row.v
        : 9 + (-lim / 9 - row.v) / -lim;
  row.v = +row.v.toFixed(3);
  row.bad = +row.bad.toFixed(3);
  if (row.at != null) row.at = +row.at.toFixed(3);
  return row;
}
// Everything a record drawn at the game's own pace can tell.
export function measure(rec) {
  const s = strip(rec),
    lost = s.f.filter(({ a }) => ![...a.P, ...a.R].every(Number.isFinite)),
    rows = [
      { m: "broken", v: lost.length, at: lost[0]?.t },
      ...continuity(s),
      ...skates(s),
      ...balance(s),
      ...limits(s),
      ...through(s),
      ...flight(s),
    ];
  if (rec.subject === rec.who && rec.bones[1])
    rows.push(...reach(s, strip(rec, rec.foe)));
  return rows.map(judge);
}
// What needs many frames a second: the order within a blow.
export function measureChain(rec) {
  const s = strip(rec, rec.who),
    { rows, seen } = chain(s, rec.bones[1] && strip(rec, rec.foe));
  return { rows: rows.map(judge), blows: seen };
}
export function measureFast(rec) {
  return judder(strip(rec)).map(judge);
}
