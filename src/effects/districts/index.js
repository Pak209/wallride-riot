// The look of the new districts, one file each, by the id of its layout:
//
//   kinds   the kinds of its own boxes and wedges that `dress` draws
//   ground  (pen): paints its ground in metres: rect(color, x0, x1, z0, z1),
//           line(color, width, x0, z0, x1, z1, dash), disc(color, x, z, r),
//           ring(color, x, z, r, width), word(text, x, z, size, color, yaw).
//           What comes later lies on top. See ../ground.js
//   dress   (kit, parts, mine): draws the rest. `kit` and `parts` are what
//           ../wards.js gets, `mine` is { layout, boxes, wedges, rails } of this
//           district. May give back a function (clock, eye) for what moves
//
// Houses and towers are drawn by ../town.js from their rows in the layout.
import glassmile from "./glassmile.js";
import kabuki from "./kabuki.js";
import heights from "./heights.js";
import arcadia from "./arcadia.js";
import campus from "./campus.js";
import harborside from "./harborside.js";
import foundry from "./foundry.js";
import undercity from "./undercity.js";
export const LOOKS = {
  glassmile,
  kabuki,
  heights,
  arcadia,
  campus,
  harborside,
  foundry,
  undercity,
};
