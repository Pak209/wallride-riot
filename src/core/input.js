// Keyboard, mouse and gamepad become one intent object, sampled per tick.
import { MOVE, CAMERA } from "./config.js";
import { abs, atan2, hypot, wrap, sign } from "./math.js";
const PAD = {
  0: "jump",
  1: "dodge",
  2: "light",
  3: "heavy",
  4: "parry",
  5: "gear",
  8: "again", // shows the course's move again; elsewhere it pauses
  9: "pause",
  10: "signature",
  11: "lock",
  12: "spin",
  13: "swap",
  14: "next",
  15: "quick",
};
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
    this.guardT = 0; // seconds F has been down
    this.turnT = 9; // and since a way to go was last pressed
    this.turnYaw = 0; // where the skater was heading then
    this.slide = false; // the two came together: a powerslide, not a guard
    this.view = { x: 0, y: 0, used: false };
  }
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
    const k = this.keys,
      t = this.tap,
      h = (c) => k.has(c),
      p = (c) => t.has(c);
    I.steer =
      (h("KeyA") || h("ArrowLeft") ? 1 : 0) -
      (h("KeyD") || h("ArrowRight") ? 1 : 0);
    I.aim = null;
    I.rest = false;
    I.push = h("KeyW") || h("ArrowUp");
    I.brake = h("KeyS") || h("ArrowDown");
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
    I.lock = p("Tab") || p("pad:lock");
    I.slot = 0;
    for (let i = 1; i <= 5; i++) if (p("Digit" + i)) I.slot = i;
    I.next = p("wheel") || p("pad:next");
    I.quick = p("pad:quick");
    I.drop = p("KeyG");
    I.swap = h("KeyV") || p("KeyV") || !!this.pad[13];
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
      if (m > 0.22) {
        I.aim = wrap(camYaw - atan2(x, -y));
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
