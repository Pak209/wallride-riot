// A match without a page, drawn on the procedural skeletons as game.js draws
// it: for tests that look at how the skaters move.
import * as T from "three";
import { Sim } from "../src/core/sim.js";
import { useMap, groundAt } from "../src/core/world.js";
import { MOVES } from "../src/combat/moves.js";
import { startMove, knockDown } from "../src/combat/combat.js";

// art.js paints its textures on canvases while loading; swallow the drawing.
const pen = new Proxy({}, { get: () => () => pen, set: () => true });
globalThis.document ??= {
  createElement: () => ({ width: 1, height: 1, getContext: () => pen }),
};
export const { skater } = await import("../art.js");
export const { Animator } = await import("../src/animation/animator.js");
const { clash, meeting } = await import("../src/animation/reactions.js");

export const STEP = 1 / 60,
  WHO = ["Kiri", "Bo", "Juno", "Vale"];
const { abs, max, hypot, sin, cos } = Math;
export const rng = (seed) => () =>
  (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

export class Stage {
  constructor({ hz = 60, bots = false, seed = 7, map = "district" } = {}) {
    useMap(map);
    this.sim = new Sim(rng(seed));
    this.sim.start(
      WHO.map((_, id) => Object.assign({ id }, skater(id, 0xffffff))),
      !bots,
      bots,
    );
    this.team = this.sim.team;
    this.anims = this.team.map((a) => new Animator(a));
    for (const an of this.anims) an.others = this.team;
    this.hz = hz;
    this.acc = this.time = 0;
    this.shown = bots ? this.team : [this.team[0]];
    this.before = null; // called before each step of the simulation
    this.step = null; // called in place of it
    this.met = null; // called for a hit, just before the picture of it
    this.told = null; // called for everything that happens
    this.hero = null; // whose hits show the picture of their own step
  }
  // One skater alone on a wide level place, going `v` metres a second.
  alone(id = 0, v = 0) {
    const a = this.team[id];
    a.hp ||= this.team[0].hp; // training has only two of them
    this.shown = [a];
    this.team.forEach((b, i) => {
      if (b !== a) this.put(b, 40 + i * 4, 40);
    });
    this.put(a, 0, -30, v);
    return a;
  }
  put(a, x, z, v = 0) {
    a.x = a.px = x;
    a.z = a.pz = z;
    a.y = a.py = groundAt(x, z, 3);
    a.vx = a.vy = 0;
    a.vz = a.speed = v;
    a.yaw = 0;
    a.mode = "ground";
  }
  // Holds a skater at `v` metres a second in a bend of `turn` radians a second,
  // out where nothing is in the way for ever.
  hold(a, v, turn = 0) {
    this.put(a, 600, 600, v);
    a.vy = 0;
    this.step = () => {
      a.px = a.x;
      a.py = a.y;
      a.pz = a.z;
      a.yaw += turn * STEP;
      a.turn = turn && turn / abs(turn);
      a.vx = v * sin(a.yaw);
      a.vz = v * cos(a.yaw);
      a.speed = v;
      a.x += a.vx * STEP;
      a.z += a.vz * STEP;
    };
  }
  // Draws one picture, `dt` seconds after the last. It shows the last step when
  // pictures come with the steps, and is on the way there when they do not.
  frame(dt) {
    let even = dt == null && this.hz <= 60 && this.acc < STEP * 0.01;
    dt ??= 1 / this.hz;
    this.acc += dt;
    this.still = false;
    while (this.acc >= STEP * 0.999) {
      if (this.before) this.before();
      if (this.step) this.step();
      else this.sim.tick(STEP);
      this.sim.drain((e) => {
        const { type, a, b } = e;
        if (this.met && type === "hit") this.met(e, (this.still = true));
        if (type === "block") clash(this.anims[b.id], this.anims[a.id], e.data);
        if (type === "parry" || type === "perfect") {
          clash(this.anims[a.id], this.anims[b.id]);
          this.still = true;
        }
        if (this.told) this.told(e);
      });
      this.acc -= STEP;
    }
    if (this.still && this.hero && !even) {
      dt += STEP - this.acc;
      this.acc = 0;
      even = true;
    }
    this.time += dt;
    this.draw(dt, even ? 1 : max(0, this.acc) / STEP);
  }
  draw(dt, alpha = 1) {
    for (const a of this.shown) {
      const k = hypot(a.x - a.px, a.z - a.pz) > 3 ? 1 : alpha;
      a.rx = a.px + (a.x - a.px) * k;
      a.ry = a.py + (a.y - a.py) * k;
      a.rz = a.pz + (a.z - a.pz) * k;
    }
    // Those who strike come last: whoever they hit is there by then. So does a
    // forearm that beats a blow aside.
    const late = (a) => !!a.move || meeting(this.anims[a.id]);
    for (const last of [false, true])
      for (const a of this.shown)
        if (a.hp && late(a) === last)
          this.anims[a.id].update(
            dt,
            a.rx,
            a.ry,
            a.rz,
            this.time,
            alpha,
            this.still,
          );
  }
  run(seconds, each) {
    for (let t = 0; t < seconds - 1e-6; t += 1 / this.hz) {
      this.frame();
      if (each) each(t + 1 / this.hz);
    }
  }
}

// The joints whose way is looked at, by name; the hips come first.
export const jointsOf = (a) => ({
  hips: a.limbs[0].leg.parent,
  head: a.head,
  rightHand: a.limbs[0].hand,
  leftHand: a.limbs[1].hand,
  rightFoot: a.limbs[0].foot,
  leftFoot: a.limbs[1].foot,
  rightElbow: a.limbs[0].elbow,
  leftKnee: a.limbs[1].knee,
});
export const at = (o, to = new T.Vector3()) => o.getWorldPosition(to);

// Anything may happen to anybody at any time, on top of what the bots do.
export function upset(s, random) {
  const moves = Object.keys(MOVES);
  return () => {
    for (const a of s.team) {
      if (!a.hp || random() > 0.03) continue;
      const pick = (random() * 9) | 0,
        mv = a.move;
      if (pick < 3) {
        // As soon as the blow before it lets go.
        if ((!mv || a.mt > mv.w + (mv.next || mv.a)) && !a.stun && !a.down)
          startMove(a, moves[(random() * moves.length) | 0], s.sim, a.intent);
      } else if (pick === 3) {
        a.stun = a.stunMax = 0.2 + random() * 0.4;
        a.hurtSide = random() * 7 - 3.5;
        a.move = null;
      } else if (pick === 4) knockDown(a);
      else if (pick === 5) a.guard = !a.guard;
      else if (pick === 6) a.dodgeT = 0.24;
      else if (pick === 7)
        ((a.useT = 0.62), (a.useKind = ["RAGE", "TURBO"][a.id % 2]));
      else if (a.mode === "ground") ((a.vy = 6), (a.mode = "air"));
    }
  };
}
// Lets four bots fight and calls `each` for every joint in every picture. `by`
// is how fast it moves against the hips, in metres a second; for the hips
// themselves it is how much their speed has changed since the last picture.
export function fight(
  { frames = 60 * 40, seed = 3, hz = 60, wild = false },
  each,
) {
  const s = new Stage({ bots: true, seed }),
    random = rng(11),
    was = s.team.map(() => ({ n: 0, v: new T.Vector3() })),
    p = new T.Vector3(),
    v = new T.Vector3();
  if (wild) s.before = upset(s, random);
  let dt = 1 / (hz || 60);
  for (let f = 0; f < frames; f++) {
    // Without a rate it changes now and then, as it does on a busy computer.
    if (!hz && f % 60 === 0)
      dt = 1 / [144, 60, 30, 90, 120][(random() * 5) | 0];
    s.frame(dt);
    for (const a of s.team) {
      if (!a.hp) continue;
      a.root.updateMatrixWorld(true);
      const J = jointsOf(a),
        w = was[a.id];
      w.n = s.anims[a.id].motion.snap ? 0 : w.n + 1;
      for (const k in J) {
        const last = (w[k] ??= new T.Vector3());
        at(J[k], p);
        v.copy(p).sub(last).divideScalar(dt);
        last.copy(p);
        const by = v.distanceTo(w.v);
        if (k === "hips") w.v.copy(v);
        if (w.n > 2) each({ by, k, a, f, dt, s });
      }
    }
  }
  return s;
}
