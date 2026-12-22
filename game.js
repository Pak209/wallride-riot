import * as T from "three";
import {
  scene,
  pi,
  add,
  group,
  shape,
  hoop,
  pose,
  skater,
  weapon,
  gold,
} from "./art.js";
import kiri from "./kiri.png";
import bo from "./bo.png";
import juno from "./juno.png";
import vale from "./vale.png";
const $ = (q) => document.querySelector(q),
  canvas = $("canvas"),
  renderer = new T.WebGLRenderer({ canvas, antialias: true }),
  camera = new T.PerspectiveCamera(62, 1, 0.04, 160);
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
const keys = new Set(),
  tap = new Set(),
  held = (k) => keys.has(k),
  pressed = (k) => tap.has(k);
const { sin, cos, abs, min, max, hypot } = Math,
  { clamp, damp } = T.MathUtils;
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z),
  angle = (a, b) => Math.atan2(b.x - a.x, b.z - a.z),
  diff = (x) => Math.atan2(sin(x), cos(x));
let team,
  p,
  state,
  practice,
  time,
  cam,
  lock,
  shot,
  freeze,
  notice,
  audio,
  shake;
const enemies = (a) =>
  team
    .filter((b) => b !== a && b.hp > 0)
    .sort((b, c) => dist(a, b) - dist(a, c));
const zone = hoop(scene, 0xff3922, 1, 0.011),
  bat = "BAT",
  ring = "BOOMERANG";
const weapons = { [bat]: weapon(bat), [ring]: weapon(ring) };
scene.add(...Object.values(weapons));
const drops = [
  [0, -10, bat],
  [0, 4, ring],
  [-7, -9, ring],
  [7, -9, ring],
  [-14, 10, bat],
  [14, 10, bat],
  [0, 24, bat],
  [0, -24, ring],
].map(([x, z, type]) => {
  const g = group(scene, x, 0.04, z),
    item = add(g, weapon(type));
  hoop(g, type === bat ? 0xff4821 : 0x00faff, 1, 0.12);
  return { x, z, type, g, item };
});
const fx = group(scene);
for (let i = 0; i < 13; i++) {
  let a = (i * 2 * pi) / 13;
  shape(
    fx,
    gold,
    sin(a) * 0.65,
    cos(a) * 0.65,
    0,
    0.084,
    0.78,
    0.08,
  ).rotation.z = -a;
}
const slash = add(
  scene,
  new T.Mesh(
    new T.RingGeometry(2, 2.16, 36, 1, -1.2, 2.4),
    new T.MeshBasicMaterial({ color: gold, side: T.DoubleSide }),
  ),
);
function sound(f) {
  if (!audio) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime;
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(f * 0.35, t + 0.13);
  g.gain.value = 0.09;
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(t + 0.16);
}
function say(s) {
  $("#msg").textContent = s;
  notice = 0.62;
}
function overlay(m) {
  state = m;
  keys.clear();
  tap.clear();
  $("#menu").hidden = m === "play";
  $("#hud").hidden = m !== "play";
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
        : p.hp
          ? "Victory"
          : "Knockout";
  $("p").textContent =
    m === "result"
      ? p.kos + " KOs / " + p.hits + " hits / " + Math.floor(time) + " sec"
      : "Street print　 /　 Last skater standing";
  $("#play").textContent =
    m === "menu" ? "Enter arena　　 »" : m === "pause" ? "Resume" : "Rematch";
}
function start(training) {
  practice = training;
  time = cam = freeze = shake = 0;
  shot = lock = null;
  fx.visible = false;
  p = roster[+pick.value];
  team = [p, ...roster.filter((a) => a !== p)];
  $("#bars").innerHTML = "<i></i>".repeat(3);
  drops.forEach((d) => (d.ready = 0));
  team.forEach((a, i) =>
    Object.assign(a, {
      x: training ? 0 : [0, -7, 7, 0][i],
      z: training && i ? -5 : [-13, 2, 4, 12][i],
      yaw: i ? pi : 0,
      y: 0,
      vy: 0,
      hp: training && i > 1 ? 0 : 100,
      power: 55,
      speed: 8,
      phase: i,
      turn: 0,
      cool: 0,
      stun: 0,
      fade: 0,
      guard: false,
      parry: 0,
      wall: 0,
      grind: false,
      kx: 0,
      kz: 0,
      spin: 0,
      swing: 0,
      heavy: 0,
      kos: 0,
      hits: 0,
      dashed: false,
      latch: false,
      combo: 0,
      gear: null,
      sweep: 0,
      contact: 0,
      buffer: 0,
      dodge: 0,
      land: 0,
    }),
  );
  overlay("play");
  say(training ? "Practice yard" : "Go!");
  audio ??= new AudioContext();
  audio.resume();
  sound(530);
}
$("#play").onclick = () =>
  state === "pause" ? overlay("play") : start(state === "result" && practice);
$("#practice").onclick = () => start(true);
$("#home").onclick = () => overlay("menu");
$("#pause").onclick = () => overlay("pause");
onblur = () => {
  if (state === "play") overlay("pause");
};
onkeydown = (e) => {
  if (e.repeat) return;
  if (e.code === "Escape" && state === "pause") return overlay("play");
  if (state !== "play") return;
  e.preventDefault();
  if (e.code === "Escape") return overlay("pause");
  keys.add(e.code);
  tap.add(e.code);
};
onkeyup = (e) => keys.delete(e.code);
canvas.onmousedown = (e) => {
  tap.add(e.button === 2 ? "KeyX" : "KeyZ");
  canvas.requestPointerLock?.()?.catch(() => {});
};
oncontextmenu = (e) => e.preventDefault();
onmousemove = (e) => {
  if (document.pointerLockElement && state === "play" && !p.wall)
    p.yaw -= e.movementX * 0.004;
};
function connect(a, b, damage) {
  if (b.fade > 1.03) return;
  if (b.parry) {
    a.stun = 0.6;
    b.power += 15;
    say("Parry");
    sound(860);
    return;
  }
  const dealt = damage * (b.guard ? 0.2 : 1);
  b.hp = max(0, b.hp - dealt);
  b.stun = b.guard ? 0 : 0.23;
  const force = damage > 9 ? 21 : 4;
  b.kx = sin(angle(a, b)) * force;
  b.kz = cos(angle(a, b)) * force;
  a.hits++;
  a.power += 5;
  if (!b.hp) a.kos++;
  fx.position.set(b.x, b.y + 1, b.z);
  fx.visible = true;
  fx.life = 0.2;
  if (a === p || b === p) {
    freeze = damage >= 12 ? 0.06 : 0.032;
    shake = 0.1;
    sound(160);
    say(
      !b.hp
        ? "K.O."
        : b.guard
          ? "Block"
          : a === p
            ? "Hit +" + damage
            : "−" + damage,
    );
  }
}
function strike(a, damage, reach, mode = "single") {
  if (mode === "spin") a.spin = 0.48;
  else if (mode !== "bat") a.swing = 0.3;
  for (const b of enemies(a)) {
    if (
      dist(a, b) > reach ||
      abs(a.y - b.y) > 2.2 ||
      (mode !== "spin" && abs(diff(angle(a, b) - a.yaw)) > 1.55)
    )
      continue;
    connect(a, b, damage);
    if (mode === "single" || a.stun) break;
  }
}
function useGear() {
  if (p.gear === bat) {
    p.sweep = 0.29;
    p.contact = 0.085;
    p.cool = 0.34;
    sound(240);
  } else if (p.gear && !shot) {
    const b = enemies(p).find(
      (b) => dist(p, b) < 16 && abs(diff(angle(p, b) - p.yaw)) < 0.54,
    );
    shot = {
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: b ? angle(p, b) : p.yaw,
      age: 0,
      seen: new Set(),
    };
    p.swing = 0.3;
    p.cool = 0.21;
    sound(670);
  }
}
function gearTick(dt) {
  for (const d of drops) {
    d.g.visible = time >= d.ready;
    d.item.rotation.set(0, time * 2, -0.65);
    d.item.position.y = 0.71 + sin(time * 5) * 0.15;
    if (
      !shot &&
      !p.sweep &&
      d.g.visible &&
      p.gear !== d.type &&
      dist(d, p) < 1.35 &&
      p.y < 1.4
    ) {
      p.gear = d.type;
      d.ready = time + 7;
      d.g.visible = false;
      sound(950);
      say("E / " + d.type);
    }
  }
  if (!shot) return;
  const q = shot;
  q.age += dt;
  if (!q.back && (q.age > 0.43 || max(abs(q.x), abs(q.z)) > 35)) {
    q.back = true;
    q.seen.clear();
  }
  if (q.back && (dist(q, p) < 1.2 || q.age > 2)) {
    shot = null;
    sound(820);
    return;
  }
  const yaw = q.back ? angle(q, p) : q.yaw,
    v = dt * (q.back ? 48 : 35);
  q.x += sin(yaw) * v;
  q.z += cos(yaw) * v;
  if (q.back) q.y = damp(q.y, p.y, 14, dt);
  for (const b of enemies(p))
    if (!q.seen.has(b) && dist(q, b) < 1.5 && abs(q.y - b.y) < 2) {
      q.seen.add(b);
      connect(p, b, 10);
      if (b.parry) {
        shot = null;
        return;
      }
    }
}
function move(a, dt) {
  const human = a === p,
    target = enemies(a)[0];
  for (const k of [
    "land",
    "sweep",
    "buffer",
    "stun",
    "cool",
    "swing",
    "spin",
    "fade",
    "parry",
  ])
    a[k] = max(0, a[k] - dt);
  a.dodge = Math.sign(a.dodge) * max(0, abs(a.dodge) - dt);
  if (a.contact > 0 && (a.contact -= dt) <= 0 && !a.stun)
    strike(a, 19, 4.9, "bat");
  if (a.heavy > 0 && (a.heavy -= dt) <= 0 && !a.stun) strike(a, 16, 4.8);
  if (!human && practice) {
    a.speed = 0;
    return;
  }
  let turn =
    Number(held("KeyA") || held("ArrowLeft")) -
    Number(held("KeyD") || held("ArrowRight"));
  if (!human && target) {
    const aim = hypot(a.x, a.z) > zone.scale.x - 2 ? { x: 0, z: 0 } : target;
    turn = clamp(diff(angle(a, aim) - a.yaw) * 3, -1, 1);
    if (
      dist(a, target) < 3.5 &&
      !a.cool &&
      !a.stun &&
      (target !== p || enemies(p)[0] === a)
    ) {
      a.cool = 1.15;
      if (Math.random() < 0.3) a.heavy = 0.4;
      else strike(a, 7, 3.6);
    }
  } else if (human) {
    if (pressed("Tab")) lock = lock ? null : target;
    if (lock && (!lock.hp || dist(a, lock) > 25)) lock = null;
    if (pressed("KeyC") && !a.fade && a.power >= 15) {
      const side = turn || 1;
      a.power -= 15;
      a.fade = 1.25;
      a.dodge = side * 0.24;
      a.stun = 0;
      a.kx += side * cos(a.yaw) * 25;
      a.kz -= side * sin(a.yaw) * 25;
      say("Fade step");
    }
    if (lock && !turn) turn = clamp(diff(angle(a, lock) - a.yaw) * 4, -1, 1);
    for (const key of ["KeyZ", "KeyX", "KeyE"])
      if (pressed(key)) {
        a.buffer = 0.14;
        a.queued = key;
      }
    if (!a.stun && !a.cool) {
      if (pressed("KeyF")) {
        a.parry = 0.15;
        a.cool = 0.32;
      } else if (pressed("KeyQ") && a.power >= 35) {
        a.power -= 35;
        a.cool = 0.8;
        say("Shockwave");
        strike(a, 12, 6, "spin");
      } else if (a.buffer) {
        a.buffer = 0;
        if (a.queued === "KeyE") useGear();
        if (a.queued === "KeyZ") {
          a.combo = (a.combo + 1) % 3;
          strike(a, a.combo ? 6 : 9, 3.9);
          a.cool = 0.18;
        }
        if (a.queued === "KeyX") {
          a.heavy = 0.2;
          a.cool = 0.49;
        }
      }
    }
  }
  a.guard = human
    ? held("KeyS")
    : !!target && dist(a, target) < 3 && a.cool > 0.45;
  const boost = human && held("ShiftLeft") && a.power > 1 && !a.guard;
  a.speed = damp(
    a.speed,
    a.guard ? 0 : a.stun ? 3 : boost ? 22 : human && !held("KeyW") ? 11 : 14,
    human ? 13 : 3,
    dt,
  );
  a.phase += dt * (3 + a.speed * 0.39) * [1.14, 0.82, 0.91, 1.04][a.id];
  a.turn = damp(a.turn, turn, human ? 26 : 10, dt);
  if (!a.wall && !a.grind)
    a.yaw +=
      a.turn * (human ? 5.4 - a.speed * 0.047 : 3.6 - a.speed * 0.055) * dt;
  if (human && pressed("Space")) {
    if (!a.vy && !a.wall) {
      a.vy = 8;
      a.grind = false;
    } else if (!a.dashed && !a.wall) {
      a.dashed = true;
      a.kx += sin(a.yaw) * 13;
      a.kz += cos(a.yaw) * 13;
    }
  }
  const axis = abs(a.x) > abs(a.z) ? "x" : "z";
  if (!held("Space")) a.latch = false;
  if (
    human &&
    held("Space") &&
    !a.latch &&
    abs(a[axis]) > 34.6 &&
    a.speed > 7
  ) {
    a.wall = 1.5;
    a.latch = true;
    a.axis = axis;
    a.yaw =
      axis === "x"
        ? cos(a.yaw) > 0
          ? 0
          : pi
        : ((sin(a.yaw) >= 0 ? 1 : -1) * pi) / 2;
    a.bank =
      0.62 * Math.sign(axis === "x" ? a.x * cos(a.yaw) : -a.z * sin(a.yaw));
  }
  if (a.wall) {
    a.y = damp(a.y, 1.6, 9, dt);
    a.vy = 0;
    if (
      !held("Space") ||
      (a.wall -= dt) <= 0 ||
      abs(a[a.axis === "x" ? "z" : "x"]) > 34
    ) {
      a.wall = 0;
      a.vy = 4;
      a["k" + a.axis] = -Math.sign(a[a.axis]) * 14;
      say("Wall launch");
    }
  } else {
    a.vy -= 22 * dt;
    a.y += a.vy * dt;
    const h = abs(abs(a.x) - 20) < 3 ? max(0, 2 - abs(a.z) * 0.4) : 0;
    if (a.y <= h) {
      if (a.vy < -3) a.land = 0.24;
      a.y = h;
      a.vy = 0;
      a.dashed = false;
    }
    a.grind =
      abs(abs(a.x) - 10) < 0.6 &&
      abs(a.z) < 10 &&
      a.y < 1.15 &&
      a.vy <= 0 &&
      abs(cos(a.yaw)) > 0.78;
    if (a.grind) {
      a.y = 0.85;
      a.vy = 0;
      a.x = Math.sign(a.x) * 10;
      a.yaw = cos(a.yaw) > 0 ? 0 : pi;
    }
  }
  if (
    abs(a[axis]) > 35.15 &&
    !a.wall &&
    (axis === "x" ? sin(a.yaw) : cos(a.yaw)) * Math.sign(a[axis]) > 0.1
  ) {
    const tangent =
      axis === "x"
        ? cos(a.yaw) > 0
          ? 0
          : pi
        : sin(a.yaw) > 0
          ? pi / 2
          : -pi / 2;
    a.yaw += diff(tangent - a.yaw) * 0.24;
  }
  a.x = clamp(a.x + (sin(a.yaw) * a.speed + a.kx) * dt, -35.5, 35.5);
  a.z = clamp(a.z + (cos(a.yaw) * a.speed + a.kz) * dt, -35.5, 35.5);
  a.kx *= Math.exp(-4 * dt);
  a.kz *= Math.exp(-4 * dt);
  a.power = clamp(
    a.power + dt * ((a.wall || a.grind ? 12 : 2) - (boost ? 12 : 0)),
    0,
    100,
  );
  if (!practice && hypot(a.x, a.z) > zone.scale.x) a.hp = max(0, a.hp - 5 * dt);
}
function update(dt) {
  if (freeze > 0) {
    freeze -= dt;
    return;
  }
  time += dt;
  shake = max(0, shake - dt);
  if ((notice -= dt) <= 0) $("#msg").textContent = "";
  zone.visible = !practice;
  zone.scale.setScalar(max(10, 40 - time / 6));
  if (fx.visible) {
    fx.life -= dt;
    fx.visible = fx.life > 0;
    fx.scale.setScalar(sin((pi * fx.life) / 0.2));
  }
  for (const a of team) if (a.hp) move(a, dt);
  gearTick(dt);
  tap.clear();
  if (practice && !team[1].hp) team[1].hp = 100;
  if (!practice && (!p.hp || !enemies(p).length || time >= 180)) {
    if (time >= 180 && enemies(p).some((b) => b.hp > p.hp)) p.hp = 0;
    overlay("result");
  }
}
function render() {
  for (const a of team) {
    a.root.visible = a.pad.visible = !!a.hp;
    if (a.hp) pose(a);
  }
  for (const [type, obj] of Object.entries(weapons)) {
    obj.visible = p.gear === type;
    if (!obj.visible) continue;
    if (shot) {
      obj.position.set(shot.x, shot.y + 1, shot.z);
      obj.rotation.set(pi / 2, time * 30, 0, "YXZ");
    } else {
      p.limbs[0].hand.getWorldPosition(obj.position);
      obj.rotation.set(
        p.sweep ? 1.42 : 0.45,
        p.yaw + (p.sweep ? 1.42 - p.sweep * 10 : 0),
        p.sweep ? 0 : 0.78,
        "YXZ",
      );
    }
  }
  slash.visible = !!(p.sweep || p.spin);
  slash.position.set(p.x, p.y + 1, p.z);
  slash.rotation.set(
    -pi / 2,
    p.yaw - pi / 2 + (p.spin ? p.spin * 13 : 1.42 - p.sweep * 10),
    0.12,
    "YXZ",
  );
  const s = sin(cam),
    c = cos(cam);
  camera.position.set(
    clamp(p.x - s * 4, -35.95, 35.95),
    2.12 + p.y * 0.85 + shake * Math.random(),
    clamp(p.z - c * 4, -35.95, 35.95),
  );
  camera.lookAt(p.x + s * 4, 1 + p.y * 0.8, p.z + c * 4);
  camera.rotateZ(-p.turn * 0.036);
  camera.fov = 55 + p.speed * 0.78;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  fx.quaternion.copy(camera.quaternion);
  team.slice(1).forEach((a, i) => {
    const tag = $("#bars").children[i],
      v = new T.Vector3(a.x, a.y + 2.34, a.z).project(camera);
    tag.hidden = !a.hp || abs(v.z) > 1;
    tag.style.cssText =
      "left:" +
      50 * (1 + v.x) +
      "%;top:" +
      50 * (1 - v.y) +
      "%;background:linear-gradient(90deg,#" +
      a.c.toString(16).padStart(6, "0") +
      " " +
      a.hp +
      "%,#20172a 0);outline:" +
      (lock === a ? "2px solid white" : "none");
    tag.textContent = a.heavy > 0 ? "Heavy!" : "";
  });
  renderer.render(scene, camera);
  $("#life").innerHTML =
    names[p.id] +
    "　" +
    Math.ceil(p.hp) +
    ' HP<meter max="100" value="' +
    p.hp +
    '"></meter>';
  const left = max(0, 180 - Math.floor(time));
  $("#clock").textContent = practice
    ? "Practice yard"
    : Math.floor(left / 60) +
      ":" +
      String(left % 60).padStart(2, "0") +
      "　 /　" +
      (enemies(p).length + 1) +
      " rolling";
  $("#weapon").textContent = shot
    ? shot.back
      ? "Returning"
      : "In flight"
    : p.gear
      ? "E / " + p.gear
      : "Skate over pickups";
  $("#speed").textContent = Math.round(p.speed * 3.6) + " km/h";
  $("#skills").textContent =
    "F Parry　 C " +
    (p.fade ? p.fade.toFixed(1) : "Fade") +
    "　 Q Spin　 /　" +
    Math.floor(p.power) +
    " MP";
  $("#hint").textContent = p.wall
    ? "Release to launch"
    : p.grind
      ? "Grind · Space to jump"
      : !practice && hypot(p.x, p.z) > zone.scale.x
        ? "Outside zone"
        : lock
          ? "Locked on · Tab to release"
          : "Shift boost　 /　 Space jump & wallride　 /　 Tab lock";
}
let last = 0,
  acc = 0;
function loop(now) {
  const dt = min((now - last) / 1000, 0.1);
  last = now;
  if (state === "play") {
    acc += dt;
    while (acc >= 1 / 60 && state === "play") {
      update(1 / 60);
      acc -= 1 / 60;
    }
    cam += diff(p.yaw - cam) * (1 - Math.exp(-17 * dt));
    render();
  }
  requestAnimationFrame(loop);
}
overlay("menu");
requestAnimationFrame(loop);
