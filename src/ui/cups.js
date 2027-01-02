// The cup hall: which cups there are and how far one has come in the one that is
// on, and the crew that goes along. Rules are in src/progress/cups.js and
// crossover.js; this only shows them and passes on what is pressed.
import { portrait } from "./portraits.js";
import css from "./cups.css";
import {
  CUPS,
  SOLO,
  CREW,
  ROUNDS,
  soloRank,
  crewRank,
  badge,
  shut,
  why,
  draw,
  nextMatch,
  mates,
  canPlay,
  cupOf,
} from "../progress/cups.js";
import {
  FAVOURS,
  member,
  keyOf,
  standing,
  fit,
} from "../progress/crossover.js";
import { plays } from "../progress/friends.js";
import { CREW_LIST } from "../story/crews.js";
import { ROLES } from "../story/team.js";
const el = (tag, cls = "", text = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const volts = (n) => n.toLocaleString("en-US") + " volts";
const vs = (size) => size + " v " + size;
// Somebody to spar with before one has a recruit. They are only lent.
export const LENT = [keyOf("shrine", 0), keyOf("shrine", 1)];
const STATE = {
  new: ["Beat them in the street", ""],
  ready: ["Ask them over", "ask"],
  ask: ["You are on their favour", "on"],
  bench: ["Take them along", "ask"],
  mine: ["In your crew", "mine"],
  called: ["Their old crew is calling", "call"],
  gone: ["Went back. Beat them again", "gone"],
};
export class CupPage {
  // `o` gives: save, faces, names, who(), arenaName(id), enter(id), quit(),
  // play(with), spar(size, with), ask(key), join(key), bench(key), settle() and
  // close().
  constructor(root, o) {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);
    this.root = root;
    this.o = o;
    this.tab = "cups";
    this.at = "";
    this.with = []; // who goes along, if there is a choice
    this.sure = false;
  }
  open(tab = this.tab) {
    this.tab = tab;
    this.sure = false;
    if (this.o.save.cups.now) this.at = this.o.save.cups.now.id;
    this.at ||=
      CUPS.find((c) => !shut(this.o.save, c) && !badge(this.o.save, c.id))
        ?.id || "corner";
    this.draw();
    this.root.querySelector(".sel, .tab.on")?.focus({ preventScroll: true });
  }
  redraw(find) {
    this.draw();
    if (find) this.root.querySelector(find)?.focus({ preventScroll: true });
  }
  draw() {
    const top = this.root.querySelector(".body")?.scrollTop || 0,
      body = el("div", "body");
    body.append(...(this.tab === "cups" ? this.cups() : this.crew()));
    this.root.replaceChildren(this.head(), body, this.foot());
    body.scrollTop = top;
  }
  head() {
    const { save } = this.o,
      head = el("header"),
      tabs = el("nav"),
      back = el("button", "back", "Back");
    for (const [id, name] of [
      ["cups", "Cups"],
      ["crew", "Your crew"],
    ]) {
      const b = el("button", "tab" + (this.tab === id ? " on" : ""), name);
      b.dataset.tab = id;
      b.setAttribute("aria-pressed", this.tab === id);
      if (id === "crew" && save.cross.call) b.classList.add("news");
      b.onclick = () => ((this.tab = id), this.redraw(".tab.on"));
      tabs.append(b);
    }
    const ranks = el("div", "ranks");
    for (const [what, name, n] of [
      ["Solo rank", SOLO[soloRank(save)], soloRank(save)],
      ["Crew rank", CREW[crewRank(save)], crewRank(save)],
    ]) {
      const r = el("span", "rank r" + n);
      r.append(el("small", "", what), el("b", "", name));
      ranks.append(r);
    }
    ranks.append(el("span", "purse", volts(save.volts)));
    back.onclick = () => this.o.close();
    head.append(tabs, ranks, back);
    return head;
  }
  // ------------------------------------------------------------------ cups
  cups() {
    const { save } = this.o,
      out = [];
    if (save.cups.now) out.push(this.bracket());
    for (const [name, solo] of [
      ["On your own", true],
      ["With your crew", false],
    ]) {
      const row = el("div", "cups");
      // Two of them lie next to the cups: the same fight with nothing at stake.
      if (!solo) for (const size of [2, 3]) row.append(this.sparCard(size));
      for (const c of CUPS.filter((q) => (q.size === 1) === solo))
        row.append(this.card(c));
      out.push(el("h3", "", name), row);
    }
    return out;
  }
  card(c) {
    const { save } = this.o,
      no = shut(save, c),
      has = badge(save, c.id),
      on = save.cups.now?.id === c.id,
      b = el(
        "button",
        "cup t" +
          (CUPS.filter((q) => (q.size === 1) === (c.size === 1)).indexOf(c) +
            1) +
          (no ? " shut" : "") +
          (this.at === c.id ? " sel" : ""),
      );
    b.dataset.cup = c.id;
    b.setAttribute("aria-pressed", this.at === c.id);
    b.append(
      el("em", "", on ? "On now" : has ? "Won" : vs(c.size)),
      el("b", "", c.name),
      el("span", "", no || (c.fee ? "Fee " + volts(c.fee) : "Free, one retry")),
      el("small", "", "Prize " + volts(c.prize)),
    );
    b.onclick = () => (
      (this.at = c.id),
      (this.sure = false),
      this.redraw(".cup.sel")
    );
    return b;
  }
  sparCard(size) {
    const id = "spar" + size,
      b = el("button", "cup spar" + (this.at === id ? " sel" : ""));
    b.dataset.cup = id;
    b.setAttribute("aria-pressed", this.at === id);
    b.append(
      el("em", "", vs(size)),
      el("b", "", "Sparring"),
      el("span", "", "Always open"),
      el("small", "", "No fee, no cup"),
    );
    b.onclick = () => (
      (this.at = id),
      (this.sure = false),
      this.redraw(".cup.sel")
    );
    return b;
  }
  // Eight, four, two and one.
  bracket() {
    const { save } = this.o,
      now = save.cups.now,
      box = el("div", "bracket"),
      all = draw(save);
    all.forEach((col, r) => {
      const c = el("div", "col");
      for (const e of col) {
        const out =
            e && r < now.round && !all[r + 1]?.some((q) => q?.name === e.name),
          i = el(
            "i",
            (e?.you ? "you" : "") + (out ? " out" : ""),
            e?.name || "",
          );
        if (e?.color) i.style.setProperty("--c", e.color);
        c.append(i);
      }
      box.append(c);
    });
    return box;
  }
  // Those who go along: the first ones, unless others were picked.
  along(size, from) {
    const picked = this.with.filter((k) => from.includes(k));
    return [...picked, ...from.filter((k) => !picked.includes(k))].slice(
      0,
      size - 1,
    );
  }
  foot() {
    const { save } = this.o,
      foot = el("footer"),
      text = el("div"),
      go = el("button", "go"),
      now = save.cups.now;
    const tell = (a, b) => text.append(el("b", "", a), el("span", "", b));
    foot.append(text);
    if (this.tab === "crew") {
      const key = save.cross.call,
        ask = save.cross.ask && member(save.cross.ask);
      if (key) {
        const m = member(key);
        tell(
          m.crew.name + " wants " + m.name + " back",
          "They sit out cups until you have settled it. Lose, and they go back.",
        );
        go.textContent = "Settle it　　 »";
        go.onclick = () => this.o.settle();
        foot.append(go);
      } else if (ask)
        tell(
          ask.name + ": " + FAVOURS[ask.kind].text,
          "Do that, and they come over. One favour at a time.",
        );
      else
        tell(
          save.cross.crew.length + " of 8 in your crew",
          "Beat somebody in the street, do them one favour, and they skate for you. One from each crew.",
        );
      return foot;
    }
    const spar = /^spar(\d)$/.exec(this.at);
    if (spar) {
      const size = +spar[1],
        own = fit(save),
        from = [...own, ...LENT.filter((k) => !own.includes(k))],
        team = this.along(size, from);
      tell(
        "You and " + team.map((k) => member(k).name).join(" and "),
        team
          .map((k) => member(k).role.name + ": " + member(k).role.call)
          .join(". "),
      );
      foot.append(this.picks(size, from, team));
      go.textContent = "Spar　　 »";
      go.onclick = () => this.o.spar(size, team);
      foot.append(go);
      return foot;
    }
    const c = cupOf(this.at);
    if (now?.id === c.id) {
      const m = nextMatch(save),
        from = mates(save),
        team = this.along(c.size, from),
        quit = el("button", "quit", this.sure ? "Really give up?" : "Give up");
      tell(
        ROUNDS[m.round] + " against " + m.foe.name,
        (c.size > 1 && canPlay(save)
          ? "With " + team.map((k) => member(k).name).join(" and ") + ". "
          : "") +
          this.o.arenaName(m.arena) +
          (m.need > 1 ? ", best of three" : "") +
          (c.retry && !now.tries ? ". You may lose once" : ""),
      );
      if (c.size > 1) foot.append(this.picks(c.size, from, team));
      quit.onclick = () => {
        if (!this.sure) return ((this.sure = true), this.redraw(".quit"));
        this.sure = false;
        this.o.quit();
        this.redraw();
      };
      go.disabled = !canPlay(save);
      go.textContent = go.disabled ? "Not enough recruits" : "Skate it　　 »";
      go.onclick = () => this.o.play(team);
      foot.append(quit, go);
      return foot;
    }
    const no = why(save, c);
    tell(
      c.name,
      c.text +
        (c.fee ? " Lose the final and the fee comes back." : "") +
        " Eight enter, three rounds.",
    );
    go.disabled = !!no;
    go.textContent =
      no || (c.fee ? "Enter for " + volts(c.fee) : "Enter　　 »");
    go.onclick = () => {
      this.o.enter(c.id);
      this.redraw(".go");
    };
    foot.append(go);
    return foot;
  }
  // Faces of those who could go along, if there are more than can.
  picks(size, from, team) {
    const box = el("div", "picks");
    if (from.length < size) return box;
    for (const k of from) {
      const m = member(k),
        b = el("button", "pick" + (team.includes(k) ? " on" : "")),
        img = el("img");
      img.src = portrait(m.name) || this.o.faces[m.body];
      img.alt = "";
      b.title = m.name + ", " + m.role.name;
      b.setAttribute("aria-label", b.title);
      b.setAttribute("aria-pressed", team.includes(k));
      b.style.setProperty("--c", m.crew.color);
      b.append(img);
      b.onclick = () => {
        // The one who was picked longest ago makes room.
        this.with = [...team.filter((q) => q !== k), k].slice(1 - size);
        this.redraw(".go");
      };
      box.append(b);
    }
    return box;
  }
  // ------------------------------------------------------------------ crew
  crew() {
    const { save } = this.o,
      box = el("div", "roster");
    if (save.first >= 0) box.append(this.friends(save));
    for (const k of CREW_LIST) {
      const row = el("section", "gang"),
        sign = el("div", "sign");
      row.style.setProperty("--c", k.color);
      sign.innerHTML = `<svg viewBox="0 0 100 100"><path fill-rule="evenodd" d="${k.mark}"/></svg>`;
      sign.append(el("b", "", k.name), el("small", "", "Tier " + k.tier));
      row.append(sign);
      k.gang.forEach((_, n) => row.append(this.skater(save, keyOf(k.id, n))));
      box.append(row);
    }
    return [box];
  }
  // The four one can be, above the eight crews.
  friends(save) {
    const row = el("section", "gang"),
      sign = el("div", "sign"),
      { faces, where } = this.o;
    row.style.setProperty("--c", "#ffc029");
    sign.append(el("b", "", "Friends"), el("small", "", "Help at the start"));
    row.append(sign);
    for (const i of [0, 1, 2, 3].filter((i) => i !== save.as)) {
      const m = member("own:" + i),
        met = plays(save, i),
        b = el("button", "skater" + (met ? " mine" : "")),
        t = el("div"),
        img = el("img");
      b.disabled = true;
      img.src = faces[i];
      img.alt = "";
      t.append(
        el("b", "", m.name),
        el("em", "", m.role.name),
        el("span", "", m.role.does),
        el("small", "", met ? "Comes along" : "Somewhere in " + where(i)),
      );
      b.append(img, t);
      row.append(b);
    }
    return row;
  }
  skater(save, key) {
    const m = member(key),
      st = standing(save, key),
      [text, cls] = STATE[st],
      b = el("button", "skater " + cls),
      img = el("img"),
      t = el("div");
    b.dataset.key = key;
    img.src = portrait(m.name) || this.o.faces[m.body];
    img.alt = "";
    t.append(
      el("b", "", m.name),
      el("em", "", ROLES[m.kind].name),
      el("span", "", ROLES[m.kind].does),
      el(
        "small",
        "",
        st === "ready" || st === "ask"
          ? "Favour: " + FAVOURS[m.kind].text
          : text,
      ),
    );
    b.append(img, t);
    b.title = "Call: " + m.role.call;
    const act = {
      ready: () => this.o.ask(key),
      bench: () => this.o.join(key),
      mine: () => this.o.bench(key),
    }[st];
    b.disabled = !act;
    if (act)
      b.onclick = () => {
        act();
        this.redraw(`[data-key="${key}"]`);
      };
    return b;
  }
}
