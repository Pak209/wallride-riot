// Full bot-only matches. Each difficulty has its own test file so Node runs
// them side by side.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim } from "../src/core/sim.js";
import { DIFFICULTY, MATCH, MOVE } from "../src/core/config.js";
const DT = 1 / 60;
function rng(seed) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
}
export const play = (...levels) =>
  test(
    "bot-only matches finish without soft locks on " + levels.join(),
    (t) => {
      const tally = {},
        used = {},
        scores = [];
      let longest = 0,
        total = 0;
      for (const level of levels)
        for (let n = 0; n < 10; n++) {
          const s = new Sim(rng(n * 31 + 5));
          s.level = DIFFICULTY[level];
          s.start(
            [0, 1, 2, 3].map((k) => ({ id: (k + n) % 4 })),
            false,
            true,
          );
          let still = 0;
          while (!s.over && s.time < MATCH.time + 5) {
            s.tick(DT);
            s.drain((e) => (used[e.type] = (used[e.type] || 0) + 1));
            for (const a of s.team) {
              assert.ok(Number.isFinite(a.x + a.y + a.z), "finite");
              if (a.hp && a.speed < 0.3 && !a.stun && !a.down) still++;
            }
          }
          assert.ok(s.over, "match ended");
          longest = Math.max(longest, s.time);
          total += s.time;
          scores.push(...s.team.map((a) => a.score));
          const w = s.team.find((a) => a.hp);
          if (w) tally[w.prof.name] = (tally[w.prof.name] || 0) + 1;
          assert.ok(still < s.time * 60 * 0.4, "stuck ticks " + still);
        }
      t.diagnostic(
        `wins ${JSON.stringify(tally)}; mean ${(total / (levels.length * 10)).toFixed(0)} s, longest ${longest.toFixed(0)} s`,
      );
      scores.sort((a, b) => a - b);
      t.diagnostic(
        "scores " + [0.1, 0.5, 0.9].map((q) => scores[(scores.length * q) | 0]),
      );
      t.diagnostic(JSON.stringify(used));
      for (const k of [
        "wall",
        "grind",
        "pad",
        "tag",
        // Easy bots try to parry but land one in ten matches at best, so for
        // them the attempt counts.
        levels.includes("easy") ? "guard" : "parry",
        "dodge",
        "pickup",
        "throw",
        "splat",
        "ko",
        "leap",
        "use",
        "shoot",
        "scrap",
        "ring",
        "crown",
        "rushWon",
      ])
        assert.ok(used[k] > 0, "bots never used " + k);
      assert.ok(MOVE.maxSpeed > 30);
    },
  );
