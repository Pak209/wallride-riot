// Things to do besides fighting: turf tags in a match, a timed gate run in
// practice. Pure simulation, no DOM or Three.js.
import { TURF, RACE, POWER, FUEL } from "./config.js";
import { hypot, min, max } from "./math.js";
import { tags, gates } from "./world.js";
import { addFlow } from "../movement/skate.js";
import { refuel } from "../movement/fuel.js";

export const newGoals = () => ({
  tags: tags.map((t) => ({ ...t, owner: null })),
  leader: null, // skater holding enough tags to win
  hold: 0,
  gate: 0,
  racing: false,
  lap: 0,
  best: 0,
});
// A crew paints as one: its tags count together and it never takes its own.
const mates = (a, b) => a === b || !!(a.side && a.side === b.side);
export const held = (g, a) => {
  let n = 0;
  for (const t of g.tags) if (t.owner && mates(a, t.owner)) n++;
  return n;
};
const own = (g, a) => {
  let n = 0;
  for (const t of g.tags) if (t.owner === a) n++;
  return n;
};
export function touches(t, a) {
  return (
    hypot(a.x - t.x, a.z - t.z) < TURF.radius &&
    a.y > t.y - 1.9 &&
    a.y < t.y + 1.9 &&
    (t.kind !== "wall" || a.mode === "wall" || a.mode === "air")
  );
}
export function turfTick(sim, dt) {
  const g = sim.goals;
  for (const t of g.tags) {
    if (t.owner && !t.owner.hp) t.owner = null; // turf dies with its skater
    for (const a of sim.team) {
      // The course's guide (holo 2) paints nothing.
      if (
        !a.hp ||
        a.stun ||
        a.down ||
        a.holo === 2 ||
        (t.owner && mates(a, t.owner)) ||
        !touches(t, a)
      )
        continue;
      const lost = t.owner;
      t.owner = a;
      a.power = min(POWER.max, a.power + TURF.power);
      refuel(a, FUEL.pad);
      a.hp = min(a.maxHp, a.hp + TURF.heal);
      addFlow(a, sim, "Tag");
      sim.emit("tag", a, lost, t, held(g, a));
      break;
    }
  }
  const enough = (a) => a.hp && held(g, a) >= TURF.need;
  let lead = g.leader && enough(g.leader) ? g.leader : null;
  if (!lead) for (const a of sim.team) if (enough(a)) lead = a;
  // A crew goes by the name of whoever holds the most of its tags. When that
  // changes, or one of them is out, the clock runs on.
  if (lead && lead.side)
    for (const a of sim.team)
      if (a.hp && mates(a, lead) && own(g, a) > own(g, lead)) lead = a;
  if (lead && g.leader && lead !== g.leader && mates(lead, g.leader))
    g.leader = lead;
  if (lead !== g.leader) {
    if (lead) sim.emit("turf", lead);
    else if (g.leader) sim.emit("turfLost", g.leader);
    g.leader = lead;
    g.hold = TURF.hold;
  }
  if (lead && (g.hold = max(0, g.hold - dt)) === 0) return lead;
  return null;
}
export function raceTick(sim, dt) {
  const g = sim.goals,
    a = sim.player,
    q = gates[g.gate];
  if (g.racing) g.lap += dt;
  if (hypot(a.x - q.x, a.y + 1 - q.y, a.z - q.z) > RACE.radius) return;
  if (!g.racing) {
    g.racing = true;
    g.lap = 0;
  }
  const last = g.gate === gates.length - 1;
  g.gate = (g.gate + 1) % gates.length;
  a.power = min(POWER.max, a.power + RACE.power);
  refuel(a, FUEL.pad);
  const record = last && (!g.best || g.lap < g.best);
  sim.emit(last ? "lap" : "gate", a, null, record, g.lap);
  if (last) {
    if (record) g.best = g.lap;
    g.racing = false;
  }
}
