// The four skaters' bodies as their meshes show them, for tools/rig-fix.mjs.
// Metres in a body 1.8 m tall that stands in a T-pose: x to its left, y up, z
// to its front. The auto-rigger's own joints were up to 15 cm off (an ankle in
// front of the boot, elbows a quarter too near the shoulder) and not the same
// on both sides; these are read off cross-sections. Left side only: the meshes
// are symmetric to a millimetre.
//   front    1 or -1: which way the raw mesh faces along z
//   crotch   the height where the legs part
//   chin     the height of the jaw at the front
//   pad      the knee's hard shell: middle, half its height, where its rim is
//   boot     the height of the boot's rim
//   guard    a stiff cuff around the wrist, from and to, if there is one
//   throat   an oval around the neck (half width, half depth, middle along z).
//            What lies outside it is a collar or a scarf, between the height
//            `from` and one that sinks towards the front: `top` is that height
//            at z = 0 and how much it sinks to a metre. This much of it goes with
//            the `neck`, the rest with the chest. `jaw` is the tip of the chin,
//            its height and how far forward, and half the jaw's width. `ring` is
//            how far down an earring hangs and how far out.
//   hair     is this colour hair? Only where hair hangs down to the collar;
//            hairFrom is how far down
//   grown    a loose part that the raw mesh has as one skin with the body, for
//            tools/sever.mjs, which cuts the two apart: `side` says of a place
//            whether it is loose for sure (1), the body for sure (-1) or neither,
//            and the cut is found in between. Above the height `below` they stay
//            one. `like` is a place whose paint the closed cut gets, `core` one
//            in the middle of the body if the part goes all around it
//   sway     loose parts, each on a chain of bones of its own: the bone it hangs
//            `on`, `at` its joints from the root and last of all its tip, and
//            what `part` of the body it is: 1 loose for sure, 0 certainly not,
//            anything else somewhere between. (It is given the point; whether it
//            is `hair`; how much it is `facing` the front; and on which `side`
//            of a cut it is, see `grown`.)
//            `give` is how far from the rest of the body, over the skin, it is
//            loose for sure. `from` names the bones it takes its share of the
//            skin from, if not all of them. `out`: which way it may swing, but no
//            further back than it rests; `clear`: rods with round ends that it
//            stays out of: the bone each is on, its two ends, how thick it is
//   cuts     places where a loose part touches the body and has grown to it: a
//            plane between the two, and how far around to cut
//   bare     places where a loose part has left its colour on the body: how far
//            around, a place beside it whose paint they take, and whether the
//            body is flat there
const { abs, atan2, hypot, max, PI } = Math,
  TRUNK = ["Hips", "Spine02", "Spine01", "Spine"];
// Juno's hair between two angles around her head, from behind to her right.
function bob(x, y, z, { hair, side }, from, to) {
  if (!hair || y > 1.735 || side < 0) return 0;
  const a = (atan2(x, -0.05 - z) * 180) / PI;
  return y < 1.6 && a > from && a < to ? 1 : -1;
}
// An open jacket. Below `top` it is cut loose from the shirt and the trousers that
// it has grown to, and hangs on five links of its own: its back, its two sides
// and its two front edges.
//   top    the height above which it sits tight
//   band   the height of the hem's upper edge: up to there it is one piece
//   lap    half as wide as the shirt shows in front, and how far down the body
//          goes in there
//   within an oval inside it, but outside the shirt: half its width, how far it
//          reaches back and forward
//   back   the height of the hem behind, and how far back it is
//   side   the height of the hem at the side, and how far out it is
//   flap   the lower corner of a front edge: how far out, its height, how far
//          forward
//   thigh  the leg that lifts it in a crouch: hip, knee and how thick it is
//   like   a place whose paint its lining has
function jacket({ top, band, lap, within: [w, b, f], thigh, like, ...at }) {
  const [hy, hz] = at.back,
    [sy, sx] = at.side,
    [fx, fy, fz] = at.flap,
    // Its hem, `from` one angle `to` another around the body, from the front.
    part =
      (s, from, to) =>
      (x, y, z, { side }) => {
        if (side !== 1) return 0;
        const a = (atan2(x * s, z) * 180) / PI;
        return y < band && a > from && a < to ? 1 : -1;
      },
    link = (on, root, tip, out, own) => ({
      on,
      at: [[root[0], top - 0.03, root[1]], tip],
      out,
      from: TRUNK,
      part: own,
    }),
    flap = (s) => ({
      ...link(
        "Spine02",
        [s * fx * 0.8, fz],
        [s * fx, fy, fz],
        [s * 0.84, 0, 0.55],
        part(s, 0, 50),
      ),
      clear: [
        [
          s > 0 ? "LeftUpLegTwist" : "RightUpLegTwist",
          ...thigh.slice(0, 2).map(([x, y, z]) => [x * s, y, z]),
          thigh[2],
        ],
      ],
    }),
    // The band goes with the hips.
    side = (s) =>
      link("Hips", [s * sx, 0], [s * sx, sy, 0], [s, 0, 0], part(s, 75, 115));
  return {
    grown: {
      below: top,
      side: (x, y, z) =>
        y < lap[1] || (abs(x) < lap[0] && z > 0.08)
          ? -1
          : y > 1.06 && hypot(x / w, z / (z < 0 ? b : f)) > 1
            ? 1
            : 0,
      like,
      core: [0, 1.12, -0.02],
    },
    sway: {
      LeftFlap: flap(1),
      RightFlap: flap(-1),
      LeftSide: side(1),
      RightSide: side(-1),
      Hem: link("Hips", [0, hz], [0, hy, hz], [0, 0, -1], (x, y, z, o) =>
        part(x < 0 ? -1 : 1, 155, 181)(x, y, z, o),
      ),
    },
  };
}
// Kiri's skull, which narrows down to the nape: below 1 is inside.
const skull = (x, y, z) => {
  const low = max(0, 1.6 - y);
  return hypot(
    x / (0.1 - 0.35 * low),
    (z + 0.02) / (0.134 - 0.55 * low),
    max(0, y - 1.6) / 0.132,
  );
};
const suit = jacket({
  top: 1.22,
  band: 1.075,
  lap: [0.05, 0.93],
  within: [0.195, 0.155, 0.145],
  back: [1.024, -0.165],
  side: [1.024, 0.205],
  flap: [0.108, 0.998, 0.112],
  thigh: [[0.1, 0.968, -0.02], [0.139, 0.625, -0.014], 0.12],
  like: [0, 1.15, 0.103],
});
export const BODIES = {
  kiri: {
    front: 1,
    hips: [0, 1.042, -0.028],
    spine: [
      [0, 1.07, -0.022],
      [0, 1.175, -0.022],
      [0, 1.285, -0.022],
    ],
    neck: [0, 1.41, -0.045],
    head: [0, 1.505, -0.032],
    collar: [0.033, 1.375, -0.05],
    arm: [0.18, 1.36, -0.058],
    elbow: [0.42, 1.366, -0.06],
    wrist: [0.648, 1.377, -0.058],
    fingers: [
      [0.743, 1.3616, -0.0577],
      [0.791, 1.362, -0.0577],
      [0.825, 1.3665, -0.0577],
    ],
    thumb: [
      [0.7428, 1.367, -0.018],
      [0.7512, 1.339, 0.007],
    ],
    leg: [0.085, 0.985, -0.024],
    knee: [0.121, 0.632, -0.018],
    ankle: [0.164, 0.2, -0.036],
    crotch: 0.93,
    chin: 1.54,
    pad: [0.645, 0.072, 0.025],
    boot: 0.36,
    throat: {
      oval: [0.05, 0.062, -0.022],
      from: 1.42,
      top: [1.492, 0.17],
      jaw: [1.477, 0.035, 0.05],
      neck: 0.5,
      ring: [1.496, 0.075],
    },
    hairFrom: 1.35,
    hair: (r, g, b) => r > 36 && r < 140 && r > g * 1.7 && b < 50,
    // The ponytail has grown to the skull along both sides, to a wisp at the nape
    // and with its tip to the scarf.
    grown: {
      below: 1.735,
      side: (x, y, z) =>
        skull(x, y, z) < 0.98 ||
        z > -0.06 ||
        (y < 1.56 && z > -0.095) ||
        y < 1.4
          ? -1
          : skull(x, y, z) > 1.12 && z < -0.13 && y > 1.5
            ? 1
            : 0,
      like: [0.02, 1.68, -0.2],
    },
    // The scarf, under the tips of the ponytail and beside them.
    bare: [
      {
        at: [-0.05, 1.474, -0.093],
        size: [0.045, 0.02, 0.035],
        like: [-0.082, 1.481, -0.065],
      },
      {
        at: [-0.073, 1.442, -0.103],
        size: [0.018, 0.005, 0.012],
        like: [-0.082, 1.481, -0.065],
      },
      {
        at: [-0.105, 1.456, -0.03],
        size: [0.016, 0.017, 0.028],
        like: [-0.082, 1.481, -0.065],
      },
      {
        at: [0.112, 1.452, -0.03],
        size: [0.012, 0.012, 0.028],
        like: [-0.082, 1.481, -0.065],
      },
    ],
    sway: {
      Tail: {
        on: "Head",
        at: [
          [0, 1.715, -0.08],
          [-0.01, 1.625, -0.15],
          [-0.03, 1.525, -0.157],
          [-0.045, 1.43, -0.16],
        ],
        part: (x, y, z, { hair, side }) =>
          !hair || z > -0.04 || side < 0 || (!side && skull(x, y, z) < 1)
            ? 0
            : -1,
        give: 0.05,
        // The skull, and the scarf and the jacket below it.
        clear: [
          ["Head", [0, 1.62, -0.03], [0, 1.58, -0.03], 0.125],
          ["Spine", [0, 1.43, -0.03], [0, 1.2, -0.03], 0.135],
        ],
      },
      // The end that hangs down on the left, grown to the chest above and to the
      // zip beside it.
      Scarf: {
        on: "Spine",
        at: [
          [0.058, 1.3, 0.106],
          [0.08, 1.175, 0.088],
        ],
        out: [0, 0, 1],
        part: (x, y, z) =>
          y > 1.335 ||
          y < 1.15 ||
          x < 0.012 ||
          x > (y < 1.215 && z < 0.083 ? 0.115 : 0.088) ||
          z < 0.097 - 1.1 * max(0, x - 0.06)
            ? 0
            : -1,
        give: 0.045,
      },
    },
  },
  bo: {
    front: -1,
    hips: [0, 1.069, -0.014],
    spine: [
      [0, 1.11, -0.022],
      [0, 1.23, -0.022],
      [0, 1.355, -0.022],
    ],
    neck: [0, 1.53, -0.05],
    head: [0, 1.62, -0.028],
    collar: [0.046, 1.5, -0.05],
    arm: [0.235, 1.468, -0.05],
    elbow: [0.452, 1.455, -0.044],
    wrist: [0.685, 1.45, -0.038],
    fingers: [
      [0.781, 1.4388, -0.0347],
      [0.8286, 1.4479, -0.0347],
      [0.8622, 1.445, -0.0347],
    ],
    thumb: [
      [0.747, 1.426, 0.0158],
      [0.78, 1.4108, 0.04],
    ],
    leg: [0.11, 0.985, -0.016],
    knee: [0.138, 0.617, -0.014],
    ankle: [0.186, 0.19, -0.034],
    crotch: 0.9,
    chin: 1.585,
    pad: [0.61, 0.08, 0.055],
    boot: 0.385,
    throat: {
      oval: [0.072, 0.07, -0.02],
      from: 1.52,
      top: [1.626, 0.4],
      jaw: [1.565, 0.08, 0.052],
      neck: 0.2,
    },
    guard: [0.61, 0.675],
    ...jacket({
      top: 1.24,
      band: 1.08,
      lap: [0.065, 0.99],
      within: [0.185, 0.145, 0.16],
      back: [1.032, -0.155],
      side: [1.03, 0.19],
      flap: [0.085, 1.012, 0.142],
      thigh: [[0.11, 0.985, -0.016], [0.138, 0.617, -0.014], 0.12],
      like: [0, 1.15, 0.126],
    }),
  },
  juno: {
    front: -1,
    hips: [0, 1.085, -0.045],
    spine: [
      [0, 1.12, -0.02],
      [0, 1.225, -0.02],
      [0, 1.335, -0.02],
    ],
    neck: [0, 1.485, -0.065],
    head: [0, 1.572, -0.05],
    collar: [0.034, 1.45, -0.055],
    arm: [0.175, 1.425, -0.064],
    elbow: [0.417, 1.415, -0.06],
    wrist: [0.645, 1.414, -0.057],
    fingers: [
      [0.7316, 1.3943, -0.0532],
      [0.7725, 1.4017, -0.0532],
      [0.8012, 1.399, -0.0532],
    ],
    thumb: [
      [0.7, 1.3986, -0.0258],
      [0.7195, 1.379, -0.0054],
    ],
    leg: [0.092, 1.018, -0.036],
    knee: [0.133, 0.652, -0.03],
    ankle: [0.184, 0.21, -0.048],
    crotch: 0.965,
    chin: 1.58,
    pad: [0.66, 0.078, 0.02],
    boot: 0.36,
    throat: {
      oval: [0.055, 0.046, -0.052],
      from: 1.5,
      top: [1.552, 0.17],
      jaw: [1.547, 0.035, 0.05],
      neck: 0.2,
    },
    hairFrom: 1.5,
    hair: (r, g, b) => b > r + 9 && b > g + 5 && r < 60 && g < 70,
    // Inside the bell her head: the neck, the ears and the face.
    grown: {
      below: 1.7,
      side: (x, y, z) =>
        y < 1.565 ||
        (z > 0 && x < 0.03) ||
        hypot(x / 0.07, (z + 0.03) / 0.065) < 1
          ? -1
          : y < 1.635 &&
              (z < -0.02 ? hypot(x / 0.088, (z + 0.045) / 0.07) > 1 : x > 0.065)
            ? 1
            : 0,
      like: [0.0044, 1.68, -0.155],
      core: [0, 1.69, -0.04],
    },
    // Under the lock her right cheek, under the edge of the bob her neck.
    bare: [
      {
        at: [0.064, 1.628, -0.005],
        size: [0.02, 0.034, 0.032],
        like: [0.066, 1.647, 0.005],
      },
      {
        at: [0.04, 1.607, 0.032],
        size: [0.006, 0.008, 0.008],
        like: [0.0487, 1.6152, 0.0285],
      },
      {
        at: [0.002, 1.588, -0.045],
        size: [0.06, 0.022, 0.05],
        like: [0.0044, 1.573, -0.082],
      },
    ],
    // A bell of hair around the head, open on the left of the face; on the right
    // a lock hangs over it from the parting. Below y 1.6 it is loose.
    sway: {
      Bob: {
        on: "Head",
        at: [
          [0, 1.7, -0.11],
          [0, 1.575, -0.16],
        ],
        out: [0, 0, -1],
        part: (x, y, z, o) => bob(x, y, z, o, -40, 40),
      },
      Wing: {
        on: "Head",
        at: [
          [-0.08, 1.7, -0.06],
          [-0.118, 1.575, -0.08],
        ],
        out: [-1, 0, -0.3],
        part: (x, y, z, o) => bob(x, y, z, o, -180, -75),
      },
      Lock: {
        on: "Head",
        at: [
          [0.035, 1.725, 0.07],
          [0.09, 1.58, 0.045],
        ],
        out: [0.6, 0, 1],
        part: (x, y, z, o) => bob(x, y, z, o, 85, 180),
      },
    },
  },
  vale: {
    front: -1,
    hips: [0, 1.03, -0.024],
    spine: [
      [0, 1.075, -0.022],
      [0, 1.19, -0.022],
      [0, 1.31, -0.022],
    ],
    neck: [0, 1.475, -0.05],
    head: [0, 1.56, -0.03],
    collar: [0.041, 1.445, -0.052],
    arm: [0.212, 1.415, -0.052],
    elbow: [0.436, 1.42, -0.049],
    wrist: [0.675, 1.422, -0.044],
    fingers: [
      [0.7567, 1.4022, -0.0369],
      [0.8057, 1.418, -0.0369],
      [0.84, 1.4178, -0.0369],
    ],
    thumb: [
      [0.7388, 1.4055, -0.0068],
      [0.7528, 1.3765, 0.0193],
    ],
    leg: [0.1, 0.968, -0.02],
    knee: [0.139, 0.625, -0.014],
    ankle: [0.177, 0.195, -0.038],
    crotch: 0.875,
    chin: 1.56,
    pad: [0.62, 0.07, 0.035],
    boot: 0.31,
    throat: {
      oval: [0.062, 0.07, -0.01],
      from: 1.5,
      top: [1.554, 0.43],
      jaw: [1.532, 0.056, 0.052],
      neck: 0.2,
    },
    guard: [0.632, 0.662],
    cuts: [
      // The buckle on the trousers: a corner, and its lower bar.
      {
        at: [0.09865, 0.87092, 0.09596],
        way: [-0.05, 0.07, 1],
        size: [0.04, 0.0095, 0.014],
      },
      {
        at: [0.1003, 0.8583, 0.0957],
        way: [0, -0.05, 1],
        size: [0.016, 0.022, 0.008],
      },
    ],
    // The trousers under the strap.
    bare: [
      {
        at: [0.094, 0.878, 0.095],
        size: [0.024, 0.075, 0.009],
        like: [0.113, 0.889, 0.094],
        flat: true,
      },
    ],
    grown: suit.grown,
    sway: {
      ...suit.sway,
      // The end of the belt. It lies on the trousers, in the crease and on the
      // thigh when that is up: they are thinner there than a stretched leg is.
      Strap: {
        on: "Hips",
        at: [
          [0.086, 0.95, 0.105],
          [0.087, 0.888, 0.105],
          [0.087, 0.83, 0.107],
        ],
        out: [0, 0, 1],
        clear: [
          ["LeftUpLegTwist", [0.1, 0.88, -0.02], [0.139, 0.625, -0.014], 0.12],
        ],
        part: (x, y, z, { facing }) =>
          y > 0.985 ||
          y < 0.825 ||
          abs(x - 0.0875) > 0.022 ||
          z < 0.094 ||
          (z < 0.1025 && facing > 0.2)
            ? 0
            : -1,
        give: 0.045,
      },
    },
  },
};
