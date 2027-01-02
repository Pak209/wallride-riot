// The intro and the crews, headless.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, newIntent } from "../src/core/sim.js";
import { useMap, collide, groundAt } from "../src/core/world.js";
import { PROLOGUE } from "../src/core/config.js";
import { route, way } from "../src/core/nav.js";
import { Prologue, SCENES } from "../src/story/prologue.js";
import { LONG, placeAt, lens } from "../src/story/sighting.js";
import { CREW_LIST, holderAt, holderOf } from "../src/story/crews.js";
import { CHAPTERS, isBoss } from "../src/story/chapters.js";
import { SHOTS } from "../src/camera/shots.js";
import { WARDS, PLACES } from "../src/maps/town.js";
import * as Save from "../src/progress/save.js";
const DT = 1 / 60,
  rng = (seed) => () =>
    (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
// Plays the intro: `drive(sim, script, intent)` has the sticks.
function play(who, drive) {
  useMap("town");
  const s = new Sim(rng(who + 3)),
    script = new Prologue(),
    save = Save.newSave(),
    seen = [];
  s.start(
    [who, ...[0, 1, 2, 3].filter((i) => i !== who)].map((id, n) => ({
      id,
      build: n ? null : Save.buildFor(save, id),
    })),
    false,
    false,
    script,
  );
  for (let i = 0; i < 60 * 90; i++) {
    drive(s, script, Object.assign(s.player.intent, newIntent()));
    s.tick(DT);
    s.drain(() => {});
    assert.ok(!s.over && s.player.hp > 0, "nobody loses the intro");
    if (script.phase !== "coils") assert.ok(s.player.fuel < 2, "no rocket yet");
    if (!script.scene) continue;
    seen.push(script.scene);
    for (const a of s.team)
      if (a.hp) {
        assert.ok(!collide(a, 0.35).hit, script.scene + ": in a wall");
        assert.ok(Math.abs(a.y - groundAt(a.x, a.z, a.y + 0.5)) < 0.3);
      }
    if (!script.resume(s)) return { s, seen };
  }
  return { s, seen };
}
test("the intro comes to its end, skated through or stood through", () => {
  const all = ["sight", "ambush", "rescue", "ready"];
  for (const who of [0, 1, 2, 3]) {
    const quick = play(who, (s, script, I) => {
      const p = s.player,
        to = script.spot;
      I.push = true;
      if (to && route(p, to.x, 0, to.z))
        I.aim = Math.atan2(way.x - p.x, way.z - p.z);
      if (script.phase === "coils") I.boost = true;
    });
    assert.deepEqual(quick.seen, all);
    assert.ok(quick.s.time < 55, "in " + quick.s.time);
    const idle = play(who, () => {});
    assert.deepEqual(idle.seen, all);
    assert.ok(
      idle.s.time <=
        PROLOGUE.sight[1] +
          LONG +
          PROLOGUE.walk +
          PROLOGUE.chase +
          PROLOGUE.coils +
          1,
    );
  }
});
test("the one on the tower goes up the outside of it, and the lens is never in it", () => {
  useMap("town");
  for (let t = 0; t < LONG; t += 1 / 30) {
    const q = placeAt(t),
      { eye } = lens(t),
      at = t.toFixed(2) + " s";
    assert.ok(q.y >= groundAt(q.x, q.z, 99) - 0.35, at + ": inside the tower");
    assert.ok(eye[1] > groundAt(eye[0], eye[2], 99) + 0.3, at + ": lens in it");
  }
  assert.ok(Math.abs(placeAt(LONG).y - 59) < 0.01);
});
test("what is said in the intro has a speaker and a picture", () => {
  for (const id in SCENES)
    for (const [who, text, shot] of SCENES[id]) {
      assert.ok(
        ["dez", "you", "Pim", "Dash", "Otto", "tell"].includes(who) && text,
      );
      assert.ok(SHOTS[shot], shot);
    }
});
test("eight crews: each has a sign, a boss, a ground and wards of its own", () => {
  assert.equal(CREW_LIST.length, 8);
  const held = CREW_LIST.flatMap((c) => c.wards);
  assert.equal(new Set(held).size, held.length, "no ward twice");
  for (const c of CREW_LIST) {
    assert.ok(c.creed && c.meet && /^M/.test(c.mark) && c.color, c.id);
    assert.ok(
      PLACES.some((p) => p.id === c.id),
      c.id + " has a door in town",
    );
    const own = CHAPTERS.filter((q) => q.arena === c.id);
    assert.ok(own.length >= 2 && isBoss(own.at(-1)), c.id);
    assert.ok(
      own
        .at(-1)
        .waves.flat()
        .some((f) => f.name === c.boss),
      c.boss,
    );
    for (const w of c.wards)
      assert.ok(
        WARDS.some((q) => q.id === w),
        w,
      );
  }
  assert.equal(holderOf("lantern"), null);
  assert.equal(holderAt(-40, -40).id, "district");
});
