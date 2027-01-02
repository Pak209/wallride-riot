// What the controls are called on screen. No DOM, so that a test can hold it
// against what the training course names.
export const KEYS = {
  jump: ["Space", "A"],
  boost: ["Shift", "RT"],
  guard: ["F", "LT"],
  heavy: ["X", "Y"],
  light: ["Click", "X"],
  lock: ["Tab", "Click R stick"],
  auto: ["T", "Hold R stick"],
  swap: ["V", "D-pad down"],
  trick: ["B", "LT in the air"],
  gear: ["E", "RB"],
  dodge: ["C", "B"],
  parry: ["F", "LB"],
  spin: ["Q", "D-pad up"],
  special: ["R", "Click L stick"],
  move: ["W A S D", "Left stick"],
  look: ["Mouse", "Right stick"],
  item: ["4", "D-pad right"],
  weapon: ["2", "D-pad left"],
  again: ["H", "Select"],
  map: ["M", "Select"],
  call: ["H", "Select"],
};
// What a control does, under its key on the course's card.
export const ACTS = {
  move: "Skate",
  boost: "Boost",
  guard: "Guard",
  jump: "Jump",
  light: "Light",
  heavy: "Heavy",
  dodge: "Dodge",
  parry: "Parry",
  gear: "Weapon",
  special: "Special",
  spin: "Shockwave",
  item: "Power-up",
  lock: "Lock on",
  auto: "Auto-skate",
  swap: "Swap",
  trick: "Trick",
  weapon: "Take",
};
// Sticks that are pressed down, by the letter on them.
export const CLICKS = { special: "L", lock: "R" };
// On a phone: the names of the buttons on the glass, two moves to some of them
// (GLASS in src/core/touch.js), and the slots of the bag to tap.
export const FINGERS = {
  jump: "Jump",
  boost: "Dash",
  guard: "Guard",
  heavy: "Attack",
  light: "Attack",
  lock: "Lock",
  swap: "Swap",
  trick: "Trick",
  gear: "Weapon",
  dodge: "Dash",
  parry: "Guard",
  spin: "Hold Special",
  special: "Special",
  move: "Left thumb",
  look: "Right thumb",
  item: "Slot 4",
  weapon: "Slot 2",
  again: "Replay",
  pause: "Pause",
  auto: "Hold Lock",
  map: "Tap the radar",
  call: "Hold Weapon",
};
// The name of a control on a controller (`pad`), on a phone (`pad` is "touch"),
// or with classic steering
// (`tank`). One that is not listed goes by its own name.
let moved = {}; // controls the player has put elsewhere, see namesOf in binds.js
export const rename = (names) => (moved = names);
export const isMoved = (k, pad) => !!moved[k]?.[pad ? 1 : 0];
export const keyName = (k, pad, tank) =>
  (pad !== "touch" &&
    !(k === "guard" && tank && !pad) &&
    moved[k]?.[pad ? 1 : 0]) ||
  usual(k, pad, tank);
const usual = (k, pad, tank) =>
  pad === "touch"
    ? FINGERS[k] || k
    : k === "guard" && tank && !pad
      ? "S"
      : KEYS[k]
        ? KEYS[k][pad ? 1 : 0]
        : k;
