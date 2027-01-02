// Brings drawn art into the game, in the sizes it is shown at.
//   node tools/import-art.cjs <folder>
// The folder holds PNGs, in folders of their own or not, with the names that
// items/GROK-ART-LIST.md and items/GROK-CREW-SHEET.md ask for:
//   boots-springs.png      a skate part          items/parts/, 264 x 176
//   head-cap.png           worn, or a mod        items/gear/, 264 x 176
//   bat.png                a fight item          items/, 224 x 224
//   night-shift-boss.png   a boss                faces/boss-<arena>.webp, 320 x 320
//   night-shift-pim.png    one of a crew         faces/<arena>-pim.webp, 320 x 320
//   night-shift-hideout.png  where they live     hideouts/<arena>.webp, 960 x 540
//   night-shift-logo.png   a crew's sign         printed, as `mark` for crews.js
// A picture replaces the one with its name; one nobody knows is left out.
const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path"),
  launch = require("../test/browser.cjs");
const root = path.join(__dirname, ".."),
  from = process.argv[2];
if (!from) throw Error("Which folder are the pictures in?");

// Rings one should see through, but that came back filled with white: where to
// pour them out, as parts of the width and height.
const HOLES = {
  "mod-crown": [
    [0.197, 0.587],
    [0.61, 0.587],
  ],
  "mod-bells": [
    [0.408, 0.47],
    [0.832, 0.47],
  ],
};

// Runs in the page. `shape`: width and height; `bust` keeps the shoulders on the
// lower edge and cuts in on the face, the rest is centred with a little air.
async function shrink({ url, w, h, bust, holes = [] }) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const a = document.createElement("canvas"),
    g = a.getContext("2d", { willReadFrequently: true });
  a.width = img.width;
  a.height = img.height;
  g.drawImage(img, 0, 0);
  const all = g.getImageData(0, 0, a.width, a.height),
    { data } = all;
  for (const [u, v] of holes) {
    const todo = [Math.round(v * a.height) * a.width + Math.round(u * a.width)];
    while (todo.length) {
      const i = todo.pop(),
        q = i * 4;
      if (!data[q + 3] || Math.min(data[q], data[q + 1], data[q + 2]) < 205)
        continue;
      data[q + 3] = 0;
      todo.push(i - 1, i + 1, i - a.width, i + a.width);
    }
  }
  if (holes.length) g.putImageData(all, 0, 0);
  let x0 = a.width,
    x1 = 0,
    y0 = a.height,
    y1 = 0;
  for (let y = 0; y < a.height; y++)
    for (let x = 0; x < a.width; x++)
      if (data[(y * a.width + x) * 4 + 3] > 24) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y + 1);
      }
  const b = document.createElement("canvas"),
    o = b.getContext("2d");
  b.width = w;
  b.height = h;
  o.imageSmoothingQuality = "high";
  if (!bust && !holes.length && w / h === a.width / a.height)
    o.drawImage(a, 0, 0, w, h); // a view, which fills its picture
  else if (bust) {
    const side = Math.min(a.width, (y1 - y0) * bust),
      left = Math.max(0, Math.min(a.width - side, (a.width - side) / 2)),
      top = Math.max(0, y0 - side * 0.02);
    o.drawImage(a, left, top, side, side, 0, 0, w, h);
  } else {
    const air = 0.96,
      k = Math.min((w * air) / (x1 - x0), (h * air) / (y1 - y0)),
      pw = (x1 - x0) * k,
      ph = (y1 - y0) * k;
    o.drawImage(
      a,
      x0,
      y0,
      x1 - x0,
      y1 - y0,
      (w - pw) / 2,
      (h - ph) / 2,
      pw,
      ph,
    );
  }
  return b.toDataURL("image/webp", 0.86);
}

// Runs in the page. The outline of a flat sign on a flat ground, as a path on a
// field of 100 by 100.
async function trace({ url }) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const N = 512,
    a = document.createElement("canvas"),
    g = a.getContext("2d");
  a.width = a.height = N;
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, N, N);
  const { data } = g.getImageData(0, 0, N, N),
    px = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]],
    ground = px(0);
  // The sign's colour is the one farthest from the ground.
  let ink = ground,
    most = 0;
  for (let i = 0; i < N * N; i += 7) {
    const c = px(i),
      d = c.reduce((s, v, k) => s + (v - ground[k]) ** 2, 0);
    if (d > most) [most, ink] = [d, c];
  }
  const way = ink.map((v, k) => v - ground[k]),
    val = (x, y) =>
      x < 0 || y < 0 || x >= N || y >= N
        ? 0
        : px(y * N + x).reduce((s, v, k) => s + (v - ground[k]) * way[k], 0) /
          most;
  // Marching squares: on each edge between two pixels that differ there is one
  // point, and every square joins two of them, with the ink on the same hand.
  const next = new Map(),
    at = new Map(),
    LINES = {
      1: [[3, 2]],
      2: [[2, 1]],
      3: [[3, 1]],
      4: [[1, 0]],
      5: [
        [3, 0],
        [1, 2],
      ],
      6: [[2, 0]],
      7: [[3, 0]],
      8: [[0, 3]],
      9: [[0, 2]],
      10: [
        [0, 1],
        [2, 3],
      ],
      11: [[0, 1]],
      12: [[1, 3]],
      13: [[1, 2]],
      14: [[2, 3]],
    };
  for (let y = -1; y < N; y++)
    for (let x = -1; x < N; x++) {
      const tl = val(x, y),
        tr = val(x + 1, y),
        br = val(x + 1, y + 1),
        bl = val(x, y + 1),
        k = (tl > 0.5) * 8 + (tr > 0.5) * 4 + (br > 0.5) * 2 + (bl > 0.5) * 1;
      const point = (e) => {
        const cut = (p, q) => (0.5 - p) / (q - p),
          [key, px_, py] = [
            () => ["h" + x + "," + y, x + cut(tl, tr), y],
            () => ["v" + (x + 1) + "," + y, x + 1, y + cut(tr, br)],
            () => ["h" + x + "," + (y + 1), x + cut(bl, br), y + 1],
            () => ["v" + x + "," + y, x, y + cut(tl, bl)],
          ][e]();
        at.set(key, [px_, py]);
        return key;
      };
      for (const [p, q] of LINES[k] || []) next.set(point(p), point(q));
    }
  const loops = [];
  while (next.size) {
    const [first] = next.keys(),
      loop = [];
    for (let k = first; next.has(k);) {
      loop.push(at.get(k));
      const to = next.get(k);
      next.delete(k);
      k = to;
    }
    loops.push(loop);
  }
  const area = (l) =>
      l.reduce((s, [x, y], i) => {
        const [u, v] = l[(i + 1) % l.length];
        return s + (x * v - u * y) / 2;
      }, 0),
    kept = loops.filter((l) => Math.abs(area(l)) > 30),
    all = kept.flat(),
    lo = [0, 1].map((k) => Math.min(...all.map((p) => p[k]))),
    hi = [0, 1].map((k) => Math.max(...all.map((p) => p[k]))),
    size = 92 / Math.max(hi[0] - lo[0], hi[1] - lo[1]),
    put = (p) => p.map((v, k) => 50 + (v - (lo[k] + hi[k]) / 2) * size);
  // Leaves out what lies within `far` of the line between its neighbours.
  const thin = (l, far) => {
    if (l.length < 3) return l;
    const [a0, b0] = [l[0], l[l.length - 1]],
      dx = b0[0] - a0[0],
      dy = b0[1] - a0[1],
      len = Math.hypot(dx, dy);
    let worst = 0,
      n = 0;
    for (let i = 1; i < l.length - 1; i++) {
      const ux = l[i][0] - a0[0],
        uy = l[i][1] - a0[1],
        d = len ? Math.abs(ux * dy - uy * dx) / len : Math.hypot(ux, uy);
      if (d > worst) [worst, n] = [d, i];
    }
    return worst < far
      ? [a0, b0]
      : [
          ...thin(l.slice(0, n + 1), far).slice(0, -1),
          ...thin(l.slice(n), far),
        ];
  };
  return kept
    .map((l) => {
      const q = l.map(put);
      return (
        "M" +
        thin([...q, q[0]], 0.16)
          .slice(0, -1)
          .map((p) => p.map((v) => +v.toFixed(1)).join(" "))
          .join("L") +
        "Z"
      );
    })
    .join("");
}

(async () => {
  const { CREW_LIST } = await import("../src/story/crews.js"),
    crews = new Map(
      CREW_LIST.map((k) => [k.name.toLowerCase().replaceAll(" ", "-"), k]),
    ),
    here = (dir) =>
      new Set(
        fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith(".webp")),
      ),
    known = ["items/parts", "items/gear", "items"].map((d) => [d, here(d)]),
    files = fs
      .readdirSync(from, { recursive: true })
      .filter((f) => f.endsWith(".png"))
      .sort(),
    browser = await launch(chromium);
  try {
    const page = await browser.newPage();
    await page.setContent("<!doctype html>");
    let size = 0,
      count = 0;
    for (const f of files) {
      const name = path.basename(f, ".png"),
        url =
          "data:image/png;base64," +
          fs.readFileSync(path.join(from, f)).toString("base64"),
        [, crew, what] = name.match(/^(.+)-([a-z]+)$/) || [],
        k = [
          ["boss", "logo", "hideout"],
          crews.get(crew)?.gang.map((g) => g[1].toLowerCase()) ?? [],
        ]
          .flat()
          .includes(what)
          ? crews.get(crew)
          : null,
        view = what === "hideout";
      if (k && what === "logo") {
        console.log(
          k.id + ' mark: "' + (await page.evaluate(trace, { url })) + '"',
        );
        continue;
      }
      const dir = k
        ? view
          ? "hideouts"
          : "faces"
        : known.find(([, l]) => l.has(name + ".webp"))?.[0];
      if (!dir) {
        console.log("nobody knows " + f);
        continue;
      }
      const shape = k
          ? view
            ? { w: 960, h: 540 }
            : { w: 320, h: 320, bust: 0.8 }
          : dir === "items"
            ? { w: 224, h: 224 }
            : { w: 264, h: 176 },
        got = await page.evaluate(shrink, {
          url,
          ...shape,
          holes: HOLES[name],
        }),
        data = Buffer.from(got.split(",")[1], "base64");
      fs.writeFileSync(
        path.join(
          root,
          dir,
          (k
            ? view
              ? k.id
              : what === "boss"
                ? "boss-" + k.id
                : k.id + "-" + what
            : name) + ".webp",
        ),
        data,
      );
      size += data.length;
      count++;
    }
    console.log(count + " pictures, " + size + " bytes");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
