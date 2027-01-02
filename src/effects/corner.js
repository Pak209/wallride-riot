// Crew members on their corners in town: bodies for those who stand near the lens.
// At most one of each of the four bodies is made, when the town opens: it takes a
// tenth of a second, which one would feel while skating.
import { Sim } from "../core/sim.js";
import { Others } from "./others.js";
import { foeLook } from "../story/foes.js";

const NEAR = 75; // metres at which one is put there
export class Corners {
  // `plain`: the look of somebody who wears nothing special.
  constructor(colors, plain) {
    this.plain = plain;
    this.colors = colors;
    this.others = new Others();
    this.cast = [null, null, null, null];
    this.team = null;
  }
  // A skater who never does anything, in body `id`.
  make(id) {
    if (!this.team) {
      const idle = {
        town: true,
        live: true,
        begin() {},
        event() {},
        tick() {},
      };
      const sim = new Sim(() => 0.5);
      sim.start(
        [0, 1, 2, 3].map((id) => ({ id })),
        false,
        false,
        idle,
      );
      this.team = sim.team;
    }
    const a = this.team.find((q) => q.id === id);
    a.bag.fill(null);
    a.gear = null;
    return (this.cast[id] = this.others.add(a, this.colors[id]));
  }
  // All but the player's own, if their models are there.
  warm(me) {
    for (const id of [0, 1, 2, 3])
      if (id !== me && !this.cast[id]) this.make(id);
  }
  // `places`: those of the town, or null anywhere else. `me`: the player's own body.
  update(dt, clock, camera, places, me) {
    for (const o of this.others.list)
      o.a.root.visible = o.a.pad.visible = false;
    if (!places) return;
    const c = camera.position,
      free = [0, 1, 2, 3],
      far = (q) => Math.hypot(q.x - c.x, q.z - c.z),
      all = places
        .filter((q) => q.act === "gang" && far(q) < NEAR)
        .sort((p, q) => far(p) - far(q));
    for (const o of this.others.list) o.a.ry = -999; // nobody sees them there
    for (const q of all) {
      // The body they fight in, as far as nobody else near has it.
      const id =
        q.bodies.find((i) => i !== me && free.includes(i)) ??
        free.find((i) => i !== me) ??
        free[0];
      if (id === undefined) break;
      free.splice(free.indexOf(id), 1);
      const o = this.cast[id] || this.make(id);
      if (!o) continue; // the models are still on their way
      const { a } = o;
      if (o.who !== q.name) {
        o.who = q.name;
        o.look.put({ ...this.plain, ...foeLook(q.foe) });
        o.at = null;
      }
      a.x = a.rx = q.x;
      a.y = a.ry = q.y;
      a.z = a.rz = q.z;
      a.yaw = q.yaw;
    }
    this.others.update(dt, clock, camera);
  }
}
