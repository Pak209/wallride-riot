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
  }
  // `a`: a skater as the simulation has them. Gets a body.
  add(a, color) {
    const body = skater(a.id, color),
      look = another(a.id, color, dark);
    if (!look) return null;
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
  clear() {
    for (const { a, look } of this.list) {
      a.root.removeFromParent();
      a.pad.removeFromParent();
      a.pad.geometry.dispose();
      a.pad.material.dispose();
      look.skin.skeleton.dispose();
      look.skin.material.dispose();
      look.gear.dispose();
    }
    this.list.length = 0;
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
    let n = 0,
      used = 0;
    for (const o of this.list) {
      const { a, anim, look } = o;
      a.root.visible = a.pad.visible = o.on;
      o.due += dt;
      if (!o.on) continue;
      this.seen++;
      // So many of the nearest have each level. One who has it keeps it for a
      // little further, or they would change to and fro.
      const fits = (l) =>
        used < l.most && o.far < l.within * (o.level === l ? OTHERS.stay : 1);
      while (n < this.levels.length - 1 && !fits(this.levels[n]))
        (n++, (used = 0));
      used++;
      const l = this.levels[n];
      if (o.level !== l) {
        o.level = l;
        look.level(l.mesh);
        anim.strands.still = !l.hair;
      }
      if (++o.turn >= l.every || !o.at) {
        o.turn = 0;
        this.posed++;
        anim.update(Math.min(o.due, 1), a.rx, a.ry, a.rz, clock);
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
    }
  }
}
