// The shared town: hands everybody's pictures round and passes greetings and
// challenges on. It runs no match and keeps nothing once somebody has left. What a
// picture shows is not its business; how big it is and how often it comes is.
import { SQUARE, OTHERS } from "../src/core/config.js";
import { cleanLook } from "../src/progress/save.js";
import { cleanName } from "../src/net/names.js";
import { parse } from "../src/net/room.js";
import { GREETS } from "../src/net/square.js";
import { HEAD } from "../src/net/pictures.js";
const LARGE = 1600, // bytes of a picture
  EDGE = 420; // metres: nobody is further out than that
const whole = (v, lo, hi) =>
  Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : lo;

// `arena()` makes a room for two and returns its id, or null.
export function makeTown({ arena, log = () => {}, now = () => Date.now() }) {
  const squares = new Set();
  const tell = (q, m) => q.l.ws.send(JSON.stringify(m));
  const all = (s, m, but) => {
    for (const q of s.people.values()) if (q !== but) tell(q, m);
  };
  function enter(l, m) {
    let s = [...squares]
      .filter((s) => s.people.size < SQUARE.most)
      .sort((a, b) => b.people.size - a.people.size)[0];
    if (!s) squares.add((s = { people: new Map(), n: 0 }));
    let n = 1;
    while (s.people.has(n)) n++;
    const q = {
      l,
      s,
      who: {
        n,
        name: cleanName(m.name),
        body: whole(m.body, 0, 3),
        look: cleanLook(m.look),
        level: whole(m.level, 1, 99),
        rating: whole(m.rating, 0, 4000),
      },
      pic: null,
      fresh: false,
      at: now(),
      x: 0,
      z: 0,
      said: 0,
      asked: 0,
      dares: new Map(), // whom they have asked, and when
    };
    tell(q, { t: "all", all: [...s.people.values()].map((o) => o.who) });
    all(s, { t: "in", who: q.who });
    s.people.set(n, q);
    l.square = q;
  }
  function leave(l) {
    const q = l.square;
    if (!q) return;
    l.square = null;
    q.s.people.delete(q.who.n);
    all(q.s, { t: "out", n: q.who.n });
    if (!q.s.people.size) squares.delete(q.s);
  }
  function hear(l, m) {
    const q = l.square,
      t = now();
    if (typeof m !== "string") {
      if (m.length < HEAD || m.length > LARGE) return l.ws.close();
      const x = m.readFloatBE(4),
        z = m.readFloatBE(8);
      if (!(Math.abs(x) < EDGE && Math.abs(z) < EDGE)) return;
      Object.assign(q, { pic: m, fresh: true, at: t, x, z });
      return;
    }
    m = parse(m);
    const o = q.s.people.get(m.to),
      n = q.who.n;
    if (m.t === "say" && GREETS[m.k] && t - q.said > SQUARE.say * 1000) {
      q.said = t;
      all(q.s, { t: "said", n, k: m.k }, q);
    } else if (!o || o === q) return;
    else if (m.t === "report") {
      // For whoever runs the server: the name, and nothing about who it is.
      if (q.told?.has(o)) return;
      (q.told ||= new WeakSet()).add(o);
      log("Reported name: " + JSON.stringify(o.who.name));
    } else if (m.t === "dare" && t - q.asked > SQUARE.ask * 1000) {
      // Who has said no is not asked again and again.
      if (t - (o.no?.get(q) ?? -1e9) < SQUARE.peace * 1000)
        return tell(q, { t: "refused", n: m.to });
      q.asked = t;
      q.dares.set(o, t);
      tell(o, { t: "dare", n });
    } else if (m.t === "no" && o.dares.delete(q)) {
      (q.no ||= new WeakMap()).set(o, t);
      tell(o, { t: "refused", n });
    } else if (
      m.t === "yes" &&
      t - (o.dares.get(q) ?? -1e9) < SQUARE.dare * 1000
    ) {
      o.dares.delete(q);
      const room = arena();
      for (const w of [q, o])
        tell(
          w,
          room
            ? { t: "meet", room, size: 1 }
            : { t: "refused", n: w === q ? m.to : n },
        );
    }
  }
  // Those near by in every round, those far off in every fifth.
  let round = 0;
  function send() {
    round++;
    const t = now();
    for (const s of squares) {
      for (const q of [...s.people.values()])
        if (t - q.at > SQUARE.silent * 1000) q.l.ws.close();
      for (const q of s.people.values()) {
        if (q.l.ws.full) continue;
        const list = [...s.people.values()].filter(
          (o) =>
            o !== q &&
            o.pic &&
            o.fresh &&
            (Math.hypot(o.x - q.x, o.z - q.z) < OTHERS.gone ||
              (round + o.who.n) % 5 === 0),
        );
        if (!list.length) continue;
        const out = Buffer.allocUnsafe(
          1 + list.reduce((n, o) => n + 3 + o.pic.length, 0),
        );
        let at = 0;
        out[at++] = 0; // may get lost
        for (const o of list) {
          out[at] = o.who.n;
          out.writeUInt16BE(o.pic.length, at + 1);
          out.set(o.pic, at + 3);
          at += 3 + o.pic.length;
        }
        q.l.ws.send(out);
      }
      if (round % 5 === 0)
        for (const q of s.people.values()) q.fresh = t - q.at < 600;
    }
  }
  return {
    enter,
    leave,
    hear,
    send,
    get count() {
      return [...squares].reduce((n, s) => n + s.people.size, 0);
    },
  };
}
