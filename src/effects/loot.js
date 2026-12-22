// Draws pickups, held weapons, pellets and shells. Everything on the ground is
// instanced: one draw call per kind of item, whatever the number of spots.
import * as T from "three";
import { weapon } from "../../art.js";
import { mergeJoints } from "../animation/merge.js";
import { TIERS } from "../core/config.js";
import { WEAPON, ITEMS } from "../items/bag.js";
import { sin, hypot, PI } from "../core/math.js";
const M = new T.Matrix4(),
  P = new T.Vector3(),
  Q = new T.Quaternion(),
  S = new T.Vector3(),
  E = new T.Euler(),
  C = new T.Color(),
  FWD = new T.Vector3(0, 0, 1);
const kinds = [...Object.keys(WEAPON), ...Object.keys(ITEMS)];
const colors = TIERS.map((t) => new T.Color(t.color));
export const hex = (n) => "#" + n.toString(16).padStart(6, "0");

export class Loot {
  constructor(scene, drops, roster) {
    this.drops = drops;
    this.material = new T.MeshStandardMaterial({
      vertexColors: true,
      emissive: 0xffffff,
      emissiveIntensity: 0.06,
    });
    this.geo = {};
    this.items = {};
    const n = drops.length;
    const inst = (geo, mat, count) => {
      const m = new T.InstancedMesh(geo, mat, count);
      m.frustumCulled = false;
      m.count = 0;
      scene.add(m);
      return m;
    };
    for (const k of kinds) {
      const g = weapon(k);
      mergeJoints(g);
      this.geo[k] = g.children[0].geometry;
      this.items[k] = inst(this.geo[k], this.material, n);
    }
    const glow = (opacity) =>
      new T.MeshBasicMaterial({
        transparent: true,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
      });
    this.rings = inst(
      new T.RingGeometry(0.82, 1, 40).rotateX(-PI / 2),
      new T.MeshBasicMaterial({ side: T.DoubleSide }),
      n,
    );
    // Beams fade towards the top, so rooftops can be read from the street.
    const beam = new T.CylinderGeometry(0.16, 0.3, 1, 8, 1, true).translate(
        0,
        0.5,
        0,
      ),
      c = new Float32Array(beam.attributes.position.count * 3);
    for (let i = 0; i < c.length; i += 3)
      c.fill(beam.attributes.position.getY(i / 3) > 0.5 ? 0 : 1, i, i + 3);
    beam.setAttribute("color", new T.BufferAttribute(c, 3));
    const lit = glow(0.5);
    lit.vertexColors = true;
    this.beams = inst(beam, lit, n);
    this.pellets = inst(
      new T.SphereGeometry(0.11, 8, 6),
      new T.MeshBasicMaterial(),
      24,
    );
    this.shells = inst(new T.SphereGeometry(1.15, 18, 12), glow(0.09), 4);
    for (let i = 0; i < n; i++)
      (this.rings.setColorAt(i, C), this.beams.setColorAt(i, C));
    for (let i = 0; i < 24; i++) this.pellets.setColorAt(i, C);
    for (let i = 0; i < 4; i++) this.shells.setColorAt(i, C.set(0x35c9ff));
    this.held = roster.map(() => {
      const m = new T.Mesh(this.geo.BAT, this.material);
      m.visible = false;
      scene.add(m);
      return m;
    });
  }
  update(sim, clock, eye, show = true) {
    for (const k of kinds) this.items[k].count = 0;
    let n = 0;
    if (show)
      for (const d of this.drops) {
        if (sim.time < d.ready || d.fresh) continue;
        Q.identity();
        this.rings.setMatrixAt(
          n,
          M.compose(P.set(d.x, d.y + 0.06, d.z), Q, S.set(1, 1, 1)),
        );
        this.rings.setColorAt(n, colors[d.tier]);
        const tall = 3 + d.tier * 2.5;
        this.beams.setMatrixAt(
          n,
          M.compose(P, Q, S.set(1 + d.tier * 0.2, tall, 1 + d.tier * 0.2)),
        );
        this.beams.setColorAt(n, colors[d.tier]);
        n++;
        if (hypot(d.x - eye.x, d.z - eye.z) < 3.2) continue; // never block the lens
        const m = this.items[d.type];
        m.setMatrixAt(
          m.count++,
          M.compose(
            P.set(d.x, d.y + 0.62 + sin(clock * 4 + d.x) * 0.12, d.z),
            Q.setFromEuler(E.set(0, clock * 1.8, d.type in WEAPON ? -0.5 : 0)),
            S.setScalar(d.type in WEAPON ? 1.1 : 1.35),
          ),
        );
      }
    for (const k of kinds) this.items[k].instanceMatrix.needsUpdate = true;
    for (const m of [this.rings, this.beams]) {
      m.count = n;
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
    n = 0;
    for (const q of sim.pellets) {
      if (!q.live) continue;
      Q.setFromUnitVectors(FWD, P.set(q.vx, q.vy, q.vz).normalize());
      this.pellets.setMatrixAt(
        n,
        M.compose(P.set(q.x, q.y, q.z), Q, S.set(1, 1, 7)),
      );
      this.pellets.setColorAt(n++, colors[q.tier]);
    }
    this.pellets.count = n;
    this.pellets.instanceMatrix.needsUpdate =
      this.pellets.instanceColor.needsUpdate = true;
    n = 0;
    for (const a of sim.team)
      if (a.hp > 0 && a.shield > 0)
        this.shells.setMatrixAt(
          n++,
          M.compose(
            P.set(a.rx, a.ry + 1, a.rz),
            Q.identity(),
            S.setScalar(1 + sin(clock * 6) * 0.03),
          ),
        );
    this.shells.count = n;
    this.shells.instanceMatrix.needsUpdate = true;
  }
  // Weapons are carried by the hand so every swing pose moves them.
  hold(a, seen, clock) {
    const o = this.held[a.id],
      kind = a.shot.live ? "BOOMERANG" : a.gear;
    o.visible = !!(seen && kind);
    if (!o.visible) return;
    o.geometry = this.geo[kind];
    o.scale.setScalar(!a.shot.live && kind === "KNUCKLES" ? 0.75 : 1);
    if (a.shot.live) {
      o.position.set(a.shot.x, a.shot.y + 1, a.shot.z);
      o.rotation.set(PI / 2, clock * 30, 0, "YXZ");
      return;
    }
    const hand = a.limbs[0].hand;
    (a.grip || hand).getWorldPosition(o.position);
    hand.getWorldQuaternion(o.quaternion);
    if (kind === "KNUCKLES") o.rotateX(PI);
    else if (kind === "SLINGSHOT") o.rotateX(a.move ? 1.4 : 1.2);
    else o.rotateX(a.move && a.move.gear ? 2.7 : 1.75);
  }
  // Small pictures of every item for the bag, shop and loadout.
  icons(renderer) {
    const size = 192,
      rt = new T.WebGLRenderTarget(size, size),
      scene = new T.Scene(),
      cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20),
      px = new Uint8Array(size * size * 4),
      canvas = document.createElement("canvas"),
      g = canvas.getContext("2d"),
      out = {};
    canvas.width = canvas.height = size;
    scene.add(new T.HemisphereLight(0xffffff, 0x8877aa, 3));
    const sun = new T.DirectionalLight(0xffffff, 2.5);
    sun.position.set(3, 5, 6);
    scene.add(sun);
    renderer.setRenderTarget(rt);
    const old = renderer.getClearAlpha();
    renderer.setClearAlpha(0);
    for (const k of kinds) {
      const m = new T.Mesh(this.geo[k], this.material);
      if (k in WEAPON)
        m.rotation.set(
          0.15,
          k === "STICK" || k === "KNUCKLES" ? -1.1 : 0.35,
          -0.75,
        );
      else m.rotation.set(0.3, 0.5, 0);
      m.updateMatrixWorld();
      const box = new T.Box3().setFromObject(m),
        half = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) * 0.54;
      box.getCenter(P);
      cam.left = cam.bottom = -half;
      cam.right = cam.top = half;
      cam.position.set(P.x, P.y, 10);
      cam.updateProjectionMatrix();
      scene.add(m);
      renderer.clear();
      renderer.render(scene, cam);
      renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
      scene.remove(m);
      const img = g.createImageData(size, size);
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const i = (y * size + x) * 4,
            j = ((size - 1 - y) * size + x) * 4;
          for (let c = 0; c < 3; c++)
            img.data[i + c] = 255 * Math.pow(px[j + c] / 255, 1 / 2.2);
          img.data[i + 3] = px[j + 3];
        }
      g.putImageData(img, 0, 0);
      out[k] = canvas.toDataURL();
    }
    renderer.setRenderTarget(null);
    renderer.setClearAlpha(old);
    rt.dispose();
    return out;
  }
}
