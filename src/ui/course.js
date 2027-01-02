// The training course's card: which drill, whose turn it is, and the keys,
// lit in time with the guide. It reads the script (src/story/lesson.js) once
// a frame and touches the page only when something has changed.
import { STAGES } from "../story/lesson.js";
import { ACTS, CLICKS, isMoved, keyName } from "./keys.js";
const STATES = ["Watch", "Your turn", "Done", "Fight"],
  LOOKS = ["watch", "turn", "done", "fight"],
  DIRS = ["", "n", "ne", "e", "se", "s", "sw", "w", "nw"];
const el = (tag, cls = "", text = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
export class CourseCard {
  constructor(root, { again, skip }) {
    const q = (s) => root.querySelector(s);
    this.root = root;
    this.head = q("span");
    this.name = q("b");
    this.text = q("p");
    this.strip = q("#keys");
    this.again = q(".again");
    this.skip = q(".skip");
    this.again.onclick = again;
    this.skip.onclick = skip;
    // A flash that is over is taken off: coming back from the pause screen
    // would play it again.
    this.strip.addEventListener("animationend", (e) =>
      e.target.parentNode.classList.remove("t1", "t2"),
    );
    this.chips = [];
    this.box = null; // where the card lies, for whatever must stay off it
    this.clock = ""; // the line at the top of the screen
    this.hint = ""; // and the one under the skater
    this.stale();
  }
  // The next draw() builds everything again.
  stale() {
    this.at = this.state = this.share = -1;
    this.keys = null;
  }
  draw(script, pad, modern) {
    let built = false;
    if (this.at !== script.at || this.pad !== pad || this.modern !== modern) {
      this.at = script.at;
      this.pad = pad;
      this.modern = modern;
      this.build(script);
      built = true;
    }
    // A new list means other keys: the showing is mirrored, or the steering
    // has changed.
    const keys = script.keys;
    if (built || this.keys !== keys) {
      this.keys = keys;
      this.lay(script, keys);
      this.box = this.root.getBoundingClientRect();
    }
    const state = script.done ? 2 : script.live ? 3 : script.phase;
    if (this.state !== state) {
      this.state = state;
      this.root.className = LOOKS[state];
      this.head.dataset.state = STATES[state];
      this.hint = state === 1 ? this.name.dataset.again : "";
    }
    // One bar for the stage, a segment for each drill. In steps of half a
    // percent, so that skating along does not write the page every frame.
    const share =
      Math.round((200 * (script.part + script.share)) / script.parts) / 200;
    if (this.share !== share) {
      this.share = share;
      this.root.style.setProperty("--v", share);
    }
    // How often, for what is wanted twice.
    const n = script.step.twice
      ? Math.min(script.step.need, Math.floor(script.n))
      : -1;
    if (this.count !== n) {
      this.count = n;
      if (n < 0) delete this.name.dataset.n;
      else this.name.dataset.n = n + " of " + script.step.need;
    }
    this.light(script);
  }
  build(script) {
    const { pad, modern } = this,
      s = script.step,
      kbd = (k) => "<kbd>" + keyName(k, pad, !modern) + "</kbd>";
    this.head.textContent = script.prize
      ? "Your new move"
      : "Stage " + (script.stage + 1) + "　/　" + STAGES[script.stage].name;
    this.name.textContent = s.name;
    const touch = pad === "touch", // there the buttons themselves are tapped
      say = (touch && s.thumb) || s.text;
    this.text.innerHTML = say(kbd, modern || pad, !modern);
    this.again.innerHTML = touch
      ? keyName("again", pad)
      : kbd("again") + "Show again";
    // On a controller a drill is skipped from the pause screen.
    this.skip.innerHTML = touch
      ? "Skip"
      : pad
        ? "<kbd>Start</kbd>› " + kbd("heavy") + "Skip"
        : "<kbd>Enter</kbd>Skip";
    // Nothing to show again where nothing is shown: the exam.
    this.again.hidden = !!s.fight;
    this.name.dataset.again = keyName("again", pad) + " shows it again";
    this.clock = script.prize
      ? "Training　 /　 " + s.name
      : "Training　 /　 Stage " + (script.stage + 1) + " of " + STAGES.length;
    this.root.style.setProperty("--n", script.parts);
    this.state = this.share = -1;
    this.count = null;
  }
  // The strip of keys, for the device in use.
  lay(script, keys) {
    const { pad, modern } = this;
    this.strip.className = pad ? "pad" : "";
    this.strip.hidden = !keys.length;
    this.chips = keys.map((c) => {
      const box = el("div", "k"),
        stick =
          pad &&
          (c.k === "move"
            ? "L"
            : pad === "touch" || isMoved(c.k, pad)
              ? ""
              : CLICKS[c.k]),
        cap = el("kbd", "", stick || c.k === "move" ? "" : this.nameOf(c.k)),
        n = script.taps[c.k] | 0,
        // On the street the guard is the brake; and a slide needs a turn.
        turns = c.note && keys.some((q) => q.k === "guard");
      let act = ACTS[c.k] || c.k;
      if (c.k === "guard" && !script.step.foe) act = "Brake";
      if (c.k === "move" && turns) act = "Turn";
      if (stick && c.k !== "move") act = "Click";
      if (c.n > 1) act += " x" + c.n;
      box.dataset.a = act;
      if (c.join) box.classList.add("and");
      if (c.hold) {
        box.classList.add("hold");
        cap.dataset.h = "Hold";
        box.style.setProperty("--t", c.t + "s");
      }
      if (c.n > 1) {
        box.classList.add("multi");
        box.style.setProperty("--n", c.n);
      }
      // Built in the middle of a showing: what was pressed stays counted.
      if (n) box.style.setProperty("--m", Math.min(n, c.n || 1));
      // Skating is drawn: the stick, or the keys. With classic steering S is
      // the brake and has a cap of its own.
      if (stick) {
        cap.className = "stick";
        cap.append(el("u", "", stick));
      } else if (c.k === "move") {
        cap.className = "wasd";
        for (const q of modern ? "WASD" : "WA D")
          cap.append(el("u", "", q.trim()));
      }
      box.append(cap);
      return {
        k: c.k,
        n: c.n || 1,
        hold: c.hold,
        box,
        cap,
        on: false,
        taps: n,
        dir: 0,
      };
    });
    this.strip.replaceChildren(...this.chips.map((c) => c.box));
  }
  nameOf(k) {
    return keyName(k, this.pad, !this.modern);
  }
  // Lights the keys as the guide presses them.
  light(script) {
    const { held, taps } = script;
    for (let i = 0; i < this.chips.length; i++) {
      const c = this.chips[i],
        on = !!held[c.k],
        n = taps[c.k] | 0;
      if (c.on !== on) c.box.classList.toggle("on", (c.on = on));
      if (c.taps !== n) {
        // One flash under two names, so that a second press starts it again.
        if (!c.hold) {
          c.box.classList.toggle("t1", n % 2 === 1);
          c.box.classList.toggle("t2", n > 0 && n % 2 === 0);
        }
        c.box.style.setProperty("--m", Math.min(n, c.n));
        c.taps = n;
      }
      const d = c.k === "move" && on ? script.dir : 0;
      if (c.dir !== d) c.cap.dataset.d = DIRS[(c.dir = d)];
    }
  }
}
