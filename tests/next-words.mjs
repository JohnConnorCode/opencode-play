import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ACTS, THINGS, ask, near, sounds } from "../next/engine/words.js";
import { SKILLS, rules } from "../next/engine/levels.js";
import { Keep } from "../next/engine/keep.js";

test("sounds, and words that differ in one of them", () => {
  assert.deepEqual([sounds("ship"), sounds("duck"), sounds("frog"), sounds("ring")], [["sh", "i", "p"], ["d", "u", "ck"], ["f", "r", "o", "g"], ["r", "i", "ng"]]);
  assert.deepEqual([near("fan", "van"), near("fan", "fin"), near("fan", "leg"), near("fan", "fan"), near("duck", "sock")], [true, true, false, false, false]);
});
test("every level finds enough words, never the same twice, the right one among them", () => {
  for (const from of [THINGS, ACTS]) for (let n = 1; n <= 5; n++) for (let i = 0; i < 200; i++) {
    const r = rules("read", n), q = ask(r, { from });
    assert.ok(q.all.includes(q.right)); assert.equal(new Set(q.all).size, q.all.length);
    if (from === THINGS) { assert.equal(q.all.length, r.of, `${n}: ${q.all}`); if (r.near) assert.ok(q.all.some((x) => near(x, q.right)), `${q.right}: ${q.all}`); }
  }
});
test("a word with a neighbour comes first without shuffling answers for every candidate", () => {
  const only = ["dog", "fan", "van", "fin", "sun", "bun", "tin", "win"];
  let draws = 0;
  const q = ask(rules("read", 3), { only, random: () => { draws++; return 0.99; } });
  assert.equal(q.right, "fan");
  assert.deepEqual(new Set(q.all), new Set(["fan", "van", "fin"]));
  assert.ok(draws <= 3 * only.length, `shuffled ${draws} times`);
});
test("where only few words can help, the length never gives the right one away", async () => {
  const { NEEDS, NOT } = await import("../next/games/workshop-needs.js"), may = Object.keys(NEEDS);
  for (let n = 4; n <= 7; n++) for (let i = 0; i < 200; i++) { const q = ask(rules("read", n), { may, not: NOT }); assert.ok(may.includes(q.right)); assert.ok(q.all.some((x) => x !== q.right && x.length === q.right.length), `level ${n}: ${q.right} among ${q.all}`); assert.ok(!q.all.some((x) => NOT[q.right]?.includes(x))); }
  for (let n = 1; n <= 7; n++) { const seen = new Set(); for (let i = 0; i < 400; i++) seen.add(ask(rules("read", n), { may, not: NOT }).right); if (n > 3) assert.deepEqual(may.filter((x) => !seen.has(x)), [], `level ${n}: every wish comes up`); } // Harder wrong ones must not keep a wish away.
});
test("what is due comes back first, what he just had does not", () => {
  let day = 10; const keep = new Keep({ getItem: () => null, setItem() {} }, () => day);
  keep.tried({ skill: "read", item: "cat", right: true }); day = 12;
  assert.equal(ask(rules("read", 1), { keep }).right, "cat");
  for (let i = 0; i < 50; i++) assert.notEqual(ask(rules("read", 1), { keep, skip: ["cat"] }).right, "cat");
});
test("the examples a grown-up reads fit what the level asks", () => { assert.ok(near("fan", "van")); assert.equal(SKILLS.read.levels.length, 7); });
test("everything that is said has a voice: every word, every line, every call of a game on the home place", () => {
  const root = path.resolve(import.meta.dirname, ".."), { words, lines } = JSON.parse(execFileSync("node", ["scripts/next-lines.mjs"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 24 })), voice = JSON.parse(readFileSync(path.join(root, "next/sounds/words.json"), "utf8")), key = (x) => x.toLowerCase().replace(/[^a-z0-9' ]/g, "").trim(); // As sound.js looks it up.
  assert.ok(words.length > 200 && lines.length > 100, `${words.length} words, ${lines.length} lines`); assert.deepEqual([...words, ...lines].filter((x) => !voice[key(x)]), []);
});
