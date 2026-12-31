// The people of Kagari Ward, as models. One instanced mesh for each look; who
// stands where, and what every limb does, is one small texture of turns and
// joints that is written anew each frame.
//
// Each point of a body hangs on one joint, between two bones that meet there, and
// turns about it by a blend of their turns. So limbs keep their girth and nothing
// needs matrices. tools/pack-townsfolk.mjs works out the joints.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { steps } from "../characters/steps.js";
import { LOOKS } from "./townsfolk-looks.js";
import { worn } from "./veil.js";

// Hips, chest, head, then each arm (upper, fore) and leg (thigh, shin, foot).
const UP = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 8, 0, 10, 11],
  BONES = UP.length,
  TALL = 1.8; // of every model as packed
export const NAMES = Object.keys(LOOKS);
// The packed models. The game puts them here, so that the town can be built
// without them, as the headless tests do; then its streets are empty.
export const pack = { data: null };

function paint(map, poses, joints, cloth) {
  const m = new T.MeshToonMaterial({ map, gradientMap: steps });
  m.alphaToCoverage = true; // for `worn`
  m.onBeforeCompile = (s) => {
    s.uniforms.poses = { value: poses };
    s.uniforms.joints = { value: joints };
    s.uniforms.cloth = { value: new T.Vector3(...cloth) };
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        uniform highp sampler2D poses;
        uniform vec3 joints[${BONES}];
        attribute float _bone, _hold;
        attribute vec3 coat;
        varying vec3 vCoat;
        const int UP[${BONES}] = int[${BONES}](${UP.map((u) => Math.max(0, u))});
        vec4 texel(int i) { return texelFetch(poses, ivec2(i, gl_InstanceID), 0); }
        vec3 turned(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        /* glsl */ `#include <beginnormal_vertex>
        int bone = int(_bone + 0.5);
        vec4 q1 = texel(bone * 2), q0 = texel(UP[bone] * 2);
        if (dot(q0, q1) < 0.0) q0 = -q0;
        vec4 q = normalize(mix(q0, q1, _hold));
        objectNormal = turned(q, objectNormal);
        vCoat = coat;`,
      )
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `vec3 way = position - joints[bone];
        // A shoulder that keeps all of its girth stands up square when the arm
        // comes down from the T-pose: there the plain blend, which sinks in, is
        // mostly the better one, and at the hip a little.
        float loose = bone == 3 || bone == 5 ? 0.75 : bone == 7 || bone == 10 ? 0.35 : 0.0;
        vec3 transformed = mix(turned(q, way),
          mix(turned(q0, way), turned(q1, way), _hold), loose) + texel(bone * 2 + 1).xyz;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vCoat;\nuniform vec3 cloth;",
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `#include <map_fragment>
        {
          vec3 c = sqrt(diffuseColor.rgb);
          float top = max(c.r, max(c.g, c.b)), span = top - min(c.r, min(c.g, c.b)),
            h = span < 0.001 ? 0.0 : top == c.r ? (c.g - c.b) / span
              : top == c.g ? 2.0 + (c.b - c.r) / span : 4.0 + (c.r - c.g) / span,
            off = abs(fract(h / 6.0 - cloth.x + 0.5) - 0.5),
            much = smoothstep(cloth.y * 1.3, cloth.y, off) *
              smoothstep(0.12, 0.3, span / max(top, 0.001));
          // As bright as it was painted, in this person's own colour.
          float was = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          diffuseColor.rgb = mix(diffuseColor.rgb, vCoat * min(1.7, was / cloth.z), much);
        }`,
      )
      .replace(
        "#include <opaque_fragment>",
        /* glsl */ `float edge = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
        outgoingLight += vec3(0.75, 0.7, 1.0) * smoothstep(0.62, 0.82, edge) * 0.22;
        #include <opaque_fragment>`,
      );
    worn(s);
  };
  return m;
}

const q = new T.Quaternion(),
  e = new T.Euler(),
  v = new T.Vector3();
// A crowd of one look. `who` are the people: { coat }.
class Crowd {
  constructor(mesh, look, who) {
    const { joints, wrist, bright } = mesh.userData,
      n = who.length;
    this.who = who;
    this.rest = joints.map((p) => new T.Vector3(...p));
    this.wrist = new T.Vector3(wrist, ...joints[4].slice(1));
    this.arm = this.rest[3].y;
    this.legs = this.rest[7].y - this.rest[9].y;
    this.size = look.tall / TALL;
    this.data = new Float32Array(BONES * 8 * n);
    this.poses = new T.DataTexture(
      this.data,
      BONES * 2,
      n,
      T.RGBAFormat,
      T.FloatType,
    );
    this.turn = joints.map(() => new T.Quaternion());
    this.at = joints.map(() => new T.Vector3());
    // Packing squeezed the places into whole numbers; undo that.
    const geo = mesh.geometry.clone(),
      packed = geo.attributes.position,
      place = new Float32Array(packed.count * 3);
    for (let i = 0; i < packed.count; i++)
      v.fromBufferAttribute(packed, i)
        .applyMatrix4(mesh.matrixWorld)
        .toArray(place, i * 3);
    geo.setAttribute("position", new T.BufferAttribute(place, 3));
    this.coat = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    geo.setAttribute("coat", this.coat);
    if (mesh.material.map) mesh.material.map.anisotropy = 4;
    this.mesh = new T.InstancedMesh(
      geo,
      paint(mesh.material.map, this.poses, this.rest, [...look.cloth, bright]),
      n,
    );
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.colors = who.map((p) => new T.Color(p.coat));
  }
  begin() {
    this.mesh.count = 0;
  }
  // One person, at `root`. `p`: { step, swing, up, wave, hold, look, idle }.
  // Gives back where the right hand is, in the body's own space.
  add(k, root, p) {
    const i = this.mesh.count++,
      { turn, at, rest, data } = this,
      s = Math.sin(p.step),
      set = (b, x, y, z, order = "XYZ") =>
        turn[b].setFromEuler(e.set(x, y, z, order));
    const stride = p.swing,
      // The hips sink as the legs part, so that shoes stay on the ground.
      sink = this.legs * (1 - Math.cos(stride * Math.abs(s) * 0.85));
    set(0, 0, s * stride * 0.16, p.idle * 0.02);
    set(1, 0.03 + stride * 0.08, -s * stride * 0.3, -p.idle * 0.025);
    set(2, -0.02 + p.nod, p.look + s * stride * 0.14, 0);
    // From the T-pose the arms come down, then swing.
    const down = 1.32 - p.up * 0.5,
      arm = (b, side, swing, bend, wave) => {
        turn[b].setFromEuler(
          e.set(swing, 0, -side * (down - wave * 0.95), "XYZ"),
        );
        turn[b + 1].setFromEuler(e.set(0, -side * bend, side * wave * 1.75));
      };
    arm(3, 1, s * stride * 0.9 - p.up * 1.5, 0.22 + stride * 0.3 + p.up, 0);
    if (p.hold) arm(5, -1, -0.35, 1.9, 0);
    else
      arm(
        5,
        -1,
        -s * stride * 0.9 - p.up * 1.5,
        0.22 + stride * 0.3 + p.up,
        p.wave,
      );
    for (const [b, side] of [
      [7, 1],
      [10, -1],
    ]) {
      // Forward is a turn below zero. The knee gives while the leg comes forward.
      const go = side * s,
        ahead = side * Math.cos(p.step),
        lift = Math.max(0, -ahead) * stride;
      set(b, go * stride - lift * 0.5, 0, 0);
      set(b + 1, 0.05 + lift * 1.9, 0, 0);
      set(b + 2, -go * stride * 0.45 - 0.05 - lift * 0.7, 0, 0);
    }
    for (let b = 0; b < BONES; b++) {
      const u = UP[b];
      if (u < 0) at[b].copy(rest[b]).setY(rest[b].y - sink);
      else {
        at[b].subVectors(rest[b], rest[u]).applyQuaternion(turn[u]).add(at[u]);
        turn[b].premultiply(turn[u]);
      }
      const o = (i * BONES + b) * 8;
      turn[b].toArray(data, o);
      at[b].toArray(data, o + 4);
    }
    this.mesh.setMatrixAt(i, root);
    this.colors[k].toArray(this.coat.array, i * 3);
    return v
      .copy(this.wrist)
      .sub(rest[4])
      .setX(-(this.wrist.x + 0.07 - rest[4].x))
      .applyQuaternion(turn[6])
      .add(at[6]);
  }
  end() {
    if (!this.mesh.count) return;
    this.poses.needsUpdate = true;
    this.coat.needsUpdate = true;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
// `list`: everyone, each with a `look` and a `coat`.
export async function loadTownsfolk(list) {
  const { data } = pack;
  if (!data) return null;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
    gltf = await loader.parseAsync(
      data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
      "",
    ),
    crowds = {};
  gltf.scene.updateMatrixWorld(true);
  for (const name of NAMES) {
    const who = list.filter((p) => p.look === name),
      mesh = gltf.scene.getObjectByName(name);
    if (!mesh) throw new Error("No townsperson " + name);
    if (!who.length) continue;
    who.forEach((p, k) => (p.k = k));
    crowds[name] = new Crowd(mesh, LOOKS[name], who);
  }
  return crowds;
}
