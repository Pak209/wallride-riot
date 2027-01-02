// Rocket fuel, tricks in the air, their chains, and the Trick Jam.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, newIntent } from "../src/core/sim.js";
import { FUEL, START, STUNTS, STUNT, JAM } from "../src/core/config.js";
import { useMap, MAPS } from "../src/core/world.js";
import { tankOf } from "../src/movement/fuel.js";
import { stuntFor, airLeft, DOUBLE, OWN } from "../src/movement/stunts.js";
import { combine } from "../src/progress/mods.js";
import { NONE } from "../src/progress/moves.js";
import { Input } from "../src/core/input.js";
import { Jam, CREW } from "../src/story/jam.js";
import {
  pack,
  unpack,
  writeIntent,
  readIntent,
  INTENT_SIZE,
} from "../src/net/wire.js";
import * as Save from "../src/progress/save.js";
const DT = 1 / 60;
const rng = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
function game(build = null) {
  useMap("district");
  const s = new Sim(rng(7));
  s.start(
    [0, 1, 2, 3].map((id) => ({ id, build: id ? null : build })),
    true,
  );
  const p = s.player;
  Object.assign(p, { x: 0, z: -5, y: 0, yaw: 0, vx: 0, vz: 9, speed: 9 });
  s.log = [];
  s.run = (n, held = {}, tap = {}) => {
    for (let i = 0; i < n; i++) {
      Object.assign(p.intent, newIntent(), held, i ? {} : tap);
      s.tick(DT);
      s.drain((e) => s.log.push({ type: e.type, data: e.data, n: e.n }));
    }
  };
  s.did = (type) => s.log.filter((e) => e.type === type);
  return { s, p };
}
const up = (p, y = 12) =>
  Object.assign(p, { y, mode: "air", vy: 0, vx: 0, vz: 0.1 });

test("boost burns its own fuel, runs dry, rests and comes back", () => {
  const { s, p } = game();
  const mp = p.power;
  assert.equal(p.fuel, FUEL.tank);
  let lit = 0;
  for (let i = 0; i < 600 && !p.dry; i++) {
    p.x = p.z = 0;
    s.run(1, { push: true, boost: true });
    lit += p.boosting ? DT : 0;
  }
  const full = FUEL.tank / (FUEL.burn * p.prof.boostCost);
  assert.ok(p.dry && Math.abs(lit - full) < 0.4, `${lit} s of ${full}`);
  assert.equal(s.did("dry").length, 1);
  assert.ok(p.power >= mp, "power pays for moves only");
  s.run(30, { push: true, boost: true });
  assert.ok(!p.boosting, "not before some is back");
  s.run(180, { idle: true });
  assert.ok(!p.dry && p.fuel > FUEL.dry);
});
test("the tank is small at first and grows with moves, skills and motors", () => {
  const small = game({ moves: NONE }).p,
    won = game().p,
    big = game({ mods: combine([{ tank: 1.5 }, { refill: 1.35 }]) }).p;
  assert.equal(tankOf(small), START.tank);
  assert.equal(tankOf(won), FUEL.tank);
  assert.equal(big.fuel, FUEL.tank * 1.5);
});
test("the stick picks the trick", () => {
  const name = (x, y) => STUNTS[stuntFor(x, y)].name;
  assert.equal(name(0, 0), "Skate grab");
  assert.equal(name(0, 1), "Front flip");
  assert.equal(name(0, -1), "Backflip");
  assert.equal(name(1, 0), "360 spin");
  assert.equal(name(0.7, 0.7), "Corkscrew");
  assert.equal(name(-0.7, -0.7), "Side flip");
  assert.equal(STUNTS[stuntFor(-1, 0)].turn, 1, "left goes round to the left");
  // And so do the keys, whichever way the view points.
  if (!globalThis.navigator?.getGamepads)
    Object.defineProperty(globalThis, "navigator", {
      value: { getGamepads: () => [] },
      configurable: true,
    });
  const I = newIntent(),
    read = new Input();
  for (const [key, want] of [
    ["KeyS", "Backflip"],
    ["KeyW", "Front flip"],
    ["KeyA", "360 spin"],
  ]) {
    read.clear();
    read.down(key);
    read.down("KeyB");
    read.read(I, { yaw: 1, mode: "air" }, 2, 0);
    assert.equal(STUNTS[I.trick].name, want);
    read.read(I, { yaw: 1, mode: "air" }, 2, 0);
    assert.equal(I.trick, 0, "a press counts once");
  }
});
test("pressed again a trick goes round twice, or is the skater's own", () => {
  const twice = (trick, build, set = {}, wait = 10) => {
    const { s, p } = game(build);
    up(p, 30);
    Object.assign(p, set);
    s.run(wait, {}, { trick });
    s.run(100, {}, { trick });
    return s.did("stunt").map((e) => e.n);
  };
  for (let id = 2; id <= STUNT.plain; id++) {
    assert.deepEqual(twice(id, { style: 1 }), [id, id + DOUBLE]);
    const one = STUNTS[id],
      two = STUNTS[id + DOUBLE];
    for (const k of ["flip", "turn", "roll"])
      assert.equal(two[k], one[k] && one[k] * 2, two.name);
    assert.ok(two.points > one.points * 2 && two.time < one.time * 2);
  }
  assert.ok(!twice(2, {}).includes(10), "not without the tier");
  assert.ok(!twice(2, { style: 1 }, {}, 30).includes(10), "too late for it");
  assert.ok(!twice(1, { style: 1 }).includes(OWN));
  assert.deepEqual(twice(1, { style: 2 }), [1, OWN]);
  assert.deepEqual(twice(1, { style: 2 }, { wallCool: 0.3 }), [1, OWN]);
  assert.deepEqual(twice(1, { style: 3 }, { wallCool: 0.3 }), [1, OWN + 4]);
});
test("every trick but the corkscrew fits into a plain hop", () => {
  for (let id = 1; id <= STUNT.plain; id++) {
    const { s, p } = game();
    s.run(70, { push: true }, { trick: id });
    assert.equal(p.mode, "ground");
    assert.equal(s.did("wipeout").length, 0, STUNTS[id].name);
    assert.equal(s.did("nailed").length, 1, STUNTS[id].name);
  }
});
test("a landing in the middle of a trick is a fall and loses the line", () => {
  const { s, p } = game();
  up(p, 1);
  s.run(1, {}, { trick: 6 });
  p.tally.line = 500;
  p.tally.mult = 4;
  s.run(30);
  assert.equal(s.did("wipeout").length, 1);
  assert.ok(p.down > 0 && p.chain === 0 && p.score === 0);
  s.run(90, { idle: true });
  assert.equal(p.down, 0);
});
test("different tricks in a row pay fuel and health, one over and over does not", () => {
  const play = (ids) => {
    const { s, p } = game();
    p.hp = 40;
    p.fuel = 0;
    up(p, 60);
    for (const id of ids) s.run(36, {}, { trick: id });
    const before = p.fuel;
    for (let i = 0; i < 200 && p.mode === "air"; i++) s.run(1);
    return { hp: p.hp, chain: p.chain, fuel: p.fuel - before, s };
  };
  const chain = play([2, 4, 3]),
    same = play([2, 2, 2]);
  assert.equal(chain.chain, 3);
  assert.ok(chain.hp > 42 && chain.fuel > same.fuel + 10);
  assert.ok(same.chain === 1 && same.hp === 40);
});
test("no health from tricks for somebody who was just hit, and a hit ends one", () => {
  const { s, p } = game();
  up(p, 20);
  s.run(1, {}, { trick: 3 });
  assert.ok(p.stunt);
  p.stun = 0.3;
  s.run(2);
  assert.equal(p.stunt, 0);
  p.sore = STUNT.hurt;
  p.hp = 50;
  p.chain = 5;
  p.owed = 2;
  p.flow = 3;
  p.stun = 0;
  for (let i = 0; i < 200 && p.mode === "air"; i++) s.run(1);
  assert.equal(p.hp, 50);
});
test("an attack or a dash breaks a trick off, without a fall", () => {
  for (const tap of ["light", "jump"]) {
    const { s, p } = game();
    up(p, 14);
    s.run(6, {}, { trick: 6 });
    s.run(3, {}, { [tap]: true });
    assert.equal(p.stunt, 0, tap);
    s.run(120);
    assert.equal(s.did("wipeout").length, 0, tap);
  }
});
test("the time to the ground is foretold", () => {
  const { s, p } = game();
  for (const [y, vy] of [
    [6, 8],
    [10, 0],
    [9, -6],
  ]) {
    Object.assign(p, { y, vy, mode: "air", vx: 0, vz: 0, stun: 0 });
    const say = airLeft(p);
    let t = 0;
    while (p.mode === "air" && t < 5) (s.run(1), (t += DT));
    assert.ok(Math.abs(t - say) < 0.1, `${t} s, not ${say}`);
  }
});
test("tricks and fuel travel in the packets", () => {
  const { s, p } = game(),
    other = game().s;
  up(p, 20);
  s.run(1, { boost: true }, { trick: 7 });
  p.fuel = 21;
  p.dry = true;
  unpack(other, pack(s));
  const q = other.player;
  assert.deepEqual([q.stunt, q.fuel, q.dry], [7, 21, true]);
  const f = new Float32Array(INTENT_SIZE),
    I = newIntent();
  writeIntent({ ...newIntent(), trick: 5 }, f);
  readIntent(I, f);
  assert.equal(I.trick, 5);
  f[INTENT_SIZE - 1] = NaN;
  readIntent(I, f);
  assert.equal(I.trick, 0);
  f[INTENT_SIZE - 1] = 900;
  readIntent(I, f);
  assert.ok(STUNTS[I.trick]);
});
test("a Trick Jam runs its time, hurts nobody and goes to the best score", () => {
  for (const m of MAPS.slice(0, 3)) {
    useMap(m.id);
    const s = new Sim(rng(3)),
      used = {};
    s.start(
      [0, 1, 2, 3].map((id) => ({ id, build: { side: CREW } })),
      false,
      true,
      new Jam(),
    );
    while (!s.over && s.time < JAM.time + JAM.last + 2) {
      s.tick(DT);
      s.drain((e) => (used[e.type] = (used[e.type] || 0) + 1));
    }
    assert.ok(s.over, m.id);
    assert.ok(!used.hit && !used.ko);
    assert.ok(used.nailed > 20, m.id + ": " + used.nailed);
    for (const a of s.team) assert.ok(a.score <= s.winner.score);
  }
  const save = Save.newSave();
  assert.ok(Save.noteJam(save, "district", 900));
  assert.ok(!Save.noteJam(save, "district", 800));
  assert.equal(Save.clean(JSON.parse(JSON.stringify(save))).jam.district, 900);
});

test("three different tricks in a row give Lift, and a wall ride uses it up", () => {
  const { s, p } = game({ moves: NONE });
  p.chain = STUNT.lift - 2;
  p.did1 = 6;
  p.owed = 0;
  const land = (trick) => {
    up(p, 6);
    s.run(1, {}, { trick });
    s.run(90);
  };
  land(3);
  assert.equal(p.lift, 0, "two are not enough");
  land(4);
  assert.equal(s.did("lift").length, 1);
  assert.ok(p.lift > STUNT.liftTime - 2);
  s.run(60 * (STUNT.liftTime + 1));
  assert.equal(p.lift, 0, "it does not wait for ever");
});
test("a high fall takes speed, a clean trick rolls it off, and a fall from a tower floors", () => {
  const fall = (y, trick) => {
    const { s, p } = game();
    up(p, y);
    p.vy = 0;
    p.vz = 12;
    if (trick) s.run(1, {}, { trick: 1 });
    for (let i = 0; i < 300 && p.mode === "air"; i++) s.run(1);
    return [Math.hypot(p.vx, p.vz), s.did("wipeout").length];
  };
  const [low] = fall(2),
    [high, down] = fall(14),
    [rolled] = fall(14, true);
  assert.ok(high < low - 2, `${high} after 14 m, ${low} after 2 m`);
  assert.ok(rolled > high + 1, `${rolled} with a trick`);
  assert.equal(down, 0, "a roof is no tower");
  assert.equal(fall(30)[1], 1, "a tower is");
  assert.equal(fall(30, true)[1], 0, "unless a trick rolls it off");
});
