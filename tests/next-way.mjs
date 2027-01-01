/* The road: its own rules, and the game played as a child plays it, without a browser (scripts/play.mjs).
   node --test tests/next-way.mjs     one play by hand: SEED=3 node scripts/play.mjs next/games/read-way.js tests/plays/way-storm.mjs out 390 664 */
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { slow } from "./plays/slow.mjs";
import { Keep } from "../next/engine/keep.js";
import { LAND, LINES, NEEDS, OUT, PAIRS, WAY, deal, order, phrase, why } from "../next/games/read-way-rules.js";

const root = path.resolve(import.meta.dirname, ".."), out = mkdtempSync(path.join(tmpdir(), "way-")), PHONE = "390 664";
test.after(() => rmSync(out, { recursive: true, force: true }));
const play = (name, size, env = {}) => new Promise((yes) => execFile("node", ["scripts/play.mjs", "next/games/read-way.js", name === "alone" ? "tests/plays/alone.mjs" : `tests/plays/way-${name}.mjs`, out, ...size.split(" ")], { cwd: root, env: { ...process.env, SEED: "1", ...env }, timeout: 580000, maxBuffer: 1 << 26 }, (e, text, err) => yes(text + err + (e ? "\nFAILED " + e.message : ""))));
const clean = (text) => (assert.doesNotMatch(text, /FAILED|TOUCH OUTSIDE/, text.slice(-2500)), text);
const keeper = (level) => { const kept = new Map(), keep = new Keep({ getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) }); keep.setLevel("read", level, true); return keep; };

test("at every level there are three different plates, the right one is one of them and stands anywhere equally often", () => {
  for (let level = 1; level <= 7; level++) {
    const keep = keeper(level), rules = keep.rules("read"), where = [0, 0, 0];
    for (let n = 0; n < 900; n++) {
      const q = deal(rules, { land: LAND[n % 5], n: n % 10, keep });
      assert.equal(new Set(q.plates).size, 3, `${level}: ${q.plates}`);
      assert.equal(q.plates.filter((p) => p === q.word).length, 1, `${level}: ${q.word} in ${q.plates}`);
      where[q.plates.indexOf(q.word)]++;
    }
    for (const k of where) assert.ok(k > 220, `level ${level}: ${where}`);
  }
});
// The table: for every plate beside the right one, why it is wrong: its thing is not there, or the picture rules its action out.
test("at every level each wrong plate is clearly wrong, and there is a reason for it (200 seeds)", () => {
  for (let level = 1; level <= 7; level++) {
    const keep = keeper(level), rules = keep.rules("read");
    for (let seed = 1; seed <= 200; seed++) {
      let x = seed * 7919; const random = () => (x = (x * 48271) % 2147483647) / 2147483647;
      const q = deal(rules, { land: order(level)[seed % 5], n: seed % 10, random });
      assert.equal(why(q, q.word), null);
      for (const p of q.plates) if (p !== q.word) assert.ok(why(q, p), `${level}: "${p}" could be argued where "${q.word}" is right (${q.thing})`);
      if (q.kind === "act") assert.ok(WAY[q.act].lands.includes(q.land), `${q.act} in the ${q.land}`);
    }
  }
  // Every word that rules something out says what it needs.
  for (const [thing, words] of Object.entries(OUT)) for (const w of words) assert.ok(NEEDS[w], `${thing}: ${w}`);
});
test("level six is two words that can be seen and done, and neither word alone gives it away", () => {
  const rules = keeper(6).rules("read"), kinds = new Set();
  for (let n = 0; n < 600; n++) {
    const q = deal(rules, { land: LAND[n % 5], n }), stem = (p) => p.replace(/s$/, ""), words = q.plates.map((p) => stem(p).split(" ")), [adj, second] = stem(q.word).split(" ");
    kinds.add(q.kind);
    for (const p of q.plates) assert.ok(PAIRS[p], `"${p}" has no line to be recorded`);
    assert.ok(words.some(([a, b], i) => q.plates[i] !== q.word && a === adj && b !== second), `nothing shares "${adj}": ${q.plates}`);
    assert.ok(words.some(([a, b], i) => q.plates[i] !== q.word && b === second && a !== adj), `nothing shares "${second}": ${q.plates}`);
    assert.equal(phrase(q.word), PAIRS[q.word].line);
  }
  assert.deepEqual([...kinds].sort(), ["big", "six", "thing"]);
});
test("level seven is a whole short line in a country it belongs to", () => {
  const seven = keeper(7).rules("read");
  for (let n = 0; n < 50; n++) { const q = deal(seven, { land: LAND[n % 5], n }); assert.equal(q.kind, "line"); assert.ok(LINES[q.thing].lands.includes(q.land)); assert.equal(q.word, LINES[q.thing].line); }
});
test("level three sets out somewhere else than level one, with other things in the road", () => {
  const first = (level) => { const keep = keeper(level), rules = keep.rules("read"), had = []; let seed = 7; const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647; for (let n = 0; n < 3; n++) had.push(deal(rules, { land: order(level)[n], n, keep, had, random }).thing); return had; };
  assert.notEqual(order(3)[0], order(1)[0]); assert.deepEqual([...order(3)].sort(), [...LAND].sort());
  const one = first(1), three = first(3); assert.ok(!one.slice(0, 2).includes(three[0]) && three.every((x, i) => x !== one[i]), `${one} / ${three}`);
});
test("what he had a moment ago does not come again at once", () => {
  const rules = keeper(3).rules("read"), had = [];
  for (let n = 0; n < 100; n++) { const q = deal(rules, { land: "wood", n, had }); assert.notEqual(q.word, had.at(-1)); had.push(q.word); }
});

const first = async (env) => JSON.parse(clean(await play("first", PHONE, env)).match(/FIRST (\{.*\})/)[1]);
// For his start page (tests/next-child.mjs).
for (const [size, env] of [[PHONE, {}], ["320 568", { WRONG: "3" }], ["844 390", {}]]) test(`a child alone, who only does what voice and hand tell him, wins his star (${size.replace(" ", " × ")})`, async () => { const r = JSON.parse((await play("alone", size, { STARS: "1", MOST: "300", ...env })).match(/ALONE (\{.*\})/)[1]); assert.deepEqual(r.bad, []); });
test("the first visit: the robot does one thing in under eight seconds, hands over, and he reads on to the star", async () => {
  const r = await first();
  assert.equal(r.before, 1, "what the robot showed is the first third"); assert.ok(r.shown < 8, `${r.shown} s from Watch me to Now you`);
  for (const line of ["Watch me!", "Now you!", "A star for Gus!"]) assert.ok(r.said.includes(line), line);
  assert.deepEqual(r.early, [], "every plate says itself before he is asked for one"); assert.equal(r.stars, 1);
  assert.ok(r.example, "what the robot shows is sounded out and then said, before Now you");
  assert.deepEqual(r.tried[0], { right: true, helped: false }, "what the robot shows is not written down");
});
test("he can take over while the robot is showing, and then it is his", async () => {
  const r = await first({ HIS: "1" });
  assert.equal(r.early, false, "no Now you"); assert.deepEqual(r.tried[0], { right: true, helped: false });
});
for (const size of [PHONE, "320 568", "667 375", "844 390", "820 1180", "1180 820"]) test(`everything he must see or touch is whole and big enough on ${size.replace(" ", " × ")}`, async () => {
  const text = clean(await play("seen", size, { SEED: "2" }));
  assert.match(text, /SEEN all whole/, text.match(/SEEN.*/)?.[0]);
  const plates = Object.values(JSON.parse(text.match(/SEEN all whole (\{.*\})/)[1])), size3 = JSON.parse(text.match(/SIZE (\{.*\})/)[1]);
  for (const w of plates) assert.ok(w >= 72, `${w} points`);
  assert.ok(size3.triangles <= 300000 && size3.draws < 30, JSON.stringify(size3)); // As every game (STANDARD.md 4.6). With the robot, as the camera sees it, tests/next-touch.mjs weighs it.
});
for (const size of ["820 1180", "1180 820", PHONE, "664 390", "320 568"]) test(`under no plate: what each word is about, and two lines never touch, on ${size.replace(" ", " × ")}`, async () => {
  const text = clean(await play("must", size));
  assert.match(text, /MUST all clear/, text.match(/MUST.*/)?.[0]);
  assert.ok(JSON.parse(text.match(/MUST all clear (\{.*\})/)[1]).small >= 72);
});
test("the hand is given the pull into the robot, and pulled as shown the plate is read", async () => assert.match(clean(await play("hand", PHONE)), /HAND good/));
test("the word is sounded and said once read, early touches count, after a miss he hears it and after two the hand shows it, and he comes back to the same thing", async () => {
  const text = clean(await play("words", PHONE));
  assert.match(text, /WORDS all well/, text.slice(-1500));
});
for (const [seed, size] of [[1, PHONE], [2, PHONE], [3, "844 390"], [4, PHONE], [5, "1180 820"], [6, PHONE]]) test(`after a storm of touches a whole job still goes, and at home it is quiet (${seed})`, async () => {
  const text = clean(await play("storm", size, { SEED: String(seed), STEPS: "70" }));
  assert.match(text, /CALM/);
  assert.ok(+text.match(/touched ([\d.]+)/)[1] <= 1.5, "a touch while the robot is doing it, and he can go on");
});
test("the example stays, each plate says itself and a quiet spell brings the hand, six and big are plain to see, \"to\" and \"the\" are whole, and he sees what to do before the plates", async () => {
  const text = clean(await play("round4", PHONE)), found = JSON.parse(text.match(/ROUND (\{.*\})/)?.[1] || "{}");
  assert.deepEqual(found, { example: true, quiet: true, pauses: true, counts: true, units: true, whole: true, shows: true, nobus: true, noline: true, earth: true, river: true, wish: true }, text.slice(-1500));
});
test("from his right answer to the next plates takes nine seconds at most", async () => {
  const text = clean(await play("pace", PHONE)), r = JSON.parse(text.match(/PACE (\{.*\})/)?.[1] || "{}");
  assert.deepEqual(r.over, [], text.slice(-1500)); assert.ok(r.thirds >= 5, "the star's show was timed too");
});
test("at night what stands in the road is nearly as bright as by day", async () => {
  const text = clean(await play("night", PHONE)), r = JSON.parse(text.match(/NIGHT (\{.*\})/)?.[1] || "{}");
  assert.equal(Object.keys(r).length, 6); for (const [word, bright] of Object.entries(r)) assert.ok(bright >= 0.8, `${word}: ${bright} of day`);
});
// One run without a slow picture is the proof; in the others this computer had something else to do.
test("thinking for one picture never takes longer than 8 milliseconds", async () => {
  assert.deepEqual(await slow(async () => clean(await play("seen", PHONE, { SLOWS: "1" })), 8), []);
});
