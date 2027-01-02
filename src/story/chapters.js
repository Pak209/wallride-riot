// The story: a few chapters for each crew on its own ground, the last a boss.
// Beating that boss wins the move the crew is master of: see progress/moves.js.
// `say` lines are [speaker, text]. Speakers: "dez" (on the radio), "you", or
// a foe of the chapter by name.
import { CREW_LIST } from "./crews.js";
import { GANGS } from "../core/config.js";
import { WINNABLE } from "../progress/moves.js";
const f = (kind, name, o = {}) => ({ kind, name, ...o });
export const CREWS = Object.fromEntries(CREW_LIST.map((c) => [c.id, c.name]));
// What the boss of each crew has on their skates. Magnus took one of every kind.
const MOD = {
  ...Object.fromEntries(
    WINNABLE.map((m) => [CREW_LIST.find((c) => c.name === m.crew).id, m.mod]),
  ),
  harbor: "full",
};
// What the kinds of foe wear: it tells them apart, and the colours the crews.
const WORN = {
  rookie: {},
  blocker: { head: "lid" },
  slinger: { face: "goggles", back: "tube" },
  flyer: { head: "ears", back: "wings" },
  brute: { face: "mask" },
  ace: { face: "visor", back: "ribbons" },
};
// A foe in the clothes of crew `id`. A boss has paint of its own.
export const dressed = (foe, id) =>
  foe.boss
    ? { ...foe, look: { ...foe.look, mod: MOD[id] } }
    : {
        ...foe,
        look: {
          ...CREW_LIST.find((c) => c.id === id).wear,
          ...WORN[foe.kind],
          ...foe.look,
        },
      };
const LIST = [
  {
    id: "wheels",
    arena: "district",
    name: "New Coils",
    goal: { kind: "waves" },
    task: "Beat the Night Shift rookies",
    par: 75,
    waves: [
      [f("rookie", "Pim")],
      [f("rookie", "Dash"), f("rookie", "Otto")],
      [f("rookie", "Pim"), f("rookie", "Dash"), f("rookie", "Otto")],
    ],
    before: [
      [
        "dez",
        "You hear me? Good. Dez here. I fix Kick Coils, and tonight I fix your name.",
      ],
      [
        "dez",
        "Eight crews hold this city. Beat all eight and nobody tells us where to skate again.",
      ],
      ["Pim", "This is Night Shift ground. Turn around, new Coils."],
      ["you", "I just got here."],
    ],
    after: [["dez", "They ran. They will tell the others. That is the idea."]],
    gift: { volts: 150 },
  },
  {
    id: "post",
    arena: "district",
    name: "Rooftop post",
    // The first stretch of the arena's tour: streets, the expressway and up
    // onto the first roof of the skyline.
    goal: { kind: "race", gates: 13 },
    task: "Carry the parcel through 13 gates",
    par: 40,
    waves: [
      [f("flyer", "Swift")],
      [f("rookie", "Dash")],
      [f("rookie", "Otto")],
    ],
    before: [
      [
        "dez",
        "I need a parcel across the roofs. Follow the green light, and do not stop.",
      ],
      ["Swift", "Nice parcel. Mind if I drop in?"],
      [
        "dez",
        "Do not fight them if you can skate past them. Every gate buys you time.",
      ],
    ],
    after: [["dez", "Delivered. And the parcel? Bearings. For you."]],
    gift: { volts: 150, cosmetic: "trail:mint" },
  },
  {
    id: "rook",
    arena: "district",
    name: "Neon Rook",
    goal: { kind: "waves" },
    task: "Beat Neon Rook",
    par: 130,
    waves: [
      [
        f("ace", "Neon Rook", {
          boss: true,
          hp: 2.1,
          traits: { route: 0.55, flank: 0.8 },
          mods: { accel: 1.15 },
          look: { finish: "neon", trail: "dusk", aura: "static" },
          phases: [
            { say: "Fast enough for you?", turbo: 12 },
            {
              say: "Night Shift! With me!",
              turbo: 8,
              call: [f("rookie", "Dash"), f("rookie", "Otto")],
            },
          ],
        }),
      ],
    ],
    before: [
      ["Neon Rook", "So you are the one who keeps my rookies up at night."],
      ["you", "They were already up. You are called the Night Shift."],
      ["Neon Rook", "Funny. Let us see you be funny at full speed."],
      ["dez", "Rook never stops moving. Parry, and make them stop."],
    ],
    after: [
      ["Neon Rook", "Fine. You are fast now. But fast is not high."],
      [
        "dez",
        "One boss down. Level Zero is next door, in a car park. Do not laugh.",
      ],
    ],
    gift: { volts: 400, cosmetic: "aura:static" },
  },
  {
    id: "floors",
    arena: "parking",
    rank: 0.21,
    name: "Three floors up",
    // Up the ramps, across the bridge and round the top deck.
    goal: { kind: "race", gates: 12, start: 14, bonus: 4 },
    task: "Race through 12 gates to the top deck",
    par: 28,
    waves: [[f("flyer", "Spare")], [f("rookie", "Ticket")]],
    before: [
      [
        "dez",
        "Level Zero. They live in the car park, and they never take the ramp.",
      ],
      ["Spare", "Kick Coils, and you take the ramp? Up here we jump."],
      ["dez", "Then take the ramps, and take them fast. The clock is theirs."],
    ],
    after: [
      ["dez", "Top deck! Now they know your name up there."],
      ["dez", "Their leader never comes down. So you go up again."],
    ],
    gift: { volts: 200 },
  },
  {
    id: "attic",
    arena: "parking",
    rank: 0.24,
    name: "Attic",
    goal: { kind: "waves" },
    task: "Beat Attic",
    par: 130,
    waves: [
      [
        f("flyer", "Attic", {
          boss: true,
          hp: 2.6,
          gear: ["STICK"],
          bodies: [3, 2, 0, 1],
          traits: { route: 0.6, hop: 0.6, guard: 0.25 },
          mods: { airDamage: 0.9 },
          look: { finish: "frost", trail: "gilt", aura: "static" },
          phases: [
            {
              say: "You are still on the ground?",
              turbo: 8,
              call: [f("rookie", "Ticket")],
            },
            {
              say: "Everybody down here! Now!",
              shell: 30,
              call: [f("flyer", "Spare"), f("rookie", "Ticket")],
            },
          ],
        }),
      ],
    ],
    before: [
      ["Attic", "Three floors, and you rolled up every one. How sweet."],
      ["you", "I like the view on the way."],
      ["dez", "Attic drops on you from above. Dodge the dive, then hit back."],
    ],
    after: [
      ["Attic", "Hold your boost. Now jump, and do not let go. See? Higher."],
      [
        "dez",
        "Higher than that it does not go. So now we look under the street.",
      ],
    ],
    gift: { volts: 400 },
  },
  {
    id: "couriers",
    arena: "drain",
    name: "Courier down",
    goal: { kind: "drones", need: 5, time: 185 },
    task: "Smash 5 courier drones",
    par: 110,
    waves: [[f("slinger", "Newt"), f("rookie", "Silt")]],
    before: [
      [
        "dez",
        "Low Tide runs the storm drain. Their drones carry everything they steal.",
      ],
      ["dez", "Drop five of them. Watch the banks, they have a good eye."],
      ["Newt", "Smile for the slingshot."],
    ],
    after: [["dez", "Five boxes of my own tools. They stole my tools!"]],
    gift: { volts: 200, weapon: "SLINGSHOT" },
  },
  {
    id: "concrete",
    arena: "drain",
    name: "Wet concrete",
    goal: { kind: "waves" },
    task: "Break the Low Tide line",
    par: 150,
    waves: [
      [f("blocker", "Moss"), f("rookie", "Silt")],
      [f("blocker", "Moss"), f("slinger", "Newt")],
      [f("brute", "Barge"), f("rookie", "Silt"), f("rookie", "Reed")],
    ],
    before: [
      ["Moss", "Nobody gets past the wall."],
      ["you", "Walls are for riding."],
      ["dez", "They guard. So hit harder, or hit from behind."],
    ],
    after: [["dez", "That was the wall. What holds it up is bigger."]],
    gift: { volts: 200, cosmetic: "finish:toxic" },
  },
  {
    id: "sump",
    arena: "drain",
    name: "Old Sump",
    goal: { kind: "waves" },
    task: "Beat Old Sump",
    par: 140,
    waves: [
      [
        f("brute", "Old Sump", {
          boss: true,
          hp: 1.7,
          plate: 55,
          gear: ["BAT"],
          look: { finish: "toxic", trail: "venom", aura: "shadow" },
          phases: [
            {
              say: "Drown them!",
              call: [f("slinger", "Newt"), f("rookie", "Reed")],
            },
            { say: "Enough!", rage: 9, plate: true },
          ],
        }),
      ],
    ],
    before: [
      ["Old Sump", "I poured this concrete. I know every crack in it."],
      ["you", "Then you know how it breaks."],
      ["dez", "All that plating! Heavies crack it. A clean parry shatters it."],
    ],
    after: [
      ["Old Sump", "Heh. Forty years, and nobody rode it like that."],
      [
        "Old Sump",
        "You want the Iron Crown? You are on the wrong line. Ask the Last Train.",
      ],
    ],
    gift: { volts: 500, weapon: "KNUCKLES" },
  },
  {
    id: "platform",
    arena: "metro",
    rank: 0.485,
    name: "Mind the gap",
    goal: { kind: "race", gates: 12, start: 24, bonus: 5 },
    task: "Race through 12 gates before the line wakes up",
    par: 50,
    waves: [[f("flyer", "Token")], [f("rookie", "Transfer")]],
    before: [
      ["Token", "Last service left at one. You are on foot."],
      ["you", "I have wheels."],
      [
        "dez",
        "They ride the rails faster than any train did. Stay on the lights and do not stop to fight.",
      ],
    ],
    after: [
      ["dez", "You beat the timetable. Now the one who wrote it wants a word."],
    ],
    gift: { volts: 220, cosmetic: "trail:ember" },
  },
  {
    id: "vane",
    arena: "metro",
    rank: 0.515,
    name: "Conductor Vane",
    goal: { kind: "waves" },
    task: "Beat Conductor Vane",
    par: 150,
    waves: [
      [
        f("ace", "Conductor Vane", {
          boss: true,
          hp: 1.9,
          gear: ["STICK"],
          bodies: [3, 1, 0, 2],
          traits: { route: 0.5, flank: 0.6, guard: 0.35 },
          look: { finish: "lava", trail: "ember", aura: "embers" },
          phases: [
            { say: "Doors closing.", turbo: 10 },
            {
              say: "All change!",
              shell: 35,
              call: [f("flyer", "Token"), f("rookie", "Transfer")],
            },
          ],
        }),
      ],
    ],
    before: [
      ["Conductor Vane", "No ticket. No coat. No manners."],
      ["you", "No brakes either."],
      [
        "dez",
        "Vane comes at you like a train: straight, and on time. Step aside, then hit.",
      ],
    ],
    after: [
      [
        "Conductor Vane",
        "Lean in on a rail. Do not balance, push. Yes. Now you are on my line.",
      ],
      [
        "dez",
        "The line is ours. There is a crew up on the mountain, too. Bring a coat.",
      ],
    ],
    gift: { volts: 550, cosmetic: "aura:embers" },
  },
  {
    id: "paint",
    arena: "shrine",
    name: "Paint the mountain",
    // 250 s since the arena grew: with 220 a tag-chasing bot ran out of time
    // twice as often, mostly while leading.
    goal: { kind: "turf", time: 250 },
    task: "Hold five tags for 12 seconds",
    par: 130,
    waves: [[f("flyer", "Wren"), f("blocker", "Stone")]],
    before: [
      [
        "dez",
        "White Bell say this mountain is holy. It was a skate park when I was nine.",
      ],
      ["dez", "Put our colours on five spots and keep them there."],
      ["Wren", "Every mark you make, I will wash off."],
    ],
    after: [["dez", "Look at that. You can see it from the bus."]],
    gift: { volts: 250, cosmetic: "trail:blush" },
  },
  {
    id: "bell",
    arena: "shrine",
    name: "Hold the bell",
    goal: { kind: "crown", hold: 32, time: 170 },
    task: "Keep the crown for 32 seconds in all",
    par: 115,
    waves: [[f("flyer", "Wren"), f("blocker", "Stone"), f("ace", "Lark")]],
    before: [
      ["Lark", "The crown stays on the mountain. Those are the rules."],
      ["you", "Whose rules?"],
      ["dez", "Grab it and ride. One clean hit and they take it back."],
    ],
    after: [
      ["dez", "The bell rang. That only means one thing: Kaze is coming."],
    ],
    gift: { volts: 250, cosmetic: "finish:sakura" },
  },
  {
    id: "kaze",
    arena: "shrine",
    name: "Sister Kaze",
    goal: { kind: "waves" },
    task: "Beat Sister Kaze",
    par: 150,
    waves: [
      [
        f("ace", "Sister Kaze", {
          boss: true,
          hp: 1.7,
          gear: ["BOOMERANG"],
          bodies: [2, 3, 0, 1],
          traits: { parry: 0.16, guard: 0.5, hop: 0.5, dodge: 0.6 },
          mods: { parry: 1.3, dashes: 1 },
          look: { finish: "sakura", trail: "blush", aura: "petals" },
          phases: [
            { say: "You rush. I wait.", shell: 45, gear: "STICK" },
            {
              say: "Ring the bell.",
              heal: 0.12,
              call: [f("flyer", "Wren"), f("flyer", "Lark")],
            },
          ],
        }),
      ],
    ],
    before: [
      ["Sister Kaze", "You are loud. The mountain does not like loud."],
      ["you", "Then why build a bell?"],
      [
        "dez",
        "Kaze parries everything you mash. Wait for the swing, or dodge and counter.",
      ],
    ],
    after: [
      ["Sister Kaze", "You listened, at the end. Go. The gate is open."],
      ["dez", "You beat Kaze. Kaze! I am ordering a cake."],
    ],
    gift: { volts: 650, cosmetic: "aura:petals" },
  },
  {
    id: "recess",
    arena: "playhouse",
    rank: 0.745,
    name: "You are it",
    goal: { kind: "turf", time: 250 },
    task: "Hold five tags for 12 seconds",
    par: 130,
    waves: [[f("flyer", "Pogo"), f("slinger", "Marbles")]],
    before: [
      ["Pogo", "New kid! New kid! You are it!"],
      ["you", "What are the rules?"],
      ["Marbles", "There is only one. We win."],
      ["dez", "It is a tag game. So tag. Five spots, and hold them."],
    ],
    after: [
      ["dez", "They are sulking on top of the lockers. That is a good sign."],
    ],
    gift: { volts: 280, cosmetic: "trail:dusk" },
  },
  {
    id: "hopscotch",
    arena: "playhouse",
    rank: 0.77,
    name: "Hopscotch",
    goal: { kind: "waves" },
    task: "Beat Hopscotch",
    par: 150,
    waves: [
      [
        f("flyer", "Hopscotch", {
          boss: true,
          hp: 2.5,
          gear: ["KNUCKLES"],
          bodies: [2, 0, 3, 1],
          traits: { route: 0.7, hop: 0.9, dodge: 0.55 },
          mods: { dashes: 1 },
          look: { finish: "holo", trail: "prism", aura: "stardust" },
          phases: [
            { say: "The floor is lava!", turbo: 12 },
            {
              say: "Everybody on the new kid!",
              heal: 0.1,
              call: [f("flyer", "Pogo"), f("slinger", "Marbles")],
            },
          ],
        }),
      ],
    ],
    before: [
      ["Hopscotch", "You touched the floor. Everybody saw it."],
      ["you", "I live on the floor."],
      ["dez", "That one jumps twice where others jump once. Hit as they land."],
    ],
    after: [
      [
        "Hopscotch",
        "Fine, you can play. Jump. Now jump on nothing. See? Easy.",
      ],
      [
        "dez",
        "Another one! Put on something nice. The Dome is watching you now.",
      ],
    ],
    gift: { volts: 600, cosmetic: "aura:stardust" },
  },
  {
    id: "opening",
    arena: "dome",
    rank: 0.785,
    name: "Opening act",
    goal: { kind: "waves" },
    task: "Win three rounds under the lamps",
    par: 190,
    waves: [
      [f("blocker", "Usher"), f("slinger", "Flash")],
      [f("brute", "Headline"), f("slinger", "Flash")],
      [f("ace", "Understudy"), f("blocker", "Usher")],
    ],
    before: [
      [
        "Flash",
        "Look this way! Chin up! This is going to hurt in every paper.",
      ],
      ["dez", "Three rounds, and the whole Dome is watching."],
      ["you", "Then they should get their money back from somebody."],
    ],
    after: [
      [
        "dez",
        "They are on their feet! Half of them for you. Now the star comes out.",
      ],
    ],
    gift: { volts: 300, cosmetic: "trail:prism" },
  },
  {
    id: "encore",
    arena: "dome",
    rank: 0.803,
    name: "Encore",
    goal: { kind: "waves" },
    task: "Beat Encore",
    par: 170,
    waves: [
      [
        f("ace", "Encore", {
          boss: true,
          hp: 1.75,
          gear: ["BOOMERANG"],
          bodies: [0, 2, 3, 1],
          traits: { route: 0.5, flank: 0.7, dodge: 0.55, parry: 0.1 },
          mods: { accel: 1.1 },
          look: { finish: "chrome", trail: "prism", aura: "static" },
          phases: [
            { say: "Louder! I cannot hear you!", turbo: 10, gear: "STICK" },
            {
              say: "Once more, from the top!",
              heal: 0.18,
              call: [f("slinger", "Flash")],
            },
          ],
        }),
      ],
    ],
    before: [
      ["Encore", "You are in my light."],
      ["you", "It looks better on me."],
      ["dez", "When you think it is over, it is not. The name says it."],
    ],
    after: [
      [
        "Encore",
        "They are shouting your name. Mine is shorter. Go on, run. Nothing holds you back now.",
      ],
      [
        "dez",
        "That was the star of the Dome. And who does the star pay? The Crown.",
      ],
    ],
    gift: { volts: 650, cosmetic: "finish:chrome" },
  },
  {
    id: "cargo",
    arena: "harbor",
    name: "Night cargo",
    goal: { kind: "waves" },
    task: "Clear the Iron Crown docks",
    par: 190,
    waves: [
      [f("brute", "Anvil"), f("slinger", "Clamp")],
      [f("blocker", "Hatch"), f("flyer", "Gull"), f("slinger", "Clamp")],
      [f("ace", "Vesper"), f("brute", "Anvil"), f("blocker", "Hatch")],
    ],
    before: [
      [
        "dez",
        "The harbour. Iron Crown takes a cut of every wheel that enters this city.",
      ],
      ["Vesper", "Turn the cranes. Let them see what is under it."],
      ["dez", "They come mixed now. Take the slinger first."],
    ],
    after: [["dez", "The docks are quiet. I have never heard them quiet."]],
    gift: { volts: 300, cosmetic: "finish:lava" },
  },
  {
    id: "boat",
    arena: "harbor",
    name: "Last boat",
    goal: { kind: "survive", time: 90 },
    task: "Hold out for 90 seconds while Dez chains the boat",
    kos: 4,
    waves: [
      [f("ace", "Vesper"), f("flyer", "Gull"), f("slinger", "Clamp")],
      [f("brute", "Anvil"), f("blocker", "Hatch")],
    ],
    before: [
      [
        "dez",
        "Magnus is leaving on the last boat. I can block it. I need ninety seconds.",
      ],
      ["Vesper", "All of us, then. No more turns."],
      ["you", "Take your time, Dez."],
      ["dez", "I will not!"],
    ],
    after: [["dez", "Chain is on. Nobody sails. Go and say hello."]],
    gift: { volts: 350, cosmetic: "trail:gilt" },
  },
  {
    id: "crown",
    arena: "harbor",
    name: "The Iron Crown",
    goal: { kind: "waves" },
    task: "Beat Magnus",
    par: 200,
    waves: [
      [
        f("brute", "Magnus", {
          boss: true,
          hp: 1.5,
          plate: 45,
          gear: ["BAT"],
          traits: {
            heavy: 0.5,
            guard: 0.2,
            dodge: 0.3,
            flank: 0.4,
            route: 0.3,
          },
          mods: { accel: 1.2, damage: 0.85 },
          look: { finish: "gold", trail: "gilt", aura: "royal" },
          phases: [
            {
              say: "You think this is a game?",
              gear: "KNUCKLES",
              call: [f("slinger", "Clamp")],
            },
            {
              say: "Iron Crown, end this!",
              gear: "STICK",
              shell: 50,
              call: [f("ace", "Vesper")],
            },
            {
              say: "Then I will do it myself!",
              gear: "BAT",
              turbo: 14,
              rage: 8,
            },
          ],
        }),
      ],
    ],
    before: [
      ["Magnus", "Rook. Attic. Sump. Kaze. You did my work for me."],
      [
        "Magnus",
        "All those crews without a leader. I should pay you. Kneel, and I will.",
      ],
      ["you", "I do not kneel. It is bad for the Coils."],
      ["dez", "Everything you have learned. All of it. Go!"],
    ],
    after: [
      ["Magnus", "A city without a crown. What will you even do with it?"],
      ["you", "Skate."],
      [
        "dez",
        "You hear that? No sirens. No crews. Just Coils. Come home, there is cake.",
      ],
    ],
    gift: { volts: 1500, cosmetic: "finish:gold" },
  },
];
export const CHAPTERS = LIST.map((c) => ({
  ...c,
  waves: c.waves.map((w) =>
    w.map((foe) => ({
      ...dressed(foe, c.arena),
      ...(foe.phases && {
        phases: foe.phases.map((q) =>
          q.call ? { ...q, call: q.call.map((a) => dressed(a, c.arena)) } : q,
        ),
      }),
    })),
  ),
}));
// How hard it is, from 0 to 1. Chapters that were put in later say so themselves,
// so that the others stay as hard as they were.
const first = CHAPTERS.filter((c) => c.rank == null);
export const rankOf = (i) =>
  CHAPTERS[i].rank ?? first.indexOf(CHAPTERS[i]) / (first.length - 1);
// The crews whose boss this save has beaten.
export const beatenBy = (save) =>
  CREW_LIST.filter((k) => {
    const c = CHAPTERS.findLast((q) => q.arena === k.id);
    return (save.story[c.id] || 0) & 1;
  }).map((k) => k.id);
export const isBoss = (c) => c.waves.flat().some((f) => f.boss);
export const starText = (c) => [
  "Finish the chapter",
  c.par
    ? "In " + Math.floor(c.par / 60) + ":" + String(c.par % 60).padStart(2, "0")
    : c.kos + " knockouts",
  "Keep half your health",
];

// The chapters of a crew, by their number, and its boss among them.
export const chaptersOf = (id) =>
  CHAPTERS.flatMap((c, i) => (c.arena === id ? [i] : []));
export const bossOf = (id) => chaptersOf(id).at(-1);
// A member of crew `k` who is met in the street, as a chapter of its own. It has no
// number and no gift: the boss hears of it (`street` in a save).
export function streetFight(k, n) {
  const [kind, name] = k.gang[n],
    i = chaptersOf(k.id)[0];
  return {
    id: "street",
    street: { crew: k.id, n },
    arena: k.id,
    name,
    goal: { kind: "waves" },
    task: "Beat " + name + " of " + k.name,
    par: 40,
    rank: rankOf(i),
    waves: [[dressed(f(kind, name, { hp: GANGS.street }), k.id)]],
    before: [[name, STREET[(n + CREW_LIST.indexOf(k)) % STREET.length]]],
    after: [["dez", "Good. " + k.boss + " will hear about that."]],
  };
}
const STREET = [
  "You want the boss? You get me first.",
  "New Coils on our corner. That costs.",
  "I do not even need the others for this.",
  "Go on then. Show me one thing I have not seen.",
];
