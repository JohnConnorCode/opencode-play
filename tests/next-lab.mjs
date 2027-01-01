// The rolling lab: the same motion as the old lab, and experiments with one plain answer. Rules, and the game played as a child plays it, without a browser (scripts/play.mjs; what is looked for stands in tests/plays/planets-kit.mjs).
//   node --test tests/next-lab.mjs     node scripts/check.mjs lab
import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { checks } from "./plays/planets-kit.mjs";
import { GIFTS, HEIGHTS, IDS, RUGS, THINGS, aim, course, duel, race, plain, question, sample, track, why } from "../next/games/lab-rules.js";

const old = await import("../ramps-physics.js"), P = globalThis.RollingPhysics || old.default;

test("same heights, surfaces and things as the old lab: the same order and the same times", () => {
  const close = (a, b, what) => assert.ok(Math.abs(a - b) <= 0.02 * b, `${what}: ${a} against ${b}`);
  const cases = [...[0.45, 0.8, 1.05].flatMap((h) => ["wood", "felt"].map((s) => [h, s]))];
  for (const [h, s] of cases) {
    const was = P.track(h, s), is = track(h, s, "ball");
    for (const k of ["rampTime", "arrival", "duration", "rampSpeed", "length"]) close(is[k], was[k], `${h} ${s} ${k}`);
    for (let t = 0; t < was.duration + 0.2; t += 0.1) { const a = P.sample(was, t), b = sample(is, t); assert.ok(Math.abs((b.on ? -P.run + b.s * Math.cos(is.angle) : b.x) - a.x) < 0.02, `${h} ${s} at ${t}`); }
  }
  for (const [mode, choices] of [...[[0, 1], [1, 0], [0, 0], [1, 1]].map((c) => ["height", c]), ...[["wood", "felt"], ["felt", "wood"], ["wood", "wood"], ["felt", "felt"]].map((c) => ["surface", c])]) {
    const was = P.experiment(mode, choices), is = race(mode === "height" ? choices.map((c) => P.heights[c]) : [0.8, 0.8], mode === "height" ? ["wood", "wood"] : choices, ["ball", "ball"]);
    assert.equal(is.winner, was.winner === "together" ? "both" : was.winner, `${mode} ${choices}`);
  }
});

test("what is true stays true", () => {
  const a = (h, s, i) => track(h, s, i).arrival;
  assert.ok(a(1.05, "wood", "ball") < a(0.45, "wood", "ball"), "higher is faster");
  assert.equal(a(0.8, "wood", "ball"), a(0.8, "wood", "steel"), "heavy or light, the same");
  assert.ok(a(0.8, "wood", "ball") < a(0.8, "wood", "wheel"), "a wheel is slower to get turning");
  assert.ok(a(0.8, "wood", "ball") < a(0.8, "wood", "beach"));
  assert.ok(a(0.8, "ice", "ball") < a(0.8, "wood", "ball"), "on ice it slides, without having to turn");
  assert.equal(a(0.45, "wood", "brick"), Infinity, "a brick stays on a low ramp");
  assert.ok(isFinite(a(1.35, "wood", "brick")), "and slides down a high one");
  assert.ok(isFinite(a(0.25, "ice", "brick")));
  for (const id of IDS) for (const s of RUGS) for (const h of HEIGHTS) {
    const lane = track(h, s, id);
    assert.ok(lane.duration >= 0 && isFinite(lane.duration), `${h} ${s} ${id}`);
    for (let t = 0, was = 0; t <= lane.duration; t += 0.05) { const gone = sample(lane, t).gone; assert.ok(gone >= was - 1e-9, `${h} ${s} ${id} never runs back`); was = gone; }
  }
});

test("3000 experiments a level: one plain answer, and not always on the same side", () => {
  for (let level = 1; level <= 4; level++) {
    let seed = level * 7919, last = "";
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, won = { blue: 0, orange: 0, both: 0 }, keys = new Set();
    for (let n = 0; n < 3000; n++) {
      const q = question(level, rnd, last), r = race(q.h.map((i) => HEIGHTS[i]), q.rug, q.thing);
      assert.ok(plain(r)); assert.equal(q.winner, r.winner); won[q.winner]++;
      assert.notEqual(q.key, last); last = q.key; keys.add(q.key);
      const differs = ["h", "rug", "thing"].filter((k) => q[k][0] !== q[k][1]);
      if (level === 1) { assert.deepEqual(differs, ["h"]); assert.ok(Math.abs(q.h[0] - q.h[1]) >= 2); }
      if (level === 2) assert.deepEqual(differs, ["rug"]);
      if (level === 3) assert.deepEqual(differs, ["thing"]);
      if (level === 4) assert.ok(differs.length === 2 ? q.winner !== "both" : q.winner === "both", `${differs} ${q.winner}`);
      assert.ok(why(q).split(" ").length <= 8);
    }
    assert.ok(keys.size >= 4, `level ${level}: ${keys.size} different questions`);
    for (const side of level < 4 ? ["blue", "orange"] : ["blue", "orange", "both"]) assert.ok(won[side] > 700, `level ${level} ${side} ${won[side]}`);
  }
});

test("twelve things for twelve stars", () => assert.equal(new Set(GIFTS).size, 12));

test("\"Which one will be first?\": 3000 races a level, one plain answer he can name, never the same twice running", () => {
  for (let level = 1; level <= 4; level++) {
    let seed = level * 104729, last = "";
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, keys = new Set(), kinds = new Set(), won = {};
    for (let n = 0; n < 3000; n++) {
      const q = duel(level, rnd, last), r = race(q.h.map((i) => HEIGHTS[i]), q.rug, q.thing);
      assert.ok(plain(r), q.key); assert.equal(q.winner, r.winner); assert.notEqual(q.key, last); last = q.key;
      const differs = ["h", "rug", "thing"].filter((k) => q[k][0] !== q[k][1]);
      assert.equal(differs.length, 1, "one difference only: " + q.key);
      assert.equal(q.winner === "both", q.kind === "same", q.key);
      keys.add(q.key); kinds.add(q.kind); won[q.winner] = (won[q.winner] || 0) + 1;
    }
    assert.equal(kinds.size, level); assert.ok(keys.size >= 4, `level ${level}: ${keys.size} different races`);
    assert.ok(won.blue > 500 && won.orange > 500, JSON.stringify(won));
  }
});
test("\"Roll it to\" a number: on the row, something to do, not the last one again, further as he counts further", () => {
  assert.deepEqual([course(5), course(10), course(20)].map((c) => c.base + c.steps), [5, 10, 20]);
  for (const top of [5, 10, 20]) {
    const row = course(top), seen = new Set(); let seed = top * 7, last = 0, set = 1;
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let i = 0; i < 2000; i++) {
      const n = aim(row, set, last, rnd);
      assert.ok(Number.isInteger(n) && n > row.base && n <= row.base + row.steps, `${n} of ${top}`); assert.notEqual(n, row.base + set, "it is set for it already"); assert.notEqual(n, last); assert.ok(Math.abs(n - row.base - set) <= 4, `${set} to ${n}: too many presses`);
      last = n; set = n - row.base; seen.add(n);
    }
    assert.equal(seen.size, row.steps - 1, `${top}: ${seen.size} numbers`); // Every one of the row comes, but for the first.
  }
});

// Played: next/games/lab.js, through scripts/play.mjs.
const said = new Set(Object.values(THINGS).map((x) => x.name));
for (const level of [1, 2, 3, 4]) { let seed = level * 31; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 2000; i++) for (const q of [question(level, rnd), duel(level, rnd)]) said.add(q.line).add(why(q)); }
for (const x of ["Roll it to", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"]) said.add(x);
checks({ test, describe, assert, id: "lab", child: (size, play) => test(`a child alone, who does only what voice and hand show, wins a star, nothing stuck (${size})`, play), lines: said, counts: [1, 3, 6] });

test("his finger: short and shaky pulls, the crank sideways, the rug that follows, and a hand for the shelf, the wheel and the flag", async () => {
  const { execFileSync } = await import("node:child_process"), { mkdtempSync, rmSync } = await import("node:fs"), { tmpdir } = await import("node:os"), path = await import("node:path");
  const out = mkdtempSync(path.join(tmpdir(), "lab-finger-"));
  try {
    for (const size of [["390", "664"], ["844", "340"]]) {
      let text; try { text = execFileSync(process.execPath, ["scripts/play.mjs", "next/games/lab.js", "tests/plays/lab-finger.mjs", out, ...size], { cwd: path.resolve(import.meta.dirname, ".."), env: { ...process.env, PLAIN: "1", SEED: "4" }, encoding: "utf8", maxBuffer: 1 << 27 }); } catch (e) { text = e.stdout || String(e); }
      assert.doesNotMatch(text, /FAILED/, size.join(" × ") + " " + text.slice(text.indexOf("FAILED"), text.indexOf("FAILED") + 600));
    }
  } finally { rmSync(out, { recursive: true, force: true }); }
});
