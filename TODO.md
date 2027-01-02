# To do

## Dan

- [ ] **Dial in movement.** Keep playtesting and note what feels off: speed, turning, jump height, wallrides, rails, camera. Every number is in `src/core/config.js`, so changes are quick.
- [ ] **Play a Trick Jam** (skate garden in Hanami Park) and say if the small tank at the start feels like strategy or like a brake, and if chains pay enough.
- [ ] Say if turning is now too sharp or still too slow, and if the camera speed feels right.
- [ ] **Does it feel heavy enough, and not too heavy?** Turns at full speed, landings, and getting up to speed are new. The numbers are `MOVE` and `AIR` in `src/core/config.js`.
- [ ] **Climb a spire with a new skater.** Three different tricks, then the wall, on every terrace. Is a combo on a terrace fair on a phone?
- [ ] **Explore Kagari Ward.** It is the menu now: do you find everything without help, and is getting to a match quick enough? It is 720 m across now, with eight new districts round the old wards. Is it too far to a match, are the roofs fun to get onto, and are 135 capsules too easy or too hard to find? Nobody has played it by hand.
- [ ] **Try two different stat sheets** (locker, Stats): all Speed and Attack, then all Health and Defense. Do they feel like two ways to play? Bots make little of Speed, so only you can say what it is worth.
- [ ] **Play a few Coil Duels.** Are Easy, Even and Hard what they say? Do you feel the difference between parts, and does losing one sting the right amount?
- [ ] Try all three rushes. Too many, too few, or the right prizes?
- [ ] **Check the name Skyline Kick** in the official trademark registers before the App Store page, and change it in App Store Connect.
- [ ] **Decide about a server on the internet.** Everything is ready; `server/HOSTING.md` has the steps. It needs a rented server and a domain name.
- [ ] **Meet somebody in town** with two phones on your Wi-Fi. Do they move smoothly, and is the challenge easy to see?
- [ ] **Play two and three a side with people** on your Wi-Fi (`npm run phone`). Is it clear who is on your side, and does the rating move fairly?
- [ ] **Try the three gadgets.** Do tricks charge them at the right pace, and is the Swap button the right place for them?
- [ ] Try a real gamepad. Only simulated pads have been tested.
- [ ] **Play on your iPhone** (steps in README). Are the buttons where your thumbs are, does it run smoothly, is the camera too quick or slow? Only a simulated phone has been tested.
- [ ] Check prices and level speed after a few matches. Too fast, too slow, or right?

- [ ] Play a match with a friend in another house. Only two browsers on one computer have been tested.
- [ ] **Fight in the four new halls** (dome, car park, playhouse, underground). Are they too tight or too open?
- [ ] Try all eight arenas and say which feels best to skate.
- [ ] **Try auto-skate.** In town press T: it rides to the marker. In a match lock on (Tab), then T; on a controller hold the right stick down. Does it stop at the right distance (4.5 m), and should it stay on and follow again when the foe skates off? Only bots and scripts have ridden it.
- [ ] Play the training course, on keys and on a controller. Is any drill unclear or too fiddly? Does the camera's turn to Dez help or annoy?
- [ ] Play the story and say where it gets too hard or too easy. Nobody has played it by hand.
- [ ] Are the bigger arenas the right size now, or do fights take too long to find?
- [ ] Skate each arena's rim. Which lines feel good, and where do you stop dead?
- [ ] Kickers and sloped roofs throw higher than in any earlier build. Say if that is too much; it is one number, `AIR.rampPop`.

## Done

- [x] Renamed to Skyline Kick, the name in one file
- [x] Pick one skater, find the other three
- [x] Matchmaking ready to host, names filtered
- [x] A shared town on one server: see, greet and challenge each other
- [x] Online two and three a side, and a rating against people
- [x] Gadgets: pop-up ramp, decoy, rail clamp
- [x] Districts to win, an emblem over them, four relics and a last duel
- [x] Skate parts that show on the Kick Coils
- [x] Settings: difficulty, other keys and buttons, less camera shake, a save that moves
- [x] Stat sheet: Health, Speed, Attack and Defense, equal sums online
- [x] Kagari Ward: a town between the matches, with shops, people, gates and hidden capsules
- [x] Touch controls for a phone held sideways
- [x] Coil Duels, first version: twelve skate parts, a workshop, bets and duels against bots
- [x] Auto-skate: a locked-on skater rides to the foe by itself
- [x] Training course for newcomers and a twenty-chapter story with eight crews and their bosses, and an intro
- [x] Arenas of twice the area
- [x] Skaters' skin weights repaired; hands that close round weapons
- [x] Menus' own dropdowns
- [x] Snappier movement: skate where you point, free camera
- [x] Something to chase each half minute: drones, races and the crown
- [x] Three more arenas
- [x] Two specialist paths in every skill branch
- [x] More looks, auras, hit colours, titles, Deluxe and Ultra versions
- [x] Rooms to play with up to three friends
- [x] Boosted jump: hold Shift and Space, then boost cools down
- [x] Weapons with tiers, power-ups, rooftop loot, five-slot bag
- [x] Score for tricks, combos and performance
- [x] Levels and a skill tree for each skater
- [x] Currency, round rewards, shop and starting loadout

## Next

- [ ] Earned moves: seven are won from crews. Still to do: which capsules when, and a move for White Bell, see MOVES.md

## Later

- [ ] Part bets between friends online (saves live in the browser, so this needs a safe way to swap)
- [ ] More tricks: grabs and spins on their own buttons
- [ ] Short room codes and a public lobby list (needs a small server)
