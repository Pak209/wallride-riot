// One skater is chosen, the other three are found: what the save says, who comes
// along, and that they are weaker than a recruit.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as Save from "../src/progress/save.js";
import * as F from "../src/progress/friends.js";
import * as Cups from "../src/progress/cups.js";
import { fit, member, recruit } from "../src/progress/crossover.js";
import { useMap, collide, groundAt } from "../src/core/world.js";
import { HAUNTS, wardAt } from "../src/maps/town.js";
import { Town } from "../src/story/town.js";
import { Sim } from "../src/core/sim.js";
import { teamBuild } from "../src/story/team.js";

test("one is chosen, three are to be found", () => {
  const s = Save.newSave();
  assert.deepEqual(F.lost(s), [], "nobody is missing before the choice");
  assert.ok(F.choose(s, 2));
  assert.ok(!F.choose(s, 1), "once");
  assert.deepEqual(F.lost(s), [0, 1, 3]);
  assert.deepEqual(fit(s), []);
  assert.ok(F.meet(s, 1) && !F.meet(s, 1) && !F.meet(s, 2) && !F.meet(s, 9));
  assert.ok(F.plays(s, 1) && !F.plays(s, 0));
  assert.deepEqual(fit(s), ["own:1"]);
  s.as = 1; // skating as Bo, Juno comes along
  assert.deepEqual(fit(s), ["own:2"]);
  const t = Save.clean(JSON.parse(JSON.stringify(s)));
  assert.deepEqual([t.first, t.friends, t.as], [2, [1], 1]);
});
test("whoever played before this has everybody, and nonsense is left off", () => {
  const old = Save.newSave();
  for (const k of ["first", "friends", "as"]) delete old[k];
  assert.equal(Save.clean(old).first, -1, "a save without a match may choose");
  old.matches = 3;
  old.avatars[3].level = 7;
  const s = Save.clean(old);
  assert.equal(s.first, 3);
  assert.deepEqual(F.lost(s), []);
  const bad = Save.clean({ first: 1, friends: [1, 2, 2, "3", 7], as: 3 });
  assert.deepEqual([bad.first, bad.friends, bad.as], [1, [2], 1]);
  assert.equal(member("own:4"), null);
  assert.deepEqual(
    Save.clean({ first: 0, cross: { done: ["own:1"], crew: ["own:1"] } }).cross
      .crew,
    [],
    "friends are no recruits",
  );
});
test("a friend is enough for the first crew cup, and no more", () => {
  const s = Save.newSave();
  F.choose(s, 0);
  const tag = Cups.cupOf("tag");
  assert.ok(Cups.shut(s, tag));
  for (const i of [1, 2, 3]) F.meet(s, i);
  assert.equal(Cups.shut(s, tag), "");
  assert.ok(Cups.enterCup(s, "tag"));
  assert.equal(Cups.mates(s).length, 3);
  assert.ok(Cups.canPlay(s));
  s.cups.won.tag = 1;
  assert.equal(Cups.shut(s, Cups.cupOf("block")), "2 recruits");
});
test("they are weaker than a recruit in the same match", () => {
  for (const rank of [0.25, 0.5, 0.8])
    for (const i of [0, 1, 2, 3]) {
      const own = "own:" + i,
        kind = member(own).kind,
        like = "shrine:0",
        build = (key) =>
          teamBuild(
            { ...recruit(key), kind, body: i },
            Cups.mateRank(rank, key),
            () => 0.5,
            { ours: true },
          );
      const a = build(own),
        b = build(like);
      assert.ok(a.mods.hp < b.mods.hp, "health");
      assert.ok(a.wits.react > b.wits.react, "slower to react");
    }
});
test("each waits in another quarter, where one can skate up to them", () => {
  useMap("town");
  const all = HAUNTS.map(([x, z]) => {
    assert.ok(!collide({ x, y: 0, z }, 1.5).hit);
    assert.ok(groundAt(x, z, 0.5) < 0.1);
    return wardAt(x, z).id;
  });
  assert.equal(new Set(all).size, 4);
  const sim = new Sim(() => 0.5),
    town = new Town({ lost: [1, 2] });
  sim.start(
    [0, 1, 2, 3].map((id) => ({ id, build: { side: 9 } })),
    false,
    false,
    town,
  );
  for (let i = 0; i < 300; i++) sim.tick(1 / 60);
  for (const i of [1, 2])
    assert.ok(
      Math.hypot(sim.team[i].x - HAUNTS[i][0], sim.team[i].z - HAUNTS[i][1]) <
        1.5,
      "stays there",
    );
  Object.assign(sim.player, { x: HAUNTS[2][0], z: HAUNTS[2][1] + 1.5, y: 0 });
  sim.tick(1 / 60);
  assert.equal(town.near.friend.id, 2);
});
