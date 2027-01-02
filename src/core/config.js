// Every gameplay number lives here. Units: metres, seconds, radians.
export const MOVE = {
  coast: 12, // no input: always rolling
  push: 15.5, // W
  boost: 23, // Shift
  accel: 32, // below target speed: a body that has to be set going
  accelLow: 1.8, // extra push below `lowSpeed`
  lowSpeed: 10,
  glide: 1.5, // no direction held: rate of rolling out to a stop
  glideStop: 3, // slower than this, stop at once
  igniteKick: 4.5, // instant speed when boost starts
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
  cutKeep: 0.86, // of the speed below `carveSlow`, and at full speed
  cutFast: 0.66,
  cutRest: 0.22,
  turnSlow: 4.4,
  turnFast: 2.7,
  steerResponse: 24,
  grip: 12, // how fast momentum follows the skates
  carveKeep: 0.94, // share of speed kept when momentum is redirected, up to
  carveSlow: 11, // this speed; a body at full speed has more to turn, and keeps
  carveFast: 0.86,
  slideGrip: 2.1,
  slideTurn: 4.5,
  slideDrag: 0.22,
  slideMin: 7,
  slideCharge: 0.3, // slide this long to earn a release burst
  slideGrace: 0.26, // keys: F and a turn pressed this close together start a slide
  slideBurst: 3.5,
  slideBurstMax: 8,
  reverseTap: 0.28, // double-tap window
  reverseKeep: 0.72,
  pinned: 1.5, // slower than this against a wall for `pinTime` turns you round
  pinTime: 0.3,
  pinPush: 7,
  slopePull: 16, // downhill gain, uphill cost
  stunFriction: 2.4,
};
// What a skater does who has not won the move yet: see progress/moves.js.
export const START = {
  tank: 42, // rocket fuel
  push: 13,
  boost: 17,
  igniteKick: 3,
  maxSpeed: 22,
  wall: 1, // seconds on a wall, and
  wallPull: 10, // how hard it is pulled down there,
  climb: 6, // the fastest it goes up, and
  again: 0.55, // so much of that from each further wall without a landing, and
  steer: 0.4, // how well it steers: some 3 m up and no more
  kick: 5, // off a wall: a plain hop
  kickUp: 4.5,
  rail: 13,
  railBoost: 17,
};
export const AIR = {
  jump: 8.9,
  gravityUp: 22,
  gravityDown: 31,
  cut: 0.48, // vertical speed kept when jump is released early
  coyote: 0.13,
  buffer: 0.16,
  // In the air one goes where one jumped: a little can be bent, no more.
  steer: 3,
  grip: 2.8,
  aim: 7, // turn rate toward the stick
  aimGrip: 3.4,
  dash: 9, // added to current speed
  dashMin: 20,
  dashLift: 2.4,
  dashTime: 0.17,
  terminal: 42,
  glide: 0.42, // share of gravity while gliding with the Glide skill
  softFall: 13, // landing speed that counts as a height
  // A fall is felt in the knees: from `hard` on a landing takes speed, at `crash`
  // `jolt` of it and the skater's footing as well. Tricks that are landed clean
  // roll it off, down a slope most of it is kept.
  hard: 16,
  crash: 38, // 23 m: no roof of an arena, but any spire
  jolt: 0.5,
  rolled: 0.35, // share of that which is left after a clean trick
  sloped: 0.5, // share of the landing speed that counts on a slope down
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
// What a lamp post or a bench does to a skater who runs into it.
export const BRUSH = {
  keep: 0.85, // of the speed lost to the turn, how much is given back
  turn: 0.3, // how far the body turns along with it, per tick
  push: 4, // at most this much faster out of it than the speed going in
  far: 1, // whoever has not come this far
  patience: 0.4, // in this time
  free: 0.5, // is let through for so long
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
  comeback: 1.5,
};
// Rocket fuel: what boost and the boosted jump burn, apart from power. A small
// tank that refills by itself once the rocket is off. Burnt dry it stays off
// until some is back. Skills and motors make the tank bigger.
export const FUEL = {
  tank: 60,
  burn: 20, // a second of boost
  refill: 11, // a second, and
  rest: 0.7, // seconds after the last flame before that begins
  dry: 15, // an empty tank must be this full again before it lights
  leap: 15, // for a boosted jump
  climb: 3.4, // for each metre up a wall on a long ride: about 11 m from a full tank
  wall: 6, // a second along walls, on rails and in a slide, even while it burns
  grind: 6,
  slide: 8,
  pad: 15,
  low: 0.25, // share of the tank from which the meter warns
};
// Tricks in the air (movement/stunts.js): the stick picks one, in quarters and
// the corners between them. `flip`, `turn` and `roll` are how often the body
// goes round, forward, to its left and over its left side.
export const STUNTS = [
  null,
  { name: "Skate grab", time: 0.42, points: 50 },
  { name: "Front flip", time: 0.56, flip: 1, points: 90 },
  { name: "Backflip", time: 0.56, flip: -1, points: 90 },
  { name: "360 spin", time: 0.48, turn: 1, points: 80 },
  { name: "360 spin", time: 0.48, turn: -1, points: 80 },
  { name: "Corkscrew", time: 0.74, flip: 1, turn: 1, points: 150 },
  { name: "Corkscrew", time: 0.74, flip: 1, turn: -1, points: 150 },
  { name: "Side flip", time: 0.64, roll: 1, points: 110 },
  { name: "Side flip", time: 0.64, roll: -1, points: 110 },
  // Doubles, in the order of the seven above that go round once: see DOUBLE in
  // movement/stunts.js. They come with the tiers of a style, like what follows.
  { name: "Double front flip", time: 0.92, flip: 2, points: 240 },
  { name: "Double backflip", time: 0.92, flip: -2, points: 240 },
  { name: "720 spin", time: 0.8, turn: 2, points: 210 },
  { name: "720 spin", time: 0.8, turn: -2, points: 210 },
  { name: "Double corkscrew", time: 1.16, flip: 2, turn: 2, points: 380 },
  { name: "Double corkscrew", time: 1.16, flip: 2, turn: -2, points: 380 },
  { name: "Double side flip", time: 1.04, roll: 2, points: 290 },
  { name: "Double side flip", time: 1.04, roll: -2, points: 290 },
  // One of each skater's own, by number, and then the same off a wall.
  { name: "Live wire", time: 0.86, flip: -1, turn: 2, points: 340 },
  { name: "Cannonball", time: 0.9, flip: 2, tight: true, points: 340 },
  { name: "Moonwheel", time: 0.94, roll: 1, turn: 1, points: 340 },
  { name: "Encore", time: 0.9, flip: -1, roll: 1, points: 340 },
  { name: "Wall live wire", time: 0.86, flip: -1, turn: 2, points: 520 },
  { name: "Wall cannonball", time: 0.9, flip: 2, tight: true, points: 520 },
  { name: "Wall moonwheel", time: 0.94, roll: 1, turn: 1, points: 520 },
  { name: "Wall encore", time: 0.9, flip: -1, roll: 1, points: 520 },
];
export const STUNT = {
  buffer: 0.22, // seconds a press waits for the one before it to end
  again: 0.5, // share of a trick in which a second press makes more of it
  plain: 9, // the first so many of STUNTS are everybody's
  hop: 8.9, // pressed on the ground it jumps by itself, this fast
  slack: 0.14, // seconds from its end at which a landing is still clean
  fall: 0.75, // seconds on the ground after a landing in the middle of one
  keep: 0.45, // share of the speed kept then
  align: 9, // how quickly the skater turns to where they fly
  // A clean landing pays for every trick of the jump, more the longer the chain
  // of different ones is. The chain lasts while flow does.
  chain: 6,
  fuel: 9, // for each trick
  fuelChain: 3, // and for each link of the chain before it
  heal: 0.4, // health for each trick and link: none for the first
  hurt: 5, // seconds after a hit before tricks heal again
  // So many different ones in a row are worth Lift: the next wall ride goes all
  // the way up and costs no fuel, whoever rides it. It waits for so many seconds.
  lift: 3,
  liftTime: 9,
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
// The star that flashes where a blow lands: metres from its middle to its points,
// seconds on the screen, and how far in front of that place it stands (`near`).
// Small and short, so that nobody disappears behind it: a hit is held longer
// than its star lasts, and the rest of that shows fist, face and what the blow
// does. The big ones stand behind whoever goes down, who is seen against them.
export const STAR = {
  light: [0.34, 0.07],
  heavy: [0.52, 0.09],
  weapon: [0.6, 0.1], // a heavy one with bat or stick
  block: [0.22, 0.09, 0.4], // no bigger than a head
  // The clash is held for a tenth of a second and has to be seen: the ring says
  // the rest.
  parry: [0.27, 0.08],
  perfect: [0.36, 0.09],
  splat: [0.8, 0.11, -0.1],
  plate: [0.75, 0.12],
  ko: [1.2, 0.14, -0.6],
  shatter: [1.7, 0.18, -0.7], // bought in the shop, and louder with upgrades
  rage: [0.6, 0.12],
  zap: [0.45, 0.08], // drones
  scrap: [0.95, 0.15],
  near: 0.3, // whoever is hit is behind it, whoever hits in front
  // Seen from nearer than so many metres it fills no more of the picture: against
  // a wall the lens can be right beside the blow.
  close: 2.5,
};
// The ribbon behind the fist, skate, shoulder or elbow that strikes: its way to
// the place it hits, so that a blow can be read before it lands. Metres wide at
// the limb; a light blow only draws a hairline.
export const WAKE = {
  lead: 0.075, // seconds of its way that are seen, four or five pictures
  gone: 0.05, // seconds after the contact, by the clock of the screen
  light: 0.05,
  fist: 0.2,
  skate: 0.26,
  body: 0.28, // a shoulder or an elbow with the whole skater behind it
  most: 1.7, // metres long
  bend: 2.6, // and radians round: a leg drawn up before it goes down is not the blow
};
// The shell of a power-up. Where a blow meets it, it lights up and gives way.
export const SHELL = {
  high: 0.1, // metres its middle is above the hips, as they are drawn
  follow: 25, // how fast it comes along when they are thrown about: three pictures
  flare: 0.15, // seconds
  light: [0.34, 0.5], // how bright the third of it is that was struck, and its net
  dent: 0.1, // metres
};
// The light along the edge of a skater who cannot be hurt, getting up or coming
// into the match, and of the weapon in his hand.
export const SAFE = {
  rate: 3, // pulses a second
  low: 0.35, // and how much of it is left between two
  flash: 0.08, // seconds of the flash that ends it
};
// A call-out that would lie over the player, or over a foe close to him, goes
// beside them (ui/callout.js).
export const CALL = {
  reach: 4.5, // metres to a foe that counts
  near: 20, // pixels: closer to a head or trunk than this is in the way
  clear: 60, // pixels between them when it stands beside them
  ahead: 0.25, // seconds a jump is seen ahead, for a word that starts with it
  slide: 25, // how fast it gets out of the way of who comes up under it
};
// Auto-skate: a skater who is locked on rides to the foe by itself
// (movement/auto.js). It pushes and never boosts along the way, so skating by
// hand stays the faster way to get there.
export const AUTO = {
  reach: 4.5, // metres from the foe where it hands back: a blow closes the rest
  level: 1.6, // and no more than this above or below them
  near: 5, // this close and level it steers straight at them, not by the route map
  arrive: 6, // metres a second it comes in at: it rolls out 2 m further on
  face: 0.6, // radians off its way at most when it jumps
  ahead: 4, // metres ahead that it looks for the edge of a roof
  edge: 1.6, // and this close to one it jumps
  miss: 1, // metres past the far side that are too far: it slows down first
  berth: 0.6, // metres it keeps from a launch pad that is not on its way
  step: 1.6, // metres of climb from which it squares up to the wall first
  fuel: 12, // rocket fuel it wants before a boosted jump
  hop: 0.5, // seconds it keeps the jump down, for the whole height
  rise: 0.2, // seconds it keeps the boost down for a boosted jump
  patience: 6, // seconds without getting nearer before it gives up
  gain: 1, // metres less of the way left that count as getting nearer
  leash: 45, // metres the lock holds while it rides: the way may lead round
  press: 0.3, // seconds the right stick is held down to switch it on
  yank: 0.6, // radians a stick that was held all along must move to take over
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
  catches: 0.25, // seconds a skater has his hand up for what he has caught
  down: 0.42,
  getUpSafe: 0.4,
  lockBreak: 6, // hits in one string before the victim bursts free
  finisherHp: 22,
  closerHp: 0.3, // share of health where the Closer skill starts
  botVsBot: 0.55, // keeps rounds long enough for the player to matter
  spinCost: 35,
  signatureCost: 40,
  lock: 25,
  // Foes read a player who only jabs (FOE.wise). Light blows from the front then
  // meet their guard for `wary` seconds, or until something else gets through.
  wary: 3.2,
  bounce: 0.42, // seconds a blow they have read leaves one open
  shrug: 0.12, // the stun that is left when they have read it
};
// The style moves: progress/styles.js says whose they are, moves.js how they hit.
export const STYLE = {
  from: 0.03, // seconds after the contact of a blow at which one may follow
  orbit: 1.5, // metres from the rival on the way round them
  haste: 30, // m/s at most on that way
  veil: 1.4, // seconds in which the next blow misses
  feather: 0.9, // seconds of hanging in the air
  float: 2.2, // m/s at which one sinks then
  wall: 11, // metres within which a wall is looked for
  pull: 9, // m/s towards the middle
  side: 2.2, // metres to the side
  open: 0.95, // stun of a guard that is opened
  bot: 0.45, // how often a bot with a style uses it after a blow
};
export const MATCH = {
  most: 6, // skaters at once
  models: 7, // and on a screen: three a side may be the same three twice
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
  wise: [4, 4], // light blows in a row before they guard against them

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
  // Failed tries make the player tougher. Never the foes weaker: what happens with
  // one opponent does not change another (docs/CROSSOVER-LEGAL.md).
  ease: 3, // tries after which that stops
  easeHp: 0.13, // more health for every failed try
  easeDamage: 0.07, // and harder blows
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
  // Race chapters: seconds on the clock at first. A chapter's goal may have a
  // `start` and `bonus` of its own.
  gateStart: 22,
  gateBonus: 7, // and for every gate
  gateCap: 26,
  starHealth: 0.5, // share of health left for the third star
};
// Coil Duels: one against one for a skate part. See src/progress/wars.js.
// The stat sheet (src/progress/stats.js). `gives`: what one point adds.
export const STATS = {
  max: 10, // points in one stat at most
  points: 20, // and in all, one a level: half of the sheet
  gives: {
    health: { hp: 2 },
    speed: { top: 0.008, accel: 0.02 },
    attack: { force: 0.025 },
    defense: { armor: -0.018, weight: 0.02 },
  },
};
export const WAR = {
  need: 2, // rounds to win
  time: 90, // seconds a round may take; then the healthier one has it
  rest: 2.6, // seconds between a knockout and the next round
  // The ring closes in every round, so nobody can win by running.
  ringStart: 60,
  ringEnd: 24,
  ringWait: 15,
  ringTime: 60,
  stakes: 2, // parts one can put up at most
  payout: 400, // volts for a part of which one has too many
  hp: 1.3, // health of a rival, next to a story foe of the same rank
  damage: 1.45, // and damage: story foes come in crews and hit softer
  // How good they are, on the story's scale of 0 to 1.
  rank: 0.35,
  perLevel: 0.012,
  rankMax: 0.75,
  steps: [-0.25, 0.1, 0.4], // the three dares
  names: ["Easy", "Even", "Hard"],
};
// Gadgets (src/items/gadgets.js), by number: ramp, decoy, clamp.
export const GADGET = {
  full: 100,
  gain: 9, // for a trick; the same one again in a line brings less
  trick: "Pop-up", // the jump off a ramp, which brings none
  time: [0, 9, 6, 16], // seconds each of them stays
  ahead: [3.4, 2.2], // metres in front where a ramp opens
  wide: 1.5,
  throw: 13,
  pace: 13, // how fast a decoy skates at least
  seen: 32, // from how far rivals can be taken in
  fools: 0.85,
  clear: 0.35, // seconds in which nothing hurts a new one
  reach: 5.5, // of an arm with a clamp
  hop: 4, // how a clamp throws somebody off the rail
  keep: 0.5,
  stun: 0.45,
};
// The districts, and the relics of four bosses (src/progress/claims.js).
export const CLAIM = {
  steps: [-0.2, 0, 0.2], // how good who holds a ward is, by the tier of the crew
  relic: 0.3, // and the boss with a relic
  zero: 0.45, // and the last one
  take: 120, // volts for a ward, times the tier
  keep: 150, // for one that is still yours afterwards
  prize: 600, // with a relic
  last: 2500,
  every: 3, // duels between two visits of a crew
  safe: 2, // wards one has before the first of them
  back: "That wall was ours first. We brought paint.",
};
// Team matches: two or three a side (src/story/team.js).
export const TEAM = {
  need: 1, // rounds to win, unless the match asks for more
  time: 150, // seconds a round may take; then the healthier side has it
  rest: 2.8,
  ringStart: 64,
  ringEnd: 30,
  ringWait: 55,
  ringTime: 80,
  apart: 2.4, // metres between mates at the start
  // Whoever is knocked out lies there this long, and a mate close by gets them up.
  bleed: 20,
  reach: 2.4,
  high: 2.5,
  slow: 3, // metres a second at which a bot comes up to them
  turn: 9, // this near it stops to turn rather than going round them
  help: 1.8, // seconds of it
  forget: 0.5, // how fast that is lost again when the mate has to let go
  back: [0.4, 0.3], // share of health on getting up; after these one is out for good
  safe: 1.5, // seconds nothing can touch somebody who just got up
  wait: 0.9, // seconds before a bot sees that a mate is down
  danger: 3.5, // a rival this near is dealt with first
  late: 13, // unless there are fewer seconds left than this
  leash: 16, // a mate does not go further off than this on their own
  ally: 0.7, // damage of a mate, next to a rival of the same rank
  // And less for those who would win it alone; their call is worth having anyway.
  tame: { brute: 0.6, ace: 0.6 },
  hp: 1.3, // health of everybody but the player, next to a story foe
  damage: 1.7,
  crowd: [0.55, 2], // from this rank on, so many rivals press the player at once
  gift: 13, // seconds between two cans the Hustler throws
  giftPower: 14,
  giftFuel: 0.35,
  giftReach: 16,
  slide: 11, // how hard the ground brakes a body, metres a second squared
};
// Calling a mate.
export const ASSIST = {
  cost: 40, // power of whoever calls
  rest: 12, // seconds until the next
  reach: 22, // how far off the one called on may be from their target
  speed: 32, // metres a second on the way there
  most: 1.6, // seconds the way may take, with a wait for somebody getting up
  stop: 1.9, // metres short of the target
  follow: 28, // metres a second they keep up with it while they swing
  taunt: 4, // seconds the rivals turn on a mate who asked for it
  power: 1.6, // of the blow that is called for, next to the mate's other ones
};
// Crossover: skaters of the eight crews who come over to yours
// (src/progress/crossover.js).
// The three of the four skaters one did not choose (src/progress/friends.js). They are
// a help at the start and weaker than any recruit.
export const FRIENDS = {
  hp: 0.85, // shares of what somebody of their kind has
  rank: -0.15, // how much worse they are than the match they are in
};
export const CROSS = {
  call: 3, // after so many crew cup matches an old crew wants somebody back
  rank: 0.12, // how much better a recruit is than they were in the street
  parries: 5, // in one match, for a blocker's favour
};
// Cups (src/progress/cups.js). Volts come from playing only: they are never sold for
// money, so neither is a way into a cup.
export const CUP = {
  entrants: 8,
  need: [1, 1, 2], // rounds to win in the quarter, the semi and the final
  steps: 2, // lost finals that are worth a badge
  xp: [120, 260], // for a lost final and for a cup
};
// The Bell parry, White Bell's move.
export const TOLL = {
  reach: 4.5, // metres round whoever parried
  push: 9, // metres a second at which the others fly off
  up: 3.5,
  stun: 0.35,
  fuel: 1, // share of the tank it fills
};
// How one gets at the crews, by their tier (src/story/crews.js). The first tier can
// be fought from the start. The others let in whoever has beaten every boss of the
// tier before, has found their hideout up on the roofs, or has won enough matches.
export const GANGS = {
  invite: [0, 10, 24], // matches won that bring an invitation
  fame: [5, 14, 30], // and those after which the boss fights you without more ado
  street: 1.25, // health of a member one meets in the street, in shares of the usual
  purse: 60, // volts for one of them, times the tier
};
// The intro, in which one gets the skates. See src/story/prologue.js.
export const PROLOGUE = {
  from: [0, 52], // where the courier starts, north of the scramble
  sight: [34, 6], // metres skated, or seconds, until they see who goes up the tower
  skip: 0.7, // seconds of that which cannot be skipped
  ambush: 62, // metres from the garage at which the crew turns up
  walk: 30, // or so many seconds after that
  gap: 7, // how far off they stand
  rank: 0.3,
  damage: 0.3, // share of their usual blows
  door: 9, // metres from the garage that count as there
  hurt: 0.6, // health at which it ends too, and the seconds it takes at most
  chase: 16,
  fuel: 30, // the tank does not run dry while one tries the rocket
  burn: 1.1, // seconds of it that will do
  coils: 14,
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
  // Slower than this, in metres a second, the player is shown a tape with a
  // `cross` from the side: before them or, where there is no room for that, so
  // many radians round from there.
  calm: 3,
  views: [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2.4, -2.4, 3.14],
  tall: 1.9, // on the ground it goes round a rail lower than this, and
  clear: 0.35, // keeps so many metres from it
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
  tall: 4.4, // metres up a wall that only the long ride reaches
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
  title: 1, // a stage's name is up this long, and its first showing waits for it
  near: 1, // metres from where a drill is laid out that will do as well
  inset: 0.5, // metres inside its wall a tag is, as in the arenas
  // Where the moves on a wall and a rail are shown and tried, by arena. The
  // player is put at `stand` (x, z and the way they face), 7 to 9 metres from
  // the wall or rail, so that the guide goes past them side on; the lens is
  // CAMERA.distance behind them, with nothing between it and the guide from
  // his last stroke to the landing. `mark` is the place on the wall (`face`:
  // the way that looks) or on the rail. Along the wall, which is on
  // his left, the guide starts `back` metres before the mark and jumps `run`
  // metres on. On another arena, or if the guide cannot do it there, it is the
  // nearest wall, rail or tag.
  sets: {
    district: {
      // The long wall across from the expressway: nothing hangs on it, and the
      // road before it is empty but for the post of a gantry, which the lens
      // passes to the south of. The lesson hangs its own tag there: the two of
      // the arena are behind the billboards.
      wall: {
        stand: [-49, -5.5, Math.PI / 2],
        mark: [-41, 2, 3],
        face: [-1, 0],
        back: 6,
        run: 2.5,
      },
      tag: {
        stand: [-49, -5.5, Math.PI / 2],
        mark: [-41, 3.1, 1.3],
        face: [-1, 0],
        back: 7.7,
        run: 2.5,
      },
      // Near the end at which the guide hops on: he does it right before the
      // player. Whoever goes for the sign from there meets the rail at an
      // angle at which they get on, with most of it before them.
      rail: { stand: [3, -9, Math.PI / 2], mark: [10, 0.85, -3] },
    },
  },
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
  skin: 0.12, // never nearer to a wall than this
  low: 0.2, // nor to a slope
  offWall: 2.6, // metres it stands away from a wall that is ridden
  wallIn: 0.7, // seconds until it does
  // A corner that will be between it and the skater it has drawn in for before he
  // is round it: so many seconds ahead it looks, in steps of so many.
  sees: 0.3,
  soon: 0.05,
  shies: 12, // how fast it draws in where a wall is near, but not in the way
  eases: 30, // how fast it gets going and stops, there and back
  widen: 6, // how fast it goes back over the shoulder past a corner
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
  // With a wall behind the skater it goes round to where there is room, and
  // only then up. The stick and the keys do not feel that: see `steer`.
  near: 2.2, // metres it keeps from the body, if there is any way to
  room: 3.3, // with less than this behind the skater it goes round
  spare: 0.3, // and back once there is this much more
  back: 0.8, // for so many seconds
  step: 0.26, // radians between the ways it tries
  tries: 7, // to each side
  round: 0.45, // seconds it takes, or longer:
  roundNow: 0.3, // when it is squeezed right behind him
  fastest: 3.5, // radians a second it goes round at most
  fastestNow: 5.5,
  ahead: [0.25, 0.5], // seconds ahead of the skater it looks for walls
  liftIn: 0.3, // seconds to go up, and to look down
  liftNow: 0.08, // when the lens is nearly in him, or he out of the picture
  liftOut: 0.4,
  steep: 0.6, // radians it looks down at most
  inside: 0.35, // the chest is no further below the middle of the picture
  hold: 0.78, // and never further out than this share of half the picture
  over: 1.6, // metres it goes up at most for each it is behind him: he stays in it
  thin: 0.45, // a post is less than this from its middle to its side
  post: 0.25, // and may be in the way for so many seconds before it goes round
  anew: 0.7, // turned further than this, stick or keys mean another way
  touch: 0.04, // radians a hand has to turn it against its own way to stop that
  // In an exchange it looks over the shoulder, so that fist and foe are seen.
  shoulder: 1, // metres to the side
  fight: 3, // from this near
  fightEnd: 4.4, // to this far
  apart: [0.35, 0.75], // less, down to nothing, if the foe is this far beside
  fightIn: 0.45,
  fightOut: 0.7,
  exchange: 1.2, // seconds without a foe after which it may change sides
  close: 1.1, // metres nearer
  // Somebody goes down: both are kept in the picture.
  ko: 0.82, // seconds: held still .15, slow .42, and until he is down
  koIn: 0.2,
  koOut: 0.5,
  koNear: 4.2, // metres away, as near as both fit in
  koFar: 7.5,
  koFree: 3, // so far in front of the lens a body flies past at least
  koTurn: 0.7, // radians it turns at most
  koSide: 1.2, // seen further to the side than this it also goes round
};
// How a match ends. The camera goes round to the front of whoever has won, who
// then stands beside the report; the same, but slower, after a defeat.
export const FINALE = {
  report: 2.4, // seconds until the report
  lost: 2.6, // after a defeat, when the body has come to rest
  skip: 0.5, // from then on any key brings it
  // If it was a click, its buttons work after a pause of so many seconds without
  // one, and after so many in any case.
  deaf: [0.4, 1.5],
  off: 3, // metres a second, away from the wall somebody won on
  wait: 0.5, // seconds until the camera starts, if he is down on his skates
  rest: 1, // after a defeat
  latest: 1.1, // whatever he does
  swing: 1.1, // how long it takes
  calm: 1.7,
  side: 0.61, // radians beside his face
  far: 3.5, // metres away
  high: 1.3, // above his skates
  look: 1.05, // where it looks, the same
  low: 0.4, // and at somebody on the floor
  free: 0.4, // so much more it likes the side of the hand that holds nothing
  apart: 3, // and so much less a place from where somebody else hides him
  gap: 0.9, // metres beside the line to him that has to be free for that
  again: 0.5, // seconds until it looks for another place, if there is no room
  fov: 47,
  aside: 0.41, // he stands so far to the right, 1 is the edge of the picture
  width: 690, // pixels the report takes: further, where the window is small
  land: 0.14, // seconds on his skates after a win in the air, before he shows it
};
// Where skaters touch the ground: the paint their wheels leave, and their
// shadow, src/effects/place.js. In metres and seconds.
export const CONTACT = {
  above: 0.02, // the ground, for paint and shadow
  skin: 0.02, // the game has a skater so far off the face of a wall he rides
  sure: 0.08, // a skate must carry so much more than the other to get the paint
  swap: 48, // which goes over to it at this rate: nine tenths in .08 seconds
  hop: 0.45, // metres: wheels no higher than this still draw on the ground
  // The shadow: its size, how small it gets below somebody in the air, and how
  // dark it is; the rings it is made of, how dark each is, and how much nearer
  // to the lens than the ground they are drawn.
  size: 0.55,
  least: 0.35,
  round: 0.28,
  rings: [0.5, 0.88, 1],
  dark: [1, 1, 0],
  nearer: 0.06,
  feet: 0.6, // between his body (0) and the skates that carry him (1)
  sway: 12, // how fast it goes over from skate to skate, per second
  kerb: 0.07, // from so much of a difference in the ground it looks for an edge
  step: 0.6, // and more than this is another storey
  back: 0.15, // it takes so long to come up again there
  // The dark patch under each row of wheels: half its length and width, and gone
  // when the wheels are so high.
  long: 0.21,
  wide: 0.08,
  foot: 0.6,
  fade: 0.15,
};
// The streak of paint behind them, src/effects/fx.js.
export const STREAK = {
  life: 0.62, // seconds
  points: 42,
  every: 0.0155, // seconds between two of them, at least,
  apart: 0.25, // and metres
  back: 1.1, // metres that a skate may be behind the other
  even: 40, // how fast a corner in it runs out into a bend, per second
  edge: 0.02, // but not where the ground is so far from being one slope
};
// What is thinned out so that the player can be seen, src/effects/veil.js.
// Pairs are metres from the lens: nothing is left of it there, and all of it.
export const VEIL = {
  body: [0.9, 1.8], // skaters, with their hair, clothes and weapons
  crown: [3, 3.8], // the crown over somebody's head
  prop: [0.7, 1.7], // lamps, posts, lanterns, signs
  tree: [1.6, 4.2], // the crowns of trees
  ring: [2, 5], // rings and columns of light, which the lens can run into
  // Props between the lens and the player. So near to the line to his middle
  // they are thin, and so far from it whole again;
  tube: [0.7, 1.4],
  ahead: [0.15, 0.6], // whole up to so far in front of him, and thin from there
  least: 0.22, // how much of them stays
  up: 0.12, // his middle, above his hips
  thin: 1.6, // posts and beams no thicker than this count as props
  near: 0.3, // what is no further from a wall than this belongs to the wall
};
// How the camera turns to a move the course's guide is showing. Angles in
// radians from the middle of the screen, where the player stands.
export const WATCH = {
  side: 0.24, // at least this far to the right of the player
  edge: 0.6, // and no further out than this share of half the screen
  beside: 2.3, // nearer than this it needs no turn
  lead: 0.4, // seconds ahead of the guide it looks
  sway: 0.052, // a view turned by less than this
  within: 0.3, // in so many seconds is a hand at rest, not a touch
  still: 0.5, // seconds after a touch until it may turn to a showing again
  rate: 4.5,
  turn: 3, // radians per second at most
  round: 3.4, // and when what it turns to is right behind
  soft: 8,
  // It closes in on what is further off than `near` metres from the player,
  // all the way from `far`. (A fight, 5 or 6 metres off, stays as it is.)
  near: 5.6,
  far: 7,
  dip: 0.12, // metres it looks down for each metre ahead, at most
  zoom: 0.41, // on what is that far away, the field of view times this
  // Somebody higher up than this share of half the screen it looks up after (he
  // would be behind the bar of weapons), by
  high: 0,
  up: 0.44, // so many radians at most; and it opens up again if that leaves them
  top: 0.6, // above this share
  lift: 14, // how fast it looks up, and down again
  back: 1.2, // seconds until it is fully the player's again
  close: 3, // how fast it closes in
  open: 5, // and opens up again once it is the player's
  edgeWide: 0.16, // metres: the light along a marked wall or rail
  edgeOut: 0.2, // how far it stands out from a wall
  edgeLow: 0.6, // and how far below a wall's mark it runs
  name: 1.4, // metres above the guide's feet its name is on a wall
  sign: 3.3, // and above a mark the distance to it: clear of the guide there
};
// `crew`: how much of its own wits somebody from a crew has, in the story, the
// street and the cups. Those who skate for the player keep theirs.
export const DIFFICULTY = {
  easy: {
    id: "easy",
    crew: { react: 1.35, parry: 0.6, aggression: 0.8, damage: 0.75 },
    react: 0.36,
    parry: 0.1,
    aggression: 0.5,
    attackers: 1,
    damage: 0.7,
  },
  normal: {
    id: "normal",
    crew: { react: 1, parry: 1, aggression: 1, damage: 1 },
    react: 0.22,
    parry: 0.22,
    aggression: 0.75,
    attackers: 1,
    damage: 0.85,
  },
  hard: {
    id: "hard",
    crew: { react: 0.75, parry: 1.35, aggression: 1.15, damage: 1.2 },
    react: 0.13,
    parry: 0.42,
    aggression: 1,
    attackers: 2,
    damage: 1,
  },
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
// Trick Jam: see src/story/jam.js.
export const JAM = {
  time: 90, // seconds
  last: 4, // and for those in the air so many more to come down
  // What a rival's tricks are worth there, next to the player's, and what the
  // score pays afterwards, next to a match's.
  rivals: { easy: 0.5, normal: 0.75, hard: 1 },
  pay: 0.4,
  hop: [0.1, 0.35], // how often rivals hop into a trick: always, and by nerve
};
export const SCORE = {
  fooled: 120, // somebody hit your copy
  clamped: 120, // or ran into your clamp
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
  "Pop-up": 40,
  "Boosted jump": 70,
  "Sky jump": 120,
  Tag: 0,
  ...Object.fromEntries(STUNTS.filter(Boolean).map((q) => [q.name, q.points])),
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
  away: 90, // seconds a seat in a quick match is kept for whoever dropped out
};
// Quick matches, which the server in server/ runs.
export const QUICK = {
  blip: 2, // seconds somebody is gone before the others are told
  two: 10, // seconds until the match once there are two
  four: 3, // and once the room is full
  late: 5, // at least so many after somebody has come in
  report: 20, // after a match, for those who are still reading the report
  // Of the server, for pages that do not come from it, as the app. The build puts it
  // in: SERVER=https://play.example.com npm run build (server/HOSTING.md).
  address: typeof SERVER === "undefined" ? "" : SERVER,
};
// The rating against other people (src/net/rating.js).
export const RATING = {
  start: 1000,
  least: 100,
  most: 4000,
  step: 24, // the most a match changes it
  fresh: 48, // and in the first `soon` matches
  soon: 10,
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
// How bodies move. Only drawing reads these; no rule does. The motions
// themselves are in src/animation: AUTHORING.md there says which file has which.
// A spring is [how stiff, in radians a second; damping, 1 for no swing back].
export const ANIM = {
  // The body leans into what it feels: its weight and its own acceleration.
  lean: {
    g: 9.8, // what a gentle bend is weighed against
    side: 0.87, // radians it comes near and never reaches: 50 degrees sideways
    fore: 0.44, // and 25 ahead or back
    felt: 20, // how fast an acceleration is felt, per second
    air: 0.25, // share of it in the air, where there is nothing to lean on
    hips: [16, 0.65], // skates and hips go first: how stiff, how damped
    chest: [18, 0.6], // then the chest, and swings past
    late: 9, // how fast the weight follows skates that shoot out from under it
    throw: 0.6, // metres they do so for a lean of 45 degrees
    out: 0.26, // and at most
  },
  // How fast the drawn body turns to where the skater is heading.
  turn: {
    quick: 32,
    blow: 44, // winding up a blow, so that it faces its target in time
    slow: 14, // for half a turn at once: it takes about a quarter of a second
    felt: 12, // how fast it is forgotten that it has just gone round
    sharp: 0.42, // and from how many radians on that is a turn on the spot
    from: 0.8, // radians still to go at which it starts to slow down
    to: 2,
    wall: 22,
    splat: 60, // against a wall, and flat on it
  },
  // Legs as springs: how far the hips sink when the skates hit the ground.
  hip: { out: 1.42, into: 0.75 }, // how far a leg turns in it, in radians
  legs: {
    soft: 15, // how stiff they are on ramps and kerbs, and at least
    damp: 0.55, // comes up 13 % too far, and settles
    slow: 5, // how stiff they are in coming up from the hardest landing
    first: 0.52, // how far that goes down for its speed, over how stiff it is
    depth: 0.014, // metres for each metre a second of a ramp or a wall
    fall: 0.34, // metres they give in the hardest landing
    deep: 14, // at this speed, metres a second, it is 63 % of that
    worst: 29, // no harder than this, metres a second
    heel: 30, // stiffness of a heel that lifts because the boot holds the shin
    shove: 3, // m/s that the ground gets a body up with that is in it
    settle: 16, // and how soon it is down again
    most: 0.42, // metres, whatever comes together
    lift: 0.12, // how far they may rise off a crest
    push: 1.6, // metres a second the hips rise ahead of the skates in a jump
    ramp: 0.7, // share of a slope's kick that the knees take
    wall: 0.6, // and of running up a wall
    later: 2, // how fast a landing is put off that seemed near, seconds a second
  },
  // Seconds a push takes: from a stand, rolling slowly, cruising, sprinting, and
  // for somebody who has more speed than that and no boost: he lets it roll, and
  // goes from skate to skate. What a push takes with boost is up to the skater,
  // see `push`; `change`: how fast one goes over into the other, per second.
  // `cross`: a bend is skated in crossovers after so many seconds, between these
  // two speeds. `start` is never reached, it is where the time of a push heads
  // for as somebody shoots off: how hard that is comes to .56 at the most, and
  // the first push has to be over in .2 seconds. More than `hardest` does not
  // count for it.
  stride: {
    start: -0.04,
    hardest: 0.58,
    slow: 0.62,
    cruise: 0.52,
    sprint: 0.44,
    race: 0.78,
    change: 15,
    cross: [0.3, 5.5, 60],
  },
  // The game may give a skater another speed at once; what is drawn has it a
  // moment later. How fast it catches up, per second: skating, in a dodge, in a
  // blow (that many times the time that is left until it lands), when hit, and
  // from the side onto a wall or a rail. `jump`: metres a second it is off its
  // own speed when the game did not move it, but put it somewhere. `float`: how
  // fast the weight gets above the skates in the air, at most. From one rail to the
  // next he hops if they are more than `gap` metres apart, up to `hop` high.
  trail: {
    w: 12,
    dodge: 18,
    blow: 2.6,
    hit: 45,
    onto: 30,
    jump: 8,
    float: 4,
    gap: 0.3,
    hop: 0.25,
  },
  steps: 45, // how fast a skate settles after a kerb, per second
  kerb: 16, // and how fast the hips do
  ledge: 0.34, // metres: a higher step is an edge, and beyond that skates stay level
  // Drawn beside his place somebody in the air is as far above the slope there, once
  // he is less than `high` metres up or lands within `soon` seconds. He gets there
  // no faster than `fast`, in metres a second.
  level: { high: 0.8, soon: 0.25, fast: 8 },
  path: 30, // how fast skates turn to where they roll
  poise: 24, // how fast the weight gets over the skates that carry it
  clear: 45, // how fast arms get out of the way of the body
  ground: { off: 0.07, on: 0.05, wall: 0.13 }, // seconds to leave it, and to take it
  // A heavy blow that is held back. From `from` of a full charge on the fist
  // trembles by up to `fist` metres (and what it holds and the trunk by `trunk`
  // radians), `beats` radians a second fast. Past `full` he drops by `dip` metres
  // more, his trunk folds over it by `fold` radians, and he trembles `taut` times as
  // much: that is the sign that it is full. When he lets go all of it goes `back`
  // metres further first, for `kick` seconds.
  gather: {
    from: 0.35,
    fist: 0.017,
    trunk: 0.014,
    beats: 71,
    full: 0.8,
    dip: 0.13,
    fold: 0.22,
    taut: 1.9,
    back: 0.05,
    kick: 0.036,
  },
  // How far a blow goes out of its way to land, in metres: how much the body
  // rolls on or back for it (`fast` metres a second at most; and `home`, how
  // fast it is where it was again), how far away somebody can be, how far before
  // the middle of his trunk it lands,
  // and how high if its clip does not say. `turn` is how fast a forearm turns
  // over for a weapon and `over` how much easier the other way to hold it must
  // be; `wall` is how far wheels are from a wall.
  reach: {
    roll: 0.9,
    back: 0.55,
    near: 1.05, // and no nearer to him than this
    beside: 0.57, // hips from hips, until the blow has landed
    part: 22, // which holds him off at so many metres a second at most
    loose: 0.35, // metres from a body: further off a weapon has not got to it
    sag: 0.15, // and its star may be so much lower on him than it is
    fast: 14,
    least: 0.03, // seconds that the way to him takes at least
    rush: 36, // and how fast that can be, metres a second
    haste: 660, // how much faster a body gets in a second, at most
    ahead: 0.15, // seconds before a contact in which it gets there evenly
    sure: 0.06, // seconds in which an arm makes up its mind to reach for him
    wrist: 34, // radians a second a hand turns against its forearm
    home: 9,
    face: 1.3, // how far round it turns for that, in radians
    round: 24, // and how fast
    most: 0.8, // and how far the arm or leg helps
    // What those are too short for he whom it hits is drawn closer: so many
    // metres at most, and no faster than so many a second. The blow throws him from
    // there, and so fast, per second, he gets back to where the game has him.
    come: 0.6,
    pull: 9,
    thrown: 13,
    high: 0.4, // how much a blow would rather land as high up as it says
    far: 3.2,
    skin: 0.15,
    shield: 0.2, // and so much further out are the forearms of a guard
    give: 0.04,
    gives: 0.22, // metres a blow throws him back in the picture in which it lands
    jolt: 0.36, // and how far it may leap after him in that one
    up: 1.32,
    rise: 0.6, // metres an elbow goes up to one who is as high, a dive to one higher
    // How high somebody has to hang, metres above the one who strikes from the
    // ground, before that one jumps at him: not at all, and at twice this with
    // all he has, which is `hop` metres. How long the way up takes at most, how
    // fast it still goes when the blow lands, how it falls after that, metres a
    // second squared, and how much of the landing the knees take.
    low: 0.6,
    hop: 1,
    spring: 0.12,
    hang: 0.8,
    drop: 38,
    knees: 1.6,
    shin: 0.1, // how far before the shin a sweeping skate is, by its middle
    // A dive hits from a body's length above: how far the drawn body goes down
    // for it. `tread`: seconds until the knee has given on the one below, until it
    // has pushed off, and until the dive is over; how fast it still sinks as it
    // meets him, and rises when it leaves him.
    stoop: 1.5,
    tread: [0.045, 0.11, 0.34],
    sink: 12,
    push: 10,
    turn: 42,
    over: 0.8,
    wall: 0.44,
    hand: 30, // radians a second a hand that does not strike goes round its shoulder
    elbow: 26, // radians a second an elbow goes round its arm, at most
    knee: 13, // metres a second a knee goes round a leg that does not stand
    swing: 34, // and how fast that leg turns when it is folded, in radians
  },
  // Whoever is knocked out, and everybody once a match is over: the rules have let
  // go of them, and src/animation/falls.js moves them.
  fall: {
    lies: 2.3, // seconds he is seen, from the blow. Less than STORY.waveGap, or he
    // vanishes when the next wave needs his skater
    gone: 0.4, // and blinks before he is gone
    g: 24, // metres a second squared
    rub: 15, // what the ground takes of his speed while he slides
    stops: 7, // and what skates that are turned across take
    brakes: 1.1, // and more of it the faster they are, each second
    flees: 3.5, // metres a second he is faster than whoever comes after him
    close: 4, // metres: what comes from further off was thrown
  },
  // Walls beside a body, see src/animation/room.js. How far from its skater one
  // is looked for, and how many seconds before he gets there it counts. Then how
  // much room, in metres, hips, shoulders, the middle of the head, knees, elbows,
  // hands, wheels and a weapon need up to it, and `soft`: so far ahead of that
  // the body begins to be held, and `brake` seconds of its way sooner, `slows` for all that is loose. `give`: how
  // much faster than it comes it is held off, metres a second. `lean`: how much of
  // a lean that is done for; what is more than that is not leant: `early` seconds
  // before it gets there, and so `stiff`. `home`: how fast it goes back, and
  // `press` how fast it does when he is thrown flat against the wall: then he
  // needs the share `flat` of all that room. A hand
  // goes to the wall when the shoulder will be there in `sees` seconds, `takes` so
  // long for that at least, stays while it is pressed on and for as long as it `holds`, and
  // `lets` go. `props`: the share of being stopped by a wall that he does not have
  // to lean against, and `knees` how much they give for it.
  room: {
    near: 1.9,
    ahead: 0.09,
    hips: 0.2,
    shoulder: 0.12,
    head: 0.23,
    knee: 0.07,
    elbow: 0.06,
    hand: 0.045,
    skate: 0.06,
    tool: 0.03,
    soft: 0.07,
    brake: 0.02,
    slows: 0.03,
    give: 7,
    lean: 0.1,
    early: 0.12,
    stiff: 26,
    home: 10,
    press: 20,
    flat: 0.62,
    sees: 0.16,
    takes: 0.06,
    holds: 0.13,
    lets: 0.16,
    props: 0.65,
    knees: 0.6,
  },
  // A change of motion keeps every joint's place and speed; what is left of
  // the last one dies away in so many seconds.
  blend: {
    ride: 0.24,
    boost: 0.26,
    slide: 0.2,
    air: 0.16,
    dash: 0.09,
    wall: 0.18,
    rail: 0.16,
    guard: 0.12,
    parry: 0.07,
    dodge: 0.08,
    use: 0.13,
    carry: 0.24,
    hurt: 0.08,
    held: 0.62, // so much of that is over in the picture that stands still
    down: 0.16,
    any: 0.14, // for whatever else jumps
    end: 0.3, // out of a blow
    blow: 0.72, // into one: this share of its windup, but no more than
    blowMost: 0.17,
    blowLeast: 0.045,
    free: 0.13, // for the head and the arm that does not strike, at least
  },
  // Chest, head, arms and hips hang on springs of their own: how stiff, how
  // damped.
  loose: {
    chest: [18, 0.6],
    head: [20, 0.7],
    arm: [11, 0.45],
    hips: [14, 0.7],
    trail: 0.11, // radians the arms are behind for each g
    drop: 0.45, // radians a second they fall on by for each one of a landing
    nod: 0.14, // and the head
  },
  // An arm that carries something goes with the stride, and the end of the weapon
  // comes after it, see `haul` in carry.js. `full`: radians that the arms swing
  // apart in a full stride. `who`: how much of it each of the four lets happen.
  // Then for each weapon: `arm` how much of what its pose says the arm does,
  // `late` how stiff it is held (the end follows 2 over this seconds behind),
  // and how far its end goes to the side and down, in radians.
  carry: {
    neck: 0.17, // metres that a shaft stays away from the middle of neck and head
    full: 0.95,
    who: [1.1, 0.7, 1.5, 1],
    BAT: { arm: 1, late: 17, wide: 0.12, dip: 0.1, dips: 1 },
    STICK: { arm: 0.9, late: 16, wide: 0.1, dip: 0.08, dips: 0.9 },
    BOOMERANG: { arm: 1, late: 26, wide: 0.26, dip: 0.12, dips: 0.3 },
    // In a hard bend every push shows in the arm that carries: so many times as
    // far the end of a long weapon goes round and up, and so much more the arms
    // swing with a boomerang.
    bend: { wide: 2.6, dip: 2.2, light: 0.6 },
    // Seconds to put a weapon away over the shoulder or to the hip, to reach
    // there with an empty hand, to get one out, for the hand to come back
    // empty, and to go over from the one place to the other; in the last or first
    // `shrink` of that the weapon itself goes or comes. `gone`: how long one that
    // is used up or dropped is still seen in the hand. `dip`: how far the
    // shoulder gives way, in radians, when a heavy one arrives (`dips`).
    way: {
      away: 0.12,
      reach: 0.09,
      out: 0.12,
      home: 0.15,
      over: 0.07,
      shrink: 0.05,
      gone: 0.14,
      dip: 0.09,
    },
  },
  // Where the head looks: how fast it turns, how far to the side and up, and
  // how much further round a bend than it goes.
  look: { w: 11, whip: 26, side: 1.2, up: 0.7, ahead: 0.4 },
  // What sort of body it is. One set of clips makes four people:
  //   quick, damp  stiffness and damping of the springs
  //   gap          time between hips, chest and fist in a blow
  //   load, after  how late a blow is wound up, how long it swings on
  //   depth, twist how low it goes and how far the chest turns
  //   low, wide    metres its stride is lower and wider
  //   lean         degrees its chest is further down
  //   swing, loose of the arms
  //   arms         degrees they are held further out, and bent more
  //   pace, land   of the stride, and how deep it lands
  //   push         seconds a push takes with boost
  //   sway, tilt   how far hips and trunk go over to the skate that carries
  //   bob          metres the body sinks into each push
  //   skip         how much longer the right push is than the left, in rounds
  //   girth        metres more that whoever hits him, or is hit by him, is kept
  //                away before that
  //   way          how the stride itself is their own, see `four ways to skate` in
  //                skating.js. Lists are for rolling, striding, sprinting, with
  //                boost, racing, and out of a stand:
  //     down, hips, chest  metres that the hips are lower, degrees that pelvis and
  //                        rib cage are further ahead
  //     share              how much of what follows there is
  //     out, back, lift    times as far as a push goes out and behind, and as high
  //                        as the skate comes round
  //     cross, late        metres it passes behind the other one, and rounds that it
  //                        comes back later
  //     knee, drop         degrees the knees are turned out, times the pelvis tilts
  //     aside              how much of the arm that does not swing, see ASIDE
  build: [
    // Kiri: a snap
    {
      quick: 1.2,
      damp: 1.05,
      gap: 0.75,
      load: 0.95,
      after: 0.8,
      depth: 1,
      twist: 1,
      low: 0.02,
      wide: -0.02,
      lean: 3,
      swing: 1,
      arms: [-4, 24],
      loose: 0.9,
      pace: 1.1,
      push: 0.4,
      land: 0.9,
      sway: 0.8,
      tilt: 0.8,
      bob: 0.018,
      way: {
        down: [0, 0, 0, 0, 0, 0],
        hips: [1, -1, -2, -2, 0, 0],
        chest: [2, -3, -5, -4, -2, 0],
        share: [1, 1, 1, 0.6, 0.6, 0.5],
        out: 0.9,
        back: 0.95,
        lift: 1.1,
        cross: 0,
        late: 0,
        knee: -2,
        drop: 0.9,
        aside: 0,
      },
      skip: 0,
      girth: 0,
    },
    // Bo: a truck
    {
      quick: 0.78,
      damp: 1.2,
      gap: 1.4,
      load: 1.1,
      after: 1.3,
      depth: 1.12,
      twist: 0.85,
      low: 0.03,
      wide: 0.08,
      lean: 0,
      swing: 0.85,
      arms: [11, -6],
      loose: 0.8,
      pace: 0.88,
      push: 0.475,
      land: 1.2,
      sway: 1.3,
      tilt: 1.2,
      bob: 0.022,
      way: {
        down: [0.04, 0.055, 0.06, 0.05, 0.045, 0.03],
        hips: [3, 6, 7, 6, 3, 2],
        chest: [6, 11, 11, 9, 5, 4],
        share: [0.4, 1, 1, 0.7, 0.7, 0.5],
        out: 1.14,
        back: 0.95,
        lift: 0.92,
        cross: 0,
        late: 0,
        knee: 2,
        drop: 1.3,
        aside: 0,
      },
      skip: 0,
      girth: 0.17,
    },
    // Juno: a dancer
    {
      quick: 0.95,
      damp: 1,
      gap: 1,
      load: 1,
      after: 1.1,
      depth: 0.95,
      twist: 1.05,
      low: 0.03,
      wide: -0.04,
      lean: 2,
      swing: 1,
      arms: [6, -20],
      loose: 1.15,
      pace: 0.93,
      push: 0.455,
      land: 0.85,
      sway: 0.82,
      tilt: 0.55,
      bob: 0,
      way: {
        down: [-0.03, -0.045, -0.05, -0.04, -0.03, -0.02],
        hips: [-4, -7, -9, -8, -4, -3],
        chest: [-8, -13, -15, -13, -8, -6],
        share: [1, 1, 1, 0.7, 0.7, 0.5],
        out: 0.74,
        back: 1.2,
        lift: 1,
        cross: 0.03,
        late: 0.01,
        knee: 0,
        drop: 0.7,
        aside: 0.92,
      },
      skip: 0,
      girth: 0,
    },
    // Vale: a cat
    {
      quick: 0.9,
      damp: 0.8,
      gap: 1.15,
      load: 1,
      after: 1.15,
      depth: 1.05,
      twist: 1.12,
      low: 0.01,
      wide: 0.02,
      lean: 0,
      swing: 1,
      arms: [3, -10],
      loose: 1.2,
      pace: 1,
      push: 0.43,
      land: 1,
      sway: 1.12,
      tilt: 1.45,
      bob: 0.008,
      way: {
        down: [0.03, 0.035, 0.03, 0.025, 0.02, 0],
        hips: [-1, -2, -3, -3, -2, 0],
        chest: [-4, -4, -6, -6, -4, -3],
        share: [1, 1, 1, 0.7, 0.7, 0.5],
        out: 1,
        back: 1.08,
        lift: 1.05,
        cross: 0.12,
        late: 0,
        knee: 1,
        drop: 1.5,
        aside: 0.75,
      },
      skip: 0.018,
      girth: 0,
    },
  ],
};

const HAIR = {
    stiff: [120],
    damp: [6],
    reach: [40],
    hard: 3,
    air: [0.6, 0.02],
    flutter: 0.015,
    lift: 0.012,
  },
  JACKET = {
    stiff: [120],
    damp: [7],
    reach: [50],
    hard: 3,
    air: [0.5, 0.02],
    flutter: 0.02,
    lift: 0.065,
    fast: 3.5,
  };
// What hangs loose on the skaters and follows by itself, see
// src/animation/sway.js: the names are those of the strands in tools/bodies.mjs.
export const SWAY = {
  g: 15, // how much it weighs, metres a second squared
  // The game changes speed harder than any body could take. Hair and cloth feel
  // this share of it, and never move faster against the body, in metres a second,
  // nor are they pushed out of it any faster.
  felt: 0.6,
  fast: 5,
  // Of a head that bobs about on the body they feel little, if it is slower than
  // this.
  bob: 3,
  breeze: 0.5, // the air is never quite still, metres a second
  beat: [1.4, 0.14], // flutters a second when still, and more for each metre a second
  most: 24, // no more flutter than at this speed
  thick: 0.03, // so far from the ground and from walls its middle stays
  // For each link of a strand from its root, or for all that follow:
  //   stiff    how hard it goes back to its shape, over what its weight does
  //   damp     how fast it comes to rest, per second
  //   reach    degrees that it can turn
  //   thick    if it is thicker than others, see above
  // and for all of it:
  //   hard     how much stiffer it gets the further it is turned
  //   air      how the air holds it: at any speed, and more the faster
  //   flutter  how much the air shakes it
  //   lift     how much the air gets under it and blows it out
  //   rub      how many times more it is braked where it lies on the body
  //   leg      it lies on the leg it stays out of, and turns to where that turns
  //   fast     if it is slower than others, see above
  // A ponytail swings by itself about as often as a skater strides. Held any
  // looser, three links in a row make a lash of every stride. It gets stiffer
  // well before it can turn no further, or it would lie against that and stand
  // like a board in every fall.
  Tail: {
    stiff: [70, 45, 45],
    damp: [10, 15, 18],
    reach: [62, 45, 45],
    thick: [0.09, 0.08, 0.05],
    hard: 1.5,
    air: [0.85, 0.012],
    flutter: 0.025,
    lift: 0,
  },
  Scarf: {
    stiff: [60],
    damp: [5],
    reach: [42],
    hard: 1,
    air: [0.8, 0.05],
    flutter: 0.012,
    lift: 0.04,
  },
  // Juno's bob: behind, on its left and the lock over her face.
  Bob: HAIR,
  Wing: HAIR,
  Lock: { ...HAIR, reach: [35] },
  // An open jacket, all around. The air gets in at the front and blows it up; the
  // back is in the lee.
  LeftFlap: JACKET,
  RightFlap: JACKET,
  LeftSide: JACKET,
  RightSide: JACKET,
  Hem: { ...JACKET, air: [0.3, 0.008], lift: 0.05 },
  // It hangs from the belt over a thigh. That comes up under it at every stride,
  // and the strap goes along: any faster, and it would be kicked up like a stick.
  Strap: {
    stiff: [10],
    damp: [3],
    rub: 12,
    leg: true,
    fast: 2.5,
    reach: [110, 60],
    hard: 0.5,
    air: [0.3, 0.004],
    flutter: 0.004,
    lift: 0.004,
  },
};

// Kagari Ward, the town between the matches.
export const RADAR = {
  reach: 60, // metres from the middle of the radar to its rim
  match: 34, // the same in an arena
  call: 110, // arenas nearer than this show at the rim
};
// Signs over what there is to do in town.
export const SIGNS = {
  high: 2.9, // metres above the street, clear of a skater's head
  size: 1.15, // metres across, near by
  grow: 0.034, // and at least so much for each metre of distance
  far: 75, // metres at which they are gone
  mark: 14, // metres from which the distance on the screen is left out
  near: 5, // from here on they fade: the line below says what it is
};
export const TOWN = {
  sight: 110, // metres from the lens beyond which no other skater is drawn
  reach: 3.2, // metres from a door, a machine or a friend at which it answers
  chapter: [7, 4.5], // the next chapter: metres before its gate, and beside it
  tell: 20, // seconds before it is said again that a move is not won yet
  high: 2.5, // and so far above or below it at most
  grab: 1.7, // metres from the middle of a capsule at which it opens
  power: 14, // power a second: nobody runs out of it
  fuel: 2, // rocket fuel a second on top of the usual
  arrive: 0.7, // seconds in another part of town before its name comes up
  friend: 9, // metres at which a friend turns to look at the player
  volts: [40, 80, 160, 750], // in a capsule, by grade
  // On top of the spires, one after the other as in maps/spires.js: a look that
  // no shop has, or one of the best parts.
  rare: [
    "aura:skyline",
    "part:cloudstep",
    "trail:aurora",
    "part:storm",
    "part:tramline",
  ],
  parts: { 6: "coolers", 15: "climbers", 20: "hammers" }, // capsules with a part too
  all: { volts: 1500, cosmetic: "trail:prism" }, // for every capsule there is
  drink: 10, // volts for a can: turbo wheels for a while
  turbo: 10, // seconds of it
  bowl: 25, // volts for noodles: a hint to a capsule that is still hidden
  safe: 1.2, // seconds on solid ground before a place counts as one to return to
};
// ---------------------------------------------------------- other people
// How other people's skaters are drawn in town (src/effects/others.js). A level
// holds for so many of the nearest within so many metres; the rest take the last.
// `every`: pictures from one new pose to the next. `hair`: it swings.
export const OTHERS = {
  levels: [
    { most: 2, within: 9, mesh: 0, every: 1, hair: true },
    { most: 6, within: 24, mesh: 2, every: 2, hair: false },
    { most: 99, within: 1e9, mesh: 3, every: 3, hair: false },
  ],
  stay: 1.15, // times as far before one goes over to a lighter level
  gone: 130, // metres from which nobody is drawn
  rate: 10, // pictures a second that each game sends of its skater
};
// The town that people on one server share (src/net/square.js, server/town.js).
export const SQUARE = {
  most: 20, // in one town; the next has a town of their own
  late: 1.6, // pictures behind the newest in which the others are shown
  say: 1.5, // seconds between two greetings
  ask: 3, // and between two challenges
  dare: 20, // seconds to say yes
  peace: 90, // seconds until whoever said no can be asked again
  silent: 60, // seconds without a picture until one counts as gone
  name: 30, // metres from which names show
  meet: 3, // metres to talk to somebody
  fresh: 1, // seconds a new name or outfit has to stay until the others see it
  first: 2, // seconds until a server that did not answer is asked again; then twice that
  back: 8, // seconds before the next try after the line has gone
};
// The same for those in a match, who take every pose whatever their level. The
// player's own skater is always whole and not counted here. Meshes: 0 about 50,000
// triangles, 1 24,000, 2 12,000, 3 3,500; weapons in hands are lighter from `tool`
// metres on. Six of them with the arena stay under 300,000.
export const FIGHTERS = {
  levels: [
    { most: 1, within: 6, mesh: 0 },
    { most: 1, within: 12, mesh: 1 },
    { most: 99, within: 32, mesh: 2 },
    { most: 99, within: 1e9, mesh: 3 },
  ],
  stay: 1.15,
  tool: 9,
  // A picture with more triangles than `full` has nobody whole but the player, until
  // `calm` seconds have passed with fewer than `rest`.
  full: 288000,
  rest: 245000,
  calm: 3,
};
// ---------------------------------------------------------------- touch
// The controls on the glass of a phone held sideways, see src/core/touch.js.
// Sizes are CSS pixels on a screen `high` pixels high and grow and shrink with
// it. Buttons are [from the right edge, from the bottom edge, across], to their
// middle, inside the safe area; a negative second number counts from the top.
export const TOUCH = {
  high: 390,
  scale: [0.8, 1.35], // at least and at most
  // From the right edge and the bottom, and how wide. The big one is under the
  // thumb, four lie round it, and the small ones come up when they are of use.
  buttons: {
    attack: [60, 58, 96],
    jump: [160, 42, 68],
    dash: [140, 120, 62],
    guard: [58, 160, 64],
    special: [218, 92, 50],
    gear: [124, 188, 48],
    lock: [38, 228, 44],
    auto: [38, 228, 44], // in lock's place, in town
    swap: [190, 162, 48], // only while there is something to swap
    trick: [232, 32, 56], // in the air, and where nobody fights
    pause: [26, -26, 44],
  },
  hold: 0.17, // seconds until a held button is more than a tap: see GLASS
  grace: 1.15, // a touch this far out, in radii, still counts
  // A thumb may slide from any of these on to the others without lifting, and
  // each does its move in turn: see `slide` in touch.js.
  slides: ["attack", "jump", "dash", "guard", "special", "gear", "trick"],
  enter: 0.85, // how far on to the next it must be, in radii
  rush: 1500, // CSS pixels a second: a button crossed faster than this counts
  dwell: 0.035, // only when the thumb is still on it so many seconds later
  corner: 0.6, // or has turned there by so many radians
  timed: 0.1, // a step asked for so shortly before it may come is "Perfect"
  stray: 42, // this far from every button it turns the view instead
  pace: 0.05, // seconds at least between two steps of a slide
  sign: [10, 28], // room a name bar needs below its middle, and above it
  names: 5, // matches for which the buttons bear their names
  late: 0.7, // and at most, whatever the skater is doing
  stick: {
    zone: 0.42, // share of the width where the left thumb lands
    radius: 50, // it comes along if the thumb goes further
    full: 28, // and is all the way over from here
    rest: [92, 88], // where its shadow waits, from the left and the bottom
  },
  look: 2.3, // pixels of a mouse for one of a finger
  slop: 14, // a finger on a button turns the view only after this many
  guard: 0.14, // seconds until a held Guard is more than a parry, unless steering
  // A blow slid to from Guard waits this long from when that went down: until
  // COMBAT.parryRecover is over, less some of COMBAT.buffer.
  follow: 0.24,
};
