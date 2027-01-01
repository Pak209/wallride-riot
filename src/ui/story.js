// The story map: the crews, their chapters and the move each is master of.
import { CHAPTERS, starText, isBoss } from "../story/chapters.js";
import { CREW_LIST } from "../story/crews.js";
import { emblem } from "./emblem.js";
import { MAPS } from "../maps/index.js";
import * as Save from "../progress/save.js";
import { COSMETICS } from "../progress/catalog.js";
import { nameOf } from "../items/bag.js";
import { movesOf, prizeOf } from "../progress/moves.js";
const el = (tag, cls = "", text = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
export function stars(bits) {
  const box = el("span", "stars");
  box.setAttribute("aria-label", Save.count(bits) + " of 3 stars");
  for (const k of [1, 2, 4]) box.append(el("s", bits & k ? "on" : ""));
  return box;
}
export const giftText = (g) =>
  [
    g.volts + " volts",
    g.weapon && nameOf(g.weapon),
    g.cosmetic &&
      (([kind, id]) =>
        COSMETICS[kind][id].name +
        { trail: " trail", aura: " aura", finish: " finish" }[kind])(
        g.cosmetic.split(":"),
      ),
  ]
    .filter(Boolean)
    .join(" + ");
export class StoryPage {
  constructor(root, o) {
    this.root = root;
    this.o = o;
  }
  open(at = Save.nextChapter(this.o.save)) {
    this.at = at;
    this.draw();
    const sel = this.root.querySelector(".sel");
    sel.focus({ preventScroll: true });
    sel.scrollIntoView({ block: "center" });
  }
  draw() {
    const { save, faces, names, colors } = this.o,
      head = el("header"),
      who = el("div", "who"),
      back = el("button", "back", "Back"),
      body = el("div", "crews"),
      foot = el("footer");
    head.append(
      el("b", "title", "Story"),
      el(
        "span",
        "sum",
        Save.allStars(save) + " of " + CHAPTERS.length * 3 + " stars",
      ),
    );
    faces.forEach((src, i) => {
      const b = el("button", "face" + (i === this.o.who() ? " on" : ""));
      b.style.setProperty("--c", colors[i]);
      b.setAttribute("aria-label", names[i]);
      b.setAttribute("aria-pressed", i === this.o.who());
      const img = el("img");
      img.src = src;
      img.alt = "";
      b.append(img);
      b.onclick = () => {
        this.o.pick(i);
        this.draw();
        this.root.querySelectorAll(".face")[i].focus();
      };
      who.append(b);
    });
    back.onclick = () => this.o.close();
    const how = el("button", "how", "Intro");
    how.onclick = () => this.o.intro();
    head.append(how, who, back);
    for (const crew of CREW_LIST) {
      const { id } = crew;
      const col = el("section");
      col.style.setProperty("--c", crew.color);
      col.append(
        emblem(crew),
        el("h3", "", crew.name),
        el("small", "", MAPS.find((m) => m.id === id).name),
      );
      const move = CHAPTERS.filter((c) => c.arena === id)
        .map(prizeOf)
        .find(Boolean);
      if (move) {
        const won = movesOf(save)[move.id];
        col.append(
          el(
            "span",
            "move" + (won ? " on" : ""),
            (won ? "Won: " : "To win: ") + move.name,
          ),
        );
      }
      CHAPTERS.forEach((c, i) => {
        if (c.arena !== id) return;
        const open = Save.isOpenChapter(save, i),
          boss = isBoss(c),
          b = el(
            "button",
            "chapter" +
              (boss ? " boss" : "") +
              (open ? "" : " locked") +
              (i === this.at ? " sel" : ""),
          );
        b.append(
          el("em", "", String(i + 1)),
          el("b", "", open ? c.name : boss ? "Boss" : "Locked"),
          stars(save.story[c.id] || 0),
        );
        b.setAttribute("aria-pressed", i === this.at);
        b.onclick = () => {
          this.at = i;
          this.draw();
          this.root.querySelector(".sel").focus();
        };
        b.ondblclick = () => open && this.o.start(i);
        col.append(b);
      });
      body.append(col);
    }
    const c = CHAPTERS[this.at],
      open = Save.isOpenChapter(save, this.at),
      bits = save.story[c.id] || 0,
      info = el("div"),
      list = el("ul"),
      go = el("button", "go", open ? "Start" : "Locked");
    starText(c).forEach((t, k) => {
      const li = el("li", bits & (1 << k) ? "on" : "");
      li.append(el("s"), t);
      list.append(li);
    });
    info.append(
      el("b", "", open ? c.name : "Finish the chapter before this one"),
      el("span", "", open ? c.task : ""),
      el(
        "em",
        "",
        !open
          ? ""
          : bits & 1
            ? "Gift collected"
            : "First time: " + giftText(c.gift),
      ),
    );
    go.disabled = !open;
    go.onclick = () => this.o.start(this.at);
    foot.append(info);
    if (open) foot.append(list);
    foot.append(go);
    this.root.replaceChildren(head, body, foot);
  }
}
