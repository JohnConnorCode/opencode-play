/* The sums that come back in Math. Run: node --test tests/number-memory.cjs */
const test = require("node:test"), assert = require("node:assert/strict");
const L = require("../learn-logic.js"), M = require("../number-memory.js"), Play = require("../number-play.js");
const GAMES = { bridge: [L.bridge, L.BRIDGE_LEVELS], jump: [L.jump, L.JUMP_LEVELS], share: [L.share, L.SHARE_LEVELS], ...Object.fromEntries(["pop", "feed", "ride", "snow", "same", "tower"].map((k) => [k, [Play[k], Play.LEVELS]])) };
const feast = (groups, each) => ({ groups, each, total: groups * each, kind: "deal" });
const saved = (store) => JSON.parse(JSON.stringify(store)); // As it comes back from the browser.

test("every puzzle the games make can be kept and comes back exactly", () => {
  for (const [kind, [make, levels]] of Object.entries(GAMES))
    for (let level = 1; level <= levels; level++) for (let i = 0; i < 400; i++) {
      const p = make(level), store = saved(M.learn({}, kind, p, false, 100));
      assert.ok(M.valid(kind, p), JSON.stringify(p));
      assert.deepEqual(M.due(store, kind, 100), []);
      assert.deepEqual(M.due(store, kind, 101), [p]);
    }
});
test("only a missed sum enters, and only once", () => {
  assert.deepEqual(M.learn({}, "share", feast(2, 3), true, 100), {});
  let store = M.learn({}, "share", feast(2, 3), false, 100);
  store = M.learn(store, "share", feast(2, 3), false, 100);
  assert.equal(Object.keys(store).length, 1);
  const bridge = { kind: "make", target: 5, given: 0, need: [2, 3], rods: [2, 3, 1, 4] };
  assert.equal(M.key("bridge", bridge), M.key("bridge", { ...bridge, need: [3, 2], rods: [3, 5, 2] }));
  assert.notEqual(M.key("bridge", bridge), M.key("bridge", { ...bridge, need: [1, 4] }));
  assert.notEqual(M.key("share", feast(2, 3)), M.key("share", feast(3, 2)));
});
test("it returns after 1, 2 and 4 days, then leaves", () => {
  const p = feast(2, 3);
  let store = M.learn({}, "share", p, false, 100), day = 100;
  for (const gap of [1, 2, 4]) {
    assert.equal(M.due(store, "share", day + gap - 1).length, 0);
    day += gap;
    assert.equal(M.due(store, "share", day).length, 1);
    store = saved(M.learn(store, "share", p, true, day));
    assert.deepEqual(M.learn(store, "share", p, true, day), store); // Again on the same day proves nothing.
  }
  assert.deepEqual(store, {});
});
test("a slip starts the count again", () => {
  const p = feast(2, 3), k = M.key("share", p);
  let store = M.learn({}, "share", p, false, 100);
  store = M.learn(store, "share", p, true, 101);
  store = M.learn(store, "share", p, true, 103);
  assert.equal(store[k].ok, 2);
  store = M.learn(store, "share", p, false, 107);
  assert.deepEqual([store[k].ok, store[k].due], [0, 108]);
});
test("two at most, for this game only, as copies", () => {
  let store = M.learn({}, "jump", L.jump(1), false, 100);
  for (const each of [1, 2, 3, 4]) store = M.learn(store, "share", feast(2, each), false, 100);
  const got = M.due(store, "share", 101);
  assert.equal(got.length, 2);
  assert.ok(got.every((p) => M.valid("share", p)));
  got[0].miss = 1;
  assert.ok(!M.due(store, "share", 101).some((p) => "miss" in p));
});
test("the store stays small and keeps the newest slip", () => {
  let store = {}, last;
  for (let i = 0; i < 60; i++) {
    last = { kind: "make", target: i + 11, given: 0, need: [10, i + 1], rods: [10, i + 1, 3] };
    store = M.learn(store, "bridge", last, false, 100 + (i % 7));
    assert.ok(store[M.key("bridge", last)]);
  }
  assert.equal(Object.keys(store).length, M.MOST);
});
test("broken or old records are ignored and swept out", () => {
  const p = feast(2, 3), k = M.key("share", p), good = M.learn({}, "share", p, false, 100)[k];
  const bad = [null, 7, "x", [], {}, { due: 1 }, { ...good, p: null }, { ...good, p: [] }, { ...good, kind: "constructor" }, { ...good, kind: "jump" },
    { ...good, due: "soon" }, { ...good, gap: null }, { ...good, ok: undefined }, { ...good, p: { ...p, total: 7 } }, { ...good, p: { ...p, groups: 0, total: 0 } },
    { ...good, p: { ...p, kind: "total", choices: [1, 2] } }, { ...good, p: { ...p, kind: "each" } }];
  for (const e of bad) {
    assert.deepEqual(M.due({ [k]: e }, "share", 999), [], JSON.stringify(e));
    assert.deepEqual(M.learn({ [k]: e }, "share", p, true, 999), {});
  }
  assert.deepEqual(M.due({ "share old": good }, "share", 999), []); // Under a wrong name it could never be let go.
  const jump = L.jump(6), bridge = L.bridge(2), groups = L.bridge(5);
  for (const [kind, q] of [["jump", { ...jump, pads: [1, 2] }], ["jump", { ...jump, choices: [99] }], ["jump", { ...jump, end: jump.start }], ["bridge", { ...bridge, rods: [99] }],
    ["bridge", { ...bridge, need: "12" }], ["bridge", { ...groups, choices: undefined }], ["bridge", undefined], ["nothing", p]]) assert.equal(M.valid(kind, q), false, JSON.stringify(q));
  assert.deepEqual(M.due(null, "share", 1), []);
});
test("the report can write every sum", () => {
  let store = {};
  for (const kind of ["bridge", "jump", "share"]) for (let level = 1; level <= 5; level++) store = M.learn(store, kind, L[kind](level), false, 10);
  const sums = M.written(store);
  assert.ok(sums.length > 5);
  sums.forEach((s) => assert.match(s, /^\d+ [+×÷−] (\d+|\? = \d+)$/));
});
