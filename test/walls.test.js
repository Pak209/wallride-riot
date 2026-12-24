// What is solid stays solid: nobody is drawn in a wall, nor in the one he is
// about to hit. Seeded matches on the procedural skeletons, see stage.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { ANIM } from "../src/core/config.js";
import { boxes } from "../src/core/world.js";
import { RetargetAnimator } from "../src/animation/retarget.js";
import { Stage, Animator, STEP, WHO, jointsOf, at } from "./stage.js";

const { abs, min, max, hypot } = Math,
  LIMBS = ["head", "rightHand", "leftHand", "rightFoot", "leftFoot"],
  P = new T.Vector3();
// How deep a place is in the solid it is deepest in.
const inside = (p) => {
  let deep = 0;
  for (const b of boxes)
    if (p.y > b.base + 0.03 && p.y < b.top - 0.03)
      deep = max(deep, min(b.hx - abs(p.x - b.x), b.hz - abs(p.z - b.z)));
  return deep;
};

test("in a match no limb is in a wall, on any map", () => {
  for (const map of ["district", "shrine", "drain", "harbor"]) {
    const s = new Stage({ bots: true, seed: 5, map });
    let all = 0,
      bad = 0;
    s.run(25, () => {
      for (const a of s.team) {
        if (!a.hp) continue;
        a.root.updateMatrixWorld(true);
        const J = jointsOf(a);
        all++;
        if (LIMBS.some((k) => inside(at(J[k], P)) > 0.12)) bad++;
      }
    });
    // A corner that comes all of a sudden may still cost a picture.
    assert.ok(bad / all < 0.003, `${map}: ${bad} of ${all} pictures`);
  }
});

// Beside the long wall of the district, thrown at it from the side.
const thrown = (id, each) => {
  const s = new Stage(),
    a = s.team[id];
  a.hp ||= 100;
  s.shown = [a];
  for (const b of s.team) if (b !== a) s.put(b, -40, 40);
  s.put(a, 50, -30, 13);
  const wall = boxes
    .filter((b) => b.x > 50 && abs(a.z - b.z) < b.hz && b.base < 1)
    .reduce((m, b) => min(m, b.x - b.hx), 99);
  s.run(0.3);
  a.dodgeT = 0.24;
  let left = 9;
  s.before = () => left-- > 0 && (a.vx = 15);
  s.run(0.6, (t) => {
    a.root.updateMatrixWorld(true);
    each(s.anims[id], a, wall, t);
  });
};
test("whoever is thrown at a wall has his hand on it, and stays outside", () => {
  for (const id of [0, 1, 2, 3]) {
    let deep = -9,
      flat = 9,
      first = 0,
      last = null,
      jump = 0,
      near = 9;
    thrown(id, (an, a, wall, t) => {
      const J = jointsOf(a);
      for (const k in J) deep = max(deep, at(J[k], P).x - wall);
      const l = an.body.arms[1];
      if (l.flat > 0.9) {
        first ||= t;
        // The palm faces the wall, as far as the wrist of one who sits low bends.
        P.set(1, 0, 0).applyQuaternion(
          J.leftHand.getWorldQuaternion(new T.Quaternion()),
        );
        flat = min(flat, abs(P.x) > 0.78 ? wall - at(J.leftHand).x : 9);
      }
      const { x } = an.motion.room.shift;
      if (last !== null) jump = max(jump, abs(x - last));
      last = x;
      near = min(near, wall - at(J.hips).x);
    });
    assert.ok(deep < 0.05, `${id}: ${deep.toFixed(2)} m in the wall`);
    assert.ok(first && flat < 0.12, `${id}: hand ${flat.toFixed(2)} m from it`);
    assert.ok(near > ANIM.room.hips * 0.9, `${id}: hips ${near.toFixed(2)} m`);
    // Held off over a few pictures and never in one.
    assert.ok(jump < 0.3, `${id}: moved by ${jump.toFixed(2)} m in a picture`);
  }
});

test("nobody is pulled far to whom he hits, or into him before the blow lands", () => {
  let all = 0,
    close = 0,
    pulled = 0;
  for (const map of ["district", "harbor"]) {
    const s = new Stage({ bots: true, seed: 5, map }),
      was = {};
    s.run(60, () => {
      for (const a of s.team) {
        const an = s.anims[a.id],
          k = an.kick,
          foe = an.prey;
        if (!a.hp || !a.move || !k.on || !foe || k.set) {
          delete was[a.id];
          continue;
        }
        // A dive comes from above, and may go further. What is left of its way dies
        // away in the blow after it.
        if (!a.move.plunge && k.gone > 0.5)
          pulled = max(pulled, hypot(k.shown.x, k.shown.z));
        if (abs(foe.ry - a.ry) > 0.6) continue;
        a.root.updateMatrixWorld(true);
        foe.root.updateMatrixWorld(true);
        at(jointsOf(a).hips, P);
        const q = at(jointsOf(foe).hips);
        if (!was[a.id]) all++;
        // Once for every blow.
        if (hypot(P.x - q.x, P.z - q.z) < 0.4 && was[a.id] !== 2)
          ((was[a.id] = 2), close++);
        was[a.id] ||= 1;
      }
    });
  }
  assert.ok(all > 20, "there are blows");
  assert.ok(pulled < ANIM.reach.roll + 0.12, `pulled ${pulled.toFixed(2)} m`);
  assert.ok(close <= all * 0.03, `${close} of ${all} are in each other`);
});

test("the real models take over only what they mean to", () => {
  const own = Object.getOwnPropertyNames,
    both = own(RetargetAnimator.prototype).filter((k) =>
      own(Animator.prototype).includes(k),
    );
  assert.deepEqual(both.sort(), ["constructor", "grips", "update"]);
});

// An inside corner: from one step to the next the wall is another one, a quarter
// turn round, and he goes on along that.
test("round a corner to the next wall a body swings over, and is in neither", () => {
  const V = 14,
    X = 600, // out there no real wall is in the way
    Z = 600;
  for (const id of [0, 1, 2, 3]) {
    const s = new Stage(),
      a = s.alone(id, 0),
      J = Object.entries(jointsOf(a)),
      was = {};
    let n = 0,
      most = [0],
      deep = [0];
    s.step = () => {
      const next = ++n > 60,
        along = (n - 60) * V * STEP;
      a.mode = "wall";
      a.vy = 0;
      a.wt = -V;
      a.wnx = next ? 0 : -1;
      a.wnz = next ? -1 : 0;
      a.yaw = next ? -Math.PI / 2 : 0;
      a.speed = V;
      a.px = a.x;
      a.pz = a.z;
      a.x = next ? X - along : X;
      a.z = next ? Z : Z + along;
      a.y = a.py = 6;
    };
    s.run(2, () => {
      a.root.updateMatrixWorld(true);
      const hips = at(J[0][1]);
      for (const [k, joint] of J) {
        at(joint, P);
        // Both walls are .45 m from where the game has him.
        const into = max(P.x - X, P.z - Z) - 0.45,
          by = P.sub(hips).distanceTo(was[k] || P);
        if (n > 30 && into > deep[0]) deep = [into, k];
        if (n > 30 && by > most[0]) most = [by, k];
        was[k] = P.clone();
      }
    });
    const who = WHO[id];
    assert.ok(
      most[0] < 0.35,
      `${who}: ${most[1]} goes ${most[0].toFixed(2)} m`,
    );
    assert.ok(
      deep[0] < 0.05,
      `${who}: ${deep[1]} is ${deep[0].toFixed(2)} m in`,
    );
  }
});
