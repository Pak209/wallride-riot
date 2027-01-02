// The radar in the corner while in town, turned the way one looks, and the
// whole map of the ward when it is opened (`wide`). It reads the town's script
// and draws on a canvas of its own.
import { BUILDINGS, TOWERS, VENUES, WARDS, DISTRICTS } from "../maps/town.js";
import { LOOP_AT, HALF as DECK } from "../maps/skyloop.js";
import { boxes, wedges, LIMIT, map, tags } from "../core/world.js";
import { drawSpot, colorOf } from "./spots.js";
import { RADAR } from "../core/config.js";
import { holderOf } from "../story/crews.js";
const { min, max, hypot, sin, cos, round, abs, PI } = Math;
const SIZE = 1024,
  TOWN = 360; // metres from the middle of the city to the edge of the plan
let HALF = TOWN; // the same of the plan that is drawn just now
// North (+z) is up; +x is then on the left, as it is for whoever looks north.
const px = (x) => ((HALF - x) / (2 * HALF)) * SIZE,
  pz = (z) => ((HALF - z) / (2 * HALF)) * SIZE;
// The ground of each old ward, and its middle.
const GROUND = {
  silk: ["#4a4040", 91, 118],
  park: ["#2c6244", 0, 101],
  candy: ["#5e4642", -91, 118],
  stadium: ["#4a6284", -91, -31],
  neon: ["#2a2266", -91, -91],
  yards: ["#4c4e52", 32, -99],
  docks: ["#5a3f34", 91, -99],
  canal: ["#5e4a3e", 91, 36],
};
function plan() {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const g = c.getContext("2d"),
    box = (color, x0, x1, z0, z1) => {
      g.fillStyle = color;
      g.fillRect(px(x1), pz(z1), px(x0) - px(x1), pz(z0) - pz(z1));
    };
  box("#232c48", -HALF, HALF, -HALF, HALF);
  for (const d of DISTRICTS) box(d.ground, ...d.at);
  box("#2b3654", -130, 130, -130, 130);
  for (const { id } of WARDS) {
    if (!GROUND[id]) continue;
    const [color, x, z] = GROUND[id],
      wide = abs(x) < 61 ? 51 : 30,
      deep = abs(z) < 61 ? 51 : 30,
      cx = abs(x) < 61 ? 0 : 91 * Math.sign(x),
      cz = abs(z) < 61 ? 0 : 91 * Math.sign(z);
    box(color, cx - wide, cx + wide, cz - deep, cz + deep);
  }
  const s = SIZE / (2 * HALF);
  g.fillStyle = "#3f8fb4";
  g.beginPath();
  g.ellipse(px(31), pz(91), 14 * s, 12.4 * s, 0, 0, 7);
  g.fill();
  box("#3f8fb4", 61, 121, 28, 34);
  g.fillStyle = "#f09abc";
  g.beginPath();
  g.arc(px(-34), pz(90), 7 * s, 0, 7);
  g.fill();
  // The avenues, out to the gates.
  box("#2b3654", -9, 9, -350, 350);
  box("#2b3654", -350, 350, -9, 9);
  // The four quarters between the avenues, and the streets left between them.
  for (const x of [-49.5, 10])
    for (const z of [-49.5, 10]) box("#1a2238", x, x + 39.5, z, z + 39.5);
  box("#6b5a78", -47, -23, 24, 47); // the shrine's terrace
  box("#b8485a", -40, -26, 36, 45.5);
  box("#b8485a", -20, -11, 33.5, 42.5); // the pagoda
  // Ramps, decks and other large things of the new districts.
  const outer = (b) => max(abs(b.x), abs(b.z)) > 146 && b.hx * b.hz > 6;
  for (const b of [...boxes, ...wedges])
    if (outer(b))
      box("#ffffff24", b.x - b.hx, b.x + b.hx, b.z - b.hz, b.z + b.hz);
  for (const [x0, x1, z0, z1] of [...BUILDINGS, ...TOWERS])
    box("#54648c", x0, x1, z0, z1);
  for (const id in VENUES) {
    const [x0, x1, z0, z1] = VENUES[id];
    box("#101726", x0 - 1, x1 + 1, z0 - 1, z1 + 1);
    box(colorOf({ act: "arena", id }), x0, x1, z0, z1);
  }
  box("#8792b4", -51.5, 51.5, -31, -26); // the railway
  for (const e of [-1, 1]) {
    const [a, b] = [e * LOOP_AT - DECK, e * LOOP_AT + DECK],
      L = LOOP_AT + DECK;
    box("#a9b4dc", -L, L, a, b);
    box("#a9b4dc", a, b, -L, L);
  }
  return c;
}
// An arena from above: whatever stands on its floor.
function arena() {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE / 2;
  const g = c.getContext("2d"),
    box = (color, b) => {
      g.fillStyle = color;
      g.fillRect(
        px(b.x + b.hx) / 2,
        pz(b.z + b.hz) / 2,
        (b.hx / HALF) * (SIZE / 2),
        (b.hz / HALF) * (SIZE / 2),
      );
    };
  g.fillStyle = "#2a3a70";
  g.fillRect(0, 0, SIZE, SIZE);
  for (const w of wedges) box("#3f57a0", w);
  for (const b of [...boxes].sort((a, b) => a.top - b.top))
    if (!b.base || b.base < 7) box(b.top < 3 ? "#18224a" : "#0d1430", b);
  g.strokeStyle = "#19e3f2";
  g.lineWidth = 3;
  g.strokeRect(1, 1, SIZE / 2 - 2, SIZE / 2 - 2);
  return c;
}
export class Radar {
  constructor(canvas) {
    this.el = canvas;
    this.g = canvas.getContext("2d");
    this.wide = false;
    this.big = null; // how it was last laid out
    this.side = 0;
  }
  // `match`: with no town, show the arena and who skates in it.
  draw(town, p, yaw, team, match = false) {
    const el = this.el;
    if (el.hidden !== !(town || match)) el.hidden = !(town || match);
    if (!town && !match) return void (this.big = null);
    HALF = town ? TOWN : LIMIT;
    if (this.big !== this.wide || el.clientWidth !== this.side) {
      this.big = this.wide;
      el.classList.toggle("wide", this.wide);
      this.side = el.clientWidth;
      el.width = el.height = round(this.side * min(2, devicePixelRatio || 1));
    }
    const at_ = town ? "town" : map.id;
    if (this.of !== at_) {
      this.of = at_;
      if (town) this.plan ||= plan();
      this.base = town ? this.plan : arena();
    }
    const g = this.g,
      W = el.width,
      R = W / 2,
      wide = this.wide,
      one = wide ? W / (2 * HALF) : R / (town ? RADAR.reach : RADAR.match), // pixels a metre
      turn = wide ? 0 : yaw,
      s = sin(turn),
      c = cos(turn),
      ox = wide ? 0 : p.x,
      oz = wide ? 0 : p.z,
      // From metres to pixels from the middle.
      at = (x, z) => {
        const u = (ox - x) * one,
          v = (oz - z) * one;
        return [u * c - v * s, u * s + v * c];
      };
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, W);
    g.translate(R, R);
    g.save();
    g.beginPath();
    wide ? g.rect(-R, -R, W, W) : g.arc(0, 0, R * 0.96, 0, 7);
    g.fillStyle = "#101726";
    g.fill();
    g.clip();
    g.globalAlpha = wide ? 0.96 : 0.86;
    g.rotate(turn);
    this.one = one;
    const k = (2 * HALF * one) / SIZE;
    g.drawImage(
      this.base,
      -px(ox) * k,
      -pz(oz) * k,
      2 * HALF * one,
      2 * HALF * one,
    );
    g.restore();
    const r = max(7, W * (wide ? 0.0155 : 0.046)),
      rim = R * 0.96 - r;
    for (const a of team) {
      if (a === p || (!town && !a.hp)) continue;
      const [x, y] = at(a.x, a.z);
      if (!wide && hypot(x, y) > rim) continue;
      g.beginPath();
      g.arc(x, y, r * 0.55, 0, 7);
      g.globalAlpha = a.faint ? 0.45 : 1;
      g.fillStyle = town
        ? "#" + a.c.toString(16).padStart(6, "0")
        : a.side && a.side === p.side
          ? "#6fe01c"
          : "#ff3b6c";
      g.fill();
      g.globalAlpha = 1;
    }
    // What is out of reach stays off the radar, but gates and the next
    // chapter show the way to them from its rim. The chapter goes on top.
    this.names = [];
    if (wide && town)
      for (const w of WARDS) {
        const k = holderOf(w.id);
        if (!k) continue;
        // Whose ground it is: in their colour until they are beaten.
        const [x0, x1, z0, z1] = w.at,
          [u0, v0] = at(x1, z1),
          [u1, v1] = at(x0, z0),
          yours = town.mine.includes(w.id),
          beaten = !yours && town.beaten.includes(k.id),
          size = min(u1 - u0, v1 - v0, r * 9) * 0.62;
        g.fillStyle = yours ? town.emblem.ink : k.color;
        g.globalAlpha = beaten ? 0 : 0.2;
        g.fillRect(u0, v0, u1 - u0, v1 - v0);
        g.globalAlpha = beaten ? 0.14 : 0.5;
        g.save();
        g.translate((u0 + u1 - size) / 2, (v0 + v1 - size) / 2);
        g.scale(size / 100, size / 100);
        g.fill(
          yours
            ? new Path2D(town.emblem.mark)
            : (k.path ||= new Path2D(k.mark)),
          "evenodd",
        );
        g.restore();
        g.globalAlpha = 1;
      }
    if (wide)
      for (const d of DISTRICTS) {
        const [x0, x1, z0, z1] = d.at,
          [u, v] = at((x0 + x1) / 2, (z0 + z1) / 2);
        g.font = "italic " + round(r * 2) + "px race, sans-serif";
        g.textAlign = "center";
        g.lineWidth = r * 0.6;
        g.lineJoin = "round";
        g.strokeStyle = "#101726";
        g.fillStyle = "#fff1cf";
        const t = d.name.replace(/^the /, "").toUpperCase();
        g.strokeText(t, u, v);
        g.fillText(t, u, v);
        this.names.push({ x: u, v, w: g.measureText(t).width / 2 });
      }
    if (!town) for (const t of tags) this.tag(g, at(t.x, t.z), r, rim);
    for (const q of town?.places || [])
      this.spot(g, q, at(q.x, q.z), r, rim, wide);
    const m = town?.spot;
    if (m && !town.places.some((q) => q.x === m.x && q.z === m.z)) {
      const [x, y] = at(m.x, m.z),
        f = wide ? 1 : min(1, rim / (hypot(x, y) || 1));
      g.fillStyle = "#ffc029";
      g.strokeStyle = "#101726";
      g.lineWidth = r * 0.3;
      g.save();
      g.translate(x * f, y * f);
      g.rotate(PI / 4);
      g.strokeRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2);
      g.fillRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2);
      g.restore();
    }
    // The player: an arrow the way they face.
    const [x, y] = at(p.x, p.z);
    g.save();
    g.translate(x, y);
    g.rotate(turn - p.yaw);
    g.scale(r, r);
    g.beginPath();
    g.moveTo(0, -1.15);
    g.lineTo(0.85, 0.95);
    g.lineTo(0, 0.45);
    g.lineTo(-0.85, 0.95);
    g.closePath();
    g.lineWidth = 0.35;
    g.strokeStyle = "#101726";
    g.stroke();
    g.fillStyle = "#fff";
    g.fill();
    g.restore();
    g.lineWidth = max(2, W * 0.011);
    g.strokeStyle = "#a9c4ff";
    g.beginPath();
    wide ? g.rect(-R, -R, W, W) : g.arc(0, 0, R * 0.96, 0, 7);
    g.stroke();
  }
  tag(g, [x, y], r, rim) {
    if (hypot(x, y) > rim) return;
    g.strokeStyle = "#19e3f2";
    g.lineWidth = r * 0.28;
    g.beginPath();
    g.moveTo(x, y - r * 0.8);
    g.lineTo(x + r * 0.7, y);
    g.lineTo(x, y + r * 0.8);
    g.lineTo(x - r * 0.7, y);
    g.closePath();
    g.stroke();
  }
  spot(g, q, [x, y], r, rim, wide) {
    const far = hypot(x, y);
    if (!wide && q.act === "vend") return;
    if (!wide && far > rim) {
      if (
        q.act !== "chapter" &&
        (q.act !== "arena" || far > RADAR.call * this.one)
      )
        return;
      ((x *= rim / far), (y *= rim / far));
    }
    drawSpot(g, q, x, y, q.act === "vend" ? r * 0.65 : r);
    // Only what stands apart has room for its name.
    if (!wide || (q.act !== "chapter" && q.act !== "arena")) return;
    // Names below their signs, kept on the map at its edges.
    g.font = "italic " + round(r * 1.25) + "px race, sans-serif";
    g.textAlign = "center";
    g.lineWidth = r * 0.4;
    g.lineJoin = "round";
    g.strokeStyle = "#101726";
    g.fillStyle = "#fff1cf";
    const t = q.name.toUpperCase(),
      w = g.measureText(t).width / 2 + r,
      R = this.el.width / 2,
      tx = max(w - R, min(R - w, x)),
      // Below the sign (the chapter's above it, clear of its gate), or wherever no other name is in the way.
      ty = (
        q.act === "chapter"
          ? [-r * 1.5, -r * 2.9, r * 2.4]
          : [r * 2.4, -r * 1.5, r * 3.8, -r * 2.9]
      )
        .map((d) => min(y + d, R - r * 0.6))
        .find((v) =>
          this.names.every(
            (n) => abs(n.v - v) > r * 1.3 || abs(n.x - tx) > n.w + w,
          ),
        );
    if (ty === undefined) return;
    this.names.push({ x: tx, v: ty, w });
    g.strokeText(t, tx, ty);
    g.fillText(t, tx, ty);
  }
}
