/* Real chamber exploration, mobile framing, interruption, and recovery. */
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  http = require("node:http");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, "..");
const server = http.createServer((request, response) => {
  const file = path.join(root, decodeURIComponent(request.url.split("?")[0]));
  if (!file.startsWith(root + path.sep)) return response.writeHead(403).end();
  fs.readFile(file, (error, data) => {
    if (error) return response.writeHead(404).end();
    response.setHeader(
      "Content-Type",
      { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[
        path.extname(file)
      ] || "application/octet-stream",
    );
    response.end(data);
  });
});
let browser;
(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  browser = await chromium.launch({
    headless: true,
    args: ["--single-process", "--no-zygote", "--disable-gpu"],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await context.addInitScript(() => {
    localStorage.setItem("body-voice-settings", '{"voice":"native:auto"}');
    window.__speech = { calls: [], active: null, last: null };
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        constructor(text) {
          this.text = text;
        }
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [
          { name: "English", lang: "en-US", localService: true },
        ],
        cancel() {
          __speech.last = __speech.active;
          __speech.active = null;
          __speech.last?.onerror?.();
        },
        speak(u) {
          __speech.active = u;
          __speech.calls.push(u.text);
        },
      },
    });
  });
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/body.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body:
        `
    window.__dropFrames=[];
    const OriginalRenderer=THREE.WebGLRenderer;
    THREE.WebGLRenderer=function(...args){
      const r=new OriginalRenderer(...args),draw=r.render;window.__renderer=r;
      r.render=function(world,camera){
        window.__world=world;
        if(window.BodyExplorer?.state.inside){let drops=0;world.traverse(n=>{if(n.renderOrder===10&&n.visible)drops++});__dropFrames.push(drops)}
        return draw.call(r,world,camera);
      };return r;
    };
  ` + fs.readFileSync(path.join(root, "body.js"), "utf8"),
    }),
  );
  await page.goto(`http://127.0.0.1:${server.address().port}/body.html`);
  await page.waitForFunction(() => window.BodyExplorer?.scene.ready, null, {
    timeout: 90000,
  });
  const state = () => page.evaluate(() => BodyExplorer.state);
  const rooms = [
    "Right atrium",
    "Right ventricle",
    "Left atrium",
    "Left ventricle",
  ];
  const atlas = await page.evaluate(() => BodyExplorer.scene.atlas);
  assert.equal(
    atlas.triangles,
    932170,
    "all atlas geometry remains, including full source detail in the cavities",
  );
  assert.deepEqual(
    atlas.chambers.map((r) => r.name),
    rooms,
  );
  assert.equal(new Set(atlas.chambers.map((r) => r.id)).size, 4);
  assert.ok(
    atlas.chambers.every(
      (r) => r.center.every(Number.isFinite) && r.size.y > 0,
    ),
  );
  assert.equal(
    await page.evaluate(() => __speech.calls.length),
    0,
    "no audio on arrival",
  );
  await page.locator("#organRibbon [data-part=heart]").click();
  await page.locator("#focusPart").click();
  await page.waitForFunction(() => __renderer.info.render.triangles < 100000);
  const outsideTriangles = await page.evaluate(
    () => __renderer.info.render.triangles,
  );
  assert.ok(outsideTriangles > 10000, "real detailed heart remains visible");
  await page.locator("#insideView").click();
  assert.equal(await page.locator("#heartRooms button").count(), 4);
  assert.equal(await page.locator("#heartRoomLabel").isVisible(), false);
  assert.equal(
    await page.locator("#experimentActionLabel").textContent(),
    "Follow a drop",
  );
  assert.equal(
    await page.locator("#partLabels button").count(),
    0,
    "labels leave space for the cutaway",
  );
  const cavityMaterials = await page.evaluate(() => {
    const result = [];
    __world.traverse((n) => {
      if (n.userData.role === "chamber")
        result.push({
          id: n.userData.structure,
          color: n.material.color.getHex(),
          visible: n.visible,
          triangles: n.geometry.index.count / 3,
        });
    });
    return result;
  });
  assert.equal(cavityMaterials.length, 4);
  assert.ok(cavityMaterials.every((r) => r.visible));
  assert.deepEqual(
    Object.fromEntries(cavityMaterials.map((r) => [r.id, r.triangles])),
    {
      FJ2422: 1722,
      FJ2423: 1918,
      FJ2424: 2244,
      FJ2425: 1064,
    },
    "close-up cavities keep their full original source geometry",
  );
  assert.equal(
    new Set(cavityMaterials.map((r) => r.color)).size,
    4,
    "the two sides and upper/lower rooms have distinct teaching colors",
  );
  console.log(
    "PASS heart: four preserved cavities, no invisible body rendering, quiet arrival",
  );
  for (let i = 0; i < 4; i++) {
    await page.locator(`#heartRooms [data-heart-room="${i}"]`).click();
    assert.equal((await state()).experimentStep, i);
    assert.equal(
      await page.locator("#experimentProgress").textContent(),
      `Step ${i + 1} of 4`,
    );
    assert.match(
      await page.locator("#heartRoomLabel").textContent(),
      new RegExp(rooms[i]),
    );
    assert.equal(
      await page.locator("#heartRooms [aria-pressed=true]").count(),
      1,
    );
    const target = await page.evaluate(() => BodyExplorer.scene.view.target);
    assert.ok(
      target.every((v, j) => Math.abs(v - atlas.chambers[i].center[j]) < 1e-6),
      "camera focuses the actual cavity",
    );
    const opaque = await page.evaluate(() => {
      const ids = [];
      __world.traverse((n) => {
        if (n.userData.role === "chamber" && n.material.opacity === 1)
          ids.push(n.userData.structure);
      });
      return ids;
    });
    assert.deepEqual(opaque, [atlas.chambers[i].id]);
    assert.equal(
      await page.evaluate(() => BodyExplorer.scene.pose.animating),
      false,
      "reduced motion shows a finished state",
    );
  }
  assert.deepEqual((await state()).solved, [], "room taps cannot farm stars");
  assert.deepEqual((await state()).explored, ["heart"]);
  await page.locator('[data-heart-room="0"]').focus();
  await page.keyboard.press("Space");
  assert.equal(
    (await state()).experimentStep,
    0,
    "native buttons work with the keyboard",
  );
  await page.locator("#hearGuide").click();
  assert.match(await page.evaluate(() => __speech.active.text), /Right atrium/);
  await page.locator('[data-heart-room="1"]').click();
  assert.equal(
    await page.evaluate(() => __speech.active),
    null,
    "changing rooms cancels the voice",
  );
  await page.evaluate(() => __speech.last?.onend?.());
  assert.equal(
    await page.evaluate(() => SpaceSpeech.active),
    false,
    "late voice callbacks cannot resume playback",
  );
  console.log(
    "PASS heart: direct room controls, actual framing, keyboard, optional cancellable narration",
  );
  const pick = await page.evaluate(() => {
    __world.updateMatrixWorld(true);
    BodyExplorer.scene.camera.updateMatrixWorld(true);
    const nodes = [];
    __world.traverse((n) => {
      if (
        n.isMesh &&
        n.visible &&
        n.material.opacity > 0.32 &&
        BodyExplorer.parts[n.userData.part]
      )
        nodes.push(n);
    });
    const ray = new THREE.Raycaster(),
      box = document.getElementById("bodyCanvas").getBoundingClientRect(),
      active =
        BodyExplorer.scene.atlas.chambers[BodyExplorer.state.experimentStep].id;
    for (let y = -0.6; y <= 0.6; y += 0.06)
      for (let x = -0.65; x <= 0.65; x += 0.06) {
        ray.setFromCamera(new THREE.Vector2(x, y), BodyExplorer.scene.camera);
        const n = ray.intersectObjects(nodes, false)[0]?.object;
        if (n?.userData.role === "chamber" && n.userData.structure !== active) {
          return {
            x: box.left + ((x + 1) * box.width) / 2,
            y: box.top + ((1 - y) * box.height) / 2,
            index: BodyExplorer.scene.atlas.chambers.findIndex(
              (r) => r.id === n.userData.structure,
            ),
          };
        }
      }
  });
  assert.ok(pick, "a second actual 3D cavity is available to tap");
  await page.mouse.click(pick.x, pick.y);
  assert.equal(
    (await state()).experimentStep,
    pick.index,
    "tapping the geometry selects its room",
  );
  for (const size of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 568, height: 320 },
    { width: 768, height: 1024 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize(size);
    await page.locator('[data-heart-room="2"]').click();
    if (size.width <= 650) await page.locator("#experimentAction").click();
    const layout = await page.evaluate(() => {
      const box = (id) => {
        const b = document.getElementById(id).getBoundingClientRect();
        return {
          x: b.x,
          y: b.y,
          width: b.width,
          height: b.height,
          bottom: b.bottom,
        };
      };
      return {
        width: document.documentElement.scrollWidth,
        model: box("modelArea"),
        action: box("experimentAction"),
        label: box("heartRoomLabel"),
        buttons: [...document.querySelectorAll("#heartRooms button")].map(
          (b) => ({ width: b.clientWidth, height: b.clientHeight }),
        ),
        toolInModel: document
          .getElementById("modelArea")
          .contains(document.querySelector(".inside-tools")),
      };
    });
    assert.ok(
      layout.width <= size.width,
      `no horizontal overflow at ${size.width}`,
    );
    assert.ok(layout.buttons.every((b) => b.width >= 44 && b.height >= 44));
    assert.ok(
      layout.label.x >= layout.model.x &&
        layout.label.x + layout.label.width <=
          layout.model.x + layout.model.width,
      "room label fits the model",
    );
    if (size.width <= 650) {
      assert.equal(
        layout.toolInModel,
        false,
        "phone tools leave the model unobstructed",
      );
      if (size.height >= 568) {
        assert.ok(
          layout.model.y >= 0 && layout.action.bottom <= size.height,
          "model and next action fit together on a small phone",
        );
      }
    }
  }
  console.log(
    "PASS heart: 320/390 phones, landscape, tablet, desktop, unobstructed 44px controls",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#resetExperiment").click();
  assert.equal((await state()).experimentStep, -1);
  assert.equal(await page.locator("#heartRoomLabel").isVisible(), false);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForFunction(
    () => !document.getElementById("autoRotate").hidden,
  );
  await page.evaluate(() => {
    __dropFrames = [];
    document.getElementById("experimentAction").click();
  });
  assert.equal(
    await page.evaluate(() => BodyExplorer.scene.pose.animating),
    true,
  );
  await page.waitForFunction(
    () => !BodyExplorer.scene.pose.animating && !BodyExplorer.scene.view.moving,
    null,
    { timeout: 10000 },
  );
  assert.ok(
    await page.evaluate(() => __dropFrames.some((n) => n > 0)),
    "requested drops animate in the actual chamber",
  );
  assert.equal(
    await page.evaluate(() => __dropFrames.at(-1)),
    0,
    "all drops stop on completion",
  );
  const calls = await page.evaluate(() => __speech.calls.length);
  await page.evaluate(() => {
    for (let i = 0; i < 4; i++)
      document.querySelector(`[data-heart-room="${i}"]`).click();
  });
  await page.waitForFunction(
    () => !BodyExplorer.scene.pose.animating && !BodyExplorer.scene.view.moving,
    null,
    { timeout: 10000 },
  );
  assert.equal(
    (await state()).experimentStep,
    3,
    "latest room owns the animation",
  );
  const target = await page.evaluate(() => BodyExplorer.scene.view.target);
  await page.waitForTimeout(300);
  assert.deepEqual(
    await page.evaluate(() => BodyExplorer.scene.view.target),
    target,
    "old camera flights cannot resume",
  );
  assert.equal(
    await page.evaluate(() => __speech.calls.length),
    calls,
    "completion never triggers narration",
  );
  await page.locator('[data-heart-room="0"]').click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() => !BodyExplorer.scene.pose.animating);
  assert.equal(
    await page.evaluate(() => BodyExplorer.scene.pose.animating),
    false,
    "motion preference cancels an active journey",
  );
  console.log(
    "PASS heart: drop animation, quiet completion, rapid interruption, reduced-motion cancellation",
  );
  await page.locator("#insideView").click();
  assert.equal((await state()).inside, false);
  assert.equal((await state()).experimentStep, -1);
  assert.equal(await page.locator("#heartRooms").isVisible(), false);
  assert.equal(
    await page.locator("#experimentActionLabel").textContent(),
    "Start the loop",
    "outside restores the whole circulation experiment",
  );
  await page.locator("#insideView").click();
  await page.locator('[data-heart-room="2"]').click();
  await page.locator("#resetView").click();
  assert.equal((await state()).inside, false);
  assert.equal((await state()).experimentStep, -1);
  assert.equal(await page.locator("#heartRooms").isVisible(), false);
  assert.ok(await page.evaluate(() => BodyExplorer.scene.view.distance > 12));
  await page.locator("#focusPart").click();
  await page.locator("#insideView").click();
  await page.locator('[data-heart-room="1"]').click();
  await page.evaluate(() => {
    window.__loss = __renderer.getContext().getExtension("WEBGL_lose_context");
    __loss.loseContext();
  });
  await page.waitForFunction(() => !BodyExplorer.scene.ready);
  assert.equal(await page.locator("#heartRooms").isVisible(), false);
  assert.equal(await page.locator("#heartRoomLabel").isVisible(), false);
  assert.equal((await state()).experimentStep, -1);
  await page.locator("#organRibbon [data-part=brain]").click();
  await page.evaluate(() => __loss.restoreContext());
  await page.waitForFunction(() => BodyExplorer.scene.ready, null, {
    timeout: 30000,
  });
  assert.equal((await state()).selected, "brain");
  assert.equal((await state()).inside, false);
  await page.locator("#organRibbon [data-part=heart]").click();
  await page.locator("#focusPart").click();
  await page.locator("#insideView").click();
  await page.locator('[data-heart-room="3"]').click();
  assert.equal(
    (await state()).experimentStep,
    3,
    "cutaway still works after graphics recovery",
  );
  assert.equal(
    await page.evaluate(() => BodyExplorer.scene.atlas.chambers.length),
    4,
  );
  assert.deepEqual((await state()).solved, []);
  assert.deepEqual(errors, []);
  console.log(
    "PASS heart: outside/whole resets, graphics fallback and recovery, preserved progress, no runtime errors",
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
