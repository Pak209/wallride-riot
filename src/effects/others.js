// Other people's skaters in town: any number of them, where the match has only
// its four. The nearest look like the player's own; those further off have fewer
// triangles and take a new pose only every other picture or so, and whoever is
// out of view takes none. Where they are and what they do is told from outside.
import * as T from "three";
import { skater } from "../../art.js";
import { forward } from "./shapes.js";
import { another } from "../characters/models.js";
import { RetargetAnimator } from "../animation/retarget.js";
import { OTHERS } from "../core/config.js";
import { detail } from "./detail.js";
import { groundAt } from "../core/world.js";

const ball = new T.Sphere(new T.Vector3(), 1.9),
  cone = new T.Frustum(),
  m = new T.Matrix4(),
  dark = { value: new T.Vector4() }; // nobody here has the light of `safe.js`

export class Others {
  constructor() {
    this.list = [];
    this.levels = OTHERS.levels;
    this.posed = 0; // how many took a new pose in the last picture
    this.seen = 0; // and how many were drawn
    this.broken = []; // whose state no pose can be made of: it came from outside
  }
  // `a`: a skater as the simulation has them. Gets a body.
  add(a, color) {
    // First the model: without it, a body made here would be left standing in the
    // middle of the map.
    const look = another(a.id, color, dark);
    if (!look) return null;
    const body = skater(a.id, color);
    // `c` is the colour, and the joints are what the animator moves.
    Object.assign(a, body);
    const anim = new RetargetAnimator(a, look.model, look.height);
    // The old body only supplies the motion: its meshes are never seen.
    const old = [];
    a.root.traverse((o) => o.isMesh && !o.isSkinnedMesh && old.push(o));
    for (const o of old) o.removeFromParent();
    forward(a.root);
    const o = { a, anim, look, level: null, due: 0, far: 0, turn: 0 };
    o.turn = this.list.push(o);
    return o;
  }
  remove(o) {
    const i = this.list.indexOf(o);
    if (i < 0) return;
    this.list.splice(i, 1);
    const { a, look } = o;
    a.root.removeFromParent();
    a.pad.removeFromParent();
    a.pad.geometry.dispose();
    a.pad.material.dispose();
    look.skin.skeleton.dispose();
    look.skin.material.dispose();
    look.gear.dispose();
  }
  clear() {
    for (const o of [...this.list]) this.remove(o);
  }
  // `rx`, `ry`, `rz` of each: where they are drawn.
  update(dt, clock, camera) {
    this.posed = this.seen = 0;
    cone.setFromProjectionMatrix(
      m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const o of this.list) {
      const { a } = o;
      o.far = camera.position.distanceTo(
        ball.center.set(a.rx, a.ry + 1.1, a.rz),
      );
      o.on = o.far < OTHERS.gone && cone.intersectsSphere(ball);
    }
    this.list.sort((a, b) => a.far - b.far);
    for (const { a, on } of this.list) a.root.visible = a.pad.visible = on;
    for (const o of this.list) o.due += dt;
    const seen = this.list.filter((o) => o.on);
    this.seen = seen.length;
    detail(seen, this.levels, OTHERS.stay, (o, l, changed) => {
      const { a, anim, look } = o;
      if (changed) {
        look.level(l.mesh);
        anim.strands.still = !l.hair;
      }
      if (++o.turn >= l.every || !o.at) {
        o.turn = 0;
        this.posed++;
        try {
          anim.update(Math.min(o.due, 1), a.rx, a.ry, a.rz, clock);
        } catch {
          this.broken.push(o);
        }
        o.due = 0;
      } else {
        // The pose of the last picture, further on.
        a.root.position.add(ball.center.set(a.rx, a.ry, a.rz).sub(o.at));
      }
      (o.at ||= new T.Vector3()).set(a.rx, a.ry, a.rz);
      // The shadow is under the body, which leans far ahead of the skates.
      const low = groundAt(a.rx, a.rz, a.ry + 0.1);
      ball.center.copy(a.hips.position).applyQuaternion(a.root.quaternion);
      a.pad.position.set(
        a.rx + ball.center.x / 2,
        low + 0.03,
        a.rz + ball.center.z / 2,
      );
      a.pad.scale.setScalar(Math.max(0.3, 1 - (a.ry - low) * 0.12));
    });
  }
}
