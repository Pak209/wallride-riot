// The skin of the packed skaters. A pack with weights that slipped passes every
// other test and looks torn in play, so this bends each of them as far as the
// moves do and further. `node tools/skin-lab.cjs OUT 0,1,2,3 rom` measures the
// same in every pose, and shows it.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { RetargetAnimator } from "../src/animation/retarget.js";
import { bend } from "../src/characters/skin.js";
import { Sim } from "../src/core/sim.js";
import { SWAYS, Skin, flick, strike } from "../tools/rom.js";
import { NAMES, load, skater } from "./rigs.js";

const POSES = [
  "bendTwistL",
  "twist70R",
  "headTurn",
  "headUp",
  "armsUpFront",
  "guard145",
  "tricep145",
  "wristIn",
  "rollUp",
  "frog",
  "thigh120",
  "knees140",
  "toesDown",
  "crouch",
  "tuck",
  "kickSide",
  "smash",
];
// The most skin, in cm2 over all of these, that may be pulled to 2.6 times its
// length, squeezed to a third, or lit as if it faced elsewhere: a fifth more
// than when they were packed.
const LIMITS = {
  kiri: { torn: 1370, flat: 3010, shade: 8600 },
  bo: { torn: 1970, flat: 2990, shade: 8600 },
  juno: { torn: 830, flat: 2310, shade: 6400 },
  vale: { torn: 2870, flat: 4640, shade: 12100 },
};
// Triangles, with the walls where a ponytail was cut from the head and a jacket
// from the shirt.
const COUNT = { kiri: 50524, bo: 50740, juno: 50684, vale: 50670 };
const sim = new Sim(() => 0.5);
sim.start(
  [0, 1, 2, 3].map((id) => ({ id })),
  true,
);
for (const [id, name] of NAMES.entries())
  test(`${name}: skin holds in the whole range of motion`, async () => {
    const model = await load(name);
    let mesh;
    model.traverse((o) => o.isSkinnedMesh && (mesh = o));
    const g = mesh.geometry,
      W = g.attributes.skinWeight,
      { position, skinCenter } = g.attributes,
      names = mesh.skeleton.bones.map((b) => b.name);
    assert.equal(g.index.count / 3, COUNT[name], "triangles");
    for (const n of ["ArmTwist", "ForeArmTwist", "UpLegTwist", "Shoulder"])
      for (const s of ["Left", "Right"])
        assert.ok(names.includes(s + n), `no ${s + n}`);
    // At rest every point is where it was modelled, whatever holds it.
    const at = new T.Vector3(),
      was = new T.Vector3();
    model.updateMatrixWorld(true);
    mesh.skeleton.update();
    for (let i = 0; i < position.count; i++) {
      const sum = [0, 1, 2, 3].reduce((s, k) => s + W.getComponent(i, k), 0);
      assert.ok(Math.abs(sum - 1) < 0.01, `weights of ${i} add up to ${sum}`);
      was.fromBufferAttribute(position, i).applyMatrix4(mesh.bindMatrix);
      const off = mesh.getVertexPosition(i, at).distanceTo(was);
      assert.ok(off < 1e-4, `point ${i} is ${off} m off at rest`);
      const c = at.fromBufferAttribute(skinCenter, i).distanceTo(was);
      assert.ok(c < 0.45, `point ${i} turns about a place ${c} m away`);
    }
    const a = Object.assign(sim.team[id], skater(id, 0xffffff)),
      anim = new RetargetAnimator(a, model, 2),
      skin = new Skin(anim, name),
      { jumps, crossed } = skin.stray(),
      sum = { torn: 0, flat: 0, shade: 0 },
      lit = skin.lit();
    // And it is lit as it was modelled.
    for (const [n, i] of skin.from.entries()) {
      was.fromBufferAttribute(g.attributes.normal, i).normalize();
      const off = at.fromArray(lit, n * 3).angleTo(was);
      assert.ok(off < 0.01, `point ${i} is lit ${off} rad off at rest`);
    }
    assert.ok(jumps < 100, `${jumps} neighbours follow different bones`);
    assert.ok(crossed < 1, `${crossed} cm2 follow the other side's bones`);
    for (const pose of POSES) {
      strike(anim, pose);
      const r = skin.survey();
      for (const k in sum) sum[k] += r[k];
      assert.ok(
        r.thin > 0.5,
        `${pose}: ${r.thinAt} keeps ${r.thin} of its area`,
      );
      for (const [k, [, worst]] of Object.entries(r.bent))
        assert.ok(worst < 2, `${pose}: ${k} bends by ${worst} mm`);
    }
    for (const k in sum)
      assert.ok(sum[k] < LIMITS[name][k], `${sum[k]} cm2 of skin ${k}`);
    // Where the driver stands level, so do the wheels, one behind the other.
    strike(anim, "squat");
    const P = skin.points();
    for (const [part, list] of skin.stiff.filter(([k]) => /skate/.test(k))) {
      const at = list.map((i) => P.subarray(i * 3, i * 3 + 3)),
        low = Math.min(...at.map((p) => p[1])),
        base = at.filter((p) => p[1] < low + 0.03).sort((a, b) => a[2] - b[2]),
        fifth = (base.at(-1)[2] - base[0][2]) / 5,
        back = base.filter((p) => p[2] < base[0][2] + fifth),
        front = base.filter((p) => p[2] > base.at(-1)[2] - fifth),
        bottom = (l) => Math.min(...l.map((p) => p[1])),
        middle = (l) => l.reduce((s, p) => s + p[0], 0) / l.length,
        tilt = Math.abs(bottom(front) - bottom(back)),
        aside = Math.abs(middle(front) - middle(back));
      assert.ok(tilt < 0.001, `${part}: one end is ${tilt} m up`);
      assert.ok(aside < 0.005, `${part}: one end is ${aside} m to the side`);
    }
  });
// What hangs loose on each of them, in how many links; the most skin in cm2 that
// may be pulled to 2.6 times its length by all SWAYS together; and by how many mm
// any edge may be drawn out in one of them. Hair that has grown to the head shows
// in the last one first: bands across the nape, 216 mm long. A fifth more than
// when they were packed. A jacket hangs on five links, and SWAYS turn each as far
// as it goes without the next one, which pulls at the cloth between the two. They
// hardly ever do that in play: in all scenes of the motion lab an edge is 10 cm
// longer in no more than three of a thousand pictures.
const JACKET = { LeftFlap: 1, RightFlap: 1, LeftSide: 1, RightSide: 1, Hem: 1 },
  LOOSE = {
    kiri: [{ Tail: 3, Scarf: 1 }, 65, 50],
    bo: [JACKET, 366, 170],
    juno: [{ Bob: 1, Wing: 1, Lock: 1 }, 166, 100],
    vale: [{ ...JACKET, Strap: 2 }, 227, 116],
  };
for (const [id, name] of NAMES.entries())
  test(`${name}: hair and cloth hang from the body without a gap`, async () => {
    const a = Object.assign(sim.team[id], skater(id, 0xffffff)),
      anim = new RetargetAnimator(a, await load(name), 2),
      skin = new Skin(anim, name),
      [strands, most, long] = LOOSE[name],
      { mesh, weld, from, share, bone, names } = skin,
      at = new T.Vector3(),
      own = new T.Vector3();
    assert.deepEqual(
      Object.fromEntries(
        anim.strands.list.map((s) => [
          s.bones[0].userData.sway,
          s.bones.length,
        ]),
      ),
      strands,
    );
    // The end of every strand belongs to it alone, or it would not swing free.
    for (const { bones } of anim.strands.list) {
      const k = names.indexOf(bones.at(-1).name);
      let whole = 0;
      for (let i = 0; i < share.length; i++)
        if (bone[i] === k && share[i] > 0.95) whole++;
      assert.ok(whole > 20, `${names[k]} holds only ${whole} points alone`);
    }
    flick(anim, "");
    const rest = skin.points().slice();
    let torn = 0;
    for (const pose in SWAYS) {
      flick(anim, pose);
      torn += skin.survey().torn;
      const out = skin
        .lengths(skin.points())
        .reduce((m, l, i) => Math.max(m, l - skin.long[i]), 0);
      assert.ok(out * 1000 < long, `${pose}: skin drawn out by ${out} m`);
      // The two sides of a seam in the texture stay together.
      mesh.skeleton.update();
      for (const [i, n] of weld.entries())
        if (from[n] !== i) {
          mesh.getVertexPosition(i, at);
          const gap = at.distanceTo(mesh.getVertexPosition(from[n], own));
          assert.ok(
            gap < 1e-5,
            `${pose}: ${gap} m between two sides of a seam`,
          );
        }
    }
    assert.ok(torn < most, `${torn} cm2 of skin torn`);
    flick(anim, "");
    const now = skin.points(),
      off = Math.max(...rest.map((v, i) => Math.abs(v - now[i])));
    assert.ok(off < 1e-6, `it comes back ${off} m off`);
  });
test("the shaders still have the places that the skin takes", () => {
  for (const lib of ["toon", "depth"]) {
    const own = T.ShaderLib[lib].vertexShader,
      bent = bend(own);
    assert.equal(own.split("#include <skin").length, 5, lib);
    assert.ok(!bent.includes("#include <skin"), lib);
    assert.ok(bent.indexOf("skinCenter;") < bent.indexOf("- skinCenter"), lib);
  }
  // models.js corrects the light behind this one.
  const own = T.ShaderLib.toon.fragmentShader;
  assert.ok(own.includes("#include <normal_fragment_begin>"));
});
