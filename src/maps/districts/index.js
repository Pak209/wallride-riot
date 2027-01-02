// The new districts of Kagari, from 146 to 350 metres round the old wards. Each has
// a file of its own here with nothing but its layout, no DOM and no Three.js:
//
//   id, name   the name is what one is told on coming in
//   at         [x0, x1, z0, z1]: everything of the district stays inside
//   ground     its colour on the map
//   buildings  [x0, x1, z0, z1, top, style, front, shop], as in ../town.js. All can
//              be climbed: 18 m at most, with 4 m or more free before a wall
//   towers     the same, higher than that. Nobody has to get up there, so nothing
//              one needs may be on them unless there is another way up
//   places     doors and machines, as PLACES in ../town.js
//   capsules   [x, z, grade, y]. Saves go by their number: once shipped, a new
//              one goes at the very end of the whole list
//   walks      [x0, x1, z0, z1, people]: pavements, free of anything solid
//   build      ({ block, wedge, rail, pad }): all else one can touch
//
// The avenues (|x| or |z| below 9) go on through the four districts on the axes
// and stay free, as does the lane from 346 to 350 along the outer wall.
import glassmile from "./glassmile.js";
import kabuki from "./kabuki.js";
import heights from "./heights.js";
import arcadia from "./arcadia.js";
import campus from "./campus.js";
import harborside from "./harborside.js";
import foundry from "./foundry.js";
import undercity from "./undercity.js";
export const DISTRICTS = [
  glassmile,
  kabuki,
  heights,
  arcadia,
  campus,
  harborside,
  foundry,
  undercity,
];
