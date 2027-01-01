/* Shared navigation: the one way home on every page, and the grown-ups' menu. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, "..");
const artifacts = process.env.NAV_ARTIFACTS || "/tmp/aury-navigation-qa";
fs.mkdirSync(artifacts, { recursive: true });
const server = http.createServer((request, response) => {
  let pathname = decodeURIComponent(request.url.split("?")[0]);
  if (pathname === "/") pathname = "/index.html";
  if (!path.extname(pathname)) pathname += ".html";
  const file = path.join(root, pathname);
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
        ".mp3": "audio/mpeg",
        ".glb": "model/gltf-binary",
      }[path.extname(file)] || "application/octet-stream",
    );
    response.end(data);
  });
});
let browser;
(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin =
    process.env.NAV_ORIGIN || `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({
    headless: true,
    args: [
      "--single-process",
      "--no-zygote",
      "--disable-gpu",
      ...(process.env.NAV_ORIGIN
        ? ["--host-resolver-rules=MAP opencode-play.vercel.app 64.29.17.195"]
        : []),
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  let thin = true;
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    // Navigation must work even when a game's scripts or 3D renderer fail.
    if (
      thin &&
      url.pathname.endsWith(".js") &&
      !url.pathname.endsWith("/adventures.js")
    ) {
      return route.fulfill({ contentType: "text/javascript", body: "" });
    }
    return route.continue();
  });
  await context.addInitScript(() => {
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
        getVoices: () => [
          { name: "English", lang: "en-US", localService: true },
        ],
        resume() {},
        cancel() {
          const old = __speech.active;
          __speech.active = null;
          old?.onerror?.({ error: "canceled" });
        },
        speak(utterance) {
          __speech.calls.push(utterance);
          __speech.active = utterance;
        },
      },
    });
    if (!sessionStorage.getItem("nav-seeded")) {
      localStorage.setItem(
        "word-rocket-settings",
        '{"voiceSource":"native:auto"}',
      );
      sessionStorage.setItem("nav-seeded", "true");
    }
  });
  await context.addInitScript(() => { try { sessionStorage.setItem("learn-grownup", "1"); } catch (_) {} }); // Past the sum: the guides are looked at too.
  let page = await context.newPage();
  const menu = () => page.locator("#adventureDialog");
  const trigger = () =>
    page.locator("[data-adventure-trigger]:visible").first();
  const open = async () => {
    await trigger().click();
    await menu().waitFor({ state: "visible" });
  };
  const close = async () => {
    await page.locator("#adventureClose").click();
    await menu().waitFor({ state: "hidden" });
  };
  async function target(selector) {
    const bounds = await page.locator(selector).boundingBox();
    assert.ok(
      bounds && bounds.width >= 44 && bounds.height >= 44,
      `${selector}: target at least 44px`,
    );
    return bounds;
  }
  async function checkMenu() {
    const viewport = page.viewportSize();
    const dialog = await menu().boundingBox();
    assert.ok(
      dialog.x >= 0 &&
        dialog.y >= 0 &&
        dialog.x + dialog.width <= viewport.width + 1 &&
        dialog.y + dialog.height <= viewport.height + 1,
      "Menu fits the viewport",
    );
    assert.equal(
      await menu().evaluate((el) => el.scrollWidth <= el.clientWidth),
      true,
      "No horizontal menu scrolling",
    );
    await target("#adventureHome");
    await target("#adventureClose");
    for (let i = 0; i < 9; i++) {
      const box = await target(`.adventure-card:nth-child(${i + 1})`);
      assert.ok(
        box.y >= 0 && box.y + box.height <= viewport.height + 1,
        "Every adventure visible without scrolling",
      );
    }
  }
  // Every child page: the house, in the same corner, one tap, also when no script runs.
  const grownUps = ["report.html", "record.html"], own = ["index.html", "run.html", "garage.html"]; // The start page is home; races and garage are checked with their own.
  const files = fs
    .readdirSync(root)
    .filter((file) => file.endsWith(".html") && !grownUps.includes(file) && !own.includes(file))
    .sort();
  for (const [width, height] of [[320, 568], [390, 844], [568, 320], [844, 390], [1280, 900]]) {
    await page.setViewportSize({ width, height });
    for (const file of files) {
      await page.goto(`${origin}/${file}`, { waitUntil: "domcontentloaded" });
      assert.equal(await page.locator(".way-home").count(), 1, file);
      assert.equal(await page.locator("[data-adventure-trigger]").count(), 0, `${file}: no second way out`);
      const box = await target(".way-home");
      assert.deepEqual([box.x, box.y, box.width, box.height], [14, 12, 72, 72], `${file} ${width}x${height}`);
      const onTop = () => page.evaluate(() => !!document.elementFromPoint(50, 48)?.closest(".way-home"));
      assert.ok(await onTop(), `${file}: nothing lies over the house`);
    }
  }
  for (const file of files) {
    await page.goto(`${origin}/${file}`, { waitUntil: "domcontentloaded" });
    await page.locator(".way-home").click();
    await page.waitForURL(/\/(?:index(?:\.html)?)?$/);
  }
  console.log(`PASS: one house, one place, one tap on ${files.length} pages without their scripts`);

  // The progress page keeps the menu.
  thin = false;
  await page.goto(`${origin}/report.html`);
  await page.waitForFunction(() => window.AdventureNavigation);
  for (const [width, height] of [[320, 568], [390, 844], [568, 320], [844, 390], [1280, 900]]) {
    await page.setViewportSize({ width, height });
    await open();
    await checkMenu();
    const links = await menu().locator("a[href]").evaluateAll((els) => els.map((el) => el.getAttribute("href")));
    assert.equal(links.length, 14); // Home, nine places, four more.
    for (const href of links) assert.ok(fs.existsSync(path.join(root, href.split("#")[0])), `${href} exists`);
    await page.screenshot({ path: path.join(artifacts, `menu-${width}x${height}.png`) });
    await page.keyboard.press("Escape");
    await menu().waitFor({ state: "hidden" });
    assert.equal(await trigger().getAttribute("aria-expanded"), "false");
    assert.equal(await trigger().evaluate((el) => el === document.activeElement), true, "Escape restores focus");
  }
  await open();
  await page.locator("#adventureHome").click();
  await page.waitForURL(/\/(?:index(?:\.html)?)?$/);
  console.log("PASS: the grown-ups' menu fits, keeps keyboard focus and leads home");
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    server.close();
  });
