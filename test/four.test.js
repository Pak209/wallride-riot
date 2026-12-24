// Four people, and not one skater in four outfits: whatever they do most, the
// same limb of two of them does not go the same way, however the one is shifted
// against the other, or changed over left for right.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Stage, STEP, WHO, at } from "./stage.js";

const { abs, min, max, acos, atan2, PI } = Math,
  LIMBS = ["trunk", "thigh", "thigh", "upper", "upper", "fore", "fore"],
  OTHER = [0, 2, 1, 4, 3, 6, 5];
// Which way the limbs of a skater point, right one first.
function limbsOf(a) {
  a.root.updateMatrixWorld(true);
  const [r, l] = a.limbs.map(({ leg, knee, arm, elbow, hand }) =>
      [leg, knee, arm, elbow, hand].map((o) => at(o)),
    ),
    way = (p, q) => q.clone().sub(p).normalize(),
    hips = at(a.limbs[0].leg.parent),
    neck = r[2].clone().add(l[2]).divideScalar(2);
  return [
    way(hips, neck),
    ...[r, l].map((x) => way(x[0], x[1])),
    ...[r, l].map((x) => way(x[2], x[3])),
    ...[r, l].map((x) => way(x[3], x[4])),
  ];
}
// Pictures of all four doing the same, `n` of them.
const film = (play, n) =>
  WHO.map((_, id) => {
    const s = new Stage(),
      a = s.alone(id),
      list = [];
    play(s, a);
    for (let i = 0; i < n; i++) {
      s.frame();
      list.push(limbsOf(a));
    }
    return list;
  });
// The angle between the same limb of two of them, each kind on average, where
// the two are most alike: `ahead` pictures one may be ahead of the other.
function apart(p, q, ahead) {
  let best = null;
  for (const over of [false, true])
    for (let by = 0; by <= ahead; by++) {
      const sum = { trunk: 0, thigh: 0, upper: 0, fore: 0 },
        n = min(p.length, q.length - by);
      for (let i = 0; i < n; i++)
        LIMBS.forEach((name, k) => {
          const v = q[i + by][over ? OTHER[k] : k],
            u = p[i][k],
            c = (over ? -1 : 1) * u.x * v.x + u.y * v.y + u.z * v.z;
          sum[name] +=
            (acos(max(-1, min(1, c))) * 180) /
            PI /
            n /
            (name === "trunk" ? 1 : 2);
        });
      sum.all = sum.trunk + sum.thigh + sum.upper + sum.fore;
      if (!best || sum.all < best.all) best = sum;
    }
  return best;
}
function between(films, ahead) {
  const mean = { trunk: 0, thigh: 0, upper: 0, fore: 0 };
  for (let i = 0; i < 4; i++)
    for (let j = i + 1; j < 4; j++) {
      const d = apart(films[i], films[j], ahead);
      for (const k in mean) mean[k] += d[k] / 6;
    }
  return mean;
}
const glide = (v) => (s, a) => {
    s.hold(a, v);
    s.run(1.5);
  },
  boost = (s, a) => {
    s.hold(a, 24);
    a.boosting = true;
    s.run(2);
  },
  jump = (s, a) => {
    s.hold(a, 14);
    s.run(1.5);
    const go = s.step;
    a.mode = "air";
    a.vy = 9;
    s.step = () => {
      go();
      a.y += a.vy * STEP;
      a.vy -= 20 * STEP;
    };
    s.run(0.08);
  },
  wall = (s, a) => {
    s.hold(a, 16);
    s.run(1);
    const go = s.step;
    Object.assign(a, { mode: "wall", wnx: -1, wnz: 0, wt: 16, wallAge: 0 });
    a.y = 3;
    s.step = () => {
      go();
      a.wallAge += STEP;
    };
    s.run(0.3);
  };
const shown = (d) =>
  Object.entries(d)
    .map(([k, v]) => `${k} ${v.toFixed(1)}`)
    .join(", ");
// Degrees that there have to be at least. As one skater in four outfits they had
// 3 to 8 for the trunk, 13 to 24 for the upper arm and 27 to 42 for the forearm.
for (const [name, play, n, ahead, least] of [
  ["in the stride", glide(12), 130, 62, { trunk: 9, upper: 22, fore: 50 }],
  ["at full speed", glide(18), 130, 62, { trunk: 10, upper: 27, fore: 55 }],
  ["with boost", boost, 130, 62, { trunk: 8, thigh: 8, upper: 25, fore: 50 }],
  ["on the way up", jump, 16, 0, { trunk: 11, thigh: 25, upper: 36, fore: 42 }],
  ["on a wall", wall, 90, 50, { trunk: 20, upper: 40, fore: 42 }],
])
  test(`the four are four people ${name}`, () => {
    const d = between(film(play, n + ahead), ahead);
    for (const k in least)
      assert.ok(d[k] > least[k], `${k}: one is like the other (${shown(d)})`);
  });

// And each of them is somebody. How far the trunk is bent, how far the hands
// swing and how far out they come says who it is, from behind, at once.
test("Kiri is compact, Bo low and wide, Juno upright, and Vale trails an arm", () => {
  const p = new T.Vector3(),
    [kiri, bo, juno, vale] = WHO.map((_, id) => {
      const s = new Stage(),
        a = s.alone(id),
        ends = [9, -9, 9, -9];
      let bent = 0,
        wide = 0;
      s.hold(a, 16);
      s.run(1.5);
      for (let i = 0; i < 90; i++) {
        s.frame();
        const [trunk] = limbsOf(a),
          hips = at(a.limbs[0].leg.parent);
        bent += (atan2(trunk.z, trunk.y) * 180) / PI / 90;
        a.limbs.forEach(({ hand }, k) => {
          at(hand, p).sub(hips);
          ends[2 * k] = min(ends[2 * k], p.z);
          ends[2 * k + 1] = max(ends[2 * k + 1], p.z);
          wide = max(wide, abs(p.x));
        });
      }
      return { bent, wide, right: ends[1] - ends[0], left: ends[3] - ends[2] };
    });
  assert.ok(kiri.right < 0.65 && kiri.left < 0.65, "Kiri's arms stay close");
  for (const other of [kiri, juno, vale]) {
    assert.ok(bo.bent > other.bent + 7, "nobody bends as low as Bo");
    assert.ok(bo.wide > other.wide, "nobody's arms come as far out as Bo's");
  }
  for (const other of [kiri, bo, vale])
    assert.ok(juno.bent < other.bent - 4, "nobody is as upright as Juno");
  assert.ok(juno.left < juno.right / 3, "Juno's left hand lies on her back");
  assert.ok(vale.left < vale.right * 0.75, "Vale's left arm trails");
});
