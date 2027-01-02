// The districts: nineteen wards that the eight crews hold, won one Coil Duel at a
// time, with your own emblem over them. Now and then a crew comes for one of them.
// Four bosses keep a piece of the very first pair of Coils, and with all four Dez
// puts it together. Pure functions over the save, like the rest of src/progress.
//
// As for Crossover (docs/CROSSOVER-LEGAL.md), what happens in one of these duels
// changes only the ward, your side and what you own. Nobody else gets stronger,
// looks or talks differently for it, and a crew's visit comes by counting duels.
import { CLAIM, WAR } from "../core/config.js";
import { CREW_LIST, holderOf } from "../story/crews.js";
import { WARDS } from "../maps/town.js";
import { isOpenCrew, isBeaten } from "./save.js";
import { member, keyOf } from "./crossover.js";
import { rankFor } from "./wars.js";
import { filled, noStats, pointsAt } from "./stats.js";

const clamp = (x) => Math.min(1, Math.max(0, x));
// Every ward that somebody holds, in the order of the crews.
export const HELD = CREW_LIST.flatMap((k) => k.wards);
export const wardName = (id) =>
  WARDS.find((w) => w.id === id).name.replace(/^the /, "");

// ------------------------------------------------------------------- emblem
// Signs to choose from, on a field of 100 by 100 and by the even-odd rule.
const disc = (x, y, r) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
export const MARKS = {
  wheel: {
    name: "Wheel",
    path:
      disc(50, 50, 44) + disc(50, 50, 30) + disc(50, 50, 20) + disc(50, 50, 8),
  },
  bolt: {
    name: "Bolt",
    path: "M62 4L18 56L44 56L34 96L82 40L55 40Z",
  },
  star: {
    name: "Star",
    path: "M50 4L62 37L97 38L69 59L79 93L50 73L21 93L31 59L3 38L38 37Z",
  },
  wing: {
    name: "Wing",
    path: "M4 30L96 12L80 34L88 34L68 52L75 53L52 69L58 71L28 84L34 64L14 62L26 48Z",
  },
  flame: {
    name: "Flame",
    path: "M54 3L76 34L74 48L86 42L84 70L66 95L34 95L15 70L18 46L34 24L36 44L48 30ZM50 58L36 76L44 88L57 88L65 76L58 66L54 70Z",
  },
  stairs: {
    name: "Stairs",
    path: "M8 92L8 70L30 70L30 48L52 48L52 26L74 26L74 6L94 6L94 92ZM26 84L84 84L84 46L70 46L70 62L48 62L48 76L26 76Z",
  },
  peak: {
    name: "Peak",
    path: "M50 8L96 88L72 88L50 50L28 88L4 88ZM50 62L65 88L35 88Z",
  },
  cat: {
    name: "Cat",
    path: "M12 8L36 26L64 26L88 8L92 60L70 90L30 90L8 60ZM28 48L44 56L30 62ZM72 48L56 56L70 62ZM44 72L56 72L50 79Z",
  },
  wave: {
    name: "Wave",
    path: "M4 74C4 36 30 12 62 14C84 16 96 32 92 48C86 36 70 34 62 44C54 56 66 70 96 68L96 90L4 90ZM20 78L60 79C46 70 40 54 46 38C30 44 20 60 20 78Z",
  },
  eye: {
    name: "Eye",
    path:
      "M2 50L28 24L72 24L98 50L72 76L28 76Z" +
      disc(50, 50, 19) +
      disc(50, 50, 9),
  },
};
export const INKS = {
  sun: "#ffc029",
  sky: "#19e3f2",
  rose: "#ff3f9e",
  leaf: "#7dff6a",
  fire: "#ff6a2a",
  grape: "#a06bff",
  bone: "#fff1cf",
  blood: "#ff3040",
};
const box = (a, b) => `M${a} ${a}L${b} ${a}L${b} ${b}L${a} ${b}Z`;
// What goes round it. Each of the four relics brings one, and the last duel gold.
export const FRAMES = {
  none: { name: "None", path: "" },
  lamp: {
    name: "Rook's lamp",
    color: "#ff5ad0",
    path: disc(50, 50, 49) + disc(50, 50, 44),
  },
  buoy: {
    name: "Sump's buoy",
    color: "#ffb35c",
    path: "M30 1L70 1L99 30L99 70L70 99L30 99L1 70L1 30ZM32 7L7 32L7 68L32 93L68 93L93 68L93 32L68 7Z",
  },
  cord: {
    name: "Kaze's cord",
    color: "#ff9fc0",
    path: "M50 0L100 50L50 100L0 50ZM50 8L8 50L50 92L92 50Z",
  },
  chain: {
    name: "Magnus' chain",
    color: "#19e3f2",
    path:
      box(1, 99) +
      box(7, 93) +
      box(1, 20) +
      box(80, 99) +
      "M80 1L99 1L99 20L80 20ZM1 80L20 80L20 99L1 99Z",
  },
  zero: {
    name: "Pair Zero",
    color: "#ffd75a",
    path:
      disc(50, 50, 49) +
      disc(50, 50, 45.5) +
      disc(50, 50, 42.5) +
      disc(50, 50, 41),
  },
};

// ------------------------------------------------------------------- relics
// Pieces of Pair Zero, which Dez built before the first eight and took apart again.
export const RELICS = [
  {
    id: "lamp",
    crew: "district",
    name: "The pilot lamp",
    look: { finish: "neon", trail: "dusk", mod: "redline" },
    kind: "ace",
    fit: { wheels: "slicks", motor: "storm" },
    say: "You want the little light? It has been on for nine years. Come and blow it out.",
    after: "Take it. It was never mine. It only ever lit the way home.",
  },
  {
    id: "buoy",
    crew: "drain",
    name: "The float valve",
    look: { finish: "toxic", trail: "venom", mod: "grips" },
    kind: "brute",
    fit: { frame: "girder", boots: "hammers" },
    say: "It washed up by my foot and I kept it. That is how everything gets here.",
    after: "Well. Now it washes up by yours.",
  },
  {
    id: "cord",
    crew: "shrine",
    name: "The wound cord",
    look: { finish: "frost", trail: "mint", mod: "bells" },
    kind: "ace",
    fit: { frame: "feather", boots: "cloudstep" },
    say: "We have asked it questions for years. It only answers somebody who is moving.",
    after: "It hummed when you landed. Then it is yours.",
  },
  {
    id: "chain",
    crew: "harbor",
    name: "The drive chain",
    look: { finish: "gold", trail: "gilt", aura: "royal", mod: "full" },
    kind: "brute",
    fit: { wheels: "tarmac", frame: "tramline" },
    say: "I paid for this in a currency you have not heard of. You will pay more.",
    after: "Dez will know what to do with it. Dez always did. Go on.",
  },
];
// The last chapter: the one who built them all.
export const ZERO = {
  id: "zero",
  crew: "Nobody",
  arena: "district",
  name: "Dez",
  kind: "ace",
  bodies: [3, 1, 0, 2],
  look: {
    coils: "zero",
    top: "bone",
    legs: "coal",
    aura: "royal",
    trail: "gilt",
  },
  fit: {
    wheels: "tarmac",
    frame: "tramline",
    motor: "storm",
    boots: "cloudstep",
  },
  before: [
    "Lamp, valve, cord, chain. I never thought I would see these on one table again.",
    "Before the first eight there was a pair that was only for me. It was too fast. I took it apart, and gave four people a piece so nobody could put it back.",
    "You just did. So let me find out whether I was right to be afraid of it.",
    "I wear them, you take them off me. That is how we have always done it. Ready?",
  ],
  after: [
    "Ha! No. I was not right. They were only waiting for somebody who would not stop at the top.",
    "Pair Zero. They are yours. Bring them back with scratches on.",
  ],
};
const relicOf = (id) => RELICS.find((r) => r.id === id);

// --------------------------------------------------------------------- save
export const newTurf = () => ({
  mark: "wheel",
  ink: "sun",
  frame: "none",
  mine: [], // wards under your emblem
  call: "", // the one a crew has come for
  duels: 0, // finished since the last time that happened
  turn: 0, // how many times it did: it says whose turn it is
  on: "", // the ward one is defending right now
  lost: "", // lost by walking away, to be told at the table
  relics: [],
  zero: 0, // 1: Pair Zero is yours
});
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export function cleanTurf(s, raw) {
  const q = raw && typeof raw === "object" ? raw : {},
    t = newTurf(),
    list = (v, all) => all.filter((id) => Array.isArray(v) && v.includes(id));
  for (const [k, all] of [
    ["mark", MARKS],
    ["ink", INKS],
  ])
    if (typeof q[k] === "string" && own(all, q[k])) t[k] = q[k];
  t.mine = list(q.mine, HELD);
  t.relics = list(
    q.relics,
    RELICS.map((r) => r.id),
  );
  t.zero = q.zero === 1 && t.relics.length === RELICS.length ? 1 : 0;
  if (hasFrame(t, q.frame)) t.frame = q.frame;
  for (const k of ["call", "lost"]) if (HELD.includes(q[k])) t[k] = q[k];
  if (!t.mine.includes(t.call)) t.call = "";
  for (const k of ["duels", "turn"])
    t[k] = Number.isFinite(q[k]) && q[k] > 0 ? Math.floor(q[k]) : 0;
  // The page was closed in the middle of a defence.
  if (t.mine.includes(q.on)) lose(t, (t.lost = q.on));
  return t;
}
export const hasFrame = (t, id) =>
  id === "none" || t.relics.includes(id) || (id === "zero" && !!t.zero);
// What the emblem looks like: { mark, ink, frame, rim }.
export const emblemOf = (s) => ({
  mark: MARKS[s.turf.mark].path,
  ink: INKS[s.turf.ink],
  frame: FRAMES[s.turf.frame].path,
  rim: FRAMES[s.turf.frame].color,
});
function lose(t, ward) {
  t.mine = t.mine.filter((w) => w !== ward);
  if (t.call === ward) t.call = "";
}

// -------------------------------------------------------------------- duels
// Who stands up for a ward: one of the crew's three, and not who skates with you.
export function guardOf(s, ward) {
  const crew = holderOf(ward),
    n = crew.gang.length,
    from = crew.wards.indexOf(ward);
  for (let k = 0; k < n; k++) {
    const key = keyOf(crew.id, (from + k) % n);
    if (!s.cross.crew.includes(key)) return member(key);
  }
}
// "mine", "called", "open" or "shut" (the crew does not let you in yet).
export function wardState(s, ward) {
  const { turf } = s;
  if (turf.call === ward) return "called";
  if (turf.mine.includes(ward)) return "mine";
  return isOpenCrew(s, holderOf(ward).id) ? "open" : "shut";
}
const level = (rank) => WAR.names[rank < 0.25 ? 0 : rank < 0.55 ? 1 : 2];
const dare = (s, who, step, rival, claim) => {
  const rank = clamp(rankFor(s, who) + step);
  return {
    rival,
    claim,
    rank,
    level: level(rank),
    stats: filled(noStats(), pointsAt(s.avatars[who].level)),
  };
};
// The duel for a ward, whether you take it or keep it.
export function wardDuel(s, who, ward) {
  const state = wardState(s, ward);
  if (state !== "open" && state !== "called") return null;
  const m = guardOf(s, ward),
    { crew } = m;
  return dare(
    s,
    who,
    CLAIM.steps[crew.tier - 1],
    {
      name: m.name,
      crew: crew.name,
      arena: crew.id,
      kind: m.kind,
      bodies: [m.body, 0, 1, 2, 3],
      look: m.look,
      fit: {},
      say: state === "called" ? CLAIM.back : crew.creed,
    },
    { kind: state === "called" ? "keep" : "take", ward },
  );
}
// "mine", "open", or what is still missing: "boss" (beat them in the story) or "wards".
export function relicState(s, id) {
  const r = relicOf(id),
    crew = CREW_LIST.find((k) => k.id === r.crew);
  if (s.turf.relics.includes(id)) return "mine";
  if (!isBeaten(s, r.crew)) return "boss";
  return crew.wards.every((w) => s.turf.mine.includes(w)) ? "open" : "wards";
}
export function relicDuel(s, who, id) {
  if (relicState(s, id) !== "open") return null;
  const r = relicOf(id),
    crew = CREW_LIST.find((k) => k.id === r.crew);
  return dare(
    s,
    who,
    CLAIM.relic,
    {
      name: crew.boss,
      crew: crew.name,
      arena: crew.id,
      kind: r.kind,
      bodies: [CREW_LIST.indexOf(crew) % 4, 3, 1, 0, 2],
      look: r.look,
      fit: r.fit,
      say: r.say,
    },
    { kind: "relic", id },
  );
}
export const zeroState = (s) =>
  s.turf.zero
    ? "mine"
    : s.turf.relics.length === RELICS.length
      ? "open"
      : "shut";
export function zeroDuel(s, who) {
  if (zeroState(s) !== "open") return null;
  return dare(s, who, CLAIM.zero, ZERO, { kind: "zero" });
}
// Walking out of a defence loses the ward, as it loses a bet.
export function openClaim(s, { claim }) {
  s.turf.lost = "";
  s.turf.on = claim.kind === "keep" ? claim.ward : "";
}
// Ends it. Returns what came of it: { won, kind, ward, relic, volts }.
export function closeClaim(s, { claim }, won) {
  const t = s.turf,
    { kind, ward, id } = claim,
    out = { won, kind, ward, relic: id, volts: 0 };
  t.on = "";
  if (kind === "take" && won && !t.mine.includes(ward)) {
    t.mine.push(ward);
    out.volts = CLAIM.take * holderOf(ward).tier;
  } else if (kind === "keep") {
    if (won) out.volts = CLAIM.keep;
    else lose(t, ward);
    t.call = "";
  } else if (kind === "relic" && won && !t.relics.includes(id)) {
    t.relics.push(id);
    t.frame = id;
    out.volts = CLAIM.prize;
  } else if (kind === "zero" && won && !t.zero) {
    t.zero = 1;
    t.frame = "zero";
    for (const c of ["coils:zero", "title:zero"])
      if (!s.cosmetics.includes(c)) s.cosmetics.push(c);
    out.volts = CLAIM.last;
  }
  s.volts += out.volts;
  return out;
}
// After every finished duel, for parts or ground. Every few of them one of the crews
// comes for a ward it used to hold: they take turns, whoever the duels were against.
// Returns that ward, or "".
export function countDuel(s) {
  const t = s.turf;
  if (t.call || t.mine.length < CLAIM.safe || ++t.duels < CLAIM.every)
    return "";
  t.duels = 0;
  for (let k = 0; k < CREW_LIST.length; k++) {
    const crew = CREW_LIST[(t.turn + k) % CREW_LIST.length],
      held = crew.wards.filter((w) => t.mine.includes(w));
    if (!held.length) continue;
    t.call = held[t.turn % held.length];
    t.turn += k + 1;
    return t.call;
  }
  return "";
}
