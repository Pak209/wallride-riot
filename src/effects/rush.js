// Draws what a rush is about: courier drones, the rings of a race and the
// crown. All of it is built once and hidden between rushes, so nothing is
// allocated during play.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RUSH, VEIL } from "../core/config.js";
import { DRONES, ringAt, ringCount } from "../core/rush.js";
import { sin, cos, atan2, min, max, hypot } from "../core/math.js";
import { glow } from "./paint.js";
import { middle } from "./place.js";
import { faint, worn } from "./veil.js";
const M = new T.Matrix4(),
  P = new T.Vector3(),
  OVER = new T.Vector3(), // where whoever has the crown is drawn
  Q = new T.Quaternion(),
  S = new T.Vector3(),
  E = new T.Euler(0, 0, 0, "YXZ"),
  C = new T.Color(),
  WHITE = new T.Color(0xffffff);
export const RING = 0xb6ff3c,
  CROWN = 0xffc62b;
// Bright flat paint with the light baked in, so it stands out in any arena.
const tint = (g, color) => {
  const c = new T.Color(color),
    up = g.attributes.normal,
    a = new Float32Array(up.count * 3);
  for (let i = 0; i < up.count; i++) {
    const k = 0.78 + 0.22 * up.getY(i) + 0.1 * up.getZ(i);
    a[i * 3] = c.r * k;
    a[i * 3 + 1] = c.g * k;
    a[i * 3 + 2] = c.b * k;
  }
  g.setAttribute("color", new T.BufferAttribute(a, 3));
  return g.index ? g.toNonIndexed() : g;
};
// A round courier with a visor, four arms and a crate slung underneath. White
// parts take the colour of the drone.
function droneShape() {
  const parts = [
    tint(new T.SphereGeometry(0.42, 14, 10).scale(1, 0.72, 1.15), 0x55607f),
    tint(new T.TorusGeometry(0.43, 0.06, 6, 20).rotateX(Math.PI / 2), 0xffffff),
    tint(new T.BoxGeometry(0.46, 0.16, 0.1).translate(0, 0.05, 0.44), 0xffffff),
    tint(new T.BoxGeometry(0.44, 0.32, 0.44).translate(0, -0.46, 0), 0xffffff),
    tint(new T.BoxGeometry(0.48, 0.07, 0.48).translate(0, -0.46, 0), 0x3a4460),
  ];
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      parts.push(
        tint(
          new T.BoxGeometry(0.09, 0.07, 0.62)
            .rotateY((x * z * Math.PI) / 4)
            .translate(x * 0.45, 0.12, z * 0.45),
          0x6b7698,
        ),
        tint(
          new T.TorusGeometry(0.3, 0.045, 5, 16)
            .rotateX(Math.PI / 2)
            .translate(x * 0.68, 0.18, z * 0.68),
          0xffffff,
        ),
      );
  return mergeGeometries(parts);
}
function crownShape() {
  const parts = [
    new T.CylinderGeometry(0.4, 0.36, 0.2, 10, 1, true).toNonIndexed(),
  ];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    parts.push(
      new T.ConeGeometry(0.13, 0.36, 4)
        .translate(sin(a) * 0.37, 0.26, cos(a) * 0.37)
        .toNonIndexed(),
      new T.OctahedronGeometry(0.075).translate(
        sin(a) * 0.37,
        0.47,
        cos(a) * 0.37,
      ),
    );
  }
  return mergeGeometries(parts);
}
export class RushFx {
  constructor(scene) {
    const many = (geo, mat, n) => {
      const m = new T.InstancedMesh(geo, mat, n);
      m.frustumCulled = false;
      m.count = 0;
      for (let i = 0; i < n; i++) m.setColorAt(i, WHITE);
      scene.add(m);
      return m;
    };
    this.drones = many(
      droneShape(),
      new T.MeshBasicMaterial({ vertexColors: true, fog: false }),
      RUSH.drones,
    );
    this.rotors = many(
      new T.CircleGeometry(0.27, 14).rotateX(-Math.PI / 2),
      glow({ opacity: 0.3 }),
      RUSH.drones * 4,
    );
    this.rings = many(
      new T.TorusGeometry(RUSH.ringSize * 0.72, 0.13, 8, 36),
      new T.MeshBasicMaterial({ fog: false }),
      RUSH.rings,
    );
    this.film = many(
      new T.CircleGeometry(RUSH.ringSize * 0.7, 28),
      faint(glow({ opacity: 0.16 })),
      RUSH.rings,
    );
    // Tall lights that show from anywhere where to go.
    this.beams = many(
      new T.CylinderGeometry(0.35, 0.6, 40, 10, 1, true).translate(0, 20, 0),
      faint(glow({ opacity: 0.2 })),
      RUSH.rings,
    );
    this.crown = new T.Mesh(
      crownShape(),
      new T.MeshStandardMaterial({
        color: CROWN,
        emissive: 0xff9a00,
        emissiveIntensity: 1.1,
        roughness: 0.25,
        metalness: 0.6,
        side: T.DoubleSide,
      }),
    );
    // It would hide its holder from a lens that is close behind.
    this.crown.material.alphaToCoverage = true;
    this.crown.material.onBeforeCompile = (s) => worn(s, VEIL.crown);
    this.crown.visible = false;
    scene.add(this.crown);
    this.all = [this.drones, this.rotors, this.rings, this.film, this.beams];
  }
  put(m, x, y, z, scale, color, yaw = 0, pitch = 0, roll = 0) {
    Q.setFromEuler(E.set(pitch, yaw, roll));
    m.setColorAt(m.count, color);
    m.setMatrixAt(m.count++, M.compose(P.set(x, y, z), Q, S.setScalar(scale)));
  }
  update(sim, clock, me) {
    for (const m of this.all) m.count = 0;
    this.crown.visible = false;
    const r = sim.rush;
    if (r && r.kind === 1)
      for (const d of r.drones) {
        if (!d.live) continue;
        const hurt = d.hurt > 0,
          y = d.y + sin(clock * 3 + d.type * 2) * 0.12,
          size = d.type === 2 ? 1.5 : 1.25,
          shake = hurt ? sin(clock * 60) * 0.25 : 0;
        C.setHex(DRONES[d.type].color);
        this.put(
          this.drones,
          d.x,
          y,
          d.z,
          size,
          hurt && sin(clock * 40) > 0 ? WHITE : C,
          d.yaw,
          min(0.45, d.v * 0.028),
          shake,
        );
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            const s = sin(d.yaw),
              c = cos(d.yaw),
              q = 0.68 * size;
            this.put(
              this.rotors,
              d.x + (a * c + b * s) * q,
              y + 0.24 * size,
              d.z + (b * c - a * s) * q,
              size * (0.95 + 0.1 * sin(clock * 50 + a)),
              C,
            );
          }
        this.put(this.beams, d.x, y + 0.8, d.z, 0.55, C);
      }
    else if (r && r.kind === 2) {
      const n = ringCount(r);
      for (let i = me.ring; i < n; i++) {
        const g = ringAt(r, i),
          // Each ring faces the way the line runs.
          from = i ? ringAt(r, i - 1) : me,
          next = i === me.ring,
          yaw = atan2(g.x - from.x, g.z - from.z);
        C.setHex(next ? RING : 0x3f7f8f);
        const pulse = next ? 1 + 0.05 * sin(clock * 8) : 0.8;
        this.put(this.rings, g.x, g.y, g.z, pulse, C, yaw);
        if (!next) continue;
        this.put(this.film, g.x, g.y, g.z, pulse, C, yaw);
        this.put(this.beams, g.x, g.y + 2.6, g.z, 1, C);
      }
    } else if (r && r.kind === 3) {
      const h = r.holder,
        at = h ? middle(h, OVER) : r,
        { x, z } = at,
        y = at.y + (h ? 2.75 : 1.3 + sin(clock * 3) * 0.15);
      this.crown.visible = true;
      this.crown.position.set(x, y, z);
      this.crown.rotation.y = clock * 2;
      this.crown.scale.setScalar(h ? 1.15 : 1.7);
      // Not over the player's own head, where it would block the view.
      if (h !== me) this.put(this.beams, x, y + 0.6, z, 0.8, C.setHex(CROWN));
    }
    for (const m of this.all) {
      m.visible = m.count > 0;
      if (m.visible)
        m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
  }
}
