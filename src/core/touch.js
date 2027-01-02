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
  call: 19, // nor this: Select calls a mate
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
// A thumb slides from button to button without lifting: each one it comes to
// does its move as soon as the one before lets it. Some stay down while the
// thumb is on the next.
const KEEPS = {
  guard: ["attack"],
  dash: ["jump", "attack"],
  jump: ["attack", "trick", "special", "gear"],
};
// What is called out for a slide. The game names the other moves itself.
const CALLS = {
  "guard>attack": "Launcher",
  "attack>jump": "Hop",
  "attack>dash": "Hit and run",
  "attack>special": "Finisher",
  "jump>attack": "Dive kick",
  "guard>dash": "Breakaway",
};
// When a step of a slide may come, by what the skater is doing. `a` is them.
const GATES = {
  // The parry that Guard began with would swallow the blow: it follows.
  parried: (a, now, t) => now >= t.guardAt + TOUCH.follow * 1000,
  // The blow before has landed, or there was nobody to land it on.
  hit: (a) =>
    !(a.buf && a.bufT > 0) &&
    (!a.move || !a.tgt || (a.landed && a.mt > a.move.w + 0.03)),
  free: (a) => !(a.buf && a.bufT > 0) && !a.move && !(a.cool > 0),
  // The blow before has begun: what it is hangs on what is held till then.
  seen: (a) => !(a.buf && a.bufT > 0),
  // The launcher has landed, and there is somebody up there to go after.
  chase: (a) => a.landed && !!a.move && a.mt > a.move.w + 0.03,
  slip: (a) => a.counter > 0 || !(a.dodgeT > 0),
  air: (a) => a.mode !== "ground" && !(a.mode === "air" && a.airT < 0.12),
};
export class TouchPad {
  constructor() {
    this.pad = {
      connected: true,
      mapping: "standard",
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 20 }, () => ({ pressed: false, value: 0 })),
    };
    this.fingers = new Map();
    this.places = {}; // buttons that have another's place, see binds.js
    this.spots = {}; // where each button is: { x, y, r }
    this.off = new Set(); // buttons that are not there just now
    this.acts = { ...GLASS };
    this.lookX = this.lookY = 0; // dragged since the last look, as a mouse would
    this.stick = { on: false, x: 0, y: 0, dx: 0, dy: 0 };
    this.steps = this.pad.buttons.map(() => []); // presses not yet read
    this.guardAt = 0;
    this.late = []; // fingers that are gone, with steps still to come
    this.reads = 0;
    this.skater = null; // whoever is played, for the steps of a slide
    this.timed = 0; // steps of slides that came right on the beat
    this.call = { n: 0, text: "" }; // the last slide with a name
    this.reach = 1; // how easily a slide reaches the next button; 0: no slides
    this.left = false; // the buttons under the left thumb
    this.size = [844, TOUCH.high, {}];
    this.lay(...this.size);
  }
  setPlaces(places) {
    this.places = places;
    this.lay(...this.size);
  }
  setHand(left) {
    this.left = left;
    this.lay(...this.size);
  }
  // The places for a screen of this size, with the notch and the home bar kept
  // clear by `safe`.
  lay(w, h, safe) {
    this.size = [w, h, safe];
    const { left = 0, right = 0, top = 0, bottom = 0 } = safe;
    const [least, most] = TOUCH.scale,
      k = (this.k = Math.max(least, Math.min(most, h / TOUCH.high)));
    for (const id in TOUCH.buttons) {
      const at = this.places[id === "auto" ? "lock" : id],
        [x, y, size] = TOUCH.buttons[at || id];
      this.spots[id] = {
        // Pause stays in its corner, whichever thumb has the rest.
        x: this.left && id !== "pause" ? left + x * k : w - right - x * k,
        // Counted from the top edge where it is negative.
        y: y < 0 ? top - y * k : h - bottom - y * k,
        r: (size * k) / 2,
      };
    }
    const wide = (w - left - right) * TOUCH.stick.zone;
    this.zone = this.left ? w - right - wide : left + wide;
    this.rest = {
      x: this.left
        ? w - right - TOUCH.stick.rest[0] * k
        : left + TOUCH.stick.rest[0] * k,
      y: h - bottom - TOUCH.stick.rest[1] * k,
    };
  }
  // On the side of the thumb that steers?
  steers(x) {
    return this.left ? x > this.zone : x < this.zone;
  }
  at(x, y, near = TOUCH.grace) {
    let best = null;
    for (const id in this.spots) {
      const s = this.spots[id],
        d = hypot(x - s.x, y - s.y) / s.r;
      if (d < near && !this.off.has(id)) ((near = d), (best = id));
    }
    return best;
  }
  // Where a sign `half` wide goes that would stand at x, y: beside whatever is
  // there for the thumbs, towards the middle. `more`: other round things.
  clear(x, y, half, more = []) {
    const { k, rest } = this,
      all = [{ ...rest, r: 62 * k }, ...more];
    for (const id in this.spots)
      if (!this.off.has(id)) all.push(this.spots[id]);
    const way = this.steers(x) === this.left ? -1 : 1;
    for (let n = 0; n < all.length; n++)
      for (const s of all)
        if (
          Math.abs(x - s.x) < s.r + half - 0.01 &&
          y > s.y - s.r - TOUCH.sign[0] &&
          y < s.y + s.r + TOUCH.sign[1]
        )
          x = s.x + way * (s.r + half);
    return x;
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
  // The same for a finger that slides: after whatever it still has to do, and
  // not before `gate` (see GATES) lets it.
  add(f, id, on, gate = "") {
    if (!id) return;
    f.queue.push({ id, on, gate, since: 0 });
    this.run(f);
  }
  run(f) {
    const now = performance.now(),
      a = this.skater;
    while (f.queue.length) {
      const q = f.queue[0];
      q.since ||= now;
      if (q.gate) {
        // The press before must have been seen first.
        const seen = this.reads - f.read > 1 && now - f.at > TOUCH.pace * 1000,
          open =
            q.gate === "parried"
              ? GATES.parried(a, now, this)
              : seen && (!a?.mode || GATES[q.gate](a));
        if (a && (a.stun > 0 || a.down > 0))
          q.on = false; // knocked out of it
        else if (q.gate === "chase" && seen && a?.mode && GATES.free(a)) {
          // It hit nobody: nobody is gone after.
          this.drop(f);
          continue;
        } else if (!open && now - q.since < TOUCH.late * 1000) return;
        // Asked for just as it could come: the thumb has the beat.
        const waited = now - q.since;
        if (
          q.on &&
          open &&
          a?.mode &&
          (q.gate === "hit" || q.gate === "chase") &&
          waited > 0 &&
          waited <= TOUCH.timed * 1000
        )
          this.timed++;
      }
      f.queue.shift();
      f.at = now;
      f.read = this.reads;
      this.set(q.id, q.on);
    }
  }
  // Whatever this finger still had to do is not done. Letting go still is.
  drop(f) {
    for (const q of f.queue) ((q.on = false), (q.gate = ""));
    f.up = false;
  }
  // A finger comes down on a button. One that does two things waits to see
  // which is meant.
  press(f) {
    const [tap, hold] = this.acts[f.b];
    f.wait = hold
      ? { tap, hold, until: performance.now() + TOUCH.hold * 1000 }
      : null;
    if (!hold) this.add(f, (f.act = tap), true);
  }
  // It is held, then.
  settle(f) {
    if (!f.wait) return;
    this.add(f, (f.act = f.wait.hold), true);
    f.wait = null;
  }
  // Without lifting, on to the button `to`.
  slide(f, to) {
    const from = f.b,
      tap = (id, gate) => (this.add(f, id, true, gate), this.add(f, id, false)),
      hold = (id, gate) => this.add(f, (f.act = id), true, gate);
    let quick = false;
    if (f.kept) this.add(f, f.kept, false, "seen");
    f.kept = f.keptOn = null;
    if (f.wait && from === "dash" && to === "jump") this.settle(f);
    if (f.wait) {
      // It had only been touched, so that was a tap.
      quick = true;
      tap(f.wait.tap);
      f.wait = f.act = null;
    } else if (f.act && KEEPS[from]?.includes(to))
      ((f.kept = f.act), (f.keptOn = from));
    else this.add(f, f.act, false);
    f.act = null;
    f.b = to;
    f.over = null;
    f.path.push(to);
    const flying = from === "jump" || from === "trick",
      after = from === "attack" || from === "gear" ? "hit" : "";
    let text = CALLS[from + ">" + to] || "";
    const styled = f.styled;
    f.styled = false;
    if (to === "attack") {
      if (styled) {
        // The style move, and now its finisher.
        text = "";
        hold("light", "hit");
      } else if (from === "guard") (hold("heavy", "parried"), (f.up = true));
      else if (flying) {
        // After a launcher, blows in the air; else down on to somebody.
        if (f.up) text = "Air hit";
        hold(f.up ? "light" : "heavy", "air");
      } else if (from === "dash") {
        text = quick ? "Slip strike" : "Charge";
        hold("light", quick ? "slip" : "");
      } else hold("light", "hit");
    } else if (to === "jump") {
      // If the launcher is over and hit nobody, this is a jump like any other.
      if (f.up && !f.queue.length && this.skater?.mode && !this.skater.move)
        f.up = false;
      if (f.up) text = "Sky chase";
      hold("jump", f.up ? "chase" : after || (from === "special" ? "hit" : ""));
    } else if (to === "dash") {
      if (flying) tap("jump", "air");
      else tap("dodge", after);
      hold("boost");
    } else if (to === "guard") {
      f.styled = from === "attack" && this.skater?.style > 0;
      hold("guard", f.styled ? "hit" : after && "free");
    } else if (to === "special") tap("special", "free");
    else if (to === "gear") tap("gear", after);
    else if (to === "trick") tap("trick", "air");
    if (to !== "attack" && to !== "jump") f.up = false;
    Object.assign(this.call, { n: this.call.n + 1, text });
  }
  down(id, x, y) {
    const b = this.at(x, y),
      f = {
        x,
        y,
        x0: x,
        y0: y,
        b, // the button it is on
        path: b ? [b] : [], // and all it has been on
        act: null, // what that one holds down
        kept: null, // and what the one before still does, which is `keptOn`
        keptOn: null,
        up: false, // it has launched somebody
        styled: false, // it has asked for the style move
        wait: null,
        queue: [],
        at: 0,
        read: 0,
        what: b ? "button" : "look",
      };
    if (!b && this.steers(x) && !this.stick.on) {
      f.what = "stick";
      Object.assign(this.stick, { on: true, x, y, dx: 0, dy: 0 });
    }
    this.fingers.set(id, f);
    // Guard and Dash are the ways out: they end what other fingers began.
    if (b === "guard" || b === "dash")
      for (const o of [...this.fingers.values(), ...this.late])
        if (o !== f) this.drop(o);
    // What a finger before only had to let go of goes now, or the same button
    // would be pressed while it is still down.
    if (b)
      for (const o of this.late)
        if (!o.queue.some((q) => q.on))
          for (const q of o.queue.splice(0)) this.set(q.id, false);
    if (b) this.press(f);
  }
  // The button a sliding thumb has come to: well on to it, not past its edge.
  next(f, x, y) {
    const b = this.reach && this.at(x, y, TOUCH.enter * this.reach);
    return b && b !== f.b && TOUCH.slides.includes(b) && this.plain(b) // not a door
      ? b
      : null;
  }
  // Does a button do what it always does? One that also calls a mate still does.
  plain(b) {
    return this.acts[b][0] === GLASS[b][0];
  }
  // Is a thumb in the middle of a chain?
  get chaining() {
    for (const f of this.fingers.values())
      if (f.path.length > 1 && !f.turns) return true;
    return false;
  }
  // Far from every button?
  stray(x, y) {
    for (const id in this.spots) {
      const s = this.spots[id];
      if (
        !this.off.has(id) &&
        hypot(x - s.x, y - s.y) < s.r + TOUCH.stray * this.k
      )
        return false;
    }
    return true;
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
    } else if (
      f.b &&
      !f.turns &&
      TOUCH.slides.includes(f.b) &&
      this.plain(f.b) &&
      !this.stray(x, y)
    ) {
      const now = performance.now(),
        passed = now - (f.moved ?? now),
        go = Math.atan2(y - f.y, x - f.x),
        far = hypot(x - f.x, y - f.y);
      // One that is only crossed on the way to another is not meant; one where
      // the thumb turns is.
      if (f.over && far > 2) {
        const turn = Math.abs(
          Math.atan2(Math.sin(go - f.over.go), Math.cos(go - f.over.go)),
        );
        if (turn > TOUCH.corner) this.slide(f, f.over.b);
      }
      const to = this.next(f, x, y),
        fast = passed > 0 && far * 1000 > TOUCH.rush * this.k * passed;
      if (!to) f.over = null;
      else if (!fast) this.slide(f, to);
      else if (f.over?.b !== to) f.over = { b: to, at: now, go };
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
    f.moved = performance.now();
  }
  up(id) {
    const f = this.fingers.get(id);
    if (!f) return;
    this.fingers.delete(id);
    if (f.what === "stick") this.stick.on = false;
    if (f.wait) this.add(f, (f.act = f.wait.tap), true);
    this.add(f, f.act, false);
    this.add(f, f.kept, false, "seen");
    if (f.queue.length) this.late.push(f);
  }
  // Everything is let go, whatever the fingers still do.
  reset() {
    this.fingers.clear();
    this.stick.on = false;
    this.lookX = this.lookY = 0;
    this.late.length = 0;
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
      if (f.over && now - f.over.at >= TOUCH.dwell * 1000)
        this.slide(f, f.over.b);
      else if (f.wait && now >= f.wait.until) this.settle(f);
    this.reads++;
    for (const f of this.fingers.values()) this.run(f);
    for (const f of this.late) this.run(f);
    this.late = this.late.filter((f) => f.queue.length);
    pad.buttons.forEach((b, i) => {
      if (this.steps[i].length) b.pressed = this.steps[i].shift();
      b.value = +b.pressed;
    });
    // While the other thumb steers it is a slide, and that cannot wait: the
    // skater would have turned by then.
    if (m * d < 1 && now - this.guardAt < TOUCH.guard * 1000)
      pad.buttons[BUTTONS.guard].value = 0;
    return pad;
  }
}
