/* Run with Playwright installed, or set PLAYWRIGHT_MODULE to an existing installation. */
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const trace = require("../words-tracing.js");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const root = path.resolve(__dirname, "..");
const server = http.createServer((request, response) => {
  const filename = path.join(
    root,
    decodeURIComponent(request.url.split("?")[0]),
  );
  if (!filename.startsWith(root + path.sep)) {
    response.writeHead(403).end();
    return;
  }
  fs.readFile(filename, (error, data) => {
    if (error) {
      response.writeHead(404).end();
      return;
    }
    response.setHeader(
      "Content-Type",
      { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[
        path.extname(filename)
      ] || "application/octet-stream",
    );
    response.end(data);
  });
});
const seed = {
  "word-rocket-settings": '{"voiceSource":"native:auto"}',
  "kid-stars": "17",
  "aury-words": '{"DOG":true}',
  "words-name": "AURY",
  "aury-sents":
    '{"I SEE THE CAT":true,"I SEE THE DOG":true,"MY DOG CAN RUN":true,"A BEE AND A BIRD":true}',
};
let browser;
function speechStub(storage) {
  if (!sessionStorage.getItem("seeded")) {
    Object.entries(storage).forEach(([key, value]) =>
      localStorage.setItem(key, value),
    );
    sessionStorage.setItem("seeded", "yes");
  }
  const voices = [
    { name: "French", lang: "fr-FR", localService: true },
    { name: "English", lang: "en-US", localService: true },
  ];
  window.__audio = { calls: [], active: null, cancels: 0 };
  Object.defineProperty(window, "SpeechSynthesisUtterance", {
    value: class {
      constructor(text) {
        this.text = text;
      }
    },
    configurable: true,
  });
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: {
      paused: false,
      getVoices: () => voices,
      resume() {},
      cancel() {
        window.__audio.cancels++;
        const old = window.__audio.active;
        window.__audio.active = null;
        if (old && old.onerror) old.onerror({ error: "canceled" });
      },
      speak(utterance) {
        window.__audio.calls.push({
          text: utterance.text,
          rate: utterance.rate,
          voice: utterance.voice?.lang,
        });
        window.__audio.active = utterance;
      },
    },
  });
}
(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({
    headless: true,
    args: ["--single-process", "--no-zygote", "--disable-gpu"],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  await context.addInitScript(speechStub, seed);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.install();
  await page.goto(`${origin}/words.html?all`);
  const artifactDir = process.env.WORDS_ARTIFACTS || "/tmp/word-rocket-qa";
  fs.mkdirSync(artifactDir, { recursive: true });
  const text = (selector) => page.locator(selector).textContent();
  const stars = async () => Number(await text("#stars"));
  const tile = (letter) =>
    page
      .locator(`#choices button[data-value="${letter}"]:not(:disabled)`)
      .first();
  const mode = async (name) => {
    const navigationButton = page.locator(`.activities [data-mode="${name}"]`);
    if (await navigationButton.isVisible()) await navigationButton.click();
    else {
      await page.locator("#openActivities").click();
      await page.locator(`#activityDialog [data-mode="${name}"]`).click();
    }
  };
  const traceLetter = async (letter) => {
    await page.locator("#chooseWord").click();
    await page
      .getByRole("button", { name: `Trace ${letter}`, exact: true })
      .click();
  };
  async function stroke(points, cancel = false, pointerId = 1) {
    // Use the canvas's current bounds, as on a phone after scrolling or rotating.
    await page.locator("#traceCanvas").scrollIntoViewIfNeeded();
    await page.evaluate(
      ({ points, cancel, pointerId }) => {
        const canvas = document.getElementById("traceCanvas"),
          rect = canvas.getBoundingClientRect();
        // Dispatch touch events directly so cancellation and pointer IDs are deterministic.
        const send = (type, p) =>
          canvas.dispatchEvent(
            new PointerEvent(type, {
              pointerId,
              pointerType: "touch",
              isPrimary: true,
              button: 0,
              buttons: type === "pointerup" ? 0 : 1,
              clientX: rect.left + (p[0] / 100) * rect.width,
              clientY: rect.top + (p[1] / 100) * rect.height,
              bubbles: true,
            }),
          );
        // Synthetic pointers cannot capture; pointer capture itself is checked with real mouse input below.
        const original = canvas.setPointerCapture;
        canvas.setPointerCapture = () => {};
        send("pointerdown", points[0]);
        points.slice(1).forEach((p) => send("pointermove", p));
        send(cancel ? "pointercancel" : "pointerup", points.at(-1));
        canvas.setPointerCapture = original;
      },
      { points, cancel, pointerId },
    );
  }
  assert.equal(await stars(), 17);
  assert.match(await text("#progressText"), /1 word discovered/);
  assert.equal(
    await page.evaluate(() => window.__audio.calls.length),
    0,
    "no page-load audio",
  );
  assert.equal(
    await page.locator(".extra-activity:visible").count(),
    0,
    "mobile navigation stays focused",
  );
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  if (
    await page
      .locator("#pictureStage")
      .evaluate((el) => el.classList.contains("scene-ready"))
  ) {
    assert.ok(
      await page.evaluate(() => window.WordRocketScene.blockCount >= 6),
      "letter choices and slots are real 3D blocks",
    );
    const world = await page.locator("#rocketCanvas").boundingBox();
    assert.equal(world.width, 390, "3D world fills the phone");
    const picture = await page.locator("#clueButton").boundingBox();
    await page.mouse.move(
      picture.x + picture.width / 2,
      picture.y + picture.height / 2,
    );
    const beforePress = await page.locator("#rocketCanvas").screenshot();
    await page.mouse.down();
    const pressed = await page.locator("#rocketCanvas").screenshot();
    assert.notEqual(
      pressed.toString("base64"),
      beforePress.toString("base64"),
      "3D picture reacts to a press",
    );
    assert.equal(
      await page.evaluate(() => window.__audio.calls.length),
      0,
      "pressing alone does not play audio",
    );
    await page.mouse.move(picture.x + picture.width + 12, picture.y - 10);
    await page.mouse.up();
    assert.equal(
      await page.evaluate(() => window.__audio.calls.length),
      0,
      "canceled picture tap stays quiet",
    );
  }
  await page.locator("#hear").click();
  assert.equal(await page.evaluate(() => window.__audio.active.text), "cat.");
  assert.equal(
    await page.evaluate(() => window.__audio.calls.at(-1).voice),
    "en-US",
  );
  assert.equal(await text("#hearLabel"), "Stop audio");
  await page.locator("#hear").click();
  assert.equal(
    await page.evaluate(() => window.__audio.active),
    null,
    "the same control stops speech",
  );
  assert.equal(await text("#hearLabel"), "Hear the word");
  await page.locator("#clueButton").click();
  await page.locator("#clueButton").click();
  assert.equal(
    await page.evaluate(() => window.__audio.calls.length),
    3,
    "picture taps replay the clue without queuing it",
  );
  await page.locator("#hear").click();
  assert.equal(await page.evaluate(() => window.__audio.active), null);
  await page.locator("#hear").click();
  await page.evaluate(() => {
    window.__oldUtterance = window.__audio.active;
  });
  await page.locator("#clueButton").click();
  await page.evaluate(() => window.__oldUtterance.onend());
  assert.equal(
    await text("#hearLabel"),
    "Stop audio",
    "a stale callback cannot reset the current control",
  );
  await page.evaluate(() => {
    const utterance = window.__audio.active;
    window.__audio.active = null;
    utterance.onend();
  });
  assert.equal(
    await text("#hearLabel"),
    "Hear the word",
    "natural completion restores Play",
  );
  await tile("T").click();
  assert.match(await text("#feedbackText"), /Try again/);
  for (const letter of "CAT") await tile(letter).click();
  assert.equal(await stars(), 19);
  assert.match(await text("#feedbackText"), /You spelled CAT/);
  assert.equal(
    await page.evaluate(() => window.__audio.active.text),
    "T.",
    "completion speaks the final letter",
  );
  await page.evaluate(() => {
    const u = __audio.active;
    __audio.active = null;
    u.onend();
  });
  assert.equal(
    await page.evaluate(() => __audio.active.text),
    "cat.",
    "completed word follows the final letter",
  );
  await page.locator("#hear").click();
  const calls = await page.evaluate(() => window.__audio.calls.length);
  await page.clock.fastForward(60000);
  assert.match(await text("#feedbackText"), /You spelled CAT/);
  assert.equal(
    await page.evaluate(() => window.__audio.calls.length),
    calls,
    "no delayed or idle audio",
  );
  assert.equal(await page.locator("#choices button:not(:disabled)").count(), 0);
  await page.locator("#next").click();
  assert.equal(await text("#exerciseCount"), "1 / 3 words");
  assert.equal(
    await page.locator("#flightProgress").getAttribute("aria-valuenow"),
    "1",
  );
  await page.locator("#chooseWord").click();
  await page.getByRole("button", { name: "Spell EGG", exact: true }).click();
  const beforeRepeat = await stars();
  for (const letter of "EGG") await tile(letter).click();
  assert.equal(
    await stars(),
    beforeRepeat + 2,
    "repeated letters have independent tiles",
  );
  assert.equal(
    await page.locator("#flightProgress").getAttribute("aria-valuenow"),
    "2",
  );
  await page.locator("#chooseWord").click();
  await page
    .getByRole("button", { name: "Spell DOG, completed", exact: true })
    .click();
  await page.locator("#hear").click();
  await page.locator("#openSettings").click();
  assert.equal(
    await page.evaluate(() => window.__audio.active),
    null,
    "opening a menu cancels speech",
  );
  await page.locator("#voiceEnabled").uncheck();
  await page.locator("#settingsDialog [data-close]").click();
  const mutedCalls = await page.evaluate(() => window.__audio.calls.length);
  await tile("D").click();
  assert.equal(
    await page.evaluate(() => window.__audio.calls.length),
    mutedCalls,
  );
  await page.locator("#openSettings").click();
  await page.locator("#lowercase").check();
  await page.locator("#extraLetters").check();
  await page.locator("#settingsDialog [data-close]").click();
  assert.equal(
    await text("#slots .slot:first-child"),
    "d",
    "settings keep the task in progress",
  );
  assert.equal(
    await page.locator("#choices button").count(),
    4,
    "only unused letters plus two extras",
  );
  for (const letter of "OG") await tile(letter).click();
  assert.equal(await stars(), 21);
  assert.equal(
    await page.locator("#flightProgress").getAttribute("aria-valuenow"),
    "3",
  );
  assert.equal(await page.locator("#flightComplete").isVisible(), true);
  assert.match(await text("#next"), /New flight/);
  await page.screenshot({
    path: `${artifactDir}/flight-complete-mobile.png`,
    fullPage: true,
  });
  await page.clock.fastForward(2000);
  assert.equal(
    await page.locator("#flightProgress").getAttribute("aria-valuenow"),
    "0",
    "finished flight advances automatically when voice is off",
  );
  await page.waitForFunction(
    () => !document.querySelector(".flying-letter, .reward-spark"),
  );
  assert.equal(await stars(), 21, "starting a flight does not award stars");
  assert.equal(
    await page.locator("#flightProgress").getAttribute("aria-valuenow"),
    "0",
  );
  assert.equal(await page.locator("#flightComplete").isVisible(), false);
  await page.reload();
  assert.equal(await page.locator("#stars").textContent(), "21");
  await page.locator("#openSettings").click();
  assert.equal(await page.locator("#voiceEnabled").isChecked(), false);
  await page.locator("#settingsDialog [data-close]").click();
  await mode("trace");
  console.log(
    "PASS: Cancellable completion audio, automatic three-word flights, and persisted rewards.",
  );
  await traceLetter("A");
  const a = trace.paths.A;
  await stroke([a[0].at(-1), a[0][0]]);
  assert.equal(await text("#strokeCount"), "Stroke 1 of 3");
  await stroke([a[0][0], [80, 30], [20, 50], [80, 70], a[0].at(-1)]);
  assert.equal(await stars(), 21);
  await stroke(a[0], true);
  assert.equal(
    await text("#strokeCount"),
    "Stroke 1 of 3",
    "cancel cannot complete a stroke",
  );
  await stroke(a[0]);
  assert.equal(await text("#strokeCount"), "Stroke 2 of 3");
  await stroke(a[2]);
  assert.equal(
    await text("#strokeCount"),
    "Stroke 2 of 3",
    "stroke order enforced",
  );
  await page.locator("#retryStroke").click();
  assert.equal(await text("#strokeCount"), "Stroke 2 of 3");
  await stroke(a[1]);
  await stroke(a[2]);
  assert.equal(await stars(), 22);
  assert.match(await text("#feedbackText"), /You traced A/);
  await stroke(a[2]);
  assert.equal(await stars(), 22, "reward only once");
  await page.clock.fastForward(60000);
  assert.equal(await text("#traceLetter"), "A");
  await page.locator("#next").click();
  assert.equal(await text("#traceLetter"), "U");
  await page.locator("#showStroke").click();
  await mode("spell");
  await page.clock.fastForward(3000);
  assert.equal(
    await page.locator("#traceExercise").isVisible(),
    false,
    "demo canceled on switching mode",
  );
  // Every letter through the real rendering/event integration.
  await mode("trace");
  for (const [letter, paths] of Object.entries(trace.paths)) {
    await traceLetter(letter);
    for (const points of paths) await stroke(points);
    assert.match(
      await text("#feedbackText"),
      new RegExp(`You traced ${letter}`),
    );
  }
  await mode("letters");
  assert.equal(
    await page
      .locator('#choices button[aria-pressed="true"]')
      .getAttribute("data-value"),
    "A",
  );
  await tile("M").click();
  assert.match(await text("#letterCaption"), /m is for Moon/);
  assert.equal(await tile("A").getAttribute("aria-pressed"), "false");
  assert.equal(await tile("M").getAttribute("aria-pressed"), "true");
  assert.equal(
    await tile("M").evaluate((button) => getComputedStyle(button).outlineWidth),
    "3px",
    "the selected letter stays visible over its real 3D block",
  );
  await page.screenshot({
    path: `${artifactDir}/alphabet-selected-mobile.png`,
    fullPage: true,
  });
  await mode("sounds");
  await tile("S").click();
  assert.match(await text("#feedbackText"), /s starts sun/);
  for (let i = 1; i < 26; i++) await page.locator("#next").click();
  await tile("X").click();
  assert.match(await text("#feedbackText"), /x ends box/);
  await mode("sight");
  await tile("THE").click();
  assert.match(await text("#feedbackText"), /You found the/);
  await mode("rhyme");
  await page.locator("#hint").click();
  await page.locator("#choices .hinted").click();
  assert.match(await text("#feedbackText"), /rhyme/);
  await mode("missing");
  await page.locator("#hint").click();
  await page.locator("#choices .hinted").click();
  assert.match(await text("#feedbackText"), /You made/);
  await mode("read");
  assert.equal(await text("#exerciseTag"), "LEVEL 2");
  for (const word of "I SEE THE CAT AND THE DOG".split(" "))
    await tile(word).click();
  assert.match(await text("#feedbackText"), /You read a sentence/);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.locator("#openSettings").click();
  await page.locator("#readingPace").scrollIntoViewIfNeeded();
  const paceControl = await page.locator("#readingPace").boundingBox();
  assert.ok(paceControl.width >= 44 && paceControl.height >= 44);
  assert.ok(paceControl.x >= 0 && paceControl.x + paceControl.width <= 320);
  assert.ok(paceControl.y >= 0 && paceControl.y + paceControl.height <= 568);
  const paceClose = await page
    .locator("#settingsDialog [data-close]")
    .boundingBox();
  assert.ok(paceClose.y >= 0 && paceClose.y + paceClose.height <= 568);
  await page.screenshot({
    path: `${artifactDir}/reading-pace-small-phone.png`,
  });
  await page.locator("#settingsDialog [data-close]").click();
  await page.setViewportSize({ width: 390, height: 844 });
  console.log(
    "PASS: All eight activities and all 26 letters through real 3D rendering and pointer events.",
  );
  // Long names and mobile layouts, including landscape, fit without horizontal scrolling.
  await page.locator("#openSettings").click();
  await page.locator("#nameInput").fill("ISABELLA");
  await page.locator("#nameForm button").click();
  assert.equal(await page.locator("#slots .slot").count(), 8);
  for (const width of [320, 360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: width > 700 ? 900 : 844 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      `overflow at ${width}`,
    );
    for (const letter of new Set("ISABELLA")) {
      const rect = await tile(letter).boundingBox();
      assert.ok(
        rect.width >= 40 && rect.height >= 40,
        `letter ${letter} at ${width}: ${JSON.stringify(rect)}`,
      );
    }
  }
  await page.setViewportSize({ width: 844, height: 390 });
  await mode("trace");
  await traceLetter("L");
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  // Real pointer capture, with a stroke ending inside the canvas.
  await page.locator("#traceCanvas").scrollIntoViewIfNeeded();
  const rect = await page.locator("#traceCanvas").boundingBox();
  const points = trace.paths.L[0];
  await page.mouse.move(
    rect.x + (points[0][0] / 100) * rect.width,
    rect.y + (points[0][1] / 100) * rect.height,
  );
  await page.mouse.down();
  await page.mouse.move(
    rect.x + (points.at(-1)[0] / 100) * rect.width,
    rect.y + (points.at(-1)[1] / 100) * rect.height,
    { steps: 25 },
  );
  await page.mouse.up();
  assert.equal(await text("#strokeCount"), "Stroke 2 of 2");
  await page.setViewportSize({ width: 390, height: 844 });
  await mode("spell");
  await page.locator("#chooseWord").click();
  await page.getByRole("button", { name: /Spell CAT/ }).click();
  await page.screenshot({
    path: `${artifactDir}/spelling-mobile.png`,
    fullPage: true,
  });
  await mode("trace");
  await traceLetter("A");
  await page.screenshot({
    path: `${artifactDir}/tracing-mobile.png`,
    fullPage: true,
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await mode("spell");
  await page.screenshot({
    path: `${artifactDir}/spelling-desktop.png`,
    fullPage: true,
  });

  // New interactions use real captured mouse and touch pointers, including repeated letters.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    localStorage.setItem("kid-stars", "19");
    for (const [key, task] of [
      ["aury-words", "EGG"],
      ["word-rocket-mastery", "spell:EGG"],
    ]) {
      const progress = JSON.parse(localStorage.getItem(key) || "{}");
      delete progress[task];
      localStorage.setItem(key, JSON.stringify(progress));
    }
  });
  await page.reload();
  const sceneReady = await page
    .locator("#rocketBuddy")
    .evaluate((button) => button.classList.contains("scene-ready"));
  if (sceneReady) {
    assert.equal(
      await page.evaluate(() => typeof window.WordRocketScene.react),
      "function",
    );
    const canvas = await page.locator("#rocketCanvas").boundingBox();
    assert.ok(
      canvas.width > 80 && canvas.height > 100,
      "3D canvas has room to render",
    );
    const canLoseContext = await page.evaluate(() => {
      const extension = document
        .querySelector("#rocketCanvas")
        .getContext("webgl2")
        .getExtension("WEBGL_lose_context");
      if (!extension) return false;
      extension.loseContext();
      return true;
    });
    if (canLoseContext) {
      await page.waitForFunction(
        () =>
          !document
            .querySelector("#pictureStage")
            .classList.contains("scene-ready"),
      );
      assert.equal(await page.locator(".rocket-fallback").isVisible(), true);
      assert.equal(
        await page
          .locator("#clue")
          .evaluate((el) => getComputedStyle(el).opacity),
        "1",
        "lost WebGL restores the learning picture",
      );
      await page.locator("#clueButton").click();
      assert.match(
        await text("#audioNote"),
        /Voice is off/,
        "the fallback remains interactive",
      );
      await page.reload();
    }
  } else {
    assert.equal(await page.locator(".rocket-fallback").isVisible(), true);
  }
  await page.locator("#openCrew").click();
  assert.equal(
    await page.locator("#crewGrid button:not(:disabled)").count(),
    1,
  );
  assert.equal(
    await page.locator("#crewProgress").getAttribute("aria-valuenow"),
    "9",
  );
  assert.match(await text("#crewNextProgress"), /1 more star/);
  await page
    .getByRole("button", { name: "Bring Chick along", exact: true })
    .click();
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("word-rocket-crew")).name,
    ),
    "Chick",
  );
  await page.reload();
  await page.locator("#openCrew").click();
  assert.equal(
    await page
      .getByRole("button", { name: "Bring Chick along", exact: true })
      .getAttribute("aria-pressed"),
    "true",
    "crew selection survives reload",
  );
  await page.locator("#crewDialog [data-close]").click();
  await page.locator("#openSettings").click();
  await page.locator("#voiceEnabled").check();
  await page.locator("#settingsDialog [data-close]").click();
  await page.locator("#chooseWord").click();
  await page.getByRole("button", { name: /Spell EGG/ }).click();
  const cdp = await context.newCDPSession(page);
  async function dragLetter(
    letter,
    { touch = false, outside = false, cancel = false } = {},
  ) {
    const button = tile(letter);
    await button.scrollIntoViewIfNeeded();
    const source = await button.boundingBox();
    const slot = await page.locator("#slots .current").boundingBox();
    const start = {
      x: source.x + source.width / 2,
      y: source.y + source.height / 2,
    };
    const end = outside
      ? { x: 8, y: slot.y + slot.height / 2 }
      : { x: slot.x + slot.width / 2, y: slot.y + slot.height / 2 };
    if (touch) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ ...start, id: 1 }],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ ...end, id: 1 }],
      });
    } else {
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(end.x, end.y, { steps: 8 });
    }
    assert.equal(
      await page.locator(".drag-letter").count(),
      1,
      "drag follows the pointer",
    );
    assert.equal(await page.locator(".drop-ready").count(), outside ? 0 : 1);
    if (touch) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: cancel ? "touchCancel" : "touchEnd",
        touchPoints: [],
      });
    } else {
      await page.mouse.up();
    }
    assert.equal(
      await page.locator(".drag-letter, .drop-ready, .dragging").count(),
      0,
    );
  }
  await dragLetter("E", { outside: true });
  assert.equal(
    await page.locator("#slots .filled").count(),
    0,
    "outside drops cannot place a letter",
  );
  await dragLetter("G");
  assert.equal(
    await page.locator("#slots .filled").count(),
    0,
    "wrong drops cannot place a letter",
  );
  assert.match(await text("#feedbackText"), /Try again/);
  await dragLetter("E", { touch: true, cancel: true });
  assert.equal(
    await page.locator("#slots .filled").count(),
    0,
    "canceled touch cannot place a letter",
  );
  assert.equal(await stars(), 19);
  await page.locator("#hear").click();
  await dragLetter("E");
  assert.equal(await page.locator("#slots .filled").count(), 1);
  assert.equal(await page.evaluate(() => window.__audio.active.text), "E.");
  await dragLetter("G", { touch: true });
  assert.equal(
    await page.locator("#slots .filled").count(),
    2,
    "native click after a drag cannot fill the second G",
  );
  assert.equal(await stars(), 19);
  await dragLetter("G");
  assert.equal(await stars(), 21, "drag completion awards once");
  assert.equal(await page.locator("#completionBadge").isVisible(), true);
  assert.match(await text("#crewUnlock"), /Turtle joined your crew/);
  assert.equal(await page.evaluate(() => window.__audio.active.text), "G.");
  await page.keyboard.press("Escape");
  const dragCalls = await page.evaluate(() => window.__audio.calls.length);
  console.log(
    "PASS: Real mouse/touch dragging, cancellation, repeated letters, crew unlocks, and completion cancellation.",
  );
  await page.clock.fastForward(60000);
  assert.match(await text("#feedbackText"), /You spelled egg/);
  assert.equal(
    await page.evaluate(() => window.__audio.calls.length),
    dragCalls,
  );
  // Playwright's virtual clock advances JS timers, but not the browser's animation timeline.
  await page.waitForFunction(
    () => !document.querySelector(".flying-letter, .reward-spark"),
  );
  assert.equal(
    await page.locator(".flying-letter, .reward-spark").count(),
    0,
    "visual effects finish",
  );
  await page.screenshot({
    path: `${artifactDir}/completed-mobile.png`,
    fullPage: true,
  });
  await page.locator("#openCrew").click();
  assert.equal(
    await page.locator("#crewGrid button:not(:disabled)").count(),
    2,
  );
  await page.screenshot({
    path: `${artifactDir}/crew-mobile.png`,
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Bring Turtle along", exact: true })
    .click();
  await page.locator("#replayRound").click();
  assert.equal(await stars(), 21, "replay alone does not award stars");
  assert.equal(
    await page.locator("#flightProgress").getAttribute("aria-valuenow"),
    "1",
    "replay keeps flight progress",
  );
  assert.equal(await page.locator("#completionBadge").isVisible(), false);
  assert.equal(await page.locator("#slots .filled").count(), 0);
  assert.equal(await page.locator("#choices button:not(:disabled)").count(), 5);
  const canceledTile = await tile("E").boundingBox();
  const canceledX = canceledTile.x + canceledTile.width / 2;
  const canceledY = canceledTile.y + canceledTile.height / 2;
  await page.mouse.move(canceledX, canceledY);
  await page.mouse.down();
  await page.mouse.move(canceledX + 15, canceledY - 20, { steps: 3 });
  await page.mouse.move(canceledX, canceledY, { steps: 3 });
  await page.keyboard.press("Escape");
  assert.equal(
    await page.locator(".drag-letter, .dragging").count(),
    0,
    "Escape cancels dragging",
  );
  await page.mouse.up();
  assert.equal(
    await page.locator("#slots .filled").count(),
    0,
    "release after Escape cannot place a letter",
  );
  await cdp.detach();

  // Short phones and landscape keep targets usable; motion preference removes all effects.
  await page.setViewportSize({ width: 320, height: 568 });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  await page.screenshot({
    path: `${artifactDir}/spelling-small-phone.png`,
    fullPage: true,
  });
  const clue = await page.locator("#clueButton").boundingBox();
  const rocket = await page.locator("#rocketBuddy").boundingBox();
  assert.ok(
    clue.x + clue.width <= rocket.x,
    "picture and rocket hit areas do not overlap",
  );
  const hear = await page.locator("#hear").boundingBox();
  assert.ok(
    hear.x + hear.width <= clue.x,
    "audio and picture hit areas do not overlap",
  );
  const nextOnPhone = await page.locator("#next").boundingBox();
  assert.ok(
    nextOnPhone.y + nextOnPhone.height <= 568,
    "primary actions fit on a short phone",
  );
  await page.locator("#openCrew").click();
  await page.locator("#crewDialog").evaluate((dialog) => {
    dialog.scrollTop = dialog.scrollHeight;
  });
  const crewClose = await page
    .locator("#crewDialog [data-close]")
    .boundingBox();
  assert.ok(
    crewClose.y >= 0 && crewClose.y + crewClose.height <= 568,
    "close control stays visible in a scrolled phone dialog",
  );
  await page.locator("#crewDialog [data-close]").click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const letter of "EGG") await tile(letter).click();
  assert.equal(
    await page.locator("#flightProgress").getAttribute("aria-valuenow"),
    "1",
    "replaying the same word cannot advance the flight",
  );
  assert.equal(
    await stars(),
    21,
    "replaying a mastered word does not farm stars",
  );
  assert.equal(await text("#rewardStars"), "Practice complete");
  assert.equal(await page.locator(".reward-spark, .flying-letter").count(), 0);
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  await mode("sounds");
  await tile("S").click();
  const soundSuccess = await text("#feedbackText");
  await page.locator("#hear").click();
  assert.equal(
    await text("#feedbackText"),
    soundSuccess,
    "replaying audio preserves completion",
  );
  await mode("sight");
  await tile("THE").click();
  const sightSuccess = await text("#feedbackText");
  await page.locator("#clueButton").click();
  assert.equal(await text("#feedbackText"), sightSuccess);
  await page.setViewportSize({ width: 390, height: 844 });
  await mode("read");
  const picturePair = await page.locator("#clue").boundingBox();
  const pictureButton = await page.locator("#clueButton").boundingBox();
  assert.ok(
    picturePair.width <= pictureButton.width,
    "paired reading pictures fit beside the rocket",
  );
  assert.equal(
    await tile("I").getAttribute("aria-label"),
    "I",
    "single-letter reading words are still words",
  );
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  await page.screenshot({
    path: `${artifactDir}/reading-mobile.png`,
    fullPage: true,
  });

  // Written clues keep the exercises usable without synthesis or device storage.
  await page.route("**/words-voice.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" }),
  );
  await page.route("**/words.html*", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: fs.readFileSync(path.join(root, "words.html"), "utf8").replace(
        "<head>",
        `<head><script>
          Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true });
          Object.defineProperty(window, 'localStorage', {
            get() { throw new DOMException('Storage unavailable', 'SecurityError'); },
            configurable: true
          });
          const nativeContext = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function(type, ...options) {
            if (this.id === 'rocketCanvas' && type === 'webgl2') return null;
            return nativeContext.call(this, type, ...options);
          };
        </script>`,
      ),
    }),
  );
  await page.reload();
  assert.match(await text("#audioNote"), /Voice is unavailable/);
  assert.match(await text("#saveStatus"), /this visit/);
  assert.equal(
    await page.locator(".rocket-fallback").isVisible(),
    true,
    "no WebGL still plays",
  );
  assert.equal(
    await page.locator("#rocketBuddy").getAttribute("class"),
    "rocket-buddy",
  );
  await mode("sight");
  assert.match(await text("#feedbackText"), /Find THE/);
  await page.locator("#rocketBuddy").click();
  assert.match(
    await text("#feedbackText"),
    /Find THE/,
    "rocket interaction preserves the written clue",
  );
  assert.deepEqual(errors, [], "no browser errors");
  await context.close();
  await browser.close();
  console.log(
    "PASS: Play/Stop/replay audio, three-word flights, 3D presses/context loss, all eight activities, 26 tracing letters, mouse/touch dragging, crew rewards, short phones, reduced motion, and offline fallbacks.",
  );
  console.log(`Screenshots: ${artifactDir}`);
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (browser) await browser.close();
    server.close();
  });
