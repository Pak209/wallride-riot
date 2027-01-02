// Are the skate parts fair, and how hard are the three dares? Bots skate it.
//   node tools/war-balance.mjs parts [duels]   each part against street parts
//   node tools/war-balance.mjs stats [duels]   full stat sheets against an even one
//   node tools/war-balance.mjs dares [duels]   a stand-in for a person
// Both take one part, or one level, as the last word: several can run at once.
// Bots do not use every strength (rails, walls), so read it as a check that no
// part simply wins, not as a ranking.
import { Sim } from "../src/core/sim.js";
import { useMap } from "../src/core/world.js";
import { COMBAT, WAR } from "../src/core/config.js";
import { MAPS } from "../src/maps/index.js";
import { War } from "../src/story/war.js";
import { foeBuild } from "../src/story/foes.js";
import { combine } from "../src/progress/mods.js";
import {
  noStats,
  filled,
  statMods,
  pointsAt,
  KEYS,
} from "../src/progress/stats.js";
import { PARTS } from "../src/progress/parts.js";
import * as Save from "../src/progress/save.js";
import { offers, foeOf } from "../src/progress/wars.js";
const [what = "parts", n = 200, only] = process.argv.slice(2),
  rng = (seed) => () =>
    (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
COMBAT.botVsBot = 1;
const wits = {
  react: 0.22,
  parry: 0.2,
  aggression: 0.9,
  damage: 1,
  attackers: 1,
};
function duel(seed, map, one, two) {
  useMap(map);
  const s = new Sim(rng(seed)),
    war = new War({});
  s.start([one, two], false, true, war);
  while (!s.over && s.time < 600) {
    s.tick(1 / 60);
    s.drain(() => {});
  }
  return {
    won: s.won,
    time: s.time,
    rounds: war.round,
    timeouts: war.clock <= 0,
  };
}
// An even sheet of somebody of this level.
const spread = (level) => filled(noStats(), pointsAt(level));
const pct = (x) => Math.round(x * 100) + "%";
// What is tried, by name: a part against none, or a sheet against an even one.
const even = statMods(filled(noStats())),
  sheets = { even };
for (const [i, k] of KEYS.entries())
  for (const q of KEYS.slice(i + 1))
    sheets[k + " + " + q] = statMods({ ...noStats(), [k]: 10, [q]: 10 });
const stats = what === "stats",
  tries = stats
    ? sheets
    : {
        street: [],
        ...Object.fromEntries(
          Object.keys(PARTS).map((k) => [k, [PARTS[k].mod]]),
        ),
      };
if (what !== "dares")
  for (const [id, mine] of Object.entries(tries)) {
    if (only && only !== id) continue;
    let won = 0;
    for (let i = 0; i < +n; i++) {
      const who = i % 4,
        build = (mods) => ({
          mods: combine(mods),
          loadout: { kind: "BAT", tier: 0 },
          wits,
        }),
        a = { id: who, build: build(mine) },
        // The other side is a different body; both ends are played.
        b = {
          id: (who + 1 + ((i >> 2) % 3)) % 4,
          build: {
            ...build(stats ? even : []),
            side: 1,
            foe: { name: "", kind: "ace" },
          },
        },
        c = { id: b.id, build: a.build },
        d = { id: a.id, build: b.build };
      const map = MAPS[(i >> 3) % MAPS.length].id;
      if (duel(i * 77 + 3, map, a, b).won) won++;
      if (duel(i * 77 + 3, map, c, d).won) won++;
    }
    console.log(id.padEnd(18), pct(won / n / 2));
  }
else
  for (const [level, wars] of [
    [1, 0],
    [8, 4],
    [20, 12],
    [40, 30],
  ]) {
    if (only && +only !== level) continue;
    const line = [];
    for (let k = 0; k < 3; k++) {
      let won = 0,
        time = 0;
      for (let i = 0; i < +n; i++) {
        const s = Save.newSave(),
          who = i % 4;
        s.avatars[who].level = level;
        s.wars.won = wars;
        s.wars.lost = i;
        const o = offers(s, who)[k],
          skill = Math.min(1, level / 30),
          foe = foeOf(o),
          body = foe.bodies.find((b) => b !== who);
        const r = duel(
          i * 77 + 3,
          o.rival.arena,
          {
            id: who,
            build: {
              mods: combine([
                { damage: 1 + 0.1 * skill, hp: 15 * skill },
                ...(process.env.NO_STATS ? [] : statMods(spread(level))),
              ]),
              loadout: { kind: "BAT", tier: Math.round(skill * 2) },
              wits: {
                ...wits,
                react: 0.26 - 0.06 * skill,
                parry: 0.1 + 0.2 * skill,
              },
            },
          },
          {
            id: body,
            build: foeBuild(foe, body, o.rank, rng(i)),
          },
        );
        if (r.won) won++;
        time += r.time;
      }
      line.push(
        WAR.names[k] +
          " " +
          pct(won / n) +
          " in " +
          Math.round(time / n) +
          " s",
      );
    }
    console.log(
      ("level " + level + ", " + wars + " won").padEnd(20),
      line.join("   "),
    );
  }
