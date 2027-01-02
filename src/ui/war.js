// The table of a Coil Duel: three dares, and what you put up for one.
import { plays } from "../progress/friends.js";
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
import { wardName } from "../progress/claims.js";
import { groundPage, groundDuel, groundText, emblemPage } from "./ground.js";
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
  // start(offer, stake), workshop(tab), keep() to store the save, and close().
  constructor(root, o) {
    this.root = root;
    this.o = o;
    this.tab = "parts";
    this.ground = "electric";
  }
  open(tab = this.tab) {
    const { wars, turf } = this.o.save;
    this.tab = tab;
    this.at = 0;
    this.stake = [];
    if (turf.call) this.ground = turf.call;
    this.note = wars.left.length
      ? "You left the last duel, and lost " + listed(wars.left)
      : turf.lost
        ? "You left, and lost " + wardName(turf.lost)
        : "";
    if (turf.lost && tab === "ground") turf.lost = "";
    this.draw();
    this.root
      .querySelector(
        { parts: ".dare.sel", ground: ".row.sel", emblem: ".pick.on" }[tab],
      )
      ?.focus({ preventScroll: true });
  }
  redraw(find) {
    this.draw();
    this.root.querySelector(find)?.focus({ preventScroll: true });
  }
  draw() {
    const { save } = this.o,
      at = (q) => this.root.querySelector(q)?.scrollTop || 0,
      top = at(".body"),
      low = at(".crews"),
      body = el("div", "body");
    this.dares = offers(save, this.o.who());
    if (this.tab === "ground") body.append(groundPage(this));
    else if (this.tab === "emblem") body.append(emblemPage(this));
    else body.append(this.table(), this.mine());
    this.root.replaceChildren(
      this.head(),
      body,
      ...(this.tab === "emblem"
        ? []
        : [this.tab === "ground" ? this.stand() : this.foot()]),
    );
    body.scrollTop = top;
    const list = body.querySelector(".crews");
    if (list) list.scrollTop = low;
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
      b.disabled = !plays(this.o.save, i);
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
    const nav = el("nav");
    for (const [id, name] of [
      ["parts", "Parts"],
      ["ground", "Districts"],
      ["emblem", "Emblem"],
    ]) {
      const b = el("button", "tab" + (this.tab === id ? " on" : ""), name);
      b.dataset.tab = id;
      if (id === "ground" && save.turf.call) b.classList.add("news");
      b.onclick = () => this.open(id);
      nav.append(b);
    }
    head.append(
      nav,
      el("span", "sum", save.wars.won + " : " + save.wars.lost),
      who,
      back,
    );
    return head;
  }
  // The foot of the districts.
  stand() {
    const { save } = this.o,
      d = groundDuel(save, this.o.who(), this.ground),
      q = groundText(save, this.o.who(), this.ground),
      foot = el("footer"),
      text = el("div"),
      go = el("button", "go", "Skate for it　　 »");
    if (q.face) {
      const img = el("img");
      img.src = q.face;
      img.alt = "";
      foot.append(img);
    }
    text.append(el("b", "", this.note || q.title), el("span", "", q.text));
    go.disabled = !d;
    go.onclick = () => this.o.start(d, []);
    foot.append(text, go);
    return foot;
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
