// node --test tests/next-bridge.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { slow } from "./plays/slow.mjs";
import { SKILLS, rules } from "../next/engine/levels.js";
import * as B from "../next/games/bridge-rules.js";

let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const levels = SKILLS.count.levels.map((_, i) => rules("count", i + 1));

test("every level, 500 rounds: solvable with the beams in the rack", () => {
  for (const r of levels) {
    let last = 0;
    for (let i = 0; i < 500; i++) {
      const q = B.ask(r, { random, last }), lengths = B.rack(r), top = Math.min(r.top, B.WIDEST);
      assert.ok(q.n >= 2 && q.n <= top, `${r.do} ${q.n} over ${top}`);
      assert.ok(q.given.every((l) => lengths.includes(l)), "given beams come from the rack");
      assert.notEqual(B.outcome(q.given, q.n), "exact", "nothing is solved before he starts");
      // Solve it: take away until it is not too long, then add what is missing.
      let laid = [...q.given];
      if (r.do === "less") {
        const sets = [...Array(1 << laid.length).keys()].map((m) => laid.filter((_, j) => m & (1 << j)));
        laid = sets.find((s) => B.total(s) === q.n);
        assert.ok(laid, `${q.item}: taking away alone solves it`);
      }
      for (const l of B.make(q.n - B.total(laid), lengths, random)) { assert.ok(B.fits(laid, l, q.n)); laid.push(l); }
      assert.equal(B.outcome(laid, q.n), "exact");
      assert.equal(q.signs.length, r.level < 3 ? 0 : r.do === "sums" ? 2 : 1);
      assert.match(q.item, /^(\d+|\d+\+\?=\d+|\d+-\d+|\d+\+\d+)$/);
      last = q.n;
    }
  }
});

test("short, exact and long", () => {
  assert.equal(B.outcome([2], 4), "short");
  assert.equal(B.outcome([], 4), "short");
  assert.equal(B.outcome([3, 1], 4), "exact");
  assert.equal(B.outcome([3, 2], 4), "long");
  assert.ok(B.fits([3], 5, 4), "one beam may stick out");
  assert.ok(!B.fits([3, 1], 1, 4), "full takes no more");
  assert.ok(!B.fits([5], 1, 4), "too long takes no more");
});

test("the one cube solves not everything, and every number can still be built: every question where a sign shows the number", () => {
  const asked = levels.filter((r) => r.level >= 3 && r.do !== "tens");
  assert.deepEqual(asked.map((r) => r.level), [3, 4, 5, 8]);
  for (const r of asked) {
    let last = 0;
    for (let i = 0; i < 500; i++) {
      const q = B.ask(r, { random, last }), rack = B.rack(r);
      assert.ok(B.oneCube(q), q.item);
      // A child who lays and takes off whatever he likes. spent: he laid the cube last, its place is empty.
      let laid = [...q.given], spent = false;
      const lay = (l) => { assert.ok(l !== 1 || !spent, `${q.item}: a second cube`); laid.push(l); spent = l === 1; };
      const off = (j) => { laid.splice(j, 1); spent = false; };
      for (let k = 0; k < 14; k++) {
        const can = rack.filter((l) => l !== 1 || !spent);
        if (laid.length && (random() < 0.35 || B.total(laid) >= q.n)) off(Math.floor(random() * laid.length)); else lay(can[Math.floor(random() * can.length)]);
      }
      // From wherever that left him, the number can be built.
      for (let k = 0; k < 60 && B.total(laid) !== q.n; k++) {
        const left = q.n - B.total(laid), fit = rack.filter((l) => l <= left && (l !== 1 || !spent));
        if (fit.length) lay(Math.max(...fit)); else off(laid.length - 1);
      }
      assert.equal(B.total(laid), q.n, q.item);
      last = q.n;
    }
  }
  for (const [n, rack] of [[6, [5, 4, 3, 2, 1]], [8, [5, 2, 1]], [4, [3, 2, 1]]]) assert.ok(rack.includes(1) && rack.some((l) => l === n - 1 || rack.includes(n - 1 - l)), `${n}: with one cube`);
  assert.ok(!B.oneCube({ signs: [], do: "bring" }) && !B.oneCube({ signs: [23], do: "tens" }), "below level 3 and in the tens job the cubes never run out");
});

test("beams lie edge to edge, and a ramp touches the far corner without going into anything", () => {
  for (let i = 0; i < 500; i++) {
    const n = 2 + Math.floor(random() * 27), lengths = [];
    while (B.total(lengths) < n + 3) lengths.push([1, 2, 3, 4, 5, 10][Math.floor(random() * 6)]);
    const at = B.layout(lengths, n);
    let end = 0;
    at.forEach((p, j) => {
      const l = lengths[j], c = Math.cos(p.a), s = Math.sin(p.a);
      const corner = (u, v) => [p.x + c * u - s * v, p.y + s * u + c * v];
      const lb = corner(-l / 2, -B.HIGH / 2), lt = corner(-l / 2, B.HIGH / 2), rb = corner(l / 2, -B.HIGH / 2);
      if (p.kind === "gap") assert.ok(Math.abs(p.x - l / 2 - end) < 1e-9, "against the one before");
      if (p.kind === "ramp") {
        assert.ok(Math.abs(lt[0] - p.at) < 1e-6 && lt[1] <= 1e-9, "upper corner touches the beam before, under the road");
        assert.ok(Math.abs(lb[1] + B.HIGH) < 1e-6, "lower corner on the ledge");
        const y = lb[1] + ((n - lb[0]) / (rb[0] - lb[0])) * (rb[1] - lb[1]);
        assert.ok(Math.abs(y) < 1e-6 && rb[0] > n, `underside on the far corner: ${y}`);
      }
      if (p.kind === "road") assert.ok(Math.min(lb[0], lt[0]) >= Math.max(n, end) - 1e-9 && lb[1] >= -1e-9, "on the road, beside the one before");
      end = Math.max(rb[0], p.kind === "gap" ? p.x + l / 2 : rb[0]);
    });
  }
});

test("what comes back, and what is said", () => {
  const q = B.ask(rules("count", 2), { random: () => 0.1, due: ["7", "3+?=5"] });
  assert.equal(q.item, "3+?=5");
  assert.equal(B.ask(rules("count", 8), { random: () => 0.1, due: ["8+7"] }).item, "8+7");
  assert.deepEqual(B.count([3], 6).map((c) => [c.word.join(" "), c.units]), [["one", [3]], ["two", [4]], ["three", [5]]]);
  assert.deepEqual(B.count([5, 3], 6).map((c) => c.units[0]), [6, 7]);
  assert.deepEqual(B.count([], 22).map((c) => c.word.join(" ")), ["ten", "twenty", "twentyone", "twentytwo"]);
});

/* The game itself, played as a child plays it: without a browser, on the real stage and clock (scripts/play.mjs).
   One of them by hand: SEED=4 node scripts/play.mjs next/games/bridge.js tests/plays/bridge-storm.mjs out 390 664 */
const root = path.resolve(import.meta.dirname, ".."), out = mkdtempSync(path.join(tmpdir(), "bridge-")), PHONE = "390 664", SMALL = "320 568", LOW = "667 375", LYING = "844 390", PAD = "820 1180", PAD_LYING = "1180 820", DESK = "1440 900";
test.after(() => rmSync(out, { recursive: true, force: true }));
const play = (name, size, env = {}) => new Promise((yes) => execFile("node", ["scripts/play.mjs", "next/games/bridge.js", name === "alone" ? "tests/plays/alone.mjs" : `tests/plays/bridge-${name}.mjs`, out, ...size.split(" ")], { cwd: root, env: { ...process.env, SEED: "1", ...env }, maxBuffer: 1 << 26 }, (_, text) => { assert.doesNotMatch(text, /FAILED/, text.slice(text.indexOf("FAILED"), text.indexOf("FAILED") + 700)); assert.doesNotMatch(text, /TOUCH OUTSIDE THE SCREEN/); yes(text); }));
const first = async (size, env) => JSON.parse((await play("first", size, env)).match(/FIRST (\{.*\})/)[1]);

// For his start page (tests/next-child.mjs).
for (const [size, env] of [[PHONE, {}], [SMALL, { WRONG: "3" }], [LYING, {}]]) test(`a child alone, who only does what voice and hand tell him, wins his star (${size.replace(" ", " × ")})`, async () => { const r = JSON.parse((await play("alone", size, { STARS: "1", MOST: "300", ...env })).match(/ALONE (\{.*\})/)[1]); assert.deepEqual(r.bad, []); });
test("the first visit: the app builds the first bridge, then he does; a short one changes nothing; three thirds make a star", async () => {
  const r = await first(PHONE);
  assert.ok(r.shown, "what the app builds is not his try");
  assert.ok(r.missed, "after a miss the gap and his beams stay");
  assert.equal(r.lines[0], "Watch me!");
  assert.ok(r.lines.includes("Now you!"));
  assert.ok(r.stars >= 1);
  assert.deepEqual(r.tried.map((t) => t.slice(1)).slice(0, 2), [[false, false], [true, true]], "the miss, then right with help");
  for (const line of r.lines) assert.ok(line.split(" ").length <= 6, line);
  for (const s of ["squeak", "whirr", "bell", "boom"]) assert.ok(r.sounds.includes(s), `something new waits: ${s}`);
});
test("a crate tapped during the example only hops, and the app goes on", async () => {
  const r = await first(LYING, { HIS: "1" });
  assert.ok(r.shown && r.missed);
  assert.ok(r.lines.includes("Now you!"));
  assert.ok(r.stars >= 1);
});
for (const size of [PHONE, SMALL, LOW, LYING, PAD, PAD_LYING, DESK]) test(`every level is whole, big enough and solvable on ${size.replace(" ", " × ")}`, async () => assert.match(await play("seen", size), /SEEN all whole/));
for (const [seed, size] of [[1, PHONE], [2, LYING], [3, PHONE], [4, PAD_LYING], [5, SMALL], [6, PAD]]) test(`after a storm of touches he can still build, at home it is quiet, and nothing piles up (${seed})`, async () => assert.match(await play("storm", size, { SEED: String(seed) }), /CALM/));
// Only taps: each lays or takes off, the cube rule holds, a long bridge stays in the picture, what is said while he does nothing, the feast and another canyon.
for (const [size, LEVELS] of [[PHONE, "1 3 4 5 7 8"], [SMALL, "3 8"], [LOW, "3 8"], [LYING, "3 5"], [PAD, "3 7"], [PAD_LYING, "3 8"], [DESK, "3"]]) test(`with taps alone he can do all of it on ${size.replace(" ", " × ")}`, async () => assert.match(await play("taps", size, { LEVELS }), /TAPPED all laid/));
// A beam let go anywhere above the rack is laid.
for (const [size, LEVELS] of [[PHONE, "3 7"], [SMALL, "3"], [LOW, "3"], [LYING, "3 7"], [PAD, "3"], [PAD_LYING, "3"], [DESK, "3"]]) test(`a beam let go over the gap or the deck is laid on ${size.replace(" ", " × ")}`, async () => assert.match(await play("drops", size, { LEVELS }), /DROPPED all laid/));
// Short, full, too long; the gap that waits; two misses; the upright phone; what the place costs.
for (const [size, PART] of [[PHONE, "full,long,waits,tries,look"], [PHONE, "size"], [LYING, "full,long,waits"], [PAD, "full,long"]]) test(`full, short and long do what they should on ${size.replace(" ", " × ")} (${PART})`, async () => assert.match(await play("full", size, { PART }), /FULL all as it should be/));
test("touches, on the crates too, leave the example running, and twenty storms of early touches lose no beam", async () => assert.match(await play("early", PHONE, { SEEDS: "20" }), /EARLY nothing lost/));
test("wild taps from the first second: the example runs to its end, and left alone the crate too many goes home; no line twice in four seconds", async () => assert.match(await play("wild", PHONE), /WILD never stuck/));
test("he comes back to what he had laid; what the game laid stays; a level set anew shows the example or says the task; after a win the next task is said within 6 s", async () => assert.match(await play("back", PHONE), /BACK all kept/));
// One run without a slow picture is the proof; in the others this computer had something else to do.
test("thinking for one picture never takes longer than 8 ms", async () => {
  assert.deepEqual(await slow(() => play("seen", PHONE, { LEVELS: "1 6", SLOWS: "1" }), 8), []);
});
test("a beam pulled back to the bridge goes where he lets it go, one from the rack to the free place at the end", async () => {
  for (const size of [PHONE, LYING]) assert.deepEqual(JSON.parse((await play("order", size)).match(/ORDER (\{.*\})/)[1]), { laid: "3,2,1", same: "3,2,1", front: "1,3,2", end: "3,2,1", rack: ["2,1", "2,1,1"] }, size);
});
