// Do the fighting styles win matches they should not? Two bots bring a style, two
// do not; who has it goes round, so that every skater is on both sides equally.
//   node tools/style-balance.mjs [matches] [skater: only they and one without]
import { Sim } from "../src/core/sim.js";
import { useMap, MAPS } from "../src/core/world.js";
const N = +process.argv[2] || 60,
  only = process.argv[3] == null ? -1 : +process.argv[3],
  rng = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296,
  PAIRS = [
    [0, 1],
    [2, 3],
    [0, 2],
    [1, 3],
    [0, 3],
    [1, 2],
  ];
let won = 0,
  used = 0;
const by = [0, 0, 0, 0],
  n = [0, 0, 0, 0];
for (let m = 0; m < N; m++) {
  useMap(MAPS[m % 4].id);
  const s = new Sim(rng(m * 131 + 7)),
    has = only < 0 ? PAIRS[m % 6] : m % 2 ? [only] : [],
    way = (m / 6) & 1;
  s.start(
    [0, 1, 2, 3].map((id) => ({
      id,
      build: has.includes(id) ? { style: 3, way } : {},
    })),
    false,
    true,
  );
  while (!s.over) {
    s.tick(1 / 60);
    s.drain((e) => e.type === "swing" && e.data.style === "on" && used++);
  }
  for (const id of has) n[id]++;
  if (s.winner && has.includes(s.winner.id)) (won++, by[s.winner.id]++);
}
console.log(
  `with a style won ${((100 * won) / N).toFixed(0)}% of ${N}, used ${(used / N).toFixed(1)} times a match; by skater ${by.map((w, i) => w + "/" + n[i]).join(" ")}`,
);
