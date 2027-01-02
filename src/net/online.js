// The line from the page to the game server in server/. It looks like the one
// between two browsers (rtc.js), so the room does not know the difference.
import { QUICK } from "../core/config.js";
import { PROTOCOL, parse } from "./room.js";
const base = () =>
  QUICK.address || (/^https?:$/.test(location.protocol) ? location.origin : "");
// Is there a server behind this page? What it says, or null. With a `pass` it
// also says whether that seat is still kept.
export async function ask(pass) {
  if (!base()) return null;
  try {
    const r = await fetch(base() + "/online", {
        method: "POST",
        body: JSON.stringify(pass || {}),
        signal: AbortSignal.timeout(3000),
      }),
      o = await r.json();
    return o.v === PROTOCOL ? o : null;
  } catch {
    return null;
  }
}
// Into any room, or with a `pass` back to one's own seat. An error with `.final`
// is the server's answer, others are worth another try.
// `first`: what to say instead, for a room that is known or for the town.
export function connect(pass, size = 0, first = null) {
  return new Promise((done, fail) => {
    const ws = new WebSocket(base().replace(/^http/, "ws") + "/online"),
      link = {
        onmessage() {},
        onfast() {},
        onclose() {},
        send: (m) => ws.readyState === 1 && ws.send(m),
        fast: (m) =>
          ws.readyState === 1 && ws.bufferedAmount < 60000 && ws.send(m),
        close: () => ws.close(),
      },
      give = (why, final = false) => {
        clearTimeout(t);
        ws.onclose = null;
        ws.close();
        fail(Object.assign(Error(why), { final }));
      },
      t = setTimeout(() => give("The server does not answer"), 6000);
    ws.binaryType = "arraybuffer";
    ws.onclose = () => give("The server cannot be reached");
    ws.onopen = () =>
      ws.send(
        JSON.stringify({
          t: pass ? "back" : "find",
          v: PROTOCOL,
          room: pass?.room,
          size,
          ...first,
        }),
      );
    ws.onmessage = (e) => {
      const m = typeof e.data === "string" ? parse(e.data) : {};
      if (m.t === "no") return give(String(m.why || "Not now"), true);
      if (m.t !== "door") return;
      clearTimeout(t);
      ws.onclose = () => link.onclose();
      ws.onmessage = ({ data }) => {
        if (typeof data === "string") return link.onmessage(data);
        const sure = new Uint8Array(data, 0, 1)[0],
          bytes = new Uint8Array(data.slice(1));
        sure ? link.onmessage(bytes) : link.onfast(bytes);
      };
      done(link);
    };
  });
}
