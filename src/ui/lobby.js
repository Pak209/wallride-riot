// The room before an online match. Draws what the room says and passes clicks
// on; the rules are in src/net/room.js.
import { MAPS } from "../core/world.js";
import { COSMETICS } from "../progress/catalog.js";
import { WINNABLE } from "../progress/moves.js";
import { dropdown, openDropdown } from "./dropdown.js";
import { hex } from "../effects/loot.js";
const el = (tag, cls = "", text = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== "") e.textContent = text;
  return e;
};
// How many a side, and what that is called.
const KINDS = [
  [0, "Free for all"],
  [2, "2 against 2"],
  [3, "3 against 3"],
];
const LEVELS = { easy: "Easy", normal: "Normal", hard: "Hard" };

export class Lobby {
  // `host` gives names, colors, faces, room() and the actions used below.
  constructor(root, host) {
    this.root = root;
    this.host = host;
    this.view = "door"; // door, join, room, search or offer
    this.server = null; // what the game server says, if there is one
    this.note = "";
    this.invites = new Map(); // seat: { code, accept, cancel }
  }
  open() {
    this.view = this.host.room() ? "room" : "door";
    this.note = "";
    this.draw();
    if (this.view === "door")
      this.host.ask().then((o) => {
        if (!o === !this.server) return;
        this.server = o;
        if (this.view === "door" && !this.root.hidden) this.draw();
      });
  }
  // On the way to a quick match.
  search(what) {
    this.view = "search";
    this.what = what;
    this.say("");
  }
  stuck(why) {
    this.view = "door";
    this.say(why);
  }
  offer(run) {
    this.view = "offer";
    this.run = run;
    this.say("");
  }
  // Seconds until the quick match. Only the words change: a drawn page would
  // take the button from under a finger.
  count(left) {
    this.left = left;
    const at = this.root.querySelector(".count");
    if (at) at.textContent = this.waiting();
  }
  waiting() {
    const room = this.host.room(),
      n = room?.lobby?.seats.filter(Boolean).length || 0;
    return this.left != null
      ? "The match starts in " + this.left
      : n > 1
        ? "Waiting for the others to come back"
        : "Looking for players. Nobody else is here yet";
  }
  button(label, run, cls = "", off = false) {
    const b = el("button", cls, label);
    b.disabled = off;
    b.onclick = run;
    return b;
  }
  say(note) {
    this.note = note;
    this.draw();
  }
  // Typing must survive a redraw caused by someone else.
  draw() {
    const at = document.activeElement,
      // The dropdown that has the keyboard, and the one whose list is open.
      drop = at?.matches(".drop") && at.nextElementSibling.dataset.set,
      listed = openDropdown(),
      scroll = this.root.querySelector(".body")?.scrollTop || 0,
      keep = {};
    for (const i of this.root.querySelectorAll("[data-keep]"))
      keep[i.dataset.keep] = i.value;
    const head = el("header");
    head.append(
      el(
        "b",
        "title",
        this.view === "room"
          ? this.host.room()?.lobby?.quick
            ? "Quick match"
            : "Your room"
          : this.view === "offer"
            ? "Your match is still on"
            : this.view === "search"
              ? "Quick match"
              : this.server
                ? "Play online"
                : "Play with friends",
      ),
      this.button(this.view === "room" ? "Leave room" : "Back", () => {
        // A search is given up; the door is still there.
        if (this.view === "search") {
          this.host.stop();
          return this.stuck("");
        }
        this.forget();
        this.host.leave();
      }),
    );
    const body = el("div", "body");
    this.drops = {};
    (this[this.view + "_"] || this[this.view]).call(this, body);
    const foot = el("footer");
    foot.setAttribute("role", "status");
    foot.append(el("span", "", this.note));
    if (this.view === "room") this.actions(foot);
    this.root.replaceChildren(head, body, foot);
    body.scrollTop = scroll;
    for (const i of this.root.querySelectorAll("[data-keep]")) {
      if (keep[i.dataset.keep] !== undefined) i.value = keep[i.dataset.keep];
      if (at && at.dataset?.keep === i.dataset.keep) i.focus();
    }
    const again = drop && this.drops[drop];
    if (again)
      listed?.key === drop
        ? again.open(listed.at)
        : again.button.focus({ preventScroll: true });
  }
  forget() {
    for (const q of this.invites.values()) q.cancel?.();
    this.invites.clear();
    this.reply?.cancel?.();
    this.reply = null;
  }
  name() {
    const box = el("label", "field"),
      i = el("input");
    i.maxLength = 14;
    i.value = this.host.name;
    i.setAttribute("aria-label", "Your name");
    i.onchange = () => (this.host.name = i.value);
    box.append(el("span", "", "Your name"), i);
    return box;
  }
  search_(body) {
    body.append(el("p", "count", this.what));
  }
  offer_(body) {
    body.append(
      el("p", "", "You dropped out. A bot plays for you until you are back."),
      this.button("Rejoin the match", this.run, "go"),
      this.button("Give it up", () => this.host.leave()),
    );
  }
  door(body) {
    if (this.server) {
      const q = el("section", "quick");
      q.append(
        el("h3", "", "Quick match"),
        el(
          "p",
          "",
          "Against whoever is looking now; bots fill open places. Everybody has the same strength and brings the moves they have won.",
        ),
      );
      for (const [size, name] of KINDS)
        q.append(this.button(name, () => this.host.quick(size), "go"));
      const r = this.host.rating;
      q.append(
        el(
          "p",
          "rating",
          r.played
            ? "Your rating against people: " +
                r.at +
                "　 /　 " +
                r.won +
                " of " +
                r.played +
                " won"
            : "Your rating starts at " +
                r.at +
                " with your first match against people",
        ),
      );
      body.append(q);
    }
    if (!this.host.supported) {
      body.append(el("p", "", "This browser cannot connect to other players."));
      return;
    }
    const two = el("div", "two"),
      a = el("section"),
      b = el("section");
    a.append(
      el("h3", "", "Host a room"),
      el(
        "p",
        "",
        "The match runs on your device. Invite up to three friends with a code, or five for teams.",
      ),
      this.button(
        "Host a room",
        () => {
          this.host.open();
          this.view = "room";
          this.say("Pick invite on an open place to bring a friend in");
        },
        "go",
      ),
    );
    b.append(
      el("h3", "", "Join a friend"),
      el("p", "", "Ask the host for an invite code and paste it."),
      this.button(
        "Join a friend",
        () => {
          this.view = "join";
          this.say("");
        },
        "go",
      ),
    );
    two.append(a, b);
    body.append(this.name(), two, this.warning());
  }
  warning() {
    return el(
      "p",
      "warn",
      "You connect straight to each other, so codes contain your internet address. Only swap them with people you trust.",
    );
  }
  area(keep, label, value) {
    const box = el("label", "area"),
      t = el("textarea");
    t.rows = 3;
    t.spellcheck = false;
    if (value !== undefined) {
      t.value = value;
      t.readOnly = true;
      t.onfocus = () => t.select();
    } else t.dataset.keep = keep;
    box.append(el("span", "", label), t);
    return [box, t];
  }
  copy(text, t) {
    return this.button("Copy code", async (e) => {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        t.focus();
        t.select();
        t.setSelectionRange(0, text.length); // iPhones want it said twice
        document.execCommand?.("copy"); // pages opened from disk
      }
      e.target.textContent = "Copied";
    });
  }
  join(body) {
    if (this.reply) {
      const [box, t] = this.area(
        "",
        "Send this reply to the host",
        this.reply.code,
      );
      t.dataset.code = "reply";
      body.append(
        box,
        this.copy(this.reply.code, t),
        el("p", "", "You join as soon as the host pastes it. Keep this open."),
      );
      return;
    }
    const [box, t] = this.area("invite", "Paste the invite from the host");
    body.append(
      box,
      this.button(
        this.busy ? "Making a reply" : "Make a reply",
        async () => {
          if (this.busy) return;
          this.busy = true;
          const code = t.value;
          this.say("One moment");
          try {
            this.reply = await this.host.join(code, (why) => {
              this.reply = null;
              this.say(why);
            });
            this.busy = false;
            this.say("Your reply is ready");
          } catch (e) {
            this.busy = false;
            this.say(e.message);
          }
        },
        "go",
        this.busy,
      ),
      this.warning(),
    );
  }
  entered(server = false) {
    this.reply = null;
    this.left = null;
    this.view = "room";
    this.say(server ? "" : "You are in. The host starts the match");
  }
  // A seat's friend arrived, so its invite is used up.
  arrived(key, name) {
    this.invites.delete(key);
    this.say(name + " joined");
  }
  room(body) {
    const room = this.host.room();
    if (!room || !room.lobby) return;
    const { seats, map, level, even, bots, playing, quick, size, need } =
        room.lobby,
      mine = room.seat,
      list = el("div", "seats" + (size ? " teams" : "")),
      half = (i) => (i < size ? 0 : 1);
    if (size) {
      list.style.setProperty("--n", seats.length);
      for (const k of [0, 1])
        list.append(
          el(
            "h3",
            k === half(mine) ? "ours" : "theirs",
            k === half(mine) ? "Your side" : "Other side",
          ),
        );
    }
    seats.forEach((s, seat) => {
      // In a team match an open place has no face yet.
      const id = size ? (s ? s.body : null) : seat;
      const c = el(
        "section",
        "seat" + (seat === mine ? " me" : "") + (s ? " taken" : ""),
      );
      const pic = id == null ? el("div", "open") : el("img");
      if (id != null) {
        c.style.setProperty("--c", hex(this.host.colors[id]));
        pic.src = this.host.faces[id];
        pic.alt = "";
      }
      const title = s && COSMETICS.title[s.title];
      c.append(
        pic,
        el("b", "", s ? s.name : quick ? "Open" : bots ? "Bot" : "Empty"),
        el("span", "", id == null ? "Any skater" : this.host.names[id]),
        el(
          "span",
          "small",
          s
            ? "Level " +
                s.level +
                (quick ? " · Rating " + (s.rating | 0) : "") +
                " · " +
                (s.moves | 0) +
                " of " +
                WINNABLE.length +
                " moves" +
                (title ? " · " + title.name : "")
            : quick
              ? "A bot if nobody comes"
              : "Open place",
        ),
      );
      if (!s && !playing) {
        const acts = el("div");
        acts.append(
          this.button(size ? "Sit here" : "Play as", () => room.pick(seat)),
        );
        c.append(acts);
      } else if (size && seat === mine && !playing) {
        // The next skater that nobody on this side has.
        const had = (b) =>
            seats.some((q, i) => q?.body === b && half(i) === half(mine)),
          next = [1, 2, 3].map((k) => (id + k) % 4).find((b) => !had(b)),
          acts = el("div");
        acts.append(
          this.button(
            "Change skater",
            () => room.pick(seat, next),
            "",
            next === undefined,
          ),
        );
        c.append(acts);
      }
      list.append(c);
    });
    body.append(list);
    const free = seats.some((s) => !s);
    if (room.hosting) {
      const set = el("div", "set"),
        choose = (label, value, options, key) => {
          const l = el("label", "field"),
            s = el("select");
          for (const [v, n] of options) s.add(new Option(n, v));
          const notes = new Map(options.map(([v, , note]) => [v, note]));
          s.value = value;
          s.disabled = playing;
          s.onchange = () => room.set({ [key]: s.value });
          s.dataset.set = key;
          l.append(el("span", "", label), s);
          this.drops[key] = dropdown(s, {
            label,
            about: (o) => ({ note: notes.get(o.value) }),
          });
          set.append(l);
        },
        tick = (label, on, key) => {
          const l = el("label", "tick"),
            i = el("input");
          i.type = "checkbox";
          i.checked = on;
          i.disabled = playing;
          i.dataset.set = key;
          i.onchange = () => room.set({ [key]: i.checked });
          l.append(i, el("span", "", label));
          set.append(l);
        };
      choose(
        "Arena",
        map,
        MAPS.map((m) => [m.id, m.name, m.text]),
        "map",
      );
      choose("Match", size, KINDS, "size");
      if (size)
        choose(
          "Rounds",
          need,
          [
            [1, "One round"],
            [2, "First to two"],
          ],
          "need",
        );
      choose("Bots", level, Object.entries(LEVELS), "level");
      if (!size) tick("Bots fill open places", bots, "bots");
      tick("Even match: no skills or upgrades", even, "even");
      body.append(set);
      for (const [key, q] of this.invites) this.invited(body, key, q);
      if (free && !playing && !this.invites.size)
        body.append(
          this.button("Invite a friend", () => this.invite(), "go invite"),
        );
    } else {
      const m = MAPS.find((q) => q.id === map);
      if (quick) body.append(el("p", "count", playing ? "" : this.waiting()));
      body.append(
        el(
          "p",
          "rules",
          [
            m ? m.name : "",
            KINDS.find((k) => k[0] === size)?.[1] || "",
            size && need > 1 ? "First to two rounds" : "",
            bots || size ? LEVELS[level] + " bots fill open places" : "No bots",
            even ? "Even match" : "Skills and upgrades count",
          ]
            .filter(Boolean)
            .join(" · "),
        ),
      );
    }
  }
  async invite() {
    const key = Symbol(),
      q = { code: "" };
    this.invites.set(key, q);
    this.say("Making an invite");
    try {
      Object.assign(
        q,
        await this.host.invite(
          (name) => this.arrived(key, name),
          (why) => {
            this.invites.delete(key);
            this.say(why);
          },
        ),
      );
      this.say("Send the invite, then paste your friend's reply");
    } catch (e) {
      this.invites.delete(key);
      this.say(e.message);
    }
  }
  invited(body, key, q) {
    if (!q.code) return;
    const box = el("div", "two invited"),
      a = el("section"),
      b = el("section"),
      [out, t] = this.area("", "1. Send this invite to your friend", q.code),
      [back, r] = this.area("reply", "2. Paste the reply they send back");
    t.dataset.code = "invite";
    a.append(out, this.copy(q.code, t));
    b.append(
      back,
      this.button(
        "Connect",
        async () => {
          try {
            await q.accept(r.value);
            this.say("Connecting");
          } catch (e) {
            this.say(e.message);
          }
        },
        "go",
      ),
      this.button("Cancel", () => {
        q.cancel();
        this.invites.delete(key);
        this.say("");
      }),
    );
    box.append(a, b);
    body.append(box);
  }
  actions(foot) {
    const room = this.host.room();
    if (!room) return;
    const lobby = room.lobby;
    if (lobby?.quick && !lobby.playing)
      if (lobby.seats.filter(Boolean).length < 2)
        foot.append(
          this.button("Play bots now", () => room.ask("bots"), "go start"),
        );
    if (room.hosting)
      foot.append(
        this.button(
          room.playing ? "Match running" : "Start match",
          () => {
            this.note = "";
            this.host.start();
          },
          "go start",
          room.playing,
        ),
      );
  }
}
