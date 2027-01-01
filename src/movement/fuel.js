// The rocket's tank. Boost and the boosted jump burn it; power pays for moves.
import { FUEL, START, ITEM } from "../core/config.js";
import { min, max } from "../core/math.js";

export const tankOf = (a) =>
  (a.can.boost ? FUEL.tank : START.tank) * a.mods.tank;
export function refuel(a, n) {
  a.fuel = min(tankOf(a), a.fuel + n);
  if (a.fuel >= FUEL.dry) a.dry = false;
}
// Turbo wheels need no fuel and no rest.
export const canBoost = (a) =>
  a.turboT > 0 || (a.fuel > 0 && !a.dry && !(a.boostCool > 0));
// True if that was the last of it.
function spend(a, n) {
  a.burntT = FUEL.rest;
  a.fuel = max(0, a.fuel - n);
  return !a.fuel && !a.dry && (a.dry = true);
}
export function burn(a, n, sim) {
  if (spend(a, n)) sim.emit("dry", a);
}
// Once a tick, after the skater has moved. `lit`: the rocket was on.
export function fuelTick(a, lit, dt, sim) {
  if (lit && !(a.turboT > 0)) burn(a, FUEL.burn * a.prof.boostCost * dt, sim);
  if (a.lift > 0) a.lift = max(0, a.lift - dt);
  const line =
    a.mode === "wall" && a.vy < 2
      ? FUEL.wall * a.mods.linePower
      : a.mode === "grind"
        ? FUEL.grind * a.mods.linePower
        : a.sliding
          ? FUEL.slide
          : 0;
  const rest = a.burntT > 0 ? 0 : FUEL.refill * a.mods.refill * a.comeback;
  refuel(a, (line + rest + (a.energyT > 0 ? ITEM.energyGain : 0)) * dt);
}
