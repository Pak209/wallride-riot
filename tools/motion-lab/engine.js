// Plays a scenario of scenarios.js in the real simulation, draws it with the
// real animators the way game.js does (interpolation, hit-stop, slow motion),
// and writes down where everything is. Runs in Node and in a page.
import * as T from "three";
import { scene, skater } from "@repo/art.js";
import { Sim } from "@repo/src/core/sim.js";
import * as World from "@repo/src/core/world.js";
import { MOVE, COMBAT } from "@repo/src/core/config.js";
import { MOVES } from "@repo/src/combat/moves.js";
import { RetargetAnimator } from "@repo/src/animation/retarget.js";
import * as Poses from "@repo/src/animation/poses.js";
import { loadModel } from "@repo/src/characters/models.js";
import { Loot } from "@repo/src/effects/loot.js";
import { loadItems } from "@repo/src/effects/item-models.js";
import { newSlot, sync } from "@repo/src/items/bag.js";
import { Input } from "@repo/src/core/input.js";
import { ChaseCamera } from "@repo/src/camera/camera.js";
import { STAGE, LANE, EDGE } from "./stage.js";
import { SCENARIOS } from "./scenarios.js";

export { T, scene, World, MOVES, SCENARIOS, ChaseCamera, LANE, EDGE };
export const NAMES = ["Kiri", "Bo", "Juno", "Vale"];
export const COLORS = [0xffbb19, 0xff2470, 0x12cddf, 0x9751eb];
const USE_TIME = Poses.USE_TIME ?? 0.62,
  { abs, sin, cos, min, max, PI, hypot } = Math,
  V = new T.Vector3(),
  Q = new T.Quaternion();
World.MAPS.push(STAGE);

// ------------------------------------------------------------- the skaters
export const roster = COLORS.map((c, i) => skater(i, c));
export const loot = new Loot(scene, [], roster);
export const anims = [];
export const skates = []; // for each skater, for each side: points on the wheels
export const flesh = []; // for each skater: how thick each part of the body is
export const rests = []; // for each skater: the bones of the rest pose
export const hinges = []; // for each limb: skin in front of the elbow or knee, and behind
let items = null;
export async function load(ids) {
  items ??= loadItems().then(
    (m) => loot.adopt(m),
    () => {},
  );
  await Promise.all([
    items,
    ...ids.map(async (i) => {
      if (anims[i]) return;
      const m = await loadModel(i, COLORS[i]);
      anims[i] = new RetargetAnimator(roster[i], m.model, m.height);
      anims[i].tall = m.height;
      measureBody(i);
      swingTest(i);
    }),
  ]);
}
export const meshOf = (i) => {
  let m = null;
  anims[i].model.traverse((o) => o.isSkinnedMesh && (m = o));
  return m;
};
// Every bone the lab writes down, in order.
export const boneList = (i) => {
  const b = anims[i].bones,
    list = [["hips", b.hips]];
  b.spine.forEach((s, k) => list.push(["spine" + k, s]));
  list.push(["head", b.head]);
  b.sides.forEach((l, s) => {
    for (const k of ["arm", "elbow", "hand", "leg", "knee", "foot"])
      list.push([(s ? "L." : "R.") + k, l[k]]);
  });
  return list;
};
// Bones, then skin. A renderer does this before it draws. In Node nothing is
// drawn, and the skin is read all the same.
function settle(i) {
  roster[i].root.updateMatrixWorld(true);
  meshOf(i).skeleton.update();
}
// A skin that stays behind when its bones move would pass as a skater who
// stands like a rock. Better no figures than such ones.
function swingTest(i) {
  const { leg } = anims[i].bones.sides[0],
    was = leg.quaternion.clone(),
    from = wheels(i, 0);
  leg.quaternion.multiply(Q.setFromAxisAngle(V.set(1, 0, 0), 0.5));
  settle(i);
  const to = wheels(i, 0),
    way = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  leg.quaternion.copy(was);
  settle(i);
  if (way < 0.2)
    throw Object.assign(
      new Error(
        `The skin of skater ${i} does not follow its bones: the leg swung, the wheels moved ${(way * 100).toFixed(1)} cm. See settle() in tools/motion-lab/engine.js.`,
      ),
      { plain: true },
    );
}
// The rest pose tells where the wheels touch and how thick the limbs are.
function measureBody(i) {
  const an = anims[i];
  settle(i);
  const mesh = meshOf(i),
    bones = mesh.skeleton.bones,
    pos = mesh.geometry.attributes.position,
    ix = mesh.geometry.attributes.skinIndex,
    wt = mesh.geometry.attributes.skinWeight,
    n = pos.count,
    P = new Float32Array(n * 3),
    own = new Uint8Array(n);
  for (let v = 0; v < n; v++) {
    mesh.getVertexPosition(v, V).applyMatrix4(mesh.matrixWorld);
    V.toArray(P, v * 3);
    let top = 0;
    for (let k = 1; k < 4; k++)
      if (wt.getComponent(v, k) > wt.getComponent(v, top)) top = k;
    own[v] = ix.getComponent(v, top);
  }
  const under = (bone, root) => {
    for (let o = bone; o; o = o.parent) if (o === root) return true;
    return false;
  };
  // Wheels: in slices along the skate, the lowest point of the skin.
  skates[i] = an.bones.sides.map((l) => {
    const mine = bones.map((b) => under(b, l.foot)),
      list = [];
    for (let v = 0; v < n; v++) if (mine[own[v]]) list.push(v);
    let floor = Infinity,
      z0 = Infinity,
      z1 = -Infinity;
    for (const v of list) floor = min(floor, P[v * 3 + 1]);
    const low = list.filter((v) => P[v * 3 + 1] < floor + 0.025);
    for (const v of low) {
      z0 = min(z0, P[v * 3 + 2]);
      z1 = max(z1, P[v * 3 + 2]);
    }
    const cut = 4,
      best = Array(cut).fill(-1);
    for (const v of low) {
      const k = min(cut - 1, (((P[v * 3 + 2] - z0) / (z1 - z0)) * cut) | 0);
      if (best[k] < 0 || P[v * 3 + 1] < P[best[k] * 3 + 1]) best[k] = v;
    }
    const pick = best.filter((v) => v >= 0);
    return {
      at: pick, // vertices, from heel to toe
      rest: pick.map((v) => Array.from(P.subarray(v * 3, v * 3 + 3))),
      // Not every wheel of a model touches the floor at rest.
      lift: pick.map((v) => P[v * 3 + 1] - floor),
      floor,
    };
  });
  // Limbs: how far the skin is from the line between two joints.
  const at = (o) => o.getWorldPosition(new T.Vector3()),
    thick = (from, to, roots, not = []) => {
      const A = at(from),
        B = to.isVector3 ? to : at(to),
        d = B.clone().sub(A),
        len = d.lengthSq(),
        r = [];
      const mine = bones.map(
        (b) => roots.some((q) => under(b, q)) && !not.some((q) => under(b, q)),
      );
      for (let v = 0; v < n; v++) {
        if (!mine[own[v]]) continue;
        V.fromArray(P, v * 3).sub(A);
        const t = V.dot(d) / len;
        if (t < 0.1 || t > 0.9) continue;
        r.push(V.addScaledVector(d, -t).length());
      }
      r.sort((x, y) => x - y);
      return r.length ? r[(r.length * 0.6) | 0] : 0.05;
    };
  const b = an.bones,
    R = b.sides[0],
    top = b.spine[b.spine.length - 1],
    crown = at(b.head).add(new T.Vector3(0, 0.2, 0));
  // The trunk is wider than deep: half its width and half its depth.
  const core = bones.map(
      (o) =>
        under(o, b.hips) &&
        ![b.head, ...b.sides.flatMap((l) => [l.arm, l.leg])].some((q) =>
          under(o, q),
        ),
    ),
    low = at(b.hips).y,
    high = at(top).y,
    xs = [],
    zs = [];
  for (let v = 0; v < n; v++) {
    const y = P[v * 3 + 1];
    if (!core[own[v]] || y < low || y > high) continue;
    xs.push(P[v * 3]);
    zs.push(P[v * 3 + 2]);
  }
  xs.sort((x, y) => x - y);
  zs.sort((x, y) => x - y);
  const spread = (l) =>
      (l[(l.length * 0.95) | 0] - l[(l.length * 0.05) | 0]) / 2,
    list = boneList(i),
    rest = { P: [], R: [] };
  list.forEach(([, o], k) => {
    at(o).toArray(rest.P, k * 3);
    o.getWorldQuaternion(Q).toArray(rest.R, k * 4);
  });
  rests[i] = rest;
  // Which side of an elbow or a knee is its front is read from the skin.
  hinges[i] = b.sides.map((l) =>
    [
      [l.arm, l.elbow, l.hand],
      [l.leg, l.knee, l.foot],
    ].map(([a, m, e]) => {
      const A = at(m),
        d = at(e).sub(at(a)).normalize(),
        near = [[], []],
        mine = bones.map((o) => under(o, a) && !under(o, e)),
        ahead = new T.Vector3(0, 0, 1).addScaledVector(d, -d.z).normalize();
      for (let v = 0; v < n; v++) {
        if (!mine[own[v]]) continue;
        V.fromArray(P, v * 3).sub(A);
        const t = V.dot(d);
        if (Math.abs(t) > 0.035) continue;
        const c = V.addScaledVector(d, -t).normalize().dot(ahead);
        if (c > 0.85) near[0].push(v);
        if (c < -0.85) near[1].push(v);
      }
      // Four on each side are enough.
      return near.map((l) =>
        l.filter((v, k) => k % Math.max(1, Math.floor(l.length / 4)) === 0),
      );
    }),
  );
  flesh[i] = {
    wide: spread(xs),
    deep: spread(zs),
    upperArm: thick(R.arm, R.elbow, [R.arm], [R.elbow]),
    foreArm: thick(R.elbow, R.hand, [R.elbow], [R.hand]),
    thigh: thick(R.leg, R.knee, [R.leg], [R.knee]),
    shin: thick(R.knee, R.foot, [R.knee], [R.foot]),
    trunk: thick(
      b.hips,
      top,
      [b.hips],
      [b.head, ...b.sides.flatMap((l) => [l.arm, l.leg])],
    ),
    head: thick(b.head, crown, [b.head]),
  };
}
// From the back of an elbow or knee to its front, as the skin has it now.
function front(i, side, leg) {
  const mesh = meshOf(i),
    d = [0, 0, 0];
  hinges[i][side][leg].forEach((l, k) =>
    l.forEach((v) => {
      mesh.getVertexPosition(v, V).applyMatrix4(mesh.matrixWorld);
      const w = (k ? -1 : 1) / l.length;
      d[0] += V.x * w;
      d[1] += V.y * w;
      d[2] += V.z * w;
    }),
  );
  return d;
}
// Where the wheels of one skate are now, heel to toe, into `out`.
export function wheels(i, side, out = [], from = 0) {
  const mesh = meshOf(i),
    s = skates[i][side];
  s.at.forEach((v, k) =>
    mesh
      .getVertexPosition(v, V)
      .applyMatrix4(mesh.matrixWorld)
      .toArray(out, from + k * 3),
  );
  return out;
}
// Handle and tip of whatever is in the hand, or null.
const ENDS = {
  BAT: [0, 1.1],
  STICK: [0, 1.4],
  KNUCKLES: [0, 0.3],
  BOOMERANG: [0, 0.5],
  SLINGSHOT: [0, 0.45],
};
const tips = {};
export function weaponEnds(a, out) {
  const o = loot.held[a.id];
  if (!o.visible || a.shot.live) return null;
  // The tip is the far end of the model itself, along its handle.
  const kind = o.kind || a.gear;
  if (!tips[kind + o.geometry.id]) {
    o.geometry.computeBoundingBox();
    tips[kind + o.geometry.id] = o.geometry.boundingBox.max.y;
  }
  const e = ENDS[kind] || [0, 0.5];
  V.set(0, e[0], 0).applyMatrix4(o.matrixWorld).toArray(out, 0);
  V.set(0, tips[kind + o.geometry.id] || e[1], 0)
    .applyMatrix4(o.matrixWorld)
    .toArray(out, 3);
  return out;
}

// ------------------------------------------------------------- the controls
const KEY = {
  boost: "ShiftLeft",
  jump: "Space",
  light: "KeyJ",
  heavy: "KeyK",
  guard: "KeyF",
  dodge: "KeyC",
  spin: "KeyQ",
  gear: "KeyE",
  special: "KeyR",
  item: "Digit4",
  left: "KeyA",
  right: "KeyD",
  up: "KeyW",
  back: "KeyS",
};
// Presses keys for one skater, through the game's own Input, so that taps,
// holds and the guard's delay are those of a player.
class Hands {
  constructor(a, take) {
    this.a = a;
    this.take = take;
    this.input = new Input();
    this.cam = 0;
    this.ends = [];
    this.spin = 0;
  }
  // The stick towards `yaw`, or let go. `turning`: radians a second.
  go(yaw, turning = 0) {
    this.cam = yaw;
    this.spin = turning;
    this.input.down(KEY.up);
  }
  rest() {
    this.spin = 0;
    this.input.up(KEY.up);
  }
  hold(k) {
    this.input.down(KEY[k]);
  }
  drop(k) {
    this.input.up(KEY[k]);
  }
  tap(k, time = 0.08) {
    this.input.down(KEY[k]);
    this.ends.push([
      KEY[k],
      this.take.ticks + max(1, Math.round(time * this.take.rate)),
    ]);
  }
  // A cruising speed other than the game's: faster or slower wheels.
  pace(v, boost = false) {
    this.a.prof.top = v / (boost ? MOVE.boost : MOVE.push);
    this.a.power = 100;
    this.keep = boost;
    if (boost) this.hold("boost");
  }
  at(x, z, yaw = 0, v = 0, y = null) {
    const a = this.a;
    y ??= World.groundAt(x, z, 99);
    Object.assign(a, { x, z, y, yaw, px: x, py: y, pz: z, speed: v });
    a.rx = x;
    a.ry = y;
    a.rz = z;
    a.vx = sin(yaw) * v;
    a.vz = cos(yaw) * v;
    a.vy = 0;
    a.mode = "ground";
    this.cam = yaw;
  }
  gear(kind, tier = 0) {
    const a = this.a;
    a.bag[1] = newSlot(a, kind, tier);
    a.bag[1].uses = a.bag[1].max = 99;
    a.hand = 1;
    sync(a);
  }
  bare() {
    this.a.bag[1] = null;
    this.a.hand = 0;
    sync(this.a);
  }
  bag(kind) {
    this.a.bag[3] = newSlot(this.a, kind, 0);
  }
  press() {
    const t = this.take.ticks;
    for (const e of this.ends) if (e[1] <= t && e[1] >= 0) this.input.up(e[0]);
    this.ends = this.ends.filter((e) => e[1] > t);
    this.cam += this.spin / this.take.rate;
    if (this.keep) this.a.power = 100;
    this.input.read(this.a.intent, this.a, this.cam, this.take.sim.time);
  }
}

// ------------------------------------------------------------- one run
const dice = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
export class Take {
  // `hz` is how often the screen draws. When it draws once a tick, or less,
  // every frame shows the newest one; else the game's own accumulator decides.
  // `rate`: ticks a second. The game has 60; more show the true curves.
  // `phase`: how much of a step the pictures come after the ticks, 0 to 1. On a
  // real screen that is anything.
  // `fault`: something to break on purpose, see `spoil`.
  constructor(
    name,
    who,
    { hz = 60, foe = null, rate = 60, phase = 0, fault = null } = {},
  ) {
    const sc = (this.sc =
      typeof name === "string" ? SCENARIOS.find((s) => s.name === name) : name);
    if (!sc) throw new Error("No scenario called " + name);
    World.useMap("lab");
    this.hz = hz;
    this.dt = 1 / hz;
    this.rate = rate;
    this.tock = 1 / rate;
    this.fault = fault;
    const other = foe ?? (who + 1) % 4,
      team = [roster[who], roster[other === who ? (who + 1) % 4 : other]],
      sim = (this.sim = new Sim(dice(7)));
    for (const a of team)
      Object.assign(a, { build: null, victory: false, ko: 0, useT: 0 });
    if (sc.build) team[0].build = sc.build;
    sim.start(team, true, false, { begin() {}, tick() {}, event() {} });
    this.team = team;
    this.ticks = 0;
    this.time = 0; // seconds drawn
    this.acc = phase * this.tock;
    this.freeze = this.slow = 0;
    this.alpha = 1;
    this.zero = null; // when the film's clock starts
    this.events = [];
    this.done = false;
    this.wait = 0;
    this.until = null;
    team.forEach((a, i) => {
      a.bot = false;
      a.power = 100;
      a.prof = { ...a.prof };
      const h = new Hands(a, this);
      this[i ? "foe" : "me"] = h;
    });
    this.me.at(LANE.flat, -30);
    this.foe.at(8, 55, PI); // out of the way unless a scenario wants it
    this.alone = !sc.foe;
    if (this.alone) team[1].hp = 0;
    this.script = sc.play.call(this, this);
    this.advance(); // the scenario puts everybody in place
    team.forEach((a) => {
      a.px = a.rx = a.x;
      a.py = a.ry = a.y;
      a.pz = a.rz = a.z;
    });
    this.snap();
    this.lead = sc.lead ?? 0;
  }
  // The scenario runs until it asks for time to pass.
  advance() {
    const s = this.script.next();
    if (s.done) return void (this.done = true);
    if (typeof s.value === "function") {
      this.until = s.value;
      this.patience = this.rate * 5;
    } else this.wait = max(1, Math.round(s.value * this.rate));
  }
  mark() {
    this.zero ??= this.time + this.dt;
  }
  saw(type) {
    return this.events.some((e) => e.type === type);
  }
  // Skaters take their pose at once, as when the game has just placed them.
  snap() {
    for (const a of this.shown())
      for (let i = 0; i < 4; i++) this.draw(a, 1, 0);
  }
  shown() {
    return this.team.filter(
      (a, i) => anims[a.id] && (!i || !this.alone) && (a.hp > 0 || a.ko > 0),
    );
  }
  tick() {
    if (this.until) {
      if (this.until()) this.until = null;
      else if (--this.patience <= 0) {
        this.until = null;
        this.missed = true;
      }
      if (!this.until) this.advance();
    } else if (--this.wait <= 0) this.advance();
    this.me.press();
    this.foe.press();
    this.sim.tick(this.tock);
    this.ticks++;
    this.sim.drain((e) => this.event(e));
  }
  // What game.js does to the skaters and the clock when things happen.
  event(e) {
    const { type, a, b, data } = e,
      mine = a === this.team[0] || b === this.team[0],
      stop = (t, slow = 0) => {
        this.freeze = max(this.freeze, t);
        if (slow) this.slow = slow;
      };
    this.events.push({
      type,
      a: a ? a.id : -1,
      b: b && b.id != null ? b.id : -1,
      id: data && data.id ? data.id : typeof data === "string" ? data : "",
      frame: this.frame ?? 0,
      tick: this.ticks,
    });
    if (type === "hit" && mine) stop(data.stop);
    else if (type === "ko" && Poses.knocked) {
      Poses.knocked(b, a);
      if (mine) stop(0.15, 0.42);
    } else if (type === "ko") {
      b.ko = 1.1;
      b.kvx = b.vx * 1.1 || sin(b.koDir) * 18;
      b.kvz = b.vz * 1.1 || cos(b.koDir) * 18;
      b.kvy = max(b.vy, 8);
      b.stun = b.stunMax = 1;
      b.mode = "air";
      if (mine) stop(0.15, 0.42);
    } else if (type === "block") {
      this.clash(b, a, data);
      if (mine) stop(0.03);
    } else if (type === "parry" || type === "perfect") {
      this.clash(a, b);
      if (mine) type === "parry" ? stop(0.06) : stop(0.11, 0.45);
    } else if (type === "slip" && a === this.team[0]) stop(0, 0.3);
    else if (type === "splat" && mine) stop(0.08);
    else if (type === "use")
      ((a.useT = USE_TIME), (a.useKind = data), (a.useTier = e.n));
  }
  // A guard or a forearm has met a blow.
  clash(by, of, dealt) {
    if (Poses.clash) Poses.clash(anims[by.id], anims[of.id], dealt);
  }
  draw(a, dt, time) {
    const an = anims[a.id];
    a.root.visible = true;
    an.others = this.sim.team;
    an.hero = this.team[0];
    an.update(dt, a.rx, a.ry, a.rz, time, this.alpha, this.freeze > 0);
    if (this.fault && a === this.team[this.sc.subject === "foe" ? 1 : 0])
      spoil(this, a, an, dt);
    settle(a.id);
    loot.hold(a, true, time, dt);
  }
  // Whether the picture comes with a step, and shows just that.
  even() {
    return this.hz <= this.rate && this.acc < this.tock * 0.01;
  }
  // One frame of the screen. False once the scenario is over.
  step() {
    const dt = this.dt,
      STEP = this.tock;
    // How long this picture is in the match: nothing in a hit-stop, little in
    // slow motion.
    let passed = 0;
    this.frame = (this.frame ?? -1) + 1;
    if (this.freeze > 0) this.freeze -= dt;
    else {
      passed = dt * (this.slow > 0 ? 0.28 : 1);
      this.slow = max(0, this.slow - dt);
      this.acc += passed;
      while (this.acc >= STEP * 0.999 && this.freeze <= 0) {
        this.tick();
        this.acc -= STEP;
      }
      if (this.freeze > 0 && !this.even()) {
        // A hit holds the picture of the very step in which it landed.
        const left = STEP - this.acc;
        passed += left;
        this.freeze += max(0, left);
        this.acc = STEP;
      }
    }
    this.alpha = this.even() ? 1 : min(1, max(0, this.acc) / STEP);
    this.time += dt;
    this.still = !passed;
    for (const a of this.team) {
      if (!a.hp && a.ko > 0 && Poses.flung) {
        a.ko -= dt;
        Poses.flung(a, passed);
      } else if (!a.hp && a.ko > 0) {
        a.ko -= dt;
        a.kvy -= 24 * passed;
        a.rx += a.kvx * passed;
        a.rz += a.kvz * passed;
        a.ry = max(World.groundAt(a.rx, a.rz, a.ry), a.ry + a.kvy * passed);
        a.flip = 0.6 - ((1.1 - a.ko) % 0.6);
      } else if (this.sim.over && Poses.rolled) Poses.rolled(a, passed);
      else {
        const k = hypot(a.x - a.px, a.z - a.pz) > 3 ? 1 : this.alpha;
        a.rx = a.px + (a.x - a.px) * k;
        a.ry = a.py + (a.y - a.py) * k;
        a.rz = a.pz + (a.z - a.pz) * k;
      }
    }
    // Those who strike come last: whoever they hit is there by then. So does a
    // forearm that beats a blow aside.
    const late = (a) =>
      !!a.move || !!(Poses.meeting && Poses.meeting(anims[a.id]));
    for (const last of [false, true])
      for (const a of this.shown())
        if (late(a) === last) this.draw(a, passed, this.time);
    for (const a of roster) {
      const on = this.shown().includes(a);
      a.root.visible = on;
      a.pad.visible = false;
      if (!on) loot.held[a.id].visible = false;
    }
    return !this.done;
  }
  // What the caption under a picture says.
  say(a) {
    const m = a.move;
    if (m)
      return (
        m.id +
        " " +
        a.mt.toFixed(3) +
        (a.mt < m.w
          ? a.charge > 0
            ? " load (charge " + a.charge.toFixed(2) + ")"
            : " load"
          : a.mt <= m.w + m.a
            ? " CONTACT"
            : " follow")
      );
    return (
      (Poses.stateOf ? Poses.stateOf(a) : a.mode) +
      " " +
      a.speed.toFixed(1) +
      " m/s"
    );
  }
}

// Breaks a pose on purpose, to see whether the measures notice:
//   frozen   the right elbow keeps its angle of the first frame
//   late     the body is 50 ms behind
//   sunk     the left skate and its shin are 5 cm too low
//   pop      for one frame, 0.3 s after the mark, the left arm is elsewhere
export const FAULTS = ["frozen", "late", "sunk", "pop"];
const home = [];
function spoil(take, a, an, dt) {
  const list = boneList(a.id).map((b) => b[1]),
    [R, L] = an.bones.sides,
    s = (take.spoilt ??= { log: [] });
  if (take.fault === "frozen") {
    s.elbow ??= R.elbow.quaternion.clone();
    R.elbow.quaternion.copy(s.elbow);
  } else if (take.fault === "late") {
    // What comes after the animator (its next frame) must find its own pose.
    const now = list.map((o) => [o.quaternion.clone(), o.position.clone()]);
    if (dt > 0) s.log.push(now);
    const n = Math.round(0.05 / take.dt),
      old = s.log[max(0, s.log.length - 1 - n)] || now;
    list.forEach((o, k) => {
      o.quaternion.copy(old[k][0]);
      o.position.copy(old[k][1]);
    });
  } else if (take.fault === "sunk") {
    // The animators are shared by all takes: keep the place from before the
    // first one, or the fault grows with every scenario.
    home[a.id] ??= L.knee.position.clone();
    L.knee.position.copy(home[a.id]);
    L.knee.updateWorldMatrix(true, false);
    L.knee.getWorldPosition(V);
    V.y -= 0.05;
    L.knee.parent.worldToLocal(V);
    L.knee.position.copy(V);
  } else if (take.fault === "pop") {
    const t = take.time - (take.zero ?? 1e9);
    if (t >= 0.3 && t < 0.3 + take.dt * 0.99)
      L.arm.quaternion.multiply(Q.setFromAxisAngle(V.set(1, 0, 0), 0.5));
  }
}

// ------------------------------------------------------------- writing down
const FIELDS =
  "mode mt stun stunMax down downMax land speed yaw turn vx vy vz sliding boosting dodgeT dodgeSide guard parry charge flip splat useT catchT airT phase hp reverseT dashT kickT engaged tumble windup hurtSide wnx wnz wt".split(
    " ",
  );
// Everything the measures need from one skater in one frame.
export function note(take, a) {
  const i = a.id,
    list = (note.bones[i] ??= boneList(i)),
    n = list.length,
    P = new Float32Array(n * 3),
    R = new Float32Array(n * 4),
    m = a.move;
  list.forEach(([, o], k) => {
    o.getWorldPosition(V).toArray(P, k * 3);
    o.getWorldQuaternion(Q).toArray(R, k * 4);
  });
  const o = { P, R, move: m ? m.id : "", w: 0, a: 0, r: 0 };
  if (m) ((o.w = m.w), (o.a = m.a), (o.r = m.r));
  for (const f of FIELDS) o[f] = a[f];
  o.x = a.rx;
  o.y = a.ry;
  o.z = a.rz;
  o.sx = a.x;
  o.sz = a.z;
  // Where it was a tick ago: a victim starts to fly in the tick that hits it.
  o.was = [a.px, a.py, a.pz];
  o.wheels = [0, 1].map((s) => {
    const w = wheels(i, s),
      h = [];
    for (let k = 0; k < w.length; k += 3)
      h.push(
        w[k + 1] -
          World.groundAt(w[k], w[k + 2], w[k + 1] + 0.3) -
          skates[i][s].lift[k / 3],
      );
    return { w, h };
  });
  // On a wall: the same from the wall.
  const face = wallFace(a);
  o.wall =
    face == null
      ? null
      : o.wheels.map(({ w }, s) =>
          skates[i][s].lift.map(
            (up, k) => w[k * 3] * a.wnx + w[k * 3 + 2] * a.wnz - face - up,
          ),
        );
  o.front = [0, 1].map((s) => [front(i, s, 0), front(i, s, 1)]);
  o.scale = a.root.scale.toArray();
  o.palm = [a.grip, a.gripL].map((g) =>
    g ? g.getWorldPosition(V).toArray([]) : null,
  );
  o.tool = weaponEnds(a, []);
  o.gear = a.gear || "";
  return o;
}
note.bones = [];
// The face of the wall that somebody rides: how far out it is along its normal.
export function wallFace(a) {
  const b = a.mode === "wall" && a.wallBox;
  return b && !b.wedge
    ? b.x * a.wnx + b.z * a.wnz + abs(a.wnx) * b.hx + abs(a.wnz) * b.hz
    : null;
}
// Plays a scenario from start to end: { frames, events, zero, ... }.
export function record(name, who, opt = {}) {
  const t = new Take(name, who, opt),
    frames = [];
  let more = true;
  while (more && frames.length < opt.hz * 20 + 1200) {
    more = t.step();
    frames.push({
      t: t.time,
      tick: t.ticks,
      still: t.still,
      alpha: t.alpha,
      team: t.shown().map((a) => ({ id: a.id, ...note(t, a) })),
    });
  }
  const zero = t.zero ?? 0;
  for (const f of frames) f.t -= zero;
  return {
    name: t.sc.name,
    group: t.sc.group,
    who,
    foe: t.team[1].id,
    subject: t.sc.subject === "foe" ? t.team[1].id : who,
    hz: t.hz,
    rate: t.rate,
    steady: !!t.sc.steady,
    strike: t.sc.strike || "",
    film: t.sc.film || null,
    missed: !!t.missed,
    zero: Math.round(zero * t.hz),
    events: t.events,
    bones: [who, t.team[1].id].map((i) =>
      note.bones[i] ? note.bones[i].map((b) => b[0]) : null,
    ),
    // What the bodies are like at rest, for whoever measures them.
    bodies: [who, t.team[1].id].map((i) => ({
      flesh: flesh[i],
      rest: rests[i],
      tall: anims[i]?.tall,
    })),
    frames,
  };
}
// What the animators cost: four skaters at work, a frame at a time. Times are
// the best of a few rounds, for other programs may be busy meanwhile.
export function cost(names = ["cruise12", "string3", "turn90Left", "bat@8"]) {
  const now = () => performance.now(),
    out = [];
  for (const name of names) {
    let best = null;
    for (let round = 0; round < 6; round++) {
      const takes = [
          new Take(name, 0, { foe: 1 }),
          new Take(name, 2, { foe: 3 }),
        ],
        all = [0, 1, 2, 3].map((i) => anims[i]),
        cost = [];
      for (let n = 0; n < 200; n++) {
        for (const t of takes) if (!t.done) t.step();
        const t0 = now();
        for (const an of all) {
          const a = an.a;
          an.update(1 / 60, a.rx || 0, a.ry || 0, a.rz || 0, n / 60);
        }
        cost.push((now() - t0) * 1000);
      }
      cost.sort((a, b) => a - b);
      const r = {
        name,
        mean: cost.reduce((a, b) => a + b) / 200,
        most: cost[190],
      };
      if (!best || r.mean < best.mean) best = r;
    }
    out.push(best);
  }
  return out;
}
// Bytes an update leaves behind. Needs node --expose-gc and a roomy nursery.
export function garbage(name, heap) {
  const t = new Take(name, 0, { foe: 1 }),
    an = anims[0],
    a = an.a;
  // Asking for the heap costs something itself: take off what it says when
  // nothing was done in between.
  const list = [],
    update = () => {
      for (let i = 0; i < 40; i++) an.update(1 / 60, a.rx, a.ry, a.rz, t.time);
    };
  for (let k = 0; k < 90 && !t.done; k++) {
    t.step();
    update();
    const h0 = heap(),
      h1 = heap();
    update();
    const v = heap() - h1 - (h1 - h0);
    // A collection in between says nothing.
    if (v >= 0) list.push(v / 40);
  }
  list.sort((p, q) => p - q);
  return list[list.length >> 1] || 0;
}
