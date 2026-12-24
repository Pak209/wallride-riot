// Bakes each joint's many small meshes into one vertex-coloured mesh, which
// cuts draw calls without touching the skater definitions in art.js.
import * as T from "three";
import { worn } from "../effects/veil.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const shared = new T.MeshStandardMaterial({
  vertexColors: true,
  alphaToCoverage: true, // for `worn`
});
shared.onBeforeCompile = (s) => worn(s);
export function mergeJoints(root) {
  const joints = [];
  root.traverse((o) => o.isGroup && joints.push(o));
  for (const j of joints) {
    const parts = j.children.filter(
      (m) => m.isMesh && m.material.isMeshStandardMaterial,
    );
    if (parts.length < 2) continue;
    const geos = parts.map((m) => {
      m.updateMatrix();
      const g = (
        m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      ).applyMatrix4(m.matrix);
      const n = g.attributes.position.count,
        c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) m.material.color.toArray(c, i * 3);
      g.setAttribute("color", new T.BufferAttribute(c, 3));
      return g;
    });
    j.remove(...parts);
    j.add(new T.Mesh(mergeGeometries(geos), shared));
  }
}
