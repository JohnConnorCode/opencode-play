/* Fast taps here and there win nothing, slow trying does; what he has earned is his at once; and the way home always shows how many stars he has. node --test tests/next-wild.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Sway } from "../next/engine/glide.js";
import { Touch } from "../next/engine/touch.js";
import { Task } from "../next/engine/task.js";
const root = path.resolve(import.meta.dirname, "..");
const play = (game, rows, every) => { const out = mkdtempSync(path.join(tmpdir(), "wild-")); try { return execFileSync("node", ["scripts/play.mjs", `next/games/${game}.js`, "tests/plays/wild.mjs", out, "390", "664"], { cwd: root, encoding: "utf8", env: { ...process.env, HAND: "1", SEED: "3", ROWS: rows, EVERY: String(every) } }); } finally { rmSync(out, { recursive: true, force: true }); } };
const won = (text) => JSON.parse(text.match(/WILD (\{.*\})/)[1]), shown = (text) => [...text.matchAll(/stars on the button: (\d+)/g)].map((m) => +m[1]);
for (const [game, rows] of [["theatre", "0.7"], ["read-way", "0.87"], ["house", "0.87 0.62"], ["marbles", "0.7 0.5"], ["coaster", "0.8 0.6"]]) test(`hammering wins nothing: ${game}`, () => {
  const { tried, thirds, stars } = won(play(game, rows, 0.3)); assert.ok(tried <= 1 && thirds <= 1 && !stars, JSON.stringify({ tried, thirds, stars })); // One third may be the shown example.
});
test("the same taps, slowly, are tries, and every star shows on the way home at once", () => {
  const text = play("read-way", "0.87", 2.2), { tried, stars } = won(text); assert.ok(tried > 3, tried + " tries"); assert.deepEqual(shown(text), [...Array(stars + 1).keys()]); assert.ok(stars > 0);
});
test("three places within two and a half seconds; letters and crates he may tap one after the other", () => {
  const stage = { time: 0, wide: 390, high: 664, canvas: { style: {}, addEventListener() {} } }, touch = new Touch(stage), told = [], app = { touch, keep: { tried: (t) => told.push(t) } }, tap = (t, x, y) => touch.spots.push([t, x, y]);
  tap(0, 60, 580); tap(0.5, 70, 590); tap(1, 200, 580); assert.equal(touch.wild, false, "two places"); tap(1.4, 330, 580); assert.equal(touch.wild, true, "three");
  const read = new Task(app, { game: "way", skill: "read", item: "hop" }), spell = new Task(app, { game: "train", skill: "spell", item: "cat" }); assert.deepEqual([read.hit(), told.length], [false, 0]); assert.deepEqual([spell.hit(), told.length], [true, 1]);
  tap(5, 200, 580); assert.equal(touch.wild, false, "he stopped to look"); assert.equal(read.hit(), true);
});
test("judged by the tap that chose, not by what he touches while he is shown the answer; and a pull is never a wild tap", () => {
  const on = {}, stage = { time: 0, wide: 390, high: 664, canvas: { style: {}, setPointerCapture() {}, addEventListener: (e, f) => (on[e] = f) }, sway: new Sway() }, touch = new Touch(stage), app = { touch, keep: { tried() {} } }; touch.rest = {};
  const send = (e, x, y) => on["pointer" + e]({ clientX: x, clientY: y, pointerId: 1, pointerType: "touch", width: 30, height: 30, button: 0 }), tap = (t, x, y) => { stage.time = t; send("down", x, y); send("up", x, y); }, pull = (t, x) => { stage.time = t; send("down", x, 580); send("move", x, 300); send("up", x, 300); };
  const ear = (item) => new Task(app, { game: "coaster", skill: "ear", item });
  const right = ear("cat"); tap(1, 60, 580); right.pick(); tap(1.5, 200, 580); tap(2, 330, 580); assert.equal(touch.wild, true); assert.equal(right.hit(), true, "he tapped about after his answer");
  const fast = ear("hat"); fast.pick(); assert.equal(fast.hit(), false); tap(9, 60, 580); fast.pick(); assert.equal(fast.hit(), true, "the next choice is judged anew");
  tap(20, 60, 580); tap(20.6, 200, 580); pull(21.2, 330); assert.equal(touch.wild, false, "two names heard, then the third pulled over");
  tap(30, 60, 580); tap(30.5, 200, 580); tap(31, 330, 580); assert.equal(touch.wild, true); pull(45, 330); assert.equal(touch.wild, false, "hammered, looked for a while, and pulled his answer over");
});
for (const [game, job] of [["bridge", "bridge"], ["read-way", "way"], ["house", "house"], ["coaster", "coaster"], ["marbles", "marbles"], ["plane", "plane"], ["theatre", "theatre"], ["spell-train", "train"], ["ship", "ship"]]) test(`he went home with a full star: back again it is given first: ${game}`, () => {
  const out = mkdtempSync(path.join(tmpdir(), "star-")); try {
    const text = execFileSync("node", ["scripts/play.mjs", `next/games/${game}.js`, "tests/plays/star-back.mjs", out, "390", "664"], { cwd: root, encoding: "utf8", env: { ...process.env, JOB: job }, maxBuffer: 1 << 26 }), got = JSON.parse(text.match(/GIVEN (\{.*\})/)[1]);
    assert.ok(got.after !== null && got.after < 8, `given after ${got.after} s`); assert.deepEqual([got.stars, got.part], [1, 0]); assert.doesNotMatch(text, /FAILED/);
  } finally { rmSync(out, { recursive: true, force: true }); }
});
test("a star is written down before its show begins: he may go home in the middle of it", () => {
  const dir = path.join(root, "next/games"); let n = 0;
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".js"))) { const s = readFileSync(path.join(dir, f), "utf8"), show = s.search(/\.give\(\(\) =>|goal\.has\(0\)/); if (show < 0) continue; n++; const at = s.indexOf("keep.star(");
    if (f === "planets-close.js") { const ask = readFileSync(path.join(dir, "planets-ask.js"), "utf8"); assert.ok(at < 0 && ask.indexOf("keep.star(") > 0 && ask.indexOf("keep.star(") < ask.indexOf("close.land("), f); continue; } // The show stands here, what starts it there.
    assert.ok(at > 0 && at < show, f); }
  assert.ok(n >= 16, `only ${n} games with a star`);
});
