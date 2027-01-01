// How they skate and stop: what a player looks at most of the time. Each of the
// four does it in a way of his or her own, so all of them are looked at.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { ANIM, COMBAT, DODGE, MOVE } from "../src/core/config.js";
import { groundAt } from "../src/core/world.js";
import { Stage, STEP, WHO, jointsOf, at } from "./stage.js";

const { abs, max, min, hypot, sin, cos, exp } = Math,
  ALL = [0, 1, 2, 3];
// A skater at `v` metres a second who has been doing so for a while, and what
// `each` step does to him on top of it.
function rolling(id, v, turn = 0, each = null) {
  const s = new Stage(),
    a = s.alone(id, v);
  s.hold(a, v, turn);
  s.also = (f) => {
    const step = s.step;
    s.step = () => (step(), f(a));
  };
  if (each) s.also(each);
  s.run(1.4);
  return { s, a, J: jointsOf(a), m: s.anims[id].motion };
}
// Where a joint is, seen from the skater: to his left, up, ahead.
function from(a, joint) {
  const p = at(joint),
    x = p.x - a.rx,
    z = p.z - a.rz;
  return [
    x * cos(a.yaw) - z * sin(a.yaw),
    p.y - a.ry,
    x * sin(a.yaw) + z * cos(a.yaw),
  ];
}
const burns = (a) => (a.boosting = true);
// The game's own way of losing speed, for `rate` a second.
const slows = (s, a, rate) => {
  let v = a.speed;
  s.step = () => {
    v *= exp(-rate(v) * STEP);
    a.px = a.x;
    a.pz = a.z;
    a.vx = v * sin(a.yaw);
    a.vz = v * cos(a.yaw);
    a.speed = v;
    a.x += a.vx * STEP;
    a.z += a.vz * STEP;
  };
};

test("with boost there is a push every .4 to .5 seconds, for as long as it burns", () => {
  for (const id of ALL) {
    const { s, a, J } = rolling(id, 25, 0, burns),
      out = [];
    s.run(4, (t) => {
      a.root.updateMatrixWorld(true);
      out.push([t, from(a, J.hips)[0] - from(a, J.rightFoot)[0]]);
    });
    // How often the right skate goes out past the middle of its way.
    const w = out.map((q) => q[1]),
      half = (max(...w) + min(...w)) / 2,
      goes = out.filter((q, i) => i && w[i - 1] < half && w[i] >= half);
    const push =
      (goes.at(-1)[0] - goes[0][0]) / (goes.length - 1) / 2 || Infinity;
    assert.ok(
      push > 0.38 && push < 0.5,
      `${WHO[id]} pushes every ${push.toFixed(2)} s`,
    );
  }
});

test("whoever turns round at a walk does not run on the spot", () => {
  for (const id of ALL) {
    const { s, a } = rolling(id, 5, 0, () => {});
    // Back the other way as hard as the game does it.
    s.step = () => {
      a.px = a.x;
      a.pz = a.z;
      a.vz = max(-16, a.vz - 42 * STEP);
      a.speed = abs(a.vz);
      a.z += a.vz * STEP;
    };
    let most = 0;
    s.run(0.6, () => (most = max(most, s.anims[id].motion.pace)));
    assert.ok(most < 3.6, `${WHO[id]}: ${most.toFixed(1)} rounds a second`);
  }
});

test("a fast bend is worked, not held like a statue", () => {
  for (const id of ALL) {
    const { s, a, J } = rolling(id, 26, 0, burns);
    s.hold(a, 26, 1.3);
    s.also(burns);
    let last = null,
      way = 0,
      time = 0;
    s.run(1, (t) => {
      a.root.updateMatrixWorld(true);
      const hips = from(a, J.hips),
        now = [J.head, J.rightHand, J.leftHand, J.rightFoot, J.leftFoot].map(
          (j) => from(a, j).map((x, i) => x - hips[i]),
        );
      if (last && t > 0.5) {
        for (let k = 0; k < now.length; k++)
          way += hypot(...now[k].map((x, i) => x - last[k][i])) / now.length;
        time += STEP;
      }
      last = now;
    });
    assert.ok(
      way / time > 1,
      `${WHO[id]} moves only ${(way / time).toFixed(2)} m/s within the body`,
    );
  }
});

test("a dodge to a side is one low arc", () => {
  for (const id of ALL)
    for (const side of [1, -1]) {
      const { s, a, J } = rolling(id, 14);
      a.dodgeT = DODGE.time;
      a.dodgeX = side * DODGE.speed;
      a.dodgeZ = 0;
      s.also(() => {
        a.dodgeT = max(0, a.dodgeT - STEP);
        a.x += ((a.dodgeX * a.dodgeT) / DODGE.time) * STEP;
      });
      let top = -9,
        low = 9,
        hips = 0;
      s.run(0.42, (t) => {
        a.root.updateMatrixWorld(true);
        if (t < 0.083) return;
        const y = from(a, J.head)[1];
        top = max(top, y);
        low = min(low, y);
        if (t > 0.117 && t < 0.35) hips = max(hips, from(a, J.hips)[1]);
      });
      const who = `${WHO[id]}, to the ${side > 0 ? "left" : "right"}`;
      assert.ok(
        top - low < 0.38,
        `${who}: the head goes up and down ${(top - low).toFixed(2)} m`,
      );
      assert.ok(hips < 0.64, `${who}: the hips are up at ${hips.toFixed(2)} m`);
    }
});

test("in a brake the fists of the guard go down with the head", () => {
  for (const id of ALL) {
    const { s, a, J } = rolling(id, 16);
    a.guard = true;
    a.parry = COMBAT.parry;
    a.parryAge = 0;
    slows(s, a, () => 4.8);
    s.also = null;
    const step = s.step;
    s.step = () => {
      a.parry = max(0, a.parry - STEP);
      a.parryAge += STEP;
      step();
    };
    let over = -9;
    s.run(0.6, (t) => {
      a.root.updateMatrixWorld(true);
      if (t < 0.07) return;
      const head = from(a, J.head)[1];
      over = max(
        over,
        from(a, J.rightHand)[1] - head,
        from(a, J.leftHand)[1] - head,
      );
    });
    assert.ok(
      over < 0.13,
      `${WHO[id]} has a fist ${(over * 100).toFixed(0)} cm over the jaw`,
    );
  }
});

test("Bo and Vale roll out with their hands down, and stand when the skates do", () => {
  for (const id of [1, 3]) {
    const { s, a, J } = rolling(id, 15);
    a.intent = { rest: true };
    slows(s, a, (v) => (v < MOVE.glideStop ? 9 : MOVE.glide));
    let level = 9,
      there = null,
      end = null;
    s.run(2.4, () => {
      a.root.updateMatrixWorld(true);
      const r = from(a, J.rightHand),
        l = from(a, J.leftHand),
        now = [from(a, J.hips)[1], from(a, J.head)[1]];
      // Two arms at the same height, both far out, are a scarecrow's.
      if (a.speed < 7 && a.speed > 3.5) level = min(level, abs(r[1] - l[1]));
      if (a.speed < 0.3) there ??= now;
      end = now;
    });
    assert.ok(level > 0.12, `${WHO[id]}: hands level to ${level.toFixed(2)} m`);
    for (const i of [0, 1])
      assert.ok(
        end[i] - there[i] < 0.05,
        `${WHO[id]} gets up ${(end[i] - there[i]).toFixed(2)} m after he stands`,
      );
  }
});

// A lean, a blow or a wall close by has a body drawn a little beside the place that
// the rules have for it, and on a ramp the ground is higher there, or lower.
test("in a match skates stand on ramps as they do on level ground", () => {
  const P = new T.Vector3(),
    off = [];
  for (const map of ["district", "drain", "shrine", "harbor"]) {
    const s = new Stage({ bots: true, map, seed: 5 }),
      since = [0, 0, 0, 0];
    s.run(45, () => {
      for (const a of s.team) {
        const { body, motion: m } = s.anims[a.id];
        since[a.id] = a.hp && a.mode === "ground" ? since[a.id] + 1 : 0;
        if (since[a.id] < 12 || !m.tilted) continue;
        for (const l of body.legs) {
          if (l.plant < 0.9) continue;
          P.copy(l.c).applyQuaternion(m.root).add(m.at);
          const under = groundAt(P.x, P.z, P.y + 0.3);
          // A foot over an edge has nothing to stand on.
          if (abs(under - groundAt(a.x, a.z, a.y + 0.3)) > 0.5) continue;
          off.push(abs(P.y - under));
        }
      }
    });
  }
  off.sort((p, q) => p - q);
  const most = off[(off.length * 0.98) | 0];
  assert.ok(off.length > 400, "they were on ramps");
  // Other seeds had from 2 to 9 cm, with old and new physics alike.
  assert.ok(most < 0.1, `${(most * 100).toFixed(0)} cm off a ramp`);
});

// A leg that is just short enough to lift its heel must not change its mind in
// every picture.
test("whoever stands on a ramp stands still", () => {
  const P = new T.Vector3(),
    by = [];
  for (const map of ["district", "drain", "shrine", "harbor"]) {
    const s = new Stage({ map }),
      slope = (x, z) =>
        hypot(
          groundAt(x + 0.1, z, 30) - groundAt(x - 0.1, z, 30),
          groundAt(x, z + 0.1, 30) - groundAt(x, z - 0.1, 30),
        ) / 0.2;
    for (let i = 0, n = 0; n < 16; i++) {
      const x = ((i * 7919) % 1500) / 10 - 75,
        z = ((i * 7561) % 1500) / 10 - 75;
      if (abs(slope(x, z) - 0.4) > 0.25) continue;
      const a = s.alone(n++ % 4, 0),
        J = Object.entries(jointsOf(a)),
        was = {},
        // How far each joint went in the picture before.
        way = {};
      s.step = () => {};
      s.put(a, x, z);
      a.y = a.py = groundAt(x, z, 30);
      a.yaw = n * 0.9;
      s.run(3, (t) => {
        a.root.updateMatrixWorld(true);
        for (const [k, joint] of J) {
          at(joint, P);
          const now = was[k] && P.clone().sub(was[k]);
          if (t > 1.5) by.push([now.distanceTo(way[k]), WHO[a.id], k, map]);
          was[k] = P.clone();
          way[k] = now;
        }
      });
    }
  }
  const [most, who, joint, map] = by.reduce((p, q) => (q[0] > p[0] ? q : p));
  assert.ok(
    most < 0.04,
    `${map}: ${joint} of ${who} jumps ${most.toFixed(3)} m`,
  );
});

// What hangs free, kneels, falls or is just taking off has no plan for the ground
// that it happens to be over.
test("wheels stay out of the ground in jumps, falls and slams, and out of walls", () => {
  const P = new T.Vector3(),
    deep = [],
    knees = [],
    walls = [],
    steps = [];
  for (const map of ["district", "drain", "shrine", "harbor"]) {
    const s = new Stage({ bots: true, map, seed: 31 }),
      was = s.team.map(() => ({ mode: "", up: 0 }));
    s.run(60, () => {
      for (const a of s.team) {
        const { body, motion: m } = s.anims[a.id],
          w = was[a.id],
          up = m.at.y - m.sim.y;
        // Whoever is drawn beside his place comes down to the slope that is there.
        if (a.hp && a.mode === "ground" && w.mode === "air" && !m.snap)
          if (abs(m.up) > 0.06) steps.push(abs(up - w.up));
        w.mode = a.hp ? a.mode : "";
        w.up = up;
        // How far the lower wheel is off the wall that he rides, and off the
        // ground. The last bit of the way to a wall the whole of him is moved.
        const { wnx, wnz } = a,
          rest = ANIM.reach.wall * (1 - m.s[12] * (m.wx * wnx + m.wz * wnz));
        let off = 9,
          low = 9;
        for (let i = 0; i < 2; i++) {
          const l = body.legs[i];
          for (const end of [-1, 1]) {
            P.set(0, 0, end * body.wheel).add(body.sole[i]);
            P.applyQuaternion(l.qf).add(l.a).applyQuaternion(m.root).add(m.at);
            low = min(low, P.y - groundAt(P.x, P.z, m.sim.y + 0.1));
            P.sub(m.sim);
            off = min(off, P.x * wnx + P.z * wnz + rest);
          }
        }
        if (a.hp && a.mode === "wall") walls.push(off);
        if (!a.hp || !(a.mode === "air" || a.down)) continue;
        // Not beside a roof or a kerb: there it hangs next to it.
        const h = groundAt(m.sim.x, m.sim.z, m.sim.y);
        if (m.sim.y - h > 1.2) continue;
        deep.push(low);
        // A knee has its thickness, and a pad.
        if (a.mode === "ground" && !m.tilted)
          for (const l of body.legs) knees.push(l.k.y / body.size);
      }
    });
  }
  const share = deep.filter((y) => y < -0.08).length / deep.length;
  steps.sort((p, q) => p - q);
  const step = steps[steps.length >> 1];
  assert.ok(deep.length > 3000 && steps.length > 8, "they jumped and fell");
  assert.ok(share < 0.02, `${(share * 100).toFixed(1)} % in the ground`);
  walls.sort((p, q) => p - q);
  const wall = walls[(walls.length * 0.05) | 0];
  assert.ok(wall > -0.025, `a wheel ${(-wall * 100).toFixed(0)} cm in a wall`);
  knees.sort((p, q) => p - q);
  const knee = knees[(knees.length * 0.05) | 0];
  assert.ok(knee > 0.065, `a knee ${(knee * 100).toFixed(0)} cm up`);
  assert.ok(step < 0.1, `${(step * 100).toFixed(0)} cm up at a landing`);
});
test("wheels stay out of a wall, whether he runs up it or rides along", () => {
  const P = new T.Vector3();
  for (const id of ALL)
    for (const along of [0, 14]) {
      const s = new Stage(),
        a = s.alone(id, 11);
      s.step = () => {
        Object.assign(a, { px: a.x, py: a.y, pz: a.z });
        Object.assign(a, { mode: "wall", wnx: 1, wnz: 0, wt: along });
        a.vx = 0;
        a.vy = along ? 0 : 11;
        a.vz = -along;
        a.y += a.vy * STEP;
        a.z += a.vz * STEP;
      };
      s.run(0.3);
      let low = 9;
      s.run(1, () => {
        const { body, motion: m } = s.anims[id];
        for (let i = 0; i < 2; i++)
          for (const end of [-1, 1]) {
            const l = body.legs[i];
            P.set(0, 0, end * body.wheel).add(body.sole[i]);
            P.applyQuaternion(l.qf).add(l.a).applyQuaternion(m.root).add(m.at);
            low = min(low, P.x - m.sim.x);
          }
      });
      const how = along ? "along" : "up";
      assert.ok(low > -0.02, `${WHO[id]} ${how}: ${(low * 100).toFixed(1)} cm`);
      assert.ok(low < 0.03, `${WHO[id]} ${how} never touches it`);
    }
});
