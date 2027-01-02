// The stat sheet: four numbers everybody can push, each at the cost of the others.
// A level gives a point, up to STATS.points of them, which is half of what would
// fill the sheet. What a point does is in core/config.js. Pure functions.
import { STATS } from "../core/config.js";
import { BASE } from "./mods.js";
export const SHEET = {
  health: { name: "Health", text: "Take more before you go down" },
  speed: { name: "Speed", text: "Skate faster and get there sooner" },
  attack: { name: "Attack", text: "Every blow hurts more" },
  defense: {
    name: "Defense",
    text: "Every blow hurts you less, and it is harder to knock you away",
  },
};
export const KEYS = Object.keys(SHEET);
export const noStats = () => Object.fromEntries(KEYS.map((k) => [k, 0]));
export const sumOf = (q) => KEYS.reduce((n, k) => n + q[k], 0);
// What a skater of this level has to give out in all, and what is left of it.
export const pointsAt = (level) => Math.min(STATS.points, level - 1);
export const leftOf = (a) => pointsAt(a.level) - sumOf(a.stats);
// One point more or less. Changing one's mind is free.
export function addStat(a, key, by) {
  const n = a.stats[key] + by;
  if (!(key in SHEET) || n < 0 || n > STATS.max || by > leftOf(a)) return false;
  a.stats[key] = n;
  return true;
}
// The sheet with `all` points on it: those a skater has not got or not used yet go
// round, one to each. So everybody has as many online.
export function filled(stats, all = STATS.points) {
  const q = { ...stats };
  let left = all - sumOf(q);
  while (left > 0)
    for (const k of KEYS) if (left && q[k] < STATS.max) (q[k]++, left--);
  return q;
}
// `n` points thrown about, for bots.
export function dealt(n, random) {
  const q = noStats();
  while (n > 0) {
    const open = KEYS.filter((k) => q[k] < STATS.max);
    if (!open.length) break;
    q[open[Math.min(open.length - 1, (random() * open.length) | 0)]]++;
    n--;
  }
  return q;
}
// A sheet from a save, cut down to what this level allows.
export function cleanStats(raw, level) {
  const a = { level, stats: noStats() },
    from = raw && typeof raw === "object" ? raw : {};
  for (const k of KEYS) {
    const n = Object.hasOwn(from, k) ? from[k] : 0;
    if (Number.isFinite(n) && n > 0)
      a.stats[k] = Math.min(Math.floor(n), STATS.max, leftOf(a));
  }
  return a.stats;
}
// What `n` points in one stat change, and the whole sheet, as modifiers.
export const modOf = (key, n) =>
  Object.fromEntries(
    Object.entries(STATS.gives[key]).map(([k, v]) => [k, BASE[k] + v * n]),
  );
export const statMods = (q) =>
  KEYS.filter((k) => q[k]).map((k) => modOf(k, q[k]));
