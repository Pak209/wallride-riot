// Works out what the shop's colours and accessories need to know about the four
// skaters, offline, from their models:
//   models/parts-NAME.webp  which texels of the skater's picture are hair (red,
//                           upper half of the body), the skates (red, lower half),
//                           the top (green) and the trousers (blue). Skin, eyes,
//                           belts, knee pads, prints and stripes are none of them
//   models/looks.json       how bright each of those is, how far the head goes
//                           from its middle in every direction, with hair and
//                           without, and where the back is
// Not needed for normal builds; run it again whenever a skater's GLB has changed.
//   node tools/pack-looks.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import * as T from "three";
import { load, NAMES } from "../test/rigs.js";
import {
  AZ,
  EL,
  LOW,
  AROUND,
  ROWS,
  FOOT,
  STEP,
  AXIS,
  SLICE,
  CHEST,
  STRAP,
} from "../src/characters/fit-grid.js";
import { BODIES } from "./bodies.mjs";
const require = createRequire(import.meta.url),
  { chromium } = require("playwright"),
  launch = require("../test/browser.cjs"),
  at = (f) => new URL("../models/" + f, import.meta.url),
  SIZE = 512, // texels of a mask; it is worked out at twice that
  { abs, min, max, round, hypot, sqrt, atan2, asin, PI } = Math,
  clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  ramp = (x, a, b) => clamp((x - a) / (b - a));

// What a texel is: [hair or skates, top, trousers], 0 to 1 each. It is given the
// place on the body as in bodies.mjs (x to its left, y up, z to its front) and the
// colour: red, green, blue, hue in degrees, saturation and value; and how much the
// bone of the head holds of it.
const near = (h, to, by) =>
  1 - ramp(abs(((h - to + 540) % 360) - 180), by, by * 1.6);
const PARTS_OF = {
  kiri: (x, y, z, r, g, b, h, s, v) => {
    const gold = near(h, 44, 11) * ramp(s, 0.25, 0.4) * ramp(v, 0.16, 0.3);
    if (y < 0.36) return [gold, 0, 0];
    if (y > 1.36 && abs(x) < 0.2) {
      const red = ramp(r / (g + 1), 1.55, 1.9) * (1 - ramp(r, 135, 170)),
        brow = z > 0.055 && y > 1.6 && y < 1.66 && abs(x) < 0.07 && red < 1;
      if (red > 0 && !brow && y > 1.4) return [red, 0, 0];
    }
    if (y > 1 && gold > 0) return [0, gold, 0];
    // The waistband goes on inside the jacket, whose hem is as black.
    if (y > 0.74 && y < 1.12 && (y < 0.99 || hypot(x / 0.165, z / 0.145) < 1))
      return [
        0,
        0,
        (1 - ramp(v, 0.3, 0.45)) * (1 - ramp(s, 0.5, 0.7) * ramp(v, 0.2, 0.3)),
      ];
    return [0, 0, 0];
  },
  bo: (x, y, z, r, g, b, h, s, v, head) => {
    const pink = near(h, 325, 18) * ramp(s, 0.5, 0.65) * ramp(v, 0.16, 0.3);
    if (y < 0.385) return [pink, 0, 0];
    if (head > 0.5) {
      // The cut, not the beard: above the ears and behind the face.
      const dark = 1 - ramp(v, 0.3, 0.5),
        up = y > 1.705 || (z < 0.045 && y > 1.6 + 0.09 * ramp(z, -0.03, -0.01));
      if (up && pink < 0.1) return [dark, 0, 0];
      if (pink < 0.1) return [0, 0, 0];
    }
    if (y > 1 && pink > 0) return [0, pink, 0];
    if (y < 1.03 && y > 0.385) {
      const pad = z > 0.055 && abs(y - 0.61) < 0.095;
      return [
        0,
        0,
        pad
          ? 0
          : (1 - ramp(v, 0.34, 0.5)) *
            (1 - ramp(s, 0.5, 0.7) * ramp(v, 0.2, 0.3)),
      ];
    }
    return [0, 0, 0];
  },
  juno: (x, y, z, r, g, b, h, s, v) => {
    const blue = near(h, 195, 16) * ramp(s, 0.45, 0.6) * ramp(v, 0.2, 0.35);
    if (y < 0.36) return [blue, 0, 0];
    if (y > 1.55 && abs(x) < 0.14) {
      const navy = ramp(b - max(r, g), 2, 8) * (1 - ramp(v, 0.34, 0.5));
      if (navy > 0) return [navy, 0, 0];
      if (y > 1.585) return [0, 0, 0];
    }
    if (y > (hypot(x / 0.155, z / 0.125) < 1 ? 1.17 : 1.12) && blue > 0)
      return [0, blue, 0];
    if (y < 1.17 && y > 0.3) {
      const pad = z > 0.02 && abs(y - 0.66) < 0.09;
      return [0, 0, pad ? 0 : (1 - ramp(v, 0.3, 0.45)) * (1 - blue)];
    }
    return [0, 0, 0];
  },
  vale: (x, y, z, r, g, b, h, s, v) => {
    const violet = near(h, 274, 20) * ramp(s, 0.45, 0.6) * ramp(v, 0.14, 0.25);
    if (y < 0.33) return [violet, 0, 0];
    if (y > 1.53 && abs(x) < 0.13) {
      const white = (1 - ramp(s, 0.14, 0.24)) * ramp(v, 0.3, 0.45),
        // The fringe lies before the right eye.
        eye =
          z > 0.03 &&
          y > 1.585 &&
          y < 1.665 &&
          x < 0.07 &&
          (x > 0.012 || (z < 0.058 && abs(x + 0.035) < 0.024));
      if (violet < 0.2 && y > 1.56) return [eye ? 0 : white, 0, 0];
    }
    if (y > 1.0 && y < 1.53 && abs(x) < 0.26) {
      // The jacket, not the shirt that shows between its two sides.
      const shirt = z > 0.03 && abs(x) < 0.062 + 0.02 * ramp(y, 1.1, 1.4);
      if (!shirt)
        return [
          0,
          (1 - ramp(v, 0.22, 0.34)) *
            (1 - ramp(s, 0.35, 0.5) * ramp(v, 0.1, 0.2)),
          0,
        ];
    }
    if (y < 1.07) return [0, 0, violet];
    return [0, 0, 0];
  },
};

const browser = await launch(chromium),
  page = await browser.newPage();
// A picture's pixels, and pixels as a picture: a browser has the codecs.
const pixels = (bytes) =>
  page
    .evaluate(
      async (url) => {
        const i = new Image();
        i.src = url;
        await i.decode();
        const c = new OffscreenCanvas(i.width, i.height).getContext("2d");
        c.drawImage(i, 0, 0);
        const d = c.getImageData(0, 0, i.width, i.height).data;
        let s = "";
        for (let k = 0; k < d.length; k += 32768)
          s += String.fromCharCode(...d.subarray(k, k + 32768));
        return [i.width, i.height, btoa(s)];
      },
      "data:image/webp;base64," + bytes.toString("base64"),
    )
    .then(([w, h, s]) => ({ w, h, d: Buffer.from(s, "base64") }));
const picture = (size, d) =>
  page
    .evaluate(
      ([n, s]) => {
        const c = document.createElement("canvas");
        c.width = c.height = n;
        const q = c.getContext("2d"),
          i = q.createImageData(n, n);
        i.data.set(Uint8Array.from(atob(s), (x) => x.charCodeAt(0)));
        q.putImageData(i, 0, 0);
        return c.toDataURL("image/webp", 1).split(",")[1];
      },
      [size, Buffer.from(d).toString("base64")],
    )
    .then((s) => Buffer.from(s, "base64"));
function hsv(r, g, b) {
  const v = max(r, g, b),
    d = v - min(r, g, b),
    h = !d
      ? 0
      : v === r
        ? ((g - b) / d + 6) % 6
        : v === g
          ? (b - r) / d + 2
          : (r - g) / d + 4;
  return [h * 60, v ? d / v : 0, v / 255];
}
const light = (c) => {
  const f = (x) => (
    (x /= 255),
    x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  );
  return 0.3 * f(c[0]) + 0.59 * f(c[1]) + 0.11 * f(c[2]);
};

// What the maps are like is in src/characters/fit-grid.js.
const out = {};
for (const name of NAMES) {
  const body = BODIES[name],
    f = body.front,
    model = await load(name);
  let mesh;
  model.traverse((o) => o.isSkinnedMesh && (mesh = o));
  const g = mesh.geometry,
    n = g.attributes.position.count,
    P = new Float32Array(n * 3),
    v = new T.Vector3(),
    uv = g.attributes.uv,
    I = g.index.array,
    glb = readFileSync(at(name + ".glb")),
    size = glb.readUInt32LE(12),
    json = JSON.parse(glb.subarray(20, 20 + size)),
    view = json.bufferViews[json.images[0].bufferView],
    from = 28 + size + (view.byteOffset || 0),
    pic = await pixels(glb.subarray(from, from + view.byteLength));
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(
      mesh.bindMatrix,
    );
    v.set(v.x * f, v.y, v.z * f).toArray(P, i * 3);
  }
  const bones = mesh.skeleton.bones.map((b) => b.name),
    { skinIndex: J, skinWeight: W } = g.attributes,
    held = (i, test) => {
      let s = 0;
      for (let k = 0; k < 4; k++)
        if (test.test(bones[J.getComponent(i, k)])) s += W.getComponent(i, k);
      return s;
    };
  // ---- the mask
  const N = SIZE * 2,
    sum = new Float32Array(N * N * 3),
    seen = new Uint8Array(N * N),
    lumas = [[], [], [], []],
    cheeks = [],
    texel = (x, y) => {
      const i =
        (min(pic.h - 1, (y * pic.h) | 0) * pic.w +
          min(pic.w - 1, (x * pic.w) | 0)) *
        4;
      return [pic.d[i], pic.d[i + 1], pic.d[i + 2]];
    },
    part = PARTS_OF[name],
    judge = (x, y, z, c, head) => part(x, y, z, ...c, ...hsv(...c), head),
    onHead = Float32Array.from({ length: n }, (_, i) => held(i, /^head/i));
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]],
      q = [a, b, c].map((i) => [uv.getX(i) * N, uv.getY(i) * N]),
      area =
        (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) -
        (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]);
    if (!area) continue;
    const lo = [0, 1].map((k) =>
        max(0, Math.floor(min(q[0][k], q[1][k], q[2][k]) - 0.5)),
      ),
      hi = [0, 1].map((k) =>
        min(N - 1, Math.ceil(max(q[0][k], q[1][k], q[2][k]))),
      );
    for (let y = lo[1]; y <= hi[1]; y++)
      for (let x = lo[0]; x <= hi[0]; x++) {
        const px = x + 0.5,
          py = y + 0.5,
          v1 =
            ((px - q[0][0]) * (q[2][1] - q[0][1]) -
              (q[2][0] - q[0][0]) * (py - q[0][1])) /
            area,
          v2 =
            ((q[1][0] - q[0][0]) * (py - q[0][1]) -
              (px - q[0][0]) * (q[1][1] - q[0][1])) /
            area,
          v0 = 1 - v1 - v2;
        if (min(v0, v1, v2) < -0.02) continue;
        const p = [0, 1, 2].map(
            (k) => v0 * P[a * 3 + k] + v1 * P[b * 3 + k] + v2 * P[c * 3 + k],
          ),
          col = texel(px / N, py / N),
          m = judge(
            ...p,
            col,
            v0 * onHead[a] + v1 * onHead[b] + v2 * onHead[c],
          ),
          i = y * N + x;
        seen[i] = 1;
        // The cheeks and the forehead: skin and nothing else of the face.
        if (
          p[2] > 0.03 &&
          abs(p[0]) < 0.06 &&
          abs(p[1] - body.head[1] - 0.06) < 0.06 &&
          col[0] > col[1] * 1.15 && // warm, so neither white nor black
          col[1] > col[2] &&
          m.every((w) => w < 0.05) &&
          v0 * onHead[a] + v1 * onHead[b] + v2 * onHead[c] > 0.9
        )
          cheeks.push(light(col));
        m.forEach((w, k) => {
          sum[i * 3 + k] = w;
          if (w > 0.9) lumas[k ? k : p[1] < 0.9 ? 3 : 0].push(light(col));
        });
      }
  }
  // Halved, and spread a little beyond the edges of each patch of the picture.
  let small = new Float32Array(SIZE * SIZE * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x,
        o = ((y >> 1) * SIZE + (x >> 1)) * 4;
      if (!seen[i]) continue;
      small[o + 3]++;
      for (let k = 0; k < 3; k++) small[o + k] += sum[i * 3 + k];
    }
  for (let i = 0; i < small.length; i += 4)
    if (small[i + 3]) {
      for (let k = 0; k < 3; k++) small[i + k] /= small[i + 3];
      small[i + 3] = 1;
    }
  for (let pass = 0; pass < 4; pass++) {
    const next = small.slice();
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        const o = (y * SIZE + x) * 4;
        if (small[o + 3]) continue;
        const acc = [0, 0, 0, 0];
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const X = x + dx,
            Y = y + dy;
          if (X < 0 || Y < 0 || X >= SIZE || Y >= SIZE) continue;
          const u = (Y * SIZE + X) * 4;
          if (small[u + 3]) for (let k = 0; k < 4; k++) acc[k] += small[u + k];
        }
        if (acc[3]) for (let k = 0; k < 4; k++) next[o + k] = acc[k] / acc[3];
      }
    small = next;
  }
  const rgba = new Uint8Array(SIZE * SIZE * 4).fill(255);
  for (let i = 0; i < small.length; i += 4)
    for (let k = 0; k < 3; k++)
      rgba[i + k] = round(clamp(small[i + k]) * 7) * 36.4;
  const file = await picture(SIZE, rgba);
  writeFileSync(at(`parts-${name}.webp`), file);
  // ---- the head
  const mid = [0, body.head[1] + 0.085, body.head[2] + 0.012],
    hair = new Float32Array(AZ * EL),
    bare = new Float32Array(AZ * EL);
  for (let i = 0; i < n; i++) {
    const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    if (held(i, /^(head|neck)/i) < 0.5 && held(i, /^(Bob|Wing|Lock)/) < 0.3)
      continue;
    const d = p.map((a, k) => a - mid[k]),
      r = hypot(...d),
      az = (atan2(d[0], d[2]) / (2 * PI)) * AZ,
      el = ((asin(d[1] / r) * 180) / PI - LOW) / ((90 - LOW) / (EL - 1)),
      u = [uv.getX(i), uv.getY(i)],
      isHair = judge(...p, texel(...u), onHead[i])[0] > 0.5;
    // Each point reaches a little around itself, so that no field stays empty.
    for (let e = max(0, round(el - 1)); e <= min(EL - 1, round(el + 1)); e++) {
      const far = el > EL - 3 ? AZ / 2 : 1;
      for (let a = -far; a <= far; a++) {
        const o = e * AZ + ((round(az) + a + 2 * AZ) % AZ);
        hair[o] = max(hair[o], r);
        if (!isHair) bare[o] = max(bare[o], r);
      }
    }
  }
  // ---- the trunk, without the arms
  const trunk = new Float32Array(AROUND * ROWS),
    slice = new Float32Array(SLICE);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = P.subarray(i * 3, i * 3 + 3);
    if (held(i, /Head|Tail|Bob|Wing|Lock|Arm|Hand|Finger|Thumb|Foot/) > 0.4)
      continue;
    const dz = z - AXIS,
      a = (atan2(x, dz) / (2 * PI)) * AROUND + AROUND,
      e = (y - FOOT) / STEP;
    if (abs(x) < 0.21)
      for (const q of [Math.floor(a), Math.ceil(a)])
        for (const w of [Math.floor(e), Math.ceil(e)])
          if (w >= 0 && w < ROWS) {
            const o = w * AROUND + (q % AROUND);
            trunk[o] = max(trunk[o], hypot(x, dz));
          }
    if (abs(abs(x) - STRAP) < 0.018 && y > 1.1) {
      const t = (atan2(y - body.arm[1] + CHEST, dz) / (2 * PI)) * SLICE + SLICE;
      for (const q of [Math.floor(t), Math.ceil(t)])
        slice[q % SLICE] = max(
          slice[q % SLICE],
          hypot(y - body.arm[1] + CHEST, dz),
        );
    }
  }
  const bytes = (l) =>
      Buffer.from(
        Uint8Array.from(l, (r) => min(255, round(r * 1000))),
      ).toString("base64"),
    half = (l) => {
      l.sort((a, b) => a - b);
      return +(l[(l.length * 0.6) | 0] ?? 0.1).toFixed(4);
    };
  out[name] = {
    points: n,
    light: lumas.map(half),
    face: half(cheeks),
    mid: mid.map((a) => +a.toFixed(4)),
    hair: bytes(hair),
    bare: bytes(bare),
    trunk: bytes(trunk),
    slice: bytes(slice),
    arm: body.arm[1],
  };
  console.log(
    name,
    file.length,
    "bytes, brightness",
    out[name].light,
    lumas.map((l) => l.length),
  );
}
await browser.close();
writeFileSync(at("looks.json"), JSON.stringify(out, null, 1) + "\n");
