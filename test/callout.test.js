import test from "node:test";
import assert from "node:assert/strict";
import { Callout } from "../src/ui/callout.js";
import { CALL } from "../src/core/config.js";

const W = 1280,
  TOP = 238,
  HIGH = 60,
  TICK = 1 / 60;
// How far the word is from a body; below zero it lies on it.
const between = (x, wide, l, r) =>
  Math.max(l - (W / 2 + x + wide / 2), W / 2 + x - wide / 2 - r);
// `path(i)` is the body in picture i: left, right, top, low.
function show(c, wide, path, n = 40) {
  const at = [];
  for (let i = 0; i < n; i++) {
    c.clear();
    c.body(...path(i));
    at.push(c.place(wide, HIGH, TOP, W, TICK));
  }
  return at;
}

test("a word that is in nobody's way stays in the middle", () => {
  for (const body of [
    [600, 680, 330, 480], // below it
    [900, 980, 200, 400], // beside it
    [600, 680, 20, 200], // above it
  ])
    assert.deepEqual(new Set(show(new Callout(), 300, () => body)).size, 1);
  const c = new Callout();
  assert.equal(c.place(300, HIGH, TOP, W, TICK), 0, "nobody there");
});

test("a word that would lie on a body stands beside it from its first picture", () => {
  for (const wide of [180, 300, 420])
    for (const x of [545, 600, 640, 700, 735]) {
      const [l, r] = [x - 35, x + 35],
        at = show(new Callout(), wide, () => [l, r, 220, 420]);
      for (const q of at)
        assert.ok(between(q, wide, l, r) > CALL.clear - 1, `${x} ${wide} ${q}`);
      // On the side with more room, all of it in the picture.
      assert.ok(at[0] > 0 === x <= W / 2, `side of ${x}: ${at[0]}`);
      assert.ok(Math.abs(at[0]) + wide / 2 < W / 2);
    }
});

test("it keeps its side until it is gone, wherever the body goes", () => {
  const c = new Callout(),
    // He comes across the picture, right under the word.
    at = show(c, 260, (i) => [500 + i * 5, 570 + i * 5, 220, 420]);
  assert.ok(at.every((x) => x > 0));
  assert.ok(at.every((x, i) => !i || x >= at[i - 1] - 1e-9));
  // The next word, while the first is still there, stands on the same side.
  assert.ok(show(c, 380, () => [700, 770, 220, 420]).every((x) => x > 0));
  c.rest();
  assert.ok(show(c, 260, () => [700, 770, 220, 420]).every((x) => x < 0));
});

test("who comes up under a word has it slide away in a few pictures", () => {
  const at = show(new Callout(), 300, (i) => [605, 675, 330 - i * 12, 480]),
    free = at.findIndex((x) => between(x, 300, 605, 675) > 0),
    hit = at.findIndex((x) => x);
  assert.ok(hit > 0 && free - hit <= 8, `${hit} to ${free}`);
});
