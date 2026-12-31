// Every arena must be sound: nothing buried, every pad lands, bots can get
// everywhere and back.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as W from "../src/core/world.js";
import { nodes, nodeAt, fieldTo, distanceTo } from "../src/core/nav.js";
import { AIR, RAIL } from "../src/core/config.js";
import { Sim } from "../src/core/sim.js";
const { hypot, abs, max } = Math;
for (const m of W.MAPS)
  test("arena " + m.id + " is sound", () => {
    W.useMap(m.id);
    const s0 = W.spawns[0],
      both = (what, x, y, z) => {
        assert.ok(
          distanceTo(s0.x, s0.y, s0.z, x, y, z) < 300,
          what + " reached",
        );
        assert.ok(distanceTo(x, y, z, s0.x, s0.y, s0.z) < 300, what + " left");
      };
    assert.equal(W.tags.length, 7);
    assert.equal(W.tags.filter((t) => t.kind === "wall").length, 2);
    assert.equal(W.spawns.length, 4);
    // The outer blocks are part of the arena, not an empty rim.
    const share = W.LIMIT / 68,
      outer = (l) =>
        l.filter((q) => max(abs(q.x), abs(q.z)) > 43 * share).length;
    // A hall is smaller than an arena in the open, and has less in it.
    if (share === 1)
      assert.ok(outer(W.boxes) >= 14, "outer blocks: " + outer(W.boxes));
    assert.ok(
      outer(W.loot) >= (share < 1 ? 8 : 12),
      "outer loot: " + outer(W.loot),
    );
    assert.ok(outer(W.tags) >= 2, "outer tags: " + outer(W.tags));
    assert.ok(outer(W.gates) >= 4, "outer gates: " + outer(W.gates));
    for (const l of W.loot) {
      const y = W.groundAt(l.x, l.z, 99),
        at = "loot " + [l.x, l.z];
      both(at, l.x, y, l.z);
      assert.ok(!W.collide({ x: l.x, y, z: l.z }).touch, at + " is in a wall");
    }
    for (const t of W.tags) {
      if (t.kind === "wall") {
        const b = W.boxes.find((b) => b.kind === "slab" && b.x === t.x);
        assert.ok(b && abs(t.z - b.z) < b.hz && b.hx <= 0.5, "wall tag " + t.x);
        continue;
      }
      assert.ok(abs(W.groundAt(t.x, t.z, 99) - t.y) < 0.3, "tag height");
      both("tag " + [t.x, t.z], t.x, t.y, t.z);
    }
    for (const g of W.gates) {
      const y = W.groundAt(g.x, g.z, g.y);
      assert.ok(g.y >= y && g.y - y < 5, "gate " + [g.x, g.y, g.z]);
    }
    for (const p of [
      ...W.spawns,
      {
        x: m.stage[0],
        y: W.groundAt(m.stage[0], m.stage[1], 99),
        z: m.stage[1],
      },
    ])
      assert.ok(!W.collide({ ...p }, 0.3).hit, "clear start " + [p.x, p.z]);
    for (const p of W.pads) {
      let { x, y, z, vy } = p,
        done = "";
      y += 0.02;
      for (let k = 0; k < 480 && !done; k++) {
        vy -= (vy > 0 ? AIR.gravityUp : AIR.gravityDown) / 120;
        const oy = y;
        x += p.vx / 120;
        z += p.vz / 120;
        y += vy / 120;
        if (W.collide({ x, y, z }).touch) done = "wall";
        else if (y + W.HEAD > W.ceilingAt(x, z, oy)) done = "ceiling";
        const h = W.groundAt(x, z, max(oy, y));
        if (!done && vy <= 0 && y <= h)
          done =
            hypot(x - p.tx, z - p.tz) < 1.6 && abs(h - p.ty) < 0.6
              ? "ok"
              : "missed";
      }
      assert.equal(done, "ok", "pad " + [p.x, p.z]);
    }
    for (const r of W.rails) {
      for (let k = 1; k < 20; k++) {
        const f = k / 20,
          p = {
            x: r.ax + (r.bx - r.ax) * f,
            y: r.ay + (r.by - r.ay) * f,
            z: r.az + (r.bz - r.az) * f,
          };
        assert.ok(
          W.slopeTop(p.x, p.z) < p.y + 0.1 && !W.collide(p).touch,
          "rail " + r.id + " is clear",
        );
      }
      // A link moves the skater at once, so linked ends must be close.
      for (const n of W.rails)
        for (const [x, y, z, d] of [
          [n.ax, n.ay, n.az, 1],
          [n.bx, n.by, n.bz, -1],
        ]) {
          const gap = hypot(x - r.bx, y - r.by, z - r.bz);
          if (
            n !== r &&
            gap < RAIL.link &&
            (r.dx * n.dx + r.dz * n.dz) * d > 0.05
          )
            assert.ok(
              gap < 2.2,
              "rails " + r.id + " and " + n.id + " are " + gap,
            );
        }
    }
    const f = fieldTo(nodeAt(s0.x, s0.y, s0.z));
    assert.ok(
      nodes.length > 3000 * share ** 2 &&
        nodes.every((n) => f[n.id] < Infinity),
      "no dead ends",
    );
  });
test("a match starts on the arena that is current", () => {
  const s = new Sim(() => 0.5),
    team = () => [0, 1, 2, 3].map((id) => ({ id }));
  for (const m of [...W.MAPS].reverse()) {
    W.useMap(m.id);
    s.start(team(), false, true);
    assert.equal(s.drops.length, m.loot.length);
    assert.equal(s.goals.tags[0].x, m.tags[0][0]);
    assert.equal(s.team[1].x, m.spawns[1][0]);
  }
});
test("a skater who runs into a corner turns round", () => {
  W.useMap("district");
  const s = new Sim(() => 0.5);
  s.start(
    [0, 1, 2, 3].map((id) => ({ id })),
    true,
  );
  const p = s.player;
  Object.assign(p, {
    x: W.LIMIT - 1.5,
    y: 2,
    z: W.LIMIT - 1.5,
    yaw: Math.PI / 4,
  });
  p.intent.push = true;
  for (let i = 0; i < 150; i++) s.tick(1 / 60);
  assert.ok(hypot(p.x, p.z) < W.LIMIT * 1.27, "left the corner: " + [p.x, p.z]);
});
test("a head that grazes a bridge is not shoved out from under it", () => {
  W.useMap("drain");
  const p = { x: 13.55, y: 3.6 - W.HEAD + 0.03, z: 18.6 };
  W.collide(p);
  assert.equal(p.z, 18.6);
  assert.ok(W.ceilingAt(p.x, p.z, p.y) === 3.6, "the deck still stops it");
});

test("no pickup stands before the opening camera, on any arena", () => {
  for (const m of W.MAPS) {
    W.useMap(m.id);
    // The skater rolls a few metres from the first spawn and faces +z.
    const [x, z] = m.spawns[0];
    for (const l of W.loot)
      assert.ok(
        abs(l.x - x) > 2 || l.z < z - 1 || l.z > z + 8.5,
        `${m.id}: ${l.kind} at ${l.x}, ${l.z}`,
      );
  }
  W.useMap("district");
});
test("the roof find on Night district lies clear of the pad beside it", () => {
  W.useMap("district");
  const pad = W.pads.find((p) => p.x === 3 && p.z === 21.5),
    next = W.pads.find((p) => p.x === 18 && p.z === 27),
    find = W.loot.find((l) => l.x > 18 && l.x < 22 && l.z > 24 && l.z < 35);
  const dx = find.x - pad.tx,
    dz = find.z - pad.tz,
    t = max(
      0,
      Math.min(
        1,
        ((next.x - pad.tx) * dx + (next.z - pad.tz) * dz) / (dx * dx + dz * dz),
      ),
    ),
    gap = hypot(pad.tx + dx * t - next.x, pad.tz + dz * t - next.z);
  assert.ok(gap > next.r + 1, `the way there passes ${gap.toFixed(1)} m off`);
});
