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
// The plates are drawn, so that their edges may be cut and lit. Each is 120 by 40
// with its ends in the outer 24, which keep their shape however wide it gets.
const svg = (w, h, inner) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 3}" height="${h * 3}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#18214af2"/><stop offset="1" stop-color="#080c1cf2"/></linearGradient><linearGradient id="e"><stop stop-color="#5fd4ff"/><stop offset=".5" stop-color="#7f8dff"/><stop offset="1" stop-color="#5f78e8"/></linearGradient></defs>${inner}</svg>`,
  )}")`;
const edge = (d, color, wide = 1.3) =>
  `<path d="${d}" fill="url(#g)" stroke="${color}" stroke-opacity=".28" stroke-width="${wide * 3}"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${wide}"/>`;
const line = (d, color) =>
  `<path d="${d}" stroke="${color}" stroke-width="3"/>`;
const PLATES = {
  // Cut at two corners.
  cut: svg(120, 40, edge("M14 3H117L109 31 102 37H3L10 10Z", "url(#e)")),
  gold: svg(120, 40, edge("M14 3H117L109 31 102 37H3L10 10Z", "#ffc43a")),
  hot: svg(120, 40, edge("M14 3H117L109 31 102 37H3L10 10Z", "#ff3f9e")),
  ice: svg(120, 40, edge("M14 3H117L109 31 102 37H3L10 10Z", "#19e3f2")),
  // The clock, and its wings with two strokes of paint at the outer end.
  mid: svg(120, 40, edge("M15 2H118L105 38H2Z", "#9fc4ff", 1.6)),
  left: svg(
    120,
    40,
    edge("M21 5H120V35H10Z", "#5f78e8") +
      line("M17 5 6 35", "#ffd23a") +
      line("M12.500 5 1.500 35", "#ff3f9e"),
  ),
  right: svg(
    120,
    40,
    edge("M0 5H110L99 35H0Z", "#5f78e8") +
      line("M114 5 103 35", "#ffd23a") +
      line("M118.500 5 107.500 35", "#ff3f9e"),
  ),
  // Who one is: 190 by 52, not stretched.
  life: svg(
    190,
    52,
    edge("M10 2H188L174 42 166 50H4V8Z", "url(#e)", 1.2) +
      '<path d="M46 50H130" stroke="#19e3f2" stroke-width="2"/><path d="M150 2H188L184 13" fill="none" stroke="#ff3f9e" stroke-width="2"/>',
  ),
  hex: svg(70, 74, edge("M35 2 67 19V55L35 72 3 55V19Z", "url(#e)", 2)),
};
export class Hud {
  constructor(hud) {
    const style = document.createElement("style");
    style.textContent =
      css +
      `#hud{${Object.entries(PLATES)
        .map(([k, v]) => `--${k}:${v}`)
        .join(";")}}`;
    document.head.append(style);
    this.hud = hud;
    this.was = new Map();
    const life = (this.life = hud.querySelector("#life"));
    life.innerHTML =
      "<div class=glass></div><div class=face><img alt=''></div><div class=info>" +
      "<div><b class=name></b><span class=hp></span></div>" +
      "<div><small class=level></small><div class='bar health' style='--n:5'><u></u><s></s></div></div>" +
      "<div><div class='bar gas'><u></u></div><small class=flow></small></div></div>" +
      "<div class=power><u></u></div>" +
      "<div class=next hidden><b></b><span></span><div><u></u></div></div>";
    this.at = (q) => life.querySelector(q);
    this.side = document.createElement("div");
    this.side.id = "mates";
    life.append(this.side);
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
      state === "dry" ? "Empty" : flow > 1 ? "Flow x" + flow : "",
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
  // Who skates beside one: health, and a ring that fills until they can be called.
  mates(all) {
    this.on("mates", all.map((m) => m.name).join(), () =>
      this.side.replaceChildren(
        ...all.map((m) => {
          const e = document.createElement("div");
          e.innerHTML =
            "<i><img alt=''></i><div><b></b><small></small><div class=bar><u></u></div></div>";
          e.querySelector("img").src = m.face;
          e.querySelector("b").textContent = m.name;
          return e;
        }),
      ),
    );
    all.forEach((m, i) => {
      const e = this.side.children[i];
      this.on("mate" + i, m.name + m.state + m.left + m.role, () => {
        e.className = m.state;
        e.querySelector("small").textContent =
          m.state === "gone" ? "Out" : m.left ? "Down " + m.left : m.role;
      });
      this.on("mhp" + i, m.name + " " + m.hp.toFixed(3), () => {
        e.querySelector("u").style.transform = `scaleX(${m.hp})`;
      });
      this.on("mcall" + i, m.name + " " + m.call.toFixed(2), () => {
        e.style.setProperty("--call", m.call);
      });
    });
  }
  // What the next levels bring (`ahead` in save.js), or null to leave it out.
  next(q) {
    this.on("next", q ? q.name + q.level + q.left : "", () => {
      const box = this.at(".next");
      box.hidden = !q;
      if (!q) return;
      this.text(".next b", (q.feat ? "Challenge: " : "Next: ") + q.name);
      this.text(".next span", q.feat ? "" : "Lv. " + q.level);
      this.fill(".next u", q.share);
    });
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
