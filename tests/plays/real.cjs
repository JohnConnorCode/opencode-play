/* The same plays as without a browser, in a real one: real drawing, real touch events, real sounds, the memory of the graphics card.
   PLAYWRIGHT_MODULE=… node tests/plays/real.cjs <folder for pictures and words> <webkit|chromium> <wide> <high> game:play[:KEY=value,KEY=value] …
   For example: node tests/plays/real.cjs out webkit 390 664 bridge:bridge-first workshop:workshop-first:LEVEL=4
   One line for each play: what broke, how long it thought for the slowest picture, how loud it got, whether anything stays behind on the graphics card. Exit code 1 when something broke. */
const fs = require("node:fs"), http = require("node:http"), path = require("node:path"), pw = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const [out, engine, w, h, ...jobs] = process.argv.slice(2), root = path.resolve(__dirname, "../.."), LONG = 500e3;
const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript", mjs: "text/javascript", css: "text/css", json: "application/json", mp3: "audio/mpeg", svg: "image/svg+xml", png: "image/png", woff2: "font/woff2" };
const server = http.createServer((q, r) => { if (q.url === "/favicon.ico") return void r.writeHead(204).end(); const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root + path.sep) || /\/\./.test(f.slice(root.length)) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return void r.writeHead(404).end(); r.writeHead(200, { "content-type": TYPES[path.extname(f).slice(1)] || "application/octet-stream", "cache-control": "no-store" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((f) => server.listen(0, "127.0.0.1", f)); fs.mkdirSync(out, { recursive: true });
  const at = `http://localhost:${server.address().port}/next/index.html`, browser = await pw[engine].launch({ headless: true, ...(engine === "chromium" ? { args: ["--use-angle=metal", "--enable-gpu", "--mute-audio"] } : {}) }); let broken = 0; const silent = new Set();
  try {
    for (const job of jobs) {
      const [game, play, set = ""] = job.split(":"), env = Object.fromEntries(set.split(",").filter(Boolean).map((x) => x.split("="))), bad = [], t0 = Date.now(), c = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: true }), page = await c.newPage(), name = `${engine}-${w}-${job.replace(/[^\w=-]+/g, "-")}`;
      page.on("pageerror", (e) => bad.push(String(e.stack || e).slice(0, 400))); page.on("console", (m) => m.type() === "error" && bad.push(m.text().slice(0, 300))); page.on("response", (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url().slice(21)}`));
      let r = null;
      try {
        await page.addInitScript(() => addEventListener("opened", () => (window.stands = true))); await page.goto(at); await page.waitForFunction(() => window.stands, null, { timeout: 30000 });
        // One true touch, on a pane of glass before the app: from then on the browser lets it be heard.
        await page.evaluate(() => { const d = document.createElement("div"); d.id = "pane"; d.style.cssText = "position:fixed;inset:0;z-index:99"; document.body.append(d); }); await page.touchscreen.tap(w / 2, h / 2); await page.waitForTimeout(300); await page.evaluate(() => document.getElementById("pane").remove());
        r = await Promise.race([page.evaluate(async ([file, game, env]) => (await import("/tests/plays/in-page.mjs")).play(file, game, env), [`./${play}.mjs`, game, env]), new Promise((_, no) => setTimeout(() => no(new Error(`not finished after ${LONG / 1000} seconds`)), LONG))]);
      } catch (e) { bad.push(String(e.message).slice(0, 400)); await page.screenshot({ path: path.join(out, name + "-stuck.png") }).catch(() => {}); }
      if (r) { bad.push(...r.bad); for (const x of r.silent) silent.add(x); fs.writeFileSync(path.join(out, name + ".txt"), r.log.join("\n") + "\n"); r.pictures.forEach(([n, list], i) => list.forEach((d, k) => d.startsWith?.("data:") && fs.writeFileSync(path.join(out, `${name}-${String(i + 1).padStart(2, "0")}-${n.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}${list.length > 1 ? "-" + (k + 1) : ""}.jpg`), Buffer.from(d.split(",")[1], "base64")))); if (/BAD|FAILED|TOUCH OUTSIDE|NO SUCH/.test(r.log.join("\n"))) bad.push(...r.log.filter((x) => /BAD|FAILED|TOUCH OUTSIDE|NO SUCH/.test(x)).slice(0, 5)); }
      broken += !!bad.length;
      console.log(`${bad.length ? "BROKEN" : "fine  "} ${job.padEnd(34)} ${r ? `${Math.round(r.seconds)} s of play in ${Math.round((Date.now() - t0) / 1000)} s, slowest ${r.slow.toFixed(0)} ms, loudest ${r.peak.toFixed(2)}, shapes ${r.before.geometries} → ${r.after.geometries} → ${r.again.geometries}, textures ${r.before.textures} → ${r.after.textures} → ${r.again.textures}, programs ${r.after.programs}${r.heap ? `, ${Math.round(r.heap / 1e6)} MB` : ""}` : "no answer"}`); for (const b of new Set(bad)) console.log("   ", b.replace(/\n/g, "\n    ")); if (r && r.again.geometries > r.after.geometries) console.log("    left behind on the graphics card after a second visit:", [...new Set(r.left)].slice(0, 12).join(" | ")); if (r?.stops.length) console.log("    stops:", r.stops.slice(0, 8).join(", ")); if (r) fs.writeFileSync(path.join(out, name + "-programs.txt"), r.kinds.join("\n") + "\n");
      await c.close();
    }
  } finally { await browser.close(); server.closeAllConnections(); server.close(); }
  if (silent.size) console.log("no voice yet:", [...silent].join(" | ")); process.exit(broken ? 1 : 0);
})().catch((e) => { console.log("FAILED", e.stack.slice(0, 500)); process.exit(1); });
