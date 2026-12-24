// Rigs an exported character GLB anew (see rig-fix.mjs) and shrinks it for
// embedding: welded and quantised mesh, meshopt compression and a WebP texture.
// The output's name picks the measurements in bodies.mjs. Not needed for normal
// builds.
//   npm i --no-save @gltf-transform/core @gltf-transform/extensions \
//     @gltf-transform/functions meshoptimizer sharp
//   node tools/pack-model.mjs INPUT.glb models/NAME.glb [textureSize]
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  dedup,
  meshopt,
  prune,
  textureCompress,
  weld,
} from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import { statSync } from "node:fs";
import { basename } from "node:path";
import { fixRig } from "./rig-fix.mjs";
const [, , input, output, size = "2048"] = process.argv;
await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    "meshopt.decoder": MeshoptDecoder,
    "meshopt.encoder": MeshoptEncoder,
  });
const doc = await io.read(input);
for (const t of doc.getRoot().listTextures())
  console.log("texture", t.getSize(), t.getMimeType());
const mesh = doc.getRoot().listMeshes()[0].listPrimitives()[0],
  { data, info } = await sharp(
    mesh.getMaterial().getBaseColorTexture().getImage(),
  )
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true }),
  dot = (t, n) => Math.min(n - 1, Math.floor((t - Math.floor(t)) * n));
fixRig(doc, basename(output, ".glb"), (u, v) => {
  const at = (dot(v, info.height) * info.width + dot(u, info.width)) * 3;
  return data.subarray(at, at + 3);
});
await doc.transform(
  dedup(),
  weld(),
  prune({ keepLeaves: true }),
  textureCompress({
    encoder: sharp,
    targetFormat: "webp",
    resize: [+size, +size],
    quality: 88,
  }),
  meshopt({ encoder: MeshoptEncoder, level: "medium" }),
);
await io.write(output, doc);
console.log(input, statSync(input).size, "->", output, statSync(output).size);
