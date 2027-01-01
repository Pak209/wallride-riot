// The shapes of the four skaters that what they wear has to fit: how far the head
// and the trunk go, in every direction. Worked out from the models by
// tools/pack-looks.mjs. Places are metres on a body 1.8 m tall in its resting
// pose, as in tools/bodies.mjs: x to its left, y up, z to its front.
import looks from "../../models/looks.json" with { type: "json" };
import {
  AZ,
  EL,
  LOW,
  AROUND,
  ROWS,
  FOOT,
  STEP,
  AXIS,
  SLICE,
  CHEST,
  STRAP,
} from "./fit-grid.js";
const { sin, cos, asin, floor, min, max, PI } = Math,
  bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
// A place on a ring of `n` values, between two of them.
function ring(map, from, n, at) {
  at = ((at % n) + n) % n;
  const i = floor(at),
    k = at - i,
    a = map[from + i],
    b = map[from + ((i + 1) % n)];
  return a + (b - a) * k;
}
function sheet(map, n, rows, a, e) {
  e = min(rows - 1, max(0, e));
  const i = min(rows - 2, floor(e)),
    p = ring(map, i * n, n, a),
    q = ring(map, (i + 1) * n, n, a);
  return (p + (q - p) * (e - i)) / 1000;
}
// What goes for each skater and cannot be read off a map:
//   eye    how high the eyes are, from the middle of the head
//   crown  hats sit no further out than this: hair beyond it goes under them
//   tuck   and is not drawn there. Kiri's ponytail comes out at the top instead
//   top    a strap goes no higher over the shoulder than this, as it sinks when the
//          arms come down from the T-pose
const OWN = [
  { eye: -0.017, crown: 0.119, top: 0.185, tuck: false },
  { eye: -0.026, crown: 0.125, top: 0.205, tuck: false },
  { eye: 0, crown: 0.13, top: 0.16, tuck: true },
  { eye: 0, crown: 0.118, top: 0.185, tuck: true },
];
class Fit {
  constructor(id, q) {
    Object.assign(this, OWN[id], { id, mid: q.mid, shoulder: q.arm });
    this.hair = bytes(q.hair);
    this.bare = bytes(q.bare);
    this.trunk = bytes(q.trunk);
    this.slice = bytes(q.slice);
    // No field is empty: it takes what the one before it has.
    for (const l of [this.hair, this.trunk, this.slice])
      for (let i = 1; i < l.length; i++) l[i] ||= l[i - 1];
    // Where there is no skin there is hair.
    for (let i = 0; i < this.bare.length; i++) this.bare[i] ||= this.hair[i];
    // Hats are smooth: no further out than the crown, and evened out.
    let hat = Float32Array.from(this.hair, (r) => min(r, this.crown * 1000));
    for (let n = 0; n < 3; n++) {
      const was = hat;
      hat = was.map((r, i) => {
        const a = i % AZ,
          e = floor(i / AZ),
          at = (a, e) => was[min(EL - 1, max(0, e)) * AZ + ((a + AZ) % AZ)];
        return (
          (r * 2 + at(a - 1, e) + at(a + 1, e) + at(a, e - 1) + at(a, e + 1)) /
          6
        );
      });
    }
    this.hat = hat;
  }
  // How far the head goes that way, in radians from its front to its left and up.
  // `map`: "hair", "bare" (skin where there is some) or "hat".
  far(map, a, e) {
    return sheet(
      this[map],
      AZ,
      EL,
      (a / (2 * PI)) * AZ,
      (((e * 180) / PI - LOW) / (90 - LOW)) * (EL - 1),
    );
  }
  // The place there, `out` metres off it.
  head(map, a, e, out = 0) {
    const r = this.far(map, a, e) + out,
      [x, y, z] = this.mid;
    return [x + r * cos(e) * sin(a), y + r * sin(e), z + r * cos(e) * cos(a)];
  }
  // The same by the height over the eyes instead of an angle.
  level(map, a, up, out = 0) {
    const h = up + this.eye;
    let e = 0;
    for (let i = 0; i < 8; i++)
      e = asin(max(-0.85, min(0.97, h / (this.far(map, a, e) + out))));
    return this.head(map, a, e, out);
  }
  // A place on the trunk at height `y`.
  round(a, y, out = 0) {
    const r =
      sheet(
        this.trunk,
        AROUND,
        ROWS,
        (a / (2 * PI)) * AROUND,
        (y - FOOT) / STEP,
      ) + out;
    return [r * sin(a), y, AXIS + r * cos(a)];
  }
  // And over the left shoulder, by the angle from the front upwards.
  over(t, out = 0) {
    const r =
      min(this.top, ring(this.slice, 0, SLICE, (t / (2 * PI)) * SLICE) / 1000) +
      out;
    return [STRAP, this.shoulder - CHEST + r * sin(t), AXIS + r * cos(t)];
  }
}
export const fits = Object.values(looks).map((q, id) => new Fit(id, q));
// How bright the skin of each face is in its picture.
export const skinOf = Object.values(looks).map((q) => q.face);
export const lightOf = Object.values(looks).map((q) => q.light);
