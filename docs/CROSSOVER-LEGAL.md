# Crossover: the lines we keep to

Written on 1 January 2027, checked against the full claims the same day. **This is not legal advice and nobody here is a lawyer.** It says what we built, which lines we do not cross and why. Keeping to it makes a claim against the game less likely. It cannot rule one out.

Crossover is our name for recruiting skaters from rival crews. We do not use any other game's name for a feature like this, in the game, the store text or file names.

## The patents we stay clear of

All three carry the same title, name Warner Bros. Entertainment Inc. as owner, go back to 26 March 2015 and are US patents.

| Patent           | Granted     | Runs until, as shown by Google | Independent claims |
| ---------------- | ----------- | ------------------------------ | ------------------ |
| US 10,926,179 B2 | 23 Feb 2021 | 11 Aug 2036                    | 1, 19, 36          |
| US 11,660,540 B2 | 30 May 2023 | 11 Apr 2036                    | 1, 14              |
| US 12,201,908 B2 | 21 Jan 2025 | 25 Mar 2036                    | 1, 13, 20          |

A further application, 18/978,236 (published as US 2025/0108303 A1), may still be open. Its claims can change.

**How sure this is:** every independent claim of the three patents and of the open application (37, 44, 51) was read in full on Google Patents. Dates and status are Google's. Patents outside the US were not searched, but Google lists none in this family. An answer to the patent office of October 2026 on the open application was not read, so look at its claims again before release.

### What the claims have in common, as we read them

1. The player's character meets a **first** computer-controlled opponent.
2. Something happens between the two, or the meeting ends in a certain way.
3. Because of that, the stored values of a **second** opponent change.
4. That second opponent then acts by the changed values, or the game shows the change.

The second patent does not ask that the game shows the change. It names **the player's defeat** as one of the things that may set it off. The open application only asks that the first opponent's status changes and that this affects a second one.

A chain of command is **not** needed in the main claims of the first two patents. Leaving out ranks is therefore not enough. The third patent adds a faction with ranks.

## Our lines

The step we never take is number 3. **What happens between you and one skater changes only that skater's standing with you, and your own side.**

| #   | Line                                                                                              | Where it is kept                    |
| --- | ------------------------------------------------------------------------------------------------- | ----------------------------------- |
| 1   | What you do to one skater never changes another one's strength, moves, look, lines or standing    | `src/progress/crossover.js`         |
| 2   | Nobody is made up by the game, promoted, demoted, scarred or given new traits. All 24 are by hand | `src/story/crews.js`, a frozen list |
| 3   | A crew has no chain of command that moves. Its tier is a fixed number                             | `src/story/crews.js`                |
| 4   | How good rivals are follows from the cup you enter and its round, never from earlier meetings     | `src/progress/cups.js`              |
| 5   | Nobody remembers a fight and comes back changed by it                                             | no such thing is saved              |
| 6   | An old crew's callout comes by counting finished crew cups, and takes turns. No fight sets it off | `notePlayed` in `crossover.js`      |
| 7   | A callout is a duel with the recruit it is about. Nobody else is in it and nobody else changes    | `startCallout` in `game.js`         |
| 8   | Losing a story fight makes the **player** tougher for the next try. The foes stay as they are     | `begin` in `src/story/story.js`     |
| 9   | A foe learns only from blows at themself, never from what was done to another                     | `jabs` in `src/combat/combat.js`    |

The districts follow the same lines (`src/progress/claims.js`): a duel for a ward changes only who holds it, a crew comes to take one back by counting finished duels and in turns, and how good anybody is goes by the player's level. `test/claims.test.js` checks that.

`test/cups.test.js` checks lines 1, 2, 3, 4 and 6, and that the word is nowhere in the game; `test/story.test.js` checks 8 and `test/styles.test.js` 9. The tests are called "guardrail". **Do not change those to make something pass: change the idea.**

### Four things we changed for this

- **The callout.** The plan had you fight the old crew's boss to keep a recruit. Then a fight with one opponent would have changed another. Now you skate against the recruit: beat them and they stay, lose and they go back.
- **Coil Duels.** Every war you won made all later rivals a little stronger. That is gone.
- **Failed tries.** A crew you lost to used to come back weaker. That was the closest thing we had to the second patent, and it was nowhere near Crossover.
- **Jabs.** Once you had only jabbed at one foe, the next one guarded too.

## What is left, and why we leave it

- **Beating a crew's three members in the street opens the fight with its boss.** The boss does not change, only whether you may fight. Chapters and match wins open it as well. Opening the next level is as old as games are.
- **Whoever you recruit is no longer on their corner or in their crew's cup team**, so somebody else is. Nobody's settings change, only who turns up.
- **Calls make rivals turn on a mate for 4 seconds.** A button of the player sets that off, not what happened with another rival.
- **A boss calls for help when its health drops.** New foes arrive with fixed settings; nobody who is there changes.

Before adding a rule, ask: _does what happened with one opponent change how another one fights, looks, talks or ranks?_ If yes, change the player instead, or leave it out.

## Names and looks

- The project takes ideas, never names, characters, designs or levels from other games and comics (see GAMEPLAY.md). "Parts Wars" and the title "Storm rider" were too near to _Air Gear_ and are now **Coil Duels** and **Tailwind**.
- Not checked in the official trademark registers yet: whether "Skyline Kick", "Kick Coils" and "Crossover" are free as names. Do that before the store page.
- Songs and pictures came from the owner of the project. Keep a note of how each was made and the terms of the tool, in case somebody asks.

## Volts and cups

Cups have an entry fee and a prize, both in volts. So that this stays a game and is not gambling:

- **Volts are never sold for money**, and cannot be traded in or passed on. They come from playing only.
- Nothing sold for money may turn into volts, a cup entry or a prize. Looks may be sold, as long as they give nothing else.
- The fee and the prize are shown before you enter, and nothing is drawn by chance.

If we ever want to sell volts, cup fees have to go first. Coil Duels, where parts are the stake, falls under the same rule.
