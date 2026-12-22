import * as T from "three";
import { scene, pi, add, group, hoop, skater, weapon, gold } from "./art.js";
import kiri from "./kiri.png";
import bo from "./bo.png";
import juno from "./juno.png";
import vale from "./vale.png";
import { Sim } from "./src/core/sim.js";
import { groundAt, gates, LIMIT } from "./src/core/world.js";
import { DIFFICULTY, MATCH, COMBAT, TURF } from "./src/core/config.js";
import { Input } from "./src/core/input.js";
import { ChaseCamera } from "./src/camera/camera.js";
import { Animator } from "./src/animation/animator.js";
import { RetargetAnimator } from "./src/animation/retarget.js";
import { loadModel } from "./src/characters/models.js";
import { Effects } from "./src/effects/fx.js";
import { Sound } from "./src/effects/audio.js";
import { mergeJoints } from "./src/animation/merge.js";
import { buildCity } from "./src/effects/city.js";
import { held } from "./src/core/goals.js";
const $ = (q) => document.querySelector(q),
  canvas = $("canvas"),
  renderer = new T.WebGLRenderer({ canvas, antialias: true }),
  camera = new T.PerspectiveCamera(62, 1, 0.05, 300);
onresize = () => {
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
};
onresize();
const names = ["Kiri Vance", "Bo Mardell", "Juno Reyes", "Vale Sato"],
  colors = [gold, 0xff2470, 0x12cddf, 0x9751eb];
const roster = colors.map((c, i) => skater(i, c)),
  pick = $("select");
names.forEach((n, i) => pick.add(new Option(n, i)));
pick.onchange = () => {
  const i = +pick.value;
  $("small").textContent = [
    "Quick weave",
    "Double shove",
    "Glide sweep",
    "Twist kick",
  ][i];
  $("#pick").style.setProperty(
    "--c",
    "#" + colors[i].toString(16).padStart(6, "0"),
  );
  $("img").src = [kiri, bo, juno, vale][i];
};
pick.onchange();
const { sin, cos, max, min, floor, ceil } = Math;
const sim = new Sim(),
  input = new Input(),
  sound = new Sound(),
  chase = new ChaseCamera(camera),
  fx = new Effects(scene, camera, colors),
  anims = roster.map((a) => new Animator(a));
// Rigged models replace the procedural bodies as each one finishes decoding.
const modelsReady = Promise.all(
  roster.map(async (a, i) => {
    try {
      const m = await loadModel(i, colors[i]);
      if (m) anims[i] = new RetargetAnimator(a, m.model, m.height);
    } catch (e) {
      console.warn("Model " + names[i] + " unavailable: " + e.message);
    }
  }),
);
let city = () => {};
// Signs are painted with the game's font, so wait for it.
const cityReady = document.fonts
  .load("italic 40px race")
  .catch(() => {})
  .then(() => {
    city = buildCity(scene);
    renderer.compile(scene, camera);
  });
// ?difficulty=easy|normal|hard until the menu offers a choice.
sim.level =
  DIFFICULTY[new URLSearchParams(location.search).get("difficulty")] ||
  DIFFICULTY.normal;
let p,
  state,
  practice,
  freeze = 0,
  slow = 0,
  slowRate = 1,
  notice = 0,
  endT = 0,
  clock = 0;
const zone = hoop(scene, 0xff3922, 1, 0.011);
const drops = sim.drops.map((d) => {
  const g = group(scene, d.x, d.y + 0.04, d.z),
    item = add(g, weapon(d.type));
  hoop(g, d.type === "BAT" ? 0xff4821 : 0x00faff, 1, 0.12);
  return { d, g, item };
});
const gear = roster.map(() => {
  const o = { BAT: weapon("BAT"), BOOMERANG: weapon("BOOMERANG") };
  scene.add(o.BAT, o.BOOMERANG);
  return o;
});
const lockRing = hoop(scene, 0xffffff, 1.05, 0.09);
mergeJoints(scene); // fences, rooftops and weapons
const texts = new Map();
// Touch the page only when a value really changes.
function put(q, s) {
  if (texts.get(q) === s) return;
  texts.set(q, s);
  $(q).textContent = s;
}
function say(s, t = 0.62) {
  put("#msg", s);
  notice = t;
}
function overlay(m) {
  state = m;
  input.clear();
  $("#menu").hidden = m === "play";
  $("#hud").hidden = m !== "play";
  sound.ride(p || {}, false);
  if (m === "play") return;
  document.exitPointerLock?.();
  $("details").open = false;
  $("#menu").classList.toggle("pause", m !== "menu");
  $("#home").hidden = $("#pick").hidden = false;
  $("#home").hidden = m === "menu";
  $("#pick").hidden = m !== "menu";
  $("#practice").hidden = m === "pause";
  $("h1").innerHTML =
    m === "menu"
      ? "Wallride<br><em>Riot</em>"
      : m === "pause"
        ? "Paused"
        : sim.won
          ? "Victory"
          : "Knockout";
  $("p").textContent =
    m === "result"
      ? (sim.byTurf ? "Turf win / " : "") +
        p.kos +
        " KOs / " +
        p.bestCombo +
        " hit combo / " +
        Math.floor(sim.time) +
        " sec"
      : "Last skater standing　 /　 or hold five tags";
  $("#play").textContent =
    m === "menu" ? "Enter arena　　 »" : m === "pause" ? "Resume" : "Rematch";
}
function start(training) {
  practice = training;
  freeze = slow = endT = 0;
  p = roster[+pick.value];
  for (const a of roster) ((a.victory = false), (a.ko = 0));
  sim.start([p, ...roster.filter((a) => a !== p)], training);
  $("#bars").innerHTML = "<i></i>".repeat(3);
  bars = [...$("#bars").children].map((el) => ({ el, tag: "", hp: -1 }));
  for (const a of sim.team) ((a.rx = a.x), (a.ry = a.y), (a.rz = a.z));
  fx.reset(sim.team);
  chase.reset(p.yaw);
  overlay("play");
  say(training ? "Follow the green light" : "Go!", 1.2);
  sound.start();
  sound.tone(530, 185, 0.13);
}
let bars = [];
$("#play").onclick = () =>
  state === "pause" ? overlay("play") : start(state === "result" && practice);
$("#practice").onclick = () => start(true);
$("#home").onclick = () => overlay("menu");
$("#pause").onclick = () => overlay("pause");
onblur = () => {
  if (state === "play") overlay("pause");
};
onkeydown = (e) => {
  if (e.repeat)
    return state === "play" && !e.metaKey ? e.preventDefault() : undefined;
  if (e.code === "Escape" && state === "pause") return overlay("play");
  if (state !== "play" || e.metaKey) return;
  e.preventDefault();
  if (e.code === "Escape") return overlay("pause");
  input.down(e.code);
};
onkeyup = (e) => input.up(e.code);
canvas.onmousedown = (e) => {
  if (state !== "play") return;
  input.down(e.button === 2 ? "KeyX" : "KeyZ");
  canvas.requestPointerLock?.()?.catch(() => {});
};
onmouseup = (e) => input.up(e.button === 2 ? "KeyX" : "KeyZ");
oncontextmenu = (e) => e.preventDefault();
onmousemove = (e) => {
  if (document.pointerLockElement && state === "play") {
    input.lookX += e.movementX;
    input.lookY += e.movementY;
  }
};

// ---------------------------------------------------------------- feedback
const near = (a) => a === p || Math.hypot(a.x - p.x, a.z - p.z) < 14;
function stop(t, rate = 0) {
  freeze = max(freeze, t);
  if (rate) ((slow = rate), (slowRate = 0.28));
}
const HANDLERS = {
  hit({ a, b, data: mv, n }) {
    const mine = a === p || b === p,
      big = mv.kb >= COMBAT.tumble || mv.heavy;
    // Contact point on the near side of the victim.
    const x = b.x - sin(a.yaw) * 0.35,
      y = b.y + (mv.pose === "sweep" ? 0.5 : 1.3),
      z = b.z - cos(a.yaw) * 0.35;
    fx.impact(x, y, z, a.c, big ? 1.15 : 0.62, big ? 0.17 : 0.11);
    fx.burst(
      x,
      y,
      z,
      a.c,
      big ? 16 : 7,
      big ? 10 : 6,
      sin(a.yaw) * 5,
      2,
      cos(a.yaw) * 5,
    );
    if (big) fx.ring(x, y, z, 0xfff3c0, 2.8, 0.26, sin(a.yaw), cos(a.yaw));
    if (near(b)) sound.hit(big ? 0.75 : 0.25);
    if (!mine) return;
    stop(mv.stop);
    chase.hit(big ? 0.62 : 0.3, big ? 0.7 : 0.15);
    if (a === p) {
      say(a.combo > 1 ? a.combo + " hits" : "+" + n);
      input.rumble(big ? 0.7 : 0.25, 0.5, big ? 130 : 60);
    } else input.rumble(0.9, 0.7, 150);
  },
  ko({ a, b, data: mv }) {
    b.ko = 1.1;
    b.kvx = b.vx * 1.1 || sin(b.koDir) * 18;
    b.kvz = b.vz * 1.1 || cos(b.koDir) * 18;
    b.kvy = max(b.vy, 8);
    b.stun = b.stunMax = 1;
    b.mode = "air";
    fx.impact(b.x, b.y + 1.1, b.z, a.c, 3, 0.32);
    fx.ring(b.x, b.y + 1, b.z, a.c, 6, 0.5);
    fx.burst(b.x, b.y + 1, b.z, b.c, 34, 14);
    if (near(b)) sound.hit(1);
    if (a === p || b === p) {
      stop(0.15, 0.42);
      chase.hit(1, 1.2);
      say(
        b === p
          ? "Knocked out"
          : mv && mv.id === "finisher"
            ? "Finished!"
            : "K.O.",
        1.1,
      );
      input.rumble(1, 1, 320);
    }
  },
  block({ b }) {
    fx.impact(
      b.x + sin(b.yaw) * 0.6,
      b.y + 1.2,
      b.z + cos(b.yaw) * 0.6,
      0xbfe8ff,
      0.8,
      0.1,
    );
    if (near(b)) sound.tone(420, 260, 0.07, 0.13, "square");
    if (b === p) (say("Block"), chase.hit(0.22), stop(0.03));
  },
  parry: (e) => parried(e, false),
  perfect: (e) => parried(e, true),
  slip({ a }) {
    if (a !== p) return;
    say("Slip! Counter", 0.8);
    stop(0, 0.3);
    sound.tone(700, 1500, 0.16, 0.1);
  },
  splat({ a, b }) {
    fx.impact(b.x, b.y + 1.1, b.z, 0xffffff, 2, 0.2);
    fx.ring(
      b.x - sin(b.yaw) * 0.35,
      b.y + 1.1,
      b.z - cos(b.yaw) * 0.35,
      0xfff3c0,
      3.4,
      0.35,
      sin(b.yaw),
      cos(b.yaw),
    );
    fx.burst(b.x, b.y + 1, b.z, 0xd9a27c, 18, 7);
    if (near(b)) sound.hit(0.9);
    if (a === p || b === p)
      (stop(0.08), chase.hit(0.75, 0.5), say("Wall splat"));
  },
  burstFree({ a }) {
    fx.ring(a.x, a.y + 1, a.z, a.c, 4, 0.35);
    if (a === p) say("Broke free");
  },
  swing({ a, data: mv }) {
    if (near(a) && mv.id !== "toss")
      sound.hiss(
        mv.heavy || mv.gear ? 700 : 1500,
        mv.w + 0.12,
        mv.heavy ? 0.16 : 0.09,
        "bandpass",
        mv.heavy ? 2200 : 3200,
      );
    if (a.bot && mv.heavy) fx.ring(a.x, a.y + 1.2, a.z, 0xff3b28, 1.9, mv.w);
  },
  contact({ a, data: mv }) {
    const wide = mv.arc > 3,
      dir =
        mv.pose === "cross" ||
        mv.pose === "heavy" ||
        mv.pose === "bat" ||
        mv.pose === "batHeavy"
          ? 1
          : -1;
    if (mv.dmg && mv.id !== "slam" && mv.id !== "spin") {
      fx.arc(
        a,
        mv.gear ? 0xffd27a : a.c,
        min(mv.reach, 4.9) * 0.85,
        dir,
        mv.pose === "upper" ? 1.1 : dir * 0.22,
        mv.heavy || mv.gear ? 0.19 : 0.13,
      );
      if (wide) fx.arc(a, 0xfffbe8, mv.reach * 0.7, -dir, 0.1, 0.2);
    }
    if (mv.wave) {
      fx.ring(
        a.x + sin(a.yaw) * 2,
        a.y + 0.7,
        a.z + cos(a.yaw) * 2,
        a.c,
        4.2,
        0.28,
        sin(a.yaw),
        cos(a.yaw),
      );
      fx.burst(
        a.x + sin(a.yaw) * 2,
        a.y + 0.4,
        a.z + cos(a.yaw) * 2,
        a.c,
        14,
        5,
        sin(a.yaw) * 16,
        1,
        cos(a.yaw) * 16,
      );
    }
    if (mv.id === "slam" || mv.id === "spin" || mv.id === "shove") {
      fx.ring(a.x, a.y + 0.12, a.z, a.c, mv.reach, 0.36);
      fx.ring(a.x, a.y + 0.14, a.z, 0xfff3c0, mv.reach * 0.7, 0.28);
      fx.burst(a.x, a.y + 0.2, a.z, 0xffe0a8, 16, 8);
      if (near(a)) sound.tone(120, 34, 0.26, 0.35, "triangle");
      if (a === p) chase.hit(0.45);
    }
  },
  guard: ({ a }) => near(a) && sound.hiss(3000, 0.05, 0.06),
  jump: ({ a }) =>
    a === p && (sound.hiss(900, 0.09, 0.12, "bandpass", 2400), dust(a, 5)),
  dash({ a }) {
    fx.ring(
      a.x - sin(a.yaw),
      a.y + 0.9,
      a.z - cos(a.yaw),
      a.c,
      2.3,
      0.3,
      sin(a.yaw),
      cos(a.yaw),
    );
    if (a === p)
      (sound.hiss(600, 0.24, 0.24, "bandpass", 3400), chase.hit(0.15));
  },
  boost({ a }) {
    fx.burst(
      a.x,
      a.y + 0.15,
      a.z,
      a.c,
      10,
      4,
      -sin(a.yaw) * 8,
      2,
      -cos(a.yaw) * 8,
    );
    if (a === p)
      (sound.hiss(350, 0.35, 0.22, "bandpass", 1900),
        sound.tone(90, 210, 0.2, 0.1, "sawtooth"));
  },
  burst({ a }) {
    fx.ring(a.x, a.y + 0.5, a.z, a.c, 2.6, 0.3, sin(a.yaw), cos(a.yaw));
    fx.burst(
      a.x,
      a.y + 0.15,
      a.z,
      a.c,
      18,
      5,
      -sin(a.yaw) * 11,
      2,
      -cos(a.yaw) * 11,
    );
    if (a === p) (sound.hiss(500, 0.3, 0.26, "bandpass", 3600), chase.hit(0.2));
  },
  reverse({ a }) {
    dust(a, 14);
    if (a === p) sound.hiss(2400, 0.22, 0.2, "highpass");
  },
  slide: ({ a }) => dust(a, 8),
  dodge({ a }) {
    fx.ring(a.x, a.y + 0.9, a.z, a.c, 1.7, 0.22);
    if (a === p) sound.hiss(1800, 0.14, 0.16, "bandpass", 700);
  },
  wall({ a }) {
    fx.ring(
      a.x - a.wnx * 0.4,
      a.y + 0.7,
      a.z - a.wnz * 0.4,
      a.c,
      1.9,
      0.26,
      a.wnx,
      a.wnz,
    );
    if (a === p) (sound.tone(150, 70, 0.09, 0.22, "triangle"), chase.hit(0.16));
  },
  kick({ a }) {
    fx.ring(a.x, a.y + 0.6, a.z, 0xfff3c0, 2.7, 0.3, sin(a.yaw), cos(a.yaw));
    fx.burst(a.x, a.y + 0.4, a.z, a.c, 14, 6);
    if (a === p)
      (sound.hiss(500, 0.2, 0.25, "bandpass", 2800),
        sound.tone(140, 320, 0.13, 0.16, "triangle"),
        chase.hit(0.24));
  },
  grind: ({ a }) =>
    a === p && (sound.tone(1250, 820, 0.12, 0.09, "square"), chase.hit(0.14)),
  lip({ a }) {
    dust(a, 6);
    if (a === p) sound.hiss(400, 0.3, 0.18, "bandpass", 1500);
  },
  bump: ({ a, n }) =>
    a === p &&
    (chase.hit(min(0.4, n / 40)), sound.tone(110, 50, 0.1, 0.22, "triangle")),
  land({ a, n }) {
    if (n > 6) dust(a, min(16, n));
    if (a === p && n > 4)
      (sound.tone(130, 48, 0.09, min(0.32, n / 60), "triangle"),
        n > 14 && chase.hit(min(0.4, n / 60)));
  },
  trick({ a, data }) {
    if (a !== p) return;
    if (a.flow > 1)
      sound.tone(
        330 * Math.pow(1.122, a.flow * 2),
        660 * Math.pow(1.122, a.flow * 2),
        0.09,
        0.05,
      );
    if (notice <= 0.25 || !a.hitT) say(data, 0.55);
  },
  pad({ a }) {
    fx.ring(a.x, a.y + 0.3, a.z, 0x19e3f2, 3, 0.4);
    fx.burst(a.x, a.y + 0.2, a.z, 0x9ff6ff, 16, 7, 0, 8, 0);
    if (near(a)) sound.tone(220, 880, 0.28, 0.16, "triangle");
    if (a === p) chase.hit(0.2);
  },
  tag({ a, b, data: t, n }) {
    fx.ring(t.x, t.y + 0.6, t.z, a.c, 5, 0.5);
    fx.burst(t.x, t.y + 0.8, t.z, a.c, 26, 9);
    if (a === p) {
      say("Tagged " + n + " of " + TURF.need, 1);
      sound.tone(520, 1040, 0.16, 0.16, "square");
      input.rumble(0.4, 0.4, 90);
    } else if (b === p) {
      say(names[a.id].split(" ")[0] + " stole your tag", 1);
      sound.tone(500, 210, 0.2, 0.12);
    }
  },
  turf({ a }) {
    say(a === p ? "Hold your turf!" : "Stop " + names[a.id] + "!", 1.6);
    sound.tone(300, 900, 0.5, 0.2, "sawtooth");
  },
  turfLost: ({ a }) => say(a === p ? "Turf broken" : "Turf saved", 1),
  gate({ a, n }) {
    fx.ring(a.x, a.y + 1, a.z, 0xb6ff3c, 4, 0.35, sin(a.yaw), cos(a.yaw));
    say(n ? n.toFixed(1) + " sec" : "Run started", 0.8);
    sound.tone(700, 1400, 0.12, 0.12);
  },
  lap({ a, n }) {
    fx.ring(a.x, a.y + 1, a.z, 0xffbb19, 7, 0.6);
    const record = !sim.goals.best || n < sim.goals.best;
    say((record ? "Best lap " : "Lap ") + n.toFixed(1), 2);
    sound.tone(523, 1046, 0.3, 0.16);
  },
  tech: ({ a }) => a === p && (say("Tech"), sound.tone(500, 900, 0.1, 0.1)),
  pickup({ a, data }) {
    if (a === p) (sound.tone(660, 1320, 0.13, 0.14), say("E / " + data));
  },
  throw: ({ a }) => near(a) && sound.tone(480, 760, 0.18, 0.12, "triangle"),
  catch({ a }) {
    fx.ring(a.x, a.y + 1.2, a.z, 0x00faff, 1.3, 0.2);
    if (a === p) sound.tone(900, 1300, 0.08, 0.13);
  },
  break: ({ a }) =>
    a === p && (say("Weapon spent"), sound.hiss(2500, 0.2, 0.2)),
  zoneOut({ a }) {
    a.ko = 0.6;
    a.kvx = a.kvz = 0;
    a.kvy = 7;
    a.stun = a.stunMax = 1;
    if (a === p) say("Caught outside", 1.1);
  },
  over() {
    endT = 1.15;
    if (sim.won)
      ((p.victory = true),
        sound.tone(523, 523, 0.14, 0.14),
        sound.tone(659, 659, 0.14, 0.14, "sine", 0.12),
        sound.tone(784, 784, 0.35, 0.16, "sine", 0.24));
  },
};
function parried({ a, b }, perfect) {
  const x = (a.x + b.x) / 2,
    z = (a.z + b.z) / 2;
  fx.impact(x, a.y + 1.3, z, 0x9ff3ff, perfect ? 2.3 : 1.4, 0.24);
  fx.ring(
    x,
    a.y + 1.2,
    z,
    0xffffff,
    perfect ? 4 : 2.5,
    0.35,
    sin(a.yaw),
    cos(a.yaw),
  );
  if (near(a))
    (sound.tone(1400, 900, 0.2, 0.2, "square"),
      sound.tone(2100, 1900, 0.35, 0.08));
  if (a !== p && b !== p) return;
  stop(perfect ? 0.11 : 0.06, perfect ? 0.45 : 0);
  chase.hit(0.4, perfect ? 0.8 : 0.3);
  say(
    a === p ? (perfect ? "Perfect! Counter" : "Parry! Counter") : "Parried",
    0.85,
  );
}
function dust(a, n) {
  fx.burst(
    a.x,
    a.y + 0.08,
    a.z,
    0xffe7c4,
    n,
    3.5,
    a.vx * 0.15,
    0.5,
    a.vz * 0.15,
  );
}
const handle = (e) => HANDLERS[e.type] && HANDLERS[e.type](e);

function update(dt) {
  input.read(p.intent, p, chase.yaw, sim.time);
  sim.tick(dt);
  sim.drain(handle);
}
const v = new T.Vector3();
function render(dt, alpha) {
  clock += dt;
  if ((notice -= dt) <= 0) put("#msg", "");
  for (const a of sim.team) {
    if (!a.hp && a.ko > 0) {
      // Knocked out skaters fly off before they vanish.
      a.ko -= dt;
      a.kvy -= 24 * dt;
      a.rx = T.MathUtils.clamp(a.rx + a.kvx * dt, -LIMIT, LIMIT);
      a.rz = T.MathUtils.clamp(a.rz + a.kvz * dt, -LIMIT, LIMIT);
      a.ry = max(0, a.ry + a.kvy * dt);
      a.flip = 0.6 - ((1.1 - a.ko) % 0.6);
    } else {
      const k = Math.hypot(a.x - a.px, a.z - a.pz) > 3 ? 1 : alpha;
      a.rx = a.px + (a.x - a.px) * k;
      a.ry = a.py + (a.y - a.py) * k;
      a.rz = a.pz + (a.z - a.pz) * k;
    }
    const seen = a.hp > 0 || a.ko > 0;
    a.root.visible = a.pad.visible = seen;
    if (seen) {
      // Blink through invulnerable get-ups so they are readable.
      if (a.hp && a.inv > 0 && !a.dodgeT && !a.move)
        a.root.visible = floor(clock * 22) % 2 === 0;
      anims[a.id].update(freeze > 0 ? 0 : dt, a.rx, a.ry, a.rz, clock);
      if (freeze > 0 && a.stun > 0)
        ((a.root.position.x += (Math.random() - 0.5) * 0.12),
          (a.root.position.z += (Math.random() - 0.5) * 0.12));
      const h = groundUnder(a);
      a.pad.position.set(a.rx, h + 0.02, a.rz);
      a.pad.scale.setScalar(max(0.35, 1 - (a.ry - h) * 0.13));
    }
    a.root.updateMatrixWorld(true);
    drawGear(a, seen);
  }
  for (const { d, g, item } of drops) {
    g.visible = sim.time >= d.ready;
    item.visible =
      Math.hypot(d.x - camera.position.x, d.z - camera.position.z) > 3.2; // never block the lens
    item.rotation.set(0, clock * 2, -0.65);
    item.position.y = 0.71 + sin(clock * 5) * 0.15;
  }
  city(sim, clock, practice, camera.position);
  zone.visible = !practice;
  zone.scale.setScalar(sim.zone);
  const mark = p.lock || (p.engaged && p.tgt && p.tgt.hp ? p.tgt : null);
  lockRing.visible = !!mark;
  if (mark)
    (lockRing.position.set(mark.rx, groundUnder(mark) + 0.05, mark.rz),
      lockRing.scale.setScalar(1 + sin(clock * 9) * 0.07));
  chase.update(p, p.rx, p.ry, p.rz, dt, input.lookY * -0.0016);
  input.lookY = 0;
  fx.update(freeze > 0 ? dt * 0.25 : dt, sim.team, p, camera);
  drawBars();
  renderer.render(scene, camera);
  drawHud();
  sound.ride(p, p.hp > 0 && state === "play");
}
function groundUnder(a) {
  return groundAt(a.rx, a.rz, a.ry + 0.1);
}
function drawGear(a, seen) {
  const set = gear[a.id];
  for (const type in set) {
    const o = set[type];
    o.visible = seen && a.gear === type;
    if (!o.visible) continue;
    if (type === "BOOMERANG" && a.shot.live) {
      o.position.set(a.shot.x, a.shot.y + 1, a.shot.z);
      o.rotation.set(pi / 2, clock * 30, 0, "YXZ");
    } else {
      // Weapons are carried by the hand so every swing pose moves them.
      const hand = a.limbs[0].hand;
      (a.grip || hand).getWorldPosition(o.position);
      hand.getWorldQuaternion(o.quaternion);
      o.rotateX(a.move && a.move.gear ? 2.7 : 1.75);
    }
  }
}
function drawBars() {
  for (let i = 0; i < bars.length; i++) {
    const a = sim.team[i + 1],
      b = bars[i];
    v.set(a.rx, a.ry + 2.45, a.rz).project(camera);
    b.el.hidden = !a.hp || Math.abs(v.z) > 1;
    if (b.el.hidden) continue;
    b.el.style.left = 50 * (1 + v.x) + "%";
    b.el.style.top = 50 * (1 - v.y) + "%";
    const hp = (a.hp / a.maxHp) * 100;
    if (b.hp !== hp) {
      b.hp = hp;
      b.el.style.background =
        "linear-gradient(90deg,#" +
        a.c.toString(16).padStart(6, "0") +
        " " +
        hp +
        "%,#20172a 0)";
    }
    b.el.style.outline = p.lock === a ? "2px solid white" : "none";
    const tag = a.move && a.move.heavy && a.mt < a.move.w ? "Heavy!" : "";
    if (tag !== b.tag) b.el.textContent = b.tag = tag;
  }
}
function drawHud() {
  if (!$("#life meter")) {
    $("#life").innerHTML = "<span></span><meter></meter>";
    texts.delete("#life span");
  }
  put("#life span", names[p.id] + "　" + ceil(p.hp) + " HP");
  const m = $("#life meter");
  if (m.max !== p.maxHp) m.max = p.maxHp;
  if (m.value !== p.hp) m.value = p.hp;
  const left = max(0, MATCH.time - floor(sim.time));
  let alive = 0;
  for (const a of sim.team) if (a.hp) alive++;
  put(
    "#clock",
    practice
      ? gateText()
      : floor(left / 60) +
          ":" +
          String(left % 60).padStart(2, "0") +
          "　 /　" +
          alive +
          " rolling　 /　Tags " +
          held(sim.goals, p) +
          " of " +
          TURF.need,
  );
  put(
    "#weapon",
    p.shot.live
      ? p.shot.back
        ? "Returning"
        : "E / Recall"
      : p.gear
        ? "E / " + p.gear + " ×" + p.uses
        : "Skate over pickups",
  );
  put(
    "#speed",
    Math.round(p.speed * 3.6) +
      " km/h" +
      (p.flow > 1 ? "　Flow ×" + p.flow : ""),
  );
  put(
    "#skills",
    "C " +
      (p.fade ? p.fade.toFixed(1) : "Dodge") +
      "　 F Parry　 Q Spin　 R Special　 /　" +
      floor(p.power) +
      " MP",
  );
  put(
    "#hint",
    p.mode === "wall"
      ? p.wallHold
        ? "Release Space to launch"
        : "Space to kick off　 /　 Steer to climb"
      : p.mode === "grind"
        ? "Space to jump　 /　 Space + A or D to transfer"
        : sim.goals.leader
          ? (sim.goals.leader === p
              ? "Hold your turf "
              : names[sim.goals.leader.id] + " wins in ") + ceil(sim.goals.hold)
          : !practice && Math.hypot(p.x, p.z) > sim.zone
            ? "Outside zone"
            : p.counter > 0
              ? "Attack now to counter"
              : p.sliding
                ? "Release S to burst　 /　 Click for slide wave"
                : p.mode === "air"
                  ? "Space air dash　 /　 X dive kick　 /　 Touch a wall to ride"
                  : p.lock
                    ? "Locked on · Tab to release"
                    : "Shift boost　 /　 Space jump　 /　 S + A or D powerslide　 /　 S S reverse",
  );
}
// Which way to the next gate, relative to the camera.
function gateText() {
  const g = sim.goals,
    q = gates[g.gate],
    off = Math.atan2(
      sin(Math.atan2(q.x - p.x, q.z - p.z) - chase.yaw),
      cos(Math.atan2(q.x - p.x, q.z - p.z) - chase.yaw),
    ),
    arrow = Math.abs(off) < 0.5 ? "^" : off > 0 ? "<" : ">";
  return (
    arrow +
    "　Gate " +
    (g.gate + 1) +
    " of " +
    gates.length +
    (g.racing ? "　 /　" + g.lap.toFixed(1) : "") +
    (g.best ? "　 /　Best " + g.best.toFixed(1) : "")
  );
}
let last = 0,
  acc = 0;
const STEP = 1 / 60;
function loop(now) {
  const dt = min((now - last) / 1000, 0.1);
  last = now;
  input.poll();
  if (input.tap.has("pad:pause")) {
    input.tap.delete("pad:pause");
    if (state === "play") overlay("pause");
    else if (state === "pause") overlay("play");
  }
  if (state === "play") {
    if (freeze > 0) {
      freeze -= dt;
      acc = min(acc, STEP * 0.99);
    } else {
      const rate = slow > 0 ? slowRate : 1;
      slow = max(0, slow - dt);
      acc += dt * rate;
      while (acc >= STEP && state === "play" && freeze <= 0) {
        update(STEP);
        acc -= STEP;
      }
    }
    render(dt, min(1, acc / STEP));
    if (endT > 0 && (endT -= dt) <= 0) overlay("result");
  }
  requestAnimationFrame(loop);
}
overlay("menu");
renderer.compile(scene, camera); // avoids a hitch on the first hit
requestAnimationFrame(loop);
// Test builds (build.cjs --debug) expose the live match.
if (typeof DEBUG !== "undefined" && DEBUG)
  window.riot = {
    modelsReady: Promise.all([modelsReady, cityReady]),
    anims,
    sim,
    input,
    chase,
    roster,
    renderer,
    camera,
    start,
    overlay,
    get player() {
      return p;
    },
    get state() {
      return state;
    },
  };
