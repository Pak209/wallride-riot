// How good somebody is against people: one number, apart from the cups and from
// everything that is earned. It opens nothing and pays nothing. Only quick matches
// count, and there only what happened against other people. Pure rules.
import { RATING } from "../core/config.js";
const whole = (v, lo, hi, d) =>
  Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d;
export const newRating = () => ({
  at: RATING.start,
  played: 0,
  won: 0,
  owed: 0, // what walking out of the match that is on would cost
});
export function cleanRating(raw) {
  const r = raw && typeof raw === "object" ? raw : {},
    played = whole(r.played, 0, 1e6, 0);
  return {
    at: whole(r.at, RATING.least, RATING.most, RATING.start),
    played,
    won: whole(r.won, 0, played, 0),
    owed: whole(r.owed, -RATING.fresh, 0, 0),
  };
}
const expect = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));
// What a match changes for each of `all`: { at, played, side, place }. Lower places
// are better; side 0 is on their own.
export function rate(all) {
  const against = (a, b) => a !== b && (!a.side || a.side !== b.side),
    // A side is as good as its people are on average.
    level = (a) => {
      const own = a.side ? all.filter((b) => b.side === a.side) : [a];
      return own.reduce((n, b) => n + b.at, 0) / own.length;
    };
  return all.map((a) => {
    const foes = all.filter((b) => against(a, b));
    if (!foes.length) return 0; // only bots: nothing to learn from that
    const k = a.played < RATING.soon ? RATING.fresh : RATING.step;
    let sum = 0;
    for (const b of foes)
      sum +=
        (a.place < b.place ? 1 : a.place > b.place ? 0 : 0.5) -
        expect(level(a), level(b));
    return Math.round((k * sum) / foes.length);
  });
}
// What it costs each of them to come last.
export const stakes = (all) =>
  all.map((a) => {
    const n = rate(
      all.map((b) => ({
        ...b,
        place: b === a || (a.side && b.side === a.side) ? 2 : 1,
      })),
    );
    return Math.min(0, n[all.indexOf(a)]);
  });
export function settle(r, n, won) {
  const was = r.at;
  r.at = whole(
    r.at + whole(n, -RATING.fresh, RATING.fresh, 0),
    RATING.least,
    RATING.most,
    r.at,
  );
  r.played++;
  if (won) r.won++;
  r.owed = 0;
  return r.at - was;
}
