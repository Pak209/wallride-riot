// A lobby and the match played from it. One player hosts: their game decides
// everything that happens. The others send their buttons, and play ahead on
// their own copy so their skater answers at once.
//
// A link is { send(text | bytes), fast(bytes), close(), onmessage, onfast,
// onclose }. `send` always arrives and in order; `fast` may get lost.
import { NET, DIFFICULTY, MATCH } from "../core/config.js";
import { newIntent } from "../core/sim.js";
import { MAPS } from "../core/world.js";
import * as Save from "../progress/save.js";
import { combine } from "../progress/mods.js";
import { filled, noStats, statMods } from "../progress/stats.js";
import { gadgetNo } from "../items/gadgets.js";
import { movesOf, wonOf } from "../progress/moves.js";
import {
  places,
  order,
  sideOf,
  sizeOf,
  bodiesFor,
  fillBodies,
} from "./seats.js";
import {
  pack,
  unpack,
  setAck,
  ackOf,
  timeOf,
  packEvent,
  readEvent,
  writeIntent,
  readIntent,
  clearTaps,
  INTENT_SIZE,
} from "./wire.js";

export const PROTOCOL = 19; // raise when packets or rules change
const OTHER = " has a different version of the game";
export const parse = (m) => {
  try {
    const o = JSON.parse(m);
    return o && typeof o === "object" ? o : {};
  } catch {
    return {};
  }
};
export const cleanName = (s) =>
  String(s ?? "")
    .replace(/[^\p{L}\p{N} _.!-]/gu, "")
    .trim()
    .slice(0, 14) || "Skater";
// The parts of a save that others may see. Not the money.
const card = (s) => ({ ...s, volts: 0, matches: 0, wins: 0, best: 0 });
const NOTHING = () => {};

export class Host {
  // `on` takes: lobby(), start(plan), event(e)
  constructor(sim, save, name, on) {
    Object.assign(this, { sim, save, on });
    this.name = cleanName(name);
    this.hosting = true;
    this.peers = [];
    this.playing = false;
    this.settings = {
      map: MAPS[0].id,
      level: "normal",
      even: true,
      bots: true,
      size: 0, // a side, or 0 for a free for all
      need: 1, // rounds a side has to win
    };
    this.seat = this.body = 0; // the host's place, and who they play
    this.count = 0;
    this.batch = [];
  }
  // Which player has this place?
  owner(id) {
    return id === this.seat ? this : this.peers.find((q) => q.seat === id);
  }
  get people() {
    // A server has no skater of its own, see public.js.
    return (
      (this.seat < 0 ? 0 : 1) + this.peers.filter((q) => q.seat >= 0).length
    );
  }
  get lobby() {
    return {
      ...this.settings,
      playing: this.playing,
      seats: Array.from({ length: this.places }, (_, id) => {
        const o = this.owner(id);
        if (!o) return null;
        const a = o.save.avatars[o.body];
        return {
          name: o.name,
          body: o.body,
          rating: o.save.rated.at,
          level: a.level,
          title: a.title,
          moves: wonOf(movesOf(o.save)),
        };
      }),
    };
  }
  get places() {
    return places(this.settings.size);
  }
  share() {
    const lobby = this.lobby;
    for (const q of this.peers)
      if (q.seat >= 0) this.tell(q, { t: "lobby", lobby, you: q.seat });
    this.on.lobby();
  }
  tell(q, m) {
    q.link.send(JSON.stringify(m));
  }
  set(o) {
    if (this.playing) return;
    const was = this.settings.size;
    Object.assign(this.settings, o);
    const s = this.settings;
    s.size = sizeOf(s.size);
    s.need = +s.need === 2 ? 2 : 1;
    if (s.size !== was) this.reseat();
    this.share();
  }
  // Another kind of match has other places. All keep the skater they have as far as
  // that goes, and whoever came last has to go if there are too many.
  reseat() {
    const all = [...(this.seat < 0 ? [] : [this]), ...this.peers].filter(
      (q) => q.seat >= 0,
    );
    for (const q of all) q.seat = -1;
    for (const q of all)
      if (!this.sit(q, q.body)) {
        q.seat = -2;
        this.tell(q, { t: "no", why: "There is no place left in the room" });
        this.drop(q);
      }
  }
  // Gives somebody a place, as the skater they want if that one is free.
  sit(q, body, seat) {
    const { size } = this.settings,
      all = order(size),
      like = size ? [seat, ...all] : [seat, body, ...all],
      at = like.find((i) => all.includes(i) && !this.owner(i));
    if (at === undefined) return false;
    q.seat = at;
    const can = bodiesFor(size, at, (i) => this.owner(i));
    q.body = can.includes(body) ? body : can[0];
    return true;
  }
  // To another place, or in the same one as another skater.
  move(q, seat, body = q.body) {
    const { size } = this.settings;
    if (this.playing || !Number.isInteger(seat)) return false;
    if (seat < 0 || seat >= this.places) return false;
    const o = this.owner(seat);
    if (o && o !== q) return false;
    const can = bodiesFor(size, seat, (i) =>
      this.owner(i) === q ? null : this.owner(i),
    );
    q.seat = seat;
    q.body = can.includes(body) ? body : can[0];
    this.share();
    return true;
  }
  pick(id, body) {
    return this.move(this, id, body);
  }
  add(link) {
    const q = {
      link,
      seat: -1,
      body: 0,
      name: "",
      save: null,
      queue: [],
      seen: 0, // newest input that arrived
      ack: 0, // newest input that was played
      quiet: 0,
      hold: newIntent(),
      actor: null,
      refused: null, // told why, when the friend cannot come in
    };
    this.peers.push(q);
    link.onmessage = (m) => typeof m === "string" && this.hear(q, parse(m));
    link.onfast = (m) => this.inputs(q, m);
    link.onclose = () => this.drop(q);
    return q;
  }
  hear(q, m) {
    q.quiet = 0;
    if (m.t === "hello" && q.seat < 0) {
      const free = order(this.settings.size).some((i) => !this.owner(i));
      const old = m.v !== PROTOCOL,
        why = old
          ? "The host has a different version of the game"
          : !free
            ? "The room is full"
            : "";
      if (why) {
        q.refused?.(
          cleanName(m.name) +
            (old ? OTHER : " came, but there is no place left"),
        );
        this.tell(q, { t: "no", why });
        return this.drop(q);
      }
      q.name = cleanName(m.name);
      q.save = Save.clean(m.save);
      this.sit(q, Number.isInteger(m.seat) ? m.seat : 0);
      this.share();
    } else if (q.seat < 0) return;
    else if (m.t === "pick" && !this.playing) {
      if (!this.move(q, m.seat, m.body)) this.share();
    } else if (m.t === "bye") this.drop(q, m.old ? OTHER : "");
  }
  // `why`: what is wrong with the friend's game, if that is the reason.
  drop(q, why = "") {
    const i = this.peers.indexOf(q);
    if (i < 0) return;
    this.peers.splice(i, 1);
    q.link.onclose = NOTHING;
    q.link.close();
    // Whoever leaves mid-match is played by a bot from then on.
    if (q.actor) q.actor.bot = true;
    if (this.playing && q.actor) this.on.left?.(q.name, why);
    this.share();
  }
  start() {
    if (this.playing) return null;
    const { map, level, even, bots, size, need } = this.settings,
      all = size ? order(size).sort((a, b) => a - b) : [this.seat, 0, 1, 2, 3],
      seats = all.filter(
        (id, i, all) =>
          id >= 0 &&
          all.indexOf(id) === i &&
          (size || bots || this.people < 2 || this.owner(id)),
      ),
      bodies = size
        ? fillBodies(
            size,
            seats.map((id) => this.owner(id)?.body ?? null),
            this.sim.random,
          )
        : seats,
      fresh = Save.newSave();
    const team = seats.map((place, i) => {
      const o = this.owner(place),
        id = bodies[i],
        side = sideOf(size, place);
      return {
        id,
        name: o ? o.name : "",
        bot: !o,
        // Even numbers for all, but everybody brings the moves they have won and
        // lays out their stats as they like. The sheet is full for everybody, so
        // nobody has more points than another.
        build: {
          body: id,
          side,
          ...(even
            ? {
                ...Save.buildFor(fresh, id),
                mods: combine(
                  statMods(filled(o ? o.save.avatars[id].stats : noStats())),
                ),
                moves: movesOf((o || this).save),
                style: o ? o.save.avatars[id].style : 0,
                way: o ? o.save.avatars[id].way : 0,
                gadget: gadgetNo(o ? o.save.avatars[id].gadget : "ramp"),
                wise: o ? 0 : 5,
              }
            : o
              ? Save.buildFor(o.save, id, true)
              : Save.rivalBuild(this.save, this.body, this.sim.random, true)),
        },
        look: Save.lookFor(o ? o.save : fresh, id),
      };
    });
    const plan = { map, level, team, size, need };
    this.playing = true;
    this.count = 0;
    this.batch.length = 0;
    for (const q of this.peers) {
      if (q.seat < 0) continue;
      q.queue.length = 0;
      q.seen = q.ack = q.quiet = 0;
      q.hold = newIntent();
      this.tell(q, { t: "start", plan, you: seats.indexOf(q.seat) });
    }
    this.on.start(plan, Math.max(0, seats.indexOf(this.seat))); // starts this.sim
    this.sim.level = DIFFICULTY[level] || DIFFICULTY.normal;
    for (const q of this.peers) q.actor = this.sim.team[seats.indexOf(q.seat)];
    this.share();
    return plan;
  }
  // Every packet repeats the inputs that may not have arrived yet.
  inputs(q, bytes) {
    if (!q.actor || !this.playing || bytes.byteLength % 4) return;
    const f = new Float32Array(bytes.slice().buffer),
      n = Math.min(NET.repeat, ((f.length - 1) / INTENT_SIZE) | 0);
    q.quiet = 0;
    for (let i = 0; i < n; i++) {
      const seq = f[0] + i;
      if (!(seq > q.seen) || seq > q.seen + 600) continue;
      const I = newIntent();
      readIntent(I, f, 1 + i * INTENT_SIZE);
      q.queue.push({ seq, I });
      q.seen = seq;
    }
  }
  feed(q, dt) {
    q.quiet += dt;
    if (q.quiet > NET.timeout) return this.drop(q);
    const I = q.actor.intent;
    clearTaps(q.hold);
    // Late packets arrive in a bunch. Catch up without losing a press.
    let left = q.queue.length > NET.buffer ? 2 : 1;
    while (left-- && q.queue.length) {
      const next = q.queue.shift(),
        was = q.hold;
      if (q.ack && left === 0)
        for (const k in next.I)
          if (next.I[k] === false && TAP.has(k)) next.I[k] = was[k];
      next.I.slot ||= was.slot;
      next.I.look += was.look;
      q.hold = next.I;
      q.ack = next.seq;
    }
    Object.assign(I, q.hold);
  }
  // One step of the match. `read` fills the host's own buttons.
  tick(dt, read) {
    const { sim } = this;
    read?.(sim.player.intent);
    for (const q of [...this.peers])
      if (q.actor && !q.actor.bot) this.feed(q, dt);
    sim.tick(dt);
    sim.drain((e) => {
      if (e.type !== "over") this.batch.push([e.a, packEvent(sim, e)]);
      this.on.event(e);
    });
    if (++this.count % NET.every && !sim.over) return;
    this.flush();
    if (sim.over && this.playing) {
      this.playing = false;
      for (const q of this.peers) q.actor = null;
      this.share();
    }
  }
  flush() {
    const { sim } = this;
    let packet = null;
    for (const q of this.peers) {
      if (!q.actor) continue;
      const list = this.batch
        .filter(([a, e]) => e[0] !== "points" || a === q.actor)
        .map((x) => x[1]);
      if (list.length) this.tell(q, { t: "ev", list });
      packet ||= pack(sim);
      const mine = packet.slice();
      setAck(mine, q.ack);
      if (sim.over) q.link.send(mine);
      else q.link.fast(mine);
    }
    this.batch.length = 0;
  }
  close() {
    for (const q of [...this.peers]) {
      this.tell(q, { t: "no", why: "The host closed the room" });
      q.link.onclose = NOTHING;
      q.link.close();
    }
    this.peers.length = 0;
  }
}
const TAP = new Set(Object.keys(newIntent()));
for (const k of ["push", "boost", "brake", "jumpHeld", "heavyHeld", "idle"])
  TAP.delete(k);
TAP.delete("swap");

// Own moves are shown at once; the host's word on them comes later.
const AHEAD = new Set(
  (
    "jump leap dash boost burst reverse slide dodge wall kick grind lip land " +
    "shut bump guard swing contact pad trick equip drop use throw shoot catch auto gadget noGadget ramp charged"
  ).split(" "),
);
export class Guest {
  // `on` takes: lobby(), start(plan, you), event(e), closed(why)
  // `key`: what a server gave for coming back to the seat one had.
  constructor(sim, save, name, on, link, seat, key) {
    Object.assign(this, { sim, save, on, link });
    this.name = cleanName(name);
    this.hosting = false;
    this.playing = false;
    this.lobby = null;
    this.seat = -1;
    this.ready = [];
    this.pending = [];
    this.free = [];
    this.fixes = []; // how far each skater was moved by the last packet
    this.late = 0;
    link.onmessage = (m) => this.hear(m);
    link.onfast = (m) => this.packet(m);
    link.onclose = () => this.end("The connection was lost", true);
    link.send(
      JSON.stringify({
        t: "hello",
        v: PROTOCOL,
        name: this.name,
        save: card(save),
        seat,
        key,
      }),
    );
  }
  hear(m) {
    if (typeof m !== "string") return this.packet(m, true);
    m = parse(m);
    if (m.t === "no") return this.end(String(m.why || "The host said no"));
    if (m.t === "lobby" && m.lobby) {
      this.lobby = m.lobby;
      this.seat = m.you;
      this.on.lobby();
    } else if (m.t === "pass") this.on.pass?.(m);
    else if (m.t === "stake" || m.t === "rated") this.on[m.t]?.(m);
    else if (m.t === "count") this.on.count?.(m.left);
    else if (m.t === "left") this.on.left?.(cleanName(m.name), m.back);
    else if (m.t === "start") {
      const { plan } = m;
      plan.size = sizeOf(plan.size);
      if (
        !Array.isArray(plan.team) ||
        plan.team.length > MATCH.most ||
        !plan.team[m.you]
      )
        return this.end("The host sent a match that cannot be played");
      for (const t of plan.team) t.look = Save.cleanLook(t.look);
      this.playing = true;
      this.seq = 0;
      this.pending.length = 0;
      this.next = null;
      this.newest = -1;
      this.last = false;
      this.on.start(m.plan, m.you, m.live); // starts this.sim
      this.sim.remote = true;
      this.me = this.sim.team[m.you];
      this.good = pack(this.sim); // the last state that could be read
      this.fixes = this.sim.team.map(() => ({ x: 0, y: 0, z: 0 }));
    } else if (m.t === "ev" && this.playing && Array.isArray(m.list))
      for (const r of m.list) {
        const e = readEvent(this.sim, r);
        if (!(e.a && e.a === this.me && AHEAD.has(e.type))) this.on.event(e);
      }
  }
  packet(bytes, last = false) {
    if (!this.playing || bytes.length < 7) return;
    const t = timeOf(bytes);
    if (t < this.newest || (this.last && !last)) return; // out of order
    this.newest = t;
    this.next = bytes;
    this.last = last;
    this.late = 0;
  }
  pick(seat, body) {
    this.link.send(JSON.stringify({ t: "pick", seat, body }));
  }
  step(dt) {
    const { sim, me } = this;
    sim.tick(dt);
    for (const a of sim.team) if (a !== me) clearTaps(a.intent);
  }
  // Goes back to what the host says and plays our newer inputs on top.
  correct(dt) {
    const { sim, me, pending } = this,
      bytes = this.next;
    this.next = null;
    const was = sim.team.map((a) => [a.x, a.y, a.z, a.hp]);
    try {
      unpack(sim, bytes);
      this.good = bytes;
    } catch {
      // Same number, other packets: a build from in between. The match is
      // still drawn until the page has changed, so not half of a packet.
      unpack(sim, this.good);
      this.link.send(JSON.stringify({ t: "bye", old: true }));
      return this.end("The host has a different version of the game");
    }
    const ack = ackOf(bytes);
    while (pending.length && pending[0].seq <= ack)
      this.free.push(pending.shift());
    if (!sim.over)
      for (const q of pending) {
        readIntent(me.intent, q.f);
        this.step(dt);
        sim.drain(NOTHING);
      }
    sim.team.forEach((a, i) => {
      const [x, y, z, hp] = was[i],
        f = this.fixes[i];
      f.x += x - a.x;
      f.y += y - a.y;
      f.z += z - a.z;
      if (Math.hypot(f.x, f.y, f.z) > NET.snap || !hp !== !a.hp)
        f.x = f.y = f.z = 0;
    });
  }
  tick(dt, read) {
    const { sim, me, pending } = this;
    if (!this.playing) return;
    this.late += dt;
    if (this.late > NET.timeout)
      return this.end("The connection was lost", true);
    if (this.next) this.correct(dt);
    if (this.dead) return;
    if (sim.over) {
      this.playing = false;
      this.last = false;
      sim.won = sim.wonBy(me);
      sim.remote = false;
      return this.on.event({ type: "over", a: me, b: null, data: null, n: 0 });
    }
    const k = Math.exp(-NET.settle * dt);
    for (const f of this.fixes) ((f.x *= k), (f.y *= k), (f.z *= k));
    // With no word from the host for a while, wait for it instead of guessing.
    if (pending.length >= NET.ahead) return this.push();
    read(me.intent);
    const q = this.free.pop() || { seq: 0, f: new Float32Array(INTENT_SIZE) };
    q.seq = ++this.seq;
    writeIntent(me.intent, q.f);
    readIntent(me.intent, q.f); // rounded the same way as on the host
    pending.push(q);
    this.push();
    this.step(dt);
    sim.drain((e) => {
      if (e.a === me && AHEAD.has(e.type)) this.on.event(e);
    });
  }
  push() {
    const list = this.pending.slice(-NET.repeat),
      f = new Float32Array(1 + list.length * INTENT_SIZE);
    if (!list.length) return;
    f[0] = list[0].seq;
    list.forEach((q, i) => f.set(q.f, 1 + i * INTENT_SIZE));
    this.link.fast(new Uint8Array(f.buffer));
  }
  // For a server: back from the report, and not waiting for anybody.
  ask(t) {
    this.link.send(JSON.stringify({ t }));
  }
  // `lost`: nobody has ended it, the line has gone.
  end(why, lost = false) {
    if (this.dead) return;
    this.dead = true;
    const live = this.playing;
    this.playing = false;
    this.sim.remote = false;
    this.link.onclose = NOTHING;
    this.link.close();
    if (why) this.on.closed(why, lost && live);
  }
  close() {
    if (!this.dead) this.link.send(JSON.stringify({ t: "bye" }));
    setTimeout(() => this.end(""), 60); // lets the goodbye leave first
  }
}

// Two ends joined in memory, with a slow and leaky line between them if asked.
// Used by the tests; `run` moves the clock.
export function pair({
  delay = 0,
  jitter = 0,
  loss = 0,
  random = Math.random,
} = {}) {
  const mail = [];
  let now = 0,
    order = 0;
  const end = () => ({ onmessage: NOTHING, onfast: NOTHING, onclose: NOTHING }),
    a = end(),
    b = end(),
    wire = (from, to) => {
      let last = 0;
      const post = (kind, m, at) =>
        mail.push({ at, kind, m, to, order: order++ });
      from.send = (m) =>
        post(
          "onmessage",
          m,
          (last = Math.max(last, now + delay + random() * jitter)),
        );
      from.fast = (m) => {
        if (random() >= loss)
          post("onfast", m, now + delay + random() * jitter);
      };
      from.close = () => post("onclose", null, now + delay);
    };
  wire(a, b);
  wire(b, a);
  const run = (dt) => {
    now += dt;
    mail.sort((p, q) => p.at - q.at || p.order - q.order);
    while (mail.length && mail[0].at <= now) {
      const { to, kind, m } = mail.shift();
      to[kind](m);
    }
  };
  return { a, b, run };
}
