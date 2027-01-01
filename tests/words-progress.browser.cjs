/* Run with PLAYWRIGHT_MODULE pointing to an installed Playwright package. */
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const trace = require("../words-tracing.js");
const root = path.resolve(__dirname, "..");
const server = http.createServer((request, response) => {
  const filename = path.join(
    root,
    decodeURIComponent(request.url.split("?")[0]),
  );
  if (!filename.startsWith(root + path.sep))
    return response.writeHead(403).end();
  fs.readFile(filename, (error, data) => {
    if (error) return response.writeHead(404).end();
    response.setHeader(
      "Content-Type",
      { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[
        path.extname(filename)
      ] || "application/octet-stream",
    );
    response.end(data);
  });
});
let browser;
const errors = [];
(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  async function game(seed = {}, blocked = false) {
    // This machine's single-process Chromium needs a fresh browser between contexts.
    await browser?.close();
    browser = await chromium.launch({
      headless: true,
      args: ["--single-process", "--no-zygote", "--disable-gpu"],
    });
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    // Controller checks are quick; words.browser.cjs verifies the real 3D renderer.
    await context.route("**/words-scene.js", (route) =>
      route.fulfill({ contentType: "text/javascript", body: "" }),
    );
    await context.addInitScript(
      ({ seed, blocked }) => {
        if (location.origin === "null") return;
        if (!localStorage.getItem("word-progress-test-seeded")) {
          localStorage.setItem(
            "word-rocket-settings",
            '{"voiceEnabled":false}',
          );
          Object.entries(seed).forEach(([key, value]) =>
            localStorage.setItem(key, value),
          );
          localStorage.setItem("word-progress-test-seeded", "yes");
        }
        if (blocked)
          Storage.prototype.setItem = () => {
            throw new DOMException("Storage blocked", "SecurityError");
          };
      },
      { seed, blocked },
    );
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${origin}/words.html?all`);
    return { context, page };
  }
  const stars = async (page) =>
    Number(await page.locator("#stars").textContent());
  const tile = (page, value) =>
    page
      .locator(`#choices button[data-value="${value}"]:not(:disabled)`)
      .first();
  async function mode(page, name) {
    const direct = page.locator(`.activities [data-mode=${name}]`);
    if (await direct.isVisible()) await direct.click();
    else {
      await page.locator("#openActivities").click();
      await page.locator(`#activityDialog [data-mode=${name}]`).click();
    }
  }
  async function spell(page, word) {
    await mode(page, "spell");
    await page.locator("#chooseWord").click();
    await page
      .getByRole("button", {
        name: new RegExp(`^Spell ${word}(, completed)?$`),
      })
      .click();
    for (const letter of word) await tile(page, letter).click();
  }
  async function answer(page) {
    await page.locator("#hint").click();
    const value = await page
      .locator("#choices .hinted")
      .first()
      .getAttribute("data-value");
    await tile(page, value).click();
    return value;
  }
  async function read(page) {
    const words = await page.locator("#slots .word").allTextContents();
    for (const word of words) await tile(page, word).click();
    return words.join(" ");
  }
  async function traceLetter(page, letter) {
    await page.locator("#traceCanvas").evaluate((canvas, paths) => {
      const rect = canvas.getBoundingClientRect();
      canvas.setPointerCapture = () => {};
      for (const points of paths) {
        const send = (type, point) =>
          canvas.dispatchEvent(
            new PointerEvent(type, {
              pointerId: 1,
              pointerType: "touch",
              isPrimary: true,
              button: 0,
              buttons: type === "pointerup" ? 0 : 1,
              clientX: rect.left + (point[0] / 100) * rect.width,
              clientY: rect.top + (point[1] / 100) * rect.height,
              bubbles: true,
            }),
          );
        send("pointerdown", points[0]);
        points.slice(1).forEach((point) => send("pointermove", point));
        send("pointerup", points.at(-1));
      }
    }, trace.paths[letter]);
  }
  const first = await game({
    "kid-stars": "10",
    "aury-words": '{"DOG":true,"CAT":"yes","BEE":{}}',
    "aury-sents":
      '{"I SEE THE CAT":"yes","I SEE THE DOG":1,"MY DOG CAN RUN":[],"A BEE AND A BIRD":{}}',
  });
  const p = first.page;
  assert.equal(await stars(p), 10);
  assert.match(
    await p.locator("#progressText").textContent(),
    /^1 word discovered$/,
  );
  await spell(p, "CAT");
  assert.equal(await stars(p), 12);
  for (let i = 0; i < 2; i++) {
    await p.locator("#replayRound").click();
    for (const letter of "CAT") await tile(p, letter).click();
    assert.equal(await stars(p), 12);
    assert.equal(
      await p.locator("#rewardStars").textContent(),
      "Practice complete",
    );
  }
  assert.equal(
    await p.locator("#flightProgress").getAttribute("aria-valuenow"),
    "1",
  );
  await p.reload();
  await spell(p, "CAT");
  await spell(p, "DOG");
  assert.equal(
    await stars(p),
    12,
    "legacy discoveries and reloads keep their rewards",
  );
  for (const name of ["sounds", "sight", "missing", "rhyme"]) {
    await mode(p, name);
    const clue = await p.locator("#clueButton").getAttribute("aria-label");
    const rewardBefore = await stars(p);
    const value = await answer(p);
    assert.equal(
      await stars(p),
      rewardBefore + 1,
      `${name} first mastery earns a star`,
    );
    if (["sounds", "sight"].includes(name)) {
      const completedFeedback = await p.locator("#feedbackText").textContent();
      await p.locator("#openSettings").click();
      await p.locator("#voiceEnabled").check();
      await p.locator("#voiceEnabled").uncheck();
      await p.locator("#settingsDialog [data-close]").click();
      assert.equal(
        await p.locator("#feedbackText").textContent(),
        completedFeedback,
        "muting a completed activity preserves its success message",
      );
      assert.equal(
        await p.locator("#choices button:not(:disabled)").count(),
        0,
      );
    }
    await p.locator("#replayRound").click();
    assert.equal(
      await p.locator("#clueButton").getAttribute("aria-label"),
      clue,
      `${name} replay keeps the task`,
    );
    await tile(p, value).click();
    assert.equal(
      await stars(p),
      rewardBefore + 1,
      `${name} practice does not award twice`,
    );
  }
  await mode(p, "read");
  assert.equal(
    await p.locator("#exerciseTag").textContent(),
    "LEVEL 1",
    "malformed progress cannot unlock a level",
  );
  for (let i = 0; i < 4; i++) {
    const rewardBefore = await stars(p);
    const sentence = await read(p);
    assert.equal(await stars(p), rewardBefore + 2);
    await p.locator("#replayRound").click();
    assert.equal(
      await p.locator("#exerciseTag").textContent(),
      "LEVEL 1",
      "replay keeps the level even after unlocking the next one",
    );
    assert.equal(
      (await p.locator("#slots .word").allTextContents()).join(" "),
      sentence,
    );
    await read(p);
    assert.equal(await stars(p), rewardBefore + 2);
    await p.locator("#next").click();
  }
  assert.equal(await p.locator("#exerciseTag").textContent(), "LEVEL 2");
  assert.equal(
    await p.locator("#exerciseCount").textContent(),
    "1 / 6",
    "a new reading level starts at its first sentence",
  );
  await mode(p, "trace");
  const beforeTrace = await stars(p);
  await traceLetter(p, "A");
  assert.equal(await stars(p), beforeTrace + 1);
  await p.locator("#replayRound").click();
  await traceLetter(p, "A");
  assert.equal(await stars(p), beforeTrace + 1);
  await p.reload();
  await mode(p, "trace");
  await p.locator("#chooseWord").click();
  await p.getByRole("button", { name: "Trace A", exact: true }).click();
  await traceLetter(p, "A");
  assert.equal(
    await stars(p),
    beforeTrace + 1,
    "trace mastery persists across reloads",
  );
  await first.context.close();
  console.log(
    "PASS: Seven rewarded activities, legacy discovery migration, repeat practice, reloads, and reading-level replay.",
  );

  const shared = await game({ "kid-stars": "9", "aury-words": '{"DOG":true}' });
  const a = shared.page,
    b = await shared.context.newPage();
  await b.goto(`${origin}/words.html?word=EGG`);
  await a.locator("#openCrew").click();
  assert.equal(await a.locator("#crewGrid button:not(:disabled)").count(), 0);
  for (const letter of "EGG") await tile(b, letter).click();
  await a.waitForFunction(
    () => document.getElementById("stars").textContent === "11",
  );
  assert.equal(
    await a.locator("#crewGrid button:not(:disabled)").count(),
    1,
    "open crew menu receives shared rewards",
  );
  await a.locator("#crewDialog [data-close]").click();
  await spell(a, "CAT");
  await b.waitForFunction(
    () => document.getElementById("stars").textContent === "13",
  );
  await spell(b, "CAT");
  assert.equal(
    await stars(b),
    13,
    "another tab's discovery cannot earn a duplicate reward",
  );
  assert.deepEqual(
    await a.evaluate(() => JSON.parse(localStorage.getItem("aury-words"))),
    { DOG: true, EGG: true, CAT: true },
  );
  await a.locator("#openSettings").click();
  await a.locator("#nameInput").fill("LUNA");
  await b.evaluate(() => localStorage.setItem("kid-stars", "33"));
  await a.waitForFunction(
    () => document.getElementById("stars").textContent === "33",
  );
  assert.equal(
    await a.locator("#nameInput").inputValue(),
    "LUNA",
    "shared rewards do not erase a name being edited",
  );
  await a.locator("#settingsDialog [data-close]").click();
  await a.evaluate(() => {
    localStorage.setItem("kid-stars", "40");
    localStorage.setItem("aury-words", '{"SUN":true}');
    const date = new Date(),
      day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    localStorage.setItem(
      "aury-activity",
      JSON.stringify({
        [day]: { taps: "broken", correct: -9, stars: "Infinity", words: [1] },
      }),
    );
  });
  await spell(a, "BEE");
  assert.equal(
    await stars(a),
    42,
    "completion rereads the wallet even without a storage event",
  );
  const activity = await a.evaluate(
    () => Object.values(JSON.parse(localStorage.getItem("aury-activity")))[0],
  );
  assert.deepEqual(activity, { taps: 3, correct: 3, stars: 2, words: 1 });
  assert.deepEqual(
    await a.evaluate(() => JSON.parse(localStorage.getItem("aury-words"))),
    { DOG: true, EGG: true, CAT: true, SUN: true, BEE: true },
  );
  await shared.context.close();
  console.log(
    "PASS: Shared wallet and discoveries merge across tabs, crew refreshes, draft name is preserved, malformed activity repairs.",
  );

  const blocked = await game({ "kid-stars": "3" }, true);
  await spell(blocked.page, "CAT");
  await spell(blocked.page, "CAT");
  await spell(blocked.page, "BEE");
  assert.equal(
    await stars(blocked.page),
    7,
    "failed writes retain unique visit rewards",
  );
  assert.match(
    await blocked.page.locator("#saveStatus").textContent(),
    /this visit/,
  );
  await blocked.context.close();
  const corrupt = await game({
    "kid-stars": "NaN",
    "aury-words": "[]",
    "word-rocket-mastery": '{"spell:CAT":"true"}',
  });
  assert.equal(await stars(corrupt.page), 0);
  await spell(corrupt.page, "CAT");
  assert.equal(await stars(corrupt.page), 2);
  await corrupt.context.close();
  console.log(
    "PASS: Blocked storage and corrupt saves remain playable without duplicate visit rewards.",
  );

  const continuing = await game({
    "aury-words": '{"CAT":true,"DOG":true}',
    "aury-nextup": '{"w":"CAT","e":"🐱"}',
    "word-rocket-settings": '{"voiceEnabled":false,"readingPace":"invalid"}',
  });
  const q = continuing.page;
  const currentWord = () => q.locator("#clueButton").getAttribute("aria-label");
  assert.equal(
    await currentWord(),
    "Hear SUN",
    "stale completed saves advance",
  );
  await tile(q, "S").click();
  await q.reload();
  assert.equal(await currentWord(), "Hear SUN", "unfinished words resume");
  for (const letter of "SUN") await tile(q, letter).click();
  assert.equal(await stars(q), 2);
  assert.equal(
    await q.evaluate(() => JSON.parse(localStorage.getItem("aury-nextup")).w),
    "PIG",
    "completion recommends the next discovery without pressing Next",
  );
  // Playwright never hides a tab, so let this one move on by itself before another page saves.
  await q.waitForFunction(
    () =>
      document.getElementById("clueButton").getAttribute("aria-label") ===
      "Hear PIG",
  );
  const home = await continuing.context.newPage();
  await home.route("**/home-scene.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" }),
  );
  // Home now opens the new Spell game; a direct link still resumes tracing here.
  await home.goto(`${origin}/index.html`);
  assert.equal(
    await home.locator("#hubWordsLink").getAttribute("href"),
    "spell.html",
  );
  await home.goto(`${origin}/words.html?word=PIG`);
  assert.equal(
    await home.locator("#clueButton").getAttribute("aria-label"),
    "Hear PIG",
  );
  assert.equal(new URL(home.url()).searchParams.has("word"), false);
  await home.locator("#next").click();
  assert.equal(
    await home.locator("#clueButton").getAttribute("aria-label"),
    "Hear BUS",
  );
  await home.reload();
  assert.equal(
    await home.locator("#clueButton").getAttribute("aria-label"),
    "Hear BUS",
    "refresh after a Home link follows current progress",
  );
  await home.close();
  await q.reload();
  assert.equal(await currentWord(), "Hear BUS");
  await q.goto(`${origin}/words.html?word=cat&source=test#word-rocket`);
  assert.equal(
    await currentWord(),
    "Hear CAT",
    "explicit picks still allow review",
  );
  assert.equal(
    new URL(q.url()).search,
    "?source=test",
    "other link parameters are preserved",
  );
  assert.equal(new URL(q.url()).hash, "#word-rocket");
  for (const letter of "CAT") await tile(q, letter).click();
  assert.equal(await stars(q), 2);
  await q.locator("#next").click();
  assert.equal(
    await currentWord(),
    "Hear PIG",
    "Next skips existing discoveries",
  );
  await q.goto(`${origin}/words.html?word=invalid`);
  assert.equal(
    await currentWord(),
    "Hear PIG",
    "invalid links use the saved recommendation",
  );

  await mode(q, "letters");
  assert.equal(
    await q
      .locator('#choices button[aria-pressed="true"]')
      .getAttribute("data-value"),
    "A",
  );
  await tile(q, "M").click();
  assert.equal(
    await q.locator('#choices button[aria-pressed="true"]').count(),
    1,
  );
  assert.equal(
    await q
      .locator('#choices button[aria-pressed="true"]')
      .getAttribute("data-value"),
    "M",
  );
  await q.locator("#openSettings").click();
  await q.locator("#lowercase").check();
  await q.locator("#settingsDialog [data-close]").click();
  assert.equal(await q.locator("#slots .slot").textContent(), "m");
  assert.match(
    await q.locator("#letterCaption").textContent(),
    /^m is for Moon/,
  );
  assert.equal(
    await q
      .locator('#choices button[aria-pressed="true"]')
      .getAttribute("data-value"),
    "M",
  );
  await q.keyboard.press("b");
  assert.equal(
    await q
      .locator('#choices button[aria-pressed="true"]')
      .getAttribute("data-value"),
    "B",
  );
  await q.locator("#openSettings").click();
  await q.locator("#lowercase").uncheck();
  assert.equal(
    await q.locator("#readingPace").inputValue(),
    "auto",
    "invalid preferences recover",
  );
  await q.locator("#settingsDialog [data-close]").click();

  await mode(q, "read");
  assert.equal(await q.locator("#exerciseTag").textContent(), "LEVEL 1");
  await tile(q, "I").click();
  await q.locator("#openSettings").click();
  await q.locator("#readingPace").selectOption("starter");
  await q.locator("#settingsDialog [data-close]").click();
  assert.equal(
    await q.locator("#slots .filled").count(),
    1,
    "same-level preferences preserve an unfinished sentence",
  );
  for (const word of ["SEE", "THE", "CAT"]) await tile(q, word).click();
  const readingStars = await stars(q);
  await q.locator("#next").click();
  assert.equal(await q.locator("#exerciseCount").textContent(), "2 / 6");
  await q.locator("#openSettings").click();
  await q.locator("#readingPace").selectOption("longer");
  await q.locator("#voiceSelect").selectOption("rocket-bright");
  await q.locator("#colorVowels").check();
  await q.locator("#settingsDialog [data-close]").click();
  assert.equal(
    await q.locator("#exerciseTag").textContent(),
    "LEVEL 2",
    "parents can choose longer sentences before automatic unlock",
  );
  assert.equal(await q.locator("#exerciseCount").textContent(), "1 / 6");
  assert.equal(
    await stars(q),
    readingStars,
    "changing pace never awards stars",
  );
  await q.reload();
  await mode(q, "read");
  assert.equal(
    await q.locator("#exerciseTag").textContent(),
    "LEVEL 2",
    "reading pace survives other settings and reloads",
  );
  await q.locator("#openSettings").click();
  await q.locator("#readingPace").selectOption("starter");
  await q.locator("#settingsDialog [data-close]").click();
  assert.equal(
    await q.locator("#exerciseTag").textContent(),
    "LEVEL 1",
    "short sentences remain available after trying longer ones",
  );
  for (let i = 0; i < 4; i++) {
    await read(q);
    await q.locator("#next").click();
  }
  assert.equal(
    await q.locator("#exerciseTag").textContent(),
    "LEVEL 1",
    "starter pace stays gentle after automatic unlock",
  );
  await q.reload();
  await mode(q, "read");
  assert.equal(await q.locator("#exerciseTag").textContent(), "LEVEL 1");
  await q.locator("#openSettings").click();
  await q.locator("#readingPace").selectOption("auto");
  await q.locator("#settingsDialog [data-close]").click();
  assert.equal(
    await q.locator("#exerciseTag").textContent(),
    "LEVEL 2",
    "automatic progression can be restored",
  );

  await mode(q, "spell");
  await q.locator("#chooseWord").click();
  const allWords = await q
    .locator("#wordGrid button")
    .evaluateAll((buttons) =>
      Object.fromEntries(
        buttons.map((button) => [
          button.getAttribute("aria-label").match(/^Spell ([A-Z]+)/)[1],
          true,
        ]),
      ),
    );
  await q.evaluate((done) => {
    localStorage.setItem("aury-words", JSON.stringify(done));
    localStorage.setItem("aury-nextup", '{"w":"CAT"}');
  }, allWords);
  await q.goto(`${origin}/words.html?all`);
  assert.equal(
    await currentWord(),
    "Hear DOG",
    "finishing the whole collection still allows review",
  );
  const allDoneStars = await stars(q);
  for (const letter of "DOG") await tile(q, letter).click();
  assert.equal(await stars(q), allDoneStars);
  await q.locator("#next").click();
  assert.equal(await currentWord(), "Hear SUN");
  await continuing.context.close();
  console.log(
    "PASS: Fresh-word recommendations, Home resume, explicit review, alphabet selection, saved reading pace, and complete collections.",
  );

  const layout = await game();
  const phone = layout.page;
  await layout.context.unroute("**/words-scene.js");
  await phone.reload();
  await phone.waitForFunction(() => window.WordRocketScene?.blockCount >= 6);
  const artifacts = process.env.WORDS_ARTIFACTS || "/tmp/word-rocket-polish-qa";
  fs.mkdirSync(artifacts, { recursive: true });
  for (const view of [
    { width: 320, height: 568 },
    { width: 375, height: 667 },
    { width: 375, height: 812 },
    { width: 320, height: 800 },
    { width: 390, height: 844 },
    { width: 568, height: 320 },
    { width: 844, height: 390 },
    { width: 1280, height: 900 },
  ]) {
    await phone.setViewportSize(view);
    for (const name of [
      "spell",
      "trace",
      "letters",
      "sounds",
      "missing",
      "rhyme",
      "sight",
      "read",
    ]) {
      await mode(phone, name);
      await phone.evaluate(() => scrollTo(0, 0));
      assert.equal(
        await phone.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
        `${name} has no horizontal overflow at ${view.width}`,
      );
      const controls = phone.locator(
        "#choices button:visible, #hear:visible, #clueButton:visible, #rocketBuddy:visible, #hint:visible, #next:visible, .trace-tools button:visible",
      );
      for (const control of await controls.all()) {
        const bounds = await control.boundingBox();
        assert.ok(
          bounds.width >= 44 && bounds.height >= 44,
          `${name} touch target is at least 44px at ${view.width}`,
        );
      }
      if (view.width < 1025 && name !== "letters") {
        const next = await phone.locator("#next").boundingBox();
        assert.ok(
          next.y >= 0 && next.y + next.height <= view.height,
          `${name} primary action fits at ${view.width}×${view.height}: ${next.y + next.height}`,
        );
      }
      if (name === "trace" && view.width < 761) {
        const board = await phone.locator("#traceCanvas").boundingBox();
        assert.ok(board.width >= 220 && board.height >= 220);
        assert.ok(
          board.y + board.height <= view.height,
          "the entire tracing path stays visible",
        );
      } else if (name !== "trace") {
        const hear = await phone.locator("#hear").boundingBox(),
          clue = await phone.locator("#clueButton").boundingBox(),
          rocket = await phone.locator("#rocketBuddy").boundingBox();
        assert.ok(
          hear.x + hear.width <= clue.x && clue.x + clue.width <= rocket.x,
          `${name} audio, picture, and rocket have separate hit areas at ${view.width}`,
        );
      }
      if (name === "letters") {
        await tile(phone, "M").click();
        assert.equal(
          await tile(phone, "M").getAttribute("aria-pressed"),
          "true",
        );
        const lastLetter = await tile(phone, "Z").boundingBox();
        if (view.width < 1025)
          assert.ok(
            lastLetter.y + lastLetter.height <= view.height,
            `the whole alphabet fits the phone at ${view.width}×${view.height}: ${lastLetter.y + lastLetter.height}`,
          );
      }
      if (["spell", "trace", "read", "letters"].includes(name))
        await phone.screenshot({
          path: `${artifacts}/${name}-${view.width}.png`,
        });
    }
  }
  // The daily session goes on from here, so its button must be in sight before and after a letter.
  for (const view of [
    { width: 1024, height: 768 },
    { width: 1280, height: 800 },
  ]) {
    await phone.setViewportSize(view);
    await mode(phone, "spell");
    await mode(phone, "trace");
    await phone.evaluate(() => scrollTo(0, 0));
    for (const when of ["before", "after"]) {
      const next = await phone.locator("#next").boundingBox();
      await phone.screenshot({
        path: `${artifacts}/trace-${when}-${view.width}.png`,
      });
      assert.ok(
        next.y + next.height <= view.height,
        `Next fits ${when} a letter at ${view.width}: ${next.y + next.height}`,
      );
      if (when === "after") break;
      const letter = (await phone.locator("#traceLetter").textContent()).trim();
      await traceLetter(phone, letter);
      await phone.locator("#replayRound").waitFor({ state: "visible" });
      await phone.evaluate(() => scrollTo(0, 0));
    }
  }
  for (const view of [
    { width: 320, height: 568 },
    { width: 375, height: 812 },
    { width: 390, height: 844 },
    { width: 568, height: 320 },
  ]) {
    await phone.setViewportSize(view);
    await mode(phone, "read");
    for (let i = 0; i < 6; i++) {
      await phone.evaluate(() => scrollTo(0, 0));
      const next = await phone.locator("#next").boundingBox();
      assert.ok(
        next.y + next.height <= view.height,
        `level-one sentence ${i + 1} fits at ${view.width}: ${next.y + next.height}`,
      );
      await phone.locator("#next").click();
    }
  }
  await phone.setViewportSize({ width: 320, height: 568 });
  await mode(phone, "spell");
  await phone.locator("#chooseWord").click();
  await phone.getByRole("button", { name: "Spell EGG", exact: true }).click();
  await phone.locator("#openSettings").click();
  await phone.locator("#extraLetters").check();
  await phone.locator("#settingsDialog [data-close]").click();
  assert.equal(await phone.locator("#choices button").count(), 5);
  for (const button of await phone.locator("#choices button").all())
    assert.ok((await button.boundingBox()).width >= 44);
  const challengeNext = await phone.locator("#next").boundingBox();
  assert.ok(
    challengeNext.y + challengeNext.height <= 568,
    "extra-letter challenge keeps actions visible on the short phone",
  );
  await phone.locator("#openSettings").click();
  await phone.locator("#extraLetters").uncheck();
  await phone.locator("#settingsDialog [data-close]").click();
  await phone.locator("#openSettings").click();
  await phone.locator("#nameInput").fill("CHARLIES");
  await phone.locator("#nameForm").evaluate((form) => form.requestSubmit());
  for (const button of await phone.locator("#choices button").all())
    assert.ok(
      (await button.boundingBox()).width >= 44,
      "long names keep large letter targets",
    );
  await phone.locator("#openSettings").click();
  await phone.locator("#extraLetters").check();
  await phone.locator("#settingsDialog [data-close]").click();
  for (const button of await phone.locator("#choices button").all())
    assert.ok(
      (await button.boundingBox()).width >= 44,
      "extra-letter challenges keep large letter targets",
    );
  await phone.evaluate(() =>
    localStorage.setItem(
      "aury-sents",
      '{"I SEE THE CAT":true,"I SEE THE DOG":true,"MY DOG CAN RUN":true,"A BEE AND A BIRD":true}',
    ),
  );
  await mode(phone, "read");
  const pair = await phone.locator("#clue").boundingBox(),
    picture = await phone.locator("#clueButton").boundingBox();
  assert.ok(
    pair.width <= picture.width,
    "paired pictures also fit the small-phone fallback",
  );
  await layout.context.close();
  console.log(
    "PASS: Real 3D in eight activities, phone/landscape/desktop layouts, six starter sentences, nonoverlapping 44px touch targets, and long names.",
  );
  assert.deepEqual(errors, []);
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    server.close();
  });
