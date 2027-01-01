/* The landing, line by line: next/home/LIST.md says what it must do, and names the test here that proves each line.
   node --test tests/next-home.mjs
   Nothing here reads the source to prove a line: a finger moves, time passes, and we look at where things are on the screen, what was said, what was played and what is kept.
   A test marked todo is a line the landing does not meet yet: it runs, it fails, and it says why. Take the mark away when it is mended.
   The real stage, touch and home place, without any drawing (stand.mjs). Where a place is left out it is to keep this small; one test opens all twelve. */
import test, { afterEach } from "node:test";
import v8 from "node:v8";
import vm from "node:vm";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { FETCHED, open, voiced } from "./stand.mjs";
import { AROUND, FIRST, ROUND, after, grown, lamps, winterOn } from "../next/home/home.js";
import { numbers } from "../next/engine/words.js";
import { MOONS, PAGES } from "../next/home/moons.js";
import { RING, STEP, high as land } from "../next/home/world.js";
import { friendsOf } from "../next/home/lives.js";
import { dayOf } from "../next/engine/keep.js";
import { GAMES } from "../next/games.js";
import { Vector3 } from "../next/engine/three.js";

const root = path.resolve(import.meta.dirname, "..");
// This Mac is short of memory: what a closed landing held goes at once.
for (const flag of ["--expose-gc", "--optimize-for-size", "--max-semi-space-size=1"]) v8.setFlagsFromString(flag); const gc = vm.runInNewContext("gc"); afterEach((t) => { gc(); if (process.env.SHOW) console.log("memory", Math.round(process.memoryUsage().rss / 1e6), "MB, at most", Math.round(process.resourceUsage().maxRSS / 1024), "after", t.name.slice(0, 40)); });
const SIZES = [[320, 568], [390, 844], [844, 390], [820, 1180], [1180, 820], [1440, 900]], SUMMER = "2026-07-15T12:00:00";
const V = (x, y, z) => new Vector3(x, y, z), { abs } = Math;
/** A kept game, as keep.js writes it. */
const kept = (over = {}) => ({ "aury-keep": { v: 1, stars: 0, old: 0, hung: 0, items: {}, days: {}, level: {}, run: {}, stay: {}, found: {}, own: {}, seen: {}, ...over } });
const WEAK_COUNT = kept({ days: { [dayOf(new Date(SUMMER))]: { try: { count: [0, 0, 6] }, games: { bridge: [6, 2] } } } });

// ---------- looking at the screen ----------
const place = (s, id) => s.home.places.find((p) => p.id === id);
const middle = (s) => s.home.places.find((p) => p.i === s.home.round.i);
/** A point of a thing, on the screen: [x, y]. */
const spotOf = (s, o, x = 0, y = 0, z = 0) => { s.stage.scene.updateMatrixWorld(true); return s.spot(o.localToWorld(V(x, y, z))); };
const seen = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const inside = (o, group) => { for (; o; o = o.parent) if (o === group) return true; return false; };
/** What a finger here would meet: the thing that has a zone, or null. */
const zoneAt = (s, x, y) => { for (let o = s.app.answer.under(x, y)?.object; o; o = o.parent) if (o.userData.zone) return { o, zone: o.userData.zone }; return null; };
/** The board with the name: [left, top, right, bottom] on the screen. */
const signBox = (s, p) => { const pts = []; for (const x of [-1, 1]) for (const y of [-1, 1]) pts.push(spotOf(s, p.sign.board, (x * p.sign.wide) / 2, p.sign.middle + y * 0.49, 0.07)); return [Math.min(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[1])), Math.max(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[1]))]; };
const onScreen = (s, [a, b, c, d]) => c > 0 && a < s.wide && d > 0 && b < s.high;
const whole = (s, [a, b, c, d]) => a >= 0 && c <= s.wide && b >= 0 && d <= s.high;
const TODAY = dayOf(new Date(SUMMER)), had = (id) => ({ "aury-last": `${id} ${TODAY}` }), pageOfId = (id) => "/" + PAGES[id] + (id === "races" ? "?road=numbers" : "");
/** What a finger here touches: the drawn thing itself, or the place whose round ground it lands on (within 2.15 of the middle of its pad); or null. */
const touched = (s, x, y) => { const z = zoneAt(s, x, y)?.zone; if (z) return z; const hit = s.app.answer.under(x, y); return (hit && s.home.places.find((p) => { if (!p.live) return false; const v = s.home.world.pads[p.i].worldToLocal(hit.point.clone()); return Math.abs(v.y) < 0.4 && Math.hypot(v.x, v.z) < 2.15; })?.up.userData.zone) || null; };
const placeAt = (s, x, y) => touched(s, x, y)?.p || null;
/** Points of the screen where the drawn shape of this place (or its name) is on top, nearest its heart first; at most so many. */
function shapeOf(s, p, step = 12, far = 204, most = Infinity) {
  s.stage.scene.updateMatrixWorld(true); const [u, v] = s.spot(s.home.heart(p)), all = [], out = [];
  for (let dy = -far; dy <= far; dy += step) for (let dx = -far; dx <= far; dx += step) { const x = u + dx, y = v + dy; if (x > 0 && x < s.wide && y > 0 && y < s.high) all.push([x, y, Math.hypot(dx, dy)]); }
  for (const [x, y] of all.sort((a, b) => a[2] - b[2])) { if (placeAt(s, x, y) === p) out.push([x, y]); if (out.length >= most) break; }
  return out;
}
/** One touch on the place, where it is drawn. */
const touchPlace = async (s, p) => { const [at] = shapeOf(s, p, 8, 204, 1); assert.ok(at, "nothing of " + p.id + " is on the screen"); await s.tap(...at); return at; };
/** How wide and high the part of the screen is that means this thing: [w, h]. */
const extent = (s, o, x, y, z) => { const [u, v] = spotOf(s, o, x, y, z), xs = [], ys = []; for (let dy = -96; dy <= 96; dy += 6) for (let dx = -96; dx <= 96; dx += 6) if (means(s, u + dx, v + dy)?.o === o) { xs.push(dx); ys.push(dy); } return xs.length ? [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)] : [0, 0]; };
const said = (s, since = 0) => s.log.filter((e) => e.t >= since && (e.kind === "say" || e.kind === "mute")).map((e) => e.what);
const heard = (s, since = 0) => s.log.filter((e) => e.t >= since && e.kind === "play").map((e) => e.what);
const tapOn = async (s, o, x = 0, y = 0, z = 0) => { const [u, v] = spotOf(s, o, x, y, z); await s.tap(u, v); return [u, v]; };
/** The seconds from t until the round gate is shut: from there on the next place is built. */
const shutIn = (s, t) => s.all("shut", t)[0].t - t;
const opened = (s, since = 0, seconds = 6) => s.until(() => s.all("open", since).length || s.all("page", since).length, seconds);
const shape = (o) => { const out = []; o.updateWorldMatrix(true, true); o.traverse((c) => { if (c.isMesh) out.push(...c.matrixWorld.elements); }); return out; };
const moved = (a, b) => a.reduce((n, x, i) => Math.max(n, Math.abs(x - b[i])), 0);
const turnTo = async (s, id) => { s.home.round.to(AROUND.indexOf(id), 3); assert.ok(await s.until(() => s.home.round.stood, 5), "it did not come to " + id); await s.run(0.4); };
/** A point of the screen where a finger would meet the sea, or null. */
function waterAt(s) {
  const sea = s.home.world.water, p = sea.geometry.attributes.position; s.stage.scene.updateMatrixWorld(true);
  for (let i = 0; i < p.count; i += 7) { const [x, y, z] = s.spot(V(0, 0, 0).fromBufferAttribute(p, i).applyMatrix4(sea.matrixWorld)); if (z < 1 && x > 8 && x < s.wide - 8 && y > 8 && y < s.high - 8 && s.app.answer.under(x, y)?.object === sea && !zoneAt(s, x, y)) return [x, y]; }
  return null;
}
/** What a finger here means to the landing: the thing itself, or null. */
const means = (s, x, y) => s.home.meant({ x, y }).z;
/** A friend he can see and put his finger on. */
const friendOnScreen = (s) => s.home.lives.friends.find((f) => { if (!seen(f.up)) return false; const [x, y] = spotOf(s, f.up, 0, 0.6, 0); return x > 0 && x < s.wide && y > 0 && y < s.high && zoneAt(s, x, y)?.o === f.up; });

// ---------- the small rules that stay true ----------
test("C6: every third new star brings one of twenty things; old stars bring at most five", () => {
  assert.deepEqual([0, 2, 3, 6, 59, 60, 600].map((n) => grown(n)), [0, 0, 1, 2, 19, 20, 20]);
  assert.deepEqual([grown(12, 12), grown(15, 12), grown(100, 100), grown(5, 5)], [2, 3, 5, 0]);
  assert.deepEqual([lamps(0), lamps(1), lamps(5), lamps(3), lamps(14, 12), lamps(3, 12)], [0, 1, 2, 0, 2, 0]);
});
test("C4: a number is said whole, hundred by hundred", () => {
  assert.deepEqual([0, 1, 10, 19, 20, 45, 99, 100, 145, 200, 312].map((n) => numbers(n).join(" ")), ["zero", "one", "ten", "nineteen", "twenty", "fortyfive", "ninetynine", "one hundred", "one hundred fortyfive", "two hundred", "three hundred twelve"]);
});
test("a fast first turn has a named, touchable toy on every pad even before the worker finishes", async () => {
  const s = await open({ wide: 390, high: 844, only: AROUND, settle: false, calm: true });
  try {
    const { places, round } = s.home;
    // Cross all 24 places in one turn of the event loop, with no worker replies in between.
    for (const p of places) {
      round.yaw.set(-p.i * round.step_);
      s.stage.place.step(1 / 60, s.stage.time);
      assert.ok(p.sign?.group.visible && p.live, p.id);
      assert.ok(p.first ? seen(p.first) && p.first.userData.zone.p === p : p.rig && seen(p.up), p.id);
      assert.equal(p.sign.text, p.name);
      assert.ok(voiced(p.name), p.name);
    }
    const waiting = places.find((p) => p.first && p.id === "house");
    assert.ok(waiting, "the house is still being made");
    round.yaw.set(-waiting.i * round.step_);
    s.stage.place.step(1 / 60, s.stage.time);
    await touchPlace(s, waiting);
    assert.ok(await opened(s));
    assert.equal(s.all("open")[0].what, "house");
  } finally { s.close(); }
});

test("C9: winter from the first of December to the sixth of January", () => {
  const at = (m, d) => winterOn(new Date(2026, m - 1, d));
  assert.deepEqual([at(11, 30), at(12, 1), at(12, 31), at(1, 6), at(1, 7), at(7, 1)], [false, true, true, true, false, false]);
});

// ---------- turning ----------
test("A1 B1 B2: his finger turns the world one to one and tilts it, it glides on and comes to rest with a place in the middle", async () => {
  const s = await open({ wide: 820, high: 1180, only: ["workshop", "train", "marbles"] });
  try {
    await s.run(1.5);
    const h = s.home, mark = h.world.turning.worldToLocal(V(0, land(RING) + 0.5, RING)), before = spotOf(s, h.world.turning, ...mark.toArray()), finger = await s.press(500, 900), yaw = h.round.yaw.x;
    for (let i = 1; i <= 30; i++) await finger.move(500 - i * 4, 900);
    for (let i = 0; i < 20; i++) await finger.move(380, 900);
    const after = spotOf(s, h.world.turning, ...mark.toArray()), went = before[0] - after[0], per = 120 / Math.abs(h.round.yaw.x - yaw);
    assert.ok(went > 95 && went < 130, `the finger went 120 points, the world under it ${went.toFixed(0)}`);
    await finger.up(); await s.run(3);
    // A push: it goes on by itself, the same way, and stops with one in the middle.
    await s.drag([600, 900], [430, 900], 0.15);
    const let_go = h.round.yaw.x; await s.run(0.3);
    assert.ok(h.round.yaw.x < let_go - 0.15, "it did not glide on");
    assert.ok(await s.until(() => h.round.still, 8), "it never came to rest");
    assert.ok(Math.abs(h.round.off(h.round.i)) < 0.01, "it rests between two places");
    // One place further, slowly: it stands in the middle and its name is asked for.
    h.round.to(0, 3); await s.until(() => h.round.stood, 5); const t = s.stage.time;
    await s.drag([600, 900], [600 - per * STEP - 10, 900], 0.6, { hold: 0.3 }); await s.run(2);
    assert.equal(middle(s).id, "races"); assert.ok(said(s, t).includes("Races"), "no name: " + said(s, t));
    // Up and down: it follows a little, and settles back.
    const level = h.round.tilt.x, top = spotOf(s, h.stars.up, 0, 4, 0)[1], f = await s.press(400, 500);
    for (let i = 1; i <= 30; i++) await f.move(400, 500 + i * 8);
    assert.ok(h.round.tilt.x > 0.2 && h.round.tilt.x < 0.75, "tilt " + h.round.tilt.x); assert.ok(Math.abs(spotOf(s, h.stars.up, 0, 4, 0)[1] - top) > 20, "the picture did not tilt");
    await f.up(); await s.run(9); assert.ok(Math.abs(h.round.tilt.x - level) < 0.02, "the tilt stayed at " + h.round.tilt.x);
  } finally { s.close(); }
});

for (const [wide, high] of [[390, 664], [844, 340]]) test(`a thumb that rests on the glass stops nothing: the world turns under the other finger as far as without it, voice and hand still come, and a touch opens a place (${wide} × ${high})`, async () => {
  const s = await open({ wide, high });
  try {
    const { round } = s.home, y = high * 0.62, turn = async () => { await s.until(() => round.still, 8); await s.run(0.5); const x = round.yaw.x, f = await s.press(wide * 0.7, y); for (let i = 1; i <= 20; i++) await f.move(wide * 0.7 - i * 5, y); await s.run(0.3); const far = round.yaw.x - x; await f.up(); return far; };
    await s.run(3); const alone = await turn(), thumb = await s.press(16, high - 26, 9); await s.run(2); const beside = await turn(); assert.ok(Math.abs(alone) > 0.05, "nothing turns: " + alone); assert.ok(Math.abs(beside - alone) < Math.abs(alone) * 0.15, `${beside} beside a thumb, ${alone} without it`);
    const t = s.stage.time; assert.ok(await s.until(() => s.app.guide.finger?.down, 40), "nobody shows him anything while a thumb rests"); assert.ok(said(s, t).length, "nobody says anything"); await s.until(() => round.still && !s.app.guide.finger, 10);
    await thumb.move(18, high - 24); const since = s.stage.time; await touchPlace(s, middle(s)); assert.ok(await opened(s, since), "the touch opens nothing"); await thumb.up();
  } finally { s.close(); }
});

test("B4: a touch stops the rolling world and opens nothing; a finger that slips a little is still a tap", async () => {
  const s = await open({ wide: 820, high: 1180, only: ["workshop", "train", "marbles"] });
  try {
    await s.run(1.5); const h = s.home;
    await s.drag([650, 900], [300, 900], 0.12); await s.run(0.1); assert.ok(Math.abs(h.round.yaw.v) > 1, "not rolling: " + h.round.yaw.v);
    const f = await s.press(410, 800), at = h.round.yaw.x; await s.run(0.5);
    assert.ok(Math.abs(h.round.yaw.x - at) < 0.02, "it rolled on under his finger"); await f.up(); await s.run(3);
    assert.equal(s.all("open").length, 0, "stopping it opened something");
    await turnTo(s, "workshop");
    const [x, y] = spotOf(s, place(s, "workshop").up, 0, 1.8, 0), g = await s.press(x, y); await g.move(x + 8, y + 3); await g.up();
    assert.ok(await opened(s), "a slip of 8 points was not a tap"); assert.equal(s.all("open")[0].what, "workshop");
  } finally { s.close(); }
});

test("B3: left alone it rocks, and at last it rolls to what suits him", async () => {
  const s = await open({ wide: 820, high: 1180, only: ["workshop", "bridge"] });
  try {
    await s.run(1); await turnTo(s, "bridge"); const h = s.home;
    let rocked = 0; for (let i = 0; i < 45; i++) { await s.run(0.1); rocked = Math.max(rocked, Math.abs(h.round.rock)); }
    assert.ok(rocked > 0.01, "it never rocks"); assert.equal(h.wish.id, "workshop"); assert.ok(await s.until(() => middle(s)?.id === "workshop", 14), "it never rolls to what suits him");
  } finally { s.close(); }
});
test("B3: left alone for five seconds it rolls on to what suits him, and there voice and hand call him, more and more seldom", async () => {
  const s = await open({ wide: 820, high: 1180, only: ["workshop", "bridge"] });
  try { await s.run(1); await turnTo(s, "bridge"); await s.run(12); assert.equal(middle(s)?.id, "workshop"); await s.run(8); const t = s.stage.time; await s.run(20); const n = said(s, t).filter((x) => x === "Robots" || x === "Come and play with Gus!").length; assert.ok(n >= 1 && n <= 3 && said(s, t).length === n, said(s, t).join()); } finally { s.close(); }
});
for (const [wide, high] of [[390, 664], [320, 568], [844, 340]]) test(`a child alone, who only does what voice and hand tell him, gets from the world into a game (${wide} × ${high})`, async () => {
  const s = await open({ wide, high, only: ["workshop"] });
  try {
    let f = null; assert.ok(await s.until(() => (f = s.app.guide.finger)?.down && !f.pulls, 30), "nobody shows him anything");
    assert.ok(said(s).some((x) => voiced(x)), "nobody says anything: " + said(s)); assert.ok(f.x > 0 && f.y > 0 && f.x < wide && f.y < high, "the hand points beside the screen");
    const t = s.stage.time, wish = s.home.wish; assert.equal(placeAt(s, f.x, f.y)?.id, wish.id, `the hand's finger is not on ${wish.id}`); await s.tap(f.x, f.y); assert.ok(await opened(s, t), "the hand leads nowhere"); assert.equal(s.all("open", t)[0]?.what, wish.id);
  } finally { s.close(); }
});
test("the hand shows once how the world is turned, the world turns with it, and it comes again only when he sits before it and has not turned it, once in a visit", async () => {
  const s = await open({ only: ["workshop"] }); let store;
  try {
    assert.ok(await s.until(() => s.app.guide.finger?.pulls, 20), "the hand never shows how to turn it");
    const was = s.home.world.turning.rotation.y; let far = 0; for (let i = 0; i < 40; i++) { await s.run(0.1); far = Math.max(far, Math.abs(s.home.world.turning.rotation.y - was)); } assert.ok(far > 0.05, "the world does not go along: " + far.toFixed(3));
    await s.run(10); let again = 0; for (let i = 0; i < 200; i++) { await s.run(0.2); if (s.app.guide.finger?.pulls) again++; } assert.equal(again, 0, "shown again"); store = Object.fromEntries(s.kept);
  } finally { s.close(); }
  const b = await open({ only: ["workshop"], keep: store });
  const pulls = async (x, seconds) => { let n = 0, was = false; for (let i = 0; i < seconds * 5; i++) { await x.run(0.2); const now = !!x.app.guide.finger?.pulls; if (now && !was) n++; was = now; } return n; };
  try { assert.equal(await pulls(b, 12), 0, "shown again at once the next time"); assert.equal(await pulls(b, 60), 1, "he sits before it, and it is not shown once more"); } finally { b.close(); }
  const c = await open({ only: ["workshop"], keep: store });
  try { await c.run(4); await c.drag([c.wide * 0.8, c.high * 0.93], [c.wide * 0.3, c.high * 0.93], 0.4); assert.equal(await pulls(c, 45), 0, "he has turned it himself, and it is shown all the same"); } finally { c.close(); }
});
for (const [wide, high] of [[390, 664], [844, 340]]) test(`a pull that begins on a robot turns this robot and not the world, and he comes to stand as he stood (${wide} × ${high})`, async () => {
  const s = await open({ wide, high, only: ["workshop"] });
  try {
    await s.home.all; await s.run(8); let tried = 0;
    for (const [name, up] of [["gus", s.home.gus.robot.group.parent], ...s.home.robots.all.map((r) => [r.id, r.up])]) {
      s.stage.scene.updateMatrixWorld(true); let at = null; for (let y = 60; y < high - 10 && !at; y += 6) for (let x = 10; x < wide - 10 && !at; x += 6) if (zoneAt(s, x, y)?.o === up) at = [x, y]; if (!at) continue; tried++;
      const world = s.home.round.yaw.x, stood = up.quaternion.clone(), f = await s.press(...at); let far = 0; for (let i = 1; i <= 10; i++) { await f.move(at[0] + i * 7 * (at[0] > wide / 2 ? -1 : 1), at[1] + i); far = Math.max(far, up.quaternion.angleTo(stood)); } await f.up();
      assert.ok(far > 0.4, `${name} does not follow the finger: ${far.toFixed(2)}`); assert.ok(abs(s.home.round.yaw.x - world) < 1e-6, `the world turns when ${name} is pulled`); assert.equal(s.all("open").length, 0, `a pull on ${name} opens his hall`);
      await s.run(6); assert.ok(up.quaternion.angleTo(stood) < 0.02, `${name} stays turned away`);
    }
    assert.ok(tried > 0, "no robot is in sight");
  } finally { s.close(); }
});
test("the sun is as large for his finger as it is drawn, with 10 points around it", async () => {
  for (const [wide, high] of [[390, 664], [844, 340], [820, 1180]]) {
    const s = await open({ wide, high, only: ["workshop"] });
    try {
      await s.run(5); const { sky } = s.home, [x, y] = spotOf(s, sky.sun), edge = spotOf(s, sky.sun, sky.day.night ? 1.15 : 1.8, 0, 0), r = Math.hypot(edge[0] - x, edge[1] - y); assert.ok(abs(sky.reach - r) < r * 0.12 + 1, `it counts ${sky.reach.toFixed(0)} points, drawn are ${r.toFixed(0)}`);
      const yaw = s.home.round.yaw.x, far = r + 22, a = [x - far * 0.8, y + far * 0.6], f = await s.press(...a); for (let i = 1; i <= 6; i++) await f.move(a[0] - i * 8, a[1]); assert.ok(abs(s.home.round.yaw.x - yaw) > 0.01, `a pull beside the sun takes the sun (${wide} × ${high})`); await f.up();
    } finally { s.close(); }
  }
});
for (const [wide, high] of [[390, 664], [844, 340], [820, 1180], [1180, 820]]) test(`it opens with Robots and Races whole on the screen, side by side (${wide} × ${high})`, async () => {
  const s = await open({ wide, high, only: ["workshop"] });
  try {
    await s.run(14); assert.equal(s.home.round.i, FIRST); const cut = [], mid = [];
    for (const id of ["workshop", "races"]) {
      const p = place(s, id), xs = [], ys = []; s.stage.scene.updateMatrixWorld(true);
      p.toy.traverseVisible((o) => { if (!o.isMesh || o.userData.deaf) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const [x, y] = s.spot(V(0, 0, 0).fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld)); xs.push(x); ys.push(y); } });
      const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], name = signBox(s, p); assert.ok(xs.length, id + " is not drawn");
      if (!whole(s, box)) cut.push(`${id} toy ${box.map(Math.round)}`); if (!whole(s, name)) cut.push(`${id} name ${name.map(Math.round)}`); mid.push((name[0] + name[2]) / 2);
    }
    assert.deepEqual(cut, []); assert.ok(mid[0] < mid[1], "Robots is not left of Races");
  } finally { s.close(); }
});
// ---------- places, names, one touch ----------
test("C1 B7 B10 B19 B21: one touch on any of the 24 places, or on its name, turns it to him, it does its thing, and its game opens in about a second", async () => {
  for (const id of AROUND.filter((id) => id !== "rocket")) {
    const s = await open({ wide: 820, high: 1180, only: [id], from: id, settle: false });
    try {
      await turnTo(s, id); const p = place(s, id), still = shape(p.rig.group), t = s.stage.time;
      await touchPlace(s, p); await s.run(0.3);
      assert.ok(moved(shape(p.rig.group), still) > 0.005, id + " does nothing when touched");
      assert.ok(said(s, t).includes(p.name), id + " does not say its name: " + said(s, t));
      assert.ok(await opened(s, t), id + " never opens"); assert.ok(shutIn(s, t) <= 0.7, `${id} takes ${shutIn(s, t).toFixed(2)} s`);
      if (PAGES[id]) { const e = s.all("page", t)[0]; assert.equal(e.what, pageOfId(id)); assert.ok(e.t - t <= 1.8, `${id}: the page comes after ${(e.t - t).toFixed(2)} s`); assert.ok(FETCHED.has(e.what), id + " was not fetched ahead"); }
      else { const e = s.all("open", t)[0]; assert.equal(e.what, id); assert.equal(e.how.from, "home"); if (id === "drive") assert.ok(["beach", "ice", "jungle", "moon"].includes(e.how.place), "drives nowhere"); }
    } finally { s.close(); gc(); }
  }
  const r = await open({ wide: 820, high: 1180, only: [], from: "rocket" });
  try { await turnTo(r, "rocket"); const t = r.stage.time; await touchPlace(r, place(r, "rocket")); assert.ok(await r.until(() => r.home?.moons, 6), "the rocket does not fly"); assert.ok(r.stage.time - t <= 2.5); } finally { r.close(); }
  // From the side: the name of a neighbour.
  const s = await open({ wide: 1180, high: 820, only: ["workshop"] });
  try {
    await s.run(1.5); await turnTo(s, "workshop"); const p = place(s, "races"), t = s.stage.time;
    await tapOn(s, p.sign.board, 0, p.sign.middle, 0.1); await s.run(0.45); assert.equal(middle(s).id, "races", "it does not turn to him");
    assert.ok(await opened(s, t), "the name opens nothing"); assert.equal(s.all("page", t)[0].what, pageOfId("races"));
  } finally { s.close(); }
});
test("B7: from his touch on the place before him, or on a name beside it, to the closed gate it is about half a second", async () => {
  const s = await open({ wide: 820, high: 1180, only: ["workshop"] });
  try { await s.run(2.5); await turnTo(s, "workshop"); const t = s.stage.time; await touchPlace(s, place(s, "workshop")); await opened(s); assert.ok(shutIn(s, t) <= 0.6, shutIn(s, t).toFixed(2) + " s"); } finally { s.close(); }
  const b = await open({ wide: 1180, high: 820, only: ["workshop"] });
  try { await b.run(2.5); await turnTo(b, "workshop"); const t = b.stage.time, p = place(b, "races"); await tapOn(b, p.sign.board, 0, p.sign.middle, 0.1); await opened(b); assert.ok(shutIn(b, t) <= 0.75, "from the side " + shutIn(b, t).toFixed(2) + " s"); } finally { b.close(); }
});
test("C1 B7: he opens exactly what he touches: the drawn thing under his finger, never a neighbour; well beside every thing, nothing", async () => {
  const s = await open({ wide: 1180, high: 820, only: ["workshop", "train", "bridge"] });
  try {
    await s.run(14); await turnTo(s, "workshop"); const h = s.home, wrong = [], tried = [];
    for (const p of h.places.filter((p) => seen(p.up))) {
      const all = shapeOf(s, p, 16); if (all.length < 12) continue; tried.push(p.id);
      for (let k = 0; k < 12; k++) { const [x, y] = all[Math.floor((k * all.length) / 12)], z = means(s, x, y); if (z?.p !== p) wrong.push([p.id, Math.round(x), Math.round(y), z?.p?.id]); }
    }
    assert.ok(tried.length >= 5, "only " + tried); assert.deepEqual(wrong, []);
    const beside = []; let bare = 0;
    for (let y = 20; y < 820; y += 73) for (let x = 20; x < 1180; x += 97) {
      const near = [[0, 0]]; for (const r of [7, 14]) for (let a = 0; a < 8; a++) near.push([r * Math.cos((a * Math.PI) / 4), r * Math.sin((a * Math.PI) / 4)]);
      if (near.some(([dx, dy]) => touched(s, x + dx, y + dy)) || Math.hypot(x - spotOf(s, h.sky.sun)[0], y - spotOf(s, h.sky.sun)[1]) < h.sky.reach + 12) continue; bare++;
      if (means(s, x, y)) beside.push([x, y]);
    }
    assert.ok(bare > 8, "only " + bare); assert.deepEqual(beside, []);
    const p = place(s, "workshop"), [x, y] = shapeOf(s, p, 8, 204, 1)[0], f = await s.press(x, y); assert.ok(p.press.to < 1, "nothing gave"); await f.up(); await s.run(3); assert.equal(s.all("open")[0]?.what, "workshop");
  } finally { s.close(); }
});
test("no drag, however long or slow, ever opens a place", async () => {
  const s = await open({ wide: 820, high: 1180, only: ["workshop"] });
  try {
    await s.run(14); const h = s.home;
    for (const [dx, dy, secs, hold] of [[30, 0, 0.2, 0], [-30, 8, 1.5, 0], [200, 0, 0.1, 0], [-600, 0, 0.3, 0], [700, 100, 4, 1], [0, 200, 0.5, 0], [0, -300, 2, 2], [40, 40, 6, 3]]) {
      await turnTo(s, "workshop"); const [x, y] = shapeOf(s, place(s, "workshop"), 8, 204, 1)[0]; await s.drag([x, y], [x + dx, y + dy], secs, { hold }); await s.run(2.5);
      assert.equal(s.all("open").length + s.all("page").length, 0, `a drag of ${dx},${dy} in ${secs} s opened something`); assert.equal(s.app.id, "home");
    }
    assert.ok(h.round);
  } finally { s.close(); }
});
test("back from a page the right place is in the middle", async () => {
  for (const id of ["races", "math", "earth", "stories"]) {
    const s = await open({ only: [], keep: had(id), referrer: `https://aury.test/${PAGES[id]}`, settle: false });
    try { await s.run(2); assert.equal(middle(s).id, id, "after the page of " + id); assert.equal(s.home.wish.id, id); } finally { s.close(); }
  }
});
test("related skills stay together, opening a game alone never advances the lesson", async () => {
  assert.deepEqual(ROUND.slice(0, 4), ["workshop", "marbles", "coaster", "races"]); assert.equal(after(""), "workshop"); assert.equal(after("races"), "bridge"); assert.equal(after(ROUND.at(-1)), "workshop"); assert.equal(after("body"), "workshop"); for (const id of ROUND) assert.ok(AROUND.includes(id), id);
  const s = await open({ only: ["workshop"], keep: had("read"), settle: false });
  try { assert.equal(s.home.wish.id, "read"); } finally { s.close(); }
});
test("a completed workshop star leads to first sounds on returning Home", async () => {
  const s = await open({ only: ["workshop", "marbles"], from: "workshop", keep: { ...kept({stars: 1, hung: 1}), ...had("workshop"), "aury-start": "0" } });
  try {
    await s.run(3);
    assert.equal(s.home.wish.id, "marbles");
    assert.equal(middle(s).id, "marbles");
  } finally { s.close(); }
});
test("from every place one house leads home in one touch; at home, and only there, the grown-ups' button stands, top right, and must be held", async () => {
  globalThis.dispatchEvent ||= () => {}; globalThis.document ||= { documentElement: { dataset: {} } }; globalThis.requestAnimationFrame ||= (f) => setTimeout(f, 0); const { App } = await import("../next/app.js"), buttons = [], pages = [], at = (id) => async () => ({ default: { open: async () => ({ id }) } });
  const app = new App({ stage: { canvas: { addEventListener() {} }, steps: new Set(), film: { stop() {} }, iris: { open() {} } }, touch: { clear() {} }, sound: { quiet() {} }, keep: { data: { stars: 0 } }, ui: { clear() { buttons.length = 0; }, button: (b) => (buttons.push(b), b) }, games: { home: at("home"), train: at("train"), space: at("space") } });
  for (const id of ["train", "space"]) { await app.go(id); const b = buttons.find((x) => x.label === "Home"); assert.equal(b.place, "left top"); await b.on(); assert.equal(app.id, "home", id); }
  const b = buttons.find((x) => /grown-ups/i.test(x.label)); assert.equal(b.place, "right top"); assert.ok(b.hold >= 600, "a child's tap would open it"); assert.ok(!buttons.some((x) => x.label === "Home"));
  globalThis.location = { href: "https://aury.test/#train", assign: (u) => pages.push(new URL(u).pathname) }; b.on(); assert.deepEqual(pages, ["/grownups"]);
});
test("B8 A2: a friend hops and says its word, a tree moves, when touched", async () => {
  const s = await open({ wide: 1180, high: 820, only: ["workshop"] });
  try {
    await s.run(1.5); const h = s.home, friend = friendOnScreen(s); assert.ok(friend, "no friend he can see and touch");
    const t = s.stage.time; await tapOn(s, friend.up, 0, 0.6, 0);
    let top = 0; for (let i = 0; i < 40; i++) { await s.run(1 / 60); top = Math.max(top, friend.group.position.y); }
    assert.ok(top > 0.15, "it did not hop"); assert.ok(said(s, t).includes(friend.word) && voiced(friend.word), "no word: " + said(s, t)); assert.ok(heard(s, t).includes("boing"));
    // A tree: find one on the screen and see its leaves move.
    let at = null; for (let y = 100; y < 700 && !at; y += 20) for (let x = 40; x < 1140 && !at; x += 20) if (s.app.answer.under(x, y)?.object === h.world.trees) at = [x, y];
    assert.ok(at, "no tree on the screen"); const leaves = h.world.trees.geometry.attributes.position.array, was = leaves.slice(), t2 = s.stage.time;
    await s.tap(...at); await s.run(0.25); assert.ok(moved(leaves, was) > 0.02, "the tree did not move"); assert.ok(heard(s, t2).length, "the tree is silent"); assert.ok(said(s, t2).some((w) => /tree/i.test(w)), "the tree is not named: " + said(s, t2));
  } finally { s.close(); }
});
test("B8: a toy or a friend spins when touched", async () => {
  const s = await open({ wide: 1180, high: 820, only: ["workshop"] });
  try {
    await s.run(1.5); const f = friendOnScreen(s); await tapOn(s, f.up, 0, 0.6, 0);
    let turn = 0; for (let i = 0; i < 60; i++) { await s.run(1 / 60); turn = Math.max(turn, Math.abs(f.group.rotation.y)); }
    assert.ok(turn > 1, "it turned " + turn.toFixed(2));
  } finally { s.close(); }
});

// ---------- all twenty-four ----------
// Every game he ever had, and the page or game it must lead to from the world.
const EVERY = { races: "run", garage: "garage", math: "numbers", read: "read", spell: "spell", letters: "words", blocks: "math", stories: "story-robot", earth: "earth" };
test("A2 A5 A9 A11 B5 B6 B23: all 24 places stand round the hill, each with its machine, its name and its voice, and every game he ever had is among them", async (t) => {
  const s = await open({ wide: 390, high: 844, only: AROUND.filter((id) => GAMES[id]) });
  try {
    await s.run(1.5); const h = s.home;
    assert.equal(AROUND.length, 24); assert.deepEqual(h.places.map((p) => p.id), AROUND);
    for (const p of h.places) { assert.ok(p.name && p.sign.text === p.name, p.id + " has no name sign"); assert.ok(p.rig.group.children.length, p.id + " has no machine"); }
    assert.equal(new Set(h.places.map((p) => p.name)).size, 24);
    assert.deepEqual(s.ui.list.map((w) => w.label), [...h.places.map((p) => p.name), "Gus", ...h.robots.all.map((r) => r.name)]); assert.deepEqual(h.robots.all.map((r) => r.name).sort(), ["Dig", "Rex", "Zap"]);
    assert.deepEqual([...h.places.map((p) => p.name), "Gus", "Rex", "Dig", "Zap"].filter((n) => !voiced(n)), [], "names without a recording");
    assert.deepEqual(PAGES, EVERY); for (const page of Object.values(PAGES)) assert.match(readFileSync(path.join(root, page + ".html"), "utf8"), /class="way-home"/, "no way home from " + page);
    for (const id of ["workshop", "train", "theatre", "ship", "house", "plane", "way", "bridge", "coaster", "drive", "marbles", "rocket", "planets", "body", "lab"]) assert.ok(AROUND.includes(id) && !PAGES[id], id + " is not reachable");
    for (const id of Object.keys(GAMES)) assert.ok(AROUND.includes(id) || MOONS.some((m) => m.game && m.to === id), id + " has no place"); // On his world, or above the clouds.
    await t.test("A2: everything else he touches that has a name is heard", () => {
      assert.deepEqual(["Grass", "Sand", "Water", "Snow", "Tree", "Apple tree", "Cloud", "Bush", "Flower", "Fence", "Road", "Crane", "Sun", "Moon"].filter((n) => !voiced(n)), []);
    });
    await t.test("A2 C6: every thing out of a present is said aloud", async () => {
      const { default: gifts } = await import("../next/models/gifts.js"); assert.equal(gifts.length, 20); assert.deepEqual(gifts.map((g) => g.name).filter((n) => !voiced(n)), []);
    });
    await t.test("B5 B23: the middle place and its name are whole on every size, and nothing stands before the name", async () => {
      const bad = [];
      for (const [w, high] of SIZES) {
        await s.resize(w, high);
        for (const id of ["workshop", "coaster", "marbles", "theatre"]) {
          await turnTo(s, id); const p = place(s, id), box = signBox(s, p), at = `${id} at ${w}×${high}`;
          if (!whole(s, box)) bad.push(`${at}: the name is cut off ${box.map(Math.round)}`);
          let own = 0, all = 0; for (const u of [0.15, 0.35, 0.5, 0.65, 0.85]) for (const v of [0.3, 0.55]) { const hit = s.app.answer.under(box[0] + (box[2] - box[0]) * u, box[1] + (box[3] - box[1]) * v); all++; if (hit && inside(hit.object, p.sign.group)) own++; }
          if (own < all * 0.8) bad.push(`${at}: ${all - own} of ${all} points of the name are behind something`);
        }
      }
      assert.deepEqual(bad, []);
    });
    await t.test("B23: Gus never stands before a name, and no button lies on one", async () => {
      const bad = new Set();
      for (const [w, high] of SIZES) {
        await s.resize(w, high); await turnTo(s, "workshop");
        // As app.css puts them: his stars top left, grown-ups top right, the ear bottom right.
        const gus = h.gus.robot.group.parent, buttons = [[18, 16, 66, 64], [w - 68, 16, w - 20, 64], [w - 84, high - 94, w - 20, high - 30]];
        for (const p of h.places.filter((p) => seen(p.sign.group))) {
          const box = signBox(s, p); if (!onScreen(s, box)) continue;
          for (const u of [0.1, 0.3, 0.5, 0.7, 0.9]) for (const v of [0.3, 0.7]) { const x = box[0] + (box[2] - box[0]) * u, y = box[1] + (box[3] - box[1]) * v; if (x < 0 || x > w || y < 0 || y > high) continue; const hit = s.app.answer.under(x, y); if (hit && inside(hit.object, gus)) bad.add(`Gus before ${p.name} at ${w}×${high}`); }
          if (abs(s.home.round.off(p.i)) < 0.6) for (const [a, b, c, d] of buttons) if (!(box[2] <= a || box[0] >= c || box[3] <= b || box[1] >= d)) bad.add(`a button on ${p.name} at ${w}×${high}`);
        }
      }
      assert.deepEqual([...bad], []);
    });
    await t.test("A5: one clear middle: its name is the biggest", async () => {
      const bad = [];
      for (const [w, high] of SIZES) {
        await s.resize(w, high); await turnTo(s, "workshop"); const p = place(s, "workshop");
        const inView = h.places.filter((q) => seen(q.sign.group) && onScreen(s, signBox(s, q))), size = (q) => { const [a, , c] = signBox(s, q); return (c - a) / q.sign.wide; };
        for (const q of inView) if (q !== p && !(size(q) < size(p) * 0.97)) bad.push(`${q.name} is as big as the middle one at ${w}×${high}`);
      }
      assert.deepEqual(bad, []);
    });
    await t.test("A11: at most eleven names are in view at once", async () => {
      const many = [];
      for (const [w, high] of SIZES) { await s.resize(w, high); await turnTo(s, "workshop"); const n = h.places.filter((q) => seen(q.sign.group) && onScreen(s, signBox(s, q))).length; console.log("names in view", n, `${w}x${high}`); if (n > 11) many.push(`${n} at ${w}×${high}`); }
      assert.deepEqual(many, []);
    });
    await t.test("B6: a name never leaves the screen: the middle one and the two nearest beside it are whole on every size", async () => {
      const cut = [];
      for (const [w, high] of SIZES) { await s.resize(w, high); await turnTo(s, "workshop"); for (const id of ["math", "workshop", "garage"]) if (!whole(s, signBox(s, place(s, id)))) cut.push(`${id} ${w}×${high} ${signBox(s, place(s, id)).map(Math.round)}`); }
      assert.deepEqual(cut, []);
    });
    await t.test("B19: what the hand points to is at least 72 points big on every size", async () => {
      const small = [];
      for (const [w, high] of SIZES) { await s.resize(w, high); for (const id of ["workshop", "races"]) { await turnTo(s, id); /* It points to what stands in the middle. */ const a = shapeOf(s, place(s, id), 18), dx = Math.max(...a.map((q) => q[0])) - Math.min(...a.map((q) => q[0])), dy = Math.max(...a.map((q) => q[1])) - Math.min(...a.map((q) => q[1])); if (!(dx >= 72 && dy >= 72)) small.push(`${id} ${w}×${high}: ${dx.toFixed(0)}×${dy.toFixed(0)}`); } }
      assert.deepEqual(small, []);
    });
    await t.test("A9: the landing draws at most 140 things, 70 of them with a shadow, 600,000 triangles (STANDARD.md 4.6)", async () => {
      await s.resize(1180, 820); await turnTo(s, "workshop"); const n = s.draws(); assert.ok(n.draws <= 140 && n.shadows <= 70 && n.triangles <= 600000, `${n.draws} drawn, ${n.shadows} with a shadow, ${Math.round(n.triangles / 1000)}k triangles: ${n.most}`);
    });
  } finally { s.close(); }
});

// ---------- alive, and it answers ----------
test("A3 A6: things move by themselves, and wherever he touches something answers", async () => {
  const s = await open({ wide: 390, high: 844, only: ["workshop"] });
  try {
    await s.run(1.5); const h = s.home, p = place(s, "workshop"), gus = h.gus.robot.group.parent;
    const look = () => [shape(p.rig.group), shape(h.gus.robot.group), h.lives.clouds.map((c) => c.o.position.x), shape(h.tree.hang)], was = look(); await s.run(1.2); const now = look();
    was.forEach((a, i) => assert.ok(moved(a, now[i]) > 0.001, ["the place", "Gus", "the clouds", "the tree"][i] + " stands dead still"));
    const silent = []; let tried = 0;
    for (const y of [40, 130, 220, 320, 420, 520, 620, 720, 810]) for (const x of [30, 120, 200, 290, 360]) {
      // What leads to a game is proved above; here everything else.
      const f = await s.press(x, y); await f.cancel();
      // The world moves between the cancelled press and the real tap. Classify the actual tap.
      const z = means(s, x, y);
      if (z && (z.p || [gus, ...h.robots.all.map((r) => r.up)].includes(z.o))) continue;
      const t = s.stage.time; await s.tap(x, y); await s.run(0.35); tried++;
      if (!heard(s, t).length && !said(s, t).length) silent.push([x, y]);
    }
    assert.ok(tried > 20, "only " + tried); assert.deepEqual(silent, [], "no answer there");
    assert.equal(s.all("open").length + s.all("page").length, 0);
    assert.deepEqual(s.all("play").filter((e) => e.missing).map((e) => e.what), [], "a sound without its file");
  } finally { s.close(); }
});

test("B10 C10: clouds drift, the sun laughs, birds answer, and a touch on the water makes a fish jump", async () => {
  for (const [w, high] of [[844, 390], [390, 844]]) {
    const s = await open({ wide: w, high, only: ["workshop"] });
    try {
      await s.run(1.5); const h = s.home;
      const xs = h.lives.clouds.map((c) => c.o.position.x); await s.run(2); h.lives.clouds.forEach((c, i) => assert.ok(Math.abs(c.o.position.x - xs[i]) > 0.2, "a cloud stands still"));
      // A cloud may stand before the sun for a moment: then he gets the cloud, and tries again.
      let laughed = false; for (let i = 0; i < 5 && !laughed; i++) { const t = s.stage.time; await s.tap(...spotOf(s, h.sky.sun).slice(0, 2)); await s.run(0.2); laughed = heard(s, t).includes("giggle"); if (!laughed) await s.run(3); }
      assert.ok(laughed, `the sun never laughs at ${w}×${high}`);
      const find = () => h.lives.birds.find((b) => { if (!seen(b.rig.group)) return false; const [x, y] = spotOf(s, b.rig.group, 0, 0.3, 0); return x > 0 && x < w && y > 0 && y < high && zoneAt(s, x, y)?.o === b.rig.group; });
      let bird = find(); for (let i = 0; i < 40 && !bird; i++) { await s.run(0.5); bird = find(); } // They fly: one comes by.
      assert.ok(bird, "no bird he can touch at " + w + "×" + high); const t2 = s.stage.time; await tapOn(s, bird.rig.group, 0, 0.3, 0); await s.run(0.6); assert.ok(heard(s, t2).length, "the bird is silent");
    } finally { s.close(); }
  }
  const s = await open({ wide: 844, high: 390, only: ["workshop"] });
  try {
    await s.run(1.5); const water = waterAt(s); assert.ok(water, "no water he can touch");
    const h = s.home, was = h.lives.fish.map((f) => shape(f.rig.group)), t = s.stage.time; await s.tap(...water); await s.run(0.4);
    assert.ok(heard(s, t).includes("splash"), "no splash: " + heard(s, t)); assert.ok(h.lives.fish.some((f, i) => moved(shape(f.rig.group), was[i]) > 0.3), "no fish jumps");
  } finally { s.close(); }
});
test("B10: a bird that flies out of sight is heard as long as it is seen", async () => {
  const s = await open({ wide: 820, high: 1180, only: ["workshop"] });
  try {
    await s.run(1.5); const { lives, world } = s.home, b = lives.birds[0], far = (i) => { const p = world.perches[i]; return Math.abs(Math.atan2(Math.sin(Math.atan2(p.x, p.z) + lives.yaw), Math.cos(Math.atan2(p.x, p.z) + lives.yaw))); };
    const list = world.perches.map((_, i) => i).filter((i) => !lives.birds.some((x) => x !== b && x.perch === i)).sort((i, j) => far(i) - far(j)); while (b.live.flying) await s.run(0.1);
    lives.sit(b, list[0]); await s.run(0.1); assert.ok(b.seen, "it does not sit in sight"); lives.free = () => list.at(-1); const t = s.stage.time; await tapOn(s, b.rig.group, 0, 0.3, 0); b.live.touch(); if (!b.live.flying) lives.away(b); await s.run(0.3); assert.ok(b.live.flying && !b.seen, "it does not fly out of sight"); const from = s.stage.time; b.live.touch(); await s.run(0.4);
    assert.ok(heard(s, from).length, `silent on its way (${heard(s, t)})`);
  } finally { s.close(); }
});
test("A3 C10: he pulls the sun down and night falls, with moon and stars; the moon pulled down brings the day back; a small pull lets it swing back", async () => {
  const s = await open({ only: ["workshop"] });
  try {
    await s.run(3); const { sky, round } = s.home, first = sky.day, at = () => spotOf(s, sky.sun).slice(0, 2), yaw = round.yaw.x, from = at(), far = (p) => [p[0] - 60, p[1] + s.high * 0.35];
    await s.drag(from, [from[0] - 40, from[1] + 50], 0.3); await s.run(2); assert.equal(sky.day, first, "a small pull changes the day"); assert.ok(Math.hypot(at()[0] - from[0], at()[1] - from[1]) < 8, "it does not swing back"); assert.ok(Math.abs(round.yaw.x - yaw) < 0.06, "the world turned with it");
    let t = s.stage.time; await s.drag(from, far(from), 0.5); await s.run(3.5); assert.notEqual(sky.day.night, first.night, "nothing changes"); assert.ok(said(s, t).includes(first.night ? "Sun" : "Moon"), "it is not named: " + said(s, t)); assert.ok(sky.sun.visible); assert.equal(sky.stars.count > 50, !first.night); assert.ok(Math.hypot(at()[0] - from[0], at()[1] - from[1]) < 8, "the other one does not come up where the first stood");
    t = s.stage.time; await s.drag(at(), far(at()), 0.5); await s.run(3.5); assert.equal(sky.day, first, "it does not become as before"); assert.ok(said(s, t).includes(first.night ? "Moon" : "Sun"));
  } finally { s.close(); }
});
test("B5 C10: the sea is in view on an upright iPad and phone", async () => {
  const none = [];
  for (const [w, high] of [[820, 1180], [390, 844]]) { const s = await open({ wide: w, high, only: ["workshop"] }); try { await s.run(1.5); if (!waterAt(s)) none.push(`${w}×${high}`); } finally { s.close(); } }
  assert.deepEqual(none, []);
});
// B5, the glowing rim of the sea, is light (engine/paint.js): it is proved by the pictures, see LIST.md.

// ---------- friends ----------
test("B9: the things of his last nine words stand on the world, animals until he has some, new ones when he comes back", async () => {
  const items = (words) => Object.fromEntries(words.map((w, i) => ["read:" + w, { n: 3, a: 3, days: 2, last: 100 + i }]));
  assert.deepEqual(friendsOf({ items: items(["van", "cup", "hat"]) }).slice(0, 4), ["hat", "cup", "van", "dog"]);
  for (const [store, first] of [[kept(), "dog"], [kept({ items: items(["van", "cup", "hat"]) }), "hat"]]) {
    const s = await open({ only: ["workshop"], keep: store });
    try { assert.ok(await s.until(() => s.home.lives.friends.length === 9, 20), "friends: " + s.home.lives.friends.length); assert.equal(s.home.lives.friends[0].word, first); } finally { s.close(); }
  }
});
test("B9: the friends bob where they stand", async () => {
  const s = await open({ only: ["workshop"] });
  try { await s.until(() => s.home.lives.friends.length === 9, 20); await s.run(1); const f = friendOnScreen(s), was = f.group.position.y; let far = 0; for (let i = 0; i < 200; i++) /* One whole bob takes three seconds. */ { await s.run(1 / 60); far = Math.max(far, Math.abs(f.group.position.y - was)); } assert.ok(far > 0.02, "it moved " + far); } finally { s.close(); }
});

// ---------- Gus ----------
test("C2: Gus greets him with a wave, a new child hears Hello, and he calls, and a touch on Gus leads to the workshop", async () => {
  const s = await open({ wide: 820, high: 1180, only: ["workshop", "train"] });
  try {
    const gus = s.home.gus, arm = gus.robot.group, still = shape(arm); await s.run(1.2);
    assert.ok(said(s).includes("Hello!"), "no hello: " + said(s)); assert.ok(moved(shape(arm), still) > 0.3, "he does not wave");
    await turnTo(s, "workshop"); await s.run(9); assert.ok(said(s).includes(GAMES.workshop.call) && voiced(GAMES.workshop.call), "nobody calls him: " + said(s));
    const t = s.stage.time, [x, y] = spotOf(s, gus.robot.group, 0, 2, 0); assert.ok(inside(s.app.answer.under(x, y).object, arm), "Gus is not where he looks to be");
    await s.tap(x, y); assert.ok(await opened(s), "Gus opens nothing"); assert.equal(s.all("open", t)[0].what, "workshop"); assert.ok(said(s, t).includes("Come and play with Gus!"));
  } finally { s.close(); }
});
const spyOn = (of, name) => { const calls = [], was = of[name]; of[name] = (...a) => (calls.push(a), was.apply(of, a)); return calls; };
test("C2: Gus looks at his finger", async () => {
  const s = await open({ wide: 820, high: 1180, only: ["workshop", "train"] });
  try { await s.run(2); const looks = spyOn(s.home.gus, "look"), f = await s.press(700, 700); await s.run(0.5); const n = looks.length; await f.cancel(); assert.ok(n, "he does not look"); } finally { s.close(); }
});
test("C2: Gus dances", async () => {
  const s = await open({ wide: 820, high: 1180, only: ["workshop", "train"] });
  try { await s.run(1); const acts = spyOn(s.home.gus.body, "act"); for (let i = 0; i < 6; i++) { await s.tap(...spotOf(s, s.home.stars.up, 0, 5, 1.4)); await s.run(8); } assert.ok(acts.some(([name]) => name === "dance"), "all he did: " + [...new Set(acts.map((a) => a[0]))]); } finally { s.close(); }
});
test("C1: a touch on Rex, Zap or Dig starts that robot, as today's landing does", async () => {
  const s = await open({ wide: 820, high: 1180, only: ["workshop"], keep: kept({ own: { gus: { stars: [], gifts: [], who: "gus" } } }) });
  try { await s.run(1); assert.deepEqual(["Rex", "Zap", "Dig"].filter((who) => !s.ui.list.some((w) => w.label.includes(who))), []); } finally { s.close(); }
  for (const who of ["rex", "zap", "dig"]) {
    const b = await open({ wide: 820, high: 1180, only: ["workshop"] });
    try {
      await b.run(1.5); const r = b.home.robots.all.find((x) => x.id === who); b.home.round.to(Math.round(r.a / (Math.PI / 12)) % 24, 2); await b.run(0.1); assert.ok(await b.until(() => b.home.round.stood, 6)); await b.run(0.5); /* It comes to rest with a place in the middle: the one he stands nearest to. */
      const t = b.stage.time; let at = null; const [u, v] = spotOf(b, r.up, 0, 1.6, 0); const near = []; for (let dy = -120; dy <= 120; dy += 10) for (let dx = -100; dx <= 100; dx += 10) near.push([dx, dy]); for (const [dx, dy] of near.sort((a, b) => Math.hypot(...a) - Math.hypot(...b))) if (!at && means(b, u + dx, v + dy)?.o === r.up) at = [u + dx, v + dy];
      assert.ok(at, "no finger finds " + who); await b.tap(...at); await b.run(0.3); assert.ok(said(b, t).includes(r.name), who + " does not say his name"); assert.ok(await opened(b, t), who + " opens nothing"); const e = b.all("open", t)[0]; assert.deepEqual([e.what, e.how.who], ["workshop", who]);
    } finally { b.close(); gc(); }
  }
});

// ---------- what suits him next ----------
test("C3 A5 B19: what suits him next comes to the middle by itself, in a ring of light, the hand's finger on it, and is called", async () => {
  const s = await open({ wide: 820, high: 1180, only: ["workshop", "bridge"], keep: had("workshop") });
  try {
    await s.run(1); const h = s.home; assert.equal(h.wish.id, "workshop"); await turnTo(s, "bridge");
    assert.ok(await s.until(() => middle(s)?.id === "workshop" && h.round.stood, 16), "it did not roll to it");
    let f = null; assert.ok(await s.until(() => (f = s.app.guide.finger)?.down, 12), "no hand"); assert.equal(placeAt(s, f.x, f.y)?.id, "workshop", "the finger is not on what it means");
    assert.ok(place(s, "workshop").up.children.some((o) => o.userData.deaf && o.isMesh && seen(o)), "no ring of light round it");
    const t = s.stage.time; await s.run(15); assert.ok(said(s, t).includes(GAMES.workshop.call), "not called: " + said(s, t));
  } finally { s.close(); }
});

// ---------- his stars ----------
test("C4 C5 A10: a new star flies from the game into the tree; ten small ones are counted into a big one, and the number is said and shown", async () => {
  const s = await open({ only: ["workshop", "train"], from: "train", keep: kept({ stars: 10, hung: 9 }) });
  let again;
  try {
    const h = s.home, stars = h.stars, path = [], small = () => h.tree.kinds[0].filter((x) => x.visible).length, big = () => h.tree.kinds[1].filter((x) => x.visible).length;
    const tens = () => said(s).filter((w) => w === "ten").length;
    assert.deepEqual([small(), big()], [9, 0]);
    let from = null;
    for (let i = 0; i < 60 * 20 && tens() < 2; i++) {
      await s.run(1 / 60);
      if (stars.flyer.visible) { from ||= { at: stars.flyer.position.clone(), game: place(s, "train").up.getWorldPosition(V(0, 0, 0)) }; path.push(stars.flyer.position.clone()); }
    }
    assert.ok(path.length > 30, "no star flew"); assert.ok(from.at.distanceTo(from.game) < 5, "it did not start at the game: " + from.at.distanceTo(from.game));
    const to = stars.where(h.tree.slot(10)); assert.ok(path.at(-1).distanceTo(to) < 1.2, "it did not land in the tree: " + path.at(-1).distanceTo(to));
    const words = said(s), count = "one two three four five six seven eight nine ten".split(" "); assert.ok(words.includes("Your stars live here!"), "stars are not explained");
    assert.deepEqual(words.filter((w) => count.includes(w)).slice(0, 10), count); assert.equal(tens(), 2, "the number is not said");
    await s.run(3); assert.deepEqual([small(), big(), s.keep.data.stars, s.keep.data.hung], [0, 1, 10, 10]);
    // A touch on the tree says the number again.
    await turnTo(s, "workshop"); const t = s.stage.time; await s.tap(...spotOf(s, stars.up, 0, 5, 1.4)); await s.run(0.3); assert.ok(said(s, t).includes("ten"), "the tree says " + said(s, t));
    // The number on the board is made of the number's own shapes.
    const board = stars.plate.group.children.at(-1).geometry; board.computeBoundingBox(); assert.ok(board.boundingBox.max.x - board.boundingBox.min.x > 0.6, "no number on the board");
    // Away and back: nothing is taken, nothing is explained twice.
    const store = Object.fromEntries(s.kept); s.close();
    again = await open({ only: ["workshop"], keep: store });
    await again.run(3); assert.deepEqual([again.keep.data.stars, again.keep.data.hung, again.home.tree.kinds[1].filter((x) => x.visible).length], [10, 10, 1]); assert.ok(!said(again).includes("Your stars live here!"));
  } finally { (again || s).close(); }
});
test("C6 A10: the present says how many stars are missing; at the third it opens and what comes out stays on the land for good", async () => {
  const s = await open({ only: ["workshop", "train"], keep: kept({ stars: 1, hung: 1 }) });
  try {
    await s.run(1.5); const t = s.stage.time; await tapOn(s, s.home.gift.node, 0, 0.6, 0.55); await s.run(0.3); assert.ok(said(s, t).includes("Two more stars!"), "the present says " + said(s, t));
  } finally { s.close(); }
  const b = await open({ only: ["workshop", "train"], keep: kept({ stars: 3, hung: 2 }) });
  let store;
  try {
    assert.ok(await b.until(() => said(b).includes("three") && b.home.gifts.all[0], 25), "nothing came out"); await b.run(3);
    const g = b.home.gifts.all[0]; assert.equal(g.name, "Ladybird"); await turnTo(b, "garage"); assert.ok(seen(g.up), "it is not there to see"); store = Object.fromEntries(b.kept);
  } finally { b.close(); }
  const c = await open({ only: ["workshop", "train"], keep: store });
  try {
    assert.ok(await c.until(() => c.home.gifts.all[0], 10), "gone when he comes back"); await turnTo(c, "garage"); /* The present's thing stands a quarter hour round from the first place; further off it rests. */ const g = c.home.gifts.all[0], was = shape(g.up); await c.run(1); assert.ok(moved(shape(g.up), was) > 0.001, "it does not move");
  } finally { c.close(); }
});
test("C7 C13: a star that is not full hangs with its thirds at its game, and all he had is still there afterwards", async () => {
  const before = { stars: 87, old: 84, hung: 87, items: { "read:dog": { n: 3, a: 3, h: 0, m: 0, days: 2, last: 20445, due: 0, since: 1 } }, level: { read: 3, count: 2 }, own: { gus: { stars: ["read"], gifts: ["box"], part: { read: 1, train: 2 }, who: "rex" }, rex: { stars: ["spell"], gifts: [] } } };
  const s = await open({ only: ["workshop", "train", "marbles"], keep: kept(before) });
  try {
    await s.run(1.5); const [one, two] = ["workshop", "train"].map((id) => place(s, id));
    assert.ok(one.star && two.star && !place(s, "marbles").star, "a half star in the wrong places");
    assert.ok(two.star.o.geometry.attributes.position.count > one.star.o.geometry.attributes.position.count, "one third and two thirds look the same");
    for (const p of [one, two]) { await turnTo(s, p.id); const [x, y] = spotOf(s, p.star.o); assert.ok(seen(p.star.o) && x > 0 && x < 820 && y > 0 && y < 1180, "the half star of " + p.id + " is not on the screen"); }
    await touchPlace(s, two); await opened(s);
    const after = JSON.parse(s.kept.get("aury-keep"));
    for (const k of ["stars", "old", "hung", "items", "level", "own"]) assert.deepEqual(after[k], before[k], k + " changed");
  } finally { s.close(); }
});

// ---------- coming home, the hour and the year ----------
test("C8: coming home, the game's own place is in the middle from the first picture, with no roll in from elsewhere", async () => {
  const s = await open({ only: ["workshop", "train", "marbles"], from: "train", settle: false });
  try { assert.equal(middle(s).id, "train"); assert.ok(Math.abs(s.home.round.off(AROUND.indexOf("train"))) < 0.05, "it rolls in from the side"); } finally { s.close(); }
});
test("C8: coming home, it stays at that place long enough to see it", async () => {
  const s = await open({ only: ["workshop", "train", "marbles"], from: "train" });
  try { await s.run(2); assert.equal(middle(s)?.id, "train"); } finally { s.close(); }
});
test("C9: summer is green with flowers, December is white with none, and night has a dark sky", async () => {
  const look = async (when) => { const s = await open({ only: ["workshop"], when }); try { await s.run(0.3); const c = s.home.world.ground.geometry.attributes.color, sum = [0, 0, 0]; let n = 0; for (let i = 0; i < c.count; i += 50, n++) { sum[0] += c.getX(i); sum[1] += c.getY(i); sum[2] += c.getZ(i); } return { land: sum.map((x) => x / n), flowers: s.home.world.turning.children.filter((o) => o.isInstancedMesh).length, sky: s.drawn.clear.at(-1) }; } finally { s.close(); } };
  const july = await look(SUMMER), december = await look("2026-12-20T12:00:00"), night = await look("2026-07-15T23:00:00");
  assert.ok(december.land[2] > july.land[2] + 0.1, "no snow: " + [july.land, december.land]); assert.ok(july.flowers > 0 && december.flowers === 0, "flowers " + [july.flowers, december.flowers]);
  assert.ok(parseInt(night.sky.slice(1, 3), 16) < parseInt(july.sky.slice(1, 3), 16), "night is as bright: " + night.sky);
});

// ---------- ahead, and the buttons ----------
test("C11 A9: what the hand points to is fetched before he touches it", async () => {
  const s = await open({ only: ["workshop", "bridge"], keep: had("workshop") });
  try {
    await s.run(8); assert.equal(s.home.wish.id, "workshop"); assert.ok(s.all("ahead").some((e) => e.what === "workshop"), "the workshop was not fetched"); assert.equal(s.all("open").length, 0);
    await turnTo(s, "bridge"); await s.run(4); assert.ok(s.all("ahead").some((e) => e.what === "bridge"), "the bridge was not fetched");
  } finally { s.close(); }
});
test("C12 B17 B18: the star button, top left, has his number and flies to the tree and back; the grown-ups' button, top right, held, opens their page", async () => {
  const s = await open({ only: ["workshop"], keep: kept({ stars: 87, old: 87, hung: 87 }) });
  try {
    await s.run(2); const star = [...s.buttons].find((b) => b.icon === "star"); assert.ok(star, "no star button"); assert.equal(star.place, "left top"); assert.equal(star.won, 87); assert.equal(s.home.stars.plate.n, 87);
    const from = s.stage.camera.position.clone(), t = s.stage.time; star.on(); await s.run(2); assert.ok(s.stage.camera.position.distanceTo(from) > 1, "it does not fly to the tree"); assert.ok(said(s, t).some((w) => /eighty/.test(w)), "the number is not said: " + said(s, t)); await s.run(5); assert.ok(s.stage.camera.position.distanceTo(from) < 0.5, "it does not come back");
    const b = [...s.buttons].find((b) => /grown-ups/i.test(b.label)); assert.equal(b.place, "right top"); assert.ok(b.hold >= 600); b.on(); assert.equal(s.all("page").at(-1).what, "/grownups");
  } finally { s.close(); }
});
test("B14 B16: the title stands there, and one button brings all 24 places by and says each name; a touch or the button stops it", async () => {
  const s = await open({ only: AROUND.filter((id) => GAMES[id]) });
  try {
    await s.run(14); assert.deepEqual(s.all("title").map((e) => e.what), ["Aury's Space"]);
    const ear = [...s.buttons].find((b) => b.icon === "ear"); assert.ok(ear, "no button to hear them"); assert.equal(ear.place, "right bottom");
    const want = s.home.places.map((p) => p.name); let t = s.stage.time; ear.on(); assert.ok(await s.until(() => want.every((n) => said(s, t).includes(n)), 70), "not all came by: " + want.filter((n) => !said(s, t).includes(n))); await s.run(3);
    assert.deepEqual(want.filter((n) => said(s, t).filter((x) => x === n).length > 2), [], "names over and over");
    for (const stop of [async () => ear.on(), async () => { for (let y = 90; y < 1100; y += 30) if (!zoneAt(s, 20, y) && !means(s, 20, y)) return s.tap(20, y); assert.fail("no empty spot"); }]) {
      await turnTo(s, "workshop"); ear.on(); await s.run(0.3); await stop(); await s.run(1.5); t = s.stage.time; const at = s.home.round.i; await s.run(2);
      assert.ok(said(s, t).length <= 1, "it goes on: " + said(s, t)); assert.equal(s.home.round.i, at);
    }
  } finally { s.close(); }
});
test("B15: it asks him where he wants to go", async () => {
  const s = await open({ only: ["workshop", "train"] });
  try { await s.run(20); assert.ok(said(s).some((w) => /where/i.test(w)), "said: " + said(s)); } finally { s.close(); }
});

// ---------- how big things are for him ----------
/** Does a finger 36 points to each side of its middle still mean it? */
const big = (s, o, x, y, z) => { const [u, v] = spotOf(s, o, x, y, z); return [[0, 0], [-36, 0], [36, 0], [0, -36], [0, 36]].every(([dx, dy]) => means(s, u + dx, v + dy)?.o === o); };
test("A5: Gus, the present and the board are each at least 72 points big for him on a phone (STANDARD.md 2.4)", async () => {
  const s = await open({ wide: 390, high: 844, only: ["workshop"] });
  try { await s.run(1.5); const h = s.home, small = Object.entries({ Gus: [h.gus.robot.group.parent, 0, 1.3, 0], present: [h.stars.giftAt, 0, 0.6, 0], board: [h.stars.plateAt, 0, 0.8, 0] }).map(([n, a]) => [n, extent(s, ...a).map(Math.round)]).filter(([, [w, hi]]) => w < 66 || hi < 66); assert.deepEqual(small, []); } finally { s.close(); }
});
test("B23: every star he has is in sight: upright at once; on a phone on its side the star button brings them all into the picture", async () => {
  for (const [wide, high] of [[390, 844], [844, 390]]) {
    const s = await open({ wide, high, only: ["workshop"], keep: kept({ stars: 399, old: 399, hung: 399 }) });
    try {
      await s.run(2.5); await turnTo(s, "workshop");
      if (wide > high) { const star = [...s.buttons].find((b) => b.icon === "star"); assert.equal(star.won, 399); star.on(); await s.run(2); }
      const tree = s.home.tree, stars = tree.kinds.flat().filter((x) => x.visible), out = stars.filter((x) => { const [u, v] = s.spot(tree.where(x)); return u < 0 || u > wide || v < 0 || v > high; });
      assert.ok(stars.length, "no stars"); assert.equal(out.length, 0, `${out.length} of the ${stars.length} stars are off the screen at ${wide}×${high}`);
    } finally { s.close(); gc(); }
  }
});

// ---------- how far he has come ----------
test("B20: each place has a row of lamps, and one more is lit for every step of the way he has gone there", async () => {
  const colours = async (level) => { const s = await open({ only: ["way"], keep: kept({ level: { read: level } }) }); try { return [...place(s, "way").sign.mesh.geometry.attributes.color.array]; } finally { s.close(); } };
  const first = await colours(2), differ = async (level) => { const c = await colours(level); assert.equal(c.length, first.length); return c.filter((x, i) => Math.abs(x - first[i]) > 0.001).length; }; // Reading begins at the second level (grow.js).
  const one = await differ(3), three = await differ(5); assert.ok(one > 0, "the lamps do not light"); assert.equal(three, one * 3);
});

test("B20: at the counting places the last step of the way still shows", async () => {
  const colours = async (level) => { const s = await open({ only: ["plane"], keep: kept({ level: { count: level } }) }); try { return [...place(s, "plane").sign.mesh.geometry.attributes.color.array]; } finally { s.close(); } };
  assert.notDeepEqual(await colours(8), await colours(9));
});

// ---------- calm, hidden, without 3D ----------
test("B12: calm mode, by the device or the grown-ups' switch: it does not roll in and does not rock", async () => {
  for (const how of [{ calm: true }, { keep: { "learn-settings": { moves: false } } }]) {
    const s = await open({ only: ["workshop", "train"], ...how });
    try { assert.ok(s.stage.calm); assert.ok(Math.abs(s.home.round.off(FIRST)) < 0.001, "it rolled in"); let rock = 0; for (let i = 0; i < 40; i++) { await s.run(0.1); rock = Math.max(rock, Math.abs(s.home.round.rock)); } assert.equal(rock, 0); } finally { s.close(); }
  }
});
test("B12: calm mode: nothing turns by itself", async () => {
  const s = await open({ only: ["workshop", "train", "plane", "marbles"], calm: true, keep: WEAK_COUNT });
  try { const at = s.home.round.yaw.x; let far = 0; for (let i = 0; i < 100; i++) { await s.run(0.1); far = Math.max(far, Math.abs(s.home.round.yaw.x - at)); } assert.ok(far < 0.01, "the world turned " + far.toFixed(2)); } finally { s.close(); }
});
test("B12: calm mode: places open directly", async () => {
  const s = await open({ wide: 1180, high: 820, only: ["workshop", "train"], calm: true });
  try { await s.run(1.5); await turnTo(s, "workshop"); const t = s.stage.time; const p = place(s, "races"); await tapOn(s, p.sign.board, 0, p.sign.middle, 0.1); assert.ok(await opened(s, t), "it opens nothing"); const took = shutIn(s, t); assert.ok(took <= 0.6, took.toFixed(2) + " s"); } finally { s.close(); }
});
test("B11: two real points for every point, and no more than that", async () => {
  for (const [dpr, want] of [[2, 2], [3, 2]]) { const s = await open({ only: ["workshop"], dpr }); try { await s.run(0.3); assert.ok(s.drawn.ratio >= want && s.drawn.ratio <= dpr, `${s.drawn.ratio} at ${dpr}`); } finally { s.close(); } }
});
test("B13: nothing is drawn while the page is hidden, and it goes on afterwards", async () => {
  const s = await open({ only: ["workshop"] });
  try { await s.run(0.2); document.hidden = true; const n = s.drawn.frames; await s.run(1); assert.equal(s.drawn.frames, n); document.hidden = false; await s.run(0.2); assert.ok(s.drawn.frames > n); } finally { s.close(); }
});
test("B13 B21: a device without 3D still gets links to the first version with all its games, and to the other worlds", async () => {
  const s = await open({ only: ["workshop"] }); s.close(); // The stand-in browser.
  const { start } = await import("../next/app.js"), added = [], classes = [], quiet = [console.error, console.warn, console.log], el = () => ({ style: {}, addEventListener() {}, getContext: () => null });
  globalThis.document = { hidden: false, addEventListener() {}, getElementById: el, createElement: el, createElementNS: el, body: { classList: { add: (c) => classes.push(c) }, append: (e) => added.push(e) } };
  try { console.error = console.warn = console.log = () => {}; assert.equal(start(), null); } finally { [console.error, console.warn, console.log] = quiet; }
  assert.deepEqual(classes, ["flat"]); const links = [...added[0].innerHTML.matchAll(/href="\/([^"]*)"/g)].map((m) => m[1]);
  for (const to of ["before", "body", "earth", "solar", "ramps", "grownups"]) assert.ok(links.includes(to), "no link to " + to);
});

// ---------- every way ----------
test("B21: the rocket goes above the clouds, and a touch on each of the six moons opens what its name says", async () => {
  const s = await open({ first: "space", wide: 820, high: 1180, only: MOONS.filter((m) => m.game).map((m) => m.to) });
  try {
    await s.run(2); const pages = [];
    assert.deepEqual(s.home.moons.map((m) => m.sign.text), ["Old body", "Animal globe", "Old planets", "Old rolling lab", "Number race", "Robot garage"]);
    for (let i = 0; i < MOONS.length; i++) {
      const h = s.home, m = h.moons[i]; // Anew each time: a game that opened has closed the clouds.
      h.round.to(m.i, 3); await s.until(() => h.round.stood, 5); await s.run(0.3); const t = s.stage.time; await tapOn(s, m.up);
      assert.ok(await opened(s, t), m.name + " opens nothing"); pages.push((s.all("page", t)[0] || s.all("open", t)[0]).what); assert.ok(s.all("say", t).some((e) => e.what === m.sign.text), m.name + " does not say its name"); await s.run(4.6); if (s.app.id !== "space") { await s.app.go("space"); await s.run(2); }
    }
    assert.deepEqual(pages, ["/body", "earth", "/solar", "/ramps", "race", "garage"]);
    for (const p of pages) assert.ok(p[0] === "/" ? existsSync(path.join(root, p + ".html")) : GAMES[p], "nothing there: " + p);
    assert.ok([...s.buttons].some((b) => b.label === "Home"), "no way home");
    // Spelling, reading and math have places of their own (each proved to open in the C1 test).
    for (const id of ["spell", "read", "math"]) assert.ok(AROUND.includes(id) && PAGES[id], "no place for " + id);
  } finally { s.close(); }
});
for (const [wide, high] of [[390, 664], [844, 340]]) test(`above the clouds the hand taps the button once by itself, and again only when he stays quiet (${wide} × ${high})`, async () => {
  const s = await open({ first: "space", wide, high, only: ["race"] });
  try {
    let hands = 0, was = false; const watch = async (seconds) => { hands = 0; for (let i = 0; i < seconds * 10; i++) { await s.run(0.1); const f = s.app.guide.finger; if (f && !was) hands++; was = !!f; if (f?.down) { const [x, y] = spotOf(s, s.home.go); assert.ok(Math.hypot(f.x - x, f.y - y) < 12, "the hand points beside the button"); } } return hands; };
    assert.equal(await watch(6), 1, "the hand does not show the button when he comes");
    const h = s.home, next = (h.round.i + 1) % h.moons.length; await s.drag([wide * 0.75, high * 0.3], [wide * 0.35, high * 0.3], 0.3); await s.until(() => h.round.stood, 6); assert.ok(h.moons[next], "no next one");
    assert.equal(await watch(4), 0, "he has turned the ring himself, and the hand comes at once again"); assert.ok((await watch(9)) >= 1, "he stays quiet, and no hand comes");
    const t = s.stage.time; await tapOn(s, h.go); assert.ok(await opened(s, t), "the button opens nothing"); assert.ok(!s.app.guide.finger, "the hand stays while he flies");
  } finally { s.close(); }
});
test("B21: the race with the numbers hangs above the clouds, on a phone too, and its house leads back to the rocket", async () => {
  for (const [wide, high] of [[390, 664], [844, 340]]) {
    const s = await open({ first: "space", wide, high, only: ["race"] });
    try {
      const h = s.home, moon = h.moons.find((m) => m.to === "race"), t = s.stage.time; h.round.to(moon.i, 3); await s.until(() => h.round.stood, 5); await s.run(0.4);
      assert.equal(moon.sign.text, "Number race"); assert.ok(whole(s, signBox(s, moon)), `the name is cut at ${wide}: ${signBox(s, moon).map(Math.round)}`); await tapOn(s, moon.up);
      assert.ok(await s.until(() => s.all("open", t).length, 6), "opens nothing"); assert.equal(s.all("open", t)[0].what, "race"); assert.equal(s.all("page", t).length, 0); assert.equal(s.all("open", t)[0].how.from, "space");
    } finally { s.close(); }
    for (const from of MOONS.filter((m) => m.game).map((m) => m.to)) { const back = await open({ wide, high, from }); try { await back.run(1.5); assert.equal(middle(back).id, "rocket", from); } finally { back.close(); } }
  }
});
test("B21: where a new game stands in the place on his world, the earlier one stays above the clouds, on a phone too", async () => {
  const had = MOONS.filter((m) => m.old); assert.deepEqual(had.map((m) => m.to), ["body", "planets", "lab"]);
  for (const [wide, high] of [[390, 664], [844, 340]]) {
    const s = await open({ first: "space", wide, high, only: had.map((m) => m.to) });
    try {
      for (const m of had) {
        assert.ok(AROUND.includes(m.at) && !PAGES[m.at] && GAMES[m.to], m.name + " on his world opens no new game");
        const h = s.home, moon = h.moons.find((x) => x.id === m.id), t = s.stage.time; h.round.to(moon.i, 3); await s.until(() => h.round.stood, 5); await s.run(0.4);
        assert.equal(moon.sign.text, m.old); assert.ok(!moon.sign.mesh.receiveShadow, "the shadow of the rocket lies across the name"); assert.ok(whole(s, signBox(s, moon)), `the name is cut at ${wide}: ${m.old} ${signBox(s, moon).map(Math.round)}`); await tapOn(s, moon.up);
        assert.ok(await s.until(() => s.all("page", t).length, 6), m.old + " opens nothing"); assert.equal(s.all("page", t)[0].what, "/" + m.page); assert.equal(s.all("open", t).length, 0); await s.run(4.5);
      }
    } finally { s.close(); }
  }
});
for (const [wide, high] of [[390, 844], [390, 664], [320, 568], [820, 1180], [844, 340], [1180, 820]]) test(`B21: above the clouds no name is cut or hides behind another moon, whichever hangs in the middle (${wide} × ${high})`, async () => {
  const s = await open({ first: "space", wide, high });
  try {
    const bad = []; await s.run(1);
    for (let i = 0; i < MOONS.length; i++) {
      s.home.round.to(i, 3); await s.until(() => s.home.round.stood, 5); await s.run(0.5);
      for (const m of s.home.moons) {
        const [l, t, r, b] = signBox(s, m); if (r - l < 12) continue; // Too far round to be read: it has no name just now.
        let hidden = 0, n = 0, by = null; for (let x = 0.03; x < 1; x += 0.0783) for (const y of [0.25, 0.5, 0.75]) { n++; const z = zoneAt(s, l + (r - l) * x, t + (b - t) * y)?.zone; if (z !== m && s.home.moons.includes(z)) { hidden++; by = z.name; } } // His little rocket only flies past.
        if (hidden / n > 0.04 || !whole(s, [l, t, r, b])) bad.push(`${MOONS[i].name} in the middle: ${m.sign.text} ${Math.round((hidden / n) * 100)}% hidden by ${by}, ${[l, t, r, b].map(Math.round)}`);
      }
    }
    assert.deepEqual(bad, []);
  } finally { s.close(); }
});
test("B21: above the clouds the moon he sees under his finger is the one he gets, and none covers a neighbour", async () => {
  const s = await open({ first: "space", wide: 844, high: 340, only: ["body", "planets", "lab"] });
  try {
    await s.run(1.5); const h = s.home, moonOf = (x, y) => { for (let o = s.app.answer.under(x, y)?.object; o; o = o.parent) { const m = h.moons.find((q) => q.up === o || q.sign.group === o); if (m) return m; } return null; }; let seen = 0;
    for (const m of h.moons) {
      h.round.to(m.i, 3); await s.until(() => h.round.stood, 5); await s.run(0.3); s.stage.scene.updateMatrixWorld(true);
      for (let y = 24; y < 232; y += 16) for (let x = 24; x < 820; x += 16) { const drawn = moonOf(x, y); if (!drawn) continue; seen++; const got = h.under({ x, y }); if (got !== drawn) assert.ok([[1, 0], [0, 1]].some(([a, b]) => [1, -1].every((d) => [10, 20, 32, 46].some((r) => moonOf(x + a * d * r, y + b * d * r) === got))), `${got?.name} takes ${drawn.name} at ${x},${y}`); }
    }
    assert.ok(seen > 400, "too few points: " + seen);
  } finally { s.close(); }
});
test("B22: a keyboard turns the world and opens a place, and a screen reader gets every way by name", async () => {
  const s = await open({ only: ["workshop", "train", "marbles"] });
  try {
    await s.run(1.5); await turnTo(s, "workshop");
    await s.key("ArrowRight"); await s.run(2); assert.equal(middle(s).id, "garage"); await s.key("ArrowLeft"); await s.run(2); assert.equal(middle(s).id, "workshop");
    s.ui.list.find((w) => w.label === "Train").focus(); await s.run(2); assert.equal(middle(s).id, "train");
    assert.ok(s.home.places.every((p) => s.ui.list.some((w) => w.label === p.name)));
    const t0 = s.stage.time; s.ui.list.find((w) => w.label === "Earth").on(); assert.ok(await s.until(() => s.all("page", t0).length, 6)); assert.equal(s.all("page")[0].what, "/earth"); s.close();
  } finally { s.close(); }
  const b = await open({ only: ["workshop", "train"] });
  try {
    await b.run(1.5); await turnTo(b, "train"); const s = b;
    const t = s.stage.time; await s.key("Enter"); assert.ok(await s.until(() => s.all("open", t).length, 6), "Enter opens nothing"); assert.equal(s.all("open", t)[0].what, "train");
  } finally { s.close(); }
});
test("B22: above the clouds a keyboard and a screen reader reach the moons too", async () => {
  const s = await open({ first: "space" });
  try { await s.run(1); await s.key("ArrowRight"); await s.run(2); assert.ok(s.ui.list, "no ways for a screen reader"); assert.equal(s.home.round.i, 1); } finally { s.close(); }
});

// ---------- small enough ----------
test("A9: the home place stays under 140 KB of source", () => {
  const dir = path.join(root, "next/home"), bytes = readdirSync(dir).filter((f) => f.endsWith(".js")).reduce((n, f) => n + statSync(path.join(dir, f)).size, 0);
  assert.ok(bytes < 140_000, bytes + " bytes");
});
