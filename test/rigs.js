// The shipped skaters as the game has them, for tests that run without a page.
import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { soften } from "../src/characters/skin.js";

export const NAMES = ["kiri", "bo", "juno", "vale"];
globalThis.self ??= globalThis;
// art.js paints its textures on canvases while loading; swallow the drawing.
const pen = new Proxy({}, { get: () => () => pen, set: () => true });
globalThis.document ??= {
  createElement: () => ({ width: 1, height: 1, getContext: () => pen }),
};
export const { skater } = await import("../art.js");
export async function load(name) {
  const b = readFileSync(new URL(`../models/${name}.glb`, import.meta.url));
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // Node has no image decoder; the skeleton and mesh are what matter here.
  loader.pluginCallbacks.unshift(() => ({
    name: "no-textures",
    loadTexture: () => Promise.resolve(new T.Texture()),
  }));
  const g = await loader.parseAsync(
    b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength),
    "",
  );
  g.scene.traverse((o) => o.isSkinnedMesh && soften(o));
  return g.scene;
}
