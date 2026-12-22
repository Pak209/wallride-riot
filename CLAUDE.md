# Wallride Riot

Read README.md. Run npm ci and npm test before changing gameplay. Work on a feature branch and report test results, any untested changes, and timing changes.

- src/ holds gameplay; DEVELOPMENT.md maps it. src/core/sim.js must stay free of DOM and Three.js so tests run headless.
- src/core/world.js is the district layout. nav.js, city.js and the tests read it, so change it there only.
- src/core/config.js holds every tuning number. Bots and players share one intent object and one controller.
- game.js owns menus, HUD and feedback. art.js builds skater skeletons, weapons and lights; src/effects/city.js draws the district.
- index.html is the template. build.cjs embeds all assets into the portable HTML. Edit the sources and regenerate the demo.
- test/ has headless checks; test.cjs plays the built demo in a browser.
- npm run playtest plays 200 bot matches and checks every tick; run it after changing movement, combat or rewards. .claude/agents/playtester.md does a full pass.

Keep movement quick and combat melee-focused. Preserve guard, parry, input buffering, wall launches, rail grinds and both boomerang passes. No guns. The four PNGs are menu portraits made by tools/portraits.cjs. The skaters are the GLBs in models/, packed with tools/pack-model.mjs and posed by src/animation/retarget.js; the procedural rigs supply the motion and are the fallback. The ten items are models/items.glb, packed with tools/pack-items.mjs, with portraits in items/. Do not spend credits for routine builds.
