/* Plays Spell, Read and Math the way a child does, in a real browser.
   node tests/learn.browser.cjs [group ...]   groups: spell magic flow story pop feed ride snow same tower slips help act catch road rhyme start beats letter bridge jump share layout-spell layout-read layout-math solid sound swap sums keys report lock offline
   PLAYWRIGHT_MODULE: installed playwright package. CHROMIUM: optional browser path. */
const assert = require("node:assert/strict"), fs = require("node:fs"), http = require("node:http"), path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, ".."), shots = process.env.LEARN_ARTIFACTS || "/tmp/learn-qa";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".jpg": "image/jpeg", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  let name = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (name === "/") name = "/index.html";
  else if (!path.extname(name)) name += ".html"; // Short page names, as on the live site.
  const file = path.join(root, name);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  if (nextRelease && name === "/sw.js") return res.end(fs.readFileSync(file, "utf8").replace(/RELEASE = "[^"]*"/, 'RELEASE = "next"'));
  fs.createReadStream(file).pipe(res);
});
let browser, origin, nextRelease = false;
async function open(page, { size = [1280, 800], store = {}, block, noStorage } = {}) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: size[0] < 1000 });
  const p = await context.newPage();
  p.setDefaultTimeout(25000);
  p.problems = [];
  p.on("pageerror", (e) => p.problems.push(String(e)));
  p.on("console", (m) => m.type() === "error" && !(block && /Failed to load/.test(m.text())) && p.problems.push(m.text()));
  p.on("response", (r) => r.status() >= 400 && p.problems.push(r.status() + " " + r.url()));
  if (block) await p.route(block, (r) => r.abort());
  await p.addInitScript(([s, off]) => {
    if (off) Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } });
    else for (const [k, v] of Object.entries(s)) if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v));
  }, [store, noStorage]);
  await p.goto(origin + "/" + page, { waitUntil: "domcontentloaded" });
  if (/^(index|report)/.test(page)) await p.waitForSelector("#todayLink, #lock, #now");
  else await p.waitForFunction(() => window.Learn?.stage && document.querySelector(".card"));
  return p;
}
// Letter catch waits for real letter sounds and for letters he has met.
async function voiced(p) {
  await p.evaluate(async () => {
    for (const n of [..."satpinmdgok"]) await OwnSounds.put(n, { rate: 24000, long: 0.4, data: Float32Array.from({ length: 9600 }, (_, i) => Math.sin(i / 9) * 0.2) });
    localStorage.setItem("learn-path", JSON.stringify({ met: ["m", "d", "g", "o", "c", "k", "ck"] }));
  });
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.waitForFunction(() => window.Learn?.stage && document.querySelector(".card"));
}
const clean = async (p) => { assert.deepEqual(p.problems, []); await p.context().close(); };
const stored = (p, k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), k);
const at = (p, name) => p.evaluate((n) => {
  const i = Learn.stage.items.find((x) => x.name === n && !x.glow);
  return i && { x: i.box.x + i.box.w / 2, y: i.box.y + i.box.h * 0.55, settled: i.age > 1.2 && i.y < 0.05 };
}, name);
async function settle(p) { await p.waitForFunction(() => Learn.stage.items.length && Learn.stage.items.every((i) => i.age > 1.3 && i.y < 0.4)); }
async function tap(p, name) { const q = await at(p, name); assert.ok(q, name); await p.mouse.click(q.x, q.y); }

async function spellWord(p, slip) {
  await p.waitForSelector(".slot.now");
  const word = await p.evaluate(() => { document.getElementById("peek").click(); return [...document.querySelectorAll(".slot")].map((s) => s.textContent).join(""); });
  await p.waitForFunction(() => ![...document.querySelectorAll(".slot:not(.in)")].some((s) => s.textContent));
  if (slip) {
    const wrong = await p.evaluate((w) => [...document.querySelectorAll(".tile:not(.gone)")].find((t) => t.dataset.c !== w[0]).dataset.c, word);
    await p.keyboard.press(wrong);
    await p.waitForTimeout(800); // Quicker is one mistake.
    await p.keyboard.press(wrong);
    assert.equal(await p.locator(".tile.hint").getAttribute("data-c"), word[0]);
    await over(p);
  }
  for (const c of word) await p.locator(`.tile:not(.gone)[data-c=${c}]`).first().dispatchEvent("click"); // A hinted tile never stops bouncing.
  await p.waitForFunction((n) => document.querySelectorAll(".slot.in").length === n, word.length);
  await p.waitForFunction((w) => JSON.parse(localStorage.getItem("learn-spell") || "{}")[w], word);
  return word;
}
// The cheer lasts two seconds and a busy machine can blink past it, so watch the lasting progress.
const solved = (p, i) => p.waitForFunction((n) => !document.getElementById("party").hidden || document.querySelectorAll("#pips .on").length > n, i);
// The games count in frames, and a busy machine draws few of them: where a game has to get ready, wait by its own clock.
const rest = async (p, s) => { const from = await p.evaluate(() => Learn.stage.time); await p.waitForFunction((to) => Learn.stage.time > to, from + s); };
// A toy, pad or plate by its name, without touching the picture.
// While a hand shows him how, he can only watch.
const over = (p) => p.waitForFunction(() => !document.querySelector(".guide"));
const press = async (p, label) => {
  await over(p);
  await p.waitForFunction((l) => [...document.querySelectorAll(".reach button")].some((b) => b.getAttribute("aria-label") === l), label);
  await p.evaluate((l) => [...document.querySelectorAll(".reach button")].find((b) => b.getAttribute("aria-label") === l).focus(), label);
  await p.keyboard.press("Enter");
};
// A game in the Math menu, by its name.
const TITLES = { pop: "Balloon pop", feed: "Feed the dragon", ride: "All aboard", snow: "Snowballs", same: "Seesaw", tower: "Tall tower", bridge: "Bridges", jump: "Frog jumps", share: "Fair feast" };
const pickGame = (p, kind) => p.locator("#cards .card", { hasText: TITLES[kind] });
// One puzzle of an action game, played with the keyboard only.
async function action(p, kind) {
  const nums = async () => (await p.locator("#sum b").allTextContents()).map((t) => parseInt(t, 10));
  const toys = (n) => p.waitForFunction((n) => document.querySelectorAll(".reach button").length === n, n);
  const push = async (at = 0) => { await over(p); await p.locator(".reach button").nth(at).focus(); await p.keyboard.press("Enter"); };
  const say = async (n) => {
    await over(p);
    await p.waitForFunction(() => document.getElementById("rods").style.visibility !== "hidden");
    await p.getByRole("button", { name: String(n), exact: true }).press("Enter");
  };
  const [a, b] = await nums();
  if (kind === "pop") {
    await p.waitForFunction(() => document.querySelectorAll(".reach button").length > 1);
    const many = await p.locator(".reach button").count(), order = many === 5 && (await p.locator("#sum b").count()) === 5;
    for (let left = many; left; left--) {
      await toys(left);
      await p.waitForFunction((order) => order || document.querySelector("#sum b")?.getAttribute("aria-label"), order);
      const names = await p.locator(".reach button").evaluateAll((l) => l.map((x) => Number(x.getAttribute("aria-label").match(/\d+/)[0])));
      const n = order ? Math.min(...names) : Number((await p.locator("#sum b").first().getAttribute("aria-label")).match(/\d+/)[0]);
      while ((await p.locator(".reach button").count()) === left) { // Before the number is said a tap is only play.
        await push(names.indexOf(n)).catch(() => {});
        await p.waitForTimeout(400);
      }
    }
  } else if (kind === "feed") {
    await p.waitForFunction(() => document.querySelectorAll(".reach button").length > 1);
    const orders = await p.locator("#sum .order").evaluateAll((l) => l.map((o) => [o.dataset.food, Number(o.querySelector("b").textContent)]));
    let left = await p.locator(".reach button").count();
    for (const [food, n] of orders) for (let i = 0; i < n; i++) {
      await toys(left--);
      const names = await p.locator(".reach button").evaluateAll((l) => l.map((x) => x.getAttribute("aria-label")));
      await push(names.findIndex((x) => x.startsWith(food)));
    }
    if (await p.locator("#rods .sunny").count()) {
      await p.waitForFunction(() => [...document.querySelectorAll("#sum .order")].every((o) => o.querySelectorAll("b")[1].textContent === o.querySelector("b").textContent));
      await p.waitForTimeout(600);
      await p.locator("#rods .sunny").press("Enter");
    }
  } else if (kind === "ride") {
    for (let i = 0; i < a + b; i++) { await toys(a + b - i); await push(); }
    await say(a + b);
  } else if (kind === "snow") {
    for (let i = 0; i < b; i++) { await toys(a - i + 1); await push(i % 2 ? a - i : 0); } // A penguin, or the ball itself.
    await say(a - b);
  } else if (kind === "tower") {
    await p.waitForFunction(() => /blocks tall/.test(document.querySelector(".reach button")?.getAttribute("aria-label")));
    const tall = parseInt((await p.locator(".reach button").first().getAttribute("aria-label")).match(/\d+/)[0], 10);
    if (await p.locator(".dotted").count()) return say(tall);
    for (let i = 0; i < tall; i++) {
      await press(p, "box of blocks");
      await p.waitForFunction((n) => document.querySelector("#sum b").textContent === String(n), i + 1);
    }
  } else if (await p.locator(".dotted").count()) await say(Math.abs(a - b));
  else for (let i = Math.min(a, b); i < Math.max(a, b); i++) {
    await toys(2);
    await push(a < b ? 0 : 1);
    await p.waitForFunction(([at, n]) => document.querySelectorAll("#sum b")[at].textContent === String(n), [a < b ? 0 : 1, i + 1]);
  }
}
// Hand out the feast, one plate after the other.
async function deal(p) {
  await p.waitForFunction(() => /left/.test(document.getElementById("sum").textContent) && document.querySelector('.reach [aria-label^="Plate"]'));
  const total = parseInt(await p.locator("#sum b").first().textContent(), 10), plates = await p.locator('.reach [aria-label^="Plate"]').count();
  for (let i = 0; i < total; i++) await press(p, `Plate ${(i % plates) + 1}, ${Math.floor(i / plates)} on it`);
  await p.waitForFunction(() => /^0 left/.test(document.querySelector("#sum b").textContent));
  await p.waitForTimeout(450);
  await p.locator("#rods .big").first().press("Enter");
}
// The first puzzles of Frog jumps and Fair feast: every tap is right, or shows who is next.
async function firstSteps(kind) {
  await Promise.all([[390, 844], [844, 390], [320, 640], [1280, 800]].map(async (size, nth) => {
    const p = await open("numbers.html", { size, store: {} }), tag = `${kind}-steps-${size.join("x")}`, names = { jump: ["Frog"], share: ["Plate 1", "Plate 2"] }[kind];
    await pickGame(p, kind).click();
    for (let i = 0; i < 3; i++) {
      await p.waitForFunction((n) => document.querySelectorAll("#pips .on").length === n && document.querySelector("#sum .goal") && document.querySelectorAll(".reach button").length, i);
      await p.waitForTimeout(1200);
      if (!i) await p.screenshot({ path: `${shots}/${tag}.png` });
      const todo = kind === "jump" ? Number(await p.locator("#sum .goal").textContent()) : parseInt(await p.locator("#sum b").first().textContent(), 10);
      for (let k = 0; k < todo; k++) {
        const b = p.locator(`.reach button[aria-label^="${names[k % names.length]}"]`), r = await b.boundingBox();
        if (!i && !k) assert.ok(r.x > -4 && r.x + r.width < size[0] + 4 && r.width >= 54, `${tag}: ${JSON.stringify(r)}`);
        if (nth === 3 && i === 1) await b.focus(), await p.keyboard.press("Enter"); else await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
        if (kind === "share" && !k) { // The same friend again: the other one is next, and nothing is lost.
          await p.waitForTimeout(500);
          await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
          await p.waitForTimeout(300);
          assert.equal(parseInt(await p.locator("#sum b").first().textContent(), 10), todo - 1);
        }
        await p.waitForTimeout(650);
        if (!i && k === todo - 1) await p.screenshot({ path: `${shots}/${tag}-end.png` });
      }
      await solved(p, i);
    }
    await p.locator("#party h2").waitFor();
    assert.deepEqual((await stored(p, "learn-levels"))[kind], { level: 1, run: 3 });
    await clean(p);
  }));
}
async function listening(kind) {
  const Sound = require("../sound-play.js"), card = { rhyme: "Rhyme time", start: "Same start", beats: "Word drum", letter: "Find the letter" }[kind];
  await Promise.all([[1, [390, 844]], [2, [844, 390]], [3, [320, 640]], [4, [1280, 800]]].map(async ([level, size]) => {
    const p = await open("read.html", { size, store: { "learn-levels": { [kind]: { level, run: 0 } } } }), tag = `${kind}-${level}-${size.join("x")}`;
    if (kind === "letter") { // Not there until three sounds are recorded; then only those are asked for.
      assert.equal(await p.locator("#cards .card", { hasText: card }).count(), 0);
      await p.evaluate(async (level) => { for (const n of [..."satpin"]) await OwnSounds.put(n, { rate: 24000, long: 0.4, data: Float32Array.from({ length: 9600 }, (_, i) => Math.sin(i / 9) * 0.2) }); if (JSON.parse(localStorage.getItem("learn-levels")).letter) throw new Error("what he did with names still counts"); localStorage.setItem("learn-levels", JSON.stringify({ letter: { level, run: 0 } })); }, level);
      await p.reload();
      await p.waitForFunction(() => window.Learn?.stage && document.querySelector(".card"));
    }
    await p.locator("#cards .card", { hasText: card }).click();
    for (let i = 0; i < 3; i++) {
      await p.waitForFunction((n) => document.querySelectorAll("#pips .on").length === n && document.querySelectorAll(".reach button").length > 1, i);
      await p.waitForTimeout(1500);
      const spots = await p.evaluate(() => [...document.querySelectorAll(".reach button")].map((b) => { const r = b.getBoundingClientRect(); return { w: b.getAttribute("aria-label"), l: r.left, t: r.top, r: r.right, b: r.bottom }; })), lead = spots.at(-1).w;
      if (!i) {
        await p.screenshot({ path: `${shots}/${tag}.png` });
        const tray = await p.locator("#tray").boundingBox();
        for (const s of spots) assert.ok(s.l > -9 && s.r < size[0] + 9 && s.t > 60 && s.b < tray.y + 14 && s.r - s.l >= 58, `${tag}: ${JSON.stringify(s)}, tray ${tray.y}`);
      }
      const touch = async (w) => { const s = spots.find((x) => x.w === w); await p.mouse.click((s.l + s.r) / 2, (s.t + s.b) / 2); };
      if (kind === "letter") assert.ok(spots.slice(0, -1).every((s) => /[satpin]$/i.test(s.w)), spots.map((s) => s.w).join());
      if (kind === "letter") { // Only heard, so the check tries them all: wrong ones must do no harm.
        for (const s of spots.slice(0, -1)) {
          await over(p);
          if ((await p.locator("#pips .on").count()) > i || !(await p.locator(".reach button").count())) break;
          i === 1 ? await press(p, s.w) : await touch(s.w);
          await p.waitForTimeout(900);
        }
      } else if (kind === "start" || kind === "rhyme") {
        const family = Object.values(kind === "start" ? Sound.START : Sound.RHYME).find((l) => l.includes(lead)), want = spots.slice(0, -1).find((s) => family.includes(s.w)).w;
        if (!i && level > 1) { // A wrong one first: the turn goes on.
          await touch(spots.slice(0, -1).find((s) => s.w !== want).w);
          await p.waitForTimeout(1200);
          assert.equal(await p.locator("#pips .on").count(), 0);
        }
        i === 1 ? await press(p, want) : await touch(want);
      } else {
        const n = Sound.BEATS.findIndex((l) => l.includes(lead));
        await rest(p, i ? 2.2 : 4); // First he listens: taps before the word do not count.
        for (let k = 0; k < n; k++) { i === 1 ? await press(p, "drum") : await touch("drum"); await rest(p, 0.35); }
      }
      if (!i) await p.waitForTimeout(500), await p.screenshot({ path: `${shots}/${tag}-play.png` });
      await solved(p, i);
    }
    await p.locator("#party h2").waitFor();
    await p.locator("#party .big").first().click();
    await p.waitForFunction(() => document.querySelectorAll(".reach button").length > 1);
    await p.click(".bar .tab[aria-current]");
    await p.waitForTimeout(1200);
    assert.equal(await p.locator("#menu").isVisible(), true);
    await clean(p);
  }));
}
async function play(kind) {
  await Promise.all([1, 2, 3, 4].map(async (level) => {
    const p = await open("numbers.html", { size: level % 2 ? [390, 844] : [1280, 800], store: { "learn-levels": { [kind]: { level, run: 0 } } } });
    await pickGame(p, kind).click();
    await p.waitForTimeout(900);
    await p.screenshot({ path: `${shots}/${kind}-${level}.png` });
    // Every toy he has to touch is on the screen, above the tray.
    const off = await p.evaluate(() => {
      const top = document.getElementById("tray").getBoundingClientRect().top - 22; // The dots of the round stand out above it.
      return [...document.querySelectorAll(".reach button")].filter((b) => { const r = b.getBoundingClientRect(); return r.left < -9 || r.right > innerWidth + 9 || (r.top + r.bottom) / 2 > top; }).map((b) => b.getAttribute("aria-label"));
    });
    assert.deepEqual(off, [], `${kind} ${level}: every toy is in reach`);
    for (let i = 0; i < 3; i++) {
      await p.waitForFunction((n) => document.querySelectorAll("#pips .on").length === n && document.querySelector("#sum b"), i);
      await action(p, kind);
      if (!i) await p.waitForTimeout(1000), await p.screenshot({ path: `${shots}/${kind}-${level}-end.png` });
      if (i < 2) await solved(p, i);
    }
    await p.waitForFunction(() => /All three solved/.test(document.getElementById("party").textContent), null, { timeout: 30000 });
    assert.equal(Object.keys(await stored(p, "learn-sums") || {}).length, 0, `${kind} ${level} was played cleanly`);
    await clean(p);
  }));
}
async function math(kind, top) {
    const run = async (kind, level) => {
      const p = await open("numbers.html", { size: level % 2 ? [1280, 800] : [390, 844], store: { "learn-levels": { [kind]: { level, run: level === 1 ? 3 : 0 } } } });
      await pickGame(p, kind).click();
      const nums = async () => (await p.locator("#sum b").allTextContents()).map((t) => parseInt(t, 10));
      const idle = () => p.waitForTimeout(kind === "bridge" ? 600 : 250);
      if (kind === "bridge") {
        if (level === 5) {
          const [, size, goal] = await nums();
          await p.locator(".num", { hasText: new RegExp(`^${goal / size}$`) }).click();
        } else {
          const target = (await nums()).at(-1), rods = (await p.locator(".rod").allTextContents()).map(Number);
          const given = level === 3 ? (await nums())[0] : 0;
          let pick;
          const find = (i, left, got) => { if (!left) pick = got; else if (left > 0 && i < rods.length && !pick) { find(i + 1, left - rods[i], [...got, i]); if (!pick) find(i + 1, left, got); } };
          find(0, target - given, []);
          for (const i of pick) { await p.locator(".rod").nth(i).click(); await idle(); }
        }
      } else if (kind === "jump") {
        if (level === 6) {
          const [a, b] = await nums();
          await p.locator(".num", { hasText: new RegExp(`^${Math.abs(b - a)}$`) }).click({ timeout: 9000 });
          if (!(await p.locator(".shout").count())) { await p.waitForTimeout(4500); await p.locator(".num", { hasText: new RegExp(`^${Math.abs(b - a)}$`) }).click(); }
        } else {
          const text = await p.locator("#prompt").textContent(), n = text.match(/\d+/g).map(Number);
          const end = n[0] + (/back/.test(text) ? -1 : 1) * n[1] * (n[2] || 1);
          // A finger on the pad itself, where the button for the keyboard lies.
          await p.waitForTimeout(1500); // The view arrives first.
          const r = await p.locator(`.reach button[aria-label="Lily pad ${end}"]`).boundingBox(), spot = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
          await p.mouse.click(spot.x, spot.y);
        }
      } else if (level <= 3) {
        const spots = () => p.evaluate(() => Learn.stage.items.map((i) => ({ x: i.box.x + i.box.w / 2, y: i.box.y + i.box.h / 2 })));
        await settle(p);
        const guests = await spots();
        const total = (await nums())[0];
        for (let i = 0; i < total; i++) { await p.mouse.click(guests[i % guests.length].x, guests[i % guests.length].y); await p.waitForTimeout(60); }
        await p.waitForFunction(() => /^0 left/.test(document.querySelector("#sum b").textContent));
        await p.waitForTimeout(450);
        await p.locator("#rods .big").first().click();
      } else {
        const [a, b] = await nums(), answer = level === 4 ? a / b : a * b;
        await p.locator(".num", { hasText: new RegExp(`^${answer}$`) }).click();
      }
      const cheer = await p.waitForFunction(() => document.querySelector(".shout")?.textContent, null, { timeout: 30000 });
      assert.equal(await cheer.jsonValue(), "★★", `${kind} ${level} solved cleanly`);
      assert.equal(Object.keys(await stored(p, "aury-math")).length, 1);
      await clean(p);
    };
    // Two pages at a time keeps a busy computer honest about timing.
    await Promise.all([1, 2].map(async (lane) => {
      for (let level = lane; level <= top; level += 2)
        await run(kind, level).catch((e) => { throw new Error(`${kind} level ${level}: ${e.message}`); });
    }));
}
async function layout(game) {
    const faults = [], sizes = [[320, 640], [390, 844], [844, 390], [768, 1024], [1440, 900]];
    const check = async (p, what) => {
      await p.waitForTimeout(250);
      const bad = await p.evaluate(() => {
        const out = [];
        if (document.documentElement.scrollWidth > innerWidth) out.push("page scrolls sideways");
        const tray = [...document.querySelectorAll(".tray, .party")].find((t) => !t.hidden);
        if (tray) {
          const top = tray.getBoundingClientRect().top;
          if (top < innerHeight * 0.28) out.push(`tray leaves ${Math.round(top)} of ${innerHeight}`);
        }
        for (const b of document.querySelectorAll("button, a")) {
          const r = b.getBoundingClientRect();
          if (!r.width || b.classList.contains("word") || b.closest("dialog, .ideas, .reach") || getComputedStyle(b).visibility === "hidden") continue;
          if (b.classList.contains("key") ? r.height < 38 : r.height < 36 || r.width < 34) out.push(`small ${b.textContent.trim() || b.id} ${Math.round(r.width)}x${Math.round(r.height)}`);
          if (r.left < -1 || r.right > innerWidth + 1 || (!b.closest(".menu") && r.bottom > innerHeight + 1)) out.push(`off screen ${b.textContent.trim() || b.id}`);
        }
        const boxes = [...document.querySelectorAll(".tray:not([hidden]) button")].filter((b) => !b.closest(".ideas, .slots") && !b.classList.contains("word") && b.getBoundingClientRect().width).map((b) => [b.textContent.trim(), b.getBoundingClientRect()]);
        boxes.forEach(([n, a], i) => boxes.slice(i + 1).forEach(([m, b]) => {
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) out.push(`${n} covers ${m}`);
        }));
        return out;
      });
      if (bad.length) faults.push(`${what}: ${bad.join(", ")}`);
      await p.screenshot({ path: `${shots}/${what.replace(/\W+/g, "-")}.png` });
    };
    await Promise.all(sizes.map(async (size) => {
      const tag = size.join("x"), store = { "learn-levels": { spell: { level: 4, run: 0 }, bridge: { level: 6, run: 0 }, match: { level: 4, run: 0 }, do: { level: 4, run: 0 } } };
      let p;
      if (game === "spell") {
      p = await open("spell.html?word=strawberry", { size, store });
      await p.waitForSelector(".slot.now");
      await check(p, `quest ${tag}`);
      await p.click(".bar .tab[aria-current]");
      const easy = await open("spell.html?word=cat", { size });
      await easy.waitForSelector(".slot.now");
      await easy.waitForTimeout(700);
      await check(easy, `first word ${tag}`);
      await clean(easy);
      await check(p, `worlds ${tag}`);
      await p.evaluate(() => document.getElementById("openMagic").click());
      await check(p, `magic ${tag}`);
      await clean(p);
      } else if (game === "read") {
      p = await open("read.html", { size, store });
      for (const [title, name] of [["Rhyme time", "rhyme"]]) {
        await p.locator("#cards .card", { hasText: title }).click();
        await check(p, `${name} ${tag}`);
        await p.click(".bar .tab[aria-current]");
      }
      await p.locator("#cards .card", { hasText: "Stories" }).click();
      await p.locator("#cards .card").nth(4).click();
      await check(p, `story ${tag}`);
      await clean(p);
      const easy = await open("read.html", { size });
      await easy.locator("#cards .card", { hasText: "Same start" }).click();
      await easy.waitForTimeout(900);
      await check(easy, `first name ${tag}`);
      await clean(easy);
      } else {
      p = await open("numbers.html", { size, store });
      await p.evaluate(() => scrollTo(0, 0));
      await p.screenshot({ path: `${shots}/math-menu-${tag}.png` });
      for (const name of Object.keys(TITLES)) {
        await pickGame(p, name).click();
        if (TITLES[name] && !["bridge", "jump", "share"].includes(name)) await p.evaluate(() => (document.getElementById("rods").style.visibility = "")); // With its answers out.
        await check(p, `${name} ${tag}`);
        await p.click(".bar .tab[aria-current]");
      }
      await clean(p);
      }
    }));
    assert.deepEqual(faults, []);
  }
// Every set of choices a menu shows from its first picture on: there must be one, whole at once, and it stays.
const choices = () => { let last = ""; window.__menus = []; const look = () => { const list = [...document.querySelectorAll("#menu button, #menu a")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; }).map((e) => e.textContent.trim()).join("|"); if (list && list !== last) window.__menus.push((last = list)); requestAnimationFrame(look); }; requestAnimationFrame(look); };
const groups = {
  async menus() {
    for (const [page, least] of [["spell", 13], ["read", 4], ["numbers", 6]]) for (const store of [{}, { "learn-spell": Object.fromEntries(["cat", "dog", "sun"].map((w) => [w, { n: 1, due: 1 }])) }]) {
      const p = await open("report.html", { store });
      await p.addInitScript(choices);
      await p.goto(`${origin}/${page}.html`, { waitUntil: "domcontentloaded" });
      await p.waitForFunction(() => window.__menus.length);
      await p.waitForTimeout(3000);
      const seen = await p.evaluate(() => window.__menus);
      assert.equal(seen.length, 1, `${page}: one menu, not ${seen.length}: ${seen.join("  then  ")}`);
      assert.ok(seen[0].split("|").length >= (page === "spell" && !store["learn-spell"] ? least - 1 : least), `${page}: ${seen[0]}`);
      await clean(p);
    }
  },
  async spell() {
    const p = await open("spell.html", { store: { "aury-words": { CAT: true } } });
    assert.equal(await p.locator("#worlds .card").count(), 8);
    await p.locator("#worlds .card").first().click();
    const made = [];
    for (let i = 0; i < 4; i++) made.push(await spellWord(p, i === 0));
    await p.locator("#party h2").waitFor();
    await p.screenshot({ path: shots + "/spell-party.png" });
    assert.equal(await p.locator("#party .friend").count(), 4);
    await p.locator("#party .friend").first().click();
    await p.waitForFunction(() => document.querySelector("#party .friend b.lit"));
    assert.ok(await p.evaluate(() => Learn.stage.floor <= document.getElementById("party").getBoundingClientRect().top + 30), "the ground ends where the panel begins");
    assert.equal(new Set(made).size, 4);
    const words = await stored(p, "aury-words");
    for (const w of ["cat", ...made]) assert.equal(words[w.toUpperCase()], true);
    assert.ok((await stored(p, "kid-stars")) >= 7);
    // One wrong letter at level 1: the right one waves. Waiting does the same, and that word comes back tomorrow.
    const q = await open("spell.html", { store: { "aury-words": { CAT: true }, "learn-levels": { spell: { level: 1, run: 6 } } } });
    await q.goto(origin + "/spell.html?word=cat", { waitUntil: "domcontentloaded" });
    await q.locator(".slot.now").waitFor();
    assert.equal(await q.locator("#peek").isVisible(), true);
    await q.keyboard.press(await q.evaluate(() => [...document.querySelectorAll("#tiles .tile")].find((t) => t.dataset.c !== "c").dataset.c));
    assert.equal(await q.locator(".tile.hint").getAttribute("data-c"), "c");
    await q.keyboard.press("c");
    assert.equal(await q.locator(".tile.hint").count(), 0);
    await q.locator('.tile.hint[data-c="a"]').waitFor({ timeout: 30000 });
    for (const c of "at") await q.keyboard.press(c);
    await q.waitForFunction(() => JSON.parse(localStorage.getItem("learn-spell") || "{}").cat);
    assert.equal((await stored(q, "learn-spell")).cat.gap, 1);
    await clean(q);
    await p.goto(origin + "/spell.html?word=ELEPHANT", { waitUntil: "domcontentloaded" });
    assert.equal(await spellWord(p), "elephant");
    await clean(p);
  },
  async magic() {
    const p = await open("spell.html");
    await p.click("#openMagic");
    const type = async (w) => { for (const c of w) await p.keyboard.press(c); await p.keyboard.press("Enter"); };
    await p.keyboard.press("x");
    await p.keyboard.press("q"); // No word begins like this: there are still pictures to tap.
    assert.ok(await p.locator(".idea").count() >= 3);
    for (let i = 0; i < 2; i++) await p.keyboard.press("Backspace");
    await type("elefant");
    assert.match(await p.locator(".idea").textContent(), /elephant/);
    for (let i = 0; i < 7; i++) await p.keyboard.press("Backspace");
    await type("egg");
    await type("hen");
    await type("rain");
    await p.waitForFunction(() => JSON.parse(localStorage.getItem("learn-mixes") || "{}").chick, null, { timeout: 30000 });
    assert.ok((await p.evaluate(() => Learn.stage.items.map((i) => i.w))).includes("chick"));
    await p.reload({ waitUntil: "domcontentloaded" });
    await p.click("#openMagic");
    assert.ok((await p.evaluate(() => Learn.stage.items.map((i) => i.w))).includes("chick"), "the world is kept");
    // He cannot read: a picture lights up its letters one by one, and a wrong key changes nothing.
    // Sun and rain change the sky and do not stand on the ground, so another picture.
    await p.locator(".idea").nth(await p.evaluate(() => [...document.querySelectorAll(".idea")].findIndex((b) => LearnWords.by[b.getAttribute("aria-label").slice(5)].kind !== "sky"))).click();
    const w = (await p.locator(".idea").getAttribute("aria-label")).slice(5);
    assert.equal(await p.locator(".idea").count(), 1);
    await p.keyboard.press(w[0] === "q" ? "z" : "q");
    assert.equal(await p.locator("#typed").textContent(), "");
    for (const c of w) {
      assert.equal(await p.locator(".key.hint").textContent(), c);
      await p.locator(".key.hint").dispatchEvent("click");
    }
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${shots}/magic-led.png` });
    assert.equal(await p.locator(".key.hint").count(), 0);
    await p.locator("#cast.hint").dispatchEvent("click");
    await p.waitForFunction((x) => Learn.stage.items.some((i) => i.w === x), w);
    assert.equal(await p.locator("#cast.hint").count(), 0);
    await p.click("#magicBook");
    assert.equal(await p.locator(".book button").count(), await p.evaluate(() => LearnWords.list.length));
    await clean(p);
  },
  // The day's session with everything due: an old word first, a hard letter, a missed sum, and then it is over.
  async flow() {
    // One button on the home page, then every game leads to the next, on a tablet. A page that may not make sound yet waits behind its door.
    const p = await open("index.html", { size: [1024, 768] }), day = require("../learn-logic.js").today(), shot = (name) => p.screenshot({ path: `${shots}/flow-${name}.png` });
    const LIST = ["feed", "lesson", "build", "racen"], pips = (id, n, q = p) => q.waitForFunction(([id, n]) => document.querySelectorAll(id + " .on").length === n && document.querySelectorAll(".reach button").length > 1, [id, n]);
    const names = () => p.locator(".reach button").evaluateAll((l) => l.map((b) => b.getAttribute("aria-label")));
    const PLAY = {
      feed: async (i) => { await pips("#pips", i); await action(p, "feed"); },
      pop: async (i, q) => { await pips("#pips", i, q); await action(q, "pop"); },
      // A page of its own: the letters are joined from the keyboard, then he picks what the word says.
      async lesson() {
        await p.waitForFunction(() => window.lesson);
        await p.click("#who [data-who=pup]");
        for (let n = 0; n < 4; n++) {
          await p.waitForFunction(() => lesson.state.phase === "try");
          await p.waitForTimeout(700);
          for (const [a, b] of [[0, 1], [2, 1]]) {
            const [s, t] = await p.evaluate(([a, b]) => [lesson.seat(a), lesson.seat(b)], [a, b]);
            await p.mouse.move(s.x, s.y);
            await p.mouse.down();
            await p.mouse.move(t.x, t.y, { steps: 16 });
            await p.mouse.up();
            await p.waitForTimeout(250);
          }
          await p.waitForSelector("#cards .card");
          await p.waitForTimeout(700);
          if (!n) await shot("2-game");
          const says = { sit: /seat/, nap: /closed/, sip: /bowl/, tap: /drum/ }[await p.evaluate(() => lesson.state.word)];
          for (const c of await p.locator("#cards .card").all()) if (says.test(await c.getAttribute("aria-label"))) { await c.click(); break; }
          await p.waitForFunction(() => lesson.state.phase === "alive");
          await p.waitForTimeout(1600);
          await p.click("#next");
        }
        await p.waitForSelector("#next.on", { timeout: 12000 });
        await shot("2-end");
        assert.deepEqual((await stored(p, "learn-flow")).done.map((d) => d.k), ["feed", "lesson"]);
        await p.click("#next");
      },
      // And another: he hears a word and finds its letters.
      async build() {
        await p.waitForFunction(() => window.lesson);
        await p.click("#who [data-who=pup]");
        for (let n = 0; n < 4; n++) {
          await p.waitForFunction(() => lesson.state.phase === "build" && document.querySelector("#cards .tile"));
          await p.waitForTimeout(900);
          if (!n) await shot("3-game");
          for (const c of await p.evaluate(() => lesson.state.sounds)) { await p.locator(`#cards .tile[data-ch="${c}"]:not(.gone)`).click(); await p.waitForTimeout(450); }
          await p.waitForFunction(() => lesson.state.phase === "alive");
          await p.waitForTimeout(1300);
          await p.waitForSelector("#next:not([hidden])");
          await p.click("#next");
        }
        await p.waitForSelector("#next.on", { timeout: 12000 });
        await shot("3-end");
        assert.deepEqual((await stored(p, "learn-flow")).done.map((d) => d.k), ["feed", "lesson", "build"]);
        await p.click("#next");
      },
      // The last one is a race: he touches the right wall each time, and at the finish line a house leads home.
      async racen() {
        await p.waitForFunction(() => window.runPage?.ride);
        await p.locator(".begin").click({ force: true, timeout: 4000 }).catch(() => {});
        for (;;) {
          await p.waitForFunction(() => runPage.mode === "end" || (runPage.mode === "run" && runPage.ride.phase === "ask" && runPage.ride.t > 0.4 && !document.getElementById("walls").hidden));
          const now = await p.evaluate(() => {
            if (runPage.mode === "end") return null;
            const i = runPage.ride.i, r = [...document.querySelectorAll("#walls button")].find((b) => b.wall === runPage.run.qs[i].right).getBoundingClientRect();
            return { i, x: r.left + r.width / 2, y: r.top + r.height / 2 };
          });
          if (!now) break;
          if (!now.i) await shot("4-game");
          await p.mouse.click(now.x, now.y);
          await p.waitForFunction((i) => runPage.mode === "end" || runPage.ride.i > i, now.i);
        }
        await p.waitForSelector('#done .go[aria-label="Home"]');
        await p.waitForTimeout(6000);
        await shot("4-end");
        assert.match(p.url(), /run\.html/, "it stays at the end");
        assert.deepEqual((await stored(p, "learn-flow")).done.map((d) => d.k), LIST);
        await p.locator("#done .go").click({ force: true }); // It swells and shrinks: he should see it.
      },
    };
    assert.match(await p.locator("#todayLink").textContent(), /Let.s play!.*Feed the dragon/s);
    await p.waitForTimeout(2500);
    await shot("home");
    await p.click("#todayLink");
    for (const [n, k] of LIST.entries()) {
      await p.waitForURL((u) => u.searchParams.get("flow") === k); // By itself.
      if (k !== "feed") { await PLAY[k](); continue; }
      await p.waitForSelector(".door", { timeout: 4000 }).then(() => shot(`${n + 1}-door`), () => {});
      await p.locator(".door").click({ timeout: 1500 }).catch(() => {});
      await p.waitForFunction(() => !document.querySelector(".door") && document.getElementById("menu").hidden);
      for (let i = 0; i < 3; i++) {
        if (!i) await p.waitForTimeout(3500).then(() => shot(`${n + 1}-game`));
        await PLAY[k](i);
      }
      await p.waitForFunction((n) => document.querySelectorAll("#party .flow .on").length === n, n + 1);
      await p.waitForTimeout(900);
      await shot(`${n + 1}-end`);
      const t = await stored(p, "learn-flow");
      assert.deepEqual(t.done.map((d) => d.k), LIST.slice(0, n + 1));
    }
    const ended = (q) => q.waitForFunction(() => /All done today/.test(document.getElementById("todayTitle")?.textContent));
    await ended(p);
    await clean(p);
    // On another day the last one ends with a party: it says so, stays there, and leads home.
    const e = await open("numbers.html?flow=pop", { size: [1024, 768], store: { "learn-flow": { day, done: LIST.slice(0, 3).map((k) => ({ k, tries: 3, right: 3 })), now: { k: "pop", fresh: false } } } });
    await e.locator(".door").click({ timeout: 4000 }).catch(() => {});
    await e.waitForFunction(() => !document.querySelector(".door") && document.getElementById("menu").hidden);
    for (let i = 0; i < 3; i++) await PLAY.pop(i, e);
    await e.waitForFunction(() => document.querySelectorAll("#party .flow .on").length === 4);
    assert.match(await e.locator("#party").textContent(), /All done for today/);
    await e.waitForTimeout(6000);
    assert.match(e.url(), /numbers\.html/, "it stays at the end");
    await e.locator("#party a.big").click();
    await ended(e);
    await clean(e);
    // Out of a game to the menu: from there on he chooses.
    const q = await open("read.html?flow=rhyme", { size: [390, 844], store: { "learn-flow": { day, done: [{ k: "feed", tries: 3, right: 3 }], now: { k: "rhyme", fresh: true } } } });
    await q.locator(".door").click({ timeout: 1500 }).catch(() => {});
    await q.waitForFunction(() => document.getElementById("menu").hidden);
    await q.click(".bar .tab[aria-current]");
    await q.waitForTimeout(3000);
    assert.equal(await q.locator("#menu").isVisible(), true);
    await clean(q);
  },
  async story() {
    const p = await open("read.html");
    const ids = await p.evaluate(() => Object.keys(LearnRead.STORIES));
    await p.locator("#cards .card", { hasText: "Stories" }).click();
    for (let s = 0; s < ids.length; s++) {
      await p.locator("#cards .card").nth(s).click();
      for (let n = 0; n < 40; n++) {
        const choice = n % 3 ? p.locator("#choices .big").first() : p.locator("#choices .big").last();
        const label = (await choice.getAttribute("aria-label")) || (await choice.textContent());
        await choice.click();
        if (label === "The end") break;
      }
      const right = await p.evaluate((id) => Object.values(LearnRead.STORIES[id].pages).find((x) => x.ask?.[0] === document.getElementById("text").textContent).ask[1], ids[s]);
      await p.locator(`#choices [aria-label="${right}"]`).click();
      await p.locator("#party h2").waitFor();
      assert.equal((await stored(p, "learn-read")).ends[ids[s]].length, 1);
      await p.locator("#party .plain").click();
    }
    await clean(p);
  },
  pop: () => play("pop"),
  async feed() {
    await play("feed");
    // Other food in between: a wrong one says its name, hops back and costs nothing.
    const p = await open("numbers.html", { size: [844, 390], store: { "learn-levels": { feed: { level: 3, run: 0 } } } });
    await pickGame(p, "feed").click();
    await p.waitForFunction(() => document.querySelectorAll(".reach button").length > 1);
    await rest(p, 6); // He has heard the order.
    const food = await p.locator("#sum .order").getAttribute("data-food"), all = () => p.locator(".reach button").evaluateAll((l) => l.map((x) => x.getAttribute("aria-label"))), many = (await all()).length;
    await press(p, (await all()).find((x) => !x.startsWith(food)));
    await rest(p, 1.5);
    assert.equal((await all()).length, many, "the wrong food is back");
    await action(p, "feed");
    assert.equal(await (await p.waitForFunction(() => document.querySelector(".shout")?.textContent)).jsonValue(), "★★");
    await clean(p);
    // Two kinds in one order, on the smallest screens: a kept puzzle comes back as the second one.
    const Memory = require("../number-memory.js"), day = require("../learn-logic.js").today(), two = { want: 7, orders: [["apple", 4], ["carrot", 3]], extra: "" };
    for (const size of [[320, 640], [844, 390]]) {
      const p = await open("numbers.html", { size, store: { "learn-levels": { feed: { level: 2, run: 0 } }, "learn-sums": Memory.learn({}, "feed", two, false, day - 1) } });
      // A number does not come twice in one round, so the kept one only follows a first order that is not 4 or 3.
      const first = async () => { await pickGame(p, "feed").click(); return parseInt(await p.locator("#sum b").first().textContent(), 10); };
      while ([4, 3].includes(await first())) await p.click(".bar .tab[aria-current]");
      await action(p, "feed");
      await solved(p, 0);
      await p.waitForFunction(() => document.querySelectorAll("#sum .order").length === 2 && document.querySelectorAll(".reach button").length === 9);
      await p.waitForTimeout(900);
      await p.screenshot({ path: `${shots}/feed-two-${size.join("x")}.png` });
      const tray = await p.locator("#tray").boundingBox(), row = await p.locator("#sum").boundingBox();
      assert.ok(row.x > -1 && row.x + row.width < size[0] + 1 && tray.y > size[1] * 0.4, `the order fits at ${size}: ${JSON.stringify(row)}, tray ${tray.y}`);
      await action(p, "feed");
      await solved(p, 1);
      await clean(p);
    }
  },
  ride: () => play("ride"),
  snow: () => play("snow"),
  same: () => play("same"),
  tower: () => play("tower"),
  // Letter catch: loose letters fly to their place on the train.
  // Letter road: his name on every size, with a finger, by tapping, and from the keyboard.
  async road() {
    const { roads: paths } = require("../road-play.js");
    await Promise.all([[390, 844], [844, 390], [320, 640], [1280, 800]].map(async (size, nth) => {
      const p = await open("spell.html", { size }), tag = `road-${size.join("x")}`;
      await p.click("#openRoad");
      for (const [i, c] of [..."AURY"].entries()) {
        await p.waitForFunction(([n, c]) => document.querySelectorAll("#roadPips .on").length === n && document.querySelector(".reach button")?.getAttribute("aria-label").endsWith(` ${c}`), [i, c]);
        await p.waitForTimeout(500);
        const car = () => p.evaluate(() => { const r = document.querySelector(".reach button")?.getBoundingClientRect(); return r && [r.left + r.width / 2, r.top + r.height / 2]; });
        const tray = await p.locator("#road").boundingBox(), on = () => p.evaluate(() => document.querySelectorAll("#roadPips .on").length);
        // The scale of the board, as the game works it out.
        const s = Math.min((size[0] * 0.98) / 86, (tray.y + 18 - 42 - 84) / 91), first = await car(), start = paths[c][0][0];
        const at = ([x, y]) => [first[0] + (x - start[0]) * s, first[1] + (y - start[1]) * s];
        for (const [x, y] of paths[c].flat().map(at)) assert.ok(x > 9 * s && x < size[0] - 9 * s && y > 66 + 9 * s && y < tray.y - 18 - 9 * s, `${tag} ${c}: the road lies free, ${x} ${y}, tray ${tray.y}`);
        if (!i) await p.screenshot({ path: `${shots}/${tag}.png` });
        if (i === 1 && nth > 1) for (let k = 0; k < 40 && (await car()); k++) { // By tapping, and from the keyboard.
          if (nth === 3) await p.evaluate(() => document.querySelector(".reach button")?.focus()), await p.keyboard.press("Enter");
          else { const q = await car(); if (q) await p.mouse.click(...q); }
          await p.waitForTimeout(450);
        } else for (const [n, road] of paths[c].entries()) {
          await p.waitForTimeout(80); // A quick child does not wait for the car.
          await p.mouse.move(...at(road[0]));
          await p.mouse.down();
          for (let j = 0; j < road.length; j += 5) await p.mouse.move(...at(road[j]));
          if (!i && !n) await p.screenshot({ path: `${shots}/${tag}-half.png` });
          await p.mouse.move(...at(road.at(-1)));
          await p.mouse.up();
        }
        if (!i) await p.waitForTimeout(1900), await p.screenshot({ path: `${shots}/${tag}-toy.png` });
        assert.ok((await on()) >= i);
      }
      await p.waitForFunction(() => /You wrote your name!/.test(document.getElementById("party").textContent));
      await p.screenshot({ path: `${shots}/${tag}-end.png` });
      await p.locator("#party .big").first().click();
      await p.waitForFunction(() => document.querySelectorAll("#roadPips i").length === 3);
      await p.click(".bar .tab[aria-current]"); // Leaving right away: nothing goes on.
      await p.waitForTimeout(1200);
      assert.equal(await p.locator("#menu").isVisible(), true);
      await clean(p);
    }));
  },
  async catch() {
    const labels = (p) => p.evaluate(() => [...document.querySelectorAll(".reach button")].map((b) => b.getAttribute("aria-label")));
    await Promise.all([[1, [390, 844]], [2, [1280, 800]], [3, [844, 390]], [4, [320, 640]], [4, [1280, 800]]].map(async ([level, size]) => {
      const p = await open("spell.html", { size, store: { "learn-name": 3, "learn-levels": { catch: { level, run: 0 } } } });
      assert.equal(await p.locator("#openCatch").isVisible(), false, "no letter catch before its sounds are recorded");
      assert.equal(await p.locator("#openSwitch").isVisible(), false);
      await voiced(p);
      await p.click("#openCatch");
      for (let i = 0; i < 3; i++) {
        await p.waitForFunction((n) => document.querySelectorAll("#catchPips .on").length === n && document.querySelectorAll(".reach button").length > 3, i);
        await p.waitForTimeout(1200);
        const word = (await labels(p)).at(-1);
        assert.ok(["ant", "pan", "cat", "dog", "pig", "map", "cap"].includes(word), word);
        if (!i) {
          await p.screenshot({ path: `${shots}/catch-${level}-${size.join("x")}.png` });
          const tray = await p.locator("#catch").boundingBox(), W = size[0];
          for (const b of await p.locator('.reach button[aria-label^="Letter"]').all()) {
            const r = await b.boundingBox();
            assert.ok(r.x > -9 && r.x + r.width < W + 9 && r.y > 60 && r.y + r.height * 0.8 < tray.y, `level ${level} at ${size}: a letter is out of reach ${JSON.stringify(r)}, tray ${tray.y}`);
          }
        }
        for (const [k, c] of [...word].entries()) {
          const left = (await labels(p)).length;
          if (k % 2) { // A finger, on a letter that moves.
            const r = await p.locator(`.reach button[aria-label="Letter ${c}"]`).first().boundingBox();
            await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
          } else await press(p, `Letter ${c}`);
          if (k < word.length - 1) await p.waitForFunction((n) => document.querySelectorAll(".reach button").length === n - 1, left);
          if (!i && k === 1) await p.waitForTimeout(700), await p.screenshot({ path: `${shots}/catch-${level}-${size.join("x")}-half.png` });
        }
        if (!i) await p.waitForTimeout(1900), await p.screenshot({ path: `${shots}/catch-${level}-${size.join("x")}-full.png` });
      }
      await p.waitForFunction(() => !document.getElementById("party").hidden);
      assert.equal(Object.keys(await stored(p, "learn-spell")).length, 3);
      await clean(p);
    }));
    // His own name comes first, and it is no word of the book.
    await Promise.all([[390, 844], [320, 640], [844, 390]].map(async (size) => {
      const p = await open("spell.html", { size });
      await p.click("#openName");
      await p.waitForFunction(() => document.querySelectorAll(".reach button").length === 5);
      await p.waitForTimeout(1200);
      await p.screenshot({ path: `${shots}/name-${size.join("x")}.png` });
      for (const c of "aury") await press(p, `Letter ${c}`), await p.waitForTimeout(300);
      await p.waitForTimeout(2200);
      await p.screenshot({ path: `${shots}/name-${size.join("x")}-full.png` });
      await p.waitForFunction(() => !document.getElementById("party").hidden);
      assert.equal(await stored(p, "learn-name"), 1);
      assert.equal(await stored(p, "learn-spell"), null);
      await clean(p);
    }));
    // The wrong one twice: it comes back, the right one is shown, and the word still ends. Then he leaves in mid flight.
    const p = await open("spell.html", { store: { "learn-name": 3, "learn-levels": { catch: { level: 2, run: 0 } } } });
    await voiced(p);
    await p.click("#openCatch");
    await p.waitForFunction(() => document.querySelectorAll(".reach button").length === 5);
    const all = await labels(p), word = all.at(-1), wrong = all.slice(0, -1).find((l) => !word.includes(l.at(-1)));
    for (let i = 0; i < 2; i++) { await press(p, wrong); await p.waitForTimeout(900); }
    assert.equal((await labels(p)).length, 5);
    for (const c of word.slice(0, 2)) await press(p, `Letter ${c}`);
    await p.click(".bar .tab[aria-current]");
    await p.waitForTimeout(2000);
    assert.equal(await p.locator("#menu").isVisible(), true);
    assert.equal(await stored(p, "learn-spell"), null);
    await clean(p);
  },
  // The listening games: nothing to read, he hears and touches.
  // My first book: five short pages, and a touch on the toy turns each one.
  rhyme: () => listening("rhyme"),
  start: () => listening("start"),
  beats: () => listening("beats"),
  letter: () => listening("letter"),
  // A wrong number ends well: they count together, the right one glows, and the sum is kept for later.
  async help() {
    // Wrong twice in every kind of game: a hand shows it, nothing is done for him, he finishes it, gets both stars, and it counts as help.
    const wrongTwice = async (p, wrong) => { for (let i = 0; i < 2; i++) { await wrong(i); await p.waitForTimeout(800); } };
    const taught = async (p, skill, finish) => {
      await p.waitForSelector(".guide i.on", { timeout: 15000 });
      await p.waitForTimeout(900);
      await p.screenshot({ path: `${shots}/help-${skill}.png` });
      assert.equal(await p.locator(".shout").count(), 0);
      await over(p);
      await finish();
      assert.equal(await (await p.waitForFunction((k) => (JSON.parse(localStorage.getItem("learn-marks") || "{}")[k] || [0])[0] && "ok", skill)).jsonValue(), "ok");
      assert.deepEqual((await stored(p, "learn-marks"))[skill], [1, 0, 1], skill);
      await clean(p);
    };
    const sums = async (kind, level) => {
      const p = await open("numbers.html", { size: [1024, 768], store: { "learn-levels": { [kind]: { level, run: 0 } } } });
      await pickGame(p, kind).click();
      return p;
    };
    let p = await sums("feed", 2);
    await p.waitForFunction(() => document.querySelectorAll(".reach button").length > 1);
    await wrongTwice(p, () => p.locator("#rods .sunny").click()); // "Full!" before he ate anything.
    await taught(p, "feed", () => action(p, "feed"));
    p = await sums("pop", 2);
    await p.waitForFunction(() => document.querySelector("#sum b")?.getAttribute("aria-label") && document.querySelectorAll(".reach button").length > 1);
    await p.waitForTimeout(6500); // He has heard which one.
    const n = (await p.locator("#sum b").first().getAttribute("aria-label")).match(/\d+/)[0];
    const others = (await p.locator(".reach button").evaluateAll((l) => l.map((b) => b.getAttribute("aria-label")))).filter((l) => l !== `balloon ${n}`);
    await wrongTwice(p, async (i) => { if (i) await p.waitForTimeout(2500); await press(p, others[0]); });
    await taught(p, "pop", () => action(p, "pop"));
    for (const kind of ["same", "tower"]) {
      p = await sums(kind, 3);
      await p.waitForFunction(() => document.querySelectorAll("#rods .dotted").length > 1);
      const right = kind === "same"
        ? await p.locator("#sum b").allTextContents().then((t) => String(Math.abs(t[0] - t[1])))
        : (await p.locator(".reach button").first().getAttribute("aria-label")).match(/\d+/)[0];
      await p.locator(`#rods .dotted:not([aria-label="${right}"])`).first().click();
      await p.waitForTimeout(1500);
      assert.equal(await p.locator("#rods .hint").count(), 0, "after the first wrong one nothing is given away");
      await p.waitForFunction((n) => document.querySelector(".guide") || void document.querySelector(`#rods .dotted:not([aria-label="${n}"])`)?.click(), right, { polling: 600, timeout: 25000 });
      await taught(p, kind, () => p.locator(`#rods .dotted[aria-label="${right}"]`).press("Enter"));
    }
    // Spelling: the letter, and where it goes.
    p = await open("spell.html", { size: [390, 844], store: { "learn-levels": { spell: { level: 2, run: 0 } }, "aury-words": { FROG: true } } });
    await p.locator("#worlds .card").first().click();
    await spellWord(p, true);
    await p.waitForFunction(() => JSON.parse(localStorage.getItem("learn-marks") || "{}").spell);
    assert.deepEqual((await stored(p, "learn-marks")).spell, [1, 0, 1]);
    await clean(p);
    // Leaving in the middle of it: the hand and its voice go too.
    p = await sums("feed", 2);
    await p.waitForFunction(() => document.querySelectorAll(".reach button").length > 1);
    await wrongTwice(p, () => p.locator("#rods .sunny").click());
    await p.waitForSelector(".guide");
    await p.click(".bar .tab[aria-current]");
    assert.equal(await p.locator(".guide").count(), 0);
    await p.waitForTimeout(2000);
    assert.equal(await p.locator("#menu").isVisible(), true);
    await clean(p);
  },
  async slips() {
    let p = await open("numbers.html");
    await pickGame(p, "snow").click();
    const [a] = (await p.locator("#sum b").allTextContents()).map((t) => parseInt(t, 10));
    await p.waitForFunction((n) => document.querySelectorAll(".reach button").length === n, a + 1);
    // A finger this time.
    const box = await p.locator(".reach button").first().boundingBox();
    await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await p.waitForFunction(() => document.getElementById("rods").style.visibility !== "hidden");
    await p.locator(`.dotted:not([aria-label="${a - 1}"])`).first().click();
    await p.waitForTimeout(5000); // They count together, and how many there are is still his to say.
    await p.screenshot({ path: shots + "/slip.png" });
    assert.equal(await p.locator(".dotted.hint").count(), 0);
    assert.equal(Object.keys(await stored(p, "learn-sums")).length, 1);
    const right = () => p.waitForFunction((n) => (document.querySelector(`.dotted[aria-label="${n}"]`)?.click(), document.querySelector(".shout")?.textContent), a - 1, { polling: 700 });
    assert.equal(await (await right()).jsonValue(), "★★");
    await clean(p);
    // One bite too many comes back out, and then it is right.
    p = await open("numbers.html", { store: { "learn-levels": { feed: { level: 2, run: 0 } } } });
    await pickGame(p, "feed").click();
    const want = parseInt(await p.locator("#sum b").first().textContent(), 10);
    for (let i = 0; i <= want; i++) {
      await p.waitForFunction((n) => document.querySelectorAll(".reach button").length === n, want + 2 - i);
      await p.locator(".reach button").first().press("Enter");
    }
    await p.waitForTimeout(700);
    await p.locator("#rods .sunny").click();
    await p.waitForFunction((n) => document.querySelectorAll("#sum b")[1].textContent === String(n) && document.querySelectorAll(".reach button").length === 2, want);
    await p.locator("#rods .sunny").click();
    await p.waitForFunction(() => document.querySelector(".shout")?.textContent === "★★");
    // Leaving in the middle of a throw leaves nothing behind.
    await p.click(".bar .tab[aria-current]");
    await pickGame(p, "ride").click();
    await p.locator(".reach button").first().press("Enter");
    await p.click(".bar .tab[aria-current]");
    await p.waitForTimeout(2500);
    assert.equal(await p.locator(".shout").count(), 0);
    assert.equal(await p.locator("#menu").isVisible(), true);
    await clean(p);
  },
  async bridge() {
    await math("bridge", 6);
    // The first ones: block by block, in the tray or in the canyon itself.
    await Promise.all([[390, 844], [844, 390], [1280, 800]].map(async (size) => {
      const p = await open("numbers.html", { size, store: {} }), tag = size.join("x");
      await pickGame(p, "bridge").click();
      for (let i = 0; i < 3; i++) {
        await p.waitForFunction((n) => document.querySelectorAll("#pips .on").length === n && document.querySelector("#sum .goal") && document.querySelectorAll(".rod").length && !document.querySelector(".shout"), i);
        const want = await p.locator(".rod").count();
        assert.equal(Number(await p.locator("#sum .goal").textContent()), want);
        if (!i) { // First he gets time. Then one block waves, never more.
          assert.equal(await p.locator(".rod.hint").count(), 0);
          await p.locator(".rod.hint").first().waitFor();
          assert.equal(await p.locator(".rod.hint").count(), 1);
          await p.screenshot({ path: `${shots}/steps-${tag}.png` });
        }
        for (let k = 0; k < want; k++) {
          if (i === 1) { // A finger on the gap itself.
            const gap = await p.evaluate(() => { const s = Learn.stage; return s.view ? s.view.project(0, -0.18, 0.475) : { x: s.W / 2, y: s.horizon + (s.floor - s.horizon) * 0.3 + 8 }; });
            await p.mouse.click(gap.x, gap.y);
          } else await p.locator(".rod").nth(k).dispatchEvent("click"); // A waving block never stops moving.
          await rest(p, 0.65);
        }
        if (!i) await p.screenshot({ path: `${shots}/steps-${tag}-full.png` });
        await solved(p, i);
      }
      await p.locator("#party h2").waitFor();
      assert.deepEqual((await stored(p, "learn-levels")).bridge, { level: 1, run: 3 });
      await clean(p);
    }));
  },
  async jump() { await math("jump", 6); await firstSteps("jump"); },
  async share() { await math("share", 5); await firstSteps("share"); },

  "layout-spell": () => layout("spell"),
  "layout-read": () => layout("read"),
  "layout-math": () => layout("math"),
  // The solid world: toys are built, a pull turns the view, a tap spins a toy, and without WebGL it is painted.
  async solid() {
    let p = await open("spell.html?world", { store: { "aury-world": { world: "farm", words: ["castle"] } } });
    await p.waitForFunction(() => Learn.stage.view?.stats().actors > 0 && Learn.stage.items[0].box);
    const box = () => p.evaluate(() => ({ ...Learn.stage.items[0].box }));
    const from = await box(), empty = await p.evaluate(() => ({ x: 60, y: Learn.stage.floor - 30 }));
    await p.mouse.move(empty.x, empty.y);
    await p.mouse.down();
    await p.mouse.move(empty.x + 160, empty.y, { steps: 6 });
    await p.waitForTimeout(300);
    assert.ok(Math.abs((await box()).x - from.x) > 3, "pulling the ground turns the view");
    await p.mouse.up();
    const b = await box();
    await p.mouse.click(b.x + b.w / 2, b.y + b.h / 2);
    assert.ok(await p.evaluate(() => Learn.stage.items[0].whirl > 1), "a tap spins the toy");
    await p.evaluate(() => Learn.stage.spellOut(["c", "at"]));
    assert.deepEqual(await p.evaluate(() => Learn.stage.items.map((i) => i.w)), ["castle"], "balloon letters are never kept");
    await p.evaluate(() => { Object.defineProperty(Learn.stage.view, "ok", { value: false }); });
    await p.waitForFunction(() => Learn.stage.view === null && Learn.stage.items[0].box);
    await clean(p);
  },
  async swap() {
    for (const [level, size] of [[1, [390, 844]], [2, [1280, 800]], [3, [844, 390]]]) {
      const p = await open("spell.html", { size, store: { "learn-path": { build: [[1, 4, 4], [2, 4, 4], [3, 4, 4]] }, "learn-levels": { switch: { level, run: 0 } } } });
      await p.click("#openSwitch");
      const made = [];
      for (let i = 0; i < 5; i++) {
        await p.waitForFunction((n) => document.querySelectorAll("#swapPips .on").length === n && document.querySelector("#swapTiles .tile:not(.gone)") && document.querySelector("#swapGoal").dataset.w !== document.querySelector("#swapWord").textContent, i);
        const [from, to] = await p.evaluate(() => [[...document.querySelectorAll("#swapWord .slot")].map((s) => s.textContent).join(""), document.querySelector("#swapGoal").dataset.w]);
        const at = [...from].findIndex((c, k) => c !== to[k]);
        assert.equal(await p.locator("#swapWord .slot.now").count(), (await p.evaluate(() => Learn.level("switch", 3))) === 1 ? 1 : 0); // He may climb a level on the way.
        if (i === 0) { // Two wrong letters: he is shown the way.
          await p.locator("#swapWord .slot").nth(at).click();
          const wrong = p.locator(`#swapTiles .tile:not([data-c="${to[at]}"])`).first();
          await wrong.click();
          assert.equal(await p.locator("#swapTiles .hint").count(), 0, "after the first wrong one he only hears it again");
          await p.waitForTimeout(800);
          await wrong.click();
          assert.equal(await p.locator("#swapTiles .hint").getAttribute("data-c"), to[at]);
          await p.waitForTimeout(500);
          await p.screenshot({ path: `${shots}/swap-${level}.png` });
          await over(p);
        } else await p.locator("#swapWord .slot").nth(at).click();
        await p.locator(`#swapTiles .tile[data-c="${to[at]}"]`).dispatchEvent("click");
        await p.waitForFunction((w) => Learn.stage.items.some((x) => x.w === w && x.still), to);
        made.push(to);
        if (i === 1) { await p.waitForTimeout(700); await p.screenshot({ path: `${shots}/swap-made-${level}.png` }); }
      }
      await p.waitForSelector("#party:not([hidden])");
      await p.screenshot({ path: `${shots}/swap-party-${level}.png` });
      const known = await stored(p, "learn-spell");
      made.forEach((w) => assert.ok(known[w]?.due, w));
      assert.equal(known[made[0]].hard, 1);
      assert.deepEqual(await stored(p, "learn-marks"), { switch: [5, 4, 1] });
      await clean(p);
    }
    // Old friends come back, and a slip is remembered against its sound.
    const p = await open("spell.html", { store: { "learn-spell": { ship: { n: 1, due: 1 }, cat: { n: 1, due: 1 }, dog: { n: 1, due: 1 } } } });
    await p.click("#openFriends");
    assert.equal(await p.locator("#pips i").count(), 3);
    const word = await spellWord(p, true);
    await p.waitForFunction(() => localStorage.getItem("learn-sounds"));
    const sounds = await stored(p, "learn-sounds"), first = await p.evaluate((w) => LearnLogic.chunks(w)[0], word);
    assert.equal(sounds[first][1], 1);
    assert.ok((await stored(p, "learn-spell"))[word].hard);
    await clean(p);
  },
  async sums() {
    const L = require("../learn-logic.js"), Memory = require("../number-memory.js"), day = L.today();
    let seeded = {};
    // Three sums he missed three days ago; the round brings back two, second and fourth.
    for (const p of [{ target: 5, need: [2, 3], rods: [2, 3, 1] }, { target: 4, need: [1, 3], rods: [1, 3, 2] }, { target: 5, need: [1, 4], rods: [1, 4, 2] }])
      seeded = Memory.learn(seeded, "bridge", { kind: "make", given: 0, ...p }, false, day - 3);
    let p = await open("numbers.html", { store: { "learn-sums": seeded, "learn-levels": { bridge: { level: 1, run: 3 } } } });
    await pickGame(p, "bridge").click();
    for (let i = 0; i < 4; i++) {
      await p.waitForFunction((n) => document.querySelectorAll("#pips .on").length === n && document.querySelector(".rod"), i);
      const target = parseInt((await p.locator("#sum b").allTextContents()).at(-1), 10), rods = (await p.locator(".rod").allTextContents()).map(Number);
      let pair;
      for (let a = 0; a < rods.length; a++) for (let b = a + 1; b < rods.length; b++) if (!pair && rods[a] + rods[b] === target) pair = [a, b];
      if (rods.includes(target)) pair = [rods.indexOf(target)];
      for (const k of pair) { await p.locator(".rod").nth(k).click(); await p.waitForTimeout(600); }
      await solved(p, i);
    }
    const after = await stored(p, "learn-sums");
    // The other puzzles are drawn at random and can happen to be the third sum.
    const right = Object.values(after).filter((e) => e.ok === 1 && e.due > day).length;
    assert.ok(right >= 2, `${right} of the sums that came back were kept`);
    assert.equal(right + Object.values(after).filter((e) => e.ok === 0).length, 3);
    await clean(p);
    // Rubbish in the store: he plays on. A slip is kept even if he leaves at once.
    p = await open("numbers.html", { store: { "learn-sums": { x: 1, "bridge groups 2x2": { kind: "bridge", p: {}, due: 1, gap: 1, ok: 0 } }, "learn-levels": { bridge: { level: 5, run: 0 } } } });
    await pickGame(p, "bridge").click();
    const [, size, goal] = (await p.locator("#sum b").allTextContents()).map((t) => parseInt(t, 10));
    for (const b of await p.locator(".num").all()) if (Number(await b.textContent()) !== goal / size) { await b.click(); break; }
    await p.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem("learn-sums"))).length === 1 && !JSON.parse(localStorage.getItem("learn-sums")).x);
    await p.click(".bar .tab[aria-current]");
    assert.equal(Object.values(await stored(p, "learn-sums"))[0].due, day + 1);
    await clean(p);
  },
  async keys() {
    // The picture games without touching the picture.
    const p = await open("numbers.html", { store: { "learn-levels": { jump: { level: 1, run: 3 }, share: { level: 1, run: 3 } } } });
    await pickGame(p, "jump").click();
    const n = (await p.locator("#prompt").textContent()).match(/\d+/g).map(Number);
    await press(p, `Lily pad ${n[0] + n[1]}`); // At once: the view is still moving.
    await solved(p, 0);
    await p.click(".bar .tab[aria-current]");
    await pickGame(p, "share").click();
    await deal(p);
    await solved(p, 0);
    await p.screenshot({ path: shots + "/keys.png" });
    await clean(p);
  },
  async lock() { // Nothing of the Progress page shows before the sum is right.
    const p = await open("report.html", { size: [1024, 768] });
    assert.equal(await p.locator("#now").count(), 0);
    const [a, b] = (await p.locator("#lock label").textContent()).match(/\d+/g).map(Number);
    await p.fill("#answer", "1");
    await p.keyboard.press("Enter");
    assert.match(await p.locator("#lock").textContent(), /Try again/);
    await p.screenshot({ path: shots + "/report-lock.png" });
    await p.fill("#answer", String(a * b));
    await p.keyboard.press("Enter");
    await p.waitForSelector("#now");
    await p.waitForTimeout(500);
    await p.screenshot({ path: shots + "/report-open.png" });
    await p.reload();
    await p.waitForSelector("#now");
    await clean(p);
  },
  async report() {
    const day = await (async () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5))();
    const d = new Date(), date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const full = {
      "learn-spell": { cat: { n: 6, gap: 8, due: day + 5 }, dog: { n: 2, gap: 1, due: day }, ship: { n: 1, gap: 1, due: day, hard: 1 }, hat: { n: 1 }, frog: { n: 4, gap: 4, due: day + 2 } },
      "learn-sounds": { sh: [1, 4], a: [9, 0] }, "learn-marks": { spell: [14, 11], rhyme: [9, 6], bridge: [8, 2, 3], switch: [5, 4] },
      "learn-levels": { spell: { level: 2 }, rhyme: { level: 2 }, bridge: { level: 3 } }, "kid-stars": 64,
      "aury-activity": { [date]: { stars: 22, words: 9, reads: 3, sums: 4, taps: 60 } }, "word-rocket-mastery": { "trace:A": true, letters: { S: { n: 1, gap: 1, due: day, hard: 1 }, A: { n: 1, gap: 1, due: day } } }, "math-sums": { "7 + 5": { due: day, gap: 1, ok: 0 }, "count:8": { due: day, gap: 1, ok: 0 } }, "learn-read": { done: { a: 1 }, ends: { dragon: ["x"] } },
    };
    const K = require("../learn-know.js"), three = (ids) => [day - 7, day - 5, day - 2].reduce((s, d) => K.add(s, Object.fromEntries(ids.map((id) => [id, [1, 1, ""]])), d), {});
    full["learn-know"] = K.add(three(["l:s", "l:a", "l:t", "l:p", "r:sat", "r:tin", "s:pan", "n:look", "n:count5", "h:cow"]), { "l:m": [1, 1, ""], "l:d": [0, 1, ""], "r:cat": [1, 1, ""], "r:map": [0, 1, ""], "n:more": [4, 6, ""], "h:dog": [1, 1, ""] }, day - 1);
    full["learn-week"] = { [day]: { spell: [6, 5], bridge: [4, 1, 2] }, [day - 9]: { rhyme: [3, 3] } };
    for (const [size, store, tag] of [[[390, 844], full, "phone"], [[1280, 800], full, "desk"], [[390, 844], {}, "empty"]]) {
      const context = await browser.newContext({ viewport: { width: size[0], height: size[1] } }), p = await context.newPage(), problems = [];
      p.on("pageerror", (e) => problems.push(String(e)));
      p.on("console", (m) => m.type() === "error" && problems.push(m.text()));
      await p.addInitScript((s) => (sessionStorage.setItem("learn-grownup", "1"), Object.entries(s).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)))), store);
      await p.goto(origin + "/report.html");
      await p.waitForSelector("#now");
      assert.equal(await p.locator(".skill").count(), tag === "empty" ? 24 : 25); // With the three roads of the races.
      assert.equal(await p.locator("#knows").count(), tag === "empty" ? 0 : 1);
      if (tag !== "empty") {
        assert.match(await p.locator(".lead").first().textContent(), /1 day this week: 9 words spelled, 3 readings finished, 4 math puzzles solved/);
        // What he knows, thing by thing, each letter in its place.
        assert.match(await p.locator("#knows .lead").textContent(), /New and sure this week: the sounds a, p, s, t; reads sat, tin; spells pan; Count to 5, One, two, three at a glance\./);
        assert.deepEqual([await p.locator("#knows .chips").first().locator("span").count(), await p.locator("#knows .chips").first().locator(".sure").allTextContents(), await p.locator("#knows .chips .missed").allTextContents()], [28, ["s", "a", "t", "p"], ["d", "map", "Which is more"]]);
        assert.match(await p.locator("#knows").textContent(), /Understands 2 words when he hears them, 1 of them for sure/);
        // The calm part: the week, what he does on his own, one hard thing, one idea away from the screen.
        assert.deepEqual(await p.locator("#week3 li").allTextContents(), ["Spelling: Spelling", "Math: Bridges"]);
        assert.deepEqual(await p.locator("#now li small").allTextContents(), ["Spelling", "Rhyme time"]);
        assert.match(await p.locator("#hard").textContent(), /Bridges.*1 of 4 rounds this week, needed help in 2/);
        assert.match(await p.locator("#together").textContent(), /make ten.*Bridges/);
        assert.equal(await p.locator("#more[open]").count(), 0);
        await p.screenshot({ path: `${shots}/report-calm-${tag}.png`, fullPage: true });
        await p.locator("#more summary").click();
        assert.equal(await p.locator('a[href*="spell.html?"]').count(), 0, "no way into the games that rest");
        assert.match(await p.locator("#practice").textContent(), /7 \+ 5\. Counting blocks/);
        assert.match(await p.locator("#practice").textContent(), /S\. Letter tracing brings/);
        assert.match(await p.locator("#wordChips").textContent(), /Needs practice \(1\).*ship.*Knows well \(2\).*cat/);
      }
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll");
      await p.screenshot({ path: `${shots}/report-${tag}.png`, fullPage: true });
      if (tag === "phone") { // Take the copy to an empty device.
        const [file] = await Promise.all([p.waitForEvent("download"), p.click("#saveCopy")]);
        const other = await browser.newContext(), q = await other.newPage();
        await q.addInitScript(() => sessionStorage.setItem("learn-grownup", "1"));
        await q.goto(origin + "/report.html");
        await q.setInputFiles("input[type=file]", { name: "x.json", mimeType: "application/json", buffer: Buffer.from('{"app":"other"}') });
        await q.waitForFunction(() => /Nothing was changed/.test(document.querySelector(".copies").textContent));
        await q.setInputFiles("input[type=file]", await file.path());
        await q.click(".copies .quiet .tool");
        await q.waitForFunction(() => document.querySelector("#stStars")?.textContent === "64");
        assert.match(await q.locator("#wordChips").textContent(), /5 of 320/);
        await other.close();
      }
      assert.deepEqual(problems, []);
      await context.close();
    }
  },
  async offline() {
    const context = await browser.newContext({ viewport: { width: 1024, height: 768 } }), p = await context.newPage();
    await p.addInitScript(() => sessionStorage.setItem("learn-grownup", "1"));
    await p.goto(origin + "/spell.html?offline");
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    assert.ok(await p.evaluate(() => Offline.missing().then((m) => m.length)) > 1500);
    await p.click(".bar .round:last-child");
    await p.click(".offline .tool");
    await p.waitForFunction(() => /^Ready/.test(document.querySelector(".offline small").textContent), null, { timeout: 90000 });
    await p.locator("dialog[open]").screenshot({ path: shots + "/offline.png" });
    await context.setOffline(true);
    for (const page of ["/", "/spell.html?word=ship", "/read.html", "/numbers", "/report.html"]) {
      await p.goto(origin + page);
      await p.waitForSelector(page === "/" ? "#starWallet" : page.startsWith("/report") ? "#now" : ".bar");
    }
    await p.goto(origin + "/spell.html?word=ship");
    await p.waitForSelector(".slot.now");
    await p.mouse.click(500, 200);
    assert.equal(await p.evaluate(() => Learn.say("volcano")), "ended");
    assert.ok(await p.evaluate(() => Learn.stage.load("ship").ok));
    await p.goto(origin + "/survival.html"); // Never opened, never saved: home, not an error page.
    await p.waitForSelector("#starWallet");
    // A new release arrives while he plays. It waits through every game, comes in on the start page, and no page ever loads again by itself.
    await context.setOffline(false);
    const sets = () => p.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith("aury-set-")));
    const old = await sets();
    assert.equal(old.length, 1);
    nextRelease = true;
    await p.goto(origin + "/read.html?offline");
    await p.evaluate(() => navigator.serviceWorker.getRegistration().then((g) => g.update()));
    await p.waitForFunction(() => navigator.serviceWorker.getRegistration().then((g) => !!g.waiting));
    assert.ok((await sets()).includes(old[0]), "the old set still serves the open page");
    const shown = []; // Every page that comes up by itself or by him.
    p.on("framenavigated", (x) => x === p.mainFrame() && shown.push(new URL(x.url()).pathname));
    await p.goto(origin + "/numbers.html?offline");
    await p.waitForSelector(".card");
    await p.evaluate(() => navigator.serviceWorker.getRegistration().then((g) => g.waiting.postMessage("use the new release"))); // What the pages of older releases asked for, anywhere.
    await p.waitForTimeout(1500);
    assert.ok(await p.evaluate(() => navigator.serviceWorker.getRegistration().then((g) => !!g.waiting)), "it waits while he is in a game");
    assert.deepEqual(shown, ["/numbers.html"], "the page did not load again");
    await p.goto(origin + "/?offline");
    await p.waitForFunction(() => navigator.serviceWorker.getRegistration().then((g) => !g.waiting && g.active));
    await p.waitForTimeout(800);
    assert.deepEqual(shown, ["/numbers.html", "/"], "the start page did not load again either");
    await p.goto(origin + "/spell.html?offline");
    await p.waitForSelector(".card");
    assert.ok((await sets()).includes("aury-set-next"));
    nextRelease = false;
    await context.close();
  },
  async sound() {
    let p = await open("spell.html");
    await p.click("h1");
    const heard = await p.evaluate(async () => {
      const first = Learn.say("volcano"), second = Learn.say("cat");
      return [await first, await second, await Learn.say("cat", { slow: true }), await Learn.say("b", { letter: "b" })];
    });
    assert.deepEqual(heard, ["canceled", "ended", "ended", "ended"]);
    await clean(p);
    // No sound files, then no storage: the game itself must carry on.
    p = await open("spell.html", { block: /\.mp3/ });
    await p.locator("#worlds .card").nth(3).click();
    const a = await spellWord(p), b = await (async () => { await p.waitForTimeout(2900); return spellWord(p); })();
    assert.notEqual(a, b);
    await clean(p);
    p = await open("numbers.html", { noStorage: true });
    await pickGame(p, "jump").click();
    await p.locator("#sum b").first().waitFor();
    await clean(p);
  },
};
(async () => {
  fs.mkdirSync(shots, { recursive: true });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  origin = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ["--autoplay-policy=user-gesture-required", ...(process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu"] : [])] });
  let failed = 0;
  for (const name of process.argv[2] ? process.argv.slice(2) : Object.keys(groups)) {
    const t = Date.now();
    try {
      await groups[name]();
      console.log(`PASS ${name} ${((Date.now() - t) / 1000).toFixed(0)}s`);
    } catch (e) {
      failed = 1;
      console.log(`FAIL ${name}: ${String(e.stack).split("\n").slice(0, 22).join("\n")}`);
    }
  }
  await browser.close();
  server.close();
  process.exitCode = failed;
})();
