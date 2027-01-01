/* Reading, spelling and tracing for a child alone: the pages say what to do, show it once, and never say a letter's name. On the page without a browser. */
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

test("read: the menu speaks and each listening game is shown once", async () => {
  const p = open("read", { stubs, search: "?menu" });
  await p.wait(2.5);
  assert.ok(p.said.join(" ").includes("tap a picture"), p.said.join(" "));
  for (const [name, ask] of [["Rhyme", "which one sounds like"], ["Same start", "which one begins"], ["drum", "tap the drum"]]) {
    p.said.length = 0;
    const before = p.guided.length;
    p.$("cards").children.length || assert.fail("no cards");
    card(p, "cards", name).click();
    await frames(p, 6);
    assert.equal(p.guided.length, before + 1, name + " shown");
    assert.ok(p.said.join(" ").includes(ask), name + ": " + p.said.join(" "));
    p.said.length = 0;
    await frames(p, 12);
    assert.ok(p.said.length, name + " says it again after quiet");
    assert.equal(p.guided.length, before + 1, name + " shown only once");
    p.$("party"); 
    p.box.document.getElementById("menu").hidden = false;
    // back to the menu the way the bar does it
    p.box.LearnFlow.stop();
    p.$("cards").children.length;
  }
  assert.deepEqual(p.missing, []);
});
test("read: a story is read by itself and a way on is heard before it counts", async () => {
  const p = open("read", { stubs, search: "?menu" });
  await p.wait(1);
  card(p, "cards", "Stories").click();
  p.$("cards").children[0].click();
  await p.wait(6);
  const ways = p.$("choices").children;
  assert.ok(ways.length > 1 && ways.every((b) => b.heard), "read with its ways");
  assert.deepEqual(p.missing, []);
});
test("spell: the menu speaks, a world is shown once, the road and the menus run", async () => {
  const p = open("spell", { stubs, search: "?menu" });
  await p.wait(2.5);
  assert.ok(p.said.join(" ").includes("tap a picture"));
  p.$("worlds").children[0].click();
  await p.wait(6);
  assert.equal(p.guided.length, 1);
  assert.ok(p.$("tiles").children.length);
  await p.wait(25);
  assert.deepEqual(p.missing, []);
  const q = open("spell", { search: "?menu", stubs: { ...stubs, "own-sounds.js": own([]) }, sounds: () => false });
  await q.wait(1);
  q.$("openRoad").click();
  await frames(q, 8);
  assert.ok(q.said.join(" ").includes("follow me"), q.said.join(" "));
  assert.equal(q.guided.length, 1, "first road driven for him");
});
test("tracing opens on one word, says it, never a letter's name", async () => {
  const told = [], said = [];
  const x = new Proxy({}, { get: (t, k) => t[k] || noop, set: () => true });
  const p = open("words", { stubs: {
    "words-scene.js": noop, "data/word-voice-manifest.js": noop, "adventures.js": noop,
    "words-voice.js": (b) => { Object.defineProperty(Object.getPrototypeOf(b.document.body), "parentElement", { get() { return this.parent; }, configurable: true }); b.removeEventListener = noop; b.cancelAnimationFrame = noop; Object.getPrototypeOf(b.document.body).before = function (n) { this.parent.append(n); }; for (const k of ["lastChild", "firstElementChild"]) Object.defineProperty(Object.getPrototypeOf(b.document.body), k, { get() { return this.children.at(k === "lastChild" ? -1 : 0); }, configurable: true }); b.Option = function () { return b.document.createElement("option"); }; b.document.getElementById("voiceSelect").options = []; b.WordRocketVoice = { say: async (t) => (said.push(t), "ended"), stop: noop, voices: [], packs: [], supported: true, active: false }; b.document.getElementById("traceCanvas").getContext = () => x; Object.getPrototypeOf(b.document.body).removeAttribute = function (k) { delete this.attrs[k]; }; b.document.head = b.document.body; b.history = { replaceState: noop }; b.location.hash = ""; b.location.pathname = "/words.html"; b.URL = function () { return { searchParams: new URLSearchParams(), }; }; b.LearnPath = { tell: (w) => told.push(w.join(" ")), hush: noop }; },
  } });
  await p.wait(2);
  assert.equal(p.$("traceExercise").hidden, false);
  assert.ok(p.$("traceExample").textContent.length > 2, p.$("traceExample").textContent);
  for (const f of p.listeners.pointerup || []) f({});
  await p.wait(11);
  assert.ok(told.length >= 2 && told[0] === "follow me aury", told.join(" / "));
  assert.ok(!said.some((s) => / is for /.test(s)), said.join(" / "));
});

test("spell: a second finger can take a tile while the first rests, with no extra letter on release", async () => {
  const p = open("spell", { stubs, search: "?word=cat" });
  await p.wait(1);
  const tile = (c) => p.$("tiles").children.find((t) => t.getAttribute("data-c") === c);
  const a = tile("a"), c = tile("c");
  const finger = (button, type, pointerId, timeStamp, width = 12) => button.fire(type, {
    pointerType: "touch", pointerId, timeStamp, width, height: 12, clientX: 35, clientY: 41, currentTarget: button, detail: 1,
  });
  finger(a, "pointerdown", 1, 0);
  finger(c, "pointerdown", 2, 60);
  finger(c, "pointerup", 2, 90);
  assert.ok(!c.classList.contains("gone"));
  finger(c, "pointerdown", 3, 600);
  finger(c, "pointerup", 3, 670);
  assert.ok(c.classList.contains("gone"));
  finger(a, "pointerup", 1, 690);
  finger(a, "click", 1, 690);
  finger(a, "pointerdown", 4, 720, 140);
  finger(a, "pointerup", 4, 760);
  finger(a, "click", 4, 760);
  assert.ok(!a.classList.contains("gone"));
  a.fire("click", { currentTarget: a, detail: 0 });
  assert.ok(a.classList.contains("gone"));
});
