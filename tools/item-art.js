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
window.drawItems = async (size, only, turns, ink = false) => {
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
    if (ink) finish(ctx, renderer, scene, camera, mesh, size);
    else sticker(ctx, renderer.domElement, size);
    scene.remove(mesh);
    out[kind.toLowerCase()] = small.toDataURL("image/webp", 0.9);
  }
  return out;
};
// A light edge like a sticker's: the bag is as dark as the outline.
function sticker(ctx, from, size) {
  ctx.clearRect(0, 0, size, size);
  ctx.globalCompositeOperation = "source-over";
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 2 * Math.PI;
    ctx.drawImage(from, Math.cos(a) * EDGE, Math.sin(a) * EDGE, size, size);
  }
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#dfe6ff";
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = "source-over";
  ctx.drawImage(from, 0, 0, size, size);
}
// As the drawn pictures have it: an inked edge, gloss in hard streaks, hatching in
// the shade, light that spills from the coils, and a star where it is brightest.
function finish(ctx, renderer, scene, camera, mesh, size) {
  const big = size * 3,
    sheet = () => {
      const c = document.createElement("canvas");
      c.width = c.height = big;
      return c.getContext("2d", { willReadFrequently: true });
    },
    take = () => {
      const g = sheet();
      g.drawImage(renderer.domElement, 0, 0, big, big);
      return g;
    },
    plain = take(),
    had = mesh.material,
    lights = scene.children.filter((o) => o.isLight);
  // The model alone, without its outline, as a mirror and as a shape in the light.
  const index = mesh.geometry.index.array,
    shell = mesh.geometry.attributes.shell,
    bare = new T.BufferGeometry(),
    of = mesh.geometry,
    flat = [];
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i];
    if (!shell || Math.hypot(shell.getX(a), shell.getY(a), shell.getZ(a)) < 0.5)
      flat.push(index[i], index[i + 1], index[i + 2]);
  }
  bare.setAttribute("position", of.attributes.position);
  bare.setAttribute("normal", of.attributes.normal);
  bare.setIndex(flat);
  const pass = (material) => {
    mesh.geometry = bare;
    mesh.material = material;
    renderer.render(scene, camera);
    mesh.geometry = of;
    mesh.material = had;
    return take().getImageData(0, 0, big, big).data;
  };
  for (const l of lights) l.visible = false;
  const key = new T.DirectionalLight(0xffffff, 3),
    side = new T.DirectionalLight(0xffffff, 2);
  key.position.set(-1.1, 1.7, 2.2);
  side.position.set(2.4, 0.2, 0.9);
  scene.add(key, side);
  const gloss = pass(
    new T.MeshPhongMaterial({ color: 0, specular: 0xffffff, shininess: 34 }),
  );
  side.visible = false;
  const lit = pass(new T.MeshLambertMaterial({ color: 0xffffff }));
  scene.remove(key, side);
  for (const l of lights) l.visible = true;
  const all = plain.getImageData(0, 0, big, big),
    d = all.data,
    glow = sheet(),
    spill = glow.createImageData(big, big);
  let star = [0, 0, 0];
  for (let y = 0; y < big; y++)
    for (let x = 0; x < big; x++) {
      const i = (y * big + x) * 4;
      if (d[i + 3] < 128) continue;
      const [r, g, b] = [d[i], d[i + 1], d[i + 2]],
        coil = g > 190 && b > 200 && r < 175 && b - r > 70,
        dark = Math.max(r, g, b) < 46;
      if (coil) {
        spill.data.set([40, 225, 255, 255], i);
        continue;
      }
      if (!lit[i + 3]) continue;
      const light = lit[i] / 255,
        shine = gloss[i] / 255;
      // More between light and shade, and the paint stays clean.
      let k = light > 0.62 ? 1.1 : light > 0.34 ? 0.98 : 0.72;
      if (light < 0.34 && !dark && (x + y * 1.6) % 17 < 5) k *= 0.62;
      for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, d[i + c] * k);
      const s = shine > 0.62 ? 0.82 : shine > 0.42 ? 0.3 : 0;
      for (let c = 0; c < 3; c++)
        d[i + c] += (255 - d[i + c]) * s * (dark ? 0.35 : 1);
      // Not at the rim, where the star would be cut off.
      const rim = Math.min(x, y, big - x);
      if (shine > star[2] && rim > 54 && y < big * 0.7) star = [x, y, shine];
    }
  plain.putImageData(all, 0, 0);
  glow.putImageData(spill, 0, 0);
  ctx.clearRect(0, 0, size, size);
  // The edge: what there is, a little wider and as dark as ink.
  const edge = sheet();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 2 * Math.PI;
    edge.drawImage(plain.canvas, Math.cos(a) * 5, Math.sin(a) * 5);
  }
  edge.globalCompositeOperation = "source-in";
  edge.fillStyle = "#0a0f22";
  edge.fillRect(0, 0, big, big);
  ctx.drawImage(edge.canvas, 0, 0, size, size);
  ctx.drawImage(plain.canvas, 0, 0, size, size);
  ctx.globalCompositeOperation = "lighter";
  for (const [blur, much] of [
    [9, 0.55],
    [3, 0.5],
  ]) {
    ctx.filter = `blur(${blur}px)`;
    ctx.globalAlpha = much;
    ctx.drawImage(glow.canvas, 0, 0, size, size);
  }
  ctx.filter = "none";
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#fff";
  for (const [x, y, r] of [
    [star[0] / 3, star[1] / 3, 15],
    [star[0] / 3 + 17, star[1] / 3 + 15, 7],
  ]) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * Math.PI,
        q = i % 2 ? r * 0.16 : r;
      ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    ctx.fill();
  }
}
