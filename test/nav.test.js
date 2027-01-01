// The route map and the index of solids give the same answers as looking at
// everything, also in a town where they look at very little.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as W from "../src/core/world.js";
import {
  nodes,
  fieldTo,
  distanceTo,
  nodeAt,
  route,
  way,
} from "../src/core/nav.js";
const { abs, min, max } = Math;
let n = 11;
const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647,
  some = (list) => list[(rnd() * list.length) | 0];

test("what is near is all that a look at everything finds, in its order", () => {
  for (const id of ["harbor", "town"]) {
    W.useMap(id);
    for (let k = 0; k < 3000; k++) {
      const x = (rnd() * 2 - 1) * W.LIMIT,
        z = (rnd() * 2 - 1) * W.LIMIT,
        r = rnd() * 3,
        w = rnd() * 30,
        solid = (b, a) => abs(x - b.x) <= b.hx + a && abs(z - b.z) <= b.hz + a;
      for (const what of ["boxes", "wedges"]) {
        const all = (a) => W[what].filter((b) => solid(b, a));
        assert.deepEqual(
          W.near(x, z, r)[what].filter((b) => solid(b, r)),
          all(r),
        );
        assert.deepEqual(
          W.within(x - w, x + w, z - w, z + w, [], what).filter((b) =>
            solid(b, w),
          ),
          all(w),
        );
      }
      const by = (q) =>
        min(q.ax, q.bx) <= x + r &&
        max(q.ax, q.bx) >= x - r &&
        min(q.az, q.bz) <= z + r &&
        max(q.az, q.bz) >= z - r;
      assert.deepEqual(W.near(x, z, r).rails.filter(by), W.rails.filter(by));
    }
  }
});
test("a distance that is asked for early is the one at the end", () => {
  for (const id of ["drain", "town"]) {
    W.useMap(id);
    for (let k = 0; k < 12; k++) {
      const goal = some(nodes),
        early = [...Array(12)].map(() => {
          const a = some(nodes);
          return [a, distanceTo(a.x, a.y, a.z, goal.x, goal.y, goal.z)];
        }),
        f = fieldTo(nodeAt(goal.x, goal.y, goal.z));
      for (const [a, d] of early)
        assert.equal(d, f[nodeAt(a.x, a.y, a.z).id], id);
    }
  }
});
test("a way over a launch pad names the pad that lies there now", () => {
  W.useMap("district");
  W.useMap("drain");
  W.useMap("district");
  let over = 0;
  for (const p of W.pads)
    if (route({ x: p.x, y: p.y, z: p.z }, p.tx, p.ty, p.tz) && way.pad) {
      assert.equal(way.pad, W.pads[way.pad.id]);
      over++;
    }
  assert.ok(over > 2, over + " pads");
});
