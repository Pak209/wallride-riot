// The item models: ten small meshes on one shared texture sheet, packed by
// tools/pack-items.mjs. If they fail to load, the shapes in art.js stay.
import * as T from "three";
import { guarded } from "./safe.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import bytes from "../../models/items.glb";
import lighter from "../../models/items-far.json";
import { steps } from "../characters/steps.js";
import { worn } from "./veil.js";
import { coiled, GLOW } from "./coils.js";
import { WING } from "../animation/hands.js";
import { max, sin, cos, smooth } from "../core/math.js";

const V = new T.Vector3();
// The outline in metres: per metre from the lens, and no less or more than this.
const INK = { grows: "0.0028", least: "0.006", most: "0.03" };
// Handles were modelled as thick as a wrist. Here they are made to fit a hand:
// from each height up (metres, the hand is at 0) how much is left of the
// thickness, in between it runs on evenly. `z`: the middle of the shaft.
const SLIM = {
  BAT: {
    z: 0,
    at: [
      [-0.13, 0.72],
      [-0.1, 0.62],
      [0.3, 0.62],
      [0.55, 1],
    ],
  },
  STICK: {
    z: 0.007,
    at: [
      [0.1, 0.62],
      [0.2, 0.8],
      [1.05, 0.8],
      [1.2, 1],
    ],
  },
  BOOMERANG: {},
  SLINGSHOT: {
    z: 0,
    at: [
      [0.06, 0.5],
      [0.2, 1],
    ],
  },
};
// A boomerang is held by the end of a wing. Both are narrowed there, so that it
// stays the same on either side.
function wings(pos) {
  const c = cos(WING),
    s = sin(WING);
  for (let i = 0; i < pos.length; i += 3) {
    const side = pos[i] < 0 ? -1 : 1,
      x = pos[i] * side,
      u = x * c + pos[i + 1] * s,
      t = smooth((u - 0.3) / 0.3),
      w = (pos[i + 1] * c - x * s) * (1 - 0.5 * t);
    pos[i] = (u * c - w * s) * side;
    pos[i + 1] = u * s + w * c;
    pos[i + 2] *= 1 - 0.3 * t;
  }
}
function slim(pos, { z, at }) {
  for (let i = 0; i < pos.length; i += 3) {
    const y = pos[i + 1],
      n = at.findIndex((p) => p[0] > y),
      [b, a] = [at.at(n), at[max(0, n - 1)]],
      k =
        n < 0
          ? 1
          : b === a
            ? b[1]
            : a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]);
    pos[i] *= k;
    pos[i + 2] = z + (pos[i + 2] - z) * k;
  }
}
// Stored positions are packed integers scaled by the node, so unpack them once.
function unpack(mesh, fit) {
  const from = mesh.geometry,
    n = from.attributes.position.count,
    pos = new Float32Array(n * 3),
    nor = new Float32Array(n * 3),
    turn = new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (let i = 0; i < n; i++) {
    V.fromBufferAttribute(from.attributes.position, i)
      .applyMatrix4(mesh.matrixWorld)
      .toArray(pos, i * 3);
    V.fromBufferAttribute(from.attributes.normal, i)
      .applyMatrix3(turn)
      .normalize()
      .toArray(nor, i * 3);
  }
  if (fit) fit.at ? slim(pos, fit) : wings(pos);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.BufferAttribute(nor, 3));
  g.setAttribute("uv", from.attributes.uv);
  g.setIndex(from.index);
  return g;
}
// The same vertices with fewer triangles (tools/lighten-items.mjs).
function lighten(full, code, more) {
  const raw = Uint8Array.from(atob(code), (c) => c.charCodeAt(0)),
    g = new T.BufferGeometry();
  for (const k in full.attributes) g.setAttribute(k, full.attributes[k]);
  g.setIndex([...new Uint16Array(raw.buffer), ...more]);
  return g;
}
// Adds the outline: everything once more, seen from inside. Those corners have
// the way they are pushed out in `shell`, which is 0 on the model itself, so
// both are drawn at once. Corners in one place are pushed the same way, or the
// outline would open at every edge.
function outlined(g, shared) {
  const { position: p, normal: m, uv, lit } = g.attributes,
    n = p.count,
    twice = (a) => {
      const all = new a.array.constructor(a.array.length * 2);
      all.set(a.array);
      all.set(a.array, a.array.length);
      return new T.BufferAttribute(all, a.itemSize, a.normalized);
    },
    out = new T.BufferGeometry();
  if (!shared) {
    const at = new Map(),
      shell = new Float32Array(n * 6),
      key = (i) =>
        [p.getX(i), p.getY(i), p.getZ(i)]
          .map((v) => Math.round(v * 4000))
          .join();
    for (let i = 0; i < n; i++) {
      const k = key(i);
      if (!at.has(k)) at.set(k, new T.Vector3());
      at.get(k).add(V.fromBufferAttribute(m, i));
    }
    for (const v of at.values()) v.normalize();
    for (let i = 0; i < n; i++) at.get(key(i)).toArray(shell, (n + i) * 3);
    shared = {
      position: twice(p),
      normal: twice(m),
      uv: twice(uv),
      lit: twice(lit),
      shell: new T.BufferAttribute(shell, 3),
    };
  }
  for (const k in shared) out.setAttribute(k, shared[k]);
  const from = g.index.array,
    index = new Uint16Array(from.length * 2);
  index.set(from);
  for (let i = 0; i < from.length; i += 3)
    for (let k = 0; k < 3; k++)
      index[from.length + i + k] = from[i + 2 - k] + n;
  out.setIndex(new T.BufferAttribute(index, 1));
  return out;
}
export async function loadItems() {
  const gltf = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      "",
    );
  gltf.scene.updateMatrixWorld(true);
  const geo = {},
    far = {},
    bare = {}; // without the outline, for weapons made of light
  let map = null;
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    map = o.material.map;
    const name = o.name || o.parent.name;
    const { g, index } = coiled(unpack(o, SLIM[name]), name);
    bare[name] = g;
    geo[name] = outlined(g);
    far[name] = outlined(
      lighten(g, lighter[name], index),
      geo[name].attributes,
    );
  });
  map.anisotropy = 4;
  return { geo, far, bare, map };
}
// Three-band shading in a dark outline, which has the tier's colour from
// Uncommon up. Instanced meshes read the tier from their instance colour, single
// meshes from `tint`. In a blow (`heat`) the edges light up in it too.
export function itemMaterial(map) {
  const m = new T.MeshToonMaterial(
    map
      ? { map, gradientMap: steps }
      : { vertexColors: true, gradientMap: steps },
  );
  m.userData.safe = { value: new T.Vector4() };
  m.userData.tint = { value: new T.Color(0xffffff) };
  m.userData.heat = { value: 0 };
  m.userData.ink = { value: 0 }; // a width for the outline, for pictures
  m.alphaToCoverage = true; // for `worn`
  m.onBeforeCompile = (s) => {
    guarded(s, m.userData.safe);
    s.uniforms.tint = m.userData.tint;
    s.uniforms.heat = m.userData.heat;
    s.uniforms.ink = m.userData.ink;
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vTier;
        varying float vShell;
        uniform vec3 tint;
        uniform float ink;
        varying float vLit;
        attribute float lit;
        attribute vec3 shell;`,
      )
      .replace(
        "#include <color_vertex>",
        `#if defined( USE_COLOR )
          vColor = vec3( color );
        #elif defined( USE_INSTANCING_COLOR )
          vColor = vec3( 1.0 );
        #endif
        #ifdef USE_INSTANCING_COLOR
          vTier = instanceColor;
        #else
          vTier = tint;
        #endif`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vLit = lit;
        vShell = dot( shell, shell );
        if ( vShell > 0.5 ) {
          vec4 at = vec4( position, 1.0 );
          #ifdef USE_INSTANCING
            at = instanceMatrix * at;
          #endif
          transformed += shell * ( ink > 0.0 ? ink : clamp( -( modelViewMatrix * at ).z * ${INK.grows}, ${INK.least}, ${INK.most} ) );
        }`,
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        // A little behind itself, or it would show in every crease.
        if ( vShell > 0.5 ) {
          vec4 back = projectionMatrix * ( mvPosition - vec4( 0.0, 0.0, 0.035, 0.0 ) );
          gl_Position.z = back.z / back.w * gl_Position.w;
        }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vTier;
        varying float vShell;
        varying float vLit;
        uniform float heat;`,
      )
      .replace(
        "#include <opaque_fragment>",
        `float edge = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
        outgoingLight += diffuseColor.rgb * 0.16;
        outgoingLight += vTier * heat * (smoothstep(0.55, 0.85, edge) + 0.12);
        // Coils: white in the middle, their own colour at the edge.
        vec3 glow = vec3(${new T.Color(GLOW).toArray().map((v) => v.toFixed(4))});
        outgoingLight = mix(outgoingLight, mix(glow + 0.55, glow, smoothstep(0.05, 0.45, edge)) * (1.0 + heat * 0.6), vLit);
        if (vShell > 0.5) {
          float hue = max(vTier.r, max(vTier.g, vTier.b)) - min(vTier.r, min(vTier.g, vTier.b));
          outgoingLight = mix(vec3(0.008, 0.007, 0.018), vTier, max(smoothstep(0.2, 0.5, hue), min(1.0, heat)));
        }
        #include <opaque_fragment>`,
      );
    worn(s);
  };
  return m;
}
