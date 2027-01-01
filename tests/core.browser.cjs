/* Every screen of the core, upright and sideways, as a phone shows it: one hidden browser, one go. A screen says itself when its first picture stands (data-ready); errors and missing files are told at the end.
   node tests/core.browser.cjs <folder for the pictures> [home race …]   Drawn by software, so it needs no graphics chip; REAL=1 uses the chip and also tells how smoothly each screen runs. LANES=4: so many screens at a time in the one browser (not for measuring how smoothly they run). PLAYWRIGHT_MODULE: where Playwright is. */
"use strict";
const fs = require("node:fs"), http = require("node:http"), path = require("node:path"), { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const [out = "pictures", ...only] = process.argv.slice(2), root = path.resolve(process.env.ROOT || path.join(__dirname, "..")), real = !!process.env.REAL;
const SCREENS = { home: "next/index.html", robots: "next/index.html#workshop/gus", dinosaur: "next/index.html#workshop/rex", race: "run.html", map: "run.html?map", garage: "garage.html", math: "numbers.html", "math-menu": "numbers.html?menu", read: "read.html", "read-menu": "read.html?menu", spell: "spell.html", "spell-menu": "spell.html?menu", letters: "words.html", lesson: "lesson.html", book: "book.html", missions: "book.html?do", drive: "lesson.html?drive", grownups: "next/grownups/index.html",
  // Every game of the new app, and the earlier pages that do not say themselves when they are ready (MUTE: a picture six seconds after they have loaded).
  ...Object.fromEntries("space drive train ship way theatre bridge plane planets lab race garage earth coaster marbles house body".split(" ").map((id) => ["game-" + id, "next/index.html#" + id])), stories: "story-robot.html", "old-body": "body.html", "old-earth": "earth.html", "old-planets": "solar.html" }, MUTE = ["stories", "old-body", "old-planets"];
const SIZES = (process.env.SIZES || "390x844 844x390").split(" ").map((s) => s.split("x").map(Number)), TYPES = { html: "text/html; charset=utf-8", js: "text/javascript", mjs: "text/javascript", css: "text/css", json: "application/json", mp3: "audio/mpeg", mp4: "video/mp4", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", webp: "image/webp", woff2: "font/woff2" };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split("?")[0]));
  if (!f.startsWith(root + path.sep) || /\/\./.test(f.slice(root.length)) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return void r.writeHead(q.url === "/favicon.ico" ? 204 : 404).end();
  r.writeHead(200, { "content-type": TYPES[path.extname(f).slice(1)] || "application/octet-stream", "cache-control": "no-store" });
  fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise((f) => server.listen(0, "127.0.0.1", f));
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ headless: true, args: [...(real ? ["--use-angle=metal", "--enable-gpu"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]), "--mute-audio", "--autoplay-policy=no-user-gesture-required"] }), bad = [];
  try {
    const todo = SIZES.flatMap(([width, height]) => Object.entries(SCREENS).filter(([name]) => !only.length || only.includes(name)).map(([name, at]) => [width, height, name, at]));
    await Promise.all(Array.from({ length: +process.env.LANES || 1 }, async () => { while (todo.length) {
      const [width, height, name, at] = todo.shift();
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: "block" }), page = await context.newPage(), tell = (what) => bad.push(`${name} ${width}: ${what}`), start = Date.now();
      page.on("pageerror", (e) => tell(String(e.stack || e).slice(0, 300)));
      page.on("console", (m) => /error|warning/.test(m.type()) && !/GPU stall|swiftshader|software/i.test(m.text()) && tell(m.text().slice(0, 200)));
      page.on("response", (r) => r.status() >= 400 && tell(`${r.status()} ${new URL(r.url()).pathname}`));
      await page.goto(`http://localhost:${server.address().port}/${at}`);
      const ready = MUTE.includes(name) ? await page.waitForTimeout(6000).then(() => "loaded") : await page.waitForFunction(() => document.documentElement.dataset.ready, null, { timeout: 45000 }).then((h) => h.jsonValue(), () => tell("never said that it is ready"));
      const took = Date.now() - start;
      await page.waitForTimeout(real ? 1500 : 2500);
      const pace = real ? await page.evaluate(() => new Promise((f) => { let n = 0, was = performance.now(), worst = 0; const from = was, go = (t) => { worst = Math.max(worst, t - was); was = t; n++; t - from < 1500 ? requestAnimationFrame(go) : f(`${Math.round((n * 1000) / (t - from))} a second, longest wait ${Math.round(worst)} ms`); }; requestAnimationFrame(go); })) : "";
      await page.screenshot({ path: path.join(out, `${width}-${name}.jpg`), type: "jpeg", quality: 86 }).catch((e) => tell(e.message.slice(0, 120)));
      // Too small to be hit by a small finger, or lying on each other.
      const small = await page.evaluate(() => [...document.querySelectorAll("button, a")].map((b) => [b, b.getBoundingClientRect()]).filter(([b, r]) => r.width && r.bottom > 0 && r.top < innerHeight && Math.min(r.width, r.height) < 60 && b.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })).map(([b, r]) => `${(b.getAttribute("aria-label") || b.textContent).trim().slice(0, 24)} ${Math.round(r.width)}x${Math.round(r.height)}`).slice(0, 8));
      console.log(`${width} ${name}: ${ready || "-"} after ${took} ms ${pace} ${small.length ? "small: " + small.join(", ") : ""}`);
      await context.close();
    } }));
  } finally { await browser.close(); server.closeAllConnections(); server.close(); }
  console.log(bad.length ? `ERRORS\n  ${[...new Set(bad)].slice(0, 30).join("\n  ")}` : "no errors");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.log("FAILED", e.stack.slice(0, 600)); process.exit(1); });
