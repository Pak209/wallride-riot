// Rigged skaters embedded in the build. Missing entries keep the procedural
// body, and so does any model that fails to load.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import kiri from "../../models/kiri.glb";
import bo from "../../models/bo.glb";
import juno from "../../models/juno.glb";
import vale from "../../models/vale.glb";
// Standing height in metres, skate wheels to hair.
export const MODELS = [
  { data: kiri, height: 2 },
  { data: bo, height: 2.18 },
  { data: juno, height: 1.96 },
  { data: vale, height: 2.12 },
];
const steps = new T.DataTexture(
  new Uint8Array([120, 190, 255]),
  3,
  1,
  T.RedFormat,
);
steps.minFilter = steps.magFilter = T.NearestFilter;
steps.needsUpdate = true;
// Three-band shading plus a rim light in the skater's own colour.
function celShade(map, color) {
  const m = new T.MeshToonMaterial({ map, gradientMap: steps });
  const rim = new T.Color(color).lerp(new T.Color(0xffffff), 0.45);
  m.onBeforeCompile = (s) => {
    s.uniforms.rim = { value: rim };
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 rim;")
      .replace(
        "#include <opaque_fragment>",
        `float edge = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
        outgoingLight += rim * smoothstep(0.62, 0.82, edge) * 0.4;
        #include <opaque_fragment>`,
      );
  };
  return m;
}
export async function loadModel(id, color) {
  const def = MODELS[id];
  if (!def) return null;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const bytes = def.data;
  const gltf = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    "",
  );
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material.map) o.material.map.anisotropy = 4;
    o.material = celShade(o.material.map, color);
    o.frustumCulled = false; // bones move it outside the rest-pose bounds
  });
  return { model: gltf.scene, height: def.height };
}
