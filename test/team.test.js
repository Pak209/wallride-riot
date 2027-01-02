// Team matches and the mates who skate along.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim } from "../src/core/sim.js";
import { MAPS, useMap, groundAt, clearance } from "../src/core/world.js";
import { TEAM, ASSIST, POWER } from "../src/core/config.js";
import { abs, dist } from "../src/core/math.js";
import {
  TeamMatch,
  teamBuild,
  places,
  ROLES,
  OURS,
  THEIRS,
} from "../src/story/team.js";
import { KINDS } from "../src/story/foes.js";

const DT = 1 / 60,
  rng = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
function match({
  size = 2,
  map = "dome",
  seed = 5,
  rank = 0.3,
  need = 1,
  kind = "ace",
  foes = "rookie",
  bots = false,
} = {}) {
  useMap(map);
  const r = rng(seed),
    sim = new Sim(r),
    script = new TeamMatch({ size, need, rank }),
    actors = Array.from({ length: size * 2 }, (_, id) => ({
      id,
      build: id
        ? teamBuild(
            { kind: id < size ? kind : foes, name: "N" + id, body: id % 4 },
            rank,
            r,
            { ours: id < size },
          )
        : { side: OURS, body: 0, loadout: { kind: "BAT", tier: 1 } },
    })),
    seen = [];
  sim.start(actors, false, bots, script);
  const run = (t, each) => {
    for (let i = 0; i < t / DT && !sim.over; i++) {
      each?.();
      sim.tick(DT);
      sim.drain((e) =>
        seen.push({ type: e.type, a: e.a, b: e.b, data: e.data }),
      );
    }
  };
  return { sim, script, run, seen, team: sim.team, p: sim.player };
}
const still = (...all) => {
  for (const a of all) a.stun = a.stunMax = 9;
};
const at = (a, x, y, z) => {
  Object.assign(a, { x, y, z, px: x, py: y, pz: z, vx: 0, vy: 0, vz: 0 });
  a.mode = "ground";
};
const said = (seen, type) => seen.filter((e) => e.type === type).length;

test("both sides start apart, on the ground and clear of everything", () => {
  for (const m of MAPS) {
    if (m.id === "town") continue;
    useMap(m.id);
    for (const size of [1, 2, 3]) {
      const all = places(size);
      assert.equal(all.length, size * 2);
      const gap = Math.min(
        ...all
          .slice(0, size)
          .flatMap((a) => all.slice(size).map((b) => dist(a.at, b.at))),
      );
      assert.ok(gap > 12, m.id + ": " + gap);
      for (const [i, a] of all.entries())
        for (const b of all.slice(i + 1))
          assert.ok(dist(a.at, b.at) > 1, m.id + " " + size);
    }
  }
});
test("somebody who is down gets up again if a mate stands by them", () => {
  const { sim, script, run, seen, team, p } = match();
  const [, mate, ...foes] = team;
  still(...foes);
  mate.hp = 0;
  run(0.2);
  assert.ok(mate.fallen > 0);
  assert.equal(said(seen, "fallen"), 1);
  run(0.1);
  run(TEAM.help + 0.3, () => {
    at(p, mate.x + 1, mate.y, mate.z);
    p.stun = 0;
    still(...foes);
  });
  assert.ok(mate.hp > 0, "up again");
  assert.ok(mate.hp <= mate.maxHp * TEAM.back[0] + 1);
  assert.equal(script.revives, 1);
  assert.ok(!sim.over);
});
test("a mate comes to help the player of their own accord, on every map", () => {
  const maps = MAPS.filter((m) => m.id !== "town").map((m) => m.id);
  let came = 0,
    n = 0;
  for (const map of maps)
    for (const [k, kind] of Object.keys(KINDS).entries()) {
      const { run, team, p } = match({
        kind,
        map,
        seed: 98 + 91 * k,
        bots: true,
      });
      const fit = () => team.forEach((a) => (a.hp = a.maxHp));
      run(4 + k, fit);
      p.hp = 0;
      // Nobody interferes, and it has to be in time.
      for (let i = 0; i < TEAM.bleed && !(p.hp > 0); i++)
        run(1, () => still(...team.slice(2)));
      n++;
      if (p.hp > 0) came++;
    }
  // Some lie on a roof nobody can reach in time.
  assert.ok(came / n > 0.85, came + " of " + n);
});
test("nobody lies there for ever, and the third fall is the last", () => {
  const { run, team, seen } = match();
  const [p, mate, ...foes] = team;
  at(p, -30, p.y, -30);
  mate.hp = 0;
  run(TEAM.bleed + 1, () => {
    still(...foes, p);
    p.hp = p.maxHp;
    for (const f of foes) f.hp = f.maxHp;
  });
  assert.ok(mate.gone);
  assert.equal(said(seen, "lost"), 1);
  const two = match().team;
  assert.equal(two[1].falls, 0);
  assert.equal(TEAM.back.length, 2);
});
test("a side with nobody on its feet has lost, whoever did it", () => {
  for (const ours of [true, false]) {
    const { sim, run, team, script } = match();
    for (const a of team) if ((a.side === OURS) === ours) a.hp = 0;
    run(0.5);
    assert.ok(sim.over);
    assert.equal(sim.won, !ours);
    assert.deepEqual(script.rounds, ours ? [0, 1] : [1, 0]);
  }
  // Won while the player lies there: it counts as theirs.
  const { sim, run, team } = match();
  team[0].hp = 0;
  run(0.1);
  team[2].hp = team[3].hp = 0;
  run(0.2);
  assert.ok(sim.over && sim.won);
});
test("the final goes over rounds, and everybody is fresh again", () => {
  const { sim, run, team, script, seen } = match({ need: 2 });
  team[2].hp = team[3].hp = 0;
  run(0.1);
  assert.ok(!sim.over);
  run(TEAM.rest + 0.2);
  assert.equal(script.round, 2);
  assert.equal(said(seen, "round"), 1);
  for (const a of team) assert.ok(a.hp > a.maxHp * 0.9 && !a.gone);
  team[2].hp = team[3].hp = 0;
  run(0.1);
  assert.ok(sim.over && sim.won);
});
test("when time is up the healthier side has it", () => {
  const { sim, run, team, script } = match();
  run(0.1);
  script.clock = 0.01;
  team[0].hp = team[1].hp = 5;
  run(0.1);
  assert.ok(sim.over && !sim.won);
});
test("mates never hurt each other", () => {
  const { run, team, seen } = match({ size: 3, bots: true, seed: 3 });
  run(60);
  for (const e of seen)
    if (["hit", "ko", "block"].includes(e.type))
      assert.notEqual(e.a.side, e.b.side);
  assert.ok(team.length === 6);
});
test("each kind answers a call in its own way", () => {
  // Level floor with nothing on it, big enough for the four of them.
  useMap("dome");
  let open = null;
  for (let x = -40; x <= 40 && !open; x += 2)
    for (let z = -40; z <= 30 && !open; z += 2) {
      const y = groundAt(x, z, 1);
      let ok = y < 0.1;
      for (let i = -2; i <= 9 && ok; i++)
        for (let k = -2; k <= 11 && ok; k++)
          ok =
            abs(groundAt(x + i, z + k, 9) - y) < 0.1 &&
            clearance(x, y + 1.2, z, x + i, y + 1.2, z + k, 0) >= 1;
      if (ok) open = { x, y, z };
    }
  assert.ok(open);
  for (const kind of Object.keys(KINDS)) {
    assert.ok(ROLES[kind].call, kind);
    // A rival may get out of the way, so a blow has more than one go.
    const SEEDS = 12;
    let landed = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { run, team, p, seen } = match({ kind, seed }),
        [, mate, one, two] = team,
        o = open;
      at(p, o.x, o.y, o.z);
      at(mate, o.x + 5, o.y, o.z);
      at(one, o.x, o.y, o.z + 7);
      at(two, o.x + 6, o.y, o.z + 9);
      p.power = 100;
      p.lock = one;
      mate.stun = 0;
      p.intent.call = true;
      const hp = one.hp;
      let first = true;
      run(1.6, () => {
        p.intent.call = first;
        first = false;
        p.stun = 0;
        Object.assign(p, { vx: 0, vz: 0 });
      });
      assert.equal(said(seen, "call"), 1, kind);
      assert.ok(p.power < 100 - ASSIST.cost + 30, kind + " costs power");
      assert.ok(mate.callT > 0, kind + " rests");
      if (kind === "rookie") assert.equal(one.brain.target, mate);
      else if (kind === "blocker") {
        assert.equal(two.brain.target, mate);
        assert.notEqual(one.brain.target, null);
      } else
        landed +=
          seen.some(
            (e) =>
              e.a === mate &&
              e.b === one &&
              ["hit", "ko", "block", "parry", "perfect"].includes(e.type),
          ) || one.hp < hp;
    }
    if (kind !== "rookie" && kind !== "blocker")
      assert.ok(
        landed >= SEEDS * 0.75,
        kind + " lands " + landed + "/" + SEEDS,
      );
  }
});
test("nobody comes without power, too soon, or when they are down", () => {
  const why = (f) => {
    const m = match();
    m.p.power = POWER.max;
    m.p.lock = m.team[2];
    at(m.team[1], m.team[2].x + 3, m.team[2].y, m.team[2].z);
    f(m);
    return m.script.ask(m.sim, m.p).why;
  };
  assert.equal(
    why(() => {}),
    "",
  );
  assert.equal(
    why((m) => (m.p.power = ASSIST.cost - 1)),
    "power",
  );
  assert.equal(
    why((m) => (m.team[1].callT = 3)),
    "rest",
  );
  assert.equal(
    why((m) => (m.team[1].hp = 0)),
    "down",
  );
  assert.equal(
    why((m) => at(m.team[1], m.team[2].x + 60, 0, 0)),
    "far",
  );
});
test("whole matches between bots come to an end, and mates do their share", () => {
  let kos = 0,
    by = 0,
    won = 0,
    up = 0;
  const maps = MAPS.filter((m) => m.id !== "town").map((m) => m.id),
    n = 24;
  for (let i = 0; i < n; i++) {
    const { sim, run, team, script } = match({
      size: 2 + (i % 2),
      map: maps[i % maps.length],
      seed: 100 + i * 31,
      rank: 0.6,
      kind: Object.keys(KINDS)[i % 6],
      foes: Object.keys(KINDS)[(i * 5 + 2) % 6],
      bots: true,
    });
    run(400);
    assert.ok(sim.over, "over in time");
    for (const a of team) assert.ok(Number.isFinite(a.x + a.y + a.z + a.hp));
    kos += script.sideKos;
    by += script.sideKos - team[0].kos;
    won += sim.won ? 1 : 0;
    up += script.revives;
  }
  const share = by / kos;
  assert.ok(share > 0.12 && share < 0.65, "mates' share of KOs " + share);
  assert.ok(won > n * 0.3 && won < n * 0.97, won + " of " + n + " won");
  assert.ok(up > 0, "somebody was helped up");
});
