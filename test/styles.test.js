// The fighting styles: each move comes out of a blow that landed, does what it
// says, and no more damage than what it stands in for.
import test from "node:test";
import assert from "node:assert/strict";
import { Sim, newIntent } from "../src/core/sim.js";
import { useMap } from "../src/core/world.js";
import { MOVES } from "../src/combat/moves.js";
import { hit } from "../src/combat/combat.js";
import { PROFILES } from "../src/characters/profiles.js";
import { STYLES, TIERS, FEATS, Feat, moveFor } from "../src/progress/styles.js";
import * as Save from "../src/progress/save.js";

useMap("district");
// Two of them, face to face in the open. `press(t, a, b)` says what is pressed.
function duel(id, { style = 1, way = 0, press, time = 2, foe = {}, near = 2 }) {
  const s = new Sim(() => 0.5),
    team = [id, (id + 1) % 4].map((i) => ({ id: i, build: { style, way } }));
  s.start(team, false);
  const [a, b] = team,
    log = [],
    from = s.time;
  a.bot = false;
  Object.assign(a, { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0 });
  Object.assign(b, { x: 0, y: 0, z: near, yaw: Math.PI, vx: 0, vz: 0, ...foe });
  s.script = {
    live: true,
    event() {},
    tick() {},
    intent: (_, I) => (Object.assign(I, newIntent(), { rest: true }), true),
  };
  while (s.time - from < time) {
    Object.assign(a.intent, newIntent(), { rest: true });
    press(s.time - from, a, b, a.intent);
    s.tick(1 / 60);
    s.drain((e) => log.push({ ...e, t: s.time - from, hp: b.hp }));
  }
  return { a, b, log, s };
}
// Attack, and then as soon as it has landed the rest of the slide.
const chain = (steps) => {
  let n = 0;
  return (t, a, b, I) => {
    if (!n) return ((I.light = true), void n++);
    const ready = a.move && a.landed && a.mt > a.move.w + 0.035;
    if (n <= steps && ready && !(n === 2 && a.move.then))
      (n++, n === 2 ? (I.parry = true) : (I.light = true));
  };
};
const landed = (log, a) =>
  log.filter((e) => /^(hit|ko)$/.test(e.type) && e.a === a);

test("every skater's style, on each tier and path, comes out and lands", () => {
  for (const id of [0, 1, 2, 3])
    for (const style of [1, 2, 3])
      for (const way of style > 1 ? [0, 1] : [0]) {
        const { a, log } = duel(id, { style, way, press: chain(2) }),
          ids = landed(log, a).map((e) => e.data.id),
          want = moveFor(id, style, way);
        assert.ok(ids.includes(want), `${want}: ${ids}`);
        const end = STYLES[id].moves[0];
        assert.equal(ids.includes(end), style > 2, `${want} then ${ids}`);
      }
});
test("the finisher comes however early it is asked for", () => {
  for (const id of [0, 1, 2, 3])
    for (const way of [0, 1]) {
      let asked = 0;
      const press = (t, a, b, I) => {
        if (t < 0.02) I.light = true;
        else if (a.move?.style === "on") I.light = a.landed && !asked++;
        else if (!asked && a.landed) I.parry = true;
      };
      const { a, log } = duel(id, { style: 3, way, press }),
        ids = landed(log, a).map((e) => e.data.id);
      assert.ok(ids.includes(STYLES[id].moves[0]), `${id} ${way}: ${ids}`);
    }
});
test("without the tier nothing but the usual comes of it", () => {
  for (const id of [0, 1, 2, 3]) {
    const { a, log } = duel(id, { style: 0, press: chain(1) });
    assert.ok(landed(log, a).every((e) => !e.data.style));
  }
});
test("a guard after a miss, and after the blow is over, is a guard", () => {
  for (const near of [9, 2]) {
    const { log } = duel(0, {
      near,
      press: (t, a, b, I) => {
        if (t < 0.02) I.light = true;
        if (t > 0.6 && t < 0.62) I.parry = true;
      },
    });
    assert.ok(
      log.some((e) => e.type === "guard"),
      `${near}`,
    );
    assert.ok(!log.some((e) => e.type === "swing" && e.data.style));
  }
});
test("no tier does more damage than a string with a heavy blow", () => {
  const sum = (id, o) => {
    const { log, a } = duel(id, { press: chain(1), ...o });
    const all = landed(log, a).filter((e) => e.data.style === "on");
    return all.reduce((n, e) => n + e.n, 0) / PROFILES[id].damage;
  };
  for (const id of [0, 1, 2, 3]) {
    const one = sum(id, { style: 1 });
    assert.ok(one <= MOVES.upper.dmg + 1, `${id}: ${one}`);
    for (const way of [0, 1]) {
      const two = sum(id, { style: 2, way });
      assert.ok(Math.abs(two - one) <= 2.2, `${id} ${way}: ${two} for ${one}`);
    }
    const end = MOVES[STYLES[id].moves[0]];
    const hits = end.multi ? 3 : 1;
    assert.ok(
      end.dmg * hits + (end.then ? MOVES[end.then].dmg : 0) <= MOVES.heavy.dmg,
    );
  }
});
test("Kiri ends up behind them", () => {
  const { a, b, log } = duel(0, { press: chain(1), time: 0.55 });
  assert.ok(landed(log, a).some((e) => e.data.id === "slip"));
  const to = Math.atan2(a.x - b.x, a.z - b.z) - b.yaw;
  assert.ok(Math.cos(to) < -0.3, `${Math.cos(to)}`);
});
test("on the path Slip the next blow misses, and only that one", () => {
  const { a, s, b } = duel(0, { style: 2, way: 1, press: chain(1), time: 0.5 });
  assert.ok(a.veil > 0);
  a.inv = 0;
  const hp = a.hp;
  s.script.intent = (q, I) => (
    Object.assign(I, newIntent(), { rest: true, light: q === b && s.time < 9 }),
    true
  );
  let slips = 0;
  for (let i = 0; i < 180; i++) {
    a.inv = a.dodgeT = 0;
    Object.assign(a.intent, newIntent(), { rest: true });
    s.tick(1 / 60);
    s.drain((e) => e.type === "slip" && slips++);
  }
  assert.equal(slips, 1);
  assert.ok(a.hp < hp);
});
test("Juno goes up with them, and Feather keeps her there", () => {
  const top = (way, style) => {
    let air = 0;
    duel(2, {
      style,
      way,
      press: (t, a, b, I) => {
        chained(t, a, b, I);
        if (a.mode === "air") air++;
      },
    });
    return air;
  };
  let chained = chain(1);
  const plain = top(0, 1);
  chained = chain(1);
  const long = top(1, 2);
  assert.ok(plain > 20, `${plain}`);
  assert.ok(long > plain + 6, `${long} and ${plain}`);
});
test("Vale's fake opens a guard", () => {
  const { a, b, log } = duel(3, {
    press: chain(1),
    time: 0.5,
    foe: { cover: true },
  });
  assert.ok(log.some((e) => e.type === "block"));
  assert.ok(landed(log, a).some((e) => e.data.id === "fake"));
  assert.ok(b.stun > 0.3);
});
test("foes read a player who only jabs, until something else lands", () => {
  let n = 0;
  const jab = (t, a, b, I) => {
      I.light = n++ % 8 === 0;
      a.hp = b.hp = 90;
    },
    run = (wise) =>
      duel(1, { press: ((n = 0), jab), time: 6, foe: { wise } }).log;
  assert.ok(!run(0).some((e) => e.type === "wary"), "the first crew does not");
  const log = run(4),
    at = log.find((e) => e.type === "wary");
  assert.ok(at, "read");
  assert.ok(landed(log, at.b).filter((e) => e.t < at.t).length >= 3);
  assert.ok(log.some((e) => e.type === "block"));
  assert.ok(
    log.some(
      (e) => e.type === "hit" && e.b === at.b && e.data.id === "counter",
    ),
    "and it is answered",
  );
});
test("guardrail: no foe learns from what was done to another", () => {
  const s = new Sim(() => 0.5);
  s.start([{ id: 0 }, { id: 1 }, { id: 2 }], true);
  const [a, b, c] = s.team,
    jab = MOVES.light1 || Object.values(MOVES).find((m) => !m.heavy && !m.gear),
    strike = (o) => {
      o.hp = o.maxHp;
      o.inv = o.parry = 0;
      o.guard = false;
      hit(a, o, jab, s);
    };
  for (const o of [b, c]) o.wise = 4;
  for (let i = 0; i < 3; i++) strike(b);
  strike(c);
  assert.ok(!(c.waryT > 0), "the next one has not seen it");
  assert.equal(a.jabs, 1);
  for (let i = 0; i < 3; i++) strike(c);
  assert.ok(c.waryT > 0, "but learns from blows of their own");
  assert.ok(!(b.waryT > 0));
});
test("a level opens a tier, a feat wins it, and a save keeps both", () => {
  const s = Save.newSave(),
    a = s.avatars[0];
  assert.equal(Save.winStyle(s, 0), 0, "not before the level");
  for (const [i, t] of TIERS.entries()) {
    assert.ok(FEATS[t.feat]);
    a.level = t.level;
    assert.equal(Save.winStyle(s, 0), i + 1);
  }
  assert.equal(Save.winStyle(s, 0), 0, "there is no fourth");
  const volts = (s.volts = 1000);
  assert.ok(Save.changeWay(s, 0, 1));
  assert.equal(s.volts, volts - Save.REPATH);
  const again = Save.clean(JSON.parse(JSON.stringify(s)));
  assert.deepEqual([again.avatars[0].style, again.avatars[0].way], [3, 1]);
  assert.equal(Save.buildFor(again, 0).style, 3);
  s.avatars[0].level = 6;
  assert.equal(Save.clean(s).avatars[0].style, 1, "no tier without its level");
});
test("feats count what they say", () => {
  const me = { moveCount: 1 },
    foe = {},
    hit = (id, a = me, b = foe) => ({ type: "hit", a, b, data: MOVES[id] });
  const c = new Feat(TIERS[0]);
  c.event(hit("airLight"), me);
  assert.equal(c.n, 0, "not without a launcher");
  for (let i = 0; i < 3; i++) {
    c.event(hit("upper"), me);
    c.event(hit("airLight"), me);
    c.event(hit("airLight"), me);
  }
  assert.ok(c.done && c.over(false));
  const k = new Feat(TIERS[1]);
  for (let i = 0; i < 4; i++) (me.moveCount++, k.event(hit("slip"), me));
  k.event(hit("slip"), me);
  assert.equal(k.n, 4, "a blow that lands twice is one");
  k.event(hit("light1", foe, me), me);
  assert.equal(k.n, 0, "being hit starts it over");
  const w = new Feat(TIERS[2]);
  for (let i = 0; i < 8; i++) (me.moveCount++, w.event(hit("slip"), me));
  assert.ok(w.done && !w.over(false) && w.over(true));
});
