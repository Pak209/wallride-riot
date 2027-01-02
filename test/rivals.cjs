// Three a side as on two phones, with a third player who wants something else, and
// the rating that only people change.
// SHOTS=folder keeps pictures.
const { chromium } = require("playwright"),
  { spawn } = require("child_process"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./browser.cjs");
const PORT = 9000 + (process.pid % 300),
  home = `http://localhost:${PORT}/test`;
(async () => {
  const server = spawn(
    process.execPath,
    [path.join(__dirname, "..", "tools", "phone.cjs"), "--local"],
    { env: { ...process.env, PORT } },
  );
  let said = "";
  for (const s of [server.stdout, server.stderr])
    s.on("data", (d) => (said += d));
  const browser = await launch(chromium),
    errors = [];
  try {
    for (let i = 0; !/Open on/.test(said); i++) {
      assert.ok(i < 100, "the server starts: " + said);
      await new Promise((go) => setTimeout(go, 50));
    }
    const shot = (page, n) =>
      process.env.SHOTS &&
      page.screenshot({
        path: path.join(process.env.SHOTS, "rivals-" + n + ".jpg"),
        type: "jpeg",
        quality: 80,
      });
    const open = async (name) => {
      const c = await browser.newContext({
          viewport: { width: 844, height: 390 },
          hasTouch: true,
          isMobile: true,
        }),
        page = await c.newPage();
      page.setDefaultTimeout(20000);
      page.on("pageerror", (e) => errors.push(name + ": " + e.stack));
      await c.addInitScript(() => {
        const W = WebSocket;
        window.lines = [];
        window.WebSocket = class extends W {
          constructor(...a) {
            super(window.noLine ? "ws://localhost:1" : a[0]);
            lines.push(this);
          }
        };
      });
      await page.goto(home);
      await page.evaluate(() => riot.modelsReady.then(() => 0));
      await page.evaluate(() => {
        riot.save.town.seen = 1;
        riot.save.lesson = 2;
      });
      await page.evaluate(() => riot.openLobby());
      await page.fill('#lobby input[aria-label="Your name"]', name);
      await page.waitForSelector("text=Free for all");
      return page;
    };
    const [ana, zed, kim] = await Promise.all(["Ana", "Zed", "Kim"].map(open));
    await ana.waitForSelector("text=Your rating starts at 1000");
    await shot(ana, "door");
    // Kim asks for another kind of match and does not meet them.
    await kim.tap("text=Free for all");
    await kim.waitForSelector("text=Looking for players");
    await ana.tap("text=3 against 3");
    await ana.waitForSelector("#lobby .seat.me");
    await zed.tap("text=3 against 3");
    for (const p of [ana, zed])
      await p.waitForSelector("text=/The match starts in \\d/");
    assert.equal(await kim.evaluate(() => riot.room.lobby.seats.length), 4);
    await ana.tap("text=Change skater");
    await ana.waitForFunction(
      () => riot.room.lobby.seats[riot.room.seat].body === 1,
    );
    await shot(ana, "room");
    await shot(zed, "room2");
    const playing = (p) =>
      p.waitForFunction(
        () => riot.room?.playing && riot.state === "play" && riot.sim.time > 1,
      );
    await Promise.all([playing(ana), playing(zed)]);
    const sides = await Promise.all(
      [ana, zed].map((p) =>
        p.evaluate(() => ({
          side: riot.player.side,
          body: riot.player.id,
          n: riot.sim.team.length,
          ids: new Set(riot.sim.team.map((a) => a.id)).size,
        })),
      ),
    );
    assert.deepEqual(sides, [
      { side: 2, body: 1, n: 6, ids: 6 },
      { side: 1, body: 0, n: 6, ids: 6 },
    ]);
    await shot(ana, "play");
    await ana.waitForTimeout(1200);
    await shot(zed, "play2");
    assert.ok(await ana.evaluate(() => riot.save.rated.owed < 0));
    // Zed walks out: that is a lost match, and a bot goes on.
    await zed.evaluate(() => document.querySelector("#pause").click());
    await shot(zed, "pause");
    await zed.tap("#home");
    await zed.waitForFunction(() => riot.script?.town);
    const r = await zed.evaluate(() => riot.save.rated);
    assert.ok(r.at < 1000 && r.played === 1 && r.owed === 0, JSON.stringify(r));
    await ana.waitForFunction(() => riot.state === "result", null, {
      timeout: 200000,
    });
    await ana.waitForFunction(() => riot.save.rated.played === 1);
    await ana.waitForSelector("text=/Rating \\d+/");
    await ana.waitForTimeout(600);
    await shot(ana, "report");
    assert.equal(
      await ana.evaluate(() => riot.sim.won),
      await ana.evaluate(() => riot.save.rated.at > 1000),
    );
    assert.deepEqual(errors, []);
    console.log(
      "Online teams: sides, skaters, playing, walking out and rating passed",
    );
  } catch (e) {
    console.log(errors.join("\n"), said);
    throw e;
  } finally {
    await browser.close();
    server.kill();
  }
})();
