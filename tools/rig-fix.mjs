// Rigs a skater anew before it is packed. The auto-rigger's joints were off and
// its weights changed bone between two neighbouring points, or gave a jacket to
// the thigh below it. This throws the weights away and works them out from the
// body itself: the mesh is filled with small cubes, the middle of every bone is
// held, and between them each bone's share spreads through the flesh the way
// heat would. Limbs then divide along their length, so that a slice through one
// follows its bones as one piece, and stiff parts (skates, knee shells, heads
// with their hair) get the same share all over. It changes no shapes, only how
// they follow. Measurements are in bodies.mjs.
//
// Bones it adds: ArmTwist and UpLegTwist (the limb without its twist),
// ForeArmTwist (the forearm with the hand's twist), three finger joints that
// fold together, a thumb of two, and chains for the loose parts: hair, scarf,
// strap and hems, which src/animation/sway.js swings.
import { BODIES } from "./bodies.mjs";
import { sever } from "./sever.mjs";
const { abs, floor, hypot, max, min, round } = Math;
const clamp = (t) => min(1, max(0, t)),
  smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t)),
  mix = (a, b, t) => a + (b - a) * t,
  // Steep at first, then ever gentler: over the bend of a knee this stretches the
  // skin about evenly.
  even = (t) => 1 - (1 - clamp(t)) ** 2;
const CUBE = 0.007;
// The parts that share the body between them before limbs divide.
const [TRUNK, NECK, HEAD, SHOULDER, ARM, LEG] = [0, 1, 2, 3, 5, 7],
  PARTS = 9; // the last three count twice: left, then right

// ---- the mesh: points that share a place are one, whatever their texture seam
function surface(P, index, front) {
  const count = P.length / 3,
    seen = new Map(),
    weld = new Uint32Array(count),
    from = [];
  for (let i = 0; i < count; i++) {
    const k = [0, 1, 2].map((c) => round(P[i * 3 + c] * 1e5)).join();
    if (!seen.has(k)) {
      seen.set(k, from.length);
      from.push(i);
    }
    weld[i] = seen.get(k);
  }
  const n = from.length,
    X = new Float64Array(n * 3),
    N = new Float64Array(n * 3),
    near = Array.from({ length: n }, () => new Map()),
    tri = [];
  // Turned to face +z, so left and right may be the other way round. The
  // bodies are symmetric, and so is all that follows.
  from.forEach((i, k) => {
    X[k * 3] = P[i * 3];
    X[k * 3 + 1] = P[i * 3 + 1];
    X[k * 3 + 2] = P[i * 3 + 2] * front;
  });
  for (let i = 0; i < index.length; i += 3) {
    const t = [0, 1, 2].map((k) => weld[index[i + k]]);
    if (front < 0) t.reverse();
    const [a, b, c] = t.map((p) => p * 3);
    if (a === b || b === c || a === c) continue;
    tri.push(...t);
    const u = [0, 1, 2].map((k) => X[b + k] - X[a + k]),
      v = [0, 1, 2].map((k) => X[c + k] - X[a + k]);
    for (const p of [a, b, c])
      for (let k = 0; k < 3; k++)
        N[p + k] +=
          u[(k + 1) % 3] * v[(k + 2) % 3] - u[(k + 2) % 3] * v[(k + 1) % 3];
    for (let k = 0; k < 3; k++) {
      const p = t[k],
        q = t[(k + 1) % 3],
        d = hypot(...[0, 1, 2].map((c) => X[p * 3 + c] - X[q * 3 + c]));
      near[p].set(q, d);
      near[q].set(p, d);
    }
  }
  for (let i = 0; i < n * 3; i += 3) {
    const l = hypot(N[i], N[i + 1], N[i + 2]) || 1;
    for (let c = 0; c < 3; c++) N[i + c] /= l;
  }
  return { n, count, weld, from, X, N, near, tri };
}

// ---- the flesh: cubes inside the mesh, each with its six neighbours
function flesh({ n, X, N, tri }, body) {
  const lo = [0, 1, 2].map(
      (c) => X.reduce((m, x, i) => (i % 3 === c ? min(m, x) : m), 9) - CUBE * 3,
    ),
    size = [0, 1, 2].map(
      (c) =>
        floor(
          (X.reduce((m, x, i) => (i % 3 === c ? max(m, x) : m), -9) - lo[c]) /
            CUBE,
        ) + 4,
    ),
    [nx, ny, nz] = size,
    full = new Uint8Array(nx * ny * nz),
    id = (i, j, k) => (i * ny + j) * nz + k,
    cell = (x, c) => floor((x - lo[c]) / CUBE),
    mid = (i, c) => lo[c] + (i + 0.5) * CUBE,
    cuts = new Map();
  // Where a line along z goes in and out, for each column of cubes.
  for (let t = 0; t < tri.length; t += 3) {
    const [a, b, c] = [tri[t] * 3, tri[t + 1] * 3, tri[t + 2] * 3],
      xs = [X[a], X[b], X[c]],
      ys = [X[a + 1], X[b + 1], X[c + 1]],
      s = (xs[1] - xs[0]) * (ys[2] - ys[0]) - (xs[2] - xs[0]) * (ys[1] - ys[0]);
    if (!s) continue;
    for (let i = cell(min(...xs), 0); i <= cell(max(...xs), 0); i++)
      for (let j = cell(min(...ys), 1); j <= cell(max(...ys), 1); j++) {
        // A hair beside the middle, so that no line runs along an edge.
        const x = mid(i, 0) + 1.7e-6,
          y = mid(j, 1) + 1.1e-6,
          w = [0, 1, 2].map((k) => {
            const p = (k + 1) % 3,
              q = (k + 2) % 3;
            return ((xs[p] - x) * (ys[q] - y) - (xs[q] - x) * (ys[p] - y)) / s;
          });
        if (min(...w) < 0) continue;
        const z = w[0] * X[a + 2] + w[1] * X[b + 2] + w[2] * X[c + 2],
          key = i * ny + j;
        if (!cuts.has(key)) cuts.set(key, []);
        cuts.get(key).push([z, s < 0 ? 1 : -1]);
      }
  }
  for (const [key, l] of cuts) {
    l.sort((a, b) => a[0] - b[0]);
    let deep = 0;
    for (let q = 0; q < l.length - 1; q++) {
      deep += l[q][1];
      if (deep > 0)
        for (let k = cell(l[q][0], 2); k <= cell(l[q + 1][0], 2); k++)
          if (mid(k, 2) > l[q][0] && mid(k, 2) < l[q + 1][0])
            full[key * nz + k] = 1;
    }
  }
  // Straps and hems are thinner than a cube: the skin counts as flesh.
  for (let i = 0; i < n * 3; i += 3) {
    const p = [0, 1, 2].map((c) => cell(X[i + c] - N[i + c] * 0.002, c));
    full[id(...p)] = 1;
  }
  // A hem hangs over the thigh, not on it, yet has to make way for it. So the
  // narrow gaps around the hips are filled, but not the one between the legs.
  const R = 2,
    { leg, crotch } = body,
    j0 = cell(crotch - 0.12, 1),
    j1 = cell(leg[1] + 0.13, 1),
    wide = new Uint8Array(full.length),
    around = (from, want) => {
      const out = [];
      for (let i = R; i < nx - R; i++) {
        if (abs(mid(i, 0)) > 0.27) continue;
        for (let j = j0; j <= j1; j++)
          for (let k = R; k < nz - R; k++) {
            let hit = false;
            for (let a = -R; a <= R && !hit; a++)
              for (let b = -R; b <= R && !hit; b++)
                for (let c = -R; c <= R && !hit; c++)
                  hit = !!from[id(i + a, j + b, k + c)] === want;
            if (hit === want) out.push(id(i, j, k));
          }
      }
      return out;
    };
  for (const i of around(full, true)) wide[i] = 1;
  for (let i = 0; i < full.length; i++) wide[i] ||= full[i];
  for (const c of around(wide, false)) {
    const x = mid(floor(c / nz / ny), 0),
      y = mid(floor(c / nz) % ny, 1);
    if (abs(x) > 0.022 || y > crotch + 0.03) full[c] = 1;
  }
  const slot = new Int32Array(full.length).fill(-1),
    at = [];
  for (let c = 0; c < full.length; c++)
    if (full[c]) {
      slot[c] = at.length;
      at.push(c);
    }
  const next = new Int32Array(at.length * 6).fill(-1),
    place = new Float64Array(at.length * 3);
  at.forEach((c, q) => {
    const i = floor(c / nz / ny),
      j = floor(c / nz) % ny,
      k = c % nz;
    place.set([mid(i, 0), mid(j, 1), mid(k, 2)], q * 3);
    // Nothing crosses from one leg to the other below the crotch.
    const apart = (di) =>
      mid(j, 1) < crotch && mid(i, 0) > 0 !== mid(i + di, 0) > 0;
    [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ].forEach(([a, b, e], m) => {
      if (!a || !apart(a)) next[q * 6 + m] = slot[id(i + a, j + b, k + e)];
    });
  });
  return { slot, place, next, cell, id, mid, size };
}

// ---- how the parts share the flesh between them
// The middle of each part is held at one; everything between comes to rest at
// the mean of what surrounds it. A collar is held too, partly by the neck.
const COLLAR = PARTS; // a core of its own, but no part
function spread({ place, next }, core, held) {
  const n = place.length / 3,
    W = new Float32Array(n * PARTS),
    open = [];
  for (let i = 0; i < n; i++) {
    const c = core(place[i * 3], place[i * 3 + 1], place[i * 3 + 2]);
    if (c === COLLAR) {
      W[i * PARTS + NECK] = held;
      W[i * PARTS + TRUNK] = 1 - held;
    } else if (c < 0) {
      open.push(i);
      W[i * PARTS] = 1;
    } else W[i * PARTS + c] = 1;
  }
  const sum = new Float64Array(PARTS);
  for (let round = 0; round < 700; round++) {
    let most = 0;
    // Every other time from the far end, or the sweep would lean one way.
    for (let r = 0; r < open.length; r++) {
      const i = open[round & 1 ? open.length - 1 - r : r];
      sum.fill(0);
      let k = 0;
      for (let m = 0; m < 6; m++) {
        const j = next[i * 6 + m];
        if (j < 0) continue;
        k++;
        for (let p = 0; p < PARTS; p++) sum[p] += W[j * PARTS + p];
      }
      if (!k) continue;
      for (let p = 0; p < PARTS; p++) {
        const d = (sum[p] / k - W[i * PARTS + p]) * 1.88;
        W[i * PARTS + p] += d;
        if (abs(d) > most) most = abs(d);
      }
    }
    if (most < 2e-5) break;
  }
  return W;
}

// ---- loose parts
// Where two surfaces only touch, a tip of hair a scarf or a buckle a leg, a ring
// of small triangles has grown them together. A plane between the two cuts it:
// every triangle that crosses it, inside an oval of `size`, is pulled back to a
// corner on the side where it has two. So both holes are closed, and there are
// as many triangles as before.
function part(index, P, front, cuts) {
  const out = index.slice();
  for (const { at, way, size } of cuts) {
    const ends = {};
    for (let i = 0; i < out.length; i += 3) {
      const c = [0, 1, 2].map((k) => out[i + k]),
        d = c.map((v) =>
          [0, 1, 2].map((k) => P[v * 3 + k] * (k > 1 ? front : 1) - at[k]),
        );
      if (d.some((v) => hypot(...v.map((x, k) => x / size[k])) > 1)) continue;
      const over = d.map((v) => v.reduce((m, x, k) => m + x * way[k], 0) > 0),
        up = over.filter(Boolean).length;
      if (up % 3 === 0) continue;
      const odd = over.indexOf(up === 1);
      ends[up] ??= c[(odd + 1) % 3];
      out[i + odd] = ends[up];
    }
    if (!ends[1] || !ends[2]) throw new Error("Nothing to cut at " + at);
  }
  return out;
}
// How far each point is from the points in `from`, over the skin.
function stroll(near, from, most) {
  const far = new Float64Array(near.length).fill(Infinity),
    open = [...from];
  for (const i of open) far[i] = 0;
  while (open.length) {
    const a = open.shift();
    for (const [b, d] of near[a])
      if (far[a] + d < far[b] - 1e-9 && far[a] + d < most) {
        far[b] = far[a] + d;
        open.push(b);
      }
  }
  return far;
}
// How much of each point a strand has. `part` in bodies.mjs says what is no part
// of it, and it may say where it is loose for sure; so is all that is `give`
// away from the rest. The mesh is one piece, hair grown to a head and a scarf to
// a chest, so in between the hold comes to rest over the skin like heat in a
// sheet: smooth everywhere, and gentlest where there is most room.
function loosen({ n, X, N, near, tri }, strands, { hair, side }) {
  const S = strands.length,
    own = new Float64Array(n * S),
    open = [],
    slot = new Int32Array(n).fill(-1),
    held = strands.map((s) => {
      const said = [];
      for (let i = 0; i < n; i++)
        said.push(
          s.part(...X.subarray(i * 3, i * 3 + 3), {
            hair: hair[i],
            facing: N[i * 3 + 2],
            side: side?.[i],
          }),
        );
      if (s.give) {
        const far = stroll(
          near,
          [...said.keys()].filter((i) => said[i] === 0),
          s.give,
        );
        for (let i = 0; i < n; i++) if (far[i] === Infinity) said[i] = 1;
      }
      return said;
    });
  for (let i = 0; i < n; i++) {
    if (!near[i].size) continue; // inside a wall
    const sure = held.findIndex((h) => h[i] === 1);
    if (sure >= 0) own[i * S + sure] = 1;
    else if (held.some((h) => h[i] !== 0)) {
      slot[i] = open.length;
      open.push(i);
    }
  }
  // The pull of a neighbour as a sheet of rubber has it, whatever the triangles.
  const pull = open.map(() => new Map());
  for (let t = 0; t < tri.length; t += 3)
    for (let k = 0; k < 3; k++) {
      const [a, b, c] = [0, 1, 2].map((j) => tri[t + ((k + j) % 3)]);
      if (slot[a] < 0 && slot[b] < 0) continue;
      const u = [0, 1, 2].map((j) => X[a * 3 + j] - X[c * 3 + j]),
        v = [0, 1, 2].map((j) => X[b * 3 + j] - X[c * 3 + j]),
        dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2],
        area = hypot(
          u[1] * v[2] - u[2] * v[1],
          u[2] * v[0] - u[0] * v[2],
          u[0] * v[1] - u[1] * v[0],
        ),
        w = max(0.02, min(5, dot / (area + 1e-12))) / 2;
      for (const [p, q] of [
        [a, b],
        [b, a],
      ])
        if (slot[p] >= 0) pull[slot[p]].set(q, (pull[slot[p]].get(q) ?? 0) + w);
    }
  const to = new Float64Array(S);
  for (let round = 0; round < 3000; round++) {
    let most = 0;
    for (let r = 0; r < open.length; r++) {
      const k = round & 1 ? open.length - 1 - r : r,
        i = open[k] * S;
      let all = 0;
      to.fill(0);
      for (const [q, w] of pull[k]) {
        all += w;
        for (let s = 0; s < S; s++) to[s] += w * own[q * S + s];
      }
      for (let s = 0; s < S; s++) {
        const d = (to[s] / all - own[i + s]) * 1.9;
        own[i + s] += d;
        if (abs(d) > most) most = abs(d);
      }
    }
    if (most < 1e-5) break;
  }
  return own.map(smooth);
}

// `paint` gives the texture's colour at a place in it.
export function fixRig(doc, name, paint, log = console.log) {
  const body = BODIES[name];
  if (!body) throw new Error("No measurements for " + name);
  const root = doc.getRoot(),
    node = root.listNodes().find((n) => n.getSkin()),
    skin = node.getSkin(),
    prim = node.getMesh().listPrimitives()[0],
    apart = body.grown && sever(prim, body.front, body.grown),
    mesh = surface(
      prim.getAttribute("POSITION").getArray(),
      prim.getIndices().getArray(),
      body.front,
    ),
    { n, count, weld, from, X, N, near } = mesh,
    { arm, elbow, wrist, leg, knee, ankle, neck, head, crotch, spine } = body,
    uv = prim.getAttribute("TEXCOORD_0").getArray();

  // ---- the middles
  const long = head[1] - neck[1],
    { oval, from: low, top, jaw, neck: held, ring } = body.throat,
    inside = (x, z, k = 1) => hypot(x / oval[0], (z - oval[2]) / oval[1]) < k,
    rim = (z) => top[0] - top[1] * z,
    core = (x, y, z) => {
      const a = abs(x),
        k = x > 0 ? 0 : 1,
        behind = clamp((leg[2] - z) / 0.1);
      // The jaw, from the tip of the chin up to the ear. What is under it has to
      // stretch when the head goes back. Beside the neck earrings, around it a
      // collar.
      const mouth =
        y > jaw[0] - 0.004 &&
        z > oval[2] &&
        hypot(a / jaw[2], (z - oval[2]) / (jaw[1] + 0.012 - oval[2])) < 1;
      if (mouth && y > jaw[0] + 0.005 + (jaw[1] - z) / 2) return HEAD;
      if (ring && y > ring[0] && a < ring[1] && !inside(x, z, 1.2)) return HEAD;
      if (y > low && y < rim(z) && a < 0.13)
        if (!mouth && !inside(x, z)) return COLLAR;
      // The rest of the head: above the chin, behind above the hairline.
      if (a < 0.17 && y > body.chin + 0.03 * clamp((head[2] - z) / 0.06))
        return HEAD;
      if (
        y > neck[1] + long * 0.35 &&
        y < neck[1] + long * 0.65 &&
        hypot(x, z - (neck[2] + head[2]) / 2) < 0.045
      )
        return NECK;
      if (y > arm[1] - 0.25) {
        if (a > arm[0] + 0.14) return ARM + k;
        if (
          hypot(
            (a - arm[0] * 0.78) / 0.035,
            (y - arm[1] - 0.02) / 0.03,
            (z - arm[2]) / 0.045,
          ) < 1
        )
          return SHOULDER + k;
      }
      // Buttocks reach further down the leg than the groin does.
      if (y < crotch - 0.035 - 0.06 * behind) return LEG + k;
      if (y < arm[1] - 0.17 && y > leg[1] + 0.07 + 0.03 * behind) return TRUNK;
      if (y > crotch + 0.045 && y < neck[1] - 0.01)
        if (a < (y > leg[1] ? arm[0] * 0.35 : 0.03)) return TRUNK;
      return -1;
    },
    meat = flesh(mesh, body),
    W0 = spread(meat, core, held);
  log(name, n, "points,", meat.place.length / 3, "cubes");
  if (apart)
    log(name, "cut along", apart.seams, "edges,", apart.walls, "new triangles");

  // ---- from the cubes to the skin
  let S = new Float64Array(n * PARTS);
  const tied = new Uint8Array(n); // stiff: nothing may soften it
  // Hair by its colour, but not the neck, what is in front of it or the collar
  // around it: shaded skin is much the same, and hair is painted on scarves. It
  // starts where all around is hair too, for seams and zips have odd colours,
  // and runs on along the strands.
  const like = new Uint8Array(n);
  if (body.hair)
    for (let i = 0; i < n; i++) {
      const [x, y, z] = X.subarray(i * 3, i * 3 + 3);
      if (y < body.hairFrom || abs(x) > 0.2) continue;
      if (y > body.chin || !inside(x, min(z, oval[2]), y < rim(z) ? 1.6 : 1))
        like[i] = +body.hair(...paint(uv[from[i] * 2], uv[from[i] * 2 + 1]));
    }
  const hair = like.map((h, i) => {
      let same = 0;
      for (const k of near[i].keys()) same += like[k];
      return +(h && same === near[i].size);
    }),
    // Goes on from the points in `run` to their neighbours for as long as `ok`.
    flood = (run, mark, ok) => {
      while (run.length)
        for (const k of near[run.pop()].keys())
          if (!mark[k] && ok(k)) {
            mark[k] = 1;
            run.push(k);
          }
    },
    each = [...hair.keys()];
  if (body.hair) {
    flood(
      each.filter((i) => hair[i]),
      hair,
      (k) => like[k],
    );
    // Whatever hair shuts off from the rest of the body is hair as well.
    const rest = hair.map((_, i) => +(X[i * 3 + 1] < body.hairFrom - 0.05));
    flood(
      each.filter((i) => rest[i]),
      rest,
      (k) => !hair[k],
    );
    for (const i of each) if (!rest[i]) hair[i] = 1;
  }
  for (let i = 0; i < n; i++) {
    const p = [0, 1, 2].map(
        (c) => (X[i * 3 + c] - N[i * 3 + c] * 0.003 - meat.mid(0, c)) / CUBE,
      ),
      b = p.map(floor);
    let sum = 0;
    for (let wide = 0; wide < 3 && sum < 0.05; wide++)
      for (let a = -wide; a <= 1 + wide; a++)
        for (let j = -wide; j <= 1 + wide; j++)
          for (let k = -wide; k <= 1 + wide; k++) {
            const q = [b[0] + a, b[1] + j, b[2] + k],
              s = meat.slot[meat.id(...q)];
            if (s === undefined || s < 0) continue;
            // Only from the skin's own side: a chin is a cube away from the scarf
            // below it, and still no part of it.
            const out = q.reduce(
                (m, v, c) => m + (meat.mid(v, c) - X[i * 3 + c]) * N[i * 3 + c],
                0,
              ),
              w = q.reduce(
                (m, v, c) => m * max(0.02, 1 - abs(v - p[c])),
                clamp(0.5 - out / CUBE) + 1e-4,
              );
            sum += w;
            for (let g = 0; g < PARTS; g++)
              S[i * PARTS + g] += w * W0[s * PARTS + g];
          }
    for (let g = 0; g < PARTS; g++) S[i * PARTS + g] /= sum;
    const [x, y, z] = X.subarray(i * 3, i * 3 + 3);
    if (hair[i] || core(x, y, z) === HEAD) {
      for (let g = 0; g < PARTS; g++) S[i * PARTS + g] = g === HEAD ? 1 : 0;
      tied[i] = 1;
    }
  }
  // The cubes leave steps; the skin's own neighbours even them out.
  for (let r = 0; r < 4; r++) {
    const old = S.slice();
    for (let i = 0; i < n; i++) {
      if (tied[i]) continue;
      let s = 0;
      const to = new Float64Array(PARTS);
      for (const [k, d] of near[i]) {
        const w = 1 / (d + 0.003);
        s += w;
        for (let g = 0; g < PARTS; g++) to[g] += w * old[k * PARTS + g];
      }
      for (let g = 0; g < PARTS; g++)
        S[i * PARTS + g] = (old[i * PARTS + g] + to[g] / s) / 2;
    }
  }

  // ---- bones: the old ones where they belong, and the new ones
  const names = skin.listJoints().map((j) => j.getName()),
    sides = ["Left", "Right"],
    spot = {
      Hips: body.hips,
      Spine02: spine[0],
      Spine01: spine[1],
      Spine: spine[2],
      neck,
      Head: head,
      head_end: [0, 1.76, head[2]],
      headfront: [0, head[1], head[2] + 0.14],
    },
    extra = [];
  sides.forEach((s, k) => {
    const put = (n, p) => (spot[s + n] = [k ? -p[0] : p[0], p[1], p[2]]),
      add = (n, up, p) => {
        extra.push([s + n, s + up]);
        put(n, p);
      };
    put("Shoulder", body.collar);
    put("Arm", arm);
    put("ForeArm", elbow);
    put("Hand", wrist);
    put("UpLeg", leg);
    put("Leg", knee);
    put("Foot", ankle);
    put("ToeBase", [ankle[0] + 0.02, 0.12, ankle[2] + 0.12]);
    add("ArmTwist", "Shoulder", arm);
    add("ForeArmTwist", "ForeArm", elbow);
    extra.push([s + "UpLegTwist", "Hips"]);
    put("UpLegTwist", leg);
    body.fingers.forEach((p, j) =>
      add("Finger" + (j + 1), j ? "Finger" + j : "Hand", p),
    );
    add("Thumb1", "Hand", body.thumb[0]);
    add("Thumb2", "Thumb1", body.thumb[1]);
  });
  const strands = Object.entries(body.sway ?? {}).map(([k, s]) => {
    const links = s.at.slice(0, -1).map((_, j) => k + (j + 1));
    links.forEach((n, j) => {
      extra.push([n, j ? links[j - 1] : s.on]);
      spot[n] = s.at[j];
    });
    return { ...s, links };
  });
  const all = [...names, ...extra.map((e) => e[0])],
    col = Object.fromEntries(all.map((k, i) => [k, i])),
    B = all.length,
    W = new Float64Array(n * B);
  for (const k of all) if (!spot[k]) throw new Error("No place for " + k);

  // ---- limbs divide along their length
  const [s0, s1, s2] = spine.map((p) => p[1]),
    turns = [
      1.5 * s0 - s1 / 2,
      (s0 + s1) / 2,
      (s1 + s2) / 2,
      1.5 * s2 - s1 / 2,
    ];
  const thumbs = sides.map((_, k) => thumb(mesh, body, k ? -1 : 1));
  for (let i = 0; i < n; i++) {
    const [x, y, z] = X.subarray(i * 3, i * 3 + 3),
      k = x > 0 ? 0 : 1,
      a = abs(x),
      add = (bone, w) => (W[i * B + col[bone]] += w),
      own = (g) => S[i * PARTS + g];
    // The trunk bends a third at each of three joints, evenly all the way: where
    // one joint's reach ends the next one's begins, or the belly would fold.
    const up = [0, 1, 2].map((j) =>
      clamp((y - turns[j]) / (turns[j + 1] - turns[j])),
    );
    add("Hips", own(TRUNK) * (1 - up[0]));
    add("Spine02", own(TRUNK) * (up[0] - up[1]));
    add("Spine01", own(TRUNK) * (up[1] - up[2]));
    add("Spine", own(TRUNK) * up[2]);
    add("neck", own(NECK));
    add("Head", own(HEAD));
    sides.forEach((s, q) => {
      add(s + "Shoulder", own(SHOULDER + q));
      const A = own(ARM + q),
        L = own(LEG + q);
      if (A) {
        // Inside the elbow the skin folds, so it gives over a shorter way.
        const inner = clamp((z - elbow[2]) / 0.1 + 0.5),
          fore = smooth((a - elbow[0]) / mix(0.2, 0.13, inner) + 0.5),
          guard = body.guard ?? [wrist[0], wrist[0]],
          hand = smooth((a - wrist[0]) / 0.044 + 0.5),
          still = clamp((a - arm[0] - 0.03) / (elbow[0] - arm[0] - 0.09)),
          roll = clamp((a - elbow[0] - 0.03) / (guard[0] - elbow[0] - 0.05));
        add(s + "ArmTwist", A * (1 - fore) * (1 - still));
        add(s + "Arm", A * (1 - fore) * still);
        add(s + "ForeArm", A * fore * (1 - hand) * (1 - roll));
        add(s + "ForeArmTwist", A * fore * (1 - hand) * roll);
        if (hand && q === k) {
          const [t1, t2] = thumbs[q](i);
          let left = A * hand;
          add(s + "Thumb2", left * t2);
          add(s + "Thumb1", left * max(0, t1 - t2));
          left *= 1 - max(t1, t2);
          const f = body.fingers.map((p) => smooth((a - p[0]) / 0.022 + 0.5));
          add(s + "Hand", left * (1 - f[0]));
          add(s + "Finger1", left * (f[0] - f[1]));
          add(s + "Finger2", left * (f[1] - f[2]));
          add(s + "Finger3", left * f[2]);
        } else add(s + "Hand", A * hand);
      }
      if (L) {
        const [py, half, rim] = body.pad,
          // The hollow of the knee folds; the front slides over a stiff shell.
          front = smooth((z - knee[2] + 0.03) / (rim - knee[2] + 0.03)),
          back = smooth((knee[1] - y) / 0.15 + 0.5),
          past = py - y,
          shell =
            0.5 +
            0.5 * Math.sign(past) * even((abs(past) - half) / (0.24 - half)),
          shin = mix(back, shell, front),
          // A boot is one piece up to the ankle, its cuff leans half with the
          // shin, and above the rim there is only shin.
          line = y - ankle[1] - 0.35 * (z - ankle[2]),
          boot =
            (1 - 0.65 * smooth(line / 0.07)) *
            (1 - smooth((y - body.boot + 0.012) / 0.07)),
          still = clamp((leg[1] - 0.05 - y) / (leg[1] - 0.05 - knee[1] - 0.12));
        add(s + "UpLegTwist", L * (1 - shin) * (1 - still));
        add(s + "UpLeg", L * (1 - shin) * still);
        add(s + "Leg", L * shin * (1 - boot));
        add(s + "Foot", L * shin * boot);
      }
    });
  }

  // ---- loose parts take their share from the bones that had it, `from` some or
  // all of them, and pass it on from link to link along their length
  const index = part(
      prim.getIndices().getArray(),
      prim.getAttribute("POSITION").getArray(),
      body.front,
      body.cuts ?? [],
    ),
    // Without the walls inside: they only close what was cut.
    sheet = index.subarray(0, index.length - 3 * (apart?.walls ?? 0)),
    cut = surface(prim.getAttribute("POSITION").getArray(), sheet, body.front),
    loose = loosen(cut, strands, {
      hair,
      side: apart && Array.from(from, (i) => apart.tell[i]),
    }),
    S1 = strands.length;
  prim.getIndices().setArray(index);
  strands.forEach((s, q) => {
    const { at, links } = s,
      // Square to the strand at each joint: half of it on, half beyond.
      ends = links.map((_, j) => {
        const [a, b, c] = [at[max(0, j - 1)], at[j], at[j + 1]],
          way = [0, 1, 2].map((k) => c[k] - a[k]),
          l = hypot(...way);
        return { b, way: way.map((v) => v / l), l: j ? l / 2 : l };
      });
    // What each link has beyond its joint, which the next one takes a part of.
    s.share = (i) => {
      let left = 1;
      return ends.map(({ b, way, l }, j) => {
        const on = way.reduce((m, v, k) => m + v * (X[i * 3 + k] - b[k]), 0);
        return (left = j ? min(left, clamp(on / l + 0.5)) : 1);
      });
    };
    s.takes = (s.from ?? all).map((k) => col[k]);
    s.q = q;
  });
  for (let i = 0; i < n; i++) {
    const part = strands.map((s) => loose[i * S1 + s.q]);
    if (!part.some((v) => v > 0)) continue;
    const old = W.slice(i * B, i * B + B);
    for (const s of strands) {
      const f = part[s.q];
      if (!f) continue;
      let had = 0;
      for (const b of s.takes) {
        had += old[b];
        W[i * B + b] -= old[b] * f;
      }
      const g = [...s.share(i), 0];
      s.links.forEach(
        (k, j) => (W[i * B + col[k]] += had * f * (g[j] - g[j + 1])),
      );
    }
  }

  // ---- four bones to a point. Taking the fifth one's share off the others
  // lets a bone fade out, where dropping it would leave a step.
  const five = new Float64Array(5);
  for (let i = 0; i < n; i++) {
    five.fill(0);
    for (let b = i * B; b < i * B + B; b++) {
      let w = W[b];
      for (let k = 0; k < 5 && w > 0; k++)
        if (w > five[k]) [five[k], w] = [w, five[k]];
    }
    let s = 0;
    for (let b = i * B; b < i * B + B; b++) s += W[b] = max(0, W[b] - five[4]);
    for (let b = i * B; b < i * B + B; b++) W[b] /= s;
  }

  // ---- back into the file
  const joints = Object.fromEntries(
      skin.listJoints().map((j) => [j.getName(), j]),
    ),
    parent = Object.fromEntries(extra);
  for (const j of skin.listJoints())
    parent[j.getName()] = j.getParentNode().getName();
  for (const [k] of extra) {
    joints[k] = doc.createNode(k);
    skin.addJoint(joints[k]);
  }
  for (const [k] of extra) joints[parent[k]].addChild(joints[k]);
  const inverse = new Float32Array(B * 16);
  all.forEach((k, b) => {
    const p = spot[k],
      o = spot[parent[k]] ?? [0, 0, 0],
      f = body.front;
    joints[k]
      .setRotation([0, 0, 0, 1])
      .setTranslation([p[0] - o[0], p[1] - o[1], (p[2] - o[2]) * f]);
    inverse.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], b * 16);
    inverse.set([-p[0], -p[1], -p[2] * f, 1], b * 16 + 12);
  });
  // What the solver has to know of a strand, on its first link: the tip, from the
  // last joint; which way is out, where it may not go further in than it rests;
  // and what it has to stay out of, in the frame of the bone that has it: the
  // two ends of a rod and how thick it is.
  for (const [k, { at, links, out, clear }] of strands.entries()) {
    const from = (p, o) => [
      p[0] - o[0],
      p[1] - o[1],
      (p[2] - o[2]) * body.front,
    ];
    joints[links[0]].setExtras({
      sway: Object.keys(body.sway)[k],
      links: links.length,
      tip: from(...at.slice(-2).reverse()),
      ...(out && { out: from(out, [0, 0, 0]) }),
      ...(clear && {
        clear: clear.map(([bone, a, b, r]) => [
          bone,
          ...from(a, spot[bone]),
          ...from(b, spot[bone]),
          r,
        ]),
      }),
    });
  }
  const buffer = root.listBuffers()[0];
  skin.setInverseBindMatrices(
    doc.createAccessor().setType("MAT4").setArray(inverse).setBuffer(buffer),
  );
  const J = new Uint8Array(count * 4),
    V = new Float32Array(count * 4),
    order = all.map((_, b) => b);
  for (let i = 0; i < count; i++) {
    const r = weld[i] * B;
    order.sort((a, b) => W[r + b] - W[r + a]);
    for (let k = 0; k < 4; k++) {
      const w = W[r + order[k]];
      V[i * 4 + k] = w;
      J[i * 4 + k] = w > 0 ? order[k] : 0;
    }
  }
  const put = (what, array) =>
    prim.setAttribute(
      what,
      doc.createAccessor().setType("VEC4").setArray(array).setBuffer(buffer),
    );
  put("JOINTS_0", J);
  put("WEIGHTS_0", V);

  // ---- paint
  // How much of a point these strands have.
  const holds = (list) => {
    const own = list.flatMap((s) => s.links.map((k) => col[k]));
    return (i) => own.reduce((m, b) => m + W[weld[i] * B + b], 0);
  };
  const jobs = stains(mesh, body, {
    uv,
    paint,
    like,
    loose: holds(strands),
    strand: holds(strands.filter((s) => s.on === "Head")),
  });
  if (jobs.length) log(name, "painted triangles:", ...repaint(prim, jobs));
}

// A loose part has left its colour on what it lay on, and hair has taken the
// colour of that. Both show when it swings. Says which triangles these are, and
// the point whose paint they get. `loose` and `strand` give how much of a point
// belongs to a loose part, and to loose hair; `like` are the points in the
// colour of hair.
function stains({ weld, X, near }, { bare = [], hair }, give) {
  const { uv, paint, like, loose, strand } = give,
    all = [...weld.keys()],
    // Fifteen spots all over a triangle, and what is there.
    spots = [];
  for (let a = 0; a < 5; a++)
    for (let b = 0; a + b < 5; b++) spots.push([a / 4, b / 4, 1 - (a + b) / 4]);
  const mixed = (c, w, of) => c.reduce((sum, i, q) => sum + w[q] * of(i), 0),
    place = (c, w) =>
      [0, 1, 2].map((k) => mixed(c, w, (i) => X[weld[i] * 3 + k])),
    colour = (c, w) =>
      paint(...[0, 1].map((k) => mixed(c, w, (i) => uv[i * 2 + k]))),
    away = (p, q, r = [1, 1, 1]) =>
      hypot(...p.map((v, k) => (v - q[k]) / r[k])),
    jobs = bare.map(({ at, size, like, flat }) => {
      const far = (i) => away(place([i], [1]), like);
      return {
        flat,
        from: all
          .filter((i) => !loose(i))
          .reduce((m, i) => (far(i) < far(m) ? i : m)),
        meant: (c) =>
          !c.some(loose) && spots.some((w) => away(place(c, w), at, size) < 1),
      };
    });
  if (!hair) return jobs;
  // The usual colour, from a point with nothing but hair around it.
  const pure = (i) => like[i] && [...near[i].keys()].every((k) => like[k]),
    shade = (i) => colour([i], [1]).reduce((sum, v) => sum + v),
    usual = all
      .filter((i) => strand(i) > 0.5 && pure(weld[i]))
      .sort((a, b) => shade(a) - shade(b));
  jobs.push({
    from: usual[usual.length >> 1],
    meant: (c) =>
      c.every((i) => strand(i) > 0.5) &&
      spots.filter((w) => !hair(...colour(c, w))).length > 2,
  });
  return jobs;
}

// Gives the triangles that are `meant` the paint of the point `from`; their
// corners are doubled. Where the body is `flat`, what is left of a cut stands up
// and would glint: it is lit like that point, too.
function repaint(prim, jobs) {
  const index = prim.getIndices().getArray().slice(),
    N = prim.getAttribute("NORMAL").getArray(),
    count = N.length / 3,
    twins = jobs.map(() => new Map()),
    faces = jobs.map(() => 0);
  let next = count;
  for (let i = 0; i < index.length; i += 3) {
    const c = [...index.subarray(i, i + 3)],
      j = jobs.findIndex(({ meant }) => meant(c));
    if (j < 0) continue;
    faces[j]++;
    c.forEach((p, k) => {
      if (!twins[j].has(p)) twins[j].set(p, next++);
      index[i + k] = twins[j].get(p);
    });
  }
  if (faces.includes(0)) throw new Error("Nothing to paint: " + faces);
  for (const what of prim.listSemantics()) {
    const a = prim.getAttribute(what),
      n = a.getElementSize(),
      old = a.getArray(),
      all = new old.constructor(next * n);
    all.set(old);
    for (const [j, { from, flat }] of jobs.entries())
      for (const [p, t] of twins[j]) {
        const dot = (k) => N[p * 3 + k] * N[from * 3 + k],
          leans = flat && dot(0) + dot(1) + dot(2) < 0.95,
          other = what === "TEXCOORD_0" || (what === "NORMAL" && leans),
          i = (other ? from : p) * n;
        all.set(old.subarray(i, i + n), t * n);
      }
    a.setArray(all);
  }
  prim.getIndices().setArray(index);
  return faces;
}

// The thumb is what lies nearest its tip, going over the skin. Gives the share
// of its two bones together, and of the last.
function thumb({ n, X, near }, body, side) {
  const { wrist, thumb: at } = body;
  let tip = -1;
  for (let i = 0; i < n; i++)
    if (
      X[i * 3] * side > wrist[0] + 0.03 &&
      X[i * 3] * side < body.fingers[1][0] + 0.02 &&
      (tip < 0 || X[i * 3 + 2] > X[tip * 3 + 2])
    )
      tip = i;
  const far = stroll(near, [tip], 0.16),
    way = (p, q) => hypot(...p.map((v, c) => v - q[c])),
    end = [X[tip * 3] * side, X[tip * 3 + 1], X[tip * 3 + 2]],
    d2 = way(at[1], end),
    d1 = d2 + way(at[0], at[1]);
  return (i) => [
    1 - smooth((far[i] - d1) / 0.034 + 0.26),
    1 - smooth((far[i] - d2) / 0.024 + 0.38),
  ];
}
