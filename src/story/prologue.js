// How one gets the skates. A courier on plain ones brings a parcel across town;
// the Night Shift want it; Dez opens it. Played in Kagari, before the first fight.
// The script says when a scene is due (`scene`), the game shows it and calls
// `resume`. It cannot be lost. No DOM.
import { PROLOGUE as P } from "../core/config.js";
import { hypot, sin, cos, atan2, PI } from "../core/math.js";
import { groundAt, collide, clearance } from "../core/world.js";
import { foeBuild } from "./foes.js";
import { NONE } from "../progress/moves.js";
import { dressed } from "./chapters.js";
import { PLACES } from "../maps/town.js";

const DOOR = PLACES.find((p) => p.id === "garage").at;
export const FOES = ["Pim", "Dash", "Otto"].map((name) =>
  // They are not to be beaten yet.
  dressed({ kind: "rookie", name, hp: 9 }, "district"),
);
// What is said: [who, text, where the camera is, what is on the card]. `who` may
// be "tell", the voice of nobody.
export const OPENING = [
  "tell",
  "Kagari Ward, ten to midnight. A new city, cheap skates, and one last parcel: for a garage called Dez's.",
];
export const SCENES = {
  ambush: [
    ["Pim", "Nice box. Is it heavy?", "foe"],
    ["you", "It is only a parcel.", "you"],
    [
      "Dash",
      "Nothing on Night Shift ground is only anything. Hand it over.",
      "gang",
    ],
  ],
  rescue: [
    ["dez", "Hey! Not in front of my shop!", "dez"],
    ["Pim", "We will be back for that box, Dez.", "gang"],
    [
      "dez",
      "You kept hold of it. Nobody ever keeps hold of it. Go on. Open it.",
      "both",
    ],
    [
      "dez",
      "Kick Coils. A rocket in each heel. I built the first eight pairs, and eight crews cut up the city with them.",
      "you",
      "coils",
    ],
    [
      "dez",
      "This is the ninth, and the only pair that learns. Beat a crew, and it learns from them.",
      "you",
      "coils",
    ],
    ["you", "I only deliver parcels.", "you"],
    ["dez", "Not any more. Put them on.", "dez"],
  ],
  ready: [
    ["dez", "Now that is a sound I have missed.", "you"],
    [
      "dez",
      "Three Night Shift rookies want this street. I talk, you skate.",
      "dez",
      "crew",
    ],
  ],
};
const AIMS = {
  walk: {
    glass: "Left thumb: skate to the marker",
    keys: "{move}: skate to the marker",
  },
  chase: { glass: "Get to the garage!", keys: "Get to the garage!" },
  coils: {
    glass: "Your rocket works now: hold Dash and skate",
    keys: "Your rocket works now: hold {boost} and skate",
  },
};
export class Prologue {
  constructor() {
    this.intro = true;
    this.live = true;
    this.turf = false;
    this.phase = "walk";
    this.scene = "";
    this.t = 0; // seconds in this phase
    this.lit = 0; // seconds the rocket has burnt
  }
  begin(sim) {
    for (const a of sim.team) if (a !== sim.player) a.hp = 0;
    this.stand(sim.player, ...P.from, PI);
    this.spot = { x: DOOR[0], y: 1.5, z: DOOR[1] };
  }
  // Puts somebody down, standing still.
  stand(a, x, z, yaw) {
    const y = groundAt(x, z, 1);
    Object.assign(a, { x, y, z, px: x, py: y, pz: z, rx: x, ry: y, rz: z });
    Object.assign(a, { vx: 0, vy: 0, vz: 0, speed: 0, mode: "ground", yaw });
    a.move = null;
    a.stun = a.down = 0;
  }
  event() {}
  // The marker is also where auto-skate goes.
  ride() {
    const s = this.spot;
    return s && { x: s.x, y: groundAt(s.x, s.z, s.y), z: s.z };
  }
  tick(sim, dt) {
    const p = sim.player;
    this.t += dt;
    if (this.scene) return;
    if (this.phase !== "coils") p.fuel = 0; // plain skates have no rocket
    const far = hypot(p.x - DOOR[0], p.z - DOOR[1]);
    if (this.phase === "walk") {
      if (p.mode === "ground" && (far < P.ambush || this.t > P.walk))
        ((this.scene = "ambush"), this.surround(sim));
    } else if (this.phase === "chase") {
      if (far < P.door || p.hp < p.maxHp * P.hurt || this.t > P.chase)
        ((this.scene = "rescue"), this.shelter(sim));
    } else {
      p.fuel = Math.max(p.fuel, P.fuel);
      if (p.boosting) this.lit += dt;
      if (this.lit > P.burn || this.t > P.coils) this.scene = "ready";
    }
  }
  // Three of them, between the courier and the garage.
  surround(sim) {
    const p = sim.player,
      way = atan2(DOOR[0] - p.x, DOOR[1] - p.z);
    this.stand(p, p.x, p.z, way);
    FOES.forEach((foe, i) => {
      const a = sim.team[i + 1];
      let at = null;
      for (let k = 0; k < 24 && !at; k++) {
        const t = way + (i - 1) * 0.5 + (k & 1 ? -1 : 1) * (k >> 1) * 0.26,
          d = P.gap + (i === 1 ? 0 : 0.8),
          x = p.x + sin(t) * d,
          z = p.z + cos(t) * d,
          y = groundAt(x, z, 1);
        if (
          y < 0.5 &&
          !collide({ x, y, z }, 0.5).hit &&
          clearance(p.x, 1.2, p.z, x, 1.2, z, 0.3) >= 1
        )
          at = { x, y, z };
      }
      at ||= { x: p.x + sin(way) * 4, y: p.y, z: p.z + cos(way) * 4 };
      a.build = foeBuild(foe, a.id, P.rank, sim.random, 0, NONE);
      a.build.mods = { ...a.build.mods, damage: P.damage };
      sim.place(a, at, atan2(p.x - at.x, p.z - at.z), true);
      this.stand(a, at.x, at.z, a.yaw);
      sim.emit("arrive", a, null, foe);
    });
  }
  // At the garage, with the crew behind.
  shelter(sim) {
    const p = sim.player,
      [x, z] = DOOR;
    this.stand(p, x + 2.6, z + 1.9, -PI / 2);
    p.hp = p.maxHp;
    sim.team.slice(1).forEach((a, i) => {
      if (a.hp) this.stand(a, x + 10.5, z - 2.6 + i * 2.4, -PI / 2);
    });
  }
  // A scene is over: on with the next part. False: this was the last.
  resume(sim) {
    const was = this.scene,
      p = sim.player;
    this.scene = "";
    this.t = 0;
    if (was === "ready") return false;
    if (was === "ambush") this.phase = "chase";
    else {
      this.phase = "coils";
      this.scatter(sim);
      this.stand(p, DOOR[0] + 5.5, DOOR[1], 0);
      this.spot = null;
      p.dry = false;
      p.boostCool = 0;
    }
    return true;
  }
  scatter(sim) {
    for (const a of sim.team) if (a !== sim.player) a.hp = a.ko = 0;
  }
  // The line for the screen. `key` names a control.
  aim(glass, key) {
    return AIMS[this.phase][glass ? "glass" : "keys"].replace(
      /\{(\w+)\}/g,
      (_, k) => key(k),
    );
  }
  progress() {
    return { walk: "Last parcel", chase: "Run!", coils: "Kick Coils" }[
      this.phase
    ];
  }
}
