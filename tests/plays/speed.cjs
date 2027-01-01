/* How fast every screen is, in a real browser: from nothing to the first picture, from home into every game, and how evenly the pictures come while he plays.
   node tests/plays/speed.cjs <site folder> [webkit|chromium] [wide high] [--pictures folder]     PLAYWRIGHT_MODULE as in the other browser tests; the folder comes from scripts/next-release.mjs.
   The limits stand here and count: best of three, because this computer has other things to do. Exit code 1 when one is broken. ONLY=ship,plane: only these. SLOW=4 (chromium): as on a device that thinks four times slower, for games and opening. */
const path = require("node:path"), fs = require("node:fs"), pw = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const LIMITS = { first: 1000, open: 700, frame: 18.5, late: 5 }; // ms to the first picture; ms from the touch at home to the game; ms between two pictures (60 a second are 16.7); how many of 100 pictures may come more than 8 ms late.
const args = process.argv.slice(2), pictures = args.includes("--pictures") ? args.splice(args.indexOf("--pictures"), 2)[1] : null, [site, engine = "chromium", w = "820", h = "1180"] = args, only = process.env.ONLY?.split(",");
(async () => {
  const { serve } = await import(path.resolve(__dirname, "../../scripts/next-serve.mjs")), { GAMES } = await import(path.resolve(__dirname, "../../next/games.js")), server = serve(site).listen(0, "127.0.0.1"); await new Promise((r) => server.once("listening", r));
  const at = `http://localhost:${server.address().port}/`, browser = await pw[engine].launch({ headless: true, ...(engine === "chromium" ? { args: ["--use-angle=metal", "--enable-gpu", "--mute-audio"] } : {}) }), bad = [], errors = [];
  const visit = async () => { const c = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +w < 500 ? 3 : 2, hasTouch: true, isMobile: engine === "webkit" || undefined }), page = await c.newPage(); page.on("pageerror", (e) => errors.push(String(e.stack || e).slice(0, 300))); page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200))); await page.addInitScript(() => { addEventListener("opened", () => requestAnimationFrame(() => setTimeout(() => { window.first ??= performance.now(); }))); }); await page.goto(at); await page.waitForFunction(() => window.first, null, { timeout: 30000 }); if (process.env.SLOW && engine === "chromium") await (await c.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: +process.env.SLOW }); return page; };
  try {
    const firsts = []; let page; for (let i = 0; i < 3; i++) { if (page) await page.context().close(); page = await visit(); firsts.push(Math.round(await page.evaluate(() => window.first))); } const first = Math.min(...firsts); console.log(`${engine} ${w} × ${h}: first picture ${firsts.join(", ")} ms`); if (first > LIMITS.first) bad.push(`first picture ${first} ms`);
    if (pictures) fs.mkdirSync(pictures, { recursive: true });
    const beat = (ms) => page.evaluate((ms) => new Promise((yes) => { const l = []; let was = performance.now(), end = was + ms; const f = (t) => { const n = performance.now(); l.push(n - was); was = n; n < end ? requestAnimationFrame(f) : yes(l.slice(3)); }; requestAnimationFrame(f); }), ms);
    const even = (l) => ({ mean: l.reduce((a, b) => a + b, 0) / l.length, late: (100 * l.filter((x) => x > 25).length) / l.length, worst: Math.max(...l) });
    for (const id of ["home", ...Object.keys(GAMES)]) {
      if (only && !only.includes(id)) continue;
      let open = 1e9, best = { mean: 1e9, late: 100, worst: 1e9 };
      for (let k = 0; k < 3 && (open > LIMITS.open || best.mean > LIMITS.frame || best.late > LIMITS.late); k++) {
        if (id !== "home") { await page.evaluate(() => (app.id === "home" ? 0 : app.go("home"))); await page.waitForTimeout(1200); open = Math.min(open, await page.evaluate((id) => new Promise((yes) => { const t = performance.now(); setTimeout(() => yes(1e4), 1e4); addEventListener("opened", () => requestAnimationFrame(() => setTimeout(() => yes(performance.now() - t))), { once: true }); app.go(id); }), id)); } else open = 0;
        if (open >= 1e4) break; // It does not open at all.
        await page.waitForTimeout(1500); const b = even(await beat(2500)); if (b.mean < best.mean || b.late < best.late) best = b;
      }
      if (open >= 1e4) { console.log(`${id.padEnd(9)} does not open`); bad.push(`${id} does not open`); await page.context().close(); page = await visit(); continue; }
      if (pictures) await page.screenshot({ path: path.join(pictures, `${engine}-${w}-${id}.png`) });
      console.log(`${id.padEnd(9)} open ${String(Math.round(open)).padStart(4)} ms   ${(1000 / best.mean).toFixed(0).padStart(3)} pictures a second, ${best.late.toFixed(1).padStart(4)} % late, longest ${best.worst.toFixed(0)} ms`);
      if (open > LIMITS.open) bad.push(`${id} opens after ${Math.round(open)} ms`); if (best.mean > LIMITS.frame || best.late > LIMITS.late) bad.push(`${id} is not even: ${best.mean.toFixed(1)} ms a picture, ${best.late.toFixed(1)} % late`);
    }
  } finally { await browser.close(); server.closeAllConnections?.(); server.close(); }
  for (const e of new Set(errors)) console.log("ERROR", e); console.log(bad.length || errors.length ? "TOO SLOW OR BROKEN: " + bad.join("; ") : "FAST ENOUGH"); process.exit(bad.length || errors.length ? 1 : 0);
})().catch((e) => { console.log("FAILED", e.stack.slice(0, 500)); process.exit(1); });
