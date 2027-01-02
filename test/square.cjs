// Two phones in the shared town: they see each other, greet, and go to an arena.
// SHOTS=folder keeps pictures.
const { chromium } = require("playwright"),
  { spawn } = require("child_process"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./browser.cjs");
const PORT = 9300 + (process.pid % 300),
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
        path: path.join(process.env.SHOTS, "square-" + n + ".jpg"),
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
    const [ana, zed] = await Promise.all(["Ana", "Zed"].map(open));
    for (const p of [ana, zed]) await p.evaluate(() => riot.openTown());
    for (const p of [ana, zed]) {
      await p.waitForFunction(
        () => riot.state === "play" && riot.crowd.count === 1,
      );
    }
    // Ana stands before Zed, who sees her, her name and her dot.
    const put = (p, x, z, yaw) =>
      p.evaluate(
        ([x, z, yaw]) => {
          Object.assign(riot.player, {
            x,
            z,
            y: 0,
            yaw,
            vx: 0,
            vz: 0,
            speed: 0,
          });
          riot.chase.reset(yaw);
        },
        [x, z, yaw],
      );
    await put(ana, 0, 6, Math.PI);
    await put(zed, 0, 2, 0);
    await zed.waitForFunction(() => {
      const [q] = riot.crowd.square.here;
      return q?.drawn && Math.hypot(q.a.x, q.a.z - 6) < 1.5 && !q.tag.hidden;
    });
    // The name was typed while they were in town already, so it may come later.
    await zed.waitForSelector("#crowd .tag:text-is('Ana')");
    await ana.evaluate(() => {
      const i = document.querySelector('#lobby input[aria-label="Your name"]');
      i.value = "Anabel";
      i.onchange();
    });
    await zed.waitForSelector("#crowd .tag:text-is('Anabel')");
    await zed.waitForTimeout(700);
    await shot(zed, "see");
    // She says hello and challenges him from the talk.
    await put(ana, 0, 4.2, Math.PI);
    await ana.waitForFunction(() => riot.script.near?.act === "person");
    await shot(ana, "near");
    const talk = async () => {
      await ana.keyboard.press("e");
      await ana.waitForFunction(() => riot.state === "talk");
      await ana.click("#talk .box");
    };
    await talk();
    await ana.waitForSelector("text=Challenge, 1 against 1");
    await shot(ana, "talk");
    await ana.click("text=Hey!");
    await zed.waitForSelector("text=Anabel: Hey!");
    await ana.waitForFunction(() => riot.script.near?.act === "person");
    await talk();
    await ana.click("text=Challenge, 1 against 1");
    await zed.waitForSelector("text=Anabel wants a match");
    await shot(zed, "asked");
    await zed.tap("#crowd .go");
    for (const p of [ana, zed])
      await p.waitForFunction(
        () => riot.room?.playing && riot.state === "play" && riot.sim.time > 1,
      );
    assert.deepEqual(
      await ana.evaluate(() => [riot.sim.team.length, riot.crowd.count]),
      [2, 0],
    );
    await shot(ana, "duel");
    // Back in town she may have it to herself.
    await ana.evaluate(() => document.querySelector("#pause").click());
    await ana.tap("#home");
    await ana.waitForFunction(() => riot.script?.town);
    await ana.evaluate(() => {
      const q = document.querySelector('#feel select[aria-label="Town"]');
      q.value = "0";
      q.dispatchEvent(new Event("change"));
    });
    await ana.waitForTimeout(1500);
    assert.equal(await ana.evaluate(() => riot.crowd.square), null);
    assert.deepEqual(errors, []);
    console.log(
      "Shared town: seeing, greeting, challenging and playing passed",
    );
  } catch (e) {
    console.log(errors.join("\n"), said);
    throw e;
  } finally {
    await browser.close();
    server.kill();
  }
})();
