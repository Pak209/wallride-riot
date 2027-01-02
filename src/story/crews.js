// The eight crews who hold the city: who they are, how one meets them, and
// which wards of Kagari are theirs. Each carries one of the first eight pairs of
// Kick Coils. `mark` is their sign: shapes on a field of 100 by 100, each a path
// for a canvas or an SVG, filled by the even-odd rule, traced from their logo by
// tools/import-art.cjs. `tier`: how far up they are, see GANGS in core/config.js.
// `home`: what one sees on finding their hideout. `gang`: [kind, name] of the three one can meet in the street. No DOM.
import { wardAt } from "../maps/town.js";

export const CREW_LIST = Object.freeze([
  {
    id: "district",
    home: "An old arcade with the shutters up. Everything in here hums.",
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
    mark: "M50.4 4.1L54.3 4.1L54.6 4.3L50 6.8L46.2 9.3L41.9 12.8L38.8 15.9L35.6 19.9L32.8 24.4L31.3 27.6L29.6 32.5L28.8 36.4L28.3 40L28.3 45.4L28.8 49.2L29.6 52.9L30.9 56.7L33.1 61.2L35.2 64.4L37.8 67.6L41 70.8L44.7 73.5L47.4 75.2L51.5 77.1L54.7 78.2L58.4 79.1L62 79.5L67.3 79.5L71 79.1L74.8 78.2L78.9 76.9L83.8 74.5L86.8 72.7L89.8 70.5L93.7 67L93.9 67L90.8 73.6L87.2 78.8L82.1 84.2L78.3 87.4L72.3 91.1L66.3 93.6L59.4 95.3L51.5 96L43.8 95.3L37.8 93.8L34.4 92.5L30.7 90.8L26.3 88.1L22.8 85.4L19.8 82.7L16.7 79.2L14 75.6L12 72.4L9.9 68.1L8.2 63.4L7.2 59.5L6.5 55.7L6.1 51.4L6.1 47.1L6.7 41.5L7.4 38.1L8.6 34L9.5 31.7L9.8 31.9L12.3 40.4L13.6 35.5L15.5 30.2L17.6 25.9L20.5 21.6L20.5 21.4L13.9 23.6L15.7 21L17.9 18.5L21.1 15.4L25 12.4L29 9.8L32.9 7.9L37.6 6.1L42.5 4.9L47.2 4.2ZM78.8 21.4L77.3 23.8L72.7 29.6L65.3 38.1L59.9 43.6L53.8 48.8L54.1 49.5L53.9 51.2L60.5 55.6L66.1 60.1L73.8 67.3L79.8 73.8L69.5 67.3L62.8 62.6L57.4 58L52.6 53.1L50.2 53.3L48.9 52.8L48 51.8L47.5 50.5L47.7 49L48.5 47.7L50.2 46.8L52.1 47L57.2 40.5L63.1 34.4L69.1 29.1Z",
  },
  {
    id: "parking",
    home: "A level nobody built a car for. Two armchairs, a ramp, no lift.",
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
    mark: "M49.9 4.1L50.2 4.1L74.1 31.7L69.7 30.8L69.5 30.8L69.6 31L95.5 61.7L87.7 57.5L81.1 54.5L73.6 52L68.4 51L64.9 47.3L59 41.8L58.8 42L58.8 63.8L58.1 63.7L54.7 61.5L54.5 55.8L46.6 55.8L45.7 55.8L45.4 56.1L45.4 61.5L41.4 63.9L41.2 41.7L35.2 47.2L31.6 51.1L26.9 51.9L20.2 54.1L13.2 57.1L4.5 61.7L30.6 31L30.5 30.8L26.1 31.7ZM26 70.5L83.5 70.5L73.8 80.3L50 80.4L16.6 80.3ZM26.1 86.1L80.1 86.1L70.6 95.8L65.4 96L16.7 96L16.7 95.7Z",
  },
  {
    id: "drain",
    home: "Hammocks over black water. Everything the storm took ended up here.",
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
    mark: "M81.2 14.4L83.3 14.3L86.5 15L89 16.2L91.4 18L92.9 19.8L94.5 22.3L95.5 25.3L96 27.9L96 31.5L95.6 34.1L94.5 37.5L93.3 39.6L91.8 41.8L89 44.4L86.5 46.1L84.1 47.2L79 48.7L74.1 49.3L70.9 49.3L65.1 48.6L58.2 46.8L45.4 41.5L40.5 39.8L35.6 38.7L31.1 38.3L24.9 38.5L18 39.8L11.2 42.3L5.3 45.6L5 42.6L5.7 39.4L7.9 35.6L10.5 32.7L13.9 30.2L17.6 28.3L21.9 26.7L25.9 25.8L29.8 25.4L35.6 25.4L42.8 26.5L48.6 28.3L62.9 34L68.1 35.4L73.9 35.9L77.1 35.4L79.8 34.5L82.9 32.6L84.2 31.1L84.9 29.8L85.3 28.3L85.4 26.2L85.1 24.4L84.3 23L82.6 21.4L80.1 20.5L77.7 20.8L76.2 21.4L74.5 22.5L72.6 24.4L72.3 23.8L72.2 22.5L72.9 19.7L73.6 18.5L74.7 17.1L77.7 15.2ZM25.4 52.7L31.5 52.5L38.1 53.5L45 55.6L59.9 61.8L63.8 62.8L67.7 63.5L72.4 63.7L78.3 63.1L84.8 61.3L91 58.6L92.9 58.6L93.5 58.8L94.6 59.7L95.6 61.9L95.8 65.5L95.3 68.3L94.5 71.1L92.5 74.7L90.8 77L88 79.7L85.2 81.6L81.8 83.3L78.6 84.4L74.7 85.3L69.8 85.7L66.6 85.6L60.2 84.6L52.9 82.1L44.5 78.3L39.6 76.3L35.3 75.1L30.8 74.3L24.6 74.3L19.5 75.3L15 77L9.7 80.1L7.7 80.6L6.2 79.9L5.1 78.4L4.3 76L4 73L4.2 69.8L4.6 67.7L5.5 65.1L6.8 62.7L9.5 59.4L11.2 58L13.7 56.3L19.1 53.9L22.7 53ZM48.8 62.7L46.7 63.5L44.9 65.1L43.7 67.4L43.5 70L44.2 72.4L45.8 74.3L48 75.5L50.3 75.8L53.1 75L55.3 73.2L56.1 71.7L56.5 70.4L56.6 68.1L55.5 65.5L53.7 63.8L51.8 62.8L50.7 62.6Z",
  },
  {
    id: "metro",
    home: "A carriage that never left. The signal beside it is still red.",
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
    mark: "M33.1 4.1L66.8 4L79.9 11.6L79.9 12.7L71.3 60.9L28.9 61L28.6 60.8L20 11.8ZM25.5 16L25.4 16.5L25.7 18.2L28.1 31L31.2 30.8L29.9 25.1L30 24.2L42.4 27.1L42.5 27.4L41.5 30.4L41.5 31L45.4 31L46.5 30.8L45 20.1ZM74.3 16L55 20.1L53.5 30.8L54 31L58.4 31L58.6 30.6L57.6 27.1L70 24.2L70.2 24.2L70.2 24.6L68.8 30.8L69.4 31L71.9 31L72.2 30.4L74.6 17.2L74.6 16.1ZM30.2 40.8L30.7 44.1L31.1 44.7L69.1 44.6L69.9 40.9ZM34.2 62.7L40.9 62.6L41 62.9L39.8 64.9L42.3 65.1L40.7 67.8L38.1 67.9L35.9 71.5L38.9 71.7L37.1 75.5L33.4 75.7L30.5 80.7L30.6 81L34.4 81.1L31.5 86.6L31.3 86.8L27 86.9L21.6 96L4.1 95.9L12.2 86.9L8 86.7L7.8 86.5L13.3 81L17.6 80.9L22.4 75.8L18.7 75.6L18.7 75.4L22.5 71.7L26.1 71.6L29.2 68.1L29.1 67.8L26.7 67.6L29.3 65L32.1 64.9ZM59 62.7L65.7 62.6L67.9 64.9L70.6 65L73.3 67.6L70.9 67.8L70.8 68.1L73.9 71.5L77.5 71.7L81.2 75.4L81.3 75.6L77.7 75.8L82.4 80.9L86.7 81L92.2 86.5L92 86.7L88.2 86.7L87.9 86.9L95.9 95.9L78.3 96L73 86.9L68.7 86.7L68.4 86.5L65.6 81.1L69.4 81L69.5 80.7L66.6 75.7L63.2 75.6L62.9 75.4L61.1 71.7L64.1 71.5L61.9 67.8L59.3 67.8L59 67.4L57.7 65.1L60.2 64.9Z",
  },
  {
    id: "shrine",
    home: "Raked gravel, and not one wheel mark in it. You are standing on it.",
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
    mark: "M46.7 4.1L52 4L54.2 4.2L54.8 4.5L55.1 5.4L55.1 11.8L57.1 12.7L57.5 15.2L61.2 16.7L64.4 18.8L67.1 21.7L68.8 24.6L70.5 30.2L72.7 44.1L75.1 53.7L77.2 59.9L79.3 64.4L80.8 66.8L81.8 67.9L82.7 68.5L83.1 69.4L83.1 74.1L82.5 75.8L81.8 76.5L78.3 77.1L67.7 77.7L54.6 78L38.8 77.9L27.4 77.5L19.7 76.9L18.2 76.5L17.3 75.4L16.8 73L17.1 69.1L19.4 66.6L21.1 63.8L22.8 59.9L24.5 55.2L27.3 44.3L29.3 31.3L30.8 25.7L32.5 22.3L33.8 20.6L35.6 18.8L38.1 17.1L42.5 15.2L42.8 12.9L43.3 12.4L44.5 12.1L45 11.6L45.1 4.7L45.5 4.3ZM49.9 29.7L44.7 34.7L41.7 38.8L40.2 41.5L39.1 44.1L38.3 47.1L38 49.7L38.2 53.5L39.3 57.2L41 59.9L42.1 61L43.5 61.9L44.8 62.3L46.3 62.3L49 61.3L51.4 59.5L54 56.3L55.9 52.9L56.2 54.2L56.2 57.2L55.5 62.4L57 61.5L59 59.5L61.1 56.1L62 52.2L62 49.3L61.7 47.1L60 42L57.3 37.3L53.1 32.4L51 30.4ZM48.8 81.3L50.3 81.2L51.8 81.5L53.5 82.1L54.8 83L56.5 85.2L57.3 87.5L57.2 90.3L56.6 91.8L55.7 93.3L53.5 95.1L51.8 95.8L50.5 96L48.2 95.8L45.8 94.7L43.9 92.7L42.8 90.1L42.8 87.1L43.8 84.6L45.8 82.6L47.5 81.7Z",
  },
  {
    id: "playhouse",
    home: "A playground with the lights on, long after everybody went home.",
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
    mark: "M45.2 4.1L46.3 4L47 4.3L69.4 23.3L70.1 24.4L69.8 25.5L69 26.2L40.5 30L63.4 29.5L64.3 29.7L65.4 30.9L65.8 31.9L66.2 50.1L65.9 51.2L65.1 52.1L63.9 52.6L39.2 53.3L65.4 54.8L66.4 55L67.3 55.7L67.8 56.5L67.9 58L66.9 75.4L66.2 76.8L64.7 77.7L37.3 76.1L36.3 75.8L35.7 75.4L35 74.1L36 55.2L36.9 53.9L39 53.1L37.9 52.2L37.3 51L36.9 32.3L37.5 31.1L38.3 30.4L37.1 30.4L31.3 31.2L30.3 30.6L29.9 29.4L44.3 5ZM51 34.1L48.2 34.8L47 35.6L45.7 36.8L44.4 39.4L44.1 41.8L44.3 43.3L45 45L46.7 47.2L48.9 48.4L50.8 48.9L52.1 48.9L54.9 48L57.1 46.3L57.9 45L58.6 43.3L58.8 40.9L58.1 38.3L56.4 35.9L53.6 34.4ZM49.1 56.9L48.6 57.4L48.3 61.2L48 62.2L47.6 62.4L43.3 62.1L42.7 62.3L42.4 62.9L42.2 67.4L43.1 68.1L47.7 68.5L47.9 69.6L47.7 73.4L48.2 73.9L53.2 74.2L53.7 73.6L54 69.4L54.2 68.9L59.1 69L59.7 68.7L60.1 63.8L59.6 63.1L54.9 62.8L54.5 62.5L54.6 57.8L54.2 57.2ZM34.5 77.7L67.1 77.7L68.1 77.9L69.3 78.8L69.9 80.3L69.9 93.5L69.7 94.4L68.9 95.5L67.7 96L34.1 96L33.5 95.8L32.6 95L32.1 93.8L32.1 80.3L32.3 79.2L32.8 78.6L33.5 78Z",
  },
  {
    id: "dome",
    home: "Spotlights, a rack of costumes and a sofa. They rehearse being late.",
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
    mark: "M49.8 4.4L50.1 4.4L50.3 5.3L55.6 26.9L55.5 27.2L52.7 24.8L52.6 25L55.9 38.2L56.7 37.8L62.9 32.9L61.6 32.3L61.6 32.1L78.2 21.1L67.5 38.3L67.3 38.5L66.7 37.4L66.4 37.3L61.9 43.8L75 47.1L75.1 46.9L72.8 44.1L73.1 44L96 49.9L94.9 50.3L73.7 55.7L73 55.7L74.8 53.3L75 52.8L61.9 56.1L62 56.5L66.4 62.6L66.7 62.5L67.3 61.4L67.6 61.7L78.2 78.9L61.7 67.9L61.6 67.7L62.8 67L55.9 61.8L52.6 75L52.7 75.2L55.5 72.8L55.5 73.3L50.1 95.7L49.9 95.6L48.9 91.9L44.4 73.1L44.5 72.7L47.1 75L47.4 75L44.1 61.8L37.2 67L38.4 67.7L38.3 67.9L26.5 75.9L21.8 78.9L32.4 61.7L32.7 61.4L33.6 62.6L38.1 56.1L25.2 52.9L25 53.1L27.1 55.7L26.7 55.8L7.6 51L4 49.9L26.9 44L27.2 44.1L25 47L37.9 43.9L38.2 43.7L33.6 37.3L33.3 37.4L32.7 38.6L32.5 38.3L21.8 21.1L38.4 32.1L38.4 32.3L37.2 32.9L44.1 38.2L47.4 25L44.5 27.2L44.4 26.9ZM49.7 42.5L47.5 43L46.2 43.6L44 45.6L42.7 48.4L42.6 51L42.9 52.2L43.6 53.7L45.4 55.7L48 57.1L50.3 57.3L53.1 56.6L54.6 55.7L55.8 54.6L56.8 52.9L57.2 51.6L57.3 49L57.1 47.7L56.4 46.2L54.4 44L52.5 43Z",
  },
  {
    id: "harbor",
    home: "Two containers and a chair made of chain. It is turned to face the door.",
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
    mark: "M49.9 7.3L51.3 9.6L66.7 40.4L68.1 41.6L69.2 42L71.1 41.8L96 27.4L84.3 74.2L78.8 72L72.8 68.7L68.3 65.5L64.2 61.8L61.2 58.2L58.4 54.1L55.4 48.6L50.2 37.9L49.9 37.7L41.9 53.7L38.8 58.2L35.8 61.8L31.7 65.5L26.8 69L20.4 72.4L15.9 74.1L15.5 74L4 27.4L28.7 41.7L29.4 42L30.8 42L31.7 41.7L33.3 40.4ZM22.5 48.7L20.6 49.4L19 50.7L18.2 52.4L18.1 54.1L18.9 56L20.1 57.4L21.6 58.1L23.6 58.3L25.7 57.4L26.8 56.3L27.5 54.8L27.6 52.6L27 51.1L25.9 49.8L24 48.9ZM76.6 48.7L74.5 49.5L73.4 50.5L72.5 52.2L72.4 54.1L72.9 55.8L74.3 57.4L76.4 58.3L77.9 58.3L79.6 57.6L81.2 56L81.9 54.3L81.9 52.8L81.4 51.3L79.9 49.6L78.6 49ZM15.8 82.6L84.1 82.5L90 90.5L90.8 92L90.3 92.7L9.7 92.7L9.4 92.6L9.2 91.8Z",
  },
]);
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
