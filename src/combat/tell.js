// When a heavy blow lands, for the ring that warns of it: src/effects/tell.js.
import { COMBAT } from "../core/config.js";
import { max, min } from "../core/math.js";
// Is this skater winding one up? Foes only, and not the training course's
// guide: he aims none at the player.
export const told = (a) =>
  a.bot &&
  a.holo !== 2 &&
  a.hp > 0 &&
  !!a.move &&
  !!a.move.heavy &&
  a.mt < a.move.w;
// Seconds until it lands. A charged blow waits.
export const lands = (a) => (a.move.w - a.mt) / (a.windup || 1);
// How far open the ring is: 1 as the blow is wound up, 0 from the moment on
// at which a tap is a perfect parry.
export const open = (a) =>
  max(
    0,
    min(
      1,
      (lands(a) - COMBAT.perfect) /
        max(0.01, a.move.w / (a.windup || 1) - COMBAT.perfect),
    ),
  );
