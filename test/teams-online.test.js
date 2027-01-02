// Two and three a side between people: seats, skaters, rounds over the line, and
// the rating. No network and no browser.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim } from "../src/core/sim.js";
import { useMap } from "../src/core/world.js";
import { RATING, TEAM } from "../src/core/config.js";
import { botIntent } from "../src/ai/ai.js";
import * as Save from "../src/progress/save.js";
import { Host, Guest, pair } from "../src/net/room.js";
import { Room } from "../src/net/public.js";
import { bodiesFor, castOf, fillBodies, sideOf } from "../src/net/seats.js";
import {
  rate,
  stakes,
  settle,
  cleanRating,
  newRating,
} from "../src/net/rating.js";
import { scriptOf, OURS, THEIRS } from "../src/story/team.js";
const DT = 1 / 60,
  rng = (seed) => () =>
    (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const begin = (sim, plan, you) => {
  useMap(plan.map);
  const ids = castOf(
    plan.team.map((t) => t.id),
    you,
  );
  sim.start(
    plan.team.map((t, i) => ({ id: ids[i], build: t.build })),
    false,
    false,
    scriptOf(plan),
  );
  sim.team.forEach((a, i) => (a.bot = plan.team[i].bot));
  sim.player = sim.team[you];
};
function world({
  server = false,
  size = 2,
  need = 1,
  line = { delay: 0.04 },
} = {}) {
  const sim = new Sim(rng(3)),
    events = [],
    players = [];
  let keys = 0;
  const on = {
      lobby() {},
      event: (e) => events.push(e.type),
      start: (p, you) => begin(sim, p, you),
      busy() {},
    },
    room = server
      ? new Room(sim, "r", on, () => "k" + ++keys, size)
      : new Host(sim, Save.newSave(), "Host", on);
  if (!server) room.set({ size, need });
  const come = (name, body = 0, save = Save.newSave()) => {
    const wire = pair({ ...line, random: rng(7 + players.length) }),
      mine = new Sim(rng(9)),
      q = { wire, sim: mine, save, events: [], rated: null, stake: 0 };
    q.peer = room.add(wire.a);
    q.g = new Guest(
      mine,
      save,
      name,
      {
        lobby() {},
        event: (e) => q.events.push(e.type),
        pass: (m) => (q.key = m.key),
        start: (p, you) => ((q.plan = p), (q.you = you), begin(mine, p, you)),
        stake: (m) => (q.stake = m.n),
        rated: (m) => (q.rated = m),
        closed: (why) => (q.closed = why),
      },
      wire.b,
      body,
    );
    players.push(q);
    run(0.3);
    return q;
  };
  const pilot = (s) => (I) => s.player.hp && botIntent(s.player, I, s, DT);
  function run(seconds, until) {
    for (let i = 0; i < seconds * 60; i++) {
      for (const q of players) q.wire.run(DT);
      if (server || room.playing) room.tick(DT, server ? null : pilot(sim));
      for (const q of players) q.g.tick(DT, pilot(q.sim));
      if (until?.()) return true;
    }
    return !until;
  }
  return { sim, room, come, run, players, events };
}

test("sides fill in turn, and nobody meets their double on their side", () => {
  const { room, come } = world();
  const a = come("A", 0),
    b = come("B", 0),
    c = come("C", 0);
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => room.lobby.seats[i]?.name),
    ["Host", "B", "A", "C"],
  );
  assert.equal(a.peer.body, 0, "the same skater on the other side is fine");
  assert.notEqual(b.peer.body, 0);
  assert.notEqual(c.peer.body, 0);
  // Another skater in the same place, but not that of a mate.
  a.g.pick(a.peer.seat, c.peer.body);

  assert.equal(a.peer.seat, 2);
  const late = come("D", 1);
  assert.match(late.closed, /full/);
});
test("another skater can be chosen, and a place on the other side", () => {
  const { room, come, run } = world({ size: 3 });
  const a = come("A", 0);
  a.g.pick(a.peer.seat, 3);
  run(0.3);
  assert.equal(a.peer.body, 3);
  a.g.pick(1, 0); // the host's side, where skater 0 is taken
  run(0.3);
  assert.equal(a.peer.seat, 1);
  assert.notEqual(a.peer.body, 0);
  a.g.pick(99, 0);
  a.g.pick(-1, 0);
  a.g.pick("x", 0);
  run(0.3);
  assert.equal(a.peer.seat, 1);
  room.set({ size: 0 });
  assert.equal(new Set([room.seat, a.peer.seat]).size, 2);
  assert.equal(a.peer.seat, a.peer.body);
});
test("too many for the new kind of match: the last one goes", () => {
  const { room, come, run } = world({ size: 3 });
  for (let i = 0; i < 5; i++) come("P" + i, i % 4);
  assert.equal(room.people, 6);
  room.set({ size: 2 });
  run(0.3);
  assert.equal(room.people, 4);
});
test("bots get skaters that nobody on their side has, and everybody a model", () => {
  for (let n = 0; n < 200; n++) {
    const r = rng(n + 1),
      size = 2 + (n % 2),
      taken = Array.from({ length: size * 2 }, () => null);
    taken[0] = n % 4;
    const all = fillBodies(size, taken, r);
    for (const s of [OURS, THEIRS]) {
      const own = all.filter((_, i) => sideOf(size, i) === s);
      assert.equal(new Set(own).size, size);
    }
    for (let you = 0; you < all.length; you++) {
      const ids = castOf(all, you);
      assert.equal(ids[you], all[you], "one's own skater is the model itself");
      assert.equal(new Set(ids).size, ids.length);
      assert.ok(Math.max(...ids) < 7);
    }
  }
  assert.deepEqual(
    bodiesFor(2, 1, (i) => (i === 0 ? { body: 2 } : null)),
    [0, 1, 3],
  );
});
for (const size of [2, 3])
  test(`${size} against ${size} ends alike on every screen`, () => {
    const w = world({
        size,
        need: 2,
        line: { delay: 0.05, jitter: 0.02, loss: 0.05 },
      }),
      a = w.come("A", 0),
      b = w.come("B", 0);
    const plan = w.room.start();
    assert.equal(plan.team.length, size * 2);
    w.run(0.5);
    const [s, t] = [a.sim, b.sim];
    assert.equal(s.player.side, THEIRS);
    assert.equal(t.player.side, OURS);
    assert.ok(
      w.run(400, () => !a.g.playing && !b.g.playing && !w.room.playing),
      "it ends",
    );
    assert.ok(w.events.includes("roundOver"));
    assert.ok(a.events.includes("roundOver") && a.events.includes("round"));
    for (const q of [s, t]) {
      assert.deepEqual(q.script.rounds, w.sim.script.rounds);
      assert.equal(q.team.indexOf(q.winner), w.sim.team.indexOf(w.sim.winner));
      q.team.forEach((x, i) => assert.equal(x.score, w.sim.team[i].score));
    }
    assert.notEqual(s.won, t.won);
    assert.equal(t.won, w.sim.won, "a side wins together");
  });
test("a mate gets a person up again, on both screens", () => {
  const w = world({ size: 2 }),
    a = w.come("A", 1);
  w.come("B", 2);
  w.room.start();
  w.run(0.3);
  const me = w.sim.team[a.you],
    mate = w.sim.team.find((q) => q !== me && q.side === me.side),
    off = w.sim.team.filter((q) => q.side !== me.side);
  const still = () => {
    for (const q of off)
      Object.assign(q, { x: 50, z: 50, hp: q.maxHp, move: null });
    Object.assign(mate, { x: me.x + 1, z: me.z, y: me.y, hp: mate.maxHp });
    mate.move = null;
    mate.stun = mate.down = 0;
    return false;
  };
  me.hp = 0;
  w.run(0.3, still);
  assert.ok(a.sim.player.fallen > 0, "lies there on their own screen");
  assert.ok(
    w.run(4, () => (still(), me.hp > 0)),
    "helped up",
  );
  w.run(0.3);
  assert.ok(a.sim.player.hp > 0);
  assert.ok(a.events.includes("revived"));
});

test("rating: an upset counts more, bots count nothing, and it adds up", () => {
  const one = (at, place, side = 0, played = 50) => ({
    at,
    place,
    side,
    played,
  });
  const even = rate([one(1000, 1), one(1000, 2)]);
  assert.deepEqual(even, [RATING.step / 2, -RATING.step / 2]);
  const upset = rate([one(1000, 1), one(1400, 2)]);
  assert.ok(upset[0] > even[0]);
  assert.ok(rate([one(1400, 1), one(1000, 2)])[0] < even[0]);
  assert.deepEqual(rate([one(1000, 1)]), [0]);
  assert.deepEqual(
    rate([one(1000, 1, 2), one(1200, 1, 2)]),
    [0, 0],
    "only mates",
  );
  const two = rate([one(1000, 1, 2), one(1000, 1, 2), one(1000, 2, 1)]);
  assert.equal(two[0], two[1]);
  assert.ok(two[0] > 0 && two[2] < 0);
  assert.ok(
    rate([one(1000, 1, 0, 0), one(1000, 2)])[0] > even[0],
    "faster at first",
  );
  assert.ok(stakes([one(1000, 1), one(1000, 1)]).every((n) => n < 0));
});
test("rating in a save: bad numbers do not survive, and it stays within its ends", () => {
  assert.deepEqual(cleanRating(null), newRating());
  assert.deepEqual(cleanRating({ at: 1e9, played: -3, won: 9, owed: 500 }), {
    at: RATING.most,
    played: 0,
    won: 0,
    owed: 0,
  });
  const r = cleanRating({ at: RATING.least + 3 });
  settle(r, -40, false);
  assert.equal(r.at, RATING.least);
  settle(r, NaN, true);
  assert.equal(r.at, RATING.least);
  assert.equal(Save.clean({ rated: { at: 1234, played: 5 } }).rated.at, 1234);
});
test("a quick match rates people, and whoever walks out comes last", () => {
  const w = world({ server: true, size: 2 }),
    a = w.come("A", 0),
    b = w.come("B", 1);
  assert.ok(w.run(20, () => a.g.playing && b.g.playing));
  assert.ok(a.stake < 0 && b.stake < 0);
  const rated = () => a.rated && b.rated;
  w.sim.team.filter((q) => q.side === THEIRS).forEach((q) => (q.hp = 0));
  assert.ok(w.run(5, rated));
  assert.equal(a.rated.won, true);
  assert.ok(a.rated.n > 0 && b.rated.n < 0);
  assert.equal(b.rated.n, b.stake, "no more than was said before");
  // Alone with bots nothing is rated.
  const s = world({ server: true, size: 2 }),
    c = s.come("C", 0);
  c.g.ask("bots");
  assert.ok(s.run(5, () => c.g.playing));
  s.sim.team.filter((q) => q.side === THEIRS).forEach((q) => (q.hp = 0));
  s.run(3);
  assert.equal(c.rated, null);
  assert.ok(TEAM.need);
});
