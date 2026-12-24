// More of what is done with something in the hands: strings, held blows, blows
// that miss or meet a guard, slow and broken off ones, and how a weapon is
// carried wherever a skater goes. They all belong to the group "armed".
import { LANE } from "./stage.js";
const { PI } = Math;
const TOOL = { BAT: "bat", STICK: "stick", KNUCKLES: "knuckle" },
  ALL = ["BAT", "STICK", "KNUCKLES", "BOOMERANG", "SLINGSHOT"],
  USED = ["MEDKIT", "ENERGY", "TURBO", "SHIELD", "RAGE"];
export function armed(put, runUp) {
  const add = (name, o) => put(name, "armed", o),
    face = (me, foe, far, gear) => {
      foe.at(0, 0, PI);
      me.at(0, -far);
      me.gear(gear);
    },
    // Presses again and again until the next blow is on.
    next = function* (me, k) {
      const swings = () =>
          me.take.events.filter((e) => e.type === "swing" && e.a === me.a.id)
            .length,
        was = swings();
      for (let i = 0; i < 40 && swings() === was; i++) {
        me.tap(k, 0.02);
        yield 0.035;
      }
    };
  for (const [gear, id] of Object.entries(TOOL)) {
    const near = gear === "KNUCKLES" ? 3 : 2.3,
      far = gear === "KNUCKLES" ? 3 : 2.5;
    // Three light ones, each as soon as it may come.
    add(id + "String", {
      foe: true,
      strike: id,
      film: [-0.05, 1.4],
      *play({ me, foe }) {
        face(me, foe, near, gear);
        yield 0.6;
        this.mark();
        for (let i = 0; i < 3; i++) yield* next(me, "gear");
        yield 1.1;
      },
    });
    // A light one into a heavy one, and a light one after that.
    add(id + "Mix", {
      foe: true,
      strike: id,
      film: [-0.05, 1.9],
      *play({ me, foe }) {
        face(me, foe, near, gear);
        yield 0.6;
        this.mark();
        yield* next(me, "gear");
        yield* next(me, "heavy");
        yield* next(me, "gear");
        yield 1.1;
      },
    });
    add(id + "Full", {
      foe: true,
      strike: id + "Heavy",
      *play({ me, foe }) {
        face(me, foe, far, gear);
        yield 0.6;
        this.mark();
        me.tap("heavy", 1.2);
        yield () => me.a.charge >= 1 || !me.a.move;
        yield 1.1;
      },
    });
    for (const [k, move, wait] of [
      ["", id, 0.8],
      ["Heavy", id + "Heavy", 1.1],
    ]) {
      const go = k ? "heavy" : "gear";
      add(id + k + "Miss", {
        strike: move,
        *play({ me }) {
          me.at(0, 0, 0, 8);
          me.pace(8);
          me.go(0);
          me.gear(gear);
          yield 0.7;
          this.mark();
          me.tap(go);
          yield wait;
        },
      });
      add(id + k + "Guarded", {
        foe: true,
        strike: move,
        *play({ me, foe }) {
          face(me, foe, k ? far : near, gear);
          foe.hold("guard");
          yield 0.6;
          this.mark();
          me.tap(go);
          yield wait;
        },
      });
      // The practice enemy winds up at half speed.
      add(id + k + "Slow", {
        foe: true,
        strike: move,
        build: { windup: 0.5 },
        *play({ me, foe }) {
          face(me, foe, k ? far : near, gear);
          yield 0.6;
          this.mark();
          me.tap(go);
          yield wait + 0.2;
        },
      });
    }
    // Breast to breast, and as far off as it still lands.
    for (const [k, off] of [
      ["Close", 1.15],
      ["Far", gear === "KNUCKLES" ? 3.4 : 4.2],
    ])
      add(id + k, {
        foe: true,
        strike: id,
        *play({ me, foe }) {
          face(me, foe, off, gear);
          yield 0.6;
          this.mark();
          me.tap("gear");
          yield 0.8;
        },
      });
    // Broken off in the middle: he dodges out of the one, is hit in the other.
    add(id + "Cut", {
      foe: true,
      strike: id + "Heavy",
      film: [-0.05, 0.9],
      *play({ me, foe }) {
        face(me, foe, 3, gear);
        yield 0.6;
        this.mark();
        me.tap("heavy");
        yield 0.12;
        foe.tap("light");
        yield 1;
      },
    });
  }
  for (const gear of ALL) {
    const low = gear.toLowerCase(),
      go = (me, x, z, v) => {
        me.at(x, z, 0, v);
        me.pace(v, v > 20);
        me.go(0);
        me.gear(gear);
      };
    add(low + "Sprint", {
      film: [0, 1.4],
      *play({ me }) {
        go(me, 0, -50, 24);
        yield 1;
        this.mark();
        yield 1.5;
      },
    });
    // Slows down hard, stands, sets off again.
    add(low + "Stop", {
      film: [-0.1, 1.9],
      *play({ me }) {
        go(me, 0, -40, 14);
        yield 0.8;
        this.mark();
        me.rest();
        me.hold("guard");
        yield () => me.a.speed < 1;
        me.drop("guard");
        yield 0.7;
        me.go(0);
        yield 1;
      },
    });
    add(low + "Turn", {
      film: [-0.1, 1.5],
      view: "follow",
      *play({ me }) {
        go(me, 0, -40, 14);
        yield 0.8;
        this.mark();
        me.go(0, 3);
        yield 0.75;
        me.go(2.25, -4);
        yield 1;
      },
    });
    add(low + "Slide", {
      film: [-0.1, 1.4],
      *play({ me }) {
        go(me, 0, -40, 18);
        yield 0.8;
        this.mark();
        me.hold("guard");
        me.go(1.1);
        yield 0.75;
        me.drop("guard");
        yield 0.8;
      },
    });
    add(low + "Jump", {
      film: [-0.1, 1.4],
      *play({ me }) {
        go(me, 0, -40, 12);
        yield 0.8;
        this.mark();
        me.tap("jump", 0.25);
        yield () => me.a.mode === "air";
        yield () => me.a.mode === "ground";
        yield 0.7;
      },
    });
    for (const side of ["Left", "Right"])
      add(low + "Wall" + side, {
        film: [-0.2, 1.5],
        *play({ me }) {
          const s = side === "Left" ? -1 : 1;
          go(me, LANE["wall" + side] + s * 0.7, -40, 15);
          yield 0.5;
          me.go(-s * 0.25);
          me.tap("jump", 0.05);
          yield () => me.a.mode === "wall";
          this.mark();
          me.go(0);
          yield 1.7;
        },
      });
    add(low + "Rail", {
      film: [-0.2, 1.4],
      *play({ me }) {
        runUp(me, LANE.rail, 13, 0.9);
        me.gear(gear);
        yield () => me.a.z > -3.4;
        me.tap("jump", 0.1);
        yield () => me.a.mode === "grind";
        this.mark();
        yield 1.5;
      },
    });
    add(low + "Guard", {
      film: [-0.05, 1],
      *play({ me }) {
        me.at(0, 0);
        me.gear(gear);
        yield 0.6;
        this.mark();
        me.hold("guard");
        yield 0.6;
        me.drop("guard");
        yield 0.6;
      },
    });
    add(low + "Dodge", {
      film: [-0.05, 0.8],
      *play({ me }) {
        go(me, 0, -30, 12);
        yield 0.7;
        this.mark();
        me.go(PI / 2);
        me.tap("dodge");
        yield 0.05;
        me.go(0);
        yield 0.9;
      },
    });
    // It comes into the hand on the move, and goes again.
    add(low + "Drawn", {
      film: [-0.05, 1.6],
      *play({ me }) {
        me.at(0, -40, 0, 12);
        me.pace(12);
        me.go(0);
        yield 0.8;
        this.mark();
        me.gear(gear);
        yield 1;
        me.bare();
        yield 0.8;
      },
    });
    // Somebody comes near, stays, and is left behind.
    add(low + "Near", {
      foe: true,
      film: [0, 2.6],
      *play({ me, foe }) {
        foe.at(0, 9, PI, 8);
        foe.pace(8);
        foe.go(PI);
        me.at(0, 0);
        me.gear(gear);
        yield 0.5;
        this.mark();
        yield () => foe.a.z < 3.5;
        foe.rest();
        yield 1.2;
        foe.pace(14);
        foe.go(0.6);
        yield 1.2;
      },
    });
  }
  // The boomerang in the air and at speed, with nobody to hit.
  add("tossAir", {
    foe: true,
    strike: "toss",
    film: [-0.05, 1.5],
    *play({ me, foe }) {
      foe.at(2, 2, PI);
      me.at(0, -12, 0, 8);
      me.pace(8);
      me.go(0);
      me.gear("BOOMERANG");
      yield 0.6;
      me.tap("jump", 0.3);
      yield 0.2;
      this.mark();
      me.tap("gear");
      yield () => me.a.catchT > 0;
      yield 0.7;
    },
  });
  add("tossFar", {
    strike: "toss",
    film: [-0.05, 1.7],
    *play({ me }) {
      me.at(0, -40, 0, 16);
      me.pace(16);
      me.go(0);
      me.gear("BOOMERANG");
      yield 0.8;
      this.mark();
      me.tap("gear");
      yield () => me.a.catchT > 0;
      yield 0.7;
    },
  });
  for (const kind of USED) {
    const low = kind.toLowerCase();
    add("use-" + low + "-still", {
      film: [-0.05, 0.95],
      *play({ me }) {
        me.at(0, 0);
        me.a.hp = 50;
        me.bag(kind);
        yield 0.6;
        this.mark();
        me.tap("item");
        yield 1.1;
      },
    });
    add("use-" + low + "-bat", {
      film: [-0.05, 0.95],
      *play({ me }) {
        me.at(0, -40, 0, 16);
        me.pace(16);
        me.go(0);
        me.a.hp = 50;
        me.gear("BAT");
        me.bag(kind);
        yield 0.8;
        this.mark();
        me.tap("item");
        yield 1.1;
      },
    });
    add("use-" + low + "-air", {
      film: [-0.05, 0.95],
      *play({ me }) {
        me.at(0, -40, 0, 12);
        me.pace(12);
        me.go(0);
        me.a.hp = 50;
        me.bag(kind);
        yield 0.8;
        me.tap("jump", 0.3);
        yield 0.15;
        this.mark();
        me.tap("item");
        yield 1.1;
      },
    });
  }
}
