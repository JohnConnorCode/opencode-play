/* What is not for a child sits behind one sum; a parent's recording is what the lesson plays. The microphone hears a made-up sound.
   node tests/grownups.browser.cjs   PLAYWRIGHT_MODULE, CHROMIUM and SHOTS as in the other browser tests. */
const assert = require("node:assert/strict"), fs = require("node:fs"), http = require("node:http"), os = require("node:os"), path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, ".."), shots = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), "grownups-"));
fs.mkdirSync(shots, { recursive: true });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
const server = http.createServer((q, r) => {
  let n = decodeURIComponent(new URL(q.url, "http://x").pathname);
  if (n === "/") n = "/index.html"; else if (!path.extname(n)) n += ".html";
  const f = path.join(root, n);
  if (!f.startsWith(root) || !fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(r);
});
// Six seconds that come round and round, from the moment the microphone opens: quiet, a hiss of 1.7 s, quiet again.
function sound(file) {
  const rate = 48000, n = rate * 6, b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) { const t = i / rate; b.writeInt16LE(Math.round((Math.random() * 2 - 1) * (t > 1.2 && t < 2.9 ? 0.2 : 0.0003) * 32767), 44 + i * 2); }
  fs.writeFileSync(file, b);
}
(async () => {
  await new Promise((d) => server.listen(0, "127.0.0.1", d));
  const origin = "http://127.0.0.1:" + server.address().port, wav = path.join(shots, "voice.wav");
  sound(wav);
  const browser = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ["--use-angle=metal", "--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-audio-capture=" + wav] });
  const c = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, permissions: ["microphone"] }), p = await c.newPage(), problems = [];
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => problems.push(String(e)));
  p.on("response", (r) => r.status() >= 400 && !/favicon/.test(r.url()) && problems.push(r.status() + " " + r.url()));
  const unlock = async () => {
    const [a, b] = (await p.locator("#lock label").textContent()).match(/\d+/g).map(Number);
    await p.fill("#answer", String(a * b));
    await p.keyboard.press("Enter");
    await p.waitForSelector("#yours");
  };
  try {
    // The child's side: no sliders, no effects, no guides, no way round the sum.
    await p.goto(origin + "/");
    await p.waitForSelector("#grownups");
    assert.equal(await p.locator("#hub .adventure").count(), 9);
    for (const s of ["#panel", "#panelToggle", "#spaceActions", "#homeMotion"]) {
      const b = await p.locator(s).boundingBox();
      assert.ok(!(await p.locator(s).isVisible()) || !b || b.width * b.height < 4 || (await p.evaluate((q) => { const e = document.querySelector(q), f = e.closest(".home-footer"); return !!f && f.offsetWidth <= 1; }, s)), s + " is out of his sight");
    }
    assert.equal(await p.locator('a[href*="survival"], a[href*="#space"]').count(), 0, "no way to the guides or the space view");
    await p.waitForTimeout(1500);
    await p.screenshot({ path: shots + "/home.png" });
    for (const page of ["survival.html", "survival-bleed.html", "record.html"]) {
      await p.goto(origin + "/" + page);
      await p.waitForSelector("#lock");
    }
    await p.goto(origin + "/#space");
    await p.waitForFunction(() => window.HomeHub && !location.hash);
    assert.equal(await p.evaluate(() => HomeHub.playing), false);
    assert.deepEqual(problems, [], "the home page and the locked pages: nothing missing, no error");
    console.log("PASS the child's side");
    // Every page of his starts, without a single error.
    for (const page of ["run", "garage", "spell", "read", "numbers", "lesson", "book", "words", "math", "ramps", "body", "solar", "earth"]) {
      await p.goto(origin + "/" + page + ".html");
      await p.waitForTimeout(2500);
      if (["spell", "read", "numbers"].includes(page)) assert.ok(await p.evaluate(() => !!Learn.stage), page + " has its stage");
      assert.deepEqual(problems, [], page + ".html, just opened: nothing missing, no error");
    }
    console.log("PASS every page starts");
    // The sum, and what is behind it.
    await p.goto(origin + "/");
    await p.locator("#grownups").click();
    await unlock();
    await p.locator("#yours summary").click();
    assert.equal(await p.locator('#yours a[href^="survival"]').count(), 13);
    for (const href of await p.locator('#yours a[href^="survival"]').evaluateAll((l) => l.map((x) => x.getAttribute("href")))) assert.ok(fs.existsSync(path.join(root, href)), href);
    await p.locator("#yours").screenshot({ path: shots + "/yours.png" });
    await p.locator("#yours a", { hasText: "Bleeding" }).click();
    await p.waitForURL(/survival-bleed/);
    assert.equal(await p.locator("#lock").count(), 0);
    await p.goto(origin + "/report.html");
    await p.locator("#yours a", { hasText: "Space view" }).click();
    await p.waitForFunction(() => window.HomeHub?.playing);
    // Back among his own things, the sum is asked again: from the space view, from a page of his, and with the Back button.
    await p.evaluate(() => HomeHub.home());
    for (const his of ["/", "/spell.html", "/body.html"]) {
      await p.goto(origin + "/report.html");
      await unlock();
      await p.goto(origin + his);
      await p.waitForLoadState("load");
      await p.goto(origin + "/report.html");
      await p.waitForSelector("#lock");
    }
    await p.goto(origin + "/");
    await p.goto(origin + "/report.html");
    await unlock();
    await p.goBack();
    await p.waitForFunction(() => window.HomeHub && !sessionStorage.getItem("learn-grownup"));
    // His own menu still looks like a menu.
    await p.goto(origin + "/body.html");
    assert.equal(await p.locator(".way-home").evaluate((x) => x.offsetHeight), 72);
    await p.goto(origin + "/report.html");
    await unlock();
    await p.locator("[data-adventure-trigger]").first().click();
    await p.locator("#adventureDialog summary").click();
    for (const h of await p.locator(".adventure-extra a").evaluateAll((l) => l.map((x) => x.offsetHeight))) assert.ok(h >= 48, "big enough for a finger: " + h);
    await p.goto(origin + "/report.html");
    await unlock();
    console.log("PASS behind the sum");
    // One press: it hears the sound, ends by itself, saves it and plays it back. The lesson then plays it, and a knock for the others. (Every fault, every hint: tests/record.cjs.)
    await p.goto(origin + "/record.html");
    const now = (s) => p.waitForFunction((s) => document.body.dataset.now === s, s), parts = require("../learn-path.js").sitting(require("../data/reading-words.js")), all = parts.flat().length;
    await now("ready");
    assert.deepEqual([await p.locator("#what").textContent(), await p.locator("#left").textContent()], ["s", `${parts[0].length} sounds, about 5 minutes`]);
    await p.screenshot({ path: shots + "/record-1.png" });
    await p.click("#rec");
    await now("listen");
    await now("heard");
    await p.waitForTimeout(600);
    await p.screenshot({ path: shots + "/record-2.png" });
    assert.deepEqual([await p.locator("#said").textContent(), (await p.locator("#left").textContent()).slice(0, 14)], ["Good. Saved.", `1 of ${parts[0].length} sounds`]);
    await p.click("#next");
    await p.waitForFunction(() => document.getElementById("what").textContent === "a");
    // Another day: what is there is not asked again. The list has them all.
    await p.reload();
    await now("ready");
    assert.deepEqual([await p.locator("#what").textContent(), await p.locator("#said").textContent()], ["a", "Welcome back. 1 is saved, go on here."]);
    await p.click("#open");
    assert.equal(await p.locator("#list button").count(), all);
    await p.screenshot({ path: shots + "/record-list.png" });
    const long = await p.evaluate(async () => (await OwnSounds.all()).s.long);
    assert.ok(long > 1.6 && long < 1.85, "cut to the sound itself: " + long);
    const [file] = await Promise.all([p.waitForEvent("download"), p.click("#save")]);
    const saved = JSON.parse(fs.readFileSync(await file.path(), "utf8"));
    assert.deepEqual([saved.app, Object.keys(saved.sounds)], ["aury-sounds", ["s"]]);
    await p.click("#close");
    // On every screen, also with the browser's own bars: what he presses is there without scrolling, and nothing lies on another thing.
    const places = () => p.evaluate(() => { const r = (q) => { const e = document.querySelector(q), b = e.getBoundingClientRect(); return getComputedStyle(e).visibility === "hidden" || !b.height ? null : [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; }; return { rec: r("#rec"), again: r("#again"), next: r("#next"), what: r("#what"), as: r("#as"), how: r("#how"), left: r("#left"), said: r("#said"), play: r("#play"), wide: document.documentElement.scrollWidth <= innerWidth }; });
    const fits = (o, w, h, name) => {
      assert.ok(o.wide, name + ": wider than the screen");
      for (const k of ["rec", "again", "next"]) if (o[k]) assert.ok(o[k][0] >= 0 && o[k][1] >= 0 && o[k][2] <= w && o[k][3] <= h && o[k][3] - o[k][1] >= 60, `${name}: ${k} is not on the screen: ${o[k]}`);
      const all = Object.entries(o).filter(([k, v]) => Array.isArray(v));
      for (const [a, x] of all) for (const [b, y] of all) if (a < b) assert.ok(x[2] <= y[0] + 1 || y[2] <= x[0] + 1 || x[3] <= y[1] + 7 || y[3] <= x[1] + 7, `${name}: ${a} ${x} lies on ${b} ${y}`);
    };
    const tight = [];
    for (const state of ["ready", "heard"]) {
      if (state === "heard") { await p.click("#rec"); await now("heard"); await p.waitForTimeout(700); }
      for (const [w, h] of [[320, 568], [320, 480], [375, 553], [375, 667], [390, 664], [430, 740], [740, 340], [844, 390], [820, 1106], [1180, 760], [1440, 789]]) {
        await p.setViewportSize({ width: w, height: h });
        await p.waitForTimeout(250);
        await p.screenshot({ path: `${shots}/record-${state}-${w}x${h}.png` });
        try { fits(await places(), w, h, `${state} ${w} × ${h}`); console.log("  fits", state, w, h); } catch (e) { tight.push(e.message); console.log("  FAIL", e.message); } // Every size is looked at, then judged.
      }
    }
    assert.deepEqual(tight, []);
    await p.setViewportSize({ width: 1024, height: 768 });
    // The "a" was only said to see the page in that state. Without it every word the lesson may open with has two letters nobody recorded.
    await p.evaluate(() => new Promise((yes, no) => { const q = indexedDB.open("aury-sounds", 1); q.onerror = no; q.onsuccess = () => { const t = q.result.transaction("own", "readwrite"); t.objectStore("own").delete("a"); t.onerror = no; t.oncomplete = () => { q.result.close(); yes(); }; }; }));
    assert.deepEqual(await p.evaluate(async () => Object.keys(await OwnSounds.all())), ["s"]);
    console.log("PASS recording");
    await p.goto(origin + "/lesson.html");
    await p.waitForFunction(() => window.lesson);
    await p.click("#who [data-who=pup]");
    // Words come in no fixed order, but the lesson opens with a held sound: n or s.
    await p.waitForFunction(() => lesson.state.phase === "try");
    const word = await p.evaluate(() => lesson.state.word);
    await p.click("#hear");
    await p.waitForFunction(() => lessonHeard.some((h) => h[1].length === 1));
    await p.waitForTimeout(2500);
    // Every letter of the word once: whatever word came first, at least two of them are not recorded.
    for (let i = 0; i < 3; i++) { const at = await p.evaluate((i) => lesson.seat(i), i); await p.mouse.click(at.x, at.y); await p.waitForTimeout(1200); }
    const heard = await p.evaluate(() => lessonHeard.filter((h) => h[1].length === 1).map((h) => [h[1], h.length > 3, h[3]])), missing = heard.filter((h) => h[1]);
    assert.ok(heard.length && heard.every(([n, knock]) => knock === (n !== "s")), word + ": " + JSON.stringify(heard));
    assert.ok(new Set(missing.map((h) => h[0])).size > 1, word + ", two different ones without a recording: " + JSON.stringify(heard));
    assert.equal(new Set(missing.map((h) => h[2])).size, 1, "one and the same knock for each: nothing is taken for a letter's sound: " + JSON.stringify(heard));
    // All six recorded: no knock any more.
    await p.evaluate(async () => { const s = (await OwnSounds.all()).s; delete s.buffer; for (const n of "atpin") await OwnSounds.put(n, s); });
    await p.reload();
    await p.waitForFunction(() => window.lesson);
    await p.click("#who [data-who=pup]");
    await p.waitForFunction(() => lesson.state.phase === "try");
    for (let i = 0; i < 3; i++) { const at = await p.evaluate((i) => lesson.seat(i), i); await p.mouse.click(at.x, at.y); await p.waitForTimeout(1200); }
    assert.ok(await p.evaluate(() => lessonHeard.some((h) => h[1].length === 1) && lessonHeard.every((h) => h[1].length > 1 || h.length === 3)), "his parent's voice for every letter");
    assert.deepEqual(problems, []);
    console.log("PASS the lesson plays the parent's voice");
  } catch (e) {
    console.log("FAIL", String(e.stack).slice(0, 900), problems.join(" / ").slice(0, 400));
    await p.screenshot({ path: shots + "/fail.png" }).catch(() => {});
    process.exitCode = 1;
  }
  await browser.close();
  server.close();
})();
