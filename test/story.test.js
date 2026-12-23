// The lesson and the story, headless.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, newIntent } from "../src/core/sim.js";
import {
  useMap,
  boxes,
  LIMIT,
  clearance,
  blocker,
  groundAt,
} from "../src/core/world.js";
import { MAPS } from "../src/maps/index.js";
import { FOE, STORY, SCORE } from "../src/core/config.js";
import { turfTick } from "../src/core/goals.js";
import { hit } from "../src/combat/combat.js";
import { MOVES } from "../src/combat/moves.js";
import { CHAPTERS, CREWS, rankOf, starText } from "../src/story/chapters.js";
import { KINDS, foeBuild, witsFor } from "../src/story/foes.js";
import { Story } from "../src/story/story.js";
import { Lesson, STEPS, find } from "../src/story/lesson.js";
import { WEAPON } from "../src/items/bag.js";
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
  assert.equal(CHAPTERS.length, 12);
  assert.equal(new Set(CHAPTERS.map((c) => c.id)).size, 12);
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
  for (let i = 1; i < 12; i++) {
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

test("the lesson has a place for every step in every arena", () => {
  for (const m of MAPS) {
    const s = open(new Lesson(), m.id);
    for (const what of ["wall", "rail", "pad", "tag"]) {
      const q = find(what, s.player, s);
      assert.ok(q && Number.isFinite(q.x + q.y + q.z), m.id + " " + what);
      if (what === "wall")
        assert.ok(
          boxes.some(
            (b) =>
              Math.abs(Math.abs(q.x - b.x) - b.hx) < 0.01 ||
              Math.abs(Math.abs(q.z - b.z) - b.hz) < 0.01,
          ),
        );
    }
  }
});
test("each step of the lesson passes by doing what it says", () => {
  const l = new Lesson(),
    s = open(l),
    p = s.player,
    d = s.team[1];
  const DO = {
    Skate: () => s.run(1, { push: true }),
    Boost: () => s.run(1, { push: true, boost: true }),
    Stop: () => s.run(1, { rest: true }),
    "Air dash": (i) =>
      s.run(1, { push: true }, { jump: i % 40 === 0 || i % 40 === 14 }),
    Powerslide: (i) =>
      i % 90 < 40
        ? s.run(1, { push: true, boost: true })
        : s.run(1, { push: true, brake: i % 90 < 75, steer: 1 }),
    "Wall ride": (i) => {
      if (i % 80 === 0)
        Object.assign(p, {
          x: LIMIT - 0.5,
          z: -10,
          y: 0,
          yaw: 0,
          speed: 14,
          vx: 0,
          vz: 14,
          mode: "ground",
        });
      s.run(1, { jumpHeld: i % 80 < 30 }, { jump: i % 80 === 0 });
    },
    Grind: (i) => {
      if (i % 90 === 0) {
        const r = l.spot;
        Object.assign(p, { x: r.x, z: r.z, y: r.y + 0.6, vy: -1, mode: "air" });
        const q = railNear(r);
        p.yaw = Math.atan2(q.dx, q.dz);
        Object.assign(p, { vx: q.dx * 12, vz: q.dz * 12, speed: 12 });
      }
      s.run(1, { push: true });
    },
    "Up high": (i) => {
      if (i % 200 === 0)
        Object.assign(p, {
          ...l.spot,
          vx: 0,
          vz: 0,
          speed: 2,
          mode: "ground",
          yaw: 0,
        });
      s.run(1, { rest: true });
    },
    Combo: (i) => (face(), s.run(1, {}, { light: i % 9 === 0 })),
    Launcher: (i) => {
      face();
      if (l.n < 1) s.run(1, { brake: true }, { heavy: i % 40 === 0 });
      else s.run(1, {}, { jump: p.mode === "ground", light: i % 6 === 0 });
    },
    Parry: () => (
      face(),
      s.run(1, { rest: true }, { parry: !!d.move && d.mt > d.move.w - 0.08 })
    ),
    Dodge: () => (
      face(),
      s.run(1, { rest: true }, { dodge: !!d.move && d.mt > d.move.w - 0.08 })
    ),
    Weapon: (i) => (face(), s.run(1, {}, { gear: i % 30 === 0 })),
    Power: (i) => (face(), s.run(1, {}, { signature: i % 60 === 0 })),
    "Power-up": () => s.run(1, {}, { slot: 4 }),
    Tag: () => (Object.assign(p, { ...l.spot, mode: "ground" }), s.run(1)),
    Drone: (i) => {
      const q = !s.rush.wait && s.rush.drones.find((x) => x.live);
      if (q)
        Object.assign(p, { x: q.x, y: q.y - 1, z: q.z, mode: "air", vy: 0 });
      s.run(1, {}, { light: i % 20 === 0 });
    },
    Sparring: (i) => (
      face(),
      (d.hp = Math.min(d.hp, 5)),
      s.run(1, {}, { light: i % 12 === 0 })
    ),
  };
  function face() {
    if (
      d.hp &&
      !p.move &&
      !d.move &&
      p.mode === "ground" &&
      Math.hypot(d.x - p.x, d.z - p.z) > 2.2
    )
      Object.assign(p, { x: d.x, z: d.z - 2, y: d.y, vx: 0, vz: 0, speed: 0 });
    if (!p.move) p.yaw = Math.atan2(d.x - p.x, d.z - p.z);
  }
  for (const step of STEPS) {
    assert.equal(l.step.name, step.name);
    assert.ok(step.text((k) => k, true).length < 110, step.name);
    let i = 0;
    while (!l.done && !s.over && i < 1500) DO[step.name](i++);
    assert.ok(l.done || s.over, step.name + " after " + i + " got " + l.n);
    for (let k = 0; k < 90 && l.done && !s.over; k++) s.run(1, { rest: true });
  }
  assert.ok(s.over && s.won);
});
import { rails } from "../src/core/world.js";
const railNear = (q) =>
  rails.find(
    (r) =>
      Math.abs((r.ax + r.bx) / 2 - q.x) < 0.01 &&
      Math.abs((r.az + r.bz) / 2 - q.z) < 0.01,
  );
test("the lesson can be skipped step by step and nobody is knocked out", () => {
  const l = new Lesson(),
    s = open(l);
  s.player.hp = 1;
  for (let i = 0; i < STEPS.length; i++) {
    l.skip(s);
    s.run(2, { rest: true });
    assert.ok(s.player.hp > 1);
  }
  assert.ok(s.over && s.won);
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
test("the practice partner stands in reach and swings slowly", async () => {
  const { LESSON } = await import("../src/core/config.js");
  for (const name of ["Parry", "Dodge"])
    for (let seed = 1; seed <= 12; seed++) {
      const l = new Lesson({ from: STEPS.findIndex((x) => x.name === name) }),
        s = open(l, "district", seed % 4, seed * 17),
        p = s.player,
        d = s.team[1];
      assert.ok(Math.hypot(d.x - p.x, d.z - p.z) < LESSON.reach - 0.5);
      assert.equal(d.windup, LESSON.windup);
      let swings = 0;
      for (let i = 0; i < 60 * 9 && !l.done; i++) {
        const before = d.move;
        s.run(1, { rest: true });
        if (d.move && d.move !== before) swings++;
      }
      assert.ok(swings >= 2, name + " seed " + seed + ": " + swings);
    }
});
test("a partner left on a roof comes down to the player", () => {
  const l = new Lesson({ from: STEPS.findIndex((x) => x.name === "Launcher") }),
    s = open(l),
    p = s.player,
    d = s.team[1],
    roof = boxes.find(
      (b) => !b.base && b.top > 6 && b.hx > 3 && b.hz > 3 && b.kind !== "slab",
    );
  Object.assign(d, { x: roof.x, y: roof.top, z: roof.z, mode: "ground" });
  Object.assign(p, {
    x: roof.x + roof.hx + 3,
    z: roof.z,
    vx: 0,
    vz: 0,
    mode: "ground",
  });
  s.run(1, { rest: true });
  p.y = d.y - roof.top + (p.y < roof.top ? p.y : 0);
  s.run(150, { rest: true });
  assert.ok(Math.abs(d.y - p.y) < 2.3, "same level: " + d.y + " " + p.y);
  assert.ok(Math.hypot(d.x - p.x, d.z - p.z) < 6);
});
test("the lesson's small print: dive kick, wall tag, double points", () => {
  const at = (name) => STEPS.findIndex((x) => x.name === name);
  let l = new Lesson({ from: at("Launcher") }),
    s = open(l);
  l.n = 1;
  l.event(s, "hit", s.player, s.team[1], MOVES.dive, 9);
  assert.equal(l.n, 2, "a dive kick is a hit in the air");
  l = new Lesson({ from: at("Tag") });
  s = open(l);
  assert.ok(
    l.spot.kind === "wall" || l.spot.y - s.player.y < 3,
    "a tag within a jump of the street",
  );
  assert.ok(STEPS[at("Tag")].text((k) => k, true, false, l).length < 110);
  l = new Lesson({ from: at("Drone") });
  s = open(l);
  s.player.hypeT = 12;
  l.skip(s);
  s.run(3, { rest: true });
  assert.equal(l.step.name, "Sparring");
  assert.equal(s.player.hypeT, 0);
  // Classic steering never rolls to a stop by itself.
  const stop = STEPS[at("Stop")].text;
  assert.match(
    stop((k) => k, true, true),
    /brake/,
  );
  assert.match(
    stop((k) => k, true, false),
    /Let go/,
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
test("a crew eases off after failed tries, up to a limit", () => {
  const hard = fresh("sump", 0, 7, 0),
    soft = fresh("sump", 0, 7, 2),
    most = fresh("sump", 0, 7, 9);
  for (const x of [hard, soft, most]) x.s.run(150);
  const [a, b, c] = [hard, soft, most].map((x) => foes(x.s)[0]);
  assert.ok(b.maxHp < a.maxHp && b.wits.damage < a.wits.damage);
  assert.ok(c.maxHp < b.maxHp && most.script.ease === 3);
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
