// Numbers that skills and skate parts may change. The defaults change nothing, so
// tests and bots without a build play exactly as the base game.
export const BASE = {
  damage: 1,
  force: 1, // of every blow, from the stat sheet: fractions are kept, see hit()
  armor: 1, // share of a blow that is felt
  hp: 0,
  top: 1,
  grip: 1,
  weight: 1, // how hard it is to knock somebody away
  accel: 1,
  boost: 1,
  boostCost: 1,
  tank: 1, // rocket fuel
  refill: 1,
  leap: 1,
  leapCool: 0,
  dashes: 0,
  wall: 1,
  skyLeap: false,
  counter: 1,
  slam: false,
  drain: 0,
  comboPower: 0,
  itemTime: 1,
  recharge: 1,
  uses: 0,
  magnet: 0,
  head: false,
  lucky: 0,
  sigCost: 0,
  sigPower: 1,
  ultimate: false,
  // Specialist paths.
  glide: false,
  airDamage: 1,
  landPower: 0,
  cloud: false,
  grind: 1,
  linePower: 1,
  speedHit: 1,
  railTurbo: 0,
  chip: 1,
  splat: 1,
  heavy: 1,
  closer: 1,
  parry: 1,
  guard: 1,
  riposte: 1,
  parryHeal: 0,
  weapon: 1,
  thrift: 0,
  sap: 0,
  lastUse: 1,
  itemHeal: 0,
  shell: 1,
  itemPower: 0,
  serve: 0,
  sigStun: 1,
  sigRefund: 0,
  sigHeal: 0,
  sigSafe: 0,
};
// Multipliers multiply, amounts add, switches turn on.
const TIMES = new Set(Object.keys(BASE).filter((k) => BASE[k] === 1));
export function combine(list) {
  const m = { ...BASE };
  for (const o of list)
    for (const k in o) {
      if (!(k in BASE)) throw Error("Unknown modifier " + k);
      if (typeof BASE[k] === "boolean") m[k] ||= o[k];
      else if (TIMES.has(k)) m[k] *= o[k];
      else m[k] += o[k];
    }
  return m;
}
export const applyMods = (prof, m) => ({
  ...prof,
  hp: prof.hp + m.hp,
  top: prof.top * m.top,
  grip: prof.grip * m.grip,
  weight: prof.weight * m.weight,
  accel: prof.accel * m.accel,
  boostCost: prof.boostCost * m.boostCost,
  wall: prof.wall * m.wall,
  dashes: prof.dashes + m.dashes,
});
