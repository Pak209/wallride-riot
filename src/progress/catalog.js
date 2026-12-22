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
// `skill` marks things only a skill can unlock.
export const COSMETICS = {
  finish: {
    none: { name: "Original", price: 0 },
    shadow: { name: "Shadow", price: 500 },
    frost: { name: "Frost", price: 500 },
    neon: { name: "Neon", price: 900 },
    gold: { name: "Gold", price: 2500 },
    ink: { name: "Ink", skill: true },
  },
  trail: {
    own: { name: "Skater colour", price: 0, colors: null },
    ember: { name: "Ember", price: 200, colors: [0xff5a1f, 0xffd23a] },
    mint: { name: "Mint", price: 200, colors: [0x2cffb0, 0x2ad4ff] },
    blush: { name: "Blush", price: 200, colors: [0xff4fa3, 0xffc2e2] },
    prism: { name: "Prism", price: 800, colors: "prism" },
    comet: { name: "Comet", skill: true, colors: [0xffffff, 0x7a5cff] },
  },
  ko: {
    pop: { name: "Pop", price: 0 },
    coins: { name: "Jackpot", price: 300 },
    storm: { name: "Storm", price: 500 },
    shatter: { name: "Shatter", skill: true },
  },
};
export const KINDS = {
  finish: "Finishes",
  trail: "Trails",
  ko: "Knockout bursts",
};
export const weaponKinds = Object.keys(WEAPON).sort(
  (a, b) => WEAPON_PRICE[a] - WEAPON_PRICE[b],
);
