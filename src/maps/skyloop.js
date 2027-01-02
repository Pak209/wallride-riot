// The Skyloop: an expressway on stilts that runs all the way round the old wards
// of Kagari, over the boulevard between them and the new ones. Used by town.js.
//
// The ground plan of the whole city, metres from the scramble in the middle:
//   0 to 121    the old town and the first eight wards (town.js, wards.js)
//   121 to 146  the boulevard, the Skyloop over it
//   146 to 350  the new districts (districts/), four of them along the avenues
//               and four in the corners, with a street of 16 m between them
//   350 to 360  the road along the bank and the outer wall
export const LOOP_AT = 138, // the middle of its deck
  HALF = 4, // half its width
  HIGH = 8;
const L = LOOP_AT;
export function buildSkyloop({ block, wedge, rail }) {
  const out = L + HALF,
    in_ = L - HALF;
  for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [in_, out] : [-out, -in_];
    block(-out, out, a, b, HIGH, "skyloop", HIGH - 0.9);
    block(a, b, -in_, in_, HIGH, "skyloop", HIGH - 0.9);
    for (const u of [-112, -86, -60, -34, 34, 60, 86, 112]) {
      block(u - 0.9, u + 0.9, s * L - 0.9, s * L + 0.9, HIGH - 0.9, "stilt");
      block(s * L - 0.9, s * L + 0.9, u - 0.9, u + 0.9, HIGH - 0.9, "stilt");
    }
    for (const e of [-1, 1])
      block(s * L - 1, s * L + 1, e * L - 1, e * L + 1, HIGH - 0.9, "stilt");
    // A way up on every side, to the right of its avenue when one comes from
    // the middle, and a short flat piece onto the deck at its head.
    wedge(
      "x",
      s > 0 ? 16 : -52,
      s > 0 ? 52 : -16,
      s > 0 ? out : -out - 5,
      s > 0 ? out + 5 : -out,
      HIGH,
      s,
      "slip",
    );
    block(
      s > 0 ? 52 : -58,
      s > 0 ? 58 : -52,
      s > 0 ? out : -out - 5,
      s > 0 ? out + 5 : -out,
      HIGH,
      "slipway",
    );
    wedge(
      "z",
      s > 0 ? out : -out - 5,
      s > 0 ? out + 5 : -out,
      s > 0 ? -52 : 16,
      s > 0 ? -16 : 52,
      HIGH,
      -s,
      "slip",
    );
    block(
      s > 0 ? out : -out - 5,
      s > 0 ? out + 5 : -out,
      s > 0 ? -58 : 52,
      s > 0 ? -52 : 58,
      HIGH,
      "slipway",
    );
    // Its inner kerb is there to grind on, one long rail for every side.
    for (const k of [-1, 1]) {
      const from = k * 6,
        to = k * (in_ - 2);
      rail(
        from,
        HIGH + 0.1,
        s * (in_ + 0.15),
        to,
        HIGH + 0.1,
        s * (in_ + 0.15),
        "coping",
      );
      rail(
        s * (in_ + 0.15),
        HIGH + 0.1,
        from,
        s * (in_ + 0.15),
        HIGH + 0.1,
        to,
        "coping",
      );
    }
  }
}
