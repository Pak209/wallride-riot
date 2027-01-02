// The training course: one drill at a time, on a real street. A hologram
// guide shows the move, hologram enemies are what it is practised on, and an
// exam against three that fight back ends it. Pure rules, no DOM. Each drill
// counts `did` (see DID in tapes.js, always the player's own doing) up to
// `need`; `text` gets a function that names a control on whatever the player
// is holding. `show` names the tape the guide plays for it.
import { LESSON, POWER, COURSE, FOE } from "../core/config.js";
import {
  hypot,
  min,
  max,
  sin,
  cos,
  abs,
  dist,
  angle,
  wrap,
} from "../core/math.js";
import {
  rails,
  pads,
  boxes,
  tags,
  spawns,
  groundAt,
  baseAt,
  clearance,
  slopeTop,
  blocker,
  map,
  LIMIT,
} from "../core/world.js";
import { touches } from "../core/goals.js";
import { botIntent } from "../ai/ai.js";
import { tankOf } from "../movement/fuel.js";
import { newSlot, sync } from "../items/bag.js";
import { foeBuild } from "./foes.js";
import { DID, TAPES, strip } from "./tapes.js";
import { ALL } from "../progress/moves.js";
import { Guide, stand, swing, able } from "./guide.js";

// What the holograms are called on screen. (The exam's: see `fight`.)
export const NAMES = { guide: "Dez", foe: "Hologram" };

// Beside the counting, a drill may say: `spot`, what is marked; `power`, that
// it spends power, which is kept up; `foe`, an enemy to practise on, or `pair`,
// two; `at`, where that stands (see COURSE); `guards` or `swings`, what it
// does; `arm`, the weapon the player is handed; `hurt`, that they start hurt
// and with first aid; `once`, that it is shown once though it needs no enemy;
// `twice`, that the whole move is asked for twice; `fresh`, that speed brought
// along from the drill before does not count; `fight`, the kind of foe that
// fights back in the exam; `move`, the won move it is about (moves.js): who has
// not won that skips it; `slide`, the buttons of a phone that one thumb slides
// over for it, and `thumb`, the text that says so.
export const STAGES = [
  {
    name: "Rolling",
    say: "Push off, boost, stop and jump.",
    drills: [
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
        text: (k) =>
          `Hold ${k("boost")} while you skate. It burns rocket fuel, which comes back by itself`,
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
            ? `Skate first. Hold ${k("guard")} to brake`
            : `Skate first. Let go to roll to a stop. Hold ${k("guard")} to brake harder`,
        need: 0.3,
        did: "stop",
        fresh: true,
        show: (l) => (l.modern ? "stop" : "brake"),
      },
      {
        name: "Air dash",
        text: (k) => `${k("jump")} to jump, then ${k("jump")} again in the air`,
        need: 2,
        twice: true,
        did: "dash",
        show: "dash",
        power: true,
        move: "dash",
      },
      {
        name: "Boosted jump",
        text: (k) =>
          `Hold ${k("boost")} and ${k("jump")} together: a jump high enough for a roof`,
        slide: ["dash", "jump"],
        thumb: (k) =>
          `Hold ${k("boost")}, then slide your thumb on to ${k("jump")}: a jump high enough for a roof`,
        need: 1,
        did: "leap",
        show: "leap",
        power: true,
        move: "leap",
      },
    ],
  },
  {
    name: "Street lines",
    say: "Slide, ride a wall, tag it and grind a rail.",
    drills: [
      {
        name: "Powerslide",
        text: (k) =>
          `At speed, hold ${k("guard")} and a turn. Let go of ${k("guard")} to burst forward`,
        need: 1,
        did: "burst",
        show: "slide",
        power: true,
      },
      {
        name: "Wall ride",
        text: (k) =>
          `Skate along the marked wall, hold ${k("jump")} to ride it. Let go to kick off`,
        need: 2,
        did: "ride",
        show: "wall",
        spot: "wall",
      },
      {
        name: "Tag",
        text: () =>
          `Ride the wall through the marked spot to tag it. Five tags win a match`,
        need: 1,
        did: "tag",
        show: "tag",
        spot: "tag",
      },
      {
        name: "Grind",
        text: (k) =>
          `Jump onto the marked rail and ride it. ${k("jump")} hops off`,
        need: 0.7,
        did: "grind",
        show: "grind",
        spot: "rail",
      },
    ],
  },
  {
    name: "Attack",
    say: "Combos, a charged heavy, the launcher and your weapon.",
    drills: [
      {
        name: "Combo",
        text: (k) => `Hit the hologram three times in a row with ${k("light")}`,
        need: 1,
        did: "combo",
        show: "combo",
        foe: true,
      },
      {
        name: "Heavy",
        text: (k) =>
          `It guards now. Hold ${k("heavy")} to charge, then let go to break through`,
        need: 1,
        did: "crush",
        show: "crush",
        foe: true,
        guards: true,
      },
      {
        name: "Launcher",
        text: (k) =>
          `Hold ${k("guard")} and press ${k("heavy")} to launch. Jump after it and hit it`,
        slide: ["guard", "attack", "jump", "attack"],
        thumb: (k) =>
          `One thumb, no lifting. Slide ${k("guard")} to ${k("heavy")}, on to ${k("jump")}, back to ${k("light")}`,
        need: 2,
        did: "launch",
        show: "launch",
        foe: true,
      },
      {
        name: "Dive kick",
        text: (k) =>
          `${k("jump")}, then hold ${k("heavy")} in the air: a dive kick on to the hologram`,
        slide: ["jump", "attack"],
        thumb: (k) =>
          `Slide from ${k("jump")} on to ${k("heavy")}: a dive kick on to the hologram`,
        need: 1,
        did: "dive",
        show: "dive",
        foe: true,
      },
      {
        name: "Weapon",
        text: (k) =>
          `Swing your weapon with ${k("gear")}. Better ones lie on the roofs`,
        need: 2,
        twice: true,
        did: "gear",
        show: "gear",
        foe: true,
        arm: "own",
      },
    ],
  },
  {
    name: "Defence",
    say: "Lock on, block, parry and dodge.",
    drills: [
      {
        name: "Lock on",
        text: (k) =>
          `${k("lock")} locks on and keeps the hologram in view. Again to let go`,
        need: 1,
        did: "lock",
        show: "lock",
        foe: true,
        at: COURSE.lock,
      },
      {
        name: "Guard",
        text: (k) =>
          `The hologram swings now. Hold ${k("guard")} to block most of the damage`,
        need: 1,
        did: "block",
        show: "guard",
        foe: true,
        swings: true,
      },
      {
        name: "Parry",
        text: (k) =>
          `Better than a block: tap ${k("parry")} as the red ring closes`,
        need: 2,
        twice: true,
        did: "parry",
        show: "parry",
        foe: true,
        swings: true,
      },
      {
        name: "Dodge",
        text: (k) => `Tap ${k("dodge")} to slip a swing, then hit back`,
        slide: ["dash", "attack"],
        thumb: (k) =>
          `As it swings, flick from ${k("dodge")} on to ${k("light")}: slip the blow, then hit back`,
        need: 2,
        did: "riposte",
        show: "dodge",
        foe: true,
        swings: true,
        power: true,
      },
    ],
  },
  {
    name: "Power and gear",
    say: "Your special, the shockwave, a found weapon and a power-up.",
    drills: [
      {
        name: "Special",
        text: (k) => `Spend power: ${k("special")} is your special`,
        need: 1,
        did: "special",
        show: "special",
        foe: true,
        power: true,
      },
      {
        name: "Shockwave",
        text: (k) =>
          `Shockwave: ${k("spin")}. It spends power and hits all around you`,
        need: 2,
        did: "spin",
        show: "spin",
        foe: true,
        pair: true,
        at: COURSE.pair,
        power: true,
      },
      {
        name: "Boomerang",
        text: (k) =>
          `Take the boomerang: ${k("weapon")}. Throw: ${k("gear")}. It hits out and back`,
        need: 2,
        did: "ring",
        show: "toss",
        foe: true,
        at: COURSE.ring,
        arm: "ring",
      },
      {
        name: "Power-up",
        text: (k) => `You are hurt. Use the first aid with ${k("item")}`,
        need: 1,
        did: "use",
        show: "item",
        once: true,
        hurt: true,
      },
    ],
  },
  {
    name: "Exam",
    say: "Three holograms that fight back, each harder than the last.",
    drills: [
      {
        name: "Rookie",
        text: () => `Now for real. Knock the hologram out`,
        fight: "rookie",
      },
      {
        name: "Blocker",
        text: () =>
          `It hides behind a guard. Break it with a charged heavy, or from behind`,
        fight: "blocker",
      },
      {
        name: "Brute",
        text: () =>
          `Plating shrugs off light hits. Heavies crack it, a parry shatters it`,
        fight: "brute",
      },
    ].map((s) => ({ ...s, need: 1, did: "ko", foe: true, at: COURSE.exam })),
  },
];
// All of them in order, each knowing its place.
export const STEPS = STAGES.flatMap(({ drills }, stage) =>
  drills.map((s, part) =>
    Object.assign(s, { stage, part, parts: drills.length }),
  ),
);
// One drill for a move that was just won, outside the course.
export const PRIZES = {
  boost: {
    name: "Full boost",
    text: (k) => `Hold ${k("boost")} while you skate. Feel the difference`,
    need: 1.6,
    did: "full",
    show: "boost",
    power: true,
  },
  leap: STEPS.find((s) => s.move === "leap"),
  ride: {
    name: "Long wall ride",
    text: (k) =>
      `Jump at the marked wall and keep ${k("jump")} held, all the way up to the roof`,
    need: 1,
    did: "high",
    show: "cling",
    spot: "wall",
  },
  rail: {
    name: "Rail speed",
    text: (k) =>
      `Jump on to the marked rail and ride it. It pulls you along now, and ${k("jump")} hops to the next`,
    need: 1,
    did: "grind",
    show: "grind",
    spot: "rail",
  },
  toll: {
    name: "Bell parry",
    text: (k) =>
      `Tap ${k("parry")} as the red ring closes. Your rocket is full`,
    need: 1,
    did: "toll",
    show: "parry",
    foe: true,
    swings: true,
  },
  dash: STEPS.find((s) => s.move === "dash"),
  top: {
    name: "Highest speed",
    text: (k) => `Hold ${k("boost")} and keep it up: the old limit is gone`,
    need: 1.2,
    did: "past",
    show: "boost",
    power: true,
  },
  second: {
    name: "Second dash",
    text: (k) => `${k("jump")}, and then twice more in the air`,
    need: 1,
    did: "twice",
    show: "twice",
  },
};
// The drills for a skater who can do `can`, each knowing its place among them.
const drillsFor = (can) => {
  if (STEPS.every((s) => !s.move || can[s.move])) return STEPS;
  const left = STEPS.filter((s) => !s.move || can[s.move]);
  return left.map((s) => {
    const all = left.filter((q) => q.stage === s.stage);
    return { ...s, part: all.indexOf(s), parts: all.length };
  });
};
const EXAM = STAGES.length - 1,
  DUMMY = { kind: "rookie", name: NAMES.foe },
  NONE = Object.freeze([]);
const seen = { type: "", a: null, b: null, data: null, n: 0 }; // the event in hand
const tapeOf = (s, l) =>
  TAPES[typeof s.show === "function" ? s.show(l) : s.show] || null;

export class Lesson {
  // `from`: the stage to start at. `can`: the moves the player has won.
  // `prize`: only the drill of this move.
  constructor({ modern = true, from = 0, can = ALL, prize = "" } = {}) {
    this.prize = prize;
    this.steps = prize
      ? [{ ...PRIZES[prize], stage: 0, part: 0, parts: 1 }]
      : drillsFor(can);
    // The screen keeps these two up to date: a skater rolls to a stop by
    // itself; and classic steering on a keyboard is in hand.
    this.modern = modern;
    this.tank = false;
    this.at = max(
      0,
      this.steps.findIndex((s) => s.stage === from),
    );
    this.live = false; // true while an exam round is fought
    this.done = false;
    this.phase = 0; // 0: watch, 1: your turn
    this.exam = { won: 0, rounds: STAGES[EXAM].drills.length, time: 0 };
    this.guide = new Guide(); // the hologram that shows each move
    this.eye = { x: 0, y: 0, z: 0 }; // the mark on the exam's enemy
  }
  get step() {
    return this.steps[this.at];
  }
  get stage() {
    return this.step.stage;
  }
  get part() {
    return this.step.part;
  }
  get parts() {
    return this.step.parts;
  }
  get share() {
    return this.done ? 1 : min(1, this.n / this.step.need);
  }
  // What the guide has down, what it has tapped, and which way it pushes.
  get held() {
    return this.guide.play.held;
  }
  get taps() {
    return this.guide.play.taps;
  }
  get dir() {
    return this.guide.on ? this.guide.play.dir(this.tank) : 0;
  }
  // The strip of keys for the drill: a new list only when it changes. Between
  // two showings, what was shown last.
  get keys() {
    const g = this.guide,
      tape = (g.tape && g.last) || g.tape || this.tape;
    if (!tape) return NONE;
    return strip(
      tape,
      this.tank,
      g.on ? g.play.flip : tape.from === "lane" ? -1 : 1,
    );
  }
  // Tags are only in play while the course is about them.
  get turf() {
    return this.step.spot === "tag";
  }
  begin(sim) {
    const [, d, a, e] = sim.team;
    this.was = sim.team.map((b) => b.build);
    this.rest = 0;
    // Nothing lies about: its light would hide the holograms, and a find
    // would take the place of what a drill hands out.
    for (const q of sim.drops) q.ready = Infinity;
    for (const b of [d, e]) if (b) ((b.hp = 0), (b.holo = 1)); // whoever the course puts in front of you
    this.guide.take(a, { kind: "BAT", tier: 0 });
    this.enter(sim, true);
  }
  // Nothing of the course is left on a skater for the match after it.
  end(sim) {
    sim.team.forEach((a, i) => {
      if (a.build && a.build.holo) a.build = this.was[i];
    });
  }
  enter(sim, picked = false) {
    const s = this.step,
      p = sim.player,
      [, d, , e] = sim.team;
    if (!s.part && (picked || astray(p))) this.warp(sim);
    this.n = 0;
    this.done = this.fast = false;
    // Still at the speed they came with.
    this.early = !!s.fresh && p.speed > COURSE.slow;
    this.own = 0; // and seconds they have pushed since
    this.once = false; // a move wanted twice has been done once
    this.sought = false; // the player has asked to see it again
    this.live = !!s.fight;
    this.pause = 0; // seconds until an exam enemy that stands may swing again
    this.bide = 0; // and how long it has stood there
    this.phase = s.fight ? 1 : 0;
    this.away = this.late = this.wait = this.hang = 0;
    this.idle = 0; // seconds since the player last got anywhere
    this.quiet = 0; // and since they last pressed something
    this.limit = COURSE.again;
    this.swing = COURSE.first;
    this.ask = false; // a showing is wanted, or on
    this.guide.stop(sim);
    this.tape = tapeOf(s, this);
    this.spot = s.fight ? this.eye : s.spot ? this.mark(sim, s.spot) : null;
    if (this.spot && this.spot.stand) this.stand(sim, this.spot.stand);
    // A lock kept after its drill would hide the enemy, and its red ring,
    // behind the player.
    if (s.did === "lock" || (this.at && this.steps[this.at - 1].did === "lock"))
      p.lock = null;
    if (s.arm) this.arm(p, true);
    if (s.hurt) {
      p.bag[3] = newSlot(p, "MEDKIT", 1);
      p.hp = Math.round(p.maxHp * COURSE.hurt);
    }
    if (s.stage === EXAM && !s.part) {
      p.hp = p.maxHp;
      p.power = POWER.max;
      p.fuel = tankOf(p);
    }
    if (!s.pair) leave(sim, e);
    if (s.foe) ((d.hp = 0), this.bring(sim, true));
    else leave(sim, d);
    sim.emit("step", p, null, s, this.at);
    this.show(sim);
    // The name of the stage does not stand over what it is about.
    if (!s.part) this.guide.wait = max(this.guide.wait, COURSE.title);
  }
  // A stage starts on the spawn, whole, if the player is somewhere odd or has
  // picked it. What they carry and what they have scored stays.
  warp(sim, at = spawns[0], yaw = 0) {
    const p = sim.player,
      { bag, hand, score, tally, intent } = p;
    if (p.move) sim.cancelAttack(p);
    sim.place(p, at, yaw, false, true);
    if (bag) Object.assign(p, { bag, hand, score, tally });
    p.intent = intent;
    sync(p);
    p.power = POWER.max;
    p.fuel = tankOf(p);
    p.speed = 0;
    sim.emit("warp", p);
  }
  // To where a drill on a wall or a rail is seen best, unless they stand there.
  stand(sim, [x, z, yaw]) {
    const p = sim.player;
    if (hypot(p.x - x, p.z - z) > COURSE.near || p.speed > COURSE.slow)
      this.warp(sim, { x, y: groundAt(x, z, 1), z }, yaw);
  }
  // The place for the drill: the one laid out for it, or else the nearest at
  // which the guide can show its move.
  mark(sim, what) {
    const p = sim.player,
      tape = this.guide.a && this.tape,
      set = tape && laid(what, sim),
      skip = [];
    if (set && (set.from = this.guide.plan(tape, set))) {
      const { tag } = set;
      if (tag) Object.assign(sim.goals.tags[tag.id], tag);
      return set;
    }
    for (;;) {
      const q = find(what, p, sim, skip);
      if (!q) return find(what, p, sim);
      // (`from`: where the guide is going to stand, for the camera.)
      if (!tape || tape.from !== what || (q.from = this.guide.plan(tape, q)))
        return q;
      skip.push(q.of);
    }
  }
  // Shows the move again now: a way of skating from the top, a fight once
  // more on the enemy.
  again(sim) {
    const g = this.guide;
    if (this.done || this.live || !this.tape || g.on) return;
    this.sought = true;
    if (this.loops && g.tape) g.hurry();
    else this.show(sim, true);
  }
  get loops() {
    return !this.step.foe && !this.step.once;
  }
  // Sends the guide to show the drill's move: over and over if it is a way of
  // skating, otherwise once.
  show(sim, now = false) {
    const s = this.step,
      g = this.guide,
      p = sim.player,
      own = p.bag[0];
    if (!this.tape || !g.a) return void (this.phase = 1);
    // It carries what the player has in hand, or else what they came with.
    const carry = g.a.build.loadout;
    carry.kind = p.gear || (own ? own.kind : "BAT");
    carry.tier = p.gear ? p.tier : own ? own.tier : 0;
    this.ask = true;
    this.waited = 0;
    if (!this.loops) this.phase = 0;
    g.show(sim, this.tape, {
      spot: this.spot,
      foe: s.foe ? sim.team[1] : null,
      other: s.pair ? sim.team[3] : null,
      loop: this.loops,
      stage: this,
      now,
    });
    // The screen turns to the marked spot first.
    if (s.spot && !now) g.wait = COURSE.turn;
  }
  // The guide plays its tape. A hologram enemy stands, with its guard up if
  // the drill asks for that; in the exam it thinks for itself, but does not
  // boost: one that does is gone half the time.
  intent(a, I, sim, dt) {
    const g = this.guide;
    if (g.intent(a, I)) return true;
    if (this.live && a === sim.team[1]) {
      botIntent(a, I, sim, dt);
      I.boost = false;
      const x = COURSE.exam[this.step.fight];
      if (x.stand) this.hold(sim, a, I, x, dt);
    } else stand(I, g.on ? g.stance === "guard" : !!this.step.guards);
    return true;
  }
  // The two that are met with heavies: with the player near one stands and
  // turns to face them, behind its guard (`guard`) but for its own swings, and
  // rests between two blows. Left standing for a while, it comes for them.
  hold(sim, a, I, x, dt) {
    const p = sim.player,
      off = wrap(angle(a, p) - a.yaw);
    if (a.move) {
      this.pause = x.pace;
      this.bide = 0;
    } else if ((this.pause -= dt) > 0)
      I.light = I.heavy = I.heavyHeld = I.gear = I.spin = I.signature = false;
    if (dist(a, p) > x.stand || a.mode !== "ground") return;
    if ((this.bide += dt) > x.bide) return;
    if (able(a)) a.yaw = wrap(a.yaw + max(-x.turn * dt, min(x.turn * dt, off)));
    I.boost = I.push = I.jump = I.jumpHeld = I.dodge = I.reverse = false;
    I.aim = null;
    I.steer = 0;
    // (With the guard down for a heavy: together they are the launcher.)
    I.brake = x.guard && !(I.light || I.heavy || I.heavyHeld);
    I.rest = true;
  }
  // Where the enemy could stand, the best place first: in front of the player,
  // on open ground. Without room for a while, a worse place will do.
  places(sim) {
    const all = this.scan(sim, 1, false);
    if (all.length || this.late < COURSE.loose) return all;
    for (const far of COURSE.loosely) {
      const more = this.scan(sim, far, true);
      if (more.length) return more;
    }
    return all;
  }
  scan(sim, far, loose) {
    const p = sim.player,
      at = this.step.at || LESSON,
      wide = this.step.pair ? at.wide : 0,
      all = [];
    for (let i = 0; i < 16; i++) {
      const t =
          p.yaw +
          (at.off || 0) +
          ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 8,
        x = p.x + sin(t) * at.stand * far,
        z = p.z + cos(t) * at.stand * far,
        y = groundAt(x, z, p.y + 0.6),
        // (To somebody right up against a wall the wide line does not show it.)
        open = min(
          clearance(p.x, p.y + 1, p.z, x, y + 1, z, 0.6),
          clearance(p.x, p.y + 1, p.z, x, y + 1, z, 0),
        ),
        v = open - abs(y - p.y) * COURSE.climb - i * COURSE.aside,
        mid = { x, y, z, yaw: Math.atan2(p.x - x, p.z - z), v };
      if (!(loose || v > -1) || !free(mid)) continue;
      if (!wide) {
        all.push(mid);
        continue;
      }
      // Two, either side of there, on the same ground.
      const [one, two] = [1, -1].map((s) => {
        const ox = x + cos(t) * wide * s,
          oz = z - sin(t) * wide * s,
          oy = groundAt(ox, oz, y + 0.6);
        return {
          x: ox,
          y: oy,
          z: oz,
          yaw: Math.atan2(p.x - ox, p.z - oz),
          v,
          ok:
            loose ||
            (abs(oy - y) < 0.5 &&
              clearance(x, y + 1, z, ox, oy + 1, oz, 0.5) === 1),
        };
      });
      if (one.ok && two.ok && free(one) && free(two))
        all.push(Object.assign(one, { mid, other: two }));
    }
    return all.sort((a, b) => b.v - a.v);
  }
  // Stands the enemy there, or at the best of those places; `fresh`: as good
  // as new. False if there is no room.
  bring(sim, fresh, at = this.places(sim)[0]) {
    const [, d, , e] = sim.team;
    if (!at) return false;
    this.put(sim, d, at, fresh);
    if (at.other && e) this.put(sim, e, at.other, fresh);
    this.away = this.late = 0;
    return true;
  }
  put(sim, d, at, fresh) {
    const kind = this.step.fight,
      x = kind && COURSE.exam[kind],
      who = kind
        ? {
            kind,
            name: this.step.name,
            hp: x.hp,
            mods: { guard: x.chip ?? 1 },
          }
        : DUMMY;
    if (fresh || !d.hp) {
      // Practice swings are slow enough to read; the exam is for real.
      d.build = kind
        ? {
            ...foeBuild(who, d.id, x.rank, sim.random),
            soft: x.light,
            cover: x.guard,
            holo: 1,
          }
        : { windup: LESSON.windup, holo: 1 };
      sim.place(d, at, at.yaw, true, true);
    } else {
      if (d.move) sim.cancelAttack(d);
      d.x = d.px = at.x;
      d.y = d.py = at.y;
      d.z = d.pz = at.z;
      d.yaw = at.yaw;
      d.vx = d.vy = d.vz = 0;
      d.rail = null;
      d.mode = "ground";
    }
    sim.emit("arrive", d, null, who);
    sim.emit("rez", d, null, null, 1);
  }
  // What the player is handed, and kept in.
  arm(p, fresh) {
    if (this.step.arm === "own") {
      const own = (p.bag[0] ||= newSlot(p, "BAT", 0, true));
      if (fresh || own.uses < 2 || (!p.gear && !p.move && !p.shot.live))
        ready(p, 0);
      return;
    }
    const ring = p.bag[1];
    if (fresh || !ring || ring.kind !== "BOOMERANG") {
      if (p.shot.live && !fresh) return;
      p.bag[1] = newSlot(p, "BOOMERANG", 0);
      if (fresh && p.bag[0]) ready(p, 0);
      else sync(p);
    } else if (ring.uses < 2) {
      ring.uses = ring.max;
      sync(p);
    }
  }
  event(sim, type, a, b, data, n) {
    this.guide.event(sim, type, a, b, data, n);
    const on = DID[this.step.did].on;
    if (!on || this.done || type === "step") return;
    seen.type = type;
    seen.a = a;
    seen.b = b;
    seen.data = data;
    seen.n = n;
    this.count(on(this, sim, seen, sim.player));
    // Right once: the screen says that it is wanted again.
    if (this.step.twice && this.n === 1 && !this.once) {
      this.once = true;
      sim.emit("more", sim.player, null, this.step);
    }
  }
  count(n) {
    if (n > 0) this.idle = 0;
    this.n += n;
  }
  tick(sim, dt) {
    const p = sim.player,
      s = this.step,
      g = this.guide,
      each = DID[s.did].each;
    // Nobody fails the course.
    p.hp = max(p.hp, p.maxHp * COURSE.health);
    if (s.power) {
      p.power = max(p.power, POWER.max * COURSE.power);
      p.fuel = max(p.fuel, tankOf(p) * COURSE.power);
      p.dry = false;
    }
    if (s.stage === EXAM) this.exam.time += dt;
    if (this.done) {
      if ((this.rest -= dt) > 0) return;
      // A stage is over once the player is down again; and nobody is taken to
      // the next place out of the air.
      const to = this.steps[this.at + 1];
      if (
        (s.part === s.parts - 1 || (to && to.spot)) &&
        airborne(p) &&
        this.hang < COURSE.land
      )
        return void (this.hang += dt);
      return this.next(sim);
    }
    if (this.early) this.settle(p, dt);
    if (each) this.count(each(this, sim, dt, p));
    if (s.arm) this.arm(p, false);
    if (s.hurt && !p.bag[3] && this.n < s.need)
      p.bag[3] = newSlot(p, "MEDKIT", 1);
    if (s.spot === "tag") tagTick(sim);
    g.tick(sim, dt);
    // Asked for, and no room for it: the screen says so.
    if (this.sought && (g.on || g.none || !g.tape)) {
      this.sought = false;
      if (!g.on) sim.emit("cramped", p);
    }
    const I = p.intent;
    if (
      I.light ||
      I.heavy ||
      I.heavyHeld ||
      I.dodge ||
      I.parry ||
      I.brake ||
      I.gear ||
      I.spin ||
      I.signature ||
      I.jump ||
      I.lock ||
      I.slot
    )
      this.quiet = 0;
    else this.quiet += dt;
    if (this.n >= s.need - 1e-6) return this.pass(sim);
    if (s.foe) this.foes(sim, dt);
    if (this.live) return;
    if (this.loops) this.loop(sim);
    else this.turns(sim, dt);
  }
  // The player's speed is their own once they have seen the move, or have
  // pushed for a while in this drill.
  settle(p, dt) {
    if (p.intent.push) this.own += dt;
    if (this.phase || this.own > COURSE.own) this.early = false;
  }
  // A way of skating: shown until it is done. The first showing is to watch.
  loop(sim) {
    const g = this.guide;
    if (!this.phase && (this.n > 0 || !g.tape || g.stuck || g.shown > +g.on))
      this.phase = 1;
    // The screen may have changed how skaters stop.
    const tape = tapeOf(this.step, this);
    if (tape !== this.tape && !g.on) {
      this.tape = tape;
      this.show(sim);
    }
  }
  // A move on the enemy: shown once, then it is the player's turn, and shown
  // again when they get nowhere.
  turns(sim, dt) {
    const g = this.guide,
      p = sim.player,
      d = sim.team[1],
      s = this.step;
    if (this.ask) {
      if (g.tape && !g.on && (this.waited += dt) > COURSE.patience) g.stop(sim);
      if (g.tape) return;
      this.ask = false;
      this.phase = 1;
      this.idle = 0;
      this.swing = COURSE.first;
      if (s.foe && d.hp) d.hp = d.maxHp;
      sim.emit("turn", p, null, s, this.at);
      return;
    }
    this.idle += dt;
    if (
      this.idle > this.limit &&
      this.quiet > COURSE.quiet &&
      !p.move &&
      !p.hitT &&
      !p.shot.live &&
      (!s.foe || able(d))
    ) {
      this.limit = COURSE.next;
      this.show(sim);
    }
  }
  // The enemy, or both: there, whole, within reach, and facing the player.
  foes(sim, dt) {
    const p = sim.team[0],
      d = sim.team[1],
      e = sim.team[3],
      s = this.step,
      g = this.guide,
      two = s.pair && e;
    // No room, or the player is in the air: looks again until there is.
    if (!d.hp || (two && !e.hp)) {
      this.late += dt;
      if ((this.wait -= dt) > 0) return;
      this.wait = COURSE.retry;
      this.bring(sim, true);
      return;
    }
    if (this.live) {
      this.eye.x = d.x;
      this.eye.y = d.y;
      this.eye.z = d.z;
      d.plateT = FOE.rest; // plating once cracked does not mend here
      const x = COURSE.exam;
      if (
        dist(p, d) < x.leash &&
        !(!airborne(p) && !airborne(d) && abs(p.y - d.y) > COURSE.level)
      )
        this.away = this.late = 0;
      else if ((this.away += dt) > x.after) {
        this.late += dt;
        this.bring(sim, false);
      }
      return;
    }
    if (d.hp < d.maxHp * COURSE.heal) d.hp = d.maxHp;
    if (two && e.hp < e.maxHp * COURSE.heal) e.hp = e.maxHp;
    if (g.on) return;
    if (able(d)) d.yaw = angle(d, p);
    if (two && able(e)) e.yaw = angle(e, p);
    // Out of reach, or on another level: it comes to the player.
    const far = (s.at && s.at.far) || (s.swings ? LESSON.reach : LESSON.bring);
    if ((apart(p, d, far) || (two && apart(p, e, far))) && !p.hitT && !d.move) {
      if ((this.away += dt) > COURSE.fetch) {
        this.away = 0;
        this.bring(sim, false);
      }
    } else this.away = 0;
    if (s.swings && !g.tape) this.swingAt(sim, d, p, dt);
  }
  // Slow, honest swings to practise on.
  swingAt(sim, d, p, dt) {
    this.swing -= dt;
    if (this.swing > 0 || !able(d) || dist(d, p) > LESSON.reach) return;
    this.swing = LESSON.swing;
    swing(sim, d, p);
  }
  pass(sim) {
    const s = this.step;
    if (s.fight) {
      this.exam.won++;
      sim.emit("derez", sim.team[1], null, null, 1);
    }
    this.close(sim, s.fight ? COURSE.exam.rest : LESSON.rest);
    sim.emit("learned", sim.player, null, s, this.at);
  }
  skip(sim) {
    if (!this.done) this.close(sim, 0);
  }
  // The drill is over; `rest` seconds to the next.
  close(sim, rest) {
    this.done = true;
    this.live = this.ask = false;
    this.phase = 1;
    this.rest = rest;
    this.guide.stop(sim);
  }
  next(sim) {
    const s = this.step;
    if (this.at === this.steps.length - 1) {
      leave(sim, sim.team[1]);
      return sim.finish(sim.player);
    }
    if (s.part === s.parts - 1)
      sim.emit("stage", sim.player, null, STAGES[s.stage], s.stage);
    this.at++;
    this.enter(sim);
  }
}
const apart = (p, d, far) =>
  dist(p, d) > far ||
  (!airborne(p) && !airborne(d) && abs(p.y - d.y) > COURSE.level);
// Too high up, or too far out, for a stage to start there.
const astray = (p) =>
  p.y > baseAt(p.x, p.z) + COURSE.high || dist(p, spawns[0]) > COURSE.far;
// A hologram enemy that is not needed goes.
function leave(sim, d) {
  if (!d || !d.hp) return;
  d.hp = 0;
  sim.emit("derez", d, null, null, 1);
}
// Not on a launch pad: nobody stands there for long. And not inside a
// building, which a player right up against its wall cannot see into.
const free = (at) =>
  abs(at.x) < LIMIT - 1 &&
  abs(at.z) < LIMIT - 1 &&
  !onPad(at.x, at.y, at.z) &&
  !blocker(at);
const onPad = (x, y, z) =>
  pads.some((q) => hypot(x - q.x, z - q.z) < q.r + 0.3 && abs(y - q.y) < 0.6);
const airborne = (p) => p.mode !== "ground";
// Weapon slot `i` of the player full, and in hand. (Not equip(): that puts a
// weapon already in hand away, and a refill alone does not reach the hand.)
function ready(p, i) {
  const s = p.bag[i];
  s.uses = s.max;
  s.cool = 0;
  p.hand = i;
  sync(p);
}
// Tags count here as in a match, but only the player takes any.
function tagTick(sim) {
  const p = sim.player;
  for (const t of sim.goals.tags)
    if (t.owner !== p && touches(t, p)) {
      t.owner = p;
      sim.emit("tag", p, null, t, 1);
    }
}
// The place laid out by hand for a drill in this arena (COURSE.sets), as find()
// gives one, with where the player is to `stand`; null if there is none.
function laid(what, sim) {
  const set = COURSE.sets[map.id] && COURSE.sets[map.id][what];
  if (!set) return null;
  const [x, y, z] = set.mark;
  if (what === "rail") {
    const of = rails.find((r) => {
      const a = hypot(r.ax - x, r.az - z),
        b = hypot(r.bx - x, r.bz - z);
      return a + b < hypot(r.ax - r.bx, r.az - r.bz) + 0.1;
    });
    return of ? { of, x, y, z, stand: set.stand } : null;
  }
  const [nx, nz] = set.face,
    of = boxes.find(
      (b) => !b.base && abs(x - nx - b.x) <= b.hx && abs(z - nz - b.z) <= b.hz,
    );
  if (!of) return null;
  const q = { ...set, of, x, y, z, nx, nz, low: baseAt(of.x, of.z) };
  if (what === "tag") {
    const t = sim.goals.tags.find((t) => t.kind === "wall");
    if (!t) return null;
    q.kind = t.kind;
    // Its ring lies on the wall, half a metre out from where the tag is.
    q.tag = { id: t.id, x: x - nx * COURSE.inset, y, z: z - nz * COURSE.inset };
  }
  return q;
}
// The nearest good place to try something. A wall, rail or tag comes with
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
  else if (what === "tag") {
    // The ones on a wall, on the side the player is on.
    for (const t of tags) {
      if (t.kind !== "wall") continue;
      const b = boxes.find(
        (q) =>
          !q.base &&
          abs(t.x - q.x) <= q.hx + 0.1 &&
          abs(t.z - q.z) <= q.hz + 0.1,
      );
      if (!b) continue;
      const along = b.hx > b.hz,
        s = along ? Math.sign(p.z - b.z) || 1 : Math.sign(p.x - b.x) || 1;
      offer(
        along ? t.x : b.x + s * b.hx,
        t.y,
        along ? b.z + s * b.hz : t.z,
        0,
        {
          of: b,
          nx: along ? 0 : s,
          nz: along ? s : 0,
          low: baseAt(t.x, t.z),
          kind: t.kind,
        },
      );
    }
  }
  return best;
}
