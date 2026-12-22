// Repairs the rig of an exported character GLB (see rig-fix.mjs) and shrinks it
// for embedding: welded and quantised mesh, meshopt compression and a WebP
// texture. Not needed for normal builds.
//   npm i --no-save @gltf-transform/core @gltf-transform/extensions \
//     @gltf-transform/functions meshoptimizer sharp
//   node tools/pack-model.mjs INPUT.glb models/NAME.glb [POSES.json] [textureSize]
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
import { readFileSync, statSync } from "node:fs";
import { fixRig } from "./rig-fix.mjs";
const [, , input, output, poses = "", size = "2048"] = process.argv;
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
fixRig(doc, poses ? JSON.parse(readFileSync(poses)) : null);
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
