const { chromium } = require("playwright"),
  fs = require("fs"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1100, height: 650 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setContent(fs.readFileSync("Wallride-Riot-Demo.html", "utf8"));
    await page.screenshot({ path: "/tmp/title.png" });
    for (let i = 0; i < 4; i++) {
      await page.selectOption("select", String(i));
      await page.click("#practice");
      await page.waitForFunction(
        () => document.querySelector("#weapon").textContent.includes("BAT"),
        null,
        { timeout: 9000 },
      );
      await page.keyboard.press("e");
      await page.keyboard.press("Space");
      await page.waitForTimeout(300);
      if (!i) await page.screenshot({ path: "/tmp/play.png" });
      await page.keyboard.press("Escape");
      await page.click("#home");
    }
    const src =
      fs.readFileSync("game.js", "utf8") +
      `
 window.verify=()=>{
 const check=(v,m)=>{if(!v)throw Error(m)}
 start(false);p.z=-10;gearTick(0)
 check(p.gear===bat,'pickup')
 team.slice(1).forEach((b,i)=>{b.x=i-1;b.z=-7})
 useGear()
 for(let i=0;i<6;i++)move(p,1/60)
 check(team.slice(1).every(b=>b.hp===81),'sweep')
 start(true);p.z=4;team[1].z=12;gearTick(0);useGear()
 for(let i=0;i<24;i++)gearTick(1/60)
 check(team[1].hp===90,'outbound')
 for(let i=0;i<60;i++)gearTick(1/60)
 check(!shot&&team[1].hp===80,'return')
 useGear();start(false);check(!p.gear&&!shot,'reset')
 p.x=10;p.z=0;move(p,1/60);check(p.grind,'rail')
 p.x=35;p.grind=false;keys.add('Space');move(p,1/60);check(p.wall,'ride')
 keys.clear();move(p,1/60);check(!p.wall&&p.vy>0,'launch')
 start(false);render()
 }`;
    const code = require("esbuild").buildSync({
      stdin: { contents: src, resolveDir: process.cwd() },
      bundle: true,
      write: false,
      minify: true,
      loader: { ".png": "dataurl" },
    }).outputFiles[0].text;
    await page.goto("about:blank");
    await page.setContent(
      fs.readFileSync("index.html", "utf8").replace("GAMECODE", () => code),
    );
    await page.evaluate(() => window.verify());
    assert.deepEqual(errors, []);
    console.log(
      "Roster, pickups, sweep, return, reset, grind, wallride and launch passed",
    );
  } finally {
    await browser.close();
  }
})();
