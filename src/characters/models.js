// Rigged skaters embedded in the build. Missing entries keep the procedural
// body, and so does any model that fails to load.
import * as T from "three";
import { guarded, lights } from "../effects/safe.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { bend, FACING, hang, soften } from "./skin.js";
import { worn } from "../effects/veil.js";
import { steps } from "./steps.js";
import kiri from "../../models/kiri.glb";
import bo from "../../models/bo.glb";
import juno from "../../models/juno.glb";
import vale from "../../models/vale.glb";
import lighter from "../../models/skaters-far.json";
// Standing height in metres, skate wheels to hair.
export const MODELS = [
  { data: kiri, height: 2 },
  { data: bo, height: 2.18 },
  { data: juno, height: 1.96 },
  { data: vale, height: 2.12 },
];
// Three-band shading plus a rim light in the skater's own colour.
// Shop finishes recolour the whole skater from the brightness of its texture.
// "holo" is one of them, a paint. The training course's holograms are not a
// finish: they are another material, in src/effects/hologram.js.
export const FINISHES = [
  "none",
  "shadow",
  "frost",
  "neon",
  "gold",
  "ink",
  "sakura",
  "toxic",
  "lava",
  "chrome",
  "holo",
];
export const glint = { value: 0 }; // seconds, shared by every skater
function celShade(map, color, finish, loud, light) {
  const m = new T.MeshToonMaterial({ map, gradientMap: steps });
  m.alphaToCoverage = true; // for `worn`
  const rim = new T.Color(color).lerp(new T.Color(0xffffff), 0.45);
  m.onBeforeCompile = (s) => {
    s.uniforms.rim = { value: rim };
    s.uniforms.finish = finish;
    s.uniforms.loud = loud;
    s.uniforms.glint = glint;
    guarded(s, light);
    s.vertexShader = bend(s.vertexShader);
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>${FACING}\nuniform vec3 rim;\nuniform float finish;\nuniform float loud;\nuniform float glint;`,
      )
      .replace(
        "#include <normal_fragment_begin>",
        "#include <normal_fragment_begin>\nnormal = facing(normal, vViewPosition);",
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
          else if (finish < 5.5) {
            vec2 q = fract(gl_FragCoord.xy / 5.0) - 0.5;
            float tone = l > 0.22 ? 1.0 : l < 0.035 ? 0.0 : step(0.34 - l, length(q) * 0.62);
            c = mix(vec3(0.006), vec3(0.93, 0.91, 0.86), tone);
          }
          else if (finish < 6.5) c = mix(vec3(0.38, 0.03, 0.14), vec3(1.0, 0.82, 0.88), smoothstep(0.0, 0.4, l));
          else if (finish < 7.5) c = mix(vec3(0.004, 0.02, 0.008), vec3(0.42, 1.0, 0.04), smoothstep(0.05, 0.55, l));
          else if (finish < 8.5) {
            float hot = smoothstep(0.03, 0.4, l);
            c = mix(vec3(0.02, 0.004, 0.004), vec3(1.0, 0.2, 0.01), hot);
            c = mix(c, vec3(1.0, 0.82, 0.2), smoothstep(0.55, 0.95, hot + 0.12 * sin(vViewPosition.y * 9.0 + glint * 3.0)));
          }
          else if (finish < 9.5) {
            float r = normalize(vNormal).y * 0.5 + 0.5;
            c = mix(vec3(0.05, 0.06, 0.08), vec3(0.92, 0.96, 1.0), smoothstep(0.35, 0.8, r + (l - 0.2) * 0.5));
          }
          else {
            float h = vViewPosition.y * 0.55 + normalize(vNormal).x * 0.35 + glint * 0.22;
            c = (0.55 + 0.45 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67)))) * (0.25 + smoothstep(0.0, 0.5, l));
          }
          diffuseColor.rgb = c;
        }`,
      )
      .replace(
        "#include <opaque_fragment>",
        `float edge = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
        outgoingLight += rim * smoothstep(0.62, 0.82, edge) * (0.4 + 0.45 * loud);
        // Louder finishes carry a band of light that sweeps up the body.
        float sweep = abs(fract(vViewPosition.y * 0.3 + vViewPosition.x * 0.12 + glint * 0.42) - 0.5);
        outgoingLight += (rim * 0.5 + 0.5) * smoothstep(0.45, 0.5, sweep) * 0.42 * loud;
        #include <opaque_fragment>`,
      );
    worn(s); // right at the lens it thins out
  };
  return m;
}
const spares = []; // each model in its resting pose, to copy
export async function loadModel(id, color) {
  const def = MODELS[id];
  if (!def) return null;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const bytes = def.data;
  const gltf = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    "",
  );
  const finish = { value: 0 },
    loud = { value: 0 };
  spares[id] = clone(gltf.scene);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    if (o.isSkinnedMesh) soften(o);
    if (o.material.map) o.material.map.anisotropy = 4;
    o.material = celShade(
      o.material.map,
      color,
      finish,
      loud,
      lights[id].light,
    );
    o.frustumCulled = false; // bones move it outside the rest-pose bounds
  });
  return { model: gltf.scene, height: def.height, finish, loud };
}

// The same points with fewer triangles (tools/lighten-skaters.mjs), the whole
// model first. Made once for each skater.
const levels = [];
function levelsOf(id, whole) {
  if (levels[id]) return levels[id];
  const far = lighter[["kiri", "bo", "juno", "vale"][id]];
  levels[id] = [whole];
  if (far.points !== whole.attributes.position.count) {
    console.warn("skaters-far.json is older than the models");
    return (levels[id] = [whole, whole, whole]);
  }
  for (const { count, data } of far.levels) {
    const g = new T.BufferGeometry(),
      index = new Uint16Array(count);
    for (const k in whole.attributes) g.setAttribute(k, whole.attributes[k]);
    MeshoptDecoder.decodeGltfBuffer(
      new Uint8Array(index.buffer),
      count,
      2,
      Uint8Array.from(atob(data), (c) => c.charCodeAt(0)),
      "TRIANGLES",
    );
    g.setIndex(new T.BufferAttribute(index, 1));
    levels[id].push(g);
  }
  return levels[id];
}
// One more of a skater whose model has been loaded, for other people in town. It
// shares the points, the picture and the shader, and has its own bones and finish.
// `level(n)` draws it whole (0) or lighter (1, 2).
export function another(id, color, light) {
  if (!spares[id]) return null;
  const model = clone(spares[id]),
    finish = { value: 0 },
    loud = { value: 0 };
  let skin;
  model.traverse((o) => o.isSkinnedMesh && (skin = o));
  hang(skin);
  skin.material = celShade(skin.material.map, color, finish, loud, light);
  skin.frustumCulled = false;
  const all = levelsOf(id, skin.geometry);
  return {
    model,
    skin,
    height: MODELS[id].height,
    finish,
    loud,
    level: (n) => (skin.geometry = all[n]),
  };
}
