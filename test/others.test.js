// Other people's skaters in town: the lighter bodies fit the models they are for.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { OTHERS } from "../src/core/config.js";
const at = (f) => new URL("../models/" + f, import.meta.url);

test("the lighter skaters use the points of the models as they are", async () => {
  await MeshoptDecoder.ready;
  const far = JSON.parse(readFileSync(at("skaters-far.json")));
  for (const name of ["kiri", "bo", "juno", "vale"]) {
    const b = readFileSync(at(name + ".glb")),
      gltf = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))),
      p = gltf.meshes[0].primitives[0],
      points = gltf.accessors[p.attributes.POSITION].count;
    assert.equal(
      far[name].points,
      points,
      name + ": run node tools/lighten-skaters.mjs again",
    );
    let last = gltf.accessors[p.indices].count;
    for (const { count, data } of far[name].levels) {
      const index = new Uint16Array(count);
      MeshoptDecoder.decodeGltfBuffer(
        new Uint8Array(index.buffer),
        count,
        2,
        Buffer.from(data, "base64"),
        "TRIANGLES",
      );
      assert.ok(count % 3 === 0 && count < last * 0.51, name + " gets lighter");
      assert.ok(index.every((i) => i < points) && new Set(index).size > 1000);
      last = count;
    }
  }
});
test("every skater in town has a level, whatever the distance", () => {
  const { levels } = OTHERS;
  assert.ok(levels.at(-1).within >= OTHERS.gone && levels.at(-1).most >= 60);
  for (let i = 1; i < levels.length; i++)
    assert.ok(levels[i].within > levels[i - 1].within);
});
