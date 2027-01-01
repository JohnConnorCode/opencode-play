/* Real recorded spelling completion, cancellation, automatic progression and 3D layout. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, "..");
const artifacts =
  process.env.WORD_COMPLETION_ARTIFACTS || "/tmp/word-completion-qa";
fs.mkdirSync(artifacts, { recursive: true });
const server = http.createServer((request, response) => {
  let name = decodeURIComponent(request.url.split("?")[0]);
  if (!path.extname(name)) name += ".html";
  const file = path.join(root, name);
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
    process.env.WORD_COMPLETION_ORIGIN ||
    `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({
    headless: true,
    args: [
      "--single-process",
      "--no-zygote",
      "--disable-gpu",
      ...(process.env.WORD_COMPLETION_ORIGIN
        ? ["--host-resolver-rules=MAP opencode-play.vercel.app 64.29.17.195"]
        : []),
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  await context.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: undefined,
    });
    window.__clips = [];
    window.__players = new Set();
    const BaseAudio = window.Audio;
    window.Audio = function (...args) {
      const media = new BaseAudio(...args);
      // Register before the controller's onended callback. That callback may
      // start the next clip at the event's next microtask checkpoint.
      media.addEventListener("ended", () => {
        const entry = __clips.at(-1);
        if (entry && entry.url === media.currentSrc) {
          entry.ended = true;
          entry.duration = media.duration;
        }
      });
      return media;
    };
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      const entry = { url: this.src, ended: false };
      __players.add(this);
      __clips.push(entry);
      return play.apply(this, args);
    };
  });
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (error) => errors.push(error.stack));
  await page.goto(origin + "/words?word=CAT");
  await page.waitForFunction(() =>
    document.body.classList.contains("universe-ready"),
  );
  await page.screenshot({
    path: path.join(artifacts, "opening-390.png"),
    fullPage: true,
  });
  assert.equal(
    await page.evaluate(() => __clips.length),
    0,
    "arrival is quiet",
  );
  assert.ok(
    await page.evaluate(() => WordRocketScene.clueMeshes >= 10),
    "the cat clue is real lit 3D geometry",
  );
  const tile = (letter) =>
    page.locator(`#choices [data-value="${letter}"]:not(:disabled)`).first();
  const firstSlot = await page.locator("#slots .slot").first().elementHandle();
  const beforeFooter = await page.locator(".lesson-footer").boundingBox();
  for (const letter of "CAT") await tile(letter).tap();
  assert.equal(
    await firstSlot.evaluate(
      (el) => el === document.querySelector("#slots .slot"),
    ),
    true,
    "placing letters preserves existing slots and meshes",
  );
  const completeFooter = await page.locator(".lesson-footer").boundingBox();
  assert.ok(
    Math.abs(beforeFooter.y - completeFooter.y) < 2,
    "completion does not jump the controls",
  );
  await page.waitForFunction(() =>
    __clips.some(
      (c) => c.url.endsWith(WordRocketVoicePack.clips.cat + ".mp3") && c.ended,
    ),
  );
  // Asked afterwards: on a busy machine the word has begun before the check can look at the letter.
  assert.equal(
    await page.evaluate(() => {
      const names = __clips.map((c) => c.url.split("/").at(-1)),
        word = names.indexOf(WordRocketVoicePack.clips.cat + ".mp3");
      return (
        names[word - 1] === WordRocketVoicePack.clips["@letter:T"] + ".mp3"
      );
    }),
    true,
    "the last letter is spoken, and then the word",
  );
  assert.equal(
    await page.locator("#clueButton").getAttribute("aria-label"),
    "Hear CAT",
    "the word remains visible until its recording finishes",
  );
  await page.waitForFunction(
    () =>
      document.querySelector("#clueButton").getAttribute("aria-label") !==
      "Hear CAT",
  );
  assert.equal(
    await page.evaluate(() => __players.size),
    1,
    "letter, completion and next-word clue reuse one unlocked player",
  );
  assert.equal(
    await page.evaluate(() => __clips[2].ended),
    true,
    "the final letter finishes before the completed word starts",
  );
  const pick = async (word) => {
    await page.locator("#chooseWord").click();
    await page
      .getByRole("button", {
        name: new RegExp(`^Spell ${word}(, completed)?$`),
      })
      .click();
  };
  const spell = async (word) => {
    for (const letter of word) await tile(letter).tap();
  };
  const advance = (word) =>
    page.waitForFunction(
      (word) =>
        document.querySelector("#clueButton").getAttribute("aria-label") !==
        "Hear " + word,
      word,
    );
  const caption = () => page.locator("#clueButton").getAttribute("aria-label");
  const waitWord = (word) =>
    page.waitForFunction(
      (word) =>
        __clips
          .at(-1)
          ?.url.endsWith(
            WordRocketVoicePack.clips[word.toLowerCase()] + ".mp3",
          ) && __clips.at(-1).ended,
      word,
    );
  await page.locator("#openSettings").click();
  await page.locator("#voiceSelect").selectOption("rocket-bright");
  await page.locator("#slowVoice").check();
  await page.locator("#settingsDialog [data-close]").click();
  await pick("EGG");
  await spell("EGG");
  await waitWord("EGG");
  await advance("EGG");
  assert.ok(
    await page.evaluate(() =>
      __clips.slice(-2).every((c) => c.url.includes("rocket-bright/")),
    ),
    "Bright also reads the completed and next word",
  );
  assert.equal(await page.evaluate(() => __players.size), 1);
  await page.locator("#openSettings").click();
  await page.locator("#slowVoice").uncheck();
  await page.locator("#settingsDialog [data-close]").click();

  await pick("DOG");
  await spell("DOG");
  await page.locator("#hear").tap();
  const stopped = await page.evaluate(() => __clips.length);
  await page.waitForTimeout(1900);
  assert.equal(
    await caption(),
    "Hear DOG",
    "Stop cancels automatic advancement",
  );
  assert.equal(
    await page.evaluate(() => __clips.length),
    stopped,
    "Stop cannot release later word speech",
  );
  await pick("CAT");
  await spell("CAT");
  await page.locator("#next").tap();
  const manualNext = await caption();
  await page.waitForTimeout(1900);
  assert.equal(
    await caption(),
    manualNext,
    "manual Next cannot be followed by a stale second advance",
  );

  await pick("DOG");
  await spell("DOG");
  await waitWord("DOG");
  await page.locator("#openSettings").click();
  await page.waitForTimeout(1100);
  await page.locator("#settingsDialog [data-close]").click();
  assert.equal(
    await caption(),
    "Hear DOG",
    "opening a menu also cancels the post-speech transition",
  );
  await pick("CAT");
  await spell("CAT");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.waitForTimeout(1300);
  assert.equal(
    await caption(),
    "Hear CAT",
    "backgrounding never advances or starts the next word",
  );

  // A new visit has a three-word flight. All three words advance, including the
  // boundary between flights; mastered words never earn duplicate stars.
  await page.reload();
  const replayStars = await page.locator("#stars").textContent();
  for (const [index, word] of ["CAT", "EGG", "DOG"].entries()) {
    await pick(word);
    await spell(word);
    await waitWord(word);
    await advance(word);
    assert.equal(
      await page.locator("#flightProgress").getAttribute("aria-valuenow"),
      String(index < 2 ? index + 1 : 0),
    );
  }
  assert.equal(
    await page.locator("#stars").textContent(),
    replayStars,
    "replaying mastered words cannot farm stars",
  );
  console.log(
    "PASS completion: Warm/Bright/slow recordings, repeated letters, three-word boundaries, Stop, manual Next, menus, backgrounding, and once-only rewards",
  );

  // Native controls and 3D retain large targets and matching positions. The
  // answer bank reserves its height, so success never moves the next controls.
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 568, height: 320 },
    { width: 844, height: 390 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await pick("CAT");
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    for (const button of await page
      .locator("#choices button,#hear,#next")
      .all()) {
      const box = await button.boundingBox();
      assert.ok(
        box.width >= 44 && box.height >= 44,
        "all visible learning controls have 44-pixel targets",
      );
    }
    await page.screenshot({
      path: path.join(
        artifacts,
        `opening-${viewport.width}x${viewport.height}.png`,
      ),
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  for (const word of [
    "CAT",
    "DOG",
    "SUN",
    "PIG",
    "BUS",
    "EGG",
    "BEE",
    "COW",
    "HAT",
    "BOX",
    "FOX",
    "HEN",
    "CUP",
    "FISH",
    "FROG",
    "BIRD",
    "BALL",
    "STAR",
    "MOON",
    "CAKE",
    "BAT",
    "RAT",
    "LOG",
    "PEN",
    "TREE",
  ]) {
    await pick(word);
    assert.ok(
      await page.evaluate(() => WordRocketScene.clueMeshes > 0),
      `${word} has actual 3D clue geometry`,
    );
  }
  await page.locator("#openSettings").click();
  await page.locator("#extraLetters").check();
  await page.locator("#nameInput").fill("ISABELLA");
  await page.locator("#nameForm button").click();
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
  ]) {
    await page.setViewportSize(viewport);
    for (const button of await page.locator("#choices button").all()) {
      const box = await button.boundingBox();
      assert.ok(
        box.width >= 44 && box.height >= 44,
        "long names and extra choices retain touch targets",
      );
    }
  }
  console.log(
    "PASS presentation: 25 real 3D word clues, persistent slots, stable completion controls, and phone/landscape/desktop targets",
  );

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#openSettings").click();
  await page.locator("#voiceEnabled").uncheck();
  await page.locator("#settingsDialog [data-close]").click();
  await pick("CAT");
  const muted = await page.evaluate(() => __clips.length);
  await spell("CAT");
  await advance("CAT");
  assert.equal(
    await page.evaluate(() => __clips.length),
    muted,
    "muted completion still advances without audio",
  );
  await page.locator("#openSettings").click();
  await page.locator("#voiceEnabled").check();
  await page.locator("#settingsDialog [data-close]").click();
  await page.route("**/audio/words/**/*.mp3", (route) =>
    route.fulfill({ status: 404, body: "" }),
  );
  await pick("CAT");
  await spell("CAT");
  await advance("CAT");
  await page.waitForFunction(() => !WordRocketVoice.active);
  assert.equal(await page.evaluate(() => WordRocketVoice.active), false);
  await page.unroute("**/audio/words/**/*.mp3");
  console.log(
    "PASS recovery: muted or unavailable recordings cannot trap a finished spelling",
  );

  // Native speech has no portable speaker output in this fixture. Its real
  // controller contract still needs end-driven ordering and stale-callback safety.
  await page.addInitScript(() => {
    localStorage.setItem(
      "word-rocket-settings",
      JSON.stringify({ voiceSource: "native:auto" }),
    );
    window.__native = { active: null, calls: [] };
    const synth = {
      getVoices: () => [{ name: "English", lang: "en-US", voiceURI: "test" }],
      cancel() {
        const old = __native.active;
        __native.active = null;
        old?.onerror?.({ error: "canceled" });
      },
      speak(u) {
        __native.active = u;
        __native.calls.push(u.text);
      },
    };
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
  await page.goto(origin + "/words?word=CAT");
  await page.clock.install();
  await spell("CAT");
  assert.equal(await page.evaluate(() => __native.active.text), "T.");
  await page.evaluate(() => {
    window.__last = __native.active;
    __native.active = null;
    __last.onend();
  });
  assert.equal(await page.evaluate(() => __native.active.text), "cat.");
  await page.evaluate(() => __last.onend());
  assert.equal(
    await page.evaluate(() => __native.active.text),
    "cat.",
    "late final-letter callback cannot end the word",
  );
  await page.clock.fastForward(2000);
  assert.equal(
    await caption(),
    "Hear CAT",
    "elapsed time alone cannot advance while the word is speaking",
  );
  await page.evaluate(() => {
    const u = __native.active;
    __native.active = null;
    u.onend();
  });
  await page.clock.fastForward(1000);
  assert.notEqual(await caption(), "Hear CAT");
  await pick("CAT");
  await spell("CAT");
  await page.locator("#hear").click();
  await page.evaluate(() => __last.onend());
  await page.clock.fastForward(60000);
  assert.equal(
    await caption(),
    "Hear CAT",
    "Stop invalidates native callbacks and all advancement timers",
  );
  console.log(
    "PASS native controller: end-driven letter/word/next ordering and late-callback cancellation",
  );
  await pick("CAT");
  await spell("CAT");
  const canceledLetter = await page.evaluate(() => {
    window.__hungLetter = __native.active;
    return __native.calls.length;
  });
  await page.clock.fastForward(5000);
  assert.equal(
    await page.evaluate(() => __native.active.text),
    "cat.",
    "a hung final letter times out and cancels before word narration",
  );
  await page.clock.fastForward(5000);
  await page.clock.fastForward(1000);
  assert.notEqual(
    await caption(),
    "Hear CAT",
    "hung speech cannot hold a finished spelling for a minute",
  );
  assert.ok(
    await page.evaluate((n) => __native.calls.length > n, canceledLetter),
  );
  const nextCaption = await caption();
  await page.evaluate(() => __hungLetter.onend());
  assert.equal(
    await caption(),
    nextCaption,
    "late hung-letter callbacks cannot advance the next round",
  );
  await page.locator("#hear").click();
  console.log(
    "PASS stalled speech: short native utterances recover, cancel old speech, and still advance to the next word",
  );
  assert.equal(errors.length, 0, errors.join("\n"));
  console.log(
    "PASS spelling: final letter, completed word, and automatic next word use real MP3 playback",
  );
})()
  .finally(async () => {
    await browser?.close();
    server.close();
  })
  .catch((error) => {
    console.error(error.stack);
    process.exitCode = 1;
  });
