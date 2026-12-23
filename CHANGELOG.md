# Changelog

## Training course

- The training course takes the place of the 18-step lesson: six stages, 22 drills, and an exam of three fights. A hologram guide, Dez, shows every move with the real controls while a card lights the keys or buttons he presses; hologram enemies are there to practise on.
- H (Select on a controller) shows the move again. Outside the course Select still pauses.
- The camera turns to a showing until the player touches a control, and comes back to it once they let go. The marked wall or rail is lit.
- In the exam the Blocker's guard holds against light hits and the Brute's plating nearly does, so each asks for what its card says. Progress is saved stage by stage; the course pays 300 volts once, as the lesson did.
- A click on a stick is now called that ("Click L stick") on a controller, in the line at the bottom of the screen too.
- Fixed: the ring that warns of a heavy blow opened and faded instead of closing, and was lost on the red plaza. It now closes round the attacker onto a thin still ring and is shut when a parry is perfect; it is white for as long as a parry counts. The same in every match. No timing changed.
- Fixed: the distance marker could lie over the card; Escape did nothing on the first question once its answers were there; the card was too tall in small windows.
- Timing: nothing changed outside the course. Inside it the first swing comes 0.5 s after your turn begins, then every 2.3 s at half speed. The exam's Blocker rests 0.8 s and its Brute 1.2 s between two blows.

## Lesson, story, bigger arenas and repaired skaters (branch `claude/gameplay-overhaul`)

- Learn the moves: 18 steps with a sparring partner. Offered once to new players.
- Story: 12 chapters over the four arenas with six kinds of foe and four bosses. See GAMEPLAY.md.
- Arenas are 136 m square; they were 95 m. Each has a ring road and four new districts outside it, with a landmark in every corner, 18 more loot spots and a 21 or 22 gate tour. See GAMEPLAY.md.
- Timing: matches last 240 s (210 before). The zone now waits 60 s, then closes from 98 m to 42 m over 150 s; before it closed from 66 m to 22 m from the start. No attack timings changed for players. Story foes wind up blows slower than players, brutes slowest; the lesson's partner swings at half speed.
- Timing: on keys, F and a way to go pressed within 0.26 s of each other, in either order, start a powerslide; before, F had to be down first. F by itself always guards, also in a curve or while the view turns.
- Timing: Rooftop post runs 13 gates with a par of 40 s (9 gates, 60 s). Paint the mountain has 250 s on the clock (220): on the bigger arena a bot that chases tags ran out of time twice as often.
- Fixed: rolling across the low edge of a ramp, or up a kerb, threw the skater up to 26 m into the air, about once every 2.5 skater-minutes. A ramp that ends at a deck threw anything between about its true rate and twice that; it now throws the same every time.
- Timing: ramps throw harder at cruising speed. Ramps that end at a deck throw as high as they used to on average. Kickers and sloped roofs throw higher than in any earlier build: a kicker 1.9 m high and 14.4 m far (1.1 m and 12.1 m), a shrine hall roof up to 6.7 m (4.1 m). Boost jumps are unchanged. `AIR.rampPop` in `src/core/config.js` sets it.
- Timing: a straight climb up a wall that is stopped by a deck overhead lets go after 0.15 s; before, the skater hung there for up to 1.6 s.
- Harbor: straight up the ship ramp at cruising speed takes you over the old ship to the second freighter every time. The long warehouse roof reaches 2.5 m further, so the gap to the cold store is 2.5 m.
- Shrine: the gatehouse ramp is longer and flatter and lands you on the path, short of the great torii. The inner slopes of the side halls are a little flatter.
- District: the signal gantry over the train hangs at 13 m, clear of every jump off the train's ramps. Most straight runs used to hit it.
- Fixed: a vault onto a roof close under a deck counted as Ramp air.
- Fixed: two rails just too far apart to link did link at speed, with a jump sideways.
- Drones never set off for a spot more than 42 m from everybody who may chase them while there is a nearer one; on the bigger arenas they used to turn up 100 m away. They climb over buildings instead of flying through them. Rings and the crown are laid where the closing zone will still be when the rush ends.
- Pickups outside the picture are no longer drawn, and lighter models stand in from 15 m on. A match now peaks at about 265,000 to 292,000 triangles; it was up to 310,000.
- Story and lesson after review: crews ease off after a failed try, paint as one, leave pickups and their own drones alone and roll in within sight; tags count in the turf chapter only; plating stays off while its wearer is being hit; a lost chapter pays only for what was done; the lesson's partner stands in reach, any step can be skipped by key, and its card and marker no longer cover each other.
- Story: standing still on a roof no longer wins Last boat, since a foe is brought up to whoever nobody can roll to for 6 s. Foes roll in within plain sight, also of a player at a wall. Failed tries are remembered in the save until the chapter is won. A lost chapter gets no closing bonus for health and time. In the turf chapter the crew goes by whoever holds the most tags, on one clock.
- With a wall close behind the skater the camera rises above them and looks down; it used to sit inside the wall. The starter bat stands beside the opening view, no longer in front of it.
- Health bars of foes out of view wait one below the other at the edge of the window, clear of the bag and the marker. A boss's shout is one smaller line under its bar. Menu screens open at their top and fit short windows better.
- Online: a guest whose game cannot read the host's packets leaves with a message and can play on without reloading; the host is told when a friend has a different version.
- Skaters: skin weights repaired, with new collarbone, forearm and finger bones, so shoulders and elbows bend cleanly and hands close round weapons.
- Menus use the game's own dropdowns.
- Online protocol is now 4: everyone in a room needs this version.

## Snappier movement and rushes (branch `claude/gameplay-overhaul`)

- Steering points where you want to go, relative to the camera, on keys and stick. The mouse and right stick turn the camera freely. Classic steering is still in the menu.
- Timing, at cruising speed for Vale: turn 90 degrees 550 to 167 ms; turn round 1,700 to 17 ms; standing to 12 m/s 400 to 200 ms. Letting go now rolls to a stop in 1.2 s; it was 1.8 s. Braking is unchanged.
- Boost, wall kicks, rail jumps and swings with nobody in reach go where the stick points. Coyote time 0.11 to 0.13 s, jump buffer 0.13 to 0.16 s. No attack timings changed.
- Controller: signature is now the left stick click, shockwave D-pad up, swap D-pad down. Hints on screen name the buttons of what you are holding.
- Rushes: drones to smash, rings to race through and a crown to hold. See GAMEPLAY.md.
- Bots defend against any attacker, not only the rival they are chasing. Bot matches are about a quarter longer and score more.
- Online protocol is now 2: everyone in a room needs this version.
- Fixed: at time-out a rival could end up with more points than the winner.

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
