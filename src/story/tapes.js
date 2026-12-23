// What the hologram guide shows, as plain data. A tape says where a showing
// starts and then lists cues, which come up in order, one a tick at most. A
// cue first waits for its `when`, if it names one (for `within` seconds, or
// GUIDE.patience; then the showing is given up), and then `wait` seconds
// more. Then it works the controls, which carry the names the HUD uses: move,
// boost, guard, jump, light, heavy, dodge, parry, gear, special, spin, item,
// lock, swap.
//   hold   press and keep down       drop    let go
//   tap    press for a moment        aim     where `move` points, in radians
//   foe    ask the hologram enemy            left of the way it started
//          to "swing", "guard" or    turn    radians a second by which that
//          "stand"                           keeps turning
//   count  start counting from here
// Beside the player a tape may be mirrored: its turns go across what the
// player sees if there is room, the other way if not.
// The showing is over when the last cue has come up. `did` names what the
// guide must have done by then and `need` how much of it, counted exactly as
// for the player. `from` picks the start: "lane" (open ground beside the
// player, `run` metres of it), "wall", "rail" and "pad" (the marked spot) or
// "foe" (beside the hologram enemy, which takes the stance `foe`). `or` names
// the tape to show where there is no room for this one. A showing may take
// `time` seconds, or GUIDE.time. `kit` is what the guide is handed for it:
// `item`, a power-up for its bag, and `hp`, the share of its health it has.
import { MOVE, GUIDE } from "../core/config.js";
import { baseAt } from "../core/world.js";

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
    each: (c, sim, dt, a) => (a.boosting && a.speed > MOVE.push ? dt : 0),
  },
  stop: { each: (c, sim, dt, a) => (a.speed < 3 ? dt : 0) },
  dash: { on: by("dash") },
  burst: { on: by("burst") },
  kick: { on: by("kick") },
  grind: { each: (c, sim, dt, a) => (a.mode === "grind" ? dt : 0) },
  roof: {
    each: (c, sim, dt, a) =>
      c.flown && a.mode === "ground" && a.y > baseAt(a.x, a.z) + 2.5 ? 1 : 0,
    on: (c, sim, e, a) => {
      if (e.type === "pad" && e.a === a) c.flown = true;
      return 0;
    },
  },
  combo: { on: by("hit", (e) => e.a.combo >= 3) },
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
  slip: { on: by("slip") },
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
  special: { on: by("swing", (e) => e.data.id === e.a.prof.signature) },
  // The same, but it has to land.
  sig: { on: by("hit", (e) => e.data.id === e.a.prof.signature) },
  spin: { on: by("hit", (e) => e.data.id === "spin") },
  // A charged heavy that went through a guard.
  crush: {
    on: by("hit", (e) => e.data.heavy && e.b.guard && e.a.charge > 0.6),
  },
  // A blow taken on the guard.
  block: { on: (c, sim, e, a) => (e.type === "block" && e.b === a ? 1 : 0) },
  use: { on: by("use") },
  lock: { each: (c, sim, dt, a) => (a.lock ? dt : 0) }, // seconds locked on
  tag: { on: by("tag") },
  scrap: { on: by("scrap") },
  ko: { on: by("ko") },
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
  // Standing well above the street.
  high: (p) => p.a.mode === "ground" && p.a.y > baseAt(p.a.x, p.a.z) + 2.5,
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
  // In a narrow street: straight off.
  sprint: {
    from: "lane",
    run: 26,
    cues: [
      { hold: ["move"] },
      { wait: 0.3, hold: ["boost"] },
      { wait: 0.85, drop: ["boost"] },
      { wait: 0.15 },
    ],
    did: "boost",
    need: 0.8,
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
      { when: "still", wait: 0.6, drop: ["guard"] },
    ],
    did: "stop",
    need: 0.3,
  },
  // A jump, and a second press in the air.
  dash: {
    from: "lane",
    run: 24,
    cues: [
      { hold: ["move"] },
      { wait: 0.4, tap: ["jump"] },
      { when: "air", wait: 0.3, tap: ["jump"] },
      { when: "ground", wait: 0.1, drop: ["move"], hold: ["guard"] },
      { wait: 0.5 },
    ],
    did: "dash",
    need: 1,
  },
  // Guard and a turn together at speed; letting go of guard is the burst.
  slide: {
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
  // Along the wall, a jump at it, and a second jump to kick off.
  wall: {
    from: "wall",
    cues: [
      { hold: ["move"] },
      { when: "mark", tap: ["jump"], within: 3 },
      { when: "wall", wait: 0.4, tap: ["jump"], within: 0.5 },
      { wait: 0.45 },
    ],
    did: "kick",
    need: 1,
  },
  // In line with the rail, a hop onto it, and off its far end.
  grind: {
    from: "rail",
    cues: [
      { hold: ["move"] },
      { when: "mark", tap: ["jump"], within: 3 },
      { when: "rail", within: 1 },
      { when: "air", wait: 0.1, within: 4 },
    ],
    did: "grind",
    need: 0.6,
  },
  // Onto the pad, through the air, and a stop on the roof. It ends standing
  // up there, also where a second pad has thrown it on to a higher one.
  pad: {
    from: "pad",
    cues: [
      { hold: ["move"] },
      { when: "air", drop: ["move"], within: 2 },
      { when: "ground", hold: ["guard"], within: 5 },
      { wait: 0.7 },
      { when: "high", wait: 0.3, within: 3 },
    ],
    did: "roof",
    need: 1,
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
