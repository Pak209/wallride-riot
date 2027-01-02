import test from "node:test";
import assert from "node:assert/strict";
import { ChaseCamera } from "../src/camera/camera.js";
import { CAMERA, DIFFICULTY, FINALE } from "../src/core/config.js";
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
  lookAt(x, y, z) {
    this.at = { x, y, z };
  },
  rotateZ() {},
  updateProjectionMatrix() {},
  updateMatrixWorld() {},
});
// How far down it looks, in degrees.
const steep = ({ position: a, at: b }) =>
  Math.atan2(a.y - b.y, Math.hypot(b.x - a.x, b.z - a.z)) * 57.2958;
// Where something is in the picture: right and up, 1 is the edge.
const seen = (cam, x, y, z) => {
  const { position: a, at: b } = cam,
    turn = Math.atan2(b.x - a.x, b.z - a.z),
    dip = steep(cam) / 57.2958,
    dx = x - a.x,
    dy = y - a.y,
    dz = z - a.z,
    on = dx * Math.sin(turn) + dz * Math.cos(turn),
    deep = on * Math.cos(dip) - dy * Math.sin(dip),
    half = Math.tan((cam.fov * Math.PI) / 360);
  if (deep < 0.05) return [9, 9];
  return [
    (dz * Math.sin(turn) - dx * Math.cos(turn)) / deep / half / cam.aspect,
    (dy * Math.cos(dip) + on * Math.sin(dip)) / deep / half,
  ];
};
const skater = (x, y, z, yaw = 0, more = {}) => ({
  ...{ x, y, z, yaw, mode: "ground", speed: 0, turn: 0, dashT: 0, hp: 100 },
  ...{ vx: 0, vy: 0, vz: 0, ...more },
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
      // Inside a ramp, or outside the hall.
      if (world.slopeTop(b.x, z) > 0.3 || z > world.LIMIT) continue;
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
    assert.ok(bad < 6, `${m.id}: ${bad} frames inside a wall`);
    assert.equal(low, 0, `${m.id}: ${low} frames in the ground`);
  }
  world.useMap(MAPS[0].id);
});

test("with his back to a wall it goes round him to where there is room, and never looks down from above", () => {
  let tried = 0;
  for (const m of MAPS) {
    world.useMap(m.id);
    let near = 0;
    for (const b of world.boxes) {
      if (b.base > 0.5 || b.top < 3) continue;
      for (const [nx, nz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const x = b.x + nx * (b.hx + 0.5),
          z = b.z + nz * (b.hz + 0.5),
          y = world.groundAt(x, z, 0),
          taken = world.boxes.some(
            (q) =>
              q !== b &&
              q.base < y + 2 &&
              q.top > y + 0.5 &&
              Math.abs(x - q.x) < q.hx + 0.45 &&
              Math.abs(z - q.z) < q.hz + 0.45,
          );
        if (taken || Math.max(Math.abs(x), Math.abs(z)) > world.LIMIT - 1)
          continue;
        if (world.slopeTop(x, z) > y + 0.3) continue;
        const p = skater(x, y, z, Math.atan2(nx, nz)),
          cam = lens(),
          chase = new ChaseCamera(cam);
        chase.reset(p.yaw);
        chase.y = y;
        for (let k = 0; k < 90; k++) {
          chase.update(p, x, y, z, DT, still, true);
          assert.ok(steep(cam) < 35.5, `${m.id}: ${steep(cam)} degrees down`);
        }
        const at = cam.position,
          [, up] = seen(cam, x, y + 1.15, z);
        if (Math.hypot(at.x - x, at.y - y - 1.15, at.z - z) < 2.1) near++;
        else assert.ok(Math.abs(up) < 0.9, `${m.id}: out of the picture`);
        tried++;
      }
    }
    assert.ok(near < 3, `${m.id}: ${near} places where it stands too near`);
  }
  assert.ok(tried > 600, `only ${tried} places`);
  world.useMap(MAPS[0].id);
});

test("in a match it stays out of his back and does not look down steeply", () => {
  // Counted over all four: a bot never turns the view, so that one long ride
  // along a wall behind the lens is most of what there is.
  let all = 0,
    near = 0,
    out = 0;
  for (const m of MAPS) {
    world.useMap(m.id);
    const s = new Sim(rng(1943));
    s.level = DIFFICULTY.normal;
    s.start(
      [1, 2, 3, 0].map((id) => ({ id })),
      false,
      true,
    );
    const p = s.team[0],
      cam = lens(),
      chase = new ChaseCamera(cam);
    chase.others = s.team;
    chase.reset(p.yaw);
    while (!s.over && s.time < 40 && p.hp) {
      s.tick(DT);
      s.drain(() => {});
      chase.update(p, p.x, p.y, p.z, DT, still, true);
      const { x, y, z } = cam.position,
        [side, up] = seen(cam, p.x, p.y + 1.15, p.z);
      all++;
      if (Math.hypot(x - p.x, y - p.y - 1.15, z - p.z) < 1.5) near++;
      if (Math.max(Math.abs(side), Math.abs(up)) > 1) out++;
      assert.ok(steep(cam) < 35.5, `${m.id}: ${steep(cam)} degrees down`);
    }
  }
  assert.ok(near < all * 0.02, `${near} of ${all} in his back`);
  assert.ok(out < all * 0.01, `${out} of ${all} without him`);
  world.useMap(MAPS[0].id);
});

test("in a match it sees corners and ramps coming and does not jump", () => {
  // How far it goes from one picture to the next, but for what he goes himself.
  let all = 0,
    jumps = 0,
    jerks = 0,
    list = [];
  for (const m of MAPS) {
    world.useMap(m.id);
    const s = new Sim(rng(77));
    s.level = DIFFICULTY.normal;
    s.start(
      [2, 0, 1, 3].map((id) => ({ id })),
      false,
      true,
    );
    const p = s.team[0],
      cam = lens(),
      chase = new ChaseCamera(cam);
    chase.others = s.team;
    let was = null,
      went = null;
    while (!s.over && s.time < 60) {
      s.tick(DT);
      s.drain(() => {});
      if (!p.hp) {
        was = went = null;
        continue;
      }
      if (!was) chase.reset(p.yaw);
      chase.update(p, p.x, p.y, p.z, DT, still, true);
      const { x, y, z } = cam.position,
        at = [x - p.x, y - p.y, z - p.z],
        go = was && at.map((v, i) => v - was[i]);
      if (go && Math.hypot(...go) > 1) {
        jumps++;
        list.push(`${m.id} ${s.time.toFixed(2)}`);
      }
      if (go && went && Math.hypot(...go.map((v, i) => v - went[i])) > 1)
        jerks++;
      was = at;
      went = go;
      all++;
    }
  }
  const minutes = all / 3600;
  assert.ok(minutes > 3, `${minutes} minutes`);
  // It was 45 and 88 a minute.
  assert.ok(jumps / minutes < 2, `${jumps} jumps: ${list.join(", ")}`);
  assert.ok(jerks / minutes < 3, `${jerks} jerks`);
  world.useMap(MAPS[0].id);
});

// How near it comes to the head of somebody who goes from `a` along `yaw` at `v`
// metres a second, his feet at y(x, z, t); and how near without looking ahead.
const follow = (a, yaw, v, y, time) =>
  [false, true].map((blind) => {
    const p = skater(a.x, y(a.x, a.z, 0), a.z, yaw, { speed: v }),
      cam = lens(),
      chase = new ChaseCamera(cam);
    if (blind) chase.comes = () => 0;
    chase.reset(yaw);
    let near = 99;
    for (let k = -60; k < time * 60; k++) {
      const t = Math.max(0, k * DT);
      p.x = a.x + Math.sin(yaw) * v * t;
      p.z = a.z + Math.cos(yaw) * v * t;
      p.y = y(p.x, p.z, t);
      chase.update(p, p.x, p.y, p.z, DT, still, true);
      const { x, y: h, z } = cam.position;
      if (k > 0)
        near = Math.min(near, Math.hypot(x - p.x, h - p.y - 1.45, z - p.z));
    }
    return near;
  });
test("neither a ramp nor the ground under a fall draws it in", () => {
  let up = 0,
    falls = 0;
  for (const m of MAPS) {
    world.useMap(m.id);
    for (const w of world.wedges) {
      // Up its middle, from 12 m before it, if it is flat there.
      const half = w.axis === "x" ? w.hx : w.hz,
        yaw = w.axis === "x" ? (w.s * Math.PI) / 2 : w.s > 0 ? 0 : Math.PI,
        at = (d) => ({
          x: w.x + Math.sin(yaw) * d,
          z: w.z + Math.cos(yaw) * d,
        });
      let flat = true;
      for (let d = 0.2; d < 19; d += 0.5) {
        const { x, z } = at(-half - d);
        if (world.groundAt(x, z, 9) > 0.3) flat = false;
      }
      if (!flat) continue;
      for (const v of [10, 16, 26]) {
        const time = (12 + half * 1.8) / v,
          [near, blind] = follow(at(-half - 12), yaw, v, world.slopeTop, time),
          say = `${m.id}: ${near} m, not ${blind} m, at ${v} m/s up ${w.id}`;
        assert.ok(near > Math.min(blind, 4.6) - 0.3, say);
        up++;
      }
    }
    // From nine metres up onto the open ground.
    for (let x = -40; x <= 40; x += 10)
      for (let z = -40; z <= 40; z += 10) {
        if (world.clearance(x, 3, z - 9, x, 3, z + 16, 3) < 1) continue;
        const y = (x, z, t) => Math.max(world.slopeTop(x, z), 9 - 12 * t * t),
          [near, blind] = follow({ x, z }, 0, 14, y, 1.1);
        assert.ok(
          near > Math.min(blind, 4.6) - 0.3,
          `${m.id} ${x} ${z}: ${near} m, not ${blind} m, in a fall`,
        );
        falls++;
      }
  }
  assert.ok(up > 60 && falls > 20, `only ${up} ramps, ${falls} falls`);
  world.useMap(MAPS[0].id);
});

// A long wall and somebody 40 cm from it who looks away from it.
const wall = () => {
  world.useMap(MAPS[0].id);
  for (const b of world.boxes) {
    const x = b.x,
      z = b.z + b.hz + 0.5;
    if (b.base || b.top < 5 || b.hx < 5 || world.slopeTop(x, z) > 0.01)
      continue;
    if (world.clearance(x, 1.45, z, x, 1.45, z + 12) < 1) continue;
    if (world.clearance(x - 5, 1.45, z, x + 5, 1.45, z, 0.1) < 1) continue;
    return { x, z };
  }
};

test("a wall never steers: stick and keys keep the way they had while it goes round", () => {
  const { x, z } = wall(),
    p = skater(x, 0, z),
    cam = lens(),
    chase = new ChaseCamera(cam);
  chase.reset(0);
  // The stick has been held to the front since before he was at the wall.
  chase.holds(chase.steer);
  const at = chase.steer;
  for (let k = 0; k < 60; k++) {
    chase.update(p, x, 0, z, DT, still, true);
    assert.equal(chase.steer, at);
    assert.equal(chase.holds(chase.steer), 0);
  }
  const round = chase.at;
  assert.ok(Math.abs(round) > 0.7, `it has only gone round by ${round}`);
  // The stick is pushed to the side now. That is meant as it is seen: to the
  // side of the picture, not of what the picture was a second ago.
  const aim = chase.steer + Math.PI / 2,
    by = chase.holds(aim);
  assert.ok(Math.abs(aim + by - round - Math.PI / 2) < 1e-6);
  assert.ok(Math.abs(chase.steer - round) < 1e-6);
  assert.ok(Math.abs(chase.at - round) < 1e-6, "the picture jumps");
  // And let go it is what is seen, too.
  chase.holds(null);
  assert.equal(chase.steer, chase.at);
});

test("the mouse wins at once, against a wall too", () => {
  const { x, z } = wall(),
    p = skater(x, 0, z),
    cam = lens(),
    chase = new ChaseCamera(cam);
  chase.reset(0);
  for (let k = 0; k < 60; k++) chase.update(p, x, 0, z, DT, still, true);
  const back = -Math.sign(chase.at) * 0.05;
  let pulled = 0;
  for (let k = 0; k < 12; k++) {
    const at = chase.at;
    chase.update(p, x, 0, z, DT, { x: back, y: 0, used: true }, true);
    const by = chase.at - at;
    // Until it has understood it may pull a little the other way.
    if (Math.abs(by - back) > 1e-6) pulled++;
    assert.ok(by * back > 0, `${k}: it turns the other way`);
  }
  assert.ok(pulled < 3, `it pulled against the hand in ${pulled} pictures`);
  const at = chase.at;
  for (let k = 0; k < 60; k++) chase.update(p, x, 0, z, DT, still, true);
  assert.ok(
    Math.abs(chase.at - at) < 1e-6,
    "it does not stay where it was put",
  );
});

test("a place that is no number does not blind it", () => {
  world.useMap(MAPS[0].id);
  const p = skater(0, 0, 0),
    cam = lens(),
    chase = new ChaseCamera(cam);
  chase.reset(0);
  for (let k = 0; k < 20; k++) chase.update(p, 0, 0, 0, DT, still, true);
  for (const at of [
    [NaN, 0, 0],
    [0, 0, undefined],
  ])
    chase.update(p, ...at, DT, still, true);
  chase.update({ ...p, yaw: NaN }, 0, 0, 0, DT, still, true);
  for (let k = 0; k < 5; k++) chase.update(p, 0, 0, 0, DT, still, true);
  const { x, y, z } = cam.position;
  assert.ok(Math.hypot(x, y, z) < 9, `the lens is at ${x}, ${y}, ${z}`);
});

test("a post that is passing by does not pull it in", () => {
  let tried = 0;
  for (const m of MAPS) {
    world.useMap(m.id);
    for (const b of world.boxes) {
      if (b.base || b.top < 3 || Math.max(b.hx, b.hz) > CAMERA.thin) continue;
      // He rides along x, and the post comes between him and the lens.
      const z = b.z + 2;
      // No wall is near, nor any that it would see coming.
      let free = Math.max(Math.abs(b.x), Math.abs(b.z)) < 60;
      for (let x = b.x - 5; x <= b.x + 5 + 14 * CAMERA.sees; x += 0.5)
        free &&=
          world.clearance(x, 1.45, z, x, 2.5, z - 5.5, 0.35, CAMERA.thin) === 1;
      if (!free) continue;
      const cam = lens(),
        chase = new ChaseCamera(cam),
        p = skater(b.x - 4, 0, z, 0, { vx: 14, speed: 14 });
      chase.reset(0);
      let least = 9;
      for (; p.x < b.x + 4; p.x += 14 * DT) {
        chase.update(p, p.x, 0, z, DT, still, true);
        const at = cam.position;
        least = Math.min(least, Math.hypot(at.x - p.x, at.z - z));
      }
      assert.ok(least > 3.5, `${m.id}: ${least} m at the post ${b.id}`);
      tried++;
    }
  }
  assert.ok(tried > 5, `only ${tried} posts`);
  world.useMap(MAPS[0].id);
});

test("in an exchange it looks over a shoulder and stays on that side", () => {
  world.useMap(MAPS[0].id);
  const p = skater(0, 0, 0),
    foe = skater(0, 0, 1.9, Math.PI),
    cam = lens(),
    chase = new ChaseCamera(cam);
  foe.id = 1;
  p.id = 0;
  chase.others = [p, foe];
  chase.reset(0);
  let side = 0;
  for (let k = 0; k < 240; k++) {
    // He sways, and is a little to the left and to the right of him in turn.
    foe.x = Math.sin(k / 9) * 0.2;
    chase.update(p, 0, 0, 0, DT, still, true);
    if (k < 40) continue;
    const me = seen(cam, 0, 1.15, 0)[0],
      him = seen(cam, foe.x, 1.15, foe.z)[0];
    side ||= Math.sign(him - me);
    assert.ok((him - me) * side > 0.02, `${k}: ${him} is behind ${me}`);
  }
});

test("whoever has just gone down does not vanish behind his back", () => {
  world.useMap(MAPS[0].id);
  const p = skater(0, 0, 0, 0, { id: 0 }),
    foe = skater(0, 0, 1.9, Math.PI, { id: 1 }),
    cam = lens(),
    chase = new ChaseCamera(cam),
    apart = () => {
      chase.update(p, 0, 0, 0, DT, still, true);
      return seen(cam, foe.x, 0.6, foe.z)[0] - seen(cam, 0, 1.15, 0)[0];
    };
  chase.others = [p, foe];
  chase.reset(0);
  for (let k = 0; k < 90; k++) apart();
  const side = Math.sign(apart());
  Object.assign(foe, { hp: 0, ko: 2.3 });
  chase.fell(foe);
  for (; foe.ko > 0; foe.ko -= DT) {
    const off = apart() * side;
    assert.ok(off > 0.04, `${foe.ko} s before he is gone: ${off} beside him`);
  }
});

test("both are in the picture while somebody goes down", () => {
  world.useMap(MAPS[0].id);
  for (let a = 0; a < 6.28; a += 0.7) {
    const p = skater(0, 0, 0, 0, { vz: 10, speed: 10 }),
      b = skater(Math.sin(a) * 1.5, 0, Math.cos(a) * 1.5, 0, { hp: 0, ko: 1 }),
      cam = lens(),
      chase = new ChaseCamera(cam);
    chase.reset(0);
    for (let k = 0; k < 30; k++) chase.update(p, 0, 0, 0, DT, still, true);
    chase.fell(b);
    // The time stands still for .15 s and is slow for .42 s.
    for (let t = 0; t < 0.57; t += DT) {
      const slow = t < 0.15 ? 0 : 0.3 * DT;
      b.x += Math.sin(a) * 15 * slow;
      b.z += Math.cos(a) * 15 * slow;
      p.z += 10 * slow;
      chase.update(p, p.x, 0, p.z, DT, still, true);
      if (t < 0.2) continue;
      for (const q of [p, b]) {
        const [side, up] = seen(cam, q.x, 0.9, q.z);
        assert.ok(
          Math.abs(side) < 0.75 && Math.abs(up) < 0.85,
          `${a.toFixed(1)} rad, ${t.toFixed(2)} s: ${side}, ${up}`,
        );
      }
    }
  }
});

test("the look at the winner begins where the view is", () => {
  world.useMap(MAPS[0].id);
  for (let a = 0; a < 6.28; a += 0.7) {
    const p = skater(0, 0, 0, 0, { id: 0 }),
      b = skater(Math.sin(a) * 1.5, 0, Math.cos(a) * 1.5, 0, { hp: 0, ko: 2 }),
      cam = lens(),
      chase = new ChaseCamera(cam);
    chase.reset(0);
    let was = 0,
      pace = 0;
    // How far it turns in one picture, and what that is more than in the last.
    const jump = () => {
      chase.update(p, 0, 0, 0, DT, still, true);
      const { position: c, at } = cam,
        way = Math.atan2(at.x - c.x, at.z - c.z),
        turn = Math.atan2(Math.sin(way - was), Math.cos(way - was)),
        more = Math.abs(turn - pace);
      was = way;
      pace = turn;
      return more;
    };
    for (let k = 0; k < 30; k++) jump();
    chase.fell(b);
    chase.finale(true);
    // It may turn fast, but never all at once.
    for (let t = 0; t < FINALE.report; t += DT) {
      const by = jump();
      assert.ok(by < 0.08, `${a.toFixed(1)}, ${t} s: it jumps ${by} rad`);
    }
  }
});

test("in the end it stands before whoever has won, at the height of his chest, and he beside the report", () => {
  world.useMap(MAPS[0].id);
  for (const own of [true, false]) {
    const p = skater(0, 0, 0, 0.4),
      cam = lens(),
      chase = new ChaseCamera(cam);
    chase.reset(0.2);
    for (let k = 0; k < 30; k++) chase.update(p, 0, 0, 0, DT, still, own);
    chase.finale(true);
    for (let t = 0; t < FINALE.report; t += DT)
      chase.update(p, 0, 0, 0, DT, still, own);
    // He has turned round to it: his face is where his back was.
    const at = cam.position,
      off = Math.atan2(at.x, at.z) - (p.yaw + Math.PI),
      far = Math.hypot(at.x, at.z);
    assert.ok(Math.cos(off) > 0.6, `${off} rad beside his face`);
    assert.ok(at.y > 1 && at.y < 1.6, `${at.y} m high`);
    assert.ok(far > 2.8 && far < 4, `${far} m away`);
    const [side, up] = seen(cam, 0, 1.15, 0);
    assert.ok(side > 0.3 && side < 0.6 && Math.abs(up) < 0.3, `${side}, ${up}`);
  }
});
