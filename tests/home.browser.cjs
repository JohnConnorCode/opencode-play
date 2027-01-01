/* Real launcher layout, navigation, audio, graphics recovery and lifecycle checks. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, "..");
const artifacts = process.env.HOME_ARTIFACTS || "/tmp/aury-home-qa";
fs.mkdirSync(artifacts, { recursive: true });
const server = http.createServer((request, response) => {
  const pathname = decodeURIComponent(request.url.split("?")[0]);
  const file = path.join(root, pathname === "/" ? "index.html" : pathname);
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
        ".jpg": "image/jpeg",
      }[path.extname(file)] || "application/octet-stream",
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
    reducedMotion: "reduce",
    hasTouch: true,
  });
  await context.addInitScript(() => {
    window.__speech = [];
    window.__cancels = 0;
    window.__effectStarts = 0;
    window.__effectStops = 0;
    window.__renders = 0;
    window.__seen = [];
    const Observer = window.IntersectionObserver;
    window.IntersectionObserver = class extends Observer {
      constructor(told, options) {
        super(told, options);
        __seen.push(told);
      }
    };
    const query = new URLSearchParams(location.search);
    if (query.has("no-storage")) {
      Storage.prototype.getItem = Storage.prototype.setItem = () => {
        throw new Error("Storage unavailable");
      };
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
          getVoices: () => [],
          cancel() {
            __cancels++;
          },
          speak(u) {
            __speech.push(u);
          },
        },
      });
    }
    window.AudioContext = window.webkitAudioContext = class {
      constructor() {
        this.state = "running";
        this.currentTime = 0;
        this.sampleRate = 8000;
        this.destination = {};
      }
      resume() {
        this.state = "running";
        return Promise.resolve();
      }
      suspend() {
        this.state = "suspended";
        return Promise.resolve();
      }
      createBuffer(_, size) {
        return { getChannelData: () => new Float32Array(size) };
      }
      node() {
        return {
          connect() {},
          start() {
            __effectStarts++;
          },
          stop() {
            __effectStops++;
            this.onended?.();
          },
          frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        };
      }
      createOscillator() {
        return this.node();
      }
      createGain() {
        return this.node();
      }
      createBiquadFilter() {
        return this.node();
      }
      createBufferSource() {
        return this.node();
      }
    };
  });
  const page = await context.newPage();
  // The way in from the grown-ups page, once past the sum.
  const space = () => page.evaluate(() => {
    try { sessionStorage.setItem("learn-grownup", "1"); } catch (_) {} // Without storage there is no lock.
    location.hash = "space";
  });
  // Only a keyboard reaches this button.
  const motionButton = async () => {
    await page.locator("#homeMotion").focus();
    await page.keyboard.press("Enter");
    // The button goes out of sight again; the planet draws only while it can be seen, so let the page settle at the top.
    await page.evaluate(() => (document.activeElement.blur(), scrollTo(0, 0)));
    await page.waitForTimeout(400);
  };
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (r) => r.status() === 404 && !/favicon/.test(r.url()) && errors.push("missing: " + r.url()));
  let blockThree = false;
  await page.route("**/vendor/three-r128.min.js", async (route) => {
    if (blockThree) return route.abort();
    const response = await route.fetch();
    const body = await response.text();
    await route.fulfill({
      response,
      body:
        body +
        `\n(function(){const Original=THREE.WebGLRenderer; THREE.WebGLRenderer=function(options){if(location.search.includes('no-webgl'))throw new Error('Graphics unavailable');const renderer=new Original(options);const render=renderer.render.bind(renderer);window.__renderer=renderer;renderer.render=function(scene,camera){window.__renders++;window.__camera=camera;return render(scene,camera);};return renderer;};})();`,
    });
  });
  async function open(query = "") {
    await page.goto(origin + "/" + query);
    await page.waitForFunction(
      () => window.HomeHub && document.body.dataset.graphics !== "loading",
    );
  }
  await open();
  assert.equal(await page.locator("#hub > a").count(), 9);
  assert.match(
    await page.locator("#hubToy img").getAttribute("src"),
    /toy-max\.jpg$/,
    "before his first race",
  );
  assert.deepEqual(await page.locator("#hub h2").allTextContents(), [
    "Races",
    "Garage",
    "Spell",
    "Read",
    "Math",
    "Body",
    "Rolling Lab",
    "Planets",
    "Earth",
  ]);
  assert.equal(
    await page
      .locator("#panel")
      .evaluate((panel) => panel.classList.contains("hidden")),
    true,
  );
  assert.equal(
    await page.evaluate(() => document.getElementById("panel").inert),
    true,
  );
  assert.equal(await page.evaluate(() => __speech.length + __effectStarts), 0);
  for (const size of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(100);
    const layout = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > innerWidth,
      cards: [...document.querySelectorAll("#hub a")].map((card) => {
        const r = card.getBoundingClientRect();
        return { x: r.x, width: r.width, height: r.height };
      }),
      // His toy is a small badge on the garage's card, not a card of its own.
      images: [...document.querySelectorAll("#hub img")].every(
        (image) =>
          image.complete &&
          image.naturalWidth >=
            (image.closest("#hubToy") ? 3 * image.clientWidth : 512),
      ),
      controls: [
        ...document.querySelectorAll(
          ".home-header a,#hearChoices",
        ),
      ].map((button) => button.getBoundingClientRect().height),
    }));
    assert.equal(
      layout.overflow,
      false,
      `No sideways scrolling at ${size.width}`,
    );
    assert.ok(
      layout.cards.every(
        (card) =>
          card.x >= 0 &&
          card.x + card.width <= size.width &&
          card.width >= 140 &&
          card.height >= 145,
      ),
    );
    assert.ok(layout.images, "All retina pictures are loaded");
    assert.ok(
      layout.controls.every((height) => height >= 44),
      "44-pixel controls",
    );
    await page.locator("#hub > a").last().scrollIntoViewIfNeeded();
    const lastCard = await page.locator("#hub > a").last().boundingBox();
    assert.ok(
      lastCard.y >= 0 && lastCard.y + lastCard.height <= size.height,
      "Last adventure is reachable by normal vertical scrolling",
    );
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({
      path: path.join(artifacts, `home-${size.width}.png`),
      fullPage: true,
    });
  }
  console.log(
    "PASS: seven picture choices, loaded retina art, large controls and phone/landscape/tablet/desktop layouts",
  );

  await page.evaluate(() => {
    localStorage.setItem("kid-stars", "-9");
    localStorage.setItem(
      "body-explorer",
      JSON.stringify({ explored: ["heart", "heart", "brain", "fake"] }),
    );
    localStorage.setItem(
      "aury-words",
      JSON.stringify({ CAT: true, DOG: true, BAD: false, "<script>": true }),
    );
    localStorage.setItem("aury-nextup", JSON.stringify({ w: "CAT" }));
    localStorage.setItem(
      "earth-visited",
      JSON.stringify({ NA: 1, AU: 1, xx: 1, EU: false }),
    );
    localStorage.setItem("aury-mathbest", "3.9");
    localStorage.setItem(
      "learn-run",
      JSON.stringify({ points: 700, toy: "rex", runs: {} }),
    );
    dispatchEvent(new StorageEvent("storage"));
  });
  assert.equal(await page.locator("#wstars").textContent(), "0");
  assert.equal(await page.locator("#hubRun").textContent(), "700 points");
  assert.equal(await page.locator("#hubToy b").textContent(), "5");
  assert.match(
    await page.locator("#hubToy img").getAttribute("src"),
    /toy-rex\.jpg$/,
  );
  assert.equal(
    await page.locator("#hubBody").textContent(),
    "2 of 13 parts explored",
  );
  assert.equal(
    await page.locator("#hubWords").textContent(),
    "2 words spelled",
  );
  assert.equal(
    await page.locator("#hubWordsLink").getAttribute("href"),
    "spell.html",
  );
  assert.equal(
    await page.locator("#hubEarth").textContent(),
    "2 of 7 continents visited",
  );
  assert.equal(await page.locator("#hubMath").textContent(), "Best: 3 rounds");
  await page.evaluate(() => {
    localStorage.setItem("aury-words", "null");
    localStorage.setItem("aury-nextup", '{"w":"javascript:bad"}');
    localStorage.setItem("body-explorer", "null");
    localStorage.setItem("kid-stars", "1e999");
    dispatchEvent(new StorageEvent("storage"));
  });
  assert.equal(
    await page.locator("#hubWordsLink").getAttribute("href"),
    "spell.html",
  );
  assert.equal(
    await page.locator("#hubBody").textContent(),
    "See what’s inside",
  );
  assert.equal(await page.locator("#wstars").textContent(), "0");
  console.log(
    "PASS: accurate 13-part progress, distinct valid discoveries, safe resume links and malformed storage",
  );

  const guideSays = (label) =>
    page.waitForFunction(
      (text) =>
        document.querySelector("#hearChoices span").textContent === text,
      label,
      { timeout: 8000 },
    );
  await page.locator("#hearChoices").click();
  await guideSays("Stop audio");
  await page.locator("#hearChoices").click();
  await guideSays("Hear choices");
  await page.locator("#hearChoices").click();
  await guideSays("Stop audio");
  await page.evaluate(() => dispatchEvent(new Event("blur")));
  await guideSays("Hear choices");
  console.log(
    "PASS: manual, stoppable narration; backgrounding stays quiet",
  );

  // Grown-ups have one door, with a sum behind it; the space view opens from there (tests/grownups.browser.cjs).
  assert.equal(await page.locator("#grownups").getAttribute("href"), "report.html");
  await space();
  await page.waitForFunction(() => HomeHub.playing);
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    "returnHome",
  );
  assert.equal(await page.locator("#hub").isVisible(), false);
  await page.locator("#panelToggle").click();
  assert.equal(
    await page.evaluate(() => document.getElementById("panel").inert),
    false,
  );
  await page.keyboard.press("Escape");
  assert.equal(
    await page.evaluate(() => HomeHub.playing),
    true,
    "Escape closes settings before leaving the scene",
  );
  await page.keyboard.press("Escape");
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    "grownups",
  );
  assert.equal(await page.evaluate(() => HomeHub.playing), false);
  console.log(
    "PASS: native menu, keyboard entry, nested Escape handling and a persistent return to adventures",
  );

  await page.waitForTimeout(800); // The planet draws once more as it scrolls back into view.
  const idle = await page.evaluate(() => __renders);
  await page.waitForTimeout(300);
  assert.equal(
    await page.evaluate(() => __renders),
    idle,
    "Reduced-motion renderer rests",
  );
  await motionButton();
  await page.evaluate(() => scrollTo(0, 0)); // The planet only draws while it can be seen.
  // A busy device hands over "gone" and "back" in one go. The newest counts: the planet goes on turning.
  const turning = await page.evaluate(() => {
    __seen.forEach((told) => told([{ isIntersecting: false }, { isIntersecting: true }]));
    return __renders;
  });
  assert.ok(await page.evaluate(() => __seen.length));
  await page.waitForFunction((before) => __renders > before + 1, turning);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const hidden = await page.evaluate(() => __renders);
  await page.waitForTimeout(300);
  assert.equal(
    await page.evaluate(() => __renders),
    hidden,
    "Hidden page stops rendering",
  );
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForFunction((before) => __renders > before, hidden);
  await motionButton();
  await space();
  await page.waitForFunction(() => HomeHub.playing);
  const beforeCamera = await page.evaluate(() => __camera.position.toArray());
  const canvas = await page.locator("#scene-container canvas").boundingBox();
  await page.mouse.move(canvas.width * 0.4, canvas.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(canvas.width * 0.5, canvas.height * 0.48, { steps: 3 });
  await page.mouse.up();
  await page.waitForFunction(
    (before) =>
      JSON.stringify(__camera.position.toArray()) !== JSON.stringify(before),
    beforeCamera,
  );
  const cdp = await context.newCDPSession(page);
  const radius = await page.evaluate(() => __camera.position.length());
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [
      { x: 400, y: 320, id: 1 },
      { x: 600, y: 320, id: 2 },
    ],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [
      { x: 330, y: 320, id: 1 },
      { x: 670, y: 320, id: 2 },
    ],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await page.waitForFunction(
    (before) => __camera.position.length() < before * 0.85,
    radius,
  );
  await cdp.detach();
  const geometries = await page.evaluate(
    () => __renderer.info.memory.geometries,
  );
  await page.locator("#spaceFireworks").click();
  await page.waitForFunction(
    (before) => __renderer.info.memory.geometries > before,
    geometries,
  );
  await page.waitForFunction(
    (before) => __renderer.info.memory.geometries <= before,
    geometries,
  );
  console.log(
    "PASS: reduced-motion idle, hidden-page sleep/resume, responsive paused drag, real touch pinch and temporary sparkle cleanup",
  );

  await page.locator("#panelToggle").click();
  const afterExit = await page.evaluate(() => {
    document.getElementById("b-storm").click();
    document.getElementById("returnHome").click();
    return __effectStarts;
  });
  await page.waitForTimeout(1400);
  assert.equal(
    await page.evaluate(() => __effectStarts),
    afterExit,
    "Queued storm effects cannot start while Adventures is open",
  );
  assert.ok(await page.evaluate(() => __effectStops > 0));
  assert.equal(await page.evaluate(() => HomeHub.playing), true);
  await page.locator("#adventureHome").click();
  await page.waitForFunction(() => !HomeHub.playing);
  assert.equal(await page.locator("#toast").isVisible(), false);
  console.log(
    "PASS: leaving space cancels current audio and every delayed storm effect",
  );

  await space();
  await page.waitForFunction(() => HomeHub.playing);
  await page.locator("#panelToggle").click();
  await page.evaluate(() => {
    window.__contextLoss = __renderer
      .getContext()
      .getExtension("WEBGL_lose_context");
    __contextLoss.loseContext();
  });
  await page.waitForFunction(
    () => document.body.dataset.graphics === "unavailable",
  );
  assert.equal(
    await page
      .locator("#panel")
      .evaluate((panel) => panel.classList.contains("hidden")),
    true,
  );
  assert.equal(
    await page.evaluate(() => document.getElementById("panel").inert),
    true,
  );
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    "returnHome",
  );
  const fallback = await page.locator("#err").boundingBox();
  assert.ok(
    fallback.height < 250 &&
      fallback.y >= 0 &&
      fallback.y + fallback.height <= 800,
  );
  await page.screenshot({
    path: path.join(artifacts, "space-unavailable.png"),
  });
  assert.equal(await page.locator("#spaceFireworks").isDisabled(), true);
  await page.locator("#returnHome").click();
  await page.locator("#adventureHome").click();
  await page.evaluate(() => __contextLoss.restoreContext());
  await page.waitForFunction(() => document.body.dataset.graphics === "ready");
  assert.equal(await page.locator("#spaceFireworks").isDisabled(), false);
  console.log(
    "PASS: WebGL loss leaves navigation usable and restores the 3D view quietly",
  );

  await open("?no-webgl&no-storage&no-audio");
  assert.equal(
    await page.evaluate(() => document.body.dataset.graphics),
    "unavailable",
  );
  assert.equal(
    await page.locator("#hubBody").textContent(),
    "See what’s inside",
  );
  await motionButton();
  await space();
  await page.waitForFunction(() => HomeHub.playing);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#hub").isVisible(), true);
  blockThree = true;
  await open();
  assert.equal(await page.locator("#hub").isVisible(), true);
  assert.equal(
    await page.locator("#hub a[href='body.html']").getAttribute("href"),
    "body.html",
  );
  assert.equal(
    await page.locator("#hubMathLink").getAttribute("href"),
    "numbers.html",
  );
  assert.equal(
    await page.locator("#hub a[href='solar.html']").getAttribute("href"),
    "solar.html",
  );
  assert.equal(
    await page.locator("#hub a[href='earth.html']").getAttribute("href"),
    "earth.html",
  );
  console.log(
    "PASS: blocked WebGL, Three.js, audio and storage never block adventure links",
  );
  assert.deepEqual(errors, []);
  console.log("All eight home checks passed.");
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  });
