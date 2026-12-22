// The lesson and the story, headless.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, newIntent } from "../src/core/sim.js";
import { useMap, boxes, LIMIT } from "../src/core/world.js";
import { MAPS } from "../src/maps/index.js";
import { FOE } from "../src/core/config.js";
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
  s.start(
    ids.map((i) => ({ id: i })),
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
  for (let i = 0; i < 9; i++) {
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
