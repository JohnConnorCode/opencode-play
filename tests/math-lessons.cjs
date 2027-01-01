const { test } = require("node:test"),
  assert = require("node:assert/strict");
const {
  makeRound,
  split,
  ranges,
  again,
  learn,
  due,
  returning,
} = require("../math-lessons.js");
let seed = 8272;
const random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
test("tens and ones conserve every quantity through 100, including regrouping", () => {
  for (let n = 0; n <= 100; n++) {
    const { tens, ones } = split(n);
    assert.equal(tens * 10 + ones, n);
    assert.ok(ones < 10 && ones >= 0);
  }
  assert.deepEqual(split(10), { tens: 1, ones: 0 });
  assert.deepEqual(split(100), { tens: 10, ones: 0 });
  assert.deepEqual(split(99), { tens: 9, ones: 9 });
});
test("every lesson respects its range and has one unambiguous correct answer", () => {
  const steps = new Set(),
    targets = new Set();
  for (const limit of ranges)
    for (const mode of ["build", "count", "more", "find", "add", "sub", "seq"])
      for (let i = 0; i < 300; i++) {
        const r = makeRound(mode, limit, random);
        assert.equal(new Set(r.choices).size, r.choices.length);
        assert.ok(r.choices.includes(r.answer));
        if (mode !== "more") assert.ok(r.answer >= 0 && r.answer <= limit);
        if (mode === "build") {
          assert.equal(r.built, 0);
          if (limit === 100) targets.add(r.answer);
        }
        if (mode === "count") assert.equal(r.items.length, r.answer);
        if (mode === "add") {
          assert.equal(r.a + r.b, r.answer);
          assert.equal(r.items.length, r.answer);
        }
        if (mode === "sub") {
          assert.equal(r.a - r.b, r.answer);
          assert.equal(r.items.length, r.a);
        }
        if (mode === "more") {
          assert.notEqual(r.a, r.b);
          assert.equal(r.answer, r.a > r.b ? 0 : 1);
        }
        if (mode === "seq") {
          assert.equal(r.sequence[r.gap], r.answer);
          assert.ok(r.sequence.every((n) => n >= 0 && n <= limit));
          assert.equal(r.sequence[1] - r.sequence[0], r.step);
          assert.equal(r.sequence[2] - r.sequence[1], r.step);
          if (limit === 100) steps.add(r.step);
        }
      }
  assert.deepEqual(
    [...steps].sort((a, b) => a - b),
    [2, 5, 10],
  );
  assert.ok(targets.has(100));
  assert.ok(targets.size > 80);
});
const modes = ["build", "count", "more", "find", "add", "sub", "seq"];
test("every puzzle can be rebuilt from its key, in its own range and in a bigger one", () => {
  for (const limit of ranges)
    for (const mode of modes)
      for (let i = 0; i < 200; i++) {
        const first = makeRound(mode, limit, random);
        for (const range of [limit, 100]) {
          const r = again(first.key, range, random);
          for (const field of ["mode", "key", "answer", "a", "b", "step", "gap"])
            assert.deepEqual(r[field], first[field], `${first.key} ${field}`);
          assert.deepEqual(r.sequence, first.sequence);
          assert.equal(r.items.length, first.items.length);
          assert.ok(r.choices.includes(r.answer));
          assert.equal(new Set(r.choices).size, r.choices.length);
        }
      }
});
test("a missed puzzle waits until tomorrow, stays in its own game and fits the range", () => {
  const store = learn(learn({}, "30 + 12", false, 100), "count:7", false, 100);
  assert.deepEqual(due(store, "add", 100, 100), []);
  assert.deepEqual(due(store, "add", 100, 101), ["30 + 12"]);
  assert.deepEqual(due(store, "add", 20, 101), []);
  assert.deepEqual(due(store, "count", 100, 101), ["count:7"]);
  assert.deepEqual(due(store, "sub", 100, 101), []);
  assert.deepEqual(learn({}, "3 + 4", true, 100), {}); // Never missed: nothing to keep.
});
test("three clean days let a puzzle go; a slip starts again; once a day counts once", () => {
  let store = learn({}, "9 - 4", false, 100);
  store = learn(store, "9 - 4", true, 100);
  assert.equal(store["9 - 4"].ok, 0); // Right on the same day is not remembering yet.
  store = learn(store, "9 - 4", true, 101);
  store = learn(store, "9 - 4", true, 101);
  assert.equal(store["9 - 4"].ok, 1);
  assert.ok(store["9 - 4"].due > 102);
  const slipped = learn(store, "9 - 4", false, 110);
  assert.equal(slipped["9 - 4"].ok, 0);
  assert.equal(slipped["9 - 4"].due, 111);
  store = learn(store, "9 - 4", true, 110);
  store = learn(store, "9 - 4", true, 200);
  assert.deepEqual(store, {});
});
test("at most two of any five puzzles return, and never the one just played", () => {
  let store = {};
  for (let n = 11; n < 30; n++) store = learn(store, `build:${n}`, false, 100);
  let last = "";
  const back = Array.from({ length: 20 }, (_, turn) => {
    const r = returning(store, "build", 100, turn, last, 101);
    if (r) {
      assert.notEqual(r.key, last);
      assert.equal(r.back, true);
      last = r.key;
    }
    return !!r;
  });
  assert.equal(back[0], false); // A game opens with something new.
  for (let i = 0; i + 5 <= back.length; i += 5)
    assert.equal(back.slice(i, i + 5).filter(Boolean).length, 2);
  const one = learn({}, "find:8", false, 100);
  assert.equal(returning(one, "find", 100, 1, "find:8", 101), null);
  assert.equal(returning({}, "find", 100, 1, "", 101), null);
});
test("broken storage never crashes a game or returns a puzzle without an answer", () => {
  const good = { gap: 1, due: 1, ok: 0 };
  const bad = JSON.parse(
    '{"__proto__":{"gap":1,"due":1,"ok":0},"3 + 4":null,"4 + 4":7,"5 + 4":{"gap":1,"due":"1","ok":0},"6 + 4":{"gap":0,"due":1,"ok":0},"7 + 4":{"gap":1,"due":1,"ok":9}}',
  );
  for (const key of [
    "", "build:0", "build:101", "build:007", "count:", "find:1.5", "0 + 4", "60 + 60", "3 - 4", "3 * 4",
    "more:4:4", "more:4", "seq:99:1", "seq:1:3:1", "seq:1:2:9", "seq:0:1:1", "constructor", "legacy",
  ])
    bad[key] = good;
  for (const store of [bad, null, undefined, [], [1], "text", 7])
    for (const mode of modes) {
      assert.deepEqual(due(store, mode, 100, 50), []);
      assert.equal(returning(store, mode, 100, 1, "", 50), null);
      assert.deepEqual(Object.keys(learn(store, "3 + 4", false, 50)), ["3 + 4"]);
    }
});
test("the list stays small and keeps the newest slip", () => {
  let store = {};
  for (let n = 1; n <= 100; n++) store = learn(store, `find:${n}`, false, n);
  assert.equal(Object.keys(store).length, 40);
  assert.ok(store["find:100"]);
});
