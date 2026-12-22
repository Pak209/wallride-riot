# Changelog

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
