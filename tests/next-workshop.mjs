/* Gus's workshop, played as a child plays it: without a browser, on the real stage and clock (scripts/play.mjs).
   node --test tests/next-workshop.mjs     one of them by hand: SEED=7 node scripts/play.mjs next/games/workshop.js tests/plays/workshop-storm.mjs out 390 664 */
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { slow } from "./plays/slow.mjs";
import { ask } from "../next/engine/words.js";
import { rules } from "../next/engine/levels.js";
import { NEEDS, NOT } from "../next/games/workshop-needs.js";
const root = path.resolve(import.meta.dirname, ".."), out = mkdtempSync(path.join(tmpdir(), "gus-")), PHONE = "390 664", SMALL = "320 568", LYING = "667 375", PAD = "820 1180", PAD_LYING = "1180 820", DESK = "1440 900";
test.after(() => rmSync(out, { recursive: true, force: true }));
const play = (name, size, env = {}) => new Promise((yes) => execFile("node", ["scripts/play.mjs", "next/games/workshop.js", name === "alone" ? "tests/plays/alone.mjs" : `tests/plays/workshop-${name}.mjs`, out, ...size.split(" ")], { cwd: root, env: { ...process.env, SEED: "1", ...env }, maxBuffer: 1 << 26 }, (_, text) => { assert.doesNotMatch(text, /FAILED/, text.slice(text.indexOf("FAILED"), text.indexOf("FAILED") + 700)); assert.doesNotMatch(text, /TOUCH OUTSIDE THE SCREEN/); yes(text); }));
const first = async (env) => JSON.parse((await play("first", PHONE, env)).match(/FIRST (\{.*\})/)[1]);

// For his start page (tests/next-child.mjs).
for (const [size, env] of [[PHONE, {}], [SMALL, { WRONG: "3" }], [LYING, {}]]) test(`a child alone, who only does what voice and hand tell him, wins all three stars (${size.replace(" ", " × ")})`, async () => { const r = JSON.parse((await play("alone", size, { STARS: "3", MOST: "420", ...env })).match(/ALONE (\{.*\})/)[1]); assert.deepEqual(r.bad, []); });
test("the first visit: only Gus and the lever, every job shows its first step, three presents that stay", async () => {
  const r = await first();
  assert.equal(r.crate, false, "the crate waits until he has unfolded him once"); assert.equal(r.crateAfter, true);
  assert.deepEqual(r.shown, { read: true, spell: true, count: true }); assert.deepEqual(r.gifts, ["siren", "paint", "jet"]);
  assert.deepEqual([r.stars, r.total, r.hat, r.coat], [3, 3, false, 1]); // The hat was only borrowed for the job.
  assert.equal(r.tried.length, 6, "what the app does itself is not his try"); // Three jobs of three steps, one of each shown.
});
test("he can take over from every example, and then it counts as his", async () => {
  const r = await first({ HIS: "1" });
  assert.deepEqual(r.shown, { read: true, spell: false, count: false }); assert.equal(r.tried.length, 8); // The one box alone is no question.
  assert.ok(!r.lines.includes("Now you!"));
});
test("nobody talks long: one short sentence at most", async () => {
  for (const line of (await first()).lines.flat()) assert.ok(line.split(" ").length <= 5 && (line.match(/[.!?]/g) || []).length <= 2, line);
});
for (const size of [PHONE, PAD_LYING]) test(`a full rail, one wrong box after the other, or nothing at all: he always gets on, and a wrong touch is never a sure win after (${size.replace(" ", " × ")})`, async () => assert.deepEqual(JSON.parse((await play("traps", size, { SEED: "3" })).match(/TRAPS (\{.*\})/)[1]).bad, []));
for (const [size, level] of [[PHONE, "7"], [PAD_LYING, "9"]]) test(`above twenty: strips of ten and single bolts, and ten loose ones become a strip (level ${level})`, async () => { const r = JSON.parse((await play("tens", size, { SEED: "4", LEVEL: level })).match(/TENS (\{.*\})/)[1]); assert.deepEqual(r.bad, []); assert.ok(r.n > 20 && r.n < 100, r.n); });
for (const [size, env] of [[PHONE, { ROBOT: "1" }], [PAD_LYING, { OUT: "beach" }], [LYING, {}]]) test(`the second box leads out: somebody runs to the gate, Gus drives after it, and at home the next box is a job (${size.replace(" ", " × ")})`, async () => { const r = JSON.parse((await play("trip", size, { SEED: "2", ...env })).match(/TRIP (\{.*\})/)[1]); assert.deepEqual(r.bad, []); assert.deepEqual(r.places, [env.OUT ? "ice" : "beach"]); assert.ok(r.lines.includes("Let's drive!")); });
for (const who of ["dig", "rex", "zap"]) test(`another robot in the same workshop: jobs, a star, presents, its own tricks, and off it drives (${who})`, async () => { for (const size of [PHONE, PAD_LYING]) { const r = JSON.parse((await play("who", size, { SEED: "2", WHO: who })).match(/WHO (\{.*\})/)[1]); assert.deepEqual(r.bad, [], size); } });
for (const who of ["dig", "rex", "zap"]) test(`the other robots are whole and big enough too (${who})`, async () => { for (const size of [PHONE, PAD_LYING]) assert.match(await play("seen", size, { WHO: who }), /SEEN all whole/, size); });
for (const size of [PHONE, SMALL, LYING, PAD, PAD_LYING, DESK]) test(`everything that matters is whole and big enough on ${size.replace(" ", " × ")}`, async () => assert.match(await play("seen", size), /SEEN all whole/));
for (const [seed, size] of [[28, PHONE], [51, PAD_LYING], [54, PHONE], [118, PHONE], [145, PAD_LYING], [7, LYING]]) test(`after a storm of touches he can still play, and at home it is quiet (${seed})`, async () => assert.match(await play("storm", size, { SEED: String(seed), STEPS: "220" }), /CALM/));
// A wrong box must be plainly wrong. These are what a child could take for right: what helps as well, what is there to see, what goes by the same name.
const TRAPS = { hat: "tent shop vest", fan: "bath wing sun", mop: "rug brush mug", net: "bug moth ant wing", jet: "stick bench moth", sun: "vest rug bath hand", bag: "chest gift nest top", lamp: "bug plug box" };
for (const [who, form, size] of [["gus", "1", PHONE], ["gus", "0", PHONE], ["rex", "1", LYING], ["zap", "0", LYING], ["dig", "1", PHONE]]) test(`he moves exactly what he touches: a part, the robot, his plate or the room, never two of them (${who} as a ${form === "1" ? "robot" : "vehicle"}, ${size.replace(" ", " × ")})`, async () => { const out = await play("exact", size, { WHO: who, FORM: form, FINE: "8" }); assert.deepEqual(out.match(/WRONG.*/g) || [], []); assert.match(out, /EXACT /); });
for (const [job, who, size] of [["read", "gus", PHONE], ["count", "gus", PHONE], ["spell", "gus", PHONE], ["read", "rex", "844 340"], ["count", "zap", "844 340"], ["spell", "dig", "844 340"], ["count", "gus", PAD]]) test(`during a job as well he moves exactly what he touches, the room never turns with him, and the job goes on to its star (${job}, ${who}, ${size.replace(" ", " × ")})`, async () => { const out = await play("job", size, { JOB: job, WHO: who, SEED: "3" }); assert.deepEqual(out.match(/WRONG.*/g) || [], []); assert.ok(JSON.parse(out.match(/JOB .*?(\{.*\})/)[1]).points > 15, out.slice(-300)); });
test("no second right answer: whatever the level and whatever chance brings, the wrong boxes never fit what is needed", () => {
  const bad = new Set();
  for (let level = 1; level <= 7; level++) for (const need of Object.keys(NEEDS)) for (let seed = 1; seed <= 300; seed++) {
    let n = seed; const random = () => (n = (n * 48271) % 2147483647) / 2147483647, q = ask({ ...rules("read", level), level }, { may: [need], not: NOT, random });
    if (q.right !== need || q.all.length !== 3) bad.add(`level ${level} ${need}: ${q.all}`);
    for (const word of q.all) if (word !== need && (NOT[need].includes(word) || TRAPS[need].split(" ").includes(word))) bad.add(`${need}: ${word}`);
  }
  assert.deepEqual([...bad], []);
});
// What a child met in the first minutes (tests/plays/workshop-kind.mjs): each of these is one repair, and fails without it.
for (const [part, what] of [["visit", "on his first visit there is one thing to do, said and shown, and again when he does nothing"], ["words", "while words wait the balls lie still and are silent, and a touch on a box is never lost"], ["bolts", "the bolts say what they are about, the lever is shown only when it is right, and pulling again and again does not pay"], ["letters", "he hears once what to do and then only the word, and trying all letters does not pay"]])
  test(what, async () => assert.deepEqual(JSON.parse((await play("kind", PHONE, { PART: part })).match(/MET (\[.*\])/)?.[1] ?? '["it did not finish"]'), []));
// What is slow in Gus is slow every time he is played. One run without a slow picture is the proof; in the others this computer had something else to do.
test("thinking for one picture never takes longer than a third of its time", async () => {
  assert.deepEqual(await slow(() => play("seen", PAD, { SLOWS: "1" }), 5.5), []);
});
