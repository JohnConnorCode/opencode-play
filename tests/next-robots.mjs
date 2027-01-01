/* Every robot: the same joints, sound numbers in every pull position, feet on the ground, limits held, and every trick ends and leaves him as he was.
   node --test tests/next-robots.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { Robot } from "../next/engine/robot.js";
import { ROBOTS } from "../next/robots/all.js";
import { Body } from "../next/engine/body.js";
import { Box3, Matrix4, MeshBasicMaterial, Vector3 } from "../next/engine/three.js";

const dir = path.resolve(import.meta.dirname, "../next/robots"), PULLS = ["legs", "armL", "armR", "head"];
const robots = [];
for (const file of readdirSync(dir).filter((f) => f.endsWith(".js") && f !== "extras.js" && f !== "all.js")) {
  const module = await import(path.join(dir, file));
  robots.push({ id: file.slice(0, -3), file: path.join(dir, file), module, spec: module.default });
}
const JOINTS = ["body", "head", "eyeL", "eyeR", ...["shoulder", "elbow", "hand", "fingers", "thumb", "hip", "knee", "foot", "wheel1"].flatMap((n) => [n + "L", n + "R"])];
const set = (r, t) => { Object.assign(r.t, Object.fromEntries(PULLS.map((p) => [p, 0])), t); r.shape(); };
const all = (k) => Object.fromEntries(PULLS.map((p) => [p, k])), still = () => ({ air: 0, up: 0, trick: true, busy: true, lean: [{ to: 0, x: 0 }, { to: 0, x: 0 }], squat: { to: 0, x: 0 }, j: {} }); // still: a body that does nothing.
const meshes = (r) => { const out = []; r.group.traverse((m) => m.isMesh && out.push(m)); return out; };
const lowest = (r) => { r.group.updateMatrixWorld(true); const b = new Box3(); for (const m of meshes(r)) b.expandByObject(m, true); return b.min.y; };
const sound = (r, where) => { for (const [n, o] of Object.entries(r.nodes)) for (const x of [...o.position, ...o.quaternion.toArray(), ...o.scale]) assert.ok(Number.isFinite(x), `${where}: ${n}`); assert.ok(Number.isFinite(r.lift), where + ": lift"); };

// Which part's points lie deeper than this (in metres) inside a box or a can of another that it is not joined to: "a>b" → how many.
function inside(r, spec, by) {
  r.group.updateMatrixWorld(true);
  const parts = [], out = new Map(), v = new Vector3();
  for (const [node, n] of Object.entries(spec.nodes)) {
    const src = n.like ? spec.nodes[n.like] : n, part = n.own || src.part; if (!part) continue;
    const back = new Matrix4().makeTranslation(...(n.own ? [0, 0, 0] : src.from.map((a) => -a)));
    if (n.like) back.premultiply(new Matrix4().makeScale(-1, 1, 1));
    if (n.back) back.premultiply(new Matrix4().makeRotationY(Math.PI));
    for (const piece of part.pieces) {
      const m = r.nodes[node].matrixWorld.clone().multiply(back.clone().multiply(piece.m)), at = piece.shape.attributes.position, points = [], box = new Box3();
      for (let k = 0; k < at.count; k += 3) { points.push(new Vector3().fromBufferAttribute(at, k).applyMatrix4(m)); box.expandByPoint(points.at(-1)); }
      parts.push({ node, inverse: m.invert(), solid: piece.shape.solid, points, box });
    }
  }
  const deep = (p, s) => {
    v.copy(p); const mid = s.mid || [0, 0, 0]; v.x -= mid[0]; v.y -= mid[1]; v.z -= mid[2];
    if (s.box) return Math.min(s.box[0] - Math.abs(v.x), s.box[1] - Math.abs(v.y), s.box[2] - Math.abs(v.z));
    const q = Math.hypot(v.x, v.z); return Math.min(s.tube[0] - q, s.tube[1] - Math.abs(v.y), s.hole > 0 ? q - s.hole : 9);
  };
  const local = new Vector3();
  for (const a of parts) for (const b of parts) {
    if (a.node === b.node || !b.solid || !a.box.intersectsBox(b.box) || spec.nodes[a.node].up === b.node || spec.nodes[b.node].up === a.node) continue;
    for (const p of a.points) if (deep(local.copy(p).applyMatrix4(b.inverse), b.solid) > by) out.set(`${a.node}>${b.node}`, (out.get(`${a.node}>${b.node}`) || 0) + 1);
  }
  return out;
}

test("all.js knows every robot, each by its own name", () => {
  assert.deepEqual(Object.keys(ROBOTS).sort(), robots.map((r) => r.id).sort());
  for (const r of robots) assert.equal(r.spec.id, r.id);
});

for (const { id, file, module, spec } of robots) {
  test(`${id}: the same joints as the others, his pulls, and what the games ask for`, () => {
    for (const n of JOINTS) assert.ok(spec.nodes[n], n);
    assert.deepEqual(spec.pulls, PULLS); assert.equal(spec.stand, "legs"); assert.equal(spec.mid.length, 2);
    for (const p of PULLS) assert.ok(spec.feel[p].far > 0, "feel " + p);
    for (const g of spec.grips) assert.ok(spec.nodes[g.node] && PULLS.includes(g.pull) && g.r > 0, "grip " + g.node);
    for (const f of spec.feet) assert.ok(spec.nodes[f.node], "foot " + f.node);
    assert.ok(spec.nodes[spec.stars.node] && spec.stars.size > 0); assert.equal(spec.stars.at.length, 3);
    assert.ok(spec.gifts.length && spec.coat.length === 2); for (const k of ["star", "hot", "siren"]) assert.ok(spec.lines[k], "line " + k);
    assert.ok(module.PAINT);
  });

  test(`${id}: within the limits (66,000 triangles, 32 parts, 34 KB, built under 60 ms)`, () => {
    new Robot(spec); // The first one warms the engine.
    let best = Infinity, r;
    for (let i = 0; i < 3; i++) { const t = performance.now(); r = new Robot(spec); best = Math.min(best, performance.now() - t); }
    const list = meshes(r), tris = list.reduce((n, m) => n + m.geometry.index.count / 3, 0);
    assert.ok(tris <= 66000, "triangles " + tris);
    assert.ok(list.length <= (id === "gus" ? 34 : 32), "parts " + list.length);
    if (id !== "gus") assert.ok(statSync(file).size < 34 * 1024, "bytes " + statSync(file).size);
    assert.ok(best < 60, "ms " + Math.round(best));
  });

  test(`${id}: no broken numbers in any pull position, and always on the ground, never in it`, () => {
    const r = new Robot(spec);
    for (const p of PULLS) for (const rest of [0, 1]) for (let i = 0; i <= 20; i++) {
      set(r, { ...all(rest), [p]: i / 20 }); spec.idle?.(r, still(), 1 / 60, 0); r.shape(); sound(r, `${p} ${i / 20} rest ${rest}`);
      const low = lowest(r); assert.ok(low > -0.08 && low < 0.08, `${p} ${i / 20} rest ${rest}: lowest ${low.toFixed(3)}`);
    }
    for (const g of meshes(r)) for (const x of g.geometry.attributes.position.array) assert.ok(Number.isFinite(x), g.node);
  });

  // Pulled one part at a time, in any order, he is never left with one part resting inside another: whatever touches in a half made vehicle also touches in him whole, or in the whole vehicle.
  test(`${id}: no part rests inside another, whichever of his parts are pulled`, () => {
    const r = new Robot(spec), found = (mask, by = 0.07) => { set(r, Object.fromEntries(PULLS.map((p, i) => [p, (mask >> i) & 1]))); spec.idle?.(r, still(), 1 / 60, 0); r.shape(); return inside(r, spec, by); };
    const known = new Set([...found(0, 0.02).keys(), ...found(15, 0.02).keys()]);
    for (let mask = 1; mask < 15; mask++) assert.deepEqual([...found(mask)].filter(([k, n]) => n > 2 && !known.has(k)).map(([k]) => k), [], PULLS.filter((_, i) => (mask >> i) & 1).join(" + "));
  });

  // Gus has no tricks of his own; the others have two or more.
  if (spec.tricks) test(`${id}: every trick runs to its end and leaves him as he was`, async () => {
    assert.ok(Object.keys(spec.tricks).length >= 2); assert.equal(spec.tricks, module.tricks); assert.equal(spec.wear, module.wear);
    const r = new Robot(spec), DT = 1 / 60, v = new Vector3();
    let body, lows = 0;
    const step = () => { body.step(DT, 0); r.shape(); sound(r, "trick"); };
    const film = {
      wait: async (s) => { for (let i = 0; i < s / DT; i++) step(); },
      play: async (s, f, ease = (t) => t) => { const n = Math.ceil(s / DT); for (let i = 1; i <= n; i++) { f(ease(i / n)); step(); } },
    };
    body = new Body(r, film); body.next = 1e9;
    set(r, all(1));
    const rest = async () => { await film.wait(5); r.group.updateMatrixWorld(true); return Object.values(r.nodes).flatMap((o) => [...o.getWorldPosition(v).toArray(), ...o.quaternion.toArray()]); };
    const played = [], stage = { jolt() {} }, bits = new Proxy({}, { get: () => () => {} });
    const sounds = { play: (n) => played.push(n), loop: (n) => (played.push(n), { set() {}, stop() { lows++; } }), say: async () => true, ready: async () => {} };
    body.pose(); const before = await rest();
    for (const [name, trick] of Object.entries(spec.tricks)) {
      await trick(body, { sound: sounds, film, stage, bits });
      assert.equal(body.busy, false, name + " still busy"); assert.equal(body.aloft ?? null, null, name + " still up");
      const after = await rest();
      const off = Math.max(...after.map((x, i) => Math.abs(x - before[i])));
      assert.ok(off < 0.02, `${name} left him ${off.toFixed(3)} off`);
      assert.ok(played.length, name + " is silent");
    }
    // A trick that is broken off leaves nothing hanging either.
    for (const trick of Object.values(spec.tricks)) {
      let calls = 0;
      await trick(body, { sound: sounds, stage, bits, film: { wait: async (s) => { await film.wait(s); if (++calls === 1) body.stop(); }, play: async (s, f) => { await film.play(s / 2, f); if (++calls === 1) body.stop(); } } });
      body.stop(); const after = await rest();
      assert.ok(Math.max(...after.map((x, i) => Math.abs(x - before[i]))) < 0.02, "broken off");
    }
  });

  if (spec.wear) test(`${id}: room for a hat, two lamps and twelve stickers`, () => {
    const w = spec.wear;
    assert.equal(w.hat.length, 3); assert.equal(w.siren.length, 2); for (const l of w.siren) assert.ok(spec.nodes[l.node] && l.at.length === 3, "siren");
    assert.equal(w.spots.length, 12);
    for (const [node, at, normal] of w.spots) assert.ok(spec.nodes[node] && at.length === 3 && normal.length === 3, node);
  });
}

// In the workshop, on phone and iPad: through every pull, his cheer too, no more than a tenth of him is ever beyond an edge (tests/plays/robot-whole.mjs).
const whole = (who, size) => new Promise((yes) => execFile(process.execPath, ["scripts/play.mjs", "next/games/workshop.js", "tests/plays/robot-whole.mjs", path.join(os.tmpdir(), "next-robots"), ...size.split(" ")], { cwd: path.join(dir, "../.."), env: { ...process.env, SEED: "1", WHO: who }, maxBuffer: 1 << 26 }, (_, text) => yes(text)));
for (const { id } of robots) for (const size of ["390 664", "820 1180", "1180 820"]) test(`${id}: stays in the picture through every pull (${size.replace(" ", " × ")})`, async () => {
  const text = await whole(id, size), told = text.match(/WHOLE (\{.*\})/);
  assert.ok(told && !/FAILED/.test(text), text.slice(-700));
  const { share, how, when } = JSON.parse(told[1]);
  assert.ok(share <= 0.1, `${share} beyond the ${how} edge, ${when}`);
});

// Played by hand, on the phone: which part can he pull, a half pull, a moved limb, half a vehicle and turning (workshop-pull.mjs), and eyes and mouth free under all he wears and holds (robot-face.mjs).
const playRobot = (name, who, size) => new Promise((yes) => execFile(process.execPath, ["scripts/play.mjs", "next/games/workshop.js", name === "face" ? "tests/plays/robot-face.mjs" : `tests/plays/workshop-${name}.mjs`, path.join(os.tmpdir(), "next-robots"), ...size.split(" ")], { env: { ...process.env, WHO: who, SEED: "1" }, maxBuffer: 1 << 24 }, (e, out, err) => yes(out + err)));
for (const { id } of robots) {
  test(`${id}: a part shows that it can be pulled, none is left halfway, half a vehicle waits for him, and he turns back`, async () => {
    const text = await playRobot("pull", id, "390 664"), told = text.match(/KIND (\{.*\})/);
    assert.ok(told && !/FAILED/.test(text), text.slice(-700));
    assert.deepEqual(JSON.parse(told[1]).bad, []);
  });
  for (const size of ["390 664", "820 1180"]) test(`${id}: a drag that starts anywhere on the vehicle pulls a part and never turns him (${size.replace(" ", " × ")})`, async () => {
    const text = await playRobot("grid", id, size), told = text.match(/GRID \S+ \S+ (\{.*\})/);
    assert.ok(told && !/FAILED/.test(text), text.slice(-700));
    const { on, pull, turn } = JSON.parse(told[1]);
    assert.ok(on > 40 && pull >= on * 0.95 && turn === 0, told[1]);
  });
  for (const size of ["390 664", "1180 820"]) test(`${id}: eyes and mouth stay free under his hat, what lands on his head and what he holds (${size.replace(" ", " × ")})`, async () => {
    const text = await playRobot("face", id, size), told = text.match(/FACE (\[.*\])/);
    assert.ok(told && !/FAILED/.test(text), text.slice(-700));
    assert.deepEqual(JSON.parse(told[1]), []);
  });
}

test("while he drives he is one piece and his wheels: rest(true), and rest(false) gives him his parts back", () => {
  const paint = { solid: new MeshBasicMaterial(), glass: new MeshBasicMaterial() };
  for (const { id, spec } of robots) {
    const r = new Robot(spec, paint), seen = () => meshes(r).filter((m) => m.layers.mask && m.material === paint.solid), points = () => seen().reduce((s, m) => s + m.geometry.attributes.position.count, 0);
    set(r, all(0)); const own = seen().length, was = points(), low = lowest(r);
    r.rest(true); r.rest(true);
    const wheels = Object.values(spec.nodes).filter((n) => n.wheel).length;
    assert.ok(seen().length <= wheels + 1 && seen().length < own, `${id}: ${seen().length} of ${own}`);
    assert.equal(points(), was, `${id}: nothing lost or twice`);
    assert.ok(Math.abs(lowest(r) - low) < 1e-3, `${id}: stands as before`);
    r.rest(false); r.rest(false);
    assert.equal(seen().length, own, id);
    assert.equal(points(), was, id);
  }
});
