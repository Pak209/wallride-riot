// Every arena. A map is plain data plus a `build` that places solids, ramps,
// rails and pads. All share the same footprint (136 m square with curved banks)
// and have seven tags, two of them on walls that face east and west.
import district from "./district.js";
import drain from "./drain.js";
import shrine from "./shrine.js";
import harbor from "./harbor.js";
import town from "./town.js";
export const MAPS = [district, drain, shrine, harbor];
// Where the story is walked into. Loaded like an arena, but no match is held there.
export const TOWN = town;
