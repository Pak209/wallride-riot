// Turns a running match into a small packet and back. Everything that changes
// what happens next is in here; looks and tallies that only the host needs are
// not. Fields come from a freshly started match, so new ones join by themselves.
import { Sim, newIntent } from "../core/sim.js";
import { boxes, rails, wedges } from "../core/world.js";
import { STUNTS } from "../core/config.js";
import { newRush } from "../core/rush.js";
import { newTrap } from "../items/gadgets.js";
import { MOVES } from "../combat/moves.js";
import { WEAPON, ITEMS } from "../items/bag.js";
import { RING_MOVE, PELLET_MOVE } from "../weapons/weapons.js";

const ALL = { ...MOVES, ring: RING_MOVE, pellet: PELLET_MOVE },
  KINDS = [...Object.keys(WEAPON), ...Object.keys(ITEMS)];
export const MOVE_IDS = Object.keys(ALL);
export const moveById = (id) => (Object.hasOwn(ALL, id) ? ALL[id] : null);

// Button presses count once; held keys carry on when a packet is late.
export const TAPS = [
  "jump",
  "light",
  "heavy",
  "dodge",
  "parry",
  "spin",
  "signature",
  "gear",
  "reverse",
  "lock",
  "auto",
  "next",
  "quick",
  "drop",
  "call",
  "gadget",
];
const FLAGS = Object.keys(newIntent()).filter(
  (k) => typeof newIntent()[k] === "boolean",
);
export const INTENT_SIZE = 6;
export function writeIntent(I, out, o = 0) {
  let f = 0;
  for (let i = 0; i < FLAGS.length; i++) if (I[FLAGS[i]]) f |= 1 << i;
  out[o] = f;
  out[o + 1] = I.steer;
  out[o + 2] = I.look;
  out[o + 3] = I.aim == null ? 99 : I.aim;
  out[o + 4] = I.slot;
  out[o + 5] = I.trick;
}
const within = (v, m) => (v > -m ? (v < m ? v : m) : v <= -m ? -m : 0); // NaN is 0
export function readIntent(I, src, o = 0) {
  const f = src[o] | 0;
  for (let i = 0; i < FLAGS.length; i++) I[FLAGS[i]] = !!(f & (1 << i));
  I.steer = within(src[o + 1], 1);
  I.look = within(src[o + 2], 1);
  I.aim = src[o + 3] > 90 ? null : within(src[o + 3], 7);
  I.slot = within(src[o + 4], 5) | 0;
  I.trick = Math.max(0, within(src[o + 5], STUNTS.length - 1) | 0);
}
export function clearTaps(I) {
  for (const k of TAPS) I[k] = false;
  I.slot = I.trick = 0;
  I.look = 0;
}

let fields = null;
export function schema() {
  if (fields) return fields;
  const s = new Sim(() => 0.5);
  s.start(
    [0, 1, 2, 3].map((id) => ({ id })),
    false,
    true,
  );
  const a = s.team[0],
    of = (o, t) => Object.keys(o).filter((k) => typeof o[k] === t);
  return (fields = {
    nums: of(a, "number").filter((k) => k !== "id" && k !== "body"),
    bools: of(a, "boolean").filter((k) => k !== "bot"),
    shotNums: of(a.shot, "number"),
    tally: of(a.tally, "number"),
  });
}
export const MODES = ["ground", "air", "wall", "grind"];
const RUSH_NUMS = ["kind", "wait", "left", "next", "x", "y", "z", "safe"],
  DRONE_NUMS = Object.keys(newRush().drones[0]).filter((k) => k !== "live");
const TRAP_NUMS = Object.keys(newTrap()).filter((k) => k !== "live");
const ACTORS = ["tgt", "lastHit", "lock"];
// One reader and one writer share this walk, so they cannot disagree.
function walk(sim, io) {
  const { nums, bools, shotNums, tally } = schema(),
    team = sim.team,
    who = (o, k) => {
      const i = io.n(o[k] ? team.indexOf(o[k]) + 1 : 0);
      if (io.reading) o[k] = team[i - 1] || null;
    },
    num = (o, k) => {
      const v = io.n(o[k]);
      if (io.reading) o[k] = v;
    },
    bool = (o, k) => {
      const v = io.n(o[k] ? 1 : 0);
      if (io.reading) o[k] = v === 1;
    },
    pick = (o, k, list) => {
      const i = io.n(o[k] == null ? 0 : list.indexOf(o[k]) + 1);
      if (io.reading) o[k] = list[i - 1] ?? null;
    };
  num(sim, "time");
  num(sim, "zone");
  bool(sim, "over");
  bool(sim, "byTurf");
  who(sim, "winner");
  who(sim.goals, "leader");
  num(sim.goals, "hold");
  for (const t of sim.goals.tags) who(t, "owner");
  // A team match has a clock and rounds of its own.
  const rules = sim.script?.online ? sim.script : null;
  if (rules) {
    for (const k of rules.numbers) num(rules, k);
    for (const k of [0, 1]) num(rules.rounds, k);
  }
  for (const a of team) {
    // Whoever is out already falls on every screen by himself (falls.js): he
    // would lie in the air if he landed where the host's picture has him land.
    const out = !a.hp,
      { mode, yaw, stun, stunMax } = a;
    for (const k of nums) num(a, k);
    for (const k of bools) bool(a, k);
    for (const k of ACTORS) who(a, k);
    pick(a, "mode", MODES);
    if (io.reading && out && !a.hp)
      Object.assign(a, { mode, yaw, stun, stunMax });
    pick(a, "wallBox", boxes);
    // The side of a ramp is no box, and only its number tells which ramp it is.
    // Without it he would be put to the outer wall.
    if (io.reading && a.wallId >= 1000)
      a.wallBox ??= wedges[(a.wallId - 1000) >> 1] ?? null;
    pick(a, "rail", rails);
    const m = io.n(a.move ? MOVE_IDS.indexOf(a.move.id) + 1 : 0);
    if (io.reading) a.move = m ? ALL[MOVE_IDS[m - 1]] : null;
    pick(a, "gear", KINDS);
    for (const k of shotNums) num(a.shot, k);
    bool(a.shot, "live");
    bool(a.shot, "back");
    bool(a.shot, "turned");
    who(a.shot, "target");
    for (const k of tally) num(a.tally, k);
    for (let i = 0; i < a.bag.length; i++) {
      const s = a.bag[i],
        kind = io.n(s ? KINDS.indexOf(s.kind) + 1 : 0);
      if (!kind) {
        if (io.reading) a.bag[i] = null;
        continue;
      }
      const q = io.reading ? (a.bag[i] = s || {}) : s;
      q.kind = KINDS[kind - 1];
      num(q, "tier");
      num(q, "uses");
      num(q, "max");
      bool(q, "own");
      num(q, "cool");
    }
    if (io.reading) {
      for (let i = 0; i < INTENT_SIZE; i++) five[i] = io.n(0);
      readIntent(a.intent, five);
    } else {
      writeIntent(a.intent, five);
      for (let i = 0; i < INTENT_SIZE; i++) io.n(five[i]);
    }
  }
  const r = sim.rush;
  for (const k of RUSH_NUMS) num(r, k);
  who(r, "holder");
  for (let i = 0; i < r.path.length; i++) {
    const g = io.n(r.path[i] + 1);
    if (io.reading) r.path[i] = g - 1;
  }
  for (const d of r.drones) {
    bool(d, "live");
    if (d.live) for (const k of DRONE_NUMS) num(d, k);
  }
  for (let i = 0; i < team.length; i++) {
    const t = sim.traps[i];
    bool(t, "live");
    if (t.live) for (const k of TRAP_NUMS) num(t, k);
  }
  for (const q of sim.pellets) {
    bool(q, "live");
    if (!q.live) continue;
    for (const k of ["x", "y", "z", "vx", "vy", "vz", "age", "tier"]) num(q, k);
    who(q, "owner");
  }
  for (const d of sim.drops) {
    const code = io.n(
      KINDS.indexOf(d.type) + 1 + d.tier * 16 + (d.fresh ? 256 : 0),
    );
    if (io.reading) {
      d.type = KINDS[(code & 15) - 1] ?? null;
      d.tier = (code >> 4) & 15;
      d.fresh = code > 255;
    }
    num(d, "ready");
  }
}
const five = new Float64Array(INTENT_SIZE),
  MAX = 4096,
  vals = new Float64Array(MAX);
// Most values are zero, so only a mark says so and the rest are sent.
// Layout: [u32 ack][u16 count][one bit for each value][f32 non-zero values].
export function pack(sim, ack = 0) {
  let n = 0,
    full = 0;
  walk(sim, {
    reading: false,
    n(v) {
      if (n >= MAX) throw Error("Match state is too big");
      vals[n++] = v;
      if (v) full++;
      return v;
    },
  });
  const bits = (n + 7) >> 3,
    out = new Uint8Array(6 + bits + full * 4),
    view = new DataView(out.buffer);
  view.setUint32(0, ack);
  view.setUint16(4, n);
  let o = 6 + bits;
  for (let i = 0; i < n; i++)
    if (vals[i]) {
      out[6 + (i >> 3)] |= 1 << (i & 7);
      view.setFloat32(o, vals[i]);
      o += 4;
    }
  return out;
}
export const setAck = (packet, ack) =>
  new DataView(packet.buffer, packet.byteOffset).setUint32(0, ack);
export const ackOf = (packet) =>
  new DataView(packet.buffer, packet.byteOffset).getUint32(0);
// Match time comes first and is only zero before the first tick.
export function timeOf(packet) {
  const view = new DataView(packet.buffer, packet.byteOffset, packet.length),
    bits = (view.getUint16(4) + 7) >> 3;
  return packet[6] & 1 ? view.getFloat32(6 + bits) : 0;
}
// Puts a packet into `sim`, which must have been started with the same team on
// the same arena.
export function unpack(sim, packet) {
  const view = new DataView(packet.buffer, packet.byteOffset, packet.length),
    n = view.getUint16(4);
  let i = 0,
    o = 6 + ((n + 7) >> 3);
  walk(sim, {
    reading: true,
    n() {
      if (i >= n) throw Error("Packet is too short");
      const on = packet[6 + (i >> 3)] & (1 << (i & 7));
      i++;
      if (!on) return 0;
      o += 4;
      return view.getFloat32(o - 4);
    },
  });
  if (i !== n) throw Error("Packet does not fit this match");
}

// What happened, for sounds and effects.
export function packEvent(sim, e) {
  const who = (a) => (a ? sim.team.indexOf(a) : -1),
    b = who(e.b);
  let d = e.data;
  if (d && typeof d === "object")
    d =
      moveById(d.id) === d
        ? { m: d.id }
        : e.type === "tag"
          ? { g: d.id }
          : { q: [d.x, d.y, d.z].map((v) => Math.round(v * 100) / 100) };
  return [
    e.type,
    who(e.a),
    b < 0 && e.b ? -2 - sim.drops.indexOf(e.b) : b,
    d ?? null,
    Math.round(e.n * 100) / 100,
  ];
}
export function readEvent(sim, [type, a, b, d, n]) {
  const q = d && typeof d === "object" ? d : null,
    data = !q
      ? d
      : q.m
        ? moveById(q.m)
        : q.q
          ? { x: +q.q[0], y: +q.q[1], z: +q.q[2] }
          : sim.goals.tags[q.g];
  return {
    type,
    a: sim.team[a] || null,
    b: (b <= -2 ? sim.drops[-2 - b] : sim.team[b]) || null,
    data,
    n: +n || 0,
  };
}
