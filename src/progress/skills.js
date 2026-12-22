// Skill trees. Three shared branches plus one that belongs to each skater.
// A skill either changes numbers (`mod`), or unlocks a cosmetic (`gives`).
const s = (id, name, text, cost, mod, gives = null) => ({
  id,
  name,
  text,
  cost,
  mod,
  gives,
});
export const BRANCHES = [
  {
    id: "ride",
    name: "Ride",
    skills: [
      s("wheels", "Quick wheels", "Reach top speed 12% faster", 1, {
        accel: 1.12,
      }),
      s("tank", "Long boost", "Boost uses 25% less power", 1, {
        boostCost: 0.75,
      }),
      s("spring", "High spring", "Boosted jump goes higher", 2, { leap: 1.09 }),
      s("grip", "Wall runner", "Ride walls 35% longer", 2, { wall: 1.35 }),
      s(
        "comet",
        "Comet trail",
        "Unlocks a cosmetic trail",
        1,
        null,
        "trail:comet",
      ),
      s("wind", "Second wind", "One more air dash", 3, { dashes: 1 }),
      s("sky", "Sky jump", "Boosted jump in mid-air: Shift + Space", 4, {
        skyLeap: true,
      }),
    ],
  },
  {
    id: "fight",
    name: "Fight",
    skills: [
      s("hard", "Hard hitter", "Deal 6% more damage", 1, { damage: 1.06 }),
      s("skin", "Thick skin", "12 more health", 1, { hp: 12 }),
      s("flow", "Relentless", "Every hit gives more power", 2, {
        comboPower: 2,
      }),
      s("counter", "Long memory", "50% more time to counter", 2, {
        counter: 1.5,
      }),
      s(
        "burst",
        "Shatter",
        "Unlocks a cosmetic knockout burst",
        1,
        null,
        "ko:shatter",
      ),
      s("quake", "Ground pound", "Air slams reach 50% wider", 3, {
        slam: true,
      }),
      s("drain", "Second breath", "A knockout heals 25", 4, { drain: 25 }),
    ],
  },
  {
    id: "gear",
    name: "Gear",
    skills: [
      s("long", "Slow burn", "Power-ups last 30% longer", 1, { itemTime: 1.3 }),
      s("magnet", "Magnet", "Pick things up from further away", 1, {
        magnet: 1.2,
      }),
      s("quick", "Quick fix", "Your own weapon recharges 35% sooner", 2, {
        recharge: 0.65,
      }),
      s("care", "Careful hands", "Three more uses from every weapon", 2, {
        uses: 3,
      }),
      s(
        "inkset",
        "Ink finish",
        "Unlocks a cosmetic manga finish",
        1,
        null,
        "finish:ink",
      ),
      s("head", "Head start", "Begin each match with an Energy can", 3, {
        head: true,
      }),
      s("lucky", "Lucky find", "35% chance a pickup is one tier better", 4, {
        lucky: 0.35,
      }),
    ],
  },
];
const own = (name, last) => ({
  id: "own",
  name,
  skills: [
    s("cheap", "Practised", "Special costs 10 less power", 2, { sigCost: 10 }),
    s("strong", "Heavy version", "Special deals 25% more damage", 3, {
      sigPower: 1.25,
    }),
    s("last", last[0], last[1], 5, { ultimate: true }),
  ],
});
export const OWN = [
  own("Quick weave", ["Slipstream", "Special also gives 3 seconds of turbo"]),
  own("Double shove", ["Bulwark", "Special also gives a 25 point shell"]),
  own("Glide sweep", ["Updraft", "Special also resets dashes and boost"]),
  own("Twist kick", ["Encore", "Special also heals 12"]),
];
export const treeOf = (id) => [...BRANCHES, OWN[id]];
// Skills in a branch open in order, so each branch is a path to its last one.
export function status(avatar, branch, i) {
  const q = branch.skills[i];
  if (avatar.skills.includes(branch.id + "." + q.id)) return "owned";
  if (i && !avatar.skills.includes(branch.id + "." + branch.skills[i - 1].id))
    return "locked";
  return avatar.points >= q.cost ? "ready" : "short";
}
