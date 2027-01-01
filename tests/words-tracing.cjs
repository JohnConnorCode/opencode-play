const assert = require('node:assert/strict');
const { test } = require('node:test');
const trace = require('../words-tracing.js');

function follow(path, points = path) {
  const attempt = trace.begin(path, points[0]);
  if (!attempt) return null;
  for (const point of points.slice(1)) trace.move(attempt, point);
  return attempt;
}

test('all 26 letters accept each careful centerline stroke', () => {
  assert.equal(Object.keys(trace.paths).length, 26);
  for (const [letter, paths] of Object.entries(trace.paths)) {
    paths.forEach((path, i) => assert.ok(trace.finish(follow(path)), `${letter} stroke ${i + 1}`));
  }
});

test('a small natural wobble is accepted on every letter', () => {
  for (const [letter, paths] of Object.entries(trace.paths)) {
    paths.forEach((path, i) => {
      const wobble = path.map((point, index) => [
        point[0] + Math.sin(index / 7) * 1.5,
        point[1] + Math.cos(index / 9) * 1.5,
      ]);
      assert.ok(trace.finish(follow(path, wobble)), `${letter} stroke ${i + 1}`);
    });
  }
});

test('partial strokes, dots, wrong starts, reversed strokes and shortcuts do not pass', () => {
  for (const paths of Object.values(trace.paths)) {
    for (const path of paths) {
      assert.equal(trace.finish(follow(path, path.slice(0, Math.floor(path.length / 2)))), false);
      assert.equal(trace.finish(trace.begin(path, path[0])), false);
      assert.equal(trace.begin(path, [3, 95]), null);
      assert.equal(trace.finish(follow(path, [...path].reverse())), false);
    }
  }
  const z = trace.paths.Z[0];
  assert.equal(trace.finish(follow(z, [z[0], z.at(-1)])), false);
  const o = trace.paths.O[0];
  assert.equal(trace.finish(follow(o, [o[0], [50, 82], o.at(-1)])), false);
});

test('going off the path or scribbling back and forth invalidates the entire attempt', () => {
  const path = trace.paths.I[0];
  const coloring = [
    path[0],
    [42, 25],
    [58, 25],
    [42, 32],
    [58, 32],
    [42, 40],
    [58, 40],
    path.at(-1),
  ];
  assert.equal(trace.finish(follow(path, coloring)), false);
  const backtrack = [...path.slice(0, 35), ...path.slice(10, 35).reverse(), ...path.slice(10)];
  assert.equal(trace.finish(follow(path, backtrack)), false);
  const attempt = follow(path, [...path.slice(0, 20), [0, 0], ...path.slice(20)]);
  assert.equal(attempt.valid, false);
  assert.equal(trace.finish(attempt), false);
});

test('fast straight strokes work, while loops still require going around the loop', () => {
  const line = trace.paths.L[0];
  assert.ok(trace.finish(follow(line, [line[0], line.at(-1)])));
  const loop = trace.paths.O[0];
  assert.ok(trace.finish(follow(loop, loop.filter((_, i) => i % 5 === 0).concat([loop.at(-1)]))));
});

// ---------- which letter next ----------
const order = [...new Set('AURY' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')];
const play = (saved, letter, day, slips = 0, helped = false) => ({
  ...saved,
  [`trace:${letter}`]: true,
  letters: { ...saved.letters, [letter]: trace.recall(saved.letters?.[letter], slips, helped, day) },
});

test('a new player gets the letters of his name, then the alphabet', () => {
  let saved = {}, seen = [];
  for (const letter of ['A', 'U', 'R', 'Y', 'B', 'C']) {
    assert.equal(trace.next(order, saved, 10, seen), letter);
    saved = play(saved, letter, 10);
    seen.push(letter);
  }
});

test('a hard letter comes back first the next day, never again the same day', () => {
  let saved = play({}, 'A', 10);
  saved = play(saved, 'U', 10, 2);
  assert.equal(saved.letters.U.hard, 1);
  assert.equal(trace.next(order, saved, 10, ['A', 'U']), 'R');
  assert.equal(trace.next(order, saved, 11, []), 'U');
  assert.equal(trace.recall(undefined, 0, true, 10).hard, 1, 'being shown counts as hard');
  assert.equal(trace.recall(undefined, 1, false, 10).hard, undefined, 'one slip does not');
});

test('a letter he knows waits 1, 2, 4, then 8 days, and a bad day starts it over', () => {
  let known, day = 10;
  for (const gap of [1, 2, 4, 8]) {
    known = trace.recall(known, 0, false, day);
    assert.equal(known.due, day + gap);
    day = known.due;
  }
  assert.equal(trace.recall(known, 3, false, day).due, day + 1);
});

test('two letters come back, then a new one gets its turn', () => {
  let saved = {}, seen = [];
  for (const letter of ['A', 'U', 'R']) saved = play(saved, letter, 10);
  const turns = [];
  for (let i = 0; i < 4; i++) {
    turns.push(trace.next(order, saved, 11, seen));
    saved = play(saved, turns[i], 11);
    seen.push(turns[i]);
  }
  assert.deepEqual(turns, ['A', 'R', 'Y', 'U']);
});

test('skipping goes through every letter once before any repeats', () => {
  for (const saved of [{}, play(play({}, 'M', 10, 4), 'B', 10), Object.fromEntries(order.map((l) => [`trace:${l}`, true]))]) {
    const seen = [];
    for (let i = 0; i < 26; i++) seen.push(trace.next(order, saved, 11, seen));
    assert.equal(new Set(seen).size, 26);
    assert.notEqual(trace.next(order, saved, 11, seen), seen.at(-1));
  }
});

test('a letter given up on is due tomorrow though it was never finished', () => {
  const saved = { letters: { U: trace.recall(undefined, 1, true, 10) } };
  assert.equal(trace.next(order, saved, 10, ['A', 'U']), 'R');
  assert.equal(trace.next(order, saved, 11, []), 'U');
});

test('old and damaged saves still work', () => {
  assert.equal(trace.next(order, { 'trace:A': true, 'spell:CAT': true }, 10, ['A']), 'U');
  assert.equal(trace.next(order, { 'trace:B': true }, 10, []), 'B', 'old letters are seen once more');
  for (const letters of [null, 'x', [], { A: null, U: 7, R: { n: 1, gap: '2', due: 5 }, Y: { n: 1, gap: 1 }, '?': { n: 1, gap: 1, due: 1 } }])
    assert.deepEqual(trace.memory({ letters }), {});
  assert.deepEqual(trace.memory({ letters: { A: { n: 2, gap: 4, due: 9, junk: 1 } } }), { A: { n: 2, gap: 4, due: 9 } });
});
