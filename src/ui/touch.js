// The controls on the glass: passes fingers on to the controller they make up
// (src/core/touch.js) and draws it. How it looks is in touch.css beside this;
// where things are and how big is TOUCH in src/core/config.js.
//   html.fit    the page is on a touch screen: menus keep clear of the notch
//   html.touch  fingers are what is played with just now, not keys or a pad
import { TouchPad, GLASS } from "../core/touch.js";
import { TOUCH } from "../core/config.js";
import { hypot } from "../core/math.js";
import css from "./touch.css";
// Their symbols, 24 by 24, drawn in lines.
const SIGNS = {
  attack:
    '<path class="full burst" d="m13.500 5.800.300-5 2.600 3.600 4-3.200-.600 4.700 4-.300-2.700 3.200 2.400 2.200-3.500.700"/><g transform="translate(-2.200 2.600) rotate(-12 12 12)"><path class="full" d="M5 12V8.500a1.750 1.750 0 0 1 3.500 0V6.800a1.750 1.750 0 0 1 3.500 0V7a1.750 1.750 0 0 1 3.500 0v1.500a1.750 1.750 0 0 1 3.500 0V14c0 4-2.800 6.500-6.500 6.500S5 18 5 14z"/><path class="cut" d="M8.500 8.500V11M12 7.500V11M15.500 8.500V11M5.500 12h7a1.800 1.800 0 0 1 0 3.600H10"/></g>',
  jump: '<path d="m5 12.500 7-7 7 7M5 19l7-7 7 7"/>',
  dash: '<path d="m12 5 7 7-7 7M5 5l7 7-7 7"/>',
  guard:
    '<path class="full" d="M12 3.500 19 6v5.500c0 4.300-2.800 7.300-7 9-4.200-1.700-7-4.700-7-9V6z"/>',
  special:
    '<path class="full" d="M13.500 3 5.500 13.500h5.500L10 21l8.500-11H13z"/>',
  lock: '<circle cx="12" cy="12" r="6"/><path d="M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5"/>',
  auto: '<path class="full" d="M12 3.500 18.500 20 12 16.200 5.500 20z"/>',
  trick:
    '<path d="M19.500 12a7.500 7.500 0 1 1-2.400-5.500M19.500 3v4.500H15M12 9l1 2.100 2.300.300-1.700 1.600.400 2.300-2-1.100-2 1.100.400-2.300-1.700-1.600 2.300-.300z"/>',
  // The gadgets, which take the place of Swap: see src/items/gadgets.js.
  ramp: '<path class="full" d="M2.500 20 15 9.500V20z"/><path d="m16 7 4-4M15.500 3H20v4.500"/>',
  decoy:
    '<circle class="full" cx="9" cy="6.500" r="3"/><path class="full" d="M4 20v-5a5 5 0 0 1 10 0v5z"/><path d="M15.500 4a3 3 0 0 1 0 5M17 12a5 5 0 0 1 3.500 4.500V20"/>',
  clamp:
    '<path d="M2.500 15h19"/><path class="full" d="M7 19V9h10v10h-3.500v-6h-3v6z"/><path d="M12 6V3M7.500 6.500 6 4.500M16.500 6.500 18 4.500"/>',
  swap: '<path d="M4 8.500h14l-3.500-4M20 15.500H6l3.500 4"/>',
  pause: '<path d="M8.500 6v12M15.500 6v12"/>',
  enter: '<path d="M11 4h8v16h-8M4 12h10M10.500 8l4 4-4 4"/>',
  talk: '<path d="M4 5h16v11h-8.500L7 20v-4H4z"/>',
};
const NAMES = { attack: "Attack", jump: "Jump", dash: "Dash", guard: "Guard" };
Object.assign(NAMES, { special: "Special", gear: "Weapon", lock: "Lock" });
NAMES.trick = "Trick";
NAMES.auto = "Auto-skate";
NAMES.swap = "Swap";
// Which button the guide of the training course has down, by what it does.
const UNDER = {};
for (const id in GLASS) for (const act of GLASS[id]) UNDER[act] ??= id;
UNDER.parry = "guard";
const SVG = "http://www.w3.org/2000/svg";
export const sign = (id) => `<svg viewBox="0 0 24 24">${SIGNS[id]}</svg>`;
// The same as a picture, for the locker.
export const signUrl = (id) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 32 32" fill="none" stroke="#fff1cf" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><style>.full{fill:#ff3f9e}</style>${SIGNS[id]}</svg>`,
  )}`;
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
    this.buzz = buzz;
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
    this.ring.append(
      ...["up", "right", "down", "left"].map((way) => make("u", way)),
      this.knob,
    );
    this.el.append(this.ring);
    // The way of a sliding thumb, and the one the course asks for.
    this.lines = document.createElementNS(SVG, "svg");
    this.lines.innerHTML =
      '<path class="route"/><circle class="lead" r="7"/><path class="trail"/>';
    [this.route, this.lead, this.trail] = this.lines.children;
    this.word = make("em");
    this.word.addEventListener(
      "animationend",
      () => (this.word.className = ""),
    );
    this.el.append(this.word);
    this.said = 0;
    this.beat = 0;
    this.keys = {};
    for (const id in GLASS) {
      const b = (this.keys[id] = make("b"));
      b.dataset.b = id;
      if (SIGNS[id]) b.innerHTML = sign(id);
      if (NAMES[id]) b.dataset.n = NAMES[id];
      this.el.append(b);
    }
    this.el.append(this.lines); // over the buttons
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
      if (
        this.map &&
        (e.target.closest("#radar") || hud.querySelector("#radar.wide"))
      )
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
  setPlaces(places) {
    super.setPlaces(places);
    this.place();
  }
  setHand(left) {
    super.setHand(left);
    root.classList.toggle("left", left);
    this.place();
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
    // The round map in a match, as touch.css places it.
    this.dial = [
      {
        x: this.left
          ? root.clientWidth - (parseFloat(s.paddingRight) || 0) - 62
          : (parseFloat(s.paddingLeft) || 0) + 62,
        y: (parseFloat(s.paddingTop) || 0) + 152,
        r: 52,
      },
    ];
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
  // A line over these buttons, bent a little so that there and back are two.
  line(path, x, y) {
    const at = path.map((id) => this.spots[id]);
    if (x != null) at.push({ x, y });
    return at
      .map((q, i) => {
        if (!i) return `M${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
        const o = at[i - 1],
          bend = x != null && i === at.length - 1 ? 0 : 0.16,
          mx = (q.x + o.x) / 2 + (q.y - o.y) * bend,
          my = (q.y + o.y) / 2 - (q.x - o.x) * bend;
        return `Q${mx.toFixed(1)} ${my.toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
      })
      .join("");
  }
  // What the training course is about just now: the way to slide, if its drill
  // has one, and what the guide presses.
  teach(path, held, taps) {
    if (this.lesson !== path || (path && this.drawn !== this.wide + this.k)) {
      this.lesson = path;
      this.drawn = this.wide + this.k;
      const d = path ? this.line(path) : "";
      this.route.setAttribute("d", d);
      this.lead.style.offsetPath = d ? `path("${d}")` : "none";
      this.lead.style.animationDuration = path ? path.length * 0.55 + "s" : "";
      this.lines.classList.toggle("teach", !!path);
      for (const id in this.keys) {
        const at = path
          ? path.flatMap((q, i) => (q === id ? [i + 1] : [])).join(" · ")
          : "";
        if (at) this.keys[id].dataset.at = at;
        else delete this.keys[id].dataset.at;
      }
    }
    const now = performance.now(),
      lit = new Set();
    this.seen ||= {};
    if (held)
      for (const act in UNDER) {
        const n = taps[act] | 0;
        if (n > (this.seen[act]?.n | 0))
          this.seen[act] = { n, until: now + 220 };
        else if (!n) delete this.seen[act];
        if (held[act] || this.seen[act]?.until > now) lit.add(UNDER[act]);
      }
    for (const id in this.keys) {
      const list = this.keys[id].classList;
      if (list.contains("show") !== lit.has(id)) list.toggle("show");
    }
  }
  // There, or not there just now.
  offer(id, on) {
    if (this.off.has(id) !== on) return;
    on ? this.off.delete(id) : this.off.add(id);
    this.keys[id].hidden = !on;
  }
  // At a door the big button opens it: `way` is "enter" or "talk".
  door(way) {
    if (this.way === way) return;
    this.way = way;
    this.acts.attack = way ? ["gear"] : GLASS.attack;
    this.keys.attack.innerHTML = sign(way || "attack");
    this.keys.attack.classList.toggle("door", !!way);
    this.keys.attack.dataset.n =
      way === "talk" ? "Talk" : way ? "Enter" : NAMES.attack;
  }
  // Swap's button: `kind` is the gadget that is charged, or "" for swapping.
  // `dim`: this is no place for it.
  tool(kind, name, dim) {
    const k = this.keys.swap;
    if (this.held !== kind) {
      this.held = kind;
      k.innerHTML = sign(kind || "swap");
      k.dataset.n = kind ? name : NAMES.swap;
      k.classList.toggle("tool", !!kind);
    }
    this.dim("swap", dim);
  }
  // In a team match the weapon's button calls a mate when it is held: `text` says
  // who, and `ready` whether they would come. An empty text: nobody to call.
  mate(text, ready) {
    const g = this.keys.gear;
    if (this.called !== text) {
      this.called = text;
      this.acts.gear = text ? ["gear", "call"] : GLASS.gear;
      text ? (g.dataset.call = text) : delete g.dataset.call;
    }
    if (g.classList.contains("ready") !== !!ready)
      g.classList.toggle("ready", !!ready);
  }
  // Whether the buttons bear their names.
  named(on) {
    if (this.names !== on) root.classList.toggle("names", (this.names = on));
  }
  // Nothing comes of it just now.
  dim(id, on) {
    this.keys[id].classList.toggle("dim", on);
  }
  // How full the tank is, as a ring round the button that burns it.
  fuel(share, state) {
    const k = this.keys.dash,
      at = share.toFixed(2);
    if (this.gas !== at) k.style.setProperty("--fuel", (this.gas = at));
    if (k.dataset.fuel !== state) k.dataset.fuel = state;
  }
  // And how much power there is, round the button that spends it.
  power(share) {
    const at = share.toFixed(2);
    if (this.mp !== at)
      this.keys.special.style.setProperty("--mp", (this.mp = at));
  }
  // The weapon in the hand is the picture on its button.
  weapon(url) {
    if (this.pic === url) return;
    this.pic = url;
    this.keys.gear.style.backgroundImage = url ? `url(${url})` : "";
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
    for (const f of this.fingers.values()) (held.add(f.b), held.add(f.keptOn));
    for (const id in this.keys) {
      const list = this.keys[id].classList;
      if (list.contains("on") !== held.has(id)) list.toggle("on");
    }
    let d = "";
    for (const f of this.fingers.values())
      if (
        !f.turns &&
        TOUCH.slides.includes(f.b) &&
        (f.path.length > 1 || hypot(f.x - f.x0, f.y - f.y0) > TOUCH.slop)
      )
        d += this.line(f.path.slice(-4), f.x, f.y);
    if (this.drag !== d) this.trail.setAttribute("d", (this.drag = d));
    if (this.beat !== this.timed) {
      this.beat = this.timed;
      this.onBeat?.();
    }
    if (this.said !== this.call.n) {
      this.said = this.call.n;
      const { text } = this.call,
        q = this.spots.special;
      // A tick under the thumb for every button it comes to.
      this.buzz?.postMessage([0.25, 0.6, 18]);
      if (text) {
        this.word.textContent = text;
        // Always in one place, over Special, clear of the thumb.
        this.word.style.left = q.x + "px";
        this.word.style.top = q.y - q.r - 22 * this.k + "px";
        this.word.className = this.word.className === "a" ? "b" : "a";
      }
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
