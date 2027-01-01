// The fighting style of each skater: a move of their own in three tiers. The move
// comes out of a blow that landed (Attack, then Guard), the finisher out of the
// move (Attack again). A level opens a tier and a feat in a fight wins it. No tier
// does more damage than the blows it stands in for: STYLES.md.
export const TIERS = [
  { level: 5, feat: "chase", need: 3 },
  { level: 12, feat: "clean", need: 5 },
  { level: 20, feat: "win", need: 8 },
];
export const FEATS = {
  chase: "Launch a rival and hit them in the air, 3 times in one fight",
  clean: "Land your style move 5 times without being hit in between",
  win: "Win a fight in which your style move lands 8 times",
};
// What a tier brings skater `id`, with the path that is chosen.
export const styleName = (id, tier, way = 0) =>
  tier < 2
    ? STYLES[id].name
    : tier < 3
      ? STYLES[id].paths[way].name
      : STYLES[id].end.name;
const path = (id, name, text, move) => ({ id, name, text, move });
export const STYLES = [
  {
    name: "Slip behind",
    text: "Roll round them and hit from the back",
    move: "slip",
    paths: [
      path(
        "lightning",
        "Lightning",
        "Three quick hands on the way",
        "slipFast",
      ),
      path("slip", "Slip", "The next blow at you misses", "slipVeil"),
    ],
    end: { name: "Short circuit", text: "A flurry that ends in a launch" },
    moves: ["circuit"],
  },
  {
    name: "Shoulder in",
    text: "A shove that light hits cannot stop",
    move: "barge",
    paths: [
      path(
        "wreck",
        "Wrecking ball",
        "Throws them at the nearest wall",
        "wreck",
      ),
      path("iron", "Iron wall", "Heavy blows cannot stop it either", "bulwark"),
    ],
    end: { name: "Demolition", text: "After them, and into the ground" },
    moves: ["demolish"],
  },
  {
    name: "Lift off",
    text: "A rising kick that takes you both up",
    move: "lift",
    paths: [
      path("whirl", "Whirlwind", "Pulls everybody near into it", "whirl"),
      path("feather", "Feather", "Hang in the air a moment longer", "feather"),
    ],
    end: { name: "Skyfall", text: "Ride them down and bounce off" },
    moves: ["skyfall"],
  },
  {
    name: "Fake out",
    text: "Stops short, and opens any guard",
    move: "fake",
    paths: [
      path("show", "Showstopper", "A second, real blow follows", "fakeShow"),
      path("smoke", "Smoke", "You end up at their side", "fakeSmoke"),
    ],
    end: { name: "Curtain call", text: "A throw. It answers a blow with one" },
    moves: ["curtain"],
  },
];
// The move of skater `id` at this tier, 1 to 3, on path 0 or 1.
export const moveFor = (id, tier, way) =>
  tier > 1 ? STYLES[id].paths[way ? 1 : 0].move : STYLES[id].move;
export const endFor = (id) => STYLES[id].moves[0];
// The tier an avatar may win now: its level is there, its feat is not. Or null.
export const openTier = (a) => {
  const t = TIERS[a.style || 0];
  return t && a.level >= t.level ? t : null;
};
// Counts towards the feat of one fight, from the events of the match.
export class Feat {
  constructor(tier) {
    this.tier = tier; // of TIERS, or null
    this.n = 0;
    this.up = new Set(); // whoever the player has launched and not hit since
  }
  get done() {
    return !!this.tier && this.n >= this.tier.need;
  }
  // `me` is the player's skater. True if the count has changed.
  event({ type, a, b, data }, me) {
    if (!this.tier || this.done) return false;
    const was = this.n,
      { feat } = this.tier,
      landed = (type === "hit" || type === "ko") && a === me && data;
    if (feat === "chase") {
      if (landed && data.id === "upper") this.up.add(b);
      else if (landed && data.air && this.up.delete(b)) this.n++;
    } else {
      // A blow that hits more than once counts once.
      if (landed && data.style && data.style !== "end" && !this.twice(b, me))
        this.n++;
      if (
        feat === "clean" &&
        b === me &&
        (type === "hit" || type === "splat" || type === "ko")
      )
        this.n = 0;
    }
    return this.n !== was;
  }
  twice(b, me) {
    const key = me.moveCount;
    if (this.last === key) return true;
    this.last = key;
    return false;
  }
  // Is it won, now that the fight is over?
  over(won) {
    return this.done && (this.tier.feat !== "win" || won);
  }
}
