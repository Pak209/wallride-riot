// The ring that warns of a heavy blow. It closes round the attacker onto a
// thin still one and is shut when a tap is a perfect parry. It is white for as
// long as a tap parries at all. Nothing here allocates during play.
import * as T from "three";
import { COMBAT, TELL } from "../core/config.js";
import { lerp } from "../core/math.js";
import { told, lands, open } from "../combat/tell.js";
import { middle } from "./place.js";
const MOST = 3; // foes in a match
const f = (n) => n.toFixed(4);
const vertexShader = /* glsl */ `
  varying vec2 at;
  void main() {
    at = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const fragmentShader = /* glsl */ `
  varying vec2 at;
  uniform float ring;
  uniform float hot;
  uniform vec3 hue;
  uniform vec3 ink;
  float band(float r, float mid, float half_) {
    float e = fwidth(r) * 0.75;
    return 1.0 - smoothstep(half_ - e, half_ + e, abs(r - mid));
  }
  void main() {
    float r = length(at),
      line = band(r, ring, ${f(TELL.line)}),
      still = band(r, ${f(TELL.body)}, ${f(TELL.thin)}),
      all = max(band(r, ring, ${f(TELL.line + TELL.ink)}),
        band(r, ${f(TELL.body)}, ${f(TELL.thin + TELL.ink)}));
    if (all < 0.01) discard;
    vec3 c = mix(ink, vec3(1.0), still);
    c = mix(c, mix(hue, vec3(1.0), hot), line);
    gl_FragColor = vec4(c, all);
    #include <colorspace_fragment>
  }`;
export class Tells {
  constructor(scene) {
    const side = 2 * (TELL.wide + TELL.line + TELL.ink + 0.05),
      plane = new T.PlaneGeometry(side, side);
    this.rings = Array.from({ length: MOST }, () => {
      const m = new T.Mesh(
        plane,
        new T.ShaderMaterial({
          transparent: true,
          depthTest: false, // it warns, so nothing may hide it
          depthWrite: false,
          uniforms: {
            ring: { value: TELL.wide },
            hot: { value: 0 },
            hue: { value: new T.Color(TELL.hue) },
            ink: { value: new T.Color(TELL.dark) },
          },
          vertexShader,
          fragmentShader,
        }),
      );
      m.visible = false;
      m.renderOrder = 6;
      scene.add(m);
      return m;
    });
  }
  // `p`: the player, who may have a longer parry.
  update(team, p, camera) {
    let n = 0;
    if (p.hp > 0)
      for (const a of team) {
        if (n === MOST) break;
        if (a === p || !told(a)) continue;
        if (Math.hypot(a.rx - p.rx, a.rz - p.rz) > TELL.near) continue;
        const m = this.rings[n++],
          u = m.material.uniforms;
        u.ring.value = lerp(TELL.body, TELL.wide, open(a));
        u.hot.value = lands(a) <= COMBAT.parry * p.mods.parry ? 1 : 0;
        middle(a, m.position).y += TELL.high;
        m.quaternion.copy(camera.quaternion);
        m.visible = true;
      }
    this.hide(n);
  }
  hide(from = 0) {
    for (let i = from; i < MOST; i++) this.rings[i].visible = false;
  }
}
