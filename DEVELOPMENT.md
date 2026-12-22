# Development

`npm ci`, `npm run build`, `npm test`. The build writes `Wallride-Riot-Demo.html`, one self-contained file.

| Command | What it does |
| --- | --- |
| `npm run test:sim` | Headless physics, combat, AI and 30 bot-only matches (seconds) |
| `npm run test:browser` | Builds, then plays in Chrome or Chromium with keys and a fake gamepad |
| `npm run shots -- DIR` | Stages key moments and saves screenshots |

`node build.cjs --debug` makes `Wallride-Riot-Debug.html`, which exposes `window.riot`. Browser tests use `CHROMIUM` if set, then common install paths.

## Layout

| Path | Owns |
| --- | --- |
| `src/core/sim.js` | Match state and the 60 Hz tick. No DOM or Three.js |
| `src/core/config.js` | Every tuning number |
| `src/core/world.js` | District layout: solids, ramps, rails, pads, tags, gates, loot spots |
| `src/core/nav.js` | Bot route map, built from the layout at load |
| `src/core/goals.js` | Turf tags and the practice run |
| `src/core/score.js` | Points, lines, grades. Listens to simulation events |
| `src/items/bag.js` | Weapons and power-ups data, tiers, the five-slot bag |
| `src/progress/` | Skills, shop catalogue, saves, modifiers. Pure, tested without a browser |
| `src/ui/hub.js` | Locker, skill tree and shop screens |
| `src/core/input.js` | Keyboard, mouse, gamepad to intent |
| `src/movement/skate.js` | Ground, air, wall, rail, dodge |
| `src/combat/` | Attack data and rules |
| `src/weapons/`, `src/ai/`, `src/characters/` | Weapons, bots, skater stats |
| `src/animation/` | Poses, blending, model retargeting, clip adapter, mesh merging |
| `src/characters/` | Embedded skater models and cel shading |
| `models/`, `items/` | Packed GLBs; item portraits |
| `tools/` | Scripts that pack models, and the playtest agent (`playtest.mjs` rules, `playtest-browser.cjs` screen) |
| `src/camera/`, `src/effects/` | Camera, particles, sound; `city.js` draws the district, `loot.js` pickups and held weapons, `item-fx.js` what items look like in use, built from `shapes.js` |
| `game.js` | Menus, HUD, turning events into feedback |
| `art.js` | Skater skeletons, weapons, lights |

The simulation emits events (`hit`, `wall`, `kick`...). `HANDLERS` in `game.js` turns them into effects, so presentation can change without touching rules. Rendering interpolates between ticks, so high refresh screens stay smooth.
