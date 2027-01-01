// What a conversation can show above its words: a crew with its sign, or the
// skates when they are first seen.
import { artOf } from "./part-art.js";
import { MAPS } from "../maps/index.js";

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
// `move`: what there is to win from them, if anything.
export function crewCard(crew, move) {
  const card = el("div", "crewcard"),
    what = el("div"),
    facts = el("dl");
  card.style.setProperty("--k", crew.color);
  for (const [k, v] of [
    ["Ground", MAPS.find((m) => m.id === crew.id).name],
    ["Boss", crew.boss],
    move && ["Their move", move.name],
  ].filter(Boolean))
    facts.append(el("dt", "", k), el("dd", "", v));
  what.append(el("strong", "", crew.name), el("q", "", crew.creed), facts);
  card.append(emblem(crew), what);
  return card;
}
export function coilsCard() {
  const card = el("div", "coilscard"),
    row = el("div");
  for (const [slot, name] of [
    ["boots", "Boots"],
    ["frame", "Frame"],
    ["wheels", "Wheels"],
    ["motor", "Rocket"],
  ]) {
    const box = el("figure"),
      img = el("img");
    img.src = artOf(slot, slot === "motor" ? "jets" : "");
    img.alt = "";
    box.append(img, el("figcaption", "", name));
    row.append(box);
  }
  card.append(el("strong", "", "Kick Coils"), row);
  return card;
}
