// Headless gameplay checks. Run with: node --test test/
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, newIntent } from "../src/core/sim.js";
import { MOVE, RAIL } from "../src/core/config.js";
import { JOINTS, targetPose, stateOf } from "../src/animation/poses.js";
import { FALLBACK } from "../src/animation/gltf.js";
import { hit } from "../src/combat/combat.js";
import { rampPop } from "../src/movement/skate.js";
import { MOVES } from "../src/combat/moves.js";
import { told, lands, open } from "../src/combat/tell.js";
import {
  boxes,
  clearance,
  pads,
  tags,
  gates,
  loot,
} from "../src/core/world.js";
import { useMap, LIMIT, HEAD, wedges, groundAt } from "../src/core/world.js";
import { floorAt, heightOn, rails } from "../src/core/world.js";
import { distanceTo } from "../src/core/nav.js";
import { weaponTick } from "../src/weapons/weapons.js";
import {
  WEAPON,
  equip,
  take,
  useItem,
  newSlot,
  sync,
  roll,
} from "../src/items/bag.js";
import { combine } from "../src/progress/mods.js";
import { grade, placeOf } from "../src/core/score.js";
import { SCORE, TIERS } from "../src/core/config.js";
const DT = 1 / 60;
function rng(seed) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
}
function game({
  training = true,
  id = 0,
  at,
  yaw = 0,
  speed = 0,
  foe,
  map = "district", // other tests may have left another arena
} = {}) {
  useMap(map);
  const s = new Sim(rng(7));
  const ids = [id, ...[0, 1, 2, 3].filter((i) => i !== id)];
  s.start(
    ids.map((i) => ({ id: i })),
    training,
  );
  s.log = [];
  const p = s.player,
    e = s.team[1];
  if (at) [p.x, p.z, p.y = 0] = at;
  p.yaw = yaw;
  p.speed = speed;
  p.vx = Math.sin(yaw) * speed;
  p.vz = Math.cos(yaw) * speed;
  if (foe) [e.x, e.z] = foe;
  // Runs n ticks. `held` stays on, `tap` fires on the first tick only.
  s.run = (n, held = {}, tap = {}) => {
    for (let i = 0; i < n; i++) {
      Object.assign(p.intent, newIntent(), held, i ? {} : tap);
      s.tick(DT);
      s.drain((ev) =>
        s.log.push(ev.type + (ev.type === "trick" ? ":" + ev.data : "")),
      );
    }
  };
  return { s, p, e };
}
const give = (p, kind, tier = 0, i = 1) => {
  p.bag[i] = newSlot(p, kind, tier);
  if (i < 3) p.hand = i;
  sync(p);
};
const flat = (a) => Math.hypot(a.vx, a.vz);

test("acceleration is snappy and braking stops within half a second or so", () => {
  const { s, p } = game({ at: [6, -27] });
  s.run(33, { push: true });
  assert.ok(flat(p) > 14, "got " + flat(p));
  s.run(36, { brake: true });
  assert.ok(flat(p) < 1.2, "got " + flat(p));
});
test("a hard carve redirects momentum instead of deleting it", () => {
  const { s, p } = game({ at: [6, -20], speed: 16 });
  s.run(36, { push: true, steer: 1 });
  assert.ok(Math.abs(p.yaw) > 1.4, "turned " + p.yaw);
  assert.ok(flat(p) > 13.5, "kept " + flat(p));
});
test("powerslide drifts, then release bursts past cruise speed", () => {
  const { s, p } = game({ at: [-6, -20], speed: 18 });
  s.run(28, { push: true, brake: true, steer: 1 });
  assert.ok(p.sliding);
  const drift = Math.abs(
    Math.atan2(
      Math.sin(p.yaw - Math.atan2(p.vx, p.vz)),
      Math.cos(p.yaw - Math.atan2(p.vx, p.vz)),
    ),
  );
  assert.ok(drift > 0.35, "drift angle " + drift);
  s.run(2, { push: true });
  assert.ok(s.log.includes("burst"));
  assert.ok(flat(p) > 19, "exit " + flat(p));
});
test("quick reverse flips direction and keeps speed", () => {
  const { s, p } = game({ at: [6, 0], speed: 16 });
  s.run(3, { push: true }, { reverse: true });
  assert.ok(p.vz < -13, "vz " + p.vz);
});
test("jump height is variable, with buffering and coyote time", () => {
  const peak = (hold) => {
    const { s, p } = game({ at: [6, -20], speed: 10 });
    let top = 0;
    for (let i = 0; i < 50; i++) {
      s.run(1, { jumpHeld: i < hold }, { jump: i === 0 });
      top = Math.max(top, p.y);
    }
    return top;
  };
  assert.ok(
    peak(40) > 1.6 && peak(3) < peak(40) * 0.6,
    peak(3) + " vs " + peak(40),
  );
  const { s, p } = game({ at: [6, -20], speed: 10 });
  p.mode = "air";
  p.y = 0.12;
  p.vy = -3;
  p.dashes = 0;
  s.run(6, { jumpHeld: true }, { jump: true });
  assert.ok(p.vy > 3, "buffered jump fires on landing");
  const c = game({ at: [6, -20], speed: 10 });
  c.p.mode = "air";
  c.p.y = 1;
  c.p.vy = -0.5;
  c.p.coyote = 0.08;
  c.s.run(1, { jumpHeld: true }, { jump: true });
  assert.ok(c.p.vy > 7, "coyote jump");
});
test("air dash adds to momentum and Juno has two", () => {
  const { s, p } = game({ id: 2, at: [6, -25], speed: 16 });
  s.run(8, { jumpHeld: true }, { jump: true });
  const v = flat(p);
  s.run(2, {}, { jump: true });
  assert.ok(flat(p) > v + 6);
  s.run(8);
  s.run(1, {}, { jump: true });
  assert.equal(p.dashes, 0);
  assert.equal(s.log.filter((x) => x === "dash").length, 2);
});
test("ramp launches carry speed into the air", () => {
  const { s, p } = game({ at: [25, -13], speed: 18 });
  let top = 0;
  for (let i = 0; i < 60; i++)
    (s.run(1, { boost: true }), (top = Math.max(top, p.y)));
  assert.ok(s.log.includes("trick:Ramp air"));
  assert.ok(top > 2.6, "top " + top);
});
test("the low side of a ramp is a step to roll over, not a launch", () => {
  let rode = 0;
  for (const map of ["district", "drain", "shrine", "harbor"]) {
    useMap(map);
    for (let n = 0; n < wedges.length; n++) {
      const w = wedges[n];
      const x = w.axis === "x";
      // Straight across, where the ramp is between a hand and a knee high.
      for (const f of [0.08, 0.2, 0.3])
        for (const dir of [1, -1])
          for (const speed of [15, 30]) {
            const t = (f * 2 - 1) * w.s,
              at = x
                ? [w.x + t * w.hx, w.z - dir * (w.hz + 2.5)]
                : [w.x - dir * (w.hx + 2.5), w.z + t * w.hz];
            const far = x
              ? [at[0], w.z + dir * (w.hz + 2.5)]
              : [w.x + dir * (w.hx + 2.5), at[1]];
            // Open, level street on both sides only.
            if (groundAt(...at, 99) > 0.05 || groundAt(...far, 99) > 0.05)
              continue;
            const yaw = x ? (dir > 0 ? 0 : Math.PI) : (dir * Math.PI) / 2,
              g = game({ map, at, yaw, speed }),
              p = g.p;
            let up = 0,
              on = false;
            for (let i = 0; i < 24 && !g.s.log.includes("pad"); i++) {
              const was = p.mode;
              g.s.run(1, { push: true, aim: p.yaw });
              on ||=
                p.mode === "ground" && floorAt(p.x, p.z, p.y) === wedges[n];
              if (was === "ground" && p.mode === "air") up = Math.max(up, p.vy);
            }
            if (on) rode++;
            if (g.s.log.includes("pad")) continue;
            assert.ok(up < 3, `${map} ramp ${w.id} at ${at}: thrown at ${up}`);
            assert.ok(!g.s.log.includes("trick:Ramp air"), map + " " + w.id);
          }
    }
  }
  assert.ok(rode > 200, "rolled over a ramp's edge " + rode + " times");
  useMap("district");
});
test("a ramp throws as hard as it is steep, whenever the top is reached", () => {
  // Run-ups begun 1 cm further back each time, on every shape of ramp: onto a
  // deck, over a free end, and up one side of a hump and down the other.
  for (const [map, top, speeds] of [
    ["district", 5.4, [12, 15.5, 19, 23]],
    ["district", 2, [15.5]],
    ["harbor", 1.5, [15.5]],
  ]) {
    useMap(map);
    const w = wedges.findLast((r) => r.top === top && r.s > 0),
      len = 2 * (w.axis === "x" ? w.hx : w.hz),
      yaw = w.axis === "x" ? (w.s * Math.PI) / 2 : w.s > 0 ? 0 : Math.PI;
    for (const speed of speeds)
      for (let n = 0; n < 60; n++) {
        const back = len / 2 + 3 + n * 0.01,
          at =
            w.axis === "x" ? [w.x - w.s * back, w.z] : [w.x, w.z - w.s * back],
          { s, p } = game({ at, yaw, speed, map });
        let up = 0,
          v = 0;
        for (let i = 0; i < 90 && !up; i++) {
          const was = p.mode;
          v = flat(p);
          s.run(1, { push: true, boost: speed > 20, aim: yaw });
          if (was === "ground" && p.mode === "air") up = p.vy;
        }
        const ratio = up / ((w.top / len) * v * rampPop(v));
        assert.ok(
          Math.abs(ratio - 1) < 0.02,
          [map, top, speed, n, ratio].join(" "),
        );
      }
  }
  useMap("district");
});
// Holds forward up one ramp from many run-ups, with every skater, and calls
// `seen` with the skater on each tick after the launch until it says stop.
function rideRamp(map, at, yaw, boost, seen) {
  for (let id = 0; id < 4; id++)
    for (let k = 0; k < 24; k++) {
      const back = k * 0.05,
        x = at[0] - Math.sin(yaw) * back,
        z = at[1] - Math.cos(yaw) * back,
        { s, p } = game({ at: [x, z], yaw, speed: k % 2 ? 15 : 0, id, map });
      let up = false,
        done = false;
      for (let i = 0; i < 400 && !done; i++) {
        s.run(1, { push: true, boost, aim: yaw });
        up ||= p.mode === "air" && p.vy > 5;
        if (up) done = seen(p, id + "/" + k);
      }
      assert.ok(done, map + " run-up " + id + "/" + k + " got nowhere");
    }
  useMap("district");
}
test("push speed up the harbor's ship ramp always reaches the second freighter", () => {
  for (const x of [7, 9, 11])
    rideRamp("harbor", [x, 17], 0, false, (p, run) => {
      if (p.mode !== "ground") return false;
      assert.ok(p.z > 51 && p.y >= 4.3, `${run} landed at z ${p.z} y ${p.y}`);
      return true;
    });
});
test("push speed off the shrine's gatehouse lands short of the great torii", () => {
  for (const x of [-10, -8.5, -7])
    rideRamp("shrine", [x, -13], Math.PI, false, (p, run) => {
      assert.notEqual(p.mode, "wall", run + " met a wall");
      if (p.mode !== "ground") return false;
      assert.ok(p.z > -50.4 && p.y < 0.1, `${run} landed at ${p.z} ${p.y}`);
      return true;
    });
});
test("nobody meets the signal gantry on the line over the train", () => {
  for (const [at, yaw] of [
    [[52.5, -50.4], 0],
    [[52.5, 0], Math.PI],
  ])
    for (const boost of [false, true])
      rideRamp("district", at, yaw, boost, (p, run) => {
        const over = Math.abs(p.z + 27.8) < 1.1;
        if (p.mode === "wall")
          assert.notEqual(p.wallBox && p.wallBox.kind, "gantry", run);
        if (over) assert.ok(p.y < 13 - HEAD, `${run} at y ${p.y}`);
        return yaw ? p.z < -30 : p.z > -26;
      });
});
test("a faster skater is never thrown lower by the same ramp", () => {
  let last = 0;
  for (let v = 4; v <= MOVE.maxSpeed; v += 0.25) {
    assert.ok(v * rampPop(v) > last, "at " + v + " m/s");
    last = v * rampPop(v);
  }
});
test("the surface underfoot is the ground everything else stands on", () => {
  const r = rng(11);
  for (const map of ["district", "drain", "shrine", "harbor"]) {
    useMap(map);
    for (let i = 0; i < 6000; i++) {
      const x = (r() * 2 - 1) * LIMIT,
        z = (r() * 2 - 1) * LIMIT,
        y = [0.1, 0.5, 1.2, 3, 6, 9, 15, 30][i % 8];
      assert.equal(heightOn(floorAt(x, z, y), x, z), groundAt(x, z, y));
    }
  }
  useMap("district");
});
test("held jump rides a wall and release launches off it", () => {
  const { s, p } = game({ at: [LIMIT - 0.5, -10], speed: 14 });
  s.run(14, { jumpHeld: true }, { jump: true });
  assert.equal(p.mode, "wall");
  s.run(1);
  assert.equal(p.mode, "air");
  assert.ok(p.vx < -6 && p.vz > 10 && p.vy > 5);
});
test("airborne contact attaches by itself; head-on speed becomes climb", () => {
  const { s, p } = game({ at: [LIMIT - 4, -20], yaw: Math.PI / 2, speed: 18 });
  s.run(40, { push: true, jumpHeld: false }, { jump: true, jumpHeld: true });
  assert.ok(s.log.includes("wall"));
  const g = game({ at: [LIMIT - 4, -20], yaw: Math.PI / 2, speed: 22 });
  let top = 0;
  for (let i = 0; i < 50; i++)
    (g.s.run(1, { boost: true, push: true }), (top = Math.max(top, g.p.y)));
  assert.ok(top > 4.5, "boost climb " + top);
});
test("a deck overhead ends a straight climb at once", () => {
  // Boosting into the pillar under the expressway.
  for (let id = 0; id < 4; id++) {
    const { s, p } = game({ at: [-54.5, 12], id });
    let grabbed = false,
      still = 0,
      most = 0;
    for (let i = 0; i < 150; i++) {
      const { x, y, z } = p;
      s.run(1, { push: true, boost: true, aim: 0 });
      grabbed ||= p.mode === "wall";
      still =
        p.mode === "wall" && Math.hypot(p.x - x, p.y - y, p.z - z) < 0.02
          ? still + 1
          : 0;
      most = Math.max(most, still);
    }
    assert.ok(grabbed, "met the pillar");
    assert.ok(most <= 12, "skater " + id + " hung for " + most + " ticks");
  }
});
test("a vault onto a roof close under a deck is not a ramp", () => {
  let vaults = 0;
  for (let k = 0; k < 8; k++) {
    const at = [24 + k * 0.5, -60.1, 4],
      { s, p } = game({ at, yaw: 0.05, speed: 18, id: 1, map: "drain" });
    for (let i = 0; i < 40; i++) {
      s.run(1, { push: true, boost: true, aim: 0.05 });
      if (p.z > -51.5) break;
    }
    if (!s.log.includes("trick:Vault")) continue;
    vaults++;
    assert.ok(!s.log.includes("trick:Ramp air"), s.log.join(" "));
  }
  assert.ok(vaults, "none vaulted");
  useMap("district");
});
test("walls chain: kick from a slab to the perimeter without landing", () => {
  const { s, p } = game({ at: [32, -11], speed: 18 });
  p.y = 1;
  p.mode = "air";
  p.vy = 4;
  p.vx = -4;
  p.yaw = -0.22;
  let kicks = 0,
    landed = false,
    chained = 0;
  for (let i = 0; i < 110 && !landed; i++) {
    const kick = p.mode === "wall" && p.wallAge > 0.16;
    s.run(1, { push: true }, { jump: kick });
    if (kick) kicks++;
    chained = Math.max(chained, p.airWalls);
    landed = p.mode === "ground";
  }
  assert.ok(
    chained >= 2,
    "walls in one airtime " + chained + " kicks " + kicks,
  );
});
test("street rail grinds, keeps speed and transfers to a new line", () => {
  const { s, p } = game({ at: [10, -8], speed: 15 });
  s.run(3, { push: true });
  assert.equal(p.mode, "grind");
  s.run(20, { push: true });
  assert.ok(p.speed >= 14);
  s.run(2, { steer: 1, jumpHeld: true }, { jump: true });
  assert.equal(p.mode, "air");
  assert.ok(p.vx > 5 && p.vz > 10);
});
test("rails link by how far apart their ends are, not by the skater's speed", () => {
  // Rail ends that lie side by side, a little further apart than a link.
  for (const map of ["district", "drain", "shrine", "harbor"]) {
    useMap(map);
    let tried = 0;
    for (let i = 0; i < rails.length; i++)
      for (const far of [0, 1]) {
        const r = rails[i],
          e = far ? [r.bx, r.by, r.bz] : [r.ax, r.ay, r.az],
          near = rails.some(
            (n) =>
              n !== r &&
              [
                [n.ax, n.ay, n.az],
                [n.bx, n.by, n.bz],
              ].some((q) => {
                const d = Math.hypot(q[0] - e[0], q[1] - e[1], q[2] - e[2]);
                return d >= RAIL.link && d < RAIL.link + 0.7;
              }),
          );
        if (!near) continue;
        // Ride off that end flat out: the next tick lands well past it.
        const g = game({ map }),
          p = g.p,
          v = 34 * (far ? 1 : -1),
          on = rails[i];
        Object.assign(p, { mode: "grind", rail: on, railId: on.id, rv: v });
        p.rs = far ? on.len - 0.02 : 0.02;
        g.s.log.length = 0;
        g.s.run(1, { boost: true });
        tried++;
        if (p.mode !== "grind" || p.railId === on.id) continue;
        const n = p.rail,
          gap = Math.min(
            Math.hypot(n.ax - e[0], n.ay - e[1], n.az - e[2]),
            Math.hypot(n.bx - e[0], n.by - e[1], n.bz - e[2]),
          );
        assert.ok(gap < RAIL.link, `${map} rail ${on.id} to ${n.id}: ${gap}`);
      }
    assert.ok(tried > 3, map + " has rail ends to try: " + tried);
  }
  useMap("district");
});
test("coping rail links onto the connecting line", () => {
  const { s, p } = game({ at: [30, 0, 5.2], speed: 18 });
  p.mode = "air";
  p.vy = -0.5;
  s.run(70, { push: true });
  assert.ok(s.log.includes("trick:Grind"), s.log.join());
  assert.ok(s.log.includes("trick:Line link"), s.log.join());
});
test("rolling up the bank becomes a wallride without pressing jump", () => {
  const { s, p } = game({ at: [LIMIT - 7.5, -20], yaw: 1.1, speed: 17 });
  let rode = 0;
  for (let i = 0; i < 90; i++) {
    s.run(1, { push: true });
    if (p.mode === "wall") rode++;
  }
  assert.ok(rode > 20, "wall ticks " + rode);
});
test("ramps carry a skater onto every rooftop and deck", () => {
  for (const [x, z, yaw, top] of [
    [41, 16.5, -Math.PI / 2, 5.4],
    [-41, 16.5, Math.PI / 2, 5.4],
    [-31, -10, Math.PI, 4.4],
    [4, -19, Math.PI, 3],
  ]) {
    const { s, p } = game({ at: [x, z], yaw, speed: 10, foe: [8, 0] });
    let on = false;
    for (let i = 0; i < 150 && !on; i++) {
      s.run(1, { push: true });
      on = p.mode === "ground" && Math.abs(p.y - top) < 0.01;
    }
    assert.ok(on, "top of " + [x, z] + " ended " + [p.x, p.y, p.z]);
  }
});
test("every launch pad lands on the roof it points at", () => {
  for (const q of pads) {
    const { s, p } = game({ at: [q.x, q.z, q.y], speed: 6, foe: [8, 0] });
    s.run(1, { push: true });
    assert.ok(s.log.includes("pad"), "fired " + q.id);
    let high = 0;
    for (let i = 0; i < 150 && p.mode === "air"; i++) {
      s.run(1, { push: true, steer: i < 25 ? 1 : 0 }); // held steer must not spoil it
      high = Math.max(high, p.y);
    }
    assert.ok(Math.abs(p.y - q.ty) < 0.3, q.id + " ended " + [p.x, p.y, p.z]);
    assert.ok(high > q.ty + 1.5);
  }
});
test("overpass can be skated over and under, and blocks jumps from below", () => {
  const under = game({ at: [-3, 8], speed: 15 });
  under.s.run(60, { push: true });
  assert.ok(under.p.z > 19 && under.p.y < 0.1, "under " + under.p.z);
  const over = game({ at: [-15, 16.5, 5.4], yaw: Math.PI / 2, speed: 15 });
  over.s.run(60, { push: true });
  assert.ok(over.p.y > 5.3 && over.p.x > -3, "over " + over.p.y);
  const { s, p } = game({ at: [3, 15], speed: 6 });
  let top = 0;
  for (let i = 0; i < 40; i++) {
    s.run(1, { jumpHeld: true }, { jump: i === 0 || i === 12 });
    if (p.z < 19) top = Math.max(top, p.y);
  }
  assert.ok(top <= 3.2, "head stopped at " + top);
});
test("bots have a route to every tag, drop and gate, and back", () => {
  const s = new Sim(rng(1));
  for (const q of [...tags, ...gates, ...s.drops]) {
    assert.ok(distanceTo(0, 0, 0, q.x, q.y, q.z) < 80, JSON.stringify(q));
    assert.ok(distanceTo(q.x, q.y, q.z, 0, 0, 0) < 80, JSON.stringify(q));
  }
});
test("holding five tags wins the match; losing one stops the count", () => {
  const { s, p } = game({ training: false, at: [0, -13] });
  for (const b of s.team.slice(1)) ((b.bot = false), (b.intent.idle = true));
  p.hp = 50;
  Object.assign(p, { x: 20.5, y: 6, z: -32.5, speed: 0, vx: 0, vz: 0 });
  s.run(2, { idle: true });
  assert.equal(s.goals.tags[6].owner, p);
  assert.equal(p.hp, 60);
  for (const t of s.goals.tags.slice(2)) t.owner = p;
  s.run(60, { idle: true });
  assert.ok(s.log.includes("turf") && s.goals.hold < 11.1);
  s.goals.tags[2].owner = s.team[1];
  s.run(2, { idle: true });
  assert.ok(s.log.includes("turfLost") && !s.over);
  s.goals.tags[2].owner = p;
  s.run(60 * 12 + 3, { idle: true });
  assert.ok(s.over && s.won && s.byTurf);
});
test("practice run counts gates in order and records a lap", () => {
  const { s, p } = game({ foe: [30, -45] });
  for (const q of gates) {
    Object.assign(p, { x: q.x, y: q.y - 1, z: q.z, mode: "air", vy: 0 });
    s.run(1, {});
  }
  assert.equal(s.log.filter((x) => x === "gate").length, gates.length - 1);
  assert.ok(s.log.includes("lap") && s.goals.best > 0 && s.goals.gate === 0);
});
test("nobody can end up inside a solid or outside the arena", () => {
  const r = rng(99);
  for (let n = 0; n < 40; n++) {
    const { s, p } = game({
      at: [r() * 18 - 9, r() * 20 - 10],
      yaw: r() * 6,
      speed: 20,
    });
    for (let i = 0; i < 400; i++) {
      s.run(
        1,
        {
          boost: r() < 0.7,
          push: true,
          steer: r() * 2 - 1,
          jumpHeld: r() < 0.5,
        },
        { jump: r() < 0.05, dodge: r() < 0.02, light: r() < 0.03 },
      );
      assert.ok(
        Number.isFinite(p.x + p.y + p.z + p.vx + p.vy + p.vz + p.yaw),
        "finite",
      );
      assert.ok(
        Math.abs(p.x) <= LIMIT + 0.8 &&
          Math.abs(p.z) <= LIMIT + 0.8 &&
          p.y >= -0.01 &&
          p.y < 26,
        "bounds " + [p.x, p.y, p.z],
      );
      for (const b of boxes)
        assert.ok(
          !(
            Math.abs(p.x - b.x) < b.hx &&
            Math.abs(p.z - b.z) < b.hz &&
            p.y < b.top - 0.5 &&
            p.y > b.base - 1
          ),
          "inside " + b.id,
        );
    }
  }
});

test("light string is three hits with windup before contact", () => {
  const { s, p, e } = game({ at: [0, -7.5], speed: 4 });
  s.run(2, {}, { light: true });
  assert.equal(e.hp, e.maxHp, "no damage on the press frame");
  for (let i = 0; i < 60; i++) s.run(1, {}, { light: i % 6 === 0 });
  assert.ok(p.bestCombo >= 3, "combo " + p.bestCombo);
  assert.ok(s.log.filter((x) => x === "hit").length >= 3);
});
test("charged heavy hits harder than a tap", () => {
  const dealt = (hold) => {
    const { s, e } = game({ at: [0, -7], speed: 1 });
    s.run(hold, { heavyHeld: true, brake: false }, { heavy: true });
    s.run(30);
    return e.maxHp - e.hp;
  };
  assert.ok(
    dealt(50) > dealt(1) && dealt(1) >= 15,
    dealt(1) + " / " + dealt(50),
  );
});
test("launcher, jump follow-up and air hits juggle", () => {
  const { s, p, e } = game({ at: [0, -7], speed: 1 });
  s.run(14, { brake: true }, { heavy: true });
  assert.equal(e.mode, "air");
  s.run(8, { jumpHeld: true }, { jump: true });
  assert.equal(p.mode, "air");
  for (let i = 0; i < 40; i++)
    s.run(1, { jumpHeld: true }, { light: i % 7 === 0 });
  assert.ok(p.bestCombo >= 3, "juggle " + p.bestCombo);
});
test("landing after a long air string can attack again", () => {
  const { s, p } = game({ at: [0, -7.5], speed: 1 });
  p.step = 4;
  p.stepT = 0.6;
  s.run(3, {}, { light: true });
  assert.equal(p.move && p.move.id, "light1");
});
test("shoulder check, dive kick, wall elbow and slide wave all connect", () => {
  let g = game({ at: [0, -12], speed: 22 });
  g.s.run(24, { boost: true, push: true }, { light: true });
  assert.ok(g.e.hp < g.e.maxHp, "shoulder");
  g = game({ at: [0, -8.5, 3], speed: 10 });
  g.p.mode = "air";
  g.s.run(30, {}, { heavy: true });
  assert.ok(g.e.hp < g.e.maxHp, "dive");
  g = game({ at: [0, -7.5], speed: 6 });
  g.p.kickT = 0.4;
  g.s.run(14, {}, { light: true });
  assert.equal(g.e.maxHp - g.e.hp >= 11, true, "elbow");
  g = game({ at: [0, -10.5], speed: 14 });
  g.p.slideFresh = 0.2;
  g.s.run(14, {}, { light: true });
  assert.ok(g.e.hp < g.e.maxHp, "crescent");
});
test("parry staggers, perfect parry opens a counter", () => {
  const { s, p, e } = game({ at: [0, -8], speed: 0 });
  e.yaw = Math.PI;
  e.move = MOVES.light1;
  e.mt = 0.05;
  e.bot = false;
  e.intent.idle = true;
  s.run(3, { idle: true }, { parry: true });
  assert.ok(
    e.stun > 0.5 && p.hp === p.maxHp && p.counter > 0,
    "stun " + e.stun,
  );
  assert.ok(s.log.includes("perfect"));
  s.run(20, { idle: true }, { light: true });
  assert.ok(e.maxHp - e.hp >= 13);
});
test("a tap as the warning ring shuts is a perfect parry, however slow the blow", () => {
  for (const windup of [1, 0.75, 0.5]) {
    const { s, p, e } = game({ at: [0, -8], speed: 0 });
    Object.assign(e, { yaw: Math.PI, move: MOVES.heavy, mt: 0, windup });
    e.intent.idle = true;
    assert.ok(e.bot && told(e) && open(e) > 0.9, "it starts wide");
    e.bot = false; // it keeps still
    let ring = open(e),
      n = 0;
    for (; ring > 0 && n < 200; n++) {
      s.run(1, { idle: true });
      assert.ok(open(e) <= ring, "it only closes");
      ring = open(e);
    }
    assert.ok(n > 5 && lands(e) > 0, "and is shut before the blow lands");
    s.run(8, { idle: true }, { parry: true });
    assert.ok(s.log.includes("perfect") && p.hp === p.maxHp, "at " + windup);
    assert.ok(!told(e), "it is gone with the blow");
  }
});
test("guard chips from the front only", () => {
  const { s, p, e } = game({ at: [0, -7.5] });
  e.guard = true;
  e.yaw = Math.PI;
  const tick = s.actor.bind(s);
  s.actor = (a, dt) => (a === e ? 0 : tick(a, dt));
  s.run(12, { idle: true }, { light: true });
  assert.ok(e.maxHp - e.hp <= 2 && e.hp < e.maxHp);
  e.yaw = 0;
  p.cool = 0;
  p.step = 0;
  s.run(20, { idle: true });
  s.run(12, { idle: true }, { light: true });
  assert.ok(e.maxHp - e.hp >= 6);
});
test("dodge passes through an attack and earns a counter", () => {
  const { s, p, e } = game({ at: [0, -7.5] });
  e.bot = false;
  e.yaw = Math.PI;
  e.move = MOVES.heavy;
  e.mt = 0.18;
  s.run(10, { steer: 1 }, { dodge: true });
  assert.equal(p.hp, p.maxHp);
});
test("knockback into a wall splats for bonus damage", () => {
  const { s, e } = game({
    at: [LIMIT - 4.5, LIMIT - 7.5],
    speed: 20,
    foe: [LIMIT - 4.5, LIMIT - 3.5],
  });
  const p = s.player;
  s.run(40, { heavyHeld: false }, { heavy: true });
  assert.ok(s.log.includes("splat"), s.log.join());
  assert.ok(e.maxHp - e.hp >= 20);
});
test("long strings let the victim burst free", () => {
  const { s, p } = game({ at: [0, -7.5] });
  for (let i = 0; i < 420; i++)
    (s.run(1, { idle: true }, { light: i % 5 === 0 }), (p.power = 0));
  assert.ok(p.bestCombo < 14, "longest " + p.bestCombo);
});
test("each signature move lands", () => {
  for (const id of [0, 1, 2, 3]) {
    const { s, e, p } = game({ id, at: [0, -8], speed: 8 });
    s.run(45, {}, { signature: true });
    assert.ok(e.hp < e.maxHp, p.prof.signature);
    assert.ok(p.power < 45);
  }
});

test("bat sweeps every rival in front for 19", () => {
  const { s, p } = game({ training: false, at: [0, -10] });
  for (const b of s.team.slice(1)) ((b.bot = false), (b.maxHp = b.hp = 100));
  const bat = loot.find((l) => l.kind === "BAT");
  Object.assign(p, { x: bat.x, z: bat.z });
  weaponTick(s, 0);
  Object.assign(p, { x: 0, z: -10 });
  assert.equal(p.gear, "BAT");
  s.team.slice(1).forEach((b, i) =>
    Object.assign(b, {
      x: (i - 1) * 1.3,
      z: -7,
      vx: 0,
      vz: 0,
      intent: { ...newIntent(), idle: true },
    }),
  );
  s.run(9, { idle: true }, { gear: true });
  assert.deepEqual(
    s.team.slice(1).map((b) => b.hp),
    [81, 81, 81],
  );
});
test("boomerang hits out and back, is caught, and resets", () => {
  const { s, p, e } = game({ at: [0, 4], foe: [0, 12] });
  e.maxHp = e.hp = 100;
  e.prof = { ...e.prof, weight: 1e9 };
  weaponTick(s, 0);
  assert.equal(p.gear, "BOOMERANG");
  s.run(24, { idle: true }, { gear: true });
  assert.equal(e.hp, 90);
  s.run(60, { idle: true });
  assert.ok(!p.shot.live);
  assert.equal(e.hp, 80);
  s.start(s.team, true);
  assert.ok(!p.gear && !p.shot.live);
});

test("camera never sees through a slab", () => {
  assert.ok(clearance(27, 1.5, 2, 32, 1.5, 2) < 0.6);
  assert.equal(clearance(0, 1.5, 0, 3, 2, 3), 1);
});
test("every reachable state has a finite pose and a clip fallback", () => {
  const out = new Float32Array(JOINTS.length);
  const { s, p } = game({ training: false });
  p.bot = true;
  const seen = new Set();
  for (let i = 0; i < 60 * 90 && !s.over; i++) {
    s.tick(DT);
    s.drain(() => {});
    for (const a of s.team) {
      targetPose(a, out, s.time);
      assert.ok(out.every(Number.isFinite), stateOf(a));
      seen.add(stateOf(a));
    }
  }
  for (const st of [
    ...seen,
    ...Object.keys(MOVES).filter(
      (m) => !MOVES[m].gear && !["toss", "sling"].includes(m),
    ),
  ])
    assert.ok(st === "idle" || FALLBACK[st], "fallback for " + st);
  assert.ok(seen.size > 15, [...seen].join());
});
test("holding boost and jump is a huge jump, then boost rests", () => {
  const top = (held, build) => {
    const { s, p } = game({ at: [6, -20], speed: 12 });
    if (build) Object.assign((p.mods = { ...p.mods }), build);
    let y = 0;
    for (let i = 0; i < 90; i++)
      (s.run(1, { ...held, push: true }, { jump: !i }), (y = Math.max(y, p.y)));
    return { y, s, p };
  };
  const hop = top({ jumpHeld: true }),
    big = top({ jumpHeld: true, boost: true }),
    tap = game({ at: [6, -20], speed: 12 });
  assert.ok(hop.y < 2.2 && big.y > 7, hop.y + " / " + big.y);
  assert.ok(big.s.log.includes("leap"));
  assert.ok(big.p.boostCool > 0.8 && big.p.boostCool < 2.5);
  assert.ok(flat(big.p) < 23, "no boost while it rests");
  tap.s.run(3, { boost: true, jumpHeld: true }, { jump: true });
  tap.s.run(40, { boost: true });
  assert.ok(!tap.s.log.includes("leap"), "a tap stays a hop");
  // Straight up the face of the 7 m building.
  const { s, p } = game({ at: [30, -3], yaw: Math.PI / 2, speed: 12 });
  p.x = 32;
  let on = false;
  for (let i = 0; i < 150 && !on; i++) {
    s.run(1, { boost: i < 20, jumpHeld: i < 60, push: true }, { jump: !i });
    on = p.mode === "ground" && Math.abs(p.y - 7) < 0.01;
  }
  assert.ok(on, "roof " + [p.x, p.y, p.z]);
});
test("closer weapons hit harder and every weapon lands", () => {
  const dealt = {};
  for (const [kind, gap] of [
    ["KNUCKLES", 2],
    ["BAT", 3.5],
    ["STICK", 5],
    ["BOOMERANG", 10],
    ["SLINGSHOT", 22],
  ]) {
    const { s, p, e } = game({ at: [6, -30], foe: [6, -30 + gap] });
    e.prof = { ...e.prof, weight: 1e9 };
    e.maxHp = e.hp = 100;
    give(p, kind);
    p.z = 12 - gap;
    e.z = 12;
    let first = 0;
    for (let i = 0; i < 50 && !first; i++)
      (s.run(1, { idle: true }, { gear: !i }), (first = 100 - e.hp));
    dealt[kind] = first;
    assert.equal(first, WEAPON[kind].power, kind);
  }
  const v = Object.values(dealt);
  assert.deepEqual(
    v,
    [...v].sort((a, b) => b - a),
  );
});
test("tiers raise damage and better spots roll better loot", () => {
  const { s, p, e } = game({ at: [0, -8.5] });
  e.maxHp = e.hp = 100;
  give(p, "BAT", 4);
  s.run(9, { idle: true }, { gear: true });
  assert.equal(100 - e.hp, Math.round(19 * TIERS[4].damage));
  const r = rng(3),
    mean = (grade) => {
      let n = 0;
      for (let i = 0; i < 2000; i++)
        n += roll({ kind: "weapon", grade }, r).tier;
      return n / 2000;
    };
  for (let g = 1; g < 5; g++) assert.ok(mean(g) > mean(g - 1) + 0.2);
});
test("bag: slots fill, swap trades, own weapon recharges", () => {
  const { s, p } = game({ at: [20, -20] });
  p.bag[0] = { ...newSlot(p, "BAT", 0, true), uses: 1 };
  p.hand = 0;
  sync(p);
  assert.ok(
    take(p, { type: "STICK", tier: 1 }, false, s) && p.gear === "STICK",
  );
  assert.ok(take(p, { type: "KNUCKLES", tier: 0 }, false, s));
  assert.equal(p.gear, "STICK", "a worse find goes in the bag");
  assert.ok(!take(p, { type: "SLINGSHOT", tier: 3 }, false, s), "bag is full");
  assert.ok(take(p, { type: "SLINGSHOT", tier: 3 }, true, s));
  assert.equal(p.bag[1].kind, "SLINGSHOT");
  assert.ok(take(p, { type: "KNUCKLES", tier: 2 }, false, s), "upgrade");
  assert.equal(p.bag[2].tier, 2);
  equip(p, 0);
  assert.equal(p.gear, "BAT");
  Object.assign(p, { x: 0, z: -24, vx: 0, vz: 0 });
  Object.assign(s.team[1], { x: 0, z: -21 });
  s.run(20, { idle: true }, { gear: true });
  assert.ok(p.bag[0].cool > 14 && p.gear !== "BAT");
  s.run(60 * 17, { idle: true });
  assert.equal(p.bag[0].uses, WEAPON.BAT.uses);
});
test("power-ups do what they say", () => {
  const { s, p, e } = game({ at: [0, -7.5] });
  p.hp = 40;
  give(p, "MEDKIT", 0, 3);
  assert.ok(useItem(p, 3, s) && p.hp === 70 && !p.bag[3]);
  give(p, "SHIELD", 0, 3);
  s.run(1, { idle: true, slot: 4 });
  assert.equal(p.shield, 30);
  e.bot = false;
  give(p, "TURBO", 0, 4);
  useItem(p, 4, s);
  p.power = 0;
  p.x = 6;
  p.z = -30;
  s.run(50, { boost: true, push: true });
  assert.ok(flat(p) > 25, "turbo " + flat(p));
  p.hp = p.maxHp;
  give(p, "MEDKIT", 0, 3);
  assert.ok(!useItem(p, 3, s), "not wasted at full health");
});
test("score: hits pay at once, lines bank on landing and are lost on a fall", () => {
  const { s, p, e } = game({ at: [10, -8], speed: 15 });
  s.run(60, { push: true });
  assert.ok(p.tally.line > 80 && !p.score);
  s.run(2, { jumpHeld: true }, { jump: true });
  s.run(300, { idle: true });
  assert.ok(p.tally.trick > 120 && !p.tally.line, "banked " + p.tally.trick);
  Object.assign(p, {
    x: 0,
    z: -7.5,
    y: 0,
    vx: 0,
    vz: 0,
    yaw: 0,
    mode: "ground",
  });
  s.run(12, { idle: true }, { light: true });
  assert.ok(p.tally.combat >= SCORE.hit * 5);
  e.tally.line = 500;
  s.run(30, { idle: true });
  s.run(40, { idle: true }, { heavy: true });
  assert.equal(e.tally.line, 0, "knocked down");
  assert.equal(grade(0), "D");
  assert.equal(grade(1e6), "S+");
});
test("skill modifiers combine and reach the simulation", () => {
  const m = combine([
    { damage: 1.1 },
    { damage: 1.1, hp: 10 },
    { skyLeap: true },
  ]);
  assert.ok(Math.abs(m.damage - 1.21) < 1e-9 && m.hp === 10 && m.skyLeap);
  assert.throws(() => combine([{ typo: 1 }]));
  const s = new Sim(rng(2)),
    team = [0, 1, 2, 3].map((id) => ({ id }));
  team[0].build = { mods: m, loadout: { kind: "STICK", tier: 2 } };
  s.start(team, true);
  const p = s.player;
  assert.ok(p.maxHp === 110 && p.gear === "STICK" && p.tier === 2);
  Object.assign(p, {
    x: 6,
    z: -30,
    y: 3,
    mode: "air",
    vy: 0,
    airT: 1,
    power: 60,
  });
  Object.assign(p.intent, { boost: true, jump: true, jumpHeld: true });
  s.tick(DT);
  assert.ok(p.vy > 15, "sky jump " + p.vy);
});

// Each of these was found by tools/playtest.mjs.
test("riding up a pillar stops at the deck above it", () => {
  const { s, p } = game({ at: [8.4, 13.2], yaw: 0, speed: 16 });
  let far = 0;
  for (let i = 0; i < 90; i++) {
    const x = p.x,
      z = p.z;
    s.run(1, { push: true, boost: true, jumpHeld: true }, { jump: i === 1 });
    far = Math.max(far, Math.hypot(p.x - x, p.z - z));
  }
  assert.ok(s.log.includes("wall"), "reached the pillar");
  assert.ok(far < 1.3, "moved " + far.toFixed(1) + " m in one tick");
});
test("blows do not pass through walls", () => {
  // A ride wall stands between x 29.5 and 30.5.
  const { p, e, s } = game({ at: [28.6, 0], yaw: Math.PI / 2, foe: [31.2, 0] });
  give(p, "STICK", 4);
  const hp = e.hp;
  s.run(50, { idle: true }, { gear: true });
  assert.ok(s.log.includes("contact"), "swung");
  assert.equal(e.hp, hp);
});
test("the shell also soaks a wall splat", () => {
  const { p, e, s } = game({ at: [0, 0] });
  e.lastHit = p;
  e.shield = 20;
  const hp = e.hp;
  s.wallSplat(e, { nx: 1, nz: 0 });
  assert.equal(e.hp, hp);
  assert.equal(e.shield, 15);
});
test("a late pellet does not revive the skater who fired it", () => {
  const { p, e, s } = game({ training: false, at: [0, -2], foe: [0, 3] });
  for (const a of s.team) a.bot = false;
  p.mods = combine([{ drain: 25 }]);
  give(p, "SLINGSHOT");
  s.run(1, { idle: true }, { gear: true });
  e.x = 20; // out of the way until the pellet is up
  for (let i = 0; i < 40 && !s.pellets.some((q) => q.live); i++) s.run(1);
  assert.ok(
    s.pellets.some((q) => q.live),
    "fired",
  );
  p.hp = 0;
  p.bot = true; // keeps the match going
  Object.assign(e, { x: p.x, z: p.z + 4, hp: 1, inv: 0, parry: 0 });
  for (const q of s.pellets)
    if (q.live) Object.assign(q, { x: p.x, z: p.z + 2, vx: 0, vz: 48 });
  for (let i = 0; i < 20; i++) weaponTick(s, DT);
  assert.equal(e.hp, 0, "the pellet landed");
  assert.equal(p.hp, 0);
});
test("a point-blank shot lands once", () => {
  const { p, e, s } = game({ at: [0, -2], foe: [0, 0.4] });
  give(p, "SLINGSHOT");
  s.run(24, { idle: true }, { gear: true });
  assert.equal(s.log.filter((k) => k === "hit").length, 1);
  assert.ok(e.hp < e.maxHp);
});
test("chip damage that empties the bar is a knockout", () => {
  const { p, e, s } = game({ training: false, at: [0, -1.4], foe: [0, 0] });
  for (const a of s.team) a.bot = false;
  Object.assign(e, { hp: 1, yaw: Math.PI });
  for (let i = 0; i < 40 && e.hp; i++) {
    e.intent.brake = true;
    s.run(1, { idle: true }, i ? {} : { light: true });
  }
  assert.equal(e.hp, 0);
  assert.equal(p.kos, 1);
  assert.ok(s.log.includes("ko"));
});
test("power is spent and refused as the rules say", async () => {
  const { DODGE, COMBAT } = await import("../src/core/config.js");
  for (const [key, cost] of [
    ["dodge", DODGE.cost],
    ["spin", COMBAT.spinCost],
    ["signature", COMBAT.signatureCost],
  ]) {
    const a = game({ at: [0, -5] });
    a.p.power = cost + 10;
    a.s.run(1, { idle: true }, { [key]: true });
    assert.ok(Math.abs(a.p.power - 10) < 0.5, key + " left " + a.p.power);
    const b = game({ at: [0, -5] });
    b.p.power = cost - 1;
    b.s.run(1, { idle: true }, { [key]: true });
    assert.ok(b.p.power >= cost - 1 && !b.p.move && !b.p.dodgeT, key);
  }
  // Boost drains, stops when empty, and the bar trickles back.
  const { p, s } = game({ at: [0, -5] });
  p.power = 6;
  let low = 9;
  for (let i = 0; i < 60; i++) {
    p.x = p.z = 0;
    s.run(1, { push: true, boost: true });
    low = Math.min(low, p.power);
  }
  assert.ok(low >= 0 && low < 2, "drained to " + low);
  const at = p.power;
  s.run(60, { idle: true });
  assert.ok(p.power > at + 1, "recovers");
});
test("the playtest agent finds no problems", async () => {
  const { run } = await import("../tools/playtest.mjs");
  const { report } = run({ matches: 3 });
  assert.deepEqual(
    [...report.found].map(([k, f]) => [k, f.text[0]]),
    [],
  );
});

// ---------------------------------------------------------- specialist paths
// Runs the same scene without and with one modifier.
const pair = (mod, scene) => [scene(combine([])), scene(combine([mod]))];
const swing =
  (move, set = () => {}) =>
  (mods) => {
    const { s, p, e } = game({ training: false, at: [0, 0], foe: [0, 2] });
    for (const b of s.team.slice(2)) b.hp = 0;
    p.mods = mods;
    e.bot = false;
    e.power = 50;
    p.power = 50;
    set(p, e, s);
    const hp = e.hp;
    p.hp = 50;
    hit(p, e, MOVES[move], s);
    return { lost: hp - e.hp, p, e, s };
  };
test("Breaker and Rail runner change the damage they say", () => {
  const more = (mod, move, set, by) => {
    const [a, b] = pair(mod, swing(move, set));
    assert.ok(
      Math.abs(b.lost / a.lost - by) < 0.16,
      JSON.stringify(mod) + " " + a.lost + " > " + b.lost,
    );
  };
  more({ heavy: 1.12 }, "heavy", undefined, 1.12);
  more({ closer: 1.35 }, "heavy", (p, e) => (e.hp = 28), 1.35);
  more({ closer: 1.35 }, "heavy", undefined, 1);
  more({ riposte: 1.4 }, "counter", undefined, 1.4);
  more({ airDamage: 1.15 }, "heavy", (p) => (p.mode = "air"), 1.15);
  more({ weapon: 1.1 }, "bat", (p) => give(p, "BAT"), 1.1);
  more(
    { lastUse: 2 },
    "bat",
    (p) => {
      give(p, "BAT");
      p.bag[1].uses = 1;
      sync(p);
    },
    2,
  );
  const guard = (p, e) => ((e.guard = true), (e.yaw = Math.PI));
  more({ chip: 2 }, "light1", guard, 2);
  more({ speedHit: 1.5 }, "heavy", (p) => (p.bankSpeed = 34), 1.6 / 1.4);
  const [a, b] = pair({ guard: 0.5 }, (mods) => {
    const r = swing("heavy", (p, e) => {
      e.guard = true;
      e.yaw = Math.PI;
      e.mods = mods;
    })(combine([]));
    return r.lost;
  });
  assert.ok(b < a, a + " > " + b);
});
test("Counter, Arsenal and special paths pay out on contact", () => {
  let [a, b] = pair(
    { sap: 8 },
    swing("bat", (p) => give(p, "BAT")),
  );
  assert.equal(a.e.power - b.e.power, 8);
  const sig = game().p.prof.signature;
  [a, b] = pair({ sigRefund: 20, sigHeal: 6, sigStun: 1.4 }, swing(sig));
  assert.equal(b.p.power - a.p.power, 20);
  assert.equal(b.p.hp - a.p.hp, 6);
  assert.ok(b.e.stun > a.e.stun * 1.3, a.e.stun + " " + b.e.stun);
  [a, b] = pair({ parryHeal: 10 }, (mods) => {
    const { s, p, e } = game({ training: false, at: [0, 0], foe: [0, 2] });
    e.mods = mods;
    e.hp = 40;
    e.parry = 0.1;
    hit(p, e, MOVES.heavy, s);
    return e.hp;
  });
  assert.equal(b - a, 10);
  [a, b] = pair({ parry: 1.3 }, (mods) => {
    const { s, p } = game({ at: [0, 0] });
    p.mods = mods;
    s.run(1, {}, { parry: true });
    return p.parry;
  });
  assert.ok(b > a * 1.25);
  [a, b] = pair({ splat: 2 }, (mods) => {
    const { s, p, e } = game({ training: false });
    p.mods = mods;
    e.lastHit = p;
    const hp = e.hp;
    s.wallSplat(e, { nx: 1, nz: 0 });
    return hp - e.hp;
  });
  assert.equal(b, a * 2);
  [a, b] = pair({ sigSafe: 0.35 }, (mods) => {
    const { s, p } = game({ at: [0, 0], speed: 10 });
    p.mods = mods;
    p.power = 100;
    s.run(1, {}, { signature: true });
    assert.equal(p.move.id, p.prof.signature);
    return p.inv;
  });
  assert.ok(b > a + 0.2);
});
test("Chemist improves every power-up", () => {
  const use = (kind) => (mods) => {
    const { s, p } = game();
    p.mods = mods;
    p.hp = 30;
    p.power = 10;
    give(p, kind, 0, 3);
    assert.ok(useItem(p, 3, s));
    return p;
  };
  let [a, b] = pair({ itemHeal: 8, itemPower: 15 }, use("TURBO"));
  assert.ok(b.hp - a.hp === 8 && b.power - a.power === 15);
  [a, b] = pair({ shell: 1.4 }, use("SHIELD"));
  assert.ok(Math.abs(b.shield / a.shield - 1.4) < 1e-9);
  const kept = use("TURBO")(combine([{ serve: 1 }]));
  assert.ok(kept.bag[3] && !a.bag[3]);
});
test("a light touch can save a use", () => {
  const { s, p, e } = game({ training: false, at: [0, 0], foe: [0, 2] });
  for (const thrift of [0, 1]) {
    p.mods = combine([{ thrift }]);
    give(p, "BAT");
    e.hp = 100;
    e.inv = 0;
    Object.assign(e, { x: 0, z: 2, y: 0, down: 0, bot: false });
    Object.assign(p, { x: 0, z: 0, y: 0, yaw: 0, move: null, cool: 0 });
    const uses = p.uses;
    s.run(40, { idle: true }, { gear: true });
    assert.ok(e.hp < 100, "it connected");
    assert.equal(uses - p.uses, thrift ? 0 : 1);
  }
});
test("Skywalker and Rail runner change how skates move", () => {
  const fall = (mods) => {
    const { s, p } = game({ at: [0, -20, 12] });
    p.mods = mods;
    p.mode = "air";
    s.run(30, { jumpHeld: true });
    return p.y;
  };
  let [a, b] = pair({ glide: true }, fall);
  assert.ok(b > a + 1, a + " " + b);
  [a, b] = pair({ landPower: 8 }, (mods) => {
    const { s, p } = game({ at: [0, -20, 9] });
    p.mods = mods;
    p.mode = "air";
    p.power = 20;
    s.run(90);
    return p.power;
  });
  assert.ok(b > a + 7);
  const grind = (mods) => {
    const { s, p } = game({ at: [10, -9, 0.85], speed: 12 });
    p.mods = mods;
    p.power = 10;
    s.run(40, { push: true });
    assert.equal(p.mode, "grind");
    return { v: Math.abs(p.rv), power: p.power, s, p };
  };
  [a, b] = pair({ grind: 1.15, linePower: 1.4, railTurbo: 2 }, grind);
  assert.ok(b.v > a.v * 1.07 && b.power - 10 > (a.power - 10) * 1.1);
  b.s.run(1, {}, { jump: true });
  a.s.run(1, {}, { jump: true });
  assert.ok(b.p.turboT > 1.9 && !a.p.turboT);
  [a, b] = pair({ cloud: true }, (mods) => {
    const { s, p } = game({ at: [LIMIT - 0.5, -10], speed: 14 });
    p.mods = mods;
    p.boostCool = 2.4;
    s.run(14, { jumpHeld: true }, { jump: true });
    assert.equal(p.mode, "wall");
    return p.boostCool;
  });
  assert.ok(b === 0 && a > 1);
});
// ------------------------------------------------------------ playtest finds
test("a find is lucky or not once, however long you wait on it", () => {
  let lucky = 0;
  for (let n = 0; n < 60; n++) {
    const { s, p } = game();
    s.random = rng(n * 977 + 3);
    p.mods = combine([{ lucky: 0.35 }]);
    const d = s.drops[0];
    Object.assign(p, { x: d.x, y: d.y, z: d.z });
    d.fresh = false;
    d.tier = 0;
    d.type = "BAT";
    d.luck = s.random();
    p.bag[0] = null;
    give(p, "BAT");
    for (let i = 0; i < 60; i++) weaponTick(s, DT);
    if (p.bag[1].tier) lucky++;
  }
  assert.ok(lucky > 8 && lucky < 36, lucky + " of 60");
});
test("the bag is only called full when it is", () => {
  const { s, p } = game();
  const d = s.drops[0];
  Object.assign(p, { x: d.x, y: d.y, z: d.z });
  Object.assign(d, { fresh: false, type: "BAT", tier: 0, ready: 0 });
  p.bag[0] = newSlot(p, "BAT", 0, true);
  weaponTick(s, DT);
  assert.ok(!p.near && p.bag[0].uses === p.bag[0].max);
});
test("survivors are placed by score and a first lap is a record", () => {
  const { s, p } = game({ training: false }),
    [, b, c, d] = s.team;
  Object.assign(c, { hp: 0, outAt: 20 });
  Object.assign(d, { hp: 0, outAt: 30 });
  p.score = 10;
  b.score = 50;
  s.finish(b);
  assert.deepEqual(
    [b, p, d, c].map((a) => placeOf(s, a)),
    [1, 2, 3, 4],
  );
});
