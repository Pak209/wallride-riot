// The controls on the glass: passes fingers on to the controller they make up
// (src/core/touch.js) and draws it. How it looks is in touch.css beside this;
// where things are and how big is TOUCH in src/core/config.js.
//   html.fit    the page is on a touch screen: menus keep clear of the notch
//   html.touch  fingers are what is played with just now, not keys or a pad
import { TouchPad, BUTTONS } from "../core/touch.js";
import { hypot } from "../core/math.js";
import { FINGERS } from "./keys.js";
import css from "./touch.css";
const root = document.documentElement,
  FIELD = "input,textarea";
export class TouchLayer extends TouchPad {
  // `wake` starts the sound, which a phone allows only from a touch; `pause`
  // is for whoever turns the phone upright or looks away.
  constructor(hud, input, { wake, pause }) {
    super();
    this.on = false;
    this.input = input;
    this.hud = hud;
    // The iPhone app (ios/) shakes the phone where a controller would rumble.
    const buzz = window.webkit?.messageHandlers?.buzz;
    if (buzz)
      this.pad.vibrationActuator = {
        playEffect: async (_, { strongMagnitude, weakMagnitude, duration }) =>
          buzz.postMessage([strongMagnitude, weakMagnitude, duration]),
      };
    const make = (tag, cls = "", text = "") => {
      const e = document.createElement(tag);
      e.className = cls;
      e.textContent = text;
      return e;
    };
    document.head.append(make("style", "", css));
    this.el = make("div");
    this.el.id = "touch";
    this.ring = make("div", "ring");
    this.knob = make("i");
    this.ring.append(this.knob);
    this.el.append(this.ring);
    this.keys = {};
    for (const id in BUTTONS) {
      const b = (this.keys[id] = make("b", "", FINGERS[id]));
      b.dataset.b = id;
      this.el.append(b);
    }
    hud.prepend(this.el);
    const turn = make("div", "", "Turn your phone sideways");
    turn.id = "turn";
    document.body.append(turn);

    // The whole screen is the controller while a match is on. Touches make no
    // clicks there, or the phone would zoom and the fists would fly twice.
    hud.addEventListener("touchstart", (e) => e.preventDefault(), {
      passive: false,
    });
    hud.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") return this.hide();
      input.tap.add("pad:touch"); // any touch brings the report, as any key does
      const button = e.target.closest("button"),
        slot = e.target.closest("#bagbar b");
      if (button) return button.click();
      // The radar opens the map of the town, and a tap anywhere closes it.
      if (e.target.closest("#radar") || hud.querySelector("#radar.wide"))
        return void input.tap.add("pad:again");
      if (slot)
        return void input.tap.add(
          "Digit" + (1 + [...slot.parentNode.children].indexOf(slot)),
        );
      this.down(e.pointerId, e.clientX, e.clientY);
    });
    addEventListener("pointermove", (e) =>
      this.move(e.pointerId, e.clientX, e.clientY),
    );
    addEventListener("pointerup", (e) => this.up(e.pointerId));
    addEventListener("pointercancel", (e) => this.up(e.pointerId));

    // Two thumbs that part are no pinch. iPhones zoom whatever the page's head
    // says, unless every one of these is refused.
    const still = (e) =>
      root.matches(".fit") &&
      (!e.touches || e.touches.length > 1) &&
      e.cancelable &&
      e.preventDefault();
    for (const type of ["gesturestart", "gesturechange", "touchmove"])
      document.addEventListener(type, still, { passive: false });

    // Whatever was used last is what is shown.
    addEventListener(
      "pointerdown",
      (e) => e.pointerType === "touch" && this.show(),
      true,
    );
    addEventListener(
      "keydown",
      // The phone's own keyboard is no reason to leave.
      (e) => e.target.closest?.(FIELD) || this.hide(),
      true,
    );
    addEventListener("touchend", () => root.matches(".fit") && wake(), true);
    // Pasting a code needs the menu a long press brings.
    document.addEventListener(
      "contextmenu",
      (e) =>
        root.matches(".fit") &&
        e.target.closest?.(FIELD) &&
        e.stopPropagation(),
    );
    // The keyboard pushes the page up and leaves it there.
    addEventListener("focusout", () => this.on && scrollTo(0, 0));
    const upright = matchMedia(
      "(orientation: portrait) and (max-width: 600px)",
    );
    upright.addEventListener(
      "change",
      () => upright.matches && this.on && pause(),
    );
    document.addEventListener(
      "visibilitychange",
      () => document.hidden && this.on && pause(),
    );
    addEventListener("resize", () => this.place());
    if (matchMedia("(hover: none) and (pointer: coarse)").matches) this.show();
  }
  show() {
    if (this.on) return;
    this.on = this.input.usingPad = true;
    root.classList.add("fit", "touch");
    this.place();
  }
  hide() {
    if (!this.on) return;
    super.reset();
    this.on = this.input.usingPad = false;
    root.classList.remove("touch");
    dispatchEvent(new Event("resize")); // the course's card has another place
  }
  reset() {
    super.reset();
    if (this.on) this.place();
  }
  place() {
    if (!this.on) return;
    const s = getComputedStyle(this.el);
    this.wide = innerWidth;
    this.high = innerHeight;
    this.lay(root.clientWidth, root.clientHeight, {
      left: parseFloat(s.paddingLeft) || 0,
      right: parseFloat(s.paddingRight) || 0,
      top: parseFloat(s.paddingTop) || 0,
      bottom: parseFloat(s.paddingBottom) || 0,
    });
    this.el.style.setProperty("--k", this.k);
    for (const id in this.keys) {
      const { x, y, r } = this.spots[id];
      Object.assign(this.keys[id].style, {
        left: x + "px",
        top: y + "px",
        width: 2 * r + "px",
        height: 2 * r + "px",
      });
    }
  }
  // There, or not there just now.
  offer(id, on) {
    if (this.off.has(id) !== on) return;
    on ? this.off.delete(id) : this.off.add(id);
    this.keys[id].hidden = !on;
  }
  // A real controller takes over at the first button or a push of its stick.
  read(real) {
    if (
      real &&
      (real.buttons.some((b) => b.pressed) ||
        hypot(real.axes[0], real.axes[1]) > 0.35)
    ) {
      this.hide();
      return real;
    }
    // An iPhone starts with the width between its notches and tells nobody when
    // it goes on to the whole one.
    if (this.wide !== innerWidth || this.high !== innerHeight)
      dispatchEvent(new Event("resize"));
    this.draw();
    this.input.lookX += this.lookX;
    this.input.lookY += this.lookY;
    this.lookX = this.lookY = 0;
    return super.read();
  }
  draw() {
    const held = new Set(),
      s = this.stick;
    for (const f of this.fingers.values()) (held.add(f.b), held.add(f.also));
    for (const id in this.keys) {
      const list = this.keys[id].classList;
      if (list.contains("on") !== held.has(id)) list.toggle("on");
    }
    const at = `translate(${(s.on ? s.x : this.rest.x).toFixed(1)}px,${(s.on ? s.y : this.rest.y).toFixed(1)}px)`,
      tilt = s.on
        ? `translate(${s.dx.toFixed(1)}px,${s.dy.toFixed(1)}px)`
        : "none";
    if (this.where !== at) this.ring.style.transform = this.where = at;
    if (this.tilt !== tilt) this.knob.style.transform = this.tilt = tilt;
    this.ring.classList.toggle("on", s.on);
  }
}
