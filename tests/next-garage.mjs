/* The garage: its physics alone, and the game played as a child plays it, without a browser (scripts/play.mjs).
   node --test tests/next-garage.mjs     one of them by hand: PLAIN=1 SEED=7 node scripts/play.mjs next/games/garage.js tests/plays/garage-storm.mjs out 390 664 */
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { FIELD, HALF, HANG, RAMP, RAMPS, STARS, TOWERS, World, rampAt } from "../next/games/garage-rules.js";

const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const run = (w, seconds, bodies = []) => { const all = []; for (let t = 0; t < seconds; t += 1 / 60) all.push(...w.step(1 / 60, bodies)); return all; };
const truck = (x, z, vx = 0, vz = 0, y = 0) => ({ x, z, y, top: 2.2, r: 1.8, vx, vz });
const home = (w) => w.blocks.every((b) => Math.hypot(b.x - b.home[0], b.y - b.home[1], b.z - b.home[2]) < 1e-6);
const sound = (w, what) => {
  for (const b of w.blocks) {
    assert.ok([b.x, b.y, b.z, b.rx, b.rz].every(Number.isFinite), `${what}: a broken number`);
    assert.ok(b.y > HALF - 0.05, `${what}: a block in the floor, ${b.y}`);
    assert.ok(b.held || Math.hypot(b.x, b.z) <= FIELD + 0.01, `${what}: a block over the wall`);
  }
  for (const o of w.balls) assert.ok([o.x, o.y, o.z].every(Number.isFinite) && Math.hypot(o.x, o.z) <= FIELD + 0.2, `${what}: a ball got out`);
};
const flat = (b) => [b.rx, b.rz].every((a) => Math.abs(Math.sin(2 * a)) < 1e-6);

test("left alone everything stands: no block moves, nothing is heard", () => {
  const w = new World(), said = run(w, 8);
  assert.deepEqual(said, []);
  assert.ok(home(w));
  assert.equal(w.blocks.length, TOWERS.flatMap((t) => t[2]).reduce((a, b) => a + b));
});

test("a truck through a tower: the blocks fly, fall, lie flat, and the tower builds itself once he is gone", () => {
  const w = new World(), [tx, tz] = TOWERS[0], said = [];
  for (let t = 0; t < 1.6; t += 1 / 60) said.push(...w.step(1 / 60, [truck(tx + 5 - t * 7, tz, -7, 0)]));
  assert.ok(said.some((e) => e.kind === "knock"));
  run(w, 3, [truck(tx - 5, tz)]);
  assert.ok(!home(w));
  assert.ok(w.blocks.every((b) => b.asleep), "something still moves");
  assert.ok(w.blocks.every(flat), "a block stands on an edge");
  sound(w, "after the knock");
  // While he stays beside it, it stays down.
  assert.ok(!run(w, 8, [truck(tx - 3, tz)]).some((e) => e.kind === "rebuild"));
  const back = run(w, 16);
  assert.ok(back.some((e) => e.kind === "rebuild") && back.some((e) => e.kind === "built"));
  assert.ok(home(w), "not every block is home");
});

test("a block he carries goes where he puts it, and can lie on another", () => {
  const w = new World(), a = w.blocks[w.blocks.length - 1], b = w.blocks[0];
  for (let i = 0; i < 40; i++) { w.carry(a, b.x, 6, b.z, 1 / 60); w.step(1 / 60); }
  w.carry(a, b.x, 6, b.z, 1 / 60); a.vx = a.vy = a.vz = 0; w.let(a);
  run(w, 3);
  assert.ok(a.asleep && a.y > HALF * 2, `it went through: ${a.y}`);
  // Taken away again, what lay on it comes down.
  const tower = w.towers[0].blocks.filter((o) => o.y > HALF + 0.1);
  for (const under of w.towers[0].blocks.filter((o) => o.y < HALF + 0.1)) { under.x += 6; w.wake(under); }
  run(w, 3);
  assert.ok(tower.every((o) => o.asleep || o.back), "left in the air");
  sound(w, "after carrying");
});

test("3000 pushes and throws: nothing leaves the field, goes into the floor or breaks, and it comes to rest", () => {
  const w = new World(), r = dice(7);
  for (let i = 0; i < 3000; i++) {
    const x = (r() - 0.5) * 30, z = (r() - 0.5) * 30;
    if (i % 3 === 0) w.hit(x, r() * 4, z, 1 + r() * 4, (r() - 0.5) * 16, (r() - 0.5) * 16, r() * 8);
    if (i % 7 === 0) { const b = w.blocks[(r() * w.blocks.length) | 0]; w.carry(b, x, r() * 9, z, 1 / 60); w.let(b); }
    if (i % 11 === 0) { const o = w.balls[(r() * 3) | 0]; w.carry(o, x, r() * 9, z, 1 / 60); w.let(o); }
    w.step(r() / 20, [truck(x, z, (r() - 0.5) * 14, (r() - 0.5) * 14)]);
    if (i % 50 === 0) sound(w, `push ${i}`);
  }
  run(w, 40);
  sound(w, "at the end");
  assert.ok(home(w), "the towers did not come back");
});

test("old cars go flat under him and come up again", () => {
  const w = new World(), c = w.cars[0];
  const said = run(w, 1, [truck(c.x, c.z)]);
  assert.ok(said.some((e) => e.kind === "squash") && c.squash < 0.45);
  assert.ok(w.floor(c.x, c.z) < 0.4);
  const after = run(w, 5);
  assert.ok(after.some((e) => e.kind === "pop") && Math.abs(c.squash - 1) < 0.03);
});

test("the stars hang where only a jump gets them; when all ten are taken new ones come", () => {
  const w = new World();
  for (const [x, z] of STARS) assert.ok(!run(w, 0.1, [truck(x, z), { ...truck(x, z), top: 5.4 }]).some((e) => e.kind === "star"), `taken from the ground at ${x}, ${z}`);
  const counts = [];
  for (const [x, z] of STARS) for (const e of run(w, 0.05, [truck(x, z, 0, 0, HANG - 2.2)])) if (e.kind === "star") counts.push(e.hard);
  assert.deepEqual(counts, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.ok(run(w, 3).some((e) => e.kind === "fresh"));
  assert.deepEqual(w.saved(), { got: [] });
  assert.equal(new World({ got: [0, 3] }).stars.filter((s) => s.got).length, 2);
});

test("a ramp rises from its foot to its end and nowhere else", () => {
  for (const [x, z, yaw] of RAMPS) {
    const at = (u) => rampAt(x + Math.sin(yaw) * u, z + Math.cos(yaw) * u);
    assert.ok(at(-RAMP.long / 2 + 0.01) < 0.05 && Math.abs(at(0) - RAMP.high / 2) < 0.01 && at(RAMP.long / 2 - 0.01) > RAMP.high - 0.05 && at(RAMP.long / 2 + 0.1) === 0);
  }
});

test("everything falling at once costs little", () => {
  const w = new World();
  for (const [x, z] of TOWERS) w.hit(x, 1.5, z, 5, 3, 3, 9);
  const from = performance.now(); let n = 0;
  for (; n < 240; n++) w.step(1 / 60, [truck(0, 0, 3, 3), truck(3, 3, -2, 0)]);
  const each = (performance.now() - from) / n;
  assert.ok(each < 3, `${each.toFixed(2)} ms a picture`);
});

const play = (name, env, [wide, high]) => {
  const out = mkdtempSync(path.join(tmpdir(), "garage-"));
  return new Promise((done, no) => execFile("node", ["scripts/play.mjs", "next/games/garage.js", `tests/plays/garage-${name}.mjs`, out, String(wide), String(high)], { cwd: new URL("..", import.meta.url), env: { ...process.env, ...env, PLAIN: "1" }, maxBuffer: 1 << 26, timeout: 600000 }, (e, text) => {
    rmSync(out, { recursive: true, force: true });
    if (e || !text.includes("no errors")) no(new Error(`${name}: ${e?.message || ""}\n${text.slice(-3000)}`)); else done(text);
  }));
};
test("he drives, changes, jumps to stars, knocks a tower, lets a friend out, and finds it all again", async () => {
  assert.match(await play("first", { SEED: "1" }, [820, 1180]), /FIRST/);
});
test("a child who pulls everywhere at once: nothing breaks, nothing piles up", async () => {
  assert.match(await play("storm", { SEED: "1", STEPS: "220" }, [844, 390]), /CALM/);
});
for (const size of [[390, 664], [844, 340]]) test(`a child alone, who does only what voice and hand show, drives, ${size.join(" x ")}`, async () => {
  assert.match(await play("alone", { SEED: "1" }, size), /ALONE/);
});
test("a finger anywhere drives him; on the standing robot and on a block he moves what he touches", async () => {
  assert.match(await play("drive", { SEED: "1" }, [390, 664]), /DRIVE/);
});
test("the same with the phone lying down", async () => {
  assert.match(await play("drive", { SEED: "1" }, [844, 340]), /DRIVE/);
});
