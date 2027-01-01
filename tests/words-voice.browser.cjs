/* Run with Playwright installed, or set PLAYWRIGHT_MODULE. Real MP3 playback in Chromium and Firefox. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { chromium, firefox, webkit } = require(
  process.env.PLAYWRIGHT_MODULE || "playwright",
);
const root = path.resolve(__dirname, "..");
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split("?")[0]));
  if (!file.startsWith(root + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404).end();
      return;
    }
    res.setHeader(
      "Content-Type",
      {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".mp3": "audio/mpeg",
        ".json": "application/json",
      }[path.extname(file)] || "application/octet-stream",
    );
    res.end(data);
  });
});
let browser;
function nativeFixture() {
  const synth = new EventTarget();
  let voices = [];
  window.__speech = {
    calls: [],
    active: null,
    setVoices(list) {
      voices = list;
      synth.dispatchEvent(new Event("voiceschanged"));
    },
  };
  synth.getVoices = () => voices;
  synth.cancel = () => {
    const old = window.__speech.active;
    window.__speech.active = null;
    old?.onerror?.({ error: "canceled" });
  };
  synth.speak = (u) => {
    window.__speech.active = u;
    window.__speech.calls.push({
      text: u.text,
      name: u.voice?.name,
      rate: u.rate,
    });
  };
  synth.resume = () => {};
  Object.defineProperty(window, "speechSynthesis", {
    value: synth,
    configurable: true,
  });
  Object.defineProperty(window, "SpeechSynthesisUtterance", {
    value: class {
      constructor(text) {
        this.text = text;
      }
    },
    configurable: true,
  });
}
(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const origin =
    process.env.WORD_VOICE_ORIGIN ||
    `http://127.0.0.1:${server.address().port}`;
  const route = process.env.WORD_VOICE_ORIGIN ? "/words?all" : "/words.html?all";
  for (const [name, type] of [
    ["Chrome", chromium],
    ["Firefox", firefox],
    ["Safari engine", webkit],
  ]) {
    if (
      process.env.WORD_VOICE_BROWSERS &&
      !process.env.WORD_VOICE_BROWSERS.split(",").includes(name)
    )
      continue;
    const args =
      name === "Chrome"
        ? ["--single-process", "--no-zygote", "--disable-gpu"]
        : [];
    if (process.env.WORD_VOICE_ORIGIN && name === "Chrome")
      args.push(
        "--host-resolver-rules=MAP opencode-play.vercel.app 64.29.17.195",
      );
    browser = await type.launch({ headless: true, args });
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    await context.addInitScript(nativeFixture);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    // The full Words suite checks the real GPU scene. Here isolate cross-browser audio.
    await page.route("**/words-scene.js", (r) =>
      r.fulfill({ contentType: "text/javascript", body: "" }),
    );
    await page.goto(origin + route);
    await page.waitForFunction(
      () => window.WordRocketVoicePack && window.WordRocketVoice,
    );
    const tile = (letter) =>
      page
        .locator(`#choices button[data-value="${letter}"]:not(:disabled)`)
        .first();
    assert.equal(
      await page.evaluate(() => WordRocketVoice.active),
      false,
      "arrival stays quiet",
    );
    assert.equal(
      await page.locator("#audioNote").isVisible(),
      false,
      "no false no-voice warning",
    );
    await page.locator("#hear").click();
    await page.waitForFunction(
      () => document.querySelector("#hearLabel").textContent === "Stop audio",
    );
    await page.waitForFunction(() => !WordRocketVoice.active, null, {
      timeout: 15000,
    });
    assert.equal(
      await page.evaluate(() => window.__speech.calls.length),
      0,
      "included voice needs no native speech",
    );
    assert.equal(
      await page.locator("#audioNote").isVisible(),
      false,
      "MP3 completes without a fallback error",
    );
    await tile("C").click();
    assert.equal(
      await page.evaluate(() => WordRocketVoice.source),
      "Rocket · Warm",
    );
    await tile("A").click();
    await tile("T").click();
    assert.equal(
      await page.evaluate(() => WordRocketVoice.active),
      true,
      "completion starts the final letter before reading the word",
    );
    await page.locator("#openSettings").click();
    assert.match(
      await page.locator("#voiceStatus").textContent(),
      /no English device voices/,
    );
    assert.equal(await page.locator("#voiceSelect option").count(), 3);
    await page.locator("#voiceSelect").selectOption("rocket-bright");
    await page.locator("#previewVoice").click();
    assert.equal(await page.locator("#previewVoice").textContent(), "Stop");
    await page.waitForFunction(() => !WordRocketVoice.active, null, {
      timeout: 15000,
    });
    assert.equal(await page.locator("#audioNote").isVisible(), false);
    await page.locator("#slowVoice").check();
    // Observe the real media element while keeping normal playback and promises.
    await page.evaluate(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (...args) {
        window.__media = this;
        return play.apply(this, args);
      };
    });
    await page.locator("#previewVoice").click();
    await page.waitForFunction(() => window.__media.currentTime > 0.08);
    assert.equal(
      await page.evaluate(() => __media.playbackRate),
      0.8,
      "slow voice applies to the real clip",
    );
    await page.locator("#settingsDialog [data-close]").click();
    assert.equal(
      await page.evaluate(() => __media.paused && !WordRocketVoice.active),
      true,
      "closing a preview cancels it",
    );
    await page.locator("#openSettings").click();
    await page.evaluate(() =>
      __speech.setVoices([
        {
          name: "Boing",
          lang: "en-US",
          localService: true,
          voiceURI: "novelty",
        },
        { name: "French", lang: "fr-FR", voiceURI: "fr" },
        {
          name: "English Basic",
          lang: "en-US",
          localService: true,
          voiceURI: "basic",
        },
        {
          name: "Samantha Enhanced",
          lang: "en-US",
          localService: true,
          voiceURI: "enhanced",
        },
        {
          name: "Google US English",
          lang: "en-US",
          localService: false,
          voiceURI: "google",
        },
      ]),
    );
    assert.match(
      await page.locator("#voiceStatus").textContent(),
      /4 English device voices/,
      "late voice loading updates the list",
    );
    assert.equal(
      await page.locator("#voiceSelect").inputValue(),
      "rocket-bright",
      "late native list preserves the chosen pack",
    );
    assert.equal(
      await page.locator('#voiceSelect option[value="native:fr"]').count(),
      0,
    );
    await page.locator("#voiceSelect").selectOption("native:auto");
    await page.locator("#previewVoice").click();
    assert.match(
      await page.evaluate(() => __speech.calls.at(-1).name),
      /Enhanced|Google/,
      "quality beats novelty",
    );
    const chosen = await page.evaluate(() => __speech.calls.at(-1).name);
    await page.evaluate(() => (window.__old = __speech.active));
    await page.locator("#previewVoice").click();
    assert.equal(
      await page.evaluate(() => __speech.active),
      null,
      "preview stop cancels device speech",
    );
    await page.locator("#voiceSelect").selectOption("native:basic");
    await page.locator("#previewVoice").click();
    assert.equal(
      await page.evaluate(() => __speech.calls.at(-1).name),
      "English Basic",
      "explicit native preference wins",
    );
    await page.evaluate(() => __old.onend());
    assert.equal(
      await page.locator("#previewVoice").textContent(),
      "Stop",
      "stale callback cannot finish another voice",
    );
    await page.locator("#settingsDialog [data-close]").click();
    await page.reload();
    await page.locator("#openSettings").click();
    assert.equal(
      await page.locator("#voiceSelect").inputValue(),
      "native:basic",
      "selection persists while device voices are missing",
    );
    await page.locator("#voiceSelect").selectOption("rocket-warm");
    await page.locator("#slowVoice").uncheck();
    await page.locator("#settingsDialog [data-close]").click();
    await page.locator("#chooseWord").click();
    await page.getByRole("button", { name: /Spell CAT/ }).click();
    await page.evaluate(() =>
      __speech.setVoices([
        {
          name: "English Basic",
          lang: "en-US",
          localService: true,
          voiceURI: "basic",
        },
      ]),
    );
    await page.route("**/audio/words/**/*.mp3", (r) =>
      r.fulfill({ status: 404, body: "" }),
    );
    await page.locator("#hear").click();
    await page.waitForFunction(() => __speech.calls.length > 0);
    assert.equal(
      await page.evaluate(() => __speech.calls.at(-1).text),
      "cat.",
      "missing clip falls back to a device voice",
    );
    await page.locator("#hear").click();
    // A delayed broken clip cannot speak after a new activity or completion.
    let release;
    await page.unroute("**/audio/words/**/*.mp3");
    await page.route("**/audio/words/**/*.mp3", async (r) => {
      await new Promise((resolve) => (release = resolve));
      try {
        await r.fulfill({ status: 404, body: "" });
      } catch (_) {}
    });
    await page.locator("#hear").click();
    await page.waitForFunction(() => WordRocketVoice.active);
    while (!release) await new Promise((r) => setTimeout(r, 10));
    const calls = await page.evaluate(() => __speech.calls.length);
    await page.locator("#openActivities").click();
    release();
    await page.waitForTimeout(100);
    assert.equal(
      await page.evaluate(() => __speech.calls.length),
      calls,
      "canceled download cannot launch fallback speech",
    );
    assert.equal(await page.evaluate(() => WordRocketVoice.active), false);
    await page.locator("#activityDialog [data-close]").click();
    await page.unroute("**/audio/words/**/*.mp3");
    await page.locator("#openSettings").click();
    for (const viewport of [
      { width: 320, height: 568 },
      { width: 568, height: 320 },
      { width: 1280, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.locator("#voiceSelect").scrollIntoViewIfNeeded();
      const boxes = await page
        .locator("#voiceSelect, #previewVoice")
        .evaluateAll((es) =>
          es.map((e) => {
            const b = e.getBoundingClientRect();
            return { x: b.x, right: b.right, height: b.height };
          }),
        );
      assert.ok(
        boxes.every(
          (b) => b.x >= 0 && b.right <= viewport.width && b.height >= 44,
        ),
        "native voice controls fit the viewport",
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
      );
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator("#voiceSelect").scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `/tmp/words-voice-${name.replace(/ /g, "-")}.png`,
    });
    await page.addInitScript(() => {
      Object.defineProperty(window, "speechSynthesis", {
        value: undefined,
        configurable: true,
      });
      Object.defineProperty(window, "SpeechSynthesisUtterance", {
        value: undefined,
        configurable: true,
      });
    });
    await page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem("word-rocket-settings"));
      saved.voiceSource = "broken saved choice";
      localStorage.setItem("word-rocket-settings", JSON.stringify(saved));
    });
    await page.reload();
    await page.locator("#openSettings").click();
    assert.equal(
      await page.locator("#voiceSelect").inputValue(),
      "rocket-warm",
      "a corrupt saved voice returns to the included default",
    );
    await page.locator("#settingsDialog [data-close]").click();
    await page.locator("#hear").click();
    await page.waitForFunction(() => WordRocketVoice.active);
    await page.waitForFunction(() => !WordRocketVoice.active, null, {
      timeout: 15000,
    });
    assert.equal(
      await page.locator("#audioNote").isVisible(),
      false,
      "the pack works when the entire speech API is absent",
    );
    await page.locator("#chooseWord").click();
    await page.getByRole("button", { name: "Spell AURY", exact: true }).click();
    await page.locator("#hear").click();
    assert.match(
      await page.locator("#audioNote").textContent(),
      /Custom names need an English device voice/,
    );
    assert.equal(await page.evaluate(() => WordRocketVoice.active), false);
    await tile("A").click();
    assert.equal(
      await page.evaluate(() => WordRocketVoice.source),
      "Rocket · Warm",
      "custom names still have recorded letter names without native speech",
    );
    await page.locator("#openSettings").click();
    assert.deepEqual(errors, []);
    console.log(
      `PASS ${name}: real included MP3 playback, letters, preview, slow voice, cancellation, delayed native voices, selection, fallback, and responsive controls (${chosen}).`,
    );
    await context.close();
    await browser.close();
    browser = null;
  }
  // Decode every shipped recording. A quiet/broken/invalid clip cannot hide behind a mocked voice.
  browser = await chromium.launch({
    headless: true,
    args: ["--single-process", "--no-zygote", "--disable-gpu"],
  });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/words.html?all`);
  const decoded = await page.evaluate(async () => {
    const ac = new AudioContext();
    const pack = WordRocketVoicePack;
    let count = 0;
    for (const p of pack.packs)
      for (const [key, clip] of Object.entries(pack.clips)) {
        const res = await fetch(`audio/words/${p.id}/${clip}.mp3`);
        if (!res.ok) throw Error(key + ": missing");
        const data = await ac.decodeAudioData(await res.arrayBuffer());
        const samples = data.getChannelData(0);
        let power = 0,
          peak = 0;
        for (const x of samples) {
          power += x * x;
          peak = Math.max(peak, Math.abs(x));
        }
        if (
          data.duration < 0.15 ||
          Math.sqrt(power / samples.length) < 0.004 ||
          peak > 0.98
        )
          throw Error(key + ": silence, clipping, or truncated audio");
        count++;
      }
    await ac.close();
    return count;
  });
  assert.ok(decoded > 400);
  console.log(
    `PASS ${decoded} MP3 recordings decode, contain speech, and stay below clipping.`,
  );
  await ctx.close();
  await browser.close();
  browser = null;
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    server.close();
  });
