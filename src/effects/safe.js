// Whoever gets up, or comes into the match, cannot be hurt for a moment. A light
// along the edge of his body and of the weapon in his hand says so: it swells and
// sinks, and a short flash ends it. He himself is always there to be seen.
import * as T from "three";
import { SAFE, MATCH } from "../core/config.js";
import { cos, max, PI } from "../core/math.js";

const C = new T.Color();
class Safe {
  constructor() {
    // What the shaders add: the light at the edge, and `w` how much of it there
    // is on the rest of him.
    this.light = { value: new T.Vector4() };
    this.t = 0;
    this.left = 0;
  }
  // `on`: he cannot be hurt. `broken`: he strikes or dodges, which ends it with
  // no flash.
  update(on, broken, color, dt) {
    if (on) this.left = SAFE.flash;
    else if (broken) this.left = 0;
    const wave = 0.5 + 0.5 * cos(this.t * SAFE.rate * 2 * PI),
      flash = on ? 0 : this.left / SAFE.flash,
      k = on ? SAFE.low + (1 - SAFE.low) * wave : flash * 1.1;
    this.t = on ? this.t + dt : 0;
    if (!on) this.left = max(0, this.left - dt);
    C.set(color).lerp(WHITE, 0.25 + 0.5 * flash);
    this.light.value.set(C.r * k, C.g * k, C.b * k, on ? 0.05 : flash * 0.12);
  }
}
const WHITE = new T.Color(0xffffff);
// One for each place in a match; his body and his weapon share it.
export const lights = Array.from({ length: MATCH.models }, () => new Safe());
// Puts it into the shader of a toon material.
export function guarded(s, light) {
  s.uniforms.safe = light;
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", "#include <common>\nuniform vec4 safe;")
    .replace(
      "#include <opaque_fragment>",
      `outgoingLight += safe.rgb * (safe.w + smoothstep(0.3, 0.8,
        1.0 - saturate(dot(normal, normalize(vViewPosition)))));
      #include <opaque_fragment>`,
    );
}
