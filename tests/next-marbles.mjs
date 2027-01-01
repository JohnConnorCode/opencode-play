/* The marble run: its letters as plain rules, the ball's way through the machine, and the game played as a child plays it, without a browser (scripts/play.mjs).
   node --test tests/next-marbles.mjs     one of them by hand: SEED=7 node scripts/play.mjs next/games/marbles.js tests/plays/marbles-storm.mjs out 390 664 */
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { slow } from "./plays/slow.mjs";
import { ask, clash, apart, poolOf } from "../next/games/marbles-rules.js";
import { PIECES, layout, route } from "../next/games/marbles-run.js";
import { rules } from "../next/engine/levels.js";
import { begins, sounds } from "../next/engine/words.js";

test("over 3,000 questions one and only one pipe is right, on every place as often", () => {
  let n = 0; const places = {}, seen = {};
  for (let level = 1; level <= 5; level++) {
    let had = []; const count = level >= 4 ? 4 : 3;
    for (let i = 0; i < 700; i++, n++) {
      const q = ask(rules("sound", level), { had }); had = [...had, q.letter, q.word].slice(-8);
      assert.equal(q.letters.length, count); assert.equal(new Set(q.letters).size, count);
      assert.deepEqual(q.letters.filter((l) => l === sounds(q.word)[0]), [q.letter], `level ${level}: ${q.word} → ${q.letters}`);
      for (const a of q.letters) for (const b of q.letters) if (a !== b) assert.ok(!clash(a, b), `${q.letters}`);
      assert.ok(!q.letters.includes("x"));
      for (const l of q.letters) if (l !== q.letter) assert.ok(begins(l).includes(q.peeps[l]), l);
      if (level === 1) for (const a of q.letters) for (const b of q.letters) if (a !== b) assert.ok(apart(a, b), `${q.letters}`);
      const at = (places[count] ||= Array(count).fill(0)); at[q.letters.indexOf(q.letter)]++;
      (seen[level] ||= { letters: new Set(), words: new Set() }).letters.add(q.letter); seen[level].words.add(q.word);
    }
    assert.equal(seen[level].letters.size, poolOf(rules("sound", level)).length, "every letter of the level comes");
    assert.ok(seen[level].words.size > seen[level].letters.size, "the things of a letter change");
  }
  assert.ok(n >= 3000);
  for (const at of Object.values(places)) for (const k of at) assert.ok(Math.abs(k / at.reduce((a, b) => a + b) - 1 / at.length) < 0.04, `${at}`);
});
test("what is due comes first", () => {
  let due = 0; for (let i = 0; i < 400; i++) due += ask(rules("sound", 1), { due: ["a"] }).letter === "a"; assert.ok(due > 240, `${due}`);
});
test("the ball's way: from its pipe to the basket in five to eight seconds, without a jump", () => {
  for (const wide of [false, true]) for (let n = 0; n <= PIECES.length + 1; n++) {
    const L = layout(wide, n), r = route(L, 1.9), end = r.at(r.total);
    assert.ok(r.total >= 5 && r.total <= 8, `${n}: ${r.total}`); assert.ok(end.distanceTo(L.basket) < 0.8, `${n}: ends at ${end.toArray()}`);
    let last = r.at(0); for (let t = 1 / 60; t <= r.total; t += 1 / 60) { const p = r.at(t); assert.ok(p.distanceTo(last) < 0.5, `${wide} ${n}: a jump at ${t.toFixed(2)}`); last = p; }
    assert.deepEqual(PIECES.filter((x) => L.have.has(x)), PIECES.slice(0, n));
    for (const name of PIECES.slice(0, n)) assert.ok(r.marks.some((m) => m.what === name), `${wide} ${n}: the ball passes by the ${name}`);
  }
});

const root = path.resolve(import.meta.dirname, ".."), out = mkdtempSync(path.join(tmpdir(), "marbles-")), PHONE = "390 664", SMALL = "320 568", LYING = "667 375", WIDE = "844 390", PAD = "820 1180", PAD_LYING = "1180 820", DESK = "1440 900";
test.after(() => rmSync(out, { recursive: true, force: true }));
const play = (name, size, env = {}) => new Promise((yes) => execFile("node", ["scripts/play.mjs", "next/games/marbles.js", `tests/plays/${name === "alone" ? "" : "marbles-"}${name}.mjs`, out, ...size.split(" ")], { cwd: root, env: { ...process.env, SEED: "1", ...(name === "alone" && { PLAIN: "1" }), ...env }, maxBuffer: 1 << 26 }, (_, text) => { assert.doesNotMatch(text, /FAILED/, text.slice(text.indexOf("FAILED"), text.indexOf("FAILED") + 700)); assert.doesNotMatch(text, /TOUCH OUTSIDE THE SCREEN/); yes(text); }));
const first = async (env) => JSON.parse((await play("first", PHONE, env)).match(/FIRST (\{.*\})/)[1]);

test("the first visit: two pipes and the hand, he does the rest, and the machine grows with each star", async () => {
  const r = await first();
  assert.equal(r.one, 2, "two different first sounds"); assert.equal(r.shown, true, "following the hand is recorded as supported"); assert.ok(r.hand < 8, `${r.hand} s`);
  assert.equal(r.kept, true, "after a miss everything stays"); assert.equal(r.taught, true, "the wrong pipe says its letter and its thing, then the question again"); assert.equal(r.helped, true, "after the second miss the hand goes to the right pipe"); assert.equal(r.held, true, "and brings no third");
  assert.deepEqual(r.first, { stars: 1, piece: 1, has: true }); assert.deepEqual(r.second, { stars: 2, piece: 2 });
  assert.equal(r.lines.filter((x) => x === "A new piece!").length, 2);
  for (const line of r.lines) assert.ok(line.split(" ").length <= 6 && !/wrong|oops|quick|hurry/i.test(line), line);
});
for (const size of [PHONE, PAD, WIDE]) test(`the ball let go on the big letter is an answer too, a little way up it only rolls back (${size})`, async () => assert.deepEqual(JSON.parse((await play("drop", size, { SEED: "5" })).match(/DROP (\{.*\})/)[1]), { right: 3, wrong: 1, back: 3, lost: 1, tried: 4 }));
// For his start page (tests/next-child.mjs).
for (const [size, env] of [[PHONE, {}], [SMALL, {}], [WIDE, {}], [PHONE, { WRONG: "2" }]]) test(`a child alone, who only does what voice and hand tell him, wins two stars (${size.replace(" ", " × ")}${env.WRONG ? ", one touch beside" : ""})`, async () => { const r = JSON.parse((await play("alone", size, { STARS: "2", MOST: "400", ...env })).match(/ALONE (\{.*\})/)[1]); assert.deepEqual(r.bad, []); });
test("with a recording of the letter's sound the sound itself is the question", async () => { const r = await first({ VOICE: "1" }); assert.equal(r.asked, true); });
for (const level of ["3", "4", "5"]) test(`two stars at level ${level}`, async () => assert.equal((await first({ LEVEL: level, SEED: level })).second.stars, 2));
for (const size of [PHONE, SMALL, LYING, WIDE, PAD, PAD_LYING, DESK]) test(`everything that matters is whole and big enough on ${size.replace(" ", " × ")}`, async () => assert.match(await play("seen", size), /SEEN all whole/));
test("with four pipes and every piece it is still whole", async () => { for (const size of [PHONE, WIDE]) assert.match(await play("seen", size, { N: "6", LEVEL: "4", SEED: "5" }), /SEEN all whole/); });
for (const [seed, size] of [[1, PHONE], [2, PAD_LYING], [3, WIDE], [4, SMALL], [5, PAD], [6, LYING]]) test(`after a storm of touches he can still play, and at home it is quiet (${seed})`, async () => assert.match(await play("storm", size, { SEED: String(seed) }), /CALM/));
// What an outside tester found: the thing in the ball was too small to name, the next question came too late, and he did not see where the ball goes. (The size of the ball and of the thing is in the checks of the screens above.)
for (const [size, level, seed] of [[PHONE, "1", "2"], [SMALL, "5", "5"], [WIDE, "3", "3"], [PAD, "5", "2"]]) test(`the next ball waits within five and a half seconds, nothing is spoken over, a tap shows the way, every funnel is wide to the finger (${size})`, async () => {
  const r = JSON.parse((await play("quick", size, { LEVEL: level, SEED: seed, ALL: size === PHONE ? "1" : "" })).match(/QUICK (\{.*\})/)[1]);
  assert.deepEqual(r.over, [], "one line over another");
  assert.ok(r.waits.length > 0 && r.waits.every((t) => t <= 5.5), `the next ball after ${r.waits} s`); assert.equal(r.both, 3, "while the last one rolls");
  assert.ok(r.says, "a tap: the word, a hop to the letters, nothing counted"); assert.equal(r.opened[0], true); assert.ok(r.opened.slice(1).every((t) => t >= 0.2), `the funnels one after the other: ${r.opened}`);
  assert.equal(r.chose, true); assert.deepEqual(r.narrow, [], "a funnel or letter narrower than 72 points to touch"); assert.ok(r.rim, "the top of the ball is the ball");
  assert.deepEqual(r.thin, [], "a thing fills less than three quarters of its ball");
});
test("building the screen and thinking for one picture stay short", async () => {
  let open = 999; const once = async () => { const text = await play("seen", PAD, { SLOWS: "1" }); open = Math.min(open, +text.match(/open after (\d+) ms/)[1]); return text; };
  assert.deepEqual(await slow(once, 8), []); for (let k = 0; k < 5 && open >= 150; k++) await once(); assert.ok(open < 150, open + " ms");
});
for (const [size, margin] of [[PHONE, "10"], ["600 1050", "0"]]) test(`a toy he sees beside a letter tower is the toy; the wheels turn with his finger; the hand carries the ball (${size})`, async () => {
  const r = JSON.parse((await play("hands", size, { SEED: "2", MARGIN: margin })).match(/HANDS (\{.*\})/)[1]);
  assert.deepEqual(r.hand, { pulls: true, onBall: true, in: true });
  assert.deepEqual(r.toy, { found: true, hitToy: true, answered: false }, "a toy he sees beside a tower is the toy");
  assert.ok(r.wheels.length >= 3, `${r.wheels.length} wheels`);
  for (const [follows, rolls] of r.wheels) assert.ok(follows > 0.8 && rolls > 0.05, `${r.wheels}`); // The last quarter turn.
  assert.equal(r.busy, false, "no wheel answered the question for him");
});
