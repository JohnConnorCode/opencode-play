/* Magnified gas exchange, native controls, cancellation, and graceful recovery. */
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
    reducedMotion: "reduce",
  });
  await context.addInitScript(() => {
    localStorage.setItem("body-voice-settings", '{"voice":"native:auto"}');
    window.__speech = { calls: [], active: null, last: null };
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        constructor(text) {
          this.text = text;
        }
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [
          { name: "English", lang: "en-US", localService: true },
        ],
        cancel() {
          __speech.last = __speech.active;
          __speech.active = null;
          __speech.last?.onerror?.();
        },
        speak(u) {
          __speech.active = u;
          __speech.calls.push(u.text);
        },
      },
    });
  });
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/body.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body:
        `
   window.__draws=0;window.__gasFrames=[];
   const OriginalRenderer=THREE.WebGLRenderer;
   THREE.WebGLRenderer=function(...args){const r=new OriginalRenderer(...args),draw=r.render;window.__renderer=r;r.render=function(w,c){window.__world=w;__draws++;if(window.BodyExplorer?.state.lungDetail)__gasFrames.push({...BodyExplorer.scene.pose.airSacs});return draw.call(r,w,c)};return r};
 ` + fs.readFileSync(path.join(root, "body.js"), "utf8"),
    }),
  );
  const ready = () =>
    page.waitForFunction(() => window.BodyExplorer?.scene.ready, null, {
      timeout: 90000,
    });
  const state = () => page.evaluate(() => BodyExplorer.state);
  const pose = () => page.evaluate(() => BodyExplorer.scene.pose);
  await page.goto(origin + "/body.html");
  await ready();
  assert.equal(await page.evaluate(() => __speech.calls.length), 0);
  assert.equal(
    await page.locator("#airSacs").isVisible(),
    false,
    "detail belongs to the lung close-up",
  );
  await page.locator("#organRibbon [data-part=lungs]").click();
  await page.locator("#focusPart").click();
  assert.equal(await page.locator("#airSacs").isVisible(), true);
  const atlas = await page.evaluate(() => BodyExplorer.scene.atlas);
  assert.equal(atlas.triangles, 932170);
  assert.equal(atlas.meshes, 37);
  await page.locator("#airSacs").click();
  assert.equal((await state()).lungDetail, true);
  assert.equal((await state()).experimentStep, -1);
  assert.equal(
    await page.locator("#experimentTitle").textContent(),
    "Air meets blood",
  );
  assert.equal(
    await page.locator("#insideView").textContent(),
    "Back to lungs",
  );
  assert.equal(await page.locator("#partLabels button").count(), 0);
  assert.equal(await page.locator("#lungLegend span").count(), 3);
  assert.equal(
    await page.locator("#hearGuide").getAttribute("aria-label"),
    "Hear about air sacs",
  );
  assert.match(
    await page.locator("#anatomyNote").textContent(),
    /Teaching model/,
  );
  const picture = await page.evaluate(() => {
    BodyExplorer.scene.render();
    const canvas = document.getElementById("bodyCanvas"),
      copy = document.createElement("canvas");
    copy.width = canvas.width;
    copy.height = canvas.height;
    const ctx = copy.getContext("2d");
    ctx.drawImage(canvas, 0, 0);
    const pixels = ctx.getImageData(0, 0, copy.width, copy.height).data;
    let lit = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 20) lit++;
    let detail = 0,
      atlasVisible = true;
    __world.traverse((n) => {
      if (n.name === "Magnified air sacs (teaching model)") {
        detail++;
      }
      if (n.name === "brain") atlasVisible = n.parent.visible;
    });
    return {
      lit,
      triangles: __renderer.info.render.triangles,
      detail,
      atlasVisible,
    };
  });
  assert.ok(picture.lit > 1000, "the magnified 3D view paints immediately");
  assert.ok(
    picture.triangles > 10000 && picture.triangles < 50000,
    "the teaching model retains smooth surfaces without drawing the body",
  );
  assert.equal(picture.detail, 1);
  assert.equal(picture.atlasVisible, false);
  console.log(
    "PASS lungs: detailed 3D cutaway, color legend, clear provenance, retained reference atlas, quiet arrival",
  );
  for (let i = 0; i < 3; i++) {
    await page.locator(`[data-lung-step="${i}"]`).click();
    assert.equal((await state()).experimentStep, i);
    assert.equal((await pose()).airSacs.step, i);
    assert.equal(
      (await pose()).airSacs.gasDots,
      i === 1 ? 2 : 1,
      "reduced motion keeps static gas destinations visible",
    );
    assert.equal(
      await page.locator("#lungSteps [aria-pressed=true]").count(),
      1,
    );
    assert.equal(
      await page.locator("#experimentProgress").textContent(),
      `Step ${i + 1} of 3`,
    );
    assert.equal((await pose()).animating, false);
  }
  assert.equal(
    (await pose()).airSacs.scale,
    1,
    "air out returns to the resting size",
  );
  assert.deepEqual((await state()).solved, []);
  assert.deepEqual((await state()).explored, ["lungs"]);
  await page.locator('[data-lung-step="1"]').focus();
  await page.keyboard.press("Space");
  assert.equal((await state()).experimentStep, 1);
  const visibleGases = await page.evaluate(() => {
    BodyExplorer.scene.render();
    const source = document.getElementById("bodyCanvas"),
      copy = document.createElement("canvas");
    copy.width = source.width;
    copy.height = source.height;
    const context = copy.getContext("2d");
    context.drawImage(source, 0, 0);
    const pixels = context.getImageData(0, 0, copy.width, copy.height).data;
    let oxygen = 0,
      carbon = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const [r, g, b, a] = pixels.subarray(i, i + 4);
      if (a > 100 && g > 170 && b > 180 && g > r * 1.25) oxygen++;
      if (a > 100 && r > 210 && g > 160 && b < 155) carbon++;
    }
    return { oxygen, carbon };
  });
  assert.ok(
    visibleGases.oxygen > 15 && visibleGases.carbon > 15,
    "both gas colors remain visible over translucent vessels",
  );
  await page.locator("#hearGuide").click();
  assert.match(
    await page.evaluate(() => __speech.active.text),
    /Oxygen enters the blood/,
  );
  await page.locator('[data-lung-step="2"]').click();
  assert.equal(await page.evaluate(() => __speech.active), null);
  await page.evaluate(() => __speech.last?.onend?.());
  assert.equal(await page.evaluate(() => SpaceSpeech.active), false);
  const pick = await page.evaluate(() => {
    __world.updateMatrixWorld(true);
    const camera = BodyExplorer.scene.camera;
    camera.updateMatrixWorld(true);
    const group = __world.children.find(
        (n) => n.name === "Magnified air sacs (teaching model)",
      ),
      nodes = [];
    group.traverse((n) => {
      if (n.isMesh && n.userData.lungDetail === "sac") nodes.push(n);
    });
    const ray = new THREE.Raycaster(),
      box = document.getElementById("bodyCanvas").getBoundingClientRect();
    for (let y = -0.4; y <= 0.4; y += 0.05)
      for (let x = -0.4; x <= 0.4; x += 0.05) {
        ray.setFromCamera(new THREE.Vector2(x, y), camera);
        if (ray.intersectObjects(nodes, false).length)
          return {
            x: box.left + ((x + 1) * box.width) / 2,
            y: box.top + ((1 - y) * box.height) / 2,
          };
      }
  });
  assert.ok(pick);
  await page.mouse.click(pick.x, pick.y);
  assert.equal(
    (await state()).experimentStep,
    1,
    "tapping a real displayed sac shows gas exchange",
  );
  console.log(
    "PASS lungs: three steps, static reduced-motion feedback, native keyboard and 3D taps, canceled narration, no reward farming",
  );
  for (const size of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 568, height: 320 },
    { width: 768, height: 1024 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize(size);
    await page.locator('[data-lung-step="0"]').click();
    if (size.width <= 650) await page.locator("#experimentAction").click();
    const layout = await page.evaluate(() => {
      const box = (id) => {
        const b = document.getElementById(id).getBoundingClientRect();
        return { x: b.x, y: b.y, bottom: b.bottom, width: b.width };
      };
      return {
        width: document.documentElement.scrollWidth,
        model: box("modelArea"),
        action: box("experimentAction"),
        buttons: [...document.querySelectorAll("#lungSteps button")].map(
          (b) => ({ width: b.clientWidth, height: b.clientHeight }),
        ),
        toolsInModel: document
          .getElementById("modelArea")
          .contains(document.querySelector(".inside-tools")),
      };
    });
    assert.ok(layout.width <= size.width, `no overflow at ${size.width}px`);
    assert.ok(layout.buttons.every((b) => b.width >= 44 && b.height >= 44));
    if (size.width <= 650) {
      assert.equal(layout.toolsInModel, false);
      if (size.height >= 568)
        assert.ok(
          layout.model.y >= 0 && layout.action.bottom <= size.height,
          "model and next action fit together on a small phone",
        );
    }
  }
  console.log(
    "PASS lungs: small phones, landscape, tablet and desktop, readable 44px controls",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#resetExperiment").click();
  assert.equal((await pose()).airSacs.gasDots, 0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForFunction(
    () => !document.getElementById("autoRotate").hidden,
  );
  await page.evaluate(() => {
    __gasFrames = [];
    document.querySelector('[data-lung-step="1"]').click();
  });
  assert.equal((await pose()).animating, true);
  await page.waitForFunction(
    () => !BodyExplorer.scene.pose.animating && !BodyExplorer.scene.view.moving,
    null,
    { timeout: 10000 },
  );
  assert.ok(
    await page.evaluate(() => __gasFrames.some((f) => f.gasDots > 2)),
    "both gases animate in opposite directions",
  );
  const draws = await page.evaluate(() => __draws);
  await page.waitForTimeout(200);
  assert.equal(
    await page.evaluate(() => __draws),
    draws,
    "completed lessons stop rendering",
  );
  const calls = await page.evaluate(() => __speech.calls.length);
  await page.evaluate(() => {
    for (let i = 0; i < 3; i++)
      document.querySelector(`[data-lung-step="${i}"]`).click();
  });
  await page.waitForFunction(
    () => !BodyExplorer.scene.pose.animating && !BodyExplorer.scene.view.moving,
    null,
    { timeout: 10000 },
  );
  assert.equal((await pose()).airSacs.step, 2);
  assert.equal((await pose()).airSacs.scale, 1);
  assert.equal(await page.evaluate(() => __speech.calls.length), calls);
  await page.locator('[data-lung-step="0"]').click();
  await page.locator("#pauseMotion").click();
  const frozen = await pose();
  await page.waitForTimeout(200);
  assert.deepEqual(await pose(), frozen, "pause holds the requested animation");
  await page.locator("#pauseMotion").click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() => !BodyExplorer.scene.pose.animating);
  assert.equal((await pose()).airSacs.scale, 1.05);
  console.log(
    "PASS lungs: simultaneous animated gas exchange, quiet completion, idle rendering, interruption, pause and reduced-motion cancellation",
  );
  await page.locator("#insideView").click();
  assert.equal((await state()).lungDetail, false);
  assert.equal((await state()).inside, false);
  assert.equal((await state()).experimentStep, -1);
  assert.equal(await page.locator("#airSacs").isVisible(), true);
  assert.equal(
    await page.locator("#experimentTitle").textContent(),
    "See a breath",
  );
  await page.locator("#insideView").click();
  assert.equal(
    await page.locator("#airSacs").isVisible(),
    false,
    "airway notes and controls fit without a third overlay",
  );
  await page.locator("#experimentAction").click();
  assert.equal((await pose()).lungExpansion, 1);
  assert.equal((await state()).inside, true);
  await page.locator("#insideView").click();
  await page.locator("#airSacs").click();
  await page.locator('[data-lung-step="1"]').click();
  await page.locator("#resetView").click();
  assert.equal((await state()).lungDetail, false);
  assert.ok(await page.evaluate(() => BodyExplorer.scene.view.distance > 12));
  assert.equal(await page.locator("#lungLegend").isVisible(), false);
  await page.locator("#organRibbon [data-part=lungs]").click();
  await page.locator("#focusPart").click();
  await page.locator("#airSacs").click();
  await page.locator("#startChallenge").click();
  assert.equal((await state()).lungDetail, false);
  assert.equal(await page.locator("#lungSteps").isVisible(), false);
  await page.locator("#endChallenge").click();
  await page.locator("#organRibbon [data-part=lungs]").click();
  await page.locator("#focusPart").click();
  await page.locator("#airSacs").click();
  await page.evaluate(() => {
    window.__loss = __renderer.getContext().getExtension("WEBGL_lose_context");
    __loss.loseContext();
  });
  await page.waitForFunction(() => !BodyExplorer.scene.ready);
  assert.equal((await state()).lungDetail, false);
  assert.equal(await page.locator("#lungSteps").isVisible(), false);
  assert.equal(await page.locator("#lungLegend").isVisible(), false);
  await page.locator("#organRibbon [data-part=brain]").click();
  await page.evaluate(() => __loss.restoreContext());
  await ready();
  assert.equal((await state()).selected, "brain");
  await page.locator("#organRibbon [data-part=lungs]").click();
  await page.locator("#focusPart").click();
  await page.locator("#airSacs").click();
  await page.locator('[data-lung-step="1"]').click();
  assert.equal((await pose()).airSacs.step, 1);
  assert.equal(
    await page.evaluate(() => {
      let count = 0;
      __world.traverse((n) => {
        if (n.name === "Magnified air sacs (teaching model)") count++;
      });
      return count;
    }),
    1,
    "graphics recovery does not duplicate the model",
  );
  console.log(
    "PASS lungs: return to breathing, whole-body and challenge resets, graphics recovery, latest selection preserved",
  );
  await page.route("**/body-lungs.js", (route) => route.abort());
  await page.goto(origin + "/body.html");
  await ready();
  await page.locator("#organRibbon [data-part=lungs]").click();
  await page.locator("#focusPart").click();
  assert.equal(await page.locator("#airSacs").isVisible(), false);
  await page.locator("#experimentAction").click();
  assert.equal(
    (await pose()).lungExpansion,
    1,
    "missing optional detail still leaves the core anatomy usable",
  );
  assert.equal(await page.locator("#organRibbon button").count(), 13);
  assert.equal(await page.evaluate(() => BodyExplorer.scene.atlas.meshes), 37);
  assert.deepEqual(errors, []);
  console.log(
    "PASS lungs: optional-script failure retains all organs and breathing; no runtime errors",
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    server.close();
  });
