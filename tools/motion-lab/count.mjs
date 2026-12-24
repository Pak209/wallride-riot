// One worker of `motion-lab numbers`: plays scenarios for some skaters and
// writes their measures as JSON. Started by motion-lab.mjs.
import fs from "node:fs";
import v8 from "node:v8";
import { fakeDom } from "./dom.mjs";
import { measure, measureChain, measureFast, strip, judge } from "./measure.js";
const job = JSON.parse(process.argv[2]);
fakeDom();
const lab = await import(job.engine);
await lab.load([0, 1, 2, 3]).catch((e) => {
  if (!e.plain) throw e;
  process.stderr.write(e.message);
  process.exit(2);
});
const rows = [],
  blows = [],
  missed = [];
// At other rates of drawing only what a rate can spoil is asked again.
const AGAIN = {
  144: /^(hover|sink|tilt|slip|slipBlow|balance|reach|joint|hinge)$/,
  30: /^(hover|sink|tilt|slip|slipBlow|balance|reach|joint|hinge|through)$/,
};
for (const who of job.who)
  for (const name of job.names) {
    const sc = lab.SCENARIOS.find((s) => s.name === name);
    if (sc.who && !sc.who.includes(who)) continue;
    const put = (list, hz) =>
      list.forEach((r) => rows.push({ name, group: sc.group, who, hz, ...r }));
    const play = (o) =>
      lab.record(name, who, {
        foe: job.foe,
        fault: job.fault,
        phase: job.phase,
        ...o,
      });
    let at60 = null;
    for (const hz of job.hz) {
      const rec = play({ hz });
      if (rec.missed && hz === 60) missed.push(name + " " + who);
      if (hz === 60) {
        at60 = rec;
        put(measure(rec), 60);
      } else {
        put(
          measure(rec).filter((r) => (AGAIN[hz] || AGAIN[144]).test(r.m)),
          hz,
        );
        if (hz > 60) put(measureFast(rec), hz);
        else if (at60) put([judge(apart(at60, rec))], hz);
      }
    }
    if (sc.foe && job.chain) {
      const c = measureChain(
        play({ hz: job.chain, rate: job.chain, phase: 0 }),
      );
      put(c.rows, job.chain);
      if (sc.group === "blow" || sc.group === "tool")
        c.blows.forEach((b) => blows.push({ name, who, ...b }));
    }
  }
// The same tick must look the same however often the screen draws.
function apart(a, b) {
  const x = strip(a),
    y = strip(b),
    by = new Map(x.f.map((f) => [a.frames[f.i].tick, f.a])),
    list = [];
  for (const f of y.f) {
    const p = by.get(b.frames[f.i].tick);
    // A knocked out body is not steered any more: small things grow large.
    if (!p || !(f.a.hp > 0)) continue;
    let d = 0;
    for (const k of ["R.hand", "L.hand", "R.foot", "L.foot", "head", "hips"]) {
      const i = x.at[k] * 3;
      d = Math.max(
        d,
        Math.hypot(
          p.P[i] - p.x - (f.a.P[i] - f.a.x),
          p.P[i + 1] - p.y - (f.a.P[i + 1] - f.a.y),
          p.P[i + 2] - p.z - (f.a.P[i + 2] - f.a.z),
        ),
      );
    }
    list.push([d * 100, f.t]);
  }
  list.sort((p, q) => p[0] - q[0]);
  const w = list[Math.floor(list.length * 0.9)] || [0, 0];
  return { m: "rate", v: w[0], at: w[1] };
}
const cost = job.cost && {
  times: lab.cost(),
  bytes: ["cruise12", "string3", "turn90Left"].map((n) => {
    globalThis.gc?.();
    return [n, lab.garbage(n, () => v8.getHeapStatistics().used_heap_size)];
  }),
};
fs.writeFileSync(job.out, JSON.stringify({ rows, blows, missed, cost }));
