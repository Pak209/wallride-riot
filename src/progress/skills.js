import { ALL } from "./moves.js";
// Skill trees. Three shared branches plus one that belongs to each skater.
// Part way down, every branch forks into two specialist paths. A skater can
// follow one of the two; going back on that choice costs volts.
// A skill either changes numbers (`mod`), or unlocks a cosmetic (`gives`).
// `needs`: the move it improves, which has to be won first (moves.js).
const s = (id, name, text, cost, mod, gives = null, needs = "") => ({
  id,
  name,
  text,
  cost,
  mod,
  gives,
  needs,
});
export const BRANCHES = [
  {
    id: "ride",
    name: "Ride",
    skills: [
      s("wheels", "Quick wheels", "Reach top speed 12% faster", 1, {
        accel: 1.12,
      }),
      s("tank", "Bigger tank", "Holds 50% more rocket fuel", 1, {
        tank: 1.5,
      }),
      s(
        "spring",
        "High spring",
        "Boosted jump goes higher",
        2,
        { leap: 1.09 },
        null,
        "leap",
      ),
      s(
        "grip",
        "Wall runner",
        "Ride walls 35% longer",
        2,
        { wall: 1.35 },
        null,
        "ride",
      ),
      s(
        "comet",
        "Comet trail",
        "Unlocks a cosmetic trail",
        1,
        null,
        "trail:comet",
      ),
      s(
        "wind",
        "Second wind",
        "One more air dash",
        3,
        { dashes: 1 },
        null,
        "second",
      ),
      s(
        "sky",
        "Sky jump",
        "Boosted jump in mid-air: Shift + Space",
        4,
        { skyLeap: true },
        null,
        "leap",
      ),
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
const path = (id, name, text, skills) => ({ id, name, text, skills });
const PATHS = {
  ride: [
    path("ride-air", "Skywalker", "Stay up longer and hit from above", [
      s("glide", "Glide", "Hold Space while falling to float", 2, {
        glide: true,
      }),
      s("hawk", "Hawk", "Hits in the air deal 15% more damage", 2, {
        airDamage: 1.15,
      }),
      s("soft", "Soft wheels", "Landing from a height gives 8 power", 3, {
        landPower: 8,
      }),
      s("cloud", "Cloud step", "A wallride makes boost ready again", 5, {
        cloud: true,
      }),
    ]),
    path("ride-rail", "Rail runner", "Turn speed into power", [
      s("grease", "Greased", "Grind 15% faster", 2, { grind: 1.15 }),
      s(
        "spark",
        "Live wire",
        "Rails and walls give 40% more power and fuel",
        2,
        {
          linePower: 1.4,
        },
      ),
      s("ram", "Freight train", "Speed adds 50% more to your hits", 3, {
        speedHit: 1.5,
      }),
      s("exit", "Hot exit", "Jumping off a rail gives 2 seconds of turbo", 5, {
        railTurbo: 2,
      }),
    ]),
  ],
  fight: [
    path("fight-break", "Breaker", "Smash guards and finish fights", [
      s("crush", "Guard crusher", "Blocked hits do double damage", 2, {
        chip: 2,
      }),
      s("plaster", "Plasterer", "Wall splats do double damage", 2, {
        splat: 2,
      }),
      s("anvil", "Anvil", "Heavy attacks deal 12% more damage", 3, {
        heavy: 1.12,
      }),
      s("closer", "Closer", "35% more damage to rivals under 30% health", 5, {
        closer: 1.35,
      }),
    ]),
    path("fight-guard", "Counter", "Let them swing, then answer", [
      s("window", "Steady eye", "Parry window is 30% longer", 2, {
        parry: 1.3,
      }),
      s("brace", "Brace", "Take half the damage while guarding", 2, {
        guard: 0.5,
      }),
      s("riposte", "Riposte", "Counters deal 40% more damage", 3, {
        riposte: 1.4,
      }),
      s("mirror", "Mirror", "Every parry heals 10", 5, { parryHeal: 10 }),
    ]),
  ],
  gear: [
    path("gear-arms", "Arsenal", "Get more from every weapon", [
      s("edge", "Sharp end", "Weapons deal 10% more damage", 2, {
        weapon: 1.1,
      }),
      s("thrift", "Light touch", "25% of weapon hits cost no use", 2, {
        thrift: 0.25,
      }),
      s("sap", "Power drain", "Weapon hits take 8 power from a rival", 3, {
        sap: 8,
      }),
      s(
        "last",
        "Last swing",
        "A close weapon's last use hits twice as hard",
        5,
        {
          lastUse: 2,
        },
      ),
    ]),
    path("gear-chem", "Chemist", "Get more from every power-up", [
      s("sip", "Refreshing", "Every power-up also heals 8", 2, { itemHeal: 8 }),
      s("plate", "Thick shell", "Shells are 40% stronger", 2, { shell: 1.4 }),
      s("fizz", "Fizz", "Every power-up also gives 15 power", 3, {
        itemPower: 15,
      }),
      s("serve", "Second serving", "35% chance to keep a power-up you use", 5, {
        serve: 0.35,
      }),
    ]),
  ],
};
const ownPaths = (force, flow) => [
  path("own-force", force, "A special that ends the argument", [
    s("daze", "Big finish", "Special stuns rivals 40% longer", 3, {
      sigStun: 1.4,
    }),
    s("refund", "Momentum", "Landing your special returns 20 power", 4, {
      sigRefund: 20,
    }),
  ]),
  path("own-flow", flow, "A special that keeps you standing", [
    s("mend", "Second skin", "Landing your special heals 6", 3, {
      sigHeal: 6,
    }),
    s(
      "ghost",
      "Untouchable",
      "A third of a second more safety as your special starts",
      4,
      {
        sigSafe: 0.35,
      },
    ),
  ]),
];
const OWN_PATHS = [
  ownPaths("Lightning", "Slip"),
  ownPaths("Wrecking ball", "Iron wall"),
  ownPaths("Whirlwind", "Feather"),
  ownPaths("Showstopper", "Smoke"),
];
export const FORK = 3; // skills of a branch to learn before it forks
export const treeOf = (id) => [...BRANCHES, OWN[id]];
const forks = [0, 1, 2, 3].map((id) =>
  treeOf(id).map((root) => {
    const two = root.id === "own" ? OWN_PATHS[id] : PATHS[root.id];
    const own = two.map((p) => ({ ...p, root }));
    own[0].other = own[1];
    own[1].other = own[0];
    return own;
  }),
);
export const pathsOf = (id, root) => forks[id][treeOf(id).indexOf(root)];
// Branches first: a path is only open once its branch is far enough along.
export const allOf = (id) => [...treeOf(id), ...forks[id].flat()];
const has = (avatar, branch, i) =>
  avatar.skills.includes(branch.id + "." + branch.skills[i].id);
export const taken = (avatar, branch) => has(avatar, branch, 0);
export const isOpen = (avatar, branch) =>
  !branch.root ||
  (has(avatar, branch.root, FORK - 1) && !taken(avatar, branch.other));
// Skills in a branch open in order, so each branch is a path to its last one.
// `can`: the moves that are won. "unwon" is next in line but for its move.
export function status(avatar, branch, i, can = ALL) {
  if (has(avatar, branch, i)) return "owned";
  if (branch.root && taken(avatar, branch.other)) return "closed";
  if (!isOpen(avatar, branch) || (i && !has(avatar, branch, i - 1)))
    return "locked";
  const { needs } = branch.skills[i];
  if (needs && !can[needs]) return "unwon";
  return avatar.points >= branch.skills[i].cost ? "ready" : "short";
}
