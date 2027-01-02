// The things worn on head, face and back, drawn like the item pictures: thick dark
// outlines and three steps of light. Runs in the page of tools/gear-art.cjs.
import * as T from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { build, GEAR } from "../src/characters/gear.js";
const OWN = 0xffbb19,
  WHO = 1; // whose size they are drawn in
const bones = {
  bones: [
    { name: "Head" },
    { name: "Spine" },
    { name: "LeftFoot" },
    { name: "RightFoot" },
  ],
};
const steps = new T.DataTexture(
  new Uint8Array([95, 95, 175, 235, 255, 255]),
  6,
  1,
  T.RedFormat,
);
steps.magFilter = steps.minFilter = T.NearestFilter;
steps.needsUpdate = true;
// A shell a little larger than the shape, seen from inside, is its outline.
function hull(geometry, w) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", geometry.attributes.position.clone());
  g.setIndex(geometry.index.clone());
  const m = mergeVertices(g, 1e-4);
  m.computeVertexNormals();
  const p = m.attributes.position,
    n = m.attributes.normal;
  for (let i = 0; i < p.count; i++)
    p.setXYZ(
      i,
      p.getX(i) + n.getX(i) * w,
      p.getY(i) + n.getY(i) * w,
      p.getZ(i) + n.getZ(i) * w,
    );
  return m;
}
// Degrees round and up from where each is looked at.
const SIDE = { head: [32, 12], face: [28, 8], back: [205, 12], mod: [128, 16] };
window.drawGear = (w, h) => {
  const renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    }),
    sun = new T.DirectionalLight(0xffffff, 2.6),
    sky = new T.HemisphereLight(0xffffff, 0x8890b0, 1.5),
    camera = new T.OrthographicCamera(),
    out = {};
  renderer.setSize(w * 2, h * 2);
  const small = document.createElement("canvas");
  small.width = w;
  small.height = h;
  const ctx = small.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  for (const kind in GEAR)
    for (const id in GEAR[kind]) {
      const geo = build(
          WHO,
          Object.keys(GEAR).map((k) => (k === kind ? id : "")),
          OWN,
          1,
          bones,
        ),
        scene = new T.Scene();
      geo.computeBoundingSphere();
      const { center, radius } = geo.boundingSphere,
        [turn, up] = SIDE[kind].map((d) => (d * Math.PI) / 180);
      scene.add(
        sun,
        sky,
        new T.Mesh(
          geo,
          new T.MeshToonMaterial({
            vertexColors: true,
            gradientMap: steps,
            side: T.DoubleSide,
          }),
        ),
        new T.Mesh(
          hull(geo, radius * 0.022),
          new T.MeshBasicMaterial({ color: 0x0a1022, side: T.BackSide }),
        ),
      );
      camera.position
        .set(
          Math.sin(turn) * Math.cos(up),
          Math.sin(up),
          Math.cos(turn) * Math.cos(up),
        )
        .multiplyScalar(3)
        .add(center);
      camera.lookAt(center);
      camera.updateMatrixWorld();
      sun.position.set(1, 2.5, 1).applyQuaternion(camera.quaternion);
      // As large as the picture allows.
      const p = geo.attributes.position,
        v = new T.Vector3(),
        box = new T.Box2().makeEmpty();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(camera.matrixWorldInverse);
        box.expandByPoint(new T.Vector2(v.x, v.y));
      }
      const mid = box.getCenter(new T.Vector2()),
        size = box.getSize(new T.Vector2()),
        half = (Math.max(size.y, (size.x * h) / w) / 2) * 1.14;
      Object.assign(camera, {
        left: mid.x - (half * w) / h,
        right: mid.x + (half * w) / h,
        top: mid.y + half,
        bottom: mid.y - half,
        near: 0.1,
        far: 9,
      });
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(renderer.domElement, 0, 0, w, h);
      out[kind + "-" + id] = small.toDataURL("image/webp", 0.82);
    }
  // Paint has no shape of its own: a stroke with three claws at each end.
  ctx.clearRect(0, 0, w, h);
  ctx.translate(w / 2, h / 2);
  ctx.scale(w / 264, w / 264);
  const stroke = new Path2D(
    "M-60-20Q0-36 60-20L112-30 92-12 118-6 92 6 108 20 60 20Q0 2-60 20L-108 20-92 6-118-6-92-12-112-30Z",
  );
  ctx.lineJoin = "round";
  ctx.lineWidth = 12;
  ctx.strokeStyle = "#0a1022";
  ctx.stroke(stroke);
  ctx.fillStyle = "#ffbb19";
  ctx.fill(stroke);
  out["face-stripe"] = small.toDataURL("image/webp", 0.82);
  renderer.dispose();
  return out;
};
