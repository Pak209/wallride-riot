// Test builds only (build.cjs --debug): how many skaters in town does this device
// bear? `?others=20` puts so many in town beside the player. They ride about as a
// server would show them: from pictures of their state, ten a second. Four ways of
// drawing them are measured one after the other, and the numbers are shown and
// sent to tools/phone.cjs, if the page came from there.
import { Sim } from "../core/sim.js";
import { OTHERS } from "../core/config.js";
import { groundAt } from "../core/world.js";
import { route, way } from "../core/nav.js";
import { hypot, atan2, wrap, floor, min, max } from "../core/math.js";
import { schema } from "../net/wire.js";
import { Others } from "../effects/others.js";

const LONG = 20, // seconds of a tape
  SPREAD = 32, // metres round the middle of town in which they ride
  TAPE = 1 / OTHERS.rate,
  WARM = 2.5, // seconds of each way that do not count
  EACH = 8,
  KINDS = ["mode", "wallBox", "rail", "move"];
// Rides to one place after the other. Nobody has anything against anybody.
const rides = () => {
  const to = new Map(),
    no = () => {};
  return {
    town: true,
    live: true,
    turf: false,
    begin: no,
    event: no,
    tick: no,
    intent(a, I, sim, dt) {
      for (const k in I) if (typeof I[k] === "boolean") I[k] = false;
      I.steer = I.look = I.slot = I.trick = 0;
      let g = to.get(a);
      if (!g || hypot(g.x - a.x, g.z - a.z) < 4 || (g.left -= dt) < 0) {
        const t = sim.random() * 6.283,
          r = (0.25 + 0.75 * sim.random()) * SPREAD;
        g = { x: Math.sin(t) * r, z: Math.cos(t) * r, left: 9 };
        to.set(a, g);
      }
      const known = route(a, g.x, groundAt(g.x, g.z, 0.5), g.z);
      if (!known) g.left -= dt * 6;
      I.aim = atan2((known ? way.x : g.x) - a.x, (known ? way.z : g.z) - a.z);
      I.push = true;
      I.boost = sim.random() < 0.3;
      I.jump =
        a.mode === "ground" && ((known && way.leap) || sim.random() < 0.004);
      return true;
    },
  };
};
// What each of `n` skaters does for LONG seconds, as pictures of their state.
function record(n) {
  const tapes = [],
    { nums, bools } = schema();
  let seed = 7;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  while (tapes.length < n) {
    const sim = new Sim(random),
      team = [0, 1, 2, 3].map((id) => ({ id })),
      mine = team.map((a) => ({ a, shots: [] }));
    sim.start(team, false, true, rides());
    for (const a of team) {
      const t = random() * 6.283,
        r = random() * SPREAD;
      a.x = a.px = Math.sin(t) * r;
      a.z = a.pz = Math.cos(t) * r;
      a.y = a.py = groundAt(a.x, a.z, 0.5);
      a.bag.fill(null);
      a.gear = null;
    }
    for (let i = 0; i < (LONG + 1) * 60; i++) {
      sim.tick(1 / 60);
      sim.events.length = 0;
      if (i < 60 || i % 6) continue;
      for (const { a, shots } of mine) {
        const s = {
          nums: Float64Array.from(nums, (k) => a[k]),
          bools: bools.map((k) => a[k]),
          intent: { ...a.intent },
        };
        for (const k of KINDS) s[k] = a[k];
        shots.push(s);
      }
    }
    tapes.push(...mine);
  }
  tapes.length = n;
  return tapes;
}
// Puts a moment of a tape into its skater. Places and clocks run on between two
// pictures; whatever jumps has the value of the earlier one.
function show({ a, shots }, t) {
  const { nums, bools } = schema(),
    at = (t / TAPE) % (shots.length - 1),
    i = floor(at),
    k = at - i,
    p = shots[i],
    q = shots[i + 1];
  for (let j = 0; j < nums.length; j++) {
    const u = p.nums[j],
      d = q.nums[j] - u,
      name = nums[j];
    a[name] =
      name === "yaw"
        ? u + wrap(d) * k
        : SMOOTH.has(name) || Math.abs(d) <= TAPE * 1.05
          ? u + d * k
          : u;
  }
  for (let j = 0; j < bools.length; j++) a[bools[j]] = p.bools[j];
  for (const k of KINDS) a[k] = p[k];
  Object.assign(a.intent, p.intent);
  a.rx = a.x;
  a.ry = a.y;
  a.rz = a.z;
}
const SMOOTH = new Set(["x", "y", "z", "vx", "vy", "vz", "speed"]);

const whole = { most: 99, within: 1e9, mesh: 0, every: 1, hair: true },
  light = { ...whole, mesh: 2, hair: false };
const WAYS = [
  { id: "nobody", name: "Nobody else", levels: null },
  { id: "levels", name: "As planned", levels: OTHERS.levels },
  { id: "light", name: "Lightest bodies, every pose", levels: [light] },
  { id: "whole", name: "Everybody in full", levels: [whole] },
];
export class Bench {
  constructor(n, colors, renderer) {
    this.n = n;
    this.renderer = renderer;
    this.others = new Others();
    const from = performance.now();
    this.tapes = record(n);
    for (const [i, t] of this.tapes.entries()) {
      t.ahead = i * 1.37;
      this.others.add(t.a, colors[t.a.id]);
    }
    this.made = Math.round(performance.now() - from);
    this.way = 0;
    this.t = this.seen = 0;
    this.rows = [];
    this.gaps = [];
    this.work = [];
    this.drew = [];
    this.box = document.createElement("div");
    this.box.style.cssText =
      "position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);z-index:99;background:#140d24e6;color:#ffefcc;font:600 13px/1.5 ui-monospace,Menlo,monospace;padding:8px 14px;border-radius:8px;white-space:pre;pointer-events:none";
    document.body.append(this.box);
    this.write();
  }
  // Once a picture, before the scene is drawn.
  update(dt, clock, camera) {
    const { levels } = WAYS[this.way];
    if (!levels) {
      for (const { a } of this.others.list)
        a.root.visible = a.pad.visible = false;
      return;
    }
    this.others.levels = levels;
    // Every way is measured in the same moments of the rides.
    const at = this.done ? clock : this.t;
    for (const t of this.tapes) show(t, at + t.ahead);
    this.others.update(dt, clock, camera);
  }
  // At the end of each picture: milliseconds since the one before, and of work.
  count(gap, work) {
    if (this.done) return;
    this.t += gap / 1000;
    if (this.t > WARM && gap < 1000) {
      this.gaps.push(gap);
      this.work.push(work);
      this.drew.push(this.renderer.info.render.triangles);
      this.seen += this.others.seen;
    }
    if (this.t < WARM + EACH) return;
    const mean = (l) => l.reduce((a, b) => a + b, 0) / max(1, l.length),
      slow = (l) =>
        [...l].sort((a, b) => a - b)[min(l.length - 1, floor(l.length * 0.95))];
    this.rows.push({
      id: WAYS[this.way].id,
      fps: +(1000 / mean(this.gaps)).toFixed(1),
      slow: +slow(this.gaps).toFixed(1),
      work: +mean(this.work).toFixed(1),
      triangles: Math.round(mean(this.drew) / 1000),
      seen: Math.round(this.seen / max(1, this.gaps.length)),
    });
    this.t = this.seen = 0;
    this.gaps.length = this.work.length = this.drew.length = 0;
    this.way++;
    if (this.way === WAYS.length) {
      this.done = true;
      this.way = 1; // and so it stays, to skate about in
      this.send();
    }
    this.write();
  }
  write(more = "") {
    const pad = (s, n) => String(s).padStart(n),
      rows = this.rows.map(
        (r) =>
          WAYS.find((w) => w.id === r.id).name.padEnd(28) +
          pad(r.fps, 6) +
          pad(r.slow, 8) +
          pad(r.work, 8) +
          pad(r.triangles + "k", 8),
      );
    this.box.textContent =
      (this.done
        ? "Done. " + this.n + " others" + more
        : `${this.n} others: test ${this.way + 1} of ${WAYS.length}, hands off please`) +
      (rows.length
        ? "\n" +
          " ".repeat(28) +
          "   fps slow ms work ms    tris\n" +
          rows.join("\n")
        : "");
  }
  send() {
    const { width, height } = this.renderer.domElement;
    this.result = {
      others: this.n,
      made: this.made,
      size: [width, height],
      touch: navigator.maxTouchPoints > 0,
      rows: this.rows,
    };
    if (!location.protocol.startsWith("http")) return;
    fetch("/report", { method: "POST", body: JSON.stringify(this.result) })
      .then((r) => this.write(r.ok ? ", and the numbers are sent" : ""))
      .catch(() => {});
  }
}
