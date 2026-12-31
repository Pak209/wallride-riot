// Small tools that town.js and wards.js draw with: Japanese lettering, and boxes
// and pictures set against the side of a house.
import * as T from "three";
import { FONT, paint } from "./paint.js";
export const JA =
  "'Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic','Noto Sans CJK JP','Noto Sans JP',Meiryo,sans-serif";
// Is there a font with Japanese on this computer? If not, two different signs
// come out as the same empty box, and the shops are written in English.
let known = null;
export function kana() {
  if (known !== null) return known;
  const pic = (s) => {
    const c = document.createElement("canvas");
    c.width = c.height = 24;
    const g = c.getContext("2d");
    g.font = "900 20px " + JA;
    g.fillText(s, 2, 20);
    return g.getImageData(0, 0, 24, 24).data.join();
  };
  try {
    known = pic("酒") !== pic("湯");
  } catch {
    known = false;
  }
  return known;
}
export const say = (ja, en) => (kana() ? ja : en);
export const fontOf = (px, weight = 900) =>
  kana() ? `${weight} ${px}px ${JA}` : `italic 900 ${px}px ${FONT}`;

// A side of a block seen from outside: where it starts, which way it runs.
export const FACE = {
  n: (b) => [b.x - b.hx, b.z + b.hz, 1, 0, 0, 1, b.hx * 2],
  s: (b) => [b.x + b.hx, b.z - b.hz, -1, 0, 0, -1, b.hx * 2],
  w: (b) => [b.x + b.hx, b.z + b.hz, 0, -1, 1, 0, b.hz * 2],
  e: (b) => [b.x - b.hx, b.z - b.hz, 0, 1, -1, 0, b.hz * 2],
};
export const spot = ([x, z, dx, dz, ox, oz], u, off) => [
  x + dx * u + ox * off,
  z + dz * u + oz * off,
];
// A box against a side: `u` along it, `off` metres out to its middle.
export const stick = (cubes, f, color, u, y, off, w, h, d) => {
  const [x, z] = spot(f, u, off);
  cubes.add(color, x, y, z, f[2] ? w : d, h, f[2] ? d : w);
};
export const sheet = (
  quads,
  f,
  u0,
  u1,
  y0,
  y1,
  off,
  uv = [0, 0, 1, 1],
  tint = 0xffffff,
  dim = 1,
) => {
  const a = spot(f, u0, off),
    b = spot(f, u1, off);
  quads.add(
    [a[0], y0, a[1]],
    [b[0], y0, b[1]],
    [b[0], y1, b[1]],
    [a[0], y1, a[1]],
    uv[0] + uv[2],
    uv[1] + uv[3],
    tint,
    dim,
    uv[0],
    uv[1],
  );
};
export const SHADE = { n: 0.9, s: 1, w: 0.95, e: 0.82 };
export const grey = (k) => new T.Color(k, k, k).getHex(T.LinearSRGBColorSpace);
// A colour, darker by `k`.
export const shade = (c, k) => new T.Color(c).multiplyScalar(k).getHex();
export const radial = (inner = 0.05) =>
  paint(
    64,
    64,
    (g) => {
      const k = g.createRadialGradient(32, 32, 32 * inner, 32, 32, 32);
      k.addColorStop(0, "#fff");
      k.addColorStop(0.35, "#6a6a6a");
      k.addColorStop(1, "#000");
      g.fillStyle = k;
      g.fillRect(0, 0, 64, 64);
    },
    false,
  );
