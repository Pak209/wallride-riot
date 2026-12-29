// The shells of a power-up. They stand round the bodies as they are drawn, and
// where a blow meets one, it lights up and gives way.
import * as T from "three";
import { SHELL } from "../core/config.js";
import { min, max } from "../core/math.js";
import { BEHIND } from "./shapes.js";

const M = new T.Matrix4(),
  P = new T.Vector3(),
  Q = new T.Quaternion(),
  S = new T.Vector3(),
  E = new T.Euler(),
  C = new T.Color(),
  V = new T.Vector3(),
  ROUND = 1.18; // metres from the middle of a shell to its net
// Overshoots, then settles at 1.
export const pop = (t) => {
  if (t >= 1) return 1;
  const k = t - 1;
  return 1 + 2.7 * k * k * k + 1.7 * k * k;
};
// Bright at the rim, with a hexagon net. The instance colour
// is the way to where it was struck, as long as the flare is strong: only the
// third of it around that place lights up, and gives way. The light of a blow is
// drawn by itself (`struck`), behind the bodies.
const shellMaterial = (struck) =>
  new T.ShaderMaterial({
    transparent: !struck,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    defines: {
      DENT: (SHELL.dent / ROUND).toFixed(3),
      FACE: SHELL.light[0].toFixed(3),
      LINE: SHELL.light[1].toFixed(3),
      ...(struck && { STRUCK: "" }),
    },
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec3 n; varying vec3 v; varying vec3 p; varying float hit;
      void main() {
        float much = length(instanceColor), near = much > 0.0 ?
          dot(normalize(mat3(instanceMatrix) * position), instanceColor / much) : 0.0;
        hit = much * smoothstep(0.3, 0.8, near);
        vec4 w = modelViewMatrix * instanceMatrix
          * vec4(position * (1.0 - DENT * much * smoothstep(0.6, 1.0, near)), 1.0);
        n = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        v = normalize(-w.xyz); p = position;
        gl_Position = projectionMatrix * w;
      }`,
    fragmentShader: `uniform float time; varying vec3 n; varying vec3 v; varying vec3 p; varying float hit;
      float net(vec2 q) {
        q.x *= 1.1547; q.y += mod(floor(q.x), 2.0) * 0.5;
        q = abs(fract(q) - 0.5);
        return abs(max(q.x * 1.5 + q.y, q.y * 2.0) - 1.0);
      }
      void main() {
        float rim = pow(1.0 - abs(dot(n, v)), 2.4);
        vec2 q = vec2(atan(p.x, p.z) * 2.86, p.y * 4.2);
        float line = 1.0 - smoothstep(0.02, 0.16, net(q));
        float sweep = smoothstep(0.75, 1.0, sin(p.y * 3.0 - time * 3.2));
        #ifdef STRUCK
          float a = hit * (FACE + LINE * line), white = hit * 0.6;
        #else
          float a = rim * 0.75 + line * (0.07 + sweep * 0.22), white = rim * 0.25;
        #endif
        gl_FragColor = vec4(mix(vec3(0.2, 0.68, 1.0), vec3(1.0), white), a);
      }`,
  });
export class Shells {
  constructor(scene, roster) {
    const net = new T.IcosahedronGeometry(ROUND, 4);
    [this.whole, this.flares] = [false, true].map((struck) => {
      const m = new T.InstancedMesh(net, shellMaterial(struck), roster.length);
      m.frustumCulled = false;
      m.count = 0;
      for (let i = 0; i < roster.length; i++) m.setColorAt(i, C);
      scene.add(m);
      return m;
    });
    this.flares.renderOrder = BEHIND;
    // How far from where the game has a skater his shell is, and the way to
    // where it was struck.
    this.own = roster.map(() => ({
      off: new T.Vector3(),
      way: new T.Vector3(),
    }));
  }
  update(team, clock, dt) {
    const { whole, flares } = this;
    let n = 0,
      lit = 0;
    whole.material.uniforms.time.value = clock;
    for (const a of team) {
      const q = this.own[a.id],
        was = a.shellHit || 0;
      a.shellHit = max(0, was - dt / SHELL.flare);
      if (!(a.hp > 0 && a.shield > 0)) {
        a.shellT = 0;
        continue;
      }
      V.copy(a.hips.position)
        .applyQuaternion(a.root.quaternion)
        .add(a.root.position)
        .sub(P.set(a.rx, a.ry - SHELL.high, a.rz));
      if (a.shellT) q.off.lerp(V, 1 - Math.exp(-dt * SHELL.follow));
      else q.off.copy(V);
      a.shellT = min(1, (a.shellT || 0) + dt * 3.5);
      P.set(a.rx, a.ry, a.rz).add(q.off);
      if (was === 1 && a.shellAt) q.way.copy(a.shellAt).sub(P).normalize();
      M.compose(
        P,
        Q.setFromEuler(E.set(0, clock * 0.5, 0)),
        S.setScalar(pop(a.shellT)),
      );
      // Bright at once, and out softly.
      const k = was ** 0.7;
      C.setRGB(q.way.x * k, q.way.y * k, q.way.z * k);
      whole.setColorAt(n, C);
      whole.setMatrixAt(n++, M);
      if (!k) continue;
      flares.setColorAt(lit, C);
      flares.setMatrixAt(lit++, M);
    }
    whole.count = n;
    flares.count = lit;
    whole.instanceColor.needsUpdate = whole.instanceMatrix.needsUpdate = true;
    flares.instanceColor.needsUpdate = flares.instanceMatrix.needsUpdate = true;
  }
}
