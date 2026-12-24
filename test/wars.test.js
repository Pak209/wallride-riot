// Parts Wars: parts, bets and the duel, headless.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/progress/save.js";
import * as W from "../src/progress/wars.js";
import { PARTS, SLOTS, STOCK, effects } from "../src/progress/parts.js";
import { BASE } from "../src/progress/mods.js";
import { WAR, MATCH } from "../src/core/config.js";
import { Sim } from "../src/core/sim.js";
import { useMap } from "../src/core/world.js";
import { hit } from "../src/combat/combat.js";
import { MOVES } from "../src/combat/moves.js";
import { War } from "../src/story/war.js";
import { foeBuild } from "../src/story/foes.js";
const copy = (v) => JSON.parse(JSON.stringify(v));
const rng = (seed) => () =>
  (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

test("twelve parts, three to a slot, and every one costs something", () => {
  assert.equal(Object.keys(PARTS).length, 12);
  for (const slot in SLOTS) {
    const here = Object.values(PARTS).filter((p) => p.slot === slot);
    assert.equal(here.length, 3);
    assert.equal(here.filter((p) => p.worth === 2 && !p.price).length, 1);
    assert.ok(STOCK[slot]);
  }
  for (const id in PARTS) {
    for (const k in PARTS[id].mod) assert.ok(k in BASE, k);
    const e = effects(PARTS[id].mod);
    assert.equal(e.length, Object.keys(PARTS[id].mod).length, id);
    assert.ok(e.some((x) => x.good) && e.some((x) => !x.good), id);
  }
});
test("street parts change nothing and a fitted part reaches the build", () => {
  const s = S.newSave();
  assert.deepEqual(S.buildFor(s, 0).mods, { ...BASE });
  assert.ok(S.fitPart(s, 0, "motor", "jets"));
  assert.equal(S.buildFor(s, 0).mods.boost, PARTS.jets.mod.boost);
  assert.ok(!S.fitPart(s, 0, "wheels", "jets"), "wrong slot");
  assert.ok(!S.fitPart(s, 1, "motor", "jets"), "the only copy is on Kiri");
  assert.ok(!S.fitPart(s, 0, "motor", "storm"), "not owned");
  assert.ok(S.fitPart(s, 0, "motor") && S.fitPart(s, 1, "motor", "jets"));
  assert.deepEqual(S.clean(copy(s)), s, "saves keep it");
});
test("frames from an older save become parts, one for everybody who wore it", () => {
  const s = S.clean({
    volts: 50,
    skates: ["street", "coolers", "climbers", "nope"],
    avatars: [{ skates: "coolers" }, { skates: "coolers" }, {}, {}],
  });
  assert.equal(s.parts.coolers, 2);
  assert.equal(s.parts.climbers, 1);
  assert.equal(s.avatars[1].fit.motor, "coolers");
  assert.ok(s.parts.jets && s.parts.springs, "and two to start with");
  assert.deepEqual(S.clean(copy(s)), s, "only once");
});
test("a cheated save cannot fit more copies than there are", () => {
  const s = S.clean({
    parts: { storm: 1, jets: 1e9, GUN: 2, __proto__: { tarmac: 3 } },
    avatars: [
      { fit: { motor: "storm" } },
      { fit: { motor: "storm", wheels: "storm", frame: 4 } },
      { fit: "x" },
      null,
    ],
    war: "yes",
    wars: { won: -3, left: ["GUN", "jets"] },
  });
  assert.deepEqual(s.parts, { storm: 1, jets: 9 });
  assert.deepEqual(
    [s.avatars[0].fit, s.avatars[1].fit],
    [{ motor: "storm" }, {}],
  );
  assert.ok(s.wars.won === 0 && s.war === null);
});
test("three dares, the same ones until a war is over", () => {
  const s = S.newSave();
  for (let i = 0; i < 40; i++) {
    const o = W.offers(s, 0);
    assert.deepEqual(o, W.offers(s, 0));
    assert.deepEqual(
      o.map((x) => x.needs),
      [1, 1, 2],
    );
    assert.equal(new Set(o.map((x) => x.rival.name)).size, 3);
    assert.ok(o[0].rank < o[1].rank && o[1].rank < o[2].rank);
    for (const x of o)
      assert.ok(Object.values(x.rival.fit).includes(x.part), "off its skates");
    s.wars.lost++;
  }
  for (const r of W.RIVALS)
    for (const slot in r.fit) assert.equal(PARTS[r.fit[slot]].slot, slot);
});
test("only spare parts can be bet, and enough of them", () => {
  const s = S.newSave(),
    [easy, , hard] = W.offers(s, 0);
  assert.ok(W.canStake(s, easy, ["jets"]));
  assert.ok(!W.canStake(s, easy, []));
  assert.ok(!W.canStake(s, easy, ["jets", "jets"]), "one copy only");
  assert.ok(
    !W.canStake(s, easy, ["storm"]) && !W.canStake(s, easy, ["street"]),
  );
  assert.ok(!W.canStake(s, hard, ["jets"]), "too little for a rare one");
  assert.ok(W.canStake(s, hard, ["jets", "springs"]));
  S.fitPart(s, 2, "motor", "jets");
  assert.ok(!W.canStake(s, easy, ["jets"]), "Juno skates on it");
});
test("the winner takes the parts, and nobody bets twice", () => {
  const s = S.newSave(),
    [easy] = W.offers(s, 0);
  assert.ok(W.openWar(s, easy, ["jets"]));
  assert.ok(!s.parts.jets, "on the table");
  assert.ok(!W.openWar(s, easy, ["springs"]));
  const r = W.closeWar(s, true);
  assert.deepEqual(r.got, [easy.part]);
  assert.ok(s.parts.jets >= 1 && s.parts[easy.part] >= 1 && s.wars.won === 1);
  assert.equal(W.closeWar(s, true), null, "paid once");
  const before = copy(s.parts);
  W.openWar(s, W.offers(s, 0)[0], ["springs"]);
  assert.deepEqual(W.closeWar(s, false).lost, ["springs"]);
  assert.equal(s.parts.springs || 0, before.springs - 1);
  // A tenth copy is paid out instead.
  const o = W.offers(s, 0)[0];
  s.parts[o.part] = 9;
  s.parts.girder = 1;
  const volts = s.volts,
    bet = o.part === "girder" ? "jets" : "girder";
  assert.ok(W.openWar(s, o, [bet]));
  assert.equal(W.closeWar(s, true).volts, WAR.payout);
  assert.equal(s.volts, volts + WAR.payout);
});
test("closing the game in a war loses it, and only the bet", () => {
  const s = S.newSave();
  W.openWar(s, W.offers(s, 0)[0], ["jets"]);
  const t = S.clean(copy(s));
  assert.ok(t.war === null && !t.parts.jets && t.parts.springs === 1);
  assert.deepEqual([t.wars.lost, t.wars.left], [1, ["jets"]]);
  assert.deepEqual(S.clean(copy(t)), t, "counted once");
});
test("whoever loses every bet still has skates and can go on", () => {
  const s = S.newSave();
  for (const id of ["jets", "springs"]) {
    W.openWar(s, W.offers(s, 0)[0], [id]);
    W.closeWar(s, false);
  }
  assert.deepEqual(s.parts, {});
  assert.deepEqual(S.buildFor(s, 0).mods, { ...BASE });
  assert.deepEqual(S.clean(copy(s)), s, "no free parts by loading again");
  s.volts = 600;
  assert.ok(S.buyPart(s, "jets") && W.canStake(s, W.offers(s, 0)[0], ["jets"]));
});

// ------------------------------------------------------------------- duel
function duel(seed = 7, idle = true) {
  const s = new Sim(rng(seed)),
    save = S.newSave(),
    offer = W.offers(save, 0)[0],
    foe = W.foeOf(offer),
    war = new War(offer);
  useMap(offer.rival.arena);
  s.log = [];
  s.start(
    [
      { id: 0, build: S.buildFor(save, 0) },
      {
        id: 1,
        build: foeBuild(foe, 1, offer.rank, s.random),
      },
    ],
    false,
    !idle,
    war,
  );
  s.run = (n) => {
    for (let i = 0; i < n && !s.over; i++) {
      s.tick(1 / 60);
      s.drain((e) => s.log.push(e.type));
    }
  };
  return { s, war, p: s.player, r: s.team[1] };
}
const down = (s, a, b) => {
  b.inv = 0;
  b.guard = false;
  b.hp = 1;
  hit(a, b, MOVES.light1, s);
};
test("a war is best of three, everyone fresh in each round", () => {
  const { s, war, p, r } = duel();
  s.run(30);
  const score = p.score;
  down(s, p, r);
  assert.equal(r.hp, 0, "the blow counts");
  s.run(2);
  assert.deepEqual(war.rounds, [1, 0]);
  assert.ok(!s.over && s.log.includes("roundOver"));
  s.run(Math.ceil((WAR.rest + 0.1) * 60));
  assert.ok(war.round === 2 && p.hp === p.maxHp && r.hp === r.maxHp);
  assert.ok(p.kos === 1 && p.score > score, "score and knockouts stay");
  assert.ok(war.clock > WAR.time - 1);
  down(s, r, p);
  s.run(2);
  assert.ok(!s.over && war.rounds[1] === 1, "a knockout is not the end");
  s.run(Math.ceil((WAR.rest + 0.1) * 60));
  assert.ok(p.hp === p.maxHp);
  down(s, p, r);
  s.run(2);
  assert.ok(s.over && s.won && s.winner === p && war.rounds[0] === WAR.need);
});
test("the rival can win, and time and the ring end a round", () => {
  const { s, war, r, p } = duel();
  assert.ok(war.ring(0) <= WAR.ringStart && WAR.ringStart < MATCH.zoneStart);
  assert.equal(war.ring(1e4), WAR.ringEnd);
  p.hp = p.maxHp / 2;
  war.clock = 0.01;
  s.run(1);
  assert.deepEqual(war.rounds, [0, 1], "the healthier one has it");
  s.run(Math.ceil((WAR.rest + 0.1) * 60));
  assert.ok(s.zone > WAR.ringStart - 1, "the ring is wide again");
  p.hp = 0;
  s.run(1);
  assert.ok(s.over && !s.won && s.winner === r);
  // Both at once: nobody has it.
  const d = duel();
  d.p.hp = d.r.hp = 0;
  d.s.run(1);
  assert.deepEqual(d.war.rounds, [0, 0]);
  d.s.run(200);
  assert.ok(d.war.round === 2 && d.p.hp && d.r.hp);
});
test("bots skate whole wars to an end on every arena", () => {
  for (const seed of [1, 2, 3, 4]) {
    const { s, war } = duel(seed, false);
    s.run(60 * 400);
    assert.ok(s.over && Math.max(...war.rounds) === WAR.need, "seed " + seed);
  }
});
