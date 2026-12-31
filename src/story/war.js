// A Parts War inside the match simulation: one rival, best of three rounds.
// Pure rules, no DOM. What is on the table is src/progress/wars.js's business.
import { WAR } from "../core/config.js";
import { max } from "../core/math.js";
import { spawns } from "../core/world.js";
import { atan2 } from "../core/math.js";
// What a skater carries from one round into the next.
const KEPT = ["score", "tally", "kos", "hits", "bestCombo", "bestFlow"];
export class War {
  constructor(offer) {
    this.offer = offer;
    this.war = true;
    this.live = true;
    this.turf = false;
    this.rounds = [0, 0]; // won by the player, and by the rival
    this.round = 1;
    this.rest = 0;
    this.last = null; // who took the last round
    this.kos = 0;
  }
  begin(sim) {
    this.clock = WAR.time;
    this.from = 0; // when this round began
    this.face(sim);
    sim.emit("arrive", sim.team[1], null, sim.team[1].build.foe);
  }
  face(sim) {
    const [p, r] = sim.team;
    for (const [a, b] of [
      [p, r],
      [r, p],
    ])
      a.yaw = atan2(b.x - a.x, b.z - a.z);
  }
  ring(time) {
    return max(
      WAR.ringEnd,
      WAR.ringStart -
        (max(0, time - this.from - WAR.ringWait) *
          (WAR.ringStart - WAR.ringEnd)) /
          WAR.ringTime,
    );
  }
  event(sim, type, a) {
    if (type === "ko" && a === sim.player) this.kos++;
  }
  tick(sim, dt) {
    if (this.rest > 0) {
      if ((this.rest -= dt) <= 0) this.next(sim);
      return;
    }
    const [p, r] = sim.team;
    this.clock = max(0, this.clock - dt);
    if (p.hp && r.hp && this.clock > 0) return;
    // Both down in the same step: nobody has it, and it is skated again.
    let who = null;
    if (p.hp || r.hp) {
      const mine = p.hp / p.maxHp,
        theirs = r.hp / r.maxHp;
      who =
        mine === theirs ? (p.score >= r.score ? p : r) : mine > theirs ? p : r;
    }
    if (who) this.rounds[who === p ? 0 : 1]++;
    this.last = who;
    if (Math.max(...this.rounds) >= WAR.need) return sim.finish(who);
    this.rest = WAR.rest;
    sim.emit("roundOver", p, who);
  }
  next(sim) {
    this.round++;
    this.rest = 0;
    this.clock = WAR.time;
    this.from = sim.time;
    sim.zone = this.ring(sim.time);
    for (const q of sim.pellets) q.live = false;
    sim.team.forEach((a, i) => {
      const kept = KEPT.map((k) => a[k]);
      sim.place(a, spawns[i], 0, a.bot);
      KEPT.forEach((k, n) => (a[k] = kept[n]));
    });
    this.face(sim);
    sim.emit("round", sim.player, sim.team[1], null, this.round);
  }
  progress() {
    return "Round " + this.round + "　 /　 " + this.rounds.join(" : ");
  }
}
