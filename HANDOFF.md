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
4. **Skater models.** `src/characters/models.js` lists the GLBs and heights. `RetargetAnimator` copies the procedural skeleton's motion onto any humanoid rig, so new poses need no clips. `GltfAnimator` remains for clip-based models. Weapons follow `actor.grip`.

## Known issues and limits

- Draw calls peak around 185 in a four-skater match; the PRD budget is 150. Most of the rest is one texture per building in `art.js`.
- `GltfAnimator` is tested with a synthetic skeleton only. The shipped models use `RetargetAnimator`.
- The models have no finger bones, so hands stay open around weapons.
- Bo, Juno and Vale were auto-rigged back to front. `RetargetAnimator` detects this from the mesh and swaps sides.
- Gamepad is tested with simulated input, not a physical pad.
- Nobody has judged feel by hand yet; numbers come from tests and staged screenshots.
- `?difficulty=` is the only way to change difficulty.

## Remaining

- Foot placement, upper-body layers and additive hit reactions for GLB models.
- Bot use of slabs and decks is opportunistic; they have no planned high routes.
- More weapons, Overdrive, best of three, Street Circuit, key remapping, reduced shake option, music.
