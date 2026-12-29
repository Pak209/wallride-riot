// Hair and cloth follow the body by physics, src/animation/sway.js. Nothing in a
// match hangs on them, so nothing else would notice if they shook, went through
// the skater or were gone. These tests move the packed bodies about by hand.
import { test } from "node:test";
import assert from "node:assert/strict";
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import * as T from "three";
import { GltfAnimator } from "../src/animation/gltf.js";
import { RetargetAnimator } from "../src/animation/retarget.js";
import { Strands } from "../src/animation/sway.js";
import { SWAY } from "../src/core/config.js";
import { Sim } from "../src/core/sim.js";
import { LIMIT, RADIUS, boxes, groundAt, wedges } from "../src/core/world.js";
import { NAMES, load, skater } from "./rigs.js";
import { Stage } from "./stage.js";

const { sin, cos, hypot, max, min, PI } = Math;
// A body with what hangs on it. It looks along +z.
async function body(name) {
  const model = await load(name),
    root = new T.Group();
  model.scale.setScalar(1.1);
  if (name !== "kiri") model.rotation.y = PI;
  root.add(model);
  root.updateMatrixWorld(true);
  const strands = new Strands(model);
  return {
    root,
    model,
    strands,
    list: strands.list,
    // The air starts over, so that two runs are blown about alike.
    calm() {
      strands.time[0] = 0;
      for (const s of strands.list) s.beat[0] = 0;
    },
    // Stands at a place, turned about the upright, bent forward and to its left.
    stand(dt, x, y, z, yaw = 0, pitch = 0, roll = 0) {
      root.position.set(x, y, z);
      root.rotation.set(pitch, yaw, roll, "YXZ");
      root.updateMatrixWorld(true);
      strands.update(dt, root.position);
    },
    // The same high above the map, where nothing is in the way.
    go(dt, x, y, z, ...turn) {
      this.stand(dt, x, y + 100, z, ...turn);
    },
    // The end of a strand from where it hangs, as the body sees it.
    end(way) {
      const s = strands.list.find((s) => s.bones[0].userData.sway === way);
      return tip(s)
        .sub(s.bones[0].getWorldPosition(new T.Vector3()))
        .applyQuaternion(root.quaternion.clone().invert());
    },
  };
}
// Where a strand ends, or one of its links.
const tip = (s, j = s.n - 1) =>
  s.bones[j].localToWorld(
    s.bones[j + 1]?.position.clone() ??
      new T.Vector3(...s.bones[0].userData.tip),
  );
// How far a link is turned from how it was made, in degrees.
const turned = (o) =>
  (2 * Math.acos(min(1, Math.abs(o.quaternion.w))) * 180) / PI;
const all = await Promise.all(NAMES.map(body)),
  [kiri, bo, juno, vale] = all;
// Sets off from rest above the origin.
const place = (b, ...at) => b.go(1, 0, 0, 0, ...at);
const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];

test("hair and cloth hang quietly as they were made", () => {
  for (const b of all) {
    place(b);
    let most = 0,
      last = b.list.map((s) => tip(s)),
      way = 0;
    for (let i = 0; i < 600; i++) {
      b.go(1 / 60, 0, 0, 0);
      for (const s of b.list)
        for (const o of s.bones) most = max(most, turned(o));
      const now = b.list.map((s) => tip(s));
      way = max(way, ...now.map((p, k) => p.distanceTo(last[k])));
      last = now;
    }
    assert.ok(most < 5, `turned by ${most} degrees while it stands`);
    assert.ok(way < 0.001, `moves ${way} m in a frame while it stands`);
    // The air is never quite still.
    assert.ok(way > 1e-6);
  }
});
test("they trail behind, go on when the body stops, and come to rest", () => {
  const run = (b, way, axis = "z") => {
    place(b);
    const rest = b.end(way)[axis];
    let z = 0,
      far = 0,
      back = 0,
      still = 0;
    for (let i = 0; i < 120; i++) b.go(1 / 60, 0, 0, (z += 18 / 60));
    const trail = b.end(way)[axis] - rest;
    for (let i = 0; i < 150; i++) {
      b.go(1 / 60, 0, 0, (z += 0.3 * 0.8 ** i));
      const off = b.end(way)[axis] - rest;
      far = max(far, off);
      back = min(back, off);
      if (Math.abs(off) > 0.02) still = i / 60;
    }
    return { trail, far, back, still };
  };
  const tail = run(kiri, "Tail");
  assert.ok(tail.trail < -0.15, `${tail.trail} m behind at 18 m/s`);
  assert.ok(tail.far > 0.03, `only ${tail.far} m on after a stop`);
  assert.ok(tail.still < 1.2, `${tail.still} s until it hangs still`);
  for (const [b, way] of [
    [juno, "Bob"],
    [bo, "Hem"],
    [vale, "Hem"],
  ]) {
    const r = run(b, way);
    assert.ok(r.trail < -0.008, `${way}: ${r.trail} m behind at 18 m/s`);
    assert.ok(r.still < 1, `${way}: ${r.still} s until it hangs still`);
  }
  for (const [b, way] of [
    [kiri, "Scarf"],
    [vale, "Strap"],
    [bo, "LeftFlap"],
  ]) {
    const r = run(b, way);
    assert.ok(r.far > 0.008, `${way}: only ${r.far} m on after a stop`);
    assert.ok(r.still < 1.5, `${way}: ${r.still} s until it hangs still`);
  }
});
test("at speed one sees that they are loose", () => {
  for (const [b, ...ways] of [
    [juno, "Bob", "Wing"],
    [bo, "LeftFlap", "RightFlap", "LeftSide", "RightSide", "Hem"],
    [vale, "LeftFlap", "RightFlap", "LeftSide", "RightSide", "Hem"],
  ]) {
    place(b);
    const rest = ways.map((w) => b.end(w)),
      out = ways.map(() => []);
    for (let i = 0; i < 360; i++) {
      b.go(1 / 60, 0, 0, (i * 18) / 60);
      if (i >= 120)
        for (const [k, w] of ways.entries())
          out[k].push(b.end(w).distanceTo(rest[k]));
    }
    for (const [k, w] of ways.entries()) {
      // It stands off, and it moves: what lies at its stop looks like a board.
      const off = mid(out[k]);
      assert.ok(off > 0.04, `${w}: ${off} m from the body at 18 m/s`);
      const way = max(...out[k]) - min(...out[k]);
      assert.ok(way > 0.01, `${w}: moves by ${way} m at 18 m/s`);
    }
    // And each part by itself, or a jacket would open like an umbrella.
    if (ways.length < 5) continue;
    for (const [k, j] of [
      [0, 2],
      [1, 3],
      [2, 4],
    ]) {
      const apart = max(...out[k].map((v, i) => Math.abs(v - out[j][i])));
      assert.ok(apart > 0.045, `${ways[k]} and ${ways[j]}: ${apart} m apart`);
    }
  }
});
test("a ponytail does not pump with every stride", () => {
  const neck = kiri.model.getObjectByName("Head").parent,
    was = neck.position.clone(),
    up = [];
  place(kiri);
  // The head goes to and fro and up and down, as in full skating.
  for (let i = 0; i < 480; i++) {
    const t = (i / 60) * 2 * PI * 1.1;
    neck.position.set(
      was.x + 0.05 * sin(t),
      was.y + 0.04 * sin(2 * t),
      was.z + 0.05 * sin(2 * t + 1),
    );
    kiri.go(1 / 60, 0, 0, (i * 18) / 60);
    const e = kiri.end("Tail");
    if (i >= 120) up.push((Math.atan2(-e.z, -e.y) * 180) / PI);
  }
  neck.position.copy(was);
  const way = max(...up) - min(...up);
  assert.ok(mid(up) > 40, `${mid(up)} degrees from straight down at 18 m/s`);
  assert.ok(way < 16, `goes up and down by ${way} degrees`);
});
test("in a long fall it streams and is never a column", () => {
  const tail = kiri.list.find((s) => s.bones[0].userData.sway === "Tail"),
    { reach } = SWAY.Tail,
    ends = [];
  place(kiri);
  let y = 0,
    stiff = 0;
  for (let i = 0; i < 240; i++) {
    kiri.go(1 / 60, 0, (y -= min(28, (i * 26) / 60) / 60), 0);
    if (i < 90) continue;
    ends.push(kiri.end("Tail"));
    stiff += tail.bones.every((o, j) => turned(o) > reach[j] - 1);
  }
  const way = new T.Box3().setFromPoints(ends).getSize(new T.Vector3());
  assert.ok(stiff < 15, `bent as far as it goes in ${stiff} of 150 pictures`);
  assert.ok(way.length() > 0.2, `its end moves only by ${way.length()} m`);
});
test("they float up in a fall and drop at the landing", () => {
  place(kiri);
  const rest = kiri.end("Tail").y;
  let y = 60,
    v = 0;
  kiri.go(1, 0, y, 0);
  for (let i = 0; i < 90; i++)
    kiri.go(1 / 60, 0, (y += (v -= 26 / 60) / 60), 0);
  const up = kiri.end("Tail").y - rest;
  assert.ok(up > 0.25, `${up} m up after a second and a half`);
  for (let i = 0; i < 60; i++) kiri.go(1 / 60, 0, y, 0);
  assert.ok(Math.abs(kiri.end("Tail").y - rest) < 0.03);
});
test("they swing to the outside of a bend", () => {
  place(kiri);
  let at = 0;
  const r = 6,
    w = 2;
  for (let i = 0; i < 90; i++) {
    at += w / 60;
    // To the left: the middle of the circle is at +x.
    kiri.go(1 / 60, r - r * cos(at), 0, r * sin(at), at);
  }
  assert.ok(kiri.end("Tail").x < -0.05, `${kiri.end("Tail").x} m outside`);
});
test("a hit-stop holds them, a skater who is just placed has them at rest", () => {
  for (const b of all) {
    place(b);
    let z = 0;
    for (let i = 0; i < 40; i++)
      b.go(1 / 60, sin(i / 9), 0, (z += 0.2), i / 20);
    const bones = b.list.flatMap((s) => s.bones),
      turns = () => bones.map((o) => o.quaternion.toArray()),
      x = b.root.position.x,
      held = turns();
    // The game shakes the body while it holds it.
    for (let i = 0; i < 10; i++)
      b.go(0, x + 0.02 * sin(i * 2), 0.01, z, 39 / 20);
    b.go(0, x, 0, z, 39 / 20);
    for (const [i, q] of turns().entries())
      assert.ok(hypot(...q.map((v, k) => v - held[i][k])) < 1e-6);
    // And goes on from there without a jolt.
    const before = b.list.map((s) => tip(s));
    b.go(1 / 60, x, 0, z + 0.2, 2);
    for (const [k, s] of b.list.entries())
      assert.ok(tip(s).distanceTo(before[k]) < 0.45);
    // Placed: by the clock, or by a jump no skater could make.
    for (const go of [() => b.go(1, 5, 0, 5), () => b.go(1 / 60, 80, 3, -90)]) {
      for (let i = 0; i < 40; i++) b.go(1 / 60, 0, 0, (z += 0.3));
      go();
      for (const o of bones)
        assert.ok(turned(o) < 5, `${o.name}: ${turned(o)}`);
    }
  }
});
// A dance no skater survives: up to 30 m/s, somersaults and spins, and now and
// then a blow that stops it dead.
const wild = (t) => [
  9 * sin(t * 1.9) + 5 * sin(t * 4.1),
  6 + 4 * sin(t * 2.7) + 1.5 * sin(t * 7.3),
  11 * cos(t * 1.7) + 2 * sin(t * 6.1),
  5 * sin(t * 0.9) + 2 * sin(t * 5.3),
  1.2 * sin(t * 2.1) + (t % 40 > 36 ? t * 9 : 0),
  0.8 * sin(t * 3.7),
];
test("ten minutes of wild motion leave them whole", () => {
  const p = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    line = new T.Line3();
  for (const [id, o] of all.entries()) {
    const legs = ["LeftUpLegTwist", "RightUpLegTwist"].map((n) =>
        o.model.getObjectByName(n),
      ),
      forward = o.model.rotation.y ? 1 : -1;
    o.go(1, ...wild(0));
    let t = 0,
      kick = 0,
      deep = 0,
      sunk = 0,
      i = 0;
    for (; t < 600; i++) {
      // Frames of every length, and hit-stops.
      const dt = i % 97 < 6 ? 0 : [1 / 60, 1 / 144, 1 / 30, 1 / 60, 0.1][i % 5];
      t += dt;
      if (i % 211 === 0) kick = 0.6;
      kick *= 0.7;
      const [x, y, z, ...turn] = wild(t);
      for (const [k, leg] of legs.entries())
        leg.rotation.x = forward * (0.8 + 0.7 * sin(t * 5 + k * PI));
      o.go(dt, x + kick, y - kick, z, ...turn);
      for (const s of o.list) {
        for (const [j, bone] of s.bones.entries()) {
          // The end of the strap may be a little late when the rest of it turns.
          const q = bone.quaternion,
            most = (s.own.reach[j] ?? s.own.reach.at(-1)) + (j ? 5 : 0.01);
          assert.ok(Math.abs(q.length() - 1) < 1e-6, `${bone.name} at ${t}`);
          assert.ok(turned(bone) < most, `${bone.name} at ${t}`);
        }
        // Nothing goes through the head, the scarf or a leg, link by link. (But a
        // strap sinks into the fold of the trousers, see below.)
        if (s.own.leg) continue;
        for (const c of s.clear) {
          line.set(a.fromArray(c.now), b.fromArray(c.now, 3));
          for (const [j] of s.bones.entries()) {
            const at = tip(s, j);
            line.closestPointToPoint(at, true, p);
            const far = c.r[0] - p.distanceTo(at);
            deep = max(deep, far);
            sunk += far > 0.005;
          }
        }
      }
    }
    // In a dance like this there is a frame now and then with no way out, or a
    // knee that is faster than a jacket ever moves.
    assert.ok(sunk < i / 400, `${NAMES[id]}: ${sunk} times inside, of ${i}`);
    assert.ok(deep < 0.1, `${NAMES[id]}: ${deep} m inside the body`);
  }
});
test("a strap lies on the thigh, however high that is", () => {
  let mesh;
  vale.model.traverse((o) => (mesh = o.isSkinnedMesh ? o : mesh));
  const { position, skinIndex, skinWeight } = mesh.geometry.attributes,
    bone = (name) => vale.model.getObjectByName(name),
    legs = [bone("LeftUpLeg"), bone("LeftUpLegTwist")],
    names = mesh.skeleton.bones.map((o) => o.name),
    held = (i, by) =>
      [0, 1, 2, 3].reduce(
        (sum, k) =>
          by.test(names[skinIndex.getComponent(i, k)])
            ? sum + skinWeight.getComponent(i, k)
            : sum,
        0,
      ),
    all = [...Array(position.count).keys()],
    // Its lower half, and the trousers of that leg.
    strap = all.filter((i) => held(i, /^Strap2$/) > 0.9),
    cloth = all.filter((i) => held(i, /^LeftUpLeg/) > 0.5);
  assert.ok(strap.length > 50 && cloth.length > 500);
  const at = (i) =>
      mesh.localToWorld(mesh.getVertexPosition(i, new T.Vector3())),
    thigh = new T.Line3(),
    p = new T.Vector3(),
    out = (q) => thigh.closestPointToPoint(q, true, p).distanceTo(q);
  for (const up of [0, 30, 60, 75, 85, 100]) {
    for (const o of legs) o.rotation.x = (up * PI) / 180;
    place(vale);
    for (let i = 0; i < 120; i++) vale.go(1 / 60, 0, 0, 0, 0.2);
    const high = vale.end("Strap").y;
    assert.ok(high < 0.02, `stands up by ${high} m with it at ${up} degrees`);
    mesh.skeleton.update();
    thigh.set(
      bone("LeftUpLeg").getWorldPosition(new T.Vector3()),
      bone("LeftLeg").getWorldPosition(new T.Vector3()),
    );
    const skin = cloth.map(at);
    let under = 0;
    for (const i of strap) {
      const q = at(i),
        next = skin.reduce((a, b) =>
          a.distanceToSquared(q) < b.distanceToSquared(q) ? a : b,
        );
      under += out(q) < out(next) - 0.004;
    }
    // A thigh that is higher than the belt puts the trousers in a fold over the
    // strap's middle, but its buckle still lies on them.
    assert.ok(
      under < strap.length / (up > 70 ? 2 : 5),
      `${under} of ${strap.length} points in the leg at ${up} degrees`,
    );
  }
  for (const o of legs) o.rotation.x = 0;
});
test("on the ground they lie on it, and lie still", () => {
  const g = groundAt(0, 0, 1),
    skin = (s, j) => (s.out ? 0 : s.thick[j]) - 0.02;
  // On the face, on the back, on either side.
  for (const [pitch, roll] of [
    [PI / 2, 0],
    [-PI / 2, 0],
    [0, PI / 2],
    [0, -PI / 2],
  ])
    for (const b of all) {
      const t = `${NAMES[all.indexOf(b)]} at ${pitch} ${roll}`,
        hair = b.list.filter((s) => s.on.name === "Head");
      b.stand(1, 0, g, 0);
      let last, moved;
      for (let i = 1; i <= 150; i++) {
        const u = min(1, i / 30);
        b.stand(1 / 60, 0, g + 0.2 * u, i / 20, 0, pitch * u, roll * u);
        for (const s of hair)
          for (let j = 0; j < s.n; j++) {
            const over = tip(s, j).y - g;
            assert.ok(over > skin(s, j), `${t}: ${over} m over the ground`);
          }
        const now = b.list.map((s) => tip(s).setZ(tip(s).z - i / 20));
        moved = last && max(...now.map((p, k) => p.distanceTo(last[k])));
        last = now;
      }
      assert.ok(moved < 0.002, `${t}: it trembles by ${moved} m`);
    }
});
test("with their back to a wall they do not get into it", () => {
  // The map ends there, higher than any head, and there is nothing beside it.
  const end = LIMIT + RADIUS,
    x = LIMIT - 0.05,
    z = 20,
    g = groundAt(x, z, 1);
  assert.equal(g, groundAt(x, z + 8, 1));
  for (const yaw of [-0.5, 0, 0.5]) {
    kiri.stand(1, x, g, z, yaw - PI / 2);
    for (let i = 1; i <= 120; i++) {
      // On its way along the wall it leans back against that.
      const u = min(1, i / 30);
      kiri.stand(1 / 60, x, g, z + i / 20, yaw - PI / 2, -0.15 * u);
      for (const s of kiri.list)
        for (let j = 0; j < s.n; j++) {
          const off = end - tip(s, j).x;
          assert.ok(off > s.thick[j] - 0.02, `${s.bones[j].name}: ${off} m`);
        }
    }
  }
  // Her head leans at the last bit of a wall. Behind her that is over, and her
  // hair hangs as it does out in the open.
  const slab = boxes.find((b) => b.kind === "slab"),
    lean = (z, y) => {
      kiri.stand(1, slab.x - slab.hx - RADIUS, y, z, PI, 0, 0.25);
      return kiri.end("Tail");
    },
    free = lean(slab.z, 100),
    beside = lean(slab.z, 0).distanceTo(free),
    past = lean(slab.z + slab.hz - 0.05, 0).distanceTo(free);
  assert.ok(beside > 0.1, `the wall moves it by ${beside} m`);
  assert.ok(past < 0.01, `it hangs ${past} m from where it does in the open`);
});
// How far the end of a strand gets from one picture to the next by itself: it may
// go on in the world, or along with the body, or anything between the two. `last`
// keeps it. Not when the body itself is thrown about.
function jump(s, last) {
  const turn = s.on.getWorldQuaternion(new T.Quaternion()),
    swing = tip(s).sub(s.bones[0].getWorldPosition(new T.Vector3())),
    was = last.get(s);
  last.set(s, { turn, swing });
  if (!was || was.turn.angleTo(turn) > 0.2) return 0;
  const along = was.swing
    .clone()
    .applyQuaternion(was.turn.clone().invert().premultiply(turn));
  return min(was.swing.distanceTo(swing), along.distanceTo(swing));
}
test("a knee that comes up under a jacket lifts it and does not throw it", () => {
  for (const b of [bo, vale]) {
    const legs = ["Left", "Right"].map((k) =>
        b.model.getObjectByName(k + "UpLegTwist"),
      ),
      last = new Map();
    for (const up of [80, 110])
      for (let i = 0; i < 180; i++) {
        // Up by that much in a sixth of a second, one after the other.
        const u = min(1, (i % 30) / 10),
          left = i % 60 < 30 ? u : 1 - u;
        legs[0].rotation.x = (left * up * PI) / 180;
        legs[1].rotation.x = ((1 - left) * up * PI) / 180;
        b.go(i ? 1 / 60 : 1, 0, 0, i / 5, 0, 0.4);
        for (const s of b.list) {
          const way = jump(s, last),
            name = `${NAMES[all.indexOf(b)]} ${s.bones[0].name}`;
          if (i) assert.ok(way < 0.065, `${name}: ${way} m in a picture`);
        }
      }
    for (const o of legs) o.rotation.x = 0;
  }
});
test("in a match no edge of a jacket jumps from one picture to the next", async () => {
  // Matches, and how long it takes until somebody is folded up so far that a leg
  // squeezes his jacket or his strap against him: there it turned over on the
  // spot. In 22 minutes of others that happened every other minute.
  const when = { 44: 3, 8: 6, 9: 7, 7: 8, 80: 9, 68: 11 };
  for (const seed in when) {
    const s = new Stage({ bots: true, seed: +seed }),
      last = new Map();
    s.anims = await Promise.all(
      s.team.map(
        async (a, id) => new RetargetAnimator(a, await load(NAMES[id]), 2),
      ),
    );
    for (const an of s.anims) an.others = s.team;
    s.run(when[seed], (t) => {
      for (const { hp, id } of s.team)
        for (const o of hp ? s.anims[id].strands.list : []) {
          if (o.on.name === "Head") continue;
          // Each link goes along with the one before it.
          const way = jump(o, last),
            may = (o.n * o.fast) / 60 + 0.005,
            name = `${NAMES[id]} ${o.bones[0].name}`;
          assert.ok(way < may, `${name}: ${way} m, ${t} s into match ${seed}`);
        }
    });
  }
});
test("what turns up where they are pushes them out gently", () => {
  for (const b of all) {
    const last = new Map();
    let ways = b.list.map(() => []);
    // They lie on their backs and slide.
    const slide = (i, x, y, z, yaw) => {
      b.stand(i ? 1 / 60 : 1, x, y, z, yaw, -PI / 2);
      for (const [k, s] of b.list.entries()) {
        const way = jump(s, last);
        if (i) ways[k].push(way);
      }
    };
    // Leaves out so many, for a jacket may swing just as a wall comes. The end of
    // a chain adds up what its links do.
    const check = (what, but, most) => {
      for (const [k, s] of b.list.entries()) {
        const way = ways[k].sort((a, b) => b - a)[but] / s.n;
        assert.ok(way < most, `${what}: ${s.bones[0].name} ${way} m a picture`);
      }
    };
    for (let i = 0; i < 7200; i++) {
      const t = i / 60;
      slide(i, 60 * sin(t * 0.21), 0.35, 60 * sin(t * 0.17 + 1), t * 0.4);
    }
    check("through walls", 10, b === kiri ? 0.105 : 0.08);
    ways = b.list.map(() => []);
    for (const { axis, x, z, hx, hz } of wedges)
      for (const up of [-0.6, -0.3, 0, 0.3, 0.6])
        for (let i = 0; i < 40; i++) {
          const off = i * 0.15 - 3;
          if (axis === "x") slide(i, x + up * hx, 0.2, z + hz + off, 0.7);
          else slide(i, x + hx + off, 0.2, z + up * hz, 0.7);
        }
    // Four of these edges make a ponytail turn over.
    if (b !== kiri) check("over the side of a ramp", 0, 0.09);
    check("over the side of a ramp", 40, 0.07);
  }
});
test("they swing alike at 30, 60 and 144 frames a second", () => {
  // As fast as skating, not as wild.
  const skate = (t) => [
    3 * sin(t * 1.3),
    0.4 * sin(t * 3.1),
    12 * t + 2 * sin(t * 2.2),
    0.7 * sin(t * 1.3 + 0.8),
    0.3 + 0.2 * sin(t * 2.9),
    0.3 * sin(t * 1.3),
  ];
  for (const b of all) {
    const film = (hz) => {
      b.go(1, ...skate(0));
      b.calm();
      const out = [];
      for (let i = 1; i <= hz * 8; i++) {
        b.go(1 / hz, ...skate(i / hz));
        if (i % (hz / 6) === 0)
          out.push(b.list.map((s) => tip(s).sub(b.root.position)));
      }
      return out;
    };
    const [slow, mid, fast] = [30, 60, 144].map(film);
    for (const [i, at] of mid.entries())
      for (const [k, p] of at.entries()) {
        const name = b.list[k].bones[0].name;
        for (const [other, most] of [
          [slow, 0.006],
          [fast, 0.002],
        ]) {
          const off = p.distanceTo(other[i][k]);
          assert.ok(off < most, `${name}: ${off} m apart at ${i / 6} s`);
        }
      }
  }
});
test("they leave nothing behind and cost next to nothing", () => {
  setFlagsFromString("--expose-gc");
  const gc = runInNewContext("gc");
  // Moves all four; `on`: with what hangs on them.
  const run = (n, on) => {
    for (let i = 0; i < n; i++) {
      const t = i / 60;
      for (const { root, strands } of all) {
        // About the map, on the ground, along walls and through what stands there.
        root.position.set(60 * sin(t * 0.3), 0, 60 * sin(t * 0.23));
        root.rotation.set(0.3 * sin(t * 3), 0.7 * sin(t), 0.2);
        root.updateMatrixWorld(true);
        if (on) strands.update(1 / 60, root.position);
      }
    }
  };
  run(3000, true);
  run(3000, false);
  let waste = Infinity,
    cost = Infinity;
  for (let i = 0; i < 6; i++) {
    gc();
    const heap = () => process.memoryUsage().heapUsed,
      a = heap();
    run(1000, false);
    const b = heap();
    run(1000, true);
    waste = min(waste, max(0, heap() - b - (b - a)) / 1000);
    const c = performance.now();
    run(1000, false);
    const d = performance.now();
    run(1000, true);
    cost = min(cost, (performance.now() - d - (d - c)) / 1000);
  }
  // Numbers that V8 boxes on their way in and out of collide(), which each skater
  // asks once a picture for the wall beside it; there are no objects of ours. It
  // boxes more of them after all the tests above, up to 1010 bytes. Numbers that
  // step() reads from SWAY itself make it 1800.
  assert.ok(waste < 1400, `${waste} bytes a frame for four skaters`);
  assert.ok(cost < 0.15, `${cost} ms a frame for four skaters`);
});
test("a skater moved by clips has them too", async () => {
  const sim = new Sim(() => 0.5);
  sim.start(
    [0, 1, 2, 3].map((id) => ({ id })),
    true,
  );
  sim.player.yaw = 0;
  const g = new GltfAnimator(sim.player, await load("kiri"), []),
    tail = g.strands.list.find((s) => s.bones[0].userData.sway === "Tail"),
    behind = () =>
      tail.bones[0].getWorldPosition(new T.Vector3()).z - tip(tail).z;
  g.update(1, 0, 0, 0);
  const still = behind();
  for (let i = 1; i < 60; i++) g.update(1 / 60, 0, 0, i * 0.25);
  assert.ok(behind() > still + 0.1, `${behind()} m behind, ${still} at rest`);
});
test("every strand has its numbers", () => {
  for (const b of all) {
    assert.ok(b.list.length > 1);
    let n = 0;
    b.model.traverse((o) => (n += !!o.userData.sway));
    assert.equal(b.list.length, n, "a strand without numbers in SWAY");
    for (const s of b.list) assert.equal(s.own, SWAY[s.bones[0].userData.sway]);
  }
});
