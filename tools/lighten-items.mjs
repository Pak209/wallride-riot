// Writes models/items-far.json: for each item model in models/items.glb the
// triangles of a lighter one, for pickups far away. It uses the same vertices,
// so only the index is stored. Not needed for normal builds; run it again
// whenever items.glb has changed.
//   npm i --no-save @gltf-transform/core @gltf-transform/extensions meshoptimizer
//   node tools/lighten-items.mjs [share of the triangles to keep]
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptSimplifier } from "meshoptimizer";
import { writeFileSync } from "node:fs";
const at = (f) => new URL("../models/" + f, import.meta.url).pathname,
  keep = +process.argv[2] || 0.42,
  most = 900, // triangles
  room = { TURBO: 2700 }, // its wheels fall apart with fewer
  out = {};
await MeshoptDecoder.ready;
await MeshoptSimplifier.ready;
const doc = await new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder })
  .read(decodeURI(at("items.glb")));
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const p = mesh.listPrimitives()[0],
    from = Uint32Array.from(p.getIndices().getArray()),
    n = p.getAttribute("POSITION").getCount(),
    pos = new Float32Array(n * 3),
    more = new Float32Array(n * 5),
    v = [];
  for (let i = 0; i < n; i++) {
    pos.set(p.getAttribute("POSITION").getElement(i, v), i * 3);
    more.set(p.getAttribute("NORMAL").getElement(i, v).slice(0, 3), i * 5);
    more.set(
      p.getAttribute("TEXCOORD_0").getElement(i, v).slice(0, 2),
      i * 5 + 3,
    );
  }
  const name = node.getName() || mesh.getName(),
    want =
      Math.min(room[name] || most, Math.round((from.length / 3) * keep)) * 3,
    [index, error] = MeshoptSimplifier.simplifyWithAttributes(
      from,
      pos,
      3,
      more,
      5,
      [0.1, 0.1, 0.1, 6, 6],
      null,
      want,
      0.15,
      ["Permissive"],
    );
  out[name] = Buffer.from(Uint16Array.from(index).buffer).toString("base64");
  console.log(
    name,
    n,
    "vertices",
    from.length / 3,
    "->",
    index.length / 3,
    "triangles, error",
    error.toFixed(3),
  );
}
writeFileSync(
  decodeURI(at("items-far.json")),
  JSON.stringify(out, null, 1) + "\n",
);
