// Plain stand-in visuals for the gameplay terrain in core/world.js. Codex can
// replace this file freely as long as shapes stay aligned with that data.
import * as T from "three";
import { boxes, rails } from "../core/world.js";
const INK = 0x19182c,
  CREAM = 0xffefcc,
  GOLD = 0xffbb19,
  RED = 0xe84222,
  CLAY = 0xb9583c;
function stripes() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#1f2a4d";
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#ffbb19";
  // Forward chevrons mark surfaces made for riding.
  for (let x = -40; x < 560; x += 128) {
    g.beginPath();
    g.moveTo(x, 60);
    g.lineTo(x + 44, 60);
    g.lineTo(x + 90, 128);
    g.lineTo(x + 44, 196);
    g.lineTo(x, 196);
    g.lineTo(x + 46, 128);
    g.fill();
  }
  g.fillStyle = "#ffefcc";
  g.fillRect(0, 0, 512, 14);
  g.fillRect(0, 242, 512, 14);
  const t = new T.CanvasTexture(c);
  t.wrapS = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
export function buildTerrain(scene) {
  const cube = new T.BoxGeometry(),
    std = (color) => new T.MeshStandardMaterial({ color });
  const ink = [],
    trim = [],
    deck = [],
    m = new T.Matrix4(),
    q = new T.Quaternion(),
    up = new T.Vector3(0, 0, 1);
  const put = (list, x, y, z, w, h, d, rot) =>
    list.push(
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        rot ? rot.clone() : new T.Quaternion(),
        new T.Vector3(w, h, d),
      ),
    );
  const face = stripes();
  for (const b of boxes) {
    const slab = b.kind === "slab";
    put(slab ? ink : deck, b.x, b.top / 2, b.z, b.hx * 2, b.top, b.hz * 2);
    put(trim, b.x, b.top - 0.06, b.z, b.hx * 2 + 0.12, 0.14, b.hz * 2 + 0.12);
    for (const s of [-1, 1]) {
      const long = max(b.hx, b.hz) * 2,
        map = face.clone();
      map.repeat.set(long / 6, 1);
      const p = new T.Mesh(
        new T.PlaneGeometry(long - 0.2, b.top - 0.5),
        new T.MeshBasicMaterial({ map }),
      );
      if (b.hz > b.hx)
        (p.position.set(b.x + s * (b.hx + 0.01), b.top / 2, b.z),
          (p.rotation.y = (s * Math.PI) / 2));
      else
        (p.position.set(b.x, b.top / 2, b.z + s * (b.hz + 0.01)),
          (p.rotation.y = s > 0 ? 0 : Math.PI));
      scene.add(p);
    }
  }
  const d = new T.Vector3();
  for (const r of rails) {
    if (r.kind === "street") continue; // drawn by art.js
    d.set(r.dx, r.dy, r.dz);
    q.setFromUnitVectors(up, d);
    const x = (r.ax + r.bx) / 2,
      y = (r.ay + r.by) / 2,
      z = (r.az + r.bz) / 2;
    put(trim, x, y - 0.02, z, 0.2, 0.1, r.len, q);
    if (r.kind === "line") {
      put(ink, x, y - 0.12, z, 0.12, 0.14, r.len, q);
      for (const k of [0.3, 0.7]) {
        const h = r.ay + r.dy * r.len * k;
        put(
          ink,
          r.ax + r.dx * r.len * k,
          h / 2 - 0.1,
          r.az + r.dz * r.len * k,
          0.16,
          h - 0.2,
          0.16,
        );
      }
    }
  }
  for (const [list, mat] of [
    [ink, std(INK)],
    [trim, std(GOLD)],
    [deck, std(CLAY)],
  ]) {
    const i = new T.InstancedMesh(cube, mat, list.length);
    list.forEach((x, k) => i.setMatrixAt(k, x));
    i.computeBoundingSphere();
    scene.add(i);
  }
}
const max = Math.max;
