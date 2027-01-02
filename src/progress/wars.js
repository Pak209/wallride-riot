// Coil Duels: who dares you, what is on the table, and who takes it home.
// Pure functions over the save, like the rest of src/progress.
import { WAR } from "../core/config.js";
import { combine } from "./mods.js";
import { MAPS } from "../maps/index.js";
import { PARTS, STOCK, isPart, COPIES } from "./parts.js";
import { spare, gainPart } from "./save.js";
import { filled, noStats, pointsAt, statMods } from "./stats.js";

// The regulars. `fit` is what they skate on; what they bet comes off it.
export const RIVALS = [
  {
    name: "Tick",
    crew: "Night Shift",
    arena: "district",
    kind: "ace",
    look: { finish: "neon", trail: "dusk" },
    bodies: [0, 2, 3, 1],
    fit: { wheels: "slicks", motor: "jets" },
    say: "Nice Coils. They will look better on me.",
  },
  {
    name: "Mudlark",
    crew: "Low Tide",
    arena: "drain",
    kind: "ace",
    look: { finish: "toxic", trail: "venom" },
    bodies: [1, 3, 0, 2],
    fit: { frame: "girder", boots: "hammers" },
    say: "Things that fall down here belong to me.",
  },
  {
    name: "Little Bell",
    crew: "White Bell",
    arena: "shrine",
    kind: "ace",
    look: { finish: "frost", trail: "mint" },
    bodies: [2, 0, 3, 1],
    fit: { frame: "feather", boots: "springs" },
    say: "I will ring once when it is over.",
  },
  {
    name: "Rivet",
    crew: "Iron Crown",
    arena: "harbor",
    kind: "ace",
    look: { finish: "lava", trail: "ember" },
    bodies: [1, 0, 3, 2],
    fit: { wheels: "climbers", motor: "coolers" },
    say: "I count parts. You are one short, you just do not know it.",
  },
  {
    name: "Halogen",
    crew: "Night Shift",
    arena: "dome",
    kind: "ace",
    look: { finish: "chrome", trail: "gilt" },
    bodies: [0, 3, 2, 1],
    fit: { wheels: "slicks", motor: "storm", boots: "springs" },
    say: "Blink and your motor is gone.",
  },
  {
    name: "Undertow",
    crew: "Low Tide",
    arena: "metro",
    kind: "ace",
    look: { finish: "shadow", trail: "venom" },
    bodies: [3, 1, 0, 2],
    fit: { wheels: "tarmac", frame: "girder", boots: "hammers" },
    say: "You can keep the laces.",
  },
  {
    name: "Paper Crane",
    crew: "White Bell",
    arena: "playhouse",
    kind: "ace",
    look: { finish: "sakura", trail: "mint" },
    bodies: [2, 3, 0, 1],
    fit: { frame: "feather", motor: "coolers", boots: "cloudstep" },
    say: "I have not touched the ground all week.",
  },
  {
    name: "Signalman",
    crew: "Iron Crown",
    arena: "parking",
    kind: "ace",
    look: { finish: "lava", trail: "ember", aura: "embers" },
    bodies: [3, 0, 1, 2],
    fit: { wheels: "climbers", frame: "tramline", motor: "jets" },
    say: "Three floors, one way out. Your frame stays here.",
  },
];
const rare = (r) => Object.values(r.fit).some((id) => PARTS[id].worth > 1);

// The same number always gives the same three dares: opening the screen again
// does not shuffle them, only a finished war does.
const dice = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const draw = (list, random) =>
  list.splice(Math.floor(random() * list.length), 1)[0];

// How good the rivals are: they go by your skater's level alone. Beating one of them
// does not make the others better (docs/CROSSOVER-LEGAL.md).
export function rankFor(s, id) {
  const a = s.avatars[id];
  return Math.min(WAR.rankMax, WAR.rank + (a.level - 1) * WAR.perLevel);
}
// Three dares: two for a common part, one for a rare one.
export function offers(s, id) {
  const random = dice(7919 * (s.wars.won + s.wars.lost) + 104729),
    plain = RIVALS.filter((r) => !rare(r)),
    top = RIVALS.filter(rare),
    base = rankFor(s, id);
  return [draw(plain, random), draw(plain, random), draw(top, random)].map(
    (r, i) => {
      const fits = Object.values(r.fit).filter(
        (q) => PARTS[q].worth === (i === 2 ? 2 : 1),
      );
      // Rather something you have not got yet.
      const fresh = fits.filter((q) => !s.parts[q]),
        part = draw(fresh.length ? fresh : fits, random);
      return {
        rival: r,
        part,
        needs: PARTS[part].worth,
        rank: Math.min(1, Math.max(0, base + WAR.steps[i])),
        level: WAR.names[i],
        // As many points as your skater has, one to each in turn.
        stats: filled(noStats(), pointsAt(s.avatars[id].level)),
      };
    },
  );
}
export const worthOf = (stake) =>
  stake.reduce((n, id) => n + PARTS[id].worth, 0);
// May these parts (a list, twice the same for two copies) be put up for it?
export function canStake(s, offer, stake) {
  if (!stake.length || stake.length > WAR.stakes) return false;
  for (const id of stake)
    if (!isPart(id) || spare(s, id) < stake.filter((q) => q === id).length)
      return false;
  return worthOf(stake) >= offer.needs;
}
// Puts the parts on the table. They leave the save at once, so walking away
// from a war that goes badly does not bring them back.
export function openWar(s, offer, stake) {
  if (s.war || !canStake(s, offer, stake)) return false;
  for (const id of stake) if (!--s.parts[id]) delete s.parts[id];
  s.war = { mine: [...stake], theirs: offer.part, rival: offer.rival.name };
  s.wars.left = [];
  return true;
}
// Ends it. Returns what changed hands: { won, got, lost, volts }.
export function closeWar(s, won) {
  const w = s.war;
  if (!w) return null;
  s.war = null;
  won ? s.wars.won++ : s.wars.lost++;
  if (!won) return { won, got: [], lost: w.mine, volts: 0 };
  for (const id of w.mine) gainPart(s, id);
  // A tenth copy of the same part is paid out.
  const kept = gainPart(s, w.theirs),
    volts = kept ? 0 : WAR.payout;
  s.volts += volts;
  return { won, got: kept ? [w.theirs] : [], lost: [], volts };
}
// The foe that the simulation is given for a dare.
export const foeOf = ({ rival: r, stats = noStats() }) => ({
  kind: r.kind,
  name: r.name,
  bodies: r.bodies,
  look: r.look,
  fit: r.fit,
  hp: WAR.hp,
  mods: combine([...modsOf(r.fit), ...statMods(stats), { damage: WAR.damage }]),
});
export const modsOf = (fit) => Object.values(fit).map((id) => PARTS[id].mod);
export const arenaOf = (o) => MAPS.find((m) => m.id === o.rival.arena).name;
export const nameOfPart = (id) => PARTS[id].name;
export const slotName = (slot, id) => (id ? PARTS[id] : STOCK[slot]).name;
export { COPIES };
