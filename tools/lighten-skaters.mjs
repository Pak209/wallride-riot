// Writes models/skaters-far.json: for each skater in models/ the triangles of two
// lighter ones, for other people's skaters some way off. They use the same
// vertices, so only the indices are stored, packed by meshopt. Not needed for
// normal builds; run it again whenever a skater's GLB has changed.
//   npm i --no-save @gltf-transform/core @gltf-transform/extensions meshoptimizer
//   node tools/lighten-skaters.mjs
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  MeshoptDecoder,
  MeshoptEncoder,
  MeshoptSimplifier,
} from "meshoptimizer";
import { writeFileSync } from "node:fs";
const at = (f) =>
    decodeURI(new URL("../models/" + f, import.meta.url).pathname),
  sizes = [12000, 3500], // triangles
  out = {};
await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder });
for (const name of ["kiri", "bo", "juno", "vale"]) {
  const doc = await io.read(at(name + ".glb")),
    p = doc.getRoot().listMeshes()[0].listPrimitives()[0],
    from = Uint32Array.from(p.getIndices().getArray()),
    n = p.getAttribute("POSITION").getCount(),
    pos = new Float32Array(n * 3),
    more = new Float32Array(n * 5),
    v = [];
  for (let i = 0; i < n; i++) {
    pos.set(p.getAttribute("POSITION").getElement(i, v).slice(0, 3), i * 3);
    more.set(p.getAttribute("NORMAL").getElement(i, v).slice(0, 3), i * 5);
    more.set(
      p.getAttribute("TEXCOORD_0").getElement(i, v).slice(0, 2),
      i * 5 + 3,
    );
  }
  out[name] = { points: n, levels: [] };
  for (const size of sizes) {
    const [index, error] = MeshoptSimplifier.simplifyWithAttributes(
        from,
        pos,
        3,
        more,
        5,
        [0.1, 0.1, 0.1, 2, 2],
        null,
        size * 3,
        0.2,
        ["Permissive"],
      ),
      data = MeshoptEncoder.encodeGltfBuffer(
        new Uint8Array(Uint16Array.from(index).buffer),
        index.length,
        2,
        "TRIANGLES",
      );
    out[name].levels.push({
      count: index.length,
      data: Buffer.from(data).toString("base64"),
    });
    console.log(
      name,
      from.length / 3,
      "->",
      index.length / 3,
      "triangles, error",
      error.toFixed(3),
      data.length,
      "bytes",
    );
  }
}
writeFileSync(at("skaters-far.json"), JSON.stringify(out, null, 1) + "\n");
