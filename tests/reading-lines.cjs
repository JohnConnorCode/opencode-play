/* Read a line, every game reachable from the Read menu, and ways on that are pictures. On the page without a browser. */
"use strict";
const open = require("./fake-page.cjs"), assert = require("node:assert/strict"), test = require("node:test");
const noop = () => {};
function stage(box, me) {
  const item = () => ({ x: 0.5, y: 0, z: 0.5, size: 1, id: Math.random(), box: { x: 5, y: 5, w: 10, h: 10 } });
  const items = [];
  let opts;
  const st = { items, W: 390, H: 700, U: 60, floor: 600, horizon: 300, view: null, place: (o) => ({ x: o.x * 390, y: 500, s: 80 }), add: (w) => { const it = { ...item(), w }; items.push(it); return it; }, clear: () => (items.length = 0), load: () => ({ width: 1, height: 1 }), groundY: () => 500, hit: () => null };
  box.LearnStage = { create: (_, o) => ((opts = o), (me.stage = opts), new Proxy(st, { get: (t, k) => (k in t ? t[k] : noop) })) };
  const P = Object.getPrototypeOf(box.document.body);
  for (const [k, get] of [["lastChild", function () { return this.children.at(-1) || (this.tail ||= {}); }], ["firstElementChild", function () { return this.children[0]; }]]) Object.defineProperty(P, k, { get, configurable: true });
  const L = box.Learn;
  me.guided = [];
  Object.assign(L, { picture: (w) => L.el("img", { src: w }), shell: () => ({}), fit: () => noop, ambience: noop, unguide: noop, meet: noop, cry: noop, shake: noop, shout: noop, hasty: () => false, standing: () => undefined, level: () => 1, trip: { asked: false }, guide: async (steps) => { me.guided.push(steps.map((s) => { s.at?.(); s.tap?.(); return (s.say || []).join(" "); })); return true; },
    saySeq: async (parts) => { for (const x of parts) { const end = await (x[0] === "@" ? L.say(x[1], { letter: x[1] }) : L.say(x)); if (end === "canceled") return end; } return "ended"; },
    sentence: (host, text) => ({ stop: noop, read: () => L.say(text) }) });
  box.removeEventListener = noop;
  box.cancelAnimationFrame = noop;
  Object.defineProperty(Object.getPrototypeOf(box.document.body), "parentElement", { get() { return this.parent; }, configurable: true });
  box.document.head = box.document.body;
  box.document.body.append(box.document.createElement("span"));
}
const own = (names) => (box) => (box.OwnSounds = { names: () => names, all: async () => ({}), letters: () => names });
const stubs = { "own-sounds.js": own([..."abcdefghijklmnopqrstuvwxyz"]), "vendor/three-r128.min.js": noop, "learn-light.js": noop, "learn-3d.js": noop, "learn-stage.js": stage, "offline.js": noop };
const card = (p, id, match) => p.$(id).children.find((c) => c.textContent.includes(match));
const frames = async (p, s) => { for (let i = 0; i < s * 30; i++) { p.stage.paintOver?.(new Proxy({ measureText: () => ({ width: 10 }) }, { get: (t, k) => t[k] || noop, set: () => true }), 0, 0.033); await p.wait(0.033); } };
const fs = require("node:fs"), path = require("node:path"), root = path.join(__dirname, "..");
const R = require("../data/reading-lines.js"), P = require("../learn-path.js");

test("lines: at least 60, only words he can sound out, each with a picture and a voice", () => {
  const box = {};
  new Function("window", "self", fs.readFileSync(path.join(root, "data/learn-voice-manifest.js"), "utf8"))(box, box);
  const all = new Set();
  for (const who of R.WHO.flat()) for (const on of R.ON.flat()) if (who !== on) all.add(R.words(who, on, 3).join(" "));
  assert.ok(all.size >= 60, String(all.size));
  for (const w of [...R.WHO.flat(), ...R.ON.flat()]) {
    assert.ok(P.stepOf(w) >= 1 && P.stepOf(w) <= 5, w);
    assert.ok(fs.existsSync(path.join(root, "learn-art", w + ".webp")), "no picture: " + w);
  }
  for (const w of [...R.WHO.flat(), ...R.ON.flat(), "a", "sat", "on", "look", "find", "it", "again", "next", "star", "house", "book"]) assert.ok(box.LearnVoice.clips[w], "no voice: " + w);
});
test("lines: of the three pictures one fits, and each of the others is one word off", () => {
  for (let n = 0; n < 600; n++) {
    const q = R.round(1 + (n % 3)), [a, b] = q.pair, off = q.three.filter((_, i) => i !== q.right);
    assert.equal(String(q.three[q.right]), String(q.pair));
    assert.ok(off.some(([x, y]) => x === a && y !== b) && off.some(([x, y]) => x !== a && y === b), JSON.stringify(q.three));
  }
});
test("read a line: he reads first, the ear reads word by word, a wrong picture reads it to him", async () => {
  const p = open("read", { stubs, search: "?menu" });
  await p.wait(2);
  card(p, "cards", "Read a line").click();
  await p.wait(4);
  assert.equal(p.$("choices").children.length, 3);
  p.said.length = 0;
  await p.wait(1);
  assert.ok(!p.said.includes("on") && !p.said.includes("a"), "nothing of the line before he asks: " + p.said);
  assert.equal(p.guided.length, 1);
  p.$("hear").click();
  await p.wait(6);
  const line = p.said.join(" "), [, who] = p.said, on = p.said.at(-1);
  assert.match(line, /^a \w+ on a \w+$/);
  const three = p.$("choices").children;
  const right = three.find((b) => b.getAttribute("aria-label") === `${who} on a ${on}`);
  p.said.length = 0;
  three.find((b) => b !== right).click();
  await p.wait(6);
  assert.ok(p.said.join(" ").includes(line) && p.said.join(" ").includes("look find it"), p.said.join(" "));
  right.click();
  await p.wait(8);
  assert.notEqual(p.$("choices").children[0], three[0], "the next line");
  assert.deepEqual(p.missing, []);
});
test("read: every game has a card, in the order of the reading steps, and each opens", async () => {
  const order = ["rhyme", "start", "beats", "lesson", "gift", "drive", "match", "hide", "look", "act", "lines", "book", "todo", "do", "tell", "show", "stories"];
  const p = open("read", { stubs, search: "?menu" });
  await p.wait(1);
  assert.deepEqual(p.$("cards").children.map((c) => c.getAttribute("data-game")), order);
  for (const game of ["match", "hide", "look", "act", "lines", "do", "tell", "show"]) {
    const q = open("read", { stubs, search: "?menu" });
    await q.wait(1);
    q.$("cards").children.find((c) => c.getAttribute("data-game") === game).click();
    await frames(q, 8);
    assert.equal(q.$("tray").hidden, false, game);
    assert.ok(q.said.length > 1, game + " says something: " + q.said);
    assert.deepEqual(q.missing, [], game);
  }
});
test("ways on are pictures, with no written words to choose from", () => {
  for (const f of ["read.js", "spell.js", "learn-flow.js"]) {
    const code = fs.readFileSync(path.join(root, f), "utf8");
    assert.ok(!/class: "big[^"]*"[^\n]*\}, (picture\([^)]*\), )?"(More|Play|Worlds|Three|Five|Read it|Another|All reading|Home|Switch)/.test(code), f);
    assert.match(code, /\.way\(|function way\(/, f);
  }
});
test("the robot story: only words with a recording, and no computer voice", () => {
  const box = {}, html = fs.readFileSync(path.join(root, "story-robot.html"), "utf8");
  new Function("window", "self", fs.readFileSync(path.join(root, "data/learn-voice-manifest.js"), "utf8"))(box, box);
  assert.ok(!/speechSynthesis|SpeechSynthesisUtterance/.test(html));
  assert.ok(html.includes('src="learn-path.js"'));
  const pages = new Function("return [" + html.split("var PAGES = [")[1].split("\n  ];")[0] + "]")();
  assert.equal(pages.length, 6);
  for (const w of pages.flatMap((p) => p.lines).join(" ").toLowerCase().replace(/[“”".,!?:;]/g, "").split(" ")) assert.ok(box.LearnVoice.clips[w], "no voice: " + w);
});
