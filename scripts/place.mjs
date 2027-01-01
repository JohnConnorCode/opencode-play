/* A place of his world in numbers, without a picture:  node scripts/place.mjs train
   And as pictures, when this Mac may draw (ask first: node ~/.claude/backlogs/may-look.mjs):  node scripts/place.mjs train out.png [size]
   What must hold stands in LIMITS. Every line that begins with "NO" has to be repaired; "look" is worth a look. */
import fs from "node:fs";
import { Box3, Group, Matrix4, PerspectiveCamera, Scene, Vector3 } from "../next/engine/three.js";
import { Part } from "../next/engine/shape.js";
import { Rig } from "../next/engine/rig.js";
import { C } from "../next/engine/colors.js";
export const LIMITS = { bytes: 22000, triangles: 26000, meshes: 10, build: 45, wide: 2.2, high: 5.2, acts: 3.2 };
const [id, out, size = "420"] = process.argv.slice(2), file = new URL(`../next/models/${id}.js`, import.meta.url), bad = [], look = [], say = (ok, text) => (ok ? console.log("ok  " + text) : bad.push(text)), f = (x, n = 2) => +x.toFixed(n);

// Every piece as it is laid down: for finding what hangs in the air and what is too thin to be seen.
const pieces = [], build = Part.prototype.build;
Part.prototype.build = function (from, shade) { for (const p of this.pieces) pieces.push({ g: p.shape, m: p.m, paint: p.paint }); return build.call(this, from, shade); };
const place = (await import(file)).default, t0 = performance.now(), rig = new Rig(place.spec()), first = performance.now() - t0; Part.prototype.build = build;
const bytes = fs.statSync(file).size, meshes = []; rig.group.updateMatrixWorld(true); rig.group.traverse((o) => o.isMesh && meshes.push(o));
const sound = [], flies = { puff: 0, spark: 0 }, k = { play: (n) => sound.push(n), puff: (p, n = 6) => { if (!p?.every?.(Number.isFinite)) throw Error("a puff needs [x, y, z]"); flies.puff += n; }, spark: (p, n = 10) => { if (!p?.every?.(Number.isFinite)) throw Error("a spark needs [x, y, z]"); flies.spark += n; }, calm: false };
if (out) { await pictures(); process.exit(0); }

say(place.id && place.name && Array.isArray(place.sign ?? []), `${place.id}: "${place.name}"`);
say(bytes <= LIMITS.bytes, `${bytes} bytes of code (at most ${LIMITS.bytes})`);
let again = 0; for (let i = 0; i < 3; i++) { const t = performance.now(); new Rig(place.spec()); again = performance.now() - t; }
say(first <= LIMITS.build * 2.4 && again <= LIMITS.build, `built in ${Math.round(first)} ms the first time, ${Math.round(again)} ms after that (at most ${LIMITS.build}; a busy Mac makes it more)`);
const tris = meshes.reduce((n, m) => n + m.geometry.index.count / 3, 0);
say(tris <= LIMITS.triangles, `${Math.round(tris)} triangles (at most ${LIMITS.triangles})`); say(meshes.length <= LIMITS.meshes, `${meshes.length} meshes (at most ${LIMITS.meshes}): ${meshes.map((m) => m.node + " " + Math.round(m.geometry.index.count / 300) / 10 + "k").join(", ")}`);

const V = new Vector3(), reach = () => { let r = 0, y0 = 9, y1 = -9, front = -9, wrong = 0; rig.group.updateMatrixWorld(true); for (const m of meshes) { if (!m.visible || !m.parent.visible) continue; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (!Number.isFinite(V.x + V.y + V.z)) wrong++; r = Math.max(r, Math.hypot(V.x, V.z)); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y); if (V.z > 1.5) front = Math.max(front, V.y); } } return { r, y0, y1, front, wrong }; };
const it = place.live(rig, k), still = reach();
say(still.r <= LIMITS.wide, `reaches ${f(still.r)} from its middle (at most ${LIMITS.wide})`); say(still.y1 <= LIMITS.high && still.y0 >= -0.5, `from ${f(still.y0)} to ${f(still.y1)} high (at most ${LIMITS.high})`); say(still.front <= 0.36, `in front, where its name stands (z over 1.5), nothing higher than 0.36: ${f(still.front)}`);

let inside = 0; for (const m of meshes) { const g = m.geometry, p = g.attributes.position.array, q = g.attributes.normal.array, x = g.index.array; let n = 0; for (let i = 0; i < x.length; i += 3) { const [a, b, c] = [x[i] * 3, x[i + 1] * 3, x[i + 2] * 3], u = [0, 1, 2].map((j) => p[b + j] - p[a + j]), v = [0, 1, 2].map((j) => p[c + j] - p[a + j]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...w); if (l > 1e-8 && [0, 1, 2].reduce((s, j) => s + (w[j] / l) * (q[a + j] + q[b + j] + q[c + j]), 0) < -0.3) n++; } if (n > 8) look.push(`${m.node}: ${n} triangles look the wrong way`); inside += n; }
say(inside < 60, `${inside} triangles inside out`);

// Pieces: their boxes in the place, as they are written down.
const boxes = pieces.map(({ g, m, paint }) => { g.boundingBox || g.computeBoundingBox(); const own = g.boundingBox.getSize(new Vector3()), s = new Vector3().setFromMatrixScale(m), dims = [own.x * Math.abs(s.x), own.y * Math.abs(s.y), own.z * Math.abs(s.z)].sort((a, b) => a - b); return { b: g.boundingBox.clone().applyMatrix4(m), dims, paint }; });
const lone = boxes.filter(({ b }, i) => { const w = b.clone().expandByScalar(0.03); return !boxes.some((o, j) => j !== i && o.b.intersectsBox(w)); });
say(!lone.length, `${boxes.length} pieces, ${lone.length} touch nothing: ${lone.slice(0, 5).map(({ b }) => b.getCenter(new Vector3()).toArray().map((x) => f(x)).join(" ")).join(" | ")}`);
const thin = boxes.filter(({ dims }) => dims[1] < 0.034 && dims[2] > 0.25); if (thin.length > 4) look.push(`${thin.length} long pieces are thinner than 0.034: they flicker on a phone`);
const known = new Set(Object.values(C)), strange = new Set(pieces.filter(({ paint }) => !known.has(paint)).map(({ paint }) => paint.c)); if (strange.size > 5) look.push(`${strange.size} colours that are not in colors.js: ${[...strange].slice(0, 8).join(" ")}`);
const surfaces = new Set(pieces.map(({ paint }) => paint.s || (paint.m > 0.5 ? "metal" : paint.r < 0.4 ? "enamel" : "matt"))); say(surfaces.size >= 3, `made of ${[...surfaces].join(", ")}`);

// He touches it.
const pose = () => meshes.flatMap((m) => { m.updateWorldMatrix(true, false); const e = m.matrixWorld.elements; return [12, 13, 14, 0, 1, 2, 4, 5, 6, 8, 9, 10].map((i) => (m.parent.visible ? e[i] * (i < 12 ? 0.8 : 1) : 0)); }), far = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);
let slow = 0; const run = (seconds, near = 1) => { for (let i = 0; i < seconds * 60; i++) { const t = performance.now(); it.step(1 / 60, near); slow = Math.max(slow, performance.now() - t); } };
run(1); const rest = pose(); let most = 0, quick = 0, before = rest; for (let i = 0; i < 80; i++) { run(0.1); const now = pose(); most = Math.max(most, far(rest, now)); quick = Math.max(quick, far(before, now)); before = now; } say(most > 0.004, `lives by itself when it is in the middle: moves ${f(most, 3)}`);
const idle = most;
for (const node of [undefined, ...new Set(meshes.map((m) => m.node))]) {
  run(6); sound.length = 0; const was = pose(), top = reach(); it.touch(node); const heard = sound.length; run(0.1); const soon = far(was, pose()); let big = soon, r = 0, y = 0, end = 0;
  const way = [];
  for (let i = 0; i < 60; i++) { run(0.1); const now = pose(), d = far(was, now); way.push(now); big = Math.max(big, d); if (i % 4 === 0) { const n = reach(); r = Math.max(r, n.r); y = Math.max(y, n.y1); if (n.wrong) bad.push("a point is lost (NaN)"); } }
  way.forEach((o, i) => { if (i && far(way[i - 1], o) > Math.max(0.06, quick * 1.4)) end = 0.2 + i * 0.1; }); // Faster than it is when left alone. It may end somewhere else than it began: a truck that has crossed the bridge.
  say(heard && soon > 0.004 && big > 0.05 && end <= LIMITS.acts + 0.3, `touched ${node || "anywhere"}: ${heard ? "sounds at once (" + sound.slice(0, 4).join(", ") + ")" : "NO SOUND AT ONCE"}, after a tenth of a second moved ${f(soon, 3)}, at most ${f(big)}, at rest after ${f(end, 1)} s`);
  if (r > LIMITS.wide + 0.6 || y > 6.4) bad.push(`touched ${node || "anywhere"} it reaches ${f(r)} wide and ${f(y)} high: at most ${LIMITS.wide + 0.6} and 6.4`);
}
run(5); const calm = pose(); let seed = 5; const any = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 120; i++) { it.touch(meshes[Math.floor(any() * meshes.length)].node); run(any() * 0.5, any()); } run(7); const after = far(calm, pose()), end = reach();
say(!end.wrong && after < idle + 0.35 && end.r <= LIMITS.wide + 0.3, `120 touches without looking: ends ${f(after, 3)} from where it stood`);
say(slow < 6, `the slowest moment of thinking: ${f(slow, 2)} ms`);
for (const l of look) console.log("look " + l); for (const l of bad) console.log("NO  " + l);
console.log(bad.length ? `${bad.length} to repair` : "all good"); process.exit(bad.length ? 1 : 0);

/* Eight pictures: from the front as he sees it, from both sides, from behind; and four moments after he has touched it. */
async function pictures() {
  const { draw, png, turn } = await import("./draw.mjs"); await turn();
  const it = place.live(rig, k), S = +size, pics = [], light = { sun: [0.55, 0.8, 0.62], power: [3.3, 3.0, 2.6], back: [0.62, 0.84, 0.95], floor: null, env: { sky: ["#5db6ee", "#fff1d8"], ground: "#8fbf5a", lamps: [[[-6, 8, 5], 4, 5], [[7, 6, -2], 3, 4]] }, air: 0.85 };
  const shot = (yaw, pitch = 20, h = 6) => { const scene = new Scene(), g = new Group(); g.add(rig.group); scene.add(g); const c = new PerspectiveCamera(30, 1, 0.1, 100), a = (yaw * Math.PI) / 180, p = (pitch * Math.PI) / 180, far = h / 2 / Math.tan(Math.PI / 12), at = new Vector3(0, 1.9, 0); c.position.set(Math.sin(a) * Math.cos(p) * far, at.y + Math.sin(p) * far, Math.cos(a) * Math.cos(p) * far); c.lookAt(at); c.updateMatrixWorld(true); pics.push(draw(scene, c, { w: S, h: S, ss: 2, at, half: 4, light })); };
  for (let i = 0; i < 60; i++) it.step(1 / 60, 1);
  for (const yaw of [18, -35, 70, 180]) shot(yaw);
  it.touch(); let t = 0; for (const s of [0.35, 0.8, 1.4, 2.2]) { while (t < s) { it.step(1 / 60, 1); t += 1 / 60; } shot(8); }
  png(out, pics, 4); console.log(`${out}: ${Math.round(tris0() / 1000)}k triangles`);
}
function tris0() { return meshes.reduce((n, m) => n + m.geometry.index.count / 3, 0); }
