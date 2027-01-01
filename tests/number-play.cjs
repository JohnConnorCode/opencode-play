/* The six action games in Math. Run: node --test tests/number-play.cjs */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const P = require("../number-play.js"), L = require("../learn-logic.js"), Memory = require("../number-memory.js");
const root = path.join(__dirname, "..");
const many = (make, check) => { for (let level = 1; level <= P.LEVELS; level++) for (let i = 0; i < 500; i++) check(make(level), level); };

test("small numbers first, never past ten", () => {
  const top = { 1: 3, 2: 5, 3: 7, 4: 10 };
  many(P.pop, (p, l) => {
    assert.ok(p.calls.every((n) => n >= 1 && n <= [3, 5, 10, 10][l - 1]) && p.calls.length === [2, 3, 3, 5][l - 1]);
    assert.deepEqual([...p.choices].sort(), [...p.calls].sort());
    assert.equal(new Set(p.calls).size, p.calls.length);
    assert.ok(p.dots === l < 3 && p.order === (l === 4) && Memory.valid("pop", p));
    if (p.order) assert.deepEqual(p.calls, p.calls.map((_, i) => p.calls[0] + i));
  });
  many(P.feed, (p, l) => {
    assert.ok(p.want >= 1 && p.want <= { ...top, 3: 5 }[l] && Memory.valid("feed", p));
    assert.equal(p.orders.reduce((n, o) => n + o[1], 0), p.want);
    assert.ok(p.orders.length === 1 || l === 4);
    assert.equal(!!p.extra, l === 3);
    assert.ok(!p.orders.some((o) => o[0] === p.extra));
  });
  assert.ok(Memory.valid("feed", { want: 3, stop: true }), "one kept from before still comes back");
  many(P.ride, (p, l) => assert.ok(p.a >= 1 && p.b >= 1 && p.a + p.b === p.total && p.total <= top[l] && (l > 1 || p.b === 1)));
  many(P.snow, (p, l) => assert.ok(p.left >= 1 && p.away >= 1 && p.have - p.away === p.left && p.have <= top[l]));
  many(P.snow, (p) => { const parts = P.pieces(p.have); assert.ok(parts.filter((v) => v === 1).length >= p.away % 10 && parts.filter((v) => v === 10).length >= Math.floor(p.away / 10), `${p.have} − ${p.away} cannot be thrown`); }); // Ten in one box, and three to go: nothing could be hit.
  many(P.tower, (p, l) => assert.ok(p.tall >= 2 && p.tall <= [3, 5, 6, 8][l - 1] && (l > 2) === p.choices.length > 0));
  many(P.same, (p, l) => assert.ok(p.less >= 1 && p.more > p.less && p.more <= top[l] && (l > 2) === p.choices.length > 0));
});
test("the right number is always offered, once, and not always in the same place", () => {
  for (const [make, right] of [[P.ride, (p) => p.total], [P.snow, (p) => p.left], [P.same, (p) => p.more - p.less], [P.tower, (p) => p.tall]]) {
    const places = {};
    many(make, (p, l) => {
      if (!p.choices.length) return;
      assert.equal(new Set(p.choices).size, p.choices.length);
      assert.equal(p.choices.length, l === 1 ? 2 : 3);
      assert.ok(p.choices.every((n) => n > 0));
      const at = p.choices.indexOf(right(p));
      assert.ok(at >= 0);
      (places[l] ||= new Set()).add(at);
    });
    for (const [l, seen] of Object.entries(places)) assert.ok(seen.size > 1, `level ${l}: the place gives it away`);
  }
});
test("each day has three different games, and every game comes round", () => {
  const seen = new Set();
  for (let day = 20000; day < 20018; day++) {
    const list = P.today(day);
    assert.equal(new Set(list).size, 3);
    list.forEach((k) => seen.add(k));
  }
  assert.equal(seen.size, 9);
});
test("everything these games say was recorded", () => {
  const window = {};
  new Function("window", fs.readFileSync(path.join(root, "data/learn-voice-manifest.js"), "utf8"))(window);
  const code = fs.readFileSync(path.join(root, "number-play.js"), "utf8"), clips = window.LearnVoice.clips;
  const spoken = [...code.matchAll(/speak\(([^;]*)\)/g)].flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((w) => w[1])).filter((w) => w !== "canceled"); // How a voice ended, not a word.
  for (const w of ["too", "many", "more", "and"]) assert.ok(clips[w], w);
  assert.ok(spoken.length > 20);
  assert.deepEqual(Object.keys(P.MENU), ["apple", "banana", "carrot", "egg"]); // number-memory.js knows the same ones.
  for (const w of [...spoken, ...Object.entries(P.MENU).flat(), ...Array.from({ length: 12 }, (_, i) => L.numberWord(i + 1)), "giraffe", "dinosaur", "robot", "snowman", "lion"]) assert.ok(clips[w], `"${w}" has no recording`);
});
test("the pictures and worlds exist", () => {
  const code = fs.readFileSync(path.join(root, "number-play.js"), "utf8");
  const words = [...code.matchAll(/(?:PALS|FOOD|TALL) = \[([^\]]+)\]/g)].flatMap((m) => [...m[1].matchAll(/"(\w+)"/g)].map((w) => w[1]));
  assert.equal(words.length, 20);
  for (const w of [...words, "dragon", "bus", "penguin", "ball", "box", "balloon", "star", ...Object.keys(P.MENU)]) assert.ok(fs.existsSync(path.join(root, `learn-art/${w}.webp`)), w);
});

/* ---- past ten ---- */
const all = { bridge: [L.bridge, L.BRIDGE_LEVELS], jump: [L.jump, L.JUMP_LEVELS], share: [L.share, L.SHARE_LEVELS], ...Object.fromEntries(Object.entries(P.MOST).map(([k, n]) => [k, [P[k], n]])) };
const clips = () => { const window = {}; new Function("window", fs.readFileSync(path.join(root, "data/learn-voice-manifest.js"), "utf8"))(window); return window.LearnVoice.clips; };
test("every level of every game: it can be kept, the answer is offered, and it grows", () => {
  for (const [kind, [make, levels]] of Object.entries(all))
    for (let level = 1; level <= levels; level++) for (let i = 0; i < 400; i++) {
      const p = make(level), at = `${kind} ${level} ${JSON.stringify(p)}`;
      assert.ok(Memory.valid(kind, p), at);
      assert.deepEqual(Memory.due(Memory.learn({}, kind, p, false, 1), kind, 2), [p], at);
      const right = { ride: p.total, snow: p.left, same: p.more - p.less, tower: p.tall, share: p.answer }[kind] ?? p.answer;
      if (p.choices?.length && kind !== "pop") assert.ok(p.choices.includes(kind === "jump" ? p.hops : right) && new Set(p.choices).size === p.choices.length && p.choices.every((n) => n > 0), at);
      if (kind === "pop") assert.ok(p.calls.every((n) => p.choices.includes(n)) && new Set(p.calls).size === p.calls.length && p.calls.length <= 5, at);
      // Nothing to carry or borrow where tens and ones are handled as pieces.
      if (level > 4 && kind === "ride") assert.ok(p.a % 10 + (p.b % 10) <= 9 && P.pieces(p.a).length + P.pieces(p.b).length <= 12, at);
      if (level > 4 && kind === "snow") assert.ok(p.away % 10 <= p.have % 10 && p.away < p.have && P.pieces(p.have).length <= 12, at);
      if (level > 4 && kind === "feed") assert.ok(p.want > 10 && P.pieces(p.want).length <= 10, at);
    }
});
test("the numbers go to a hundred and past it", () => {
  const most = (kind, pick) => Math.max(...Array.from({ length: 500 }, () => pick(all[kind][0](all[kind][1]))));
  assert.ok(most("pop", (p) => Math.max(...p.calls)) > 500);
  for (const [kind, pick] of [["feed", (p) => p.want], ["ride", (p) => p.total], ["snow", (p) => p.have], ["same", (p) => p.more], ["tower", (p) => p.tall]]) assert.ok(most(kind, pick) >= 60, kind);
  assert.ok(most("bridge", (p) => p.target) >= 5000);
  assert.ok(most("jump", (p) => p.end) > 500);
  assert.ok(most("share", (p) => p.total * p.unit) >= 500);
});
test("every number any level can ask for has its recordings", () => {
  const have = clips();
  for (let n = 0; n <= 9999; n++) for (const part of L.said(n)) assert.ok(have[part], `${n}: ${part}`);
});
test("never the same puzzle twice in a row", () => {
  for (const [kind, [make, levels]] of Object.entries(all))
    for (let level = 1; level <= levels; level++) {
      let last = "";
      for (let i = 0; i < 200; i++) {
        const key = Memory.key(kind, Memory.other(kind, () => make(level), last));
        assert.notEqual(key, last, `${kind} ${level}`);
        last = key;
      }
    }
});
