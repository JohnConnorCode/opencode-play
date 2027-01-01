/* What runs on rails and on the road, in numbers, without a picture:  node scripts/rail.mjs
   For every piece: triangles with its wheels, time, size, broken points, faces inside out, pieces that touch nothing, names, and where it stands. Then "all good" or what to repair. */
import { Part } from "../next/engine/shape.js";
import * as R from "../next/engine/rail.js";

const bad = [], f = (x, n = 2) => +x.toFixed(n), RAIL = 0.17;
function inside(g) {
  const p = g.attributes.position.array, q = g.attributes.normal.array, x = g.index.array; let n = 0;
  for (let i = 0; i < x.length; i += 3) { const [a, b, c] = [x[i] * 3, x[i + 1] * 3, x[i + 2] * 3], u = [0, 1, 2].map((j) => p[b + j] - p[a + j]), v = [0, 1, 2].map((j) => p[c + j] - p[a + j]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...w); if (l > 1e-8 && [0, 1, 2].reduce((s, j) => s + (w[j] / l) * (q[a + j] + q[b + j] + q[c + j]), 0) < -0.3) n++; }
  return n;
}
const boxes = (part) => part.pieces.map(({ shape, m }) => { shape.computeBoundingBox(); return shape.boundingBox.clone().applyMatrix4(m); });
const lone = (all) => all.filter((b, i) => { const w = b.clone().expandByScalar(0.03); return !all.some((o, j) => j !== i && o.intersectsBox(w)); });

/** make() → { parts: what is built, each its own mesh, wheels: [[x,y,z,r]], wheel }. low: where its lowest point stands (null: it hangs). */
function piece(label, make, most, { low = 0, name, ms: slow = 12 } = {}) {
  const why = new Set();
  let ms = 1e9;
  for (let i = 0; i < 5; i++) { const t = performance.now(), it = make(); for (const p of it.parts) p.build([0, 0, 0], 0.5); it.wheel?.build([0, 0, 0], 0.5); if (i) ms = Math.min(ms, performance.now() - t); }
  const it = make(), built = it.parts.map((p) => p.build([0, 0, 0], 0.5)), wheel = it.wheel?.build([0, 0, 0], 0.5), all = [...built, ...(wheel ? [wheel] : [])];
  let tris = built.reduce((n, g) => n + g.index.count / 3, 0), out = all.reduce((n, g) => n + inside(g), 0);
  if (wheel) tris += (wheel.index.count / 3) * it.wheels.length;
  for (const g of all) if (Object.values(g.attributes).some((a) => a.array.some((v) => !Number.isFinite(v)))) why.add("a point is not a number");
  const whole = new Part(); for (const p of it.parts) whole.join(p);
  for (const [x, y, z, r] of it.wheels || []) whole.join(it.wheel, [x, y, z], [0, 0, 0], r);
  const g = whole.build([0, 0, 0], 0), b = g.boundingBox, loose = lone(boxes(whole));
  if (tris > most) why.add(`${tris} triangles, at most ${most}`);
  if (ms > slow) why.add(`${f(ms, 1)} ms, at most ${slow}`);
  if (out > 8) why.add(`${out} triangles inside out`);
  if (loose.length) why.add(`${loose.length} pieces touch nothing: ${loose.slice(0, 4).map((l) => l.min.toArray().map((v) => f(v)).join(" ")).join(" | ")}`);
  if (low !== null && Math.abs(b.min.y - low) > 0.025) why.add(`stands at ${f(b.min.y, 3)}, not ${low}`);
  if (name && it.parts.some((p) => p.name !== name)) why.add(`called ${it.parts.map((p) => p.name)}, not ${name}`);
  if (it.wheels) for (const [, y, , r] of it.wheels) if (Math.abs(y - r - (it.road ? 0 : RAIL * (it.size || 1))) > 0.011) why.add(`a wheel does not stand on the ${it.road ? "road" : "rail"}`);
  console.log(`${label.padEnd(16)} ${String(tris).padStart(5)} tri  ${String(f(ms, 1)).padStart(5)} ms  x ${f(b.min.x)}…${f(b.max.x)}  y ${f(b.min.y)}…${f(b.max.y)}  z ${f(b.min.z)}…${f(b.max.z)}${out ? `  ${out} inside out` : ""}`);
  for (const w of why) bad.push(`${label}: ${w}`);
  return b;
}
const one = (part) => ({ parts: [part] });

const t = piece("track", () => one(R.track()), 1400, { name: "Track", ms: 5 });
if (Math.abs(t.min.x + 7) > 0.001 || Math.abs(t.max.x - 7) > 0.001) bad.push(`track: ends at ${f(t.min.x, 3)} and ${f(t.max.x, 3)}, not ±7`);
piece("track no bed", () => one(R.track({ long: 6, bed: false })), 700, { name: "Track", ms: 5 });
const hill = [[-7, 0, 0], [-4, 0, 0], [-1, 1.6, 0.5], [2, 0.2, 0], [7, 0, 0]], loop = [[-5, 0, 0], [-1, 0, 0], [1.2, 0.6, 0.2], [1.8, 2.2, 0.4], [0, 3.4, 0.5], [-1.8, 2.2, 0.6], [-1.2, 0.6, 0.8], [1, 0, 1], [5, 0, 1]], oval = [[3, 0, 0], [0, 0, 3], [-3, 0, 0], [0, 0, -3], [3, 0, 0]];
for (const [label, points] of [["bent hill", hill], ["bent loop", loop], ["bent oval", oval]]) {
  const long = R.bent(points).line.getLength();
  piece(`${label} (${f(long, 1)})`, () => one(R.bent(points)), Math.round(long * 130), { name: "Track", low: null, ms: 25 });
}
piece("tunnel", () => one(R.tunnel()), 700, { name: "Tunnel" });
piece("tunnel small", () => one(R.tunnel({ r: 0.9, deep: 1.6 })), 700, { name: "Tunnel" });
piece("signal", () => { const s = R.signal(), a = new Part("Lamp").join(s.arm, s.at); return { parts: [s.still, a] }; }, 500, { name: "Lamp" });
for (const color of ["red", "teal"]) piece(`engine ${color}`, () => { const e = R.engine({ color }); return { parts: [e.body, e.rod], wheel: e.wheel, wheels: e.wheels }; }, 3200, { low: RAIL, name: "Train" });
piece("engine 1.5", () => { const e = R.engine({ size: 1.5 }); return { parts: [e.body, e.rod], wheel: e.wheel, wheels: e.wheels, size: 1.5 }; }, 3200, { low: RAIL * 1.5, name: "Train" });
for (const kind of ["box", "open", "logs", "coach"]) piece(`wagon ${kind}`, () => { const w = R.wagon({ kind }); return { parts: [w.body], wheel: w.wheel, wheels: w.wheels }; }, 1300, { low: RAIL, name: "Train" });
for (const [kind, name] of [["van", "Car"], ["car", "Car"], ["bus", "Bus"], ["truck", "Truck"]]) piece(`car ${kind}`, () => { const c = R.car({ kind }); return { parts: [c.body], wheel: c.wheel, wheels: c.wheels, road: true }; }, 1800, { name });
piece("cabin", () => one(R.cabin()), 700, { low: null, name: "Cable car" });
piece("pylon", () => one(R.pylon()), 400, { name: "Tower" });
piece("pylon 8", () => one(R.pylon({ high: 8 })), 400, { name: "Tower" });

for (const l of bad) console.log("NO  " + l);
console.log(bad.length ? `${bad.length} to repair` : "all good");
process.exit(bad.length ? 1 : 0);
