/* How much is celebrated (Cheer in next/engine/grow.js): 7 is what everybody has, 10 is everything, as it was first. Run: node --test tests/cheer.cjs */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const root = path.join(__dirname, ".."), read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const box = (first = {}) => { const m = new Map(Object.entries(first)); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const store = box();
globalThis.localStorage = store;
require("../next/engine/grow.js");
const Cheer = globalThis.Cheer, at = (n) => (store.m.clear(), n && Cheer.set(n));
// A page's own scripts in a room of their own, with the same store.
const room = (files, more = {}, kept = store) => { const b = { console, localStorage: kept, ...more }; b.window = b; vm.createContext(b); for (const f of files) vm.runInContext(read(f), b, { filename: f }); return b; };
// Anything at all: every property, every call. For what only paints or plays.
const any = (more = {}) => { const f = function () {}, p = new Proxy(f, { get: (_, k) => (k in more ? more[k] : k === Symbol.toPrimitive ? () => 0 : k === "then" ? undefined : (more[k] = any())), set: (_, k, v) => ((more[k] = v), true), apply: () => any(), construct: () => any() }); return p; };

test("nobody has chosen anything: 7, whatever else is stored; 10 stays when chosen, and 7 after 7", () => {
  for (const kept of [{}, { "learn-settings": "{" }, { "learn-settings": "10" }, { "learn-settings": "null" }, { "learn-settings": "[10]" }, { "learn-settings": '{"cheer":"10"}' }, { "learn-settings": '{"cheer":9}' }, { "learn-settings": '{"voice":false,"sound":false,"moves":false,"capitals":true,"ambience":false}', "kid-stars": "120", "aury-keep": '{"v":1}' }]) {
    store.m.clear();
    for (const [k, v] of Object.entries(kept)) store.setItem(k, v);
    assert.deepEqual([Cheer.level(), Cheer.wild()], [7, false], JSON.stringify(kept));
  }
  at();
  assert.equal(Cheer.set(10), 10);
  assert.deepEqual([Cheer.level(), Cheer.wild(), Cheer.some(90), Cheer.some(14)], [10, true, 90, 14]);
  assert.equal(Cheer.set(7), 7);
  assert.deepEqual([Cheer.level(), Cheer.wild(), Cheer.some(90), Cheer.some(14), Cheer.some(6), Cheer.some(1)], [7, false, 60, 10, 4, 1]);
  assert.equal(Cheer.set("junk"), 7);
});
test("choosing keeps the other switches", () => {
  const others = { voice: false, sound: false, moves: false, capitals: true, ambience: false };
  at();
  store.setItem("learn-settings", JSON.stringify(others));
  for (const n of [10, 7]) { Cheer.set(n); assert.deepEqual(JSON.parse(store.getItem("learn-settings")), { ...others, cheer: n }); }
});

/* ---------- learn-core.js: the grown-ups' sheet and the sounds of the earlier games ---------- */
function core() {
  const node = (tag) => ({ tag, children: [], on: {}, checked: false, append(...k) { this.children.push(...k); }, prepend(...k) { this.children.unshift(...k); }, replaceChildren(...k) { this.children = k; }, addEventListener(e, f) { this.on[e] = f; }, setAttribute() {}, classList: any(), showModal() {}, close() {} });
  const all = (n) => [n, ...(n.children || []).flatMap((c) => (typeof c === "object" && c ? all(c) : []))], body = node("body"), fetched = [];
  const b = room(["learn-logic.js", "next/engine/grow.js", "learn-core.js"], { document: { body, hidden: false, createElement: node, getElementById: () => null, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }, navigator: {}, addEventListener() {}, AudioContext: function () { return any({ state: "running", currentTime: 0, sampleRate: 8 }); }, fetch: (u) => (fetched.push(u), new Promise(() => {})), setTimeout() {}, clearTimeout() {}, performance, matchMedia: () => ({ matches: false, addEventListener() {} }), Image: any(), Audio: any(), speechSynthesis: any(), location: { search: "" }, URLSearchParams, LearnBack: { diary: () => null } });
  return { b, body, all, fetched };
}
test("the sheet inside a game keeps how much is celebrated, also when it was chosen after the page opened", () => {
  at();
  const { b, body, all } = core();
  b.Learn.shell({ page: "spell" });
  all(body).find((n) => n.tag === "button" && n.on.click && n.className === "round").on.click();
  const switches = () => all(body).filter((n) => n.tag === "input");
  assert.equal(switches().length, 4);
  for (const n of [10, 7]) {
    Cheer.set(n);
    for (const s of switches()) s.on.change({ target: { checked: false } });
    assert.equal(Cheer.level(), n);
    assert.equal(JSON.parse(store.getItem("learn-settings")).voice, false);
  }
});
test("the earlier games' cheer: the clap at 7, the fireworks too at 10", () => {
  for (const [n, want] of [[7, false], [10, true]]) {
    at(n);
    const { b, fetched } = core();
    b.Learn.sfx("cheer");
    assert.ok(fetched.some((u) => /clap/.test(u)), fetched.join(" "));
    assert.equal(fetched.some((u) => /fireworks/.test(u)), want, `${n}: ${fetched}`);
  }
});

/* ---------- learn-flow.js: the visitor and the stars to the count ---------- */
function flow() {
  const added = [], sounds = [], made = () => ({ classList: any(), append() {}, remove() {}, animate(frames, how) { this.frames = frames; this.how = how; } });
  const b = room(["next/engine/grow.js", "learn-flow.js"], { document: { hidden: false, body: { append: (n) => added.push(n) }, getElementById: (id) => (id === "starCount" ? { getBoundingClientRect: () => ({ left: 300, top: 8 }) } : null), querySelector: () => null }, innerWidth: 390, innerHeight: 664, matchMedia: () => ({ matches: false }), setTimeout: () => 0, clearTimeout() {}, addEventListener() {}, removeEventListener() {}, sessionStorage: box(), location: { search: "" }, URLSearchParams });
  b.Learn = { el: (t, p = {}) => Object.assign(made(), p), picture: () => made(), say() {}, sfx: (s) => sounds.push(s) };
  return { b, added, sounds };
}
test("no visitor at 7; at 10 he comes, with his sound", () => {
  for (const [n, count] of [[7, 0], [10, 1]]) {
    at(n);
    const { b, added, sounds } = flow();
    b.LearnFlow.yay();
    b.LearnFlow.yay(true);
    assert.deepEqual([added.length, sounds.length], [count * 2, count * 2], String(n));
  }
});
test("a set is over: three stars one after the other at 7, six from across the picture at 10", () => {
  for (const [n, xs, delay] of [[7, [140, 179, 218], 240], [10, [78, 125, 172, 218, 265, 312], 90]]) {
    at(n);
    const { b, added } = flow();
    b.LearnFlow.onward({ append() {}, isConnected: true }, "spell", () => {});
    assert.deepEqual(added.map((s) => Math.round(parseFloat(s.frames[0].transform.slice(10)))), xs, String(n));
    assert.deepEqual(added.map((s) => s.how.delay), xs.map((_, i) => i * delay), String(n));
  }
});

/* ---------- learn-stage.js: the world behind Spell, Read and Numbers ---------- */
function stage(solid) {
  const timers = [], heard = {}, swings = [], canvas = any({ width: 390, height: 664, getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 664 }) });
  const b = { console, localStorage: store, matchMedia: () => ({ matches: false, addEventListener() {} }), devicePixelRatio: 2, document: any({ hidden: true, createElement: () => any(), activeElement: null }), addEventListener: (e, f) => (heard[e] ||= []).push(f), setTimeout: (f) => timers.push(f), requestAnimationFrame: () => 1, performance, ResizeObserver: any(), Image: class { decode() { return Promise.resolve(); } }, LearnWords: { by: {} } };
  if (solid) b.Learn3D = { create: () => any({ resize: () => 300, cheer: () => swings.push(1), groundY: () => 500, place: (it) => ({ x: it.x * 390, y: 500, s: 60 }), add: () => {} }) };
  b.window = b;
  vm.createContext(b);
  vm.runInContext(read("next/engine/grow.js"), b);
  const source = read("learn-stage.js").replace("const api = {", "window.peek = () => ({ bits, flash, items });\n    const api = {"); // A test may look inside.
  vm.runInContext(source, b, { filename: "learn-stage.js" });
  const s = b.LearnStage.create(canvas, {});
  const touch = (x, y) => (heard.pointerdown || []).forEach((f) => f({ type: "pointerdown", clientX: x, clientY: y, pointerType: "touch" }));
  const run = () => timers.splice(0).forEach((f) => f());
  const count = (type) => b.peek().bits.filter((p) => p.type === type).length;
  const spots = (type) => [...new Set(b.peek().bits.filter((p) => p.type === type).map((p) => `${Math.round(p.x)},${Math.round(p.y)}`))];
  return { s, b, touch, run, count, spots, swings };
}
test("he did it: at 10 out of the middle of everything, at 7 from where his finger was, two thirds of the paper", () => {
  for (const n of [7, 10]) {
    at(n);
    const g = stage();
    g.touch(100, 400);
    g.s.joy("confetti", 50, 1.7);
    assert.equal(g.count("confetti"), n === 10 ? 50 : 34);
    assert.deepEqual(g.spots("confetti"), [n === 10 ? `${g.s.W / 2},${Math.round(g.s.horizon)}` : "100,400"], String(n));
  }
});
test("fireworks: at 10 anywhere in the sky; at 7 out of the things that stand there, with colour, hop and sound", () => {
  for (const n of [7, 10]) {
    at(n);
    const g = stage(true);
    g.s.add("@a", { kind: "walk", x: 0.25, still: true });
    g.s.add("@b", { kind: "walk", x: 0.75, still: true });
    const things = g.b.peek().items;
    g.s.fireworks(6);
    g.run();
    assert.ok(g.count("confetti") && g.count("spark"), String(n));
    const xs = g.spots("confetti").map((p) => Number(p.split(",")[0])).sort((a, b) => a - b);
    if (n === 7) {
      assert.deepEqual(xs, [...new Set(things.map((i) => Math.round(i.x * 390)))].sort((a, b) => a - b), "only out of the things");
      assert.equal(g.count("spark"), 4 * 12);
      assert.ok(things.every((i) => i.vy > 0), "each hops");
    } else assert.deepEqual([xs.length, g.count("spark")], [6, 6 * 22]);
  }
});
test("the picture swings and flashes white only at 10", () => {
  for (const n of [7, 10]) {
    at(n);
    const g = stage(true);
    g.s.cheer();
    assert.equal(g.swings.length, n === 10 ? 1 : 0, "swing");
    g.s.setBubble("cat", 1);
    g.s.popBubble();
    assert.equal(g.b.peek().flash > 0, n === 10, "flash");
    assert.ok(g.count("confetti") > 20, "the bubble still bursts into colour");
  }
});

/* ---------- the race and the garage ---------- */
function toys() {
  globalThis.THREE ||= require("../vendor/three-r128.min.js");
  new Function("window", read("data/letter-shapes.js"))(globalThis);
  const S = require("../garage-world.js");
  for (const f of fs.readdirSync(root)) if (/^toy-(?!kit)\w+\.js$/.test(f)) require("../" + f);
  return S;
}
test("the race: through the right wall and over the finish with colour; flash, full shake and the whole spray only at 10", () => {
  const S = toys(), L = require("../learn-run.js"), Path = require("../learn-path.js"), T = S.T, met = { met: Path.STEPS.slice(1).flatMap((s) => s.letters) };
  const i = L.ROADS.numbers.findIndex(([k]) => k === "count10"), qs = L.make("numbers", i, { store: met, can: () => true }).slice(0, 1);
  for (const n of [7, 10]) {
    at(n);
    const rows = qs.map((q) => ({ faces: q.faces.map((f) => S.road.faceOf({ ...f, parts: f.text && Path.sounds(f.text) }, () => new T.Group())), board: S.road.board(q.board, { pic: () => new T.Group(), name: L.name, sounds: Path.sounds }).group, last: q.last, cars: 3 }));
    const me = S.drive(S.road.track(rows, "ice"), S.toys.max(), qs.map((q) => ({ right: q.right, cars: 0 })), {}), seen = { flash: 0, ring: 0, sparks: [], firework: 0 };
    for (const k of ["flash", "ring", "sparks", "firework"]) { const was = me.fx[k]; me.fx[k] = function (...a) { if (k === "sparks") seen.sparks.push(a[1]); else seen[k]++; return was.apply(this, a); }; }
    const till = (what) => { for (let f = 0; f < 3000 && !what(); f++) me.step(1 / 30); assert.ok(what()); };
    me.go();
    till(() => me.phase === "ask");
    me.pick(qs[0].right);
    till(() => me.i === 1);
    assert.deepEqual([seen.flash, seen.ring, seen.sparks, me.shake], n === 10 ? [1, 1, [70], 0.45] : [0, 1, [47], 0.25], String(n));
    seen.sparks = [];
    till(() => seen.firework === 6);
    assert.deepEqual(seen.sparks, Array(6).fill(n === 10 ? 60 : 40), "the finish");
  }
});
test("the race's party and the garage's tenth star: two thirds of what flies at 7", () => {
  const S = toys();
  for (const n of [7, 10]) {
    at(n);
    const y = S.yard("canyon", S.toys.max(), {}, () => 0.5), was = y.dust.throw;
    let flew = 0;
    y.dust.throw = (much, make) => ((flew += much), was(much, make));
    y.party(90);
    assert.equal(flew, n === 10 ? 90 : 60, "garage");
  }
  const race = read("run-drive.js");
  assert.match(race, /const party = [^\n]*dust\.throw\(some\(n\)/);
  assert.match(race, /chunks\.throw\(some\(14\)[^\n]*\* near/, "the blocks: fewer, and not past the camera, at 7");
});
test("paper in the new games follows the setting by itself", async () => {
  const { Bits } = await import("../next/engine/bits.js"), { Vector3 } = await import("../next/engine/three.js");
  for (const [n, much] of [[7, 20], [10, 30]]) {
    at(n);
    let flew = 0;
    Bits.prototype.paper.call({ add: () => flew++ }, new Vector3(), 30);
    assert.equal(flew, much);
  }
});

/* ---------- it holds everywhere at once ---------- */
const pages = () => ["", "next/", "next/grownups/"].flatMap((d) => fs.readdirSync(path.join(root, d)).filter((f) => f.endsWith(".html")).map((f) => d + f));
test("a page opened after the change reads it, earlier and new; an open one too", () => {
  at();
  const early = room(["next/engine/grow.js"]);
  assert.equal(early.Cheer.level(), 7);
  Cheer.set(10); // The parent page.
  assert.equal(early.Cheer.level(), 10, "already open");
  assert.equal(room(["next/engine/grow.js"]).Cheer.level(), 10, "opened after");
  assert.match(read("next/engine/keep.js"), /^import "\.\/grow\.js";/m, "the new games");
  assert.match(read("sw.js"), /"\/next\/engine\/grow\.js"/, "without internet");
  for (const f of pages()) {
    const order = [...read(f).matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1].replace(/^\//, "")), first = order.findIndex((s) => /^(learn-stage|learn-core|run-drive|garage-world)\.js$/.test(s));
    if (first >= 0) assert.ok(order.indexOf("next/engine/grow.js") >= 0 && order.indexOf("next/engine/grow.js") < first, `${f} celebrates without the setting`);
  }
});

/* No game goes around the setting. Every line that the site serves and that does one of these must either ask (wild, tame) or stand in KNOWN with the reason.
   A new one: send it through Cheer (bits.paper, stage.joy, stage.fireworks, LearnFlow.yay, Cheer.wild()), or, if it belongs to what he just did, add it here and say why. */
const RISKS = [
  ["from anywhere", /(\.paper\(|\bburst\(|[Ff]ireworks?\().*(Math\.random|\bany\(|\brand\(|stage\.(wide|high)|innerWidth)|(\.paper\(|\.spark\(|\bburst\().*(stage\.(wide|high)|innerWidth)|for \(const \w+ of \[[^\]]*\]\) bits\.paper|atDepth\(p[xy]/],
  ["confetti of its own", /confettiBurst|confettiVel|createElement\([^)]*confetti/],
  ["swing", /view\??\.cheer\(\)/],
  ["shake", /addShake\([\d.]|\bme\.shake = (?!Math\.max\(0|0;)|(?<![.\w])shake = 0?\.\d/],
  ["flash", /\bfx\.flash\(|(?<![.\w])flash = (calm[^;]*)?0?\.\d/],
  ["cheering jolt", /"tada"[^\n]*\.jolt\(/],
  ["visitor", /class: (beside \? )?"yay/],
];
// [file, a piece of the line, why]
const KNOWN = [
  // It belongs to what he did.
  ["learn-stage.js", "flash = calm.matches ? 0.25 : 0.8;", "lightning: the storm he made"],
  ["learn-stage.js", "shake = 0.4;", "thunder of the storm he made"],
  ["learn-stage.js", "const x = rand(0.15, 0.85) * W", "after the line that leaves at 7"],
  ["learn-stage.js", "burst(x, y, \"confetti\", 36, 1.5);", "after the line that leaves at 7"],
  ["learn-flow.js", "class: beside ? \"yay beside\"", "yay() leaves at 7"],
  ["learn-stage.js", "shake = 0.35;", "a heavy thing he made, landing"],
  ["learn-stage.js", "rand(-0.1, 0.1) * p.s", "flame and smoke out of one thing"],
  ["next/games/theatre.js", "await hop(g, MID, { seconds: 0.45", "the trick he chose, landing"],
  ["next/models/workshop.js", "flash", "a blinking lamp on a model, not the picture"],
  ["garage.js", "fx.flash(at);", "the robot he told to change"],
  ["garage-world.js", "me.shake = 0.35;", "his own landing"],
  ["run-drive.js", "me.shake = Math.max(me.shake, 0.25);", "the truck coming down on its wheels"],
  ["run-drive.js", "me.shake = calm ? 0 : 0.4; tell(\"land\")", "his own landing"],
  ["run-drive.js", "me.shake = calm ? 0 : wild()", "asks"],
  ["home-scene.js", "addShake(0.", "the space toy: what he set off himself"],
  ["home-scene.js", "addShake(1.2);", "the space toy: what he set off himself"],
  ["home-scene.js", "function fireworks(", "his own fireworks button"],
  ["home-scene.js", "fireworks(false)", "his own fireworks button"],
  ["home-scene.js", "fireworks(true)", "the party he switched on"],
  // The function they call asks; the test below holds it to that.
  ["next/games/bridge.js", "burst(stage.wide * (0.15", "burst() asks: at 7 the lights run along the bridge he built"],
  ["solar.js", "confettiBurst", "it returns at once at 7"],
  ["story-robot.html", "confetti", "two thirds of the paper at 7"],
];
test("nothing that is served goes around the setting", () => {
  assert.match(read("next/games/bridge.js"), /function burst\(px, py, i\) \{[^}]*?at = Cheer\.wild\(\) \? atDepth/);
  assert.match(read("solar.js"), /function confettiBurst\(\) \{[^}]*?!window\.Cheer\.wild\(\)\) return;/);
  assert.match(read("story-robot.html"), /n=window\.Cheer \? window\.Cheer\.some\(confettiVel\.length\)/);
  const scripts = ["", "next/", "next/engine/", "next/games/", "next/home/", "next/places/", "next/robots/", "next/models/", "next/things/", "next/grownups/"].flatMap((d) => fs.readdirSync(path.join(root, d)).filter((f) => f.endsWith(".js") && !/^three\b|^words-scene\.js$/.test(f)).map((f) => d + f)), bad = [];
  for (const f of [...scripts, ...pages()]) read(f).split("\n").forEach((line, i) => {
    for (const [what, rule] of RISKS) if (rule.test(line) && !/\b(wild|tame)\b/.test(line) && !KNOWN.some(([file, piece]) => file === f && line.includes(piece))) bad.push(`${f}:${i + 1} ${what}: ${line.trim().slice(0, 110)}`);
  });
  assert.deepEqual(bad, []);
});
