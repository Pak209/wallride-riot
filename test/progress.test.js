// Levels, skills, shop and saves.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CHAPTERS } from "../src/story/chapters.js";
import * as S from "../src/progress/save.js";
import {
  treeOf,
  pathsOf,
  allOf,
  status,
  FORK,
} from "../src/progress/skills.js";
import {
  COSMETICS,
  WEAPON_PRICE,
  UPGRADE,
  LOUD,
} from "../src/progress/catalog.js";
import { STATS } from "../src/core/config.js";
import { PARTS } from "../src/progress/parts.js";
import { BASE } from "../src/progress/mods.js";
import { WEAPON } from "../src/items/bag.js";

test("a match pays volts and XP, and levels give skill points", () => {
  const s = S.newSave(),
    r = S.reward(s, 2, { score: 12000, kos: 2, place: 1, won: true });
  assert.equal(r.volts, 120 + 50 + 120);
  assert.equal(s.volts, 200 + r.volts);
  assert.ok(r.levels === 1 && s.avatars[2].points === 2);
  assert.equal(s.avatars[0].level, 1, "other skaters are untouched");
  for (let i = 0; i < 400; i++)
    S.reward(s, 2, { score: 30000, kos: 3, place: 1, won: true });
  assert.equal(s.avatars[2].level, S.LEVEL_MAX);
});
test("skills open in order, cost points and reach the build", () => {
  const s = S.newSave(),
    [ride] = treeOf(0);
  assert.ok(!S.learn(s, 0, ride, 1), "locked");
  assert.ok(S.learn(s, 0, ride, 0));
  assert.ok(!S.learn(s, 0, ride, 0), "once only");
  assert.ok(!S.learn(s, 0, ride, 1), "no points left");
  assert.equal(S.buildFor(s, 0).mods.accel, 1.12);
  assert.equal(S.buildFor(s, 1).mods.accel, 1);
  s.avatars[0].points = 99;
  for (const c of CHAPTERS) s.story[c.id] = 1; // the moves that some of them improve
  s.avatars[0].level = 8;
  for (let i = 1; i < ride.skills.length; i++)
    assert.ok(S.learn(s, 0, ride, i));
  assert.ok(s.cosmetics.includes("trail:comet"));
  assert.ok(S.buildFor(s, 0).mods.skyLeap);
});
test("every tree is affordable, valid and uses each modifier somewhere", () => {
  const used = new Set();
  for (let id = 0; id < 4; id++) {
    let cost = 0;
    for (const b of allOf(id))
      for (const q of b.skills) {
        if (!b.root || (b.root && pathsOf(id, b.root)[0] === b)) cost += q.cost;
        for (const k in q.mod) (assert.ok(k in BASE, k), used.add(k));
        if (q.gives) {
          const [kind, c] = q.gives.split(":");
          assert.ok(COSMETICS[kind][c].skill, q.gives);
        }
      }
    // All branches and one path in each must fit the last level.
    assert.ok(cost <= S.LEVEL_MAX && cost > 80, "tree costs " + cost);
  }
  for (const k in PARTS) for (const m in PARTS[k].mod) used.add(m);
  for (const k in STATS.gives) for (const m in STATS.gives[k]) used.add(m);
  assert.deepEqual(
    Object.keys(BASE).filter((k) => !used.has(k)),
    [],
  );
});
test("the shop charges once, upgrades in order and refuses the broke", () => {
  const s = S.newSave();
  assert.ok(!S.buyWeapon(s, "KNUCKLES"), "too dear");
  s.volts = 1e5;
  assert.ok(S.buyWeapon(s, "KNUCKLES") && s.weapons.KNUCKLES === 0);
  assert.equal(s.volts, 1e5 - WEAPON_PRICE.KNUCKLES);
  for (let i = 0; i < 4; i++) assert.ok(S.buyWeapon(s, "KNUCKLES"));
  assert.ok(!S.buyWeapon(s, "KNUCKLES"), "legendary is the top");
  assert.equal(s.volts, 1e5 - 800 - UPGRADE.reduce((a, b) => a + b));
  assert.ok(S.buyPart(s, "jets") && s.parts.jets === 2);
  assert.ok(!S.buyPart(s, "storm"), "won, never sold");
  assert.ok(!S.buyCosmetic(s, "finish", "ink"), "skill only");
  assert.ok(!S.wear(s, 0, "finish", "gold"), "not owned");
  assert.ok(
    S.buyCosmetic(s, "finish", "gold") && S.wear(s, 0, "finish", "gold"),
  );
  assert.ok(S.wear(s, 0, "weapon", "KNUCKLES"));
  assert.deepEqual(S.buildFor(s, 0).loadout, { kind: "KNUCKLES", tier: 4 });
  for (const k in WEAPON) assert.ok(k in WEAPON_PRICE);
});
test("saves survive a round trip and damaged data is repaired", () => {
  const s = S.newSave();
  s.avatars[1].level = 6;
  s.avatars[1].points = 6;
  assert.ok(S.learn(s, 1, treeOf(1)[1], 0));
  S.wear(s, 1, "weapon", "BAT");
  let kept = null;
  const box = () => ({ getItem: () => kept, setItem: (k, v) => (kept = v) });
  assert.ok(S.store(box, s));
  assert.deepEqual(S.load(box), s);
  kept = "{broken";
  assert.deepEqual(S.load(box), S.newSave());
  const t = S.clean({
    volts: -5,
    weapons: { BAT: 99, GUN: 1, __proto__: { STICK: 2 } },
    cosmetics: ["finish:gold", "finish:nope", 4],
    avatars: [
      {
        level: 2,
        points: 500,
        skills: ["ride.sky", "ride.wheels"],
        weapon: "GUN",
      },
    ],
  });
  assert.ok(t.volts === 0 && t.weapons.BAT === 4 && !("GUN" in t.weapons));
  assert.ok(!("STICK" in t.weapons));
  assert.deepEqual(t.avatars[0].skills, ["ride.wheels"]);
  assert.ok(t.avatars[0].points === 1 && t.avatars[0].weapon === "BAT");
  const no = () => {
    throw Error("blocked");
  };
  assert.deepEqual(S.load(no), S.newSave());
  assert.equal(S.store(no, s), false);
});
test("a branch forks into two paths and only one can be followed", () => {
  const s = S.clean({
      ...S.newSave(),
      story: Object.fromEntries(CHAPTERS.map((c) => [c.id, 1])), // every move is won
    }),
    a = s.avatars[0],
    ride = treeOf(0)[0],
    [air, rail] = pathsOf(0, ride);
  a.level = a.points = 60;
  assert.equal(status(a, air, 0), "locked");
  for (let i = 0; i < FORK; i++) assert.ok(S.learn(s, 0, ride, i));
  assert.ok(S.learn(s, 0, air, 0) && S.learn(s, 0, air, 1));
  assert.equal(status(a, rail, 0), "closed");
  assert.ok(!S.learn(s, 0, rail, 0));
  assert.ok(S.buildFor(s, 0).mods.glide);
  assert.deepEqual(S.clean(JSON.parse(JSON.stringify(s))), s, "saves keep it");
  // Both paths, or a path without its branch, cannot be loaded.
  const cheat = JSON.parse(JSON.stringify(s));
  cheat.avatars[0].skills.push("ride-rail.grease");
  cheat.avatars[1] = { level: 60, skills: ["gear-chem.sip"] };
  const t = S.clean(cheat);
  assert.ok(!t.avatars[0].skills.includes("ride-rail.grease"));
  assert.deepEqual(t.avatars[1].skills, []);
  const points = a.points;
  s.volts = S.REPATH - 1;
  assert.ok(!S.leavePath(s, 0, air), "too dear");
  s.volts = S.REPATH;
  assert.ok(S.leavePath(s, 0, air) && s.volts === 0);
  assert.equal(a.points, points + 4);
  assert.equal(status(a, rail, 0), "ready");
});
test("looks can be made louder twice and reach what others see", () => {
  const s = S.newSave();
  s.volts = 1e5;
  assert.equal(S.loudCost(s, "trail:ember"), null, "not owned");
  assert.ok(
    S.buyCosmetic(s, "trail", "ember") && S.wear(s, 0, "trail", "ember"),
  );
  const before = s.volts;
  assert.ok(S.buyLoud(s, "trail:ember") && S.buyLoud(s, "trail:ember"));
  assert.ok(!S.buyLoud(s, "trail:ember"), "ultra is the top");
  assert.equal(before - s.volts, LOUD.price[0] + LOUD.price[1]);
  assert.equal(S.loudCost(s, "title:rookie"), null, "titles stay plain");
  assert.equal(S.loudCost(s, "aura:none"), null);
  const look = S.lookFor(s, 0);
  assert.ok(look.trail === "ember" && look.loud.trail === 2);
  assert.equal(S.lookFor(s, 0, { trail: "nope" }).trail, "ember");
  assert.deepEqual(S.clean(JSON.parse(JSON.stringify(s))), s);
  assert.deepEqual(S.clean({ loud: { "trail:ember": 2, "ko:pop": 9 } }).loud, {
    "ko:pop": 2,
  });
});
test("the training course is kept as one number, stage by stage", () => {
  const at = (n) => S.clean({ lesson: n });
  // Old saves: never asked, asked, finished. Then one to five stages done.
  const done = [0, 6, 0, 1, 2, 3, 4, 5];
  done.forEach((n, i) => {
    assert.equal(at(i).lesson, i);
    assert.equal(S.stagesDone(at(i)), n, "lesson " + i);
  });
  // Edited or broken ones never count as finished.
  for (const odd of [9, 1e12]) assert.equal(at(odd).lesson, 7);
  for (const odd of [-3, NaN, "1", null, [], {}, Infinity])
    assert.equal(at(odd).lesson, 0, String(odd));
  assert.equal(at(4.9).lesson, 4);
  const volts = S.newSave().volts;
  for (let from = 0; from < 8; from++)
    for (let i = 0; i < 5; i++) {
      const s = at(from);
      S.passStage(s, i);
      assert.equal(
        S.stagesDone(s),
        from === 1 ? 6 : Math.max(done[from], i + 1),
      );
      assert.equal(s.lesson === 1, from === 1);
      assert.equal(s.volts, volts);
    }
  // In order from the start; the exam pays, once.
  const s = at(2);
  for (let i = 0; i < 5; i++) {
    S.passStage(s, i);
    assert.equal(S.stagesDone(s), i + 1);
    assert.deepEqual(S.clean(JSON.parse(JSON.stringify(s))), s);
  }
  for (const i of [5, -1, 99]) S.passStage(s, i);
  assert.equal(s.lesson, 7);
  assert.equal(S.passLesson(s), 300);
  assert.equal(S.stagesDone(s), 6);
  S.passStage(s, 0);
  assert.equal(S.passLesson(s), 0);
  assert.deepEqual([s.lesson, s.volts], [1, volts + 300]);
});
test("what comes next, and how far it is", () => {
  const s = S.newSave(),
    a = s.avatars[0];
  let q = S.ahead(s, 0);
  assert.deepEqual([q.name, q.level, q.share], ["Wall launch", 2, 0]);
  assert.equal(q.left, S.need(1));
  a.xp = S.need(1) / 2;
  assert.equal(S.ahead(s, 0).share, 0.5);
  // Two levels to the next move: the bar runs over both.
  Object.assign(a, { level: 5, xp: 0 });
  assert.deepEqual(
    [S.ahead(s, 0).name, S.ahead(s, 0).feat],
    ["Slip behind", "chase"],
  );
  a.style = 1;
  q = S.ahead(s, 0);
  // The other moves are a crew's to give, so the next style comes first.
  assert.equal(q.level, 12);
  assert.equal(
    q.left,
    [5, 6, 7, 8, 9, 10, 11].reduce((n, l) => n + S.need(l), 0),
  );
  // Moves go by the best skater; another looks forward to a style, or a point.
  assert.deepEqual(
    [S.ahead(s, 1).name, S.ahead(s, 1).level],
    ["Shoulder in", 5],
  );
  s.avatars[1].style = 3;
  assert.equal(S.ahead(s, 1).name, "Skill point");
  Object.assign(a, { level: 9, style: 3 });
  assert.deepEqual(
    [S.ahead(s, 0).name, S.ahead(s, 0).level],
    ["Skill point", 10],
  );
  a.level = S.LEVEL_MAX;
  assert.equal(S.ahead(s, 0), null);
});
