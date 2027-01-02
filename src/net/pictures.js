// What other people's skaters in town are drawn from: pictures of their state, some
// ten a second. Takes one, packs it, reads it, and shows the moment between two.
// Only what differs from a skater who stands there is sent. No DOM.
import { Sim } from "../core/sim.js";
import { boxes, rails, wedges } from "../core/world.js";
import { OTHERS } from "../core/config.js";
import { wrap } from "../core/math.js";
import {
  schema,
  writeIntent,
  readIntent,
  moveById,
  MOVE_IDS,
  MODES,
  INTENT_SIZE,
} from "./wire.js";
const calm = { calm: true, begin() {}, event() {}, tick() {} };
// A skater of no match, with everything a skater has.
export function blank(body) {
  const s = new Sim(() => 0.5);
  s.start([{ id: body, build: { body } }], false, true, calm);
  const [a] = s.team;
  a.bag.fill(null);
  a.gear = null;
  return a;
}
export function take(a) {
  const { nums, bools } = schema(),
    intent = new Float64Array(INTENT_SIZE);
  writeIntent(a.intent, intent);
  return {
    nums: Float64Array.from(nums, (k) => a[k]),
    bools: bools.map((k) => a[k]),
    mode: a.mode,
    wallBox: a.wallBox,
    rail: a.rail,
    move: a.move,
    intent,
  };
}
const SMOOTH = new Set(["x", "y", "z", "vx", "vy", "vz", "speed"]),
  FAR = 12; // metres between two pictures: put there, not skated
// Puts the moment `k` of the way from `p` to `q`, `gap` seconds apart, into `a`.
// Places and clocks run on; whatever jumps has the value of the earlier one.
export function show(a, p, q, k, gap = 1 / OTHERS.rate) {
  const { nums, bools } = schema(),
    at = ["x", "y", "z"].map((n) => nums.indexOf(n));
  if (Math.hypot(...at.map((i) => q.nums[i] - p.nums[i])) > FAR) k = 0;
  for (let j = 0; j < nums.length; j++) {
    const u = p.nums[j],
      d = q.nums[j] - u,
      name = nums[j];
    a[name] =
      name === "yaw"
        ? u + wrap(d) * k
        : SMOOTH.has(name) || Math.abs(d) <= gap * 1.05
          ? u + d * k
          : u;
  }
  for (let j = 0; j < bools.length; j++) a[bools[j]] = p.bools[j];
  for (const n of ["mode", "wallBox", "rail", "move"]) a[n] = p[n];
  readIntent(a.intent, p.intent);
  a.rx = a.x;
  a.ry = a.y;
  a.rz = a.z;
}
const index = (list, v) => (v == null ? 0 : list.indexOf(v) + 1);
const listed = (p) => [
  ...p.nums,
  ...p.bools.map(Number),
  index(MODES, p.mode),
  // The side of a ramp is a wall too.
  index([...boxes, ...wedges], p.wallBox),
  index(rails, p.rail),
  p.move ? index(MOVE_IDS, p.move.id) : 0,
  ...p.intent,
];
let rest = null;
const still = () => (rest ||= listed(take(blank(0))).map(Math.fround));
// [f32 time][f32 x][f32 z][one bit for each value][f32 those that differ]. The first
// three are all the server reads.
export const HEAD = 12;
export function packPicture(p, time) {
  const v = listed(p),
    base = still(),
    bits = (v.length + 7) >> 3,
    full = [];
  const mask = new Uint8Array(bits);
  for (let i = 0; i < v.length; i++) {
    const x = Math.fround(v[i]);
    if (x === base[i]) continue;
    mask[i >> 3] |= 1 << (i & 7);
    full.push(x);
  }
  const out = new Uint8Array(HEAD + bits + full.length * 4),
    view = new DataView(out.buffer),
    { nums } = schema();
  view.setFloat32(0, time);
  view.setFloat32(4, p.nums[nums.indexOf("x")]);
  view.setFloat32(8, p.nums[nums.indexOf("z")]);
  out.set(mask, HEAD);
  full.forEach((x, i) => view.setFloat32(HEAD + bits + i * 4, x));
  return out;
}
// Null if it cannot be one.
export function readPicture(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length),
    base = still(),
    bits = (base.length + 7) >> 3;
  let o = HEAD + bits;
  if (bytes.length < o) return null;
  const v = base.slice();
  for (let i = 0; i < v.length; i++) {
    if (!(bytes[HEAD + (i >> 3)] & (1 << (i & 7)))) continue;
    if (o + 4 > bytes.length) return null;
    const x = view.getFloat32(o);
    o += 4;
    if (!Number.isFinite(x) || Math.abs(x) > 1e6) return null;
    v[i] = x;
  }
  if (o !== bytes.length) return null;
  const { nums, bools } = schema(),
    n = nums.length + bools.length;
  return {
    time: view.getFloat32(0),
    nums: Float64Array.from(v.slice(0, nums.length)),
    bools: v.slice(nums.length, n).map((x) => x === 1),
    mode: MODES[v[n] - 1] ?? "ground",
    wallBox: [...boxes, ...wedges][v[n + 1] - 1] ?? null,
    rail: rails[v[n + 2] - 1] ?? null,
    move: moveById(MOVE_IDS[v[n + 3] - 1]),
    intent: Float64Array.from(v.slice(n + 4)),
  };
}
