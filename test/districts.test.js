// The new districts keep to their own ground and leave the streets free.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as W from "../src/core/world.js";
import { DISTRICTS } from "../src/maps/districts/index.js";
import { LOOP_AT } from "../src/maps/skyloop.js";
const { abs, max } = Math;
for (const d of DISTRICTS)
  test(d.name + " keeps to its place", () => {
    const [x0, x1, z0, z1] = d.at,
      inside = (x, z, r = 0) =>
        x >= x0 - r && x <= x1 + r && z >= z0 - r && z <= z1 + r;
    const solids = [];
    const take = (a, b, c, e) => solids.push([a, b, c, e]);
    d.build({
      block: take,
      wedge: (axis, ...at) => take(...at),
      rail: (ax, ay, az, bx, by, bz) =>
        assert.ok(inside(ax, az) && inside(bx, bz), "a rail at " + [ax, az]),
      pad: (x, z, tx, tz) =>
        assert.ok(inside(x, z) && inside(tx, tz), "a pad at " + [x, z]),
    });
    for (const [a, b, c, e] of [...d.buildings, ...d.towers, ...solids]) {
      assert.ok(a < b && c < e, "the right way round: " + [a, b, c, e]);
      assert.ok(inside(a, c) && inside(b, e), "inside: " + [a, b, c, e]);
      assert.ok(
        max(abs(a), abs(b), abs(c), abs(e)) <= 346,
        "off the outer lane: " + [a, b, c, e],
      );
    }
    for (const b of [...d.buildings, ...d.towers])
      assert.ok(
        !(b[0] < 9 && b[1] > -9) && !(b[2] < 9 && b[3] > -9),
        "off the avenue: " + b,
      );
    for (const b of d.buildings)
      assert.ok(b[4] >= 4 && b[4] <= 18, "can be climbed: " + b);
    for (const q of d.places) assert.ok(inside(...q.at), q.id);
    for (const c of d.capsules) assert.ok(inside(c[0], c[1]), "capsule " + c);
  });
test("the avenues and the Skyloop can be skated from end to end", () => {
  W.useMap("town");
  for (const s of [-1, 1])
    for (const o of [-4, 4])
      for (let u = 150; u < 350; u += 0.5)
        for (const [x, z] of [
          [o, s * u],
          [s * u, o],
        ])
          assert.ok(
            !W.collide({ x, y: W.groundAt(x, z, 99), z }).touch ||
              !W.collide({ x, y: 0, z }).touch,
            "the avenue at " + [x, z],
          );
  for (let u = -LOOP_AT; u <= LOOP_AT; u += 1)
    for (const s of [-1, 1])
      for (const [x, z] of [
        [u, s * LOOP_AT],
        [s * LOOP_AT, u],
      ]) {
        assert.ok(
          abs(W.groundAt(x, z, 8.2) - 8) < 0.01,
          "the deck at " + [x, z],
        );
        assert.ok(!W.collide({ x, y: 8, z }).touch, "free at " + [x, z]);
      }
});
