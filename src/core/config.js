// Every gameplay number lives here. Units: metres, seconds, radians.
export const MOVE = {
  coast: 12, // no input: always rolling
  push: 15.5, // W
  boost: 23, // Shift
  accel: 42, // below target speed
  accelLow: 1.5, // extra push below `lowSpeed`
  lowSpeed: 10,
  glide: 1.5, // no direction held: rate of rolling out to a stop
  glideStop: 3, // slower than this, stop at once
  igniteKick: 6, // instant speed when boost starts
  overspeedDrag: 0.5, // per second, only on speed above target: tricks stay fast
  maxSpeed: 36,
  brake: 7, // exponential rate, stops in about half a second
  // Skating where the stick points: turn rates, and how eagerly it gets there.
  aimSlow: 18,
  aimFast: 11,
  aimSnap: 26,
  aimGrip: 24,
  aimSlide: 7,
  cut: 2.1, // a stick pulled further back than this plants and turns at once
  cutKeep: 0.86,
  cutRest: 0.22,
  turnSlow: 4.4,
  turnFast: 2.7,
  steerResponse: 24,
  grip: 12, // how fast momentum follows the skates
  carveKeep: 0.94, // share of speed kept when momentum is redirected
  slideGrip: 2.1,
  slideTurn: 4.5,
  slideDrag: 0.22,
  slideMin: 7,
  slideCharge: 0.3, // slide this long to earn a release burst
  slideGrace: 0.26, // keys: F and a turn pressed this close together start a slide
  slideBurst: 3.5,
  slideBurstMax: 8,
  reverseTap: 0.28, // double-tap window
  reverseKeep: 0.92,
  pinned: 1.5, // slower than this against a wall for `pinTime` turns you round
  pinTime: 0.3,
  pinPush: 7,
  slopePull: 13, // downhill gain, uphill cost
  stunFriction: 2.4,
};
export const AIR = {
  jump: 8.9,
  gravityUp: 22,
  gravityDown: 31,
  cut: 0.48, // vertical speed kept when jump is released early
  coyote: 0.13,
  buffer: 0.16,
  steer: 3.6,
  grip: 4.2,
  aim: 8, // turn rate toward the stick
  aimGrip: 6.5,
  dash: 9, // added to current speed
  dashMin: 20,
  dashLift: 2.4,
  dashTime: 0.17,
  terminal: 34,
  glide: 0.42, // share of gravity while gliding with the Glide skill
  softFall: 13, // landing speed that counts as a height
  // A ramp throws at slope x speed x this: rampPop up to push speed, easing to
  // rampPopFast at boost speed. Speed x pop must keep rising, so that a faster
  // skater is never thrown lower.
  rampPop: 1.5,
  rampPopFast: 1.18,
  rampSlow: 15.5,
  rampFast: 23,
};
// Boosted jump: hold boost and jump together. Then boost needs a rest.
export const LEAP = {
  hold: 0.09, // jump held this long with boost on turns a hop into a boosted jump
  window: 0.3,
  speed: 18.5,
  cooldown: 2.5,
  cost: 12,
};
export const WALL = {
  min: 7,
  time: 1.6,
  reach: 0.9, // grab distance while jump is held
  bankRise: 2.4, // climb rate on a bank that rolls into a wallride
  climb: 0.85, // head-on speed turned into climb
  climbMax: 14,
  minLift: 3.6,
  steer: 2.5,
  speed: 14,
  accel: 16,
  gravityStart: 2,
  gravityEnd: 24,
  tap: 0.13, // shorter holds become a hands-free ride
  kick: 9.5,
  kickHeadOn: 13,
  kickUp: 7.8,
  chainSpeed: 1.6,
  stall: 0.15, // time left on a wall once a deck overhead stops a straight climb
  cooldown: 0.38,
};
export const RAIL = {
  snap: 1.1,
  groundSnap: 0.6,
  transferSnap: 2.3,
  transferTime: 1,
  align: 0.5,
  groundAlign: 0.78,
  speed: 17,
  boost: 25,
  accel: 11,
  jump: 8.8,
  side: 7.5,
  link: 3.4,
};
export const DODGE = {
  cost: 15,
  cooldown: 1.05,
  invulnerable: 0.25,
  time: 0.24,
  speed: 21,
};
export const POWER = {
  start: 55,
  max: 100,
  trickle: 2,
  wall: 11,
  grind: 9,
  slide: 7,
  boost: 12,
  comeback: 1.5,
};
export const FLOW = { max: 5, time: 3.2, speed: 0.035, power: 0.15 };
// The ring that warns of a heavy blow. Metres; its timing is COMBAT.perfect and
// COMBAT.parry.
export const TELL = {
  wide: 2.5, // from the attacker, as the blow is wound up
  body: 1.15, // and when it is shut
  high: 0.95, // its middle, above their skates
  near: 12, // only for blows this near the player
  line: 0.052, // half its width
  thin: 0.018, // half that of the still ring it closes on
  ink: 0.04, // the dark line on both sides
  hue: 0xff3b28,
  dark: 0x140818,
};
export const COMBAT = {
  buffer: 0.17,
  targetRange: 6.5,
  targetArc: 2,
  gap: 1.75,
  lunge: 26,
  engageGrace: 0.16,
  parry: 0.15,
  perfect: 0.075,
  parryRecover: 0.34,
  counterTime: 0.9,
  guardChip: 0.2,
  guardArc: 1.75,
  speedDamageFrom: 14,
  speedDamageMax: 0.4,
  speedKnock: 0.4,
  tumble: 10,
  quake: 1.5, // slam reach with the Ground pound skill
  splatSpeed: 11,
  splatDamage: 5,
  splatStun: 0.62,
  down: 0.42,
  getUpSafe: 0.4,
  lockBreak: 6, // hits in one string before the victim bursts free
  finisherHp: 22,
  closerHp: 0.3, // share of health where the Closer skill starts
  botVsBot: 0.55, // keeps rounds long enough for the player to matter
  spinCost: 35,
  signatureCost: 40,
  lock: 25,
};
export const MATCH = {
  time: 240,
  // The ring waits, then closes to about the size of the inner district.
  zoneStart: 98,
  zoneWait: 60,
  zoneEnd: 42,
  zoneTime: 150,
  zoneDamage: 5,
};
// Hold `need` tags for `hold` seconds to win without a knockout.
// Story crews. Wits and health grow from the first chapter (0) to the last (1).
export const FOE = {
  react: [0.42, 0.17],
  parry: [0.02, 0.2],
  aggression: [0.4, 0.9],
  damage: [0.45, 0.66],
  hp: [0.7, 0.86],
  windup: [0.7, 1], // how fast they wind up a blow, against the usual
  attackers: [0, 0.6], // from here on one, then two press at once
  soak: 0.6, // share of a blow that gets through plating
  crack: 2, // heavies break plating faster
  rest: 8, // seconds before plating grows back
  mend: 10, // plating a second
  firm: 0.5, // share that must be back before breaking it staggers again
  stagger: 1.5, // seconds of stun when it breaks
};
export const STORY = {
  waveGap: 2.6, // seconds before the next wave rolls in
  heal: 50, // health back between waves
  koHeal: 18, // and for every knockout
  ease: 3, // tries after which a crew stops getting softer
  easeDamage: 0.1, // less damage from them for every failed try
  easeHp: 0.06,
  rejoin: 7, // seconds until a beaten hunter is replaced
  rings: [18, 23, 28, 14, 10], // metres from the player at which they appear
  near: 15, // and with none of those free, the arena's open places from here
  far: 34,
  level: 3, // how much a metre up or down counts against a place to appear
  ahead: 5, // and a radian away from where the player is heading
  fresh: 4, // seconds before the same place is used again
  // Nobody is safe on a roof for long. If for `apart` seconds no foe has been
  // within `touch` metres on the player's level, one is brought up to them.
  apart: 6,
  touch: 5,
  step: 2.2, // metres up or down that still count as their level
  perch: 9, // metres the player has to move for the count to start again
  beside: 8, // how far from them it appears, if the roof is that long
  gateStart: 22, // race chapters: seconds on the clock at first
  gateBonus: 7, // and for every gate
  gateCap: 26,
  starHealth: 0.5, // share of health left for the third star
};
export const LESSON = {
  rest: 1.1, // seconds between two drills
  stand: 4.5, // metres at which the partner is put down
  reach: 5.5, // and from which it still swings
  bring: 9, // further off than this, it is fetched
  swing: 2.3, // seconds between practice swings
  windup: 0.5, // their speed, against a real blow
  volts: 300,
};
// The training course's hologram guide. See src/story/guide.js.
export const GUIDE = {
  rez: 0.5, // seconds it stands there before it starts
  gap: 0.9, // and between two showings
  tries: 4, // looks for room come up to this many gaps apart while there is none
  tap: 0.1, // how long a tapped control stays down
  time: 9, // a showing is given up after this long
  patience: 2.5, // and a cue that waits for something, after this long
  poses: 10, // places tried for the hologram enemy before a fight is shown
  beside: 2.2, // metres from the player at which a showing on open ground starts
  stir: 1, // metres a player must move, where there was no room for one,
  veer: 0.2, // or radians they must turn, before it looks for room again
  level: 0.6, // on open ground it may not climb or drop more than this
  spring: 0.5, // nor leave the ground later than this after pressing jump
  fall: 1.5, // metres up or down that count as knocked off a roof in a fight
  settle: 1, // seconds a hologram enemy is given to come to rest after one
  wallGap: 0.55, // metres between its shoulder and the wall it runs along
  runUp: 4, // metres it needs to get up to speed
  hop: 1.4, // metres before a rail at which it jumps
  reach: 2.6, // metres from the hologram enemy at which it stands
  read: 0.1, // seconds before a blow lands at which it answers
  charge: 0.85, // share of a full charge at which it lets go
  tagRun: 5, // metres before a wall tag at which it jumps at the wall
  hold: 0.25, // a control down for this long is drawn as held, not tapped
  bend: 0.15, // radians off its heading that are a turn on classic keys
  // Starts tried in turn: metres before a marked wall begins (or, below 0,
  // beside it), shares of `tagRun`, and turns round the hologram enemy, in
  // half circles from the player.
  wallRuns: [4, 2, -0.5, -3],
  tagRuns: [1, 0.7, 1.3],
  sides: [0.5, -0.5, 0.33, -0.33, 0.67, -0.67],
};
// The flow of the training course. Times in seconds, places in metres.
export const COURSE = {
  again: 8, // without progress for this long, a fight is shown again
  next: 12, // and then every so often
  quiet: 1.5, // but never this soon after the player pressed something
  first: 0.5, // from "Your turn" to the first practice swing
  turn: 0.9, // the camera's time to find a marked spot, before a showing there
  say: 6, // Dez's line for a stage stays on screen this long
  patience: 4, // a showing on the enemy that cannot start is given up
  retry: 0.25, // between two looks for room for the enemy
  loose: 0.8, // without room for this long, a worse place will do
  fetch: 1.2, // out of reach for this long, the enemy is fetched
  level: 2.3, // metres up or down that are out of reach
  health: 0.35, // the player's never drops below this share
  hurt: 0.4, // and is set to this for the power-up
  power: 0.8, // least share of power in drills that spend it
  heal: 0.4, // below this share the practice enemy is made whole
  land: 1.5, // a new stage waits this long for a player in the air
  high: 2.5, // a stage starts at the spawn for a player above this,
  far: 35, // or further than this from it
  // What passes a drill: a stop from over `fast` to under `slow` metres a
  // second, a combo of so many hits, a heavy charged past this share.
  fast: 7,
  slow: 3,
  own: 0.8, // seconds of pushing that make a speed brought along their own
  combo: 3,
  charge: 0.6,
  // Places for the enemy: shares of its distance tried when a worse one will
  // do, and what a metre up or down and each step to the side count against one.
  loosely: [1, 0.6, 1.5],
  climb: 0.4,
  aside: 0.02,
  // Where the enemy stands: `off` radians from where the player faces, and
  // `far`, the distance from which it is fetched.
  lock: { stand: 6, off: Math.PI / 3 },
  ring: { stand: 9, far: 13 },
  pair: { stand: 4, far: 5.5, wide: 2 }, // two, each `wide` off the middle
  exam: {
    stand: 8,
    off: -0.35, // to the right: ahead, the player's own back would hide it
    leash: 14, // further off than this
    after: 2, // for this long, it is put back in front of the player
    rest: 1.5, // between two rounds
    rookie: { rank: 0, hp: 1.5 }, // hp: against others of its kind
    // With the player within `stand` metres these stand still for up to `bide`
    // seconds, turning to them by `turn` radians a second, and rest for `pace`
    // seconds between two blows. Light hits from the front meet a `guard` even
    // as it swings, and `chip` is the share of what one usually lets through.
    blocker: {
      rank: 0.1,
      hp: 1,
      stand: 6,
      bide: 3,
      turn: 2.5,
      pace: 0.8,
      guard: true,
      chip: 0,
    },
    // Light hits do the share `light` of their damage while its plating holds.
    brute: {
      rank: 0,
      hp: 0.6,
      stand: 6,
      bide: 2,
      turn: 2.5,
      pace: 1.2,
      guard: false,
      light: 0.15,
    },
  },
};
export const TURF = { need: 5, hold: 12, radius: 2.4, power: 30, heal: 10 };
export const RACE = { radius: 3.4, power: 12 };
// Rushes: drones, races and the crown. See src/core/rush.js.
export const RUSH = {
  first: 10, // seconds into the match
  gap: 11, // rest between two rushes
  storyGap: 4, // the same in story chapters
  warn: 3,
  time: [0, 28, 32, 24], // drones, race, crown
  hype: 12, // seconds of double points for the winner
  // Drones
  drones: 3,
  droneHp: 24,
  gold: 0.25, // chance that one of them is gold
  hover: 1.9,
  size: 0.9,
  cruise: 9,
  flee: 15, // slower than a boosting skater
  scare: 11, // metres
  far: 42, // no spot further than this from every chaser, if there is another
  ahead: 1.5, // metres between the four looks a drone takes at what is ahead
  climb: 7, // how eagerly it rises over that; it sinks at 2.2
  highCost: 1.8, // what a spot loses for each metre it is above the street
  assist: 6.5, // swings home in from this far
  assistArc: 1.5, // and this far to either side
  chip: 3, // volts for each hit
  prize: [
    { volts: 45, xp: 20, score: 500 },
    { volts: 15, xp: 20, score: 400 },
    { volts: 120, xp: 50, score: 1000 },
  ],
  heal: 20,
  // Race
  rings: 5,
  fewest: 3,
  ringSize: 3.8,
  ringTurbo: 1.6,
  ringPower: 14,
  ringXp: 5,
  ringScore: 60, // times its place in the line
  surge: 5,
  race: { volts: 70, xp: 60, score: 900 },
  // Crown
  grab: 1.9,
  safe: 0.9, // no stealing back for this long
  holdVolts: 2, // each second
  holdXp: 2,
  holdScore: 60,
  crown: { volts: 60, xp: 50, score: 700 },
};
// `hold`: share of the flight that ignores steering. An air dash breaks out.
export const PAD = { hold: 1, power: 6 };
export const CAMERA = {
  distance: 4.7,
  distanceFast: 6.1,
  height: 2.25,
  rise: 2.3, // higher by this much where a wall leaves no room behind
  skin: 0.12, // never nearer to a wall than this
  look: 5,
  fov: 68,
  fovFast: 86,
  follow: 9,
  followTurn: 13,
  roll: 0.055,
  wallRoll: 0.2,
  mouse: 0.0034,
  // The camera is the player's own. It only drifts back behind the skater
  // after `free` seconds without being touched.
  free: 1.3,
  recenter: 1.35,
  behind: 2.25, // skating toward the lens does not swing it round
  lockOn: 7,
  stick: 3.6, // radians per second at full tilt
  stickUp: 2,
  stickCurve: 1.8,
  shake: 1,
};
// How the camera turns to a move the course's guide is showing. Angles in
// radians from the middle of the screen, where the player stands.
export const WATCH = {
  side: 0.24, // at least this far to the right of the player
  edge: 0.7, // and no further out than this share of half the screen
  beside: 2.3, // nearer than this it needs no turn
  lead: 0.3, // seconds ahead of the guide it looks
  sway: 0.052, // a view turned by less than this
  within: 0.3, // in so many seconds is a hand at rest, not a touch
  still: 0.5, // seconds after a touch until it may turn to a showing again
  rate: 3.2,
  turn: 1.9, // radians per second at most
  round: 3.4, // and when what it turns to is right behind
  soft: 7,
  near: 10, // metres from which it closes in
  far: 28,
  dip: 0.12, // metres it looks down for each metre ahead, at most
  zoom: 0.55, // on what is that far away, the field of view times this
  back: 1.2, // seconds until it is fully the player's again
  close: 3, // how fast it closes in
  open: 5, // and opens up again once it is the player's
  edgeWide: 0.16, // metres: the light along a marked wall or rail
  edgeOut: 0.2, // how far it stands out from a wall
  edgeLow: 0.6, // and how far below a wall's mark it runs
  name: 1.4, // metres above the guide's feet its name is on a wall
};
export const DIFFICULTY = {
  easy: { react: 0.36, parry: 0.1, aggression: 0.5, attackers: 1, damage: 0.7 },
  normal: {
    react: 0.22,
    parry: 0.22,
    aggression: 0.75,
    attackers: 1,
    damage: 0.85,
  },
  hard: { react: 0.13, parry: 0.42, aggression: 1, attackers: 2, damage: 1 },
};

// ---------------------------------------------------------------- items
export const TIERS = [
  { name: "Common", damage: 1, power: 1, color: 0xb4bcc8 },
  { name: "Uncommon", damage: 1.12, power: 1.15, color: 0x4fd65a },
  { name: "Rare", damage: 1.25, power: 1.35, color: 0x3aa0ff },
  { name: "Epic", damage: 1.4, power: 1.6, color: 0xb765ff },
  { name: "Legendary", damage: 1.6, power: 2, color: 0xffb21e },
];
// Chance of each tier by how hard the spot is to reach: street to tower crown.
export const LOOT = {
  odds: [
    [70, 25, 5, 0, 0],
    [40, 38, 17, 5, 0],
    [15, 35, 32, 14, 4],
    [0, 20, 42, 28, 10],
    [0, 0, 20, 50, 30],
  ],
  respawn: [8, 12, 15, 18, 24],
  reach: 1.35,
};
export const BAG = { weapons: 3, items: 2, recharge: 16, equip: 0.12 };
export const ITEM = {
  heal: 30,
  energy: 60,
  energyTime: 6,
  energyGain: 9, // extra power per second
  turboTime: 6,
  turbo: 1.22,
  shield: 30,
  rageTime: 6,
  rage: 1.3,
};
export const SCORE = {
  hit: 10, // per point of damage
  combo: 0.08, // extra per hit already in the combo
  comboEnd: 60, // per hit, paid for combos of three or more
  launch: 40,
  parry: 150,
  perfect: 300,
  slip: 100,
  splat: 200,
  ko: 1000,
  finisher: 300,
  tag: 250,
  steal: 100,
  grind: 70, // per second
  wall: 60,
  air: 120,
  bigAir: 1, // seconds before air time pays
  win: 2000,
  alive: 6, // per second
  health: 10, // per HP left
  grades: [3000, 7000, 13000, 22000, 35000], // C B A S S+
};
export const REWARD_HYPE = 2; // points while hyped, and so XP and volts too
export const TRICKS = {
  Grind: 60,
  "Rail transfer": 160,
  "Line link": 140,
  Wallride: 60,
  "Wall chain": 150,
  "Lip air": 110,
  Vault: 60,
  "Ramp air": 80,
  "Air dash": 40,
  "Slide burst": 60,
  Launch: 40,
  "Boosted jump": 70,
  "Sky jump": 120,
  Tag: 0,
};
// Online play. Times in seconds unless noted.
export const NET = {
  every: 3, // host sends the match state every so many ticks
  repeat: 12, // inputs repeated in each packet, against loss
  buffer: 3, // inputs waiting at the host before it catches up
  ahead: 45, // inputs a guest may play without hearing from the host
  timeout: 8, // silence before a player counts as gone
  snap: 4, // metres: bigger corrections are shown at once
  settle: 9, // how fast smaller ones are smoothed away
};
// The training course's holograms: how they look and how long they take to
// come and go. `cells` is one period of the pattern each kind is cut into, in
// quarters of a pixel's cover: [near, far, metres where it changes]. The guide
// is thin level rows, bottom to top. An enemy is a slanted hatch, and keeps an
// open bar at any distance. `crawl`: cells a second.
export const HOLO = {
  in: 0.42, // seconds to build up from the skates
  out: 0.36, // seconds to break into lines
  thin: 0.35, // how far it has broken up when its cover starts to fall
  jump: 1.2, // metres it may move between frames before it counts as put there
  brisk: 45, // and metres a second on top of that
  near: 9, // metres: from here to `far` it is drawn bolder
  far: 30,
  sway: 0.5, // metres either side of a change before a cell changes back
  slip: 0.3, // metres its slices slip when it is hit
  flash: 0.28, // how white a hit turns it
  fade: 0.2, // seconds the white lasts
  calm: 0.42, // seconds before a hit may turn it white again
  heat: 0.5, // how much a charged weapon glows
  kinds: [
    null,
    {
      glow: 0xff4fc3,
      deep: 0x3a0736,
      edge: 0xffeaf8,
      cells: [
        [1, 2, 19],
        [2, 3, 10],
        [4, 4, 0],
        [4, 4, 0],
        [4, 4, 0],
        [4, 4, 0],
      ],
      crawl: 5,
      lift: 0.45, // how light the body is
      brim: 0, // quarters its rim adds: none, so the hatch breaks it
      band: 0.35, // how dark the band inside the rim is
      pale: 0.3, // how much lighter it is far away
      fray: 1, // how much it flickers
    },
    {
      glow: 0x19e3f2,
      deep: 0x0b6a92,
      edge: 0xf2ffff,
      cells: [
        [1, 2, 26],
        [1, 2, 20],
        [2, 3, 14],
        [4, 4, 0],
      ],
      crawl: 4,
      lift: 0.5,
      brim: 1,
      band: 0,
      pale: 0.25,
      fray: 0.3,
    },
  ],
};
