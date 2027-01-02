// Walls with depth. A house near the player is put together from parts: bays with
// windows set back into the wall, balconies, lattices, shop fronts one can look
// into, cornices. Each part is modelled once; where it stands is a short row of
// numbers, and only the rows round the player are handed to the graphics chip.
// Further off the painted sheets of town.js stand in, which hide near by
// themselves (`afar`). Looks only: every wall lies where the block in the map has
// its side, and what stands out from it is thin or above head height.
//
// In a part x runs along the wall, y up and z out of it, in metres; z = 0 is the
// wall. It is stretched a little to fill its bay.
import * as T from "three";
import { sheer } from "./veil.js";
const { sin, cos, PI, max, min, hypot, ceil } = Math;

export const BAY = 2.6, // what a bay of a wall is modelled for, metres
  STOREY = 3.1,
  GROUND = 4.3, // and a shop front, which is FRONT wide
  FRONT = 8;
const NEAR = { at: 60, step: 11 }; // parts up to here, and looked at again after

// What a corner is coloured with: its own colour, the wall's, the trim's; a pane
// with a room behind it; a lamp or a paper screen that is lit in some windows.
const OWN = 0,
  WALL = 1,
  TRIM = 2,
  ROOM = 3,
  LAMP = 4;
const INK = 0x15121c,
  FRAME = 0x2a2c38,
  WHITE = 0xf2f0ea,
  STEEL = 0x8a92a4;

class Part {
  constructor() {
    Object.assign(this, { p: [], n: [], c: [], k: [], b: [] });
  }
  // Corners from the lower left, against the clock for whoever sees the front.
  // `dim`: the shade at each of them.
  quad(a, b, c, d, color = 0xffffff, role = OWN, lit = 0, dim = 1, room) {
    const u = b.map((v, i) => v - a[i]),
      v = d.map((q, i) => q - a[i]),
      n = new T.Vector3(...u).cross(new T.Vector3(...v)).normalize(),
      k = new T.Color(color),
      shade = Array.isArray(dim) ? dim : [dim, dim, dim, dim],
      at = [a, b, c, d];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.p.push(...at[i]);
      this.n.push(n.x, n.y, n.z);
      this.c.push(k.r * shade[i], k.g * shade[i], k.b * shade[i]);
      this.k.push(role, lit);
      this.b.push(...(room || [0, 0, 0, 0]));
    }
    return this;
  }
  // A block without its back. `skip`: sides nobody sees, of "lrtb" and "f".
  box(x0, x1, y0, y1, z0, z1, color, role = OWN, lit = 0, skip = "") {
    const q = (s, a, b, c, d, k) =>
      skip.includes(s) || this.quad(a, b, c, d, color, role, lit, lit ? 1 : k);
    q("f", [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 1);
    q("l", [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], 0.72);
    q("r", [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 0.86);
    q("t", [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 1.15);
    q("b", [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0.45);
    return this;
  }
  // A wall w by h with a hole in it that goes `deep` into it.
  hole(w, h, [x0, x1, y0, y1], deep, role = WALL, color = 0xffffff, base = 0) {
    const W = w / 2,
      wall = (a, b, c, d, lo = 1, hi = 1) =>
        b - a > 1e-3 &&
        d - c > 1e-3 &&
        this.quad([a, c, 0], [b, c, 0], [b, d, 0], [a, d, 0], color, role, 0, [
          lo,
          lo,
          hi,
          hi,
        ]);
    wall(-W, W, base, y0, 0.86, 1);
    wall(-W, W, y1, h, 1, 0.84);
    wall(-W, x0, y0, y1);
    wall(x1, W, y0, y1);
    const z = -deep;
    // Light comes from above: the lintel throws a shadow down the sides.
    this.quad(
      [x0, y0, 0],
      [x0, y0, z],
      [x0, y1, z],
      [x0, y1, 0],
      color,
      role,
      0,
      [0.8, 0.55, 0.3, 0.45],
    );
    this.quad(
      [x1, y0, z],
      [x1, y0, 0],
      [x1, y1, 0],
      [x1, y1, z],
      color,
      role,
      0,
      [0.62, 0.9, 0.5, 0.34],
    );
    this.quad(
      [x0, y1, z],
      [x1, y1, z],
      [x1, y1, 0],
      [x0, y1, 0],
      color,
      role,
      0,
      0.26,
    );
    this.quad(
      [x0, y0, 0],
      [x1, y0, 0],
      [x1, y0, z],
      [x0, y0, z],
      color,
      role,
      0,
      [1.05, 1.05, 0.7, 0.7],
    );
    return this;
  }
  // A pane. The room behind it reaches from wall to wall of the bay.
  glass([x0, x1, y0, y1], z, room, tone = 0) {
    return this.quad(
      [x0, y0, z],
      [x1, y0, z],
      [x1, y1, z],
      [x0, y1, z],
      0xffffff,
      ROOM,
      tone,
      1,
      room,
    );
  }
  frame([x0, x1, y0, y1], z, t, d, color = FRAME, role = OWN) {
    this.box(x0, x1, y0, y0 + t, z, z + d, color, role, 0, "lrb");
    this.box(x0, x1, y1 - t, y1, z, z + d, color, role, 0, "lrt");
    this.box(x0, x0 + t, y0 + t, y1 - t, z, z + d, color, role, 0, "ltb");
    this.box(x1 - t, x1, y0 + t, y1 - t, z, z + d, color, role, 0, "rtb");
    return this;
  }
  // Any shape of three.js, turned and put in place.
  shape(
    g,
    color,
    role = OWN,
    lit = 0,
    [x, y, z] = [0, 0, 0],
    turn = [0, 0, 0],
    size = [1, 1, 1],
  ) {
    const m = new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(...turn)),
        new T.Vector3(...size),
      ),
      s = (g.index ? g.toNonIndexed() : g).applyMatrix4(m),
      k = new T.Color(color),
      N = s.attributes.normal;
    this.p.push(...s.attributes.position.array);
    this.n.push(...N.array);
    for (let i = 0; i < N.count; i++) {
      const q = lit ? 1 : 0.8 + 0.25 * N.getY(i);
      this.c.push(k.r * q, k.g * q, k.b * q);
      this.k.push(role, lit);
      this.b.push(0, 0, 0, 0);
    }
    return this;
  }
  geometry() {
    const g = new T.BufferGeometry(),
      put = (key, list, n) =>
        g.setAttribute(key, new T.Float32BufferAttribute(list, n));
    put("position", this.p, 3);
    put("normal", this.n, 3);
    put("color", this.c, 3);
    put("kind", this.k, 2);
    put("room", this.b, 4);
    return g;
  }
}

// ------------------------------------------------------------------- parts
const W = BAY / 2,
  H = STOREY,
  G = GROUND,
  HOME = [-W, W, 0.05, H - 0.15]; // the room of an ordinary bay
const PARTS = {
  // Bare wall with a joint, and the edge of the floor.
  blank: (p) => {
    p.quad(
      [-W, 0, 0],
      [W, 0, 0],
      [W, H, 0],
      [-W, H, 0],
      0xffffff,
      WALL,
      0,
      [0.88, 0.88, 1, 1],
    );
    p.box(-W, W, 0, 0.14, 0, 0.05, 0xffffff, TRIM, 0, "lr");
    p.box(-0.02, 0.02, 0.14, H, 0, 0.012, 0x55505c, OWN, 0, "tb");
  },
  // A sliding window: sill, hood, two sashes one behind the other.
  sash: (p) => {
    const o = [-0.88, 0.88, 0.95, 2.5];
    p.hole(BAY, H, o, 0.3).glass(o, -0.27, HOME);
    p.frame(o, -0.27, 0.07, 0.09, WHITE);
    p.box(-0.04, 0.04, 1.02, 2.43, -0.25, -0.15, WHITE, OWN, 0, "tb");
    p.box(0.04, 0.81, 1.68, 1.72, -0.25, -0.2, WHITE, OWN, 0, "lr");
    p.box(-1.02, 1.02, 0.82, 0.95, 0, 0.16, 0xffffff, TRIM);
    p.box(-1, 1, 2.56, 2.66, 0, 0.26, 0xffffff, TRIM);
    p.box(-W, W, 0, 0.14, 0, 0.06, 0xffffff, TRIM, 0, "lr");
  },
  // A flat's balcony: a slab, a rail with bars, a tall window far back.
  balcony: (p) => {
    const o = [-1.08, 1.08, 0.12, 2.5];
    p.hole(BAY, H, o, 0.5).glass(o, -0.46, HOME);
    p.frame(o, -0.46, 0.07, 0.09, FRAME);
    p.box(-0.04, 0.04, 0.19, 2.43, -0.44, -0.33, FRAME, OWN, 0, "tb");
    p.box(-1.24, 1.24, -0.04, 0.12, 0, 0.72, 0xffffff, TRIM);
    p.box(-1.24, 1.24, 1.08, 1.16, 0.64, 0.72, 0xffffff, TRIM);
    for (let i = 0; i < 9; i++) {
      const x = -1.19 + i * 0.2975;
      p.box(
        x - 0.018,
        x + 0.018,
        0.12,
        1.08,
        0.66,
        0.7,
        0x343848,
        OWN,
        0,
        "tb",
      );
    }
    for (const s of [-1, 1])
      p.box(
        min(s * 1.24, s * 1.2),
        max(s * 1.24, s * 1.2),
        0.12,
        1.16,
        0,
        0.7,
        0xffffff,
        TRIM,
        0,
        "b",
      );
  },
  // The same with a solid front, washing on the line and a fan unit.
  terrace: (p) => {
    const o = [-1.08, 1.08, 0.12, 2.5];
    p.hole(BAY, H, o, 0.5).glass(o, -0.46, HOME);
    p.frame(o, -0.46, 0.07, 0.09, FRAME);
    p.box(-0.04, 0.04, 0.19, 2.43, -0.44, -0.33, FRAME, OWN, 0, "tb");
    p.box(-1.24, 1.24, -0.04, 0.12, 0, 0.72, 0xffffff, TRIM);
    p.box(-1.24, 1.24, 0.12, 1.02, 0.62, 0.72, 0xffffff, TRIM, 0, "b");
    p.box(-1.28, 1.28, 1.02, 1.12, 0.58, 0.76, 0xffffff, WALL);
    p.box(-1.1, -0.35, 0.12, 0.8, 0.1, 0.45, 0xd8dce4);
    p.box(-1.2, 1.2, 2.06, 2.1, 0.5, 0.54, STEEL, OWN, 0, "lr");
    for (const [x, w, h, c] of [
      [-0.55, 0.5, 0.75, 0xe9eef4],
      [0.1, 0.42, 0.6, 0xd8685a],
      [0.7, 0.52, 0.82, 0x6a9ad0],
    ])
      p.box(x - w / 2, x + w / 2, 2.06 - h, 2.06, 0.505, 0.535, c, OWN, 0, "t");
  },
  // Town houses of wood: a bay of bars before lit paper, under a small roof.
  lattice: (p) => {
    const o = [-1.05, 1.05, 0.62, 2.3];
    p.hole(BAY, H, o, 0.22);
    p.quad(
      [o[0], o[2], -0.2],
      [o[1], o[2], -0.2],
      [o[1], o[3], -0.2],
      [o[0], o[3], -0.2],
      0xffcf8a,
      LAMP,
      1,
      [0.72, 0.72, 1, 1],
    );
    for (let i = 0; i < 12; i++) {
      const x = -0.99 + i * 0.18;
      p.box(
        x - 0.03,
        x + 0.03,
        0.62,
        2.3,
        -0.03,
        0.06,
        0xffffff,
        TRIM,
        0,
        "tb",
      );
    }
    p.box(-1.14, 1.14, 0.52, 0.64, -0.02, 0.16, 0xffffff, TRIM);
    p.box(-1.14, 1.14, 2.28, 2.4, -0.02, 0.12, 0xffffff, TRIM);
    p.box(-1.05, 1.05, 1.42, 1.48, -0.04, 0.075, 0xffffff, TRIM, 0, "lr");
    eave(p);
  },
  // Plaster between posts, with a wainscot of boards.
  plaster: (p) => {
    p.quad(
      [-W, 0.95, 0],
      [W, 0.95, 0],
      [W, H, 0],
      [-W, H, 0],
      0xffffff,
      WALL,
      0,
      [1, 1, 0.8, 0.8],
    );
    for (let i = 0; i < 4; i++)
      p.box(
        -W,
        W,
        0.05 + i * 0.23,
        0.26 + i * 0.23,
        0,
        0.05 + 0.012 * (i % 2),
        0xffffff,
        TRIM,
        0,
        "lr",
      );
    p.box(-W, W, 0.95, 1.03, 0, 0.09, 0xffffff, TRIM, 0, "lr");
    eave(p);
  },
  // A wall of glass: panes, a closed panel at the foot, fins that stand out.
  curtain: (p) => {
    const o = [-W, W, 0.62, H];
    p.glass([-W, W, 0.7, H - 0.1], -0.16, [-W, W, 0.02, H - 0.05]);
    p.quad(
      [-W, 0.62, 0],
      [W, 0.62, 0],
      [W, 0.7, -0.16],
      [-W, 0.7, -0.16],
      0xffffff,
      TRIM,
      0,
      0.9,
    );
    p.quad(
      [-W, 0, 0],
      [W, 0, 0],
      [W, 0.62, 0],
      [-W, 0.62, 0],
      0xffffff,
      WALL,
      0,
      [0.7, 0.7, 1, 1],
    );
    p.box(-W, W, H - 0.1, H, -0.16, 0.04, 0xffffff, TRIM, 0, "lr");
    for (const x of [-W + 0.04, 0])
      p.box(x - 0.04, x + 0.04, 0, o[3], -0.16, 0.13, 0xffffff, TRIM, 0, "tb");
    p.box(-W, W, 2.1, 2.15, -0.16, -0.05, 0xffffff, TRIM, 0, "lr");
  },
  // Neon Core: a pane between two blades, closed panels below, light along
  // the floor. The rooms are lit in colours (tone 1).
  cyber: (p) => {
    p.glass([-W + 0.3, W, 0.9, H - 0.4], -0.3, [-W, W, 0.02, H - 0.05], 1);
    p.box(-W, W, 0, 0.9, -0.3, 0, 0xffffff, WALL, 0, "lr");
    for (const x of [-0.56, 0.68])
      p.box(x - 0.5, x + 0.5, 0.18, 0.72, 0, 0.05, 0xc8d0ec, WALL);
    p.box(-W, W, H - 0.4, H, -0.3, 0.08, 0xffffff, WALL, 0, "lr");
    p.box(-W, W, H - 0.24, H - 0.14, 0.08, 0.13, 0xffffff, TRIM, 1, "lr");
    p.box(-W, -W + 0.3, 0, H - 0.4, -0.3, 0.3, 0xffffff, WALL, 0, "b");
    p.box(0.22, 0.28, 0.9, H - 0.4, -0.3, -0.16, 0x39435e, OWN, 0, "tb");
    p.box(-W + 0.3, W, 2.2, 2.25, -0.3, -0.18, 0x39435e, OWN, 0, "lr");
  },
  // The same house, a bay that stands out with light round its window.
  cyberbay: (p) => {
    const o = [-0.85, 0.85, 0.8, H - 0.75];
    p.box(-W, W, 0, H, -0.3, 0, 0xffffff, WALL, 0, "lr");
    p.glass(o, 0.1, [-W, W, 0.02, H - 0.05], 1);
    p.frame([-1, 1, 0.65, H - 0.6], 0, 0.15, 0.19, 0xc8d0ec, WALL);
    p.frame([-0.85, 0.85, 0.8, H - 0.75], 0.1, 0.05, 0.05, 0xffffff, TRIM);
    p.box(-0.95, 0.95, 0.52, 0.6, 0, 0.17, 0xffffff, TRIM, 1);
    p.box(-W, W, H - 0.24, H - 0.14, 0, 0.05, 0xffffff, TRIM, 1, "lr");
  },
  // And a closed one: panels with a seam of light and slits for air.
  cyberwall: (p) => {
    p.box(-W, W, 0, H, -0.3, 0, 0xffffff, WALL, 0, "lr");
    p.box(-1.16, 0.3, 0.3, H - 0.5, 0, 0.1, 0xc8d0ec, WALL);
    p.box(0.44, 1.16, 1.5, H - 0.5, 0, 0.06, 0xc8d0ec, WALL);
    p.box(0.35, 0.4, 0.3, H - 0.5, 0, 0.05, 0xffffff, TRIM, 1);
    for (let i = 0; i < 4; i++)
      p.box(0.5, 1.1, 0.4 + i * 0.24, 0.52 + i * 0.24, 0, 0.1, STEEL);
    p.box(-W, W, H - 0.24, H - 0.14, 0, 0.05, 0xffffff, TRIM, 1, "lr");
  },
  // Offices: a strip of windows behind slats.
  strip: (p) => {
    const o = [-W, W, 0.95, 2.45];
    p.hole(BAY, H, o, 0.4).glass(o, -0.36, HOME);
    for (const x of [-W + 0.05, -0.43, 0.43])
      p.box(x - 0.04, x + 0.04, 0.95, 2.45, -0.36, -0.2, FRAME, OWN, 0, "tb");
    for (let i = 0; i < 4; i++)
      p.box(
        -W,
        W,
        2.02 + i * 0.13,
        2.05 + i * 0.13,
        0.02,
        0.3,
        0xffffff,
        TRIM,
        0,
        "lr",
      );
    p.box(-W, W, 0.84, 0.95, 0, 0.1, 0xffffff, TRIM, 0, "lr");
    p.box(-W, W, 0, 0.1, 0, 0.05, 0xffffff, TRIM, 0, "lr");
  },
  // White halls: a ribbon of glass far back between upright blades.
  ribbon: (p) => {
    const o = [-W, W, 0.8, 2.6];
    p.hole(BAY, H, o, 0.46).glass(o, -0.42, HOME);
    for (const x of [-W + 0.05, 0])
      p.box(x - 0.05, x + 0.05, 0.62, 2.78, -0.42, 0.2, 0xffffff, WALL);
    p.box(-W, W, 0.5, 0.58, 0, 0.05, 0xffffff, TRIM, 0, "lr");
    p.box(-W, W, 1.66, 1.71, -0.42, -0.3, WHITE, OWN, 0, "lr");
  },
  // Candy Hill: a round window with a thick rim, icing, a flower box.
  round: (p) => {
    const R = 0.82,
      y = 1.62,
      n = 20,
      ring = (r, i) => [
        cos((i / n) * PI * 2) * r,
        y + sin((i / n) * PI * 2) * r,
      ];
    // The wall round the hole: from the circle out to the edge of the bay.
    const edge = (i) => {
      const a = (i / n) * PI * 2,
        c = cos(a),
        s = sin(a),
        t = min(
          Math.abs(c) > 1e-6 ? W / Math.abs(c) : 1e9,
          Math.abs(s) > 1e-6 ? (s > 0 ? H - y : y) / Math.abs(s) : 1e9,
        );
      return [c * t, y + s * t];
    };
    const corner = (i) => {
      // The bay's own corners lie between two steps and would be cut off.
      const [x0, y0] = edge(i),
        [x1, y1] = edge(i + 1);
      if (Math.abs(x0 - x1) < 1e-3 || Math.abs(y0 - y1) < 1e-3) return;
      const k = [
        Math.abs(x0) > Math.abs(x1) ? x0 : x1,
        Math.abs(y0 - y) > Math.abs(y1 - y) ? y0 : y1,
      ];
      p.quad([x0, y0, 0], [...k, 0], [x1, y1, 0], [x0, y0, 0], 0xffffff, WALL);
    };
    for (let i = 0; i < n; i++) {
      const a = ring(R, i),
        b = ring(R, i + 1),
        up = sin(((i + 0.5) / n) * PI * 2);
      p.quad(
        [...a, 0],
        [...edge(i), 0],
        [...edge(i + 1), 0],
        [...b, 0],
        0xffffff,
        WALL,
      );
      corner(i);
      p.quad(
        [...b, 0],
        [...b, -0.3],
        [...a, -0.3],
        [...a, 0],
        0xffffff,
        WALL,
        0,
        0.62 - 0.34 * up,
      );
      p.quad(
        [0, y, -0.27],
        [...a, -0.27],
        [...b, -0.27],
        [0, y, -0.27],
        0xffffff,
        ROOM,
        0,
        1,
        HOME,
      );
    }
    p.shape(new T.TorusGeometry(R + 0.04, 0.11, 6, 24), 0xffffff, TRIM, 0, [
      0,
      y,
      0.03,
    ]);
    p.box(-0.04, 0.04, y - R, y + R, -0.25, -0.14, WHITE, OWN, 0, "tb");
    p.box(-R, R, y - 0.04, y + 0.04, -0.25, -0.14, WHITE, OWN, 0, "lr");
    for (let i = 0; i < 5; i++)
      p.shape(
        new T.SphereGeometry(0.29, 8, 5),
        0xfffaf4,
        OWN,
        0,
        [-W + 0.26 + i * 0.52, H - 0.06, 0.02],
        [0, 0, 0],
        [1, 1.1 + 0.5 * (i % 2), 0.55],
      );
    flowers(p, -0.72, 0.72, 0.5);
  },
  // Raw concrete: windows deep in slanted hoods.
  hood: (p) => {
    const o = [-0.8, 0.8, 0.75, 2.45];
    p.hole(BAY, H, o, 0.62).glass(o, -0.58, HOME);
    p.frame(o, -0.58, 0.06, 0.08, FRAME);
    p.box(-0.03, 0.03, 0.8, 2.4, -0.57, -0.48, FRAME, OWN, 0, "tb");
    for (const s of [-1, 1])
      p.box(
        min(s * 0.8, s * 1.0),
        max(s * 0.8, s * 1.0),
        0.62,
        2.6,
        0,
        0.3,
        0xffffff,
        WALL,
      );
    p.box(-1, 1, 2.45, 2.62, 0, 0.42, 0xffffff, WALL);
    p.box(-1, 1, 0.6, 0.75, 0, 0.34, 0xffffff, TRIM);
    p.box(-W, W, 0, 0.3, 0, 0.1, 0xffffff, TRIM, 0, "lr");
    for (const x of [-1.15, 1.15])
      for (const y of [0.9, 2.3])
        p.box(
          x - 0.04,
          x + 0.04,
          y - 0.04,
          y + 0.04,
          0,
          0.006,
          0x4a4844,
          OWN,
          0,
          "lrtb",
        );
  },
  // The docks: folded iron with a band of small panes.
  iron: (p) => {
    folds(p, 0, 1.02);
    folds(p, 2.36, H);
    const o = [-W, W, 1.02, 2.36];
    p.hole(BAY, 2.36, o, 0.24, OWN, 0x3a3634, 1.02).glass(o, -0.2, HOME);
    for (let i = 0; i < 4; i++) {
      const x = -W + 0.04 + i * 0.65;
      p.box(
        x - 0.035,
        x + 0.035,
        1.02,
        2.36,
        -0.2,
        -0.08,
        0x3a3634,
        OWN,
        0,
        "tb",
      );
    }
    p.box(-W, W, 1.67, 1.72, -0.2, -0.1, 0x3a3634, OWN, 0, "lr");
    p.box(-W, W, 2.34, 2.46, 0, 0.14, 0xffffff, TRIM, 0, "lr");
    p.box(-W, W, 0.94, 1.03, 0, 0.1, 0xffffff, TRIM, 0, "lr");
  },
  plate: (p) => {
    folds(p, 0, H);
    p.box(-W, W, 1.5, 1.62, 0, 0.09, 0xffffff, TRIM, 0, "lr");
    p.box(-W, W, 0, 0.1, 0, 0.09, 0xffffff, TRIM, 0, "lr");
  },
  // The canal: shutters stand open beside a tall window with flowers.
  shutters: (p) => {
    const o = [-0.55, 0.55, 0.72, 2.5];
    p.hole(BAY, H, o, 0.3).glass(o, -0.27, HOME);
    p.frame(o, -0.27, 0.06, 0.1, 0x4a3a30);
    p.box(-0.035, 0.035, 0.78, 2.44, -0.26, -0.15, 0x4a3a30, OWN, 0, "tb");
    p.box(-0.5, 0.5, 1.85, 1.9, -0.26, -0.16, 0x4a3a30, OWN, 0, "lr");
    for (const s of [-1, 1]) {
      const x = (a) => s * a,
        lo = min(x(0.6), x(1.14)),
        hi = max(x(0.6), x(1.14));
      p.box(lo, hi, 0.7, 2.52, 0.02, 0.1, 0xffffff, TRIM);
      for (let i = 0; i < 7; i++)
        p.box(
          lo + 0.07,
          hi - 0.07,
          0.84 + i * 0.23,
          0.97 + i * 0.23,
          0.1,
          0.13,
          0xffffff,
          TRIM,
          0,
          "lr",
        );
    }
    p.box(-0.72, 0.72, 2.56, 2.68, 0, 0.16, 0xffffff, WALL);
    p.box(-W, W, 0, 0.16, 0, 0.07, 0xffffff, TRIM, 0, "lr");
    flowers(p, -0.62, 0.62, 0.46);
  },

  // --------------------------------------------------------- at the street
  // Two windows one can look into, a door set back between them, and the box
  // of the sign, whose picture lies on a sheet of its own.
  shop: (p) => {
    const F = FRONT / 2,
      top = 3.12,
      room = [-F + 0.1, F - 0.1, 0.02, 3.3];
    for (const s of [-1, 1]) {
      const a = s < 0 ? -3.7 : 1.3,
        b = s < 0 ? -1.3 : 3.7,
        o = [a, b, 0.62, top],
        mid = (a + b) / 2;
      // Under the window, beside it, and the sides of the opening.
      p.quad(
        [a, 0, 0],
        [b, 0, 0],
        [b, 0.62, 0],
        [a, 0.62, 0],
        0xffffff,
        WALL,
        0,
        [0.6, 0.6, 0.95, 0.95],
      );
      p.box(a - 0.02, b + 0.02, 0.6, 0.7, -0.3, 0.1, 0xffffff, TRIM);
      p.glass([a, b, 0.7, top], -0.26, room);
      p.frame([a, b, 0.7, top], -0.26, 0.08, 0.12, INK);
      p.box(
        mid - 0.04,
        mid + 0.04,
        0.78,
        top - 0.08,
        -0.26,
        -0.16,
        INK,
        OWN,
        0,
        "tb",
      );
      p.box(a + 0.08, b - 0.08, 2.52, 2.58, -0.26, -0.17, INK, OWN, 0, "lr");
      // Goods on a step right behind the pane.
      const x0 = s < 0 ? -F : 3.7,
        x1 = s < 0 ? -3.7 : F;
      p.box(x0, x1, 0, top, -0.3, 0.07, 0xffffff, WALL, 0, "tb");
      p.box(x0 - 0.02, x1 + 0.02, 0, 0.3, 0, 0.12, INK, OWN, 0, "b");
      const e = s < 0 ? [-1.3, -1.08] : [1.08, 1.3];
      p.box(e[0], e[1], 0, top, -0.9, 0.07, 0xffffff, WALL, 0, "tb");
      for (let i = 0; i < 6; i++) {
        const x = a + 0.2 + i * 0.4;
        p.box(x - 0.17, x + 0.17, 0.06, 0.26, 0, 0.025, 0xffffff, TRIM, 0, "b");
        p.box(x - 0.17, x + 0.17, 0.32, 0.52, 0, 0.025, 0xffffff, TRIM, 0, "b");
      }
    }
    // The door: two sliding leaves, a step, a light over it.
    p.glass([-1.08, 1.08, 0.08, 2.9], -0.86, room);
    p.frame([-1.08, 1.08, 0.08, 2.9], -0.86, 0.09, 0.1, INK);
    p.box(-0.06, 0.06, 0.1, 2.85, -0.86, -0.74, INK, OWN, 0, "tb");
    for (const x of [-0.2, 0.14])
      p.box(x, x + 0.06, 1, 1.7, -0.74, -0.68, STEEL);
    p.quad(
      [-1.08, 0.08, 0],
      [1.08, 0.08, 0],
      [1.08, 0.08, -0.86],
      [-1.08, 0.08, -0.86],
      0x8a8a98,
      OWN,
      0,
      [1, 1, 0.6, 0.6],
    );
    p.quad(
      [-1.08, 0, 0],
      [1.08, 0, 0],
      [1.08, 0.08, 0],
      [-1.08, 0.08, 0],
      0x6a6a78,
    );
    p.quad(
      [-1.08, 2.9, -0.86],
      [1.08, 2.9, -0.86],
      [1.08, top, 0],
      [-1.08, top, 0],
      0xfff0c8,
      LAMP,
      0.9,
      0.9,
    );
    // Lintel and sign.
    p.box(-F, F, top, G, -0.3, 0.04, 0xffffff, WALL, 0, "t");
    p.box(-F + 0.1, F - 0.1, top + 0.12, G - 0.06, 0.04, 0.24, INK, OWN, 0);
  },
  // The backs of the houses.
  back: (p) => {
    const o = [-0.95, 0.15, 0.1, 2.75],
      w = [0.45, 1.1, 1.6, 2.45];
    p.hole(BAY, G, o, 0.32);
    p.box(-0.95, 0.15, 0.1, 2.75, -0.32, -0.26, 0xffffff, TRIM, 0, "lrtb");
    for (const y of [0.35, 1.5])
      p.box(-0.8, 0, y, y + 0.95, -0.26, -0.23, 0xffffff, TRIM);
    p.box(-0.05, 0.03, 1.3, 1.5, -0.26, -0.16, STEEL);
    p.box(-0.98, 0.18, 0, 0.1, 0, 0.3, 0x7a7a88);
    p.box(-0.7, -0.1, 2.9, 3.02, 0, 0.5, 0xffffff, TRIM);
    p.box(-0.55, -0.25, 2.8, 2.9, 0.1, 0.3, 0xffe2a0, LAMP, 1);
    p.frame(w, 0, 0.07, 0.08, 0xffffff, TRIM);
    p.quad(
      [w[0], w[2], 0.01],
      [w[1], w[2], 0.01],
      [w[1], w[3], 0.01],
      [w[0], w[3], 0.01],
      0xffd08a,
      LAMP,
      1,
      [0.6, 0.6, 1, 1],
    );
    for (let i = 0; i < 4; i++)
      p.box(
        0.56 + i * 0.13,
        0.59 + i * 0.13,
        1.66,
        2.4,
        0.04,
        0.07,
        INK,
        OWN,
        0,
        "tb",
      );
    foot(p);
  },
  roller: (p) => {
    const o = [-1.12, 1.12, 0.05, 3];
    p.hole(BAY, G, o, 0.28);
    for (let i = 0; i < 12; i++) {
      const y = 0.05 + i * 0.246;
      p.quad(
        [-1.12, y, -0.26],
        [1.12, y, -0.26],
        [1.12, y + 0.246, -0.19],
        [-1.12, y + 0.246, -0.19],
        0xffffff,
        TRIM,
        0,
        [0.6, 0.6, 1, 1],
      );
    }
    p.box(-1.2, 1.2, 3, 3.36, -0.02, 0.2, 0xffffff, TRIM);
    // Rails at both sides, a bar with stripes at the foot, a handle, a lamp.
    for (const x of [-1.16, 1.16])
      p.box(x - 0.06, x + 0.06, 0, 3, -0.1, 0.07, STEEL, OWN, 0, "b");
    p.box(-1.1, 1.1, 0.05, 0.27, -0.24, -0.12, 0x2a2c38, OWN, 0, "lrb");
    for (let i = 0; i < 6; i++)
      p.box(
        -1 + i * 0.36,
        -0.82 + i * 0.36,
        0.07,
        0.25,
        -0.12,
        -0.11,
        0xffc02a,
        OWN,
        0,
        "lrtb",
      );
    p.box(-0.18, 0.18, 0.44, 0.5, -0.22, -0.13, STEEL);
    p.box(-0.3, 0.3, 3.62, 3.7, 0, 0.34, 0xffffff, TRIM);
    p.box(-0.22, 0.22, 3.57, 3.62, 0.06, 0.3, 0xffe2a0, LAMP, 1);
    foot(p);
  },
  vents: (p) => {
    const o = [-0.9, 0.9, 1.5, 2.6];
    p.hole(BAY, G, o, 0.26).glass(o, -0.22, [-W, W, 0.05, 3.3]);
    p.frame(o, -0.22, 0.06, 0.08, FRAME);
    for (let i = 0; i < 7; i++)
      p.box(
        -0.78 + i * 0.25,
        -0.75 + i * 0.25,
        1.5,
        2.6,
        -0.06,
        -0.02,
        INK,
        OWN,
        0,
        "tb",
      );
    p.box(-1, 1, 1.38, 1.5, 0, 0.14, 0xffffff, TRIM);
    p.box(-1.02, -0.3, 3.05, 3.7, 0, 0.1, STEEL);
    for (let i = 0; i < 4; i++)
      p.box(
        -0.96,
        -0.36,
        3.12 + i * 0.14,
        3.16 + i * 0.14,
        0.1,
        0.17,
        STEEL,
        OWN,
        0,
        "lr",
      );
    p.box(0.7, 0.86, 0.1, 4.1, 0, 0.16, STEEL, OWN, 0, "b");
    p.box(0.66, 0.9, 2.9, 3, 0, 0.2, 0x5a6274, OWN, 0);
    foot(p);
  },

  // ------------------------------------------------- along walls and corners
  // One metre of each, stretched to length.
  cornice: (p) => {
    p.quad(
      [-0.5, -0.5, 0],
      [0.5, -0.5, 0],
      [0.5, -0.24, 0.24],
      [-0.5, -0.24, 0.24],
      0xffffff,
      TRIM,
      0,
      [0.5, 0.5, 0.75, 0.75],
    );
    p.box(-0.5, 0.5, -0.24, 0.05, -0.1, 0.34, 0xffffff, TRIM, 0, "lr");
    p.box(-0.5, 0.5, -0.62, -0.5, 0, 0.08, 0xffffff, TRIM, 0, "lr");
  },
  band: (p) => p.box(-0.5, 0.5, -0.1, 0.1, 0, 0.14, 0xffffff, TRIM, 0, "lr"),
  // Round a corner: put there with the wall on its right.
  corner: (p) => {
    p.box(-0.05, 0.28, 0, 1, 0, 0.07, 0xffffff, TRIM, 0, "tb");
  },
  end: (p) => {
    p.box(-0.28, 0.05, 0, 1, 0, 0.07, 0xffffff, TRIM, 0, "tb");
  },
};
// A strip of roof tiles over a floor of a wooden house.
function eave(p) {
  const y = H - 0.16;
  p.quad(
    [-W, y - 0.22, 0.5],
    [W, y - 0.22, 0.5],
    [W, y + 0.1, 0],
    [-W, y + 0.1, 0],
    0x3d4a5e,
    OWN,
    0,
    [1.1, 1.1, 0.7, 0.7],
  );
  p.quad(
    [-W, y - 0.3, 0],
    [W, y - 0.3, 0],
    [W, y - 0.3, 0.5],
    [-W, y - 0.3, 0.5],
    0x241c1c,
    OWN,
    0,
    0.5,
  );
  p.box(-W, W, y - 0.3, y - 0.2, 0.46, 0.54, 0x2a3446, OWN, 0, "lr");
  for (let i = 0; i < 8; i++) {
    const x = -W + 0.16 + i * 0.325;
    p.quad(
      [x - 0.05, y - 0.16, 0.5],
      [x + 0.05, y - 0.16, 0.5],
      [x + 0.05, y + 0.16, 0],
      [x - 0.05, y + 0.16, 0],
      0x53627a,
      OWN,
      0,
      [1.1, 1.1, 0.8, 0.8],
    );
  }
  p.box(-W, -W + 0.13, 0, H, 0, 0.1, 0xffffff, TRIM, 0, "tb");
  p.box(-W, W, 0, 0.14, 0, 0.08, 0xffffff, TRIM, 0, "lr");
}
// Folded sheet iron from y0 to y1.
function folds(p, y0, y1) {
  const n = 10,
    w = BAY / n;
  for (let i = 0; i < n; i++) {
    const x = -W + i * w,
      q = (a, za, b, zb, k) =>
        p.quad(
          [x + a * w, y0, za],
          [x + b * w, y0, zb],
          [x + b * w, y1, zb],
          [x + a * w, y1, za],
          0xffffff,
          WALL,
          0,
          [k * 0.85, k * 0.85, k, k],
        );
    q(0, 0, 0.35, 0, 0.72);
    q(0.35, 0, 0.5, 0.08, 1.1);
    q(0.5, 0.08, 0.85, 0.08, 1);
    q(0.85, 0.08, 1, 0, 0.55);
  }
}
function flowers(p, x0, x1, y) {
  p.box(x0, x1, y, y + 0.22, 0.02, 0.32, 0x8a5138);
  const n = 7,
    d = (x1 - x0) / n;
  for (let i = 0; i < n; i++)
    p.shape(
      new T.IcosahedronGeometry(0.13, 0),
      [0x5aa84a, 0xff6a7a, 0xffd23a, 0x6fbf5a][i % 4],
      OWN,
      0,
      [x0 + d * (i + 0.5), y + 0.28 + 0.05 * (i % 2), 0.18],
    );
}
const foot = (p) => p.box(-W, W, 0, 0.42, 0, 0.06, 0x3a3846, OWN, 0, "lr");

// --------------------------------------------------------------- the shader
const shared = {
  // Where the parts stand: x, z of the middle, and again for the set before it.
  // A sheet hides only where both sets cover it, so there is never a gap.
  spot: { value: new T.Vector4(1e6, 1e6, 1e6, 1e6) },
};
// For the painted sheets: gone wherever parts stand. `home` is the middle of the
// house a corner belongs to.
export function afar(material) {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (s) => {
    before?.(s);
    s.uniforms.partsAt = shared.spot;
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec2 home;\nuniform vec4 partsAt;",
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        if (max(distance(home, partsAt.xy), distance(home, partsAt.zw)) < ${NEAR.at.toFixed(1)})
          gl_Position = vec4(0.0, 0.0, 2.0, 1.0);`,
      );
  };
  return material;
}
const VERTEX = /* glsl */ `
  attribute vec2 kind;
  attribute vec4 room;
  attribute vec3 wallTint;
  attribute vec3 trimTint;
  attribute vec2 who; // a number to tell windows apart, and which shop
  varying vec2 vKind;
  varying vec4 vRoom;
  varying vec3 vIn;
  varying vec3 vWay;
  varying vec2 vWho;`;
const PLACE = /* glsl */ `
  vKind = kind;
  vWho = who;
  if (kind.x > 0.5 && kind.x < 1.5) vColor.rgb *= wallTint;
  else if (kind.x > 1.5 && kind.x < 2.5) vColor.rgb *= trimTint;
  {
    vec3 sx = instanceMatrix[0].xyz, sz = instanceMatrix[2].xyz;
    float wide = length(sx), tall = instanceMatrix[1].y;
    vRoom = room * vec4(wide, wide, tall, tall);
    vIn = position * vec3(wide, tall, 1.0);
    vec3 seen = (instanceMatrix * vec4(position, 1.0)).xyz - cameraPosition;
    vWay = vec3(dot(seen, sx / wide), seen.y, dot(seen, sz));
  }`;
const PIXEL = /* glsl */ `
  varying vec2 vKind;
  varying vec4 vRoom;
  varying vec3 vIn;
  varying vec3 vWay;
  varying vec2 vWho;
  uniform sampler2D goods;
  uniform vec3 above;
  uniform vec3 level;
  float pick(float n) { return fract(sin(vWho.x * 12.9898 + n * 78.233) * 43758.5453); }
  float inside(vec2 q, vec2 a, vec2 b) {
    vec2 s = step(a, q) * step(q, b);
    return s.x * s.y;
  }
  // What one sees through a pane: the ray goes on until it meets a wall of a
  // room that is not there.
  vec3 behind() {
    vec3 d = normalize(vWay), p = vIn;
    bool shop = vWho.y >= 0.0;
    float deep = shop ? 3.4 : 2.7;
    d += vec3(equal(d, vec3(0.0))) * 1e-4;
    vec3 far = vec3(d.x > 0.0 ? vRoom.y : vRoom.x, d.y > 0.0 ? vRoom.w : vRoom.z, p.z - deep),
      t3 = (far - p) / d;
    float t = min(t3.z, min(t3.x, t3.y));
    vec3 q = p + d * t;
    float back = (p.z - q.z) / deep,
      high = (q.y - vRoom.z) / (vRoom.w - vRoom.z),
      along = (q.x - vRoom.x) / (vRoom.y - vRoom.x),
      on = shop ? 1.0 : step(pick(1.0), 0.58);
    vec3 warm = mix(vec3(1.0, 0.78, 0.46), vec3(0.72, 0.9, 1.0), step(0.78, pick(2.0)));
    if (vKind.y > 0.5) {
      // Rooms of Neon Core: cyan, pink, violet, and now and then plain.
      float k = pick(2.0);
      warm = k < 0.34 ? vec3(0.3, 0.95, 1.1) : k < 0.62 ? vec3(1.1, 0.4, 0.8) : k < 0.84 ? vec3(0.66, 0.5, 1.2) : warm;
    }
    vec3
      paper = mix(vec3(0.86, 0.72, 0.6), vec3(0.58, 0.68, 0.74), pick(3.0)),
      c;
    if (t3.z <= t) {
      if (shop) {
        vec2 cell = vec2(mod(vWho.y, 8.0), floor(vWho.y / 8.0));
        c = texture2D(goods, vec2((cell.x + clamp(fract(along * 2.0), 0.01, 0.99)) / 8.0, 1.0 - (cell.y + 1.0 - clamp(high, 0.01, 0.99)) / 6.0)).rgb;
      } else {
        c = paper;
        float a = pick(4.0) * 0.5 + 0.12;
        c = mix(c, vec3(0.3, 0.2, 0.16), inside(vec2(along, high), vec2(a, 0.0), vec2(a + 0.24, 0.72)));
        c = mix(c, vec3(0.9, 0.42, 0.34), inside(vec2(along, high), vec2(a + 0.34, 0.42), vec2(a + 0.5, 0.66)));
      }
    } else if (t3.y < t3.x) {
      c = d.y > 0.0 ? vec3(0.95, 0.92, 0.86) : vec3(0.5, 0.36, 0.26);
      // A lamp on the ceiling.
      if (d.y > 0.0) c += 2.2 * inside(vec2(along, back), vec2(0.36, 0.3), vec2(0.64, 0.62));
    } else c = shop ? mix(paper, warm, 0.4) : paper * 0.9;
    c *= (0.5 + 0.5 * high) * (1.0 - 0.34 * back);
    // Something in the middle of the room: a table, a shelf or somebody.
    float m = (-1.15 - p.z + vIn.z) / d.z;
    if (m > 0.0 && m < t) {
      vec2 h = p.xy + d.xy * m;
      float a = mix(vRoom.x, vRoom.y, 0.25 + 0.5 * pick(5.0)), floorY = vRoom.z;
      if (shop) {
        float low = step(h.y, floorY + 0.95) * step(0.06, fract(h.x * 0.55 + 0.03)) * step(1.5, abs(h.x));
        c = mix(c, warm * 0.42, low);
      } else if (pick(6.0) < 0.3) {
        float body = step(length((h - vec2(a, floorY + 1.62)) / vec2(0.15, 0.19)), 1.0) +
          step(length((h - vec2(a, floorY + 0.8)) / vec2(0.3, 0.72)), 1.0);
        c = mix(c, vec3(0.13, 0.08, 0.12), min(1.0, body));
      } else c = mix(c, vec3(0.28, 0.19, 0.15), step(h.y, floorY + 0.75) * step(abs(h.x - a), 0.55));
    }
    // Curtains hang right behind the pane.
    float pull = shop ? 0.0 : step(0.45, pick(7.0)) * (0.16 + 0.3 * pick(8.0)),
      w = (p.x - vRoom.x) / (vRoom.y - vRoom.x);
    if (w < pull || w > 1.0 - pull * 0.7)
      c = mix(vec3(0.9, 0.8, 0.66), vec3(0.72, 0.36, 0.34), step(0.6, pick(9.0))) * (0.62 + 0.2 * sin(p.x * 34.0));
    c *= mix(vec3(0.05, 0.07, 0.14), warm * 1.18, on);
    // The street in the glass.
    float face = clamp(-d.z, 0.0, 1.0), sky = smoothstep(-0.25, 0.7, d.y);
    vec3 seen = mix(level, above, sky);
    c = mix(c, seen, 0.07 + 0.55 * pow(1.0 - face, 3.0));
    float sheen = fract((p.x * 0.8 + p.y * 0.55 + d.x * 1.6 + vWho.x) * 0.5);
    return c + (0.05 + 0.07 * (1.0 - on)) * smoothstep(0.0, 0.03, sheen) * smoothstep(0.3, 0.27, sheen);
  }`;

// ------------------------------------------------------------- the houses
const shapes = {};
export class Facades {
  constructor() {
    this.sets = {}; // by part: rows of numbers, and which wall has which of them
    this.walls = [];
  }
  // All that follows is on this side of a house whose middle is `home`.
  wall(f, home) {
    this.f = f;
    this.side = { x: f[0], z: f[1], ox: f[4], oz: f[5], home };
    this.walls.push(this.side);
  }
  // A part with its middle `u` along the wall and its foot at `y`, `w` by `h`.
  add(part, u, y, w, h, wall, trim, seed = 0, shop = -1, out = 0) {
    const [x, z, dx, dz, ox, oz] = this.f,
      s = (this.sets[part] ??= { rows: [], tint: [], who: [], runs: [] }),
      [nw, nh] =
        part === "shop"
          ? [FRONT, GROUND]
          : part === "back" || part === "roller" || part === "vents"
            ? [BAY, GROUND]
            : part === "cornice" || part === "band"
              ? [1, 1]
              : part === "corner" || part === "end"
                ? [1, 1]
                : [BAY, STOREY],
      sx = w / nw,
      sy = h / nh,
      n = s.who.length / 2;
    s.rows.push(
      sx * oz,
      0,
      -sx * ox,
      0,
      0,
      sy,
      0,
      0,
      ox,
      0,
      oz,
      0,
      x + dx * u + ox * out,
      y,
      z + dz * u + oz * out,
      1,
    );
    const a = new T.Color(wall),
      b = new T.Color(trim);
    s.tint.push(a.r, a.g, a.b, b.r, b.g, b.b);
    s.who.push((seed % 97) + 0.37, shop);
    const last = s.runs.at(-1);
    if (last?.side === this.side) last.n++;
    else s.runs.push({ side: this.side, from: n, n: 1 });
  }
  // `goods`: pictures of what the shops have on their back walls, 8 by 6.
  mesh(scene, goods, sky, level) {
    const skin = sheer(new T.MeshLambertMaterial({ vertexColors: true })),
      thin = skin.onBeforeCompile;
    skin.onBeforeCompile = (s) => {
      thin(s);
      s.uniforms.goods = { value: goods };
      s.uniforms.above = { value: new T.Color(sky) };
      s.uniforms.level = { value: new T.Color(level) };
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>" + VERTEX)
        .replace("#include <color_vertex>", "#include <color_vertex>" + PLACE);
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>" + PIXEL)
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          vec3 shine = vec3(0.0);
          if (vKind.x > 2.5 && vKind.x < 3.5) {
            shine = behind();
            diffuseColor.rgb = vec3(0.0);
          } else {
            float glow = vKind.y * (vKind.x > 3.5 ? mix(0.16, 1.0, step(pick(1.0), 0.72)) : 1.0);
            shine = diffuseColor.rgb * glow;
            diffuseColor.rgb *= 1.0 - vKind.y;
          }`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\ntotalEmissiveRadiance += shine;",
        );
    };
    const all = [],
      homes = [...new Set(this.walls.map((w) => w.home))],
      // Which houses can have their parts out at the same time.
      about = new Map(
        homes.map((a) => [
          a,
          homes.filter((b) => hypot(a[0] - b[0], a[1] - b[1]) < NEAR.at * 1.35),
        ]),
      );
    for (const part in this.sets) {
      const s = this.sets[part];
      if (!shapes[part]) {
        const p = new Part();
        PARTS[part](p);
        shapes[part] = p.geometry();
      }
      const g = shapes[part].clone(),
        rows = new Float32Array(s.rows),
        tint = new Float32Array(s.tint),
        who = new Float32Array(s.who),
        runs = new Map(); // by house
      for (const r of s.runs) {
        const { home } = r.side;
        if (!runs.has(home)) runs.set(home, []);
        runs.get(home).push(r);
      }
      // Room for the fullest place there is.
      const many = new Map();
      for (const [home, all] of runs)
        many.set(
          home,
          all.reduce((n, r) => n + r.n, 0),
        );
      let most = 1;
      for (const home of runs.keys())
        most = max(
          most,
          about.get(home).reduce((n, b) => n + (many.get(b) || 0), 0),
        );
      const mesh = new T.InstancedMesh(g, skin, most),
        both = new T.InstancedInterleavedBuffer(new Float32Array(most * 6), 6),
        name = new T.InstancedBufferAttribute(new Float32Array(most * 2), 2);
      both.setUsage(T.DynamicDrawUsage);
      name.setUsage(T.DynamicDrawUsage);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      g.setAttribute("wallTint", new T.InterleavedBufferAttribute(both, 3, 0));
      g.setAttribute("trimTint", new T.InterleavedBufferAttribute(both, 3, 3));
      g.setAttribute("who", name);
      mesh.frustumCulled = false;
      mesh.count = 0;
      scene.add(mesh);
      all.push({ runs, rows, tint, who, mesh, both, name, most });
    }
    this.sets = {};
    this.walls = [];
    about.clear();
    let close = []; // the houses round the place the parts are for
    const fill = (q, x, z) => {
      let n = 0;
      const M = q.mesh.instanceMatrix.array;
      for (const home of close)
        for (const { side, from, n: k } of q.runs.get(home) || []) {
          // The back of a house, until one gets round it.
          if ((x - side.x) * side.ox + (z - side.z) * side.oz < -NEAR.step - 9)
            continue;
          const m = min(k, q.most - n);
          M.set(q.rows.subarray(from * 16, (from + m) * 16), n * 16);
          q.both.array.set(q.tint.subarray(from * 6, (from + m) * 6), n * 6);
          q.name.array.set(q.who.subarray(from * 2, (from + m) * 2), n * 2);
          n += m;
        }
      q.mesh.count = n;
      q.mesh.visible = n > 0;
      for (const [b, size] of [
        [q.mesh.instanceMatrix, 16],
        [q.both, 6],
        [q.name, 2],
      ]) {
        b.clearUpdateRanges();
        b.addUpdateRange(0, n * size);
        b.needsUpdate = true;
      }
    };
    const at = shared.spot.value.set(1e6, 1e6, 1e6, 1e6);
    let due = all.length;
    // With the place of the lens, in every picture. A few parts at a time, so
    // that no picture waits for it.
    return (eye) => {
      if (due >= all.length) {
        if (
          at.x === at.z &&
          at.y === at.w &&
          hypot(eye.x - at.x, eye.z - at.y) < NEAR.step
        )
          return;
        const jump = hypot(eye.x - at.x, eye.z - at.y) > 40;
        at.set(eye.x, eye.z, jump ? eye.x : at.x, jump ? eye.z : at.y);
        due = 0;
        close = homes.filter((h) => hypot(h[0] - at.x, h[1] - at.y) < NEAR.at);
        if (jump) {
          for (const q of all) fill(q, at.x, at.y);
          due = all.length;
          return;
        }
      }
      for (let i = 0; i < ceil(all.length / 8) && due < all.length; i++)
        fill(all[due++], at.x, at.y);
      if (due >= all.length) at.set(at.x, at.y, at.x, at.y);
    };
  }
}
