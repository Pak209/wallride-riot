// The big moves: none can be made before it is won, each comes with the boss of
// its crew, and the story never asks for one the player cannot have.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, newIntent } from "../src/core/sim.js";
import { useMap, gates, groundAt, boxes } from "../src/core/world.js";
import { MOVE, START, WALL, STORY } from "../src/core/config.js";
import { MAPS } from "../src/maps/index.js";
import { nodes, fieldTo, route, way } from "../src/core/nav.js";
import { CHAPTERS, CREWS, rankOf, isBoss } from "../src/story/chapters.js";
import { Story } from "../src/story/story.js";
import { Lesson, PRIZES, STEPS } from "../src/story/lesson.js";
import { treeOf, status } from "../src/progress/skills.js";
import * as S from "../src/progress/save.js";
import * as M from "../src/progress/moves.js";
import { STYLES } from "../tools/playtest.mjs";
const DT = 1 / 60,
  { hypot, atan2, max, min } = Math;
const rng = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const only = (...ids) =>
  Object.fromEntries(M.EARNED.map((m) => [m.id, ids.includes(m.id)]));
// The player alone, on open ground, with the moves `can`.
function solo(can, map = "district", mods) {
  useMap(map);
  const s = new Sim(rng(3));
  s.start(
    [0, 1, 2, 3].map((id) => ({ id, build: id ? null : { moves: can, mods } })),
    true,
  );
  for (const a of s.team.slice(1)) a.hp = 0;
  s.seen = {};
  s.go = (n, held = {}, tap = {}) => {
    for (let i = 0; i < n; i++) {
      Object.assign(s.player.intent, newIntent(), held, i ? {} : tap);
      s.tick(DT);
      s.drain((e) => e.a === s.player && (s.seen[e.type] = true));
    }
  };
  return s;
}

test("no locked move can be made, however the keys are mashed", () => {
  for (const style of ["masher", "crasher"])
    for (const map of MAPS.filter((m) => !m.town)) {
      const s = solo(M.NONE, map.id),
        p = s.player,
        r = rng(11),
        drive = STYLES[style](r);
      let wall = 0,
        walls = 0;
      for (let i = 0; i < 3600; i++) {
        drive(p, p.intent, s);
        p.power = 100;
        p.hp = p.maxHp;
        const before = p.mode;
        s.tick(DT);
        s.drain((e) => {
          if (e.a !== p) return;
          assert.ok(e.type !== "leap" && e.type !== "dash", map.id + e.type);
          if (e.type === "wall") walls++;
        });
        assert.equal(p.dashes, 0);
        assert.equal(p.transfer || 0, 0, "no hop from rail to rail");
        wall = p.mode === "wall" && before === "wall" ? wall + DT : 0;
        assert.ok(wall <= START.wall + 0.1, map.id + " wall " + wall);
      }
      if (style === "crasher") assert.ok(walls || map.indoor, map.id);
    }
});

test("each move does what it says, and only when it is won", () => {
  // Flat out on open ground.
  const top = (can) => {
    const s = solo(can);
    Object.assign(s.player, { x: 4, y: 0, z: -3, yaw: 0 });
    let best = 0;
    for (let i = 0; i < 90; i++) {
      s.player.power = 100;
      s.go(1, { push: true, boost: true });
      if (s.player.mode === "ground") best = max(best, s.player.speed);
    }
    return best;
  };
  const slow = top(M.NONE),
    fast = top(only("boost", "top"));
  assert.ok(slow <= START.boost * 1.1 + START.igniteKick, "slow " + slow);
  assert.ok(fast > slow + 3, fast + " after " + slow);
  // The boosted jump, and the plain one instead of it.
  const high = (can) => {
    const s = solo(can);
    let best = 0;
    s.player.power = 100;
    s.go(30, { boost: true, jumpHeld: true }, { jump: true });
    for (let i = 0; i < 60; i++) (s.go(1), (best = max(best, s.player.y)));
    return [best, s.seen];
  };
  const [low, tried] = high(M.NONE),
    [up, done] = high(only("leap"));
  assert.ok(up > low + 2, up + " over " + low);
  assert.ok(tried.shut && !tried.leap && done.leap && !done.shut);
  // The ride: some way up a tall wall, or all the way.
  const ride = (can) => {
    const s = solo(can),
      p = s.player,
      b = boxes.find((b) => b.x === 34.5 && b.z === -30 && b.top === 9),
      aim = Math.PI + 0.35; // steering up it
    let best = 0;
    s.place(p, { x: b.x + b.hx + 1, y: 0, z: b.z + b.hz - 1 }, aim);
    ((p.vx = Math.sin(aim) * 13), (p.vz = Math.cos(aim) * 13));
    for (let i = 0; i < 120; i++) {
      s.go(1, { push: true, jumpHeld: true, aim });
      if (p.mode === "wall") best = max(best, p.y);
    }
    return best;
  };
  const short = ride(M.NONE),
    long = ride(only("ride"));
  assert.ok(short > 1.5 && short < 4.5 && long > 7, long + " over " + short);
  // The air dash: one, and a second with the last move.
  const count = (can) => {
    const s = solo(can, "district", { ...S.buildFor(full(), 0).mods });
    s.player.prof.dashes = 2;
    Object.assign(s.player, { mode: "air", y: 30, airT: 1, vy: 0 });
    let n = 0;
    for (let i = 0; i < 5; i++) {
      s.seen = {};
      s.go(1, {}, { jump: true });
      if (s.seen.dash) n++;
      s.go(14);
    }
    return n;
  };
  assert.equal(count(only("dash")), 1);
  assert.equal(count(M.NONE), 0);
  assert.ok(START.wall < WALL.time && START.maxSpeed < MOVE.maxSpeed);
});

// Everything won.
function full() {
  const s = S.newSave();
  for (const c of CHAPTERS) s.story[c.id] = 1;
  return s;
}
test("a boss gives the move of its crew, and the build carries it", () => {
  const s = S.newSave();
  assert.equal(M.wonOf(M.movesOf(s)), 0);
  for (const m of M.EARNED) {
    assert.ok(!M.movesOf(s)[m.id], m.id + " is not there from the start");
    assert.ok(!m.chapter !== !m.level, m.id + " comes one way");
  }
  for (const m of M.EARNED.filter((m) => m.level)) {
    const at = S.newSave();
    at.avatars[2].level = m.level - 1;
    assert.ok(!M.movesOf(at)[m.id], m.id + " early");
    at.avatars[2].level = m.level;
    assert.ok(M.movesOf(at)[m.id], m.id + " with any skater's level");
    assert.ok(M.byLevel(m.level - 1, m.level).includes(m));
  }
  for (const m of M.WINNABLE) {
    const c = CHAPTERS.find((c) => c.id === m.chapter);
    assert.ok(c && isBoss(c) && CREWS[c.arena] === m.crew, m.id);
    assert.equal(M.prizeOf(c), m);
    assert.ok(PRIZES[m.id], "a drill for " + m.id);
    assert.ok(!S.buildFor(s, 0).moves[m.id]);
    for (let i = 0; i <= CHAPTERS.indexOf(c); i++) S.clearChapter(s, i, 1);
    assert.ok(S.buildFor(s, 0).moves[m.id], m.id);
    assert.ok(S.rivalBuild(s, 0, () => 0).moves[m.id], "rivals too");
  }
  const all = full();
  all.avatars[0].level = 8;
  assert.deepEqual(M.movesOf(all), M.ALL);
});

test("an old save keeps its place and the moves of what it has won", () => {
  const old = (...done) =>
    S.clean({
      version: 1,
      story: Object.fromEntries(done.map((id) => [id, 1])),
    });
  const far = old("wheels", "post", "rook", "couriers", "concrete", "sump");
  assert.ok(far.story.sump & 1 && far.story.attic & 1, "not thrown back");
  for (const id of ["boost", "leap", "ride"]) assert.ok(M.movesOf(far)[id], id);
  assert.ok(!far.story.platform && !M.movesOf(far).rail, "Last Train is next");
  // On the mountain already: the railway lies behind, and its move is there.
  const up = old(
    "wheels",
    "post",
    "rook",
    "couriers",
    "concrete",
    "sump",
    "paint",
  );
  assert.ok(up.story.vane & 1 && up.story.paint & 1 && M.movesOf(up).rail);
  assert.ok(!up.story.recess && !M.movesOf(up).dash);
  const near = old("wheels", "post", "rook");
  assert.ok(!near.story.attic && M.movesOf(near).boost);
  assert.ok(!M.movesOf(near).leap, "Level Zero is next");
  // A save of today that skips a chapter is cut off there, as before.
  const odd = S.clean({ ...S.newSave(), story: { wheels: 1, concrete: 1 } });
  assert.ok(!odd.story.concrete && !odd.story.attic);
  const now = S.clean(JSON.parse(JSON.stringify(far)));
  assert.deepEqual(now, far);
  // What came with a level before its crew was there is kept, for good.
  const avatars = [{ level: 6 }, { level: 2 }],
    kept = S.clean({ version: 2, avatars });
  for (const id of ["rail", "dash", "top"]) assert.ok(M.movesOf(kept)[id], id);
  assert.ok(!M.movesOf(kept).second);
  assert.deepEqual(S.clean(JSON.parse(JSON.stringify(kept))), kept);
  const today = S.clean({ ...S.newSave(), avatars });
  assert.ok(!M.movesOf(today).rail && !M.movesOf(today).dash);
  assert.deepEqual(S.clean({ version: 3, kept: ["x", "dash", 3] }).kept, [
    "dash",
  ]);
});

test("a skill for a move that is not won waits, and gives nothing", () => {
  const s = S.newSave(),
    a = s.avatars[0],
    ride = treeOf(0)[0],
    at = ride.skills.findIndex((q) => q.needs);
  a.level = a.points = 60;
  for (let i = 0; i < at; i++) assert.ok(S.learn(s, 0, ride, i));
  assert.equal(status(a, ride, at, M.movesOf(s)), "unwon");
  assert.ok(!S.learn(s, 0, ride, at));
  assert.ok(M.moveOf(ride.skills[at].needs).chapter, "it can be won");
  assert.deepEqual(M.held({ wall: 1.3, dashes: 1, hp: 4 }, M.NONE), { hp: 4 });
  assert.deepEqual(M.held({ wall: 1.3, hp: 4 }, M.ALL), { wall: 1.3, hp: 4 });
});

test("a crew knows its own move and those of the crews before it", () => {
  const of = (id) =>
    M.crewMoves(
      CHAPTERS,
      CHAPTERS.findIndex((c) => c.id === id),
    );
  assert.ok(of("wheels").boost && !of("wheels").leap);
  assert.ok(of("floors").leap && !of("floors").ride);
  assert.deepEqual(of("crown"), M.ALL);
  const c = CHAPTERS[0];
  useMap(c.arena);
  const s = new Sim(rng(2));
  s.start(
    [0, 1, 2, 3].map((id) => ({ id })),
    false,
    false,
    new Story(c, 0),
  );
  for (let i = 0; i < 150; i++) s.tick(DT);
  const foe = s.team.find((q) => q.side && q.hp);
  assert.ok(foe.can.boost && !foe.can.leap);
});

test("the route map keeps to ways without a boosted jump", () => {
  for (const map of MAPS.filter((m) => !m.town)) {
    useMap(map.id);
    let shut = 0;
    for (const goal of nodes.filter((_, i) => i % 97 === 0)) {
      const all = fieldTo(goal),
        few = fieldTo(goal, false);
      for (let i = 0; i < nodes.length; i += 13) {
        assert.ok(few[nodes[i].id] >= all[nodes[i].id] - 1e-3, map.id);
        if (few[nodes[i].id] > all[nodes[i].id] + 1e-3) shut++;
      }
    }
    if (map.id === "district") assert.ok(shut, "it makes a difference");
  }
});

// Somebody who only pushes and jumps, straight along the route.
function race(id, who) {
  const i = CHAPTERS.findIndex((c) => c.id === id),
    save = S.newSave();
  for (const c of CHAPTERS.slice(0, i)) save.story[c.id] = 1;
  useMap(CHAPTERS[i].arena);
  const s = new Sim(rng(who + 5)),
    script = new Story(CHAPTERS[i], rankOf(i));
  s.start(
    [who, ...[0, 1, 2, 3].filter((k) => k !== who)].map((k, n) => ({
      id: k,
      build: n ? null : S.buildFor(save, k),
    })),
    false,
    false,
    script,
  );
  const p = s.player,
    boost = M.movesOf(save).boost;
  let x = 0,
    z = 0;
  while (!s.over && s.time < 90) {
    const q = gates[s.goals.gate],
      I = Object.assign(p.intent, newIntent(), { push: true });
    I.boost = boost && p.power > 15;
    if (p.mode === "ground") {
      ((x = q.x), (z = q.z));
      const near = hypot(x - p.x, z - p.z) < 5 && Math.abs(p.y + 1 - q.y) < 2.5;
      if (!near && route(p, q.x, q.y - 1, q.z)) {
        ((x = way.x), (z = way.z));
        const [dx, dz] = [Math.sin(p.yaw) * 1.4, Math.cos(p.yaw) * 1.4];
        I.jump = way.leap && groundAt(p.x + dx, p.z + dz, p.y) < p.y - 1;
      }
    }
    // Past it in mid-air: on to the gate, not back.
    else if (hypot(x - p.x, z - p.z) < 4) ((x = q.x), (z = q.z));
    I.jumpHeld = p.vy > 0;
    I.aim = atan2(x - p.x, z - p.z);
    s.tick(DT);
    s.drain(() => {});
  }
  return { won: s.over && s.won, time: s.time, stars: script.stars };
}
test("the race chapters can be won with the moves one has by then", () => {
  for (const id of ["post", "floors", "platform"]) {
    const c = CHAPTERS.find((c) => c.id === id),
      runs = [0, 1, 2, 3].map((who) => race(id, who));
    // It follows the map blindly, and one body in four may circle a gate.
    const won = runs.filter((r) => r.won);
    assert.ok(won.length >= 3, id + " " + JSON.stringify(runs));
    const best = min(...won.map((r) => r.time));
    assert.ok(best < c.par * 0.85, `${id}: ${best} s against par ${c.par}`);
  }
  assert.ok(STORY.gateStart > 0);
});

test("the course leaves out what is not won, and a won move has a drill", () => {
  const few = new Lesson({ can: M.movesOf(S.newSave()) }).steps;
  assert.ok(!few.some((s) => s.move === "leap"));
  assert.equal(
    few.length,
    STEPS.filter((s) => !s.move || M.movesOf(S.newSave())[s.move]).length,
  );
  for (const s of few) {
    const all = few.filter((q) => q.stage === s.stage);
    assert.ok(s.parts === all.length && all[s.part] === s, s.name);
  }
  assert.equal(new Lesson({}).steps, STEPS);
  // The drill of each move: shown by the guide, then done by the player.
  for (const m of M.WINNABLE) {
    useMap("district");
    const save = S.newSave();
    for (const c of CHAPTERS) {
      save.story[c.id] = 1;
      if (c.id === m.chapter) break;
    }
    const l = new Lesson({ prize: m.id }),
      s = new Sim(rng(4));
    s.start(
      [0, 1, 2, 3].map((id) => ({
        id,
        build: id ? null : S.buildFor(save, 0),
      })),
      true,
      false,
      l,
    );
    let learned = false,
      held = 0;
    for (let i = 0; i < 60 * 40 && !s.over; i++) {
      const p = s.player,
        I = Object.assign(p.intent, newIntent());
      if (!l.guide.on && l.phase) {
        held++;
        if (m.id === "boost") Object.assign(I, { push: true, boost: true });
        if (m.id === "leap")
          Object.assign(I, {
            boost: held % 120 < 60,
            jumpHeld: held % 120 < 60,
            jump: held % 120 === 1,
          });
        if (m.id === "top")
          Object.assign(I, { push: true, boost: true, aim: p.yaw + 0.03 });
        if (m.id === "toll") {
          const f = s.team[1];
          p.yaw = atan2(f.x - p.x, f.z - p.z);
          I.parry = !!f.move && f.mt > f.move.w - 0.05 && f.mt < f.move.w;
        }
        if (m.id === "dash" || m.id === "second")
          Object.assign(I, {
            push: true,
            jump: [1, 20, 42].includes(held % 150),
            jumpHeld: held % 150 < 15,
          });
        if (m.id === "rail" && l.spot) {
          const r = l.spot.of,
            d = hypot(r.bx - r.ax, r.bz - r.az),
            [tx, tz] = [(r.bx - r.ax) / d, (r.bz - r.az) / d];
          if (p.mode === "ground" && held % 200 === 1)
            Object.assign(p, {
              x: r.ax - tx * 4,
              z: r.az - tz * 4,
              vx: tx * 13,
              vz: tz * 13,
              yaw: atan2(tx, tz),
            });
          I.push = true;
          I.aim = atan2(tx, tz);
          I.jump = held % 200 === 6;
        }
        if (m.id === "ride" && l.spot) {
          // Along the wall, close to it, from a little way off.
          const w = l.spot,
            [tx, tz] = [-w.nz, w.nx];
          if (p.mode === "ground" && held % 200 === 1)
            Object.assign(p, {
              x: w.x + w.nx * 1.2 - tx * 6,
              z: w.z + w.nz * 1.2 - tz * 6,
              vx: tx * 13,
              vz: tz * 13,
              yaw: atan2(tx, tz),
            });
          I.push = I.jumpHeld = true;
          I.aim = atan2(tx - w.nx * 0.3, tz - w.nz * 0.3);
          I.jump = held % 200 === 12;
        }
      }
      s.tick(DT);
      s.drain((e) => (learned ||= e.type === "learned"));
    }
    assert.ok(learned && s.over && s.won, m.id + " at " + s.time.toFixed(1));
  }
});
