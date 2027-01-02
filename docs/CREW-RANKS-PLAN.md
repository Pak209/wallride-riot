# Crew ranks, recruits and 3v3: the plan

**Built since, on 1 January 2027: steps 1 to 6** (team matches, recruits, solo and crew cups, callouts, three a side). Online team matches and a rating for people (steps 7 and 8) are not. Where the decisions below differ from the plan further down, the decisions hold.

| Question                 | Decided                                                                                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Name                     | **Crossover**                                                                                                                                                                  |
| Cup                      | 8 enter, 3 rounds, only the final is a best of three. One may stop between rounds                                                                                              |
| Losing                   | One retry in the two free cups. All others cost a fee and end with a loss                                                                                                      |
| Lost final of a paid cup | The fee comes back, with XP. Two lost finals of one cup earn its badge                                                                                                         |
| Joining                  | Beat them in the street, then one favour                                                                                                                                       |
| Size                     | One from each crew, eight at most, can be swapped                                                                                                                              |
| Callout                  | A duel with the recruit, see `CROSSOVER-LEGAL.md`. Win: they stay, and the crew asks again later. Lose: they go back until beaten again. Until it is settled they sit out cups |
| Knocked out              | A mate has to get you up within 20 s, on both sides. The third fall is the last                                                                                                |
| Ranks                    | Badges for cups won. A rating for people will be something else                                                                                                                |
| Three a side             | 3 recruits and the Block Cup                                                                                                                                                   |
| Volts                    | Never sold for money                                                                                                                                                           |

The rest of this file is the plan as it was. Written on 1 January 2027 against the uncommitted tree on top of `a617277`, which is still being edited, so line numbers may shift a little. "Suggested" numbers are first guesses.

## 1. Verdict

Yes: recruiting members you have beaten fits what is already there (24 named members, six kinds of fighter, street fights), and it gives the crews a use after the story. But build it as **2v2 with one recruit first**, because 3v3 needs six skaters where the game draws four, and because the whole idea rests on an ally bot that does not exist yet.

There is no tournament today, no bracket and no team match. The nearest things are Floodlight's "Opening act", one story fight of three waves (`src/story/chapters.js:502`), and Coil Duels, a best of three against one rival (`src/story/war.js`).

## 2. Holes, hardest first

### 1. The ally bot will make or break it

Bots are written to fight, not to help. Nothing makes one stay near you, save you or leave your target alone. Two rules also work against a team:

- Only one or two bots may press the **player** at once, but any number may press another bot (`src/ai/ai.js:256`). Rivals would pile on your recruit, and recruits on one rival.
- An ally that wins by itself makes you a spectator. One that loses by itself makes you a babysitter.

**Fix:** a recruit sets you up and you finish. It picks a target you are not hitting, never further from you than about 14 m. Its plain blows do about 60% damage (suggested). It is strong only when you call it. The limit on attackers must count for every skater in a team match. Test for it: with a bot in your place, your side should win about half of even matches, and the recruit should score 20 to 35% of your side's knockouts.

### 2. Six skaters do not fit yet

| Limit             | What is there                                                                                                                                                                                                     | For 3v3                                                                               |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Bodies            | `game.js:143` makes one skater for each of four characters. Animations, contacts, lights, held weapons and trails are all found by character (`game.js:1971`, `src/effects/loot.js:275`, `src/effects/fx.js:468`) | **The main job.** Each skater needs a place number apart from their character         |
| Hits              | A blow remembers whom it has hit by character (`src/combat/combat.js:732, 748`; `src/weapons/weapons.js:312`)                                                                                                     | Two skaters with the same body count as one: a sweep through both hits only the first |
| Winning           | A match ends when one skater is left (`src/core/sim.js:425`) and has one winner (`sim.js:439`, `src/net/room.js:435`)                                                                                             | Ends when one **side** is left; the winner is a side                                  |
| Story rules       | Anybody with a `side` is a foe (`src/story/story.js:101, 228, 277`)                                                                                                                                               | Use a new match script, not the story's                                               |
| Starting places   | Exactly four in every arena (`spawns` in `src/maps/*.js`)                                                                                                                                                         | Six, in two groups                                                                    |
| Arena size        | Four outdoor arenas reach 68 m from the middle, the four halls 36 to 42                                                                                                                                           | 3v3 outdoors first; halls stay 2v2                                                    |
| Triangles         | 265,000 to 287,000 at the peak against a budget of 300,000; four skaters are 201,000 of it (`HANDOFF.md`)                                                                                                         | Two more at full detail add about 100,000, so lighter models are needed               |
| Rushes            | They leave out anybody with a side (`src/core/rush.js:124, 245`)                                                                                                                                                  | Off in crew matches, which are busy enough                                            |
| HUD               | Bars are made per rival, and mates already show green (`game.js:540`, `game.js:2447`). The edge of the screen has room for eight (`src/ui/edge.js:8`)                                                             | Works. Mates out of view should be a small portrait, not a bar                        |
| Camera, targeting | The camera follows you and one foe (`src/camera/camera.js:250`). Lock and blows already skip mates (`src/core/math.js:33`)                                                                                        | Works. Needs a look at how crowded a phone gets                                       |

The good news: `src/effects/others.js` already draws many skaters with three levels of detail, and the iPhone held 59 pictures a second in town with 20 others (`TOWN-ONLINE.md`). That was without fights, so it is a good sign and not proof.

2v2 avoids nearly all of this: four skaters, four different bodies, four starting places.

### 3. The patent

Warner Bros. holds US 10,926,179. Google Patents lists it as active until August 2036, with two later patents in the family (11,660,540 and 12,201,908) and one more application pending.

**Avoiding a ranked hierarchy may not be enough.** As I read the claims there, the first one does not mention a hierarchy. Roughly: something happens between the player and one opposing character, and that changes the stored numbers of a **second** opposing character, and the game shows it. Hierarchy and rank come in the later claims of that patent, and in the main claims of 12,201,908. This is a layman's reading, not a legal conclusion.

**Fix:** an original design with hard rules, and a patent lawyer before release.

- Rivals are written by hand. Nobody is generated, promoted, demoted, scarred or given new traits.
- What you do to one rival never changes another rival's numbers, behaviour, rank or lines.
- No crew has a visible chain of command that moves.
- What grows is **yours**: your recruits and your rank. Rival strength follows the cup you enter.
- Do not use "nemesis" in the game, in the store text or in file names.

Ask the lawyer about what exists too: beating street members opens the boss fight (`src/progress/save.js:538`), and rivals in Coil Duels got stronger with every duel you won, until that was removed (`src/progress/wars.js:106`).

### 4. Too many bars already

A player has volts, levels, skill points, style tiers, chapter stars, match wins that open gangs, parts, Coil Duel wins and 135 capsules. Two more bars would bury them.

**Fix:** ranks are **badges, not bars**. Your rank is the highest cup you have won. No rank points and no new currency. Recruits have no level.

### 5. A rank against bots means nothing to other people

Beating bots shows that you have played, not that you are good.

**Fix:** keep two things apart. **Solo Rank** and **Crew Rank** are progress against bots and say so. A rating against people comes later, under another name, from server matches only. The two never mix.

### 6. Cheating

Saves are a file in the browser that anybody can edit (`TOWN-ONLINE.md`). A friend's game sends its own save to the host (`src/net/room.js:336`), and the host's game decides the result.

**Fix:** local ranks give looks and bot cups only, so cheating hurts nobody. A rating for people needs accounts and results decided by the server in `server/`, which runs on the home network only today. No leaderboard before that.

### 7. Equal power online

If recruits add strength, whoever played longer wins. "Even" rooms level skills and parts, but moves and styles already come along (`src/net/room.js:190`).

**Fix:** recruits are sidegrades with the same fixed health and damage for everybody. In an even room each side picks from all 24, owned or not; owning one only brings its look and title. Check each pair with bot matches, as `tools/style-balance.mjs` does for styles.

### 8. Losing a recruit feels bad

Weeks with somebody, gone in one match, makes people quit or reload.

**Fix:** nobody is ever lost for good. Lose a Callout (below) and the recruit **sits out your next cup match**. That is all.

### 9. Poaching can empty the gangs

If you take all three, the crew has nobody left to fight with. Corners also go empty once a boss is beaten (`game.js:3009`), which would lock out late recruits.

**Fix:** **one member from each crew.** The other two and the boss make exactly three, so every crew can always field a 3v3 team. It also turns 24 names into eight real choices. You may swap: the old one goes home, and you can win them back at no cost. Members stay reachable on the crew's page after the boss is beaten.

### 10. Names and bodies

- All 24 share four bodies. A recruit may have to change body if you play theirs. They need a strong mark of their own: crew colour, name tag and portrait.

## 3. The design

### Solo Rank

One bracket of eight named skaters: three duels, each a best of three. `war.js` already plays such a duel. Other results are simply written in. Lose and you start the cup again; there is no entry fee.

| Rank    | Cup        | Opens with           |
| ------- | ---------- | -------------------- |
| Courier | none       | the start            |
| Local   | Corner Cup | 5 match wins         |
| Known   | Ward Cup   | a tier 1 boss beaten |
| Feared  | City Cup   | a tier 2 boss beaten |
| Legend  | Crown Cup  | a tier 3 boss beaten |

Prizes are volts, a title and a look.

### How a member joins

1. **Beat them in the street.** That is saved already (`street` in `src/progress/save.js:138`).
2. **Do them one favour**, by kind, so that you learn what they are good at:

| Kind    | Favour                         |
| ------- | ------------------------------ |
| Rookie  | Win any match                  |
| Flyer   | First or second in a Trick Jam |
| Blocker | Parry five blows in one match  |
| Slinger | Win a drone rush               |
| Brute   | Win a Coil Duel                |
| Ace     | Beat them again, best of three |

3. **They offer to join.** You say yes, or swap them for the one you have from that crew.

It is always clear what is missing, and there is no luck in it.

### What each gives

A recruit has one **habit** that is always on and one **call** that you trigger. Six roles cover all 24. Names differ in crew, look and lines at first, and get a small twist each later.

| Role                  | Members                                   | Habit                                       | Call                                      | Suits                           |
| --------------------- | ----------------------------------------- | ------------------------------------------- | ----------------------------------------- | ------------------------------- |
| **Hustler** (rookie)  | Pim, Dash, Ticket, Silt, Transfer, Tattle | Picks up power-ups and drops one near you   | Runs in and draws a rival off you for 4 s | Beginners, Kiri                 |
| **Diver** (flyer)     | Swift, Spare, Token, Wren, Pogo           | Goes for whoever is in the air or on a roof | Dives on your target and pops them up     | Juno, air chains                |
| **Wall** (blocker)    | Kerb, Moss, Turnstile, Stone, Usher       | Stays between you and the second rival      | Guards your back for 3 s                  | Kiri, anybody who rushes in     |
| **Spotter** (slinger) | Newt, Marbles, Flash, Clamp               | Shoots at whoever runs away                 | One shot that breaks a guard              | Bo, who is slow to reach people |
| **Breaker** (brute)   | Anvil                                     | Cracks plating                              | Charged heavy that throws them at a wall  | Vale, trick fighters            |
| **Mirror** (ace)      | Lark, Understudy, Vesper                  | Fights like you, with no weakness           | Hits your target from the other side      | Good players, any style         |

Anvil is the only brute, and is from a tier 3 crew. That makes Anvil a prize, which is fine.

### Calling them on a phone

The right thumb has ten buttons already (`TOUCH.buttons`, `src/core/config.js:1758`), so **no new one**:

- **Your lock is the order.** Whoever you lock on to is who the call hits.
- **Hold Weapon to call.** A tap still uses the weapon. Holding it does nothing today (`GLASS`, `src/core/touch.js:28`). Check that a tap still feels instant, since the game now has to wait and see whether it is a hold.
- It costs 40 of the **power** you already have, the same as a special, so it is a real choice. Then it rests 12 s (suggested).
- The recruit's portrait by your health bar shows health and whether the call is ready.
- With two recruits in 3v3, the call goes to whoever is ready and nearest. No wheel, no menu.

### Crew Rank and 3v3

Same badge idea: the best crew cup you have won.

| Crew Rank | Cup                    | Opens with                       |
| --------- | ---------------------- | -------------------------------- |
| Duo       | Tag Cup, 2v2           | 1 recruit                        |
| Crew      | Block Cup, 2v2         | 2 recruits and the Tag Cup       |
| Outfit    | City Crew Cup, **3v3** | 3 recruits and the Block Cup     |
| Top crew  | Crown Crew Cup, 3v3    | 5 recruits and the City Crew Cup |

So **winning the Block Cup with three recruits unlocks 3v3.** You may choose who rides before each match, once you have seen the other side.

Team rule: a side is out when all of it is out. If you go down and your recruit still stands, you watch for up to 10 s and come back with 30% health, once a match. The same goes for recruits.

### They want them back: the Callout

Every third crew cup match, one crew whose member rides with you calls you out: their boss and one member against you and that recruit. The line-up, numbers and lines of each Callout are written by hand, one for each crew. It comes on a fixed schedule, and recruiting somebody only decides which of the eight can come up. Put this one to the lawyer too.

- Win: volts, and a patch for that recruit's jacket.
- Lose: they sit out your next cup match.
- Say no: nothing happens.

### What is saved

`crew: { district: 2, … }` (which member from each), `favours`, `cups` (best solo and best crew) and `bench`. `clean()` has to check all of them.

### Online

- Packets are not the limit. Measured with bots: 1,029 values for four skaters and 1,425 for six, with room for 4,096 (`src/net/wire.js:193`). That is about 30 KB/s against 41 KB/s for each player, before the connection's own overhead.
- The buttons are close to full: 22 of them travel as bits in one number that holds 24 safely (`src/net/wire.js:38`). The call makes 23. It must also be added to `TAPS` by hand.
- Seats are the limit: a seat **is** one of four characters (`src/net/room.js:77, 134, 156`; `src/net/public.js:50`). 3v3 between people needs seats apart from characters, and a higher `PROTOCOL`.
- First online step: 2v2 with two people on a side and no recruits. It needs only sides and the new end of a match.

## 4. Build steps

| #     | Step                                                                                                                                                                                                                                   | Size               | Ships alone?                                              |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | --------------------------------------------------------- |
| **1** | **Team match, 2v2:** a new script in `src/story/`, a side wins, the limit on attackers counts for all, ally bot with two roles (Wall and Diver), the call on hold Weapon, mate's portrait. Started from a test link with Stone or Wren | **Medium**         | **Yes. This is the smallest version that proves the fun** |
| 2     | Recruiting: favours, offer, one from each crew, crew page, save. All six roles                                                                                                                                                         | Medium             | Yes, with 1                                               |
| 3     | Solo cups and Solo Rank, from the duel in `war.js`                                                                                                                                                                                     | Medium             | Yes, without 1 and 2                                      |
| 4     | Tag Cup, Block Cup, Crew Rank, Callouts                                                                                                                                                                                                | Medium             | Yes, with 1 and 2                                         |
| 5     | Six skaters: place number apart from character, hit memory, lighter models in fights, six starting places outdoors. Measure on the iPhone first                                                                                        | Large              | No, but nobody sees a change                              |
| 6     | 3v3 cups                                                                                                                                                                                                                               | Small after 5      | Yes                                                       |
| 7     | Online 2v2 for people, then 3v3 seats                                                                                                                                                                                                  | Medium, then large | Yes, each                                                 |
| 8     | Rating for people: accounts, public server, server decides                                                                                                                                                                             | Large              | Later                                                     |

**Stop after step 1 and play it.** Go on if you use the call without being told to, if you notice when the recruit is missing, and if Stone and Wren feel different. If not, fix the ally before anything else; ranks will not save it.

Talk to the lawyer before step 2 ships, as that is where the system becomes visible.

## 5. Decisions for you

1. **2v2 first, with 3v3 as the later prize?** I recommend yes. It tests the fun without the large job in step 5.
2. **One recruit from each crew, eight at most?** I recommend yes. It makes each pick matter and leaves every crew able to field three.
3. **Can you lose a recruit for good?** I recommend no: they sit out one cup match.
4. **Ranks against bots as badges only, and a separate rating for people later?** I recommend yes. It needs no server now and promises nothing we cannot protect.

## What was not checked

- **Patent:** claims and status were read on Google Patents through a tool that summarises, not in the US patent office's own records. I did not check patents outside the US, the text of the pending application or who owns the family today.
- **Phone:** six fighting skaters have not been measured on an iPhone.
- **Fun:** the ally, the call and all suggested numbers are untested.
- No tests or builds were run. The packet sizes come from a small script outside the project, in one arena, with bots.

Sources: [US 10,926,179](https://patents.google.com/patent/US10926179B2/en), [US 11,660,540](https://patents.google.com/patent/US11660540B2/en), [US 12,201,908](https://patents.google.com/patent/US12201908B2/en).
