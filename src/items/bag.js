// Everything a skater carries: slot 0 is their own weapon, which recharges;
// slots 1 and 2 hold found weapons; slots 3 and 4 hold power-ups.
// `gear`, `uses` and `tier` on the actor mirror the weapon in hand.
import { BAG, ITEM, TIERS, LOOT, POWER, FUEL } from "../core/config.js";
import { min, max } from "../core/math.js";
import { refuel } from "../movement/fuel.js";

export const WEAPON = {
  KNUCKLES: {
    name: "Shock knuckles",
    range: "Point blank",
    light: "knuckle",
    heavy: "knuckleHeavy",
    uses: 10,
    power: 25,
    reach: 2.9,
  },
  BAT: {
    name: "Bat",
    range: "Close",
    light: "bat",
    heavy: "batHeavy",
    uses: 8,
    power: 19,
    reach: 4.9,
  },
  STICK: {
    name: "Street stick",
    range: "Long melee",
    light: "stick",
    heavy: "stickHeavy",
    uses: 11,
    power: 14,
    reach: 6,
  },
  BOOMERANG: {
    name: "Boomerang",
    range: "Mid range",
    light: "toss",
    uses: 8,
    power: 10,
    reach: 15,
    out: 35,
    back: 48,
    outTime: 0.43,
    radius: 1.5,
  },
  SLINGSHOT: {
    name: "Slingshot",
    range: "Long range",
    light: "sling",
    uses: 14,
    power: 7,
    reach: 34,
    speed: 48,
    radius: 0.95,
    aim: 0.45, // half angle of aim assist
  },
};
export const ITEMS = {
  MEDKIT: { name: "First aid", text: "Restores health" },
  ENERGY: { name: "Energy can", text: "Refills power, then keeps it coming" },
  TURBO: { name: "Turbo wheels", text: "Faster, with free boost" },
  SHIELD: { name: "Shell", text: "Soaks up damage" },
  RAGE: { name: "Power tape", text: "Hits harder" },
};
export const isWeapon = (kind) => kind in WEAPON;
export const nameOf = (kind) => (WEAPON[kind] || ITEMS[kind]).name;
const weaponKinds = Object.keys(WEAPON),
  itemKinds = Object.keys(ITEMS);

export function roll(spot, random) {
  const odds = LOOT.odds[spot.grade];
  if (isWeapon(spot.kind)) return { type: spot.kind, tier: 0 };
  const list = spot.kind === "weapon" ? weaponKinds : itemKinds,
    type = list[(random() * list.length) | 0];
  let x = random() * 100,
    tier = 0;
  while (tier < 4 && (x -= odds[tier]) >= 0) tier++;
  return { type, tier };
}
export const newSlot = (a, kind, tier, own = false) => {
  const max = isWeapon(kind) ? WEAPON[kind].uses + a.mods.uses : 1;
  return { kind, tier, uses: max, max, own, cool: 0 };
};
export function sync(a) {
  const s = a.bag[a.hand];
  a.gear = s && s.uses > 0 ? s.kind : null;
  a.uses = s ? s.uses : 0;
  a.tier = s ? s.tier : 0;
}
export function fillBag(a, loadout) {
  a.bag = [null, null, null, null, null];
  a.hand = 0;
  if (loadout) a.bag[0] = newSlot(a, loadout.kind, loadout.tier, true);
  if (a.mods.head) a.bag[BAG.weapons] = newSlot(a, "ENERGY", 1);
  sync(a);
}
const busy = (a) => a.shot.live || (a.move && (a.move.gear || a.move.shoot));
// Picks a weapon slot. Choosing the one in hand puts it away.
export function equip(a, i, sim) {
  if (busy(a) || i < 0 || i >= BAG.weapons) return false;
  if (i !== a.hand && !a.bag[i]) return false;
  a.hand = i === a.hand ? -1 : i;
  sync(a);
  if (sim) sim.emit("equip", a, null, a.gear);
  return true;
}
export function nextWeapon(a, sim) {
  for (let k = 1; k <= BAG.weapons; k++) {
    const i = (max(a.hand, 0) + k) % BAG.weapons;
    if (i !== a.hand && a.bag[i] && a.bag[i].uses > 0) return equip(a, i, sim);
  }
  return false;
}
export function drop(a, i, sim) {
  const s = a.bag[i];
  if (!s || s.own || busy(a)) return false;
  a.bag[i] = null;
  if (a.hand === i) a.hand = 0;
  sync(a);
  if (sim) sim.emit("drop", a, null, s.kind);
  return true;
}
export function useItem(a, i, sim) {
  const s = a.bag[i];
  if (!s || i < BAG.weapons || !a.hp) return false;
  const p = TIERS[s.tier].power,
    t = p * a.mods.itemTime;
  if (s.kind === "MEDKIT") {
    if (a.hp >= a.maxHp) return false; // never waste one
    a.hp = min(a.maxHp, a.hp + ITEM.heal * p);
  } else if (s.kind === "ENERGY") {
    a.power = min(POWER.max, a.power + ITEM.energy * p);
    refuel(a, FUEL.tank * 9);
    a.energyT = ITEM.energyTime * t;
    a.boostCool = 0;
  } else if (s.kind === "TURBO") {
    a.turboT = ITEM.turboTime * t;
    a.boostCool = 0;
  } else if (s.kind === "SHIELD")
    a.shield = max(a.shield, ITEM.shield * p * a.mods.shell);
  else if (s.kind === "RAGE") a.rageT = ITEM.rageTime * t;
  a.hp = min(a.maxHp, a.hp + a.mods.itemHeal);
  a.power = min(POWER.max, a.power + a.mods.itemPower);
  if (!(sim && a.mods.serve && sim.random() < a.mods.serve)) a.bag[i] = null;
  if (sim) sim.emit("use", a, null, s.kind, s.tier);
  return true;
}
// Takes what lies on the ground if there is room, or if it beats what the
// skater holds of the same kind. `swap` trades the weapon or item in hand.
export function take(a, d, swap, sim) {
  const weapon = isWeapon(d.type),
    from = weapon ? 1 : BAG.weapons,
    to = weapon ? BAG.weapons : BAG.weapons + BAG.items;
  // Another copy of your own weapon is only worth its uses, unless it is better.
  const own = a.bag[0];
  if (weapon && own && own.kind === d.type && d.tier <= own.tier) {
    if (own.uses === own.max || busy(a)) return false;
    own.uses = own.max;
    own.cool = 0;
    sync(a);
    return true;
  }
  let at = -1;
  for (let i = from; i < to; i++) {
    const s = a.bag[i];
    if (weapon && s && s.kind === d.type) {
      // Same weapon: keep the better one, or refill a used one.
      if (d.tier < s.tier || (d.tier === s.tier && s.uses === s.max))
        return false;
      at = i;
      break;
    }
    if (!s && at < 0) at = i;
  }
  if (at < 0) {
    if (!swap) return false;
    at = weapon ? (a.hand > 0 ? a.hand : 1) : from;
  }
  if (weapon && busy(a)) return false;
  a.bag[at] = newSlot(a, d.type, d.tier);
  // Hold a new weapon at once unless a better one is already in hand.
  const h = a.bag[a.hand];
  if (weapon && (a.hand === at || !h || !h.uses || h.tier <= d.tier))
    a.hand = at;
  sync(a);
  return true;
}
export function spend(a, sim) {
  const i = a.hand,
    s = a.bag[i];
  if (!s) return;
  s.uses--;
  if (s.uses <= 0) {
    if (s.own) s.cool = BAG.recharge * a.mods.recharge;
    else a.bag[i] = null;
    // Reach for the best weapon left; an empty own weapon stays selected.
    let best = 0;
    for (let k = 0; k < BAG.weapons; k++) {
      const q = a.bag[k],
        b = a.bag[best];
      if (q && q.uses > 0 && (!b || !b.uses || q.tier > b.tier)) best = k;
    }
    a.hand = best;
    if (!a.shot.live) sim.emit("break", a, null, s.kind);
  }
  sync(a);
}
export function bagTick(a, I, dt, sim) {
  const own = a.bag[0];
  if (own && own.cool > 0 && (own.cool -= dt) <= 0) {
    own.cool = 0;
    own.uses = own.max;
    sync(a);
    sim.emit("recharged", a, null, own.kind);
  }
  if (I.slot > 0)
    I.slot <= BAG.weapons
      ? equip(a, I.slot - 1, sim)
      : useItem(a, I.slot - 1, sim);
  if (I.next) nextWeapon(a, sim);
  if (I.quick)
    for (let i = BAG.weapons; i < BAG.weapons + BAG.items; i++)
      if (useItem(a, i, sim)) break;
  if (I.drop) drop(a, a.hand, sim);
}
