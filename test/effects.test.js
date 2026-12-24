// Light that belongs to a body: the way of the limb that strikes, the shell of a
// power-up, and what says that somebody cannot be hurt.
import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Stage, WHO } from "./stage.js";
import { SAFE, SHELL, STAR, WAKE } from "../src/core/config.js";
import { startMove } from "../src/combat/combat.js";
import { Effects } from "../src/effects/fx.js";
import { lights, guarded } from "../src/effects/safe.js";
import { BEHIND, BODY, forward } from "../src/effects/shapes.js";
import { Shells } from "../src/effects/shell.js";
import { Streak, Wakes } from "../src/effects/wake.js";

const camera = new T.PerspectiveCamera(60, 16 / 9, 0.1, 300);
// One strikes at another 1.6 m in front of him, seen from behind.
function strike(who, move, hz, each) {
  const s = new Stage({ hz }),
    wakes = new Wakes(new T.Scene(), [1, 2, 3, 4]),
    a = s.team[who],
    b = s.team[(who + 1) % 4],
    at = new T.Vector3();
  s.shown = [a, b];
  for (const o of s.team) ((o.hp = 100), s.put(o, 40 + o.id * 4, 40));
  s.put(a, 0, -30);
  s.put(b, 0, -28.4);
  b.yaw = Math.PI;
  camera.position.set(0.5, 2.6, -35);
  camera.lookAt(0, 1, -29);
  camera.updateMatrixWorld();
  s.run(0.3);
  startMove(a, move, s.sim, a.intent);
  const anim = s.anims[who];
  let hit = 0;
  s.run(0.7, () => {
    const real = 1 / hz;
    for (const o of s.shown) wakes.update(o, s.anims[o.id], camera, real);
    // Pictures since the contact was drawn, from 1 on.
    if (hit || (anim.kick.hit && anim.kick.set)) hit++;
    const on = wakes.of[who].list.filter((w) => w.mesh.visible);
    each({ on, hit, anim, tip: (limb) => anim.tip(limb, at), a });
  });
}
const wide = (w) => {
  const p = (i) => new T.Vector3().fromArray(w.pos, i * 3);
  let most = 0;
  for (let i = 0; i < w.pos.length / 9; i++)
    most = Math.max(most, p(i * 3).distanceTo(p(i * 3 + 2)));
  return most;
};

for (const hz of [60, 120])
  test(`a limb that strikes draws its own way, at ${hz} pictures a second`, () => {
    for (let who = 0; who < 4; who++) {
      const most = {};
      for (const move of ["light1", "heavy"]) {
        let before = 0,
          last = 0,
          off = 0;
        most[move] = 0;
        strike(who, move, hz, ({ on, hit, anim, tip }) => {
          if (!on.length) return;
          assert.equal(on.length, 1);
          if (hit) last = hit;
          else before++;
          most[move] = Math.max(most[move], wide(on[0]));
          if (hit > 1) return;
          // It starts where the limb is now.
          const head = new T.Vector3().fromArray(on[0].line);
          off = Math.max(off, head.distanceTo(tip(anim.kick.ways[0].limb)));
        });
        const name = `${WHO[who]} ${move}`;
        assert.ok(before >= 0.045 * hz, `${name}: ${before} pictures before`);
        assert.ok(off < 0.01, `${name}: ${off} m beside the limb`);
        assert.ok(last >= 1, `${name}: not there at the contact`);
        assert.ok(
          last <= WAKE.gone * hz + 1,
          `${name}: still there ${last} pictures after the contact`,
        );
      }
      assert.ok(most.light1 < 0.06, `${most.light1} m, for a jab`);
      assert.ok(most.heavy > 2 * most.light1, `${most.heavy} m wide`);
    }
  });

test("a ribbon shows the blow, not how the limb was drawn back for it", () => {
  const w = new Streak(new T.Scene()),
    p = new T.Vector3(),
    camera = new T.PerspectiveCamera();
  camera.position.set(0, 1, 6);
  w.start(0xffffff, 0.2);
  // Up on the left, and from the top down on the right.
  for (let i = 0; i < 9; i++)
    w.add(
      p.set(i < 4 ? -0.1 : 0.1, i < 4 ? i * 0.3 : (8 - i) * 0.25, 0),
      i / 90,
    );
  w.draw(camera);
  let low = 9,
    way = 0;
  for (let i = 0; i < w.pos.length; i += 9) {
    if (w.pos[i + 3] < -0.05) low = Math.min(low, w.pos[i + 4]);
    way = Math.max(way, w.pos[i + 4] - w.pos[4]);
  }
  assert.ok(w.mesh.visible && way > 0.6, `${way} m of the blow`);
  assert.ok(low > 0.45, `drawn down to ${low} m of the way up`);
});

test("light behind the bodies is drawn before them and after the arena", () => {
  const wakes = new Wakes(new T.Scene(), [1, 2, 3, 4]),
    shells = new Shells(new T.Scene(), [0, 1, 2, 3]),
    body = new T.Group().add(new T.Mesh());
  forward(body);
  assert.equal(body.children[0].renderOrder, BODY);
  for (const m of [wakes.of[0].list[0].mesh, shells.flares]) {
    assert.ok(0 < BEHIND && BEHIND < BODY);
    assert.equal(m.renderOrder, BEHIND);
    // What is `transparent` would come after all that is solid.
    assert.equal(m.material.transparent, false);
    assert.notEqual(m.material.blending, T.NormalBlending);
    assert.equal(m.material.depthWrite, false);
    assert.equal(m.material.depthTest, true);
  }
});

test("a shell stands round the body as it is drawn, and lights up where it is struck", () => {
  const s = new Stage(),
    a = s.alone(2, 12),
    shells = new Shells(new T.Scene(), s.team),
    M = new T.Matrix4(),
    middle = new T.Vector3(),
    hips = new T.Vector3(),
    way = new T.Vector3();
  let most = 0;
  a.shield = 40;
  const look = () => {
    shells.update([a], s.time, 1 / 60);
    shells.whole.getMatrixAt(0, M);
    middle.setFromMatrixPosition(M);
    a.root.updateMatrixWorld(true);
    a.hips.getWorldPosition(hips);
    hips.y += SHELL.high;
  };
  // He sinks into a bend, brakes and jumps.
  s.before = () => {
    a.intent.steer = s.time < 1 ? 1 : 0;
    a.intent.brake = s.time > 1 && s.time < 1.6;
    a.intent.jump = s.time > 1.8 && s.time < 1.83;
  };
  s.run(2.6, () => {
    look();
    if (s.time > 0.1) most = Math.max(most, middle.distanceTo(hips));
  });
  assert.equal(shells.whole.count, 1);
  assert.equal(shells.flares.count, 0);
  assert.ok(most < 0.25, `${most} m beside him`);
  // A blow from the left at the height of his head.
  a.shellHit = 1;
  a.shellAt = hips.clone().add(new T.Vector3(0.3, 0.6, 0));
  let lit = 0;
  for (let i = 0; i < 30; i++) {
    s.frame();
    look();
    if (!shells.flares.count) continue;
    lit++;
    way.fromArray(shells.flares.instanceColor.array);
    assert.ok(way.length() <= 1.0001);
    assert.ok(way.normalize().dot(new T.Vector3(0.45, 0.89, 0)) > 0.9);
  }
  assert.ok(lit > 5 && lit <= SHELL.flare * 60 + 1, `${lit} pictures`);
});

test("a light that swells and sinks says that he cannot be hurt, and a flash ends it", () => {
  const q = lights[1],
    { value } = q.light,
    seen = [];
  const run = (n, on, broken) => {
    for (let i = 0; i < n; i++) {
      q.update(on, broken, 0xff2d78, 1 / 60);
      seen.push(value.x);
    }
  };
  run(60, true, false);
  assert.ok(Math.min(...seen) > 0.2 * Math.max(...seen), "never out");
  const bright = Math.max(...seen),
    half = (bright + Math.min(...seen)) / 2;
  // How often it swells in that second.
  assert.equal(
    seen.filter((x, i) => x > half && seen[i - 1] <= half).length,
    SAFE.rate,
  );
  seen.length = 0;
  run(12, false, false);
  assert.ok(seen[0] > bright, "the flash is brighter");
  assert.ok(seen.filter((x) => x).length <= SAFE.flash * 60 + 1);
  assert.equal(value.length(), 0, "nothing is left of it");
  // No flash for who strikes out of it.
  run(5, true, false);
  run(1, false, true);
  assert.equal(value.length(), 0);
  // The same light is in the shader of the body and in that of the weapon.
  const shader = { uniforms: {}, fragmentShader: "#include <opaque_fragment>" };
  guarded(shader, q.light);
  assert.equal(shader.uniforms.safe.value, value);
  assert.match(shader.fragmentShader, /safe\.rgb/);
});

test("a star is never bigger on the screen than from a few metres away", () => {
  const eye = new T.PerspectiveCamera(60, 16 / 9, 0.1, 300),
    fx = new Effects(new T.Scene(), eye, []);
  for (const kind of ["light", "heavy", "weapon", "ko"])
    for (const far of [8, 4, 2, 1, 0.4, 0.01]) {
      eye.position.set(0, 1, far);
      fx.reset([]);
      fx.impact(0, 1, 0, 0xffffff, kind);
      fx.update(0, [], { hp: 0 }, eye);
      const [size, , near = STAR.near] = STAR[kind],
        star = fx.stars.find((m) => m.visible),
        away = eye.position.distanceTo(star.position),
        say = `${kind} from ${far} m`;
      assert.ok(star.position.z < far, `${say}: in front of the lens`);
      assert.ok(star.scale.x / away < size / STAR.close + 1e-6, say);
      if (far > 3) {
        assert.ok(Math.abs(star.scale.x - size) < 1e-6, `${say}: whole`);
        assert.ok(Math.abs(star.position.z - near) < 1e-6, `${say}: its place`);
      }
    }
});
