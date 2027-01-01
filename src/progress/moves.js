// The big skating moves, each won from the crew that is its master. A skater
// carries a switch for each in `can`; movement/skate.js asks it, and what a
// skater without the move does instead is START in core/config.js.
//
// `chapter`: the one whose boss gives the move. `level`: a move without a master
// in the game yet comes with this level of one's best skater.
export const EARNED = [
  {
    id: "boost",
    name: "Full boost",
    chapter: "rook",
    crew: "Night Shift",
    text: "Push harder and boost at full speed",
  },
  {
    id: "leap",
    name: "Boosted jump",
    chapter: "attic",
    crew: "Level Zero",
    text: "Hold boost and jump together to reach a roof",
  },
  {
    id: "ride",
    name: "Long wall ride",
    chapter: "sump",
    crew: "Low Tide",
    text: "Hold on to a wall all the way up to the roof",
  },
  {
    id: "rail",
    name: "Rail speed and hops",
    chapter: "",
    level: 3,
    text: "Faster on rails, and a hop from one to the next",
  },
  {
    id: "launch",
    name: "Wall launch",
    chapter: "",
    level: 2,
    text: "Jump off a wall, far and high, to the next one",
  },
  {
    id: "dash",
    name: "Air dash",
    chapter: "",
    level: 4,
    text: "Press jump once more in the air",
  },
  {
    id: "top",
    name: "Highest speed",
    chapter: "",
    level: 6,
    text: "Slopes, pads and tricks carry you past 80 km/h",
  },
  {
    id: "second",
    name: "Second dash",
    chapter: "",
    level: 8,
    text: "Two air dashes in one jump",
  },
];
export const WINNABLE = EARNED.filter((m) => m.chapter);
const set = (test) =>
  Object.freeze(Object.fromEntries(EARNED.map((m) => [m.id, !!test(m)])));
export const ALL = set(() => true);
export const NONE = set(() => false); // for tests: not even what nobody gives yet
// What a save has won. Worked out from its chapters, so the two cannot disagree.
export const movesOf = (s) =>
  set((m) =>
    m.chapter ? (s.story[m.chapter] || 0) & 1 : bestLevel(s) >= m.level,
  );
const bestLevel = (s) => Math.max(...(s.avatars || []).map((a) => a.level));
// The moves that come with the levels from `from` (without it) to `to`.
export const byLevel = (from, to) =>
  EARNED.filter((m) => m.level > from && m.level <= to);
export const wonOf = (can) => WINNABLE.filter((m) => can[m.id]).length;
export const moveOf = (id) => EARNED.find((m) => m.id === id) || null;
// The move that the boss of this chapter gives.
export const prizeOf = (chapter) =>
  WINNABLE.find((m) => m.chapter === chapter.id) || null;
// What a crew knows: its own move and those of the crews before it. `ids` are
// the chapters in order, `i` the one that is played.
export const crewMoves = (chapters, i) => {
  const last = chapters.findLastIndex((c) => c.arena === chapters[i].arena);
  return set(
    (m) => !m.chapter || chapters.findIndex((c) => c.id === m.chapter) <= last,
  );
};
// A skill or part must not give a move, or a longer one, that is not won yet.
const PART_OF = { wall: "ride", dashes: "dash", skyLeap: "leap" };
export const held = (mod, can) => {
  const out = { ...mod };
  for (const k in PART_OF) if (!can[PART_OF[k]]) delete out[k];
  return out;
};
