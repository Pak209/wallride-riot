// Thins out what would stand in the player's sight: a body right at the lens,
// and lamps, trees and posts between the lens and the player.
//
// Nothing is sorted or blended for it. A pattern on the screen decides how many
// samples of a pixel are covered (alpha to coverage), the same for every layer:
// what is thin shows what is behind it, but not its own inside, and ten layers
// of leaves hide no more than one.
import * as T from "three";
import { VEIL } from "../core/config.js";

// Shared by every material. `lens`: 1 in a match, while the camera has to squeeze
// in between people and walls; 0 where a skater is shown off, in the locker and on
// portraits. `hard`: 1 without multisampling. `him`: the middle of whom the
// camera follows, as the lens sees it; 0, 0, 0 for nobody.
export const veil = {
  lens: { value: 0 },
  hard: { value: 0 },
  him: { value: new T.Vector3() },
};
export const SPREAD = /* glsl */ `
  uniform float lens;
  // An even spread of 16 steps over 4 x 4 pixels, above 0 and below 1.
  float bayer() {
    ivec2 p = ivec2(gl_FragCoord.xy) & 3;
    int q = p.x ^ p.y;
    return (float((q & 1) << 3 | (p.y & 1) << 2 | (q & 2) | p.y >> 1) + 0.5) / 16.0;
  }`;
const CUT = /* glsl */ `${SPREAD}
  uniform float hard;
  // Leaves so much of what is drawn here, 0 to 1: as the alpha that covers so
  // many of the four samples.
  float thin(float whole) {
    if (whole >= 1.0) return 1.0;
    if (hard > 0.5) {
      if (whole < bayer()) discard;
      return 1.0;
    }
    float n = floor(whole * 4.0 + bayer());
    if (n < 0.5) discard;
    return n < 1.5 ? 0.25 : n < 2.5 ? 0.52 : n < 3.5 ? 0.77 : 1.0;
  }`;
// Puts that into the shader of a built-in material: `pars` goes before the
// fragment's main, `whole` says how much is left.
function cut(s, pars, whole) {
  s.uniforms.lens = veil.lens;
  s.uniforms.hard = veil.hard;
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", `#include <common>${CUT}${pars}`)
    .replace(
      "#include <clipping_planes_fragment>",
      `float left = thin(${whole});\n#include <clipping_planes_fragment>`,
    )
    .replace(
      "#include <dithering_fragment>",
      "#include <dithering_fragment>\ngl_FragColor.a = left;",
    );
}
const pair = ([a, b]) => `${a.toFixed(3)}, ${b.toFixed(3)}`;
// How much is left of a body at `at` metres from the lens.
export const nearLens = (at, range = VEIL.body) =>
  `(lens < 0.5 ? 1.0 : smoothstep(${pair(range)}, ${at}))`;
// For whatever a skater wears or carries: call it in `onBeforeCompile` of a lit
// material, which needs `alphaToCoverage` as well.
export const worn = (s, range) =>
  cut(s, "", nearLens("length(vViewPosition)", range));
// For light that the lens can run into, such as the ring of a knockout or the
// column over a launch pad: it fades on the way there, or it would lie over half
// of the picture.
export function faint(material, range = VEIL.ring) {
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSeen;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvSeen = mvPosition.xyz;",
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSeen;")
      .replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>
        gl_FragColor.a *= smoothstep(${pair(range)}, length(vSeen));`,
      );
  };
  return material;
}
// For scenery that the camera does not keep clear of. Beside what is near the
// lens, a tube round the line from there to the player is thin, as far as it is
// in front of him.
export function sheer(material, range = VEIL.prop) {
  material.alphaToCoverage = true;
  material.onBeforeCompile = (s) => {
    s.uniforms.him = veil.him;
    s.uniforms.range = { value: new T.Vector2(...range) };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSeen;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvSeen = mvPosition.xyz;",
      );
    cut(
      s,
      /* glsl */ `
      varying vec3 vSeen;
      uniform vec3 him;
      uniform vec2 range;
      float clearOf() {
        if (lens < 0.5) return 1.0;
        float near = smoothstep(range.x, range.y, length(vSeen)),
          deep = length(him);
        if (deep < 0.1) return near;
        vec3 way = him / deep;
        float ahead = deep - dot(vSeen, way),
          off = length(vSeen - way * (deep - ahead)),
          side = max(smoothstep(${pair(VEIL.tube)}, off),
            1.0 - smoothstep(${pair(VEIL.ahead)}, ahead));
        return min(near, mix(${VEIL.least.toFixed(3)}, 1.0, side));
      }`,
      "clearOf()",
    );
  };
  return material;
}
