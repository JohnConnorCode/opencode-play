/* His fingers on the older pages (hand.js), without a browser: a thumb or a palm that only lies there does nothing and blocks nothing, two fingers zoom only when both move,
   a thumb that lifts is no tap, a finger on the robot of the story turns the robot alone, and the hand shows one thing once. Run: node --test tests/older-fingers.cjs */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), open = require("./fake-page.cjs"), root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

// hand.js in an empty page, with a clock that moves only when told to.
function page() {
  const on = {}, doc = {}, timers = new Map(); let n = 0, now = 0;
  const hear = (to) => (t, f) => (to[t] ||= []).push(f);
  const node = () => ({ style: {}, firstChild: { style: {} }, getBoundingClientRect() { return {}; }, setAttribute() {}, remove() { this.gone = true; } });
  const box = { setTimeout: (f, ms) => { timers.set(++n, [now + ms, f]); return n; }, clearTimeout: (id) => timers.delete(id), performance: { now: () => now }, requestAnimationFrame() {}, innerWidth: 390, innerHeight: 844,
    addEventListener: hear(on), document: { hidden: false, addEventListener: hear(doc), createElement: node, body: { append() {} } }, Event: class { constructor(type) { this.type = type; } preventDefault() {} stopImmediatePropagation() {} } };
  box.window = box;
  vm.runInNewContext(read("hand.js"), box);
  return { box, on, doc, fire: (t, e) => (on[t] || []).forEach((f) => f(e)), pass(ms) { now += ms; for (const [id, [at, f]] of [...timers]) if (at <= now && timers.delete(id)) f(); } };
}

test("a resting thumb blocks nothing: the finger that moves turns, and its short touch is a tap", () => {
  const f = page().box.Fingers();
  f.down(1, 20, 600, 0);
  f.down(2, 200, 300, 500);
  let way = 0;
  for (let i = 1; i <= 10; i++) { f.move(1, 20 + (i % 2), 600); const m = f.move(2, 200 + i * 10, 300); if (m) { assert.ok(!m.pinch, "one finger only rests: no zoom"); way += m.dx; } }
  assert.equal(way, 100);
  assert.deepEqual([...f.ids()], [2]);
  f.up(2, 900);
  f.down(3, 100, 200, 1000);
  assert.equal(f.up(3, 1150).tap, true, "a tap beside the thumb");
  assert.equal(f.up(1, 4000).tap, false, "the thumb lifts: no tap");
  assert.equal(f.down(4, 0, 0, 0, 150), false, "a palm");
});
test("two fingers zoom only when both have gone more than 12 points", () => {
  const f = page().box.Fingers();
  f.down(1, 100, 300); f.down(2, 200, 300);
  assert.ok(!f.move(1, 90, 300)?.pinch && !f.move(2, 212, 300)?.pinch, "12 points is not yet");
  f.move(1, 80, 300);
  assert.equal(f.move(2, 220, 300).pinch, true);
  const m = f.move(2, 290, 300);
  assert.ok(Math.abs(m.zoom - 1.5) < 1e-9 && m.dx === 35, `${m.zoom} ${m.dx}`);
  assert.equal(f.up(2, 0).tap, false);
});
test("three.js' own controls are given only the finger that counts, with a fresh start when it takes over, and a thumb that lifts ends nothing", () => {
  const p = page(), el = { contains: () => true, dispatchEvent: (e) => got.push(["touchstart", e.touches.map((t) => t.identifier)]) }, got = [];
  p.box.Fingers.calm(el);
  const t = (id, x, y) => ({ identifier: id, clientX: x, clientY: y }), fire = (type, touches, changed) => {
    const e = { type, target: el, touches, changedTouches: changed, timeStamp: 0, stopped: false, preventDefault() {}, stopImmediatePropagation() { this.stopped = true; } };
    p.doc[type].forEach((f) => f(e)); if (!e.stopped) got.push([type, (type === "touchend" ? [] : e.touches).map((x) => x.identifier)]); };
  fire("touchstart", [t(1, 20, 600)], [t(1, 20, 600)]);
  fire("touchstart", [t(1, 20, 600), t(2, 200, 300)], [t(2, 200, 300)]);
  fire("touchmove", [t(1, 20, 600), t(2, 240, 300)], [t(2, 240, 300)]);
  assert.deepEqual(JSON.parse(JSON.stringify(got.slice(1))), [["touchstart", [1]], ["touchstart", [2]], ["touchmove", [2]]]);
  got.length = 0;
  fire("touchend", [t(2, 240, 300)], [t(1, 20, 600)]);
  assert.equal(got.length, 0);
});

// The pointer code of a page, cut out of it and run by itself.
function handlers(file, from, to, more) {
  const code = read(file), a = code.indexOf(from), b = code.indexOf(to, a), on = {}, p = page();
  assert.ok(a > 0 && b > a, `${file}: the touch code is where it was`);
  const hear = (t, f) => (on[t] ||= []).push(f), el = { addEventListener: hear, contains: () => true, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }) };
  const box = { ...p.box, container: el, canvas: el, Math, Map, Date };
  box.window = Object.assign({ Fingers: p.box.Fingers, addEventListener: hear, SpaceSpeech: { stop() {} } }, {});
  Object.assign(box, more(el));
  vm.runInNewContext(code.slice(a, b), box);
  let ms = 0;
  return { box, fire: (t, id, x, y, at = (ms += 30)) => (on[t] || []).forEach((f) => f({ type: t, pointerId: id, clientX: x, clientY: y, timeStamp: at, isPrimary: id === 1, button: 0, buttons: 1, pointerType: "touch", width: 20, height: 20, target: { closest: () => null } })) };
}
// A thumb lies there; a finger taps; a finger drags; the thumb lifts after three seconds.
const play = (h) => { h.fire("pointerdown", 1, 20, 800, 0); h.fire("pointerdown", 2, 200, 300, 500); h.fire("pointerup", 2, 200, 300, 600); h.fire("pointerdown", 3, 200, 300, 700); for (let i = 1; i <= 8; i++) { h.fire("pointermove", 1, 20 + (i % 2), 800); h.fire("pointermove", 3, 200 + i * 10, 300); } h.fire("pointerup", 3, 280, 300); h.fire("pointerup", 1, 20, 800, 3000); };
test("Planets: a thumb on the glass blocks neither the tap nor the turn, and nothing zooms", () => {
  const taps = [], zoom = [], h = handlers("solar.js", '  container.addEventListener("pointerdown", function (e) {\n    introSweep', '  container.addEventListener(\n    "wheel"', () => ({
    fingers: null, pointerTargets: new Map(), tour: {}, count: {}, song: {}, stopActivities() {}, velYaw: 0, velPitch: 0, lastInteract: 0, introSweep: 0, dragging: false, panning: false, tYaw: 0, tPitch: 0.5, tRadius: 30, focusName: null, mouseX: 0, mouseY: 0, mouseType: "",
    clampZoom: (v) => (zoom.push(v), v), panBy() {}, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), handleClick: (x) => taps.push(x) }));
  h.box.fingers = h.box.window.Fingers();
  play(h);
  assert.deepEqual(taps, [200]);
  assert.deepEqual(zoom, []);
  assert.ok(Math.abs(h.box.tYaw + 80 * 0.0085) < 1e-9, `${h.box.tYaw}`);
});
test("Earth: the same", () => {
  const taps = [], zoom = [], h = handlers("earth.js", "  var fingers = window.Fingers()", '  container.addEventListener("pointerleave"', () => ({ handleTap: (x) => taps.push(x), dollyGlobe: (k) => zoom.push(k), zoomVelocity: 0, userDragging: false }));
  play(h);
  assert.deepEqual([taps, zoom], [[200], []]);
});
test("Body: a thumb on the glass does not block the tap", () => {
  let tried = 0;
  const code = read("body.js"), a = code.indexOf("      const fingers = window.Fingers()"), b = code.indexOf("        world.updateMatrixWorld(true);", a);
  assert.ok(a > 0 && b > a, "body.js: the touch code is where it was");
  const on = {}, el = { addEventListener: (t, f) => (on[t] = f), contains: () => true, getBoundingClientRect: () => (tried++, {}) }, p = page();
  vm.runInNewContext(code.slice(a, b) + "});", { window: p.box, canvas: el, THREE: { Raycaster: class {} }, loaded: true, lost: false, Math });
  play({ fire: (t, id, x, y, at = 800) => on[t]?.({ pointerId: id, clientX: x, clientY: y, timeStamp: at, isPrimary: id === 1, button: 0, pointerType: "touch", width: 20, height: 20 }) });
  assert.equal(tried, 1);
});

test("the hand of Body, Earth and Planets: once, after five quiet seconds, gone at his touch", () => {
  const p = page(), H = p.box.Hand, there = { isConnected: true, getBoundingClientRect: () => ({ left: 10, top: 10, width: 40, height: 40 }) };
  let right = null;
  H.once(() => right);
  p.pass(5000); p.pass(0);
  assert.equal(H.node, null, "nothing right to show yet");
  right = there;
  p.pass(4900); assert.equal(H.node, null);
  p.pass(100); p.pass(0); assert.ok(H.node);
  p.fire("pointerdown", { pointerId: 1, timeStamp: 0 });
  assert.equal(H.node, null);
  p.pass(20000); p.pass(0); assert.equal(H.node, null, "once");
});
test("near the lower edge the hand comes from above, so that he sees all of it; anywhere else from below", () => {
  for (const [y, how] of [[800, "180deg"], [400, ""]]) {
    const p = page(); let made; const make = p.box.document.createElement; p.box.document.createElement = () => (made = make());
    p.box.Hand.on(() => [200, y]); p.pass(0);
    assert.equal(made.firstChild.style.rotate, how, y + " of 844");
  }
});
test("each of these pages loads hand.js before what uses it, and asks for the hand", () => {
  for (const [html, js] of [["body", "body.js"], ["solar", "solar.js"], ["earth", "earth.js"], ["earth-live-deep", "earth.js"]]) {
    const text = read(html + ".html"), a = text.indexOf('src="hand.js"');
    assert.ok(a > 0 && a < text.indexOf(`src="${js}"`), html);
    assert.match(read(js), /Hand\??\.once\(/);
  }
});

const THREE_FILE = "vendor/three-r128.min.js";
test("Stories: a finger on the robot turns only the robot, the background turns the scene, and before his first touch the hand shows where", async () => {
  const frames = [];
  let canvas, camera;
  const p = open("story-robot", { w: 390, h: 844, stubs: {
    [THREE_FILE]: (box) => {
      vm.runInContext(read(THREE_FILE), box);
      const make = box.document.createElement;
      box.document.createElement = (t) => { const n = make(t); if (t === "canvas") n.getContext = () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }); return n; };
      box.THREE.WebGLRenderer = class { constructor() { canvas = this.domElement = box.document.createElement("canvas"); canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 390, height: 560 }); this.shadowMap = {}; } setPixelRatio() {} setSize() {} render(scene, c) { frames.push(scene); camera = c; } };
    },
    "adventures.js": () => {},
    "learn-path.js": (box) => { box.points = []; box.LearnPath = { hush() {}, away() {}, tell: async () => "failed", invite() {}, point: (l) => box.points.push(l[0].id) }; },
  } });
  p.$("viewport").clientWidth = 390; p.$("viewport").clientHeight = 560;
  p.$("viewport").insertBefore = (n) => p.$("viewport").append(n);
  vm.runInContext(read("story-robot.html").match(/<script>([\s\S]*?)<\/script>/)[1], p.box);
  await p.wait(4);
  assert.deepEqual([...p.box.points], []);
  await p.wait(2);
  assert.deepEqual([...p.box.points], ["viewport"]);
  await p.wait(3);
  const scene = frames.at(-1), T = p.box.THREE, pip = scene.children.find((o) => o.type === "Group" && o.children.some((c) => c.geometry?.type === "BoxGeometry" && c.position.y === 0.75));
  const eye = () => camera.position.clone(), at = new T.Vector3(0, 0.75, 0).add(pip.position).project(camera), x = ((at.x + 1) / 2) * 390, y = ((1 - at.y) / 2) * 560;
  let ms = 0;
  const fire = (t, id, x, y) => { const e = { pointerId: id, clientX: x, clientY: y, timeStamp: (ms += 30), isPrimary: id === 1, pointerType: "touch", width: 20, height: 20, target: canvas }; if (t !== "pointermove") canvas.fire(t, e); (p.listeners[t] || []).forEach((f) => f(e)); };
  const drag = async (id, x, y) => { fire("pointerdown", id, x, y); for (let i = 1; i <= 10; i++) { fire("pointermove", id, x + i * 8, y); await p.wait(0.05); } fire("pointerup", id, x + 80, y); await p.wait(2); };
  p.$("rotateBtn").click(); // The scene turns by itself; still, for this.
  await p.wait(2);
  let was = eye(), turn = pip.rotation.y;
  await drag(1, x, y);
  assert.ok(pip.rotation.y - turn > 0.8 && eye().distanceTo(was) < 0.05, `robot ${pip.rotation.y - turn}, scene ${eye().distanceTo(was)}`);
  was = eye(); turn = pip.rotation.y;
  await drag(1, 30, 60);
  assert.ok(pip.rotation.y === turn && eye().distanceTo(was) > 1, "the background turns the scene");
  // A thumb rests on the picture: the other finger still turns the robot.
  fire("pointerdown", 1, 20, 540); turn = pip.rotation.y; was = eye();
  const at2 = new T.Vector3(0, 0.75, 0).add(pip.position).project(camera);
  await drag(2, ((at2.x + 1) / 2) * 390, ((1 - at2.y) / 2) * 560);
  assert.ok(pip.rotation.y - turn > 0.8 && eye().distanceTo(was) < 0.05, "with a thumb on the glass");
});

test("a child alone turns the Earth by following its recorded instruction and moving hand", () => {
  const p = page(), { box } = p, source = read("learn-path.js"), earth = read("earth.js");
  const gestures = [], heard = [], fingers = box.Fingers();
  box.document.querySelector = () => null;
  box.document.querySelectorAll = () => [];
  box.document.body.classList = { contains: () => false };
  box.removeEventListener = (name, f) => { p.on[name] = p.on[name].filter((x) => x !== f); };
  vm.runInNewContext(source, box);
  vm.runInNewContext(read("data/learn-voice-manifest.js"), box);
  const invite = box.LearnPath.invite;
  box.LearnPath.invite = (here, targets, say, ...options) => invite(here, () => {
    const points = targets(); gestures.push(points); return [];
  }, say, ...options);
  box.LearnPath.tell = (words) => heard.push(words.join(" "));
  const container = { addEventListener: (_, f) => container.move = f, removeEventListener() {} };
  Object.assign(box, { fingers, container, camGoal: null, tour: {}, infocard: box.document.body });
  vm.runInNewContext(earth.slice(earth.indexOf("  function showSpin()"), earth.lastIndexOf("})();")) + "showSpin();", box);
  p.pass(600); p.pass(8000);
  assert.deepEqual(heard, ["turn the earth", "turn the earth"]);
  for (const word of heard[0].split(" ")) assert.ok(fs.existsSync(pathname(word)), word);
  function pathname(w) { return path.join(root, "audio/learn/voice", box.LearnVoice.clips[w] + ".mp3"); }
  const [a, b] = gestures[0];
  assert.ok(a.x > 0 && a.x < b.x && b.x < box.innerWidth && a.y === box.innerHeight / 2);
  fingers.down(1, a.x, a.y); assert.ok(fingers.move(1, b.x, b.y).dx > 30);
  container.move(); fingers.up(1); p.pass(8000);
  assert.equal(heard.length, 2);
});
