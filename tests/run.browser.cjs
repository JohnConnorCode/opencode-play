/* The races and the garage with a finger, in a real browser: node tests/run.browser.cjs [map worlds sea numbers load words spell sizes garage garageSizes noGraphics]
   What is asked, said and counted is checked without a browser (tests/run-page.cjs, run-map.cjs, garage.cjs). Here: does it load, is it drawn,
   does everything fit on every screen, and does a touch reach what it points at. PLAYWRIGHT_MODULE, CHROMIUM and RUN_ARTIFACTS as for the others. */
const assert = require("node:assert/strict"), fs = require("node:fs"), http = require("node:http"), path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, ".."), out = process.env.RUN_ARTIFACTS || "/tmp/run-qa", Path = require("../learn-path.js"), R = require("../learn-run.js");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const SIZES = [[320, 568], [390, 844], [667, 375], [844, 390], [768, 1024], [1024, 768], [1440, 900]];
const MET = { met: Path.STEPS.slice(1).flatMap((s) => s.letters) };
const server = http.createServer((q, r) => {
  const file = path.join(root, decodeURIComponent(new URL(q.url, "http://x").pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.writeHead(404).end();
  r.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(r);
});
let browser, origin;
async function open(page, size, { kept = {}, quiet = true, before } = {}) {
  const c = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: true }), p = await c.newPage();
  p.problems = [];
  p.setDefaultTimeout(30000);
  p.on("pageerror", (e) => p.problems.push(String(e)));
  p.on("console", (m) => m.type() === "error" && !/favicon/.test(m.text() + m.location().url) && p.problems.push(m.text()));
  p.on("response", (r) => r.status() >= 400 && !/favicon/.test(r.url()) && p.problems.push(`${r.status()} ${r.url()}`));
  // Without the voice nothing waits for a sentence to end.
  await p.addInitScript((k) => { if (!localStorage.length) for (const [n, v] of Object.entries(k)) localStorage.setItem(n, JSON.stringify(v)); }, { "learn-path": MET, "learn-settings": { voice: !quiet }, ...kept });
  if (before) await p.addInitScript(before);
  await p.goto(origin + page);
  return p;
}
const shot = (p, name) => p.screenshot({ path: `${out}/${name}.png` });
const at = (road, key) => R.ROADS[road].findIndex(([k]) => k === key) + 1;
// Enough waits for a race of the day: the star is on the map.
const WAITS = { "learn-know": { "l:s": [0, 1, 2, "words:letters1", 0], "n:take5": [0, 1, 2, "numbers:take5", 0], "r:pan": [1, 1, 2, "words:read1", 0] } }; // Letters that need no recording: there is none here.
// Everything he can touch is on the screen, big enough, and nothing lies on another thing. What does not fit is told at the end, all of it at once. art: the pictures of the worlds.
async function fits(p, what, size, { least = 40, art = 44 } = {}) {
  const ok = (fine, say) => fine || p.problems.push(say);
  const l = await p.evaluate(([least, art]) => [...document.querySelectorAll("button, a")].filter((b) => { const r = b.getBoundingClientRect(), row = b.closest("#paints")?.getBoundingClientRect(); return b.checkVisibility() && !b.closest("[hidden]") && (!row || r.right < row.right + 2); }).map((b) => { const r = b.getBoundingClientRect(); return { name: b.getAttribute("aria-label") || b.id, wall: !!b.closest("#walls"), least: b.matches(".world, .thing") ? art : least, x: r.left, y: r.top, r: r.right, b: r.bottom }; }), [least, art]);
  assert.ok(l.length, `${what}: something to touch`);
  ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${what} ${size}: no sideways scrolling`);
  for (const [i, a] of l.entries()) {
    ok(a.x > -2 && a.y > -2 && a.r < size[0] + 2 && a.b < size[1] + 2, `${what} ${size}: ${a.name} is on the screen: ${JSON.stringify(a)}`);
    ok(a.r - a.x >= a.least && a.b - a.y >= a.least, `${what} ${size}: ${a.name} is big enough: ${Math.round(a.r - a.x)} × ${Math.round(a.b - a.y)}`);
    for (const c of l.slice(i + 1)) {
      const w = Math.min(a.r, c.r) - Math.max(a.x, c.x), h = Math.min(a.b, c.b) - Math.max(a.y, c.y), part = (w * h) / Math.min((a.r - a.x) * (a.b - a.y), (c.r - c.x) * (c.b - c.y));
      ok(w <= 1 || h <= 1 || part < (a.wall || c.wall ? 0.12 : 0.02), `${what} ${size}: ${a.name} lies on ${c.name}: ${Math.round(part * 100)}%`);
    }
  }
}
// The picture is not empty: many different colours in it.
async function drawn(p, what) {
  const png = await p.screenshot();
  assert.ok(png.length > 20000, `${what}: something is drawn (${png.length} bytes)`);
}
const asking = (p) => p.waitForFunction(() => runPage.mode === "end" || (runPage.mode === "run" && runPage.ride.phase === "ask" && runPage.ride.t > 0.4 && !document.getElementById("walls").hidden));
// A whole race with real touches on the walls; the second wall is touched wrongly first.
async function race(road, key, size, quiet) {
  const p = await open(road === "world" ? `/run.html?world=${key}` : `/run.html?road=${road}&run=${at(road, key)}&all`, size, { quiet });
  await p.waitForFunction(() => window.runPage?.ride);
  await p.evaluate(() => document.querySelector(".begin, #map .go")?.click());
  let wrong = false;
  for (let n = 0; n < 40; n++) {
    await asking(p);
    const now = await p.evaluate(() => ({ mode: runPage.mode, i: runPage.ride.i, right: runPage.run.qs[runPage.ride.i]?.right }));
    if (now.mode === "end") break;
    const miss = now.i === 1 && !wrong;
    if (n < 2 || miss) await shot(p, `${road}-${key}-${n}`);
    const box = await p.evaluate(([right, miss]) => { const b = [...document.querySelectorAll("#walls button")].find((x) => (x.wall === right) !== miss), r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [now.right, miss]);
    await p.touchscreen.tap(...box);
    if (miss) {
      wrong = true;
      await p.waitForFunction((i) => runPage.ride.dead[i].size === 1 && runPage.ride.phase === "ask", now.i);
      await p.waitForTimeout(2500);
      await shot(p, `${road}-${key}-help`);
    }
    else await p.waitForFunction((i) => runPage.mode === "end" || runPage.ride.i > i, now.i);
  }
  await p.waitForSelector("#done:not([hidden]) .go");
  await p.waitForTimeout(1600);
  const [s, lit] = await p.evaluate(() => [JSON.parse(localStorage.getItem("learn-run")), document.querySelectorAll("#done .on").length]);
  assert.ok(wrong && s.points >= 40 && lit >= 1 && lit < 3, `${JSON.stringify(s)}, ${lit} stars`);
  await fits(p, "the end", size);
  await shot(p, `${road}-${key}-end`);
  if (road === "world") { // Back in the album: what he found comes to life there.
    await p.locator("#done .go").click({ force: true }); // It swells and shrinks: he should see it.
    await p.waitForFunction(() => document.querySelectorAll(".thing.new").length > 4, null, { timeout: 20000 });
    await p.waitForFunction(() => !document.querySelector('.thing.shut:not([aria-label="Not found yet"])') && document.getAnimations().every((a) => a.playState !== "running" || a.effect.getTiming().iterations === Infinity), null, { timeout: 20000 }); // Until the last one has popped up.
    await fits(p, "the album", size);
    await shot(p, `${road}-${key}-album`);
  }
  assert.deepEqual(p.problems, []);
  await p.context().close();
}
const groups = {
  async map() {
    const p = await open("/run.html", SIZES[1], { kept: { "learn-run": { points: 700, runs: {}, toy: "rex" }, ...WAITS } });
    await p.waitForSelector("#map:not([hidden]) .road");
    assert.ok(await p.locator(".star").isVisible());
    for (const s of SIZES) {
      await p.setViewportSize({ width: s[0], height: s[1] });
      await p.waitForTimeout(700);
      await fits(p, "the map", s);
      p.problems.push(...(await p.evaluate(() => [...document.querySelectorAll(".road")].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => `${innerWidth} × ${innerHeight}: ${b.getAttribute("aria-label")} is wider than its card`))));
      await shot(p, `map-${s.join("x")}`);
    }
    await drawn(p, "the map");
    // Every race by name: a pale one opens when it is held.
    await p.locator('[aria-label="Every race"]').first().click();
    const far = p.locator(".runs button.shut").nth(6), box = await far.boundingBox();
    await shot(p, "map-every");
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await p.mouse.down();
    await p.waitForFunction(() => JSON.parse(localStorage.getItem("learn-run")).ahead?.numbers > 5);
    await p.mouse.up();
    await p.locator(".shutit").click();
    assert.deepEqual(p.problems, []);
    await p.context().close();
  },
  // Fourteen worlds, and the fullest of them: all in sight on every screen, each picture big enough for a small finger.
  async worlds() {
    const Worlds = require("../data/learn-worlds.js"), most = [...Worlds].sort((a, b) => b.words.length - a.words.length)[0], know = Object.fromEntries(Worlds.flatMap((w, i) => w.words.slice(0, i * 3)).flatMap((x, i) => [["h:" + x, [1, 1, 2, "world:farm", 0]], ...(i % 5 ? [] : [["r:" + x, [1, 1, 2, "", 0]]]), ...(i % 10 ? [] : [["s:" + x, [1, 1, 2, "", 0]]])]));
    const p = await open("/run.html", SIZES[1], { kept: { "learn-know": know } });
    await p.locator(".road").last().click();
    for (const what of ["worlds", "album"]) {
      if (what === "album") await p.locator(".world").nth(Worlds.indexOf(most)).click();
      for (const s of SIZES) {
        await p.setViewportSize({ width: s[0], height: s[1] });
        await p.waitForTimeout(500);
        await fits(p, what, s, { art: what === "worlds" ? 60 : 44 });
        await shot(p, `${what}-${s.join("x")}`);
      }
    }
    await p.locator("#home").click(); // Back to the worlds, and to the races.
    await p.locator("#home").click();
    assert.equal(await p.locator(".road").count(), 4);
    assert.deepEqual(p.problems, []);
    await p.context().close();
  },
  sea: () => race("world", "sea", [390, 844], true),
  numbers: () => race("numbers", "count5", [390, 844], false),
  // He builds 100, 10 and 1 with his finger, too few at first; then the number that is asked for.
  async load() {
    const p = await open(`/run.html?road=numbers&run=${at("numbers", "load1000")}&all`, [390, 844]);
    await p.waitForFunction(() => window.runPage?.ride);
    await p.evaluate(() => document.querySelector(".begin")?.click());
    await asking(p);
    const lies = () => p.evaluate(() => (runPage.run.qs[0].load || []).reduce((a, b) => a + b, 0)), n = await p.evaluate(() => runPage.run.qs[0].n), wall = p.locator("#walls button"), piece = (w) => p.locator(`#load .w${w}`);
    await wall.tap(); // Nothing is there yet.
    assert.equal(await p.evaluate(() => runPage.ride.phase), "ask");
    for (const w of [100, 10, 1]) await piece(w).tap();
    assert.equal(await lies(), 111);
    await p.waitForTimeout(700);
    await shot(p, "load-111");
    for (const left of [110, 100, 0]) { await p.locator("#load .undo").tap(); assert.equal(await lies(), left); }
    await piece(1).tap();
    await wall.tap();
    await p.waitForFunction(() => runPage.run.qs[0].tries === 1 && runPage.ride.phase === "ask");
    await p.waitForTimeout(1500);
    await shot(p, "load-again");
    await p.locator("#load .undo").tap();
    for (const [i, d] of [...String(n)].entries()) for (let k = 0; k < +d; k++) await piece([100, 10, 1][i]).tap();
    assert.equal(await lies(), n);
    await p.waitForTimeout(700);
    await shot(p, "load-there");
    await p.locator("#load .go").tap();
    await p.waitForFunction(() => runPage.ride.i === 1);
    assert.deepEqual(p.problems, []);
    await p.context().close();
  },
  words: () => race("words", "read1", [844, 390], true),
  spell: () => race("spell", "spell1", [768, 1024], true),
  // One wall of each new kind, on every screen.
  async sizes() {
    for (const [road, key] of [["numbers", "share"], ["numbers", "to10000"], ["numbers", "load10000"], ["words", "line2"], ["spell", "spell2"]]) {
      const p = await open(`/run.html?road=${road}&run=${at(road, key)}&all`, SIZES[1]);
      await p.waitForFunction(() => window.runPage?.ride);
      await p.evaluate(() => document.querySelector(".begin")?.click());
      await asking(p);
      for (const s of SIZES) {
        await p.setViewportSize({ width: s[0], height: s[1] });
        await p.waitForTimeout(900);
        await fits(p, `${road} ${key}`, s);
        await shot(p, `ask-${key}-${s.join("x")}`);
      }
      assert.deepEqual(p.problems, []);
      await p.context().close();
    }
  },
  async garage() {
    const p = await open("/garage.html", [844, 390], { quiet: false, kept: { "learn-run": { points: 9000, runs: {}, toy: "max" } } });
    await p.waitForFunction(() => window.garagePage?.yard && document.getElementById("veil").classList.contains("off"));
    await p.waitForTimeout(700);
    // A finger on the ground: he goes there.
    const from = await p.evaluate(() => [garagePage.yard.x, garagePage.yard.z]);
    await p.touchscreen.tap(420, 150);
    await p.waitForTimeout(1500);
    const to = await p.evaluate(() => [garagePage.yard.x, garagePage.yard.z]);
    assert.ok(Math.hypot(to[0] - from[0], to[1] - from[1]) > 2, `he drives: ${from} ${to}`);
    await shot(p, "garage-drive");
    // The lever: half way he stays half way; let go, he goes on.
    const k = await p.locator("#change").boundingBox(), x = k.x + k.width / 2, y = k.y + k.height / 2, long = await p.evaluate(() => document.getElementById("lever").clientHeight - document.getElementById("change").clientHeight);
    await p.mouse.move(x, y);
    await p.mouse.down();
    for (let i = 1; i <= 8; i++) { await p.mouse.move(x, y - (long * 0.6 * i) / 8); await p.waitForTimeout(60); }
    await p.waitForTimeout(700);
    const half = await p.evaluate(() => garagePage.toy.m), knob = await p.locator("#change").boundingBox();
    assert.ok(half > 0.4 && half < 0.8, `half way: ${half}`);
    assert.ok(k.y - knob.y > long * 0.35, "the knob goes with his finger");
    await shot(p, "garage-half");
    await p.mouse.up();
    await p.waitForFunction(() => garagePage.toy.m === 1);
    await p.waitForTimeout(1800);
    await shot(p, "garage-stands");
    await p.locator("#change").click();
    await p.waitForFunction(() => garagePage.toy.m === 0);
    // Every toy he has, and another place.
    for (const name of await p.locator("#toys .toy:not(.shut)").evaluateAll((l) => l.map((b) => b.getAttribute("aria-label")))) {
      const b = p.locator(`#toys [aria-label="${name}"]`);
      if ((await b.getAttribute("aria-pressed")) !== "true") await b.click();
      await p.waitForTimeout(500);
      await p.locator("#change").click();
      await p.waitForTimeout(2600);
      await shot(p, `garage-${name}`);
    }
    await p.locator("#place").click();
    await p.waitForTimeout(1200);
    const f = await p.evaluate(() => garagePage.frames);
    await p.waitForTimeout(1000);
    console.log("pictures in a second:", (await p.evaluate(() => garagePage.frames)) - f);
    await drawn(p, "the field");
    assert.deepEqual(p.problems, []);
    await p.context().close();
  },
  async garageSizes() {
    const p = await open("/garage.html", SIZES[1], { kept: { "learn-run": { points: 9000, runs: {}, toy: "dragon" } } });
    await p.waitForFunction(() => window.garagePage?.yard && document.getElementById("veil").classList.contains("off"));
    for (const s of SIZES) {
      await p.setViewportSize({ width: s[0], height: s[1] });
      await p.waitForTimeout(900);
      await fits(p, "the garage", s, { least: 34 });
      await shot(p, `garage-${s.join("x")}`);
    }
    assert.deepEqual(p.problems, []);
    await p.context().close();
  },
  // A browser that can not draw in 3D says so, and the way home stays.
  async noGraphics() {
    for (const page of ["/run.html", "/garage.html"]) {
      const p = await open(page, SIZES[1], { before: () => { HTMLCanvasElement.prototype.getContext = () => null; } });
      await p.waitForSelector("#sorry:not([hidden])");
      assert.ok(await p.locator("#home").isVisible());
      assert.deepEqual(p.problems.filter((x) => !/WebGL/i.test(x)), []);
      await p.context().close();
    }
  },
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  await new Promise((d) => server.listen(0, "127.0.0.1", d));
  origin = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ["--use-angle=metal", "--autoplay-policy=no-user-gesture-required"] });
  let bad = 0;
  for (const g of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(groups)) {
    const t = Date.now();
    try { await groups[g](); console.log("PASS", g, Math.round((Date.now() - t) / 1000) + "s"); } catch (e) {
      bad++;
      console.log("FAIL", g, String(e.stack).slice(0, 700));
      for (const c of browser.contexts()) { for (const p of c.pages()) await shot(p, `fail-${g}`).catch(() => {}); await c.close(); }
    }
  }
  await browser.close();
  server.close();
  process.exitCode = bad ? 1 : 0;
})();
