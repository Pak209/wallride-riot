// The item models and their lighter twins fit together, and their paint is
// clean: large pieces, few colours.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { WEAPON, ITEMS } from "../src/items/bag.js";
import { coiled } from "../src/effects/coils.js";

const read = (f) => readFileSync(new URL("../models/" + f, import.meta.url)),
  far = JSON.parse(read("items-far.json"));
test("item models, their lighter twins and their paint", async () => {
  const bytes = read("items.glb"),
    loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.pluginCallbacks.unshift(() => ({
    name: "no pictures",
    loadTexture: () => Promise.resolve(new T.Texture()),
  }));
  const { scene } = await loader.parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      "",
    ),
    seen = [];
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.name || o.parent.name,
      { position: p, uv } = o.geometry.attributes,
      index = o.geometry.index.array;
    seen.push(name);
    // Every item has coils that glow, and nothing else of it does.
    const { g, index: more } = coiled(o.geometry, name),
      { lit, position } = g.attributes;
    assert.ok(more.length > 0 && Math.min(...more) >= p.count, name);
    assert.ok(
      more.some((i) => lit.getX(i) === 1),
      name + " has coils",
    );
    for (let i = 0; i < p.count; i++) assert.equal(lit.getX(i), 0);
    assert.ok(position.array.every(Number.isFinite), name);
    // The outline doubles the corners, and an index holds 65535 of them.
    assert.ok(position.count * 2 < 65536, name + " has room for its outline");
    const light = new Uint16Array(
      Uint8Array.from(atob(far[name]), (c) => c.charCodeAt(0)).buffer,
    );
    assert.ok(light.length % 3 === 0 && light.length < index.length, name);
    assert.ok(Math.max(...light) < p.count, name + ": lighten-items.mjs again");
    // Pieces of paint: corners that are joined by triangles.
    const to = Array.from({ length: p.count }, (_, i) => i),
      top = (i) => (to[i] === i ? i : (to[i] = top(to[i])));
    const at = new Map();
    for (let i = 0; i < uv.count; i++) {
      const k = [uv.getX(i), uv.getY(i)].map((v) => v.toFixed(4)).join();
      if (at.has(k)) to[top(i)] = top(at.get(k));
      else at.set(k, i);
    }
    for (let i = 0; i < index.length; i += 3)
      for (const k of [1, 2]) to[top(index[i + k])] = top(index[i]);
    const pieces = new Set(to.map((_, i) => top(i))).size;
    assert.ok(pieces < index.length / 3 / 8, `${name}: ${pieces} pieces`);
  });
  assert.deepEqual(
    seen.sort(),
    [...Object.keys(WEAPON), ...Object.keys(ITEMS)].sort(),
  );
});
test("the pictures in the bag were taken from the models there are now", () => {
  const made = JSON.parse(
    readFileSync(new URL("../items/made-from.json", import.meta.url)),
  );
  assert.equal(
    made["items.glb"],
    createHash("sha256").update(read("items.glb")).digest("hex"),
    "run node tools/item-art.cjs",
  );
});
