# Putting the game server on the internet

Ready, not deployed. One small computer in a data centre runs everything: the page, the shared town and quick matches. It keeps nothing on disk, so there is nothing to back up.

## What you need

- A rented Linux server with a public address, in the country most players are in. One core and 1 GB of memory is enough to begin with: six matches at once took about 40% of one core of an M4, so a small server holds fewer. Start with `ROOMS: "3"`.
- A domain name that points to it (an A record). The iPhone only connects over https, and that needs a name.
- Docker on the server.

Traffic: each player in a match receives about 22 KB a second, in three against three about 40 KB. In a full town of 20 each receives up to about 70 KB a second if all stand close together.

## Steps

1. On this Mac: `npm run build`.
2. Copy the project's folder to the server, without `node_modules`.
3. On the server, in that folder:

   ```bash
   ADDRESS=play.example.com docker compose -f server/compose.yml up -d --build
   ```

   Caddy gets the https certificate by itself. Ports 80 and 443 must be open.

4. Open `https://play.example.com`. `https://play.example.com/health` answers `ok`.
5. Look at the log with `docker compose -f server/compose.yml logs -f game`. Reported names appear there.

**The iPhone app** has to know the address. Build it with `SERVER=https://play.example.com npm run ios`. Without `SERVER` the app stays offline, as it is now.

**A new version:** build, copy, step 3 again. Running matches end. If the rules or packets changed (`PROTOCOL`), old apps are told that the server has another version, so publish the app first and the server when most have it.

Without Docker: `PORT=8080 PROXIED=1 ORIGINS=wallride://game node server/main.js` behind any proxy that does https and passes WebSockets on. It needs Node 22 and no packages. Hosts that run a program for you work too if they keep **one** copy running all the time; two copies would be two separate towns.

## Settings

| Name      | Default |                                                                                      |
| --------- | ------- | ------------------------------------------------------------------------------------ |
| `ROOMS`   | 6       | Matches at once. Each is a thread                                                    |
| `LINES`   | 32      | People at once                                                                       |
| `EACH`    | 16      | From one address. Phones of one provider can share one                               |
| `ORIGINS` | none    | Other pages that may use the server. `wallride://game` is the app                    |
| `PROXIED` | off     | `1` only behind your own proxy. Otherwise anybody could pretend to be from elsewhere |

## What protects it

Other websites are refused, requests from one address are limited to 60 a minute, lines that send too much or too large are closed, every save, look and name is checked, and the server decides every match. Names go through a word filter (`src/net/names.js`); it catches plain cases, not everything. In town anybody can be hidden and a name reported.

## Before strangers play

- Somebody has to read the reports. Nobody can be banned yet, because there are no accounts.
- The App Store asks games where people meet for a way to report and block, and for a contact address. The first two are there, the address is yours to choose.
- A privacy text: the server sees internet addresses while somebody is connected and does not store them. Names that are reported are written to the log.

## Tested and not tested

Tested here: the server from a copy of its own files only, the limits, the filter, and that a page at the app's address gets in (WebKit on the Mac). Not tested: the Docker files (no Docker on this Mac), a real domain, and the app on a phone against a server on the internet.
