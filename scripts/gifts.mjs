/* The twenty gifts in numbers, without a picture:  node scripts/gifts.mjs [name]
   Every line that begins with "NO" has to be repaired. The last line says "all good" or how many. */
import fs from "node:fs";
import { Box3, Vector3 } from "../next/engine/three.js";
import { Part } from "../next/engine/shape.js";
import { Rig } from "../next/engine/rig.js";
const LIMITS = { bytes: 50000, triangles: 3200, together: 45000, meshes: 3, acts: 1.8 };
const WHERE = { hill: { wide: 1.05, high: 2.6, foot: [-0.46, -0.33] }, beach: { wide: 0.75, high: 2.6, foot: [-0.5, -0.38] }, sea: { wide: 0.95, high: 2.6, foot: [-0.3, 0.01] } };
const NAMES = "Ladybird,Tulips,Tree,Dinosaur,Windmill,Frog,Ducks,Lamp,Flag,Rainbow,Dog,Bird,Balloon,Mushrooms,Letterbox,Apple tree,Kite,Digger,Rocket,Egg".split(",");
const PLACE = "hill,hill,hill,hill,beach,sea,sea,beach,beach,hill,hill,hill,beach,hill,beach,hill,beach,beach,beach,hill".split(",");
const file = new URL("../next/models/gifts.js", import.meta.url), only = process.argv[2], bad = [], f = (x, n = 2) => +x.toFixed(n), V = new Vector3();
let pieces = [];
const build = Part.prototype.build;
Part.prototype.build = function (from, shade) { for (const p of this.pieces) pieces.push({ g: p.shape, m: p.m }); return build.call(this, from, shade); };
const gifts = (await import(file)).default;
const bytes = fs.statSync(file).size; if (bytes > LIMITS.bytes) bad.push(`${bytes} bytes (at most ${LIMITS.bytes})`);
if (gifts.map((g) => g.name).join() !== NAMES.join() || gifts.map((g) => g.where).join() !== PLACE.join()) bad.push("names, order or places are not as ordered");
let together = 0;
for (const gift of gifts) {
  if (only && gift.name !== only) continue;
  const no = (t) => bad.push(`${gift.name}: ${t}`), W = WHERE[gift.where];
  pieces = []; const rig = new Rig(gift.spec()), mine = pieces.slice(), meshes = []; rig.group.traverse((o) => o.isMesh && meshes.push(o));
  const sound = [], at3 = (p) => { if (!p?.every?.(Number.isFinite)) no("a puff needs [x, y, z]"); }, k = { play: (n) => { if (!fs.existsSync(new URL(`../next/sounds/${n}.mp3`, import.meta.url))) no("no sound " + n); sound.push(n); }, puff: at3, spark: at3, calm: false };
  const it = gift.live(rig, k);
  const tris = meshes.reduce((n, m) => n + m.geometry.index.count / 3, 0); together += tris;
  if (tris > LIMITS.triangles) no(`${tris} triangles (at most ${LIMITS.triangles}): ${meshes.map((m) => m.node + " " + m.geometry.index.count / 3).join(", ")}`);
  if (meshes.length > LIMITS.meshes) no(`${meshes.length} meshes`);
  const reach = () => { let r = 0, y0 = 9, y1 = -9, wrong = 0; rig.group.updateMatrixWorld(true); for (const m of meshes) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (!Number.isFinite(V.x + V.y + V.z)) wrong++; if (V.y > -0.6) r = Math.max(r, Math.hypot(V.x, V.z)); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y); } } return { r, y0, y1, wrong }; };
  const still = reach();
  if (still.r > W.wide) no(`reaches ${f(still.r)} from its middle (at most ${W.wide})`);
  if (still.y1 > W.high) no(`${f(still.y1)} high (at most ${W.high})`);
  if (still.y0 < W.foot[0] || still.y0 > W.foot[1]) no(`its foot is at ${f(still.y0)} (${W.foot[0]} … ${W.foot[1]})`);
  let inside = 0; for (const m of meshes) { const g = m.geometry, p = g.attributes.position.array, q = g.attributes.normal.array, x = g.index.array; for (let i = 0; i < x.length; i += 3) { const [a, b, c] = [x[i] * 3, x[i + 1] * 3, x[i + 2] * 3], u = [0, 1, 2].map((j) => p[b + j] - p[a + j]), v = [0, 1, 2].map((j) => p[c + j] - p[a + j]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...w); if (l > 1e-8 && [0, 1, 2].reduce((s, j) => s + (w[j] / l) * (q[a + j] + q[b + j] + q[c + j]), 0) < -0.3) inside++; } }
  if (inside > 40) no(`${inside} triangles inside out`);
  // A piece that touches no other and does not reach the ground hangs in the air.
  const boxes = mine.map(({ g, m }) => { g.boundingBox || g.computeBoundingBox(); return g.boundingBox.clone().applyMatrix4(m); });
  const lone = boxes.filter((b, i) => b.min.y > 0.03 && !boxes.some((o, j) => j !== i && o.intersectsBox(new Box3().copy(b).expandByScalar(0.03))));
  if (lone.length) no(`${lone.length} pieces touch nothing: ${lone.slice(0, 3).map((b) => b.getCenter(new Vector3()).toArray().map((x) => f(x)).join(" ")).join(" | ")}`);
  const pose = () => meshes.flatMap((m) => { m.updateWorldMatrix(true, false); const e = m.matrixWorld.elements; return [12, 13, 14, 0, 1, 2, 4, 5, 6, 8, 9, 10].map((i) => e[i]); }), far = (a, b) => a.reduce((n, v, i) => Math.max(n, Math.abs(v - b[i])), 0);
  const run = (seconds, near = 1) => { for (let i = 0; i < seconds * 60; i++) it.step(1 / 60, near); };
  // How fast it moves when nobody touches it and it is not doing its thing (far away it never starts by itself).
  run(1, 0.25); let quick = 0, before = pose(); for (let i = 0; i < 30; i++) { run(0.1, 0.25); const now = pose(); quick = Math.max(quick, far(before, now)); before = now; }
  run(1); let alive = 0; const rest = pose(); for (let i = 0; i < 40; i++) { run(0.1); alive = Math.max(alive, far(rest, pose())); }
  if (alive < 0.004) no("does not move by itself");
  let idle = 0; for (let i = 0; i < 4; i++) { sound.length = 0; run(0.1, 0.25); }
  const touched = () => { run(3, 0.25); sound.length = 0; const was = pose(); it.touch(); const heard = sound.length; run(0.1, 0.25); const soon = far(was, pose()); let big = soon, last = was, end = 0, r = 0, y = 0; before = pose();
    for (let i = 0; i < 40; i++) { run(0.1, 0.25); const now = pose(); big = Math.max(big, far(was, now)); if (far(before, now) > Math.max(0.05, quick * 1.5)) end = 0.2 + i * 0.1; before = now; if (i % 3 === 0) { const n = reach(); r = Math.max(r, n.r); y = Math.max(y, n.y1); if (n.wrong) no("a point is lost (NaN)"); } }
    return { heard, soon, big, end, r, y, sounds: sound.slice() }; };
  for (let round = 0; round < 3; round++) {
    const t = touched(); idle = Math.max(idle, t.end);
    if (!t.heard) no("no sound at once");
    if (t.soon < 0.004) no(`after a tenth of a second moved only ${f(t.soon, 3)}`);
    if (t.big < 0.08) no(`its little thing is too small: ${f(t.big)}`);
    if (t.end > LIMITS.acts + 0.3) no(`at rest only after ${f(t.end, 1)} s`);
    if (t.sounds.length > 3) no(`${t.sounds.length} sounds in one go`);
    if (t.r > W.wide + 0.4 || t.y > W.high + 0.4) no(`touched it reaches ${f(t.r)} wide and ${f(t.y)} high`);
  }
  run(3); let seed = 5; const any = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 60; i++) { it.touch(); run(any() * 0.4, any()); } run(6, 0.25);
  const end = reach(); if (end.wrong) no("NaN after 60 wild touches"); if (end.r > W.wide + 0.2 || end.y1 > W.high + 0.2) no(`after 60 wild touches it stands ${f(end.r)} wide and ${f(end.y1)} high`);
  console.log(`${gift.name.padEnd(11)} ${String(tris).padStart(4)} tris  ${meshes.length} meshes  r ${f(still.r)}  y ${f(still.y0)} … ${f(still.y1)}  rest ${f(idle, 1)} s`);
}
if (!only && together > LIMITS.together) bad.push(`${together} triangles together (at most ${LIMITS.together})`);
console.log(`${together} triangles, ${bytes} bytes`);
for (const l of bad) console.log("NO  " + l);
console.log(bad.length ? `${bad.length} to repair` : "all good"); process.exit(bad.length ? 1 : 0);
