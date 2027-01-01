/* The roller coaster: its rail and its ride as plain rules, and the game played as a child plays it, without a browser (scripts/play.mjs).
   node --test tests/next-coaster.mjs     one of them by hand: SEED=7 node scripts/play.mjs next/games/coaster.js tests/plays/coaster-storm.mjs out 390 664 */
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { slow } from "./plays/slow.mjs";
import { GAP, PIECES, coat, layout, ride } from "../next/games/coaster-track.js";
import { askEar, fits } from "../next/engine/ears.js";
import { rules } from "../next/engine/levels.js";

const ALL = [...Array(PIECES.length + 3).keys()];
test("each star adds one piece, after them all a new colour", () => {
  for (const n of ALL) assert.deepEqual(PIECES.filter((x) => layout(n).has(x)), PIECES.slice(0, n));
  assert.notEqual(coat(PIECES.length + 1), coat(PIECES.length)); assert.equal(coat(0), coat(PIECES.length));
});
test("the rail is one closed, smooth line over the ground, level and straight in the station", () => {
  for (const n of ALL) {
    const t = layout(n), a = t.frame(0), b = t.frame(0);
    for (let s = 0; s < t.long; s += 0.25) { t.frame(s, a); t.frame(s + 0.25, b); assert.ok(a.p.distanceTo(b.p) < 0.35, `${n}: a gap at ${s}`); assert.ok(a.t.angleTo(b.t) < 0.4, `${n}: a kink at ${s}`); assert.ok(a.u.angleTo(b.u) < 0.4, `${n}: the rail twists at ${s}`); assert.ok(a.p.y > 0.4, `${n}: in the ground at ${s}`); }
    for (const x of [-5.5, -2.75, 0, 2.2]) { const f = t.frame(t.home + x); assert.ok(Math.abs(f.p.x - x) < 0.05 && Math.abs(f.p.y - 1) < 0.02 && f.t.x > 0.99 && f.u.y > 0.99, `${n}: the car at ${x} does not stand level`); }
  }
});
test("in a loop and in the corkscrew the riders are upside down at the top", () => {
  const t = layout(PIECES.length);
  for (const name of ["loop", "loop2", "corkscrew"]) { const [a, b] = t.ranges[name]; let low = 1; for (let s = a; s < b; s += 0.25) low = Math.min(low, t.frame(s).u.y); assert.ok(low < -0.8, `${name} ${low}`); }
});
test("the ride: pulled up slowly, fast because it came down, and it stops exactly in the station", () => {
  for (const n of ALL) {
    const t = layout(n), r = ride(t, t.home + 2 * GAP), o = t.frame(0); let time = 0, fastest = 0, low = 9, lifted = 0, slow = 99;
    while (r.step(1 / 60)) { time += 1 / 60; if (r.chain) lifted = time; else if (r.end - r.s > 9) slow = Math.min(slow, r.v); if (r.v > fastest) { fastest = r.v; low = t.frame(r.s - 1.6, o).p.y; } assert.ok(time < 0.5 || r.v >= 0.4 || r.chain, `${n}: it stands still`); assert.ok(time < 40, `${n}: never home`); }
    assert.equal(r.s, t.home + t.long); assert.ok(time > 8.5 && time < 13.5, `${n}: ${time.toFixed(1)} s`); assert.ok(lifted > 2.5 && lifted < 7, `${n}: lift ${lifted.toFixed(1)} s`);
    assert.ok(fastest > 12 && fastest < 16.5 && low < 3, `${n}: fastest ${fastest.toFixed(1)} at height ${low.toFixed(1)}`); assert.ok(slow > 2, `${n}: too slow after the lift, ${slow.toFixed(1)}`);
  }
});
test("the loops are three and a half cars high, drop-shaped: tight at the top, and entered without a kink", () => {
  const t = layout(PIECES.length);
  for (const name of ["loop", "loop2"]) {
    const [a, b] = t.ranges[name], bend = (s) => t.frame(s - 0.4).t.angleTo(t.frame(s + 0.4).t) / 0.8; let low = 99, high = -99, top = a;
    for (let s = a; s <= b; s += 0.25) { const y = t.frame(s).p.y; low = Math.min(low, y); if (y > high) { high = y; top = s; } }
    assert.ok(high - low >= 3.5 * 2.46, `${name}: ${(high - low).toFixed(1)} high`); assert.ok(bend(top) > bend(a + 1) * 1.6 && bend(a) < bend(top) * 0.75, `${name}: not the shape of a drop`);
  }
});
test("at every level exactly one of the three belongs to the passenger", () => {
  for (let level = 1; level <= 4; level++) for (let i = 0; i < 80; i++) { const q = askEar(rules("ear", level)); assert.equal(q.all.length, 3); assert.deepEqual(q.all.filter((x) => fits(q.do, q.with, x)), [q.right], `level ${level}: ${q.with} → ${q.all}`); }
});

test("one rule for one level: nothing else sounds as if it belonged", () => {
  const hot = { due: () => [], knows: () => "new", data: { run: { ear: 3 } } }; // After two in a row, when the others sound more alike.
  for (let level = 1; level <= 4; level++) for (let i = 0; i < 250; i++) {
    const q = askEar(rules("ear", level), { keep: i % 2 ? hot : undefined }), what = `level ${level}: ${q.with} → ${q.right} of ${q.all}`;
    if (q.do === "last") { assert.ok(!fits("rhyme", q.with, q.right), "the right one rhymes as well, " + what); assert.ok(!q.all.some((x) => x !== q.right && fits("last", q.with, x)), what); }
    if (q.do === "first") assert.ok(!q.all.some((x) => fits("rhyme", q.with, x)), "a wrong one rhymes, " + what);
  }
});

const root = path.resolve(import.meta.dirname, ".."), out = mkdtempSync(path.join(tmpdir(), "coaster-")), PHONE = "390 664", SMALL = "320 568", LYING = "667 375", WIDE = "844 390", PAD = "820 1180", PAD_LYING = "1180 820", DESK = "1440 900";
test.after(() => rmSync(out, { recursive: true, force: true }));
const play = (name, size, env = {}) => new Promise((yes) => execFile("node", ["scripts/play.mjs", "next/games/coaster.js", name === "alone" ? "tests/plays/alone.mjs" : `tests/plays/coaster-${name}.mjs`, out, ...size.split(" ")], { cwd: root, env: { ...process.env, SEED: "1", ...env }, maxBuffer: 1 << 26 }, (_, text) => { assert.doesNotMatch(text, /FAILED/, text.slice(text.indexOf("FAILED"), text.indexOf("FAILED") + 700)); assert.doesNotMatch(text, /TOUCH OUTSIDE THE SCREEN/); yes(text); }));
const first = async (env) => JSON.parse((await play("first", PHONE, env)).match(/FIRST (\{.*\})/)[1]);

// For his start page (tests/next-child.mjs).
for (const [size, env] of [[PHONE, {}], [SMALL, {}], [WIDE, {}], [PHONE, { WRONG: "2" }]]) test(`a child alone, who only does what voice and hand tell him, wins a star (${size.replace(" ", " × ")}${env.WRONG ? ", touches beside it once" : ""})`, async () => { const r = JSON.parse((await play("alone", size, { PLAIN: "1", STARS: "1", MOST: "400", ...env })).match(/ALONE (\{.*\})/)[1]); assert.deepEqual(r.bad, []); });
test("the first visit: it shows the first pair, he does the rest, and the coaster grows with each star", async () => {
  const r = await first();
  assert.equal(r.shown, true, "what the app does itself is not his try"); assert.equal(r.kept, 3, "after a miss everything stays"); assert.equal(r.helped, true, "after the second miss the hand goes to the right one");
  assert.deepEqual([r.after2, r.atLever], [0, 1], "the pair with two misses brings no third");
  assert.deepEqual(r.first, { stars: 0, coaster: 0, goal: 1 }); assert.deepEqual(r.second, { stars: 1, coaster: 1, pieces: ["loop"] }); assert.deepEqual(r.third, { stars: 2, coaster: 2 });
  assert.ok(r.lines[0].startsWith("Which one") && r.lines.indexOf("Now you!") > 0, "the example says the rule"); assert.ok(r.lines.includes("Now you!") && r.lines.includes("Pull the golden lever!") && r.lines.includes("A new piece!"));
});
test("the ride is 8 to 14 seconds, what he touches does its own act, and he goes on at once", async () => {
  const r = await first();
  for (const s of r.rides) assert.ok(s >= 8 && s <= 14, `the ride takes ${s} s`);
  assert.equal(r.whistled, true, "Pip's car whistles"); assert.equal(r.own, true, "the one he touches does its own act and sound"); assert.equal(r.hurried, true, "a touch beside the train lets it go quicker");
  assert.ok(r.back <= 1.5, `the next three come ${r.back} s after the train`); assert.ok(r.after <= 2.5, `after a star and a touch: ${r.after} s`); assert.ok(r.wheees >= 3);
});
for (const level of [1, 2, 3, 4]) test(`level ${level}: the rule is spoken every time, then why; a tap steps a thing out and it leans to the seat`, async () => {
  const r = JSON.parse((await play("rule", PHONE, { LEVEL: String(level), SEED: String(level) })).match(/RULE (\{.*\})/)[1]);
  assert.ok(r.named && r.stays && r.out >= 0.35 && r.bigger >= 1.15, `one tap: it says its name and steps out ${r.out}, ${r.bigger}`); assert.ok(r.leans === 2 && r.lit, `it leans ${r.leans} times to the lit seat`);
  assert.ok(r.back < 0.1 && r.other >= 0.35 && r.again >= 1, "a tap on another sends the first back; left alone, the hand goes to the right one"); assert.ok(r.sent && r.little && r.pulled, "a second tap or a good pull seats it, a little one does not");
  assert.ok(r.first && r.right, "after the right one, the two names"); assert.ok(r.miss, "after a miss: the wrong pair, then the rule");
  assert.deepEqual([...new Set(r.dos)], [rules("ear", level).do]); assert.deepEqual(r.unsaid, [], "the right beginning and the name, before he can choose");
  assert.ok(r.tapped && r.idle, "again when he taps the passenger, and after eight seconds");
  assert.ok(r.example <= 9, `the example takes ${r.example} s`); assert.equal(r.about, 1, "he taps about after his right answer: the part of the star is still his");
});
test("he can take over from the example, and then it counts as his", async () => {
  const r = await first({ HIS: "1" }); assert.equal(r.shown, false); assert.ok(!r.lines.includes("Now you!")); assert.ok(r.tried.length >= 9);
});
test("nobody talks long, and nobody says wrong", async () => {
  for (const line of (await first()).lines) assert.ok(line.split(" ").length <= 6 && !/wrong|oops|quick|hurry/i.test(line), line);
});
for (const level of ["2", "3", "4"]) test(`a whole job and two more at level ${level}`, async () => assert.equal((await first({ LEVEL: level, SEED: level })).third.stars, 2));
for (const size of [PHONE, SMALL, LYING, WIDE, PAD, PAD_LYING, DESK]) test(`everything that matters is whole and big enough on ${size.replace(" ", " × ")}`, async () => assert.match(await play("seen", size), /SEEN all whole/));
test("with every piece the ride is still whole", async () => assert.match(await play("seen", PAD_LYING, { N: "6", SEED: "5" }), /SEEN all whole/));
for (const [seed, size] of [[1, PHONE], [2, PAD_LYING], [3, WIDE], [4, SMALL], [5, PAD], [6, LYING]]) test(`after a storm of touches he can still play, and at home it is quiet (${seed})`, async () => assert.match(await play("storm", size, { SEED: String(seed), STEPS: "220" }), /CALM/));
test("building the screen and thinking for one picture stay short", async () => {
  let open = 999; const once = async () => { const text = await play("seen", PAD, { SLOWS: "1" }); open = Math.min(open, +text.match(/open after (\d+) ms/)[1]); return text; };
  assert.deepEqual(await slow(once, 8), []); for (let k = 0; k < 5 && open >= 150; k++) await once(); assert.ok(open < 150, open + " ms");
});
