// Online play without a network: a host and guests joined in memory.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, newIntent } from "../src/core/sim.js";
import { useMap, MAPS, boxes, wedges } from "../src/core/world.js";
import { NET, STATS } from "../src/core/config.js";
import * as Save from "../src/progress/save.js";
import { Host, Guest, pair, cleanName } from "../src/net/room.js";
import { pack, unpack, writeIntent, readIntent } from "../src/net/wire.js";
import { squeeze, expand } from "../src/net/rtc.js";
const DT = 1 / 60;
const rng = (seed) => () =>
  (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

test("a packed match carries on exactly like the original", () => {
  for (const m of MAPS) {
    useMap(m.id);
    const a = new Sim(rng(5)),
      b = new Sim(rng(9)),
      team = () => [0, 1, 2, 3].map((id) => ({ id }));
    a.start(team(), false, true);
    b.start(team(), false, true);
    b.remote = true;
    let size = 0,
      n = 0,
      far = 0,
      checks = 0;
    for (let i = 0; i < 60 * 50 && !a.over; i++) {
      a.tick(DT);
      a.drain(() => {});
      if (i % 30) continue;
      const p = pack(a);
      size += p.length;
      n++;
      unpack(b, p);
      for (let k = 0; k < 6 && !a.over; k++) {
        a.tick(DT);
        a.team.forEach((q, j) => Object.assign(b.team[j].intent, newIntent()));
        // Same buttons, read back from the host's copy after its bots chose.
        a.team.forEach((q, j) => Object.assign(b.team[j].intent, q.intent));
        a.drain(() => {});
        b.tick(DT);
        b.drain(() => {});
      }
      a.team.forEach((q, j) => {
        const r = b.team[j];
        checks++;
        if (Math.hypot(q.x - r.x, q.y - r.y, q.z - r.z) > 0.25) far++;
      });
    }
    assert.ok(size / n < 2600, "packets of " + size / n);
    // Taps are eaten by the first copy, so a few exchanges may differ.
    assert.ok(far / checks < 0.06, m.id + ": " + far + " of " + checks);
  }
});
test("a guest finds the ramp again on whose side somebody rides", () => {
  useMap("shrine");
  const a = new Sim(rng(5)),
    b = new Sim(rng(9));
  for (const s of [a, b])
    s.start(
      [0, 1, 2, 3].map((id) => ({ id })),
      false,
      true,
    );
  const ride = (k, on) => Object.assign(a.team[k], { mode: "wall", ...on });
  ride(0, { wallId: boxes[3].id, wallBox: boxes[3] });
  ride(1, { wallId: 1000 + wedges[2].id * 2, wallBox: wedges[2] });
  ride(2, { wallId: 1000 + wedges[1].id * 2 + 1, wallBox: wedges[1] });
  ride(3, { wallId: -2, wallBox: null });
  unpack(b, pack(a));
  a.team.forEach((q, k) =>
    assert.ok(q.wallBox === b.team[k].wallBox, `skater ${k} is elsewhere`),
  );
});
test("whoever is out falls by himself on a guest's screen, until he is back", () => {
  const a = new Sim(rng(5)),
    b = new Sim(rng(9));
  for (const s of [a, b])
    s.start(
      [0, 1].map((id) => ({ id })),
      true,
    );
  const [p, q] = [a.team[1], b.team[1]],
    lands = { mode: "ground", yaw: 2, stun: 0.5, stunMax: 0.5 },
    flies = { mode: "air", yaw: 1, stun: 1, stunMax: 1 };
  // The packet that says he is out says all of it.
  Object.assign(p, flies, { hp: 0 });
  unpack(b, pack(a));
  assert.equal(q.hp, 0);
  for (const k in flies) assert.equal(q[k], flies[k], k);
  Object.assign(p, lands);
  unpack(b, pack(a));
  for (const k in flies) assert.equal(q[k], flies[k], k + " of the host");
  p.hp = 100;
  unpack(b, pack(a));
  for (const k in lands) assert.equal(q[k], lands[k], k + " once he is back");
});
test("buttons survive the trip and bad numbers do not", () => {
  const I = { ...newIntent(), jump: true, swap: true, steer: -1, slot: 4 },
    f = new Float32Array(5),
    J = newIntent();
  writeIntent(I, f);
  readIntent(J, f);
  assert.deepEqual(J, I);
  readIntent(J, [NaN, NaN, 1e9, NaN, -7]);
  assert.ok(J.steer === 0 && J.look === 1 && J.aim === 0 && J.slot === -5);
});
// A room with guests driven by simple pilots.
function room({ guests = 1, line = {}, settings = {}, saves = [] } = {}) {
  useMap("district");
  const hs = new Sim(rng(3)),
    log = { host: [], guests: [], closed: [] },
    host = new Host(hs, Save.newSave(), "Host", {
      lobby() {},
      start: (plan) => begin(hs, plan, 0),
      event: (e) => log.host.push(e.type),
    });
  const begin = (sim, plan, you) => {
    sim.start(
      plan.team.map((t) => ({ id: t.id, build: t.build })),
      false,
    );
    sim.team.forEach((a, i) => (a.bot = plan.team[i].bot));
    sim.player = sim.team[you];
  };
  const list = [];
  for (let i = 0; i < guests; i++) {
    const wire = pair({ ...line, random: rng(11 + i) });
    host.add(wire.a);
    const sim = new Sim(rng(50 + i)),
      seen = [];
    log.guests.push(seen);
    const g = new Guest(
      sim,
      saves[i] || Save.newSave(),
      "Guest " + i,
      {
        lobby() {},
        start: (plan, you) => begin(sim, plan, you),
        event: (e) => seen.push(e.type),
        closed: (why) => log.closed.push(why),
      },
      wire.b,
      i + 1,
    );
    list.push({ g, sim, wire });
  }
  const run = (n, pilot = () => {}, each = () => {}) => {
    for (let i = 0; i < n; i++) {
      for (const q of list) q.wire.run(DT);
      if (host.playing) host.tick(DT, (I) => pilot(I, i, 0, hs));
      list.forEach((q, k) => q.g.tick(DT, (I) => pilot(I, i, k + 1, q.sim)));
      each(i);
    }
  };
  run(40);
  host.set(settings);
  run(40);
  return { host, hs, list, run, log };
}
const circle = (I, i, who) =>
  Object.assign(I, newIntent(), {
    push: true,
    steer: Math.sin(i / 40 + who),
    boost: i % 200 < 40,
    jump: i % 90 === 5,
    jumpHeld: i % 90 < 20,
  });

test("lobby: seats, names, full rooms and picking a skater", () => {
  const { host, list, run } = room({ guests: 3 });
  assert.deepEqual(
    list.map((q) => q.g.seat),
    [1, 2, 3],
  );
  assert.equal(list[2].g.lobby.seats[1].name, "Guest 0");
  assert.ok(!host.pick(2), "taken");
  list[0].g.pick(2);
  run(5);
  assert.equal(list[0].g.seat, 1, "a taken skater stays taken");
  const wire = pair();
  host.add(wire.a);
  let why = "";
  new Guest(
    new Sim(),
    Save.newSave(),
    "Late",
    {
      lobby() {},
      closed: (w) => (why = w),
    },
    wire.b,
    0,
  );
  for (let i = 0; i < 5; i++) wire.run(DT);
  assert.match(why, /full/);
  assert.equal(cleanName("  <b>Zed</b>\n  the long name "), "bZedb  the lon");
  assert.equal(cleanName("<>"), "Skater");
});
test("a guest on a poor line stays with the host and answers at once", () => {
  const { host, hs, list, run, log } = room({
    line: { delay: 0.06, jitter: 0.03, loss: 0.08 },
    settings: { bots: false },
  });
  assert.ok(host.start());
  assert.equal(hs.team.length, 2, "no bots were asked for");
  const { g, sim } = list[0],
    trail = [];
  let worst = 0,
    sum = 0,
    n = 0;
  run(60 * 20, circle, (i) => {
    if (!sim.player) return; // the start is still on its way
    // Where the host has the guest now is where the guest was a moment ago.
    trail.push([sim.player.x, sim.player.z]);
    if (i < 120 || !hs.team[1].hp) return;
    let best = 1e9;
    for (const [x, z] of trail.slice(-24))
      best = Math.min(best, Math.hypot(hs.team[1].x - x, hs.team[1].z - z));
    worst = Math.max(worst, best);
    sum += best;
    n++;
  });
  assert.ok(n > 600 && sum / n < 0.35, "average gap " + sum / n);
  assert.ok(worst < 6, "worst gap " + worst);
  assert.ok(g.pending.length < 25, "inputs in flight " + g.pending.length);
  assert.ok(log.guests[0].includes("jump"));
  // Pressing dodge shows on the guest in the same tick.
  sim.player.fade = 0;
  let first = -1;
  const from = log.guests[0].length;
  run(
    3,
    (I, i, who) => {
      Object.assign(I, newIntent(), {
        push: true,
        dodge: who === 1 && i === 0,
      });
    },
    (i) => {
      if (first < 0 && log.guests[0].slice(from).includes("dodge")) first = i;
    },
  );
  assert.ok(first === 0 || !sim.player.hp, "dodge after " + first + " ticks");
});
test("four players finish a match and agree on the winner", () => {
  const { host, hs, list, run, log } = room({
    guests: 3,
    line: { delay: 0.04, jitter: 0.02, loss: 0.03 },
  });
  host.start();
  assert.equal(hs.team.filter((a) => a.bot).length, 0);
  run(60 * 230, circle, () => {});
  assert.ok(hs.over && !host.playing);
  const winner = hs.team.indexOf(hs.winner);
  for (const { sim, g } of list) {
    assert.ok(sim.over && !g.playing);
    assert.equal(sim.team.indexOf(sim.winner), winner);
    assert.equal(sim.won, sim.winner === sim.player);
    sim.team.forEach((a, i) => assert.equal(a.score, hs.team[i].score));
  }
  for (const seen of log.guests)
    assert.equal(seen.filter((t) => t === "over").length, 1);
  // The same people can go again.
  assert.ok(host.start());
  run(60);
  assert.ok(list.every((q) => q.g.playing && q.sim.time > 0.5));
});
test("a player who leaves is replaced by a bot; a lost host ends the match", () => {
  const { host, hs, list, run, log } = room({ guests: 2 });
  host.start();
  run(60, circle);
  list[0].wire.b.close();
  run(10, circle);
  assert.ok(hs.team[1].bot && host.peers.length === 1);
  assert.ok(list[1].g.playing);
  host.close();
  run(10, circle);
  assert.match(log.closed.at(-1), /host/i);
  assert.ok(!list[1].g.playing && !list[1].sim.remote);
});
test("an even match ignores skills, and a made-up save is cut to size", () => {
  const strong = Save.newSave();
  strong.volts = 777;
  Object.assign(strong.avatars[1], {
    level: 9999,
    skills: ["ride.wheels", "fight.nonsense", "ride-air.cloud"],
  });
  const even = room({ saves: [strong] });
  assert.equal(even.host.peers[0].save.volts, 0, "money is not sent");
  even.host.start();
  assert.deepEqual(even.hs.team[1].mods, even.hs.team[0].mods);
  const own = room({ saves: [strong], settings: { even: false } });
  own.host.start();
  assert.ok(own.host.peers[0].save.avatars[1].level <= Save.LEVEL_MAX);
  assert.deepEqual(own.host.peers[0].save.avatars[1].skills, ["ride.wheels"]);
});
test("online the stat sheets are full for all, and each lays out their own", () => {
  const mine = Save.newSave(),
    sum = (m) =>
      m.hp / STATS.gives.health.hp +
      (m.top - 1) / STATS.gives.speed.top +
      (m.force - 1) / STATS.gives.attack.force +
      (m.armor - 1) / STATS.gives.defense.armor;
  Object.assign(mine.avatars[1], { level: 9, stats: { attack: 8 } });
  for (const even of [true, false]) {
    const { host, hs } = room({ saves: [mine], settings: { even } });
    host.start();
    const [a, b] = hs.team;
    assert.ok(b.mods.force > a.mods.force, "a guest's choice counts");
    if (even)
      for (const q of hs.team)
        assert.ok(Math.abs(sum(q.mods) - STATS.points) < 1e-6);
  }
});
test("junk from a guest does not stop the host", () => {
  const { host, hs, list, run } = room();
  host.start();
  const w = list[0].wire.b;
  for (const m of [
    "",
    "{",
    "null",
    "[]",
    '{"t":"pick","seat":99}',
    '{"t":"hello"}',
    '{"t":"save","save":5}',
  ])
    w.send(m);
  w.fast(new Uint8Array(3));
  w.fast(new Uint8Array(new Float32Array([1e9, NaN, NaN]).buffer));
  w.fast(new Uint8Array(400).fill(255));
  run(120, circle);
  assert.ok(host.playing && host.peers.length === 1);
  assert.ok(hs.team.every((a) => Number.isFinite(a.x + a.vx + a.yaw)));
});
test("a guest who cannot read a packet leaves, and the host hears why", () => {
  const { host, hs, list, run, log } = room({ guests: 2 });
  const left = [];
  host.on.left = (who, why) => left.push(who + why);
  host.start();
  run(30, circle);
  // What a build with other packets under the same number would send.
  const g = list[0].g,
    packet = g.packet.bind(g);
  g.packet = (bytes, last) => {
    const odd = bytes.slice();
    const view = new DataView(odd.buffer),
      n = view.getUint16(4);
    view.setUint16(4, n % 8 === 1 ? n + 1 : n - 1); // values, not bytes
    packet(odd, last);
  };
  run(20, circle);
  assert.ok(g.dead && !g.playing && !g.sim.remote);
  // What it drew last is still whole, for the frame before the lobby opens.
  assert.deepEqual(pack(g.sim).slice(4), g.good.slice(4));
  assert.match(log.closed.at(-1), /different version/);
  assert.deepEqual(left, ["Guest 0 has a different version of the game"]);
  assert.ok(hs.team[1].bot, "a bot takes over");
  assert.ok(list[1].g.playing, "the other guest plays on");
});

test("the host is told when a friend with another version is turned away", () => {
  const { host } = room({ guests: 0 }),
    wire = pair(),
    q = host.add(wire.a);
  let said = "",
    guest = "";
  q.refused = (why) => (said = why);
  wire.b.onmessage = (m) => (guest = JSON.parse(m).why || guest);
  wire.b.send(JSON.stringify({ t: "hello", v: 2, name: "Gus", save: {} }));
  for (let i = 0; i < 5; i++) wire.run(DT);
  assert.equal(said, "Gus has a different version of the game");
  assert.match(guest, /different version/);
  assert.equal(host.peers.length, 0);
});

test("silence counts as leaving", () => {
  const { host, hs, list, run } = room();
  host.start();
  list[0].g.tick = () => {};
  run((NET.timeout + 1) * 60, circle);
  assert.ok(hs.over || hs.team[1].bot);
});
test("room codes hold a whole connection offer and refuse anything else", () => {
  const sdp = [
    "a=candidate:1 1 udp 2113937151 abc-1.local 50123 typ host generation 0",
    "a=candidate:2 1 udp 1677729535 203.0.113.9 50123 typ srflx raddr 0.0.0.0 rport 0",
    "a=candidate:3 1 tcp 1518280447 10.0.0.2 9 typ host tcptype active",
    "a=ice-ufrag:Ab+/",
    "a=ice-pwd:0123456789abcdefghijkl",
    "a=fingerprint:sha-256 " + Array(32).fill("AB").join(":"),
  ].join("\r\n");
  const code = squeeze("offer", sdp),
    d = expand("  Join me: " + code.slice(0, 40) + "\n" + code.slice(40));
  assert.ok(code.length < 420, "code of " + code.length);
  assert.equal(d.type, "offer");
  for (const part of [
    "203.0.113.9 50123 typ srflx",
    "abc-1.local",
    "a=ice-ufrag:Ab+/\r\n",
    "AB:AB",
  ])
    assert.ok(d.sdp.includes(part), part);
  assert.ok(!d.sdp.includes("tcp"));
  assert.throws(() => expand("hello"), /not a room code/);
  assert.throws(() => expand(code.slice(0, 60)), /damaged/);
  assert.throws(
    () => expand("WR1." + btoa("O|a\r\nb|c|" + "AB".repeat(32))),
    /damaged/,
  );
});
