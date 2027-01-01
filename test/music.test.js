// The score of the music: what is written for each step, without a sound.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { notes } from "../src/effects/music.js";
import { PLACES, Rotation } from "../src/effects/rotation.js";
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
test("no song comes twice in a row, and every place begins with its own", () => {
  const turns = new Rotation(() => 0.6);
  for (const [place, { own }] of Object.entries(PLACES)) {
    for (const name of own)
      assert.ok(
        existsSync(new URL(`../music/${name}.m4a`, import.meta.url)),
        name,
      );
    let last = turns.next(place);
    assert.ok(own.includes(last), place);
    for (let i = 0; i < 6; i++) {
      const song = turns.next(place, true);
      assert.notEqual(song, last, place);
      last = song;
    }
    // Left while the next one was only being got ready: that one is still to come.
    const heard = last;
    turns.next(place, true);
    turns.back(place, heard);
    const again = turns.next(place);
    assert.ok(own.includes(again));
    if (own.length > 1) assert.notEqual(again, last, "coming back to " + place);
  }
});
