/* Plays the reading lesson with a finger, in a real browser: node tests/lesson.browser.cjs [alone helped sizes video ...]
   PLAYWRIGHT_MODULE, CHROMIUM and LESSON_ARTIFACTS as for the other browser tests. */
const assert = require("node:assert/strict"), fs = require("node:fs"), http = require("node:http"), path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, ".."), out = process.env.LESSON_ARTIFACTS || "/tmp/lesson-qa", { upTo } = require("../data/reading-words.js");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const server = http.createServer((q, r) => {
  const file = path.join(root, decodeURIComponent(new URL(q.url, "http://x").pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.writeHead(404).end();
  r.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(r);
});
let browser, origin;
async function open(size, more = {}) {
  const c = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: true, deviceScaleFactor: more.dpr || 1, ...(more.video ? { recordVideo: { dir: out, size: { width: size[0], height: size[1] } } } : {}) }), p = await c.newPage();
  p.problems = [];
  p.setDefaultTimeout(30000);
  p.on("pageerror", (e) => p.problems.push(String(e)));
  p.on("console", (m) => m.type() === "error" && !/favicon/.test(m.text()) && p.problems.push(m.text()));
  p.born = Date.now();
  await p.goto(origin + (more.page || "/lesson.html") + (more.query || ""));
  await p.waitForFunction(() => window.lesson || window.book);
  return p;
}
const state = (p) => p.evaluate(() => ({ ...lesson.state, joined: [...(lesson.state.joined || [])] }));
const phase = (p, ...names) => p.waitForFunction((n) => n.includes(lesson.state.phase), names);
const spoken = (p) => p.evaluate(() => lessonHeard.filter((h) => h[1][0] !== "~").map((h) => h[1]));
// Slides one letter to the next, as a small hand does: not quite straight and not too fast.
async function slide(p, i, j, pace = 26) {
  const [a, b] = await p.evaluate(([i, j]) => [lesson.seat(i), lesson.seat(j)], [i, j]);
  await p.mouse.move(a.x, a.y);
  await p.mouse.down();
  for (let k = 1; k <= 16; k++) { await p.mouse.move(a.x + ((b.x - a.x) * k) / 16, a.y + Math.sin(k) * 5); await p.waitForTimeout(pace); }
  await p.mouse.up();
}
async function join(p, rest = 150) {
  await slide(p, 0, 1);
  if ((await state(p)).n > 2) { // "egg" has two sounds.
    await p.waitForTimeout(rest);
    await slide(p, 2, 1);
  }
  await phase(p, "ask");
  await p.waitForSelector("#cards .card");
  await p.waitForTimeout(650);
}
// A card is known by its picture only, so the test asks the list behind it.
const LABEL = { sit: "Pip, on his seat", nap: "Pip, eyes closed", sip: "Pip, at his bowl", tap: "Pip, at his drum", mat: "Pip, wiping his paws", cap: "Pip, something on his head", dig: "Pip, sand flying", nod: "Pip, saying yes with his head" };
const BOLT = { sit: "Bolt, legs out in front", nap: "Bolt, eyes closed", tip: "Bolt, leaning over on one leg", tap: "Bolt, at his button", tin: "Bolt, holding a can", pop: "Bolt, a balloon that bursts", kick: "Bolt, one foot at a ball", pick: "Bolt, at a small apple tree", pack: "Bolt, putting things in a bag", dig: "Bolt, with a spade in the sand", nod: "Bolt, saying yes with his head", cog: "Bolt, holding a wheel with teeth" };
const BARN = { ant: "At the barn, a small animal with six legs", cat: "At the barn, a grey animal with whiskers", dog: "At the barn, a white animal with a brown patch on its eye", pig: "At the barn, a pink animal with a curly tail" };
const DIGGER = { tip: "The digger, sand falling from its bucket", pit: "The digger, stuck in a hole", tap: "The digger, its bucket on a post", nap: "The digger, eyes closed in its garage", dig: "The digger, its bucket in the sand", top: "The digger, up on a hill", dam: "The digger, at a wall that holds the water back" };
const DINO = { sit: "The dinosaur, legs out in front", nap: "The dinosaur, eyes closed", sip: "The dinosaur, at the pool", tap: "The dinosaur, at an egg", ant: "The dinosaur, a small animal with six legs on its nose" };
const TRUCK = { tip: "The truck, its load sliding out", pit: "The truck, stuck in a hole", sip: "The truck, at the pump", nap: "The truck, eyes closed in its garage", gap: "The truck, in the air between two bits of road", top: "The truck, up on a hill", kit: "The truck, beside a box of tools", sack: "The truck, a big tied bag on its back", dock: "The truck, on planks at the water, beside a boat" };
const GIFT = { pan: "In it, something with a long handle for the stove", pin: "In it, something small with a sharp end", tin: "In it, a round can", tap: "In it, something that water comes out of", ant: "In it, a small animal with six legs", mat: "In it, something with stripes for the floor", map: "In it, a paper that shows the way", cap: "In it, something for his head", mop: "In it, a long stick to clean the floor", pot: "In it, something with a lid for the stove", sock: "In it, something for his foot" };
// The third step: what the right card shows, never the word itself.
const THIRD = {
  pup: { run: "Pip, legs stretched out, dust behind him", hug: "Pip, his paws around a bear", hop: "Pip, in the air over a stick", bug: "Pip, something small and red on his nose" },
  robots: { hop: "Bolt, in the air over a box", hug: "Bolt, his arms around a bear", run: "Bolt, one leg far in front, dust behind him", red: "Bolt, in another colour", bell: "Bolt, holding up something that rings" },
  go: { bus: "The truck, beside something long and yellow with many windows", log: "The truck, a piece of a tree on its back", hut: "The truck, beside a small house of straw", mud: "The truck, brown and wet all over" },
  diggers: { rock: "The digger, pushing something big and grey", log: "The digger, rolling a piece of a tree", mud: "The digger, brown and wet all over" },
  animals: { hen: "At the barn, a white bird with a red comb", duck: "At the barn, a yellow bird with flat feet", ram: "At the barn, an animal with wool and two horns", rat: "At the barn, a small brown animal with round ears", bug: "At the barn, something red with black dots" },
  home: { bed: "In it, something to sleep in", hat: "In it, something for his head with a wide brim", bell: "In it, something that rings", bag: "In it, something red with two handles", cup: "In it, something to drink from", egg: "In it, something a bird has laid" },
};
const card = (p, w, label = LABEL) => p.locator(`#cards [aria-label="${label[w]}"]`).click();
// At the end nothing lies on another thing, and everything is on the screen.
async function clear(p) {
  await p.waitForSelector("#next.on");
  await p.waitForTimeout(700);
  const { all, W, H } = await p.evaluate(() => ({ W: innerWidth, H: innerHeight, all: [...document.querySelectorAll("#cards .word, #next, header .round:not([hidden]), #paws svg")].map((b) => { const r = b.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }) }));
  assert.deepEqual(await p.locator("#cards .word").evaluateAll((l) => l.filter((b) => { const r = document.createRange(); r.selectNodeContents(b); const t = r.getBoundingClientRect(), o = b.getBoundingClientRect(); return t.left < o.left || t.right > o.right; }).map((b) => b.textContent)), [], "every word fits on its button");
  all.forEach((a, i) => {
    assert.ok(a[0] >= 0 && a[1] >= 0 && a[2] <= W && a[3] <= H, `on the screen: ${a}`);
    all.slice(i + 1).forEach((b) => assert.ok(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1], `${a} lies on ${b}`));
  });
}
const start = (p, who = "pup") => p.click(`#who [data-who=${who}]`);

const groups = {
  // What small hands do: the last letters first, a pull upward, two quick taps, the ear after a miss.
  async hands() {
    const p = await open([820, 1180]);
    await start(p);
    await phase(p, "try");
    const a = await p.evaluate(() => lesson.seat(0));
    await p.mouse.move(a.x, a.y);
    await p.mouse.down();
    await p.mouse.move(a.x + 3, a.y - 90, { steps: 5 });
    await p.mouse.up();
    assert.equal((await state(p)).phase, "try", "a pull upward is no call for help");
    await slide(p, 2, 1);
    const far = await p.evaluate(() => lesson.seat(1));
    await p.mouse.move(far.x, far.y);
    await p.mouse.down();
    await p.mouse.move(819, far.y, { steps: 12 });
    await p.waitForTimeout(500);
    assert.ok((await p.evaluate(() => lesson.seat(2).x)) < 770, "the pair stays on the rail");
    await p.mouse.up();
    await slide(p, 0, 1);
    await phase(p, "ask");
    await p.waitForSelector("#cards .card");
    await p.waitForTimeout(650);
    const { word } = await state(p), wrong = await p.locator("#cards .card").evaluateAll((n) => n.map((x) => x.getAttribute("aria-label")));
    await p.locator(`#cards [aria-label="${wrong.find((x) => x !== LABEL[word])}"]`).click();
    await phase(p, "help");
    await p.waitForTimeout(700);
    await slide(p, 2, 1, 40);
    await p.waitForTimeout(1200);
    await slide(p, 0, 1, 40);
    await p.waitForFunction(() => lesson.state.phase === "ask" && document.querySelectorAll("#cards .card").length === 2 && !document.getElementById("cards").hidden);
    await p.waitForTimeout(700);
    const before = (await spoken(p)).length;
    await p.click("#hear");
    assert.equal((await spoken(p)).slice(before).join(""), word, "the ear gives its sounds");
    assert.ok(!(await spoken(p)).includes(word), "and not the word");
    await p.waitForTimeout(1500);
    const box = await p.locator(`#cards [aria-label="${LABEL[word]}"]`).boundingBox();
    await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await p.waitForTimeout(120);
    await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await p.waitForTimeout(900);
    assert.equal((await spoken(p)).filter((x) => x === word).length, 1, "two quick taps say it once");
    assert.deepEqual(p.problems, []);
    await p.context().close();
  },
  aloneFlat: () => groups.alone([844, 390], "f"),
  async alone(size = [1024, 768], name = "") {
    const p = await open(size);
    await start(p);
    for (let n = 0; n < 4; n++) {
      await phase(p, "try");
      const { word } = await state(p), before = (await spoken(p)).length;
      if (!n) await p.screenshot({ path: `${out}/${name}1-print.png` });
      await join(p);
      assert.equal((await spoken(p)).length, before, "not a sound before he has read " + word);
      if (!n) await p.screenshot({ path: `${out}/${name}2-choose.png` });
      await card(p, word);
      await phase(p, "alive");
      assert.deepEqual((await spoken(p)).slice(before), [word], "now it is said, once");
      await p.waitForTimeout(1500);
      await p.screenshot({ path: `${out}/${name}3-${word}.png` });
      await p.click("#next");
    }
    await phase(p, "end");
    await p.waitForTimeout(900);
    await clear(p);
    await p.screenshot({ path: `${out}/${name}4-end.png` });
    assert.equal(await p.locator("#paws .alone").count(), 4);
    const kept = await p.evaluate(() => JSON.parse(localStorage.getItem("learn-path")));
    assert.deepEqual(kept.days[0].slice(1), [4, 4]);
    assert.deepEqual(p.problems, []);
    await p.context().close();
  },
  // The robot, on the day's trip: five words, a part for each, and then the next game.
  async tin(size = [1024, 768], name = "t", who = "robots", label = BOLT, game = "lesson") {
    const p = await open(size, { query: `?flow=${game}&did=` });
    await p.waitForTimeout(1200);
    await p.screenshot({ path: `${out}/${name}-0-who.png` });
    await start(p, who);
    const read = [];
    for (let n = 0; n < upTo(who, 1).length; n++) {
      await phase(p, "try");
      const { word } = await state(p), before = (await spoken(p)).length;
      read.push(word);
      if (!n) await p.screenshot({ path: `${out}/${name}-1-print.png` });
      await join(p);
      assert.equal((await spoken(p)).length, before, "not a sound before he has read " + word);
      await p.screenshot({ path: `${out}/${name}-2-${word}.png` });
      await card(p, word, label);
      await phase(p, "alive");
      assert.deepEqual((await spoken(p)).slice(before), [word], "now it is said, once");
      await p.waitForTimeout(2400);
      await p.screenshot({ path: `${out}/${name}-3-${word}.png` });
      await p.click("#next");
    }
    assert.deepEqual(read.sort(), [...upTo(who, 1)].sort());
    await phase(p, "end");
    await p.waitForTimeout(900);
    assert.equal(await p.locator("#cards .word").count(), read.length);
    // He reads one again: that must not take the way on from him.
    await p.locator("#cards .word").first().click();
    await p.waitForSelector("#next.on");
    await p.screenshot({ path: `${out}/${name}-4-end.png` });
    await clear(p);
    const kept = await p.evaluate(() => ({ marks: JSON.parse(localStorage.getItem("learn-marks")), flow: JSON.parse(localStorage.getItem("learn-flow")) }));
    assert.deepEqual(kept.marks[game], [read.length, read.length]);
    assert.equal(kept.flow.done.at(-1).k, game);
    assert.deepEqual(p.problems, []);
    await p.click("#next");
    await p.waitForURL(/(numbers|spell)\.html\?flow=/);
    await p.context().close();
  },
  digger: () => groups.tin([1024, 768], "x", "diggers", DIGGER, "drive"),
  laterDigger: () => groups.later("diggers", DIGGER, ["dig", "dam", "top"], [1024, 768], "ld"),
  laterBarn: () => groups.later("animals", BARN, ["cat", "dog", "pig", "ant"], [1024, 768], "lb2"),
  dino: () => groups.tin([1024, 768], "d", "dinos", DINO),
  dinoSmall: () => groups.tin([360, 640], "ds", "dinos", DINO),
  dinoFlat: () => groups.tin([844, 390], "df", "dinos", DINO),
  // The present: it stays shut until he has read what is in it.
  gift: (size = [1024, 768], name = "g") => groups.tin(size, name, "home", GIFT, "gift"),
  // Spelling: the word is said, never shown. He finds a letter for each sound.
  buildSmall: () => groups.build([360, 640], "us"),
  buildFlat: () => groups.build([844, 390], "uf"),
  buildTall: () => groups.build([820, 1180], "ut", "robots"),
  buildFilm: () => groups.build([1180, 820], "uv", "pup", true),
  async build(size = [1024, 768], name = "u", who = "pup", film) {
    const p = await open(size, { query: "?build", video: film }), beat = film ? 1500 : 500, zero = await p.evaluate(() => performance.timeOrigin) - p.born;
    const tile = (ch) => p.locator(`#cards .tile[data-ch="${ch}"]:not(.gone)`), print = () => p.evaluate(() => document.body.innerText + [...document.querySelectorAll("[aria-label], title")].map((n) => n.getAttribute("aria-label") || n.textContent).join(" "));
    await p.waitForTimeout(film ? 1600 : 900);
    await start(p, who);
    const n = who === "pup" ? 4 : 5, met = [];
    for (let k = 0; k < n; k++) {
      await phase(p, "build");
      await p.waitForSelector("#cards .tile");
      const { word } = await state(p);
      met.push(word);
      await p.waitForFunction((w) => lessonHeard.some((h) => h[1] === w), word); // The question is the word, spoken.
      await p.waitForTimeout(film ? 1800 : 700);
      assert.ok(!(await print()).toLowerCase().match(new RegExp(`\\b${word}\\b`)), "the word is nowhere in print: " + word);
      const boxes = await p.locator("#cards .tile").evaluateAll((l) => l.map((b) => { const r = b.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, r.width, r.height].map(Math.round); }));
      assert.equal(boxes.length, 5);
      for (const [l, t, r, b, w, h] of boxes) assert.ok(l >= 0 && t >= 60 && r <= size[0] && b <= size[1] && w >= 48 && h >= 48, `${name}: ${[l, t, r, b]}`);
      for (let i = 0; i < 3; i++) { const s = await p.evaluate((x) => lesson.place(x), i); assert.ok(!boxes.some(([l, t, r, b]) => s.x > l && s.x < r && s.y > t && s.y < b) && s.x > 20 && s.x < size[0] - 20, name + ": the places are free"); }
      if (!k) await p.screenshot({ path: `${out}/${name}-1-ask.png` });
      const before = (await spoken(p)).length;
      if (k === 1) { // Wrong twice: he hears what he took, then what he needs, and at last sees which one.
        const no = await p.locator("#cards .tile").evaluateAll((l, w) => l.map((b) => b.dataset.ch).filter((c) => !w.includes(c)), word);
        for (const c of no) { await tile(c).click(); await p.waitForTimeout(film ? 2600 : 2300); }
        assert.deepEqual((await spoken(p)).slice(before), [no[0], word[0], no[1], word[0]]);
        assert.equal(await p.locator("#cards .only").getAttribute("data-ch"), word[0]);
        assert.deepEqual([(await state(p)).slips, (await state(p)).n], [2, 0]);
        await p.screenshot({ path: `${out}/${name}-2-help.png` });
      }
      if (k === 2) { // The ear: first the word, and then the next sound.
        await p.click("#hear");
        await p.click("#hear"); // Twice at once is one question.
        await p.waitForTimeout(1400);
        assert.deepEqual((await spoken(p)).slice(before), [word]);
        assert.equal((await state(p)).helped, false);
        await p.click("#hear");
        await p.waitForTimeout(1100);
        assert.deepEqual((await spoken(p)).slice(before), [word, word[0]]);
        assert.equal((await state(p)).helped, true);
      }
      const drums = () => p.evaluate(() => lessonHeard.filter((h) => h[1][0] === "~").length), quietly = await drums();
      await p.waitForTimeout(700);
      assert.equal(await drums(), quietly, "no drum over the sounds he listens for: " + word);
      for (const ch of word) {
        await tile(ch).click();
        await p.waitForTimeout(beat);
        if (!k && ch === word[1]) await p.screenshot({ path: `${out}/${name}-3-two.png` });
      }
      await phase(p, "alive");
      await p.waitForTimeout(1300);
      assert.equal((await spoken(p)).at(-1), word);
      if (k < 2) await p.screenshot({ path: `${out}/${name}-4-${word}.png` });
      await p.waitForSelector("#next:not([hidden])");
      await p.click("#next");
    }
    await phase(p, "end");
    await p.waitForTimeout(700);
    assert.equal(await p.locator("#cards .word").count(), n);
    await p.screenshot({ path: `${out}/${name}-5-end.png` });
    const kept = await p.evaluate(() => JSON.parse(localStorage.getItem("learn-path")));
    assert.deepEqual([kept.build[0].slice(1), kept.last, kept.spelt[met[1]], kept.spelt[met[0]]], [[n - 2, n], undefined, 0, 1]);
    assert.deepEqual(p.problems, []);
    if (film) { require("node:fs").writeFileSync(`${out}/heard.json`, JSON.stringify({ zero, heard: await p.evaluate(() => lessonHeard) })); await p.waitForTimeout(3500); }
    await p.context().close();
    if (film) require("node:fs").renameSync(await p.video().path(), `${out}/lesson.webm`);
  },
  // The second step, as a grown-up looks ahead: every new word has its picture and does what it says, and nothing is kept.
  laterPup: () => groups.later("pup", LABEL, ["mat", "cap", "dig", "nod"], [1024, 768], "lp"),
  laterBolt: () => groups.later("robots", BOLT, ["pop", "kick", "pick", "pack"], [1024, 768], "lb"),
  laterBolt2: () => groups.later("robots", BOLT, ["dig", "nod", "cog"], [360, 640], "ls"),
  laterFlat: () => groups.later("robots", BOLT, ["pack", "kick"], [844, 390], "lf"),
  laterTruck: () => groups.later("go", TRUCK, ["gap", "top", "kit", "sack", "dock"], [820, 1180], "lt"),
  laterTruckSmall: () => groups.later("go", TRUCK, ["sack", "dock"], [360, 640], "lu"),
  laterGift: () => groups.later("home", GIFT, ["mat", "map", "cap", "sock"], [1024, 768], "lg"),
  laterGift2: () => groups.later("home", GIFT, ["mop", "pot"], [360, 640], "lh"),
  // The words of the third step, and all of them on their cards.
  thirdPup: () => groups.later("pup", THIRD.pup, ["run", "hug", "hop", "bug"], [1024, 768], "p3", 3),
  thirdBolt: () => groups.later("robots", THIRD.robots, ["hop", "hug", "run", "red", "bell"], [1024, 768], "b3", 3),
  thirdTruck: () => groups.later("go", THIRD.go, ["bus", "log", "hut", "mud"], [820, 1180], "t3", 3),
  thirdDigger: () => groups.later("diggers", THIRD.diggers, ["rock", "log", "mud"], [844, 390], "d3", 3),
  thirdBarn: () => groups.later("animals", THIRD.animals, ["hen", "duck", "ram", "rat", "bug"], [1024, 768], "a3", 3),
  thirdGift: () => groups.later("home", THIRD.home, ["bed", "hat", "bell", "bag", "cup"], [390, 844], "g3", 3),
  thirdEgg: () => groups.later("home", THIRD.home, ["egg"], [1024, 768], "e3", 3),
  async later(who, label, words, size, name, step = 2) {
    const drive = ["go", "diggers"].includes(who), p = await open(size, { query: `?step=${step}&words=${words}${drive ? "&drive" : ["home", "animals"].includes(who) ? "&gift" : ""}` });
    await start(p, who);
    for (let n = 0; n < words.length; n++) {
      await phase(p, "try");
      await p.waitForTimeout(700);
      const { word, sounds } = await state(p), before = (await spoken(p)).length;
      if (n < 2 || sounds.includes("ck")) await p.screenshot({ path: `${out}/${name}-1-${word}.png` });
      const seats = await p.evaluate(() => lesson.state.sounds.map((_, i) => lesson.seat(i)));
      assert.ok(seats.every((s) => s.x > 20 && s.x < size[0] - 20), `${word} is on the screen`);
      if (drive) {
        const a = await p.evaluate(() => lesson.truck()), b = seats.at(-1);
        await p.mouse.move(a.x, a.y);
        await p.mouse.down();
        for (let k = 1; k <= 40 && (await state(p)).joined.includes(false); k++) { await p.mouse.move(a.x + ((b.x + 30 - a.x) * k) / 40, a.y + Math.sin(k) * 4); await p.waitForTimeout(22); }
        await p.mouse.up();
        await phase(p, "ask");
        await p.waitForSelector("#cards .card");
        await p.waitForTimeout(650);
      } else await join(p);
      assert.equal((await spoken(p)).length, before, "not a sound before he has read " + word);
      await p.screenshot({ path: `${out}/${name}-2-${word}.png` });
      await card(p, word, label);
      await phase(p, "alive");
      assert.equal((await spoken(p)).at(-1), word, "now it is said");
      await p.waitForTimeout(word === "gap" ? 1500 : word === "pop" ? 1650 : 2100);
      await p.screenshot({ path: `${out}/${name}-3-${word}.png` });
      await p.waitForSelector("#next:not([hidden])");
      await p.click("#next");
    }
    await phase(p, "end");
    await clear(p);
    await p.screenshot({ path: `${out}/${name}-4-end.png` });
    assert.equal(await p.evaluate(() => localStorage.getItem("learn-path")), null, "looking ahead changes nothing");
    assert.deepEqual(p.problems, []);
    await p.context().close();
  },
  // A new letter. Without a person's voice for it nothing new comes. With it, it comes alone, before the first word that has it.
  async meet(size = [1024, 768], name = "n") {
    const p = await open(size), days = [[1, 4, 4], [2, 4, 4], [3, 4, 4]];
    await p.evaluate((d) => localStorage.setItem("learn-path", JSON.stringify({ days: d, last: { sit: 1, nap: 1, sip: 1, tap: 1 } })), days);
    await p.reload();
    await p.waitForFunction(() => window.lesson);
    await start(p);
    await phase(p, "try");
    assert.equal(await p.locator("#paws svg").count(), 4, "no m before it is recorded");
    await p.evaluate(async () => { const data = Float32Array.from({ length: 24000 }, (_, i) => Math.sin(i / 20) * 0.3); for (const n of ["m", "mat"]) await OwnSounds.put(n, { rate: 24000, data, long: 1 }); });
    await p.reload();
    await p.waitForFunction(() => window.lesson);
    await start(p);
    await phase(p, "try");
    assert.ok((await state(p)).word !== "mat", "it opens with a word he knows");
    const first = (await state(p)).word;
    await join(p);
    await card(p, first);
    await p.waitForSelector("#next:not([hidden])");
    await p.click("#next");
    await phase(p, "new");
    const before = (await spoken(p)).length;
    await p.waitForFunction((n) => lessonHeard.filter((h) => h[1][0] !== "~").length > n, before - 1);
    await p.waitForTimeout(1700);
    await p.screenshot({ path: `${out}/${name}-1-new.png` });
    assert.equal((await state(p)).word, "", "nobody says what it will spell");
    const at = await p.evaluate(() => lesson.seat(0));
    await p.mouse.click(at.x, at.y);
    await p.mouse.click(at.x, at.y); // Two at once are one: he hears each of them out.
    await p.waitForTimeout(1100);
    assert.equal((await state(p)).phase, "new");
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem("learn-path")).met), undefined);
    await p.mouse.click(at.x, at.y);
    await phase(p, "try");
    assert.deepEqual([...new Set((await spoken(p)).slice(before - 1))].filter((x) => x !== first), ["m"], "only its sound");
    assert.equal((await state(p)).word, "mat");
    const kept = await p.evaluate(() => JSON.parse(localStorage.getItem("learn-path")));
    assert.deepEqual([kept.met, kept.newest], [["m"], "mat"]);
    await join(p);
    await card(p, "mat");
    await phase(p, "alive");
    assert.equal((await spoken(p)).at(-1), "mat");
    await p.reload();
    await p.waitForFunction(() => window.lesson);
    await start(p);
    await phase(p, "try");
    assert.equal(await p.locator("#paws svg").count(), 5, "from now on it is one of his words");
    assert.deepEqual(p.problems, []);
    await p.context().close();
  },
  giftSmall: () => groups.gift([360, 640], "gs"),
  giftFlat: () => groups.gift([844, 390], "gf"),
  tinSmall: () => groups.tin([360, 640], "ts"),
  tinFlat: () => groups.tin([844, 390], "tf"),
  // The truck: he drives it along the rail, and it pushes the letters together, from left to right.
  async drive(size = [1024, 768], name = "d", film) {
    const p = await open(size, { query: "?drive", video: film }), pace = film ? 45 : 22;
    const zero = await p.evaluate(() => performance.timeOrigin) - p.born;
    const go = async () => { // Pushes on until all letters stand together.
      const a = await p.evaluate(() => lesson.truck()), b = await p.evaluate(() => lesson.seat(2));
      await p.mouse.move(a.x, a.y);
      await p.mouse.down();
      for (let k = 1; k <= 30 && (await state(p)).joined.includes(false); k++) { await p.mouse.move(a.x + ((b.x - a.x) * k) / 30, a.y + Math.sin(k) * 4); await p.waitForTimeout(pace); }
      await p.mouse.up();
    };
    const pick = async (w) => { await p.locator(`#cards [aria-label="${TRUCK[w]}"]`).click(); };
    await p.waitForTimeout(film ? 1600 : 900);
    await p.screenshot({ path: `${out}/${name}-0-who.png` });
    await start(p, "go");
    for (let n = 0; n < 4; n++) {
      await phase(p, "try");
      await p.waitForTimeout(film ? 1300 : 700);
      const { word } = await state(p), before = (await spoken(p)).length;
      if (!n) await p.screenshot({ path: `${out}/${name}-1-print.png` });
      await go();
      await phase(p, "ask");
      await p.waitForSelector("#cards .card");
      await p.waitForTimeout(film ? 1700 : 650);
      assert.equal((await spoken(p)).length, before, "not a sound before he has read " + word);
      await p.screenshot({ path: `${out}/${name}-2-${word}.png` });
      if (n === 1) { // A miss: back to the start, and now each letter sounds as the truck reaches it.
        const l = await p.locator("#cards .card").evaluateAll((c) => c.map((x) => x.getAttribute("aria-label")));
        await p.locator(`#cards [aria-label="${l.find((x) => x !== TRUCK[word])}"]`).click();
        await phase(p, "help");
        await p.waitForTimeout(film ? 2600 : 1200);
        await p.screenshot({ path: `${out}/${name}-5-help.png` });
        await go();
        await p.waitForFunction(() => document.querySelectorAll("#cards .card").length === 2 && !document.getElementById("cards").hidden);
        await p.waitForTimeout(film ? 1500 : 700);
        const said = (await spoken(p)).slice(before);
        assert.ok(said.slice(-3).join("") === word && !said.includes(word), "its sounds, not the word: " + said);
      }
      await pick(word);
      await phase(p, "alive");
      assert.equal((await spoken(p)).at(-1), word, "now it is said");
      await p.waitForTimeout(film ? 2600 : 2200);
      await p.screenshot({ path: `${out}/${name}-3-${word}.png` });
      await p.click("#next");
    }
    await phase(p, "end");
    await p.locator("#cards .word").first().click();
    await clear(p);
    await p.screenshot({ path: `${out}/${name}-4-end.png` });
    assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem("learn-marks")).drive), [4, 3]);
    if (film) fs.writeFileSync(out + "/heard.json", JSON.stringify({ zero: zero / 1000, heard: await p.evaluate(() => lessonHeard) }));
    assert.deepEqual(p.problems, []);
    const v = p.video();
    await p.context().close();
    if (film) fs.renameSync(await v.path(), out + "/lesson.webm");
  },
  // Odd hands: a letter pulled into the truck, taps on the truck, a flick; then it still works, and it was still his own try.
  async driveHands() {
    const p = await open([820, 1180], { query: "?drive" });
    await start(p, "go");
    await phase(p, "try");
    await p.waitForTimeout(600);
    const a = await p.evaluate(() => lesson.seat(0));
    await p.mouse.move(a.x, a.y);
    await p.mouse.down();
    await p.mouse.move(20, a.y, { steps: 10 });
    await p.mouse.up();
    await p.waitForTimeout(400);
    assert.ok((await p.evaluate(() => lesson.seat(0).x - lesson.truck().x)) > 60, "the letter stays in front of the truck");
    for (let i = 0; i < 8; i++) { const t = await p.evaluate(() => lesson.truck()); await p.mouse.click(t.x, t.y); await p.waitForTimeout(1500); }
    assert.equal((await state(p)).phase, "try", "beeping is no call for help");
    assert.equal((await spoken(p)).length, 0);
    const t = await p.evaluate(() => lesson.truck());
    assert.ok(t.x > 40, "the truck can be seen");
    await p.mouse.move(t.x, t.y);
    await p.mouse.down();
    await p.mouse.move(800, t.y, { steps: 3 });
    for (let k = 0; k < 20 && (await state(p)).phase === "try"; k++) { await p.mouse.move(800 - (k % 2), t.y); await p.waitForTimeout(30); }
    await p.mouse.up();
    await phase(p, "ask");
    assert.equal((await state(p)).helped, false);
    assert.deepEqual(p.problems, []);
    await p.context().close();
  },
  // The next lines, looked at ahead: Tock, Tim and Dot. The print, his finger, the right picture; the line is said only then, and nothing is kept.
  async nextLines(size = [1024, 768], name = "bn") {
    const p = await open(size, { page: "/book.html", query: "?step=2" }), { who, where, parts } = require("../data/reading-words.js");
    const WHO = { tock: /^The robot/, tim: /^The truck/, dot: /^The dinosaur/ }, WHERE = { mat: /stripes/, cap: /on the head/, pit: /hole/ };
    await p.waitForTimeout(700);
    await p.screenshot({ path: `${out}/${name}-0-cover.png` });
    await p.click("#cover");
    for (let n = 0; n < 5; n++) {
      await p.waitForFunction(() => book.state.phase === "try");
      await p.waitForTimeout(500);
      const { line } = await p.evaluate(() => book.state), before = (await spoken(p)).length, words = p.locator("#line button");
      assert.equal(await words.count(), parts(line).length);
      if (/Tock/.test(line)) assert.equal(await words.first().locator("b").count(), 3, "ck is one sound, so one piece");
      if (n < 3) await p.screenshot({ path: `${out}/${name}-1-${n}.png` });
      for (let i = 0; i < parts(line).length; i++) { const b = await words.nth(i).boundingBox(); assert.ok(b.x >= 0 && b.x + b.width <= size[0], line); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(80); }
      await p.waitForSelector("#cards .card");
      await p.waitForTimeout(700);
      assert.equal((await spoken(p)).length, before, "not a sound before he has read " + line);
      if (n < 2) await p.screenshot({ path: `${out}/${name}-2-${n}.png` });
      const all = await p.locator("#cards .card").evaluateAll((l) => l.map((x) => x.getAttribute("aria-label")));
      await p.locator("#cards .card").nth(all.findIndex((x) => WHO[who(line)].test(x) && WHERE[where(line)].test(x))).click();
      await p.waitForFunction(() => book.state.phase === "alive");
      await p.waitForTimeout(3300);
      assert.equal((await spoken(p)).at(-1), line, "now it is read to him");
      await p.screenshot({ path: `${out}/${name}-3-${n}.png` });
      await p.waitForSelector("#next:not([hidden])");
      await p.click("#next");
    }
    await p.waitForFunction(() => book.state.phase === "end");
    assert.equal(await p.evaluate(() => localStorage.getItem("learn-path")), null, "looking ahead changes nothing");
    assert.deepEqual(p.problems, []);
    await p.context().close();
  },
  nextLinesSmall: () => groups.nextLines([360, 640], "bns"),
  // The first book: his finger goes along the line, he picks the picture, and only then the page turns.
  async book(size = [1024, 768], name = "b", film) {
    const p = await open(size, { page: "/book.html", query: film ? "" : "?flow=book&did=", video: film }), zero = (await p.evaluate(() => performance.timeOrigin)) - p.born, { parts, who, where } = require("../data/reading-words.js");
    const st = () => p.evaluate(() => book.state), ph = (...n) => p.waitForFunction((n) => n.includes(book.state.phase), n);
    const SAYS = { pip: /^The pup,/, pin: /^Something small/, ant: /six legs,/, pan: /long handle/, tin: /round can/, tap: /dripping/ };
    const cards = () => p.locator("#cards .card").evaluateAll((l) => l.map((x) => x.getAttribute("aria-label")));
    const pick = async (line, right = true) => { const l = await cards(), i = l.findIndex((x) => (SAYS[who(line)].test(x) && SAYS[where(line)].test(x)) === right); await p.locator("#cards .card").nth(i).click(); };
    const wordAt = (i) => p.locator("#line button").nth(i).boundingBox();
    // One finger over all words, line by line where they wrap.
    const go = async (slow) => {
      const n = await p.locator("#line button").count();
      let b = await wordAt(0);
      await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await p.mouse.down();
      for (let i = 0; i < n; i++) {
        b = await wordAt(i);
        await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 4, { steps: film ? 14 : 6 });
        await p.waitForFunction((i) => book.state.n > i, i);
        await p.waitForTimeout(film ? 260 : slow ? 50 : 30);
      }
      await p.mouse.up();
    };
    const inside = async () => { // Every word on the screen and on the page, no two on each other.
      const all = await p.evaluate(() => [...document.querySelectorAll("#line button")].map((b) => { const r = b.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })), g = await p.locator("#page").boundingBox();
      for (const r of all) assert.ok(r[0] >= g.x && r[2] <= g.x + g.width && r[1] >= g.y && r[3] <= g.y + g.height, `${name}: ${r} on ${JSON.stringify(g)}`);
    };
    await p.waitForTimeout(film ? 1500 : 500);
    await p.screenshot({ path: `${out}/${name}-0-cover.png` });
    await p.click("#cover");
    for (let n = 0; n < 5; n++) {
      await ph("try");
      await p.waitForTimeout(film ? 1200 : 300);
      const { line } = await st(), before = (await spoken(p)).length;
      await inside();
      assert.equal(await p.evaluate(() => new Set([...document.querySelectorAll("#line button")].map((b) => Math.round(b.getBoundingClientRect().top / 20))).size), 2, "two rows");
      if (!n) await p.screenshot({ path: `${out}/${name}-1-print.png` });
      await go();
      await p.waitForSelector("#cards .card");
      await p.waitForTimeout(film ? 1800 : 700);
      assert.equal((await spoken(p)).length, before, "not a sound before he has read " + line);
      if (n < 2) await p.screenshot({ path: `${out}/${name}-2-cards${n}.png` });
      if (n === 1) {
        await pick(line, false);
        await ph("help");
        await p.waitForTimeout(film ? 2000 : 900);
        await go(true);
        await p.waitForFunction(() => book.state.phase === "ask" && document.querySelectorAll("#cards .card").length === 2 && !document.getElementById("cards").hidden, null, { timeout: 30000 });
        const said = (await spoken(p)).slice(before);
        assert.equal(said.join(""), parts(line).join(""), "its sounds in order, not the line");
        await p.waitForTimeout(film ? 1300 : 700);
      }
      await pick(line);
      await ph("alive");
      await p.waitForTimeout(film ? 4000 : 3300);
      assert.equal((await spoken(p)).at(-1), line, "now it is read to him");
      assert.deepEqual([(await st()).who, (await st()).where], [who(line), where(line)]);
      await p.screenshot({ path: `${out}/${name}-3-${n}.png` });
      await p.waitForSelector("#next:not([hidden])");
      await p.waitForTimeout(film ? 900 : 100);
      await p.click("#next");
    }
    await ph("end");
    await p.waitForTimeout(700);
    assert.equal(await p.locator("#cards .word").count(), 5);
    await p.locator("#cards .word").nth(1).click();
    await clear(p);
    await p.screenshot({ path: `${out}/${name}-4-end.png` });
    const kept = await p.evaluate(() => [JSON.parse(localStorage.getItem("learn-path")).book[0].slice(1), JSON.parse(localStorage.getItem("learn-marks")).book]);
    assert.deepEqual(kept, [[4, 5], [5, 4]]);
    assert.deepEqual(p.problems, []);
    if (film) fs.writeFileSync(out + "/heard.json", JSON.stringify({ zero: zero / 1000, heard: await p.evaluate(() => lessonHeard) }));
    else { await p.click("#next"); await p.waitForURL(/(numbers|spell)\.html\?flow=/); }
    const v = p.video();
    await p.context().close();
    if (film) fs.renameSync(await v.path(), out + "/lesson.webm");
  },
  // The missions: he goes along the line, then carries the right one to the right place. Nothing is said before.
  async todo(size = [1024, 768], name = "m", film) {
    const p = await open(size, { page: "/book.html", query: film ? "?do" : "?flow=todo&did=", video: film }), zero = (await p.evaluate(() => performance.timeOrigin)) - p.born, { parts, who, where } = require("../data/reading-words.js");
    const st = () => p.evaluate(() => book.state), ph = (...n) => p.waitForFunction((n) => n.includes(book.state.phase) && !book.state.busy, n), pace = film ? 30 : 12;
    const go = async () => {
      const n = await p.locator("#line button").count();
      for (let i = 0; i < n; i++) {
        const b = await p.locator("#line button").nth(i).boundingBox();
        await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: film ? 12 : 4 });
        if (!i) await p.mouse.down();
        await p.waitForFunction((i) => book.state.n > i, i);
        await p.waitForTimeout(film ? 260 : 40);
      }
      await p.mouse.up();
    };
    const carry = async (k, w) => {
      const [a, b] = await p.evaluate(([k, w]) => [book.at(k), book.at(w)], [k, w]);
      await p.mouse.move(a.x, a.y);
      await p.mouse.down();
      for (let i = 1; i <= 18; i++) { await p.mouse.move(a.x + ((b.x - a.x) * i) / 18, a.y + ((b.y - a.y) * i) / 18 - Math.sin((i / 18) * Math.PI) * 24); await p.waitForTimeout(pace); }
      await p.mouse.up();
    };
    await p.waitForTimeout(film ? 1500 : 500);
    await p.screenshot({ path: `${out}/${name}-0-cover.png` });
    await p.click("#cover");
    for (let n = 0; n < 5; n++) {
      await ph("try");
      await p.waitForTimeout(film ? 1200 : 600);
      const { line } = await st(), before = (await spoken(p)).length;
      const { rows, strip } = await p.evaluate(() => ({ rows: [...document.querySelectorAll("#line button")].map((b) => { const r = b.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }), strip: (({ left, top, right, bottom }) => [left, top, right, bottom])(document.getElementById("page").getBoundingClientRect()) }));
      for (const r of rows) assert.ok(r[0] >= strip[0] && r[2] <= strip[2] && r[1] >= strip[1] - 6 && r[3] <= strip[3] + 10, `${name}: ${r} on ${strip}`);
      for (const k of ["pip", "ant", "pin"]) { const a = await p.evaluate((k) => book.at(k), k); assert.ok(a.x > 20 && a.x < size[0] - 20 && a.y > strip[3] && a.y < size[1] - 10, `${name} ${k} ${JSON.stringify(a)}`); }
      assert.ok((await p.evaluate(() => book.feet())) < size[1] - 24, name + ": their feet are on the screen");
      if (!n) await p.screenshot({ path: `${out}/${name}-1-print.png` });
      if (n === 0) { // Set down in the middle of nowhere: it walks home, and nothing is wrong.
        await p.evaluate(() => 0);
        const a = await p.evaluate(() => book.at("pip"));
        if (!film) { await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x + 14, a.y - 10, { steps: 4 }); await p.mouse.up(); assert.equal((await st()).slips, 0); }
      }
      if (n !== 2) await go(); // Once he does it without going over the words: he may.
      await p.waitForTimeout(film ? 900 : 400);
      assert.equal((await spoken(p)).length, before, "not a sound before he has done it: " + line);
      if (n === 1) {
        await carry(who(line) === "ant" ? "pip" : "ant", where(line));
        await ph("help");
        await p.waitForTimeout(film ? 1500 : 700);
        await p.screenshot({ path: `${out}/${name}-2-help.png` });
        await go();
        await ph("ask");
        assert.equal((await spoken(p)).slice(before).join(""), parts(line).join(""), "its sounds in order, not the line");
      }
      await carry(who(line), where(line));
      await p.waitForFunction(() => book.state.phase === "alive");
      await p.waitForTimeout(film ? 3600 : 2600);
      assert.equal((await spoken(p)).at(-1), line, "now it is read to him");
      await p.screenshot({ path: `${out}/${name}-3-${n}.png` });
      await p.waitForSelector("#next:not([hidden])");
      await p.waitForTimeout(film ? 700 : 100);
      await p.click("#next");
    }
    await p.waitForFunction(() => book.state.phase === "end");
    await p.waitForTimeout(700);
    await p.locator("#cards .word").nth(1).click();
    await clear(p);
    await p.screenshot({ path: `${out}/${name}-4-end.png` });
    assert.deepEqual(await p.evaluate(() => [JSON.parse(localStorage.getItem("learn-path")).todo[0].slice(1), JSON.parse(localStorage.getItem("learn-marks")).todo]), [[4, 5], [5, 4]]);
    assert.deepEqual(p.problems, []);
    if (film) fs.writeFileSync(out + "/heard.json", JSON.stringify({ zero: zero / 1000, heard: await p.evaluate(() => lessonHeard) }));
    else { await p.click("#next"); await p.waitForURL(/(numbers|spell)\.html\?flow=/); }
    const v = p.video();
    await p.context().close();
    if (film) fs.renameSync(await v.path(), out + "/lesson.webm");
  },
  // Odd hands: he only taps, drops things anywhere, grabs while a word sounds, misses twice, and needs the last one shown.
  async todoHands() {
    const p = await open([768, 1024], { page: "/book.html", query: "?do" }), st = () => p.evaluate(() => book.state), at = (k) => p.evaluate((k) => book.at(k), k), { who, where } = require("../data/reading-words.js");
    const ph = (n) => p.waitForFunction((n) => book.state.phase === n, n, { timeout: 30000 });
    const carry = async (a, b) => { await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(b.x, b.y, { steps: 10 }); await p.mouse.up(); };
    await p.click("#cover");
    await ph("try");
    await p.waitForTimeout(700);
    const { line } = await st(), k = who(line), w = where(line), wrong = k === "ant" ? "pip" : "ant";
    for (const x of ["pip", "ant", "pin", "pip"]) { const a = await at(x); await p.mouse.click(a.x, a.y - 30); await p.waitForTimeout(200); }
    await carry(await at("pip"), { x: 384, y: 1010 });
    assert.deepEqual([(await st()).slips, (await st()).phase], [0, "try"], "taps and a drop in the middle of nowhere are no answer");
    await p.waitForTimeout(500);
    await carry(await at(wrong), await at(w));
    await ph("help");
    await p.waitForTimeout(300);
    const b = await p.locator("#line button").first().boundingBox();
    await p.mouse.click(b.x + 20, b.y + 20); // The word sounds, and he already carries.
    await carry(await at(wrong), await at(w));
    await ph("ask");
    assert.equal((await st()).slips, 2);
    await p.waitForTimeout(500);
    const place = await at(w);
    await carry(await at(k), { x: 768 - place.x, y: place.y }); // Where the other place was.
    await p.waitForTimeout(600);
    assert.deepEqual([(await st()).slips, (await st()).phase], [2, "ask"], "what can not be seen does not count");
    assert.ok(!(await spoken(p)).includes(line));
    await carry(await at(k), place);
    await ph("alive");
    await p.waitForFunction((l) => lessonHeard.some((h) => h[1] === l), line);
    assert.deepEqual(p.problems, []);
    await p.context().close();
  },
  todoSmall: () => groups.todo([360, 640], "ms"),
  todoFlat: () => groups.todo([844, 390], "mf"),
  todoTall: () => groups.todo([820, 1180], "mt"),
  todoFilm: () => groups.todo([1180, 820], "mv", true),
  // Odd hands: a thumb rests on the paper, a word is touched at its upper edge, a later word first, no slide at all, and the tablet turns.
  async bookHands() {
    const p = await open([820, 1180], { page: "/book.html" }), st = () => p.evaluate(() => book.state), { parts } = require("../data/reading-words.js");
    const touch = (type, id, x, y) => p.evaluate(([type, id, x, y]) => document.elementFromPoint(x, y).dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: "touch", clientX: x, clientY: y, bubbles: true })), [type, id, x, y]);
    const box = (i) => p.locator("#line button").nth(i).boundingBox();
    await p.click("#cover");
    await p.waitForFunction(() => book.state.phase === "try");
    await p.waitForTimeout(600);
    const g = await p.locator("#page").boundingBox(), n = parts((await st()).line).length;
    await touch("pointerdown", 50, g.x + g.width - 8, g.y + g.height - 20); // The thumb stays.
    const last = await box(n - 1);
    await touch("pointerdown", 51, last.x + 20, last.y + 20);
    await touch("pointerup", 51, last.x + 20, last.y + 20);
    assert.equal((await st()).n, 0, "the last word is not the first");
    await p.setViewportSize({ width: 1180, height: 820 });
    await p.waitForTimeout(500);
    await touch("pointerdown", 50, 1100, 500);
    for (let i = 0; i < n; i++) {
      const b = await box(i);
      await touch("pointerdown", 52, b.x + b.width / 2, b.y + 4);
      await touch("pointerup", 52, b.x + b.width / 2, b.y + 4);
      assert.equal((await st()).n, i + 1, "word " + i);
    }
    await p.waitForSelector("#cards .card");
    assert.equal((await spoken(p)).length, 0);
    await p.click("#hear");
    await p.waitForFunction(() => book.state.phase === "help");
    await p.locator("#line button").first().focus(); // From the keyboard too.
    await p.keyboard.press("Enter");
    await p.waitForFunction(() => book.state.n === 1);
    assert.deepEqual(p.problems, []);
    await p.context().close();
  },
  bookSmall: () => groups.book([360, 640], "bs"),
  bookFlat: () => groups.book([844, 390], "bf"),
  bookFilm: () => groups.book([1180, 820], "bv", true),
  driveSmall: () => groups.drive([360, 640], "ds"),
  driveFlat: () => groups.drive([844, 390], "df"),
  driveFilm: () => groups.drive([1180, 820], "dv", true),
  async helped() {
    const p = await open([820, 1180]);
    await start(p);
    await phase(p, "try");
    const { word } = await state(p), wrong = async () => { const l = await p.locator("#cards .card").evaluateAll((n) => n.map((x) => x.getAttribute("aria-label"))); await p.locator(`#cards [aria-label="${l.find((x) => x !== LABEL[word])}"]`).click(); };
    await join(p);
    await wrong();
    await phase(p, "help");
    await p.waitForTimeout(900);
    await p.screenshot({ path: out + "/5-help.png" });
    await slide(p, 0, 1, 40);
    await p.waitForTimeout(1300);
    await p.screenshot({ path: out + "/6-joined.png" });
    let l = await spoken(p);
    assert.ok(l.includes(word[0]) && l.includes(word[1]) && !l.includes(word), l.join());
    await slide(p, 2, 1, 40);
    await phase(p, "ask");
    await p.waitForFunction(() => document.querySelectorAll("#cards .card").length === 2 && !document.getElementById("cards").hidden);
    await p.waitForTimeout(700);
    l = await spoken(p);
    assert.equal(l.slice(-3).join(""), word, "its sounds, one after the other");
    assert.ok(!l.includes(word), "but not the word");
    await wrong();
    await p.waitForFunction(() => document.querySelector("#cards .only"));
    assert.ok(!(await spoken(p)).includes(word));
    await p.waitForTimeout(500);
    await p.screenshot({ path: out + "/7-one-left.png" });
    await card(p, word);
    await phase(p, "alive");
    assert.equal((await spoken(p)).at(-1), word);
    assert.equal(await p.locator("#paws .alone").count(), 0, "helped is no reward");
    assert.equal(await p.locator("#paws .done").count(), 1);
    await p.click("#next", { timeout: 9000 });
    // He only taps a letter: that is asking for its sound. Then he waits, and is helped on.
    await phase(p, "try");
    const at = await p.evaluate(() => lesson.seat(0));
    await p.mouse.click(at.x, at.y);
    await phase(p, "help");
    assert.equal((await spoken(p)).at(-1), (await state(p)).word[0]);
    // From a keyboard the letters are buttons.
    await p.locator("#reach button").nth(0).dispatchEvent("click");
    await p.locator("#reach button").nth(1).dispatchEvent("click");
    await phase(p, "ask");
    assert.deepEqual(p.problems, []);
    await p.context().close();
  },
  async sizes() {
    for (const [name, size] of [["phone", [390, 844]], ["phone-flat", [844, 390]], ["tablet", [1180, 820]], ["small", [360, 640]]]) {
      const p = await open(size, { dpr: 2 });
      await p.screenshot({ path: `${out}/s-${name}-0.png` });
      await start(p);
      await phase(p, "try");
      await p.screenshot({ path: `${out}/s-${name}-1.png` });
      const wide = await p.evaluate(() => [0, 1, 2].map((i) => lesson.seat(i)));
      assert.ok(wide.every((q) => q.x > 20 && q.x < size[0] - 20 && q.y < size[1]), name);
      await join(p);
      await p.screenshot({ path: `${out}/s-${name}-2.png` });
      const fps = await p.evaluate(() => new Promise((done) => { let n = 0; const t = performance.now(), f = () => (performance.now() - t > 1500 ? done(Math.round(n / 1.5)) : (n++, requestAnimationFrame(f))); f(); }));
      console.log(name, fps, "pictures a second,", await p.evaluate(() => [lesson.renderer.info.render.triangles + " triangles", lesson.renderer.info.render.calls + " calls"].join(", ")));
      assert.deepEqual(p.problems, []);
      await p.context().close();
    }
  },
  // The film: one word alone, one with help, two more, the end. Its sounds are written down for the sound track.
  videoBolt: () => groups.video("robots", BOLT),
  videoGift: () => groups.video("home", GIFT, "?gift"),
  async video(who = "pup", label = LABEL, query = "") {
    const p = await open([1180, 820], { video: true, query });
    const zero = await p.evaluate(() => performance.timeOrigin) - p.born;
    await p.waitForTimeout(1400);
    await start(p, who);
    for (let n = 0; n < upTo(who, 1).length; n++) {
      await phase(p, "try");
      await p.waitForTimeout(1500);
      const { word } = await state(p);
      await slide(p, 0, 1, 60);
      await p.waitForTimeout(500);
      await slide(p, 2, 1, 60);
      await p.waitForSelector("#cards .card");
      await p.waitForTimeout(1900);
      if (n === 1) {
        const l = await p.locator("#cards .card").evaluateAll((c) => c.map((x) => x.getAttribute("aria-label")));
        await p.locator(`#cards [aria-label="${l.find((x) => x !== label[word])}"]`).click();
        await phase(p, "help");
        await p.waitForTimeout(2600);
        await slide(p, 0, 1, 75);
        await p.waitForTimeout(1900);
        await slide(p, 2, 1, 75);
        await p.waitForFunction(() => document.querySelectorAll("#cards .card").length === 2 && !document.getElementById("cards").hidden);
        await p.waitForTimeout(1500);
      }
      await card(p, word, label);
      await p.waitForSelector("#next:not([hidden])");
      await p.waitForTimeout(900);
      await p.click("#next");
    }
    await phase(p, "end");
    await p.waitForTimeout(1500);
    await p.locator(".word").nth(1).click();
    await p.waitForTimeout(3200);
    await p.locator(".word").nth(3).click();
    await p.waitForTimeout(3200);
    fs.writeFileSync(out + "/heard.json", JSON.stringify({ zero: zero / 1000, heard: await p.evaluate(() => lessonHeard) }));
    assert.deepEqual(p.problems, []);
    const film = p.video();
    await p.context().close();
    fs.renameSync(await film.path(), out + "/lesson.webm");
  },
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  await new Promise((d) => server.listen(0, "127.0.0.1", d));
  origin = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ["--use-angle=metal", "--autoplay-policy=no-user-gesture-required"] });
  let bad = 0;
  for (const g of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(groups).filter((g) => !/film|video|^later$/i.test(g))) {
    const t = Date.now();
    try { await groups[g](); console.log("PASS", g, Math.round((Date.now() - t) / 1000) + "s"); } catch (e) {
      bad++;
      console.log("FAIL", g, String(e.stack).slice(0, 700));
      for (const c of browser.contexts()) { for (const p of c.pages()) await p.screenshot({ path: `${out}/fail-${g}.png` }).catch(() => {}); await c.close(); }
    }
  }
  await browser.close();
  server.close();
  process.exitCode = bad ? 1 : 0;
})();
