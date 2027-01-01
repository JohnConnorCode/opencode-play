/* What people have built, in numbers, without a picture:  node scripts/town.mjs
   For every function and three seeds or kinds: triangles, size, build time, broken points, faces inside out, pieces that touch nothing, what goes into the ground, budgets. */
import * as T from "../next/engine/town.js";

const bad = [], f = (x, n = 2) => +x.toFixed(n);
function inside(g) {
  const p = g.attributes.position.array, q = g.attributes.normal.array, x = g.index.array; let n = 0;
  for (let i = 0; i < x.length; i += 3) { const [a, b, c] = [x[i] * 3, x[i + 1] * 3, x[i + 2] * 3], u = [0, 1, 2].map((j) => p[b + j] - p[a + j]), v = [0, 1, 2].map((j) => p[c + j] - p[a + j]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...w); if (l > 1e-8 && [0, 1, 2].reduce((s, j) => s + (w[j] / l) * (q[a + j] + q[b + j] + q[c + j]), 0) < -0.3) n++; }
  return n;
}
const broken = (g) => Object.values(g.attributes).some((a) => a.array.some((v) => !Number.isFinite(v)));
// Pieces not joined, however far round, to what stands on the ground (or, for sails, to the first piece).
function loose(part, root) {
  const boxes = part.pieces.map(({ shape, m }) => { shape.computeBoundingBox(); return shape.boundingBox.clone().applyMatrix4(m).expandByScalar(0.03); });
  const held = new Set(boxes.map((b, i) => (root ? i === 0 : b.min.y < 0.08) ? i : -1).filter((i) => i >= 0));
  for (const i of held) boxes.forEach((b, j) => { if (!held.has(j) && b.intersectsBox(boxes[i])) held.add(j); });
  return boxes.length - held.size;
}
/** make(variant) → Part. most: triangles at most. ms: build time at most. */
function thing(name, make, many, most, { ms = 9, under = -0.12, high, root, floats } = {}) {
  let tris = 0, time = 0, wide = 0, deep = 0, top = 0, low = 9, out = 0, alone = 0; const why = new Set();
  for (let k = 0; k < many; k++) {
    make(k).build([0, 0, 0], 0.5);
    let best = 1e9, part, g;
    for (let i = 0; i < 3; i++) { part = make(k); const t0 = performance.now(); g = part.build([0, 0, 0], 0.5); best = Math.min(best, performance.now() - t0); }
    time = Math.max(time, best);
    const b = g.boundingBox; tris = Math.max(tris, g.index.count / 3); wide = Math.max(wide, b.max.x - b.min.x); deep = Math.max(deep, b.max.z - b.min.z); top = Math.max(top, b.max.y); low = Math.min(low, b.min.y);
    if (broken(g)) why.add("a point is not a number"); out += inside(g); if (!floats) alone = Math.max(alone, loose(part, root));
    if (!root && b.min.y > 0.03) why.add(`variant ${k} hangs ${f(b.min.y)} above the ground`);
    if (high && (b.max.y < high[0] || b.max.y > high[1])) why.add(`variant ${k} is ${f(b.max.y)} high, wanted ${high}`);
  }
  if (tris > most) why.add(`${tris} triangles, at most ${most}`);
  if (!root && low < under) why.add(`goes ${f(low)} into the ground`);
  if (out > 8 * many) why.add(`${out} triangles inside out`);
  if (alone) why.add(`${alone} pieces touch nothing`);
  if (time > ms) why.add(`${f(time, 1)} ms to build, at most ${ms}`);
  console.log(`${name.padEnd(16)} ${String(tris).padStart(5)} tri ${String(f(time, 1)).padStart(5)} ms  ${f(wide)}×${f(deep)}  ${f(low)}…${f(top)}${out ? `  ${out} in-out` : ""}`);
  for (const w of why) bad.push(`${name}: ${w}`);
}

thing("house", (k) => T.house({ seed: k }), 6, 2600, { high: [3.2, 5.2] });
thing("house lit", (k) => T.house({ seed: k, lit: true, floors: 2 - (k % 2), wall: ["blue", "white", "cream"][k], roof: ["straw", "slate", "orange"][k] }), 3, 2600);
const SHOPS = ["bread", "apple", "fish", "toy", "flower"];
thing("house shop", (k) => T.house({ seed: k, shop: SHOPS[k] }), 5, 2600);
thing("house far", (k) => T.house({ seed: k, far: true }), 6, 700);
thing("house shop far", (k) => T.house({ seed: k, shop: SHOPS[k], far: true }), 5, 700);
thing("tower", (k) => T.tower({ seed: k, clock: k !== 2 }), 3, 2000, { high: [6, 7.2] });
thing("tower far", (k) => T.tower({ seed: k, far: true }), 3, 600);
for (const kind of ["lamp", "bench", "sign", "letterbox"]) thing(kind, (k) => T.street({ kind, lit: k > 0 }), 2, 500);
thing("lighthouse", () => T.lighthouse(), 1, 2000, { high: [5.7, 6.3] });
thing("lighthouse far", () => T.lighthouse({ far: true }), 1, 600);
thing("windmill", () => T.windmill().still, 1, 2400, {});
thing("sails", () => T.windmill().sails, 1, 2400, { root: true });
for (const far of [false, true]) {
  const w = T.windmill({ far }), n = [w.still, w.sails].reduce((s, p) => s + p.build().index.count / 3, 0);
  console.log(`windmill both${far ? " far" : ""}  ${n} tri, sails at ${w.at}`);
  if (n > (far ? 800 : 2400)) bad.push(`windmill${far ? " far" : ""}: ${n} triangles in all`);
}
thing("bridge", () => T.bridge(), 1, 1600);
thing("crate", (k) => T.crate({ seed: k }), 3, 500);
thing("barrel", (k) => T.barrel({ color: [undefined, "red", "teal"][k] }), 3, 500);
thing("barrel lying", (k) => T.barrel({ lying: true, size: 0.6 + k * 0.2 }), 3, 500);
thing("rope", () => T.rope(), 1, 500);
thing("boat", (k) => T.boat({ color: ["red", "teal", "yellow"][k], sail: k !== 2 }), 3, 1000, { under: -0.26 });
thing("tent", (k) => T.tent({ color: ["red", "blue", "teal"][k] }), 3, 900);
thing("gate", (k) => T.gate({ wide: [1.1, 1.6, 2.4][k] }), 3, 400);

for (const l of bad) console.log("NO  " + l);
console.log(bad.length ? `${bad.length} to repair` : "all good");
process.exit(bad.length ? 1 : 0);
