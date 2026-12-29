// A call-out stands in the middle of the picture. If it would lie over the head or
// trunk of the player, or of a foe close to him, it goes beside them, and stays on
// that side until it is gone. In pixels, down from the top.
import { CALL } from "../core/config.js";
const { min, max, exp } = Math;

const FEW = 4;
export class Callout {
  constructor() {
    this.boxes = new Float64Array(FEW * 4); // left, right, top, low of each body
    this.n = 0;
    this.rest();
  }
  // Nothing is called out: the next word starts in the middle again.
  rest() {
    this.side = 0; // which side of them it is on
    this.edge = 0; // and where its near end is
    this.x = 0; // its middle, from the middle of the picture
    this.shown = false;
  }
  // Before the bodies of each picture.
  clear() {
    this.n = 0;
  }
  body(left, right, top, low) {
    if (this.n === FEW) return;
    const b = this.boxes,
      i = 4 * this.n++;
    b[i] = left;
    b[i + 1] = right;
    b[i + 2] = top;
    b[i + 3] = low;
  }
  // Where a word of this size goes, with its upper end `top` down, in a picture
  // `width` across.
  place(wide, high, top, width, dt) {
    const half = wide / 2,
      mid = width / 2;
    let left = Infinity,
      right = -Infinity;
    for (let i = 0; i < this.n * 4; i += 4) {
      const b = this.boxes;
      if (b[i + 3] < top - CALL.near || b[i + 2] > top + high + CALL.near)
        continue;
      left = min(left, b[i]);
      right = max(right, b[i + 1]);
    }
    if (!this.side) {
      if (left > mid + half + CALL.near || right < mid - half - CALL.near)
        return ((this.shown = true), 0);
      this.side = left > width - right ? -1 : 1;
      this.edge = this.side > 0 ? right + CALL.clear : left - CALL.clear;
    }
    // From there it only goes further away, and no further than the picture.
    if (this.side > 0) this.edge = max(this.edge, right + CALL.clear);
    else this.edge = min(this.edge, left - CALL.clear);
    const most = max(0, mid - half - CALL.near),
      to = max(-most, min(most, this.edge + this.side * half - mid));
    // The first time at once; if he comes up under it, it slides out of the way.
    this.x += (to - this.x) * (this.shown ? 1 - exp(-dt * CALL.slide) : 1);
    this.shown = true;
    return this.x;
  }
}
