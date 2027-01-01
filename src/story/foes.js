// The crews of the story. A foe is one of the four skater bodies with its own
// habits, gear and colours. `rank` runs from 0 (first chapter) to 1 (last).
import { DYES, FREE } from "../progress/catalog.js";
import { FOE, STORY } from "../core/config.js";
import { PROFILES } from "../characters/profiles.js";
import { combine } from "../progress/mods.js";
import { max } from "../core/math.js";

const kind = (name, hint, traits, o = {}) => ({
  name,
  hint, // told once, when the first of its kind rolls in
  hp: 1,
  plate: 0,
  mods: {},
  gear: ["BAT"],
  bodies: [0, 1, 2, 3], // preferred looks, first free one is taken
  look: {},
  traits: {
    range: 3.4,
    heavy: 0.2,
    guard: 0.1,
    flank: 0.3,
    route: 0.2,
    retreat: 0,
    dodge: 0.2,
    ...traits,
  },
  ...o,
});
export const KINDS = {
  rookie: kind(
    "Rookie",
    "",
    { route: 0.1, dodge: 0.05 },
    {
      hp: 0.5,
      mods: { damage: 0.85 },
      look: { finish: "shadow" },
    },
  ),
  blocker: kind(
    "Blocker",
    "Blockers hide behind a guard. Break it with a charged heavy, or hit from behind",
    { guard: 0.8, turtle: 0.8, dodge: 0, heavy: 0.35 },
    {
      hp: 0.75,
      gear: ["STICK"],
      bodies: [3, 0, 2, 1],
      look: { finish: "frost", trail: "mint" },
    },
  ),
  slinger: kind(
    "Slinger",
    "Slingers shoot and back off. Boost to close in, or parry the shot",
    { kite: 13, dodge: 0.5, route: 0.1, flank: 0 },
    {
      hp: 0.55,
      gear: ["SLINGSHOT"],
      bodies: [2, 0, 3, 1],
      look: { finish: "toxic", trail: "venom" },
    },
  ),
  flyer: kind(
    "Flyer",
    "Flyers drop on you from above. Dodge the dive, then hit back",
    { route: 0.75, flank: 0.7, hop: 0.75, dodge: 0.45 },
    {
      hp: 0.65,
      mods: { dashes: 1, airDamage: 1.25 },
      gear: ["BOOMERANG"],
      bodies: [2, 3, 0, 1],
      look: { finish: "neon", trail: "dusk" },
    },
  ),
  brute: kind(
    "Brute",
    "Plating shrugs off light hits. Heavies crack it, a parry shatters it",
    { range: 3.8, heavy: 0.65, guard: 0.1, dodge: 0, flank: 0, route: 0 },
    {
      hp: 1.15,
      plate: 45,
      windup: 0.62, // big and slow: every blow can be read
      mods: { accel: 0.85 },
      gear: ["BAT", "STICK"],
      bodies: [1, 3, 0, 2],
      look: { finish: "lava", trail: "ember", aura: "embers" },
    },
  ),
  ace: kind(
    "Ace",
    "Aces do everything you do. Watch for the windup",
    {
      heavy: 0.35,
      guard: 0.3,
      dodge: 0.5,
      route: 0.4,
      flank: 0.6,
      parry: 0.05,
    },
    {
      hp: 1,
      mods: { comboPower: 2 },
      gear: ["STICK", "BAT", "KNUCKLES", "BOOMERANG"],
      bodies: [0, 3, 2, 1],
      look: { finish: "chrome", trail: "gilt" },
    },
  ),
};
// What a foe wears: the look of its kind, and over it its own `look` from
// chapters.js. That takes every kind of thing in the shop (COSMETICS in
// progress/catalog.js). As for a player, a colour for one part takes the paint of
// the kind off, unless the foe has a `finish` of its own.
export function foeLook(foe) {
  const own = foe.look || {},
    look = { ...KINDS[foe.kind].look, ...own };
  if (!own.finish && DYES.some((k) => own[k] && own[k] !== FREE[k]))
    look.finish = FREE.finish;
  return look;
}
export const mix = ([a, b], t) => a + (b - a) * t;
export function witsFor(rank) {
  return {
    react: mix(FOE.react, rank),
    parry: mix(FOE.parry, rank),
    aggression: mix(FOE.aggression, rank),
    damage: mix(FOE.damage, rank),
    attackers: max(1, FOE.attackers.filter((from) => rank >= from).length),
  };
}
// What `sim.place` needs to know about a foe that uses body `id`.
// `moves`: what its crew can do, if not everything.
export function foeBuild(foe, id, rank, random, ease = 0, moves = undefined) {
  const k = KINDS[foe.kind],
    hp =
      PROFILES[id].hp *
      k.hp *
      (foe.hp || 1) *
      mix(FOE.hp, rank) *
      (1 - STORY.easeHp * ease),
    wits = witsFor(Math.min(1, rank + (foe.boss ? 0.12 : 0))),
    gear = foe.gear || k.gear;
  wits.damage *= 1 - STORY.easeDamage * ease;
  return {
    mods: combine([
      k.mods,
      foe.mods || {},
      { hp: Math.round(hp) - PROFILES[id].hp },
    ]),
    loadout: {
      kind: gear[(random() * gear.length) | 0],
      tier: Math.round(rank * 1.5),
    },
    side: 1,
    moves,
    wits,
    traits: { ...k.traits, ...foe.traits },
    windup: mix(FOE.windup, rank) * (k.windup || 1),
    // The very first crew still falls for it.
    wise: rank > 0 ? Math.round(mix(FOE.wise, rank)) : 0,
    // Bosses know their body's style, more of it the later they come.
    style: foe.boss ? Math.min(3, Math.floor(rank * 3)) : 0,
    way: random() < 0.5 ? 0 : 1,
    plate: Math.round(foe.plate ?? k.plate * mix([0.8, 1.2], rank)),
    foe,
  };
}
