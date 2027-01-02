# Skyline Kick

Called Wallride Riot until January 2027; the project, its files and its saves still carry that name.

A browser game for desktop and phone about inline skating and melee combat, on rocket skates called Kick Coils. Choose Kiri, Bo, Juno or Vale. Fight three AI skaters or invited friends across eight arenas, four in the open (Night district, Storm drain, Cloud shrine, Iron harbor) and four inside buildings (Kagari Dome, Parking, Playhouse, Underground): outlast them, or hold five of the seven turf tags. Collect weapons and power-ups from the rooftops, score with tricks and combos, and spend what you earn on skills, weapons and looks. A training course, where a hologram shows every move and holograms stand in for rivals, teaches it all step by step, and a twenty-chapter story sends eight crews and their bosses after you. The game opens in Kagari Ward, a town of nine districts at night that takes the place of a menu: skate to its gates, shops and people to get to everything else, and look for the capsules on its roofs. Practice Yard has a sparring partner and a timed gate tour of the arena.

The arena and menu art are new. The four skaters are rigged 3D models embedded in the HTML file, driven by the game's own pose library. The character selector shows portraits cut from the pictures those models were made from. No connection is needed to play alone. Playing with friends connects the players' browsers directly, with codes swapped by chat.

## Run

With Node 20 or newer, run `npm ci` and `npm run build`. Open `Wallride-Riot-Demo.html` in a WebGL browser. All assets are embedded.

On a phone in the same Wi-Fi: run `npm run phone` and open the address it prints, phone held sideways. It serves the built game and nothing else, to anyone in the network, until Ctrl-C stops it; after a new build, reload on the phone. Share, then Add to Home Screen, gives the game the whole screen.

As an iPhone app: open `ios/WallrideRiot.xcodeproj` in Xcode after `npm run build`. It is the same HTML file in a full screen app, so there is one game for phone and web.

Run `npm test` with Chrome or Chromium installed, or set CHROMIUM to its executable path.

## Learn more

- [TODO.md](TODO.md): what is next
- [GAMEPLAY.md](GAMEPLAY.md): controls and mechanics
- [DEVELOPMENT.md](DEVELOPMENT.md): code layout and commands
- [HANDOFF.md](HANDOFF.md): integration notes, known issues and remaining work
- [CHANGELOG.md](CHANGELOG.md)

## Credits

In-game skater models generated in Sorceress Studio with Meshy 7.5 from GPT Image 2 reference sheets. The people of Kagari Ward were generated the same way. Item models generated in Sorceress Studio with Flux and Meshy 7.5. Item pictures, boss portraits and crew signs made with Grok. Menu illustration generated for this rebuild. Three.js (MIT) and Barlow Condensed (OFL) notices are included in notices/.
