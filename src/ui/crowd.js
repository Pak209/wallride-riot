// The other people in the shared town on the screen: their skaters, their names,
// what they say, and the question when somebody wants a match. Who they are and
// where is src/net/square.js's; what the lines are for is the game's.
import * as T from "three";
import css from "./crowd.css";
import { Others } from "../effects/others.js";
import { Square } from "../net/square.js";
import { SQUARE } from "../core/config.js";
const v = new T.Vector3();
const el = (tag, cls, text = "") => {
  const e = document.createElement(tag);
  e.className = cls;
  e.textContent = text;
  return e;
};
export class Crowd {
  // `host`: colors, connect() -> link or null, card() -> what the others are told,
  // me() -> skater, meet(room, size),
  // note(text), wanted() -> whether there should be others at all
  constructor(host) {
    this.host = host;
    this.others = new Others();
    this.square = null;
    this.wait = 0;
    this.pause = SQUARE.first;
    const style = document.createElement("style");
    style.textContent = css;
    this.root = el("div", "");
    this.root.id = "crowd";
    this.ask = el("div", "ask");
    this.ask.hidden = true;
    this.root.append(this.ask);
    document.head.append(style);
    document.querySelector("#hud").append(this.root);
  }
  get count() {
    return this.square ? this.square.people.size : 0;
  }
  async join() {
    this.wait = SQUARE.back;
    this.busy = true;
    this.told = this.seen = JSON.stringify(this.host.card());
    const link = await this.host.connect().catch(() => null);
    this.busy = false;
    // No server: ask again, less and less often.
    if (!link)
      return void (this.wait = this.pause = Math.min(this.pause * 2, 120));
    this.pause = SQUARE.first;
    if (!this.host.wanted()) return link.close();
    this.square = new Square(link, {
      come: (q) => this.come(q),
      gone: (q) => this.gone(q),
      said: (q, text) => this.say(q, text),
      dare: (q) => this.dared(q),
      refused: (q) => this.host.note(q.name + " does not want to now"),
      meet: (room, size) => {
        this.leave();
        this.host.meet(room, size);
      },
      closed: () => {
        this.square = null;
        this.wait = SQUARE.back;
        this.answer();
      },
    });
  }
  leave() {
    this.square?.end();
  }
  come(q) {
    q.tag = el("i", "tag", q.name);
    q.tag.hidden = true;
    this.root.append(q.tag);
  }
  gone(q) {
    q.tag.remove();
    if (q.drawn) this.others.remove(q.drawn);
    if (this.asking === q) this.answer();
  }
  say(q, text) {
    q.says = 4;
    q.tag.textContent = q.name + ": " + text;
  }
  hide(q) {
    this.square?.hide(q);
    q.tag.hidden = true;
    if (q.drawn) this.others.remove(q.drawn);
    q.drawn = null;
    if (this.asking === q) this.answer();
  }
  // Somebody wants a match. The answer is given here, or by skating up to them.
  dared(q) {
    if (this.asking) return this.square.tell("no", { to: q.n });
    this.asking = q;
    this.left = SQUARE.dare - 1;
    const b = (cls, text, yes) => {
      const e = el("button", cls, text);
      e.onclick = () => this.answer(yes);
      return e;
    };
    this.ask.replaceChildren(
      el("b", "", q.name + " wants a match, 1 against 1"),
      b("go", "Accept", true),
      b("", "Not now", false),
    );
    this.ask.hidden = false;
    this.host.note(q.name + " challenges you");
  }
  answer(yes) {
    const q = this.asking;
    this.asking = null;
    this.ask.hidden = true;
    if (q && yes !== undefined)
      this.square?.tell(yes ? "yes" : "no", { to: q.n });
  }
  // Once a picture, before the scene is drawn.
  update(dt, clock, camera) {
    const on = this.host.wanted();
    if (!on && this.square) this.leave();
    this.wait -= dt;
    if (on && !this.square && !this.busy && this.wait <= 0) this.join();
    if (!this.square) return;
    // A new name, skater or outfit: the others are told who comes in, so come in
    // anew, once it has stayed the same for a moment.
    if ((this.look = (this.look || 0) + dt) > SQUARE.fresh) {
      const card = JSON.stringify(this.host.card()),
        still = card === this.seen;
      this.look = 0;
      this.seen = card;
      if (still && card !== this.told && !this.asking) {
        this.leave();
        this.wait = 0;
        return;
      }
    }
    this.square.tick(dt, this.host.me());
    if (this.asking && (this.left -= dt) < 0) this.answer(false);
    for (const q of this.square.here) {
      if (!q.drawn) {
        // Their model may not be there yet.
        q.drawn = this.others.add(q.a, this.host.colors[q.body]);
        q.drawn?.look.put(q.look);
      }
      if (q.says > 0 && (q.says -= dt) <= 0) q.tag.textContent = q.name;
      this.place(q, camera);
    }
    this.others.update(dt, clock, camera);
    for (const o of this.others.broken.splice(0)) {
      const q = this.square.here.find((q) => q.drawn === o);
      if (q) this.hide(q); // what they send cannot be drawn
    }
  }
  place(q, camera) {
    const { a, tag } = q,
      far = Math.hypot(a.rx - camera.position.x, a.rz - camera.position.z);
    v.set(a.rx, a.ry + 2.35, a.rz).project(camera);
    const off =
      far > SQUARE.name * (q.says > 0 ? 2 : 1) ||
      Math.abs(v.z) > 1 ||
      Math.abs(v.x) > 1 ||
      Math.abs(v.y) > 1;
    if (tag.hidden !== off) tag.hidden = off;
    if (off) return;
    tag.style.left = 50 * (1 + v.x) + "%";
    tag.style.top = 50 * (1 - v.y) + "%";
  }
}
