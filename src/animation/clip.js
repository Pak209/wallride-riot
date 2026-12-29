// The clip format: a motion is a few poses in time. AUTHORING.md explains it
// for those who write them; this file turns what they wrote into numbers that
// are quick to read. In a pose angles are degrees and lengths metres on Kiri's
// body; in here everything is radians, and other bodies scale the lengths.
//
// The skater's own axes: +x left, +y up, +z ahead.
import { PI, min, max, abs, clamp, lerp } from "../core/math.js";

const DEG = PI / 180,
  TAU = 2 * PI;
// Every number that makes a pose, and the part of the body it belongs to.
// Parts lead and lag, and hand back to the skating, each on its own.
const PARTS_OF = {
  root: "turn flip cart",
  hips: "high side fwd hx hy hz balx balz lean slip",
  chest: "cx cy cz",
  head: "nx ny nz look",
  rarm: "rax raz ray rsz rsy",
  rfore: "rel",
  rwrist: "rwx rwz rwy",
  rhand: "rhw rhz rhx rhy",
  larm: "lax laz lay lsz lsy",
  lfore: "lel",
  lwrist: "lwx lwz lwy",
  lhand: "lhw lhz lhx lhy",
  rleg: "rFwd rOut rUp rToe rPitch rEdge rKnee rPlant rLoad",
  lleg: "lFwd lOut lUp lToe lPitch lEdge lKnee lPlant lLoad",
  tool: "tw taz tup two",
  other: "loose",
};
export const PARTS = Object.keys(PARTS_OF),
  CHANNELS = [],
  PART = []; // the part each channel belongs to, by number
PARTS.forEach((p, i) =>
  PARTS_OF[p].split(" ").forEach((c) => (CHANNELS.push(c), PART.push(i))),
);
export const C = Object.fromEntries(CHANNELS.map((c, i) => [c, i])),
  SIZE = CHANNELS.length;
// These may go round and round. They are never unwound: 350 degrees and -10 are
// the same place.
export const ROUND = CHANNELS.map((c) =>
  /^(turn|flip|cart|hy|cy|taz|[rl]Toe)$/.test(c),
);
export const ANGLE = CHANNELS.map((c) =>
  /^(turn|flip|cart|taz|tup|[hcn][xyz]|[rl](a[xyz]|el|w[xyz]|Toe|Pitch|Edge|Knee))$/.test(
    c,
  ),
);
// The channel that is this one in a mirror, and whether its sign turns.
const OTHER = CHANNELS.map((c) =>
    /^[rl]([a-z]{2}|[A-Z].*)$/.test(c)
      ? C[(c[0] === "r" ? "l" : "r") + c.slice(1)]
      : C[c],
  ),
  SIGN = CHANNELS.map((c) =>
    /^(turn|cart|side|hy|hz|cy|cz|ny|nz|taz)$/.test(c) ? -1 : 1,
  ),
  PART_OTHER = PARTS.map((p) =>
    PARTS.indexOf(
      /^[rl](arm|fore|wrist|hand|leg)$/.test(p)
        ? (p[0] === "r" ? "l" : "r") + p.slice(1)
        : p,
    ),
  );

// ------------------------------------------------------------- poses
// What a pose may say, and which channels that is.
const LISTS = {
    hips: ["hx", "hy", "hz"],
    chest: ["cx", "cy", "cz"],
    head: ["nx", "ny", "nz"],
    ra: ["rax", "raz", "rel", "ray"],
    la: ["lax", "laz", "lel", "lay"],
    rs: ["rsz", "rsy"],
    ls: ["lsz", "lsy"],
    rw: ["rwx", "rwz", "rwy"],
    lw: ["lwx", "lwz", "lwy"],
    rh: ["rhz", "rhx", "rhy"],
    lh: ["lhz", "lhx", "lhy"],
    r: ["rFwd", "rOut", "rUp"],
    l: ["lFwd", "lOut", "lUp"],
    tool: ["taz", "tup"],
  },
  // Words of a key that are not part of its pose.
  KEY = new Set(["at", "s", "plus", "v", "pin"]);
// How high the joints of Kiri's hips are when she stands with straight legs.
// `high` is a share of this, on every body.
export const STAND = 1.067;
// A pose as [channel, value] pairs.
export function read(p) {
  const out = new Map(),
    put = (c, v) => {
      if (v == null) return;
      if (!Number.isFinite(v)) throw new Error("No number for " + c);
      out.set(C[c], ANGLE[C[c]] ? v * DEG : v);
    };
  for (const k in p) {
    if (KEY.has(k)) continue;
    if (k === "bal") {
      // How much the weight is kept over the skates: sideways, and ahead.
      const [x, z] = Array.isArray(p.bal) ? p.bal : [p.bal, p.bal];
      (put("balx", x), put("balz", z));
    } else if (k === "P") {
      // The hips where they are told to be, balanced or not.
      const [z, x, y] = p.P;
      (put("fwd", z), put("side", x));
      if (y != null) put("high", 1 + y / STAND);
      if (p.bal == null) (put("balx", 0), put("balz", 0));
    } else if (LISTS[k]) {
      if (!Array.isArray(p[k])) throw new Error(k + " wants a list");
      if (p[k].length > LISTS[k].length)
        throw new Error("Too many numbers for " + k);
      p[k].forEach((v, i) => put(LISTS[k][i], v));
    } else if (k in C) put(k, p[k]);
    else throw new Error("A pose has no " + k);
  }
  // A skate on the ground is planted and bears weight unless told otherwise,
  // and a hand that is given a place goes there.
  for (const s of ["r", "l"]) {
    if (p[s] && p[s][2] !== undefined) {
      const down = p[s][2] < 0.004 ? 1 : 0;
      if (p[s + "Plant"] == null) put(s + "Plant", down);
      if (p[s + "Load"] == null) put(s + "Load", down);
    } else if (p[s] && p[s].length === 2) {
      put(s + "Up", 0);
      if (p[s + "Plant"] == null) put(s + "Plant", 1);
      if (p[s + "Load"] == null) put(s + "Load", 1);
    }
    if (p[s + "h"] && p[s + "hw"] == null) put(s + "hw", 1);
  }
  if (p.tool && p.tw == null) put("tw", 1);
  return out;
}
// A pose that stands still, to be laid over another.
export function pose(p) {
  const m = read(p);
  return {
    ch: Uint8Array.from(m.keys()),
    x: Float32Array.from(m.values()),
  };
}
export function lay(o, p, w = 1) {
  const { ch, x } = p;
  for (let i = 0; i < ch.length; i++) mixIn(o, ch[i], x[i], w);
}
function mixIn(o, c, v, w) {
  let b = o[c];
  if (ROUND[c]) b += TAU * Math.round((v - b) / TAU);
  o[c] = b + (v - b) * w;
}
// Adds a pose to another: its numbers say how much more of each there is.
export function add(o, { ch, x }, w = 1) {
  for (let i = 0; i < ch.length; i++) o[ch[i]] += x[i] * w;
}
// The same pose with left and right changed over.
export const turned = (p) => ({
  ch: Uint8Array.from(p.ch, (k) => OTHER[k]),
  x: Float32Array.from(p.x, (v, i) => v * SIGN[p.ch[i]]),
});
const HOLD = new Float32Array(SIZE);
export function mirror(o) {
  HOLD.set(o);
  for (let i = 0; i < SIZE; i++) o[OTHER[i]] = HOLD[i] * SIGN[i];
}

// ------------------------------------------------------------- clips
const PLAIN = { gap: 1, load: 1, after: 1, twist: 1, depth: 1 };
// Hips turn before the chest, and the chest before the fist. That is in the keys of
// a blow; a body with a wider `gap` has more of it, in shares of these seconds.
const AHEAD = {
    root: 0.03,
    hips: 0.035,
    leg: 0.045,
    chest: 0.018,
    fore: -0.01,
    wrist: -0.018,
    tool: -0.012,
  },
  // How fast each part goes through the contact unless the clip says otherwise,
  // against its average speed on the way there: hips have slowed down by then, the
  // hand is at its fastest. Of a kick it is the leg.
  WHIP = {
    root: 0.6,
    hips: 0.5,
    leg: 0.5,
    chest: 0.65,
    head: 0.5,
    arm: 1.1,
    fore: 1.1,
    wrist: 1.4,
    hand: 1.15,
    tool: 1.05,
    other: 0,
  },
  KICK = {
    r: { ...WHIP, arm: 0.5, fore: 0.5, rleg: 1.1 },
    l: { ...WHIP, arm: 0.5, fore: 0.5, lleg: 1.1 },
  };
// Looks a part up by its own name, then by its name without the side, then by
// "arms" and "legs", which are short for everything in them.
const BARE = PARTS.map((p) =>
    p.replace(/^[rl](?=arm|fore|wrist|hand|leg)/, ""),
  ),
  ALL = PARTS.map((p, i) =>
    BARE[i] === p ? p : BARE[i] === "leg" ? "legs" : "arms",
  );
const of = (table, part, none) =>
  table == null
    ? none
    : typeof table === "number"
      ? table
      : (table[PARTS[part]] ?? table[BARE[part]] ?? table[ALL[part]] ?? none);
// What a clip, its hits and its tables may say. A word that nobody reads would
// pass for one that does nothing.
const words = (s) => new Set(s.split(" ")),
  CLIP = words("keys hit lead whip out share end dur charged"),
  ROUNDS = words("keys leg arm body lead"),
  HIT = words(
    "by both up side at s long slide gives far roll fast low back hop",
  ),
  LIMB = words("r l rh lh tool body"),
  PLACES = new Set([...PARTS, ...BARE, ...ALL]);
const only = (o, may, what) => {
  if (o && typeof o === "object")
    for (const k in o) if (!may.has(k)) throw new Error(`${what} has no ${k}`);
};
function check(def, may) {
  only(def, may, "A clip");
  for (const k of ["lead", "whip", "out", "share"])
    only(def[k], PLACES, `The body, for \`${k}\`,`);
  for (const h of def.hit ? [def.hit].flat() : []) {
    only(h, HIT, "A hit");
    if (!LIMB.has(h.by)) throw new Error("Nobody hits with " + h.by);
  }
  for (const [i, k] of (def.keys || []).entries()) {
    only(k.v, PLACES, "The body, for `v`,");
    if (i && k.s == null && k.at == null)
      throw new Error("A key has neither `s` nor `at`: number " + (i + 1));
  }
}
// The slope through each key: as fast as it is on both sides of it, level
// where it turns back. Never overshoots what is written.
function slope(h0, d0, h1, d1) {
  if (d0 * d1 <= 0) return 0;
  const a = 2 * h1 + h0,
    b = h1 + 2 * h0;
  return (a + b) / (a / d0 + b / d1);
}
function track(list, loop) {
  // list: [time, value, speed or null], sorted
  const n = list.length,
    T = [],
    X = [],
    A = [], // slope on the way in
    B = []; // slope on the way out
  for (let i = 0; i < n; i++) {
    const [t, x, v] = list[i];
    let before = i ? list[i - 1] : null,
      after = i < n - 1 ? list[i + 1] : null;
    if (loop && n > 1) {
      if (!before) before = [list[n - 1][0] - 1, list[n - 1][1]];
      if (!after) after = [list[0][0] + 1, list[0][1]];
    }
    const h0 = before ? max(1e-4, t - before[0]) : 0,
      h1 = after ? max(1e-4, after[0] - t) : 0,
      d0 = before ? (x - before[1]) / h0 : 0,
      d1 = after ? (after[1] - x) / h1 : 0;
    let a, b;
    if (v == null) a = b = before && after ? slope(h0, d0, h1, d1) : 0;
    else {
      a = d0 * v;
      // Carries on at that speed as far as the next key lets it.
      b = a * d1 > 0 ? Math.sign(a) * min(abs(a), 3 * abs(d1)) : 0;
    }
    T.push(t);
    X.push(x);
    A.push(a);
    B.push(b);
  }
  if (loop) {
    // Once round in both directions, so that reading needs no wrapping.
    for (const L of [X, A, B]) (L.unshift(L[n - 1]), L.push(L[1]));
    (T.unshift(T[n - 1] - 1), T.push(T[1] + 1));
  }
  return { T, X, A, B };
}
function pack(tracks, more) {
  const ch = [...tracks.keys()],
    from = [0],
    T = [],
    X = [],
    A = [],
    B = [];
  for (const c of ch) {
    const t = tracks.get(c);
    T.push(...t.T);
    X.push(...t.X);
    A.push(...t.A);
    B.push(...t.B);
    from.push(T.length);
  }
  return {
    ch: Uint8Array.from(ch),
    from: Uint16Array.from(from),
    T: Float32Array.from(T),
    X: Float32Array.from(X),
    A: Float32Array.from(A),
    B: Float32Array.from(B),
    share: null, // of each part, for clips that leave some to the skating
    fade: null, // from, to: when each part goes back to it
    free: null, // 1 for each part that does not strike
    ...more,
  };
}
// Parts that do not strike in a blow: they need not be there on time.
const idle = (p, hits) => {
  const arm = /^([rl])(arm|fore|wrist|hand)$/.exec(p);
  return (
    p === "head" ||
    (!!arm &&
      !hits.some(
        (h) =>
          h.both || h.by === arm[1] + "h" || (h.by === "tool" && p[0] === "r"),
      ))
  );
};
// Seconds of a beat: 0 the start, 1 the contact, 2 the end of the blow's
// active time, 3 the end of the recovery.
export const beat = (b, w, a, r) =>
  b <= 1 ? b * w : b <= 2 ? w + (b - 1) * a : w + a + (b - 2) * r;

// Builds a clip. With a move `m` (its w, a and r) keys are at beats, `at`, or
// at seconds, `s`; without one at seconds. `body` is what sort of body it is
// for (ANIM.build): the same keys come out snappy on one and heavy on another.
export function clip(def, m, body = PLAIN) {
  check(def, CLIP);
  const w = m ? m.w : 0,
    a = m ? m.a : 0,
    r = m ? m.r : 0,
    when = (k) =>
      (k.s != null ? k.s : beat(k.at ?? 0, w, a, r)) + (k.plus || 0),
    lists = new Map(),
    keys = def.keys.map((k) => ({ t: when(k), k, p: read(k) }));
  keys.sort((p, q) => p.t - q.t);
  const end = def.end != null ? beat(def.end, w, a, r) : m ? w + a + r : 0,
    last = keys.reduce((t, k) => max(t, k.t), 0),
    dur = max(end, def.dur ?? 0, last);
  // The contacts: most blows have one, at w.
  const hits = def.hit
      ? [def.hit].flat().map((h) => ({ up: null, ...h, s: h.s ?? w }))
      : null,
    late = hits ? hits.at(-1).s : w,
    whip = (hits && KICK[hits[0].by]) || WHIP,
    // Little time is shared out the same way.
    short = m ? min(1, w / 0.14) : 1;
  for (const { t: when, k, p } of keys) {
    const pin =
        k.pin ??
        (m &&
          !k.plus &&
          (k.at === 1 || k.s === w || !!hits?.some((h) => h.s === k.s))),
      // Heavy bodies are late to load, and long in coming back.
      t =
        !m || pin
          ? when
          : when < w
            ? w * (when / w) ** (1 / body.load)
            : when > end || when < late || end <= late
              ? when
              : late +
                (when - late) *
                  lerp(body.after, 1, (when - late) / (end - late));
    for (const [c, v0] of p) {
      let x = v0;
      if (m && c === C.cy && abs(x) < 2.4) x *= body.twist;
      if (m && c === C.high && x < 1) x = 1 - (1 - x) * body.depth;
      const part = PART[c],
        // What is special about this body comes on top of what the clip says.
        more = m ? (body.gap - 1) * of(AHEAD, part, 0) : 0,
        lead = pin ? 0 : (of(def.lead, part, 0) + more) * short,
        v =
          k.v != null
            ? of(k.v, part, null)
            : pin
              ? of(def.whip, part, of(whip, part, 1))
              : null;
      if (!lists.has(c)) lists.set(c, []);
      const list = lists.get(c);
      if (list.length && list.at(-1)[4] === when)
        throw new Error(`Two keys at ${when} have a ${CHANNELS[c]}`);
      list.push([t - lead, x, v, pin, when]);
    }
  }
  // The keys of a blow say how it leans; what it feels is less to the point.
  if (m && !lists.has(C.lean)) lists.set(C.lean, [[0, 0.35, null, false]]);
  const tracks = new Map();
  for (const [c, list] of lists) {
    // A lead may not carry a key past a contact, nor past another key.
    let from = -1;
    for (let i = 0; i < list.length; i++) {
      const q = list[i];
      q[0] = clamp(q[0], 0, dur);
      if (q[3]) {
        for (let j = from + 1; j < i; j++)
          list[j][0] = min(list[j][0], q[0] - 0.01);
        from = i;
      } else if (from >= 0) q[0] = max(q[0], list[from][0] + 0.01);
    }
    for (let i = 1; i < list.length; i++)
      if (list[i][0] < list[i - 1][0] + 0.004 && !list[i][3])
        list[i][0] = list[i - 1][0] + 0.004;
    for (let i = list.length - 1; i > 0; i--)
      if (list[i - 1][0] > list[i][0] - 0.004)
        list[i - 1][0] = list[i][0] - 0.004;
    tracks.set(c, track(list, false));
  }
  const fade =
      def.out == null
        ? null
        : Float32Array.from(
            PARTS.flatMap((_, i) => {
              const from = of(def.out, i, m ? 3 : dur);
              return [min(dur - 0.01, m ? beat(from, w, a, r) : from), dur];
            }),
          ),
    share =
      def.share == null
        ? null
        : Float32Array.from(PARTS.map((_, i) => of(def.share, i, 1)));
  return pack(tracks, {
    dur,
    w,
    share,
    fade,
    loop: false,
    hit: hits,
    charged: def.charged ? pose(def.charged) : null,
    free: hits && Uint8Array.from(PARTS.map((p) => (idle(p, hits) ? 1 : 0))),
    // It ends a whole turn further round than it began.
    spins: abs(lists.get(C.turn)?.at(-1)[1] || 0) > 3,
  });
}
// A motion that goes round: `at` runs from 0 to 1. `leg` and `arm` are the
// right ones over the whole round, the left ones do the same half a round
// later. `body` is written for the first half and mirrored for the second.
export function cycle(def) {
  check(def, ROUNDS);
  const lists = new Map(),
    put = (c, t, x) => {
      if (!lists.has(c)) lists.set(c, []);
      lists.get(c).push([t - Math.floor(t), x, null]);
    };
  for (const [name, half] of [
    ["leg", false],
    ["arm", false],
    ["body", true],
  ])
    for (const k of def[name] || []) {
      if (half && k.at >= 0.5) throw new Error("The body's half ends at 0.5");
      for (const [c, x] of read(k)) {
        const t = k.at - of(def.lead, PART[c], 0);
        put(c, t, x);
        put(OTHER[c], t + 0.5, x * SIGN[c]);
      }
    }
  const tracks = new Map();
  for (const [c, list] of lists) {
    list.sort((p, q) => p[0] - q[0]);
    tracks.set(c, track(list, true));
  }
  return pack(tracks, { dur: 1, w: 0, loop: true });
}
// A motion that goes round and is not the same on both sides: `at` runs from 0
// to 1, and the last key leads on to the first.
export function loop(def) {
  check(def, ROUNDS);
  const lists = new Map();
  for (const k of def.keys)
    for (const [c, x] of read(k)) {
      const t = k.at - of(def.lead, PART[c], 0);
      if (!lists.has(c)) lists.set(c, []);
      lists.get(c).push([t - Math.floor(t), x, null]);
    }
  const tracks = new Map();
  for (const [c, list] of lists) {
    list.sort((p, q) => p[0] - q[0]);
    tracks.set(c, track(list, true));
  }
  return pack(tracks, { dur: 1, w: 0, loop: true });
}
// The same clip for the other side. `held`: a weapon stays in the hand it is
// in, and only goes over to the other side with it.
export function flipped(c, held = false) {
  const at = (L, part) => (L ? L[part] : null),
    HANDS = held ? /^[rl]h[wzxy]$/ : /^$/,
    other = (k) => (HANDS.test(CHANNELS[k]) ? k : OTHER[k]),
    sign = (k) => (held && /^[rl]hx$/.test(CHANNELS[k]) ? -1 : SIGN[k]),
    turn = (v) => {
      const out = Float32Array.from(v);
      for (let i = 0; i < c.ch.length; i++)
        for (let j = c.from[i]; j < c.from[i + 1]; j++) out[j] *= sign(c.ch[i]);
      return out;
    },
    swap = (L, n) => {
      if (!L) return null;
      const out = new Float32Array(L.length);
      for (let i = 0; i < PARTS.length; i++)
        for (let j = 0; j < n; j++)
          out[PART_OTHER[i] * n + j] = at(L, i * n + j);
      return out;
    },
    side = (s) => (s === "r" ? "l" : "r");
  return {
    ...c,
    ch: Uint8Array.from(c.ch, other),
    X: turn(c.X),
    A: turn(c.A),
    B: turn(c.B),
    free: swap(c.free, 1),
    share: swap(c.share, 1),
    fade: swap(c.fade, 2),
    hit:
      c.hit &&
      c.hit.map((h) => ({
        ...h,
        by: /^[rl]h?$/.test(h.by) ? side(h.by[0]) + h.by.slice(1) : h.by,
        side: -(h.side || 0),
        at: h.at && [h.at[0], -h.at[1], h.at[2]],
      })),
    charged: c.charged && turned(c.charged),
  };
}
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
// Lays the clip at time `t` over the pose `o`, as far as `w` says.
export function play(c, t, o, w = 1) {
  const { ch, from, T, X, A, B, share, fade } = c;
  for (let i = 0; i < ch.length; i++) {
    const k = ch[i];
    let j = from[i],
      m = w;
    const n = from[i + 1] - 1;
    if (share) m *= share[PART[k]];
    if (fade) {
      const f = PART[k] * 2;
      if (t > fade[f]) m *= 1 - ease((t - fade[f]) / (fade[f + 1] - fade[f]));
    }
    if (m <= 0) continue;
    let x;
    if (t <= T[j]) x = X[j];
    else if (t >= T[n]) x = X[n];
    else {
      while (T[j + 1] < t) j++;
      const h = T[j + 1] - T[j],
        u = (t - T[j]) / h,
        q = 1 - u;
      x =
        X[j] * q * q * (1 + 2 * u) +
        X[j + 1] * u * u * (3 - 2 * u) +
        h * u * q * (B[j] * q - A[j + 1] * u);
    }
    mixIn(o, k, x, m);
  }
}
