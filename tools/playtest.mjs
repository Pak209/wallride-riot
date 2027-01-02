// Playtest agent. Plays whole matches in several styles and checks every tick
// that bodies stay out of walls, blows land fairly, and health, power, points
// and rewards add up. Needs no browser.
//   npm run playtest                      40 matches per style
//   npm run playtest -- --matches 10 --style masher --seed 5 --map drain
//   npm run playtest -- --team            only matches of two and three a side
// Without --map, matches take turns on every arena.
import { Sim, newIntent } from "../src/core/sim.js";
import {
  DIFFICULTY,
  MATCH,
  COMBAT,
  POWER,
  FUEL,
  RUSH,
  STATS,
} from "../src/core/config.js";
import {
  boxes,
  wedges,
  wedgeTop,
  baseAt,
  clearance,
  RADIUS,
  HEAD,
  LIMIT,
  MAPS,
  useMap,
} from "../src/core/world.js";
import { rushGoal, ringCount, KINDS } from "../src/core/rush.js";
import { route, way } from "../src/core/nav.js";
import { botIntent } from "../src/ai/ai.js";
import { tankOf } from "../src/movement/fuel.js";
import { dealt, statMods } from "../src/progress/stats.js";
import { treeOf, pathsOf } from "../src/progress/skills.js";
import { combine } from "../src/progress/mods.js";
import { NONE } from "../src/progress/moves.js";
import * as Save from "../src/progress/save.js";
import { WEAPON } from "../src/items/bag.js";
import { GADGETS, lifeOf } from "../src/items/gadgets.js";
import { TeamMatch, teamBuild, OURS } from "../src/story/team.js";
import { KINDS as FOES } from "../src/story/foes.js";
import { pathToFileURL } from "node:url";

const DT = 1 / 60,
  { abs, min, max, hypot, atan2, sin, cos } = Math;
const rng = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const turn = (a) => atan2(sin(a), cos(a));

// ------------------------------------------------------------- play styles
// Each fills the player's controls the way a kind of person would.
export const STYLES = {
  // Plays well: the same brain as the rivals.
  skilled: () => (a, I, sim) => botIntent(a, I, sim, DT),
  // Presses everything at random and holds it for random lengths.
  masher: (r) => {
    const hold = {},
      keys =
        "push boost brake jumpHeld heavyHeld swap gadget light heavy jump dodge parry spin signature gear reverse next quick drop lock auto".split(
          " ",
        );
    let steer = 0,
      t = 0;
    return (a, I) => {
      Object.assign(I, newIntent());
      if (--t < 0) ((t = r() * 40), (steer = [-1, 0, 0, 1][(r() * 4) | 0]));
      I.steer = steer;
      keys.forEach((k, i) => {
        if (i < 6) {
          if (!(hold[k] > 0) && r() < 0.03) hold[k] = 5 + r() * 60;
          I[k] = --hold[k] > 0;
        } else I[k] = r() < 0.03;
      });
      if (r() < 0.03) I.trick = 1 + ((r() * 9) | 0);
      if (r() < 0.01) I.slot = 1 + ((r() * 5) | 0);
    };
  },
  // Skates flat out into scenery, hugging walls and jumping at everything.
  crasher: (r) => {
    let aim = 0,
      t = 0;
    return (a, I) => {
      Object.assign(I, newIntent());
      if (--t < 0) {
        const all = [...boxes, ...wedges],
          b = all[(r() * all.length) | 0];
        aim = atan2(b.x - a.x, b.z - a.z);
        t = 60 + r() * 120;
      }
      I.aim = aim;
      I.push = true;
      I.boost = r() < 0.7;
      I.jump = r() < 0.05;
      I.jumpHeld = r() < 0.6;
      I.dodge = r() < 0.03;
    };
  },
  // Only fights: always on top of the nearest rival.
  brawler: (r) => (a, I, sim) => {
    Object.assign(I, newIntent());
    const b = sim.others(a)[0];
    if (!b) return;
    I.aim = atan2(b.x - a.x, b.z - a.z);
    I.push = true;
    const d = hypot(b.x - a.x, b.z - a.z);
    I.boost = d > 9;
    I.jump = b.y > a.y + 1.5 && r() < 0.06;
    I.jumpHeld = b.y > a.y + 1.5;
    if (d < 6)
      I[["light", "light", "heavy", "gear", "parry"][(r() * 5) | 0]] =
        r() < 0.25;
    I.signature = r() < 0.004;
    I.spin = r() < 0.004;
    I.quick = r() < 0.01;
  },
  // Drops everything for the drones, rings and crown, steering by stick.
  chaser: (r) => (a, I, sim) => {
    botIntent(a, I, sim, DT);
    const g = rushGoal(sim, a);
    if (!g) return;
    Object.assign(I, newIntent());
    // Around the scenery, by the same route map the bots use.
    if (g.d > 5 && route(a, g.x, g.y, g.z))
      I.aim = atan2(way.x - a.x, way.z - a.z);
    else I.aim = atan2(g.x - a.x, g.z - a.z);
    I.push = true;
    I.boost = g.d > 7;
    I.jump = g.y > a.y + 2.2 && r() < 0.08;
    I.jumpHeld = g.y > a.y + 2.2;
    if (g.d < 6 && sim.rush.kind !== 2) I.light = r() < 0.2;
  },
  // Stands still and is beaten up: damage and knockouts with no defence.
  dummy: () => (a, I) => Object.assign(I, newIntent(), { idle: true }),
  // Leaves the skating to auto-skate, as on a phone: switches it on whenever
  // it is off and only fights. Not part of a full pass; `--style rider` and
  // test/auto.test.js play it.
  rider: (r) => (a, I, sim) => {
    Object.assign(I, newIntent(), { rest: true });
    if (!a.auto) I.auto = r() < 0.1;
    const b = a.lock || sim.others(a)[0];
    if (!b) return;
    const d = hypot(b.x - a.x, b.z - a.z);
    // Nobody near enough to lock on to: over there by hand.
    if (!a.lock) {
      I.aim = atan2(b.x - a.x, b.z - a.z);
      I.push = true;
      I.rest = false;
    }
    if (d < 6)
      I[["light", "light", "heavy", "gear", "parry", "dodge"][(r() * 6) | 0]] =
        r() < 0.25;
    I.brake = d < 5 && r() < 0.02; // a guard now and then
    I.jump = r() < 0.004;
    I.signature = r() < 0.004;
    I.spin = r() < 0.004;
  },
};
// What a full pass plays.
const FULL = Object.keys(STYLES).filter((s) => s !== "rider");

// ------------------------------------------------------------------ checks
export class Referee {
  constructor(sim, where, report) {
    this.sim = sim;
    this.where = where;
    this.report = report;
  }
  flag(rule, text) {
    const s = this.sim;
    this.report.add(rule, `${this.where} at ${s.time.toFixed(2)} s: ${text}`);
  }
  // Watches health, shield and power through their setters, so no change can
  // slip past, and compares each one with the event that explains it.
  watch(team) {
    this.team = team;
    for (const a of team) {
      const w = (a.watch = {
        hp: 0,
        power: 0,
        fuel: 0,
        shield: 0,
        lost: 0,
        points: 0,
      });
      w.deaths = w.outs = w.kos = w.odd = w.under = w.still = 0;
      const name = () => (a.prof ? a.prof.name : a.id);
      const track = (key, top) =>
        Object.defineProperty(a, key, {
          enumerable: true,
          configurable: true,
          get: () => w[key],
          set: (v) => {
            const was = w[key];
            w[key] = v;
            if (!this.live) return;
            if (!Number.isFinite(v) || v < 0 || v > top(a) + 1e-9)
              this.flag(key + " out of range", `${name()} ${was} -> ${v}`);
            if (key === "hp" && !was && v > 0 && !this.sim.script?.team)
              this.flag("knocked-out skater revived", `${name()} to ${v}`);
            if (key === "hp" && was > 0 && v === 0) w.deaths++;
            if (key === "power" || key === "fuel" || v >= was) return;
            const zone =
              key === "hp" &&
              hypot(a.x, a.z) > this.sim.zone &&
              abs(was - v - min(was, MATCH.zoneDamage * DT)) < 1e-9;
            if (!zone && key === "hp" && w.shield > 0)
              this.flag("damage went past the shield", `${name()} ${was - v}`);
            if (!zone) w.lost += was - v;
          },
        });
      track("hp", (a) => a.maxHp);
      track("power", () => POWER.max);
      // Fitted or not, no tank holds twice the full one and a bit.
      track("fuel", (a) => (a.prof ? tankOf(a) : 2 * FUEL.tank));
      track("shield", () => 1e3);
    }
    const emit = this.sim.emit.bind(this.sim);
    this.sim.emit = (type, a, b = null, data = null, n = 0) => {
      this.event(type, a, b, data, n);
      emit(type, a, b, data, n);
    };
  }
  event(type, a, b, data, n) {
    if (!this.live) return;
    this.report.saw(type);
    if (type === "round") this.fresh = true; // all are back at the start
    if (type === "points") a.watch.points += n;
    else if (type === "zoneOut") a.watch.outs++;
    else if (["hit", "ko", "block", "splat"].includes(type)) {
      if (type === "block") n = data; // a block carries only its damage
      const w = b.watch,
        left = b.hp + b.shield,
        expected = min(n, left + w.lost);
      if (abs(w.lost - expected) > 1e-6)
        this.flag(
          "damage does not match the blow",
          `${data.id || type} for ${n} took ${w.lost.toFixed(2)} from ${b.prof.name}`,
        );
      w.lost = 0;
      if (type === "ko") (w.outs++, a.watch.kos++);
      this.struck.push(a, b);
      if (type === "splat" || data.id === "shove") return; // done by the wall
      const flies = data.id === "ring" || data.id === "pellet";
      if (type !== "block" && !flies) this.blow(a, b, data);
    } else if (["parry", "perfect", "slip"].includes(type))
      this.struck.push(b, a);
    else if (type === "contact" && data.dmg && !data.shoot) this.open(a, data);
  }
  // A clean swing at someone right in front, with nothing in the way.
  open(a, mv) {
    for (const b of this.team) {
      const d = hypot(a.x - b.x, a.z - b.z);
      if (
        b !== a &&
        !(a.side && a.side === b.side) &&
        b.hp &&
        !b.inv &&
        !b.down &&
        !b.dodgeT &&
        abs(a.y - b.y) < 1 &&
        d < mv.reach * 0.7 &&
        d > 0.3 &&
        abs(turn(atan2(b.x - a.x, b.z - a.z) - a.yaw)) < mv.arc * 0.6 &&
        clearance(a.x, a.y + 1.1, a.z, b.x, b.y + 1.1, b.z, 0.3) === 1
      )
        return void this.due.push(a, mv, d);
    }
  }
  blow(a, b, mv) {
    if (!mv.dmg) this.flag("a harmless move did damage", mv.id);
    const d = hypot(a.x - b.x, a.z - b.z);
    if (d > mv.reach * COMBAT.quake + 0.01)
      this.flag("hit out of reach", `${mv.id} from ${d.toFixed(1)} m`);
    // The blow has already lifted its victim a little; judge it from before.
    const from = (up) =>
      clearance(a.x, a.y + 1.1, a.z, b.x, b.y + 1.1 - up, b.z, 0);
    if (from(0) < 1 && from(0.03) < 1)
      this.flag(
        "hit through a wall",
        `${mv.id} by ${a.prof.name} at ${a.x.toFixed(1)}, ${a.z.toFixed(1)}`,
      );
  }
  before() {
    this.struck = [];
    this.due = [];
    this.was = this.team.map((a) => [a.x, a.y, a.z, a.mode, a.railId]);
  }
  // Drones stay in the arena and out of the floor, nobody is stuck with an
  // impossible rush, and hype never outlasts its time.
  rush() {
    const r = this.sim.rush;
    if (r.kind && r.left < -0.1) this.flag("rush never ended", KINDS[r.kind]);
    if (r.kind === 3 && r.holder && !r.holder.hp && r.left < 0)
      this.flag("a knocked-out skater keeps the crown", "");
    if (r.kind === 2 && ringCount(r) < RUSH.fewest)
      this.flag("race too short", `${ringCount(r)} rings`);
    for (const d of r.drones)
      if (d.live) {
        const at = [d.x, d.y, d.z].map((v) => v.toFixed(1)).join();
        if (![d.x, d.y, d.z, d.yaw].every(Number.isFinite))
          this.flag("drone position is not a number", at);
        if (max(abs(d.x), abs(d.z)) > LIMIT) this.flag("drone left", at);
        if (d.y < baseAt(d.x, d.z)) this.flag("drone under the ground", at);
      }
    // So does what skaters set down, and it goes in time.
    for (const [i, t] of this.sim.traps.entries()) {
      if (!t.live) {
        t.noted = false;
        continue;
      }
      if (!t.noted) this.report.saw(GADGETS[t.kind].id);
      t.noted = true;
      const at = [t.x, t.y, t.z].map((v) => v.toFixed(1)).join();
      if (![t.x, t.y, t.z, t.yaw].every(Number.isFinite))
        this.flag("gadget position is not a number", at);
      if (max(abs(t.x), abs(t.z)) > LIMIT + 0.01) this.flag("gadget left", at);
      if (t.y < baseAt(t.x, t.z) - 0.05)
        this.flag("gadget under the ground", at);
      if (t.age > lifeOf(t) + 0.1)
        this.flag("gadget stays", GADGETS[t.kind].id);
      if (!this.sim.team[i]) this.flag("gadget of nobody", at);
    }
    for (const a of this.sim.team)
      if (a.hypeT > RUSH.hype) this.flag("hype too long", `${a.hypeT}`);
  }
  after() {
    const { team, was } = this;
    this.rush();
    for (let i = 0; i < this.due.length; i += 3) {
      let any = false;
      for (let k = 0; k < this.struck.length; k += 2)
        if (this.struck[k] === this.due[i]) any = true;
      if (!any)
        this.flag(
          "clean swing missed",
          `${this.due[i + 1].id} at ${this.due[i + 2].toFixed(1)} m`,
        );
    }
    if (this.fresh) return void (this.fresh = false);
    team.forEach((a, i) => {
      if (!a.hp) return;
      const [x, y, z, mode, rail] = was[i],
        w = a.watch,
        at = `${a.prof.name} ${a.mode} at ${[a.x, a.y, a.z].map((v) => v.toFixed(2))}`;
      if (![a.x, a.y, a.z, a.vx, a.vy, a.vz, a.yaw].every(Number.isFinite))
        this.flag("position is not a number", at);
      if (max(abs(a.x), abs(a.z)) > LIMIT + 0.06)
        this.flag("outside the arena", at);
      const step = hypot(a.x - x, a.z - z);
      // Catching a rail may reach a little further than a normal step.
      const reach =
        w.linked || (a.mode === "grind" && mode !== "grind") ? 3.5 : 2.4;
      if (step > reach || abs(a.y - y) > 2)
        this.flag("jumped position", `${at}, moved ${step.toFixed(1)} m`);
      // Catching a rail moves the body onto it on the next tick.
      w.linked = rail !== a.railId || (a.mode === "grind" && mode !== "grind");
      // Allow one tick: the next one pushes a body back out.
      const deep = depth(a);
      w.odd = deep > 0.12 ? w.odd + 1 : 0;
      if (w.odd === 3 || deep > RADIUS + 0.05)
        this.flag("inside a wall", `${at}, ${deep.toFixed(2)} m deep`);
      w.under = a.y < floor(a) - 0.08 ? w.under + 1 : 0;
      if (w.under === 3) this.flag("under the ground", at);
      const I = a.intent,
        tries =
          (I.push || I.boost) &&
          !I.brake &&
          !I.idle &&
          !a.stun &&
          !a.down &&
          !a.move &&
          !a.engage &&
          a.mode === mode &&
          !facesWall(a, I.aim ?? a.yaw); // leaning on a wall is not being stuck
      w.still = tries && step < 0.012 && abs(a.y - y) < 0.012 ? w.still + 1 : 0;
      if (w.still === 90) this.flag("stuck in place", at);
      if (w.lost > 1e-6) {
        this.flag("health lost for no reason", `${w.lost.toFixed(2)}, ${at}`);
        w.lost = 0;
      }
      for (const b of team.slice(i + 1)) {
        const key = a.id * 4 + b.id;
        const over =
          b.hp &&
          hypot(a.x - b.x, a.z - b.z) < 0.45 &&
          abs(a.y - b.y) < 1 &&
          !a.dodgeT &&
          !b.dodgeT &&
          !a.down &&
          !b.down;
        this.over[key] = over ? (this.over[key] || 0) + 1 : 0;
        if (this.over[key] === 45) this.flag("skaters stay overlapped", at);
      }
    });
  }
  over = {};
  finish(save, id) {
    const { sim, team } = this,
      p = sim.player;
    if (!sim.over) this.flag("match never ended", "");
    for (const a of team) {
      const w = a.watch,
        n = a.prof.name;
      if (a.score !== w.points)
        this.flag("score is not its points", `${n} ${a.score} / ${w.points}`);
      if (w.deaths !== w.outs)
        this.flag("knockout without its event", `${n} ${w.deaths}/${w.outs}`);
      if (a.kos !== w.kos)
        this.flag("wrong knockout count", `${n} ${a.kos} / ${w.kos}`);
      if (sim.won && a !== p && a.hp > 0 && a.score > p.score && !sim.byTurf)
        this.flag("wrong winner", n);
    }
    // The payout, worked out again from the published rates.
    const R = Save.REWARD,
      // Survivors by score, then the rest by how long they lasted.
      order = [...team].sort(
        (a, b) =>
          (b === sim.winner) - (a === sim.winner) ||
          (b.hp > 0) - (a.hp > 0) ||
          (a.hp > 0 ? b.score - a.score : b.outAt - a.outAt),
      ),
      place = sim.won ? 1 : max(2, 1 + order.indexOf(p)),
      old = JSON.parse(JSON.stringify(save)),
      r = Save.reward(save, id, {
        score: p.score,
        kos: p.kos,
        place,
        won: sim.won,
        purse: p.tally.purse,
        xp: p.tally.xp,
      }),
      volts =
        Math.round(p.score / R.score) +
        p.kos * R.ko +
        p.tally.purse +
        (sim.won ? R.win : R.place[place - 1]),
      xp =
        R.xpBase +
        Math.round(p.score / R.xpScore) +
        p.kos * R.xpKo +
        p.tally.xp +
        (sim.won ? R.xpWin : 0);
    const a = old.avatars[id],
      b = save.avatars[id],
      sum = (s) => {
        let n = s.xp;
        for (let l = 1; l < s.level; l++) n += Save.need(l);
        return n;
      };
    if (save.volts - old.volts !== volts || r.volts !== volts)
      this.flag("wrong volts paid", `${save.volts - old.volts} / ${volts}`);
    if (b.level < Save.LEVEL_MAX && sum(b) - sum(a) !== xp)
      this.flag("wrong XP paid", `${sum(b) - sum(a)} / ${xp}`);
    if (b.points - a.points !== b.level - a.level)
      this.flag("wrong skill points", `${b.points}`);
    if (
      JSON.stringify(Save.clean(JSON.parse(JSON.stringify(save)))) !==
      JSON.stringify(save)
    )
      this.flag("save changes when reloaded", "");
    return { volts, xp, place };
  }
}
// How far a body reaches into the nearest solid it stands beside.
function depth(a) {
  let d = 0;
  for (const b of boxes)
    if (a.y < b.top - 0.4 && a.y + HEAD > b.base + (b.base && 0.06))
      d = max(
        d,
        min(b.hx + RADIUS - abs(a.x - b.x), b.hz + RADIUS - abs(a.z - b.z)),
      );
  return d;
}
const facesWall = (a, yaw) => {
  const p = { x: a.x + sin(yaw) * 0.4, y: a.y, z: a.z + cos(yaw) * 0.4 };
  return max(abs(p.x), abs(p.z)) > LIMIT || depth(p) > 0;
};
function floor(a) {
  let h = baseAt(a.x, a.z);
  for (const w of wedges)
    if (abs(a.x - w.x) < w.hx && abs(a.z - w.z) < w.hz)
      h = max(h, wedgeTop(w, a.x, a.z));
  return h;
}

// ------------------------------------------------------------------ matches
export function newReport() {
  const found = new Map(),
    seen = {};
  return {
    found,
    seen,
    saw: (k) => (seen[k] = (seen[k] || 0) + 1),
    add(rule, text) {
      const f = found.get(rule) || { n: 0, text: [] };
      f.n++;
      if (f.text.length < 3) f.text.push(text);
      found.set(rule, f);
    },
  };
}
// Everything learnt, with one of the two paths in each branch.
const everySkill = (id, side, stats) =>
  combine([
    ...statMods(stats),
    ...treeOf(id)
      .flatMap((b) => [b, pathsOf(id, b)[side]])
      .flatMap((b) => b.skills.filter((q) => q.mod).map((q) => q.mod)),
  ]);
export function playMatch(style, seed, report, save, arena) {
  arena ||= MAPS[(seed >> 1) % MAPS.length].id;
  useMap(arena);
  const r = rng(seed * 97 + 11),
    sim = new Sim(rng(seed * 31 + 5)),
    id = seed % 4,
    kinds = Object.keys(WEAPON),
    full = seed % 2 === 1; // every other match has all skills learnt
  sim.level = DIFFICULTY[["easy", "normal", "hard"][seed % 3]];
  const ids = [id, ...[0, 1, 2, 3].filter((k) => k !== id)],
    team = ids.map((k, i) => ({
      id: k,
      build: {
        mods: combine([]),
        gadget: 1 + ((seed + i) % 3),
        // In one match of four nobody has won a move yet.
        moves: seed % 4 === 2 ? NONE : undefined,
        loadout: {
          kind: kinds[(seed + i) % kinds.length],
          tier: full ? 4 : seed % 3,
        },
      },
    }));
  if (full)
    for (const a of team)
      a.build.mods = everySkill(a.id, (seed >> 3) & 1, dealt(STATS.points, r));
  const ref = new Referee(sim, `${style} #${seed} ${arena}`, report);
  ref.watch(team);
  sim.start(team, false);
  ref.live = true;
  const control = STYLES[style](r);
  let low = 100;
  while (!sim.over && sim.time < MATCH.time + 5) {
    const p = sim.player;
    if (p.hp) control(p, p.intent, sim);
    ref.before();
    sim.tick(DT);
    sim.drain(() => {});
    ref.after();
    low = min(low, p.power);
  }
  const paid = ref.finish(save, id);
  return {
    time: sim.time,
    won: sim.won,
    score: sim.player.score,
    low,
    ...paid,
  };
}
// Two or three a side. Nothing is paid here: cups are test/cups.test.js's.
export function playTeam(style, seed, report, arena) {
  arena ||= MAPS[(seed >> 1) % MAPS.length].id;
  useMap(arena);
  const r = rng(seed * 97 + 11),
    size = 2 + (seed % 2),
    rank = 0.2 + 0.2 * (seed % 4),
    sim = new Sim(rng(seed * 31 + 5)),
    kinds = Object.keys(FOES),
    actors = Array.from({ length: size * 2 }, (_, id) => ({
      id,
      build: id
        ? teamBuild(
            {
              kind: kinds[(seed * 5 + id * 7) % 6],
              name: "N" + id,
              body: id % 4,
            },
            rank,
            r,
            { ours: id < size },
          )
        : {
            side: OURS,
            body: 0,
            gadget: 1 + (seed % 3),
            loadout: { kind: "BAT", tier: 1 },
          },
    })),
    ref = new Referee(sim, `team ${style} #${seed} ${arena}`, report);
  ref.watch(actors);
  const script = new TeamMatch({ size, rank, need: seed % 5 ? 1 : 2 });
  sim.start(actors, false, false, script);
  ref.live = true;
  const control = STYLES[style](r);
  while (!sim.over && sim.time < 500) {
    const p = sim.player;
    if (p.hp) {
      control(p, p.intent, sim);
      p.intent.call = r() < 0.01;
    }
    ref.before();
    sim.tick(DT);
    sim.drain(() => {});
    ref.after();
  }
  if (!sim.over)
    report.found.set("a team match never ends", { n: 1, text: [arena] });
  return { time: sim.time, won: sim.won, revives: script.revives };
}
export function runTeams({ styles = FULL, matches = 20, seed = 1, map }) {
  const report = newReport(),
    rows = styles.map((style) => {
      const all = Array.from({ length: matches }, (_, k) =>
          playTeam(style, seed + k, report, map),
        ),
        mean = (k) => all.reduce((n, m) => n + +m[k], 0) / all.length;
      return {
        style: "team " + style,
        matches,
        wins: all.filter((m) => m.won).length,
        seconds: Math.round(mean("time")),
        "helped up": +mean("revives").toFixed(1),
      };
    });
  return { report, rows };
}
export function run({ styles = FULL, matches = 40, seed = 1, map }) {
  const report = newReport(),
    rows = [];
  for (const style of styles) {
    const save = Save.newSave(),
      all = [];
    for (let k = 0; k < matches; k++)
      all.push(playMatch(style, seed + k, report, save, map));
    const mean = (k) => all.reduce((n, m) => n + m[k], 0) / all.length;
    rows.push({
      style,
      matches,
      wins: all.filter((m) => m.won).length,
      seconds: Math.round(mean("time")),
      score: Math.round(mean("score")),
      volts: Math.round(mean("volts")),
      xp: Math.round(mean("xp")),
      "lowest power": Math.round(mean("low")),
    });
  }
  return { report, rows };
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const arg = (k) => {
    const i = process.argv.indexOf("--" + k);
    return i < 0 ? undefined : process.argv[i + 1];
  };
  const team = process.argv.includes("--team"),
    { report, rows } = (team ? runTeams : run)({
      styles: arg("style")?.split(","),
      matches: +(arg("matches") ?? (team ? 20 : 40)),
      seed: +(arg("seed") ?? 1),
      map: arg("map"),
    });
  console.table(rows);
  console.log("Seen:", JSON.stringify(report.seen));
  for (const [rule, f] of [...report.found].sort((a, b) => b[1].n - a[1].n))
    console.log(`\nPROBLEM  ${rule}: ${f.n}\n  ${f.text.join("\n  ")}`);
  console.log(report.found.size ? "" : "\nNo problems found.");
  process.exitCode = report.found.size ? 1 : 0;
}
