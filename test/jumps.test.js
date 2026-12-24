// Nothing on a body jumps: what a picture shows is what the ones before and
// after it lead to. Each of these did, in matches.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { boxes } from "../src/core/world.js";
import { startMove } from "../src/combat/combat.js";
import { Stage, STEP, WHO, jointsOf, at } from "./stage.js";

const { abs, min, max, sin, cos } = Math;
// How far the worst picture is from what those round it lead to: of a list of
// places, one for each picture.
const odd = (list) => {
  let most = 0;
  const [a, b, c] = [0, 1, 2].map(() => new T.Vector3());
  for (let i = 3; i < list.length; i++) {
    a.copy(list[i - 2]).sub(list[i - 3]);
    b.copy(list[i - 1]).sub(list[i - 2]);
    c.copy(list[i]).sub(list[i - 1]);
    most = max(most, b.sub(a.add(c).multiplyScalar(0.5)).length());
  }
  return most;
};
// Every joint against the hips, and which way the trunk points.
const noted = (a, to) => {
  a.root.updateMatrixWorld(true);
  const J = jointsOf(a),
    hips = at(J.hips);
  for (const k in J) if (k !== "hips") (to[k] ??= []).push(at(J[k]).sub(hips));
  const [r, l] = a.limbs;
  (to.trunk ??= []).push(
    at(r.arm).add(at(l.arm)).multiplyScalar(0.5).sub(hips).normalize(),
  );
};
const worst = (seen) =>
  Object.entries(seen)
    .filter(([k]) => k !== "trunk")
    .map(([k, list]) => [odd(list), k])
    .sort((p, q) => q[0] - p[0])[0];
// Someone who is where the test has him: `each(a, t)` sets how he is and goes.
const driven = (id, hz, each) => {
  const s = new Stage({ hz }),
    a = s.alone(id, 14);
  let t = 0;
  s.step = () => {
    a.px = a.x;
    a.py = a.y;
    a.pz = a.z;
    each(a, t);
    a.x += a.vx * STEP;
    a.y += a.vy * STEP;
    a.z += a.vz * STEP;
    t += STEP;
  };
  return [s, a];
};
const onWall = (a, side) =>
  Object.assign(a, { mode: "wall", wnx: side, wnz: 0, wt: 14 * side });

test("off a wall the body comes upright, and does not roll over in a picture", () => {
  for (const id of WHO.keys())
    for (const side of [1, -1]) {
      const s = new Stage({ hz: 120, map: "harbor" }),
        a = s.alone(id),
        I = a.intent,
        seen = {};
      // Up the side of the ship, off it, and round again to where the wall was:
      // half a second later he leans over to that side.
      s.put(a, 17 * side, 28);
      a.bot = false;
      a.yaw = side * (Math.PI / 2 - 0.12);
      a.speed = 17;
      a.vx = 17 * sin(a.yaw);
      a.vz = 17 * cos(a.yaw);
      let n = 0,
        off = 0;
      s.before = () => {
        n++;
        I.push = true;
        I.jump = n === 10;
        I.jumpHeld = n >= 10 && n < 34;
        I.steer = n > 34 ? -side : 0;
        if (a.mode === "wall") off = 1;
        else if (off && a.mode === "air") off++;
      };
      s.run(1.5, () => off > 20 && off < 50 && noted(a, seen));
      assert.ok(off > 50, `${WHO[id]}, ${side}: no flight off the wall`);
      const by = (odd(seen.trunk) * 180) / Math.PI;
      assert.ok(by < 1, `${WHO[id]}, ${side}: ${by.toFixed(1)} degrees`);
    }
});
test("from a wall to the one across the body comes up in between", () => {
  for (const id of WHO.keys()) {
    const [s, a] = driven(id, 60, (a, t) => {
      if (!t) a.y = a.py = 6;
      onWall(a, t < 0.6 ? 1 : -1);
      a.wallAge = t % 0.6;
      a.vx = 0;
    });
    const seen = {};
    s.run(0.5);
    s.run(0.6, () => noted(a, seen));
    const by = (odd(seen.trunk) * 180) / Math.PI;
    assert.ok(by < 25, `${WHO[id]}: ${by.toFixed(1)} degrees at once`);
  }
});
test("a leg does not jump past the end of a wall", () => {
  for (const hz of [60, 120]) {
    const s = new Stage({ hz }),
      a = s.alone(0),
      seen = {};
    // Past a ramp of the district, with boost.
    s.put(a, 25, -30, 24);
    s.before = () => {
      a.power = 100;
      Object.assign(a.intent, { push: true, boost: true });
    };
    s.run(1.6, () => noted(a, seen));
    const [by, k] = worst(seen);
    assert.ok(by < 0.18, `${k} by ${by.toFixed(2)} m at ${hz} pictures`);
  }
});
test("a hand on a wall is let go softly when the wall ends", () => {
  for (const id of WHO.keys()) {
    const s = new Stage(),
      a = s.alone(id),
      arm = s.anims[id].body.arms[1],
      all = [...boxes],
      hand = [];
    // Thrown at the long wall of the district, which is gone when he is on it.
    s.put(a, 50, -30, 13);
    s.run(0.3);
    a.dodgeT = 0.24;
    let left = 9,
      gone = 0;
    s.before = () => left-- > 0 && (a.vx = 15);
    s.run(1.2, () => {
      if (gone && gone++ > 14) return;
      a.root.updateMatrixWorld(true);
      const J = jointsOf(a);
      hand.push(at(J.leftHand).sub(at(J.hips)));
      if (!gone && arm.flat > 0.9) ((gone = 1), (boxes.length = 0));
    });
    boxes.push(...all);
    assert.ok(gone, `${WHO[id]} has no hand on the wall`);
    const by = odd(hand.slice(-16));
    assert.ok(by < 0.2, `${WHO[id]}: ${by.toFixed(2)} m in a picture`);
  }
});
test("a heavy blow at somebody beside a rail leaves the skates on it", () => {
  for (const id of WHO.keys()) {
    const [s, a] = driven(id, 60, (a) => {
        a.mode = "grind";
        a.railId = 0;
        a.vx = a.vy = 0;
        if (a.move && (a.mt += STEP) > a.move.w + a.move.a + 0.2) a.move = null;
      }),
      b = s.team[(id + 1) % 4];
    a.y = a.py = 2;
    b.hp ||= 100;
    s.shown = [a, b];
    s.before = () => {
      s.put(b, a.x + 1.5, a.z + 0.4, 14);
      b.y = b.py = a.y;
    };
    s.run(0.6);
    startMove(a, "heavy", s.sim, a.intent);
    let off = 0;
    s.run(0.5, () => {
      a.root.updateMatrixWorld(true);
      const J = jointsOf(a);
      off = max(
        off,
        min(...["rightFoot", "leftFoot"].map((k) => abs(at(J[k]).x - a.rx))),
      );
    });
    assert.ok(off < 0.15, `${WHO[id]}: ${off.toFixed(2)} m beside it`);
  }
});
test("the arm with a weapon works in a hard bend as well", () => {
  for (const id of WHO.keys())
    for (const [gear, far] of [
      ["BAT", 0.08],
      ["STICK", 0.09],
      ["BOOMERANG", 0.125],
    ])
      for (const turn of [1.9, -1.9]) {
        const s = new Stage(),
          a = s.alone(id, 24),
          way = [];
        a.gear = gear;
        s.hold(a, 24, turn);
        s.run(2);
        s.run(1.4, () => {
          a.root.updateMatrixWorld(true);
          const { arm, hand } = a.limbs[0];
          // As the trunk sees it.
          way.push(
            jointsOf(a)
              .head.parent.worldToLocal(at(hand))
              .sub(jointsOf(a).head.parent.worldToLocal(at(arm))),
          );
        });
        const box = new T.Box3().setFromPoints(way).getSize(new T.Vector3()),
          by = box.length();
        assert.ok(by > far, `${WHO[id]}, ${gear}, ${turn}: ${by.toFixed(3)} m`);
      }
});
