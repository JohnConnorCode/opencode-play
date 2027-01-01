/* Spell with Pip: the truck goes with a finger that lies anywhere; a letter is moved by the letter. Run: node --test tests/lesson-drag.cjs */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
require("../next/engine/pull.js");
const src = fs.readFileSync(path.join(__dirname, "..", "lesson.js"), "utf8");
const code = src.slice(src.indexOf("  // ---------- his finger ----------"), src.indexOf('  $("hear").onclick'));
const DT = 1 / 30, wob = (k) => Math.sin(k * 2.1) * 3;

// The rail on a pretend screen: 100 points are one unit, the letters stand at y = 400, the middle of the rail at x = 200.
function page() {
  const on = {}, sounded = [];
  const letter = (x) => ({ x, to: x, y: 0, wide: 0.6 });
  const b = { Pull: globalThis.Pull, Math, clamp: (x, a, z) => Math.min(z, Math.max(a, x)), DRIVE: true, BASE: 0.8, DESK: 2.35, NEAR: 0.2, drag: null, idle: 0,
    onScreen: (x, y) => ({ x: 200 + x * 100, y: 400 - (y - 1.2) * 100 }), toWorld: (x) => (x - 200) / 100,
    now: { phase: "help", met: false, joined: [false, false], letters: [letter(-0.3), letter(0.8), letter(1.6)] },
    rig: { to: -1.7, START: -1.7, NOSE: 0.53, putt: 0 }, pup: {}, open: () => ["try", "help"].includes(b.now.phase),
    $: () => ({ addEventListener: (e, f) => (on[e] = f), setPointerCapture() {} }), addEventListener: (e, f) => (on[e] = f),
    knock() {}, away() {}, touch: (i) => sounded.push(i), say() {}, greet() {}, again() {},
    block: (i) => { let a = i, z = i; while (a > 0 && b.now.joined[a - 1]) a--; while (z < b.now.joined.length && b.now.joined[z]) z++; return [a, z]; },
    pair: () => 0.615, front: () => b.now.letters[0].to - 0.3 - 0.53,
    link: (i) => { b.now.joined[i] = true; const l = b.now.letters; l[i + 1].to = l[i].to + 0.615; if (b.now.joined.every(Boolean)) b.now.phase = "ask"; } };
  vm.createContext(b);
  vm.runInContext(code.replace("const finger =", "var finger ="), b);
  const send = (type, x, y, id = 1, more = {}) => on[type]({ type, clientX: x, clientY: y, pointerId: id, pointerType: "touch", width: 30, height: 30, ...more });
  const wait = (s) => { for (let k = 0; k < s / DT; k++) { b.steer(DT); b.now.letters.forEach((l) => (l.x = l.to)); } };
  const pull = (from, way, steps = 20, id = 1) => {
    send("pointerdown", from[0], from[1], id);
    for (let k = 1; k <= steps; k++) { send("pointermove", from[0] + (way * k) / steps + wob(k), from[1] + wob(k + 1), id); wait(DT); }
  };
  return { b, send, wait, pull, sounded };
}

test("the whole ride by drags only: quick, slow, short and wobbling, the finger far from the truck", () => {
  for (const [way, steps] of [[160, 4], [160, 60], [30, 6]]) {
    const g = page();
    for (let n = 0; n < 40 && g.b.now.phase === "help"; n++) { g.pull([60, 600], way, steps); g.send("pointerup", 60 + way, 600); g.wait(0.3); }
    assert.deepEqual([...g.b.now.joined], [true, true], `${way} points in ${steps} steps`);
    assert.ok(g.sounded.includes(0));
  }
});
test("lifting makes no jump; a second finger and a palm do nothing; a tap drives nothing", () => {
  const g = page();
  g.send("pointerdown", 100, 100, 9, { width: 160 });
  g.send("pointermove", 300, 100, 9);
  g.wait(0.5);
  assert.equal(g.b.rig.to, -1.7);
  g.pull([60, 600], 40);
  g.send("pointerdown", 100, 100, 2);
  g.send("pointermove", 350, 100, 2);
  g.wait(0.6);
  const at = g.b.rig.to;
  assert.ok(at > -1.4 && at < -1.1, `${at}`);
  g.send("pointerup", 100, 600);
  g.wait(1);
  assert.ok(Math.abs(g.b.rig.to - at) < 0.02);
  g.send("pointerdown", 300, 700, 3);
  g.send("pointerup", 303, 702, 3);
  g.wait(0.5);
  assert.ok(Math.abs(g.b.rig.to - at) < 0.02);
});
test("a letter is taken by the letter, 10 points around it, and no farther; then the truck stays", () => {
  const g = page(), l = g.b.now.letters;
  assert.equal(g.b.under(170, 400), 0);
  assert.equal(g.b.under(170 + 30 + 9, 400), 0);
  assert.equal(g.b.under(170, 400 + 40 + 12), -1);
  assert.equal(g.b.under(315, 400), 1, "of two, the one under the finger");
  g.pull([360, 400], 40);
  assert.ok(l[2].to > 1.7, "the letter went");
  g.send("pointerup", 400, 400);
  assert.equal(g.b.rig.to, -1.7);
});
