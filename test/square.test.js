// The shared town: pictures of skaters, the server that hands them round, and two
// players in it over a real socket.
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { Sim } from "../src/core/sim.js";
import { useMap } from "../src/core/world.js";
import { SQUARE, OTHERS } from "../src/core/config.js";
import * as Save from "../src/progress/save.js";
import { PROTOCOL } from "../src/net/room.js";
import {
  take,
  show,
  blank,
  packPicture,
  readPicture,
  HEAD,
} from "../src/net/pictures.js";
import { Square, GREETS } from "../src/net/square.js";
import { makeTown } from "../server/town.js";
import { online } from "../server/rooms.js";
const DT = 1 / 60,
  rng = (seed) => () =>
    (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
// Skaters in a fight do everything there is to show.
function busy() {
  useMap("district");
  const sim = new Sim(rng(4));
  sim.start(
    [0, 1, 2, 3].map((id) => ({ id })),
    false,
    true,
  );
  return sim;
}

test("a picture arrives as it was taken, and is small", () => {
  const sim = busy();
  let size = 0,
    n = 0;
  for (let i = 0; i < 1800 && !sim.over; i++) {
    sim.tick(DT);
    sim.events.length = 0;
    if (i % 20) continue;
    for (const a of sim.team) {
      const p = take(a),
        b = packPicture(p, i * DT),
        q = readPicture(b);
      size += b.length;
      n++;
      p.nums.forEach((v, k) => assert.equal(q.nums[k] + 0, Math.fround(v) + 0));
      assert.deepEqual(q.bools, p.bools);
      for (const k of ["mode", "wallBox", "rail", "move"])
        assert.equal(q[k], p[k], k);
    }
  }
  assert.ok(size / n < 420, "bytes: " + size / n);
});
test("between two pictures one moves evenly, and a jump across town is no ride", () => {
  const a = blank(2),
    p = take(a),
    q = take(a),
    at = { ...a };
  Object.assign(at, { x: a.x + 1, yaw: Math.PI - 0.1 });
  a.yaw = -Math.PI + 0.1;
  const from = take(a),
    to = take(at),
    b = blank(2);
  show(b, from, to, 0.5);
  assert.ok(Math.abs(b.x - a.x - 0.5) < 1e-6);
  assert.ok(Math.abs(Math.abs(b.yaw) - Math.PI) < 0.01, "the short way round");
  const far = take(Object.assign({ ...a }, { x: a.x + 90 }));
  show(b, from, far, 0.9);
  assert.equal(b.x, a.x);
  assert.ok(p && q);
});
test("what is no picture is refused", () => {
  const good = packPicture(take(blank(1)), 1);
  assert.ok(readPicture(good));
  for (const bad of [
    good.slice(0, HEAD),
    new Uint8Array(3),
    new Uint8Array(good.length + 4),
    new Uint8Array(400).fill(255),
  ])
    if (bad.length !== good.length)
      assert.equal(
        readPicture(bad.length > 11 ? bad : new Uint8Array(12)),
        null,
      );
});
// Two or more players and the server's part, without a network.
function square(n = 2) {
  let clock = 1e6;
  const rooms = [],
    town = makeTown({
      arena: () => (rooms.push("room" + rooms.length), rooms.at(-1)),
      now: () => clock,
    }),
    players = Array.from({ length: n }, (_, i) => {
      const log = [],
        ends = { onmessage() {}, onfast() {}, onclose() {} },
        l = {
          ws: {
            full: false,
            send: (m) =>
              typeof m === "string"
                ? ends.onmessage(m)
                : ends.onfast(new Uint8Array(m.subarray(1))),
            close: () => (town.leave(l), ends.onclose()),
          },
        };
      Object.assign(ends, {
        send: (m) => town.hear(l, m),
        fast: (m) => l.square && town.hear(l, Buffer.from(m)),
        close: () => town.leave(l),
      });
      const on = Object.fromEntries(
          ["come", "gone", "said", "dare", "refused", "meet", "closed"].map(
            (k) => [k, (q, x) => log.push([k, q?.name ?? q, x])],
          ),
        ),
        g = new Square(ends, on),
        me = blank(i % 4);
      town.enter(l, { name: "P" + i, body: i % 4, look: {}, level: 3 });
      return { g, me, log, l };
    });
  const run = (s, each) => {
    for (let i = 0; i < s * 60; i++) {
      clock += 1000 / 60;
      each?.(i);
      for (const q of players) if (!q.g.dead) q.g.tick(DT, q.me);
      if (i % 6 === 0) town.send();
    }
  };
  return { town, players, run, rooms, wait: (s) => (clock += s * 1000) };
}
test("everybody sees everybody, a moment late and without jerks", () => {
  const { players, run, town } = square(3),
    [a, b, c] = players;
  assert.equal(town.count, 3);
  let worst = 0,
    was = null;
  run(4, (i) => {
    a.me.x += 10 * DT;
    const q = [...b.g.people.values()].find((q) => q.name === "P0");
    if (i > 30 && was !== null) worst = Math.max(worst, Math.abs(q.a.x - was));
    was = q.seen ? q.a.x : null;
  });
  const q = [...b.g.people.values()].find((q) => q.name === "P0");
  assert.ok(
    a.me.x - q.a.x > 0.5 && a.me.x - q.a.x < 5,
    "late: " + (a.me.x - q.a.x),
  );
  assert.ok(worst < 0.3, "a step of " + worst);
  assert.equal(b.g.here.length, 2);
  b.g.hide(q);
  assert.equal(b.g.here.length, 1);
  c.g.end();
  assert.equal(a.g.people.size, 1);
});
test("greetings and challenges", () => {
  const { players, run, rooms, wait } = square(3),
    [a, b, c] = players,
    of = (p, name) => [...p.g.people.values()].find((q) => q.name === name);
  run(0.2);
  a.g.tell("say", { k: 0 });
  a.g.tell("say", { k: 1 }); // too soon
  a.g.tell("say", { k: 99 });
  assert.deepEqual(
    b.log.filter((m) => m[0] === "said"),
    [["said", "P0", GREETS[0]]],
  );
  b.g.tell("yes", { to: of(b, "P0").n }); // nobody has asked
  assert.equal(rooms.length, 0);
  a.g.tell("dare", { to: of(a, "P1").n });
  assert.ok(b.log.some((m) => m[0] === "dare" && m[1] === "P0"));
  c.g.tell("yes", { to: of(c, "P0").n }); // nor him
  assert.equal(rooms.length, 0);
  b.g.tell("no", { to: of(b, "P0").n });
  assert.ok(a.log.some((m) => m[0] === "refused"));
  wait(SQUARE.ask + 1);
  a.g.tell("dare", { to: of(a, "P1").n });
  assert.equal(b.log.filter((m) => m[0] === "dare").length, 1, "left in peace");
  wait(SQUARE.ask + 1);
  a.g.tell("dare", { to: of(a, "P2").n });
  c.g.tell("yes", { to: of(c, "P0").n });
  for (const p of [a, c])
    assert.ok(p.log.some((m) => m[0] === "meet" && m[1] === "room0"));
  assert.ok(!b.log.some((m) => m[0] === "meet"));
});
test("a town is full at some point, and nonsense ends the line", () => {
  const { players, town } = square(SQUARE.most + 1);
  assert.equal(town.count, SQUARE.most + 1);
  assert.equal(players.at(-1).g.people.size, 0, "a town of their own");
  const q = players[0];
  q.l.square && town.hear(q.l, Buffer.alloc(5000));
  assert.ok(q.g.dead);
});
test("two meet in town over the network and go to an arena", async () => {
  const server = http.createServer((_, res) => res.end()),
    o = online(server, { log() {} });
  await new Promise((go) => server.listen(0, "127.0.0.1", go));
  const at = `ws://127.0.0.1:${server.address().port}/online`,
    until = async (f, what) => {
      for (let i = 0; i < 400; i++) {
        if (f()) return;
        await new Promise((go) => setTimeout(go, 10));
      }
      assert.fail("never: " + what);
    };
  try {
    const open = async (hello) => {
      const ws = new WebSocket(at),
        got = [];
      ws.binaryType = "arraybuffer";
      await new Promise((go) => (ws.onopen = go));
      ws.onmessage = ({ data }) =>
        got.push(typeof data === "string" ? JSON.parse(data) : data);
      ws.send(JSON.stringify({ v: PROTOCOL, ...hello }));
      return { ws, got, say: (m) => ws.send(JSON.stringify(m)) };
    };
    const a = await open({ t: "town", name: "Ana", body: 0, look: {} });
    await until(() => a.got.some((m) => m.t === "all"), "in town");
    const b = await open({ t: "town", name: "Zed<b>", body: 1, look: {} });
    await until(() => a.got.some((m) => m.who?.name === "Zedb"), "Zed comes");
    assert.equal(o.about().here, 2);
    b.ws.send(packPicture(take(blank(1)), 1));
    await until(() => a.got.some((m) => m instanceof ArrayBuffer), "a picture");
    a.say({ t: "dare", to: 2 });
    await until(() => b.got.some((m) => m.t === "dare"), "asked");
    b.say({ t: "yes", to: 1 });
    await until(() => a.got.some((m) => m.t === "meet"), "agreed");
    const { room } = a.got.find((m) => m.t === "meet");
    assert.equal(b.got.find((m) => m.t === "meet").room, room);
    const hello = (name) => ({
      t: "hello",
      v: PROTOCOL,
      name,
      save: Save.newSave(),
      seat: 0,
    });
    const two = [];
    for (const name of ["Ana", "Zed"]) {
      const q = await open({ t: "meet", room });
      await until(() => q.got.some((m) => m.t === "door"), "the door");
      q.say(hello(name));
      two.push(q);
    }
    await until(
      () => two.every((q) => q.got.some((m) => m.t === "count" && m.left)),
      "the match is about to start",
    );
    const lobby = two[0].got.filter((m) => m.t === "lobby").at(-1).lobby;
    assert.equal(lobby.size, 1);
    assert.equal(lobby.seats.length, 2);
    const late = await open({ t: "meet", room });
    await until(() => late.got.some((m) => m.t === "no"), "taken");
    for (const q of [a, b, late, ...two]) q.ws.close();
  } finally {
    await o.close();
    server.close();
  }
  assert.ok(OTHERS.rate);
});
