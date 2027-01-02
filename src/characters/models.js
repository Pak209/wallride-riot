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
import { lightOf, skinOf, fits } from "./fit.js";
import { Worn, lidOf } from "./gear.js";
import { refit, SOCKS, KNIT } from "./kicks.js";
import { COSMETICS } from "../progress/catalog.js";
import kiri from "../../models/kiri.glb";
import bo from "../../models/bo.glb";
import juno from "../../models/juno.glb";
import vale from "../../models/vale.glb";
import kiriParts from "../../models/parts-kiri.webp";
import boParts from "../../models/parts-bo.webp";
import junoParts from "../../models/parts-juno.webp";
import valeParts from "../../models/parts-vale.webp";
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
// The colours from the shop, each for a part of the skater: hair, top, trousers and
// skates. `parts` (tools/pack-looks.mjs) says which texels those are, so skin, eyes,
// straps and stripes stay as they are. A finish goes over all of it.
const MASKS = [kiriParts, boParts, junoParts, valeParts],
  PARTS = ["hair", "top", "legs", "coils"],
  masks = [];
const maskOf = (id) =>
  (masks[id] ??= (() => {
    const t = new T.TextureLoader().load(MASKS[id]);
    t.flipY = false; // as the models' own pictures
    t.anisotropy = 4;
    return t;
  })());
// Which way the model faces in its own space: 1 is +z.
const TURNS = [1, -1, -1, -1];
// What a look does to one skater's material.
const paints = (id) => ({
  finish: { value: 0 },
  loud: { value: 0 },
  parts: { value: maskOf(id) },
  // A colour for each part, and how bright its cloth is by nature. 0: as it was.
  tints: { value: PARTS.map(() => new T.Vector4(0, 0, 0, 0)) },
  tinted: { value: 0 },
  sock: { value: SOCKS[id] },
  knit: { value: new T.Color(KNIT) },
  plain: { value: 0 }, // 1: old grey skates without light, as before the intro's end
  lid: { value: new T.Vector4(0, 0, 0, 1) }, // what of the head is under a hat
  // A stripe over the nose: its colour, and its height, half its width and where
  // the face begins.
  stripe: { value: new T.Vector4() },
  stripeAt: { value: new T.Vector4() },
  // Where the face is and how bright its skin: a finish evens that out.
  face: {
    value: new T.Vector4(
      fits[id].mid[1] - 0.03,
      fits[id].mid[2],
      skinOf[id],
      TURNS[id],
    ),
  },
});
const C = new T.Color();
function paint(id, u, look, color) {
  u.finish.value = Math.max(0, FINISHES.indexOf(look.finish));
  u.loud.value = look.loud?.finish || 0;
  u.tinted.value = 0;
  PARTS.forEach((k, i) => {
    const c = COSMETICS[k][look[k]]?.color;
    if (c == null) return void u.tints.value[i].set(0, 0, 0, 0);
    C.set(c);
    u.tints.value[i].set(C.r, C.g, C.b, lightOf[id][i]);
    u.tinted.value = 1;
  });
  lidOf(id, look.head, TURNS[id], u.lid.value);
  const on = look.face === "stripe" ? 1 : 0,
    { mid, eye } = fits[id];
  C.set(color);
  u.stripe.value.set(C.r, C.g, C.b, on);
  u.stripeAt.value.set(mid[1] + eye - 0.031, 0.0085, mid[2] + 0.02, TURNS[id]);
}
const PAINT = /* glsl */ `
  uniform sampler2D parts;
  uniform vec4 tints[4];
  uniform float tinted, plain, sock;
  uniform vec3 knit;
  uniform vec4 lid, stripe, stripeAt, face;
  varying vec3 vRest; // the place on the resting body, in metres
  flat varying vec4 vKick; // the paint of the Kick Coils and, in a, what it is (kicks.js)
  // Paint or cloth in another colour: the light and the dark of it stay.
  vec3 dyed(vec3 was, vec4 tint) {
    // Dark cloth has most of its picture in the shadows; it is opened up less.
    float l = dot(was, vec3(0.3, 0.59, 0.11)) / tint.a,
      k = pow(min(l, 6.0), mix(0.55, 1.0, smoothstep(0.01, 0.1, tint.a)));
    vec3 c = tint.rgb * min(k, 1.5);
    return mix(c, vec3(1.0), 0.22 * smoothstep(1.35, 2.6, k));
  }
  // 1 on the skin of the head, hair and collar left out.
  float facial(vec2 at) {
    vec2 m = texture2D(parts, at).rg;
    return (1.0 - smoothstep(0.12, 0.17, distance(vRest, vec3(0.0, face.x, face.y * face.w))))
      * (1.0 - max(m.r, m.g));
  }
  vec3 dressed(vec3 c, vec2 at) {
    // The brace and straps of the Kick Coils take the colour from the shop.
    if (vKick.a > 0.25 && plain > 0.5) return vec3(dot(vKick.rgb, vec3(0.1, 0.2, 0.05)) + 0.02);
    if (vKick.a > 0.25)
      return tints[3].a > 0.0 && abs(vKick.a - 0.75) < 0.1 ? tints[3].rgb : vKick.rgb;
    if (vRest.y < sock) return knit;
    if (lid.y > 0.5 && dot(vRest, lid.xyz) > lid.w) discard;
    if (tinted + stripe.a < 0.5) return c;
    vec3 m = texture2D(parts, at).rgb;
    // Hair and skates share a channel: one is up, the other down.
    vec4 w = vec4(vRest.y > 0.9 ? m.r : 0.0, m.g, m.b, vRest.y > 0.9 ? 0.0 : m.r);
    vec3 was = c;
    for (int i = 0; i < 4; i++)
      if (tints[i].a > 0.0) c = mix(c, dyed(was, tints[i]), w[i]);
    if (stripe.a > 0.5 && (vRest.z - stripeAt.z * stripeAt.w) * stripeAt.w > 0.0) {
      // Torn at its ends, and a little higher over the nose.
      float x = vRest.x, up = vRest.y - stripeAt.x - 0.012 * (1.0 - smoothstep(0.0, 0.025, abs(x))),
        on = (1.0 - smoothstep(stripeAt.y - 0.0006, stripeAt.y + 0.0006, abs(up + 0.0015 * sin(x * 320.0))))
          * (1.0 - smoothstep(0.0, 0.002, abs(x) - 0.058 - 0.008 * sin(vRest.y * 900.0)))
          * (1.0 - smoothstep(0.1, 0.4, m.r));
      c = mix(c, stripe.rgb * (0.55 + dot(was, vec3(0.3, 0.59, 0.11))), on * 0.94);
    }
    return c;
  }`;
function celShade(map, color, u, light) {
  const m = new T.MeshToonMaterial({ map, gradientMap: steps });
  m.alphaToCoverage = true; // for `worn`
  const rim = new T.Color(color).lerp(new T.Color(0xffffff), 0.45);
  m.onBeforeCompile = (s) => {
    s.uniforms.rim = { value: rim };
    Object.assign(s.uniforms, u);
    s.uniforms.glint = glint;
    guarded(s, light);
    s.vertexShader = bend(s.vertexShader)
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vRest;\nattribute vec4 kick;\nflat varying vec4 vKick;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvRest = (bindMatrix * vec4(position, 1.0)).xyz;\nvKick = vec4(kick.rgb * kick.rgb, kick.a);",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>${FACING}\nuniform vec3 rim;\nuniform float finish;\nuniform float loud;\nuniform float glint;${PAINT}`,
      )
      .replace(
        "#include <normal_fragment_begin>",
        "#include <normal_fragment_begin>\nnormal = facing(normal, vViewPosition);",
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        diffuseColor.rgb = dressed(diffuseColor.rgb, vMapUv);
        if (finish > 0.5) {
          float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          // Every face is as bright as the next, its eyes and brows darker than it.
          float f = facial(vMapUv);
          l = mix(l, min(0.34 * pow(l / face.z, 1.3), 0.6), f);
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
          // These two go by little else than the dark and the light falling on them.
          if (finish < 1.5) c = mix(c, mix(vec3(0.006, 0.006, 0.02), vec3(0.17, 0.12, 0.36), smoothstep(0.03, 0.34, l)), f);
          else if (finish > 8.5 && finish < 9.5)
            c = mix(c, mix(vec3(0.04, 0.05, 0.07), vec3(0.72, 0.77, 0.84), smoothstep(0.03, 0.36, l)), f * 0.75);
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
        // The rings in the wheels are light, whatever falls on them.
        if (abs(vKick.a - 0.5) < 0.1 && plain < 0.5) outgoingLight = vKick.rgb * 1.15 + 0.06;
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
  const u = paints(id);
  let skin;
  spares[id] = clone(gltf.scene);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    if (o.isSkinnedMesh) soften((skin = o), (m) => refit(id, m, TURNS[id]));
    if (o.material.map) o.material.map.anisotropy = 4;
    o.material = celShade(o.material.map, color, u, lights[id].light);
    o.frustumCulled = false; // bones move it outside the rest-pose bounds
  });
  return levelled(
    dressing(id, gltf.scene, skin, color, u, lights[id].light),
    id,
    skin,
  );
}
// Gives it `level(n)`: whole (0) or with ever fewer triangles (1 to 3).
function levelled(look, id, skin) {
  const all = levelsOf(id, skin.geometry);
  skin.userData.fewer = all[2]; // for a decoy, which is a copy in a hurry
  return Object.assign(look, {
    level(n) {
      skin.geometry = all[n];
      skin.userData.fewer = all[Math.max(n, 2)];
      look.gear.reach(n > 1);
    },
  });
}

// `put` gives a skater a look from the shop, as Save.lookFor makes it. What is worn
// is built the first time it is seen; the model has to hang on its animator by then,
// which takes its measures.
function dressing(id, model, skin, color, u, light) {
  const gear = new Worn(id, skin, color, light, TURNS[id], glint);
  return {
    model,
    skin,
    gear,
    height: MODELS[id].height,
    plain(on) {
      u.plain.value = on ? 1 : 0;
    },
    put(look) {
      paint(id, u, look, color);
      gear.put(look);
    },
  };
}

// The same points with fewer triangles (tools/lighten-skaters.mjs), the whole
// model first. Made once for each skater.
const levels = [];
function levelsOf(id, whole) {
  if (levels[id]) return levels[id];
  const far = lighter[["kiri", "bo", "juno", "vale"][id]];
  levels[id] = [whole];
  if (far.points !== whole.userData.body) {
    console.warn("skaters-far.json is older than the models");
    return (levels[id] = [whole, whole, whole, whole]);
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
    g.setIndex(whole.userData.shod(index, true));
    levels[id].push(g);
  }
  return levels[id];
}
// One more of a skater whose model has been loaded, for other people in town. It
// shares the points, the pictures and the shader, and has its own bones and look.
export function another(id, color, light) {
  if (!spares[id]) return null;
  const model = clone(spares[id]),
    u = paints(id);
  let skin;
  model.traverse((o) => o.isSkinnedMesh && (skin = o));
  hang(skin);
  skin.material = celShade(skin.material.map, color, u, light);
  skin.frustumCulled = false;
  return levelled(dressing(id, model, skin, color, u, light), id, skin);
}
