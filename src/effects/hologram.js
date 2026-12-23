// A skater drawn as a hologram: the training course's guide and the enemies it
// sets up to practise on. Not the shop's "holo" finish, which is a paint.
//
// The body stays in the solid pass and writes depth, so it sorts against the
// arena and every effect like any skater. It is seen through by covering only
// some of each pixel's samples (alpha to coverage). Rows of the screen decide
// how many, the same for every layer of the body, so the nearest layer hides
// the ones behind it: one draw, no extra triangles, nothing to sort.
import * as T from "three";
import { glint } from "../characters/models.js";

// Seconds to build up from the skates, and to break into lines.
export const REZ = { in: 0.42, out: 0.36 };
// What tells the kinds apart besides hue. The guide is pale, hollow and
// steady. An enemy is dark inside a hot edge, dense and restless.
// `dense`: quarters of each pixel its body covers. `lift`: how light the body
// is. `fill`: how much it closes up and darkens far away. `fray`: how much it
// flickers.
export const KINDS = [
  null,
  {
    glow: 0xff5a6e,
    deep: 0x1c030c,
    edge: 0xfff0c8,
    dense: 3,
    lift: 0,
    fill: 1,
    fray: 1,
  },
  {
    glow: 0x19e3f2,
    deep: 0x0b6a92,
    edge: 0xf2ffff,
    dense: 2,
    lift: 0.5,
    fill: 0,
    fray: 0.3,
  },
];
const grain = { value: 2 }, // pixels to a scan line
  hard = { value: 0 }; // 1: no multisampling, so rows are cut out instead
// Scan lines are whole pixels of the picture, whatever its size.
export function tune(renderer) {
  const gl = renderer.getContext();
  grain.value = Math.max(1, Math.round(gl.drawingBufferHeight / 540));
  hard.value = gl.getParameter(gl.SAMPLES) > 1 ? 0 : 1;
}
const SHARED = /* glsl */ `
  uniform vec4 plane; // the skater's up, and where its skates are
  uniform float rez;
  uniform float tear;
  uniform float jolt;
  uniform float fray;
  uniform float seed;
  uniform float time;
  varying float vTall; // metres above the skates
  varying vec3 vFace;
  varying vec3 vEye;
  varying float vInk;
  varying vec2 vAt;
  const float SLICES = 13.0; // to a metre
  float rnd(float n) { return fract(sin(n * 12.9898) * 43758.5453); }`;
const VERTEX = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  #include <fog_pars_vertex>
  ${SHARED}
  void main() {
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 world = modelMatrix * vec4(transformed, 1.0);
    vTall = dot(world.xyz, plane.xyz) + plane.w;
    vec4 mvPosition = viewMatrix * world;
    // Slices slip sideways: a few now and then, all of them when it is hit,
    // and far apart as it breaks up.
    float slice = floor(vTall * SLICES),
      beat = floor(time * 11.0) + seed * 57.0,
      slip = tear * tear * 2.4 + jolt * 0.22
        + fray * step(0.93, rnd(beat)) * step(0.72, rnd(slice + beat)) * 0.12;
    mvPosition.x += (rnd(slice * 3.1 + seed * 17.0) - 0.5) * slip;
    gl_Position = projectionMatrix * mvPosition;
    vFace = normalize(transformedNormal);
    vEye = -mvPosition.xyz;
    vInk = 0.55;
    #ifdef USE_COLOR
      vInk = dot(color, vec3(0.3, 0.59, 0.11));
    #endif
    #ifdef HOLO_MAP
      vAt = uv;
    #endif
    #include <fog_vertex>
  }`;
const FRAGMENT = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  ${SHARED}
  uniform vec3 glow;
  uniform vec3 deep;
  uniform vec3 edge;
  uniform float dense;
  uniform float lift;
  uniform float fill;
  uniform float grain;
  uniform float hard;
  #ifdef HOLO_MAP
    uniform sampler2D map;
  #endif
  void main() {
    // Built from the skates up: above the line there is nothing yet.
    float top = rez * (2.0 - rez) * 2.5 - 0.08;
    if (rez < 1.0 && vTall > top) discard;
    // Breaking up: each slice thins to a line and goes out.
    if (abs(fract(vTall * SLICES) - 0.5) * 2.0 > 1.0 - tear) discard;
    float ink = vInk;
    #ifdef HOLO_MAP
      ink = dot(texture2D(map, vAt).rgb, vec3(0.3, 0.59, 0.11));
    #endif
    // A small figure far away is drawn bolder, with fainter lines: the guide
    // lighter and wider in the rim, an enemy darker and closed up, so the two
    // differ there without their colours.
    float far = smoothstep(9.0, 26.0, length(vEye)),
      wide = far * (1.0 - 0.6 * fill),
      side = 1.0 - saturate(dot(normalize(vFace), normalize(vEye))),
      rim = smoothstep(0.45 - 0.22 * wide, 0.85 - 0.3 * wide, side);
    // Scan lines are rows of the screen that crawl upward. Being the same for
    // every layer of the body, they let the nearest layer hide the others.
    float row = mod(floor((gl_FragCoord.y - time * 22.0 * grain) / grain), 4.0),
      line = row < 0.5 ? 1.0 : abs(row - 2.0) < 0.5 ? 0.0 : 0.5;
    line = mix(line, 0.5, far * 0.8);
    float beat = floor(time * 11.0) + seed * 57.0,
      dip = fray * step(0.93, rnd(beat));
    // Quarters of the pixel to cover: the body by its lines, the rim whole.
    float cover = dense - 1.0 + line * 2.0 + fill * far - dip;
    // A built body is shapes pushed into each other. A rim that covered more
    // than the body in front of it would show the ones inside.
    #ifndef USE_COLOR
      cover = max(cover, floor(rim * 4.0 + 0.5));
    #endif
    cover = floor(cover * (1.0 - smoothstep(0.5, 1.0, tear)) + 0.5);
    // With no multisampling the thin rows are cut out; far away they stay.
    if (cover < 0.5 || (hard > 0.5 && cover < 2.5 - far)) discard;
    // The paint underneath, in one colour of light.
    vec3 c = mix(deep, glow, lift + 0.4 * smoothstep(0.03, 0.6, ink));
    c = mix(c * 0.6, c + glow * (0.8 - lift),
      mix(line * line, 0.5 - 0.35 * fill, far));
    c = mix(c, edge, far * lift * 0.5);
    c = mix(c, glow * 1.2, smoothstep(0.0, 0.7, rim) * 0.6);
    c = mix(c, mix(edge, glow * 1.25, 0.7 * far * fill),
      smoothstep(0.5, 1.0, rim));
    // A band of light climbs the body now and then.
    float sweep = abs(fract(time * 0.4 + seed) * 5.0 - 0.5 - vTall);
    c += glow * smoothstep(0.22, 0.0, sweep) * 0.6;
    // White hot where it is being built, when it is hit and as it goes.
    float lip = rez < 1.0 ? smoothstep(top - 0.14, top, vTall) : 0.0;
    c = mix(c, vec3(1.0), max(lip, max(jolt * 0.55, tear * 0.7)));
    c *= 0.92 + 0.08 * sin(time * 31.0 + seed * 40.0) - dip * 0.25;
    gl_FragColor = vec4(c,
      hard > 0.5 ? 1.0 :
      cover < 1.5 ? 0.3 : cover < 2.5 ? 0.54 : cover < 3.5 ? 0.8 : 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
// The disc under the skates: a pool of projected light instead of a shadow.
const POOL = /* glsl */ `
  uniform vec3 glow;
  uniform float kind;
  uniform float rez;
  uniform float tear;
  uniform float seed;
  uniform float time;
  varying vec2 vAt;
  float ring(float r, float at, float wide) {
    return smoothstep(wide, wide * 0.4, abs(r - at));
  }
  void main() {
    vec2 p = vAt * 2.0 - 1.0;
    // Opens as the body builds, closes as it goes.
    float r = length(p) / (mix(0.25, 1.0, rez * (2.0 - rez)) * (1.0 - tear * 0.5)),
      turn = atan(p.y, p.x) / 6.2832,
      a = max(0.0, 1.0 - r) * 0.3;
    if (kind > 1.5) {
      // The guide: calm rings, and a ripple that runs outward.
      float wave = fract(time * 0.7 + seed);
      a += ring(r, 0.9, 0.07) + ring(r, 0.64, 0.035) * 0.6
        + ring(r, wave * 0.9, 0.05) * (1.0 - wave) * 0.7;
    } else {
      // An enemy: a broken ring that turns, like a target.
      float gap = step(0.3, abs(fract((turn + time * 0.11) * 4.0) - 0.5) * 2.0);
      a += ring(r, 0.84, 0.14) * gap + ring(r, 0.46, 0.035) * 0.6;
    }
    a *= step(r, 1.0) * (1.0 - tear) * (0.86 + 0.14 * sin(time * 27.0 + seed * 9.0));
    gl_FragColor = vec4(mix(glow, vec3(1.0), clamp(a - 0.6, 0.0, 1.0) * 0.6), min(a, 1.0));
    #include <colorspace_fragment>
  }`;
// `map`: the skater's own texture. `colors`: built bodies carry vertex colours.
function light(u, { map = null, colors = false } = {}) {
  return new T.ShaderMaterial({
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      ...u,
      map: { value: map },
    },
    defines: map ? { HOLO_MAP: "" } : {},
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    vertexColors: colors,
    fog: true,
    alphaToCoverage: true,
  });
}
const UP = new T.Vector3();
// One skater's hologram. Its uniforms are shared by the body, the weapon in
// its hand and the disc under its skates, so a frame costs one set of writes.
export class Hologram {
  constructor(a) {
    this.a = a;
    this.kind = 0; // what it wears now: 0 its own paint
    this.live = false; // stood there as a hologram on the last drawn frame
    this.rez = 1;
    this.x = this.z = 0;
    const u = (this.u = {
      glow: { value: new T.Color() },
      deep: { value: new T.Color() },
      edge: { value: new T.Color() },
      dense: { value: 2 },
      lift: { value: 0 },
      fill: { value: 0 },
      fray: { value: 0 },
      kind: { value: 0 },
      plane: { value: new T.Vector4(0, 1, 0, 0) },
      rez: { value: 1 },
      tear: { value: 0 },
      jolt: { value: 0 },
      seed: { value: Math.random() },
      time: glint,
      grain,
      hard,
    });
    this.built = light(u, { colors: true });
    this.tool = light(u);
    this.shade = a.pad.material;
    this.pool = new T.ShaderMaterial({
      uniforms: u,
      vertexShader: `varying vec2 vAt; void main() { vAt = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: POOL,
      transparent: true,
      depthWrite: false,
    });
  }
  get color() {
    return KINDS[this.kind].glow;
  }
  // What the body and the disc are made of now: 0 is the skater's own paint.
  wear(kind) {
    const k = KINDS[kind],
      u = this.u;
    if (kind !== this.kind) this.live = false;
    this.kind = kind;
    if (k) {
      u.glow.value.set(k.glow);
      u.deep.value.set(k.deep);
      u.edge.value.set(k.edge);
      u.dense.value = k.dense;
      u.lift.value = k.lift;
      u.fill.value = k.fill;
      u.fray.value = k.fray;
      u.kind.value = kind;
    }
    this.put(!!k);
  }
  // Light or paint on every mesh of the body, and on the disc. A model that
  // arrives late gets its light the first time this runs.
  put(on) {
    this.a.root.traverse((o) => {
      if (!o.isMesh) return;
      const d = o.userData;
      if (!d.light) {
        d.paint = o.material;
        d.light = o.material.map
          ? light(this.u, { map: o.material.map })
          : this.built;
      }
      o.material = on ? d.light : d.paint;
    });
    this.a.pad.material = on ? this.pool : this.shade;
  }
  // Once a drawn frame, after the skater is posed. `seen`: it is being drawn.
  // Returns 1 as it starts to build up, -1 as it starts to break up, else 0.
  update(seen, dt) {
    const a = this.a,
      u = this.u,
      here = a.hp > 0;
    let turn = 0;
    if (here) {
      // Placed somewhere else: it builds up again there.
      const moved = Math.hypot(a.rx - this.x, a.rz - this.z) > 3 + 40 * dt;
      if (!this.live || moved) ((this.rez = 0), (turn = 1));
      this.rez = Math.min(1, this.rez + dt / REZ.in);
      this.x = a.rx;
      this.z = a.rz;
    } else if (this.live) turn = -1;
    this.live = here;
    if (!seen) return turn;
    u.rez.value = this.rez;
    u.tear.value = here ? 0 : Math.min(1, 1 - Math.max(0, a.ko) / REZ.out);
    u.jolt.value =
      here && a.stun > 0 ? Math.min(1, a.stun / (a.stunMax || 1)) ** 2 : 0;
    UP.set(0, 1, 0).applyQuaternion(a.root.quaternion);
    u.plane.value.set(UP.x, UP.y, UP.z, -UP.dot(a.root.position));
    a.pad.scale.multiplyScalar(1.5);
    return turn;
  }
}
