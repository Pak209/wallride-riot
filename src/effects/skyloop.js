// The boulevard and the Skyloop over it, and the streets between the new
// districts. The layout is in src/maps/skyloop.js.
import * as T from "three";
import { boxes, wedges } from "../core/world.js";
import { LOOP_AT, HALF, HIGH } from "../maps/skyloop.js";
import { HOT, CYAN } from "./paint.js";
const { PI, abs, atan2 } = Math;
export const ROAD = ["skyloop", "stilt", "slip", "slipway"];
// Asphalt, kerbs and lines of every street that belongs to no district.
export function streets(pen) {
  const white = "#cfd4ea",
    yellow = "#e8b84a";
  pen.rect("#2b3048", -360, 360, 136, 360);
  pen.rect("#2b3048", -360, 360, -360, -136);
  pen.rect("#2b3048", 136, 360, -136, 136);
  pen.rect("#2b3048", -360, -136, -136, 136);
  for (const s of [-1, 1]) {
    // Two lanes each way under the deck, and the lane along the outer wall.
    for (const d of [143.5]) {
      pen.line(white, 0.18, -d, s * d, d, s * d, 3);
      pen.line(white, 0.18, s * d, -d, s * d, d, 3);
    }
    pen.line(yellow, 0.2, -348, s * 351.5, 348, s * 351.5, 3);
    pen.line(yellow, 0.2, s * 351.5, -348, s * 351.5, 348, 3);
    for (const e of [-1, 1]) {
      pen.line(yellow, 0.18, s * 138, e * 148, s * 138, e * 348, 2);
      pen.line(yellow, 0.18, e * 148, s * 138, e * 348, s * 138, 2);
    }
    // The avenues.
    pen.line(yellow, 0.2, -0.25, s * 150, -0.25, s * 346);
    pen.line(yellow, 0.2, 0.25, s * 150, 0.25, s * 346);
    pen.line(yellow, 0.2, s * 150, -0.25, s * 346, -0.25);
    pen.line(yellow, 0.2, s * 150, 0.25, s * 346, 0.25);
    for (const o of [-4.4, 4.4]) {
      pen.line(white, 0.16, o, s * 150, o, s * 346, 2.5);
      pen.line(white, 0.16, s * 150, o, s * 346, o, 2.5);
    }
  }
}
export function skyloop({ solid, neon, pools }, { street }) {
  const DECK = 0x5c6480,
    SIDE = 0x8a93b4,
    TOP = 0x343a56;
  for (const b of boxes) {
    if (!ROAD.includes(b.kind)) continue;
    const mid = (b.top + b.base) / 2,
      tall = b.top - b.base;
    if (b.kind === "stilt") {
      solid.add(SIDE, b.x, mid, b.z, b.hx * 2, tall, b.hz * 2);
      const wide = abs(abs(b.x) - LOOP_AT) < 0.1;
      solid.add(SIDE, b.x, b.top - 0.5, b.z, wide ? 7 : 1.9, 1, wide ? 1.9 : 7);
      for (let k = 0; k < 4; k++)
        solid.add(
          k % 2 ? 0x1a1c28 : 0xffc12a,
          b.x,
          0.35 + k * 0.5,
          b.z,
          b.hx * 2 + 0.06,
          0.5,
          b.hz * 2 + 0.06,
        );
      pools.add(0x9fc4ff, b.x, 0.05, b.z, 6, 1, 6);
      continue;
    }
    solid.add(DECK, b.x, mid, b.z, b.hx * 2, tall, b.hz * 2);
    solid.add(
      TOP,
      b.x,
      b.top + 0.01,
      b.z,
      b.hx * 2 - 0.5,
      0.02,
      b.hz * 2 - 0.5,
    );
    if (b.kind !== "skyloop") continue;
    // The long way of a piece of the deck: girders below, light along its side
    // and lines on top.
    const along = b.hx > b.hz,
      len = (along ? b.hx : b.hz) * 2,
      put = (cubes, c, u, y, v, a, h, w) =>
        along
          ? cubes.add(c, b.x + u, y, b.z + v, a, h, w)
          : cubes.add(c, b.x + v, y, b.z + u, w, h, a);
    for (const s of [-1, 1]) {
      put(solid, SIDE, 0, HIGH - 0.45, s * (HALF + 0.06), len, 1, 0.14);
      put(
        neon,
        s < 0 ? CYAN : HOT,
        0,
        HIGH - 0.86,
        s * (HALF + 0.1),
        len,
        0.1,
        0.1,
      );
      put(solid, 0x464d68, 0, HIGH - 1.15, s * 2.2, len, 0.5, 0.5);
    }
    for (let u = -len / 2 + 3; u < len / 2 - 2; u += 6)
      put(solid, 0xe8ecff, u, HIGH + 0.03, 0, 2.6, 0.02, 0.16);
    for (let u = -len / 2 + 6; u < len / 2; u += 12)
      put(neon, 0xfff0c8, u, HIGH - 0.95, 0, 1.6, 0.06, 0.3);
  }
  // The ways up: a slab, its kerbs and arrows.
  for (const w of wedges) {
    if (w.kind !== "slip") continue;
    const x = w.axis === "x",
      long = (x ? w.hx : w.hz) * 2,
      len = Math.hypot(long, w.top),
      turn = new T.Quaternion().setFromAxisAngle(
        new T.Vector3(x ? 0 : 1, 0, x ? 1 : 0),
        atan2(w.top, long) * w.s * (x ? 1 : -1),
      ),
      wide = (x ? w.hz : w.hx) * 2;
    solid.add(
      DECK,
      w.x,
      w.top / 2 - 0.3,
      w.z,
      x ? len : wide,
      0.6,
      x ? wide : len,
      turn,
    );
    for (const s of [-1, 1])
      neon.add(
        0xffc12a,
        w.x + (x ? 0 : (s * wide) / 2),
        w.top / 2 + 0.05,
        w.z + (x ? (s * wide) / 2 : 0),
        x ? len : 0.14,
        0.14,
        x ? 0.14 : len,
        turn,
      );
    for (let k = -2; k <= 2; k++)
      solid.add(
        0xffc12a,
        w.x + (x ? k * 6 : 0),
        w.top / 2 + 0.02 + (k * 6 * w.top * w.s) / long,
        w.z + (x ? 0 : k * 6),
        x ? 1.4 : 2.6,
        0.03,
        x ? 2.6 : 1.4,
        turn,
      );
    // What holds it up.
    for (const f of [0.3, 0.6, 0.9]) {
      const h = w.top * f - 0.6,
        u = (f - 0.5) * long * w.s;
      solid.add(
        SIDE,
        w.x + (x ? u : 0),
        h / 2,
        w.z + (x ? 0 : u),
        x ? 0.8 : wide - 0.8,
        h,
        x ? wide - 0.8 : 0.8,
      );
    }
  }
  // Lamps along the boulevard, on the side of the old wards.
  for (const s of [-1, 1])
    for (let u = -120; u <= 120; u += 24) {
      if (abs(u) < 12) continue;
      street.put(
        "lamp",
        u,
        0,
        s * 131.4,
        s > 0 ? PI : 0,
        1,
        0xffdfae,
        0x39415e,
        6,
        "yard",
      );
      street.put(
        "lamp",
        s * 131.4,
        0,
        u,
        s > 0 ? -PI / 2 : PI / 2,
        1,
        0xffdfae,
        0x39415e,
        6,
        "yard",
      );
    }
}
