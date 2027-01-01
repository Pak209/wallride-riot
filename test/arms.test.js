// The arms of the drawn bodies beside their trunks, in matches between bots.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Stage } from "./stage.js";
import { NAMES, load } from "./rigs.js";
import { RetargetAnimator } from "../src/animation/retarget.js";

const TALL = [2, 2.18, 1.96, 2.12], // as in src/characters/models.js
  ARM = 0.045, // half as thick as a forearm is
  SLICES = 8,
  at = (o) => o.getWorldPosition(new T.Vector3());
// The trunk of a body at rest as ovals, one above the other, from the skin that
// hangs on hips and spine alone. Gives how deep a place is in there, in metres.
function trunk(anim) {
  const { hips, spine, sides } = anim.bones,
    own = new Set([hips, ...spine]),
    skin = [];
  anim.model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const { position, skinIndex, skinWeight } = o.geometry.attributes;
    for (let n = 0; n < position.count; n++) {
      let w = 0;
      for (let k = 0; k < 4; k++)
        if (own.has(o.skeleton.bones[skinIndex.getComponent(n, k)]))
          w += skinWeight.getComponent(n, k);
      if (w < 0.92) continue;
      const p = new T.Vector3();
      skin.push(o.getVertexPosition(n, p).applyMatrix4(o.matrixWorld));
    }
  });
  const low = at(hips).y,
    high = at(sides[0].arm).y,
    ovals = [];
  for (let k = 0; k < SLICES; k++) {
    const from = low + ((high - low) * k) / SLICES,
      to = low + ((high - low) * (k + 1)) / SLICES,
      some = skin.filter((p) => p.y >= from && p.y < to);
    if (some.length < 8) continue;
    const ends = (f) => {
        const all = some.map(f).sort((a, b) => a - b),
          q = (t) => all[Math.floor(t * (all.length - 1))];
        return [(q(0.04) + q(0.96)) / 2, (q(0.96) - q(0.04)) / 2];
      },
      bone = k < SLICES * 0.4 ? spine[0] : spine.at(-1);
    ovals.push({
      bone,
      rest: bone.matrixWorld.clone(),
      x: ends((p) => p.x),
      z: ends((p) => p.z),
      from,
      to,
    });
  }
  const m = new T.Matrix4(),
    v = new T.Vector3();
  return (p) => {
    let deep = 0;
    for (const o of ovals) {
      v.copy(p).applyMatrix4(
        m.copy(o.bone.matrixWorld).invert().premultiply(o.rest),
      );
      if (v.y < o.from || v.y >= o.to) continue;
      const hx = o.x[1] + ARM,
        hz = o.z[1] + ARM,
        far = Math.hypot((v.x - o.x[0]) / hx, (v.z - o.z[0]) / hz);
      deep = Math.max(deep, (1 - far) * Math.min(hx, hz));
    }
    return deep;
  };
}
async function match(seed, seconds) {
  const stage = new Stage({ bots: true, seed }),
    deep = [];
  for (const [i, a] of stage.team.entries()) {
    const anim = new RetargetAnimator(a, await load(NAMES[i]), TALL[i]);
    anim.others = stage.team;
    stage.anims[i] = anim;
    a.root.updateMatrixWorld(true);
    deep.push(trunk(anim));
  }
  const seen = NAMES.map(() => ({ all: 0, in: 0, bent: 0, most: 0 })),
    p = new T.Vector3();
  for (let n = 0; n < seconds * 60; n++) {
    stage.frame(1 / 60);
    stage.team.forEach((a, i) => {
      if (!a.hp) return;
      a.root.updateMatrixWorld(true);
      const { sides, spine } = stage.anims[i].bones,
        mid = at(spine.at(-1)),
        q = seen[i];
      for (const l of sides) {
        const elbow = at(l.elbow),
          hand = at(l.hand);
        // Forearm and wrist as drawn, and as they would be most of the way to the spine.
        const worst = (pull) =>
          Math.max(
            ...[0.5, 1].map((f) =>
              deep[i](p.copy(elbow).lerp(hand, f).lerp(mid, pull)),
            ),
          );
        const d = worst(0);
        q.all++;
        q.most = Math.max(q.most, d);
        if (d > 0.03) q.in++;
        if (worst(0.8) > 0.03) q.bent++;
      }
    });
  }
  return { seen };
}
for (const seed of [7, 21])
  test(`forearms and hands stay out of the trunk, match ${seed}`, async () => {
    const { seen } = await match(seed, 20);
    seen.forEach((q, i) => {
      const say = `${NAMES[i]}: ${q.in} of ${q.all}, ${(q.most * 100).toFixed(0)} cm at most, ${q.bent} if bent in`;
      if (process.env.SAY) console.log(say);
      assert.ok(q.bent > q.all * 0.25, "the measure sees bent arms, " + say);
      assert.ok(q.in < q.all * 0.02, say);
    });
  });
