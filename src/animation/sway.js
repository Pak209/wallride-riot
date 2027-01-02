// What hangs loose on a skater: hair, the end of a scarf, a strap, the edges of
// a jacket. The body is animated and these follow from it, by physics alone. A
// strand is a chain of weights in the world's own space, each on a rod that
// starts at the end of the last one: so it stays behind when the body starts,
// swings out in a bend and on when the body stops, and nobody has to tell it.
// Gravity, the air it moves through and what it is made of do the rest (SWAY in
// config.js); where it hangs, how long it is and what it must not go through
// comes with the model, from tools/bodies.mjs.
import { Line3, Quaternion, Vector3 } from "three";
import { SWAY } from "../core/config.js";
import { PI, abs, cos, floor, max, min, sin, sqrt } from "../core/math.js";
import { LIMIT, RADIUS, collide, groundAt } from "../core/world.js";

// It moves in steps of its own, so that it swings alike at any frame rate. The
// rest of a frame that is no whole step is drawn, but not kept.
const STEP = 1 / 120,
  RAD = PI / 180,
  NEAR = 0.4, // how far over the ground strands start to look for it, in metres
  REACH = 0.4, // and a wall, beyond the room that a body takes
  LEAN = 1.2; // how much rather a leg pushes a jacket out than away from itself
// The place in the frame that a step ends at, from 0 to 1, and how long it is;
// where the bone is by then, and how it moved and turned; and how a link is
// turned. (A number that is handed to a function may be put in a box and thrown
// away, so these are kept here.)
const AT = new Float64Array(2),
  HERE = new Float64Array(7),
  GO = new Float64Array(6),
  TURN = new Float64Array(4),
  FOOT = new Float64Array(3), // the same for the whole body
  RIDE = new Float64Array(3),
  SPOT = { x: 0, y: 0, z: 0 };

export class Strands {
  // `model` stands as it was modelled.
  constructor(model) {
    this.time = new Float64Array(1);
    this.from = new Float64Array(3); // where the body stood last frame, and now
    this.to = new Float64Array(3);
    // The nearest wall: which way it faces and how far that way it is; from where
    // up to where; and the middle of it and half its length.
    this.wall = new Float64Array(7);
    this.list = [];
    model.updateMatrixWorld(true);
    model.traverse((o) => {
      const own = o.isBone && SWAY[o.userData.sway];
      if (own) this.list.push(this.hang(o, own, model));
    });
  }
  hang(first, own, model) {
    const { links, tip, out, clear = [] } = first.userData,
      list = (n) => new Float64Array(n),
      bones = [first];
    while (bones.length < links)
      bones.push(bones.at(-1).children.find((o) => o.isBone));
    const at = first.position.toArray(),
      s = {
        own,
        n: links,
        on: first.parent,
        bones,
        hook: Float64Array.from(at), // where it hangs, for the bone it hangs on
        way: list(links * 3), // the way each link points at rest
        long: list(links),
        stay: list(links * 3), // and where it ends, for that same bone
        stiff: list(links),
        damp: list(links),
        reach: list(links * 2), // cosine and sine of how far each may turn
        // The rest of its numbers. SWAY has them in objects of many shapes, and to
        // read one from those makes garbage.
        hard: own.hard,
        flutter: own.flutter,
        lift: own.lift,
        rub: own.rub ?? 0,
        fast: own.fast ?? SWAY.fast,
        air: Float64Array.from(own.air),
        out: out && Float64Array.from(out, (v) => v / Math.hypot(...out)),
        p: list(links * 3),
        v: list(links * 3),
        was: list(8), // the bone it hangs on, last frame: place, turn and size
        now: list(8),
        then: list(7), // and at the last step
        go: list(6), // how that moved and turned in that step, in a second
        base: list(3), // and where the whole body stood, and how that moved
        ride: list(3),
        // Each has a flutter of its own, or a jacket would open like an umbrella.
        seed: list(1).fill(this.list.length * 1.7),
        beat: list(1).fill(this.list.length * 1.7),
        lies: list(links), // how much it rubs on the body that it lies on
        thick: list(links), // how far its skin is from its middle there
        low: list(links), // no weight of it gets lower than this by the end of a
        had: list(links), // frame, and than that at its start
        near: 0, // so close to the ground its bone has to be to look for it
        left: list(1), // seconds since its last step
        fresh: true,
      };
    bones.forEach((_, j) => {
      const to = bones[j + 1]?.position.toArray() ?? tip,
        l = Math.hypot(...to),
        turn = (own.reach[j] ?? own.reach.at(-1)) * RAD;
      s.long[j] = l;
      s.way.set(
        to.map((v) => v / l),
        j * 3,
      );
      s.stay.set(
        to.map((v, k) => (at[k] += v)),
        j * 3,
      );
      // Like a pendulum it also swings back by its own weight.
      s.stiff[j] =
        (own.stiff[j] ?? own.stiff.at(-1)) + (SWAY.g * max(0, -to[1] / l)) / l;
      s.damp[j] = own.damp[j] ?? own.damp.at(-1);
      s.thick[j] = own.thick?.[j] ?? SWAY.thick;
      s.reach.set([cos(turn), sin(turn)], j * 2);
    });
    s.near = NEAR + s.long.reduce((a, l) => a + l, 0);
    place(s.on, s.now);
    lie(s);
    // What a strand touches at rest is made a little smaller, so that it can
    // come to rest there.
    s.clear = clear.map(([name, ...d]) => {
      const c = {
        bone: model.getObjectByName(name),
        // Its two ends. For what lies on that leg and goes along with it, a point
        // beside the first as well: on the side that it lies on.
        ends: Float64Array.from([
          ...d.slice(0, 6),
          ...(own.leg ? s.out : []).map((v, k) => d[k] + v / s.now[7]),
        ]),
        r: list(1).fill(d[6] * s.now[7]),
      };
      c.was = list(c.ends.length);
      c.now = list(c.ends.length);
      ends(c);
      const at = (l, i) => new Vector3().fromArray(l, i),
        rod = new Line3(at(c.now, 0), at(c.now, 3));
      for (let i = 0; i < links * 3; i += 3) {
        const p = at(s.p, i),
          far = p.distanceTo(rod.closestPointToPoint(p, true, new Vector3()));
        c.r[0] = min(c.r[0], far - 0.002);
      }
      return c;
    });
    return s;
  }
  // Called when the body stands where it is drawn, with its feet `at` that place.
  // `snap`: it was put there.
  // `still`: nothing swings, for a skater who is far away.
  update(dt, at, snap = dt >= 0.5) {
    const { from, to } = this;
    if (this.still) return void (this.woke = true);
    if (this.woke) ((snap = true), (this.woke = false));
    from.set(to);
    to[0] = at.x;
    to[1] = at.y;
    to[2] = at.z;
    if (this.list.length) this.beside();
    for (const s of this.list) {
      const { was, now, left } = s;
      was.set(now);
      place(s.on, now);
      this.under(s);
      for (const c of s.clear) {
        c.was.set(c.now);
        ends(c);
      }
      // The same turn can be written in two ways. The one nearer to the last.
      if (
        was[3] * now[3] + was[4] * now[4] + was[5] * now[5] <
        -was[6] * now[6]
      )
        for (let k = 3; k < 7; k++) now[k] = -now[k];
      const x = now[0] - was[0],
        y = now[1] - was[1],
        z = now[2] - was[2],
        far = 1.5 + dt * 60;
      if (snap || !(x * x + y * y + z * z < far * far)) {
        this.rest(s);
        continue;
      }
      if (dt === 0) {
        // Time stands still. The strand goes along if the body is moved.
        for (let i = 0; i < s.p.length; i += 3) {
          s.p[i] += x;
          s.p[i + 1] += y;
          s.p[i + 2] += z;
        }
        s.then[0] += x;
        s.then[1] += y;
        s.then[2] += z;
        for (let i = 0; i < 3; i++) s.base[i] += to[i] - from[i];
      } else if (s.fresh) this.start(s, dt);
      const all = left[0] + dt,
        steps = floor(all / STEP + 1e-6);
      AT[1] = STEP;
      for (let i = 1; i <= steps; i++) {
        AT[0] = min(1, (i * STEP - left[0]) / dt);
        this.step(s, true);
      }
      left[0] = max(0, all - steps * STEP);
      AT[0] = 1;
      AT[1] = left[0];
      this.step(s, false);
    }
    this.time[0] += dt;
  }
  // Finds the wall beside the bone that the first strand hangs on.
  beside() {
    const { wall } = this,
      at = this.list[0].on.matrixWorld.elements;
    SPOT.x = at[12];
    SPOT.y = this.to[1];
    SPOT.z = at[14];
    const { hit, nx, nz, top, box } = collide(SPOT, REACH);
    wall[0] = nx;
    wall[1] = nz;
    wall[2] = -LIMIT - RADIUS;
    wall[3] = box?.base || -1e9;
    wall[4] = hit ? top : -1e9;
    wall[5] = 0;
    wall[6] = 1e9;
    if (!box) return;
    wall[2] = nx * box.x + nz * box.z + (nx ? box.hx : box.hz);
    wall[5] = nx ? box.z : box.x;
    wall[6] = nx ? box.hz : box.hx;
  }
  // The ground under each weight where it will be about the end of the frame. It
  // is for the body to stay out of what it is in already, like a box beside it.
  under({ was, now, near, low, had, thick, p }) {
    const y = this.to[1];
    for (let j = 0, i = 0; j < low.length; j++, i += 3) {
      const g =
        now[1] < y + near
          ? thick[j] +
            groundAt(
              p[i] + now[0] - was[0],
              p[i + 2] + now[2] - was[2],
              min(y + 0.2, p[i + 1] - 0.3),
            )
          : -1e9;
      had[j] = low[j] < -1e8 ? g : low[j];
      low[j] = g;
    }
  }
  // Lets a strand hang still from a body that does not move.
  rest(s) {
    s.was.set(s.now);
    for (let k = 0; k < 7; k++) s.then[k] = s.now[k];
    for (const c of s.clear) c.was.set(c.now);
    s.go.fill(0);
    s.base.set(this.to);
    s.ride.fill(0);
    s.v.fill(0);
    s.left[0] = 0;
    s.fresh = true;
    lie(s);
    this.under(s);
    s.had.set(s.low);
    AT[0] = 1;
    AT[1] = STEP;
    for (let i = 0; i < 90; i++) this.step(s, true);
    s.v.fill(0);
    AT[1] = 0;
    this.step(s, false);
  }
  // From there it sets off as fast as the body.
  start(s, dt) {
    const { was, now, go, p, v } = s;
    AT[1] = dt;
    pace(was, now, go);
    for (let i = 0; i < 3; i++) {
      s.base[i] = this.from[i];
      s.ride[i] = (this.to[i] - this.from[i]) / dt;
    }
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i] - was[0],
        y = p[i + 1] - was[1],
        z = p[i + 2] - was[2];
      v[i] = go[0] + go[4] * z - go[5] * y;
      v[i + 1] = go[1] + go[5] * x - go[3] * z;
      v[i + 2] = go[2] + go[3] * y - go[4] * x;
    }
    s.fresh = false;
  }
  // One step of one strand, link by link from where it hangs. `keep`: or else it
  // is only drawn.
  step(s, keep) {
    const u = AT[0],
      h = AT[1],
      { was, now, then, go, hook, way, long, stay, stiff, damp } = s,
      { reach, hard, flutter, lift, rub, air, lies, p, v } = s,
      size = now[7],
      { low, had, thick } = s,
      { wall } = this,
      most = h * s.fast, // as far as anything may move it in this step
      seed = s.seed[0],
      time = this.time[0];
    // The bone it hangs on at that moment.
    let ax = was[0] + (now[0] - was[0]) * u,
      ay = was[1] + (now[1] - was[1]) * u,
      az = was[2] + (now[2] - was[2]) * u,
      qx = was[3] + (now[3] - was[3]) * u,
      qy = was[4] + (now[4] - was[4]) * u,
      qz = was[5] + (now[5] - was[5]) * u,
      qw = was[6] + (now[6] - was[6]) * u,
      k = 1 / sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
    qx *= k;
    qy *= k;
    qz *= k;
    qw *= k;
    HERE[0] = ax;
    HERE[1] = ay;
    HERE[2] = az;
    HERE[3] = qx;
    HERE[4] = qy;
    HERE[5] = qz;
    HERE[6] = qw;
    // Taken from step to step, not from frame to frame, or it would be late or
    // early by as much as the two are out of time.
    if (h > 0) pace(then, HERE, GO);
    else GO.set(go);
    // GO has twice the sine of half that turn, in a second. This is its cosine.
    const half = GO[3] * GO[3] + GO[4] * GO[4] + GO[5] * GO[5],
      round = sqrt(max(0, 1 - (h * h * half) / 4));
    // It goes along with most of a change of speed: nobody could take what the
    // game asks of these bodies. Where the bone only bobs about on a body that
    // rides on, it goes along with nearly all: a neck and a back take that, or
    // hair would pump with every stride. What is as fast as a blow, it feels.
    const { base, ride } = s,
      { from, to } = this;
    let bob = 0,
      last = 0;
    for (let i = 0; i < 3; i++) {
      FOOT[i] = from[i] + (to[i] - from[i]) * u;
      RIDE[i] = h > 0 ? (FOOT[i] - base[i]) / h : ride[i];
      bob += (GO[i] - RIDE[i]) ** 2;
      last += (go[i] - ride[i]) ** 2;
    }
    const full = SWAY.felt * min(1, max(bob, last) / SWAY.bob ** 2),
      less = SWAY.felt - full,
      kx = (GO[0] - go[0]) * (1 - full) - (RIDE[0] - ride[0]) * less,
      ky = (GO[1] - go[1]) * (1 - full) - (RIDE[1] - ride[1]) * less,
      kz = (GO[2] - go[2]) * (1 - full) - (RIDE[2] - ride[2]) * less;
    if (keep) {
      then.set(HERE);
      go.set(GO);
      base.set(FOOT);
      ride.set(RIDE);
    }
    const rx = qx,
      ry = qy,
      rz = qz,
      rw = qw;
    // The joint of the next link and how it moves.
    let x = hook[0] * size,
      y = hook[1] * size,
      z = hook[2] * size,
      tx = 2 * (qy * z - qz * y),
      ty = 2 * (qz * x - qx * z),
      tz = 2 * (qx * y - qy * x);
    x += qw * tx + qy * tz - qz * ty;
    y += qw * ty + qz * tx - qx * tz;
    z += qw * tz + qx * ty - qy * tx;
    let jx = ax + x,
      jy = ay + y,
      jz = az + z,
      jvx = GO[0] + GO[4] * z - GO[5] * y,
      jvy = GO[1] + GO[5] * x - GO[3] * z,
      jvz = GO[2] + GO[3] * y - GO[4] * x;
    // The air is never quite still, and what is dragged through it flutters: to
    // the sides, up and down, and faster at speed.
    const bx = SWAY.breeze * sin(time * 0.83 + seed),
      by = SWAY.breeze * 0.3 * sin(time * 1.31 + seed * 2),
      bz = SWAY.breeze * sin(time * 0.57 + seed * 3),
      wx = bx - GO[0],
      wy = by - GO[1],
      wz = bz - GO[2],
      flat = sqrt(wx * wx + wz * wz) + 1e-3,
      fast = sqrt(flat * flat + wy * wy),
      sx = -wz / flat,
      sz = wx / flat,
      ux = (wy * sz) / fast,
      uy = (wz * sx - wx * sz) / fast,
      uz = (-wy * sx) / fast,
      push = min(fast, SWAY.most) ** 2,
      beat = s.beat[0] + h * (SWAY.beat[0] + SWAY.beat[1] * fast) * 2 * PI;
    if (keep) s.beat[0] = beat > 2e3 * PI ? beat - 2e3 * PI : beat;
    // Which way is out; and how far the last link is from where the body alone
    // would have taken it.
    let nx = 0,
      ny = 0,
      nz = 0,
      gapX = 0,
      gapY = 0,
      gapZ = 0;
    if (s.out) {
      nx = s.out[0];
      ny = s.out[1];
      nz = s.out[2];
      tx = 2 * (ry * nz - rz * ny);
      ty = 2 * (rz * nx - rx * nz);
      tz = 2 * (rx * ny - ry * nx);
      nx += rw * tx + ry * tz - rz * ty;
      ny += rw * ty + rz * tx - rx * tz;
      nz += rw * tz + rx * ty - ry * tx;
    }
    for (let j = 0; j < s.n; j++) {
      const i = j * 3,
        l = long[j] * size,
        soft = damp[j] * (1 + lies[j]),
        ox = way[i],
        oy = way[i + 1],
        oz = way[i + 2],
        ix = v[i] + kx,
        iy = v[i + 1] + ky,
        iz = v[i + 2] + kz;
      // Where the last link would have it.
      tx = 2 * (qy * oz - qz * oy);
      ty = 2 * (qz * ox - qx * oz);
      tz = 2 * (qx * oy - qy * ox);
      const dx = ox + qw * tx + qy * tz - qz * ty,
        dy = oy + qw * ty + qz * tx - qx * tz,
        dz = oz + qw * tz + qx * ty - qy * tx;
      // What moves it, from where it would get to by itself.
      let ex = jx + dx * l - p[i] - h * ix,
        ey = jy + dy * l - p[i + 1] - h * iy,
        ez = jz + dz * l - p[i + 2] - h * iz;
      const hold =
          stiff[j] * (1 + (hard * (ex * ex + ey * ey + ez * ez)) / (l * l)),
        // It was modelled hanging, so only what is new about its weight counts.
        gx = SWAY.g * 2 * (qx * qy - qw * qz),
        gy = SWAY.g * -2 * (qx * qx + qz * qz),
        gz = SWAY.g * 2 * (qy * qz + qw * qx),
        vx = bx - ix,
        vy = by - iy,
        vz = bz - iz,
        drag = air[0] + air[1] * sqrt(vx * vx + vy * vy + vz * vz),
        // It runs down the strand, and no two beats are the same.
        a =
          push *
          flutter *
          (sin(beat - j * 1.2) + 0.7 * sin(beat * 0.43 - j * 0.6)),
        b = push * flutter * 0.7 * sin(beat * 1.37 - j * 1.2),
        c = push * lift * (0.6 + 0.4 * sin(beat * 0.83)),
        slow = 1 / (1 + h * (soft + drag));
      let vnx =
          (ix +
            h *
              (hold * ex +
                gx +
                soft * (jvx + (GO[4] * dz - GO[5] * dy) * l) +
                drag * bx +
                a * sx +
                b * ux +
                c * nx)) *
          slow,
        vny =
          (iy +
            h *
              (hold * ey +
                gy +
                soft * (jvy + (GO[5] * dx - GO[3] * dz) * l) +
                drag * by +
                b * uy +
                c * ny)) *
          slow,
        vnz =
          (iz +
            h *
              (hold * ez +
                gz +
                soft * (jvz + (GO[3] * dy - GO[4] * dx) * l) +
                drag * bz +
                a * sz +
                b * uz +
                c * nz)) *
          slow;
      // Where it would be if it just went along with the body, by which cloth is
      // carried round as well. It never gets further from there than so much, or
      // it would lash about.
      let alongX = p[i] + h * GO[0],
        alongY = p[i + 1] + h * GO[1],
        alongZ = p[i + 2] + h * GO[2];
      if (s.out) {
        x = alongX - ax;
        y = alongY - ay;
        z = alongZ - az;
        tx = h * (GO[4] * z - GO[5] * y);
        ty = h * (GO[5] * x - GO[3] * z);
        tz = h * (GO[3] * y - GO[4] * x);
        alongX += round * tx + (h / 2) * (GO[4] * tz - GO[5] * ty);
        alongY += round * ty + (h / 2) * (GO[5] * tx - GO[3] * tz);
        alongZ += round * tz + (h / 2) * (GO[3] * ty - GO[4] * tx);
      }
      x = p[i] + h * vnx - alongX;
      y = p[i + 1] + h * vny - alongY;
      z = p[i + 2] + h * vnz - alongZ;
      k = min(1, most / (sqrt(x * x + y * y + z * z) + 1e-9));
      x = alongX + x * k;
      y = alongY + y * k;
      z = alongZ + z * k;
      // Out of the body, as long as it is, and turned no further than it can: one
      // may undo the other, so again until all of it holds.
      let near = -1,
        bottom = had[j] + (low[j] - had[j]) * u,
        side = wall[2] + thick[j];
      if (s.out) {
        // Where it lies on the body at rest. Neither the ground nor a wall pushes
        // it further than there, or it would have to go into the body.
        ex = stay[i] * size;
        ey = stay[i + 1] * size;
        ez = stay[i + 2] * size;
        tx = 2 * (ry * ez - rz * ey);
        ty = 2 * (rz * ex - rx * ez);
        tz = 2 * (rx * ey - ry * ex);
        ex += ax + rw * tx + ry * tz - rz * ty;
        ey += ay + rw * ty + rz * tx - rx * tz;
        ez += az + rw * tz + rx * ty - ry * tx;
        bottom = min(bottom, ey);
        side = min(side, ex * wall[0] + ez * wall[1]);
      }
      for (let r = 0, hit = true; hit && r < 6; r++) {
        hit = false;
        if (s.out) {
          const deep = (ex - x) * nx + (ey - y) * ny + (ez - z) * nz;
          if (deep > 0) {
            x += nx * deep;
            y += ny * deep;
            z += nz * deep;
            hit = deep > 1e-3;
          }
          near = deep;
        }
        // It does not get into the ground or the nearest wall. If they turn up
        // where it is, it comes out as fast as it ever moves.
        const up = min(bottom, max(y, p[i + 1] + most)) - y;
        if (up > 0) {
          y += up;
          if (up > 1e-3) hit = true;
        }
        if (
          y > wall[3] &&
          y < wall[4] &&
          abs((wall[0] ? z : x) - wall[5]) < wall[6]
        ) {
          const at = x * wall[0] + z * wall[1],
            old = p[i] * wall[0] + p[i + 2] * wall[1],
            off = min(side, max(at, old + most)) - at;
          if (off > 0) {
            x += wall[0] * off;
            z += wall[1] * off;
            if (off > 1e-3) hit = true;
          }
        }
        for (let c = 0; c < s.clear.length; c++) {
          // Out of a head, a neck, a leg: a ball, or a rod with round ends.
          const { was: o, now: e, r } = s.clear[c],
            cx = o[0] + (e[0] - o[0]) * u,
            cy = o[1] + (e[1] - o[1]) * u,
            cz = o[2] + (e[2] - o[2]) * u,
            mx = o[3] + (e[3] - o[3]) * u - cx,
            my = o[4] + (e[4] - o[4]) * u - cy,
            mz = o[5] + (e[5] - o[5]) * u - cz,
            t = max(
              0,
              min(
                1,
                ((x - cx) * mx + (y - cy) * my + (z - cz) * mz) /
                  (mx * mx + my * my + mz * mz + 1e-9),
              ),
            ),
            fx = x - cx - mx * t,
            fy = y - cy - my * t,
            fz = z - cz - mz * t,
            f = sqrt(fx * fx + fy * fy + fz * fz) + 1e-9;
          near = max(near, r[0] - f);
          if (f < r[0]) {
            // Straight away from its middle. But cloth is on one side of a leg and
            // must not come out at the back: on that away from the body, or on the
            // leg's own, however far that is up.
            const leg = o.length > 6;
            let gx = fx / f + LEAN * (leg ? o[6] + (e[6] - o[6]) * u - cx : nx),
              gy = fy / f + LEAN * (leg ? o[7] + (e[7] - o[7]) * u - cy : ny),
              gz = fz / f + LEAN * (leg ? o[8] + (e[8] - o[8]) * u - cz : nz);
            k = 1 / (sqrt(gx * gx + gy * gy + gz * gz) + 1e-9);
            gx *= k;
            gy *= k;
            gz *= k;
            const b = fx * gx + fy * gy + fz * gz;
            let way = sqrt(b * b + r[0] * r[0] - f * f) - b;
            if (s.out) {
              // And no faster than it ever moves, or a knee that comes up under it
              // would throw it into the air.
              const bx = x - alongX,
                by = y - alongY,
                bz = z - alongZ,
                a = bx * gx + by * gy + bz * gz,
                room = a * a + most * most - bx * bx - by * by - bz * bz;
              way = min(way, max(0, sqrt(max(0, room)) - a));
            }
            x += gx * way;
            y += gy * way;
            z += gz * way;
            if (way > 1e-3) hit = true;
          }
        }
        x -= jx;
        y -= jy;
        z -= jz;
        k = 1 / (sqrt(x * x + y * y + z * z) + 1e-9);
        x *= k;
        y *= k;
        z *= k;
        const far = x * dx + y * dy + z * dz,
          least = reach[j * 2];
        if (far < least) {
          x -= dx * far;
          y -= dy * far;
          z -= dz * far;
          k = reach[j * 2 + 1] / (sqrt(x * x + y * y + z * z) + 1e-9);
          x = dx * least + x * k;
          y = dy * least + y * k;
          z = dz * least + z * k;
        }
        x = jx + x * l;
        y = jy + y * l;
        z = jz + z * l;
      }
      if (s.out) {
        // Nor does all of that together move it any faster, but for what the link
        // before it did. Caught between the body and a leg, it would turn over on
        // the spot.
        alongX += gapX;
        alongY += gapY;
        alongZ += gapZ;
        x -= alongX;
        y -= alongY;
        z -= alongZ;
        k = min(1, most / (sqrt(x * x + y * y + z * z) + 1e-9));
        x = alongX + x * k - jx;
        y = alongY + y * k - jy;
        z = alongZ + z * k - jz;
        k = l / (sqrt(x * x + y * y + z * z) + 1e-9);
        x = jx + x * k;
        y = jy + y * k;
        z = jz + z * k;
        gapX += x - alongX;
        gapY += y - alongY;
        gapZ += z - alongZ;
      }
      if (keep) {
        v[i] = vnx = (x - p[i]) / h;
        v[i + 1] = vny = (y - p[i + 1]) / h;
        v[i + 2] = vnz = (z - p[i + 2]) / h;
        p[i] = x;
        p[i + 1] = y;
        p[i + 2] = z;
        // Cloth on cloth does not slide far: from a centimetre away it rubs.
        if (rub) lies[j] = rub * max(0, min(1, 1 + near * 100));
      }
      jvx = vnx;
      jvy = vny;
      jvz = vnz;
      const px = (x - jx) / l,
        py = (y - jy) / l,
        pz = (z - jz) / l;
      jx = x;
      jy = y;
      jz = z;
      // Its turn, for the link before it: the shortest from rest to there.
      tx = 2 * (py * qz - pz * qy);
      ty = 2 * (pz * qx - px * qz);
      tz = 2 * (px * qy - py * qx);
      ex = px + qw * tx - qy * tz + qz * ty;
      ey = py + qw * ty - qz * tx + qx * tz;
      ez = pz + qw * tz - qx * ty + qy * tx;
      let cx = oy * ez - oz * ey,
        cy = oz * ex - ox * ez,
        cz = ox * ey - oy * ex,
        cw = 1 + ox * ex + oy * ey + oz * ez;
      k = 1 / (sqrt(cx * cx + cy * cy + cz * cz + cw * cw) + 1e-9);
      cx *= k;
      cy *= k;
      cz *= k;
      cw *= k;
      if (!keep) {
        TURN[0] = cx;
        TURN[1] = cy;
        TURN[2] = cz;
        TURN[3] = cw;
        turn(s.bones[j]);
      }
      tx = qw * cx + qx * cw + qy * cz - qz * cy;
      ty = qw * cy - qx * cz + qy * cw + qz * cx;
      tz = qw * cz + qx * cy - qy * cx + qz * cw;
      qw = qw * cw - qx * cx - qy * cy - qz * cz;
      qx = tx;
      qy = ty;
      qz = tz;
    }
  }
}

function turn(bone) {
  bone.quaternion.fromArray(TURN);
  bone.updateMatrix();
  bone.matrixWorld.multiplyMatrices(bone.parent.matrixWorld, bone.matrix);
}
// How a bone moves and turns from one place to the next in AT[1] seconds. The
// turns between two steps are small.
function pace(a, b, to) {
  const k = 1 / AT[1],
    q = 2 * k;
  to[0] = (b[0] - a[0]) * k;
  to[1] = (b[1] - a[1]) * k;
  to[2] = (b[2] - a[2]) * k;
  to[3] = q * (b[3] * a[6] - b[6] * a[3] - b[4] * a[5] + b[5] * a[4]);
  to[4] = q * (b[4] * a[6] - b[6] * a[4] - b[5] * a[3] + b[3] * a[5]);
  to[5] = q * (b[5] * a[6] - b[6] * a[5] - b[3] * a[4] + b[4] * a[3]);
}
const W = new Quaternion(),
  P = new Vector3();
// Puts a strand where it was modelled, whatever pulls at it.
function lie({ now, stay, p }) {
  W.fromArray(now, 3);
  for (let i = 0; i < p.length; i += 3) {
    P.fromArray(stay, i).multiplyScalar(now[7]).applyQuaternion(W);
    p[i] = now[0] + P.x;
    p[i + 1] = now[1] + P.y;
    p[i + 2] = now[2] + P.z;
  }
}
// Where a bone is, how it is turned and how large it is drawn.
function place({ matrixWorld: { elements: m } }, to) {
  const s = sqrt(m[0] * m[0] + m[1] * m[1] + m[2] * m[2]),
    k = 1 / s,
    a = m[0] * k,
    b = m[5] * k,
    c = m[10] * k,
    t = a + b + c;
  to[0] = m[12];
  to[1] = m[13];
  to[2] = m[14];
  to[7] = s;
  if (t > 0) {
    const r = 0.5 / sqrt(t + 1);
    to[3] = (m[6] - m[9]) * k * r;
    to[4] = (m[8] - m[2]) * k * r;
    to[5] = (m[1] - m[4]) * k * r;
    to[6] = 0.25 / r;
  } else if (a > b && a > c) {
    const r = 0.5 / sqrt(1 + a - b - c);
    to[3] = 0.25 / r;
    to[4] = (m[1] + m[4]) * k * r;
    to[5] = (m[8] + m[2]) * k * r;
    to[6] = (m[6] - m[9]) * k * r;
  } else if (b > c) {
    const r = 0.5 / sqrt(1 + b - a - c);
    to[3] = (m[1] + m[4]) * k * r;
    to[4] = 0.25 / r;
    to[5] = (m[6] + m[9]) * k * r;
    to[6] = (m[8] - m[2]) * k * r;
  } else {
    const r = 0.5 / sqrt(1 + c - a - b);
    to[3] = (m[8] + m[2]) * k * r;
    to[4] = (m[6] + m[9]) * k * r;
    to[5] = 0.25 / r;
    to[6] = (m[1] - m[4]) * k * r;
  }
}
// Where a rod is that a strand stays out of.
function ends({ bone, ends: e, now }) {
  const m = bone.matrixWorld.elements;
  for (let i = 0; i < e.length; i += 3) {
    const x = e[i],
      y = e[i + 1],
      z = e[i + 2];
    now[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
    now[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    now[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
  }
}
