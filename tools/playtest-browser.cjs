// The screen half of the playtest agent. Plays one real match per skater in a
// browser, by keyboard, and checks that the screen and the saved rewards match
// what happened. Needs `node build.cjs --debug` first.
//   node tools/playtest-browser.cjs [folder for screenshots]
const { chromium } = require("playwright"),
  fs = require("fs"),
  os = require("os"),
  path = require("path"),
  launch = require("../test/browser.cjs");
const out = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), "riot-"));
const FAIR = 30; // seconds of normal play before rivals are weakened
async function play(browser, id) {
  const context = await browser.newContext({
      viewport: { width: 1000, height: 600 },
    }),
    page = await context.newPage(),
    problems = [];
  page.on("pageerror", (e) => problems.push("error: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") problems.push("console: " + m.text());
  });
  await page.goto("file://" + path.resolve("Wallride-Riot-Debug.html"));
  await page.evaluate(() => riot.modelsReady.then(() => 0));
  await page.evaluate((id) => riot.setSkater(+id), id);
  const before = await page.evaluate(() => riot.save.volts);
  await page.evaluate(() => (riot.save.lesson = 2)); // no course, thanks
  await page.evaluate(() => riot.start(false));
  const down = new Set();
  const hold = async (key, on) => {
    if (on === down.has(key)) return;
    on ? down.add(key) : down.delete(key);
    await page.keyboard[on ? "down" : "up"](key);
  };
  const begun = Date.now();
  let shots = 0,
    looks = 0;
  for (;;) {
    const s = await page.evaluate(() => {
      const p = riot.player,
        text = (q) => document.querySelector(q)?.textContent || "",
        foe = riot.sim.team
          .filter((b) => b !== p && b.hp > 0)
          .sort(
            (a, b) =>
              Math.hypot(a.x - p.x, a.z - p.z) -
              Math.hypot(b.x - p.x, b.z - p.z),
          )[0];
      let off = 0,
        far = 99;
      if (foe) {
        const t = Math.atan2(foe.x - p.x, foe.z - p.z) - riot.chase.yaw;
        off = Math.atan2(Math.sin(t), Math.cos(t));
        far = Math.hypot(foe.x - p.x, foe.z - p.z);
      }
      return {
        state: riot.state,
        over: riot.sim.over,
        off,
        far,
        hp: p.hp,
        hpText: text("#life span"),
        bar: document.querySelector("#life meter")?.value,
        score: p.score,
        scoreText: text("#score"),
        item: p.bag.findIndex((q, i) => i > 2 && q),
      };
    });
    if (s.over) break;
    if (Date.now() - begun > 75000) {
      problems.push("the match did not end");
      break;
    }
    looks++;
    // The HUD is drawn right after the rules run, so the two must agree.
    const shown = parseInt((s.hpText.match(/(\d+) HP/) || [])[1]);
    if (s.state === "play" && Math.abs(shown - Math.ceil(s.hp)) > 1)
      problems.push(`health shows ${shown}, is ${Math.ceil(s.hp)}`);
    if (s.state === "play" && Math.abs(s.bar - s.hp) > 1)
      problems.push(`health bar shows ${s.bar}, is ${s.hp}`);
    // Keys point relative to the camera, so choose the nearest of eight.
    const way = Math.round(s.off / (Math.PI / 4));
    await hold("w", Math.abs(way) < 2);
    await hold("s", Math.abs(way) > 2);
    await hold("a", way > 0 && way < 4);
    await hold("d", way < 0 && way > -4);
    await hold("Shift", s.far > 10);
    if (s.far < 5)
      await page.keyboard.press(["z", "z", "x", "e", "f"][looks % 5]);
    else if (looks % 23 === 0) await page.keyboard.press("Space");
    if (s.item > 0 && looks % 12 === 0)
      await page.keyboard.press(String(s.item + 1));
    if (s.far < 3 && shots < 3 && looks % 4 === 0)
      await page.screenshot({ path: path.join(out, `${id}-${shots++}.png`) });
    if (Date.now() - begun > FAIR * 1000)
      await page.evaluate(() => {
        for (const b of riot.sim.team)
          if (b !== riot.player && b.hp > 8) b.hp = 8;
      });
    await page.waitForTimeout(40);
  }
  for (const k of down) await page.keyboard.up(k);
  await page
    .waitForSelector("#report .pay", { timeout: 9000 })
    .catch(() => problems.push("no results screen"));
  const r = await page.evaluate((before) => {
    const p = riot.player,
      s = riot.save,
      text = document.querySelector("#report")?.innerText || "",
      n = (x) => x.toLocaleString("en-US"),
      stored = JSON.parse(localStorage.getItem("wallride-riot-save"));
    const m = riot.sim,
      order = [...m.team].sort(
        (a, b) =>
          (b === m.winner) - (a === m.winner) ||
          (b.hp > 0) - (a.hp > 0) ||
          (a.hp > 0 ? b.score - a.score : b.outAt - a.outAt),
      ),
      place = m.won ? 1 : Math.max(2, 1 + order.indexOf(p)),
      volts =
        Math.round(p.score / 100) +
        p.kos * 25 +
        p.tally.purse +
        (riot.sim.won ? 120 : [0, 60, 30, 0][place - 1]);
    return {
      won: riot.sim.won,
      score: p.score,
      kos: p.kos,
      volts,
      paid: s.volts - before,
      totalShown: text.includes(n(p.score)),
      voltsShown: text.includes("+" + volts),
      saved: JSON.stringify(stored) === JSON.stringify(s),
    };
  }, before);
  await page.screenshot({ path: path.join(out, `${id}-end.png`) });
  if (r.paid !== r.volts) problems.push(`paid ${r.paid}, owed ${r.volts}`);
  if (!r.totalShown) problems.push("results show another score");
  if (!r.voltsShown) problems.push("results show other volts");
  if (!r.saved) problems.push("rewards were not saved");
  await page.reload();
  const kept = await page.evaluate(() => riot.save.volts - 0);
  if (kept !== before + r.volts) problems.push("volts lost after a reload");
  await context.close();
  return { skater: id, ...r, checks: looks, problems };
}
(async () => {
  const browser = await launch(chromium);
  try {
    const all = await Promise.all([0, 1, 2, 3].map((id) => play(browser, id)));
    console.table(
      all.map(({ skater, won, score, kos, paid, checks, problems }) => ({
        skater,
        won,
        score,
        kos,
        volts: paid,
        checks,
        problems: problems.length,
      })),
    );
    const bad = all.flatMap((r) =>
      [...new Set(r.problems)].map((t) => `skater ${r.skater}: ${t}`),
    );
    console.log(
      bad.length ? "PROBLEM  " + bad.join("\nPROBLEM  ") : "No problems found.",
    );
    console.log("Screenshots: " + out);
    process.exitCode = bad.length ? 1 : 0;
  } finally {
    await browser.close();
  }
})();
