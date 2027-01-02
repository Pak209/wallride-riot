// Ramp, decoy and clamp: charged by tricks, seen by all, and never any damage.
import test from "node:test";
import assert from "node:assert/strict";
import { Sim } from "../src/core/sim.js";
import { useMap, rails, spawns } from "../src/core/world.js";
import { GADGETS, canPlace, lifeOf } from "../src/items/gadgets.js";
import { GADGET } from "../src/core/config.js";
import { addFlow } from "../src/movement/skate.js";
import { MOVES } from "../src/combat/moves.js";
import { Input } from "../src/core/input.js";
import { pack, unpack } from "../src/net/wire.js";
import * as S from "../src/progress/save.js";

const DT = 1 / 60,
  seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
function match(tool, count = 2) {
  useMap("district");
  const s = new Sim(seeded(7)),
    events = [];
  s.start(
    Array.from({ length: count }, (_, id) => ({ id, build: { gadget: tool } })),
    false,
  );
  // Nobody but those the test moves.
  for (const a of s.team) ((a.bot = false), (a.vx = a.vz = a.speed = 0));
  const run = (n, each) => {
    for (let i = 0; i < n; i++) {
      each?.(i);
      s.tick(DT);
      for (const a of s.team) a.intent.gadget = false;
      s.drain((e) => events.push({ ...e }));
    }
  };
  return { s, events, run, a: s.team[0], b: s.team[1] };
}
const full = (a) => ((a.kit = GADGET.full), (a.intent.gadget = true));

test("tricks charge it, the same one again less, and waiting does nothing", () => {
  const { s, run, a, events } = match(2);
  run(120);
  assert.equal(a.kit, 0);
  addFlow(a, s, "Grind");
  const one = a.kit;
  addFlow(a, s, "Grind");
  assert.ok(one > 0 && a.kit - one < one);
  a.intent.gadget = true;
  run(1);
  assert.ok(!s.traps[0].live, "not before it is full");
  for (const t of ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"])
    addFlow(a, s, t);
  assert.equal(a.kit, GADGET.full);
  run(1);
  assert.equal(events.filter((e) => e.type === "charged").length, 1);
});
test("a ramp throws its owner and a rival, and goes after its time", () => {
  const { s, run, a, b, events } = match(1);
  full(a);
  run(1);
  const t = s.traps[0];
  assert.ok(t.live && a.kit < GADGET.full);
  for (const c of [a, b]) {
    const hp = c.hp;
    Object.assign(c, { x: t.x, y: t.y, z: t.z, vx: 0, vz: 10, mode: "ground" });
    c.speed = 10;
    run(1);
    assert.equal(c.mode, "air");
    let top = 0;
    run(50, () => (top = Math.max(top, c.y - t.y)));
    assert.ok(top > 2.5 && top < 6, "high: " + top);
    assert.equal(c.hp, hp);
    Object.assign(c, { x: t.x + 12, vx: 0, vz: 0 });
  }
  assert.equal(events.filter((e) => e.type === "ramp").length, 2);
  run(Math.ceil(lifeOf(t) / DT));
  assert.ok(!t.live);
});
test("a ramp does not open in the outer wall", () => {
  const { a } = match(1);
  Object.assign(a, { x: -66.5, z: 0, y: 0, yaw: -Math.PI / 2, mx: 0, mz: 0 });
  a.kit = GADGET.full;
  assert.ok(!canPlace(a));
  a.yaw = Math.PI / 2;
  a.x = a.z = 0;
  assert.ok(canPlace(a));
});
test("a clamp takes a rival off the rail once, unhurt, and not its owner", () => {
  const { s, run, a, b, events } = match(3);
  const r = rails.find((q) => q.len > 14),
    on = (c, at) =>
      Object.assign(c, {
        x: r.ax + r.dx * at,
        y: r.ay + r.dy * at,
        z: r.az + r.dz * at,
        mode: "grind",
        rail: r,
        railId: r.id,
        rs: at,
        rv: 14,
      });
  on(a, 7);
  full(a);
  run(1);
  const t = s.traps[0];
  assert.ok(t.live && t.rail === r.id);
  on(a, 3);
  run(30);
  assert.ok(t.live, "it lets its owner by");
  const hp = b.hp;
  on(b, 3);
  run(30);
  assert.ok(!t.live);
  assert.ok(events.some((e) => e.type === "clamped" && e.b === b));
  assert.equal(b.hp, hp);
  assert.notEqual(b.mode, "grind");
});
test("no rail near: it stays charged and says so", () => {
  const { s, run, a, events } = match(3);
  const far = { x: 0, z: 0, d: 0 };
  for (let x = -60; x <= 60; x += 2)
    for (let z = -60; z <= 60; z += 2) {
      Object.assign(a, { x, z, y: 30 });
      const d = canPlace({ ...a, kit: GADGET.full }) ? 0 : 1;
      if (d > far.d) Object.assign(far, { x, z, d });
    }
  Object.assign(a, { x: far.x, z: far.z, y: 30 });
  full(a);
  run(1);
  assert.equal(a.kit, GADGET.full);
  assert.ok(!s.traps[0].live);
  assert.ok(events.some((e) => e.type === "noGadget"));
});
test("a decoy skates on, breaks a lock, stays in the arena and dies of a blow", () => {
  const { s, run, a, b, events } = match(2);
  b.lock = a;
  a.vz = 14;
  full(a);
  run(1);
  const t = s.traps[0],
    from = [t.x, t.z];
  assert.ok(t.live && !b.lock);
  run(200, () => {
    assert.ok([t.x, t.y, t.z, t.yaw].every(Number.isFinite));
    assert.ok(Math.abs(t.x) <= 68.01 && Math.abs(t.z) <= 68.01);
  });
  assert.ok(Math.hypot(t.x - from[0], t.z - from[1]) > 5, "it went on");
  Object.assign(b, { x: t.x, y: t.y, z: t.z, move: MOVES.light1 });
  b.mt = b.move.w;
  run(1);
  assert.ok(!t.live);
  assert.ok(events.some((e) => e.type === "fooled" && e.a === a));
});
test("bots fall for it, and use their own", () => {
  const { s, run, a, b } = match(2);
  b.bot = true;
  b.brain.target = a;
  Object.assign(b, { x: a.x + 6, y: a.y, z: a.z });
  s.random = () => 0.5;
  full(a);
  run(1);
  assert.equal(b.brain.fool, 1);
  const t = s.traps[0];
  run(600);
  assert.ok(!t.live && !b.brain.fool);
  // A whole match of bots sets some down.
  const used = [0, 0, 0, 0];
  for (let m = 0; m < 6; m++) {
    useMap("district");
    const q = new Sim(seeded(m + 1));
    q.start(
      [0, 1, 2, 3].map((id) => ({ id, build: { gadget: 1 + (id % 3) } })),
      false,
      true,
    );
    while (!q.over && q.time < 200) {
      q.tick(DT);
      q.drain((e) => e.type === "gadget" && used[e.n]++);
    }
  }
  assert.ok(used[1] && used[2] && used[3], used.join());
});
test("Swap swaps when there is something to swap, and sets down otherwise", () => {
  const i = new Input(),
    { a } = match(1),
    I = a.intent;
  i.down("KeyV");
  a.near = null;
  i.read(I, a, 0, 0);
  assert.ok(I.gadget);
  i.up("KeyV");
  i.down("KeyV");
  a.near = {};
  i.read(I, a, 0, 0);
  assert.ok(!I.gadget && I.swap);
});
test("they travel over the wire, and a round clears them", () => {
  const { s, run, a } = match(2);
  full(a);
  run(5);
  const other = match(2);
  unpack(other.s, pack(s));
  for (const k of ["kind", "x", "z", "yaw", "age", "v"])
    assert.ok(Math.abs(other.s.traps[0][k] - s.traps[0][k]) < 1e-4, k);
  assert.ok(other.s.traps[0].live);
  s.place(a, spawns[0], 0, false);
  assert.ok(!s.traps[0].live);
});
test("the choice is kept, and nonsense is not", () => {
  const s = S.newSave();
  assert.ok(S.wear(s, 1, "gadget", "clamp"));
  assert.ok(!S.wear(s, 1, "gadget", "bomb"));
  const q = JSON.parse(JSON.stringify(s));
  q.avatars[0].gadget = "constructor";
  const c = S.clean(q);
  assert.equal(c.avatars[1].gadget, "clamp");
  assert.equal(c.avatars[0].gadget, "ramp");
  assert.equal(S.buildFor(c, 1).gadget, 3);
  assert.equal(GADGETS.length, 4);
});
test("none where nobody fights", () => {
  useMap("district");
  const s = new Sim(seeded(1));
  s.start([{ id: 0, build: { gadget: 1 } }], true);
  assert.equal(s.player.tool, 0);
});
