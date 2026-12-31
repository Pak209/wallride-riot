// Two real browser pages: one hosts, one joins with the codes, and they play.
const { chromium } = require("playwright"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./browser.cjs");
const shots = process.argv[2];
(async () => {
  const browser = await launch(chromium),
    errors = [];
  try {
    const open = async (name) => {
      const c = await browser.newContext({
          viewport: { width: 1100, height: 700 },
        }),
        page = await c.newPage();
      page.setDefaultTimeout(9000);
      page.on("pageerror", (e) => errors.push(name + ": " + e.stack));
      await page.goto(
        "file://" + path.resolve("Wallride-Riot-Debug.html") + "?stun=off",
      );
      await page.evaluate(() => riot.modelsReady.then(() => 0));
      await page.evaluate(() => riot.openLobby());
      await page.fill('#lobby input[aria-label="Your name"]', name);
      return page;
    };
    const shot = (page, n) =>
      shots &&
      page.screenshot({ path: path.join(shots, "friends-" + n + ".png") });
    const [host, guest] = await Promise.all([open("Ana"), open("Zed")]);
    await shot(host, "door");
    await host.click("text=Host a room >> nth=-1");
    await host.click("#lobby .invite");
    const code = await host.inputValue('[data-code="invite"]');
    await guest.click("text=Join a friend >> nth=-1");
    await guest.fill("#lobby textarea", "nonsense");
    await guest.click("text=Make a reply");
    await guest.waitForSelector("text=That is not a room code");
    await guest.fill("#lobby textarea", code);
    await guest.click("text=Make a reply");
    const reply = await guest.inputValue('[data-code="reply"]');
    await host.fill('[data-keep="reply"]', reply);
    await shot(host, "invite");
    await host.click("text=Connect");
    await host.waitForSelector("text=Zed joined");
    await guest.waitForSelector("text=You are in");
    // An open list survives a redraw caused by somebody else.
    await host.click("#lobby .set .drop");
    await host.keyboard.press("ArrowDown");
    await host.keyboard.press("ArrowDown");
    const size = host.viewportSize();
    for (const height of [size.height, 400]) {
      // A short window scrolls the settings, and the redraw must not lose it.
      if (height === 400) {
        await host.keyboard.press("Escape");
        await host.setViewportSize({ width: 700, height });
        await host.click("#lobby .set .drop");
        await host.keyboard.press("ArrowDown");
        await host.keyboard.press("ArrowDown");
      }
      await host.evaluate(() => riot.room.on.lobby());
      await host.waitForTimeout(250);
      assert.equal(await host.$$eval(".droplist", (l) => l.length), 1);
      assert.match(await host.textContent(".opt.on"), /Cloud shrine/);
    }
    await host.keyboard.press("Enter");
    await host.setViewportSize(size);
    assert.equal(await host.$$eval(".droplist", (l) => l.length), 0);
    await guest.waitForSelector("#lobby .rules >> text=Cloud shrine");
    await shot(host, "room");
    await shot(guest, "guest-room");
    await host.click("#lobby .start");
    for (const p of [host, guest])
      await p.waitForFunction(() => riot.state === "play" && riot.sim.time > 1);
    for (const p of [host, guest])
      assert.ok(
        await p.evaluate(
          () => !riot.script && riot.sim.team.every((a) => !a.side),
        ),
        "a fight, not a stroll through town",
      );
    assert.equal(await guest.evaluate(() => riot.player.id), 1);
    for (const p of [host, guest])
      assert.ok(!(await p.isVisible("#lobby")) && (await p.isVisible("#hud")));
    assert.ok(await host.$('#bars [data-who="Zed"]'), "name tag");
    // The guest rides; the host must see it.
    await guest.bringToFront();
    await guest.keyboard.down("w");
    await guest.keyboard.down("a");
    await guest.waitForTimeout(1500);
    await guest.keyboard.up("a");
    const at = (page, i) =>
      page.evaluate((i) => {
        const a = riot.sim.team[i];
        return [a.x, a.z, a.hp, riot.sim.time];
      }, i);
    let gap = 1e9;
    for (let i = 0; i < 12; i++) {
      const [a, b] = await Promise.all([at(host, 1), at(guest, 1)]);
      gap = Math.min(gap, Math.hypot(a[0] - b[0], a[1] - b[1]));
      await guest.waitForTimeout(60);
    }
    console.log(
      "Smallest gap between host and guest: " + gap.toFixed(2) + " m",
    );
    assert.ok(gap < 3, "the two games agree");
    await shot(guest, "play");
    // Pausing online must not stop the match.
    await guest.keyboard.press("Escape");
    const t = await guest.evaluate(() => riot.sim.time);
    await guest.waitForTimeout(600);
    assert.ok((await guest.evaluate(() => riot.sim.time)) > t + 0.1, "live");
    await guest.click("#play");
    // A host in a hidden tab gets no frames, and the match still goes on.
    await host.evaluate(() => {
      window.frame = requestAnimationFrame;
      window.waiting = [];
      window.requestAnimationFrame = (f) => waiting.push(f);
      Object.defineProperty(document, "hidden", {
        configurable: true,
        get: () => !!window.waiting,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    const quiet = await host.evaluate(() => riot.sim.time);
    await host.waitForTimeout(700);
    assert.ok((await host.evaluate(() => riot.sim.time)) > quiet + 0.3, "tab");
    await host.evaluate(() => {
      const list = waiting;
      window.waiting = null;
      window.requestAnimationFrame = frame;
      document.dispatchEvent(new Event("visibilitychange"));
      list.forEach((f) => frame(f));
    });
    // End it: the host's player is the last one standing.
    await host.evaluate(() => {
      for (const a of riot.sim.team.slice(1)) a.hp = 0;
    });
    for (const p of [host, guest])
      await p.waitForFunction(() => riot.state === "result", null, {
        timeout: 15000,
      });
    assert.ok(await host.evaluate(() => riot.sim.won));
    assert.ok(!(await guest.evaluate(() => riot.sim.won)));
    await shot(guest, "result");
    await host.click("#play");
    await host.click("#lobby .start");
    await guest.waitForFunction(
      () => riot.state === "play" && riot.sim.time > 0.3,
    );
    // Host leaves: the guest is told and can play on alone.
    await host.keyboard.press("Escape");
    await host.click("#home");
    await guest.waitForSelector("text=The host closed the room");
    await guest.click("#lobby header button");
    await guest.waitForFunction(() => riot.script?.town);
    await guest.evaluate(() => riot.start(false));
    await guest.waitForFunction(
      () => riot.state === "play" && riot.sim.time > 0.3,
    );
    assert.deepEqual(errors, []);
    console.log("Playing with friends passed");
  } catch (e) {
    console.log(errors.join("\n"));
    throw e;
  } finally {
    await browser.close();
  }
})();
