/* The grown-ups' page in a real browser: that it scrolls with wheel, finger and keys, fits, can be pressed and read, and that its buttons work.
   node tests/plays/grownups.cjs [webkit] [--pictures folder]        PLAYWRIGHT_MODULE and CHROMIUM as in the other browser tests. It brings its own little server.
   Every miss is printed; the exit code is 1 when there is one. The page's height in screens is printed for each size. */
const fs = require("node:fs"), http = require("node:http"), path = require("node:path");
const pw = require(process.env.PLAYWRIGHT_MODULE || "playwright"), args = process.argv.slice(2), root = path.resolve(__dirname, "../..");
const engine = args.includes("webkit") ? "webkit" : "chromium", pictures = args.includes("--pictures") ? args[args.indexOf("--pictures") + 1] : null;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const server = http.createServer((q, r) => { const at = decodeURIComponent(new URL(q.url, "http://x").pathname), f = path.join(root, at.endsWith("/") ? at + "index.html" : at); if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return void r.writeHead(404).end(); r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });

/* Three stores: nothing, only the app before this one, and 400 days of this one. Dates end today. */
async function stores() {
  const { Keep, dayOf } = await import(path.join(root, "next/engine/keep.js"));
  const m = new Map(), box = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
  let day = dayOf() - 399, seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (l) => l[Math.floor(r() * l.length)], keep = new Keep(box, () => day);
  const things = { sound: "s a t p i n m d g o c k e u r h".split(" "), read: "leg fan bag box fin log peg cat dog pig hen bug sun van cup pen map top net bus jet sub bed fox web nut can pot hat mop lid cog ant jug tub pan pin frog drum lamp tent crab flag ship fish duck".split(" "), spell: "rig jet bus pig van cat box log hen dog sun cup map top net bed fox web".split(" "), count: "1,2,3,4,5,6,7,8,9,10,2+?=5,3+?=7,8-3,9-4,10+4,8+7".split(","), ear: ["sun sock", "cat hat", "bus dress", "pig peg", "dog dig", "fan van", "log frog", "bed bag", "map mop", "net nut"] };
  const cap = { sound: 3, read: 3, spell: 2, count: 4, ear: 2 }, games = { sound: "marbles", read: "way", spell: "train", count: "bridge", ear: "coaster" };
  for (let i = 0; i < 400; i++, day++) {
    if (r() < 0.2 && i < 399) continue;
    for (let g = 0; g < 2; g++) {
      const skill = pick(Object.keys(games));
      for (let t = 0; t < 6; t++) { const right = r() < 0.72; keep.tried({ game: games[skill], skill, item: pick(things[skill]), right, helped: right && r() < 0.2 }); if (keep.level(skill) > cap[skill]) keep.setLevel(skill, cap[skill]); }
      keep.minutes(games[skill], 120 + r() * 400);
    }
    if (r() < 0.5) keep.star("gus", pick(["way", "train", "bridge", "fetch"]));
  }
  return {
    empty: {},
    old: { "kid-stars": "42", "learn-know": '{"r:cat":[3,20800,20804],"s:dog":[1,20808,20809],"l:s":[0,20808,20809]}', "learn-week": '{"20809":{"spell":[14,11,1],"bridge":[4,4]}}', "learn-spell": '{"pig":{"n":2,"gap":2,"due":20811}}' },
    full: Object.fromEntries(m),
  };
}

const SIZES = [[320, 568, true], [390, 664, true], [844, 390, true], [820, 1180, true], [1180, 820, true], [1440, 900, false]];
(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const all = await stores(), browser = await pw[engine].launch({ headless: true, ...(engine === "chromium" && process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) }), misses = [];
  const url = `http://127.0.0.1:${server.address().port}/next/grownups/index.html`;
  try {
    for (const [width, height, touch] of SIZES) for (const [name, data] of Object.entries(all)) for (const scheme of name === "full" ? ["light", "dark"] : ["light"]) {
      const at = `${width}x${height} ${name} ${scheme}`, must = (ok, what) => ok || misses.push(`${at}: ${what}`);
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch && engine === "chromium", colorScheme: scheme }), page = await context.newPage();
      page.on("console", (m) => ["error", "warning"].includes(m.type()) && misses.push(`${at}: ${m.type()}: ${m.text().slice(0, 200)}`));
      page.on("pageerror", (e) => misses.push(`${at}: ${String(e).slice(0, 300)}`));
      page.on("response", (r) => r.status() >= 400 && !r.url().endsWith("favicon.ico") && misses.push(`${at}: ${r.status()} ${r.url()}`));
      await page.addInitScript((d) => { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.clear(); for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); } }, data);
      await page.goto(url, { waitUntil: "load" });
      await page.waitForSelector("#games li", { state: "attached" });
      must(await page.evaluate((d) => JSON.stringify(Object.entries(localStorage).sort()) === JSON.stringify(Object.entries(d).sort()), data), "opening the page changed the store");
      const size = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth, tall: document.documentElement.scrollHeight, answers: document.querySelector(".three").getBoundingClientRect().bottom, columns: new Set([...document.querySelectorAll("#next .card")].map((c) => Math.round(c.getBoundingClientRect().x))).size, beside: (([a, b]) => b.x > a.x + 100)([...document.querySelector("#skill-read").children].map((c) => c.getBoundingClientRect())), games: document.querySelector("#games details").open }));
      console.log(at, `${size.tall} points, ${(size.tall / height).toFixed(1)} screens`);
      must(size.wide <= width, `sideways: ${size.wide} wide`);
      must(await page.evaluate(() => [...document.querySelectorAll("main *")].every((e) => e.closest(".sr") || !e.getClientRects().length || e.getBoundingClientRect().right <= innerWidth + 1)), "something sticks out on the right");
      must(size.answers <= height, `the three answers end at ${Math.round(size.answers)}, below the first screen`);
      must(size.columns === (width >= 760 ? 2 : 1), `${size.columns} columns of cards`);
      must(size.beside === width >= 900, `the skill card is ${size.beside ? "" : "not "}in two columns`);
      must(size.games === width >= 760, `all games ${size.games ? "open" : "folded"} at first`);
      if (width === 390 || width === 1440) must(size.tall / height <= (width === 390 ? 7 : 4) + 0.3, /* On a computer all eleven games stand open, each with its own level to set: that is a screen more. */ `too long: ${(size.tall / height).toFixed(1)} screens`);
      if (pictures) { fs.mkdirSync(pictures, { recursive: true }); await page.screenshot({ path: path.join(pictures, `${at.replace(/ /g, "-")}-top.png`) }); await page.screenshot({ path: path.join(pictures, `${at.replace(/ /g, "-")}-all.png`), fullPage: true }); }
      if (!size.games) await page.locator("#games summary").click();
      const small = await page.evaluate(() => [...document.querySelectorAll("button, summary, a.go, a.open, a.tap")].map((e) => [e, e.getBoundingClientRect()]).filter(([, b]) => b.width && (b.width < 44 || b.height < 43.5)).map(([e, b]) => `${e.textContent.trim().slice(0, 30)} ${Math.round(b.width)}x${Math.round(b.height)}`));
      must(!small.length, "too small to press: " + small.join(", "));
      const tiny = await page.evaluate(() => [...new Set([...document.querySelectorAll("main *")].filter((e) => !e.closest(".sr") && e.getClientRects().length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.tagName + "." + e.className))]);
      must(!tiny.length, "text under 16: " + tiny.join(", "));

      // It scrolls as any page: wheel, finger, keys, and back.
      const y = () => page.evaluate(() => scrollY), rest = () => page.waitForTimeout(500), top = () => page.evaluate(() => scrollTo(0, 0));
      if (size.tall > height + 100) {
        await page.mouse.move(width / 2, height / 2); await page.mouse.wheel(0, 500); await rest(); must((await y()) > 100, "the wheel does not scroll"); await top();
        if (touch && engine === "chromium") { const cdp = await context.newCDPSession(page); await cdp.send("Input.synthesizeScrollGesture", { x: Math.round(width / 2), y: Math.round(height * 0.8), yDistance: -Math.round(height * 0.6), gestureSourceType: "touch", speed: 1200 }); await rest(); must((await y()) > 100, "a finger does not scroll"); await top(); }
        await page.keyboard.press("End"); await rest(); must(await page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 4), "the end can not be reached"); await top();
      }

      if (name === "full" && scheme === "light") {
        await page.locator('#level details[data-id="each"] > summary').click();
        const level = () => page.evaluate(() => Grow.view().find(v => v.kind === "reading").step);
        const stay = () => page.evaluate(() => !!JSON.parse(localStorage.getItem(Grow.KEY)).stay.reading);
        const plus = page.locator('[data-key="reading-harder"]'), minus = page.locator('[data-key="reading-easier"]'), was = await level();
        await plus.scrollIntoViewIfNeeded(); const before = (await plus.boundingBox()).y; await plus.click();
        must((await level()) === was + 1, "plus did not move the level");
        must(Math.abs((await plus.boundingBox()).y - before) < 4, "the page jumped after plus");
        must(await page.locator("#scale-reading .rungs .on").count() === was + 1, "the card does not show the new step");
        must((await page.locator("#skill-read .now").innerText()).includes(`Level ${await page.evaluate(() => Grow.level("read"))} of 7`), "the skill report does not match the reading level");
        await minus.focus(); await page.keyboard.press("Enter"); must((await level()) === was, "minus by keyboard did not move it back");
        const sw = page.locator('[data-key="reading-stay"]'); await sw.focus(); await page.keyboard.press("Space");
        must((await stay()) && (await sw.getAttribute("aria-checked")) === "true", "stay did not switch on by keyboard");
        await sw.click(); must(!(await stay()), "stay did not switch off");
        await page.locator("#skills .his > details:has(.more) > summary").first().click();
        const more = page.locator("#skills .more summary").first(); await more.click(); must(await page.locator("#skills .more ul li").first().isVisible(), "'and more' did not open");
        await plus.click(); must(await page.locator("#skills .more ul li").first().isVisible(), "'and more' closed after a level change"); await minus.click();
        await page.locator("#settings > summary").click(); await page.waitForTimeout(800);
        must((await page.locator("#credits li").count()) >= 10, "credits did not load");
        must((await page.locator("#offlined").innerText()).length > 10, "no word about offline");
        const low = await page.evaluate(() => [...document.querySelectorAll("#settings button, #settings summary, #settings a.tap")].map((e) => e.getBoundingClientRect()).filter((b) => b.width && (b.width < 44 || b.height < 43.5)).length);
        must(!low, `${low} things in settings too small to press`);
        await page.locator("#voice").click(); must(await page.evaluate(() => JSON.parse(localStorage.getItem("learn-settings")).voice === false), "voice did not switch off");
        must(await page.locator("#ask").isHidden(), "the replace question shows before a file is chosen");
        const [download] = await Promise.all([page.waitForEvent("download"), page.locator('[data-act="save"]').click()]);
        const saved = await download.path(); await page.locator("#file").setInputFiles(saved); await page.waitForSelector("#ask:not([hidden])"); await page.locator('[data-act="no"]').click();
        const missing = await page.evaluate(async () => { const { GAMES } = await import("/next/games.js"), out = []; for (const [id, g] of Object.entries(GAMES)) await g.load().catch(() => out.push(id)); return out; });
        must(!missing.length, "games that do not load: " + missing.join(", "));
        // The game itself has its own checks: only that the way there and back works.
        for (const what of ["console", "pageerror", "response"]) page.removeAllListeners(what);
        await page.locator("#next a.go").click(); await page.waitForURL(/next\/#\w/); await page.goBack(); await page.waitForSelector("#games li", { state: "attached" });
      }
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(misses.length ? [...new Set(misses)].join("\n") : "all good");
  process.exit(misses.length ? 1 : 0);
})();
