// Drives the shipped character GLBs through real simulation states.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RetargetAnimator, meshFront } from "../src/animation/retarget.js";
import { Sim } from "../src/core/sim.js";

const names = ["kiri", "bo", "juno", "vale"];
globalThis.self ??= globalThis;
// art.js paints its textures on canvases while loading; swallow the drawing.
const pen = new Proxy({}, { get: () => () => pen, set: () => true });
globalThis.document ??= {
  createElement: () => ({ width: 1, height: 1, getContext: () => pen }),
};
const { skater } = await import("../art.js");
async function load(name) {
  const b = readFileSync(new URL(`../models/${name}.glb`, import.meta.url));
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // Node has no image decoder; the skeleton and mesh are what matter here.
  loader.pluginCallbacks.unshift(() => ({
    name: "no-textures",
    loadTexture: () => Promise.resolve(new T.Texture()),
  }));
  const g = await loader.parseAsync(
    b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength),
    "",
  );
  return g.scene;
}
const pos = (o) => o.getWorldPosition(new T.Vector3());
for (const [id, name] of names.entries()) {
  const skip = !existsSync(new URL(`../models/${name}.glb`, import.meta.url));
  test(`${name}: rig follows the pose library`, { skip }, async () => {
    const sim = new Sim(() => 0.5);
    sim.start(
      [0, 1, 2, 3].map((i) => ({ id: i })),
      true,
    );
    const a = Object.assign(sim.player, skater(id, 0xffffff), {
      id: sim.player.id,
    });
    const anim = new RetargetAnimator(a, await load(name), 2);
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
    const low = Math.min(pos(right.foot).y, pos(left.foot).y);
    assert.ok(Math.abs(low - anim.ankle) < 0.12, "skates on floor " + low);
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
