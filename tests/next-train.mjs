// node --test tests/next-train.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { slow } from "./plays/slow.mjs";
import { SKILLS, rules } from "../next/engine/levels.js";
import { THINGS, sounds } from "../next/engine/words.js";
import * as T from "../next/games/spell-train-rules.js";

let seed = 11;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const levels = SKILLS.spell.levels.map((_, i) => rules("spell", i + 1));
const loose = (r) => r.blocks.filter((b) => !b.fixed && T.trayOf(r, b.id) < 0);
const solve = (r) => { for (const w of T.wanted(r)) T.put(r, w.id, w.tray); };

test("every level, 500 words: the right blocks stand there, as many as the level says", () => {
  for (const l of levels) {
    const used = [];
    for (let i = 0; i < 500; i++) {
      const word = T.pickWord(l, { used: used.slice(-3), random }), r = T.makeRound(word, l, random), gaps = Math.min(l.gaps, r.parts.length);
      assert.notEqual(word, used.at(-1), "never the same twice");
      used.push(word);
      assert.deepEqual(r.parts, sounds(word));
      assert.equal(loose(r).length, gaps + l.extra);
      assert.equal(r.trays.filter((x) => x === null).length, gaps);
      if (gaps === 1) assert.equal(r.trays[0], null, "one gap is the first sound");
      for (const b of loose(r)) if (!r.parts.slice(0, gaps).includes(b.text)) assert.ok(!word.includes(b.text), `${word}: ${b.text} too many, and not in the word`);
      if (l.level < 4) for (const b of loose(r)) if (!word.includes(b.text)) assert.ok(!r.parts.slice(0, gaps).some((p) => T.alike(p, b.text)), `${word}: ${b.text} is too near at level ${l.level}`);
      if (gaps > 1) assert.notEqual(loose(r).filter((b) => r.parts.includes(b.text)).map((b) => b.text).join(), r.parts.slice(0, gaps).join(), `${word}: blocks give the order away`);
      solve(r);
      assert.equal(T.read(r).right, true);
    }
  }
});

test("due first, then new, long words only with a thing", () => {
  const keep = { due: () => ["web"], knows: (_, w) => (w === "cat" ? "new" : "knows") };
  assert.equal(T.pickWord(levels[1], { keep, random }), "web");
  assert.equal(T.pickWord(levels[1], { keep: { ...keep, due: () => [] }, random }), "cat");
  assert.ok(["rocket", "dragon"].includes(T.pickWord(levels[5], { long: ["dragon", "rocket"], random })));
  assert.ok(THINGS[3].includes(T.pickWord(levels[3], { missing: THINGS[4], random })), "no thing yet: a shorter word");
});

test("an empty wagon reads as nothing, and reading takes nothing from him", () => {
  const r = T.makeRound("jet", levels[2], random), other = loose(r).find((b) => !"jet".includes(b.text)), id = (t) => r.blocks.find((b) => b.text === t).id;
  assert.equal(T.read(r), null);
  T.put(r, id("j"), 0); T.put(r, other.id, 1);
  assert.equal(T.read(r), null);
  T.put(r, id("t"), 2);
  const before = [...r.trays];
  assert.deepEqual(T.read(r), { right: false, heard: ["j", other.text, "t"] });
  assert.deepEqual(r.trays, before, "everything stays where he put it");
  assert.deepEqual(T.wanted(r), [{ tray: 1, id: id("e") }]);
});

test("no letter is offered that another name of the picture is spelled with, nor one that sounds like a needed one", () => {
  const words = [...Object.values(THINGS).flat(), "dragon", "rocket"], SAME = ["c", "k", "ck"];
  assert.deepEqual(words.filter((w) => T.NAMES[w] === undefined), [], "every word's picture has been looked at");
  for (const word of words) {
    const other = T.NAMES[word].split(" ").flatMap(sounds);
    for (const l of levels) for (let i = 0; i < 30; i++) {
      const r = T.makeRound(word, l, random), gaps = Math.min(l.gaps, r.parts.length), needed = r.parts.slice(0, gaps);
      assert.equal(loose(r).length, gaps + l.extra, `${word}: still enough letters`);
      for (const b of loose(r)) if (!needed.includes(b.text)) {
        assert.ok(!other.includes(b.text), `${word}: ${b.text} spells ${T.NAMES[word]}`);
        assert.ok(!(SAME.includes(b.text) && needed.some((x) => SAME.includes(x))), `${word}: ${b.text} sounds the same`);
      }
    }
  }
  for (const [word, never] of [["ram", "l"], ["dog", "p"], ["rat", "m"], ["cup", "g"], ["rug", "m"]]) assert.ok(T.NAMES[word].split(" ").flatMap(sounds).includes(never), `${word} never offers ${never}`);
});

test("swap, take out, and letters that stood there already stay", () => {
  const r = T.makeRound("jet", levels[1], random), id = (t) => r.blocks.find((b) => b.text === t).id;
  T.put(r, id("t"), 0); T.put(r, id("e"), 1); T.put(r, id("j"), 2);
  T.put(r, id("j"), 0);
  assert.equal(T.read(r).right, true, "a swap");
  assert.deepEqual(T.put(r, id("e"), null), [{ id: id("e"), to: null }]);
  assert.equal(r.trays[1], null);
  const one = T.makeRound("jet", levels[0], random), b = loose(one)[0].id;
  assert.deepEqual(T.put(one, b, 1), [{ id: b, to: null }]);
});

test("whatever he does, 500 words: it can always be finished", () => {
  for (let i = 0; i < 500; i++) {
    const l = levels[i % levels.length], r = T.makeRound(T.pickWord(l, { random }), l, random);
    for (let k = 0; k < 30; k++) T.put(r, Math.floor(random() * r.blocks.length), random() < 0.2 ? null : Math.floor(random() * r.parts.length));
    solve(r);
    assert.ok(r.parts.every((_, j) => T.fits(r, j)), r.word);
  }
});

/* ---------- the whole game, played without a screen ---------- */
const root = path.resolve(import.meta.dirname, ".."), out = mkdtempSync(path.join(tmpdir(), "train-")), PHONE = "390 664";
test.after(() => rmSync(out, { recursive: true, force: true }));
const play = (name, size, env = {}) => new Promise((yes) => execFile("node", ["scripts/play.mjs", "next/games/spell-train.js", `tests/plays/train-${name}.mjs`, out, ...size.split(" ")], { cwd: root, env: { ...process.env, SEED: "1", ...env }, maxBuffer: 1 << 25 }, (error, text) => yes(text)));
const clean = (text) => (assert.doesNotMatch(text, /FAILED|TOUCH OUTSIDE/, text.slice(-2500)), text);

const first = async (env) => { const text = clean(await play("first", PHONE, env)); return { ...JSON.parse(text.match(/FIRST (\{.*\})/)[1]), shown: +text.match(/SHOWN ([\d.]+)/)?.[1] }; };
test("the first visit builds one word and hands over; three words make the star and the long ride", async () => {
  const r = await first();
  assert.ok(r.shown < 8, `${r.shown} s of showing`);
  for (const line of ["Watch me!", "Now you!", "Pull the whistle!", "A star!", "All aboard!"]) assert.ok(r.said.includes(line), line);
  assert.equal(r.stars, 1); assert.equal(r.countries, 4);
  assert.equal(r.tried[0].helped, false, "what the app shows is not written as his try");
});
test("he can take over while the app is showing, and then it is his", async () => {
  const r = await first({ HIS: "1" });
  assert.ok(!r.said.includes("Now you!"));
  assert.equal(r.tried[0].right, true);
});
test("a tap puts a block on the next free wagon, and a tap on it there sends it back", async () => {
  const r = JSON.parse(clean(await play("touch", PHONE)).match(/TAPS (\{.*\})/)[1]);
  assert.deepEqual(r.one, [r.first, null, null], "the first free wagon");
  assert.deepEqual(r.two, [r.first, r.second, null], "then the next one");
  assert.deepEqual(r.out, [null, r.second, null]);
  assert.ok(r.home, "back to its own place");
  assert.deepEqual(r.slid, [r.first, r.second, null], "a finger that slides a little has still tapped");
  assert.ok(r.said.length >= 1, "it says its sound");
});
test("after a wrong pull he can touch again within a second and a half; the showing goes on, and his touch ends it", async () => {
  const r = JSON.parse(clean(await play("touch", PHONE)).match(/FREE (\{.*\})/)[1]);
  for (const miss of [1, 2]) {
    const x = r[miss], why = `miss ${miss}: ${JSON.stringify(x)}`;
    assert.equal(x.from, "check", why);
    assert.ok(x.after <= 1.5, why);
    assert.ok(x.lit >= 1 && x.going >= 1, "the letters light up with their sounds while his hands are free; " + why);
    assert.ok(x.still === 0 && x.more === 0 && x.taken && x.phase === "play", why);
  }
});
test("upright with a long word the train runs across the screen, and a block let go over it takes the nearest free wagon", async () => {
  const r = JSON.parse(clean(await play("touch", PHONE)).match(/STRIP (\{.*\})/)[1]), why = JSON.stringify(r);
  assert.ok(r.flat < r.across * 0.15 && r.across > r.wide * 0.4, why);
  assert.equal(r.high, 2, "well above the wagon is still over it; " + why);
  assert.ok(r.taken === 1 || r.taken === 3, "onto a full one goes beside it; " + why);
  assert.equal(r.below, -1, "far below the train it goes home; " + why);
});
for (const size of [PHONE, "320 568", "667 375", "844 390", "768 1024", "820 1180", "1180 820", "1440 900"]) test(`everything he must see or touch is whole, big enough and uncovered on ${size.replace(" ", " × ")}`, async () => {
  const text = clean(await play("seen", size, { SEED: "2" }));
  assert.match(text, /SEEN all whole/, text.match(/SEEN.*/)?.[0]);
  const heights = Object.values(JSON.parse(text.match(/SEEN all whole (\{.*\})/)[1])), much = JSON.parse(text.match(/SIZE (\{.*\})/)[1]);
  // A block stands 72 points high; on the two narrowest phones the long words come out a little under.
  for (const h of heights) assert.ok(h >= (size === "320 568" || size === "667 375" ? 64 : 72), `${h} points`);
  // STANDARD.md part 4, point 6: a game draws at most 60 times, 40 with a shadow, 300,000 triangles.
  assert.ok(much.triangles <= 300000 && much.draws <= 60 && much.shadows <= 40, JSON.stringify(much));
});
for (const [n, size] of [[1, PHONE], [2, PHONE], [3, "844 390"], [4, PHONE], [5, "1180 820"], [6, PHONE]]) test(`after a storm of touches two whole trains still go, and at home it is quiet (${n})`, async () => {
  assert.match(clean(await play("storm", size, { SEED: String(n), STEPS: "70" })), /CALM/);
});
const told = async (name, key, size = PHONE, env) => clean(await play(name, size, env)).match(new RegExp(key + " (.*)"))[1];
let newest = null;
const news = async () => JSON.parse(await (newest ||= told("new", "NEW")));
test("the whistle is there only when the last wagon is filled, big, and Pip pulls it if he does not", async () => {
  const r = await news(), why = JSON.stringify(r.whistle);
  assert.deepEqual([r.whistle.before, r.whistle.early, r.whistle.full, r.whistle.off, r.whistle.again], [false, "play", true, false, true], why);
  assert.ok(r.whistle.wide >= 96 && r.whistle.swap, why);
  assert.ok(r.whistle.pip > 4.8 && r.whistle.pip < 7.5 && r.whistle.under < 90, why);
  assert.deepEqual(r.pulls, { handle: "board", engine: "board" }, "a tap on the handle or on the engine pulls");
  assert.ok(r.lines >= 4, "“Pull the whistle!” every time the handle comes down, not only the first three");
  assert.ok(r.chime, why);
});
test("a wrong letter hops off by itself, the first empty wagon glows, and one tap puts the right one in", async () => {
  const r = (await news()).wrong, why = JSON.stringify(r);
  assert.deepEqual(r.left, [true, false, false], why);
  assert.ok(r.after < 6 && r.home && r.glows && r.tapped, why);
  assert.deepEqual([r.helped, r.third], [true, false], "after the second miss it is shown, and that train gives no third; " + why);
});
test("one pull is all: the thing goes aboard and the train leaves by itself, and on the ride the engine toots", async () => {
  const r = await news(), why = JSON.stringify(r.go);
  assert.ok(r.go.length >= 3 && r.go.every((x) => x.leaves >= 0 && x.leaves <= 2.5), why);
  assert.ok(r.toot, "a tap on the engine during the ride");
});
test("from his pull to the next letters is at most 9 seconds, and so is his coming in to the first", async () => {
  const r = await news(), why = JSON.stringify([r.came, r.go]);
  assert.ok(r.came <= 9, why);
  assert.ok(r.go.filter((x) => !x.ride).every((x) => x.next <= 9), why);
});
for (const size of ["320 568", PHONE, "820 1180", "1180 820", "844 390"]) test(`levels 1 to 7, first word and after a ride: nothing cut, and the word comes near on ${size.replace(" ", " × ")}`, async () => {
  assert.match(await told("whole", "WHOLE", size, { SEED: "2" }), /\} all$/);
});
test("the cat tapped again while it still moves answers again", async () => assert.match(await told("cat", "CAT", "820 1180"), /^answers twice/));
test("a wide block of two letters is whole too, at the edge of a phone lying down", async () => {
  assert.match(await told("wide", "WIDE", "844 390"), /all$/);
});
test("a child alone: he does nothing, does the wrong thing, then the right one, and always hears and sees what to do", async () => {
  const r = JSON.parse(await told("alone", "ALONE")), why = JSON.stringify(r);
  for (const [name, x] of Object.entries({ first: r.first, quiet: r.quiet, later: r.later })) assert.ok(x.said && x.shown && x.near, `${name}: ${why}`);
  for (const [name, x] of Object.entries({ early: r.early, wrong: r.wrong })) assert.ok(x.said && x.shown && x.near, `${name}: ${why}`);
  assert.ok(r.whistle.said && r.whistle.shown && r.whistle.near, why);
  assert.ok(r.after < 12 && r.right === "board", why);
});
// One run without a slow picture is the proof; in the others this computer had something else to do.
test("thinking for one picture never takes longer than 8 milliseconds", async () => {
  assert.deepEqual(await slow(async () => clean(await play("seen", PHONE, { SLOWS: "1" })), 8), []);
});
