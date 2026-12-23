# Development

`npm ci`, `npm run build`, `npm test`. The build writes `Wallride-Riot-Demo.html`, one self-contained file.

| Command | What it does |
| --- | --- |
| `npm run test:sim` | Headless physics, combat, AI and 30 bot-only matches (seconds) |
| `npm run test:browser` | Builds, then plays in Chrome or Chromium with keys and a fake gamepad |
| `npm run playtest` | 240 bot matches over all arenas and skill paths, every tick checked. `-- --map drain` for one arena |
| `npm run playtest:online` | Online matches in memory over a slow, lossy line |
| `node test/friends.cjs DIR` | Two real browsers join by code and play; needs the debug build |
| `npm run shots -- DIR` | Stages key moments and saves screenshots |

`node build.cjs --debug` makes `Wallride-Riot-Debug.html`, which exposes `window.riot` (the match, the scene, the renderer, and `setMap`, `start`, `startChapter`, `startLesson(stage)`). Browser tests use `CHROMIUM` if set, then common install paths.

## Layout

| Path | Owns |
| --- | --- |
| `src/core/sim.js` | Match state and the 60 Hz tick. No DOM or Three.js |
| `src/core/config.js` | Every tuning number |
| `src/maps/` | The arenas: solids, ramps, rails, pads, tags, gates, loot spots |
| `src/core/world.js` | Loads an arena with `useMap(id)` and answers collision and height questions. `floorAt` names the block or ramp underfoot and `heightOn` gives that one surface's height anywhere, which is how a slope is told from a step |
| `src/net/` | Online play: `wire.js` packets, `room.js` lobby, host and guest, `rtc.js` browser connection and codes |
| `src/ui/lobby.js` | Room screen |
| `src/core/nav.js` | Bot route map, built once per arena; `rollsTo(p)` tells whether one can roll to a place from the street |
| `src/core/goals.js` | Turf tags and the practice run |
| `src/story/` | `lesson.js` the stages and drills of the training course; `tapes.js` what counts as having done a move, and the tapes the hologram guide plays; `guide.js` plays them; `chapters.js` the story's chapters and lines; `foes.js` the kinds of foe; `story.js` runs a chapter, and its `reach` brings a foe up to a player who stands where nobody can roll to. `Sim.start` takes one of them as its script: it gets `begin`, `tick` and `event`, and decides when the match is over. A script with `intent(a, I, sim, dt)` may steer a bot itself: it writes `I` and returns true |
| `src/ui/story.js`, `src/ui/talk.js` | Story map and conversation box |
| `src/ui/course.js`, `src/ui/keys.js` | The training course's card, lit in time with the guide; what every control is called on keys and on a controller |
| `src/core/rush.js` | Drones, races and the crown. `sim.zoneAt(time)` gives the size of the zone at a later second |
| `src/ui/edge.js` | Places the bars of foes out of view. `drawMark` runs before `drawBars`, so that the marker's label gets its place first |
| `src/core/score.js` | Points, lines, grades. Listens to simulation events |
| `src/items/bag.js` | Weapons and power-ups data, tiers, the five-slot bag |
| `src/progress/` | Skills, shop catalogue, saves, modifiers. Pure, tested without a browser |
| `src/ui/hub.js` | Locker, skill tree and shop screens |
| `src/core/input.js` | Keyboard, mouse, gamepad to intent |
| `src/movement/skate.js` | Ground, air, wall, rail, dodge |
| `src/combat/` | Attack data and rules; `tell.js` when a heavy blow lands, for the ring that warns of it (`src/effects/tell.js`, numbers in `TELL`) |
| `src/weapons/`, `src/ai/`, `src/characters/` | Weapons, bots, skater stats |
| `src/animation/` | Poses, blending, model retargeting, clip adapter, mesh merging |
| `src/characters/` | Embedded skater models and cel shading |
| `models/`, `items/` | Packed GLBs; item portraits. `items-far.json` is a lighter index over the same vertices, used for pickups from 15 m on (the turbo wheels from 10 m): run `node tools/lighten-items.mjs` again whenever `items.glb` changes |
| `tools/` | Scripts that pack models, and the playtest agent (`playtest.mjs` rules, `feel.mjs` response times in ms, `playtest-browser.cjs` screen) |
| `src/camera/`, `src/effects/` | Camera (`CAMERA.rise` and `CAMERA.skin` set how high it goes with a wall behind and how near it comes to one), particles, sound; `city.js` draws the arena in the style `themes.js` gives it, with textures from `paint.js`, and a new arena is compiled before the old one is freed, so that shared shaders are kept; `rush.js` drones, rings and crown; `loot.js` pickups and held weapons, `item-fx.js` what items look like in use, built from `shapes.js` |
| `game.js` | Menus, HUD, turning events into feedback |
| `art.js` | Skater skeletons, weapons, lights |

The simulation emits events (`hit`, `wall`, `kick`...). `HANDLERS` in `game.js` turns them into effects, so presentation can change without touching rules. Rendering interpolates between ticks, so high refresh screens stay smooth.

## Story and training course

- A chapter is one entry in `CHAPTERS`: arena, goal (`waves`, `race`, `drones`, `turf`, `crown` or `survive`), waves of foes, lines before and after, par time and gift. `test/story.test.js` checks that everything it names exists.
- A foe borrows one of the four skater bodies. `foeBuild` gives it `side` (crews do not hurt their own), `wits` (its own reflexes, in place of `sim.level`), `traits` (its habits, in place of the skater's personality), `plate` and `windup`. `FOE` and `STORY` in `config.js` hold the numbers.
- `node tools/story-balance.mjs [tries] [chapter] [failed tries]` lets a bot try each chapter. It fights slower than people do, so read its numbers as easier or harder, not as how often a person would win.
- A drill of the training course is one entry in `STAGES` (`STEPS` is all of them in order): its text, `did` (what is counted: an entry of `DID` in `tapes.js`, with `each` for every tick or `on` for events), `need` (how much of it) and `show` (the tape the hologram guide plays for it); `twice` if the whole move is asked for twice, which the card counts. To add one, write the entry, add a tape if no tape shows the move, and run `test/story.test.js`, `test/course.test.js` and `test/keys.test.js`; then look at it in the game: its text may take two lines at 800x600, on keys and on a controller.
- What the screen reads from the course (`Lesson`), once a frame: `at`, `stage`, `part`, `parts`, `step`; `share` (0 to 1) and `done`; `phase` (0 watch, 1 your turn) and `live` (an exam fight); `keys`, the strip of controls, the same list until it changes; `held`, `taps` and `dir`, what the guide has down, how often it tapped each control in this showing and which way it pushes; `spot`, where the marker leads; `exam`. The screen writes `modern` and `tank` (how a skater stops, and whether A and D turn) and calls `again(sim)` and `skip(sim)`. Events: `step`, `turn` (a showing is over), `learned`, `stage` (one is over: the save is written here), `warp` (the player is back on the spawn: cut the camera), `more` (done once, wanted twice), `cramped` (asked to show the move where there is no room), `arrive`, `rez`, `derez`.
- In the exam the Blocker and the Brute stand near the player and turn to face them (`hold` in `lesson.js`); a build may have `cover` (light hits from the front meet its guard even as it swings) and `soft` (the share of a light hit that plating feels). The numbers are `COURSE.exam`. Light hits alone should take clearly longer than what the card says.
- `watchGuide` in `game.js` and `watch` in `camera.js` turn the camera to a showing; the numbers are `WATCH` in `config.js`. A view turned by less than `WATCH.sway` is a hand at rest, not a touch. `drawEdge` lights the marked wall or rail.
- `holo` on a skater is 0, 1 for a hologram enemy or 2 for the hologram guide; a build with `holo` sets it in `Sim.place`. A hologram enemy is an ordinary skater apart from its look. The guide and solid skaters are not there for each other: they cannot push, hit, lock on to or target one another (`ghosts` and `against` in `math.js`), and the guide takes no pickups, tags, gates, drones, crown or points. While the guide shows a move on a hologram enemy that enemy has `inShow` set and can hit only the guide, so a blow that is part of a showing never lands on the player; the showing ends as soon as anybody else hits that enemy.
- A tape (`TAPES`) is plain data: where a showing starts (`from`), cues that work the controls by their names in `KEYS` (`src/ui/keys.js`), and what the guide must have done by the end (`did`, `need`); `or` names the tape to show where there is no room for this one, and `kit` what the guide is handed for it (a power-up, less health). The guide plays it through the intent object, like a player. `Guide` first flies each start in a match of its own (the lab in `guide.js`) and shows only what worked there, so `Lesson.mark` marks only walls, tags and rails where the move can be shown, and the hologram enemy is rezzed in where a fight can be. On open ground a start counts only if the guide stays on the level it began on and never goes over an edge; in a fight one from which nobody is knocked off a roof is taken first. Each start costs a whole trial match in one tick, up to 700 KB of short-lived objects: the one place in the course that allocates during play. It lasts a few ticks before a showing, and where there is no room the looks come up to `GUIDE.tries` gaps apart. It emits `rez` and `derez` (`n` is the skater's `holo`) and `press` and `release` (`data` is the control; `n` 1 for a tap, 2 for a hold).
- `test/course.cjs`, run by `test/story.cjs`, plays the whole course in a browser by key presses and its first stage by a made-up controller, and holds the lit keys against the guide's presses after every frame.
- `test/course.test.js` sweeps the district for all of that. Its last test plays bot matches in this code and in a copy from before the holograms and wants them equal to the last event; it runs when `RIOT_BASE` names such a copy: `B=$(mktemp -d) && git archive c92991d | tar -x -C $B && ln -s "$PWD/node_modules" $B/node_modules && RIOT_BASE=$B node --test test/course.test.js`.

## Adding an arena

An arena is 136 m square (`LIMIT` in `world.js`). `props` in a map file are lamps, trees, vents, tanks and masts that nobody collides with.


Copy a file in `src/maps/`, add it to `src/maps/index.js`, and give it a theme with the same id in `src/effects/themes.js`. `test/maps.test.js` then checks that pads land, loot and tags can be reached and left, rails are clear and nothing is buried.

## Online play

The host runs the only real match. Guests send buttons 60 times a second and get the full state 20 times a second (about 1.5 KB). A guest runs the same simulation ahead of the host, and on each packet goes back to the host's state and replays the buttons the host has not seen yet. Own moves are shown at once; hits, knockouts, pickups and points wait for the host. Hit freeze and slow motion are off online. A guest who drops out is replaced by a bot. Guests' saves are checked with `clean()`, but a cheater can still claim a high level, so Even match is on by default.

There is no server of ours. Browsers ask public STUN servers (Google, Cloudflare) for their address; `?stun=off` stops that on a local network. Some strict networks block direct connections, and that would need a paid relay.
