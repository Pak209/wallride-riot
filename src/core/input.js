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
  8: "pause",
  9: "pause",
  10: "swap",
  11: "lock",
  12: "signature",
  13: "spin",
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
  }
  poll() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let g = null;
    for (const q of pads)
      if (q && q.connected && q.mapping === "standard") g = q;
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
    I.push = h("KeyW") || h("ArrowUp");
    I.brake = h("KeyS") || h("ArrowDown");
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
    I.swap = h("KeyV") || p("KeyV") || !!this.pad[10];
    I.reverse = false;
    if (p("KeyS") || p("ArrowDown")) {
      if (now - this.lastBrake < MOVE.reverseTap) I.reverse = true;
      this.lastBrake = now;
    }
    I.look = -this.lookX * CAMERA.mouse;
    this.lookX = 0;
    const g = this.raw;
    if (g) {
      const x = g.axes[0],
        y = g.axes[1],
        m = hypot(x, y);
      if (m > 0.28) {
        I.aim = wrap(camYaw - atan2(x, -y));
        I.push = m > 0.85;
        // Pulling hard against your momentum whips the skates around.
        if (
          m > 0.8 &&
          a.speed > 8 &&
          a.mode === "ground" &&
          !a.sliding &&
          abs(wrap(I.aim - atan2(a.vx, a.vz))) > 2.5
        )
          I.reverse = true;
      }
      const b = (i) => g.buttons[i] && g.buttons[i].value > 0.3;
      I.boost ||= b(7);
      I.brake ||= b(6);
      I.jumpHeld ||= b(0);
      I.heavyHeld ||= b(3);
      if (I.brake && I.aim != null)
        I.steer = Math.max(-1, Math.min(1, wrap(I.aim - a.yaw) * 1.6));
      if (abs(g.axes[2]) > 0.15) I.look -= g.axes[2] * 0.05;
      if (abs(g.axes[3]) > 0.15) this.lookY += g.axes[3] * 6;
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
