// The four one can be: one is chosen at the start, the other three skate somewhere
// in the city. Found, they come along: in the first crew cups, until there is
// somebody better, and one can skate as them too. Pure functions over the save.
import { FRIENDS } from "../core/config.js";
import { ROLES } from "../story/team.js";
// No crew of the eight, so they take nobody's place in yours.
const HOME = {
  id: "own",
  name: "Friends",
  color: "#ffc029",
  tier: 0,
  gang: [],
};
const WHO = [
  ["rookie", "Kiri", "Kiri Vance"],
  ["blocker", "Bo", "Bo Mardell"],
  ["flyer", "Juno", "Juno Reyes"],
  ["slinger", "Vale", "Vale Sato"],
];
// "own:1" as crossover.js describes its skaters, or null.
export function friend(key) {
  const i = /^own:([0-3])$/.exec(key)?.[1];
  if (i === undefined) return null;
  const [kind, name, full] = WHO[i];
  return {
    key,
    crew: HOME,
    n: +i,
    kind,
    name,
    full,
    body: +i,
    look: {},
    hp: FRIENDS.hp,
    role: ROLES[kind],
  };
}
// Can one skate as them? Everybody, until somebody is chosen.
export const plays = (s, i) =>
  s.first < 0 || s.first === i || s.friends.includes(i);
// Those who are still out there.
export const lost = (s) => [0, 1, 2, 3].filter((i) => !plays(s, i));
export function choose(s, i) {
  if (s.first >= 0 || !WHO[i]) return false;
  s.first = s.as = i;
  return true;
}
export function meet(s, i) {
  if (!WHO[i] || plays(s, i)) return false;
  s.friends.push(i);
  return true;
}
// Who comes along to a cup: everybody you have found but the one you are just now.
export const along = (s) =>
  s.first < 0
    ? []
    : [0, 1, 2, 3]
        .filter((i) => i !== s.as && plays(s, i))
        .map((i) => "own:" + i);
// A save from before one had to find them has everybody.
export function cleanFriends(s, raw) {
  const id = (v) => Number.isInteger(v) && v >= 0 && v < 4;
  if (id(raw.first)) {
    s.first = raw.first;
    s.friends = (Array.isArray(raw.friends) ? raw.friends : []).filter(
      (i, n, all) => id(i) && i !== s.first && all.indexOf(i) === n,
    );
  } else if (raw.first === undefined && (s.matches || s.lesson || s.intro)) {
    const best = s.avatars.reduce(
      (m, a, i) => (a.level > s.avatars[m].level ? i : m),
      0,
    );
    s.first = best;
    s.friends = [0, 1, 2, 3].filter((i) => i !== best);
  }
  s.as = id(raw.as) && plays(s, raw.as) ? raw.as : Math.max(0, s.first);
}
