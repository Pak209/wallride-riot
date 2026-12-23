import test from "node:test";
import assert from "node:assert/strict";
import { ChaseCamera } from "../src/camera/camera.js";
import { DIFFICULTY } from "../src/core/config.js";
import { MAPS } from "../src/maps/index.js";
import { Sim } from "../src/core/sim.js";
import * as world from "../src/core/world.js";

const DT = 1 / 60,
  still = { x: 0, y: 0, used: false },
  rng = (n) => () =>
    (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
// What the chase camera needs of a Three.js camera.
const lens = () => ({
  fov: 68,
  aspect: 16 / 9,
  position: {
    set(x, y, z) {
      Object.assign(this, { x, y, z });
    },
  },
  lookAt() {},
  rotateZ() {},
  updateProjectionMatrix() {},
  updateMatrixWorld() {},
});
const inside = ({ x, y, z }) =>
  world.boxes.find(
    (b) =>
      Math.abs(x - b.x) < b.hx - 0.02 &&
      Math.abs(z - b.z) < b.hz - 0.02 &&
      y > b.base + 0.02 &&
      y < b.top - 0.02,
  );

test("the camera stays out of a wall right behind the skater, and off his head", () => {
  let tried = 0;
  for (const m of MAPS) {
    world.useMap(m.id);
    for (const b of world.boxes) {
      if (b.base || b.top < 5) continue;
      // Just outside the middle of its south side, looking away from it.
      const z = b.z + b.hz + 0.5;
      const taken = world.boxes.some(
        (q) =>
          q.base < 2 &&
          Math.abs(b.x - q.x) < q.hx + 0.45 &&
          Math.abs(z - q.z) < q.hz + 0.45,
      );
      if (taken || world.groundAt(b.x, z, 0) > 0.01) continue;
      const p = { yaw: 0, mode: "ground", speed: 0, turn: 0, dashT: 0 },
        cam = lens(),
        chase = new ChaseCamera(cam);
      chase.reset(0);
      for (let k = 0; k < 90; k++) chase.update(p, b.x, 0, z, DT, still, true);
      const at = cam.position,
        far = Math.hypot(at.x - b.x, at.y - 1.45, at.z - z);
      assert.ok(!inside(at), `${m.id}: inside ${b.kind} ${b.id}`);
      if (world.clearance(b.x, 1.45, z, b.x, 5, z) < 1) continue;
      assert.ok(far > 1.8, `${m.id}: ${far} m from the head by ${b.kind}`);
      tried++;
    }
  }
  assert.ok(tried > 30, `only ${tried} walls`);
});

test("the camera is never inside a wall for longer than a frame or two in a match, nor in the ground", () => {
  for (const m of MAPS) {
    world.useMap(m.id);
    const s = new Sim(rng(1866));
    s.level = DIFFICULTY.normal;
    s.start(
      [0, 1, 2, 3].map((id) => ({ id })),
      false,
      true,
    );
    const p = s.team[0],
      cam = lens(),
      chase = new ChaseCamera(cam);
    chase.reset(p.yaw);
    let bad = 0,
      low = 0;
    while (!s.over && s.time < 90) {
      s.tick(DT);
      s.drain(() => {});
      if (!p.hp) continue;
      chase.update(p, p.x, p.y, p.z, DT, still, false);
      const at = cam.position;
      if (inside(at)) bad++;
      if (at.y < world.slopeTop(at.x, at.z)) low++;
    }
    assert.ok(bad < 3, `${m.id}: ${bad} frames inside a wall`);
    assert.equal(low, 0, `${m.id}: ${low} frames in the ground`);
  }
  world.useMap(MAPS[0].id);
});
