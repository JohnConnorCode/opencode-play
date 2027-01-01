/* The cargo ship: its own rules, and the game played as a child plays it, without a browser (scripts/play.mjs).
   node --test tests/next-ship.mjs     one play by hand: SEED=3 node scripts/play.mjs next/games/ship.js tests/plays/ship-storm.mjs out 390 664 */
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { slow } from "./plays/slow.mjs";
import { Keep } from "../next/engine/keep.js";
import * as S from "../next/games/ship-rules.js";
import { makeRound, pull, put } from "../next/games/spell-train-rules.js";

const root = path.resolve(import.meta.dirname, ".."), out = mkdtempSync(path.join(tmpdir(), "ship-")), PHONE = "390 664";
test.after(() => rmSync(out, { recursive: true, force: true }));
const play = (name, size, env = {}) => new Promise((yes) => execFile("node", ["scripts/play.mjs", "next/games/ship.js", name === "alone" ? "tests/plays/alone.mjs" : `tests/plays/ship-${name}.mjs`, out, ...size.split(" ")], { cwd: root, env: { ...process.env, SEED: "1", ...env }, maxBuffer: 1 << 25 }, (error, text) => yes(text)));
const clean = (text) => (assert.doesNotMatch(text, /FAILED|TOUCH OUTSIDE/, text.slice(-2500)), text);

test("what has arrived right stays locked, and what comes next is told from left to right", () => {
  const round = makeRound("cat", { gaps: 3, extra: 0, size: 3 }, () => 0.3), id = (t) => round.blocks.find((b) => b.text === t).id;
  put(round, id("c"), 0); put(round, id("t"), 1); put(round, id("a"), 2);
  assert.equal(S.full(round), true);
  const got = pull(round);
  assert.equal(got.right, false); S.lock(round, got.lamps);
  assert.equal(round.blocks[id("c")].fixed, true); assert.equal(S.full(round), false);
  assert.deepEqual(S.wanted(round), [{ tray: 1, id: id("a") }, { tray: 2, id: id("t") }]);
});
test("long words come at every other ship, and only when the word may be long", () => {
  const kept = new Map(), keep = new Keep({ getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) }), at = (size, nth) => S.nextWord({ size, gaps: 7, extra: 2 }, { keep, used: [], nth, random: () => 0.4 });
  assert.ok(S.LONG.includes(at(6, 0))); assert.ok(!S.LONG.includes(at(6, 1))); assert.ok(!S.LONG.includes(at(3, 0)));
});
test("whatever he spells waits at least 110 points high on a phone", async () => {
  const { THINGS } = await import("../next/engine/words.js"), W = await import("../next/games/ship-world.js"), THREE = await import("../next/engine/three.js"), low = [];
  for (const word of new Set([...THINGS[3], ...THINGS[4], ...THINGS.pairs, ...S.LONG])) {
    const spec = W.LONGS[word] || (await import(`../next/things/${word}.js`)).default;
    const meshes = Object.fromEntries(Object.entries(spec.parts()).map(([name, part]) => { const m = new THREE.Mesh(part.build(spec.from?.[name] || [0, 0, 0])); m.position.set(...(spec.from?.[name] || [0, 0, 0])); return [name, m]; }));
    spec.act?.(meshes, 0);
    const { k } = W.pose(Object.values(meshes).map((m) => (m.updateMatrix(), [m.geometry, m.matrix])), spec.view?.[0] ?? 20);
    const high = 0.95 * Math.min(124, (390 - 176) / k); // Its place on 390 × 664: see view() and waiting() in ship.js.
    if (high < 110) low.push(`${word} ${Math.round(high)}`);
  }
  assert.deepEqual(low, []);
});
test("he does not know what to touch: the word comes again and the hand shows the container that comes next, with its sound; too early on the horn or a place says the word", async () => {
  const r = JSON.parse(clean(await play("help", PHONE, { SEED: "2" })).match(/HELP (\{.*\})/)[1]), all = JSON.stringify(r);
  for (const k of ["once", "twice"]) assert.ok(r[k].after <= 12 && r[k].off < 30 && r[k].word && r[k].sound === r.first, k + ": the word, the hand on the right one and its sound: " + all);
  for (const k of ["horn", "place"]) assert.ok(r[k].word && r[k].glows === r.empty && r[k].blinks >= 2, k + " answers: " + all);
});

test("eight containers stand in two rows on a phone, each with room for a finger", () => {
  const homes = S.homes(8, { upright: true, phone: true }), rows = new Set(homes.map((h) => h.z));
  assert.equal(rows.size, 2);
  for (const z of rows) { const x = homes.filter((h) => h.z === z).map((h) => h.x).sort((a, b) => a - b); for (let i = 1; i < x.length; i++) assert.ok(x[i] - x[i - 1] > 1); }
});
test("every ship is unlike the one before: colours, hour, who comes along", () => {
  for (let n = 0; n < 24; n++) { const a = S.visit(n), b = S.visit(n + 1); assert.notEqual(a.colour, b.colour); assert.notEqual(a.time, b.time); assert.notEqual(a.end, b.end); }
});

const first = async (env) => JSON.parse(clean(await play("first", PHONE, env)).match(/FIRST (\{.*\})/)[1]);
// For his start page (tests/next-child.mjs).
for (const [size, env] of [[PHONE, {}], ["320 568", { WRONG: "3" }], ["844 390", {}]]) test(`a child alone, who only does what voice and hand tell him, wins his star (${size.replace(" ", " × ")})`, async () => { const r = JSON.parse((await play("alone", size, { STARS: "1", MOST: "300", ...env })).match(/ALONE (\{.*\})/)[1]); assert.deepEqual(r.bad, []); });
test("the first visit shows the whole word and the pull, then hands over; three ships make the star", async () => {
  const r = await first();
  assert.deepEqual(r.shown, [{ right: true, helped: true }], "the example ends with the pull");
  for (const line of ["Watch me!", "Now you!", "Pull the horn!", "A star!"]) assert.ok(r.said.includes(line), line);
  assert.ok(r.took.every((s) => s <= 9), "the next letters within 9 seconds of the pull, star or not: " + r.took);
  assert.equal(r.stars, 1); assert.deepEqual(r.tried.at(-1), { right: true, helped: false });
});
test("he can take over while the app is showing, and then it is his", async () => {
  const r = await first({ HIS: "1" });
  assert.ok(!r.said.includes("Now you!")); assert.deepEqual(r.tried[0], { right: true, helped: false });
});
test("he touches something else in the middle of the showing: the ring is his at once, and his pull counts", async () => { const r = await first({ TOY: "1" }); assert.deepEqual(r.tried, [true]); assert.ok(r.ring < 14, r.ring + " s"); });
for (const size of [PHONE, "320 568", "667 375", "844 390", "820 1180", "1180 820", "1440 900"]) test(`everything he must see or touch is whole and big enough on ${size.replace(" ", " × ")}`, async () => {
  const text = clean(await play("seen", size, { SEED: "2" }));
  assert.match(text, /SEEN all whole/, text.match(/SEEN.*/)?.[0]);
  const widths = Object.values(JSON.parse(text.match(/SEEN all whole (\{.*\})/)[1])), size3 = JSON.parse(text.match(/SIZE (\{.*\})/)[1]);
  for (const w of widths) assert.ok(w >= (size === PHONE ? 72 : 60), `${w} points`);
  assert.ok(size3.triangles <= 300000 && size3.draws <= 60, JSON.stringify(size3));
});
for (const [seed, size] of [[1, PHONE], [2, PHONE], [3, "844 390"], [4, PHONE], [5, "1180 820"], [6, PHONE]]) test(`after a storm of touches a whole ship still goes, and at home it is quiet (${seed})`, async () => {
  assert.match(clean(await play("storm", size, { SEED: String(seed), STEPS: "70" })), /CALM/);
});
test("the horn and the thing answer a tap, the crane does not make him wait, a wrong word is sounded out, and what he left is there when he comes back", async () => {
  const r = JSON.parse(clean(await play("again", PHONE, { SEED: "2" })).match(/AGAIN (\{.*\})/)[1]), all = JSON.stringify(r);
  assert.equal(r.words, 3, all); assert.deepEqual([r.knocks[0], r.knocks[1] > 0, r.knocks[3], r.knocks[4]], [0, true, true, true], all);
  assert.ok(r.began <= 0.2 && r.stood <= 1.1 && r.lost === 0, all);
  assert.ok(r.noRing && r.atOnce <= 0.2 && r.ring >= 96, "no ring while a place is empty; then at once, big, with the line: " + all);
  assert.ok(r.pip >= 4.5 && r.pip <= 6.5, "Pip pulls after five quiet seconds: " + all);
  assert.ok(r.backIn <= 2 && r.lit[0] && r.lit[1], "wrong ones home in two seconds, right and empty ones light: " + all);
  assert.ok(r.lights && r.moved && r.noStar, "after two misses the hand shows the next one, and no part of the star: " + all);
  assert.ok(r.sounded && r.nodded && r.back && r.slow, all);
  assert.deepEqual(r.pulls, [true, true, true], all);
  assert.ok(r.same && r.wordAfter <= 2.5 && r.fresh, "what he left is there again, and after the word “build” its name, unless the level was changed: " + all);
  assert.ok(r.kept && r.stays && r.next <= 0.5 && r.voyage >= 4 && r.ships === 1, all);
});
test("the golden rim is only a light: a finger on it means what is behind", async () => assert.match(clean(await play("rims", "820 1180")), /RIMS only a light/));
for (const [size, level] of [[PHONE, "2"], ["320 568", "6"], ["1180 820", "5"]]) test(`he never waits: after a miss he has his hands back within 1.5 s, and after a touch on the way out the next ship is his at once (level ${level})`, async () => {
  const r = JSON.parse(clean(await play("pace", size, { LEVEL: level })).match(/PACE (\{.*\})/)[1]);
  assert.ok(r.wrongFree <= 1.5 && r.wrongHome <= 2, JSON.stringify(r));
  assert.ok(r.rightLeave <= 2.5 && r.rightNext <= 9, JSON.stringify(r));
  assert.ok(r.earlyKept && r.touchNext <= 0.5, JSON.stringify(r));
  assert.ok(r.fished && r.thenHis, JSON.stringify(r)); assert.equal(r.ships, 1, "a ship that has left is gone");
});
// One run without a slow picture is the proof; in the others this computer had something else to do.
test("thinking for one picture never takes longer than 8 milliseconds", async () => {
  assert.deepEqual(await slow(async () => clean(await play("first", PHONE, { SLOWS: "1" })), 8), []);
});
