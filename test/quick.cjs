// Quick matches as on two phones: both open the page from the server, meet, and
// play. One loses the line, then the whole page, and gets back in both times.
// SHOTS=folder keeps pictures.
const { chromium } = require("playwright"),
  { spawn } = require("child_process"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./browser.cjs");
const PORT = 8600 + (process.pid % 300),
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
        path: path.join(process.env.SHOTS, "quick-" + n + ".jpg"),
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
    const [ana, zed] = await Promise.all([open("Ana"), open("Zed")]);
    await shot(ana, "door");
    await ana.tap("text=Free for all");
    await ana.waitForSelector("text=Looking for players");
    await ana.waitForSelector("text=Play bots now");
    await shot(ana, "alone");
    await zed.tap("text=Free for all");
    for (const p of [ana, zed])
      await p.waitForSelector("text=/The match starts in \\d/");
    await shot(zed, "room");
    const playing = (p) =>
      p.waitForFunction(
        () => riot.room?.playing && riot.state === "play" && riot.sim.time > 1,
      );
    await Promise.all([playing(ana), playing(zed)]);
    assert.equal(await zed.evaluate(() => riot.player.id), 1);
    await shot(ana, "play");

    // The line goes. It comes back by itself.
    await zed.evaluate(() => ((noLine = true), lines.at(-1).close()));
    await ana.waitForFunction(() => riot.room.lobby.seats[1].gone);
    await ana.waitForSelector("text=Zed dropped out");
    await shot(ana, "dropped");
    await zed.waitForSelector("text=Getting you back");
    await shot(zed, "lost");
    await zed.evaluate(() => (noLine = false));
    await zed.waitForFunction(() => lines.length > 1 && riot.room?.playing);
    await ana.waitForFunction(() => !riot.room.lobby.seats[1].gone);
    await playing(zed);
    await shot(zed, "back");
    const at = (p) => p.evaluate(() => riot.sim.time);
    const [t1, t2] = await Promise.all([at(ana), at(zed)]);
    assert.ok(Math.abs(t1 - t2) < 1, `the same moment: ${t1} and ${t2}`);

    // The page goes, as when the phone closes the browser.
    await zed.reload();
    await zed.evaluate(() => riot.modelsReady.then(() => 0));
    await zed.waitForFunction(() => riot.state === "title");
    await zed.touchscreen.tap(400, 200);
    await zed.waitForSelector("text=Rejoin the match");
    await shot(zed, "offer");
    await zed.tap("text=Rejoin the match");
    await playing(zed);
    assert.equal(await zed.evaluate(() => riot.player.id), 1, "his own seat");

    // What one does shows at the other's.
    await zed.keyboard.down("w");
    await zed.waitForTimeout(700);
    let gap = 1e9;
    for (let i = 0; i < 15; i++) {
      const where = (p) =>
          p.evaluate(() => [riot.sim.team[1].x, riot.sim.team[1].z]),
        [a, b] = await Promise.all([where(ana), where(zed)]);
      gap = Math.min(gap, Math.hypot(a[0] - b[0], a[1] - b[1]));
      await zed.waitForTimeout(50);
    }
    assert.ok(gap < 3, "both see the same: " + gap);
    await zed.keyboard.up("w");

    // Leaving on purpose: no seat is kept and nothing is offered.
    await zed.keyboard.press("Escape");
    await zed.click("#home");
    await zed.waitForFunction(() => riot.script?.town);
    assert.equal(
      await zed.evaluate(() => localStorage.getItem("wallride-riot-seat")),
      null,
    );
    await ana.waitForFunction(() => !riot.room.lobby.seats[1]);
    // Ana stands still until the bots have her. Then there is a next match.
    await ana.waitForFunction(() => riot.state === "result", null, {
      timeout: 120000,
    });
    await ana.waitForTimeout(600);
    await shot(ana, "report");
    await ana.tap("text=Next match");
    await ana.waitForSelector("text=Looking for players");
    await ana.tap("text=Play bots now");
    await playing(ana);
    assert.deepEqual(errors, []);
    console.log(
      "Quick match: meeting, playing, line lost, page lost, next match passed",
    );
  } catch (e) {
    console.log(errors.join("\n"), said);
    throw e;
  } finally {
    await browser.close();
    server.kill();
  }
})();
