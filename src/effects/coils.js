// The mark of everything that is made by the people behind the Kick Coils: rings
// that glow, stacked between two dark collars. They are put on the item models as
// these load, so they cost no draw call and no paint on the sheet.
import * as T from "three";

export const GLOW = 0x2fe6ff;
// Metres in the item's own space, the hand at 0 (HOLD in animation/hands.js).
// `at`: the middle of a stack, `way`: along it, `r`: how far its rings are from
// the middle, twice if they are not round, `n` rings `gap` apart, `thick`, and
// `ends`: how far the collars are from the middle, none if left out.
const STACKS = {
  BAT: [
    { at: [0, 0.41, 0], r: 0.039, n: 3, gap: 0.052, thick: 0.016, ends: 0.092 },
  ],
  STICK: [
    {
      at: [0, 0.42, 0.007],
      r: 0.034,
      n: 4,
      gap: 0.052,
      thick: 0.016,
      ends: 0.118,
    },
  ],
  SLINGSHOT: [
    { at: [0, 0.125, 0], r: 0.056, n: 2, gap: 0.05, thick: 0.013, ends: 0.054 },
  ],
  BOOMERANG: [1, -1].map((s) => ({
    at: [s * 0.215, 0.2, 0],
    way: [s * 0.743, 0.669, 0],
    r: [0.086, 0.056],
    n: 2,
    gap: 0.05,
    thick: 0.012,
  })),
  // A cuff round the wrist, which the frame in the fist is held by.
  KNUCKLES: [
    {
      at: [-0.1, -0.3, 0],
      r: [0.152, 0.15],
      n: 3,
      gap: 0.062,
      thick: 0.021,
      ends: 0.11,
    },
  ],
  MEDKIT: [
    {
      at: [0, 0.545, -0.041],
      way: [1, 0, 0],
      r: 0.052,
      n: 3,
      gap: 0.05,
      thick: 0.014,
      ends: 0.085,
    },
  ],
  ENERGY: [
    { at: [0, 0.568, 0], r: 0.148, n: 1, thick: 0.013 },
    { at: [0, 0.05, 0], r: 0.148, n: 1, thick: 0.013 },
  ],
  TURBO: [
    {
      at: [0, 0.197, -0.005],
      way: [1, 0, 0],
      r: 0.058,
      n: 3,
      gap: 0.04,
      thick: 0.013,
    },
  ],
  SHIELD: [
    { at: [0, 0.362, 0.04], way: [0, 0, 1], r: 0.108, n: 1, thick: 0.014 },
  ],
  RAGE: [
    {
      at: [-0.075, 0.25, 0],
      way: [0, 0, 1],
      r: 0.118,
      n: 2,
      gap: 0.212,
      thick: 0.014,
    },
  ],
};
// Dark bars from one place to another.
const BARS = {
  KNUCKLES: [1, -1].map((s) => [
    [0, -0.05, s * 0.175],
    [-0.06, -0.23, s * 0.148],
    0.045,
  ]),
};
const UP = new T.Vector3(0, 1, 0),
  Q = new T.Quaternion(),
  M = new T.Matrix4(),
  A = new T.Vector3(),
  B = new T.Vector3(),
  DARK = [0.625, 0.835]; // a dark spot on the sheet
// Adds them to an item. `lit` is 1 where it glows. Gives the triangles that are
// new too, for the lighter model on the same corners.
export function coiled(g, kind) {
  const parts = [],
    add = (shape, lit, at, way, sx = 1, sz = 1) => {
      Q.setFromUnitVectors(UP, B.set(...way).normalize());
      shape.applyMatrix4(M.compose(A.set(...at), Q, new T.Vector3(sx, 1, sz)));
      parts.push({ shape, lit });
    };
  for (const s of STACKS[kind] || []) {
    const { at, way = [0, 1, 0], n, gap = 0, thick, ends } = s,
      [rx, rz] = [s.r].flat().length > 1 ? s.r : [s.r, s.r],
      to = (d) => at.map((v, i) => v + way[i] * d),
      ring = (d, t, lit, tall) => {
        const shape = new T.TorusGeometry(1, t / rx, 6, rx > 0.08 ? 20 : 14);
        shape.rotateX(Math.PI / 2).scale(1, rx * tall, 1);
        add(shape, lit, to(d), way, rx, rz);
      };
    for (let i = 0; i < n; i++) ring((i - (n - 1) / 2) * gap, thick, 1, 1);
    if (ends) for (const e of [-ends, ends]) ring(e, thick * 1.2, 0, 1.3);
  }
  for (const [from, to, w] of BARS[kind] || []) {
    const way = to.map((v, i) => v - from[i]),
      long = Math.hypot(...way);
    add(
      new T.BoxGeometry(w, long, w * 0.6),
      0,
      from.map((v, i) => v + way[i] / 2),
      way,
    );
  }
  const have = g.attributes.position.count,
    more = parts.reduce((n, p) => n + p.shape.attributes.position.count, 0),
    out = new T.BufferGeometry(),
    index = [],
    lit = new Float32Array(have + more);
  const all = {};
  for (const [k, size] of [
    ["position", 3],
    ["normal", 3],
    ["uv", 2],
  ]) {
    const a = (all[k] = new Float32Array((have + more) * size)),
      from = g.attributes[k];
    for (let i = 0; i < have; i++)
      for (let c = 0; c < size; c++) a[i * size + c] = from.getComponent(i, c);
    out.setAttribute(k, new T.BufferAttribute(a, size));
  }
  let at = have;
  for (const { shape, lit: on } of parts) {
    const { position, normal } = shape.attributes,
      n = position.count;
    all.position.set(position.array, at * 3);
    all.normal.set(normal.array, at * 3);
    for (let i = 0; i < n; i++) all.uv.set(DARK, (at + i) * 2);
    lit.fill(on, at, at + n);
    for (const i of shape.index.array) index.push(at + i);
    at += n;
  }
  out.setAttribute("lit", new T.BufferAttribute(lit, 1));
  out.setIndex([...g.index.array, ...index]);
  return { g: out, index };
}
