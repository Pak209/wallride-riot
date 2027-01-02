// The locker: loadout, workshop, skill trees and shop. It edits the save and tells the
// game to repaint the skater; it knows nothing about the match itself.
import { plays } from "../progress/friends.js";
import * as S from "../progress/save.js";
import { treeOf, pathsOf, taken, status, FORK } from "../progress/skills.js";
import * as Stats from "../progress/stats.js";
import { STYLES, TIERS as STEPS, FEATS } from "../progress/styles.js";
import { movesOf, moveOf } from "../progress/moves.js";
import {
  COSMETICS,
  DYES,
  FREE,
  KINDS,
  LOUD,
  weaponKinds,
} from "../progress/catalog.js";
import { PARTS, SLOTS, STOCK, describe } from "../progress/parts.js";
import { artOf } from "./part-art.js";
import { wornArt } from "./gear-art.js";
import { chips } from "./war.js";
import { WEAPON } from "../items/bag.js";
import { STATS, TIERS } from "../core/config.js";
import { GADGETS } from "../items/gadgets.js";
import { signUrl } from "./touch.js";
import { hex } from "../effects/loot.js";
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const SWATCH = {
  "finish:none": "linear-gradient(135deg,#ffbb19 50%,#7a4a30 50%)",
  "finish:shadow": "linear-gradient(135deg,#0b0b18,#40327a)",
  "finish:frost": "linear-gradient(135deg,#2c5fae,#eafcff)",
  "finish:neon": "linear-gradient(135deg,#c0009a,#16e9ff)",
  "finish:gold": "linear-gradient(135deg,#7a3f08,#ffd257)",
  "finish:ink": "repeating-linear-gradient(45deg,#111 0 5px,#f4f0e4 5px 10px)",
  "ko:pop": "radial-gradient(#ffd9a0,#ff5630 60%,#101726 62%)",
  "ko:coins": "radial-gradient(#fff3c0,#ffb21e 60%,#101726 62%)",
  "ko:storm": "radial-gradient(#ffffff,#19e3f2 50%,#3d2bff 62%)",
  "finish:sakura": "linear-gradient(135deg,#7a1238,#ffe0ea)",
  "finish:toxic": "linear-gradient(135deg,#061a08,#a8ff1e)",
  "finish:lava": "linear-gradient(135deg,#1a0504 20%,#ff4a0a 60%,#ffd23a)",
  "finish:chrome":
    "linear-gradient(180deg,#f4f9ff,#5a6472 48%,#dfe8f2 54%,#8a94a2)",
  "finish:holo":
    "linear-gradient(135deg,#ff5ad0,#5ad0ff,#7dffb0,#ffe45a,#ff5ad0)",
  "ko:petals": "radial-gradient(#fff,#ff8fb8 60%,#101726 62%)",
  "ko:inferno": "radial-gradient(#fff3a0,#ff4a0a 55%,#3a0a04 62%)",
  "ko:confetti":
    "conic-gradient(#ff5ad0,#5ad0ff,#7dffb0,#ffe45a,#ff7a3a,#ff5ad0)",
  "ko:vortex": "repeating-radial-gradient(#0b0b18 0 6px,#7a3cff 7px 12px)",
  "ko:shatter": "conic-gradient(#fff,#9fb7ff,#fff,#7a5cff,#fff)",
};
const ONE = {
  finish: "Changes your whole look",
  hair: "Colours your hair",
  top: "Colours your top",
  legs: "Colours your trousers",
  coils: "Colours your Kick Coils",
  head: "Worn on your head",
  face: "Worn on your face",
  back: "Worn on your back",
  trail: "Light behind your Coils",
  ko: "Shown when you knock someone out",
  aura: "Drifts around you all match",
  spark: "Colour of the burst when you land a hit",
  title: "Shown under your name in lobbies",
};
const strip = (c) =>
  c === "prism"
    ? "linear-gradient(90deg,#ff3b3b,#ffd23a,#2cffb0,#2ad4ff,#c04bff)"
    : c
      ? `linear-gradient(90deg,${c.map(hex).join()})`
      : "linear-gradient(90deg,var(--c),#101726)";
// What each skater's own hair, top, trousers and skates look like.
const NATURAL = {
  hair: [0x7a2f1c, 0x262326, 0x141b40, 0xe8eaf2],
  top: [0xffbb19, 0xff1a9a, 0x1fb4f2, 0x1b1b22],
  legs: [0x1d1c22, 0x26262c, 0x1d1e26, 0x5f22ae],
  coils: [0xf0cf5e, 0xe01a72, 0xe8f4fa, 0x3a2a5c],
};
// Three steps of light, as on the skaters.
const cloth = (c) =>
  `linear-gradient(115deg,color-mix(in srgb,${hex(c)} 72%,#fff) 0 24%,${hex(c)} 25% 68%,color-mix(in srgb,${hex(c)} 62%,#0b1030) 69%)`;
// The strip of buttons over a long page, and where each leads.
const JUMPS = [
  ["weapon", "Weapons"],
  ["gadget", "Gadgets"],
  ["parts", "Parts"],
  ["finish", "Finishes"],
  ["hair", "Colours"],
  ["head", "Worn"],
  ["trail", "Effects"],
];

// The pagoda in town teaches both, so either page leads to the other.
const TAUGHT = ["skills", "stats"];
const points = (n) => n + (n === 1 ? " point" : " points");
const pattern = (kind, id, q, who) =>
  DYES.includes(kind)
    ? cloth(q.color ?? NATURAL[kind][who])
    : wornArt(kind, id)
      ? `url("${wornArt(kind, id)}") center/contain no-repeat,#3b4a75`
      : kind === "trail"
        ? strip(q.colors)
        : kind === "spark"
          ? `radial-gradient(#fffbe8 14%,${q.color ? hex(q.color) : "var(--c)"} 16% 52%,#101726 54%)`
          : kind === "aura"
            ? q.colors
              ? `radial-gradient(circle at 30% 30%,${hex(q.colors[0])} 8%,#0000 9%),radial-gradient(circle at 70% 45%,${hex(q.colors[1])} 11%,#0000 12%),radial-gradient(circle at 42% 78%,${hex(q.colors[0])} 9%,#0000 10%),#2a344f`
              : "#1a2338"
            : kind === "title"
              ? "linear-gradient(135deg,#25304a,#101726)"
              : SWATCH[kind + ":" + id] || "#1a2338";

// A finish would hide the colour that is being tried.
const tried = (kind, id) =>
  DYES.includes(kind) && id !== FREE[kind]
    ? { [kind]: id, finish: FREE.finish }
    : { [kind]: id };

export class Hub {
  // `host` gives: save, commit(), names, colors, faces, icons(), pick(id),
  // preview(look) and close().
  constructor(root, host) {
    this.root = root;
    this.host = host;
    this.tab = "loadout";
    this.id = 0;
    this.chosen = null;
    this.note = "";
    this.only = false;
  }
  // `only`: just that tab, as in a shop that sells nothing else.
  open(id, tab, only = this.only) {
    this.id = id;
    this.only = only;
    if (tab) this.tab = tab;
    this.chosen = null;
    this.note = "";
    this.draw();
  }
  get avatar() {
    return this.host.save.avatars[this.id];
  }
  // What was on offer has changed, so nothing stays selected after a purchase.
  commit(note) {
    this.chosen = null;
    this.note = this.host.commit()
      ? note
      : note + " · This browser is blocking saves";
    this.draw();
  }
  draw() {
    const { host, avatar: a } = this,
      s = host.save,
      top = this.root.querySelector(".body")?.scrollTop || 0;
    this.root.style.setProperty("--c", hex(host.colors[this.id]));
    this.root.dataset.tab = this.tab;
    const head = el("header");
    const who = el("div", "who");
    host.names.forEach((n, i) => {
      const b = el("button", i === this.id ? "face on" : "face"),
        img = el("img");
      img.src = host.faces[i];
      img.alt = n;
      b.style.setProperty("--c", hex(host.colors[i]));
      b.append(img, el("span", "", s.avatars[i].level));
      b.title = n + ", level " + s.avatars[i].level;
      b.disabled = !plays(s, i);
      if (b.disabled)
        ((b.title = n + ", not found yet"), (b.lastChild.textContent = "?"));
      b.onclick = () => {
        host.pick(i);
        this.open(i);
      };
      who.append(b);
    });
    const max = a.level >= S.LEVEL_MAX,
      level = el("div", "level");
    level.append(
      el("b", "", host.names[this.id]),
      el(
        "span",
        "",
        "Level " +
          a.level +
          (max ? "" : "　" + a.xp + " of " + S.need(a.level) + " XP"),
      ),
    );
    const bar = el("div", "bar");
    bar.style.setProperty("--v", max ? 1 : a.xp / S.need(a.level));
    level.append(bar);
    head.append(
      who,
      level,
      el("div", "volts", s.volts.toLocaleString("en-US") + " volts"),
    );

    const tabs = el("nav"),
      left = Stats.leftOf(a);
    for (const [t, label] of [
      ["loadout", "Loadout"],
      ["workshop", "Workshop"],
      ["skills", "Skills" + (a.points ? " (" + a.points + ")" : "")],
      ["stats", "Stats" + (left ? " (" + left + ")" : "")],
      ["shop", "Shop"],
    ]) {
      if (
        this.only &&
        t !== this.tab &&
        !(TAUGHT.includes(t) && TAUGHT.includes(this.tab))
      )
        continue;
      const b = el("button", this.tab === t ? "on" : "", label);
      b.dataset.tab = t;
      b.onclick = () => this.open(this.id, t);
      tabs.append(b);
    }
    const back = el("button", "back", "Back");
    back.onclick = () => host.close();
    tabs.append(back);

    const body = el("div", "body " + this.tab);
    this.tab === "skills"
      ? this.skills(body)
      : this.tab === "stats"
        ? this.sheet(body)
        : this.tab === "workshop"
          ? this.bench(body)
          : this.goods(body, this.tab === "shop");
    const foot = el("footer");
    this.detail(foot);
    this.root.replaceChildren(head, tabs, body, foot);
    body.scrollTop = top;
  }
  select(c) {
    this.chosen = c;
    this.note = "";
    this.host.preview(c.look || {});
    this.draw();
  }
  // The stat sheet: points go in and come out again as often as one likes.
  sheet(body) {
    const a = this.avatar,
      left = Stats.leftOf(a),
      all = Stats.pointsAt(a.level),
      press = (key, sign, by, off) => {
        const b = el("button", "step", sign);
        b.dataset.key = "stat:" + key + ":" + sign;
        b.ariaLabel =
          (by > 0 ? "More " : "Less ") + Stats.SHEET[key].name.toLowerCase();
        b.disabled = off;
        b.onclick = () => {
          if (!Stats.addStat(a, key, by)) return;
          this.commit("");
          this.root.querySelector(`[data-key="${b.dataset.key}"]`).focus();
        };
        return b;
      };
    const sum = el("div", "sum"),
      clear = el("button", "", "Start over");
    clear.disabled = left === all;
    clear.onclick = () => {
      a.stats = Stats.noStats();
      this.commit("All points are back");
    };
    sum.append(
      el("b", "", left ? points(left) + " to give out" : "All points used"),
      el(
        "span",
        "",
        all < STATS.points
          ? "The next one comes with level " + (a.level + 1)
          : "That is all " + STATS.points,
      ),
      clear,
    );
    body.append(sum);
    for (const key of Stats.KEYS) {
      const n = a.stats[key],
        row = el("section", "stat"),
        pips = el("div", "pips");
      row.dataset.stat = key;
      for (let i = 0; i < STATS.max; i++)
        pips.append(el("i", i < n ? "on" : ""));
      const top = el("div", "top");
      top.append(
        press(key, "−", -1, !n),
        el("b", "", Stats.SHEET[key].name + " " + n),
        press(key, "+", 1, !left || n >= STATS.max),
      );
      row.append(
        top,
        pips,
        n ? chips(Stats.modOf(key, n)) : el("span", "", Stats.SHEET[key].text),
      );
      body.append(row);
    }
  }
  // The fighting style: three tiers, and the two paths of the second.
  style(body) {
    const a = this.avatar,
      q = STYLES[this.id],
      box = el("section", "style"),
      node = (tier, name, text, way = -1) => {
        const step = STEPS[tier - 1],
          has = a.style >= tier,
          on = way < 0 || a.way === way,
          n = el(
            "button",
            "node " +
              (has && on
                ? "owned"
                : a.level >= step.level
                  ? "ready"
                  : "locked") +
              (this.chosen?.key === "style" + tier + way ? " sel" : ""),
          );
        n.append(
          el("b", "", name),
          el(
            "span",
            "",
            has
              ? on
                ? "Yours"
                : "Other path"
              : a.level >= step.level && a.style === tier - 1
                ? "Challenge open"
                : "Level " + step.level,
          ),
        );
        n.dataset.key = "style" + tier + way;
        const cost = a.style > 1 ? S.REPATH : 0;
        n.onclick = () =>
          this.select({
            key: "style" + tier + way,
            name,
            text: has ? text : text + " / " + FEATS[step.feat],
            action: way >= 0 &&
              !on && {
                label: cost
                  ? "Switch for " + cost + " volts"
                  : "Choose this path",
                off:
                  this.host.save.volts < cost
                    ? "You need " +
                      (cost - this.host.save.volts) +
                      " more volts"
                    : "",
                run: () => {
                  if (S.changeWay(this.host.save, this.id, way))
                    this.commit(name + " chosen");
                },
              },
          });
        box.append(n);
      };
    box.append(el("h3", "", "Style"));
    node(1, q.name, q.text);
    q.paths.forEach((w, i) => node(2, w.name, w.text, i));
    node(3, q.end.name, q.end.text);
    body.append(box);
  }
  skills(body) {
    this.style(body);
    treeOf(this.id).forEach((b, bi) => {
      const col = el("section", "branch b" + bi);
      col.append(el("h3", "", b.name));
      this.nodes(col, b);
      // The branch forks here into two paths, of which one can be followed.
      for (const p of pathsOf(this.id, b)) {
        const box = el("div", "path"),
          mine = taken(this.avatar, p);
        if (taken(this.avatar, p.other)) box.classList.add("closed");
        if (mine) box.classList.add("mine");
        const top = el("button", "name");
        top.append(el("b", "", p.name), el("span", "", p.text));
        top.onclick = () =>
          this.select({
            key: p.id,
            name: p.name + " path",
            text: mine
              ? "Leaving gives its points back and opens " + p.other.name
              : "Opens after " +
                b.skills[FORK - 1].name +
                ". You can follow one of the two paths.",
            action: mine && {
              label: "Leave for " + S.REPATH + " volts",
              off:
                this.host.save.volts < S.REPATH
                  ? "You need " +
                    (S.REPATH - this.host.save.volts) +
                    " more volts"
                  : "",
              run: () => {
                if (S.leavePath(this.host.save, this.id, p))
                  this.commit("Left " + p.name);
              },
            },
          });
        box.append(top);
        this.nodes(box, p);
        col.append(box);
      }
      body.append(col);
    });
  }
  nodes(col, b) {
    b.skills.forEach((q, i) => {
      const st = status(this.avatar, b, i, movesOf(this.host.save)),
        move = moveOf(q.needs),
        key = b.id + "." + q.id,
        n = el(
          "button",
          "node " + st + (this.chosen?.key === key ? " sel" : ""),
        );
      n.append(
        el("b", "", q.name),
        el("span", "", st === "owned" ? "Learned" : points(q.cost)),
      );
      n.dataset.key = key;
      const why = {
        locked:
          b.root && !i
            ? "Learn " + b.root.skills[FORK - 1].name + " first"
            : "Learn the skill above it first",
        closed: b.root && "You follow " + b.other.name,
        unwon: move && "Win " + move.name + " from " + move.crew + " first",
        short: "You have " + points(this.avatar.points),
        ready: "",
      };
      n.onclick = () =>
        this.select({
          key,
          name: q.name,
          text: q.text,
          look: q.gives
            ? { [q.gives.split(":")[0]]: q.gives.split(":")[1] }
            : null,
          action:
            st === "owned"
              ? null
              : {
                  label: "Learn for " + points(q.cost),
                  off: why[st],
                  run: () => {
                    if (S.learn(this.host.save, this.id, b, i))
                      this.commit(q.name + " learned");
                  },
                },
        });
      col.append(n);
    });
  }
  card({ key, name, sub, mod, art, icon, tier, look, action, more, worn }) {
    const c = el(
      "button",
      "card" + (worn ? " worn" : "") + (this.chosen?.key === key ? " sel" : ""),
    );
    c.dataset.key = key;
    if (tier != null) c.style.setProperty("--t", hex(TIERS[tier].color));
    const pic = el("i", "pic");
    if (icon) pic.style.backgroundImage = `url("${icon}")`;
    else pic.style.background = art;
    c.append(
      pic,
      el("b", "", name),
      el("span", "", worn ? "Equipped" : action.short),
    );
    c.onclick = () =>
      this.select({ key, name, text: sub, mod, look, action, more });
    return c;
  }
  // Puts something on, and says what came off for it.
  put(kind, id) {
    const a = this.avatar,
      had = a.finish;
    S.wear(this.host.save, this.id, kind, id);
    return kind !== "finish" && a.finish !== had
      ? ", " + COSMETICS.finish[had].name + " finish off"
      : "";
  }
  jumps(body, shop) {
    const bar = el("div", "jump");
    for (const [key, name] of JUMPS) {
      if (shop ? key === "gadget" : key === "parts") continue;
      const b = el("button", "", name);
      b.dataset.jump = key;
      b.onclick = () =>
        (body.scrollTop +=
          body.querySelector(`[data-row="${key}"]`).getBoundingClientRect()
            .top - bar.getBoundingClientRect().bottom);
      bar.append(b);
    }
    body.append(bar);
  }
  // Buying and wearing share one row of cards; the loadout shows owned things.
  goods(body, shop) {
    const s = this.host.save,
      a = this.avatar,
      icons = this.host.icons(),
      // The Boutique is the locker with every look for sale in it.
      sells = shop || this.only,
      row = (title, key) => {
        const d = el("section");
        d.dataset.row = key;
        d.append(el("h3", "", title));
        const g = el("div", "cards");
        d.append(g);
        body.append(d);
        return g;
      };
    const wear = (kind, id, name) => ({
      short: "Owned",
      label: a[kind] === id ? "Equipped" : "Equip",
      off: a[kind] === id ? " " : "",
      run: () => {
        this.commit(name + " equipped" + this.put(kind, id));
      },
    });
    const buy = (price, word, run) => ({
      short: word === "Upgrade" ? word + " " + price : price + " volts",
      label: word + " for " + price + " volts",
      off:
        s.volts < price ? "You need " + (price - s.volts) + " more volts" : "",
      run,
    });
    this.jumps(body, shop);
    let g = row(shop ? "Weapons and upgrades" : "Starting weapon", "weapon");
    for (const k of weaponKinds) {
      const has = k in s.weapons;
      if (!shop && !has) continue;
      const tier = has ? s.weapons[k] : 0,
        cost = S.weaponCost(s, k),
        w = WEAPON[k];
      const action = !shop
        ? wear("weapon", k, w.name)
        : cost === null
          ? { short: "Fully upgraded", label: "Fully upgraded", off: " " }
          : buy(cost, has ? "Upgrade" : "Buy", () => {
              if (!S.buyWeapon(s, k)) return;
              if (!has) S.wear(s, this.id, "weapon", k);
              this.commit(
                has
                  ? w.name + " is now " + TIERS[s.weapons[k]].name
                  : w.name + " bought and equipped",
              );
            });
      const hit = (t) => Math.round(w.power * TIERS[t].damage);
      g.append(
        this.card({
          key: "weapon:" + k,
          name: w.name,
          sub:
            TIERS[tier].name +
            " · " +
            w.range +
            " · " +
            hit(tier) +
            " damage · " +
            w.uses +
            " uses" +
            (shop && has && tier < 4
              ? "　Next: " +
                TIERS[tier + 1].name +
                ", " +
                hit(tier + 1) +
                " damage"
              : ""),
          icon: icons[k],
          tier,
          action,
          worn: a.weapon === k && !shop,
        }),
      );
    }
    if (!shop) {
      g = row("Gadget, charged by tricks", "gadget");
      for (const q of GADGETS.slice(1))
        g.append(
          this.card({
            key: "gadget:" + q.id,
            name: q.name,
            sub: q.text,
            icon: signUrl(q.id),
            action: wear("gadget", q.id, q.name),
            worn: a.gadget === q.id,
          }),
        );
    }
    if (shop) {
      g = row("Kick Coils parts", "parts");
      for (const id in PARTS) {
        const q = PARTS[id],
          n = s.parts[id] || 0;
        g.append(
          this.card({
            key: "buy:" + id,
            name: q.name + (n ? " ×" + n : ""),
            sub: describe(id),
            mod: q.mod,
            icon: artOf(q.slot, id),
            tier: q.worth > 1 ? 3 : 1,
            action: q.price
              ? buy(q.price, "Buy", () => {
                  if (S.buyPart(s, id))
                    this.commit(q.name + " bought. Fit it in the workshop");
                })
              : { short: "Coil Duels", label: "Won in Coil Duels", off: " " },
          }),
        );
      }
    }
    for (const kind in KINDS) {
      g = row(KINDS[kind], kind);
      for (const k in COSMETICS[kind]) {
        const q = COSMETICS[kind][k],
          key = kind + ":" + k,
          has = s.cosmetics.includes(key);
        if (!sells && !has) continue;
        g.append(
          this.card({
            key,
            name: q.name,
            sub:
              q.skill && !has
                ? "Unlocked in the skill tree"
                : q.won && !has
                  ? "Dropped by " + q.won
                  : q.found && !has
                    ? "Lies on top of a spire in the town"
                    : ONE[kind] +
                      (DYES.includes(kind) && a.finish !== FREE.finish
                        ? ". Takes off " + COSMETICS.finish[a.finish].name
                        : "") +
                      (S.loudness(s, key)
                        ? " · " + LOUD.names[S.loudness(s, key)]
                        : ""),
            art: pattern(kind, k, q, this.id),
            more: has && this.louder(key, q.name),
            look: tried(kind, k),
            action: has
              ? wear(kind, k, q.name)
              : q.skill
                ? { short: "Skill tree", label: "Skill tree only", off: " " }
                : q.won
                  ? { short: "Crew", label: "Dropped by " + q.won, off: " " }
                  : q.found
                    ? { short: "Spire", label: "On top of a spire", off: " " }
                    : buy(q.price, "Buy", () => {
                        if (S.buyCosmetic(s, kind, k))
                          this.commit(
                            q.name + " bought and equipped" + this.put(kind, k),
                          );
                      }),
            worn: a[kind] === k,
          }),
        );
      }
    }
  }
  // What each skater has under the feet, slot by slot.
  bench(body) {
    const s = this.host.save,
      { fit } = this.avatar,
      sum = el("div", "sum");
    sum.append(el("b", "", "On these Kick Coils"));
    const all = chips(S.partMods(s, this.id));
    if (!all.childNodes.length) all.append(el("i", "", "Balanced"));
    sum.append(all);
    body.append(sum);
    for (const slot in SLOTS) {
      const box = el("section"),
        g = el("div", "cards");
      box.append(el("h3", "", SLOTS[slot]), g);
      for (const id of ["", ...Object.keys(PARTS)]) {
        if (id && (PARTS[id].slot !== slot || !s.parts[id])) continue;
        const q = id ? PARTS[id] : STOCK[slot],
          on = (fit[slot] || "") === id,
          free = !id || S.spare(s, id) > 0,
          wearer = s.avatars.findIndex((a) => a.fit[slot] === id);
        g.append(
          this.card({
            key: "part:" + slot + ":" + id,
            look: { fit: { [slot]: id } },
            name: q.name + (id && s.parts[id] > 1 ? " ×" + s.parts[id] : ""),
            sub: id ? describe(id) : "Balanced. Nobody can take these from you",
            mod: id ? q.mod : null,
            icon: artOf(slot, id),
            tier: id ? (q.worth > 1 ? 3 : 1) : 0,
            worn: on,
            action: {
              short: !id
                ? "Always yours"
                : free
                  ? S.spare(s, id) + " spare"
                  : "On " + this.host.names[wearer].split(" ")[0],
              label: on ? "Fitted" : "Fit",
              off: on
                ? " "
                : free
                  ? ""
                  : this.host.names[wearer].split(" ")[0] +
                    " skates on your only one",
              run: () => {
                if (S.fitPart(s, this.id, slot, id))
                  this.commit(q.name + " fitted");
              },
            },
          }),
        );
      }
      body.append(box);
    }
  }
  // Second button on an owned look: make it bigger and brighter.
  louder(key, name) {
    const s = this.host.save,
      cost = S.loudCost(s, key);
    if (cost === null) return null;
    const next = LOUD.names[S.loudness(s, key) + 1];
    return {
      label: next + " for " + cost + " volts",
      off: s.volts < cost ? "You need " + (cost - s.volts) + " more volts" : "",
      run: () => {
        if (S.buyLoud(s, key)) this.commit(name + " is now " + next);
      },
    };
  }
  detail(foot) {
    const c = this.chosen,
      text = el("div");
    foot.append(text);
    if (!c) {
      text.append(
        el(
          "b",
          "",
          this.note ||
            (this.tab === "skills"
              ? "Each level gives one skill point"
              : this.tab === "stats"
                ? "Online everybody has all " +
                  STATS.points +
                  " points. Those you have not used are spread evenly"
                : this.tab === "workshop"
                  ? "Win rare parts in Coil Duels"
                  : this.tab === "shop"
                    ? "Earn volts by playing matches"
                    : "Choose what you bring to a match"),
        ),
      );
      return;
    }
    text.append(
      el("b", "", this.note || c.name),
      c.mod ? chips(c.mod) : el("span", "", c.text),
    );
    for (const [q, cls] of [
      [c.more, "go more"],
      [c.action, "go"],
    ]) {
      if (!q) continue;
      const b = el("button", cls, q.label);
      b.disabled = !!q.off;
      b.onclick = q.run;
      if (q.off && q.off.trim()) text.append(el("em", "", q.off));
      foot.append(b);
    }
  }
}
