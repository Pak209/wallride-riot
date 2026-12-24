// Exercises the GLB adapter with a synthetic skeleton and clips.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { GltfAnimator } from "../src/animation/gltf.js";
import { Sim } from "../src/core/sim.js";
test("states crossfade, fall back and keep weights normalised", () => {
  const model = new T.Group(),
    hand = new T.Bone();
  hand.name = "mixamorigRightHand";
  model.add(hand);
  const clip = (n, v) =>
    new T.AnimationClip(n, 1, [
      new T.NumberKeyframeTrack(
        "mixamorigRightHand.position[x]",
        [0, 1],
        [v, v],
      ),
    ]);
  const s = new Sim(() => 0.5);
  s.start(
    [0, 1, 2, 3].map((id) => ({ id })),
    true,
  );
  const a = s.player,
    g = new GltfAnimator(a, model, [
      clip("idle", 0),
      clip("fastSkate", 1),
      clip("light1", 5),
    ]);
  assert.equal(g.hand, hand);
  a.speed = 15;
  for (let i = 0; i < 30; i++) g.update(1 / 60, 0, 0, 0);
  assert.ok(Math.abs(hand.position.x - 1) < 1e-3);
  a.intent.light = true;
  s.tick(1 / 60);
  g.update(1 / 60, 0, 0, 0);
  assert.ok(
    hand.position.x > 1 && hand.position.x < 5,
    "mid blend " + hand.position.x,
  );
  for (let i = 0; i < 12; i++) g.update(1 / 60, 0, 0, 0);
  assert.ok(Math.abs(hand.position.x - 5) < 1e-3);
  a.mode = "wall";
  a.move = null;
  a.wnx = 1;
  for (let i = 0; i < 30; i++) g.update(1 / 60, 0, 0, 0);
  assert.ok(
    Math.abs(hand.position.x - 1) < 1e-3,
    "wall falls back to fast skate",
  );
});
