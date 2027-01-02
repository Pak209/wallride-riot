// A team match inside the match simulation: two sides of up to three. Whoever is
// knocked out lies there until a mate gets them up again or their time runs out; a
// side with nobody on its feet has lost the round. Pure rules, no DOM.
// Who the mates are is src/progress/crossover.js's business, and what is at stake
// src/progress/cups.js's.
import { TEAM, ASSIST, POWER } from "../core/config.js";
import { max, min, abs, hypot, sin, cos } from "../core/math.js";
import { dist, angle, against } from "../core/math.js";
import { spawns, collide, groundAt, clearance } from "../core/world.js";
import { startMove, acquire, hit } from "../combat/combat.js";
import { MOVES } from "../combat/moves.js";
import { fireSling } from "../weapons/weapons.js";
import { tankOf } from "../movement/fuel.js";
import { KINDS, foeBuild } from "./foes.js";
export const OURS = 2,
  THEIRS = 1;
// What a skater carries from one round into the next.
const KEPT = ["score", "tally", "kos", "hits", "bestCombo", "bestFlow"];

// What each kind of skater does for a side, and when called.
export const ROLES = {
  rookie: {
    name: "Hustler",
    does: "Throws you power and fuel while you fight",
    call: "Draws your target away from you",
  },
  flyer: {
    name: "Diver",
    does: "Goes for whoever is in the air or up high",
    call: "Launches your target",
  },
  blocker: {
    name: "Wall",
    does: "Keeps the second rival off you",
    call: "Makes every other rival turn on them",
  },
  slinger: {
    name: "Spotter",
    does: "Hits whoever runs",
    call: "A shot that breaks a guard",
  },
  brute: {
    name: "Breaker",
    does: "Cracks plating",
    call: "One huge blow",
  },
  ace: {
    name: "Mirror",
    does: "Attacks your target from the other side",
    call: "Hits your target from behind",
  },
};
// The blow that is called for. It is thrown by the mate, like any other.
const BLOWS = { flyer: "upper", brute: "heavy", ace: "finisher" };

// The sides at the start: each round one of the two places that lie furthest apart.
export function places(size) {
  const one = spawns[0];
  let two = spawns[1];
  for (const s of spawns) if (dist(s, one) > dist(two, one)) two = s;
  const yaw = angle(one, two),
    all = [];
  for (const [at, way] of [
    [one, yaw],
    [two, yaw + Math.PI],
  ])
    for (let i = 0; i < size; i++) {
      // The first stands in front, the others to both sides.
      const off = i ? (i === 1 ? 1 : -1) * TEAM.apart : 0;
      const p = {
        x: at.x + cos(way) * off,
        y: at.y,
        z: at.z - sin(way) * off,
      };
      collide(p);
      p.y = groundAt(p.x, p.z, at.y + 0.5);
      all.push({ at: p, yaw: way });
    }
  return all;
}
// What `sim.place` needs to know about somebody in a team match who is no person.
// `who`: a foe as in chapters.js. Mates and rivals are made the same way.
export function teamBuild(who, rank, random, { ours = false, moves } = {}) {
  const b = foeBuild(
    { ...who, hp: (who.hp || 1) * TEAM.hp },
    who.body,
    rank,
    random,
    moves,
  );
  b.body = who.body;
  b.side = ours ? OURS : THEIRS;
  b.gadget = 1 + (who.body % 3);
  b.wits.damage *=
    TEAM.damage * (ours ? TEAM.ally * (TEAM.tame[who.kind] || 1) : 1);
  return b;
}

export class TeamMatch {
  // `size` a side, `need` rounds to win, `rank` of the rivals.
  constructor({
    size = 2,
    need = TEAM.need,
    rank = 0.3,
    names = ["", ""],
  } = {}) {
    Object.assign(this, { size, need, rank, names });
    this.team = true;
    this.live = true;
    this.turf = false;
    this.rounds = [0, 0];
    this.round = 1;
    this.rest = 0;
    this.last = null;
    this.kos = 0; // knockouts by the player,
    this.sideKos = 0; // and by the side
    this.revives = 0;
    this.seen = []; // seconds since each went down, as a bot sees it
    this.taunts = []; // whom each has to go for, and how long still
    this.gift = [];
    this.trip = null; // a mate on the way to where they were called
  }
  get roundsLine() {
    return this.rounds.join(" : ");
  }
  begin(sim) {
    this.clock = TEAM.time;
    this.from = 0;
    this.stand(sim);
    sim.team.forEach((a) => (this.gift[a.id] = TEAM.gift));
    sim.emit("arrive", this.up(sim, THEIRS)[0], null, null);
  }
  side(sim, n) {
    return sim.team.filter((a) => a.side === n);
  }
  up(sim, n) {
    return sim.team.filter((a) => a.side === n && a.hp > 0);
  }
  // The one a side goes by: the player, or the first of the rivals.
  head(sim, a) {
    return sim.team.find((b) => b.side === a.side);
  }
  ring(time) {
    return max(
      TEAM.ringEnd,
      TEAM.ringStart -
        (max(0, time - this.from - TEAM.ringWait) *
          (TEAM.ringStart - TEAM.ringEnd)) /
          TEAM.ringTime,
    );
  }
  event(sim, type, a, b) {
    if (type !== "ko" || !a) return;
    if (a === sim.player) this.kos++;
    if (a.side === sim.player.side) this.sideKos++;
  }

  // ------------------------------------------------------------ for the bots
  // How many may be at somebody's throat at once. In a team everybody counts, or
  // the second rival would always be the player's as well.
  press(sim, b) {
    const [from, most] = TEAM.crowd;
    return b === sim.player && this.rank < from ? 1 : most;
  }
  target(sim, a) {
    const t = this.taunts[a.id];
    if (t && t.b.hp) return t.b;
    const foes = sim.others(a);
    if (!foes.length) return null;
    const head = this.head(sim, a),
      kind = a.build?.foe?.kind;
    if (head === a || !head.hp) return null; // on their own judgement
    const his = head.lock?.hp ? head.lock : sim.others(head)[0],
      near = foes.filter((b) => dist(b, head) < TEAM.leash);
    // Never drawn off further than they can come back from.
    if (!near.length) return dist(a, head) > TEAM.leash ? his : null;
    const best = (score) =>
      near.reduce((m, b) => (score(b) > score(m) ? b : m), near[0]);
    switch (kind) {
      case "flyer":
        return near.find((b) => b.mode === "air" || b.y > head.y + 2) || null;
      case "blocker":
        return near.find((b) => b !== his) || his;
      case "slinger":
        return best((b) => dist(b, head) + hypot(b.vx, b.vz) * 0.3);
      case "brute":
        return best((b) => b.plate * 10 - dist(a, b));
      case "ace":
        return his;
    }
    return null;
  }
  // Somebody to help up. Null: nothing better to do than fight.
  errand(sim, a) {
    if (!a.bot || a.down || this.taunts[a.id]) return null;
    let best = null;
    for (const b of sim.team) {
      if (b.side !== a.side || b === a || !(b.fallen > 0)) continue;
      if (!(this.seen[b.id] > TEAM.wait)) continue;
      // The nearest goes, unless somebody is at it.
      const other = sim.team.some(
        (o) =>
          o !== a &&
          o !== b &&
          o.side === a.side &&
          o.hp > 0 &&
          (o.bot ? dist(o, b) < dist(a, b) : this.at(o, b)),
      );
      if (!other && (!best || dist(a, b) < dist(a, best))) best = b;
    }
    if (!best) return null;
    if (best.fallen > TEAM.late && !best.help) {
      const near = sim.others(a)[0];
      if (near && dist(a, near) < TEAM.danger) return null;
    }
    return {
      x: best.x,
      y: best.y,
      z: best.z,
      stay: TEAM.reach * 0.7,
      slow: TEAM.slow,
      turn: TEAM.turn,
      high: TEAM.high,
    };
  }

  // -------------------------------------------------------------- the fallen
  at(a, b) {
    return (
      a.hp > 0 &&
      !a.stun &&
      !a.down &&
      !a.move &&
      dist(a, b) < TEAM.reach &&
      abs(a.y - b.y) < TEAM.high
    );
  }
  fell(sim, a) {
    a.help = 0;
    this.seen[a.id] = 0;
    a.boosting = a.guard = false;
    a.move = a.lock = null;
    const mates = sim.team.some(
      (b) => b !== a && b.side === a.side && b.hp > 0,
    );
    a.falls++;
    if (!mates || a.falls > TEAM.back.length) {
      a.gone = true;
      return;
    }
    a.fallen = TEAM.bleed;
    sim.emit("fallen", a);
  }
  // A body that lies there is a body: it slides out and comes down to the ground.
  settle(a, dt) {
    const v = hypot(a.vx, a.vz),
      k = v > 0 ? max(0, v - TEAM.slide * dt) / v : 0;
    a.vx *= k;
    a.vz *= k;
    a.vy -= 26 * dt;
    a.x += a.vx * dt;
    a.z += a.vz * dt;
    a.y += a.vy * dt;
    collide(a);
    const h = groundAt(a.x, a.z, a.y + 0.3);
    if (a.y <= h) {
      a.y = h;
      a.vy = 0;
      a.mode = "ground";
    }
  }
  raise(sim, a, by) {
    a.hp = Math.round(a.maxHp * TEAM.back[a.falls - 1]);
    a.fallen = a.help = a.down = a.stun = a.outAt = 0;
    a.inv = TEAM.safe;
    a.mode = "ground";
    a.vx = a.vy = a.vz = 0;
    a.tumble = false;
    a.fuel = max(a.fuel, tankOf(a) * 0.5);
    this.revives++;
    sim.emit("revived", a, by);
  }
  lying(sim, a, dt) {
    this.settle(a, dt);
    this.seen[a.id] += dt;
    const by = sim.team.find(
      (b) => b !== a && b.side === a.side && this.at(b, a),
    );
    if (by) {
      // Time stands still for somebody who is being helped.
      a.help += dt / TEAM.help;
      if (a.help >= 1) this.raise(sim, a, by);
      return;
    }
    a.help = max(0, a.help - dt * TEAM.forget);
    a.fallen = max(0, a.fallen - dt);
    if (!a.fallen) {
      a.gone = true;
      a.help = 0;
      sim.emit("lost", a);
    }
  }

  // ---------------------------------------------------------------- the call
  // Why nobody comes, or "" if somebody will. `mate` and `b` are filled in.
  ask(sim, a) {
    const q = { mate: null, b: null, why: "" };
    const mates = sim.team.filter((m) => m !== a && m.side === a.side);
    q.mate = mates.find((m) => m.hp && !m.callT) || mates.find((m) => m.hp);
    if (!q.mate) return { ...q, why: "down" };
    if (q.mate.callT || this.trip) return { ...q, why: "rest" };
    if (a.power < ASSIST.cost) return { ...q, why: "power" };
    q.b = a.lock?.hp ? a.lock : acquire(a, sim, a.intent) || sim.others(a)[0];
    if (!q.b || dist(q.mate, q.b) > ASSIST.reach) return { ...q, why: "far" };
    if (q.mate.down || q.mate.stun) return { ...q, why: "rest" };
    return q;
  }
  call(sim, a) {
    const { mate, b, why } = this.ask(sim, a);
    if (why) return void sim.emit("noCall", a, mate, why);
    const kind = mate.build.foe.kind;
    // Through a wall nobody comes; the order still stands.
    if (
      clearance(mate.x, mate.y + 1.2, mate.z, b.x, b.y + 1.2, b.z, 0) < 1 &&
      kind !== "rookie" &&
      kind !== "blocker"
    )
      return void sim.emit("noCall", a, mate, "far");
    a.power -= ASSIST.cost;
    mate.callT = ASSIST.rest;
    mate.brain.target = b;
    mate.brain.mode = "attack";
    mate.brain.modeT = 3;
    sim.emit("call", a, mate, kind);
    if (kind === "rookie") this.taunt(sim, mate, [b]);
    else if (kind === "blocker") {
      this.taunt(
        sim,
        mate,
        sim.others(a).filter((o) => o !== b || sim.others(a).length === 1),
      );
      mate.plateMax = max(mate.plateMax, 30);
      mate.plate = mate.plateMax;
      mate.plateFirm = true;
    } else if (kind === "slinger") this.shoot(sim, mate, b);
    else this.trip = { a: mate, b, kind, t: 0 };
  }
  taunt(sim, mate, all) {
    for (const o of all)
      if (o.bot) {
        this.taunts[o.id] = { b: mate, t: ASSIST.taunt };
        o.brain.target = mate;
        o.brain.mode = "attack";
        o.brain.modeT = ASSIST.taunt;
        if (o.lock && o.lock !== mate) o.lock = null;
      }
  }
  shoot(sim, a, b) {
    a.yaw = angle(a, b);
    a.lock = b;
    fireSling(a, sim);
    a.lock = null;
    b.parry = b.waryT = b.brain.guardT = 0;
    b.guard = false;
    hit(a, b, { ...MOVES.heavy, id: "pellet", open: true, kb: 6, up: 2 }, sim, {
      power: 0.7 * ASSIST.power,
      yaw: a.yaw,
    });
  }
  leads(a) {
    return this.trip?.a === a && !this.trip.struck;
  }
  travel(sim, dt) {
    const q = this.trip,
      { a, b } = q;
    q.t += dt;
    if (q.struck) return this.follow(q, dt);
    if (!a.hp || !b.hp || q.t > ASSIST.most) {
      // They never got there: that costs nothing.
      if (sim.player.hp)
        sim.player.power = min(POWER.max, sim.player.power + ASSIST.cost);
      return void (this.trip = null);
    }
    // A Mirror comes in on the far side, seen from whoever called.
    const from = q.kind === "ace" ? this.head(sim, a) : a,
      way = angle(from, b),
      far = q.kind === "ace" ? ASSIST.stop : -ASSIST.stop,
      gx = b.x + sin(way) * far,
      gz = b.z + cos(way) * far,
      gy = b.y,
      left = hypot(gx - a.x, gy - a.y, gz - a.z),
      step = ASSIST.speed * dt;
    const k = left > 0 ? min(1, step / left) : 1;
    this.glide(a, (gx - a.x) * k, (gy - a.y) * k, (gz - a.z) * k);
    a.yaw = angle(a, b);
    a.inv = max(a.inv, 0.1);
    a.mode = a.y > groundAt(a.x, a.z, a.y + 0.3) + 0.2 ? "air" : "ground";
    a.vx = sin(a.yaw) * 9;
    a.vz = cos(a.yaw) * 9;
    if (left > step + 0.05 && dist(a, b) > ASSIST.stop) return;
    // Nobody can be hit while they get up: wait next to them.
    if (b.down || b.inv > 0.15) return;
    q.struck = true;
    a.lock = b;
    startMove(a, BLOWS[q.kind], sim, a.intent);
    a.lock = null;
    a.charge = q.kind === "brute" ? 1 : 0.4;
    a.cool = 0;
  }

  // While they swing they stay on whoever they came for.
  follow(q, dt) {
    const { a, b } = q;
    if (!a.hp || !b.hp || a.stun || !a.move || a.mt >= a.move.w)
      return void (this.trip = null);
    a.yaw = angle(a, b);
    const left = dist(a, b) - ASSIST.stop;
    if (left <= 0) return;
    const step = min(left, ASSIST.follow * dt) / dist(a, b);
    this.glide(a, (b.x - a.x) * step, (b.y - a.y) * step, (b.z - a.z) * step);
  }
  // Takes somebody a little further on their way to a target. What stands there
  // stops them, and the ground carries them, as on any other way.
  glide(a, dx, dy, dz) {
    const { x, y, z } = a,
      low = groundAt(x + dx, z + dz, y + 0.9);
    a.x += dx;
    a.y = max(y + dy, low);
    a.z += dz;
    collide(a);
    a.y = max(a.y, groundAt(a.x, a.z, a.y + 0.3));
    if (clearance(x, y + 1.1, z, a.x, a.y + 1.1, a.z, 0) < 1)
      Object.assign(a, { x, y, z });
  }

  // ---------------------------------------------------------------- each step
  before(sim) {
    const I = sim.player.intent;
    if (I.call && sim.player.hp && !this.rest) this.call(sim, sim.player);
  }
  tick(sim, dt) {
    if (this.rest > 0) {
      if ((this.rest -= dt) <= 0) this.next(sim);
      return;
    }
    this.clock = max(0, this.clock - dt);
    for (const a of sim.team) {
      if (a.callT > 0) a.callT = max(0, a.callT - dt);
      const t = this.taunts[a.id];
      if (t && ((t.t -= dt) <= 0 || !t.b.hp || !a.hp)) this.taunts[a.id] = null;
      if (a.hp) this.handOut(sim, a, dt);
      else if (a.fallen > 0) this.lying(sim, a, dt);
      else if (!a.gone) this.fell(sim, a);
      else this.settle(a, dt);
    }
    if (this.trip) this.travel(sim, dt);
    const ours = this.up(sim, OURS),
      theirs = this.up(sim, THEIRS);
    if (ours.length && theirs.length && this.clock > 0) return;
    // Everybody down in the same step: nobody has it, and it is fought again.
    let who = 0;
    if (ours.length && theirs.length) {
      const share = (n) =>
          this.side(sim, n).reduce((s, a) => s + a.hp / a.maxHp, 0),
        points = (n) => this.side(sim, n).reduce((s, a) => s + a.score, 0),
        by = share(OURS) - share(THEIRS) || points(OURS) - points(THEIRS);
      who = by >= 0 ? OURS : THEIRS;
    } else if (ours.length) who = OURS;
    else if (theirs.length) who = THEIRS;
    if (who) this.rounds[who === OURS ? 0 : 1]++;
    this.last = who;
    const first = this.side(sim, who)[0];
    if (max(...this.rounds) >= this.need) return sim.finish(first);
    this.rest = TEAM.rest;
    sim.emit("roundOver", sim.player, who ? first : null);
  }
  // The Hustler: power and fuel for whoever needs it more.
  handOut(sim, a, dt) {
    if (!a.bot || a.build?.foe?.kind !== "rookie") return;
    if ((this.gift[a.id] -= dt) > 0 || a.stun || a.down) return;
    const b = sim.team
      .filter(
        (m) =>
          m !== a &&
          m.side === a.side &&
          m.hp > 0 &&
          dist(a, m) < TEAM.giftReach,
      )
      .sort((m, n) => m.power - n.power)[0];
    if (!b || b.power > 90) return;
    this.gift[a.id] = TEAM.gift;
    b.power = min(100, b.power + TEAM.giftPower);
    b.fuel = min(tankOf(b), b.fuel + tankOf(b) * TEAM.giftFuel);
    sim.emit("gift", a, b);
  }
  next(sim) {
    this.round++;
    this.rest = 0;
    this.clock = TEAM.time;
    this.from = sim.time;
    this.trip = null;
    this.taunts.length = 0;
    sim.zone = this.ring(sim.time);
    for (const q of sim.pellets) q.live = false;
    this.stand(sim);
    sim.emit("round", sim.player, this.side(sim, THEIRS)[0], null, this.round);
  }
  // Everybody fresh in their place, with what they have done so far.
  stand(sim) {
    const at = places(this.size);
    sim.team.forEach((a, i) => {
      const kept = KEPT.map((k) => a[k]);
      sim.place(a, at[i].at, at[i].yaw, a.bot);
      KEPT.forEach((k, n) => (a[k] = kept[n]));
    });
  }
  progress() {
    return this.need > 1
      ? "Round " + this.round + "　 /　 " + this.roundsLine
      : "";
  }
}

// The same between people who are online: nobody is called and nobody is anybody's
// recruit. Bots fill the sides, and play on their own judgement. One game decides
// (the host's or the server's), the others only carry the clock on.
export class TeamRoom extends TeamMatch {
  constructor({ size, need = 1 }) {
    super({ size, need, rank: 1 });
    this.online = true;
  }
  // What the others have to know, see src/net/wire.js.
  get numbers() {
    return ["clock", "from", "rest", "round", "last"];
  }
  begin(sim) {
    this.clock = TEAM.time;
    this.stand(sim);
    sim.team.forEach((a) => (this.gift[a.id] = TEAM.gift));
  }
  before() {}
  event() {}
  tick(sim, dt) {
    if (!sim.remote) {
      // Everybody has left for good.
      if (!sim.team.some((a) => !a.bot || a.away)) return sim.finish(null);
      return super.tick(sim, dt);
    }
    if (this.rest > 0) return void (this.rest = max(0, this.rest - dt));
    this.clock = max(0, this.clock - dt);
    for (const a of sim.team)
      if (!a.hp && a.fallen > 0) {
        this.settle(a, dt);
        // Whether they are up is the host's word.
        const by = sim.team.some(
          (b) => b !== a && b.side === a.side && this.at(b, a),
        );
        a.help = by
          ? min(0.99, a.help + dt / TEAM.help)
          : max(0, a.help - dt * TEAM.forget);
        if (!by) a.fallen = max(0.01, a.fallen - dt);
      } else if (!a.hp) this.settle(a, dt);
  }
  progress(sim) {
    return this.need > 1
      ? "Round " +
          this.round +
          "　 /　 " +
          this.score(sim?.player.side).join(" : ")
      : "";
  }
  // Rounds won as somebody on this side counts them.
  score(side) {
    return side === THEIRS ? [this.rounds[1], this.rounds[0]] : this.rounds;
  }
}
export const scriptOf = (plan) =>
  plan.size
    ? new TeamRoom({ size: plan.size, need: plan.need === 2 ? 2 : 1 })
    : null;
