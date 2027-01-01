/* A whole run without a browser: every place is built, and the toy drives, chooses, bounces, jumps and arrives. */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
global.THREE = require("../vendor/three-r128.min.js");
new Function("window", fs.readFileSync(path.join(__dirname, "../data/letter-shapes.js"), "utf8"))(globalThis);
const S = require("../run-drive.js"), L = require("../learn-run.js"), Path = require("../learn-path.js");
for (const f of fs.readdirSync(path.join(__dirname, ".."))) if (/^toy-(?!kit)\w+\.js$/.test(f)) require("../" + f);
const T = S.T, pic = () => new T.Group(), store = { met: Path.STEPS.slice(1).flatMap((s) => s.letters) };
const rowsOf = (qs) => qs.map((q) => ({ faces: q.faces.map((f) => S.road.faceOf({ ...f, parts: f.text && Path.sounds(f.text) }, pic)), board: S.road.board(q.board, { pic, name: L.name, sounds: Path.sounds }).group, last: q.last, cars: q.n <= 10 ? q.n : 3 }));
test("after a wrong wall the board counts with him, and never says the answer", () => {
  L.ROADS.numbers.forEach(([key], i) => {
    for (const q of L.make("numbers", i, { store, can: () => true })) {
      const steps = L.counted(q, S.road.board(q.board, { pic, name: L.name, sounds: Path.sounds }).steps), told = steps.map((s) => s.say.join(" "));
      if (q.board.show !== "ear") assert.notEqual(told.at(-1), q.yes.join(" "), key);
      else assert.ok(!told.length || told.at(-1) === q.yes.join(" "), key); // What he was asked to find, he may hear again.
    }
  });
});
test("a number to build: a wrong one throws him back, the wall stays, and the right one opens it", () => {
  const i = L.ROADS.numbers.findIndex(([k]) => k === "load1000"), qs = L.make("numbers", i, { store, can: () => true }).filter((q) => q.board.show === "load"), rows = rowsOf(qs), track = S.road.track(rows, "ice"), asks = qs.map(() => ({ right: -1, stays: true })), seen = [], me = S.drive(track, S.toys.max(), asks, { right: (r) => seen.push(r), wrong: (r) => seen.push(-1 - r) });
  const till = (what) => { for (let n = 0; n < 900 && !what(); n++) me.step(1 / 30); assert.ok(what()); };
  me.go();
  for (let r = 0; r < qs.length; r++) {
    till(() => me.phase === "ask" && me.i === r);
    assert.ok(me.pick(0));
    till(() => me.phase === "ask");
    assert.ok(me.pick(0), "he may try the same wall again");
    till(() => me.phase === "ask");
    asks[r].right = 0;
    assert.ok(me.pick(0));
    till(() => me.i === r + 1);
  }
  assert.deepEqual(seen, qs.flatMap((_, r) => [-1 - r, -1 - r, r]));
  // So much lies there: the pieces are worth what he has loaded.
  for (const n of [1, 9, 10, 11, 99, 100, 342, 900, 1000, 1999, 2314, 9999]) assert.equal(S.road.board({ show: "load", worths: [1, 10, 100, 1000] }, { pic, name: L.name }).group.userData.load(n).userData.items.reduce((a, o) => a + o.userData.worth, 0), n);
  assert.equal(S.road.board({ show: "load", worths: [1], kind: "star" }, { pic, name: L.name }).group.userData.load(7).userData.items.length, 7);
});
const strokes = (g) => { let n = 0, f = 0; g.traverseVisible((m) => { if (m.isMesh) { n++; f += ((m.geometry.index || m.geometry.attributes.position).count / 3) * (m.isInstancedMesh ? m.count : 1); } }); return [n, f]; };

for (const [toy, place, road, name] of [["max", "canyon", "numbers", "count10"], ["dragon", "ice", "spell", "spell2"], ["rex", "moon", "words", "line2"], ["jet", "valley", "numbers", "to1000"]]) test(`${toy} drives ${road} ${name} in the ${place}`, () => {
  const i = L.ROADS[road].findIndex(([k]) => k === name), qs = L.make(road, i, { store, can: () => true }), track = S.road.track(rowsOf(qs), place), seen = [], me = S.drive(track, S.toys[toy](), qs.map((q) => ({ right: q.right, cars: q.n <= 10 ? q.n : 0 })), { ask: (r) => seen.push("ask" + r), right: (r) => seen.push("right" + r), wrong: (r) => seen.push("wrong" + r), again: (r) => seen.push("again" + r), count: (n) => seen.push(n), end: () => seen.push("end") });
  const cam = new T.PerspectiveCamera(46, 1.6, 0.1, 400), v = new T.Vector3();
  let time = 0, waited = 0, high = 0;
  me.go();
  while (me.phase !== "end" && time < 200) {
    me.step(1 / 30);
    me.camera(cam, time % 2 < 1 ? 1.6 : 0.5, 1 / 30);
    time += 1 / 30;
    assert.ok(Number.isFinite(me.d + me.v + cam.position.x + cam.position.y + cam.position.z), "no broken number");
    assert.ok(cam.position.y > 0.6, `the camera is under the ground at ${me.d}`);
    high = Math.max(high, me.up);
    if (me.phase !== "ask") { waited = 0; continue; }
    // He looks for a second; then a wrong one first at every second wall.
    if ((waited += 1 / 30) < 1.2) continue;
    const q = qs[me.i], wrong = q.faces.findIndex((_, k) => k !== q.right);
    if (waited < 1.25) { me.camera(cam, 1.6, 9); const [l, t, w, h] = me.button(q.right, cam); assert.ok(l > -0.01 && l + w < 1.01 && t > 0 && t + h < 1 && w > 0.08, `the wall is in sight: ${[l, t, w, h].map((x) => x.toFixed(2))}`); v.set(0, 6.4, -track.stops[me.i] - 1).project(cam); assert.ok(v.y < 1, "and so is the board"); me.camera(cam, 0.46, 9); assert.ok(!me.i || -cam.position.z > track.stops[me.i - 1] + 3, "the wall before is well behind the camera"); const p = me.button(0, cam); assert.ok(p[0] > -0.01 && p[2] > 0.2, `on a phone too: ${p.map((x) => x.toFixed(2))}`); }
    const k = me.i % 2 && !me.dead[me.i].size ? wrong : q.right;
    assert.equal(me.pick(k), true);
    assert.equal(me.pick(k), false, "one choice at a time");
  }
  assert.equal(seen.at(-1), "end");
  qs.forEach((q, r) => { assert.ok(seen.includes("right" + r)); assert.equal(seen.includes("wrong" + r), r % 2 === 1); if (r % 2) assert.ok(seen.indexOf("again" + r) < seen.indexOf("right" + r)); });
  // Over as many cars as the answer, counted one by one.
  if (name === "count10") assert.deepEqual(seen.filter(Number.isInteger), qs.flatMap((q) => Array.from({ length: q.n }, (_, n) => n + 1)));
  assert.ok(high > 1.5, "he jumped");
  assert.ok(time < 32 + qs.length * 12, `it took ${Math.round(time)} seconds`);
  const [n, f] = strokes(track.group);
  assert.ok(n < 330 && f < 420000, `${n} strokes, ${Math.round(f)} faces in sight at the end`);
});

// ---------- steering: a whole race with nothing but drags (next/engine/pull.js), driven picture by picture ----------
const FPS = 30, PER = 43, WIDE = 3.5; // PER: points of finger for one unit of road, a phone held upright.
// A child's drag of so many points to the side, as what his finger does in each picture. how: wobbly, short, slow, two (fingers).
function gesture(points, how) {
  const seconds = how === "slow" ? 2.5 : 0.5, pieces = how === "short" ? Math.ceil(Math.abs(points) / 30) : 1, list = [];
  for (let p = 0, id = 1; p < pieces; p++, id++) {
    const way = points / pieces, n = Math.round(seconds * FPS);
    if (how === "two") list.push((f) => f.down(99, 30, 600)); // The thumb that holds the phone.
    list.push((f) => f.down(id, 200, 300));
    for (let i = 1; i <= n; i++) { const j = how === "wobbly" && i < n ? (i % 2 ? 3 : -3) : 0; list.push((f) => { if (how === "two" && i === n >> 1) f.down(98, 320, 200); if (how === "two" && i > n >> 1) f.to(98, 320 - i * 4, 200); f.to(id, 200 + (way * i) / n + j, 300 + j); }); }
    list.push((f) => { f.up(id); f.up(99); f.up(98); });
    if (p < pieces - 1) list.push(null, null);
  }
  return list;
}
// A race of numbers. Every wall is chosen by dragging the truck before it; miss: first a wrong one. play: also drags about while he drives.
function steered({ how, miss = false, play = false, lift = null, seed = 1, road = "numbers", name = "count10", toy = "max" } = {}) {
  let n = seed;
  const random = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646; // Its own dice: the show throws its own, and they must not move the finger.
  const i = L.ROADS[road].findIndex(([k]) => k === name), kept = Math.random;
  Math.random = random; // The same questions for the same seed.
  const qs = L.make(road, i, { store, can: () => true });
  Math.random = kept;
  const track = S.road.track(rowsOf(qs), "canyon"), finger = new globalThis.Pull.Finger();
  const seen = { right: [], wrong: [], near: [], stood: [], far: 0, off: 0, xs: [], when: [] };
  let wait = 0, queue = [], time = 0, missed = new Set();
  const me = S.drive(track, S.toys[toy](), qs.map((q) => ({ right: q.right, cars: q.n <= 10 ? q.n : 0 })), { near: (r, k) => seen.near.push([r, k]), stood: (k) => { seen.stood.push(k); seen.when.push(time); me.pick(k); }, right: (r, k) => { seen.right.push(r); seen.off = Math.max(seen.off, Math.abs(me.x - track.rows[r].walls[k].x)); }, wrong: (r, k) => { seen.wrong.push(r); seen.off = Math.max(seen.off, Math.abs(me.x - track.rows[r].walls[k].x)); } });
  const cam = new T.PerspectiveCamera(46, 0.59, 0.1, 400);
  me.go();
  while (me.phase !== "end" && time < 250) {
    if (me.phase === "ask") wait += 1 / FPS; else wait = 0;
    if (play && me.phase !== "ask" && !queue.length && random() < 0.05) queue = gesture((random() - 0.5) * 500, how);
    if (me.phase === "ask" && wait > 0.6 && !queue.length && me.front < 0) {
      const q = qs[me.i], wrong = q.faces.findIndex((_, k) => k !== q.right), k = miss && wrong >= 0 && !missed.has(me.i) ? (missed.add(me.i), wrong) : q.right, far = (track.rows[me.i].walls[k].x - me.x) * PER;
      queue = Math.abs(far) > 30 ? gesture(far, how) : [...gesture(far + 90, how), null, ...gesture(-90, how)]; // It stands there already: aside and back.
      wait = 0;
    }
    queue.shift()?.(finger);
    const f = finger.step(1 / FPS);
    me.step(1 / FPS, false, { dx: f.dx, held: f.held, per: PER });
    if (Math.round(time * FPS) % 5 === 0) me.camera(cam, 0.59, 5 / FPS);
    seen.far = Math.max(seen.far, Math.abs(me.x));
    seen.xs.push(me.x);
    time += 1 / FPS;
  }
  return { me, qs, seen, time };
}
for (const how of ["plain", "wobbly", "short", "slow", "two"]) test(`a whole race with only ${how} drags: won, and the truck never leaves the road`, () => {
  const { me, qs, seen } = steered({ how });
  assert.equal(me.phase, "end");
  assert.deepEqual(seen.right, qs.map((_, r) => r));
  assert.deepEqual(seen.wrong, [], "every drag brought it where the finger meant");
  assert.ok(seen.far <= WIDE + 1e-9, `${seen.far}`);
  assert.ok(seen.off < 0.3, `through the middle of the wall, not beside it: ${seen.off}`);
});
test("wrong walls on the way, drags all the time between the walls, every road: still won, never off the road", () => {
  for (const [road, name, toy] of [["numbers", "count10", "max"], ["spell", "spell2", "dragon"], ["words", "line2", "rex"], ["numbers", "to1000", "jet"]]) for (let seed = 1; seed < 4; seed++) {
    const { me, qs, seen } = steered({ road, name, toy, seed, miss: true, play: true });
    assert.equal(me.phase, "end", `${name} ${seed}`);
    assert.deepEqual(seen.right, qs.map((_, r) => r));
    assert.ok(seen.far <= WIDE + 1e-9 && seen.off < 0.3, `${name} ${seed}: ${seen.far} ${seen.off}`);
    assert.ok(seen.xs.every((x, i) => !i || Math.abs(x - seen.xs[i - 1]) < 0.7), "it glides, it never jumps");
  }
});
test("the same drags give the same place ten times out of ten", () => {
  const once = () => steered({ how: "wobbly", play: true, seed: 5 }).seen.xs, a = once();
  for (let n = 0; n < 9; n++) { const b = once(), at = b.findIndex((x, i) => x !== a[i]); assert.ok(at < 0 && b.length === a.length, `differs at ${at}: ${a[at]} ${b[at]}, ${a.length} ${b.length}`); }
});
test("he chooses by leaving the truck there; lifting the finger makes it no sooner; without a finger it never chooses", () => {
  const i = L.ROADS.numbers.findIndex(([k]) => k === "count10"), qs = L.make("numbers", i, { store, can: () => true });
  const at = (liftAfter, points = 140) => {
    const track = S.road.track(rowsOf(qs), "canyon"), finger = new globalThis.Pull.Finger();
    let chose = null, t = 0;
    const me = S.drive(track, S.toys.max(), qs.map((q) => ({ right: q.right, cars: 0 })), { stood: (k) => (chose ??= { k, t }) });
    me.go();
    while (me.phase !== "ask") me.step(1 / FPS);
    finger.down(1, 200, 300);
    for (let n = 0; n < 8 * FPS; n++, t += 1 / FPS) {
      if (n < 15) finger.to(1, 200 + (points * (n + 1)) / 15, 300);
      if (n === liftAfter) finger.up(1);
      const f = finger.step(1 / FPS);
      me.step(1 / FPS, false, { dx: f.dx, held: f.held, per: PER });
    }
    return chose;
  };
  const held = at(9999);
  assert.ok(held && held.t > 1.1 && held.t < 2.6, JSON.stringify(held));
  for (const lift of [15, 18, 24, 30, 45]) { const c = at(lift); assert.equal(c.k, held.k); assert.ok(c.t >= held.t - 1e-9, `lifted at picture ${lift}: ${c.t.toFixed(2)} s, held still: ${held.t.toFixed(2)} s`); }
  assert.equal(at(9999, 12), null, "a touch that hardly moved chooses nothing");
  const track = S.road.track(rowsOf(qs), "canyon"), me = S.drive(track, S.toys.max(), qs.map((q) => ({ right: q.right })), { stood: () => assert.fail("by itself") });
  me.go();
  for (let n = 0; n < 40 * FPS; n++) me.step(1 / FPS, false, { dx: 0, held: false, per: PER });
  assert.deepEqual([me.phase, me.i, me.x], ["ask", 0, 0], "it waits as long as he likes");
});
test("steering to the side, he still sees his truck: upright, sideways and on a tablet", () => {
  const i = L.ROADS.numbers.findIndex(([k]) => k === "count10"), qs = L.make("numbers", i, { store, can: () => true }), box = new T.Box3(), v = new T.Vector3();
  for (const [w, h] of [[390, 664], [844, 340], [1100, 760]]) for (const side of [-1, 1]) {
    const track = S.road.track(rowsOf(qs), "canyon"), toy = S.toys.max(), me = S.drive(track, toy, qs.map((q) => ({ right: q.right }))), cam = new T.PerspectiveCamera(46, w / h, 0.1, 400);
    me.go();
    for (let n = 0; n < 20 * FPS; n++) { const moving = me.phase === "ask" && me.t < 1; me.step(1 / FPS, false, { dx: moving ? side * 9 : 0, held: moving, per: PER }); me.camera(cam, w / h, 1 / FPS); }
    assert.ok(side * me.x > 1.3, `it went over: ${me.x}`);
    track.group.updateMatrixWorld(true);
    box.setFromObject(toy.group);
    const xs = [], ys = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) { v.set(x, y, (box.min.z + box.max.z) / 2).project(cam); xs.push((v.x + 1) / 2); ys.push((1 - v.y) / 2); }
    const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    assert.ok(mid > 0.12 && mid < 0.88 && Math.min(...xs) > -0.04 && Math.max(...xs) < 1.04, `${w}x${h} side ${side}: ${Math.min(...xs).toFixed(2)} to ${Math.max(...xs).toFixed(2)}`);
    assert.ok(Math.max(...ys) < 1.02, `${w}x${h}: not under the picture: ${Math.max(...ys).toFixed(2)}`);
    for (const k of [0, 1]) { const [l, , wide] = me.button(k, cam); assert.ok(l > -0.02 && l + wide < 1.02, `${w}x${h}: wall ${k} stays in the picture: ${l.toFixed(2)} ${wide.toFixed(2)}`); }
  }
});

test("a take-away sum has the same room on both sides of the board, upright and sideways, also the longest", () => {
  const sums = [];
  L.ROADS.numbers.forEach((_, i) => { S.road.forget(); for (let k = 0; k < 4; k++) for (const q of L.make("numbers", i, { store, can: () => true })) if (q.board.show === "minus") sums.push(q.board); });
  assert.ok(sums.some((b) => b.a > 90), "the long ones are among them");
  for (const b of [...sums, { show: "minus", a: 8, b: 3, kind: "ball", color: 0 }, { show: "minus", a: 99, b: 10, kind: "ball", color: 0, blocks: true }]) {
    const track = S.road.track([{ faces: [], board: S.road.board(b, { pic, name: L.name, sounds: Path.sounds }).group }]);
    for (const tall of [false, true]) {
      track.tall(tall); track.group.updateMatrixWorld(true);
      const board = track.rows[0].board, content = board.children.find((c) => !board.frames.includes(c)), box = new T.Box3().setFromObject(content), left = box.min.x + 4.1, right = 4.1 - box.max.x; // 4.1: the inner edge of the posts.
      assert.ok(left > 0.28 && right > 0.28 && Math.abs(left - right) < 0.05, `${b.a} - ${b.b}${tall ? " upright" : ""}: ${left.toFixed(2)} and ${right.toFixed(2)}`);
    }
  }
});
