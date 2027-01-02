// Fixed-step match simulation. No DOM and no Three.js, so it runs in Node.
import { MATCH, DIFFICULTY, COMBAT, POWER, FOE, AUTO } from "./config.js";
import { max, min, hypot, PI, dist, against, ghosts } from "./math.js";
import { collide, slopeAt, spawns, map, LIMIT } from "./world.js";
import { PROFILES } from "../characters/profiles.js";
import { moveActor, dashesOf } from "../movement/skate.js";
import { tankOf } from "../movement/fuel.js";
import { autoSkate } from "../movement/auto.js";
import {
  combatTick,
  engageMove,
  cancelAttack,
  wallSplat,
  knockDown,
  release,
} from "../combat/combat.js";
import {
  weaponTick,
  newDrops,
  newShot,
  newPellets,
} from "../weapons/weapons.js";
import { bagTick, fillBag } from "../items/bag.js";
import { BASE, applyMods } from "../progress/mods.js";
import { ALL } from "../progress/moves.js";
import { newTally, scoreEvent, scoreTick, settle, payWin } from "./score.js";
import { botIntent, newBrain } from "../ai/ai.js";
import { newTrap, gadgetTick, gadgetEvent } from "../items/gadgets.js";
import { newRush, rushTick, rushEvent } from "./rush.js";
import { newGoals, turfTick, raceTick } from "./goals.js";

export const newIntent = () => ({
  steer: 0,
  look: 0,
  aim: null,
  push: false,
  boost: false,
  brake: false,
  jump: false,
  jumpHeld: false,
  light: false,
  heavy: false,
  heavyHeld: false,
  dodge: false,
  parry: false,
  spin: false,
  signature: false,
  gear: false,
  reverse: false,
  lock: false,
  auto: false, // switches auto-skate on or off
  trick: 0, // which one, by its place in STUNTS
  idle: false,
  rest: false, // no direction held: roll out to a stop
  slot: 0, // 1 to 5: pick a weapon or use an item
  next: false,
  quick: false,
  drop: false,
  swap: false,
  call: false, // a mate's own move, in a team match
  gadget: false, // sets it down
});
// After a push: out of walls and on top of banks.
const settleBody = (a) => {
  collide(a);
  a.y = max(a.y, slopeAt(a.x, a.z, a.y));
};
const TIMERS = [
  "land",
  "bufT",
  "stun",
  "cool",
  "fade",
  "parry",
  "inv",
  "dodgeT",
  "jumpBuf",
  "coyote",
  "wallCool",
  "railCool",
  "transfer",
  "kickT",
  "counter",
  "comboT",
  "hitT",
  "stringT",
  "stepT",
  "slideFresh",
  "reverseT",
  "dashT",
  "flip",
  "splat",
  "catchT",
  "igniteT",
  "padT",
  "boostCool",
  "leapT",
  "turboT",
  "rageT",
  "energyT",
  "plateT",
  "autoT", // auto-skate holds the jump down
  "autoUp", // and the boost
  "burntT", // the rocket was on
  "stuntBuf",
  "waryT", // it guards against them
  "veil", // the next blow misses
  "featherT", // sinks slowly
  "styleT", // the style move was asked for
  "sore", // hit a moment ago: tricks do not heal
];
export class Sim {
  constructor(random = Math.random) {
    this.random = random;
    this.level = DIFFICULTY.normal;
    this.script = null; // a story chapter or the lesson, which makes the rules
    this.remote = false; // a guest's copy: bots and results come from the host
    this.team = [];
    this.events = [];
    this.pool = [];
    this.map = map;
    this.drops = newDrops();
    this.pellets = newPellets();
    this.traps = Array.from({ length: MATCH.most }, newTrap);
    this.splatSpeed = COMBAT.splatSpeed;
    this.engageMove = engageMove;
    this.cancelAttack = cancelAttack;
    this.wallSplat = (a, c) => wallSplat(a, c, this);
    this.knockDown = knockDown;
  }
  // The wits of somebody from a crew, as the difficulty has them.
  witsOf({ wits, side }) {
    const k = this.level.crew;
    if (!wits || side !== 1) return wits || null;
    return {
      ...wits,
      react: wits.react * k.react,
      parry: min(0.9, wits.parry * k.parry),
      aggression: wits.aggression * k.aggression,
      damage: wits.damage * k.damage,
    };
  }
  emit(type, a, b = null, data = null, n = 0) {
    const e = this.pool.pop() || {};
    e.type = type;
    e.a = a;
    e.b = b;
    e.data = data;
    e.n = n;
    this.events.push(e);
    if (type === "points") return;
    scoreEvent(this, type, a, b, data, n);
    rushEvent(this, type, a, b);
    if (a) gadgetEvent(this, type, a, data);
    if (this.script) this.script.event(this, type, a, b, data, n);
  }
  drain(fn) {
    for (let i = 0; i < this.events.length; i++) {
      fn(this.events[i]);
      this.pool.push(this.events[i]);
    }
    this.events.length = 0;
  }
  // `actors` are existing objects (with id) so visual rigs can be attached.
  // An actor's `build` holds what its skills, skates and loadout give it.
  start(actors, training, allBots = false, script = null) {
    if (this.script && this.script.end) this.script.end(this); // cleans up
    this.remote = false;
    this.script = script;
    this.practice = training;
    this.time = 0;
    this.zone = MATCH.zoneStart * this.size;
    this.over = false;
    this.winner = null;
    this.team = actors;
    this.player = actors[0];
    this.events.length = 0;
    const best = this.goals && this.goals.map === map ? this.goals.best : 0;
    this.goals = newGoals();
    this.goals.best = best;
    this.rush = newRush();
    this.goals.map = map; // lap records belong to one arena
    this.byTurf = false;
    if (this.map !== map) {
      this.map = map;
      this.drops.splice(0, this.drops.length, ...newDrops());
    }
    for (const d of this.drops) ((d.ready = 0), (d.fresh = true));
    for (const q of this.pellets) q.live = false;
    for (const t of this.traps) t.live = false;
    actors.forEach((a, i) => {
      const home = spawns[training ? 0 : i % spawns.length];
      this.place(
        a,
        training && i ? { x: home.x, y: home.y, z: home.z + 8 } : home,
        i ? PI : 0,
        allBots || i > 0,
        training && i > 0,
      );
      if (training && i > 1) a.hp = 0;
    });
    if (script) script.begin(this);
  }
  // Puts a fresh skater on the ground at `at`.
  place(a, at, yaw, bot, still = false) {
    const build = a.build || {};
    const own = this.traps[this.team.indexOf(a)];
    if (own) own.live = false;
    // Not where nobody fights, nor in the course.
    const tools = !this.script?.calm && !this.script?.jam && !this.practice,
      mods = build.mods || BASE,
      // Who they are, apart from their place in the match (`id`): with six of them
      // two bodies come twice.
      body = build.body ?? a.body ?? a.id,
      prof = applyMods(PROFILES[body], mods);
    Object.assign(a, {
      no: this.team.indexOf(a), // the place in the match, the same on every screen
      body,
      prof,
      mods,
      can: build.moves || ALL, // the big moves it has won
      bot,
      x: at.x,
      z: at.z,
      yaw,
      y: at.y,
      vx: 0,
      vy: 0,
      vz: 0,
      mx: 0,
      mz: 0,
      hp: prof.hp,
      maxHp: prof.hp,
      power: POWER.start,
      dry: false, // the tank ran empty and has to fill up a little
      tool: (tools && build.gadget) || 0, // which gadget, and how far it is charged
      kit: 0,
      comeback: 1,
      speed: 9,
      phase: this.team.indexOf(a),
      turn: 0,
      mode: "ground",
      airT: 0,
      rise: 0,
      jumping: false,
      dashes: prof.dashes,
      boosting: false,
      sliding: false,
      slideT: 0,
      slideDir: 0,
      pinT: 0,
      ring: 0, // rings passed in the race that is on
      crownT: 0,
      hypeT: 0, // double points
      wall: 0,
      wallId: -1,
      wallAge: 0,
      wallHold: false,
      airWalls: 0,
      wt: 0,
      wnx: 0,
      wnz: 0,
      wallTop: 0,
      wallBox: null,
      rail: null,
      railId: -1,
      rs: 0,
      rv: 0,
      dodgeX: 0,
      dodgeZ: 0,
      dodgeSide: 0,
      slipped: false,
      flow: 0,
      flowT: 0,
      bestFlow: 0,
      lastTrick: "",
      move: null,
      moveCount: 0,
      mt: 0,
      hitMask: 0,
      landed: false,
      charge: 0,
      multi: 0,
      buf: "",
      step: 0,
      tgt: null,
      engage: 0,
      engaged: false,
      bank: 0,
      bankSpeed: 0,
      guard: false,
      parryAge: 0,
      down: 0,
      downMax: 1,
      tumble: false,
      juggled: false,
      stunMax: 1,
      hurtSide: 0,
      string: 0,
      combo: 0,
      bestCombo: 0,
      lastHit: null,
      lock: null,
      // Auto-skate: on, the least of the way that was ever left, and how long
      // ago it last got less.
      auto: false,
      autoLeft: 0,
      autoWall: false,
      autoLag: 0,
      koDir: 0,
      kos: 0,
      hits: 0,
      shot: newShot(),
      near: null,
      shield: 0,
      leapHeld: 0,
      // The trick that is on, how long it still takes, how many there were, the
      // one that waits, the last two, how many different ones in a row, and how
      // many of them have not been paid for yet.
      stunt: 0,
      stuntT: 0,
      stuntN: 0,
      stuntNext: 0,
      offWall: false, // this trick began as they came off a wall
      did1: 0,
      did2: 0,
      chain: 0,
      lift: 0, // seconds the Lift of a trick combo still waits
      lifted: 0, // on a wall ride that uses it
      owed: 0,
      skyUsed: false,
      score: 0,
      tally: newTally(),
      outAt: 0,
      // Only the story uses these: a crew, its wits, and its plating.
      side: build.side || 0,
      wits: this.witsOf(build),
      traits: build.traits || null,
      plate: build.plate || 0,
      plateMax: build.plate || 0,
      plateT: 0,
      plateFirm: !!build.plate, // enough of it to stagger its wearer on breaking
      windup: build.windup || 1,
      soft: build.soft ?? 1, // share of a light hit its plating feels
      cover: !!build.cover, // light hits from the front meet its guard even as it swings
      wise: build.wise ?? 0, // light blows in a row before it guards, 0: never
      carry: 0, // fraction of a point of damage that waits for the next blow
      jabs: 0, // light blows in a row at one of them, with nothing else between
      jabbed: -1, // and at whom
      // Only team matches use these: seconds until one who is down is out for good
      // (0: not down), how far a mate has come with helping them up, how often they
      // fell, out for good, and seconds until a mate can be called again.
      fallen: 0,
      help: 0,
      falls: 0,
      gone: false,
      callT: 0,
      // The fighting style: tier 0 to 3, path 0 or 1, and the way round a rival.
      style: build.style || 0,
      way: build.way || 0,
      orbit0: 0,
      orbitBy: 0,
      // Only the training course uses these: 1 a hologram enemy, 2 the guide;
      // and a hologram enemy the guide is showing a move on.
      holo: build.holo || 0,
      inShow: false,
      stage: 0,
      brain: newBrain(),
      intent: newIntent(),
    });
    a.dashes = dashesOf(a);
    a.fuel = tankOf(a);
    for (const t of TIMERS) a[t] = 0;
    fillBag(a, build.loadout);
    a.vx = Math.sin(a.yaw) * a.speed * (still ? 0 : 1);
    a.vz = Math.cos(a.yaw) * a.speed * (still ? 0 : 1);
    a.px = a.x;
    a.py = a.y;
    a.pz = a.z;
  }
  others(a) {
    return this.team
      .filter((b) => against(a, b))
      .sort((b, c) => dist(a, b) - dist(a, c));
  }
  toggleLock(a) {
    a.lock = a.lock
      ? null
      : this.others(a).find((b) => dist(a, b) < COMBAT.lock) || null;
  }
  // The ring's numbers are for an arena of 68 m; others scale them.
  get size() {
    return LIMIT / 68;
  }
  // How far the ring reaches at a given second. It never closes on a crew.
  zoneAt(time) {
    if (this.script?.ring) return this.script.ring(time);
    if (this.practice || this.script) return MATCH.zoneStart * this.size;
    return (
      this.size *
      max(
        MATCH.zoneEnd,
        MATCH.zoneStart -
          (max(0, time - MATCH.zoneWait) * (MATCH.zoneStart - MATCH.zoneEnd)) /
            MATCH.zoneTime,
      )
    );
  }
  tick(dt) {
    if (this.over) return;
    this.time += dt;
    this.script?.before?.(this);
    if (!this.practice && (!this.script || this.script.ring))
      this.zone = this.zoneAt(this.time);
    let low = 1e9;
    // The course's guide is nobody's rival: its health is not in the count.
    for (const a of this.team)
      if (a.hp && a.hp < low && a.holo !== 2) low = a.hp;
    for (const a of this.team) {
      a.px = a.x;
      a.py = a.y;
      a.pz = a.z;
      // One whom the script leads goes where it says, and nowhere else.
      if (!a.hp || this.script?.leads?.(a)) continue;
      a.comeback =
        a.hp === low && !this.practice && !a.side ? POWER.comeback : 1;
      a.near = null;
      this.actor(a, dt);
      scoreTick(this, a, dt);
      if (!this.practice && hypot(a.x, a.z) > this.zone && a.hp) {
        a.hp = max(0, a.hp - MATCH.zoneDamage * dt);
        if (!a.hp) this.emit("zoneOut", a);
      }
    }
    this.separate();
    gadgetTick(this, dt);
    weaponTick(this, dt);
    for (const a of this.team) if (!a.hp && !a.outAt) a.outAt = this.time;
    if (this.script) return this.script.tick(this, dt);
    if (this.practice) {
      raceTick(this, dt);
      const d = this.team[1];
      if (d && !d.hp) d.hp = d.maxHp;
      return;
    }
    rushTick(this, dt);
    const turf = turfTick(this, dt);
    if (this.remote) return;
    let left = 0,
      people = 0,
      played = 0,
      best = null;
    for (const a of this.team) {
      // Someone who dropped out of a quick match may yet come back to it.
      const person = !a.bot || a.away;
      if (person) played++;
      if (!a.hp) continue;
      left++;
      if (person) people++;
      if (!best || a.score > best.score) best = a;
    }
    if (turf) {
      this.byTurf = true;
      this.finish(turf);
    } else if (left <= 1) this.finish(best);
    else if (played && !people) this.finish(null);
    // Out of time: the highest score among those still rolling wins.
    else if (this.time >= MATCH.time) this.finish(best, true);
  }
  // `winner` is null when everyone who was playing is out.
  // `onPoints`: lines and closing bonuses are counted before it is decided,
  // so nobody can end up with more points than the winner.
  finish(winner, onPoints = false) {
    this.over = true;
    for (const a of this.team) settle(this, a, !this.script || !!winner);
    if (onPoints)
      for (const a of this.team) if (a.hp && a.score > winner.score) winner = a;
    this.winner = winner;
    this.won = this.wonBy(this.player);
    if (winner)
      for (const a of this.team)
        if (a === winner || (this.script?.online && this.wonBy(a)))
          payWin(this, a);
    this.emit("over", this.player);
  }
  // A side wins together.
  wonBy(a) {
    const w = this.winner;
    return !!w && (w === a || (!!a.side && a.side === w.side));
  }
  actor(a, dt) {
    for (const t of TIMERS) if (a[t] > 0) a[t] = max(0, a[t] - dt);
    if (!a.dodgeT) a.slipped = false;
    if (!a.stringT) a.string = 0;
    if (!a.stepT && !a.move) a.step = 0;
    if (!a.comboT) a.combo = 0;
    if (a.mode === "ground") a.juggled = false;
    if (a.down > 0) {
      a.down -= dt;
      if (a.down <= 0) {
        a.down = 0;
        a.inv = max(a.inv, COMBAT.getUpSafe);
      }
    }
    // Plating grows back when nobody has touched it for a while.
    if (a.plateMax && !a.plateT && a.plate < a.plateMax) {
      a.plate = Math.min(a.plateMax, a.plate + FOE.mend * dt);
      if (a.plate >= a.plateMax * FOE.firm) a.plateFirm = true;
    }
    if (
      a.lock &&
      (!a.lock.hp || dist(a, a.lock) > (a.auto ? AUTO.leash : COMBAT.lock))
    )
      a.lock = null;
    const I = a.intent;
    // A script may be a bot's hands: the course's guide plays its tape here.
    if (a.bot && !this.script?.intent?.(a, I, this, dt)) {
      if (this.practice && !(this.script && this.script.live))
        Object.assign(I, { idle: true, steer: 0, push: false });
      else if (!this.remote) botIntent(a, I, this, dt);
    }
    // A quick jump press as you land turns a knockdown into a tech roll.
    if (
      a.down > 0 &&
      a.downMax - a.down < 0.2 &&
      (I.jump || I.dodge) &&
      a.power >= 5
    ) {
      a.power -= 5;
      a.down = 0;
      a.inv = 0.35;
      a.flip = 0.4;
      a.vx *= 1.8;
      a.vz *= 1.8;
      I.jump = I.dodge = false;
      this.emit("tech", a);
    }
    if (I.lock) this.toggleLock(a);
    // Blows and items take the player's own buttons. The skating takes them
    // too, or with the way to the foe steered in.
    const go = autoSkate(a, I, this, dt);
    const was = a.move;
    bagTick(a, I, dt, this);
    combatTick(a, I, dt, this);
    if (a.move !== was) a.moveCount++;
    moveActor(a, go, dt, this);
    if (a.stun && a.engaged) release(a);
  }
  // Skaters are solid enough not to overlap.
  separate() {
    const t = this.team;
    for (let i = 0; i < t.length; i++)
      for (let j = i + 1; j < t.length; j++) {
        const a = t[i],
          b = t[j];
        if (
          !a.hp ||
          !b.hp ||
          a.dodgeT ||
          b.dodgeT ||
          a.down ||
          b.down ||
          Math.abs(a.y - b.y) > 1.5 ||
          ghosts(a, b)
        )
          continue;
        const d = dist(a, b);
        if (d > 0.95) continue;
        const nx = d > 0.01 ? (a.x - b.x) / d : 1,
          nz = d > 0.01 ? (a.z - b.z) / d : 0,
          k = (0.95 - d) * 0.5;
        // Pushing apart must not push anyone into a wall.
        if (a.mode === "ground" || a.mode === "air") {
          a.x += nx * k;
          a.z += nz * k;
          settleBody(a);
        }
        if (b.mode === "ground" || b.mode === "air") {
          b.x -= nx * k;
          b.z -= nz * k;
          settleBody(b);
        }
      }
  }
}
