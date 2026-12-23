// The lesson: one move at a time, on a real street, with a sparring partner.
// Pure rules, no DOM. Each step counts `did` (see DID in tapes.js) up to
// `need`; `text` gets a function that names a control on whatever the player
// is holding. `show` names the tape the hologram guide plays for the step.
import { LESSON, POWER, GUIDE } from "../core/config.js";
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
  blocker,
} from "../core/world.js";
import { rushTick } from "../core/rush.js";
import { newSlot } from "../items/bag.js";
import { foeBuild } from "./foes.js";
import { DID, TAPES } from "./tapes.js";
import { Guide, stand, swing } from "./guide.js";

export const STEPS = [
  {
    name: "Skate",
    text: (k, modern) =>
      modern
        ? `Push ${k("move")} to skate that way. ${k("look")} looks around`
        : `${k("move")} to push and turn`,
    need: 24, // metres
    did: "skate",
    show: "skate",
  },
  {
    name: "Boost",
    text: (k) => `Hold ${k("boost")} while you skate`,
    need: 1.6,
    did: "boost",
    show: "boost",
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
    did: "stop",
    show: (l) => (l.modern ? "stop" : "brake"),
  },
  {
    name: "Air dash",
    text: (k) => `${k("jump")} to jump, then ${k("jump")} again in the air`,
    need: 2,
    did: "dash",
    show: "dash",
    power: true,
  },
  {
    name: "Powerslide",
    text: (k) =>
      `At speed, hold ${k("guard")} and a turn together. Let go of ${k("guard")} to burst forward`,
    need: 1,
    did: "burst",
    show: "slide",
    power: true,
  },
  {
    name: "Wall ride",
    text: (k) =>
      `Skate along the marked wall and jump at it. ${k("jump")} kicks off again`,
    need: 2,
    did: "kick",
    show: "wall",
    spot: "wall",
  },
  {
    name: "Grind",
    text: () => `Jump onto the marked rail and ride it`,
    need: 1,
    did: "grind",
    show: "grind",
    spot: "rail",
  },
  {
    name: "Up high",
    text: () => `Roll onto the glowing pad and land on the roof`,
    need: 1,
    did: "roof",
    show: "pad",
    spot: "pad",
  },
  {
    name: "Combo",
    text: (k) => `Hit your partner three times in a row with ${k("light")}`,
    need: 1,
    did: "combo",
    show: "combo",
    foe: true,
  },
  {
    name: "Launcher",
    text: (k) =>
      `Hold ${k("guard")} and press ${k("heavy")} to launch. Jump after them and hit in the air`,
    need: 2,
    did: "launch",
    show: "launch",
    foe: true,
  },
  {
    name: "Parry",
    text: (k) =>
      `Your partner swings now. Tap ${k("parry")} as the red ring closes`,
    need: 2,
    did: "parry",
    show: "parry",
    foe: true,
    swings: true,
  },
  {
    name: "Dodge",
    text: (k) => `Slip a swing with ${k("dodge")}, then hit back`,
    need: 1,
    did: "slip",
    show: "dodge",
    foe: true,
    swings: true,
    power: true,
  },
  {
    name: "Weapon",
    text: (k) =>
      `Swing your weapon with ${k("gear")}. Better ones lie on the roofs`,
    need: 2,
    did: "gear",
    show: "gear",
    foe: true,
    arm: true,
  },
  {
    name: "Power",
    text: (k) => `Spend power: ${k("special")} is your special`,
    need: 1,
    did: "special",
    show: "special",
    foe: true,
    power: true,
  },
  {
    name: "Power-up",
    text: (k) => `You are hurt. Use the first aid with ${k("item")}`,
    need: 1,
    did: "use",
    show: "item",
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
    did: "tag",
    spot: "tag",
  },
  {
    name: "Drone",
    text: () => `Drones carry volts and gear. Chase one and smash it`,
    need: 1,
    did: "scrap",
    rush: 1,
    power: true,
  },
  {
    name: "Sparring",
    text: () => `Now for real. Knock your partner out`,
    need: 1,
    did: "ko",
    foe: true,
    fight: true,
  },
];
const PARTNER = { kind: "rookie", name: "Partner", hp: LESSON.partner };
const seen = { type: "", a: null, b: null, data: null, n: 0 }; // the event in hand

export class Lesson {
  constructor({ modern = true, from = 0 } = {}) {
    this.modern = modern;
    this.at = from;
    this.live = false; // true while the partner fights back
    this.rush = 0;
    this.guide = new Guide(); // the hologram that shows each move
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
    sim.team[1].holo = 1; // whoever the course puts in front of you
    this.guide.take(sim.team[2], { kind: "BAT", tier: 0 });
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
    this.idle = 0; // seconds since the player last got anywhere
    p.hypeT = 0; // a gold drone's double points end with its step
    this.guide.stop(sim);
    this.tape = TAPES[typeof s.show === "function" ? s.show(this) : s.show];
    this.spot = s.spot ? this.mark(sim, s.spot) : null;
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
    if (s.foe) this.bring(sim, true);
    else if (d.hp) {
      d.hp = 0;
      sim.emit("derez", d, null, null, 1);
    }
    sim.emit("step", p, null, s, this.at);
    this.again(sim);
  }
  // The nearest place for the step at which the guide can show its move.
  mark(sim, what) {
    const p = sim.player,
      tape = this.guide.a && this.tape,
      skip = [];
    for (let i = 0; i < GUIDE.marks; i++) {
      const q = find(what, p, sim, skip);
      if (!q || !tape || tape.from !== what || this.guide.fits(tape, q))
        return q;
      skip.push(q.of);
    }
    return find(what, p, sim);
  }
  // Sends the guide to show the step's move: over and over if it is a way of
  // skating, once if it is done on the hologram enemy.
  again(sim) {
    const s = this.step,
      g = this.guide,
      p = sim.player,
      own = p.build && p.build.loadout;
    this.idle = 0;
    if (!this.tape || this.done || this.live || g.tape) return;
    // It carries what the player has in hand, or else what they came with.
    if (g.a) g.a.build.loadout.kind = p.gear || (own ? own.kind : "BAT");
    g.show(sim, this.tape, {
      spot: this.spot,
      foe: s.foe ? sim.team[1] : null,
      loop: !s.foe,
      stage: this,
    });
  }
  // The guide plays its tape. A hologram enemy stands, with its guard up if
  // the drill asks for that, until it is time to fight.
  intent(a, I, sim) {
    const g = this.guide;
    if (g.intent(a, I)) return true;
    if (a !== sim.team[1] || this.live) return false;
    stand(I, g.on ? g.stance === "guard" : !!this.step.guards);
    return true;
  }
  // Where the partner could stand, the best place first: in front of the
  // player, on open ground.
  places(sim) {
    const p = sim.player,
      all = [];
    for (let i = 0; i < 16; i++) {
      const t = p.yaw + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 8,
        x = p.x + sin(t) * LESSON.stand,
        z = p.z + cos(t) * LESSON.stand,
        y = groundAt(x, z, p.y + 0.6),
        open = clearance(p.x, p.y + 1, p.z, x, y + 1, z, 0.6);
      const v = open - abs(y - p.y) * 0.4 - i * 0.02,
        at = { x, y, z, yaw: Math.atan2(p.x - x, p.z - z), v };
      // Not on a launch pad: nobody stands there for long. And not inside a
      // building, which a player right up against its wall cannot see into.
      if (v > -1 && !onPad(x, y, z) && !blocker(at)) all.push(at);
    }
    return all.sort((a, b) => b.v - a.v);
  }
  // Stands the partner there, or at the best of those places.
  bring(sim, fresh, at = this.places(sim)[0]) {
    const d = sim.team[1];
    if (!at) return;
    if (fresh || !d.hp) {
      // Practice swings are slow enough to read; sparring is for real.
      d.build = this.step.fight
        ? { ...foeBuild(PARTNER, d.id, 0.1, sim.random), side: 0, holo: 1 }
        : { windup: LESSON.windup, holo: 1 };
      sim.place(d, at, at.yaw, true, true);
    } else {
      d.x = d.px = at.x;
      d.y = d.py = at.y;
      d.z = d.pz = at.z;
      d.yaw = at.yaw;
      d.vx = d.vy = d.vz = 0;
      d.mode = "ground";
    }
    sim.emit("arrive", d, null, PARTNER);
    sim.emit("rez", d, null, null, 1);
  }
  event(sim, type, a, b, data, n) {
    this.guide.event(sim, type, a, b, data, n);
    const s = this.step,
      on = s && DID[s.did].on;
    if (!on || this.done || type === "step") return;
    seen.type = type;
    seen.a = a;
    seen.b = b;
    seen.data = data;
    seen.n = n;
    this.count(on(this, sim, seen, sim.player));
  }
  count(n) {
    if (n > 0) this.idle = 0;
    this.n += n;
  }
  tick(sim, dt) {
    const p = sim.player,
      d = sim.team[1],
      s = this.step,
      g = this.guide,
      each = DID[s.did].each;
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
    if (each) this.count(each(this, sim, dt, p));
    if (this.spot && this.spot.owner === p) this.spot = find("tag", p, sim);
    if (s.rush) rushTick(sim, dt);
    if (s.spot === "tag") tagTick(sim);
    g.tick(sim, dt);
    if (s.foe && !s.fight) {
      if (d.hp < d.maxHp * 0.4) d.hp = d.maxHp;
      // Out of reach, or on another level: the partner comes to the player.
      // Not while the guide is busy with it.
      const far = s.swings ? LESSON.reach : LESSON.bring,
        apart =
          dist(p, d) > far ||
          (p.mode === "ground" && d.mode === "ground" && abs(p.y - d.y) > 2.3);
      if (apart && !p.hitT && !d.move && !g.on) {
        this.away += dt;
        if (this.away > 1.2) ((this.away = 0), this.bring(sim, false));
      } else this.away = 0;
      // After a showing the player gets a moment before the first swing.
      if (g.on) this.swing = LESSON.swing;
      else if (s.swings) this.swingAt(sim, d, p, dt);
      // Shown once more when the player gets nowhere.
      if (!g.tape && (this.idle += dt) > GUIDE.again) this.again(sim);
    }
    if (this.n >= s.need - 1e-6) {
      this.done = true;
      this.live = false;
      this.rest = LESSON.rest;
      g.stop(sim);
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
    swing(sim, d, p);
  }
  skip(sim) {
    if (this.done) return;
    this.done = true;
    this.live = false;
    this.rest = 0;
    this.guide.stop(sim);
  }
  get share() {
    return min(1, this.n / this.step.need);
  }
}
const onPad = (x, y, z) =>
  pads.some((q) => hypot(x - q.x, z - q.z) < q.r + 0.3 && abs(y - q.y) < 0.6);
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
// The nearest good place to try something. A wall, rail or pad comes with
// what it is (`of`), a wall with the way its face looks (`nx`, `nz`). Those in
// `skip` are passed over.
export function find(what, p, sim, skip = null) {
  let best = null,
    score = 1e9;
  const offer = (x, y, z, extra = 0, more = null) => {
    const v = hypot(x - p.x, z - p.z) + abs(y - p.y) * 3 + extra;
    if (v < score && !(skip && more && skip.includes(more.of)))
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
      offer(x, low + 2, z, b.kind === "slab" ? -12 : 0, {
        of: b,
        nx: along ? 0 : s,
        nz: along ? s : 0,
      });
    }
  else if (what === "rail")
    for (const r of rails) {
      const x = (r.ax + r.bx) / 2,
        z = (r.az + r.bz) / 2,
        y = (r.ay + r.by) / 2;
      if (r.kind === "street") offer(x, y, z, 0, { of: r });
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
        { of: q },
      );
    }
  else
    for (const t of sim.goals.tags)
      if (t.owner !== p) offer(t.x, t.y, t.z, 0, { kind: t.kind });
  return best;
}
