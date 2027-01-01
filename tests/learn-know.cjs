/* What he knows and when it comes back. Run: node --test tests/learn-know.cjs */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), K = require("../learn-know.js");

test("alone on a new day counts once; it comes back after 1, 2, 4, 8, 16, 32 days", () => {
  let all = {}, day = 10;
  const waits = [];
  for (let i = 0; i < 8; i++) {
    all = K.note(all, "r:cat", true, day, "read2");
    all = K.note(all, "r:cat", true, day);
    assert.equal(all["r:cat"][0], i + 1, "twice on one day is once");
    waits.push(all["r:cat"][2] - day);
    assert.deepEqual(K.due(all, day), [], "not again today");
    day = all["r:cat"][2];
    assert.deepEqual(K.due(all, day), ["r:cat"]);
  }
  assert.deepEqual(waits, [1, 2, 4, 8, 16, 32, 32, 32]);
  assert.equal(all["r:cat"][3], "read2");
});

test("missed: it starts over and comes back tomorrow, before everything else", () => {
  let all = {};
  for (const d of [1, 2, 4]) all = K.note(all, "l:m", true, d);
  assert.deepEqual(K.view(all, "l", 4), { sure: ["m"], learning: [], missed: [], week: ["m"] });
  all = K.note(K.note(all, "r:hen", true, 4), "l:m", false, 8);
  assert.deepEqual(K.due(all, 9), ["l:m", "r:hen"]);
  assert.deepEqual(K.view(all, "l", 9), { sure: [], learning: [], missed: ["m"], week: [] });
  all = K.note(all, "l:m", true, 8);
  assert.equal(all["l:m"][0], 1, "right again on the same day: the first new day");
  for (const d of [9, 11]) all = K.note(all, "l:m", true, d);
  assert.deepEqual([K.view(all, "l", 11).week, K.view(all, "l", 30).week, K.view(all, "l", 30).sure], [["m"], [], ["m"]]);
});

test("a whole race at once: four of five is alone", () => {
  const all = K.add({}, { "n:@to100": [5, 6, "to100"], "n:3+4": [1, 1, "add10"], "s:cat": [0, 1, "spell2"], "l:s": [1, 2] }, 7);
  assert.deepEqual(Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v[0]])), { "n:@to100": 1, "n:3+4": 1, "s:cat": 0, "l:s": 0 });
  assert.deepEqual(K.due(all, 8, (id, from) => from === "to100"), ["n:@to100"]);
});

test("a broken store, a clock that was ahead and very many things do no harm", () => {
  for (const s of [null, 5, "x", [], { a: 1, "r:cat": "x", "x:y": [1, 1, 1], "l:": [1, 2, 3], "l:m": [1, 2] }]) {
    assert.deepEqual(K.clean(s), {});
    assert.deepEqual(K.due(s, 9), []);
    assert.deepEqual(Object.keys(K.add(s, { "l:m": [1, 1] }, 3)), ["l:m"]);
  }
  let all = K.note({}, "l:m", true, 900);
  all = K.note(all, "l:m", true, 5);
  assert.equal(all["l:m"][2], 7);
  all = {};
  for (let i = 0; i < K.MOST + 40; i++) all = K.note(all, `r:w${i}`, i % 2 === 0, 1);
  assert.equal(Object.keys(all).length, K.MOST);
  assert.equal(Object.values(all).filter((v) => !v[0]).length, (K.MOST + 40) / 2, "what he missed stays");
});
