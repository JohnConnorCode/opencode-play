/* What comes next. Run: node --test tests/learn-flow.cjs */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const F = require("../learn-flow.js"), root = path.join(__dirname, "..");
const KEYS = Object.keys(F.GAMES), page = (k) => F.GAMES[k][0];
// A whole day: how(k) says how a game goes, [tries, right].
function day(marks, seen = {}, how = () => [3, 3]) {
  const done = [];
  for (let i = 0; i < F.OF; i++) {
    const { k, fresh } = F.pick(marks, seen, done), [tries, right] = how(k, i);
    assert.ok(F.GAMES[k], k);
    done.push({ k, fresh, tries, right });
  }
  return done;
}
const good = (...keys) => Object.fromEntries(keys.map((k) => [k, [10, 9]]));

test("the first day ever: four different games, all three subjects, the easiest first", () => {
  for (let i = 0; i < 50; i++) {
    const d = day({});
    assert.equal(d[0].k, "feed");
    assert.equal(new Set(d.map((g) => g.k)).size, 4);
    assert.equal(new Set(d.slice(0, 3).map((g) => page(g.k))).size, 3);
    assert.ok(d.every((g) => KEYS.indexOf(g.k) < 9), d.map((g) => g.k).join());
  }
});
test("when he knows some: three he can do, one a little new, never first or last", () => {
  const marks = good("feed", "pop", "gift", "drive", "catch", "road", "ride");
  for (let i = 0; i < 300; i++) {
    const d = day(marks), odd = d.map((g) => !marks[g.k]);
    assert.equal(odd.filter(Boolean).length, 1, d.map((g) => g.k).join());
    assert.ok(!odd[0] && !odd[3]);
    for (let n = 1; n < 4; n++) assert.notEqual(page(d[n].k), page(d[n - 1].k));
  }
});
test("after a hard game comes one he can do, and the new one waits until something went well", () => {
  const marks = good("feed", "pop", "gift", "drive", "catch", "road");
  for (let i = 0; i < 300; i++) {
    const d = day(marks, {}, (k, n) => (n === 0 ? [4, 1] : [3, 3]));
    assert.ok(marks[d[1].k], "an easy one after the slip");
    assert.ok(!marks[d[2].k], "then the new one");
    const e = day(marks, {}, () => [4, 0]);
    assert.ok(e.every((g) => marks[g.k]), "a bad day stays easy");
  }
});
test("nothing new left: one that is still hard comes back, once", () => {
  const marks = { ...good(...KEYS), snow: [10, 2], start: [10, 3], switch: [10, 1] };
  for (let i = 0; i < 200; i++) assert.equal(day(marks).filter((g) => marks[g.k][1] < 6).length, 1);
});
test("a game he always gets help with gives no result: it still makes room for the next new one", () => {
  const marks = good("feed", "pop", "gift", "drive", "catch", "todo", "ride"), seen = {}, fresh = new Set();
  for (let d = 1; d <= 12; d++) for (const g of day(marks, seen, () => [0, 0])) (seen[g.k] = d), g.fresh && fresh.add(g.k);
  assert.ok(fresh.size > 8, [...fresh].join());
  const hard = { ...good(...KEYS), snow: [10, 2], start: [10, 3], switch: [10, 1] }, back = new Set(), last = {};
  for (let d = 1; d <= 12; d++) for (const g of day(hard, last)) (last[g.k] = d), g.fresh && back.add(g.k);
  assert.equal(back.size, 3, "each hard one has its turn");
});
test("a game that can not be played yet never comes, not even when something waits in it", () => {
  for (let i = 0; i < 200; i++) {
    const done = [];
    for (let n = 0; n < 4; n++) { const g = F.pick(good(...KEYS), {}, done, Math.random, ["letter"], ["letter"]); assert.notEqual(g.k, "letter"); done.push({ ...g, tries: 3, right: 3 }); }
  }
});
test("a game rests: what he has not had for longest comes first, and every game has its turn", () => {
  const marks = good(...KEYS), seen = {}, count = {};
  for (let d = 1; d <= 60; d++) for (const { k } of day(marks, seen)) (seen[k] = d), (count[k] = (count[k] || 0) + 1);
  assert.equal(Object.keys(count).length, KEYS.length);
  assert.ok(Math.max(...Object.values(count)) < 30, JSON.stringify(count));
});
test("what was stored may be old, broken or from yesterday", () => {
  for (const s of [null, 5, "x", {}, { day: 7 }, { day: 8, done: [] }, { day: 7, done: [{ k: "gone" }] }, { day: 7, done: "feed" }]) assert.deepEqual(F.sound(s, 7), { day: 7, done: [], now: null });
  assert.deepEqual(F.sound({ day: 7, done: [{ k: "feed" }, { k: "gone" }] }, 7).done, [{ k: "feed" }], "a game that is no longer there does not start his day over");
  const s = { day: 7, done: [{ k: "feed", tries: 3, right: 3 }], now: { k: "gift", fresh: true } };
  assert.deepEqual(F.sound(s, 7), s);
  assert.equal(F.sound({ ...s, now: { k: "feed" } }, 7).now, null);
  for (const m of [null, {}, { feed: 3, hide: ["x"] }]) assert.ok(F.pick(m, null, []).k);
});
test("each game has a picture, a page that can start it, and the spoken words exist", () => {
  const window = {};
  new Function("window", fs.readFileSync(path.join(root, "data/learn-voice-manifest.js"), "utf8"))(window);
  for (const w of ["all", "finished", "next"]) assert.ok(window.LearnVoice.clips[w], w);
  for (const [k, [page, art, , own]] of Object.entries(F.GAMES)) {
    assert.ok(fs.existsSync(path.join(root, `learn-art/${art}.webp`)), art);
    const p = own || page, code = fs.readFileSync(path.join(root, `${p}.js`), "utf8"), html = fs.readFileSync(path.join(root, `${p}.html`), "utf8");
    if (own) assert.match(code, /LearnFlow\.finish\(/, p);
    else for (const f of [/LearnFlow\.begin\(/, /LearnFlow\.after\(/]) assert.match(code, f, p);
    assert.ok(html.includes("learn-flow.js"), p);
    assert.ok(fs.readFileSync(path.join(root, "report.js"), "utf8").includes(`["${k}", "`), `${k} is on the Progress page`);
  }
});
