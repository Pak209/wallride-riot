// Drives the shipped character GLBs through real simulation states.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { RetargetAnimator, meshFront } from "../src/animation/retarget.js";
import { Sim } from "../src/core/sim.js";
import { MOVES } from "../src/combat/moves.js";
import { HOLD } from "../src/animation/hands.js";
import { NAMES as names, load, skater } from "./rigs.js";
import { Stage } from "./stage.js";

const pos = (o) => o.getWorldPosition(new T.Vector3());
for (const [id, name] of names.entries()) {
  test(`${name}: rig follows the pose library`, async () => {
    const sim = new Sim(() => 0.5);
    sim.start(
      [0, 1, 2, 3].map((i) => ({ id: i })),
      true,
    );
    const a = Object.assign(sim.player, skater(id, 0xffffff), {
      id: sim.player.id,
    });
    // The game runs on while a model loads: he is somewhere, and turned.
    a.root.position.set(4, 3, -7);
    a.root.rotation.y = 2.5;
    const anim = new RetargetAnimator(a, await load(name), 2);
    assert.ok(
      Math.abs(Math.sin(anim.model.rotation.y)) < 0.05,
      "square to the front, wherever he was",
    );
    // Checked by eye: only Kiri was rigged facing the way the body does.
    assert.equal(anim.reversed, id > 0, "reversed rig detected");
    assert.equal(meshFront(anim.model), 1, "body faces forward");
    const b = anim.bones,
      right = b.sides[0],
      left = b.sides[1];
    const run = (n) => {
      for (let i = 0; i < n; i++) {
        sim.tick(1 / 60);
        anim.update(1 / 60, 0, 0, 0, i / 60);
      }
    };
    const finite = () =>
      anim.model.traverse((o) =>
        assert.ok(o.matrixWorld.elements.every(Number.isFinite), o.name),
      );
    run(60);
    finite();
    assert.ok(pos(b.head).y > pos(b.hips).y + 0.3, "upright");
    assert.ok(pos(right.hand).y < pos(right.arm).y, "arms leave the T-pose");
    const low = Math.min(pos(right.foot).y, pos(left.foot).y),
      ankle = -anim.body.sole[0].y;
    assert.ok(Math.abs(low - ankle) < 0.03, "skates on floor " + low);
    // The visible hand and weapon hand must be the same side as the driver's.
    const side = (o) => Math.sign(a.root.worldToLocal(pos(o)).x);
    assert.equal(side(right.arm), side(a.limbs[0].arm));
    const rest = pos(right.hand).add(pos(left.hand));
    a.intent.light = true;
    let reach = 0;
    for (let i = 0; i < 20; i++) {
      run(1);
      reach = Math.max(
        reach,
        pos(right.hand).add(pos(left.hand)).distanceTo(rest),
      );
    }
    finite();
    assert.ok(reach > 0.2, "attack moves the hands " + reach);
  });
}

// How many edges of the skin are more than two and a half times as long as at
// rest, while the skater swings, guards and skates. The first rigs had
// thousands in these poses, which showed as torn jackets.
for (const [id, name] of names.entries())
  test(`${name}: skin holds together and hands close`, async () => {
    const sim = new Sim(() => 0.5);
    sim.start(
      [0, 1, 2, 3].map((i) => ({ id: i })),
      true,
    );
    const a = Object.assign(sim.player, skater(id, 0xffffff), { id: 0 }),
      anim = new RetargetAnimator(a, await load(name), 2);
    let mesh;
    anim.model.traverse((o) => o.isSkinnedMesh && (mesh = o));
    const n = mesh.geometry.attributes.position.count,
      index = mesh.geometry.index.array,
      points = () => {
        anim.a.root.updateMatrixWorld(true);
        mesh.skeleton.update();
        const v = new T.Vector3(),
          out = new Float32Array(n * 3);
        for (let i = 0; i < n; i++)
          mesh
            .getVertexPosition(i, v)
            .applyMatrix4(mesh.matrixWorld)
            .toArray(out, i * 3);
        return out;
      },
      length = (P, i, k) =>
        Math.hypot(
          P[i * 3] - P[k * 3],
          P[i * 3 + 1] - P[k * 3 + 1],
          P[i * 3 + 2] - P[k * 3 + 2],
        ),
      rest = points(),
      hand = anim.bones.sides[0].hand,
      tip = mesh.skeleton.bones.find(
        (b) => b.name === hand.name.replace("Hand", "Finger3"),
      ),
      flat = pos(tip).distanceTo(pos(hand));
    assert.equal(
      mesh.skeleton.bones.filter((b) => /Finger|Thumb/.test(b.name)).length,
      10,
    );
    const settle = (set) => {
      Object.assign(a, { guard: false, gear: "", move: null, speed: 0 }, set);
      for (let i = 0; i < 60; i++) anim.update(1 / 60, 0, 0, 0, 1);
    };
    let torn = 0;
    for (const set of [
      { speed: 14, phase: 1.6 },
      { guard: true },
      { move: MOVES.batHeavy, mt: MOVES.batHeavy.w + 0.03, gear: "BAT" },
      { move: MOVES.light1, mt: MOVES.light1.w + 0.02 },
    ]) {
      settle(set);
      const now = points();
      for (let i = 0; i < index.length; i += 3) {
        const was = length(rest, index[i], index[i + 1]);
        if (was > 0.002 && length(now, index[i], index[i + 1]) > was * 2.5)
          torn++;
      }
    }
    assert.ok(torn < 260, "torn edges: " + torn);
    settle({ guard: true });
    const shut = pos(tip).distanceTo(pos(hand));
    assert.ok(shut < flat * 0.72, "a fist closes: " + shut / flat);
    settle({ gear: "BAT" });
    const grip = pos(a.grip);
    const round = grip.distanceTo(pos(tip)) / flat;
    assert.ok(round < 0.55, "fingers go round the handle: " + round);
  });
test("on a wall a bat goes past trunk, neck and head, not through them", async () => {
  for (const [id, name] of names.entries())
    for (const wnx of [1, -1]) {
      const s = new Stage(),
        a = s.alone(id, 14),
        an = new RetargetAnimator(a, await load(name), 1.8),
        { hips, head } = an.bones,
        text = `${name}, the wall to the ${wnx > 0 ? "right" : "left"}`;
      s.anims[id] = an;
      a.gear = "BAT";
      s.step = () => {
        Object.assign(a, { px: a.x, pz: a.z, speed: 14, vz: 14 });
        a.z += 14 / 60;
        if (s.time > 0.5)
          Object.assign(a, { mode: "wall", wnx, wnz: 0, y: 3, py: 3 });
      };
      s.run(2, (t) => {
        if (t < 0.8) return;
        a.root.updateMatrixWorld(true);
        // The middle of the bat, from the hand to its end.
        const { tilt, r } = HOLD.BAT,
          hand = pos(a.grip).add(
            new T.Vector3(a.grip.userData.palm * r, 0, 0).applyQuaternion(
              a.grip.getWorldQuaternion(new T.Quaternion()),
            ),
          ),
          end = new T.Vector3(0, -Math.sin(tilt), Math.cos(tilt))
            .multiplyScalar(1.1)
            .applyQuaternion(a.grip.getWorldQuaternion(new T.Quaternion()))
            .add(hand),
          top = pos(head),
          line = [pos(hips), top, top.clone().lerp(pos(hips), -0.3)];
        let gap = 9;
        for (let i = 0; i <= 40; i++)
          for (let j = 0; j <= 20; j++) {
            const p = line[j > 14 ? 1 : 0]
              .clone()
              .lerp(line[j > 14 ? 2 : 1], j > 14 ? (j - 14) / 6 : j / 14);
            gap = Math.min(gap, p.distanceTo(hand.clone().lerp(end, i / 40)));
          }
        assert.ok(gap > 0.075, `${text}: ${(gap * 100).toFixed(1)} cm`);
      });
    }
});

// The bodies come one by one while the title is on: whoever is on the move then
// stood in the street with their back to where they were going.
test("a body fits whichever way its skater is turned when it arrives", async () => {
  for (const [id, name] of names.entries())
    for (const yaw of [Math.PI, 0.9]) {
      const a = skater(id);
      a.root.position.set(4, 2, -9);
      a.root.rotation.y = yaw;
      a.root.updateMatrixWorld(true);
      const anim = new RetargetAnimator(a, await load(name), 2);
      a.root.updateMatrixWorld(true);
      assert.equal(anim.reversed, id > 0, name + " reversed");
      assert.equal(meshFront(anim.model), 1, name + " faces forward");
    }
});
