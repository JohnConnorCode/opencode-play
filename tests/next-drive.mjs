/* The driving alone, without a screen: he comes to every place he taps, soon, on sand and on ice, and never leaves the field. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { Way } from "../next/engine/drive.js";
import { Keep } from "../next/engine/keep.js";
import { THINGS } from "../next/engine/words.js";
import { NOT_HERE, question } from "../next/games/drive-words.js";
const drive = (way, seconds = 14) => { let t = 0, back = 0, far = 0, near = 1e9; const g = { ...way.goal }; while (way.goal && t < seconds) { way.step(1 / 120); t += 1 / 120; if (way.v < -0.3) back += 1 / 120; far = Math.max(far, Math.hypot(way.x, way.z)); } for (let i = 0; i < 180; i++) { way.step(1 / 120); const { f, s } = way.seen(g); near = Math.min(near, Math.hypot(Math.max(0, -0.6 - f, f - 3.2), Math.max(0, Math.abs(s) - 1))); } return { t, back, far, near }; };
for (const [name, grip] of [["sand", 0.8], ["ice", 0.25]]) test(`he reaches every place on ${name}, from every side`, () => {
  let slow = 0, sum = 0, n = 0;
  for (let from = 0; from < 8; from++) for (let a = 0; a < 16; a++) for (const d of [1, 2.2, 4, 7, 8.9]) {
    const way = new Way({ x: 3.5 * Math.cos(from), z: 3.5 * Math.sin(from), yaw: from * 1.7, grip }); way.to(d * Math.cos((a * Math.PI) / 8), d * Math.sin((a * Math.PI) / 8)); const r = drive(way);
    assert.ok(r.near < 0.75, `${name}: from ${from} to ${a}/${d}: ${r.near.toFixed(2)} beside it after ${r.t.toFixed(1)} s`); assert.ok(r.far < 9.7, "outside the field"); assert.ok(Number.isFinite(way.x + way.yaw + way.v)); slow = Math.max(slow, r.t); sum += r.t; n++;
  }
  assert.ok(slow < 9, `the longest way took ${slow.toFixed(1)} s`); assert.ok(sum / n < 4, `on average ${(sum / n).toFixed(1)} s`);
});
test("a place too near beside him: he backs away first, then comes", () => { const way = new Way(); way.to(2.2, 0); const r = drive(way); assert.ok(r.back > 0.2); assert.ok(r.near < 0.75); });
test("held for a while on a long way, then sent straight on: he still comes", () => { const way = new Way(); way.to(6, 3); way.since = 5.1; /* drive-fetch.js holds him at the edge of the picture just so long. */ way.near(20); const r = drive(way); assert.ok(r.near < 0.75, `${r.near.toFixed(2)} beside it`); });
test("on ice he slides out of the bend, on the road he does not", () => { const most = (grip) => { const way = new Way({ z: -8, grip }); way.to(6, 3); let s = 0; for (let i = 0; i < 480; i++) { way.step(1 / 120); s = Math.max(s, Math.abs(way.side)); } return s; }; assert.ok(most(0.25) > 0.8, "ice " + most(0.25).toFixed(2)); assert.ok(most(1) < 0.2); });
test("sent on and on to a new place, he keeps going", () => { const way = new Way(); let off = 0; for (let i = 0; i < 120 * 12; i++) { const a = i / 120 / 2.4; way.to(6 * Math.cos(a), 6 * Math.sin(a)); way.step(1 / 120); if (i > 900) off = Math.max(off, Math.hypot(way.x - way.goal?.x, way.z - way.goal?.z) || 0); } assert.ok(off < 3.5, off.toFixed(1)); assert.ok(way.v > 1.5, "he keeps going"); });
const play = async (game, name, size, env = {}) => (await promisify(execFile)(process.execPath, ["scripts/play.mjs", `next/games/${game}.js`, `tests/plays/${name}.mjs`, path.join(os.tmpdir(), "next-drive"), ...size.split(" ")], { env: { ...process.env, ...env }, maxBuffer: 1 << 26 })).stdout;
for (const size of ["390 664", "1180 820"]) test(`out of the workshop, over the beach, the ice, through the jungle, over the moon and home (${size})`, async () => assert.match(await play("workshop", "drive-round", size, { SEED: 2 }), /ROUND whole/));
for (const [seed, size, who, place] of [[3, "390 664", "gus", "beach"], [7, "1180 820", "dig", "ice"], [14, "390 664", "rex", "jungle"], [31, "820 1180", "zap", "moon"]]) test(`after a storm of touches ${who} still drives, unfolds and finds the gate (${place})`, async () => assert.match(await play("drive", "drive-storm", size, { SEED: seed, STEPS: 120, WHO: who, PLACE: place }), /CALM/));
test("the springboard on the moon throws him up, over once, and down on his wheels", async () => { const r = JSON.parse((await play("drive", "drive-fling", "1180 820") /* on a phone it is outside the picture while a word is up */).match(/FLING (\{.*\})/)[1]); assert.ok(r.top > 3.5 && r.top < 6, r.top); assert.ok(r.time > 2 && r.time < 4, r.time); assert.ok(r.over > 6.2, "all the way round"); assert.equal(r.left, 0); });
test("what the board asks for: at five longer words, at six and seven two words that both must be read, and never a word that rides on the truck", () => {
  const kept = new Map(), keep = new Keep({ getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) }), long = [...THINGS[4], ...THINGS.pairs];
  for (const level of [1, 3, 5, 6, 7]) {
    keep.setLevel("read", level, true);
    for (const place of Object.keys(NOT_HERE)) for (let i = 0; i < 60; i++) {
      const on = level < 5 ? ["bus", "cat", "hat"] : level === 5 ? ["frog", "duck", "king"] : ["cat", "dog", "bus"], q = question(keep.rules("read"), { place, on, keep }), all = q.all.map((w) => q.things[w]);
      assert.ok(q.all.includes(q.right) && new Set(q.all).size === q.all.length && q.all.length >= 2, `${level} ${q.all}`);
      for (const t of all) assert.ok(!on.includes(t.word) && !NOT_HERE[place].includes(t.word), `level ${level}, ${place}: ${t.item} is on the truck or stands there anyway`);
      if (level === 5) for (const t of all) assert.ok(long.includes(t.word), `level 5 asks ${t.word}`);
      if (level < 6) continue;
      const r = q.things[q.right], others = all.filter((t) => t !== r); assert.equal(r.item.split(" ").length, 2);
      assert.equal(others.filter((t) => t.word === r.word && t.adj !== r.adj).length, 1, `${q.right}: ${q.all}`); assert.equal(others.filter((t) => t.adj === r.adj && t.word !== r.word).length, 1, `${q.right}: ${q.all}`);
    }
  }
});
const fetched = async (size, env) => JSON.parse((await play("drive", "drive-fetch", size, env)).match(/FETCH (\{.*\})/)[1]);
test("reading while he drives: Gus shows the first one, then it is his; the word is said only when the thing is on the truck", async () => { const r = await fetched("390 664", { SEED: 21, WRONG: 1 }); assert.deepEqual(r.bad, []); assert.ok(r.shown); assert.equal(r.wrong, 3); assert.equal(r.tried.length, 6); assert.ok(r.lines.includes("A star for Gus!")); });
test("on the ice too, and when he unfolds in the middle of it", async () => { const r = await fetched("1180 820", { SEED: 22, SEEN: 1, PLACE: "ice", STAND: 1, WRONG: 1 }); assert.deepEqual(r.bad, []); assert.equal(r.wrong, 3); });
for (const [size, env] of [["390 664", { SEED: 3, TWICE: 2 }], ["1180 820", { SEED: 9, TWICE: 4, LEVEL: 3, PLACE: "jungle" }]]) test(`words the app had to show him: they ride along and hop off, and the star still comes (${size})`, async () => { const r = await fetched(size, { SEEN: 1, ...env }); assert.deepEqual(r.bad, []); assert.equal(r.twice, env.TWICE); });
test("a finger sends him elsewhere the moment he looks for room to stand up: the star comes all the same", async () => { const r = await fetched("390 664", { SEED: 2, SEEN: 1, PLACE: "moon", AWAY: 1 }); assert.deepEqual(r.bad, []); assert.ok(r.sent && r.lines.includes("A star for Gus!")); });
test("he goes away with two parts of a star and finds them again", async () => assert.deepEqual((await fetched("820 1180", { SEED: 7, SEEN: 1, LEAVE: 1 })).bad, []));
for (const [seed, size] of [[2, "820 1180"], [5, "820 1180"], [6, "390 664"]]) test(`with the star he sees where he could go next, and one touch on the gate takes him there (${seed})`, async () => { const r = await fetched(size, { SEED: seed, SEEN: 1, ON: 2 }); assert.deepEqual(r.bad, []); assert.equal(r.on, "ice"); assert.ok(r.lines.includes("Look, a penguin!")); });

const tag = async (name, word, size, env) => JSON.parse((await play("drive", name, size, env)).match(new RegExp(word + " (\\{.*\\})"))[1]);
// The four ways to find a thing, each heard by its own sounds; on the way there, a touch beside a thing is only driving, and the sign is no driving.
for (const [place, size, way] of [["beach", "1180 820", ["crumble"]], ["ice", "390 664", ["crack", "crack", "icicle"]], ["jungle", "820 1180", ["creak", "slide"]], ["moon", "390 664", ["pop", "chime"]]])
  test(`${place}: he finds the thing its own way, only a touch on it is an answer, and nothing is behind the sign (${size})`, async () => {
    const r = await tag("drive-look", "LOOK", size, { SEED: 1, PLACE: place }), heard = [...r.sounds]; assert.deepEqual(r.bad, []);
    for (const sound of way) { const i = heard.indexOf(sound); assert.ok(i >= 0, `${place} never sounds ${sound}: ${r.sounds}`); heard.splice(i, 1); }
  });
for (const [size, place] of [["320 568", "beach"], ["664 390", "ice"], ["844 390", "jungle"], ["1440 900", "moon"], ["390 664", "jungle"], ["820 1180", "ice"], ["1180 820", "beach"]])
  test(`the sign and its star hide neither the gate nor a thing he could choose (${size}, ${place})`, async () => assert.deepEqual((await tag("drive-look", "LOOK", size, { SEED: 2, SEEDS: 4, PLACE: place, ONLY: "sign" })).bad, []));
for (const place of ["beach", "ice", "jungle", "moon"]) test(`${place}: sent somewhere he is never more than half hidden for over a second, and held behind something the picture soon turns to him`, async () => assert.deepEqual((await tag("drive-hide", "HIDE", "390 664", { SEED: 1, PLACE: place })).bad, []));
for (const size of ["390 664", "1180 820"]) test(`no dead time: "Watch me!" at once, the next word soon after a star, and none while he plays with a toy (${size})`, async () => assert.deepEqual((await tag("drive-time", "TIME", size, { SEED: 3 })).bad, []));
// With a word up (tests/plays/drive-field.mjs): never from above, three things whole, big, faced to him and behind nothing, nothing hides the truck, a big one is seen to be big.
for (const [seed, size] of [[3, "390 664"], [5, "844 390"], [7, "820 1180"], [3, "1180 820"]]) test(`with a word up the three things are seen whole and from the side, and the truck stays in the picture and in front (${size})`, async () => { const r = await tag("drive-field", "FIELD", size, { SEED: seed }); assert.deepEqual(r.bad, []); assert.ok(r.pitch <= 0.6, `looks down ${r.pitch}`); assert.ok(r.big >= 1.8, `big is ${r.big} times as high`); });
test("a deep thing (the cup on its saucer) stands before none of its neighbours, and sent past the edge he stays in the picture", async () => assert.deepEqual((await tag("drive-field", "FIELD", "820 1180", { SEED: 7, PLACES: "moon", LEVELS: "1", WORDS: "cup,leg,wig" })).bad, []));
// The truck and what is about it (tests/plays/drive-truck.mjs).
for (const [place, size] of [["beach", "390 664"], ["jungle", "1180 820"]]) test(`${place}: only a tap on the truck unfolds him, a finger on the robot turns only him, and a touched thing answers while the truck stays (${size})`, async () => assert.deepEqual((await tag("drive-truck", "TRUCK", size, { SEED: 4, PLACE: place })).bad, []));
// And (tests/plays/drive-stay.mjs): no rest on a hole or a heap, the gate from anywhere within six seconds, one sound for one thing and quiet when left alone.
for (const [place, size] of [["beach", "390 664"], ["ice", "820 1180"], ["jungle", "1180 820"], ["moon", "844 390"]]) test(`quick fingers: no tap on a thing sends him away, close beside it counts, so does a pull that takes the truck into it, and he may think better of the gate (${place} ${size})`, async () => { const r = await tag("drive-quick", "QUICK", size, { PLACE: place, SEED: 4 }); assert.deepEqual(r.bad, []); });
for (const size of ["390 664", "844 390", "820 1180", "1180 820"]) test(`he stays off holes and heaps, the gate always takes him, and a place left alone is quiet (${size})`, async () => { const r = await tag("drive-stay", "STAY", size, { SEED: 3 }); assert.deepEqual(r.bad, []); assert.ok(r.gate <= 6 && r.idle <= 3, JSON.stringify(r)); });
// Nobody to help him (tests/plays/drive-alone.mjs).
for (const size of ["390 664", "1180 820"]) test(`a child alone: doing nothing, touching the wrong thing and then the right one, he always hears and sees what to do (${size})`, async () => assert.deepEqual((await tag("drive-alone", "ALONE", size, { SEED: 5 })).bad, []));
// Pulled, with his finger anywhere (tests/plays/drive-drag.mjs): the way of the finger at once, the same every time, never stuck, in all four places; and the word game with pulls only, and with taps only.
for (const place of ["beach", "ice", "jungle", "moon"]) test(`${place}: a pull anywhere drives that way at once; trembling, slow, short and two-finger pulls too; lifting changes nothing; never stuck`, async () => assert.deepEqual((await tag("drive-drag", "DRAG", "390 664", { SEED: 4, PLACE: place })).bad, []));
for (const [name, env] of [["pulls", { FETCH: 1 }], ["taps", { TAPS: 1 }]]) test(`from the first word to the star with ${name} only`, async () => assert.deepEqual((await tag("drive-drag", "DRAG", "390 664", { SEED: 4, ...env })).bad, []));
// He never leaves the picture, however he is pulled (tests/plays/drive-inview.mjs): with a word up and without, upright and sideways, and the gate is still to be had.
for (const [place, size] of [...["beach", "ice", "jungle", "moon"].map((p) => [p, "390 664"]), ["beach", "844 340"], ["ice", "820 1180"], ["jungle", "1180 820"]])
  for (const [name, env] of [["a word up", { LEVEL: 6 }], ["driving about", { FREE: 1 }]]) test(`${place} ${size}, ${name}: never out of the picture`, async () => assert.deepEqual((await tag("drive-inview", "VIEW", size, { SEED: 4, PLACE: place, ...env })).bad, []));
