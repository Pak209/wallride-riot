// The two other pages of the Coil Duel table: the map of the districts with their
// duels, and the emblem that flies over those that are yours.
import { WARDS } from "../maps/town.js";
import { CREW_LIST } from "../story/crews.js";
import { CLAIM } from "../core/config.js";
import * as C from "../progress/claims.js";
import { callFor } from "../progress/save.js";
import { portrait } from "./portraits.js";
import { ownEmblem, emblem } from "./emblem.js";
import css from "./ground.css";
const sheet = document.createElement("style");
sheet.textContent = css;
document.head.append(sheet);

const el = (tag, cls = "", text = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const NS = "http://www.w3.org/2000/svg",
  svg = (tag, set = {}) => {
    const e = document.createElementNS(NS, tag);
    for (const k in set) e.setAttribute(k, set[k]);
    return e;
  };
const HALF = 360;
// North is up, and +x on the left, as on the map in town.
function wardShape(id) {
  const [x0, x1, z0, z1] = WARDS.find((w) => w.id === id).at,
    // The line is a strip too thin for a finger.
    fat = Math.max(0, 15 - (z1 - z0) / 2);
  return {
    x: HALF - x1,
    y: HALF - z1 - fat,
    w: x1 - x0,
    h: z1 - z0 + fat * 2,
  };
}
// `page`: the WarPage. Its `ground` is what is chosen: a ward, a relic or "zero".
export function groundPage(page) {
  const { save } = page.o,
    box = el("div", "ground"),
    plan = svg("svg", { viewBox: "0 0 720 720", role: "group" }),
    list = el("div", "crews"),
    choose = (id) => {
      page.ground = id;
      page.note = "";
      page.redraw(`.crews [data-ground="${id}"]`);
    };
  plan.append(svg("rect", { width: 720, height: 720, fill: "#1a2338" }));
  const mine = C.emblemOf(save);
  // Large ones first, so that those inside them lie on top.
  for (const id of [...C.HELD].sort(
    (a, b) => wardShape(b).w * wardShape(b).h - wardShape(a).w * wardShape(a).h,
  )) {
    const crew = CREW_LIST.find((k) => k.wards.includes(id)),
      state = C.wardState(save, id),
      own = state === "mine" || state === "called",
      q = wardShape(id),
      g = svg("g", { class: "w " + state }),
      size = Math.min(q.w, q.h) * 0.66,
      sign = svg("svg", {
        viewBox: "0 0 100 100",
        x: q.x + (q.w - size) / 2,
        y: q.y + (q.h - size) / 2,
        width: size,
        height: size,
      });
    g.style.setProperty("--k", own ? mine.ink : crew.color);
    if (page.ground === id) g.classList.add("sel");
    g.append(svg("rect", { x: q.x, y: q.y, width: q.w, height: q.h }));
    sign.append(
      svg("path", { d: own ? mine.mark : crew.mark, "fill-rule": "evenodd" }),
    );
    g.append(sign);
    g.onclick = () => choose(id);
    plan.append(g);
  }
  const row = (id, name, state, note) => {
    const b = el("button", "row " + state);
    b.dataset.ground = id;
    b.setAttribute("aria-pressed", page.ground === id);
    if (page.ground === id) b.classList.add("sel");
    b.append(el("b", "", name), el("small", "", note));
    b.onclick = () => choose(id);
    return b;
  };
  const NOTE = {
    mine: "Yours",
    called: "They want it back",
    open: "Take it",
    shut: "Not yet",
  };
  for (const crew of CREW_LIST) {
    const part = el("section"),
      head = el("h3"),
      r = C.RELICS.find((q) => q.crew === crew.id);
    part.style.setProperty("--k", crew.color);
    head.append(emblem(crew), crew.name);
    part.append(head);
    for (const id of crew.wards) {
      const state = C.wardState(save, id);
      part.append(row(id, C.wardName(id), state, NOTE[state]));
    }
    if (r) {
      const state = C.relicState(save, r.id);
      part.append(
        row(
          r.id,
          r.name,
          "relic " + (state === "mine" || state === "open" ? state : "shut"),
          {
            mine: "Yours",
            open: crew.boss + " has it",
            boss: "Beat " + crew.boss + " first",
            wards: "Take all their wards",
          }[state],
        ),
      );
    }
    list.append(part);
  }
  const last = el("section", "last"),
    state = C.zeroState(save);
  last.append(
    el("h3", "", "Pair Zero"),
    row(
      "zero",
      "The first Coils",
      "relic " + state,
      {
        mine: "Yours",
        open: "Dez is waiting",
        shut: save.turf.relics.length + " of 4 relics",
      }[state],
    ),
  );
  list.append(last);
  box.append(plan, list);
  return box;
}
// The duel for what is chosen, or null.
export const groundDuel = (save, who, id) =>
  id === "zero"
    ? C.zeroDuel(save, who)
    : C.RELICS.some((r) => r.id === id)
      ? C.relicDuel(save, who, id)
      : C.wardDuel(save, who, id);
// What the foot of the page says about it: { title, text, go, face }.
export function groundText(save, who, id) {
  const d = groundDuel(save, who, id),
    r = C.RELICS.find((q) => q.id === id),
    crew = CREW_LIST.find((k) => k.wards.includes(id) || k.id === r?.crew),
    face = d && portrait(d.rival.name);
  if (id === "zero")
    return {
      face,
      title: d
        ? "Dez, in Pair Zero"
        : save.turf.zero
          ? "Pair Zero is yours"
          : "Pair Zero",
      text: d
        ? "The last duel. Lose, and you may come back"
        : save.turf.zero
          ? "Gold Coils, a gold frame and a title"
          : "Dez built it before the other eight. Four bosses keep a piece each",
    };
  if (r)
    return {
      face,
      title: r.name + (d ? ": " + d.rival.name + ", " + d.level : ""),
      text: d
        ? "Win a piece of Pair Zero, and a frame for your emblem"
        : save.turf.relics.includes(id)
          ? r.after
          : "For whoever has beaten " +
            crew.boss +
            " in the story and holds all wards of " +
            crew.name,
    };
  const state = C.wardState(save, id),
    name = C.wardName(id);
  if (state === "mine")
    return { title: name, text: "Your emblem hangs here. All quiet" };
  if (state === "shut") {
    const [n, of] = callFor(save, crew.id).wins;
    return {
      title: name,
      text:
        crew.name +
        " does not let you in yet. Find their hideout, or win matches" +
        (n < of ? ": " + n + " of " + of : ""),
    };
  }
  return {
    face,
    title: name + ": " + d.rival.name + ", " + d.level,
    text:
      state === "called"
        ? "Win and it stays yours, +" +
          CLAIM.keep +
          " volts. Lose or leave, and it is theirs again"
        : "Win and your emblem hangs there, +" +
          CLAIM.take * crew.tier +
          " volts. Losing costs nothing",
  };
}
export function emblemPage(page) {
  const { save } = page.o,
    t = save.turf,
    box = el("div", "maker"),
    big = el("div", "big"),
    picks = el("div", "picks"),
    now = C.emblemOf(save);
  big.append(
    ownEmblem(now),
    el("small", "", "On " + t.mine.length + " of " + C.HELD.length + " wards"),
  );
  const row = (title, all, key, look, locked) => {
    const line = el("div", "line");
    for (const id in all) {
      const b = el("button", "pick" + (t[key] === id ? " on" : "")),
        shut = locked?.(id);
      b.dataset.pick = key + ":" + id;
      b.setAttribute("aria-label", all[id].name || id);
      b.setAttribute("aria-pressed", t[key] === id);
      b.disabled = !!shut;
      if (shut) b.title = shut;
      b.append(look(id));
      b.onclick = () => {
        t[key] = id;
        page.o.keep();
        page.redraw(`[data-pick="${key}:${id}"]`);
      };
      line.append(b);
    }
    picks.append(el("h3", "", title), line);
  };
  row("Sign", C.MARKS, "mark", (id) =>
    ownEmblem({ mark: C.MARKS[id].path, ink: now.ink, frame: "" }),
  );
  row("Colour", C.INKS, "ink", (id) => {
    const i = el("i", "ink");
    i.style.background = C.INKS[id];
    return i;
  });
  row(
    "Frame, one from each relic",
    C.FRAMES,
    "frame",
    (id) =>
      ownEmblem({
        mark: now.mark,
        ink: now.ink,
        frame: C.FRAMES[id].path,
        rim: C.FRAMES[id].color,
      }),
    (id) => (C.hasFrame(t, id) ? "" : "Comes with its relic"),
  );
  box.append(big, picks);
  return box;
}
