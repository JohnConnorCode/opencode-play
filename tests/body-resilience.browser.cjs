/* Adversarial checks for loading, lifecycle, persistence, and rendering. */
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
      {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
      }[path.extname(file)] || "application/octet-stream",
    );
    response.end(data);
  });
});
let browser;
(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({
    headless: true,
    args: ["--single-process", "--no-zygote", "--disable-gpu"],
  });
  const context = await browser.newContext({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
  });
  await context.addInitScript(() => {
    localStorage.setItem("body-voice-settings", '{"voice":"native:auto"}');
    window.__speech = [];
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
        cancel() {},
        speak(u) {
          __speech.push(u.text);
        },
      },
    });
    // Shorten only the download watchdog. Production keeps its full timeout.
    const timeout = window.setTimeout;
    window.setTimeout = (callback, delay, ...args) =>
      timeout(callback, delay === 20000 ? 500 : delay, ...args);
    const raf = window.requestAnimationFrame;
    window.__rafTick = 0;
    window.requestAnimationFrame = (callback) =>
      raf((time) => {
        window.__rafTick++;
        window.__insideFrame = true;
        try {
          callback(time);
        } finally {
          window.__insideFrame = false;
        }
      });
    if (sessionStorage.getItem("stall-atlas")) {
      const fetch = window.fetch;
      window.fetch = (url, options) =>
        String(url).includes("body-atlas.glb")
          ? new Promise((resolve, reject) =>
              options?.signal?.addEventListener("abort", () =>
                reject(new DOMException("Aborted", "AbortError")),
              ),
            )
          : fetch(url, options);
    } else if (sessionStorage.getItem("stream-atlas")) {
      window.DecompressionStream = undefined;
      window.__atlasRequests = 0;
      const fetch = window.fetch;
      window.fetch = async (url, options) => {
        if (!String(url).includes("body-atlas.glb")) return fetch(url, options);
        window.__atlasRequests++;
        const mode = sessionStorage.getItem("stream-atlas");
        if (mode === "stalled")
          return new Response(
            new ReadableStream({
              start(output) {
                output.enqueue(new Uint8Array([103, 108, 84, 70]));
                options.signal.addEventListener("abort", () =>
                  output.error(new DOMException("Aborted", "AbortError")),
                );
              },
            }),
          );
        const response = await fetch(url, options),
          data = new Uint8Array(await response.arrayBuffer());
        let offset = 0;
        return new Response(
          new ReadableStream({
            start(output) {
              options.signal.addEventListener("abort", () =>
                output.error(new DOMException("Aborted", "AbortError")),
              );
            },
            async pull(output) {
              if (offset === data.length) return output.close();
              if (offset) await new Promise((resolve) => timeout(resolve, 320));
              if (options.signal.aborted) return;
              const end = Math.min(
                data.length,
                offset + Math.ceil(data.length / 5),
              );
              output.enqueue(data.subarray(offset, end));
              offset = end;
            },
          }),
          { headers: { "Content-Length": String(data.length) } },
        );
      };
    }
  });
  const page = await context.newPage(),
    errors = [],
    failures = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/body.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body:
        `
      window.__renders = [];
      const OriginalRenderer = THREE.WebGLRenderer;
      THREE.WebGLRenderer = function(options) {
        const renderer = new OriginalRenderer(options), originalRender = renderer.render;
        renderer.render = function(world, camera) {
          window.__world = world;
          window.__renders.push(window.__insideFrame ? __rafTick : 0);
          return originalRender.call(this, world, camera);
        };
        return renderer;
      };
      const originalParse = THREE.GLTFLoader.prototype.parse;
      THREE.GLTFLoader.prototype.parse = function(data, base, resolve, reject) {
        originalParse.call(this, data, base, result => {
          if (sessionStorage.getItem("incomplete-atlas")) {
            const remove = [];
            const chamber = sessionStorage.getItem("incomplete-atlas") === "chamber";
            result.scene.traverse(n => { if(chamber ? n.userData.structure === "FJ2424" : n.userData.part === "brain") remove.push(n); });
            remove.forEach(n => n.parent.remove(n));
          }
          resolve(result);
        }, reject);
      };
    ` + fs.readFileSync(path.join(root, "body.js"), "utf8"),
    }),
  );
  const check = async (name, fn) => {
    try {
      await fn();
      console.log("PASS resilience: " + name);
    } catch (error) {
      failures.push(name + ": " + error.message);
      console.log("FAIL resilience: " + name);
    }
  };
  const ready = () =>
    page.waitForFunction(
      () => window.BodyExplorer?.scene.ready,
      {},
      { timeout: 90000 },
    );
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await page.route("**/models/body-atlas.glb.gz", async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto(origin + "/body.html");
  await page.waitForFunction(() => !!window.BodyExplorer);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => {
    BodyExplorer.setSystem("breathing", "lungs");
    document.getElementById("experimentAction").click();
  });
  release();
  await ready();
  await page.unroute("**/models/body-atlas.glb.gz");
  await check("latest experiment survives loading", async () => {
    assert.equal(
      await page.evaluate(() => BodyExplorer.state.experimentStep),
      0,
    );
    assert.ok(
      await page.evaluate(
        () => __world.getObjectByName("lungs").scale.x > 1.08,
      ),
    );
    assert.equal(await page.evaluate(() => __speech.length), 0);
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => new Promise(requestAnimationFrame));
  await check(
    "backgrounding finishes the requested pose and stops audio",
    async () => {
      await page.evaluate(() => {
        document.getElementById("resetExperiment").click();
        document.getElementById("experimentAction").click();
        document.getElementById("hearGuide").click();
        Object.defineProperty(document, "hidden", {
          configurable: true,
          value: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });
      const pose = await page.evaluate(() => BodyExplorer.scene.pose);
      assert.equal(pose.lungExpansion, 1);
      assert.equal(pose.animating, false);
      assert.equal(await page.evaluate(() => SpaceSpeech.active), false);
    },
  );
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await check(
    "camera frames render once and the idle viewer rests",
    async () => {
      await page.evaluate(() => {
        BodyExplorer.select("stomach");
        __renders.length = 0;
      });
      await page.waitForFunction(() => !BodyExplorer.scene.view.moving);
      const frames = await page.evaluate(() =>
        __renders.filter((frame) => frame > 0),
      );
      assert.ok(frames.length > 0);
      assert.equal(
        new Set(frames).size,
        frames.length,
        "duplicate WebGL draws in a camera frame",
      );
      await page.waitForTimeout(100);
      const count = await page.evaluate(() => __renders.length);
      await page.waitForTimeout(200);
      assert.equal(
        await page.evaluate(() => __renders.length),
        count,
        "idle rendering must stop",
      );
    },
  );
  await check("manual zoom cancels slow turning", async () => {
    await page.evaluate(() => {
      document.getElementById("autoRotate").click();
      document.getElementById("zoomIn").click();
    });
    assert.equal(
      await page.evaluate(() => BodyExplorer.scene.view.turning),
      false,
    );
  });
  await check(
    "touch pinch and drag move the camera without selecting an organ",
    async () => {
      await page.locator("#bodyCanvas").scrollIntoViewIfNeeded();
      const box = await page.locator("#bodyCanvas").boundingBox(),
        session = await context.newCDPSession(page),
        x = box.x + box.width / 2,
        y = box.y + box.height / 2,
        before = await page.evaluate(() => ({
          selected: BodyExplorer.state.selected,
          distance: BodyExplorer.scene.view.distance,
        }));
      await page.evaluate(() => SpaceSpeech.say("Hear about this part."));
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [
          { x: x - 30, y, id: 1 },
          { x: x + 30, y, id: 2 },
        ],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [
          { x: x - 60, y, id: 1 },
          { x: x + 60, y, id: 2 },
        ],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      assert.ok(
        await page.evaluate(
          (distance) => BodyExplorer.scene.view.distance < distance,
          before.distance,
        ),
      );
      const camera = await page.evaluate(() =>
        BodyExplorer.scene.camera.position.toArray(),
      );
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y, id: 3 }],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + 60, y: y + 10, id: 3 }],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      assert.notDeepEqual(
        await page.evaluate(() => BodyExplorer.scene.camera.position.toArray()),
        camera,
      );
      assert.equal(
        await page.evaluate(() => BodyExplorer.state.selected),
        before.selected,
      );
      assert.equal(await page.evaluate(() => SpaceSpeech.active), false);
      await session.detach();
    },
  );
  await check("keyboard Home cancels speech", async () => {
    await page.evaluate(() => {
      document.getElementById("hearGuide").click();
      document
        .getElementById("bodyCanvas")
        .dispatchEvent(
          new KeyboardEvent("keydown", { key: "Home", bubbles: true }),
        );
    });
    assert.equal(await page.evaluate(() => SpaceSpeech.active), false);
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => new Promise(requestAnimationFrame));
  await check(
    "an organ tap produces one visual update with motion disabled",
    async () => {
      await page.evaluate(() => {
        __renders.length = 0;
        BodyExplorer.setSystem("digestion", "pancreas");
      });
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      assert.equal(await page.evaluate(() => __renders.length), 1);
      assert.equal(
        await page.evaluate(() => BodyExplorer.state.selected),
        "pancreas",
      );
    },
  );
  await check(
    "stale progress cannot overwrite or re-award discoveries",
    async () => {
      await page.evaluate(() =>
        document.getElementById("startChallenge").click(),
      );
      const target = await page.evaluate(
        () => BodyExplorer.state.quest.questions[0],
      );
      const other = target === "eyes" ? "brain" : "eyes";
      await page.evaluate(
        ({ target, other }) => {
          localStorage.setItem(
            "body-explorer",
            JSON.stringify({
              explored: [target, other, "invalid"],
              solved: [target],
            }),
          );
          localStorage.setItem("kid-stars", "7");
          BodyExplorer.setSystem(BodyExplorer.parts[target].system, target);
        },
        { target, other },
      );
      assert.equal(Number(await page.locator("#stars").textContent()), 7);
      assert.ok(
        await page.evaluate(
          (other) => BodyExplorer.state.explored.includes(other),
          other,
        ),
      );
      assert.equal(
        await page.evaluate(() => BodyExplorer.state.solved.length),
        1,
      );
    },
  );
  await page.evaluate(() => {
    localStorage.setItem("kid-stars", "1e999");
  });
  // A broken gzip must recover automatically through the standard GLB path.
  await page.route("**/models/body-atlas.glb.gz", (route) =>
    route.fulfill({
      body: "bad gzip",
      contentType: "application/octet-stream",
    }),
  );
  await page.goto(origin + "/body.html");
  await check(
    "corrupt gzip recovers through standard GLB; invalid stars stay finite",
    async () => {
      await page.waitForFunction(
        () =>
          window.BodyExplorer?.scene.ready ||
          !document.getElementById("retryModel").hidden,
        {},
        { timeout: 90000 },
      );
      assert.equal(await page.evaluate(() => BodyExplorer.scene.ready), true);
      assert.equal(await page.locator("#stars").textContent(), "0");
      assert.equal(await page.evaluate(() => __speech.length), 0);
    },
  );
  await page.unroute("**/models/body-atlas.glb.gz");
  await page.evaluate(() => sessionStorage.setItem("stall-atlas", "1"));
  await page.goto(origin + "/body.html");
  await check(
    "stalled downloads leave a usable picture view and retry",
    async () => {
      await page
        .locator("#retryModel")
        .waitFor({ state: "visible", timeout: 4000 });
      assert.equal(await page.locator("#bodyIllustration").isVisible(), true);
      await page.evaluate(() => BodyExplorer.select("pancreas"));
      assert.match(await page.locator("#partFact").textContent(), /pancreas/i);
    },
  );
  await page.evaluate(() => {
    sessionStorage.removeItem("stall-atlas");
    sessionStorage.setItem("stream-atlas", "stalled");
  });
  await page.goto(origin + "/body.html");
  await check(
    "a stalled response body is canceled after headers arrive",
    async () => {
      await page
        .locator("#retryModel")
        .waitFor({ state: "visible", timeout: 4000 });
      assert.equal(await page.evaluate(() => __atlasRequests), 1);
      assert.equal(await page.locator("#bodyIllustration").isVisible(), true);
    },
  );
  await page.evaluate(() => sessionStorage.setItem("stream-atlas", "slow"));
  await page.goto(origin + "/body.html");
  await check(
    "slow downloads continue as long as new chunks arrive",
    async () => {
      await page.waitForFunction(
        () =>
          window.BodyExplorer?.scene.ready ||
          !document.getElementById("retryModel").hidden,
        {},
        { timeout: 90000 },
      );
      assert.equal(await page.evaluate(() => BodyExplorer.scene.ready), true);
      assert.equal(await page.evaluate(() => __atlasRequests), 1);
      assert.equal(await page.locator("#bodyIllustration").isVisible(), false);
    },
  );
  await page.evaluate(() => {
    sessionStorage.removeItem("stall-atlas");
    sessionStorage.removeItem("stream-atlas");
    sessionStorage.setItem("incomplete-atlas", "1");
  });
  await page.goto(origin + "/body.html");
  await check(
    "incomplete models cannot leave geometry behind after retry",
    async () => {
      await page
        .locator("#retryModel")
        .waitFor({ state: "visible", timeout: 90000 });
      assert.equal(
        await page.evaluate(() => BodyExplorer.scene.atlas.meshes),
        0,
      );
      await page.evaluate(() => sessionStorage.removeItem("incomplete-atlas"));
      await page.locator("#retryModel").click();
      await ready();
      assert.equal(
        await page.evaluate(() => BodyExplorer.scene.atlas.meshes),
        37,
      );
      assert.equal(
        await page.evaluate(() => BodyExplorer.scene.atlas.chambers.length),
        4,
      );
      assert.equal(await page.locator("#bodyIllustration").isVisible(), false);
    },
  );
  await check(
    "a missing chamber uses picture view and retries the complete atlas",
    async () => {
      await page.evaluate(() =>
        sessionStorage.setItem("incomplete-atlas", "chamber"),
      );
      await page.goto(origin + "/body.html");
      await page
        .locator("#retryModel")
        .waitFor({ state: "visible", timeout: 90000 });
      assert.equal(
        await page.evaluate(() => BodyExplorer.scene.atlas.meshes),
        0,
      );
      assert.equal(await page.locator("#heartRooms").isVisible(), false);
      await page.evaluate(() => sessionStorage.removeItem("incomplete-atlas"));
      await page.locator("#retryModel").click();
      await ready();
      assert.equal(
        await page.evaluate(() => BodyExplorer.scene.atlas.meshes),
        37,
      );
      await page.evaluate(() => BodyExplorer.select("heart"));
      await page.locator("#focusPart").click();
      await page.locator("#insideView").click();
      await page.locator('[data-heart-room="0"]').click();
      assert.equal(
        await page.evaluate(() => BodyExplorer.state.experimentStep),
        0,
      );
    },
  );
  await check(
    "earned stars remain for the visit when storage rejects writes",
    async () => {
      const stars = await page.evaluate(() => {
        localStorage.setItem("kid-stars", "5");
        window.dispatchEvent(new StorageEvent("storage"));
        const setItem = Storage.prototype.setItem;
        Storage.prototype.setItem = () => {
          throw Error("Storage full");
        };
        try {
          document.getElementById("startChallenge").click();
          const questions = BodyExplorer.state.quest.questions;
          for (const id of questions.slice(0, 2)) {
            BodyExplorer.setSystem(BodyExplorer.parts[id].system, id);
            document.getElementById("nextQuestion").click();
          }
          document.getElementById("endChallenge").click();
          BodyExplorer.select("eyes");
          return Number(document.getElementById("stars").textContent);
        } finally {
          Storage.prototype.setItem = setItem;
        }
      });
      assert.equal(stars, 7);
      assert.match(
        await page.locator("#saveStatus").textContent(),
        /this visit/,
      );
    },
  );
  await check(
    "graphics recovery keeps the latest picture-view action and selection",
    async () => {
      await page.evaluate(() => {
        window.__contextLoss = document
          .getElementById("bodyCanvas")
          .getContext("webgl2")
          .getExtension("WEBGL_lose_context");
        __contextLoss.loseContext();
      });
      await page.waitForFunction(() => !BodyExplorer.scene.ready);
      await page.evaluate(() => {
        BodyExplorer.setSystem("breathing", "lungs");
        document.getElementById("experimentAction").click();
        __contextLoss.restoreContext();
      });
      await ready();
      await page.evaluate(() => BodyExplorer.scene.render());
      assert.equal(
        await page.evaluate(() => BodyExplorer.state.experimentStep),
        0,
      );
      assert.ok(
        await page.evaluate(
          () => __world.getObjectByName("lungs").scale.x > 1.08,
        ),
      );
      assert.equal(
        await page.evaluate(() => BodyExplorer.scene.pose.animating),
        false,
      );
      assert.equal(await page.evaluate(() => SpaceSpeech.active), false);
      await page.evaluate(() => __contextLoss.loseContext());
      await page.waitForFunction(() => !BodyExplorer.scene.ready);
      await page.evaluate(() => {
        BodyExplorer.select("pancreas");
        BodyExplorer.scene.focus();
        __contextLoss.restoreContext();
      });
      await ready();
      assert.equal(
        await page.evaluate(() => BodyExplorer.state.selected),
        "pancreas",
      );
      assert.equal(await page.evaluate(() => BodyExplorer.state.closeup), true);
      assert.deepEqual(
        await page.evaluate(() => BodyExplorer.scene.view.target),
        await page.evaluate(() => BodyExplorer.scene.atlas.views.pancreas[0]),
      );
    },
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(failures, []);
  console.log(
    "PASS: Body Explorer resilience, recovery, rendering, and progress checks.",
  );
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close().catch(() => {});
    server.close();
  });
