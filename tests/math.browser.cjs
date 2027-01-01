/* Exercise real rendered objects, toddler input, speech ownership and fallback recovery. */
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  http = require("node:http");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, ".."),
  artifacts = process.env.MATH_ARTIFACTS || "/tmp/aury-math-qa";
fs.mkdirSync(artifacts, { recursive: true });
const server = http.createServer((request, response) => {
  const file = path.join(
    root,
    decodeURIComponent(request.url.split("?")[0] || "/"),
  );
  if (!file.startsWith(root + path.sep)) return response.writeHead(403).end();
  fs.readFile(file, (error, bytes) => {
    if (error) return response.writeHead(404).end();
    response.setHeader(
      "Content-Type",
      { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[
        path.extname(file)
      ] || "application/octet-stream",
    );
    response.end(bytes);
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
    reducedMotion: "reduce",
    hasTouch: true,
  });
  await context.addInitScript(() => {
    if (!localStorage.getItem("math-legacy-test-seeded")) {
      localStorage.setItem(
        "aury-math-settings",
        JSON.stringify({ version: 2, limit: 5 }),
      );
      localStorage.setItem("math-legacy-test-seeded", "yes");
    }
    window.__fixed = 0.999;
    Math.random = () => __fixed;
    window.__renders = 0;
    window.__spoken = [];
    window.__cancels = 0;
    const query = new URLSearchParams(location.search);
    if (query.has("no-storage"))
      Storage.prototype.getItem = Storage.prototype.setItem = () => {
        throw new Error("Storage blocked");
      };
    if (query.has("broken-json")) {
      localStorage.setItem("aury-math", "{bad");
      localStorage.setItem("aury-math-settings", "{bad");
    }
    if (query.has("bad-storage")) {
      localStorage.setItem("kid-stars", "-200");
      localStorage.setItem("aury-math", "[]");
      localStorage.setItem("aury-math-settings", "null");
      localStorage.setItem("aury-mathbest", '"bad"');
    }
    if (query.has("no-audio")) {
      Object.defineProperty(window, "speechSynthesis", { value: undefined });
      Object.defineProperty(window, "SpeechSynthesisUtterance", {
        value: undefined,
      });
    } else {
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
            {
              name: "Test English",
              lang: "en-US",
              voiceURI: "test",
              localService: true,
            },
          ],
          cancel() {
            __cancels++;
          },
          speak(utterance) {
            __spoken.push(utterance);
          },
        },
      });
    }
    if (location.search.includes("late-voices")) {
      const synth = speechSynthesis;
      synth.getVoices = () => [];
      window.__loadVoices = () => {
        synth.getVoices = () => [
          {
            name: "Late English",
            lang: "en-US",
            voiceURI: "late",
            localService: true,
          },
        ];
        WordRocketVoice.refresh();
      };
    }
  });
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  let blockThree = false,
    blockScene = false,
    blockAudio = false;
  await page.route("**/vendor/three-r128.min.js", async (route) => {
    if (blockThree) return route.abort();
    const response = await route.fetch();
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        `\n(function(){const Original=THREE.WebGLRenderer;THREE.WebGLRenderer=function(options){if(location.search.includes('no-webgl'))throw new Error('Graphics unavailable');const renderer=new Original(options),render=renderer.render.bind(renderer);window.__renderer=renderer;renderer.render=(scene,camera)=>{window.__world=scene;window.__camera=camera;window.__renders++;return render(scene,camera);};return renderer;};})();`,
    });
  });
  await page.route("**/math-scene.js", (route) =>
    blockScene ? route.abort() : route.continue(),
  );
  await page.route("**/words-voice.js", (route) =>
    blockAudio ? route.abort() : route.continue(),
  );
  await page.route("**/data/math-voice-manifest.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" }),
  );
  async function open(query = "") {
    await page.goto(origin + "/math.html" + query);
    await page.waitForFunction(
      () => window.MathMeadow && document.body.dataset.graphics !== "loading",
    );
    if ((await state()).limit > 10) {
      await page.locator("#grownups summary").click();
      await page.locator("#range").selectOption("5");
      await page.locator("#grownups summary").click();
      await mode("count");
    }
  }
  async function state() {
    return page.evaluate(() => MathMeadow.state);
  }
  async function mode(value) {
    await page.locator(`[data-mode="${value}"]`).click();
  }
  async function answer() {
    const s = await state();
    await page
      .locator(`#answers button[data-value="${s.round.answer}"]`)
      .click({ force: s.completed });
  }
  async function countAll() {
    for (const button of await page.locator(".object:not(.removed)").all())
      await button.click();
  }
  async function targetLayout() {
    return page.evaluate(() => {
      const stage = document.getElementById("stage").getBoundingClientRect();
      const buttons = [...document.querySelectorAll(".object:not(.removed)")]
        .filter((b) => !b.disabled)
        .map((b) => ({
          label: b.getAttribute("aria-label"),
          rect: b.getBoundingClientRect(),
        }));
      const violations = [];
      for (let i = 0; i < buttons.length; i++) {
        const { rect: r, label } = buttons[i];
        if (
          r.width < 43.9 ||
          r.height < 43.9 ||
          r.left < stage.left - 1 ||
          r.right > stage.right + 1 ||
          r.top < stage.top - 1 ||
          r.bottom > stage.bottom + 1
        )
          violations.push({
            label,
            reason: "size/bounds",
            rect: { x: r.x, y: r.y, w: r.width, h: r.height },
          });
        for (let j = 0; j < i; j++) {
          const s = buttons[j].rect;
          if (
            Math.min(r.right, s.right) - Math.max(r.left, s.left) > 1 &&
            Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 1
          )
            violations.push({
              label,
              other: buttons[j].label,
              reason: "overlap",
            });
        }
      }
      return violations;
    });
  }
  await open("?late-voices");
  assert.equal(await page.locator("#hear").isDisabled(), true);
  await page.evaluate(() => __loadVoices());
  assert.equal(
    await page.locator("#hear").isDisabled(),
    false,
    "late native voices enable Math's Hear when its pack cannot load",
  );
  await page.locator("#hear").click();
  assert.ok(await page.evaluate(() => WordRocketVoice.active));
  await page.locator("#hear").click();
  console.log(
    "PASS: late device voice loading recovers spoken help even without its recording manifest",
  );
  await open();
  assert.equal((await state()).mode, "count");
  assert.equal((await state()).round.answer, 5);
  assert.equal((await state()).limit, 5);
  assert.equal(await page.locator("[data-mode]").count(), 7);
  assert.equal((await state()).graphics, "ready");
  assert.equal(await page.locator("#scene canvas").count(), 1);
  assert.equal(await page.evaluate(() => __spoken.length), 0);
  assert.equal(await page.locator("#answers button:disabled").count(), 3);
  assert.deepEqual(await targetLayout(), []);
  const visual = await page.evaluate(() => {
    const r = __renderer,
      rendered = r.info.render.triangles,
      old = r.getRenderTarget(),
      target = new THREE.WebGLRenderTarget(96, 96),
      pixels = new Uint8Array(96 * 96 * 4);
    r.setRenderTarget(target);
    r.render(__world, __camera);
    r.readRenderTargetPixels(target, 0, 0, 96, 96, pixels);
    r.setRenderTarget(old);
    target.dispose();
    const colors = new Set();
    for (let i = 0; i < pixels.length; i += 4)
      colors.add(`${pixels[i]},${pixels[i + 1]},${pixels[i + 2]}`);
    let robot = false;
    __world.traverse((o) => {
      if (
        o.geometry?.type === "TorusGeometry" &&
        o.parent?.isGroup &&
        Number.isFinite(o.matrixWorld.elements[0])
      )
        robot = true;
    });
    return { rendered, colors: colors.size, robot };
  });
  assert.ok(
    visual.rendered > 10000 && visual.rendered < 100000,
    JSON.stringify(visual),
  );
  assert.ok(visual.colors > 500, JSON.stringify(visual));
  assert.ok(visual.robot);
  await page.screenshot({
    path: path.join(artifacts, "count-phone.png"),
    fullPage: true,
  });
  console.log(
    "PASS: counting-first layout, local real 3D orchard, robot, and quiet arrival",
  );
  const first = page.locator(".object").first();
  await first.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  assert.equal((await state()).round.items.filter((i) => i.counted).length, 1);
  assert.equal((await state()).stars, 0);
  await countAll();
  assert.equal(await page.locator("#answers button:disabled").count(), 0);
  const wrong = (await state()).round.choices.find((n) => n !== 5);
  await page.locator(`#answers button[data-value="${wrong}"]`).click();
  await page.locator(`#answers button[data-value="${wrong}"]`).click();
  assert.equal((await state()).stars, 0);
  assert.equal(await page.locator("#answers .hint").count(), 1);
  await answer();
  assert.equal((await state()).stars, 1);
  assert.equal((await state()).rounds, 1);
  await answer();
  assert.equal((await state()).stars, 1);
  await page.screenshot({
    path: path.join(artifacts, "count-complete-phone.png"),
    fullPage: true,
  });
  const won = await state(),
    renders = await page.evaluate(() => __renders);
  await page.waitForTimeout(4900);
  assert.equal((await state()).round.key, won.round.key);
  assert.ok((await state()).completed);
  assert.equal(await page.evaluate(() => __renders), renders);
  assert.equal(await page.evaluate(() => __spoken.length), 0);
  await page.locator("#again").click();
  await countAll();
  await answer();
  assert.equal((await state()).stars, 1);
  assert.equal((await state()).rounds, 1);
  await page.evaluate(() => (__fixed = 0.1));
  await page.locator("#next").click();
  assert.notEqual((await state()).round.key, won.round.key);
  assert.equal((await state()).completed, false);
  console.log(
    "PASS: one object, one count; gentle retry; explicit next; replay and reward protection",
  );
  await page.locator("#hear").click();
  assert.equal(await page.evaluate(() => __spoken.length), 1);
  assert.equal(await page.locator("#hearLabel").textContent(), "Stop");
  await page.locator("#hear").click();
  assert.equal(await page.evaluate(() => WordRocketVoice.active), false);
  await page.locator("#hear").click();
  const cancels = await page.evaluate(() => __cancels);
  await mode("find");
  assert.ok(await page.evaluate((n) => __cancels > n, cancels));
  assert.equal(await page.evaluate(() => WordRocketVoice.active), false);
  await page.locator("#hear").click();
  await page.evaluate(() => __spoken[1].onend());
  assert.equal(await page.evaluate(() => WordRocketVoice.active), true);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  assert.equal(await page.evaluate(() => WordRocketVoice.active), false);
  console.log(
    "PASS: manual speech, Stop, canceled round/blur audio, and stale callback isolation",
  );
  await page.evaluate(() => (__fixed = 0.999));
  await mode("add");
  const add = await state();
  assert.equal(add.round.a + add.round.b, add.round.answer);
  await countAll();
  await answer();
  assert.ok((await state()).completed);
  await mode("sub");
  const sub = await state();
  assert.equal(sub.round.answer, 0);
  await page.locator(".object:not(.removed)").first().focus();
  for (let i = 0; i < sub.round.b; i++) await page.keyboard.press("Enter");
  assert.equal(await page.locator("#answers button:focus").count(), 1);
  assert.equal(await page.locator(".removed").count(), sub.round.b);
  assert.equal(
    await page.locator("#feedback").textContent(),
    "No apples left. Zero means none.",
  );
  await answer();
  assert.equal((await state()).completed, true);
  await mode("more");
  const more = await state();
  assert.notEqual(more.round.a, more.round.b);
  await countAll();
  const groups = (await state()).round.items;
  assert.deepEqual(
    groups.filter((i) => i.group === 0).map((i) => i.ordinal),
    [1, 2, 3, 4, 5],
  );
  assert.deepEqual(
    groups.filter((i) => i.group === 1).map((i) => i.ordinal),
    [1, 2, 3, 4],
  );
  await answer();
  assert.equal((await state()).completed, true);
  await mode("seq");
  const seq = await state();
  assert.equal(seq.round.sequence[seq.round.gap], seq.round.answer);
  await page
    .locator(`#answers button[data-value="${seq.round.answer}"]`)
    .focus();
  await page.keyboard.press("Space");
  assert.equal((await state()).completed, true);
  await mode("find");
  await page.screenshot({
    path: path.join(artifacts, "find-phone.png"),
    fullPage: true,
  });
  const find = await state();
  const coordinate = await page.evaluate((value) => {
    let target;
    __world.traverse((o) => {
      if (o.userData.id === "answer:" + value) target = o;
    });
    const v = target.getWorldPosition(new THREE.Vector3()).project(__camera),
      r = document.querySelector("#scene canvas").getBoundingClientRect();
    return {
      x: r.left + ((v.x + 1) * r.width) / 2,
      y: r.top + ((1 - v.y) * r.height) / 2,
    };
  }, find.round.answer);
  await page
    .locator("#answers button")
    .evaluateAll((buttons) =>
      buttons.forEach((button) => (button.style.pointerEvents = "none")),
    );
  await page.mouse.click(coordinate.x, coordinate.y);
  await page
    .locator("#answers button")
    .evaluateAll((buttons) =>
      buttons.forEach((button) => (button.style.pointerEvents = "")),
    );
  assert.equal((await state()).completed, true);
  assert.equal(await page.evaluate(() => __spoken.length), 3);
  console.log(
    "PASS: all six games, subtraction through zero, keyboard answers, and true 3D raycast choice",
  );
  await page.locator("#grownups summary").click();
  await page.locator("#range").selectOption("10");
  assert.equal((await state()).limit, 10);
  await page.locator("#grownups summary").click();
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 568, height: 320 },
    { width: 768, height: 1024 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    for (const activity of ["count", "more", "add", "sub", "find", "seq"]) {
      await mode(activity);
      assert.deepEqual(
        await targetLayout(),
        [],
        `${JSON.stringify(viewport)} ${activity}`,
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
      const controls = await page
        .locator("[data-mode],#next,#hear,#answers button")
        .evaluateAll((bs) =>
          bs
            .map((b) => ({
              name: b.textContent,
              w: b.getBoundingClientRect().width,
              h: b.getBoundingClientRect().height,
            }))
            .filter((b) => b.w < 43.9 || b.h < 43.9),
        );
      assert.deepEqual(controls, [], `${JSON.stringify(viewport)} ${activity}`);
    }
    await mode("more");
    await page.screenshot({
      path: path.join(artifacts, `more-${viewport.width}.png`),
      fullPage: true,
    });
  }
  console.log(
    "PASS: 30 layouts including 320px, landscape, tablet and desktop; 1–10 targets do not overlap",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await mode("count");
  const beforeLoss = await state();
  await page.locator("#hear").click();
  await page.evaluate(() => {
    window.__contextLoss = __renderer
      .getContext()
      .getExtension("WEBGL_lose_context");
    __contextLoss.loseContext();
  });
  await page.waitForFunction(
    () => document.body.dataset.graphics === "fallback",
  );
  assert.equal(await page.evaluate(() => WordRocketVoice.active), false);
  assert.deepEqual(await targetLayout(), []);
  await countAll();
  await answer();
  assert.equal((await state()).completed, true);
  await mode("sub");
  const latest = await state();
  await page.evaluate(() => __contextLoss.restoreContext());
  await page.waitForFunction(() => document.body.dataset.graphics === "ready");
  assert.equal((await state()).mode, "sub");
  assert.equal((await state()).round.key, latest.round.key);
  assert.equal(await page.locator("#scene canvas").count(), 1);
  assert.deepEqual(await targetLayout(), []);
  console.log(
    "PASS: graphics loss stays playable, restores the latest round, and cancels voice",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator("#wave").click();
  const moving = await page.evaluate(() => __renders);
  await page.waitForTimeout(250);
  assert.ok(await page.evaluate((n) => __renders > n, moving));
  await page.waitForTimeout(1000);
  const resting = await page.evaluate(() => __renders);
  await page.waitForTimeout(350);
  assert.equal(await page.evaluate(() => __renders), resting);
  await page.locator("#wave").click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() =>
    document.body.classList.contains("no-motion"),
  );
  const reducedRenders = await page.evaluate(() => __renders);
  await page.waitForTimeout(350);
  assert.equal(await page.evaluate(() => __renders), reducedRenders);
  const memoryBefore = await page.evaluate(() => ({
    ...__renderer.info.memory,
  }));
  for (let i = 0; i < 12; i++) await mode(i % 2 ? "count" : "find");
  const memoryAfter = await page.evaluate(() => ({
    ...__renderer.info.memory,
  }));
  assert.ok(memoryAfter.geometries <= memoryBefore.geometries + 3);
  assert.ok(memoryAfter.textures <= memoryBefore.textures + 3);
  console.log(
    "PASS: bounded animation, reduced-motion interruption, idle rest and disposed round geometry",
  );
  await page.evaluate(() => {
    localStorage.setItem("kid-stars", "100");
    localStorage.setItem("aury-math", '{"legacy":true}');
    window.dispatchEvent(new StorageEvent("storage", { key: "kid-stars" }));
  });
  await page.evaluate(() => (__fixed = 0.2));
  await mode("count");
  await page.locator("#next").click();
  await countAll();
  await answer();
  assert.equal((await state()).stars, 101);
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("aury-math")).legacy,
    ),
    true,
  );
  await page.reload();
  await page.waitForFunction(() => window.MathMeadow);
  assert.equal((await state()).stars, 101);
  assert.equal((await state()).limit, 10);
  console.log(
    "PASS: saved range, existing progress and shared stars survive reload and another app update",
  );
  for (const query of [
    "?no-storage",
    "?bad-storage",
    "?broken-json",
    "?no-audio",
    "?no-webgl",
  ]) {
    await open(query);
    await countAll();
    await answer();
    assert.ok((await state()).completed, query);
    if (query.includes("storage")) assert.ok((await state()).stars >= 1);
    if (query === "?no-audio")
      assert.equal(await page.locator("#hear").isDisabled(), true);
    if (query === "?no-webgl")
      assert.equal((await state()).graphics, "fallback");
  }
  blockThree = true;
  await open();
  assert.equal((await state()).graphics, "fallback");
  await countAll();
  await answer();
  assert.ok((await state()).completed);
  blockThree = false;
  await page.locator("#retryGraphics").click();
  await page.waitForFunction(
    () => window.MathMeadow?.state.graphics === "ready",
  );
  blockScene = true;
  await open();
  assert.equal((await state()).graphics, "fallback");
  await countAll();
  await answer();
  blockScene = false;
  blockAudio = true;
  await open();
  assert.equal(await page.locator("#hear").isDisabled(), true);
  await countAll();
  await answer();
  blockAudio = false;
  await open("?no-webgl");
  await page.locator("#grownups summary").click();
  await page.locator("#range").selectOption("10");
  await page.locator("#grownups summary").click();
  await mode("more");
  assert.deepEqual(await targetLayout(), []);
  await countAll();
  await answer();
  assert.ok((await state()).completed);
  await page.screenshot({
    path: path.join(artifacts, "fallback-phone.png"),
    fullPage: true,
  });
  console.log(
    "PASS: blocked/corrupt storage, unavailable speech, missing scene/library, WebGL fallback and large-group fallback",
  );
  await open();
  const puzzleCount = await page.evaluate(
    () =>
      Object.values(
        JSON.parse(localStorage.getItem("aury-math") || "{}"),
      ).filter((v) => v === true).length,
  );
  await page.locator(".way-home").click();
  await page.waitForFunction(() => window.HomeHub);
  assert.equal(
    await page.locator("#hubMath").textContent(),
    `${puzzleCount} ${puzzleCount === 1 ? "puzzle" : "puzzles"} solved`,
  );
  assert.equal(
    await page.locator("#hubMathLink").getAttribute("href"),
    "numbers.html",
  );
  await page.goto(origin + "/math.html"); // Home now opens the new Math game.
  await page.waitForFunction(() => window.MathMeadow);
  assert.equal((await state()).mode, "count");
  await page.evaluate(() => sessionStorage.setItem("learn-grownup", "1")); // Past the lock.
  await page.goto(origin + "/report.html");
  assert.equal(
    await page.locator("#stMath + .lbl").textContent(),
    "Number puzzles",
  );
  assert.ok(
    (await page.locator("#stMath").textContent()).startsWith(
      String(puzzleCount),
    ),
  );
  console.log(
    "PASS: Home returns to counting, saved puzzle progress, and parent report compatibility",
  );
  assert.deepEqual(errors, []);
  await context.close();
  await browser.close();
  browser = null;
  await new Promise((resolve) => server.close(resolve));
  console.log("Math Meadow: all checks passed.");
})().catch(async (error) => {
  console.error(error);
  if (browser) await browser.close().catch(() => {});
  server.close();
  process.exitCode = 1;
});
