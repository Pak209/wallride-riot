// The big skating moves, each won from the crew that is its master. A skater
// carries a switch for each in `can`; movement/skate.js asks it, and what a
// skater without the move does instead is START in core/config.js.
//
// `chapter`: the one whose boss gives the move. A move without one has no
// master in the game yet, so everybody has it: nobody misses what cannot be won.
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
  { id: "rail", name: "Rail speed and hops", chapter: "", text: "" },
  { id: "launch", name: "Wall launch", chapter: "", text: "" },
  { id: "dash", name: "Air dash", chapter: "", text: "" },
  { id: "top", name: "Highest speed", chapter: "", text: "" },
  { id: "second", name: "Second dash", chapter: "", text: "" },
];
export const WINNABLE = EARNED.filter((m) => m.chapter);
const set = (test) =>
  Object.freeze(Object.fromEntries(EARNED.map((m) => [m.id, !!test(m)])));
export const ALL = set(() => true);
export const NONE = set(() => false); // for tests: not even what nobody gives yet
// What a save has won. Worked out from its chapters, so the two cannot disagree.
export const movesOf = (s) =>
  set((m) => !m.chapter || (s.story[m.chapter] || 0) & 1);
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
