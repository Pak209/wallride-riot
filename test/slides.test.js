// One thumb that slides from button to button, against the real rules: every
// chain at several speeds, on a slow phone too. The clock is the test's own.
import test from "node:test";
import assert from "node:assert/strict";
import { TouchPad } from "../src/core/touch.js";
import { Input } from "../src/core/input.js";
import { TOUCH } from "../src/core/config.js";
import { ALL } from "../src/progress/moves.js";
import { Stage } from "./stage.js";

const clock = performance.now,
  nav = globalThis.navigator;
let now = 0;
test.before(() => {
  performance.now = () => now;
  Object.defineProperty(globalThis, "navigator", {
    value: {},
    configurable: true,
  });
});
test.after(() => {
  performance.now = clock;
  Object.defineProperty(globalThis, "navigator", {
    value: nav,
    configurable: true,
  });
});
// Slides over `path`, `leg` seconds from one to the next after `rest` on the
// first, and lifts. Gives what was done, in order.
function slide(
  path,
  {
    leg = 0.12,
    rest = 0.02,
    fps = 60,
    near = 1.6,
    wobble = 0,
    v = 0,
    foe,
    also,
  } = {},
) {
  const s = new Stage(),
    a = s.alone(0, v),
    b = s.team[1],
    t = new TouchPad(),
    input = new Input(),
    did = [];
  now = 1000;
  t.on = true;
  input.touch = t;
  a.can = { ...ALL };
  a.power = 100;
  b.hp = b.maxHp;
  b.bot = false;
  s.put(b, 0, a.z + near);
  const emit = s.sim.emit;
  s.sim.emit = function (type, who, on, data) {
    if (who === a && type === "swing") did.push(data?.id ?? a.move?.id);
    if (who === a && type === "hit") did.push("hit " + data.id);
    if (who === a && (type === "dodge" || type === "dash")) did.push(type);
    return emit.apply(this, arguments);
  };
  const end = rest + leg * (path.length - 1),
    at = (id) => t.spots[id];
  let down = false,
    wasUp = false;
  const from = now;
  for (let f = 0; f < 2.4 * fps; f++) {
    now = from + (f * 1000) / fps;
    const time = (now - from) / 1000;
    if (!down && !f) {
      t.down(1, at(path[0]).x, at(path[0]).y);
      down = true;
    } else if (down) {
      const k = Math.max(0, Math.min(path.length - 1, (time - rest) / leg)),
        i = Math.min(path.length - 2, Math.floor(k)),
        p = at(path[i]),
        q = at(path[i + 1]),
        u = k - i,
        off = Math.sin(time * 40) * wobble;
      t.move(1, p.x + (q.x - p.x) * u + off, p.y + (q.y - p.y) * u - off);
      if (time >= end + 0.03) (t.up(1), (down = false));
    }
    also?.(t, time);
    input.poll();
    for (let n = 0; n < 60 / fps; n++) {
      input.read(a.intent, a, 0, now / 1000);
      foe?.(b, a, time);
      s.sim.tick(1 / 60);
    }
    if (a.mode === "air" && !wasUp) did.push("up");
    wasUp = a.mode === "air";
  }
  assert.ok(!t.late.length, "nothing is left to do");
  assert.ok(
    t.pad.buttons.every((b) => !b.pressed),
    "and nothing stays down",
  );
  return { did, a, b, look: t.lookX };
}
const order = (did, want, why) => {
  let i = 0;
  for (const d of did) if (d === want[i]) i++;
  assert.equal(i, want.length, `${why}: ${want} in ${did}`);
};
const SPEEDS = [0.06, 0.12, 0.25, 0.4];
test("Guard, Attack, Jump, Attack: launched, chased and hit, at any speed", () => {
  for (const fps of [60, 30])
    for (const leg of SPEEDS)
      for (const wobble of [0, 6]) {
        const { did, look } = slide(["guard", "attack", "jump", "attack"], {
          leg,
          fps,
          wobble,
        });
        order(
          did,
          ["hit upper", "up", "hit airLight"],
          `${leg} s at ${fps}, wobble ${wobble}`,
        );
        assert.equal(look, 0, "the view stays");
      }
});
test("Jump to Attack dives, and lands on somebody", () => {
  for (const leg of SPEEDS)
    assert.match(
      slide(["jump", "attack"], { leg }).did.join(),
      /hit (dive|slam)/,
    );
  for (const leg of SPEEDS)
    order(slide(["jump", "attack"], { leg }).did, ["up", "dive"], leg);
});
test("Attack to Jump lands the blow before the hop", () => {
  for (const leg of SPEEDS.slice(0, 2))
    order(slide(["attack", "jump"], { leg }).did, ["hit light1", "up"], leg);
  // Held long enough it was a heavy one.
  order(
    slide(["attack", "jump"], { rest: 0.4 }).did,
    ["hit heavy", "up"],
    "charged",
  );
});
test("Attack to Dash hits and slips away", () => {
  for (const leg of SPEEDS.slice(0, 2))
    order(slide(["attack", "dash"], { leg }).did, ["hit light1", "dodge"], leg);
});
test("Dash to Attack: a flick slips and hits, held it is a charge", () => {
  order(
    slide(["dash", "attack"], { near: 3 }).did,
    ["dodge", "light1"],
    "flick",
  );
  const held = slide(["dash", "attack"], { rest: 0.3, v: 19, near: 9 }).did;
  order(held, ["shoulder"], "held");
  assert.ok(!held.includes("dodge"));
});
test("Attack to Special ends a blow with the signature", () => {
  const { did, a } = slide(["attack", "special"], {});
  order(did, ["hit light1", a.prof.signature], "finisher");
});
test("Jump to Dash is an air dash, if it was won", () => {
  order(slide(["jump", "dash"], { near: 30 }).did, ["up", "dash"], "dash");
});
test("a thumb that was hit does nothing more", () => {
  const { did } = slide(["guard", "attack", "jump", "attack"], {
    foe: (b, a, t) => t > 0.1 && (a.stun = 0.5),
  });
  assert.ok(!did.includes("upper") && !did.includes("up"), did.join());
});
test("Guard tapped right after a slide from it parries again", () => {
  const t = new TouchPad(),
    input = new Input(),
    I = {},
    go = (id) => t.down(1, t.spots[id].x, t.spots[id].y);
  let parries = 0;
  t.on = true;
  input.touch = t;
  now = 5000;
  const frames = (n) => {
    for (; n--; now += 1000 / 60) {
      input.poll();
      input.read(I, { yaw: 0 }, 0, now / 1000);
      parries += +I.parry;
    }
  };
  go("guard");
  frames(20);
  t.move(1, t.spots.attack.x, t.spots.attack.y);
  frames(1);
  t.up(1);
  go("guard");
  frames(6);
  t.up(1);
  frames(20);
  assert.equal(parries, 2);
  assert.ok(t.pad.buttons.every((b) => !b.pressed));
});
test("a launcher that hits nobody is not followed into the air", () => {
  for (const leg of [0.06, 0.12]) {
    const { did } = slide(["guard", "attack", "jump", "attack"], {
      leg,
      near: 30,
    });
    assert.deepEqual(did, ["upper"], `${leg}`);
  }
  // Slow enough to have seen it miss, Jump is a jump again.
  order(
    slide(["guard", "attack", "jump"], { near: 30, rest: 0.2, leg: 0.7 }).did,
    ["upper", "up"],
    "slow",
  );
});
test("Dash or Guard under another finger ends a slide", () => {
  for (const [way, sign] of [
    ["dash", "dodge"],
    ["guard", null],
  ]) {
    const all = [];
    const { did } = slide(["guard", "attack", "jump", "attack"], {
      leg: 0.06,
      also: (t, time) => {
        if (time > 0.24 && !all.length)
          (all.push(1), t.down(2, t.spots[way].x, t.spots[way].y));
        if (time > 0.3 && all.length === 1) (all.push(2), t.up(2));
      },
    });
    assert.ok(!did.includes("up") && !did.includes("airLight"), did.join());
    if (sign) assert.ok(did.includes(sign), did.join());
  }
});
test("an edge that is only brushed is not a button", () => {
  const t = new TouchPad(),
    { x, y, r } = t.spots.jump;
  t.down(1, t.spots.attack.x, t.spots.attack.y);
  t.move(1, x + r * (TOUCH.enter + 0.08), y);
  assert.deepEqual(t.fingers.get(1).path, ["attack"]);
  t.move(1, x + r * (TOUCH.enter - 0.08), y);
  assert.deepEqual(t.fingers.get(1).path, ["attack", "jump"]);
});

// From the middle of one button straight over another to a third.
function cross(seconds, stay = 0) {
  const t = new TouchPad(),
    a = t.spots.guard,
    b = t.spots.dash,
    way = Math.hypot(b.x - a.x, b.y - a.y),
    to = [a.x + (b.x - a.x) * 2.2, a.y + (b.y - a.y) * 2.2];
  now = 5000;
  t.down(1, a.x, a.y);
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    now += (seconds * 1000) / steps;
    const u = Math.min(i / steps, stay ? 1 / 2.2 : 1);
    t.move(1, a.x + (to[0] - a.x) * u, a.y + (to[1] - a.y) * u);
  }
  if (stay) ((now += stay * 1000), t.read());
  return { path: t.fingers.get(1).path, way };
}
test("a button that is shot across does not count, one that is stayed on does", () => {
  assert.ok(!cross(0.08).path.includes("dash"), "straight over it");
  assert.ok(cross(0.5).path.includes("dash"), "slowly");
  assert.ok(cross(0.08, 0.05).path.includes("dash"), "and there it stays");
});
test("slides can be off, easy or strict, and the hands can change", () => {
  const t = new TouchPad(),
    { x, y, r } = t.spots.jump,
    reach = (v, d) => {
      t.reach = v;
      t.fingers.clear();
      t.down(1, t.spots.attack.x, t.spots.attack.y);
      t.move(1, x + r * d, y);
      return t.fingers.get(1).path.includes("jump");
    };
  assert.deepEqual([reach(1, 0.8), reach(1, 0.95)], [true, false]);
  assert.deepEqual([reach(1.2, 0.95), reach(0.78, 0.8)], [true, false]);
  assert.equal(reach(0, 0), false);
  const was = { ...t.spots },
    pause = t.spots.pause.x;
  t.setHand(true);
  assert.equal(t.spots.pause.x, pause);
  for (const id of ["attack", "jump", "guard", "dash"])
    assert.ok(Math.abs(t.spots[id].x + was[id].x - 844) < 1e-6, id);
  t.fingers.clear();
  t.down(2, 700, 300);
  assert.equal(t.fingers.get(2).what, "stick");
  t.down(3, 400, 100);
  assert.equal(t.fingers.get(3).what, "look");
});
