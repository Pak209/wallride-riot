// Parts of Kick Coils, as the skates are called. A pair has four slots; every part but the plain street one
// trades one strength for another. Parts are things, not licences: one copy
// fits one skater, a second skater needs a second copy.
export const SLOTS = {
  wheels: "Wheels",
  frame: "Frame",
  motor: "Motor",
  boots: "Boots",
};
// What is in a slot with nothing special in it. Everybody has these and
// nobody can lose them, so there is always a pair to skate on.
export const STOCK = {
  wheels: { name: "Street wheels", mod: {} },
  frame: { name: "Street frame", mod: {} },
  motor: { name: "Street motor", mod: {} },
  boots: { name: "Street boots", mod: {} },
};
// `worth` is what a part counts for in a bet. Those worth 2 are not for sale.
export const PARTS = {
  slicks: {
    slot: "wheels",
    name: "Glass slicks",
    worth: 1,
    price: 600,
    color: "#5ad0ff",
    mod: { top: 1.05, grip: 0.82 },
  },
  climbers: {
    slot: "wheels",
    name: "Gecko wheels",
    worth: 1,
    price: 900,
    color: "#7dffb0",
    mod: { wall: 1.25, accel: 1.06, top: 0.98 },
  },
  tarmac: {
    slot: "wheels",
    name: "Black tar",
    worth: 2,
    color: "#ff5630",
    mod: { grip: 1.3, accel: 1.15, top: 0.97 },
  },
  feather: {
    slot: "frame",
    name: "Bird bone",
    worth: 1,
    price: 700,
    color: "#ffe45a",
    mod: { accel: 1.12, leap: 1.05, hp: -8 },
  },
  girder: {
    slot: "frame",
    name: "Girder",
    worth: 1,
    price: 700,
    color: "#c9b8a0",
    mod: { hp: 6, weight: 1.15, accel: 0.85, top: 0.97 },
  },
  tramline: {
    slot: "frame",
    name: "Tramline",
    worth: 2,
    color: "#ff5ad0",
    mod: { grind: 1.15, linePower: 1.3, weight: 1.1, leap: 0.96 },
  },
  jets: {
    slot: "motor",
    name: "Jet motor",
    worth: 1,
    price: 600,
    color: "#ff9a3a",
    mod: { boost: 1.07, tank: 1.2, boostCost: 1.3 },
  },
  coolers: {
    slot: "motor",
    name: "Cold motor",
    worth: 1,
    price: 900,
    color: "#9fe4ff",
    mod: { leapCool: 0.8, refill: 1.35, boost: 0.97 },
  },
  storm: {
    slot: "motor",
    name: "Thunderhead",
    worth: 2,
    color: "#a07aff",
    mod: { boost: 1.12, tank: 1.25, leapCool: 0.4, grip: 0.9 },
  },
  springs: {
    slot: "boots",
    name: "Spring boots",
    worth: 1,
    price: 600,
    color: "#a8ff1e",
    mod: { leap: 1.1, weight: 0.88 },
  },
  hammers: {
    slot: "boots",
    name: "Anvil boots",
    worth: 1,
    price: 900,
    color: "#ff5a6e",
    mod: { airDamage: 1.2, weight: 1.12, leap: 0.94 },
  },
  cloudstep: {
    slot: "boots",
    name: "Cloudstep",
    worth: 2,
    color: "#fff1cf",
    mod: { dashes: 1, airDamage: 1.1, weight: 0.85 },
  },
};
export const isPart = (id) => Object.prototype.hasOwnProperty.call(PARTS, id);
export const COPIES = 9; // of one part, at most
// Frames that older saves bought, by the part they have become.
export const WAS = {
  jets: "jets",
  springs: "springs",
  coolers: "coolers",
  climbers: "climbers",
};

// How each number reads. `up: false`: less of it is better.
const READ = {
  top: ["Top speed"],
  accel: ["Push"],
  grip: ["Grip"],
  boost: ["Boost speed"],
  tank: ["Rocket tank"],
  refill: ["Rocket refill"],
  boostCost: ["Fuel burnt", false],
  leapCool: ["Boost rest", false, " s", -1],
  leap: ["Boosted jump"],
  dashes: ["Air dashes", true, "", 1],
  wall: ["Wall ride"],
  grind: ["Rail speed"],
  linePower: ["Rail and line power"],
  airDamage: ["Air damage"],
  weight: ["Footing"],
  hp: ["Health", true, "", 1],
  force: ["Damage"],
  armor: ["Damage taken", false],
};
// What a set of modifiers does, as lines for the screen: { text, good },
// the strengths first.
export function effects(mod) {
  const out = [];
  for (const k in READ) {
    const [name, up = true, unit = "%", add = 0] = READ[k],
      raw = mod[k] ?? (add ? 0 : 1),
      n = add ? raw * add : Math.round((raw - 1) * 100);
    if (!n) continue;
    out.push({
      text: name + " " + (n > 0 ? "+" : "−") + +Math.abs(n).toFixed(1) + unit,
      good: n > 0 === up,
    });
  }
  return out.sort((a, b) => b.good - a.good);
}
export const describe = (id) =>
  effects(PARTS[id].mod)
    .map((e) => e.text)
    .join(" · ");
