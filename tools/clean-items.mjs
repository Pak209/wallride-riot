// Gives the item models clean paint. They came with their paint in hundreds of
// crumbs, with scratches on it, and a bumpy surface: from a few metres away the
// colours ran into each other. This unwraps each model again into few large
// pieces, paints them in a handful of flat colours and evens out the normals.
// The shapes stay. Not needed for normal builds. Afterwards: lighten-items.mjs,
// then item-art.cjs.
//   npm i --no-save @gltf-transform/core @gltf-transform/extensions \
//     @gltf-transform/functions meshoptimizer sharp
//   node tools/clean-items.mjs INPUT.glb OUTPUT.glb
// INPUT is what pack-items.mjs wrote.
import { NodeIO, Document } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTTextureWebP } from "@gltf-transform/extensions";
import { dequantize, meshopt } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import { statSync, writeFileSync } from "node:fs";

const [, , input, output, sheetTo] = process.argv,
  TILE = 512,
  COLS = 4,
  ROWS = 3,
  FINE = 4, // painted so much larger, then made small
  GAP = 5, // pixels between two pieces
  SPECK = 500, // fine pixels
  EVEN = 9; // how far around a spot is asked for its colour, in fine pixels

// What is found there, and what it is painted.
const INK = "1d1b26",
  PAINT = {
    BAT: {
      de2f0a: "ea3510",
      "932d09": "ea3510",
      b39d94: "ea3510",
      171615: INK,
      eec060: "ffc84a",
    },
    KNUCKLES: {
      efb40b: "ffc21a",
      "8e8024": "ffc21a",
      "181a17": INK,
      "134f5c": INK,
      "15eaf6": "23e6ff",
      d6fefd: "c8fdff",
    },
    STICK: {
      "0f100e": INK,
      "531c3d": INK,
      "86d70a": "8fe01a",
      a4ec16: "8fe01a",
      fcf4dd: "fff4dc",
      f00d85: "ff1a8c",
    },
    BOOMERANG: {
      "0fa5c3": "12b4d8",
      "10789c": "0e8ab8",
      "152d48": "26478a",
      "091126": "26478a",
      fcecd3: "fff0d8",
      c0fafb: "c8fbff",
    },
    SLINGSHOT: {
      "96541f": "b0662a",
      b3692d: "b0662a",
      "71380f": "84481c",
      151312: INK,
      "2a201b": INK,
      f93f10: "ff4a1a",
      c7320e: "ff4a1a",
    },
    MEDKIT: {
      fcecdc: "fff0de",
      c9c3ba: "fff0de",
      "0d223f": "1a3156",
      "1d324e": "1a3156",
      "4efcbf": "3df5b4",
      abfcd6: "a8ffdc",
    },
    ENERGY: {
      "0a47ca": "1454e6",
      "0b2e86": "0f3cae",
      fcc50c: "ffd01f",
      d7b43d: "ffd01f",
      a3a5a7: "b4bac8",
      d8dade: "e6eaf4",
      "4b4c4c": "5a6072",
      c7beb0: "b4bac8",
    },
    TURBO: {
      f74f0a: "ff5a14",
      d35c26: "ff5a14",
      "8b2c11": "cf3f0c",
      ede0ca: "fff0da",
      aba093: "d8ccba",
      626060: "6b7086",
      "2a2626": INK,
      faf01a: "ffe82a",
    },
    SHIELD: {
      "19315e": "1f3f7d",
      "0a183b": "14264f",
      325284: "1f3f7d",
      "10a0ea": "18a8f5",
      f5e7d2: "fff0da",
      a3a4a7: "c4cad8",
      a3fefe: "b8ffff",
      "52f3fd": "5cf3ff",
    },
    RAGE: {
      f40c7e: "ff1a8c",
      e00c77: "ff1a8c",
      c30863: "ff1a8c",
      a00955: "a80c5c",
      "7d0a41": "a80c5c",
      181717: INK,
      "2f0e1e": INK,
    },
  };
const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)),
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ],
  unit = (a) => {
    const l = Math.hypot(...a) || 1;
    return a.map((x) => x / l);
  };

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      "meshopt.decoder": MeshoptDecoder,
      "meshopt.encoder": MeshoptEncoder,
    }),
  doc = await io.read(input);
await doc.transform(dequantize());
const old = await sharp(doc.getRoot().listTextures()[0].getImage())
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

// The faces of a model, without the cuts that the old paint made.
function read(node) {
  const p = node.getMesh().listPrimitives()[0],
    P = p.getAttribute("POSITION"),
    U = p.getAttribute("TEXCOORD_0"),
    m = node.getWorldMatrix(),
    seen = new Map(),
    points = [],
    id = [];
  for (let i = 0; i < P.getCount(); i++) {
    const [x, y, z] = P.getElement(i, []),
      q = [0, 1, 2].map(
        (k) => m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k],
      ),
      key = q.map((v) => Math.round(v * 2500)).join();
    if (!seen.has(key)) (seen.set(key, points.length), points.push(q));
    id.push(seen.get(key));
  }
  const faces = [],
    I = p.getIndices().getArray();
  for (let i = 0; i < I.length; i += 3) {
    const v = [id[I[i]], id[I[i + 1]], id[I[i + 2]]];
    if (new Set(v).size < 3) continue;
    const [a, b, c] = v.map((k) => points[k]),
      n = cross(sub(b, a), sub(c, a)),
      area = Math.hypot(...n) / 2;
    if (area < 1e-9) continue;
    faces.push({
      v,
      n: unit(n),
      area,
      uv: [0, 1, 2].map((k) => U.getElement(I[i + k], [])),
      next: [],
      chart: -1,
    });
  }
  const edges = new Map();
  faces.forEach((f, i) =>
    f.v.forEach((a, k) => {
      const b = f.v[(k + 1) % 3],
        key = a < b ? a + "," + b : b + "," + a;
      for (const j of edges.get(key) || []) {
        f.next.push(j);
        faces[j].next.push(i);
      }
      edges.set(key, [...(edges.get(key) || []), i]);
    }),
  );
  // Bumps are evened out, edges stay.
  for (let n = 0; n < 3; n++) {
    const now = faces.map((f) => {
      const s = f.n.map((x) => x * f.area * 2);
      for (const j of f.next) {
        const g = faces[j];
        if (dot(f.n, g.n) > 0.8)
          for (let k = 0; k < 3; k++) s[k] += g.n[k] * g.area;
      }
      return unit(s);
    });
    faces.forEach((f, i) => (f.n = now[i]));
  }
  return { points, faces };
}
// Whether two flat triangles lie on each other by more than a hair.
function overlap(a, b) {
  for (const [s, t] of [
    [a, b],
    [b, a],
  ])
    for (let i = 0; i < 3; i++) {
      const p = s[i],
        q = s[(i + 1) % 3],
        nx = q[1] - p[1],
        ny = p[0] - q[0],
        l = Math.hypot(nx, ny) || 1;
      // All corners of the other one beyond this edge?
      if (t.every((c) => ((c[0] - p[0]) * nx + (c[1] - p[1]) * ny) / l > -2e-4))
        return false;
    }
  return true;
}
// Pieces: what is seen from one of 14 sides at once, without anything twice.
const SIDES = [];
for (const s of [1, -1]) {
  for (let i = 0; i < 3; i++)
    SIDES.push([0, 1, 2].map((k) => (k === i ? s : 0)));
  for (const t of [1, -1]) for (const u of [1, -1]) SIDES.push(unit([s, t, u]));
}
function unwrap({ points, faces }) {
  const charts = [];
  let left = faces.length;
  while (left) {
    let best = null,
      most = -1;
    for (const d of SIDES) {
      const done = new Set();
      for (let i = 0; i < faces.length; i++) {
        if (faces[i].chart >= 0 || done.has(i) || dot(faces[i].n, d) < 0.5)
          continue;
        const list = [i];
        let sum = 0;
        done.add(i);
        for (let k = 0; k < list.length; k++) {
          const f = faces[list[k]];
          sum += f.area * dot(f.n, d);
          for (const j of f.next)
            if (faces[j].chart < 0 && !done.has(j) && dot(faces[j].n, d) >= 0.5)
              (done.add(j), list.push(j));
        }
        if (sum > most) ((most = sum), (best = { d, list }));
      }
    }
    if (!best) {
      const i = faces.findIndex((f) => f.chart < 0);
      best = { d: faces[i].n, list: [i] };
    }
    const { d, list } = best,
      x = unit(cross(Math.abs(d[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], d)),
      y = cross(d, x),
      chart = { flat: [], faces: [] },
      queue = [list.reduce((a, b) => (faces[b].area > faces[a].area ? b : a))],
      asked = new Set(queue);
    for (let k = 0; k < queue.length; k++) {
      const f = faces[queue[k]],
        t = f.v.map((v) => [dot(points[v], x), dot(points[v], y)]),
        area =
          (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) -
          (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]);
      if (
        k &&
        (area / 2 < f.area * 0.25 || chart.flat.some((o) => overlap(o, t)))
      )
        continue;
      f.chart = charts.length;
      chart.flat.push(t);
      chart.faces.push(f);
      left--;
      for (const j of f.next)
        if (faces[j].chart < 0 && !asked.has(j) && dot(faces[j].n, d) > 0.35)
          (asked.add(j), queue.push(j));
    }
    charts.push(chart);
  }
  return charts;
}
// Puts the pieces side by side in rows, as large as they fit.
function pack(charts) {
  for (const c of charts) {
    const all = c.flat.flat();
    // Long ones lie down.
    const box = () => {
      c.lo = [0, 1].map((k) => Math.min(...all.map((p) => p[k])));
      c.size = [0, 1].map((k) => Math.max(...all.map((p) => p[k])) - c.lo[k]);
    };
    box();
    if (c.size[1] > c.size[0]) {
      for (const p of all) [p[0], p[1]] = [p[1], -p[0]];
      box();
    }
  }
  const order = [...charts].sort((a, b) => b.size[1] - a.size[1]),
    fits = (k) => {
      let x = GAP,
        y = GAP,
        row = 0;
      for (const c of order) {
        const w = Math.max(1, c.size[0] * k),
          h = Math.max(1, c.size[1] * k);
        if (x + w + GAP > TILE) ((x = GAP), (y += row + GAP), (row = 0));
        if (x + w + GAP > TILE || y + h + GAP > TILE) return false;
        c.at = [x, y];
        x += w + GAP;
        row = Math.max(row, h);
      }
      return true;
    };
  let lo = 1,
    hi = 1e5;
  for (let i = 0; i < 40; i++) {
    const mid = Math.sqrt(lo * hi);
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  fits(lo);
  for (const c of charts)
    for (const t of c.flat)
      for (const p of t)
        for (const k of [0, 1]) p[k] = c.at[k] + (p[k] - c.lo[k]) * lo;
  return lo;
}
// Paints a tile: every spot gets the colour most of its surroundings have.
function paint(kind, charts) {
  const N = TILE * FINE,
    from = Object.keys(PAINT[kind]).map(rgb),
    names = [...new Set(Object.values(PAINT[kind]))],
    to = Object.values(PAINT[kind]).map((c) => names.indexOf(c)),
    { data, info } = old,
    own = new Int16Array(N * N).fill(-1); // which piece a spot is on
  let ink = new Int8Array(N * N).fill(-1);
  charts.forEach((c, id) =>
    c.flat.forEach((flat, i) => {
      const [a, b, e] = flat.map((p) => p.map((v) => v * FINE)),
        { uv } = c.faces[i],
        area = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]);
      if (Math.abs(area) < 1e-6) return;
      const X = [a[0], b[0], e[0]],
        Y = [a[1], b[1], e[1]];
      for (let y = Math.floor(Math.min(...Y)); y <= Math.max(...Y); y++)
        for (let x = Math.floor(Math.min(...X)); x <= Math.max(...X); x++) {
          const u =
              ((x + 0.5 - a[0]) * (e[1] - a[1]) -
                (y + 0.5 - a[1]) * (e[0] - a[0])) /
              area,
            v =
              ((b[0] - a[0]) * (y + 0.5 - a[1]) -
                (b[1] - a[1]) * (x + 0.5 - a[0])) /
              area;
          if (u < -0.001 || v < -0.001 || u + v > 1.001) continue;
          const s =
              uv[0][0] + (uv[1][0] - uv[0][0]) * u + (uv[2][0] - uv[0][0]) * v,
            t =
              uv[0][1] + (uv[1][1] - uv[0][1]) * u + (uv[2][1] - uv[0][1]) * v,
            o =
              (Math.min(info.height - 1, (t * info.height) | 0) * info.width +
                Math.min(info.width - 1, (s * info.width) | 0)) *
              3;
          let near = 1e9,
            hit = 0;
          from.forEach((f, k) => {
            const d =
              (f[0] - data[o]) ** 2 +
              (f[1] - data[o + 1]) ** 2 +
              (f[2] - data[o + 2]) ** 2;
            if (d < near) ((near = d), (hit = k));
          });
          ink[y * N + x] = to[hit];
          own[y * N + x] = id;
        }
    }),
  );
  for (let pass = 0; pass < 2; pass++) {
    const votes = new Uint16Array(N * N),
      next = ink.slice();
    names.forEach((_, k) => {
      const sum = new Int32Array((N + 1) * (N + 1));
      for (let y = 0; y < N; y++)
        for (let x = 0, row = 0; x < N; x++) {
          row += ink[y * N + x] === k;
          sum[(y + 1) * (N + 1) + x + 1] = sum[y * (N + 1) + x + 1] + row;
        }
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const i = y * N + x;
          if (own[i] < 0) continue;
          const x0 = Math.max(0, x - EVEN),
            x1 = Math.min(N, x + EVEN + 1),
            y0 = Math.max(0, y - EVEN) * (N + 1),
            y1 = Math.min(N, y + EVEN + 1) * (N + 1),
            n = sum[y1 + x1] - sum[y0 + x1] - sum[y1 + x0] + sum[y0 + x0];
          if (n > votes[i]) ((votes[i] = n), (next[i] = k));
        }
    });
    ink = next;
  }
  // Specks go: small spots that are all in one other colour.
  const done = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) {
    if (own[i] < 0 || done[i]) continue;
    const list = [i],
      by = {};
    done[i] = 1;
    for (let k = 0; k < list.length; k++) {
      const a = list[k];
      for (const j of [a - 1, a + 1, a - N, a + N]) {
        if (own[j] !== own[i]) continue;
        if (ink[j] !== ink[i]) by[ink[j]] = (by[ink[j]] || 0) + 1;
        else if (!done[j]) ((done[j] = 1), list.push(j));
      }
    }
    const [to] = Object.entries(by).sort((a, b) => b[1] - a[1])[0] || [];
    if (list.length < SPECK && to) for (const k of list) ink[k] = +to;
  }
  // The gaps take the nearest colour, so that nothing else shines in.
  let edge = [];
  for (let i = 0; i < N * N; i++) if (ink[i] >= 0) edge.push(i);
  while (edge.length) {
    const more = [];
    for (const i of edge)
      for (const j of [i - 1, i + 1, i - N, i + N])
        if (j >= 0 && j < N * N && ink[j] < 0)
          ((ink[j] = ink[i]), more.push(j));
    edge = more;
  }
  const out = Buffer.alloc(N * N * 3),
    C = names.map(rgb);
  for (let i = 0; i < N * N; i++) out.set(C[ink[i]], i * 3);
  return sharp(out, { raw: { width: N, height: N, channels: 3 } })
    .resize(TILE, TILE, { kernel: "cubic" })
    .png()
    .toBuffer();
}

const out = new Document(),
  buffer = out.createBuffer(),
  scene = out.createScene(),
  material = out.createMaterial("items").setMetallicFactor(0),
  tiles = [];
let tile = 0;
for (const node of doc.getRoot().listNodes()) {
  if (!node.getMesh()) continue;
  const kind = node.getName(),
    model = read(node),
    charts = unwrap(model),
    size = pack(charts),
    col = tile % COLS,
    row = (tile / COLS) | 0;
  tiles.push({
    input: await paint(kind, charts),
    left: col * TILE,
    top: row * TILE,
  });
  // Normals: of all faces round a corner that are not across an edge.
  const round = model.points.map(() => []);
  model.faces.forEach((f) => f.v.forEach((v) => round[v].push(f)));
  const pos = [],
    nor = [],
    uv = [],
    idx = [],
    seen = new Map();
  charts.forEach((c, id) =>
    c.faces.forEach((f, i) =>
      f.v.forEach((v, k) => {
        const s = [0, 0, 0];
        for (const g of round[v])
          if (dot(f.n, g.n) > 0.64)
            for (let j = 0; j < 3; j++) s[j] += g.n[j] * g.area;
        const n = unit(s),
          key = [id, v, ...n.map((x) => Math.round(x * 20))].join();
        if (!seen.has(key)) {
          seen.set(key, pos.length / 3);
          pos.push(...model.points[v]);
          nor.push(...n);
          uv.push(
            (col + c.flat[i][k][0] / TILE) / COLS,
            (row + c.flat[i][k][1] / TILE) / ROWS,
          );
        }
        idx.push(seen.get(key));
      }),
    ),
  );
  const attr = (type, data) =>
    out
      .createAccessor()
      .setType(type)
      .setArray(new Float32Array(data))
      .setBuffer(buffer);
  scene.addChild(
    out.createNode(kind).setMesh(
      out.createMesh(kind).addPrimitive(
        out
          .createPrimitive()
          .setMaterial(material)
          .setAttribute("POSITION", attr("VEC3", pos))
          .setAttribute("NORMAL", attr("VEC3", nor))
          .setAttribute("TEXCOORD_0", attr("VEC2", uv))
          .setIndices(
            out
              .createAccessor()
              .setType("SCALAR")
              .setArray(new Uint16Array(idx))
              .setBuffer(buffer),
          ),
      ),
    ),
  );
  console.log(
    `${kind.padEnd(10)} ${charts.length} pieces, ${pos.length / 3} corners, ${idx.length / 3} triangles, ${size.toFixed(0)} pixels a metre`,
  );
  tile++;
}
const sheet = sharp({
  create: {
    width: TILE * COLS,
    height: TILE * ROWS,
    channels: 3,
    background: "#202030",
  },
}).composite(tiles);
if (sheetTo) writeFileSync(sheetTo, await sheet.clone().png().toBuffer());
material.setBaseColorTexture(
  out
    .createTexture("items")
    .setMimeType("image/webp")
    .setImage(
      await sheet.webp({ quality: 90, smartSubsample: true }).toBuffer(),
    ),
);
out.createExtension(EXTTextureWebP).setRequired(true);
await out.transform(meshopt({ encoder: MeshoptEncoder, level: "medium" }));
await io.write(output, out);
console.log(output, statSync(output).size, "bytes");
