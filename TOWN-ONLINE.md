# A shared town and outfits: the plan

Written on 31 December 2026. Part 1 is built since 1 January 2027 for the home network: see each other, greet, challenge (`server/town.js`, `src/net/square.js`, `src/ui/crowd.js`). Not built: gates as lobbies, reporting somebody, a server on the internet, accounts and outfits for money. The choices marked "suggested" are not decided.

## What exists

- Online matches for four, one of them the host. Players join by swapping long codes by chat; there is a server for quick matches on the home network since 1 January 2027 (`server/`), none on the internet.
- The town is a match script for one player, where nobody can be hurt.
- Looks: finishes (paints), trails, auras, knockout effects, titles. Since then also a colour for each part and things worn on head, face and back (`src/characters/gear.js`). Clothes cannot be changed for others: each skater is one model.
- Saves live in the browser or the app. Anybody can edit them, so nothing bought with money may live only there.

## 1. A town with other people in it

- A small server keeps town rooms of about 20 people (suggested). Each game sends its own place, pose and look some 10 times a second and draws the others a moment late, smoothly. In town nobody can hurt anybody, so the server only passes this on and checks that it is sane.
- Skate up to somebody and press the big button: challenge. Both say yes, and the match starts in the nearest arena. The server swaps the join codes, so nobody copies them by hand. The match itself runs as it does now.
- Who waits at an arena's gate is put into the next match there: the PvP lobby is the gate. Bots fill empty places.
- Phone and web are in the same rooms.
- Some home and mobile networks refuse a direct connection. Those need a relay, which costs by use.
- Ready-made greetings and no free chat at first (suggested). Names need a filter, a way to report and a way to block.
- Drawing 20 skaters on a phone is the main risk: those far away need simpler models. To be measured first.

## 2. Accounts

- Play stays possible without one. An account is needed to keep what was bought and to have it on phone and web.
- The server holds what each account owns. An account must be deletable in the app.

## 3. Outfits

In order of cost:

1. New colours and prints for the clothes the four skaters have: small, quick.
2. Pieces that are put on: caps, headphones, glasses, masks, backpacks, skate covers.
3. Whole new outfits: a new model for each skater, so four for every set.

Three ways to get them: volts from playing, prizes (a crew's jacket for beating its boss), and money. Everybody in town sees them, which is why the town comes first.

## 4. Money

- **Looks only.** Volts also buy weapons and upgrades, so volts are never sold; nor are moves or parts. Money buys outfits directly, at a plain price, with no random boxes.
- On the iPhone they are sold through Apple's in-app purchase. What is bought on the web may be used in the app if the app sells it too.
- Apple takes 15% from small developers who join its programme, otherwise 30%. On the web a payment company takes a few percent.
- To start with: a few single outfits and one starter bundle. A season pass only when there are players who come back.

## What the server costs

With Cloudflare Durable Objects, prices of 30 December 2026: free up to about 55 hours of play a day (all players together, 10 messages a second). After that from 5 dollars a month; a room of 20 people, full day and night, adds about 4 dollars. The relay and accounts are not in this sum.

## Order of work

1. Draw 20 moving skaters in town on a real phone: does it stay smooth? The test is built (see the end of DEVELOPMENT.md); on a Mac with an M4 even 40 in full detail stay at 60 pictures a second. On Pak's iPhone: 59 pictures a second with 20 others, the same as with nobody.
2. Town rooms: see each other, greet, challenge, play. Tested on the home network, then on a server.
3. Colours, prints and pieces for volts and as prizes.
4. Accounts, then the shop for money on iPhone and web.
