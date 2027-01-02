// What skaters wear: something on the head, on the face, on the back, and the mod of
// a crew on their skates. All of it is built here out of simple shapes, to the measures of who wears
// it (fit.js), in the resting pose, and hangs on a bone like the skin does. What one
// skater wears is one mesh, so it costs one draw call, whatever it is.
import * as T from "three";
import { guarded } from "../effects/safe.js";
import { worn } from "../effects/veil.js";
import { BODY } from "../effects/shapes.js";
import { steps } from "./steps.js";
import { stiff } from "./skin.js";
import { fits } from "./fit.js";
import { FEET } from "./kicks.js";
import { FITS, pipe, ring } from "./fittings.js";
import { SLOTS } from "../progress/parts.js";
const { sin, cos, abs, sign, min, max, hypot, PI } = Math,
  RAD = PI / 180,
  INK = 0x1b1c2b,
  COAL = 0x2c2f42,
  STEEL = 0x8e99ad,
  CREAM = 0xfff1d6,
  mix = (a, b, k) => a + (b - a) * k,
  lerp3 = (p, q, k) => p.map((a, i) => mix(a, q[i], k));

// Collects shapes. A colour is a number, or "own" for the skater's own.
class Kit {
  constructor(fit, own) {
    this.fit = fit;
    this.own = own;
    this.at = [];
    this.normal = [];
    this.color = [];
    this.bone = [];
    this.loose = []; // how far a point flutters, in metres
    this.glow = []; // 1: as bright as its colour, whatever the light
    this.index = [];
    this.on = "Head";
  }
  paint(color, n, glow = 0) {
    const c = new T.Color(color === "own" ? this.own : color);
    for (let i = 0; i < n; i++) {
      this.color.push(c.r, c.g, c.b);
      this.glow.push(glow);
      this.bone.push(this.on);
    }
  }
  // One of three's shapes, moved and turned. `size` scales it.
  add(geo, color, [x, y, z], turn = [0, 0, 0], size = 1, glow = 0) {
    const m = new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        turn.isQuaternion
          ? turn
          : new T.Quaternion().setFromEuler(new T.Euler(...turn)),
        Array.isArray(size)
          ? new T.Vector3(...size)
          : new T.Vector3().setScalar(size),
      ),
      g = geo.applyMatrix4(m),
      from = this.at.length / 3,
      n = g.attributes.position.count;
    this.at.push(...g.attributes.position.array);
    this.normal.push(...g.attributes.normal.array);
    for (let i = 0; i < n; i++) this.loose.push(0);
    this.paint(color, n, glow);
    for (const i of g.index ? g.index.array : Array(n).keys())
      this.index.push(from + i);
    g.dispose();
    return this;
  }
  box(color, w, h, d, at, turn, glow) {
    return this.add(new T.BoxGeometry(w, h, d), color, at, turn, 1, glow);
  }
  ball(color, r, at, size, turn) {
    return this.add(new T.SphereGeometry(r, 14, 10), color, at, turn, size);
  }
  // A disc or a can whose axis points `way`.
  can(color, r, h, at, way, { top = r, sides = 18, glow = 0 } = {}) {
    return this.add(
      new T.CylinderGeometry(top, r, h, sides),
      color,
      at,
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(...way).normalize(),
      ),
      1,
      glow,
    );
  }
  // A sheet of `nu` by `nv` fields; `f(u, v)` is the place of a corner, `loose(u, v)`
  // how far it flutters. `closed`: u goes all the way round.
  sheet(color, nu, nv, f, { closed = false, glow = 0, loose = null } = {}) {
    const g = new T.BufferGeometry(),
      at = [],
      ix = [],
      w = closed ? nu : nu + 1;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i < w; i++) {
        at.push(...f(i / nu, j / nv));
        this.loose.push(loose ? loose(i / nu, j / nv) : 0);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * w + i,
          b = j * w + ((i + 1) % w);
        ix.push(a, b, a + w, b, b + w, a + w);
      }
    g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const from = this.at.length / 3;
    for (const v of at) this.at.push(v);
    for (const v of g.attributes.normal.array) this.normal.push(v);
    for (const i of ix) this.index.push(from + i);
    this.paint(color, at.length / 3, glow);
    return this;
  }
  // A band that lies on something: `f(u)` gives a place and the way out from it, and
  // the band is `wide` and `thick`.
  strap(color, n, f, wide, thick, closed = false) {
    const side = new T.Vector3(),
      out = new T.Vector3(),
      way = new T.Vector3(),
      a = new T.Vector3(),
      b = new T.Vector3();
    return this.sheet(
      color,
      n,
      4,
      (u, v) => {
        const [p, o] = f(u);
        a.fromArray(f(closed ? u - 0.01 : max(0, u - 0.01))[0]);
        b.fromArray(f(closed ? u + 0.01 : min(1, u + 0.01))[0]);
        way.subVectors(b, a).normalize();
        out.fromArray(o).normalize();
        side.crossVectors(way, out).normalize();
        out.crossVectors(side, way);
        // Around its edge: one side, the top, the other side, and back below.
        const k = ((v * 4) % 4) | 0,
          s = k === 1 || k === 2 ? -0.5 : 0.5,
          h = k === 2 || k === 3 ? 0 : 1;
        return p.map(
          (x, i) =>
            x +
            side.getComponent(i) * s * wide +
            out.getComponent(i) * h * thick,
        );
      },
      { closed },
    );
  }
  get mesh() {
    return this.at.length / 3;
  }
}
const outwards = (fit, p) => p.map((x, i) => x - fit.mid[i]);

// ------------------------------------------------------------------- heads
// A crown that covers the head above a line, which is `front` metres over the eyes
// at the forehead and `back` at the nape. It stands `out` from the hair.
const TOP = 88 * RAD;
function crown(
  kit,
  color,
  { front, back, out, rim = 0.004, rise = 0, soft = 0 },
) {
  const { fit } = kit,
    edge = (a) => mix(back, front, 0.5 + 0.5 * cos(a)),
    angle = (a) => {
      const p = fit.level("hat", a, edge(a), out);
      return Math.asin((p[1] - fit.mid[1]) / hypot(...outwards(fit, p)));
    },
    at = (a, v, more = 0) => {
      const e = mix(angle(a), TOP, v),
        p = fit.head("hat", a, e, out + more + soft * sin(v * PI));
      p[1] += rise * max(0, sin(e)) ** 2;
      return p;
    };
  kit.sheet(color, 40, 12, (u, v) => at(u * 2 * PI, v), { closed: true });
  // Its lower edge turns in to the head.
  kit.sheet(INK, 40, 1, (u, v) => at(u * 2 * PI, 0, v ? 0 : -out - rim), {
    closed: true,
  });
  return { at, angle, edge };
}
const HEADS = {
  cap(kit) {
    const { fit } = kit,
      q = crown(kit, "own", {
        front: 0.062,
        back: 0.01,
        out: 0.009,
        rise: 0.008,
      });
    // The peak: out and a little down from the forehead.
    const reach = 62 * RAD,
      peak = (u, v, low) => {
        const a = mix(-reach, reach, u),
          p = q.at(a, 0.02, 0),
          k = v * cos((a / reach) * (PI / 2)) ** 0.6,
          s = abs(a / reach);
        return [
          p[0] * (1 + 0.06 * k),
          p[1] - 0.016 * k - 0.014 * k * s * s - low,
          p[2] + 0.078 * k,
        ];
      };
    kit.sheet(INK, 16, 4, (u, v) => peak(u, v, 0));
    kit.sheet("own", 16, 4, (u, v) => peak(1 - u, v, 0.005));
    kit.sheet(INK, 16, 1, (u, v) => peak(1 - u, 1, 0.005 * (1 - v)));
    // A bolt on its front, and the button on top.
    const p = (a, v) => q.at(a, v, 0.002);
    kit.sheet(CREAM, 6, 6, (u, v) =>
      p(
        (mix(-7, 7, u) + (v < 0.5 ? 5 : -5) * (1 - abs(2 * v - 1))) * RAD,
        mix(0.14, 0.44, v),
      ),
    );
    kit.ball(INK, 0.011, fit.head("hat", 0, PI / 2, 0.018), [1, 0.5, 1]);
  },
  beanie(kit) {
    const line = { front: 0.052, back: -0.012 },
      q = crown(kit, 0x2b5f6b, {
        ...line,
        out: 0.012,
        rise: 0.02,
        soft: 0.004,
      });
    // The fold, ribbed.
    const ribs = 40;
    kit.sheet(
      "own",
      ribs * 2,
      5,
      (u, v) => {
        const a = u * 2 * PI,
          p = q.at(a, v * 0.3, 0.004 + 0.007 * sin(v * PI) ** 0.5);
        const rib = 1 + (((u * ribs * 2) | 0) % 2 ? 0.018 : 0);
        return [
          p[0] * rib,
          p[1],
          kit.fit.mid[2] + (p[2] - kit.fit.mid[2]) * rib,
        ];
      },
      { closed: true },
    );
    // And two rows of another wool.
    for (const v of [0.42, 0.56])
      kit.sheet(
        CREAM,
        40,
        1,
        (u, k) => q.at(u * 2 * PI, v + 0.06 * k, 0.0015),
        { closed: true },
      );
    kit.ball(CREAM, 0.03, kit.fit.head("hat", 0, PI / 2, 0.042));
  },
  phones(kit) {
    const { fit } = kit,
      over = (u) => {
        // From ear to ear over the top, a little behind it.
        const t = mix(-1, 1, u) * 84 * RAD,
          a = t < 0 ? -PI / 2 : PI / 2,
          p = fit.head("hat", a, PI / 2 - abs(t), 0.001);
        return [
          [p[0], p[1], p[2]],
          [p[0], p[1] - fit.mid[1], 0],
        ];
      };
    kit.strap(INK, 28, over, 0.026, 0.011);
    kit.strap("own", 16, (u) => over(mix(0.3, 0.7, u)), 0.03, 0.013);
    for (const s of [-1, 1]) {
      const r = max(fit.far("hair", (s * PI) / 2, 0), 0.078),
        [x, y, z] = [
          s * (r - 0.002),
          fit.mid[1] + fit.eye * 0.5 - 0.004,
          fit.mid[2],
        ];
      kit.can(COAL, 0.041, 0.026, [x, y, z], [s, 0, 0], {
        top: 0.037,
        sides: 22,
      });
      kit.can("own", 0.031, 0.008, [x + s * 0.015, y, z], [s, 0, 0], {
        sides: 22,
        glow: 1,
      });
      kit.can(INK, 0.02, 0.006, [x + s * 0.019, y, z], [s, 0, 0]);
      kit.add(
        new T.TorusGeometry(0.034, 0.011, 8, 20),
        INK,
        [x - s * 0.014, y, z],
        [0, PI / 2, 0],
      );
      const q = over(s < 0 ? 0 : 1)[0];
      kit.box(STEEL, 0.008, abs(q[1] - y) + 0.02, 0.016, [
        (q[0] + x) / 2 + s * 0.006,
        (q[1] + y) / 2 + 0.01,
        z,
      ]);
    }
  },
  ears(kit) {
    const { fit } = kit,
      over = (u) => {
        const t = mix(-1, 1, u) * 66 * RAD,
          p = fit.head(
            "hat",
            t < 0 ? -PI / 2 : PI / 2,
            PI / 2 - abs(t),
            -0.003,
          );
        return [p, [p[0], p[1] - fit.mid[1], 0]];
      };
    kit.strap(INK, 28, over, 0.016, 0.006);
    for (const s of [-1, 1]) {
      const [p] = over(0.5 + s * 0.23),
        // Two sheets that meet at the edges: fur behind, lighter in front.
        ear = (grow, z0, deep) => (u, v) => {
          const w = 0.036 * grow * (1 - v) ** 0.72,
            x = mix(-w, w, u),
            h = 0.082 * grow * v,
            lean = s * 0.34;
          return [
            p[0] + x * cos(lean) + h * sin(lean),
            p[1] - 0.006 + h * cos(lean) - x * sin(lean) + (1 - grow) * 0.03,
            p[2] + z0 + deep * cos((u - 0.5) * PI) * (1 - v),
          ];
        };
      kit.sheet(INK, 8, 8, ear(1, 0, -0.03));
      kit.sheet(INK, 8, 8, ear(1, 0, 0.006));
      kit.sheet("own", 8, 8, ear(0.68, 0.0035, 0.005), { glow: 0.5 });
    }
  },
  lid(kit) {
    const { fit } = kit,
      q = crown(kit, 0xf2f4f8, {
        front: 0.066,
        back: -0.02,
        out: 0.02,
        rise: 0.004,
        rim: 0.002,
      });
    // A band round its edge, a stripe over the top, and vents beside it.
    kit.sheet(INK, 40, 2, (u, v) => q.at(u * 2 * PI, mix(0, 0.1, v), 0.0025), {
      closed: true,
    });
    for (const a of [0, PI])
      kit.sheet("own", 4, 12, (u, v) => {
        const e = mix(0.1, 1, v),
          half = mix(0.02, 0.018, v),
          p = q.at(a, e, 0.003),
          x = mix(-half, half, a ? 1 - u : u);
        return [p[0] + x, p[1] - x * x * 3, p[2]];
      });
    for (const a of [32, -32, 148, -148])
      kit.sheet(INK, 3, 6, (u, v) =>
        q.at((a + mix(-7, 7, u)) * RAD, mix(0.3, 0.68, v), 0.003),
      );
    // Straps down the cheeks to a buckle under the chin.
    for (const s of [-1, 1])
      kit.strap(
        INK,
        12,
        (u) => {
          const a = s * mix(88, 12, u ** 1.5) * RAD,
            p = fit.level("bare", a, mix(0.03, -0.108, u ** 0.7), 0.004);
          return [p, outwards(fit, p)];
        },
        0.012,
        0.003,
      );
  },
};

// ------------------------------------------------------------------- faces
// How far out something that lies on the face is at `a`: the furthest skin between
// two heights, so that a stiff thing is straight from top to bottom.
function plate(fit, lo, hi) {
  const at = (a) => {
      let r = 0;
      for (let k = 0; k <= 4; k++) {
        const p = fit.level("bare", a, mix(lo, hi, k / 4));
        r = max(r, hypot(p[0] - fit.mid[0], p[2] - fit.mid[2]));
      }
      return r;
    },
    N = 36,
    all = Array.from({ length: N + 1 }, (_, i) =>
      at(mix(-PI, PI, i / N) * 0.999),
    );
  // A nose makes a wide bump of it.
  for (let n = 0; n < 2; n++)
    for (let i = 1, was = all.slice(); i < N; i++)
      all[i] = max(was[i], (was[i - 1] + was[i + 1]) / 2);
  return (a, up, out) => {
    const k = ((a + PI) / (2 * PI)) * N,
      i = min(N - 1, k | 0),
      r = mix(all[i], all[i + 1], k - i) + out;
    return [
      fit.mid[0] + r * sin(a),
      fit.mid[1] + fit.eye + up,
      fit.mid[2] + r * cos(a),
    ];
  };
}
// A band from temple to temple around the back of the head, over the hair.
function tie(kit, color, from, up, wide, back = up) {
  const { fit } = kit;
  kit.strap(
    color,
    30,
    (u) => {
      const a = mix(from, 360 - from, u) * RAD,
        p = fit.level("hat", a, mix(up, back, sin(u * PI)), 0.003);
      return [p, outwards(fit, p)];
    },
    wide,
    0.005,
  );
}
const FACES = {
  goggles(kit) {
    const p = plate(kit.fit, -0.02, 0.022),
      R = 60 * RAD,
      // Its outline dips over the nose.
      low = (a) =>
        -0.028 +
        0.014 * Math.exp(-((a / (9 * RAD)) ** 2)) +
        0.012 * (a / R) ** 4,
      high = (a) => 0.029 - 0.01 * (a / R) ** 4,
      at = (u, v, out, trim = 0) => {
        const a = mix(-R, R, u) * (1 - trim * 2.5);
        return p(a, mix(low(a) + trim * 0.09, high(a) - trim * 0.09, v), out);
      };
    // The frame, its rim, and the glass.
    kit.sheet(INK, 24, 1, (u, v) => at(u, 1, v * 0.02));
    kit.sheet(INK, 24, 1, (u, v) => at(u, 0, (1 - v) * 0.02));
    for (const s of [0, 1])
      kit.sheet(INK, 1, 4, (u, v) => at(s, v, (s ? 1 - u : u) * 0.02));
    kit.sheet(COAL, 24, 1, (u, v) => at(u, 1, 0.02, v * 0.07));
    kit.sheet(COAL, 24, 1, (u, v) => at(u, 0, 0.02, (1 - v) * 0.07));
    for (const s of [0, 1])
      kit.sheet(COAL, 1, 6, (u, v) => at(s, v, 0.02, (s ? 1 - u : u) * 0.07));
    kit.sheet(
      "own",
      24,
      4,
      (u, v) => at(u, v, 0.0185 + 0.004 * sin(v * PI), 0.07),
      { glow: 0.45 },
    );
    kit.sheet(
      CREAM,
      3,
      4,
      (u, v) =>
        at(
          0.66 + 0.05 * u + 0.05 * v,
          mix(0.12, 0.88, v),
          0.0215 + 0.003 * sin(v * PI),
          0.07,
        ),
      { glow: 1 },
    );
    tie(kit, INK, 57, 0.002, 0.024, 0.02);
  },
  visor(kit) {
    const p = plate(kit.fit, -0.015, 0.018),
      R = 82 * RAD,
      at = (a, up, out) => p(a, up, out + 0.012 * cos(a) ** 2),
      low = (a) => -0.018 + 0.012 * (a / R) ** 2;
    kit.sheet(
      "own",
      30,
      3,
      (u, v) => {
        const a = mix(-R, R, u);
        return at(a, mix(low(a), 0.018, v), 0.006 + 0.003 * sin(v * PI));
      },
      { glow: 0.85 },
    );
    kit.sheet(INK, 30, 2, (u, v) =>
      at(mix(-R, R, u), mix(0.016, 0.026, v), 0.0085),
    );
    for (const s of [-1, 1]) {
      const q = at(s * R, 0.006, 0.006);
      kit.box(INK, 0.01, 0.03, 0.034, q, [0, s * 0.1, 0]);
    }
    tie(kit, INK, 84, 0.004, 0.012, 0.014);
  },
  shades(kit) {
    const p = plate(kit.fit, -0.015, 0.015);
    for (const s of [-1, 1]) {
      const at = (u, v, out) => {
        const a = s * mix(7, 43, u) * RAD,
          k = 2 * v - 1;
        // Flat on top, cut off towards the cheeks.
        return p(
          a,
          mix(-0.02 + 0.01 * abs(2 * u - 1) ** 3, 0.018, v),
          out + 0.002 * (1 - k * k),
        );
      };
      const flip = (f) => (u, v) => f(s > 0 ? u : 1 - u, v);
      kit.sheet(
        INK,
        10,
        4,
        flip((u, v) => at(u, v, 0.009)),
      );
      kit.sheet(
        "own",
        10,
        1,
        flip((u, v) => at(u, mix(0.9, 1.12, v), 0.0115)),
        { glow: 0.3 },
      );
      kit.sheet(
        0xb9c6ff,
        2,
        3,
        flip((u, v) =>
          at(0.55 + 0.12 * u + 0.16 * v, mix(0.25, 0.75, v), 0.0108),
        ),
        { glow: 1 },
      );
      // The arm to the ear, straight.
      const from = p(s * 43 * RAD, 0.013, 0.006),
        ear = [s * 0.075, from[1], kit.fit.mid[2]];
      kit.strap(INK, 2, (u) => [lerp3(from, ear, u), [s, 0, 0]], 0.007, 0.004);
    }
    kit.sheet(INK, 6, 1, (u, v) =>
      p(mix(-9, 9, u) * RAD, mix(0.006, 0.015, v), 0.0095),
    );
  },
  mask(kit) {
    const { fit } = kit,
      p = plate(fit, -0.095, -0.03),
      R = 78 * RAD,
      at = (u, v, out = 0) => {
        const a = mix(-R, R, u),
          up = mix(
            -0.112 + 0.05 * (a / R) ** 2,
            -0.022 - 0.026 * abs(a / R) ** 1.5,
            v,
          ),
          // It closes in under the chin, and lies on the bridge of the nose.
          q = p(a, up, out + 0.007),
          in_ = 0.022 * (1 - v) ** 3 + 0.008 * v ** 4;
        return [q[0] * (1 - in_ * 4), q[1], q[2] - in_ * cos(a)];
      };
    kit.sheet(COAL, 28, 8, (u, v) => at(u, v));
    kit.sheet("own", 28, 1, (u, v) => at(u, mix(0.9, 1, v), 0.0015), {
      glow: 0.3,
    });
    // A filter on each side.
    for (const s of [-1, 1]) {
      const c = at(0.5 + s * 0.27, 0.42),
        way = [s * 0.78, -0.12, 0.62];
      kit.can(INK, 0.021, 0.016, c, way, { top: 0.018 });
      kit.can(
        "own",
        0.013,
        0.006,
        c.map((x, i) => x + way[i] * 0.009),
        way,
        { glow: 0.6 },
      );
    }
    for (const k of [0.3, 0.42, 0.54])
      kit.sheet(INK, 6, 1, (u, v) =>
        at(mix(0.45, 0.55, u), k + 0.05 * v, 0.002),
      );
    tie(kit, COAL, 76, -0.03, 0.014, -0.005);
  },
};

// ------------------------------------------------------------------- backs
// Where things rest on the back: the furthest of it over a field around (x, y).
const spine = (fit, x, y, w = 0.05, h = 0.05) => {
  let z = 0;
  for (const dx of [-w, 0, w])
    for (const dy of [-h, 0, h]) {
      const a = PI - Math.atan2(x + dx, 0.15);
      z = min(z, fit.round(a, y + dy)[2]);
    }
  return z;
};
// Over the shoulder on side `s`, down the chest and away under the arm.
function sling(kit, s, color = INK) {
  const { fit } = kit;
  kit.strap(
    color,
    34,
    (u) => {
      let p, o;
      if (u < 0.6) {
        const t = mix(168, 0, u / 0.6) * RAD;
        p = fit.over(t, 0.003);
        o = [0, sin(t), cos(t)];
      } else {
        const k = (u - 0.6) / 0.4,
          q = fit.over(0, 0.003),
          a0 = Math.atan2(q[0], q[2] + 0.03),
          a = mix(a0, 140 * RAD, k ** 0.8);
        p = fit.round(a, mix(q[1], q[1] - 0.12, min(1, k * 1.5)), 0.004);
        if (k < 0.15) p = lerp3(q, p, k / 0.15);
        o = [sin(a), 0, cos(a)];
      }
      return [
        [p[0] * s, p[1], p[2]],
        [o[0] * s, o[1], o[2]],
      ];
    },
    0.03,
    0.007,
  );
}
// A box with soft edges.
const soft = (w, h, d, r = 0.4) => {
  const g = new T.SphereGeometry(1, 20, 14),
    p = g.attributes.position,
    q = (x) => Math.sign(x) * abs(x) ** r;
  for (let i = 0; i < p.count; i++)
    p.setXYZ(
      i,
      (q(p.getX(i)) * w) / 2,
      (q(p.getY(i)) * h) / 2,
      (q(p.getZ(i)) * d) / 2,
    );
  g.computeVertexNormals();
  return g;
};
const BACKS = {
  pack(kit) {
    const { fit } = kit,
      y = fit.shoulder - 0.165,
      z = spine(fit, 0, y, 0.08, 0.1) - 0.05;
    kit.add(soft(0.25, 0.32, 0.13, 0.36), "own", [0, y, z]);
    kit.add(soft(0.19, 0.13, 0.06, 0.36), COAL, [0, y - 0.07, z - 0.06]);
    kit.box(CREAM, 0.14, 0.008, 0.01, [0, y - 0.035, z - 0.0905]);
    kit.add(soft(0.235, 0.07, 0.135, 0.5), INK, [0, y + 0.135, z]);
    for (const x of [-0.065, 0.065])
      kit.box(INK, 0.018, 0.2, 0.008, [x, y + 0.055, z - 0.064]);
    kit.add(new T.TorusGeometry(0.024, 0.006, 6, 14, PI), INK, [
      0,
      y + 0.165,
      z + 0.02,
    ]);
    kit.box(
      "own",
      0.05,
      0.018,
      0.008,
      [0, y - 0.085, z - 0.091],
      undefined,
      0.6,
    );
    sling(kit, 1);
    sling(kit, -1);
  },
  wings(kit) {
    const { fit } = kit,
      y = fit.shoulder - 0.13,
      z = spine(fit, 0, y, 0.06, 0.06) - 0.016;
    kit.add(soft(0.13, 0.17, 0.05, 0.4), INK, [0, y, z]);
    kit.can("own", 0.026, 0.012, [0, y + 0.015, z - 0.026], [0, 0, -1], {
      glow: 1,
    });
    // Three stiff feathers a side, the top one the longest.
    for (const s of [-1, 1])
      for (const [k, long, turn] of [
        [0, 0.34, 34],
        [1, 0.27, 8],
        [2, 0.2, -18],
      ]) {
        const t = turn * RAD,
          root = [s * 0.045, y + 0.045 - k * 0.042, z - 0.012],
          at = (front) => (u, v) => {
            const along = long * v,
              w = 0.034 * (1 - v ** 3) * (0.55 + 0.9 * v * (1 - v) * 2),
              across = mix(-w, w, s * front > 0 ? u : 1 - u),
              x = along * cos(t) - across * sin(t),
              h = along * sin(t) + across * cos(t);
            return [
              root[0] + s * x,
              root[1] + h,
              root[2] -
                0.05 * v -
                0.11 * v * v +
                front * 0.006 * cos((u - 0.5) * PI) * (1 - v),
            ];
          };
        kit.sheet(CREAM, 4, 8, at(1));
        kit.sheet(CREAM, 4, 8, at(-1));
        for (const front of [1, -1])
          kit.sheet(
            "own",
            2,
            4,
            (u, v) => {
              const p = at(front)(0.3 + 0.4 * u, 0.5 + 0.36 * v);
              p[2] += front * 0.004;
              return p;
            },
            { glow: 0.6 },
          );
      }
    sling(kit, 1);
    sling(kit, -1);
  },
  tube(kit) {
    const { fit } = kit,
      y = fit.shoulder - 0.17,
      z = spine(fit, 0, y, 0.09, 0.12) - 0.046,
      way = [0.56, 0.83, 0],
      on = (k) => [way[0] * k, y + way[1] * k, z];
    kit.can(0xd9a066, 0.05, 0.42, on(0), way, { sides: 20 });
    for (const k of [-0.222, 0.222])
      kit.can(INK, 0.055, 0.036, on(k), way, { sides: 20 });
    for (const k of [-0.11, 0.12])
      kit.can("own", 0.0525, 0.022, on(k), way, { sides: 20 });
    kit.can("own", 0.03, 0.008, on(0.243), way, { glow: 1 });
    kit.box(
      CREAM,
      0.05,
      0.075,
      0.004,
      [0, y + 0.005, z - 0.0505],
      [0, 0, -0.59],
    );
    sling(kit, 1);
  },
  ribbons(kit) {
    const { fit } = kit,
      y = fit.shoulder - 0.07,
      z = spine(fit, 0, y, 0.05, 0.03) - 0.008;
    kit.add(soft(0.1, 0.05, 0.03, 0.5), INK, [0, y, z]);
    kit.can("own", 0.016, 0.01, [0, y, z - 0.016], [0, 0, -1], { glow: 1 });
    for (const s of [-1, 1]) {
      const long = s > 0 ? 0.66 : 0.54;
      kit.sheet(
        s > 0 ? "own" : CREAM,
        3,
        18,
        (u, v) => {
          const w =
              mix(0.02, 0.034, v) * (v > 0.94 ? 1 - abs(2 * u - 1) * 0.3 : 1),
            d = long * v;
          return [
            s * (0.03 + 0.1 * v) + mix(-w, w, u),
            y - 0.012 - d * 0.72,
            z - 0.012 - d * 0.62 + 0.1 * v * v,
          ];
        },
        { loose: (u, v) => 0.075 * v ** 1.3 * s },
      );
    }
  },
  coils(kit) {
    const { fit } = kit,
      y = fit.shoulder - 0.15,
      z = spine(fit, 0, y, 0.09, 0.09) - 0.045;
    kit.add(soft(0.1, 0.2, 0.06, 0.4), INK, [0, y, z + 0.016]);
    for (const s of [-1, 1]) {
      const x = s * 0.07;
      kit.can(STEEL, 0.03, 0.25, [x, y, z], [0, 1, 0]);
      for (let k = 0; k < 5; k++)
        kit.add(
          new T.TorusGeometry(0.036, 0.0085, 5, 12),
          "own",
          [x, y - 0.084 + k * 0.042, z],
          [PI / 2, 0, 0],
          1,
          0.8,
        );
      for (const e of [-1, 1])
        kit.can(INK, 0.042, 0.03, [x, y + e * 0.13, z], [0, e, 0], {
          top: 0.03,
        });
    }
    kit.add(new T.TorusGeometry(0.07, 0.008, 6, 16, PI), COAL, [
      0,
      y + 0.145,
      z,
    ]);
    sling(kit, 1);
    sling(kit, -1);
  },
};
// ------------------------------------------------------- on the Kick Coils
// The signature mods of the crews (COSMETICS.mod), one on each skate. Each is built
// for a skate that stands at 0, in the size it has on the foot: x to its left, y up, z
// to the toes, the heel at -0.17 and the collar at 0.3. The outside is
// at `s`, 1 or -1.
const PINK = 0xff5ad0,
  LIME = 0xb9e04a,
  AMBER = 0xffb35c,
  RUST = 0xff6b4a,
  GOLD = 0xf2b93b,
  SUN = 0xffd23a,
  SKY = 0x8fd0ff,
  CYAN = 0x19e3f2;
const MODS = {
  // Two exhausts a side, swept up behind the heel.
  redline(kit) {
    for (const s of [1, -1])
      for (const [y, l] of [
        [0.1, 0.075],
        [0.15, 0.055],
      ]) {
        const end = [s * 0.066, y + 0.075, -0.2 - l];
        pipe(
          kit,
          STEEL,
          [
            [s * 0.05, y - 0.01, -0.02],
            [s * 0.064, y, -0.1],
            [s * 0.066, y + 0.02, -0.17],
            end,
          ],
          0.013,
        );
        const way = [0, 0.055, -0.03 - l];
        kit.can(PINK, 0.019, 0.03, end, way, { sides: 12 });
        kit.can(
          0xffe0f6,
          0.013,
          0.032,
          end.map((v, i) => v + way[i] * 0.03),
          way,
          { sides: 12, glow: 1 },
        );
      }
  },
  // A piston that stands behind the heel, and the plate it pushes off from.
  piston(kit) {
    kit.can(COAL, 0.03, 0.1, [0, 0.245, -0.182], [0, 1, -0.1], { sides: 14 });
    kit.can(LIME, 0.034, 0.02, [0, 0.285, -0.186], [0, 1, -0.1], { sides: 14 });
    kit.can(LIME, 0.034, 0.02, [0, 0.2, -0.178], [0, 1, -0.1], { sides: 14 });
    kit.can(STEEL, 0.015, 0.13, [0, 0.13, -0.172], [0, 1, -0.1], { sides: 10 });
    for (const y of [0.1, 0.125, 0.15, 0.175])
      ring(kit, LIME, 0.026, 0.005, [0, y, -0.17], [PI / 2, 0, 0], 0.5);
    kit.box(COAL, 0.1, 0.022, 0.07, [0, 0.062, -0.182]);
    kit.box(LIME, 0.1, 0.01, 0.02, [0, 0.07, -0.218], [0, 0, 0], 0.6);
    for (const s of [1, -1])
      kit.box(STEEL, 0.014, 0.03, 0.08, [s * 0.04, 0.24, -0.147]);
  },
  // Three hooks a side that hold on to a wall.
  grips(kit) {
    for (const s of [1, -1]) {
      kit.box(COAL, 0.016, 0.024, 0.24, [s * 0.056, 0.105, 0]);
      for (const z of [-0.09, 0, 0.09]) {
        pipe(
          kit,
          AMBER,
          [
            [s * 0.058, 0.108, z],
            [s * 0.092, 0.112, z + 0.004],
            [s * 0.108, 0.075, z + 0.008],
          ],
          0.011,
          0.3,
        );
        kit.can(
          CREAM,
          0.011,
          0.045,
          [s * 0.106, 0.052, z + 0.009],
          [-s * 0.25, -1, 0.1],
          { top: 0.001, sides: 7 },
        );
      }
    }
  },
  // A runner on each side that takes the current from a rail.
  third(kit) {
    for (const s of [1, -1]) {
      kit.box(COAL, 0.02, 0.03, 0.34, [s * 0.066, 0.072, 0]);
      kit.box(RUST, 0.008, 0.014, 0.33, [s * 0.079, 0.072, 0], [0, 0, 0], 1);
      for (const z of [-0.17, 0.17])
        kit.can(
          STEEL,
          0.02,
          0.05,
          [s * 0.066, 0.082, z * 1.08],
          [0, 0.45, sign(z)],
          { top: 0.006, sides: 8 },
        );
      for (const z of [-0.08, 0.08]) {
        kit.can(CREAM, 0.016, 0.03, [s * 0.07, 0.112, z], [0, 1, 0], {
          sides: 10,
        });
        ring(
          kit,
          RUST,
          0.018,
          0.004,
          [s * 0.07, 0.112, z],
          [PI / 2, 0, 0],
          0.8,
        );
      }
    }
  },
  // A bell on each side of the ankle, on a cord.
  bells(kit) {
    kit.add(
      new T.TorusGeometry(0.066, 0.009, 5, 16),
      0xd2405c,
      [0, 0.262, -0.058],
      [PI / 2, 0, 0],
      [0.92, 1.1, 1],
    );
    for (const s of [1, -1]) {
      const x = s * 0.082,
        bell = [
          [0.004, 0.032],
          [0.014, 0.028],
          [0.02, 0.006],
          [0.024, -0.014],
          [0.033, -0.03],
          [0.027, -0.03],
        ].map(([a, b]) => new T.Vector2(a, b).multiplyScalar(1.15));
      pipe(
        kit,
        0xd2405c,
        [
          [s * 0.062, 0.262, -0.058],
          [x, 0.256, -0.058],
          [x, 0.235, -0.058],
        ],
        0.005,
      );
      kit.add(new T.LatheGeometry(bell, 12), GOLD, [x, 0.204, -0.058]);
      kit.can(CREAM, 0.01, 0.02, [x, 0.166, -0.058], [0, 1, 0], { sides: 8 });
      ring(kit, 0xffd6e4, 0.03, 0.003, [x, 0.18, -0.058], [PI / 2, 0, 0], 0.9);
    }
  },
  // A nozzle at each side of the heel, aimed down and back, for a jump on nothing.
  vents(kit) {
    for (const s of [1, -1]) {
      const at = (k) => [s * 0.072, 0.16 - k * 0.5, -0.13 - k],
        way = [0, -0.5, -1];
      kit.can(COAL, 0.03, 0.09, at(0), way, { top: 0.022, sides: 8 });
      kit.can(SUN, 0.036, 0.022, at(0.035), way, { top: 0.033, sides: 8 });
      kit.can(0xfff6c8, 0.026, 0.01, at(0.046), way, { sides: 8, glow: 1 });
      for (const k of [-0.02, 0, 0.02])
        kit.box(
          SUN,
          0.006,
          0.03,
          0.007,
          at(k).map((v, i) => (i ? v : s * 0.1)),
          [0.45, 0, 0],
          0.6,
        );
      pipe(
        kit,
        STEEL,
        [[s * 0.05, 0.13, 0.02], [s * 0.066, 0.17, -0.03], at(-0.04)],
        0.01,
      );
    }
  },
  // A turbine on the outside of the heel.
  turbine(kit, s) {
    const at = (out) => [s * (0.062 + out), 0.17, -0.125],
      side = [0, PI / 2, 0];
    kit.can(COAL, 0.05, 0.04, at(0.006), [s, 0, 0], { sides: 20 });
    ring(kit, STEEL, 0.05, 0.009, at(0.026), side);
    ring(kit, SKY, 0.038, 0.005, at(0.028), side, 1);
    for (let i = 0; i < 7; i++)
      kit.box(
        CREAM,
        0.006,
        0.03,
        0.01,
        at(0.029).map((v, k) =>
          k === 1
            ? v + cos((i * 2 * PI) / 7) * 0.02
            : k === 2
              ? v + sin((i * 2 * PI) / 7) * 0.02
              : v,
        ),
        [(i * 2 * PI) / 7, 0, 0.3],
      );
    kit.can(SKY, 0.011, 0.02, at(0.033), [s, 0, 0], { top: 0.003, sides: 10 });
    // The fin that guides the air into it.
    kit.box(
      SKY,
      0.012,
      0.022,
      0.1,
      [s * 0.066, 0.215, -0.185],
      [0.5, 0, 0],
      0.2,
    );
  },
  // Five points round the collar, and a jet under the heel.
  crown(kit) {
    kit.add(
      new T.TorusGeometry(0.07, 0.009, 5, 16),
      GOLD,
      [0, 0.272, -0.058],
      [PI / 2, 0, 0],
      [0.92, 1.12, 1],
    );
    for (let i = 0; i < 5; i++) {
      const a = PI + ((i - 2) * PI) / 3.6,
        tall = i === 2 ? 0.115 : 0.085,
        out = [sin(a), cos(a)];
      kit.can(
        GOLD,
        0.017,
        tall,
        [out[0] * 0.074, 0.272 + tall / 2, -0.058 + out[1] * 0.088],
        [out[0] * 0.28, 1, out[1] * 0.28],
        { top: 0.002, sides: 6 },
      );
      kit.can(
        CYAN,
        0.011,
        0.016,
        [out[0] * 0.083, 0.274, -0.058 + out[1] * 0.096],
        [out[0], 0, out[1]],
        { sides: 8 },
      );
    }
    for (const s of [1, -1]) {
      const at = [s * 0.032, 0.125, -0.19],
        way = [0, -0.35, -1];
      kit.can(COAL, 0.022, 0.06, at, way, { top: 0.016, sides: 10 });
      kit.can(
        CYAN,
        0.017,
        0.012,
        at.map((v, i) => v + way[i] * 0.03),
        way,
        { sides: 10, glow: 1 },
      );
    }
  },
  // Something of every crew, as Magnus wears it.
  full(kit, s) {
    MODS.crown(kit);
    MODS.turbine(kit, s);
    MODS.third(kit);
    // One pipe on the inside, where there is no turbine, and the hooks at the toes.
    pipe(
      kit,
      STEEL,
      [
        [-s * 0.05, 0.13, -0.02],
        [-s * 0.066, 0.15, -0.1],
        [-s * 0.07, 0.19, -0.18],
        [-s * 0.07, 0.245, -0.24],
      ],
      0.014,
    );
    kit.can(PINK, 0.02, 0.03, [-s * 0.07, 0.245, -0.24], [0, 0.055, -0.06], {
      sides: 12,
      glow: 0.6,
    });
    for (const q of [1, -1])
      pipe(
        kit,
        AMBER,
        [
          [q * 0.04, 0.12, 0.13],
          [q * 0.05, 0.125, 0.18],
          [q * 0.05, 0.08, 0.205],
        ],
        0.011,
        0.3,
      );
  },
};
// Without a model, for a picture, there is one skate that stands at 0.
const STAND = [new T.Matrix4()];
function mount(kit, draw, turn) {
  (FEET[kit.fit.id] || STAND).forEach((foot, i) => {
    // Which side of it is the outer one.
    const s = sign(foot.elements[0] * foot.elements[12]) || 1,
      from = kit.at.length,
      // The end of `build` turns everything once more.
      way = new T.Matrix4().makeScale(turn, 1, turn).multiply(foot),
      flat = new T.Matrix3().getNormalMatrix(way),
      p = new T.Vector3();
    kit.on = i ? "RightFoot" : "LeftFoot";
    draw(kit, s);
    for (let k = from; k < kit.at.length; k += 3) {
      const a = p.fromArray(kit.at, k).applyMatrix4(way);
      [kit.at[k], kit.at[k + 1], kit.at[k + 2]] = [a.x, a.y, a.z];
      p.fromArray(kit.normal, k).applyMatrix3(flat).normalize();
      [kit.normal[k], kit.normal[k + 1], kit.normal[k + 2]] = [p.x, p.y, p.z];
    }
  });
}

export const GEAR = { head: HEADS, face: FACES, back: BACKS, mod: MODS };
// Hats under which long hair is not drawn: where their edge is, front and back.
const LIDS = {
  cap: [0.068, 0.016],
  beanie: [0.06, -0.004],
  lid: [0.072, -0.014],
};
// The plane above which the head is not drawn: x, y, z and its height there. `turn`
// is -1 for models whose front is at -z.
export function lidOf(id, head, turn, out = new T.Vector4()) {
  const fit = fits[id],
    l = fit.tuck && LIDS[head];
  if (!l) return out.set(0, 0, 0, 1);
  const r = fit.crown,
    slope = (l[0] - l[1]) / (2 * r);
  // y - slope * z > the height over the middle of the head.
  return out.set(
    0,
    1,
    -slope * turn,
    fit.mid[1] + fit.eye + (l[0] + l[1]) / 2 - slope * fit.mid[2],
  );
}

// `clock`: seconds, which what flutters goes by.
function cloth(light, color, clock) {
  const m = new T.MeshToonMaterial({
    vertexColors: true,
    gradientMap: steps,
    side: T.DoubleSide,
  });
  const rim = new T.Color(color).lerp(new T.Color(0xffffff), 0.45);
  m.alphaToCoverage = true; // for `worn`
  m.onBeforeCompile = (s) => {
    s.uniforms.clock = clock;
    s.uniforms.rim = { value: rim };
    guarded(s, light);
    s.vertexShader = stiff(s.vertexShader)
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec2 kind;\nuniform float clock;\nvarying float vGlow;",
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vGlow = kind.y;
        transformed += vec3(0.5, 0.25, 1.0) * kind.x * sin(clock * 9.0 - position.y * 11.0 + kind.x * 20.0);`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying float vGlow;\nuniform vec3 rim;",
      )
      .replace(
        "#include <opaque_fragment>",
        `outgoingLight = mix(outgoingLight, diffuseColor.rgb, vGlow) + rim * 0.4
          * smoothstep(0.62, 0.82, 1.0 - saturate(dot(normal, normalize(vViewPosition))));
        #include <opaque_fragment>`,
      );
    worn(s);
  };
  return m;
}
// Everything one skater wears, on the bones of `skin`. `turn` as for `lidOf`.
export class Worn {
  constructor(id, skin, color, light, turn, clock) {
    Object.assign(this, { id, skin, color, light, turn, clock });
    this.key = "";
    this.mesh = null;
  }
  // `look`: { head, face, back, mod }, names in GEAR, and `fit`, the skate parts by
  // their slot. Others mean nothing there.
  put(look) {
    const list = Object.keys(GEAR).map((k) =>
        Object.hasOwn(GEAR[k], look[k] ?? "") ? look[k] : "",
      ),
      fit = Object.keys(SLOTS).map((k) =>
        Object.hasOwn(FITS, look.fit?.[k] ?? "") ? look.fit[k] : "",
      ),
      key = [...list, ...fit].join();
    if (key === this.key) return;
    this.key = key;
    const geo =
      /[^,]/.test(key) &&
      build(this.id, list, this.color, this.turn, this.skin.skeleton, fit);
    if (this.mesh) this.mesh.geometry.dispose();
    if (!geo) return void (this.mesh && (this.mesh.visible = false));
    if (!this.mesh) {
      const m = (this.mesh = new T.SkinnedMesh(
        geo,
        cloth(this.light, this.color, this.clock),
      ));
      m.bind(this.skin.skeleton, new T.Matrix4());
      m.userData.gear = true; // a hologram goes without, see hologram.js
      m.frustumCulled = false;
      m.renderOrder = BODY;
      this.skin.add(m);
    }
    this.mesh.geometry = geo;
    this.reach(this.far);
    this.mesh.visible = !this.hidden;
  }
  // Skate parts are too small to be seen from `far` away.
  reach(far) {
    this.far = far;
    const g = this.mesh?.geometry;
    g?.setDrawRange(0, far ? g.userData.near : Infinity);
  }
  // A hologram wears nothing.
  hide(on) {
    this.hidden = on;
    if (this.mesh) this.mesh.visible = !on && /[^,]/.test(this.key);
  }
  dispose() {
    this.mesh?.geometry.dispose();
    this.mesh?.material.dispose();
  }
}
// One geometry out of all that is in `list`, a name or nothing for each of GEAR, and
// the skate parts in `fit`.
export function build(id, list, color, turn, skeleton, fit = []) {
  const kit = new Kit(fits[id], color);
  Object.values(GEAR).forEach((all, i) => {
    kit.on = i < 2 ? "Head" : "Spine";
    if (!list[i]) return;
    if (all === MODS) mount(kit, all[list[i]], turn);
    else all[list[i]](kit);
  });
  const near = kit.index.length;
  for (const k of fit) if (k) mount(kit, FITS[k], turn);
  const g = new T.BufferGeometry(),
    n = kit.at.length / 3,
    at = new Float32Array(kit.at),
    normal = new Float32Array(kit.normal),
    kind = new Float32Array(n * 2),
    bone = new Uint8Array(n * 4),
    weight = new Uint8Array(n * 4),
    names = skeleton.bones.map((b) => b.name);
  for (let i = 0; i < n; i++) {
    for (const k of [0, 2]) {
      at[i * 3 + k] *= turn;
      normal[i * 3 + k] *= turn;
    }
    kind[i * 2] = kit.loose[i];
    kind[i * 2 + 1] = kit.glow[i];
    bone[i * 4] = names.indexOf(kit.bone[i]);
    weight[i * 4] = 255;
  }
  const set = (k, a, size, norm) =>
    g.setAttribute(k, new T.BufferAttribute(a, size, norm));
  set("position", at, 3);
  set("normal", normal, 3);
  set("color", new Float32Array(kit.color), 3);
  set("kind", kind, 2);
  set("skinIndex", bone, 4);
  set("skinWeight", weight, 4, true);
  g.setIndex(kit.index);
  g.userData.near = near; // where the skate parts begin
  return g;
}
