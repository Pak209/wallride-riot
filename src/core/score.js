// Points. Listens to the events the simulation already emits, so no rule has
// to know about scoring. Tricks build a line that is multiplied by flow and
// banked on a calm landing; being knocked down loses it. Hits pay at once.
import { SCORE, TRICKS, REWARD_HYPE, JAM } from "./config.js";
import { max } from "./math.js";

export const newTally = () => ({
  trick: 0,
  combat: 0,
  goal: 0,
  bonus: 0,
  line: 0,
  mult: 1,
  seen: new Map(), // repeats inside one line pay less
  swings: 0,
  parries: 0,
  splats: 0,
  tags: 0,
  loot: 0,
  taken: 0,
  air: 0,
  top: 0,
  bestLine: 0,
  chain: 0,
  purse: 0, // volts picked up on the way
  xp: 0, // extra XP from rushes
  rushes: 0,
});
export const total = (t) => Math.round(t.trick + t.combat + t.goal + t.bonus);
// Hype doubles everything but the closing bonuses. The training course's guide
// (holo 2) shows moves and scores nothing.
export function pay(sim, a, kind, label, n) {
  if (a.holo === 2) return;
  if (a.hypeT > 0 && kind !== "bonus") n *= REWARD_HYPE;
  n = Math.round(n);
  if (!n) return;
  a.tally[kind] += n;
  a.score = total(a.tally);
  sim.emit("points", a, null, label, n);
}
// Rivals in a Trick Jam are marked down where the difficulty says so.
const worth = (sim, a) =>
  a.bot && sim.script?.jam ? (JAM.rivals[sim.level.id] ?? 1) : 1;
function trick(sim, a, name) {
  const t = a.tally,
    key = name.startsWith("Wall chain") ? "Wall chain" : name,
    base = key in TRICKS ? TRICKS[key] : 50, // signature moves
    n = t.seen.get(key) || 0;
  t.seen.set(key, n + 1);
  t.line += (base * worth(sim, a)) / (1 + n * 0.5);
  t.mult = max(t.mult, a.flow);
}
export function bank(sim, a) {
  const t = a.tally,
    n = t.line * t.mult;
  if (n >= 1) {
    t.bestLine = max(t.bestLine, Math.round(n));
    pay(sim, a, "trick", "Line x" + t.mult, n);
  }
  t.line = 0;
  t.mult = 1;
  t.seen.clear();
}
function bail(sim, b) {
  const t = b.tally;
  if (t.line * t.mult >= 100) sim.emit("bail", b, null, null, t.line * t.mult);
  t.line = 0;
  t.mult = 1;
  t.seen.clear();
}
function endChain(sim, a) {
  const n = a.tally.chain;
  a.tally.chain = 0;
  if (n >= 3) pay(sim, a, "combat", n + " hit combo", n * SCORE.comboEnd);
}
export function scoreEvent(sim, type, a, b, data, n) {
  if (!a || !a.tally) return;
  if (type === "trick") trick(sim, a, data);
  else if (type === "hit" || type === "ko") {
    a.tally.chain = a.combo;
    pay(
      sim,
      a,
      "combat",
      "Hit",
      n * SCORE.hit * (1 + (a.combo - 1) * SCORE.combo),
    );
    if (data.up >= 7) pay(sim, a, "combat", "Launch", SCORE.launch);
    if (b !== a) {
      b.tally.taken += n;
      if (type === "ko" || b.tumble) bail(sim, b);
    }
    if (type === "ko" && b !== a) {
      pay(sim, a, "combat", "Knockout", SCORE.ko);
      if (data.id === "finisher")
        pay(sim, a, "combat", "Finisher", SCORE.finisher);
    }
  } else if (type === "splat") {
    a.tally.splats++;
    if (a !== b) pay(sim, a, "combat", "Wall splat", SCORE.splat);
  } else if (type === "parry" || type === "perfect") {
    a.tally.parries++;
    pay(
      sim,
      a,
      "combat",
      type === "parry" ? "Parry" : "Perfect parry",
      SCORE[type],
    );
  } else if (type === "slip") pay(sim, a, "combat", "Slip", SCORE.slip);
  else if (type === "swing") a.tally.swings++;
  else if (type === "tag") {
    a.tally.tags++;
    pay(
      sim,
      a,
      "goal",
      b ? "Tag stolen" : "Tag",
      SCORE.tag + (b ? SCORE.steal : 0),
    );
  } else if (type === "wipeout") bail(sim, a);
  else if (type === "pickup") a.tally.loot++;
  else if (type === "land" && a.airT > SCORE.bigAir) {
    a.tally.line += a.airT * SCORE.air;
    a.tally.mult = max(a.tally.mult, a.flow);
  }
}
export function scoreTick(sim, a, dt) {
  const t = a.tally;
  if (a.mode === "grind") t.line += SCORE.grind * worth(sim, a) * dt;
  else if (a.mode === "wall") t.line += SCORE.wall * worth(sim, a) * dt;
  if (a.mode === "air") t.air += dt;
  t.top = max(t.top, a.speed);
  if (t.chain && !a.comboT) endChain(sim, a);
  // Flow starts to fade after a few seconds on flat ground: the line is over.
  if (t.line && a.mode === "ground" && !a.sliding && !a.stun && a.flow < t.mult)
    bank(sim, a);
}
// Closing bonuses, paid once when the match ends.
// `bonus`: whether health and time count. Not for a chapter that was lost.
export function settle(sim, a, bonus = true) {
  if (a.hp > 0) {
    endChain(sim, a);
    bank(sim, a);
    if (bonus) pay(sim, a, "bonus", "Health", Math.ceil(a.hp) * SCORE.health);
  }
  if (bonus)
    pay(sim, a, "bonus", "Time", (a.hp > 0 ? sim.time : a.outAt) * SCORE.alive);
}
export const payWin = (sim, a) => pay(sim, a, "bonus", "Victory", SCORE.win);
// 1 for the winner, then whoever is still rolling by score, then the others by
// how long they lasted.
export function placeOf(sim, a) {
  if (a === sim.winner) return 1;
  const ahead = (b) =>
    b === sim.winner ||
    (b.hp > 0
      ? !(a.hp > 0) || b.score > a.score
      : !(a.hp > 0) && b.outAt > a.outAt);
  return max(
    2,
    1 + sim.team.filter((b) => b !== a && b.holo !== 2 && ahead(b)).length,
  );
}
export const GRADES = ["D", "C", "B", "A", "S", "S+"];
export function grade(score) {
  let g = 0;
  while (g < SCORE.grades.length && score >= SCORE.grades[g]) g++;
  return GRADES[g];
}
