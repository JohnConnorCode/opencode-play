/* The cargo plane: what is asked, where it stands in the belly and what is said; then the game played as a child plays it,
   without a browser, on the real stage and clock (scripts/play.mjs).
   node --test tests/next-plane.mjs     one of them by hand: SEED=2 LEVEL=6 node scripts/play.mjs next/games/plane.js tests/plays/plane-first.mjs out 390 664 */
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import * as R from "../next/games/plane-rules.js";
import { rules } from "../next/engine/levels.js";

const dice = (s) => () => ((s = (s * 48271) % 2147483647) / 2147483647);

test("at every level what is asked can be loaded, there is always a place to spare, and all of it fits in the hold", () => {
  for (let level = 1; level <= 9; level++) for (let seed = 1; seed < 300; seed++) {
    const q = R.question(rules("count", level), { random: dice(seed * 7919), done: seed % 9 }), want = R.need(q), places = R.places(q);
    assert.equal(R.total(want), q.n, `${level}: ${JSON.stringify(q)}`);
    for (const kind in want) assert.ok(places[kind].at.length > want[kind] && places[kind].at.length >= (q.do === "less" ? q.has : 0), `${level} ${kind}: ${JSON.stringify(q)}`);
    // A column is as long as its figure lets one guess nothing: 2, 4, 6, 8 or 10 places.
    for (const c of R.columns(q) || []) assert.equal(places[c.kind].at.length, [2, 4, 4, 4, 6, 6, 8, 8, 10, 10][c.digit], `${level} ${JSON.stringify(q)}`);
    for (const { w, h, at } of Object.values(places)) for (const [x, y] of at) {
      assert.ok(Math.abs(x) + w / 2 <= R.HOLD.wide / 2 + 0.01 && y >= 0 && y + h <= R.high(q) + 0.01, `${level} ${JSON.stringify(q)}: a place outside the hold (${x.toFixed(2)}, ${(y + h).toFixed(2)})`);
    }
  }
});
test("too much, too little, just right; and ten of a kind become the next bigger only where that one stands", () => {
  assert.equal(R.judge({ one: 5 }, { one: 4 }).outcome, "long");
  assert.equal(R.judge({ one: 3 }, { one: 4 }).outcome, "short");
  assert.equal(R.judge({ ten: 2, one: 3 }, { ten: 1, one: 4 }).outcome, "long");
  assert.equal(R.judge({ ten: 1, one: 4 }, { ten: 1, one: 4 }).outcome, "exact");
  assert.equal(R.bigger("one", { ten: 1, one: 4 }), "ten");
  assert.equal(R.bigger("one", { one: 9 }), null);
  assert.equal(R.bigger("one", { hundred: 3, one: 4 }), null);
});
test("a nought is read too: every pile from the highest place down to the ones stands there, each with places to spare", () => {
  for (const [n, want] of [[301, { hundred: 3, ten: 0, one: 1 }], [1020, { thousand: 1, hundred: 0, ten: 2, one: 0 }], [240, { hundred: 2, ten: 4, one: 0 }]]) {
    const q = { do: "big", n };
    assert.deepEqual(R.need(q), want);
    for (const kind in want) assert.ok(R.places(q)[kind].at.length > want[kind]);
  }
});
test("too few: it counts on into what is missing, one place after the other", () => {
  const on = R.count({ one: 1 }, false, { one: 3 });
  assert.deepEqual(on.map((s) => [s.say[0], s.missing]), [["one", undefined], ["two", 1], ["three", 2]]);
  assert.deepEqual(R.count({ ten: 1 }, false, { ten: 2, one: 1 }).map((s) => s.say[0]), ["ten", "twenty", "twentyone"]);
});
test("every number is said in whole recordings, and the count ends on the whole number", () => {
  const said = new Set();
  for (let n = 1; n <= 9999; n++) for (const w of R.words(n)) said.add(w);
  for (const w of said) assert.ok(/^[a-z]+$/.test(w) || /^(one|two|three|four|five|six|seven|eight|nine) (hundred|thousand)$/.test(w), w);
  assert.equal(said.size, 99 + 9 + 9);
  assert.deepEqual(R.words(1240), ["one thousand", "two hundred", "forty"]);
  assert.deepEqual(R.count({ ten: 2, one: 3 }, false).map((s) => s.say[0]), ["ten", "twenty", "twentyone", "twentytwo", "twentythree"]);
  assert.deepEqual(R.count({ hundred: 2, ten: 4 }, true).map((s) => s.say), [["two hundred"], ["forty"]]);
});
test("the last level starts with two kinds, takes a third and then all four, asks nothing twice in a row and brings back what is due", () => {
  for (const [done, most] of [[0, 2], [3, 3], [6, 4]]) for (let seed = 1; seed < 200; seed++) {
    const q = R.askBig({ random: dice(seed * 31), done, last: 240 });
    assert.equal([...`${q.n}`].filter((d) => d !== "0").length, most, `${done}: ${q.n}`); assert.notEqual(q.n, 240);
    assert.ok([...`${q.n}`].every((d) => +d <= 3), `${q.n}`);
  }
  assert.ok([...Array(40)].some((_, i) => R.askBig({ random: dice(i * 97 + 5), due: ["1300"] }).n === 1300));
});

const root = path.resolve(import.meta.dirname, ".."), out = mkdtempSync(path.join(tmpdir(), "plane-")), PHONE = "390 664", SMALL = "320 568", LYING = "667 375", PHONE_LYING = "844 390", PAD = "820 1180", PAD_LYING = "1180 820", DESK = "1440 900";
test.after(() => rmSync(out, { recursive: true, force: true }));
const play = (name, size, env = {}) => new Promise((yes, no) => execFile("node", ["scripts/play.mjs", "next/games/plane.js", name === "alone" ? "tests/plays/alone.mjs" : `tests/plays/plane-${name}.mjs`, out, ...size.split(" ")], { cwd: root, env: { ...process.env, SEED: "1", ...env }, maxBuffer: 1 << 26 }, (error, text) => {
  const at = text.indexOf("FAILED"), off = text.indexOf("TOUCH OUTSIDE THE SCREEN");
  if (error || at >= 0 || off >= 0) no(new Error(text.slice(Math.max(0, at >= 0 ? at : off), Math.max(0, at >= 0 ? at : off) + 900))); else yes(text);
}));
const first = async (env) => JSON.parse((await play("first", PHONE, env)).match(/FIRST (\{.*\})/)[1]);

// For his start page (tests/next-child.mjs).
for (const [size, env] of [[PHONE, {}], ["320 568", { WRONG: "3" }], ["844 390", {}]]) test(`a child alone, who only does what voice and hand tell him, wins his star (${size.replace(" ", " × ")})`, async () => { const r = JSON.parse((await play("alone", size, { STARS: "1", MOST: "300", ...env })).match(/ALONE (\{.*\})/)[1]); assert.deepEqual(r.bad, []); });
test("the first visit: the app loads the first one, it is not his try, then three flights make a star and the next one begins", async () => {
  const r = await first();
  assert.deepEqual(r.bad, []); assert.equal(r.watched, true); assert.equal(r.nowYou, true); assert.equal(r.tried, 0); assert.equal(r.allTried, r.flights - 1);
  for (const line of r.lines) assert.ok(line.split(" ").length <= 6, line);
});
test("he can take over in the middle of the example, and then it counts as his", async () => {
  const r = await first({ HIS: "1" });
  assert.deepEqual(r.bad, []); assert.equal(r.nowYou, false); assert.equal(r.allTried, r.flights);
});
for (let level = 1; level <= 9; level++) test(`level ${level}: too many, too few, right; pulled over, taken out; a star and the flight after it`, async () => assert.deepEqual((await first({ SEED: "2", LEVEL: `${level}` })).bad, []));
test("in the belly nothing leaves at the first touch, a pulled one follows, and a long pallet answers at its ends", async () => assert.match(await play("belly", PHONE, { SEED: "2" }), /BELLY good/));
test("too few, too many, a nought, a number he reads himself, and no long waits", async () => assert.match(await play("repairs", PHONE, { SEED: "2" }), /REPAIRS all good/));
for (const size of [PHONE, PHONE_LYING, PAD, PAD_LYING, DESK]) test(`sizes tell the truth, and nothing hides the hold, on ${size.replace(" ", " × ")}`, async () => assert.match(await play("sizes", size, { SEED: "2" }), /SIZES true/));
test("a hold filled to the top is never right, at levels 1, 3, 7, 8 and 9", async () => assert.match(await play("full", PHONE, { SEED: "4" }), /FULL never right/));
for (const size of [PHONE, SMALL, LYING, PHONE_LYING, PAD, PAD_LYING, DESK]) test(`what matters is whole, apart and answers a touch on ${size.replace(" ", " × ")}`, async () => assert.match(await play("seen", size, { SEED: "2" }), /SEEN all whole/));
for (const [seed, size] of [[1, PHONE], [2, PAD_LYING], [3, PAD], [4, DESK], [5, SMALL], [6, LYING]]) test(`after a storm of touches he can still play, at home it is quiet and nothing grows (${seed})`, async () => assert.match(await play("storm", size, { SEED: `${seed}` }), /CALM/));
