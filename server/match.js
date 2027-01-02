// One room and its matches, in a thread of its own: the arena belongs to the
// whole program, so two arenas need two of them, and a slow match slows nobody
// else. Talks to rooms.js only: `id` is a player's line.
import { parentPort, workerData } from "node:worker_threads";
import { randomBytes } from "node:crypto";
import { Sim } from "../src/core/sim.js";
import { useMap } from "../src/core/world.js";
import { scriptOf } from "../src/story/team.js";
import { Room } from "../src/net/public.js";
const STEP = 1 / 60,
  sim = new Sim(Math.random),
  lines = new Map();
let took = 0; // players that rooms.js has sent here
const post = (m) => parentPort.postMessage(m);
const room = new Room(
  sim,
  workerData.room,
  {
    lobby() {},
    event() {},
    changed: state,
    start(plan) {
      useMap(plan.map);
      sim.start(
        plan.team.map((t) => ({ id: t.id, build: t.build })),
        false,
        false,
        scriptOf(plan),
      );
      sim.team.forEach((a, i) => (a.bot = plan.team[i].bot));
    },
    busy(q, m) {
      const id = q.link.id;
      lines.delete(id);
      post({ t: "busy", id, text: JSON.stringify(m) });
    },
  },
  () => randomBytes(16).toString("hex"),
  workerData.size,
);
function state() {
  post({
    t: "state",
    took,
    people: room.people,
    playing: room.playing,
    away: room.peers.filter((q) => q.gone).map((q) => q.key),
  });
}
function link(id) {
  return {
    id,
    send: (m) =>
      post(typeof m === "string" ? { id, text: m } : { id, bytes: m, sure: 1 }),
    fast: (m) => post({ id, bytes: m }),
    close() {
      lines.delete(id);
      post({ t: "close", id });
    },
  };
}
parentPort.on("message", (m) => {
  if (m.t === "add") {
    const l = link(m.id);
    lines.set(m.id, l);
    room.add(l);
    took++;
    return;
  }
  const l = lines.get(m.id);
  if (!l) return;
  if (m.t === "gone") {
    lines.delete(m.id);
    l.onclose?.();
  } else
    try {
      if (m.text !== undefined) l.onmessage(m.text);
      else l.onfast(m.bytes);
    } catch (e) {
      // What one player sends must not end it for the others.
      console.error("Room", room.id, e.message);
      l.close();
      l.onclose?.();
    }
  tell();
});
// A hello that is refused changes no lobby, and still has to be counted.
let told = -1;
function tell() {
  if (told !== took) ((told = took), state());
}
let last = performance.now(),
  due = 0;
setInterval(() => {
  const now = performance.now();
  due = Math.min(due + (now - last) / 1000, 0.25);
  last = now;
  for (; due >= STEP; due -= STEP) room.tick(STEP);
}, 8);
