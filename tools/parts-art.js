// The skate parts as small models, drawn like the item pictures: thick dark
// outlines and three steps of light. Runs in the page of tools/parts-art.cjs.
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PARTS } from "../src/progress/parts.js";
import { Skate } from "../src/characters/kicks.js";
const { PI, sin, cos } = Math,
  V = (...a) => new T.Vector3(...a),
  INK = "#0a1022",
  STEEL = "#9aa7c4",
  DARK = "#27324d",
  PALE = "#fff1cf";
// Steps of light, from shade to shine.
const steps = new T.DataTexture(
  new Uint8Array([70, 70, 160, 225, 255, 255]),
  6,
  1,
  T.RedFormat,
);
steps.magFilter = steps.minFilter = T.NearestFilter;
steps.needsUpdate = true;
const ink = new T.MeshBasicMaterial({
  color: INK,
  side: T.BackSide,
  // A little behind the shape, or it would show in creases.
  polygonOffset: true,
  polygonOffsetFactor: 2,
  polygonOffsetUnits: 60000,
});
const paint = (color, more = {}) =>
  new T.MeshToonMaterial({ color, gradientMap: steps, ...more });
const glow = (color) => new T.MeshBasicMaterial({ color });
// A shell a little larger than the shape, seen from inside, is its outline.
function hull(geometry, w) {
  const g = geometry.clone();
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  const m = mergeVertices(g, 1e-3);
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
function put(
  to,
  geometry,
  material,
  at = [0, 0, 0],
  turn = [0, 0, 0],
  w = 0.035,
) {
  const g = new T.Group(),
    m = typeof material === "string" ? paint(material) : material;
  g.add(new T.Mesh(geometry, m));
  if (w) g.add(new T.Mesh(hull(geometry, w), ink));
  g.position.set(...at);
  g.rotation.set(...turn);
  to.add(g);
  return g;
}
const box = (x, y, z, r = 0.05) => new RoundedBoxGeometry(x, y, z, 3, r);
const rod = (r, h, q = r, n = 28) => new T.CylinderGeometry(r, q, h, n);
const tube = (points, r, n = 60) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(points), n, r, 10);
const slab = (draw, depth, bevel = 0.04) => {
  const s = new T.Shape();
  draw(s);
  const g = new T.ExtrudeGeometry(s, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 20,
  });
  g.translate(0, 0, -depth / 2);
  return g;
};
const BOLT = (s) => {
  s.moveTo(0.1, 0.5);
  for (const [x, y] of [
    [-0.32, -0.08],
    [-0.04, -0.08],
    [-0.14, -0.5],
    [0.32, 0.12],
    [0.03, 0.12],
    [0.2, 0.5],
  ])
    s.lineTo(x, y);
};

// ------------------------------------------------------------- wheels
// Its axle is z, its radius 1.
function wheel(to, { tyre, rim = DARK, hub = STEEL, wide = 0.8, core = 0.6 }) {
  const w = wide / 2,
    side = [];
  for (let k = 0; k <= 14; k++) {
    const t = (k / 14 - 0.5) * PI;
    side.push(new T.Vector2(0.76 + 0.24 * cos(t), sin(t) * w));
  }
  const ring = new T.LatheGeometry(
    [
      new T.Vector2(core, -w),
      ...side,
      new T.Vector2(core, w),
      new T.Vector2(core, -w),
    ],
    56,
  );
  put(to, ring, tyre, [0, 0, 0], [PI / 2, 0, 0]);
  put(to, new T.TorusGeometry(core - 0.03, 0.06, 12, 48), rim, [0, 0, w]);
  // The ring of light, in three pieces.
  put(to, rod(core, wide * 0.9), rim, [0, 0, 0], [PI / 2, 0, 0]);
  for (const [from, long] of [
    [0.5, 1.5],
    [2.5, 1.1],
    [4.2, 1.9],
  ])
    put(
      to,
      new T.RingGeometry(core * 0.62, core * 0.86, 20, 1, from, long),
      glow("#5cf0ff"),
      [0, 0, w * 0.94],
      [0, 0, 0],
      0,
    );
  put(to, rod(0.23, wide + 0.12), hub, [0, 0, 0.02], [PI / 2, 0, 0]);
  put(to, rod(0.1, 0.1), INK, [0, 0, w + 0.08], [PI / 2, 0, 0], 0);
}
const round = (n, f) => {
  for (let k = 0; k < n; k++) f((k / n) * PI * 2, k);
};
const WHEELS = {
  "": (g) => wheel(g, { tyre: "#8390b0", rim: "#4a5674" }),
  slicks(g, c) {
    wheel(g, { tyre: c, rim: "#e9fbff", hub: "#2b7fd0" });
    // Glass: long bright streaks.
    for (const [a, b] of [
      [1.9, 1.0],
      [3.2, 0.3],
      [5.2, 0.6],
    ])
      put(
        g,
        new T.TorusGeometry(0.83, 0.03, 8, 40, b),
        glow("#ffffff"),
        [0, 0, 0.285],
        [0, 0, a],
        0,
      );
  },
  climbers(g, c) {
    wheel(g, { tyre: "#2fae74", rim: c, hub: PALE });
    round(12, (t, k) => {
      for (const s of [-1, 1])
        put(g, new T.SphereGeometry(0.13, 16, 12), c, [
          cos(t + s * 0.09) * 1.0,
          sin(t + s * 0.09) * 1.0,
          s * 0.15,
        ]);
    });
  },
  tarmac(g, c) {
    wheel(g, { tyre: "#2c2f3d", rim: c, hub: "#ffc029" });
    round(13, (t) =>
      put(
        g,
        box(0.2, 0.27, 0.6, 0.04),
        "#434859",
        [cos(t) * 1.02, sin(t) * 1.02, 0],
        [0, 0, t],
      ),
    );
    put(
      g,
      new T.TorusGeometry(0.72, 0.035, 8, 60),
      glow(c),
      [0, 0, 0.3],
      [0, 0, 0],
      0,
    );
  },
};

// -------------------------------------------------------------- frames
const AXLES = [-0.9, 0.9];
function runners(g, tyre, rim) {
  for (const x of AXLES) {
    const q = new T.Group();
    wheel(q, { tyre, rim, wide: 0.8 });
    q.scale.setScalar(0.62);
    q.position.set(x, -0.42, 0);
    g.add(q);
  }
}
function plates(g, color, draw, bolts = PALE) {
  for (const z of [-0.27, 0.27])
    put(g, slab(draw, 0.05, 0.03), color, [0, 0, z]);
  put(g, box(2.3, 0.12, 0.62), color, [0, 0.52, 0]);
  put(g, box(2.2, 0.5, 0.3), INK, [0, 0.2, 0], [0, 0, 0], 0);
  put(g, box(2.2, 0.06, 0.04, 0.02), "#ffffff", [0, 0.44, 0.35], [0, 0, 0], 0);
  for (const x of AXLES)
    put(g, rod(0.09, 0.09), bolts, [x, -0.42, 0.36], [PI / 2, 0, 0], 0.025);
}
const poly = (s, list) => {
  s.moveTo(...list[0]);
  for (const q of list.slice(1)) s.lineTo(...q);
  s.closePath();
};
const hole = (s, list) => {
  const h = new T.Path();
  poly(h, list);
  s.holes.push(h);
};
const SIDE = [
  [-1.3, 0.5],
  [1.3, 0.5],
  [1.24, 0.1],
  [1.06, -0.5],
  [0.74, -0.5],
  [0.42, -0.1],
  [0, 0],
  [-0.42, -0.1],
  [-0.74, -0.5],
  [-1.06, -0.5],
  [-1.24, 0.1],
];
const FRAMES = {
  ""(g) {
    runners(g, "#76819e", DARK);
    plates(g, "#97a4c4", (s) => {
      poly(s, SIDE);
      hole(s, [
        [-0.8, 0.34],
        [-0.62, 0.14],
        [0.62, 0.14],
        [0.8, 0.34],
      ]);
    });
  },
  feather(g, c) {
    runners(g, PALE, "#d99a1c");
    // Hollow like a bird's bone.
    plates(g, c, (s) => {
      poly(s, SIDE);
      for (const x of [-0.84, 0, 0.84])
        hole(s, [
          [x - 0.26, 0.38],
          [x, 0.06],
          [x + 0.26, 0.38],
        ]);
    });
    for (let k = 0; k < 4; k++)
      put(
        g,
        slab(
          (s) => {
            s.moveTo(0, 0);
            s.quadraticCurveTo(0.3, 0.3, 1.05 - k * 0.14, 0.2);
            s.quadraticCurveTo(0.6, -0.06, 0, 0);
          },
          0.04,
          0.02,
        ),
        k % 2 ? PALE : "#ffffff",
        [-0.95 - k * 0.02, 0.5 - k * 0.03, 0.42 + k * 0.03],
        [0, 0, 2.2 + k * 0.28],
      );
  },
  girder(g, c) {
    runners(g, "#4b546c", "#c98a3a");
    for (const z of [-0.27, 0.27]) {
      put(g, box(2.9, 0.18, 0.2), c, [0, 0.46, z]);
      put(g, box(2.9, 0.18, 0.2), c, [0, -0.2, z]);
      for (let k = 0; k < 6; k++)
        put(
          g,
          box(0.62, 0.12, 0.09, 0.02),
          "#a08c70",
          [-1.15 + k * 0.46, 0.13, z],
          [0, 0, k % 2 ? 0.95 : -0.95],
        );
    }
    for (let k = 0; k < 8; k++)
      for (const y of [0.46, -0.2])
        put(
          g,
          new T.SphereGeometry(0.05, 10, 8),
          "#6d5a42",
          [-1.28 + k * 0.366, y, 0.38],
          [0, 0, 0],
          0.015,
        );
    for (const x of AXLES)
      put(g, rod(0.13, 0.1, 0.13, 6), STEEL, [x, -0.42, 0.42], [PI / 2, 0, 0]);
  },
  tramline(g, c) {
    runners(g, "#3a2b57", c);
    plates(g, c, (s) => poly(s, SIDE), "#ffe45a");
    put(
      g,
      box(2.36, 0.09, 0.06, 0.02),
      glow("#ffffff"),
      [0, 0.3, 0.33],
      [0, 0, 0],
      0.03,
    );
    put(
      g,
      box(2.0, 0.05, 0.06, 0.02),
      glow("#ffe45a"),
      [0, 0.12, 0.33],
      [0, 0, 0],
      0.02,
    );
    // The groove that sits on a rail, on its rail.
    put(g, box(0.5, 0.16, 0.5), "#5b2a77", [0, -0.2, 0]);
    put(g, rod(0.09, 3.5), STEEL, [0, -1.13, 0], [0, 0, PI / 2]);
  },
};

// -------------------------------------------------------------- motors
function engine(g, c, { fins = 5, cap = STEEL } = {}) {
  put(g, rod(0.56, 1.5), c, [-0.25, 0, 0], [0, 0, PI / 2]);
  for (let k = 0; k < fins; k++)
    put(
      g,
      rod(0.7, 0.1),
      cap,
      [-0.82 + (k * 1.1) / (fins - 1 || 1), 0, 0],
      [0, 0, PI / 2],
    );
  put(g, rod(0.34, 0.24), DARK, [-1.12, 0, 0], [0, 0, PI / 2]);
  put(g, rod(0.14, 0.3), cap, [-1.32, 0, 0], [0, 0, PI / 2]);
  put(g, box(1.0, 0.24, 0.72), DARK, [-0.25, -0.72, 0]);
}
const nozzle = (g, at, r = 0.36, c = STEEL) => {
  put(
    g,
    new T.CylinderGeometry(r, r * 0.62, 0.5, 28, 1, true),
    paint(c, { side: T.DoubleSide }),
    at,
    [0, 0, -PI / 2],
  );
  put(
    g,
    new T.TorusGeometry(r, 0.05, 10, 32),
    c,
    [at[0] + 0.25, at[1], at[2]],
    [0, PI / 2, 0],
  );
};
const flame = (g, at, r, l, out, core) => {
  for (const [c, k, w] of [
    [out, 1, 0.035],
    [core, 0.6, 0],
  ])
    put(
      g,
      new T.ConeGeometry(r * k, l * k, 20),
      glow(c),
      [at[0] + (l * k) / 2, at[1], at[2] + (k < 1 ? 0.12 : 0)],
      [0, 0, -PI / 2],
      w,
    );
};
const MOTORS = {
  ""(g) {
    engine(g, "#7f8cab", { cap: "#b4c0da" });
    nozzle(g, [0.78, 0, 0]);
  },
  jets(g, c) {
    engine(g, c, { fins: 3 });
    for (const y of [0.34, -0.34]) {
      nozzle(g, [0.75, y, 0.1], 0.3, "#5b6580");
      flame(g, [1.0, y, 0.1], 0.24, 0.85, "#ff5630", "#ffe45a");
    }
    for (const s of [-1, 1])
      put(
        g,
        slab(
          (q) =>
            poly(q, [
              [0, 0],
              [0.75, 0],
              [0.1, 0.5],
              [-0.15, 0.5],
            ]),
          0.06,
        ),
        "#ff5630",
        [-0.6, s * 0.52, 0.1],
        [s < 0 ? PI : 0, 0, 0],
      );
  },
  coolers(g, c) {
    engine(g, "#4a90d8", { fins: 7, cap: "#dff6ff" });
    nozzle(g, [0.78, 0, 0], 0.36, c);
    // Ice grows on it.
    for (const [x, y, z, s, t] of [
      [-0.7, 0.72, 0.3, 0.3, 0.3],
      [-0.42, 0.86, 0.2, 0.42, 0],
      [-0.1, 0.76, 0.3, 0.32, -0.35],
      [1.12, 0.1, 0.25, 0.24, -1.4],
      [1.1, -0.2, 0.3, 0.18, -1.8],
    ]) {
      const q = put(g, new T.OctahedronGeometry(s), c, [x, y, z], [0, 0.5, t]);
      q.scale.set(0.5, 1.15, 0.5);
    }
    for (let k = 0; k < 3; k++)
      put(
        g,
        box(0.8, 0.1, 0.05, 0.02),
        glow("#ffffff"),
        [-0.27, 0, 0.76],
        [0, 0, (k * PI) / 3],
        0.03,
      );
  },
  storm(g, c) {
    engine(g, "#4a3a86", { fins: 4, cap: c });
    nozzle(g, [0.78, 0, 0], 0.4, "#6d5ab8");
    put(
      g,
      slab(BOLT, 0.12, 0.03),
      glow("#ffe45a"),
      [-0.25, 0.04, 0.82],
      [0, 0, 0],
      0.06,
    ).scale.setScalar(1.35);
    for (const s of [1, -1])
      put(
        g,
        tube(
          [
            V(1.0, s * 0.3, 0.1),
            V(1.3, s * 0.52, 0.1),
            V(1.36, s * 0.26, 0.1),
            V(1.72, s * 0.46, 0.1),
          ],
          0.045,
        ),
        glow("#ffe45a"),
      );
  },
};

// --------------------------------------------------------------- boots
// The skate itself (src/characters/kicks.js), its toes to the right: one mesh for
// each of its colours.
function kick(g, plate, brace, rolls) {
  const k = new Skate({ x: 0, z: -0.082, wide: 0.068, deep: 0.078 }, 1, {
      plate,
      brace,
    }).build(rolls),
    sets = new Map(),
    c = new T.Color();
  for (let i = 0; i < k.index.length; i += 3) {
    const o = k.index[i] * 4,
      key = k.color.slice(o, o + 4).join();
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(...k.index.slice(i, i + 3));
  }
  for (const [key, index] of sets) {
    const q = new T.BufferGeometry(),
      [r, gr, b, kind] = key.split(",").map(Number);
    q.setAttribute("position", new T.Float32BufferAttribute(k.at, 3));
    q.setAttribute("normal", new T.Float32BufferAttribute(k.normal, 3));
    q.setIndex(index);
    const flat = q.toNonIndexed();
    flat
      .rotateY(PI / 2)
      .scale(4.9, 4.9, 4.9)
      .translate(0.14, -0.95, 0);
    c.setRGB(r, gr, b);
    put(
      g,
      flat,
      kind === 0.5 ? glow("#5cf0ff") : paint(c.clone()),
      [0, 0, 0],
      [0, 0, 0],
      kind === 0.5 || index.length < 200 ? 0 : 0.024,
    );
  }
}
function boot(g, c, { trim = DARK } = {}) {
  kick(g, c, trim, false);
}
const BOOTS = {
  "": (g) => boot(g, "#8b97b6", { trim: "#56628a" }),
  springs(g, c) {
    boot(g, c, { sole: DARK });
    for (const x of [-0.52, 0.78]) {
      const q = [];
      for (let k = 0; k <= 60; k++) {
        const t = (k / 60) * PI * 2 * 3.5;
        q.push(V(x + cos(t) * 0.24, -0.78 - (k / 60) * 0.55, sin(t) * 0.24));
      }
      put(g, tube(q, 0.055, 160), "#e6ecfa", [0, 0, 0], [0, 0, 0], 0.03);
    }
    put(g, box(2.0, 0.13, 0.8, 0.05), STEEL, [0.14, -1.4, 0]);
  },
  hammers(g, c) {
    boot(g, c, { trim: "#3a4158", sole: "#5b6580" });
    put(g, box(0.62, 0.72, 1.05, 0.08), "#a9b5cf", [1.12, -0.32, 0]);
    put(g, box(0.16, 0.86, 1.16, 0.05), "#ffc029", [0.84, -0.32, 0]);
    for (const y of [-0.12, -0.5])
      put(
        g,
        new T.SphereGeometry(0.06, 12, 10),
        DARK,
        [1.14, y, 0.55],
        [0, 0, 0],
        0,
      );
  },
  cloudstep(g, c) {
    boot(g, "#f4f8ff", { trim: c, sole: "#7a8fd0", buckle: "#ffe45a" });
    for (const [x, y, r] of [
      [-0.85, -0.98, 0.26],
      [-0.42, -0.9, 0.34],
      [0.1, -0.98, 0.32],
      [0.6, -0.9, 0.35],
      [1.08, -0.99, 0.26],
    ])
      put(g, new T.SphereGeometry(r, 22, 16), "#dff1ff", [x, y, 0.15]);
    // A wing at the ankle.
    for (let k = 0; k < 4; k++)
      put(
        g,
        slab(
          (s) => {
            s.moveTo(0, -0.08);
            s.quadraticCurveTo(0.3, 0.26, 0.95 - k * 0.15, 0.16);
            s.quadraticCurveTo(0.6, -0.14, 0, -0.08);
          },
          0.05,
          0.025,
        ),
        k % 2 ? c : "#ffffff",
        [-0.62, 0.42 - k * 0.12, 0.52 + k * 0.03],
        [0, 0, 2.15 + k * 0.26],
      );
  },
};
const KC = { "01": (g) => kick(g, "#efe6d6", "#ff7a1a", true) };
const SET = {
  wheels: WHEELS,
  frame: FRAMES,
  motor: MOTORS,
  boots: BOOTS,
  kc: KC,
};
const VIEW = {
  wheels: [-0.6, 0.28],
  frame: [-0.42, 0.24],
  motor: [-0.5, 0.26],
  boots: [-0.5, 0.16],
  kc: [-0.35, 0.14],
};

window.drawParts = (W, H) => {
  const renderer = new T.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    }),
    out = {};
  renderer.setSize(W * 4, H * 4, false);
  for (const [slot, all] of Object.entries(SET))
    for (const [id, make] of Object.entries(all)) {
      const scene = new T.Scene(),
        g = new T.Group();
      make(g, PARTS[id]?.color);
      g.rotation.set(VIEW[slot][1], VIEW[slot][0], 0);
      scene.add(g, new T.AmbientLight("#b9c2ff", 0.75));
      const sun = new T.DirectionalLight("#fff6e6", 3.1);
      sun.position.set(-2, 3.2, 4);
      scene.add(sun);
      const b = new T.Box3().setFromObject(g),
        c = b.getCenter(V()),
        s = b.getSize(V()),
        half = Math.max(s.y / 2, (s.x / 2) * (H / W)) * 1.04,
        cam = new T.OrthographicCamera(
          (-half * W) / H,
          (half * W) / H,
          half,
          -half,
          0.1,
          40,
        );
      cam.position.set(c.x, c.y, 20);
      renderer.render(scene, cam);
      const small = document.createElement("canvas");
      // The whole skate is shown large.
      const k = slot === "kc" ? 2.5 : 1;
      small.width = W * k;
      small.height = H * k;
      const pen = small.getContext("2d");
      pen.scale(k, k);
      pen.imageSmoothingQuality = "high";
      pen.drawImage(renderer.domElement, 0, 0, W, H);
      // Shine from above and depth below, on what is drawn only.
      const sheen = pen.createLinearGradient(W * 0.2, 0, W * 0.5, H);
      sheen.addColorStop(0, "#ffffff52");
      sheen.addColorStop(0.42, "#ffffff00");
      sheen.addColorStop(0.6, "#0a102200");
      sheen.addColorStop(1, "#0a10226b");
      pen.globalCompositeOperation = "source-atop";
      pen.fillStyle = sheen;
      pen.fillRect(0, 0, W, H);
      out[slot + (id ? "-" + id : "")] = small.toDataURL("image/webp", 0.9);
    }
  return out;
};
