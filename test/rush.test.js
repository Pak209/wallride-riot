// Drones, races, the crown, and steering by stick.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, newIntent } from "../src/core/sim.js";
import { MOVE, RUSH, POWER, MATCH } from "../src/core/config.js";
import { boxes, useMap, MAPS, gates, groundAt } from "../src/core/world.js";
import { ringAt, ringCount, rushGoal } from "../src/core/rush.js";
import { Input } from "../src/core/input.js";
import { pack, unpack } from "../src/net/wire.js";
import { reward, newSave } from "../src/progress/save.js";
import { hit } from "../src/combat/combat.js";
import { MOVES } from "../src/combat/moves.js";
import { measure } from "../tools/feel.mjs";
const DT = 1 / 60;
const rng = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
// A match with nobody thinking: everybody stands where they are put.
function game(kind, seed = 5) {
  useMap("district");
  const s = new Sim(rng(seed));
  s.start(
    [0, 1, 2, 3].map((id) => ({ id })),
    false,
  );
  for (const a of s.team) a.bot = false;
  s.log = [];
  const p = s.player,
    e = s.team[1];
  s.run = (n, held = {}, tap = {}) => {
    for (let i = 0; i < n; i++) {
      for (const a of s.team)
        Object.assign(a.intent, newIntent(), { rest: true });
      Object.assign(p.intent, { rest: false }, held, i ? {} : tap);
      s.tick(DT);
      s.drain((ev) => s.log.push(ev.type));
    }
  };
  s.team.forEach((a, i) => Object.assign(a, { x: 6 + i * 3, z: -27, y: 0 }));
  if (kind) {
    s.rush.last = kind === 1 ? 2 : 1;
    // Ask for the kind until it comes up.
    for (let i = 0; i < 40 && s.rush.kind !== kind; i++) {
      s.rush.kind = 0;
      s.rush.last = kind === 1 ? 2 : 1;
      s.rush.next = 0;
      s.run(1, { rest: true });
    }
    assert.equal(s.rush.kind, kind);
    s.rush.wait = 0;
    s.log.length = 0;
  }
  return { s, p, e, r: s.rush };
}
const put = (a, x, y, z, yaw = 0) =>
  Object.assign(a, { x, y, z, yaw, vx: 0, vy: 0, vz: 0, mode: "ground" });

test("steering by stick answers within a fifth of a second", () => {
  for (const id of [0, 1, 2, 3]) {
    const m = measure(id);
    assert.ok(m["turn 90 at cruise"] <= 217, "90: " + m["turn 90 at cruise"]);
    assert.ok(
      m["turn 180 at cruise"] <= 100,
      "180: " + m["turn 180 at cruise"],
    );
    assert.ok(m["stand to 12 m/s"] <= 300, "start: " + m["stand to 12 m/s"]);
  }
});
test("keys point relative to the camera, and letting go rolls to a stop", () => {
  const i = new Input(),
    I = newIntent(),
    a = { yaw: 0 };
  i.down("KeyD");
  i.read(I, a, 1, 0);
  assert.ok(Math.abs(I.aim - (1 - Math.PI / 2)) < 1e-9);
  assert.ok(I.push && !I.rest && !I.brake);
  i.up("KeyD");
  i.read(I, a, 1, 0);
  assert.ok(I.aim === null && I.rest && !I.push);
  i.down("KeyF");
  i.read(I, a, 1, 0);
  assert.ok(I.parry && !I.brake, "a tap parries");
  for (let k = 0; k < 12; k++) i.read(I, a, 1, 0);
  assert.ok(I.brake && !I.parry, "a hold guards");
});
test("classic steering still turns with A and brakes with S", () => {
  const i = new Input(),
    I = newIntent();
  i.modern = false;
  i.down("KeyA");
  i.down("KeyS");
  i.read(I, { yaw: 0 }, 1, 0);
  assert.ok(I.steer === 1 && I.brake && I.aim === null && !I.rest);
});
test("the camera follows the mouse at once, and only in the modern scheme", () => {
  const i = new Input();
  i.lookX = 100;
  assert.ok(i.look(DT).x < -0.2 && i.view.used);
  assert.ok(!i.look(DT).x && !i.view.used);
});
test("a powerslide by stick lasts while held and bursts on release", () => {
  const { s, p } = game(0);
  Object.assign(p, { x: 6, z: -20, yaw: 0, vx: 0, vz: 18, speed: 18 });
  const aim = Math.PI / 2;
  s.run(26, { push: true, aim, steer: 0 }, {});
  Object.assign(p, { x: 6, z: -20, yaw: 0, vx: 0, vz: 18, speed: 18 });
  s.run(1, { push: true, brake: true, aim, steer: 1 });
  s.run(24, { push: true, brake: true, aim, steer: 0 });
  assert.ok(p.sliding);
  const before = p.speed;
  s.run(2, { push: true, aim });
  assert.ok(s.log.includes("burst") && p.speed > before);
});
test("rushes keep coming, with a warning first, on every arena", () => {
  for (const m of MAPS) {
    useMap(m.id);
    const s = new Sim(rng(3));
    s.start(
      [0, 1, 2, 3].map((id) => ({ id })),
      false,
    );
    let seen = 0;
    for (let i = 0; i < 60 * 110 && !s.over; i++) {
      for (const a of s.team) a.hp = a.maxHp;
      s.goals.leader = null;
      s.tick(DT);
      s.drain((e) => {
        if (e.type !== "rush") return;
        seen++;
        assert.ok(s.rush.wait > 0);
      });
    }
    assert.ok(seen >= 2, m.id + " had " + seen);
  }
});
test("a smashed drone pays volts once, and gives chase first", () => {
  const { s, p, r } = game(1);
  const d = r.drones[0];
  Object.assign(d, { type: 0, hp: 1, x: 6, z: -24, y: 1.9 });
  for (const o of r.drones) if (o !== d) o.live = false;
  put(p, 6, 0, -26);
  s.run(20, { rest: true }, { light: true });
  assert.ok(!d.live, "drone still flies");
  assert.equal(s.log.filter((t) => t === "scrap").length, 1);
  assert.equal(p.tally.purse, RUSH.prize[0].volts + RUSH.chip);
  assert.equal(r.kind, 0, "the rush is over");
});
test("drones turn up within a chase of somebody, on every arena", () => {
  for (const m of MAPS) {
    let far = 0,
      all = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { s } = game(0, seed * 7);
      useMap(m.id);
      // Everybody in one corner: most of the arena is a long way off.
      s.team.forEach((a, i) =>
        Object.assign(a, { x: 40 + i * 3, z: -44, y: 0 }),
      );
      for (let i = 0; i < 40 && s.rush.kind !== 1; i++) {
        s.rush.kind = 0;
        s.rush.last = 2;
        s.rush.next = 0;
        s.run(1, { rest: true });
      }
      assert.equal(s.rush.kind, 1, m.id);
      for (const d of s.rush.drones) {
        all++;
        const near = Math.min(
          ...s.team.map((a) => Math.hypot(a.x - d.x, a.z - d.z)),
        );
        if (near > RUSH.far + 1) far++;
      }
    }
    assert.ok(
      far <= all * 0.1,
      `${m.id}: ${far} of ${all} drones out of reach`,
    );
  }
  useMap("district");
});
test("drones fly over the street more than over the roofs, on every arena", () => {
  for (const m of MAPS) {
    let high = 0,
      all = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const { s } = game(0, seed * 7);
      useMap(m.id);
      for (let i = 0; i < 40 && s.rush.kind !== 1; i++) {
        s.rush.kind = 0;
        s.rush.last = 2;
        s.rush.next = 0;
        s.run(1, { rest: true });
      }
      assert.equal(s.rush.kind, 1, m.id);
      // Twenty seconds of flying from spot to spot with nobody chasing.
      for (let i = 0; i < 1200; i++) {
        s.run(1, { rest: true });
        if (i % 30 === 0)
          for (const d of s.rush.drones)
            if (d.live) (all++, groundAt(d.tx, d.tz, 99) > 2.5 && high++);
      }
    }
    // Most loot spots are on roofs; left to chance, so are most drones.
    assert.ok(
      all > 300 && high < all * 0.5,
      `${m.id}: heading for a roof ${high} times of ${all}`,
    );
  }
  useMap("district");
});
test("a drone never sets off for a spot out of reach, nor flies through a wall", () => {
  const solid = (d) =>
    boxes.some(
      (b) =>
        Math.abs(d.x - b.x) < b.hx &&
        Math.abs(d.z - b.z) < b.hz &&
        d.y < b.top &&
        d.y > (b.base || -1),
    );
  for (const m of MAPS) {
    let far = 0,
      all = 0,
      inside = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const { s, p } = game(0, seed * 7);
      useMap(m.id);
      // One chaser only, as in a story chapter, out in a corner.
      s.team.forEach((a) => a !== p && (a.side = 1));
      put(p, 40, 0, -44);
      for (let i = 0; i < 40 && s.rush.kind !== 1; i++) {
        s.rush.kind = 0;
        s.rush.last = 2;
        s.rush.next = 0;
        s.run(1);
      }
      assert.equal(s.rush.kind, 1, m.id);
      const was = s.rush.drones.map(() => null);
      for (let i = 0; i < 1500 && s.rush.kind === 1; i++) {
        s.run(1);
        s.rush.drones.forEach((d, k) => {
          if (!d.live) return;
          if (solid(d)) inside++;
          if (was[k] === d.tx + "," + d.tz) return;
          was[k] = d.tx + "," + d.tz;
          all++;
          if (Math.hypot(p.x - d.tx, p.z - d.tz) > RUSH.far + 0.5) far++;
        });
      }
    }
    assert.ok(all > 40, `${m.id}: only ${all} flights`);
    assert.equal(far, 0, `${m.id}: ${far} of ${all} flights out of reach`);
    assert.equal(inside, 0, `${m.id}: ${inside} ticks inside a solid`);
  }
  useMap("district");
});
test("a late race and a late crown stay inside the closing ring to the end", () => {
  for (const m of MAPS)
    for (const kind of [2, 3])
      for (let seed = 1; seed <= 12; seed++) {
        const { s } = game(0, seed * 7);
        useMap(m.id);
        s.time = 95;
        for (let i = 0; i < 60 && s.rush.kind !== kind; i++) {
          s.rush.kind = 0;
          s.rush.last = kind === 2 ? 1 : 2;
          s.rush.next = 0;
          s.run(1, { rest: true });
        }
        if (s.rush.kind !== kind) continue;
        const r = s.rush,
          ring = s.zoneAt(s.time + r.wait + r.left),
          at =
            kind === 3
              ? [r]
              : r.path.filter((i) => i >= 0).map((i) => gates[i]);
        assert.ok(ring < s.zone - 5);
        for (const g of at)
          assert.ok(
            Math.hypot(g.x, g.z) < ring,
            `${m.id}: ${Math.hypot(g.x, g.z).toFixed(1)} m out, ring ${ring.toFixed(1)}`,
          );
      }
  useMap("district");
});
test("a supply drone hands over gear", () => {
  const { s, p, r } = game(1);
  const d = r.drones[0];
  Object.assign(d, { type: 1, hp: 1, x: 6, z: -24, y: 1.9 });
  put(p, 6, 0, -26);
  p.bag.fill(null, 1);
  s.run(20, { rest: true }, { light: true });
  assert.ok(p.bag.slice(1).some(Boolean));
});
test("rings count in order, push forward, and the first through all wins", () => {
  const { s, p, e, r } = game(2);
  const n = ringCount(r);
  assert.ok(n >= RUSH.fewest);
  const pass = (a, i) => {
    const g = ringAt(r, i);
    put(a, g.x, g.y - 1, g.z);
    a.mode = "air";
    s.run(1, { rest: true });
  };
  pass(p, 1); // out of order
  assert.equal(p.ring, 0);
  pass(p, 0);
  assert.equal(p.ring, 1);
  assert.ok(Math.hypot(p.vx, p.vz) > RUSH.surge - 1 && p.turboT > 0);
  pass(e, 0);
  for (let i = 1; i < n; i++) pass(p, i);
  assert.equal(r.kind, 0);
  assert.ok(p.hypeT > 0 && !e.hypeT);
  assert.ok(p.tally.purse >= RUSH.race.volts);
  assert.ok(p.power > POWER.max - 5);
});
test("hype doubles points, then runs out", () => {
  const { s, p } = game(0);
  p.hypeT = 0.5;
  const before = p.score;
  s.emit("tag", p, null, { id: 0 }, 1);
  const twice = p.score - before;
  s.run(40, { rest: true });
  assert.equal(p.hypeT, 0);
  const then = p.score;
  s.emit("tag", p, null, { id: 0 }, 1);
  assert.equal(twice, 2 * (p.score - then));
});
test("the crown pays its holder and passes on when they are hit", () => {
  const { s, p, e, r } = game(3);
  put(p, r.x, r.y, r.z);
  s.run(1, { rest: true });
  assert.equal(r.holder, p);
  s.run(130, { rest: true });
  assert.ok(p.tally.purse >= 2 * RUSH.holdVolts);
  p.inv = 0;
  put(e, p.x, p.y, p.z - 1);
  hit(e, p, MOVES.heavy, s);
  assert.equal(r.holder, e);
  assert.equal(rushGoal(s, e), null, "the holder has nothing to chase");
  assert.equal(rushGoal(s, p).thing, e);
  r.left = 0.01;
  s.run(2, { rest: true });
  assert.ok(e.hypeT > 0 && r.kind === 0);
});
test("volts and XP from rushes reach the save", () => {
  const plain = { score: 1000, kos: 0, place: 4, won: false },
    a = reward(newSave(), 0, plain),
    b = reward(newSave(), 0, { ...plain, purse: 70, xp: 60 });
  assert.equal(b.volts - a.volts, 70);
  assert.equal(b.xp - a.xp, 60);
});
test("a rush survives the trip to a guest", () => {
  for (const kind of [1, 2, 3]) {
    const { s, p, r } = game(kind);
    if (kind === 3) r.holder = p;
    p.ring = 1;
    p.hypeT = 4;
    const bytes = pack(s);
    const g = new Sim(rng(1));
    g.start(
      [0, 1, 2, 3].map((id) => ({ id })),
      false,
    );
    unpack(g, bytes);
    assert.equal(g.rush.kind, kind);
    assert.deepEqual([...g.rush.path], [...r.path]);
    assert.equal(g.rush.holder ? g.rush.holder.id : -1, kind === 3 ? 0 : -1);
    assert.equal(g.player.ring, 1);
    if (kind === 1)
      for (let i = 0; i < r.drones.length; i++)
        assert.ok(Math.abs(g.rush.drones[i].x - r.drones[i].x) < 0.02);
  }
});

test("at time-out the winner is whoever has most points after the bonuses", () => {
  const { s, p, e } = game(0);
  s.time = MATCH.time - 0.01;
  s.rush.next = 999;
  for (const a of s.team) a.score = a.tally.goal = 0;
  p.score = p.tally.goal = 1000;
  p.hp = 1;
  e.score = e.tally.goal = 990;
  s.run(2, { rest: true });
  assert.ok(s.over);
  assert.equal(s.winner, e);
  for (const a of s.team) assert.ok(a.score <= e.score);
});
