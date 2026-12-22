# Handoff to Codex

## Files changed

- New: everything in `src/` and `test/`.
- Rewritten: `game.js` gameplay code. Menu flow, roster picker and overlay kept.
- `art.js`: only the old `pose()` function was removed.
- `index.html`: only the controls list text. `build.cjs`: added `--debug`. `test.cjs`: portable browser lookup.

## Yours to take

1. **Terrain art.** `src/effects/terrain.js` is a plain stand-in for slabs, decks and rails. Restyle it freely, but keep shapes aligned with `src/core/world.js`.
2. **HUD.** Values worth designing for: `p.flow`, `p.power`, `p.combo`, `p.uses`, `p.counter`, `p.fade`, `p.charge`.
3. **Difficulty menu.** Set `sim.level = DIFFICULTY.easy | normal | hard`.
4. **Skater models.** `new GltfAnimator(actor, gltf.scene, gltf.animations)` from `src/animation/gltf.js` replaces `Animator` in `game.js`. Clip names come from `stateOf()`; missing clips fall back. Attach weapons to `anim.hand`.

## Known issues and limits

- Draw calls peak around 185 in a four-skater match; the PRD budget is 150. Most of the rest is one texture per building in `art.js`.
- The GLB adapter is tested with a synthetic skeleton, not a real Meshy export.
- Gamepad is tested with simulated input, not a physical pad.
- Nobody has judged feel by hand yet; numbers come from tests and staged screenshots.
- `?difficulty=` is the only way to change difficulty.

## Remaining

- Foot placement, upper-body layers and additive hit reactions for GLB models.
- Bot use of slabs and decks is opportunistic; they have no planned high routes.
- More weapons, Overdrive, best of three, Street Circuit, key remapping, reduced shake option, music.
