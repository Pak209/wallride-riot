// The stat sheet: points by level, what they do in a fight, and equal sums online.
import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/progress/save.js";
import * as T from "../src/progress/stats.js";
import { offers, foeOf } from "../src/progress/wars.js";
import { combine } from "../src/progress/mods.js";
import { STATS } from "../src/core/config.js";
import { Sim } from "../src/core/sim.js";
import { useMap } from "../src/core/world.js";
import { hit } from "../src/combat/combat.js";
import { MOVES } from "../src/combat/moves.js";

const copy = (v) => JSON.parse(JSON.stringify(v));
const at = (level, stats = {}) => {
  const s = S.newSave();
  s.avatars[0].level = level;
  Object.assign(s.avatars[0].stats, stats);
  return s;
};
test("a level gives a point, nobody fills the sheet, and points come back", () => {
  assert.equal(T.leftOf(at(1).avatars[0]), 0);
  assert.equal(T.leftOf(at(4).avatars[0]), 3);
  const a = at(S.LEVEL_MAX).avatars[0];
  assert.equal(T.leftOf(a), STATS.points);
  assert.ok(STATS.points < STATS.max * T.KEYS.length);
  for (let i = 0; i < STATS.max; i++) assert.ok(T.addStat(a, "speed", 1));
  assert.ok(!T.addStat(a, "speed", 1), "full");
  assert.ok(!T.addStat(a, "luck", 1), "no such stat");
  assert.ok(T.addStat(a, "speed", -1) && !T.addStat(a, "health", -1));
  assert.equal(T.leftOf(a), STATS.points - STATS.max + 1);
  for (let i = 0; i < 99; i++) for (const k of T.KEYS) T.addStat(a, k, 1);
  assert.equal(T.sumOf(a.stats), STATS.points);
});
test("saves keep the sheet, older ones get theirs, and made-up ones are cut", () => {
  const s = at(6, { attack: 3, health: 2 });
  assert.deepEqual(S.clean(copy(s)).avatars[0].stats, s.avatars[0].stats);
  const old = copy(at(9));
  delete old.avatars[0].stats;
  assert.equal(T.leftOf(S.clean(old).avatars[0]), 8);
  for (const bad of [
    { attack: 99, health: 99, speed: 99 },
    { speed: -4 },
    [],
    7,
    null,
    { attack: "9", speed: NaN },
  ]) {
    const raw = copy(at(13));
    raw.avatars[0].stats = bad;
    const q = S.clean(raw).avatars[0].stats;
    assert.ok(T.sumOf(q) <= 12);
    for (const k of T.KEYS) assert.ok(q[k] >= 0 && q[k] <= STATS.max);
  }
});
test("online everybody has the same number of points, laid out as they like", () => {
  for (const q of [
    {},
    { attack: 5 },
    { speed: 10, attack: 10 },
    { health: 10 },
  ]) {
    const full = T.filled({ ...T.noStats(), ...q });
    assert.equal(T.sumOf(full), STATS.points);
    for (const k in q) assert.ok(full[k] >= q[k]);
    for (const k of T.KEYS) assert.ok(full[k] <= STATS.max);
  }
  const fresh = S.buildFor(at(1), 0, true).mods,
    five = combine(T.statMods(T.filled(T.noStats())));
  assert.deepEqual(fresh, five);
});
test("bots get as many points as the player's skater, by level alone", () => {
  for (const r of [() => 0, () => 0.999, Math.random]) {
    const q = T.dealt(17, r);
    assert.equal(T.sumOf(q), 17);
    for (const k of T.KEYS) assert.ok(q[k] <= STATS.max);
  }
  const s = at(13);
  for (const o of offers(s, 0)) assert.equal(T.sumOf(o.stats), 12);
  const before = foeOf(offers(s, 0)[0]);
  Object.assign(s.avatars[0].stats, { attack: 10 });
  assert.deepEqual(foeOf(offers(s, 0)[0]), before, "not by what you picked");
});
test("each stat does what it says, and no fraction of a blow is lost", () => {
  useMap("district");
  const fight = (mine, theirs, blows = 40) => {
    const s = new Sim(() => 0.5);
    s.start(
      [mine, theirs].map((q, id) => ({
        id: id * 2,
        build: { mods: combine(T.statMods({ ...T.noStats(), ...q })) },
      })),
      true,
    );
    const [a, b] = s.team;
    let sum = 0;
    for (let i = 0; i < blows; i++) {
      b.hp = b.maxHp;
      b.inv = b.parry = b.shield = 0;
      b.guard = false;
      a.combo = 0;
      hit(a, b, MOVES.light1, s);
      sum += b.maxHp - b.hp;
    }
    return { sum, a, b };
  };
  const none = fight({}, {});
  assert.ok(none.sum > 40);
  const near = (x, y) =>
    assert.ok(Math.abs(x / none.sum - y) < 0.02, x / none.sum + " for " + y);
  const { force } = STATS.gives.attack,
    { armor, weight } = STATS.gives.defense;
  near(fight({ attack: 1 }, {}).sum, 1 + force);
  near(fight({ attack: 10 }, {}).sum, 1 + 10 * force);
  near(fight({}, { defense: 10 }).sum, 1 + 10 * armor);
  const far = fight({}, { defense: 10, health: 10 }).b;
  assert.equal(far.maxHp, none.b.maxHp + 10 * STATS.gives.health.hp);
  assert.ok(
    Math.abs(far.prof.weight / none.b.prof.weight - 1 - 10 * weight) < 1e-9,
  );
  const fast = fight({ speed: 10 }, {}).a.prof;
  assert.ok(fast.top > none.a.prof.top && fast.accel > none.a.prof.accel);
});
