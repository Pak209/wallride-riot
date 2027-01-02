// Whose ground it is: the banners of the crews on the walls of their wards. Once
// a crew is beaten its banners hang torn, with a stroke of paint across.
import * as T from "three";
import { paint, FONT } from "./paint.js";
import { CREW_LIST } from "../story/crews.js";
import { BUILDINGS, WARDS } from "../maps/town.js";
import { collide } from "../core/world.js";
const { min, max, hypot, abs } = Math;

const WIDE = 2.5,
  TALL = 4.4,
  MOST = 7, // in a ward
  APART = 13; // metres from one to the next
const FACES = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
];
// Walls that can be seen from a street: { x, y, z, nx, nz, crew, ward }.
export function hangings() {
  const out = [];
  for (const [n, crew] of CREW_LIST.entries())
    for (const id of crew.wards) {
      const [x0, x1, z0, z1] = WARDS.find((w) => w.id === id).at,
        mine = [];
      for (const [a, b, c, d, top] of BUILDINGS) {
        const x = (a + b) / 2,
          z = (c + d) / 2;
        if (x < x0 || x > x1 || z < z0 || z > z1 || top < 7.4) continue;
        for (const [nx, nz] of FACES) {
          const w = nx ? d - c : b - a,
            px = nx ? (nx > 0 ? b : a) : x + (w > 9 ? w * 0.24 : 0),
            pz = nz ? (nz > 0 ? d : c) : z + (w > 9 ? w * 0.24 : 0),
            // Above the shop fronts, and not too high to be read.
            y = min(top - 0.5, 10.4) - TALL / 2;
          if (w < 4.5 || y - TALL / 2 < 2.6) continue;
          const open = [1.2, 4, 8].every(
            (r) => !collide({ x: px + nx * r, y, z: pz + nz * r }, 0.5).hit,
          );
          if (open) mine.push({ x: px, y, z: pz, nx, nz, crew: n, ward: id });
        }
      }
      // Those nearest to the middle of the old town are passed most.
      mine.sort((p, q) => hypot(p.x, p.z) - hypot(q.x, q.z));
      const took = [];
      for (const q of mine)
        if (
          took.length < MOST &&
          took.every((o) => hypot(o.x - q.x, o.z - q.z) > APART)
        )
          took.push(q);
      out.push(...took);
    }
  return out;
}
// Eight banners in a row, and below them the same eight after the fight. The ninth
// is the player's own.
const sheet = () =>
  paint(
    2304,
    900,
    (g) => {
      CREW_LIST.forEach((crew, i) => {
        for (const row of [0, 1]) {
          g.save();
          g.translate(i * 256, row * 450);
          g.beginPath();
          g.rect(0, 0, 256, 450);
          g.clip();
          g.fillStyle = "#12162a";
          g.fillRect(0, 0, 256, 450);
          g.fillStyle = crew.color;
          g.fillRect(0, 0, 256, 26);
          g.fillRect(0, 340, 256, 110);
          g.fillRect(0, 0, 9, 450);
          g.fillRect(247, 0, 9, 450);
          g.save();
          g.translate(33, 92);
          g.scale(1.9, 1.9);
          g.fill(new Path2D(crew.mark), "evenodd");
          g.restore();
          g.fillStyle = "#12162a";
          g.textAlign = "center";
          g.textBaseline = "middle";
          const [one, two] = crew.name.toUpperCase().split(" ");
          g.font = "italic 50px " + FONT;
          g.fillText(one, 128, two ? 372 : 395, 232);
          if (two) g.fillText(two, 128, 420, 232);
          if (row) {
            g.globalAlpha = 0.55;
            g.fillStyle = "#0b0e1c";
            g.fillRect(0, 0, 256, 450);
            g.globalAlpha = 1;
            g.strokeStyle = "#ffc029";
            g.lineWidth = 30;
            g.lineCap = "round";
            g.beginPath();
            g.moveTo(40, 110);
            g.lineTo(216, 300);
            g.moveTo(216, 104);
            g.lineTo(44, 306);
            g.stroke();
          }
          g.restore();
        }
      });
    },
    false,
  );
export class Turf {
  constructor(scene, solid) {
    this.all = hangings();
    const n = this.all.length,
      place = new Float32Array(n * 12),
      normal = new Float32Array(n * 12),
      index = [];
    this.uv = new T.BufferAttribute(new Float32Array(n * 8), 2);
    this.all.forEach((q, i) => {
      // To the right of whoever looks at the wall.
      const rx = q.nz,
        rz = -q.nx,
        off = 0.16;
      for (let k = 0; k < 4; k++) {
        const u = (k & 1 ? 0.5 : -0.5) * WIDE,
          v = (k & 2 ? 0.5 : -0.5) * TALL,
          at = i * 12 + k * 3;
        place[at] = q.x + q.nx * off + rx * u;
        place[at + 1] = q.y + v;
        place[at + 2] = q.z + q.nz * off + rz * u;
        normal[at] = q.nx;
        normal[at + 2] = q.nz;
      }
      const o = i * 4;
      index.push(o, o + 1, o + 3, o, o + 3, o + 2);
      solid.add(
        0x1a1f34,
        q.x + q.nx * 0.14,
        q.y + TALL / 2 + 0.06,
        q.z + q.nz * 0.14,
        abs(rx) * (WIDE + 0.5) + 0.14,
        0.14,
        abs(rz) * (WIDE + 0.5) + 0.14,
      );
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(place, 3));
    g.setAttribute("normal", new T.BufferAttribute(normal, 3));
    g.setAttribute("uv", this.uv);
    g.setIndex(index);
    this.mesh = new T.Mesh(
      g,
      new T.MeshBasicMaterial({ map: sheet(), side: T.DoubleSide }),
    );
    scene.add(this.mesh);
    this.was = null;
    this.show([]);
  }
  // Paints the player's emblem.
  own({ mark, ink, frame, rim }) {
    const t = this.mesh.material.map,
      g = t.image.getContext("2d"),
      sign = (d, color, size) => {
        g.save();
        g.translate(128 - size * 50, 190 - size * 50);
        g.scale(size, size);
        g.fillStyle = color;
        g.fill(new Path2D(d), "evenodd");
        g.restore();
      };
    g.save();
    g.translate(2048, 0);
    g.fillStyle = "#12162a";
    g.fillRect(0, 0, 256, 900);
    g.fillStyle = ink;
    g.fillRect(0, 0, 256, 26);
    g.fillRect(0, 372, 256, 78);
    g.fillRect(0, 0, 9, 450);
    g.fillRect(247, 0, 9, 450);
    if (frame) sign(frame, rim, 2.15);
    sign(mark, ink, frame ? 1.25 : 2);
    g.restore();
    t.needsUpdate = true;
  }
  // `beaten`: ids of the crews that are. `mine`: wards under the player's emblem.
  show(beaten, mine = [], emblem = null) {
    const now = [beaten, mine, mine.length && Object.values(emblem)].join("|");
    if (now === this.was) return;
    this.was = now;
    if (mine.length) this.own(emblem);
    this.all.forEach((q, i) => {
      const yours = mine.includes(q.ward),
        down = !yours && beaten.includes(CREW_LIST[q.crew].id);
      for (let k = 0; k < 4; k++)
        this.uv.setXY(
          i * 4 + k,
          ((yours ? 8 : q.crew) + (k & 1 ? 0.996 : 0.004)) / 9,
          (down ? 0 : 0.5) + (k & 2 ? 0.499 : 0.001),
        );
    });
    this.uv.needsUpdate = true;
  }
}
