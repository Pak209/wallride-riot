// What the hologram guide shows, as plain data. A tape says where a showing
// starts and then lists cues, which come up in order, one a tick at most. A
// cue first waits for its `when`, if it names one (for `within` seconds, or
// GUIDE.patience; then the showing is given up), and then `wait` seconds
// more. Then it works the controls, which carry the names the HUD uses: move,
// boost, guard, jump, light, heavy, dodge, parry, gear, special, spin, item,
// lock, swap, weapon (take the second weapon).
//   hold   press and keep down       drop    let go
//   tap    press for a moment        aim     where `move` points, in radians
//   foe    ask the hologram enemy            left of the way it started
//          to "swing", "guard" or    turn    radians a second by which that
//          "stand"                           keeps turning
//   count  start counting from here
//   about  seconds its `when` takes, if not the usual (ABOUT, below)
//   anyway the move is done: if what it waits for does not come `within`
//          that time, or something gets in the way, that is the end of it
// Beside the player a tape may be mirrored: its turns go to the right if
// there is room, the other way if not.
// The showing is over when the last cue has come up. `did` names what the
// guide must have done by then and `need` how much of it, counted exactly as
// for the player. `from` picks the start: "lane" (open ground beside the
// player, `run` metres of it), "wall", "tag" and "rail" (the marked spot)
// or "foe" (`reach` metres beside the hologram enemy, which takes the
// stance `foe`; between the two of them if there are two, and then `need` is
// for each). `or` names
// the tape to show where there is no room for this one. `cross`: to somebody
// standing still it is shown from the side: so many metres in front of them,
// starting so many metres before it is level with them. A showing may take
// `time` seconds, or GUIDE.time. `kit` is what the guide is handed for it:
// `item`, a power-up for its bag, `weapon`, a second weapon for it, and `hp`,
// the share of its health it has.
import { MOVE, START, GUIDE, COURSE } from "../core/config.js";
import { pushOf, dashesOf } from "../movement/skate.js";
import { baseAt } from "../core/world.js";
import { touches } from "../core/goals.js";

// What counts as having done a move. `a` is whoever is being watched, `c` what
// keeps their count: the lesson for the player, a showing for the guide.
const by = (type, test) => (c, sim, e, a) =>
  e.type === type && e.a === a && (!test || test(e, c)) ? 1 : 0;
const thrown = (e) => e.data.id === "ring" || e.data.id === "pellet";
export const DID = {
  skate: {
    each: (c, sim, dt, a) =>
      a.intent.push || a.intent.aim != null ? a.speed * dt : 0, // metres
  },
  boost: {
    each: (c, sim, dt, a) => (a.boosting && a.speed > pushOf(a) ? dt : 0),
  },
  // The same at a speed that only the full boost has.
  full: {
    each: (c, sim, dt, a) => (a.boosting && a.speed > MOVE.boost - 3 ? dt : 0),
  },
  // Faster than anybody is without the highest speed.
  past: {
    each: (c, sim, dt, a) => (a.speed > START.maxSpeed + 0.3 ? dt : 0),
  },
  // The second dash of one jump.
  twice: { on: by("dash", (e) => e.a.dashes < dashesOf(e.a) - 1) },
  // Higher up a wall than a beginner can ride.
  high: {
    each: (c, sim, dt, a) =>
      a.mode === "wall" && a.y > baseAt(a.x, a.z) + COURSE.tall ? 1 : 0,
  },
  // Down from speed by letting go or braking, not by running into a wall. A
  // speed brought along from before does not count (`early`, see Lesson).
  stop: {
    each: (c, sim, dt, a) => {
      if (a.speed > COURSE.fast && !c.early) c.fast = true;
      return c.fast &&
        a.speed < COURSE.slow &&
        (a.intent.rest || a.intent.brake)
        ? dt
        : 0;
    },
  },
  dash: { on: by("dash") },
  burst: { on: by("burst") },
  leap: { on: by("leap") }, // a boosted jump
  // On to a wall, then a kick off it.
  ride: {
    on: (c, sim, e, a) =>
      e.a === a && c.n < 2 && e.type === (c.n < 1 ? "wall" : "kick") ? 1 : 0,
  },
  grind: { each: (c, sim, dt, a) => (a.mode === "grind" ? dt : 0) },
  combo: { on: by("hit", (e) => e.a.combo >= COURSE.combo) },
  // A launcher, then a hit in the air.
  launch: {
    on: (c, sim, e, a) => {
      if (e.type !== "hit" || e.a !== a) return 0;
      if (e.data.id === "upper" && c.n < 1) return 1;
      return c.n >= 1 && (e.data.air || e.data.plunge) ? 1 : 0;
    },
  },
  parry: {
    on: (c, sim, e, a) =>
      (e.type === "parry" || e.type === "perfect") && e.a === a ? 1 : 0,
  },
  toll: { on: by("toll") },
  // A slip, then a hit back.
  riposte: {
    on: (c, sim, e, a) =>
      e.a !== a
        ? 0
        : c.n < 1
          ? +(e.type === "slip")
          : +(e.type === "hit" && c.n < 2),
  },
  gear: { on: by("hit", (e) => e.data.gear || thrown(e)) },
  // Only the boomerang in the second slot, going out or coming back.
  ring: {
    on: by("hit", (e) => e.data.id === "ring" && e.a.hand === 1),
  },
  dive: { on: by("hit", (e) => e.data.id === "dive" || e.data.id === "slam") },
  special: { on: by("swing", (e) => e.data.id === e.a.prof.signature) },
  // The same, but it has to land.
  sig: { on: by("hit", (e) => e.data.id === e.a.prof.signature) },
  spin: { on: by("hit", (e) => e.data.id === "spin") },
  // A charged heavy that went through a guard.
  crush: {
    on: by(
      "hit",
      (e) => e.data.heavy && e.b.guard && e.a.charge > COURSE.charge,
    ),
  },
  // A blow taken on the guard, or parried by whoever only tapped it.
  block: {
    on: (c, sim, e, a) =>
      (e.type === "block" && e.b === a) ||
      ((e.type === "parry" || e.type === "perfect") && e.a === a)
        ? 1
        : 0,
  },
  use: { on: by("use") },
  lock: { each: (c, sim, dt, a) => (a.lock ? dt : 0) }, // seconds locked on
  tag: { on: by("tag") },
  // Where a tag would be taken: the guide paints nothing.
  touch: {
    each: (c, sim, dt, a) => {
      for (const t of sim.goals.tags)
        if (t.kind === "wall" && a.mode === "wall" && touches(t, a)) return 1;
      return 0;
    },
  },
  // The hologram enemy is out, whoever or whatever finished it.
  ko: { on: (c, sim, e) => (e.type === "ko" && e.b === sim.team[1] ? 1 : 0) },
};

// What a cue may wait for. `p` is the showing: `p.a` the guide, `p.foe` the
// hologram enemy.
export const WHEN = {
  air: (p) => p.a.mode === "air",
  ground: (p) => p.a.mode === "ground",
  wall: (p) => p.a.mode === "wall",
  rail: (p) => p.a.mode === "grind",
  // Past the point its start was planned around: the wall begins, the rail is
  // a hop away.
  mark: (p) =>
    (p.a.x - p.mx) * Math.sin(p.yaw) + (p.a.z - p.mz) * Math.cos(p.yaw) >= 0,
  falling: (p) => p.a.mode === "air" && p.a.vy < 0,
  still: (p) => p.a.speed < 1,
  landed: (p) => p.a.landed, // its blow has landed
  charged: (p) => p.a.charge >= GUIDE.charge,
  slipped: (p) => p.a.counter > 0,
  // The enemy's blow is about to land.
  blow: ({ foe }) =>
    !!foe &&
    !!foe.move &&
    foe.mt < foe.move.w &&
    (foe.move.w - foe.mt) / foe.windup <= GUIDE.read,
  up: ({ foe }) => !!foe && foe.mode === "air",
};

export const TAPES = {
  // Skating: off, round in a turn, and back past the player.
  skate: {
    from: "lane",
    run: 10,
    cues: [
      { hold: ["move"] },
      { wait: 0.5, turn: 5 },
      { wait: 0.64, turn: 0 },
      { wait: 0.7 },
    ],
    did: "skate",
    need: 24,
    or: "weave",
  },
  // In a narrow street: a shorter way straight off, weaving.
  weave: {
    from: "lane",
    run: 17,
    cues: [
      { hold: ["move"] },
      { wait: 0.3, aim: 0.3 },
      { wait: 0.3, aim: -0.3 },
      { wait: 0.4, aim: 0 },
      { wait: 0.3 },
    ],
    did: "skate",
    need: 15,
  },
  // The same with boost held: further off, and faster back.
  boost: {
    from: "lane",
    run: 16,
    cues: [
      { hold: ["move"] },
      { wait: 0.3, hold: ["boost"] },
      { wait: 0.4, turn: 6 },
      { wait: 0.53, turn: 0 },
      { wait: 0.8, drop: ["boost"] },
      { wait: 0.25 },
    ],
    did: "boost",
    need: 1.6,
    or: "sprint",
  },
  // To somebody standing there, and in a narrow street: straight past or off.
  sprint: {
    from: "lane",
    run: 21,
    cross: [8, 9],
    cues: [
      { hold: ["move"] },
      { wait: 0.3, hold: ["boost"] },
      { wait: 0.7, drop: ["boost"] },
      { wait: 0.1 },
    ],
    did: "boost",
    need: 0.6,
  },
  // Rolling out with nothing held.
  stop: {
    from: "lane",
    run: 16,
    cues: [
      { hold: ["move"] },
      { wait: 0.6, drop: ["move"], count: true },
      { when: "still", wait: 0.7, within: 4 },
    ],
    did: "stop",
    need: 0.3,
  },
  brake: {
    from: "lane",
    run: 10,
    cues: [
      { hold: ["move"] },
      { wait: 0.6, drop: ["move"], hold: ["guard"], count: true },
      { when: "still", wait: 0.6, drop: ["guard"], about: 0.4 },
    ],
    did: "stop",
    need: 0.3,
  },
  // A jump, and a second press in the air.
  dash: {
    from: "lane",
    run: 24,
    cross: [8, 9],
    cues: [
      { hold: ["move"] },
      { wait: 0.4, tap: ["jump"] },
      { when: "air", wait: 0.3, tap: ["jump"] },
      { when: "ground", wait: 0.1, drop: ["move"] },
      { wait: 0.3 },
    ],
    did: "dash",
    need: 1,
  },
  twice: {
    from: "lane",
    run: 30,
    cross: [8, 9],
    cues: [
      { hold: ["move"] },
      { wait: 0.4, tap: ["jump"] },
      { when: "air", wait: 0.25, tap: ["jump"] },
      { wait: 0.35, tap: ["jump"] },
      { when: "ground", wait: 0.1, drop: ["move"] },
      { wait: 0.3 },
    ],
    did: "twice",
    need: 1,
  },
  // Boost and jump held together. It fades as it starts to come down.
  leap: {
    from: "lane",
    run: 12,
    cross: [8, 9],
    cues: [
      { hold: ["move"] },
      { wait: 0.3, hold: ["boost"] },
      { wait: 0.15, hold: ["jump"] },
      { when: "air", wait: 0.3, drop: ["jump", "boost"] },
      { when: "falling", within: 2 },
    ],
    did: "leap",
    need: 1,
  },
  // Three strokes, then guard and a turn together at speed; letting go of
  // guard is the burst.
  slide: {
    from: "lane",
    run: 14,
    cross: [8, 7.5],
    cues: [
      { hold: ["move"] },
      { wait: 0.75, hold: ["guard"], aim: 1.1 },
      { wait: 0.5, drop: ["guard"] },
      { wait: 0.35, drop: ["move"] },
      { wait: 0.1 },
    ],
    did: "burst",
    need: 1,
    or: "skid",
  },
  // In a narrow street: the same with a shorter way to it.
  skid: {
    from: "lane",
    run: 8,
    cues: [
      { hold: ["move"] },
      { wait: 0.4, hold: ["guard"], aim: 1.1 },
      { wait: 0.42, drop: ["guard"] },
      { wait: 0.25, drop: ["move"] },
      { wait: 0.1 },
    ],
    did: "burst",
    need: 1,
  },
  // Along the wall, jump held to ride it, and let go to kick off.
  wall: {
    from: "wall",
    cues: [
      { hold: ["move"] },
      { when: "mark", hold: ["jump"], within: 3 },
      { when: "wall", wait: 0.35, drop: ["jump"], within: 0.5 },
      { wait: 0.45 },
      { when: "ground", wait: 0.25, within: 1.2, about: 0.5, anyway: true },
    ],
    did: "ride",
    need: 2,
  },
  // And one that lasts, up to the roof.
  cling: {
    from: "wall",
    cues: [
      { hold: ["move"] },
      { when: "mark", hold: ["jump"], within: 3 },
      { when: "ground", wait: 0.2, within: 3, drop: ["jump"] },
      { wait: 0.3 },
    ],
    did: "high",
    need: 1,
  },
  // The same ride, through the tag on that wall.
  tag: {
    from: "tag",
    cues: [
      { hold: ["move"] },
      { when: "mark", hold: ["jump"], within: 3 },
      { when: "wall", wait: 0.35, drop: ["jump"], within: 0.5 },
      { wait: 0.45 },
      { when: "ground", wait: 0.25, within: 1.2, about: 0.5, anyway: true },
    ],
    did: "touch",
    need: 1,
  },
  // In line with the rail, a hop onto it, and off its far end.
  grind: {
    from: "rail",
    cues: [
      { hold: ["move"] },
      { when: "mark", tap: ["jump"], within: 3 },
      { when: "rail", within: 1 },
      { when: "air", wait: 0.1, within: 4, about: 0.9 },
    ],
    did: "grind",
    need: 0.7,
  },
  // Three light hits in a row.
  combo: {
    from: "foe",
    cues: [
      { wait: 0.2, tap: ["light"] },
      { when: "landed", wait: 0.22, tap: ["light"], within: 1 },
      { when: "landed", wait: 0.22, tap: ["light"], within: 1 },
      { when: "landed", wait: 0.6, within: 1 },
    ],
    did: "combo",
    need: 1,
  },
  // A heavy held until it is charged goes through a guard.
  crush: {
    from: "foe",
    foe: "guard",
    cues: [
      { wait: 0.5, hold: ["heavy"] },
      { when: "charged", drop: ["heavy"], within: 2 },
      { when: "landed", wait: 0.6, within: 1 },
    ],
    did: "crush",
    need: 1,
  },
  // Guard and heavy launch; a jump goes after them for a hit in the air.
  launch: {
    from: "foe",
    cues: [
      { wait: 0.2, hold: ["guard"] },
      { wait: 0.45, tap: ["heavy"] },
      { when: "landed", wait: 0.06, drop: ["guard"], tap: ["jump"], within: 1 },
      { when: "air", wait: 0.1, tap: ["light"], within: 0.5 },
      { when: "ground", wait: 0.4, within: 3 },
    ],
    did: "launch",
    need: 2,
  },
  // Off the ground, and heavy on the way down.
  dive: {
    from: "foe",
    cues: [
      { wait: 0.3, tap: ["jump"] },
      { when: "air", wait: 0.25, tap: ["heavy"], within: 0.5 },
      { when: "landed", wait: 0.6, within: 1 },
    ],
    did: "dive",
    need: 1,
  },
  // Guard held against a slow swing.
  guard: {
    from: "foe",
    cues: [
      { wait: 0.3, hold: ["guard"] },
      { wait: 0.4, foe: "swing" },
      { when: "blow", within: 4 },
      { wait: 0.7, drop: ["guard"] },
      { wait: 0.2 },
    ],
    did: "block",
    need: 1,
  },
  parry: {
    from: "foe",
    cues: [
      { wait: 0.4, foe: "swing" },
      { when: "blow", tap: ["parry"], within: 4 },
      { wait: 0.9 },
    ],
    did: "parry",
    need: 1,
  },
  // A dodge through the swing, then a hit back.
  dodge: {
    from: "foe",
    cues: [
      { wait: 0.4, foe: "swing" },
      { when: "blow", tap: ["dodge"], within: 4 },
      { when: "slipped", wait: 0.25, tap: ["light"], within: 0.5 },
      { when: "landed", wait: 0.5, within: 1 },
    ],
    did: "riposte",
    need: 2,
  },
  gear: {
    from: "foe",
    cues: [{ wait: 0.4, tap: ["gear"] }, { wait: 1.2 }],
    did: "gear",
    need: 1,
  },
  special: {
    from: "foe",
    cues: [{ wait: 0.4, tap: ["special"] }, { wait: 1.2 }],
    did: "sig",
    need: 1,
  },
  // The second weapon in hand, and thrown: a hit going out, one coming back.
  toss: {
    from: "foe",
    reach: 6,
    kit: { weapon: "BOOMERANG" },
    cues: [
      { wait: 0.3, tap: ["weapon"] },
      { wait: 0.45, tap: ["gear"] },
      { wait: 1.4 },
    ],
    did: "ring",
    need: 2,
  },
  // The shockwave.
  spin: {
    from: "foe",
    cues: [{ wait: 0.4, tap: ["spin"] }, { wait: 0.9 }],
    did: "spin",
    need: 1,
  },
  // Eyes on the hologram enemy.
  lock: {
    from: "foe",
    cues: [{ wait: 0.3, tap: ["lock"] }, { wait: 1.2 }],
    did: "lock",
    need: 1,
  },
  // Hurt, with first aid in the bag.
  item: {
    from: "lane",
    run: 1,
    kit: { item: "MEDKIT", hp: 0.4 },
    cues: [{ wait: 0.4, tap: ["item"] }, { wait: 0.8 }],
    did: "use",
    need: 1,
  },
};
// The controls a tape works, in the order it first touches them, and whether
// it turns.
for (const [name, t] of Object.entries(TAPES)) {
  t.name = name;
  t.keys = [];
  t.turns = t.cues.some((c) => c.turn || c.aim);
  for (const c of t.cues)
    for (const k of [...(c.hold || []), ...(c.tap || [])])
      if (!t.keys.includes(k)) t.keys.push(k);
}

// ---------------------------------------------------------------- the strip
// About how long each thing takes that a cue may wait for, to say for how
// long a control is held (test/course.test.js times it on the guide).
const ABOUT = {
  air: 0.03,
  ground: 0.6,
  wall: 0.1,
  rail: 0.25,
  mark: 0.4,
  falling: 0.6,
  still: 1,
  landed: 0.2,
  charged: 0.65,
  slipped: 0.05,
  blow: 0.45,
  up: 0.1,
};
// What a player would press for `tape`: at most four controls in the order
// they first come up, each { k, hold, n, join, note, t }: `hold` with the
// seconds `t` if it is held, `n` how often it is tapped, `join` if the one
// before is still down, and a `note` on `move`: "turn" if it turns or, on
// classic keys (`tank`), the keys pushed, "W A". `flip`: as the showing is
// mirrored. The same list every time, so a new one means a change.
const strips = new Map();
export function strip(tape, tank = false, flip = 1) {
  let all = strips.get(tape);
  if (!all) strips.set(tape, (all = [null, null, null, null]));
  const i = (tank ? 2 : 0) + (tape.turns && flip < 0 ? 1 : 0);
  return (all[i] ||= Object.freeze(lay(tape, tank, i % 2 ? -1 : 1)));
}
function lay(tape, tank, flip) {
  const out = [],
    since = {}; // when each control that is down went down
  let t = 0,
    aim = 0,
    push = "W";
  const up = (k) => {
      if (since[k] == null) return;
      const e = out.find((q) => q.k === k);
      e.t = Math.max(e.t, t - since[k]);
      delete since[k];
    },
    press = (k, tap) => {
      const last = out[out.length - 1];
      let e = out.find((q) => q.k === k);
      if (!e) {
        const join = !!last && since[last.k] != null;
        out.push((e = { k, hold: false, n: 0, join, note: "", t: 0 }));
      }
      if (tap) e.n++;
      else since[k] = t;
    };
  for (const c of tape.cues) {
    t += (c.about ?? (c.when ? ABOUT[c.when] : 0)) + (c.wait || 0);
    const by = c.turn || (c.aim != null ? c.aim - aim : 0),
      key = by * flip > 0 ? "A" : "D";
    if (c.aim != null) aim = c.aim;
    if (by && !push.includes(key)) push += " " + key;
    for (const k of c.drop || []) up(k);
    for (const k of c.hold || []) press(k, false);
    for (const k of c.tap || []) press(k, true);
  }
  for (const e of out) {
    up(e.k);
    e.hold = e.t >= GUIDE.hold;
    e.t = e.hold ? Math.round(e.t * 10) / 10 : 0;
    if (e.k === "move") e.note = tank ? push : tape.turns ? "turn" : "";
    Object.freeze(e);
  }
  return out.slice(0, 4);
}
