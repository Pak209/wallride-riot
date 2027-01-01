// Draws the current arena from the collision data in core/world.js, so art can
// change freely as long as it stays aligned with it. Colours and scenery come
// from themes.js. Everything static is merged or instanced: a whole arena
// costs about thirty draw calls.
import * as T from "three";
import {
  boxes,
  rails,
  wedges,
  pads,
  tags,
  gates,
  baseAt,
  groundAt,
  BANK,
  LIMIT,
  near as nearTo,
  PERIMETER_TOP,
  wedgeTop,
} from "../core/world.js";
import { RACE, VEIL } from "../core/config.js";
import { THEMES } from "./themes.js";
import { faint, sheer } from "./veil.js";
import {
  INK,
  CREAM,
  CYAN,
  LIME,
  paint,
  rnd,
  reseed,
  Quads,
  Cubes,
  glow,
} from "./paint.js";
const { sin, cos, abs, max, min, PI, round, hypot, atan2 } = Math;

function sky(scene, K) {
  const g = new T.SphereGeometry(230, 24, 14),
    c = [],
    stops = K.stops.map(([h, k]) => [h, new T.Color(k)]),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i) / 230;
    let k = 0;
    while (k < stops.length - 2 && h > stops[k + 1][0]) k++;
    const [a, ca] = stops[k],
      [b, cb] = stops[k + 1],
      q = ca.clone().lerp(cb, min(1, max(0, (h - a) / (b - a))));
    c.push(q.r, q.g, q.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  scene.add(
    new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.BackSide,
        fog: false,
        depthWrite: false,
      }),
    ),
  );
  const s = [];
  for (let i = 0; i < K.stars; i++) {
    const a = rnd() * PI * 2,
      e = 0.28 + rnd() * 1.2;
    s.push(220 * cos(e) * sin(a), 220 * sin(e), 220 * cos(e) * cos(a));
  }
  const pts = new T.BufferGeometry();
  pts.setAttribute("position", new T.Float32BufferAttribute(s, 3));
  scene.add(
    new T.Points(
      pts,
      new T.PointsMaterial({
        color: 0xffe9ff,
        size: 2,
        sizeAttenuation: false,
        fog: false,
      }),
    ),
  );
  // One huge moon or sun to the north, so directions are always readable.
  const D = K.disc;
  const moon = new T.Mesh(
    new T.CircleGeometry(1, 48),
    new T.MeshBasicMaterial({
      fog: false,
      map: paint(256, 256, (g) => {
        g.fillStyle = D.color;
        g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 14; i++) {
          g.fillStyle = D.spot;
          g.beginPath();
          g.arc(rnd() * 256, rnd() * 256, 8 + rnd() * 26, 0, 7);
          g.fill();
        }
      }),
    }),
  );
  moon.scale.setScalar(D.size);
  moon.position.set(...D.at);
  moon.lookAt(0, 0, 0);
  const halo = new T.Mesh(
    new T.RingGeometry(1, 1.5, 48),
    glow({ color: D.halo, opacity: 0.22 }),
  );
  halo.scale.setScalar(D.size);
  halo.position.copy(moon.position);
  halo.lookAt(0, 0, 0);
  scene.add(moon, halo);
}

// Is what stands here a prop? The camera keeps clear of walls and roofs, but it
// knows nothing of lamps, trees and lanterns, and thin posts and beams come and
// go too fast for it. Props are drawn apart, and seen through where they stand
// between the lens and the player.
const slim = (b) =>
  [b.hx * 2, b.hz * 2, b.top - b.base].sort((p, q) => p - q)[1] <= VEIL.thin;
function prop(x, y, z) {
  const g = VEIL.near;
  if (max(abs(x), abs(z)) > LIMIT) return false;
  const by = nearTo(x, z, g);
  return ![...by.boxes, ...by.wedges].some(
    (b) =>
      abs(x - b.x) < b.hx + g &&
      abs(z - b.z) < b.hz + g &&
      (b.wedge
        ? y < wedgeTop(b, x, z) + g
        : y > b.base - g && y < b.top + g && !slim(b)),
  );
}

// A tower that stands in a lower building has a face in the same plane as that
// one's, and the two would flicker. So its walls are drawn a little further in,
// and once more where a third one shares the plane: by so many metres that
// neither walls (.01 off a box) nor painted bands (.05) meet. The bands of
// neighbours reach round each other's corner: those differ by a few millimetres.
const INWARD = [0, 0.02, 0.08];
const recesses = (list) =>
  list.map((b, i) => {
    const flush = (o, k, w, along) =>
      min(b[along] + b[w], o[along] + o[w]) -
        max(b[along] - b[w], o[along] - o[w]) >
        0.05 &&
      [1, -1].some(
        (s) => abs(b[k] + s * b["h" + k] - o[k] - s * o["h" + k]) < 0.004,
      );
    return INWARD[
      list.filter(
        (o, j) =>
          (o.top < b.top || (o.top === b.top && j < i)) &&
          min(o.top, b.top) - max(o.base, b.base) > 0.05 &&
          (flush(o, "x", "hz", "z") || flush(o, "z", "hx", "x")),
      ).length
    ];
  });

// Blocks that are lit and blocks that shine, in one material: one that shines has
// SHINES added to its red. Fog does not dim those.
const SHINES = 8;
function blocks(material) {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (s) => {
    before(s);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vShines;")
      .replace(
        "#include <color_vertex>",
        `#include <color_vertex>
        vShines = step(${(SHINES / 2).toFixed(1)}, vColor.r);
        vColor.r -= ${SHINES.toFixed(1)} * vShines;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vShines;")
      .replace(
        "#include <opaque_fragment>",
        `outgoingLight = mix(outgoingLight, diffuseColor.rgb, vShines);
        #include <opaque_fragment>`,
      )
      .replace(
        "#include <fog_fragment>",
        `#ifdef USE_FOG
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor,
            smoothstep(fogNear, fogFar, vFogDepth) * (1.0 - vShines));
        #endif`,
      );
  };
  material.customProgramCacheKey = () =>
    "blocks" + (material.alphaToCoverage ? " thin" : "");
  return material;
}
// Loose things that are too small to be made out from far off. Asked for a few at
// a time; what hides them leaves `visible` to whoever made them.
const DOTS = { times: 60, least: 50, large: 20 };
function dots(scene, but) {
  const all = [],
    ball = new T.Sphere();
  scene.updateMatrixWorld(true);
  const look = (o) => {
    if (o === but) return;
    if (o.isMesh && o.frustumCulled && !o.isInstancedMesh && !o.isBatchedMesh) {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
      if (ball.radius < DOTS.large)
        all.push({
          o,
          mask: o.layers.mask,
          reach: max(DOTS.least, ball.radius * DOTS.times),
        });
    }
    o.children.forEach(look);
  };
  look(scene);
  let turn = 0;
  return (eye) => {
    turn = (turn + 1) % 6;
    for (let i = turn; i < all.length; i += 6) {
      const { o, mask, reach } = all[i],
        e = o.matrixWorld.elements;
      o.layers.mask =
        hypot(e[12] - eye.x, e[13] - eye.y, e[14] - eye.z) < reach ? mask : 0;
    }
  };
}

// Draws one arena in the chosen theme. Returns `update`, called every drawn
// frame with the live match, `leave`, which takes it out of the
// picture, and `dispose`, which frees it once the next arena stands.
export function buildCity(root, map) {
  const theme = THEMES[map.id],
    NEON = theme.neon,
    scene = new T.Group(),
    two = T.DoubleSide;
  root.add(scene);
  reseed();
  root.background = new T.Color(theme.sky.background);
  root.fog = new T.Fog(...theme.sky.fog);
  // Larger than the map by far, also when that is large itself.
  const heaven = new T.Group();
  heaven.scale.setScalar(min(2.4, max(1, LIMIT / 68)));
  scene.add(heaven);
  sky(heaven, theme.sky);
  // First of all, for it is nearer than the far end of a large map.
  for (const o of heaven.children) o.renderOrder = -4;
  const [skyC, groundC, amount, sunC, sun] = theme.light,
    key = new T.DirectionalLight(sunC, sun);
  key.position.set(8, 12, -6);
  scene.add(new T.HemisphereLight(skyC, groundC, amount), key);
  const ride = new Quads(),
    ramps = new Quads(),
    tiled = new Quads(),
    roofs = new Quads(),
    banks = new Quads(),
    board = new Quads(),
    ads = new Quads(),
    crates = new Quads(),
    hull = new Quads(),
    walls = [0, 1, 2, 3].map(() => new Quads()),
    solid = new Cubes(),
    neon = new Cubes(),
    pools = new Cubes(),
    large = LIMIT > 200, // drawn by parts, as paint.js says
    sights = []; // whatever has to know where the lens is
  const sign = (i, a, b, y0, y1) => {
    const u = (i % 4) / 4,
      v = i < 4 ? 0.5 : 0;
    ads.add(
      [a[0], y0, a[1]],
      [b[0], y0, b[1]],
      [b[0], y1, b[1]],
      [a[0], y1, a[1]],
      u + 0.25,
      v + 0.5,
      0xffffff,
      1,
      u,
      v,
    );
  };
  const edges = (b, y, color, t = 0.13) => {
    for (const s of [-1, 1]) {
      neon.add(color, b.x + s * b.hx, y, b.z, t, t, b.hz * 2 + t);
      neon.add(color, b.x, y, b.z + s * b.hz, b.hx * 2 + t, t, t);
    }
  };

  // ------------------------------------------------------------- buildings
  const recess = recesses(boxes);
  boxes.forEach((b, i) => {
    if (theme.here?.has(b.kind)) return; // drawn by the theme itself
    const tint = NEON[i % 4];
    const mid = (b.top + b.base) / 2,
      tall = b.top - b.base,
      block = (color, grow = 0) =>
        solid.add(color, b.x, mid, b.z, b.hx * 2 + grow, tall, b.hz * 2 + grow);
    if (b.kind === "pillar" || b.kind === "post") {
      block(theme.deck[1]);
      if (b.kind === "pillar")
        neon.add(
          NEON[1],
          b.x,
          2.4,
          b.z,
          b.hx * 2 + 0.06,
          0.12,
          b.hz * 2 + 0.06,
        );
      return;
    }
    if (b.kind === "torii") {
      // A curved top beam over a straight one.
      block(theme.deck[1]);
      solid.add(INK, b.x, b.top - 0.02, b.z, b.hx * 2 + 0.7, 0.16, 1.15);
      solid.add(
        theme.deck[0],
        b.x,
        b.base - 0.75,
        b.z,
        b.hx * 2 - 1.6,
        0.34,
        0.4,
      );
      neon.add(NEON[0], b.x, b.base + 0.4, b.z, 1.3, 0.62, 1.06);
      return;
    }
    if (b.kind === "gantry") {
      block(theme.deck[1]);
      edges(b, b.base + 0.06, NEON[0], 0.1);
      return;
    }
    if (b.kind === "overpass" || b.kind === "pier") {
      block(theme.deck[0]);
      return;
    }
    if (b.kind === "slab" || b.kind === "billboard") {
      block(theme.slab || INK);
      const y0 = max(b.base, baseAt(b.x, b.z)) + 0.15,
        y1 = b.top - 0.15;
      for (const s of [-1, 1]) {
        const x = b.x + s * (b.hx + 0.02);
        ride.add(
          [x, y0, b.z + s * b.hz],
          [x, y0, b.z - s * b.hz],
          [x, y1, b.z - s * b.hz],
          [x, y1, b.z + s * b.hz],
          round(b.hz / 5),
          b.kind === "slab" ? 2 : 1,
          0xffffff,
        );
      }
      edges(b, b.top - 0.04, b.kind === "slab" ? NEON[0] : NEON[1]);
      if (b.base) {
        edges(b, b.base + 0.04, NEON[2]);
        for (const s of [-1, 1])
          solid.add(
            INK,
            b.x,
            b.base / 2,
            b.z + s * (b.hz - 0.4),
            0.16,
            b.base,
            0.16,
          );
      }
      return;
    }
    const foot = baseAt(b.x, b.z - b.hz);
    if (b.kind === "container") {
      // Stacked boxes, each its own colour.
      const n = round(b.top / 2.8);
      for (let k = 0; k < n; k++)
        crates.sides(
          b,
          (b.top * k) / n,
          (b.top * (k + 1)) / n - 0.05,
          0.01 - recess[i],
          12,
          b.top / n,
          theme.crates[(i * 5 + k * 2) % theme.crates.length],
          0.8,
        );
    } else if (b.kind === "hull")
      hull.sides(b, 0, b.top, 0.01 - recess[i], 6, 6, 0xffffff, 1);
    else {
      // Real buildings: windows above, a painted band at riding height.
      walls[i % 4].sides(b, 0, b.top, 0.01 - recess[i], 8, 8, 0xffffff, 0.5);
      ride.sides(
        b,
        foot + 0.9,
        min(foot + 2.5, b.top - 0.6),
        0.05 - recess[i] + 0.002 * (i % 7),
        8,
        1.6,
        0xffffff,
      );
    }
    const y = b.top + 0.012;
    roofs.add(
      [b.x - b.hx, y, b.z + b.hz],
      [b.x + b.hx, y, b.z + b.hz],
      [b.x + b.hx, y, b.z - b.hz],
      [b.x - b.hx, y, b.z - b.hz],
      b.hx / 2,
      b.hz / 2,
      b.kind === "container"
        ? theme.crates[
            (i * 5 + round(b.top / 2.8) * 2 - 2) % theme.crates.length
          ]
        : theme.roofs[i % 4],
    );
    edges(b, b.top - 0.04, tint, 0.16);
    if (b.kind === "hall" || b.kind === "pagoda") {
      // Eaves: a dark rim, gold tips and rafters under the edge.
      for (const s of [-1, 1]) {
        solid.add(
          0x22565a,
          b.x + s * (b.hx + 0.14),
          b.top - 0.18,
          b.z,
          0.3,
          0.26,
          b.hz * 2 + 0.6,
        );
        solid.add(
          0x22565a,
          b.x,
          b.top - 0.18,
          b.z + s * (b.hz + 0.14),
          b.hx * 2 + 0.6,
          0.26,
          0.3,
        );
        for (const e of [-1, 1])
          neon.add(
            NEON[0],
            b.x + s * (b.hx + 0.2),
            b.top + 0.06,
            b.z + e * (b.hz + 0.2),
            0.34,
            0.34,
            0.34,
          );
      }
    }
    if (
      b.kind === "container" ||
      b.kind === "hull" ||
      b.kind === "hall" ||
      b.kind === "pagoda"
    )
      return;
    // Signs sit flush above riding height on tall fronts.
    if (b.top - foot > 5.5) {
      const w = min(b.hx * 0.8, 4),
        y1 = b.top - 0.5,
        y0 = max(foot + 3, y1 - w * 0.95);
      const zf = b.z - b.hz - 0.07,
        zb = b.z + b.hz + 0.07;
      sign(i % 8, [b.x + w, zf], [b.x - w, zf], y0, y1);
      sign((i + 3) % 8, [b.x - w, zb], [b.x + w, zb], y0, y1);
    }
  });
  // Bridge decks: lanes and a lit edge on both sides.
  for (const b of boxes) {
    if (b.kind !== "overpass") continue;
    const ends = boxes.filter((p) => p.kind === "pier" && p.z === b.z),
      x0 = min(b.x - b.hx, ...ends.map((p) => p.x - p.hx)),
      x1 = max(b.x + b.hx, ...ends.map((p) => p.x + p.hx)),
      w = x1 - x0,
      y = b.top + 0.015;
    roofs.add(
      [x0, y, b.z + b.hz],
      [x1, y, b.z + b.hz],
      [x1, y, b.z - b.hz],
      [x0, y, b.z - b.hz],
      w / 4,
      b.hz / 2,
      theme.roofs[0],
    );
    for (let x = x0 + 3; x < x1 - 2; x += 6)
      solid.add(NEON[0], x, y + 0.005, b.z, 2.6, 0.02, 0.16);
    for (const s of [-1, 1])
      neon.add(
        NEON[2],
        (x0 + x1) / 2,
        (b.top + b.base) / 2,
        b.z + s * (b.hz + 0.03),
        w,
        0.16,
        0.06,
      );
    for (let x = b.x - b.hx + 4; x < b.x + b.hx - 1; x += 8)
      neon.add(0xbfe9ff, x, b.base - 0.03, b.z, 2.4, 0.05, 0.3); // lights underneath
  }

  // ------------------------------------------------------------- ramps
  for (const w of wedges) {
    if (theme.here?.has(w.kind)) continue;
    const alongX = w.axis === "x",
      half = alongX ? w.hx : w.hz,
      side = alongX ? w.hz : w.hx,
      e = 0.02;
    // (along, across) in the ramp's own frame.
    const at = (l, c, y) =>
      alongX ? [w.x + l, y, w.z + c] : [w.x + c, y, w.z + l];
    const lo = -w.s * half,
      hi = w.s * half;
    (w.kind === "roof" ? tiled : ramps).add(
      at(lo, -side, e),
      at(lo, side, e),
      at(hi, side, w.top + e),
      at(hi, -side, w.top + e),
      max(1, round(side / 1.5)),
      max(1, round(half / 1.5)),
    );
    for (const c of [-side, side]) {
      const i = ride.p.length / 3;
      ride.add(
        at(lo, c, 0),
        at(hi, c, 0),
        at(hi, c, w.top),
        at(lo, c, 0),
        round(half / 3),
        1,
      );
      ride.uv.splice(i * 2 + 6, 6, 0, 0, 0, 0, 0, 0);
      const len = hypot(w.top, half * 2),
        tilt = new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 0, 1),
          new T.Vector3(
            alongX ? (w.s * half * 2) / len : 0,
            w.top / len,
            alongX ? 0 : (w.s * half * 2) / len,
          ),
        ),
        m = at(0, c, w.top / 2);
      neon.add(NEON[1], m[0], m[1], m[2], 0.12, 0.12, len, tilt);
    }
  }

  // ------------------------------------------------------------- perimeter
  const N = 9,
    edge = LIMIT + 0.45;
  // A floor with its own shape carries the banks in one mesh instead.
  for (let k = 0; k < N && !map.terrain && BANK.height; k++) {
    const d0 = BANK.from + ((edge - BANK.from) * k) / N,
      d1 = BANK.from + ((edge - BANK.from) * (k + 1)) / N,
      h0 = baseAt(d0, 0) + 0.015,
      h1 = baseAt(d1, 0) + 0.015;
    for (let s = 0; s < 4; s++) {
      const at = (u, d, h) =>
        [
          [u, h, d],
          [d, h, -u],
          [-u, h, -d],
          [-d, h, u],
        ][s];
      banks.add(
        at(-d0, d0, h0),
        at(d0, d0, h0),
        at(d1, d1, h1),
        at(-d1, d1, h1),
        1,
        1,
        k === N - 1 ? NEON[1] : k === 4 ? NEON[0] : theme.banks[k % 2 ? 0 : 1],
      );
    }
  }
  const FAR = [0, 1, 2, 3].map(() => new Quads());
  const low = map.terrain || !BANK.height ? 0 : 2.3,
    parts = max(1, round((edge * 2) / 34.2));
  for (let s = 0; s < 4; s++) {
    const at = (u, d) =>
      [
        [u, d],
        [d, -u],
        [-u, -d],
        [-d, u],
      ][s];
    for (let k = 0; k < parts; k++) {
      const a = at(edge - (k * edge * 2) / parts, edge),
        b = at(edge - ((k + 1) * edge * 2) / parts, edge);
      board.add(
        [a[0], low, a[1]],
        [b[0], low, b[1]],
        [b[0], PERIMETER_TOP, b[1]],
        [a[0], PERIMETER_TOP, a[1]],
      );
    }
    const c = at(0, edge),
      flat = s % 2 === 0;
    if (map.ceiling) continue; // a hall has no fence on its walls
    for (const [y, col] of [
      [PERIMETER_TOP, NEON[2]],
      [PERIMETER_TOP + 1.4, theme.steel],
      [PERIMETER_TOP + 2.8, theme.steel],
    ])
      (y === PERIMETER_TOP ? neon : solid).add(
        col,
        c[0],
        y,
        c[1],
        flat ? edge * 2 : 0.12,
        0.12,
        flat ? 0.12 : edge * 2,
      );
    for (let u = -LIMIT; u <= LIMIT; u += 8.5) {
      const q = at(u, edge);
      solid.add(theme.steel, q[0], PERIMETER_TOP + 1.4, q[1], 0.12, 2.8, 0.12);
    }
  }

  // ------------------------------------------------------------- rails
  const fwd = new T.Vector3(0, 0, 1),
    q = new T.Quaternion(),
    d = new T.Vector3();
  for (const r of rails) {
    d.set(r.dx, r.dy, r.dz);
    q.setFromUnitVectors(fwd, d);
    const at = (k) => [
      r.ax + (r.bx - r.ax) * k,
      r.ay + (r.by - r.ay) * k,
      r.az + (r.bz - r.az) * k,
    ];
    const [x, y, z] = at(0.5);
    const thin = r.kind === "cable" ? 0.11 : 0.16;
    neon.add(
      r.kind === "cable" ? (theme.cable ?? LIME) : NEON[0],
      x,
      y - 0.03,
      z,
      thin,
      0.1,
      r.len,
      q,
    );
    if (r.kind === "street") {
      solid.add(INK, x, y - 0.14, z, 0.16, 0.14, r.len, q);
      for (let k = 0; k <= 6; k++) {
        const p = at(0.03 + (k * 0.94) / 6);
        solid.add(INK, p[0], p[1] - 0.45, p[2], 0.1, 0.9, 0.1);
      }
    } else if (r.kind === "coping") {
      for (let k = 0; k <= 4; k++) {
        const p = at(0.02 + (k * 0.96) / 4);
        solid.add(INK, p[0], p[1] - 0.1, p[2], 0.08, 0.14, 0.08);
      }
    } else if (r.kind === "cable") {
      // Lanterns hang from the cables so they read from the plaza.
      const n = Math.floor(r.len / 2.6);
      for (let k = 1; k < n; k++) {
        const p = at(k / n);
        neon.add(NEON[k % 3], p[0], p[1] - 0.45, p[2], 0.3, 0.42, 0.3);
      }
    }
  }

  // ------------------------------------------------------------- scenery
  const animate = theme.scenery({
    theme,
    scene,
    solid,
    neon,
    pools,
    sights,
    far: FAR,
    at: (s, u, d) =>
      [
        [u, d],
        [d, -u],
        [-u, -d],
        [-d, u],
      ][s],
  });

  // Small things a map puts about itself. They are looks only: nobody hits them.
  for (const [kind, x, z] of map.props || []) {
    const y = groundAt(x, z, 99);
    if (kind === "lamp") {
      solid.add(theme.steel, x, y + 2.3, z, 0.12, 4.6, 0.12);
      neon.add(theme.bulb, x, y + 4.7, z, 0.5, 0.26, 0.5);
      pools.add(theme.pool, x, y + 0.04, z, 4.6, 1, 4.6);
    } else if (kind === "vent") {
      solid.add(theme.steel, x, y + 0.5, z, 1.2, 1, 1.4);
      solid.add(INK, x, y + 1.04, z, 0.85, 0.08, 1);
    } else if (kind === "tank") {
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          solid.add(theme.steel, x + a, y + 1.5, z + b, 0.2, 3, 0.2);
      solid.add(theme.roofs[1], x, y + 4.2, z, 3, 2.6, 3);
      neon.add(NEON[2], x, y + 5.6, z, 3.1, 0.15, 3.1);
    } else if (kind === "mast") {
      solid.add(theme.steel, x, y + 4, z, 0.2, 8, 0.2);
      neon.add(0xff3a3a, x, y + 8, z, 0.5, 0.5, 0.5);
    } else if (kind === "tree") {
      const [a, b] = theme.leaves;
      solid.add(0x5a3a30, x, y + 1.6, z, 0.35, 3.2, 0.35);
      solid.add(a, x, y + 3.7, z, 2.3, 1.5, 2.3);
      solid.add(b, x + 0.4, y + 4.7, z - 0.3, 1.5, 1.1, 1.5);
    }
  }

  // ------------------------------------------------------------- meshes
  const flat = (texture) =>
      new T.MeshBasicMaterial({ map: texture, side: two }),
    draw = (quads, material, reach) =>
      quads.p.length &&
      (large
        ? sights.push(quads.squares(scene, material(), reach))
        : quads.mesh(scene, material()));
  const maps = theme.facades();
  walls.forEach((w, i) => draw(w, () => flat(maps[i])));
  FAR.forEach((w, i) => draw(w, () => flat(maps[i]), 680));
  draw(ride, () => flat(theme.ride()));
  draw(ramps, () => flat(theme.ramp()));
  draw(tiled, () => flat(theme.tiles()));
  draw(crates, () => flat(theme.ribs()));
  draw(hull, () => flat(theme.plates()));
  draw(roofs, () => flat(theme.roof()));
  draw(banks, () => new T.MeshBasicMaterial({ side: two }));
  draw(board, () => flat(theme.board()));
  draw(ads, () => flat(theme.signs()));
  const lit = () => new T.MeshStandardMaterial(),
    plain = () => new T.MeshBasicMaterial({ fog: false });
  if (large) {
    for (const c of neon.c) c.r += SHINES;
    for (const k of ["m", "c"])
      for (const q of neon[k].splice(0)) solid[k].push(q);
    const loose = solid.split(prop);
    sights.push(
      solid.squares(scene, blocks(lit())),
      loose.squares(scene, blocks(sheer(lit()))),
    );
  } else
    for (const [cubes, material] of [
      [solid, lit],
      [neon, plain],
    ]) {
      const loose = cubes.split(prop);
      if (cubes.m.length) cubes.mesh(scene, material());
      if (loose.m.length) loose.mesh(scene, sheer(material()));
    }
  const disc = new T.CircleGeometry(1, 28).rotateX(-PI / 2);
  if (pools.m.length) {
    const light = glow({
      opacity: 0.5,
      map: paint(
        128,
        128,
        (g) => {
          const k = g.createRadialGradient(64, 64, 4, 64, 64, 64);
          k.addColorStop(0, "#ffffff");
          k.addColorStop(1, "#000000");
          g.fillStyle = k;
          g.fillRect(0, 0, 128, 128);
        },
        false,
      ),
    });
    if (large) sights.push(pools.around(scene, light, 130, disc));
    else pools.mesh(scene, light, disc);
  }
  const plan = theme.floor(),
    half = map.plan || LIMIT;
  plan.flipY = false;
  const floor = new T.Mesh(ground(map), new T.MeshBasicMaterial({ map: plan }));
  // Match the canvas: +z runs down the picture.
  const uv = floor.geometry.attributes.uv,
    pos = floor.geometry.attributes.position,
    // Slopes facing away from the sun are a little darker.
    shade = new Float32Array(pos.count * 3).fill(1);
  for (let i = 0; i < uv.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    uv.setXY(i, x / (half * 2) + 0.5, z / (half * 2) + 0.5);
    if (map.terrain) {
      const fall =
        (baseAt(x + 0.4, z) - baseAt(x - 0.4, z)) * 0.28 +
        (baseAt(x, z + 0.4) - baseAt(x, z - 0.4)) * 0.16;
      shade.fill(
        1 - max(0, min(0.4, 0.16 * (fall !== 0) + fall)),
        i * 3,
        i * 3 + 3,
      );
    }
  }
  floor.geometry.setAttribute("color", new T.BufferAttribute(shade, 3));
  floor.material.vertexColors = true;
  // Before whatever a theme paints over it.
  if (large) floor.renderOrder = -2;
  scene.add(floor);
  const wide = LIMIT * 2 + (theme.horizon ? 0 : 324),
    beyond = new T.Mesh(
      new T.PlaneGeometry(wide, wide).rotateX(-PI / 2),
      new T.MeshBasicMaterial({ color: theme.ground }),
    );
  beyond.position.y = -0.15;
  if (large) beyond.renderOrder = -3;
  scene.add(beyond);

  // ------------------------------------------------------------- live parts
  const padMap = paint(
    128,
    128,
    (g) => {
      g.fillStyle = "#0d3a4a";
      g.fillRect(0, 0, 128, 128);
      g.strokeStyle = "#19e3f2";
      g.lineWidth = 10;
      g.beginPath();
      g.arc(64, 64, 56, 0, 7);
      g.stroke();
      g.fillStyle = "#e8ffff";
      for (const y of [28, 56]) {
        g.beginPath();
        g.moveTo(64, y);
        g.lineTo(96, y + 32);
        g.lineTo(96, y + 46);
        g.lineTo(64, y + 16);
        g.lineTo(32, y + 46);
        g.lineTo(32, y + 32);
        g.fill();
      }
    },
    false,
  );
  const padDisc = new Cubes(),
    padBeam = new Cubes();
  for (const p of pads) {
    const turn = new T.Quaternion().setFromAxisAngle(
      new T.Vector3(0, 1, 0),
      atan2(p.vx, p.vz) + PI,
    );
    padDisc.add(
      0xffffff,
      p.x,
      p.y + 0.05,
      p.z,
      p.r * 1.15,
      1,
      p.r * 1.15,
      turn,
    );
    padBeam.add(CYAN, p.x, p.y + 1.6, p.z, p.r, 3.2, p.r);
  }
  padDisc.mesh(scene, new T.MeshBasicMaterial({ map: padMap }), disc);
  const tube = new T.CylinderGeometry(1, 0.85, 1, 20, 1, true),
    padGlow = faint(glow({ opacity: 0.2 }));
  padBeam.mesh(scene, padGlow, tube);

  const tagViews = tags.map((t) => {
    const g = new T.Group(),
      m = new T.MeshBasicMaterial({ color: CREAM, side: two, fog: false }),
      light = faint(glow({ color: CREAM, opacity: 0.16 }));
    g.position.set(t.x, t.y, t.z);
    if (t.kind === "wall")
      for (const s of [-1, 1]) {
        const r = new T.Mesh(new T.RingGeometry(0.85, 1.15, 5), m);
        r.position.x = s * 0.56;
        r.rotation.y = (s * PI) / 2;
        g.add(r);
      }
    else {
      const r = new T.Mesh(new T.RingGeometry(1.7, 2, 40).rotateX(-PI / 2), m);
      r.position.y = 0.05;
      g.add(r);
    }
    const star = new T.Mesh(new T.OctahedronGeometry(0.42), m);
    star.position.y = t.kind === "wall" ? 3.2 : 2.6;
    const b = new T.Mesh(
      new T.CylinderGeometry(0.5, 0.5, 26, 12, 1, true),
      light,
    );
    b.position.y = 13;
    g.add(star, b);
    scene.add(g);
    return { t, g, m, light, star };
  });
  const gate = new T.Group(),
    hoop = new T.Mesh(
      new T.TorusGeometry(RACE.radius * 0.72, 0.16, 8, 40),
      new T.MeshBasicMaterial({ color: LIME, fog: false }),
    ),
    post = new T.Mesh(
      new T.CylinderGeometry(0.7, 0.7, 60, 14, 1, true),
      faint(glow({ color: LIME, opacity: 0.2 })),
    );
  post.position.y = 30;
  gate.add(hoop, post);
  scene.add(gate);

  if (large) sights.push(dots(scene, heaven));
  // `practice`: show the next gate of the run. `turf`: show the tags.
  function update(sim, clock, practice, eye, turf = !practice) {
    if (LIMIT > 200 && eye) heaven.position.set(eye.x, 0, eye.z);
    if (animate) animate(clock, sim, eye);
    if (eye) for (const look of sights) look(eye);
    padGlow.opacity = 0.16 + 0.08 * sin(clock * 6);
    for (const v of tagViews) {
      const live = sim.goals && turf;
      v.g.visible = !!live;
      if (!live) continue;
      const q = sim.goals.tags[v.t.id], // the course hangs one elsewhere
        o = q.owner,
        c = o ? o.c : CREAM;
      v.g.position.set(q.x, q.y, q.z);
      v.m.color.setHex(c);
      v.light.color.setHex(c);
      v.light.opacity = o ? 0.26 : 0.13;
      v.star.rotation.y = clock * 2;
    }
    const run = practice && gates.length > 0;
    gate.visible = run;
    if (run && sim.goals) {
      const n = gates[sim.goals.gate];
      gate.position.set(n.x, n.y, n.z);
      hoop.rotation.y = atan2(eye.x - n.x, eye.z - n.z);
      hoop.scale.setScalar(1 + 0.05 * sin(clock * 7));
    }
  }
  const leave = () => root.remove(scene);
  function dispose() {
    leave();
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.isInstancedMesh || o.isBatchedMesh) o.dispose();
      const m = o.material;
      if (m) (m.map && m.map.dispose(), m.dispose());
    });
  }
  return { update, leave, dispose };
}
// The floor. Maps with their own terrain say where the mesh needs vertices.
function ground(map) {
  if (map.hole) {
    // A frame: the theme draws the ground in the middle itself.
    const p = [],
      far = map.plan || LIMIT,
      e = [-far, -map.hole, map.hole, far];
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3; i++) {
        if (i === 1 && j === 1) continue;
        const [a, b, c, d] = [e[i], e[i + 1], e[j], e[j + 1]];
        p.push(a, 0, c, a, 0, d, b, 0, c, b, 0, c, a, 0, d, b, 0, d);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute(
      "uv",
      new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2),
    );
    return g;
  }
  if (!map.terrain)
    return new T.PlaneGeometry(LIMIT * 2, LIMIT * 2).rotateX(-PI / 2);
  const rim = [5.5, 4.5, 3.4, 2.2, 1, 0].map((v) => BANK.from + v),
    lines = (grid) =>
      [
        ...new Set([
          ...rim,
          ...rim.map((v) => -v),
          ...(grid || [-56, -42, -28, -14, 0, 14, 28, 42, 56]),
        ]),
      ].sort((a, b) => a - b),
    both = map.grid && [...map.grid, ...map.grid.map((v) => -v)],
    xs = lines(both),
    zs = lines(map.gridZ),
    p = [],
    ix = [];
  for (const z of zs) for (const x of xs) p.push(x, baseAt(x, z), z);
  for (let j = 0; j < zs.length - 1; j++)
    for (let i = 0; i < xs.length - 1; i++) {
      const a = j * xs.length + i,
        b = a + xs.length;
      ix.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute(
    "uv",
    new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2),
  );
  g.setIndex(ix);
  return g;
}
