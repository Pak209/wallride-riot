# Changelog

## Others in town see a new name and outfit at once

- Who changed their name, skater or outfit while in the shared town kept the old one for everybody else until they came back. Now the others see it within two or three seconds.

## The Playhouse is now the Kagari Old Gym

- The arena that looked like a children's playground is a sports hall that was locked up years ago: brick and concrete, worn court lines, plywood ramps, vaulting boxes, lockers, hoops, steel gantries and a roof with holes on the dusk. Its walls, ramps and rails stand where they did, so it plays the same.
- In town the building is the same old gym, with half a court before the door. The lollipops, the pinwheel and the giant ice cream beside it are gone.
- Candy Hill round it is worn brick now, with cracked slabs and plain shops in place of icing, sweets and toys. The pastel houses stay in Arcadia, the amusement district.
- Recess have a court with a hoop and a lamp on their roof, as in the picture of their hideout.

## Three against three stays light, also with parts and decoys

- With everybody's skates fitted and decoys out, a picture could take 400,000 triangles. A decoy is a light copy now, the Dome's crowd has no backs, and the nearest rival is drawn one step simpler while a picture is too full. Your own skater never changes.
- Escape in the settings closes an open list first, and not the page with it.

## The game is called Skyline Kick

- New name on the title, in the browser's tab, under the iPhone's icon and on the floors and signs, where RIOT is now KICK. Saves are kept.
- The name stands in one file, `src/core/name.js`, so it can be changed again quickly.
- A web search found no game with this name. The closest is Skyline Skaters, a phone game of 2014 about skating over roofs. The official trademark registers have not been checked; that should happen before the App Store page.

## Pick one skater, find the other three

- A new game asks who you are: Kiri, Bo, Juno or Vale. The other three are somewhere in the city, one in each quarter further out: Neon Core, Silk Lanes, Rust Docks and Candy Hill. They show on the round map when you are near, and Your Crew says which quarter.
- Found, they skate with you. You can skate as them, each with their own level, and take them along to the Tag Cup, so there is somebody at your side before the first recruit. They are weaker than any recruit and the bigger crew cups still want recruits.
- Anybody who has played before keeps all four.

## Ready for the internet, not deployed

- The game server can run on its own (`server/main.js`), with files for Docker and steps in `server/HOSTING.md`. The iPhone app gets its address when it is built with `SERVER=https://...`. Nothing has been rented or deployed.
- Names are filtered: no rude words in several languages, also with figures or dots in between, and nobody can call themselves Admin. Such a name becomes Skater.
- In town a name can be reported. Whoever runs the server sees it in the log.

## A shared town

- Whoever opens the game from the same server (`npm run phone`, your own Wi-Fi) is in the same Kagari Ward: you see each other skate, with names and dots on the map, up to 20 in one town.
- Skate up to somebody and talk: five fixed greetings, no free chat, a challenge to a match of one against one in an arena of your own, and hiding somebody you do not want to see.
- Settings has Town: Shared or Just me. Without a server everything is as before.
- One against one is also a quick match and a kind of room now, first to two rounds.

## Online teams and a rating against people

- Two and three a side online: in quick matches from the server and in rooms with friends. Bots fill open places; a mate gets you up again as in the cups. Friends may also play first to two rounds.
- In a team each side has every skater at most once. Places and skaters are chosen in the room.
- A rating for quick matches, apart from cups, ranks and money: it starts at 1000, only what happens against people changes it, and walking out counts as lost. It opens nothing and pays nothing.
- The rating lives in the save, as everything does without accounts, so somebody who edits their save can change theirs. No table of the best should be made from it.
- Packets changed: PROTOCOL is 19. Three a side takes about 40 KB a second for each player, a free for all up to 30.

## Gadgets

- Everybody brings one of three gadgets, chosen in the locker: a pop-up ramp, a decoy or a rail clamp. None of them does damage.
- Only tricks charge it, a repeated one less. Swap (V, D-pad down, and its place on the glass) sets it down whenever there is nothing to swap, so there is no new button.
- One out for each skater, for 6 to 16 seconds. All of them can be seen and got round. Rivals in matches, duels and cups use them too, story crews do not.
- Online: packets changed, PROTOCOL is 18. Everybody brings their own choice.
- Timing: with them, bot matches of the good players last about 10% longer (109 to 119 s), and score more.

## Districts, an emblem and four relics

- Coil Duels have two more pages. On Districts you win the crews' 19 wards, one duel at a time; now and then a crew comes to take one back. On Emblem you make the sign that hangs in your wards, in town and on the map.
- Four bosses keep a piece of Pair Zero, the first Kick Coils. With all four there is a last duel, against Dez. It gives gold Coils, a gold frame and a title, none of them stronger than others.
- Kept to docs/CROSSOVER-LEGAL.md: none of these duels changes anybody but the player. A test checks it.
- `node tools/war-balance.mjs ground` measures how hard they are.

## Parts show on the Kick Coils

- All twelve skate parts can be seen on the skates: wheels, frame, motor and boots, any four together, with a crew's mod as well. Your own, those of the eight duel rivals, and other people's online.
- The workshop brings the camera to the feet and tries a part on before it is fitted.
- They are in the one mesh of what a skater wears, so they cost no draw call, and beyond 12 m they are left out.

## Item pictures show the items

- The ten pictures in the bag, the pause menu and the shop are taken from the 3D models again, now with ink, gloss and glowing coils like the drawn art. The knuckles are the gauntlet one wears, and shield, slingshot and turbo wheels have their real shapes. `node tools/item-art.cjs` makes them anew; a test fails when the models are newer.

## Settings

- A page of its own, from the pause menu: steering, camera speed and music as before, and new ones for camera shake (full, less, off) and difficulty (easy, normal, hard).
- Difficulty now counts for crews too, in the story, the street and the cups: how fast they react, how often they parry, how hard they hit. Normal is as it was. Rewards are the same on each. Online the host's room decides.
- Every key and every button of a controller can be moved, and the seven buttons on a phone's glass can trade places. Two that clash trade places, so no move is ever left without one. Names on the screen and in the course follow.
- Move your save: a line of text takes everything to another device. The save that was there is put aside and can be brought back.
- Timing: nothing changed on normal. Online packets are as before.

## Faces for all 24 crew members, and eight hideouts

- Everybody in the eight crews has a portrait of their own: when they speak, in the Cup hall and beside you as a team mate. Before, they borrowed the face of their body.
- Whoever climbs to a hideout sees it, and what sort of place it is, before the boss's card comes up.
- `tools/import-art.cjs` knows members and hideouts too. The pictures add 2.2 MB to the game's one file.
- Timing: nothing changed.

## Three against three is lighter

- A match of six draws 234,000 to 299,000 triangles at its peak, whatever the arena; it was 324,000 to 468,000. The budget is 300,000.
- Skaters further from the lens are drawn with fewer triangles, in every kind of match. Your own and the nearest other are always whole. Side by side at fighting distance no difference shows.
- Fixed: while the skaters' models were loading, the town left stand-in bodies in the middle of the map, a dozen or more, and every mode went on drawing them. That alone was up to 400 draw calls and 70,000 triangles.
- Timing: nothing changed.

## The stat sheet

- Health, Speed, Attack and Defense for each skater, in a new Stats page of the locker and at the Pagoda of forms. Each level from 2 on gives a point, 20 at most, ten at most in one stat. Moving points is free.
- Saves from before get the points for the levels they have.
- Online everybody has the full 20 points, laid out as each likes.
- Rivals in open matches and Coil Duels get as many points as your level does. Story crews do not, so the story is a little easier than before for those who level up.
- Damage from the sheet keeps fractions for the next blow, so a single point counts on light blows too.
- Timing: no blow, guard or parry changed. Speed points raise top speed and push. Online `PROTOCOL` is 17.

## Everybody stands for themselves

- Losing a story fight makes you tougher for the next try, up to three times: 13% more health and 7% harder blows each. Before, the crew got weaker.
- A foe learns to guard against jabs only when it was jabbed itself. Before, the next one knew it too.
- The duels for parts are called Coil Duels now, and the title Storm rider is Tailwind. Saves keep everything.
- Timing: no blow, guard, parry or speed changed. Online `PROTOCOL` is 16: everybody needs this version.

## New art: signs, bosses and every item picture

- The eight bosses have portraits of their own, when they speak and on the card of their crew. Before, they borrowed a tinted face of one of the four skaters.
- The eight crews have new signs, on their banners in town, on the map, on cards and in the Cup hall.
- New pictures for all 16 skate parts, 9 mods, 15 worn things and 10 fight items, on a lighter ground, so that dark wheels can be seen.
- `node tools/import-art.cjs FOLDER` brings in drawn pictures. The pictures are drawn now and no longer taken from the 3D models, so some differ from what one wears: the knuckles are a gauntlet in the hand.
- Gameplay and timing: nothing changed.

## Crossover: a crew of your own, cups, two and three a side

- The Cup hall stands in the city centre. Four solo cups and four crew cups, eight entrants and three rounds each, the final a best of three. Your best cup is your rank: Courier, Local, Known, Feared, Legend; and for the crew Duo, Crew, Outfit, Top crew.
- The Corner Cup and the Tag Cup are free and forgive one lost match. The others cost volts and end with a loss. Lose the final and the fee comes back; two lost finals earn the badge. Leaving a match counts as losing it.
- Skaters of the eight crews come over to you: beat them in the street, do them one favour, and they skate for you. One from each crew. Crew members stay on their corners after the boss is beaten.
- After every third crew cup an old crew wants somebody back. Beat the recruit in a duel and they stay. Lose, and you win them again in the street. Until it is settled they sit out cups.
- Two against two and three against three. Six kinds of mate, each with a habit and a call: Hustler, Diver, Wall, Spotter, Breaker, Mirror. Hold Weapon (H, or Select) to call, for 40 power; it rests 12 seconds. A call that cannot be reached gives its power back.
- Knocked out, you lie there for 20 seconds and a mate can get you up. Stand by a mate to do the same. The third fall is the last of the round.
- Sparring is always open, with Stone and Wren on loan until you have a crew.
- Coil Duels: rivals no longer get stronger with every war you win.
- Timing: no blow, guard, parry or speed changed. The call is a new button, so online `PROTOCOL` is 15: everybody needs this version.

## Eight gangs, eight mods

- The intro has something to aim for. On the way with the last parcel you see somebody skate up a skyscraper: Magnus of Iron Crown, with every mod there is on their Kick Coils. A tap skips it. Dez tells later who that was, and what a mod is.
- Each boss wears a signature mod that one can see on the skates, and drops it when beaten: Redline pipes, Piston heels, Tide grips, Third rail shoes, Silent bells, Skip vents, Encore turbines, Crown jets. The move of the crew comes with it and is yours for good, whether you wear the mod or not. All eight make the full set. They are not for sale.
- White Bell has a move now, the Bell parry: a parry fills your rocket and throws back whoever else is near.
- The crews stand in three tiers. Three can be fought from the start. The next tier opens when all bosses of the one before are beaten, with 10 or 24 match wins, or when you find their hideout.
- Hideouts of the upper tiers are up on roofs, and those of the third on skyscrapers, 30 and 52 m high. A beginner gets there only with Lift. Auto-skate leads to the foot of it.
- A boss fights whoever has won their chapters, beaten all three of the crew in the street, or won enough matches anywhere (5, 14 or 30).
- Members of each crew stand on their corners in town, one at a time and somebody else after every match. Each pays volts once. The story alone still leads through everything.
- Timing: no blow, guard, parry or speed changed. The Bell parry is new, so online `PROTOCOL` is 14: everybody needs this version.

## KC-01 and real songs

- All four skaters wear the same Kick Coils now, the KC-01, each in their own colours: two fat wheels with light rings, a steel bridge, a strap with a buckle and a heel brace with two chevrons. They are as long as the old boots, with a sock and a slim ankle. Colours from the shop paint the brace. Before the intro hands them over, the skates are plain and dark.
- The pictures of the skate parts and the card in the story show the new skate.
- Eight songs: two each for menus, city and fights, one for races, one for events. They take turns and blend into each other. A place never plays the same one twice in a row. A page that is hidden is silent. Where a browser cannot read the songs, the old music made in code plays.
- The game file grew by about 7 MB, to 20.6 MB.
- Timing, reach and movement: nothing changed.

## One Kick Coils look

- Every weapon and power-up carries the same mark: glowing blue coils between dark collars. They light up more in a blow.
- Shock knuckles are a gauntlet now, with a glowing cuff round the wrist, and a little bigger.
- The slingshot is purple instead of plain wood.
- Reach, damage and timing: nothing changed.

## Clean paint

- The ten weapons and power-ups have flat, clean colours like the streets, and a dark outline. Their paint came in hundreds of crumbs that ran into each other, with a ragged white rim on top.
- The outline shows the grade: dark for common, then green, blue, purple and gold.
- The menu pictures are drawn from the models themselves, so what the bag shows is what the skater holds.
- Timing: nothing changed.

## Weapons are held

- Handles were as thick as a wrist, so no hand could close on them. Bat, stick and slingshot have handles that fit, and the fingers of each skater close as far as their own hand allows.
- The left hand closes on the handle too when a weapon is held in both.
- The boomerang is held by the end of a wing. It went through the palm before. Knuckles are sized to the fist that wears them.
- Timing: nothing changed. Reach, blows and both boomerang passes are as they were.

## A solid city

- What stands in the streets of Kagari is solid now: guard rails, bicycles, scooters, scaffolds, benches, machines, bins, lamps, parasols, cars. Nobody is stopped by a small thing: a skater slides by and keeps most of their speed. Guard rails and empty bike racks can be ground on, scaffolds have a deck to stand on, and people on foot walk round things.
- Beyond the last street the city goes on: towers in several rings, an elevated road, a port, a bay and mountains.
- Timing: only in town, by skating into things. Arenas have none of them. No blow, guard, parry or speed changed.

## The intro and eight crews

- A new game begins with the last parcel of the night: an ambush, a chase to the garage, and your first Kick Coils. The pause screen can skip it, and the Story page plays it again.
- Three more crews, with two chapters each: Last Train in the Underground, Recess in the Playhouse, Floodlight in the Dome. The story has 20 chapters.
- Rail speed, the air dash, the highest speed and the second dash are won from crews, no longer by level. Saves from before keep what they had. Each has a drill after the win.
- The second dash gives every skater two dashes. Before, it did nothing for Kiri, Bo and Vale without a part or skill.
- Each crew has a sign, a card at its first chapter, banners in its wards, and its ground on the map.
- Fixed: a skater could be drawn back to front if the model finished loading while they were turned on the title screen. Bo was hit in testing.
- Timing: no blow, guard, parry or speed changed. `PROTOCOL` is 13: both sides of an online match need this version.

## Looks

- Hair, top, trousers and Kick Coils can each have their own colour: eight for each, for every skater. Skin, stripes and straps stay as they are. A finish covers the colours; putting on a colour takes the finish off.
- Things to wear: five for the head, five for the face, five for the back. They fit each skater, follow the body, and a hologram goes without them. None of it changes how a skater plays.
- The Boutique in town now sells every look. The locker turns the skater or comes closer for what is tried on, and on a phone the skater stands beside the cards instead of behind them.
- Friends see each other's looks. Friends need the same version (protocol 13).
- Every finish leaves the face readable on all four skaters. On darker skin some did not; Shadow and Chrome hid it on everybody.
- Each crew wears its own colours. What a foe wears tells the kind: blockers a helmet, slingers goggles, flyers fins, brutes a mask and aces a visor. Before, the paint of the whole body did, and crews looked alike.
- Timing: nothing changed.

## Kick Coils

- The skates have a name: Kick Coils. Dez, the crews, the shop, the workshop and Coil Duels use it. Coil boots are now Spring boots, so the two are not mixed up. Saves and parts are unchanged.

## Quick match

- With the game server behind the page (`npm run phone`), Play with friends becomes Play online: Find a match brings together whoever is looking. The match starts 10 s after the second player, bots fill the rest, and whoever is alone may play bots at once.
- The server runs the match, not a player, so it goes on whoever leaves. Players do not connect to each other and see no addresses.
- Whoever drops out gets back in by itself, or through Rejoin after the page or the app was closed. Until then a bot plays for them; the seat is kept for 90 seconds.
- Only on the home network so far. The iPhone app has no server address yet and shows no quick match.
- Timing: no blow, guard, parry or speed changed. A match no longer ends while the last player still in it has only lost the connection.

## Styles, music and a first fight

- Every skater has a fighting style of their own: a move, a choice of two forms of it, and a finisher, each opened by a level and won by a challenge (GAMEPLAY.md, Fighting styles). Double tricks, own tricks and wall tricks come with the tiers.
- From the second chapter on, foes read a player who only jabs and guard. Chapter 8 is harder for it: an average bot wins 71% of tries, before 88%.
- A new game begins with a short fight with prompts in place of a question about the course. Levels come more slowly: level 5 after about 6 matches, before after 3.
- Music, made in code: calm in town, a beat in fights that grows with the action, an ending for a win and for a loss. Winning has slow motion, rings and sparks. Music can be quiet or off.
- Touch: a button that is only shot across no longer counts in a slide; the camera stays on the target during a slide; "Perfect" for a step on the beat, as praise only. New settings: buttons under the left thumb, slides easy, strict or off.
- On a phone the distance sign no longer lies over a button.
- Timing: new moves in `src/combat/moves.js` and `STYLE`; foes guard for 3.2 s after 4 jabs (`wary`, `FOE.wise`); a slide at more than 1500 px/s takes a button only after 0.035 s on it or at a turn (`rush`, `dwell`, `corner` in `TOUCH`). Guard, parry, dodge, speed and the old blows are unchanged. `PROTOCOL` is 12: both sides of an online match need this version.

## First impressions

- The names and health of foes, and what is called out, no longer lie over the buttons, the stick or the round map on a phone.
- Guard and Dash end a slide that is still going. The jump after a launcher comes only if it hit somebody. Before, a slide ran to its end whatever happened.
- What comes next is there to be seen: the next move or skill point with a bar under the portrait in town, and with the XP to go in the report. In town the hint line says when a skill point waits and how far it is to the Pagoda of forms.
- On a phone the buttons bear their names for the first five matches.
- Timing, by touch only: the jump of a launcher slide now waits for the blow to land (`chase` in `src/core/touch.js`). Single buttons, keys, controllers and the rules are unchanged.
- STYLES.md: the plan for a fighting style of each skater's own.

## Slides

- On a phone one thumb chains moves by sliding from button to button without lifting: Guard, Attack, Jump, Attack launches somebody, goes after them and hits them in the air. All slides are in GAMEPLAY.md. Before, only Dash and Guard could be slid from, and only to one more button.
- The training course teaches Launcher, Dive kick, Dodge and Boosted jump as slides on a phone, with the way drawn over the buttons. The guide's presses light the buttons themselves, and the card no longer lies over the stick.
- The guide's name no longer lies over that of the hologram.
- A drag that starts on Attack or Jump turns the view only once it is well away from every button.
- Timing, by touch only: a step of a slide waits for the one before, 0.05 s at least and 0.7 s at most (`TOUCH.pace`, `TOUCH.late`). Single buttons, keys, controllers and the rules are unchanged.

## The big city

- Kagari is 720 m across (before 272 m). Around the old wards lie eight new districts: the Glass Mile, Lantern Row, Cedar Heights, Arcadia, the Campus, Harborside, the Foundry and Undercity. From the middle to a far corner takes about half a minute on auto-skate.
- The Skyloop, an expressway on stilts, runs all the way round between old and new, with ramps up to it.
- 135 capsules (before 60). Found ones stay found.
- Buildings have real depth: windows set into the walls, balconies, ledges, pipes, shop fronts with goods behind the glass. The Dome, the Playhouse, the Underground and the car park are modelled; cars are cars, not pictures.
- Billboards on scaffolds, stacks of signs, railings, road signs, parked cars to hop onto, road lettering, a dusk sky.
- The open map names the districts.
- Speed: solids and the route map are looked up by squares of the floor, and the town is drawn in squares. The route map of the larger city takes less memory than that of the old one.
- Auto-skate no longer steers round the launch pad it is heading for on an arena that was loaded before.
- Timing: no blow, guard, parry, dodge or speed changed.

## A new display

- New look for everything on the screen in play: a plate with your portrait, level, health and rocket in segments, a clock plate with tags and rivals beside it, points as a pill, item slots, framed health bars over rivals and a ring round the one you are locked on to.
- Hits, tricks and lines in a row show as one plate at the bottom with the points they will bring.
- On the phone: round lit buttons, a large pink attack button, the rocket as a ring round Dash, power as a ring round Special, arrows on the stick.
- The round map shows in matches too: rivals red, your crew green, tags as diamonds.
- Timing: nothing changed in play.

## Rocket fuel, tricks and the Trick Jam

- Boost has a tank of its own, shown under your health and round the Dash button. Small at first (2.1 s of boost), 3 s with the full boost won from Night Shift, more with skills and motors. Before, boost ran on power for about 8 s. Wall rides, grinds, slides, pads and tricks fill it; run dry, the rocket rests until a quarter is back.
- Nine tricks in the air: press B, LT or the Trick button and point the stick. Landing different ones in a row pays fuel, and from three on health. Landing in the middle of one is a fall. Rivals do them too.
- A new mode, the Trick Jam, at the skate garden in Hanami Park: four skaters, 90 seconds, nobody can be hurt, most points win. Any of the eight arenas; your best score in each is kept. Offline only for now.
- B on the keyboard no longer pauses; Escape does.
- Story: crews do tricks but get no health from them, and five chapters give 15 to 20 s more for the speed star, as chases take longer on a small tank.
- Online: hosts and guests need the same version (protocol 10).
- Timing: no blow, guard, parry or dodge changed. A trick takes 0.42 to 0.74 s and can be broken off by an attack or a dash at any time.

## Moves are won from rival crews

- A new skater pushes at 13 m/s and boosts at 17 (before 15.5 and 23), has no boosted jump, and gets about 3 m up a wall. Beating Rook wins the full boost, Attic the boosted jump, Old Sump the long wall ride. Each win is followed by a short drill of the move. The numbers after winning are the old ones.
- A new crew, Level Zero, in the car park: a race up three floors and its boss, Attic. The story has 14 chapters now. Saves keep their place and have the moves of what they won.
- Skills and parts for a move wait until it is won. Crews only use the moves they would have.
- Online: everybody brings their own moves, and the lobby counts them. Hosts and guests need the same version (protocol 9).
- On a phone the hint line says that a tap on the round map shows the whole ward.
- Timing: no blow, guard, parry or dodge changed.

## Fewer buttons on the phone

- Five main buttons with symbols in place of up to thirteen with words. Attack: tap for light, hold for heavy. Dash: tap to dodge, hold to boost. Special: tap for the signature, hold for the shockwave. Jump and Guard as before. No move is gone.
- Small ones come up only when they are of use: the weapon in the hand (with its picture), Lock (hold it for auto-skate), Swap. In town there are Attack, Jump, Dash, Guard and the arrow to the marker, and at a door the big button opens it.
- Timing, by touch only: a light blow, a dodge and the signature start when the thumb lifts; a heavy blow, boost and the shockwave start 0.17 s after it lands, or at once when it slides on. Guard, parry and jump start at once as before. Keys and controllers are unchanged.

## Play on a phone

- `npm run phone` serves the built game, and nothing else, to a phone in the same Wi-Fi and prints the address to open.
- An iPhone app in `ios/`: the same game full screen, with vibration for hits, controllers, and the silent switch respected. iOS 16.4 or later, landscape only. On TestFlight for internal testers only.
- Timing: nothing changed.

## A street built for skaters, and real pictures

- Nearly everything that stands in Kagari Ward is new and in scale with the skaters, who are 2.25 m tall: trees with leaves, drinks machines, lamps, poles, traffic lights, vans, bicycles, market stalls, boats, swings, stone lanterns and more. Before, vans and machines were lower than a skater's head and made of plain blocks.
- The kerbs of both avenues now have bins, flower troughs, letter boxes, hydrants and trees. Shop doors are higher, so that a skater fits through.
- Vans, market stalls and the bus shelter are larger to skate on too. Drinks machines are solid now: go round them, or hop on top. Smaller things in the street are still looks only.
- Dez has a face. He and Old Hoshi are shown in the same drawn style as the four skaters, whose portraits are sharper and have clean edges.
- All 16 skate parts have new pictures in the style of the items.
- Timing: no move, hit or window changed. Nothing changed in the arenas or online.

## A bigger ward, and fights indoors

- Kagari Ward is four times as large. Round the old town lie eight wards, each built in its own style: Silk Lanes (old wooden houses in a maze of alleys), Hanami Park (a pond with a bridge, a hill with an old cherry tree, a skate garden, a playground), Candy Hill, the Stadium Quarter, Neon Core (towers, bridges of light, a hologram over the plaza), the Concrete Yards, Rust Docks (containers under a crane) and the Canal Market.
- Four new arenas, each inside a building that stands in the ward: Kagari Dome (a packed stadium), Kagari Parking (three floors of a car park), Kagari Playhouse (slides, trampolines, rainbow bridges) and Kagari Underground (a station with trains to skate over). Skate to the door and the match starts. Practice, rooms with friends and Coil Duels have them too: the four rivals of the second round fight there.
- The gates of the four open arenas are now at the far ends of the avenues. Arches with names stand where the avenues leave the old town.
- 30 more capsules, 60 in all. Those already found stay found; the prize for all of them now asks for all 60.
- 13 new kinds of shop, more people, and a door keeper at each hall. The name of a ward comes up when you enter it. The map shows the wards in their colours; the radar shows only arenas nearer than 110 m at its rim.
- An arena can have a size and a roof of its own (`limit`, `ceiling`, `bank`, `wallTop`). The ring starts and ends smaller in a smaller arena.
- A wall ride goes round the corner between a building and the outer wall, both ways. In the older arenas the two never meet, so nothing changes there.
- Timing: no move, hit or window changed. Online version 7: everybody in a room needs the same build.

## Kagari Ward, a town to explore

- There is no title menu any more. The game opens on the town, live behind its name; any key, click or button starts it, and every activity is a place to skate to.
- The town: two avenues, lantern alleys, a shrine on a hill, a pagoda, a bathhouse, an electric quarter and an old railway, at night. Nobody can be hurt there. Skating, wall rides, kicks, rails and air dashes are the same as in a match, and power comes back faster.
- Each of the four gates starts an open match in its arena, and the next chapter waits beside its own gate; both start at once, without a question. There is a practice yard by the training hall. Doors lead to the story map, Coil Duels, the training course, rooms with friends, and the shop, workshop, looks and skills. One comes back out of the same door, also after a match. The marker shows the gate at which the story goes on.
- 30 capsules are hidden, nearly all on roofs. Each pays once: 40, 80 or 160 volts, and three hold a skate part as well. All of them together pay 1500 volts and the Prism trail.
- A sign floats over everything there is to do, a radar in the corner shows what is near, and M (Select on a controller) opens a map with names.
- The three skaters you are not are about and talk, and changing places with one is how to change skater. The game remembers who you are. People walk the pavements and step aside, shopkeepers stand at their doors, machines sell a can that gives turbo wheels, and the noodle shop sells a hint to a capsule.
- The people of the ward are characters in the style of the skaters: a cook, a shop clerk, a mechanic, a teacher, an office worker, a boutique owner, a city guy and a grandmother, in many colours. They walk with real steps, carry umbrellas in the hand, look at whoever comes near, throw up their arms when somebody races past, and go round the shopkeepers, who wave.
- Each shop shows its own things only. Chapters already won are at Dez's garage.
- Timing: nothing changed in matches. No online rule or packet changed.

## Auto-skate

- Locked on, the skater can ride to the foe by itself: T, or the right stick held down for 0.3 s. With nobody locked it takes the nearest foe first. It is the first step towards playing on a phone. See Auto-skate in GAMEPLAY.md.
- It follows the route map of the bots at push speed. It jumps or makes a boosted jump only where the way needs one, takes no rail, no banked wall and no trick, rides a wall only on a climb the way needs, steps off a rail it is switched on upon, and goes round launch pads that are not on its way, so skating by hand stays faster.
- Blows, parry, dodge, jump, boost, weapon and bag stay with the player while it rides.
- It ends within 4.5 m of the foe, where it comes in at 6 m/s and rolls out short of them if nothing is pressed, when the lock is lost, with T again, and at once when the player steers, brakes or guards, or is staggered or knocked down. After 6 s without getting nearer, or with no power for a climb, it gives up and says so.
- The hint line names the key while a foe is locked, and what takes the skating back while it rides.
- Online the match itself steers it, from what a packet carries anyway, so the host and a guest who plays ahead agree. Bots do not use it.
- A controller's right stick still locks on at once when clicked. With a foe locked, the click now lets go when the stick comes up, not when it goes down, so that holding it can keep the foe and ride.
- `npm run playtest -- --style rider` plays whole matches with auto-skate, and every other guest of `npm run playtest:online` rides with it.
- Timing: skating by hand is unchanged. To within reach of a foe 20 m away, from a standing start, auto-skate takes 1.13 s (pushing by hand 1.08 s, because it slows down at the end); a hard bot takes 0.75 s, a player who boosts 0.73 s. While it rides, the lock holds to 45 m instead of 25 m. On a controller a lock is let go about a tenth of a second later, when the stick comes up. Online, this version does not play with older ones (`PROTOCOL` 6), because the buttons in a packet have moved.

## Touch controls and auto-skate in town

- In town, T (Auto on a phone) rides to the marker: the next chapter, or a capsule the noodle shop has told of. It lands and brakes before it hands back, so that one stands at the door. Up on a roof it may stop short and say "No way through": the last climb is the player's.
- On a phone the radar is above the left thumb; a tap on it opens the map, a tap anywhere closes it. Auto is a button of its own. A tap starts the game.
- Auto-skate no longer turns back at the edge of a roof. In the four halls it arrives on 98 of 100 ways or more.
- Timing: no move changed. Online version 8: everybody in a room needs the same build.

## Touch controls

- The game can be played on a phone held sideways, in its browser. The left thumb skates with a stick that is where it lands, the right one drags to look and has buttons for every move of a controller. See Touch in GAMEPLAY.md. Keys, mouse and controllers work as before, and whoever uses them never sees any of it.
- One thumb can hold two buttons: slide from Boost on to Jump for a boosted jump, from Guard on to Heavy for the launcher.
- The course's card, the hints and the help on the title screen name the buttons on the glass.
- Menus, HUD and room screens fit a phone and keep clear of notch and home bar. In play the page does not scroll, zoom or select, and turning the phone upright pauses.
- `npm run test:browser` also plays the built demo by touch alone, at the size of a phone (`test/touch.cjs`).
- Timing: nothing changed. A held Guard on the glass parries at once and guards after 0.14 s, or at once while steering; a blow slid to from Guard comes 0.24 s after Guard went down, so that the parry does not swallow it (`TOUCH`).

## Coil Duels, first version

- Skates have four slots and there are twelve parts for them, each with a strength and a weakness. Four are rare and can only be won. The locker has a Workshop, and the shop sells the other eight.
- Coil Duels, at the den in town: three rivals dare you, each bets a part off its own skates, you put up spare ones, and the winner of a best-of-three duel takes them all. Giving up or closing the game loses the bet. Street parts cannot be lost.
- The five skate frames of the shop have become parts. Saves are carried over: what you bought is a part, with a copy for each skater who wore it. These parts now have a weakness as well, which the frames did not.
- New numbers a part can change: top speed, grip and footing (how hard somebody is to knock away).
- Timing: nothing changed for skaters on street parts. Online, this version does not play with older ones (`PROTOCOL` 5), because saves are read differently.

## Movement and combat animation, second pass

- Every motion is new, on a new system (`src/animation/`) that gives the drawn body weight. It takes a moment to get to another speed, leans by the force it feels in a bend, and stands with its weight over the skate that carries it. Skates stay on the ground and point where they roll. Whatever cuts a motion short carries on from there: each joint keeps its place and its speed.
- Skating: strokes grow deeper and longer with speed, arms swing across, starts burst, stops throw the weight back, bends go low with crossovers and a hand near the ground. With boost the legs push twice as often. A dodge is one low arc, caught on the outer skate. Waiting, each skater has an own stance and looks at the nearest foe.
- The four skate, boost, take off and ride walls like four people. Kiri is quick and springy, her heels up behind her. Bo is heavy, low and wide and rolls over onto each skate. Juno stands long on one skate with a hand on her back. Vale throws the hips from side to side and trails an arm.
- Off the ground: jumps push off one leg, flips fill the whole flight at the pace the body's inertia gives, landings go from soft knees to skates, knee and hand from 8 m. Walls are ridden with real pushes, rails with a balance that is never still.
- Nobody sinks into a wall any more, and the wheels stay on its face, also when somebody runs straight up it: whoever is stopped by one puts a hand on it and pushes off. In bot matches a hand, foot or head was inside a wall 2.8 % of the time; now it is 0.03 %.
- Blows start in the hips and go through trunk and arm. The fist, skate or weapon is at its fastest when it lands, and it lands on the body it hits. In the middle of all blows it used to stop 1.3 m short. Whoever strikes is drawn up to 0.9 m nearer, and only if that is not enough the one who is hit comes up to 0.6 m closer; the places that count for the rules do not move.
- Foes in the air are jumped at. A dive kick lands with the sole on its target and pushes off, the low spin kick takes the shins, and a held heavy sinks, winds up and trembles until it is full.
- Hits go into the body where they land and the way they came. Stagger, knockdown, wall splat, knockout, guard and getting up are new. A guard gives way under every blow and the blow stops at it, a parry holds the moment in which the two arms meet, and a knockout in the air throws the loser clear. Bodies fly from where they are drawn and come to rest on the ground, a kneeling one on the knee pad.
- Weapons are held in the hands that hold them, also at speed, in the air and in a guard. They go over the shoulder or to the hip and come from there; one that is used up is swung to the end and burns away.
- The star of a hit is half its old size, that of a knockout a third and that of a parry a fifth. It sits where the blow lands and is gone in about 0.1 s, so it no longer hides the blow. With the lens right beside a blow it fills no more of the picture than from 2.5 m away. Sparks fly on while a hit is held. Sizes are `STAR` in `src/core/config.js`.
- Blows of the bare hand or skate no longer flash a coloured fan over both fighters. A thin ribbon follows the fist or skate that strikes. Shells stand round the body and light up where they are struck, whoever is getting up glows along the edge instead of blinking, and call-outs stand beside the fighters.
- The camera sees corners, walls and ramps coming (`CAMERA.sees`) and has drawn in softly before they are between it and the skater. It used to jump by a metre or more in one picture 45 times a minute in bot matches; now it is less than once a minute. The sides of ramps are walls to it, so that it no longer hops up on one. It drifts away from a wall that is ridden instead of being put there at once, and looks ahead the way a knocked out body flies.
- Light no longer lies over the lens: the rings of a knockout, the columns over launch pads, tags and pickups and the film in a race's ring fade in front of it. Where two buildings stand flush, their walls no longer flicker.
- Shadow, target ring, streaks and health bars go with the body as it is drawn. The streak of paint comes out of the wheels that carry the skater, and the shadow lies under the feet, on ramps too.
- Camera: with a wall behind you it goes round you instead of looking down from above, looks over your shoulder in a close fight and keeps both skaters in view at a knockout. Bodies right at the lens, trees, lamps and posts thin out instead of hiding you.
- End of a match: the camera goes to the front of the winner, who has an ending of their own, and the report comes up beside them. That takes longer than before; any key or click brings the report after half a second. Whoever goes on clicking blows does not click the report away: its buttons wait until the mouse has rested for 0.4 s, 1.5 s at most (`FINALE.deaf`).
- Training course: Dez shows his street moves from the side, close by and in full view. Wall ride, Tag and Grind start where you see him and reach the mark easily.
- A hit holds the picture of the moment in which it lands. Before, it held one up to a sixtieth of a second earlier, and on a screen that draws 120 times a second nearly every fifth blow stopped visibly short of the body. The hold is longer by just that moment, so a match takes as long as before.
- Timing: nothing changed. Eight bot matches with the same random numbers run the same as before, step for step. Online, this version plays with the last one.
- Fixed: online, a guest saw whoever rode the side of a ramp jump to the edge of the arena and back, up to 55 m away. Bodies there fly the way of the blow and lie on the ground, not above it. Whoever is out early now sees the winner at the end, not just somebody who is left.
- Fixed: a new size of the window while the game was paused wiped the picture.
- `npm run test:sim` runs every file `test/*.test.js`; six of them were missing from its list.
- Skaters: new skin weights, worked out from the volume of each body, and joints where the bodies bend. Skates, wheels, knee shells and heads with their hair and earrings keep their shape in every pose; before, points of a skate went up to 54 mm astray when the toes came up. No leg pulls at the other leg's trousers any more.
- Elbows, knees, wrists and ankles keep their girth when they bend or twist: the thinnest slice in the hardest poses keeps 54 % of its cross-section or more, where it kept 16 to 28 %. The forearm turns with the hand, and the neck takes half of the head's turn.
- Raised arms, deep crouches and bent knees are lit as they stand. Pale patches used to appear on upper arms, knees and seats, where the light meant for the edge of the body fell on skin that faces you.
- Hair and cloth move by themselves: Kiri's ponytail and the end of her scarf, Juno's bob, the front edges and hems of Bo's vest and Vale's jacket, Vale's belt strap. They trail behind at speed, swing out in a turn, float up in a fall, go on when the body stops or is hit, and come to rest. Hair keeps its colour to the tips, and the marks that it and the strap had left in the paint under them are gone. This is for show only: no timing, reach or hit changed.
- The four are drawn at the heights in `src/characters/models.js`: Kiri 2.00 m, Bo 2.18 m, Juno 1.96 m, Vale 2.12 m. Before, all four came out at 2.00 m. Reach and hits do not depend on it.
- Skates point the way the feet do and stand level; the models were drawn with toes out.
- `tools/portraits.cjs` lights the skaters again; it left out the lights, which now belong to the arena.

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
