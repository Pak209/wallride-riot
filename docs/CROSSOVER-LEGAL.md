# Crossover: what we keep to, and what a lawyer must check

Written on 1 January 2027. **This is not legal advice and nobody here is a lawyer.** It says what we built, which lines we do not cross and why, so that a patent lawyer can check it quickly. Have that check done before the game is sold or released to the public.

Crossover is our name for recruiting skaters from rival crews. We do not use any other game's name for a feature like this, in the game, the store text or file names.

## The patents we stay clear of

All three carry the same title, name Warner Bros. Entertainment Inc. as owner, go back to 26 March 2015 and are US patents.

| Patent           | Granted     | Runs until, as shown by Google | Independent claims |
| ---------------- | ----------- | ------------------------------ | ------------------ |
| US 10,926,179 B2 | 23 Feb 2021 | 11 Aug 2036                    | 1, 19, 36          |
| US 11,660,540 B2 | 30 May 2023 | 11 Apr 2036                    | 1, 14              |
| US 12,201,908 B2 | 21 Jan 2025 | 25 Mar 2036                    | 1, 13, 20          |

A further application, 18/978,236 (published as US 2025/0108303 A1), may still be open. Its claims can change.

**How sure this is:** the claims were read on Google Patents through a tool that puts pages in its own words, not in the patent office's records. Google calls its dates and status assumptions. Patents outside the US were not searched.

### What the claims have in common, as we read them

1. The player's character meets a **first** computer-controlled opponent.
2. Something happens between the two, or the meeting ends in a certain way.
3. Because of that, the stored values of a **second** opponent change.
4. That second opponent then acts by the changed values, or the game shows the change.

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

`test/cups.test.js` checks lines 1, 2, 3, 4 and 6, and that the word is nowhere in the game. Its tests are called "guardrail". **Do not change those to make something pass: change the idea.**

### Two things we changed for this

- **The callout.** The plan had you fight the old crew's boss to keep a recruit. Then a fight with one opponent would have changed another. Now you skate against the recruit: beat them and they stay, lose and they go back.
- **Parts Wars.** Every war you won made all later rivals a little stronger. That is gone.

## What to ask the lawyer

1. Does Crossover as built fall under any independent claim of the three patents, or under the open application as it stands now?
2. While you skate with a recruit, a **teammate** acts by your order: calls make rivals turn on that teammate for 4 seconds. Is that only ordinary fighting behaviour?
3. **Beating a crew's three members in the street opens the fight with its boss** (`src/progress/save.js`). Nothing about the boss changes, only whether you may fight. Chapters or match wins open it too. Is that far enough away?
4. Whoever you take from a crew no longer stands on its corner, so somebody else does. Is that a change to a second character? Nothing about them changes but who is out.
5. The rules for countries we want to sell in, as only US patents were looked at.
6. Is "Crossover" free to use for this, and are "Wallride Riot" and "Kick Coils" free as names?

Please send them this file, `docs/CREW-RANKS-PLAN.md` and a build.

## Volts and cups

Cups have an entry fee and a prize, both in volts. So that this stays a game and is not gambling:

- **Volts are never sold for money**, and cannot be traded in or passed on. They come from playing only.
- Nothing sold for money may turn into volts, a cup entry or a prize. Looks may be sold, as long as they give nothing else.
- The fee and the prize are shown before you enter, and nothing is drawn by chance.

If we ever want to sell volts, cup fees have to go first, or the lawyer has to clear it. Parts Wars, where parts are the stake, falls under the same rule.
