// Colours and things to wear in a real browser: bought in the Boutique on a phone's
// screen, tried on, worn in a match, hidden by a hologram, and kept after a reload.
// SHOTS=folder keeps pictures.
const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path"),
  assert = require("node:assert/strict"),
  launch = require("./browser.cjs");
(async () => {
  const browser = await launch(chromium);
  try {
    const context = await browser.newContext({
        viewport: { width: 844, height: 390 },
        hasTouch: true,
        isMobile: true,
      }),
      page = await context.newPage(),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (/GL_INVALID|shader/i.test(m.text())) errors.push(m.text());
    });
    const read = (f, a) => page.evaluate(f, a),
      shot = async (name) => {
        if (!process.env.SHOTS) return;
        await page.waitForTimeout(900); // he turns and the camera comes closer
        await page.screenshot({
          path: path.join(process.env.SHOTS, name + ".png"),
        });
      },
      card = (key) => page.tap(`#hub [data-key="${key}"]`),
      open = async () => {
        await page.goto(
          "file://" + path.join(__dirname, "../Wallride-Riot-Debug.html"),
        );
        await page.waitForFunction(() => window.riot);
        await read(() => riot.modelsReady.then(() => 0));
      },
      worn = () =>
        read(() => {
          const l = [];
          riot.roster[0].root.traverse(
            (o) => o.userData.gear && l.push(o.visible),
          );
          return l;
        });
    // Each part of each skater has its place in the mask, and none has two.
    for (const name of ["kiri", "bo", "juno", "vale"]) {
      const mask = await read(
        async (url) => {
          const img = new Image();
          img.src = url;
          await img.decode();
          const c = document.createElement("canvas");
          c.width = img.width;
          c.height = img.height;
          const g = c.getContext("2d");
          g.drawImage(img, 0, 0);
          const d = g.getImageData(0, 0, c.width, c.height).data,
            n = [0, 0, 0, 0];
          for (let i = 0; i < d.length; i += 4) {
            const on = [0, 1, 2].filter((k) => d[i + k] > 160);
            for (const k of on) n[k]++;
            if (on.length > 1) n[3]++;
          }
          return n.map((k) => (k * 4) / d.length);
        },
        "data:image/webp;base64," +
          fs.readFileSync(
            path.join(__dirname, `../models/parts-${name}.webp`),
            "base64",
          ),
      );
      assert.ok(
        mask.slice(0, 3).every((k) => k > 0.03 && k < 0.5) && mask[3] < 0.01,
        name + ": " + mask,
      );
    }
    await open();
    assert.deepEqual(await worn(), [], "nothing is made before it is worn");
    await read(() => {
      riot.save.volts = 9000;
      riot.save.cosmetics.push("finish:gold");
      riot.save.avatars[0].finish = "gold";
      riot.openHub("loadout", true);
    });
    await shot("looks-boutique");
    const wide = await page.$$eval("#hub .card b, #hub .card span", (l) =>
      l
        .filter((e) => e.scrollWidth > e.clientWidth + 1)
        .map((e) => e.textContent),
    );
    assert.deepEqual(wide, [], "every label fits its card");
    for (const key of ["hair", "head", "trail"]) {
      await page.tap(`#hub [data-jump="${key}"]`);
      const gap = await read(
        (k) =>
          document
            .querySelector(`#hub [data-row="${k}"]`)
            .getBoundingClientRect().top -
          document.querySelector("#hub .jump").getBoundingClientRect().bottom,
        key,
      );
      assert.ok(Math.abs(gap) < 5, key + " is in sight, off by " + gap);
    }
    await card("top:jade");
    assert.match(await page.textContent("#hub footer"), /Takes off Gold/);
    await shot("looks-top");
    await page.tap("#hub footer .go");
    assert.match(await page.textContent("#hub footer"), /Gold finish off/);
    for (const key of [
      "hair:rose",
      "legs:denim",
      "coils:volt",
      "head:phones",
      "face:shades",
      "back:wings",
    ]) {
      await card(key);
      await shot("looks-" + key.replace(":", "-"));
      await page.tap("#hub footer .go");
    }
    const a = await read(() => riot.save.avatars[0]);
    assert.deepEqual(
      [a.finish, a.top, a.hair, a.legs, a.coils, a.head, a.face, a.back],
      ["none", "jade", "rose", "denim", "volt", "phones", "shades", "wings"],
    );
    assert.deepEqual(await worn(), [true], "all of it is one mesh");
    await read(() => riot.start());
    await page.waitForTimeout(1500);
    await shot("looks-match");
    assert.deepEqual(await worn(), [true], "worn in a match");
    for (const holo of [1, 0]) {
      await read((h) => (riot.player.holo = h), holo);
      await page.waitForTimeout(400);
      if (holo) await shot("looks-hologram");
      assert.deepEqual(await worn(), [!holo], "a hologram goes without");
    }
    await open();
    await read(() => riot.openHub("loadout"));
    assert.equal(
      await page.$$eval("#hub .card.worn", (l) =>
        l.map((c) => c.dataset.key).includes("back:wings"),
      ),
      true,
      "kept after a reload",
    );
    assert.deepEqual(await worn(), [true]);
    assert.deepEqual(errors, []);
    console.log("Browser: colours and things to wear passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
