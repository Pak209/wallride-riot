# Wallride Riot

A desktop browser game about inline skating and melee combat. Choose Kiri, Bo, Juno or Vale. Survive a shrinking arena against three AI skaters or try Practice Yard with a stationary sparring partner.

This reconstruction uses new arena and menu art and procedural articulated skaters. The character selector uses the saved Meshy previews. The original GLB exports are unavailable. No Meshy connection is needed to play.

## Run

With Node 20 or newer, run `npm ci` and `npm run build`. Open `Wallride-Riot-Demo.html` in a desktop WebGL browser. All assets are embedded.

Run `npm test` with Chrome or Chromium installed, or set CHROMIUM to its executable path.

## Learn more

- [GAMEPLAY.md](GAMEPLAY.md): controls and mechanics
- [DEVELOPMENT.md](DEVELOPMENT.md): code layout and commands
- [HANDOFF.md](HANDOFF.md): integration notes, known issues and remaining work
- [CHANGELOG.md](CHANGELOG.md)

## Credits

Character previews created with Meshy AI (T2.5 and N1), CC BY 4.0 https://creativecommons.org/licenses/by/4.0/. Menu illustration generated for this rebuild. Three.js (MIT) and Barlow Condensed (OFL) notices are included in notices/.
