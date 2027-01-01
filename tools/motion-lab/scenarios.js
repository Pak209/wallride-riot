// What the lab plays. Each scenario is a player at the controls: `play` is a
// generator that works them and yields the seconds to wait, or a test to wait
// for. `t.me` is the skater under test, `t.foe` the other one (only there with
// `foe: true`). `t.mark()` starts the film's clock.
//   film     seconds from the mark to look at: [from, to]
//   subject  "foe" if it is the other skater that is to be looked at
//   view     "follow": the camera turns with the skater; otherwise it stands
//   strike   the move being tested: the film is timed by its phases
//   who      only for these skaters
import { LANE, EDGE } from "./stage.js";
import { armed } from "./weapons.js";
const { PI } = Math;
export const SCENARIOS = [];
const add = (name, group, o) => SCENARIOS.push({ name, group, ...o });

// ------------------------------------------------------------- skating
add("idle", "move", {
  film: [0, 2.4],
  *play({ me }) {
    me.at(0, 0);
    yield 0.6;
    this.mark();
    yield 2.6;
  },
});
add("start", "move", {
  film: [-0.05, 1.1],
  *play({ me }) {
    me.at(0, -10);
    yield 0.6;
    this.mark();
    me.go(0);
    yield 1.3;
  },
});
for (const v of [6, 12, 18, 24])
  add("cruise" + v, "move", {
    film: [0, 1.4],
    steady: true,
    *play({ me }) {
      me.at(0, -55, 0, v);
      me.pace(v, v > 20);
      me.go(0);
      yield 1.2;
      this.mark();
      yield 2;
    },
  });
for (const [name, way] of [
  ["Left", 1],
  ["Right", -1],
]) {
  add("carve" + name, "move", {
    film: [0, 1.6],
    view: "follow",
    *play({ me }) {
      me.at(-way * 10, -10, 0, 12);
      me.pace(12);
      me.go(0);
      yield 0.8;
      this.mark();
      me.go(0, way * 0.9);
      yield 1.8;
    },
  });
  add("carveHard" + name, "move", {
    film: [0, 1.4],
    view: "follow",
    *play({ me }) {
      me.at(-way * 10, -10, 0, 16);
      me.pace(16);
      me.go(0);
      yield 0.8;
      this.mark();
      me.go(0, way * 2.2);
      yield 1.6;
    },
  });
  // Most bends of a match are ridden like this one, with boost.
  add("carveFast" + name, "move", {
    film: [0, 2],
    view: "follow",
    *play({ me }) {
      me.at(-way * 12, -54, 0, 25);
      me.pace(25, true);
      me.go(0);
      yield 0.8;
      this.mark();
      me.go(0, way * 1.32);
      yield 2.4;
    },
  });
  add("turn90" + name, "move", {
    film: [-0.05, 0.85],
    *play({ me }) {
      me.at(-way * 6, -20, 0, 12);
      me.pace(12);
      me.go(0);
      yield 1.2;
      this.mark();
      me.go((way * PI) / 2);
      yield 1.2;
    },
  });
  add("slide" + name, "move", {
    film: [-0.05, 1.35],
    *play({ me }) {
      // Far enough over that the way out does not end on the kerb.
      me.at(-way * 9, -20, 0, 16);
      me.pace(16);
      me.go(0);
      yield 1;
      this.mark();
      me.hold("guard");
      me.go(way * 1.1);
      yield 0.75;
      me.drop("guard");
      yield 0.8;
    },
  });
}
add("sCurve", "move", {
  film: [0, 2],
  *play({ me }) {
    me.at(0, -40, 0, 13);
    me.pace(13);
    me.go(0);
    yield 0.8;
    this.mark();
    for (const s of [1, -1, 1, -1]) {
      me.go(s * 0.55);
      yield 0.5;
    }
  },
});
add("turnRound", "move", {
  film: [-0.05, 0.95],
  *play({ me }) {
    me.at(0, -20, 0, 12);
    me.pace(12);
    me.go(0);
    yield 1.2;
    this.mark();
    me.go(PI);
    yield 1.2;
  },
});
add("letGo", "move", {
  film: [-0.05, 1.9],
  *play({ me }) {
    me.at(0, -40, 0, 14);
    me.pace(14);
    me.go(0);
    yield 1;
    this.mark();
    me.rest();
    yield 2;
  },
});
add("brake", "move", {
  film: [-0.05, 1.3],
  *play({ me }) {
    me.at(0, -40, 0, 14);
    me.pace(14);
    me.go(0);
    yield 1;
    this.mark();
    me.rest();
    me.hold("guard");
    yield 1.1;
    me.drop("guard");
    yield 0.6;
  },
});
add("boost", "move", {
  film: [-0.05, 1.2],
  *play({ me }) {
    me.at(0, -50, 0, 12);
    me.go(0);
    yield 1;
    this.mark();
    me.hold("boost");
    yield 1.1;
    me.drop("boost");
    yield 0.5;
  },
});

// ------------------------------------------------------------- in the air
const runUp = (me, x, v, before, extra) => {
  me.at(x, EDGE - v * before - (extra || 0), 0, v);
  me.pace(v, v > 20);
  me.go(0);
};
add("jumpTap", "air", {
  film: [-0.05, 0.9],
  *play({ me }) {
    runUp(me, 0, 10, 2);
    yield 1;
    this.mark();
    me.tap("jump");
    yield 1.2;
  },
});
add("jumpHeld", "air", {
  film: [-0.05, 1.15],
  *play({ me }) {
    runUp(me, 0, 10, 2);
    yield 1;
    this.mark();
    me.tap("jump", 0.8);
    yield 1.5;
  },
});
add("jumpStand", "air", {
  film: [-0.05, 1.15],
  *play({ me }) {
    me.at(0, 0);
    yield 0.6;
    this.mark();
    me.tap("jump", 0.8);
    yield 1.5;
  },
});
add("leap", "air", {
  film: [-0.05, 2.1],
  *play({ me }) {
    runUp(me, 0, 15, 3);
    me.hold("boost");
    yield 0.8;
    this.mark();
    me.tap("jump", 1);
    yield 2.6;
  },
});
add("airDash", "air", {
  film: [-0.05, 1],
  *play({ me }) {
    runUp(me, 0, 12, 3);
    yield 0.8;
    me.tap("jump", 0.3);
    yield 0.3;
    this.mark();
    me.tap("jump");
    yield 1.2;
  },
});
add("grab", "air", {
  film: [0, 1.2],
  *play({ me }) {
    runUp(me, LANE.ramp, 15, 1);
    me.a.flow = 4;
    me.a.flowT = 9;
    yield () => me.a.mode === "air";
    this.mark();
    yield 1.5;
  },
});
add("ramp", "air", {
  film: [-0.35, 1.3],
  *play({ me }) {
    runUp(me, LANE.ramp, 14, 1);
    yield () => me.a.mode === "air";
    this.mark();
    yield 1.6;
  },
});
add("hill", "move", {
  film: [0, 3],
  *play({ me }) {
    runUp(me, LANE.hill, 11, 0.6);
    yield 0.4;
    this.mark();
    yield 3.2;
  },
});
add("kerb", "move", {
  film: [-0.1, 0.9],
  *play({ me }) {
    runUp(me, LANE.kerb, 10, 0.7);
    yield () => me.a.z > -0.4;
    this.mark();
    yield 1.6;
  },
});
for (const [name, x] of [
  ["1", LANE.drop1],
  ["3", LANE.drop3],
  ["5", LANE.drop5],
  ["8", LANE.drop8],
])
  add("land" + name, "air", {
    film: [-0.3, 0.75],
    *play({ me }) {
      runUp(me, x, 9, 1);
      yield () => me.a.mode === "air";
      yield () => me.a.mode === "ground";
      this.mark();
      yield 1.1;
    },
  });
for (const [name, x] of [
  ["Left", LANE.wallLeft],
  ["Right", LANE.wallRight],
]) {
  const s = name === "Left" ? -1 : 1;
  add("wall" + name, "air", {
    film: [-0.15, 2.4],
    *play({ me }) {
      me.at(x + s * 0.7, -40, 0, 15);
      me.pace(15);
      me.go(0);
      yield 0.5;
      me.go(-s * 0.25);
      // A short tap, and the ride goes on without hands. A second press or a
      // longer hold would end it in a kick.
      me.tap("jump", 0.05);
      yield () => me.a.mode === "wall";
      this.mark();
      me.go(0);
      yield 2.6;
    },
  });
  add("wallKick" + name, "air", {
    film: [-0.25, 1.2],
    *play({ me }) {
      me.at(x + s * 0.7, -40, 0, 15);
      me.pace(15);
      me.go(-s * 0.25);
      me.hold("jump");
      yield () => me.a.mode === "wall";
      me.go(0);
      yield 0.45;
      // Letting go is the kick.
      me.drop("jump");
      yield () => me.a.kickT > 0;
      this.mark();
      yield 1.3;
    },
  });
}
add("climb", "air", {
  film: [-0.15, 1.3],
  *play({ me }) {
    me.at(LANE.wallLeft - 8, 0, PI / 2, 11);
    me.pace(11);
    me.go(PI / 2);
    yield 0.4;
    me.hold("jump");
    yield () => me.a.mode === "wall";
    this.mark();
    yield 0.7;
    me.drop("jump");
    yield 0.9;
  },
  axis: PI / 2,
});
add("vault", "air", {
  film: [-0.5, 0.9],
  *play({ me }) {
    runUp(me, LANE.vault, 15, 0.8);
    me.hold("jump");
    yield () => me.a.mode === "wall";
    me.drop("jump");
    yield () => me.a.mode === "air" || me.a.mode === "ground";
    this.mark();
    yield 1.2;
  },
});
add("grind", "air", {
  film: [-0.3, 1.8],
  *play({ me }) {
    runUp(me, LANE.rail, 13, 0.9);
    yield () => me.a.z > -3.4;
    me.tap("jump", 0.1);
    yield () => me.a.mode === "grind";
    this.mark();
    yield 1.2;
    me.go(0.5); // or it would snap back on
    me.tap("jump", 0.3);
    yield 1;
  },
});

add("jump16", "air", {
  film: [-0.05, 1.15],
  *play({ me }) {
    runUp(me, 0, 16, 2);
    yield 1;
    this.mark();
    me.tap("jump", 0.8);
    yield 1.5;
  },
});
add("jumpAgain", "air", {
  film: [-0.1, 1.5],
  *play({ me }) {
    runUp(me, 0, 12, 2);
    yield 0.7;
    me.tap("jump", 0.8);
    yield () => me.a.mode === "air";
    yield () => me.a.mode === "ground";
    this.mark();
    yield 0.08;
    me.tap("jump", 0.8);
    yield 1.6;
  },
});
// Comes down and stays where it is.
add("land3Stop", "air", {
  film: [-0.3, 1.2],
  *play({ me }) {
    runUp(me, LANE.drop3, 6, 0.8);
    yield () => me.a.mode === "air";
    me.rest();
    yield () => me.a.mode === "ground";
    this.mark();
    yield 1.4;
  },
});
add("pad", "air", {
  film: [-0.1, 1.9],
  *play({ me }) {
    runUp(me, LANE.pad, 12, 0.9);
    yield () => me.a.mode === "air";
    this.mark();
    yield 2;
  },
});
for (const [name, x] of [
  ["Left", LANE.wallLeft],
  ["Right", LANE.wallRight],
]) {
  const s = name === "Left" ? -1 : 1;
  // Rides on until there is no more wall.
  add("wallEnd" + name, "air", {
    film: [-0.3, 1.2],
    *play({ me }) {
      me.at(x + s * 0.7, 33, 0, 15);
      me.pace(15);
      me.go(-s * 0.25);
      me.tap("jump", 0.05);
      yield () => me.a.mode === "wall";
      me.go(0);
      yield () => me.a.mode === "air";
      this.mark();
      yield 1.4;
    },
  });
}
// Up a wall and off it, over backwards.
add("kickBack", "air", {
  film: [-0.2, 1.4],
  *play({ me }) {
    me.at(LANE.wallLeft - 8, 0, PI / 2, 11);
    me.pace(11);
    me.go(PI / 2);
    yield 0.4;
    me.hold("jump");
    yield () => me.a.mode === "wall";
    yield 0.3;
    me.drop("jump");
    yield () => me.a.kickT > 0;
    this.mark();
    yield 1.5;
  },
  axis: PI / 2,
});
// The same with the stick pulled back: right away from it, over and down.
add("kickAway", "air", {
  film: [-0.2, 1.5],
  *play({ me }) {
    me.at(LANE.wallLeft - 8, 0, PI / 2, 11);
    me.pace(11);
    me.go(PI / 2);
    yield 0.4;
    me.hold("jump");
    yield () => me.a.mode === "wall";
    yield 0.2;
    me.go(-PI / 2);
    me.drop("jump");
    yield () => me.a.kickT > 0;
    this.mark();
    yield 1.6;
  },
  axis: PI / 2,
});
add("railEnd", "air", {
  film: [-0.4, 1.1],
  *play({ me }) {
    me.at(LANE.rail, 20, 0, 15);
    me.pace(15);
    me.go(0);
    yield 0.05;
    me.tap("jump", 0.1);
    yield () => me.a.mode === "grind";
    yield () => me.a.mode === "air";
    this.mark();
    yield 1.2;
  },
});

// A turn over a pad that something comes in between of, a third of the way: a
// dash, a blow of his own, one that hits him.
const CUT = {
  Dash: (me) => me.tap("jump"),
  Blow: (me) => me.tap("light"),
  Hit: (me) =>
    Object.assign(me.a, {
      stun: 0.4,
      stunMax: 0.4,
      hurtSide: 0.6,
      vx: 3,
      vz: me.a.vz * 0.3,
    }),
};
for (const [name, cut] of Object.entries(CUT))
  add("pad" + name, "air", {
    film: [-0.1, 1.5],
    *play({ me }) {
      runUp(me, LANE.pad, 12, 0.9);
      yield () => me.a.mode === "air";
      this.mark();
      yield 0.36;
      cut(me);
      yield 1.6;
    },
  });
// And the same in the deepest of a landing, on a wall and on a rail. (The button
// of a dash is a jump there, and off a wall a kick: those are filmed already.)
for (const [name, base, wait] of [
  ["land8", "land8", 0.1],
  ["wall", "wallRight", 0.4],
  ["rail", "grind", 0.4],
])
  for (const [how, cut] of Object.entries(CUT)) {
    if (how === "Dash") continue;
    const { play } = SCENARIOS.find((q) => q.name === base);
    add(name + how, "air", {
      film: [-0.05, 1],
      *play(cast) {
        const it = play.call(this, cast);
        let on = it.next();
        // Up to the mark it is the same as without.
        while (!on.done && this.zero == null) {
          yield on.value;
          on = it.next();
        }
        yield wait;
        cut(cast.me);
        yield 1.4;
      },
    });
  }
// With something in his hands, and off the ground.
for (const [gear, name, base] of [
  ["BAT", "batPad", "pad"],
  ["BAT", "batWall", "wallRight"],
  ["BAT", "batRail", "grind"],
  ["STICK", "stickJump", "jumpHeld"],
  ["BOOMERANG", "discWall", "wallLeft"],
  ["SLINGSHOT", "slingLand", "land8"],
  ["BAT", "batLand", "land8"],
  ["STICK", "stickLand", "land8"],
  ["BOOMERANG", "discLand", "land8"],
]) {
  const { film, play } = SCENARIOS.find((q) => q.name === base);
  add(name, "tool", {
    film,
    *play(cast) {
      cast.me.gear(gear);
      yield* play.call(this, cast);
    },
  });
}

// ------------------------------------------------------------- blows
// `from`: how far apart they are when the button goes down, standing, at 8 and
// at 16 m/s. A blow with a target closes in by itself.
const RUN = [0, 8, 16],
  NEAR = [3, 4.2, 6];
function strike(name, move, o) {
  RUN.forEach((v, k) =>
    add(name + (v ? "@" + v : ""), "blow", {
      foe: true,
      strike: move,
      film: o.film,
      who: o.who,
      *play(t) {
        const { me, foe } = t,
          from = (o.from || NEAR)[k];
        foe.at(0, 0, PI);
        if (v) {
          me.at(0, -from - v * 0.9, 0, v);
          me.pace(v);
          me.go(0);
        } else me.at(0, -from);
        if (o.gear) me.gear(o.gear);
        if (o.ready) o.ready(me, foe);
        if (v) yield () => me.a.z > -from - v * (o.early || 0) - v / 60;
        else yield 0.6;
        yield* o.press(me, foe, t);
        yield o.after ?? 0.7;
      },
    }),
  );
}
const press = (k, hold) =>
  function* (me, foe, t) {
    t.mark();
    me.tap(k, hold);
  };
const THIRD = ["light3Kiri", "light3Bo", "light3Juno", "light3Vale"],
  SPECIAL = ["weave", "shove", "sweep", "twist"];
// Lights one after another, each pressed as the last one lands.
function* lights(me, n) {
  const swings = () =>
    me.take.events.filter((e) => e.type === "swing" && e.a === me.a.id).length;
  for (let i = 0; i < n; i++) {
    const was = swings();
    me.tap("light", 0.04);
    yield () => swings() > was;
    yield () => me.a.landed || !me.a.move;
  }
}
strike("light1", "light1", { press: press("light") });
strike("light2", "light2", {
  *press(me, foe, t) {
    yield* lights(me, 1);
    t.mark();
    me.tap("light");
  },
});
THIRD.forEach((id, i) =>
  strike(id, id, {
    who: [i],
    *press(me, foe, t) {
      yield* lights(me, 2);
      t.mark();
      me.tap("light");
    },
  }),
);
// The styles: each tier and path, and the finisher after it.
[
  ["slip", 0, 1, 0],
  ["slipFast", 0, 2, 0],
  ["circuit", 0, 3, 0],
  ["barge", 1, 1, 0],
  ["wreck", 1, 2, 0],
  ["bulwark", 1, 2, 1],
  ["demolish", 1, 3, 1],
  ["lift", 2, 1, 0],
  ["whirl", 2, 2, 0],
  ["skyfall", 2, 3, 0],
  ["fake", 3, 1, 0],
  ["fakeShow", 3, 2, 0],
  ["fakeSmoke", 3, 2, 1],
  ["curtain", 3, 3, 1],
].forEach(([id, who, style, way]) =>
  strike(id, id, {
    who: [who],
    *press(me, foe, t) {
      Object.assign(me.a, { style, way });
      yield* lights(me, 1);
      if (style < 3) t.mark();
      me.tap("guard", 0.04);
      if (style < 3) return;
      yield () => me.a.move?.style === "on";
      yield () => me.a.landed || !me.a.move;
      t.mark();
      me.tap("light", 0.04);
    },
    after: 1.1,
  }),
);
strike("side", "side", {
  *press(me, foe, t) {
    // Only the classic keys, which steer, can do this one.
    me.input.modern = false;
    me.rest();
    me.hold("left");
    t.mark();
    me.tap("light");
    yield 0.05;
    me.drop("left");
  },
});
strike("heavy", "heavy", { press: press("heavy"), after: 0.9 });
strike("heavyFull", "heavy", {
  *press(me, foe, t) {
    t.mark();
    me.tap("heavy", 1.2);
    yield () => me.a.charge >= 1 || !me.a.move;
  },
  after: 0.9,
});
strike("upper", "upper", {
  *press(me, foe, t) {
    yield* lights(me, 2);
    t.mark();
    me.tap("heavy");
  },
  after: 1,
});
add("shoulder", "blow", {
  foe: true,
  strike: "shoulder",
  *play({ me, foe }) {
    foe.at(0, 0, PI);
    me.at(0, -26, 0, 22);
    me.pace(22, true);
    me.go(0);
    yield () => me.a.z > -5;
    this.mark();
    me.tap("light");
    yield 0.9;
  },
});
for (const v of [0, 8])
  add("airString" + (v ? "@8" : ""), "blow", {
    foe: true,
    strike: "airLight",
    film: [-0.1, 1.3],
    *play({ me, foe }) {
      // Up with a launcher, two kicks, then the spike.
      foe.at(0, 0, PI);
      me.at(0, -3 - v * 0.9, 0, v);
      if (v) (me.pace(v), me.go(0));
      yield v ? 0.8 : 0.6;
      me.hold("guard");
      yield 0.2;
      me.tap("heavy");
      yield () => me.a.move?.id === "upper" && me.a.landed;
      me.drop("guard");
      yield 0.06;
      me.tap("jump");
      yield () => me.a.mode === "air" && !me.a.move;
      yield 0.05;
      this.mark();
      yield* lights(me, 3);
      yield 1.2;
    },
  });
strike("dive", "dive", {
  from: [3.5, 5, 7],
  *press(me, foe, t) {
    me.tap("jump", 0.3);
    yield 0.26;
    t.mark();
    me.tap("heavy");
  },
  after: 1.1,
});
add("slam", "blow", {
  foe: true,
  strike: "slam",
  *play({ me, foe }) {
    // Too far off to be hit on the way down: the ground takes it.
    foe.at(0, 0, PI);
    me.at(0, -9);
    yield 0.6;
    me.tap("jump", 0.4);
    yield 0.35;
    this.mark();
    me.tap("heavy");
    yield 1.3;
  },
});
add("elbow", "blow", {
  foe: true,
  strike: "elbow",
  *play({ me, foe }) {
    // Off the wall and straight into somebody who jumps up beside it.
    foe.at(LANE.wallLeft - 4.1, -13.6, PI / 2);
    me.at(LANE.wallLeft - 0.7, -20, 0, 15);
    me.pace(15);
    me.go(0);
    me.hold("jump");
    yield 0.08;
    foe.hold("jump");
    yield 0.08;
    me.go(-0.7);
    me.drop("jump");
    yield () => me.a.kickT > 0;
    yield 0.05;
    this.mark();
    me.tap("light");
    yield 1;
  },
});
add("crescent", "blow", {
  foe: true,
  strike: "crescent",
  *play({ me, foe }) {
    foe.at(0, 0, PI);
    me.at(0, -20, 0, 15);
    me.pace(15);
    me.go(0);
    yield 0.4;
    me.hold("guard");
    me.go(0.6);
    yield () => me.a.z > -7;
    this.mark();
    me.go(Math.atan2(-me.a.x, -me.a.z));
    me.tap("light");
    me.drop("guard");
    yield 0.9;
  },
});
add("counter", "blow", {
  foe: true,
  strike: "counter",
  *play({ me, foe }) {
    foe.at(0, 0, PI);
    me.at(0, -2.4);
    yield 0.6;
    foe.go(PI);
    foe.tap("heavy");
    yield () => foe.a.move && foe.a.mt > foe.a.move.w - 0.06;
    me.tap("guard", 0.05);
    yield () => me.a.counter > 0;
    yield 0.2;
    this.mark();
    me.tap("light");
    yield 1;
  },
});
add("finisher", "blow", {
  foe: true,
  strike: "finisher",
  *play({ me, foe }) {
    foe.at(0, 0, PI);
    me.at(0, -3);
    foe.a.hp = 30;
    yield 0.6;
    yield* lights(me, 2);
    foe.a.hp = Math.min(foe.a.hp, 20);
    this.mark();
    me.tap("heavy");
    yield 1.6;
  },
});
strike("spin", "spin", { press: press("spin") });
SPECIAL.forEach((id, i) =>
  strike(id, id, { who: [i], press: press("special"), after: 1.1 }),
);
// The string into each ending, as one film.
add("string3", "blow", {
  foe: true,
  strike: "light1",
  film: [-0.05, 1.3],
  *play({ me, foe }) {
    foe.at(0, 0, PI);
    me.at(0, -3);
    yield 0.6;
    this.mark();
    yield* lights(me, 3);
    yield 1.1;
  },
});
add("stringUpper", "blow", {
  foe: true,
  strike: "light1",
  film: [-0.05, 1.3],
  *play({ me, foe }) {
    foe.at(0, 0, PI);
    me.at(0, -3);
    yield 0.6;
    this.mark();
    yield* lights(me, 2);
    me.tap("heavy");
    yield 1.1;
  },
});
add("stringHeavy", "blow", {
  foe: true,
  strike: "light1",
  film: [-0.05, 1.4],
  *play({ me, foe }) {
    foe.at(0, 0, PI);
    me.at(0, -3);
    yield 0.6;
    this.mark();
    yield* lights(me, 1);
    me.tap("heavy");
    yield 1.2;
  },
});
// The practice enemy winds up at half speed.
for (const k of ["light", "heavy"])
  add("slow" + k[0].toUpperCase() + k.slice(1), "blow", {
    foe: true,
    strike: k === "light" ? "light1" : "heavy",
    build: { windup: 0.5 },
    *play({ me, foe }) {
      foe.at(0, 0, PI);
      me.at(0, -3);
      yield 0.6;
      this.mark();
      me.tap(k);
      yield 1.3;
    },
  });

// ------------------------------------------------------------- weapons
// These have no target to close in on: the distance is what it is.
const TOOLS = { KNUCKLES: "knuckle", BAT: "bat", STICK: "stick" };
for (const gear of ["BAT", "STICK", "KNUCKLES", "BOOMERANG", "SLINGSHOT"]) {
  const low = gear.toLowerCase();
  add("carry-" + low, "tool", {
    film: [0, 2.2],
    *play({ me }) {
      me.at(0, -40);
      me.gear(gear);
      yield 0.8;
      this.mark();
      yield 0.6;
      me.pace(12);
      me.go(0);
      yield 1.8;
    },
  });
}
for (const [gear, id] of Object.entries(TOOLS)) {
  const close = gear === "KNUCKLES",
    from = close ? NEAR : [2.2, 2.6, 3.2];
  strike(id, id, { gear, from, press: press("gear"), after: 0.8 });
  strike(id + "Heavy", id + "Heavy", {
    gear,
    from: close ? NEAR : [2.4, 4.6, 7],
    press: press("heavy"),
    after: 0.9,
  });
}
add("toss", "tool", {
  foe: true,
  strike: "toss",
  film: [-0.05, 1.3],
  *play({ me, foe }) {
    foe.at(0, 0, PI);
    me.at(0, -9);
    me.gear("BOOMERANG");
    yield 0.6;
    this.mark();
    me.tap("gear");
    yield () => me.a.catchT > 0;
    yield 0.6;
  },
});
add("toss@12", "tool", {
  foe: true,
  strike: "toss",
  film: [-0.05, 1.3],
  *play({ me, foe }) {
    foe.at(3, 10, PI);
    me.at(0, -22, 0, 12);
    me.gear("BOOMERANG");
    me.pace(12);
    me.go(0);
    yield 0.8;
    this.mark();
    me.tap("gear");
    yield () => me.a.catchT > 0;
    yield 0.6;
  },
});
for (const v of [0, 12])
  add("sling" + (v ? "@12" : ""), "tool", {
    foe: true,
    strike: "sling",
    *play({ me, foe }) {
      foe.at(0, 0, PI);
      me.at(0, -9 - v, 0, v);
      me.gear("SLINGSHOT");
      if (v) (me.pace(v), me.go(0));
      yield 0.6;
      this.mark();
      me.tap("gear");
      yield 0.7;
    },
  });
for (const kind of ["MEDKIT", "ENERGY", "TURBO", "SHIELD", "RAGE"])
  add("use-" + kind.toLowerCase(), "tool", {
    film: [-0.05, 0.95],
    *play({ me }) {
      me.at(0, -40, 0, 11);
      me.pace(11);
      me.go(0);
      me.a.hp = 50;
      me.bag(kind);
      yield 0.8;
      this.mark();
      me.tap("item");
      yield 1.1;
    },
  });

armed(add, runUp);

// ------------------------------------------------------------- defence
add("guard", "fight", {
  film: [-0.05, 1.1],
  *play({ me }) {
    me.at(0, 0);
    yield 0.6;
    this.mark();
    me.hold("guard");
    yield 0.8;
    me.drop("guard");
    yield 0.6;
  },
});
add("block", "fight", {
  foe: true,
  film: [-0.25, 0.7],
  *play({ me, foe }) {
    me.at(0, 0);
    foe.at(0, 3, PI);
    me.hold("guard");
    yield 0.8;
    foe.tap("light");
    yield () => this.saw("block");
    this.mark();
    yield 0.9;
  },
});
for (const [name, early] of [
  ["parry", 0.11],
  ["perfect", 0.04],
])
  add(name, "fight", {
    foe: true,
    film: [-0.2, 0.7],
    *play({ me, foe }) {
      me.at(0, 0);
      foe.at(0, 3, PI);
      yield 0.6;
      foe.tap("heavy");
      yield () => foe.a.move && foe.a.mt > foe.a.move.w - early - 0.017;
      me.tap("guard", 0.05);
      yield () => this.saw("parry") || this.saw("perfect");
      this.mark();
      yield 1;
    },
  });
for (const [name, yaw] of [
  ["Left", PI / 2],
  ["Right", -PI / 2],
  ["Back", PI],
  ["Ahead", 0],
])
  add("dodge" + name, "fight", {
    film: [-0.05, 0.75],
    *play({ me }) {
      me.at(0, -10, 0, 8);
      me.pace(8);
      me.go(0);
      yield 0.8;
      this.mark();
      me.input.up("KeyW");
      me.cam = yaw;
      me.input.down("KeyW");
      me.tap("dodge");
      yield 0.05;
      me.go(0);
      yield 0.9;
    },
  });

// ------------------------------------------------------------- being hit
// `me` is the one who is hit. The number is where the blow comes from.
const SIDES = { Front: 0, Back: PI, Left: PI / 2, Right: -PI / 2 };
for (const [side, yaw] of Object.entries(SIDES))
  for (const k of ["light", "heavy"])
    add("hurt" + (k === "light" ? "Light" : "Heavy") + side, "hurt", {
      foe: true,
      film: [-0.1, k === "light" ? 0.7 : 1.5],
      *play({ me, foe }) {
        me.at(0, 0, -yaw);
        foe.at(0, 3, PI);
        yield 0.6;
        foe.tap(k);
        yield () => this.saw("hit");
        this.mark();
        yield k === "light" ? 1 : 1.9;
      },
    });
add("juggled", "hurt", {
  foe: true,
  film: [-0.1, 2.2],
  *play({ me, foe }) {
    me.at(0, 0);
    foe.at(0, 3, PI);
    yield 0.6;
    foe.hold("guard");
    yield 0.2;
    foe.tap("heavy");
    yield () => this.saw("hit");
    this.mark();
    foe.drop("guard");
    yield 0.06;
    foe.tap("jump");
    yield () => foe.a.mode === "air" && !foe.a.move;
    yield 0.05;
    yield* lights(foe, 3);
    yield 2;
  },
});
add("knockdown", "hurt", {
  foe: true,
  film: [-0.1, 1.7],
  *play({ me, foe }) {
    me.at(0, -8, 0, 10);
    me.pace(10);
    me.go(0);
    foe.at(0, 3, PI);
    foe.gear("BAT");
    yield () => me.a.z > -4.6;
    foe.tap("heavy");
    yield () => this.saw("hit");
    me.rest();
    this.mark();
    yield 2.2;
  },
});
add("splat", "hurt", {
  foe: true,
  film: [-0.05, 1.5],
  axis: PI / 2,
  *play({ me, foe }) {
    me.at(LANE.wallLeft - 4.5, 0, -PI / 2);
    foe.at(LANE.wallLeft - 7.5, 0, PI / 2);
    yield 0.6;
    foe.tap("heavy", 1.2);
    yield () => this.saw("splat");
    this.mark();
    yield 1.8;
  },
});
add("ko", "hurt", {
  foe: true,
  film: [-0.25, 1.9],
  *play({ me, foe }) {
    me.at(0, 0);
    foe.at(0, 3, PI);
    me.a.hp = 5;
    yield 0.6;
    foe.tap("heavy");
    yield () => this.saw("ko");
    this.mark();
    yield 1.6;
  },
});
add("victory", "fight", {
  film: [-0.05, 1.8],
  *play({ me }) {
    me.at(0, -20, 0, 10);
    me.pace(10);
    me.go(0);
    yield 0.8;
    this.mark();
    me.rest();
    // The rules stand still from here on, as they do in the game.
    this.sim.over = true;
    me.a.victory = true;
    yield 2;
  },
});
// The blow that wins a match, and what comes of it.
add("victoryBlow", "fight", {
  foe: true,
  film: [-0.25, 2.4],
  *play({ me, foe }) {
    me.at(0, -9, 0, 9);
    me.pace(9);
    me.go(0);
    foe.at(0, 3, PI);
    foe.a.hp = 5;
    yield () => me.a.z > -1.2;
    me.tap("heavy");
    yield () => this.saw("ko");
    this.sim.over = true;
    me.a.victory = true;
    this.mark();
    yield 3;
  },
});

// ------------------------------------------------------------- hit, and more
// What the scenarios above leave out: hits at speed, one after another, one's
// own blow beaten aside, blocking while rolling, slopes, edges and walls.
for (const v of [8, 16])
  for (const k of ["light", "heavy"])
    add(`hurt${k === "light" ? "Light" : "Heavy"}Front@${v}`, "hurt", {
      foe: true,
      film: [-0.1, k === "light" ? 0.7 : 1.4],
      *play({ me, foe }) {
        me.at(0, -12 - v, 0, v);
        me.pace(v);
        me.go(0);
        foe.at(0, 3, PI);
        yield () => me.a.z > 3 - 2.6 - v * (k === "light" ? 0.09 : 0.24);
        foe.tap(k);
        yield () => this.saw("hit");
        me.rest();
        this.mark();
        yield k === "light" ? 1 : 1.8;
      },
    });
add("hurtHeavyBack@16", "hurt", {
  foe: true,
  film: [-0.1, 1.4],
  *play({ me, foe }) {
    me.at(0, -20, 0, 16);
    me.pace(16);
    me.go(0);
    foe.at(0, -23, 0, 20);
    foe.pace(20, true);
    foe.go(0);
    yield 0.5;
    foe.tap("heavy");
    yield () => this.saw("hit");
    me.rest();
    this.mark();
    yield 1.8;
  },
});
add("hurtString", "hurt", {
  foe: true,
  film: [-0.1, 1.3],
  *play({ me, foe }) {
    me.at(0, 0);
    foe.at(0, 3, PI);
    yield 0.6;
    foe.tap("light");
    yield () => this.saw("hit");
    this.mark();
    yield* lights(foe, 2);
    yield 1.4;
  },
});
add("hurtUpper", "hurt", {
  foe: true,
  film: [-0.1, 2],
  *play({ me, foe }) {
    me.at(0, 0);
    foe.at(0, 3, PI);
    yield 0.6;
    foe.hold("guard");
    yield 0.2;
    foe.tap("heavy");
    yield () => this.saw("hit");
    this.mark();
    foe.drop("guard");
    yield 2.4;
  },
});
for (const [name, early] of [
  ["aside", 0.11],
  ["asidePerfect", 0.04],
])
  add(name, "hurt", {
    foe: true,
    film: [-0.15, 1.25],
    *play({ me, foe }) {
      me.at(0, 0);
      foe.at(0, 3, PI);
      yield 0.6;
      me.tap("heavy");
      yield () => me.a.move && me.a.mt > me.a.move.w - early - 0.017;
      foe.tap("guard", 0.05);
      yield () => this.saw("parry") || this.saw("perfect");
      this.mark();
      yield 1.5;
    },
  });
add("stagger", "hurt", {
  film: [-0.05, 1.9],
  *play({ me }) {
    me.at(0, 0);
    yield 0.6;
    this.mark();
    // As when plating breaks.
    Object.assign(me.a, { stun: 1.5, stunMax: 1.5, hurtSide: PI, vz: -4 });
    yield 2.2;
  },
});
add("block@10", "fight", {
  foe: true,
  film: [-0.25, 0.7],
  *play({ me, foe }) {
    me.at(0, -16, 0, 14);
    me.pace(14);
    me.go(0);
    foe.at(0, 3, PI);
    // The guard brakes him, so it goes up only just before: but not so late
    // that it is a parry.
    yield () => me.a.z > -3.6;
    me.hold("guard");
    yield 0.24;
    foe.tap("light");
    yield () => this.saw("block");
    this.mark();
    yield 0.9;
  },
});
add("blockHeavy", "fight", {
  foe: true,
  film: [-0.25, 0.7],
  *play({ me, foe }) {
    me.at(0, 0, 0.7);
    foe.at(0, 3, PI);
    me.hold("guard");
    yield 0.8;
    foe.tap("heavy");
    yield () => this.saw("block");
    this.mark();
    yield 0.9;
  },
});
add("techRoll", "hurt", {
  foe: true,
  film: [-0.1, 1.2],
  *play({ me, foe }) {
    me.at(0, 0);
    foe.at(0, 3, PI);
    yield 0.6;
    foe.tap("heavy");
    yield () => me.a.down > 0;
    yield 0.05;
    this.mark();
    me.tap("jump");
    yield 1.5;
  },
});
// Knocked out: by a tap, at speed, from behind, into a wall, on a slope and
// off an edge.
const out = (name, o) =>
  add(name, "hurt", {
    foe: true,
    film: [-0.25, 1.9],
    *play(t) {
      const { me } = t;
      o.at(t);
      me.a.hp = 2;
      yield* o.go(t);
      yield () => t.saw("ko");
      t.mark();
      yield 1.6;
    },
  });
out("koLight", {
  at({ me, foe }) {
    me.at(0, 0);
    foe.at(0, 3, PI);
  },
  *go({ foe }) {
    yield 0.6;
    foe.tap("light");
  },
});
out("koBack", {
  at({ me, foe }) {
    me.at(0, 0, PI);
    foe.at(0, 3, PI);
  },
  *go({ foe }) {
    yield 0.6;
    foe.tap("heavy");
  },
});
out("koSpeed", {
  at({ me, foe }) {
    me.at(0, -26, 0, 14);
    me.pace(14);
    me.go(0);
    foe.at(0, 3, PI);
  },
  *go({ me, foe }) {
    yield () => me.a.z > -3.2;
    foe.tap("heavy");
  },
});
// Close to the wall, so that he hits it high up; and one who looks at it.
for (const [name, away, turn] of [
  ["splatNear", 1.7, -1],
  ["splatFace", 4, 1],
])
  add(name, "hurt", {
    foe: true,
    film: [-0.05, 1.5],
    axis: PI / 2,
    *play({ me, foe }) {
      me.at(LANE.wallLeft - away, 0, (turn * PI) / 2);
      foe.at(LANE.wallLeft - away - 2.9, 0, PI / 2);
      yield 0.6;
      foe.tap("heavy", 1.2);
      yield () => this.saw("splat");
      this.mark();
      yield 1.8;
    },
  });
out("koWall", {
  at({ me, foe }) {
    me.at(LANE.wallLeft - 5, 0, -PI / 2);
    foe.at(LANE.wallLeft - 8, 0, PI / 2);
  },
  *go({ foe }) {
    yield 0.6;
    foe.tap("heavy");
  },
});
out("koSlope", {
  at({ me, foe }) {
    me.at(LANE.hill, 7);
    foe.at(LANE.hill, 10, PI);
  },
  *go({ foe }) {
    yield 0.6;
    foe.tap("heavy");
  },
});
out("koEdge", {
  at({ me, foe }) {
    me.at(LANE.drop3, -4, PI);
    foe.at(LANE.drop3, -7, 0);
  },
  *go({ foe }) {
    yield 0.6;
    foe.tap("heavy");
  },
});
