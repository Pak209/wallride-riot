// Hair that hangs down over the head has grown to it on the way: the raw mesh is
// one skin, and when the hair lifts, what is between the two is drawn out into
// bands. This cuts them apart. The seam runs along the edges of the mesh where
// that costs least, by their length, and a deep fold costs a fifth: so it finds
// the crease between a lock and the skull by itself. Both sides get points of
// their own along it and a wall that closes them, so nothing changes at rest.
// Used by rig-fix.mjs, measured in bodies.mjs.
const { floor, hypot, max, min, round } = Math,
  // How far the two sides stand apart, each its half: enough that they are not
  // taken for one again after the packer has rounded their places.
  GAP = 4e-4;
const minus = (p, q) => p.map((v, k) => v - q[k]),
  dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2],
  unit = (p) => p.map((v) => v / (hypot(...p) || 1)),
  // Square to a triangle, as long as twice its area.
  square = (a, b, c) => {
    const [u, v] = [minus(b, a), minus(c, a)];
    return [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
  };

// The smallest skin of triangles that fills a ring of points in space.
export function fill(ring) {
  const n = ring.length,
    area = new Float64Array(n * n),
    over = new Int32Array(n * n);
  for (let d = 2; d < n; d++)
    for (let i = 0; i + d < n; i++) {
      const j = i + d;
      area[i * n + j] = Infinity;
      for (let k = i + 1; k < j; k++) {
        const a =
          area[i * n + k] +
          area[k * n + j] +
          hypot(...square(ring[i], ring[k], ring[j]));
        if (a >= area[i * n + j]) continue;
        area[i * n + j] = a;
        over[i * n + j] = k;
      }
    }
  const out = [],
    open = [[0, n - 1]];
  for (const [i, j] of open) {
    if (j - i < 2) continue;
    const k = over[i * n + j];
    out.push([i, k, j]);
    open.push([i, k], [k, j]);
  }
  return out;
}

// `side` says of a place what it is for sure: 1 loose, -1 not, anything else is
// open. Above the height `below` the two stay one. `like` is a place whose paint
// the walls get. A jacket goes around the body, so there the walls run inwards
// to its `core`, a place in the middle. The mesh faces `front` along z. Gives the
// side of every point, 0 where it is on neither or on both.
export function sever(prim, front, { below, side, like, core }) {
  const index = [...prim.getIndices().getArray()],
    P = prim.getAttribute("POSITION").getArray(),
    count = P.length / 3,
    spot = (p) => [P[p * 3], P[p * 3 + 1], P[p * 3 + 2]],
    // Points that share a place are one, whatever their texture seam.
    seen = new Map(),
    weld = Array.from({ length: count }, (_, p) => {
      const k = spot(p)
        .map((v) => round(v * 1e5))
        .join();
      if (!seen.has(k)) seen.set(k, p);
      return seen.get(k);
    }),
    // The corner of a triangle stands for the edge from it to the next one, too.
    then = (i) => i - (i % 3) + ((i + 1) % 3),
    face = (i) => floor(i / 3),
    at = (i) => spot(weld[index[i]]),
    twin = new Int32Array(index.length).fill(-1),
    single = new Map();
  index.forEach((p, i) => {
    const a = weld[p],
      b = weld[index[then(i)]],
      j = single.get(b * 1e6 + a);
    if (j === undefined) single.set(a * 1e6 + b, i);
    else {
      single.delete(b * 1e6 + a);
      twin[i] = j;
      twin[j] = i;
    }
  });
  const sure = [], // 2 is out of reach
    out = [],
    mid = [];
  for (let i = 0; i < index.length; i += 3) {
    const c = [at(i), at(i + 1), at(i + 2)],
      s = c.map(([x, y, z]) => side(x, y, z * front));
    out.push(unit(square(...c)));
    mid.push([0, 1, 2].map((k) => (c[0][k] + c[1][k] + c[2][k]) / 3));
    if (c.some((p) => p[1] > below)) sure.push(2);
    else sure.push(s.every((v) => v === s[0]) ? s[0] : 0);
  }

  // ---- the seam
  // As much as can flows from one side to the other, and every edge lets through
  // what it costs to cut. Those that are full in the end are the seam.
  const room = Float64Array.from(twin, (j, i) => {
      if (j < 0) return 0;
      const [f, g] = [face(i), face(j)],
        hollow = dot(minus(mid[g], mid[f]), out[f]) > 0,
        fold = hollow ? 1 - dot(out[f], out[g]) : 0;
      return hypot(...minus(at(i), at(then(i)))) * (1 - 0.8 * min(1, 2 * fold));
    }),
    loose = new Uint8Array(sure.length);
  for (let end = 0; end >= 0;) {
    const run = [...sure.keys()].filter((f) => sure[f] === 1),
      via = new Int32Array(sure.length).fill(-1);
    for (const f of run) via[f] = -2;
    end = -1;
    for (const f of run) {
      for (let i = f * 3; i < f * 3 + 3 && end < 0; i++) {
        const g = face(twin[i]);
        if (room[i] < 1e-9 || via[g] !== -1 || sure[g] === 2) continue;
        via[g] = i;
        run.push(g);
        if (sure[g] === -1) end = g;
      }
      if (end >= 0) break;
    }
    if (end < 0) for (const f of run) loose[f] = 1;
    const way = [];
    for (let f = end; via[f] >= 0; f = face(via[f])) way.push(via[f]);
    const most = min(...way.map((i) => room[i]));
    for (const i of way) {
      room[i] -= most;
      room[twin[i]] += most;
    }
  }
  const cut = (i) => {
      const [f, g] = [face(i), face(twin[i])];
      return sure[f] !== 2 && sure[g] !== 2 && loose[f] !== loose[g];
    },
    seam = [...index.keys()].filter((i) => twin[i] >= 0 && cut(i));
  if (!seam.length) throw new Error("Nothing has grown together");

  // ---- two of every point along it
  // Around a point the triangles that still hang together share a copy of it; at
  // the end of the seam that is all of them.
  const fan = new Int32Array(index.length).fill(-1),
    fans = [],
    home = []; // the point that each is a copy of
  for (const c of seam.flatMap((i) => [i, then(i)])) {
    if (fan[c] >= 0) continue;
    const run = [c];
    fan[c] = fans.push(run) - 1;
    home.push(weld[index[c]]);
    for (const a of run) {
      const b = then(then(a));
      for (const n of [
        twin[a] >= 0 && !cut(a) ? then(twin[a]) : a,
        twin[b] >= 0 && !cut(b) ? twin[b] : a,
      ])
        if (fan[n] < 0) {
          fan[n] = fan[c];
          run.push(n);
        }
    }
  }
  const from = [], // the point that each new one is a copy of
    place = [],
    add = (p, where) => place.push(where) && count + from.push(p) - 1,
    // Which way the triangles of each copy lie from it. The copies move apart by
    // what is not the same for all of them: at the edge of a hem both sides may
    // lie the same way.
    ways = fans.map((run) => {
      const to = run.map((c) => minus(mid[face(c)], at(c)));
      return unit([0, 1, 2].map((k) => to.reduce((s, v) => s + v[k], 0)));
    }),
    lips = fans.map((run, f) => {
      const p = spot(home[f]),
        all = ways.filter((_, g) => home[g] === home[f]);
      if (all.length < 2) return p;
      const way = unit(
          ways[f].map(
            (v, k) => v - all.reduce((s, w) => s + w[k], 0) / all.length,
          ),
        ),
        own = new Map(),
        where = p.map((v, k) => v + (way[k] * GAP) / 2);
      for (const c of run) {
        if (!own.has(index[c])) own.set(index[c], add(index[c], where));
        index[c] = own.get(index[c]);
      }
      return where;
    });

  // ---- a wall on each side
  const far = (p) =>
      hypot(...minus(spot(p), [like[0], like[1], like[2] * front])),
    paint = [...weld.keys()].reduce((m, p) => (far(p) < far(m) ? p : m)),
    lit = new Map();
  let walls = 0;
  for (const which of [1, 0]) {
    // Against the way the triangles beside it go around.
    const next = new Map();
    for (const i of seam)
      if (loose[face(i)] === which) next.set(fan[then(i)], fan[i]);
    const ends = new Set(next.values()),
      starts = [...next.keys()].filter((f) => !ends.has(f));
    while (next.size) {
      const closed = !starts.length,
        ring = [closed ? next.keys().next().value : starts.pop()];
      let [f] = ring;
      while (next.has(f)) {
        const g = next.get(f);
        next.delete(f);
        f = g;
        if (f !== ring[0]) ring.push(f);
      }
      const spots = ring.map((f) => lips[f]),
        n = spots.length;
      if (core)
        spots.push([core[0], core[1] + (which - 0.5) * GAP, core[2] * front]);
      const made = spots.map((p) => add(paint, p)),
        face = spots.map(() => [0, 0, 0]),
        wall = core
          ? ring.map((_, k) => [k, (k + 1) % n, n]).slice(0, closed ? n : n - 1)
          : fill(spots);
      for (const t of wall) {
        const way = square(...t.map((k) => spots[k]));
        for (const k of t) {
          index.push(made[k]);
          face[k] = face[k].map((v, c) => v + way[c]);
        }
        walls++;
      }
      made.forEach((p, k) => lit.set(p, unit(face[k])));
    }
  }

  // ---- back into the mesh, without the points that nothing uses any more
  const used = [...new Set(index)].sort((a, b) => a - b),
    now = new Map(used.map((p, q) => [p, q])),
    tell = new Int8Array(used.length);
  for (const what of prim.listSemantics()) {
    const a = prim.getAttribute(what),
      n = a.getElementSize(),
      old = a.getArray(),
      all = new old.constructor(used.length * n);
    used.forEach((p, q) => {
      const o = p < count ? p : from[p - count];
      all.set(old.subarray(o * n, o * n + n), q * n);
      if (p < count) return;
      if (what === "POSITION") all.set(place[p - count], q * n);
      if (what === "NORMAL" && lit.has(p)) all.set(lit.get(p), q * n);
    });
    a.setArray(all);
  }
  prim.getIndices().setArray(Uint32Array.from(index, (p) => now.get(p)));
  const on = [new Set(), new Set()];
  sure.forEach((s, f) => {
    if (s !== 2)
      for (const p of index.slice(f * 3, f * 3 + 3))
        on[loose[f]].add(now.get(p));
  });
  for (const p of tell.keys()) tell[p] = on[1].has(p) - on[0].has(p);
  return { tell, seams: seam.length / 2, walls };
}
