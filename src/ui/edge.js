// The bars of foes out of view wait at the edge of the window. This keeps
// them inside it, clear of each other and of the marker's label.
// In pixels, down from the top; x and y are the middle of a bar.
export const ROOM = 50, // half a bar with its name, from the side of the window
  STEP = 38; // from one bar to the next: a bar, its name and its warning
const LABEL = 10, // the label counts as a bar this far below its middle
  WIDE = 2 * ROOM + 10, // bars further apart than this cannot touch
  MOST = 8;
const xs = new Float32Array(MOST),
  ys = new Float32Array(MOST);
let n = 0;
// Before each frame's bars. The label's place is given if there is one.
export function clearEdges(x = NaN, y = 0) {
  n = 0;
  if (x === x) keep(x, y + LABEL);
}
function keep(x, y) {
  if (n === MOST) return;
  xs[n] = x;
  ys[n++] = y;
}
export const edgeX = (side, width) =>
  side < 0
    ? Math.max(ROOM, width * 0.035)
    : width - Math.max(ROOM, width * 0.035);
// The height for the next bar at `x`: `y`, or the first free place below it,
// or above it if there is none before `low`.
export function edgeY(x, y, low) {
  let at = free(x, y, STEP);
  if (at > low) at = free(x, y, -STEP);
  keep(x, at);
  return at;
}
function free(x, y, step) {
  for (let i = 0; i < n; i++)
    if (Math.abs(xs[i] - x) < WIDE && Math.abs(ys[i] - y) < STEP - 0.01) {
      y = ys[i] + step;
      i = -1;
    }
  return y;
}
