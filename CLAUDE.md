# Wallride Riot

Read README.md. Run npm ci and npm test before changing gameplay. Work on a feature branch and report test results, any untested changes, and timing changes.

- game.js owns controls, the 60 Hz simulation, opponents, combat, camera and HUD.
- art.js builds the Three.js environment, skater skeletons, poses and weapons.
- index.html is the template. build.cjs embeds all assets into the portable HTML. Edit the sources and regenerate the demo.
- test.cjs plays the built demo in Chromium and checks deterministic scenarios against an instrumented build.

Keep movement quick and combat melee-focused. Preserve guard, parry, input buffering, wall launches, rail grinds and both boomerang passes. No guns. The four PNGs are Meshy previews. Use the procedural rigs until approved character GLBs become available. Do not spend credits for routine builds.
