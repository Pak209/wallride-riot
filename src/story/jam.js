// A Trick Jam inside the match simulation: four skaters, one clock, nobody can
// be hurt, and the most points for tricks win. Pure rules, no DOM.
import { JAM } from "../core/config.js";
import { max, atan2 } from "../core/math.js";

export const CREW = 9; // all of one side: they leave each other alone
// What somebody has, with the line they are still on.
export const jamScore = (a) => a.score + a.tally.line * a.tally.mult;
export class Jam {
  constructor() {
    this.jam = true;
    this.live = true;
    this.calm = true; // nobody fights: the trick button is there at all times
    this.turf = false;
    this.clock = JAM.time;
    this.best = 0; // the longest chain of the player
  }
  begin(sim) {
    for (const a of sim.team) a.yaw = atan2(-a.x, -a.z);
  }
  event(sim, type, a, b, data) {
    if (type === "nailed" && a === sim.player) this.best = max(this.best, data);
  }
  placeOf(sim, a) {
    return (
      1 + sim.team.filter((b) => b !== a && jamScore(b) > jamScore(a)).length
    );
  }
  tick(sim, dt) {
    this.clock = max(0, this.clock - dt);
    // Whoever is in the air when the time is up may still land it.
    if (this.clock > 0) return;
    this.over = (this.over || 0) + dt;
    const up = sim.team.some((a) => a.mode !== "ground");
    if (up && this.over < JAM.last) return;
    let best = sim.team[0];
    for (const a of sim.team) if (jamScore(a) > jamScore(best)) best = a;
    this.place = this.placeOf(sim, sim.player);
    sim.finish(best, true);
  }
  progress(sim) {
    const n = this.placeOf(sim, sim.player);
    return ["", "1st", "2nd", "3rd", "4th"][n] + " of " + sim.team.length;
  }
}
