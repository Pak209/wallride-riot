# Changelog

## Arenas, paths, looks and friends (branch `claude/gameplay-overhaul`)

- Three new arenas: Storm drain, Cloud shrine and Iron harbor. Pick one in the menu.
- Skill branches fork into two specialist paths each. Top level 60 to 100; XP per level stops rising at level 30.
- More finishes, trails and knockout bursts; new auras, hit colours and titles; Deluxe and Ultra versions.
- Play with friends: rooms for up to four, joined by code, straight between browsers.
- Timing: skaters pinned against a wall now turn round after 0.3 s. No move timings changed.
- Fixed, all found by playtesting: shop price differed from its button; skaters stuck in corners; wrong placement pay on time-outs; Lucky find almost always worked; Second breath skipped wall-splat knockouts; a reverse carried into the next match; false "Bag full"; "Best lap" never shown; "Knockout" title while alive; a hit under a bridge threw the victim sideways.

## Item looks and playtest agent (branch `claude/gameplay-overhaul`)

- Item portraits and 3D models made in Sorceress (Flux image, Meshy 7.5 model). The ten models share one texture sheet, `models/items.glb`, packed by `tools/pack-items.mjs`. The simple shapes in `art.js` are the fallback.
- Each weapon has its own carry, windup, strike and follow-through. Power-ups are held up and used with their own gesture, without stopping the skater. Looks only: no move timing changed.
- New effects: weapon ribbons, lightning, hearts, bolts, embers, skate flames, a hexagon shield that ripples when struck, slingshot bands, and pickups that pop in and fly to the skater.
- Playtest agent: `npm run playtest` plays 200 matches in five styles and checks every tick; `npm run playtest:browser` plays four by keyboard. `.claude/agents/playtester.md` runs both.
- Fixed, all found by playtesting:
  - Riding up an overpass pillar threw the skater 20 to 48 m.
  - Blows landed through walls.
  - Shoves pushed skaters into walls and out of the arena, and banks swallowed their feet.
  - A point-blank slingshot or boomerang throw also landed a hidden 1-damage hit.
  - A knockout through a guard paid nothing and was not counted.
  - Wall splats ignored the shield.
  - A pellet landing after its owner was out could revive them.

## Items, score and progress (branch `claude/gameplay-overhaul`)

- Boosted jump: hold boost and jump. Boost then rests for 2.5 s. A tapped jump is unchanged.
- Five weapons, stronger the closer they reach: Shock knuckles, Bat, Street stick, Boomerang, Slingshot. Five power-ups. Five tiers, from Common to Legendary.
- 33 loot spots, 27 of them on roofs and the overpass. Higher spots roll better tiers.
- Five-slot bag. Your own weapon is always slot 1 and recharges 16 s after it runs out.
- Score for tricks, combos and performance, with a grade at the end. When time runs out the highest score wins; it was the most health.
- Volts, XP, levels, a skill tree per skater, a shop and a locker. Progress is saved in the browser.
- Right click with a weapon in hand now does the launcher, dive and finisher as usual; the weapon's charged swing is the plain grounded heavy.
- Bots use all of it, and can boost up buildings.
- Match tests run in parallel: about 4 s instead of 15.

## Gameplay overhaul (branch `claude/gameplay-overhaul`)

- Movement rewritten around real momentum: carving, powerslides, reverses, ramp launches, wall climbing and chaining, coping grinds, rail transfers and links, flow multiplier, gamepad.
- Combat rewritten with windup, contact and recovery: strings, launchers, juggles, dives, slams, charged heavies, counters, finishers, wall splats, techs, signature moves.
- Weapons work for every skater, have limited uses, and the bat has a charged swing.
- Bots share player controls and physics, with four personalities and three difficulty levels.
- Rigged 3D models for all four skaters, embedded in the build, with cel shading and rim light. Menu portraits are rendered from them. No gameplay timing changed.
- New pose library and blending; adapter for rigged GLB models.
- Speed-driven camera with collision, fight framing and roll. Hit-stop, slow motion, sparks, trails, speed lines and synthesised sound.
- The flat arena is now a night city district with an overpass, stepped rooftops, a tower, billboards, banks and long cables.
- Added launch pads, turf tags as a second way to win, and a timed gate run in practice. Match time 180 to 210 s; the zone now runs 66 to 22 m over 150 s.
- The menu picture shows Kiri in the night district: the original illustration over a render of the game.
- Bots plan routes over the whole district.
- Fixed a crash when attacking after landing from a long air combo.
- Fixed: hits landing on the press frame, ramps teleporting skaters up their sides, HUD rebuilding every frame.
