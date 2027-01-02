// The settings: how it plays, which button does what, and the save on its way to
// another device. What can be changed and what it means is in src/core/binds.js
// and src/progress/transfer.js; this shows it and passes on what is pressed.
import css from "./settings.css";
import { TOUCH } from "../core/config.js";
import {
  actsOf,
  bind,
  boundTo,
  keyWord,
  newBinds,
  padWord,
  PLACES,
  trade,
} from "../core/binds.js";
import { packSave, unpackSave } from "../progress/transfer.js";
import { sign } from "./touch.js";

const el = (tag, cls = "", text = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const WHAT = {
  light: "Light blow",
  heavy: "Heavy blow",
  jump: "Jump",
  boost: "Boost",
  dodge: "Dodge",
  guard: "Guard",
  parry: "Parry",
  gear: "Use weapon",
  special: "Special",
  spin: "Shockwave",
  lock: "Lock on",
  auto: "Auto-skate",
  swap: "Swap with the ground",
  trick: "Trick in the air",
  drop: "Drop weapon",
  call: "Call a mate",
  weapon: "Next weapon",
  item: "Power-up",
  up: "Skate ahead",
  left: "Skate left",
  down: "Skate back",
  right: "Skate right",
};
const GLASS = {
  attack: "Attack",
  jump: "Jump",
  dash: "Dash",
  guard: "Guard",
  special: "Special",
  gear: "Weapon",
  lock: "Lock",
};
const TABS = { play: "Game", buttons: "Buttons", save: "Move your save" };
export class Settings {
  // `binds`: as in binds.js, changed in place. `changed()` after each change.
  // `held()`: "touch", or whether a controller is in the player's hands. `save`,
  // `calm()`: nothing is going on that leaving would lose. `put(save)`: that save
  // takes this one's place; `undo`: brings back the one before, if there is one.
  constructor(root, o) {
    this.root = root;
    this.o = o;
    this.tab = "play";
    this.picked = null; // a button on the glass that waits for its new place
    this.waiting = null; // { kind, act } that waits for a key or a button
    document.head.append(el("style", "", css));
    this.feel = root.querySelector("#feel");
    this.head = el("header");
    this.body = el("div", "body");
    root.append(this.head, this.body);
    // Before the game sees it, whatever is pressed next is the new key.
    addEventListener(
      "keydown",
      (e) => {
        if (root.hidden) return;
        if (!this.waiting) {
          // An open list closes first, by itself.
          if (e.code === "Escape" && !document.querySelector(".droplist"))
            (e.stopPropagation(), this.o.close());
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        if (e.code === "Escape") this.waiting = null;
        else if (this.waiting.kind !== "keys") return;
        else this.take(e.code);
        this.draw();
      },
      true,
    );
  }
  open(tab = "play") {
    this.tab = tab;
    this.waiting = this.picked = this.found = null;
    this.draw();
  }
  take(code) {
    const { kind, act } = this.waiting;
    this.note = bind(this.o.binds, kind, act, code)
      ? ""
      : (kind === "pad" ? padWord(code) : keyWord(code)) +
        " belongs to the menus.";
    this.waiting = null;
    this.o.changed();
  }
  // Once a picture: a controller has no events of its own.
  tick() {
    const w = this.waiting;
    if (this.root.hidden || w?.kind !== "pad") return;
    const g = [...(navigator.getGamepads?.() || [])].find(
      (q) => q?.connected && q.mapping === "standard",
    );
    if (!g) return;
    const on = g.buttons.findIndex((b) => b.pressed || b.value > 0.5);
    // The button that chose this has to come up first.
    if (on < 0) w.ready = true;
    else if (w.ready) (this.take(on), this.draw());
  }
  draw() {
    const nav = el("nav");
    for (const k in TABS) {
      const b = el("button", "tab" + (k === this.tab ? " on" : ""), TABS[k]);
      b.dataset.tab = k;
      b.onclick = () => this.open(k);
      nav.append(b);
    }
    const back = el("button", "back", "Back");
    back.onclick = () => this.o.close();
    this.head.replaceChildren(nav, back);
    this.feel.hidden = this.tab !== "play";
    const at = this.body.scrollTop;
    this.body.replaceChildren(
      ...(this.tab === "play"
        ? [this.feel]
        : this.tab === "buttons"
          ? this.buttons()
          : this.moving()),
    );
    this.body.scrollTop = at;
  }
  // --------------------------------------------------------------- buttons
  buttons() {
    const { binds, held } = this.o,
      hand = held(),
      again = el("button", "again", "As they were");
    again.onclick = () => {
      Object.assign(binds, newBinds());
      this.waiting = this.picked = null;
      this.o.changed();
      this.draw();
    };
    if (hand === "touch") return [this.glass(), again];
    const kind = hand ? "pad" : "keys",
      list = el("div", "binds");
    for (const act of actsOf(kind)) {
      const row = el("button", "bind"),
        now = this.waiting?.act === act && this.waiting.kind === kind;
      row.dataset.act = act;
      row.append(
        el("span", "", WHAT[act]),
        el(
          "kbd",
          now ? "now" : binds[kind][act] !== undefined ? "own" : "",
          now
            ? "Press one"
            : (kind === "pad" ? padWord : keyWord)(boundTo(binds, kind, act)),
        ),
      );
      row.onclick = () => {
        this.waiting = now ? null : { kind, act };
        this.note = "";
        this.draw();
      };
      list.append(row);
    }
    return [
      el(
        "p",
        "",
        this.note ||
          (kind === "pad"
            ? "Choose one, then press its new button. Two that clash trade places."
            : "Choose one, then press its new key. Two that clash trade places. The mouse always hits."),
      ),
      list,
      again,
    ];
  }
  // The thumb's corner of the screen, in small, with its real places.
  glass() {
    const box = el("div", "glass"),
      board = el("div", "board"),
      { binds, left } = this.o,
      wide = 290,
      high = 262;
    box.append(
      el(
        "p",
        "",
        this.picked
          ? GLASS[this.picked] + " goes to: tap the place"
          : "Tap two buttons and they trade places.",
      ),
      board,
    );
    for (const id of PLACES) {
      const [x, y, size] = TOUCH.buttons[binds.glass[id] || id],
        b = el("button", id === this.picked ? "on" : ""),
        side = left() ? "left" : "right";
      b.dataset.b = id;
      if (id !== "gear") b.innerHTML = sign(id); // that one shows the weapon
      b.append(el("span", "", GLASS[id]));
      Object.assign(b.style, {
        [side]: ((x - size / 2) / wide) * 100 + "%",
        bottom: ((y - size / 2) / high) * 100 + "%",
        width: (size / wide) * 100 + "%",
        height: (size / high) * 100 + "%",
      });
      b.onclick = () => {
        if (this.picked && this.picked !== id) {
          trade(binds, this.picked, id);
          this.picked = null;
          this.o.changed();
        } else this.picked = this.picked ? null : id;
        this.draw();
      };
      board.append(b);
    }
    return box;
  }
  // ------------------------------------------------------------------ save
  moving() {
    const { o } = this;
    if (!o.calm())
      return [
        el(
          "p",
          "",
          "Go back to town first: a save on the move must not leave a match behind.",
        ),
      ];
    const out = el("section"),
      into = el("section"),
      get = el("button", "go", "Copy this save"),
      code = el("textarea"),
      box = el("textarea"),
      look = el("button", "", "Look at it");
    code.readOnly = true;
    code.rows = box.rows = 2;
    code.hidden = true;
    code.onfocus = () => code.select();
    for (const t of [code, box]) t.spellcheck = false;
    box.setAttribute("aria-label", "A save from another device");
    box.placeholder = "Paste here";
    get.onclick = async () => {
      code.hidden = false;
      code.value = await packSave(o.save);
      try {
        await navigator.clipboard.writeText(code.value);
      } catch {
        code.focus();
        code.setSelectionRange(0, code.value.length);
        document.execCommand?.("copy"); // pages opened from disk
      }
      get.textContent = "Copied";
    };
    out.append(
      el("h3", "", "From here"),
      el(
        "p",
        "",
        "Copies everything you have as a line of text. Send it to your other device, by mail or chat, and paste it there.",
      ),
      get,
      code,
    );
    into.append(
      el("h3", "", "To here"),
      el("p", "", "Paste the line from your other device."),
      box,
      look,
    );
    look.onclick = async () => {
      const s = await unpackSave(box.value);
      this.found = s;
      into.querySelector(".found")?.remove();
      const q = el("div", "found");
      if (!s)
        q.append(
          el(
            "p",
            "bad",
            "This is no whole save. Copy the line again, all of it.",
          ),
        );
      else {
        const yes = el("button", "go", "Use it here");
        yes.onclick = () => o.put(s);
        q.append(
          el("p", "", "Found: " + o.about(s)),
          el("p", "", "Here now: " + o.about(o.save) + ". It is put aside."),
          yes,
        );
      }
      into.append(q);
      q.scrollIntoView({ block: "nearest" });
    };
    const all = [out, into];
    if (o.before()) {
      const back = el("section"),
        b = el("button", "undo", "Bring it back");
      b.onclick = () => o.put(o.before());
      back.append(
        el("h3", "", "The save before"),
        el("p", "", o.about(o.before()) + ". The two trade places."),
        b,
      );
      all.push(back);
    }
    return all;
  }
}
