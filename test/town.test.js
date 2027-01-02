// The town: sound as a place, its walls can be ridden outside of any match, and
// every hidden capsule can be reached and left.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as W from "../src/core/world.js";
import { MAPS, TOWN as MAP } from "../src/maps/index.js";
import { nodes, nodeAt, fieldTo, distanceTo } from "../src/core/nav.js";
import { AIR, POWER, TOWN } from "../src/core/config.js";
import { Sim } from "../src/core/sim.js";
import { Town, outside, SIDE } from "../src/story/town.js";
import {
  BUILDINGS,
  VENUES,
  WALKS,
  WARDS,
  PLACES,
  CAPSULES,
  DISTRICTS,
  SPIRES,
  wardAt,
  HIDEOUTS,
} from "../src/maps/town.js";
import { CREW_LIST } from "../src/story/crews.js";
import { storeys, topOf, RISE } from "../src/maps/spires.js";
import { ALL, movesOf } from "../src/progress/moves.js";
import * as Save from "../src/progress/save.js";
const { hypot, abs, max, floor, PI, atan2 } = Math,
  ROOFS = [...BUILDINGS, ...Object.values(VENUES)],
  STEP = 1 / 60;
const visit = (o) => {
  W.useMap("town");
  const s = new Sim(() => 0.5),
    t = new Town(o);
  s.start(
    [0, 1, 2, 3].map((id) => ({ id, build: { side: SIDE } })),
    false,
    false,
    t,
  );
  return [s, t, s.player];
};
const put = (p, x, y, z, yaw, speed = 0) => {
  Object.assign(p, { x, y, z, yaw, mode: "ground", vy: 0, power: POWER.max });
  p.vx = Math.sin(yaw) * speed;
  p.vz = Math.cos(yaw) * speed;
};

test("the town is no arena", () => {
  assert.ok(!MAPS.includes(MAP));
  W.useMap("town");
  assert.equal(W.map.id, "town");
  W.useMap("district");
});
test("nothing in town is buried, and there is a way everywhere and back", () => {
  const [, t] = visit(),
    s0 = W.spawns[0];
  for (const s of W.spawns)
    assert.ok(!W.collide({ ...s }, 0.3).hit, "clear start " + [s.x, s.z]);
  // A terrace of a spire: how those are climbed has a test of its own below.
  const terrace = (q) =>
    SPIRES.some((s) =>
      storeys(s).some(
        ([x0, x1, z0, z1, , top]) =>
          q.x > x0 && q.x < x1 && q.z > z0 && q.z < z1 && abs(q.y - top) < 0.01,
      ),
    );
  for (const q of [...t.places, ...t.capsules]) {
    const at = (q.id ?? "capsule " + q.i) + " at " + [q.x, q.y, q.z];
    assert.ok(!W.collide({ x: q.x, y: q.y, z: q.z }).touch, at + " in a wall");
    // The route finder rides no walls. The roofs of houses are climbed below,
    // so it may set out from those too.
    assert.ok(
      distanceTo(s0.x, s0.y, s0.z, q.x, q.y, q.z) < 700 ||
        (q.act === "hideout" && terrace(q)) ||
        ROOFS.some(([x0, x1, z0, z1, top]) => {
          const x = (x0 + x1) / 2,
            z = (z0 + z1) / 2;
          return (
            hypot(x - q.x, z - q.z) < 45 &&
            [
              [x, z],
              [x0 + 1.5, z0 + 1.5],
              [x1 - 1.5, z1 - 1.5],
              [x0 + 1.5, z1 - 1.5],
              [x1 - 1.5, z0 + 1.5],
            ].some(
              ([x, z]) =>
                abs(W.groundAt(x, z, 99) - top) < 0.01 &&
                distanceTo(x, top, z, q.x, q.y, q.z) < (q.grade > 2 ? 250 : 60),
            )
          );
        }),
      at + " reached",
    );
    assert.ok(distanceTo(q.x, q.y, q.z, s0.x, s0.y, s0.z) < 700, at + " left");
  }
  const f = fieldTo(nodeAt(s0.x, s0.y, s0.z)),
    lost = nodes.filter((n) => f[n.id] === Infinity);
  assert.equal(
    lost.length,
    0,
    "dead ends: " + lost.slice(0, 5).map((n) => [n.x, n.y, n.z]),
  );
  for (const p of W.pads) {
    let { x, y, z, vy } = p;
    y += 0.02;
    for (let k = 0; k < 480; k++) {
      vy -= (vy > 0 ? AIR.gravityUp : AIR.gravityDown) / 120;
      x += p.vx / 120;
      z += p.vz / 120;
      y += vy / 120;
      assert.ok(
        !W.collide({ x, y, z }).touch,
        "pad " + [p.x, p.z] + " hits a wall",
      );
      if (vy <= 0 && y <= W.groundAt(x, z, y + 0.3)) break;
    }
    assert.ok(hypot(x - p.tx, z - p.tz) < 1.6, "pad " + [p.x, p.z] + " lands");
  }
  for (const r of W.rails)
    for (let k = 1; k < 20; k++) {
      const f = k / 20,
        q = {
          x: r.ax + (r.bx - r.ax) * f,
          y: r.ay + (r.by - r.ay) * f,
          z: r.az + (r.bz - r.az) * f,
        };
      assert.ok(
        W.slopeTop(q.x, q.z) < q.y + 0.1 && !W.collide(q).touch,
        "rail " + [r.ax, r.az, r.bx, r.bz] + " is clear at " + [q.x, q.y, q.z],
      );
    }
});

test("people walk on free ground, and every place has a name", () => {
  W.useMap("town");
  for (const [x0, x1, z0, z1] of WALKS)
    for (let k = 0; k < 400; k++) {
      const u = (k % 100) / 100,
        [x, z] = [
          [x0 + (x1 - x0) * u, z0],
          [x1, z0 + (z1 - z0) * u],
          [x1 - (x1 - x0) * u, z1],
          [x0, z1 - (z1 - z0) * u],
        ][floor(k / 100)];
      assert.ok(
        W.groundAt(x, z, 0.3) < 0.05 && !W.collide({ x, y: 0, z }).touch,
        "somebody walks into something at " + [x, z],
      );
    }
  for (const q of [...PLACES.map((p) => p.at), ...CAPSULES])
    assert.ok(wardAt(q[0], q[1]), "a ward for " + q);
  for (const w of WARDS)
    if (!["railway", "boulevard"].includes(w.id))
      assert.ok(
        CAPSULES.filter((c) => wardAt(c[0], c[1]) === w).length >= 3,
        "something to find in " + w.name,
      );
});
test("each hall in town has a door, and leads to an arena of its own", () => {
  for (const id in VENUES) {
    const q = PLACES.find((p) => p.id === id),
      m = MAPS.find((m) => m.id === id),
      [x0, x1, z0, z1] = VENUES[id];
    assert.ok(q && q.act === "arena" && m?.ceiling, id);
    assert.ok(
      hypot(
        max(x0 - q.at[0], 0, q.at[0] - x1),
        max(z0 - q.at[1], 0, q.at[1] - z1),
      ) < 2.5,
      "the door is at the building: " + id,
    );
  }
});

// From the street at a wall with boost on: up it, over its edge, onto the roof.
const FACES = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
];
function climb(b, [nx, nz], run) {
  const [s, , p] = visit(),
    x = (b[0] + b[1]) / 2 + nx * ((b[1] - b[0]) / 2 + run),
    z = (b[2] + b[3]) / 2 + nz * ((b[3] - b[2]) / 2 + run);
  if (W.groundAt(x, z, 99) > 0.1 || W.collide({ x, y: 0, z }).touch)
    return null;
  put(p, x, 0, z, atan2(-nx, -nz), 20);
  let rode = false;
  for (let i = 0; i < 60 * 5; i++) {
    Object.assign(p.intent, {
      push: true,
      boost: true,
      aim: atan2(-nx, -nz),
      jump: i === 1,
      jumpHeld: p.mode !== "ground" || i < 9,
    });
    s.tick(STEP);
    rode ||= p.mode === "wall";
    if (rode && p.mode === "ground" && p.y > 1) break;
  }
  return { rode, y: p.y };
}
// Where the street is too narrow for a long run-up, from closer by.
const runUp = (b, f) => climb(b, f, 5) || climb(b, f, 3.5) || climb(b, f, 2);
// Goes up every side of these, or with `once` only until one leads to the roof.
// Returns how many walls were ridden.
function climbAll(roofs, once) {
  let walls = 0;
  for (const b of roofs) {
    const tries = [];
    for (const f of FACES) {
      const t = runUp(b, f);
      if (t) tries.push(t);
      if (once && t?.rode && t.y >= b[4] - 0.2) break;
    }
    assert.ok(tries.length, "a run-up to " + b);
    for (const t of tries) if (t.rode) walls++;
    assert.ok(
      tries.some((t) => t.rode),
      "a wall to ride on " + b,
    );
    const top = max(...tries.map((t) => t.y));
    assert.ok(top >= b[4] - 0.2, `the roof of ${b} at ${b[4]}, got to ${top}`);
  }
  return walls;
}
const NEW = new Set(DISTRICTS.flatMap((d) => d.buildings));
test("every building of the old wards can be climbed by riding its walls, with no fight on", () => {
  const walls = climbAll(ROOFS.filter((b) => !NEW.has(b)));
  assert.ok(walls > 40, walls + " walls ridden");
});
for (const d of DISTRICTS)
  test(`every building of ${d.name} can be climbed`, () => {
    climbAll(d.buildings, true);
  });
// From each terrace of a spire to the next, at the corner where it goes up: how
// many of them a skater gets up, jumping at the wall again and again.
function terraces(spire, can, lift) {
  const all = storeys(spire);
  let below = spire.from ? [...spire.at, 0, spire.from] : all.shift(),
    up = 0;
  for (const [k, r] of all.entries()) {
    const s = (spire.side + k) % 4,
      [dx, dz] = [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ][s], // out of the wall
      // Along the strip, to the corner that the next one leads off from.
      [ex, ez] = [dz, -dx],
      mid = spire.deep / 2,
      edge = (lo, hi, d) => (d > 0 ? hi : lo),
      // The corner of the strip, half a strip in from its end.
      x = dx
        ? edge(r[0], r[1], dx) + dx * (spire.deep - 0.8)
        : edge(r[0], r[1], ex) - ex * mid,
      z = dz
        ? edge(r[2], r[3], dz) + dz * (spire.deep - 0.8)
        : edge(r[2], r[3], ez) - ez * mid,
      [sim, , p] = visit();
    put(p, x, below[5], z, atan2(-dx, -dz), 9);
    assert.ok(abs(W.groundAt(x, z, 99) - below[5]) < 0.01, "a free strip");
    p.can = can;
    p.lift = lift;
    let got = false;
    for (let i = 0; i < 60 * 4 && !got; i++) {
      Object.assign(p.intent, {
        push: true,
        boost: true,
        aim: atan2(-dx, -dz),
        jump: i % 70 === 1,
        jumpHeld: i % 70 < 66,
      });
      sim.tick(STEP);
      got = p.mode === "ground" && p.y > below[5] + RISE - 0.3;
    }
    if (got) up++;
    below = r;
  }
  return [up, all.length];
}
test("the spires are climbed on Lift by whoever begins, on fuel by who has the moves, and not without", () => {
  const few = movesOf(Save.newSave());
  for (const s of SPIRES) {
    const [lifted, n] = terraces(s, few, 9);
    assert.equal(lifted, n, s.id + " on Lift");
    assert.equal(terraces(s, ALL, 0)[0], n, s.id + " with all moves");
    assert.equal(terraces(s, few, 0)[0], 0, s.id + " with neither");
    const [x, z, y] = topOf(s);
    assert.ok(y > 40, s.id + " is a skyscraper");
    assert.ok(CAPSULES.some((c) => c[2] === 3 && c[0] === x && c[1] === z));
  }
});
test("three different tricks in hops along a terrace are worth Lift", () => {
  const [s, , p] = visit(),
    [x0, x1, z0, z1] = SPIRES[0].at;
  p.can = movesOf(Save.newSave());
  let lift = 0,
    trick = 0;
  put(p, x0 + 3, SPIRES[0].from, z1 - 2.2, PI / 2, 8);
  for (let i = 0; i < 60 * 6 && !lift; i++) {
    const turn = p.x > x1 - 7 ? -1 : p.x < x0 + 7 ? 1 : 0;
    if (turn && p.mode === "ground") p.yaw = (turn * PI) / 2;
    Object.assign(p.intent, {
      push: true,
      aim: p.yaw > 0 ? PI / 2 : -PI / 2,
      trick: 0,
    });
    if (p.mode === "ground" && i > 5 && !p.stuntBuf)
      p.intent.trick = (trick++ % 3) + 2;
    s.tick(STEP);
    s.drain((e) => e.type === "lift" && e.a === p && (lift = i));
  }
  assert.ok(lift > 0, "after " + trick + " tricks at y " + p.y + " z " + z0);
});
test("what lies on a spire is found nowhere else", () => {
  const rare = CAPSULES.flatMap((c, i) => (c[2] === 3 ? [i] : []));
  assert.equal(rare.length, TOWN.rare.length);
  const save = Save.newSave();
  for (const i of rare) {
    const [kind, id] = Save.rareOf(i).split(":"),
      g = Save.openCapsule(save, i);
    assert.equal(g.volts, TOWN.volts[3]);
    if (kind === "part") assert.ok(g.part === id && save.parts[id], id);
    else {
      assert.ok(g.look && save.cosmetics.includes(g.look));
      assert.ok(!Save.buyCosmetic(Save.newSave(), kind, id), "not for sale");
    }
  }
  assert.ok(Save.clean(save).cosmetics.includes("trail:aurora"));
});
test("a ride along a wall and a kick across the alley work in town", () => {
  const [s, , p] = visit(),
    seen = new Set();
  // The alley between 21 and 25, across it more than along it.
  put(p, 23, 0, 11, PI * 0.25, 9);
  let kicks = 0;
  let high = 0;
  for (let i = 0; i < 110; i++) {
    const wall = p.mode === "wall";
    Object.assign(p.intent, {
      push: true,
      aim: wall ? atan2(p.wnx, 0.5) : atan2(kicks % 2 ? -1 : 1, 0.6),
      jump: i === 1 || (wall && p.wallAge > 0.25),
      jumpHeld: !wall,
    });
    s.tick(STEP);
    high = max(high, p.y);
    s.drain((e) => {
      if (e.a !== p) return;
      seen.add(e.type);
      if (e.type === "kick") kicks++;
    });
  }
  assert.ok(high > 6, "up to " + high);
  assert.ok(seen.has("wall") && kicks >= 2, "kicks: " + kicks);
});
test("nobody can be hurt in town, and power comes back", () => {
  const [s, , p] = visit(),
    b = s.team[1];
  put(p, b.x, b.y, b.z - 1.4, 0);
  p.power = 0;
  for (let i = 0; i < 240; i++) {
    p.intent.light = i % 20 === 0;
    p.intent.heavy = i % 50 === 0;
    s.tick(STEP);
  }
  assert.ok(s.team.every((a) => a.hp === a.maxHp));
  assert.ok(p.power > 30 && !s.over);
});
test("the button at a door opens it, and throws a weapon elsewhere", () => {
  const [s, t, p] = visit();
  for (const q of PLACES) {
    put(p, ...[q.at[0], 0, q.at[1]], 0);
    p.intent.gear = false;
    s.tick(STEP);
    assert.equal(t.near?.id, q.id);
    p.intent.gear = true;
    s.tick(STEP);
    assert.equal(t.opened?.id, q.id);
    assert.equal(p.intent.gear, false);
    t.opened = null;
  }
  put(p, 0, 0, 0, 0);
  p.intent.gear = false;
  s.tick(STEP);
  p.intent.gear = true;
  s.tick(STEP);
  assert.equal(t.near, null);
  assert.equal(t.opened, null);
});
test("one comes back out of a door on free ground", () => {
  W.useMap("town");
  for (const q of PLACES) {
    const at = outside(q.id);
    assert.ok(!W.collide({ ...at }, 0.2).hit, q.id);
    assert.ok(W.groundAt(at.x, at.z, 99) < 0.2, q.id);
  }
});
test("the friend on his rounds gets round the whole town", () => {
  const [s, t, p] = visit();
  put(p, 0, 0, -14, 0);
  const legs = new Set();
  for (let i = 0; i < 60 * 90; i++) {
    p.intent.idle = true;
    s.tick(STEP);
    s.events.length = 0;
    legs.add(t.leg);
  }
  assert.ok(legs.size >= 10, "legs: " + legs.size);
});
test("a capsule opens once, pays, and is remembered", () => {
  const [s, t, p] = visit(),
    save = Save.newSave(),
    c = t.capsules[3];
  put(p, c.x, c.y, c.z, 0);
  let got = 0;
  for (let i = 0; i < 5; i++) {
    s.tick(STEP);
    s.drain((e) => e.type === "capsule" && got++);
  }
  assert.equal(got, 1);
  const before = save.volts;
  assert.equal(Save.openCapsule(save, 3).volts, TOWN.volts[c.grade]);
  assert.equal(Save.openCapsule(save, 3), null);
  assert.equal(save.volts, before + TOWN.volts[c.grade]);
  let last;
  for (let i = 0; i < CAPSULES.length; i++)
    last = Save.openCapsule(save, i) || last;
  assert.ok(last.all && save.cosmetics.includes(TOWN.all.cosmetic));
  for (const i in TOWN.parts) assert.ok(save.parts[TOWN.parts[i]], "part " + i);
  const back = Save.clean(JSON.parse(JSON.stringify(save)));
  assert.deepEqual(back.town, {
    ...save.town,
    found: [...save.town.found].sort((a, b) => a - b),
  });
  assert.deepEqual(
    Save.clean({ town: { seen: "x", found: [1, 1, -4, 999, "2", null] } }).town,
    { seen: 0, found: [1] },
  );
});

test("auto-skate rides to the next chapter from every door, and stops there", () => {
  const gates = PLACES.filter((q) => q.act === "arena" && !q.venue);
  let rides = 0;
  for (const g of gates)
    for (const from of PLACES) {
      if (from === g) continue;
      const [s, t, p] = visit({
        at: outside(from.id),
        story: { gate: g.id, name: "Next" },
      });
      p.intent.rest = true;
      p.intent.auto = true;
      let why = "";
      for (let k = 0; k < 60 * 60 && !why; k++) {
        s.tick(1 / 60);
        p.intent.auto = false;
        s.drain((e) => {
          if (e.type === "auto" && e.data !== "on") why = e.data;
        });
      }
      for (let k = 0; k < 60; k++) s.tick(1 / 60);
      const what = `${from.id} to ${g.id}`;
      assert.equal(why, "there", what);
      assert.equal(t.near?.id, "chapter", what);
      rides++;
    }
  assert.ok(rides > 100, `${rides} rides`);
});
test("a boss of the upper tiers waits on a roof, and auto-skate leads to its foot", () => {
  for (const [id, [x, z, y, fx, fz]] of Object.entries(HIDEOUTS)) {
    const [s, t, p] = visit({
      at: outside("dojo"),
      story: { gate: id, name: "Boss", boss: true },
    });
    const q = t.places.find((q) => q.id === "chapter");
    assert.deepEqual([q.x, q.y, q.z], [x, y, z], id);
    assert.ok(!t.places.some((q) => q.id === "hide-" + id), "one sign there");
    p.intent.rest = p.intent.auto = true;
    let why = "";
    for (let k = 0; k < 60 * 60 && !why; k++) {
      s.tick(1 / 60);
      p.intent.auto = false;
      s.drain((e) => e.type === "auto" && e.data !== "on" && (why = e.data));
    }
    assert.equal(why, "there", id);
    assert.ok(hypot(p.x - fx, p.z - fz) < 7 && p.y < 0.5, id);
  }
});
test("one of each crew is out, on free ground, until all three are beaten", () => {
  for (const k of CREW_LIST)
    for (const n of [0, 1, 2]) {
      const [s, t, p] = visit({ out: { [k.id]: n } }),
        q = t.places.find((q) => q.act === "gang");
      assert.ok(q.name.startsWith(k.gang[n][1]) && q.foe && q.y < 0.3, q.name);
      assert.ok(!W.collide({ x: q.x, y: q.y, z: q.z }, 0.5).hit, q.name);
      put(p, q.x, q.y, q.z + 1, 0);
      s.tick(STEP);
      assert.equal(t.near.id, q.id, "nothing else answers there");
    }
});
