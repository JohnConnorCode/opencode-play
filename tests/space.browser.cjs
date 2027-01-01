/* Run with PLAYWRIGHT_MODULE pointing to an installed Playwright package. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, "..");
const server = http.createServer((request, response) => {
  const f = path.join(root, decodeURIComponent(request.url.split("?")[0]));
  if (!f.startsWith(root + path.sep)) {
    response.writeHead(403).end();
    return;
  }
  fs.readFile(f, (error, data) => {
    if (error) {
      response.writeHead(404).end();
      return;
    }
    response.setHeader(
      "Content-Type",
      {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".png": "image/png",
        ".jpg": "image/jpeg",
      }[path.extname(f)] || "application/octet-stream",
    );
    response.end(data);
  });
});
function speechStub() {
  window.__speech = { spoken: [], current: null };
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
      getVoices() {
        return [{ name: "English", lang: "en-US" }];
      },
      cancel() {
        window.__speech.current = null;
      },
      speak(u) {
        window.__speech.spoken.push(u);
        window.__speech.current = u;
      },
    },
  });
}
let browser;
(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const origin = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({
    headless: true,
    args: ["--single-process", "--no-zygote", "--disable-gpu"],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  await context.addInitScript(speechStub);
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && /THREE|WebGLProgram/.test(m.text()))
      errors.push(m.text());
  });
  // The 3D view, guide facts, and maps must all survive unavailable remote services.
  await page.route(/^https:\/\//, (route) => route.abort());
  async function load(name) {
    await page.goto(origin + "/" + name + ".html");
    await page.waitForFunction(
      () =>
        window.SPACE &&
        document.getElementById("loader").classList.contains("done"),
    );
    assert.equal(await page.locator("#err").textContent(), "");
    await page.waitForTimeout(300);
  }
  async function choose(id) {
    await page.locator("#dock-explore").click();
    await page.locator('[data-world="' + id + '"]').click();
  }
  async function state() {
    return page.evaluate(() => SPACE.state());
  }
  async function speech() {
    return page.evaluate(() => ({
      count: __speech.spoken.length,
      active: !!__speech.current,
    }));
  }
  async function noOverflow() {
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
  }
  async function reachable(selector) {
    const rect = await page.locator(selector).boundingBox();
    const size = page.viewportSize();
    assert.ok(
      rect &&
        rect.x >= 0 &&
        rect.y >= 0 &&
        rect.x + rect.width <= size.width + 1 &&
        rect.y + rect.height <= size.height + 1,
      selector + " must fit the viewport",
    );
    const hit = await page.locator(selector).evaluate((el) => {
      const r = el.getBoundingClientRect();
      return [
        [r.left + 2, r.top + r.height / 2],
        [r.right - 2, r.top + r.height / 2],
        [r.left + r.width / 2, r.top + 2],
        [r.left + r.width / 2, r.bottom - 2],
      ].every(([x, y]) => el.contains(document.elementFromPoint(x, y)));
    });
    assert.equal(hit, true, selector + " must not be covered");
  }
  await load("solar");
  assert.equal((await speech()).count, 0);
  await page.evaluate(() => localStorage.setItem("kid-stars", "17"));
  await page.reload();
  await page.waitForFunction(() => window.SPACE);
  assert.equal(await page.locator("#chipStars").textContent(), "17");
  await choose("Saturn");
  assert.equal((await state()).focus, "Saturn");
  assert.match(await page.locator("#infocard").textContent(), /pieces of ice/);
  await reachable("[data-listen]");
  await page.locator("[data-listen]").click();
  assert.equal((await speech()).active, true);
  await page.locator("[data-listen]").click();
  assert.equal((await speech()).active, false);
  await page.locator("[data-listen]").click();
  const old = await page.evaluate(() => {
    window.__oldVoice = __speech.spoken.at(-1);
    return __speech.spoken.length;
  });
  await page.locator("#b-next").click();
  assert.equal((await speech()).active, false);
  assert.equal((await speech()).count, old);
  await page.evaluate(() => __oldVoice.onend());
  assert.match(await page.locator("[data-listen]").textContent(), /Hear/);
  await page.locator("#dock-play").click();
  assert.equal((await state()).activity, "find");
  for (let round = 0; round < 3; round++) {
    const name = (await page.locator("#quiztext").textContent()).match(
      /Find ([A-Za-z]+)/,
    )[1];
    if (round === 0) {
      const wrong = name === "Mars" ? "Earth" : "Mars";
      await choose(wrong);
      assert.equal(await page.locator("#chipStars").textContent(), "17");
    }
    await choose(name);
    assert.equal(
      await page.locator("#chipStars").textContent(),
      String(18 + round),
    );
    // Tapping the same answer again during success cannot farm stars.
    await choose(name);
    assert.equal(
      await page.locator("#chipStars").textContent(),
      String(18 + round),
    );
    await page.locator("#b-quiznext").click();
  }
  assert.equal((await state()).activity, null);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("kid-stars")),
    "20",
  );
  assert.equal((await speech()).active, false);
  await page.locator("#dock-tour").click();
  assert.equal((await state()).activity, "tour");
  await reachable("#activity-pause");
  await page.locator("#activity-pause").click();
  assert.equal((await state()).paused, true);
  await page.locator("#activity-pause").click();
  assert.equal((await state()).paused, false);
  await page.locator("#activity-stop").click();
  assert.equal((await state()).activity, null);
  await page.waitForTimeout(700);
  assert.equal((await state()).activity, null);
  await page.locator("#scene-home").click();
  await page.waitForTimeout(900);
  const beforePan = (await state()).target;
  await page.mouse.move(75, 250);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(105, 260, { steps: 8 });
  await page.mouse.up({ button: "right" });
  const afterPan = (await state()).target;
  assert.ok(
    Math.hypot(...afterPan.map((n, i) => n - beforePan[i])) < 8,
    "A short pan must not jump dozens of world units",
  );
  await page.locator("#panelToggle").click();
  assert.equal(await page.locator("#panel").evaluate((d) => d.open), true);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#panel").evaluate((d) => d.open), false);
  await page.locator("#panelToggle").click();
  await page.locator("#b-help").click();
  assert.equal(await page.locator("#onboard").evaluate((d) => d.open), true);
  await page.locator("#b-gotit").click();
  console.log(
    "PASS solar: quiet startup, guides, canceled speech, three-question missions, scoring, tours, panning, dialogs",
  );
  await load("earth");
  assert.equal((await speech()).count, 0);
  assert.ok((await state()).zoom > 6, "Phone overview must fit the globe");
  await choose("AF");
  assert.equal((await state()).focus, "Africa");
  assert.equal(await page.locator("#chipStars").textContent(), "21");
  await choose("AF");
  assert.equal(await page.locator("#chipStars").textContent(), "21");
  await page.locator(".entity-more summary").click();
  assert.match(
    await page.locator("#infocard").textContent(),
    /equator crosses Africa/,
  );
  assert.equal(await page.locator(".entity-placeholder canvas").count(), 1);
  assert.match(
    await page.locator(".entity-caption").textContent(),
    /Location map/,
  );
  await page.locator("[data-listen]").click();
  assert.equal((await speech()).active, true);
  await page.locator("[data-entity-close]").click();
  assert.equal((await speech()).active, false);
  // Jump between opposite sides: every camera position must stay outside the Earth.
  await choose("SA");
  await page.waitForFunction(() => !SPACE.state().flying);
  await choose("AS");
  const distances = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let d = [],
          start = performance.now();
        function sample() {
          d.push(SPACE.state().zoom);
          if (performance.now() - start > 1600) resolve(d);
          else requestAnimationFrame(sample);
        }
        sample();
      }),
  );
  assert.ok(
    Math.min(...distances) > 1.001,
    "Camera flight must arc outside the globe",
  );
  await page.locator("#scene-home").click();
  await page.waitForFunction(() => !SPACE.state().flying);
  const zoomBefore = (await state()).zoom;
  const cdp = await context.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [
      { x: 150, y: 430, id: 0 },
      { x: 230, y: 430, id: 1 },
    ],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [
      { x: 120, y: 430, id: 0 },
      { x: 260, y: 430, id: 1 },
    ],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  assert.ok((await state()).zoom < zoomBefore, "Pinch apart must zoom in");
  assert.equal((await state()).focus, null, "Pinching cannot count as a tap");
  await page.locator("#dock-play").click();
  assert.equal((await state()).night, true);
  await page.locator("#dock-play").click();
  assert.equal((await state()).night, false);
  await page.locator("#dock-tour").click();
  assert.equal((await state()).activity, "tour");
  await page.locator("#activity-stop").click();
  assert.equal((await state()).activity, null);
  await page.locator("#scene-pause").click();
  assert.equal((await state()).paused, true);
  await page.locator("#scene-pause").click();
  assert.equal((await state()).paused, false);
  await page.locator("#panelToggle").click();
  await page.locator("#b-rotate").click();
  assert.equal(
    await page.locator("#b-rotate").getAttribute("aria-pressed"),
    "true",
  );
  await page.keyboard.press("Escape");
  console.log(
    "PASS earth: offline maps, continent progress, outside-globe flights, real pinch, lighting, pause, layers",
  );
  await page.route("https://en.wikipedia.org/w/api.php**", async (route) => {
    const title = new URL(route.request().url()).searchParams.get("titles");
    if (title === "North America")
      await new Promise((r) => setTimeout(r, 1200));
    await route.fulfill({
      json: {
        query: {
          pages: {
            1: {
              title,
              extract: "Fetched guide: " + title,
              fullurl:
                "https://en.wikipedia.org/wiki/" + encodeURIComponent(title),
              thumbnail: { source: origin + "/textures/earth-atmos.jpg?wiki" },
            },
          },
        },
      },
    });
  });
  await page.route("https://commons.wikimedia.org/w/api.php**", (route) =>
    route.fulfill({
      json: {
        query: {
          pages: {
            2: {
              title: "File:One",
              index: 1,
              imageinfo: [
                {
                  mime: "image/jpeg",
                  thumburl: origin + "/textures/earth-atmos.jpg?one",
                  descriptionurl: "https://commons.wikimedia.org/wiki/File:One",
                  extmetadata: {
                    Artist: { value: "<b>Test photographer</b>" },
                    LicenseShortName: { value: "CC BY 4.0" },
                  },
                },
              ],
            },
            3: {
              title: "File:Two",
              index: 2,
              imageinfo: [
                {
                  mime: "image/jpeg",
                  thumburl: origin + "/textures/earth-atmos.jpg?two",
                  descriptionurl: "https://commons.wikimedia.org/wiki/File:Two",
                },
              ],
            },
          },
        },
      },
    }),
  );
  await choose("NA");
  await choose("SA");
  await page.waitForTimeout(1400);
  assert.match(
    await page.locator("#infocard h3").textContent(),
    /South America/,
  );
  assert.match(
    await page.locator(".entity-extract.fetched").textContent(),
    /South America/,
  );
  await page.locator(".entity-more summary").click();
  await page.waitForFunction(
    () => document.querySelector(".entity-count").textContent === "1 / 3",
  );
  await page.waitForTimeout(5300);
  assert.equal(
    await page.locator(".entity-count").textContent(),
    "1 / 3",
    "Photo slides must not autoplay",
  );
  await page.locator("[data-entity-next]").click();
  assert.equal(await page.locator(".entity-count").textContent(), "2 / 3");
  assert.match(
    await page.locator(".entity-attribution").textContent(),
    /Test photographer · CC BY 4.0/,
  );
  await page.locator(".entity-gallery .entimg.ready").click();
  assert.equal(await page.locator("#imgview").evaluate((d) => d.open), true);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#imgview").evaluate((d) => d.open), false);
  await page.unroute("https://en.wikipedia.org/w/api.php**");
  await page.unroute("https://commons.wikimedia.org/w/api.php**");
  console.log(
    "PASS photo guides: stale results ignored, opt-in slideshow, photo credits, keyboard-dismissable image viewer",
  );
  for (const name of ["solar", "earth"]) {
    for (const [width, height] of [
      [320, 568],
      [360, 640],
      [390, 844],
      [768, 1024],
      [1280, 800],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      await load(name);
      await noOverflow();
      for (const id of [
        "dock-explore",
        "dock-tour",
        "dock-play",
        "panelToggle",
        "zoom-in",
        "zoom-out",
        "scene-home",
        "scene-pause",
      ])
        await reachable("#" + id);
      await choose(name === "solar" ? "Earth" : "NA");
      await reachable(name === "solar" ? "#b-overview" : "[data-entity-close]");
      await reachable("[data-listen]");
      for (const id of ["zoom-in", "zoom-out", "scene-home", "scene-pause"])
        await reachable("#" + id);
      await page
        .locator(
          name === "solar" ? ".guide-more summary" : ".entity-more summary",
        )
        .click();
      await page
        .locator("#infocard")
        .evaluate((d) => (d.scrollTop = d.scrollHeight));
      await reachable("[data-listen]");
      if (name === "earth") await reachable("[data-entity-close]");
      await page.locator("#dock-tour").click();
      await reachable("#activity-pause");
      await reachable("#activity-stop");
      await page.locator("#activity-stop").click();
      await page.locator("#dock-explore").click();
      await reachable("#exploreDialog [data-close-dialog]");
      await page
        .locator("#exploreDialog")
        .evaluate((d) => (d.scrollTop = d.scrollHeight));
      await reachable("#exploreDialog [data-close-dialog]");
      await page.keyboard.press("Escape");
      await page.locator("#panelToggle").click();
      await page
        .locator("#panel")
        .evaluate((d) => (d.scrollTop = d.scrollHeight));
      await reachable("#panel [data-close-dialog]");
      await page.keyboard.press("Escape");
    }
  }
  console.log(
    "PASS responsive: 320–1280px, portrait/landscape, dock, camera controls, sticky sheet close buttons",
  );
  // A restored context resumes the view without replaying any stopped activity.
  await page.evaluate(() => {
    window.__lostGL = document
      .querySelector("#scene-container canvas")
      .getContext("webgl2")
      .getExtension("WEBGL_lose_context");
    __lostGL.loseContext();
  });
  await page.waitForFunction(
    () => document.getElementById("err").style.display === "block",
  );
  assert.equal((await state()).activity, null);
  await page.waitForTimeout(250);
  await page.evaluate(() => __lostGL.restoreContext());
  await page.waitForFunction(
    () => document.getElementById("err").style.display === "none",
  );
  console.log("PASS WebGL context recovery without restarted activities");
  // Advance the animation clock without rendering to check natural endings,
  // including the optional narration setting. Restore native scheduling after.
  for (const name of ["solar", "earth"]) {
    await load(name);
    await page.locator("#panelToggle").click();
    await page.locator("#b-voice").click();
    const label = page.locator(".plabel,.clabel").first(),
      largeFont = await label.evaluate((el) =>
        parseFloat(getComputedStyle(el).fontSize),
      );
    await page.locator("#b-kid").click();
    assert.ok(
      (await label.evaluate((el) =>
        parseFloat(getComputedStyle(el).fontSize),
      )) < largeFont,
      "Big labels must change the label size",
    );
    await page.keyboard.press("Escape");
    await choose(name === "solar" ? "Saturn" : "AF");
    assert.equal(
      (await speech()).active,
      true,
      "Voice on selection must work with Big labels off",
    );
    await page.evaluate(() => SPACE.stop());
    await page.evaluate(() => document.getElementById("b-labels").click());
    for (const id of name === "solar"
      ? ["b-tour", "b-count", "b-song"]
      : ["b-tour"]) {
      await page.evaluate(async (id) => {
        const raf = window.requestAnimationFrame,
          delta = THREE.Clock.prototype.getDelta,
          render = THREE.WebGLRenderer.prototype.render,
          pending = [];
        window.requestAnimationFrame = (cb) => pending.push(cb);
        THREE.Clock.prototype.getDelta = () => 0.05;
        THREE.WebGLRenderer.prototype.render = () => {};
        try {
          document.getElementById(id).click();
          await new Promise((r) => setTimeout(r, 100));
          for (let frame = 0; frame < 1300 && pending.length; frame++)
            pending.shift()(performance.now());
        } finally {
          window.requestAnimationFrame = raf;
          THREE.Clock.prototype.getDelta = delta;
          THREE.WebGLRenderer.prototype.render = render;
          pending.forEach((cb) => raf(cb));
        }
      }, id);
      assert.equal((await state()).activity, null, id + " must finish");
      assert.equal((await speech()).active, false, id + " must finish quietly");
      const spoken = (await speech()).count;
      await page.waitForTimeout(300);
      assert.equal((await speech()).count, spoken);
    }
  }
  console.log("PASS natural activity completion with narration enabled");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const name of ["solar", "earth", "earth-live-deep"]) {
    await load(name);
    assert.equal((await state()).paused, true);
    await choose(name === "solar" ? "Mars" : "EU");
    assert.equal((await speech()).count, 0);
  }
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  assert.equal((await speech()).active, false);
  assert.equal((await state()).activity, null);
  await page.route("**/textures/**", (route) => route.abort());
  await load("earth");
  await choose("AF");
  assert.match(await page.locator("#infocard h3").textContent(), /Africa/);
  await page.locator(".entity-more summary").click();
  assert.equal(await page.locator(".entity-placeholder canvas").count(), 1);
  await page.unroute("**/textures/**");
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: undefined,
    });
  });
  for (const name of ["solar", "earth"]) {
    await load(name);
    await choose(name === "solar" ? "Earth" : "EU");
    assert.equal(await page.locator("[data-listen]").isDisabled(), true);
  }
  console.log("PASS missing texture and unavailable speech fallbacks");
  assert.deepEqual(errors, []);
  console.log(
    "PASS reduced motion, deep-Earth entry, background cancellation; no runtime/shader errors",
  );
})()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (browser) await browser.close();
    server.close();
  });
