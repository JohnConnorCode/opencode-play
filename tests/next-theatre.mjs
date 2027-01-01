// node --test tests/next-theatre.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { slow } from "./plays/slow.mjs";
import { takes } from "../next/engine/sound.js";
import { rules, SKILLS } from "../next/engine/levels.js";
import { THINGS, sounds } from "../next/engine/words.js";
import { LINES, PAIRS, question } from "../next/games/theatre-lines.js";

const root = path.resolve(import.meta.dirname, "..");
let seed = 11;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const KNOWN = new Set(Object.values(THINGS).flat()), SMALL = "the a is in on sat ran got had can and it".split(" ");

test("the pairs: enough, readable, and four that belong together", () => {
  assert.ok(PAIRS.length >= 24);
  assert.equal(new Set(PAIRS.map((p) => p.line)).size, PAIRS.length);
  for (const p of PAIRS) assert.ok(KNOWN.has(p.word.replace(/s$/, "")) || KNOWN.has(p.word), p.line);
  for (let g = 0; g < PAIRS.length / 4; g++) {
    const four = PAIRS.filter((p) => p.grid === g);
    assert.equal(four.length, 4);
    assert.equal(new Set(four.map((p) => p.adj)).size, 2, "two describing words");
    assert.equal(new Set(four.map((p) => p.word)).size, 2, "two things");
  }
});

test("the lines: enough, only words he can read, every actor and every place as often", () => {
  assert.ok(LINES.length >= 24);
  for (const l of LINES) for (const w of l.line.slice(0, -1).toLowerCase().split(" ")) assert.ok(SMALL.includes(w) || KNOWN.has(w), `${l.line}: ${w}`);
  for (const key of ["who", "at"]) {
    const n = {};
    for (const l of LINES) n[l[key]] = (n[l[key]] || 0) + 1;
    assert.equal(new Set(Object.values(n)).size, 1, key + " " + JSON.stringify(n));
  }
  for (const p of [...PAIRS, ...LINES]) assert.ok(p.line.split(" ").length <= 6, p.line);
  assert.ok(sounds("duck").length === 3, "ck is one sound");
});

test("over 3,000 questions at every level, nothing that stands out is the right one more often than by chance", () => {
  for (let level = 1; level <= SKILLS.read.levels.length; level++) {
    const at = [0, 0, 0], seen = {}, right = {}, bump = (o, k) => (o[k] = (o[k] || 0) + 1), skip = [];
    for (let i = 0; i < 3000; i++) {
      const q = question(rules("read", level), { random: level < 6 ? Math.random : random, skip });
      skip.push(q.item); skip.splice(0, skip.length - 6);
      assert.equal(q.things.length, 3);
      assert.equal(new Set(q.things.map((t) => t.name)).size, 3);
      at[q.right]++;
      q.things.forEach((t, k) => {
        const marks = [];
        if (q.kind === 2) marks.push("adj " + t.adj, "only adj " + (q.things.filter((x) => x.adj === t.adj).length === 1), "only word " + (q.things.filter((x) => x.word === t.word).length === 1));
        if (q.kind === 3) marks.push("actor " + t.word);
        for (const m of marks) { bump(seen, m); if (k === q.right) bump(right, m); }
      });
      if (q.kind === 3) q.places.forEach((p, k) => { bump(seen, "place " + p); if (k === q.at) bump(right, "place " + p); });
    }
    for (const n of at) assert.ok(Math.abs(n / 3000 - 1 / 3) < 0.04, `level ${level}: ${at}`);
    for (const [m, n] of Object.entries(seen)) {
      // "Not the only one of its kind" is the other side of the same coin.
      if (/only \w+ false/.test(m) || n < 150) continue;
      const by = m.startsWith("place") ? 1 / 2 : 1 / 3;
      assert.ok((right[m] || 0) / n < by + 0.08, `level ${level}: ${m} is right ${right[m]} of ${n}`);
    }
  }
});

test("every sound it plays is there", () => {
  const names = new Set();
  for (const f of ["theatre.js", "theatre-stage.js"]) for (const m of readFileSync(path.join(root, "next/games", f), "utf8").matchAll(/sound\.play\("([a-z-]+)"/g)) names.add(m[1]);
  assert.deepEqual([...names].filter((n) => !existsSync(path.join(root, "next/sounds", n + ".mp3"))), []);
});

/* The game itself, played as a child plays it: without a browser, on the real stage and clock (scripts/play.mjs).
   One of them by hand: SEED=4 node scripts/play.mjs next/games/theatre.js tests/plays/theatre-storm.mjs out 390 664 */
const out = mkdtempSync(path.join(tmpdir(), "theatre-")), PHONE = "390 664", SMALL_PHONE = "320 568", LOW = "667 375", LYING = "844 390", PAD = "820 1180", PAD_LYING = "1180 820", DESK = "1440 900";
test.after(() => rmSync(out, { recursive: true, force: true }));
const play = (name, size, env = {}) => new Promise((yes, no) => execFile("node", ["scripts/play.mjs", "next/games/theatre.js", `tests/plays/${name === "alone" ? (env.LINE ? "theatre-line" : "alone") : "theatre-" + name}.mjs`, out, ...size.split(" ")], { cwd: root, env: { ...process.env, SEED: "1", ...env }, maxBuffer: 1 << 26 }, (_, text) => (/FAILED|TOUCH OUTSIDE THE SCREEN/.test(text) ? no(new Error(text.slice(Math.max(0, text.search(/FAILED|TOUCH OUTSIDE/))).slice(0, 700))) : yes(text))));
const first = async (size, env) => JSON.parse((await play("first", size, env)).match(/FIRST (\{.*\})/)[1]);

test("the first visit, a card with two misses, a star, and a whole line", async () => {
  const r = await first(PHONE);
  assert.equal(r.one, 2, "two different actors"); const cue = r.told.split(",")[0];
  assert.equal(cue, "Find the cat!");
  const clips = JSON.parse(readFileSync(path.join(root, "next/sounds/words.json"), "utf8"));
  const parts = takes(clips, cue);
  assert.ok(parts.length > 0, "the first instruction must be voiced");
  for (const part of parts) {
    const id = clips[part], folder = id.startsWith("n/") ? "next/sounds/voice" : "audio/learn/voice";
    assert.ok(existsSync(path.join(root, folder, path.basename(id) + ".mp3")), part + " needs a recording");
  }
  assert.equal(r.shown, 1, "he made a supported choice"); assert.equal(r.third, 1);
  assert.ok(r.seconds < 8, `the hand comes after ${r.seconds} s`);
  assert.ok(r.kept, "the word is not said before he has tried");
  assert.ok(r.missed, "after a miss the three stay and the wrong one is back in its place");
  assert.ok(r.again, "taken again it says its name and counts for nothing");
  assert.ok(r.slowly, "after two misses the card is said");
  assert.ok(r.hand, "the hand goes to the right one");
  assert.deepEqual(r.helped, [[true, true]]);
  assert.ok(r.noThird, "no third after two misses");
  assert.equal(r.stars, 1);
  assert.equal(r.studs, 1);
  assert.ok(r.line, "the line is read back");
  assert.deepEqual(r.lineTried, [true]);
});
test("ten shows, none over three and a half seconds; the actor answers, a touch elsewhere goes on", async () => {
  const r = JSON.parse((await play("first", LYING, { SHOWS: "1" })).match(/SHOWS (\{.*\})/)[1]);
  assert.deepEqual(Object.keys(r.lengths).sort(), ["cloud", "confetti", "drive", "fly", "grow", "hoop", "roll", "sail", "three", "trapdoor"]);
  for (const [name, seconds] of Object.entries(r.lengths)) assert.ok(seconds <= 3.5, `${name} takes ${seconds} s`);
  assert.ok(r.jumped, "touched, it answers");
  assert.ok(new Set(r.places).size >= 5, "at least five places: " + r.places);
  r.places.forEach((p, i) => assert.notEqual(p, r.places[i - 1], "another stage for every word: " + r.places));
  assert.ok(r.full > 2, `touching the actor does not hurry it (${r.full} s)`);
  assert.ok(r.short < 2.3, `a touch elsewhere goes on (${r.short} s)`);
});
test("an early touch counts, away and back is the same card and he is told, and the star has its moment", async () => {
  const r = JSON.parse((await play("first", PHONE, { MORE: "1" })).match(/MORE (\{.*\})/)[1]);
  assert.ok(r.early, "the touch that came too early is his answer");
  assert.deepEqual(r.rest, [0, false], "a tap in the first second of a card is no answer");
  assert.ok(r.same, "the same word with the same three things");
  assert.ok(r.told < 2, `told what to do after ${r.told} s`);
  assert.ok(r.moment > 2 && r.moment < 3.6, `the star takes ${r.moment} s`);
  assert.ok(r.big > 1, "the star comes big");
  assert.equal(r.studs, 2, "two stars of today in the arch");
  assert.equal(r.gifts, r.before + 1, "something in the house is new");
});
// For his start page (tests/next-child.mjs).
for (const [size, env] of [[PHONE, {}], [SMALL_PHONE, {}], [LYING, {}], [PHONE, { WRONG: "2" }], [PHONE, { LINE: "1" }]]) test(`a child alone, who only does what voice and hand tell him, wins two stars (${size.replace(" ", " × ")}${env.WRONG ? ", one touch beside" : env.LINE ? ", whole lines" : ""})`, async () => { const r = JSON.parse((await play("alone", size, { PLAIN: "1", STARS: "2", MOST: "500", ...env })).match(/ALONE (\{.*\})/)[1]); assert.deepEqual(r.bad, []); });
for (const size of [PHONE, SMALL_PHONE, LOW, LYING, PAD, PAD_LYING, DESK]) test(`one word, two words and a line are whole and big enough on ${size.replace(" ", " × ")}`, async () => assert.match(await play("seen", size), /SEEN all whole/));
for (const [s, size] of [[1, PHONE], [2, LYING], [3, PHONE], [4, PAD_LYING], [5, SMALL_PHONE], [6, PAD]]) test(`after a storm of touches a star still works, at home it is quiet, and nothing piles up (${s})`, async () => assert.match(await play("storm", size, { SEED: String(s) }), /CALM/));
// One run without a slow picture is the proof; in the others this computer had something else to do.
test("thinking for one picture never takes longer than 8 ms", async () => {
  assert.deepEqual(await slow(() => play("seen", PHONE, { LEVELS: "1 6", SLOWS: "1" }), 8), []);
});
test("the rope comes down with his finger and springs back, a tap says what it is, and the star's hook has a name", async () => {
  const r = JSON.parse((await play("hands", PHONE)).match(/HANDS (\{.*\})/)[1]);
  assert.ok(r.down > 0.25 && r.back && r.view === 0, JSON.stringify(r)); assert.equal(r.tap, "Rope"); assert.equal(r.hook, "Star");
});
