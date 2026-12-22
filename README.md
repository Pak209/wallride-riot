# Wallride Riot

A desktop browser game about inline skating and melee combat. Choose Kiri, Bo, Juno or Vale. Survive a shrinking arena against three AI skaters or try Practice Yard with a stationary sparring partner.

This reconstruction uses new arena and menu art and procedural articulated skaters. The character selector uses the saved Meshy previews. The original GLB exports are unavailable. No Meshy connection is needed to play.

## Run

With Node 22 and npm, run `npm ci` and `npm run build`. Open `Wallride-Riot-Demo.html` in a desktop WebGL browser. All assets are embedded. If you downloaded the release ZIP the HTML is already built.

Run `npm test` with Chromium at /usr/bin/chromium or set the CHROMIUM environment variable to its executable path.

## Controls

- Automatic cruise, W push, A/D steer, Shift boost, S guard, Tab target lock.
- Space jumps. Tap again for an air dash or hold near a wall to ride and release to launch. Approach rails lengthwise to grind.
- Z or left click for light attacks, X or right click for heavy. F parries, C dodges, Q unleashes a shockwave.
- Roll over pickups, then use E to swing the bat or throw the returning boomerang.
- Escape pauses. Use Title screen to switch skaters.

## Credits

Character previews created with Meshy AI (T2.5 and N1), CC BY 4.0 https://creativecommons.org/licenses/by/4.0/. Menu illustration generated for this rebuild. Three.js (MIT) and Barlow Condensed (OFL) notices are included in notices/.
