// What stands about in the town: solid where it is drawn, in nobody's way, and
// nothing one gets caught on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import * as W from "../src/core/world.js";
import { RADIUS, things, rails } from "../src/core/world.js";
import { MAPS } from "../src/maps/index.js";
import { Sim } from "../src/core/sim.js";
import { Town, SIDE } from "../src/story/town.js";
import {
  THINGS,
  SHAPES,
  BILLBOARDS,
  eachThing,
  buildThings,
} from "../src/maps/things.js";
import { PLACES, LOOP, WALKS } from "../src/maps/town.js";
import { LOOKS, SOLID_THINGS } from "../src/effects/things.js";
import { hangings } from "../src/effects/turf.js";
import { CREW_LIST } from "../src/story/crews.js";
const { hypot, sin, cos, abs, min, max, floor, PI } = Math,
  STEP = 1 / 60;
const visit = () => {
  W.useMap("town");
  const s = new Sim(() => 0.5);
  s.start([{ id: 0, build: { side: SIDE } }], false, false, new Town());
  return s;
};
// Metres from a point to the side of a thing.
const gap = (t, x, z) => {
  const dx = t.bx - t.ax,
    dz = t.bz - t.az,
    l = dx * dx + dz * dz,
    k = l ? max(0, min(1, ((x - t.ax) * dx + (z - t.az) * dz) / l)) : 0;
  return hypot(t.ax + dx * k - x, t.az + dz * k - z) - t.r;
};

test("the arenas have no small things, the town has", () => {
  for (const m of MAPS) {
    W.useMap(m.id);
    assert.equal(things.length, 0, m.id);
    assert.equal(W.brush({ x: 0, y: 0, z: 0 }), null);
  }
  W.useMap("town");
  assert.ok(things.length > 2500, things.length + " things");
});
test("each thing has a shape and a look, and is drawn nowhere else", () => {
  for (const kind in THINGS) {
    assert.ok(SHAPES[kind], "shape of " + kind);
    assert.ok(LOOKS[kind], "look of " + kind);
    const many = max(1, LOOKS[kind].length - 1);
    for (const r of THINGS[kind])
      assert.ok((r[3] ?? 0) < many, kind + " at " + r);
  }
  // Else the town puts a plain house where the solid is, over the picture.
  const block = (...p) => assert.ok(SOLID_THINGS.includes(p[5]), p[5]);
  buildThings({ block, rail() {}, thing() {} });
  const dir = new URL("../src/effects/", import.meta.url),
    names = new Set(Object.values(LOOKS).map((l) => l[0])),
    // The cars of the car parks and the boats of the harbour fill solids of their maps.
    other = ["car", "boat"];
  for (const f of readdirSync(dir, { recursive: true })) {
    if (!f.endsWith(".js") || f === "things.js") continue;
    const text = readFileSync(new URL(f, dir), "utf8");
    for (const [, name] of text.matchAll(/street\.put\(\s*"([^"]+)"/g))
      assert.ok(!names.has(name) || other.includes(name), `${name} in ${f}`);
  }
});
test("whatever is drawn is solid", () => {
  W.useMap("town");
  eachThing((kind, x, z, yaw, look, y, k) => {
    const { solid, block } = SHAPES[kind];
    if (block) assert.ok(W.collide({ x, y, z }).touch, kind + " at " + [x, z]);
    if (!solid) return;
    const [u0, v0, u1, v1] = solid[0],
      [u, v] = [((u0 + u1) / 2) * k, ((v0 + v1) / 2) * k],
      c = W.brush({
        x: x + u * cos(yaw) + v * sin(yaw),
        y,
        z: z - u * sin(yaw) + v * cos(yaw),
      });
    assert.ok(c && c.depth > RADIUS, kind + " at " + [x, z]);
  });
  // Scaffolds: a wall above, a deck before it, room below.
  for (const [, x, z, y, yaw, , h] of BILLBOARDS) {
    const at = (v) => ({ x: x + sin(yaw) * v, z: z + cos(yaw) * v });
    assert.ok(W.collide({ ...at(0.3), y: y + 3 + h / 2 }).touch, "picture");
    const d = at(0.55);
    assert.ok(abs(W.groundAt(d.x, d.z, y + 2.6) - y - 2.45) < 0.01, "catwalk");
    assert.ok(abs(W.groundAt(d.x, d.z, y + 0.2) - y) < 2.3, "room below");
  }
});
test("doors, starts, the friends' round and the walks are clear", () => {
  const s = visit();
  for (const q of [
    ...PLACES.map((p) => [p.at[0], 0, p.at[1], p.id]),
    ...LOOP.map(([x, z]) => [x, 0, z, "round"]),
    ...W.spawns.map((p) => [p.x, p.y, p.z, "start"]),
    ...W.pads.map((p) => [p.x, p.y, p.z, "pad"]),
  ])
    assert.equal(W.brush({ x: q[0], y: q[1], z: q[2] }), null, "" + q);
  assert.ok(s.player);
  // People step round what stands on the pavement.
  let steps = 0;
  for (const [x0, x1, z0, z1] of WALKS)
    for (let k = 0; k < 400; k++) {
      const u = (k % 100) / 100,
        side = floor(k / 100),
        [x, z] = [
          [x0 + (x1 - x0) * u, z0],
          [x1, z0 + (z1 - z0) * u],
          [x1 - (x1 - x0) * u, z1],
          [x0, z1 - (z1 - z0) * u],
        ][side],
        [sx, sz] = side % 2 ? [1, 0] : [0, 1],
        off = W.aside(x, z, sx, sz),
        [px, pz] = [x + sx * off, z + sz * off];
      if (off) steps++;
      assert.ok(abs(off) < 3.2, "a long way round at " + [x, z]);
      for (const t of W.near(px, pz).things)
        // A gap is filled for skaters and is not drawn.
        if (t.base < 0.5 && t.kind !== "gap")
          assert.ok(
            gap(t, px, pz) > 0,
            t.kind + " walked through at " + [x, z],
          );
    }
  assert.ok(steps > 100, steps + " steps aside");
});
test("guard rails and empty stands are there to grind on", () => {
  const s = visit();
  let n = 0;
  for (const r of rails)
    if (r.kind === "guard" || r.kind === "stand") {
      n++;
      assert.ok(r.len > 2.5);
      if (n % 9) continue;
      // Up to it from behind one end, with a hop.
      const p = s.player;
      Object.assign(p, { x: r.ax + r.dx * 0.3, y: 1.3, z: r.az + r.dz * 0.3 });
      Object.assign(p, { mode: "air", vx: r.dx * 14, vz: r.dz * 14, vy: -1 });
      Object.assign(p, {
        yaw: Math.atan2(r.dx, r.dz),
        railCool: 0,
        rail: null,
      });
      let on = false;
      for (let i = 0; i < 12; i++) {
        p.intent.push = true;
        s.tick(STEP);
        on ||= p.mode === "grind";
      }
      assert.ok(on, r.kind + " at " + [r.ax, r.az]);
    }
  assert.ok(n > 80, n + " rails");
});
test("nobody is caught on a thing, at any speed and from any side", () => {
  const s = visit(),
    kinds = {};
  for (const t of things) (kinds[t.kind] ??= []).push(t);
  let runs = 0,
    slow = 0;
  for (const kind in kinds) {
    const list = kinds[kind],
      most = min(5, list.length);
    for (let i = 0; i < most; i++) {
      const t = list[floor((i * list.length) / most)],
        cx = (t.ax + t.bx) / 2,
        cz = (t.az + t.bz) / 2;
      for (let a = 0; a < 8; a++)
        for (const speed of [8, 15, 23])
          for (const held of [true, false]) {
            const yaw = (a * PI) / 4 + 0.03,
              x = cx - sin(yaw) * 4,
              z = cz - cos(yaw) * 4,
              y = t.base;
            // Only where there is a way up to it.
            if (abs(W.groundAt(x, z, y + 0.4) - y) > 0.05) continue;
            if (W.collide({ x, y, z }, 0.1).hit) continue;
            if (W.clearance(x, y + 0.5, z, cx, y + 0.5, cz, 0.5) < 0.75)
              continue;
            s.start(
              [{ id: 0, build: { side: SIDE } }],
              false,
              false,
              new Town(),
            );
            const p = s.player;
            Object.assign(p, { x, y, z, px: x, py: y, pz: z, yaw });
            Object.assign(p, { vx: sin(yaw) * speed, vz: cos(yaw) * speed });
            p.mode = "ground";
            let still = 0,
              worst = 0;
            for (let n = 0; n < 75; n++) {
              const { x, y, z } = p;
              p.intent.push = true;
              p.intent.boost = speed > 20;
              p.intent.aim = held ? yaw : null;
              s.tick(STEP);
              const far = hypot(p.x - x, p.y - y, p.z - z);
              still = far < 1.5 * STEP ? still + 1 : 0;
              worst = max(worst, still);
            }
            runs++;
            if (worst > 12) slow++;
            assert.ok(
              worst < 45,
              `caught on ${kind} at ${[cx, cz]} from ${a}, ${speed} m/s`,
            );
          }
    }
  }
  assert.ok(runs > 3000, runs + " runs");
  assert.ok(slow < runs * 0.06, `${slow} of ${runs} were slowed down`);
});
test("each crew still has walls for its banners", () => {
  W.useMap("town");
  const all = hangings();
  CREW_LIST.forEach((c, i) =>
    assert.ok(all.filter((q) => q.crew === i).length >= 4, c.id),
  );
});
