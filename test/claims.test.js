// Districts, the emblem over them, and the relics of four bosses.
import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/progress/save.js";
import * as C from "../src/progress/claims.js";
import { foeOf } from "../src/progress/wars.js";
import { foeBuild } from "../src/story/foes.js";
import { CREW_LIST } from "../src/story/crews.js";
import { bossOf, CHAPTERS } from "../src/story/chapters.js";
import { COSMETICS } from "../src/progress/catalog.js";
import { CLAIM } from "../src/core/config.js";

const win = (s, d, won = true) => (C.openClaim(s, d), C.closeClaim(s, d, won)),
  copy = (s) => JSON.parse(JSON.stringify(s)),
  rich = () => {
    const s = S.newSave();
    s.wins = 99;
    for (const k of CREW_LIST) s.story[CHAPTERS[bossOf(k.id)].id] = 1;
    return s;
  };
test("a ward is won in a duel, and pays once", () => {
  const s = S.newSave(),
    was = s.volts;
  assert.equal(C.HELD.length, 19);
  assert.equal(C.wardState(s, "docks"), "shut");
  assert.equal(C.wardDuel(s, 0, "docks"), null);
  const d = C.wardDuel(s, 0, "electric");
  assert.equal(d.rival.crew, "Night Shift");
  assert.deepEqual(win(s, d, false).volts, 0, "losing costs nothing");
  assert.equal(s.volts, was);
  win(s, d);
  assert.equal(C.wardState(s, "electric"), "mine");
  assert.equal(s.volts, was + CLAIM.take);
  assert.equal(C.wardDuel(s, 0, "electric"), null, "not twice");
  assert.deepEqual(S.clean(copy(s)).turf, s.turf);
});
test("who skates with you does not stand against you", () => {
  const s = rich(),
    k = CREW_LIST[0],
    first = C.guardOf(s, k.wards[0]);
  s.street[k.id] = [0, 1, 2];
  s.cross.done = s.cross.crew = [first.key];
  for (const w of k.wards) assert.notEqual(C.guardOf(s, w).key, first.key);
});
test("crews come by the count of duels, and one ward at a time", () => {
  const s = rich();
  s.turf.mine = [C.HELD[0]];
  for (let i = 0; i < 9; i++)
    assert.equal(C.countDuel(s), "", "the last is safe");
  s.turf.mine = [...C.HELD];
  const came = [];
  for (let i = 0; came.length < 16; i++) {
    const w = C.countDuel(s);
    if (!w) continue;
    came.push(w);
    assert.equal(C.wardState(s, w), "called");
    assert.equal(C.countDuel(s), "", "none while one waits");
    const d = C.wardDuel(s, 0, w);
    assert.equal(d.claim.kind, "keep");
    win(s, d);
    assert.equal(C.wardState(s, w), "mine");
  }
  const crews = came.map((w) =>
    CREW_LIST.findIndex((k) => k.wards.includes(w)),
  );
  assert.equal(new Set(crews.slice(0, 8)).size, 8, "they take turns");
  // Lost, or walked away from, or the page closed.
  while (!C.countDuel(s));
  const w = s.turf.call;
  C.openClaim(s, C.wardDuel(s, 0, w));
  const later = S.clean(copy(s));
  assert.ok(!later.turf.mine.includes(w) && later.turf.lost === w);
  assert.equal(later.turf.call, "");
  C.closeClaim(s, { claim: { kind: "keep", ward: w } }, false);
  assert.ok(!s.turf.mine.includes(w) && !s.turf.call);
});
test("guardrail: a duel for ground changes nobody but the player", () => {
  const s = rich(),
    all = () =>
      C.HELD.map((w) => {
        const g = C.guardOf(s, w);
        return [g.key, g.kind, g.look, g.role];
      }),
    was = JSON.stringify(all());
  const rank = C.wardDuel(s, 0, "docks").rank;
  for (const w of C.HELD.filter((q) => q !== "docks"))
    win(s, C.wardDuel(s, 0, w));
  assert.equal(C.wardDuel(s, 0, "docks").rank, rank, "goes by your level");
  assert.equal(JSON.stringify(all()), was);
});
test("relics ask for the boss and the wards, and lead to Pair Zero", () => {
  const s = S.newSave(),
    r = C.RELICS[0];
  s.wins = 99;
  assert.equal(C.relicState(s, r.id), "boss");
  Object.assign(s.story, rich().story);
  assert.equal(C.relicState(s, r.id), "wards");
  s.turf.mine = [...C.HELD];
  assert.equal(C.zeroDuel(s, 0), null);
  assert.ok(!C.hasFrame(s.turf, r.id));
  for (const q of C.RELICS) {
    win(s, C.relicDuel(s, 0, q.id));
    assert.equal(s.turf.frame, q.id);
    assert.equal(C.relicDuel(s, 0, q.id), null);
  }
  const d = C.zeroDuel(s, 0);
  assert.ok(
    d.rank >
      C.wardDuel({ ...s, turf: { ...s.turf, mine: [] } }, 0, "docks").rank,
  );
  win(s, d);
  assert.equal(C.zeroState(s), "mine");
  const back = S.clean(copy(s));
  assert.ok(back.turf.zero && back.cosmetics.includes("coils:zero"));
  assert.equal(back.turf.frame, "zero");
  assert.ok(!S.buyCosmetic(S.newSave(), "coils", "zero"), "not for sale");
});
test("all rivals can be built and wear what there is", () => {
  const s = rich();
  s.turf.mine = [];
  const all = C.HELD.map((w) => C.wardDuel(s, 2, w));
  s.turf.mine = [...C.HELD];
  all.push(...C.RELICS.map((r) => C.relicDuel(s, 2, r.id)));
  s.turf.relics = C.RELICS.map((r) => r.id);
  all.push(C.zeroDuel(s, 2));
  for (const d of all) {
    const foe = foeOf(d),
      b = foeBuild(foe, d.rival.bodies[0], d.rank, () => 0.5);
    assert.ok(b.mods.hp > -99 && !JSON.stringify(b.mods).includes("null"), foe.name);
    for (const k in d.rival.look)
      assert.ok(COSMETICS[k][d.rival.look[k]], foe.name + " " + k);
  }
});
test("a broken or cheated turf is mended", () => {
  const t = S.clean({
    turf: {
      mine: ["docks", "nowhere", "docks"],
      frame: "zero",
      mark: "x",
      zero: 1,
      call: "park",
      duels: -3,
      relics: "lamp",
      ink: "__proto__",
    },
  }).turf;
  assert.deepEqual(t, { ...C.newTurf(), mine: ["docks"] });
  assert.deepEqual(S.clean({ turf: 4 }).turf, C.newTurf());
});
