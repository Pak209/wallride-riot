// The packed people of Kagari Ward: all there, light, and with joints in a body.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LOOKS } from "../src/effects/townsfolk-looks.js";
const file = readFileSync("models/townsfolk.glb"),
  json = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)));

test("each look has a light mesh that hangs on the bones", () => {
  assert.deepEqual(
    json.meshes.map((m) => m.name).sort(),
    Object.keys(LOOKS).sort(),
  );
  for (const m of json.meshes) {
    const [p] = m.primitives;
    assert.ok(json.accessors[p.indices].count <= 8000 * 3, m.name);
    assert.ok("_BONE" in p.attributes && "_HOLD" in p.attributes, m.name);
  }
  assert.ok(file.length < 2.2e6, "the game ships as one file");
});
test("joints lie where a body has them", () => {
  for (const name in LOOKS) {
    const { joints, bright } = json.nodes.find((n) => n.name === name).extras,
      [hips, chest, neck, arm, elbow, armR, , leg, knee, ankle] = joints;
    assert.equal(joints.length, 13, name);
    assert.ok(bright > 0, name);
    assert.ok(ankle[1] < knee[1] && knee[1] < leg[1], name);
    assert.ok(
      hips[1] < chest[1] && chest[1] < arm[1] && arm[1] < neck[1],
      name,
    );
    assert.ok(arm[0] > 0.1 && elbow[0] > arm[0] + 0.15, name);
    assert.equal(armR[0], -arm[0], name);
  }
});
test("whoever walks has colours to choose from", () => {
  const walks = Object.values(LOOKS).filter((l) => l.walks);
  assert.ok(walks.length >= 5);
  for (const l of walks) assert.equal(new Set(l.coats).size, 5);
});
