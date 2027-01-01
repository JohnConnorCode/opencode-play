/* What he was shown comes back. Run: node --test tests/learn-back.cjs */
const test = require("node:test"), assert = require("node:assert/strict");
const B = require("../learn-back.js"), F = require("../learn-flow.js"), Hide = require("../hide-play.js"), Sound = require("../sound-play.js"), Road = require("../road-play.js"), N = require("../number-play.js"), L = require("../learn-logic.js");
const { list, by } = require("../data/learn-words.js");

test("shown today: tomorrow, three days after that, and then it is gone", () => {
  let s = B.note({}, "n3", true, 10, "pop");
  assert.deepEqual([B.due(s, 10), B.due(s, 11)], [[], ["n3"]]);
  assert.deepEqual(B.note(s, "n3", false, 10), s, "the same day proves nothing");
  s = B.note(s, "n3", false, 11);
  assert.deepEqual([B.due(s, 13), B.due(s, 14)], [[], ["n3"]]);
  assert.deepEqual(B.note(s, "n3", false, 14), {});
  s = B.note(s, "n3", true, 14, "feed");
  assert.deepEqual(B.due(s, 15), ["n3"], "shown again: it starts over");
  assert.equal(s.n3.ok, 0);
});
test("a late day is no problem, an unknown thing done alone is not kept, and the store stays small", () => {
  const s = B.note({}, "wcat", true, 10, "hide");
  assert.equal(B.note(s, "wcat", false, 20).wcat.due, 23);
  assert.deepEqual([B.due(s, 24).length, B.due(s, 60).length], [1, 0], "what waited two weeks in vain is let go");
  assert.deepEqual(B.note({}, "wdog", false, 10), {});
  let many = {};
  for (let i = 0; i < 100; i++) many = B.note(many, "w" + list[i].w, true, i, "match");
  assert.equal(Object.keys(many).length, B.MOST);
  assert.ok(many["w" + list[99].w]);
});
test("what was stored may be old or broken", () => {
  for (const s of [null, 5, "x", [], { wcat: 1 }, { n99: { due: 1, ok: 0, g: "pop" } }, { lb: { due: "1", g: "letter" } }]) {
    assert.deepEqual(B.due(s, 99), []);
    assert.deepEqual(Object.keys(B.note(s, "lb", true, 1, "letter")), ["lb"]);
  }
  assert.deepEqual(B.note({}, "constructor", true, 1), {});
});
// Each game that is said to suit it can really ask for it.
const MAKE = {
  pop: [(l) => N.pop(l), (p) => p.calls.map((n) => "n" + n)], feed: [(l) => N.feed(l), (p) => p.orders.map((o) => "n" + o[1])], tower: [(l) => N.tower(l), (p) => ["n" + p.tall]],
  letter: [(l) => Sound.letter(l), (p) => ["l" + p.sound]], road: [(l) => Road.letters(l), (p) => p.map((c) => "l" + c)],
};
test("each game that suits a thing can ask for it at that level, and it does so at once", () => {
  const ids = [...Array.from({ length: 10 }, (_, i) => "n" + (i + 1)), ..."abcdefghijklmnopqrstuvwxyz".split("").map((c) => "l" + c), "wcat", "what"];
  let missed = 0, all = 0;
  for (const id of ids) for (let level = 1; level <= 4; level++) for (const k of B.suits(id, () => level, by)) {
    const [make, holds] = MAKE[k], at = k === "road" ? Math.min(3, level) : level;
    all++;
    if (!holds(B.bring([id], (x) => make(at, x), holds)).includes(id)) missed++, assert.ok(Array.from({ length: 3000 }, () => make(at, id)).some((p) => holds(p).includes(id)), `${k} ${level} ${id}`);
  }
  assert.ok(all > 100);
  assert.ok(missed / all < 0.05, `${missed} of ${all}`);
  for (let level = 1; level < 4; level++) assert.ok([...Road.POOL[level - 1]].every((c) => B.suits("l" + c, () => level).includes("road")));
});
test("nothing due: every puzzle stays as it was", () => assert.equal(B.bring([], () => 7, () => []), 7));

const good = (...keys) => Object.fromEntries(keys.map((k) => [k, [10, 9]]));
test("the next day begins with a game that brings it back, if he can do that game", () => {
  const marks = good("feed", "pop", "gift", "drive", "catch", "road", "ride"), day = 11;
  const back = B.games({ back: B.note({}, "n3", true, 10, "pop"), levels: {}, by }, day);
  assert.ok(back.includes("pop"));
  for (let i = 0; i < 100; i++) {
    const first = F.pick(marks, {}, [], Math.random, back), done = [{ k: first.k, tries: 3, right: 3, fresh: first.fresh }];
    assert.ok(back.includes(first.k));
    assert.equal(first.fresh, false);
    for (let n = 1; n < 4; n++) { const g = F.pick(marks, {}, done, Math.random, back); assert.ok(g.k); done.push({ ...g, tries: 3, right: 3 }); }
    assert.equal(new Set(done.map((d) => d.k)).size, 4);
    assert.ok(done.filter((d) => d.fresh).length < 2);
  }
});
test("only in a game that is hard for him: never the first and never the last, and it is the new thing of that day", () => {
  const marks = { ...good("feed", "pop", "drive", "catch", "road", "ride", "todo"), rhyme: [10, 1] };
  for (let i = 0; i < 100; i++) {
    const done = [];
    for (let n = 0; n < 4; n++) { const g = F.pick(marks, {}, done, Math.random, ["rhyme"]); done.push({ ...g, tries: 3, right: 3 }); }
    const at = done.findIndex((d) => d.k === "rhyme");
    assert.ok(at === 1 || at === 2, done.map((d) => d.k).join());
    assert.equal(done.filter((d) => d.fresh).length, 1);
  }
});
test("a letter whose sound is not recorded never calls for the game that needs the sound", () => {
  const back = { lb: { due: 18, ok: 0, g: "road" }, ls: { due: 18, ok: 0, g: "road" } };
  assert.ok(!B.games({ back: { lb: back.lb }, by, own: ["s", "a", "t"] }, 20).includes("letter"));
  assert.ok(B.games({ back, by, own: ["s", "a", "t"] }, 20).includes("letter"));
});
test("sums and spelled words that are due help to choose the game too; broken entries do not", () => {
  const day = 20, spell = { cat: { n: 2, due: 20, hard: 1 }, dog: { n: 2, due: 25, hard: 1 } }, sums = { a: { kind: "snow", due: 19 }, b: { kind: "ride", due: 30 }, c: null };
  assert.deepEqual(B.games({ spell, sums, by }, day), ["snow", "spell"]);
  assert.deepEqual(B.games({}, day), []);
  assert.deepEqual([B.games({ know: ["l:m", "r:cat"], by }, day), B.games({ know: ["l:m", "r:cat", "n:take5", "s:dog"], by }, day)], [[], ["racer", "racen", "races"]], "three things waiting in the races are a race");
  assert.deepEqual(B.games({ back: { wdinosaur: { due: 18, ok: 0, g: "rhyme" } }, levels: { match: { level: 1 } }, by }, day).length, 1);
});
test("he climbs a level in between: an old word still comes, and a word no game can ask for opens none", () => {
  const at = (n) => ({ pop: { level: n } });
  assert.ok(B.games({ back: B.note({}, "n3", true, 1, "pop"), levels: at(3), by }, 2).includes("pop"));
  assert.deepEqual(B.games({ back: B.note({}, "wbug", true, 1, "rhyme"), by }, 2), ["rhyme"], "a word goes back to the game where he needed help");
  for (const w of ["rain", "snow"]) assert.deepEqual(B.games({ back: B.note({}, "w" + w, true, 1, "tell"), levels: at(4), by }, 2), []);
});
test("words of other games cost no time and take no place", () => {
  let tried = 0;
  const ids = ["wcow", "whorse", "wdrum", "wlion", "wbat", "wtiger", "wcat"], p = B.bring(ids, () => (tried++, Hide.hide(2)), (q) => ["w" + q.want], (id) => id === "wcat");
  assert.equal(p.want, "cat");
  assert.ok(tried <= 200);
  const t = process.cpuUsage().user; // Its own work, not the clock: other programs may be busy.
  B.bring(["wa", "wb", "wc"], () => Sound.rhyme(3), () => []);
  assert.ok((process.cpuUsage().user - t) / 1000 < 60, "never a frozen screen");
});
test("something waits on every page: there is still something new each day, and all three subjects", () => {
  const marks = good("feed", "pop", "gift", "match", "catch", "road", "ride", "todo");
  for (let i = 0; i < 200; i++) {
    const done = [];
    for (let n = 0; n < 4; n++) { const g = F.pick(marks, {}, done, Math.random, ["gift", "road", "pop"]); done.push({ ...g, tries: 3, right: 3 }); }
    assert.equal(done.filter((d) => d.fresh).length, 1, done.map((d) => d.k).join());
    assert.equal(new Set(done.map((d) => F.GAMES[d.k][0])).size, 3);
    assert.ok(done.filter((d) => ["gift", "road", "pop"].includes(d.k)).length >= 2);
  }
});
test("a game he never met does not jump the line because a letter waits", () => {
  const marks = good("feed", "gift", "catch");
  for (let i = 0; i < 100; i++) {
    const done = [];
    for (let n = 0; n < 4; n++) { const g = F.pick(marks, {}, done, Math.random, ["letter"]); done.push({ ...g, tries: 3, right: 3 }); }
    assert.ok(!done.some((d) => d.k === "letter"), done.map((d) => d.k).join());
  }
});
