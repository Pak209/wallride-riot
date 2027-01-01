# Fighting styles

Built on 1 January 2027; how it plays is in GAMEPLAY.md. What came out otherwise than planned below:

- The third challenge is to win a fight in which the style move landed 8 times, not to land it on every rival: in chapters foes come and go.
- Levels are slower than the table says: 5 after about 6 matches, 20 after about 80.
- Balance: bots with full styles won 47% of 216 matches, the same bots without 49%. `node tools/style-balance.mjs` measures it.
- Not built: Dez showing a new move in a drill when it is won. The report names it and says how to do it.
- Not tried by thumb on a phone yet: whether Guard after a blow that landed comes out when a parry was wanted.

Decided with question cards on 1 January 2027:

- **Own combo moves.** Each skater gets moves nobody else has, on the buttons that are there already.
- **Three tiers with a path.** Tier 1 is a new move, tier 2 a choice of two forms of it, tier 3 its finisher. The paths are the two each skater has in the skill tree today.
- **A level, then a challenge.** The level opens a tier, a feat in a fight wins it. Advanced tricks come the same way.
- **Online: bring your moves, at equal power.** A tier adds something to do, never more damage.

Everything below is a proposal that follows from those four. Names and numbers are first guesses.

## One gesture for all of them

The style move is **Attack, then Guard, once a blow has landed**. On a phone that is a slide from Attack up to Guard; on keys and controllers the same two buttons. After a blow that missed, Guard parries as it does today.

The finisher goes one further: **Attack, Guard, Attack**. So there is one thing to learn, and each skater answers it differently.

## The four styles

| Skater     | Style                      | Tier 1: the move                                                 | Tier 2: pick one                                                                              | Tier 3: the finisher                                                  |
| ---------- | -------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Kiri Vance | Quick, never where you hit | **Slip behind:** rolls round the rival and stands at their back  | **Lightning:** two fast jabs on the way round. **Slip:** the next blow at her misses          | **Short circuit:** a burst of blows from behind that ends in a launch |
| Bo Mardell | Heavy, walks through blows | **Shoulder in:** a shove that one light hit cannot stop          | **Wrecking ball:** throws them at the nearest wall. **Iron wall:** it also turns a heavy blow | **Demolition:** off the wall and straight into the ground             |
| Juno Reyes | Lives in the air           | **Lift off:** a rising spin kick that takes both of them up      | **Whirlwind:** pulls a second rival in. **Feather:** she hangs in the air a moment longer     | **Skyfall:** rides the rival down and bounces off for another trick   |
| Vale Sato  | Tricks and answers         | **Fake out:** a blow that stops short; whoever guards it is open | **Showstopper:** a second, real blow follows. **Smoke:** Vale ends up two metres to the side  | **Curtain call:** answers any blow during the fake with a throw       |

The path can be changed between fights for volts. Tier 3 looks different on each path but does the same.

## Levels, feats and tricks

Levels are those of the skater, not of one's best.

| Tier | Level | Matches, roughly | The feat                                                             | The trick that comes with it    |
| ---- | ----- | ---------------- | -------------------------------------------------------------------- | ------------------------------- |
| 1    | 5     | 3                | Three launcher chains in one fight                                   | A double of any flip or spin    |
| 2    | 12    | 12               | Land the style move five times without being hit between             | One trick of the skater's own   |
| 3    | 20    | 30               | Win a story fight or match with the style move landed on every rival | Their own trick off a wall ride |

Matches are worked out from about 550 XP each, which bots earn, at today's levelling. The review says levelling is too fast; slowing it moves these too.

- A feat counts in any fight, story or online, and shows on the "Next" line under the portrait once the level is there.
- Winning one shows the move at once: Dez's hologram does it, you do it back, as in the training course.
- Tricks follow the rules there are: different ones in a row, and a clean landing.

## What keeps it fair

- A style move costs no power but has a recovery like that of a heavy blow. It can be parried. Nobody is hit more than six times in a string, as today.
- Tier 2 and 3 do no more damage than the blows they replace. Playtests have to show it: with every tier against none, equal bots should win 45 to 55% of the time.
- Passive skills do add damage online today. Equal power for the styles alone leaves that as it is. Whether skills are evened out online too is still open.

## What could go wrong

- **Guard after a blow that landed** is how careful players defend. If the style move comes out when they wanted a parry, the gesture has to change. This is the first thing to try by thumb.
- **Mashing beats early fights.** Until foes guard against repeated light blows, nobody needs a style move. That fix comes first.
- **Animation is the largest part.** Twelve moves, and tier 2 doubles four of them. They are made in code like all others; no credits are needed.

## Order of work

1. Foes that guard after repeated light blows, from the second fight on.
2. Kiri, tier 1 only, with its feat. Play it on a phone. Decide on the gesture.
3. Kiri, tiers 2 and 3, and the "Next" line for feats.
4. Bo, Juno and Vale, one at a time, each with 240 bot matches.
5. The tricks.
6. Bots and story bosses use the styles. `PROTOCOL` goes up with the first new move.
