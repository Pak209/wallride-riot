# Wallride Riot

Import Wallride-Source.zip into the repository root before starting development. If game.js or kiri.glb is missing, ask for the source archive.

Run npm ci and node build.cjs. Open Wallride-Riot-Demo.html locally. With Chromium at /usr/bin/chromium run node combat-test.cjs, node roster-test.cjs and node test.cjs.

Work on a feature branch. Start with movement and melee responsiveness in game.js. Preserve the fixed simulation step, wallrides, rail grinds, directional dodges, attack buffering and character-specific poses. Keep combat gun-free. Test bat multi-target swings, boomerang hits on both passes, and reset during a throw. Report test results and changes to timing.

See ROSTER.md for Meshy rig status. Bo, Juno and Vale use temporary variants until their rigged GLBs are available. Keep the original Kiri rig and credits.
