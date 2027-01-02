// Tiers, the ways to a boss, what bosses drop, the street, and the Bell parry.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/progress/save.js";
import { COSMETICS } from "../src/progress/catalog.js";
import { WINNABLE, movesOf, prizeOf } from "../src/progress/moves.js";
import { CREW_LIST, lurking } from "../src/story/crews.js";
import {
  CHAPTERS,
  chaptersOf,
  bossOf,
  isBoss,
  streetFight,
} from "../src/story/chapters.js";
import { foeLook, KINDS } from "../src/story/foes.js";
import { Story } from "../src/story/story.js";
import { HIDEOUTS, CORNERS } from "../src/maps/town.js";
import { Sim, newIntent } from "../src/core/sim.js";
import { useMap } from "../src/core/world.js";
import { GANGS, TOLL } from "../src/core/config.js";
import { hit } from "../src/combat/combat.js";
import { MOVES } from "../src/combat/moves.js";
import { tankOf } from "../src/movement/fuel.js";

const open = (s) =>
  CREW_LIST.filter((k) => S.isOpenCrew(s, k.id)).map((k) => k.tier);
const sorted = (s) => ({ ...s, cosmetics: [...s.cosmetics].sort() }),
  same = (s) =>
    assert.deepEqual(sorted(S.clean(JSON.parse(JSON.stringify(s)))), sorted(s));

test("the first tier is open from the start, the others are earned", () => {
  const s = S.newSave();
  assert.deepEqual(open(s), [1, 1, 1]);
  for (const k of CREW_LIST)
    assert.ok(!S.isOpenChapter(s, bossOf(k.id)), k.boss + " fights nobodies");
  s.wins = GANGS.invite[1];
  assert.equal(open(s).length, 6);
  s.wins = GANGS.invite[2];
  assert.equal(open(s).length, 8);
  // By beating every boss of the tier before.
  const t = S.newSave();
  for (const k of CREW_LIST.filter((k) => k.tier === 1))
    for (const i of chaptersOf(k.id)) S.clearChapter(t, i, 1);
  assert.equal(open(t).length, 6);
  same(t);
  // By getting up to the door.
  const u = S.newSave();
  assert.ok(S.findDoor(u, "dome") && !S.findDoor(u, "dome"));
  assert.ok(S.isOpenCrew(u, "dome") && !S.isOpenCrew(u, "harbor"));
  same(u);
});
test("a boss fights whoever beat the crew in the street, or has a name", () => {
  for (const k of CREW_LIST) {
    const boss = bossOf(k.id),
      s = S.newSave();
    if (k.tier > 1) S.findDoor(s, k.id);
    let paid = 0;
    for (const n of [0, 1, 2]) {
      assert.ok(!S.isOpenChapter(s, boss), k.boss + " after " + n);
      paid += S.beatStreet(s, k.id, n);
      assert.equal(S.beatStreet(s, k.id, n), 0, "only once");
    }
    assert.equal(paid, 3 * GANGS.purse * k.tier);
    assert.ok(S.isOpenChapter(s, boss), k.boss);
    same(s);
    const t = S.newSave();
    t.wins = GANGS.fame[k.tier - 1];
    assert.ok(S.isOpenChapter(t, boss), k.boss + " knows the name");
  }
});
test("the story alone leads through every chapter and never gets stuck", () => {
  const s = S.newSave(),
    seen = [];
  for (let i = S.nextChapter(s); i >= 0; i = S.after(s, i)) {
    assert.ok(S.isOpenChapter(s, i), CHAPTERS[i].name);
    seen.push(i);
    S.clearChapter(s, i, 1);
    same(s);
  }
  assert.deepEqual(
    seen,
    CHAPTERS.map((_, i) => i),
  );
  // Whoever beat a boss early is not sent back to the crew.
  const t = S.newSave();
  for (const n of [0, 1, 2]) S.beatStreet(t, "district", n);
  S.clearChapter(t, bossOf("district"), 1);
  assert.equal(CHAPTERS[S.nextChapter(t)].arena, "parking");
  same(t);
});
test("every boss wears the mod they drop, and the move comes with it", () => {
  const s = S.newSave();
  for (const k of CREW_LIST) {
    const i = bossOf(k.id),
      c = CHAPTERS[i],
      m = prizeOf(c),
      boss = c.waves.flat().find((f) => f.boss);
    assert.ok(isBoss(c) && boss.name === k.boss);
    const worn = foeLook(boss).mod;
    assert.equal(worn, k.id === "harbor" ? "full" : m.mod, k.boss);
    assert.equal(COSMETICS.mod[m.mod].won, k.boss);
    assert.ok(!S.wear(s, 0, "mod", m.mod), "not before");
    s.wins = 99; // every boss knows the name
    S.clearChapter(s, i, 1);
    assert.ok(S.wear(s, 0, "mod", m.mod) && movesOf(s)[m.id], m.mod);
    assert.equal(S.lookFor(s, 0).mod, m.mod);
  }
  assert.ok(S.wear(s, 0, "mod", "full"), "all eight make the full set");
  assert.equal(new Set(WINNABLE.map((m) => m.mod)).size, 8);
  // Taking it off does not take the move.
  S.wear(s, 0, "mod", "none");
  assert.ok(WINNABLE.every((m) => movesOf(s)[m.id]));
});
test("the street: three of each crew take turns, and can be fought", () => {
  for (const k of CREW_LIST) {
    assert.equal(CORNERS[k.id].length, 3);
    assert.equal(!!HIDEOUTS[k.id], k.tier > 1, k.id);
    const met = new Set([0, 1, 2].map((d) => lurking(k, [], d)));
    assert.equal(met.size, 3, "somebody else after every match");
    assert.equal(lurking(k, [0, 2], 7), 1);
    assert.equal(lurking(k, [0, 1, 2], 7), -1);
    for (const n of [0, 1, 2]) {
      const c = streetFight(k, n);
      assert.ok(KINDS[c.waves[0][0].kind], c.name);
      useMap(c.arena);
      const s = new Sim(() => 0.4);
      s.start(
        [0, 1, 2, 3].map((id) => ({ id })),
        false,
        false,
        new Story(c, c.rank),
      );
      for (let i = 0; i < 60 * 20 && !s.over; i++) {
        s.tick(1 / 60);
        s.drain(() => {});
        const f = s.team.slice(1).find((a) => a.hp > 0);
        if (i > 240 && f) f.hp = 0;
      }
      assert.ok(s.over && s.won, c.name);
    }
  }
});
test("an odd save keeps only what can be", () => {
  const s = S.clean({
    version: 3,
    street: { district: [0, 0, 9, "1"], nowhere: [1], dome: "x" },
    doors: ["dome", "dome", "moon", 4],
    cosmetics: ["mod:full"],
  });
  assert.deepEqual(s.street, { district: [0] });
  assert.deepEqual(s.doors, ["dome"]);
});
test("the Bell parry fills the rocket and pushes the others, not one's own", () => {
  useMap("district");
  const s = new Sim(() => 0.5);
  s.start([0, 1, 2, 3].map((id) => ({ id })));
  const [b, a, near, mate] = s.team;
  s.team.forEach((q, i) =>
    Object.assign(q, {
      x: [0, 0, 2, -2][i],
      z: [0, 1.4, 0, 0][i],
      y: 0,
      vx: 0,
      vz: 0,
      inv: 0,
      mode: "ground",
    }),
  );
  b.side = mate.side = 1;
  for (const won of [false, true]) {
    Object.assign(b, {
      fuel: 0,
      parry: 0.1,
      parryAge: 0,
      yaw: 0,
      guard: false,
    });
    b.can = { ...b.can, toll: won };
    near.stun = a.stun = 0;
    near.vx = 0;
    assert.equal(hit(a, b, MOVES.light1, s), "parried");
    assert.equal(b.fuel >= tankOf(b) - 0.01, won);
    assert.equal(near.vx > TOLL.push * 0.9, won);
    assert.equal(mate.vx, 0);
  }
});
