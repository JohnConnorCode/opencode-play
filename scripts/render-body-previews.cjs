// Render organ pictures from the same licensed GLB; no drawn substitutes.
// PLAYWRIGHT_MODULE=/path/to/playwright node scripts/render-body-previews.cjs http://127.0.0.1:8088
const fs = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ["--single-process", "--no-zygote", "--disable-gpu"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1100, height: 850 },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
    });
    await page.route("**/models/previews/*.png", (route) =>
      route.fulfill({ status: 204, body: "" }),
    );
    page.on("pageerror", (e) => console.error(e));
    await page.goto(`${process.argv[2] || "http://127.0.0.1:8088"}/body.html`);
    await page.waitForFunction(
      () => BodyExplorer.scene.ready,
      {},
      { timeout: 90000 },
    );
    await page.addStyleTag({
      content:
        "#modelArea{width:256px!important;height:256px!important}.body-stage{width:256px!important}",
    });
    await page.waitForTimeout(150);
    await page.locator("#isolatePart").click();
    fs.mkdirSync("models/previews", { recursive: true });
    const keys = await page.evaluate(() => Object.keys(BodyExplorer.parts));
    for (const id of keys) {
      await page.evaluate((id) => {
        BodyExplorer.setSystem(BodyExplorer.parts[id].system, id);
        BodyExplorer.scene.render();
      }, id);
      const data = await page.evaluate(() => {
        const camera = BodyExplorer.scene.camera,
          target = new window.THREE.Vector3(...BodyExplorer.scene.view.target);
        const id = BodyExplorer.state.selected;
        const distance = {
          brain: 1.38,
          lungs: 3.1,
          heart: 1.25,
          stomach: 1.75,
          liver: 1.7,
          intestines: 2.76,
          kidneys: 2.03,
          bladder: 0.8,
          pancreas: 0.95,
          spleen: 0.8,
          eyes: 0.8,
          bones: 7.2,
          muscles: 4.6,
        }[id];
        camera.position.sub(target).setLength(distance).add(target);
        BodyExplorer.scene.render();
        return document
          .getElementById("bodyCanvas")
          .toDataURL("image/png")
          .split(",")[1];
      });
      fs.writeFileSync(
        `models/previews/${id}.png`,
        Buffer.from(data, "base64"),
      );
      console.log("Rendered", id);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
