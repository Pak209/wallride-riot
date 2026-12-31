// Every arena. A map is plain data plus a `build` that places solids, ramps,
// rails and pads. It is 136 m square with curved banks unless it says otherwise:
// `limit` metres from the middle to the wall, `bank` the height of the banks,
// `ceiling` the height of a roof over it all. Each has seven tags, two of them on
// walls that face east and west.
import district from "./district.js";
import drain from "./drain.js";
import shrine from "./shrine.js";
import harbor from "./harbor.js";
import dome from "./dome.js";
import parking from "./parking.js";
import playhouse from "./playhouse.js";
import metro from "./metro.js";
import town from "./town.js";
// The first four lie under the open sky, the others inside a building in town.
export const MAPS = [
  district,
  drain,
  shrine,
  harbor,
  dome,
  parking,
  playhouse,
  metro,
];
// Where the story is walked into. Loaded like an arena, but no match is held there.
export const TOWN = town;
