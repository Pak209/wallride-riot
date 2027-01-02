// Fingers on the glass become a controller, and Input reads it as one.
import test from "node:test";
import assert from "node:assert/strict";
import { TouchPad, BUTTONS, GLASS } from "../src/core/touch.js";
import { Input } from "../src/core/input.js";
import { newIntent } from "../src/core/sim.js";
import { TOUCH } from "../src/core/config.js";
import { FINGERS, KEYS, keyName } from "../src/ui/keys.js";
const PHONES = [
  [667, 331, {}],
  [844, 340, { left: 59, right: 59, bottom: 21 }],
  [932, 430, { left: 59, right: 59, bottom: 21 }],
];
// An Input with a glass controller, and what it makes of the next step.
function hands() {
  const t = new TouchPad(),
    input = new Input(),
    I = newIntent(),
    a = { yaw: 0 };
  t.on = true;
  input.touch = t;
  return {
    t,
    input,
    on: (id, finger = 1) => t.down(finger, t.spots[id].x, t.spots[id].y),
    to: (id, finger = 1) => t.move(finger, t.spots[id].x, t.spots[id].y),
    step() {
      input.poll();
      input.read(I, a, 0, 0);
      return I;
    },
  };
}
// Until the steps of a slide have been seen one after the other.
async function settled(step) {
  for (let i = 0; i < 5; i++) {
    step();
    await new Promise((r) => setTimeout(r, TOUCH.pace * 500));
  }
}
const nav = globalThis.navigator;
test.before(() =>
  Object.defineProperty(globalThis, "navigator", {
    value: {},
    configurable: true,
  }),
);
test.after(() =>
  Object.defineProperty(globalThis, "navigator", {
    value: nav,
    configurable: true,
  }),
);
test("every button has a place and a name, and none lies on another", () => {
  assert.deepEqual(
    Object.keys(TOUCH.buttons).sort(),
    Object.keys(GLASS).sort(),
  );
  // Every move of a controller is on one of them. A mate is called with the
  // weapon's button, held, and only where there is one.
  assert.deepEqual(
    [...Object.values(GLASS).flat(), "call"].sort(),
    Object.keys(BUTTONS).sort(),
  );
  for (const id in BUTTONS) assert.equal(keyName(id, "touch"), FINGERS[id]);
  for (const k in KEYS) assert.ok(FINGERS[k], k);
  for (const [w, h, safe] of PHONES) {
    const t = new TouchPad();
    t.lay(w, h, safe);
    const all = Object.entries(t.spots);
    for (const [id, s] of all) {
      assert.ok(s.x + s.r <= w - (safe.right || 0) + 1, id + " is on screen");
      assert.ok(s.y + s.r <= h - (safe.bottom || 0) + 1 && s.y - s.r >= 0, id);
      assert.ok(s.x - s.r > t.zone, id + " leaves the left thumb its room");
      assert.ok(s.r >= 18, id + " is big enough to hit");
      for (const [q, o] of all)
        // Lock and auto take turns in one place.
        if (q !== id && !(id + q).match(/^(lockauto|autolock)$/))
          assert.ok(
            Math.hypot(s.x - o.x, s.y - o.y) > s.r + o.r,
            `${id} and ${q} at ${w} x ${h}`,
          );
    }
  }
});
test("the left thumb steers from wherever it lands", () => {
  const { t, step } = hands();
  assert.equal(step().aim, null);
  t.down(1, 120, 200);
  t.move(1, 120, 160);
  assert.ok(Math.abs(step().aim) < 1e-9 && step().push, "ahead");
  t.move(1, 170, 160);
  t.move(1, 260, 160);
  assert.ok(step().aim < -1.2, "right");
  // The stick came along: a short way back turns round.
  t.move(1, 260 - TOUCH.stick.radius * 1.7, 160);
  assert.ok(step().aim > 1.2, "left");
  t.up(1);
  assert.equal(step().aim, null);
});
test("a tap shorter than a picture is not lost, nor one of two", () => {
  const { t, on, step } = hands();
  on("attack");
  t.up(1);
  on("attack", 2);
  t.up(2);
  const hits = [step().light, step().light, step().light, step().light];
  assert.deepEqual(hits, [true, false, true, false]);
});
test("a thumb slides from Dash on to Jump and holds both", async () => {
  const { t, on, to, step } = hands();
  on("dash");
  assert.ok(!step().boost);
  to("jump"); // sliding on says at once that it is held
  const I = step();
  assert.ok(I.boost && I.jump && I.jumpHeld);
  to("dash");
  await settled(step);
  assert.ok(step().boost && !step().jumpHeld);
  t.up(1);
  await settled(step);
  assert.ok(!step().boost);
});
test("Guard parries at once and guards when it is held", async () => {
  const { t, on, to, step } = hands();
  on("guard");
  let I = step();
  assert.ok(I.parry && !I.brake);
  await new Promise((r) => setTimeout(r, TOUCH.guard * 1000 + 30));
  I = step();
  assert.ok(!I.parry && I.brake);
  // The blow after it waits out the parry, which would swallow it.
  to("attack");
  assert.ok(!step().heavy);
  await new Promise((r) => setTimeout(r, TOUCH.follow * 1000));
  I = step();
  assert.ok(I.brake && I.heavy, "launcher");
  t.up(1);
  // Guard stays until the blow has surely begun: it makes it the launcher.
  await settled(step);
  assert.ok(!step().brake);
  // With the other thumb steering it is a slide, at once.
  t.down(2, 100, 200);
  t.move(2, 150, 200);
  on("guard");
  I = step();
  assert.ok(I.brake && I.steer < -0.5, "slide");
});
test("the right thumb turns the view, also from a button once it is meant", () => {
  const { t, on, input } = hands();
  t.down(1, 500, 100);
  t.move(1, 540, 100);
  assert.ok(input.touch.lookX > 80);
  t.reset();
  on("attack", 2);
  // Not on the way to another button, only out where there is none.
  const { x, y } = t.spots.attack;
  t.move(2, x - 30, y);
  assert.equal(t.lookX, 0);
  t.move(2, 480, 100);
  assert.ok(t.lookX < 0);
});
test("one button does two things: tapped, or held", async () => {
  const held = () => new Promise((r) => setTimeout(r, TOUCH.hold * 1000 + 30));
  for (const [id, tap, hold] of [
    ["attack", "light", "heavyHeld"],
    ["dash", "dodge", "boost"],
    ["special", "signature", "spin"],
  ]) {
    const { t, on, step } = hands();
    on(id);
    let I = step();
    assert.ok(!I[tap] && !I[hold], id + " waits to see which");
    t.up(1);
    I = step();
    assert.ok(I[tap] && !I[hold], id + " tapped");
    assert.ok(!step()[tap]);
    on(id);
    await held();
    I = step();
    assert.ok(!I[tap] && I[hold], id + " held");
    t.up(1);
    I = step();
    assert.ok(!I[tap] && !I[hold], id + " let go");
  }
});
test("clearing the input lets go of everything", async () => {
  const { t, on, input, step } = hands();
  on("attack");
  t.down(2, 100, 200);
  t.move(2, 100, 150);
  await new Promise((r) => setTimeout(r, TOUCH.hold * 1000 + 30));
  assert.ok(step().heavyHeld);
  input.clear();
  const I = step();
  assert.ok(!I.heavyHeld && !I.heavy && I.aim === null);
});
test("the name over a foe is never on a button, the stick or the map", () => {
  for (const [w, h, safe] of PHONES) {
    const t = new TouchPad(),
      half = 50,
      dial = [{ x: (safe.left || 0) + 62, y: 152, r: 52 }];
    t.lay(w, h, safe);
    for (const off of [[], ["gear", "swap", "trick", "auto"]]) {
      t.off = new Set(off);
      const round = [
        ...Object.keys(t.spots)
          .filter((id) => !t.off.has(id))
          .map((id) => t.spots[id]),
        { ...t.rest, r: 62 * t.k },
        ...dial,
      ];
      for (let x = half; x <= w - half; x += 7)
        for (let y = 90; y < h * 0.8; y += 9) {
          const at = t.clear(x, y, half, dial);
          assert.ok(at >= half && at <= w - half, `${x}, ${y} goes to ${at}`);
          for (const s of round)
            assert.ok(
              Math.abs(at - s.x) >= s.r + half - 0.1 ||
                y <= s.y - s.r - TOUCH.sign[0] ||
                y >= s.y + s.r + TOUCH.sign[1],
              `${x}, ${y} at ${w} x ${h}`,
            );
        }
    }
  }
});
