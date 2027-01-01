// The Kick Coils sit on all four skaters in place of the boots they were modelled
// with: on the ground, on the bones of the foot, in the lighter models too.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { soften } from "../src/characters/skin.js";
import { refit, KIND } from "../src/characters/kicks.js";

for (const [id, name] of ["kiri", "bo", "juno", "vale"].entries())
  test(name + " wears Kick Coils", async () => {
    const b = readFileSync(new URL(`../models/${name}.glb`, import.meta.url)),
      loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    loader.pluginCallbacks.unshift(() => ({
      name: "no pictures",
      loadTexture: () => Promise.resolve(new T.Texture()),
    }));
    const { scene } = await loader.parseAsync(
      b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength),
      "",
    );
    let mesh;
    scene.traverse((o) => o.isSkinnedMesh && (mesh = o));
    const was = mesh.geometry.index.array.slice();
    soften(mesh, (m) => refit(id, m, id ? -1 : 1));
    const g = mesh.geometry,
      { position, kick, skinWeight, skinCenter } = g.attributes,
      body = g.userData.body,
      index = g.index.array,
      p = new T.Vector3();
    assert.ok(position.count < 65536, position.count + " points");
    for (const k in g.attributes)
      assert.equal(g.attributes[k].count, position.count, k);
    assert.ok([...skinCenter.array].every(Number.isFinite));
    assert.ok(Math.max(...new Set(index)) < position.count);
    assert.ok(index.length < was.length * 1.1, "no heavier than before");
    let low = 9,
      wide = 0,
      light = 0;
    for (let i = body; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(mesh.bindMatrix);
      low = Math.min(low, p.y);
      wide = Math.max(wide, p.y);
      assert.ok(p.y < 0.45 && Math.abs(p.z) < 0.35, "near the foot");
      assert.ok(Math.abs(p.x) > 0.04, "the skates do not touch");
      assert.ok(Math.abs(skinWeight.getX(i) + skinWeight.getY(i) - 1) < 1e-6);
      if (Math.abs(kick.getW(i) - KIND.light) < 0.01) light++;
    }
    assert.ok(Math.abs(low) < 0.012, "wheels on the ground: " + low);
    assert.ok(wide > 0.29 && light > 50);
    for (let i = 0; i < body; i++) assert.equal(kick.getW(i), 0);
    // None of the old boots is left, in the lighter lists neither.
    const shod = g.userData.shod(was);
    assert.deepEqual(shod.array, index);
    const far = g.userData.shod([], true).count;
    assert.ok(far > 900 && far / 3 < 1800, far / 3 + " far triangles");
    for (let i = 0; i < index.length; i += 3)
      if (index[i] < body)
        assert.ok(
          [0, 1, 2].some(
            (k) =>
              p
                .fromBufferAttribute(position, index[i + k])
                .applyMatrix4(mesh.bindMatrix).y > 0.28,
          ),
        );
  });
