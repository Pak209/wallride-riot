// The plates of the display: who one is with health, rocket and power, the clock
// with its wings, and the chain of hits or tricks. It is told what to show and
// touches the page only where that has changed. Looks: hud.css beside this.
import css from "./hud.css";
const { min, max, round, ceil } = Math;
const SIGNS = [
  [/^tags/i, '<path d="M5 21V4M5 4h13l-3.500 4.500L18 13H5"/>'],
  [
    /rolling$/i,
    '<circle cx="12" cy="7.500" r="3.800"/><path d="M4.500 20.500c.500-4.500 3.500-7 7.500-7s7 2.500 7.500 7"/>',
  ],
  [/volts$/i, '<path d="M13.500 3 5.500 13.500h5.500L10 21l8.500-11H13z"/>'],
];
const CELLS = 5;
export class Hud {
  constructor(hud) {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);
    this.hud = hud;
    this.was = new Map();
    const life = (this.life = hud.querySelector("#life"));
    life.innerHTML =
      "<div class=glass></div><div class=face><img alt=''></div><div class=info>" +
      "<div><b class=name></b><span class=hp></span></div>" +
      "<div><small class=level></small><div class='bar health' style='--n:5'><u></u><s></s></div></div>" +
      "<div><small class=flow></small><div class='bar gas'><u></u></div></div></div>" +
      "<div class=power><u></u></div>";
    this.at = (q) => life.querySelector(q);
    this.clock = hud.querySelector("#clock");
    const chain = (this.chain = document.createElement("div"));
    chain.id = "chain";
    chain.hidden = true;
    chain.innerHTML =
      "<b></b><div class=cells>" +
      "<u></u>".repeat(CELLS) +
      "</div><span class=plus></span>";
    hud.append(chain);
  }
  // Does `f` only if `value` is another than last time.
  on(key, value, f) {
    if (this.was.get(key) === value) return;
    this.was.set(key, value);
    f(value);
  }
  text(q, s) {
    this.on(q, s, () => (this.at(q).textContent = s));
  }
  fill(q, share) {
    this.on(
      q,
      max(0, min(1, share)).toFixed(3),
      (v) => (this.at(q).style.transform = `scaleX(${v})`),
    );
  }
  // `gas` is how full the tank is, `state` how it is doing, `tank` its size as a
  // share of the first one's.
  player({ name, face, level, hp, most, shield, flow, gas, state, tank, mp }) {
    this.on("face", face, () => (this.at("img").src = face));
    this.text(".name", name);
    this.text(".hp", ceil(hp) + " / " + most + " HP");
    this.text(".level", "Lv. " + level);
    this.text(
      ".flow",
      state === "dry" ? "Empty" : flow > 1 ? "Flow x" + flow : "Rocket",
    );
    const share = hp / most;
    this.fill(".health u", share);
    this.on(
      "hurt",
      share < 0.3 ? "low" : share < 0.55 ? "mid" : "",
      (s) => (this.at(".health").className = ("bar health " + s).trim()),
    );
    this.fill(".health s", shield);
    this.fill(".gas u", gas);
    this.on(
      "gas",
      state,
      () => (this.at(".gas").className = ("bar gas " + state).trim()),
    );
    // A bigger tank has more cells.
    this.on("tank", max(3, round(tank * 6)), (n) =>
      this.at(".gas").style.setProperty("--n", n),
    );
    this.fill(".power u", mp);
  }
  // "3:54 / 4 rolling / Tags 0 of 5": the first stands in the middle.
  time(text) {
    this.on("clock", text, () => {
      const all = [];
      text.split(/(\s*\/\s*)/).forEach((t, i) => {
        const e = document.createElement(i % 2 ? "s" : "span");
        e.textContent = t;
        const sign = i && SIGNS.find(([like]) => like.test(t));
        if (sign)
          e.insertAdjacentHTML(
            "afterbegin",
            `<svg viewBox="0 0 24 24">${sign[1]}</svg>`,
          );
        all.push(e);
      });
      this.clock.replaceChildren(...all);
      this.clock.classList.toggle("long", all[0].textContent.length > 7);
    });
  }
  // How far the thing under the clock has come, 0 to 1.
  goal(share) {
    this.on("goal", share.toFixed(2), (v) =>
      this.hud.querySelector("#rush").style.setProperty("--v", v),
    );
  }
  // A chain of `n` hits or tricks and what it is worth, or null.
  streak(c) {
    this.on(
      "chain",
      c ? c.word + "|" + c.n + "|" + c.points + "|" + c.tricks : "",
      () => {
        this.chain.hidden = !c;
        if (!c) return;
        this.chain.classList.toggle("tricks", !!c.tricks);
        const [b, cells, plus] = this.chain.children,
          n = document.createElement("u");
        n.textContent = "x" + c.n;
        b.replaceChildren(c.word + " ", n);
        [...cells.children].forEach((u, i) =>
          u.classList.toggle(
            "on",
            i < (c.n > CELLS ? ((c.n - 1) % CELLS) + 1 : c.n),
          ),
        );
        plus.textContent = c.points
          ? "+" + c.points.toLocaleString("en-US") + " pts"
          : "";
      },
    );
  }
}
