/* node tests/plays/offline.cjs <packaged site> [chromium|webkit] [previous packaged site]
   Shut the server off as well as the browser network. Never visit the games online first. */
const assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const [site, engine = "chromium", previous] = process.argv.slice(2);
const pw = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const version = (dir) => fs.readFileSync(path.resolve(dir, "index.html"), "utf8").match(/<base href="([^"]+)"/)[1];
(async () => {
  const { serve } = await import("../../scripts/next-serve.mjs");
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "offline-")), pointer = path.join(folder, "site");
  let down = false, cut = false, browser;
  fs.writeFileSync(pointer, path.resolve(previous || site));
  const server = serve("@" + pointer, { shut: (url) => down || (cut && url === "/") }).listen(0, "127.0.0.1");
  try {
    await new Promise((resolve) => server.once("listening", resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    browser = await pw[engine].launch({ headless: true, ...(engine === "chromium" ? { args: ["--use-angle=metal", "--enable-gpu", "--mute-audio"] } : {}) });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const status = (part) => page.waitForFunction((part) => document.getElementById("offlined")?.textContent.includes(part), part, { timeout: 150000 });
    await page.goto(base + "/grownups#offline");
    await status("Ready to play offline");
    assert.ok(await page.locator("#offline").isVisible());
    await page.evaluate(() => localStorage.setItem("kid-stars", "37"));
    if (previous) {
      assert.notEqual(version(previous), version(site));
      cut = true;
      fs.writeFileSync(pointer, path.resolve(site));
      await page.locator("#update").click();
      await status("stopped");
      assert.ok((await page.evaluate(() => fetch("/").then((r) => r.text()))).includes(version(previous)));
      cut = false;
      await page.getByRole("button", { name: "Try again" }).click();
      await status("update is ready");
      assert.equal(await page.evaluate(() => document.baseURI), base + version(previous) + "grownups/");
      await page.locator("#play-update").click();
      await page.waitForFunction(() => document.documentElement.dataset.ready === "home");
      assert.equal(await page.evaluate(() => document.baseURI), base + version(site));
    }
    await page.close();
    down = true;
    await ctx.setOffline(true);
    const game = await ctx.newPage();
    game.on("pageerror", (e) => errors.push(e.message));
    await game.goto(base + "/run.html");
    await game.waitForFunction(() => document.documentElement.dataset.ready === "race");
    const [x, y] = await game.evaluate(() => runPage.him());
    await game.touchscreen.tap(x, y);
    await game.waitForFunction(() => window.runPage?.mode === "run");
    const played = await game.evaluate(async () => {
      const audio = new AudioContext();
      try {
        const clips = ["/audio/path/sit.mp3", ...Object.values(LearnVoice.clips).slice(0, 2).map((id) => "/audio/learn/voice/" + id + ".mp3")];
        for (const url of clips) {
          const r = await fetch(url);
          if (!r.ok || !(await audio.decodeAudioData(await r.arrayBuffer())).duration) return false;
        }
        const part = await fetch(clips[0], { headers: { Range: "bytes=0-31" } });
        return part.status === 206 && (await part.arrayBuffer()).byteLength === 32;
      } finally { await audio.close(); }
    });
    assert.ok(played);
    await game.locator(".way-home").click();
    await game.waitForFunction(() => window.app?.id === "home" && !app.stage.iris.mesh.visible);
    assert.equal(await game.evaluate(() => localStorage.getItem("kid-stars")), "37");
    await game.evaluate(() => app.go("marbles"));
    await game.waitForFunction(() => window.app?.id === "marbles" && !app.stage.iris.mesh.visible);
    assert.deepEqual(errors, []);
    console.log(engine, "offline launch, race, audio, home, progress and Marbles passed" + (previous ? " after an interrupted update and retry" : ""));
  } finally {
    await browser?.close();
    server.closeAllConnections(); server.close();
    fs.rmSync(folder, { recursive: true, force: true });
  }
})().catch((e) => { console.error(e); process.exitCode = 1; });
