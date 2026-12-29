// What ties the skaters to the ground: the paint their wheels leave, and their
// shadow. And what must not stand between them and the lens.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Stage, STEP, WHO } from "./stage.js";
import { CONTACT, STREAK, VEIL } from "../src/core/config.js";
import { LIMIT, boxes, groundAt, map, useMap } from "../src/core/world.js";
import { Contact } from "../src/effects/place.js";
import { Effects } from "../src/effects/fx.js";
import { buildCity } from "../src/effects/city.js";
import { faint, sheer, veil, worn } from "../src/effects/veil.js";

const { abs, hypot, max, min } = Math,
  flat = (a, b) => hypot(a.x - b.x, a.z - b.z);
// The skate that carries him, if one clearly does.
const carries = ({ skates: [r, l] }) =>
  abs(r.load - l.load) < 0.3 ? null : r.load > l.load ? r : l;

test("the paint comes from the wheels that carry him, and goes over in a tenth of a second", () => {
  for (const [id, who] of WHO.entries())
    for (const [v, turn] of [
      [16, 0],
      [25, 0],
      [22, 1.3],
    ]) {
      const s = new Stage(),
        a = s.alone(id, v),
        c = new Contact(a);
      a.intent.push = a.intent.forward = 1;
      s.hold(a, v, turn);
      // As fast as that nobody pushes without a boost: he lets it roll.
      const hold = s.step;
      s.step = () => (hold && hold(), (a.boosting = v > 22));
      s.run(1, () => c.update(s.anims[id], STEP));
      let last = null,
        since = 0,
        side = [9, -9];
      s.run(3, () => {
        c.update(s.anims[id], STEP);
        const skate = carries(c),
          say = `${who} at ${v} m/s, turning ${turn}`;
        assert.ok(
          abs(c.paint.y - groundAt(c.paint.x, c.paint.z, 0.1) - 0.02) < 1e-6,
          `${say}: ${c.paint.y} m above the ground`,
        );
        since = skate && skate === last ? since + STEP : 0;
        last = skate;
        if (since > 0.1) {
          const off = flat(c.paint, skate.at);
          assert.ok(off < 0.04, `${say}: ${off.toFixed(3)} m from the wheels`);
        }
        const x =
          (c.paint.x - a.root.position.x) * Math.cos(a.yaw) -
          (c.paint.z - a.root.position.z) * Math.sin(a.yaw);
        side = [Math.min(side[0], x), max(side[1], x)];
      });
      if (!turn)
        assert.ok(side[1] - side[0] > 0.25, `${who}: no snake at ${v} m/s`);
    }
});

test("in the air the paint comes from the skate behind", () => {
  const s = new Stage(),
    a = s.alone(0, 20),
    c = new Contact(a);
  s.hold(a, 20);
  s.run(0.5, () => c.update(s.anims[0], STEP));
  let y = 0,
    t = 0;
  const roll = s.step;
  s.step = () => {
    roll();
    a.mode = "air";
    t += STEP;
    a.py = a.y;
    a.y = y = 1.2 * Math.sin(Math.min(1, t / 0.5) * Math.PI * 0.5);
    a.vy = 2;
  };
  s.run(0.6, () => c.update(s.anims[0], STEP));
  const [r, l] = c.skates,
    rear = r.at.z < l.at.z ? r : l;
  assert.ok(y > 1 && c.paint.y > 0.5);
  assert.ok(abs(r.at.z - l.at.z) < 0.1 || flat(c.paint, rear.at) < 0.05);
});

test("a streak is as long at any frame rate, and wide across his way", () => {
  const lengths = [];
  for (const hz of [30, 60, 144]) {
    const s = new Stage({ hz }),
      a = s.alone(0, 24),
      fx = new Effects(new T.Scene(), new T.PerspectiveCamera(), [0xff0000]),
      c = new Contact(a);
    fx.contacts = [c];
    s.hold(a, 24);
    s.run(1.5, () => {
      c.update(s.anims[0], 1 / hz);
      fx.trails[0].update(a, c, 1 / hz);
    });
    const { pos, col, n } = fx.trails[0];
    let last = 0;
    for (let i = 0; i < n; i++) if (col[i * 8 + 3] > 0.01) last = i;
    lengths.push(pos[2] - pos[last * 6 + 2]);
    assert.ok(abs(abs(pos[0] - pos[3]) - 0.12) < 0.02, "its width");
  }
  for (const m of lengths)
    assert.ok(
      abs(m - 24 * STREAK.life) < 1.7,
      lengths.map((x) => x.toFixed(1)).join(", "),
    );
});

test("the streak does not fold when the weight goes to the skate behind", () => {
  const fx = new Effects(new T.Scene(), new T.PerspectiveCamera(), [0xff0000]),
    a = {
      hp: 1,
      boosting: true,
      mode: "ground",
      vx: 0,
      vy: 0,
      vz: 20,
      flow: 0,
    },
    from = { paint: new T.Vector3(), out: new T.Vector3(0, 1, 0), down: false },
    streak = fx.trails[0];
  let z = 0;
  // The front skate for half a second, then within .08 s to one .9 m behind it.
  for (let i = 0; i < 60; i++) {
    z += 20 / 60;
    from.paint.set(0, 0.02, z - 0.9 * min(1, max(0, (i - 30) / 2)));
    streak.update(a, from, 1 / 60);
    for (let k = 0; k < streak.n - 1; k++)
      assert.ok(
        streak.pos[k * 6 + 2] >= streak.pos[k * 6 + 8] - 1e-4,
        `picture ${i}, point ${k}`,
      );
  }
});

test("a corner in the streak runs out into a bend", () => {
  // At 8 m/s, half a metre to the side in one picture: 75 degrees, if it stays.
  const fx = new Effects(new T.Scene(), new T.PerspectiveCamera(), [0xff0000]),
    a = {
      hp: 1,
      boosting: true,
      mode: "ground",
      vx: 0,
      vy: 0,
      vz: 8,
      flow: 0,
    },
    from = { paint: new T.Vector3(), out: new T.Vector3(0, 1, 0), down: true },
    { pos: p, at } = fx.trails[0],
    // The sharpest corner in it, in degrees.
    corner = () => {
      let most = 0,
        way = null;
      for (let i = 0; i < 20 && at[i + 1]; i++) {
        const x = p[i * 6 + 6] - p[i * 6],
          z = p[i * 6 + 8] - p[i * 6 + 2];
        if (Math.hypot(x, z) < 0.02) continue;
        const to = Math.atan2(x, z);
        if (way != null)
          most = Math.max(
            most,
            abs(Math.atan2(Math.sin(to - way), Math.cos(to - way))),
          );
        way = to;
      }
      return (most * 180) / Math.PI;
    };
  for (let i = 0; i < 60; i++) {
    from.paint.set(i < 45 ? 0 : 0.5, 0.02, (8 * i) / 60);
    fx.trails[0].update(a, from, 1 / 60);
  }
  assert.ok(corner() < 25, `still ${corner().toFixed()} degrees`);
});

test("the shadow lies on the ground in one piece, on ramps, kerbs and hills", () => {
  for (const [i, id] of ["district", "shrine", "drain", "harbor"].entries()) {
    const s = new Stage({ bots: true, seed: 11 + i, map: id }),
      c = s.team.map((a) => new Contact(a)),
      was = s.team.map(() => null);
    let seen = 0,
      cut = 0;
    s.run(14, () => {
      for (const a of s.team) {
        if (!a.hp) {
          was[a.id] = null;
          continue;
        }
        const k = c[a.id];
        k.update(s.anims[a.id], STEP);
        if (a.mode !== "ground") {
          was[a.id] = null;
          continue;
        }
        const { array: p } = k.spots,
          { array: ink } = k.ink,
          { array: at } = a.pad.geometry.index,
          o = a.pad.position,
          y = a.root.position.y + 0.1;
        assert.ok(p.every(Number.isFinite), "a point is nowhere");
        let n = 0,
          under = 0;
        for (let t = 0; t < 300; t += 3) {
          const three = [at[t], at[t + 1], at[t + 2]];
          if (three.some((q) => ink[q * 4 + 3] < 0.02)) continue;
          const mid = [0, 1, 2].map(
            (e) => three.reduce((sum, q) => sum + p[q * 3 + e], 0) / 3,
          );
          n++;
          if (
            groundAt(o.x + mid[0], o.z + mid[2], y) >
            o.y + mid[1] + CONTACT.nearer / 2
          )
            under++;
        }
        if (n) seen++;
        if (n && under > n / 10) cut++;
        // It moves with him, and does not leap when the ground has a step.
        const by = [o.x - a.root.position.x, o.z - a.root.position.z],
          b = was[a.id];
        if (b && !s.anims[a.id].motion.snap)
          assert.ok(
            hypot(by[0] - b[0], by[1] - b[1]) < 0.4,
            `${id}: the shadow leaps ${hypot(by[0] - b[0], by[1] - b[1])} m`,
          );
        was[a.id] = by;
      }
    });
    assert.ok(seen > 600, `${id}: only ${seen} shadows seen`);
    assert.ok(cut < seen * 0.004, `${id}: cut in ${cut} of ${seen} pictures`);
  }
});

test("wheels on the ground have a dark patch under them, lifted ones none", () => {
  const s = new Stage(),
    a = s.alone(1, 16),
    c = new Contact(a);
  s.hold(a, 16);
  let on = 0,
    off = 0;
  s.run(3, () => {
    c.update(s.anims[1], STEP);
    c.skates.forEach((k, i) => {
      // The middle of each patch comes after the points of the round one.
      const ink = c.ink.array[(61 + i * 17) * 4 + 3];
      if (k.high < 0.02) (on++, assert.ok(ink > CONTACT.foot * 0.85, `${ink}`));
      if (k.high > CONTACT.fade) (off++, assert.equal(ink, 0));
    });
  });
  assert.ok(on > 100 && off > 20, `${on} on, ${off} off`);
});

const shaders = { ...T.ShaderLib };
test("whatever thins out finds its place in the shaders of this three.js", () => {
  const { toon, standard, basic } = shaders,
    of = ({ vertexShader, fragmentShader }) => ({
      uniforms: {},
      vertexShader,
      fragmentShader,
    });
  for (const [what, make] of [
    ["skin", () => (worn((this_ = of(toon))), this_)],
    ["the crown", () => (worn((this_ = of(standard)), VEIL.crown), this_)],
    ["props", () => (sheer({}).onBeforeCompile((this_ = of(standard))), this_)],
    ["lights", () => (sheer({}).onBeforeCompile((this_ = of(basic))), this_)],
  ]) {
    const { fragmentShader: f, vertexShader: v, uniforms } = make();
    assert.equal(f.split("thin(float whole)").length, 2, what);
    assert.equal(f.split("float left = thin(").length, 2, what);
    assert.ok(
      f.indexOf("gl_FragColor.a = left") > f.indexOf("#include <opaque_frag"),
      what,
    );
    assert.equal(uniforms.lens, veil.lens, what);
    if (f.includes("clearOf()"))
      assert.ok(v.includes("vSeen = mvPosition.xyz"), what);
  }
  assert.equal(veil.lens.value, 0, "off, until a match is drawn");
  faint({}).onBeforeCompile((this_ = of(basic)));
  assert.ok(this_.vertexShader.includes("vSeen = mvPosition.xyz"));
  assert.ok(this_.fragmentShader.includes("gl_FragColor.a *= smoothstep("));
});
let this_;

test("lamps, trees and posts can be seen through, walls and roofs can not", () => {
  for (const id of ["district", "shrine", "drain", "harbor"]) {
    useMap(id);
    const root = new T.Group();
    buildCity(root, map);
    const M = new T.Matrix4(),
      p = new T.Vector3(),
      k = new T.Vector3(),
      q = new T.Quaternion();
    let props = 0;
    root.traverse((m) => {
      if (!m.isInstancedMesh || m.geometry.type !== "BoxGeometry") return;
      const thin = m.material.alphaToCoverage;
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, M);
        M.decompose(p, q, k);
        // The wall that it is on or in, if there is one.
        const wall = boxes.find(
          (b) =>
            abs(p.x - b.x) <= b.hx &&
            abs(p.z - b.z) <= b.hz &&
            p.y >= b.base &&
            p.y <= b.top &&
            [b.hx * 2, b.hz * 2, b.top - b.base].sort((x, y) => x - y)[1] >
              VEIL.thin,
        );
        if (thin) {
          props++;
          assert.ok(!wall, `${id}: part of a ${wall?.kind} is thin`);
          assert.ok(max(abs(p.x), abs(p.z)) <= LIMIT);
        }
      }
    });
    assert.ok(props > 150, `${id}: ${props} props`);
  }
  useMap("district");
});

test("no two walls are drawn in the same place, where they would flicker", () => {
  for (const id of ["district", "shrine", "drain", "harbor"]) {
    useMap(id);
    const root = new T.Group(),
      faces = [],
      v = new T.Vector3();
    buildCity(root, map);
    root.traverse((m) => {
      if (m.isInstancedMesh || m.geometry?.type !== "BufferGeometry") return;
      const { position: p, normal: n } = m.geometry.attributes;
      if (m.geometry.index || m.material.transparent || !n) return;
      // Two triangles for each piece of wall.
      for (let i = 0; i + 5 < p.count; i += 6) {
        const side = ["x", "z"].find(
            (k) => abs(k === "x" ? n.getX(i) : n.getZ(i)) > 0.999,
          ),
          box = new T.Box3();
        if (!side) continue;
        for (let k = 0; k < 6; k++)
          box.expandByPoint(v.fromBufferAttribute(p, i + k));
        const looks = side === "x" ? n.getX(i) : n.getZ(i);
        faces.push({
          box,
          side,
          looks: looks > 0,
          along: side === "x" ? "z" : "x",
        });
      }
    });
    const over = (a, b, k) =>
      min(a.box.max[k], b.box.max[k]) - max(a.box.min[k], b.box.min[k]);
    faces.forEach((a, i) => {
      for (const b of faces.slice(i + 1))
        if (a.side === b.side && a.looks === b.looks)
          assert.ok(
            abs(a.box.min[a.side] - b.box.min[a.side]) > 0.0015 ||
              over(a, b, a.along) < 0.05 ||
              over(a, b, "y") < 0.05,
            `${id}: two walls at ${a.side} ${a.box.min[a.side].toFixed(2)}`,
          );
    });
    assert.ok(faces.length > 200, `${faces.length} walls`);
  }
  useMap("district");
});
