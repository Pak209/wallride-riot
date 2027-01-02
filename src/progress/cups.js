// Cups: eight enter, three rounds, one wins. What they cost and pay, who one meets
// and which badge comes of it. Pure functions over the save.
// One may stop between two rounds; whoever leaves in the middle of a match has lost it.
import { CUP, CROSS, FRIENDS } from "../core/config.js";
import { CREW_LIST } from "../story/crews.js";
import { KINDS } from "../story/foes.js";
import { RIVALS } from "./wars.js";
import { member, recruit, fit, notePlayed } from "./crossover.js";
import { along } from "./friends.js";
import { isBeaten } from "./save.js";

// `rank`: how good the others are in each round. `crews`: recruits one needs.
export const CUPS = [
  {
    id: "corner",
    name: "Corner Cup",
    size: 1,
    fee: 0,
    prize: 300,
    retry: 1,
    rank: [0.1, 0.18, 0.28],
    tier: 0,
    maps: ["district", "parking", "drain"],
    text: "Where everybody starts. Free, and you may lose once.",
  },
  {
    id: "ward",
    name: "Ward Cup",
    size: 1,
    fee: 250,
    prize: 750,
    rank: [0.3, 0.38, 0.48],
    tier: 1,
    after: "corner",
    maps: ["drain", "district", "parking"],
    text: "For those who have beaten a boss of the first tier.",
  },
  {
    id: "city",
    name: "City Cup",
    size: 1,
    fee: 700,
    prize: 2100,
    rank: [0.52, 0.6, 0.7],
    tier: 2,
    after: "ward",
    maps: ["metro", "playhouse", "shrine"],
    text: "For those who have beaten a boss of the second tier.",
  },
  {
    id: "crown",
    name: "Crown Cup",
    size: 1,
    fee: 1800,
    prize: 5400,
    rank: [0.72, 0.82, 0.95],
    tier: 3,
    after: "city",
    maps: ["harbor", "metro", "dome"],
    text: "For those who have beaten a boss of the last tier.",
  },
  {
    id: "tag",
    name: "Tag Cup",
    size: 2,
    fee: 0,
    prize: 400,
    retry: 1,
    rank: [0.25, 0.35, 0.45],
    crew: 1,
    maps: ["parking", "playhouse", "district"],
    text: "You and one recruit against crews of two. You may lose once.",
  },
  {
    id: "block",
    name: "Block Cup",
    size: 2,
    fee: 400,
    prize: 1200,
    rank: [0.45, 0.55, 0.68],
    crew: 2,
    after: "tag",
    maps: ["drain", "metro", "shrine"],
    text: "Two a side, and no second try.",
  },
  {
    id: "outfit",
    name: "City Crew Cup",
    size: 3,
    fee: 1000,
    prize: 3000,
    rank: [0.5, 0.6, 0.72],
    crew: 3,
    after: "block",
    maps: ["district", "harbor", "dome"],
    text: "Three a side. You pick which two go with you.",
  },
  {
    id: "top",
    name: "Crown Crew Cup",
    size: 3,
    fee: 2500,
    prize: 7500,
    rank: [0.72, 0.85, 1],
    crew: 5,
    after: "outfit",
    maps: ["shrine", "harbor", "dome"],
    text: "Three a side against the best of the eight.",
  },
];
export const cupOf = (id) => CUPS.find((c) => c.id === id) || null;
export const SOLO = ["Courier", "Local", "Known", "Feared", "Legend"],
  CREW = ["No crew", "Duo", "Crew", "Outfit", "Top crew"];
export const ROUNDS = ["Quarter-final", "Semi-final", "Final"];
// For the match against whoever is next to the title "nobody": size is a number.
const isSolo = (c) => c.size === 1;

export const newCups = () => ({
  won: {}, // cups won, by id: how often
  lost: {}, // and finals lost
  now: null, // the one that is on: { id, seed, round, tries, live, mine }
  n: 0, // cups entered so far; it deals the next draw
});
const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
export function cleanCups(raw) {
  const c = newCups(),
    q = raw && typeof raw === "object" ? raw : {};
  for (const k of ["won", "lost"])
    for (const { id } of CUPS) {
      const n = Object.hasOwn(q[k] || {}, id) ? count(q[k][id]) : 0;
      if (n) c[k][id] = n;
    }
  c.n = count(q.n);
  const now = q.now;
  if (now && typeof now === "object" && cupOf(now.id))
    c.now = {
      id: now.id,
      seed: count(now.seed),
      round: Math.min(2, count(now.round)),
      tries: Math.min(1, count(now.tries)),
      live: now.live === true,
      mine: (Array.isArray(now.mine) ? now.mine : []).filter((k) => member(k)),
    };
  return c;
}
// A badge comes with the cup, or with so many lost finals of it.
export const badge = (s, id) =>
  !!s.cups.won[id] || (s.cups.lost[id] || 0) >= CUP.steps;
const ladder = (s, solo) =>
  CUPS.filter((c) => isSolo(c) === solo).reduce(
    (n, c, i) => (badge(s, c.id) ? i + 1 : n),
    0,
  );
export const soloRank = (s) => ladder(s, true);
export const crewRank = (s) => ladder(s, false);
// What still keeps one out of a cup, in a few words, or "".
export function shut(s, c) {
  if (c.after && !badge(s, c.after)) return "Win the " + cupOf(c.after).name;
  if (c.tier && !CREW_LIST.some((k) => k.tier === c.tier && isBeaten(s, k.id)))
    return "Beat a boss of tier " + c.tier;
  // Two a side a friend is enough for, the cups after that want recruits.
  const own = s.cross.done.length - s.cross.gone.length;
  if (c.crew && own < c.crew && !(c.crew === 1 && along(s).length))
    return c.crew > 1 ? c.crew + " recruits" : "A recruit or a friend";
  return "";
}
// And what stops one from entering it just now.
export function why(s, c) {
  const no = shut(s, c);
  if (no) return no;
  if (s.cups.now) return "Finish the " + cupOf(s.cups.now.id).name + " first";
  if (fit(s).length < c.size - 1)
    return s.cross.call
      ? member(s.cross.call).name + "'s old crew is calling"
      : "Put more of them in your crew";
  if (s.volts < c.fee) return c.fee - s.volts + " volts short";
  return "";
}

// The same number always deals the same draw.
const dice = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
function shuffle(list, random) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
// The other seven. Alone one meets the city's single skaters and the crews' own, in
// teams the crews. `skill` decides the matches nobody sees.
function field(c, seed, mine) {
  const random = dice(seed * 7919 + CUPS.indexOf(c) * 101 + 17);
  if (isSolo(c)) {
    const all = [
      ...RIVALS.map((r) => ({
        name: r.name,
        crew: r.crew,
        team: [{ kind: r.kind, name: r.name, body: r.bodies[0], look: r.look }],
      })),
      ...CREW_LIST.flatMap((k) =>
        k.gang.map((_, n) => {
          const m = member(k.id + ":" + n);
          return {
            name: m.name,
            crew: k.name,
            team: [recruit(m.key)],
            key: m.key,
          };
        }),
      ),
    ].filter((e) => !mine.includes(e.key));
    return { random, all: shuffle(all, random).slice(0, CUP.entrants - 1) };
  }
  const all = CREW_LIST.map((k) => {
    // Whoever skates for you does not skate for them.
    const own = k.gang
      .map((_, n) => k.id + ":" + n)
      .filter((key) => !mine.includes(key))
      .map(recruit);
    // The boss fills up, and heads the best crews in the last cup.
    const boss = {
      kind: "ace",
      name: k.boss,
      body: KINDS.ace.bodies[CREW_LIST.indexOf(k) % 4],
      look: { ...k.wear },
    };
    const team = c.id === "top" ? [boss, ...own] : [...own, boss];
    return {
      name: k.name,
      crew: k.name,
      color: k.color,
      team: team.slice(0, c.size),
    };
  });
  return { random, all: shuffle(all, random).slice(0, CUP.entrants - 1) };
}
// The whole draw as it stands: three columns of eight, four and two, and the winner.
// Number 0 is you. What is not decided yet is null.
export function draw(s, now = s.cups.now) {
  const c = cupOf(now.id),
    { random, all } = field(c, now.seed, now.mine),
    you = { name: "You", you: true, team: [] },
    columns = [[you, ...all]];
  for (let r = 0; r < 3; r++) {
    const from = columns[r],
      to = [];
    for (let i = 0; i < from.length; i += 2) {
      const one = random() < 0.5 ? from[i] : from[i + 1];
      if (r >= now.round) to.push(null);
      else to.push(from[i].you ? from[i] : one);
    }
    columns.push(to);
  }
  return columns;
}
export function enterCup(s, id) {
  const c = cupOf(id);
  if (!c || why(s, c)) return false;
  s.volts -= c.fee;
  s.cups.n++;
  s.cups.now = {
    id,
    seed: s.cups.n,
    round: 0,
    tries: 0,
    live: false,
    mine: [...s.cross.crew, ...[0, 1, 2, 3].map((i) => "own:" + i)], // they skate for nobody else in this cup
  };
  return true;
}
// The match that is next: where, against whom, and how it is decided.
export function nextMatch(s) {
  const now = s.cups.now;
  if (!now) return null;
  const c = cupOf(now.id),
    foe = draw(s)[now.round][1];
  return {
    cup: c,
    round: now.round,
    arena: c.maps[now.round],
    need: CUP.need[now.round],
    rank: c.rank[now.round],
    foe,
  };
}
// Who may go along just now, and whether that is enough.
export const mates = (s) =>
  s.cups.now ? fit(s).filter((k) => s.cups.now.mine.includes(k)) : [];
export const canPlay = (s) =>
  !!s.cups.now && mates(s).length >= cupOf(s.cups.now.id).size - 1;
// Called as a match begins. Until `endMatch` it counts as lost.
export function beginMatch(s) {
  if (!s.cups.now) return false;
  return (s.cups.now.live = true);
}
// Returns { cup, round, won, over, champion, second, volts, xp, badge, again, call }.
export function endMatch(s, won) {
  const now = s.cups.now;
  if (!now) return null;
  const c = cupOf(now.id),
    solo = isSolo(c),
    was = solo ? soloRank(s) : crewRank(s),
    r = { cup: c, round: now.round, won, over: false, volts: 0, xp: 0 };
  now.live = false;
  const on = (won && now.round < 2) || (!won && now.tries < (c.retry || 0));
  if (!solo) r.call = notePlayed(s, !on);
  if (won && on) return (now.round++, r);
  if (on) {
    // Once, and the same match again.
    now.tries++;
    return { ...r, again: true };
  }
  s.cups.now = null;
  r.over = true;
  if (won) {
    r.champion = true;
    s.cups.won[c.id] = (s.cups.won[c.id] || 0) + 1;
    r.volts = c.prize;
    r.xp = CUP.xp[1];
  } else if (now.round === 2) {
    // The fee comes back, and the final counts as a step towards the badge.
    r.second = true;
    s.cups.lost[c.id] = (s.cups.lost[c.id] || 0) + 1;
    r.volts = c.fee;
    r.xp = CUP.xp[0];
  }
  s.volts += r.volts;
  const rank = solo ? soloRank(s) : crewRank(s);
  if (rank > was) r.badge = (solo ? SOLO : CREW)[rank];
  return r;
}
// Gives up on a cup. The fee is gone.
export function quitCup(s) {
  if (!s.cups.now) return false;
  s.cups.now = null;
  return true;
}
// How good a recruit is in a match of this rank: a little better than in the street,
// and never left far behind by the others.
// A friend is a little worse.
export const mateRank = (rank, key = "") =>
  Math.max(
    0,
    Math.min(1, rank + (key.startsWith("own:") ? FRIENDS : CROSS).rank),
  );
