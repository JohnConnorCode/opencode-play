/* Real 3D quantities, portable audio, mobile controls, and cancellation/recovery. */
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  http = require("node:http");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, ".."),
  artifacts = process.env.MATH_ADVANCED_ARTIFACTS || "/tmp/math-advanced-qa";
fs.mkdirSync(artifacts, { recursive: true });
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split("?")[0]));
  if (!f.startsWith(root + path.sep)) return res.writeHead(403).end();
  fs.readFile(f, (e, d) => {
    if (e) return res.writeHead(404).end();
    res.setHeader(
      "Content-Type",
      {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".mp3": "audio/mpeg",
      }[path.extname(f)] || "application/octet-stream",
    );
    res.end(d);
  });
});
let browser;
(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const origin =
    process.env.MATH_ADVANCED_ORIGIN ||
    `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({
    headless: true,
    args: [
      "--single-process",
      "--no-zygote",
      "--disable-gpu",
      ...(origin.startsWith("https://")
        ? ["--host-resolver-rules=MAP opencode-play.vercel.app 64.29.17.195"]
        : []),
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    hasTouch: true,
  });
  await context.addInitScript(() => {
    window.__random = 0.999;
    Math.random = () => __random;
    window.__plays = [];
    window.__renders = 0;
    Object.defineProperty(window, "speechSynthesis", { value: undefined });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: undefined,
    });
    const NativeAudio = window.Audio;
    window.Audio = function (...args) {
      const a = new NativeAudio(...args);
      let playing;
      a.addEventListener("playing", () => {
        playing = { src: a.src, ended: false };
        __plays.push(playing);
      });
      a.addEventListener("ended", () => {
        if (playing) playing.ended = true;
      });
      return a;
    };
  });
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/vendor/three-r128.min.js", async (route) => {
    const original = origin.startsWith("https://")
      ? await (await fetch(route.request().url())).text()
      : fs.readFileSync(path.join(root, "vendor/three-r128.min.js"), "utf8");
    await route.fulfill({
      contentType: "text/javascript",
      body:
        original +
        `\n(function(){const R=THREE.WebGLRenderer;THREE.WebGLRenderer=function(opts){const r=new R(opts),render=r.render.bind(r);window.__renderer=r;r.render=(s,c)=>{window.__world=s;window.__camera=c;__renders++;return render(s,c);};return r;};})();`,
    });
  });
  const state = () => page.evaluate(() => MathMeadow.state);
  const mode = async (m) => {
    await page.locator(`button[data-mode="${m}"]`).click();
  };
  const stop = async () => {
    if ((await page.locator("#hear").getAttribute("aria-pressed")) === "true")
      await page.locator("#hear").click();
  };
  const nativeUnits = () =>
    page.evaluate(() => {
      const units = [];
      __world.traverse((o) => {
        if (o.isMesh && o.userData.quantity)
          units.push({
            kind: o.userData.quantity.kind,
            group: o.userData.quantity.group,
            ghost: o.userData.quantity.ghost,
            vertices: o.geometry.attributes.position.count,
          });
      });
      return units;
    });
  const build = async (n) => {
    while ((await state()).round.built < n) {
      const value = (await state()).round.built;
      await page.locator(`[data-change="${n - value >= 10 ? 10 : 1}"]`).click();
    }
    await stop();
  };
  await page.goto(origin + "/math.html");
  await page.waitForFunction(() => MathMeadow?.state.graphics === "ready");
  assert.equal((await state()).limit, 100);
  assert.equal((await state()).mode, "build");
  assert.equal((await state()).round.answer, 100);
  assert.equal(await page.evaluate(() => __plays.length), 0);
  assert.equal(
    await page.locator("#hear").isDisabled(),
    false,
    "portable voice works without OS speech",
  );
  const pack = await page.evaluate(() => WordRocketVoicePack);
  const src = (text) =>
    pack.clips[
      String(text)
        .toLowerCase()
        .replace(/[.,!?]/g, "")
        .replace(/\s+/g, " ")
        .trim()
    ] + ".mp3";
  await page.locator("#hear").click();
  await page.waitForFunction(
    (file) => __plays.some((p) => p.src.endsWith(file)),
    src("Build this number. A long block is ten. A small block is one."),
  );
  await page.waitForFunction(
    (file) => __plays.some((p) => p.src.endsWith(file)),
    src(100),
    { timeout: 15000 },
  );
  assert.ok(
    await page.evaluate(() => __plays[0].ended),
    "target waits for prompt playback to finish",
  );
  await stop();
  for (let i = 0; i < 9; i++) await page.locator('[data-change="1"]').click();
  assert.equal((await state()).round.built, 9);
  let units = await nativeUnits();
  assert.equal(units.length, 9);
  assert.ok(units.every((u) => u.kind === "one" && u.vertices > 8));
  await page.locator('[data-change="1"]').click();
  assert.equal((await state()).scene.tens, 1);
  assert.equal((await state()).scene.ones, 0);
  assert.equal((await nativeUnits()).length, 10);
  assert.match(await page.locator("#feedback").textContent(), /Ten ones/);
  await page.locator('[data-change="-1"]').click();
  assert.equal((await state()).scene.tens, 0);
  assert.equal((await state()).scene.ones, 9);
  assert.match(await page.locator("#feedback").textContent(), /ten ones/);
  await page.locator("#checkBuild").click();
  assert.equal((await state()).completed, false);
  assert.equal((await state()).stars, 0);
  assert.equal((await state()).round.built, 9);
  assert.equal(
    await page.locator(".attempt-icon").textContent(),
    "?",
    "wrong build has a visible result without relying on speech",
  );
  await page.screenshot({
    path: path.join(artifacts, "retry-phone.png"),
    fullPage: true,
  });
  await page.locator('[data-change="1"]').tap();
  assert.equal(
    await page.locator(".attempt-icon").count(),
    0,
    "changing the blocks clears the previous mistake",
  );
  await build(100);
  units = await nativeUnits();
  assert.equal(units.length, 100);
  assert.equal(units.filter((u) => u.kind === "ten").length, 100);
  assert.ok(await page.locator('[data-change="1"]').isDisabled());
  assert.ok(await page.locator('[data-change="10"]').isDisabled());
  await page.screenshot({
    path: path.join(artifacts, "hundred-phone.png"),
    fullPage: true,
  });
  await page.locator("#checkBuild").click();
  assert.ok((await state()).completed);
  assert.equal(await page.locator(".attempt-icon").textContent(), "✓");
  await page.screenshot({
    path: path.join(artifacts, "success-phone.png"),
    fullPage: true,
  });
  assert.equal((await state()).stars, 1);
  await page.evaluate(() =>
    document
      .querySelector("#checkBuild")
      .dispatchEvent(new MouseEvent("click", { bubbles: true })),
  );
  assert.equal((await state()).stars, 1);
  await page.locator("#again").click();
  assert.equal((await state()).round.built, 0);
  assert.equal((await nativeUnits()).length, 0);
  await build(100);
  await page.locator("#checkBuild").click();
  assert.equal((await state()).stars, 1);
  assert.equal((await state()).rounds, 1);
  await page.evaluate(() => (__random = 0.37));
  await page.locator("#next").click();
  assert.notEqual((await state()).round.answer, 100);
  await stop();
  console.log(
    "PASS build: default 100 range, true beveled 3D units, 9/10 exchange in both directions, mistakes, bounds, replay and once-only rewards",
  );
  for (const m of ["count", "more", "add", "sub", "find", "seq"]) {
    await mode(m);
    const s = await state();
    units = await nativeUnits();
    if (m === "count") assert.equal(units.length, s.round.answer);
    if (m === "more" || m === "add") {
      assert.equal(units.filter((u) => u.group === 0).length, s.round.a);
      assert.equal(units.filter((u) => u.group === 1).length, s.round.b);
    }
    if (m === "sub") {
      assert.equal(units.length, s.round.a);
      assert.equal(units.filter((u) => u.ghost).length, s.round.b);
      assert.equal(units.filter((u) => !u.ghost).length, s.round.answer);
    }
    if (m === "seq") assert.ok([2, 5, 10].includes(s.round.step));
    const button = page.locator(
      `#answers button[data-value="${s.round.answer}"]`,
    );
    await button.focus();
    await page.keyboard.press("Enter");
    assert.ok((await state()).completed, m);
  }
  await page.evaluate(() => (__random = 0.999));
  await page.locator("#next").click();
  assert.deepEqual((await state()).round.sequence, [80, 90, 100]);
  assert.equal((await state()).round.step, 10);
  await page.screenshot({
    path: path.join(artifacts, "patterns-phone.png"),
    fullPage: true,
  });
  console.log(
    "PASS challenge: visible quantities through 100, comparative groups, addition, subtraction ghosts, numeric 3D choices and 2/5/10 patterns",
  );
  await mode("build");
  await build(21);
  for (const view of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 568, height: 320 },
    { width: 844, height: 390 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize(view);
    await page.evaluate(() => scrollTo(0, 0));
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      `no overflow ${view.width}`,
    );
    for (const control of await page
      .locator("#builder button:visible,#hear,#next,#resetView,#wave")
      .all()) {
      const box = await control.boundingBox();
      assert.ok(
        box.width >= 44 && box.height >= 44,
        `${await control.getAttribute("aria-label")} at ${view.width}: ${JSON.stringify(box)}`,
      );
    }
    const check = await page.locator("#checkBuild").boundingBox();
    assert.ok(
      check.y >= 0 && check.y + check.height <= view.height,
      `Build check fits ${view.width}x${view.height}: ${check.y + check.height}`,
    );
    const geometry = await page.evaluate(() => {
      const box = document.querySelector("#scene").getBoundingClientRect(),
        points = [];
      __world.traverse((o) => {
        if (o.userData.quantity) {
          const p = o.getWorldPosition(new THREE.Vector3()).project(__camera);
          points.push({
            x: ((p.x + 1) * box.width) / 2,
            y: ((1 - p.y) * box.height) / 2,
          });
        }
      });
      return { width: box.width, height: box.height, points };
    });
    assert.ok(
      geometry.points.every(
        (p) =>
          p.x >= 0 &&
          p.x <= geometry.width &&
          p.y >= 0 &&
          p.y <= geometry.height,
      ),
      "quantities fit 3D view",
    );
    await page.screenshot({
      path: path.join(artifacts, `build-${view.width}x${view.height}.png`),
      fullPage: true,
    });
  }
  await build(100);
  for (const view of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(view);
    assert.ok(
      await page.evaluate(() => {
        let good = true;
        __world.traverse((o) => {
          if (o.userData.quantity) {
            const p = o.getWorldPosition(new THREE.Vector3()).project(__camera);
            if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1) good = false;
          }
        });
        return good;
      }),
      `all hundred units fit at ${view.width}`,
    );
    await page.screenshot({
      path: path.join(artifacts, `hundred-${view.width}.png`),
      fullPage: true,
    });
  }
  for (const m of ["count", "more", "sub"]) {
    await mode(m);
    for (const view of [
      { width: 320, height: 568 },
      { width: 568, height: 320 },
      { width: 1280, height: 900 },
    ]) {
      await page.setViewportSize(view);
      const points = await page.evaluate(() => {
        const box = document.querySelector("#scene").getBoundingClientRect(),
          points = [];
        __world.traverse((o) => {
          if (o.userData.quantity) {
            const p = o.getWorldPosition(new THREE.Vector3()).project(__camera);
            points.push({
              x: ((p.x + 1) * box.width) / 2,
              y: ((1 - p.y) * box.height) / 2,
            });
          }
        });
        return { w: box.width, h: box.height, points };
      });
      assert.ok(
        points.points.every(
          (p) => p.x >= 0 && p.x <= points.w && p.y >= 0 && p.y <= points.h,
        ),
        `${m} quantities fit at ${view.width}`,
      );
    }
  }
  await mode("build");
  await build(21);
  await page.setViewportSize({ width: 390, height: 844 });
  const canvas = await page.locator("#scene canvas").boundingBox(),
    beforeOrbit = (await state()).scene.orbit;
  await page.mouse.move(
    canvas.x + canvas.width * 0.4,
    canvas.y + canvas.height * 0.65,
  );
  await page.mouse.down();
  await page.mouse.move(
    canvas.x + canvas.width * 0.7,
    canvas.y + canvas.height * 0.65,
    { steps: 8 },
  );
  await page.mouse.up();
  assert.notEqual((await state()).scene.orbit, beforeOrbit);
  const built = (await state()).round.built;
  await page.locator("#resetView").click();
  assert.equal((await state()).scene.orbit, -0.28);
  assert.equal((await state()).round.built, built);
  await page.locator('[data-change="1"]').tap();
  assert.equal((await state()).round.built, built + 1);
  await page.locator('[data-change="-1"]').tap();
  assert.equal((await state()).round.built, built);
  await stop();
  const touch = await context.newCDPSession(page),
    start = {
      x: canvas.x + canvas.width * 0.45,
      y: canvas.y + canvas.height * 0.7,
    };
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [start],
  });
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: start.x + 70, y: start.y }],
  });
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  assert.notEqual(
    (await state()).scene.orbit,
    -0.28,
    "real horizontal touch turns the scene",
  );
  assert.equal(
    (await state()).round.built,
    built,
    "turning the scene does not change the quantity",
  );
  await page.locator("#resetView").tap();
  await touch.detach();
  const renders = await page.evaluate(() => __renders);
  await page.waitForTimeout(1100);
  assert.equal(
    await page.evaluate(() => __renders),
    renders,
    "reduced motion has no idle frames",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForFunction(() => MathMeadow.state.motion);
  await page.locator("#next").click();
  await build(9);
  // The move takes 0.4 seconds, and a busy machine is through with it before the check can look: the page itself keeps the first picture of the ten.
  await page.evaluate(() => {
    const draw = __renderer.render;
    __renderer.render = (scene, camera) => {
      scene.traverse((o) => {
        if (o.userData.unitIndex === 0 && o.userData.quantity.kind === "ten")
          window.__tenStarts ??= o.position.z;
      });
      return draw(scene, camera);
    };
  });
  await page.locator('[data-change="1"]').click();
  await stop();
  await page.waitForFunction(() => window.__tenStarts !== undefined);
  assert.ok(
    (await page.evaluate(() => __tenStarts)) > -0.4,
    "ten exchange starts from the actual ones positions",
  );
  await page.waitForFunction(() => {
    let z;
    __world.traverse((o) => {
      if (o.userData.unitIndex === 0) z = o.position.z;
    });
    return Math.abs(z + 0.5) < 0.001;
  });
  await page.waitForTimeout(750);
  const settledRenders = await page.evaluate(() => __renders);
  await page.waitForTimeout(150);
  assert.equal(
    await page.evaluate(() => __renders),
    settledRenders,
    "exchange animation settles and stops rendering",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() => !MathMeadow.state.motion);
  console.log(
    "PASS interaction: phones, landscape and desktop, 44px controls, actual 3D orbit/reset, quantities in view and quiet idle rendering",
  );
  await page.locator("#hear").click();
  await page.waitForFunction(
    () => __plays.length > 0 && WordRocketVoice.active,
  );
  await page.locator("#hear").click();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  assert.equal(await page.evaluate(() => WordRocketVoice.active), false);
  assert.equal(await page.locator("#hearLabel").textContent(), "Hear");
  await page.locator("#hear").click();
  await page.locator("#next").click();
  assert.equal(await page.evaluate(() => WordRocketVoice.active), false);
  const extension = await page.evaluate(() => {
    window.__loss = __renderer.getContext().getExtension("WEBGL_lose_context");
    __loss?.loseContext();
    return !!__loss;
  });
  assert.ok(extension);
  await page.waitForFunction(() => MathMeadow.state.graphics === "fallback");
  await page.locator('[data-change="10"]').click();
  assert.equal((await state()).round.built, 10);
  assert.equal(await page.locator(".quantity-preview").count(), 1);
  await stop();
  await page.evaluate(() => __loss.restoreContext());
  await page.waitForFunction(() => MathMeadow.state.graphics === "ready");
  assert.equal((await nativeUnits()).length, 10);
  console.log(
    "PASS recovery: menu, blur and new puzzle cancel the complete audio sequence; real WebGL loss keeps building usable and restores its quantity",
  );
  const decoded = await page.evaluate(async () => {
    const ac = new AudioContext();
    let count = 0;
    for (const [key, clip] of Object.entries(WordRocketVoicePack.clips)) {
      const response = await fetch(`audio/math/meadow-warm/${clip}.mp3`);
      if (!response.ok) throw Error(key + ": missing clip");
      const data = await ac.decodeAudioData(await response.arrayBuffer()),
        samples = data.getChannelData(0);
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
        throw Error(key + ": broken audio");
      count++;
    }
    await ac.close();
    return count;
  });
  assert.equal(decoded, 120);
  console.log(
    "PASS voices: all 120 real number and lesson recordings decode with audible signal and no clipping, without native speech",
  );
  await page.route("**/audio/math/**/*.mp3", (route) => route.abort());
  await page.locator("#hear").click();
  await page.waitForFunction(
    () =>
      !WordRocketVoice.active &&
      document.querySelector("#hearLabel").textContent === "Hear",
  );
  await build(20);
  assert.equal((await state()).round.built, 20);
  await page.locator("#grownups summary").click();
  await page.locator("#range").selectOption("50");
  await page.locator("#grownups summary").click();
  await page.reload();
  assert.equal((await state()).limit, 50);
  assert.equal((await state()).mode, "build");
  await page.evaluate(() =>
    localStorage.setItem("aury-math-settings", '{"limit":5}'),
  );
  await page.reload();
  assert.equal(
    (await state()).limit,
    100,
    "old five-apple cap upgrades to the new challenge range",
  );
  await context.addInitScript(() => {
    Storage.prototype.getItem = Storage.prototype.setItem = () => {
      throw Error("Storage blocked");
    };
  });
  await page.reload();
  assert.equal((await state()).limit, 100);
  await build((await state()).round.answer);
  await page.locator("#checkBuild").click();
  assert.ok(
    (await state()).completed,
    "blocked storage still allows an advanced lesson",
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS failures: missing recordings cannot trap controls, saved challenge range survives reload, no page errors",
  );
  await browser.close();
  browser = null;
  server.close();
})().catch(async (e) => {
  console.error(e);
  await browser?.close();
  server.close();
  process.exitCode = 1;
});
