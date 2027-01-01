/* The races: their rules alone, and the game played as a child plays it, without a browser (scripts/play.mjs).
   node --test tests/next-race.mjs     one of them by hand: PLAIN=1 SEED=7 node scripts/play.mjs next/games/race.js tests/plays/race-storm.mjs out 390 664 */
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { COUNTRIES, FINISH, GROUP, LANE, LONG, WALLS, STAND, amounts, bend, country, finish, nuts, plan, places, run } from "../next/games/race-rules.js";
import { rules, top } from "../next/engine/levels.js";

const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

test("3000 runs on every level: three different answers, one right, no number twice, the right lane moves", () => {
  for (let level = 1; level <= top("count"); level++) {
    const r = rules("count", level), random = dice(level * 7919), lanes = [0, 0, 0];
    for (let i = 0; i < 3000; i++) {
      const walls = run(r, { random, round: i % 3, due: i % 5 ? [] : ["3", "7", "12"] });
      assert.equal(walls.length, WALLS);
      assert.equal(new Set(walls.map((q) => q.n)).size, WALLS, `level ${level}: a number twice ${walls.map((q) => q.n)}`);
      walls.forEach((q, k) => {
        const why = `level ${level}: ${JSON.stringify(q)}`;
        assert.equal(q.form, plan(level)[k], why); assert.equal(q.answers.length, 3, why); assert.equal(new Set(q.answers).size, 3, why);
        assert.equal(q.answers[q.right], q.n, why);
        for (const a of q.answers) assert.ok(Number.isInteger(a) && a > 0 && a <= Math.max(r.top, 5) + 100 && a <= 9999, why);
        if (q.form === "more") assert.equal(Math.max(...q.answers), q.n, why);
        if (amounts(q.form) && (q.form === "show" || q.form === "more")) assert.ok(q.answers.every((a) => a <= 40), why);
        if (q.form === "join") assert.equal(q.shown[0] + q.shown[1], q.n, why);
        if (q.form === "less") assert.equal(q.shown[0] - q.shown[1], q.n, why);
        if (q.form === "row") {
          const gap = q.shown.indexOf(null), full = q.shown.map((x, j) => (j === gap ? q.n : x)), step = full[1] - full[0];
          assert.ok(gap > 0 && step && full.every((x, j) => x === full[0] + j * step && x > 0), why);
        }
        if (q.form === "big" || q.form === "pile") for (const a of q.answers) assert.ok(places(a).every((d) => d <= 3), why);
        if (k) assert.notEqual(q.right, walls[k - 1].right, why);
        lanes[q.right]++;
      });
    }
    for (const n of lanes) assert.ok(n > 3000 * WALLS * 0.28, `level ${level}: lanes ${lanes}`);
  }
});
test("six groups of ten nuts, on the road, clear of the walls and of where he stops", () => {
  const random = dice(3);
  for (let i = 0; i < 500; i++) {
    const all = nuts({ random });
    assert.equal(all.length, (WALLS + 1) * GROUP);
    for (const n of all) {
      assert.ok(Math.abs(n.x) <= LANE + 0.01, `off the road ${n.x}`);
      assert.ok(n.s % LONG > 8 && n.s % LONG < LONG - STAND - 2 && n.s < FINISH, `a nut at ${n.s}`);
    }
  }
});
test("the road: one smooth line, straight around every wall", () => {
  for (let s = 0; s < FINISH + LONG; s += 0.1) assert.ok(Math.abs(bend(s + 0.1) - bend(s)) < 0.06, `a kink at ${s}`);
  for (let k = 0; k < 7; k++) for (const d of [-STAND - 3, -STAND, 0, 5]) assert.ok(Math.abs(bend(k * LONG + d)) < 1e-9, `bent at wall ${k}, ${d}`);
});
test("five countries in order; five faces bring a trophy and a harder round; an old flag driven again changes nothing", () => {
  let had, trophies = 0;
  for (let i = 0; i < 12; i++) { assert.equal(country(had), i % 5); const x = finish(had, country(had)); had = x.had; trophies += x.trophy; }
  assert.equal(trophies, 2); assert.equal(had.round, 2); assert.equal(had.run, 12);
  const again = finish(had, 0); assert.deepEqual(again.had.flags, had.flags); assert.equal(again.trophy, false); assert.equal(COUNTRIES.length, 5);
});

const play = (name, env, [wide, high]) => {
  const out = mkdtempSync(path.join(tmpdir(), "race-"));
  return new Promise((done, no) => execFile("node", ["scripts/play.mjs", "next/games/race.js", `tests/plays/${name === "alone" ? "" : "race-"}${name}.mjs`, out, String(wide), String(high)], { cwd: new URL("..", import.meta.url), env: { ...process.env, PLAIN: "1", ...env }, maxBuffer: 1 << 26, timeout: 600000 }, (e, text) => {
    rmSync(out, { recursive: true, force: true });
    if (e || !text.includes("no errors")) no(new Error(`${name}: ${e?.message || ""}\n${text.slice(-3000)}`)); else done(text);
  }));
};
test("the first time: it is shown, he takes over, runs to the finish, and three runs are a star", async () => {
  assert.match(await play("first", { SEED: "1" }, [820, 1180]), /FIRST/);
});
test("a whole run on a phone: two wrong towers, the hand, a tap, a stroke up, a thumb that only lies there, home and back to the same wall", async () => {
  assert.match(await play("run", { SEED: "2", LEVEL: "5" }, [390, 664]), /RUN/);
});
test("the same when two misses have made it easier: he still comes back to the wall he left", async () => {
  assert.match(await play("run", { SEED: "2" }, [390, 664]), /RUN/);
});
// ---------- driving: finger anywhere (next/engine/pull.js), the same drags as in the truck race (tests/run-world.cjs) ----------
for (const [how, size] of [["plain", [390, 664]], ["wobbly", [844, 340]], ["short", [820, 1180]], ["slow", [320, 568]], ["two", [390, 664]], ["palm", [844, 340]]]) test(`a whole run with only ${how} drags, begun anywhere but on the truck: every tower right, never off the road, no jump, and letting go hurries nothing (${size.join(" × ")})`, async () => {
  const r = JSON.parse((await play("drag", { SEED: "4", HOW: how }, size)).match(/DRAG (\{.*\})/)[1]); assert.equal(r.good, WALLS); assert.ok(r.far <= 1.1 * LANE + 0.01, `${r.far}`); assert.ok(r.leap < 0.75, `${r.leap}`);
});
test("the same drags bring the truck to the same place, ten times out of ten", async () => {
  await import("../next/engine/pull.js"); const { Finger, Lane } = globalThis.Pull;
  const once = () => { const f = new Finger(), lane = new Lane({ lanes: [-LANE, 0, LANE], per: 48 }), xs = []; f.down(1, 60, 500); for (let i = 0; i < 90; i++) { if (i < 30) f.to(1, 60 + i * 5 + (i % 2 ? 4 : -4), 500 + (i % 3)); if (i === 30) f.up(1); xs.push(lane.step(1 / 60, f.step(1 / 60))); } return xs; };
  const a = once(); for (let n = 0; n < 9; n++) assert.deepEqual(once(), a); assert.ok(Math.abs(a.at(-1) - LANE) < 0.2, `${a.at(-1)}`);
});
for (const [size, more] of [[[390, 664], {}], [[320, 568], { WRONG: "3" }], [[844, 390], {}]]) test(`a child alone, who only does what voice and hand tell him, wins his star (${size.join(" × ")})`, async () => {
  const r = JSON.parse((await play("alone", { SEED: "1", STARS: "1", MOST: "480", ...more }, size)).match(/ALONE (\{.*\})/)[1]); assert.deepEqual(r.bad, []);
});
test("a child who pulls everywhere at once: nothing breaks, nothing piles up", async () => {
  assert.match(await play("storm", { SEED: "3" }, [844, 390]), /CALM/);
});
