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
import { WING } from "../animation/hands.js";
import { max, sin, cos, smooth } from "../core/math.js";

const V = new T.Vector3();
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
function lighten(full, code) {
  const raw = Uint8Array.from(atob(code), (c) => c.charCodeAt(0)),
    g = new T.BufferGeometry();
  for (const k in full.attributes) g.setAttribute(k, full.attributes[k]);
  g.setIndex(new T.BufferAttribute(new Uint16Array(raw.buffer), 1));
  return g;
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
    far = {};
  let map = null;
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    map = o.material.map;
    const name = o.name || o.parent.name;
    geo[name] = unpack(o, SLIM[name]);
    far[name] = lighten(geo[name], lighter[name]);
  });
  map.anisotropy = 4;
  return { geo, far, map };
}
// Three-band shading with a rim in the tier's colour. Instanced meshes read the
// tier from their instance colour, single meshes from `tint`.
export function itemMaterial(map) {
  const m = new T.MeshToonMaterial(
    map
      ? { map, gradientMap: steps }
      : { vertexColors: true, gradientMap: steps },
  );
  m.userData.safe = { value: new T.Vector4() };
  m.userData.tint = { value: new T.Color(0xffffff) };
  m.userData.heat = { value: 0 };
  m.alphaToCoverage = true; // for `worn`
  m.onBeforeCompile = (s) => {
    guarded(s, m.userData.safe);
    s.uniforms.tint = m.userData.tint;
    s.uniforms.heat = m.userData.heat;
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vTier;\nuniform vec3 tint;",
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
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vTier;\nuniform float heat;",
      )
      .replace(
        "#include <opaque_fragment>",
        `float edge = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
        outgoingLight += diffuseColor.rgb * 0.16;
        outgoingLight += vTier * (smoothstep(0.55, 0.85, edge) * (0.75 + heat) + heat * 0.12);
        #include <opaque_fragment>`,
      );
    worn(s);
  };
  return m;
}
