# Gameplay

All numbers are in `src/core/config.js`; per-skater multipliers are in `src/characters/profiles.js`; attack timing is in `src/combat/moves.js`.

## Controls

| Action | Keyboard / mouse | Gamepad (standard layout) |
| --- | --- | --- |
| Steer | A / D, arrows or mouse | Left stick, camera-relative |
| Push / boost | W / Shift | Full stick / RT |
| Brake and guard | S | LT |
| Powerslide | S + A or D, release S for a burst | LT + stick |
| Quick reverse | S, S | Flick stick backwards |
| Jump / air dash | Space / Space again | A |
| Wallride | Touch a wall in the air, hold Space near one, or boost into one | Same |
| Climb | Steer into the wall | Same |
| Wall kick | Release Space, or press it if hands-free | A |
| Rail transfer | Space + A or D | A + stick |
| Light / heavy | Click or Z / right click or X (hold to charge) | X / Y |
| Dodge / parry | C / F | B / LB |
| Shockwave / signature | Q / R | D-pad down / D-pad up |
| Weapon, recall ring | E | RB |
| Lock on / pause | Tab / Esc | R3 / Start |

## Movement

Velocity is stored separately from heading. Grip pulls one toward the other, so turns redirect speed. Speed above the current target fades slowly, so tricks stay fast.

- **District:** 95 m square. A plaza for fighting, an overpass above it, ten rooftops from 3 to 15 m, two wall-kick alleys, hanging billboards, and banks round the whole edge that roll straight into a wallride.
- **Launch pads:** blue discs throw you along a fixed arc to a roof. Steering is ignored until you land; an air dash breaks out.
- **Long line:** tower crown, cable, ride wall, cable, south roofs, in one grind.
- **Walls:** momentum continues on the wall in two dimensions. Head-on speed becomes climb, and riding down becomes ground speed. A different wall before landing is a chain, which adds speed and refreshes the timer.
- **Over the top:** the perimeter pops you off its lip, slabs start a grind, decks vault you on top.
- **Flow (x1 to x5):** each different trick raises top speed and power gain. Repeating the same trick does not. It fades on flat ground.
- **Forgiveness:** 0.11 s coyote time, 0.13 s jump buffer, variable jump height.

## Ways to win

- **Last standing:** the zone closes to a 22 m radius over 150 s; the match ends at 210 s.
- **Turf:** touch a tag to claim it (+30 power, +10 HP). Hold five of seven for 12 s to win. Two tags are on ride walls and need a wallride. Tags free up when their owner is knocked out.
- **Practice run:** follow the green light through 13 gates. The best lap is kept until the page closes.

## Combat

Attacks have windup, contact and recovery. An attack near a target lunges to it, matches its speed, and gives your entry speed back afterwards.

| Situation | Attack |
| --- | --- |
| Light x3 | String with a different third hit per skater |
| Light while steering | Wide hook |
| Light while boosting | Shoulder check |
| Light during or just after a powerslide | Slide wave (ranged) |
| Light after a wall kick | Elbow |
| Light x2 then heavy, or S + heavy | Launcher; jump on hit to follow |
| Light in the air | Juggle, fourth hit spikes |
| Heavy in the air | Dive kick, or ground slam if it misses |
| Heavy on a stunned rival under 22 HP | Finisher |
| Attack after a parry or slip | Counter |

- Parry window 0.15 s; the first 0.075 s is perfect.
- Any landed hit can be cancelled by jump; dodge cancels anything for 15 power.
- Six hits in one string lets the victim burst free, which prevents stun locks.
- Heavy knockback into a wall splats. Jump or dodge just after hitting the floor techs.
- Speed above 14 m/s adds up to 40% damage.
- Bat: 8 connecting swings, right click for a chargeable home run. Boomerang: 8 throws, E recalls early, catching it restores power.

## Bots

Bots fill in the same intent object as a player. Kiri rushes, Bo trades, Juno flanks, Vale jumps. One bot attacks the player at a time, two on hard. They follow a route map over roofs, ramps and pads, and gang up on a skater about to win on turf. Add `?difficulty=easy` or `?difficulty=hard` to the file address until the menu has a choice.

## Differences from the original PRD

| PRD | Now | Why |
| --- | --- | --- |
| Speed adds knockback only | Also up to 40% damage | Handoff asks for momentum-based damage |
| E is the signature ability | R is signature, E is weapons | Weapons came later and already used E |
| Wallride on marked strips | Any wall, automatic in the air | Fluid travel |
| Cruise 14, boost 22, jump 7 | 12 / 15.5 / 23, jump 8.9 with stronger gravity | Snappier, less floaty |

Air Gear and Shinobi Striker informed ideas only (automatic wall attach, wall chaining, braking as an attack, stacked city levels round a landmark, launch devices, territory and course contests). The PRD requires original IP, so do not use their names or terms.
