/* He moves exactly what he touches, on the earlier pages: toys, letters, name tags and the counting table. Run: node --test tests/learn-touch.cjs */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const root = path.join(__dirname, ".."), read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const between = (f, a, b) => { const s = read(f), i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, `${f}: ${a}`); return s.slice(i, j); };
// Anything at all: every property, every call.
const any = (more = {}) => { const f = function () {}, p = new Proxy(f, { get: (_, k) => (k in more ? more[k] : k === Symbol.toPrimitive ? () => 0 : k === "then" ? undefined : (more[k] = any())), set: (_, k, v) => ((more[k] = v), true), apply: () => any(), construct: () => any() }); return p; };
const wob = (n) => Math.sin(n * 2.1) * 2;

function stage(options = {}) {
  const on = {}, canvas = any({ width: 390, height: 664, clientWidth: 390, clientHeight: 664, addEventListener: (e, f) => (on[e] = f), getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 664 }) });
  const b = { console, localStorage: { getItem: () => null, setItem() {} }, matchMedia: () => ({ matches: false, addEventListener() {} }), devicePixelRatio: 2, document: any({ hidden: true, createElement: () => any(), activeElement: null }), addEventListener() {}, setTimeout() {}, requestAnimationFrame: () => 1, performance, ResizeObserver: any(), Image: class { decode() { return Promise.resolve(); } }, LearnWords: { by: {} } };
  b.window = b;
  vm.createContext(b);
  vm.runInContext(read("next/engine/grow.js"), b);
  vm.runInContext(read("learn-stage.js"), b, { filename: "learn-stage.js" });
  const tapped = [], s = b.LearnStage.create(canvas, { ontap: (it) => tapped.push(it.w), ...options });
  const toy = (w, x, y, wide = 80, high = 100) => Object.assign(s.add(w, { still: true }), { box: { x: x - wide / 2, y: y - high / 2, w: wide, h: high } });
  const finger = (type, x, y, id = 1, more = {}) => on[type]({ type, clientX: x, clientY: y, pointerId: id, isPrimary: id === 1, pointerType: "touch", width: 30, height: 30, timeStamp: more.t || 0, ...more });
  return { s, toy, finger, tapped };
}

test("toys: the one under his finger wins, its margin is 10 points, and it never takes its neighbour's", () => {
  const g = stage(), a = g.toy("@a", 100, 400), c = g.toy("@c", 188, 400); // 8 points between them.
  assert.equal(g.s.hit(139, 400), a);
  assert.equal(g.s.hit(149, 400), c);
  assert.equal(g.s.hit(143, 400), a, "between them: the nearer edge");
  assert.equal(g.s.hit(145, 400), c);
  assert.equal(g.s.hit(100, 459), a);
  assert.equal(g.s.hit(100, 462), null, "12 points below is nothing");
});
test("toys: picked up where he holds it, one to one, also slowly and wobbling; it stays where he lets go; a palm and a second finger do nothing", () => {
  for (const [step, steps] of [[40, 4], [3, 40], [12, 1]]) { // Quick, slow and short.
    const g = stage(), a = g.toy("@a", 100, 400), before = { x: a.x, z: a.z };
    g.finger("pointerdown", 130, 370);
    for (let k = 1; k <= steps; k++) g.finger("pointermove", 130 + k * step + wob(k), 370 + wob(k + 1), 1, { t: k * 16 });
    g.finger("pointerdown", 300, 100, 2);
    g.finger("pointermove", 20, 20, 2);
    g.finger("pointerup", 20, 20, 2);
    const end = 130 + steps * step + wob(steps);
    assert.ok(Math.abs(a.x * g.s.W - (end - 30)) < 0.01, `30 points right of the middle it was held, and still is: ${a.x * g.s.W} ${end}`);
    g.finger("pointerup", end, 370, 1, { t: steps * 16 + 400 });
    assert.deepEqual([a.vx, a.vy], [0, 0], "nothing is thrown");
    assert.notEqual(a.x, before.x);
  }
  const g = stage(), a = g.toy("@a", 100, 400);
  g.finger("pointerdown", 100, 400, 1, { width: 160 });
  g.finger("pointermove", 200, 400);
  assert.equal(a.x, 0.5);
  g.finger("pointerdown", 5, 600); // A thumb rests on empty ground,
  g.finger("pointerdown", 100, 400, 2); // and the other finger still takes the toy.
  g.finger("pointerup", 100, 400, 2);
  assert.deepEqual(g.tapped, ["@a"]);
});

test("a thumb that rests, on a toy or on what the game answers itself, never keeps his other finger from anything", () => {
  let g = stage(); // On a toy.
  g.toy("@a", 100, 400);
  g.toy("@c", 250, 400);
  g.finger("pointerdown", 100, 400, 1);
  g.finger("pointerdown", 250, 400, 2, { t: 100 }); // Right beside it in time: a second finger does nothing.
  g.finger("pointerup", 250, 400, 2, { t: 150 });
  assert.deepEqual(g.tapped, []);
  g.finger("pointerdown", 250, 400, 3, { t: 900 });
  g.finger("pointerup", 250, 400, 3, { t: 950 });
  assert.deepEqual(g.tapped, ["@c"]);

  const took = []; // In Numbers the game answers as the finger comes down.
  g = stage({ ondown: (p) => (took.push(p.x), true) });
  g.finger("pointerdown", 30, 600, 1);
  g.finger("pointerdown", 100, 400, 2, { t: 100 });
  g.finger("pointerdown", 200, 400, 3, { t: 500 });
  assert.deepEqual(took, [30, 200]);
  g.finger("pointerup", 30, 600, 1, { t: 600 });
  g.finger("pointerdown", 60, 400, 1, { t: 700 }); // A finger that moves stays the one that counts.
  g.finger("pointermove", 90, 400, 1, { t: 800 });
  g.finger("pointerdown", 250, 400, 2, { t: 2000 });
  assert.deepEqual(took, [30, 200, 60]);
});

// ---------- the letters of the older word games (words.js) ----------
function letters() {
  const on = {}, chosen = [], said = [], ghosts = [];
  const rect = { left: 40, top: 500, width: 80, height: 80, right: 120, bottom: 580 }, slot = { classList: any(), getBoundingClientRect: () => ({ left: 150, right: 230, top: 300, bottom: 380 }) };
  const ghost = () => ({ style: {}, classList: any(), removeAttribute() {}, setAttribute() {}, remove() {}, getBoundingClientRect: () => rect });
  const button = { dataset: { value: "a" }, classList: any(), getBoundingClientRect: () => rect, closest: () => button, setPointerCapture() {}, hasPointerCapture: () => false, cloneNode: () => ghost() };
  const state = { mode: "spell", complete: false, drag: null, round: 1 };
  const $ = (id) => (id === "choices" ? { addEventListener: (e, f) => (on[e] = f) } : { querySelector: () => slot, querySelectorAll: () => [] });
  vm.runInNewContext(between("words.js", "// Taps and drags share choose()", "// Tracing keeps completed strokes"), { $, state, document: { body: { append: (g) => ghosts.push(g) } }, stopAudio() {}, choose: (v) => chosen.push(v), feedback: (t) => said.push(t), Math });
  const finger = (type, x, y, id = 1, more = {}) => on[type]({ type, clientX: x, clientY: y, pointerId: id, isPrimary: id === 1, button: 0, pointerType: "touch", width: 30, height: 30, target: button, preventDefault() {}, ...more });
  return { finger, chosen, said, ghosts, state };
}
test("letters: held where he took it, follows one to one, a second finger changes nothing", () => {
  for (const [steps, wobble] of [[1, 0], [40, 2]]) {
    const g = letters();
    g.finger("pointerdown", 50, 510); // Near its corner: 30 points from its middle each way.
    for (let k = 1; k <= steps; k++) g.finger("pointermove", 50 + (110 * k) / steps + wob(k) * wobble, 510 - (200 * k) / steps);
    g.finger("pointerdown", 300, 300, 2);
    g.finger("pointermove", 10, 10, 2);
    g.finger("pointerup", 10, 10, 2);
    const x = 160 + wob(steps) * wobble;
    assert.deepEqual([g.ghosts[0].style.left, g.ghosts[0].style.top], [`${x + 30}px`, "340px"]);
    g.finger("pointerup", x, 310);
    assert.deepEqual(g.chosen, ["a"]);
  }
  const g = letters();
  g.finger("pointerdown", 80, 540);
  g.finger("pointermove", 85, 543);
  g.finger("pointerup", 85, 543);
  assert.equal(g.ghosts.length, 0, "a wobbling tap stays a tap");
  g.finger("pointerdown", 80, 540, 1, { width: 150 });
  assert.equal(g.state.drag, null, "a palm");
});

// ---------- the name tags of Read (read.js) ----------
test("a name tag follows one to one from where he holds it, and goes to the toy under it", () => {
  const on = {}, given = [], ghosts = [], hits = [];
  const node = { classList: any(), style: {}, addEventListener: (e, f) => (on[e] = f), removeEventListener() {}, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 40, top: 560, width: 100, height: 84 }) };
  const b = { el: (tag, p) => (tag === "button" ? node : Object.assign({ style: {}, remove() {} }, p)), document: { body: { append: (g) => ghosts.push(g) } }, stage: { hit: (x, y) => (hits.push([x, y]), y < 400 ? "dog" : null) }, owner: (it) => given.push(it), job: {}, sfx() {}, pickTag() {}, clearTimeout() {}, timer: 0, ask() {}, performance, Math };
  vm.runInNewContext(between("read.js", "  function tag(word) {", "  function owner(it) {") + "\ntag('dog');", b);
  const at = (x, y, more = {}) => ({ type: "pointerup", clientX: x, clientY: y, pointerId: 1, isPrimary: true, pointerType: "touch", width: 30, height: 30, ...more });
  on.pointerdown(at(60, 570));
  for (let k = 1; k <= 30; k++) on.pointermove(at(60 + k * 3 + wob(k), 570 - k * 8));
  assert.match(ghosts[0].style.transform, new RegExp(`translate\\(${90 + wob(30)}px,-240px\\)`));
  on.pointerup(at(150, 330));
  assert.deepEqual([given, hits], [["dog"], [[150, 330]]]);
});

// ---------- the counting table (math-scene.js) ----------
test("math: a finger on a block moves no room; a tap on it or within 10 points takes it; only the background turns the room", () => {
  const on = {}, tapped = [], roundGroup = {}, apple = { userData: { id: "apple:1" }, parent: roundGroup };
  let orbit = 0, at = null;
  const canvas = { style: {}, addEventListener: (e, f) => (on[e] = f), setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 400 }) };
  const b = { canvas, roundGroup, buddy: { children: [] }, round: { blocks: true }, callbacks: { onTap: (id) => tapped.push(id) }, kick() {}, wave() {}, camera: {}, lost: false, press: null, Math,
    pointer: { set: (x, y) => (at = [(x + 1) * 200, (1 - y) * 200]) },
    ray: { setFromCamera() {}, intersectObjects: (list) => (list !== b.buddy.children && Math.abs(at[0] - 100) <= 30 && Math.abs(at[1] - 100) <= 30 ? [{ object: apple }] : []) },
    get orbit() { return orbit; }, set orbit(v) { orbit = v; } };
  roundGroup.children = [apple];
  vm.runInNewContext(between("math-scene.js", "    // The thing under his finger", '    canvas.addEventListener("webglcontextlost"'), b);
  const finger = (type, x, y, id = 1, more = {}) => on[type]({ type, clientX: x, clientY: y, pointerId: id, button: 0, pointerType: "touch", width: 30, height: 30, ...more });
  finger("pointerdown", 100, 100);
  for (let k = 1; k <= 20; k++) finger("pointermove", 100 + k * 4, 100);
  finger("pointerup", 180, 100);
  assert.deepEqual([orbit, tapped], [0, []]);
  finger("pointerdown", 137, 100); // 7 points beside it, wobbling.
  finger("pointerdown", 300, 300, 2);
  finger("pointerup", 300, 300, 2);
  finger("pointerup", 140, 104);
  assert.deepEqual(tapped, ["apple:1"]);
  finger("pointerdown", 150, 300);
  finger("pointermove", 200, 300);
  finger("pointerup", 200, 300);
  assert.ok(orbit > 0.1);
  // A thumb that only rests does not keep the other finger from a block, and its own lifting takes nothing.
  finger("pointerdown", 300, 300, 1, { timeStamp: 1000 });
  finger("pointerdown", 100, 100, 2, { timeStamp: 1600 });
  finger("pointercancel", 300, 300, 1);
  finger("pointerup", 100, 100, 2);
  assert.deepEqual(tapped, ["apple:1", "apple:1"]);
});

// ---------- letter tracing (words.js) ----------
test("tracing: a thumb that rests does not keep the drawing finger out, a moving finger keeps its letter", () => {
  const on = {}, began = [];
  const traceCanvas = { addEventListener: (e, f) => (on[e] ||= []).push(f), setPointerCapture() {} };
  const state = { mode: "trace", pointer: null };
  const b = { traceCanvas, state, byWords: true, kidDown: (e) => (began.push(e.pointerId), (state.pointer = e.pointerId)), kidMove() {}, kidUp() {}, cancelPointer: () => (state.pointer = null), cancelDemo() {}, stopAudio() {}, Math };
  vm.runInNewContext(between("words.js", "  let held = null; // Where and when", "  function acceptStroke"), b);
  const finger = (type, id, x, timeStamp) => on[type].forEach((f) => f({ pointerId: id, clientX: x, clientY: 100, timeStamp, button: 0, pointerType: "touch", width: 30, height: 30, preventDefault() {} }));
  finger("pointerdown", 1, 10, 0);
  finger("pointerdown", 2, 200, 100);
  finger("pointerdown", 2, 200, 600);
  assert.deepEqual(began, [1, 2]);
  finger("pointermove", 2, 240, 700);
  finger("pointerdown", 3, 10, 3000);
  assert.deepEqual(began, [1, 2]);
});

test("letter tiles: a resting thumb yields to the next finger, a moving letter keeps it", () => {
  const events = {}, chosen = [], state = { mode: "spell", round: 1 };
  const host = { addEventListener: (type, f) => events[type] = f, querySelectorAll: () => [] };
  const tile = (value) => ({ dataset: { value }, classList: { remove() {} }, getBoundingClientRect: () => ({ left: 10, top: 20, width: 40, height: 40 }) });
  const a = tile("a"), b = tile("b");
  vm.runInNewContext(between("words.js", "  function cancelDrag()", "  // Tracing keeps"), {
    state, $: () => host, choose: (letter) => chosen.push(letter),
  });
  const fire = (type, pointerId, target, timeStamp, width = 24) => events[type]({ target: { closest: () => target }, pointerId, pointerType: "touch", timeStamp, clientX: 20, clientY: 40, width, height: width, button: 0 });
  fire("pointerdown", 1, a, 0);
  fire("pointerdown", 2, b, 800);
  assert.equal(state.drag.button, b);
  fire("pointerup", 1, a, 1100);
  fire("pointerup", 2, b, 1200);
  assert.deepEqual(chosen, ["b"]);
  fire("pointerdown", 3, a, 1500);
  fire("pointerup", 3, a, 2900);
  fire("pointerdown", 4, a, 3000, 130);
  assert.equal(state.drag, null);
  assert.deepEqual(chosen, ["b"]);
  fire("pointerdown", 5, a, 3500);
  state.drag.ghost = {};
  fire("pointerdown", 6, b, 4200);
  assert.equal(state.drag.button, a);
});
