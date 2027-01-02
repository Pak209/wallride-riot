// Keys and buttons in other places, the save as a line of text, and difficulty.
import test from "node:test";
import assert from "node:assert/strict";
import * as B from "../src/core/binds.js";
import { Input } from "../src/core/input.js";
import { TouchPad } from "../src/core/touch.js";
import { keyName, rename } from "../src/ui/keys.js";
import { packSave, unpackSave } from "../src/progress/transfer.js";
import { clean, newSave } from "../src/progress/save.js";
import { Sim } from "../src/core/sim.js";
import { DIFFICULTY } from "../src/core/config.js";

test("a key that is taken trades places, so nothing is left without one", () => {
  const b = B.newBinds();
  assert.ok(B.bind(b, "keys", "jump", "KeyF"));
  assert.equal(B.keyFor(b, "KeyF"), "Space");
  assert.equal(B.keyFor(b, "Space"), "KeyF", "the guard went to the space bar");
  assert.ok(B.bind(b, "keys", "jump", "KeyP"));
  assert.equal(B.keyFor(b, "KeyP"), "Space");
  assert.equal(B.keyFor(b, "KeyF"), null, "F does nothing now");
  assert.equal(B.keyFor(b, "Digit1"), "Digit1", "what has no name stays");
  for (const no of ["Escape", "Enter", "KeyM", "", 7])
    assert.equal(B.bind(b, "keys", "jump", no), false);
  const codes = B.actsOf("keys").map((a) => B.boundTo(b, "keys", a));
  assert.equal(new Set(codes).size, codes.length);
});
test("whatever is done to them, every move keeps a key and a button of its own", () => {
  let seed = 7;
  const dice = (n) => (seed = (seed * 16807) % 2147483647) % n,
    b = B.newBinds(),
    codes = ["KeyP", "KeyJ", "Space", "KeyW", "KeyF", "KeyZ", "Digit4"];
  for (let i = 0; i < 400; i++) {
    for (const kind of ["keys", "pad"]) {
      const acts = B.actsOf(kind);
      B.bind(
        b,
        kind,
        acts[dice(acts.length)],
        kind === "pad" ? dice(18) : codes[dice(codes.length)],
      );
      const all = acts.map((a) => B.boundTo(b, kind, a));
      assert.equal(new Set(all).size, acts.length);
    }
    B.trade(b, B.PLACES[dice(7)], B.PLACES[dice(7)]);
    assert.equal(new Set(B.PLACES.map((p) => b.glass[p] || p)).size, 7);
  }
  assert.deepEqual(B.cleanBinds(JSON.parse(JSON.stringify(b))), b);
});
test("broken binds from the disk are not used", () => {
  const none = B.newBinds();
  for (const raw of [
    null,
    "x",
    { keys: { jump: "KeyF" } }, // the guard's
    { pad: { jump: 99 } },
    { keys: { jump: 5 } },
    { glass: { attack: "jump" } },
  ])
    assert.deepEqual(B.cleanBinds(raw), none);
});
test("a moved button of a controller does its move", () => {
  const input = new Input(),
    buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
  B.bind(input.binds, "pad", "jump", 2);
  buttons[2] = { pressed: true, value: 1 };
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
      getGamepads: () => [
        { connected: true, mapping: "standard", axes: [0, 0, 0, 0], buttons },
      ],
    },
  });
  input.poll();
  assert.ok(input.tap.has("pad:jump") && !input.tap.has("pad:light"));
});
test("every name on the screen follows a moved control", () => {
  const b = B.newBinds();
  B.bind(b, "keys", "guard", "KeyP");
  B.bind(b, "pad", "lock", 3);
  B.bind(b, "keys", "up", "KeyI");
  rename(B.namesOf(b));
  assert.equal(keyName("guard", false, false), "P");
  assert.equal(keyName("parry", false, false), "P");
  assert.equal(keyName("lock", true), "Y");
  assert.equal(keyName("auto", true), "Hold Y");
  assert.equal(keyName("move", false), "I A S D");
  assert.equal(keyName("guard", "touch"), "Guard", "the glass has its own");
  assert.equal(keyName("heavy", false), "X");
  rename({});
  assert.equal(keyName("guard", false, false), "F");
});
test("buttons on the glass trade places, auto-skate along with the lock", () => {
  const t = new TouchPad(),
    was = structuredClone(t.spots),
    b = B.newBinds();
  B.trade(b, "attack", "lock");
  t.setPlaces(b.glass);
  assert.deepEqual(t.spots.attack, was.lock);
  assert.deepEqual(t.spots.lock, was.attack);
  assert.deepEqual(t.spots.auto, was.attack);
  assert.deepEqual(t.spots.jump, was.jump);
  B.trade(b, "attack", "lock");
  assert.deepEqual(b, B.newBinds());
});
test("a save comes out of its line as it went in", async () => {
  const s = newSave();
  s.volts = 4321;
  s.avatars[2].level = 17;
  const whole = clean(JSON.parse(JSON.stringify(s)));
  for (const packs of [true, false]) {
    const line = await packSave(whole, packs);
    assert.match(line, /^KC1[zp]\.[\w-]+\.\w+$/);
    assert.deepEqual(await unpackSave(line), whole);
    // Mail breaks long lines and puts spaces round them.
    assert.deepEqual(
      await unpackSave("  " + line.slice(0, 60) + "\n" + line.slice(60) + " "),
      whole,
    );
    assert.equal(await unpackSave(line.slice(0, -20)), null, "cut short");
    assert.equal(await unpackSave(line.replace(/\.(.)/, ".A$1")), null);
  }
  for (const bad of ["", "hello", "KC1z.AAAA.0", "KC1p.e30.x", null])
    assert.equal(await unpackSave(bad), null);
});
test("a line that unpacks to far too much is refused", async () => {
  const s = newSave();
  s.pad = "x".repeat(8e6);
  assert.equal(await unpackSave(await packSave(s, true)), null);
});
test("difficulty reaches the crews too, and leaves one's own alone", () => {
  const wits = {
      react: 0.2,
      parry: 0.3,
      aggression: 0.8,
      damage: 1,
      attackers: 2,
    },
    sim = new Sim(() => 0.5),
    at = (level, side = 1) => {
      sim.level = DIFFICULTY[level];
      return sim.witsOf({ wits, side });
    };
  assert.deepEqual(at("normal"), wits);
  assert.ok(at("easy").damage < 1 && at("easy").react > 0.2);
  assert.ok(at("hard").damage > 1 && at("hard").react < 0.2);
  assert.deepEqual(at("hard", 2), wits);
  assert.equal(sim.witsOf({}), null);
});
