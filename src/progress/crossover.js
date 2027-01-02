// Crossover: who of the eight crews skates for you. One beats somebody in the
// street, does them one favour, and they are yours: one from each crew.
// Pure functions over the save, like the rest of src/progress.
//
// Kept apart on purpose, see docs/CROSSOVER-LEGAL.md: what you do to one skater
// never changes another. Everybody's numbers are written down here or in crews.js,
// and nobody has a rank that moves.
import { CROSS } from "../core/config.js";
import { CREW_LIST, lurking } from "../story/crews.js";
import { KINDS } from "../story/foes.js";
import { ROLES } from "../story/team.js";
import { friend, along } from "./friends.js";

const crewBy = (id) => CREW_LIST.find((k) => k.id === id);
export const keyOf = (crew, n) => crew + ":" + n;
// "shrine:0" as { crew, n, kind, name, body, look, role }, or null.
export function member(key) {
  const [id, n] = String(key).split(":"),
    crew = crewBy(id),
    one = crew?.gang[n];
  if (id === "own") return friend(key);
  if (!one || key !== keyOf(id, +n)) return null;
  const [kind, name] = one;
  return {
    key,
    crew,
    n: +n,
    kind,
    name,
    body: KINDS[kind].bodies[(CREW_LIST.indexOf(crew) + +n) % 4],
    look: { ...crew.wear },
    role: ROLES[kind],
  };
}
// What each kind asks for, once. `of`: what has to happen, see `favour`.
export const FAVOURS = {
  rookie: {
    text: "Win any match",
    say: "Win one for me. Any one. I will watch.",
  },
  flyer: {
    text: "Come first or second in a Trick Jam",
    say: "Show me you can fly. Top two in a Trick Jam.",
  },
  blocker: {
    text: "Parry " + CROSS.parries + " times in one match",
    say:
      "I stand where I am put. Parry " +
      CROSS.parries +
      " in one match and I will stand with you.",
  },
  slinger: {
    text: "Win a rush in the arena",
    say: "Be first at something. Win a rush.",
  },
  brute: {
    text: "Win a Coil Duel",
    say: "I need parts. Win a Coil Duel, and we talk.",
  },
  ace: {
    text: "Beat them once more",
    say: "That was luck. Do it again.",
  },
};
export const newCross = () => ({
  crew: [], // who skates for you, by key
  done: [], // whose favour is done: they come whenever you ask
  ask: "", // whose favour you are on
  gone: [], // went back to their old crew: beat them again
  call: "", // whose old crew wants them back just now
  played: 0, // crew cup matches since the last call
  turn: 0, // and how many calls there were: it says whose turn it is
});
export function cleanCross(s, raw) {
  const q = raw && typeof raw === "object" ? raw : {},
    list = (v) =>
      (Array.isArray(v) ? v : []).filter(
        (k, i, all) =>
          typeof k === "string" && member(k)?.crew.tier && all.indexOf(k) === i,
      ),
    c = newCross();
  c.done = list(q.done);
  c.gone = list(q.gone).filter((k) => c.done.includes(k));
  c.crew = list(q.crew).filter(
    (k, i, all) =>
      c.done.includes(k) &&
      !c.gone.includes(k) &&
      all.findIndex((o) => member(o).crew === member(k).crew) === i,
  );
  if (member(q.ask)?.crew.tier && !c.done.includes(q.ask) && beaten(s, q.ask))
    c.ask = q.ask;
  if (c.crew.includes(q.call)) c.call = q.call;
  for (const k of ["played", "turn"])
    c[k] = Number.isFinite(q[k]) && q[k] > 0 ? Math.floor(q[k]) : 0;
  return c;
}
const beaten = (s, key) => {
  const { crew, n } = member(key);
  return (s.street[crew.id] || []).includes(n);
};
// "mine", "called", "bench" (comes at once), "ask" (the favour is on), "ready" to be
// asked, "gone" or "new" (beat them in the street first).
export function standing(s, key) {
  const c = s.cross;
  if (c.call === key) return "called";
  if (c.crew.includes(key)) return "mine";
  if (c.gone.includes(key)) return "gone";
  if (c.done.includes(key)) return "bench";
  if (c.ask === key) return "ask";
  return beaten(s, key) ? "ready" : "new";
}
// Who of a crew does not stand in the street any more: beaten, and not gone back.
export const offStreet = (s, id) =>
  (s.street[id] || []).filter((n) => !s.cross.gone.includes(keyOf(id, n)));
// Who of a crew stands in the street, or -1: whoever you have something open with,
// else somebody you have not beaten.
export function waiting(s, crew) {
  const c = s.cross,
    wanted = crew.gang.findIndex((_, n) => {
      const key = keyOf(crew.id, n);
      return (
        c.gone.includes(key) || (c.ask === key && member(key).kind === "ace")
      );
    });
  return wanted >= 0 ? wanted : lurking(crew, offStreet(s, crew.id), s.matches);
}
// Asks somebody over. One favour at a time: another one replaces it.
export function askOver(s, key) {
  if (standing(s, key) !== "ready") return false;
  s.cross.ask = key;
  return true;
}
// Something the player did. Returns the key of whoever comes over for it, or "".
//   { type: "match", won, parries, rushes }   any match that paid
//   { type: "jam", place }  { type: "war", won }  { type: "street", key, won }
export function favour(s, deed) {
  const key = s.cross.ask,
    m = key && member(key);
  if (!m) return "";
  const ok = {
    rookie: deed.won === true,
    flyer: deed.type === "jam" && deed.place <= 2,
    blocker: deed.parries >= CROSS.parries,
    slinger: deed.rushes > 0,
    brute: deed.type === "war" && deed.won,
    ace: deed.type === "street" && deed.key === key && deed.won,
  }[m.kind];
  if (!ok) return "";
  s.cross.ask = "";
  s.cross.done.push(key);
  // If somebody of that crew is with you already, they wait on the bench.
  if (!s.cross.crew.some((k) => member(k).crew === m.crew)) join(s, key);
  return key;
}
// Takes somebody into the crew. Whoever came from the same one before sits down.
export function join(s, key) {
  if (!["bench"].includes(standing(s, key))) return false;
  const { crew } = member(key),
    c = s.cross;
  if (c.call && member(c.call).crew === crew) return false; // settle that first
  c.crew = c.crew.filter((k) => member(k).crew !== crew);
  c.crew.push(key);
  return true;
}
export function bench(s, key) {
  const c = s.cross;
  if (c.call === key || !c.crew.includes(key)) return false;
  c.crew = c.crew.filter((k) => k !== key);
  return true;
}
// Who can skate in a cup. One whose old crew is calling sits out until that is settled.
// Friends come last: whoever is better goes before them.
export const fit = (s) => [
  ...s.cross.crew.filter((k) => k !== s.cross.call),
  ...along(s),
];
// A crew cup match was played. After three of them, and once the cup is over, an old
// crew calls, each in turn. It goes by the count alone, never by whom you beat.
export function notePlayed(s, over) {
  const c = s.cross;
  c.played++;
  if (!over || c.call || !c.crew.length || c.played < CROSS.call) return "";
  c.played = 0;
  return (c.call = c.crew[c.turn++ % c.crew.length]);
}
// The recruit has put it to you themself, and that one fight settles it.
export function settleCall(s, won) {
  const c = s.cross,
    key = c.call;
  if (!key) return "";
  c.call = "";
  if (!won) {
    c.crew = c.crew.filter((k) => k !== key);
    c.gone.push(key);
  }
  return key;
}
// Beaten again in the street: they come back, and owe nobody a favour.
export function winBack(s, key) {
  const c = s.cross;
  if (!c.gone.includes(key)) return false;
  c.gone = c.gone.filter((k) => k !== key);
  if (!c.crew.some((k) => member(k).crew === member(key).crew))
    c.crew.push(key);
  return true;
}
// A recruit as the simulation is given them.
export const recruit = (key) => {
  const { kind, name, body, look, hp } = member(key);
  return { kind, name, body, look, ...(hp && { hp }) };
};
