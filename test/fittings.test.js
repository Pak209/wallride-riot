// Every skate part has a look, it lies at the skate, and it is cheap to draw.
import test from "node:test";
import assert from "node:assert/strict";
import { build, GEAR } from "../src/characters/gear.js";
import { FITS } from "../src/characters/fittings.js";
import { PARTS, SLOTS } from "../src/progress/parts.js";
import {
  newSave,
  lookFor,
  cleanLook,
  gainPart,
  fitPart,
} from "../src/progress/save.js";
import { RIVALS, foeOf } from "../src/progress/wars.js";
import { foeLook } from "../src/story/foes.js";

const bones = { bones: ["LeftFoot", "RightFoot"].map((name) => ({ name })) },
  none = Object.keys(GEAR).map(() => ""),
  shape = (...fit) => build(0, none, 0xffffff, 1, bones, fit);
test("each part can be seen on a skate, and keeps to it", () => {
  assert.deepEqual(Object.keys(FITS).sort(), Object.keys(PARTS).sort());
  for (const id in PARTS) {
    const g = shape(id);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    assert.ok(g.index.count > 30, id);
    assert.ok([...g.attributes.position.array].every(Number.isFinite), id);
    assert.ok(min.y > -0.012, id + " goes into the ground: " + min.y);
    assert.ok(max.y < 0.3 && max.z < 0.2 && min.z > -0.27, id);
    assert.ok(Math.max(max.x, -min.x) < 0.13, id);
  }
});
test("the dearest set costs less than a skater far away", () => {
  const dear = Object.keys(SLOTS).map((slot) =>
    Object.keys(PARTS)
      .filter((id) => PARTS[id].slot === slot)
      .reduce((a, b) => (shape(a).index.count > shape(b).index.count ? a : b)),
  );
  const n = shape(...dear).index.count / 3;
  // Without the model there is one skate; a pair is twice that.
  assert.ok(n * 2 < 9100, dear + ": " + n * 2);
});
test("a look carries the parts, from the save, a rival and a stranger", () => {
  const s = newSave();
  gainPart(s, "storm");
  assert.ok(fitPart(s, 1, "motor", "storm"));
  assert.deepEqual(lookFor(s, 1).fit, { motor: "storm" });
  assert.deepEqual(lookFor(s, 1, { fit: { motor: "" } }).fit, { motor: "" });
  assert.deepEqual(s.avatars[1].fit, { motor: "storm" }, "only tried on");
  const r = RIVALS[0];
  assert.deepEqual(foeLook(foeOf({ rival: r })).fit, r.fit);
  assert.deepEqual(
    cleanLook({ fit: { motor: "slicks", wheels: "slicks", boots: 4, x: "y" } })
      .fit,
    { wheels: "slicks" },
  );
  assert.deepEqual(cleanLook({ fit: "__proto__" }).fit, {});
  assert.deepEqual(cleanLook(null).fit, {});
});
