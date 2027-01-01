// What lies beyond the outer wall of Kagari: blocks of flats, a skyline in rings,
// an expressway with its traffic, a bay with a bridge over it and mountains behind
// it all. Looks only, and for the town alone: the arenas have `skyline` in
// themes.js.
//
// It stands where it stands, so it moves against itself as one skates along, up
// to seven kilometres out. The lens sees no further than 720 metres: what is
// beyond that is pressed together behind it (DEPTH). Everything is boxes, in one
// instanced mesh for each twelfth of the round, with windows that the shader
// paints, one mesh for land, water and mountains, and one for the lights.
import * as T from "three";
import { LIMIT } from "../core/world.js";
const { sin, cos, abs, max, min, PI, hypot, floor, round, sqrt, atan2, exp } =
  Math;
// Its own dice, so that nothing in the town moves when something changes here.
let seed = 1;
const dice = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const between = (a, b) => a + dice() * (b - a),
  pick = (list) => list[floor(dice() * list.length)];

// ------------------------------------------------------------------ the plan
const PARTS = 12, // pieces of the round
  END = 7000, // metres to where the world stops
  // The expressway: half its square, the radius of its corners, its height.
  ROAD = { half: 446, turn: 130, high: 27 };
// The bay opens between +x and -z. `out` is how far along its middle a place is,
// `side` how far off it.
const out = (x, z) => (x - z) * Math.SQRT1_2,
  side = (x, z) => (x + z) * Math.SQRT1_2;
// Metres from the shore, positive on the water. SHORE in the shader is the same.
const wet = (x, z) => {
  const v = side(x, z);
  return (
    out(x, z) - 655 - (v * v) / 2300 - 22 * sin(v / 83) - 46 * sin(v / 260)
  );
};
const onLand = (x, z, r) => wet(x, z) < -r;
// Where the towers of the far city crowd together: x, z, how wide, how high.
const CORES = [
  [-120, 820, 330, 175],
  [880, 520, 300, 120],
  [-930, -260, 380, 200],
  [-420, -1000, 300, 130],
  [300, 1750, 420, 190],
  [-1700, 900, 520, 210],
  [-1500, -1500, 480, 150],
  [1900, 900, 420, 150],
];
// Houses are low and few by the water, so that one sees it from a roof: how high
// they may be there.
const view = (x, z) =>
  abs(side(x, z)) < 620 && out(x, z) > 350
    ? 9 + 40 * max(0, (abs(side(x, z)) - 420) / 200)
    : 999;
const crowd = (x, z) => {
  let h = 0;
  for (const [a, b, r, top] of CORES)
    h = max(h, top * exp(-(((x - a) / r) ** 2) - ((z - b) / r) ** 2));
  return h;
};
// Along the expressway: where one is after `s` metres, and which way it runs.
// `run` in the shader of the lights is the same.
const STRAIGHT = 2 * (ROAD.half - ROAD.turn),
  BEND = (PI / 2) * ROAD.turn,
  ROUND = 4 * (STRAIGHT + BEND);
function road(s) {
  const q = floor(s / (STRAIGHT + BEND)),
    r = s - q * (STRAIGHT + BEND);
  let x = ROAD.half,
    z = r - STRAIGHT / 2,
    yaw = 0;
  if (r > STRAIGHT) {
    yaw = (r - STRAIGHT) / ROAD.turn;
    x = ROAD.half - ROAD.turn + cos(yaw) * ROAD.turn;
    z = STRAIGHT / 2 + sin(yaw) * ROAD.turn;
  }
  for (let k = 0; k < q; k++) [x, z] = [-z, x];
  return [x, z, -yaw - (q * PI) / 2];
}

// ---------------------------------------------------------------- the shaders
// The same depth as everything else has up to 500 metres, and from there on ever
// less: seven kilometres end just before the far end of what the lens sees.
const DEPTH = `
  void press(inout vec4 p) {
    if (p.w > 500.0) p.z = p.w * (1.0 - 6.1e-5 * 500.0 / p.w);
  }`;
// Air. Up to 330 metres it does what the fog of the town does; then the
// city turns from that violet to the glow over the horizon.
const AIR = `
  uniform vec3 mist, glowing;
  vec3 air(vec3 c, float d, float y) {
    c = mix(c, mist, 0.9 * smoothstep(70.0, 330.0, d));
    float k = 1.0 - exp(-max(0.0, d - 300.0) / 2100.0);
    return mix(c, glowing, k * (0.94 - 0.16 * smoothstep(0.0, 420.0, y)));
  }`;
// Colours are mixed as they are seen and only then handed to the renderer.
const DONE = `
  gl_FragColor = sRGBTransferEOTF(vec4(c, 1.0));
  #include <colorspace_fragment>`;
const HASH = `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }`;
const SEEN = (c) => new T.Color(c).convertLinearToSRGB(),
  paints = () => ({
    mist: { value: SEEN(0x5a4488) },
    glowing: { value: SEEN(0xe98a8c) },
    clock: { value: 0 },
  });

// `how`: the walls' kind, a number of its own, how many windows are lit and how
// narrow the top is. Kinds: 0 offices, 1 bands of glass, 2 tall glass, 3 flats with
// balconies, 4 plain, 5 shines.
const towersSkin = (uniforms) =>
  new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec4 how;
      varying vec2 vAt;
      varying vec3 vTint;
      varying float vFace, vFar, vHigh;
      varying vec3 vHow;
      ${DEPTH}
      void main() {
        mat4 m = instanceMatrix;
        vec3 size = vec3(length(m[0].xyz), length(m[1].xyz), length(m[2].xyz)),
          p = position;
        p.xz *= mix(1.0, how.w, p.y + 0.5);
        vec4 w = m * vec4(p, 1.0);
        vec3 n = normalize(mat3(m) * (normal / (size * size)));
        float wide = abs(normal.x) > 0.5 ? size.z : size.x,
          along = abs(normal.x) > 0.5 ? position.z : position.x,
          far = length(w.xz);
        // Panes of 3 metres close by, and larger ones where nobody could make
        // those out.
        float pane = far < 560.0 ? 3.1 : far < 1150.0 ? 4.6 : 8.0;
        float n0 = max(1.0, floor(wide / pane + 0.5));
        vAt = vec2((along + 0.5) * n0, w.y / (pane * 1.06));
        if (how.x > 4.5) vAt = vec2(along + 0.5, position.y * 0.998 + 0.5);
        if (abs(normal.y) > 0.5) vAt = vec2(-1.0);
        // The last light comes from the west, the rest from the sky.
        vFace = 0.74 + 0.2 * n.y + 0.2 * dot(n, vec3(-0.62, 0.0, 0.5));
        vTint = instanceColor;
        vHow = how.xyz;
        vHigh = w.y;
        vFar = distance(w.xyz, cameraPosition);
        gl_Position = projectionMatrix * viewMatrix * w;
        press(gl_Position);
      }`,
    fragmentShader: `
      varying vec2 vAt;
      varying vec3 vTint;
      varying float vFace, vFar, vHigh;
      varying vec3 vHow;
      ${HASH}
      ${AIR}
      void main() {
        vec3 c = vTint * vFace;
        vec3 shine = vec3(0.0);
        if (vHow.x > 4.5) {
          c = vTint;
          if (vHow.y > 0.0 && vAt.x >= 0.0) {
            // A sign: a picture on one side, lines of writing on the other.
            vec2 q = fract(vAt), w = fwidth(vAt) + 0.01;
            float h = fract(vHow.y * 7.13),
              a = h > 0.5 ? 0.3 : 0.7,
              ball = 1.0 - smoothstep(0.17, 0.17 + w.x, length((q - vec2(a, 0.5)) * vec2(1.0, 0.62))),
              row = floor(q.y * 5.0),
              line = step(0.25, fract(q.y * 5.0)) * step(0.5, row) * step(row, 3.5)
                * step(abs(q.x - 1.0 + a), 0.09 + 0.13 * hash(vec2(row, h * 50.0)));
            vec2 rim = min(q, 1.0 - q);
            c = mix(vec3(0.1, 0.07, 0.18), vTint, smoothstep(0.02, 0.02 + w.x, rim.x) * smoothstep(0.03, 0.03 + w.y, rim.y) * (0.72 + 0.28 * q.y));
            c = mix(c, h > 0.3 ? vec3(1.0, 0.95, 0.84) : vec3(0.12, 0.08, 0.22), max(ball, line));
          }
          shine = c;
        }
        else if (vAt.x >= 0.0 && vHow.x < 3.5) {
          vec2 at = floor(vAt), f = fract(vAt), w = fwidth(vAt) * 0.75 + 0.001;
          vec4 r = vHow.x < 0.5 ? vec4(0.16, 0.84, 0.24, 0.82)
            : vHow.x < 1.5 ? vec4(-0.2, 1.2, 0.3, 0.84)
            : vHow.x < 2.5 ? vec4(0.09, 0.91, 0.06, 0.96)
            : vec4(0.12, 0.88, 0.36, 0.88);
          float on = smoothstep(r.x - w.x, r.x + w.x, f.x)
              * (1.0 - smoothstep(r.y - w.x, r.y + w.x, f.x))
              * smoothstep(r.z - w.y, r.z + w.y, f.y)
              * (1.0 - smoothstep(r.w - w.y, r.w + w.y, f.y));
          float h = hash(at + vHow.y * 91.0),
            // Offices are lit by whole floors, flats one by one.
            row = hash(vec2(at.y, vHow.y * 57.0)),
            lit = step(1.0 - vHow.z * (vHow.x > 0.5 && vHow.x < 2.5 ? 0.35 + 1.3 * row : 1.0), h);
          vec3 lamp = h > 0.93 ? vec3(0.72, 0.9, 1.0) : mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.9, 0.7), fract(h * 37.0));
          lamp *= 0.72 + 0.28 * fract(h * 91.0);
          // A dark pane has the sky in it; a lit one is brightest at its lamp.
          vec3 pane = mix(vec3(0.13, 0.14, 0.27), vec3(0.34, 0.27, 0.5), f.y * (0.5 + 0.5 * hash(at.yx + 3.0)));
          pane = mix(pane, lamp * (0.72 + 0.34 * f.y), lit);
          // The head of a window is in the shade of its wall.
          pane *= 1.0 - 0.4 * smoothstep(r.w - 0.16, r.w, f.y) * step(w.y, 0.12);
          float blur = smoothstep(0.45, 1.1, max(w.x, w.y));
          on = mix(on, 0.42, blur);
          c = mix(c, pane, on);
          shine = lamp * lit * on * (1.0 - 0.55 * blur);
          // The slabs of balconies, and a line at every other floor.
          if (vHow.x > 2.5) c *= 1.0 - 0.3 * (1.0 - smoothstep(0.1, 0.1 + w.y, abs(f.y - 0.24))) * (1.0 - blur);
        }
        // The foot of things stands in the glow and the haze of the streets.
        c = mix(c, vec3(0.5, 0.3, 0.42), 0.3 * exp(-vHigh / 9.0));
        vec3 a = air(c, vFar, vHigh);
        c = a + shine * 0.72 * (vHow.x > 4.5 ? 0.9 : 1.0) * exp(-vFar / 1500.0) * smoothstep(40.0, 330.0, vFar) * (1.0 - a);
        ${DONE}
      }`,
  });

// Land, water and mountains.
const landSkin = (uniforms) =>
  new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `
      attribute float shade;
      varying vec3 vAt;
      varying float vShade;
      ${DEPTH}
      void main() {
        vAt = position;
        vShade = shade;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
        press(gl_Position);
      }`,
    fragmentShader: `
      uniform float clock;
      varying vec3 vAt;
      varying float vShade;
      ${HASH}
      ${AIR}
      float soft(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
          mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        vec2 p = vAt.xz;
        float d = distance(vAt, cameraPosition),
          v = (p.x + p.y) * 0.70710678,
          wet = (p.x - p.y) * 0.70710678 - 655.0 - v * v / 2300.0
            - 22.0 * sin(v / 83.0) - 46.0 * sin(v / 260.0);
        vec3 c;
        if (vAt.y > 1.0 || vShade > 0.0) {
          // Woods on the slopes, and lamps of villages at their feet.
          c = mix(vec3(0.16, 0.15, 0.3), vec3(0.36, 0.25, 0.44), vShade)
            * (0.85 + 0.3 * soft(p / 60.0));
          c = mix(air(c, d, 0.0), vec3(0.5, 0.31, 0.56), 0.62 - 0.05 * smoothstep(3000.0, 6000.0, d) * 6.0);
        } else if (wet > 0.0) {
          // Water has the sky in it: the glow far out, the dark blue above close by.
          float flat_ = 1.0 - clamp(cameraPosition.y * 9.0 / d, 0.0, 1.0),
            wave = soft(vec2(v / 46.0, wet / 7.0 + clock * 0.35))
              + 0.6 * soft(vec2(v / 19.0 - clock * 0.2, wet / 3.1));
          c = mix(vec3(0.24, 0.26, 0.58), vec3(0.98, 0.6, 0.6), 0.25 + 0.65 * flat_);
          c += (wave - 0.8) * 0.13 * exp(-d / 2600.0);
          // The lights of the shore stand in it.
          float streak = pow(soft(vec2(v / 11.0, 3.0)), 5.0) * exp(-wet / 90.0);
          c += vec3(1.0, 0.66, 0.36) * streak * 0.55;
          c = mix(c, glowing, 0.75 * (1.0 - exp(-d / 3600.0)));
          c = mix(vec3(0.75, 0.55, 0.6), c, smoothstep(0.0, 5.0, wet));
        } else {
          // Streets, blocks between them, and what shines out of them.
          vec2 cell = p / 46.0, f = abs(fract(cell) - 0.5), w = fwidth(cell) + 0.001;
          float way = smoothstep(0.38 - w.x, 0.44 + w.x, f.x) + smoothstep(0.38 - w.y, 0.44 + w.y, f.y),
            seen = 1.0 - smoothstep(0.3, 0.9, max(w.x, w.y));
          c = mix(vec3(0.13, 0.14, 0.27), vec3(0.2, 0.2, 0.34), hash(floor(cell)));
          way = mix(0.45, min(way, 1.0), seen);
          c = mix(c, vec3(0.62, 0.38, 0.4), way * 0.55 * (0.5 + 0.5 * soft(p / 130.0)));
          c = air(c, d, 0.0);
        }
        ${DONE}
      }`,
  });

// Lights: cars on the expressway, red ones on all that is high, lamps along the
// bridge and the shore, ships. `move`: metres along the road at the start,
// metres a second, metres beside its middle. Nothing that stands still has any.
const lightsSkin = (uniforms) =>
  new T.ShaderMaterial({
    uniforms: { ...uniforms, tall: { value: 800 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec3 tint, move;
      attribute vec2 dot_;
      uniform float clock, tall;
      varying vec3 vTint;
      ${DEPTH}
      const float H = ${ROAD.half.toFixed(1)}, R = ${ROAD.turn.toFixed(1)},
        S = ${STRAIGHT.toFixed(3)}, B = ${BEND.toFixed(3)};
      vec2 run(float s, float off) {
        float q = floor(s / (S + B)), r = s - q * (S + B);
        vec2 p = vec2(H + off, r - S * 0.5);
        if (r > S) {
          float a = (r - S) / R;
          p = vec2(H - R, S * 0.5) + vec2(cos(a), sin(a)) * (R + off);
        }
        for (int k = 0; k < 4; k++) if (float(k) < q) p = vec2(-p.y, p.x);
        return p;
      }
      void main() {
        vec3 p = position;
        if (move.y != 0.0)
          p.xz = run(mod(move.x + clock * move.y, 4.0 * (S + B)), move.z);
        vec4 e = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * e;
        press(gl_Position);
        float size = dot_.x * projectionMatrix[1][1] * tall * 0.5 / max(1.0, -e.z);
        gl_PointSize = clamp(size, 2.2, 26.0);
        // dot_.y: how fast it comes and goes.
        float beat = dot_.y > 0.0 ? 0.25 + 0.75 * smoothstep(-0.2, 0.5, sin(clock * dot_.y + p.x)) : 1.0;
        vTint = tint * beat * clamp(size / 2.2, 0.35, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vTint;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0,
          k = smoothstep(1.0, 0.1, r);
        gl_FragColor = vec4(vTint * k * k, 1.0);
        #include <colorspace_fragment>
      }`,
  });

// --------------------------------------------------------------- the buildings
// Walls as they look at dusk, seen colours.
const WALLS = [
    0x6c6690, 0x7a6f96, 0x57608c, 0x86738c, 0x4c5484, 0x8c7f9c, 0x62587e,
    0x74688c, 0x465078,
  ],
  GLASSY = [0x39477c, 0x2f4a78, 0x46427c, 0x3c5a86],
  SIGNS = [0xff3d8c, 0x22dcee, 0xffb938, 0x9a6bff, 0xff6a48],
  RED = 0xff4038;
class Far {
  constructor() {
    this.parts = Array.from({ length: PARTS }, () => []);
    this.lights = [];
  }
  // A box that stands on `y`. `turn` is about the upright, `tip` leans it along x.
  box(x, y, z, w, h, d, color, how = [4, 0, 0, 1], turn = 0, tip = 0) {
    const i = floor(((atan2(x, z) / (2 * PI) + 1) % 1) * PARTS);
    this.parts[i % PARTS].push({
      m: new T.Matrix4().compose(
        new T.Vector3(x, y + h / 2, z),
        new T.Quaternion().setFromEuler(new T.Euler(0, turn, tip, "YXZ")),
        new T.Vector3(w, h, d),
      ),
      c: SEEN(color),
      how,
    });
  }
  light(x, y, z, color, size = 1.6, beat = 0, move = [0, 0, 0]) {
    this.lights.push({ at: [x, y, z], c: SEEN(color), size, beat, move });
  }
  // One building out of a few blocks, w by d metres and about h high.
  tower(x, z, w, d, h, turn, near = false) {
    const id = dice() * 97,
      glass = h > 45 && dice() < 0.45,
      kind =
        h < 30 ? pick([0, 3, 3, 1]) : glass ? pick([1, 2]) : pick([0, 1, 3]),
      color = glass ? pick(GLASSY) : pick(WALLS),
      lit = between(0.22, 0.55),
      how = [kind, id, lit, 1],
      c = cos(turn),
      s = sin(turn),
      // Metres along its own sides to a place in the city.
      at = (u, v) => [x + u * c + v * s, z - u * s + v * c],
      put = (u, y, v, a, b, e, col, q = [4, 0, 0, 1], tip = 0) => {
        const [px, pz] = at(u, v);
        this.box(px, y, pz, a, b, e, col, q, turn, tip);
      },
      dark = 0x2b2c4c,
      form = h < 30 ? pick([0, 0, 1, 5]) : pick([0, 1, 1, 2, 3, 4, 5]);
    let top = h,
      a = w,
      b = d;
    if (form === 1) {
      // Set back once or twice.
      const k = between(0.5, 0.72);
      put(0, 0, 0, w, h * k, d, color, how);
      a = w * between(0.6, 0.8);
      b = d * between(0.6, 0.8);
      put(0, h * k, 0, a, h * (1 - k), b, color, how);
      if (h > 70) {
        ((a *= 0.66), (b *= 0.66));
        put(0, h, 0, a, h * 0.16, b, color, how);
        top = h * 1.16;
      }
    } else if (form === 2) {
      // Two slabs of different height side by side.
      put(-w * 0.24, 0, 0, w * 0.5, h, d, color, how);
      put(w * 0.25, 0, d * 0.06, w * 0.5, h * 0.8, d * 0.86, pick(WALLS), [
        kind,
        id + 3,
        lit,
        1,
      ]);
      a = w * 0.5;
    } else if (form === 3) {
      // It narrows as it goes up, and ends in a point.
      for (const [from, to, k] of [
        [0, 0.55, 1],
        [0.55, 0.78, 0.86],
        [0.78, 0.92, 0.7],
        [0.92, 1, 0.5],
      ])
        put(0, h * from, 0, w * k, h * (to - from), d * k, color, how);
      put(0, h, 0, w * 0.5, h * 0.14, d * 0.5, dark, [4, 0, 0, 0.1]);
      a = b = 0;
      top = h * 1.14;
    } else if (form === 4) {
      // Eight corners: two blocks, one an eighth of a turn on.
      const r = min(w, d) * 0.84;
      this.box(x, 0, z, r, h, r, color, how, turn);
      this.box(x, 0, z, r, h * 0.97, r, color, how, turn + PI / 4);
      a = b = r * 0.8;
    } else put(0, 0, 0, w, h, d, color, how);
    if (form === 5)
      // A broad foot with shops in it.
      put(0, 0, 0, w * 1.3, min(9, h * 0.4), d * 1.25, pick(WALLS), [
        1,
        id + 9,
        0.8,
        1,
      ]);
    // What stands on the roof.
    const on = dice();
    if (a) {
      put(0, top, 0, a + 0.5, 0.8, b + 0.5, dark);
      if (near || h > 40) {
        put(a * 0.18, top, -b * 0.15, a * 0.36, 3.2, b * 0.4, dark);
        put(-a * 0.24, top, b * 0.2, a * 0.2, 1.8, b * 0.24, 0x6c7090);
      }
      if (on < 0.24) {
        // A water tank on legs.
        const r = min(3.4, a * 0.3);
        for (const e of [-1, 1])
          put(-a * 0.2 + e * r * 0.36, top, -b * 0.2, 0.3, 2.6, r * 0.8, dark);
        put(-a * 0.2, top + 2.6, -b * 0.2, r, r * 0.9, r, 0x7b6a80);
        put(
          -a * 0.2,
          top + 2.6 + r * 0.9,
          -b * 0.2,
          r,
          r * 0.4,
          r,
          0x54506e,
          [4, 0, 0, 0.1],
        );
      } else if (on < 0.46) {
        const tall = between(0.12, 0.26) * h + 5;
        put(a * 0.1, top, 0, 0.7, tall, 0.7, 0x565a80, [4, 0, 0, 0.3]);
        put(a * 0.1, top + tall * 0.5, 0, 2.2, 0.4, 0.4, 0x565a80);
        if (h > 50)
          this.light(...this.up(at(a * 0.1, 0), top + tall), RED, 3, 1.7);
      } else if (on < 0.62) {
        // A sign, or a line of light round the edge.
        const col = pick(SIGNS);
        if (h < 60)
          put(0, top + 1.4, b * 0.4, a * 0.7, min(7, a * 0.4), 0.5, col, [
            5,
            id,
            0,
            1,
          ]);
        else put(0, top - 1.4, 0, a + 0.6, 1, b + 0.6, col, [5, 0, 0, 1]);
      } else if (on < 0.68 && h > 55) {
        // Still being built: a crane on it.
        const arm = between(24, 34),
          way = dice() * PI;
        put(0, top, 0, 1.6, 20, 1.6, 0xb08a58);
        const [px, pz] = [x + cos(way) * arm * 0.3, z - sin(way) * arm * 0.3];
        this.box(px, top + 18, pz, arm, 1.3, 1.3, 0xc89a5c, [4, 0, 0, 1], way);
        this.light(x, top + 21, z, RED, 3, 2.1);
      } else if (on < 0.8 && h > 70)
        this.light(...this.up(at(a * 0.4, b * 0.4), top + 1), RED, 3, 1.3);
    }
  }
  up = ([x, z], y) => [x, y, z];

  plan() {
    const clear = (x, z, r) => {
      // Off the water, off the railway behind the wall, off the expressway.
      if (!onLand(x, z, r + 6)) return false;
      if (abs(abs(z) - LIMIT - 6) < r + 3 && abs(x) < 510) return false;
      const h = ROAD.half,
        q = ROAD.half - ROAD.turn,
        a = abs(x),
        b = abs(z),
        off = a > q && b > q ? hypot(a - q, b - q) - ROAD.turn : max(a, b) - h;
      return abs(off) > r + 7;
    };
    // Flats right behind the wall, two rows deep, with gaps to look through.
    for (const [far, low, high, step] of [
      [25, 13, 27, 22],
      [51, 15, 34, 26],
    ])
      for (let s = 0; s < 4; s++) {
        const edge = LIMIT + far;
        for (let u = -edge; u < edge - 8; u += step + between(-2, 9)) {
          const w = between(14, step - 3),
            d = between(13, 19),
            [x, z] = [
              [u, edge],
              [edge, -u],
              [-u, -edge],
              [-edge, u],
            ][s],
            turn = s % 2 ? PI / 2 : 0;
          if (clear(x, z, 11))
            this.tower(
              x,
              z,
              w,
              d,
              min(view(x, z) + between(0, 4), between(low, high)),
              turn,
              far < 30,
            );
        }
      }
    // The city behind, in rings: from, to, how many, how wide, how high at least
    // and at most where nothing crowds.
    for (const [from, to, n, wide, low, high] of [
      [460, 640, 270, 19, 16, 46],
      [640, 1050, 330, 27, 18, 62],
      [1050, 1900, 330, 44, 16, 58],
      [1900, 3100, 260, 80, 14, 44],
    ]) {
      const taken = [];
      for (let k = 0, tries = 0; k < n && tries < n * 9; tries++) {
        const a = dice() * 2 * PI,
          r = sqrt(between(from * from, to * to)),
          x = sin(a) * r,
          z = cos(a) * r,
          w = wide * between(0.75, 1.3),
          d = wide * between(0.7, 1.2);
        if (max(abs(x), abs(z)) < LIMIT + 100 || !clear(x, z, wide * 0.8))
          continue;
        if (taken.some(([p, q]) => abs(p - x) + abs(q - z) < wide * 1.35))
          continue;
        taken.push([x, z]);
        const core = crowd(x, z),
          most = view(x, z);
        if (most < 20 && dice() < 0.55) continue;
        // Each quarter has a grid of its own.
        this.tower(
          x,
          z,
          w,
          d,
          min(
            most + between(0, 5),
            between(low, high) + core * between(0.25, 1),
          ),
          0.35 * sin(floor(a * 2.2) * 5 + floor(r / 500)),
        );
        k++;
      }
    }
    this.expressway();
    this.mast(-560, 1120, 330);
    this.bridge();
    this.port();
  }
  expressway() {
    const n = 92;
    for (let k = 0; k < n; k++) {
      const s0 = (k * ROUND) / n,
        [ax, az] = road(s0),
        [bx, bz] = road(((k + 1) * ROUND) / n - 0.01),
        x = (ax + bx) / 2,
        z = (az + bz) / 2,
        len = hypot(bx - ax, bz - az) + 1.2,
        turn = atan2(bx - ax, bz - az);
      this.box(x, ROAD.high - 2, z, 15, 2, len, 0x4a4a72, [4, 0, 0, 1], turn);
      for (const e of [-1, 1]) {
        const [u, v] = [cos(turn) * e * 7.3, -sin(turn) * e * 7.3];
        this.box(
          x + u,
          ROAD.high,
          z + v,
          0.4,
          1.1,
          len,
          0x8a86a8,
          [4, 0, 0, 1],
          turn,
        );
      }
      this.box(ax, 0, az, 4, ROAD.high - 2, 3, 0x5a587c, [4, 0, 0, 1], turn);
      const [u, v] = [cos(turn) * 7.3, -sin(turn) * 7.3];
      this.box(ax + u, ROAD.high, az + v, 0.3, 8, 0.3, 0x6c6c90);
      this.light(ax + u, ROAD.high + 8, az + v, 0xffc27a, 2.4);
    }
    // White ones come, red ones go.
    for (let k = 0; k < 150; k++) {
      const way = k % 2 ? 1 : -1,
        lane = way * (k % 3 ? 2 : 5),
        pace = way * (k % 3 ? 27 : 21);
      this.light(0, ROAD.high + 1, 0, way > 0 ? 0xff4a3a : 0xfff0d0, 1.9, 0, [
        (k * ROUND) / 150 + (k % 7) * 5,
        pace,
        lane,
      ]);
    }
  }
  // The broadcast tower: four legs that lean together, a deck, a needle.
  mast(x, z, h) {
    const steel = 0xb06a72;
    let y = 0;
    for (const [tall, a, b] of [
      [0.3, 0.2, 0.11],
      [0.26, 0.11, 0.062],
      [0.16, 0.062, 0.044],
    ]) {
      const t = tall * h,
        r0 = (a * h) / 2,
        r1 = (b * h) / 2;
      for (const e of [-1, 1])
        for (const i of [-1, 1]) {
          const m = new T.Vector3(e * (r1 - r0), t, i * (r1 - r0)),
            len = m.length(),
            k = floor(((atan2(x, z) / (2 * PI) + 1) % 1) * PARTS);
          this.parts[k].push({
            m: new T.Matrix4().compose(
              new T.Vector3(
                x + (e * (r0 + r1)) / 2,
                y + t / 2,
                z + (i * (r0 + r1)) / 2,
              ),
              new T.Quaternion().setFromUnitVectors(
                new T.Vector3(0, 1, 0),
                m.normalize(),
              ),
              new T.Vector3(h * 0.017, len, h * 0.017),
            ),
            c: SEEN(steel),
            how: [4, 0, 0, 1],
          });
        }
      // Ties from leg to leg.
      for (let q = 1; q <= 3; q++) {
        const r = r0 + ((r1 - r0) * q) / 3,
          at = y + (t * q) / 3;
        for (const e of [-1, 1]) {
          this.box(x, at, z + e * r, r * 2, 2, 2, steel);
          this.box(x + e * r, at, z, 2, 2, r * 2, steel);
        }
      }
      y += t;
    }
    this.box(
      x,
      h * 0.55,
      z,
      h * 0.1,
      h * 0.022,
      h * 0.1,
      0xffc27a,
      [5, 0, 0, 1],
    );
    this.box(x, h * 0.572, z, h * 0.12, h * 0.02, h * 0.12, 0x6a5a80);
    this.box(x, y, z, h * 0.06, h * 0.04, h * 0.06, 0xffd9a0, [5, 0, 0, 0.8]);
    this.box(
      x,
      y + h * 0.04,
      z,
      h * 0.022,
      h * 0.24,
      h * 0.022,
      0xd8c8d8,
      [4, 0, 0, 0.3],
    );
    for (const q of [0.3, 0.56, 0.76, 1]) this.light(x, h * q, z, RED, 6, 1.2);
  }
  // Over the mouth of the bay: two towers, cables with a lamp at every hanger.
  bridge() {
    const U = 1180,
      half = 760,
      piers = [-330, 330],
      high = 46,
      head = 168,
      at = (v) => [(U + v) * Math.SQRT1_2, (v - U) * Math.SQRT1_2],
      turn = -PI / 4;
    for (let v = -half; v < half; v += 95) {
      const [x, z] = at(v + 47.5);
      this.box(x, high, z, 96, 5, 17, 0x6a6088, [4, 0, 0, 1], turn);
      if (abs(v) > 400) {
        const [a, b] = at(v);
        this.box(a, 0, b, 8, high, 12, 0x5c5680, [4, 0, 0, 1], turn);
      }
    }
    for (const p of piers) {
      for (const e of [-1, 1]) {
        const [x, z] = at(p);
        this.box(
          x + e * 9 * Math.SQRT1_2,
          0,
          z - e * 9 * Math.SQRT1_2,
          9,
          head,
          7,
          0xa08aa8,
          [4, 0, 0, 0.7],
          turn,
        );
      }
      const [x, z] = at(p);
      for (const y of [0.5, 0.8, 0.96])
        this.box(x, head * y, z, 6, 6, 18, 0xa08aa8, [4, 0, 0, 1], turn);
      this.light(x, head + 4, z, RED, 7, 1.1);
    }
    for (let v = -half; v <= half; v += 20) {
      // From the heads down to the deck in the middle and at both ends.
      const in_ = abs(v) < 330,
        k = in_ ? v / 330 : (half - abs(v)) / (half - 330),
        y = high + 8 + (head - high - 8) * k * k,
        [x, z] = at(v);
      this.light(x, y, z, 0xffe0b0, 3.4);
      this.light(x, high + 6, z, 0xffa860, 2.6);
      if (v < half) {
        const w = v + 20,
          i2 = abs(w) <= 330,
          k2 = i2 ? w / 330 : (half - abs(w)) / (half - 330),
          y2 = high + 8 + (head - high - 8) * k2 * k2,
          [x2, z2] = at(w),
          len = hypot(20, y2 - y);
        this.box(
          (x + x2) / 2,
          (y + y2) / 2 - 0.8,
          (z + z2) / 2,
          len,
          1.6,
          1.6,
          0xb09ab4,
          [4, 0, 0, 1],
          turn,
          atan2(y2 - y, 20),
        );
      }
    }
  }
  // Cranes and stacks along the quay, chimneys behind it, ships on the water.
  port() {
    for (let v = -560; v <= 560; v += 28) {
      let u = 560;
      const at = () => [(u + v) * Math.SQRT1_2, (v - u) * Math.SQRT1_2];
      while (u < 1500 && wet(...at()) < -14) u += 4;
      const [x, z] = at();
      this.light(x, 7, z, 0xffc27a, 2.6);
      if (round(v / 28) % 4 === 1 && abs(v) > 90) {
        // A crane for containers, its arm out over the water.
        const c = 0xc8745c,
          s = Math.SQRT1_2;
        for (const a of [-9, 9])
          for (const b of [-7, 7])
            this.box(
              x + (a + b) * s,
              0,
              z + (b - a) * s,
              2,
              38,
              2,
              c,
              [4, 0, 0, 1],
              PI / 4,
            );
        this.box(x + 11 * s, 38, z - 11 * s, 74, 3, 5, c, [4, 0, 0, 1], PI / 4);
        this.box(x, 41, z, 2, 20, 2, c, [4, 0, 0, 1], PI / 4);
        this.light(x, 62, z, RED, 3.5, 1.4);
      } else if (round(v / 28) % 4 === 3)
        for (let k = 0; k < 3; k++)
          this.box(
            x - 14 - k * 4,
            0,
            z + 14 - k * 9,
            13,
            between(3, 12),
            6,
            pick([0x8c4a50, 0x3f6a84, 0x9a7a4c, 0x58688c]),
            [4, 0, 0, 1],
            -PI / 4,
          );
    }
    for (const [u, v, len] of [
      [960, -190, 120],
      [1480, 260, 170],
      [2100, -420, 210],
      [2700, 500, 190],
      [900, 120, 60],
    ]) {
      const x = (u + v) * Math.SQRT1_2,
        z = (v - u) * Math.SQRT1_2;
      this.box(
        x,
        0,
        z,
        len,
        len * 0.07,
        len * 0.16,
        0x4c4468,
        [4, 0, 0, 1],
        -PI / 4,
      );
      const s = len * 0.34 * Math.SQRT1_2;
      this.box(
        x + s,
        len * 0.07,
        z + s,
        len * 0.14,
        len * 0.13,
        len * 0.14,
        0xb8a8bc,
        [0, u, 0.8, 1],
        -PI / 4,
      );
      for (const k of [-0.45, 0, 0.45])
        this.light(
          x + k * len * Math.SQRT1_2,
          len * 0.16 + 4,
          z + k * len * Math.SQRT1_2,
          0xffe6c0,
          3.4,
        );
    }
  }
}

// ------------------------------------------------------------------- the land
// Flat out to the mountains. Those go round in three ranges, one behind the other,
// with a gap where the bay opens to the sea.
function land() {
  const at = [],
    shade = [],
    index = [];
  const N = 120;
  const grid = (rings, n, corner) => {
    const first = at.length / 3;
    for (const r of rings)
      for (let k = 0; k <= n; k++) {
        const [x, y, z, s] = corner(r, (k / n) * 2 * PI);
        at.push(x, y, z);
        shade.push(s);
      }
    for (let j = 0; j < rings.length - 1; j++)
      for (let k = 0; k < n; k++) {
        const a = first + j * (n + 1) + k,
          b = a + n + 1;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
  };
  // Its inner edge lies under the wall, on the square of the town.
  grid([0, 700, 1500, END], N, (r, a) => {
    const e = (LIMIT - 2) / max(abs(sin(a)), abs(cos(a))),
      q = max(r, e);
    return [sin(a) * q, -0.1, cos(a) * q, 0];
  });
  const ridge = (a, s) =>
    0.5 +
    0.24 * sin(a * 5 + s) +
    0.16 * sin(a * 11 + s * 2.3) +
    0.09 * sin(a * 23 + s * 4.1) +
    0.05 * sin(a * 47 + s * 1.7);
  for (const [r, high, s] of [
    [3300, 250, 1.3],
    [4500, 520, 4.4],
    [5900, 840, 2.2],
  ])
    grid([-1, -0.45, 0, 1], 240, (k, a) => {
      // How far from the middle of the bay's mouth one looks.
      const off = abs(((a - (3 * PI) / 4 + 3 * PI) % (2 * PI)) - PI),
        open = min(1, max(0, (off - 0.5) / 0.55)),
        rise = open * open * (3 - 2 * open),
        low = (r > 5000 ? 0.16 : 0) * (1 - rise),
        h = high * (ridge(a, s) * (rise + low)) * 1.05,
        foot = 1 + 0.03 * sin(a * 17 + s),
        y =
          [0, 0.52 + 0.1 * sin(a * 61 + s), 1][[-1, -0.45, 0].indexOf(k)] ?? 0,
        // The sides that look west have the last of the light.
        light = 0.3 + 0.35 * sin(a * 31 + s) * sin(a * 13) + 0.3 * y;
      const q = r * foot + k * high * 1.5;
      return [sin(a) * q, max(-3, h * y - 2), cos(a) * q, max(0.02, light)];
    });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setAttribute("shade", new T.Float32BufferAttribute(shade, 1));
  g.setIndex(index);
  return g;
}

// Puts all of it into the scene. Returns what moves it, called with the clock.
export function horizon(scene) {
  seed = 7411;
  const far = new Far(),
    uniforms = paints();
  far.plan();
  const last = (o) => {
    // After all that may stand in front of it, so that little is painted twice.
    o.renderOrder = 5;
    o.frustumCulled = false;
    o.matrixAutoUpdate = false;
    scene.add(o);
    return o;
  };
  const earth = last(new T.Mesh(land(), landSkin(uniforms)));
  earth.renderOrder = 6;
  const cube = new T.BoxGeometry(),
    skin = towersSkin(uniforms),
    both = new T.Matrix4(),
    frame = new T.Frustum();
  // Nobody sees the underside of a house.
  cube.setIndex([...cube.index.array].filter((_, i) => i < 18 || i >= 24));
  far.parts.forEach((list, i) => {
    if (!list.length) return;
    const g = cube.clone(),
      mesh = new T.InstancedMesh(g, skin, list.length),
      how = new Float32Array(list.length * 4);
    list.forEach(({ m, c, how: h }, k) => {
      mesh.setMatrixAt(k, m);
      mesh.setColorAt(k, c);
      how.set(h, k * 4);
    });
    g.setAttribute("how", new T.InstancedBufferAttribute(how, 4));
    // Its piece of the round, as the corners of what it fills. It is left out if
    // all of them are on the far side of one edge of the picture.
    const corners = [];
    for (const u of [-0.06, 0.5, 1.06])
      for (const r of [LIMIT, 3600])
        corners.push(
          new T.Vector3(
            sin(((i + u) / PARTS) * 2 * PI) * r,
            20,
            cos(((i + u) / PARTS) * 2 * PI) * r,
          ),
        );
    const all = list.length;
    mesh.onBeforeRender = (_, __, camera) => {
      frame.setFromProjectionMatrix(
        both.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
      const gone = [0, 1].some((p) =>
        corners.every((q) => frame.planes[p].distanceToPoint(q) < 0),
      );
      mesh.count = gone ? 0 : all;
    };
    last(mesh);
  });
  cube.dispose();
  const g = new T.BufferGeometry(),
    set = (name, n, f) =>
      g.setAttribute(
        name,
        new T.Float32BufferAttribute(far.lights.flatMap(f), n),
      );
  set("position", 3, (l) => l.at);
  set("tint", 3, (l) => l.c.clone().convertSRGBToLinear().toArray());
  set("dot_", 2, (l) => [l.size, l.beat]);
  set("move", 3, (l) => l.move);
  const lamps = last(new T.Points(g, lightsSkin(uniforms))),
    size = new T.Vector2();
  lamps.onBeforeRender = (renderer) => {
    lamps.material.uniforms.tall.value = renderer.getDrawingBufferSize(size).y;
  };
  return (clock) => (uniforms.clock.value = clock);
}
