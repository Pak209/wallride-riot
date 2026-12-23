// Every control the training course names has a name and a caption on screen.
import test from "node:test";
import assert from "node:assert/strict";
import { KEYS, ACTS, keyName } from "../src/ui/keys.js";
import { STEPS } from "../src/story/lesson.js";
import { CONTROLS } from "../src/story/guide.js";
import { TAPES, strip } from "../src/story/tapes.js";

test("every control a drill's text names is in the table of keys", () => {
  for (const s of STEPS)
    for (const modern of [true, false])
      for (const rolls of [true, false])
        s.text(
          (k) => (assert.ok(KEYS[k], `${s.name} names ${k}`), k),
          modern,
          rolls,
        );
});
test("every control on a drill's strip has a key and a caption", () => {
  for (const k of CONTROLS) assert.ok(KEYS[k] && ACTS[k], k);
  for (const tape of Object.values(TAPES))
    for (const tank of [true, false])
      for (const flip of [1, -1])
        for (const e of strip(tape, tank, flip))
          assert.ok(KEYS[e.k] && ACTS[e.k], e.k);
});
test("a control is named for whatever is held", () => {
  assert.equal(keyName("guard", false, false), "F");
  assert.equal(keyName("guard", false, true), "S");
  assert.equal(keyName("guard", true, true), "LT");
  assert.equal(keyName("special", true, false), "Click L stick");
  assert.equal(keyName("weapon", false, false), "2");
  // One nobody has listed must not stop the game.
  assert.equal(keyName("juggle", false, false), "juggle");
});
