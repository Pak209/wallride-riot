import * as T from "three";
import { scene, hoop, skater, gold } from "./art.js";
import kiri from "./faces/kiri.webp";
import bo from "./faces/bo.webp";
import juno from "./faces/juno.webp";
import vale from "./faces/vale.webp";
import dez from "./faces/dez.webp";
import hoshi from "./faces/hoshi.webp";
import townsfolk from "./models/townsfolk.glb";
import { pack } from "./src/effects/townsfolk.js";
import { Sim } from "./src/core/sim.js";
import { groundAt, gates, LIMIT, MAPS, map, useMap } from "./src/core/world.js";
import {
  ANIM,
  DIFFICULTY,
  MATCH,
  NET,
  COMBAT,
  CALL,
  TURF,
  TOUCH,
  TIERS,
  RUSH,
  STORY,
  COURSE,
  WATCH,
  HOLO,
  VEIL,
  FINALE,
  WAR,
  RATING,
  CLAIM,
  GADGET,
  TOWN,
  TOLL,
  GANGS,
  SIGNS,
  FUEL,
  JAM,
  POWER,
  SCORE,
  ASSIST,
  FIGHTERS,
} from "./src/core/config.js";
import { detail } from "./src/effects/detail.js";
import { tankOf } from "./src/movement/fuel.js";
import { Input } from "./src/core/input.js";
import { ChaseCamera } from "./src/camera/camera.js";
import { Animator } from "./src/animation/animator.js";
import { RetargetAnimator } from "./src/animation/retarget.js";
import { loadModel, another, glint } from "./src/characters/models.js";
import { Effects } from "./src/effects/fx.js";
import { Sound } from "./src/effects/audio.js";
import { mergeJoints } from "./src/animation/merge.js";
import { GadgetFx } from "./src/effects/gadgets.js";
import { GADGETS, canPlace } from "./src/items/gadgets.js";
import { RushFx, RING, CROWN } from "./src/effects/rush.js";
import { rushGoal, ringCount, ringAt, DRONES } from "./src/core/rush.js";
import { buildCity } from "./src/effects/city.js";
import { held } from "./src/core/goals.js";
import { lights } from "./src/effects/safe.js";
import { forward } from "./src/effects/shapes.js";
import { Loot, hex } from "./src/effects/loot.js";
import { ItemFx, LOOK } from "./src/effects/item-fx.js";
import { Contact, middle } from "./src/effects/place.js";
import { veil } from "./src/effects/veil.js";
import { Hologram, tune } from "./src/effects/hologram.js";
import { loadItems } from "./src/effects/item-models.js";
import { ICONS } from "./src/ui/icons.js";
import { USE_TIME } from "./src/animation/poses.js";
import { knocked, flung, rolled } from "./src/animation/falls.js";
import { clash, tipOf, meeting, ending } from "./src/animation/reactions.js";
import { Hub } from "./src/ui/hub.js";
import { Callout } from "./src/ui/callout.js";
import { nameOf, equip, drop, useItem, isWeapon } from "./src/items/bag.js";
import { grade, placeOf } from "./src/core/score.js";
import { dropdown, closeDropdown } from "./src/ui/dropdown.js";
import { Lobby } from "./src/ui/lobby.js";
import { TouchLayer } from "./src/ui/touch.js";
import { Talk } from "./src/ui/talk.js";
import { StoryPage, stars, giftText } from "./src/ui/story.js";
import {
  CHAPTERS,
  rankOf,
  isBoss,
  beatenBy,
  chaptersOf,
  bossOf,
  streetFight,
} from "./src/story/chapters.js";
import { CREW_LIST, crewOf, holderOf } from "./src/story/crews.js";
import { lens, CUES } from "./src/story/sighting.js";
import { Prologue, SCENES, OPENING, FOES } from "./src/story/prologue.js";
import { Shot } from "./src/camera/shots.js";
import { crewCard, coilsCard, ownEmblem } from "./src/ui/emblem.js";
import { KINDS, foeLook } from "./src/story/foes.js";
import { Story, casting } from "./src/story/story.js";
import { War } from "./src/story/war.js";
import {
  TeamMatch,
  teamBuild,
  scriptOf,
  OURS,
  ROLES,
} from "./src/story/team.js";
import { castOf } from "./src/net/seats.js";
import { settle as settleRating } from "./src/net/rating.js";
import { homeOf, portrait } from "./src/ui/portraits.js";
import { CupPage } from "./src/ui/cups.js";
import * as Cups from "./src/progress/cups.js";
import * as Cross from "./src/progress/crossover.js";
import { HAUNTS, wardAt } from "./src/maps/town.js";
import { Jam, CREW } from "./src/story/jam.js";
import { Town, outside, SIDE } from "./src/story/town.js";
import {
  COOK,
  FRIEND_LINES,
  FOUND_LINES,
  NOODLES,
  WELCOME,
} from "./src/story/townsfolk.js";
import { foeBuild } from "./src/story/foes.js";
import { WarPage, partPic, listed } from "./src/ui/war.js";
import { leftOf, pointsAt } from "./src/progress/stats.js";
import { openWar, closeWar, foeOf } from "./src/progress/wars.js";
import * as Claims from "./src/progress/claims.js";
import {
  movesOf,
  moveOf,
  prizeOf,
  byLevel,
  WINNABLE,
} from "./src/progress/moves.js";
import { Lesson, STAGES, NAMES } from "./src/story/lesson.js";
import { Radar } from "./src/ui/radar.js";
import { Hud } from "./src/ui/hud.js";
import { CourseCard } from "./src/ui/course.js";
import { keyName, rename } from "./src/ui/keys.js";
import { Settings } from "./src/ui/settings.js";
import { cleanBinds, keyFor, namesOf } from "./src/core/binds.js";
import { Bench } from "./src/ui/bench.js";
import { Crowd } from "./src/ui/crowd.js";
import { GREETS } from "./src/net/square.js";
import { Corners } from "./src/effects/corner.js";
import { Music } from "./src/effects/music.js";
import { TRACKS } from "./src/effects/tracks.js";
import { Coach } from "./src/story/coach.js";
import {
  STYLES,
  FEATS,
  Feat,
  openTier,
  styleName,
} from "./src/progress/styles.js";
import { clearEdges, edgeX, edgeY, ROOM } from "./src/ui/edge.js";
import { Host, Guest, cleanName } from "./src/net/room.js";
import * as online from "./src/net/online.js";
import * as rtc from "./src/net/rtc.js";
import { FIRST, LAST } from "./src/core/name.js";
import * as Save from "./src/progress/save.js";
import * as Friends from "./src/progress/friends.js";
import { COSMETICS } from "./src/progress/catalog.js";
import { PARTS } from "./src/progress/parts.js";
const $ = (q) => document.querySelector(q),
  canvas = $("canvas"),
  renderer = new T.WebGLRenderer({ canvas, antialias: true }),
  camera = new T.PerspectiveCamera(62, 1, 0.05, 720);
onresize = () => {
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  tune(renderer);
};
onresize();
pack.data = townsfolk;
const names = ["Kiri Vance", "Bo Mardell", "Juno Reyes", "Vale Sato"],
  colors = [gold, 0xff2470, 0x12cddf, 0x9751eb];
const roster = colors.map((c, i) => skater(i, c));
for (const a of roster) a.body = a.id;
// Three more places, for three a side (online both sides may be the same three).
// Theirs is no body of their own: each match says
// which of the four they use, see `sit`.
const extras = Array.from({ length: MATCH.models - 4 }, (_, i) => i + 4).map(
    (id) => Object.assign(skater(id - 4, colors[id - 4]), { id, body: id - 4 }),
  ),
  everyone = [...roster, ...extras];
const faces = [kiri, bo, juno, vale],
  styles = ["Quick weave", "Double shove", "Glide sweep", "Twist kick"];
// Who the player skates as, and the arena of the last open match. The town has
// a place for both; this computer remembers them.
let me = 0,
  arena = MAPS[0].id;
const remember = (what, value) => {
  try {
    localStorage.setItem("wallride-riot-" + what, value);
  } catch {} // private windows: just not remembered
};
const setSkater = (i) => {
    // Not one of the four who has yet to be found.
    if (!Friends.plays(save, i)) return;
    save.as = i;
    remember("skater", (me = i));
  },
  short = (i) => names[i].split(" ")[0],
  haunt = (i) => wardAt(...HAUNTS[i]).name,
  setArena = (id) => remember("arena", (arena = id));
try {
  const who = +localStorage.getItem("wallride-riot-skater"),
    last = localStorage.getItem("wallride-riot-arena");
  if (names[who]) me = who;
  if (MAPS.some((m) => m.id === last)) arena = last;
} catch {}
// Steering and camera speed, remembered on this computer.
const FEEL = {
  // in the order of the page, with what each starts as
  steering: "modern",
  camera: "1",
  shake: "1",
  difficulty: "normal",
  music: "1",
  thumb: "right",
  slides: "1",
  others: "1",
};
const feels = Object.keys(FEEL).map((key, i) => {
  const box = document.querySelectorAll("#feel select")[i];
  let was = null;
  try {
    was = localStorage.getItem("wallride-riot-" + key);
  } catch {}
  box.value = was || FEEL[key];
  if (box.selectedIndex < 0) box.value = FEEL[key];
  box.onchange = () => {
    setFeel();
    remember(key, box.value);
  };
  return box;
});
const [steering, camSpeed, shaking, hardness, tunes, thumb, slides, company] =
  feels;
const binds = cleanBinds(
  (() => {
    try {
      return JSON.parse(localStorage.getItem("wallride-riot-binds"));
    } catch {
      return null;
    }
  })(),
);
const setFeel = () => {
  input.modern = steering.value === "modern";
  input.speed = +camSpeed.value;
  chase.steady = +shaking.value;
  // Online the host's room says how hard the bots are.
  if (!room) sim.level = DIFFICULTY[hardness.value];
  music.setLevel(+tunes.value);
  touch.reach = +slides.value;
  touch.setHand(thumb.value === "left");
};
const setBinds = () => {
  input.binds = binds;
  input.clear();
  rename(namesOf(binds));
  touch.setPlaces(binds.glass);
};
const drops = feels.map((q) =>
  dropdown(q, { about: (o) => ({ note: o.dataset.note }) }),
);
const { sin, cos, max, min, floor, ceil } = Math;
const disk = () => localStorage,
  save = Save.load(disk);
if (!Friends.plays(save, me)) me = save.as;
save.as = me;
let earned = null;
const sim = new Sim(),
  input = new Input(),
  sound = new Sound(),
  music = new Music(sound, TRACKS),
  touch = (input.touch = new TouchLayer($("#hud"), input, {
    wake: () => sound.start(),
    pause: () => state === "play" && overlay("pause"),
  })),
  chase = new ChaseCamera(camera),
  shot = new Shot(camera), // stands still while somebody talks
  fx = new Effects(
    scene,
    camera,
    everyone.map((a) => a.c),
  ),
  anims = everyone.map((a) => new Animator(a));
// Puts a look on a skater. Rivals without one wear their own colours.
const bodies = [],
  looks = [];
const PLAIN = Save.lookFor(Save.newSave(), 0);
function dress(i, look = PLAIN) {
  looks[i] = look;
  // A hologram leaves a trail of its own light and wears no aura, nor what it has on.
  const lit = HOLO.kinds[holos[i].kind];
  bodies[i]?.put(look);
  bodies[i]?.gear.hide(!!lit);
  fx.trails[i].paint(
    lit ? [lit.glow, lit.edge] : COSMETICS.trail[look.trail].colors,
    lit ? 1 : look.loud.trail,
  );
  fx.wakes.paint(i, lit ? lit.glow : 0);
  fx.aura(i, lit ? null : COSMETICS.aura[look.aura], look.loud.aura);
}
const hitColor = (a) => COSMETICS.spark[looks[a.id].spark].color ?? a.c;
// Test builds: ?bare=13 leaves skaters 1 and 3 without their models.
const bare =
  typeof DEBUG !== "undefined" && DEBUG
    ? new URLSearchParams(location.search).get("bare") || ""
    : "";
// Rigged models replace the procedural bodies as each one finishes decoding.
const modelsReady = Promise.all(
  roster.map(async (a, i) => {
    try {
      const m = bare.includes(i) ? null : await loadModel(i, colors[i]);
      if (m) {
        anims[i] = new RetargetAnimator(a, m.model, m.height);
        forward(a.root);
        bodies[i] = m;
        dress(i, looks[i]);
        warm();
      }
    } catch (e) {
      console.warn("Model " + names[i] + " unavailable: " + e.message);
    }
  }),
);
// The town is behind the title while the models are still on their way.
modelsReady.then(() => script?.town && corners.warm(p.id));
// Signs are painted with the game's font, so wait for it.
let city = null,
  drawn = null,
  fontReady = false;
// Builds the scenery of the current arena, replacing the last one.
function drawMap() {
  if (drawn === map) return;
  const old = city;
  if (old) old.leave();
  drawn = map;
  city = buildCity(scene, map);
  warm();
  // Freed last, so that shaders both arenas use are kept: throwing them away
  // before they were ever drawn with makes the browser complain.
  if (old) old.dispose();
}
// Compiles every shader the scene can need, the holograms' included: the
// first one to appear would otherwise stall the frame it appears in.
function warm() {
  for (const h of holos) (h.put(true), loot.shine(h.a.id, h.tool));
  renderer.compile(scene, camera);
  for (const h of holos)
    (h.put(h.kind > 0), loot.shine(h.a.id, h.kind ? h.tool : null));
}
const cityReady = document.fonts
  .load("italic 40px race")
  .catch(() => {})
  .then(() => {
    fontReady = true;
    drawMap();
  });
// Moves the game to another arena. Takes effect at the next start().
function setMap(id) {
  if (map.id !== id) useMap(id);
  if (fontReady) drawMap();
}
let p,
  ward = { at: null, door: null }, // where one comes back to in town
  state,
  practice,
  script = null, // the chapter or lesson being played
  tip = "", // a hint that replaces the usual one for `tipT` seconds
  tipT = 0,
  freeze = 0,
  slow = 0,
  slowRate = 1,
  notice = 0,
  endT = 0, // seconds until the report, once a match is over
  coach = null, // Dez in the very first fight
  feat = null, // what this fight counts towards a style, see styles.js
  warned = 0, // times told in this fight that jabs are read
  mapSeen = false, // the whole map was opened, so its hint can go
  shutTill = 0, // until then nobody is told again that a move is not won
  overAt = 0, // when that was, by `clock`
  hammered = 0, // when the mouse was last clicked at the end, in milliseconds
  deafTill = 0, // and until when that may count for nothing
  upAt = false, // the winner was in the air then
  downFor = 0, // and how long he has been down again
  clock = 0;
const zone = hoop(scene, 0xff3922, 1, 0.011);
// The ring is hidden by slopes, so a faint wall of light shows it too.
const curtain = new T.Mesh(
  new T.CylinderGeometry(1, 1, 30, 72, 1, true).translate(0, 15, 0),
  new T.MeshBasicMaterial({
    color: 0xff3922,
    transparent: true,
    opacity: 0.1,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    fog: false,
  }),
);
scene.add(curtain);
const loot = new Loot(scene, sim.drops, everyone);
const holos = everyone.map((a) => new Hologram(a)),
  contacts = (fx.contacts = everyone.map((a) => new Contact(a)));
const itemFx = new ItemFx(scene, fx, everyone);
const itemsReady = loadItems()
  .then((m) => loot.adopt(m))
  .catch((e) => console.warn("Item models unavailable: " + e.message));
const rushFx = new RushFx(scene),
  gadgetFx = new GadgetFx(scene, (a) => bodies[a.id]?.skin);
// How far each is from the lens, and so in how much detail they are drawn. Not kept
// on the skaters, whose numbers all go over the wire.
const sights = everyone.map((a) => ({ a, far: 0, level: null }));
const lockRing = hoop(scene, 0xffffff, 1.05, 0.09);
mergeJoints(scene); // fences, rooftops and weapons
for (const a of everyone) {
  forward(a.root);
  forward(loot.held[a.id]);
  a.root.visible = a.pad.visible = a.id < 4;
}
// Gives one of the two extra places a body. Each is made once and kept.
const suits = extras.map((a) => ({
  [a.body]: { rig: rigOf(a), anim: null, look: null, contact: null },
}));
function rigOf({ root, hips, chest, head, limbs, pad, c }) {
  return { root, hips, chest, head, limbs, pad, c };
}
function sit(a, body) {
  const all = suits[a.id - 4];
  a.root.visible = a.pad.visible = false;
  let q = all[body];
  if (!q) {
    const rig = skater(body, colors[body]);
    q = all[body] = { rig: rigOf(rig), anim: null, look: null, contact: null };
  }
  Object.assign(a, q.rig, { body });
  q.contact ||= q.anim ? null : new Contact(a);
  if (!q.look) {
    const look = another(body, colors[body], lights[a.id].light);
    if (look) {
      q.look = look;
      q.anim = new RetargetAnimator(a, look.model, look.height);
      const old = [];
      a.root.traverse((o) => o.isMesh && !o.isSkinnedMesh && old.push(o));
      for (const o of old) o.removeFromParent();
    } else q.anim = new Animator(a); // its model is not there yet
    forward(a.root);
  }
  anims[a.id] = q.anim;
  bodies[a.id] = q.look;
  contacts[a.id] = q.contact;
  return a;
}
const texts = new Map();
// Touch the page only when a value really changes.
function put(q, s) {
  if (texts.get(q) === s) return;
  texts.set(q, s);
  $(q).textContent = s;
}
// A `call` is what a boss shouts: small, and clear of the fight.
const word = { el: $("#msg"), on: false, wide: 0, high: 0, top: 0, x: 0 },
  callout = new Callout();
function say(s, t = 0.62, call = false) {
  put("#msg", s);
  word.el.classList.toggle("call", call);
  notice = t;
  word.on = true;
  word.wide = 0;
}
// It keeps clear of the heads and trunks of those who fight.
function drawCall(dt) {
  if (!word.on) return callout.rest();
  if (!word.wide) {
    word.wide = word.el.offsetWidth;
    word.high = word.el.offsetHeight;
    word.top = word.el.offsetTop;
  }
  callout.clear();
  for (const a of sim.team) {
    if (!a.root.visible) continue;
    if (a !== p && Math.hypot(a.rx - p.rx, a.rz - p.rz) > CALL.reach) continue;
    // From the top of the head to the hips, as they are drawn.
    v.set(0, 0.3, 0).applyMatrix4(a.head.matrixWorld);
    v.applyMatrix4(camera.matrixWorldInverse);
    if (v.z > -camera.near) continue;
    const one =
        ((camera.projectionMatrix.elements[5] / -v.z) * innerHeight) / 2,
      side = 0.28 * one;
    v.applyMatrix4(camera.projectionMatrix);
    const x = ((1 + v.x) * innerWidth) / 2,
      y = ((1 - v.y) * innerHeight) / 2;
    v.setFromMatrixPosition(a.hips.matrixWorld).project(camera);
    const hx = ((1 + v.x) * innerWidth) / 2,
      hy = ((1 - v.y) * innerHeight) / 2;
    callout.body(
      min(x, hx) - side,
      max(x, hx) + side,
      min(y, hy) - max(0, a.vy) * CALL.ahead * one,
      max(y, hy),
    );
  }
  const at = callout.place(word.wide, word.high, word.top, innerWidth, dt);
  if (Math.abs(at - word.x) < 0.5) return;
  word.x = at;
  word.el.style.setProperty("--x", at.toFixed(1) + "px");
}
const radar = new Radar($("#radar")),
  hud = new Hud($("#hud"));
const corners = new Corners(colors, PLAIN); // the crews in the streets of the town
let cued = 0; // sounds of the intro's climb so far
const PAGES = [
  "play",
  "hub",
  "lobby",
  "story",
  "war",
  "cups",
  "talk",
  "settings",
];
function overlay(m) {
  state = m;
  closeDropdown();
  for (const d of drops) d.sync();
  input.clear();
  $("#menu").hidden = PAGES.includes(m);
  $("#menu").scrollTop = 0;
  $("#hud").hidden = m !== "play";
  $("#lobby").hidden = m !== "lobby";
  $("#hub").hidden = m !== "hub";
  $("#chapters").hidden = m !== "story";
  $("#war").hidden = m !== "war";
  $("#cups").hidden = m !== "cups";
  $("#talk").hidden = m !== "talk";
  $("#settings").hidden = m !== "settings";
  sound.ride(p || {}, false);
  if (m === "play") return;
  radar.wide = false;
  document.exitPointerLock?.();
  $("details").open = false;
  $("#menu").classList.toggle("pause", m !== "title");
  $("#menu").classList.toggle("title", m === "title");
  // The report is beside whoever has won, and he lives on.
  $("#menu").classList.toggle("over", m === "result");
  const scripted = !!script,
    out = !!script?.town, // on the street: there is nothing to go back to
    intro = !!script?.intro,
    done =
      m === "result" && scripted && !script.war && !script.jam && !script.team; // the big button leads home
  $("#play").hidden = $("details").hidden = m === "title";
  $("#home").hidden =
    out ||
    (done &&
      (practice ||
        (sim.won &&
          (script.chapter.street || Save.after(save, script.index) < 0))));
  $("#map").hidden =
    !scripted ||
    out ||
    intro ||
    script.war ||
    script.jam ||
    script.team ||
    practice;
  $("#skip").hidden = !(scripted && (practice || intro) && m === "pause");
  $("#skip").textContent = intro ? "Skip the intro" : "Skip this drill";
  if (PAGES.includes(m)) return;
  $("#bag").hidden = m !== "pause";
  $("#report").hidden = m !== "result" || practice;
  $("#home").textContent = room
    ? "Leave the room"
    : save.war
      ? "Give up and lose " + listed(save.war.mine)
      : save.turf.on && m === "pause"
        ? "Give up and lose " + Claims.wardName(save.turf.on)
        : script?.cup && m === "pause"
          ? "Give up this match"
          : "Back to town";
  if (m === "pause") drawBag();
  if (m === "result" && !practice) drawReport();
  $("h1").innerHTML =
    m === "title"
      ? FIRST + "<br> <em>" + LAST + "</em>"
      : m === "pause"
        ? room
          ? "Still live"
          : "Paused"
        : sim.won
          ? "Victory"
          : !p.hp
            ? "Knockout"
            : sim.byTurf
              ? "Turf lost"
              : "Time up";
  $("#menu > p").textContent =
    m === "title"
      ? touch.on
        ? "Tap to skate"
        : "Press any key to skate"
      : m === "result"
        ? (sim.byTurf && sim.won ? "Turf win / " : "") +
          p.kos +
          " KOs / " +
          p.bestCombo +
          " hit combo / " +
          Math.floor(sim.time) +
          " sec"
        : script?.jam
          ? "Trick Jam　 /　 " + script.progress(sim)
          : script?.war
            ? "First to " + WAR.need + " rounds　 /　 " + script.progress()
            : script?.town
              ? "Kagari Ward　 /　 " + script.progress()
              : script && practice
                ? card.clock + "　 /　 " + script.step.name
                : script?.online
                  ? script.size + " against " + script.size
                  : "Last skater standing　 /　 or hold five tags";
  $("#play").textContent =
    m === "pause"
      ? "Resume"
      : room?.lobby?.quick
        ? "Next match"
        : room
          ? "Back to the room"
          : "Rematch";
  if (scripted && m === "result") drawEnding();
}
function start(training, quiet = false) {
  script = null;
  // The locker shows a skater where it was opened from.
  setMap(quiet ? TOWN_ID : arena);
  p = roster[me];
  for (const a of roster) {
    a.who = "";
    a.build =
      a === p
        ? Save.buildFor(save, a.id)
        : Save.rivalBuild(save, p.id, Math.random);
    dress(a.id, a === p ? Save.lookFor(save, a.id) : PLAIN);
  }
  begin([p, ...roster.filter((a) => a !== p)], training);
  if (!quiet) go(training ? "Follow the green light" : "Go!");
}
// Resets everything for a new match between these skaters.
function begin(team, training, story = null) {
  practice = training;
  // Whoever got past the question some other way is whom they skate as.
  if (save.first < 0 && !room && !training && !story?.town)
    Friends.choose(save, me);
  freeze = slow = endT = acc = 0;
  earned = null;
  for (const a of everyone) {
    a.victory = false;
    a.ko = a.useT = a.shellHit = 0;
    // How the last match ended stays with nobody, nor does the light of one who
    // cannot be hurt: the locker shows a skater without a match.
    ending(anims[a.id], 0, camera.position);
    lights[a.id].update(false, true, a.c, 0);
    // Everyone starts in their own paint, the locker's skater too. A course
    // that wants holograms sets them after this.
    a.holo = 0;
    wear(a, 0);
    if (!team.includes(a))
      a.root.visible = a.pad.visible = loot.held[a.id].visible = false;
  }
  feed.length = 0;
  drawFeed();
  if (!room) sim.level = DIFFICULTY[hardness.value];
  sim.start(team, training, false, story);
  const open = openTier(save.avatars[p.id]);
  feat = training || story?.town || !open ? null : new Feat(open);
  warned = 0;
  coach = null;
  rivals = team.filter((a) => a !== p);
  $("#bars").innerHTML = "<i></i>".repeat(rivals.length);
  tipT = feat ? 8 : 0;
  if (feat) tip = "Challenge: " + FEATS[open.feat];
  bars = [...$("#bars").children].map((el, i) => {
    if (rivals[i].who) el.dataset.who = rivals[i].who;
    // The guide has a name over its head and no health to show.
    if (rivals[i].holo === 2) {
      el.className = "guide";
      el.dataset.who = NAMES.guide;
    } else if (story?.town) el.className = "guide";
    return { el, tag: "", hp: -1 };
  });
  for (const a of sim.team) ((a.rx = a.x), (a.ry = a.y), (a.rz = a.z));
  fx.reset(sim.team);
  itemFx.reset();
  chase.reset(p.yaw);
  chase.others = sim.team;
  $("#hud").classList.remove("over");
}
function go(text) {
  overlay("play");
  bagText = "";
  say(text, 1.2);
  sound.start();
  sound.tone(530, 185, 0.13);
}
let bars = [],
  rivals = [];
$("#play").onclick = () =>
  state === "pause"
    ? overlay("play")
    : room
      ? openLobby()
      : script
        ? afterwards()
        : start(practice);

$("#map").onclick = () => openStory();

$("#skip").onclick = () => skipStep();
$("#home").onclick = () => (room ? leave() : home());
$("#menu").addEventListener("pointerdown", () => {
  if (state === "title") setOff();
});
$("#pause").onclick = () => overlay("pause");
onblur = () => {
  if (state === "play") overlay("pause");
};
onkeydown = (e) => {
  if (state === "title") {
    if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey)
      (e.preventDefault(), setOff());
    return;
  }
  if (state === "lobby") return; // typing a name or a code
  // While something is shown, any key but Escape is in a hurry.
  if (state === "play" && script?.star && e.code !== "Escape" && !e.metaKey) {
    if (!e.repeat) script.seen();
    return e.preventDefault();
  }
  if (state === "talk") {
    // A held key must not answer a question that has only just appeared.
    if (e.repeat) return void e.preventDefault();
    if (["Space", "Enter"].includes(e.code)) {
      // An answer that has the focus takes these itself.
      if (e.target.closest?.("nav, .skip")) return;
      e.preventDefault();
      talk.next();
    } else if (e.code === "Escape")
      // A question has no Skip: Escape leaves it unanswered.
      talk.choices ? ((talk.live = false), back()) : talk.finish();
    return;
  }
  if (e.code === "Escape" && ["story", "war", "cups"].includes(state))
    return home();
  if (state === "settings") return; // it has keys of its own
  if (e.repeat)
    return state === "play" && !e.metaKey ? e.preventDefault() : undefined;
  if (e.code === "Escape" && state === "pause") return overlay("play");
  if (state === "lobby") return;
  if (e.code === "Escape" && state === "hub") return closeHub();
  if (state !== "play" || e.metaKey) return;
  e.preventDefault();
  if (endT > 0) return hasten();
  if (
    script?.town &&
    (e.code === "KeyM" || (radar.wide && e.code === "Escape"))
  )
    return void (radar.wide = !radar.wide);
  if (e.code === "Escape") return overlay("pause");
  if (e.code === "Enter" && script && practice) return void script.skip(sim);
  if (keyFor(binds, e.code) === "KeyH" && script && practice)
    return showAgain();
  input.press(e.code);
};
onkeyup = (e) => input.lift(e.code);
$("#watch").onpointerdown = (e) => {
  e.preventDefault();
  script?.seen?.();
};
canvas.onmousedown = (e) => {
  if (state !== "play") return;
  if (script?.star) return script.seen();
  if (endT > 0) return hasten(performance.now());
  input.down(e.button === 2 ? "KeyX" : "KeyZ");
  canvas.requestPointerLock?.()?.catch(() => {});
};
onmouseup = (e) => input.up(e.button === 2 ? "KeyX" : "KeyZ");
addEventListener("wheel", (e) => {
  if (state === "play" && Math.abs(e.deltaY) > 3 && clock - wheelAt > 0.18) {
    wheelAt = clock;
    input.tap.add("wheel");
  }
});
oncontextmenu = (e) => e.preventDefault();
onmousemove = (e) => {
  if (document.pointerLockElement && state === "play") {
    input.lookX += e.movementX;
    input.lookY += e.movementY;
  }
};

// -------------------------------------------------------------- settings
const settings = new Settings($("#settings"), {
  binds,
  save,
  held: () => input.held,
  left: () => thumb.value === "left",
  changed() {
    setBinds();
    remember("binds", JSON.stringify(binds));
  },
  // Nowhere but in town, or a match would be lost or won twice.
  calm: () => !room && !!script?.town,
  about: (s) =>
    "best level " +
    max(...s.avatars.map((a) => a.level)) +
    ", " +
    s.volts +
    " volts" +
    ", " +
    s.matches +
    (s.matches === 1 ? " match" : " matches"),
  before() {
    try {
      const was = localStorage.getItem(BEFORE);
      return was ? Save.clean(JSON.parse(was)) : null;
    } catch {
      return null;
    }
  },
  put(next) {
    try {
      localStorage.setItem(BEFORE, JSON.stringify(save));
      localStorage.setItem(Save.KEY, JSON.stringify(next));
    } catch {
      return say("This browser keeps nothing", 2);
    }
    location.reload(); // everything that holds the old one starts over
  },
  close: () => overlay("pause"),
});
const BEFORE = Save.KEY + "-before";
$("#setup").onclick = () => {
  overlay("settings");
  settings.open();
};
// ---------------------------------------------------------------- locker
const hub = new Hub($("#hub"), {
  save,
  names,
  colors,
  faces: [kiri, bo, juno, vale],
  icons: () => ICONS,
  commit() {
    const ok = Save.store(disk, save);
    stage();
    return ok;
  },
  pick(i) {
    setSkater(i);
    stage();
  },
  preview: (look) => {
    dress(me, Save.lookFor(save, me, look));
    shown = look;
  },
  close: closeHub,
});
// What is being tried on in the locker, and how far the skater has turned and the
// camera has come for it.
let shown = {},
  turned = 0,
  close = 0;
// Back to the screen from which the locker was opened.
let hubFrom = null;
function closeHub() {
  const back = hubFrom || home;
  hubFrom = null;
  back();
}
// Stands the chosen skater on a rooftop so the locker shows the real thing.
function stage() {
  start(true, true);
  shown = {};
  Object.assign(p, {
    x: map.stage[0],
    y: groundAt(map.stage[0], map.stage[1], 99),
    z: map.stage[1],
    yaw: map.stage[2],
    speed: 0,
    vx: 0,
    vz: 0,
  });
  p.rx = p.x;
  p.ry = p.y;
  p.rz = p.z;
  for (const a of roster)
    if (a !== p)
      a.root.visible = a.pad.visible = loot.held[a.id].visible = false;
}
// `only`: a shop in town sells its own things and nothing else.
function openHub(tab, only = false) {
  stage();
  overlay("hub");
  hub.open(p.id, tab, only);
}
function renderHub(dt) {
  clock += dt;
  glint.value = clock;
  const soon = 1 - Math.exp(-7 * dt),
    to =
      shown.head || shown.face || shown.hair
        ? 1
        : shown.coils || shown.fit || hub.tab === "workshop"
          ? -1
          : 0;
  turned += ((shown.back ? 2.3 : 0) - turned) * soon;
  close += (to - close) * soon;
  p.yaw = map.stage[2] + turned;
  p.root.visible = p.pad.visible = true;
  anims[p.id].update(dt, p.x, p.y, p.z, clock);
  contacts[p.id].update(anims[p.id], dt);
  veil.lens.value = 0; // here he is looked at from close by
  p.root.updateMatrixWorld(true);
  fx.shed(p.id, p.x, p.y, p.z, dt);
  fx.motes.update(dt, camera);
  loot.hold(p, true, clock, dt);
  // Its weapon would be in front of what is tried on.
  if (Object.keys(shown).some((k) => k !== "weapon"))
    loot.held[p.id].visible = false;
  loot.held[p.id].rotation.set(0.2, 0.6, p.gear === "BOOMERANG" ? 0 : 0.35);
  loot.update(sim, clock, camera, false);
  if (city) city.update(sim, clock, true, camera.position);
  zone.visible = curtain.visible = lockRing.visible = false;
  // The panel covers the left, so the skater stands right of centre.
  const wide = camera.aspect > 1.3;
  const span = 1 - 0.5 * Math.abs(close),
    high = 0.55 * close;
  camera.position.set(
    p.x + 1.5 * span,
    p.y + 1.45 + high * 0.6,
    p.z - 4.6 * span,
  );
  camera.up.set(0, 1, 0);
  camera.lookAt(p.x + (wide ? 1.75 * span : 0), p.y + 1.12 + high, p.z);
  camera.fov = 42;
  // Nothing that stands between the two is drawn.
  const { near } = camera;
  camera.near = 4.84 * span - 1.45;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  camera.near = near;
  camera.updateProjectionMatrix();
}
let wheelAt = 0,
  bagText = "";
const line = (tag, text, cls = "") => {
  const e = document.createElement(tag);
  e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
// The bag, managed while the match is paused.
function drawBag() {
  const box = $("#bag"),
    pics = ICONS;
  box.replaceChildren(
    ...p.bag.map((s, i) => {
      const d = document.createElement("div");
      if (!s) {
        d.append(
          line("i", ""),
          line("div", "Empty"),
          line(
            "span",
            i < 3 ? "Weapon slot " + (i + 1) : "Power-up slot " + (i + 1),
          ),
        );
        return d;
      }
      d.style.setProperty("--t", hex(TIERS[s.tier].color));
      if (p.hand === i) d.className = "on";
      const pic = line("i", "");
      pic.style.backgroundImage = `url(${pics[s.kind]})`;
      d.append(
        pic,
        line("div", nameOf(s.kind)),
        line(
          "span",
          TIERS[s.tier].name +
            (isWeapon(s.kind)
              ? s.cool > 0
                ? " / Ready in " + ceil(s.cool) + " sec"
                : " / " + s.uses + " left"
              : ""),
        ),
      );
      const act = (label, fn, key) => {
        // The host decides online, so there it is a key press like any other.
        if (room && !key) return;
        const b = line("button", label);
        b.onclick = () => {
          if (room) {
            input.tap.add(key);
            setTimeout(() => state === "pause" && drawBag(), 250);
            return;
          }
          fn();
          sim.drain(handle);
          drawBag();
        };
        d.append(b);
      };
      if (i < 3)
        act(
          p.hand === i ? "Put away" : "Hold",
          () => equip(p, i, sim),
          "Digit" + (i + 1),
        );
      else act("Use", () => useItem(p, i, sim), "Digit" + (i + 1));
      if (!s.own)
        act("Drop", () => drop(p, i, sim), p.hand === i ? "KeyG" : "");
      return d;
    }),
  );
}
function settleUp() {
  if (practice && script?.prize) return;
  if (practice && script && !earned) {
    earned = { volts: Save.passLesson(save) };
    return void Save.store(disk, save);
  }
  if (practice || earned) return;
  const best = () => max(...save.avatars.map((a) => a.level)),
    was = best();
  // A lost chapter pays for what was done in it, not for turning up.
  earned = Save.reward(save, p.id, {
    score: p.score * (script?.jam ? JAM.pay : 1),
    kos: p.kos,
    place: script?.jam
      ? script.place
      : script?.online
        ? sim.won
          ? 1
          : 0
        : script
          ? 0
          : placeOf(sim, p),
    won: sim.won,
    purse: p.tally.purse,
    xp: p.tally.xp,
    base: !script || !!script.jam || !!script.online || sim.won,
  });
  if (script?.war) {
    const { offer } = script;
    if (offer.claim) earned.claim = Claims.closeClaim(save, offer, sim.won);
    else earned.war = closeWar(save, sim.won);
    earned.called = Claims.countDuel(save);
  } else if (script?.jam) earned.jam = Save.noteJam(save, arena, p.score);
  else if (script?.team) {
    if (script.cup) {
      earned.cup = Cups.endMatch(save, sim.won);
      if (earned.cup?.xp) Save.gainXp(save, p.id, earned.cup.xp, earned);
    }
    if (script.callout) {
      earned.settled = Cross.member(Cross.settleCall(save, sim.won));
      script.callout = "";
    }
  } else if (script?.chapter.street) {
    const { crew, n } = script.chapter.street,
      key = Cross.keyOf(crew, n);
    if (sim.won) {
      earned.street = Save.beatStreet(save, crew, n);
      if (Cross.winBack(save, key)) earned.back = Cross.member(key);
    }
  } else if (script) {
    earned.gift = Save.clearChapter(save, script.index, script.stars);
    if (earned.gift) earned.move = prizeOf(script.chapter);
    // What the boss had on goes straight on to the skates that beat them.
    if (earned.move) {
      const all = save.cosmetics.includes("mod:full");
      Save.wear(save, p.id, "mod", all ? "full" : earned.move.mod);
    }
    Save.noteTry(save, script.chapter, sim.won);
  }
  // Somebody may have been waiting for just this.
  const { street } = script?.chapter || {},
    over = Cross.favour(save, {
      type: script?.war
        ? "war"
        : script?.jam
          ? "jam"
          : street
            ? "street"
            : "match",
      won: sim.won,
      place: script?.jam ? script.place : 0,
      parries: p.tally.parries,
      rushes: p.tally.rushes,
      key: street && Cross.keyOf(street.crew, street.n),
    });
  if (over) earned.over = Cross.member(over);
  earned.risen = byLevel(was, best());
  if (feat?.over(sim.won) && Save.winStyle(save, p.id)) {
    const a = save.avatars[p.id],
      q = STYLES[p.id];
    earned.style = {
      name: styleName(p.id, a.style, a.way),
      text:
        a.style < 2
          ? q.text
          : a.style < 3
            ? q.paths[a.way].text + ". Choose your path at the Pagoda of forms"
            : q.end.text,
      how: a.style < 3 ? 1 : 2,
    };
  }
  earned.saved = Save.store(disk, save);
}
function drawReport() {
  settleUp();
  const t = p.tally,
    r = earned,
    a = save.avatars[p.id],
    table = document.createElement("table"),
    pay = line("div", "", "pay"),
    row = (k, v) => {
      const tr = document.createElement("tr");
      tr.append(line("td", k), line("td", v));
      table.append(tr);
    };
  row("Tricks", t.trick.toLocaleString("en-US"));
  row("Combat", t.combat.toLocaleString("en-US"));
  row("Tags and rushes", t.goal.toLocaleString("en-US"));
  row("Performance", t.bonus.toLocaleString("en-US"));
  row(
    "Total",
    p.score.toLocaleString("en-US") + (r.record || r.jam ? " / New best" : ""),
  );
  row("Best line", t.bestLine.toLocaleString("en-US"));
  if (t.purse) row("Volts picked up", t.purse.toLocaleString("en-US"));
  row("Top speed", Math.round(t.top * 3.6) + " km/h");
  const add = (text, strong) => {
    const d = line("div", "");
    d.append(line("b", strong), text);
    pay.append(d);
  };
  add(" volts", "+" + r.volts);
  add(" XP", "+" + r.xp);
  if (ranked)
    add(
      " against people (" + (ranked.by < 0 ? "" : "+") + ranked.by + ")",
      "Rating " + ranked.at,
    );
  if (r.levels)
    add(
      " / " +
        r.levels +
        (r.levels > 1 ? " skill points" : " skill point") +
        (pointsAt(a.level) > pointsAt(a.level - r.levels)
          ? ", and as many for your stats"
          : " to spend"),
      "Level " + a.level,
    );
  if (r.gift) add(" gift", giftText(r.gift));
  if (r.move) {
    add(
      " dropped by " + crewOf(script.chapter.arena).boss,
      COSMETICS.mod[r.move.mod].name,
    );
    add(" is yours　 /　 " + r.move.text, r.move.name);
  }
  if (r.cup) {
    const { cup: c, round, champion, second, again } = r.cup;
    if (champion) add(" is yours", "The " + c.name);
    else if (again) add(" / the same match once more", "One retry");
    else if (second) add(" / your fee comes back", "Lost in the final");
    else if (!r.cup.won)
      add(" of the " + c.name, "Out in round " + (round + 1));
    else add(" is next", Cups.ROUNDS[round + 1]);
    if (r.cup.volts)
      add(champion ? " volts prize" : " volts", "+" + r.cup.volts);
    if (r.cup.xp) add(" XP for the cup", "+" + r.cup.xp);
    if (r.cup.badge) add(" is your new rank", r.cup.badge);
    if (r.cup.call) {
      const m = Cross.member(r.cup.call);
      add(
        " wants " + m.name + " back　 /　 Settle it at the cup hall",
        m.crew.name,
      );
    }
  }
  if (r.over)
    add(
      Cross.standing(save, r.over.key) === "mine"
        ? " skates for you now"
        : " comes whenever you ask",
      r.over.name + " of " + r.over.crew.name,
    );
  if (r.back) add(" is back with you", r.back.name);
  if (r.settled)
    add(
      sim.won ? " stays with you" : " goes back. Win them again in the street",
      r.settled.name,
    );
  if (r.street) {
    const k = crewOf(script.chapter.arena),
      [n, of] = Save.callFor(save, k.id).street;
    add(" volts from " + script.chapter.name, "+" + r.street);
    add(
      n < of
        ? " of " + k.name + " beaten in the street"
        : " has nobody left. " + k.boss + " will fight you now",
      n < of ? n + " of " + of : k.name,
    );
  }
  for (const m of r.risen || []) add(" is yours　 /　 " + m.text, m.name);
  if (r.style) {
    add(" is yours　 /　 " + r.style.text, r.style.name);
    add(
      touch.on
        ? r.style.how > 1
          ? "Slide Attack, Guard, Attack"
          : "Slide from Attack to Guard when a hit lands"
        : key("light") +
            ", then " +
            key("parry") +
            " as it lands" +
            (r.style.how > 1 ? ", then " + key("light") : ""),
      "",
    );
  }
  const next = Save.ahead(save, p.id);
  if (next) {
    const box = line("div", "", "ahead"),
      bar = line("div", ""),
      fill = line("u", "");
    fill.style.width = 100 * next.share + "%";
    bar.append(fill);
    box.append(
      next.feat
        ? "Challenge: " + next.name
        : "Next: " + next.name + ", level " + next.level,
      bar,
      next.feat
        ? FEATS[next.feat]
        : next.left.toLocaleString("en-US") + " XP to go",
    );
    pay.append(box);
  }
  if (!r.saved) add("This browser is blocking saves", "");
  $("#report").replaceChildren(
    r.claim
      ? spoils(r.claim)
      : r.war
        ? prize(r.war)
        : script && !script.jam && !script.team && !script.chapter?.street
          ? stars(script.stars)
          : line("div", grade(p.score), "grade"),
    table,
    pay,
  );
}

// What came of a duel for a ward, a relic or Pair Zero.
function spoils({ won, kind, ward: id, relic, volts }) {
  const box = line("div", "", won ? "prize" : "prize lost"),
    name = id && Claims.wardName(id);
  if (won) box.append(ownEmblem(Claims.emblemOf(save)));
  box.append(
    line(
      "b",
      won
        ? {
            take: name + " is yours",
            keep: name + " stays yours",
            relic: "Won " + Claims.RELICS.find((r) => r.id === relic)?.name,
            zero: "Pair Zero is yours",
          }[kind] +
            " +" +
            volts +
            " volts"
        : kind === "keep"
          ? name + " is theirs again"
          : "Nothing lost. Try again",
    ),
  );
  return box;
}
// What changed hands in a Coil Duel.
function prize({ won, got, lost, volts }) {
  const box = line("div", "", won ? "prize" : "prize lost");
  for (const id of won ? got : lost) box.append(partPic(id));
  box.append(
    line(
      "b",
      won
        ? got.length
          ? "Won " + listed(got)
          : "You have enough of those: +" + volts + " volts"
        : "Lost " + listed(lost),
    ),
  );
  return box;
}

// ---------------------------------------------------------------- feedback
const nameFor = (a) => a.who || names[a.body].split(" ")[0];
let toolTips = 0; // how often it was said what a gadget does
// Everybody on the map, and the copies that pass for somebody.
function dotted() {
  const copies = sim.team.flatMap((a, i) => {
    const t = sim.traps[i];
    return t.live && t.kind === 2
      ? [
          {
            x: t.x,
            z: t.z,
            c: a.c,
            side: a === p ? -1 : a.side,
            hp: 1,
            faint: a === p || (!!a.side && a.side === p.side),
          },
        ]
      : [];
  });
  if (script?.places)
    for (const { a } of crowd.square?.here || [])
      copies.push({ x: a.x, z: a.z, c: a.c, side: 0, hp: 1 });
  return copies.length ? [...sim.team, ...copies] : sim.team;
}
const near = (a) => a === p || Math.hypot(a.x - p.x, a.z - p.z) < 14;
function stop(t, rate = 0) {
  if (room) return; // everyone shares one clock
  freeze = max(freeze, t);
  if (rate) ((slow = rate), (slowRate = 0.28));
}
const HYPE = 0xff5ad0,
  RUSH_CALL = {
    drones: "Drones! Smash them",
    race: "Race! First through the rings",
    crown: "Grab the crown and keep it",
  };
// Blows that landed in this frame, and whoever went down by one. They flash when
// the skaters have been moved: on the one who is hit, as close to the fist,
// skate or weapon as he is, and behind a body that falls.
const blows = [],
  downs = [],
  clashes = [],
  flash = new T.Vector3();
function spark(a, b, mv) {
  const big = mv.kb >= COMBAT.tumble || mv.heavy,
    color = hitColor(a);
  // What hits everybody around comes from where the attacker is, and what flies
  // from where it is: on its way back that is the other side.
  if (a.move?.id !== mv.id || !anims[a.id].lands(flash)) {
    if (a.shot.live) flash.set(a.shot.x, a.shot.y, a.shot.z);
    else flash.set(a.rx, a.ry + (mv.pose === "sweep" ? 0.4 : 1.2), a.rz);
  }
  anims[b.id].touch(flash);
  const { x, y, z } = flash;
  const swung = mv.gear && !mv.close;
  fx.impact(x, y, z, color, big ? (swung ? "weapon" : "heavy") : "light");
  itemFx.hit(a, b, mv, x, y, z);
  fx.burst(
    x,
    y,
    z,
    color,
    big ? 16 : 7,
    big ? 10 : 6,
    sin(a.yaw) * 5,
    2,
    cos(a.yaw) * 5,
  );
  if (big) fx.ring(x, y, z, 0xfff3c0, 2.8, 0.26, sin(a.yaw), cos(a.yaw));
}
// A guard has caught a blow, or a forearm has beaten it aside: the star is
// where the two meet, as they are drawn. `a` is the one who struck.
function met(a, b, what) {
  const { x, y, z } = tipOf(anims[a.id], anims[b.id], flash);
  if (what === "block") return fx.impact(x, y, z, 0xbfe8ff, what);
  fx.impact(x, y, z, 0x9ff3ff, what);
  fx.ring(
    x,
    y,
    z,
    0xffffff,
    what === "perfect" ? 4 : 2.5,
    0.35,
    sin(b.yaw),
    cos(b.yaw),
  );
}
// The star of a knock-out is where the blow went in, and behind the body.
function down(a, b) {
  if (!anims[a.id].lands(flash)) flash.set(b.rx, b.ry + 1.1, b.rz);
  anims[b.id].touch(flash);
  const { x, y, z } = flash;
  fx.impact(x, y, z, a.c, "ko");
  fx.ring(x, y, z, a.c, 6, 0.5);
  // And out on the far side, the way the blow goes: not between it and the lens.
  const s = sin(a.yaw),
    c = cos(a.yaw);
  fx.burst(x + s * 0.5, y, z + c * 0.5, b.c, 34, 12, s * 7, 3, c * 7);
  KO_STYLE[looks[a.id].ko]?.(b, 1 + looks[a.id].loud.ko * 0.45);
}
const HANDLERS = {
  ward({ data }) {
    say(data.name.replace(/^the /, ""), 1.5);
    const k = holderOf(data.id);
    // Not in place of the first hint, nor of one that is just up.
    if (!k || script.intro || tipT > 0 || (touch.on && !mapSeen)) return;
    tip = script.beaten.includes(k.id)
      ? "You beat " + k.name + " here"
      : k.name + " ground　 /　 “" + k.creed + "”";
    tipT = 5;
  },
  capsule({ data: c, n }) {
    const g = Save.openCapsule(save, c.i);
    if (!g) return;
    Save.store(disk, save);
    const [kind, look] = g.look.split(":"),
      prize = look ? COSMETICS[kind][look].name + " " + kind : "";
    say(
      prize || (g.part ? PARTS[g.part].name : "+" + g.volts + " volts"),
      c.grade > 2 ? 3 : 1.8,
    );
    tip =
      "Capsule " +
      n +
      " of " +
      script.capsules.length +
      (c.grade > 2 ? "　 /　 rare loot from the top of a spire" : "") +
      (g.part || prize
        ? "　 /　 " +
          (prize || "a Kick Coils part") +
          " and " +
          g.volts +
          " volts"
        : "") +
      (g.all
        ? "　 /　 all of them! +" + g.all.volts + " volts and a trail"
        : "");
    tipT = 5;
    script.lead();
    sound.tone(659, 659, 0.1, 0.12, "square");
    sound.tone(988, 988, 0.12, 0.12, "square", 0.1);
    sound.tone(1319, 1319, 0.3, 0.12, "square", 0.2);
    input.rumble(0.3, 0.6, 140);
  },
  hit({ a, b, data: mv, n }) {
    const mine = a === p || b === p,
      big = mv.kb >= COMBAT.tumble || mv.heavy;
    blows.push([a, b, mv]);
    if (near(b)) sound.hit(big ? 0.75 : 0.25);
    if (b.plate > 0 && near(b)) sound.tone(1500, 1100, 0.06, 0.1, "square");
    if (!mine) return;
    stop(mv.stop);
    chase.hit(big ? 0.62 : 0.3, big ? 0.7 : 0.15);
    if (a === p) {
      say(a.combo > 1 ? a.combo + " hits" : "+" + n);
      input.rumble(big ? 0.7 : 0.25, 0.5, big ? 130 : 60);
    } else input.rumble(0.9, 0.7, 150);
  },
  ko({ a, b, data: mv }) {
    knocked(b, a);
    downs.push([a, b]);
    if (near(b)) sound.hit(1);
    if (a === p || b === p) {
      stop(0.15, 0.42);
      chase.hit(1, 1.2);
      chase.fell(b === p ? a : b);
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
  block({ a, b, data: dealt }) {
    clash(anims[b.id], anims[a.id], dealt);
    clashes.push([a, b, "block"]);
    if (near(b)) sound.tone(420, 260, 0.07, 0.13, "square");
    if (b === p) (say("Block"), chase.hit(0.22));
    if (a === p || b === p) stop(0.03);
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
    fx.impact(b.x, b.y + 1.1, b.z, 0xffffff, "splat");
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
  // The course set a hologram down: it builds up there, even where it stood.
  rez: ({ a }) => (holos[a.id].again = true),
  // Who goes up the tower in the intro: no name, no fanfare.
  star({ a, data: foe }) {
    dress(a.id, { ...PLAIN, ...foeLook(foe), loud: { ...PLAIN.loud } });
    a.who = "";
    fx.trails[a.id].reset(a.x, a.y, a.z);
  },
  toll({ a }) {
    fx.ring(a.x, a.y + 0.3, a.z, 0xffe2a0, TOLL.reach * 2, 0.5);
    fx.ring(a.x, a.y + 1, a.z, 0xffffff, TOLL.reach, 0.35);
    if (near(a))
      for (const [f, v] of [
        [660, 0.16],
        [990, 0.09],
      ])
        sound.tone(f, f * 0.98, 0.9, v, "sine");
  },
  arrive({ a, data: foe }) {
    if (!foe) return; // a team dresses itself
    const look = {
      ...PLAIN,
      ...foeLook(foe),
      loud: { ...PLAIN.loud, finish: foe.boss ? 2 : 1 },
    };
    dress(a.id, look);
    a.who = foe.name;
    a.victory = false;
    a.ko = a.useT = a.shellHit = 0;
    a.rx = a.x;
    a.ry = a.y;
    a.rz = a.z;
    const bar = bars[rivals.indexOf(a)];
    if (bar) bar.el.dataset.who = foe.name;
    fx.trails[a.id].reset(a.x, a.y, a.z);
    // A hologram builds up instead, and the course's card says what it does.
    if (a.holo) return;
    fx.ring(a.x, a.y + 0.2, a.z, a.c, 4, 0.5);
    fx.burst(a.x, a.y + 1, a.z, a.c, 26, 9, 0, 5, 0);
    sound.tone(240, 620, 0.22, 0.12, "sawtooth");
    if (foe.boss)
      (say(foe.name, 1.6), sound.tone(90, 60, 0.7, 0.3, "sawtooth"));
    const hint = KINDS[foe.kind].hint;
    if (hint && !told.has(foe.kind)) {
      told.add(foe.kind);
      tip = hint;
      tipT = 7;
    }
  },
  // Team matches.
  fallen({ a }) {
    if (a.side !== p.side) return;
    say(a === p ? "Hold on" : nameFor(a) + " is down", 1.5);
    sound.tone(330, 140, 0.4, 0.14, "triangle");
  },
  revived({ a }) {
    a.ko = 0;
    fx.ring(a.x, a.y + 0.2, a.z, 0x7be82c, 4, 0.5);
    fx.burst(a.x, a.y + 1, a.z, 0x7be82c, 30, 8, 0, 6, 0);
    sound.tone(392, 784, 0.25, 0.14, "square");
    say(a === p ? "Back up!" : nameFor(a) + " is up again", 1.2);
    if (a === p) chase.reset(p.yaw);
  },
  lost({ a }) {
    if (a.side === p.side) say(nameFor(a) + " is out", 1.3);
  },
  gift({ a, b }) {
    fx.ring(b.x, b.y + 1, b.z, 0xffc62b, 2.4, 0.35);
    if (b !== p) return;
    say(nameFor(a) + ": catch!", 0.9);
    sound.tone(880, 1320, 0.16, 0.1, "square");
  },
  call({ a, b: m, data }) {
    if (a !== p) return;
    say(nameFor(m) + "!", 0.9);
    tip = ROLES[data].name + "　 /　 " + ROLES[data].call;
    tipT = 2.5;
    fx.ring(m.x, m.y + 0.3, m.z, 0x7be82c, 5, 0.45);
    sound.tone(520, 1040, 0.18, 0.14, "square");
    input.rumble(0.3, 0.6, 120);
  },
  noCall({ a, b: m, data: why }) {
    if (a !== p) return;
    tip = {
      down: "Nobody is up to help",
      rest: m ? nameFor(m) + " needs a moment" : "",
      power: "A call takes " + ASSIST.cost + " MP",
      far: (m ? nameFor(m) : "Your mate") + " cannot get there from here",
    }[why];
    tipT = 2;
    sound.tone(200, 150, 0.12, 0.08, "square");
  },
  roundOver({ b }) {
    const ours = !!b && b.side === p.side,
      text = !b ? "All down" : ours ? "Round won" : "Round lost",
      score = script.score?.(p.side) || script.rounds;
    say(text + "　" + score.join(" : "), 2);
    sound.tone(ours ? 523 : 300, ours ? 784 : 180, 0.3, 0.16, "square");
  },
  // All are back where they started, unhurt.
  round({ n }) {
    for (const a of sim.team) {
      a.victory = false;
      a.ko = a.useT = a.shellHit = 0;
      a.rx = a.x;
      a.ry = a.y;
      a.rz = a.z;
      fx.trails[a.id].reset(a.x, a.y, a.z);
    }
    chase.reset(p.yaw);
    say("Round " + n, 1.2);
    sound.tone(392, 784, 0.2, 0.16, "square");
  },
  wave({ n }) {
    say("Wave " + n, 1.4);
    sound.tone(392, 784, 0.2, 0.16, "square");
  },
  phase({ a, data }) {
    say(nameFor(a) + ": " + data, 2, true);
    fx.ring(a.x, a.y + 1, a.z, 0xffffff, 8, 0.6);
    fx.burst(a.x, a.y + 1, a.z, a.c, 50, 14, 0, 6, 0);
    sound.tone(70, 210, 0.8, 0.3, "sawtooth");
    stop(0.12, 0.5);
    chase.hit(0.8, 0.8);
    input.rumble(0.9, 0.9, 380);
  },
  plateBreak({ a, b }) {
    fx.impact(b.x, b.y + 1.1, b.z, 0xdff3ff, "plate");
    fx.burst(b.x, b.y + 1.1, b.z, 0xdff3ff, 40, 13, 0, 4, 0);
    if (near(b)) sound.tone(1900, 400, 0.3, 0.18, "square");
    if (a === p)
      (say("Plating broken!", 1), stop(0.1, 0.3), chase.hit(0.6, 0.5));
  },
  // A drill begins. The first one of a stage names it, and Dez says what it
  // is about; in the first stage, how to read the card.
  step({ n, data: s }) {
    if (n) sound.tone(520, 780, 0.12, 0.1, "square");
    // Nothing is left standing over a showing: the name of a stage is gone
    // before the first one starts, also for whoever skips on.
    if (s.part) return void put("#msg", "");
    say(script.prize ? s.name : STAGES[s.stage].name, COURSE.title);
    if (script.prize) return void (tipT = 0);
    tip = s.stage
      ? STAGES[s.stage].say
      : NAMES.guide + " shows each move　 /　 The card lights the keys";
    tipT = COURSE.say;
  },
  // A showing is over: the move is the player's.
  turn: () => sound.tone(520, 780, 0.12, 0.1, "square"),
  // Done once, and wanted twice.
  more: () => say("Good! Once more", 1.2),
  // Asked to see the move where there is no room for it. A way of skating is
  // shown by itself once there is.
  cramped() {
    say("No room here", 1.2);
    tip =
      "Skate to open ground" +
      (script.loops ? "" : "　 /　 " + key("again") + " shows the move there");
    tipT = COURSE.say;
  },
  // The player was put back on the spawn.
  warp() {
    p.rx = p.x;
    p.ry = p.y;
    p.rz = p.z;
    fx.trails[p.id].reset(p.x, p.y, p.z);
    chase.reset(p.yaw);
  },
  stage: ({ n }) => script.prize || keepStage(n),
  learned({ data: s }) {
    fx.ring(p.x, p.y + 1, p.z, 0x7dffb0, 5, 0.5);
    if (s.part < s.parts - 1 || s.fight || script.prize) say("Got it!", 0.9);
    else {
      say("Stage " + (s.stage + 1) + " clear", 1.1);
      keepStage(s.stage);
    }
    sound.tone(659, 659, 0.1, 0.12, "square");
    sound.tone(988, 988, 0.22, 0.12, "square", 0.1);
  },
  // One of them has read a player who only jabs.
  wary({ a, b }) {
    fx.ring(a.x, a.y + 1.2, a.z, 0xbfe8ff, 1.8, 0.35);
    if (b !== p) return;
    sound.tone(300, 420, 0.12, 0.12, "square");
    if (warned > 2) return;
    warned++;
    say("They read your jabs", 1.3);
    tip = touch.on
      ? "Slide from Guard to Attack: a launcher breaks their guard"
      : key("guard") +
        " and " +
        key("heavy") +
        ": a launcher breaks their guard";
    tipT = 6;
  },
  swing({ a, data: mv }) {
    if (a === p && mv.style && mv.id !== "circuitUp" && mv.id !== "fakeHit") {
      say(
        styleName(p.id, mv.style === "end" ? 3 : min(p.style, 2), p.way),
        0.9,
      );
      fx.ring(a.x, a.y + 0.2, a.z, a.c, 3, 0.3);
    }
    if (near(a) && mv.id !== "toss")
      sound.hiss(
        mv.heavy || mv.gear ? 700 : 1500,
        mv.w + 0.12,
        mv.heavy ? 0.16 : 0.09,
        "bandpass",
        mv.heavy ? 2200 : 3200,
      );
  },
  contact({ a, data: mv }) {
    itemFx.contact(a, mv);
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
  stunt({ a }) {
    if (near(a))
      sound.hiss(1400, 0.22, a === p ? 0.14 : 0.06, "bandpass", 3600);
  },
  // Tricks landed: `data` is how long the chain is, `n` the health it gave.
  nailed({ a, data, n }) {
    fx.ring(
      a.x,
      a.y + 0.1,
      a.z,
      data > 2 ? 0xffc029 : 0x19e3f2,
      1.6 + data * 0.4,
      0.35,
    );
    if (data > 1)
      fx.burst(a.x, a.y + 0.2, a.z, 0x7dffb0, 4 + data * 3, 5, 0, 3, 0);
    if (a !== p) return;
    sound.tone(420 + data * 90, 840 + data * 180, 0.14, 0.11, "triangle");
    chase.hit(0.12);
    say(
      (data > 1 ? "Chain x" + data : "Landed") +
        "　 +fuel" +
        (n >= 1 ? "　 +" + Math.round(n) + " HP" : ""),
      0.9,
    );
  },
  wipeout({ a }) {
    dust(a, 18);
    if (a !== p) return;
    say("Wipeout", 1);
    sound.tone(200, 50, 0.3, 0.3, "triangle");
    (chase.hit(0.6), input.rumble(0.8, 0.5, 220));
  },
  dry({ a }) {
    if (a === p) sound.tone(260, 70, 0.28, 0.12, "sawtooth");
  },
  pad({ a }) {
    fx.ring(a.x, a.y + 0.3, a.z, 0x19e3f2, 3, 0.4);
    fx.burst(a.x, a.y + 0.2, a.z, 0x9ff6ff, 16, 7, 0, 8, 0);
    if (near(a)) sound.tone(220, 880, 0.28, 0.16, "triangle");
    if (a === p) chase.hit(0.2);
  },
  // Gadgets.
  charged({ a }) {
    if (a !== p) return;
    say(GADGETS[a.tool].name + " ready", 0.9);
    sound.tone(523, 1046, 0.16, 0.1, "triangle");
    if (toolTips < 2) {
      toolTips++;
      tip = key("swap") + "　 /　 " + GADGETS[a.tool].text;
      tipT = 6;
    }
  },
  gadget({ a, n }) {
    fx.ring(a.x, a.y + 0.3, a.z, a.c, 3, 0.35);
    if (near(a)) sound.tone(300, [0, 700, 1200, 180][n], 0.14, 0.14, "square");
    if (a === p) input.rumble(0.3, 0.5, 70);
  },
  noGadget({ a, n }) {
    if (a !== p) return;
    say(["", "No level ground here", "", "No rail in reach"][n] || "Not now");
    sound.tone(180, 120, 0.1, 0.1, "square");
  },
  ramp({ a }) {
    fx.ring(a.x, a.y + 0.3, a.z, a.c, 3, 0.35);
    fx.burst(a.x, a.y + 0.2, a.z, 0xfff1cf, 14, 7, 0, 8, 0);
    if (near(a)) sound.tone(260, 980, 0.22, 0.15, "triangle");
    if (a === p) chase.hit(0.2);
  },
  fooled({ a, b }) {
    fx.burst(b.x + sin(b.yaw), b.y + 1, b.z + cos(b.yaw), 0x59e8ff, 30, 8);
    if (near(b)) sound.tone(1400, 300, 0.25, 0.12, "sawtooth");
    if (a === p) say("Fooled them", 0.9);
    if (b === p) say("A decoy!", 0.9);
  },
  clamped({ a, b }) {
    fx.impact(b.x, b.y + 0.4, b.z, 0xff3040, "splat");
    if (near(b)) sound.tone(900, 120, 0.2, 0.2, "square");
    if (a === p) say("Clamped " + nameFor(b), 0.9);
    if (b === p) (say("Rail clamp!", 0.9), chase.hit(0.5, 0.3));
  },
  tag({ a, b, data: t, n }) {
    fx.ring(t.x, t.y + 0.6, t.z, a.c, 5, 0.5);
    fx.burst(t.x, t.y + 0.8, t.z, a.c, 26, 9);
    if (a === p) {
      say("Tagged " + n + " of " + TURF.need, 1);
      sound.tone(520, 1040, 0.16, 0.16, "square");
      input.rumble(0.4, 0.4, 90);
    } else if (b === p) {
      say((a.who || names[a.id].split(" ")[0]) + " stole your tag", 1);
      sound.tone(500, 210, 0.2, 0.12);
    }
  },
  turf({ a }) {
    say(
      a === p ? "Hold your turf!" : "Stop " + (a.who || names[a.id]) + "!",
      1.6,
    );
    sound.tone(300, 900, 0.5, 0.2, "sawtooth");
  },
  turfLost: ({ a }) => say(a === p ? "Turf broken" : "Turf saved", 1),
  rush({ data }) {
    say(RUSH_CALL[data], 1.8);
    sound.tone(392, 784, 0.16, 0.16, "square");
    sound.tone(587, 1174, 0.3, 0.16, "square", 0.16);
  },
  rushEnd: ({ data }) =>
    say(data === "drones" ? "The drones got away" : "Nobody won", 1),
  rushWon({ a, data, n }) {
    fx.ring(a.x, a.y + 1, a.z, HYPE, 6, 0.5);
    fx.burst(a.x, a.y + 1.2, a.z, HYPE, 40, 12, 0, 6, 0);
    if (a !== p) return say((a.who || names[a.id]) + " won it", 1);
    say(data + " won! +" + n + " volts, points x2", 1.8);
    chase.hit(0.3);
    input.rumble(0.6, 0.8, 260);
    sound.tone(659, 659, 0.12, 0.14, "square");
    sound.tone(880, 880, 0.12, 0.14, "square", 0.12);
    sound.tone(1318, 1318, 0.3, 0.14, "square", 0.24);
  },
  zap({ a, data: d }) {
    fx.impact(d.x, d.y, d.z, 0xffffff, "zap");
    fx.burst(d.x, d.y, d.z, CROWN, 12, 8);
    if (near(a)) (sound.hit(0.4), sound.tone(1500, 700, 0.07, 0.1, "square"));
    if (a === p) (stop(0.045), chase.hit(0.3), input.rumble(0.4, 0.5, 70));
  },
  scrap({ a, data: d, n }) {
    const q = DRONES[n];
    fx.impact(d.x, d.y, d.z, q.color, "scrap");
    fx.ring(d.x, d.y, d.z, q.color, 4.5, 0.4);
    fx.burst(d.x, d.y, d.z, q.color, 40, 11, 0, 5, 0);
    if (near(a)) (sound.hit(0.8), sound.tone(1200, 1800, 0.2, 0.12, "square"));
    if (a !== p) return;
    stop(0.08);
    chase.hit(0.5, 0.4);
    input.rumble(0.7, 0.6, 140);
    say(q.name + " +" + RUSH.prize[n].volts + " volts", 1.1);
  },
  ring({ a, data, n }) {
    fx.ring(a.x, a.y + 1, a.z, RING, 4.5, 0.35, sin(a.yaw), cos(a.yaw));
    if (a !== p) return;
    fx.burst(a.x, a.y + 1, a.z, RING, 18, 8);
    chase.hit(0.2);
    input.rumble(0.3, 0.5, 80);
    sound.tone(520 + data * 90, 1040 + data * 180, 0.14, 0.15);
    if (data < n) say("Ring " + data + " of " + n, 0.7);
  },
  crown({ a, b }) {
    fx.ring(a.x, a.y + 2, a.z, CROWN, 4, 0.4);
    fx.burst(a.x, a.y + 2, a.z, CROWN, 24, 8);
    if (a === p) {
      say(b ? "Crown stolen!" : "You have the crown", 1);
      sound.tone(700, 1400, 0.2, 0.15, "square");
    } else if (b === p) {
      say("Crown lost! Hit back", 1);
      sound.tone(500, 210, 0.2, 0.14);
    }
  },
  gate({ a, n }) {
    fx.ring(a.x, a.y + 1, a.z, 0xb6ff3c, 4, 0.35, sin(a.yaw), cos(a.yaw));
    say(n ? n.toFixed(1) + " sec" : "Run started", 0.8);
    sound.tone(700, 1400, 0.12, 0.12);
  },
  lap({ a, n, data: record }) {
    fx.ring(a.x, a.y + 1, a.z, 0xffbb19, 7, 0.6);
    say((record ? "Best lap " : "Lap ") + n.toFixed(1), 2);
    sound.tone(523, 1046, 0.3, 0.16);
  },
  tech: ({ a }) => a === p && (say("Tech"), sound.tone(500, 900, 0.1, 0.1)),
  pickup({ a, data, n, b: d }) {
    if (d) (loot.collect(a, data, n, d), itemFx.pickup(a, n, d));
    fx.ring(a.x, a.y + 0.8, a.z, TIERS[n].color, 2.2, 0.3);
    if (a !== p) return;
    sound.tone(660 + n * 90, 1320 + n * 180, 0.13, 0.14);
    say(TIERS[n].name + " " + nameOf(data), 0.9);
  },
  equip: ({ a }) => a === p && sound.tone(420, 620, 0.06, 0.08, "triangle"),
  drop: ({ a }) => a === p && sound.tone(420, 240, 0.08, 0.08, "triangle"),
  recharged({ a, data }) {
    if (a === p)
      (say(nameOf(data) + " ready"), sound.tone(520, 780, 0.12, 0.1));
  },
  use({ a, data, n }) {
    a.useT = USE_TIME;
    a.useKind = data;
    a.useTier = n;
    itemFx.use(a, data, n);
    if (a === p) (sound.tone(440, 1100, 0.22, 0.15), say(nameOf(data), 0.8));
  },
  ultimate: ({ a }) => fx.ring(a.x, a.y + 1, a.z, 0xffffff, 3.4, 0.4),
  shellBreak({ a }) {
    itemFx.shellBreak(a);
    fx.ring(a.x, a.y + 1, a.z, LOOK.SHIELD, 3, 0.3);
    if (near(a)) sound.hiss(3200, 0.2, 0.18, "highpass");
    if (a === p) say("Shell broken");
  },
  shoot({ a }) {
    itemFx.shoot(a);
    fx.ring(
      a.x + sin(a.yaw) * 0.8,
      a.y + 1.2,
      a.z + cos(a.yaw) * 0.8,
      0xfff3c0,
      0.9,
      0.12,
      sin(a.yaw),
      cos(a.yaw),
    );
    if (near(a)) sound.tone(900, 300, 0.08, 0.14, "triangle");
  },
  pelletEnd: ({ data: q }) => fx.burst(q.x, q.y, q.z, 0xffe0a8, 5, 4),
  // Auto-skate says that it is on, and why it gave up where it did.
  auto({ a, data }) {
    if (a !== p) return;
    if (data === "on") sound.tone(520, 780, 0.1, 0.07, "triangle");
    const text =
      data === "on"
        ? "Auto-skate"
        : data === "stuck"
          ? "No way through"
          : data === "there" && script?.foot
            ? "Up there!"
            : "";
    if (text) say(text, 0.7);
    if (text !== "Up there!") return;
    tip = "Their hideout is on this roof. Ride a wall up to it";
    tipT = 6;
  },
  // A move that is not won yet was tried. Told now and then, not each time.
  shut({ a, data }) {
    if (a !== p || clock < shutTill || practice) return;
    shutTill = clock + TOWN.tell;
    const m = moveOf(data);
    say(m.name + (m.crew ? ": beat " + m.crew : ": level " + m.level), 1.6);
    if (data !== "ride") return;
    tip =
      "Or land three different tricks in a row: that is Lift, a ride to the roof";
    tipT = 7;
  },
  // Three different tricks landed: the next wall can be ridden to the top.
  lift({ a }) {
    fx.ring(a.x, a.y + 0.1, a.z, 0xffc029, 4, 0.5);
    if (a !== p) return;
    say("Lift! Ride a wall", 1.2);
    sound.tone(392, 784, 0.16, 0.12, "triangle");
    sound.tone(784, 1568, 0.22, 0.12, "triangle", 0.1);
    input.rumble(0.3, 0.7, 120);
  },
  leap({ a }) {
    fx.ring(a.x, a.y + 0.2, a.z, a.c, 4.2, 0.45);
    fx.ring(a.x, a.y + 0.5, a.z, 0xffffff, 2.6, 0.3);
    fx.burst(a.x, a.y + 0.2, a.z, a.c, 26, 8, 0, -2, 0);
    if (near(a)) sound.tone(120, 620, 0.32, 0.2, "sawtooth");
    if (a === p) (chase.hit(0.35), input.rumble(0.6, 0.6, 160));
  },
  points({ a, data, n }) {
    if (a !== p) return;
    // Repeated labels add up instead of flooding the list.
    const top = feed[0];
    if (top && top.label === data && clock - top.at < 1.6)
      ((top.n += n), (top.at = clock));
    else feed.unshift({ label: data, n, at: clock });
    if (feed.length > 5) feed.length = 5;
    drawFeed();
  },
  bail({ a, n }) {
    if (a === p) say("Lost line " + Math.round(n), 0.9);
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
    a.mode = "air";
    if (a === p) say("Caught outside", 1.1);
  },
  over() {
    endT = sim.won ? FINALE.report : FINALE.lost;
    overAt = clock;
    upAt = false;
    downFor = 0;
    chase.finale(sim.won, 0.05 + FINALE.width / innerWidth);
    $("#hud").classList.add("over");
    // Nobody hangs on a wall or a rail from now on: they come down.
    for (const a of sim.team)
      if (a.hp && (a.mode === "wall" || a.mode === "grind")) {
        const off = a.mode === "wall" ? FINALE.off : 0;
        a.mode = "air";
        a.vx += a.wnx * off;
        a.vz += a.wnz * off;
      }
    settleUp();
    music.ending(sim.won);
    if (!sim.won) return;
    // The winner's moment: everything slow for a breath, and light in the air.
    stop(0.1, 0.35);
    say(script?.index != null ? "Chapter clear!" : "You win!", 1.8, true);
    fx.ring(p.x, p.y + 0.15, p.z, p.c, 9, 0.9);
    fx.ring(p.x, p.y + 1, p.z, 0xfff3c0, 5, 0.6);
    input.rumble(0.6, 1, 420);
  },
};
const feed = [];
function drawFeed() {
  put("#feed", feed.map((f) => "+" + f.n + " " + f.label).join("\n"));
}
// Extra burst on knockouts, chosen in the shop. `k` grows with its upgrades.
const party = [0xff5ad0, 0x5ad0ff, 0x7dffb0, 0xffe45a, 0xff7a3a];
const KO_STYLE = {
  coins(b, k) {
    fx.burst(b.x, b.y + 1, b.z, 0xffc62b, 46 * k, 9, 0, 12 * k, 0);
    sound.tone(1200, 1800, 0.25, 0.12, "square", 0.08);
  },
  storm(b, k) {
    for (let i = 0; i < 4; i++)
      fx.ring(
        b.x,
        b.y + 0.4 + i * 1.1,
        b.z,
        i % 2 ? 0x7a5cff : 0x19e3f2,
        (5 - i) * k,
        0.35 + i * 0.1,
      );
    fx.burst(b.x, b.y + 1, b.z, 0x8ff4ff, 30 * k, 16);
  },
  petals(b, k) {
    fx.burst(b.x, b.y + 1, b.z, 0xffb3cf, 40 * k, 8, 0, 7, 0);
    fx.burst(b.x, b.y + 1, b.z, 0xff6fa4, 20 * k, 12, 0, 4, 0);
    fx.ring(b.x, b.y + 0.3, b.z, 0xffd3e2, 5 * k, 0.6);
  },
  inferno(b, k) {
    fx.burst(b.x, b.y + 0.4, b.z, 0xff4a0a, 40 * k, 7, 0, 15 * k, 0);
    fx.burst(b.x, b.y + 0.4, b.z, 0xffd23a, 24 * k, 4, 0, 18 * k, 0);
    fx.ring(b.x, b.y + 0.2, b.z, 0xff7a1e, 6 * k, 0.45);
  },
  confetti(b, k) {
    for (const c of party)
      fx.burst(b.x, b.y + 1.4, b.z, c, 13 * k, 12, 0, 8, 0);
    sound.tone(784, 1568, 0.18, 0.1, "square", 0.05);
  },
  vortex(b, k) {
    for (let i = 0; i < 5; i++)
      fx.ring(
        b.x,
        b.y + 1.1,
        b.z,
        i % 2 ? 0x2a0f4a : 0xb04aff,
        (1.6 + i * 1.1) * k,
        0.25 + i * 0.12,
        sin(i),
        cos(i),
      );
    fx.burst(b.x, b.y + 1.1, b.z, 0xb04aff, 34 * k, 18);
  },
  shatter(b, k) {
    fx.impact(b.x, b.y + 1.1, b.z, 0xffffff, "shatter", k);
    fx.burst(b.x, b.y + 1, b.z, 0xffffff, 40 * k, 20);
    fx.burst(b.x, b.y + 1, b.z, 0x9fb7ff, 24 * k, 11);
  },
};
function parried({ a, b }, perfect) {
  clash(anims[a.id], anims[b.id]);
  clashes.push([b, a, perfect ? "perfect" : "parry"]);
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
// A step of a slide that came right on the beat.
touch.onBeat = () => {
  say("Perfect", 0.5);
  sound.tone(1320, 1760, 0.07, 0.1, "triangle");
  input.rumble(0.1, 0.9, 30);
};
const handle = (e) => {
  HANDLERS[e.type]?.(e);
  coach?.event(e, p);
  if (!feat?.event(e, p)) return;
  const { need, feat: id } = feat.tier;
  if (feat.n && (feat.n < need || id === "win")) {
    tip = "Challenge: " + min(feat.n, need) + " of " + need;
    tipT = 3;
  } else if (feat.done) {
    say("Challenge done!", 1.4);
    sound.tone(659, 988, 0.3, 0.14, "square");
  } else ((tip = "Challenge: you were hit, start again"), (tipT = 3));
};

const buttons = (I) => {
  input.read(I, p, chase.steer, sim.time);
  const by = chase.holds(I.aim);
  if (by) I.aim += by;
};
function update(dt) {
  if (room) return room.tick(dt, buttons);
  buttons(p.intent);
  if (script && practice) steer();
  sim.tick(dt);
  sim.drain(handle);
}
const v = new T.Vector3();
// What the end of a match is to somebody: 1 his crew has won it, 2 it has not.
function endOf(a) {
  const { winner } = sim;
  if (!sim.over || a.holo) return 0;
  return a === winner || (winner && a.side && a.side === winner.side) ? 1 : 2;
}
// Those who strike are drawn last: whoever they hit is there by then. So is
// whoever has just beaten a blow aside: after the one who struck it.
const queue = [],
  comesLast = (a) => a.move || meeting(anims[a.id]);
function inTurn(team) {
  queue.length = 0;
  for (const a of team) if (!comesLast(a)) queue.push(a);
  for (const a of team) if (comesLast(a)) queue.push(a);
  return queue;
}
function render(dt, alpha) {
  clock += dt;
  glint.value = clock;
  if ((notice -= dt) <= 0 && word.on) (put("#msg", ""), (word.on = false));
  tipT = max(0, tipT - dt);
  if (script?.intro) ((tip = script.aim(touch.on, key)), (tipT = 0.3));
  if (coach && state === "play") {
    coach.tick(p, dt);
    if (coach.new) {
      coach.new = false;
      if (coach.at) sound.tone(659, 988, 0.16, 0.12, "square");
      if (coach.at) say("Good!", 0.8);
    }
    if (coach.step) ((tip = coach.line(touch.on, key)), (tipT = 0.3));
    else coach = null;
  }
  for (const a of sim.team) {
    const holo = holos[a.id];
    // A hologram that is knocked out or sent away breaks up where it stands.
    if (!a.hp && holo.live) a.ko = HOLO.out;
    // In a team match a body lies where the rules have it, for a mate to reach.
    if (script?.team && !a.hp && !sim.over) {
      if (a.fallen > 0) a.ko = 1;
      else if (a.ko > 0) a.ko -= dt;
      a.kvx = a.vx;
      a.kvy = a.vy;
      a.kvz = a.vz;
      a.rx = a.px + (a.x - a.px) * alpha;
      a.ry = a.py + (a.y - a.py) * alpha;
      a.rz = a.pz + (a.z - a.pz) * alpha;
    } else if (!a.hp && a.ko > 0) {
      a.ko -= dt;
      // The player lies there beside the report for as long as that is up.
      if (sim.over && a === p) a.ko = max(a.ko, ANIM.fall.gone + 0.01);
      // Knocked out skaters fly off and lie there before they vanish.
      if (!holo.kind) flung(a, passed);
    } else if (sim.over && a.rx != null && !holo.kind) {
      const up = a.mode !== "ground";
      rolled(a, passed);
      // Whoever has won shows it. Won in the air: first he comes down.
      if (a !== (sim.won ? p : sim.winner) || a.victory) continue;
      downFor = up ? 0 : downFor + dt;
      a.victory = downFor > (upAt ? FINALE.land : 0);
      upAt ||= up;
    } else {
      const k = Math.hypot(a.x - a.px, a.z - a.pz) > 3 ? 1 : alpha;
      a.rx = a.px + (a.x - a.px) * k;
      a.ry = a.py + (a.y - a.py) * k;
      a.rz = a.pz + (a.z - a.pz) * k;
      // Online corrections slide in instead of jumping.
      const f = room && room.fixes && room.fixes[sim.team.indexOf(a)];
      if (f) ((a.rx += f.x), (a.ry += f.y), (a.rz += f.z));
    }
  }
  // In town the others skate streets away or behind the lens: there nobody
  // draws them. Arenas are small, and their shadows must not go missing.
  const ahead = Math.hypot(p.rx - camera.position.x, p.rz - camera.position.z),
    outOfSight = (a) => {
      if (!script?.town || a === p) return false;
      const x = a.rx - camera.position.x,
        z = a.rz - camera.position.z;
      return (
        Math.hypot(x, z) > TOWN.sight ||
        x * (p.rx - camera.position.x) + z * (p.rz - camera.position.z) <
          -4 * ahead
      );
    };
  for (const a of inTurn(sim.team)) {
    const holo = holos[a.id];
    const seen = (a.hp > 0 || a.ko > 0) && !outOfSight(a);
    a.root.visible = a.pad.visible = seen;
    const safe = a.hp > 0 && a.inv > 0 && !a.dodgeT && !a.move && !sim.over;
    if (seen) {
      // Who is knocked out blinks before he vanishes; nobody else is ever hidden.
      if (!a.hp && a.ko < ANIM.fall.gone && !a.holo && !(a.fallen > 0))
        a.root.visible = floor(clock * 22) % 2 === 0;
      // One just set down takes its pose at once.
      const set = a.holo && holo.placed(dt);
      anims[a.id].others = sim.team;
      ending(anims[a.id], endOf(a), camera.position);
      anims[a.id].hero = room ? null : p;
      anims[a.id].update(
        set ? 1 : passed,
        a.rx,
        a.ry,
        a.rz,
        clock,
        alpha,
        freeze > 0,
      );
      if (freeze > 0 && a.stun > 0)
        ((a.root.position.x += (Math.random() - 0.5) * 0.04),
          (a.root.position.z += (Math.random() - 0.5) * 0.04));
      contacts[a.id].update(anims[a.id], passed, holo.kind ? 1.5 : 1);
    }
    a.root.updateMatrixWorld(true);
    light(a, seen, safe, dt);
    // Who cannot be hurt has a light along his edge. A hologram turns thin.
    lights[a.id].update(safe, !!(a.dodgeT || a.move) || !seen, a.c, dt);
    loot.hold(a, seen, clock, passed);
    if (!a.root.visible) loot.held[a.id].visible = false;
  }
  const drawn = renderer.info.render.triangles; // in the picture before
  if (drawn > FIGHTERS.full && !script?.town) tight = FIGHTERS.calm;
  else if (drawn < FIGHTERS.rest) tight -= dt;
  for (const o of sights) o.far = camera.position.distanceTo(o.a.root.position);
  detail(
    sights
      .filter((o) => o.a !== p && o.a.root.visible && bodies[o.a.id])
      .sort((a, b) => a.far - b.far),
    FIGHTERS.levels,
    FIGHTERS.stay,
    (o, l) => bodies[o.a.id].level(tight > 0 ? max(1, l.mesh) : l.mesh),
  );
  bodies[p.id]?.level(0);
  while (blows.length) spark(...blows.pop());
  while (clashes.length) met(...clashes.pop());
  while (downs.length) down(...downs.pop());
  if (city)
    city.update(
      sim,
      clock,
      script ? script.goal?.kind === "race" : practice,
      camera.position,
      script ? !!script.turf : !practice,
    );
  rushFx.update(sim, clock, p);
  gadgetFx.update(sim, clock, p);
  zone.visible = curtain.visible = !practice && (!script || !!script.ring);
  zone.scale.setScalar(sim.zone);
  curtain.scale.set(sim.zone, 1, sim.zone);
  const mark = sim.over
    ? null
    : p.lock || (p.engaged && p.tgt && p.tgt.hp ? p.tgt : null);
  lockRing.visible = !!mark;
  if (mark)
    (groundUnder(mark, lockRing.position),
      (lockRing.position.y += 0.05),
      lockRing.scale.setScalar(1 + sin(clock * 9) * 0.07));
  // Out of an online match early: follow whoever is still rolling, and whoever
  // has won it in the end.
  const eye =
    p.hp || p.ko > 0 || !room
      ? p
      : (sim.over && sim.winner?.hp > 0 && sim.winner) ||
        sim.team.find((a) => a.hp > 0 && a.side === p.side) ||
        sim.team.find((a) => a.hp > 0) ||
        p;
  const view = input.look(dt);
  if (script && practice && !sim.over) watchGuide(view, dt);
  chase.hold = touch.on && touch.chaining;
  chase.update(eye, eye.rx, eye.ry, eye.rz, dt, view, input.modern);
  const star = script?.intro && script.star;
  if (state === "talk") shot.frame(dt);
  else if (star) shot.follow(lens(script.t + alpha * STEP));
  $("#watch").hidden = !star || state !== "play";
  if (star && state === "play") {
    // What one hears of it: the rocket, and each time they leave a wall.
    const t = script.t,
      n = CUES.filter((c) => c <= t).length;
    if (n > cued && t < CUES.at(-1) + 0.5)
      (sound.tone(150, 900, 0.45, 0.13, "sawtooth"),
        fx.ring(star.rx, star.ry + 0.6, star.rz, 0x19e3f2, 3, 0.4));
    cued = n;
  } else cued = 0;
  $("#hud").classList.toggle("watch", !!star);
  // Nothing may stand between the lens and him.
  camera.updateMatrixWorld();
  veil.lens.value = star ? 0 : 1;
  veil.him.value.setFromMatrixPosition(eye.hips.matrixWorld).y += VEIL.up;
  veil.him.value.applyMatrix4(camera.matrixWorldInverse);
  // After the camera has moved: pickups are culled against this frame's view.
  loot.update(sim, clock, camera);
  fx.update(freeze > 0 ? dt * 0.25 : dt, sim.team, p, camera, dt, anims);
  itemFx.update(freeze > 0 ? dt * 0.25 : dt, sim.team, loot.held, camera, dt);
  cheer();
  drawMark();
  drawBars();
  drawEdge();
  drawCall(dt);
  if (bench) bench.update(dt, clock, camera);
  crowd.update(dt, clock, camera);
  corners.update(dt, clock, camera, script?.town ? script.places : null, p.id);
  renderer.render(scene, camera);
  drawHud();
  sound.ride(p, p.hp > 0 && state === "play");
  score(false);
}
// Sparks in every colour round whoever has won, for a moment.
let cheers = 0;
let tight = 0; // seconds until the nearest rival may be drawn whole again
function cheer() {
  const t = clock - overAt;
  if (!sim.over || !sim.won || practice || t > 2) return void (cheers = 0);
  while (cheers < t / 0.09) {
    const a = cheers * 2.4,
      r = 1.5 + (cheers % 3) * 0.5,
      c = party[cheers % party.length],
      y = p.ry + 1.6 + (cheers % 4) * 0.35;
    fx.burst(p.rx + sin(a) * r, y, p.rz + cos(a) * r, c, 14, 6, 0, 4, 0);
    cheers++;
  }
}
// Where we are, for the music. On other pages it goes on as it was, and it ends
// with the match, until the report is up.
function venue() {
  if (state === "title" || state === "result") return "menu";
  if (!script && state !== "play" && state !== "pause")
    return music.place || "menu";
  if (sim.over) return "";
  if (script?.jam) return "event";
  if (script?.intro) return script.phase === "chase" ? "fight" : "town";
  if (script?.town || script?.calm) return "town";
  if (script ? script.goal?.kind === "race" : practice) return "race";
  return "fight";
}
function score(still) {
  const hot = still
      ? 0
      : max(
          min(1, p.flow / 5),
          min(1, (p.combo || 0) / 6),
          p.hp < p.maxHp * 0.3 ? 0.8 : 0,
          sim.team.some((a) => a.hp && a.side && a.build.foe?.boss)
            ? 0.7
            : 0.25,
        ),
    key = MAPS.findIndex((m) => m.id === map?.id);
  // The courier of the intro has plain skates until they get their Kick Coils.
  bodies[p.id]?.plain(!!script?.intro && script.phase !== "coils");
  music.tick(venue(), hot, [0, 3, -2, 5, 2, -4][max(0, key) % 6]);
}
// While the guide shows a move, the camera turns until the player can see it.
// It is theirs at the first touch. While they are to watch, it turns back when
// they have let go for a moment; on their own turn only when a new showing
// starts, or they ask for one. A hand resting on the mouse is no touch.
// Before Dez is there a touch only holds the turn up.
const eyes = {
  at: -1,
  shown: 0,
  sway: 0, // how far they turned the view just now
  calm: 0, // seconds since the last touch
  quiet: 0,
  turned: false,
  off: false,
  seen: { rx: 0, ry: 0, rz: 0 },
};
function watchGuide(view, dt) {
  const g = script.guide,
    I = p.intent,
    rest = (WATCH.sway / WATCH.within) * dt,
    sway = (eyes.sway = max(
      0,
      min(eyes.sway, WATCH.sway) + Math.abs(view.x) + Math.abs(view.y) - rest,
    )),
    touch =
      sway > WATCH.sway ||
      input.keys.size > 0 ||
      I.push ||
      I.brake ||
      script.quiet < eyes.quiet;
  eyes.quiet = script.quiet;
  eyes.calm = touch ? 0 : eyes.calm + dt;
  if (eyes.at !== script.at) {
    eyes.at = script.at;
    eyes.turned = eyes.off = false;
  } else if (touch && eyes.turned && g.on) eyes.off = true;
  else if (
    eyes.calm > WATCH.still &&
    (!script.phase || (g.on && eyes.shown !== g.shown))
  )
    eyes.off = false;
  // A showing that starts under their hands is still new once they let go.
  if (!g.on || !eyes.off) eyes.shown = g.shown;
  if (touch || eyes.off) return;
  // A little ahead of the guide; before it is there, to where it will be.
  const at = eyes.seen,
    spot = script.spot,
    to = g.on ? g.a : g.tape && spot && (spot.from || spot);
  if (!to) {
    // Back to where the next showing starts.
    if (eyes.turned && script.loops) chase.face(p.yaw, dt);
    return;
  }
  at.rx = to.x + (to.vx || 0) * WATCH.lead;
  at.rz = to.z + (to.vz || 0) * WATCH.lead;
  at.ry = g.on ? to.y : 0;
  eyes.turned = true;
  chase.watch(at, script.step.foe ? sim.team[1] : null, p.rx, p.rz, dt);
}
function showAgain() {
  if (!script || !practice) return;
  eyes.turned = eyes.off = false;
  script.again(sim);
}
// The ground below a skater, between skates and body; `out` is set on it.
function groundUnder(a, out) {
  middle(a, out).add(a.root.position).multiplyScalar(0.5);
  return (out.y = groundAt(out.x, out.z, a.root.position.y + 0.1));
}
// The one place that decides how a skater is drawn: in its own paint, or as a
// hologram (`holo` 1: an enemy to practise on, 2: the guide). A hologram
// builds up where it is placed and leaves as it was.
function light(a, seen, safe, dt) {
  const h = holos[a.id];
  // One that is breaking up stays what it was until it is gone.
  wear(a, a.hp > 0 || !seen ? a.holo | 0 : h.kind);
  if (!h.kind) return;
  const turn = h.update(seen, safe, camera.position, dt);
  if (turn > 0) {
    // It did not skate here: no streak from where it was.
    fx.trails[a.id].reset(a.rx, a.ry, a.rz);
    fx.ring(a.rx, a.ry + 0.1, a.rz, a.c, 2.2, HOLO.in);
    if (turn > 1) fx.scatter(h.ox, h.oy, h.oz, a.c);
  }
  if (!turn || !near(a)) return;
  if (turn > 0) sound.tone(180, 1080, HOLO.in, 0.07, "triangle");
  else {
    sound.tone(900, 110, HOLO.out, 0.08, "sawtooth");
    sound.hiss(5200, HOLO.out, 0.07, "bandpass", 900);
  }
}
// Puts a skater, the weapon in its hand, its trail and its sparks in a
// hologram's light, or back in its own paint (0).
function wear(a, kind) {
  const h = holos[a.id];
  if (kind === h.kind) return;
  h.wear(kind);
  loot.shine(a.id, kind ? h.tool : null);
  a.c = kind ? h.color : colors[a.id];
  dress(a.id, looks[a.id]);
}
// The wall or rail a drill is about, lit from end to end in the guide's blue.
const edge = new T.Mesh(
  new T.BoxGeometry(1, 1, 1),
  new T.MeshBasicMaterial({ color: 0x19e3f2, fog: false }),
);
edge.visible = false;
scene.add(edge);
let edged = null;
function drawEdge() {
  const q = script && practice && !script.done ? script.spot : null;
  if (q === edged) return;
  edged = q;
  const what = q && script.step.spot,
    b = q && q.of;
  edge.visible = what === "wall" || what === "rail";
  if (what === "rail") {
    edge.position.set(q.x, q.y, q.z);
    edge.lookAt(b.bx, b.by, b.bz);
    edge.scale.set(
      WATCH.edgeWide,
      WATCH.edgeWide,
      Math.hypot(b.bx - b.ax, b.by - b.ay, b.bz - b.az),
    );
  } else if (what === "wall") {
    edge.rotation.set(0, 0, 0);
    edge.position.set(
      q.x + q.nx * WATCH.edgeOut,
      q.y - WATCH.edgeLow,
      q.z + q.nz * WATCH.edgeOut,
    );
    edge.scale.set(
      q.nx ? WATCH.edgeWide : 2 * b.hx,
      WATCH.edgeWide,
      q.nx ? 2 * b.hz : WATCH.edgeWide,
    );
  }
}
const SPOTS = { wall: "Wall ", rail: "Rail ", tag: "Tag " };
// A label on the nearest thing to chase. Off the screen, it waits at the edge
// nearest to it.
const spot = { x: 0, y: 0, z: 0, d: 0 };
function drawMark() {
  const el = $("#mark"),
    r = sim.rush,
    // Not over a drill that is done, or an exam enemy that is out.
    here = script && !(practice && script.done) && script.spot,
    g = here ? spot : p.hp && r && r.kind ? rushGoal(sim, p) : null;
  if (here) {
    spot.x = here.x;
    spot.y = here.y;
    spot.z = here.z;
    spot.d = Math.hypot(here.x - p.x, here.y - p.y, here.z - p.z);
  }
  clearEdges();
  // In town the sign over the place says the rest.
  const close = script?.town && g && g.d < SIGNS.mark;
  if (close) return void (el.hidden = true);
  if (el.hidden !== !g) el.hidden = !g;
  if (!g) return;
  v.set(g.x, g.y + (here && practice ? WATCH.sign : 1.3), g.z);
  v.applyMatrix4(camera.matrixWorldInverse);
  const behind = v.z > 0;
  v.applyMatrix4(camera.projectionMatrix);
  let x = behind ? -v.x : v.x,
    y = behind ? -v.y : v.y,
    side = "";
  if (behind || Math.abs(x) > 0.9) {
    side = x < 0 ? "< " : "";
    x = x < 0 ? -0.9 : 0.9;
    y = T.MathUtils.clamp(behind ? -0.1 : y, -0.5, 0.45);
  } else y = T.MathUtils.clamp(y, -0.6, 0.62);
  // In the exam it leads to an enemy with a bar of its own: only while that
  // is out of view.
  if (here && script.live && practice && !side) return void (el.hidden = true);
  // Never underneath the course's card.
  const c = here && practice && card.box;
  if (c) {
    const px = innerWidth * 0.5 * (1 + x),
      py = innerHeight * 0.5 * (1 - y);
    if (px < c.right + 70 && py > c.top - 22 && py < c.bottom + 22)
      x = ((c.right + 82) / innerWidth) * 2 - 1;
  }
  // Nor on a button, on whichever side they are.
  if (touch.on) {
    const px = Math.max(66, min(innerWidth - 66, innerWidth * 0.5 * (1 + x)));
    x = (touch.clear(px, innerHeight * 0.5 * (1 - y), 46) / innerWidth) * 2 - 1;
  }
  // Whole on the screen, also at its edge.
  el.style.left = "clamp(66px," + 50 * (1 + x) + "%,100% - 66px)";
  el.style.top = 50 * (1 - y) + "%";
  clearEdges(
    Math.max(66, Math.min(innerWidth - 66, innerWidth * 0.5 * (1 + x))),
    innerHeight * 0.5 * (1 - y),
  );
  el.style.setProperty(
    "--c",
    here
      ? "#ffc029"
      : r.kind === 1
        ? hex(DRONES[g.thing.type].color)
        : hex(r.kind === 2 ? RING : CROWN),
  );
  put(
    "#mark",
    side +
      ((here && practice && SPOTS[script.step.spot]) || "") +
      Math.round(g.d) +
      " m" +
      (here && g.y - p.y > 3 ? " up" : here && p.y - g.y > 3 ? " down" : "") +
      (!side && x === 0.9 ? " >" : ""),
  );
}
function rushText() {
  const r = sim.rush;
  if (!r || !r.kind) return "";
  const t =
    r.kind === 1
      ? "Drones left " + r.drones.filter((d) => d.live).length
      : r.kind === 2
        ? "Ring " + min(p.ring + 1, ringCount(r)) + " of " + ringCount(r)
        : r.holder === p
          ? "Keep the crown"
          : r.holder
            ? "Hit " + (r.holder.who || names[r.holder.id].split(" ")[0])
            : "Get the crown";
  return (
    t + "　 /　" + (r.wait > 0 ? "Starts in " + ceil(r.wait) : ceil(r.left))
  );
}
// The name of a control on whatever the player is holding.
const key = (k) => keyName(k, input.held, !input.modern);
function drawBagBar() {
  let t = (touch.on ? "t" : "") + p.hand;
  for (const s of p.bag)
    t += s ? "|" + s.kind + s.tier + "," + s.uses + "," + ceil(s.cool) : "|";
  if (t === bagText) return;
  bagText = t;
  const pics = ICONS,
    bar = $("#bagbar");
  while (bar.children.length < 5) {
    const b = document.createElement("b");
    b.append(line("u", bar.children.length + 1), line("s", ""));
    bar.append(b);
  }
  p.bag.forEach((s, i) => {
    const b = bar.children[i];
    b.hidden = touch.on && !s && p.bag.indexOf(null) !== i;
    b.className =
      (i > 2 ? "item " : "") +
      (p.hand === i ? "on " : "") +
      (s && !s.uses ? "out" : "");
    b.style.backgroundImage = s ? `url(${pics[s.kind]})` : "";
    b.style.setProperty("--t", s ? hex(TIERS[s.tier].color) : "#39415a");
    b.lastChild.textContent =
      !s || i > 2 ? "" : s.cool > 0 ? ceil(s.cool) + "s" : s.uses;
  });
}
const tan = (fov) => Math.tan((fov * Math.PI) / 360);
function drawBars() {
  for (let i = 0; i < bars.length; i++) {
    const a = rivals[i],
      b = bars[i];
    // The guide lies flat on a wall, and keeps its name close there.
    const up = a.holo === 2 && a.mode === "wall" ? WATCH.name : 2.45;
    middle(a, v).y += up;
    v.applyMatrix4(camera.matrixWorldInverse);
    const behind = v.z > 0,
      // How large a circle round his body is on the screen.
      size = Math.min(
        190,
        Math.max(
          54,
          (innerHeight * 1.25) / Math.max(1, -v.z) / tan(camera.fov),
        ),
      );
    v.applyMatrix4(camera.projectionMatrix);
    // A story foe out of view keeps its bar, at the edge it will come from.
    const out = behind || Math.abs(v.z) > 1,
      hunted = !!script && !practice && !script.town,
      off = hunted && (out || Math.abs(v.x) > 0.94 || Math.abs(v.y) > 0.94);
    const down = a.fallen > 0;
    b.el.hidden =
      (!a.hp && !down) || (out && !hunted) || (!!script?.town && !near(a));
    if (b.el.hidden) continue;
    let x = v.x,
      y = v.y;
    if (off) {
      if (behind) ((x = -x), (y = -0.1));
      // Below the bag and the score, like the marker.
      y = T.MathUtils.clamp(y, -0.55, 0.45);
      const half = innerHeight / 2,
        edge = (edgeX(x < 0 ? -1 : 1, innerWidth) / innerWidth) * 2 - 1;
      if (out || Math.abs(x) > Math.abs(edge) - 140 / innerWidth) x = edge;
      const px = innerWidth * 0.5 * (1 + x);
      y = 1 - edgeY(px, half * (1 - y), half * 1.6) / half;
    }
    if (touch.on && a.holo !== 2 && !script?.town) {
      // Not over a button: beside it.
      const px = (innerWidth * (1 + x)) / 2,
        to = touch.clear(
          px,
          (innerHeight * (1 - y)) / 2,
          ROOM,
          radar.el.hidden ? undefined : touch.dial,
        ),
        by = to - px;
      // Out of the way at once, and back without a jump.
      b.by =
        b.by == null || by * b.by < 0 || Math.abs(by) > Math.abs(b.by)
          ? by
          : b.by + (by - b.by) * 0.3;
      x += (2 * b.by) / innerWidth;
    }
    if (b.off !== off) b.el.classList.toggle("off", (b.off = off));
    // The guide's name goes over that of whoever stands where it would be.
    if (a.holo === 2)
      for (const o of bars)
        if (
          o !== b &&
          !o.el.hidden &&
          Math.abs(o.x - x) * innerWidth < 220 &&
          Math.abs(o.y - y) * innerHeight < 60
        )
          y = o.y + 62 / innerHeight;
    // With six of them names would lie on each other: the later one goes higher.
    if (script?.team)
      for (let k = 0; k < i; k++) {
        const o = bars[k];
        if (
          !o.el.hidden &&
          Math.abs(o.x - x) * innerWidth < 170 &&
          Math.abs(o.y - y) * innerHeight < 50
        )
          y = o.y + 52 / innerHeight;
      }
    b.x = x;
    b.y = y;
    b.el.style.left = 50 * (1 + x) + "%";
    b.el.style.top = 50 * (1 - y) + "%";
    if (a.holo === 2 || script?.town) continue;
    // Whoever is down shows how long still, and how far somebody has come with them.
    const hp = (down ? a.help : a.hp / a.maxHp) * 100;
    const plate = a.plateMax ? (a.plate / a.plateMax) * 100 : 0;
    if (b.hp !== hp || b.plate !== plate) {
      b.hp = hp;
      b.plate = plate;
      b.el.style.background =
        (plate
          ? "linear-gradient(90deg,#dff3ff " +
            plate +
            "%,transparent 0) top/100% 50% no-repeat,"
          : "") +
        "linear-gradient(90deg," +
        (a.side && a.side === p.side ? "#7be82c " : "#ff2f5c ") +
        hp +
        "%,#1a0f22e6 0)";
    }
    const locked = p.lock === a;
    if (b.lock !== locked) b.el.classList.toggle("lock", (b.lock = locked));
    if (locked) b.el.style.setProperty("--s", size.toFixed(0) + "px");
    const tag = down
      ? (a.side === p.side ? "Help up " : "Down ") + ceil(a.fallen)
      : a.move && a.move.heavy && a.mt < a.move.w
        ? "Heavy!"
        : "";
    if (tag !== b.tag) b.el.textContent = b.tag = tag;
  }
}
// The chain that is running: blows, tricks in the air, or a line of riding.
function streak() {
  const t = p.tally,
    line = Math.round(t.line * t.mult);
  if (p.combo > 1 && p.comboT > 0)
    return {
      word: "Hit",
      n: p.combo,
      points: line + (p.combo > 2 ? p.combo * SCORE.comboEnd : 0),
    };
  if (p.chain > 1)
    return { word: "Trick", n: p.chain, points: line, tricks: 1 };
  return line >= 40
    ? { word: "Line", n: t.mult, points: line, tricks: 1 }
    : null;
}
function drawHud() {
  const tank = tankOf(p),
    full = p.turboT > 0 ? 1 : p.fuel / tank,
    state =
      p.turboT > 0 ? "turbo" : p.dry ? "dry" : full < FUEL.low ? "low" : "";
  hud.player({
    name: p.who || names[p.id],
    face: faces[p.id],
    level: save.avatars[p.id].level,
    hp: p.hp,
    most: p.maxHp,
    shield: p.shield / 60,
    flow: p.flow,
    gas: full,
    state,
    tank: tank / FUEL.tank,
    mp: p.power / POWER.max,
  });
  const mates = script?.team
    ? sim.team.filter((a) => a !== p && a.side === p.side)
    : [];
  hud.mates(
    mates.map((a) => ({
      name: nameFor(a),
      face: portrait(nameFor(a)) || faces[a.body],
      role: a.build.foe ? ROLES[a.build.foe.kind].name : "",
      hp: a.fallen > 0 ? a.help : a.hp / a.maxHp,
      state: a.hp ? "" : a.gone ? "gone" : "down",
      left: ceil(a.fallen),
      call: script.online ? 0 : 1 - a.callT / ASSIST.rest,
    })),
  );
  // Nobody fights in town: there is room for what one skates for.
  hud.next(script?.town ? Save.ahead(save, p.id) : null);
  hud.streak(streak());
  touch.fuel(full, state);
  drawBagBar();
  drawScript();
  radar.draw(script?.town ? script : null, p, chase.yaw, dotted(), !practice);
  touch.map = !!script?.town;
  put(
    "#score",
    script?.town
      ? save.volts.toLocaleString("en-US")
      : practice && !p.score
        ? ""
        : p.score.toLocaleString("en-US"),
  );
  $("#score").classList.toggle("volts", !!script?.town);
  const turf = sim.goals.leader;
  put(
    "#rush",
    turf
      ? (turf === p ? "Hold your turf" : nameFor(turf) + " holds the turf") +
          "　 " +
          ceil(sim.goals.hold)
      : rushText(),
  );
  hud.goal(
    turf
      ? 1 - sim.goals.hold / TURF.hold
      : sim.rush?.kind && !(sim.rush.wait > 0)
        ? sim.rush.left / RUSH.time[sim.rush.kind]
        : 0,
  );
  put(
    "#hype",
    p.hypeT > 0
      ? "Points x2　 " + ceil(p.hypeT)
      : p.lift > 0
        ? "Lift: next wall　 " + ceil(p.lift)
        : "",
  );
  $("#hud").classList.toggle("hyped", p.hypeT > 0);
  while (feed.length && clock - feed[feed.length - 1].at > 2.6)
    (feed.pop(), drawFeed());
  const left = max(0, MATCH.time - floor(sim.time));
  let alive = 0;
  for (const a of sim.team) if (a.hp) alive++;
  hud.time(
    script
      ? scriptText()
      : practice
        ? gateText()
        : floor(left / 60) +
          ":" +
          String(left % 60).padStart(2, "0") +
          "　 /　Tags " +
          held(sim.goals, p) +
          " of " +
          TURF.need +
          "　 /　" +
          alive +
          " rolling",
  );
  put(
    "#weapon",
    p.shot.live
      ? p.shot.back
        ? "Returning"
        : key("gear") + " / Recall"
      : p.gear
        ? (touch.on ? "" : key("gear") + " / ") + nameOf(p.gear) + " ×" + p.uses
        : p.bag[p.hand] && p.bag[p.hand].cool > 0
          ? nameOf(p.bag[p.hand].kind) + " in " + ceil(p.bag[p.hand].cool)
          : "Bare hands",
  );
  put(
    "#speed",
    Math.round(p.speed * 3.6) +
      " km/h" +
      (p.flow > 1 ? "　Flow ×" + p.flow : "") +
      (p.boostCool > 0 ? "　Boost in " + p.boostCool.toFixed(1) : "") +
      (p.turboT > 0 ? "　Turbo " + ceil(p.turboT) : "") +
      (p.rageT > 0 ? "　Power tape " + ceil(p.rageT) : ""),
  );
  const tool = p.hp && p.kit >= GADGET.full ? GADGETS[p.tool] : null;
  touch.offer("swap", !!p.near || !!tool);
  if (touch.on)
    p.near
      ? touch.tool("", "", false)
      : touch.tool(tool?.id || "", tool?.short || "", !!tool && !canPlace(p));
  touch.offer("trick", !!p.hp && (p.mode !== "ground" || !!script?.calm));
  if (touch.on) {
    const town = !!script?.town,
      s = p.bag[p.hand],
      door = town && script.near;
    touch.door(door ? (door.friend || door.person ? "talk" : "enter") : "");
    touch.offer("auto", town && !!script.spot);
    // Nobody fights in town.
    touch.offer("lock", !town && !script?.calm);
    touch.offer("special", !script?.calm);
    // People come when they like: only recruits are called.
    const called = script?.online ? [] : mates;
    touch.offer("gear", !town && (p.shot.live || !!p.gear || !!called.length));
    const mate =
      called.find((a) => a.hp && !a.callT) || called.find((a) => a.hp);
    touch.mate(
      mate ? "Hold: " + nameFor(mate) : "",
      mate && !mate.callT && p.power >= ASSIST.cost,
    );
    touch.named(save.matches < TOUCH.names);
    touch.weapon(s ? ICONS[s.kind] : "");
    touch.dim("special", p.power < COMBAT.spinCost);
    touch.power(p.power / POWER.max);
  }
  put(
    "#skills",
    touch.on // the buttons are named already
      ? floor(p.power) +
          " MP" +
          (p.fade ? "　Dodge in " + p.fade.toFixed(1) : "")
      : key("dodge") +
          " " +
          (p.fade ? p.fade.toFixed(1) : "Dodge") +
          "　 " +
          key("parry") +
          " Parry　 " +
          key("spin") +
          " Spin　 " +
          key("special") +
          " Special　 " +
          (p.tool
            ? key("swap") +
              " " +
              GADGETS[p.tool].name +
              (tool ? "" : " " + floor(p.kit) + "%") +
              "　 "
            : "") +
          "/　" +
          floor(p.power) +
          " MP",
  );
  put(
    "#hint",
    script?.town && script.near
      ? (touch.on ? "" : key("gear") + "　 /　 ") +
          (script.near.friend
            ? "Talk to " + nameFor(script.near.friend)
            : doorText(script.near))
      : tipT > 0
        ? tip
        : script?.team && !p.hp
          ? downText()
          : p.near && p.mode === "ground"
            ? "Bag full　 /　 " +
              key("swap") +
              " to swap for " +
              TIERS[p.near.tier].name +
              " " +
              nameOf(p.near.type)
            : p.mode === "wall"
              ? p.wallHold
                ? "Release " + key("jump") + " to launch"
                : key("jump") + " to kick off　 /　 Steer to climb"
              : p.mode === "grind"
                ? key("jump") + " to jump off, toward your direction"
                : !practice &&
                    (!script || script.ring) &&
                    Math.hypot(p.x, p.z) > sim.zone
                  ? "Outside zone"
                  : p.counter > 0
                    ? "Attack now to counter"
                    : p.sliding
                      ? "Release " +
                        key("guard") +
                        " to burst　 /　 " +
                        key("light") +
                        " for slide wave"
                      : p.mode === "air"
                        ? touch.on // the buttons are there to be seen
                          ? ""
                          : key("jump") +
                            " air dash　 /　 " +
                            key("heavy") +
                            " dive kick　 /　 " +
                            key("trick") +
                            " and a direction: trick"
                        : p.lock
                          ? lockHint()
                          : script && practice && !script.live
                            ? card.hint
                            : script?.town
                              ? p.auto
                                ? lockHint()
                                : save.matches && pointsLeft(save.avatars[p.id])
                                  ? pointsText(save.avatars[p.id])
                                  : touch.on
                                    ? mapSeen
                                      ? ""
                                      : "Tap the round map to see the whole city"
                                    : "Skate at a wall and hold " +
                                      key("jump") +
                                      " to ride " +
                                      (p.can.ride ? "up it" : "it") +
                                      "　 /　 " +
                                      key("boost") +
                                      " for speed　 /　 " +
                                      key("map") +
                                      " for the map" +
                                      (script.spot
                                        ? "　 /　 " +
                                          key("auto") +
                                          " to the marker"
                                        : "")
                              : touch.on
                                ? ""
                                : !p.can.leap
                                  ? key("boost") +
                                    " boost　 /　 Hold " +
                                    key("guard") +
                                    " and turn to powerslide"
                                  : key("boost") +
                                    " boost　 /　 " +
                                    key("boost") +
                                    " + " +
                                    key("jump") +
                                    " boosted jump　 /　 Hold " +
                                    key("guard") +
                                    " and turn to powerslide",
  );
}
// For a player who lies there: who is coming, or how long it still takes.
function downText() {
  if (p.gone || !(p.fallen > 0)) return "Out for this round";
  if (p.help) return "Getting up";
  return sim.team.some((a) => a !== p && a.side === p.side && a.hp)
    ? "Your mate is on the way　 /　 " + ceil(p.fallen)
    : "";
}
// A point that waits is worth more than any other hint in town.
const pointsLeft = (a) => a.points + leftOf(a);
const pointsText = (a) =>
  [
    [a.points, "skill"],
    [leftOf(a), "stat"],
  ]
    .filter(([n]) => n)
    .map(([n, of]) => n + " " + of + (n > 1 ? " points" : " point"))
    .join(" and ") +
  " to spend　 /　 Pagoda of forms, " +
  Math.round(
    Math.hypot(
      ...["x", "z"].map(
        (k) => script.places.find((q) => q.id === "pagoda")[k] - p[k],
      ),
    ),
  ) +
  " m";
// What the hint line says of a lock, and of the ride to it.
const lockHint = () =>
  p.auto
    ? "Auto-skate　 /　 Steer or " + key("guard") + " to take over"
    : touch.on
      ? "Tap Lock to let go　 /　 Hold it to auto-skate"
      : "Locked on　 /　 " +
        key("lock") +
        " to release　 /　 " +
        key("auto") +
        " auto-skate";
// Which way to the next gate, relative to the camera.
function gateText(text) {
  if (!gates.length) return "";
  const g = sim.goals,
    q = gates[g.gate],
    off = Math.atan2(
      sin(Math.atan2(q.x - p.x, q.z - p.z) - chase.at),
      cos(Math.atan2(q.x - p.x, q.z - p.z) - chase.at),
    ),
    arrow = Math.abs(off) < 0.5 ? "^" : off > 0 ? "<" : ">";
  return (
    arrow +
    "　" +
    (text || "Gate " + (g.gate + 1) + " of " + gates.length) +
    (g.racing && !text ? "　 /　" + g.lap.toFixed(1) : "") +
    (g.best && !text ? "　 /　Best " + g.best.toFixed(1) : "")
  );
}
let last = 0,
  acc = 0,
  // How long this picture is in the match: nothing while a hit holds it still,
  // little in slow motion. Bodies move by this clock.
  passed = 0;
const STEP = 1 / 60;
let bench = null; // test builds: other people in town, see src/ui/bench.js
function loop(now) {
  const began = bench && performance.now(),
    gap = now - last,
    dt = min(gap / 1000, 0.1);
  last = now;
  passed = dt;
  input.poll();
  settings.tick();
  // Before the town gets to see the button.
  if (state === "title" && [...input.tap].some((t) => t.startsWith("pad:")))
    setOff();
  if (state === "play" && endT > 0 && pressed())
    hasten(touch.on ? performance.now() : 0);
  // Select shows the course's move again. Anywhere else it pauses, like Start.
  if (input.tap.has("pad:again")) {
    input.tap.delete("pad:again");
    if (state === "play" && script?.town)
      ((radar.wide = !radar.wide), (mapSeen = true));
    else if (state === "play" && script && practice) showAgain();
    else if (state === "play" && script?.team) input.tap.add("pad:call");
    else input.tap.add("pad:pause");
  }
  if (input.tap.has("pad:pause")) {
    input.tap.delete("pad:pause");
    if (state === "play") overlay("pause");
    else if (state === "pause") overlay("play");
  }
  // A pad has no spare button in play, so its skip is on the pause screen.
  if (state === "pause" && script && practice && input.tap.has("pad:heavy"))
    skipStep();
  // An online match goes on behind the pause screen.
  if (state === "play" || state === "title" || (state === "pause" && room)) {
    pump(dt);
    render(dt, min(1, acc / STEP));
    // A door in town opens between two pictures, never in the middle of one.
    const door = script?.town && script.opened;
    if (door) ((script.opened = null), visit(door));
    if (script?.intro && script.scene) playScene(script.scene);
    if (endT > 0 && (endT -= dt) <= 0) finished();
  } else if (state === "result") render(dt, 1);
  else if (state === "hub") renderHub(dt);
  else if (state === "talk") {
    if (input.tap.has("pad:jump"))
      talk.nav.firstChild ? talk.pick(0) : talk.next();
    if (input.tap.has("pad:dodge"))
      talk.nav.firstChild ? talk.pick(1) : talk.finish();
    if (input.tap.has("pad:heavy")) talk.pick(2);
    input.tap.clear();
    talk.tick(dt);
    render(dt, 1);
  }
  if (began) bench.count(gap, performance.now() - began);
  requestAnimationFrame(loop);
}
function pump(dt) {
  if (freeze > 0) {
    freeze -= dt;
    passed = 0;
  } else {
    passed = dt * (slow > 0 ? slowRate : 1);
    slow = max(0, slow - dt);
    acc += passed;
    while (
      acc >= STEP &&
      (state === "play" || state === "title" || room) &&
      freeze <= 0
    ) {
      update(STEP);
      acc -= STEP;
    }
    if (freeze > 0) {
      // What is held is the very step in which the blow landed, not a moment on
      // the way there. It is held so much longer, and nothing gets ahead by it.
      const left = STEP - acc;
      passed += left;
      freeze += max(0, left);
      acc = STEP;
    }
  }
}
// ------------------------------------------------------- story and lesson
const told = new Set(), // kinds of foe already explained
  talk = new Talk($("#talk"));
function skipStep() {
  if (script?.intro) return begun();
  if (!script || !practice) return;
  script.skip(sim);
  if (state === "pause") overlay("play");
}
const css = (i) => hex(colors[i]);
const TINT = {
  shadow: "grayscale(.7) brightness(.7)",
  frost: "hue-rotate(160deg) saturate(.7)",
  toxic: "hue-rotate(70deg) saturate(1.3)",
  neon: "hue-rotate(250deg) saturate(1.6)",
  lava: "hue-rotate(-25deg) saturate(1.8) contrast(1.1)",
  chrome: "grayscale(1) contrast(1.3)",
  sakura: "hue-rotate(300deg) saturate(1.1)",
  gold: "sepia(1) saturate(2.4) brightness(1.05)",
};
const voices = (list, chapter) => {
  const foes = chapter
    ? chapter.waves
        .flat()
        .flatMap((f) => [f, ...(f.phases || []).flatMap((q) => q.call || [])])
    : [];
  const cast = chapter ? casting(chapter, me) : {};
  return list.map(([who, text]) => {
    if (who === "tell")
      return { name: map.name, text, image: "", color: "#ffc029" };
    if (who === "dez")
      return { name: "Dez", text, image: dez, color: "#19e3f2" };
    if (who === "you")
      return { name: names[me], text, image: faces[me], color: css(me) };
    // The face of the body they will turn up in.
    const foe = foes.find((f) => f.name === who),
      body =
        cast[who] ??
        (foe.bodies || KINDS[foe.kind].bodies).find((i) => i !== me),
      look = foeLook(foe);
    return {
      name: who,
      text,
      image: portrait(who) || faces[body],
      tint: portrait(who) ? "" : TINT[look.finish],
      color: foe.boss ? "#ff5a6e" : "#ff9a5c",
    };
  });
};
function converse(lines, done, choices) {
  overlay("talk");
  talk.open(lines, done, choices);
}
// A newcomer gets a parcel to deliver: the intro (src/story/prologue.js), which
// ends in the first fight, with Dez on the radio (src/story/coach.js). Or they go
// for a walk in town first. The walk settles it, and so does the end of the intro;
// leaving with Escape does not. The course waits in its hall.
function invite(then) {
  if (save.lesson || save.matches) return then();
  if (save.first < 0) return chooseSkater(() => invite(then));
  converse(voices([OPENING]), null, [
    ["Deliver it", startIntro],
    ["Look around first", () => (settle(), then())],
  ]);
}
// Who one is. The other three are then somewhere in the city.
function chooseSkater(then, since = performance.now()) {
  const row = document.createElement("div");
  row.className = "four";
  names.forEach((name, i) => {
    const b = document.createElement("button"),
      img = document.createElement("img");
    img.src = faces[i];
    img.alt = "";
    b.style.setProperty("--c", css(i));
    b.setAttribute("aria-pressed", i === me);
    b.append(img, line("b", short(i)), line("span", styles[i]));
    b.onclick = (e) => {
      e.stopPropagation();
      // The tap on the picture before this ends here, and means nobody.
      if (performance.now() - since < 400) return;
      setSkater(i);
      openTown(null, true);
      chooseSkater(then, 0);
      talk.reveal();
      talk.card.querySelectorAll("button")[i].focus();
    };
    row.append(b);
  });
  converse(
    voices([
      [
        "dez",
        "Who is skating tonight? The other three are out there somewhere.",
      ],
    ]).map((q) => ({ ...q, card: row })),
    null,
    [
      [
        "Skate as " + short(me) + "　 »",
        () => {
          Friends.choose(save, me);
          Save.store(disk, save);
          openTown(null, true);
          then();
        },
      ],
    ],
  );
}
// The question about the intro is answered for good.
function settle() {
  if (save.lesson) return;
  save.lesson = 2;
  Save.store(disk, save);
}
function startIntro() {
  endScript();
  crew(new Prologue(), false);
  go("Last parcel of the night");
}
// Who is in the picture while the intro's people talk.
const DEZ = { x: -10.1, y: 0.1, z: -40.1, yaw: Math.PI / 2 };
function playScene(id) {
  const cast = { you: p, foes: sim.team.slice(1), dez: DEZ },
    coils = coilsCard(),
    list = SCENES[id];
  // They stand where the script has just put them.
  for (const a of sim.team) fx.trails[a.id].reset(a.x, a.y, a.z);
  converse(
    voices(list, { waves: [FOES] }).map((line, i) => ({
      ...line,
      card: { coils, crew: list[i][3] === "crew" && cardOf(0) }[list[i][3]],
      on: () => shot.cut(list[i][2], cast),
    })),
    () => {
      shot.end();
      chase.reset(p.yaw);
      if (!script.resume(sim)) return begun();
      chase.reset(p.yaw);
      go(script.phase === "chase" ? "Run!" : "Kick Coils on");
    },
  );
}
// The intro is over, or skipped: the first fight, unless that was long ago.
function begun() {
  const again = save.story[CHAPTERS[0].id] & 1;
  save.intro = 1;
  settle();
  Save.store(disk, save);
  if (again) return openStory();
  startChapter(0, true);
}
const chapters = new StoryPage($("#chapters"), {
  save,
  names,
  faces,
  colors: colors.map(hex),
  who: () => me,
  pick(i) {
    setSkater(i);
  },
  start: startChapter,
  intro: startIntro,
  close: () => home(),
});
function openStory(at) {
  endScript();
  overlay("story");
  chapters.open(Number.isInteger(at) ? at : undefined);
}
function endScript() {
  // Whoever walks out of a war leaves the bet on the table.
  if (script?.war && save.war) {
    closeWar(save, false);
    Save.store(disk, save);
  }
  // And a ward that one was defending.
  if (script?.war && save.turf.on) {
    Claims.closeClaim(save, script.offer, false);
    Save.store(disk, save);
  }
  // Nor does a cup wait for whoever leaves in the middle of a match.
  if (script?.team && !earned) {
    if (script.cup && save.cups.now?.live) Cups.endMatch(save, false);
    if (script.callout) Cross.settleCall(save, false);
    Save.store(disk, save);
  }
  if (script?.town) ward.at = script.safe;
  script = null;
  sim.script = null;
  setMap(TOWN_ID);
}
// ------------------------------------------------------------------ town
// Kagari Ward: from its doors one gets to everything else, and back.
const TOWN_ID = "town";
// Where one comes out of a page or a match: the town, if one came from there.
function home() {
  openTown(ward.door);
}
// The first key of the day: from the opening picture onto the street in it.
function setOff() {
  sound.start();
  overlay("play");
  invite(greet);
  kept();
}
function greet() {
  if (save.town.seen) return go("Kagari Ward");
  save.town.seen = 1;
  Save.store(disk, save);
  converse(voices(WELCOME.map((s) => ["dez", s])), () => go("Kagari Ward"));
}
function welcome() {
  openTown(null, true);
  greet();
}
// Away from a question without an answer.
function back() {
  if (script?.town) overlay("play");
  else home();
}
// `door`: come out of this one. Otherwise where the player last stood.
// `quiet`: the caller decides what is on the screen.
function openTown(door = null, quiet = false) {
  endScript();
  ward.door = null;
  p = roster[me];
  for (const a of roster) {
    a.who = a === p ? "" : names[a.id].split(" ")[0];
    a.build = { ...(a === p ? Save.buildFor(save, a.id) : {}), side: SIDE };
    dress(a.id, a === p ? Save.lookFor(save, a.id) : PLAIN);
  }
  const next = Save.nextChapter(save);
  script = new Town({
    found: save.town.found,
    at: outside(door) || ward.at,
    beaten: beatenBy(save),
    mine: save.turf.mine,
    emblem: Claims.emblemOf(save),
    lost: Friends.lost(save),
    // The crews one may take on have somebody in the street.
    out: Object.fromEntries(
      CREW_LIST.map((k) => [k.id, Cross.waiting(save, k)]).filter(
        ([, n]) => n >= 0,
      ),
    ),
    story: {
      gate: CHAPTERS[next].arena,
      name: "Chapter " + (next + 1) + ", " + CHAPTERS[next].name,
      boss: isBoss(CHAPTERS[next]),
    },
  });
  begin([p, ...roster.filter((a) => a !== p)], false, script);
  script.people = () => crowd.square?.here || [];
  corners.warm(p.id);
  if (!quiet) go("Kagari Ward");
}
// Changes places with a friend: the player goes on as them, from where they
// stand, and whoever it was until now stays where the player stood.
function swapWith(friend) {
  const pose = (a) => ({ x: a.x, y: a.y, z: a.z, yaw: a.yaw }),
    there = pose(friend),
    here = script.safe,
    was = p;
  setSkater(friend.id);
  openTown(null, true);
  for (const [a, at] of [
    [p, there],
    [was, here],
  ]) {
    Object.assign(a, at, { px: at.x, py: at.y, pz: at.z });
    ((a.rx = a.x), (a.ry = a.y), (a.rz = a.z));
  }
  script.keep(p);
  chase.reset(p.yaw);
  fx.reset(sim.team);
  go(names[p.id].split(" ")[0]);
}
const VERBS = {
  arena: "Open match: ",
  jam: "Trick Jam: ",
  person: "Talk to ",
  vend: "A can for " + TOWN.drink + " volts",
  noodle: "Eat at ",
  gang: "Take on ",
};
const doorText = (q) =>
  q.act === "vend" ? VERBS.vend : (VERBS[q.act] || "") + q.name;
const said = {}; // how often each friend has been talked to
const pages = {
  story: () => openStory(),
  wars: () => openWars(),
  cups: () => openCups(),
  jam: () => openJam(),
  course: () => openCourse(),
  friends: () => openLobby(),
  shop: () => openHub("shop", true),
  workshop: () => openHub("workshop", true),
  loadout: () => openHub("loadout", true),
  practice: () => start(true),
  chapter: () => {
    const i = Save.nextChapter(save);
    if (Save.findDoor(save, CHAPTERS[i].arena)) Save.store(disk, save);
    startChapter(i);
  },
  skills: () => openHub("skills", true),
};
function visit(q) {
  const speak = (lines, choices, done = () => overlay("play")) =>
      converse(
        [].concat(lines).map((text) => ({
          name: COOK,
          text,
          image: hoshi,
          color: "#ffc029",
        })),
        done,
        choices,
      ),
    stay = ["Stay here", () => overlay("play")];
  sound.tone(440, 660, 0.09, 0.1, "triangle");
  if (q.act === "person") {
    const w = q.person,
      back = () => overlay("play"),
      greet = (k) => [
        GREETS[k],
        () => {
          crowd.square?.tell("say", { k });
          back();
          say(GREETS[k], 1);
        },
      ];
    return converse(
      [
        {
          name: w.name,
          text:
            "Level " +
            w.level +
            ", rating " +
            w.rating +
            " against people. Skates as " +
            names[w.body].split(" ")[0] +
            ".",
          image: faces[w.body],
          color: css(w.body),
        },
      ],
      back,
      [
        [
          "Challenge, 1 against 1",
          () => {
            crowd.square?.tell("dare", { to: w.n });
            back();
            say("Waiting for " + w.name, 1.4);
          },
        ],
        greet(0),
        greet(2),
        [
          "Hide them",
          () => {
            crowd.hide(w);
            back();
          },
        ],
        [
          "Report the name",
          () => {
            crowd.square?.tell("report", { to: w.n });
            crowd.hide(w);
            back();
            say("Reported and hidden", 1.4);
          },
        ],
        ["Skate on", back],
      ],
    );
  }
  if (q.act === "friend") {
    const { id } = q.friend,
      list = FRIEND_LINES[id];
    if (!Friends.plays(save, id))
      return converse(
        [
          {
            name: names[id],
            text: FOUND_LINES[id],
            image: faces[id],
            color: css(id),
          },
        ],
        () => overlay("play"),
        [
          [
            "Come along",
            () => {
              Friends.meet(save, id);
              Save.store(disk, save);
              script.lost = Friends.lost(save);
              overlay("play");
              sound.tone(330, 990, 0.25, 0.14, "triangle");
              say(short(id) + " skates with you", 2);
              tip =
                "Skate as " +
                short(id) +
                " from now on, or take them along to the Tag Cup";
              tipT = 8;
            },
          ],
          stay,
        ],
      );
    said[id] = (said[id] ?? -1) + 1;
    return converse(
      [
        {
          name: names[id],
          text: list[said[id] % list.length],
          image: faces[id],
          color: css(id),
        },
      ],
      () => overlay("play"),
      [
        [
          "Skate as " +
            names[id].split(" ")[0] +
            ", " +
            styles[id].toLowerCase(),
          () => swapWith(q.friend),
        ],
        stay,
      ],
    );
  }
  if (q.act === "vend") {
    if (!Save.spendVolts(save, TOWN.drink)) return say("Not enough volts");
    Save.store(disk, save);
    p.turboT = max(p.turboT, TOWN.turbo);
    sound.tone(300, 1200, 0.2, 0.12, "square");
    return say("Turbo wheels!", 1);
  }
  if (q.act === "noodle") {
    const lost = script.hint();
    if (!lost) return speak(NOODLES.full);
    return speak(NOODLES.ask, [
      [
        "A bowl for " + TOWN.bowl + " volts",
        () => {
          if (!Save.spendVolts(save, TOWN.bowl)) return speak(NOODLES.poor);
          Save.store(disk, save);
          script.spot = { x: lost.x, y: lost.y + 0.8, z: lost.z };
          speak(NOODLES.tell(lost.quarter, lost.y));
        },
      ],
      stay,
    ]);
  }
  if (q.act === "gang") return takeOn(q);
  if (q.act === "hideout") return knock(q);
  ward.door = q.id;
  if (q.act !== "arena") return pages[q.act]();
  setArena(q.id);
  start(false);
}
// ------------------------------------------------------------------ crews
// The three ways to the boss of a crew, and how far along each of them one is.
function callOf(k) {
  const { chapters, street, wins } = Save.callFor(save, k.id),
    row = ([n, of], text) => ({
      text: text + ": " + n + " of " + of,
      done: n >= of,
    });
  return [
    row(chapters, "Win their chapters"),
    row(street, "Or beat them in the street"),
    row(wins, "Or win matches anywhere"),
  ];
}
const cardFor = (k) =>
  crewCard(
    k,
    prizeOf(CHAPTERS[bossOf(k.id)]),
    Save.isBeaten(save, k.id) ? null : callOf(k),
  );
// Somebody of a crew on their corner.
function takeOn(q) {
  const k = crewOf(q.crew),
    c = streetFight(k, q.n),
    [line] = voices(c.before, c);
  converse([{ ...line, card: cardFor(k) }], () => overlay("play"), [
    ["Fight " + c.name, () => startStreet(k.id, q.n, true)],
    ["Not now", () => overlay("play")],
  ]);
}
// `again`: nothing is said any more.
function startStreet(crewId, n, again = false) {
  const c = streetFight(crewOf(crewId), n);
  if (Save.isBeaten(save, crewId))
    c.after = [["dez", "Good. Word gets round."]];
  setMap(c.arena);
  crew(new Story(c, c.rank), false);
  script.index = -1;
  if (again) return go(c.task);
  converse(voices(c.before, c), () => go(c.task));
}
// The door of a hideout. Whoever gets up there has shown enough to be let in.
function knock(q) {
  const k = crewOf(q.crew),
    fresh = Save.findDoor(save, k.id),
    boss = bossOf(k.id),
    stay = ["Leave", () => overlay("play")];
  if (fresh) Save.store(disk, save);
  const first = chaptersOf(k.id).find((i) => !(save.story[CHAPTERS[i].id] & 1)),
    beaten = Save.isBeaten(save, k.id),
    open = Save.isOpenChapter(save, boss),
    text = beaten
      ? k.boss + " again? For old times' sake."
      : open
        ? k.boss + " knows your name. The door is open."
        : fresh
          ? "You got up here on your own? Then you can come in. But " +
            k.boss +
            " fights nobody who is nobody."
          : k.boss + " fights nobody who is nobody. Show me something.",
    [line] = voices([["dez", text]]);
  const ways = [];
  if (open) ways.push(["Fight " + k.boss, () => startChapter(boss)]);
  if (!beaten && first !== boss)
    ways.push([
      "Chapter " + (first + 1) + ", " + CHAPTERS[first].name,
      () => startChapter(first),
    ]);
  converse(
    // First the place itself, then who lives there.
    [
      fresh && {
        ...line,
        name: "The hideout of " + k.name,
        text: k.home,
      },
      { ...line, name: k.name, card: cardFor(k) },
    ]
      .filter(Boolean)
      .map((q) => ({ ...q, image: "", color: k.color, place: homeOf(k.id) })),
    () => overlay("play"),
    [...ways, stay],
  );
}
// ------------------------------------------------------------- Coil Duels
const warPage = new WarPage($("#war"), {
  save,
  names,
  faces,
  colors: colors.map(hex),
  tint: (finish) => TINT[finish],
  who: () => me,
  pick(i) {
    setSkater(i);
  },
  start: startWar,
  keep: () => Save.store(disk, save),
  workshop(tab) {
    hubFrom = openWars;
    openHub(tab);
  },
  close: () => home(),
});
function openWars(tab) {
  endScript();
  overlay("war");
  warPage.open(tab);
}
function startWar(offer, stake) {
  const { claim } = offer;
  if (claim) Claims.openClaim(save, offer);
  else if (!openWar(save, offer, stake)) return;
  Save.store(disk, save); // the bet is made: leaving now loses it
  setMap(offer.rival.arena);
  p = roster[me];
  const foe = foeOf(offer),
    rival = roster[foe.bodies.find((i) => i !== p.id)];
  for (const a of roster) a.who = "";
  p.build = Save.buildFor(save, p.id);
  dress(p.id, Save.lookFor(save, p.id));
  rival.build = foeBuild(
    foe,
    rival.id,
    offer.rank,
    Math.random,
    movesOf(save), // a duel between equals
  );
  rival.build.gadget = 1 + (rival.id % 3);
  script = new War(offer);
  begin([p, rival], false, script);
  sim.drain(handle);
  converse(
    (offer.rival.before || [offer.rival.say]).map((text) =>
      spoken(offer, rival.id, text),
    ),
    () => go("Round 1"),
  );
}
// Something the rival of a duel says. `body`: whose face, if they have none of their own.
function spoken({ rival: r, claim }, body, text) {
  const own = claim?.kind === "zero" ? dez : portrait(r.name);
  return {
    name: r.name,
    text,
    image: own || faces[body],
    tint: own ? "" : TINT[r.look.finish],
    color:
      claim?.kind === "zero"
        ? "#19e3f2"
        : CREW_LIST.find((k) => k.name === r.crew)?.color || "#ff9a5c",
  };
}
// After a duel: back to the table, by way of what a beaten boss has to say, and of a
// crew that has come for one of your wards.
function afterWar() {
  const { offer } = script,
    { claim } = offer,
    won = earned?.claim?.won,
    r = claim && Claims.RELICS.find((q) => q.id === claim.id),
    last = !won
      ? []
      : claim.kind === "zero"
        ? Claims.ZERO.after
        : r
          ? [r.after]
          : [],
    called = earned?.called,
    lines = last.map((text) => spoken(offer, sim.team[1].id, text));
  if (called) {
    const k = holderOf(called);
    lines.push({
      name: k.name,
      text: Claims.wardName(called) + ". " + CLAIM.back,
      image: portrait(k.gang[0][1]),
      color: k.color,
    });
  }
  const on = () => openWars(called || claim ? "ground" : "parts");
  lines.length ? converse(lines, on) : on();
}
// ------------------------------------------------------------- team matches
const cupPage = new CupPage($("#cups"), {
  save,
  faces,
  who: () => me,
  arenaName: (id) => MAPS.find((m) => m.id === id).name,
  where: haunt,
  enter(id) {
    Cups.enterCup(save, id);
    Save.store(disk, save);
  },
  quit() {
    Cups.quitCup(save);
    Save.store(disk, save);
  },
  play: startCup,
  spar(size, team) {
    const random = Math.random,
      // Two of one crew, whoever is not on your side.
      all = CREW_LIST.map((k) =>
        k.gang
          .map((_, n) => Cross.keyOf(k.id, n))
          .filter((key) => !team.includes(key)),
      ).filter((g) => g.length >= size),
      foes = all[floor(random() * all.length)].slice(0, size),
      { crew } = Cross.member(foes[0]),
      maps = ["parking", "playhouse", "dome", "district"];
    startTeam({
      arena: maps[floor(random() * maps.length)],
      size,
      rank: 0.35,
      mates: team,
      foes: foes.map(Cross.recruit),
      name: crew.name,
      color: crew.color,
      say: crew.creed,
    });
  },
  ask(key) {
    if (!Cross.askOver(save, key)) return;
    Save.store(disk, save);
  },
  join(key) {
    Cross.join(save, key);
    Save.store(disk, save);
  },
  bench(key) {
    Cross.bench(save, key);
    Save.store(disk, save);
  },
  settle: startCallout,
  close: () => home(),
});
function openCups(tab) {
  endScript();
  overlay("cups");
  cupPage.open(tab);
}
function startCup(team) {
  const m = Cups.nextMatch(save);
  if (!m || !Cups.beginMatch(save)) return;
  Save.store(disk, save); // leaving now loses the match
  startTeam({
    arena: m.arena,
    size: m.cup.size,
    need: m.need,
    rank: m.rank,
    mates: team,
    foes: m.foe.team,
    name: m.foe.name,
    color: m.foe.color || "#ff9a5c",
    title: Cups.ROUNDS[m.round],
    cup: m.cup,
  });
}
// An old crew wants somebody back. It is put to you by the one it is about: what
// comes of it changes nobody else.
function startCallout() {
  const key = save.cross.call,
    m = key && Cross.member(key);
  if (!m) return;
  startTeam({
    arena: m.crew.id,
    size: 1,
    rank: 0.3 + 0.12 * m.crew.tier,
    mates: [],
    foes: [{ ...Cross.recruit(key), hp: 1.15 }],
    name: m.name,
    color: m.crew.color,
    title: m.crew.name + " calls",
    say: "They want me back. I said whoever beats me tonight gets to say where I skate.",
    callout: key,
  });
}
// `mates` by their keys, `foes` as the simulation wants them.
function startTeam(q) {
  const { size, rank, need = 1 } = q,
    moves = movesOf(save);
  setMap(q.arena);
  p = roster[me];
  p.build = { ...Save.buildFor(save, p.id), side: OURS, body: p.id };
  dress(p.id, Save.lookFor(save, p.id));
  for (const a of everyone) a.who = "";
  // Everybody gets the body that suits them, while there is one. With six of them
  // two have to share.
  const free = new Set(roster.filter((a) => a !== p).map((a) => a.id)),
    spare = [...extras],
    seat = (who) => {
      const like = [who.body, ...KINDS[who.kind].bodies, 0, 1, 2, 3],
        id = like.find((b) => free.has(b));
      if (id == null) {
        // Whichever of theirs is worn least so far, and not the player's.
        const worn = (b) =>
          extras.filter((a) => !spare.includes(a) && a.body === b).length +
          (b === p.id ? 1 : 0);
        return sit(
          spare.shift(),
          like.reduce((m, b) => (worn(b) < worn(m) ? b : m)),
        );
      }
      free.delete(id);
      return roster[id];
    },
    place = (who, ours) => {
      const a = seat(who);
      a.build = teamBuild(
        { ...who, body: a.body },
        ours ? Cups.mateRank(rank, who.key) : rank,
        Math.random,
        { ours, moves },
      );
      a.who = who.name;
      // A friend comes in their own clothes.
      dress(
        a.id,
        who.key?.startsWith("own:")
          ? Save.lookFor(save, who.body)
          : {
              ...PLAIN,
              ...foeLook(who),
              loud: { ...PLAIN.loud, finish: 1 },
            },
      );
      return a;
    },
    // Mates first: a friend has their own body and no other.
    mates = q.mates.map((k) => place({ ...Cross.recruit(k), key: k }, true)),
    foes = q.foes.map((w) => place(w, false));
  script = Object.assign(new TeamMatch({ size, need, rank }), {
    cup: q.cup || null,
    callout: q.callout || "",
    title: q.title || "Sparring",
    foe: q.name,
    again: q,
  });
  begin([p, ...mates, ...foes], false, script);
  sim.drain(handle);
  const [lead] = foes,
    start = () => {
      go(need > 1 ? "Round 1" : size > 1 ? size + " against " + size : "Go!");
      if (mates.length) {
        tip =
          key("call") +
          " calls " +
          nameFor(mates[0]) +
          "　 /　 " +
          ROLES[mates[0].build.foe.kind].call;
        tipT = 8;
      }
    };
  converse(
    [
      {
        name: q.name,
        text:
          q.say ||
          CREW_LIST.find((k) => k.name === q.name)?.creed ||
          "Only one of us goes on.",
        image: portrait(q.foes[0].name) || faces[lead.body],
        tint: portrait(q.foes[0].name) ? "" : TINT[foeLook(q.foes[0]).finish],
        color: q.color,
      },
    ],
    start,
  );
}
// Right after a street fight: would they skate for you?
function askOver(key, done) {
  const m = Cross.member(key),
    had = save.cross.ask && Cross.member(save.cross.ask);
  converse(
    [
      {
        name: m.name,
        text: Cross.FAVOURS[m.kind].say,
        image: portrait(m.name) || faces[m.body],
        color: m.crew.color,
      },
    ],
    done,
    [
      [
        "Deal: " + Cross.FAVOURS[m.kind].text.toLowerCase(),
        () => {
          Cross.askOver(save, key);
          Save.store(disk, save);
          done();
        },
      ],
      [had ? "Stay with " + had.name + "'s favour" : "Not now", done],
    ],
  );
}
// ------------------------------------------------------------- Trick Jam
// Hanami's skate garden: where to, then four skaters against the clock.
function openJam(i = null) {
  const all = MAPS.filter((m) => m.id !== TOWN_ID);
  i ??= max(
    0,
    all.findIndex((m) => m.id === arena),
  );
  const m = all[i % all.length],
    best = save.jam[m.id];
  converse(
    voices([
      [
        "dez",
        "Trick Jam at the " +
          m.name +
          ". Most points in " +
          JAM.time +
          " seconds wins. " +
          (best
            ? "Your best there: " + best.toLocaleString("en-US") + "."
            : "Chain different tricks and land them all."),
      ],
    ]),
    () => home(),
    [
      ["Start the jam　 »", () => startJam(m.id)],
      ["Another place", () => openJam(i + 1)],
    ],
  );
}
function startJam(id) {
  setArena(id);
  setMap(id);
  p = roster[me];
  for (const a of roster) {
    a.who = "";
    a.build = {
      ...(a === p
        ? Save.buildFor(save, a.id)
        : Save.rivalBuild(save, p.id, Math.random)),
      side: CREW,
    };
    dress(a.id, a === p ? Save.lookFor(save, a.id) : PLAIN);
  }
  script = new Jam();
  begin([p, ...roster.filter((a) => a !== p)], false, script);
  go("Trick Jam!");
}
function crew(story, training) {
  p = roster[me];
  for (const a of roster) {
    a.who = "";
    a.build = a === p ? Save.buildFor(save, a.id) : null;
    dress(a.id, a === p ? Save.lookFor(save, a.id) : PLAIN);
  }
  script = story;
  begin([p, ...roster.filter((a) => a !== p)], training, story);
}
// `first`: the first fight there is, talked through and not introduced.
// A crew one has not fought yet is shown first.
function meet(i) {
  const c = CHAPTERS[i],
    k = crewOf(c.arena);
  if (!k || save.story[c.id] & 1) return [];
  if (CHAPTERS.findIndex((q) => q.arena === c.arena) !== i) return [];
  const [line] = voices([["dez", k.meet]]);
  return [{ ...line, card: cardOf(i) }];
}
function cardOf(i) {
  const { arena } = CHAPTERS[i];
  return crewCard(
    crewOf(arena),
    prizeOf(CHAPTERS.findLast((q) => q.arena === arena)),
  );
}
function startChapter(i, first = false) {
  if (!Save.isOpenChapter(save, i)) return;
  const c = CHAPTERS[i];
  // Whoever looked round the town first still hears how it began.
  if (!i && !first && !save.intro && !(save.story[c.id] & 1))
    return startIntro();
  setMap(c.arena);
  crew(new Story(c, rankOf(i), Save.triesOf(save, c)), false);
  script.index = i;
  coach = first ? new Coach(movesOf(save)) : null;
  if (first) return go(c.task);
  converse([...meet(i), ...voices(c.before, c)], () => go(c.task));
}
// The training course, from stage `from` through the exam.
function startLesson(from = 0) {
  setMap("district");
  const course = new Lesson({ modern: input.modern, from, can: movesOf(save) });
  steer(course);
  eyes.at = -1;
  crew(course, true);
  go("");
  sim.drain(handle);
}
// The drill of a move that was just won, and then on with `after`.
function startPrize(id, after) {
  setMap("district");
  const course = new Lesson({ modern: input.modern, prize: id });
  course.after = after;
  steer(course);
  eyes.at = -1;
  crew(course, true);
  go("");
  sim.drain(handle);
}
// How skaters stop, and whether A and D turn: the showings follow it.
function steer(course = script) {
  course.modern = input.modern;
  course.tank = !input.modern && !input.usingPad;
}
function keepStage(i) {
  Save.passStage(save, i);
  Save.store(disk, save);
}
// The training hall. A newcomer goes straight in; anybody with a
// stage behind them is asked where to go on. Two answers at a time, because
// a controller has a button for each of two.
function openCourse() {
  const next = min(Save.stagesDone(save), STAGES.length - 1),
    passed = save.lesson === 1,
    called = (i) => (i === STAGES.length - 1 ? "the Exam" : STAGES[i].name),
    ask = (i, text) =>
      converse(voices([["dez", text]]), null, [
        ["Start " + called(i) + "　 »", () => startLesson(i)],
        i
          ? [
              "An earlier stage",
              () => ask(i - 1, "Stage " + i + ", " + STAGES[i - 1].name + "."),
            ]
          : ["Back to " + called(next), first],
      ]),
    first = () =>
      ask(
        next,
        passed
          ? "You passed. Want a stage again? The holograms do not mind."
          : "You stopped at stage " +
              (next + 1) +
              ", " +
              STAGES[next].name +
              ". Carry on?",
      );
  if (next) first();
  else startLesson(0);
}
// The line under "Ready to roll" when the course is over.
function courseLine() {
  const { won, rounds, time } = script.exam;
  return (
    "Course complete　 /　 Exam " +
    won +
    " of " +
    rounds +
    (won ? "　 /　 " + floor(time) + " sec" : "") +
    (earned && earned.volts ? "　 /　 +" + earned.volts + " volts" : "")
  );
}
// Any key or button brings the report. Not at once: whoever has just won by it
// is still hammering on one.
function hasten(click = 0) {
  if (clock - overAt <= FINALE.skip) return;
  endT = min(endT, 1e-3);
  hammered = click;
  deafTill = click + FINALE.deaf[1] * 1000;
}
// Whoever goes on clicking blows brings the report up and does not click it away:
// its buttons wait until the hand has paused.
$("#menu").addEventListener(
  "click",
  (e) => {
    const now = performance.now();
    if (state !== "result" || now > deafTill) return;
    if (now - hammered > FINALE.deaf[0] * 1000) return;
    hammered = now;
    e.stopPropagation();
    e.preventDefault();
  },
  true,
);
// While the game is paused nothing draws it, and a new size wipes the picture.
addEventListener(
  "resize",
  () => state === "pause" && renderer.render(scene, camera),
);
// A button of the pad went down just now. While the end is shown they do
// nothing else.
function pressed() {
  let any = false;
  for (const q of input.tap)
    if (q.startsWith("pad:")) ((any = true), input.tap.delete(q));
  return any;
}
// The match is over and the dust has settled.
function finished() {
  if (
    script &&
    !practice &&
    !script.war &&
    !script.jam &&
    !script.team &&
    sim.won &&
    !script.closed
  ) {
    script.closed = true;
    const c = script.chapter;
    return converse(voices(c.after, c), () => overlay("result"));
  }
  overlay("result");
}
// What the big button does when a chapter or the lesson is over.
function afterwards() {
  if (practice) return script.after ? script.after() : openTown("dojo");
  if (script.war) return afterWar();
  if (script.team) return openCups(earned?.cup?.call ? "crew" : "cups");
  if (script.jam) return startJam(arena);
  if (script.chapter.street) {
    const { crew, n } = script.chapter.street;
    if (!sim.won) return startStreet(crew, n, true);
    const key = Cross.keyOf(crew, n);
    return Cross.standing(save, key) === "ready" ? askOver(key, home) : home();
  }
  if (!sim.won) return startChapter(script.index);
  if (unseen()) return welcome();
  const next = Save.after(save, script.index),
    on = () => (next < 0 ? openTown() : startChapter(next));
  if (earned.move) return startPrize(earned.move.id, on);
  on();
}
// Somebody who has fought but has not seen the town goes there next.
const unseen = () => !save.town.seen && script?.index === 0;
function drawEnding() {
  const won = sim.won;
  if (script.jam) {
    $("h1").innerHTML = won
      ? "Jam<br><em>won</em>"
      : ["", "", "Second", "Third", "Last"][script.place] +
        "<br><em>place</em>";
    $("#menu > p").textContent =
      "Trick Jam　 /　 Longest chain x" +
      script.best +
      "　 /　 Best line " +
      p.tally.bestLine.toLocaleString("en-US");
    $("#play").textContent = "Once more　　 »";
    return;
  }
  if (script.online) {
    const mates = sim.team.filter((a) => a.side === p.side);
    $("h1").innerHTML = won
      ? "Match<br><em>won</em>"
      : "Match<br><em>lost</em>";
    $("#menu > p").textContent =
      script.size +
      " against " +
      script.size +
      "　 /　 " +
      (script.need > 1
        ? script.score(p.side).join(" : ") + " rounds　 /　 "
        : "") +
      p.kos +
      " KOs　 /　 " +
      mates.reduce((n, a) => n + a.kos, 0) +
      " together";
    return;
  }
  if (script.team) {
    const c = earned?.cup;
    $("h1").innerHTML = c?.champion
      ? "Cup<br><em>won</em>"
      : won
        ? "Match<br><em>won</em>"
        : "Match<br><em>lost</em>";
    $("#menu > p").textContent =
      script.title +
      (script.callout ? "" : " against " + script.foe) +
      "　 /　 " +
      (script.need > 1 ? script.rounds.join(" : ") + "　 /　 " : "") +
      script.kos +
      " KOs" +
      (script.size > 1
        ? "　 /　 " +
          script.sideKos +
          " together　 /　 " +
          script.revives +
          " helped up"
        : "");
    $("#play").textContent = "Cup hall　　 »";
    return;
  }
  if (script.war) {
    const what = {
      take: "Ward",
      keep: "Ward",
      relic: "Relic",
      zero: "Pair Zero",
    }[script.offer.claim?.kind];
    $("h1").innerHTML =
      (what || "Part") + "<br><em>" + (won ? "won" : "lost") + "</em>";
    $("#menu > p").textContent =
      (won ? "Beat " : "Beaten by ") +
      script.offer.rival.name +
      "　 /　 " +
      script.rounds.join(" : ") +
      "　 /　 " +
      floor(sim.time) +
      " sec";
    $("#play").textContent = "Next duel　　 »";
    return;
  }
  $("h1").innerHTML = practice
    ? script.prize
      ? "It is<br><em>yours</em>"
      : "Ready to<br><em>roll</em>"
    : won
      ? script.chapter.street
        ? "Corner<br><em>won</em>"
        : beatenBy(save).length === CREW_LIST.length
          ? "The city<br><em>is yours</em>"
          : "Chapter<br><em>clear</em>"
      : !p.hp
        ? "Knockout"
        : sim.byTurf
          ? "Turf lost"
          : "Too late";
  $("#menu > p").textContent = practice
    ? script.prize
      ? moveOf(script.prize).name +
        "　 /　 " +
        WINNABLE.filter((m) => movesOf(save)[m.id]).length +
        " of " +
        WINNABLE.length +
        " moves won"
      : courseLine()
    : script.chapter.name +
      "　 /　 " +
      floor(sim.time) +
      " sec　 /　 " +
      script.kos +
      " KOs" +
      (!won && script.ease < STORY.ease
        ? "　 /　 You start tougher next time"
        : "");
  $("#play").textContent = practice
    ? script.prize
      ? "Carry on　　 »"
      : "Back to town"
    : !won
      ? "Try again"
      : earned.move
        ? "Try your new move　　 »"
        : unseen()
          ? "Into the town　　 »"
          : !script.chapter.street && Save.after(save, script.index) >= 0
            ? "Next chapter　　 »"
            : "Back to town";
}
const card = new CourseCard($("#coach"), {
  again: showAgain,
  skip: () => skipStep(),
});
addEventListener("resize", () => card.stale());
function scriptText() {
  if (practice) return card.clock;
  if (script.town || script.intro) return script.progress();
  const clocked = script.war || script.jam || script.team || script.clock;
  const t = ceil(script.clock),
    left = floor(t / 60) + ":" + String(t % 60).padStart(2, "0"),
    text = script.progress(sim);
  if (script.goal?.kind === "race") return gateText(text) + "　 /　 " + left;
  return clocked
    ? left + (text ? "　 /　 " + text : "")
    : (text || script.chapter.name) +
        "　 /　 " +
        floor(sim.time / 60) +
        ":" +
        String(floor(sim.time) % 60).padStart(2, "0");
}
// The boss's bar and the training course's card.
function drawScript() {
  const box = card.root,
    lesson = script && practice,
    big = $("#boss");
  if (box.hidden !== !lesson) box.hidden = !lesson;
  const boss =
    script && !practice && !(script.team && script.size > 1)
      ? sim.team.find(
          (a) =>
            a !== p &&
            a.side &&
            a.hp &&
            (script.war || script.team || a.build.foe?.boss),
        )
      : null;
  if (big.hidden !== !boss) big.hidden = !boss;
  if (boss) {
    put("#boss b", boss.who);
    big.querySelector("u").style.transform =
      "scaleX(" + (boss.hp / boss.maxHp).toFixed(3) + ")";
    big.querySelector("s").style.transform =
      "scaleX(" +
      (boss.plateMax ? boss.plate / boss.plateMax : 0).toFixed(3) +
      ")";
  }
  if (lesson) card.draw(script, input.held, input.modern);
  if (touch.on)
    touch.teach(
      (lesson && script.step.slide) || null,
      lesson && script.held,
      lesson && script.taps,
    );
}

// ---------------------------------------------------------------- friends
let room = null,
  nick = "Skater",
  ticker = null;
try {
  nick = cleanName(localStorage.getItem("wallride-riot-name"));
} catch {}
const lobby = new Lobby($("#lobby"), {
  names,
  colors,
  faces: [kiri, bo, juno, vale],
  supported: rtc.supported(),
  room: () => room,
  get name() {
    return nick;
  },
  set name(n) {
    nick = cleanName(n);
    try {
      localStorage.setItem("wallride-riot-name", nick);
    } catch {}
  },
  open() {
    room = new Host(sim, save, nick, {
      lobby: redraw,
      start: startOnline,
      event: handle,
      left: (who, why) =>
        say(who + (why || " left") + ". A bot takes over", why ? 3 : 1.6),
    });
    room.seat = me;
    room.settings.map = arena;
  },
  // Calls `came` with the friend's name once they are in the room.
  invite: (came, fail) =>
    rtc.invite((link) => {
      const q = room.add(link),
        hear = link.onmessage;
      q.refused = fail;
      link.onmessage = (m) => {
        hear(m);
        if (q.seat < 0) return;
        link.onmessage = hear;
        came(q.name);
      };
    }, fail),
  join: (code, fail) => rtc.join(code, enter, fail),
  start: () => room.start(),
  leave,
  quick: (size) => quick(null, size),
  get rating() {
    return save.rated;
  },
  ask: () => online.ask(),
  stop() {
    tries++;
    keepPass(null);
  },
});
// Other people in town, if there is a server behind this page.
const crowd = new Crowd({
  colors,
  me: () => p,
  wanted: () => !!script?.places && !room && company.value === "1",
  note: (text) => say(text, 1.6),
  async connect() {
    if (!(await online.ask())) return null;
    await modelsReady;
    return online.connect(null, 0, { t: "town", ...this.card() });
  },
  // What the others are told of this player.
  card: () => ({
    name: nick,
    body: p.id,
    look: Save.lookFor(save, p.id),
    level: save.avatars[p.id].level,
    rating: save.rated.at,
  }),
  // Both have said yes: to the arena that the server has made for them.
  meet(id, size) {
    openLobby();
    search(() => online.connect(null, size, { t: "meet", room: id }));
  },
});
async function search(connect) {
  const mine = ++tries;
  lobby.search("On the way to the arena");
  try {
    const link = await connect();
    if (mine !== tries) return link.close();
    enter(link, "", true);
  } catch (e) {
    if (mine === tries) lobby.stuck(e.message);
  }
}
// The seat in a quick match, kept on the device: after a closed app or a new
// page one can still come back to it.
let pass = null,
  tries = 0; // a newer search ends the one before
function keepPass(o) {
  pass = o;
  try {
    if (o) localStorage.setItem("wallride-riot-seat", JSON.stringify(o));
    else localStorage.removeItem("wallride-riot-seat");
  } catch {}
}
// To the server and into a room. With `back` into the seat one had, again and
// again while the server keeps it.
async function quick(back = null, size = 0) {
  const mine = ++tries,
    until = performance.now() + NET.away * 1000;
  lobby.search(back ? "Getting you back into the match" : "Finding a match");
  for (let wait = 500; ; wait = min(wait * 2, 4000)) {
    try {
      const link = await online.connect(back, size);
      if (mine !== tries) return link.close();
      return enter(link, back?.key || "", true);
    } catch (e) {
      if (mine !== tries) return;
      if (e.final || !back || performance.now() > until) {
        if (e.final && back) walkedOut();
        keepPass(null);
        return lobby.stuck(e.message);
      }
    }
    await new Promise((go) => setTimeout(go, wait));
    if (mine !== tries) return;
  }
}
// A match that one was thrown out of, by a new page or a closed app.
async function kept() {
  let old = null;
  try {
    old = JSON.parse(localStorage.getItem("wallride-riot-seat"));
  } catch {}
  if (!old?.key) return;
  const o = await online.ask(old);
  if (!o) return; // no word: it may still be there next time
  if (!o.seat) return (walkedOut(), keepPass(null));
  if (room || state === "lobby") return;
  // Not in the middle of something else.
  if (state !== "title" && !script?.town) return;
  openLobby();
  lobby.offer(() => quick(old));
}
// What the last match did to the rating, for the report.
let ranked = null;
// A rated match that somebody does not come back to counts as lost.
function walkedOut() {
  if (save.rated.owed) settleRating(save.rated, save.rated.owed, false);
  Save.store(disk, save);
}
function enter(link, key = "", server = false) {
  room = new Guest(
    sim,
    save,
    nick,
    {
      lobby: redraw,
      start: startOnline,
      event: handle,
      pass: (m) => keepPass({ room: m.room, key: m.key }),
      count: (n) => lobby.count(n),
      stake(m) {
        save.rated.owed = max(-RATING.fresh, min(0, +m.n || 0));
        Save.store(disk, save);
      },
      rated(m) {
        ranked = { by: settleRating(save.rated, +m.n || 0, !!m.won) };
        ranked.at = save.rated.at;
        Save.store(disk, save);
        if (state === "result") drawReport();
      },
      left: (who, back) =>
        say(who + (back ? " is back" : " dropped out. A bot takes over"), 1.6),
      closed(why, lost) {
        room = null;
        if (lost && pass) {
          overlay("lobby");
          return quick(pass);
        }
        keepPass(null);
        if (script?.town || state === "hub") return;
        overlay("lobby");
        lobby.open();
        lobby.say(why);
      },
    },
    link,
    me,
    key,
  );
  lobby.entered(server);
}
function redraw() {
  if (state === "lobby") lobby.draw();
}
function openLobby() {
  if (script) endScript(); // the match to come is not the town's
  overlay("lobby");
  lobby.open();
  if (room?.lobby?.quick) room.ask("ready");
}
function leave() {
  if (room?.playing && room.lobby?.quick) walkedOut();
  if (room) room.close();
  room = null;
  tries++;
  keepPass(null);
  sim.remote = false;
  openTown("arcade");
}
// Both the host and the guests build the match from the host's plan.
function startOnline(plan, you, live = false) {
  lobby.left = null; // the count that led here is over
  setMap(plan.map);
  ranked = null;
  const ids = castOf(
      plan.team.map((t) => t.id),
      you,
    ),
    team = plan.team.map((t, i) => {
      const id = ids[i],
        a = id < 4 ? roster[id] : sit(extras[id - 4], t.id);
      a.build = t.build;
      a.who = t.bot ? "" : cleanName(t.name);
      dress(id, t.look);
      return a;
    });
  p = team[you];
  script = scriptOf(plan);
  begin(team, false, script);
  sim.player = p;
  team.forEach((a, i) => (a.bot = plan.team[i].bot));
  go(
    live
      ? "Back in!"
      : script
        ? script.size + " against " + script.size
        : "Go!",
  );
}
// Browsers stop drawing hidden tabs. A worker keeps an online match running,
// so a host who looks away does not freeze everyone.
document.addEventListener("visibilitychange", () => {
  // No music from a page that nobody sees.
  sound.hush(document.hidden);
  if (!ticker && document.hidden && room) {
    ticker = new Worker(
      URL.createObjectURL(
        new Blob(["setInterval(()=>postMessage(0),16)"], {
          type: "text/javascript",
        }),
      ),
    );
    ticker.onmessage = () => {
      const now = performance.now(),
        dt = min((now - last) / 1000, 0.25);
      last = now;
      if (!room || (state !== "play" && state !== "pause")) return;
      pump(dt);
      // Nobody has seen these: they are not made up for all at once later.
      blows.length = clashes.length = downs.length = 0;
      if (endT > 0 && (endT -= dt) <= 0) overlay("result");
    };
  } else if (ticker && !document.hidden) {
    ticker.terminate();
    ticker = null;
  }
});
setFeel();
setBinds();
openTown(null, true);
overlay("title");
Promise.all([modelsReady, cityReady]).then(() =>
  $("#menu").classList.add("live"),
);
renderer.compile(scene, camera); // avoids a hitch on the first hit
requestAnimationFrame(loop);
// Test builds (build.cjs --debug) expose the live match.
if (typeof DEBUG !== "undefined" && DEBUG) {
  const others = +new URLSearchParams(location.search).get("others");
  if (others > 0)
    Promise.all([modelsReady, cityReady, itemsReady]).then(() => {
      overlay("play");
      bench = new Bench(min(others, 60), colors, renderer);
      renderer.compile(scene, camera);
    });
  window.riot = {
    get bench() {
      return bench;
    },
    crowd,
    modelsReady: Promise.all([modelsReady, cityReady, itemsReady]),
    anims,
    bodies,
    plain: PLAIN,
    sights,
    holos,
    loot,
    fx,
    itemFx,
    sim,
    music,
    input,
    chase,
    roster,
    renderer,
    scene,
    camera,
    veil,
    start,
    overlay,
    save,
    openHub,
    openStory,
    openLobby,
    limit: LIMIT,
    openTown,
    openWars,
    openCups,
    cupPage,
    startTeam,
    startStreet,
    knock,
    everyone,
    startChapter,
    startLesson,
    openCourse,
    card,
    talk,
    get script() {
      return script;
    },
    get room() {
      return room;
    },
    setOff,
    radar,
    setSkater,
    // An open match starts on the last arena chosen, so this sets that too.
    setMap: (id) => (setArena(id), setMap(id)),
    nextRing: () => ringAt(sim.rush, p.ring),
    get player() {
      return p;
    },
    get state() {
      return state;
    },
  };
}
