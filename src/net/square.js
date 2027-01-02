// The shared town: who else is in it, and where. Each game sends its own skater's
// picture some ten times a second, the server (server/town.js) hands them round,
// and everybody is shown a moment late, so they move smoothly. Nobody can touch
// anybody, so nobody has to decide anything. No DOM and no three.js.
import { OTHERS, SQUARE } from "../core/config.js";
import { cleanLook } from "../progress/save.js";
import { parse } from "./room.js";
import { cleanName } from "./names.js";
import { take, show, blank, packPicture, readPicture } from "./pictures.js";
export const GREETS = [
  "Hey!",
  "Nice one!",
  "Follow me!",
  "Thanks!",
  "See you!",
];
const { min, max, abs } = Math;

export class Square {
  // `on` takes: come(q), gone(q), said(q, text), dare(q), refused(q),
  // meet(room, size), closed()
  constructor(link, on) {
    this.link = link;
    this.on = on;
    this.people = new Map(); // number: { n, name, body, look, level, rating, a, … }
    this.hidden = new Set(); // those one does not want to see any more
    this.t = 0;
    this.due = 0;
    link.onmessage = (m) => typeof m === "string" && this.hear(parse(m));
    link.onfast = (m) => this.pictures(m);
    link.onclose = () => this.end();
  }
  hear(m) {
    const q = this.people.get(m.n);
    if (m.t === "all" && Array.isArray(m.all))
      for (const w of m.all) this.add(w);
    else if (m.t === "in" && m.who) this.add(m.who);
    else if (m.t === "out") this.remove(q);
    else if (m.t === "meet") this.on.meet(String(m.room), m.size);
    else if (!q || this.hidden.has(m.n)) return;
    else if (m.t === "said" && GREETS[m.k]) this.on.said(q, GREETS[m.k]);
    else if (m.t === "dare") ((q.dared = this.t), this.on.dare(q));
    else if (m.t === "refused") this.on.refused(q);
  }
  add(w) {
    if (!Number.isInteger(w.n) || ![0, 1, 2, 3].includes(w.body)) return;
    this.remove(this.people.get(w.n));
    if (this.people.size >= SQUARE.most) return;
    const q = {
      n: w.n,
      name: cleanName(w.name),
      body: w.body,
      look: cleanLook(w.look),
      level: w.level | 0,
      rating: w.rating | 0,
      a: blank(w.body),
      shots: [],
      clock: 0,
      gap: 1 / OTHERS.rate,
      seen: false, // a picture of them has come
    };
    this.people.set(q.n, q);
    this.on.come(q);
  }
  remove(q) {
    if (!q) return;
    this.people.delete(q.n);
    this.on.gone(q);
  }
  // [u8 number][u16 length][a picture], again and again.
  pictures(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    for (let o = 0; o + 3 <= bytes.length;) {
      const n = bytes[o],
        long = view.getUint16(o + 1),
        q = this.people.get(n);
      o += 3;
      if (o + long > bytes.length) return;
      const p = q && readPicture(bytes.subarray(o, o + long));
      o += long;
      if (!p) continue;
      const last = q.shots.at(-1);
      if (last && p.time <= last.time) continue;
      if (last) q.gap += (min(1, p.time - last.time) - q.gap) * 0.3;
      q.shots.push(p);
      if (q.shots.length > 12) q.shots.shift();
      if (!q.seen) q.clock = p.time - q.gap * SQUARE.late;
      q.seen = true;
    }
  }
  // Once a picture: sends `me` when it is time, and moves the others on.
  tick(dt, me) {
    this.t += dt;
    this.due += dt;
    if (this.due >= 1 / OTHERS.rate) {
      this.due = min(this.due - 1 / OTHERS.rate, 0.05);
      this.link.fast(packPicture(take(me), this.t));
    }
    for (const q of this.people.values()) {
      const s = q.shots;
      if (!s.length) continue;
      // So late that the next picture is there before it is needed, as a rule.
      const late = s.at(-1).time - q.gap * SQUARE.late - q.clock;
      if (abs(late) > 2) q.clock += late;
      else q.clock += dt * (1 + max(-0.3, min(0.3, late * 0.8)));
      while (s.length > 2 && s[1].time <= q.clock) s.shift();
      const [p, r = p] = s,
        gap = r.time - p.time;
      show(q.a, p, r, gap ? max(0, min(1, (q.clock - p.time) / gap)) : 0, gap);
    }
  }
  // Those to be drawn.
  get here() {
    return [...this.people.values()].filter(
      (q) => q.seen && !this.hidden.has(q.n),
    );
  }
  tell(t, more) {
    this.link.send(JSON.stringify({ t, ...more }));
  }
  hide(q) {
    this.hidden.add(q.n);
  }
  end() {
    if (this.dead) return;
    this.dead = true;
    for (const q of [...this.people.values()]) this.remove(q);
    this.link.onclose = () => {};
    this.link.close();
    this.on.closed();
  }
}
