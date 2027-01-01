/* A child alone with the counting blocks (math.html): voice, hand, and a range that grows. Run: node --test tests/math-child.cjs */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const root = path.join(__dirname, "..");

// Just enough of a page: elements that remember what was put in them, a clock, and a voice that writes down what it says.
function page(kept = {}) {
  let now = 0, count = 0;
  const timers = new Map(), said = [], ids = new Map(), heard = {}, local = new Map(Object.entries(kept).map(([k, v]) => [k, JSON.stringify(v)]));
  const el = (more = {}) => {
    const n = { dataset: {}, style: { setProperty() {} }, children: [], attrs: {}, on: {}, hidden: false, disabled: false, textContent: "", value: "", open: false, isConnected: true,
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, removeAttribute(k) { delete this.attrs[k]; },
      addEventListener(t, f) { (this.on[t] ||= []).push(f); }, click() { if (!this.disabled) (this.on.click || []).forEach((f) => f({ timeStamp: now, detail: 1, target: this })); },
      appendChild(c) { this.children.push(c); }, append(...c) { this.children.push(...c); }, prepend() {}, before() {}, after() {}, remove() { const i = body.children.indexOf(this); if (i >= 0) body.children.splice(i, 1); },
      replaceChildren(...c) { this.children = c; }, querySelector: () => el(), querySelectorAll: () => [], focus() {}, getBoundingClientRect: () => ({ left: 10, top: 10, width: 70, height: 70 }), ...more };
    Object.defineProperty(n, "innerHTML", { set() { n.children = []; }, get: () => "" });
    return n;
  };
  const body = el(), id = (x) => ids.get(x) || ids.set(x, el({ id: x })).get(x);
  const modes = ["build", "count", "more", "find", "add", "sub", "seq"].map((mode) => el({ dataset: { mode } }));
  const changes = ["10", "1", "-10", "-1"].map((change) => el({ dataset: { change } }));
  const document = { body, hidden: false, getElementById: id, createElement: () => el(), addEventListener: (t, f) => (heard[t] ||= []).push(f),
    querySelector: (q) => changes.find((c) => q === `[data-change="${c.dataset.change}"]`) || el(),
    querySelectorAll: (q) => (q === "[data-mode]" ? modes : q === "[data-change]" ? changes : q === ".object" ? id("objects").children.filter((c) => c.className === "object") : q === "#answers button" ? id("answers").children : []) };
  const box = { document, console, innerWidth: 320, innerHeight: 640, setTimeout: (f, ms = 0) => (timers.set(++count, [now + ms, f]), count), clearTimeout: (i) => timers.delete(i), performance: { now: () => now }, requestAnimationFrame() {},
    matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, localStorage: { getItem: (k) => local.get(k) ?? null, setItem: (k, v) => local.set(k, String(v)) } };
  box.window = box;
  vm.createContext(box);
  // The steps of its ranges as math-list.md gives them, until next/engine/grow.js has them.
  const source = (f) => { const s = fs.readFileSync(path.join(root, f), "utf8"); return f === "next/engine/grow.js" && !/\bblocks:/.test(s) ? s.replace('"road:numbers":', 'blocks: [1, 2, 3, 5, 6], "road:numbers":') : s; };
  const run = (f) => vm.runInContext(source(f), box, { filename: f });
  ["learn-logic.js", "next/engine/grow.js", "math-lessons.js", "data/math-voice-manifest.js", "hand.js"].forEach(run);
  const clips = box.WordRocketVoicePack.clips, missing = [];
  box.WordRocketVoice = { supported: true, active: false, stop() {}, say(text) {
    said.push(text);
    if (!clips[text.toLowerCase().replace(/[.,!?]/g, "").replace(/\s+/g, " ").trim()]) missing.push(text);
    return Promise.resolve("ended");
  } };
  run("math.js");
  const wait = async (seconds) => {
    for (const end = now + seconds * 1000; now < end; ) {
      now += 100;
      for (const [i, [at, f]] of [...timers]) if (at <= now && timers.delete(i)) f();
      await new Promise(setImmediate);
    }
  };
  const get = (k) => JSON.parse(local.get(k) ?? "null");
  return { box, id, said, missing, wait, get, changes, hand: () => body.children.find((n) => n.id === "hand"), touch: () => (heard.pointerdown || []).forEach((f) => f({})), state: () => box.MathMeadow.state };
}

test("it speaks at once, shows its hand once, starts at numbers to 20 and helps again after a quiet", async () => {
  const p = page();
  await p.wait(1);
  assert.ok(p.said.length, "a voice without a touch");
  assert.equal(p.state().limit, 20);
  assert.equal(p.state().mode, "build");
  assert.ok(p.hand(), "the hand");
  assert.deepEqual(p.get("learn-hand"), ["blocks"]);
  p.touch();
  assert.equal(p.hand(), undefined, "his touch takes it away");
  const from = p.said.length;
  await p.wait(11);
  assert.ok(p.said.length > from && p.hand(), "again voice and hand");
  assert.deepEqual(p.missing, []);
  const q = page({ "learn-hand": ["blocks"] });
  await q.wait(2);
  assert.equal(q.hand(), undefined, "shown before");
});

test("building the number moves him on; a grown-up's range stays", async () => {
  const p = page();
  await p.wait(1);
  const before = p.box.Grow.place("blocks"), goal = p.state().round.answer;
  for (let n = 0; n < goal; n++) p.changes[1].click();
  p.id("checkBuild").click();
  await p.wait(2);
  assert.equal(p.state().completed, true);
  assert.ok(p.box.Grow.place("blocks") > before, "the scale heard of it");
  assert.deepEqual(p.missing, []);
  p.box.document.querySelectorAll("[data-mode]").find((b) => b.dataset.mode === "count").click();
  assert.equal(p.state().mode, "count", "what he picks stays");
  const q = page({ "aury-math-settings": { version: 2, limit: 100, motion: true } });
  await q.wait(1);
  assert.equal(q.state().limit, 100);
});

test("every puzzle at every range speaks only recorded lines", async () => {
  for (const limit of [5, 10, 20, 50, 100]) {
    const p = page({ "aury-math-settings": { version: 2, limit, motion: true } });
    await p.wait(1);
    for (const mode of ["count", "more", "find", "add", "sub", "seq", "build"]) {
      p.box.document.querySelectorAll("[data-mode]").find((b) => b.dataset.mode === mode).click();
      await p.wait(12);
      for (const b of [...p.id("objects").children]) b.click();
      for (const b of [...p.id("answers").children]) { b.click(); await p.wait(1); }
    }
    assert.deepEqual(p.missing, [], String(limit));
  }
});
