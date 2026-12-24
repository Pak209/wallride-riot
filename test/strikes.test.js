// Blows whose way to somebody is made by the drawn body alone: up at whoever
// hangs in the air, down on whoever is dived at, low against the shins. And the
// blow that is held back. Checked on the procedural skeleton, as in
// animation.test.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { ANIM } from "../src/core/config.js";
import { startMove } from "../src/combat/combat.js";
import { C } from "../src/animation/clip.js";
import { Stage, WHO, at } from "./stage.js";

const { abs, min, max, hypot, PI } = Math,
  V = () => new T.Vector3();
const off = (to, p, q) =>
  new T.Line3(p, q).closestPointToPoint(to, true, V()).distanceTo(to);
// How far a place in the world is from the skin of somebody.
const gap = (b, to) => {
  b.root.updateMatrixWorld(true);
  const [low, neck] = [b.hips, b.head].map((o) => at(o)),
    top = b.head.localToWorld(V().set(0, 0.2, 0));
  return min(
    min(off(to, low, neck), off(to, neck, top)) - ANIM.reach.skin,
    ...b.limbs.flatMap((l) => [
      off(to, at(l.leg), at(l.knee)) - 0.09,
      off(to, at(l.knee), at(l.foot)) - 0.07,
    ]),
  );
};
const lowest = (a) => min(...a.limbs.map((l) => at(l.foot).y)) - a.ry;
// `k` strikes `foe`, who is `ahead` metres before him and `up` above him. Goes on
// to the picture of the contact.
function strike(k, id, { hz = 60, ahead = 1.8, up = 0, v = 5 }) {
  const s = new Stage({ hz }),
    a = s.alone(k),
    b = s.team[(k + 3) % 4];
  s.shown = [b, a];
  b.hp ||= a.hp;
  s.put(b, 0, ahead);
  s.put(a, 0, 0, v);
  b.yaw = PI;
  s.run(0.25);
  // Both where they are to be when it begins.
  a.z = a.pz = 0;
  a.x = a.px = b.x = b.px = 0;
  b.z = b.pz = ahead;
  if (up < 0) {
    a.mode = "air";
    a.y = a.py = b.y - up;
    a.vy = 2;
  } else if (up) {
    b.mode = "air";
    b.y = b.py = a.y + up;
    b.vy = 3;
    b.stun = b.stunMax = 0.5;
    b.tumble = 1;
  }
  s.run(0.05);
  startMove(a, id, s.sim, a.intent);
  const an = s.anims[k],
    to = V(),
    text = `${WHO[k]}'s ${id} at ${hz} Hz`;
  let met = 0;
  s.met = () => met++;
  for (let i = 0; i < hz && !met; i++) s.frame();
  assert.ok(met, text + " hits nobody");
  a.root.updateMatrixWorld(true);
  assert.ok(an.lands(to), text + " is meant for nobody");
  return { s, a, b, an, to, text, off: gap(b, to) };
}

test("whoever hangs in the air is jumped at, and hit", () => {
  for (let k = 0; k < 4; k++)
    for (const id of ["light1", "light2", "light3" + WHO[k]])
      for (const hz of [60, 120]) {
        const { s, a, off, text } = strike(k, id, { hz, up: 2, v: 4 });
        assert.ok(abs(off) < 0.2, `${text} is off by ${off}`);
        assert.ok(lowest(a) > 0.3, `${text} stays on the ground`);
        s.run(0.75);
        a.root.updateMatrixWorld(true);
        assert.ok(lowest(a) < 0.25, `${text} does not come down`);
      }
});
test("whom an arm is too short for he comes closer, as fast as he may", () => {
  // The bat reaches five metres by the rules, and half of that in the hand.
  let most = 0;
  for (let k = 0; k < 4; k++)
    for (const hz of [60, 120]) {
      const { s, b, off, text } = strike(k, "bat", { hz, ahead: 3.6, v: 4 }),
        { by, left } = s.anims[b.id].come;
      assert.ok(off < 0.36, `${text} is ${off} m short`);
      assert.equal(left, 0, `${text} goes on drawing him`);
      // What was left of it for the last picture.
      most = max(most, by.length() * hz);
    }
  assert.ok(most > 4 && most < ANIM.reach.pull + 1e-6, `${most} m/s`);
});
test("a skate that kicks out of a lean lands where it was seen to land", () => {
  const s = new Stage(),
    an = s.anims[0],
    p = V().set(0.1, 0.9, 0.9);
  s.hold(s.alone(0, 18), 18, 1.5);
  s.run(0.8);
  const skate = an.body.leant(p, an.motion, V(), true),
    fist = an.body.leant(p, an.motion, V());
  // The hips lean over it, and take arms with them.
  assert.ok(skate.distanceTo(p) < 1e-3);
  assert.ok(fist.distanceTo(p) > 0.15);
});
test("a dive that ends at a wall does not leap up to where the game has him", () => {
  const s = new Stage(),
    an = s.anims[0],
    m = an.motion;
  s.hold(s.alone(0, 8), 8);
  s.run(0.2);
  m.mode = "wall";
  const y = m.at.y + 3;
  m.at.y = y;
  an.hop[0] = -1.2;
  const high = an.drawn[C.high];
  an.lift();
  assert.ok(abs(y - 1.2 - m.at.y) < 1e-9, `goes down by ${y - m.at.y}`);
  assert.equal(an.drawn[C.high], high);
});
test("nobody jumps at one who stands", () => {
  for (let k = 0; k < 4; k++) {
    const { a, off, text } = strike(k, "light1", { ahead: 1.6 });
    assert.ok(abs(off) < 0.2, `${text} is off by ${off}`);
    assert.ok(lowest(a) < 0.25, `${text} leaves the ground`);
  }
});
test("a dive lands on whom it hits: the knee gives, and pushes him off again", () => {
  for (let k = 0; k < 4; k++)
    for (const ahead of [0.6, 2.2]) {
      const { s, a, off, text } = strike(k, "dive", { ahead, up: -3 });
      assert.ok(abs(off) < 0.3, `${text} is off by ${off}`);
      const y = at(a.hips).y;
      let low = y,
        high = 0;
      s.run(0.3, () => {
        a.root.updateMatrixWorld(true);
        const now = at(a.hips).y;
        low = min(low, now);
        high = max(high, now - low);
      });
      assert.ok(y - low > 0.06, `${text}: the knee gives ${y - low} m`);
      assert.ok(high > 0.6, `${text}: he comes up ${high} m`);
    }
});
// The game holds the picture of a hit, which is that of the step itself, and goes
// on in slow motion after a knock-out.
test("after the picture that is held a blow goes on where it was", () => {
  for (const hz of [60, 120])
    for (const id of ["light1", "heavy"])
      for (let k = 0; k < 4; k++) {
        const { s, a, an, text } = strike(k, id, { hz, ahead: 2 });
        s.acc = 1 / 60;
        s.still = true;
        for (let i = 0; i < 3; i++) s.draw(0);
        a.root.updateMatrixWorld(true);
        const was = at(a.hips),
          from = an.mt,
          place = a.rz;
        s.still = false;
        const dt = 0.28 / hz;
        s.frame(dt);
        a.root.updateMatrixWorld(true);
        const went = an.mt - from,
          far = at(a.hips).z - was.z - (a.rz - place);
        assert.ok(went < dt * 1.2, `${text}: ${went} s in ${dt} s`);
        assert.ok(abs(far) < 0.05, `${text}: hips jump ${far} m`);
      }
});
test("whoever is hit from afar flies from where he is drawn", () => {
  for (const hz of [60, 120])
    for (const [gear, id, ahead] of [
      ["STICK", "stick", 4.5],
      ["BAT", "batHeavy", 4],
    ])
      for (let k = 0; k < 4; k++) {
        const s = new Stage({ hz }),
          a = s.alone(k),
          b = s.team[(k + 1) % 4],
          text = `${WHO[k]}'s ${id} at ${hz} Hz`;
        s.shown = [b, a];
        b.hp ||= a.hp;
        s.put(a, 0, 0);
        s.put(b, 0, ahead);
        b.yaw = PI;
        Object.assign(a, { gear, uses: 9 });
        s.run(0.4);
        startMove(a, id, s.sim, a.intent);
        let met = 0,
          z = 0,
          jump = 0;
        s.met = () => met++;
        for (let i = 0; i < hz && !met; i++) {
          s.frame();
          b.root.updateMatrixWorld(true);
          const off = at(b.hips).z - b.rz;
          jump = off - z;
          z = off;
        }
        assert.ok(met, text + " hits nobody");
        assert.ok(jump < 0.25, `${text} throws him ${jump} m in one picture`);
        // And he is soon where the game has him.
        s.met = null;
        s.run(0.45);
        const off = hypot(...[0, 1].map((i) => s.anims[b.id].path[i]));
        assert.ok(off < 0.1, `${text}: he is ${off} m off after that`);
      }
});
test("an elbow or a dive goes up to whoever is as high, or higher", () => {
  for (const hz of [60, 120])
    for (const [id, up, vy, most] of [
      ["elbow", 0.6, 2, 0.12],
      ["dive", 0.6, 4, 0.45],
    ])
      for (let k = 0; k < 4; k++) {
        const s = new Stage({ hz }),
          a = s.alone(k),
          b = s.team[(k + 1) % 4],
          text = `${WHO[k]}'s ${id} at ${hz} Hz`;
        s.shown = [b, a];
        b.hp ||= a.hp;
        s.put(a, 0, 0, 8);
        s.put(b, 0, 2.6);
        b.yaw = PI;
        a.mode = b.mode = "air";
        a.y = a.py = 4;
        b.y = b.py = 4 + up;
        a.vy = 2;
        b.vy = vy;
        s.run(0.1);
        startMove(a, id, s.sim, a.intent);
        let met = 0;
        s.met = () => met++;
        for (let i = 0; i < hz && !met; i++) s.frame();
        assert.ok(met, text + " hits nobody");
        a.root.updateMatrixWorld(true);
        const to = V();
        assert.ok(s.anims[k].lands(to), text + " is meant for nobody");
        const far = gap(b, to);
        assert.ok(far < most, `${text} is ${far} m from his skin`);
      }
});
test("what has not reached him shows on him, and no lower than it is", () => {
  for (const [gear, id, ahead] of [
    ["BAT", "bat", 4],
    ["BAT", "batHeavy", 4],
    ["STICK", "stick", 4.5],
  ])
    for (let k = 0; k < 4; k++) {
      const s = new Stage(),
        a = s.alone(k),
        b = s.team[(k + 1) % 4],
        text = `${WHO[k]}'s ${id}`;
      s.shown = [b, a];
      b.hp ||= a.hp;
      s.put(a, 0, 0);
      s.put(b, 0, ahead);
      b.yaw = PI;
      Object.assign(a, { gear, uses: 9 });
      s.run(0.4);
      startMove(a, id, s.sim, a.intent);
      let met = 0;
      s.met = () => met++;
      for (let i = 0; i < 60 && !met; i++) s.frame();
      const from = V();
      assert.ok(met && s.anims[a.id].lands(from), text + " hits nobody");
      const to = from.clone();
      s.anims[b.id].touch(to);
      const low = from.y - to.y;
      assert.ok(low < 0.2, `${text} shows ${low} m lower than it is`);
      assert.ok(gap(b, to) < 0.1, `${text} does not show on him`);
    }
  // What is as high as his head, like the skate of a dive, shows on that.
  for (let k = 0; k < 4; k++) {
    const s = new Stage(),
      a = s.alone(k, 9);
    s.before = () => (a.intent.push = true);
    s.run(0.6);
    a.root.updateMatrixWorld(true);
    const from = at(a.head).add(V().set(0, 0, 0.7)),
      to = from.clone(),
      near = gap(a, from);
    s.anims[k].touch(to);
    const more = to.distanceTo(from) - near;
    assert.ok(more < 0.1, `${WHO[k]}: ${more} m further off than his head`);
  }
});
test("a low spin kick takes the feet away", () => {
  for (let k = 0; k < 4; k++) {
    const { a, b, to, text } = strike(k, "spin", { ahead: 2, v: 8 });
    b.root.updateMatrixWorld(true);
    const far = min(...b.limbs.map((l) => off(to, at(l.foot), at(l.knee)))),
      up = to.y - a.ry;
    assert.ok(far < 0.17, `${text} is ${far} m from his shins`);
    assert.ok(up > 0.08 && up < 0.42, `${text} is ${up} m up`);
  }
});
test("a heavy blow that is held back gathers more and more", () => {
  for (const [id, gear] of [
    ["heavy", null],
    ["batHeavy", "BAT"],
    ["stickHeavy", "STICK"],
    ["knuckleHeavy", "KNUCKLES"],
  ])
    for (let k = 0; k < 4; k++) {
      const s = new Stage(),
        a = s.alone(k, 8),
        text = `${WHO[k]}'s ${id}`,
        // One turns his back for it, and stands on the other skate.
        turned = id === "knuckleHeavy" && k === 3,
        rows = [];
      s.put(a, 0, -8, 8);
      Object.assign(a, { gear, uses: 9 });
      s.before = () => (a.intent.push = true);
      s.run(0.4);
      startMove(a, id, s.sim, a.intent);
      s.before = () => (a.intent.push = a.intent.heavyHeld = true);
      for (let i = 0; i < 80 && a.charge < 1; i++) {
        s.frame();
        a.root.updateMatrixWorld(true);
        const hips = at(a.hips);
        rows.push({
          charge: a.charge,
          y: hips.y,
          head: at(a.head).y,
          back: at(a.limbs[0].foot).z - hips.z,
          front: s.anims[k].body.legs[1].c.y,
          fist: at(a.limbs[0].hand),
        });
      }
      // From when he has wound up to when it is full.
      const from = rows.findIndex((r) => r.charge > 0) + 5,
        [p, q] = [rows[from], rows.at(-1)];
      assert.equal(q.charge, 1, text + " is never full");
      assert.ok(p.y - q.y > 0.06, `${text}: hips sink ${p.y - q.y} m`);
      // And at the end of it at once, as a sign that it is full.
      const near = rows.find((r) => r.charge > ANIM.gather.full),
        last = max(near.y - q.y, near.head - q.head);
      assert.ok(last > 0.1, `${text}: only ${last} m of it when it is full`);
      if (!turned) {
        const back = q.back - p.back,
          up = q.front - p.front;
        assert.ok(back > 0.02, `${text}: hips go back ${back} m`);
        assert.ok(up > 0.02, `${text}: the front skate comes up ${up} m`);
      }
      // What the fist does about its way: the tremble.
      const shake = (share) => {
        const i = Math.round(from + share * (rows.length - 1 - from)) - 6;
        let most = 0;
        for (let j = i - 3; j <= i + 3; j++) {
          const mid = V();
          for (let n = -3; n <= 3; n++)
            mid.addScaledVector(rows[j + n].fist, 1 / 7);
          const { x, y } = rows[j].fist;
          most = max(most, hypot(x - mid.x, y - mid.y));
        }
        return most;
      };
      const [early, late] = [shake(0.55), shake(1)];
      assert.ok(late > 0.006, `${text} trembles by ${late} m`);
      assert.ok(late > early, `${text}: ${early} m, and then ${late}`);
    }
});
