// Plays whole online matches in memory: every guest is a bot with its own copy
// of the match behind a slow, leaky line. Checks that all copies end alike and
// reports how far guests were moved by corrections.
//   node tools/playtest-online.mjs [--matches 12] [--seed 1] [--delay 60] [--loss 5]
import { Sim } from "../src/core/sim.js";
import { MAPS, useMap, LIMIT } from "../src/core/world.js";
import { MATCH } from "../src/core/config.js";
import { botIntent } from "../src/ai/ai.js";
import * as Save from "../src/progress/save.js";
import { Host, Guest, pair } from "../src/net/room.js";
import { castOf } from "../src/net/seats.js";
import { scriptOf } from "../src/story/team.js";
import { STYLES } from "./playtest.mjs";
const arg = (k, d) => {
  const i = process.argv.indexOf("--" + k);
  return i < 0 ? d : +process.argv[i + 1];
};
const DT = 1 / 60,
  rng = (seed) => () =>
    (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const problems = [],
  rows = [];
for (let n = 0; n < arg("matches", 12); n++) {
  const seed = arg("seed", 1) + n,
    m = MAPS[n % MAPS.length],
    // A free for all, two a side, three a side.
    size = [0, 2, 3][n % 3],
    guests = 1 + ((n * 2) % (size === 3 ? 5 : 3)),
    line = {
      delay: arg("delay", 60) / 1000,
      jitter: 0.02,
      loss: arg("loss", 5) / 100,
    },
    bad = (s) => problems.push(`#${seed} ${m.id}: ${s}`);
  useMap(m.id);
  const begin = (sim, plan, you) => {
    const ids = castOf(
      plan.team.map((t) => t.id),
      you,
    );
    sim.start(
      plan.team.map((t, i) => ({ id: ids[i], build: t.build })),
      false,
      false,
      scriptOf(plan),
    );
    sim.team.forEach((a, i) => (a.bot = plan.team[i].bot));
    sim.player = sim.team[you];
  };
  const hs = new Sim(rng(seed)),
    host = new Host(hs, Save.newSave(), "Host", {
      lobby() {},
      start: (p, you) => begin(hs, p, you),
      event() {},
    });
  host.set({ size, need: 1 + (n % 2) });
  const list = Array.from({ length: guests }, (_, i) => {
    const wire = pair({ ...line, random: rng(seed * 31 + i) }),
      sim = new Sim(rng(seed * 77 + i));
    host.add(wire.a);
    const q = { wire, sim, over: 0, hits: 0 };
    if ((n + i) % 2 === 0) q.ride = STYLES.rider(rng(seed * 13 + i));
    q.g = new Guest(
      sim,
      Save.newSave(),
      "G" + i,
      {
        lobby() {},
        start: (p, you) => begin(sim, p, you),
        event: (e) =>
          e.type === "over" ? q.over++ : e.type === "hit" && q.hits++,
        closed: (why) => bad("guest dropped: " + why),
      },
      wire.b,
      (i + 1) % 4,
    );
    return q;
  });
  const mail = () => list.forEach((q) => q.wire.run(DT));
  for (let i = 0; i < 60; i++) mail();
  host.set({ map: m.id, bots: n % 2 === 0 });
  host.start();
  let jump = 0,
    fixes = 0,
    count = 0,
    bytes = 0,
    sent = 0;
  for (const q of host.peers) {
    const f = q.link.fast;
    q.link.fast = (b) => ((bytes += b.length), sent++, f(b));
  }
  for (
    let i = 0;
    i < 60 * (size ? 480 : MATCH.time + 5) && // the last word needs time to arrive
    (host.playing || list.some((q) => q.g.playing));
    i++
  ) {
    mail();
    const pilot = (sim) => (I) =>
      sim.player.hp && botIntent(sim.player, I, sim, DT);
    if (host.playing) host.tick(DT, pilot(hs));
    for (const { g, sim, ride } of list) {
      // Every other guest leaves the skating to auto-skate: both copies of
      // the match have to steer it alike.
      g.tick(
        DT,
        ride ? (I) => sim.player.hp && ride(sim.player, I, sim) : pilot(sim),
      );
      if (!g.playing) continue;
      sim.team.forEach((a, k) => {
        if (!Number.isFinite(a.x + a.y + a.z + a.vx + a.hp + a.score))
          bad("a number went bad");
        if (Math.abs(a.x) > LIMIT + 1 || Math.abs(a.z) > LIMIT + 1 || a.y < -1)
          bad("outside the arena");
        if (!g.fixes[k]) return;
        const d = Math.hypot(g.fixes[k].x, g.fixes[k].y, g.fixes[k].z);
        jump = Math.max(jump, d);
        fixes += d;
        count++;
      });
    }
  }
  if (!hs.over) bad("the match did not end");
  for (const { g, sim, over } of list) {
    if (g.playing || !sim.over || over !== 1) bad("a guest did not finish");
    if (sim.team.indexOf(sim.winner) !== hs.team.indexOf(hs.winner))
      bad("different winners");
    sim.team.forEach((a, i) => {
      if (a.score !== hs.team[i].score || a.kos !== hs.team[i].kos)
        bad("different scores");
    });
  }
  rows.push({
    seed,
    arena: m.id,
    sides: size || "-",
    guests,
    seconds: Math.round(hs.time),
    KOs: hs.team.reduce((s, a) => s + a.kos, 0),
    "hits shown": Math.min(...list.map((q) => q.hits)),
    "mean fix m": +(fixes / count).toFixed(3),
    "KB/s each": +(((bytes / sent) * 20) / 1000).toFixed(1),
  });
}
console.table(rows);
console.log(
  problems.length
    ? [...new Set(problems)].slice(0, 30).join("\n")
    : "No problems found.",
);
process.exitCode = problems.length ? 1 : 0;
