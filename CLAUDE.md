# Skyline Kick (the project is still called wallride-riot)

Read README.md. Run npm ci and npm test before changing gameplay. Work on a feature branch and report test results, any untested changes, and timing changes.

- src/ holds gameplay; DEVELOPMENT.md maps it. src/core/sim.js must stay free of DOM and Three.js so tests run headless.
- src/maps/ holds the eight arena layouts, one file each; src/core/world.js loads the current one. nav.js, city.js and the tests read it, so change a layout there only. Looks are in src/effects/themes.js, those of the four indoor arenas in venues.js; the town's outer wards are maps/wards.js and effects/wards.js. town.js there is Kagari Ward, the town the game opens in and its only menu: not an arena, drawn by src/effects/town.js, with its rules in src/story/town.js.
- server/ runs quick matches: a room without a player-host (src/net/public.js), on the same rules.
- src/net/ is online play: the host's game decides, guests predict. State that affects play must fit wire.js; numbers and switches on a skater join by themselves, references and strings do not. Raise PROTOCOL in room.js when rules or packets change.
- src/core/name.js is the only place with the game's name. Saves, the app's address and bundle ID keep the old one.
- src/core/config.js holds every tuning number. Bots and players share one intent object and one controller.
- game.js owns menus, HUD and feedback. art.js builds skater skeletons, weapons and lights; src/effects/city.js draws the arena.
- index.html is the template. build.cjs embeds all assets into the portable HTML. Edit the sources and regenerate the demo.
- src/story/ holds the training course (lesson.js, tapes.js, guide.js) and the story; a chapter or the course is the `script` of a match. Its card is src/ui/course.js; every control's name is in src/ui/keys.js. Crews share a `side` and never hurt their own.
- test/ has headless checks; test.cjs plays the built demo in a browser.
- npm run playtest plays 240 bot matches and checks every tick; run it after changing movement, combat, rewards or an arena. npm run playtest:online does the same for online matches. .claude/agents/playtester.md does a full pass.

Keep movement quick and combat melee-focused. Preserve guard, parry, input buffering, wall launches, rail grinds and both boomerang passes. No guns. The portraits in faces/ are cut from the characters' source pictures by tools/portraits.py; the skate parts in items/parts/ are drawn by tools/parts-art.cjs. The skaters are the GLBs in models/, packed with tools/pack-model.mjs (which works out all skin weights anew and adds bones for fingers, hair and cloth) and posed by src/animation/retarget.js; the procedural rigs supply the motion and are the fallback. The ten items are models/items.glb, packed with tools/pack-items.mjs, with portraits in items/. Do not spend credits for routine builds.
