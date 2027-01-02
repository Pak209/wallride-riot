// The lesson and the story, headless.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, newIntent } from "../src/core/sim.js";
import {
  useMap,
  boxes,
  pads,
  LIMIT,
  clearance,
  blocker,
  groundAt,
} from "../src/core/world.js";
import { MAPS } from "../src/maps/index.js";
import { FOE, STORY, SCORE, LESSON, COURSE } from "../src/core/config.js";
import { turfTick } from "../src/core/goals.js";
import { hit } from "../src/combat/combat.js";
import { MOVES } from "../src/combat/moves.js";
import { CHAPTERS, CREWS, rankOf, starText } from "../src/story/chapters.js";
import { KINDS, foeBuild, witsFor } from "../src/story/foes.js";
import { Story } from "../src/story/story.js";
import { Lesson, STEPS, STAGES } from "../src/story/lesson.js";
import { TAPES } from "../src/story/tapes.js";
import { WEAPON, newSlot, sync } from "../src/items/bag.js";
import { COSMETICS } from "../src/progress/catalog.js";
import * as Save from "../src/progress/save.js";
const DT = 1 / 60;
const rng = (seed) => () =>
  (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
function open(script, map = "district", id = 0, seed = 7) {
  useMap(map);
  const s = new Sim(rng(seed)),
    ids = [id, ...[0, 1, 2, 3].filter((i) => i !== id)];
  s.log = [];
  // In the lesson the player brings the bat everybody owns, as in the game.
  const kit =
    script instanceof Lesson ? { loadout: { kind: "BAT", tier: 0 } } : null;
  s.start(
    ids.map((i, k) => ({ id: i, build: k ? null : kit })),
    script instanceof Lesson,
    false,
    script,
  );
  s.run = (n, held = {}, tap = {}) => {
    for (let i = 0; i < n && !s.over; i++) {
      Object.assign(s.player.intent, newIntent(), held, i ? {} : tap);
      s.tick(DT);
      s.drain((e) => s.log.push(e.type));
    }
  };
  return s;
}
const chapter = (id) => CHAPTERS.findIndex((c) => c.id === id);
const play = (id, who = 0, seed) => {
  const i = chapter(id),
    script = new Story(CHAPTERS[i], rankOf(i)),
    s = open(script, CHAPTERS[i].arena, who, seed);
  return { s, script, p: s.player };
};
// Puts every standing foe out, credited to the player.
const beat = (s) => {
  for (const a of s.team)
    if (a.side && a.hp) {
      a.inv = a.parry = a.plate = 0;
      a.guard = false;
      a.build.foe.phases = null;
      a.hp = 1;
      hit(s.player, a, MOVES.heavy, s);
    }
};

test("every chapter is complete and names things that exist", () => {
  assert.equal(CHAPTERS.length, 20);
  assert.equal(new Set(CHAPTERS.map((c) => c.id)).size, 20);
  for (const c of CHAPTERS) {
    assert.ok(MAPS.some((m) => m.id === c.arena) && CREWS[c.arena], c.id);
    assert.ok(c.waves.length && c.task && c.name, c.id);
    assert.equal(starText(c).length, 3);
    assert.ok(c.par || c.kos, c.id);
    if (c.gift.weapon) assert.ok(WEAPON[c.gift.weapon]);
    if (c.gift.cosmetic) {
      const [kind, id] = c.gift.cosmetic.split(":");
      assert.ok(COSMETICS[kind][id], c.gift.cosmetic);
    }
    const foes = c.waves.flat(),
      all = foes.concat(
        foes.flatMap((x) => (x.phases || []).flatMap((q) => q.call || [])),
      );
    for (const w of c.waves) assert.ok(w.length <= 3, c.id + " wave size");
    for (const x of all) {
      const look = { ...KINDS[x.kind].look, ...x.look };
      for (const k in look) assert.ok(COSMETICS[k][look[k]], x.name + " " + k);
    }
    const cast = new Set(["dez", "you", ...all.map((x) => x.name)]);
    for (const [who] of [...c.before, ...c.after])
      assert.ok(cast.has(who), c.id + ": " + who);
  }
});
test("foes get harder from chapter to chapter", () => {
  let last = witsFor(0);
  for (let i = 1; i < CHAPTERS.length; i++) {
    const w = witsFor(rankOf(i));
    assert.ok(w.react < last.react && w.damage > last.damage);
    assert.ok(w.parry > last.parry && w.attackers >= last.attackers);
    assert.ok(foeBuild({ kind: "brute" }, 1, rankOf(i), () => 0).windup < 0.7);
    last = w;
  }
  assert.equal(witsFor(0).attackers, 1);
  assert.equal(witsFor(1).attackers, 2);
  const a = foeBuild({ kind: "rookie" }, 0, 0, () => 0),
    b = foeBuild({ kind: "rookie" }, 0, 1, () => 0);
  assert.ok(b.mods.hp > a.mods.hp && b.loadout.tier > a.loadout.tier);
});
test("waves roll in one after another and the last one ends the chapter", () => {
  const { s, script, p } = play("wheels");
  s.run(150);
  assert.equal(script.standing(s), 1);
  p.hp = 40;
  beat(s);
  s.run(260);
  assert.equal(script.wave, 1);
  assert.equal(script.standing(s), 2);
  assert.ok(p.hp > 40, "healed between waves");
  beat(s);
  s.run(300);
  assert.equal(script.standing(s), 3);
  p.hp = p.maxHp;
  beat(s);
  s.run(5);
  assert.ok(s.over && s.won);
  assert.equal(script.stars, 7);
});
test("a crew never hurts its own and only hunts the player", () => {
  const { s, script, p } = play("cargo");
  s.run(150);
  assert.equal(script.standing(s), 2);
  const [a, b] = s.team.filter((q) => q.side && q.hp);
  Object.assign(b, { x: a.x + 1, z: a.z, y: a.y });
  const hp = [a.hp, b.hp];
  a.yaw = Math.PI / 2;
  p.inv = 99;
  s.run(400, { rest: true });
  assert.ok(a.hp >= hp[0] && b.hp >= hp[1]);
  for (const q of [a, b]) assert.ok(q.brain.target === p);
});
test("plating soaks blows, cracks, and a parry shatters it", () => {
  const { s, p } = play("sump");
  s.run(150);
  const boss = s.team.find((a) => a.side && a.hp);
  assert.ok(boss.plate > 40);
  Object.assign(boss, { inv: 0, parry: 0, guard: false, stun: 0, move: null });
  Object.assign(p, { x: boss.x, z: boss.z - 2, y: boss.y, yaw: 0 });
  const hp = boss.hp;
  hit(p, boss, MOVES.light1, s);
  assert.equal(boss.stun, 0, "no flinch");
  assert.ok(hp - boss.hp < MOVES.light1.dmg * 0.7);
  p.parry = 0.1;
  hit(boss, p, MOVES.heavy, s);
  assert.equal(boss.plate, 0);
  assert.ok(boss.stun >= FOE.stagger - 0.01);
  s.run(Math.ceil((FOE.rest + 5) * 60), {}, {});
  assert.ok(boss.plate > 10 || !boss.hp || s.over, "it grows back");
});
test("bosses change their ways and call for help", () => {
  const { s, script, p } = play("rook");
  s.run(150);
  p.inv = 1e3;
  const boss = s.team.find((a) => a.side && a.hp);
  assert.ok(boss.maxHp > 120);
  boss.hp = boss.maxHp * 0.6;
  s.run(2, { rest: true });
  assert.ok(boss.stage === 1 && boss.turboT > 5 && s.log.includes("phase"));
  boss.hp = boss.maxHp * 0.3;
  s.run(200, { rest: true });
  assert.equal(boss.stage, 2);
  assert.equal(script.standing(s), 3);
});
test("each kind of goal can be won, and time runs out", () => {
  let { s, script, p } = play("post");
  for (let i = 0; i < script.goal.gates; i++) {
    const g = MAPS.find((m) => m.id === "district") && s.goals.gate;
    p.inv = 9;
    p.hp = p.maxHp;
    const q = gatesNow()[g];
    Object.assign(p, { x: q.x, y: q.y - 1, z: q.z, mode: "air" });
    s.run(1);
  }
  assert.ok(s.over && s.won, "race");
  ({ s, p } = play("post"));
  p.inv = 1e4;
  s.run(60 * 40, { rest: true });
  assert.ok(s.over && !s.won, "race out of time");

  ({ s, script, p } = play("couriers"));
  for (let i = 0; i < 9000 && !s.over; i++) {
    p.inv = 9;
    s.run(1);
    const d = s.rush.kind && !s.rush.wait && s.rush.drones.find((q) => q.live);
    if (d) {
      Object.assign(p, { x: d.x, y: d.y - 1, z: d.z, mode: "air", vy: 0 });
      if (i % 30 === 0) s.run(1, {}, { light: true });
    }
  }
  assert.ok(s.over && s.won && script.count >= 5, "drones");

  ({ s, script, p } = play("bell"));
  for (let i = 0; i < 9000 && !s.over; i++) {
    p.inv = 9;
    if (s.rush.kind && !s.rush.wait && !s.rush.holder)
      Object.assign(p, { x: s.rush.x, y: s.rush.y, z: s.rush.z });
    s.run(1, { rest: true });
  }
  assert.ok(s.over && s.won, "crown");

  ({ s, p } = play("paint"));
  p.inv = 1e4;
  for (let i = 0; i < 9000 && !s.over; i++) {
    for (const t of s.goals.tags) t.owner = p;
    s.run(1, { rest: true });
  }
  assert.ok(s.over && s.won, "turf");

  ({ s, script, p } = play("boat"));
  p.inv = 1e4;
  s.run(400, { rest: true });
  const before = script.standing(s);
  assert.equal(before, 3);
  beat(s);
  s.run(60 * 12, { rest: true });
  assert.ok(script.standing(s) >= 2, "they keep coming");
  beat(s);
  assert.ok(script.kos >= 4);
  s.run(60 * 90, { rest: true });
  assert.ok(s.over && s.won && script.stars & 2, "survive");
});
import { gates } from "../src/core/world.js";
const gatesNow = () => gates;
test("being knocked out ends any chapter without a star", () => {
  for (const c of CHAPTERS) {
    const { s, script, p } = play(c.id);
    s.run(60);
    p.hp = 0;
    s.run(2);
    assert.ok(s.over && !s.won && !script.stars, c.id);
  }
});
test("every chapter runs on bots without leaving the arena", () => {
  for (const c of CHAPTERS)
    for (const who of [0, 1]) {
      const { s, p } = play(c.id, who, 40 + who);
      p.bot = true;
      for (let i = 0; i < 60 * 60 && !s.over; i++) {
        if (i % 600 === 0 && p.hp) p.hp = p.maxHp;
        s.tick(DT);
        s.drain(() => {});
        for (const a of s.team) {
          assert.ok(Number.isFinite(a.x + a.y + a.z + a.hp), c.id);
          assert.ok(
            Math.abs(a.x) < LIMIT + 1 && Math.abs(a.z) < LIMIT + 1,
            c.id,
          );
        }
      }
    }
});
test("an ordinary match afterwards has no crews left in it", () => {
  const { s } = play("cargo");
  s.run(200);
  for (const a of s.team) a.build = null;
  s.start(s.team, false);
  assert.ok(!s.script && s.team.every((a) => a.hp > 0 && !a.side && !a.plate));
  assert.ok(s.team.every((a) => !a.traits && !a.wits));
});

test("chapters open in order, stars add up and gifts come once", () => {
  const s = Save.newSave();
  assert.ok(Save.isOpenChapter(s, 0) && !Save.isOpenChapter(s, 1));
  assert.equal(Save.clearChapter(s, 1, 7), null);
  const volts = s.volts,
    g = Save.clearChapter(s, 0, 1);
  assert.equal(s.volts, volts + g.volts);
  assert.equal(Save.clearChapter(s, 0, 5), null);
  assert.equal(Save.starsOf(s, CHAPTERS[0]), 2);
  assert.equal(s.volts, volts + g.volts);
  assert.ok(Save.clearChapter(s, 1, 3));
  assert.ok(s.cosmetics.includes("trail:mint"));
  assert.equal(Save.nextChapter(s), 2);
  assert.equal(Save.allStars(s), 4);
  assert.deepEqual(Save.clean(JSON.parse(JSON.stringify(s))).story, s.story);
  // A broken or edited save cannot skip ahead.
  const odd = Save.clean({
    story: { wheels: 1, rook: 7, post: "x" },
    lesson: 9,
  });
  assert.deepEqual(odd.story, { wheels: 1 });
  assert.equal(Save.passLesson(s), 300);
  assert.equal(Save.passLesson(s), 0);
});

test("failed tries are remembered in the save until the chapter is won", () => {
  const s = Save.newSave(),
    c = CHAPTERS[2];
  Save.noteTry(s, c, false);
  Save.noteTry(s, c, false);
  const back = Save.clean(JSON.parse(JSON.stringify(s)));
  assert.equal(Save.triesOf(back, c), 2);
  assert.equal(new Story(c, 0, Save.triesOf(back, c)).ease, 2);
  Save.noteTry(back, c, true);
  assert.equal(Save.triesOf(back, c), 0);
  const odd = Save.clean({ tries: { rook: "x", nobody: 3, wheels: -4 } });
  assert.deepEqual(odd.tries, {});
  assert.deepEqual(Save.clean({ tries: 5 }).tries, {});
});

// ---------------------------------------------------------------- review fixes
// A chapter of its own, so that nothing an earlier test did to the data shows.
const fresh = (id, who = 0, seed = 7, ease = 0) => {
  const i = chapter(id),
    c = structuredClone(CHAPTERS[i]),
    script = new Story(c, rankOf(i), ease),
    s = open(script, c.arena, who, seed);
  return { s, script, p: s.player, c };
};
const foes = (s) => s.team.filter((a) => a.side && a.hp);
const count = (s, type) => s.log.filter((t) => t === type).length;
// Hits `b` with `mv` every `gap` ticks for `secs`, keeping both alive.
function pound(s, b, mv, secs, gap = 18) {
  const p = s.player;
  for (let i = 0; i < secs * 60 && !s.over; i++) {
    p.hp = p.maxHp;
    b.hp = b.maxHp;
    if (i % gap === 0) {
      b.inv = b.parry = 0;
      b.guard = false;
      hit(p, b, mv, s);
    }
    s.run(1, { rest: true });
  }
}
test("broken plating stays off while its wearer is being hit", () => {
  const { s } = fresh("sump");
  s.run(150);
  const b = foes(s)[0];
  b.build.foe.phases = null;
  assert.ok(b.plateMax > 0);
  pound(s, b, MOVES.light1, 30);
  assert.equal(count(s, "plateBreak"), 1);
  assert.equal(b.plate, 0);
  // Left alone, it grows back; a sliver of it flakes off without a stagger.
  b.plateT = 0;
  for (let i = 0; i < 30; i++) ((b.stun = 0), s.run(1, { rest: true }));
  assert.ok(b.plate > 0 && b.plate < b.plateMax * FOE.firm);
  b.inv = b.stun = 0;
  hit(s.player, b, MOVES.heavy, s);
  s.run(1, { rest: true });
  assert.equal(b.plate, 0);
  assert.equal(count(s, "plateBreak"), 1);
  // Once half of it is back, breaking it staggers again.
  b.plateT = 0;
  for (let i = 0; i < 60 * 8 && b.plate < b.plateMax; i++)
    ((s.player.hp = s.player.maxHp), s.run(1, { rest: true }));
  assert.equal(b.plate, b.plateMax);
  pound(s, b, MOVES.heavy, 6, 30);
  assert.equal(count(s, "plateBreak"), 2);
});
test("light hits that plating shrugs off do not add up to a burst-free", () => {
  const { s } = fresh("sump");
  s.run(150);
  const b = foes(s)[0];
  b.build.foe.phases = null;
  for (let i = 0; i < 40 && !count(s, "plateBreak"); i++) {
    b.inv = b.parry = 0;
    b.guard = false;
    b.hp = b.maxHp;
    s.player.hp = s.player.maxHp;
    hit(s.player, b, MOVES.light1, s);
    s.run(6, { rest: true });
  }
  assert.equal(count(s, "plateBreak"), 1);
  assert.equal(count(s, "burstFree"), 0);
  assert.ok(b.stun > 1, "staggered, not thrown clear");
});
test("a crew paints as one, and tags count in the turf chapter only", () => {
  const { s, p } = fresh("paint");
  s.run(150);
  const [w, st] = foes(s),
    tags = s.goals.tags,
    flat = tags.filter((t) => t.kind !== "wall");
  for (const t of tags.slice(0, 5)) t.owner = w;
  const mine = flat.find((t) => t.owner === w);
  Object.assign(st, { x: mine.x, y: mine.y, z: mine.z, mode: "ground" });
  st.stun = st.down = 0;
  s.run(2, { rest: true });
  assert.equal(mine.owner, w, "a mate leaves it alone");
  assert.ok(s.goals.leader && s.goals.leader.side, "five between them lead");
  // Nobody stops them: the chapter is lost on turf.
  for (let i = 0; i < 60 * 14 && !s.over; i++) {
    for (const t of tags.slice(0, 5)) if (t.owner === p) t.owner = w;
    Object.assign(p, { x: LIMIT - 3, z: LIMIT - 3 });
    p.hp = p.maxHp;
    s.run(1, { rest: true });
  }
  assert.ok(s.over && !s.won && s.byTurf);
  // Elsewhere tags are scenery.
  const other = fresh("wheels");
  other.s.run(150);
  const t = other.s.goals.tags.find((q) => q.kind !== "wall"),
    q = other.p;
  Object.assign(q, { x: t.x, y: t.y, z: t.z, mode: "ground" });
  const hp = (q.hp = 40);
  other.s.run(3, { rest: true });
  assert.equal(t.owner, null);
  assert.ok(q.hp <= hp && !other.s.goals.leader);
  assert.equal(count(other.s, "tag"), 0);
});
test("a crew on turf goes by whoever holds the most, on one clock", () => {
  const { s, p } = fresh("paint");
  s.run(150);
  const [a, b] = foes(s),
    g = s.goals;
  const step = () => {
    Object.assign(p, { x: LIMIT - 3, z: LIMIT - 3, hp: p.maxHp });
    for (const f of [a, b]) Object.assign(f, { x: 0, z: 0, y: 40 });
    turfTick(s, DT);
  };
  for (const [few, most] of [
    [a, b],
    [b, a],
  ]) {
    g.leader = null;
    g.tags.forEach((t, i) => (t.owner = i === 0 ? few : i < 6 ? most : null));
    step();
    assert.equal(g.leader, most);
    for (let i = 0; i < 120; i++) step();
    const left = g.hold;
    assert.ok(left < 10.1);
    // The named one loses some, the crew still holds five: same clock.
    for (let i = 1; i < 5; i++) g.tags[i].owner = few;
    step();
    assert.equal(g.leader, few);
    assert.ok(g.hold < left, `${left} s became ${g.hold} s`);
  }
});
test("crews leave their own drones and the finds to the player", async () => {
  const { strikeDrones, rushGoal } = await import("../src/core/rush.js");
  const { s, p } = fresh("couriers");
  for (let i = 0; i < 60 * 14; i++) {
    p.hp = p.maxHp;
    s.run(1, { rest: true });
    if (s.rush.kind === 1 && !s.rush.wait && foes(s).length) break;
  }
  const d = s.rush.drones.find((x) => x.live),
    a = foes(s)[0];
  assert.ok(d && a);
  assert.equal(rushGoal(s, a), null);
  assert.equal(strikeDrones(s, a, d.x, d.y - 1, d.z, 5, 99), false);
  assert.ok(rushGoal(s, p));
  assert.equal(strikeDrones(s, p, d.x, d.y - 1, d.z, 5, 1), true);
  const drop = s.drops.find((g) => g.ready <= s.time);
  assert.ok(drop);
  const bag = JSON.stringify(a.bag);
  Object.assign(a, { x: drop.x, y: drop.y, z: drop.z, mode: "ground" });
  a.stun = 1; // stays put
  p.hp = p.maxHp;
  s.run(2, { rest: true });
  assert.equal(JSON.stringify(a.bag), bag);
  assert.ok(drop.ready <= s.time, "still lying there");
});
test("nobody rolls in twice while they are still standing", () => {
  for (const id of ["couriers", "paint", "bell", "boat", "post"])
    for (const seed of [3, 11, 29]) {
      const { s, p } = fresh(id, seed % 4, seed);
      s.run(170);
      let r = seed;
      for (let k = 0; k < 7 && !s.over; k++) {
        const up = foes(s),
          a = up[(r = (r * 7 + 3) % 97) % up.length];
        if (!a) break;
        a.inv = a.parry = a.plate = 0;
        a.guard = false;
        a.hp = 1;
        hit(p, a, MOVES.heavy, s);
        for (let i = 0; i < 60 * 8.5 && !s.over; i++) {
          p.hp = p.maxHp;
          if (s.script.goal.kind === "race") s.script.clock = 20;
          s.run(1, { rest: true });
          const names = foes(s).map((x) => x.build.foe.name);
          assert.equal(new Set(names).size, names.length, id + ": " + names);
        }
      }
    }
});
test("a boss's new weapon is in its hand at once", () => {
  const { s, p } = fresh("crown");
  s.run(150);
  const b = foes(s)[0],
    phases = b.build.foe.phases;
  assert.equal(phases.length, 3);
  phases.forEach((q, i) => {
    b.hp = b.maxHp * (1 - (i + 1) / 4) - 1;
    p.hp = p.maxHp;
    s.run(2, { rest: true });
    assert.equal(b.stage, i + 1);
    assert.equal(b.gear, q.gear, "phase " + (i + 1));
    assert.equal(b.bag[b.hand].kind, q.gear);
  });
});
test("the face in a conversation is the body the foe turns up in", async () => {
  const { casting } = await import("../src/story/story.js");
  for (const c of CHAPTERS)
    for (let who = 0; who < 4; who++) {
      const { s } = fresh(c.id, who);
      s.run(170);
      const cast = casting(c, who);
      assert.equal(foes(s).length, c.waves[0].length, c.id);
      for (const a of foes(s))
        assert.equal(cast[a.build.foe.name], a.id, c.id + " as " + who);
    }
});
test("foes mostly roll in ahead of the player, never two on one spot", () => {
  let ahead = 0,
    all = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const { s, p } = fresh("wheels", seed % 4, seed * 31);
    p.yaw = (seed * 2.399) % (Math.PI * 2);
    s.run(100);
    for (const a of foes(s)) {
      const off = Math.abs(
        Math.atan2(
          Math.sin(Math.atan2(a.x - p.x, a.z - p.z) - p.yaw),
          Math.cos(Math.atan2(a.x - p.x, a.z - p.z) - p.yaw),
        ),
      );
      all++;
      if (off < Math.PI / 3) ahead++;
    }
  }
  assert.ok(all >= 40);
  assert.ok(ahead / all > 0.5, ahead + " of " + all + " ahead");
  const { s } = fresh("cargo");
  // On the tick they are both there: later they may well skate together.
  let up = [];
  for (let i = 0; i < 200 && up.length < 2; i++) (s.run(1), (up = foes(s)));
  assert.ok(up.length > 1);
  for (const a of up)
    for (const b of up)
      if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2);
});
test("nobody waits out the last boat on a roof", () => {
  let won = 0,
    tries = 0,
    up = 0;
  // The top of the container stack: foes find no way up by themselves.
  for (let seed = 1; seed <= 16; seed++) {
    const { s, p } = play("boat", seed % 4, seed * 37 + 3);
    Object.assign(p, { x: -32, y: 8.4, z: -34, vx: 0, vz: 0 });
    while (!s.over && s.time < 130) {
      s.run(1, { rest: true });
      if (foes(s).some((a) => Math.abs(a.y - 8.4) < 0.3 && p.y > 8)) up++;
    }
    tries++;
    if (s.won) won++;
  }
  assert.ok(up > 0, "nobody came up");
  assert.ok(won <= tries * 0.1, `${won} of ${tries} won by standing still`);
});
test("nobody pops up beside a player who stands on the street", () => {
  for (const id of ["post", "rook", "paint", "cargo"]) {
    const { s, script, p } = play(id, 0, 5);
    const at = { x: p.x, y: p.y, z: p.z };
    for (let k = 0; k < 60 * 40 && !s.over; k++) {
      Object.assign(p, at, { hp: p.maxHp });
      const was = foes(s).map((a) => [a, a.x, a.z]);
      s.run(1, { rest: true });
      assert.equal(script.apart, 0);
      for (const [a, x, z] of was)
        if (a.hp)
          assert.ok(Math.hypot(a.x - x, a.z - z) < 4, `${id}: a foe jumped`);
    }
  }
});
test("a foe brought up to the player keeps its wounds", () => {
  const { s, script, p } = play("cargo");
  s.run(200, { rest: true });
  Object.assign(p, { x: -32, y: 8.4, z: -34, vx: 0, vz: 0 });
  for (const a of foes(s)) ((a.hp = 11), (a.x = 0), (a.z = 0), (a.y = 0));
  script.reach(s, DT);
  script.apart = 99;
  s.log.length = 0;
  s.drain((e) => e);
  script.reach(s, DT);
  const near = foes(s).filter((a) => Math.hypot(a.x - p.x, a.z - p.z) < 12);
  assert.equal(near.length, 1);
  assert.equal(near[0].hp, 11);
  assert.ok(Math.abs(near[0].y - p.y) < 1);
});
test("foes roll in within sight, even of a player with their nose to a wall", () => {
  let all = 0;
  for (const id of ["wheels", "couriers", "kaze", "cargo"]) {
    useMap(CHAPTERS[chapter(id)].arena);
    const walls = boxes
      .filter((b) => !b.base && b.top > 5 && b.hx > 3 && b.hz > 3)
      .map((b) => ({ x: b.x, y: 0, z: b.z + b.hz + 0.65 }))
      .filter(
        (q) => !blocker(q) && groundAt(q.x, q.z, 99) < 0.3 && q.z < LIMIT - 6,
      )
      .slice(0, 6);
    walls.forEach((q, i) => {
      const { s, script, p } = play(id, i % 4, i * 37 + 1);
      Object.assign(p, q, { yaw: Math.PI });
      for (let k = 0; k < 6; k++) {
        const at = script.entry(s);
        all++;
        assert.ok(
          clearance(p.x, p.y + 1.6, p.z, at.x, at.y + 1.4, at.z, 0) >= 1,
          `${id}: hidden at ${at.x.toFixed(1)}, ${at.z.toFixed(1)} from ${q.x}, ${q.z}`,
        );
        assert.ok(!blocker(at), `${id}: inside something`);
        assert.ok(Math.hypot(at.x - p.x, at.z - p.z) <= STORY.far);
      }
    });
  }
  assert.ok(all > 60, "only " + all);
});
// ---------------------------------------------------------------- the training course
const KEYBOARD = {
    move: "W A S D",
    look: "Mouse",
    boost: "Shift",
    guard: "F",
    jump: "Space",
    light: "Click",
    heavy: "X",
    dodge: "C",
    parry: "F",
    gear: "E",
    special: "R",
    spin: "Q",
    item: "4",
    lock: "Tab",
    swap: "V",
    weapon: "2",
  },
  PAD = {
    move: "Left stick",
    look: "Right stick",
    boost: "RT",
    guard: "LT",
    jump: "A",
    light: "X",
    heavy: "Y",
    dodge: "B",
    parry: "LB",
    gear: "RB",
    special: "Click L stick",
    spin: "D-pad up",
    item: "D-pad right",
    lock: "Click R stick",
    swap: "D-pad down",
    weapon: "D-pad left",
  };
const drillAt = (name) => STEPS.findIndex((s) => s.name === name);
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const put = (a, x, y, z, yaw = a.yaw) =>
  Object.assign(
    a,
    { x, y, z, yaw, px: x, py: y, pz: z, vx: 0, vy: 0, vz: 0 },
    {
      speed: 0,
      mode: "ground",
    },
  );
// The course at a drill, the ones of its stage before it skipped. Keeps every
// event with its time in `s.seen`.
function train(name, { modern = true, id = 0, seed = 7 } = {}) {
  useMap("district");
  const at = typeof name === "number" ? name : drillAt(name),
    l = new Lesson({ from: STEPS[at].stage, modern }),
    s = new Sim(rng(seed)),
    team = [id, ...[0, 1, 2, 3].filter((i) => i !== id)].map((i) => ({
      id: i,
    }));
  l.tank = !modern;
  team[0].build = { loadout: { kind: "BAT", tier: 0 } };
  s.l = l;
  s.seen = [];
  const note = (e) =>
    s.seen.push({
      type: e.type,
      a: e.a,
      b: e.b,
      data: e.data,
      n: e.n,
      t: s.time,
    });
  s.go = (n, held = {}, tap = {}) => {
    for (let i = 0; i < n && !s.over; i++) {
      const I = Object.assign(s.player.intent, newIntent(), held, i ? {} : tap);
      I.rest = modern && !I.push;
      if (modern && I.push && I.aim == null) I.aim = s.player.yaw;
      s.tick(DT);
      s.drain(note);
    }
  };
  s.start(team, true, false, l);
  s.drain(note);
  while (l.at < at) (l.skip(s), s.go(1));
  s.count = (type) => s.seen.filter((e) => e.type === type).length;
  return s;
}
// One tick of doing what a drill's card says; `i` counts them.
function obey(s, i) {
  const { l, player: p } = s,
    d = s.team[1],
    face = (gap = 2) => {
      if (!d.hp) return;
      if (
        !p.move &&
        !d.move &&
        p.mode === "ground" &&
        Math.abs(near(p, d) - gap) > 0.6
      )
        put(p, d.x, d.y, d.z - gap);
      if (!p.move) p.yaw = Math.atan2(d.x - p.x, d.z - p.z);
    },
    blow = !!d.move && d.mt > d.move.w - 0.08,
    // From where the guide sets off, jumping where it does.
    line = (tape, held) => {
      if (i % 200 === 0) {
        const at = l.guide.plan(TAPES[tape], l.spot);
        put(p, at.x, at.y, at.z, at.yaw);
        s.mark = at;
        s.rode = 0;
      }
      const m = s.mark,
        there =
          (p.x - m.mx) * Math.sin(m.yaw) + (p.z - m.mz) * Math.cos(m.yaw) >= 0;
      if (p.mode === "wall") s.rode++;
      s.go(
        1,
        { push: true, jumpHeld: there && s.rode < held },
        { jump: there && !s.there },
      );
      s.there = there;
    };
  if (i === 0) s.there = false;
  switch (l.step.name) {
    case "Skate":
      return s.go(
        1,
        l.modern ? { push: true } : { push: true, steer: i % 60 < 30 ? 1 : 0 },
      );
    case "Boost":
      return s.go(1, { push: true, boost: true });
    case "Stop":
      return s.go(1, i < 60 ? { push: true } : { brake: !l.modern });
    case "Air dash":
      return s.go(1, { push: true }, { jump: i % 60 === 0 || i % 60 === 14 });
    case "Boosted jump": {
      const k = i % 200;
      // On the street, with nothing near: not where the drill before it ended.
      if (!k) put(p, 0, 0, -20, 0);
      return s.go(
        1,
        { push: true, boost: k > 20 && k < 60, jumpHeld: k > 30 && k < 60 },
        { jump: k === 31 },
      );
    }
    case "Powerslide":
      return i % 90 < 40
        ? s.go(1, { push: true, boost: true })
        : s.go(1, {
            push: true,
            brake: i % 90 < 75,
            ...(l.modern ? { aim: p.yaw + 1.1, steer: 1 } : { steer: 1 }),
          });
    case "Wall ride":
      return line("wall", 24);
    case "Tag":
      return line("tag", 30);
    case "Grind":
      return line("grind", 0);
    case "Combo":
      return (face(), s.go(1, {}, { light: i % 14 === 0 }));
    case "Heavy":
      return (
        face(),
        s.go(1, { heavyHeld: i % 90 < 55 }, { heavy: i % 90 === 0 })
      );
    case "Launcher":
      if (l.n < 1)
        return (face(), s.go(1, { brake: true }, { heavy: i % 40 === 0 }));
      return s.go(1, {}, { jump: p.mode === "ground", light: i % 6 === 0 });
    case "Dive kick":
      if (i % 90 === 0) face(2.6);
      return s.go(1, {}, { jump: i % 90 === 0, heavy: i % 90 === 18 });
    case "Weapon":
      return (face(), s.go(1, {}, { gear: i % 40 === 0 }));
    case "Lock on":
      return s.go(1, {}, { lock: i === 10 });
    case "Guard":
      return (face(), s.go(1, { brake: true }));
    case "Parry":
      return (face(), s.go(1, {}, { parry: blow }));
    case "Dodge":
      return (
        face(),
        s.go(1, {}, { dodge: blow, light: p.counter > 0 && !p.dodgeT })
      );
    case "Special":
      return (face(), s.go(1, {}, { signature: i % 60 === 0 }));
    case "Shockwave": {
      const e = s.team[3];
      if (i % 90 === 0 && d.hp && e.hp && !p.move)
        put(p, (d.x + e.x) / 2, d.y, (d.z + e.z) / 2);
      return s.go(1, {}, { spin: i % 90 === 0 });
    }
    case "Boomerang":
      if (p.hand === 1) face(6);
      return s.go(
        1,
        {},
        { slot: i === 0 ? 2 : 0, gear: i > 10 && i % 90 === 20 },
      );
    case "Power-up":
      return s.go(1, {}, { slot: i === 5 ? 4 : 0 });
    case "Rookie":
    case "Brute":
      // Light strings, and a parry for what comes back.
      face();
      return s.go(1, {}, { parry: blow, light: !d.move && i % 14 === 0 });
    default:
      // Through a guard with charged heavies, each from a standstill.
      face();
      if (i % 70 === 0 && !p.move && d.hp) put(p, d.x, d.y, d.z - 2, 0);
      return s.go(1, { heavyHeld: i % 70 < 50 }, { heavy: i % 70 === 0 });
  }
}
function pass(s, limit = 60 * 30) {
  const { l } = s,
    step = l.step;
  let i = 0;
  while (!l.done && !s.over && i < limit) obey(s, i++);
  assert.ok(l.done, `${step.name}: ${l.n} of ${step.need} after ${i} ticks`);
  return i;
}
test("the course is laid out in six stages, and its cards fit", (t) => {
  assert.deepEqual(
    STAGES.map((s) => s.name),
    ["Rolling", "Street lines", "Attack", "Defence", "Power and gear", "Exam"],
  );
  assert.equal(STEPS.length, 25);
  let at = 0,
    longest = "";
  STAGES.forEach((g, stage) => {
    assert.ok(g.say.length < 78);
    g.drills.forEach((d, part) => {
      assert.equal(STEPS[at++], d);
      assert.deepEqual(
        [d.stage, d.part, d.parts],
        [stage, part, g.drills.length],
      );
    });
  });
  for (const s of STEPS)
    for (const [names, modern, rolls] of [
      [KEYBOARD, true, false],
      [KEYBOARD, false, true],
      [PAD, true, false],
      [PAD, true, true],
    ]) {
      const text = s.text(
        (k) => (assert.ok(names[k], k), names[k]),
        modern,
        rolls,
      );
      if (text.length > longest.length) longest = text;
    }
  t.diagnostic(`longest card: ${longest.length}: ${longest}`);
  assert.ok(longest.length <= 78, longest);
  const stop = STEPS[drillAt("Stop")].text;
  assert.match(
    stop((k) => k, false, true),
    /brake/,
  );
  assert.match(
    stop((k) => k, true, false),
    /Let go/,
  );
});
test("every drill passes by doing what its card says, with every body and both steerings", () => {
  for (const id of [0, 1, 2, 3])
    for (const modern of [true, false])
      for (let i = 0; i < STEPS.length; i++) {
        const s = train(i, { id, modern });
        try {
          pass(s);
        } catch (e) {
          e.message += ` (body ${id}, ${modern ? "modern" : "classic"})`;
          throw e;
        }
        assert.equal(s.count("learned"), 1);
        assert.ok(!s.l.guide.on && !s.l.guide.tape, STEPS[i].name);
      }
});
test("every showing does its move from where the drill before leaves the player", (t) => {
  const tight = [];
  for (const id of [0, 1, 2, 3])
    for (let i = 1; i < drillAt("Rookie"); i++) {
      const s = train(i - 1, { id, seed: 7 + i }),
        { l } = s,
        g = l.guide,
        what = `${STEPS[i].name} after ${STEPS[i - 1].name}, body ${id}`;
      pass(s);
      while (l.at < i) s.go(1);
      // (Rolling out of a boost is a stop, and would end that drill.)
      const p = s.player;
      if (l.step.name === "Stop") put(p, p.x, p.y, p.z);
      // Left alone from here: the first showing is a whole one.
      for (let k = 0; k < 60 * 12 && !(g.shown && !g.on); k++) s.go(1);
      if (g.stuck) {
        // Up against a building: no room, until they skate off.
        tight.push(what);
        assert.ok(l.phase === 1 && !l.done, what);
        put(p, 0, 0, -13, 0);
        for (let k = 0; k < 60 * 12 && !(g.shown && !g.on); k++) s.go(1);
      }
      assert.deepEqual([g.shown, g.good], [1, 1], what);
      assert.equal(l.at, i, what);
      // And it takes the player no further.
      assert.ok(l.phase === 1 && !l.done, what);
    }
  t.diagnostic("no room at first: " + tight.join("; "));
  assert.ok(tight.length <= 4, tight.join("; "));
});
test("a drill counts only what the player did, and the right thing", () => {
  const { player: p, l, team } = train("Wall ride"),
    s = p && l && null,
    d = team[1],
    g = team[2];
  const tally = (name, ...events) => {
    const s = train(name);
    s.l.n = 0;
    const [p, d, g] = s.team;
    for (const [type, a, b, data] of events)
      s.l.event(
        s,
        type,
        { p, d, g }[a],
        { p, d, g }[b] || null,
        data || null,
        1,
      );
    return s.l.n;
  };
  assert.ok(!s && d && g);
  // The guide's own ride counts for nobody.
  assert.equal(tally("Wall ride", ["wall", "g"], ["kick", "g"]), 0);
  assert.equal(tally("Wall ride", ["kick", "p"]), 0);
  assert.equal(
    tally("Wall ride", ["wall", "p"], ["wall", "p"], ["kick", "p"]),
    2,
  );
  assert.equal(tally("Guard", ["block", "g", "d"]), 0);
  assert.equal(tally("Guard", ["block", "d", "p"]), 1);
  assert.equal(tally("Guard", ["perfect", "p", "d"]), 1);
  // Any blow on an enemy in the air follows a launcher.
  assert.equal(
    tally(
      "Launcher",
      ["hit", "p", "d", MOVES.upper],
      ["hit", "p", "d", MOVES.dive],
    ),
    2,
  );
  // A thrown weapon is a weapon; a boomerang only counts from the second slot.
  assert.equal(tally("Weapon", ["hit", "p", "d", { id: "ring" }]), 1);
  assert.equal(tally("Boomerang", ["hit", "p", "d", { id: "ring" }]), 0);
  // A quick tap does not break a guard, and running into a wall is no stop.
  const h = train("Heavy");
  h.player.charge = 0.2;
  h.team[1].guard = true;
  h.l.event(h, "hit", h.player, h.team[1], MOVES.heavy, 9);
  assert.equal(h.l.n, 0);
  const w = train("Stop");
  w.go(1, { push: true });
  put(w.player, 0, 0, -13, 0);
  for (let i = 0; i < 90; i++) {
    w.player.speed = i < 30 ? 12 : 0;
    w.player.intent.rest = w.player.intent.brake = false;
    w.player.intent.push = true;
    w.l.tick(w, DT);
  }
  assert.equal(w.l.n, 0);
  w.go(30);
  assert.ok(w.l.done, "letting go does it");
});
test("the weapon drills hand out a weapon that swings, whatever state it was in", () => {
  // Emptied, put away, or a find in hand when the drill starts.
  for (const state of ["empty", "away", "find"]) {
    const s = train("Dive kick"),
      p = s.player;
    if (state === "empty") Object.assign(p.bag[0], { uses: 0, cool: 16 });
    if (state === "away") p.hand = -1;
    if (state === "find") ((p.bag[1] = newSlot(p, "STICK", 0)), (p.hand = 1));
    sync(p);
    s.l.skip(s);
    s.go(1);
    assert.equal(s.l.step.name, "Weapon");
    assert.deepEqual([p.hand, p.gear, p.uses], [0, "BAT", p.bag[0].max], state);
    // It never runs out, and never stays away.
    p.bag[0].uses = 1;
    s.go(1);
    assert.equal(p.uses, p.bag[0].max);
    s.go(1, {}, { slot: 1 });
    s.go(2);
    assert.equal(p.gear, "BAT");
    pass(s);
  }
  const s = train("Boomerang"),
    p = s.player;
  assert.equal(p.gear, "BAT");
  assert.equal(p.bag[1].kind, "BOOMERANG");
  p.bag[1] = null;
  s.go(1);
  assert.equal(p.bag[1].kind, "BOOMERANG");
  pass(s);
});
test("what the screen reads is what the guide presses, tick by tick", () => {
  for (const modern of [true, false])
    for (let i = 0; i < drillAt("Rookie"); i++) {
      const s = train(i, { modern, id: i % 4 }),
        { l } = s,
        g = l.guide,
        { held, taps } = l,
        what = `${l.step.name}, ${modern ? "modern" : "classic"}`,
        down = {},
        tapped = {},
        time = {},
        order = [],
        dirs = new Set();
      let from = s.seen.length,
        keys = l.keys,
        open = false;
      assert.ok(keys.length > 0 && keys.length <= 4, what);
      for (let k = 0; k < 60 * 9 && !(open && !g.on); k++) {
        s.go(1);
        for (; from < s.seen.length; from++) {
          const e = s.seen[from];
          if (e.a !== g.a) continue;
          if (e.type === "rez") open = true;
          if (e.type === "press") {
            if (!order.includes(e.data)) order.push(e.data);
            down[e.data] = s.time;
            if (e.n === 1) tapped[e.data] = (tapped[e.data] || 0) + 1;
          } else if (e.type === "release") {
            time[e.data] = s.time - down[e.data];
            delete down[e.data];
          }
        }
        assert.ok(l.held === held && l.taps === taps, "the same objects");
        for (const c in held) {
          assert.equal(held[c], c in down, `${what}: ${c} held`);
          assert.equal(
            taps[c],
            g.on ? tapped[c] || 0 : 0,
            `${what}: ${c} tapped`,
          );
        }
        assert.equal(
          l.dir > 0 || (l.tank && held.guard),
          held.move || !!(l.tank && held.guard && g.on),
          what,
        );
        if (l.dir) dirs.add(l.dir);
        if (g.on) keys = l.keys;
      }
      assert.ok(open && !g.on, what);
      assert.equal(l.dir, 0);
      // The strip says the same: which, in what order, how often, how long.
      assert.deepEqual(
        keys.map((e) => e.k),
        order.slice(0, 4),
        what,
      );
      for (const e of keys) {
        assert.equal(e.n, tapped[e.k] || 0, `${what}: ${e.k}`);
        assert.equal(e.hold, !tapped[e.k], `${what}: ${e.k}`);
        if (e.hold)
          assert.ok(
            Math.abs(e.t - time[e.k]) < 0.35,
            `${what}: ${e.k} for ${time[e.k]}, not ${e.t}`,
          );
        assert.equal(typeof e.join, "boolean");
        if (e.k === "move" && l.tank) assert.match(e.note, /^W( [AD])*$/);
      }
      // A tape that turns turns the arrow; the rest go straight on.
      if (held.move !== undefined && order.includes("move"))
        assert.equal(dirs.size > 1, g.last.turns, what + [...dirs]);
    }
  const say = (name, modern) => {
    const { l } = train(name, { modern });
    return l.keys
      .map(
        (e) =>
          (e.join ? "+ " : "") +
          e.k +
          (e.hold ? "" : " x" + e.n) +
          (e.note && " " + e.note),
      )
      .join(", ");
  };
  assert.equal(say("Air dash", true), "move, + jump x2");
  assert.equal(say("Boosted jump", true), "move, + boost, + jump");
  assert.equal(say("Powerslide", true), "move turn, + guard");
  assert.equal(say("Powerslide", false), "move W D, + guard");
  assert.equal(say("Launcher", true), "guard, + heavy x1, jump x1, light x1");
  assert.equal(say("Combo", true), "light x3");
  assert.equal(say("Boomerang", true), "weapon x1, gear x1");
  const { l } = train("Rookie");
  assert.deepEqual(l.keys, []);
});
test("a fight is shown, handed over, and shown again to a player who is stuck", () => {
  for (const name of ["Combo", "Parry", "Lock on", "Power-up"]) {
    const s = train(name),
      { l, player: p } = s,
      g = l.guide,
      d = s.team[1],
      log = [];
    let was = -1,
      swung = null;
    for (let i = 0; i < 60 * 45 && !l.done; i++) {
      const move = d.move;
      s.go(1);
      if (l.phase !== was) log.push([(was = l.phase), s.time]);
      if (d.move && d.move !== move && !g.on && l.phase)
        (swung ||= []).push(s.time);
      if (g.on) assert.equal(l.phase, 0, name);
    }
    assert.deepEqual(
      log.slice(0, 5).map((q) => q[0]),
      [0, 1, 0, 1, 0],
      name,
    );
    const gap = (i) => log[i + 1][1] - log[i][1];
    assert.ok(gap(0) < 3.5, `${name}: shown for ${gap(0)}`);
    assert.ok(gap(1) > 7.9 && gap(1) < 9.6, `${name}: again after ${gap(1)}`);
    assert.ok(gap(3) > 11.9 && gap(3) < 13.6, `${name}: then after ${gap(3)}`);
    assert.equal(s.count("turn"), log.filter((q) => q[0]).length, name);
    if (name === "Parry") {
      const t = log[1][1];
      assert.ok(
        Math.abs(swung[0] - t - COURSE.first) < 0.1,
        "first " + (swung[0] - t),
      );
      assert.ok(Math.abs(swung[1] - swung[0] - LESSON.swing) < 0.1);
    }
    assert.ok(p.hp > 0);
  }
  // Never in the middle of what the player is doing.
  const s = train("Parry"),
    { l } = s;
  let calm = 9,
    shown = 0;
  for (let i = 0; i < 60 * 60; i++) {
    const press = i % 97 === 0 && i % 1200 < 800,
      on = l.guide.shown + (l.phase ? 0 : 1),
      was = l.phase;
    calm = press ? 0 : calm + DT;
    s.go(1, {}, { light: press });
    if (l.step.name !== "Parry") break;
    if (was && !l.phase) {
      shown++;
      assert.ok(
        calm > COURSE.quiet - 0.1 && !s.player.move,
        "calm for " + calm,
      );
    }
    assert.ok(on >= 0);
  }
  assert.ok(shown > 1);
});
test("again and skip work at any moment, also over and over", () => {
  // Again in a fight and between two rounds of a movement drill.
  for (const name of ["Combo", "Parry", "Shockwave", "Skate", "Grind"]) {
    const s = train(name),
      { l } = s,
      g = l.guide;
    for (let i = 0; i < 400 && !(g.shown && !g.on); i++) s.go(1);
    assert.equal(l.phase, 1);
    s.go(20);
    assert.ok(!g.on, name);
    l.again(s);
    let n = 0;
    while (!g.on && n < 60) (s.go(1), n++);
    assert.ok(n <= 18, `${name}: again after ${n} ticks`);
    assert.equal(l.phase, l.loops ? 1 : 0);
    const a = g.shown;
    for (let i = 0; i < 30; i++) (l.again(s), s.go(1));
    assert.ok(g.on && g.shown === a, name + ": a showing is not started over");
  }
  const random = rng(5);
  for (let seed = 1; seed < 7; seed++) {
    const s = train(0, { seed, id: seed % 4 }),
      { l } = s,
      steps = () => s.seen.filter((e) => e.type === "step").map((e) => e.n);
    let held = {};
    for (let i = 0; i < 60 * 300 && !s.over; i++) {
      if (random() < 0.05 * seed) l.again(s);
      if (random() < 0.004 * seed) l.skip(s);
      if (random() < 0.01) for (let k = 0; k < 5; k++) (l.skip(s), l.again(s));
      if (i % 20 === 0)
        held = {
          push: random() < 0.6,
          aim: random() * 6,
          boost: random() < 0.3,
          brake: random() < 0.1,
          jumpHeld: random() < 0.3,
        };
      s.go(1, held, {
        light: random() < 0.05,
        heavy: random() < 0.03,
        jump: held.jumpHeld && i % 20 === 0,
        gear: random() < 0.02,
        spin: random() < 0.01,
        dodge: random() < 0.02,
      });
      const g = l.guide,
        [p, d, , e] = s.team;
      assert.ok(p.hp >= p.maxHp * COURSE.health - 1e-6);
      assert.equal(g.on, g.a.hp > 0);
      assert.equal(d.inShow, g.on && !!l.step.foe);
      if (!l.step.pair) assert.equal(e.hp, 0);
      if (l.live) assert.ok(!g.on && !g.tape);
      assert.ok([p, d, g.a].every((a) => Number.isFinite(a.x + a.y + a.z)));
    }
    assert.ok(s.over && s.won, "seed " + seed);
    assert.deepEqual(
      steps(),
      STEPS.map((_, i) => i),
    );
  }
});
test("the hologram enemy appears wherever the player is, and never inside anything", (t) => {
  let n = 0,
    slowest = 0;
  for (const name of ["Combo", "Lock on", "Shockwave", "Boomerang", "Rookie"])
    for (let x = -66; x <= 66; x += 6)
      for (let z = -66; z <= 66; z += 6)
        for (const y of new Set([groundAt(x, z, 0), groundAt(x, z, 99)])) {
          const at = { x, y, z };
          if (blocker(at)) continue;
          n++;
          const s =
              (train.kept ||= {})[name] || (train.kept[name] = train(name)),
            [p, d, , e] = s.team,
            two = s.l.step.pair;
          // Skated here, off a jump, as the drill begins.
          put(p, x, y + (n % 3 ? 0 : 1.2), z, n);
          p.mode = n % 3 ? "ground" : "air";
          s.l.at--;
          s.l.enter(s);
          s.l.at++;
          s.l.enter(s);
          let i = 0;
          const missing = () => !d.hp || (two && !e.hp);
          for (; i < 240 && missing(); i++) s.go(1);
          slowest = Math.max(slowest, i);
          assert.ok(!missing(), `${name} from ${x} ${y} ${z}`);
          for (const a of two ? [d, e] : [d]) {
            assert.ok(!blocker(a), `${name}: in a wall from ${x} ${y} ${z}`);
            assert.ok(
              !pads.some(
                (q) =>
                  Math.hypot(a.x - q.x, a.z - q.z) < q.r &&
                  Math.abs(a.y - q.y) < 0.5,
              ),
            );
            assert.equal(a.holo, 1);
          }
        }
  t.diagnostic(`${n} places, at most ${(slowest * DT).toFixed(1)} s`);
  assert.ok(n > 2000);
});
test("a hologram enemy takes no pickups, and is fetched when it is left behind", () => {
  const s = train("Combo"),
    [p, d] = s.team,
    bag = JSON.stringify(d.bag);
  // The course clears them away; it would leave them alone if they lay there.
  assert.ok(s.drops.every((q) => q.ready > s.time));
  for (const q of s.drops) q.ready = 0;
  for (const q of s.drops) {
    put(d, q.x, q.y, q.z);
    s.go(2);
  }
  assert.equal(JSON.stringify(d.bag), bag);
  assert.ok(s.drops.every((q) => !q.ready));
  // From a roof, and from far off, down to the player.
  const roof = boxes.find(
    (b) => !b.base && b.top > 6 && b.hx > 3 && b.hz > 3 && b.kind !== "slab",
  );
  s.l.guide.stop(s);
  put(d, roof.x, roof.top, roof.z);
  put(p, roof.x + roof.hx + 3, 0, roof.z);
  s.go(150);
  assert.ok(Math.abs(d.y - p.y) < 2.3 && near(d, p) < 6);
});
test("a whole run emits everything in order, and leaves nothing behind", () => {
  for (const id of [0, 2]) {
    const s = train(0, { id }),
      { l } = s,
      want = [];
    while (!s.over) {
      pass(s);
      for (let i = 0; i < 300 && l.done && !s.over; i++) s.go(1);
    }
    assert.ok(s.won);
    STEPS.forEach((step, i) => {
      if (!step.part && !i) want.push("warp 0");
      want.push("step " + i);
      if (step.show && !step.fight && (step.foe || step.once))
        want.push("turn " + i);
      want.push("learned " + i);
      if (step.part === step.parts - 1 && step.stage < 5)
        want.push("stage " + step.stage);
    });
    want.push("over 0");
    const got = s.seen
      .filter((e) => /^(step|turn|learned|stage|over|warp)$/.test(e.type))
      .map((e) => (assert.equal(e.a, s.player), e.type + " " + e.n))
      // A turn comes only if the player was not done before it; a replay
      // brings another.
      .filter(
        (x, i, all) => !x.startsWith("turn") || !all.slice(0, i).includes(x),
      );
    const turns = got.filter((x) => x.startsWith("turn"));
    assert.deepEqual(
      got.filter(
        (x, i) => !x.startsWith("turn") && !(i && x.startsWith("warp")),
      ),
      want.filter((x) => !x.startsWith("turn")),
    );
    for (const x of turns) {
      const i = got.indexOf(x),
        n = x.slice(5);
      assert.ok(want.includes(x));
      assert.ok(
        got.indexOf("step " + n) < i && i < got.indexOf("learned " + n),
      );
    }
    assert.deepEqual([l.exam.won, l.exam.rounds], [3, 3]);
    assert.ok(l.exam.time > 3);
    // The same skaters in an ordinary match: nothing of the course is left.
    s.start(s.team, false, true);
    for (const a of s.team) {
      assert.deepEqual(
        [a.holo, a.inShow, a.side, a.plateMax, a.wits, a.windup],
        [0, false, 0, 0, null, 1],
      );
      assert.deepEqual(a.bag.slice(1), [null, null, null, null]);
      assert.ok(a.hp === a.maxHp && !(a.build && a.build.holo));
    }
    assert.ok(!s.script && !s.rush.kind && !s.practice);
    assert.ok(s.goals.tags.every((t) => !t.owner));
  }
});
test("a run with everything skipped ends within a minute", () => {
  const s = train(0);
  s.player.hp = 1;
  while (!s.over && s.time < 60) {
    s.l.skip(s);
    s.go(1);
    assert.ok(s.player.hp > 1);
  }
  assert.ok(s.over && s.won && s.time < 5, "after " + s.time);
  assert.equal(s.l.exam.won, 0);
  assert.equal(s.count("learned"), 0);
  assert.deepEqual(
    s.seen.filter((e) => e.type === "stage").map((e) => e.n),
    [0, 1, 2, 3, 4],
  );
});
test("a stage picked from the menu starts on the spawn; otherwise only a stray player is moved", () => {
  const home = { x: 0, z: -13 };
  for (let from = 0; from < 6; from++) {
    const s = train(STEPS.findIndex((q) => q.stage === from)),
      p = s.player;
    assert.deepEqual(
      [s.l.stage, s.l.part, s.l.parts],
      [from, 0, STAGES[from].drills.length],
    );
    assert.equal(s.count("warp"), 1);
    assert.ok(
      near(p, home) < 0.1 && p.yaw === 0 && p.speed < 1,
      "stage " + from,
    );
    assert.deepEqual([p.hp, p.power, p.bag[0].kind], [p.maxHp, 100, "BAT"]);
    pass(s);
  }
  // From the last drill of a stage into the next, from three places.
  const over = (put) => {
    const s = train("Grind"),
      p = s.player,
      was = s.count("warp"); // the course has laid out its own places too
    p.hp = p.maxHp * 0.5;
    p.score = 77;
    p.bag[3] = newSlot(p, "ENERGY", 1);
    put(p);
    s.l.skip(s);
    for (let i = 0; i < 120 && s.l.stage < 2; i++) s.go(1);
    assert.equal(s.l.stage, 2);
    assert.ok(p.score >= 77 && p.bag[3].kind === "ENERGY");
    return s.count("warp") - was
      ? near(p, home) < 0.5 && p.hp === p.maxHp && p.y < 0.5
      : null;
  };
  assert.equal(
    over((p) => put(p, 5, groundAt(5, -5, 1), -5)),
    null,
  );
  assert.equal(
    over((p) => put(p, 0, 0, -13 - 40)),
    true,
  );
  const roof = boxes.find(
    (b) =>
      !b.base &&
      b.top > 6 &&
      b.hx > 3 &&
      b.hz > 3 &&
      Math.hypot(b.x, b.z + 13) < 34,
  );
  assert.equal(
    over((p) => put(p, roof.x, roof.top, roof.z)),
    true,
  );
});
test("a stop from the speed of the drill before is not the player's doing", () => {
  // Fast out of Boost, and the keys let go to watch: nothing counts.
  const s = train("Boost"),
    { l, player: p } = s;
  s.go(60, { push: true, boost: true });
  l.skip(s);
  s.go(1, { push: true });
  assert.equal(l.step.name, "Stop");
  assert.ok(p.speed > COURSE.fast);
  while (!l.phase) (s.go(1), assert.equal(l.n, 0));
  s.go(60);
  assert.ok(!l.done && l.guide.shown > 0);
  // Then off, and let go.
  s.go(60, { push: true });
  s.go(120);
  assert.ok(l.at > drillAt("Stop"));
});
test("a drill that wants a move twice says so once", () => {
  for (const name of ["Air dash", "Weapon", "Parry"]) {
    const s = train(name);
    pass(s);
    assert.equal(s.count("more"), 1, name);
    const [more, done] = ["more", "learned"].map(
      (t) => s.seen.findLast((e) => e.type === t).t,
    );
    assert.ok(more < done, name);
  }
  assert.ok(STEPS.every((q) => !q.twice || q.need === 2));
});
test("a dodge has to be answered with a hit", () => {
  const s = train("Dodge"),
    { l, player: p } = s,
    d = s.team[1];
  while (!l.phase) s.go(1);
  for (let i = 0; i < 60 * 15; i++) {
    if (!p.move) p.yaw = Math.atan2(d.x - p.x, d.z - p.z);
    s.go(1, {}, { dodge: !!d.move && d.mt > d.move.w - 0.08 });
  }
  assert.ok(s.count("slip") > 2 && !l.done);
  assert.equal(l.n, 1);
});
test("a lock is let go of when its drill is over", () => {
  const s = train("Lock on");
  pass(s);
  assert.ok(s.player.lock);
  while (s.l.step.name === "Lock on") s.go(1);
  assert.equal(s.player.lock, null);
});
test("asked to show a move where there is no room, the course says so", () => {
  // Beside a tower, where nobody could slide.
  for (const [name, x, z] of [
    ["Powerslide", -54, -36],
    ["Combo", -63, -54],
  ]) {
    let told = 0,
      shown = 0;
    for (let k = 0; k < 4; k++) {
      const s = train(name),
        { l } = s;
      while (!l.phase) s.go(1);
      l.guide.stop(s);
      put(s.player, x, 0, z, (k * Math.PI) / 2);
      if (l.loops) l.show(s);
      s.go(200);
      if (l.guide.on) continue;
      const before = s.count("cramped");
      l.again(s);
      for (let i = 0; i < 300 && s.count("cramped") === before; i++) {
        s.go(1);
        if (l.guide.on) break;
      }
      // Always one or the other, and only once.
      if (l.guide.on) shown++;
      else told++;
      assert.equal(s.count("cramped") - before, l.guide.on ? 0 : 1, name);
    }
    assert.ok(told, name + " told " + told + ", shown " + shown);
  }
});
test("in the exam the Blocker is broken by heavies, the Brute shrugs off light hits", () => {
  const face = (s) => {
      const [p, d] = s.team;
      if (!p.move && !d.move && near(p, d) > 2.4) put(p, d.x, d.y, d.z - 2.2);
      if (!p.move) p.yaw = Math.atan2(d.x - p.x, d.z - p.z);
      if (!d.stun) d.yaw = Math.atan2(p.x - d.x, p.z - d.z);
    },
    fight = (name, seed, act) => {
      const s = train(name, { seed });
      let i = 0;
      for (; !s.l.done && i < 60 * 90; i++) (face(s), act(s, i));
      return i / 60;
    },
    light = (s, i) => s.go(1, {}, { light: i % 10 === 0 }),
    heavy = (s, i) =>
      s.go(1, { heavyHeld: i % 70 < 50 }, { heavy: i % 70 === 0 }),
    sum = (name, act) =>
      [1, 2, 3, 4, 5, 6].reduce((n, seed) => n + fight(name, seed, act), 0);
  const slow = sum("Blocker", light),
    quick = sum("Blocker", heavy);
  assert.ok(slow > 1.5 * quick, `Blocker: light ${slow}, heavy ${quick}`);
  // Heavies crack the plating several times as fast.
  const s = train("Brute"),
    [p, d] = s.team,
    left = (mv) => {
      d.plate = d.plateMax;
      p.charge = 0;
      hit(p, d, mv, s, null);
      return d.plateMax - d.plate;
    };
  const small = left(MOVES.light1);
  assert.ok(small > 0 && left(MOVES.heavy) > 8 * small);
});
test("the exam: three rounds, a skipped one, and an enemy that stays", (t) => {
  // Names and kinds, a real fight, one of them skipped.
  const s = train("Rookie"),
    { l } = s,
    [p, d] = s.team,
    met = [];
  for (let k = 0; k < 3; k++) {
    assert.ok(l.live && l.phase === 1 && !l.guide.tape && l.keys.length === 0);
    l.again(s);
    assert.ok(!l.guide.tape && l.phase === 1);
    const e = s.seen.filter((x) => x.type === "arrive").pop();
    met.push(e.data.name + " " + e.data.kind);
    assert.equal(e.a, d);
    assert.deepEqual([d.side, d.holo], [1, 1]);
    assert.ok(Math.abs(near(p, d) - COURSE.exam.stand) < 0.5);
    s.go(5);
    assert.equal(l.spot.x, d.x);
    if (k === 1) l.skip(s);
    else pass(s);
    assert.ok(!l.live);
    const from = s.time;
    while (!s.over && l.done) s.go(1);
    if (!k) assert.ok(Math.abs(s.time - from - COURSE.exam.rest) < 0.1);
  }
  assert.deepEqual(met, ["Rookie rookie", "Blocker blocker", "Brute brute"]);
  assert.ok(s.over && s.won);
  assert.deepEqual([l.exam.won, l.exam.rounds], [2, 3]);
  // A player who only stands there, or skates away: never out, never alone.
  const near8 = [];
  for (const name of ["Rookie", "Blocker", "Brute"])
    for (let seed = 1; seed <= 8; seed++) {
      const s = train(name, { seed: seed * 31, id: seed % 4 }),
        [p, d] = s.team,
        away = seed > 5;
      let close = 0,
        lost = 0,
        worst = 0;
      for (let i = 0; i < 60 * 30; i++) {
        s.go(1, away ? { push: true, boost: true, aim: i / 90 } : {});
        assert.ok(!d.boosting && d.hp > 0);
        if (near(p, d) < 8) close++;
        lost = near(p, d) > COURSE.exam.leash ? lost + 1 : 0;
        worst = Math.max(worst, lost);
      }
      assert.equal(s.count("ko"), 0, `${name}, seed ${seed}: knocked out`);
      assert.ok(
        worst * DT < COURSE.exam.after + COURSE.loose + 0.1,
        `${name}: gone for ${worst * DT}`,
      );
      if (!away) near8.push(Math.round(close * DT));
    }
  t.diagnostic(
    `seconds of 30 near a player who stands still: ${near8.join(" ")}`,
  );
});
test("a lost chapter pays for what was done, not for turning up", () => {
  const s = Save.newSave(),
    a = s.avatars[0],
    r = Save.reward(s, 0, {
      score: 0,
      kos: 0,
      place: 0,
      won: false,
      base: false,
    });
  assert.equal(s.volts, Save.newSave().volts);
  assert.equal(a.xp, 0);
  assert.equal(r.levels || 0, 0);
  const t = Save.newSave();
  Save.reward(t, 0, { score: 0, kos: 0, place: 2, won: false });
  assert.ok(t.volts > s.volts && t.avatars[0].xp > 0, "an ordinary match does");
});
test("a lost chapter gets nothing for its health and the time it took", () => {
  const { s, p } = fresh("post");
  while (!s.over) s.run(1, { rest: true });
  assert.ok(!s.won && p.hp > 0 && s.time > 15);
  assert.equal(p.tally.bonus, 0);
  assert.equal(p.score, p.tally.trick + p.tally.combat + p.tally.goal);
  // One that is won does.
  const w = fresh("wheels");
  w.s.run(60);
  w.script.end(w.s, true);
  assert.ok(w.p.tally.bonus > SCORE.win);
});
test("guardrail: failed tries make the player tougher and no foe weaker", () => {
  const hard = fresh("sump", 0, 7, 0),
    soft = fresh("sump", 0, 7, 2),
    most = fresh("sump", 0, 7, 9);
  for (const x of [hard, soft, most]) x.s.run(150);
  const [a, b, c] = [hard, soft, most].map((x) => foes(x.s)[0]);
  for (const x of [b, c]) {
    assert.equal(x.maxHp, a.maxHp);
    assert.deepEqual(x.wits, a.wits);
  }
  const [p, q, r] = [hard, soft, most].map((x) => x.p);
  assert.ok(q.maxHp > p.maxHp && q.mods.damage > p.mods.damage);
  assert.ok(r.maxHp > q.maxHp && most.script.ease === 3, "up to a limit");
});
test("on keys, F and a turn pressed together slide; in a turn under way F guards", async () => {
  const { Input } = await import("../src/core/input.js");
  // `keys` are [tick, key]; the view turns `spin` radians a second.
  const drive = (keys, spin = 0) => {
    useMap("district");
    const s = new Sim(rng(5)),
      input = new Input();
    s.start([{ id: 0 }, { id: 1 }, { id: 2 }, { id: 3 }], true);
    const p = s.player;
    Object.assign(p, { x: 0, z: -LIMIT + 14, yaw: 0, vx: 0, vz: 0 });
    input.down("KeyW");
    let slid = false,
      held = 0;
    for (let i = 0; i < 125; i++) {
      for (const [t, k] of keys) if (t === i) input.down(k);
      input.read(p.intent, p, spin * Math.max(0, i / 60 - 1), s.time);
      s.tick(DT);
      slid ||= p.sliding;
      held += p.guard;
    }
    return slid ? "slide" : held > 10 ? "guard" : "";
  };
  for (const gap of [0, 3, 8, 12, 15]) {
    const to = 90 + gap,
      late = `, ${gap} ticks apart`;
    for (const [a, b] of ["FA", "AF"])
      assert.equal(
        drive([
          [90, "Key" + a],
          [to, "Key" + b],
        ]),
        "slide",
        `${a}, then ${b}${late}`,
      );
  }
  assert.equal(drive([[90, "KeyF"]]), "guard", "F alone");
  assert.equal(
    drive([
      [60, "KeyA"],
      [100, "KeyF"],
    ]),
    "guard",
    "F in a curve",
  );
  for (const spin of [0.7, 1.5, 2.5])
    assert.equal(
      drive([[100, "KeyF"]], spin),
      "guard",
      "F while looking round",
    );
});
