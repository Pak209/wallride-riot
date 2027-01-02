// The look of the spires: towers that wind up in terraces. Their layout is in
// src/maps/spires.js.
import { SPIRES, storeys, HEAD_ROOM } from "../maps/spires.js";
import { FACE, SHADE, stick, sheet, grey } from "./town-parts.js";
import { BAY, STOREY } from "./facade.js";
const { max, round } = Math;
const SKIN = {
    needle: ["glass", "curtain", 0x2f6f9a, 0xd8ecff],
    crown: ["white", "ribbon", 0xf4f6fb, 0xffc46a],
    beacon: ["glass", "curtain", 0x4a4f9c, 0xffd0f0],
    comet: ["white", "ribbon", 0xf6e6f4, 0xff7ab8],
    stack: ["metal", "strip", 0x8a7468, 0x4a3a38],
  },
  WHITE = 0xe8edf8,
  DARK = 0x141a30;
export function spires({ solid, neon }, { over, facades, halos, lid }) {
  for (const s of SPIRES) {
    const [style, part, color, trim] = SKIN[s.id],
      all = storeys(s);
    all.forEach(([x0, x1, z0, z1, y0, y1], k) => {
      const b = {
          x: (x0 + x1) / 2,
          z: (z0 + z1) / 2,
          hx: (x1 - x0) / 2,
          hz: (z1 - z0) / 2,
          base: y0,
          top: y1,
        },
        home = [b.x, b.z],
        floors = max(1, round((y1 - y0) / STOREY)),
        tall = (y1 - y0) / floors;
      solid.add(
        DARK,
        b.x,
        (y0 + y1) / 2,
        b.z,
        b.hx * 2 - 1.6,
        y1 - y0 - 0.04,
        b.hz * 2 - 1.6,
      );
      for (const side of "nswe") {
        const f = FACE[side](b),
          n = max(1, round(f[6] / BAY)),
          w = f[6] / n;
        facades.wall(f, home);
        for (let q = 0; q < floors; q++)
          for (let a = 0; a < n; a++)
            facades.add(
              part,
              w * (a + 0.5),
              y0 + q * tall,
              w,
              tall,
              color,
              trim,
              k * 31 + q * 13 + a * 3,
            );
        over[style].home = home;
        sheet(
          over[style],
          f,
          0,
          f[6],
          y0,
          y1,
          0.02,
          [0, 0, max(1, round(f[6] / 8)), floors / 2],
          grey(SHADE[side] * 1.05),
          0.9,
        );
        // Its corners are white posts, its edge a line of light: from the street
        // one sees how the terraces wind up.
        for (const u of [0.14, f[6] - 0.14])
          stick(solid, f, WHITE, u, (y0 + y1) / 2, 0.05, 0.28, y1 - y0, 0.14);
        stick(solid, f, WHITE, f[6] / 2, y1 - 0.2, 0.05, f[6], 0.4, 0.14);
        stick(neon, f, s.hue, f[6] / 2, y1 - 0.5, 0.06, f[6], 0.14, 0.12);
      }
      lid(b, k % 2 ? 0x9aa4c4 : 0x8a94b6);
    });
    // The head: a frame of four posts with the light hung in it, over the heads
    // of those who stand there.
    const [x0, x1, z0, z1, , y] = all.at(-1),
      x = (x0 + x1) / 2,
      z = (z0 + z1) / 2;
    for (const u of [x0 + 0.3, x1 - 0.3])
      for (const v of [z0 + 0.3, z1 - 0.3])
        solid.add(WHITE, u, y + 2.6, v, 0.3, 5.2, 0.3);
    for (const v of [z0 + 0.3, z1 - 0.3]) {
      solid.add(WHITE, x, y + 5.2, v, x1 - x0, 0.3, 0.3);
      neon.add(s.hue, x, y + 5, v, x1 - x0 - 0.6, 0.12, 0.2);
    }
    for (const u of [x0 + 0.3, x1 - 0.3]) {
      solid.add(WHITE, u, y + 5.2, z, 0.3, 0.3, z1 - z0);
      neon.add(s.hue, u, y + 5, z, 0.2, 0.12, z1 - z0 - 0.6);
    }
    solid.add(WHITE, x, y + 5.3, z, x1 - x0, 0.2, 0.5);
    solid.add(WHITE, x, y + 5.4 + HEAD_ROOM / 2, z, 0.3, HEAD_ROOM, 0.3);
    neon.add(0xff3a3a, x, y + 5.6 + HEAD_ROOM, z, 0.6, 0.6, 0.6);
    halos.add(s.hue, x, y + 4, z, 22, 16, 1);
  }
}
