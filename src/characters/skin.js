// How the skin follows the bones. The usual blend averages where each bone
// would put a point, along straight lines, so a knee bent double or a twisted
// forearm goes thin. Here the bones' turns are averaged as turns, and a point
// turns about the middle of its own slice of the limb; only that middle moves
// by the usual blend ("centers of rotation", Le and Hodgins 2016). Points with
// the same weights move as one piece, so limbs keep their girth and a kneecap
// its shape. It reads two texels for each bone instead of four.
// The light needs more. Where one bone's hold gives way to another's, skin is not
// only turned but pulled askew, and faces elsewhere than its points turn to: an
// armpit was lit as if it were the edge of the arm. So each point also knows how
// fast its bones' shares change along the skin, and the shader works out from
// that which way the bent skin faces ("Accurate and efficient lighting for
// skinned models", Tarini and others 2014).
import * as T from "three";

const BINS = 24;
export const STEEP = 128; // the fastest a share changes along the skin, per metre
const PARS = /* glsl */ `
#ifdef USE_SKINNING
  uniform mat4 bindMatrix; // what packing did to the mesh, undone
  uniform highp sampler2D boneTexture; // for each bone, its turn and its shift
  attribute vec3 skinCenter;
  attribute vec4 skinAlong, skinAcross;
  vec4 boneTurn(float i) { return texelFetch(boneTexture, ivec2(int(i) * 2, 0), 0); }
  vec3 boneShift(float i) { return texelFetch(boneTexture, ivec2(int(i) * 2 + 1, 0), 0).xyz; }
  vec3 turned(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
#endif`;
const BASE = /* glsl */ `
#ifdef USE_SKINNING
  mat4 skinTurns = mat4(boneTurn(skinIndex.x), boneTurn(skinIndex.y),
    boneTurn(skinIndex.z), boneTurn(skinIndex.w));
  // Where each bone puts the middle, and the point from there.
  mat4x3 skinMiddles = mat4x3(
    turned(skinTurns[0], skinCenter) + boneShift(skinIndex.x),
    turned(skinTurns[1], skinCenter) + boneShift(skinIndex.y),
    turned(skinTurns[2], skinCenter) + boneShift(skinIndex.z),
    turned(skinTurns[3], skinCenter) + boneShift(skinIndex.w));
  vec4 skinTurn = skinTurns * skinWeight;
  float skinSize = length(skinTurn);
  skinTurn /= skinSize;
  vec3 skinArm = turned(skinTurn, (bindMatrix * vec4(position, 1.0)).xyz - skinCenter);
#endif`;
// Where a small step along the skin leads after the bones have moved.
const step = (way, shares) => /* glsl */ `{
    vec4 g = ${shares} * ${STEEP}.0, d = skinTurns * g / skinSize;
    vec3 spin = 2.0 * (skinTurn.w * d.xyz - d.w * skinTurn.xyz - cross(d.xyz, skinTurn.xyz));
    ${way} = turned(skinTurn, ${way}) + cross(spin, skinArm) + skinMiddles * g;
  }`;
const NORMAL = /* glsl */ `
#ifdef USE_SKINNING
  {
    vec3 n = normalize(objectNormal);
    float s = n.z < 0.0 ? -1.0 : 1.0, a = -1.0 / (s + n.z), b = n.x * n.y * a;
    vec3 along = vec3(1.0 + s * n.x * n.x * a, s * b, -s * n.x),
      across = vec3(b, s + n.y * n.y * a, -n.y);
    ${step("along", "skinAlong")}
    ${step("across", "skinAcross")}
    objectNormal = turned(skinTurn, n);
    // In folds so tight that the skin turns over, its points' turn is better. Not
    // where one opens and the skin is pulled out of it, as under a ponytail.
    vec3 bent = cross(along, across);
    float wide = length(bent);
    bent /= max(wide, 1e-6);
    objectNormal = mix(objectNormal, bent,
      max(smoothstep(0.0, 0.35, dot(objectNormal, bent)), smoothstep(1.2, 2.0, wide)));
  }
#endif`;
const PLACE = /* glsl */ `
#ifdef USE_SKINNING
  transformed = skinArm + skinMiddles * skinWeight;
#endif`;
// Puts this blend in the place of three's own in a vertex shader.
export const bend = (vertex) =>
  vertex
    .replace("#include <skinning_pars_vertex>", PARS)
    .replace("#include <skinbase_vertex>", BASE)
    .replace("#include <skinnormal_vertex>", NORMAL)
    .replace("#include <skinning_vertex>", PLACE);
// For what is worn and does not bend: each point goes with its first bone alone.
export const stiff = (vertex) =>
  vertex
    .replace("#include <skinning_pars_vertex>", PARS)
    .replace("#include <skinbase_vertex>", "vec4 held = boneTurn(skinIndex.x);")
    .replace(
      "#include <skinnormal_vertex>",
      "objectNormal = turned(held, objectNormal);",
    )
    .replace(
      "#include <skinning_vertex>",
      "transformed = turned(held, transformed) + boneShift(skinIndex.x);",
    );

// For the fragment shader: which way the skin faces there. Where it is pulled so
// far that it turns over, as under a flying ponytail, its points face away from
// the eye that sees it, and it would glow like an edge. There the triangle itself
// says it. `eye` is the way from the skin to the eye.
export const FACING = /* glsl */ `
vec3 facing(vec3 normal, vec3 eye) {
  vec3 face = normalize(cross(dFdx(eye), dFdy(eye)));
  return normalize(mix(face, normal, smoothstep(0.0, 0.3, dot(face, normal))));
}`;

const p = new T.Vector3(),
  c = new T.Vector3(),
  sum = new T.Vector3(),
  q = new T.Quaternion(),
  one = new T.Quaternion();

// Where the usual blend is partly the better one: a shoulder that turns as one
// piece stands up square when the arm comes down from the T-pose, and a hip that
// keeps all of its girth balloons in a crouch. How much of it there, by the two
// bones that a point hangs between.
const LOOSE = { arm: 0.5, leg: 0.6 };
const part = (name) =>
  /fore|lower|hand|finger|thumb|foot|toe|(left|right)leg$/i.test(name)
    ? ""
    : /arm/i.test(name)
      ? "arm"
      : /leg|thigh/i.test(name)
        ? "leg"
        : "body";
function loose(a, b) {
  const [p, q] = [part(a), part(b)];
  return (p === "body" && LOOSE[q]) || (q === "body" && LOOSE[p]) || 0;
}

// Each bone's turn and shift from its resting place, in the mesh's own space.
class Bones extends T.Skeleton {
  constructor(old, mesh) {
    super(old.bones, old.boneInverses);
    const n = this.bones.length;
    mesh.updateWorldMatrix(true, true);
    const back = mesh.matrixWorld.clone().invert(),
      m = new T.Matrix4();
    this.rest = this.bones.map((b) => {
      const r = { at: new T.Vector3(), back: new T.Quaternion() };
      m.multiplyMatrices(back, b.matrixWorld).decompose(r.at, r.back, p);
      r.back.invert();
      return r;
    });
    // Parents first. A bone hangs on another bone or on the mesh itself.
    this.up = this.bones.map((b) => this.bones.indexOf(b.parent));
    const deep = (i) => (i < 0 ? 0 : 1 + deep(this.up[i]));
    this.order = this.bones.map((_, i) => i).sort((a, b) => deep(a) - deep(b));
    this.turn = this.bones.map(() => new T.Quaternion());
    this.at = this.bones.map(() => new T.Vector3());
    this.shift = this.bones.map(() => new T.Vector3());
    // The turn from rest, as the shader has it.
    this.from = this.bones.map(() => new T.Quaternion());
    this.data = new Float32Array(n * 8);
    this.boneTexture = new T.DataTexture(
      this.data,
      n * 2,
      1,
      T.RGBAFormat,
      T.FloatType,
    );
    this.update();
  }
  update() {
    // Skeleton's own constructor calls this too early.
    if (!this.order) return;
    const { bones, up, turn, at, from, shift, rest, data } = this;
    for (let n = 0; n < bones.length; n++) {
      const i = this.order[n],
        b = bones[i],
        u = up[i];
      if (u < 0) {
        turn[i].copy(b.quaternion);
        at[i].copy(b.position);
      } else {
        turn[i].multiplyQuaternions(turn[u], b.quaternion);
        at[i].copy(b.position).applyQuaternion(turn[u]).add(at[u]);
      }
      from[i].multiplyQuaternions(turn[i], rest[i].back);
      // A turn has two signs. Taking the parent's keeps a blend of the two on
      // the short way round.
      if (from[i].dot(u < 0 ? one : from[u]) < 0)
        from[i].set(-from[i].x, -from[i].y, -from[i].z, -from[i].w);
      shift[i].copy(rest[i].at).applyQuaternion(from[i]).negate().add(at[i]);
      from[i].toArray(data, i * 8);
      shift[i].toArray(data, i * 8 + 4);
    }
    this.boneTexture.needsUpdate = true;
  }
}

// The middle of the slice that each point belongs to: the points that two bones
// hold in the same shares. Worked out from the weights, so packs stay small.
function middles(mesh, rest, up, { n, ix, X, J, W }) {
  const area = new Float32Array(n),
    out = new Float32Array(n * 3),
    tables = new Map(),
    N = rest.length;
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i] * 3,
      b = ix[i + 1] * 3,
      e = ix[i + 2] * 3,
      ux = X[b] - X[a],
      uy = X[b + 1] - X[a + 1],
      uz = X[b + 2] - X[a + 2],
      vx = X[e] - X[a],
      vy = X[e + 1] - X[a + 1],
      vz = X[e + 2] - X[a + 2],
      s = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    area[a / 3] += s;
    area[b / 3] += s;
    area[e / 3] += s;
  }
  const names = mesh.skeleton.bones.map((b) => b.name),
    plain = new Map();
  // Every pair of bones that hold a point, lower number first.
  const pairs = (i, use) => {
    for (let a = 0; a < 3; a++)
      for (let b = a + 1; b < 4; b++) {
        const w = W[i * 4 + a],
          v = W[i * 4 + b];
        if (!w || !v) continue;
        const j = J[i * 4 + a],
          k = J[i * 4 + b];
        if (j < k) use(j * N + k, (v / (w + v)) * (BINS - 1), w * v);
        else use(k * N + j, (w / (w + v)) * (BINS - 1), w * v);
      }
  };
  for (let i = 0; i < n; i++)
    pairs(i, (key, t, w) => {
      let m = tables.get(key);
      if (!m) tables.set(key, (m = new Float64Array(BINS * 4)));
      const b = Math.min(BINS - 2, Math.floor(t));
      for (const [o, f] of [
        [b, 1 - t + b],
        [b + 1, t - b],
      ]) {
        const s = f * w * area[i];
        for (let k = 0; k < 3; k++) m[o * 4 + k] += s * X[i * 3 + k];
        m[o * 4 + 3] += s;
      }
    });
  for (const [key, m] of tables) {
    // Neighbouring slices lend each other their middles, most to those that
    // have few points.
    for (let r = 0; r < 3; r++) {
      const old = m.slice();
      for (let b = 0; b < BINS; b++)
        for (let k = 0; k < 4; k++)
          m[b * 4 + k] =
            old[b * 4 + k] +
            0.5 * ((old[b * 4 - 4 + k] || 0) + (old[b * 4 + 4 + k] || 0));
    }
    const j = Math.floor(key / N),
      k = key % N,
      joint = up[k] === j ? rest[k].at : up[j] === k ? rest[j].at : null;
    let last = null;
    for (const b of [...Array(BINS).keys(), ...Array(BINS).keys()].map(
      (b, i) => (i < BINS ? b : BINS - 1 - b),
    )) {
      const s = m[b * 4 + 3];
      if (s > 0) {
        for (let k = 0; k < 3; k++) m[b * 4 + k] /= s;
        m[b * 4 + 3] = -1; // done
        last = b;
      } else if (s === 0 && last !== null)
        for (let k = 0; k < 3; k++) m[b * 4 + k] = m[last * 4 + k];
    }
    // Half way between two bones that share a joint, that joint is the middle,
    // however much of the slice is a pad on one side of it.
    if (joint)
      for (let b = 0; b < BINS; b++) {
        const t = b / (BINS - 1),
          f = (4 * t * (1 - t)) ** 2;
        m[b * 4] += (joint.x - m[b * 4]) * f;
        m[b * 4 + 1] += (joint.y - m[b * 4 + 1]) * f;
        m[b * 4 + 2] += (joint.z - m[b * 4 + 2]) * f;
      }
  }
  for (let i = 0; i < n; i++) {
    let s = 0,
      own = 0;
    pairs(i, (key, t, w) => {
      const m = tables.get(key),
        b = Math.min(BINS - 2, Math.floor(t)),
        f = t - b;
      s += w;
      if (!plain.has(key))
        plain.set(key, loose(names[Math.floor(key / N)], names[key % N]));
      own += w * plain.get(key);
      for (let k = 0; k < 3; k++)
        out[i * 3 + k] += w * (m[b * 4 + k] * (1 - f) + m[b * 4 + 4 + k] * f);
    });
    // A point that is its own middle moves by the usual blend. To one that hangs
    // on a single bone it is all the same.
    if (s) own /= s;
    for (let k = 0; k < 3; k++)
      out[i * 3 + k] = s
        ? (out[i * 3 + k] / s) * (1 - own) + X[i * 3 + k] * own
        : X[i * 3 + k];
  }
  return out;
}

// How fast the shares of a point's bones change along the skin, in two ways at
// right angles that the shader finds again from the normal.
function slopes(mesh, { n, ix, X, J, W }) {
  const N = mesh.geometry.attributes.normal,
    seen = new Map(),
    same = new Uint32Array(n), // texture seams double points; these are one
    area = new Float32Array(n),
    G = new Float32Array(n * 12),
    along = new Int16Array(n * 4),
    across = new Int16Array(n * 4),
    alone = new Uint8Array(n), // the bone that holds all of a point, plus one
    E = new Float64Array(9), // a triangle's edges, across from its corners
    R = new Float64Array(9), // which way the share of a corner grows
    S = new Float64Array(mesh.skeleton.bones.length * 3),
    whole = (v) => Math.round((v + 1) * 25000);
  for (let i = 0; i < n; i++) {
    const key =
        (whole(X[i * 3]) * 131072 + whole(X[i * 3 + 1])) * 131072 +
        whole(X[i * 3 + 2]),
      first = seen.get(key);
    if (first === undefined) seen.set(key, i);
    same[i] = first ?? i;
    if (W[i * 4] === 1) alone[i] = J[i * 4] + 1;
  }
  for (let i = 0; i < ix.length; i += 3) {
    for (let k = 0; k < 9; k++) {
      const c = k % 3,
        t = (k - c) / 3;
      E[k] =
        X[ix[i + ((t + 2) % 3)] * 3 + c] - X[ix[i + ((t + 1) % 3)] * 3 + c];
    }
    const x = E[1] * E[5] - E[2] * E[4],
      y = E[2] * E[3] - E[0] * E[5],
      z = E[0] * E[4] - E[1] * E[3],
      size = Math.sqrt(x * x + y * y + z * z),
      one = alone[ix[i]];
    if (!size) continue;
    for (let k = 0; k < 3; k++) area[same[ix[i + k]]] += size;
    // Most triangles hang on one bone, whose share is the same everywhere.
    if (one && one === alone[ix[i + 1]] && one === alone[ix[i + 2]]) continue;
    for (let k = 0; k < 9; k += 3) {
      R[k] = (y * E[k + 2] - z * E[k + 1]) / size;
      R[k + 1] = (z * E[k] - x * E[k + 2]) / size;
      R[k + 2] = (x * E[k + 1] - y * E[k]) / size;
    }
    // Each bone's change over the triangle, for all corners that it holds.
    S.fill(0);
    for (let k = 0; k < 12; k++) {
      const u = (k >> 2) * 3,
        a = ix[i + (k >> 2)] * 4 + (k & 3);
      for (let r = 0; r < 3; r++) S[J[a] * 3 + r] += W[a] * R[u + r];
    }
    for (let k = 0; k < 12; k++) {
      const a = ix[i + (k >> 2)],
        b = J[a * 4 + (k & 3)] * 3,
        o = (same[a] * 4 + (k & 3)) * 3;
      if (W[a * 4 + (k & 3)]) for (let r = 0; r < 3; r++) G[o + r] += S[b + r];
    }
  }
  const f = 32767 / STEEP,
    put = (out, i, x, y, z) => {
      const o = same[i] * 12,
        g = (k) => x * G[o + k] + y * G[o + k + 1] + z * G[o + k + 2],
        sum = g(0) + g(3) + g(6) + g(9);
      // What bones that only a neighbour has would add moves with the others.
      // All four add up to nothing to the last digit, or resting skin would turn.
      for (let k = 3, left = 0; k >= 0; k--) {
        const v = k
          ? Math.round(((g(k * 3) - W[i * 4 + k] * sum) * f) / area[same[i]])
          : left;
        out[i * 4 + k] = Math.max(-32767, Math.min(32767, v || 0));
        left -= out[i * 4 + k];
      }
    };
  for (let i = 0; i < n; i++) {
    const { x, y, z } = p.fromBufferAttribute(N, i).normalize(),
      s = z < 0 ? -1 : 1,
      a = -1 / (s + z),
      b = x * y * a;
    put(along, i, 1 + s * x * x * a, s * b, -s * x);
    put(across, i, b, s + y * y * a, -y);
  }
  return [along, across];
}

// Gives a rigged mesh this skin, in its resting pose. Its materials need
// `bend` on their vertex shaders. `hang` is enough for a copy of a mesh that has
// it, for they share their points.
export function hang(mesh) {
  const s = new Bones(mesh.skeleton, mesh);
  // Packing scaled and moved the mesh, and put the way back into the bones.
  const r = s.rest[0];
  mesh.skeleton = s;
  mesh.bindMatrix
    .compose(r.at, q.copy(r.back).invert(), p.set(1, 1, 1))
    .multiply(s.boneInverses[0]);
  // The same sum for whoever asks where a point is.
  mesh.applyBoneTransform = (i, v) => {
    const { skinCenter, skinWeight, skinIndex } = mesh.geometry.attributes;
    c.fromBufferAttribute(skinCenter, i);
    v.applyMatrix4(mesh.bindMatrix).sub(c);
    q.set(0, 0, 0, 0);
    sum.set(0, 0, 0);
    for (let k = 0; k < 4; k++) {
      const w = skinWeight.getComponent(i, k);
      if (!w) continue;
      const b = skinIndex.getComponent(i, k),
        t = s.from[b];
      q.x += t.x * w;
      q.y += t.y * w;
      q.z += t.z * w;
      q.w += t.w * w;
      sum.addScaledVector(p.copy(c).applyQuaternion(t).add(s.shift[b]), w);
    }
    return v.applyQuaternion(q.normalize()).add(sum);
  };
  return s;
}
// `change` may put other points into its geometry first.
export function soften(mesh, change) {
  const s = hang(mesh);
  change?.(mesh);
  const g = mesh.geometry,
    { position: P, skinIndex: J, skinWeight: W } = g.attributes,
    n = P.count,
    d = {
      n,
      ix: g.index.array,
      X: new Float32Array(n * 3),
      J: J.array,
      W: new Float32Array(n * 4),
    };
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(P, i)
      .applyMatrix4(mesh.bindMatrix)
      .toArray(d.X, i * 3);
    for (let k = 0; k < 4; k++) d.W[i * 4 + k] = W.getComponent(i, k);
  }
  const M = new T.BufferAttribute(middles(mesh, s.rest, s.up, d), 3),
    [along, across] = slopes(mesh, d);
  g.setAttribute("skinCenter", M);
  g.setAttribute("skinAlong", new T.BufferAttribute(along, 4, true));
  g.setAttribute("skinAcross", new T.BufferAttribute(across, 4, true));
  return mesh;
}
