/* Real Body MP3s, no device voices, saved preferences, interruption and failure recovery. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, "..");
const artifacts = process.env.BODY_VOICE_ARTIFACTS || "/tmp/body-voice-qa";
fs.mkdirSync(artifacts, { recursive: true });
const server = http.createServer((request, response) => {
  let pathname = decodeURIComponent(request.url.split("?")[0]);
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
        ".mp3": "audio/mpeg",
      }[path.extname(file)] || "application/octet-stream",
    );
    response.end(data);
  });
});
let browser;
(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin =
    process.env.BODY_VOICE_ORIGIN ||
    `http://127.0.0.1:${server.address().port}`;
  const catalog = JSON.parse(
    execFileSync(
      "python3",
      ["scripts/build-body-voices.py", "--catalog-only"],
      { cwd: root },
    ),
  );
  const metadata = JSON.parse(
    fs.readFileSync(path.join(root, "audio/body/manifest.json")),
  );
  assert.equal(catalog.parts, 13);
  assert.deepEqual(
    Object.keys(metadata.clips).sort(),
    Object.keys(catalog.catalog).sort(),
    "All live lesson text has a recording",
  );
  browser = await chromium.launch({
    headless: true,
    args: [
      "--single-process",
      "--no-zygote",
      "--disable-gpu",
      ...(process.env.BODY_VOICE_ORIGIN
        ? ["--host-resolver-rules=MAP opencode-play.vercel.app 64.29.17.195"]
        : []),
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  await context.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      if (this.id === "bodyCanvas" && type.includes("webgl")) return null;
      return getContext.call(this, type, ...rest);
    };
    const Base = window.Audio;
    window.__plays = 0;
    window.Audio = function (...args) {
      const media = new Base(...args),
        play = media.play.bind(media);
      media.play = () => {
        __plays++;
        return play();
      };
      window.__media = media;
      return media;
    };
    if (location.search.includes("no-speech")) {
      Object.defineProperty(window, "speechSynthesis", {
        configurable: true,
        value: undefined,
      });
      Object.defineProperty(window, "SpeechSynthesisUtterance", {
        configurable: true,
        value: undefined,
      });
      return;
    }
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
      const old = __speech.active;
      __speech.active = null;
      old?.onerror?.({ error: "canceled" });
    };
    synth.speak = (utterance) => {
      __speech.calls.push(utterance);
      __speech.active = utterance;
    };
    synth.resume = () => {};
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: synth,
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: class {
        constructor(text) {
          this.text = text;
        }
      },
    });
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const load = async (query = "") => {
    await page.goto(`${origin}/body.html${query}`);
    await page.waitForFunction(() => window.BodyExplorer);
  };
  const playing = () =>
    page.waitForFunction(
      () => window.__media?.currentTime > 0.03 && !__media.paused,
    );
  const quiet = async () =>
    assert.equal(
      await page.evaluate(
        () => !SpaceSpeech.active && (!window.__media || __media.paused),
      ),
      true,
    );
  await load();
  assert.equal(await page.evaluate(() => __plays), 0, "Arrival is quiet");
  assert.equal(await page.locator("#hearGuide").isDisabled(), false);
  await page.locator("#hearGuide").click();
  await playing();
  assert.equal(await page.evaluate(() => WordRocketVoice.source), "Warm");
  assert.equal(await page.evaluate(() => __speech.calls.length), 0);
  await page.evaluate(() => {
    window.__oldEnd = __media.onended;
  });
  await page.locator("#hearGuide").click();
  await quiet();
  await page.locator(".body-voice-settings summary").click();
  await page.locator("#bodyVoice").selectOption("body-bright");
  await page.locator("#bodySlowVoice").check();
  await page.locator(".body-voice-settings summary").click();
  await page.locator("#hearGuide").click();
  await playing();
  assert.equal(await page.evaluate(() => WordRocketVoice.source), "Bright");
  assert.equal(await page.evaluate(() => __media.playbackRate), 0.8);
  await page.evaluate(() => __oldEnd());
  assert.equal(
    await page.evaluate(() => SpaceSpeech.active),
    true,
    "A stale completion cannot finish new audio",
  );
  await page.locator("#organRibbon [data-part=lungs]").click();
  await quiet();
  await page.locator("#experimentAction").click();
  await page.locator("#hearGuide").click();
  await playing();
  const current = await page.evaluate(() => __media.src);
  const stepKey = Object.keys(catalog.catalog).find((key) =>
    key.startsWith("see a breath air moves in"),
  );
  assert.ok(
    current.includes(catalog.manifest.clips[stepKey]),
    "Only the current step is narrated",
  );
  await page.locator("#experimentAction").click();
  await quiet();
  await page.locator("#hearGuide").click();
  await playing();
  await page.locator("#hearGuide").click(); // Stop.
  await quiet();
  await page.reload();
  await page.waitForFunction(() => window.BodyExplorer);
  assert.equal(await page.locator("#bodyVoice").inputValue(), "body-bright");
  assert.equal(await page.locator("#bodySlowVoice").isChecked(), true);
  assert.equal(
    await page.evaluate(() => __plays),
    0,
    "Reload never starts saved audio",
  );
  console.log(
    "PASS: real Warm/Bright MP3s without device voices; slow playback persists, Stop/stale callbacks/parts/steps/navigation remain quiet",
  );

  await page.evaluate(() => {
    window.__said = [];
    const say = SpaceSpeech.say;
    SpaceSpeech.say = (text, enabled) => {
      __said.push(text);
      say(text, enabled);
    };
  });
  for (const id of [
    "brain",
    "lungs",
    "heart",
    "stomach",
    "intestines",
    "liver",
    "bones",
    "muscles",
    "kidneys",
    "bladder",
    "pancreas",
    "spleen",
    "eyes",
  ]) {
    await page.evaluate((id) => BodyExplorer.select(id), id);
    await page.locator("#hearGuide").click();
    await playing();
    assert.equal(await page.evaluate(() => WordRocketVoice.message), "");
    await page.evaluate(() => SpaceSpeech.stop());
    await page.locator("#experimentAction").click();
    await page.locator("#hearGuide").click();
    await playing();
    assert.equal(await page.evaluate(() => WordRocketVoice.message), "");
    await page.evaluate(() => SpaceSpeech.stop());
  }
  const said = await page.evaluate(() => __said);
  for (const text of said)
    assert.ok(
      catalog.manifest.clips[
        text
          .toLowerCase()
          .replace(/[.,!?]/g, "")
          .replace(/\s+/g, " ")
          .trim()
      ],
      text,
    );
  assert.equal(
    await page.evaluate(() => __speech.calls.length),
    0,
    "Every organ and its experiment use an included recording",
  );
  console.log(
    "PASS: all thirteen organ introductions and live experiment routes play their matching recordings",
  );
  await page.locator("#startChallenge").click();
  for (let index = 0; index < 3; index++) {
    const target = await page.evaluate(
      () => BodyExplorer.state.quest.questions[BodyExplorer.state.quest.index],
    );
    const clue = (await page.locator("#questTitle").textContent())
      .toLowerCase()
      .replace(/[.,!?]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    await page.locator("#hearClue").click();
    await playing();
    assert.ok(
      (await page.evaluate(() => __media.src)).includes(
        catalog.manifest.clips[clue],
      ),
      "The challenge plays its matching included clue",
    );
    const plays = await page.evaluate(() => __plays);
    await page.locator(`#questAnswers [data-answer="${target}"]`).click();
    await quiet();
    await page.locator("#nextQuestion").click();
    await page.waitForTimeout(300);
    await quiet();
    assert.equal(
      await page.evaluate(() => __plays),
      plays,
      "Correct answers, next clues and completion never start audio",
    );
  }
  assert.equal(await page.evaluate(() => BodyExplorer.state.quest.done), true);
  await page.locator("#nextQuestion").click();
  await quiet();
  console.log(
    "PASS: real challenge clue recordings stop on answers; advancing and completing discoveries stay quiet",
  );
  await load("?no-speech");
  await page.locator("#hearGuide").click();
  await playing();
  await page.evaluate(() => dispatchEvent(new Event("blur")));
  await quiet();
  console.log(
    "PASS: playback works with no speech API; backgrounding cancels it",
  );
  await load();
  await page.evaluate(() => SpaceSpeech.configure({ voice: "native:auto" }));
  await page.locator("#hearGuide").click();
  await playing();
  assert.equal(await page.evaluate(() => WordRocketVoice.source), "Warm");
  assert.equal(
    await page.evaluate(() => SpaceSpeech.voice),
    "native:auto",
    "An unavailable device voice uses Warm without losing the preference",
  );
  await page.evaluate(() => SpaceSpeech.configure({ voice: "body-bright" }));
  await page.evaluate(() =>
    __speech.setVoices([
      { name: "English", lang: "en-US", localService: true },
    ]),
  );
  await page.route("**/audio/body/**/*.mp3", (route) =>
    route.fulfill({ status: 404, body: "" }),
  );
  await page.locator("#hearGuide").click();
  await page.waitForFunction(() => __speech.calls.length > 0);
  assert.match(await page.evaluate(() => __speech.active.text), /Heart/);
  await page.locator("#hearGuide").click(); // Stop.
  assert.equal(await page.evaluate(() => __speech.active), null);
  await page.evaluate(() => __speech.setVoices([]));
  await page.locator("#hearGuide").click();
  await page.locator("#bodyAudioNotice").waitFor({ state: "visible" });
  await quiet();
  await page.unroute("**/audio/body/**/*.mp3");
  await page.locator("#hearGuide").click();
  await playing();
  assert.equal(await page.locator("#bodyAudioNotice").isVisible(), false);
  await page.locator("#hearGuide").click();
  console.log(
    "PASS: missing clips fall back to English device speech; clear failure notices, retry and cancellation recover without queues",
  );
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [1280, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.locator(".body-voice-settings").evaluate((el) => {
      el.open = true;
    });
    await page.locator("#bodyVoice").scrollIntoViewIfNeeded();
    for (const selector of [
      ".body-voice-settings summary",
      "#bodyVoice",
      ".body-slow-voice",
      ".body-voice-settings a",
    ]) {
      const rect = await page.locator(selector).boundingBox();
      assert.ok(
        rect.width >= 44 && rect.height >= 44,
        `${selector}: 44px target`,
      );
    }
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await page.screenshot({
      path: path.join(artifacts, `settings-${width}x${height}.png`),
    });
  }
  assert.deepEqual(errors, []);
  await page.evaluate(() => {
    window.__decoder = new AudioContext();
  });
  let decoded = 0;
  for (const [key, entries] of Object.entries(metadata.clips)) {
    for (const [pack, entry] of Object.entries(entries)) {
      const relative = `audio/body/${pack}/${catalog.manifest.clips[key]}.mp3`;
      const data = fs.readFileSync(path.join(root, relative));
      assert.equal(
        crypto.createHash("sha256").update(data).digest("hex"),
        entry.sha256,
      );
      const result = await page.evaluate(async (url) => {
        const response = await fetch(url);
        const buffer = await __decoder.decodeAudioData(
          await response.arrayBuffer(),
        );
        const samples = buffer.getChannelData(0);
        let peak = 0,
          sum = 0;
        for (const value of samples) {
          peak = Math.max(peak, Math.abs(value));
          sum += value * value;
        }
        return {
          seconds: buffer.duration,
          peak,
          rms: Math.sqrt(sum / samples.length),
        };
      }, `${origin}/${relative}`);
      assert.ok(
        Math.abs(result.seconds - entry.seconds) < 0.2 &&
          result.peak > 0.08 &&
          result.peak < 0.98 &&
          result.rms > 0.015,
        `${relative}: complete, audible, unclipped`,
      );
      decoded++;
    }
  }
  await page.evaluate(() => __decoder.close());
  console.log(
    `PASS: all ${decoded} MP3s decode; duration, signal, clipping and SHA-256 checks pass; mobile and landscape controls fit`,
  );
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    server.close();
  });
