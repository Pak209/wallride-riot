// The lesson: one move at a time, on a real street, with a sparring partner.
// Pure rules, no DOM. Each step counts up to `need`; `text` gets a function
// that names a control on whatever the player is holding.
import { LESSON, POWER, MOVE } from "../core/config.js";
import { hypot, min, max, sin, cos, abs, dist, angle } from "../core/math.js";
import {
  rails,
  pads,
  boxes,
  tags,
  groundAt,
  baseAt,
  clearance,
  slopeTop,
} from "../core/world.js";
import { rushTick } from "../core/rush.js";
import { newSlot } from "../items/bag.js";
import { startMove } from "../combat/combat.js";
import { foeBuild } from "./foes.js";

const by = (type, test) => (l, sim, e) =>
  e.type === type && e.a === sim.player && (!test || test(e, l)) ? 1 : 0;
export const STEPS = [
  {
    name: "Skate",
    text: (k, modern) =>
      modern
        ? `Push ${k("move")} to skate that way. ${k("look")} looks around`
        : `${k("move")} to push and turn`,
    need: 24, // metres
    each: (l, sim, dt) =>
      sim.player.intent.push || sim.player.intent.aim != null
        ? sim.player.speed * dt
        : 0,
  },
  {
    name: "Boost",
    text: (k) => `Hold ${k("boost")} while you skate`,
    need: 1.6,
    each: (l, sim, dt) =>
      sim.player.boosting && sim.player.speed > MOVE.push ? dt : 0,
    power: true,
  },
  {
    name: "Stop",
    // `rolls`: with classic steering a skater never stops by itself.
    text: (k, modern, rolls) =>
      rolls
        ? `Hold ${k("guard")} to brake`
        : `Let go of everything and roll to a stop`,
    need: 0.3,
    each: (l, sim, dt) => (sim.player.speed < 3 ? dt : 0),
  },
  {
    name: "Air dash",
    text: (k) => `${k("jump")} to jump, then ${k("jump")} again in the air`,
    need: 2,
    on: by("dash"),
    power: true,
  },
  {
    name: "Powerslide",
    text: (k) =>
      `At speed, hold ${k("guard")} and a turn together. Let go of ${k("guard")} to burst forward`,
    need: 1,
    on: by("burst"),
    power: true,
  },
  {
    name: "Wall ride",
    text: (k) =>
      `Skate along the marked wall and jump at it. ${k("jump")} kicks off again`,
    need: 2,
    on: by("kick"),
    spot: "wall",
  },
  {
    name: "Grind",
    text: () => `Jump onto the marked rail and ride it`,
    need: 1,
    each: (l, sim, dt) => (sim.player.mode === "grind" ? dt : 0),
    spot: "rail",
  },
  {
    name: "Up high",
    text: () => `Roll onto the glowing pad and land on the roof`,
    need: 1,
    each: (l, sim) =>
      l.flown &&
      sim.player.mode === "ground" &&
      sim.player.y > baseAt(sim.player.x, sim.player.z) + 2.5
        ? 1
        : 0,
    on: (l, sim, e) => {
      if (e.type === "pad" && e.a === sim.player) l.flown = true;
      return 0;
    },
    spot: "pad",
  },
  {
    name: "Combo",
    text: (k) => `Hit your partner three times in a row with ${k("light")}`,
    need: 1,
    on: by("hit", (e) => e.a.combo >= 3),
    foe: true,
  },
  {
    name: "Launcher",
    text: (k) =>
      `Hold ${k("guard")} and press ${k("heavy")} to launch. Jump after them and hit in the air`,
    need: 2,
    on: (l, sim, e) => {
      if (e.type !== "hit" || e.a !== sim.player) return 0;
      if (e.data.id === "upper" && l.n < 1) return 1;
      return l.n >= 1 && (e.data.air || e.data.plunge) ? 1 : 0;
    },
    foe: true,
  },
  {
    name: "Parry",
    text: (k) =>
      `Your partner swings now. Tap ${k("parry")} as the red ring closes`,
    need: 2,
    on: (l, sim, e) =>
      (e.type === "parry" || e.type === "perfect") && e.a === sim.player
        ? 1
        : 0,
    foe: true,
    swings: true,
  },
  {
    name: "Dodge",
    text: (k) => `Slip a swing with ${k("dodge")}, then hit back`,
    need: 1,
    on: by("slip"),
    foe: true,
    swings: true,
    power: true,
  },
  {
    name: "Weapon",
    text: (k) =>
      `Swing your weapon with ${k("gear")}. Better ones lie on the roofs`,
    need: 2,
    on: by("hit", (e) => e.data.gear),
    foe: true,
    arm: true,
  },
  {
    name: "Power",
    text: (k) => `Spend power: ${k("special")} is your special`,
    need: 1,
    on: by("swing", (e) => e.data.id === e.a.prof.signature),
    foe: true,
    power: true,
  },
  {
    name: "Power-up",
    text: (k) => `You are hurt. Use the first aid with ${k("item")}`,
    need: 1,
    on: by("use"),
    item: true,
  },
  {
    name: "Tag",
    text: (k, modern, rolls, l) =>
      (l && l.spot && l.spot.kind === "wall"
        ? `Jump up at the marked spot on the wall to tag it`
        : `Skate through the marked spot to tag it`) +
      `. Five tags win a match`,
    need: 1,
    on: by("tag"),
    spot: "tag",
  },
  {
    name: "Drone",
    text: () => `Drones carry volts and gear. Chase one and smash it`,
    need: 1,
    on: by("scrap"),
    rush: 1,
    power: true,
  },
  {
    name: "Sparring",
    text: () => `Now for real. Knock your partner out`,
    need: 1,
    on: by("ko"),
    foe: true,
    fight: true,
  },
];
const PARTNER = { kind: "rookie", name: "Partner", hp: LESSON.partner };

export class Lesson {
  constructor({ modern = true, from = 0 } = {}) {
    this.modern = modern;
    this.at = from;
    this.live = false; // true while the partner fights back
    this.rush = 0;
  }
  get step() {
    return STEPS[this.at];
  }
  // Tags are only in play while the lesson is about them.
  get turf() {
    return this.step.spot === "tag";
  }
  begin(sim) {
    this.rest = 0;
    sim.team[1].hp = 0;
    this.enter(sim);
  }
  enter(sim) {
    const s = this.step,
      p = sim.player;
    this.n = 0;
    this.time = 0;
    this.swing = LESSON.swing;
    this.flown = false;
    this.done = false;
    this.live = !!s.fight;
    this.rush = s.rush || 0;
    this.away = 0;
    p.hypeT = 0; // a gold drone's double points end with its step
    this.spot = s.spot ? find(s.spot, p, sim) : null;
    if (s.rush) ((sim.rush.kind = 0), (sim.rush.next = sim.time));
    else if (sim.rush.kind) {
      sim.rush.kind = 0;
      for (const d of sim.rush.drones) d.live = false;
    }
    if (s.item) {
      p.bag[3] = newSlot(p, "MEDKIT", 1);
      p.hp = Math.round(p.maxHp * 0.4);
    }
    const d = sim.team[1];
    if (!s.foe) d.hp = 0;
    else this.bring(sim, true);
    sim.emit("step", p, null, s, this.at);
  }
  // Stands the partner in front of the player, on open ground.
  bring(sim, fresh) {
    const p = sim.player,
      d = sim.team[1];
    let best = null,
      score = -1;
    for (let i = 0; i < 16; i++) {
      const t = p.yaw + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 8,
        x = p.x + sin(t) * LESSON.stand,
        z = p.z + cos(t) * LESSON.stand,
        y = groundAt(x, z, p.y + 0.6),
        open = clearance(p.x, p.y + 1, p.z, x, y + 1, z, 0.6);
      const v = open - abs(y - p.y) * 0.4 - i * 0.02;
      if (v > score) ((score = v), (best = { x, y, z }));
    }
    if (!best) return;
    const yaw = Math.atan2(p.x - best.x, p.z - best.z);
    if (fresh || !d.hp) {
      // Practice swings are slow enough to read; sparring is for real.
      d.build = this.step.fight
        ? { ...foeBuild(PARTNER, d.id, 0.1, sim.random), side: 0 }
        : { windup: LESSON.windup };
      sim.place(d, best, yaw, true, true);
    } else {
      Object.assign(d, best, { yaw, vx: 0, vy: 0, vz: 0, mode: "ground" });
      d.px = d.x;
      d.py = d.y;
      d.pz = d.z;
    }
    sim.emit("arrive", d, null, PARTNER);
  }
  event(sim, type, a, b, data, n) {
    const s = this.step;
    if (!s || !s.on || this.done || type === "step") return;
    this.n += s.on(this, sim, { type, a, b, data, n });
  }
  tick(sim, dt) {
    const p = sim.player,
      d = sim.team[1],
      s = this.step;
    this.time += dt;
    // Nobody fails the lesson.
    if (!s.item || this.done) p.hp = max(p.hp, p.maxHp * 0.35);
    if (s.power) p.power = max(p.power, POWER.max * 0.8);
    if (s.arm) {
      const own = p.bag[0];
      if (own && own.uses < 2) ((own.uses = own.max), (own.cool = 0));
    }
    if (this.done) {
      if ((this.rest -= dt) > 0) return;
      if (++this.at >= STEPS.length) {
        this.at = STEPS.length - 1;
        return sim.finish(p);
      }
      return this.enter(sim);
    }
    if (s.each) this.n += s.each(this, sim, dt);
    if (this.spot && this.spot.owner === p) this.spot = find("tag", p, sim);
    if (s.rush) rushTick(sim, dt);
    if (s.spot === "tag") tagTick(sim);
    if (s.foe && !s.fight) {
      if (d.hp < d.maxHp * 0.4) d.hp = d.maxHp;
      // Out of reach, or on another level: the partner comes to the player.
      const far = s.swings ? LESSON.reach : LESSON.bring,
        apart =
          dist(p, d) > far ||
          (p.mode === "ground" && d.mode === "ground" && abs(p.y - d.y) > 2.3);
      if (apart && !p.hitT && !d.move) {
        this.away += dt;
        if (this.away > 1.2) ((this.away = 0), this.bring(sim, false));
      } else this.away = 0;
      if (s.swings) this.swingAt(sim, d, p, dt);
    }
    if (this.n >= s.need - 1e-6) {
      this.done = true;
      this.live = false;
      this.rest = LESSON.rest;
      sim.emit("learned", p, null, s, this.at);
    }
  }
  // Slow, honest swings to practise on.
  swingAt(sim, d, p, dt) {
    if (d.stun || d.down || d.mode !== "ground") return;
    if (!d.move) d.yaw = angle(d, p);
    this.swing -= dt;
    if (this.swing > 0 || d.move || dist(d, p) > LESSON.reach) return;
    this.swing = LESSON.swing;
    startMove(d, "heavy", sim, null);
  }
  skip(sim) {
    if (this.done) return;
    this.done = true;
    this.live = false;
    this.rest = 0;
  }
  get share() {
    return min(1, this.n / this.step.need);
  }
}
function tagTick(sim) {
  const p = sim.player;
  for (const t of sim.goals.tags)
    if (
      t.owner !== p &&
      hypot(p.x - t.x, p.z - t.z) < 2.4 &&
      abs(p.y - t.y) < 1.9
    ) {
      t.owner = p;
      sim.emit("tag", p, null, t, 1);
    }
}
// The nearest good place to try something.
export function find(what, p, sim) {
  let best = null,
    score = 1e9;
  const offer = (x, y, z, extra = 0, more = null) => {
    const v = hypot(x - p.x, z - p.z) + abs(y - p.y) * 3 + extra;
    if (v < score)
      ((score = v), (best = Object.assign(more || {}, { x, y, z })));
  };
  if (what === "wall")
    for (const b of boxes) {
      if (b.base > slopeTop(b.x, b.z) + 0.5 || max(b.hx, b.hz) < 4) continue;
      const low = baseAt(b.x, b.z);
      if (b.top - low < 4) continue;
      // The side that faces the player.
      const along = b.hx > b.hz,
        s = along ? Math.sign(p.z - b.z) || 1 : Math.sign(p.x - b.x) || 1,
        x = along ? b.x : b.x + s * b.hx,
        z = along ? b.z + s * b.hz : b.z;
      if (
        groundAt(along ? x : x + s * 2, along ? z + s * 2 : z, 99) >
        low + 0.6
      )
        continue;
      offer(x, low + 2, z, b.kind === "slab" ? -12 : 0);
    }
  else if (what === "rail")
    for (const r of rails) {
      const x = (r.ax + r.bx) / 2,
        z = (r.az + r.bz) / 2,
        y = (r.ay + r.by) / 2;
      if (r.kind === "street") offer(x, y, z);
    }
  else if (what === "pad")
    // One behind a wall is further away than it looks.
    for (const q of pads) {
      const y = groundAt(q.x, q.z, 99);
      offer(
        q.x,
        y,
        q.z,
        (1 - clearance(p.x, p.y + 1, p.z, q.x, y + 1, q.z, 0.6)) * 30,
      );
    }
  else
    for (const t of sim.goals.tags)
      if (t.owner !== p) offer(t.x, t.y, t.z, 0, { kind: t.kind });
  return best;
}
