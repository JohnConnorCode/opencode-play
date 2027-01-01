/* What grows and lives, in numbers, without a picture:  node scripts/nature.mjs
   For every kind and three seeds: triangles, time, size, broken points, faces inside out, pieces that touch nothing, what goes into the ground.
   For every living thing: a touch gives sound and movement within a tenth of a second, and it comes to rest. One line each, then "all good" or what to repair. */
import { Vector3 } from "../next/engine/three.js";
import { Part } from "../next/engine/shape.js";
import { C } from "../next/engine/colors.js";
import { Rig } from "../next/engine/rig.js";
import * as N from "../next/engine/nature.js";
import * as L from "../next/engine/life.js";

const bad = [], f = (x, n = 2) => +x.toFixed(n), SEEDS = [0, 1, 2];
function inside(g) {
  const p = g.attributes.position.array, q = g.attributes.normal.array, x = g.index.array; let n = 0;
  for (let i = 0; i < x.length; i += 3) { const [a, b, c] = [x[i] * 3, x[i + 1] * 3, x[i + 2] * 3], u = [0, 1, 2].map((j) => p[b + j] - p[a + j]), v = [0, 1, 2].map((j) => p[c + j] - p[a + j]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...w); if (l > 1e-8 && [0, 1, 2].reduce((s, j) => s + (w[j] / l) * (q[a + j] + q[b + j] + q[c + j]), 0) < -0.3) n++; }
  return n;
}
const broken = (g) => Object.values(g.attributes).some((a) => a.array.some((v) => !Number.isFinite(v)));
function lone(part) {
  const boxes = part.pieces.map(({ shape, m }) => { shape.computeBoundingBox(); return shape.boundingBox.clone().applyMatrix4(m); });
  return boxes.length < 2 ? 0 : boxes.filter((b, i) => { const w = b.clone().expandByScalar(0.03); return !boxes.some((o, j) => j !== i && o.intersectsBox(w)); }).length;
}

/** make(seed) → Part. most: triangles at most. */
function plant(name, make, most, { ground = true } = {}) {
  let tris = 0, ms = 0, wide = 0, high = 0, low = 9, out = 0, alone = 0, draws = new Set(); const why = new Set();
  for (const seed of SEEDS) {
    make(seed).build();
    const t0 = performance.now(), part = make(seed), g = part.build(); ms = Math.max(ms, performance.now() - t0);
    const b = g.boundingBox; tris = Math.max(tris, g.index.count / 3); wide = Math.max(wide, b.max.x - b.min.x, b.max.z - b.min.z); high = Math.max(high, b.max.y); low = Math.min(low, b.min.y);
    if (broken(g)) why.add("a point is not a number"); out += inside(g); alone += lone(part); draws.add(["position", "color"].map((a) => g.attributes[a].array.reduce((s, v, i) => s + v * ((i % 97) + 1), 0).toFixed(2)).join() + g.index.count);
    if (ground && b.min.y > 0.03) why.add(`seed ${seed} hangs ${f(b.min.y)} above the ground`);
  }
  if (tris > most) why.add(`${tris} triangles, at most ${most}`);
  if (low < -0.3) why.add(`goes ${f(low)} into the ground`);
  if (out > 8) why.add(`${out} triangles inside out`);
  if (alone) why.add(`${alone} pieces touch nothing`);
  if (draws.size < 3) why.add("another seed gives the same plant");
  console.log(`${name.padEnd(14)} ${String(tris).padStart(5)} tri  ${String(f(ms, 1)).padStart(5)} ms  ${f(wide)} wide  ${f(low)}…${f(high)} high${out ? `  ${out} inside out` : ""}`);
  for (const w of why) bad.push(`${name}: ${w}`);
}
for (const kind of N.KINDS) {
  plant(kind, (seed) => N.tree({ kind, seed }), 5900); // Round, with a leaf wherever he looks. Measured on December 24, 2026: a screen may have five times as many triangles as we thought before a picture comes late.
  plant(kind + " far", (seed) => N.tree({ kind, seed, far: true }), 1750);
  // The wind: still at the foot, about 0.6 at the tips, and the same after the tree was moved.
  const a = N.tree({ kind, seed: 1 }).build(), b = new Part().join(N.tree({ kind, seed: 1 }), [3, 1, -2], [0, 70, 0], 0.5).build(), p = a.attributes.position.array, s = a.attributes.look.array;
  let foot = 0, tip = 0, moved = 0;
  for (let i = 0; i < p.length / 3; i++) { if (s[i * 4 + 1] < 7.5 || s[i * 4 + 1] > 9) continue; if (p[i * 3 + 1] < 0.3) foot = Math.max(foot, s[i * 4 + 2]); tip = Math.max(tip, s[i * 4 + 2]); moved = Math.max(moved, Math.abs(s[i * 4 + 2] - b.attributes.look.array[i * 4 + 2])); }
  if (foot > 0.02 || tip < 0.4 || tip > 0.66 || moved > 1e-6) bad.push(`${kind}: wind ${f(foot)} at the foot, ${f(tip)} at the tips, ${f(moved, 4)} other after a move`);
}
for (const kind of N.KINDS) if (kind !== "palm") plant(kind + " snow", (seed) => N.tree({ kind, seed, snow: true }), 5900);
for (const name of ["bush", "hedge", "stone"]) plant(name + " snow", (seed) => N[name]({ seed, snow: true }), 5600);
plant("bush", (seed) => N.bush({ seed }), 3000);
plant("hedge", (seed) => N.hedge({ seed }), 5600);
plant("stone", (seed) => N.stone({ seed }), 600);
plant("rocks", (seed) => N.rocks({ seed }), 1700);
plant("log", (seed) => N.log({ seed }), 1100);
plant("stump", (seed) => N.stump({ seed }), 1000);
plant("mushroom", (seed) => N.mushroom({ seed }), 1200);
for (const kind of ["daisy", "tulip", "bell"]) plant(kind, (seed) => N.flower({ kind, seed }), 800);
plant("reeds", (seed) => N.reeds({ seed }), 1000);
plant("fence", (seed) => N.fence({ seed }), 1100);
plant("lantern", (seed) => N.lantern({ seed }), 1400);
plant("tuft", (seed) => N.tuft({ seed }), 60);
plant("own crown", (seed) => {
  const p = new Part(), r = N.chance(seed), blobs = [[0, 4.9, -0.4, 1.95], [-2, 4, -0.1, 1.55], [2, 4.1, -0.2, 1.55], [-1.2, 5.6, -1, 1.35], [1.2, 5.6, -0.9, 1.3], [0.1, 3.5, -1.2, 1.7]].map((b) => [...b, 1, C.leaf]);
  N.lay(p, N.pipe([[0, 0, 0], [0.2, 2, 0], [0, 4, -0.4]], 0.6, 0.3, 12), C.bark); N.lay(p, N.roots(), C.bark, N.at([0, 0, 0], [0, 0, 0], 0.6));
  N.crown(p, r, blobs, { lumps: 22, wind: N.windy(2, 6.9, 3.4), long: 0.42, greens: [C.leaf2, C.leaf3, C.grass2], up: -1 });
  return p;
}, 14000);
plant("cloud", (seed) => L.cloud({ seed }), 2400, { ground: false });
{
  const t = performance.now(), list = N.scatter({ many: 400, seed: 3, far: 0.15 }); let near = 9;
  for (let i = 0; i < list.length; i++) for (let j = 0; j < i; j++) near = Math.min(near, Math.hypot(list[i][0] - list[j][0], list[i][1] - list[j][1]));
  console.log(`scatter        ${list.length} places  ${f(performance.now() - t, 1)} ms  nearest ${f(near)}`);
  if (list.length < 200 || near < 0.15) bad.push("scatter: too few places or too near");
}

// The living things.
for (const [name, it] of Object.entries(L.LIVING)) {
  const sound = [], k = { play: (n) => sound.push(n), puff: (p) => { if (!p.every(Number.isFinite)) throw Error("puff"); }, spark: () => {}, calm: false };
  const t0 = performance.now(), rig = new Rig(it.spec()), ms = performance.now() - t0, live = it.live(rig, k), meshes = [];
  rig.group.traverse((o) => o.isMesh && meshes.push(o));
  let tris = 0, out = 0; const why = new Set();
  for (const m of meshes) { tris += m.geometry.index.count / 3; out += inside(m.geometry); if (broken(m.geometry)) why.add("a point is not a number"); }
  const most = name === "whale" ? 4400 : 3700;
  if (tris > most) why.add(`${tris} triangles, at most ${most}`);
  if (meshes.length < 2 || meshes.length > 4) why.add(`${meshes.length} meshes, 2 to 4`);
  if (out > 8) why.add(`${out} triangles inside out`);
  const pose = () => { rig.group.updateMatrixWorld(true); return meshes.flatMap((m) => { const e = m.matrixWorld.elements; return [12, 13, 14, 0, 1, 2, 4, 5, 6].map((i) => e[i]); }); }, far = (a, b) => a.reduce((n, v, i) => Math.max(n, Math.abs(v - b[i])), 0);
  const run = (s) => { for (let i = 0; i < Math.round(s * 60); i++) live.step(1 / 60, 1); };
  const busy = (s) => { let most = 0, was = pose(); for (let i = 0; i < s * 10; i++) { run(0.1); const now = pose(); most = Math.max(most, far(was, now)); was = now; } return most; };
  run(1); const idle = busy(6), home = pose(); if (idle < 0.004) why.add("does nothing by itself");
  sound.length = 0; const was = pose(); live.touch(); const heard = sound[0]; run(0.1); const soon = far(was, pose()); let big = soon; for (let i = 0; i < 25; i++) { run(0.1); big = Math.max(big, far(was, pose())); }
  if (!heard) why.add("no sound at once");
  if (soon < 0.004 || big < 0.05) why.add(`barely answers: ${f(soon, 3)} after a tenth, ${f(big)} at most`);
  run(4); const after = busy(3); if (after > idle * 1.6 + 0.05) why.add(`does not come to rest: ${f(after)} against ${f(idle)}`);
  for (let i = 0; i < 40; i++) { live.touch(); run((i % 7) * 0.07); } run(9); const end = far(home.filter((_, i) => i % 9 < 3), pose().filter((_, i) => i % 9 < 3)); if (!Number.isFinite(end) || end > 1.3 || pose().some((v) => !Number.isFinite(v))) why.add(`after 40 touches it ends ${f(end)} away`);
  let slow = 0; for (let i = 0; i < 300; i++) { const t = performance.now(); live.step(1 / 60, 1); slow = Math.max(slow, performance.now() - t); }
  if (slow > 6) why.add(`a slow moment: ${f(slow)} ms`);
  console.log(`${name.padEnd(14)} ${String(tris).padStart(5)} tri  ${String(f(ms, 1)).padStart(5)} ms  ${meshes.length} meshes  touch: ${heard}, ${f(soon, 3)} → ${f(big)}${out ? `  ${out} inside out` : ""}`);
  for (const w of why) bad.push(`${name}: ${w}`);
}
// The bird's own way through the air.
{
  const rig = new Rig(L.bird.spec()), live = L.bird.live(rig, { play() {}, puff() {}, spark() {} }), to = new Vector3(2, 1, -1);
  live.fly([0, 0, 0], to.toArray(), 1.5); let top = 0; for (let i = 0; i < 150; i++) { live.step(1 / 60, 1); top = Math.max(top, rig.group.position.y); }
  if (rig.group.position.distanceTo(to) > 1e-3 || top < 1.2) bad.push("bird: does not fly in an arc to where it was sent");
}
for (const l of bad) console.log("NO  " + l);
console.log(bad.length ? `${bad.length} to repair` : "all good");
process.exit(bad.length ? 1 : 0);
