// The camera of the lab: sheets of frames at true scale, and motion trails.
// One page may hold two of these, each with the code of its own checkout.
import * as T from "three";
import {
  Take,
  load,
  scene,
  World,
  ChaseCamera,
  NAMES,
  roster,
  anims,
  loot,
  note,
  boneList,
  SCENARIOS,
  record,
  wallFace,
} from "./engine.js";
import { STAGE } from "./stage.js";
import { massOf, supportOf } from "./body.js";
import { strip, pullAt, measureChain } from "./measure.js";
const { max, min, abs, floor, ceil, round, PI, sin, cos } = Math,
  V = new T.Vector3(),
  W = new T.Vector3();

const canvas = document.createElement("canvas"),
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
renderer.setPixelRatio(1);
renderer.setClearColor(0, 0);
scene.background = null;
scene.fog = null;
scene.add(new T.HemisphereLight(0xffffff, 0x9a9fb4, 2.3));
const sun = new T.DirectionalLight(0xfff4e6, 2.1);
sun.position.set(-3, 5, 2);
scene.add(sun);
// The stage: pale solids, and a metre grid for the game's camera.
const props = new T.Group(),
  floorGrid = new T.Group(),
  // Always able to blend: a shader that was made without does not learn it.
  pale = new T.MeshLambertMaterial({ color: 0x8b91a3, transparent: true });
scene.add(props, floorGrid);
{
  const line = new T.LineBasicMaterial({ color: 0x5c6274 });
  World.useMap("lab");
  const put = (g) => {
    props.add(new T.Mesh(g, pale));
    props.add(new T.LineSegments(new T.EdgesGeometry(g), line));
  };
  for (const b of World.boxes)
    put(
      new T.BoxGeometry(b.hx * 2, b.top - b.base, b.hz * 2).translate(
        b.x,
        (b.top + b.base) / 2,
        b.z,
      ),
    );
  for (const w of World.wedges) {
    const g = new T.BoxGeometry(w.hx * 2, w.top, w.hz * 2).translate(
        w.x,
        w.top / 2,
        w.z,
      ),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++)
      if (p.getY(i) > 0) p.setY(i, World.wedgeTop(w, p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    put(g);
  }
  for (const r of World.rails) {
    const g = new T.CylinderGeometry(0.04, 0.04, r.len, 8)
      .rotateX(PI / 2)
      .translate(r.ax, r.ay - 0.04, (r.az + r.bz) / 2);
    put(g);
  }
  const pts = [],
    fine = [];
  for (let i = -70; i <= 70; i++)
    pts.push(i, 0, -70, i, 0, 70, -70, 0, i, 70, 0, i);
  const grid = (p, c) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    return new T.LineSegments(g, new T.LineBasicMaterial({ color: c }));
  };
  floorGrid.add(grid(pts, 0x767d90));
  const plane = new T.Mesh(
    new T.PlaneGeometry(140, 140).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ color: 0xb9bdca }),
  );
  plane.position.y = -0.01;
  floorGrid.add(plane);
}

// Only what is within 4 m of the skater, in depth, is in these pictures.
const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 26, 34),
  lens = new T.PerspectiveCamera(68, 1, 0.1, 200),
  chase = new ChaseCamera(lens);
// Which way each view looks, as an angle round the skater from ahead of them.
const VIEWS = {
  side: { turn: -PI / 2 }, // their right side: they go to the right
  left: { turn: PI / 2 },
  front: { turn: 0 },
  back: { turn: PI },
  quarter: { turn: -PI / 4 },
  top: { top: true },
  game: { game: true },
};
const PARTS = {
  right: (b) => b.sides[0].hand,
  left: (b) => b.sides[1].hand,
  feet: null,
  chest: (b) => b.spine[b.spine.length - 1],
  hips: (b) => b.hips,
  head: (b) => b.head,
  ...Object.fromEntries(
    ["Right", "Left"].flatMap((k, i) =>
      ["shoulder", "elbow", "knee", "foot"].map((n) => [
        n + k,
        (b) => b.sides[i][n === "shoulder" ? "arm" : n],
      ]),
    ),
  ),
};

const INK = "#1b1d2a",
  RED = "#d7263d",
  BLUE = "#1c5fd4";
// A sheet is one canvas. Cells are drawn into it as the take plays.
class Sheet {
  constructor(w, h) {
    this.c = document.createElement("canvas");
    this.c.width = w;
    this.c.height = h;
    this.g = this.c.getContext("2d");
    this.g.fillStyle = "#e9ebf1";
    this.g.fillRect(0, 0, w, h);
  }
  url(type = "image/jpeg", q = 0.9) {
    return this.c.toDataURL(type, q);
  }
}
// Draws one frame of a take from one side into a cell of a sheet.
// `o`: view, scale (pixels to the metre), look, marks, bones.
const covered = (a, cam) => {
  const d = Math.hypot(cam.position.x - a.rx, cam.position.z - a.rz),
    x = (cam.position.x - a.rx) / d,
    z = (cam.position.z - a.rz) / d;
  for (let k = 0.3; k < 6; k += 0.2)
    if (World.groundAt(a.rx + x * k, a.rz + z * k, 99) > a.ry + 0.3)
      return true;
  return false;
};
export class Eye {
  constructor(take, o) {
    this.take = take;
    this.o = o;
  }
  aim(view, look, w, h) {
    const t = this.take,
      a = t.team[t.sc.subject === "foe" ? 1 : 0],
      v = VIEWS[view],
      o = this.o,
      s = o.scale * (look === "body" ? 1 : o.zoom || 3),
      two = !t.alone && t.team[1].hp > 0 && look === "body" && !o.solo;
    let x = a.rx,
      z = a.rz,
      y = h / s / 2 - 0.28;
    const b = t.team[1 - t.team.indexOf(a)];
    if (two) {
      // Between the two, but never so far that the subject leaves the picture.
      const dx = (b.rx - a.rx) / 2,
        dz = (b.rz - a.rz) / 2,
        k = min(1, (w / s / 2 - 0.8) / (Math.hypot(dx, dz) || 1));
      x += dx * k;
      z += dz * k;
    }
    const feet = World.groundAt(a.rx, a.rz, a.ry + 0.3);
    if (feet > 0.5 && a.ry < feet + 1) y = max(y, feet + h / s / 2 - 0.28);
    // Up with a jump or a throw, but only as far as it takes to keep the body
    // in the picture.
    y = max(y, a.ry + 2.15 - h / s / 2);
    if (look !== "body") {
      const n = anims[a.id].bones;
      if (look === "feet") {
        n.sides[0].foot.getWorldPosition(V);
        n.sides[1].foot.getWorldPosition(W);
        V.add(W).multiplyScalar(0.5);
        V.y = max(V.y, a.ry + h / s / 2 - 0.12);
      } else if (PARTS[look]) PARTS[look](n).getWorldPosition(V);
      else
        throw new Error(
          "No part " +
            look +
            ". There are body, " +
            Object.keys(PARTS).join(", "),
        );
      x = V.x;
      y = V.y;
      z = V.z;
    }
    const axis =
      t.sc.view === "follow"
        ? Math.atan2(a.vx || sin(a.yaw), a.vz || cos(a.yaw))
        : (t.sc.axis ?? 0);
    if (v.top) {
      ortho.up.set(sin(axis - PI / 2), 0, cos(axis - PI / 2)).negate();
      ortho.position.set(x, y + 30, z);
      ortho.lookAt(x, y, z);
    } else {
      const k = axis + v.turn;
      ortho.up.set(0, 1, 0);
      ortho.position.set(x + sin(k) * 30, y, z + cos(k) * 30);
      ortho.lookAt(x, y, z);
    }
    ortho.left = -w / s / 2;
    ortho.right = w / s / 2;
    ortho.top = h / s / 2;
    ortho.bottom = -h / s / 2;
    ortho.updateProjectionMatrix();
    ortho.updateMatrixWorld();
    this.cam = ortho;
    this.s = s;
  }
  // To pixels inside a cell w by h.
  to(p, w, h) {
    V.set(p[0], p[1], p[2]).project(this.cam);
    return [((V.x + 1) / 2) * w, ((1 - V.y) / 2) * h];
  }
  draw(sheet, X, Y, w, h, view, look, text) {
    const g = sheet.g,
      t = this.take,
      a = t.team[t.sc.subject === "foe" ? 1 : 0],
      game = VIEWS[view].game,
      top = VIEWS[view].top;
    if (game) {
      // The middle of a 1600 by 900 screen, round the skater.
      const W1 = 1600,
        H1 = 900;
      lens.aspect = W1 / H1;
      lens.clearViewOffset();
      lens.updateMatrixWorld();
      V.set(a.rx, a.ry + 1, a.rz).project(lens);
      const cx = ((V.x + 1) / 2) * W1,
        cy = ((1 - V.y) / 2) * H1;
      lens.setViewOffset(W1, H1, cx - w / 2, cy - h / 2, w, h);
      this.cam = lens;
    } else this.aim(view, look, w, h);
    g.save();
    g.beginPath();
    g.rect(X, Y, w, h);
    g.clip();
    g.translate(X, Y);
    g.fillStyle = "#c9cdd8";
    g.fillRect(0, 0, w, h);
    const cam = this.cam;
    if (!game) this.grid(g, w, h, top);
    floorGrid.visible = !!game;
    props.visible = true;
    // A wall between the camera and the skater is looked through.
    const glass = !game && !top && covered(a, cam);
    pale.depthWrite = !glass;
    pale.opacity = glass ? 0.25 : 1;
    // From the front and the back the other one would only be in the way.
    const other = t.team[a === t.team[0] ? 1 : 0],
      hide = /front|back/.test(view) && !t.alone,
      held = loot.held[other.id].visible;
    if (hide) other.root.visible = loot.held[other.id].visible = false;
    renderer.setSize(w, h, false);
    renderer.render(scene, cam);
    g.drawImage(canvas, 0, 0);
    if (!game && !top) this.ground(g, w, h);
    if (!game) this.wall(g, a, w, h, top);
    // Somebody knocked out is gone after a while, and so are the marks.
    const seen = t.shown().filter((b) => !hide || b === a);
    if (this.o.marks !== false && !game)
      for (const b of seen) this.marks(g, b, w, h, top);
    if (this.o.bones) for (const b of seen) this.bones(g, b, w, h);
    // The next view of this frame wants both again. A weapon that was hidden
    // before stays hidden: the next frame decides anew.
    if (hide) {
      other.root.visible = t.shown().includes(other);
      loot.held[other.id].visible = held;
    }
    g.restore();
    g.fillStyle = INK;
    g.font = "12px ui-monospace, Menlo, monospace";
    text.forEach((l, i) => {
      g.fillStyle = l.includes("CONTACT") ? RED : INK;
      g.fillText(l, X + 3, Y + h + 13 + i * 14, w - 4);
    });
  }
  grid(g, w, h, top) {
    const cam = this.cam,
      right = new T.Vector3(1, 0, 0).applyQuaternion(cam.quaternion),
      up = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion),
      o = cam.position,
      s = this.s;
    const lines = (dir, at, vertical) => {
      // World lines at every half metre along whichever axis `dir` is nearest.
      const ax = abs(dir.x) > abs(dir.z) ? "x" : "z",
        flat = abs(dir.y) > 0.5 ? "y" : ax,
        k = dir[flat],
        half = (vertical ? w : h) / s / 2,
        c = o[flat];
      if (abs(k) < 0.7) return;
      for (
        let m = ceil((c - half * abs(k)) * 2);
        m <= (c + half * abs(k)) * 2;
        m++
      ) {
        const p = ((m / 2 - c) / k) * s;
        g.strokeStyle = m % 2 ? "#bcc1cf" : "#a7adbf";
        g.lineWidth = m % 2 ? 0.6 : 1;
        g.beginPath();
        if (vertical) (g.moveTo(w / 2 + p, 0), g.lineTo(w / 2 + p, h));
        else (g.moveTo(0, h / 2 - p), g.lineTo(w, h / 2 - p));
        g.stroke();
      }
    };
    lines(right, 0, true);
    lines(up, 0, false);
  }
  // The ground right under the skater, as a cut through it.
  ground(g, w, h) {
    const t = this.take,
      a = t.team[t.sc.subject === "foe" ? 1 : 0],
      cam = this.cam,
      right = V.set(1, 0, 0).applyQuaternion(cam.quaternion).clone();
    g.strokeStyle = INK;
    g.lineWidth = 1.2;
    g.beginPath();
    const n = 60,
      span = w / this.s;
    const mx = cam.position.x,
      mz = cam.position.z,
      depth = (a.rx - mx) * -right.z + (a.rz - mz) * right.x;
    for (let i = 0; i <= n; i++) {
      const u = (i / n - 0.5) * span,
        x = mx + right.x * u - right.z * depth,
        z = mz + right.z * u + right.x * depth,
        y = World.groundAt(x, z, a.ry + 0.4),
        p = this.to([x, y, z], w, h);
      i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]);
    }
    g.stroke();
  }
  // The face of the wall that is ridden, unless it is seen from the front.
  wall(g, a, w, h, top) {
    const face = wallFace(a);
    if (face == null) return;
    const look = V.set(0, 0, -1).applyQuaternion(this.cam.quaternion);
    if (!top && abs(look.x * a.wnx + look.z * a.wnz) > 0.5) return;
    const x = a.wnx * face + abs(a.wnz) * a.rx,
      z = a.wnz * face + abs(a.wnx) * a.rz,
      ends = [-4, 4].map((k) =>
        top ? [x + a.wnz * k, a.ry, z + a.wnx * k] : [x, a.ry + k, z],
      );
    g.strokeStyle = INK;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(...this.to(ends[0], w, h));
    g.lineTo(...this.to(ends[1], w, h));
    g.stroke();
  }
  // The centre of mass, the pull it feels, and what holds the body up.
  marks(g, a, w, h, top, f = note(this.take, a)) {
    const m = massOf(f, note.bones[a.id]),
      c = this.to(m, w, h);
    const s = supportOf(f);
    g.lineWidth = 3;
    g.strokeStyle = "#00a36c";
    for (const k of s) {
      const p = this.to(k.heel, w, h),
        q = this.to(k.toe, w, h);
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.lineTo(q[0], q[1]);
      g.stroke();
    }
    if (!top) {
      // Two ways to reckon a lean: the skates should stand within the fan.
      const base = World.groundAt(m[0], m[2], a.ry + 0.3),
        fan = this.pull(a.id).map((pull) => {
          const far = (m[1] - base) / max(0.3, -pull[1]);
          return this.to(
            [m[0] + pull[0] * far, m[1] + pull[1] * far, m[2] + pull[2] * far],
            w,
            h,
          );
        }),
        path = (q) => {
          g.beginPath();
          g.moveTo(c[0], c[1]);
          for (const [x, y] of q) g.lineTo(x, y);
        };
      g.fillStyle = "rgba(215, 38, 61, 0.13)";
      path(fan);
      g.fill();
      g.setLineDash([4, 3]);
      g.lineWidth = 1.4;
      g.strokeStyle = RED;
      for (const q of [fan[0], fan[fan.length - 1]]) {
        path([q]);
        g.stroke();
      }
      g.setLineDash([]);
    }
    const r = 5;
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(c[0], c[1], r, 0, 2 * PI);
    g.fill();
    g.fillStyle = INK;
    for (const k of [0, 1]) {
      g.beginPath();
      g.moveTo(c[0], c[1]);
      g.arc(c[0], c[1], r, k * PI, k * PI + PI / 2);
      g.fill();
    }
    g.lineWidth = 1.2;
    g.strokeStyle = INK;
    g.beginPath();
    g.arc(c[0], c[1], r, 0, 2 * PI);
    g.stroke();
  }
  bones(g, a, w, h) {
    const b = anims[a.id].bones,
      at = (o) => this.to(o.getWorldPosition(new T.Vector3()).toArray(), w, h),
      run = (list, c) => {
        g.strokeStyle = c;
        g.lineWidth = 2;
        g.beginPath();
        list
          .map(at)
          .forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.stroke();
      };
    run([b.hips, ...b.spine, b.head], INK);
    b.sides.forEach((l, i) => {
      run(
        [b.spine[b.spine.length - 1], l.arm, l.elbow, l.hand],
        i ? BLUE : RED,
      );
      run([b.hips, l.leg, l.knee, l.foot], i ? BLUE : RED);
    });
  }
}
// The first pass finds out when things happen; it draws nothing.
export function plan(name, who, opt) {
  const rec = record(name, who, opt),
    list = rec.frames.map((f) => {
      const a = f.team[0];
      return {
        t: f.t,
        still: f.still,
        id: a.move,
        phase: a.move ? (a.mt < a.w ? 0 : a.mt <= a.w + a.a ? 1 : 2) : -1,
        mode: a.mode,
      };
    }),
    strips = new Map(),
    // The pull that a skater feels at drawn frame i.
    pull = (id, i) => {
      let s = strips.get(id);
      if (!s) strips.set(id, (s = strip(rec, id)));
      let k = 0;
      while (k < s.f.length - 1 && s.f[k + 1].i <= i) k++;
      return s.f.length > 6 ? pullAt(s, k) : [[0, -1, 0]];
    };
  return {
    list,
    rec,
    pull,
    sc: SCENARIOS.find((s) => s.name === name),
    missed: rec.missed,
  };
}
// Which frames to show: the ones asked for, or a spread that never misses the
// last frame of the windup and the first of the contact.
export function choose({ list, sc }, o) {
  const near = (t) => {
    let k = 0;
    list.forEach((f, i) => {
      if (abs(f.t - t) < abs(list[k].t - t) - 1e-6) k = i;
    });
    return k;
  };
  if (o.times) return [...new Set(o.times.map(near))];
  let hit = -1,
    from = 0,
    to = list.length - 1;
  const n = o.n || 8;
  if (sc.strike) {
    const s0 = list.findIndex((f) => f.t >= -1e-6 && f.id === sc.strike);
    if (s0 >= 0) {
      hit = list.findIndex((f, i) => i >= s0 && f.id === sc.strike && f.phase);
      let end = hit;
      while (end < list.length - 1 && list[end + 1].id === sc.strike) end++;
      from = max(0, s0 - 1);
      to = min(list.length - 1, end + 14);
    }
  }
  if (sc.film && !(hit >= 0 && !sc.film)) {
    from = near(sc.film[0]);
    to = near(sc.film[1]);
  }
  if (o.from != null) from = near(o.from);
  if (o.to != null) to = near(o.to);
  const picks = new Set();
  if (o.every) for (let i = from; i <= to; i += o.every) picks.add(i);
  else if (hit > from && hit < to && !sc.film) {
    // Half before the contact, half after, closer together near it.
    const a = floor(n / 2) - 1,
      b = n - a - 2;
    for (let i = 0; i < a; i++)
      picks.add(round(from + ((hit - 1 - from) * i) / max(1, a)));
    picks.add(hit - 1);
    picks.add(hit);
    // Frames that stand still in a hit-stop are all alike.
    let go = hit;
    while (go < to && list[go + 1].still) go++;
    for (let i = 1; i <= b; i++)
      picks.add(round(go + (to - go) * (i / b) ** 1.5));
  } else
    for (let i = 0; i < n; i++)
      picks.add(round(from + ((to - from) * i) / (n - 1)));
  return [...picks].sort((p, q) => p - q);
}

const FONT = "ui-monospace, Menlo, monospace";
function heading(g, text) {
  g.fillStyle = INK;
  g.font = "bold 15px " + FONT;
  g.fillText(text, 6, 17);
}
// Whose picture it is, when two checkouts are on one sheet.
function tag(g, o, X, Y) {
  if (!o.tag) return;
  g.font = "bold 12px " + FONT;
  const w = g.measureText(o.tag).width + 10;
  g.fillStyle = o.half ? "#0b7a4b" : "#6b7080";
  g.fillRect(X, Y, w, 17);
  g.fillStyle = "#fff";
  g.fillText(o.tag, X + 5, Y + 13);
}
const against = (sc, name, who, o) =>
  name +
  "   " +
  NAMES[who] +
  (sc.foe ? " against " + NAMES[o.foe ?? (who + 1) % 4] : "") +
  "   " +
  o.hz +
  " Hz   grid 1 m";

// A film: rows of views, columns of times. Two checkouts share a sheet: the
// first call makes it, the second (`o.half` 1) fills the rows between.
let shared = null;
export const share = (s) => (shared = s);
export async function film(name, who, o) {
  await load([who, o.foe ?? (who + 1) % 4]);
  const p = plan(name, who, o),
    picks = choose(p, o),
    sc = p.sc,
    views = o.views || ["side", "front"],
    looks = o.looks || ["body"],
    two = !!sc.foe && !o.solo,
    scale = o.scale || 110,
    w = o.w || round(scale * (two ? 3.5 : 2.3)),
    h = o.h || round(scale * 2.55),
    foot = 32,
    of = o.of || 1,
    half = o.half || 0,
    rows = [];
  for (const l of looks) for (const v of views) rows.push([v, l]);
  // Wide sheets are shrunk by whoever looks at them, so wrap them.
  const most = max(1, floor(2000 / (w + 4))),
    cols = o.cols || ceil(picks.length / ceil(picks.length / most)),
    bands = ceil(picks.length / cols),
    tall = rows.length * of,
    sheet = half
      ? shared
      : new Sheet(cols * (w + 4) + 4, 24 + bands * tall * (h + foot + 4));
  if (!half)
    heading(
      sheet.g,
      against(sc, name, who, o) + (p.missed ? "   A WAIT TIMED OUT" : ""),
    );
  const take = new Take(name, who, o),
    eye = new Eye(take, { ...o, scale }),
    subject = take.team[sc.subject === "foe" ? 1 : 0],
    view = { x: 0, y: 0, used: false };
  chase.reset(o.axis ?? sc.axis ?? 0);
  let k = 0;
  for (let i = 0; i <= picks[picks.length - 1]; i++) {
    take.step();
    const a = take.team[0];
    chase.update(a, a.rx, a.ry, a.rz, take.dt, view, true);
    if (i !== picks[k]) continue;
    eye.pull = (id) => p.pull(id, i);
    const c = k % cols,
      band = floor(k / cols),
      t = p.list[i].t,
      high =
        subject.ry - World.groundAt(subject.rx, subject.rz, subject.ry + 0.3);
    rows.forEach(([v, l], r) => {
      const X = 4 + c * (w + 4),
        Y = 24 + (band * tall + r * of + half) * (h + foot + 4);
      eye.draw(sheet, X, Y, w, h, v, l, [
        (t < 0 ? "" : "+") +
          (t * 1000).toFixed(0) +
          " ms" +
          (take.still ? " held" : "") +
          "  " +
          v +
          (l === "body" ? "" : " " + l) +
          (high > 0.3 ? ", " + high.toFixed(1) + " m up" : ""),
        take.say(subject),
      ]);
      tag(sheet.g, o, X, Y);
    });
    k++;
  }
  return { sheet, times: picks.map((i) => p.list[i].t) };
}

// ------------------------------------------------------------- trails
// The ways of hands, skates, hips, head and weapon, a dot for every frame.
const WAYS = [
  ["right hand", "#d7263d", (b) => b.sides[0].hand],
  ["left hand", "#1c5fd4", (b) => b.sides[1].hand],
  ["right skate", "#d97700", (b) => b.sides[0].foot],
  ["left skate", "#008f85", (b) => b.sides[1].foot],
  ["hips", "#1b1d2a", (b) => b.hips],
  ["head", "#7b3fc4", (b) => b.head],
  ["weapon", "#c2188b", null],
];
// Around one body that stands still, or with `world` along its way.
export async function trails(name, who, o) {
  await load([who, o.foe ?? (who + 1) % 4]);
  const p = plan(name, who, o),
    { sc, list } = p,
    near = choose(p, { ...o, n: 24 }),
    from = near[0],
    to = near[near.length - 1],
    hit = sc.strike
      ? list.findIndex(
          (f, i) => i >= from && f.id === sc.strike && f.phase === 1,
        )
      : -1,
    // The body is drawn whole at one moment, and faintly at a few others.
    solid = hit > 0 ? hit : (from + to) >> 1,
    views = o.views || ["side", "top"],
    foe = sc.subject === "foe" ? 1 : 0,
    of = o.of || 1,
    half = o.half || 0,
    pack = p.rec.frames.map((f) => f.team[foe]),
    first = pack[from],
    // How much room the whole way takes, and along which axis it is longest.
    room = Object.fromEntries(
      ["x", "y", "z"].map((k) => {
        const l = pack.slice(from, to + 1).map((a) => a[k]);
        return [k, [min(...l), max(...l)]];
      }),
    ),
    size = (k) => room[k][1] - room[k][0],
    run = max(size("x"), size("z")),
    broad = min(size("x"), size("z")),
    high = max(...pack.slice(from, to + 1).map((a) => a.y)) - first.y,
    // A bat reaches far beyond the hands.
    far = first.tool ? 1.5 : 1,
    scale =
      o.scale ||
      (o.world
        ? min(150, 1960 / (run + 2.4), 900 / (max(broad, size("y")) + 2.6))
        : 200 / far),
    w = o.world ? round((run + 2.4) * scale) : round(scale * 3.1 * far),
    h = round(
      scale * (o.world ? max(broad + 1.6, size("y") + 2.5) : 2.7 * far),
    ),
    foot = 20,
    chartW = 620,
    wide = o.world ? w + 8 : views.length * (w + 4) + chartW + 8,
    rowH = o.world ? views.length * (h + foot + 4) : h + foot + 4,
    sheet = half ? shared : new Sheet(max(wide, 900), 46 + rowH * of);
  const g = sheet.g;
  if (!half) {
    heading(g, against(sc, name, who, o));
    let x = 8;
    g.font = "12px " + FONT;
    for (const [n, c] of WAYS) {
      if (n === "weapon" && !first.tool) continue;
      g.fillStyle = c;
      g.fillRect(x, 28, 10, 10);
      g.fillText(n, x + 14, 38);
      x += 26 + g.measureText(n).width;
    }
    g.fillStyle = INK;
    g.fillText(
      "a dot for every frame, a ring at contact" +
        (o.world ? "" : "; seen from the skater, who does not move"),
      x + 8,
      38,
    );
  }
  const keys = o.world
      ? [0, 1, 2, 3, 4, 5, 6, 7].map((k) => round(from + ((to - from) * k) / 7))
      : [
          from,
          (from + solid) >> 1,
          solid,
          min(to, solid + round(0.1 * o.hz)),
          to,
        ],
    take = new Take(name, who, o),
    eye = new Eye(take, { ...o, scale }),
    top = sheet.g,
    // Through the world: along the longer side of the way.
    axis = o.world
      ? size("x") > size("z")
        ? PI / 2
        : 0
      : sc.view === "follow"
        ? null
        : (o.axis ?? sc.axis ?? 0),
    points = views.map(() => WAYS.map(() => []));
  // The camera stands still in the world, or goes along with the skater.
  const place = (v, a) => {
    const V0 = VIEWS[v],
      turn = axis ?? Math.atan2(a.vx || sin(a.yaw), a.vz || cos(a.yaw)),
      up = o.world || high < 1.2 ? first.y : a.ry,
      cx = o.world ? (room.x[0] + room.x[1]) / 2 : a.rx,
      cz = o.world ? (room.z[0] + room.z[1]) / 2 : a.rz,
      cy = o.world
        ? (room.y[0] + room.y[1]) / 2 + 0.95
        : up + h / scale / 2 - 0.3;
    if (V0.top) {
      ortho.up.set(sin(turn - PI / 2), 0, cos(turn - PI / 2)).negate();
      ortho.position.set(cx, cy + 30, cz);
    } else {
      ortho.up.set(0, 1, 0);
      const k = turn + V0.turn;
      ortho.position.set(cx + sin(k) * 30, cy, cz + cos(k) * 30);
    }
    ortho.lookAt(cx, cy, cz);
    ortho.left = -w / scale / 2;
    ortho.right = w / scale / 2;
    ortho.top = h / scale / 2;
    ortho.bottom = -h / scale / 2;
    ortho.updateProjectionMatrix();
    ortho.updateMatrixWorld();
    eye.cam = ortho;
    eye.s = scale;
  };
  const spot = (r) =>
    o.world
      ? [4, 46 + rowH * half + r * (h + foot + 4)]
      : [4 + r * (w + 4), 46 + rowH * half];
  views.forEach((v, r) => {
    const [X, Y] = spot(r);
    top.fillStyle = "#d3d7e1";
    top.fillRect(X, Y, w, h);
  });
  const later = [];
  for (let i = 0; i <= to; i++) {
    take.step();
    if (i < from) continue;
    const a = take.team[foe],
      b = anims[a.id].bones,
      tool = p.rec.frames[i].team[foe].tool;
    views.forEach((v, r) => {
      place(v, a);
      const [X, Y] = spot(r);
      if (i === from && !o.world) {
        top.save();
        top.beginPath();
        top.rect(X, Y, w, h);
        top.clip();
        top.translate(X, Y);
        eye.grid(top, w, h, VIEWS[v].top);
        top.restore();
      }
      if (keys.includes(i)) {
        // Walls and kerbs once, or each body would be painted over by the next.
        props.visible = o.world && i === from;
        floorGrid.visible = false;
        renderer.setSize(w, h, false);
        renderer.render(scene, ortho);
        props.visible = true;
        const copy = document.createElement("canvas");
        copy.width = w;
        copy.height = h;
        copy.getContext("2d").drawImage(canvas, 0, 0);
        const marks = i === solid || o.world;
        later.push({
          copy,
          X,
          Y,
          alpha: o.world ? 1 : i === solid ? 1 : 0.2,
          order: i === solid ? 1 : 0,
          marks: marks && [a, note(take, a), p.pull(a.id, i)],
          // Marks need the camera of this moment.
          cam: marks && ortho.clone(),
          v,
        });
      }
      if (take.still && i !== solid) return;
      WAYS.forEach(([n, , get], k) => {
        const q = get
          ? get(b).getWorldPosition(new T.Vector3()).toArray()
          : tool && tool.slice(3);
        if (q) points[r][k].push([...eye.to(q, w, h), i]);
      });
    });
  }
  later.sort((a, b) => a.order - b.order);
  for (const l of later) {
    top.save();
    top.beginPath();
    top.rect(l.X, l.Y, w, h);
    top.clip();
    top.translate(l.X, l.Y);
    top.globalAlpha = l.alpha;
    top.drawImage(l.copy, 0, 0);
    top.globalAlpha = 1;
    if (l.marks && o.marks !== false) {
      eye.cam = l.cam;
      eye.pull = () => l.marks[2];
      eye.marks(top, l.marks[0], w, h, VIEWS[l.v].top, l.marks[1]);
    }
    top.restore();
  }
  views.forEach((v, r) => {
    const [X, Y] = spot(r);
    top.save();
    top.beginPath();
    top.rect(X, Y, w, h);
    top.clip();
    top.translate(X, Y);
    if (!VIEWS[v].top && !o.world) {
      top.strokeStyle = INK;
      top.lineWidth = 1.2;
      top.beginPath();
      top.moveTo(0, h - 0.3 * scale);
      top.lineTo(w, h - 0.3 * scale);
      top.stroke();
    }
    WAYS.forEach(([, c], k) => {
      const l = points[r][k];
      if (l.length < 2) return;
      top.strokeStyle = top.fillStyle = c;
      top.lineWidth = 1.3;
      top.globalAlpha = 0.55;
      top.beginPath();
      l.forEach((q, i) =>
        i ? top.lineTo(q[0], q[1]) : top.moveTo(q[0], q[1]),
      );
      top.stroke();
      top.globalAlpha = 1;
      for (const q of l) {
        top.beginPath();
        top.arc(q[0], q[1], q[2] === from ? 4 : 2.3, 0, 2 * PI);
        top.fill();
        if (q[2] !== hit) continue;
        top.lineWidth = 2;
        top.beginPath();
        top.arc(q[0], q[1], 6.5, 0, 2 * PI);
        top.stroke();
      }
    });
    top.restore();
    top.fillStyle = INK;
    top.font = "12px " + FONT;
    top.fillText(
      v +
        ", " +
        (list[from].t * 1000).toFixed(0) +
        " to " +
        (list[to].t * 1000).toFixed(0) +
        " ms" +
        (hit > 0 ? ", whole body at contact" : ""),
      X + 3,
      Y + h + 14,
    );
    tag(top, o, X, Y);
  });
  if (!o.world) {
    const X = 4 + views.length * (w + 4),
      Y = 46 + rowH * half,
      fine = sc.strike
        ? measureChain(record(name, who, { ...o, hz: 240, rate: 240 })).blows
        : [],
      // Around the mark, the blow that is meant.
      own = fine
        .filter((b) => b.id === sc.strike && b.contact > -0.05)
        .slice(0, 1),
      show = own.length ? own : fine.slice(0, 1);
    if (show.length) chart(top, X, Y, chartW, h, show[0]);
    else speeds(top, X, Y, chartW, h, points.length ? p : null, foe, from, to);
  }
  return { sheet };
}
const LINKS = {
  pelvis: "#1b1d2a",
  chest: "#7b3fc4",
  "upper arm": "#1c5fd4",
  elbow: "#008f85",
  thigh: "#1c5fd4",
  knee: "#008f85",
  end: "#d7263d",
};
// Axes of a small chart; returns what turns values into places.
function frameOf(g, X, Y, w, h, t0, t1, lines) {
  const L = 14,
    R = 10,
    B = 44,
    top = 26 + lines * 15,
    // Tenths of a second, fewer where they would run into each other.
    each = t1 - t0 > 3 ? 50 : t1 - t0 > 1.5 ? 20 : 10,
    px = (t) => X + L + ((t - t0) / (t1 - t0)) * (w - L - R),
    py = (v) => Y + h - B - v * (h - B - top);
  g.fillStyle = "#f5f6fa";
  g.fillRect(X, Y, w, h + 20);
  g.font = "11px " + FONT;
  for (let t = ceil(t0 / 0.05) * 0.05; t <= t1 + 1e-6; t += 0.05) {
    g.strokeStyle = abs(t) < 1e-6 ? RED : "#d5d8e2";
    g.lineWidth = abs(t) < 1e-6 ? 1.6 : 1;
    g.beginPath();
    g.moveTo(px(t), py(0));
    g.lineTo(px(t), py(1));
    g.stroke();
    if (round(t * 100) % each === 0) {
      g.fillStyle = "#5a5f70";
      g.textAlign = "center";
      g.fillText(
        String(round(t * 1000) + 0),
        min(px(t), X + w - 15),
        py(0) + 14,
      );
      g.textAlign = "left";
    }
  }
  g.strokeStyle = "#8a8fa0";
  g.beginPath();
  g.moveTo(px(t0), py(0));
  g.lineTo(px(t1), py(0));
  g.stroke();
  return [px, py];
}
// How fast each link of the chain turns over time, each against its own peak.
function chart(g, X, Y, w, h, b) {
  const t0 = max(b.t[0], -0.42),
    t1 = min(b.t[b.t.length - 1], 0.25),
    [px, py] = frameOf(g, X, Y, w, h, t0, t1, b.curves.length + 1);
  g.fillStyle = INK;
  g.font = "bold 12px " + FONT;
  g.fillText(
    b.id + ": speed of each part, as a share of its peak on the way",
    X + 14,
    Y + 16,
  );
  g.font = "12px " + FONT;
  b.curves.forEach((c, k) => {
    const [at, most] = b.peaks[k],
      y = Y + 34 + k * 15;
    g.fillStyle = g.strokeStyle = LINKS[c.name];
    g.fillRect(X + 14, y - 9, 10, 10);
    g.fillText(
      (c.name === "end" ? b.side + " " + b.part : c.name).padEnd(12) +
        " peak " +
        String(most).padStart(5) +
        (c.name === "end" ? " m/s  " : " rad/s") +
        " at " +
        (at > 0 ? "+" : "") +
        at +
        " ms",
      X + 30,
      y,
    );
    g.lineWidth = c.name === "end" ? 2.6 : 1.7;
    g.beginPath();
    let on = false;
    b.t.forEach((t, i) => {
      if (t < t0 || t > t1) return;
      const v = min(1.08, c.v[i] / (most || 1));
      on ? g.lineTo(px(t), py(v)) : g.moveTo(px(t), py(v));
      on = true;
    });
    g.stroke();
    g.beginPath();
    g.arc(px(at / 1000), py(1), 4, 0, 2 * PI);
    if (at / 1000 <= t1 && at / 1000 >= t0) g.fill();
  });
  g.fillStyle = "#5a5f70";
  g.fillText(
    "ms from contact (red line); hit-stop left out; 240 frames a second",
    X + 14,
    Y + h - 10,
  );
}
// For motions without a blow: speeds against the root, in m/s.
function speeds(g, X, Y, w, h, p, foe, from, to) {
  const id = p.rec.frames[from].team[foe].id,
    s = strip(p.rec, id),
    f = s.f.filter((q) => q.i >= from - 1 && q.i <= to),
    parts = ["R.hand", "L.hand", "R.foot", "L.foot", "hips", "head"],
    own = (a, k) =>
      [0, 1, 2].map((c) => a.P[s.at[k] * 3 + c] - [a.x, a.y, a.z][c]),
    v = parts.map((k) =>
      f.slice(1).map((q, i) => {
        const a = own(q.a, k),
          b = own(f[i].a, k);
        return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / s.dt;
      }),
    ),
    most = max(1, ...v.flat()),
    t = f.slice(1).map((q) => q.t),
    [px, py] = frameOf(g, X, Y, w, h, t[0], t[t.length - 1], 2);
  g.fillStyle = INK;
  g.font = "bold 12px " + FONT;
  g.fillText(
    "speed against the root; the top is " + most.toFixed(1) + " m/s",
    X + 14,
    Y + 16,
  );
  v.forEach((l, k) => {
    g.strokeStyle = WAYS[k][1];
    g.lineWidth = 1.6;
    g.beginPath();
    l.forEach((q, i) =>
      i ? g.lineTo(px(t[i]), py(q / most)) : g.moveTo(px(t[i]), py(q / most)),
    );
    g.stroke();
  });
  g.fillStyle = "#5a5f70";
  g.font = "12px " + FONT;
  g.fillText("ms from the mark; colours as in the trails", X + 14, Y + h - 10);
}
export { load, SCENARIOS, record };
