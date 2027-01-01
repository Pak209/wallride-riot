// How a modelled skate stands. `low`: the points where its wheels touch the ground,
// from the ankle. They are turned on the way. `turn` puts the skate straight ahead,
// its first and last wheel level; `sole` is then the middle of its base, from the
// ankle, as low as the lowest wheel. The wheels are the lowest part of the mesh, and
// it is longest the way they roll.
import * as T from "three";
const X = new T.Vector3(1, 0, 0),
  Y = new T.Vector3(0, 1, 0);
export function footing(low) {
  const turn = new T.Quaternion(),
    tilt = new T.Quaternion();
  const mean = (f) => low.reduce((s, p) => s + f(p), 0) / low.length,
    x = mean((p) => p.x),
    z = mean((p) => p.z),
    xx = mean((p) => (p.x - x) ** 2),
    zz = mean((p) => (p.z - z) ** 2),
    xz = mean((p) => (p.x - x) * (p.z - z));
  turn.setFromAxisAngle(Y, -0.5 * Math.atan2(2 * xz, zz - xx));
  for (const p of low) p.applyQuaternion(turn);
  // The first and the last wheel, where they touch the ground.
  low.sort((a, b) => a.z - b.z);
  const wheel = (low.at(-1).z - low[0].z) / 5,
    touch = (l) => l.reduce((m, p) => (p.y < m.y ? p : m)),
    back = touch(low.filter((p) => p.z < low[0].z + wheel)),
    front = touch(low.filter((p) => p.z > low.at(-1).z - wheel)),
    slope = Math.atan2(front.y - back.y, front.z - back.z);
  turn.premultiply(tilt.setFromAxisAngle(X, slope));
  for (const p of low) p.applyQuaternion(tilt);
  const sole = new T.Vector3(
    mean((p) => p.x),
    touch(low).y,
    (front.z + back.z) / 2,
  );
  return { turn, sole };
}
