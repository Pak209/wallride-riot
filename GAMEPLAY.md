# Gameplay

All numbers are in `src/core/config.js`; per-skater multipliers are in `src/characters/profiles.js`; attack timing is in `src/combat/moves.js`.

The skates are called **Kick Coils**: boots with a frame, wheels and a small rocket motor in the heel. On screen, "Coils" for short.

## Controls

| Action                                                | Keyboard / mouse                                                                                           | Gamepad (standard layout)                                          |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Skate                                                 | W A S D, relative to the camera                                                                            | Left stick                                                         |
| Look                                                  | Mouse                                                                                                      | Right stick                                                        |
| Stop                                                  | Let go                                                                                                     | Let go                                                             |
| Boost                                                 | Shift                                                                                                      | RT                                                                 |
| Brake and guard                                       | Hold F                                                                                                     | LT                                                                 |
| Powerslide                                            | F + a direction key pressed together (within a quarter of a second), release F for a burst; F alone guards | LT + stick                                                         |
| Quick turn                                            | Press the opposite way                                                                                     | Flick stick backwards                                              |
| Jump / air dash                                       | Space / Space again                                                                                        | A                                                                  |
| Wallride                                              | Touch a wall in the air, hold Space near one, or boost into one                                            | Same                                                               |
| Climb                                                 | Skate into the wall                                                                                        | Same                                                               |
| Wall kick                                             | Release Space, or press it if hands-free                                                                   | A                                                                  |
| Rail transfer                                         | Space + a direction                                                                                        | A + stick                                                          |
| Light / heavy                                         | Click or Z / right click or X (hold to charge)                                                             | X / Y                                                              |
| Dodge / parry                                         | C / tap F                                                                                                  | B / LB                                                             |
| Shockwave / signature                                 | Q / R                                                                                                      | D-pad up / left stick click                                        |
| Boosted jump                                          | Hold Shift + Space                                                                                         | RT + A, held                                                       |
| Use weapon, recall ring                               | E                                                                                                          | RB                                                                 |
| Pick weapon (again to put away) / next                | 1 2 3 / wheel                                                                                              | - / D-pad left                                                     |
| Use power-up                                          | 4 5                                                                                                        | D-pad right                                                        |
| Trick in the air (on the ground: hop into one)        | B and a direction                                                                                          | LT and a direction, in the air                                     |
| Swap with the ground / drop / bag                     | V / G / Esc                                                                                                | D-pad down / - / Start                                             |
| Lock on / pause                                       | Tab / Esc                                                                                                  | Right stick click / Start (or Select, outside the training course) |
| Auto-skate to the locked foe                          | T                                                                                                          | Hold the right stick down                                          |
| Training course: show the move again / skip the drill | H / Enter                                                                                                  | Select / Start, then Y                                             |

Classic steering (A and D turn the skater, S brakes, S S reverses) and camera speed are under Controls & credits in the menu and the pause screen. With a wall close behind you the camera goes round you, and only rises above you where there is no room beside you either.

## Touch

On a phone or tablet the game shows its own controls, for a screen held sideways; held upright it pauses and asks to be turned. They are gone as soon as a key, a mouse or a controller is used, and back at the next touch. The buttons bear symbols; their names show during the training course. Three of them do two things: a tap counts when the thumb lifts, a hold after 0.17 s (`hold` in `TOUCH`). Otherwise all rules and timings are those of a controller.

| Action                                               | Touch                                                                                          |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Skate                                                | Left thumb: the stick is where it lands, on the left two fifths of the screen, and comes along |
| Look                                                 | Drag on any empty place on the right, or on from a button, out to where there are none         |
| Light and heavy blow                                 | Tap Attack (the big one), hold it for a heavy blow and on to charge                            |
| Dodge, boost                                         | Tap Dash, hold it                                                                              |
| Jump                                                 | Jump; press it again in the air to dash                                                        |
| Parry and guard                                      | Tap Guard to parry, hold it to guard                                                           |
| Powerslide                                           | Guard while the left thumb steers, let go to burst                                             |
| Boosted jump                                         | Hold Dash and slide on to Jump                                                                 |
| Launcher                                             | Hold Guard and slide on to Attack                                                              |
| Wallride, wall kick                                  | Hold Jump near a wall, let go to kick off                                                      |
| Signature, shockwave                                 | Tap Special, hold it for the shockwave                                                         |
| Use weapon, recall ring                              | The button with its picture, there while a weapon is in the hand                               |
| Trick                                                | Trick, with the left thumb for which one; the button is there in the air, and always in a jam  |
| Pick a weapon, use a power-up                        | Tap its slot at the top right                                                                  |
| Swap with the ground                                 | Swap, there only while something lies in reach                                                 |
| Auto-skate                                           | Hold Lock: to the foe locked on or nearest. In town the arrow in its place: to the marker      |
| Doors and people in town                             | The big button turns yellow and opens or talks                                                 |
| Map of the town                                      | Tap the radar; a tap anywhere closes it                                                        |
| Lock on, pause                                       | Lock, the button in the top right corner                                                       |
| Training course: show the move again, skip the drill | Replay and Skip on the card                                                                    |

Putting a weapon down (G) is in the bag on the pause screen. Codes for a room: Copy code copies; to paste, tap the field, tap it again and choose Paste. Sizes and timings are `TOUCH` in `src/core/config.js`.

### Slides

Without lifting, one thumb slides from button to button, and each one it comes to does its move. A step waits until the one before lets it (a blow lands first, a jump leaves the ground first), so a quick swipe loses nothing. Being hit ends the slide, and so does Guard or Dash under another finger. After a launcher the jump comes only if it hit somebody. A white line follows the thumb, and the move is named beside it. These are the same moves a controller has, with the same costs and timings.

| Slide                       | What comes of it                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------ |
| Guard, Attack               | Launcher                                                                             |
| Guard, Attack, Jump, Attack | Launcher, up after them, and a blow in the air                                       |
| Jump, Attack                | Dive kick                                                                            |
| Attack, Jump                | A blow, and out of it with a hop; on to Attack for a dive kick                       |
| Attack, Dash                | A blow, then a dodge away on the rocket                                              |
| Attack, Special             | A blow, then the signature                                                           |
| Dash, Attack                | Flicked: a dodge and a blow, a counter if something missed you. Held first: a charge |
| Dash, Jump                  | Boosted jump, once it is won                                                         |
| Jump, Dash                  | Air dash, once it is won                                                             |
| Guard, Dash                 | A dodge out of the guard                                                             |
| Jump, Trick                 | A trick as soon as there is air under the wheels                                     |

A button that is only shot across does not count: the thumb has to slow down, turn or stay on it for 0.035 s. While a slide runs the camera stays on whoever the blows are for. "Perfect" means that a step was asked for within 0.1 s of the moment it could come; it is praise and changes nothing. With a style of your own, Attack, Guard is its move and Attack once more its finisher (see Fighting styles).

Settings on the pause screen, under Controls & credits: Buttons for the right or the left thumb, and Slides normal, easy (a shorter way is enough), strict or off. Music (on, quiet, off) is there on every device.

Lock, Auto, Swap and Pause take no part. The training course draws the way over the buttons and numbers them.

## Earned moves

A new skater can skate, jump, fight, guard, do tricks and ride a wall for about a second. Seven moves are won from rival crews in the story. Beat the boss and the move is yours, with a short drill to try it.

| Move                | Won from                   | Before                            | After                              |
| ------------------- | -------------------------- | --------------------------------- | ---------------------------------- |
| Full boost          | Night Shift, Rook          | push 13 m/s, boost 17 m/s         | push 15.5 m/s, boost 23 m/s        |
| Boosted jump        | Level Zero, Attic          | none                              | about 8 m up                       |
| Long wall ride      | Low Tide, Old Sump         | 1 s, some 3 m up, little steering | 1.6 s, up to the roof              |
| Rail speed and hops | Last Train, Conductor Vane | 13 m/s, no hop                    | 17 m/s, hops from rail to rail     |
| Air dash            | Recess, Hopscotch          | none                              | one in each jump                   |
| Highest speed       | Floodlight, Encore         | 22 m/s                            | 36 m/s                             |
| Second dash         | Iron Crown, Magnus         | one in each jump                  | two in each jump, for every skater |

- **Wall launch** comes at level 2 of your best skater; White Bell has no move to give.
- A save from before keeps the moves it had by level.
- A press for a move you lack says how to get it.
- Skills and parts that improve a move give nothing until it is won, and such a skill cannot be learnt before.
- Crews know their own move and those of the crews before them. Rivals in open matches and Coil Duels know what you know.
- Online everybody brings what they have won, also in rooms with even numbers. The lobby shows how many moves each player has.

## Fighting styles

Each skater has a move nobody else has, in three tiers. A level opens a tier, a challenge in a fight wins it; the challenge shows at the start of a fight and under the portrait in town. Any fight counts, online too.

The move is **light blow, then Guard once it has landed**; the finisher is Attack after that. After a blow that missed, Guard is a parry as ever. A style move costs no power, can be parried, and does no more damage than the blows it stands in for.

| Tier | Level | Challenge                                                | What it brings                     |
| ---- | ----- | -------------------------------------------------------- | ---------------------------------- |
| 1    | 5     | Launch a rival and hit them in the air, 3 times          | The move; double flips and spins   |
| 2    | 12    | Land the style move 5 times without being hit in between | One of two paths; an own trick     |
| 3    | 20    | Win a fight in which the style move landed 8 times       | The finisher; own trick off a wall |

| Skater | Tier 1      | Tier 2: one of two         | Tier 3        | Own trick  |
| ------ | ----------- | -------------------------- | ------------- | ---------- |
| Kiri   | Slip behind | Lightning or Slip          | Short circuit | Live wire  |
| Bo     | Shoulder in | Wrecking ball or Iron wall | Demolition    | Cannonball |
| Juno   | Lift off    | Whirlwind or Feather       | Skyfall       | Moonwheel  |
| Vale   | Fake out    | Showstopper or Smoke       | Curtain call  | Encore     |

The path is chosen in the Skills tab; changing it after tier 2 is won costs 300 volts. For a double press the same trick again in the air, for the own trick the grab twice.

## Movement

Velocity is stored separately from heading. Grip pulls one toward the other, so turns redirect speed. Speed above the current target fades slowly, so tricks stay fast.

- **District:** 136 m square. A plaza for fighting, an overpass above it, ten rooftops from 3 to 15 m, two wall-kick alleys, hanging billboards, and banks round the whole edge that roll straight into a wallride. Outside the ring road: a skyline roof run, an elevated expressway, a night market, and a train yard with a parking deck.
- **Launch pads:** blue discs throw you along a fixed arc to a roof. Steering is ignored until you land; an air dash breaks out.
- **Long line:** tower crown, cable, ride wall, cable, south roofs, in one grind.
- **Walls:** momentum continues on the wall in two dimensions. Head-on speed becomes climb, and riding down becomes ground speed. A different wall before landing is a chain, which adds speed and refreshes the timer.
- **Over the top:** the perimeter pops you off its lip, slabs start a grind, decks vault you on top.
- **Ramps:** at cruising speed a ramp throws you up at 1.5 times its slope times your speed, easing to 1.18 times at boost speed. Going faster never throws you lower. Ride over the top and it is the same every time; clipping the foot or side can give less. Rolling across a ramp's low edge or up a kerb is a step, not a launch.
- **Rails:** a grind carries on to another rail whose end is within 3.4 m of the one you leave and roughly ahead.
- **Flow (x1 to x5):** each different trick raises top speed and power gain. Repeating the same trick does not. It fades on flat ground.
- **Forgiveness:** 0.13 s coyote time, 0.16 s jump buffer, variable jump height.

- **Weight:** a skater takes a moment to get going, and at full speed a hard turn or an about-turn costs a part of it. In the air you go where you jumped, and can bend that only a little. A landing from more than about 4 m takes speed, up to half of it; a clean trick rolls most of that off, and so does a slope down. From 23 m and more it floors you, unless a trick rolls it off.
- **Lift:** three different tricks landed in a row (left and right count as one). See Getting up.
- **Rocket fuel:** boost and the boosted jump burn it; the blue bar under your health, and the ring round Dash on a phone. A new skater has 2.1 s of boost, 3 s once Night Shift is beaten, and the skill Bigger tank (+50%) and motors add more. It comes back by itself 0.7 s after boosting, and at once from wall rides, grinds, slides, pads and tricks. Run it dry and the rocket is off until a quarter is back. Power is for specials, dodges and the shockwave only.
- **Tricks:** in the air press Trick with a direction. None is a skate grab, forward a front flip, back a backflip, left and right a 360 spin, and the corners are corkscrews (forward) and side flips (back). All but the corkscrew fit into a plain hop. An attack or a dash breaks one off safely; land in the middle of one and you fall and lose the line.
- **Chains:** different tricks without touching the ground, or from one jump to the next while your flow lasts, count as a chain. Landing one pays fuel for each trick, and from the third trick on health as well, except within 5 s of being hit.
- **Boosted jump:** about 8 m, enough for most roofs. Burns 15 rocket fuel, then boost rests for 2.5 s.

## Auto-skate

Locked on, press T (on a controller, hold the right stick down for 0.3 s) and the skater rides to the foe by itself. With nobody locked it takes the nearest foe within 25 m first. It is there for playing with few fingers, on a phone later: the skating is done for you and everything else stays yours.

- **The way.** It follows the route map of the bots at push speed and never boosts along it. It jumps where the way crosses a gap, as high as the gap needs, rolls off a roof where the way leads down, slowing first if it would fly past, and makes a boosted jump only where the way goes up the face of a building. That costs fuel as always; with too little it waits at the foot of the wall for more. A launch pad on its way it uses, the others it goes round.
- **Not a trick.** It takes no rail and no banked wall and starts no trick. It rides a wall only on a climb that the way needs: a boosted jump, or the throw of a launch pad on its route. A wall that a fall or a hop carries it into is glanced off, unless you hold the jump down yourself. Switched on in the middle of a grind, it steps off the rail. Skating by hand stays faster: to within reach of a foe 20 m away it takes 1.13 s from a standing start (pushing by hand 1.08 s), where a hard bot takes 0.75 s and a player who boosts 0.73 s.
- **Yours while it rides:** light and heavy blows, parry, dodge, jump, boost, the weapon and the bag. Holding boost makes it as fast as boosting by hand.
- **It ends** within 4.5 m of the foe and no more than 1.6 m above or below, where a blow closes the rest. It comes in at 6 m/s, so that it rolls out about 2 m short of the foe if you press nothing; a foe who skates off is followed at full speed. It also ends when the lock is lost or let go; with T again; and at once when you steer, brake or hold the guard, or are staggered or knocked down. A direction that was held already when it went on does not count until you let it go or change it.
- **Giving up.** After 6 s without getting nearer it stops and tells you ("No way through"). A foe who skates off is not that: chasing counts as getting nearer.
- While it rides the lock holds to 45 m instead of 25 m, because the way may lead round a block.
- Bots do not use it. Online the match itself steers it, so the host and a guest's own picture steer alike.

Its numbers are `AUTO` in `src/core/config.js`.

## Items

| Weapon         | Range      | Damage                    | Uses |
| -------------- | ---------- | ------------------------- | ---- |
| Shock knuckles | 2.9 m      | 25, heavy 34              | 10   |
| Bat            | 4.9 m      | 19, heavy 24              | 8    |
| Street stick   | 6 m        | 14, heavy 18 and launches | 11   |
| Boomerang      | about 15 m | 10 each way               | 8    |
| Slingshot      | 34 m       | 7                         | 14   |

| Tier      | Damage | Power-up strength |
| --------- | ------ | ----------------- |
| Common    | x1     | x1                |
| Uncommon  | x1.12  | x1.15             |
| Rare      | x1.25  | x1.35             |
| Epic      | x1.4   | x1.6              |
| Legendary | x1.6   | x2                |

- **Power-ups:** First aid (30 HP), Energy can (60 power, a full rocket tank and a refill), Turbo wheels (faster, free boost), Shell (soaks 30), Power tape (30% more damage).
- **Bag:** slot 1 is your own weapon, 2 and 3 hold found weapons, 4 and 5 hold power-ups. A better copy replaces a worse one by itself. When full, hold V to swap.
- **Where:** beams mark loot. Street spots are mostly Common; the tower crown is Rare or better.

## Score

Tricks build a line, shown under the score, multiplied by flow. It is banked after a few calm seconds on the ground and lost if you are knocked down. Hits, combos, parries, knockouts and tags pay at once. Health, time and winning pay at the end. Grades: C 3,000, B 7,000, A 13,000, S 22,000, S+ 35,000.

## Progress

- A match pays 1 volt per 100 points, 25 per knockout and 120 for a win, plus XP for the skater you used. Practice pays nothing.
- Level 2 comes after about one match, 5 after 6, 8 after 15 and 20 after 80.
- Each level gives that skater one skill point. Skills open in order within a branch.
- From level 2 each level also gives that skater one stat point, 20 in all at level 21. A stat holds ten, so the points fill half of the sheet. Points can be taken back and moved between matches as often as you like, for nothing:

| Stat    | One point                                       | Ten points                    |
| ------- | ----------------------------------------------- | ----------------------------- |
| Health  | 2 more health                                   | 20 more health                |
| Speed   | 0.8% more top speed, 2% more push               | 8% and 20%                    |
| Attack  | 2.5% more damage                                | 25% more damage               |
| Defense | 1.8% less damage taken, 2% harder to knock away | 18% less, 20% harder to shift |

- Online everybody has all 20 points, in even rooms and others. Your own lie where you put them; those you have not got or used yet go round evenly. Bots there have 20 as well.
- Rivals in open matches and Coil Duels have as many points as your skater has by level, not where you put yours. Crews in the story have none.
- The shop sells weapons, weapon tiers, common Kick Coils parts, finishes, trails and knockout bursts. Some cosmetics come only from skills.
- Rivals carry weapons near your own weapon's tier and gain a little health and damage as you level.

- After the third skill, each branch splits into two specialist paths. A skater follows one of the two; leaving it costs 300 volts and returns its points. Ride: Skywalker or Rail runner. Fight: Breaker or Counter. Gear: Arsenal or Chemist. Each skater's own branch has two as well. The top level is 100.
- Looks: finishes, trails, knockout bursts, auras, hit colours and titles. Owned finishes, trails, bursts and auras can be made Deluxe, then Ultra. Looks never change play.

## Gadgets

One each, chosen in the locker. Tricks charge it, 11 different ones or so; waiting does not. Swap sets it down when there is nothing to swap. One out at a time, no damage.

| Gadget          | What it does                                                                        | Stays | Way round it                                                      |
| --------------- | ----------------------------------------------------------------------------------- | ----- | ----------------------------------------------------------------- |
| **Pop-up ramp** | Opens 3 m ahead and throws whoever skates over it about 4 m up, you too             | 9 s   | Skate past it, or use it                                          |
| **Decoy**       | A copy of you skates on. Locks on you are lost and bots chase it until they hit it  | 6 s   | It flickers and has no shadow; any blow breaks it, for 120 points |
| **Rail clamp**  | Sits on a rail in reach. The next rival to grind past is thrown off, for 120 points | 16 s  | Hop over it: its lamp is red, green to your own side              |

They are not in the town, jams, the training course or the hands of story crews.

## Coil Duels

Skates have four slots: wheels, frame, motor and boots. Street parts fill them at first; everybody has those and nobody can lose them. The other twelve each trade a strength for a weakness. Fit them in the locker's Workshop. A part is a thing: one copy fits one skater.

| Slot   | In the shop                                                                                                                                | Only to be won                                                                         |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Wheels | **Glass slicks** top speed +5%, grip −18%. **Gecko wheels** wall ride +25%, push +6%, top speed −2%                                        | **Black tar** grip +30%, push +15%, top speed −3%                                      |
| Frame  | **Bird bone** push +12%, boosted jump +5%, health −8. **Girder** health +6, footing +15%, push −15%, top speed −3%                         | **Tramline** rail speed +15%, rail and line power +30%, footing +10%, boosted jump −4% |
| Motor  | **Jet motor** boost speed +7%, tank +20%, fuel burnt +30%. **Cold motor** boost rests 0.8 s less, tank refills 35% faster, boost speed −3% | **Thunderhead** boost speed +12%, tank +25%, boost rests 0.4 s less, grip −10%         |
| Boots  | **Spring boots** boosted jump +10%, footing −12%. **Anvil boots** air damage +20%, footing +12%, boosted jump −6%                          | **Cloudstep** one more air dash, air damage +10%, footing −15%                         |

Footing is how hard you are to knock away.

- **The table:** three rivals dare you: Easy, Even and Hard. Each bets a part off its own skates. They stay the same until a duel is over. How good they are goes by your level.
- **Your bet:** spare parts only, two at most. A rare part asks for a rare one or two common ones.
- **The duel:** one against one on the rival's ground, first to two rounds. Both start each round fresh. A round lasts 90 s; then whoever has the larger share of health left takes it. The ring closes from 15 s on.
- **After it:** the winner has all the parts. Giving up or closing the game loses the bet. Score, volts and XP are paid as in any match.
- A new save has two spare parts, Jet motor and Spring boots. Frames bought before have become parts: Jet, Spring, Cool and Climber frames are now Jet motor, Spring boots, Cold motor and Gecko wheels.
- Parts work in matches, the story and online, unless a room is set to even. Bets are against bots only.

### Districts, emblem and relics

The table has two more pages, Districts and Emblem.

- **Wards:** the eight crews hold 19 wards. Win a Coil Duel against one of a crew's three and the ward is yours: your emblem hangs there in town and on the map. No parts are bet, and losing costs nothing. It pays 120 volts times the crew's tier, once. A crew that does not let you in yet keeps its wards shut.
- **Defending:** with two wards or more, after every third finished duel a crew comes for one it used to hold. They take turns. It waits until you skate for it: win and it stays yours (+150 volts), lose or leave and it is theirs again.
- **Emblem:** ten signs, eight colours, and a frame from each relic.
- **Relics:** Neon Rook, Old Sump, Sister Kaze and Magnus each keep a piece of Pair Zero, the Coils Dez built before the first eight. Beat the boss in the story and hold all wards of the crew, and they skate for it. Each pays 600 volts and a frame.
- **Pair Zero:** with all four, Dez puts the pair together and skates the last duel in it. It pays 2,500 volts, gold Coils, a gold frame and a title.
- A test bot wins nearly all wards, about 60% of the relics and about 45% of the last duel, at any level: how good rivals are goes by your level alone.

## Training course

A new player starts with the intro and then the first chapter, in which Dez says what to press ("Let them come"), or goes to town first. The full course is at the Training hall. It runs in the Night district, in six stages: Rolling, Street lines, Attack, Defence, Power and gear, and the Exam; 22 drills and three exam fights in all.

A hologram guide, Dez, shows each move first, with the same controls a player has: in front of you for skating, at the marked wall, tag or rail, and on a hologram enemy for fighting. The card on the left lights each key or button as he presses it, named for whatever is held, and says whether to watch or whether it is your turn. While he shows a move the camera turns to him. It is yours at the first touch, and turns back once you have let go: after half a second while you are to watch, at his next showing when it is your turn. A small twitch of the mouse does not count. The wall or rail of a drill is lit in blue. H shows the move again (Select on a controller), and says so if there is no room for it where you stand. Air dash, Weapon and Parry are asked for twice; the card counts them. Dez passes through you and can neither hurt you nor be hurt, and doing the move yourself counts at any moment, also while he is still showing it.

The hologram enemies stand still, guard, or swing at half speed; one that ends up out of reach is brought back. Pickups are cleared away. The exam is a Rookie, a Blocker and a Brute that fight back. The Blocker's guard stops light hits from the front, even while it swings: use a charged heavy, get behind it, or hit it as it recovers. Light hits barely crack the Brute's plating; one charged heavy or a parry breaks it. Nobody can be knocked out in the course. Enter skips a drill (Start, then Y on a controller; the pause screen has the same button).

Progress is kept at the end of each stage, skipped drills included. The hall then offers to carry on at the next stage or at an earlier one. Finishing pays 300 volts once.

## Kagari Ward

The game opens in the town, and there is no menu: whatever there is to do is a place to skate to. Any key, click or button starts it. Nobody can be hurt there and nothing runs out. E (RB on a controller) opens the door, machine or friend you stand at; the line at the bottom names it.

| Where                                                                                                       | What                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Four gates at the ends of the avenues                                                                       | an open match in that open-air arena, at once                             |
| Kagari Dome (Stadium Quarter), Parking (Concrete Yards), Playhouse (Candy Hill), Underground (Canal Market) | an open match inside that building, at once                               |
| The gold star beside a gate                                                                                 | the next chapter of the story                                             |
| Practice yard                                                                                               | a sparring partner and the gate tour, in the arena of the last open match |
| A friend on the street                                                                                      | a word, or changing places: that is how to change skater                  |
| Dez's garage, Coil Duels den, Training hall, Friends' arcade                                                | story map, Coil Duels, training course, rooms                             |
| All-night store, Coil workshop, Boutique, Pagoda of forms                                                   | shop, Kick Coils parts, looks and loadout, skills                         |
| Lantern noodles                                                                                             | 25 volts: the marker leads to a capsule you have not found                |
| Drinks machines                                                                                             | 10 volts: turbo wheels for 10 s                                           |

- **Getting up:** a wall throws a new skater off after a second, some 3 m up. There are two ways to a roof. **Win the moves:** with the long wall ride a full tank climbs about 11 m, and the boosted jump saves fuel. **Or land a combo:** three different tricks in a row give **Lift** for 9 seconds, and the next wall can be ridden to the top of anything up to about 9 m, for free. Roofs step up from one to the next and cables join them. Some of the 140 capsules need neither.
- **Five spires:** the Needle and the Crown (the Glass Mile), the Beacon (the Campus), Comet Tower (Arcadia) and the Stack (the Foundry). Terraces wind up round each, 7 m apart. With Lift on every terrace a new skater can get to the top; with the moves it takes fuel. On top lies rare loot, once: 750 volts and the Skyline aura, the Aurora trail, or Cloudstep, Thunderhead or Tramline. Mind the way down: from a spire only a clean trick saves you from a fall.
- **Wards:** the old town lies in the middle; eight more surround it, joined by the avenues, a ring street and a ring road along the outer wall. A cable, bridge or pad leads up to most of what is high.
- **Capsules:** 60, mostly on roofs, a few in odd corners. White pays 40 volts, blue 80, gold 160; three also hold a Kick Coils part (twice the volts if you cannot take it). Each opens once per save. All 60 pay 1500 volts and the Prism trail.
- **Finding things:** each place has a sign over it. The radar shows what is within 42 m, with the next chapter and arenas nearer than 110 m at its rim; M (Select) opens the whole map, and the town goes on behind it.
- Esc pauses: bag, steering, camera and the list of controls.
- The marker shows the way to the next chapter, and the way to a capsule after a bowl of noodles.
- Leaving a match or a page brings you back to the door you went in by.

## Story

**Intro:** you deliver one last parcel on plain skates, three of the Night Shift stop you, you get away to Dez's garage, and Dez straps the first Kick Coils on you. It takes about a minute, cannot be lost, and can be skipped from the pause screen. Who went to town first gets it at the first chapter. The Intro button on the Story page plays it again.

Twenty chapters for eight crews, opened one after the other. The last of each crew is a boss. Before its first chapter a card shows a crew's sign, ground, boss and move.

**Turf:** in town each crew holds wards of its own. Its banners hang there, the large map shows the ground in its colour, and you are told whose it is as you come in. Once its boss is beaten the banners are crossed out.

| Arena              | Crew        | Chapters                                                                                   |
| ------------------ | ----------- | ------------------------------------------------------------------------------------------ |
| Night district     | Night Shift | waves of rookies; a 13-gate parcel run against the clock, ending on the skyline; Neon Rook |
| Kagari Parking     | Level Zero  | a 12-gate race up the ramps to the top deck; Attic                                         |
| Storm drain        | Low Tide    | smash five drones; break a line of blockers; Old Sump                                      |
| Kagari Underground | Last Train  | a 12-gate race along the line; Conductor Vane                                              |
| Cloud shrine       | White Bell  | hold five tags; keep the crown for 32 s; Sister Kaze                                       |
| Kagari Playhouse   | Recess      | hold five tags for 12 s; Hopscotch                                                         |
| Kagari Dome        | Floodlight  | three mixed waves; Encore                                                                  |
| Iron harbor        | Iron Crown  | three mixed waves; last 90 s; Magnus                                                       |

- **Foes:** rookies; blockers, who guard until hit hard or from behind; slingers, who shoot and back off; flyers, who dive; brutes in plating; aces, who use everything. A crew never hurts its own, takes no pickups, leaves its own drones alone, and paints tags as one: a mate never takes a mate's tag, and their tags count together.
- **They read jabs:** from the second chapter on, after four light blows in a row at the same foe with nothing else between, that foe guards against light blows from the front for about 3 s, and says so. A heavy, a launcher, a style move, a weapon or a blow from behind gets through and ends it. Rivals in open matches do not do this.
- **Plating:** takes 40% off a blow and stops light hits from staggering. Heavies crack it twice as fast, a parry shatters it and stuns for 1.5 s. It grows back after 8 s without a hit. Until half of it is back it flakes off again without a stagger. Light hits it shrugs off do not add up to a burst-free.
- **Harder each chapter:** reaction time 0.42 to 0.17 s, parries 2% to 20%, damage 45% to 66% of a player's, health 70% to 86%, windups 70% to full speed. From chapter 12 two foes press at once. Brutes always wind up slowly, so their blows can be read.
- **Bosses** have about twice the health and change at set points: Rook speeds up and calls rookies, Sump calls help then rages, Kaze takes a shell and a stick, Magnus changes weapon three times.
- **Where they come from:** foes roll in within plain sight, 18 to 23 m away where there is room and 10 to 28 m otherwise, ahead of you if they can. Only a player who is boxed in may get one from further off or out of sight. Stay put where nobody can roll to from the street, and if no foe has got to you for 6 seconds one appears on your level. A foe out of view keeps its health bar at the edge of the screen. Nobody is replaced by a namesake of someone still standing.
- **Tags** count only in Paint the mountain and You are it; in the other chapters they are out of play. The crew goes by the name of whoever holds the most, and its clock runs on when that changes.
- **Help:** each knockout gives back 18 HP, each new wave 50. After a failed try you have 13% more health and hit 7% harder, up to three times; the crew stays as it is; the count is kept until you win the chapter. A lost chapter pays for what you did, with no place prize and no closing bonus for health or time.
- **Stars:** one for finishing, one for the par time (or four knockouts in Last boat), one for ending on half health or more. The first finish of a chapter pays a gift: volts, and a weapon or a look.

## Arenas

All four are 136 m square, twice the area they had. The old layout is the middle; a ring road runs round it, with new blocks, rails, pads and loot outside it.

- **Night district:** rooftops, an overpass and long cables. Rim: a skyline roof run you can leap end to end, an elevated expressway, a night market with a temple, a train yard and a two-level parking deck.
- **Storm drain:** a half-pipe canal between two streets, with bridges. Rim: a dam, pump works, a viaduct and a row of warehouses.
- **Cloud shrine:** a hillside temple with sloped roofs and a pagoda. Rim: a lower garden, a row of roofs, a bell terrace, a long gallery and a torii stairway.
- **Iron harbor:** container stacks under cranes. Rim: a second quay with a freighter, a rail yard, warehouses and tall stacks.

Every side has pads or ramps up from the ring road, each corner has a landmark, and a line of rails runs most of the way round. Two of each arena's seven tags are out on the rim.

## Playing with friends

### The other three

You start as one of four skaters. The other three wait in the quarters further out. Talk to one and they come along: you can skate as them, and take them to the Tag Cup. They are a help at the start; recruits from the crews are stronger.

### Others in town

Opened from the same server, Kagari Ward is shared by up to 20 people. Nobody can hurt or push anybody. Next to somebody the weapon button talks to them: greet, challenge them to one against one, or hide them. Settings, Town, Just me turns it off.

### Quick match

Where there is a game server: Find a match, in the same place. Four skaters, every arena in turn, normal bots, always an even match with the moves you have won. Two players with the same skater: the second gets another one and may change it in the room. After a match Next match leads back to the room; it waits 20 seconds at most for those who still read the report. A seat is kept for 90 seconds for whoever drops out, not for whoever leaves.

Quick matches are a free for all, two against two or three against three. Each against other people changes your **rating**, which starts at 1000 and is apart from cups, ranks and money. Bots do not count, and walking out counts as lost.

### With codes

Choose Play with friends. The host invites each friend with a code and pastes the reply they send back. Up to four players, or six in teams of three; bots can fill open places. In teams each side has every skater at most once. The host picks arena, bot level and Even match, which ignores skills and upgrades but not where you put your stat points. The match goes on while someone pauses. Whoever drops out is played by a bot; they cannot come back into the same match; in a quick match they can. Matches pay volts and XP as usual.

## Rushes

About every 11 s something new appears to chase and fight over, 10 s into the match at the earliest. A 3 s warning comes first, and a marker on the screen shows the way and the distance.

- **Drones (28 s):** three couriers, mostly over the street. They never set off for a spot more than 42 m from everybody who can chase them while there is a nearer one, and they climb over buildings, not through them. Any blow, boomerang or pellet hurts them. A volt drone pays 45 volts, a supply drone a rare or better item, and one in four rushes has a gold drone with 120 volts and double points.
- **Race (32 s):** up to five rings in order. Each gives a push, some turbo, 14 power, 5 XP and points. The first through all of them wins 70 volts and 60 XP. Rings, like the crown, lie where the closing zone will still be at the end of the rush.
- **Crown (24 s):** the holder earns points, 2 volts and 2 XP a second. Any clean hit takes it. Whoever has it at the end wins 60 volts and 50 XP.

Winning a race or the crown fills the power bar and doubles points for 12 s. More points mean more XP and volts. Rivals go for whoever is winning.

## Ways to win

- **Last standing:** the zone waits 60 s, then closes from the whole arena to a 42 m radius (less in the smaller halls) over 150 s; the match ends at 240 s and the best score still rolling wins.
- **Turf:** touch a tag to claim it (+30 power, +10 HP). Hold five of seven for 12 s to win. Two tags are on ride walls and need a wallride. Tags free up when their owner is knocked out.
- **Practice run:** follow the green light through the arena's 21 or 22 gates, a tour of all four sides. The best lap is kept until you change arena or close the page.

## Combat

Attacks have windup, contact and recovery. An attack near a target lunges to it, matches its speed, and gives your entry speed back afterwards.

| Situation                               | Attack                                       |
| --------------------------------------- | -------------------------------------------- |
| Light x3                                | String with a different third hit per skater |
| Light while steering                    | Wide hook                                    |
| Light while boosting                    | Shoulder check                               |
| Light during or just after a powerslide | Slide wave (ranged)                          |
| Light after a wall kick                 | Elbow                                        |
| Light x2 then heavy, or S + heavy       | Launcher; jump on hit to follow              |
| Light in the air                        | Juggle, fourth hit spikes                    |
| Heavy in the air                        | Dive kick, or ground slam if it misses       |
| Heavy on a stunned rival under 22 HP    | Finisher                                     |
| Attack after a parry or slip            | Counter                                      |

- Parry window 0.15 s; the first 0.075 s is perfect. A foe's heavy blow is announced by a red ring that closes round them: tap as it shuts for a perfect parry. It is white for as long as a tap parries at all.
- Any landed hit can be cancelled by jump; dodge cancels anything for 15 power.
- Six hits in one string lets the victim burst free, which prevents stun locks.
- Heavy knockback into a wall splats. Jump or dodge just after hitting the floor techs.
- Speed above 14 m/s adds up to 40% damage.
- With a melee weapon in hand, a grounded heavy becomes its charged swing. E recalls the boomerang early; catching it restores power.

## Bots

Bots fill in the same intent object as a player. Kiri rushes, Bo trades, Juno flanks, Vale jumps. One bot attacks the player at a time, two on hard. They follow a route map over roofs, ramps and pads, and gang up on a skater about to win on turf. Add `?difficulty=easy` or `?difficulty=hard` to the file address until the menu has a choice.

## Differences from the original PRD

| PRD                         | Now                                            | Why                                    |
| --------------------------- | ---------------------------------------------- | -------------------------------------- |
| Speed adds knockback only   | Also up to 40% damage                          | Handoff asks for momentum-based damage |
| E is the signature ability  | R is signature, E is weapons                   | Weapons came later and already used E  |
| Wallride on marked strips   | Any wall, automatic in the air                 | Fluid travel                           |
| Cruise 14, boost 22, jump 7 | 12 / 15.5 / 23, jump 8.9 with stronger gravity | Snappier, less floaty                  |

Air Gear and Shinobi Striker informed ideas only (automatic wall attach, wall chaining, braking as an attack, stacked city levels round a landmark, launch devices, territory and course contests). The PRD requires original IP, so do not use their names or terms.
