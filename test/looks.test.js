// Colours and things to wear: the shop, the save, the wire, and whether all of it
// fits the skaters.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NAMES, load } from "./rigs.js";
import * as S from "../src/progress/save.js";
import { COSMETICS, DYES, FREE, KINDS } from "../src/progress/catalog.js";
import { Sim } from "../src/core/sim.js";
import { Guest, pair, PROTOCOL } from "../src/net/room.js";
import { foeLook } from "../src/story/foes.js";
const { GEAR, build, lidOf } = await import("../src/characters/gear.js"),
  { fits, lightOf } = await import("../src/characters/fit.js");
const { refit } = await import("../src/characters/kicks.js");
const read = (f) => readFileSync(new URL("../" + f, import.meta.url)),
  NEW = [...DYES, "head", "face", "back"];

test("everything to wear has a shape, a price and a picture", () => {
  assert.deepEqual(Object.keys(GEAR), ["head", "face", "back", "mod"]);
  for (const kind in GEAR) {
    const ids = Object.keys(COSMETICS[kind]);
    assert.equal(ids[0], "none");
    assert.ok(ids.length >= 6, "five of each and nothing");
    assert.deepEqual(
      ids.filter((k) => k !== "none" && k !== "stripe").sort(),
      Object.keys(GEAR[kind]).sort(),
      kind + ": the stripe is paint, all others are built",
    );
    for (const id of ids.slice(1)) {
      if (kind === "mod") {
        assert.ok(COSMETICS.mod[id].won, id + " has an owner");
        assert.ok(!S.buyCosmetic({ ...S.newSave(), volts: 9999 }, kind, id));
      } else assert.ok(COSMETICS[kind][id].price > 0, id);
      assert.ok(read(`items/gear/${kind}-${id}.webp`).length > 500, id);
    }
  }
  for (const kind of DYES) {
    assert.ok(Object.keys(COSMETICS[kind]).length >= 9, kind);
    for (const [id, q] of Object.entries(COSMETICS[kind]))
      assert.ok(
        id === "own"
          ? q.color === null
          : q.color >= 0 && (q.price > 0 || !!q.won),
      );
  }
  for (const kind of NEW) assert.ok(KINDS[kind] && FREE[kind], kind);
});
test("a save from before loads as it was and wears nothing new", () => {
  const s = S.newSave();
  s.volts = 777;
  s.cosmetics.push("finish:gold");
  s.avatars[2].finish = "gold";
  const old = JSON.parse(JSON.stringify(s));
  old.cosmetics = old.cosmetics.filter((k) => !NEW.includes(k.split(":")[0]));
  for (const a of old.avatars) for (const k of NEW) delete a[k];
  const now = S.clean(old);
  assert.equal(now.volts, 777);
  assert.equal(now.avatars[2].finish, "gold");
  for (const a of now.avatars)
    for (const k of NEW) assert.equal(a[k], FREE[k], k);
  for (const k of NEW) assert.ok(now.cosmetics.includes(k + ":" + FREE[k]), k);
});
test("looks are paid for once, and only what is owned can be worn", () => {
  const s = S.newSave();
  s.volts = 1000;
  assert.ok(!S.wear(s, 0, "head", "ears"));
  assert.ok(S.buyCosmetic(s, "head", "ears"));
  assert.equal(s.volts, 1000 - COSMETICS.head.ears.price);
  assert.ok(!S.buyCosmetic(s, "head", "ears"), "once");
  assert.ok(S.wear(s, 0, "head", "ears"));
  s.volts = 0;
  assert.ok(!S.buyCosmetic(s, "hair", "rose"), "no volts");
  const bad = JSON.parse(JSON.stringify(s));
  Object.assign(bad.avatars[0], { hair: "rose", back: "jetpack", face: {} });
  bad.cosmetics.push("back:jetpack", "hair:__proto__");
  const a = S.clean(bad);
  assert.equal(a.avatars[0].head, "ears");
  for (const k of ["hair", "back", "face"])
    assert.equal(a.avatars[0][k], FREE[k], k + " was never bought");
  assert.ok(!a.cosmetics.includes("back:jetpack"));
});
test("a colour takes the finish off, and a finish keeps the colours under it", () => {
  const s = S.newSave(),
    a = s.avatars[1];
  s.cosmetics.push("finish:gold", "top:jade", "back:pack");
  S.wear(s, 1, "finish", "gold");
  S.wear(s, 1, "back", "pack");
  assert.equal(a.finish, "gold", "things to wear go with a finish");
  S.wear(s, 1, "top", "own");
  assert.equal(a.finish, "gold", "so does no colour at all");
  S.wear(s, 1, "top", "jade");
  assert.equal(a.finish, "none");
  S.wear(s, 1, "finish", "gold");
  assert.equal(a.top, "jade");
});
test("looks change nothing in the rules", () => {
  const s = S.newSave(),
    was = JSON.stringify(S.buildFor(s, 0));
  for (const kind of NEW) s.avatars[0][kind] = Object.keys(COSMETICS[kind])[2];
  assert.equal(JSON.stringify(S.buildFor(s, 0)), was);
});
test("a look from somebody else's game is taken apart before it is worn", () => {
  const q = S.cleanLook({
    hair: "rose",
    top: "__proto__",
    legs: 7,
    head: "crown",
    back: "pack",
    loud: { trail: 99 },
    extra: "x",
  });
  assert.deepEqual(
    [q.hair, q.top, q.legs, q.head, q.back],
    ["rose", "own", "own", "none", "pack"],
  );
  assert.ok(!("extra" in q));
  for (const bad of [null, 3, "x", [], { loud: null }])
    for (const k of NEW) assert.equal(S.cleanLook(bad)[k], FREE[k]);
});
test("a guest sees what the others wear, and never a thing it does not know", () => {
  assert.ok(PROTOCOL >= 13);
  const wire = pair(),
    sim = new Sim();
  let plan = null;
  const closed = [];
  new Guest(
    sim,
    S.newSave(),
    "Ana",
    {
      lobby() {},
      start(p) {
        plan = p;
        sim.start(p.team.map((t) => ({ id: t.id })));
        sim.player = sim.team[0];
      },
      closed: (w) => closed.push(w),
    },
    wire.b,
    0,
  );
  const look = { ...S.lookFor(S.newSave(), 0), hair: "iris", back: "wings" };
  wire.a.send(
    JSON.stringify({
      t: "start",
      you: 0,
      plan: {
        team: [
          { id: 0, look },
          { id: 1, look: { head: "ufo" } },
        ],
      },
    }),
  );
  for (let i = 0; i < 5; i++) wire.run(1 / 60);
  assert.deepEqual(closed, []);
  assert.deepEqual(plan.team[0].look, look);
  assert.equal(plan.team[1].look.head, "none");
  assert.equal(plan.team[1].look.hair, "own");
});
test("a foe wears what its chapter says, over the paint of its kind", () => {
  const look = (own) => foeLook({ kind: "rookie", look: own });
  assert.equal(foeLook({ kind: "rookie" }).finish, "shadow");
  const q = look({ head: "cap", back: "tube" });
  assert.deepEqual([q.finish, q.head, q.back], ["shadow", "cap", "tube"]);
  assert.equal(look({ hair: "rose" }).finish, "none", "or nobody would see it");
  assert.equal(look({ hair: "own" }).finish, "shadow");
  assert.equal(look({ hair: "rose", finish: "gold" }).finish, "gold");
});
test("the masks and measures are those of the models", () => {
  const looks = JSON.parse(read("models/looks.json"));
  assert.deepEqual(Object.keys(looks), NAMES);
  NAMES.forEach((name, i) => {
    const b = read(`models/${name}.glb`),
      gltf = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))),
      p = gltf.meshes[0].primitives[0].attributes.POSITION;
    assert.equal(
      looks[name].points,
      gltf.accessors[p].count,
      name + ": run node tools/pack-looks.mjs again",
    );
    assert.equal(lightOf[i].length, DYES.length);
    assert.ok([...lightOf[i], looks[name].face].every((l) => l > 0 && l < 1));
    const mask = read(`models/parts-${name}.webp`);
    assert.equal(mask.toString("latin1", 8, 12), "WEBP");
    assert.ok(mask.length < 60000, name + ": " + mask.length);
  });
});
test("every thing fits every skater", async () => {
  for (let id = 0; id < 4; id++) {
    const model = await load(NAMES[id]);
    let skin;
    model.traverse((o) => o.isSkinnedMesh && (skin = o));
    // The mods stand where the skates are, which are put on by this.
    const turn = [1, -1, -1, -1][id];
    refit(id, skin, turn);
    const { bones } = skin.skeleton,
      { mid, shoulder } = fits[id];
    for (const kind in GEAR)
      for (const k in GEAR[kind]) {
        const why = NAMES[id] + " " + k,
          list = Object.keys(GEAR).map((q) => (q === kind ? k : "")),
          g = build(
            id,
            list,
            0xffbb19,
            kind === "mod" ? turn : 1,
            skin.skeleton,
          ),
          { position, normal, skinIndex } = g.attributes;
        assert.ok(
          g.index.count / 3 < (k === "full" ? 5000 : 3000),
          why + ": " + g.index.count / 3,
        );
        assert.ok([...position.array, ...normal.array].every(Number.isFinite));
        assert.ok(
          g.index.array.every((i) => i < position.count),
          why,
        );
        const on = bones[skinIndex.getX(0)].name;
        const where = { back: "Spine", mod: "LeftFoot" };
        assert.equal(on, where[kind] || "Head", why);
        g.computeBoundingBox();
        const { min, max } = g.boundingBox;
        // Most things are as wide to the left as to the right, and where they belong.
        if (kind === "mod") {
          assert.ok(min.y > -0.03 && max.y < 0.46, why + " is on the skates");
          assert.ok(min.x < -0.05 && max.x > 0.05, why + " is on both");
        } else if (kind !== "back")
          assert.ok(Math.abs(min.x + max.x) < 0.05, why + " sits askew");
        if (kind === "head") {
          assert.ok(max.y > mid[1] + 0.08 && max.y < mid[1] + 0.34, why);
          assert.ok(max.x < 0.24, why);
        } else if (kind === "mod") continue;
        else if (kind === "face")
          assert.ok(
            max.z > mid[2] + 0.08 &&
              max.z < mid[2] + 0.2 &&
              max.y < mid[1] + 0.1,
            why,
          );
        else assert.ok(min.z < -0.1 && max.y < shoulder + 0.35, why);
        g.dispose();
      }
    const lid = lidOf(id, "cap", 1);
    assert.ok([lid.x, lid.y, lid.z, lid.w].every(Number.isFinite));
  }
});
