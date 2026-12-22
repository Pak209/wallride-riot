// The locker: loadout, skill trees and shop. It edits the save and tells the
// game to repaint the skater; it knows nothing about the match itself.
import * as S from "../progress/save.js";
import { treeOf, status } from "../progress/skills.js";
import { SKATES, COSMETICS, KINDS, weaponKinds } from "../progress/catalog.js";
import { WEAPON } from "../items/bag.js";
import { TIERS } from "../core/config.js";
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
  "ko:shatter": "conic-gradient(#fff,#9fb7ff,#fff,#7a5cff,#fff)",
};
const ONE = {
  finish: "Changes your whole look",
  trail: "Light behind your wheels",
  ko: "Shown when you knock someone out",
};
const HUE = { street: 0, jets: 330, springs: 90, coolers: 175, climbers: 260 };
const strip = (c) =>
  c === "prism"
    ? "linear-gradient(90deg,#ff3b3b,#ffd23a,#2cffb0,#2ad4ff,#c04bff)"
    : c
      ? `linear-gradient(90deg,${c.map(hex).join()})`
      : "linear-gradient(90deg,var(--c),#101726)";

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
  }
  open(id, tab) {
    this.id = id;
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

    const tabs = el("nav");
    for (const [t, label] of [
      ["loadout", "Loadout"],
      ["skills", "Skills" + (a.points ? " (" + a.points + ")" : "")],
      ["shop", "Shop"],
    ]) {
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
  skills(body) {
    treeOf(this.id).forEach((b, bi) => {
      const col = el("section", "branch b" + bi);
      col.append(el("h3", "", b.name));
      b.skills.forEach((q, i) => {
        const st = status(this.avatar, b, i),
          key = b.id + "." + q.id,
          n = el(
            "button",
            "node " + st + (this.chosen?.key === key ? " sel" : ""),
          );
        n.append(
          el("b", "", q.name),
          el(
            "span",
            "",
            st === "owned"
              ? "Learned"
              : q.cost + (q.cost > 1 ? " points" : " point"),
          ),
        );
        n.dataset.key = key;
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
                    label:
                      "Learn for " +
                      q.cost +
                      (q.cost > 1 ? " points" : " point"),
                    off:
                      st === "locked"
                        ? "Learn the skill above it first"
                        : st === "short"
                          ? "You have " +
                            this.avatar.points +
                            (this.avatar.points === 1 ? " point" : " points")
                          : "",
                    run: () => {
                      if (S.learn(this.host.save, this.id, b, i)) {
                        this.chosen = null;
                        this.commit(q.name + " learned");
                      }
                    },
                  },
          });
        col.append(n);
      });
      body.append(col);
    });
  }
  card({ key, name, sub, art, icon, hue, tier, look, action, worn }) {
    const c = el(
      "button",
      "card" + (worn ? " worn" : "") + (this.chosen?.key === key ? " sel" : ""),
    );
    c.dataset.key = key;
    if (tier != null) c.style.setProperty("--t", hex(TIERS[tier].color));
    const pic = el("i", "pic");
    if (icon) pic.style.backgroundImage = `url(${icon})`;
    else pic.style.background = art;
    c.append(
      pic,
      el("b", "", name),
      el("span", "", worn ? "Equipped" : action.short),
    );
    c.onclick = () => this.select({ key, name, text: sub, look, action });
    return c;
  }
  // Buying and wearing share one row of cards; the loadout shows owned things.
  goods(body, shop) {
    const s = this.host.save,
      a = this.avatar,
      icons = this.host.icons(),
      row = (title) => {
        const d = el("section");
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
        S.wear(s, this.id, kind, id);
        this.commit(name + " equipped");
      },
    });
    const buy = (price, word, run) => ({
      short: word === "Upgrade" ? word + " " + price : price + " volts",
      label: word + " for " + price + " volts",
      off:
        s.volts < price ? "You need " + (price - s.volts) + " more volts" : "",
      run,
    });
    let g = row(shop ? "Weapons and upgrades" : "Starting weapon");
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
    g = row("Skates");
    for (const k in SKATES) {
      const has = s.skates.includes(k);
      if (!shop && !has) continue;
      const q = SKATES[k];
      g.append(
        this.card({
          key: "skates:" + k,
          name: q.name,
          sub: q.text,
          icon: icons.TURBO,
          hue: HUE[k],
          action: has
            ? wear("skates", k, q.name)
            : buy(q.price, "Buy", () => {
                if (S.buySkates(s, k))
                  (S.wear(s, this.id, "skates", k),
                    this.commit(q.name + " bought and equipped"));
              }),
          worn: a.skates === k,
        }),
      );
    }
    for (const kind in KINDS) {
      g = row(KINDS[kind]);
      for (const k in COSMETICS[kind]) {
        const q = COSMETICS[kind][k],
          key = kind + ":" + k,
          has = s.cosmetics.includes(key);
        if (!shop && !has) continue;
        g.append(
          this.card({
            key,
            name: q.name,
            sub: q.skill && !has ? "Unlocked in the skill tree" : ONE[kind],
            art: kind === "trail" ? strip(q.colors) : SWATCH[key],
            look: { [kind]: k },
            action: has
              ? wear(kind, k, q.name)
              : q.skill
                ? { short: "Skill tree", label: "Skill tree only", off: " " }
                : buy(q.price, "Buy", () => {
                    if (S.buyCosmetic(s, kind, k))
                      (S.wear(s, this.id, kind, k),
                        this.commit(q.name + " bought and equipped"));
                  }),
            worn: a[kind] === k,
          }),
        );
      }
    }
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
              : this.tab === "shop"
                ? "Earn volts by playing matches"
                : "Choose what you bring to a match"),
        ),
      );
      return;
    }
    text.append(el("b", "", this.note || c.name), el("span", "", c.text));
    if (!c.action) return;
    const b = el("button", "go", c.action.label);
    b.disabled = !!c.action.off;
    b.onclick = c.action.run;
    if (c.action.off.trim()) text.append(el("em", "", c.action.off));
    foot.append(b);
  }
}
