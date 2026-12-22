// Repairs an auto-rigged skater before it is packed. The auto-rigger leaves
// three faults: skin that changes bone between two neighbouring points, so it
// tears when the bones part; hands with no fingers; and an upper arm that takes
// all of its twist at the shoulder. This smooths the weights over the surface
// and adds the missing bones. It changes no shapes, only how they follow.
//
// The meshes stand in a T-pose: arms along x, palms down, thumbs forward.
const { hypot, max, min, abs } = Math;
const smooth = (t) => ((t = min(1, max(0, t))), t * t * (3 - 2 * t));

export function fixRig(doc, poses = null, log = console.log) {
  const root = doc.getRoot(),
    node = root.listNodes().find((n) => n.getSkin()),
    skin = node.getSkin(),
    prim = node.getMesh().listPrimitives()[0],
    P = prim.getAttribute("POSITION").getArray(),
    index = prim.getIndices().getArray(),
    J0 = prim.getAttribute("JOINTS_0"),
    W0 = prim.getAttribute("WEIGHTS_0"),
    joints = skin.listJoints(),
    names = joints.map((j) => j.getName()),
    count = P.length / 3;

  // ---- points that share a place are one point, whatever their texture seam
  const seen = new Map(),
    weld = new Uint32Array(count);
  let n = 0;
  for (let i = 0; i < count; i++) {
    const k = [0, 1, 2].map((c) => Math.round(P[i * 3 + c] * 1e5)).join();
    if (!seen.has(k)) seen.set(k, n++);
    weld[i] = seen.get(k);
  }
  const X = new Float64Array(n * 3);
  for (let i = 0; i < count; i++)
    for (let c = 0; c < 3; c++) X[weld[i] * 3 + c] = P[i * 3 + c];
  const near = Array.from({ length: n }, () => new Map());
  const dist = (a, b) =>
    hypot(
      X[a * 3] - X[b * 3],
      X[a * 3 + 1] - X[b * 3 + 1],
      X[a * 3 + 2] - X[b * 3 + 2],
    );
  for (let i = 0; i < index.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const a = weld[index[i + k]],
        b = weld[index[i + ((k + 1) % 3)]];
      if (a === b) continue;
      const d = dist(a, b);
      near[a].set(b, d);
      near[b].set(a, d);
    }
  // Shortest way over the surface from a set of points.
  const walk = (from, limit) => {
    const far = new Float64Array(n).fill(Infinity),
      open = [...from];
    for (const i of open) far[i] = 0;
    while (open.length) {
      // Small regions only, so a plain queue is quick enough.
      const a = open.shift();
      for (const [b, d] of near[a])
        if (far[a] + d < far[b] - 1e-9 && far[a] + d < limit) {
          far[b] = far[a] + d;
          open.push(b);
        }
    }
    return far;
  };

  // ---- weights as a table: one row for each point, one column for each bone
  const at = (name) => {
    const i = names.indexOf(name);
    if (i < 0) throw new Error("Rig has no " + name);
    return i;
  };
  const inverse = skin.getInverseBindMatrices().getArray(),
    place = names.map((_, j) => {
      // Rest position of a bone: the inverse of a rotation and an offset.
      const m = inverse.subarray(j * 16, j * 16 + 16),
        s = m[0] * m[0] + m[1] * m[1] + m[2] * m[2];
      return [0, 1, 2].map(
        (c) =>
          -(m[c * 4] * m[12] + m[c * 4 + 1] * m[13] + m[c * 4 + 2] * m[14]) / s,
      );
    });
  const extra = []; // bones to add: name, parent, place
  const bone = (name, parent, p) => {
    extra.push({ name, parent, p });
    return names.length + extra.length - 1;
  };
  const B = names.length + 12;
  let W = new Float64Array(n * B);
  const four = [0, 0, 0, 0],
    share = [0, 0, 0, 0];
  for (let i = 0; i < count; i++) {
    J0.getElement(i, four);
    W0.getElement(i, share);
    for (let k = 0; k < 4; k++) W[weld[i] * B + four[k]] += share[k];
  }
  const total = (i) => {
    let s = 0;
    for (let b = 0; b < B; b++) s += W[i * B + b];
    return s || 1;
  };
  const even = () => {
    for (let i = 0; i < n; i++) {
      const s = total(i);
      for (let b = 0; b < B; b++) W[i * B + b] /= s;
    }
  };
  even();
  const fold = (from, to) => {
    for (let i = 0; i < n; i++) {
      W[i * B + to] += W[i * B + from];
      W[i * B + from] = 0;
    }
  };
  // A skate is one stiff piece, and so is a head.
  fold(at("LeftToeBase"), at("LeftFoot"));
  fold(at("RightToeBase"), at("RightFoot"));
  for (const j of ["head_end", "headfront"])
    if (names.includes(j)) fold(at(j), at("Head"));

  // ---- smoothing over the surface
  // Every point leans towards its neighbours, more so the closer they are.
  // How much is set per point, so stiff parts keep their edges.
  const loose = new Float64Array(n).fill(1);
  const blur = (rounds, keep) => {
    let to = new Float64Array(n * B);
    for (let r = 0; r < rounds; r++) {
      for (let i = 0; i < n; i++) {
        const l = loose[i] * 0.6;
        let s = 0;
        for (let b = 0; b < B; b++) to[i * B + b] = 0;
        for (const [k, d] of near[i]) {
          const w = 1 / (d + 0.004);
          s += w;
          for (let b = 0; b < B; b++) to[i * B + b] += w * W[k * B + b];
        }
        for (let b = 0; b < B; b++)
          to[i * B + b] = W[i * B + b] * (1 - l) + (to[i * B + b] / s) * l;
      }
      [W, to] = [to, W];
      keep?.();
    }
  };
  // ---- a bone that has no business at a point
  // Loose jackets were given to the thighs below them and the arms above them.
  const hips = at("Hips"),
    chest = names.includes("Spine01") ? at("Spine01") : hips,
    sides = ["Left", "Right"];
  const hem = () => {
    for (const s of sides) {
      const leg = at(s + "UpLeg"),
        arm = [at(s + "Arm"), at(s + "ForeArm"), at(s + "Hand")],
        [ax, ay] = place[arm[0]],
        out = Math.sign(ax);
      for (let i = 0; i < n; i++) {
        const y = X[i * 3 + 1],
          up = smooth((y - place[leg][1] - 0.04) / 0.12),
          w = W[i * B + leg] * up;
        W[i * B + leg] -= w;
        W[i * B + hips] += w;
        // Arms reach straight out, so nothing far below them is an arm.
        const down = smooth((ay - y - 0.13) / 0.14),
          inside = smooth((ax + out * 0.1 - X[i * 3]) * out * 8);
        for (const b of arm) {
          const v = W[i * B + b] * down * inside;
          W[i * B + b] -= v;
          W[i * B + chest] += v;
        }
      }
    }
  };
  hem();
  blur(4, hem);
  even();

  // ---- parts that follow one bone
  const stiff = (i, b, k) => {
    for (let q = 0; q < B; q++) W[i * B + q] *= 1 - k;
    W[i * B + b] += k;
  };
  // ---- upper arm: the half nearest the shoulder gets a bone of its own
  for (const s of sides) {
    const arm = at(s + "Arm"),
      a = place[arm][0],
      e = place[at(s + "ForeArm")][0],
      b = bone(s + "ArmTwist", s + "Shoulder", place[arm]);
    for (let i = 0; i < n; i++) {
      const t = (X[i * 3] - a) / (e - a),
        w = W[i * B + arm] * (1 - smooth((t - 0.1) / 0.75));
      W[i * B + arm] -= w;
      W[i * B + b] += w;
    }
  }

  // ---- hands: three finger joints that fold together, and a thumb of two
  const hands = {};
  for (const s of sides) {
    const hand = at(s + "Hand"),
      [wx, wy] = place[hand],
      out = Math.sign(wx),
      own = [];
    let tip = 0;
    for (let i = 0; i < n; i++)
      if ((X[i * 3] - wx) * out > -0.03 && X[i * 3 + 1] > wy - 0.2) {
        own.push(i);
        tip = max(tip, (X[i * 3] - wx) * out);
      }
    const along = (i) => ((X[i * 3] - wx) * out) / tip,
      middle = (lo, hi, c) => {
        let a = Infinity,
          b = -Infinity;
        for (const i of own)
          if (along(i) > lo && along(i) < hi) {
            a = min(a, X[i * 3 + c]);
            b = max(b, X[i * 3 + c]);
          }
        return [(a + b) / 2, b - a];
      };
    const zc = middle(0.84, 0.94, 2)[0];
    let reach = 0,
      end = -1;
    for (const i of own)
      if (along(i) > 0.2 && along(i) < 0.82)
        if (abs(X[i * 3 + 2] - zc) > reach) {
          reach = abs(X[i * 3 + 2] - zc);
          end = i;
        }
    const front = Math.sign(X[end * 3 + 2] - zc);
    // The thumb is what lies nearest its tip, going over the skin.
    const far = walk([end], tip * 0.6),
      belt = (lo, hi) => {
        const p = [0, 0, 0];
        let k = 0;
        for (const i of own)
          if (far[i] > lo * tip && far[i] < hi * tip) {
            k++;
            for (let c = 0; c < 3; c++) p[c] += X[i * 3 + c];
          }
        return p.map((v) => v / k);
      };
    const cut = [0.52, 0.72, 0.86],
      f = cut.map((t, k) =>
        bone(s + "Finger" + (k + 1), k ? s + "Finger" + k : s + "Hand", [
          wx + out * t * tip,
          middle(t - 0.04, t + 0.04, 1)[0],
          zc,
        ]),
      ),
      t1 = bone(s + "Thumb1", s + "Hand", belt(0.36, 0.42)),
      t2 = bone(s + "Thumb2", s + "Thumb1", belt(0.15, 0.19));
    for (const i of own) {
      const t = along(i);
      // The palm is stiff and lets go of the forearm over the wrist.
      stiff(i, hand, smooth((t + 0.1) / 0.22));
      const thumb = 1 - smooth((far[i] / tip - 0.28) / 0.14),
        last = 1 - smooth((far[i] / tip - 0.12) / 0.1);
      let left = W[i * B + hand];
      W[i * B + t2] = left * last;
      W[i * B + t1] = left * max(0, thumb - last);
      left *= 1 - max(thumb, last);
      let on = 1;
      for (let k = 2; k >= 0; k--) {
        const w = smooth((t - cut[k]) / 0.09 + 0.5);
        W[i * B + f[k]] = left * max(0, w - (1 - on));
        on = 1 - w;
      }
      W[i * B + hand] = left * on;
    }
    hands[s] = { front, tip, reach };
    log(s, "hand", tip.toFixed(3), "thumb", front, reach.toFixed(3));
  }

  // A point follows four bones at most. Taking the fifth one's share off the
  // others lets a bone fade out, where dropping it would leave a step.
  const five = new Float64Array(5);
  const trim = () => {
    for (let i = 0; i < n; i++) {
      five.fill(0);
      for (let b = i * B; b < i * B + B; b++) {
        let w = W[b];
        for (let k = 0; k < 5 && w > 0; k++)
          if (w > five[k]) [five[k], w] = [w, five[k]];
      }
      let s = 0;
      for (let b = i * B; b < i * B + B; b++)
        s += W[b] = max(0, W[b] - five[4]);
      for (let b = i * B; b < i * B + B; b++) W[b] /= s;
    }
  };

  // ---- play the poses and loosen the skin where it still tears
  even();
  if (poses) {
    const all = [...names, ...extra.map((e) => e.name)],
      from = new Map(names.map((k, i) => [k, i])),
      M = poses.map((pose) => {
        // Skinning matrices, three rows each, for points in the resting pose.
        const out = new Float64Array(all.length * 12);
        all.forEach((name, b) => {
          const w = pose[name];
          if (!w) throw new Error("The poses lack " + name);
          let up = b;
          while (up >= names.length)
            up =
              from.get(extra[up - names.length].parent) ??
              all.indexOf(extra[up - names.length].parent);
          const m = [...inverse.subarray(up * 16, up * 16 + 16)];
          if (b >= names.length) {
            const { p } = extra[b - names.length];
            for (let r = 0; r < 3; r++)
              m[12 + r] = -(m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2]);
          }
          for (let r = 0; r < 3; r++)
            for (let c = 0; c < 4; c++) {
              let v = 0;
              for (let k = 0; k < 4; k++) v += w[k * 4 + r] * m[c * 4 + k];
              out[b * 12 + r * 4 + c] = v;
            }
        });
        const d = out.subarray(0, 3);
        return { out, scale: hypot(...d) };
      }),
      edges = [];
    for (let i = 0; i < n; i++)
      for (const [k, d] of near[i])
        if (k > i && d * M[0].scale > 0.002) edges.push([i, k, d]);
    const stay = new Float64Array(n).fill(1);
    for (const s of sides) {
      const [hx, hy] = place[at(s + "Hand")],
        out = Math.sign(hx);
      for (let i = 0; i < n; i++) {
        if (X[i * 3 + 1] > hy - 0.2)
          stay[i] *= 1 - smooth(((X[i * 3] - hx) * out - 0.01) / 0.03);
        if (X[i * 3 + 1] < place[at(s + "Foot")][1])
          stay[i] *= smooth(
            (X[i * 3 + 1] - place[at(s + "Foot")][1] + 0.12) / 0.1,
          );
      }
    }
    const Q = new Float64Array(n * 3),
      heat = new Float64Array(n),
      G = new Float64Array(12);
    let best = null;
    const rounds = 100;
    for (let r = 0; r <= rounds; r++) {
      trim();
      heat.fill(0);
      let bad = 0,
        torn = 0;
      for (const { out, scale } of M) {
        for (let i = 0; i < n; i++) {
          G.fill(0);
          for (let b = 0; b < all.length; b++) {
            const w = W[i * B + b];
            if (w > 1e-4)
              for (let c = 0; c < 12; c++) G[c] += w * out[b * 12 + c];
          }
          for (let c = 0; c < 3; c++)
            Q[i * 3 + c] =
              G[c * 4] * X[i * 3] +
              G[c * 4 + 1] * X[i * 3 + 1] +
              G[c * 4 + 2] * X[i * 3 + 2] +
              G[c * 4 + 3];
        }
        for (const [a, b, d] of edges) {
          const q =
            hypot(
              Q[a * 3] - Q[b * 3],
              Q[a * 3 + 1] - Q[b * 3 + 1],
              Q[a * 3 + 2] - Q[b * 3 + 2],
            ) /
            (d * scale);
          if (q > 1.6) bad++;
          if (q > 2.5) torn++;
          const h = q > 1 ? q - 1 : (1 / max(q, 0.1) - 1) * 0.35;
          if (h > heat[a]) heat[a] = h;
          if (h > heat[b]) heat[b] = h;
        }
      }
      const cost = bad + torn * 6;
      if (!best || cost < best.cost)
        best = { cost, bad, torn, r, W: W.slice() };
      if (r % 15 === 0) log("  round", r, "stretched", bad, "torn", torn);
      for (let i = 0; i < n; i++)
        loose[i] = min(1, max(0, (heat[i] - 0.2) / 0.5)) * stay[i];
      // The skin around a tear gives too.
      for (let k = 0; k < 2; k++) {
        const old = loose.slice();
        for (let i = 0; i < n; i++)
          for (const j of near[i].keys())
            loose[i] = max(loose[i], old[j] * 0.85 * stay[i]);
      }
      blur(1);
    }
    W = best.W;
    log("  best round", best.r, "stretched", best.bad, "torn", best.torn);
  }

  // ---- back into the file
  even();
  trim();
  const where = new Map(names.map((k, i) => [k, joints[i]])),
    spot = new Map(names.map((k, i) => [k, i]));
  for (const { name, parent, p } of extra) {
    const up = where.get(parent),
      m = up.getWorldMatrix(),
      s2 = m[0] * m[0] + m[1] * m[1] + m[2] * m[2],
      d = [p[0] - m[12], p[1] - m[13], p[2] - m[14]],
      b = doc
        .createNode(name)
        .setTranslation(
          [0, 1, 2].map(
            (c) =>
              (d[0] * m[c * 4] + d[1] * m[c * 4 + 1] + d[2] * m[c * 4 + 2]) /
              s2,
          ),
        );
    up.addChild(b);
    skin.addJoint(b);
    where.set(name, b);
    spot.set(name, spot.size);
  }
  // Same axes as the parent, so only the offset differs.
  const all = skin.listJoints(),
    inv = new Float32Array(all.length * 16);
  inv.set(inverse);
  for (const { name, parent, p } of extra) {
    const o = spot.get(name) * 16,
      q = spot.get(parent) * 16;
    for (let c = 0; c < 12; c++) inv[o + c] = inv[q + c];
    for (let r = 0; r < 3; r++)
      inv[o + 12 + r] = -(
        inv[o + r] * p[0] +
        inv[o + 4 + r] * p[1] +
        inv[o + 8 + r] * p[2]
      );
    inv[o + 15] = 1;
  }
  const buffer = root.listBuffers()[0];
  skin.setInverseBindMatrices(
    doc.createAccessor().setType("MAT4").setArray(inv).setBuffer(buffer),
  );
  const J = new Uint8Array(count * 4),
    V = new Float32Array(count * 4),
    order = Array.from({ length: all.length }, (_, b) => b);
  for (let i = 0; i < count; i++) {
    const r = weld[i] * B;
    order.sort((a, b) => W[r + b] - W[r + a]);
    let s = 0;
    for (let k = 0; k < 4; k++) s += W[r + order[k]];
    for (let k = 0; k < 4; k++) {
      const w = W[r + order[k]] / s;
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
}
