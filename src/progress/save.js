// The player's saved progress: volts, what they own, and each skater's level,
// skills and outfit. Pure functions over one plain object, so it runs in
// tests; the browser's storage is touched only by load() and store().
import { WEAPON } from "../items/bag.js";
import { COSMETICS, SKATES, WEAPON_PRICE, UPGRADE } from "./catalog.js";
import { treeOf, status } from "./skills.js";
import { combine } from "./mods.js";
export const KEY = "wallride-riot-save";
export const LEVEL_MAX = 60;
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
export const need = (level) => 260 + level * 60; // XP from this level to the next
const newAvatar = () => ({
  level: 1,
  xp: 0,
  points: 1,
  skills: [],
  weapon: "BAT",
  skates: "street",
  finish: "none",
  trail: "own",
  ko: "pop",
});
export const newSave = () => ({
  version: 1,
  volts: 200,
  weapons: { BAT: 0 }, // owned weapons and their tier
  skates: ["street"],
  cosmetics: ["finish:none", "trail:own", "ko:pop"],
  avatars: [0, 1, 2, 3].map(newAvatar),
  matches: 0,
  wins: 0,
  best: 0,
});
const whole = (v, lo, hi, d) =>
  Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : d;
const list = (v) =>
  Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
// Rebuilds a save from whatever was stored, dropping anything it doesn't know.
export function clean(raw) {
  const s = newSave();
  if (!raw || typeof raw !== "object") return s;
  s.volts = whole(raw.volts, 0, 1e9, s.volts);
  for (const k of ["matches", "wins", "best"]) s[k] = whole(raw[k], 0, 1e9, 0);
  if (raw.weapons && typeof raw.weapons === "object")
    for (const k in WEAPON)
      if (own(raw.weapons, k)) s.weapons[k] = whole(raw.weapons[k], 0, 4, 0);
  for (const k of list(raw.skates))
    if (own(SKATES, k) && !s.skates.includes(k)) s.skates.push(k);
  for (const c of list(raw.cosmetics)) {
    const [kind, id] = c.split(":");
    if (
      own(COSMETICS, kind) &&
      own(COSMETICS[kind], id) &&
      !s.cosmetics.includes(c)
    )
      s.cosmetics.push(c);
  }
  s.avatars.forEach((a, i) => {
    const r = Array.isArray(raw.avatars) && raw.avatars[i];
    if (!r || typeof r !== "object") return;
    a.level = whole(r.level, 1, LEVEL_MAX, 1);
    a.xp = whole(r.xp, 0, need(a.level) - 1, 0);
    // Points are worked out again from the level, so they can't drift.
    let spent = 0;
    const had = list(r.skills);
    for (const b of treeOf(i))
      for (const q of b.skills) {
        const id = b.id + "." + q.id;
        if (!had.includes(id) || spent + q.cost > a.level) break;
        spent += q.cost;
        a.skills.push(id);
      }
    a.points = a.level - spent;
    if (own(s.weapons, r.weapon)) a.weapon = r.weapon;
    if (s.skates.includes(r.skates)) a.skates = r.skates;
    for (const k in COSMETICS)
      if (s.cosmetics.includes(k + ":" + r[k])) a[k] = r[k];
  });
  return s;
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
  if (status(a, branch, i) !== "ready") return false;
  const q = branch.skills[i];
  a.points -= q.cost;
  a.skills.push(branch.id + "." + q.id);
  if (q.gives && !s.cosmetics.includes(q.gives)) s.cosmetics.push(q.gives);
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
export function buySkates(s, id) {
  if (s.skates.includes(id) || !pay(s, SKATES[id].price)) return false;
  s.skates.push(id);
  return true;
}
export function buyCosmetic(s, kind, id) {
  const c = COSMETICS[kind][id],
    key = kind + ":" + id;
  if (c.skill || s.cosmetics.includes(key) || !pay(s, c.price)) return false;
  s.cosmetics.push(key);
  return true;
}
export function wear(s, id, kind, value) {
  const a = s.avatars[id],
    ok =
      kind === "weapon"
        ? own(s.weapons, value)
        : kind === "skates"
          ? s.skates.includes(value)
          : s.cosmetics.includes(kind + ":" + value);
  if (ok) a[kind] = value;
  return ok;
}
// What a skater takes into the simulation.
export function buildFor(s, id) {
  const a = s.avatars[id],
    mods = [SKATES[a.skates].mod];
  for (const b of treeOf(id))
    for (const q of b.skills)
      if (q.mod && a.skills.includes(b.id + "." + q.id)) mods.push(q.mod);
  return {
    mods: combine(mods),
    loadout: { kind: a.weapon, tier: s.weapons[a.weapon] },
  };
}
// Rivals bring a weapon of about the player's standard, and some extra health
// and damage as the player's skater levels up.
export function rivalBuild(s, id, random) {
  const a = s.avatars[id],
    kinds = Object.keys(WEAPON),
    skill = Math.min(1, (a.level - 1) / 25),
    tier = Math.max(0, s.weapons[a.weapon] - (random() < 0.5 ? 1 : 0));
  return {
    mods: combine([{ hp: Math.round(12 * skill), damage: 1 + 0.06 * skill }]),
    loadout: { kind: kinds[(random() * kinds.length) | 0], tier },
  };
}
// Pays out a finished match. Returns what to show on the results screen.
export function reward(s, id, { score, kos, place, won }) {
  const a = s.avatars[id],
    volts =
      Math.round(score / REWARD.score) +
      kos * REWARD.ko +
      (won ? REWARD.win : REWARD.place[place - 1] || 0),
    xp =
      REWARD.xpBase +
      Math.round(score / REWARD.xpScore) +
      kos * REWARD.xpKo +
      (won ? REWARD.xpWin : 0);
  s.volts += volts;
  s.matches++;
  if (won) s.wins++;
  const record = score > s.best;
  s.best = Math.max(s.best, score);
  let levels = 0;
  if (a.level < LEVEL_MAX) a.xp += xp;
  while (a.level < LEVEL_MAX && a.xp >= need(a.level)) {
    a.xp -= need(a.level);
    a.level++;
    a.points++;
    levels++;
  }
  if (a.level >= LEVEL_MAX) a.xp = 0;
  return { volts, xp, levels, record };
}
