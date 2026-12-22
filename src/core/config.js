// Every gameplay number lives here. Units: metres, seconds, radians.
export const MOVE = {
  coast: 12, // no input: always rolling
  push: 15.5, // W
  boost: 23, // Shift
  accel: 30, // below target speed
  igniteKick: 4, // instant speed when boost starts
  overspeedDrag: 0.5, // per second, only on speed above target: tricks stay fast
  maxSpeed: 36,
  brake: 7, // exponential rate, stops in about half a second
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
  slideBurst: 3.5,
  slideBurstMax: 8,
  reverseTap: 0.28, // double-tap window
  reverseKeep: 0.92,
  slopePull: 13, // downhill gain, uphill cost
  stunFriction: 2.4,
};
export const AIR = {
  jump: 8.9,
  gravityUp: 22,
  gravityDown: 31,
  cut: 0.48, // vertical speed kept when jump is released early
  coyote: 0.11,
  buffer: 0.13,
  steer: 3.6,
  grip: 4.2,
  dash: 9, // added to current speed
  dashMin: 20,
  dashLift: 2.4,
  dashTime: 0.17,
  terminal: 34,
  rampPop: 1.18,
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
  splatSpeed: 11,
  splatDamage: 5,
  splatStun: 0.62,
  down: 0.42,
  getUpSafe: 0.4,
  lockBreak: 6, // hits in one string before the victim bursts free
  finisherHp: 22,
  botVsBot: 0.55, // keeps rounds long enough for the player to matter
  spinCost: 35,
  signatureCost: 40,
  lock: 25,
};
export const MATCH = {
  time: 210,
  zoneStart: 66,
  zoneEnd: 22,
  zoneTime: 150,
  zoneDamage: 5,
};
// Hold `need` tags for `hold` seconds to win without a knockout.
export const TURF = { need: 5, hold: 12, radius: 2.4, power: 30, heal: 10 };
export const RACE = { radius: 3.4, power: 12 };
// `hold`: share of the flight that ignores steering. An air dash breaks out.
export const PAD = { hold: 1, power: 6 };
export const CAMERA = {
  distance: 4.7,
  distanceFast: 6.1,
  height: 2.25,
  look: 5,
  fov: 68,
  fovFast: 86,
  follow: 9,
  followTurn: 13,
  roll: 0.055,
  wallRoll: 0.2,
  mouse: 0.0034,
  shake: 1,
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
