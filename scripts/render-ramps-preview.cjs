/* Render the Home card directly from the lab's own local 3D geometry. */
const fs = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
(async () => {
  const origin = process.argv[2] || "http://127.0.0.1:8096";
  const browser = await chromium.launch({
    headless: true,
    args: ["--single-process", "--no-zygote", "--disable-gpu"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1100, height: 850 },
      reducedMotion: "reduce",
    });
    await page.goto(origin + "/ramps.html");
    await page.waitForFunction(
      () => window.RollingLab?.state.graphics === "ready",
    );
    const image = await page.evaluate(() => {
      const { renderer, world, camera } = RollingLab.scene;
      renderer.setPixelRatio(2);
      renderer.setSize(512, 320, false);
      camera.left = -3.7;
      camera.right = 3.7;
      camera.top = 2.3125;
      camera.bottom = -2.3125;
      camera.updateProjectionMatrix();
      renderer.render(world, camera);
      return renderer.domElement.toDataURL("image/png");
    });
    fs.writeFileSync(
      "models/previews/home-ramps.png",
      Buffer.from(image.split(",")[1], "base64"),
    );
    console.log(
      "Rendered Rolling Lab Home card from the actual ramps and balls.",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
