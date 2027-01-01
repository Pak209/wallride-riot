# Writing motion for Wallride Riot

For whoever writes the motions. You think in timing, weight and arcs; the runtime does the physics, the change from
one motion to the next, and makes four different people of it. How it does that is in `DEVELOPMENT.md` under "How
skaters move".

## 1. Who does what

| File                         | What is in it                                                                                   |
| ---------------------------- | ----------------------------------------------------------------------------------------------- |
| `skating.js`                 | standing, stride, curves, slides                                                                |
| `air.js`                     | jumps, tricks, falls, walls, rails and landings; `skating.js` calls it                          |
| `strikes.js`                 | every blow, and which clip a move plays                                                         |
| `armed.js`, `one-handed.js`  | the blows with bat and stick; with knuckles, boomerang and slingshot                            |
| `arms.js`                    | works out arms from where the hands are and where the weapon points, once, when clips are built |
| `carry.js`                   | how weapons are carried and held as a guard; power-ups                                          |
| `reactions.js`               | guard, parry, the clash, dodge, catch, victory, defeat; how a body that is thrown turns         |
| `hits.js`, `falls.js`        | what a blow does to somebody on their skates; and to a body that nothing holds up any more      |
| `ANIM` in `src/core/config.js` | all numbers of the runtime: springs, times, the four builds                                   |
| `clip.js`                    | the format: turns what you wrote into tracks                                                    |
| `motion.js`                  | what a body feels: speed, lean, stride clock, landings, air, tumbling                           |
| `body.js`                    | stands up in the pose: skates on the ground, balance, knees, arms out of the trunk              |
| `animator.js`                | order of the layers, change of motion without a pop, loose springs, reaching for the foe, holding weapons |
| `room.js`                    | walls beside him: the body is held off them, leans less, has a hand on them                     |
| `ground.js`                  | how high the ground is where a skate is drawn, a little beside the place the game has for him   |
| `springs.js`, `turns.js`     | the maths                                                                                       |
| `retarget.js`, `hands.js`    | the rigged models follow the skeleton that all this moves                                       |
| `sway.js`                    | hair and cloth, by physics alone                                                                |

You need the motions, and now and then a number in `ANIM`. A picture is made in this order, each on top of the last:

1. `Skating.ride` writes a whole pose: `STAND` first, then stride, curve, slide, air, wall, rail, landing.
2. `Strikes.hold` (carried weapon), `Reactions.defend` (guard, parry, catch, dodge), `Strikes.useItem`.
3. `Strikes.swing`: the clip of the blow that is on.
4. `Reactions.suffer`: hits, floor, victory, defeat.
5. The runtime: carries on from the last picture without a jump, loose springs, reaches for the foe, balance, legs, hands.

A clip says only what it cares about. What it leaves out goes on underneath: a blow without legs is struck out of the stride.

## 2. Axes, signs, units

Degrees and metres, on **Kiri's body** (hip joints 1.067 m up on straight legs, shoulders 1.52, arm to the knuckles 0.68).
Longer and shorter legs scale places by themselves. Origin: the skater's own spot on the ground. **+x is the skater's left,
+y up, +z ahead.**

Turns are always _pitch, turn, roll_ in this order: **pitch + is forwards / head down, turn + is to the left, roll + is to
the right.**

**Places of hands and skates are `[ahead, OUT, up]`.** OUT is away from the middle on that hand's or skate's own side:
+0.1 is to the right for the right hand and to the left for the left one. A hand across the body is negative.

### The words of a pose

| Word                        | Numbers                                | Meaning                                                                                                                                                                                                   |
| --------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `turn`                      | degrees                                | the whole body round, skates and all. Goes on past 360; never unwound. **All places in the pose are then in the turned body's frame**                                                                     |
| `flip`, `cart`              | degrees                                | the whole body over: forwards +, to its right +. In the air about the middle of the body                                                                                                                  |
| `high`                      | share                                  | height of the hips, 1 = straight legs. Write `low(0.2)` for 20 cm lower                                                                                                                                   |
| `side`, `fwd`               | metres                                 | hips to the left / ahead. With `bal: 1` it is how far the WEIGHT is off the skates that carry it; with `bal: 0` it is the hips' own place                                                                 |
| `P`                         | `[ahead, left, up]`                    | the hips' own place against standing straight: `[0.46, -0.05, -0.23]` is 46 cm ahead, 5 to the right, 23 lower. Means `bal: 0` unless `bal` is given. Best for blows                                      |
| `bal`                       | share, or `[side, ahead]`              | how much the runtime puts the weight over the skates                                                                                                                                                      |
| `lean`                      | share                                  | how much of the lean that is felt is shown: 1 skating, .35 in blows (by itself), more in a slide                                                                                                          |
| `slip`                      | 0 to 1                                 | 1: planted skates may point across their way (slides, rails). 0: they turn to where they roll                                                                                                             |
| `hips`                      | `[pitch, turn, roll]`                  | of the pelvis, against the way the skater faces                                                                                                                                                           |
| `chest`                     | `[pitch, turn, roll]`                  | of the rib cage, **also against the way he faces, not against the hips**. The difference to `hips` is the twist: keep it under 45 degrees, 60 for a moment                                                |
| `head`                      | `[pitch, turn, roll]`                  | on top of where he looks                                                                                                                                                                                  |
| `look`                      | share                                  | how much the head looks for itself: at the foe, round the bend, at the landing                                                                                                                            |
| `ra`, `la`                  | `[forward, out, bend, twist]`          | upper arm forward and out from hanging, elbow bend (0 straight), and turn of the upper arm: + takes the hand outwards. Against the chest                                                                  |
| `rh`, `lh`                  | `[ahead, out, up]`                     | the knuckles' place. Wins over `ra` as far as `rhw` says (1 when given). **Give `ra` as well**, roughly the same way: it is what the arm goes back to, and it says where the elbow is                     |
| `rs`, `ls`                  | `[ahead, up]`                          | the shoulder pushed after a blow, against the chest, in metres: up to 0.07 ahead, 0.03 up. The collarbone turns for it, the arm starts from there                                                         |
| `rw`, `lw`                  | `[towards palm, to little finger, over]` | wrist. `over` + turns the palm down                                                                                                                                                                       |
| `r`, `l`                    | `[ahead, out, up]`                     | the middle of a skate's wheels. Up left out, or under 4 mm: it is **planted** and bears weight                                                                                                            |
| `rToe`, `lToe`              | degrees                                | the skate turned out. Planted skates turn to where they roll unless `slip`                                                                                                                                |
| `rPitch`, `lPitch`          | degrees                                | heel up +. On a planted skate the front wheels stay down                                                                                                                                                  |
| `rEdge`, `lEdge`            | degrees                                | ankle inwards +. The lean of the leg tips the boot by itself: rarely needed                                                                                                                               |
| `rKnee`, `lKnee`            | degrees                                | knee outwards +                                                                                                                                                                                           |
| `rLoad`, `lLoad`            | share                                  | who carries the weight. The balance puts the body between the skates by these                                                                                                                             |
| `rPlant`, `lPlant`          | 0 or 1                                 | only if you want something else than the rule at `r`                                                                                                                                                      |
| `tool`                      | `[azimuth, tilt]`                      | where a bat or stick points: azimuth from ahead, + to the left, tilt up. Sets `tw` 1                                                                                                                      |
| `two`                       | 0 or 1                                 | the left hand on the shaft too                                                                                                                                                                            |
| `loose`                     | share                                  | of the springs in chest, head, arms                                                                                                                                                                       |

Names in the code: `C.rhx` out, `C.rhy` up, `C.rhz` ahead, `C.rax` arm forward, `C.raz` arm out, `C.rel` elbow, `C.ray`
twist, `C.cx cy cz` chest pitch, turn, roll, `hx hy hz` hips, `nx ny nz` head. In the pose array angles are **radians**.

## 3. The five kinds of motion

```js
import { C, pose, clip, cycle, loop, turned, flipped, play, lay, add } from "./clip.js";

const GUARD = pose({ high: low(0.18), bal: 1, hips: [8, -18, 0] /* … */ }); // stands still
const CROSS = clip({ keys: [{ s: 0.05, … }, { at: 1, … }] }, move, build); // once
const CRUISE = cycle({ leg: […], arm: […], body: […] }); // a stride
const CROSSOVER = loop({ keys: [{ at: 0, … }, { at: 0.5, … }] }); // goes round, not the same on both sides

lay(o, GUARD, 0.5); // lays half of it over the pose o
play(CROSS, t, o, w); // the clip at t seconds; at 0 to 1 for cycle and loop
add(o, MORE, w); // adds its numbers
turned(GUARD); // the pose in a mirror
flipped(CLIP); // the clip in a mirror; flipped(c, true): a weapon stays in its hand
```

A pose may take over another: `pose({ ...LIKE_GUARD, high: low(0.1) })`; share key contents the same way.

**`cycle`** (the stride): `at` runs 0 to 1. `leg` and `arm` are written once, for the right side, over the whole round; the left
does the same half a round later. `body` is written for 0 to 0.5 and mirrored. `lead: { chest: -0.01 }` in rounds: minus
is later.

### Keys

| In a key        | Meaning                                                                                                                             |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `s: 0.07`       | seconds from the start of the motion                                                                                                |
| `at: 1`         | a beat of the move: 0 start, **1 contact**, 2 end of the active time, 3 end of the recovery; halves in between                      |
| `plus: 0.03`    | so many seconds after its `s` or `at`                                                                                               |
| `v: 1.3`        | speed through this key against the average on the way to it; also `{ arm: 1.6, chest: 0.9 }`                                        |
| `pin: true`     | this key is not moved by leads or builds. The contact always is                                                                     |

Between keys the curve is as smooth as can be and never goes past a key: a part turns round exactly at the key that says so.
**A first key says where the motion goes, not where it comes from:** a blow starts from wherever the body is.

### A clip

| In a clip   | Meaning                                                                                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `keys`      | the poses                                                                                                                                                            |
| `hit`       | `{ by: "rh" }`: what lands: `rh lh` fists, `r l` skates, `tool`, `body`. `both: true` both hands. `up` height it aims at (1.32). `side`, `at: [ahead, left, up]` in place of the foe's trunk, `s` when, `long` for a reach past him (the end of a weapon). `gives`: how far he goes in the very picture in which it lands, in metres (.22, at most 14 m/s); negative when he folds towards it, 0 when he only rocks. `far` (metres), `roll` (metres), `fast` (m/s): for a blow that rushes at somebody from further away than 3.2 m, how far off he may be, how far the body goes to him (.9 if it does not say; only the dive has more, and more looks as if he were pulled on a rope) and how quickly (`{ by: "body", at: […], far: 5, fast: 20 }`); it then meets him when the game finds him within its reach. `low: true`: at the nearer shin, whatever the trunk does. `back` (metres, .55): how far the hips may be drawn back for it. `hop` (metres, 1): how high it may jump at somebody. A list for a blow that lands more than once. **The flash of the hit is drawn there** |
| `lead`      | seconds a part is ahead of the keys (+) or behind (−). A number for all, or by part: `{ hips: 0.03, chest: 0.015, arms: -0.01, legs: 0.02 }`. Not given: 0. No blow uses it: **that the hips turn before the chest, and the chest before the fist, is written into the keys** |
| `whip`      | speed through the contact against the average on the way, by part: `{ rleg: 1.3 }`. Seldom needed. Not given: arms 1.1, wrist 1.4, tool 1.05, chest .65, hips and legs .5; and if a leg strikes (`by: "r"` or `"l"`) that leg 1.1 and the arms .5. Over 1.6 it overshoots the key and comes back |
| `out`       | the beat at which a part goes back to skating, until the end: `OUT`, `ROUND`, `AIR`. Legs first, hands last. Seconds in a clip that belongs to no move                                                             |
| `share`     | how much of a part belongs to the clip at all, 0 to 1: `{ leg: 0 }` leaves the legs to the skating                                                                                 |
| `end`, `dur`| length, in beats or seconds, if it is not that of the move                                                                                                                |
| `charged`   | a pose that is ADDED while the heavy is held back; gone by the contact. Start from `GATHER` (arms.js): lower, back over the rear skate, wound up further. The tremble, the dip when it is full and the jolt as it goes off come by themselves (`ANIM.gather`)                                                                                                       |

Parts are `root hips chest head rarm rfore rwrist rhand rleg` (the same with l) `tool other`; `arm`, `leg` mean both sides, `arms` all
of both arms, `legs` the same as `leg`.

**A word that is not in these tables is refused when the game loads**, in a pose, a key, a clip and a hit, and so are a key without `s`
or `at` and two keys at one time that say the same thing. The message names the word. Angles in radians and an `out` that should have been
a `left` pass: only a film shows those.

### What the four make of it

`ANIM.build` turns one set of clips into four people: `load` (over 1: winds up later), `gap` (time between hips, chest and fist),
`after` (how long it swings on), `depth`, `twist`, `low`, `wide`, `lean`, `swing`, `arms`, `quick`, `damp`, `loose`, `pace`, `land`. Write for Kiri;
look at Bo. Contacts are the same for all.

What they do most is further apart. Every cycle of the stride is written once and made into four by `four()` in `skating.js`: `way` in
`ANIM.build` has each one's trunk, height, push and free leg, `ARMS` how the arms swing, `ASIDE` the arm that does not (Juno's lies on her back,
Vale's trails). The comment `four ways to skate` says who they are. Take-off, flight and landing are `four` in `air.js`, the way they ride a wall
is `STYLE` there. `test/four.test.js` fails when they grow alike again.

## 4. What the runtime does by itself: do not write it

- **Lean.** The body leans along gravity and its own acceleration together (`ANIM.lean`), about the wheels; skates and hips first,
  then the chest. Gentle bends as physics has it (`atan(a / 9.8)`), hard ones softly less: 32 degrees at 11 m/s², 36 at 16, 41 at 26,
  never over 50 sideways and 25 ahead. Poses are written for an upright body and stand in the leaning frame. Do not lean a curve into
  `cart` or `roll`.
- **Balance.** With `bal` the weight (segment masses) is over the skates by their `Load`. Shift `Load` and the hips follow. **A blow written with
  `P` is taken as you say it, and nothing warns you.** `balanceBlow` in the numbers of the lab says how far outside of the skates the weight is:
  up to 30 cm is a lunge that the next push catches, more is somebody who falls over.
- **Contact.** At the contact frame the fist, skate or shaft is on the skin of the foe wherever he stands (up to 3.2 m), the hips take
  up to .9 m of it, the arm or leg up to .8, and the whole body turns up to 75 degrees towards him. What is still missing he whom it hits
  makes up: he is drawn up to .6 m nearer (`ANIM.reach.come`). The clip gives the way; write it for a foe
  1.8 ahead of the skater's own place (the hit point about 1.5). That is where they are when the bots fight, in a string and out of it: half
  of all hits between 1.6 and 2.2, `weave`, `spin` and `batHeavy` also at 1. Your `P` takes the hips half a metre to him, so on the
  screen the two are about 1 m apart, hips to hips. `up` is a height on somebody who stands: on one who is bent, thrown or lying it is the
  same place of his body, from the hips (.98) over the neck to the head (1.75).
- **Higher and lower.** At somebody who hangs more than half a metre too high the whole body jumps, up to 1 m (1.3 for the third kick), hangs
  for a moment and comes down on bent knees in about .2 s. From 1.1 m on `clipOf` takes `hopJab`, `hopCross` and `hopKick` in place of the light
  blows; every other blow is lifted as it is. In the air an elbow goes up by as much as .6 m to one who is as high, and a dive to one who is higher
  (`ANIM.reach.rise`). A dive is drawn up to 1.5 m away from where the game has it, so that the sole is on him, and turns to whoever
  is behind. The game ends it in the step of the hit; its clip goes on until .34 s after that (`ANIM.reach.tread`): the knee gives, and
  pushes the hips up. Write that part as if the move were still running.
- **Whom and when.** The runtime works out for every blow whom the game will find and in which step, also when nobody is the target yet, and
  comes late with him if he is late. Nothing to write.
- **Room between two bodies.** Drawn hips never come nearer than 1.05 m to those of whoever the blow is for, except in a blow that has to: that
  one stops at .57 m (.74 with Bo, his `girth`) until it lands. What is missing then is up to the arm or leg.
- **Walls beside him.** Write every pose as if there were none. `room.js` holds hips, shoulders, knees and head off them, takes away the lean
  there is no room for, a few pictures before it gets there, moves elbows, hands and skates out one by one and turns a weapon along them. Who is
  thrown at one faster than about 5 m/s gets a flat hand on it, unless he strikes, guards, is hit or holds a weapon in that hand.
- **Through the skin.** A fist or skate stops there and goes on 4 cm at most; the arm folds behind it. Write the follow-through as if nobody
  stood there: it is what you see when the blow misses.
- **The picture of the hit** is held for some frames (hit-stop). The reaction is already 62 % there in it, the one who strikes is at his
  contact key. Whoever is hit does not move from the spot in it. That is the picture everybody sees longest: make both poses good.
- **Knees in a landing.** How deep depends on the fall. You write what trunk, head and arms do.
- **Changes.** Every channel goes on with its place and its speed and is in the new motion after `ANIM.blend` seconds (blows: .72 of
  the windup, at most .17; head and the arm that does not strike .13 at least; arms 12 % later than hips). Nothing to write.
- **Whole turns** end facing the front, the way they were going; one that is broken off goes on or back, whichever is nearer.
- **Loose springs.** Chest, head and arms swing after what you write (`ANIM.loose`), less in a blow.
- **Skates** on kerbs, slopes, ramps, also where a lean, a blow or a wall has the body drawn beside its place; wheels along their own path; the
  heel up when a leg is too short. A free skate stays out of the ground as well, in a jump, a fall, a slam or on one knee: the knee gives,
  then the leg swings aside, then the hips come up (at most 3 m/s). So give a low pose the room it needs, or it is drawn higher than you wrote it.
- **From one wall round the corner to the next** the body swings over in .2 s, to the one across it comes up in between, and **from one rail to
  the next across a gap** it hops, up to 25 cm.
- **Joints.** An upper arm stops about 60 degrees behind the trunk when it hangs, 25 when it is level. Toes point at most 25 degrees
  down in a free boot. On the ground the heel comes up by itself when the shin leans over it by more than 50 degrees, and stays down
  when the shin leans back. A knee rests on the ground, never in it.
- **The stride** runs on walls too, by the speed up or along them. Wheels do not go into the wall on the way there.
- **Elbows** stay at the angles of `ra` when the hand is within 20 cm of its shoulder, fold to 35 degrees at most (a place inside the own
  shoulder is moved out), and go round the line from shoulder to hand at most 26 radians a second. A shaft that points along the forearm leaves the turn of the wrist as it was: keep `tool` 20 degrees and
  more away from the line of the forearm, or the hand looks as if it did not hold it.
- **Landings.** Skates and hands go on from where they were drawn; hands take .1 s to be back at their places. A hard landing
  presses a body that is low already less far down.
- **Free legs** go round in front of their own hip when a skate would pass through it, and do not turn faster than 34 radians a second
  (68 stretched), the knee not faster than 13 m/s round the leg. The leg that kicks is free of this.
- **A fist or a body blow lets go** of a bat or stick with the second hand; nothing to write.
- **Arms** keep out of the trunk, forearms go round the thighs. Head looks. Hit-stop, slow motion, network. In a picture that is held no
  joint moves.
- **Weight.** The drawn body gets faster or slower by 660 m/s² at most (`ANIM.reach.haste`, 11 m/s in a picture at 60 Hz), whatever the game, a
  lunge or somebody in its way do with it at once; it catches up without shooting past. For the last .15 s before it hits
  somebody it gets faster evenly instead, whatever that takes, and is there in time. Only a hit throws a body, or stops it dead.
- **Top speeds.** An arm goes round its shoulder at 30 radians a second (14 degrees, 15 cm at most, in a picture at 120 Hz), a wrist turns at 34,
  an elbow goes round at 26. Free of the first two is only the arm that strikes, until its blow has landed, and a hand that is all the way on
  the shaft with the other one (`two` 1). The forearm that beats a blow aside is free of all of them in the picture of the clash.
- **A guard that is struck, a parry.** Nobody is hurt, so nothing in a skater says it; the events do. `clash(by, of, dealt)` in
  `reactions.js` starts it for both: the guard is driven back by `dealt` and comes up again, the arm that struck goes back the way it came
  (`caught`), a parrying forearm lies on the fist or shaft (`meet`). Whoever draws a match has to pass `block`, `parry` and `perfect` on.
- **Knocked out.** `knocked(a, by)` sends the body off faster than `by` comes after it. `flung` moves it, the clips say how it hangs.
- **The end.** `ending(anim, ends, lens)` tells everybody who has won. The winner's clip (`WIN`) goes at `PACE`, stands still for a while
  (`STANDS`) until the camera has come round, and the head looks into it. Whoever lost and is still on his skates gets `LOST`.
- **Hips.** A thigh goes 81 degrees out and 43 in, no further: the toes of a skate that would need more stay behind. Toe angles that make up for
  a spin are not needed any more.
- **The floor.** Hands, elbows and the ends of bat and stick stay above the ground and out of a ridden wall. Bodies that fall meet it, and lie
  on it with their own thickness.
- **On a rail** the planted skates stand on its line, one behind the other, whatever is struck there.
- **Landings** are known .2 s ahead to within a few hundredths, roofs above him included (`m.soon`).
- **A carried weapon** goes round the front when it has to point elsewhere. It gets behind him only over the right shoulder: when it is put away or taken out, and across both shoulders on a right-hand wall. A hand whose weapon is gone turns home.
- **How a weapon is held** is `HOLD` in `hands.js`; `closed` works out the fingers from the handle's radius and the skater's own hand. Handles are made thinner in `effects/item-models.js` (`SLIM`), so a new radius belongs in both. To look at it: `node tools/skin-lab.cjs OUT 0,1,2,3 bat holdR:0,holdR:90,holdR:180`, seen from the palm.
- **What is in his hand** is `held(a)` in `hands.js`, not `a.gear`: the rules swap a weapon at once, but it is seen on its way to the back or the hip and out again for up to .3 s (`fetch` in `carry.js`, times in `ANIM.carry.way`). A blow or a guard always finds the weapon of the rules there, at full size.
- **The arm that carries** works with the stride by itself: `work` in `way()` says what the arm gets more when the hand is furthest ahead, `ANIM.carry` how much of it and how late the end of the weapon is, and `ANIM.carry.bend` how much more of it there is in a hard bend.
- **In the air** the weight keeps to its path. `P` and `high` do not lift a body there: legs tucked up are what you see. `r`, `l`
  and `high` are then places against each other: `high` 1 and skates at 0 is a straight body.

## 5. The examples

Read these first, they are meant to be copied:

- **The stride**: the cycles in `skating.js`, each for all four, and what mixes them by speed. Timeline in the comment.
- **The cross**: `light2` in `strikes.js`. Load, drive, CONTACT, deep, through, back, stance.
- **Two hands**: `batHeavy` in `armed.js`. Hands by place, shaft by `tool`, `two: 1`, whole turn of the follow-through.
- **A hit from any side**: `hits.js`. **Off their skates, and the floor**: `falls.js`.
- **A landing**: `air.js`, mixed by the impact.

A blow in seven keys (light2, w .075, a .07, r .17):

```js
light2: {
  hit: { by: "rh" }, out: OUT,
  keys: [
    { s: 0.03,  P: …, hips: [10, 0, 0],   chest: [25, -19, 0], … }, // bite: skates grip, hips begin
    { s: 0.055, P: …, hips: [11, 32, -2], chest: [27, 19, -7], … }, // drive: hips 30 ahead of the chest
    { s: 0.075, P: …, hips: [12, 48, -4], chest: [30, 52, -13], rh: [1.5, 0, 1.32], … }, // CONTACT, at full speed
    { s: 0.105, …, chest: [32, 72, -14], rh: [1.58, -0.02, 1.31] }, // deep: goes on through him
    { s: 0.145, … }, // through: the fist falls away across the body
    { s: 0.24, … }, // back
    { s: 0.4, … }, // stance; from beat 2.25 on it is already skating again
  ],
}
```

## 6. What content may ask

`ride(o, m)`, `suffer(o, m)` and the others get `m`, what the body feels (motion.js explains each in its constructor). The useful ones:

| `m.`                            | What                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------ |
| `time - back`                   | the clock for breath, wobble, noise. **Always take `back` off every clock**, see pitfalls  |
| `speed`, `effort`               | metres a second; `effort` is higher in the first pushes                                    |
| `stride`                        | 0 to 1, for `cycle`. The right leg pushes in the first half                                |
| `drive`, `start`, `crossing`    | how much the legs work, get away from a stand, cross over: 0 to 1                          |
| `surge`                         | how much it is the short stride of a lit boost: 0 to 1; as fast without, it rolls          |
| `side`, `thrust`                | lean to the left as a slope; acceleration ahead, m/s²                                      |
| `sharp`, `sharpT`               | how far the last sudden turn went, and seconds since                                       |
| `airT`, `soon`, `rose`, `lead`  | seconds in the air, seconds to the ground, how fast it went up, leg ahead (1 left)         |
| `landT`, `impact`               | seconds since it came down, how hard in m/s                                                |
| `wall`, `along`                 | side of the wall (1 left), along it (1) or straight up (0)                                 |
| `hurtT`, `fall`, `repelled`     | seconds since the hit; how a body tumbles; it was its own blow, beaten aside               |
| `go`, `v`                       | velocity as seen, and as the game has it: decide by `v`, draw by `go`                      |
| `build`, `a`                    | `ANIM.build` of this skater; the skater itself, **read only**                              |

## 7. How to look and measure

```sh
node tools/motion-lab.mjs list
node tools/motion-lab.mjs film --out shots/film --only light2,cruise12 --who 0,1 --views side,front,game --n 12 [--from .0 --to .3] [--zoom 1.5]
node tools/motion-lab.mjs trails --out shots/trails --only heavy --who 0
node tools/motion-lab.mjs numbers --out shots/numbers --only light2,heavy --who 0,1,2,3 [--base shots/before]
```

`game` is the camera the player has: behind and above. What does not show there does not exist: arms that swing only fore
and aft, a fist hidden by the body. Look there first, then from the side.

`test/jumps.test.js` holds what once jumped in a match and does not any more, and
`node --test test/animation.test.js` checks the promises: contact on time, no pops, planted skates, balance, landing, same at
any rate. `test/stage.js` has a stage for tests of your own, a match without a page: `new Stage().alone(1, 12)`, `run(2, each)`,
`hold(a, speed, turn)`; and `fight({ frames, hz, wild }, each)`, bots that fight while every joint is watched.

**Numbers to aim for.** Fist at contact: light 24 to 30 m/s, heavy 38 to 48; skate 25 to 45; tip of a weapon 55 to 80. Peak at the
contact, not after. Pelvis 7 to 14 m/s at most. Hips turn 30 to 45 ms before the chest, the chest 15 to 30 before the fist. A push of
the stride .3 of a round; weight over one skate for at least .2 of it. Pops: joints under 12 m/s of change a frame outside of blows.

## 8. Pitfalls

1. **`ra` against `rh`.** If the arm's own angles point elsewhere than the hand's place, the arm goes round through nowhere while
   the hand's share fades. Keep them within 85 degrees.
2. **Out, not left.** The second number of `rh` and `r` is outwards.
3. **`turn` takes the places with it.** After `turn: 180` a foot at `[-1, 0.2]` is where the foe is.
4. At the contact and until the blow ends the body should face within 90 degrees of the front, or the next blow of a string begins
   with its back to the foe. If it does not, let `clipOf` choose another clip for the next one (`knuckleBack`, `finisherOn`).
5. **Every clock minus `m.back`.** At each change the pose is asked for twice, now and a moment ago, to know its speed. A clock
   without `m.back` gives a speed of nothing, or a jolt.
6. **Do not switch, fade.** `if (speed > 8) lay(…)` pops. `lay(…, smooth((speed - 7) / 2))` does not. The runtime catches real jumps, but
   that costs you your timing.
7. Two keys for one part closer than .02 s are a jolt. A blow of .05 s has room for one key before the contact.
8. A foot that lands from a kick needs a key with its place on the ground and `Load` before the weight goes there.
9. A planted skate is moved by the ground, not by you: `r` at contact and after says where it is _against the body_. A blow that
   drives the body ahead moves the planted foot BACK in these numbers by as much.
10. Hanging arms: at least 16 degrees out for Kiri and Juno, 20 for Bo, 28 for Vale, or they go into the jackets (the builds add some).
11. `chest` and `hips` are both against the front. `chest: [20, 0, 0]` over `hips: [10, -40, 0]` is a twist of 40, not a straight back.
12. No `new`, no `{}`, no closures in what runs every frame: `pose` and `clip` once at the top, `lay` and `play` in the functions.
13. Never write to `m.a` or read `Math.random`: online everybody sees the same from the same numbers. Only `falls.js` moves a skater, and only
    one the rules have let go of: knocked out, or once the match is over.
14. What looks right at half speed from the side may not show at all at full speed from behind. Bigger, and earlier.
15. **Whirls.** `P`, `side` and `fwd` turn with the body. Between two keys that are a quarter turn or more apart the hips cut the corner, and
    zigzag by 20 to 40 cm (Vale's uppercut did). Give a whirl a key for every 60 degrees, or keep the hips over the axis.
16. `far` is held against the distance as it is drawn. Say the reach of the move and .4 m more, or a blow at full reach is not guided.

## 9. What the rules leave no time for

Bat and stick hit at 4.9 and 6 m but reach 2.3 and 2.6 as drawn: the body goes the rest of the way as far as it can. `toss` lets go in its
first step and `slam` has no windup (a dive becomes the slam on its way down, if it has hit nobody). Elbow, shoulder and counter land after .05 s. A dive sets
27 m/s down at once. Getting up is allowed after .17 s. A blow's end gives back 10 to 16 m/s in one step. Bots turn round by reversing 30 m/s
in one step.
