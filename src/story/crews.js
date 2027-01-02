// The eight crews who hold the city: who they are, how one meets them, and
// which wards of Kagari are theirs. Each carries one of the first eight pairs of
// Kick Coils. `mark` is their sign: shapes on a field of 100 by 100, each a path
// for a canvas or an SVG; what `cut` holds is taken out of it. `tier`: how far up
// they are, see GANGS in core/config.js. `gang`: [kind, name] of the three one can
// meet in the street. No DOM.
import { wardAt } from "../maps/town.js";

export const CREW_LIST = [
  {
    id: "district",
    tier: 1,
    gang: [
      ["rookie", "Pim"],
      ["rookie", "Dash"],
      ["flyer", "Swift"],
    ],
    name: "Night Shift",
    wear: { hair: "rose", top: "grape", legs: "coal", coils: "bubble" },
    color: "#ff5ad0",
    boss: "Neon Rook",
    creed: "We start when you go home.",
    meet: "Night Shift. They run the streets with the lights on, and they never sleep.",
    wards: ["electric", "neon", "arcadia"],
    mark: "M62 8A43 43 0 1 0 92 66A34 34 0 1 1 62 8Z M58 34h9v16h13v9H58Z",
  },
  {
    id: "parking",
    tier: 1,
    gang: [
      ["rookie", "Ticket"],
      ["flyer", "Spare"],
      ["blocker", "Kerb"],
    ],
    name: "Level Zero",
    wear: { hair: "raven", top: "moss", legs: "ash", coils: "volt" },
    color: "#b9e04a",
    boss: "Attic",
    creed: "The ramp is for cars.",
    meet: "Level Zero. They took the car park, and they look down on everybody. Mostly because they are up there.",
    wards: ["yards", "foundry"],
    mark: "M50 6L84 40H63V62H37V40H16Z M16 70H84V78H16Z M16 84H84V92H16Z",
  },
  {
    id: "drain",
    tier: 1,
    gang: [
      ["rookie", "Silt"],
      ["slinger", "Newt"],
      ["blocker", "Moss"],
    ],
    name: "Low Tide",
    wear: { hair: "lagoon", top: "tangerine", legs: "olive", coils: "amber" },
    color: "#ffb35c",
    boss: "Old Sump",
    creed: "Everything runs down to us.",
    meet: "Low Tide. What this city loses ends up in the storm drain, and they keep it.",
    wards: ["undercity", "silk"],
    mark: "M6 44Q20 20 35 38T64 38T94 32V48Q80 62 65 50T36 52T6 58Z M6 76Q20 52 35 70T64 70T94 64V80Q80 94 65 82T36 84T6 90Z",
  },
  {
    id: "metro",
    tier: 2,
    gang: [
      ["rookie", "Transfer"],
      ["flyer", "Token"],
      ["blocker", "Turnstile"],
    ],
    name: "Last Train",
    wear: { hair: "copper", top: "brick", legs: "ash", coils: "signal" },
    color: "#ff6b4a",
    boss: "Conductor Vane",
    creed: "Miss us once and you walk.",
    meet: "Last Train. When the line shuts at one, the rails are theirs until five.",
    wards: ["canal", "railway"],
    mark: "M26 8H74L84 20V66L72 76H28L16 66V20Z M26 20V42H46V20Z M54 20V42H74V20Z M30 80H42L30 94H16Z M58 80H70L84 94H70Z",
  },
  {
    id: "shrine",
    tier: 2,
    gang: [
      ["blocker", "Stone"],
      ["flyer", "Wren"],
      ["ace", "Lark"],
    ],
    name: "White Bell",
    wear: { hair: "rose", top: "bone", legs: "bone", coils: "snow" },
    color: "#ff9fc0",
    boss: "Sister Kaze",
    creed: "Be still. Then strike.",
    meet: "White Bell. They keep the mountain quiet. We are not going to be quiet.",
    wards: ["hill", "park", "heights"],
    mark: "M44 6H56V16Q78 20 79 46V64L90 76V80H10V76L21 64V46Q22 20 44 16Z M38 85H62Q60 96 50 96T38 85Z",
  },
  {
    id: "playhouse",
    tier: 2,
    gang: [
      ["slinger", "Marbles"],
      ["flyer", "Pogo"],
      ["rookie", "Tattle"],
    ],
    name: "Recess",
    wear: { hair: "honey", top: "jade", legs: "denim", coils: "amber" },
    color: "#ffd23a",
    boss: "Hopscotch",
    creed: "No grown-ups. No rules. No touching the floor.",
    meet: "Recess. They locked themselves in the playhouse years ago and never grew out of it.",
    wards: ["candy", "campus"],
    mark: "M30 8L54 48H6Z M76 8A20 20 0 1 1 75.9 8Z M10 56H48V94H10Z M62 56H76V68H90V82H76V94H62V82H50V68H62Z",
  },
  {
    id: "dome",
    tier: 3,
    gang: [
      ["blocker", "Usher"],
      ["slinger", "Flash"],
      ["ace", "Understudy"],
    ],
    name: "Floodlight",
    wear: { hair: "silver", top: "cobalt", legs: "bone", coils: "sky" },
    color: "#8fd0ff",
    boss: "Encore",
    creed: "If nobody saw it, it did not happen.",
    meet: "Floodlight. Stars of the Dome. They do not fight you, they perform you.",
    wards: ["stadium", "glassmile", "kabuki"],
    mark: "M50 4L58 34L88 20L68 46L98 54L67 60L82 88L55 68L50 98L45 68L18 88L33 60L2 54L32 46L12 20L42 34Z",
  },
  {
    id: "harbor",
    tier: 3,
    gang: [
      ["slinger", "Clamp"],
      ["brute", "Anvil"],
      ["ace", "Vesper"],
    ],
    name: "Iron Crown",
    wear: { hair: "silver", top: "coal", legs: "coal", coils: "mint" },
    color: "#19e3f2",
    boss: "Magnus",
    creed: "Every wheel pays.",
    meet: "Iron Crown. The other seven pay them. Nobody has ever asked them why.",
    wards: ["docks", "harborside"],
    mark: "M8 24L30 46L50 12L70 46L92 24L84 70H16Z M16 76H84V90H16Z",
  },
];
export const crewOf = (arena) => CREW_LIST.find((c) => c.id === arena) || null;
const HELD = Object.fromEntries(
  CREW_LIST.flatMap((c) => c.wards.map((w) => [w, c])),
);
// Whose ground this is, by the ward's id or by a place in town. Lantern Alley,
// Bathhouse Row and the boulevard are nobody's.
export const holderOf = (ward) => HELD[ward] || null;
export const holderAt = (x, z) => holderOf(wardAt(x, z)?.id);
// Which of a crew is out in the street: one at a time, somebody else after every
// match, and nobody who is beaten. A number, or -1.
export function lurking(crew, beaten, shift) {
  for (let k = 0; k < crew.gang.length; k++) {
    const i = (shift + CREW_LIST.indexOf(crew) + k) % crew.gang.length;
    if (!beaten.includes(i)) return i;
  }
  return -1;
}
