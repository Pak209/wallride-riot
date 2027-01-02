// Still pictures for a conversation: where the lens stands while somebody
// talks. The box with the words takes the lower half of the screen, so it aims
// below the faces. It moves in a little as long as a shot lasts.
import { sin, cos, min, atan2 } from "../core/math.js";
import { clearance } from "../core/world.js";

// From `turn` radians beside where `yaw` points, `far` away and `high` up,
// looking at a place whose middle is at the height `aim`.
const from = ({ x, y, z }, yaw, turn, far, high, aim) => ({
  eye: [x + sin(yaw + turn) * far, y + high, z + cos(yaw + turn) * far],
  at: [x, y + aim, z],
});
const spot = (a) => ({ x: a.rx ?? a.x, y: a.ry ?? a.y, z: a.rz ?? a.z });
const between = (...all) => {
  const n = all.length,
    sum = (k) => all.reduce((s, q) => s + spot(q)[k], 0) / n;
  return { x: sum("x"), y: sum("y"), z: sum("z") };
};
export const SHOTS = {
  you: ({ you }) => from(spot(you), you.yaw, 0.5, 2.6, 1.45, 0.62),
  foe: ({ foes: [a] }) => from(spot(a), a.yaw, -0.4, 2.6, 1.4, 0.62),
  // Over their shoulder, up at the sky.
  up: ({ you }) => {
    const q = spot(you);
    return {
      eye: [q.x + 1.2, q.y + 1.1, q.z - 3.4],
      at: [q.x + 2.6, q.y + 3.4, q.z + 6],
    };
  },
  gang: ({ foes }) => from(between(...foes), foes[1].yaw, 0.28, 4.6, 1.3, 0.3),
  dez: ({ dez }) => from(dez, dez.yaw, 0.42, 2.5, 1.5, 0.66),
  both: ({ you, dez }) => {
    const q = spot(you),
      to = atan2(dez.x - q.x, dez.z - q.z);
    return from(between(q, dez), to, -1.35, 4.2, 1.5, 0.3);
  },
};
export class Shot {
  constructor(camera) {
    this.camera = camera;
    this.now = null;
  }
  // `cast`: { you, foes, dez }, each with a place and `yaw`.
  cut(name, cast) {
    const s = SHOTS[name]?.(cast) || null;
    if (s) {
      // Not from inside a wall.
      const free = clearance(...s.at, ...s.eye, 0.25);
      if (free < 1)
        s.eye = s.eye.map(
          (v, i) => s.at[i] + (v - s.at[i]) * Math.max(0.35, free * 0.95),
        );
    }
    this.now = s;
    this.t = 0;
  }
  // A place that moves: { eye, at }, for this picture only.
  follow({ eye, at }) {
    this.camera.position.set(...eye);
    this.camera.lookAt(...at);
    this.camera.updateMatrixWorld();
  }
  end() {
    this.now = null;
  }
  // After the chase camera, which takes over again by itself.
  frame(dt) {
    const s = this.now;
    if (!s) return;
    this.t += dt;
    const k = 0.1 * min(1, this.t / 7),
      to = (i) => s.eye[i] + (s.at[i] - s.eye[i]) * k;
    this.camera.position.set(to(0), to(1), to(2));
    this.camera.lookAt(...s.at);
    this.camera.updateMatrixWorld();
  }
}
