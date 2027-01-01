/* The big shapes of the land in numbers, without a picture:  node scripts/heights.mjs
   For every function and three seeds: triangles, size, time to build, and NO for what hangs loose, is inside out, is no number, goes under its foot, or is over its budget. */
import { Vector3 } from "../next/engine/three.js";
import * as H from "../next/engine/heights.js";

const bad = [], f = (x, n = 2) => +x.toFixed(n);
// Faces whose winding says the other way than their light: they would be seen from the wrong side.
function inside(g) {
  const p = g.attributes.position.array, q = g.attributes.normal.array, x = g.index.array; let n = 0;
  for (let i = 0; i < x.length; i += 3) { const [a, b, c] = [x[i] * 3, x[i + 1] * 3, x[i + 2] * 3], u = [0, 1, 2].map((j) => p[b + j] - p[a + j]), v = [0, 1, 2].map((j) => p[c + j] - p[a + j]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...w); if (l > 1e-7 && [0, 1, 2].reduce((s, j) => s + (w[j] / l) * (q[a + j] + q[b + j] + q[c + j]), 0) < -0.45) n++; }
  return n;
}
function lone(part) {
  const boxes = part.pieces.map(({ shape, m }) => { shape.computeBoundingBox(); return shape.boundingBox.clone().applyMatrix4(m); });
  return boxes.length < 2 ? 0 : boxes.filter((b, i) => { const w = b.clone().expandByScalar(0.03); return !boxes.some((o, j) => j !== i && o.intersectsBox(w)); }).length;
}
function check(name, make, { most, ms: limit, foot = -0.8, seeds = 3 }) {
  let tris = 0, ms = 0, wide = 0, deep = 0, high = 0, low = 9, out = 0, alone = 0; const why = new Set(), shapes = new Set();
  for (let seed = 0; seed < seeds; seed++) {
    make(seed).build([0, 0, 0], 0.5);
    const part = make(seed), t0 = performance.now(), g = part.build([0, 0, 0], 0.5); ms = Math.max(ms, performance.now() - t0);
    const b = g.boundingBox; tris = Math.max(tris, g.index.count / 3); wide = Math.max(wide, b.max.x - b.min.x); deep = Math.max(deep, b.max.z - b.min.z); high = Math.max(high, b.max.y); low = Math.min(low, b.min.y);
    if (Object.values(g.attributes).some((a) => a.array.some((v) => !Number.isFinite(v)))) why.add("a point is not a number");
    out += inside(g); alone += lone(part);
    shapes.add(g.attributes.position.array.reduce((s, v, i) => s + v * ((i % 89) + 1), 0).toFixed(1) + g.index.count);
    const again = make(seed).build([0, 0, 0], 0.5); if (again.attributes.position.array.some((v, i) => v !== g.attributes.position.array[i])) why.add("the same call gives another shape");
  }
  if (tris > most) why.add(`${tris} triangles, at most ${most}`);
  if (ms > limit) why.add(`${f(ms, 1)} ms, at most ${limit}`);
  if (low < foot - 0.02) why.add(`goes ${f(low)} under`);
  if (out > 8) why.add(`${out} faces inside out`);
  if (alone) why.add(`${alone} pieces touch nothing`);
  if (seeds > 1 && shapes.size < seeds) why.add("another seed gives the same shape");
  console.log(`${name.padEnd(15)} ${String(tris).padStart(5)} tri  ${String(f(ms, 1)).padStart(4)} ms  ${f(wide, 1)} × ${f(deep, 1)}  ${f(low)}…${f(high)} high${out ? `  ${out} inside out` : ""}`);
  for (const w of why) bad.push(`${name}: ${w}`);
}
check("mountain", (seed) => H.mountain({ seed }), { most: 1800, ms: 6 });
check("mountain far", (seed) => H.mountain({ seed, far: true }), { most: 600, ms: 6 });
check("mountain woods", (seed) => H.mountain({ seed, woods: 12 }), { most: 1800 + 12 * 60, ms: 9 });
check("mountain bare", (seed) => H.mountain({ seed, snow: false, r: 6, high: 5 }), { most: 1800, ms: 6 });
check("hill", (seed) => H.hill({ seed }), { most: 1500, ms: 6 });
check("hill far", (seed) => H.hill({ seed, far: true }), { most: 500, ms: 6 });
check("hill field", (seed) => H.hill({ seed, stripes: true }), { most: 1500, ms: 6 });
check("hill winter", (seed) => H.hill({ seed, winter: true }), { most: 1500, ms: 6 });
check("cliff", (seed) => H.cliff({ seed }), { most: 2200, ms: 8 });
check("cliff sand", (seed) => H.cliff({ seed, top: "sand", wide: 3, high: 2 }), { most: 2200, ms: 8 });
for (const kind of ["palm", "fir", "rocks"]) {
  check("island " + kind, (seed) => H.island({ seed, kind }), { most: 1800, ms: 8 });
  check(`island ${kind} far`, (seed) => H.island({ seed, kind, far: true }), { most: 600, ms: 8 });
}
check("waterfall", () => H.waterfall().still, { most: 500, ms: 4, foot: -0.2, seeds: 1 });

// Cliffs side by side: at x = ±wide / 2 every seed ends in the same line.
{
  const edge = (seed, s) => { const g = H.cliff({ seed }).build(), p = g.attributes.position.array; let n = 0, top = 0, front = -9; for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i] - s * 2) < 1e-4) { n++; if (p[i + 1] > 0.5 && p[i + 1] < 2.5) front = Math.max(front, p[i + 2]); top = Math.max(top, p[i + 1]); } return [n, f(top), f(front)].join(); };
  const all = [0, 1, 2, 3].flatMap((s) => [edge(s, -1), edge(s, 1)]);
  if (new Set(all).size > 1) bad.push(`cliff: the sides differ: ${[...new Set(all)].join(" / ")}`);
}
// Land and water made as nets have their light worked out from their faces, so a net wound backwards passes inside(): each one's side is asked for.
{
  const side = ({ shape, m }) => { const p = shape.attributes.position, x = shape.index.array, v = [0, 1, 2].map(() => new Vector3()), sum = new Vector3(); for (let i = 0; i < x.length; i += 3) { v.forEach((q, k) => q.fromBufferAttribute(p, x[i + k]).applyMatrix4(m)); sum.add(v[1].sub(v[0]).cross(v[2].sub(v[0]))); } return sum.multiplyScalar(0.5); };
  const wrong = (name, pieces, ok) => { const n = pieces.filter((q) => !ok(side(q))).length; if (n || !pieces.length) bad.push(`${name}: ${n} of ${pieces.length} nets face the wrong way`); };
  for (const winter of [false, true]) wrong("hill field", H.hill({ seed: 1, stripes: true, woods: 0, winter }).pieces, (n) => n.y > 0);
  wrong("hill", H.hill({ woods: 0 }).pieces, (n) => n.y > 0);
  wrong("mountain", H.mountain().pieces, (n) => n.y > 0);
  wrong("island", H.island({ kind: "rocks" }).pieces.slice(0, 3), (n) => n.y > 0);
  wrong("cliff face", H.cliff().pieces.slice(0, 1), (n) => n.z > 0);
  const [front, rear, ...strands] = H.waterfall().still.pieces;
  wrong("waterfall front", [front, ...strands.slice(0, 4)], (n) => n.z > 0 && n.y > 0);
  wrong("waterfall back", [rear], (n) => n.z < 0);
}
{
  const w = H.waterfall({ wide: 2, high: 4 }); if (!w.foam.length || w.still.name !== "Water") bad.push("waterfall: no foam places or no name");
}
for (const l of bad) console.log("NO  " + l);
console.log(bad.length ? `${bad.length} to repair` : "all good");
process.exit(bad.length ? 1 : 0);
