// Keyboard, mouse and gamepad become one intent object, sampled per tick.
import { MOVE, CAMERA, AUTO } from "./config.js";
import { abs, atan2, hypot, wrap, sign } from "./math.js";
import { stuntFor } from "../movement/stunts.js";
import { keyFor, newBinds, padFor } from "./binds.js";
const PAD = {
  0: "jump",
  1: "dodge",
  2: "light",
  3: "heavy",
  4: "parry",
  5: "gear",
  6: "brake",
  8: "again", // the course's move again, or calls a mate; elsewhere it pauses
  9: "pause",
  10: "signature",
  11: "lock",
  12: "spin",
  13: "swap",
  14: "next",
  15: "quick",
  17: "auto", // on the glass only
  18: "trick", // and so is this: a controller has LT for it in the air
  19: "call",
};
// The keys that say which way to skate.
const WAYS = [
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowLeft",
  "ArrowDown",
  "ArrowRight",
];
export class Input {
  constructor() {
    this.keys = new Set();
    this.tap = new Set();
    this.pad = {};
    this.lookX = this.lookY = 0;
    this.lastBrake = -9;
    this.usingPad = false;
    this.touch = null; // the layer of src/ui/touch.js, a controller of glass
    // Modern: skate where the keys or stick point, seen from a free camera.
    // Classic: A and D turn the skater, who never stops rolling.
    this.modern = true;
    this.speed = 1; // camera speed chosen by the player
    this.binds = newBinds(); // keys and buttons that the player has moved
    this.guardT = 0; // seconds F has been down
    this.turnT = 9; // and since a way to go was last pressed
    this.turnYaw = 0; // where the skater was heading then
    this.slide = false; // the two came together: a powerslide, not a guard
    this.view = { x: 0, y: 0, used: false };
    // Auto-skate. How long the right stick has been down (-1: it is up), and
    // whether its click waits for the stick to come up to let go of a foe.
    this.stickT = -1;
    this.late = false;
    // The ways that were held when it went on do not take the skating back
    // until they are let go: those keys, and where the left stick pointed.
    this.mute = new Set();
    this.stuck = null;
  }
  // A key as it lies on the keyboard.
  press(code) {
    const k = keyFor(this.binds, code);
    if (k) this.down(k);
  }
  lift(code) {
    const k = keyFor(this.binds, code);
    if (k) this.up(k);
  }
  // A key by what it means to the game.
  down(code) {
    this.keys.add(code);
    this.tap.add(code);
    this.usingPad = false;
  }
  up(code) {
    this.keys.delete(code);
  }
  clear() {
    this.keys.clear();
    this.tap.clear();
    this.lookX = this.lookY = 0;
    this.lastBrake = -9; // match time starts over
    this.touch?.reset();
  }
  // What is in the player's hands: "touch", or whether it is a controller.
  get held() {
    return this.touch?.on ? "touch" : this.usingPad;
  }
  poll() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let g = null;
    for (const q of pads)
      if (q && q.connected && q.mapping === "standard") g = q;
    if (g) g = padFor(this.binds, g);
    if (this.touch?.on) g = this.touch.read(g);
    this.raw = g;
    if (!g) return;
    for (const i in PAD) {
      const on = !!(g.buttons[i] && g.buttons[i].pressed);
      if (on && !this.pad[i])
        (this.tap.add("pad:" + PAD[i]), (this.usingPad = true));
      this.pad[i] = on;
    }
    if (hypot(g.axes[0], g.axes[1]) > 0.35) this.usingPad = true;
  }
  // How far the camera turns this frame. Read once per drawn frame, so it
  // moves as smoothly as the screen can show it.
  look(dt) {
    const v = this.view,
      m = CAMERA.mouse * this.speed;
    v.x = this.modern ? -this.lookX * m : 0;
    v.y = -this.lookY * 0.0016 * this.speed;
    if (this.modern) this.lookX = 0;
    this.lookY = 0;
    const g = this.raw;
    if (g) {
      const x = g.axes[2],
        y = g.axes[3],
        tilt = hypot(x, y);
      if (tilt > 0.12) {
        // Slow near the middle for aiming, quick at the edge.
        const k =
          (Math.min(1, (tilt - 0.12) / 0.83) ** CAMERA.stickCurve / tilt) *
          this.speed *
          dt;
        if (this.modern) v.x -= x * k * CAMERA.stick;
        v.y -= y * k * CAMERA.stickUp;
      }
    }
    v.used = !!(v.x || v.y);
    return v;
  }
  // Fills `I` for this fixed step. `camYaw` makes the stick camera-relative.
  read(I, a, camYaw, now) {
    if (this.touch) this.touch.skater = a;
    const k = this.keys,
      t = this.tap,
      h = (c) => k.has(c) && !this.mute.has(c),
      p = (c) => t.has(c);
    // Auto-skate goes on and off with T, or with the right stick held down.
    // A click of that stick locks on at once, as ever. With a foe locked it
    // lets go when the stick comes up, so that holding it keeps the foe.
    let auto = p("KeyT") || p("pad:auto"),
      lock = p("Tab");
    if (p("pad:lock")) {
      this.stickT = 0;
      this.late = !!a.lock;
      lock ||= !this.late;
    }
    if (this.stickT >= 0) {
      if (!this.pad[11]) {
        lock ||= this.late && this.stickT < AUTO.press;
        this.stickT = -1;
      } else if (
        this.stickT < AUTO.press &&
        (this.stickT += 1 / 60) >= AUTO.press
      )
        auto = true;
    }
    if (a.auto) {
      for (const c of this.mute) if (!k.has(c)) this.mute.delete(c);
    } else {
      this.mute.clear();
      this.stuck = null;
      if (auto) {
        for (const c of WAYS) if (k.has(c)) this.mute.add(c);
        const s = this.raw;
        if (s && hypot(s.axes[0], s.axes[1]) > 0.22)
          this.stuck = atan2(s.axes[0], -s.axes[1]);
      }
    }
    I.steer =
      (h("KeyA") || h("ArrowLeft") ? 1 : 0) -
      (h("KeyD") || h("ArrowRight") ? 1 : 0);
    let x0 = -I.steer, // where the stick points, as the player sees it
      y0 = 0;
    I.aim = null;
    I.rest = false;
    I.push = h("KeyW") || h("ArrowUp");
    I.brake = h("KeyS") || h("ArrowDown");
    y0 = (I.push ? 1 : 0) - (I.brake ? 1 : 0);
    if (this.modern) {
      const back = I.brake ? 1 : 0,
        ahead = I.push ? 1 : 0;
      if (I.steer || back !== ahead) {
        I.aim = wrap(camYaw + atan2(I.steer, ahead - back));
        I.push = true;
      } else {
        I.rest = true;
        I.push = false;
      }
      I.steer = 0;
      // F parries when pressed and guards while it stays down, however the
      // view turns and whatever keys are held. A way to go pressed with it,
      // just before or while it is down, makes it a powerslide.
      const turn =
        p("KeyW") ||
        p("KeyA") ||
        p("KeyS") ||
        p("KeyD") ||
        p("ArrowUp") ||
        p("ArrowLeft") ||
        p("ArrowDown") ||
        p("ArrowRight");
      this.guardT = h("KeyF") ? this.guardT + 1 / 60 : 0;
      this.turnT += 1 / 60;
      if (p("KeyF")) {
        this.slide = turn || this.turnT < MOVE.slideGrace;
        if (!this.slide) this.turnYaw = a.yaw;
      } else if (turn && this.guardT) this.slide = true;
      if (turn) {
        this.turnT = 0;
        if (!this.guardT || p("KeyF")) this.turnYaw = a.yaw;
      }
      I.brake = this.guardT > 0.14;
    }
    I.boost = h("ShiftLeft") || h("ShiftRight");
    I.jump = p("Space") || p("pad:jump");
    I.jumpHeld = h("Space");
    I.light = p("KeyZ") || p("KeyJ") || p("pad:light");
    I.heavy = p("KeyX") || p("KeyK") || p("pad:heavy");
    I.heavyHeld = h("KeyX") || h("KeyK");
    I.dodge = p("KeyC") || p("pad:dodge");
    I.parry = p("KeyF") || p("pad:parry");
    I.spin = p("KeyQ") || p("pad:spin");
    I.gear = p("KeyE") || p("pad:gear");
    I.signature = p("KeyR") || p("pad:signature");
    I.lock = lock;
    I.auto = auto;
    I.slot = 0;
    for (let i = 1; i <= 5; i++) if (p("Digit" + i)) I.slot = i;
    I.next = p("wheel") || p("pad:next");
    I.quick = p("pad:quick");
    I.drop = p("KeyG");
    I.call = p("KeyH") || p("pad:call");
    I.swap = h("KeyV") || p("KeyV") || !!this.pad[13];
    // The same button, when there is nothing to swap.
    I.gadget = (p("KeyV") || p("pad:swap")) && !a.near;
    I.reverse = false;
    if (!this.modern && (p("KeyS") || p("ArrowDown"))) {
      if (now - this.lastBrake < MOVE.reverseTap) I.reverse = true;
      this.lastBrake = now;
    }
    I.look = 0;
    if (!this.modern) {
      I.look = -this.lookX * CAMERA.mouse * this.speed;
      this.lookX = 0;
    }
    const g = this.raw;
    if (g) {
      const x = g.axes[0],
        y = g.axes[1],
        m = hypot(x, y);
      // A stick that still points where it did when auto-skate went on.
      if (
        this.stuck != null &&
        !(m > 0.22 && abs(wrap(atan2(x, -y) - this.stuck)) < AUTO.yank)
      )
        this.stuck = null;
      if (m > 0.22 && this.stuck == null) {
        I.aim = wrap(camYaw - atan2(x, -y));
        x0 = x;
        y0 = -y;
        I.push = m > 0.6;
        I.rest = false;
      }
      const b = (i) => g.buttons[i] && g.buttons[i].value > 0.3;
      I.boost ||= b(7);
      I.brake ||= b(6);
      I.jumpHeld ||= b(0);
      I.heavyHeld ||= b(3);
      if (abs(g.axes[2]) > 0.15 && !this.modern) I.look -= g.axes[2] * 0.05;
    }
    // Braking with a direction held is a powerslide. On keys the guard takes
    // a moment to come up, and by then the skater has turned: a turn pressed
    // together with F counts from where they were heading at the first of the
    // two.
    if (I.brake && I.aim != null) {
      const keys = this.modern && this.guardT > 0,
        from = keys && this.guardT < MOVE.slideGrace ? this.turnYaw : a.yaw;
      I.steer =
        keys && !this.slide
          ? 0
          : Math.max(-1, Math.min(1, wrap(I.aim - from) * 1.6));
    }
    // LT guards and brakes, which nobody does in the air.
    const pull = !this.touch?.on && a.mode === "air" && p("pad:brake");
    I.trick = p("KeyB") || p("pad:trick") || pull ? stuntFor(x0, y0) : 0;
    t.clear();
  }
  rumble(strong, weak, ms) {
    if (this.usingPad && this.raw && this.raw.vibrationActuator)
      this.raw.vibrationActuator
        .playEffect("dual-rumble", {
          duration: ms,
          strongMagnitude: strong,
          weakMagnitude: weak,
        })
        .catch(() => {});
  }
}
