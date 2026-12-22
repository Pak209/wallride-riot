import * as T from "three";
export const scene = new T.Scene(),
  pi = Math.PI,
  ink = 0x19182c,
  cream = 0xffefcc,
  gold = 0xffbb19;
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(0.5, 14, 10),
  mats = new Map();
export function add(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
export function shape(parent, c, x, y, z, w, h, d, g = cube) {
  if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c }));
  const m = add(parent, new T.Mesh(g, mats.get(c)), x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export const group = (parent, x, y, z) => add(parent, new T.Group(), x, y, z);
const oval = (...a) => shape(...a, ball);
export function hoop(parent, color, r, width) {
  let m = add(
    parent,
    new T.Mesh(
      new T.RingGeometry(r - width, r, 96),
      new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
    ),
    0,
    0.03,
  );
  m.rotation.x = -pi / 2;
  return m;
}
export function skater(id, c) {
  const root = group(scene),
    hips = group(root, 0, 0.96),
    chest = group(hips),
    head = group(chest, 0, 0.77);
  const skin = [0xb96c48, 0x683929, 0xcf8962, 0xe2a682][id],
    hair = [0x712f22, ink, 0x182045, 0xdedced][id];
  root.scale.set(id === 1 ? 1.28 : 1, [1, 1.09, 0.98, 1.06][id], 1);
  oval(hips, ink, 0, 0, 0, 0.46, 0.29, 0.34);
  oval(chest, ink, 0, 0.26, 0, 0.4, 0.65, 0.31);
  oval(chest, c, 0, 0.36, 0, 0.55, 0.52, 0.39);
  oval(chest, id === 0 ? cream : ink, 0, 0.59, 0, 0.39, 0.17, 0.37);
  oval(head, skin, 0, 0, 0.025, 0.32, 0.4, 0.32);
  oval(head, hair, 0, 0.07, -0.04, 0.36, 0.36, 0.37);
  oval(head, ink, 0, 0.015, 0.15, 0.31, 0.097, 0.1);
  oval(head, c, 0, 0.03, 0.19, 0.21, 0.026, 0.025);
  if (id === 0) {
    oval(head, hair, 0, 0.19, -0.23, 0.23, 0.23, 0.27);
    oval(head, hair, 0, 0.1, -0.43, 0.19, 0.5, 0.18).rotation.x = 0.9;
    oval(chest, cream, 0.12, 0.58, -0.36, 0.13, 0.07, 0.61).rotation.x = 0.25;
  }
  if (id === 2) oval(head, hair, 0, -0.05, -0.115, 0.39, 0.37, 0.26);
  if (id === 3)
    for (let j = -2; j <= 2; j++)
      shape(
        head,
        hair,
        j * 0.058,
        0.21,
        0,
        0.085,
        0.26,
        0.085,
        new T.ConeGeometry(1, 1, 6),
      ).rotation.x = -0.58;
  for (let i = -1; i < 2; i++)
    shape(chest, ink, i * 0.075, 0.39, -0.19, 0.04, 0.17, 0.025).rotation.z =
      -0.32;
  const limbs = [-1, 1].map((s) => {
    const arm = group(chest, s * 0.28, 0.48),
      elbow = group(arm, 0, -0.325),
      hand = group(elbow, 0, -0.31);
    oval(arm, id === 3 ? cream : c, 0, -0.14, 0, 0.215, 0.47, 0.218);
    oval(elbow, id === 1 ? skin : c, 0, -0.13, 0, 0.165, 0.39, 0.16);
    oval(hand, ink, 0, 0, 0, 0.158, 0.2, 0.165);
    const leg = group(hips, s * 0.132, 0),
      knee = group(leg, 0, -0.43),
      foot = group(knee, 0, -0.4);
    oval(leg, id === 0 ? skin : ink, 0, -0.24, 0, 0.214, 0.52, 0.226);
    oval(leg, id === 3 ? c : ink, 0, -0.116, 0, 0.254, 0.4, 0.26);
    oval(knee, ink, 0, -0.15, 0, 0.19, 0.47, 0.22);
    oval(knee, c, 0, 0, 0.09, 0.2, 0.21, 0.13);
    oval(foot, ink, 0, 0.048, 0.053, 0.21, 0.27, 0.415);
    shape(foot, c, 0, -0.014, 0.06, 0.19, 0.078, 0.42);
    for (let j = 0; j < 4; j++)
      shape(
        foot,
        cream,
        0,
        -0.09,
        j * 0.107 - 0.11,
        0.057,
        0.105,
        0.057,
        new T.CylinderGeometry(1, 1, 1, 10),
      ).rotation.z = pi / 2;
    return { arm, elbow, hand, leg, knee, foot, s };
  });
  const pad = add(
    scene,
    new T.Mesh(
      new T.CircleGeometry(0.55, 28),
      new T.MeshBasicMaterial({ color: ink, transparent: true, opacity: 0.28 }),
    ),
  );
  pad.rotation.x = -pi / 2;
  return { root, hips, chest, head, limbs, pad, id, c };
}
export function pose(a) {
  const { root, hips, chest, head, id } = a;
  const stride =
    a.grind || a.wall ? 0 : Math.sin(a.phase) * Math.min(a.speed / 12, 1);
  const air = Math.min(1, a.y * 1.6) * Number(!a.grind && !a.wall && !!a.vy);
  const hit = Math.sin((pi * a.swing) / 0.3),
    wind = Math.max(0, a.heavy * 3),
    bend = 0.38 + a.guard * 0.25 + air * 0.29 + a.land * 0.9;
  const spin = (a.spin / 0.48) * 2 * pi;
  root.position.set(a.x, a.y, a.z);
  root.rotation.set(
    0,
    a.yaw + spin,
    a.wall ? a.bank : -a.turn * 0.2 - a.dodge * 1.2,
    "YXZ",
  );
  a.pad.position.set(a.x, 0.02, a.z);
  chest.rotation.set(
    [0.53, 0.31, 0.38, 0.45][id] * Math.min(1, a.speed / 10) +
      bend * 0.32 -
      a.stun,
    0.24 * stride + wind - hit * 0.8,
    -a.turn * 0.24,
  );
  head.rotation.x = -chest.rotation.x * 0.77;
  let low = 0;
  for (const { s, leg, knee, foot, arm, elbow } of a.limbs) {
    const step = s * stride,
      kick = id === 3 && s < 0 ? hit : 0;
    leg.rotation.x =
      -bend + step * 0.52 - kick * 1.06 - air * (s > 0 ? 0.6 : 0.17);
    leg.rotation.z = s * ([0.18, 0.35, 0.12, 0.23][id] + 0.14 * step);
    knee.rotation.x = (2 * bend + Math.max(0, step) * 0.34) * (1 - kick);
    foot.rotation.x = -leg.rotation.x - knee.rotation.x;
    foot.rotation.z = -leg.rotation.z;
    low = Math.max(
      low,
      0.146 +
        (0.43 * Math.cos(leg.rotation.x) +
          0.4 * Math.cos(leg.rotation.x + knee.rotation.x)) *
          Math.cos(leg.rotation.z),
    );
    const punch = id === 1 || s === (a.combo % 2 ? 1 : -1) ? hit : 0;
    arm.rotation.set(
      0.32 + step * 0.79 - punch * 1.83 + wind,
      0,
      s * (a.spin || a.wall || a.grind ? 1.42 : 0.29 + air * 0.47),
    );
    elbow.rotation.x = a.guard || a.parry ? -2.18 : -0.87 + punch * 0.77;
    if (a.sweep && s < 0) {
      arm.rotation.set(-1.47, 1.35 - a.sweep * 9, 0, "YXZ");
      elbow.rotation.x = -0.12;
    }
  }
  hips.position.y = low;
}
export function weapon(kind) {
  const g = new T.Group();
  if (kind === "BAT") {
    shape(g, ink, 0, 0.08, 0, 0.09, 0.43, 0.09);
    shape(
      g,
      0xff4920,
      0,
      0.73,
      0,
      1,
      1,
      1,
      new T.CylinderGeometry(0.115, 0.05, 0.91, 12),
    );
    for (const y of [0.95, 1.06])
      shape(
        g,
        gold,
        0,
        y,
        0,
        1,
        1,
        1,
        new T.CylinderGeometry(0.115, 0.115, 0.055),
      );
  } else
    for (const s of [-1, 1]) {
      shape(g, 0x00dafa, s * 0.26, 0.24, 0, 0.17, 0.81, 0.1).rotation.z =
        -s * 0.82;
      shape(g, cream, s * 0.46, 0.43, 0, 0.18, 0.12, 0.11).rotation.z =
        -s * 0.82;
    }
  return g;
}
scene.background = new T.Color(0x78cfff);
scene.fog = new T.Fog(0xffdec4, 34, 100);
scene.add(new T.HemisphereLight(0xfffaff, 0xffcfbf, 1.85));
add(scene, new T.DirectionalLight(0xfff1d2, 2), 8, 12, 6);
shape(scene, 0xe3af83, 0, -0.11, 0, 73, 0.22, 73);
for (const r of [8, 8.5, 24, 24.2]) hoop(scene, cream, r, 0.095);
shape(scene, 0xcc3728, 0, 0.01, 0, 7, 0.018, 7).rotation.y = 0.785;
for (let s of [-1, 1]) {
  shape(scene, ink, s * 10, 0.74, 0, 0.18, 0.18, 20);
  shape(scene, gold, s * 10, 0.84, 0, 0.19, 0.04, 20);
  for (let z = -9; z <= 9; z += 3)
    shape(scene, ink, s * 10, 0.38, z, 0.1, 0.75, 0.1);
  for (let d of [-1, 1])
    shape(
      scene,
      d > 0 ? 0xe84222 : ink,
      s * 20,
      0.9,
      d * 2.5,
      6,
      0.2,
      5.38,
    ).rotation.x = d * Math.atan(0.4);
}
const canvas = document.createElement("canvas");
canvas.width = 1024;
canvas.height = 256;
const ctx = canvas.getContext("2d");
ctx.fillStyle = "#c5331b";
ctx.fillRect(0, 0, 1024, 256);
ctx.fillStyle = "#ffedbb";
ctx.font = "italic 900 105px sans-serif";
ctx.fillText("WALLRIDE  ///", 55, 168);
const wall = new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas) });
for (let i = 0; i < 4; i++) {
  const side = group(scene);
  side.rotation.y = (pi * i) / 2;
  for (let j = -27; j <= 27; j += 18)
    add(side, new T.Mesh(new T.PlaneGeometry(18, 4), wall), j, 2, -36);
  for (let j = -36; j <= 36; j += 6) shape(side, ink, j, 3, -36, 0.11, 6, 0.12);
  for (let j = 4; j <= 6; j++) shape(side, ink, 0, j, -36, 72, 0.09, 0.09);
  for (let j = -6; j <= 6; j++) {
    const h = 9 + (((j + 8) * 17 + i * 5) % 14);
    const facade = document.createElement("canvas");
    facade.width = 256;
    facade.height = 512;
    const c = facade.getContext("2d");
    c.fillStyle = ["#bb5435", "#ffc777", "#7a595d", "#e58151"][(j + 6 + i) % 4];
    c.fillRect(0, 0, 256, 512);
    for (let y = 20; y < 490; y += 64)
      for (let x = 12; x < 247; x += 49) {
        c.fillStyle = "#292742";
        c.fillRect(x, y, 31, 45);
        c.fillStyle = "#ffa655";
        c.fillRect(x, y, 31, 7);
        c.fillStyle = "#f2c194";
        c.fillRect(x - 3, y + 44, 37, 4);
      }
    const map = new T.CanvasTexture(facade);
    map.colorSpace = T.SRGBColorSpace;
    const b = add(
      side,
      new T.Mesh(cube, new T.MeshBasicMaterial({ map })),
      j * 10,
      h / 2,
      -52,
    );
    b.scale.set(9.8, h, 9);
    shape(side, ink, j * 10, h, -52, 10, 0.4, 9.5);
  }
}
