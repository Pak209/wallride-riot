// The table of a Coil Duel: three dares, and what you put up for one.
import { PARTS, effects } from "../progress/parts.js";
import {
  offers,
  canStake,
  worthOf,
  arenaOf,
  nameOfPart,
} from "../progress/wars.js";
import { spare } from "../progress/save.js";
import { WAR } from "../core/config.js";
import { artOf } from "./part-art.js";
const el = (tag, cls = "", text = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
export const chips = (mod) => {
  const box = el("div", "chips");
  for (const e of effects(mod))
    box.append(el("i", e.good ? "good" : "bad", e.text));
  return box;
};
export const partPic = (id) => {
  const i = el("i", "art");
  i.style.backgroundImage = `url("${artOf(PARTS[id].slot, id)}")`;
  return i;
};
export const listed = (ids) => ids.map(nameOfPart).join(" and ");
const COLOR = ["#7dffb0", "#ffc029", "#ff5a6e"];
export class WarPage {
  // `o` gives: save, names, faces, colors, tint(finish), who(), pick(i),
  // start(offer, stake), workshop(tab) and close().
  constructor(root, o) {
    this.root = root;
    this.o = o;
  }
  open() {
    this.at = 0;
    this.stake = [];
    this.note = this.o.save.wars.left.length
      ? "You left the last duel, and lost " + listed(this.o.save.wars.left)
      : "";
    this.draw();
    this.root.querySelector(".dare.sel").focus({ preventScroll: true });
  }
  redraw(find) {
    this.draw();
    this.root.querySelector(find)?.focus({ preventScroll: true });
  }
  draw() {
    const { save } = this.o,
      top = this.root.querySelector(".body")?.scrollTop || 0,
      body = el("div", "body");
    this.dares = offers(save, this.o.who());
    body.append(this.table(), this.mine());
    this.root.replaceChildren(this.head(), body, this.foot());
    body.scrollTop = top;
  }
  head() {
    const { save, faces, names, colors } = this.o,
      head = el("header"),
      who = el("div", "who"),
      back = el("button", "back", "Back");
    faces.forEach((src, i) => {
      const b = el("button", "face" + (i === this.o.who() ? " on" : "")),
        img = el("img");
      b.style.setProperty("--c", colors[i]);
      b.setAttribute("aria-label", names[i]);
      b.setAttribute("aria-pressed", i === this.o.who());
      img.src = src;
      img.alt = "";
      b.append(img);
      b.onclick = () => {
        this.o.pick(i);
        this.redraw(".face.on");
      };
      who.append(b);
    });
    back.onclick = () => this.o.close();
    head.append(
      el("b", "title", "Coil Duels"),
      el(
        "span",
        "sum",
        save.wars.won + " won　 /　 " + save.wars.lost + " lost",
      ),
      who,
      back,
    );
    return head;
  }
  table() {
    const box = el("div", "dares");
    this.dares.forEach((d, i) => {
      const { rival: r, part } = d,
        body = r.bodies.find((b) => b !== this.o.who()),
        b = el("button", "dare" + (i === this.at ? " sel" : "")),
        img = el("img"),
        who = el("div", "rival"),
        name = el("div"),
        on = el("div", "on"),
        bet = el("div", "bet"),
        what = el("div");
      b.style.setProperty("--c", COLOR[i]);
      b.setAttribute("aria-pressed", i === this.at);
      img.src = this.o.faces[body];
      img.alt = "";
      img.style.filter = this.o.tint(r.look.finish) || "";
      name.append(
        el("em", "", d.level),
        el("b", "", r.name),
        el("small", "", r.crew + " · " + arenaOf(d)),
      );
      who.append(img, name);
      on.append(el("small", "", "Coils fitted with"));
      for (const id of Object.values(r.fit)) {
        const pic = partPic(id);
        pic.title = nameOfPart(id);
        on.append(pic);
      }
      what.append(
        el("small", "", PARTS[part].worth > 1 ? "Bets a rare part" : "Bets"),
        el("b", "", nameOfPart(part)),
        chips(PARTS[part].mod),
      );
      bet.append(partPic(part), what);
      b.append(who, el("p", "", "“" + r.say + "”"), on, bet);
      b.onclick = () => {
        this.at = i;
        this.note = "";
        this.redraw(".dare.sel");
      };
      box.append(b);
    });
    return box;
  }
  mine() {
    const { save, names } = this.o,
      box = el("section"),
      row = el("div", "stakes"),
      ids = Object.keys(PARTS).filter((id) => save.parts[id]);
    box.append(el("h3", "", "Your bet"));
    for (const id of ids) {
      const free = spare(save, id),
        n = this.stake.filter((q) => q === id).length,
        on = save.avatars.findIndex((a) => a.fit[PARTS[id].slot] === id),
        b = el("button", "stake" + (n ? " on" : "")),
        text = el("div");
      b.dataset.part = id;
      b.setAttribute("aria-pressed", n > 0);
      b.disabled = !free;
      text.append(
        el("b", "", nameOfPart(id)),
        el(
          "small",
          "",
          n
            ? "On the table" + (n > 1 ? " ×" + n : "")
            : free
              ? (free > 1 ? free + " spare" : "Spare") +
                (PARTS[id].worth > 1 ? " · rare" : "")
              : "On " + names[on].split(" ")[0] + "'s Coils",
        ),
      );
      b.append(partPic(id), text);
      b.onclick = () => {
        this.note = "";
        if (n && (n >= free || this.stake.length >= WAR.stakes))
          this.stake = this.stake.filter((q) => q !== id);
        else if (this.stake.length >= WAR.stakes)
          this.note = WAR.stakes + " parts at most";
        else this.stake.push(id);
        this.redraw(`[data-part=${id}]`);
      };
      row.append(b);
    }
    if (!ids.some((id) => spare(save, id) > 0)) {
      const none = el("div", "none"),
        shop = el("button", "", "Shop"),
        bench = el("button", "", "Workshop");
      none.append(
        el(
          "span",
          "",
          ids.length
            ? "Every part you have is on somebody's Coils. Take one off, or buy one."
            : "You have no parts to bet. Buy one with volts from any match.",
        ),
        shop,
      );
      if (ids.length) none.append(bench);
      shop.onclick = () => this.o.workshop("shop");
      bench.onclick = () => this.o.workshop("workshop");
      row.append(none);
    }
    box.append(row);
    return box;
  }
  foot() {
    const { save } = this.o,
      d = this.dares[this.at],
      ok = canStake(save, d, this.stake),
      foot = el("footer"),
      text = el("div"),
      bench = el("button", "", "Workshop"),
      go = el("button", "go", "Skate for it　　 »");
    text.append(
      el(
        "b",
        "",
        this.note ||
          (ok
            ? listed(this.stake) + " against " + nameOfPart(d.part)
            : this.stake.length && worthOf(this.stake) < d.needs
              ? "Not enough for a rare part"
              : "Put a spare part on the table"),
      ),
      el(
        "span",
        "",
        ok
          ? "First to " +
              WAR.need +
              " rounds. Lose or leave, and " +
              (this.stake.length > 1 ? "they are" : "it is") +
              " gone."
          : d.needs > 1
            ? "A rare part asks for a rare one, or for two others"
            : "Winner takes both",
      ),
    );
    bench.onclick = () => this.o.workshop("workshop");
    go.disabled = !ok;
    go.onclick = () => this.o.start(d, this.stake);
    foot.append(text, bench, go);
    return foot;
  }
}
