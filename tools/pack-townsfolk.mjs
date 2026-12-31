// Packs the people of Kagari Ward into models/townsfolk.glb: each one a mesh of a
// few thousand triangles with a small texture, and a plain skeleton worked out
// from the shape. They stand in a T-pose, face +z and are 1.8 m tall; the game
// sizes them. Not needed for normal builds.
//   npm i --no-save @gltf-transform/core @gltf-transform/extensions \
//     @gltf-transform/functions meshoptimizer sharp
//   node tools/pack-townsfolk.mjs FOLDER   (FOLDER/cook.glb, clerk.glb, ...)
//
// Every point hangs on one joint: `_hold` says how much it goes with the bone
// beyond that joint and how much with the one before it, and `_bone` which bone
// that is. src/effects/townsfolk.js poses them and lists the bones.
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  flatten,
  join,
  meshopt,
  prune,
  simplify,
  textureCompress,
  weld,
} from "@gltf-transform/functions";
import {
  MeshoptDecoder,
  MeshoptEncoder,
  MeshoptSimplifier,
} from "meshoptimizer";
import sharp from "sharp";
import { statSync } from "node:fs";
import { LOOKS } from "../src/effects/townsfolk-looks.js";
const { abs, max, min } = Math;
const TALL = 1.8,
  TRIANGLES = 8000,
  TEXTURE = 1024,
  OUT = "models/townsfolk.glb";
const folder = process.argv[2];
const smooth = (a, b, v) => {
  const t = min(1, max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
await Promise.all([
  MeshoptDecoder.ready,
  MeshoptEncoder.ready,
  MeshoptSimplifier.ready,
]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    "meshopt.decoder": MeshoptDecoder,
    "meshopt.encoder": MeshoptEncoder,
  });

// Where the joints are, in a body 1.8 m tall. Only its left side is measured.
function measure(P) {
  const n = P.length / 3,
    pick = (test, axis) => {
      const v = [];
      for (let i = 0; i < n; i++) {
        const p = [abs(P[i * 3]), P[i * 3 + 1], P[i * 3 + 2]];
        if (test(...p)) v.push(p[axis]);
      }
      return v.sort((a, b) => a - b);
    },
    mid = (v) => (v.length ? (v[0] + v[v.length - 1]) / 2 : 0),
    tip = pick(() => true, 0).at(-1),
    armY = mid(pick((x) => x > tip * 0.6 && x < tip * 0.75, 1)),
    armZ = mid(pick((x) => x > tip * 0.6 && x < tip * 0.75, 2));
  // The armpit: going in along the arm, where its underside drops away.
  let pit = 0.2;
  for (let x = tip * 0.55; x > 0.1; x -= 0.01) {
    const low = pick((a, y) => abs(a - x) < 0.012 && y > 0.95, 1)[0];
    if (low < armY - 0.15) {
      pit = x;
      break;
    }
  }
  const wrist = tip - 0.185,
    shoulder = max(0.11, pit - 0.05),
    leg = (y) => mid(pick((x, h) => abs(h - y) < 0.02 && x < 0.4, 0)),
    legZ = (y) => mid(pick((x, h) => abs(h - y) < 0.02 && x < 0.4, 2)),
    // The lowest point in the middle: up there the legs, or what hangs around
    // them, are one.
    crotch = pick((x, y) => x < 0.015 && y > 0.2, 1)[0],
    chest = mid(pick((x, y) => x < 0.1 && abs(y - 1.2) < 0.08, 2)),
    neck = armY + 0.1;
  return {
    crotch,
    arm: [shoulder, armY, armZ],
    elbow: [(shoulder + wrist) / 2, armY, armZ],
    wrist: [wrist, armY, armZ],
    hips: [0, 0.98, chest],
    chest: [0, 1.12, chest],
    neck: [0, neck, chest - 0.02],
    leg: [max(0.075, leg(0.55) * 0.85), 0.93, legZ(0.55)],
    knee: [leg(0.5), 0.5, legZ(0.5)],
    ankle: [leg(0.13), 0.1, legZ(0.13)],
  };
}
// The bone a point goes with, and how much.
function hang(x, y, m) {
  const right = x < 0 ? 1 : 0,
    a = abs(x),
    arm = 3 + right * 2,
    leg = 7 + right * 3,
    out =
      smooth(m.arm[0] - 0.05, m.arm[0] + 0.09, a) *
      smooth(m.arm[1] - 0.2, m.arm[1] - 0.1, y);
  if (a > m.elbow[0] - 0.06)
    return [arm + 1, smooth(m.elbow[0] - 0.05, m.elbow[0] + 0.05, a)];
  if (out > 0 && y > 1.1 && y < m.neck[1] + 0.03) return [arm, out];
  if (y > m.neck[1] - 0.05)
    return [2, smooth(m.neck[1] - 0.05, m.neck[1] + 0.05, y)];
  if (y > 1) return [1, smooth(1.02, 1.24, y)];
  if (y < 0.16) return [leg + 2, smooth(0.14, 0.07, y)];
  if (y < 0.58) return [leg + 1, smooth(0.57, 0.43, y)];
  // Between the legs cloth goes with neither.
  const mid = max(smooth(0, 0.09, a), smooth(m.crotch, m.crotch - 0.06, y));
  return [leg, smooth(0.99, 0.78, y) * mid];
}

// How bright the cloth is that takes other colours (see `cloth` in the looks).
async function brightness(image, [hue, wide]) {
  const { data } = await sharp(image)
    .resize(512, 512)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0,
    n = 0;
  for (let i = 0; i < data.length; i += 3) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]],
      top = max(r, g, b),
      span = top - min(r, g, b);
    if (span < top * 0.3 || top < 20) continue;
    const h =
      top === r
        ? (g - b) / span
        : top === g
          ? 2 + (b - r) / span
          : 4 + (r - g) / span;
    if (abs(((h / 6 - hue + 2.5) % 1) - 0.5) > wide) continue;
    const light = (v) => (v / 255) ** 2.2;
    sum += light(r) * 0.3 + light(g) * 0.59 + light(b) * 0.11;
    n++;
  }
  console.log(
    "  cloth",
    ((n / 512 / 512) * 100).toFixed(0) + "% of the picture",
  );
  return n ? sum / n : 0.2;
}

const doc = new Document(),
  buffer = doc.createBuffer(),
  scene = doc.createScene();
for (const name of Object.keys(LOOKS)) {
  const src = await io.read(`${folder}/${name}.glb`);
  for (const skin of src.getRoot().listSkins()) skin.dispose();
  for (const clip of src.getRoot().listAnimations()) clip.dispose();
  await src.transform(flatten(), join(), weld());
  const first = src.getRoot().listMeshes()[0].listPrimitives()[0],
    had = first.getIndices().getCount() / 3;
  if (had > TRIANGLES)
    await src.transform(
      simplify({
        simplifier: MeshoptSimplifier,
        ratio: TRIANGLES / had,
        error: 0.01,
      }),
    );
  const node = src
      .getRoot()
      .listNodes()
      .find((o) => o.getMesh()),
    world = node.getWorldMatrix(),
    prim = node.getMesh().listPrimitives()[0],
    from = prim.getAttribute("POSITION"),
    normal = prim.getAttribute("NORMAL"),
    uv = prim.getAttribute("TEXCOORD_0"),
    n = from.getCount(),
    P = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    turn = (v, w) =>
      [0, 1, 2].map(
        (r) =>
          world[r] * v[0] +
          world[4 + r] * v[1] +
          world[8 + r] * v[2] +
          world[12 + r] * w,
      );
  const low = [1e9, 1e9, 1e9],
    high = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) {
    const p = turn(from.getElement(i, []), 1),
      q = turn(normal.getElement(i, []), 0),
      l = Math.hypot(...q) || 1;
    P.set(p, i * 3);
    N.set(
      q.map((v) => v / l),
      i * 3,
    );
    p.forEach((v, c) => {
      low[c] = min(low[c], v);
      high[c] = max(high[c], v);
    });
  }
  const size = TALL / (high[1] - low[1]);
  // Shoes point forward: is there more in front of the ankles or behind?
  let toe = 0;
  for (let i = 0; i < n; i++)
    if ((P[i * 3 + 1] - low[1]) * size < 0.06)
      toe += P[i * 3 + 2] - (low[2] + high[2]) / 2;
  for (let i = 0; i < n; i++) {
    P[i * 3] = (P[i * 3] - (low[0] + high[0]) / 2) * size;
    P[i * 3 + 1] = (P[i * 3 + 1] - low[1]) * size;
    P[i * 3 + 2] = (P[i * 3 + 2] - (low[2] + high[2]) / 2) * size;
  }
  const m = measure(P),
    bone = new Uint8Array(n),
    hold = new Float32Array(n);
  for (let i = 0; i < n; i++)
    [bone[i], hold[i]] = hang(P[i * 3], P[i * 3 + 1], m);
  const make = (array, type) =>
      doc.createAccessor().setArray(array).setType(type).setBuffer(buffer),
    old = prim.getMaterial().getBaseColorTexture(),
    texture = doc
      .createTexture(name)
      .setImage(old.getImage())
      .setMimeType(old.getMimeType()),
    out = doc
      .createPrimitive()
      .setIndices(make(new Uint32Array(prim.getIndices().getArray()), "SCALAR"))
      .setAttribute("POSITION", make(P, "VEC3"))
      .setAttribute("NORMAL", make(N, "VEC3"))
      .setAttribute("TEXCOORD_0", make(new Float32Array(uv.getArray()), "VEC2"))
      .setAttribute("_BONE", make(bone, "SCALAR"))
      .setAttribute("_HOLD", make(hold, "SCALAR"))
      .setMaterial(doc.createMaterial(name).setBaseColorTexture(texture)),
    flip = (p) => [-p[0], p[1], p[2]],
    joints = [
      m.hips,
      m.chest,
      m.neck,
      m.arm,
      m.elbow,
      flip(m.arm),
      flip(m.elbow),
      m.leg,
      m.knee,
      m.ankle,
      flip(m.leg),
      flip(m.knee),
      flip(m.ankle),
    ].map((p) => p.map((v) => +v.toFixed(3)));
  scene.addChild(
    doc
      .createNode(name)
      .setMesh(doc.createMesh(name).addPrimitive(out))
      .setExtras({
        joints,
        wrist: +m.wrist[0].toFixed(3),
        bright: +(await brightness(old.getImage(), LOOKS[name].cloth)).toFixed(
          4,
        ),
      }),
  );
  console.log(
    name,
    had,
    "->",
    prim.getIndices().getCount() / 3,
    "triangles",
    n,
    "points; toes",
    toe > 0 ? "in front" : "BEHIND",
    JSON.stringify(m, (_, v) => (typeof v === "number" ? +v.toFixed(3) : v)),
  );
}
await doc.transform(
  textureCompress({
    encoder: sharp,
    targetFormat: "webp",
    resize: [TEXTURE, TEXTURE],
    quality: 82,
  }),
  prune({ keepAttributes: true, keepExtras: true }),
  meshopt({ encoder: MeshoptEncoder, level: "medium" }),
);
await io.write(OUT, doc);
console.log(OUT, statSync(OUT).size);
