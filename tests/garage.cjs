/* The play field without a browser: each toy, in both shapes, collects its ten stars, knocks towers over, squashes cars and jumps. Run: node --test tests/garage.cjs */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
global.THREE = require("../vendor/three-r128.min.js");
new Function("window", fs.readFileSync(path.join(__dirname, "../data/letter-shapes.js"), "utf8"))(globalThis);
const S = require("../garage-world.js"), T = S.T;
for (const f of fs.readdirSync(path.join(__dirname, ".."))) if (/^toy-(?!kit)\w+\.js$/.test(f)) require("../" + f);
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646, strokes = (g) => { let n = 0, f = 0; g.traverseVisible((m) => { if (m.isMesh) { n++; f += ((m.geometry.index || m.geometry.attributes.position).count / 3) * (m.isInstancedMesh ? m.count : 1); } }); return [n, f]; };
const DT = 1 / 30;
// Drives until f says so; checks every picture on the way.
function go(y, cam, seconds, f = () => false) {
  let t = 0;
  for (; t < seconds && !f(); t += DT) {
    y.step(DT);
    y.camera(cam, t % 4 < 2 ? 1.6 : 0.5, DT);
    assert.ok(Number.isFinite(y.x + y.y + y.z + y.a + y.v + cam.position.y), "no broken number");
    assert.ok(Math.hypot(y.x, y.z) < y.SIZE, "he stays in the field");
    assert.ok(y.y > -0.01 && y.y < 9 && cam.position.y > 1, `up ${y.y}, camera ${cam.position.y}`);
  }
  return t;
}
Object.keys(S.toys).forEach((kind, n) => [0, 1].forEach((shape) => test(`${kind} ${shape ? "standing" : "driving"} collects ten stars`, () => {
  const seen = [], toy = S.toys[kind](), y = S.yard(S.road.NAMES[(n + shape) % 4], toy, Object.fromEntries(["star", "ten", "fresh", "crash", "squash", "jump", "land", "build", "ball", "bump"].map((k) => [k, () => seen.push(k)])), seeded(n * 10 + shape + 3)), cam = new T.PerspectiveCamera();
  toy.snap(shape);
  assert.equal(y.stars.length, 10);
  for (const [i, s] of y.stars.entries()) for (const o of y.stars.slice(i + 1)) assert.ok(Math.hypot(s.x - o.x, s.z - o.z) > 3.9, "the stars lie apart");
  // Straight on: over the ramp and the cars; the two stars in the air come with it.
  let time = 0;
  for (const s of y.stars) for (let tries = 0; !s.gone && tries < 5; tries++) {
    if (s.y > 2) { y.to(0, 16.5); time += go(y, cam, 9, () => Math.hypot(y.x, y.z - 16.5) < 1.2); y.to(0, -20); } else y.to(s.x, s.z);
    time += go(y, cam, 12, () => s.gone || (s.y > 2 && y.z < -8));
  }
  assert.deepEqual([y.stars.filter((s) => s.gone).length, seen.filter((x) => x === "star").length, seen.includes("ten")], [10, 10, true], `${seen}`);
  assert.ok(time < (shape ? 170 : 90), `it took ${Math.round(time)} seconds`);
  if (toy.wheels || shape) assert.ok(seen.includes("jump") && seen.includes("land"), "he jumped");
  // A tower falls, and stands again when he has gone.
  const t = y.towers[1];
  y.to(t.x, t.z);
  go(y, cam, 14, () => t.hit);
  assert.ok(t.list.some((s) => s.loose), "the tower fell");
  y.to(14, 14);
  go(y, cam, 26, () => seen.includes("build") && t.list.every((s) => !s.loose && !s.back));
  assert.ok(t.list.every((s) => s.p.distanceTo(s.home) < 0.01), "and stands again");
  // On wheels or on foot he flattens a car; it springs up again.
  if (toy.wheels || shape) { const c = y.cars[5]; y.to(c.x, c.z); go(y, cam, 14, () => c.flat > 0.9); assert.ok(c.flat > 0.9 && seen.includes("squash")); y.to(0, 0); go(y, cam, 9); assert.ok(Math.abs(c.flat) < 0.05, "it is a car again"); }
  assert.equal(y.stars.filter((s) => !s.gone).length > 0, true, "new stars came");
  const [q, f] = strokes(y.group);
  assert.ok(q < 170 && f < 330000, `${q} strokes, ${Math.round(f)} faces`);
})));
for (const [name, trick] of [["max", "punch"], ["rex", "bite"], ["scoop", "bite"], ["jet", "fire"]]) test(`${name}: when nobody steers he turns to the one who plays, and his ${trick} knocks things over`, () => {
  const toy = S.toys[name](), y = S.yard("canyon", toy, {}, seeded(5)), cam = new T.PerspectiveCamera(), t = y.towers[0];
  go(y, cam, 4);
  assert.ok(Math.cos(y.a) > 0.8, "he looks this way");
  toy.snap(1);
  y.to(t.x, t.z + 3.1);
  go(y, cam, 20, () => Math.hypot(y.x - t.x, y.z - t.z - 3.1) < 0.9);
  y.stop();
  y.held = true;
  go(y, cam, 0.5);
  y.a = Math.PI;
  toy.do(trick);
  go(y, cam, 1.4);
  assert.ok(t.hit > 0, "the tower falls");
});

// He pulls, with his finger anywhere (next/engine/pull.js): the same way on the screen as his finger, at once.
require("../next/engine/pull.js");
const yardFor = (kind, shape, n = 5) => { const toy = S.toys[kind](), seen = [], y = S.yard("canyon", toy, Object.fromEntries(["star", "ten", "jump"].map((k) => [k, () => seen.push(k)])), seeded(n)), cam = new T.PerspectiveCamera(); toy.snap(shape); go(y, cam, 1); return { y, cam, seen }; };
// As garage.js turns the way of his finger into a way on the ground.
const onGround = (cam, [x, v]) => { const e = cam.getWorldDirection(new T.Vector3()), k = v / Math.max(0.45, -e.y), n = Math.hypot(x, k) || 1; return [x / n, k / n]; };
const at = (y, cam) => new T.Vector3(y.x, y.y, y.z).project(cam);
Object.keys(S.toys).forEach((kind) => [0, 1].forEach((shape) => test(`${kind} ${shape ? "standing" : "driving"}: pulled, it goes the way of the finger within a quarter second, the same every time`, () => {
  const ends = [];
  for (let i = 0; i < 10; i++) {
    const a = ((i % 8) * Math.PI) / 4, { y, cam } = yardFor(kind, shape), f = new Pull.Finger(), from = at(y, cam), x0 = y.x, z0 = y.z;
    f.down(1, 100, 500);
    let way = [0, -1];
    for (let n = 1; n <= 8; n++) { f.to(1, 100 + Math.cos(a) * 12 * Math.min(n, 6), 500 + Math.sin(a) * 12 * Math.min(n, 6)); const s = f.step(DT); if (s.held) way = onGround(cam, s.dir); y.pull(way[0], way[1], s.go); y.step(DT); }
    const to = at(y, cam), off = Math.atan2(-(to.y - from.y), (to.x - from.x) * 0.6) - a;
    assert.ok(Math.hypot(y.x - x0, y.z - z0) > 0.25, `way ${i}: it went ${Math.hypot(y.x - x0, y.z - z0)}`);
    assert.ok(Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.7, `way ${i}: ${off.toFixed(2)} off on the screen`);
    ends.push([y.x, y.z]);
  }
  assert.ok(Math.hypot(ends[8][0] - ends[0][0], ends[8][1] - ends[0][1]) < 0.01, "the same pull, the same way");
})));
test("pulled from anywhere, any way, it stays in the field and never stands for a second; letting go neither turns nor moves it at once", () => {
  const { y, cam } = yardFor("max", 0);
  let stuck = 0, where = "";
  for (let r = 0; r <= y.SIZE - 2; r += (y.SIZE - 2) / 4) for (let b = 0; b < (r ? 10 : 1); b++) for (let a = 0; a < 8; a++) {
    y.stop(); Object.assign(y, { x: Math.sin(b * 0.628) * r, z: Math.cos(b * 0.628) * r, y: 0, air: 0, v: 0 }); y.y = y.ramp(y.x, y.z);
    y.pull(Math.cos(a * 0.785), Math.sin(a * 0.785), 1); let from = [y.x, y.z], still = 0;
    for (let i = 1; i <= 90; i++) { y.step(DT); assert.ok(Math.hypot(y.x, y.z) < y.SIZE, "out of the field"); if (i % 15 === 0) { still = Math.hypot(y.x - from[0], y.z - from[1]) < 0.3 && !y.air ? still + 0.5 : 0; from = [y.x, y.z]; if (still > stuck) { stuck = still; where = `${r} ${b} way ${a}: ${y.x.toFixed(1)},${y.z.toFixed(1)}`; } } }
  }
  assert.ok(stuck <= 1, `stood ${stuck} s (${where})`);
  y.stop(); Object.assign(y, { x: 0, z: 10, y: 0, air: 0, v: 0 }); y.pull(1, 0, 1); go(y, cam, 1); const a = y.a, x = y.x; y.pull(1, 0, 0); y.step(DT);
  assert.ok(Math.abs(y.a - a) < 0.2 && Math.abs(y.x - x) < 0.5, "no jump");
});
Object.keys(S.toys).forEach((kind, n) => [0, 1].forEach((shape) => test(`${kind} ${shape ? "standing" : "driving"} collects ten stars with pulls only`, () => {
  const { y, cam, seen } = yardFor(kind, shape, n * 10 + shape + 3); let time = 0;
  const to = (x, z) => { const d = Math.hypot(x - y.x, z - y.z) || 1; y.pull((x - y.x) / d, (z - y.z) / d, 1); };
  for (const s of y.stars.slice()) for (let tries = 0; !s.gone && tries < 6; tries++) {
    let over = s.y > 2 ? 0 : 1; // A star in the air: first behind the ramp, then straight over it.
    for (let t = 0; t < 12 && !s.gone; t += DT, time += DT) { if (!over && Math.hypot(y.x, y.z - 16.5) < 2) over = 1; if (s.y > 2) over ? to(0, -20) : to(0, 16.5); else to(s.x, s.z); y.step(DT); y.camera(cam, 0.6, DT); if (s.y > 2 && y.z < -10) break; }
  }
  assert.equal(seen.filter((x) => x === "star").length, 10, `${seen}`);
})));
// The camera follows him: however long and wherever he pulls, the toy stays in the picture, on every size.
Object.keys(S.toys).forEach((kind) => [0, 1].forEach((shape) => test(`${kind} ${shape ? "standing" : "driving"}: pulled about, he never leaves the picture`, () => {
  for (const [w, h] of [[390, 664], [844, 340], [820, 1180], [1180, 820]]) {
    const { y, cam } = yardFor(kind, shape); let low = 999, where = "";
    const see = (what) => { y.step(DT); y.camera(cam, w / h, DT); const p = at(y, cam), x = ((p.x + 1) / 2) * w, v = ((1 - p.y) / 2) * h, room = Math.min(x, w - x, v, h - v); if (room < low) { low = room; where = `${what} ${Math.round(x)},${Math.round(v)}`; } };
    y.camera(cam, w / h, 1);
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { y.pull(dx, dz, 1); for (let i = 0; i < 150; i++) see("way"); }
    for (let i = 0; i < 300; i++) { y.pull(Math.cos(i * 0.08), Math.sin(i * 0.08), 1); see("circles"); }
    for (let n = 0; n < 50; n++) { const a = n * 2.4; for (let i = 0; i < 30; i++) { y.pull(Math.cos(a + (i % 2) * 0.1), Math.sin(a + (i % 2) * 0.1), 1); see("wobble"); } }
    assert.ok(low >= 30, `${w}x${h}: ${Math.round(low)} points (${where})`);
  }
})));
