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
  } else if (kind === "BOOMERANG") {
    for (const s of [-1, 1]) {
      shape(g, 0x00dafa, s * 0.26, 0.24, 0, 0.17, 0.81, 0.1).rotation.z =
        -s * 0.82;
      shape(g, cream, s * 0.46, 0.43, 0, 0.18, 0.12, 0.11).rotation.z =
        -s * 0.82;
    }
  } else if (kind === "KNUCKLES") {
    shape(g, ink, 0, 0, 0, 0.16, 0.12, 0.3);
    shape(g, 0xffd23a, 0, 0.12, 0, 0.2, 0.14, 0.36);
    for (let i = -1; i < 3; i++)
      shape(g, 0x35e6ff, 0, 0.22, i * 0.09 - 0.045, 0.1, 0.09, 0.06);
  } else if (kind === "STICK") {
    shape(g, ink, 0, -0.12, 0, 0.06, 0.42, 0.06);
    shape(g, 0xb7ff3c, 0, 0.7, 0, 0.05, 1.3, 0.05);
    shape(g, cream, 0, 0.5, 0, 0.065, 0.1, 0.065);
    shape(g, ink, 0, 1.36, 0.17, 0.05, 0.13, 0.46).rotation.x = -0.25;
    shape(g, 0xff2470, 0, 1.4, 0.3, 0.06, 0.13, 0.12).rotation.x = -0.25;
  } else if (kind === "SLINGSHOT") {
    shape(g, 0x8b4a26, 0, 0.02, 0, 0.09, 0.42, 0.09);
    shape(g, ink, 0, -0.06, 0, 0.1, 0.2, 0.1);
    for (const s of [-1, 1]) {
      shape(g, 0x8b4a26, s * 0.11, 0.34, 0, 0.08, 0.34, 0.08).rotation.z =
        -s * 0.5;
      shape(g, 0xff4920, s * 0.12, 0.47, -0.13, 0.03, 0.03, 0.32).rotation.y =
        s * 0.7;
    }
    shape(g, ink, 0, 0.47, -0.26, 0.12, 0.08, 0.05);
  } else if (kind === "MEDKIT") {
    shape(g, cream, 0, 0.3, 0, 0.62, 0.46, 0.26);
    shape(g, ink, 0, 0.58, 0, 0.24, 0.1, 0.08);
    for (const z of [-0.135, 0.135]) {
      shape(g, 0x2fd07a, 0, 0.3, z, 0.3, 0.1, 0.02);
      shape(g, 0x2fd07a, 0, 0.3, z, 0.1, 0.3, 0.02);
    }
  } else if (kind === "ENERGY") {
    const can = (c, y, r, h) =>
      shape(g, c, 0, y, 0, r, h, r, new T.CylinderGeometry(1, 1, 1, 14));
    can(0x3a5bff, 0.32, 0.2, 0.52);
    can(gold, 0.32, 0.205, 0.16);
    can(cream, 0.6, 0.17, 0.05);
    can(cream, 0.04, 0.17, 0.05);
  } else if (kind === "TURBO") {
    const wheel = new T.CylinderGeometry(1, 1, 1, 16);
    for (const x of [-0.17, 0.17]) {
      shape(g, 0xff5a1f, x, 0.32, 0, 0.27, 0.14, 0.27, wheel).rotation.z =
        pi / 2;
      shape(g, cream, x, 0.32, 0, 0.13, 0.17, 0.13, wheel).rotation.z = pi / 2;
    }
  } else if (kind === "SHIELD") {
    shape(g, 0x35c9ff, 0, 0.42, 0, 0.56, 0.36, 0.14);
    const tip = shape(g, 0x35c9ff, 0, 0.2, 0, 0.4, 0.4, 0.14);
    tip.rotation.z = pi / 4;
    shape(g, cream, 0, 0.36, 0.05, 0.12, 0.44, 0.1);
    shape(g, cream, 0, 0.36, -0.05, 0.12, 0.44, 0.1);
  } else if (kind === "RAGE") {
    const roll = new T.TorusGeometry(0.22, 0.11, 8, 18);
    shape(g, 0xff2470, 0, 0.34, 0, 1, 1, 1.5, roll);
    shape(g, cream, 0.26, 0.12, 0, 0.3, 0.05, 0.3).rotation.z = -0.5;
  }
  return g;
}
// Dusk light: cool from the sky, warm from the horizon. The city itself is in
// src/effects/city.js.
scene.add(new T.HemisphereLight(0xe6dcff, 0xff9f86, 2));
add(scene, new T.DirectionalLight(0xffd9a8, 2.1), 8, 12, -6);
