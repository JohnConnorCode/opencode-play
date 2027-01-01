/* The tall house: which names stand on which door, and the game played as a child plays it, without a browser (scripts/play.mjs).
   node --test tests/next-house.mjs     one play by hand: SEED=3 node scripts/play.mjs next/games/house.js tests/plays/house-storm.mjs out 390 664 */
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { slow } from "./plays/slow.mjs";
import { Keep } from "../next/engine/keep.js";
import { THINGS, near, sounds } from "../next/engine/words.js";
import { DOORS, alike, apart, house, visit } from "../next/games/house-rules.js";
import { rules } from "../next/engine/levels.js";
import { PAIRS } from "../next/games/theatre-lines.js";

const root = path.resolve(import.meta.dirname, ".."), out = mkdtempSync(path.join(tmpdir(), "house-")), PHONE = "390 664";
test.after(() => rmSync(out, { recursive: true, force: true }));
const play = (name, size, env = {}) => new Promise((yes) => execFile("node", ["scripts/play.mjs", "next/games/house.js", name === "alone" ? "tests/plays/alone.mjs" : `tests/plays/house-${name}.mjs`, out, ...size.split(" ")], { cwd: root, env: { ...process.env, SEED: "1", ...env }, maxBuffer: 1 << 25 }, (error, text) => yes(text)));
const clean = (text) => (assert.doesNotMatch(text, /FAILED|TOUCH OUTSIDE/, text.slice(-2500)), text);
// For his start page (tests/next-child.mjs).
for (const [size, env] of [[PHONE, {}], ["320 568", {}], ["844 390", {}], [PHONE, { WRONG: "2" }]]) test(`a child alone, who only does what voice and hand tell him, wins a star (${size.replace(" ", " × ")}${env.WRONG ? ", touches beside it once" : ""})`, async () => { const r = JSON.parse(clean(await play("alone", size, { PLAIN: "1", STARS: "1", MOST: "400", ...env })).match(/ALONE (\{.*\})/)[1]); assert.deepEqual(r.bad, []); });
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const WORDS = Object.values(THINGS).flat();

test("over 3,000 houses: only true things, no two doors alike, neighbours as the level says, every floor as often", () => {
  const random = dice(77), floors = {}, spots = {};
  let skip = [];
  for (let k = 0; k < 3000; k++) {
    const level = 1 + (k % 7), { doors, things } = house(rules("read", level), { skip, random }), n = DOORS, at = `level ${level}: ${doors} / ${things}`;
    skip = doors;
    assert.equal(doors.length, DOORS, at); assert.equal(new Set(doors).size, DOORS, at); assert.equal(new Set(things).size, 3, at);
    // Four floors and three who wait, so the third is still a choice. No two pictures that could be taken for each other.
    if (level < 6) assert.ok(!doors.some((a) => doors.some((b) => alike(a, b))), at);
    // Levels 6 and 7: two words, four doors that belong together, so that both words must be read.
    if (level >= 6) { const p = doors.map((w) => PAIRS.find((x) => x.item === w)); assert.equal(new Set(p.map((x) => x.grid)).size, 1, at); }
    else for (const w of doors) { assert.ok(WORDS.includes(w), w); assert.ok(existsThing(w), "no thing for " + w); }
    for (const w of things) assert.ok(doors.includes(w), at);
    if (level === 1) doors.forEach((a, i) => doors.slice(i + 1).forEach((b) => assert.ok(apart(a, b), at)));
    if (level === 2) assert.equal(new Set(doors.map((w) => w[0])).size, 1, at);
    if (level === 3) for (const a of doors) assert.ok(doors.some((b) => a !== b && near(a, b)), at);
    if (level === 4 || level === 5) assert.ok(doors.every((w) => !THINGS[3].includes(w)), at);
    if (level === 5) assert.ok(doors.filter((w) => THINGS.pairs.includes(w)).length >= 3, at);
    things.forEach((w, i) => { const f = doors.indexOf(w); (floors[n] ||= Array(n).fill(0))[f]++; ((spots[n] ||= {})[i] ||= Array(n).fill(0))[f]++; });
  }
  // The right door is on every floor as often, also for each place on the path: neither tells anything.
  for (const [n, count] of [...Object.entries(floors), ...Object.entries(spots).flatMap(([n, s]) => Object.values(s).map((c) => [n, c]))]) {
    const even = count.reduce((a, b) => a + b) / n;
    for (const x of count) assert.ok(Math.abs(x - even) < even * 0.2, `${n} doors: ${count}`);
  }
});
const existsThing = (w) => { try { readFileSync(path.join(root, "next/things", w + ".js")); return true; } catch { return false; } };
test("what is due comes to live in the house first", () => {
  const kept = new Map(), keep = new Keep({ getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) }, () => 100);
  keep.tried({ game: "house", skill: "read", item: "jug", right: false });
  keep.today = () => 102;
  keep.today = () => 100; keep.tried({ game: "house", skill: "read", item: "wet cat", right: false }); keep.today = () => 102;
  for (let seed = 1; seed < 40; seed++) {
    assert.ok(house(rules("read", 1), { keep, random: dice(seed) }).things.includes("jug"));
    assert.ok(house(rules("read", 6), { keep, random: dice(seed) }).things.includes("wet cat"));
    assert.equal(house(rules("read", 5), { random: dice(seed) }).doors.length, 4);
  }
});
test("every house is unlike the one before: roof and colours, from its number alone", () => {
  for (let n = 0; n < 24; n++) { const a = visit(n), b = visit(n + 1); assert.notEqual(a.roof, b.roof); assert.notEqual(a.frame, b.frame); assert.notEqual(a.shift, b.shift); }
});

const first = async (env) => JSON.parse(clean(await play("first", PHONE, env)).match(/FIRST (\{.*\})/)[1]);
test("the first time one goes up by itself in under 8 seconds; the first star comes within a minute; the next house is another", async () => {
  const r = await first();
  for (const line of ["Watch me!", "Now you!", "A star!"]) assert.ok(r.said.includes(line), line);
  assert.ok(r.seconds < 8, r.seconds + " s");
  assert.equal(r.early, false, "a word was said before he tried its door");
  // Of the very first star the one he is shown is the first part. So a star is whole when a house is.
  assert.equal(r.shown, 1); assert.ok(r.star < 30, `first star after ${r.star} s`); assert.equal(r.stars, 2); assert.equal(r.parts, 0);
  assert.deepEqual(r.tried[0], { right: false }); assert.deepEqual(r.tried[1], { right: true, helped: true }); assert.deepEqual(r.tried[2], { right: true, helped: false });
  assert.notEqual(r.roofs[0], r.roofs[1]);
  // Who has the fourth floor arrives by itself and is named; only the three answers are kept.
  assert.deepEqual(r.left, { rooms: 4, doors: 4, named: true, counted: 3 });
});
test("a thing let go on a window or a door has answered; a slip of the finger has not", async () => {
  const { hands } = await first({ HANDS: "1" });
  assert.deepEqual(hands, { slip: 0, wrong: { misses: 1, floor: true, where: "cage" }, door: "in", window: "in" });
});
// What he chooses and what he hears, on a phone held upright and sideways and on a tablet.
const chosen = {};
const choice = (size) => (chosen[size] ||= play("choice", size, { SEED: "2" }).then((t) => JSON.parse(clean(t).match(/CHOICE (\{.*\})/)[1])));
for (const size of [PHONE, "844 390", "820 1180"]) {
  const at = ` (${size.replace(" ", " × ")})`;
  test("a tap anywhere on a floor sends the lift there, and a tap on the ring shows the free doors" + at, async () => {
    const r = await choice(size);
    assert.ok(r.tap.curtain && r.tap.card, JSON.stringify(r.tap));
    assert.ok(r.floor >= (size === "844 390" ? 60 : 72), `a floor is ${r.floor} points high`);
    assert.deepEqual(r.ring.seen, r.ring.free); assert.equal(r.ring.hop, true); assert.equal(r.ring.floor, 0, "the ring only shows");
  });
  test("his third guest still has two shut curtains; the fourth then comes home by itself and counts as nothing" + at, async () => {
    const r = await choice(size);
    assert.deepEqual(r.last, { shut: 2, waits: "front", homes: 2, of: 4 });
    // All four at home, the fourth named; from the third guest's tap to the next house: one answer kept, one part of the star.
    assert.deepEqual(r.fourth, { rooms: 4, named: true, records: 1, parts: 1 });
    assert.equal(r.taken.misses, 2, "a visit is no miss"); assert.equal(r.taken.looks, true, "nobody looked out"); assert.deepEqual(r.taken.heard, [r.taken.owner]); assert.equal(r.taken.stays, "front");
  });
  test("from before the lift it is in the lift within 0.35 seconds of his tap, and after a miss it stands before it again" + at, async () => {
    const r = await choice(size);
    for (const [how, t] of Object.entries(r.hop).filter(([how]) => how !== "back")) assert.ok(t.in >= 0 && t.in <= 0.35 && t.goes >= 0 && t.goes <= 0.35, `${how}: ${JSON.stringify(t)}`);
    assert.deepEqual([r.back, r.ring.back, r.hop.back], [["front", 0], "front", "front"]);
  });
  test("one word at a time: after a miss the chosen card, then the guest, then what to find; waiting, what to find, with the letters on its door" + at, async () => {
    const r = await choice(size);
    assert.deepEqual(r.tap.heard1, r.tap.want1); assert.deepEqual(r.tap.heard2, r.tap.want2);
    assert.deepEqual(r.wait.waits, [[`Find the ${r.wait.name} door!`], [], [`Find the ${r.wait.name} door!`]].map((heard) => ({ blinked: 0, heard })), "what is heard while he waits, and no door blinks by itself");
    assert.deepEqual(r.wait.lettersAt, [0, 2], "the letters light each time the hand shows the door"); assert.equal(r.wait.rightDoor, true); assert.equal(r.wait.steps, sounds(r.wait.name).length);
    assert.equal(r.wait.given, true); assert.equal(r.wait.part, 1, "shown by the hand: written down as helped, and the part of the star is his");
  });
  test("the house never stands still, the next guest is ready within 5 seconds and the next house within 9" + at, async () => {
    const r = await choice(size);
    for (const [what, gap] of Object.entries(r.alive)) assert.ok(gap <= 4, `${what}: ${gap} s with nothing`);
    for (const s of r.next) assert.ok(s <= 5, `${s} s until the next guest sits in the lift`);
    assert.ok(r.house <= 9, `${r.house} s until the next house`);
  });
}
const quiet = async () => JSON.parse(clean(await play("quiet", PHONE)).match(/QUIET (\{.*\})/)[1]);
let waited;
test("while he waits no free floor moves, lights or opens but the right one at the second help; the first time the hand shows the right door by itself", async () => {
  const r = await (waited ||= quiet());
  assert.ok(r.first.shown < 8, `the hand after ${r.first.shown} s`); assert.deepEqual([r.first.knocks, r.first.other], [0, 0]);
  // 31 seconds: its card and its letters on its own floor, not before the second help, and nothing anywhere else.
  assert.deepEqual([r.wait.floors, r.wait.what, r.wait.early, r.wait.knocks], [[r.wait.right], ["card", "mark"], 0, 0]);
  assert.equal(r.wait.names.length, 4, `what he is to find at ${r.wait.names} s`); assert.equal(r.wait.other, 0);
});
test("tapped, a guest names itself, not twice within 2 seconds: before the lift, on the path, at the cage", async () => {
  const { tap } = await (waited ||= quiet()), [front, waits, cage] = tap.names;
  assert.deepEqual([tap.front, tap.again, tap.waits, tap.cage], [[front], [front], [waits], [cage]]);
});
test("home in the middle and back: the same house; another level or an entry that does not fit: a new one; full: forgotten", async () => {
  const r = await (waited ||= quiet());
  assert.deepEqual(r.back.after, r.back.before); assert.equal(r.back.after.homes, 1); assert.equal(r.back.curtain, 1); assert.equal(r.back.inRoom, true);
  assert.deepEqual([r.part, r.star], [1, 1], "gone home as soon as his door was right, and in the middle of the star's show: the part and the star are his");
  assert.deepEqual(r.level, { homes: 0, level: 2 }); assert.deepEqual(r.odd, [0, 0, 0]);
  assert.deepEqual(r.full, { next: true, homes: 0, kept: 0 });
});
test("he can take over while the app is showing, and then it is his", async () => {
  const r = await first({ HIS: "1" });
  assert.ok(!r.said.includes("Now you!")); assert.equal(r.tried[0].right, false);
});
for (const size of [PHONE, "320 568", "667 375", "844 390", "820 1180", "1180 820", "1440 900"]) test(`everything he must see or touch is whole on ${size.replace(" ", " × ")}`, async () => {
  const text = clean(await play("seen", size, { SEED: "2" }));
  assert.match(text, /SEEN all whole/, text.match(/SEEN.*/)?.[0]);
  const things = Object.values(JSON.parse(text.match(/SEEN all whole (\{.*\})/)[1])), drawn = JSON.parse(text.match(/SIZE (\{.*\})/)[1]);
  for (const w of things) assert.ok(w >= 72, `${w} points`);
  assert.ok(drawn.triangles <= 300000 && drawn.draws <= 60, JSON.stringify(drawn));
  // Whose turn it is stands before the lift, as big as any who waits or more (72 points high or more on his phone).
  for (const front of Object.values(JSON.parse(text.match(/FRONT (\{.*\})/)[1]))) {
    assert.ok(front.size >= Math.max(...front.others), `before the lift ${front.size} points, waiting ${front.others}`);
    if (size === PHONE) assert.ok(front.high >= 72, `${front.high} points high`);
  }
  const { low, door } = JSON.parse(text.match(/ROOMS (\{.*\})/)[1]);
  assert.ok(low >= 0.6, `the smallest guest is ${low} of its room`);
  if (size === "844 390") assert.ok(door >= 62, `doors ${door} points`);
});
for (const [seed, size] of [[1, PHONE], [2, PHONE], [3, "844 390"], [4, PHONE], [5, "1180 820"], [6, PHONE]]) test(`after a storm of touches a whole house still fills, and at home it is quiet (${seed})`, async () => {
  assert.match(clean(await play("storm", size, { SEED: String(seed), STEPS: "70" })), /CALM/);
});
// One run without a slow picture is the proof; in the others this computer had something else to do.
test("thinking for one picture never takes longer than 8 milliseconds", async () => {
  assert.deepEqual(await slow(async () => clean(await play("seen", PHONE, { SLOWS: "1" })), 8), []);
});
test("a pull over the floors sends nothing, one in the sky turns the view, the wheel turns with his finger, and after two misses the hand carries the guest or pulls the lift", async () => {
  const r = JSON.parse(clean(await play("hands", PHONE, { SEED: "2" })).match(/HANDS (\{.*\})/)[1]);
  assert.deepEqual(r.pull, Array(3).fill({ moved: false, turned: false })); assert.equal(r.sky, true, "the background still turns the view"); assert.equal(r.sent, true, "a tap on a floor still sends");
  assert.ok(Math.abs(r.wheel.follows - Math.PI / 2) < 0.2 && r.wheel.rolls > 0.1 && r.wheel.lift === 0, JSON.stringify(r.wheel));
  assert.deepEqual(r.carry, { pulls: true, far: true, in: true }); assert.deepEqual(r.lift, { pulls: true, fromCage: true, in: true });
});
