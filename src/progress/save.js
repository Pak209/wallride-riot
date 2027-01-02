// The player's saved progress: volts, what they own, and each skater's level,
// skills and outfit. Pure functions over one plain object, so it runs in
// tests; the browser's storage is touched only by load() and store().
import { cleanFriends } from "./friends.js";
import { WEAPON } from "../items/bag.js";
import {
  COSMETICS,
  DYES,
  FREE,
  WEAPON_PRICE,
  UPGRADE,
  LOUD,
} from "./catalog.js";
import { allOf, isOpen, status } from "./skills.js";
import { combine } from "./mods.js";
import {
  movesOf,
  held,
  byLevel,
  keptBy,
  ONCE,
  EARNED,
  WINNABLE,
} from "./moves.js";
import { TIERS, openTier, styleName } from "./styles.js";
import {
  noStats,
  cleanStats,
  statMods,
  filled,
  dealt,
  pointsAt,
} from "./stats.js";
import { GADGETS, isGadget, gadgetNo } from "../items/gadgets.js";
import { newTurf, cleanTurf } from "./claims.js";
import { newRating, cleanRating } from "../net/rating.js";
import { PARTS, SLOTS, WAS, COPIES, isPart } from "./parts.js";
import { CHAPTERS, chaptersOf, bossOf } from "../story/chapters.js";
import { CREW_LIST } from "../story/crews.js";
import { GANGS, LESSON, STATS, TOWN } from "../core/config.js";
import { MAPS } from "../maps/index.js";
import { CAPSULES } from "../maps/town.js";
import { newCross, cleanCross } from "./crossover.js";
import { newCups, cleanCups, endMatch } from "./cups.js";
export const KEY = "wallride-riot-save";
export const LEVEL_MAX = 100;
export const REWARD = {
  score: 100, // points per volt
  ko: 25,
  win: 120,
  place: [0, 60, 30, 0],
  xpBase: 100,
  xpScore: 40, // points per XP
  xpWin: 150,
  xpKo: 30,
};
// XP from this level to the next. It stops growing at level 20. A match is worth
// about 550: level 2 after the first, 5 after six, 8 after fifteen, 20 after eighty.
export const need = (level) => 400 + Math.min(level, 20) * 190;
// What skater `id` gets next, and how far they have come since the last one: a
// move that comes with a level, or else a skill point.
export function ahead(s, id) {
  const a = s.avatars[id],
    best = Math.max(...s.avatars.map((q) => q.level)),
    move = byLevel(best, LEVEL_MAX).sort((p, q) => p.level - q.level)[0];
  // A feat that is open comes before any level.
  const open = openTier(a);
  if (open)
    return {
      name: styleName(id, a.style + 1, a.way),
      level: open.level,
      share: 1,
      left: 0,
      feat: open.feat,
    };
  const tier = TIERS[a.style];
  if (
    tier &&
    (a.level !== best || !move || tier.level < move.level) &&
    a.level < tier.level
  )
    return {
      ...until(a, TIERS[a.style - 1]?.level || 1, tier.level),
      name: styleName(id, a.style + 1, a.way),
    };
  if (a.level >= LEVEL_MAX) return null;
  // Moves go by one's best skater. Another has only points to look forward to.
  const m = a.level === best ? move : null,
    from = m
      ? Math.max(1, ...EARNED.map((q) => q.level || 1).filter((l) => l <= best))
      : a.level,
    to = m ? m.level : a.level + 1;
  return { ...until(a, from, to), name: m ? m.name : "Skill point" };
}
// How far they are on the way from one level to another.
function until(a, from, to) {
  let all = 0,
    got = a.xp;
  for (let l = from; l < to; l++) {
    all += need(l);
    if (l < a.level) got += need(l);
  }
  return { level: to, share: got / all, left: all - got };
}
export const REPATH = 300; // volts to leave a specialist path
// Wins the tier that is open to this skater, if its feat is done.
export function winStyle(s, id) {
  const a = s.avatars[id];
  if (!openTier(a)) return 0;
  return ++a.style;
}
// The other path of a style. The first choice is free, and so is changing it
// before the second tier is won.
export function changeWay(s, id, way) {
  const a = s.avatars[id];
  if (a.way === way || (a.style > 1 && !pay(s, REPATH))) return false;
  a.way = way;
  return true;
}
// Two loose parts, so that a newcomer has something to bet.
const STARTER = { jets: 1, springs: 1 };
const newAvatar = () => ({
  level: 1,
  style: 0, // tiers won of the fighting style, and the path of the second
  way: 0,
  xp: 0,
  points: 1,
  stats: noStats(), // points in each stat, see stats.js
  skills: [],
  weapon: "BAT",
  gadget: "ramp",
  fit: {}, // the part in each slot of the skates; none is the street one
  ...FREE, // what is worn of each kind of cosmetic
});
export const newSave = () => ({
  // 2: Level Zero's chapters are in the story. 3: those of the other three.
  version: 3,
  intro: 0, // 1: the intro was played or skipped
  kept: [], // moves this save had before they were a crew's to give
  volts: 200,
  weapons: { BAT: 0 }, // owned weapons and their tier
  parts: { ...STARTER }, // skate parts, by the number of copies
  war: null, // parts on the table: { mine, theirs, rival }
  wars: { won: 0, lost: 0, left: [] }, // `left`: lost by walking away
  cosmetics: Object.entries(FREE).map(([kind, id]) => kind + ":" + id),
  loud: {}, // cosmetics made louder: 1 is deluxe, 2 is ultra
  avatars: [0, 1, 2, 3].map(newAvatar),
  first: -1, // who was chosen at the start, see friends.js
  friends: [], // and which of the others have been found
  as: 0, // whom one skates as just now
  matches: 0,
  wins: 0,
  best: 0,
  jam: {}, // best score in a Trick Jam, by arena
  lesson: 0, // the training course: see stagesDone
  story: {}, // stars of each finished chapter, as bits: 1 done, 2 quick, 4 healthy
  street: {}, // who was beaten in the street, by crew: numbers in its `gang`
  doors: [], // crews whose hideout was found
  cross: newCross(), // who has come over to you, see crossover.js
  cups: newCups(), // and what you have won together or alone, see cups.js
  rated: newRating(), // against people, see src/net/rating.js
  turf: newTurf(), // wards won, your emblem, relics: see claims.js
  tries: {}, // failed tries in a row, by chapter: the crew eases off
  town: { seen: 0, found: [] }, // been there, and the capsules opened, by number
});
const whole = (v, lo, hi, d) =>
  Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : d;
const list = (v) =>
  Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
// Chapters put into the middle of the story later on. An older save that is past
// them has them as done, without the gift, so that nobody is thrown back.
const ADDED = {
  floors: 2,
  attic: 2,
  platform: 3,
  vane: 3,
  recess: 3,
  hopscotch: 3,
  opening: 3,
  encore: 3,
};
// Rebuilds a save from whatever was stored, dropping anything it doesn't know.
export function clean(raw) {
  const s = newSave();
  if (!raw || typeof raw !== "object") return s;
  s.volts = whole(raw.volts, 0, 1e9, s.volts);
  for (const k of ["matches", "wins", "best"]) s[k] = whole(raw[k], 0, 1e9, 0);
  s.lesson = whole(raw.lesson, 0, 7, 0);
  s.intro = whole(raw.intro, 0, 1, 0);
  if (raw.jam && typeof raw.jam === "object")
    for (const m of MAPS) {
      const n = own(raw.jam, m.id) ? whole(raw.jam[m.id], 0, 1e9, 0) : 0;
      if (n) s.jam[m.id] = n;
    }
  if (raw.street && typeof raw.street === "object")
    for (const k of CREW_LIST) {
      const had = own(raw.street, k.id) ? raw.street[k.id] : null;
      if (!Array.isArray(had)) continue;
      const all = k.gang.map((_, i) => i).filter((i) => had.includes(i));
      if (all.length) s.street[k.id] = all;
    }
  s.doors = list(raw.doors).filter(
    (id, i, all) => CREW_LIST.some((k) => k.id === id) && all.indexOf(id) === i,
  );
  if (raw.story && typeof raw.story === "object") {
    const done = {};
    for (const [i, c] of CHAPTERS.entries()) {
      let n = own(raw.story, c.id) ? whole(raw.story[c.id], 0, 7, 0) : 0;
      if (!(n & 1) && own(ADDED, c.id) && !(raw.version >= ADDED[c.id]))
        n = CHAPTERS.slice(i).some(
          (q) => own(raw.story, q.id) && whole(raw.story[q.id], 0, 7, 0) & 1,
        )
          ? 1
          : 0;
      if (n & 1) done[c.id] = n;
    }
    // Only what was open can be done, and each may open others.
    for (let more = true; more;) {
      more = false;
      for (const [i, c] of CHAPTERS.entries())
        if (done[c.id] && !s.story[c.id] && isOpenChapter(s, i))
          ((s.story[c.id] = done[c.id]), (more = true));
    }
  }
  drops(s);
  s.cross = cleanCross(s, raw.cross);
  s.cups = cleanCups(raw.cups);
  s.turf = cleanTurf(s, raw.turf);
  s.rated = cleanRating(raw.rated);
  // The game was closed in the middle of a match: that match is lost.
  if (s.cups.now?.live) endMatch(s, false);
  if (raw.tries && typeof raw.tries === "object")
    for (const c of CHAPTERS) {
      const n = own(raw.tries, c.id) ? whole(raw.tries[c.id], 0, 99, 0) : 0;
      if (n) s.tries[c.id] = n;
    }
  if (raw.weapons && typeof raw.weapons === "object")
    for (const k in WEAPON)
      if (own(raw.weapons, k)) s.weapons[k] = whole(raw.weapons[k], 0, 4, 0);
  cleanParts(s, raw);
  if (raw.town && typeof raw.town === "object") {
    s.town.seen = whole(raw.town.seen, 0, 1, 0);
    if (Array.isArray(raw.town.found))
      s.town.found = [...new Set(raw.town.found)]
        .filter((i) => Number.isInteger(i) && i >= 0 && i < CAPSULES.length)
        .sort((a, b) => a - b);
  }
  for (const c of list(raw.cosmetics)) {
    const [kind, id] = c.split(":");
    if (
      own(COSMETICS, kind) &&
      own(COSMETICS[kind], id) &&
      !s.cosmetics.includes(c)
    )
      s.cosmetics.push(c);
  }
  if (raw.loud && typeof raw.loud === "object")
    for (const c of s.cosmetics)
      if (own(raw.loud, c) && canLoud(c)) {
        const n = whole(raw.loud[c], 0, LOUD.price.length, 0);
        if (n) s.loud[c] = n;
      }
  s.avatars.forEach((a, i) => {
    const r = Array.isArray(raw.avatars) && raw.avatars[i];
    if (!r || typeof r !== "object") return;
    a.level = whole(r.level, 1, LEVEL_MAX, 1);
    a.stats = cleanStats(r.stats, a.level);
    a.xp = whole(r.xp, 0, need(a.level) - 1, 0);
    a.style = whole(r.style, 0, TIERS.length, 0);
    while (a.style && a.level < TIERS[a.style - 1].level) a.style--;
    a.way = whole(r.way, 0, 1, 0);
    // Points are worked out again from the level, so they can't drift.
    let spent = 0;
    const had = list(r.skills);
    for (const b of allOf(i)) {
      if (!isOpen(a, b)) continue;
      for (const q of b.skills) {
        const id = b.id + "." + q.id;
        if (!had.includes(id) || spent + q.cost > a.level) break;
        spent += q.cost;
        a.skills.push(id);
      }
    }
    a.points = a.level - spent;
    if (own(s.weapons, r.weapon)) a.weapon = r.weapon;
    if (isGadget(r.gadget)) a.gadget = r.gadget;
    for (const k in COSMETICS)
      if (s.cosmetics.includes(k + ":" + r[k])) a[k] = r[k];
  });
  cleanFriends(s, raw);
  s.kept = (
    raw.version >= 3
      ? list(raw.kept)
      : keptBy(Math.max(...s.avatars.map((a) => a.level)))
  ).filter((id, i, all) => own(ONCE, id) && all.indexOf(id) === i);
  return s;
}
// ------------------------------------------------------------------- parts
const fitted = (s, id) =>
  s.avatars.filter((a) => a.fit[PARTS[id].slot] === id).length;
// Copies that are on nobody's skates. Only these can be fitted or bet.
export const spare = (s, id) => (s.parts[id] || 0) - fitted(s, id);
export function gainPart(s, id) {
  if ((s.parts[id] || 0) >= COPIES) return false;
  s.parts[id] = (s.parts[id] || 0) + 1;
  return true;
}
// Fits a spare part, or the street one if `id` is empty.
export function fitPart(s, who, slot, id = "") {
  const { fit } = s.avatars[who];
  if (!id) return delete fit[slot];
  if (!isPart(id) || PARTS[id].slot !== slot) return false;
  if (fit[slot] === id) return true;
  if (spare(s, id) < 1) return false;
  fit[slot] = id;
  return true;
}
function cleanParts(s, raw) {
  const object = (v) => (v && typeof v === "object" ? v : {}),
    who = (i) => object(Array.isArray(raw.avatars) && raw.avatars[i]);
  if (raw.parts && typeof raw.parts === "object") {
    s.parts = {};
    for (const k in PARTS) {
      const n = own(raw.parts, k) ? whole(raw.parts[k], 0, COPIES, 0) : 0;
      if (n) s.parts[k] = n;
    }
    s.avatars.forEach((a, i) => {
      const fit = object(who(i).fit);
      for (const slot in SLOTS)
        if (own(fit, slot) && typeof fit[slot] === "string")
          fitPart(s, i, slot, fit[slot]);
    });
  } else {
    // An older save owned whole frames, which all four could wear at once:
    // each has become a part, with a copy for everybody who had it on.
    const had = list(raw.skates).filter((k) => own(WAS, k));
    for (const k of new Set(had)) {
      const wore = s.avatars
          .map((_, i) => i)
          .filter((i) => who(i).skates === k),
        id = WAS[k];
      for (let n = 0; n < Math.max(1, wore.length); n++) gainPart(s, id);
      for (const i of wore) fitPart(s, i, PARTS[id].slot, id);
    }
  }
  const w = object(raw.wars),
    left = object(raw.war);
  s.wars.won = whole(w.won, 0, 1e9, 0);
  s.wars.lost = whole(w.lost, 0, 1e9, 0);
  s.wars.left = list(w.left).filter(isPart).slice(0, 4);
  // The game was closed in the middle of a war: that war is lost.
  if (raw.war) {
    s.wars.lost++;
    s.wars.left = list(left.mine).filter(isPart).slice(0, 4);
  }
}
export function load(storage) {
  try {
    return clean(JSON.parse(storage().getItem(KEY)));
  } catch {
    return newSave(); // private windows and broken data start fresh
  }
}
export function store(storage, s) {
  try {
    storage().setItem(KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

export function learn(s, id, branch, i) {
  const a = s.avatars[id];
  if (status(a, branch, i, movesOf(s)) !== "ready") return false;
  const q = branch.skills[i];
  a.points -= q.cost;
  a.skills.push(branch.id + "." + q.id);
  if (q.gives && !s.cosmetics.includes(q.gives)) s.cosmetics.push(q.gives);
  return true;
}
// Unlearns a whole specialist path and gives its points back.
export function leavePath(s, id, path) {
  const a = s.avatars[id],
    gone = path.skills.filter((q) => a.skills.includes(path.id + "." + q.id));
  if (!path.root || !gone.length || !pay(s, REPATH)) return false;
  a.skills = a.skills.filter((k) => !k.startsWith(path.id + "."));
  for (const q of gone) a.points += q.cost;
  return true;
}
const pay = (s, n) => (s.volts < n ? false : ((s.volts -= n), true));
export const weaponCost = (s, kind) =>
  !own(s.weapons, kind)
    ? WEAPON_PRICE[kind]
    : (UPGRADE[s.weapons[kind]] ?? null);
// Buys the weapon, or its next tier if it is already owned.
export function buyWeapon(s, kind) {
  const cost = weaponCost(s, kind);
  if (cost === null || !pay(s, cost)) return false;
  s.weapons[kind] = own(s.weapons, kind) ? s.weapons[kind] + 1 : 0;
  return true;
}
export function buyPart(s, id) {
  const { price } = PARTS[id];
  if (!price || (s.parts[id] || 0) >= COPIES || !pay(s, price)) return false;
  return gainPart(s, id);
}
export function buyCosmetic(s, kind, id) {
  const c = COSMETICS[kind][id],
    key = kind + ":" + id;
  if (
    c.skill ||
    c.found ||
    c.won ||
    s.cosmetics.includes(key) ||
    !pay(s, c.price)
  )
    return false;
  s.cosmetics.push(key);
  return true;
}
const canLoud = (key) =>
  LOUD.kinds.includes(key.split(":")[0]) && !key.endsWith(":none");
export const loudness = (s, key) => (own(s.loud, key) ? s.loud[key] : 0);
export const loudCost = (s, key) =>
  s.cosmetics.includes(key) && canLoud(key)
    ? (LOUD.price[loudness(s, key)] ?? null)
    : null;
// Makes an owned cosmetic brighter and bigger.
export function buyLoud(s, key) {
  const cost = loudCost(s, key);
  if (cost === null || !pay(s, cost)) return false;
  s.loud[key] = loudness(s, key) + 1;
  return true;
}
// Everything others need to draw this skater the way its owner chose.
export function lookFor(s, id, trying = {}) {
  const look = { loud: {} };
  for (const kind in COSMETICS) {
    look[kind] = own(COSMETICS[kind], trying[kind])
      ? trying[kind]
      : s.avatars[id][kind];
    look.loud[kind] = loudness(s, kind + ":" + look[kind]);
  }
  look.fit = { ...s.avatars[id].fit, ...trying.fit };
  return look;
}
// A look that came from somebody else's game: what it does not know is left off.
export function cleanLook(raw) {
  const look = { loud: {} },
    from = raw && typeof raw === "object" ? raw : {},
    loud = from.loud && typeof from.loud === "object" ? from.loud : {};
  for (const kind in COSMETICS) {
    const id = own(from, kind) ? from[kind] : "";
    look[kind] =
      typeof id === "string" && own(COSMETICS[kind], id) ? id : FREE[kind];
    look.loud[kind] = canLoud(kind + ":" + look[kind])
      ? whole(loud[kind], 0, LOUD.price.length, 0)
      : 0;
  }
  look.fit = {};
  for (const slot in SLOTS) {
    const id = from.fit && own(from.fit, slot) ? from.fit[slot] : "";
    if (typeof id === "string" && isPart(id) && PARTS[id].slot === slot)
      look.fit[slot] = id;
  }
  return look;
}
// A finish covers the colours of single parts, so putting on such a colour takes
// the finish off. Under a finish that is put on later they are kept.
export function wear(s, id, kind, value) {
  const a = s.avatars[id],
    ok =
      kind === "weapon"
        ? own(s.weapons, value)
        : kind === "gadget"
          ? isGadget(value)
          : own(COSMETICS, kind) && s.cosmetics.includes(kind + ":" + value);
  if (!ok) return false;
  a[kind] = value;
  if (DYES.includes(kind) && value !== FREE[kind]) a.finish = FREE.finish;
  return true;
}
// What the parts on a skater's skates do together.
export const partMods = (s, id) =>
  combine(Object.values(s.avatars[id].fit).map((k) => PARTS[k].mod));
// What a skater takes into the simulation. `equal`: with a full stat sheet, as
// everybody has online.
export function buildFor(s, id, equal = false) {
  const a = s.avatars[id],
    moves = movesOf(s),
    mods = [
      ...Object.values(a.fit).map((k) => PARTS[k].mod),
      ...statMods(equal ? filled(a.stats) : a.stats),
    ];
  for (const b of allOf(id))
    for (const q of b.skills)
      if (q.mod && a.skills.includes(b.id + "." + q.id)) mods.push(q.mod);
  return {
    mods: combine(mods.map((m) => held(m, moves))),
    moves,
    style: a.style,
    way: a.way,
    gadget: gadgetNo(a.gadget),
    loadout: { kind: a.weapon, tier: s.weapons[a.weapon] },
  };
}
// Rivals bring a weapon of about the player's standard, and some extra health
// and damage as the player's skater levels up. They know the moves the player
// knows, and have as many points in their stats, in other places.
export function rivalBuild(s, id, random, equal = false) {
  const a = s.avatars[id],
    kinds = Object.keys(WEAPON),
    skill = Math.min(1, (a.level - 1) / 25),
    tier = Math.max(0, s.weapons[a.weapon] - (random() < 0.5 ? 1 : 0)),
    stats = dealt(equal ? STATS.points : pointsAt(a.level), random);
  return {
    mods: combine([
      { hp: Math.round(12 * skill), damage: 1 + 0.06 * skill },
      ...statMods(stats),
    ]),
    moves: movesOf(s),
    wise: 5,
    // As far on in their style as the player's own skater.
    style: a.style,
    way: random() < 0.5 ? 0 : 1,
    gadget: 1 + ((random() * (GADGETS.length - 1)) | 0),
    loadout: { kind: kinds[(random() * kinds.length) | 0], tier },
  };
}
// Pays out a finished match. Returns what to show on the results screen.
// `purse` and `xp` are what a skater picked up during rushes.
// True if this was the best one there so far.
export function noteJam(s, arena, score) {
  if (!(score > (s.jam[arena] || 0))) return false;
  s.jam[arena] = score;
  return true;
}
export function reward(
  s,
  id,
  { score, kos, place, won, purse = 0, xp: extra = 0, base = true },
) {
  const a = s.avatars[id],
    volts =
      Math.round(score / REWARD.score) +
      kos * REWARD.ko +
      purse +
      (won ? REWARD.win : REWARD.place[place - 1] || 0),
    xp =
      (base ? REWARD.xpBase : 0) +
      Math.round(score / REWARD.xpScore) +
      kos * REWARD.xpKo +
      extra +
      (won ? REWARD.xpWin : 0);
  s.volts += volts;
  s.matches++;
  if (won) s.wins++;
  const record = score > s.best;
  s.best = Math.max(s.best, score);
  return gainXp(s, id, xp, { volts, xp, levels: 0, record });
}
// More of it, on top of what a match paid. Counts the levels in `to`.
export function gainXp(s, id, xp, to = { levels: 0 }) {
  const a = s.avatars[id];
  if (a.level < LEVEL_MAX) a.xp += xp;
  while (a.level < LEVEL_MAX && a.xp >= need(a.level)) {
    a.xp -= need(a.level);
    a.level++;
    a.points++;
    to.levels++;
  }
  if (a.level >= LEVEL_MAX) a.xp = 0;
  return to;
}

// ------------------------------------------------------------------- story
const done = (s, i) => !!(s.story[CHAPTERS[i].id] & 1);
export const isBeaten = (s, crew) => done(s, bossOf(crew));
// May one go to this crew at all? See GANGS.
export function isOpenCrew(s, id) {
  const { tier } = CREW_LIST.find((k) => k.id === id);
  return (
    tier === 1 ||
    s.doors.includes(id) ||
    s.wins >= GANGS.invite[tier - 1] ||
    CREW_LIST.every((k) => k.tier !== tier - 1 || isBeaten(s, k.id))
  );
}
// What the boss of a crew asks for: one of the three will do. Their chapters, all who
// stand in the street, or a name in the arenas.
export function callFor(s, id) {
  const { tier, gang } = CREW_LIST.find((k) => k.id === id),
    before = chaptersOf(id).slice(0, -1);
  return {
    chapters: [before.filter((i) => done(s, i)).length, before.length],
    street: [(s.street[id] || []).length, gang.length],
    wins: [Math.min(s.wins, GANGS.fame[tier - 1]), GANGS.fame[tier - 1]],
  };
}
export function isOpenChapter(s, i) {
  if (!CHAPTERS[i]) return false;
  const id = CHAPTERS[i].arena,
    all = chaptersOf(id),
    k = all.indexOf(i);
  if (done(s, i)) return true;
  if (!isOpenCrew(s, id)) return false;
  if (!k || done(s, all[k - 1])) return true;
  return (
    k === all.length - 1 &&
    Object.values(callFor(s, id)).some(([n, of]) => n >= of)
  );
}
// Beat number `n` of a crew in the street. Returns the volts for it, once.
export function beatStreet(s, id, n) {
  const { tier, gang } = CREW_LIST.find((k) => k.id === id),
    had = (s.street[id] ||= []);
  if (!gang[n] || had.includes(n)) return 0;
  had.push(n);
  s.volts += GANGS.purse * tier;
  return GANGS.purse * tier;
}
export function findDoor(s, id) {
  if (s.doors.includes(id)) return false;
  return !!s.doors.push(id);
}
// What the beaten bosses have dropped, and the full set for all eight.
function drops(s) {
  const all = WINNABLE.filter((m) => s.story[m.chapter] & 1).map((m) => m.mod);
  if (all.length === WINNABLE.length) all.push("full");
  for (const id of all)
    if (!s.cosmetics.includes("mod:" + id)) s.cosmetics.push("mod:" + id);
}
export const count = (n) => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1);
export const starsOf = (s, c) => count(s.story[c.id] || 0);
export const allStars = (s) => CHAPTERS.reduce((n, c) => n + starsOf(s, c), 0);
// The first chapter that is open and not done, or the last one. Nobody is sent back
// to a crew whose boss is beaten.
export function nextChapter(s) {
  const i = CHAPTERS.findIndex(
    (c, i) => !done(s, i) && !isBeaten(s, c.arena) && isOpenChapter(s, i),
  );
  return i < 0 ? CHAPTERS.length - 1 : i;
}
// Where the story goes on after chapter `i`, or -1.
export function after(s, i) {
  if (isOpenChapter(s, i + 1)) return i + 1;
  const n = nextChapter(s);
  return done(s, n) ? -1 : n;
}
// How often this chapter was failed since it was last won.
export const triesOf = (s, c) => s.tries[c.id] || 0;
export function noteTry(s, c, won) {
  if (won) delete s.tries[c.id];
  else s.tries[c.id] = Math.min(99, triesOf(s, c) + 1);
}
// Records a finished chapter. The gift comes once; returns it, or null.
export function clearChapter(s, i, stars) {
  const c = CHAPTERS[i],
    first = !(s.story[c.id] & 1);
  if (!(stars & 1) || !isOpenChapter(s, i)) return null;
  s.story[c.id] = (s.story[c.id] || 0) | stars;
  if (!first) return null;
  const g = c.gift;
  s.volts += g.volts;
  if (g.weapon && !own(s.weapons, g.weapon)) s.weapons[g.weapon] = 0;
  if (g.cosmetic && !s.cosmetics.includes(g.cosmetic))
    s.cosmetics.push(g.cosmetic);
  drops(s);
  return g;
}
// The training course, in one number: 0 never asked, 2 asked, 3 to 7 one to
// five stages done, 1 finished and paid. As 1 is the highest of them, only
// these three read or write it.
export const stagesDone = (s) =>
  s.lesson === 1 ? 6 : Math.max(0, s.lesson - 2);
// Stages 0 to 4; the last one, the exam, is passLesson.
export function passStage(s, i) {
  if (s.lesson !== 1 && i >= 0 && i < 5) s.lesson = Math.max(s.lesson, i + 3);
}
// The course pays once.
export function passLesson(s) {
  if (s.lesson === 1) return 0;
  s.lesson = 1;
  s.volts += LESSON.volts;
  return LESSON.volts;
}

// -------------------------------------------------------------------- town
// What lies on a spire, besides volts: "part:id" or "kind:value". Or nothing.
export const rareOf = (i) =>
  CAPSULES[i]?.[2] === 3
    ? TOWN.rare[i - CAPSULES.findIndex((c) => c[2] === 3)]
    : "";
// Opens capsule `i` once. Returns what was in it, or null.
export function openCapsule(s, i) {
  const c = CAPSULES[i];
  if (!c || s.town.found.includes(i)) return null;
  s.town.found.push(i);
  const [kind, id] = (rareOf(i) || "").split(":"),
    g = {
      volts: TOWN.volts[c[2]],
      part: kind === "part" ? id : TOWN.parts[i] || null,
      look: "", // kind:value of a cosmetic that lies only here
      all: null,
    };
  if (id && kind !== "part" && !s.cosmetics.includes(kind + ":" + id))
    s.cosmetics.push((g.look = kind + ":" + id));
  if (g.part && !gainPart(s, g.part)) ((g.part = null), (g.volts *= 2));
  s.volts += g.volts;
  if (s.town.found.length === CAPSULES.length) {
    s.volts += TOWN.all.volts;
    if (!s.cosmetics.includes(TOWN.all.cosmetic))
      s.cosmetics.push(TOWN.all.cosmetic);
    g.all = TOWN.all;
  }
  return g;
}
// A small purchase in the street. False if there is not enough.
export const spendVolts = (s, n) => pay(s, n);
