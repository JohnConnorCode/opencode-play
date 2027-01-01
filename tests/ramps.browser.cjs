/* Focused acceptance: rendered motion, native controls, real audio and recovery. Physics has its own direct checks. */
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto"),
  http = require("node:http");
const { execFileSync } = require("node:child_process");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, ".."),
  artifacts = process.env.RAMPS_ARTIFACTS || "/tmp/rolling-lab-qa";
fs.mkdirSync(artifacts, { recursive: true });
const server = http.createServer((req, res) => {
  let name = decodeURIComponent(req.url.split("?")[0]);
  if (!path.extname(name)) name += ".html";
  const file = path.join(root, name);
  if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
  fs.readFile(file, (error, bytes) => {
    if (error) return res.writeHead(404).end();
    res.setHeader(
      "Content-Type",
      {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".mp3": "audio/mpeg",
        ".png": "image/png",
      }[path.extname(file)] || "application/octet-stream",
    );
    res.end(bytes);
  });
});
let browser;
(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin =
    process.env.RAMPS_ORIGIN || "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({
    headless: true,
    args: [
      "--single-process",
      "--no-zygote",
      "--disable-gpu",
      ...(process.env.RAMPS_ORIGIN
        ? ["--host-resolver-rules=MAP opencode-play.vercel.app 64.29.17.195"]
        : []),
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "no-preference",
  });
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  await context.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: undefined,
    });
    const AudioBase = window.Audio;
    window.__plays = 0;
    window.Audio = function (...args) {
      const media = new AudioBase(...args),
        play = media.play.bind(media);
      media.play = () => {
        __plays++;
        return play();
      };
      window.__media = media;
      return media;
    };
    if (location.search.includes("bad-storage")) {
      localStorage.setItem("rolling-lab-settings", "{bad");
      localStorage.setItem(
        "rolling-lab-trials",
        JSON.stringify([
          null,
          {
            mode: "height",
            choices: [1, 0],
            prediction: "blue",
            winner: "orange",
          },
          {
            mode: "height",
            choices: [2, 0],
            prediction: "blue",
            winner: "blue",
          },
        ]),
      );
    }
    if (location.search.includes("no-storage"))
      Storage.prototype.getItem = Storage.prototype.setItem = () => {
        throw new Error("Storage unavailable");
      };
  });
  let threeMissing = false,
    sceneMissing = false;
  const errors = [];
  await context.route("**/vendor/three-r128.min.js", async (route) => {
    if (threeMissing) return route.abort();
    try {
      const response = await fetch(route.request().url(), {
        signal: AbortSignal.timeout(10000),
      });
      assert.equal(response.status, 200);
      await route.fulfill({
        contentType: "text/javascript",
        body:
          (await response.text()) +
          "\n(()=>{ const Original=THREE.WebGLRenderer; THREE.WebGLRenderer=function(options){const renderer=new Original(options),render=renderer.render.bind(renderer);window.__renders=0;renderer.render=(...args)=>{__renders++;return render(...args)};return renderer;};})();",
      });
    } catch (error) {
      errors.push("Renderer request: " + error.message);
      await route.abort();
    }
  });
  await context.route("**/ramps-scene.js", (route) =>
    sceneMissing ? route.abort() : route.continue(),
  );
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  const state = () => page.evaluate(() => RollingLab.state);
  const open = async (query = "") => {
    await page.goto(origin + "/ramps.html" + query);
    await page.waitForFunction(
      () => window.RollingLab && document.body.dataset.graphics !== "loading",
    );
  };
  const quiet = async () =>
    assert.equal(
      await page.evaluate(
        () => !WordRocketVoice.active && (!window.__media || __media.paused),
      ),
      true,
    );
  const playing = () =>
    page.waitForFunction(
      () => window.__media?.currentTime > 0.03 && !__media.paused,
    );
  await open();
  assert.equal((await state()).graphics, "ready");
  assert.equal((await state()).step, false);
  assert.equal(await page.locator("#roll").isDisabled(), true);
  assert.equal(await page.evaluate(() => __plays), 0);
  const visual = await page.evaluate(() => {
    const s = RollingLab.scene,
      T = THREE,
      triangles = s.renderer.info.render.triangles,
      target = new T.WebGLRenderTarget(96, 96),
      pixels = new Uint8Array(96 * 96 * 4);
    s.renderer.setRenderTarget(target);
    s.renderer.render(s.world, s.camera);
    s.renderer.readRenderTargetPixels(target, 0, 0, 96, 96, pixels);
    s.renderer.setRenderTarget(null);
    target.dispose();
    s.renderer.render(s.world, s.camera);
    const ramps = [];
    s.world.traverse((item) => {
      if (
        item.geometry?.type === "PlaneGeometry" &&
        item.geometry.parameters.height === 0.55
      ) {
        const normal = new T.Vector3(0, 0, 1).applyQuaternion(item.quaternion);
        ramps.push(normal.toArray());
      }
    });
    return {
      triangles,
      colors: new Set(
        Array.from({ length: 96 * 96 }, (_, i) =>
          pixels.slice(i * 4, i * 4 + 3).join(","),
        ),
      ).size,
      normals: ramps,
    };
  });
  assert.ok(visual.triangles > 8000 && visual.colors > 100);
  assert.equal(visual.normals.length, 2);
  for (const normal of visual.normals)
    assert.ok(
      normal[0] > 0 && normal[1] > 0.8 && Math.abs(normal[2]) < 1e-6,
      "Top surfaces align with their ramps",
    );
  const idle = await page.evaluate(() => __renders);
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(() => __renders), idle, "Idle scene rests");
  await page.clock.install();
  await page.locator("[data-predict=orange]").focus();
  await page.keyboard.press("Enter");
  assert.equal((await state()).prediction, "orange");
  await page.locator("#roll").click();
  await page.clock.runFor(400);
  const moving = await state();
  assert.ok(moving.time > 0.3 && moving.time < 0.6);
  await page.locator("#pause").click();
  const stopped = await state();
  await page.clock.fastForward(6000);
  assert.equal((await state()).time, stopped.time);
  await page.locator("#roll").click();
  await page.clock.fastForward(6000);
  assert.equal((await state()).phase, "done");
  assert.match(await page.locator("#resultTitle").textContent(), /Blue/);
  assert.equal(await page.locator("#trialCount").textContent(), "1");
  assert.equal(
    await page.evaluate(() => __plays),
    0,
    "Observations and completion are quiet",
  );
  await page.locator("#roll").click();
  assert.equal((await state()).prediction, null);
  assert.equal((await state()).time, 0);
  await page.locator('#blueChoices [data-setting="0"]').click();
  assert.equal(
    await page
      .locator('#blueChoices [data-setting="0"]')
      .evaluate((el) => el === document.activeElement),
    true,
    "Changing a ramp keeps keyboard focus on its selected control",
  );
  await page.locator("[data-predict=together]").click();
  await page.locator("#roll").click();
  await page.clock.runFor(200);
  await page.locator('#orangeChoices [data-setting="1"]').click();
  await page.clock.fastForward(6000);
  assert.equal((await state()).phase, "ready");
  assert.equal((await state()).time, 0, "Changing a ramp cancels stale motion");
  assert.equal((await state()).prediction, null);
  assert.equal(await page.locator("#trialCount").textContent(), "1");
  await page.locator('#orangeChoices [data-setting="0"]').click();
  await page.locator("[data-predict=together]").click();
  await page.locator("#roll").click();
  await page.clock.fastForward(6000);
  assert.equal((await state()).experiment.winner, "together");
  assert.match(await page.locator("#resultTitle").textContent(), /together/);
  await page.locator("[data-mode=surface]").click();
  assert.deepEqual((await state()).choices, ["wood", "felt"]);
  await page.locator("[data-predict=blue]").click();
  await page.locator("#roll").click();
  await page.clock.fastForward(6000);
  assert.match(await page.locator("#resultText").textContent(), /felt/);
  await page.screenshot({
    path: path.join(artifacts, "surface.png"),
    fullPage: true,
  });
  await page.locator("#newSetup").click();
  assert.deepEqual((await state()).choices, ["felt", "wood"]);
  await page.locator("[data-predict=orange]").click();
  await page.locator("#roll").click();
  await page.clock.fastForward(6000);
  assert.equal((await state()).experiment.winner, "orange");
  console.log(
    "PASS: real lit 3D surfaces and balls; idle rendering; keyboard prediction; rolling/pause/resume; height/surface trials, color swaps, ties and quiet observations.",
  );
  await page.locator(".grown-ups > summary").click();
  await page.locator("#stepMode").check();
  await page.locator("#voice").selectOption("ramps-bright");
  await page.locator("#slowVoice").check();
  await page.locator(".grown-ups > summary").click();
  await page.locator("#reset").click();
  await page.locator("[data-predict=orange]").click();
  await page.locator("#roll").click();
  assert.equal((await state()).time, 0.35);
  await page.clock.fastForward(10000);
  assert.equal(
    (await state()).time,
    0.35,
    "Step mode never advances automatically",
  );
  await page.locator("#roll").click();
  assert.equal((await state()).time, 0.7);
  await page.locator("#hear").click();
  await playing();
  assert.equal(await page.evaluate(() => __media.playbackRate), 0.8);
  assert.equal(await page.evaluate(() => WordRocketVoice.source), "Bright");
  await page.evaluate(() => (window.__stale = __media.onended));
  await page.locator("#hear").click();
  await quiet();
  await page.locator("#hear").click();
  await playing();
  await page.evaluate(() => __stale());
  assert.equal(await page.evaluate(() => WordRocketVoice.active), true);
  await page.reload();
  await page.waitForFunction(() => window.RollingLab);
  assert.equal((await state()).step, true);
  assert.equal(await page.locator("#voice").inputValue(), "ramps-bright");
  assert.equal(await page.locator("#slowVoice").isChecked(), true);
  assert.equal(await page.evaluate(() => __plays), 0);
  await page.locator("#hear").click();
  await playing();
  await page.locator("[data-mode=surface]").click();
  await quiet();
  await page.locator("#hear").click();
  await playing();
  await page.locator("#orangeChoices [data-setting=wood]").click();
  await quiet();
  console.log(
    "PASS: manual motion, saved preferences, real Bright audio without speech APIs, Stop/stale callbacks and setup cancellation.",
  );
  await page.locator(".grown-ups > summary").click();
  await page.locator("#voice").selectOption("ramps-warm");
  await page.locator(".grown-ups > summary").click();
  await page.locator("#hear").click();
  await playing();
  assert.equal(await page.evaluate(() => WordRocketVoice.source), "Warm");
  await page.locator("#hear").click();
  await quiet();
  await page.route("**/audio/ramps/**/*.mp3", (route) =>
    route.fulfill({ status: 404, body: "" }),
  );
  await page.locator("#hear").click();
  await page.locator("#audioNotice").waitFor({ state: "visible" });
  await quiet();
  await page.unroute("**/audio/ramps/**/*.mp3");
  await page.locator("#hear").click();
  await playing();
  assert.equal(await page.locator("#audioNotice").isVisible(), false);
  await page.locator("#hear").click();
  const extension = await page.evaluate(() =>
    RollingLab.scene.renderer.getContext().getExtension("WEBGL_lose_context")
      ? true
      : false,
  );
  assert.equal(extension, true);
  await page.evaluate(() => {
    window.__extension = RollingLab.scene.renderer
      .getContext()
      .getExtension("WEBGL_lose_context");
    __extension.loseContext();
  });
  await page.waitForFunction(() => RollingLab.state.graphics === "unavailable");
  assert.equal(await page.locator("#picture").isVisible(), true);
  assert.equal(
    await page.locator("#scene").isVisible(),
    false,
    "A failed canvas stays hidden behind the working picture view",
  );
  await page.locator("[data-predict=together]").click();
  await page.locator("#roll").click();
  const inPicture = await state();
  await page.screenshot({
    path: path.join(artifacts, "picture.png"),
    fullPage: true,
  });
  await page.evaluate(() => __extension.restoreContext());
  await page.waitForFunction(() => RollingLab.state.graphics === "ready");
  assert.equal((await state()).prediction, inPicture.prediction);
  assert.equal((await state()).time, inPicture.time);
  await page.locator("#reset").click();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [844, 390],
    [1280, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.locator("#reset").scrollIntoViewIfNeeded();
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      "No horizontal overflow",
    );
    for (const selector of [
      ".way-home",
      "#hear",
      "#turnView",
      "[data-mode=height]",
      "[data-mode=surface]",
      "[data-predict=blue]",
      "[data-predict=orange]",
      "[data-predict=together]",
      "#roll",
      "#reset",
      "#newSetup",
      "#blueChoices button",
      "#orangeChoices button",
    ])
      for (const button of await page.locator(selector).all()) {
        const box = await button.boundingBox();
        assert.ok(
          box.width >= 44 && box.height >= 44,
          selector + ": 44px targets",
        );
      }
    await page.locator("[data-mode=height]").click();
    await page.screenshot({
      path: path.join(artifacts, width + "x" + height + ".png"),
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#turnView").click();
  await page.screenshot({ path: path.join(artifacts, "above.png") });
  console.log(
    "PASS: both real voices, failed audio/retry, WebGL loss/recovery without lost progress, responsive portrait/landscape/desktop and 44px controls.",
  );
  await open("?bad-storage");
  assert.equal((await state()).step, false);
  assert.equal(await page.locator("#trialCount").textContent(), "0");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() => RollingLab.state.step);
  assert.equal((await state()).step, true);
  await page.locator("[data-predict=blue]").click();
  await page.locator("#roll").click();
  const manual = await state();
  await page.clock.fastForward(5000);
  assert.equal((await state()).time, manual.time);
  threeMissing = true;
  sceneMissing = true;
  await open("?no-storage");
  assert.equal((await state()).graphics, "unavailable");
  assert.equal(await page.locator("#hear").isDisabled(), false);
  await page.locator("[data-predict=blue]").click();
  await page.locator("#roll").click();
  while ((await state()).phase !== "done") await page.locator("#roll").click();
  assert.equal(await page.locator("#trialCount").textContent(), "1");
  assert.match(await page.locator("#saveNote").textContent(), /visit/);
  threeMissing = false;
  sceneMissing = false;
  await page.locator("#retryGraphics").click();
  await page.waitForFunction(() => RollingLab.state.graphics === "ready");
  assert.equal((await state()).phase, "done");
  assert.equal((await state()).observed, true);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: corrupt or blocked storage, reduced-motion defaults, missing renderer/scripts, complete interactive picture view and manual recovery retain the current experiment.",
  );
  const catalog = JSON.parse(
      execFileSync(
        "python3",
        ["scripts/build-ramps-voices.py", "--catalog-only"],
        { cwd: root },
      ),
    ),
    metadata = JSON.parse(
      fs.readFileSync(path.join(root, "audio/ramps/manifest.json")),
    );
  assert.deepEqual(
    Object.keys(metadata.clips).sort(),
    Object.keys(catalog.catalog).sort(),
  );
  await page.evaluate(() => (window.__decoder = new AudioContext()));
  let decoded = 0;
  for (const [key, entries] of Object.entries(metadata.clips))
    for (const [pack, entry] of Object.entries(entries)) {
      const relative =
          "audio/ramps/" + pack + "/" + catalog.manifest.clips[key] + ".mp3",
        bytes = fs.readFileSync(path.join(root, relative));
      assert.equal(
        crypto.createHash("sha256").update(bytes).digest("hex"),
        entry.sha256,
      );
      const audio = await page.evaluate(
        async (url) => {
          const response = await fetch(url),
            buffer = await __decoder.decodeAudioData(
              await response.arrayBuffer(),
            );
          let peak = 0,
            sum = 0;
          for (const sample of buffer.getChannelData(0)) {
            peak = Math.max(peak, Math.abs(sample));
            sum += sample * sample;
          }
          return {
            seconds: buffer.duration,
            peak,
            rms: Math.sqrt(sum / buffer.length),
          };
        },
        origin + "/" + relative,
      );
      assert.ok(
        Math.abs(audio.seconds - entry.seconds) < 0.2 &&
          audio.peak > 0.08 &&
          audio.peak < 0.98 &&
          audio.rms > 0.015,
        relative + ": audible, complete, unclipped",
      );
      decoded++;
    }
  await page.evaluate(() => __decoder.close());
  console.log(
    "PASS: all " +
      decoded +
      " recordings cover the real lesson text and pass SHA-256, decoded duration, signal and clipping checks.",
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
