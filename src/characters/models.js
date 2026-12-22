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
export const steps = new T.DataTexture(
  new Uint8Array([120, 190, 255]),
  3,
  1,
  T.RedFormat,
);
steps.minFilter = steps.magFilter = T.NearestFilter;
steps.needsUpdate = true;
// Three-band shading plus a rim light in the skater's own colour.
// Shop finishes recolour the whole skater from the brightness of its texture.
export const FINISHES = ["none", "shadow", "frost", "neon", "gold", "ink"];
function celShade(map, color, finish) {
  const m = new T.MeshToonMaterial({ map, gradientMap: steps });
  const rim = new T.Color(color).lerp(new T.Color(0xffffff), 0.45);
  m.onBeforeCompile = (s) => {
    s.uniforms.rim = { value: rim };
    s.uniforms.finish = finish;
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec3 rim;\nuniform float finish;",
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        if (finish > 0.5) {
          float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          vec3 c;
          if (finish < 1.5) c = mix(vec3(0.006, 0.006, 0.016), vec3(0.07, 0.05, 0.16), smoothstep(0.0, 0.7, l));
          else if (finish < 2.5) c = mix(vec3(0.02, 0.09, 0.3), vec3(0.8, 0.96, 1.0), smoothstep(0.0, 0.5, l));
          else if (finish < 3.5) c = mix(vec3(0.42, 0.0, 0.32), vec3(0.02, 0.85, 1.0), smoothstep(0.03, 0.4, l));
          else if (finish < 4.5) c = mix(vec3(0.2, 0.06, 0.004), vec3(1.0, 0.66, 0.14), smoothstep(0.0, 0.45, l));
          else {
            vec2 q = fract(gl_FragCoord.xy / 5.0) - 0.5;
            float tone = l > 0.22 ? 1.0 : l < 0.035 ? 0.0 : step(0.34 - l, length(q) * 0.62);
            c = mix(vec3(0.006), vec3(0.93, 0.91, 0.86), tone);
          }
          diffuseColor.rgb = c;
        }`,
      )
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
  const finish = { value: 0 };
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material.map) o.material.map.anisotropy = 4;
    o.material = celShade(o.material.map, color, finish);
    o.frustumCulled = false; // bones move it outside the rest-pose bounds
  });
  return { model: gltf.scene, height: def.height, finish };
}
