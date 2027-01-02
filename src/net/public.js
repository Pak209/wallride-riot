// A room for quick matches. No player hosts it: it runs on the server, which is
// why it lives on when anybody drops out. A bot plays for them, and their seat
// is kept until they come back or NET.away is over. No page and no clock here.
import { NET, QUICK } from "../core/config.js";
import { MAPS } from "../core/world.js";
import * as Save from "../progress/save.js";
import { newIntent } from "../core/sim.js";
import { Host, PROTOCOL, parse } from "./room.js";
import { rate, stakes, settle } from "./rating.js";
import { placeOf } from "../core/score.js";
const NOTHING = () => {};
const nowhere = () => ({ send: NOTHING, fast: NOTHING, close: NOTHING });

export class Room extends Host {
  // `on` also takes: changed(), and busy(q, m) for somebody who came too late:
  // the server finds them another room. `key()` makes a secret for each player.
  constructor(sim, id, on, key, size = 0) {
    super(sim, Save.newSave(), "", on);
    Object.assign(this, { id, key });
    this.seat = -1; // everybody is a guest
    this.left = null; // seconds until the next match, or null
    this.rest = 0; // seconds left to read the report
    this.entered = []; // the people who began the match, for the rating
    this.settings.size = size;
    this.settings.need = size === 1 ? 2 : 1;
    this.settings.map = this.other();
  }
  other() {
    const list = MAPS.filter((m) => m.id !== this.settings.map);
    return list[Math.floor(this.sim.random() * list.length)].id;
  }
  get here() {
    return this.peers.filter((q) => q.seat >= 0 && !q.gone);
  }
  get lobby() {
    const l = super.lobby;
    l.quick = true;
    l.seats.forEach((s, i) => s && (s.gone = !!this.owner(i).gone));
    return l;
  }
  share() {
    super.share();
    this.on.changed?.();
  }
  hear(q, m) {
    if (m.t === "hello" && q.seat < 0) {
      const old =
        typeof m.key === "string" &&
        this.peers.find((o) => o.key === m.key && o.seat >= 0);
      if (old) return this.back(old, q);
      if (m.key) {
        this.tell(q, { t: "no", why: "That match is over" });
        return super.drop(q);
      }
      if (m.v === PROTOCOL && (this.playing || this.people >= this.places)) {
        this.peers.splice(this.peers.indexOf(q), 1);
        return this.on.busy(q, m);
      }
      super.hear(q, m);
      if (q.seat < 0) return;
      q.key = this.key();
      q.ready = true;
      this.tell(q, { t: "pass", room: this.id, key: q.key });
      if (!this.playing) this.recount(QUICK.late);
    } else if (q.seat < 0) return;
    else if (m.t === "bye") {
      super.drop(q); // on purpose: the seat is free
      if (!this.playing) this.recount();
    } else if (m.t === "ready") {
      q.ready = true;
      if (!this.playing) this.recount();
    } else if (m.t === "bots") {
      // Whoever is alone need not wait.
      if (!this.playing && this.here.length === 1) this.start();
    } else super.hear(q, m);
  }
  // `q` is the new line of somebody who was `old` before.
  back(old, q) {
    this.peers.splice(this.peers.indexOf(q), 1);
    if (!old.gone) {
      // The old line may be dead, or another window.
      old.link.onclose = NOTHING;
      this.tell(old, { t: "no", why: "You went on in another window" });
      old.link.close();
    }
    const { link } = q;
    old.link = link;
    old.gone = 0;
    old.quiet = old.seen = old.ack = 0;
    old.queue.length = 0;
    old.hold = newIntent();
    link.onmessage = (m) => typeof m === "string" && this.hear(old, parse(m));
    link.onfast = (m) => this.inputs(old, m);
    link.onclose = () => this.drop(old);
    this.tell(old, { t: "pass", room: this.id, key: old.key });
    if (this.playing && old.actor) {
      const you = this.sim.team.indexOf(old.actor);
      this.tell(old, { t: "start", plan: this.plan, you, live: true });
      old.actor.bot = old.actor.away = false;
      if (old.told) this.news(old, true);
    } else {
      old.ready = true;
      this.recount(QUICK.late);
    }
    this.share();
  }
  news(q, back) {
    for (const o of this.here)
      if (o !== q) this.tell(o, { t: "left", name: q.name, back });
  }
  drop(q, why) {
    if (!this.peers.includes(q)) return;
    if (!this.playing || !q.actor || q.gone) {
      super.drop(q, why);
      if (q.actor) q.actor.away = false;
      if (!this.playing) this.recount();
      return;
    }
    q.link.onclose = NOTHING;
    q.link.close();
    q.link = nowhere();
    q.gone = NET.away;
    q.actor.bot = q.actor.away = true;
    q.told = false;
    this.share();
  }
  // How long until the match, now that the room has changed.
  recount(least = 0) {
    const n = this.here.filter((q) => q.ready).length,
      was = this.left;
    // Those who are back wait a little for those who still read the report.
    if (n < 2 || (this.rest > 0 && n < this.here.length)) this.left = null;
    else {
      const most = n >= this.places ? QUICK.four : QUICK.two;
      this.left = Math.max(
        n < this.places ? least : 0,
        Math.min(was ?? most, most),
      );
    }
    if (this.left !== was) this.tellCount();
  }
  tellCount() {
    this.said = this.left === null ? null : Math.ceil(this.left);
    for (const q of this.here) this.tell(q, { t: "count", left: this.said });
  }
  start() {
    if (this.playing) return null;
    for (const q of [...this.peers]) if (q.gone) super.drop(q);
    if (!this.here.length) return null;
    this.left = null;
    this.save = this.here[0].save; // the bots know the moves that they know
    for (const a of this.sim.team || []) a.away = false;
    this.plan = super.start();
    this.entered = this.here.map((q) => ({
      q,
      actor: q.actor,
      side: q.actor.side,
      at: q.save.rated.at,
      played: q.save.rated.played,
      place: 1,
    }));
    stakes(this.entered).forEach((n, i) => {
      if (n) this.tell(this.entered[i].q, { t: "stake", n });
    });
    return this.plan;
  }
  // The match is over: what it did to everybody's rating. Whoever left for good
  // came last, whatever the bot did with their skater.
  rated() {
    const all = this.entered,
      here = (e) => this.peers.includes(e.q);
    for (const e of all)
      e.place = e.side
        ? this.sim.wonBy(e.actor)
          ? 1
          : 2
        : here(e)
          ? placeOf(this.sim, e.actor)
          : 9;
    if (!this.sim.winner) return;
    rate(all).forEach((n, i) => {
      const e = all[i],
        foes = all.some((b) => b !== e && (!e.side || b.side !== e.side));
      if (!foes || !here(e)) return;
      const won = e.place === 1;
      settle(e.q.save.rated, n, won);
      this.tell(e.q, { t: "rated", n, won });
    });
  }
  tick(dt) {
    for (const q of [...this.peers]) {
      if (!q.gone) continue;
      q.gone -= dt;
      if (!q.told && q.gone < NET.away - QUICK.blip)
        ((q.told = true), this.news(q, false));
      if (q.gone <= 0) {
        super.drop(q);
        if (q.actor) q.actor.away = false;
      }
    }
    if (this.playing) {
      super.tick(dt);
      if (this.playing) return;
      this.rated();
      // Over. The next one is elsewhere, once they have read the report.
      this.settings.map = this.other();
      for (const q of this.peers) q.ready = false;
      this.rest = QUICK.report;
      this.share();
      return;
    }
    if (this.rest > 0 && (this.rest -= dt) <= 0) {
      for (const q of this.here)
        if (!q.ready) {
          this.tell(q, { t: "no", why: "The next match began without you" });
          super.drop(q);
        }
      this.recount();
    }
    if (this.left !== null) {
      this.left -= dt;
      if (this.left <= 0) this.start();
      else if (Math.ceil(this.left) !== this.said) this.tellCount();
    }
  }
}
