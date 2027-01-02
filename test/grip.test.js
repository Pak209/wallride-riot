// Fingers lie on what the hand holds: round it, not short of it or inside it.
import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { NAMES, load } from "./rigs.js";
import { RetargetAnimator } from "../src/animation/retarget.js";
import { Stage } from "./stage.js";
import { HAND, HOLD, closed } from "../src/animation/hands.js";

const at = (o) => o.getWorldPosition(new T.Vector3());
for (const [id, name] of NAMES.entries())
  test(`${name}: fingers lie on every handle`, async () => {
    const s = new Stage(),
      a = s.alone(id, 0),
      an = new RetargetAnimator(a, await load(name), 2),
      f = an.arms[0],
      pad = an.pad(f);
    s.anims[id] = an;
    assert.ok(f.span > 0.06 && f.span < 0.2, "hand width " + f.span);
    for (const gear in HOLD) {
      const h = HOLD[gear];
      if (!h.round) continue;
      const left = gear === "SLINGSHOT",
        hand = an.arms[+left],
        grip = left ? a.gripL : a.grip;
      a.gear = gear;
      s.run(1.5);
      a.root.updateMatrixWorld(true);
      // Seen along the handle, from the middle of it.
      const inHand = (p) =>
          p
            .sub(at(grip))
            .applyQuaternion(
              grip.getWorldQuaternion(new T.Quaternion()).invert(),
            )
            .sub(new T.Vector3(grip.userData.palm * h.round, 0, 0))
            .setZ(0),
        far = h.round + pad;
      const [, j1, j2] = hand.fingers.map((b) => inHand(at(b)));
      for (const [n, p] of [j1, j2].entries()) {
        const gap = p.length() - far;
        assert.ok(gap > -0.012, `${gear}, joint ${n + 1} sinks in: ${gap}`);
        assert.ok(gap < 0.03, `${gear}, joint ${n + 1} stands off: ${gap}`);
      }
      const folded = hand.holds[gear].slice(0, 3).reduce((s, x) => s + x);
      assert.ok(folded > 2, `${gear} is held, not touched: ${folded}`);
    }
  });
test("a thinner handle is closed on further", () => {
  const sum = (r) =>
    closed(r, 0.02, [0.05, 0.04, 0.03]).reduce((a, b) => a + b);
  assert.ok(sum(0.015) > sum(0.03) && sum(0.03) > sum(0.05));
  assert.equal(closed(0.02, 0.02, [0.05, 0.04, 0.03]).length, 3);
  assert.ok(HAND.handle.length > 3);
});
