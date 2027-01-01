// Quick matches: the room that no player hosts, in memory, and then the server
// itself over a real socket.
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { Sim } from "../src/core/sim.js";
import { useMap } from "../src/core/world.js";
import { NET, QUICK } from "../src/core/config.js";
import { botIntent } from "../src/ai/ai.js";
import * as Save from "../src/progress/save.js";
import { Guest, PROTOCOL, pair } from "../src/net/room.js";
import { Room } from "../src/net/public.js";
import { online } from "../server/rooms.js";
const DT = 1 / 60,
  rng = (seed) => () =>
    (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const begin = (sim, plan, you) => {
  useMap(plan.map);
  sim.start(
    plan.team.map((t) => ({ id: t.id, build: t.build })),
    false,
  );
  sim.team.forEach((a, i) => (a.bot = plan.team[i].bot));
  sim.player = sim.team[you];
};
function world() {
  const sim = new Sim(rng(3)),
    late = [],
    players = [];
  let keys = 0;
  const room = new Room(
    sim,
    "r",
    {
      lobby() {},
      event() {},
      start: (p) => begin(sim, p, 0),
      busy: (q) => late.push(q),
    },
    () => "key" + ++keys,
  );
  const come = (name, seat, key) => {
    const wire = pair({ delay: 0.03 }),
      mine = new Sim(rng(9)),
      q = { name, wire, sim: mine, closed: null, live: false, count: null };
    room.add(wire.a);
    q.g = new Guest(
      mine,
      Save.newSave(),
      name,
      {
        lobby() {},
        event() {},
        pass: (m) => (q.key = m.key),
        count: (n) => (q.count = n),
        left: (who, back) => (q.news = who + (back ? " back" : " out")),
        start: (p, you, live) => ((q.live = !!live), begin(mine, p, you)),
        closed: (why, lost) => (q.closed = { why, lost }),
      },
      wire.b,
      seat,
      key,
    );
    players.push(q);
    return q;
  };
  const run = (seconds, until) => {
    for (let i = 0; i < seconds * 60; i++) {
      for (const q of players) if (!q.cut) q.wire.run(DT);
      room.tick(DT);
      for (const q of players)
        if (!q.cut)
          q.g.tick(
            DT,
            (I) => q.sim.player.hp && botIntent(q.sim.player, I, q.sim, DT),
          );
      if (until?.()) return true;
    }
    return !until;
  };
  return { room, sim, come, run, late };
}
test("two strangers meet, and the match starts by itself", () => {
  const { room, sim, come, run } = world(),
    a = come("Ana", 0);
  run(QUICK.two + 2);
  assert.ok(!room.playing, "nobody is thrown in alone");
  const b = come("Zed", 0);
  run(0.5);
  assert.deepEqual([a.g.seat, b.g.seat], [0, 1], "one skater each");
  assert.ok(a.count > 0 && a.count === b.count);
  assert.ok(run(QUICK.two + 1, () => room.playing));
  run(1);
  assert.equal(sim.team.length, 4);
  assert.deepEqual(
    sim.team.map((q) => q.bot),
    [false, false, true, true],
  );
  assert.ok(a.g.playing && b.g.playing);
});
test("whoever is alone may play bots", () => {
  const { room, sim, come, run } = world(),
    a = come("Ana", 2);
  run(0.5);
  a.g.ask("bots");
  run(0.5);
  assert.ok(room.playing && a.g.playing);
  assert.equal(sim.team.filter((q) => q.bot).length, 3);
});
function dropped() {
  const w = world(),
    a = w.come("Ana", 0),
    b = w.come("Zed", 1);
  w.run(QUICK.two + 5);
  const actor = w.sim.team[1];
  b.cut = true;
  b.wire.a.onclose();
  w.run(3);
  return { ...w, a, b, actor };
}
test("a bot plays for whoever drops out, and they get their skater back", () => {
  const { room, sim, run, come, a, b, actor } = dropped();
  assert.equal(a.news, "Zed out");
  assert.ok(room.playing && actor.bot && room.lobby.seats[1].gone);
  actor.hp = Math.max(actor.hp, 40);
  const c = come("Zed", 3, b.key); // another seat is asked for, but the key counts
  run(0.6);
  assert.ok(c.live && !actor.bot && !actor.away, "back in control");
  assert.equal(c.key, b.key);
  assert.equal(a.news, "Zed back");
  assert.equal(c.sim.player.id, 1);
  assert.ok(Math.abs(c.sim.time - sim.time) < 0.3, "the same moment");
  sim.team.forEach((q, i) => {
    assert.ok(Math.abs(q.hp - c.sim.team[i].hp) < 40, "health");
    assert.ok(Math.hypot(q.x - c.sim.team[i].x, q.z - c.sim.team[i].z) < 6);
  });
  const ack = room.peers.find((q) => q.key === b.key).ack;
  run(0.5);
  assert.ok(room.peers.find((q) => q.key === b.key).ack > ack, "buttons count");
  assert.ok(
    run(300, () => !room.playing && !c.g.playing),
    "and to the end",
  );
  assert.equal(c.closed, null);
  assert.deepEqual(
    c.sim.team.map((q) => q.score),
    sim.team.map((q) => q.score),
  );
});
test("the match waits for the last player, but not for ever", () => {
  const { room, sim, run, actor } = dropped();
  sim.team[0].hp = 0; // the only one still there is out
  actor.hp = 100;
  run(1);
  assert.ok(!sim.over, "Zed may yet come back");
  sim.team[2].hp = sim.team[3].hp = 100;
  assert.ok(run(NET.away + 2, () => sim.over || !room.owner(1)));
});
test("a wrong key, a used up seat, and leaving on purpose", () => {
  const { room, run, come, a, b } = dropped(),
    x = come("Eve", 1, "key99");
  run(0.3);
  assert.equal(x.closed.why, "That match is over");
  assert.ok(!x.closed.lost);
  const c = come("Zed", 1, b.key);
  run(0.3);
  c.g.close();
  c.wire.b.send(JSON.stringify({ t: "bye" }));
  run(0.3);
  assert.equal(room.owner(1), undefined, "a seat that is given up is free");
  assert.ok(a.g.playing);
  const d = come("Zed", 1, b.key);
  run(0.3);
  assert.equal(d.closed.why, "That match is over");
});
test("a second window takes over from the first", () => {
  const { run, come, a } = dropped(),
    c = come("Ana", 0, a.key);
  run(0.5);
  assert.match(a.closed.why, /another window/);
  assert.ok(!a.closed.lost, "and the first does not try to get it back");
  assert.ok(c.g.playing);
});
test("newcomers find another room while a match runs", () => {
  const { room, run, come, late } = dropped();
  come("Kim", 2);
  run(0.3);
  assert.equal(late.length, 1);
  assert.equal(room.people, 2);
});
test("the next match waits for those who read the report", () => {
  const { room, sim, run, come } = world(),
    a = come("Ana", 0),
    b = come("Zed", 1);
  run(QUICK.two + 2);
  const was = room.settings.map;
  for (const q of sim.team.slice(1)) q.hp = 0;
  assert.ok(run(3, () => !room.playing && !a.g.playing && !b.g.playing));
  assert.notEqual(room.settings.map, was, "somewhere else");
  a.g.ask("ready");
  run(5);
  assert.equal(room.left, null);
  b.g.ask("ready");
  assert.ok(run(QUICK.two + 1, () => room.playing));
  for (const q of sim.team.slice(1)) q.hp = 0;
  run(3);
  a.g.ask("ready");
  run(QUICK.report + 1);
  assert.match(b.closed.why, /without you/);
  assert.equal(room.people, 1);
});

// ---- the real server
async function serve(limits) {
  const server = http.createServer((q, r) => r.end()),
    rooms = online(server, { limits });
  await new Promise((go) => server.listen(0, "127.0.0.1", go));
  const port = server.address().port,
    open = (headers) =>
      new Promise((done) => {
        const ws = new WebSocket(`ws://127.0.0.1:${port}/online`, { headers }),
          q = { ws, got: [], bytes: [], shut: false };
        ws.binaryType = "arraybuffer";
        ws.onopen = () => done(q);
        ws.onclose = () => ((q.shut = true), done(q));
        ws.onerror = () => ((q.shut = true), done(q)); // refused
        ws.onmessage = (e) =>
          typeof e.data === "string"
            ? q.got.push(JSON.parse(e.data))
            : q.bytes.push(new Uint8Array(e.data));
      });
  const until = async (f, why) => {
    for (let i = 0; i < 400; i++) {
      if (f()) return;
      await new Promise((go) => setTimeout(go, 25));
    }
    assert.fail(why);
  };
  const say = (q, m) => q.ws.send(JSON.stringify(m)),
    find = async (name) => {
      const q = await open();
      say(q, { t: "find", v: PROTOCOL });
      say(q, { t: "hello", v: PROTOCOL, name, save: Save.newSave(), seat: 0 });
      return q;
    };
  return {
    rooms,
    open,
    until,
    say,
    find,
    last: (q, t) => q.got.filter((m) => m.t === t).at(-1),
    async close() {
      await rooms.close();
      server.closeAllConnections();
      server.close();
    },
  };
}
test("the server brings players together and back, and clears up", async () => {
  const s = await serve();
  try {
    const a = await s.find("Ana"),
      b = await s.find("Zed");
    await s.until(
      () => s.last(a, "lobby")?.lobby.seats[1]?.name === "Zed",
      "they meet",
    );
    assert.equal(s.rooms.rooms.size, 1);
    // Alone again, Ana plays bots, loses the line and comes back.
    s.say(b, { t: "bye" });
    await s.until(
      () => !s.last(a, "lobby").lobby.seats[1] && b.shut,
      "Zed left",
    );
    s.say(a, { t: "bots" });
    await s.until(() => a.bytes.length > 3, "packets of the match");
    assert.equal(a.bytes[0][0], 0, "marked as one that may get lost");
    const pass = s.last(a, "pass");
    assert.match(pass.key, /^[0-9a-f]{32}$/);
    assert.ok(!s.rooms.about(pass).seat, "nobody is missing");
    a.ws.close();
    await s.until(() => s.rooms.about(pass).seat, "the seat is kept");
    assert.ok(!s.rooms.about({ ...pass, key: "x" }).seat);
    const c = await s.open();
    s.say(c, { t: "back", v: PROTOCOL, room: pass.room });
    s.say(c, { t: "hello", v: PROTOCOL, name: "Ana", key: pass.key });
    await s.until(() => s.last(c, "start")?.live && c.bytes.length, "back in");
    s.say(c, { t: "bye" });
    await s.until(() => !s.rooms.rooms.size, "an empty room is closed");
  } finally {
    await s.close();
  }
});
test("the server refuses what is wrong", async () => {
  const s = await serve({ rooms: 1, lines: 3, hello: 0.3 });
  try {
    const quiet = await s.open();
    await s.until(() => quiet.shut, "says nothing");
    const old = await s.open();
    s.say(old, { t: "find", v: 1 });
    await s.until(() => old.shut && /version/.test(old.got[0].why), "old");
    const gone = await s.open();
    s.say(gone, { t: "back", v: PROTOCOL, room: "nope" });
    await s.until(() => gone.shut && gone.got[0].t === "no", "no such room");
    const big = await s.open();
    big.ws.send("x".repeat(70000));
    await s.until(() => big.shut, "too long");
    const evil = await s.open({ origin: "https://example.com" });
    assert.ok(evil.shut, "another page");
    const a = await s.find("Ana");
    await s.until(() => s.last(a, "pass"), "in");
    // Rubbish hurts only whoever sends it.
    const b = await s.find("Bad");
    await s.until(() => s.last(b, "pass"), "in too");
    b.ws.send("{{{");
    b.ws.send(new Uint8Array(7));
    b.ws.send("[1,2]");
    s.say(b, { t: "pick", seat: "__proto__" });
    const full = [await s.open(), await s.open()];
    assert.ok(full[1].shut, "no more lines than allowed");
    s.say(a, { t: "pick", seat: 3 });
    await s.until(() => s.last(a, "lobby").you === 3, "Ana still plays");
  } finally {
    await s.close();
  }
});
