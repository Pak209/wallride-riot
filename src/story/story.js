// Runs one story chapter inside the match simulation. Pure rules, no DOM.
import { STORY, TURF } from "../core/config.js";
import {
  hypot,
  max,
  min,
  abs,
  sin,
  cos,
  wrap,
  atan2,
  PI,
} from "../core/math.js";
import {
  loot,
  groundAt,
  clearance,
  blocker,
  BANK,
  LIMIT,
} from "../core/world.js";
import { raceTick, turfTick } from "../core/goals.js";
import { rushTick } from "../core/rush.js";
import { sync, newSlot } from "../items/bag.js";
import { startMove } from "../combat/combat.js";
import { nodes, nodeAt, fieldTo, rollsTo } from "../core/nav.js";
import { KINDS, foeBuild } from "./foes.js";
import { CHAPTERS, bossOf } from "./chapters.js";
import { crewMoves } from "../progress/moves.js";

// Who turns up in which skater's body when the chapter opens, for a player
// on body `me`: { name: id }. The same choice `Story.body` makes.
export function casting(chapter, me) {
  const taken = new Set([me]),
    cast = {};
  for (const foe of chapter.waves[0]) {
    const id = (foe.bodies || KINDS[foe.kind].bodies).find(
      (i) => !taken.has(i),
    );
    if (id == null) continue;
    taken.add(id);
    cast[foe.name] = id;
  }
  return cast;
}
const spot = { x: 0, y: 0, z: 0 };
export class Story {
  // `ease`: how many times the player has just failed this chapter.
  constructor(chapter, rank, ease = 0) {
    this.chapter = chapter;
    this.rank = rank;
    this.ease = min(STORY.ease, ease);
    this.goal = chapter.goal;
    this.moves = crewMoves(
      CHAPTERS,
      // Who is met in the street knows what their crew knows.
      chapter.street
        ? bossOf(chapter.arena)
        : CHAPTERS.findIndex((c) => c.id === chapter.id),
    );
    this.live = true;
    this.turf = this.goal.kind === "turf"; // tags count in this chapter only
    // Which rush keeps coming back, if the chapter is about one.
    this.rush = { drones: 1, crown: 3 }[this.goal.kind] || 0;
  }
  begin(sim) {
    this.wave = 0;
    this.count = 0;
    this.held = 0;
    this.kos = 0;
    this.queue = []; // foes waiting to roll in: { foe, at }
    this.used = []; // where the last few rolled in: { x, z, t }
    this.turn = -1;
    this.apart = 0; // seconds in which no foe got to the player
    this.up = false; // are they where nobody can simply roll to?
    this.perch = { x: 0, y: 0, z: 0 }; // where they have been since
    this.next = 0;
    this.stars = 0;
    this.clock =
      this.goal.kind === "race"
        ? (this.goal.start ?? STORY.gateStart)
        : this.goal.time || 0;
    for (const a of sim.team) if (a !== sim.player) a.hp = 0;
    if (this.ease) {
      const p = sim.player;
      p.hp = p.maxHp = Math.round(p.maxHp * (1 + STORY.easeHp * this.ease));
      p.mods = {
        ...p.mods,
        damage: p.mods.damage * (1 + STORY.easeDamage * this.ease),
      };
    }
    // Hunters come back for as long as the job takes; waves do not.
    this.endless = this.goal.kind !== "waves";
    this.pool = this.endless ? this.chapter.waves.flat() : null;
    if (this.rush) sim.rush.next = 4;
    this.send(sim, this.chapter.waves[0], 1.2);
  }
  send(sim, foes, wait) {
    foes.forEach((foe, i) =>
      this.queue.push({ foe, at: sim.time + wait + i * 0.35 }),
    );
    this.next = foes.length;
  }
  get foesLeft() {
    return this.queue.length;
  }
  standing(sim) {
    let n = 0;
    for (const a of sim.team) if (a.side && a.hp) n++;
    return n;
  }
  // The skater body a foe borrows: a free one, of the kind that suits it.
  body(sim, foe) {
    const want = foe.bodies || KINDS[foe.kind].bodies;
    let best = null,
      score = 9;
    for (const a of sim.team) {
      if (a === sim.player || a.hp || sim.time - a.outAt < 1.1) continue;
      const k = want.indexOf(a.id);
      if (k < score) ((score = k), (best = a));
    }
    return best;
  }
  // Free ground in plain sight of the player? The wide line keeps corners
  // off; the thin one counts the wall the player is touching.
  open(p, x, y, z) {
    spot.x = x;
    spot.y = y;
    spot.z = z;
    return (
      !blocker(spot) &&
      clearance(p.x, p.y + 1.1, p.z, x, y + 1.1, z, 0.7) >= 1 &&
      clearance(p.x, p.y + 1.5, p.z, x, y + 1.3, z, 0) >= 1
    );
  }
  // What a place costs for having somebody there, or a while ago.
  crowd(sim, x, z) {
    let v = 0;
    for (const a of sim.team) if (a.hp && hypot(a.x - x, a.z - z) < 5) v += 40;
    for (const u of this.used)
      if (sim.time - u.t < STORY.fresh && hypot(u.x - x, u.z - z) < 5) v += 40;
    return v;
  }
  // Where a foe rolls in: in plain sight of the player, ahead of them if
  // there is room, on their level, and not where the last one came from.
  entry(sim) {
    const p = sim.player;
    let best = null,
      score = 1e9;
    for (let i = 0; i < 16 * STORY.rings.length; i++) {
      const off = ((i >> 1) % 8) * (PI / 8),
        t = p.yaw + (i & 1 ? -off - PI / 8 : off),
        d = STORY.rings[i >> 4],
        x = p.x + sin(t) * d,
        z = p.z + cos(t) * d,
        out = max(abs(x), abs(z));
      if (out > LIMIT - 2) continue;
      const y = groundAt(x, z, p.y + 0.6);
      if (!this.open(p, x, y, z)) continue;
      const v =
        abs(wrap(t - p.yaw)) * STORY.ahead +
        abs(y - p.y) * STORY.level +
        (i < 32 ? 0 : 12) + // the first two distances are the best ones
        (out > BANK.from - 1 ? 8 : 0) +
        this.crowd(sim, x, z) +
        sim.random() * 4;
      if (v < score) ((score = v), (best = { x, y, z }));
    }
    // Boxed in: one of the arena's known open places will do, in sight and
    // near by if there is one like that.
    if (!best)
      for (const s of loot) {
        const d = hypot(s.x - p.x, s.z - p.z),
          y = groundAt(s.x, s.z, 99),
          v =
            abs(d - 20) +
            abs(y - p.y) * STORY.level +
            abs(wrap(atan2(s.x - p.x, s.z - p.z) - p.yaw)) * STORY.ahead +
            (d < STORY.near ? 60 : 0) +
            (d > STORY.far ? 200 : 0) +
            (this.open(p, s.x, y, s.z) ? 0 : 100) +
            this.crowd(sim, s.x, s.z) +
            sim.random() * 6;
        if (v < score) ((score = v), (best = { x: s.x, y, z: s.z }));
      }
    this.used.push({ x: best.x, z: best.z, t: sim.time });
    if (this.used.length > 6) this.used.shift();
    return best;
  }
  // A place on the player's own level, for when nobody can get to them: on the
  // same roof if there is room, or else the nearest with a way on to it.
  beside(sim) {
    const p = sim.player;
    let best = null,
      score = 1e9;
    for (let i = 0; i < 48; i++) {
      const t = p.yaw + (i * PI) / 8,
        d = STORY.beside - (i >> 4) * 1.6,
        x = p.x + sin(t) * d,
        z = p.z + cos(t) * d,
        y = groundAt(x, z, p.y + 0.6);
      if (abs(y - p.y) > 1 || !this.open(p, x, y, z)) continue;
      // Not with a wheel over the edge.
      if (
        abs(groundAt(x + 0.8, z, y + 0.6) - y) > 0.6 ||
        abs(groundAt(x - 0.8, z, y + 0.6) - y) > 0.6 ||
        abs(groundAt(x, z + 0.8, y + 0.6) - y) > 0.6 ||
        abs(groundAt(x, z - 0.8, y + 0.6) - y) > 0.6
      )
        continue;
      const v = (i >> 4) * 6 + this.crowd(sim, x, z) + sim.random() * 4;
      if (v < score) ((score = v), (best = { x, y, z }));
    }
    const to = !best && nodeAt(p.x, p.y, p.z);
    if (to) {
      const f = fieldTo(to);
      for (const n of nodes) {
        const d = hypot(n.x - p.x, n.z - p.z);
        if (f[n.id] > STORY.far || d < STORY.touch || d > STORY.far) continue;
        const v = f[n.id] + this.crowd(sim, n.x, n.z);
        if (v < score) ((score = v), (best = { x: n.x, y: n.y, z: n.z }));
      }
    }
    return best;
  }
  // Counts how long the player has been in one place where no foe gets to
  // them, and then brings one up: the next to roll in, or one who is here.
  reach(sim, dt) {
    const p = sim.player,
      q = this.perch;
    let up = 0,
      by = false,
      idle = null,
      far = -1;
    for (const a of sim.team) {
      if (!a.side || !a.hp) continue;
      up++;
      const d = hypot(a.x - p.x, a.z - p.z),
        level = abs(a.y - p.y) < STORY.step;
      if (level && d < STORY.touch) by = true;
      if (a.stun || a.down || a.move || a.shot.live) continue;
      const v = d + (a.traits && a.traits.kite ? 0 : 100);
      if (v > far) ((far = v), (idle = a));
    }
    // On the street foes come by themselves: nobody pops up there.
    if (p.mode === "ground") this.up = !rollsTo(p);
    if (!this.up) this.apart = 0;
    else if (by) this.apart = max(0, this.apart - dt * 2);
    else if (up) this.apart += dt;
    if (hypot(p.x - q.x, p.z - q.z) > STORY.perch || abs(p.y - q.y) > 2.5) {
      q.x = p.x;
      q.y = p.y;
      q.z = p.z;
      this.apart = 0;
    }
    if (this.apart < STORY.apart || this.queue.length || !idle) return;
    const at = this.beside(sim);
    this.apart = 0;
    if (!at) return;
    this.used.push({ x: at.x, z: at.z, t: sim.time });
    if (this.used.length > 6) this.used.shift();
    Object.assign(idle, at, { px: at.x, py: at.y, pz: at.z });
    Object.assign(idle, { vx: 0, vy: 0, vz: 0, mode: "ground", rail: null });
    idle.yaw = atan2(p.x - at.x, p.z - at.z) || PI;
    idle.inv = 0.8;
    sim.emit("arrive", idle, null, idle.build.foe);
  }
  arrive(sim, foe) {
    const a = this.body(sim, foe);
    if (!a) return false;
    const up = this.apart >= STORY.apart && this.beside(sim),
      at = up || this.entry(sim),
      p = sim.player;
    if (up) this.apart = 0;
    a.build = foeBuild(foe, a.id, this.rank, sim.random, this.moves);
    sim.place(a, at, Math.atan2(p.x - at.x, p.z - at.z) || PI, true);
    a.inv = 0.8;
    sim.emit("arrive", a, null, foe);
    return true;
  }
  event(sim, type, a, b) {
    if (sim.over) return;
    const p = sim.player,
      out = type === "ko" ? b : type === "zoneOut" ? a : null;
    if (out && out.side) {
      if (type === "ko" && a === p) {
        this.kos++;
        if (p.hp) p.hp = min(p.maxHp, p.hp + STORY.koHeal);
      }
      if (this.endless) {
        // The next name on the list who is not here already takes their place.
        const here = ({ name }) =>
          this.queue.some((q) => q.foe.name === name) ||
          sim.team.some((o) => o.side && o.hp && o.build.foe.name === name);
        if (this.turn < 0) this.turn = this.next - 1;
        for (let i = 0; i < this.pool.length; i++) {
          this.turn = (this.turn + 1) % this.pool.length;
          if (!here(this.pool[this.turn])) break;
        }
        this.queue.push({
          foe: this.pool[this.turn],
          at: sim.time + STORY.rejoin,
        });
      }
    }
    if ((type === "gate" || type === "lap") && this.goal.kind === "race") {
      this.count++;
      this.clock = min(
        STORY.gateCap,
        this.clock + (this.goal.bonus ?? STORY.gateBonus),
      );
    }
    if (type === "scrap" && a === p) this.count++;
  }
  // A boss changes its ways as its health drops.
  bosses(sim) {
    for (const a of sim.team) {
      const foe = a.side && a.hp && a.build.foe,
        phases = foe && foe.phases;
      if (!phases || a.stage >= phases.length) continue;
      if (a.hp > a.maxHp * (1 - (a.stage + 1) / (phases.length + 1))) continue;
      const q = phases[a.stage++];
      a.stun = a.down = 0;
      a.tumble = false;
      a.inv = 1.3;
      if (q.plate) ((a.plate = a.plateMax), (a.plateFirm = true));
      if (q.turbo) a.turboT = q.turbo;
      if (q.rage) a.rageT = q.rage;
      if (q.shell) a.shield = q.shell;
      if (q.heal) a.hp = min(a.maxHp, a.hp + a.maxHp * q.heal);
      if (q.gear) {
        // Straight into the hand: equip() would put a held weapon away, and
        // refuses while a boomerang is out.
        a.bag[1] = newSlot(a, q.gear, min(4, 1 + Math.round(this.rank * 3)));
        a.hand = 1;
        sync(a);
        sim.emit("equip", a, null, a.gear);
      }
      if (q.call) this.send(sim, q.call, 1.4);
      // A shockwave makes room.
      if (a.mode === "ground" || a.mode === "air")
        startMove(a, "spin", sim, null);
      sim.emit("phase", a, null, q.say, a.stage);
    }
  }
  tick(sim, dt) {
    const p = sim.player,
      g = this.goal;
    if (!p.hp) return this.end(sim, false);
    for (let i = 0; i < this.queue.length; i++)
      if (sim.time >= this.queue[i].at && this.arrive(sim, this.queue[i].foe))
        this.queue.splice(i--, 1);
    this.bosses(sim);
    this.reach(sim, dt);
    if (g.kind === "race") raceTick(sim, dt);
    if (this.rush) rushTick(sim, dt);
    const turf = this.turf ? turfTick(sim, dt) : null;
    if (this.clock) this.clock = max(0, this.clock - dt);
    let done = false;
    if (g.kind === "waves") {
      if (!this.queue.length && !this.standing(sim)) {
        if (++this.wave >= this.chapter.waves.length) done = true;
        else {
          p.hp = min(p.maxHp, p.hp + STORY.heal);
          this.send(sim, this.chapter.waves[this.wave], STORY.waveGap);
          sim.emit("wave", p, null, null, this.wave + 1);
        }
      }
    } else if (g.kind === "race") done = this.count >= g.gates;
    else if (g.kind === "drones") done = this.count >= g.need;
    else if (g.kind === "turf") {
      done = turf === p;
      if (turf && !done) {
        sim.byTurf = true;
        return this.end(sim, false);
      }
    } else if (g.kind === "crown") {
      if (sim.rush.holder === p) this.held += dt;
      done = this.held >= g.hold;
    } else if (g.kind === "survive") done = this.clock <= 0;
    if (done) this.end(sim, true);
    else if (g.kind !== "waves" && this.clock <= 0) this.end(sim, false);
  }
  end(sim, won) {
    const p = sim.player,
      c = this.chapter;
    this.queue.length = 0;
    this.stars = won
      ? 1 +
        (c.par ? sim.time <= c.par : this.kos >= c.kos) * 2 +
        (p.hp >= p.maxHp * STORY.starHealth) * 4
      : 0;
    sim.finish(won ? p : null);
  }
  // How far along: { text, share } for the screen.
  progress(sim) {
    const g = this.goal;
    if (g.kind === "waves")
      return this.chapter.waves.length > 1
        ? "Wave " +
            min(this.wave + 1, this.chapter.waves.length) +
            " of " +
            this.chapter.waves.length
        : "";
    if (g.kind === "race") return "Gate " + this.count + " of " + g.gates;
    if (g.kind === "drones") return "Drones " + this.count + " of " + g.need;
    if (g.kind === "turf")
      return (
        "Tags " +
        min(
          TURF.need,
          sim.goals.tags.filter((t) => t.owner === sim.player).length,
        ) +
        " of " +
        TURF.need
      );
    if (g.kind === "crown")
      return "Crown " + Math.floor(this.held) + " of " + g.hold + " sec";
    return "Knockouts " + this.kos;
  }
}
