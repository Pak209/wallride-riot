// Fingers become a standard controller, which Input reads like a real one. No
// DOM here, so that tests can hold it: src/ui/touch.js passes the fingers on
// and draws what they do. Places are CSS pixels.
import { TOUCH } from "./config.js";
import { hypot } from "./math.js";
// The controller's button behind each thing to do.
export const BUTTONS = {
  jump: 0,
  dodge: 1,
  light: 2,
  heavy: 3,
  gear: 5,
  guard: 6,
  boost: 7,
  pause: 9,
  special: 10,
  lock: 11,
  spin: 12,
  swap: 13,
  auto: 17, // no controller has these two: there it is the held right stick
  trick: 18, // and LT in the air
};
// What each button on the glass does: when tapped, and when held if that is
// something else. One more needs a line here, a place in TOUCH.buttons, a
// symbol in src/ui/touch.js and a name in FINGERS, src/ui/keys.js.
export const GLASS = {
  attack: ["light", "heavy"],
  dash: ["dodge", "boost"],
  special: ["special", "spin"],
  jump: ["jump"],
  guard: ["guard"],
  gear: ["gear"],
  lock: ["lock"], // Input itself tells a held one: auto-skate
  auto: ["auto"],
  swap: ["swap"],
  trick: ["trick"],
  pause: ["pause"],
};
const PARRY = 4;
export class TouchPad {
  constructor() {
    this.pad = {
      connected: true,
      mapping: "standard",
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 19 }, () => ({ pressed: false, value: 0 })),
    };
    this.fingers = new Map();
    this.spots = {}; // where each button is: { x, y, r }
    this.off = new Set(); // buttons that are not there just now
    this.acts = { ...GLASS };
    this.lookX = this.lookY = 0; // dragged since the last look, as a mouse would
    this.stick = { on: false, x: 0, y: 0, dx: 0, dy: 0 };
    this.steps = this.pad.buttons.map(() => []); // presses not yet read
    this.guardAt = 0;
    this.after = {}; // when a press that has to wait may be read, by button
    this.lay(844, TOUCH.high, {});
  }
  // The places for a screen of this size, with the notch and the home bar kept
  // clear by `safe`.
  lay(w, h, { left = 0, right = 0, top = 0, bottom = 0 }) {
    const [least, most] = TOUCH.scale,
      k = (this.k = Math.max(least, Math.min(most, h / TOUCH.high)));
    for (const [id, [x, y, size]] of Object.entries(TOUCH.buttons))
      this.spots[id] = {
        x: w - right - x * k,
        // Counted from the top edge where it is negative.
        y: y < 0 ? top - y * k : h - bottom - y * k,
        r: (size * k) / 2,
      };
    this.zone = left + (w - left - right) * TOUCH.stick.zone;
    this.rest = {
      x: left + TOUCH.stick.rest[0] * k,
      y: h - bottom - TOUCH.stick.rest[1] * k,
    };
  }
  at(x, y) {
    let best = null,
      near = TOUCH.grace;
    for (const id in this.spots) {
      const s = this.spots[id],
        d = hypot(x - s.x, y - s.y) / s.r;
      if (d < near && !this.off.has(id)) ((near = d), (best = id));
    }
    return best;
  }
  // A quick tap may begin and end between two pictures: every change waits its
  // turn, so that none is lost.
  set(id, on) {
    if (!id) return;
    this.steps[BUTTONS[id]].push(on);
    if (id !== "guard") return;
    // One button for both, as on the keys: it parries, and guards while held.
    this.steps[PARRY].push(on);
    this.guardAt = on ? performance.now() : 0;
  }
  // A finger comes down on a button. One that does two things waits to see
  // which is meant.
  press(f) {
    const [tap, hold] = this.acts[f.b];
    f.wait = hold
      ? { tap, hold, until: performance.now() + TOUCH.hold * 1000 }
      : null;
    if (!hold) this.set((f.act = tap), true);
  }
  // It is held, then.
  settle(f) {
    if (!f.wait) return;
    this.set((f.act = f.wait.hold), true);
    f.wait = null;
  }
  down(id, x, y) {
    const b = this.at(x, y),
      f = {
        x,
        y,
        x0: x,
        y0: y,
        b,
        also: null,
        act: null,
        wait: null,
        what: b ? "button" : "look",
      };
    if (!b && x < this.zone && !this.stick.on) {
      f.what = "stick";
      Object.assign(this.stick, { on: true, x, y, dx: 0, dy: 0 });
    }
    this.fingers.set(id, f);
    if (b) this.press(f);
  }
  move(id, x, y) {
    const f = this.fingers.get(id);
    if (!f) return;
    if (f.what === "stick") {
      const s = this.stick,
        far = TOUCH.stick.radius * this.k,
        d = hypot(x - s.x, y - s.y);
      // The stick comes along, so that turning back is always near.
      if (d > far)
        ((s.x = x + ((s.x - x) * far) / d), (s.y = y + ((s.y - y) * far) / d));
      s.dx = x - s.x;
      s.dy = y - s.y;
    } else if (TOUCH.slides.includes(f.b)) {
      // One thumb holds two: from this button on to another.
      const b = this.at(x, y),
        also = b === f.b ? null : b;
      if (also !== f.also) {
        this.set(f.does, false);
        f.also = also;
        f.does = null;
        if (also) {
          this.settle(f);
          const [tap, hold] = this.acts[also];
          // Out of a guard every blow is the launcher, and needs no holding.
          f.does = f.b === "guard" && also === "attack" ? hold || tap : tap;
          this.set(f.does, true);
          // The parry that Guard began with would swallow the blow: it follows.
          if (f.b === "guard")
            this.after[BUTTONS[f.does]] = this.guardAt + TOUCH.follow * 1000;
        }
      }
    } else if (
      f.what === "look" ||
      f.turns ||
      hypot(x - f.x0, y - f.y0) > TOUCH.slop
    ) {
      // A thumb on a button turns the view too, once it is meant.
      f.turns = true;
      this.lookX += (x - f.x) * TOUCH.look;
      this.lookY += (y - f.y) * TOUCH.look;
    }
    f.x = x;
    f.y = y;
  }
  up(id) {
    const f = this.fingers.get(id);
    if (!f) return;
    this.fingers.delete(id);
    if (f.what === "stick") this.stick.on = false;
    this.set(f.does, false);
    if (f.wait) this.set((f.act = f.wait.tap), true);
    this.set(f.act, false);
  }
  // Everything is let go, whatever the fingers still do.
  reset() {
    this.fingers.clear();
    this.stick.on = false;
    this.lookX = this.lookY = 0;
    this.after = {};
    for (const q of this.steps) q.length = 0;
    for (const b of this.pad.buttons) ((b.pressed = false), (b.value = 0));
  }
  // The controller as it is now. Once a picture.
  read() {
    const { pad, stick } = this,
      full = TOUCH.stick.full * this.k,
      d = stick.on ? hypot(stick.dx, stick.dy) : 0,
      m = d ? Math.min(1, d / full) / d : 0;
    pad.axes[0] = stick.dx * m;
    pad.axes[1] = stick.dy * m;
    const now = performance.now();
    for (const f of this.fingers.values())
      if (f.wait && now >= f.wait.until) this.settle(f);
    pad.buttons.forEach((b, i) => {
      if (this.steps[i].length && !(now < this.after[i]))
        b.pressed = this.steps[i].shift();
      b.value = +b.pressed;
    });
    // While the other thumb steers it is a slide, and that cannot wait: the
    // skater would have turned by then.
    if (m * d < 1 && now - this.guardAt < TOUCH.guard * 1000)
      pad.buttons[BUTTONS.guard].value = 0;
    return pad;
  }
}
