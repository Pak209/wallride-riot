// Packs the item models into models/items.glb: one small mesh per item, all on
// one shared texture sheet. Not needed for normal builds.
//   npm i --no-save @gltf-transform/core @gltf-transform/extensions \
//     @gltf-transform/functions meshoptimizer sharp
//   node tools/pack-items.mjs INPUT_DIR models/items.glb
// INPUT_DIR holds bat.glb, knuckles.glb and so on.
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  flatten,
  join,
  meshopt,
  simplify,
  weld,
} from "@gltf-transform/functions";
import {
  MeshoptDecoder,
  MeshoptEncoder,
  MeshoptSimplifier,
} from "meshoptimizer";
import sharp from "sharp";
import { statSync } from "node:fs";
const [, , dir, output] = process.argv;
// size: longest side in metres. at: where the origin sits in the box, 0 to 1 on
// each axis; the hand holds the origin. turn: degrees about x, y, z, in order.
const ITEMS = {
  BAT: { size: 1.32, at: [0.5, 0.13, 0.5], turn: [0, 0, 0] },
  KNUCKLES: { size: 0.4, at: [0.5, 0.45, 0.5], turn: [180, 90, 0] },
  STICK: { size: 1.78, at: [0.5, 0.2, 0.1], turn: [180, -90, 0] },
  BOOMERANG: { size: 1.12, at: [0.5, 0.1, 0.5], turn: [180, 0, 0] },
  SLINGSHOT: { size: 0.72, at: [0.5, 0.22, 0.5], turn: [0, 0, 0] },
  MEDKIT: { size: 0.66, at: [0.5, 0, 0.5], turn: [0, 0, 0] },
  ENERGY: { size: 0.62, at: [0.5, 0, 0.5], turn: [0, 0, 0] },
  TURBO: { size: 0.68, at: [0.5, 0, 0.5], turn: [0, 0, 0] },
  SHIELD: { size: 0.72, at: [0.5, 0, 0.5], turn: [0, 0, 0] },
  RAGE: { size: 0.62, at: [0.5, 0, 0.5], turn: [0, 0, 0] },
};
const TRIANGLES = 1800,
  TILE = 512,
  COLS = 4,
  ROWS = 3;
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
// Which texels the full model really uses. The gaps between them are dark and
// would bleed into the small sheet as specks.
const FULL = 2048;
function coverage(prims) {
  const mask = new Uint8Array(FULL * FULL);
  const a = [],
    b = [],
    c = [];
  for (const p of prims) {
    const uv = p.getAttribute("TEXCOORD_0"),
      idx = p.getIndices().getArray();
    for (let i = 0; i < idx.length; i += 3) {
      uv.getElement(idx[i], a);
      uv.getElement(idx[i + 1], b);
      uv.getElement(idx[i + 2], c);
      const [ax, ay, bx, by, cx, cy] = [...a, ...b, ...c].map((v) => v * FULL),
        area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (!area) continue;
      const x1 = Math.min(FULL - 1, Math.ceil(Math.max(ax, bx, cx))),
        y1 = Math.min(FULL - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= y1; y++)
        for (
          let x = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
          x <= x1;
          x++
        ) {
          const px = x + 0.5,
            py = y + 0.5,
            u = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area,
            v = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area;
          if (u >= 0 && v >= 0 && u + v <= 1) mask[y * FULL + x] = 255;
        }
    }
  }
  return mask;
}
// Shrinks a texture and fills its gaps with the nearest colours.
async function shrink(image, mask) {
  const raw = { raw: { width: FULL, height: FULL, channels: 1 } };
  const rgba = await sharp(
    await sharp(image).resize(FULL, FULL).removeAlpha().raw().toBuffer(),
    { raw: { ...raw.raw, channels: 3 } },
  )
    .joinChannel(Buffer.from(mask), raw)
    .png()
    .toBuffer();
  const layers = [];
  for (let n = 4; n <= TILE; n *= 2) {
    const small = await sharp(rgba)
      .resize(n, n, { kernel: "cubic" })
      .png()
      .toBuffer();
    layers.push({
      input: await sharp(small)
        .resize(TILE, TILE, { kernel: n < TILE ? "nearest" : "cubic" })
        .png()
        .toBuffer(),
    });
  }
  return sharp({
    create: { width: TILE, height: TILE, channels: 3, background: "#808080" },
  })
    .composite(layers)
    .removeAlpha()
    .png()
    .toBuffer();
}
const out = new Document(),
  buffer = out.createBuffer(),
  scene = out.createScene(),
  material = out.createMaterial("items").setMetallicFactor(0),
  tiles = [];
let tile = 0;
for (const [kind, o] of Object.entries(ITEMS)) {
  const doc = await io.read(`${dir}/${kind.toLowerCase()}.glb`);
  await doc.transform(flatten(), join(), weld());
  const prims = () =>
    doc
      .getRoot()
      .listMeshes()
      .flatMap((m) => m.listPrimitives());
  const count = () =>
    prims().reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
  const before = count();
  const used = coverage(prims());
  for (const error of [0.01, 0.03, 0.08])
    if (count() > TRIANGLES * 1.15)
      await doc.transform(
        simplify({
          simplifier: MeshoptSimplifier,
          ratio: TRIANGLES / count(),
          error,
        }),
      );
  const col = tile % COLS,
    row = (tile / COLS) | 0;
  const image = prims()[0].getMaterial().getBaseColorTexture().getImage();
  tiles.push({
    input: await shrink(image, used),
    left: col * TILE,
    top: row * TILE,
  });
  const rad = o.turn.map((d) => (d * Math.PI) / 180);
  const spin = ([x, y, z]) => {
    for (let i = 0; i < 3; i++) {
      const s = Math.sin(rad[i]),
        c = Math.cos(rad[i]);
      if (i === 0) [y, z] = [y * c - z * s, y * s + z * c];
      if (i === 1) [x, z] = [x * c + z * s, -x * s + z * c];
      if (i === 2) [x, y] = [x * c - y * s, x * s + y * c];
    }
    return [x, y, z];
  };
  const pos = [],
    nor = [],
    uv = [],
    idx = [],
    v = [];
  for (const node of doc.getRoot().listNodes()) {
    if (!node.getMesh()) continue;
    const m = node.getWorldMatrix();
    for (const p of node.getMesh().listPrimitives()) {
      const base = pos.length / 3,
        P = p.getAttribute("POSITION"),
        N = p.getAttribute("NORMAL"),
        U = p.getAttribute("TEXCOORD_0");
      for (let i = 0; i < P.getCount(); i++) {
        const [x, y, z] = P.getElement(i, v);
        pos.push(
          ...spin([
            m[0] * x + m[4] * y + m[8] * z + m[12],
            m[1] * x + m[5] * y + m[9] * z + m[13],
            m[2] * x + m[6] * y + m[10] * z + m[14],
          ]),
        );
        const [a, b, c] = N.getElement(i, v);
        const n = spin([
            m[0] * a + m[4] * b + m[8] * c,
            m[1] * a + m[5] * b + m[9] * c,
            m[2] * a + m[6] * b + m[10] * c,
          ]),
          l = Math.hypot(...n) || 1;
        nor.push(n[0] / l, n[1] / l, n[2] / l);
        const [s, t] = U.getElement(i, v);
        uv.push(
          (col + Math.min(0.998, Math.max(0.002, s))) / COLS,
          (row + Math.min(0.998, Math.max(0.002, t))) / ROWS,
        );
      }
      for (const i of p.getIndices().getArray()) idx.push(base + i);
    }
  }
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  pos.forEach((q, i) => {
    lo[i % 3] = Math.min(lo[i % 3], q);
    hi[i % 3] = Math.max(hi[i % 3], q);
  });
  const k = o.size / Math.max(...hi.map((h, i) => h - lo[i]));
  for (let i = 0; i < pos.length; i++) {
    const a = i % 3;
    pos[i] = (pos[i] - lo[a] - (hi[a] - lo[a]) * o.at[a]) * k;
  }
  const attr = (type, data) =>
    out
      .createAccessor()
      .setType(type)
      .setArray(new Float32Array(data))
      .setBuffer(buffer);
  scene.addChild(
    out.createNode(kind).setMesh(
      out.createMesh(kind).addPrimitive(
        out
          .createPrimitive()
          .setMaterial(material)
          .setAttribute("POSITION", attr("VEC3", pos))
          .setAttribute("NORMAL", attr("VEC3", nor))
          .setAttribute("TEXCOORD_0", attr("VEC2", uv))
          .setIndices(
            out
              .createAccessor()
              .setType("SCALAR")
              .setArray(new Uint16Array(idx))
              .setBuffer(buffer),
          ),
      ),
    ),
  );
  console.log(
    kind.padEnd(10),
    before,
    "->",
    idx.length / 3,
    "triangles, size",
    hi.map((h, i) => ((h - lo[i]) * k).toFixed(2)).join(" x "),
  );
  tile++;
}
const sheet = await sharp({
  create: {
    width: TILE * COLS,
    height: TILE * ROWS,
    channels: 3,
    background: "#202030",
  },
})
  .composite(tiles)
  .webp({ quality: 88 })
  .toBuffer();
material.setBaseColorTexture(
  out.createTexture("items").setMimeType("image/webp").setImage(sheet),
);
const { EXTTextureWebP } = await import("@gltf-transform/extensions");
out.createExtension(EXTTextureWebP).setRequired(true);
await out.transform(meshopt({ encoder: MeshoptEncoder, level: "medium" }));
await io.write(output, out);
console.log(output, statSync(output).size, "bytes");
