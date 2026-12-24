// The story: twelve chapters, three in each arena, the third a boss.
// `say` lines are [speaker, text]. Speakers: "dez" (on the radio), "you", or
// a foe of the chapter by name.
const f = (kind, name, o = {}) => ({ kind, name, ...o });
export const CREWS = {
  district: "Night Shift",
  drain: "Low Tide",
  shrine: "White Bell",
  harbor: "Iron Crown",
};
export const CHAPTERS = [
  {
    id: "wheels",
    arena: "district",
    name: "New wheels",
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
        "You hear me? Good. Dez here. I fix wheels, and tonight I fix your name.",
      ],
      [
        "dez",
        "Four crews hold this city. Beat all four and nobody tells us where to skate again.",
      ],
      ["Pim", "This is Night Shift ground. Turn around, new wheels."],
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
    par: 110,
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
      ["Neon Rook", "Fine. The roofs are yours. But the water is not."],
      ["dez", "One down. Next stop is under the street."],
    ],
    gift: { volts: 400, cosmetic: "aura:static" },
  },
  {
    id: "couriers",
    arena: "drain",
    name: "Courier down",
    goal: { kind: "drones", need: 5, time: 150 },
    task: "Smash 5 courier drones",
    par: 85,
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
    par: 130,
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
        "You want the Iron Crown? Ask the mountain first. They will not say yes.",
      ],
    ],
    gift: { volts: 500, weapon: "KNUCKLES" },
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
    par: 95,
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
      ["dez", "Three. Three! I am ordering a cake."],
    ],
    gift: { volts: 650, cosmetic: "aura:petals" },
  },
  {
    id: "cargo",
    arena: "harbor",
    name: "Night cargo",
    goal: { kind: "waves" },
    task: "Clear the Iron Crown docks",
    par: 170,
    waves: [
      [f("brute", "Anvil"), f("slinger", "Rivet")],
      [f("blocker", "Hatch"), f("flyer", "Gull"), f("slinger", "Rivet")],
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
      [f("ace", "Vesper"), f("flyer", "Gull"), f("slinger", "Rivet")],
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
              call: [f("slinger", "Rivet")],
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
      ["Magnus", "Rook. Sump. Kaze. You did my work for me."],
      [
        "Magnus",
        "Three crews without a leader. I should pay you. Kneel, and I will.",
      ],
      ["you", "I do not kneel. It is bad for the wheels."],
      ["dez", "Everything you have learned. All of it. Go!"],
    ],
    after: [
      ["Magnus", "A city without a crown. What will you even do with it?"],
      ["you", "Skate."],
      [
        "dez",
        "You hear that? No sirens. No crews. Just wheels. Come home, there is cake.",
      ],
    ],
    gift: { volts: 1500, cosmetic: "finish:gold" },
  },
];
export const rankOf = (i) => i / (CHAPTERS.length - 1);
export const starText = (c) => [
  "Finish the chapter",
  c.par
    ? "In " + Math.floor(c.par / 60) + ":" + String(c.par % 60).padStart(2, "0")
    : c.kos + " knockouts",
  "Keep half your health",
];
