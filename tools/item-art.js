// The menu pictures of weapons and power-ups, drawn from the models the game
// has, in the same paint and outline. Runs in the page of tools/item-art.cjs.
import * as T from "three";
import { loadItems, itemMaterial } from "../src/effects/item-models.js";
// Degrees: turned about its own length, towards the lens, and in the picture.
const POSE = {
  BAT: [-15, 0, -42],
  STICK: [-90, 0, 42],
  KNUCKLES: [66, 18, 222],
  BOOMERANG: [0, 24, 180],
  SLINGSHOT: [-22, 6, 0],
  MEDKIT: [-24, 14, 0],
  ENERGY: [-14, 16, 0],
  TURBO: [32, 20, 6],
  SHIELD: [-18, 4, 0],
  RAGE: [-36, 16, 0],
};
const EDGE = 2.6; // pixels
window.drawItems = async (size, only, turns) => {
  const { geo, map } = await loadItems();
  while (!map.image?.width) await new Promise((r) => setTimeout(r, 20));
  const renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    }),
    scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 9),
    sun = new T.DirectionalLight(0xffffff, 2.3),
    small = document.createElement("canvas"),
    out = {};
  camera.position.z = 4;
  sun.position.set(-1, 2.2, 2);
  scene.add(sun, new T.HemisphereLight(0xffffff, 0xa8a4c8, 1.5));
  renderer.setSize(size * 3, size * 3);
  small.width = small.height = size;
  const ctx = small.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  for (const kind in POSE) {
    if (only && !only.includes(kind)) continue;
    const mesh = new T.Mesh(geo[kind], itemMaterial(map)),
      [y, x, z] = (turns?.[kind] || POSE[kind]).map((d) => (d * Math.PI) / 180),
      box = new T.Box3(),
      v = new T.Vector3(),
      p = geo[kind].attributes.position;
    mesh.rotation.set(x, y, z, "ZXY");
    mesh.updateMatrixWorld();
    for (let i = 0; i < p.count; i++)
      box.expandByPoint(
        v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld),
      );
    const mid = box.getCenter(new T.Vector3()),
      whole = box.getSize(new T.Vector3()),
      // The outline is as thick in every picture, so the camera comes as close
      // as that takes.
      half = Math.max(whole.x, whole.y) / 2 / 0.91;
    mesh.position.set(-mid.x / half, -mid.y / half, -mid.z / half);
    mesh.scale.setScalar(1 / half);
    mesh.material.userData.ink.value = 0.022 * half;
    scene.add(mesh);
    renderer.render(scene, camera);
    scene.remove(mesh);
    ctx.clearRect(0, 0, size, size);
    // A light edge like a sticker's: the bag is as dark as the outline.
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 2 * Math.PI;
      ctx.drawImage(
        renderer.domElement,
        Math.cos(a) * EDGE,
        Math.sin(a) * EDGE,
        size,
        size,
      );
    }
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = "#dfe6ff";
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(renderer.domElement, 0, 0, size, size);
    out[kind.toLowerCase()] = small.toDataURL("image/webp", 0.9);
  }
  return out;
};
