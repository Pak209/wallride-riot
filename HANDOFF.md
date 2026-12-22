# Handoff to Codex

## Files changed

- New: everything in `src/` and `test/`.
- Rewritten: `game.js` gameplay code. Menu flow, roster picker and overlay kept.
- `art.js`: only the old `pose()` function was removed.
- `index.html`: only the controls list text. `build.cjs`: added `--debug`. `test.cjs`: portable browser lookup.

## Yours to take

1. **District art.** `src/effects/city.js` draws everything from `src/core/world.js`: painted canvas textures, merged and instanced. Restyle it freely, but keep shapes aligned. Lamps and roof clutter have no collision.
2. **HUD.** Values worth designing for: `p.flow`, `p.power`, `p.combo`, `p.uses`, `p.counter`, `p.fade`, `p.charge`, `p.boostCool`, `p.shield`, `p.score`, `p.tally`, `p.bag`.
3. **Difficulty menu.** Set `sim.level = DIFFICULTY.easy | normal | hard`.
4. **Skater models.** `src/characters/models.js` lists the GLBs and heights. `RetargetAnimator` copies the procedural skeleton's motion onto any humanoid rig, so new poses need no clips. `GltfAnimator` remains for clip-based models. Weapons follow `actor.grip`.

## Known issues and limits

- `GltfAnimator` is tested with a synthetic skeleton only. The shipped models use `RetargetAnimator`.
- The models have no finger bones, so hands stay open around weapons.
- Bo, Juno and Vale were auto-rigged back to front. `RetargetAnimator` detects this from the mesh and swaps sides.
- Gamepad is tested with simulated input, not a physical pad.
- Saves live in the browser (`localStorage`, key `wallride-riot-save`). They do not move between browsers or computers.
- Prices, XP and grades are tuned from bot matches, not from people.
- Some roofs, such as the two on the east side, are only reachable with a boosted jump or a wallride.
- Nobody has judged feel by hand yet; numbers come from tests and staged screenshots.
- `?difficulty=` is the only way to change difficulty.

## Remaining

- Foot placement, upper-body layers and additive hit reactions for GLB models.
- Overdrive, best of three, Street Circuit, key remapping, reduced shake option, music.
