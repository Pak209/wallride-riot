// The big skating moves, each won from the crew that is its master. A skater
// carries a switch for each in `can`; movement/skate.js asks it, and what a
// skater without the move does instead is START in core/config.js.
//
// `mod`: what the crew built for it, one of COSMETICS.mod. Its boss wears it and
// drops it. The move is the player's from then on, whichever mod the skates show.
// `chapter`: the one whose boss gives the move. `level`: a move without a master
// in the game yet comes with this level of one's best skater.
export const EARNED = [
  {
    id: "boost",
    mod: "redline",
    name: "Full boost",
    chapter: "rook",
    crew: "Night Shift",
    text: "Push harder and boost at full speed",
  },
  {
    id: "leap",
    mod: "piston",
    name: "Boosted jump",
    chapter: "attic",
    crew: "Level Zero",
    text: "Hold boost and jump together to reach a roof",
  },
  {
    id: "ride",
    mod: "grips",
    name: "Long wall ride",
    chapter: "sump",
    crew: "Low Tide",
    text: "Hold on to a wall all the way up to the roof",
  },
  {
    id: "rail",
    mod: "third",
    name: "Rail speed and hops",
    chapter: "vane",
    crew: "Last Train",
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
    id: "toll",
    mod: "bells",
    name: "Bell parry",
    chapter: "kaze",
    crew: "White Bell",
    text: "A parry fills your rocket and throws back whoever is near",
  },
  {
    id: "dash",
    mod: "vents",
    name: "Air dash",
    chapter: "hopscotch",
    crew: "Recess",
    text: "Press jump once more in the air",
  },
  {
    id: "top",
    mod: "turbine",
    name: "Highest speed",
    chapter: "encore",
    crew: "Floodlight",
    text: "Slopes, pads and tricks carry you past 80 km/h",
  },
  {
    id: "second",
    mod: "crown",
    name: "Second dash",
    chapter: "crown",
    crew: "Iron Crown",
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
  set(
    (m) =>
      (s.kept || []).includes(m.id) ||
      (m.chapter ? (s.story[m.chapter] || 0) & 1 : bestLevel(s) >= m.level),
  );
// Moves that came with a level until their crew was in the story. Whoever had
// them then keeps them (`kept` in a save).
export const ONCE = { rail: 3, dash: 4, top: 6, second: 8 };
export const keptBy = (level) =>
  Object.keys(ONCE).filter((id) => level >= ONCE[id]);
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
