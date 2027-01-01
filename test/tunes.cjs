// The songs in a real browser: every file can be read, each place has its own, no
// song comes twice in a row, they blend, and "off" and a hidden page are silent.
const { chromium } = require("playwright"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./browser.cjs");
(async () => {
  const browser = await launch(chromium);
  try {
    const page = await browser.newPage({
        viewport: { width: 844, height: 390 },
      }),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const read = (f, a) => page.evaluate(f, a),
      until = (f, a) => page.waitForFunction(f, a, { timeout: 9000 }),
      song = () => read(() => riot.music.now?.name),
      // Skips to just before the end and waits for the one that takes over.
      skip = async () => {
        const was = await song();
        await read(() => {
          riot.music.now.until = riot.music.sound.ctx.currentTime + 1;
        });
        await until((w) => riot.music.now && riot.music.now.name !== w, was);
        return song();
      },
      // How loud the music is, over half a second.
      loud = () =>
        read(async () => {
          const m = riot.music,
            a = m.sound.ctx.createAnalyser(),
            d = new Float32Array((a.fftSize = 2048));
          m.bus.connect(a);
          let top = 0;
          for (let i = 0; i < 10; i++) {
            await new Promise((r) => setTimeout(r, 50));
            a.getFloatTimeDomainData(d);
            for (const v of d) top = Math.max(top, Math.abs(v));
          }
          m.bus.disconnect(a);
          return top;
        }),
      at = async (place, songs) => {
        await until(
          (w) => riot.music.place === w && (riot.music.now || riot.music.plain),
          place,
        );
        assert.equal(await read(() => riot.music.plain), false);
        assert.ok(songs.includes(await song()), place + ": " + (await song()));
      };
    await page.goto(
      "file://" + path.join(__dirname, "../Wallride-Riot-Debug.html"),
    );
    await page.waitForFunction(() => window.riot);
    await read(() => riot.modelsReady.then(() => 0));
    await read(() => (riot.save.lesson = 2));
    // A touch would start the intro; this counts as one for the sound.
    await read(() => riot.music.sound.start());

    await at("menu", ["press-play", "afterglow"]);
    const long = await read(async () => {
      const all = {};
      for (const name of Object.keys(riot.music.tracks))
        all[name] = (await riot.music.open(name)).duration;
      return all;
    });
    assert.equal(Object.keys(long).length, 8);
    for (const [name, s] of Object.entries(long))
      assert.ok(s > 40 && s < 70, name + " " + s);

    await read(() => riot.start(false));
    await at("fight", ["six-hit", "break-lock"]);
    await page.waitForTimeout(700);
    assert.ok((await loud()) > 0.03, "a fight has music");
    const heard = [await song()];
    for (let i = 0; i < 3; i++) heard.push(await skip());
    for (let i = 1; i < heard.length; i++)
      assert.notEqual(heard[i], heard[i - 1], heard.join());
    assert.ok(heard.every((s) => ["six-hit", "break-lock"].includes(s)));

    await read(() => riot.start(true));
    await at("race", ["split-second"]);
    assert.equal(await skip(), "air-time");
    await read(() => riot.openTown());
    await until(() => riot.script?.town && riot.state !== "title");
    await read(() => riot.state !== "play" && riot.overlay("play"));
    await at("town", ["wall-chain", "violet-mile"]);
    // Back in a fight: not the song that was heard there last.
    await read(() => riot.start(false));
    await at("fight", ["six-hit", "break-lock"]);
    assert.notEqual(await song(), heard.at(-1));

    await read(() => riot.music.setLevel(0));
    await until(() => !riot.music.now);
    await page.waitForTimeout(1500);
    assert.ok((await loud()) < 0.003, "off is silent");
    await read(() => riot.music.setLevel(1));
    await at("fight", ["six-hit", "break-lock"]);
    // A hidden page is silent, and the same song goes on afterwards.
    const last = await song(),
      hide = (on) =>
        read((on) => {
          Object.defineProperty(document, "hidden", {
            value: on,
            configurable: true,
          });
          document.dispatchEvent(new Event("visibilitychange"));
        }, on);
    await hide(true);
    await until(() => riot.music.sound.ctx.state === "suspended");
    await hide(false);
    await until(() => riot.music.sound.ctx.state === "running");
    assert.equal(await song(), last);
    assert.deepEqual(errors, []);
    console.log(
      "Browser: eight songs, one set for each place, no repeats, off and hidden are silent",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
