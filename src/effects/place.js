// Where a skater touches the ground, and where his middle is.
import * as T from "three";
import { baseAt, groundAt, near } from "../core/world.js";
import { CONTACT } from "../core/config.js";
import {
  sin,
  cos,
  abs,
  min,
  max,
  exp,
  PI,
  clamp,
  lerp,
  smooth,
} from "../core/math.js";
import { spring } from "../animation/springs.js";

// Where the middle of a skater's body is drawn, at the height of the skates. In a
// curve the skates are to the side of it, and after a dash or a hit all of him is
// for a moment not where the game has him. What belongs to the body goes by
// this, what comes from the wheels by `Contact`.
export const middle = (a, out) =>
  out
    .copy(a.hips.position)
    .applyQuaternion(a.root.quaternion)
    .setY(0)
    .add(a.root.position);

// The shadow is one mesh for each skater: a round one, and a small dark patch
// under each row of wheels. Every point of it lies on the ground right there, so
// that it goes up ramps and down kerbs in one piece.
const { rings, dark } = CONTACT,
  circle = (n) =>
    Array.from({ length: n }, (_, i) => [
      sin((i / n) * 2 * PI),
      cos((i / n) * 2 * PI),
    ]),
  ROUND = circle(20), // the points of each ring
  OVAL = circle(8), // and of each of the two that a patch has
  PATCH = 1 + 2 * OVAL.length,
  DISC = 1 + rings.length * ROUND.length,
  POINTS = DISC + 2 * PATCH;
function shape() {
  const index = [],
    uv = new Float32Array(POINTS * 2).fill(-9), // far off: a hologram has no patches
    // Around the point `at`, `count` rings of `n` points each.
    fan = (at, n, count) => {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        index.push(at, at + 1 + i, at + 1 + j);
        for (let p = at + 1; p < at + 1 + (count - 1) * n; p += n)
          index.push(p + i, p + n + i, p + j, p + j, p + n + i, p + n + j);
      }
    },
    g = new T.BufferGeometry(),
    set = (name, list, size) =>
      g.setAttribute(name, new T.BufferAttribute(list, size));
  fan(0, ROUND.length, rings.length);
  fan(DISC, OVAL.length, 2);
  fan(DISC + PATCH, OVAL.length, 2);
  uv[0] = uv[1] = 0.5;
  let o = 2;
  for (const r of rings)
    for (const [x, z] of ROUND)
      ((uv[o++] = 0.5 + (x * r) / 2), (uv[o++] = 0.5 - (z * r) / 2));
  set("position", new Float32Array(POINTS * 3), 3);
  set("color", new Float32Array(POINTS * 4).fill(1), 4);
  set("uv", uv, 2);
  g.setIndex(index);
  return g;
}
// The edge of a kerb would come through a shadow that goes down over it, so it
// is drawn as if it were a little nearer to the lens.
export const NEARER = /* glsl */ `{
    vec4 q = projectionMatrix * vec4(mvPosition.xyz * (1.0 -
      ${CONTACT.nearer.toFixed(3)} / max(length(mvPosition.xyz), 1.0)), 1.0);
    gl_Position.z = q.z / q.w * gl_Position.w;
  }`;
export function nearer(s) {
  s.vertexShader = s.vertexShader.replace(
    "#include <project_vertex>",
    `#include <project_vertex>\n${NEARER}`,
  );
}

// The ground around the skater whose shadow is being laid.
let plain = false, // nothing but the arena's own floor
  level = 0;
const ground = (x, z) => (plain ? baseAt(x, z) : groundAt(x, z, level));
const D = new T.Vector3(),
  V = new T.Vector3(),
  W = new T.Vector3();
export class Contact {
  constructor(a) {
    this.a = a;
    // The skates, the right one first: where the middle of the wheels is drawn,
    // which way they roll, how much of him they carry, and how far off the ground
    // they are, or off the wall that he rides.
    this.skates = [0, 1].map(() => ({
      at: new T.Vector3(),
      way: new T.Vector3(),
      load: 0,
      high: 0,
    }));
    this.out = new T.Vector3(0, 1, 0); // away from what he rolls on
    // The wheels that his paint comes from: those of the skate that carries him,
    // in the air those of the one behind.
    this.paint = new T.Vector3();
    this.down = true; // and that it lies on the ground
    this.lead = 0; // which skate that is
    this.over = new Float64Array(2); // how far it has gone over to the left one
    // Where he stands, for the shadow, which takes its time; and how much that
    // counts against where his body is.
    this.feet = new T.Vector3();
    this.stands = 1;
    this.low = 0; // the ground under the shadow
    this.there = 1; // how much of the shadow there is
    this.fresh = true;
    const { pad } = a;
    pad.geometry.dispose();
    pad.geometry = shape();
    pad.rotation.x = 0;
    pad.frustumCulled = false;
    pad.material.vertexColors = true;
    pad.material.opacity = 1;
    pad.material.depthWrite = false;
    pad.material.onBeforeCompile = nearer;
    this.spots = pad.geometry.attributes.position;
    this.ink = pad.geometry.attributes.color;
  }
  // Once a drawn frame, after `anim` has posed him. `size`: how much larger than
  // usual the shadow is.
  update(anim, dt, size = 1) {
    const { a, skates, over, out } = this,
      { position: root, quaternion: turned } = a.root,
      { body, motion } = anim,
      wall = a.mode === "wall",
      fresh = this.fresh || motion.snap;
    this.fresh = false;
    out.set(wall ? a.wnx : 0, wall ? 0 : 1, wall ? a.wnz : 0);
    level = root.y + 0.1;
    for (let i = 0; i < 2; i++) {
      const s = skates[i],
        l = body.legs[i];
      s.at
        .copy(body.sole[i])
        .applyQuaternion(l.qf)
        .add(l.a)
        .applyQuaternion(turned)
        .add(root);
      s.way.set(0, 0, 1).applyQuaternion(l.qf).applyQuaternion(turned);
      s.load = max(0, l.load) * l.plant;
      // On a wall the game has him `skin` off its face.
      s.high = wall
        ? D.copy(s.at).sub(root).dot(out) + CONTACT.skin
        : s.at.y - groundAt(s.at.x, s.at.z, level);
    }
    const [r, l] = skates,
      stands = r.load + l.load > 0.1,
      { paint } = this;
    // More than 0: the right one.
    const ahead = stands
      ? r.load - l.load
      : (l.at.x - r.at.x) * a.vx + (l.at.z - r.at.z) * a.vz;
    if (abs(ahead) > CONTACT.sure) this.lead = ahead > 0 ? 0 : 1;
    if (fresh) ((over[0] = this.lead), (over[1] = 0));
    else spring(over, 0, this.lead, CONTACT.swap, 1, dt);
    const k = clamp(over[0], 0, 1);
    paint.lerpVectors(r.at, l.at, k).addScaledVector(out, CONTACT.above);
    // A step that a blow takes is no jump.
    this.down =
      a.mode === "ground" && (stands || min(r.high, l.high) < CONTACT.hop);
    if (this.down) paint.y = groundAt(paint.x, paint.z, level) + CONTACT.above;
    else if (wall) paint.addScaledVector(out, -lerp(r.high, l.high, k));
    this.shade(motion.air, dt, fresh, size);
  }
  shade(air, dt, fresh, size) {
    const { a, skates } = this,
      [r, l] = skates,
      { position: mid } = a.pad,
      { y } = a.root.position,
      sum = r.load + l.load;
    // Between the skates that carry him and his body, in the air under his body.
    D.lerpVectors(r.at, l.at, sum > 0.1 ? l.load / sum : 0.5);
    D.sub(a.root.position);
    const k = fresh ? 1 : 1 - exp(-CONTACT.sway * dt);
    this.feet.lerp(D, k);
    this.stands += (CONTACT.feet * (1 - air) - this.stands) * k;
    middle(a, mid).lerp(D.copy(this.feet).add(a.root.position), this.stands);
    const { x, z } = mid,
      h = groundAt(x, z, level),
      wide = CONTACT.size * size * max(CONTACT.least, 1 - (y - h) * 0.13);
    // Over the edge of a roof it does not leap down, it comes up again there.
    if (fresh) this.there = 1;
    else if (abs(h - this.low) > CONTACT.step) this.there = 0;
    else this.there = min(1, this.there + dt / CONTACT.back);
    this.low = h;
    mid.y = h + CONTACT.above;
    a.pad.scale.setScalar(1);
    plain = true;
    const by = near(x, z, wide + 0.7);
    for (let i = by.boxes.length + by.wedges.length; plain && i--;) {
      const b = by.boxes[i] || by.wedges[i - by.boxes.length];
      plain = max(abs(x - b.x) - b.hx, abs(z - b.z) - b.hz) > wide + 0.7;
    }
    this.lay(x, h, z, wide, CONTACT.round * this.there);
    this.patch(DISC, r);
    this.patch(DISC + PATCH, l);
    this.spots.needsUpdate = this.ink.needsUpdate = true;
  }
  // The round one: along each of its spokes, over whatever is there.
  lay(x, h, z, wide, ink) {
    const { above, step } = CONTACT;
    this.put(0, x, h + above, z, ink);
    for (let j = 0; j < ROUND.length; j++) {
      const [s, c] = ROUND[j];
      // The last ring's place, and where its point has been put.
      let ax = x,
        a = h,
        az = z,
        px = x,
        py = h,
        pz = z;
      for (let i = 0; i < rings.length; i++) {
        const bx = x + s * wide * rings[i],
          bz = z + c * wide * rings[i],
          b = ground(bx, bz);
        let k = 1,
          y = b;
        if (abs(b - a) > CONTACT.kerb) {
          // Is there an edge on the way here? Then the point goes there: onto the
          // top of a kerb, or on his side of a wall or of the end of a roof.
          let u = 0,
            v = 1,
            gu = a,
            gv = b;
          for (let n = 0; n < 5; n++) {
            const w = (u + v) / 2,
              g = ground(lerp(ax, bx, w), lerp(az, bz, w));
            if (abs(g - a) < abs(g - b)) ((u = w), (gu = g));
            else ((v = w), (gv = g));
          }
          if (abs(gv - gu) > abs(b - a) / 2) {
            const here = abs(b - a) > step || gu > gv;
            k = here ? u : v;
            y = here ? gu : gv;
          }
        }
        // What is a storey further down or up is not under him.
        const off = smooth((abs(y - h) - step) / 0.3);
        if (off < 1) ((px = lerp(ax, bx, k)), (py = y), (pz = lerp(az, bz, k)));
        this.put(
          1 + i * ROUND.length + j,
          px,
          py + above,
          pz,
          ink * dark[i] * (1 - off),
        );
        ax = bx;
        a = b;
        az = bz;
      }
    }
  }
  // The dark patch under a row of wheels: its points from `o` on.
  patch(o, s) {
    const { out } = this,
      wall = out.y < 0.5,
      ink = CONTACT.foot * (1 - smooth(s.high / CONTACT.fade)),
      { at, way } = s;
    D.copy(at).addScaledVector(out, CONTACT.above - s.high);
    if (!ink) {
      for (let i = 0; i < PATCH; i++) this.put(o + i, D.x, D.y, D.z, 0);
      return;
    }
    // Along the skate and across it, on what it rolls on.
    V.copy(way).addScaledVector(out, -way.dot(out)).normalize();
    W.crossVectors(out, V);
    this.put(o, D.x, D.y, D.z, ink);
    for (let k = 1; k < 3; k++)
      for (let i = 0; i < OVAL.length; i++) {
        const long = (OVAL[i][1] * CONTACT.long * (k + 1)) / 3,
          wide = (OVAL[i][0] * CONTACT.wide * (k + 1)) / 3,
          x = D.x + V.x * long + W.x * wide,
          z = D.z + V.z * long + W.z * wide;
        let y = D.y + V.y * long + W.y * wide;
        if (!wall) {
          const g = ground(x, z) + CONTACT.above;
          if (abs(g - y) < 0.3) y = g;
        }
        this.put(++o, x, y, z, k < 2 ? ink : 0);
      }
  }
  put(i, x, y, z, ink) {
    const m = this.a.pad.position;
    this.spots.setXYZ(i, x - m.x, y - m.y, z - m.z);
    this.ink.setW(i, ink);
  }
}
