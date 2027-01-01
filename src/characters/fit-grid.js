// How the maps in models/looks.json are laid out, for fit.js, which reads them, and
// tools/pack-looks.mjs, which makes them.
// The maps of the head: AZ steps around it, from the front to its left, and EL
// from LOW degrees to straight up. A byte is a millimetre from its middle.
export const AZ = 48,
  EL = 26,
  LOW = -60;
// Of the trunk: AROUND steps around the line x = 0, z = AXIS, in ROWS that are STEP
// apart, from FOOT upwards.
export const AROUND = 32,
  ROWS = 14,
  FOOT = 0.97,
  STEP = 0.04,
  AXIS = -0.03;
// And a slice from front to back through each shoulder, STRAP from the middle, where
// a strap lies: SLICE steps from the front over the top, around a place CHEST below
// the shoulder.
export const SLICE = 32,
  CHEST = 0.12,
  STRAP = 0.135;
