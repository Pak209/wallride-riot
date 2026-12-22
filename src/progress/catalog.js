// Everything the shop sells. Prices are in volts.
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
export const SKATES = {
  street: { name: "Street frames", text: "Balanced", price: 0, mod: {} },
  jets: {
    name: "Jet frames",
    text: "Boost 7% faster",
    price: 600,
    mod: { boost: 1.07 },
  },
  springs: {
    name: "Spring frames",
    text: "Boosted jump goes higher",
    price: 600,
    mod: { leap: 1.08 },
  },
  coolers: {
    name: "Cool frames",
    text: "Boost rests 0.8 seconds less",
    price: 900,
    mod: { leapCool: 0.8 },
  },
  climbers: {
    name: "Climber frames",
    text: "Longer wallrides, quicker push",
    price: 900,
    mod: { wall: 1.25, accel: 1.08 },
  },
};
const aura = (name, price, colors, rise, spread) => ({
  name,
  price,
  colors,
  rise,
  spread,
});
// `skill` marks things only a skill can unlock.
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
    storm: { name: "Storm rider", price: 600 },
    starter: { name: "Riot starter", price: 1200 },
    legend: { name: "Night legend", price: 5000 },
  },
};
// Any look below can be made louder twice, up to its ultra version.
export const LOUD = {
  kinds: ["finish", "trail", "ko", "aura"],
  names: ["", "Deluxe", "Ultra"],
  price: [400, 1000],
};
export const KINDS = {
  finish: "Finishes",
  trail: "Trails",
  ko: "Knockout bursts",
  aura: "Auras",
  spark: "Hit colours",
  title: "Titles",
};
export const weaponKinds = Object.keys(WEAPON).sort(
  (a, b) => WEAPON_PRICE[a] - WEAPON_PRICE[b],
);
