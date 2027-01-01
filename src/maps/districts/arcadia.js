// Arcadia, one of the new districts of Kagari: its layout. Its look is in
// src/effects/districts/arcadia.js. What goes where is told in index.js beside this.
//
// A fun fair on both sides of the avenue. North of it the wheel stands over a
// shallow basin, south of it are the fun house and the big top, and the Comet, a
// roller coaster, goes round all of it and twice over the avenue. All of its
// track can be ground on, and where it runs low one hops on from the street.
const { hypot, abs, max, ceil } = Math;
// The Comet: where its track goes, a ring of x, y, z.
const WAY = [
  [202, 1.3, -25],
  [216, 1.3, -25],
  [232, 1.6, -25],
  [254, 7.5, -25.5],
  [276, 15, -26],
  [296, 19, -23],
  [314, 18.6, -10],
  [322, 16, 10],
  [322, 8, 32],
  [321, 2, 52],
  [318, 1.3, 70],
  [311, 2.4, 92],
  [296, 7.5, 108],
  [274, 8, 114],
  [252, 2.4, 114],
  [232, 1.3, 110],
  [216, 2.6, 98],
  [208, 7, 80],
  [205, 11.5, 58],
  [203, 13.2, 32],
  [203, 13.4, 4],
  [203, 12, -24],
  [204, 7, -48],
  [207, 2, -70],
  [214, 1.3, -88],
  [230, 1.6, -103],
  [250, 6, -110],
  [272, 5.5, -111],
  [292, 1.6, -104],
  [303, 1.3, -88],
  [303, 4.5, -70],
  [292, 8, -56],
  [270, 7, -51],
  [246, 2.4, -51],
  [222, 1.3, -51],
  [200, 1.3, -50],
  [189, 1.3, -43],
  [188, 1.3, -32],
  [194, 1.3, -26],
];
// A smooth curve through them, half a metre from point to point.
function smooth() {
  const n = WAY.length,
    out = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [n - 1, 0, 1, 2].map((k) => WAY[(i + k) % n]),
      m = ceil(hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) * 2);
    for (let k = 0; k < m; k++) {
      const t = k / m;
      out.push(
        b.map(
          (q, j) =>
            q +
            0.5 *
              t *
              (c[j] -
                a[j] +
                t *
                  (2 * a[j] -
                    5 * q +
                    4 * c[j] -
                    d[j] +
                    t * (3 * (q - c[j]) + d[j] - a[j]))),
        ),
      );
    }
  }
  return out;
}
// Straight pieces, each as long as it may be without leaving the curve: at most
// 12 m, and 30 cm off it.
export const TRACK = (() => {
  const p = smooth(),
    n = p.length,
    out = [p[0]],
    off = (a, b, q) => {
      const d = b.map((v, i) => v - a[i]),
        t =
          q.reduce((s, v, i) => s + (v - a[i]) * d[i], 0) /
          d.reduce((s, v) => s + v * v, 0);
      return hypot(...q.map((v, i) => v - a[i] - d[i] * t));
    };
  for (let i = 0; i < n;) {
    let k = 6;
    while (
      k < 24 &&
      i + k < n &&
      p
        .slice(i + 1, i + k + 1)
        .every((q) => off(p[i], p[(i + k + 1) % n], q) < 0.3)
    )
      k++;
    i += k;
    // No crumb at the end of the ring.
    if (i < n - 6) out.push(p[i]);
    else break;
  }
  return out;
})();
export const WHEEL = { x: 264, y: 36, z: 62, r: 25 };
export const CAROUSEL = [186, 58];
export const SWINGS = [186, 97];
export const STATION = [200, 226, -25];
export const FUNHOUSE = [222, 246, -92, -72, 9];
export const TENT = { x: 277, half: 13, z0: -95, z1: -66, top: 11 };
export const BOOTHS = [
  // x, z, and where it looks: 1 north, -1 south, 2 to +x, -2 to -x
  [240, -14, 1],
  [248, -14, 1],
  [256, -14, 1],
  [264, -14, 1],
  [272, -14, 1],
  [280, -14, 1],
  [176, 30, 2],
  [176, 38, 2],
  [176, 74, 2],
  [176, 82, 2],
  [198, 48, -2],
  [198, 66, -2],
  [256, -62, 1],
  [248, -62, 1],
  [298, 70, -2],
  [298, 62, -2],
  [298, 54, -2],
];
// Big figures of stone and lacquer: who, x, z, half its width, height.
export const STATUES = [
  ["axolotl", 192, 17, 2.6, 7.4],
  ["snail", 264, 22, 3.2, 7],
  ["whale", 254, -82, 3.4, 7.6],
];
// Little striped tents on corners of roofs: the middle, and the roof's height.
export const CAPS = [
  [155, 15, 10],
  [163, 53, 9],
  [155, 101, 10.4],
  [291, 21, 6.4],
  [333, 31, 7],
  [341, 107, 8],
  [289, 127, 9.6],
  [155, -37, 11.6],
  [179, -53, 10],
  [155, -117, 8.2],
  [333, -83, 8],
  [341, -117, 9.8],
];
// What holds the track up, where there is room for it.
const KEEP = [
  [-9999, 9999, -10.6, 10.6], // the avenue
  [CAROUSEL[0] - 9, CAROUSEL[0] + 9, CAROUSEL[1] - 9, CAROUSEL[1] + 9],
];
export const STRUTS = (() => {
  const out = [];
  let run = 99;
  TRACK.forEach(([x, y, z], i) => {
    const b = TRACK[(i + 1) % TRACK.length];
    run += hypot(b[0] - x, b[2] - z);
    if (y < 2.2 || run < 13) return;
    if (KEEP.some(([a, c, e, f]) => x > a && x < c && z > e && z < f)) return;
    // Not through a lower stretch.
    for (let k = 0; k < TRACK.length; k++) {
      const p = TRACK[k],
        q = TRACK[(k + 1) % TRACK.length];
      if (p[1] > y - 2 && q[1] > y - 2) continue;
      for (let t = 0; t <= 1; t += 0.1)
        if (
          hypot(p[0] + (q[0] - p[0]) * t - x, p[2] + (q[2] - p[2]) * t - z) <
          (abs(k - i) < 3 ? 0 : 3.2)
        )
          return;
    }
    run = 0;
    out.push([x, y, z]);
  });
  return out;
})();
const vend = (n, x, z, face) => ({
  id: "arcadia-vend" + n,
  act: "vend",
  name: "Drinks machine",
  at: [x, z],
  face,
});
const top = TRACK.reduce((a, b) => (b[1] > a[1] ? b : a));
export default {
  id: "arcadia",
  name: "Arcadia",
  at: [148, 350, -130, 130],
  ground: "#a8607a",
  buildings: [
    // North of the avenue
    [152, 166, 12, 24, 10, "candy", "sw", "toys"],
    [170, 184, 12, 24, 7, "candy", "sw", "crepes"],
    [212, 226, 12, 24, 8.4, "white", "sn", "sports"],
    [230, 242, 12, 24, 5.6, "candy", "sw", "candy"],
    [288, 300, 12, 24, 6.4, "candy", "se", "sweets"],
    [303, 315, 12, 24, 9.4, "cyber", "sn", "arcade"],
    // The arcades on the boulevard
    [152, 166, 28, 40, 6.2, "cyber", "ew", "arcade"],
    [152, 166, 44, 56, 9, "candy", "ew", "toys"],
    [152, 166, 60, 72, 12, "cyber", "e", "electric"],
    [152, 166, 76, 88, 7.4, "candy", "ew", "crepes"],
    [152, 166, 92, 104, 10.4, "white", "ew", "cafe"],
    [152, 166, 108, 120, 6.6, "candy", "we", "candy"],
    // Along the outer lane
    [330, 344, 12, 24, 11, "cyber", "es", "holo"],
    [330, 344, 28, 42, 7, "candy", "e", "toys"],
    [330, 344, 46, 58, 9.6, "white", "e", "pool"],
    [330, 344, 62, 76, 6, "candy", "e", "sweets"],
    [330, 344, 80, 92, 12.4, "cyber", "e", "arcade"],
    [330, 344, 96, 110, 8, "candy", "e", "boutique"],
    [330, 344, 114, 126, 5.4, "white", "en", "cafe"],
    // On the street to Cedar Heights
    [212, 228, 121, 130, 6, "candy", "n", "crepes"],
    [232, 246, 121, 130, 8.6, "white", "n", "sports"],
    [250, 264, 121, 130, 5.2, "candy", "n", "toys"],
    [268, 282, 121, 130, 7.6, "cyber", "n", "ramen"],
    [286, 300, 121, 130, 9.6, "candy", "n", "sweets"],
    // South of the avenue
    [152, 166, -24, -12, 8, "cyber", "nw", "holo"],
    [170, 182, -24, -12, 5.4, "candy", "w", "crepes"],
    [152, 166, -40, -28, 11.6, "candy", "e", "boutique"],
    [152, 166, -56, -44, 7, "white", "ew", "cafe"],
    [152, 166, -72, -60, 9.4, "cyber", "ew", "arcade"],
    [152, 166, -88, -76, 6, "candy", "ew", "sweets"],
    [152, 166, -104, -92, 12.6, "cyber", "e", "electric"],
    [152, 166, -120, -108, 8.2, "candy", "ew", "toys"],
    [170, 182, -40, -28, 6.2, "white", "e", "sports"],
    [170, 182, -56, -44, 10, "candy", "e", "candy"],
    [170, 184, -72, -60, 5.6, "candy", "we", "toys"],
    [170, 184, -88, -76, 8.8, "cyber", "we", "ramen"],
    [170, 184, -104, -92, 6.8, "candy", "we", "crepes"],
    [170, 184, -120, -108, 10.6, "white", "we", "pool"],
    [196, 210, -130, -121, 5.8, "candy", "s", "candy"],
    [214, 228, -130, -121, 9, "cyber", "s", "holo"],
    [232, 246, -130, -121, 6.6, "candy", "s", "toys"],
    [250, 264, -130, -121, 8, "white", "s", "cafe"],
    [268, 282, -130, -121, 5.4, "candy", "s", "crepes"],
    [286, 300, -130, -121, 7.2, "cyber", "s", "arcade"],
    [330, 344, -24, -12, 7, "candy", "en", "candy"],
    [330, 344, -42, -28, 10.2, "white", "e", "sports"],
    [330, 344, -58, -46, 6.4, "candy", "e", "toys"],
    [330, 344, -76, -62, 12, "cyber", "", "arcade"],
    [330, 344, -92, -80, 8, "candy", "e", "sweets"],
    [330, 344, -110, -96, 5.8, "white", "e", "pool"],
    [330, 344, -126, -114, 9.8, "candy", "es", "boutique"],
  ],
  towers: [
    [312, 326, -126, -112, 46, "white", "", "cafe"],
    [312, 326, -106, -94, 31, "candy", "", "cafe"],
    [172, 184, 110, 122, 37, "cyber", "", "holo"],
  ],
  places: [
    vend(1, 167.85, 66, "w"),
    vend(2, 176, -10.15, "n"),
    vend(3, 328.15, -69, "e"),
  ],
  capsules: [
    [top[0], top[2], 2, top[1]], // where the Comet is highest
    [234, -82, 2], // the hat of the fun house
    [151, 0, 2], // on the arch over the avenue
    [277, -80, 1], // the ridge of the big top
    [264, 66, 0], // at the foot of the wheel
    [337, 86, 1],
    [218, 125.5, 0],
    [168, -50, 0], // in an alley
    [159, -98, 1],
  ],
  walks: [
    [150.4, 168.2, 26, 122, 5],
    [327.8, 345.4, 10.6, 127.8, 5],
    [150.4, 168.2, -122, -26, 5],
    [327.8, 345.4, -127.8, -10.6, 4],
    [219.6, 249, -94.2, -69.6, 4],
    [286.4, 301.6, 10.6, 26, 3],
  ],
  build({ block, wedge, rail, pad }) {
    // The arch over the avenue.
    for (const s of [-1, 1]) {
      const [a, b] = s > 0 ? [9.6, 12] : [-12, -9.6];
      block(149.6, 152, a, b, 10, "aPost");
    }
    block(149.6, 152, -14, 14, 14, "aArch", 10);
    // ------------------------------------------------------------- the Comet
    TRACK.forEach((a, i) =>
      rail(...a, ...TRACK[(i + 1) % TRACK.length], "comet"),
    );
    for (const [x, y, z] of STRUTS)
      block(x - 0.35, x + 0.35, z - 0.35, z + 0.35, y - 0.7, "aStrut");
    const [s0, s1, sz] = STATION;
    block(s0, s1, sz + 1.6, sz + 5.6, 1.1, "aStation");
    wedge("x", s0 - 5, s0, sz + 1.6, sz + 5.6, 1.1, 1, "aRamp");
    wedge("x", s1, s1 + 5, sz + 1.6, sz + 5.6, 1.1, -1, "aRamp");
    block(s0 + 6, s1 - 1, sz + 0.4, sz + 6.4, 6.2, "aRoof", 5.6);
    for (const x of [s0 + 7, s1 - 2])
      block(x - 0.2, x + 0.2, sz + 5, sz + 5.4, 5.6, "aPole");
    block(s0 + 9, s1 - 3, sz + 2.6, sz + 4.6, 8, "aTrain");
    for (const [x, z, y] of CAPS)
      block(x - 1.5, x + 1.5, z - 1.5, z + 1.5, y + 3.4, "aCap");
    // ------------------------------------------------- the basin and the wheel
    block(226, 236, 34, 94, 1.5, "aDeck");
    wedge("z", 226, 236, 28, 34, 1.5, 1, "aRamp");
    wedge("z", 226, 236, 94, 100, 1.5, -1, "aRamp");
    block(236, 258, 57.5, 66.5, 1.5, "aDeck");
    block(258, 270, 56, 68, 1.5, "aDeck");
    wedge("x", 270, 276, 58, 66, 1.5, -1, "aRamp");
    block(236, 292, 31.4, 32, 0.4, "aKerb");
    block(236, 292, 96, 96.6, 0.4, "aKerb");
    block(292, 292.6, 31.4, 96.6, 0.4, "aKerb");
    for (const s of [-1, 1])
      for (const e of [-1, 1])
        block(
          WHEEL.x + s * 8 - 1.4,
          WHEEL.x + s * 8 + 1.4,
          WHEEL.z + e * 16 - 1.6,
          WHEEL.z + e * 16 + 1.6,
          8,
          "aPylon",
        );
    wedge("z", 276, 284, 40, 46, 1.6, 1, "aRamp");
    block(276, 284, 46, 49, 1.6, "aDeck");
    wedge("z", 276, 284, 84, 90, 1.6, -1, "aRamp");
    block(276, 284, 81, 84, 1.6, "aDeck");
    for (const [x, z] of [
      [244, 42],
      [248, 86],
      [285, 72],
    ])
      block(x - 1.3, x + 1.3, z - 1.7, z + 1.7, 1.5, "aBoat");
    // ------------------------------------------------- carousel and swings
    const [cx, cz] = CAROUSEL;
    for (const [hx, hz] of [
      [8, 3.4],
      [5.9, 5.9],
      [3.4, 8],
    ])
      block(cx - hx, cx + hx, cz - hz, cz + hz, 6, "aCarousel");
    block(cx - 4, cx + 4, cz - 4, cz + 4, 8, "aCarousel");
    const [wx, wz] = SWINGS;
    block(wx - 3, wx + 3, wz - 3, wz + 3, 0.9, "aFoot");
    block(wx - 1, wx + 1, wz - 1, wz + 1, 14, "aMast");
    // ------------------------------------------------ fun house and big top
    block(...FUNHOUSE, "aFun");
    block(228, 240, -88, -76, 12.6, "aHat");
    block(230, 238, -86, -78, 16.4, "aHat");
    const t = TENT;
    wedge("x", t.x - t.half, t.x, t.z0, t.z1, t.top, 1, "aTent");
    wedge("x", t.x, t.x + t.half, t.z0, t.z1, t.top, -1, "aTent");
    for (const [x, z, way] of BOOTHS) {
      const [hx, hz] = abs(way) > 1 ? [1.5, 2.1] : [2.1, 1.5];
      block(x - hx, x + hx, z - hz, z + hz, 3.5, "aBooth");
    }
    for (const [, x, z, r, h] of STATUES)
      block(x - r, x + r, z - r, z + r, h, "aStatue");
    // ------------------------------------------------------------ to grind on
    const street = (...p) => rail(...p, "street"),
      cable = (...p) => rail(...p, "cable");
    for (const x of [226.4, 235.6]) {
      street(x, 2.35, 36, x, 2.35, 56);
      street(x, 2.35, 68, x, 2.35, 92);
    }
    street(238, 2.35, 57.9, 256, 2.35, 57.9);
    street(238, 2.35, 66.1, 256, 2.35, 66.1);
    for (const z of [-10.8, 10.8]) {
      street(246, 0.85, z, 262, 0.85, z);
      street(266, 0.85, z, 282, 0.85, z);
    }
    cable(166.2, 10.1, 18, 169.8, 7.1, 18);
    cable(159, 9.1, 56.2, 159, 11.9, 59.8);
    cable(159, 12.1, 72.2, 159, 7.5, 75.8);
    cable(159, 7.5, 88.2, 159, 10.3, 91.8);
    cable(226.2, 8.5, 18, 229.8, 5.7, 18);
    cable(300.2, 6.5, 18, 302.8, 9.3, 18);
    cable(337, 11.1, 24.2, 337, 7.1, 27.8);
    cable(337, 9.7, 58.2, 337, 6.1, 61.8);
    cable(337, 12.5, 92.2, 337, 8.1, 95.8);
    cable(166.2, 9.5, -66, 169.8, 5.7, -66);
    cable(166.2, 12.7, -98, 169.8, 6.9, -98);
    cable(159, 6.1, -88.2, 159, 13, -91.6);
    cable(177, 8.9, -88.2, 177, 6.9, -91.8);
    cable(176, 6.3, -40.2, 176, 9.9, -43.8);
    cable(337, 10.3, -42.2, 337, 6.5, -45.8);
    cable(337, 12.1, -76.2, 337, 8.1, -79.8);
    cable(246.2, 9.1, -76, 263, 1.6, -76);
    pad(214, -66, 226, -74);
    pad(168, 126, 160, 116);
  },
};
