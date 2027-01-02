// Who is drawn in how much detail, by distance.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { detail } from "../src/effects/detail.js";
import { FIGHTERS, OTHERS } from "../src/core/config.js";

const mesh = (far, was) => {
  const got = [];
  detail(
    far.map((far, i) => ({ far, level: was?.[i] ?? null })),
    FIGHTERS.levels,
    FIGHTERS.stay,
    (o, l) => got.push(l.mesh),
  );
  return got;
};
test("the one in front of the lens is whole, the rest lighter", () => {
  assert.deepEqual(mesh([5, 5.5, 5.8, 20, 60]), [0, 1, 2, 2, 3]);
  assert.deepEqual(mesh([20, 21]), [2, 2]);
});
test("nobody flickers between two levels on the edge", () => {
  const [whole] = FIGHTERS.levels,
    far = whole.within * 1.1;
  assert.deepEqual(mesh([far], [whole]), [0]);
  assert.deepEqual(mesh([far]), [1]);
});
test("six skaters at their nearest leave room for an arena", () => {
  const all = JSON.parse(
      readFileSync(new URL("../models/skaters-far.json", import.meta.url)),
    ),
    size = (m) =>
      m
        ? Math.max(...Object.values(all).map((k) => k.levels[m - 1].count)) / 3
        : 50740,
    sum = mesh([4, 4, 4, 4, 4]).reduce((s, m) => s + size(m), size(0));
  assert.ok(sum < 165000, sum + " triangles of skaters alone");
  for (const l of [...FIGHTERS.levels, ...OTHERS.levels])
    for (const k of Object.values(all)) assert.ok(l.mesh <= k.levels.length);
});
