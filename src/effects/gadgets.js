// Draws what skaters have set down: ramps, clamps, and copies of themselves.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { MATCH } from "../core/config.js";
import { lifeOf, railOf } from "../items/gadgets.js";
import { min, sin, cos } from "../core/math.js";
import { bend } from "../characters/skin.js";
import { glow } from "./paint.js";

const M = new T.Matrix4(),
  N = new T.Matrix4(),
  P = new T.Vector3(),
  Q = new T.Quaternion(),
  S = new T.Vector3(),
  E = new T.Euler(0, 0, 0, "YXZ"),
  C = new T.Color();
// Flat paint with the light baked in.
const tint = (g, color) => {
  const c = new T.Color(color),
    n = g.attributes.normal,
    a = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) {
    const k = 0.76 + 0.24 * n.getY(i) + 0.1 * n.getZ(i);
    a.set([c.r * k, c.g * k, c.b * k], i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(a, 3));
  g.deleteAttribute("uv");
  return g.index ? g.toNonIndexed() : g;
};
const bar = (w, h, d, x, y, z, turn = 0) =>
  new T.BoxGeometry(w, h, d).rotateY(turn).translate(x, y, z);
// Each is two shapes: what is always the same, and the part in a skater's colour.
// Eight-sided and low, with arrows up its slopes: it works from every side.
function rampShapes() {
  const drum = (top, foot, high, y, color) =>
      tint(
        new T.CylinderGeometry(top, foot, high, 8).translate(0, y, 0),
        color,
      ),
    body = [
      drum(0.95, 1.5, 0.34, 0.17, 0x36426a),
      drum(0.5, 0.5, 0.1, 0.39, 0x1c2440),
    ];
  for (let i = 0; i < 8; i++)
    for (const s of [-1, 1])
      body.push(
        tint(
          bar(0.3, 0.06, 0.11, s * 0.1, 0, 0, -s * 0.75)
            .rotateX(0.56)
            .translate(0, 0.2, 1.14)
            .rotateY((i * Math.PI) / 4 + Math.PI / 8),
          0xfff1cf,
        ),
      );
  return [
    mergeGeometries(body),
    mergeGeometries([
      drum(1.5, 1.56, 0.07, 0.035, 0xffffff),
      drum(0.74, 0.84, 0.08, 0.38, 0xffffff),
    ]),
  ];
}
// A pair of jaws round the rail, and a lamp on top: green to whoever it lets by.
function clampShapes() {
  const body = [
    tint(bar(0.5, 0.16, 0.5, 0, 0.16, 0), 0x36426a),
    tint(bar(0.12, 0.42, 0.5, -0.24, 0, 0), 0x2a3350),
    tint(bar(0.12, 0.42, 0.5, 0.24, 0, 0), 0x2a3350),
  ];
  for (const s of [-1, 1])
    for (const z of [-0.17, 0, 0.17])
      body.push(
        tint(
          new T.ConeGeometry(0.08, 0.22, 4)
            .rotateZ((-s * Math.PI) / 2)
            .translate(s * 0.4, -0.02, z),
          0xfff1cf,
        ),
      );
  return [
    mergeGeometries(body),
    mergeGeometries([
      tint(bar(0.54, 0.08, 0.16, 0, 0.25, 0), 0xffffff),
      tint(new T.OctahedronGeometry(0.17).translate(0, 0.44, 0), 0xffffff),
    ]),
  ];
}
export class GadgetFx {
  // `skinOf(a)`: the mesh a skater is drawn with, or nothing yet.
  constructor(scene, skinOf) {
    this.scene = scene;
    this.skinOf = skinOf;
    const many = (geo, mat) => {
      const m = new T.InstancedMesh(geo, mat, MATCH.most);
      m.frustumCulled = false;
      m.count = 0;
      for (let i = 0; i < MATCH.most; i++) m.setColorAt(i, C.set(0xffffff));
      scene.add(m);
      return m;
    };
    const paint = () => new T.MeshBasicMaterial({ vertexColors: true });
    this.ramps = rampShapes().map((g) => many(g, paint()));
    this.clamps = clampShapes().map((g) => many(g, paint()));
    this.lights = many(
      new T.CylinderGeometry(0.9, 0.9, 1.5, 16, 1, true).translate(0, 0.95, 0),
      glow({ opacity: 0.16 }),
    );
    this.copies = new Map();
  }
  put(m, t, size, color, tall = 1) {
    Q.setFromEuler(E.set(0, t.yaw, 0));
    m.setColorAt(m.count, C.set(color));
    m.setMatrixAt(
      m.count++,
      M.compose(P.set(t.x, t.y, t.z), Q, S.set(size, size * tall, size)),
    );
  }
  // A skater once more, in the same pose somewhere else: it hangs on the same
  // bones, so it costs one draw and no thought. Those are in the space of the mesh
  // (skin.js), so moving the mesh moves it.
  copy(a, t, ours, clock) {
    const skin = this.skinOf(a);
    if (!skin) return;
    let c = this.copies.get(a);
    if (c && c.of !== skin) {
      c.mesh.removeFromParent();
      c = null;
    }
    if (!c) {
      const mesh = new T.SkinnedMesh(skin.geometry, skin.material);
      mesh.bind(skin.skeleton, skin.bindMatrix);
      mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false;
      mesh.frustumCulled = false;
      c = {
        mesh,
        of: skin,
        light: new T.MeshBasicMaterial({
          map: skin.material.map || null,
          color: 0x59e8ff,
          transparent: true,
          opacity: 0.5,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      };
      c.light.onBeforeCompile = (s) => (s.vertexShader = bend(s.vertexShader));
      this.copies.set(a, c);
      this.scene.add(mesh);
    }
    c.mesh.geometry = skin.userData.fewer || skin.geometry;
    // Its owner's side sees what it is. Others see a skater that flickers.
    c.mesh.material = ours ? c.light : skin.material;
    const beat = (clock * 9) | 0;
    c.mesh.visible = ours || (beat * 7919) % 11 !== 0 || (clock * 60) % 7 > 2;
    M.makeTranslation(t.x, t.y, t.z)
      .multiply(N.makeRotationY(t.yaw - a.yaw))
      .multiply(N.makeTranslation(-a.rx, -a.ry, -a.rz))
      .multiply(skin.matrixWorld);
    c.mesh.matrixWorld.copy(M);
  }
  update(sim, clock, p) {
    const { ramps, clamps, lights, copies } = this,
      all = [...ramps, ...clamps, lights];
    for (const m of all) m.count = 0;
    for (const c of copies.values()) c.mesh.visible = false;
    sim.team.forEach((a, i) => {
      const t = sim.traps[i];
      if (!t.live) return;
      const left = lifeOf(t) - t.age,
        // Opens with a snap, and blinks before it goes.
        size = min(1, t.age * 9) * (left < 0.2 ? left * 5 : 1),
        on = left > 1.5 || (left * 8) % 2 > 0.7,
        ours = a === p || (!!a.side && a.side === p.side);
      if (t.kind === 1) {
        this.put(ramps[0], t, size, 0xffffff);
        this.put(ramps[1], t, size, a.c);
        if (on) this.put(lights, t, size, a.c, 0.8 + 0.2 * sin(clock * 6));
      } else if (t.kind === 2) this.copy(a, t, ours, clock);
      else if (railOf(t)) {
        const lamp = ours ? 0x7be82c : 0xff3040;
        this.put(clamps[0], t, size * 1.25, 0xffffff);
        this.put(clamps[1], t, size * 1.25, lamp);
        if (on) this.put(lights, t, size * 0.5, lamp, 2);
      }
    });
    for (const m of all) {
      m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.visible;
    }
  }
}
