// Dez in the first fight: one line at a time, each until it is done.
import test from "node:test";
import assert from "node:assert/strict";
import { Coach, STEPS } from "../src/story/coach.js";
import { need } from "../src/progress/save.js";
const me = { speed: 10, mode: "ground" },
  hit = (id = "light1", a = me) => ({ type: "hit", a, data: { id } });

test("skate, hit, ride a wall; a launcher only for whoever has it", () => {
  const c = new Coach();
  assert.equal(c.step.id, "skate");
  c.event(hit(), me);
  assert.equal(c.step.id, "skate", "one thing after another");
  for (let i = 0; i < 90; i++) c.tick(me, 1 / 60);
  assert.equal(c.step.id, "hit");
  c.event(hit("light1", {}), me);
  for (let i = 0; i < 3; i++) c.event(hit(), me);
  assert.equal(c.step.id, "wall");
  for (let i = 0; i < 30; i++) c.tick({ speed: 9, mode: "wall" }, 1 / 60);
  assert.equal(c.step, null);
  assert.equal(c.line(true), "");
  c.event(hit(), me);
  c.tick(me, 1);
  assert.equal(new Coach({ launch: true }).steps.length, STEPS.length);
});
test("its lines name the controls, and by touch they fit one row", () => {
  const c = new Coach({ launch: true });
  for (; c.step; c.add(99)) {
    assert.ok(!/[{}]/.test(c.line(false, (k) => k.toUpperCase())));
    assert.ok(c.line(true).length < 46, c.line(true));
  }
});
test("levels come slower the further one is", () => {
  const upTo = (l) => {
    let xp = 0;
    for (let i = 1; i < l; i++) xp += need(i);
    return xp / 550; // matches
  };
  assert.ok(upTo(2) < 1.3, "the first after the first fight or so");
  assert.ok(upTo(8) > 12 && upTo(8) < 20);
  assert.ok(upTo(20) > 60 && upTo(20) < 90);
});
