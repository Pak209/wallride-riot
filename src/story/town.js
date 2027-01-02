// Kagari Ward as a match script: nobody is against anybody, nothing ends. The
// player skates about by the same rules as in a match, finds doors, friends
// and hidden capsules, and the game opens what is behind them. No DOM.
import { TOWN, POWER, SQUARE } from "../core/config.js";
import { hypot, abs, min, max, atan2, wrap, exp } from "../core/math.js";
import { groundAt, collide, map } from "../core/world.js";
import { route, way } from "../core/nav.js";
import { refuel } from "../movement/fuel.js";
import {
  PLACES,
  CAPSULES,
  LOOP,
  CORNERS,
  HIDEOUTS,
  HAUNTS,
  capsuleAt,
  wardAt,
} from "../maps/town.js";
import { CREW_LIST } from "./crews.js";
import { streetFight } from "./chapters.js";
import { KINDS } from "./foes.js";
export const SIDE = 9; // all who skate here: they cannot hurt each other
// Where the next chapter waits: on this side of a gate, off its middle.
const before = ([x, z]) => {
  const [a, b] = TOWN.chapter,
    k = 1 - a / hypot(x, z);
  return [x * k + (z ? b : 0), z * k + (x ? b : 0)];
};

export class Town {
  // `found`: numbers of the capsules that are open. `at`: { x, y, z, yaw } to
  // come back to. `story`: { gate, name }, the arena at whose gate the next
  // chapter waits and what it is called.
  // `beaten`: ids of the crews whose boss has been.
  // `mine`: wards under the player's own `emblem` (progress/claims.js).
  // `lost`: bodies of the skaters one has yet to find.
  // `out`: { crew id: number in its `gang` } of who is in the street.
  constructor({
    found = [],
    at = null,
    story = null,
    beaten = [],
    out = {},
    mine = [],
    emblem = null,
    lost = [],
  } = {}) {
    this.beaten = beaten;
    this.mine = mine;
    this.emblem = emblem;
    this.lost = lost;
    this.town = true;
    this.calm = true; // nobody fights here: tricks have their button at all times
    this.live = true;
    this.turf = false;
    this.found = new Set(found);
    this.at = at;

    this.people = () => []; // others in the shared town: { n, name, a }
    this.near = null; // what E would open: a place, or { friend }
    this.opened = null; // what it has just opened; whoever reads it clears it
    this.spot = null; // where the marker leads
    this.safe = null; // the last place the player stood on firmly
    this.ward = null; // the part of town the player is in
    this.since = 0;
    this.still = 0;
    this.leg = 0;
    this.stuck = 0;
    this.capsules = CAPSULES.map((c, i) => ({ i, ...capsuleAt(c, groundAt) }));
    // The story waits at the gate of an arena, a boss up where the crew lives.
    const up = story?.boss && HIDEOUTS[story.gate],
      gate = story && PLACES.find((p) => p.id === story.gate);
    this.places = [
      ...PLACES,
      ...(gate
        ? [
            {
              id: "chapter",
              act: "chapter",
              name: story.name,
              at: up || before(gate.at),
              crew: story.gate,
            },
          ]
        : []),
      ...CREW_LIST.flatMap((k) => [
        ...(HIDEOUTS[k.id] && !(up && story.gate === k.id)
          ? [
              {
                id: "hide-" + k.id,
                act: "hideout",
                crew: k.id,
                color: k.color,
                name: "Hideout of " + k.name,
                at: HIDEOUTS[k.id],
              },
            ]
          : []),
        ...(k.id in out ? [corner(k, out[k.id])] : []),
      ]),
    ].map((p) => ({
      ...p,
      x: p.at[0],
      y: p.at[2] ?? groundAt(p.at[0], p.at[1], 0.5),
      z: p.at[1],
    }));
  }
  begin(sim) {
    const p = sim.player;
    if (this.at) {
      Object.assign(p, this.at, { vx: 0, vz: 0, speed: 0 });
      p.px = p.x;
      p.py = p.y;
      p.pz = p.z;
    }
    for (const a of sim.team)
      if (a !== p && this.lost.includes(a.id)) {
        const [x, z] = HAUNTS[a.id];
        Object.assign(a, { x, z, y: groundAt(x, z, 0.5), yaw: atan2(-x, -z) });
        ((a.px = a.x), (a.py = a.y), (a.pz = a.z));
      }
    this.keep(p);
    this.lead();
  }
  keep(p) {
    this.safe = { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
  }
  lead() {
    const g = this.places.find((q) => q.id === "chapter");
    this.spot = g ? { x: g.x, y: g.y + 1.5, z: g.z } : null;
    // The street below it, if it is up on a roof.
    this.foot = g && g.at.length > 3 ? { x: g.at[3], y: 0, z: g.at[4] } : null;
  }
  event() {}
  // Where auto-skate takes the player: the marked place, or the foot of what
  // floats there. Up to a hideout one has to climb by oneself.
  ride() {
    if (this.foot) return this.foot;
    const s = this.spot;
    return s && { x: s.x, y: groundAt(s.x, s.z, s.y), z: s.z };
  }
  // Before anybody moves: at a door the weapon button opens it instead.
  before(sim) {
    const I = sim.player.intent;
    if (!I.gear || !this.near) return;
    I.gear = false;
    this.opened = this.near;
  }
  // Friends stand about, and the last one skates his rounds.
  intent(a, I, sim, dt) {
    for (const k in I) if (typeof I[k] === "boolean") I[k] = false;
    I.steer = I.look = I.slot = I.trick = 0;
    I.aim = null;
    const p = sim.player,
      d = hypot(p.x - a.x, p.z - a.z),
      rounds =
        a === sim.team[sim.team.length - 1] &&
        !this.lost.includes(a.id) &&
        d > TOWN.reach + 0.8;
    if (!rounds) {
      I.idle = I.brake = true;
      if (d < TOWN.friend && hypot(a.vx, a.vz) < 1)
        a.yaw += wrap(atan2(p.x - a.x, p.z - a.z) - a.yaw) * (1 - exp(-5 * dt));
      return true;
    }
    let [x, z] = LOOP[this.leg];
    if (hypot(x - a.x, z - a.z) < 5) {
      this.leg = (this.leg + 1) % LOOP.length;
      [x, z] = LOOP[this.leg];
    }
    const known = route(a, x, 0, z);
    I.aim = known ? atan2(way.x - a.x, way.z - a.z) : atan2(x - a.x, z - a.z);
    I.push = true;
    I.jump = !!(known && way.leap && a.mode === "ground");
    this.stuck = hypot(a.vx, a.vz) < 2 ? this.stuck + dt : 0;
    if (this.stuck > 3)
      ((this.stuck = 0), (this.leg = (this.leg + 1) % LOOP.length));
    return true;
  }
  tick(sim, dt) {
    const p = sim.player;
    p.power = min(POWER.max, p.power + TOWN.power * dt);
    refuel(p, TOWN.fuel * dt);
    this.still = p.mode === "ground" && !p.down ? this.still + dt : 0;
    if (this.still > TOWN.safe) this.keep(p);
    // Whoever comes into another part of town, and stays, is told its name.
    const ward = wardAt(p.x, p.z);
    this.since = ward && ward !== this.ward ? this.since + dt : 0;
    if (this.since > TOWN.arrive) {
      this.ward = ward;
      this.since = 0;
      sim.emit("ward", p, null, ward);
    }
    // The nearest thing that answers.
    let best = TOWN.reach,
      near = null;
    for (const q of this.places) {
      const d = hypot(p.x - q.x, p.z - q.z);
      if (d < best && abs(p.y - q.y) < TOWN.high) ((best = d), (near = q));
    }
    for (const a of sim.team) {
      if (a === p) continue;
      const d = hypot(p.x - a.x, p.z - a.z);
      if (d < best && abs(p.y - a.y) < TOWN.high)
        ((best = d), (near = { act: "friend", friend: a }));
    }
    for (const q of this.people()) {
      const d = hypot(p.x - q.a.x, p.z - q.a.z);
      if (d < SQUARE.meet && d < best && abs(p.y - q.a.y) < TOWN.high)
        ((best = d), (near = { act: "person", person: q, name: q.name }));
    }
    this.near = near;
    for (const c of this.capsules)
      if (
        !this.found.has(c.i) &&
        hypot(p.x - c.x, p.y - c.y, p.z - c.z) < TOWN.grab
      ) {
        this.found.add(c.i);
        sim.emit("capsule", p, null, c, this.found.size);
      }
  }
  // Which way a capsule that is still hidden lies, for those who ask.
  hint() {
    const c = this.capsules.find((q) => !this.found.has(q.i));
    if (!c) return null;
    const quarter = wardAt(c.x, c.z)?.name || "the ring street";
    return { ...c, quarter };
  }
  // Where somebody is who has not been found.
  where(id) {
    return wardAt(...HAUNTS[id])?.name;
  }
  progress() {
    return "Capsules " + this.found.size + " of " + CAPSULES.length;
  }
}
// Somebody of crew `k` on their corner.
function corner(k, n) {
  const at = CORNERS[k.id][n],
    { name, waves } = streetFight(k, n);
  return {
    id: "gang-" + k.id,
    act: "gang",
    crew: k.id,
    n,
    color: k.color,
    name: name + " of " + k.name,
    foe: waves[0][0],
    bodies: waves[0][0].bodies || KINDS[waves[0][0].kind].bodies,
    at,
    // They look where most people come from.
    yaw: atan2(-at[0], -at[1]),
  };
}
// Stand a little in front of a door, looking at the street, when coming back.
export function outside(id) {
  const q = PLACES.find((p) => p.id === id);
  if (!q || map.id !== "town") return null;
  const [dx, dz] = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[q.face];
  // Not in an alley that is too narrow for it.
  const off = [2.5, 1].find(
      (d) =>
        !collide({ x: q.at[0] + dx * d, y: 0, z: q.at[1] + dz * d }, 0.4).hit,
    ),
    x = q.at[0] + dx * (off || 0),
    z = q.at[1] + dz * (off || 0);
  return { x, z, y: max(0, groundAt(x, z, 0.5)), yaw: atan2(dx, dz) };
}
