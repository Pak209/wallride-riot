// Everything the shop sells. Prices are in volts.
import { FIRST } from "../core/name.js";
import { WEAPON } from "../items/bag.js";
export const COIN = "volts";
export const WEAPON_PRICE = {
  BAT: 0,
  BOOMERANG: 400,
  STICK: 500,
  SLINGSHOT: 650,
  KNUCKLES: 800,
};
export const UPGRADE = [300, 700, 1500, 3000]; // to uncommon, rare, epic, legendary
const aura = (name, price, colors, rise, spread) => ({
  name,
  price,
  colors,
  rise,
  spread,
});
// Colours for one part of a skater. They go into what the picture of it shows, so
// folds and stitches stay; see src/characters/models.js.
const dye = (own, list) => ({
  own: { name: own, price: 0, color: null },
  ...Object.fromEntries(
    list.map(([id, name, price, color, won]) => [
      id,
      { name, price, color, ...(won && { won }) },
    ]),
  ),
});
// Something worn, built in src/characters/gear.js.
const gear = (list) => ({
  none: { name: "None", price: 0 },
  ...Object.fromEntries(list.map(([id, name, price]) => [id, { name, price }])),
});
// `skill` marks things only a skill can unlock, `found` those that lie on a spire,
// `won` those that somebody drops.
export const COSMETICS = {
  finish: {
    none: { name: "Original", price: 0 },
    shadow: { name: "Shadow", price: 500 },
    frost: { name: "Frost", price: 500 },
    neon: { name: "Neon", price: 900 },
    gold: { name: "Gold", price: 2500 },
    sakura: { name: "Blossom", price: 700 },
    toxic: { name: "Toxic", price: 900 },
    lava: { name: "Lava", price: 1200 },
    chrome: { name: "Chrome", price: 1800 },
    holo: { name: "Hologram", price: 3500 },
    ink: { name: "Ink", skill: true },
  },
  hair: dye("Natural", [
    ["raven", "Raven", 150, 0x23212b],
    ["silver", "Silver", 250, 0xcdd3de],
    ["honey", "Honey", 150, 0xd9a441],
    ["copper", "Copper", 150, 0xb8501f],
    ["cherry", "Cherry", 200, 0xb51234],
    ["rose", "Rose", 250, 0xf07fb0],
    ["lagoon", "Lagoon", 250, 0x17a7a0],
    ["iris", "Iris", 250, 0x6c46d6],
  ]),
  top: dye("Original", [
    ["coal", "Coal", 150, 0x2b2d38],
    ["bone", "Bone", 200, 0xe9e1d0],
    ["brick", "Brick", 150, 0xc23b2a],
    ["tangerine", "Tangerine", 200, 0xf47a1f],
    ["moss", "Moss", 150, 0x5f7a3a],
    ["jade", "Jade", 200, 0x12a37c],
    ["cobalt", "Cobalt", 200, 0x2458d6],
    ["grape", "Grape", 200, 0x7a35b8],
  ]),
  legs: dye("Original", [
    ["coal", "Coal", 150, 0x2b2d38],
    ["ash", "Ash", 150, 0x8b91a0],
    ["sand", "Sand", 150, 0xc2a273],
    ["bone", "Bone", 200, 0xe3dccd],
    ["rust", "Rust", 150, 0xa5482a],
    ["olive", "Olive", 150, 0x66703a],
    ["denim", "Denim", 200, 0x3a5f96],
    ["plum", "Plum", 200, 0x6d2f5e],
  ]),
  coils: dye("Original", [
    ["coal", "Coal", 150, 0x34363f],
    ["snow", "Snow", 200, 0xf0f3f7],
    ["signal", "Signal red", 200, 0xe02433],
    ["volt", "Volt", 250, 0xc8ee1e],
    ["mint", "Mint", 200, 0x3fe0a5],
    ["sky", "Sky", 200, 0x37aef2],
    ["bubble", "Bubblegum", 250, 0xff6fb5],
    ["zero", "Pair Zero", 0, 0xffd75a, "Dez, with all four relics"],
    ["amber", "Amber", 200, 0xffa51f],
  ]),
  head: gear([
    ["cap", "Courier cap", 400],
    ["beanie", "Bobble beanie", 400],
    ["phones", "Headphones", 600],
    ["ears", "Cat ears", 700],
    ["lid", "Skate lid", 600],
  ]),
  face: gear([
    ["shades", "Shades", 300],
    ["goggles", "Goggles", 500],
    ["visor", "Light visor", 700],
    ["mask", "Filter mask", 500],
    ["stripe", "War stripe", 200],
  ]),
  back: gear([
    ["pack", "Backpack", 500],
    ["tube", "Courier tube", 500],
    ["ribbons", "Ribbons", 600],
    ["coils", "Spark coils", 900],
    ["wings", "Glide fins", 1200],
  ]),
  // The signature mods of the crews: only their bosses have them (moves.js).
  mod: {
    none: { name: "None", price: 0 },
    redline: { name: "Redline pipes", won: "Neon Rook" },
    piston: { name: "Piston heels", won: "Attic" },
    grips: { name: "Tide grips", won: "Old Sump" },
    third: { name: "Third rail shoes", won: "Conductor Vane" },
    bells: { name: "Silent bells", won: "Sister Kaze" },
    vents: { name: "Skip vents", won: "Hopscotch" },
    turbine: { name: "Encore turbines", won: "Encore" },
    crown: { name: "Crown jets", won: "Magnus" },
    full: { name: "The full set", won: "all eight bosses" },
  },
  trail: {
    own: { name: "Skater colour", price: 0, colors: null },
    ember: { name: "Ember", price: 200, colors: [0xff5a1f, 0xffd23a] },
    mint: { name: "Mint", price: 200, colors: [0x2cffb0, 0x2ad4ff] },
    blush: { name: "Blush", price: 200, colors: [0xff4fa3, 0xffc2e2] },
    venom: { name: "Venom", price: 300, colors: [0xc6ff2e, 0x1f7a2e] },
    dusk: { name: "Dusk", price: 300, colors: [0xff7a5c, 0x5a2aff] },
    gilt: { name: "Gilt", price: 500, colors: [0xfff0b0, 0xffa41e] },
    void: { name: "Void", price: 500, colors: [0x2a0f4a, 0xb04aff] },
    prism: { name: "Prism", price: 800, colors: "prism" },
    comet: { name: "Comet", skill: true, colors: [0xffffff, 0x7a5cff] },
    aurora: { name: "Aurora", found: true, colors: [0x3dffc0, 0xff5ad0] },
  },
  ko: {
    pop: { name: "Pop", price: 0 },
    coins: { name: "Jackpot", price: 300 },
    storm: { name: "Storm", price: 500 },
    petals: { name: "Petal storm", price: 400 },
    inferno: { name: "Inferno", price: 700 },
    confetti: { name: "Party", price: 700 },
    vortex: { name: "Vortex", price: 1200 },
    shatter: { name: "Shatter", skill: true },
  },
  // Motes that drift round the skater: how fast they rise, spread and appear.
  aura: {
    none: { name: "None", price: 0 },
    embers: aura("Embers", 400, [0xff7a1e, 0xffd23a], 1.7, 0.4),
    petals: aura("Petals", 400, [0xffb3cf, 0xff7fae], -0.7, 0.9),
    static: aura("Static", 600, [0x19e3f2, 0xffffff], 0.4, 2.6),
    stardust: aura("Stardust", 800, [0xfff3b0, 0xc9a6ff], 0.5, 0.5),
    shadow: aura("Shadow smoke", 800, [0x1a1030, 0x3d2466], 1.1, 0.5),
    royal: aura("Royal", 2000, [0xffc62b, 0xfff0b0], 1.2, 0.3),
    skyline: {
      ...aura("Skyline", 0, [0x19e3f2, 0xff3d9a], 1.5, 0.6),
      found: true,
    },
  },
  // Colours of the burst where your hits land.
  spark: {
    own: { name: "Skater colour", price: 0, color: null },
    ice: { name: "Ice", price: 250, color: 0x7fe9ff },
    blood: { name: "Crimson", price: 250, color: 0xff2136 },
    acid: { name: "Acid", price: 250, color: 0xa6ff1e },
    royal: { name: "Violet", price: 250, color: 0xa04bff },
    gold: { name: "Gold", price: 600, color: 0xffc21e },
  },
  // Shown under your name in lobbies and online matches.
  title: {
    rookie: { name: "Rookie", price: 0 },
    crawler: { name: "Wall crawler", price: 150 },
    railer: { name: "Rail royalty", price: 150 },
    tagger: { name: "Tag hunter", price: 150 },
    pilot: { name: "Sky pilot", price: 300 },
    storm: { name: "Tailwind", price: 600 },
    starter: { name: FIRST + " starter", price: 1200 },
    legend: { name: "Night legend", price: 5000 },
    zero: { name: "Pair Zero", won: "Dez, with all four relics" },
  },
};
// The kinds that colour a part of the skater, as far as no finish covers it.
export const DYES = ["hair", "top", "legs", "coils"];
// What everybody has from the start, and wears: the first of each kind.
export const FREE = Object.fromEntries(
  Object.entries(COSMETICS).map(([kind, all]) => [kind, Object.keys(all)[0]]),
);
// Any look below can be made louder twice, up to its ultra version.
export const LOUD = {
  kinds: ["finish", "trail", "ko", "aura"],
  names: ["", "Deluxe", "Ultra"],
  price: [400, 1000],
};
export const KINDS = {
  finish: "Finishes",
  hair: "Hair",
  top: "Tops",
  legs: "Trousers",
  coils: "Kick Coils",
  head: "Head",
  face: "Face",
  back: "Back",
  mod: "Signature mods",
  trail: "Trails",
  ko: "Knockout bursts",
  aura: "Auras",
  spark: "Hit colours",
  title: "Titles",
};
export const weaponKinds = Object.keys(WEAPON).sort(
  (a, b) => WEAPON_PRICE[a] - WEAPON_PRICE[b],
);
