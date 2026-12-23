// The bars of foes out of view wait at the left or right edge of the window.
// This keeps them inside it, clear of each other and of the marker's label.
// In pixels, down from the top; y is the middle of a bar.
export const ROOM = 50, // half a bar with its name, from the side of the window
  STEP = 38; // from one bar to the next: a bar, its name and its warning
const LABEL = 10, // the label counts as a bar this far below its middle
  MOST = 8;
const sides = new Int8Array(MOST),
  ys = new Float32Array(MOST);
let n = 0;
// Before each frame's bars. The label's place is given if there is one.
export function clearEdges(width, x = NaN, y = 0) {
  n = 0;
  const far = 2 * ROOM + 20;
  if (x < far || x > width - far) keep(x < far ? -1 : 1, y + LABEL);
}
function keep(side, y) {
  if (n === MOST) return;
  sides[n] = side;
  ys[n++] = y;
}
export const edgeX = (side, width) =>
  side < 0
    ? Math.max(ROOM, width * 0.035)
    : width - Math.max(ROOM, width * 0.035);
// The height for the next bar on that side: `y`, or the first free place
// below it, or above it if there is none before `low`.
export function edgeY(side, y, low) {
  let at = free(side, y, STEP);
  if (at > low) at = free(side, y, -STEP);
  keep(side, at);
  return at;
}
function free(side, y, step) {
  for (let i = 0; i < n; i++)
    if (sides[i] === side && Math.abs(ys[i] - y) < STEP - 0.01) {
      y = ys[i] + step;
      i = -1;
    }
  return y;
}
