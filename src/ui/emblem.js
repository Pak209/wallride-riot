// What a conversation can show above its words: a crew with its sign, or the
// skates when they are first seen.
import kc01 from "../../items/parts/kc-01.webp";
import { MAPS } from "../maps/index.js";
import { COSMETICS } from "../progress/catalog.js";
import { portrait } from "./portraits.js";

const el = (tag, cls = "", text = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
export function emblem(crew) {
  const NS = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(NS, "svg"),
    path = document.createElementNS(NS, "path");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("class", "emblem");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", crew.mark);
  path.setAttribute("fill-rule", "evenodd");
  path.setAttribute("fill", "currentColor");
  svg.append(path);
  return svg;
}
// The player's own, as `emblemOf` in claims.js gives it.
export function ownEmblem({ mark, ink, frame, rim }) {
  const NS = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(NS, "svg"),
    add = (d, fill, how) => {
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", d);
      path.setAttribute("fill", fill);
      path.setAttribute("fill-rule", "evenodd");
      if (how) path.setAttribute("transform", how);
      svg.append(path);
    };
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("class", "own");
  svg.setAttribute("aria-hidden", "true");
  if (frame) add(frame, rim);
  add(mark, ink, frame ? INSIDE : "");
  return svg;
}
// How much smaller a sign is with a frame round it.
const INSIDE = "translate(21 21) scale(.58)";
// `move`: what there is to win from them, if anything.
// `call`: what the boss still asks for, as lines { text, done }.
export function crewCard(crew, move, call = null) {
  const card = el("div", "crewcard"),
    what = el("div"),
    facts = el("dl");
  card.style.setProperty("--k", crew.color);
  for (const [k, v] of [
    ["Ground", MAPS.find((m) => m.id === crew.id).name],
    ["Boss", crew.boss],
    move && ["Their mod", COSMETICS.mod[move.mod].name],
    move && ["Their move", move.name],
  ].filter(Boolean))
    facts.append(el("dt", "", k), el("dd", "", v));
  what.append(el("strong", "", crew.name), el("q", "", crew.creed), facts);
  if (call) {
    const list = el("ul");
    for (const { text, done } of call)
      list.append(el("li", done ? "on" : "", text));
    what.append(list);
  }
  const boss = el("img", "bossface");
  boss.src = portrait(crew.boss);
  boss.alt = "";
  card.append(emblem(crew), what, boss);
  return card;
}
export function coilsCard() {
  const card = el("div", "coilscard"),
    img = el("img");
  img.src = kc01;
  img.alt = "";
  card.append(el("strong", "", "Kick Coils"), img, el("span", "", "KC-01"));
  return card;
}
