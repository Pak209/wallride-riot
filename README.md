# Wallride Riot

A desktop browser game about inline skating and melee combat. Choose Kiri, Bo, Juno or Vale. Survive a shrinking arena against three AI skaters or try Practice Yard with a stationary sparring partner.

The arena and menu art are new. The four skaters are rigged 3D models embedded in the HTML file, driven by the game's own pose library. The character selector still uses the earlier Meshy previews. No connection is needed to play.

## Run

With Node 20 or newer, run `npm ci` and `npm run build`. Open `Wallride-Riot-Demo.html` in a desktop WebGL browser. All assets are embedded.

Run `npm test` with Chrome or Chromium installed, or set CHROMIUM to its executable path.

## Learn more

- [GAMEPLAY.md](GAMEPLAY.md): controls and mechanics
- [DEVELOPMENT.md](DEVELOPMENT.md): code layout and commands
- [HANDOFF.md](HANDOFF.md): integration notes, known issues and remaining work
- [CHANGELOG.md](CHANGELOG.md)

## Credits

In-game skater models generated in Sorceress Studio with Meshy 7.5 from GPT Image 2 reference sheets. Character previews created with Meshy AI (T2.5 and N1), CC BY 4.0 https://creativecommons.org/licenses/by/4.0/. Menu illustration generated for this rebuild. Three.js (MIT) and Barlow Condensed (OFL) notices are included in notices/.
