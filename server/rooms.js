// Quick matches: finds a room for whoever asks, and brings back those who
// dropped out. `online(server)` adds it to an HTTP server; the page itself is
// handed out by whoever made that (tools/phone.cjs). The matches run in
// match.js. Nothing is kept: no names, no addresses, no saves.
import { Worker } from "node:worker_threads";
import { randomBytes } from "node:crypto";
import { accept } from "./ws.js";
import { makeTown } from "./town.js";
import { OTHERS } from "../src/core/config.js";
import { PROTOCOL, parse } from "../src/net/room.js";
import { places, sizeOf } from "../src/net/seats.js";
const LIMITS = {
  rooms: 6, // each is a thread
  lines: 32,
  each: 8, // lines from one address: a household
  rate: 240, // messages a second from one line; a game sends 60
  hello: 10, // seconds to say what one wants
};
export function online(server, { limits = {}, log = NOTHING } = {}) {
  const most = { ...LIMITS, ...limits },
    rooms = new Map(),
    lines = new Map();
  let count = 0;
  const post = (room, m) => room.worker.postMessage(m);
  // How many are in a room or on their way there.
  const load = (r) => r.people + r.sent - r.took;
  function make(size, closed = false) {
    if (rooms.size >= most.rooms) return null;
    const id = randomBytes(6).toString("hex"),
      worker = new Worker(new URL("./match.js", import.meta.url), {
        workerData: { room: id, size },
      }),
      r = {
        id,
        size,
        closed,
        worker,
        people: 0,
        sent: 0,
        took: 0,
        playing: false,
        away: [],
      };
    worker.on("message", (m) => fromRoom(r, m));
    worker.on("error", (e) => log("Room failed: " + e.message));
    worker.on("exit", () => {
      rooms.delete(id);
      for (const l of lines.values()) if (l.room === r) l.ws.close();
    });
    rooms.set(id, r);
    // For two who have agreed, and then did not come.
    if (closed) r.idle = setTimeout(() => drop(r), most.hello * 2000);
    return r;
  }
  function drop(r) {
    if (!load(r)) (rooms.delete(r.id), r.worker.terminate());
  }
  const town = makeTown({ arena: () => make(1, true)?.id ?? null }),
    beat = setInterval(town.send, 1000 / OTHERS.rate);
  beat.unref();
  function put(l, r) {
    l.room = r;
    r.sent++;
    clearTimeout(r.idle);
    post(r, { t: "add", id: l.id });
  }
  const no = (l, why) => {
    l.ws.send(JSON.stringify({ t: "no", why }));
    l.ws.close();
  };
  // The fullest room that has not begun.
  function find(l) {
    const r =
      [...rooms.values()]
        .filter(
          (r) =>
            !r.closed &&
            !r.playing &&
            r.size === l.size &&
            load(r) < places(l.size),
        )
        .sort((a, b) => load(b) - load(a))[0] || make(l.size);
    if (!r) return no(l, "All rooms are full. Try again in a minute");
    put(l, r);
    return true;
  }
  function fromRoom(r, m) {
    if (m.t === "state") {
      r.people = m.people;
      r.took = m.took;
      r.playing = m.playing;
      r.away = m.away;
      clearTimeout(r.idle);
      // Nobody in it and nobody on the way.
      if (!load(r)) r.idle = setTimeout(() => drop(r), 3000);
      return;
    }
    const l = lines.get(m.id);
    if (!l || l.room !== r) return;
    if (m.t === "close") return l.ws.close();
    if (m.t === "busy") {
      // It began, or filled up, while they were on the way.
      if (find(l)) post(l.room, { id: l.id, text: m.text });
    } else if (m.text !== undefined) l.ws.send(m.text);
    else if (m.sure || !l.ws.full) {
      // The first byte says whether it may not get lost.
      const out = Buffer.allocUnsafe(m.bytes.length + 1);
      out[0] = m.sure ? 1 : 0;
      out.set(m.bytes, 1);
      l.ws.send(out);
    }
  }
  function hear(l, m) {
    const now = Date.now();
    if (now - l.since > 1000) ((l.since = now), (l.n = 0));
    if (++l.n > most.rate) return l.ws.close();
    if (l.square) return town.hear(l, m);
    if (l.room)
      return post(
        l.room,
        typeof m === "string" ? { id: l.id, text: m } : { id: l.id, bytes: m },
      );
    const q = typeof m === "string" ? parse(m) : {};
    if (q.v !== PROTOCOL)
      return no(l, "The server has another version. Load the page again");
    if (q.t === "back") {
      const r = rooms.get(String(q.room));
      if (!r) return no(l, "That match is over");
      put(l, r);
    } else if (q.t === "town") {
      clearTimeout(l.wait);
      l.ws.send('{"t":"door"}'); // first: who is there comes right after
      return town.enter(l, q);
    } else if (q.t === "meet") {
      const r = rooms.get(String(q.room));
      if (!r?.closed || r.playing || load(r) >= places(r.size))
        return no(l, "That arena is taken");
      l.size = r.size;
      put(l, r);
    } else if (q.t !== "find") return l.ws.close();
    else {
      l.size = sizeOf(q.size);
      if (!find(l)) return;
    }
    clearTimeout(l.wait);
    l.ws.send('{"t":"door"}');
  }
  server.on("upgrade", (req, socket) => {
    socket.on("error", NOTHING);
    const ip = req.socket.remoteAddress,
      from = req.headers.origin;
    let host = "";
    try {
      host = new URL(from).host;
    } catch {}
    const refuse = (code) => socket.end("HTTP/1.1 " + code + "\r\n\r\n");
    if (req.url !== "/online") return refuse("404 Not Found");
    // No other web page. Programs send no origin, and could claim any.
    if (from !== undefined && host !== req.headers.host)
      return refuse("403 Forbidden");
    const same = [...lines.values()].filter((l) => l.ip === ip).length;
    if (lines.size >= most.lines || same >= most.each)
      return refuse("503 Service Unavailable");
    const l = { id: ++count, ip, size: 0, room: null, since: 0, n: 0 };
    l.ws = accept(req, socket, {
      message: (m) => hear(l, m),
      close() {
        clearTimeout(l.wait);
        lines.delete(l.id);
        town.leave(l);
        if (l.room) post(l.room, { t: "gone", id: l.id });
      },
    });
    if (!l.ws) return;
    lines.set(l.id, l);
    l.wait = setTimeout(() => l.ws.close(), most.hello * 1000);
  });
  // A line that answers nothing is dead, though nobody has said so.
  const pulse = setInterval(() => {
    for (const l of lines.values()) {
      if (!l.ws.alive) l.ws.close();
      else ((l.ws.alive = false), l.ws.ping());
    }
  }, 10000);
  pulse.unref();
  return {
    rooms,
    lines,
    // For the page: is there a server, and is a seat still kept?
    about: ({ room, key } = {}) => ({
      v: PROTOCOL,
      waiting: [...rooms.values()].reduce(
        (n, r) => n + (r.playing ? 0 : r.people),
        0,
      ),
      here: town.count,
      seat: !!rooms.get(String(room))?.away.includes(key),
    }),
    async close() {
      clearInterval(pulse);
      clearInterval(beat);
      for (const l of [...lines.values()]) l.ws.close();
      await Promise.all([...rooms.values()].map((r) => r.worker.terminate()));
    },
  };
}
function NOTHING() {}
