# Earned moves: the plan

The order of work below is built, apart from sorting the capsules by move (step 3). Decided with question cards on 30 December 2026:

- A new skater can skate, jump, fight, guard and ride a wall for about a second. The rest is earned.
- Each rival crew is the master of one move. Win its race or fight on its ground, beat its boss, and the move is yours. The skill tree then improves it.
- Online, everybody brings what they have earned.
- The full set takes 5 hours or more. Saves keep the moves of what they have already won.

## What a new skater has

| Number          | Today    | At the start                |
| --------------- | -------- | --------------------------- |
| Push speed      | 15.5 m/s | 13 m/s                      |
| Boost           | 23 m/s   | 17 m/s                      |
| Highest speed   | 36 m/s   | 22 m/s                      |
| Wall ride       | 1.6 s    | 1 s                         |
| Jump off a wall | full     | a plain hop                 |
| Air dash        | yes      | no                          |
| Boosted jump    | yes      | no                          |
| Rail            | 17 m/s   | 13 m/s, no hop rail to rail |

These are first guesses, to be tuned by playing. They are `START` in `src/core/config.js`.

## What differs from the plan

- **The short wall ride climbs less.** With jump held, nearly every ride reached the top of its wall within a second, so a shorter time alone took nothing away. A beginner now gets some 3 m up; the long ride goes up to the roof.
- **Wall launch comes with level 2.** It is too much a part of fights to wait for the fifth crew, so White Bell gives the Bell parry instead: it fills the rocket and throws back whoever else is near (`TOLL`).
- **Moves that came with a level are kept.** Rail speed 3, Air dash 4, Highest speed 6 and Second dash 8 were given by level until their crews were there; `kept` in a save holds them.
- **Lift is the way round a lock.** Three different tricks landed in a row, and the next wall is ridden as with the long wall ride, at no fuel. It makes every roof a matter of skill or of progress. Numbers: `STUNT.lift` and `liftTime`.
- **The order is free within a tier.** Three crews can be fought from the start; the others open by progress, by match wins or by finding their hideout (`GANGS`). Every boss drops a mod to wear with the move.
- **Saves hold no list of moves.** What is won follows from the chapters that are done, so the two cannot disagree. An old save past Level Zero counts its two chapters as done.
- **Level Zero** has a race of 12 gates up the car park, and its boss, Attic. Last Train, Recess and Floodlight have two each as well, so there are 20 chapters.

## Eight crews, eight moves

Four crews exist, with three chapters each. The four indoor arenas have none yet. Their crews are new, and their names are only suggestions.

| Order | Crew             | Ground           | Move                   | Won in               |
| ----- | ---------------- | ---------------- | ---------------------- | -------------------- |
| 1     | Night Shift      | Night district   | Full boost             | today's chapters 1-3 |
| 2     | Level Zero (new) | Kagari Parking   | Boosted jump           | race up three floors |
| 3     | Low Tide         | Storm drain      | Long wall ride         | today's chapters 4-6 |
| 4     | Last Train (new) | Underground      | Rail speed and hops    | race on the rails    |
| 5     | White Bell       | Cloud shrine     | Wall launch            | today's chapters 7-9 |
| 6     | Recess (new)     | Kagari Playhouse | Air dash               | tag game, then fight |
| 7     | Floodlight (new) | Kagari Dome      | Highest speed          | cup of three matches |
| 8     | Iron Crown       | Iron harbor      | Second dash in the air | chapters 10-12       |

About 40 minutes each makes a little over 5 hours.

## What it touches

- **Story:** a chapter may only ask for moves its player has. Chapter 2 is a rooftop race that uses boosted jumps today, so its route needs a slower way up.
- **Town:** capsules on high roofs become goals for later. Every capsule has to be reachable once all moves are earned, and the first ten or so from the start. A test should check both.
- **Bots:** they plan their ways with every move. In the town, story and bot matches they need the set of the crew they belong to.
- **Training course:** the lesson of a move belongs right after it is won, not at the start.
- **Skill tree and parts:** skills and parts that improve a move wait until it is earned. Cloudstep boots give a dash, which would go round the gate.
- **Online:** the moves of each skater go to the host with the hello, and `PROTOCOL` rises. A new player against a veteran is at a clear loss, and there is no matchmaking yet. The lobby should at least show how many moves each has.
- **Saves:** a new list `moves`. Old saves get the moves of the chapters they have won.

## Order of work

1. The list of moves on a skater, the start numbers, locks in the controller, old saves. Tests that no locked move can be made.
2. The first three crews with the lesson after each win. Then play it: does the first half hour still feel good?
3. The town: which capsules when, signs that show whose ground it is and what is to be won.
4. The other five crews, bots, online.
