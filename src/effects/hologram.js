// A skater drawn as a hologram: the training course's guide and the enemies it
// sets up to practise on. Not the shop's "holo" finish, which is a paint.
//
// The body stays in the solid pass and writes depth, so it sorts against the
// arena and every effect like any skater. It is seen through by covering only
// some of each pixel's samples (alpha to coverage), or none. A pattern on the
// screen decides how many, the same for every layer of the body, so the
// nearest layer hides the ones behind it: one draw, no extra triangles,
// nothing to sort. The two kinds have patterns that cross, and every enemy
// starts its own a step further on, so one hologram shows through another.
import * as T from "three";
import { glint } from "../characters/models.js";
import { bend, FACING } from "../characters/skin.js";
import { HOLO } from "../core/config.js";
import { veil, SPREAD, nearLens } from "./veil.js";
import { NEARER } from "./place.js";

const CELLS = 6; // the longest pattern
const grain = { value: 2 }, // pixels to a scan line
  { hard, lens } = veil; // `hard` 1: no multisampling, so rows are cut out instead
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
  uniform float jolt; // metres the slices slip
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
const VERTEX = bend(/* glsl */ `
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
      slip = tear * tear * 2.4 + jolt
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
  }`);
const FRAGMENT = /* glsl */ `
  #include <common>
  ${FACING}
  #include <fog_pars_fragment>
  ${SHARED}
  uniform vec3 glow;
  uniform vec3 deep;
  uniform vec3 edge;
  uniform vec3 tint; // the weapon's tier, and how charged it is
  uniform float heat;
  uniform float kind;
  uniform float cells[CELLS];
  uniform float count;
  uniform float crawl;
  uniform float phase;
  uniform float away; // 0 near to 1 far
  uniform float veil; // 1: it cannot be hurt
  uniform float flash;
  uniform float lift;
  uniform float brim;
  uniform float band;
  uniform float pale;
  uniform float grain;
  uniform float hard;
  ${SPREAD}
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
    // Far away the rim is drawn wider.
    float side = 1.0 - saturate(dot(facing(normalize(vFace), vEye), normalize(vEye))),
      rim = smoothstep(0.45 - 0.2 * away, 0.85 - 0.25 * away, side);
    // Level rows for the guide, a slanted hatch for an enemy. Both are places
    // on the screen, so every layer of the body has its holes in one place.
    float at = kind > 1.5 ? gl_FragCoord.y : gl_FragCoord.x + gl_FragCoord.y,
      cell = min(count - 1.0, floor(mod(
        floor(at) - floor(time * crawl * grain) + phase * count * grain,
        count * grain) / grain)),
      // The guide's rows fade downward. A bar of the hatch has dark sides.
      tone = kind > 1.5 ? cell / (count - 1.0)
        : 1.0 - smoothstep(0.5, 1.5, abs(cell - 3.5)) * (1.0 - 0.6 * away);
    float beat = floor(time * 11.0) + seed * 57.0,
      dip = fray * step(0.93, rnd(beat));
    // Quarters of the pixel to cover, from the pattern.
    float cover = cells[int(cell)];
    if (cover > 3.5) cover -= floor(dip);
    // A built body is shapes pushed into each other: a rim that covered more
    // than the body in front of it would show the ones inside.
    #ifndef USE_COLOR
      cover = min(4.0, cover + brim * floor(rim + 0.5));
    #endif
    cover = floor(cover * (1.0 - smoothstep(THIN, 1.0, tear)) + 0.5);
    // Right at the lens it thins out, as solid skaters do.
    float left = ${nearLens("length(vEye)")};
    if (left < 1.0) cover = floor(cover * left + bayer());
    // With no multisampling the thinnest rows are cut out.
    if (cover < 0.5 || (hard > 0.5 && cover < 1.5)) discard;
    // The paint underneath, in one colour of light.
    vec3 c = mix(deep, glow, lift + 0.4 * smoothstep(0.03, 0.6, ink));
    c = mix(c * 0.6, c + glow * (0.8 - lift), tone);
    #ifdef HOLO_TOOL
      c = mix(c, tint * 1.2, 0.25) + tint * heat * (0.5 + tone);
    #endif
    // Lighter far away. An enemy is dark inside its rim, whatever is behind it.
    c = mix(c, edge, away * pale);
    c = mix(c, glow * 1.2, smoothstep(0.0, 0.7, rim) * 0.6 * (1.0 - band));
    c = mix(c, deep, band * smoothstep(0.05, 0.3, rim));
    c = mix(c, edge, smoothstep(0.5, 0.9, rim));
    c = mix(c, edge, veil * 0.3);
    // A band of light climbs the body now and then.
    float sweep = abs(fract(time * 0.4 + seed) * 5.0 - 0.5 - vTall);
    c += glow * smoothstep(0.22, 0.0, sweep) * 0.6;
    // White hot where it is being built, when it is hit and as it goes.
    float lip = rez < 1.0 ? smoothstep(top - 0.14, top, vTall) : 0.0;
    c = mix(c, vec3(1.0), max(lip, max(flash, tear * 0.7)));
    c *= 0.92 + 0.08 * sin(time * 8.0 + seed * 40.0) - dip * 0.15;
    gl_FragColor = vec4(c,
      hard > 0.5 ? 1.0 :
      cover < 1.5 ? 0.25 : cover < 2.5 ? 0.52 : cover < 3.5 ? 0.77 : 1.0);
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
  uniform float veil;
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
    a *= step(r, 1.0) * (1.0 - tear) * (1.0 - veil * 0.6)
      * (0.9 + 0.1 * sin(time * 8.0 + seed * 9.0));
    gl_FragColor = vec4(mix(glow, vec3(1.0), clamp(a - 0.6, 0.0, 1.0) * 0.6), min(a, 1.0));
    #include <colorspace_fragment>
  }`;
// `map`: the skater's own texture. `colors`: built bodies carry vertex colours.
function light(u, { map = null, colors = false, tool = false } = {}) {
  return new T.ShaderMaterial({
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      ...u,
      map: { value: map },
    },
    defines: {
      CELLS,
      THIN: HOLO.thin.toFixed(3),
      ...(map && { HOLO_MAP: "" }),
      ...(tool && { HOLO_TOOL: "" }),
    },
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
    this.gone = false; // was breaking up on the last drawn frame
    this.again = false; // the rules set it down anew
    this.rez = 1;
    this.x = this.y = this.z = 0; // where it was drawn last,
    this.ox = this.oy = this.oz = 0; // and where it was before it was moved
    this.stun = this.lit = this.calm = 0;
    this.bold = new Uint8Array(CELLS); // cells drawn as they are far away
    const u = (this.u = {
      glow: { value: new T.Color() },
      deep: { value: new T.Color() },
      edge: { value: new T.Color() },
      tint: { value: new T.Color() },
      heat: { value: 0 },
      cells: { value: new Float32Array(CELLS) },
      count: { value: 4 },
      crawl: { value: 0 },
      phase: { value: a.id / 4 },
      away: { value: 0 },
      veil: { value: 0 },
      flash: { value: 0 },
      lift: { value: 0 },
      brim: { value: 0 },
      band: { value: 0 },
      pale: { value: 0 },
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
      lens,
    });
    this.built = light(u, { colors: true });
    this.tool = light(u, { tool: true });
    this.shade = a.pad.material;
    this.pool = new T.ShaderMaterial({
      uniforms: u,
      vertexShader: `varying vec2 vAt; void main() { vAt = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition; ${NEARER} }`,
      fragmentShader: POOL,
      transparent: true,
      depthWrite: false,
    });
  }
  get color() {
    return HOLO.kinds[this.kind].glow;
  }
  // What the body and the disc are made of now: 0 is the skater's own paint.
  wear(kind) {
    const k = HOLO.kinds[kind],
      u = this.u;
    if (kind !== this.kind) this.live = this.gone = false;
    this.kind = kind;
    if (k) {
      u.glow.value.set(k.glow);
      u.deep.value.set(k.deep);
      u.edge.value.set(k.edge);
      u.count.value = k.cells.length;
      for (let i = 0; i < k.cells.length; i++) u.cells.value[i] = k.cells[i][0];
      u.crawl.value = k.crawl;
      u.lift.value = k.lift;
      u.brim.value = k.brim;
      u.band.value = k.band;
      u.pale.value = k.pale;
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
      if (d.gear) return;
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
  // Is it being set down on this frame, rather than skating?
  placed(dt) {
    const a = this.a;
    return (
      a.hp > 0 &&
      (!this.live ||
        this.again ||
        Math.hypot(a.rx - this.x, a.ry - this.y, a.rz - this.z) >
          HOLO.jump + HOLO.brisk * dt)
    );
  }
  // Once a drawn frame, after the skater is posed. `seen`: it is being drawn.
  // `safe`: it cannot be hurt. `eye`: where the camera is. Returns 1 as it
  // starts to build up, 2 if it left another place for that (ox, oy, oz), -1
  // as it starts to break up, else 0.
  update(seen, safe, eye, dt) {
    const a = this.a,
      u = this.u,
      here = a.hp > 0;
    let turn = 0;
    if (here) {
      if (this.placed(dt)) {
        turn = this.live || this.gone ? 2 : 1;
        this.ox = this.x;
        this.oy = this.y;
        this.oz = this.z;
        this.rez = this.stun = this.lit = 0;
      }
      this.rez = Math.min(1, this.rez + dt / HOLO.in);
      this.x = a.rx;
      this.y = a.ry;
      this.z = a.rz;
    } else if (this.live) turn = -1;
    this.again = false;
    this.live = here;
    this.gone = !here && a.ko > 0;
    // Every hit slips the slices. Its white is held back, so that a quick
    // chain of hits never makes the body flash.
    const stun = here ? a.stun : 0;
    this.calm -= dt;
    this.lit = Math.max(0, this.lit - dt / HOLO.fade);
    if (stun > this.stun && this.calm <= 0)
      ((this.lit = 1), (this.calm = HOLO.calm));
    this.stun = stun;
    if (!seen) return turn;
    u.rez.value = this.rez;
    u.tear.value = here ? 0 : Math.min(1, 1 - Math.max(0, a.ko) / HOLO.out);
    u.jolt.value =
      stun > 0 ? Math.min(1, stun / (a.stunMax || 1)) ** 2 * HOLO.slip : 0;
    u.flash.value = this.lit * HOLO.flash;
    u.veil.value = safe ? 1 : 0;
    // The pattern closes up with distance, one cell at a time.
    const far = Math.hypot(a.rx - eye.x, a.ry + 1 - eye.y, a.rz - eye.z),
      cells = HOLO.kinds[this.kind].cells;
    u.away.value = Math.min(
      1,
      Math.max(0, (far - HOLO.near) / (HOLO.far - HOLO.near)),
    );
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i],
        was = this.bold[i];
      this.bold[i] =
        far > c[2] + HOLO.sway ? 1 : far < c[2] - HOLO.sway ? 0 : was;
      const q = c[this.bold[i]];
      u.cells.value[i] = safe ? q >> 1 : q;
    }
    UP.set(0, 1, 0).applyQuaternion(a.root.quaternion);
    u.plane.value.set(UP.x, UP.y, UP.z, -UP.dot(a.root.position));
    return turn;
  }
}
