/* One browser check for the discovery, animation, and reward flows. */
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  http = require("node:http");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, "..");
const server = http.createServer((request, response) => {
  const file = path.join(root, decodeURIComponent(request.url.split("?")[0]));
  if (!file.startsWith(root + path.sep)) return response.writeHead(403).end();
  fs.readFile(file, (error, data) => {
    if (error) return response.writeHead(404).end();
    response.setHeader(
      "Content-Type",
      { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[
        path.extname(file)
      ] || "application/octet-stream",
    );
    response.end(data);
  });
});
let browser;
function stub() {
  localStorage.setItem("body-voice-settings", '{"voice":"native:auto"}');
  window.__speech = { calls: [], active: null };
  Object.defineProperty(window, "SpeechSynthesisUtterance", {
    configurable: true,
    value: class {
      constructor(text) {
        this.text = text;
      }
    },
  });
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: {
      getVoices: () => [{ name: "English", lang: "en-US", localService: true }],
      cancel() {
        const old = window.__speech.active;
        window.__speech.active = null;
        old?.onerror?.();
      },
      speak(u) {
        window.__speech.active = u;
        window.__speech.calls.push(u.text);
      },
    },
  });
}
async function chooseSystem(page, id) {
  const layers = page.locator("#bodyLayers");
  const folded = await page
    .locator(".system-picker")
    .evaluate((node) => !!node.closest("details:not([open])"));
  if (folded) await layers.locator("summary").click();
  await page.locator(`[data-system=${id}]`).click();
  if (folded) await layers.locator("summary").click();
}
(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({
    headless: true,
    args: ["--single-process", "--no-zygote", "--disable-gpu"],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  await context.addInitScript(stub);
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(`${origin}/body.html`);
  await page.waitForFunction(
    () => window.BodyExplorer?.scene.ready,
    {},
    { timeout: 90000 },
  );
  const atlas = await page.evaluate(() => BodyExplorer.scene.atlas);
  assert.ok(
    atlas.triangles > 500000,
    "detailed reference geometry replaces primitives",
  );
  assert.ok(
    atlas.sourceIds.some((s) => s.id === "FJ2428"),
    "real ventricular wall",
  );
  assert.ok(
    atlas.sourceIds.some((s) => s.id.startsWith("HRA:")),
    "licensed reference lung surfaces",
  );
  assert.equal(await page.locator("#organRibbon button").count(), 13);
  const litPixels = await page.evaluate(() => {
    BodyExplorer.scene.render();
    const source = document.getElementById("bodyCanvas"),
      copy = document.createElement("canvas");
    copy.width = source.width;
    copy.height = source.height;
    const context = copy.getContext("2d");
    context.drawImage(source, 0, 0);
    const data = context.getImageData(0, 0, copy.width, copy.height).data;
    let count = 0;
    for (let i = 0; i < data.length; i += 4)
      if (data[i + 3] > 200 && Math.max(data[i], data[i + 1], data[i + 2]) > 80)
        count++;
    return count;
  });
  assert.ok(litPixels > 1000, "packed reference normals produce a lit model");
  const state = () => page.evaluate(() => BodyExplorer.state),
    pose = () => page.evaluate(() => BodyExplorer.scene.pose),
    starCount = async () => Number(await page.locator("#stars").textContent());
  assert.equal(
    await page.evaluate(() => __speech.calls.length),
    0,
    "quiet startup",
  );
  assert.equal(
    (await state()).explored.length,
    0,
    "initial guide does not count as a visit",
  );
  await page.locator("#hearGuide").click();
  assert.ok(await page.evaluate(() => SpaceSpeech.active));
  assert.equal(
    await page.locator("#hearGuide").getAttribute("aria-label"),
    "Stop audio",
  );
  await page.locator("#hearGuide").click();
  assert.equal(await page.evaluate(() => SpaceSpeech.active), false);
  await page.locator("#hearGuide").click();
  await page.evaluate(() => (window.__oldSpeech = __speech.active));
  await chooseSystem(page, "breathing");
  assert.equal(
    await page.evaluate(() => SpaceSpeech.active),
    false,
    "changing systems stops speech",
  );
  await page.locator("#hearGuide").click();
  await page.evaluate(() => window.__oldSpeech.onend?.());
  assert.equal(
    await page.evaluate(() => SpaceSpeech.active),
    true,
    "stale callback does not end the new voice",
  );
  await page.locator("#experimentAction").click();
  assert.equal(
    await page.evaluate(() => SpaceSpeech.active),
    false,
    "experiments stop narration",
  );
  await page.waitForFunction(
    () => !BodyExplorer.scene.pose.animating,
    {},
    { timeout: 30000 },
  );
  assert.ok((await pose()).lungExpansion > 0.99, "lungs actually expand");
  assert.match(
    await page.locator("#experimentCaption").textContent(),
    /diaphragm moves down/,
  );
  await page.locator("#experimentAction").click();
  await page.waitForFunction(
    () => !BodyExplorer.scene.pose.animating,
    {},
    { timeout: 30000 },
  );
  assert.equal((await pose()).lungExpansion, 0, "lungs deflate");
  await page.locator("#resetExperiment").click();
  assert.equal((await state()).experimentStep, -1);
  await chooseSystem(page, "movement");
  await page.locator("#experimentAction").click();
  await page.waitForFunction(
    () => !BodyExplorer.scene.pose.animating,
    {},
    { timeout: 30000 },
  );
  assert.ok((await pose()).armAngle > 1.5, "joint lifts the actual arm");
  assert.ok(
    (await pose()).bicepsLength < 0.4,
    "the pulling muscle gets shorter",
  );
  assert.ok(
    (await pose()).tricepsLength > 0.42,
    "the opposite muscle gets longer",
  );
  await page.locator("#pauseMotion").click();
  const held = await pose();
  await page.waitForTimeout(150);
  assert.deepEqual(await pose(), held, "pause freezes the model");
  await page.locator("#pauseMotion").click();
  await page.locator("#pauseMotion").click(); // Keep rendering paused during collection and reward checks.
  console.log("PASS body: quiet voice, breathing, elbow motion, and pause");
  const cameraBefore = await page.evaluate(() =>
    BodyExplorer.scene.camera.position.toArray(),
  );
  await page.locator("#turnRight").click();
  assert.notDeepEqual(
    await page.evaluate(() => BodyExplorer.scene.camera.position.toArray()),
    cameraBefore,
    "rotation changes the 3D camera",
  );
  await page.locator("#resetView").click();
  assert.equal((await state()).closeup, false);
  assert.ok(
    await page.evaluate(() => BodyExplorer.scene.view.distance > 12),
    "whole-body view restores context",
  );
  await page.locator("#openParts").click();
  await page.locator("#partsGrid [data-part=heart]").click();
  assert.equal(
    (await state()).closeup,
    false,
    "selecting a part keeps body context",
  );
  await page.locator("#focusPart").click();
  assert.equal((await state()).closeup, true);
  assert.ok(
    await page.evaluate(() => BodyExplorer.scene.view.distance < 3),
    "heart becomes a large close-up",
  );
  await page.locator("#insideView").click();
  assert.equal((await state()).inside, true);
  assert.match(
    await page.locator("#anatomyNote").textContent(),
    /Four chambers/,
  );
  assert.equal(await page.locator("#anatomyNote").isVisible(), true);
  await page.locator("#openParts").click();
  await page.locator("#partsGrid [data-part=lungs]").click();
  assert.equal(
    (await state()).inside,
    false,
    "a different organ starts with its outer shape",
  );
  await page.locator("#insideView").click();
  assert.match(await page.locator("#anatomyNote").textContent(), /alveoli/);
  await page.locator("#experimentAction").click();
  assert.equal((await pose()).lungExpansion, 1);
  assert.equal(
    (await state()).inside,
    true,
    "airway cutaway remains visible during a breath",
  );
  await page.locator("#pauseMotion").click();
  await page.evaluate(() => {
    BodyExplorer.select("brain");
    BodyExplorer.select("stomach");
  });
  await page.waitForFunction(() => !BodyExplorer.scene.view.moving);
  assert.ok(
    (await page.evaluate(() => BodyExplorer.scene.view.target)).every(
      (value, i) => Math.abs(value - atlas.views.stomach[0][i]) < 1e-6,
    ),
    "latest selection owns the camera",
  );
  await page.evaluate(() => {
    BodyExplorer.select("heart");
    document.getElementById("turnRight").click();
    window.__cameraHeld = BodyExplorer.scene.camera.position.toArray();
  });
  assert.equal(
    await page.evaluate(() => BodyExplorer.scene.view.moving),
    false,
    "manual rotation cancels camera travel",
  );
  await page.waitForTimeout(800);
  assert.deepEqual(
    await page.evaluate(() => BodyExplorer.scene.camera.position.toArray()),
    await page.evaluate(() => __cameraHeld),
    "canceled travel cannot move the camera later",
  );
  await page.locator("#pauseMotion").click();
  await page.evaluate(() => BodyExplorer.setSystem("circulation", "heart"));
  await page.locator("#experimentAction").click();
  assert.match(await page.locator("#viewLabel").textContent(), /Heart & lungs/);
  assert.equal(
    await page.locator("#experimentProgress").textContent(),
    "Step 1 of 4",
  );
  const teammate = await page.evaluate(() => {
    const point = new THREE.Vector3(0.35, 2.22, 0.3).project(
        BodyExplorer.scene.camera,
      ),
      box = document.getElementById("bodyCanvas").getBoundingClientRect();
    return {
      x: box.left + ((point.x + 1) / 2) * box.width,
      y: box.top + ((1 - point.y) / 2) * box.height,
    };
  });
  await page.mouse.click(teammate.x, teammate.y);
  assert.equal(
    (await state()).selected,
    "lungs",
    "the lung teammate is visibly part of the blood experiment and can be explored",
  );
  await page.evaluate(() => BodyExplorer.setSystem("urinary", "kidneys"));
  await page.locator("#experimentAction").click();
  await page.locator("#experimentAction").click();
  await page.locator("#experimentAction").click();
  assert.equal(
    (await pose()).bladderFill,
    1,
    "urinary route reaches the bladder",
  );
  await page.evaluate(() => BodyExplorer.setSystem("urinary", "bladder"));
  await page.locator("#experimentAction").click();
  assert.equal((await pose()).bladderFill, 1);
  await page.locator("#experimentAction").click();
  assert.equal((await pose()).bladderFill, 0);
  await page.locator("#bodyLayers").evaluate((n) => (n.open = true));
  await page.locator("#isolatePart").click();
  assert.equal(
    await page.evaluate(() => BodyExplorer.scene.view.isolated),
    true,
  );
  await page.locator("#isolatePart").click();
  await page.locator("#autoRotate").click();
  const rotating = await page.evaluate(() =>
    BodyExplorer.scene.camera.position.toArray(),
  );
  await page.waitForTimeout(200);
  assert.notDeepEqual(
    await page.evaluate(() => BodyExplorer.scene.camera.position.toArray()),
    rotating,
  );
  await page.locator("#autoRotate").click();
  if (!(await state()).paused) await page.locator("#pauseMotion").click();
  await page.locator("#resetView").click();
  console.log(
    "PASS body: organ close-ups, cutaways, and interruptible camera travel",
  );
  await page.locator("#openParts").click();
  assert.equal(await page.locator("#partsGrid button").count(), 13);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#partsDialog").isVisible(), false);
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    "openParts",
  );
  for (const id of [
    "brain",
    "lungs",
    "heart",
    "stomach",
    "intestines",
    "liver",
    "bones",
    "muscles",
    "kidneys",
    "bladder",
    "pancreas",
    "spleen",
    "eyes",
  ]) {
    await page.locator("#openParts").click();
    await page.locator(`#partsGrid [data-part=${id}]`).click();
    assert.equal(
      await page.locator("#partTitle").textContent(),
      await page.evaluate((id) => BodyExplorer.parts[id].name, id),
    );
  }
  assert.equal((await state()).explored.length, 13);
  assert.equal(await starCount(), 0, "exploration cannot farm stars");
  await page.reload();
  assert.equal(
    (await state()).explored.length,
    13,
    "collection survives reload",
  );
  // Each correct question earns once; wrong attempts and repeated taps do not.
  const solved = new Set();
  for (let flight = 0; flight < 5; flight++) {
    const starsBefore = await starCount();
    await page.locator("#startChallenge").click();
    const targets = (await state()).quest.questions;
    assert.equal(
      await page.locator("#questAnswers img").count(),
      3,
      "picture answers do not require reading",
    );
    if (flight === 0) {
      await page.locator("#hearClue").click();
      assert.equal(await page.evaluate(() => SpaceSpeech.active), true);
      await page.locator("#hearClue").click();
      assert.equal(await page.evaluate(() => SpaceSpeech.active), false);
    }
    assert.equal(new Set(targets).size, 3, "distinct questions");
    await chooseSystem(page, "breathing");
    assert.equal(
      await starCount(),
      starsBefore,
      "switching a layer cannot auto-answer",
    );
    assert.equal((await state()).quest.answered, false);
    for (const target of targets) {
      const wrong = await page
        .locator(
          `#questAnswers button:not([data-answer=${target}]):not(:disabled)`,
        )
        .first()
        .getAttribute("data-answer");
      const before = await starCount();
      await page.locator(`#questAnswers [data-answer=${wrong}]`).click();
      assert.equal(await starCount(), before);
      assert.equal(
        await page.locator(`#questAnswers [data-answer=${wrong}]`).isDisabled(),
        true,
      );
      const expected = before + (solved.has(target) ? 0 : 1);
      await page.locator(`#questAnswers [data-answer=${target}]`).click();
      assert.equal(await starCount(), expected);
      solved.add(target);
      await page.locator("#openParts").click();
      await page.locator(`#partsGrid [data-part=${target}]`).click();
      assert.equal(
        await starCount(),
        expected,
        "repeated selection cannot earn twice",
      );
      await page.locator("#nextQuestion").click();
    }
    assert.equal((await state()).quest.done, true);
    assert.equal(
      await page.evaluate(() => SpaceSpeech.active),
      false,
      "completion stays quiet",
    );
    await page.locator("#nextQuestion").click();
  }
  assert.equal(
    await starCount(),
    13,
    "each of thirteen questions earns at most one star",
  );
  const activity = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("aury-activity")),
  );
  assert.equal(
    Object.values(activity).reduce((n, day) => n + day.body, 0),
    13,
  );
  await page.reload();
  assert.equal(await starCount(), 13);
  assert.equal((await state()).solved.length, 13);
  // Model picking uses the organ's projected point, rather than a coloring mask.
  await chooseSystem(page, "all");
  await page.locator("#bodyCanvas").scrollIntoViewIfNeeded();
  const pick = await page
    .locator("#partLabels [data-part=brain]")
    .evaluate((el) => {
      const a = el.parentElement.parentElement.getBoundingClientRect(),
        i = [...el.parentElement.children].indexOf(el),
        dot = document.querySelectorAll("#callouts circle")[i];
      return {
        x: a.left + Number(dot.getAttribute("cx")),
        y: a.top + Number(dot.getAttribute("cy")),
      };
    });
  await page.mouse.click(pick.x, pick.y);
  assert.equal((await state()).selected, "brain", "tap the real 3D organ");
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 360, height: 640 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    await page.waitForTimeout(120);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      `no overflow at ${viewport.width}`,
    );
    for (const id of [
      "turnLeft",
      "turnRight",
      "resetView",
      "focusPart",
      "zoomIn",
      "zoomOut",
      "pauseMotion",
    ]) {
      const button = page.locator("#" + id),
        box = await button.boundingBox(),
        stage = await page.locator(".body-stage").boundingBox();
      if (!box) continue;
      assert.ok(
        box.width >= 44 && box.height >= 44,
        `${id} has a touch target`,
      );
      assert.ok(
        box.x >= stage.x && box.x + box.width <= stage.x + stage.width + 1,
        `${id} stays in the stage`,
      );
    }
    await page.locator("#openParts").click();
    await page.locator("#partsGrid button").last().scrollIntoViewIfNeeded();
    const close = await page.locator("[data-close]").boundingBox();
    assert.ok(
      close.y >= 0 && close.y + close.height <= viewport.height,
      "sticky dialog close remains reachable",
    );
    await page.keyboard.press("Escape");
  }
  console.log(
    "PASS body: discovery collection, unique rewards, and responsive controls",
  );
  if ((await state()).paused) await page.locator("#pauseMotion").click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await chooseSystem(page, "breathing");
  await page.locator("#experimentAction").click();
  assert.equal(
    (await pose()).lungExpansion,
    1,
    "reduced motion shows final state immediately",
  );
  const quiet = await pose();
  await page.waitForTimeout(160);
  assert.deepEqual(await pose(), quiet, "reduced motion stays still");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator("#hearGuide").click();
  await page.evaluate(() => {
    window.__bodyContext = document
      .getElementById("bodyCanvas")
      .getContext("webgl2")
      .getExtension("WEBGL_lose_context");
    window.__bodyContext.loseContext();
  });
  await page.waitForFunction(() => !BodyExplorer.scene.ready);
  assert.equal(await page.locator("#bodyIllustration").isVisible(), true);
  assert.equal(await page.evaluate(() => SpaceSpeech.active), false);
  await chooseSystem(page, "digestion");
  assert.match(await page.locator("#partFact").textContent(), /stomach/i);
  await page.evaluate(() => window.__bodyContext.restoreContext());
  await page.waitForFunction(() => BodyExplorer.scene.ready);
  assert.equal(
    await page.locator("#bodyIllustration").isVisible(),
    false,
    "context recovery returns to 3D",
  );
  assert.equal(
    await page.evaluate(() => SpaceSpeech.active),
    false,
    "recovery never restarts audio",
  );
  console.log("PASS body: reduced motion and WebGL loss/recovery");
  const fallback = await context.newPage();
  const disableFeatures = () => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      if (this.id === "bodyCanvas" && type.includes("webgl")) return null;
      return getContext.call(this, type, ...rest);
    };
    Object.defineProperty(window, "speechSynthesis", {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("No storage");
      },
      configurable: true,
    });
  };
  await fallback.route("**/body.html", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: fs
        .readFileSync(path.join(root, "body.html"), "utf8")
        .replace(
          "<head>",
          `<head><script>(${disableFeatures.toString()})()</script>`,
        ),
    }),
  );
  await fallback.goto(`${origin}/body.html`);
  await fallback.waitForFunction(() => !!window.BodyExplorer);
  assert.equal(await fallback.locator("#bodyIllustration").isVisible(), true);
  assert.equal(
    await fallback.locator("#hearGuide").isDisabled(),
    false,
    "Included voices work without native speech or storage",
  );
  await chooseSystem(fallback, "breathing");
  await fallback.locator("#experimentAction").click();
  assert.match(
    await fallback.locator("#experimentCaption").textContent(),
    /Air moves in/,
  );
  assert.match(
    await fallback.locator("#saveStatus").textContent(),
    /this visit/,
  );
  const retry = await context.newPage();
  await retry.route("**/models/body-atlas.glb*", (route) => route.abort());
  await retry.goto(`${origin}/body.html`);
  await retry.locator("#retryModel").waitFor({ state: "visible" });
  assert.equal(await retry.locator("#bodyIllustration").isVisible(), true);
  await retry.evaluate(() => BodyExplorer.setSystem("urinary", "bladder"));
  assert.match(await retry.locator("#partFact").textContent(), /pee/);
  await retry.unroute("**/models/body-atlas.glb*");
  await retry.locator("#retryModel").click();
  await retry.waitForFunction(
    () => BodyExplorer.scene.ready,
    {},
    { timeout: 90000 },
  );
  assert.equal(await retry.locator("#bodyIllustration").isVisible(), false);
  assert.equal(await retry.evaluate(() => SpaceSpeech.active), false);
  await retry.close();
  const compatibility = await context.newPage();
  await compatibility.addInitScript(() => {
    window.DecompressionStream = undefined;
  });
  await compatibility.goto(`${origin}/body.html`);
  await compatibility.waitForFunction(
    () => BodyExplorer.scene.ready,
    {},
    { timeout: 90000 },
  );
  assert.ok(
    await compatibility.evaluate(
      () => BodyExplorer.scene.atlas.triangles > 500000,
    ),
    "standard GLB works without native gzip decoding",
  );
  await compatibility.close();
  assert.deepEqual(errors, []);
  await browser.close();
  console.log(
    "PASS: 3D picking, real breathing/joint motion, pause/rotate, canceled speech, thirteen discoveries, unique challenge rewards, saved stars, small phones, reduced motion, and WebGL/audio/storage fallbacks.",
  );
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close().catch(() => {});
    server.close();
  });
