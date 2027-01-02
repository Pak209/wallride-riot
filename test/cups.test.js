// Crossover, the cups, and the lines both keep to (docs/CROSSOVER-LEGAL.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import * as Save from "../src/progress/save.js";
import * as Cross from "../src/progress/crossover.js";
import * as Cups from "../src/progress/cups.js";
import { rankFor, offers } from "../src/progress/wars.js";
import { CROSS, CUP } from "../src/core/config.js";
import { CREW_LIST } from "../src/story/crews.js";
import { KINDS } from "../src/story/foes.js";
import { ROLES, teamBuild } from "../src/story/team.js";
import { MAPS } from "../src/maps/index.js";

const again = (s) => Save.clean(JSON.parse(JSON.stringify(s))),
  keys = CREW_LIST.flatMap((k) => k.gang.map((_, n) => Cross.keyOf(k.id, n)));
// A save with these recruits in its crew.
function withCrew(...list) {
  const s = Save.newSave();
  for (const key of list) {
    const m = Cross.member(key);
    Save.beatStreet(s, m.crew.id, m.n);
    assert.ok(Cross.askOver(s, key));
    assert.equal(Cross.favour(s, DEEDS[m.kind](key)), key);
  }
  return s;
}
const DEEDS = {
  rookie: () => ({ type: "match", won: true }),
  flyer: () => ({ type: "jam", won: false, place: 2 }),
  blocker: () => ({ type: "match", won: false, parries: CROSS.parries }),
  slinger: () => ({ type: "match", won: false, rushes: 1 }),
  brute: () => ({ type: "war", won: true }),
  ace: (key) => ({ type: "street", key, won: true }),
};

test("everybody can be won over: beaten first, then one favour", () => {
  for (const key of keys) {
    const s = Save.newSave(),
      m = Cross.member(key);
    assert.ok(ROLES[m.kind] && Cross.FAVOURS[m.kind], m.kind);
    assert.ok(m.body >= 0 && m.body < 4);
    assert.equal(Cross.standing(s, key), "new");
    assert.ok(!Cross.askOver(s, key), "not before they are beaten");
    Save.beatStreet(s, m.crew.id, m.n);
    assert.equal(Cross.standing(s, key), "ready");
    assert.ok(Cross.askOver(s, key));
    assert.equal(Cross.favour(s, { type: "match", won: false }), "");
    assert.equal(Cross.favour(s, DEEDS[m.kind](key)), key);
    assert.equal(Cross.standing(s, key), "mine");
    assert.deepEqual(again(s).cross, s.cross);
  }
});
test("one from each crew, and whoever makes room comes back at once", () => {
  const s = withCrew("shrine:0", "shrine:1");
  assert.deepEqual(s.cross.crew, ["shrine:0"]);
  assert.equal(Cross.standing(s, "shrine:1"), "bench");
  assert.ok(Cross.join(s, "shrine:1"));
  assert.deepEqual(s.cross.crew, ["shrine:1"]);
  assert.ok(Cross.bench(s, "shrine:1"));
  assert.ok(Cross.join(s, "shrine:0"));
});
test("an old crew calls by the count alone, and never in the middle of a cup", () => {
  const s = withCrew("shrine:0", "metro:0");
  for (let i = 0; i < 9; i++) assert.equal(Cross.notePlayed(s, false), "");
  assert.equal(Cross.notePlayed(s, true), "shrine:0");
  assert.deepEqual(Cross.fit(s), ["metro:0"]);
  assert.ok(!Cross.bench(s, "shrine:0"), "no way round it");
  // Won: they stay, and it is another one's turn next time.
  assert.equal(Cross.settleCall(s, true), "shrine:0");
  assert.equal(Cross.standing(s, "shrine:0"), "mine");
  for (let i = 1; i < CROSS.call; i++)
    assert.equal(Cross.notePlayed(s, true), "");
  assert.equal(Cross.notePlayed(s, true), "metro:0");
  // Lost: they stand in the street again, and owe nobody a favour.
  Cross.settleCall(s, false);
  assert.equal(Cross.standing(s, "metro:0"), "gone");
  assert.equal(
    Cross.waiting(
      s,
      CREW_LIST.find((k) => k.id === "metro"),
    ),
    0,
  );
  assert.ok(Cross.winBack(s, "metro:0"));
  assert.equal(Cross.standing(s, "metro:0"), "mine");
});
test("the free cup forgives one lost match, the others none", () => {
  const s = Save.newSave();
  assert.ok(Cups.enterCup(s, "corner"));
  assert.ok(Cups.endMatch(s, false).again);
  assert.equal(Cups.nextMatch(s).round, 0);
  Cups.endMatch(s, true);
  assert.equal(Cups.nextMatch(s).round, 1);
  assert.ok(Cups.endMatch(s, false).over, "the second loss ends it");
  s.cups.won.corner = 1;
  s.story = Object.fromEntries(CREW_LIST.flatMap(() => []).map((c) => [c, 1]));
  s.volts = 1000;
  const c = Cups.cupOf("ward");
  assert.equal(Cups.why(s, c), "Beat a boss of tier 1");
});
test("fees are taken once, and a lost final gives them back with half a badge", () => {
  const s = withCrew("shrine:0", "metro:0");
  s.cups.won.tag = 1;
  s.volts = 1000;
  const fee = Cups.cupOf("block").fee;
  for (let k = 1; k <= CUP.steps; k++) {
    assert.ok(Cups.enterCup(s, "block"));
    assert.equal(s.volts, 1000 - fee);
    Cups.endMatch(s, true);
    Cups.endMatch(s, true);
    const r = Cups.endMatch(s, false);
    assert.ok(r.second && r.over);
    assert.equal(s.volts, 1000);
    assert.ok(r.xp > 0);
    assert.equal(!!r.badge, k === CUP.steps, "badge after " + k);
    s.cross.call = "";
  }
  assert.equal(Cups.crewRank(s), 2);
  // Out before that, and it is gone.
  Cups.enterCup(s, "block");
  Cups.endMatch(s, false);
  assert.equal(s.volts, 1000 - fee);
});
test("three a side asks for three recruits and the second cup of two", () => {
  const s = withCrew("shrine:0", "metro:0", "district:0"),
    c = Cups.cupOf("outfit");
  s.volts = 9999;
  assert.equal(Cups.shut(s, c), "Win the Block Cup");
  s.cups.won.block = 1;
  assert.equal(Cups.shut(s, c), "");
  s.cross.done.pop();
  assert.equal(Cups.shut(s, c), "3 recruits");
});
test("the draw stays what it was, and nobody meets their own recruit", () => {
  for (let n = 0; n < 40; n++) {
    const s = withCrew("shrine:0", "harbor:0");
    s.cups.n = n;
    s.volts = 9999;
    Object.assign(s.cups.won, { tag: 1, block: 1, outfit: 1 });
    Cups.enterCup(s, n % 2 ? "tag" : "corner");
    const names = (c) => c.map((e) => e?.name),
      first = Cups.draw(s);
    assert.equal(first[0].length, CUP.entrants);
    assert.equal(new Set(names(first[0])).size, CUP.entrants);
    const own = s.cross.crew.map((k) => Cross.member(k).name);
    for (const e of first[0])
      for (const t of e.team) {
        assert.ok(!own.includes(t.name), t.name);
        assert.ok(KINDS[t.kind]);
        teamBuild(t, 0.5, Math.random);
      }
    Cups.endMatch(s, true);
    Cross.join(s, "shrine:0");
    const later = Cups.draw(again(s));
    assert.deepEqual(names(later[0]), names(first[0]));
    const met = Cups.nextMatch(s).foe;
    assert.ok([first[0][2].name, first[0][3].name].includes(met.name));
  }
});
test("a cup that was closed in the middle of a match has lost that match", () => {
  const s = Save.newSave();
  Cups.enterCup(s, "corner");
  assert.equal(again(s).cups.now.tries, 0, "between matches it waits");
  Cups.beginMatch(s);
  assert.equal(again(s).cups.now.tries, 1);
  const t = again(s);
  Cups.beginMatch(t);
  assert.equal(again(t).cups.now, null);
});
test("nonsense in a save does no harm", () => {
  for (const raw of [1, "x", [], { crew: "x", done: [1, "a:b", "shrine:9"] }]) {
    const s = Save.clean({ cross: raw, cups: raw });
    assert.deepEqual(s.cross, Cross.newCross());
    assert.deepEqual(s.cups, Cups.newCups());
  }
  const s = Save.clean({
    cross: { crew: ["shrine:0"], ask: "shrine:1", call: "shrine:0" },
    cups: { won: { toString: 3, corner: -1 }, now: { id: "nope" } },
  });
  assert.deepEqual(s.cross, Cross.newCross());
  assert.deepEqual(s.cups, Cups.newCups());
});
test("every cup can be played where it is held", () => {
  for (const c of Cups.CUPS) {
    assert.equal(c.maps.length, 3);
    for (const id of c.maps) assert.ok(MAPS.some((m) => m.id === id));
    assert.ok(c.prize > c.fee);
    assert.ok(c.rank[0] < c.rank[1] && c.rank[1] < c.rank[2]);
  }
});

// ------------------------------------------- what we keep to for legal reasons
// What is done to one rival must not change any other. Each of these compares
// everybody else before and after.
const facts = (key, rank) => {
  const { kind, name, body, look, role } = Cross.member(key);
  return JSON.stringify([
    kind,
    name,
    body,
    look,
    role,
    teamBuild({ kind, name, body, look }, rank, () => 0.5),
  ]);
};
test("guardrail: nobody changes because of what happened to somebody else", () => {
  for (const key of keys) {
    const before = Object.fromEntries(keys.map((k) => [k, facts(k, 0.4)])),
      s = Save.newSave(),
      was = Object.fromEntries(keys.map((k) => [k, Cross.standing(s, k)])),
      m = Cross.member(key),
      check = (what) => {
        for (const k of keys) {
          if (k === key) continue;
          assert.equal(facts(k, 0.4), before[k], what);
          assert.equal(Cross.standing(s, k), was[k], what + " " + k);
        }
      };
    Save.beatStreet(s, m.crew.id, m.n);
    check("beaten");
    Cross.askOver(s, key);
    Cross.favour(s, DEEDS[m.kind](key));
    check("came over");
    for (let i = 0; i < CROSS.call; i++) Cross.notePlayed(s, true);
    assert.equal(s.cross.call, key);
    check("called");
    Cross.settleCall(s, false);
    check("went back");
    Cross.winBack(s, key);
    check("came again");
  }
});
test("guardrail: beating a Coil Duel rival makes no other one stronger", () => {
  const s = Save.newSave(),
    was = [0, 1, 2, 3].map((i) => rankFor(s, i));
  s.wars.won = 50;
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => rankFor(s, i)),
    was,
  );
  assert.equal(offers(s, 0).length, 3);
});
test("guardrail: a cup's rivals are as good as the cup says, won or lost", () => {
  const s = Save.newSave();
  Cups.enterCup(s, "corner");
  const first = Cups.nextMatch(s).rank;
  Cups.endMatch(s, false);
  assert.equal(Cups.nextMatch(s).rank, first);
  assert.equal(first, Cups.cupOf("corner").rank[0]);
});
test("guardrail: crews and their members have no rank that moves", () => {
  for (const k of CREW_LIST) assert.ok(Number.isInteger(k.tier));
  assert.deepEqual(Object.keys(Cross.newCross()).sort(), [
    "ask",
    "call",
    "crew",
    "done",
    "gone",
    "played",
    "turn",
  ]);
  assert.ok(Object.isFrozen(CREW_LIST), "the list is fixed");
});
test("guardrail: the word is nowhere in the game", () => {
  const word = new RegExp(["ne", "mesis"].join(""), "i"),
    walk = (dir) =>
      readdirSync(dir).flatMap((f) => {
        const p = dir + "/" + f;
        return statSync(p).isDirectory() ? walk(p) : [p];
      }),
    root = new URL("..", import.meta.url).pathname;
  for (const p of [
    ...walk(root + "src"),
    ...["game.js", "art.js", "index.html", "README.md", "MOVES.md"].map(
      (f) => root + f,
    ),
  ]) {
    assert.ok(!word.test(p.slice(root.length)), p);
    if (/\.(js|json|css|html|md)$/.test(p))
      assert.ok(!word.test(readFileSync(p, "utf8")), p);
  }
});
