/* A page without a browser: enough of a document, a clock that moves only when told to, and a voice that writes down what it says.
   It runs the page's own scripts in the page's own order. Used by tests/run-page.cjs; what it looks like is for tests/run.browser.cjs. */
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), root = path.join(__dirname, "..");
const VOID = /^(meta|link|img|br|input|path|circle|rect)$/;

module.exports = function open(file, { search = "", kept = {}, sounds = () => true, seed = 7, w = 1100, h = 760, awake = true, stubs = {} } = {}) {
  let now = 0, count = 0, gone = "";
  const timers = new Map(), frames = [], said = [], played = [], missing = [], html = fs.readFileSync(path.join(root, file + ".html"), "utf8");
  class Node {
    constructor(tag) { Object.assign(this, { tagName: tag.toUpperCase(), children: [], attrs: {}, style: { setProperty() {} }, dataset: {}, on: {}, hidden: false, words: "", parent: null, names: new Set() }); }
    get className() { return [...this.names].join(" "); }
    set className(v) { this.names = new Set(String(v).split(/\s+/).filter(Boolean)); }
    get classList() { const n = this.names; return { add: (...c) => c.forEach((x) => n.add(x)), remove: (...c) => c.forEach((x) => n.delete(x)), contains: (c) => n.has(c), toggle: (c, on = !n.has(c)) => (on ? n.add(c) : n.delete(c)) }; }
    get textContent() { return this.words + this.children.map((c) => c.textContent).join(""); }
    set textContent(v) { this.children = []; this.words = String(v); }
    set innerHTML(v) { this.children = []; parse(v, this); }
    get firstChild() { return this.children[0] || null; }
    get isConnected() { for (let n = this; n; n = n.parent) if (n === document.documentElement) return true; return false; }
    get offsetWidth() { return 100; }
    append(...kids) { for (const k of kids) { if (k instanceof Node) { k.remove(); k.parent = this; this.children.push(k); } else this.words += k; } }
    appendChild(k) { this.append(k); return k; }
    replaceChildren(...kids) { this.children.forEach((c) => (c.parent = null)); this.children = []; this.words = ""; this.append(...kids); }
    remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; }
    setAttribute(k, v) { if (k === "class") this.className = v; else { this.attrs[k] = String(v); if (k === "id") this.id = v; if (k === "hidden") this.hidden = true; } }
    getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(t, f) { (this.on[t] ||= []).push(f); }
    fire(t, e = {}) { const ev = { target: this, preventDefault() {}, pointerId: 1, ...e }; this["on" + t]?.(ev); (this.on[t] || []).forEach((f) => f(ev)); }
    click() { if (!this.disabled) this.fire("click"); }
    all() { return this.children.flatMap((c) => [c, ...c.all()]); }
    fits(q) { return q.split(",").some((s) => { s = s.trim(); return s[0] === "." ? this.names.has(s.slice(1)) : s[0] === "#" ? this.id === s.slice(1) : this.tagName === s.replace(/\[.*/, "").toUpperCase() && (!s.includes("[open]") || this.open); }); }
    querySelector(q) { return this.all().find((n) => n.fits(q)) || null; }
    querySelectorAll(q) { return this.all().filter((n) => n.fits(q)); }
    closest(q) { for (let n = this; n; n = n.parent) if (n.fits(q)) return n; return null; }
    getBoundingClientRect() { return { left: 900, top: 10, width: 150, height: 50 }; }
    animate(_, { duration = 0 } = {}) { const a = {}; later(() => a.onfinish?.(), duration); return a; }
    focus() { document.activeElement = this; }
    setPointerCapture() {}
    showModal() { this.open = true; }
    close() { this.open = false; }
  }
  function parse(text, to) {
    for (const [, shut, tag, attrs, self, words] of text.replace(/<!--[\s\S]*?-->|<!doctype[^>]*>/gi, "").matchAll(/<(\/?)([a-z0-9]+)((?:\s+[a-z-]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/gi)) {
      if (words !== undefined) { if (words.trim()) to.words += words.trim(); continue; }
      if (shut) { to = to.parent || to; continue; }
      const n = new Node(tag);
      for (const [, k, v = ""] of attrs.matchAll(/([a-z-]+)(?:="([^"]*)")?/gi)) n.setAttribute(k, v);
      to.append(n);
      if (!self && !VOID.test(tag)) to = n;
    }
  }
  const document = { documentElement: new Node("root"), hidden: false, addEventListener() {}, createElement: (t) => new Node(t), getElementById: (id) => document.documentElement.all().find((n) => n.id === id) || null, querySelector: (q) => document.documentElement.querySelector(q), querySelectorAll: (q) => document.documentElement.querySelectorAll(q) };
  parse(html, document.documentElement);
  document.body = document.querySelector("body");
  const later = (f, ms = 0) => { timers.set(++count, [now + ms, f]); return count; }, listeners = {}, local = new Map(Object.entries(kept).map(([k, v]) => [k, JSON.stringify(v)]));
  const box = {
    document, innerWidth: w, innerHeight: h, devicePixelRatio: 2, console, URLSearchParams, setTimeout: later, clearTimeout: (id) => timers.delete(id), performance: { now: () => now }, requestAnimationFrame: (f) => frames.push(f), matchMedia: () => ({ matches: false, addEventListener() {} }),
    addEventListener: (t, f) => (listeners[t] ||= []).push(f), removeEventListener: (t, f) => (listeners[t] = (listeners[t] || []).filter((x) => x !== f)), localStorage: { getItem: (k) => local.get(k) ?? null, setItem: (k, v) => local.set(k, String(v)), removeItem: (k) => local.delete(k) },
    location: { search, get href() { return gone; }, set href(v) { gone = v; } },
  };
  box.window = box;
  vm.createContext(box);
  const get = (k, or) => (local.has(k) ? JSON.parse(local.get(k)) : or), put = (k, v) => local.set(k, JSON.stringify(v));
  // The voice: every line must have a recording; each takes a third of a second.
  let speaking = null;
  const hush = () => { const s = speaking; speaking = null; s?.("canceled"); };
  const me = { said, played, missing, box, document, get, put, $: document.getElementById, get gone() { return gone; }, onsay: null, listeners };
  box.Learn = {
    $: document.getElementById, get, put, hush, awake: () => awake, settings: { voice: true }, preload() {}, praise: () => "wow", award: (stars, more) => me.awards.push([stars, more]), grade: (...a) => me.grades.push(a), sfx: (name) => played.push(name),
    el(tag, props = {}, ...kids) { const n = new Node(tag); for (const [k, v] of Object.entries(props)) { if (k === "class") n.className = v; else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else if (["disabled", "hidden", "href", "src", "type"].includes(k)) n[k] = v; else n.setAttribute(k, v); } n.append(...kids.filter((x) => x !== null && x !== undefined)); return n; },
    say(text, o = {}) {
      hush();
      const part = o.letter ? "@" + o.letter : text;
      if (o.letter ? !sounds(o.letter) : !(o.file ? fs.existsSync(path.join(root, o.file)) : box.LearnVoice.clips[String(text).toLowerCase().replace(/[.,!?]/g, "")])) { if (!o.letter) missing.push(part); return Promise.resolve("failed"); }
      said.push(part);
      me.onsay?.(part);
      return new Promise((done) => { speaking = done; later(() => { if (speaking === done) { speaking = null; done("ended"); } }, 330); });
    },
  };
  Object.assign(me, { awards: [], grades: [] });
  const run = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), box, { filename: f });
  vm.runInContext(`{ let n = ${seed}; Math.random = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646; }`, box);
  for (const [, f] of html.matchAll(/<script src="([^"]+)"/g)) {
    if (stubs[f]) { stubs[f](box, me); continue; } // A test stands in for a script that needs a real screen.
    if (f === "learn-core.js") continue; // Learn is the one above.
    if (f === "own-sounds.js") { box.OwnSounds = { names: () => [..."abcdefghijklmnopqrstuvwxyz"].filter(sounds) }; continue; }
    if (f === "lesson-base.js") {
      const T = box.THREE, scene = new T.Scene(), sun = new T.DirectionalLight();
      sun.castShadow = true;
      scene.add(sun, new T.HemisphereLight());
      box.LessonBase = { studio: () => ({ scene, lost: false, shine() {}, renderer: { setPixelRatio() {}, setSize() {}, render() {} } }) };
      continue;
    }
    run(f);
    if (f.includes("three")) box.THREE.TextureLoader.prototype.load = () => new box.THREE.Texture();
  }
  // Time goes on, picture by picture, until f says so. Returns the seconds it took, or fails.
  me.wait = async (seconds, f) => {
    const end = now + seconds * 1000, from = now;
    while (now < end) {
      now += 33;
      for (const [id, [at, fn]] of [...timers]) if (at <= now && timers.delete(id)) fn();
      for (const fn of frames.splice(0)) fn(now);
      await new Promise(setImmediate);
      if (f?.()) return (now - from) / 1000;
    }
    if (f) throw new Error(`never within ${seconds} s: ${f}`);
    return seconds;
  };
  return me;
};
// Drives a run to its end. wrong(i): he touches a wrong wall first.
// A number to build: so many pieces go up, the biggest first. n: how much it shall be.
const build = (p, q, n) => { for (const b of p.$("load").children.filter((x) => x.worth)) for (; n >= b.worth; n -= b.worth) b.click(); };
module.exports.race = async function (p, { wrong = () => false, help } = {}) {
  const { run, ride } = p.box.runPage, asked = new Set(), tried = new Set();
  for (let n = 0; n < 60; n++) {
    await p.wait(40, () => p.box.runPage.mode === "end" || (ride.phase === "ask" && ride.t > 0.4 && !p.$("walls").hidden));
    if (p.box.runPage.mode === "end") return asked.size;
    const i = ride.i, q = run.qs[i], walls = p.$("walls").children, right = walls.find((b) => b.wall === q.right);
    asked.add(i);
    assert.ok(right, "the right wall stands");
    assert.ok(walls.every((b) => parseFloat(b.style.width) > 60 && parseFloat(b.style.left) > -5 && parseFloat(b.style.left) + parseFloat(b.style.width) < p.box.innerWidth + 5), "every wall can be touched");
    await p.wait(1.2);
    if (q.board.show === "load") {
      const first = wrong(i) && !tried.has(i);
      if (tried.has(i)) while ((q.load || []).length) p.$("load").children[0].click();
      right.click();
      assert.equal(ride.phase, "ask", "nothing is loaded yet: he does not drive");
      build(p, q, first ? q.n - 1 : q.n);
      assert.equal(q.load.reduce((a, b) => a + b), first ? q.n - 1 : q.n);
      await p.wait(0.6);
      right.click();
      assert.ok(p.$("walls").hidden && p.$("load").hidden, "one choice at a time");
      if (first) { tried.add(i); await p.wait(9, () => ride.phase === "ask"); assert.ok(!p.$("load").hidden); await p.wait(3.5); help?.(q, i); }
      continue;
    }
    if (wrong(i) && !tried.has(i)) { tried.add(i); walls.find((b) => b.wall !== q.right).click(); await p.wait(9, () => ride.phase === "ask" && ride.dead[i].size === 1); assert.equal(p.$("walls").children.length, q.faces.length - 1); await p.wait(3.5); help?.(q, i); continue; }
    right.click();
    assert.ok(p.$("walls").hidden, "one choice at a time");
  }
  assert.fail("the race never ended");
};
