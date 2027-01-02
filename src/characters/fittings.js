// Skate parts (PARTS in progress/parts.js) as one sees them on the Kick Coils. They
// are laid over the KC-01, so the street parts need nothing here. A skate stands as
// for the mods in gear.js, in the size it has on the foot, and every shape keeps to
// its place, so that any four go together: wheels round the tyres, a frame along the
// sides between them, a motor on the outside of the ankle, boots on the toes, the
// heel and under the sole. Parts go on both skates; the outside is at `s`.
import * as T from "three";
const { sin, cos, PI } = Math,
  COAL = 0x2c2f42,
  STEEL = 0x8e99ad,
  CREAM = 0xfff1d6,
  CYAN = 0x2fe6ff;
// A bent pipe through places, and a ring.
export const pipe = (kit, color, list, r, glow = 0) =>
  kit.add(
    new T.TubeGeometry(
      new T.CatmullRomCurve3(list.map((p) => new T.Vector3(...p))),
      8,
      r,
      7,
      false,
    ),
    color,
    [0, 0, 0],
    [0, 0, 0],
    1,
    glow,
  );
export const ring = (kit, color, r, thick, at, turn, glow = 0) =>
  kit.add(new T.TorusGeometry(r, thick, 5, 14), color, at, turn, 1, glow);

// The two wheels: z of the axle, radius (and so its height), half the width.
const WHEELS = [
  [0.091, 0.0496, 0.0367],
  [-0.096, 0.0521, 0.0382],
];
const AXLE = [0, 0, PI / 2];
// A tyre over the tyre, `out` larger, and a hub on both sides.
function tyre(kit, color, hub, { out = 0.004, glow = 0, light = 0 }) {
  for (const [z, r, half] of WHEELS) {
    const R = r + out,
      w = half + 0.002,
      rim = [
        [r * 0.8, -w],
        [R * 0.95, -w],
        [R, -w * 0.6],
        [R, w * 0.6],
        [R * 0.95, w],
        [r * 0.8, w],
      ].map((p) => new T.Vector2(...p));
    kit.add(new T.LatheGeometry(rim, 20), color, [0, r, z], AXLE, 1, glow);
    for (const s of [1, -1]) {
      const at = [s * (half + 0.004), r, z];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 2 * PI;
        kit.box(
          hub,
          0.005,
          r * 0.62,
          0.008,
          [at[0], r + cos(a) * r * 0.36, z + sin(a) * r * 0.36],
          [a, 0, 0],
          light,
        );
      }
      kit.can(hub, r * 0.24, 0.01, at, [s, 0, 0], { sides: 10, glow: light });
    }
  }
}
// Something on every wheel, `n` times round it.
const round = (n, f) => {
  for (const [z, r, half] of WHEELS)
    for (let i = 0; i < n; i++) f((i / n) * 2 * PI, z, r, half, i);
};
// A long plate beside the wheels' bridge, arched like it; `f` is its height at -1 to 1.
const side = (kit, color, s, { lo, hi, x = 0.05, long = 0.125, glow = 0 }) => {
  for (const [from, turn] of [
    [x, s],
    [x - 0.012, -s],
  ])
    kit.sheet(
      color,
      14,
      1,
      (u, v) => {
        const k = (turn > 0 ? u : 1 - u) * 2 - 1;
        return [s * from, lo(k) + (hi(k) - lo(k)) * v, -k * long];
      },
      { glow },
    );
  for (const edge of [lo, hi])
    kit.sheet(
      color,
      14,
      1,
      (u, v) => {
        const k = u * 2 - 1;
        return [s * (x - 0.012 * v), edge(k), -k * long];
      },
      { glow },
    );
};
const SHAPES = {
  // ---------------------------------------------------------------- wheels
  // Clear as ice, and without a tread.
  slicks(kit) {
    tyre(kit, 0x8fcaf5, 0xeaf6ff, { glow: 0.35 });
    for (const [z, r, half] of WHEELS)
      for (const s of [1, -1])
        ring(
          kit,
          0xe2f5ff,
          r * 0.94,
          0.003,
          [s * half * 0.72, r, z],
          [0, PI / 2, 0],
          0.9,
        );
  },
  // Pads like a gecko's toes.
  climbers(kit) {
    tyre(kit, 0x17a673, 0x7dffb0, { out: 0.002 });
    round(9, (a, z, r, half, i) => {
      for (const s of [1, -1])
        kit.add(
          new T.IcosahedronGeometry(0.012, 0),
          0x3ee29a,
          [
            s * half * 0.55,
            r + cos(a + s * 0.17) * (r + 0.001),
            z + sin(a + s * 0.17) * (r + 0.001),
          ],
          [a, 0, 0],
          [1.35, 0.9, 0.9],
        );
    });
  },
  // Deep tread, hot in the grooves.
  tarmac(kit) {
    tyre(kit, 0xff4a22, 0xff6a3a, { out: 0.0015, glow: 0.8, light: 0.7 });
    round(11, (a, z, r, half) => {
      for (const s of [1, -1])
        kit.box(
          0x15151b,
          half * 1.02,
          0.011,
          0.021,
          [s * half * 0.5, r + cos(a) * (r + 0.001), z + sin(a) * (r + 0.001)],
          [a, s * 0.32, 0],
        );
    });
  },
  // ---------------------------------------------------------------- frames
  // Yellow, light, and more hole than frame.
  feather(kit) {
    for (const s of [1, -1]) {
      const at = (k) => 0.086 + 0.014 * (1 - k * k);
      side(kit, 0xffdf3a, s, {
        lo: (k) => at(k) + 0.008,
        hi: (k) => at(k) + 0.017,
        x: 0.062,
      });
      side(kit, 0xffdf3a, s, {
        lo: (k) => at(k) - 0.032,
        hi: (k) => at(k) - 0.024,
        long: 0.1,
        x: 0.062,
      });
      for (const z of [-0.06, -0.02, 0.02, 0.06])
        kit.box(
          0xffdf3a,
          0.01,
          0.042,
          0.008,
          [s * 0.056, 0.088, z],
          [z > 0 ? 0.35 : -0.35, 0, 0],
        );
      // Two feathers that stand off at the back.
      for (const [k, long] of [
        [0, 0.075],
        [1, 0.055],
      ])
        kit.sheet(CREAM, 2, 4, (u, v) => {
          const w = 0.012 * (1 - v ** 3) * (u * 2 - 1);
          return [
            s * (0.06 + 0.035 * v),
            0.1 - k * 0.018 + long * 0.55 * v + w,
            -0.12 - long * v,
          ];
        });
    }
  },
  // A beam with a bolt in each end.
  girder(kit) {
    for (const s of [1, -1]) {
      for (const y of [0.07, 0.108])
        kit.box(0xc2a878, 0.024, 0.011, 0.25, [s * 0.05, y, 0]);
      kit.box(0x8d7853, 0.01, 0.03, 0.24, [s * 0.046, 0.089, 0]);
      for (const z of [-0.08, 0, 0.08])
        kit.box(0xc2a878, 0.018, 0.03, 0.009, [s * 0.05, 0.089, z]);
      for (const z of [-0.105, -0.04, 0.04, 0.105])
        kit.can(STEEL, 0.008, 0.012, [s * 0.054, 0.089, z], [s, 0, 0], {
          sides: 6,
        });
    }
  },
  // A pink arch, and between the wheels the shoe that runs on the rail.
  tramline(kit) {
    for (const s of [1, -1])
      side(kit, 0xff3fae, s, {
        lo: (k) => 0.074 + 0.022 * (1 - k * k),
        hi: (k) => 0.098 + 0.018 * (1 - k * k),
        x: 0.062,
      });
    kit.box(STEEL, 0.07, 0.014, 0.052, [0, 0.03, -0.003]);
    kit.box(0xffd23a, 0.074, 0.006, 0.042, [0, 0.02, -0.003], [0, 0, 0], 1);
    for (const s of [1, -1])
      kit.box(STEEL, 0.008, 0.05, 0.014, [s * 0.03, 0.058, -0.003]);
  },
  // ---------------------------------------------------------------- motors
  // A capsule on the outside of the ankle, that blows to the back.
  jets(kit, s) {
    motor(kit, s, 0xff7a1e, COAL, 0xffb35c, { nose: 0xe2dfe0 });
    for (const y of [-0.014, 0.014]) {
      const at = [s * 0.08, 0.168 + y, -0.145];
      kit.can(COAL, 0.014, 0.034, at, [0, 0, -1], { top: 0.011, sides: 10 });
      kit.can(0xfff0b0, 0.01, 0.04, [at[0], at[1], -0.168], [0, 0, -1], {
        top: 0.001,
        sides: 8,
        glow: 1,
      });
    }
    kit.box(
      0xff7a1e,
      0.008,
      0.032,
      0.06,
      [s * 0.08, 0.203, -0.09],
      [0.3, 0, 0],
    );
  },
  coolers(kit, s) {
    motor(kit, s, 0xcfe4f2, 0x6f8ba6, 0x9fe4ff, {});
    // Two loops of frosted pipe.
    for (const z of [-0.05, -0.095])
      pipe(
        kit,
        0xe9f7ff,
        [
          [s * 0.072, 0.194, z],
          [s * 0.108, 0.194, z],
          [s * 0.118, 0.168, z],
          [s * 0.108, 0.142, z],
          [s * 0.072, 0.142, z],
        ],
        0.006,
        0.4,
      );
    for (const z of [-0.04, -0.06, -0.08, -0.1])
      kit.box(
        0x9fe4ff,
        0.012,
        0.022,
        0.004,
        [s * 0.08, 0.203, z],
        [0, 0, 0],
        0.5,
      );
  },
  storm(kit, s) {
    motor(kit, s, 0x6a35d8, 0x1d1730, 0xb48bff, {});
    // A bolt on its side.
    const bolt = [
      [0.02, 0.016],
      [-0.006, 0.016],
      [0.006, 0.002],
      [-0.01, 0.002],
      [-0.026, -0.02],
      [-0.002, -0.004],
      [0.012, -0.004],
    ].map((p) => new T.Vector2(...p));
    kit.add(
      new T.ExtrudeGeometry(new T.Shape(bolt), {
        depth: 0.006,
        bevelEnabled: false,
      }),
      0xffd23a,
      [s * 0.108, 0.168, -0.07],
      [0, (s * PI) / 2, 0],
      1.15,
      0.8,
    );
    for (const [y, z] of [
      [0.205, -0.045],
      [0.208, -0.095],
    ])
      kit.can(0xd9c2ff, 0.006, 0.034, [s * 0.082, y, z], [s * 0.3, 1, -0.3], {
        top: 0.001,
        sides: 5,
        glow: 1,
      });
  },
  // ----------------------------------------------------------------- boots
  // Coils of their own under the middle of the sole.
  springs(kit) {
    for (const s of [1, -1]) {
      for (let i = 0; i < 4; i++)
        ring(
          kit,
          i % 2 ? 0xd9ff8a : 0xa8ff1e,
          0.019,
          0.005,
          [s * 0.03, 0.02 + i * 0.014, -0.003],
          [PI / 2 + 0.12, 0, 0],
          0.35,
        );
    }
    kit.box(COAL, 0.1, 0.01, 0.05, [0, 0.01, -0.003]);
    // And a lip in front.
    cap(kit, 0xa8ff1e, 0, 0.5);
  },
  // Steel over the toes.
  hammers(kit) {
    cap(kit, 0xd8283c, 0, 1);
    cap(kit, 0xffc21a, 0.0025, 0.62, 0.44);
  },
  // A small wing on each side of the heel.
  cloudstep(kit) {
    for (const s of [1, -1]) {
      for (const [k, long, turn] of [
        [0, 0.12, 0.95],
        [1, 0.1, 0.6],
        [2, 0.075, 0.25],
      ])
        for (const front of [1, -1])
          kit.sheet(
            k ? 0xffffff : CREAM,
            3,
            6,
            (u, v) => {
              const w =
                  0.017 * (1 - v ** 3) * (front > 0 ? u * 2 - 1 : 1 - u * 2),
                t = long * v;
              return [
                s * (0.056 + 0.05 * v + front * 0.002 * (1 - v)),
                0.19 - k * 0.018 + sin(turn) * t + cos(turn) * w,
                -0.145 - cos(turn) * t + sin(turn) * w,
              ];
            },
            { glow: 0.35 },
          );
      kit.can(CYAN, 0.011, 0.01, [s * 0.058, 0.18, -0.14], [s, 0, 0], {
        sides: 10,
        glow: 1,
      });
    }
  },
};
// The body of a motor: `skin` in front and behind, rings of `light` between.
function motor(kit, s, skin, dark, light, { nose = skin }) {
  const at = (z) => [s * 0.08, 0.168, z],
    way = [0, 0, -1];
  kit.can(nose, 0.016, 0.022, at(-0.012), way, { top: 0.026, sides: 8 });
  kit.can(skin, 0.026, 0.028, at(-0.036), way, { sides: 8 });
  kit.can(dark, 0.021, 0.04, at(-0.07), way, { sides: 12 });
  for (const z of [-0.06, -0.07, -0.08])
    ring(kit, light, 0.0225, 0.0035, at(z), [0, 0, 0], 1);
  kit.can(skin, 0.026, 0.024, at(-0.102), way, { sides: 8 });
  kit.can(skin, 0.026, 0.02, at(-0.124), way, { top: 0.017, sides: 8 });
  kit.can(light, 0.013, 0.006, at(-0.135), way, { sides: 10, glow: 1 });
  for (const z of [-0.04, -0.1])
    kit.box(dark, 0.03, 0.016, 0.014, [s * 0.058, 0.152, z]);
}
// A shell over the toes, as square as they are; `from` to `to` says how much of it,
// towards the back.
function cap(kit, color, out, to, from = 0) {
  const square = (v) => Math.sign(v) * Math.abs(v) ** 0.7;
  kit.sheet(color, 20, 8, (u, v) => {
    const a = u * PI,
      b = ((from + (to - from) * v) * PI) / 2;
    return [
      square(cos(a)) * square(sin(b)) * (0.067 + out),
      0.076 + square(sin(a)) * square(sin(b)) * (0.057 + out),
      0.095 + square(cos(b)) * (0.089 + out),
    ];
  });
}
export const FITS = SHAPES;
