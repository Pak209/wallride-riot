# Handoff to Codex

Skyline Kick, called Wallride Riot until January 2027 (`src/core/name.js` holds the name). What is new is in `CHANGELOG.md`, what is open in `TODO.md`, the map of the code in `DEVELOPMENT.md`.

## Where it stands, 2 January 2027

- `main` has everything up to pull request 5. Branch `claude/queue` is on top of it: crew art, settings, item pictures, parts on the skates, districts and relics, gadgets, online teams, the shared town, a server ready to host, recruits from the three skaters not chosen, the name, the old gym.
- Not done by anybody yet: a match on two real phones, the Docker files of `server/`, a check of the name in the trademark registers.

## Yours to take

1. **District art.** `src/effects/city.js` draws every arena from its file in `src/maps/`, styled by `src/effects/themes.js`: painted canvas textures, merged and instanced. Restyle it freely, but keep shapes aligned. Lamps and roof clutter have no collision.
2. **HUD.** Values worth designing for: `p.flow`, `p.power`, `p.combo`, `p.uses`, `p.counter`, `p.fade`, `p.charge`, `p.boostCool`, `p.shield`, `p.score`, `p.tally`, `p.bag`, `p.hypeT`, `p.ring`, `sim.rush`.
3. **Story screens.** `#chapters`, `#talk`, `#coach` and `#boss` in `index.html`; `src/ui/story.js`, `src/ui/talk.js` and, for the training course's card, `src/ui/course.js` build them. Foes' portraits are the skaters' with a colour filter (`TINT` in `game.js`).
4. **Holograms.** `src/effects/hologram.js` draws the training course's guide and enemies over the ordinary skaters. Colours, stripes and flicker are in `HOLO.kinds` in `src/core/config.js`: blue for the guide, pink for an enemy, so that it stands out on the red plaza.
5. **Settings.** `src/ui/settings.js`: difficulty, buttons, camera shake, moving a save.
6. **Skater models.** `src/characters/models.js` lists the GLBs and heights. `RetargetAnimator` copies the procedural skeleton's motion onto any humanoid rig, so new poses need no clips. `GltfAnimator` remains for clip-based models. Weapons follow `actor.grip`.
7. **Motion.** Every motion is written in `src/animation/`; `AUTHORING.md` there explains how. `node tools/motion-lab.mjs` films and measures them. What belongs to a body hangs on the body as it is drawn (`src/effects/place.js`), not on the place the game has for it: the two are up to 2 m apart for a moment after a dash or a hit.

**Coil Duels.** `#war` in `index.html` and `src/ui/war.js` are the table; the Workshop is a tab in `src/ui/hub.js`. The twelve part pictures are drawn in code (`src/ui/part-art.js`), so they can be swapped for real art in one place. Fitted parts show on the Kick Coils (`src/characters/fittings.js`).

## Known issues and limits

- `GltfAnimator` is tested with a synthetic skeleton only. The shipped models use `RetargetAnimator`.
- `tools/pack-model.mjs` makes the skaters' skin weights and helper bones anew; `src/characters/skin.js` moves the skin by them, and a new material on a skater needs its `bend` (see DEVELOPMENT.md). Cloth has no folds of its own: in a full tuck or with both arms overhead the armpit, the seat and the outside of the knee still stretch, Vale's loose clothes most. Arms that hang straight down go inside the wide jackets. Forearms and hands are clear of them from 16 degrees out on Kiri and Juno, 20 on Bo and 30 on Vale.
- Story foes are the four skaters with a finish and a name; they have no models of their own. Dez is a drawn radio. Chapter difficulty is set from a bot's results, not from people.
- The arena descriptions in the menu changed for Night district and Iron harbor (`text` in `src/maps/`), to match what is there now.
- The rim districts are drawn with the same boxes, awnings and props as the middle; they are yours to restyle. Props have no collision.
- Bo, Juno and Vale were auto-rigged back to front. `RetargetAnimator` detects this from the mesh and swaps sides.
- Rush visuals (`src/effects/rush.js`) are simple built shapes; drone and crown models are yours to replace.
- Gamepad is tested with simulated input, not a physical pad.
- Saves live in the browser (`localStorage`, key `wallride-riot-save`). Settings can copy one to another device.
- Prices, XP and grades are tuned from bot matches, not from people.
- Some roofs, such as the two on the east side, are only reachable with a boosted jump or a wallride.
- Online play is tested in memory and between two browsers on one computer, not between two homes.
- Three against three peaks at 255,000 to 300,000 triangles and about 110 draw calls, with parts and decoys, against a budget of 300,000 and 150. Above `FIGHTERS.full` nobody but the player is drawn whole. Who is further off is drawn lighter, see `FIGHTERS` in `config.js` and `src/effects/detail.js`. Pickups are drawn only when in view, and with lighter models from 15 m on.
- Nobody has judged feel by hand yet; numbers come from tests and staged screenshots.
