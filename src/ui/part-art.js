// Pictures of skate parts, drawn in code: each slot has a shape, each part its
// colour and a mark of its own.
import { PARTS, SLOTS } from "../progress/parts.js";
const DARK = "#0b1120",
  STEEL = "#8b98b5",
  PALE = "#fff1cf";
const wheel = (x, y, r, c, more = "") =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${DARK}" stroke-width="3"/>${more}<circle cx="${x}" cy="${y}" r="${r * 0.46}" fill="${DARK}"/><circle cx="${x}" cy="${y}" r="${r * 0.27}" fill="${STEEL}"/>`;
const ring = (n, r, len, c, w) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2,
      [x, y] = [Math.cos(t), Math.sin(t)];
    return `<path d="M${60 + x * r} ${40 + y * r}L${60 + x * (r + len)} ${40 + y * (r + len)}" stroke="${c}" stroke-width="${w}"/>`;
  }).join("");
const line = (d, c, w = 4) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const solid = (d, c) =>
  `<path d="${d}" fill="${c}" stroke="${DARK}" stroke-width="3" stroke-linejoin="round"/>`;
const SHAPE = {
  wheels: (c) => wheel(60, 40, 31, c),
  frame: (c) =>
    [26, 49, 72, 95].map((x) => wheel(x, 58, 11, STEEL)).join("") +
    solid("M14 24H106L100 44H88L84 56H37L33 44H20Z", c),
  motor: (c) =>
    solid("M24 24H78V58H24Z", c) +
    solid("M78 30L102 20V62L78 52Z", STEEL) +
    line("M36 24V58M48 24V58M60 24V58", DARK, 3),
  boots: (c) =>
    solid("M40 8H68L70 38Q92 42 98 56V62H34Q38 34 40 8Z", c) +
    solid("M32 62H100V70H32Z", STEEL) +
    line("M48 20H64M49 30H66", DARK, 4),
};
const MARK = {
  slicks: line("M42 24Q50 15 62 14", "#ffffff", 5),
  climbers: ring(14, 25, 11, DARK, 5),
  tarmac: ring(9, 17, 13, DARK, 7) + ring(18, 27, 4, PALE, 2),
  feather: line("M28 34H92M40 34L48 27M54 34L62 27M68 34L76 27", DARK, 3),
  girder: line("M26 28L42 42L58 28L74 42L92 28", DARK, 5),
  tramline: line("M16 34H104", PALE, 4) + line("M24 41H96", DARK, 3),
  jets: solid("M102 26L118 41L102 56L108 41Z", "#ffd257"),
  coolers: line("M42 30V52M32 35L52 47M52 35L32 47", "#ffffff", 4),
  storm: solid("M56 18L34 44H48L42 64L68 36H53Z", "#ffe45a"),
  springs: line("M40 63L92 66L40 70L92 74", PALE, 4),
  hammers: solid("M26 58H106V74H92L88 68H44L40 74H26Z", "#5b6580"),
  cloudstep:
    line("M20 74Q30 66 42 74T66 74T90 74T108 72", "#9fe4ff", 4) +
    line("M72 24Q84 14 96 18M74 32Q86 26 98 30", "#9fe4ff", 4),
};
const made = {};
// `id` may be empty: the street part of that slot.
export function artOf(slot, id = "") {
  return (made[slot + id] ||=
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80">${SHAPE[slot](id ? PARTS[id].color : "#5b6580")}${MARK[id] || ""}</svg>`,
    ));
}
export const slots = Object.keys(SLOTS);
