/* Body context, visual layer switches, compact mobile actions and recovery. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, "..");
const artifacts = process.env.BODY_MOBILE_ARTIFACTS || "/tmp/body-mobile-qa";
fs.mkdirSync(artifacts, { recursive: true });
const server = http.createServer((request, response) => {
  let name = decodeURIComponent(request.url.split("?")[0]);
  if (!path.extname(name)) name += ".html";
  const file = path.join(root, name);
  if (!file.startsWith(root + path.sep)) return response.writeHead(403).end();
  fs.readFile(file, (error, data) => {
    if (error) return response.writeHead(404).end();
    response.setHeader(
      "Content-Type",
      {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".png": "image/png",
        ".mp3": "audio/mpeg",
      }[path.extname(file)] || "application/octet-stream",
    );
    response.end(data);
  });
});
let browser;
(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin =
    process.env.BODY_MOBILE_ORIGIN ||
    `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({
    headless: true,
    args: [
      "--single-process",
      "--no-zygote",
      "--disable-gpu",
      ...(process.env.BODY_MOBILE_ORIGIN
        ? ["--host-resolver-rules=MAP opencode-play.vercel.app 64.29.17.195"]
        : []),
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await context.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: undefined,
    });
    window.__draws = 0;
    window.__audioStarts = 0;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      __audioStarts++;
      return play.apply(this, args);
    };
  });
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (error) => errors.push(error.stack));
  await page.route("**/body.js", async (route) => {
    const response = await fetch(route.request().url());
    assert.ok(response.ok);
    await route.fulfill({
      contentType: "text/javascript",
      body:
        `
      const OriginalRenderer = THREE.WebGLRenderer;
      THREE.WebGLRenderer = function(...args) {
        const renderer = new OriginalRenderer(...args), draw = renderer.render;
        window.__renderer = renderer;
        renderer.render = function(world, camera) { window.__world = world; __draws++; return draw.call(renderer, world, camera); };
        return renderer;
      };
    ` + (await response.text()),
    });
  });
  await page.goto(origin + "/body");
  const ready = () =>
    page.waitForFunction(() => window.BodyExplorer?.scene.ready, null, {
      timeout: 90000,
    });
  await ready();
  const state = () => page.evaluate(() => BodyExplorer.state);
  const shown = (id) =>
    page.evaluate((id) => {
      let count = 0;
      __world.traverse((n) => {
        if (
          n.isMesh &&
          n.userData.part === id &&
          n.visible &&
          n.material.opacity > 0.01
        )
          count++;
      });
      return count;
    }, id);
  assert.equal((await state()).closeup, false);
  assert.equal(await page.evaluate(() => __audioStarts), 0);
  assert.equal(await page.locator("#organRibbon img").count(), 13);
  assert.equal(await page.locator("[data-visible-part] img").count(), 13);
  const beforeCamera = await page.evaluate(() =>
    BodyExplorer.scene.camera.position.toArray(),
  );
  await page.locator("#organRibbon [data-part=stomach]").click();
  assert.equal((await state()).selected, "stomach");
  assert.equal((await state()).system, "all");
  assert.equal(
    (await state()).closeup,
    false,
    "picture selection retains body context",
  );
  assert.deepEqual(
    await page.evaluate(() => BodyExplorer.scene.camera.position.toArray()),
    beforeCamera,
    "selection never pulls the child into a close-up",
  );
  for (const id of [
    "brain",
    "lungs",
    "heart",
    "stomach",
    "intestines",
    "liver",
    "kidneys",
    "bladder",
    "pancreas",
    "spleen",
    "eyes",
    "bones",
  ])
    assert.ok(await shown(id), id + " is present with its neighbors");
  await page.screenshot({
    path: path.join(artifacts, "in-body-390.png"),
    fullPage: true,
  });
  await page.locator("#bodyLayers summary").click();
  const stars = await page.locator("#stars").textContent();
  const explored = (await state()).explored;
  for (const id of Object.keys(await page.evaluate(() => BodyExplorer.parts))) {
    const button = page.locator(`[data-visible-part=${id}]`);
    const enabled = (await button.getAttribute("aria-pressed")) === "true";
    if (!enabled) await button.click();
    assert.ok(await shown(id), id + " On actually draws the anatomy");
    await button.click();
    assert.equal(
      await shown(id),
      0,
      id + " Off hides every mesh, not only a preview",
    );
    assert.equal(await button.getAttribute("aria-pressed"), "false");
    assert.match(await button.getAttribute("aria-label"), /hidden. Show/);
    await button.click();
    assert.ok(await shown(id));
  }
  assert.equal(await page.locator("#stars").textContent(), stars);
  assert.deepEqual(
    (await state()).explored,
    explored,
    "visibility switches do not count as learning or award stars",
  );
  await page.locator("[data-visible-part=muscles]").click();
  await page.locator("[data-visible-part=liver]").click();
  await page.locator("[data-visible-part=lungs]").click();
  await page.evaluate(() =>
    window.scrollTo(0, document.querySelector(".body-stage").offsetTop),
  );
  await page.screenshot({
    path: path.join(artifacts, "layers-390.png"),
    fullPage: true,
  });
  await page.locator("[data-visible-part=lungs]").focus();
  await page.keyboard.press("Space");
  assert.ok(await shown("lungs"));
  await page.keyboard.press("Enter");
  assert.equal(await shown("lungs"), 0);
  assert.equal((await state()).closeup, false);
  await page.locator("#bodyLayers summary").click();
  await page.locator("#organRibbon [data-part=heart]").click();
  await page.locator("#hearGuide").click();
  await page.waitForFunction(() => window.SpaceSpeech?.active);
  assert.ok(
    await page.evaluate(() => __audioStarts > 0),
    "included voice plays without native speech",
  );
  await page.locator("#bodyLayers summary").click();
  await page.waitForFunction(() => !SpaceSpeech.active);
  assert.equal(await page.evaluate(() => SpaceSpeech.active), false);
  await page.locator("[data-visible-part=heart]").click();
  assert.equal(await shown("heart"), 0);
  assert.equal(
    await page.locator("#experimentAction").isDisabled(),
    true,
    "a hidden selected part cannot run an invisible experiment",
  );
  await page.locator("[data-visible-part=heart]").click();
  await page.locator("#bodyLayers summary").click();
  await page.locator("#focusPart").click();
  assert.equal((await state()).closeup, true);
  assert.equal(await shown("stomach"), 0);
  await page.locator("#insideView").click();
  assert.equal(await page.locator("#heartRooms").isVisible(), true);
  await page.locator("#resetView").click();
  assert.equal((await state()).closeup, false);
  assert.ok(await shown("stomach"));
  assert.equal(
    await shown("liver"),
    0,
    "returning from a close-up respects hidden layers",
  );
  console.log(
    "PASS body mobile: thirteen real layer switches, explicit close-ups, keyboard controls, quiet recorded audio and no invented progress",
  );
  await page.evaluate(() => {
    window.__loss = __renderer.getContext().getExtension("WEBGL_lose_context");
    __loss.loseContext();
  });
  await page.waitForFunction(() => !BodyExplorer.scene.ready);
  assert.equal(
    await page
      .locator('#bodyIllustration [data-illustration="liver"]')
      .isVisible(),
    false,
  );
  assert.equal(
    await page
      .locator('#bodyIllustration [data-illustration="lungs"]')
      .isVisible(),
    false,
  );
  assert.equal(
    await page
      .locator('#bodyIllustration [data-illustration="stomach"]')
      .isVisible(),
    true,
  );
  await page.locator("#bodyLayers summary").click();
  await page.locator("[data-visible-part=lungs]").click();
  assert.equal(
    await page
      .locator('#bodyIllustration [data-illustration="lungs"]')
      .isVisible(),
    true,
  );
  await page.locator("[data-visible-part=kidneys]").click();
  assert.equal(
    await page
      .locator('#bodyIllustration [data-illustration="kidneys"]')
      .isVisible(),
    false,
  );
  await page.evaluate(() => __loss.restoreContext());
  await ready();
  assert.ok(await shown("lungs"));
  assert.equal(await shown("kidneys"), 0);
  assert.equal(await shown("liver"), 0);
  assert.equal(await page.evaluate(() => SpaceSpeech.active), false);
  await page.locator("#bodyLayers summary").click();
  console.log(
    "PASS body mobile: picture fallback and restored 3D retain the latest On/Off choices",
  );
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 568, height: 320 },
    { width: 844, height: 390 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.evaluate(() => window.scrollTo(0, 0));
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      `no overflow at ${viewport.width}`,
    );
    for (const id of [
      "hearGuide",
      "experimentAction",
      "openParts",
      "resetView",
      "focusPart",
      "turnLeft",
      "turnRight",
    ]) {
      const box = await page.locator("#" + id).boundingBox();
      if (!box) continue;
      assert.ok(
        box.width >= 44 && box.height >= 44,
        id + " has a real touch target",
      );
      assert.ok(
        box.x >= 0 && box.x + box.width <= viewport.width + 1,
        id + " stays within the screen",
      );
      if (id === "experimentAction" && viewport.width <= 650)
        assert.ok(
          box.width <= 52 && box.height <= 52,
          "play remains a small button",
        );
    }
    const model = await page.locator("#modelArea").boundingBox(),
      action = await page.locator("#experimentAction").boundingBox();
    if (viewport.width <= 650) {
      assert.ok(
        action.y >= model.y + model.height,
        "Play never covers the model",
      );
      assert.ok(await page.locator("#experimentPicture").isVisible());
      assert.ok(await page.locator("#experimentPart").isVisible());
      if (viewport.height >= 568)
        assert.ok(
          action.y + action.height <= viewport.height,
          "model and first Play fit on a small phone",
        );
    }
    await page.screenshot({
      path: path.join(artifacts, `${viewport.width}x${viewport.height}.png`),
      fullPage: true,
    });
    await page.locator("#bodyLayers summary").click();
    for (const button of await page.locator("[data-visible-part]").all()) {
      const box = await button.boundingBox();
      assert.ok(box.width >= 44 && box.height >= 44);
    }
    await page.locator("#bodyLayers summary").click();
  }
  // Picture choices start the same real lesson as Play, with no reading required.
  await page.setViewportSize({ width: 390, height: 844 });
  const lessonStars = await page.locator("#stars").textContent();
  const quietStarts = await page.evaluate(() => __audioStarts);
  const pose = () => page.evaluate(() => BodyExplorer.scene.pose);
  await page.locator("#resetView").click();
  for (const part of ["heart", "lungs", "bones", "muscles"]) {
    await page.locator(`#organRibbon [data-part=${part}]`).click();
    const count = part === "heart" ? 4 : 2;
    assert.equal(await page.locator("[data-experiment-step]").count(), count);
    for (let step = 0; step < count; step++) {
      const button = page.locator(`[data-experiment-step="${step}"]`);
      const picture = button.locator("img,svg").first();
      assert.equal(await picture.isVisible(), true);
      await button.tap();
      assert.equal((await state()).experimentStep, step);
      assert.equal(await button.getAttribute("aria-pressed"), "true");
      assert.equal(
        await page
          .locator('[data-experiment-step][aria-pressed="true"]')
          .count(),
        1,
      );
      if (part === "lungs")
        assert.equal((await pose()).lungExpansion, step === 0 ? 1 : 0);
      if (part === "bones" || part === "muscles")
        assert.equal((await pose()).armAngle, step === 0 ? 1.55 : 0);
      if (part === "bones" || part === "muscles") {
        const framed = await page.evaluate(() => {
          __world.updateMatrixWorld(true);
          const camera = BodyExplorer.scene.camera;
          camera.updateMatrixWorld(true);
          const point = new THREE.Vector3();
          let count = 0,
            maxX = 0,
            maxY = 0,
            maxZ = 0;
          const bounds = new THREE.Box3();
          __world.traverse((n) => {
            if (!n.isMesh || n.userData.role !== "forearm") return;
            bounds.expandByObject(n);
            const positions = n.geometry.getAttribute("position");
            for (let i = 0; i < positions.count; i++) {
              point
                .fromBufferAttribute(positions, i)
                .applyMatrix4(n.matrixWorld)
                .project(camera);
              maxX = Math.max(maxX, Math.abs(point.x));
              maxY = Math.max(maxY, Math.abs(point.y));
              maxZ = Math.max(maxZ, Math.abs(point.z));
              count++;
            }
          });
          return {
            count,
            maxX,
            maxY,
            maxZ,
            bounds: [bounds.min.toArray(), bounds.max.toArray()],
            camera: camera.position.toArray(),
            target: BodyExplorer.scene.view.target,
          };
        });
        assert.ok(
          framed.count > 0 &&
            framed.maxX < 1 &&
            framed.maxY < 1 &&
            framed.maxZ < 1,
          "the actual forearm and hand fit the movement camera: " +
            JSON.stringify(framed),
        );
      }
    }
    await page.screenshot({
      path: path.join(artifacts, `steps-${part}.png`),
      fullPage: true,
    });
    await page.locator("#resetExperiment").click();
    assert.equal((await state()).experimentStep, -1);
    assert.equal(
      await page.locator('[data-experiment-step][aria-pressed="true"]').count(),
      0,
    );
    await page.locator("#resetView").click();
  }
  assert.equal(await page.locator("#stars").textContent(), lessonStars);
  assert.equal(
    await page.evaluate(() => __audioStarts),
    quietStarts,
    "picture steps never start speech",
  );
  await page.locator("#organRibbon [data-part=lungs]").click();
  await page.locator('[data-experiment-step="0"]').focus();
  await page.keyboard.press("Space");
  assert.equal((await pose()).lungExpansion, 1);
  assert.equal(
    await page
      .locator('[data-experiment-step="0"]')
      .evaluate((n) => n === document.activeElement),
    true,
    "step buttons keep keyboard focus",
  );
  await page.keyboard.press("Enter");
  assert.equal(
    (await state()).experimentStep,
    0,
    "replaying a picture does not advance the lesson",
  );
  await page.locator("#hearGuide").click();
  await page.waitForFunction(() => SpaceSpeech.active);
  await page.locator('[data-experiment-step="1"]').click();
  assert.equal(await page.evaluate(() => SpaceSpeech.active), false);
  assert.equal((await pose()).lungExpansion, 0);
  await page.locator("#resetView").click();
  await page.locator("#bodyLayers summary").click();
  await page.locator("[data-visible-part=lungs]").click();
  assert.equal(
    await page.locator('[data-experiment-step="0"]').isDisabled(),
    true,
  );
  assert.equal(
    await page.locator('[data-experiment-step="1"]').isDisabled(),
    true,
  );
  await page.locator("#bodyLayers summary").click();
  await page.locator("#organRibbon [data-part=heart]").click();
  assert.equal(await shown("lungs"), 0);
  await page.locator('[data-experiment-step="0"]').tap();
  assert.ok(
    await shown("lungs"),
    "a requested blood lesson reveals the needed lung teammate",
  );
  assert.ok((await state()).visibleParts.includes("lungs"));
  assert.equal(
    await shown("liver"),
    0,
    "unrelated hidden layers remain hidden",
  );
  await page.locator("#resetView").click();
  await page.locator("#organRibbon [data-part=stomach]").click();
  assert.equal(
    await page.locator("#experimentSteps").isVisible(),
    false,
    "unrelated lessons do not show misleading step pictures",
  );
  await page.locator("#organRibbon [data-part=heart]").click();
  await page.locator("#focusPart").click();
  await page.locator("#insideView").click();
  assert.equal(await page.locator("#experimentSteps").isVisible(), false);
  assert.equal(
    await page.locator("#heartRooms").isVisible(),
    true,
    "heart room controls retain their own steps",
  );
  await page.locator("#resetView").click();
  await page.locator("#organRibbon [data-part=lungs]").click();
  await page.evaluate(() => {
    __loss = __renderer.getContext().getExtension("WEBGL_lose_context");
    __loss.loseContext();
  });
  await page.locator("#bodyIllustration").waitFor({ state: "visible" });
  await page.locator('[data-experiment-step="0"]').tap();
  assert.equal((await pose()).lungExpansion, 1);
  await page.locator('[data-experiment-step="1"]').tap();
  assert.equal((await pose()).lungExpansion, 0);
  await page.evaluate(() => __loss.restoreContext());
  await ready();
  assert.equal((await state()).experimentStep, 1);
  assert.equal((await pose()).lungExpansion, 0);
  assert.equal(
    (await pose()).animating,
    false,
    "recovery preserves the requested picture pose without delayed motion",
  );
  await page.locator("#resetView").click();
  await page.locator("#organRibbon [data-part=bones]").click();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator('[data-experiment-step="0"]').tap();
  assert.equal((await pose()).animating, true);
  await page.locator('[data-experiment-step="1"]').tap();
  await page.waitForFunction(
    () => !BodyExplorer.scene.pose.animating && !BodyExplorer.scene.view.moving,
  );
  assert.equal(
    (await pose()).armAngle,
    0,
    "the latest picture owns the real arm pose",
  );
  assert.equal((await state()).experimentStep, 1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("#resetView").click();
  await page.locator("#organRibbon [data-part=heart]").click();
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 568, height: 320 },
    { width: 844, height: 390 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.locator('[data-experiment-step="2"]').tap();
    const model = await page.locator("#modelArea").boundingBox();
    for (const button of await page.locator("[data-experiment-step]").all()) {
      const box = await button.boundingBox();
      assert.ok(
        box.width >= 44 && box.height >= 44,
        "every picture has a touch target",
      );
      assert.ok(box.x >= 0 && box.x + box.width <= viewport.width + 1);
      if (viewport.width <= 650)
        assert.ok(
          box.y >= model.y + model.height,
          "picture choices never cover the model",
        );
      if (viewport.width <= 650 && viewport.height >= 568)
        assert.ok(
          model.y >= 0 && box.y + box.height <= viewport.height,
          "the model and picture choices fit together on a small phone",
        );
    }
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    await page.screenshot({
      path: path.join(
        artifacts,
        `steps-${viewport.width}x${viewport.height}.png`,
      ),
      fullPage: true,
    });
  }
  await page.locator("#resetExperiment").click();
  await page.locator("#resetView").click();
  assert.equal(await page.locator("#stars").textContent(), lessonStars);
  console.log(
    "PASS body pictures: direct real steps, touch and keyboard replay, no automatic narration or rewards, restored teammates, fallback/recovery, rapid interruption and five responsive layouts",
  );
  // Returning to idle should stop rendering, including after layout changes.
  await page.waitForTimeout(100);
  const frames = await page.evaluate(() => __draws);
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(() => __draws), frames);
  assert.deepEqual(errors, []);
  console.log(
    "PASS body mobile: phone, landscape and desktop layouts; visual controls, compact Play, no overlay, idle renderer and no runtime errors",
  );
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    server.close();
  });
