// The score of the music: what is written for each step, without a sound.
import test from "node:test";
import assert from "node:assert/strict";
import { notes } from "../src/effects/music.js";
const bars = (song, heat) =>
  Array.from({ length: 64 }, (_, i) => notes(song, i, heat));
const count = (song, heat, what) =>
  bars(song, heat)
    .flat()
    .filter((n) => n[0] === what).length;

test("a fight grows with its heat, and the street stays calm", () => {
  assert.equal(count("fight", 0, "lead"), 0);
  assert.ok(count("fight", 1, "lead") > 20);
  assert.ok(count("fight", 1, "hat") > count("fight", 0, "hat"));
  assert.ok(count("town", 1, "kick") < count("fight", 0, "kick"));
  assert.equal(count("town", 1, "lead"), 0);
});
test("every note can be played, and a step never holds too many", () => {
  for (const song of ["town", "fight"])
    for (const heat of [0, 0.5, 1])
      for (const step of bars(song, heat)) {
        assert.ok(step.length <= 9, step.length);
        for (const [what, n, v] of step) {
          assert.ok(what && n >= 0 && n < 36 && v > 0 && v <= 1);
        }
      }
});
