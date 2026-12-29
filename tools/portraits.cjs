// Renders the menu portraits from the in-game models, so they always match.
//   node build.cjs --debug && node tools/portraits.cjs [outputDir]
const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path"),
  launch = require("../test/browser.cjs");
const out = process.argv[2] || ".";
(async () => {
  const browser = await launch(chromium);
  try {
    const page = await browser.newPage();
    await page.goto("file://" + path.resolve("Wallride-Riot-Debug.html"));
    await page.evaluate(() => riot.modelsReady);
    for (const [id, name] of ["kiri", "bo", "juno", "vale"].entries()) {
      await page.evaluate((id) => {
        document.querySelector("select").value = id;
        riot.start(true);
      }, id);
      await page.waitForTimeout(500);
      const url = await page.evaluate((id) => {
        const a = riot.roster[id],
          bones = riot.anims[id].bones,
          scene = a.root.parent;
        if (!bones) throw new Error("model " + id + " did not load");
        const canvas = document.createElement("canvas");
        const r = new riot.renderer.constructor({
          canvas,
          alpha: true,
          antialias: true,
          preserveDrawingBuffer: true,
        });
        r.setPixelRatio(1);
        r.setSize(1024, 1024, false);
        r.setClearColor(0, 0);
        const { background, fog } = scene;
        scene.background = scene.fog = null;
        // Only the skater and the lights, which hang in the arena's own group.
        const LAYER = 5,
          drawn = [];
        a.root.visible = true;
        a.root.traverse((o) => drawn.push(o));
        scene.traverse((o) => o.isLight && drawn.push(o));
        for (const o of drawn) o.layers.enable(LAYER);
        const cam = new riot.camera.constructor(14, 1, 0.1, 50),
          head = bones.head.getWorldPosition(cam.position.clone()),
          turn = a.yaw + 0.5;
        cam.position.set(
          head.x + Math.sin(turn) * 2.5,
          head.y + 0.05,
          head.z + Math.cos(turn) * 2.5,
        );
        cam.lookAt(head.x, head.y + 0.05, head.z);
        cam.layers.set(LAYER);
        r.render(scene, cam);
        for (const o of drawn) o.layers.disable(LAYER);
        Object.assign(scene, { background, fog });
        const small = document.createElement("canvas");
        small.width = small.height = 256;
        const pen = small.getContext("2d");
        pen.imageSmoothingQuality = "high";
        pen.drawImage(canvas, 0, 0, 256, 256);
        const data = small.toDataURL("image/png");
        r.dispose();
        return data;
      }, id);
      fs.writeFileSync(
        path.join(out, name + ".png"),
        Buffer.from(url.split(",")[1], "base64"),
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
