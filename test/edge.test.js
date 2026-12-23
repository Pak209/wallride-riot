import test from "node:test";
import assert from "node:assert/strict";
import { clearEdges, edgeX, edgeY, ROOM, STEP } from "../src/ui/edge.js";

test("bars waiting at the edge of the window never lie on each other", () => {
  for (const [w, h] of [
    [640, 360],
    [1100, 650],
    [1920, 1080],
  ])
    for (const label of [NaN, w * 0.05, w * 0.95])
      for (const side of [-1, 1])
        for (const start of [0.2, 0.55, 0.77]) {
          clearEdges(label, h * 0.55);
          const x = edgeX(side, w);
          const at = [0, 1, 2].map(() => edgeY(x, h * start, h * 0.8));
          for (const y of at) {
            assert.ok(y > 20 && y < h - 20, `${y} of ${h}`);
            if ((label < w / 2 ? -1 : 1) === side && label)
              assert.ok(Math.abs(y - h * 0.55) > 20, "under the label");
          }
          at.sort((a, b) => a - b);
          assert.ok(at[1] - at[0] > STEP - 0.1 && at[2] - at[1] > STEP - 0.1);
          assert.ok(x >= ROOM && x <= w - ROOM);
        }
});

test("a bar with the edge to itself stays where its foe is", () => {
  clearEdges();
  assert.equal(edgeY(1853, 300, 860), 300);
  assert.equal(edgeY(67, 300, 860), 300);
  assert.equal(edgeY(1853, 500, 860), 500);
});

test("bars of foes above or below the view keep clear of each other too", () => {
  clearEdges(960, 300);
  assert.equal(edgeY(960, 500, 860), 500);
  assert.equal(edgeY(1000, 500, 860), 500 + STEP);
  assert.equal(edgeY(1300, 500, 860), 500);
  assert.ok(edgeY(940, 300, 860) > 320, "under the label");
});
