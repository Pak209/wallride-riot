// How hard is each chapter? A bot stands in for a person and tries it. It is
// a weak stand-in: it fights slower than people do, so read the numbers as
// easier or harder, not as how often a person would win.
//   node tools/story-balance.mjs [tries] [chapter] [lost before] [difficulty]
// Goals a bot does not chase by itself (the race, turf) are left out.
import { filled, noStats, pointsAt, statMods } from "../src/progress/stats.js";
import { Sim } from "../src/core/sim.js";
import { useMap } from "../src/core/world.js";
import { COMBAT, DIFFICULTY } from "../src/core/config.js";
import { CHAPTERS, rankOf } from "../src/story/chapters.js";
import { Story } from "../src/story/story.js";
import { combine } from "../src/progress/mods.js";
import { movesOf } from "../src/progress/moves.js";
import { need } from "../src/progress/save.js";
const [tries = 24, only, ease = 0, level = "normal"] = process.argv.slice(2),
  rng = (seed) => () =>
    (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
COMBAT.botVsBot = 1; // the bot stands in for a person
// People get better as the story goes on.
const person = (rank) => ({
  react: 0.26 - 0.08 * rank,
  parry: 0.1 + 0.2 * rank,
  aggression: 0.8 + 0.2 * rank,
  damage: 1,
  attackers: 1,
});
// The level somebody has who has come this far, at 450 XP for every chapter: bots
// made 460 to 660 in a match.
const levelBy = (i) => {
  let level = 1,
    xp = i * 450;
  while (xp >= need(level)) xp -= need(level++);
  return level;
};
CHAPTERS.forEach((c, i) => {
  if (only && c.id !== only) return;
  if (["race", "turf"].includes(c.goal.kind)) return;
  useMap(c.arena);
  const rank = rankOf(i),
    story = Object.fromEntries(CHAPTERS.slice(0, i).map((q) => [q.id, 1])),
    moves = process.env.ALL_MOVES
      ? undefined
      : movesOf({ story, avatars: [{ level: levelBy(i) }] });
  let won = 0,
    time = 0,
    hp = 0,
    stars = 0;
  for (let n = 0; n < +tries; n++) {
    const s = Object.assign(new Sim(rng(n * 77 + 3)), {
        level: DIFFICULTY[level],
      }),
      who = n % 4,
      script = new Story(c, rank, +ease);
    s.start(
      [who, ...[0, 1, 2, 3].filter((k) => k !== who)].map((id) => ({
        id,
        // Roughly what somebody owns by then.
        build: {
          mods: combine([
            { damage: 1 + 0.1 * rank, hp: Math.round(15 * rank) },
            ...(process.env.NO_STATS
              ? []
              : statMods(filled(noStats(), pointsAt(levelBy(i))))),
          ]),
          loadout: { kind: "BAT", tier: Math.round(rank * 2) },
          wits: person(rank),
          moves,
        },
      })),
      false,
      true,
      script,
    );
    while (!s.over && s.time < 400) {
      s.tick(1 / 60);
      s.drain(() => {});
    }
    if (s.won) {
      won++;
      time += s.time;
      hp += s.player.hp / s.player.maxHp;
      stars += (script.stars >> 1) & 1;
    }
  }
  console.log(
    String(i + 1).padStart(2),
    c.name.padEnd(18),
    ("won " + Math.round((won / tries) * 100) + "%").padEnd(10),
    won
      ? `in ${Math.round(time / won)} s (par ${c.par ?? "-"}, made ${Math.round((stars / won) * 100)}%), health left ${Math.round((hp / won) * 100)}%`
      : "",
  );
});
