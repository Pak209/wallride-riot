# Development

`npm ci`, `npm run build`, `npm test`. The build writes `Wallride-Riot-Demo.html`, one self-contained file.

| Command | What it does |
| --- | --- |
| `npm run test:sim` | Headless physics, combat, AI and 30 bot-only matches (seconds) |
| `npm run test:browser` | Builds, then plays in Chrome or Chromium with keys and a fake gamepad |
| `npm run playtest` | 200 bot matches over all arenas and skill paths, every tick checked. `-- --map drain` for one arena |
| `npm run playtest:online` | Online matches in memory over a slow, lossy line |
| `node test/friends.cjs DIR` | Two real browsers join by code and play; needs the debug build |
| `npm run shots -- DIR` | Stages key moments and saves screenshots |

`node build.cjs --debug` makes `Wallride-Riot-Debug.html`, which exposes `window.riot` (the match, the scene, the renderer, and `setMap`, `start`, `startChapter`, `startLesson`). Browser tests use `CHROMIUM` if set, then common install paths.

## Layout

| Path | Owns |
| --- | --- |
| `src/core/sim.js` | Match state and the 60 Hz tick. No DOM or Three.js |
| `src/core/config.js` | Every tuning number |
| `src/maps/` | The arenas: solids, ramps, rails, pads, tags, gates, loot spots |
| `src/core/world.js` | Loads an arena with `useMap(id)` and answers collision and height questions. `floorAt` names the block or ramp underfoot and `heightOn` gives that one surface's height anywhere, which is how a slope is told from a step |
| `src/net/` | Online play: `wire.js` packets, `room.js` lobby, host and guest, `rtc.js` browser connection and codes |
| `src/ui/lobby.js` | Room screen |
| `src/core/nav.js` | Bot route map, built once per arena |
| `src/core/goals.js` | Turf tags and the practice run |
| `src/story/` | `lesson.js` the steps of the lesson; `chapters.js` the story's chapters and lines; `foes.js` the kinds of foe; `story.js` runs a chapter. `Sim.start` takes one of them as its script: it gets `begin`, `tick` and `event`, and decides when the match is over |
| `src/ui/story.js`, `src/ui/talk.js` | Story map and conversation box |
| `src/core/rush.js` | Drones, races and the crown |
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
| `tools/` | Scripts that pack models, and the playtest agent (`playtest.mjs` rules, `feel.mjs` response times in ms, `playtest-browser.cjs` screen) |
| `src/camera/`, `src/effects/` | Camera, particles, sound; `city.js` draws the arena in the style `themes.js` gives it, with textures from `paint.js`; `rush.js` drones, rings and crown; `loot.js` pickups and held weapons, `item-fx.js` what items look like in use, built from `shapes.js` |
| `game.js` | Menus, HUD, turning events into feedback |
| `art.js` | Skater skeletons, weapons, lights |

The simulation emits events (`hit`, `wall`, `kick`...). `HANDLERS` in `game.js` turns them into effects, so presentation can change without touching rules. Rendering interpolates between ticks, so high refresh screens stay smooth.

## Story and lesson

- A chapter is one entry in `CHAPTERS`: arena, goal (`waves`, `race`, `drones`, `turf`, `crown` or `survive`), waves of foes, lines before and after, par time and gift. `test/story.test.js` checks that everything it names exists.
- A foe borrows one of the four skater bodies. `foeBuild` gives it `side` (crews do not hurt their own), `wits` (its own reflexes, in place of `sim.level`), `traits` (its habits, in place of the skater's personality), `plate` and `windup`. `FOE` and `STORY` in `config.js` hold the numbers.
- `node tools/story-balance.mjs [tries] [chapter] [failed tries]` lets a bot try each chapter. It fights slower than people do, so read its numbers as easier or harder, not as how often a person would win.
- A lesson step is one entry in `STEPS`: its text, how much is needed, and either `each` (counted every tick) or `on` (counted on events).

## Adding an arena

An arena is 136 m square (`LIMIT` in `world.js`). `props` in a map file are lamps, trees, vents, tanks and masts that nobody collides with.


Copy a file in `src/maps/`, add it to `src/maps/index.js`, and give it a theme with the same id in `src/effects/themes.js`. `test/maps.test.js` then checks that pads land, loot and tags can be reached and left, rails are clear and nothing is buried.

## Online play

The host runs the only real match. Guests send buttons 60 times a second and get the full state 20 times a second (about 1.5 KB). A guest runs the same simulation ahead of the host, and on each packet goes back to the host's state and replays the buttons the host has not seen yet. Own moves are shown at once; hits, knockouts, pickups and points wait for the host. Hit freeze and slow motion are off online. A guest who drops out is replaced by a bot. Guests' saves are checked with `clean()`, but a cheater can still claim a high level, so Even match is on by default.

There is no server of ours. Browsers ask public STUN servers (Google, Cloudflare) for their address; `?stun=off` stops that on a local network. Some strict networks block direct connections, and that would need a paid relay.
