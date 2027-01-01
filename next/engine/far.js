/* The same thing with far fewer triangles, for seeing it from further away: edges are drawn together one after the other, always the one that changes the shape least, until the next would be seen (Garland and Heckbert's way).
   Names of pieces (things, answer.js) stay with them, if it is one geometry.
   Where the colour or the shade changes from point to point, the points that carry it stay (a leaf that is light at its tip, a tinted wall).
   No point moves: every one that stays is where it was, with its own light and colour, so nothing gets crooked or washed out.
     far([geometry, matrix][], 0.02)   all these shapes as one. The number: how far, in units, the surface may be off; or (x, y, z) => number, for a land of which the back is always far away. long: no edge may get longer than this (a ground that bends at its points, look round: in stage.js). What is smaller than eight times that by itself (a bolt, a rivet) is left out, unless it glows.
   Only for the other worker (forge-work.js): a place of 26,000 triangles takes a tenth of a second. */
import { BufferAttribute, BufferGeometry, Matrix4, Vector3 } from "./three.js";
const V = new Vector3(), ONE = new Matrix4();
export function far(list, error = 0.02, long = Infinity) {
  // Every place once; pieces of different colour or surface stay apart. Each place keeps all directions the light had there.
  const may = typeof error === "function" ? error : () => error, pos = [], tri = [], at = new Map(), wedges = [], all = { nor: [], col: [], look: [] };
  for (const [g, m = ONE] of list) {
    const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color.array, l = g.attributes.look.array, f = g.index.array, skip = small(g, m, may), to = new Int32Array(p.count).fill(-1), base = all.nor.length / 3;
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(n, i).transformDirection(m); all.nor.push(V.x, V.y, V.z); all.col.push(c[i * 3], c[i * 3 + 1], c[i * 3 + 2]); all.look.push(l[i * 4], l[i * 4 + 1], l[i * 4 + 2], l[i * 4 + 3]);
      if (skip.gone[i]) continue; V.fromBufferAttribute(p, i).applyMatrix4(m); const key = `${skip.piece[i]},${g.id},${Math.round(V.x * 4000)},${Math.round(V.y * 4000)},${Math.round(V.z * 4000)}`;
      let k = at.get(key); if (k === undefined) { at.set(key, (k = pos.length / 3)); pos.push(V.x, V.y, V.z); wedges.push([]); } to[i] = k; wedges[k].push(base + i);
    }
    for (let i = 0; i < f.length; i += 3) { const a = to[f[i]], b = to[f[i + 1]], d = to[f[i + 2]]; if (a >= 0 && b >= 0 && d >= 0 && a !== b && b !== d && a !== d) tri.push(a, b, d); }
  }
  const P = Float64Array.from(pos), n = wedges.length, Q = new Float64Array(n * 10), S = new Float64Array(n); let T = Int32Array.from(tri), count = T.length;
  const plane = (v, a, b, c, d, w) => { const q = v * 10; Q[q] += w * a * a; Q[q + 1] += w * a * b; Q[q + 2] += w * a * c; Q[q + 3] += w * a * d; Q[q + 4] += w * b * b; Q[q + 5] += w * b * c; Q[q + 6] += w * b * d; Q[q + 7] += w * c * c; Q[q + 8] += w * c * d; Q[q + 9] += w * d * d; S[v] += w; };
  const N = [0, 0, 0], normal = (a, b, c) => { const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az; N[0] = uy * vz - uz * vy; N[1] = uz * vx - ux * vz; N[2] = ux * vy - uy * vx; const l = Math.hypot(N[0], N[1], N[2]) || 1e-12; N[0] /= l; N[1] /= l; N[2] /= l; return l / 2; };
  // How far off a point would be from the surfaces that met there, on the average: every surface counts the same, however small.
  for (let i = 0; i < count; i += 3) { normal(T[i], T[i + 1], T[i + 2]); const d = -(N[0] * P[T[i] * 3] + N[1] * P[T[i] * 3 + 1] + N[2] * P[T[i] * 3 + 2]); for (let k = 0; k < 3; k++) plane(T[i + k], N[0], N[1], N[2], d, 1); }
  const seen = new Map(), key = (a, b) => (a < b ? a * n + b : b * n + a);
  for (let i = 0; i < count; i += 3) for (let k = 0; k < 3; k++) { const e = key(T[i + k], T[i + ((k + 1) % 3)]); seen.set(e, seen.has(e) ? -1 : i); }
  for (const [e, i] of seen) if (i >= 0) { // An open edge stays where it is: a plane stands upright on it.
    const a = Math.floor(e / n), b = e % n; normal(T[i], T[i + 1], T[i + 2]); const x = P[b * 3] - P[a * 3], y = P[b * 3 + 1] - P[a * 3 + 1], z = P[b * 3 + 2] - P[a * 3 + 2]; let u = y * N[2] - z * N[1], v = z * N[0] - x * N[2], w = x * N[1] - y * N[0]; const l = Math.hypot(u, v, w) || 1; u /= l; v /= l; w /= l;
    const d = -(u * P[a * 3] + v * P[a * 3 + 1] + w * P[a * 3 + 2]); plane(a, u, v, w, d, 3); plane(b, u, v, w, d, 3);
  }
  const off = (u, v) => { const q = u * 10, r = v * 10, x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], k = (i) => Q[q + i] + Q[r + i]; return (k(0) * x * x + 2 * k(1) * x * y + 2 * k(2) * x * z + 2 * k(3) * x + k(4) * y * y + 2 * k(5) * y * z + 2 * k(6) * y + k(7) * z * z + 2 * k(8) * z + k(9)) / (S[u] + S[v]); };
  // What a step in colour or shade weighs: a tenth of full colour counts like half a hundredth of a unit.
  const hue = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const w = wedges[i][0]; hue[i * 4] = all.col[w * 3]; hue[i * 4 + 1] = all.col[w * 3 + 1]; hue[i * 4 + 2] = all.col[w * 3 + 2]; hue[i * 4 + 3] = all.look[w * 4 + 3] * 0.6; }
  const step = (u, v) => { let s = 0; for (let k = 0; k < 4; k++) { const d = hue[u * 4 + k] - hue[v * 4 + k]; s += d * d; } return s * 0.0025; };
  const limit = Float64Array.from({ length: n }, (_, i) => may(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) ** 2), first = new Int32Array(n + 1), touched = new Uint8Array(n), move = new Int32Array(n);
  for (let round = 0; round < 24; round++) {
    first.fill(0); for (let i = 0; i < count; i++) first[T[i] + 1]++; for (let i = 0; i < n; i++) first[i + 1] += first[i]; const fill = first.slice(), around = new Int32Array(count); for (let i = 0; i < count; i++) around[fill[T[i]]++] = (i / 3) | 0;
    // The cheaper way for every edge, those that nobody would see.
    const from_ = [], into = [], cost = []; for (let i = 0; i < count; i += 3) for (let k = 0; k < 3; k++) { const a = T[i + k], b = T[i + ((k + 1) % 3)]; const x = off(a, b) + step(a, b); if (x < limit[a]) { from_.push(a); into.push(b); cost.push(x); } }
    if (!cost.length) break; const order = Uint32Array.from(cost.keys()), C = Float64Array.from(cost); order.sort((a, b) => C[a] - C[b]); touched.fill(0); for (let i = 0; i < n; i++) move[i] = i; let done = 0;
    for (const e of order) {
      const u = from_[e], v = into[e]; if (touched[u] || touched[v]) continue; let ok = true;
      const near = (w) => w === v || w === u || Math.hypot(P[w * 3] - P[v * 3], P[w * 3 + 1] - P[v * 3 + 1], P[w * 3 + 2] - P[v * 3 + 2]) < long;
      for (let j = first[u]; j < first[u + 1] && ok; j++) { const t = around[j] * 3, a = T[t], b = T[t + 1], c = T[t + 2]; if (a === v || b === v || c === v) continue; if (long < Infinity && !(near(a) && near(b) && near(c))) { ok = false; break; } normal(a, b, c); const x = N[0], y = N[1], z = N[2]; if (normal(a === u ? v : a, b === u ? v : b, c === u ? v : c) < 1e-9 || N[0] * x + N[1] * y + N[2] * z < 0.35) ok = false; }
      if (!ok) continue; move[u] = v; done++; for (let i = 0; i < 10; i++) Q[v * 10 + i] += Q[u * 10 + i]; S[v] += S[u];
      for (const w of [u, v]) for (let j = first[w]; j < first[w + 1]; j++) { const t = around[j] * 3; touched[T[t]] = touched[T[t + 1]] = touched[T[t + 2]] = 1; } // Its neighbours wait for the next round.
    }
    let k = 0; for (let i = 0; i < count; i += 3) { const a = move[T[i]], b = move[T[i + 1]], c = move[T[i + 2]]; if (a !== b && b !== c && a !== c) { T[k++] = a; T[k++] = b; T[k++] = c; } } count = k; if (done < 6) break;
  }
  // Every corner takes, of the directions its place had, the one that fits its surface best.
  const out = { position: [], normal: [], color: [], look: [] }, idx = [], made = new Map(), named = list.length === 1 && list[0][0].things, things = []; let at_ = 0;
  for (let i = 0; i < count; i += 3) {
    normal(T[i], T[i + 1], T[i + 2]); const x = N[0], y = N[1], z = N[2];
    for (let k = 0; k < 3; k++) {
      const v = T[i + k]; let best = -9, w = 0; for (const j of wedges[v]) { const d = all.nor[j * 3] * x + all.nor[j * 3 + 1] * y + all.nor[j * 3 + 2] * z; if (d > best + 1e-4) { best = d; w = j; } }
      let to = made.get(w); if (to === undefined) { made.set(w, (to = out.position.length / 3)); if (named) { while (at_ < named.length && w >= named[at_].to) at_++; const t = named[at_]; if (t && w >= t.from) { if (things.at(-1)?.was !== t) things.push({ was: t, name: t.name, how: t.how, from: to, to }); things.at(-1).to = to + 1; } } for (let c = 0; c < 3; c++) { out.position.push(P[v * 3 + c]); out.normal.push(all.nor[w * 3 + c]); out.color.push(all.col[w * 3 + c]); } for (let c = 0; c < 4; c++) out.look.push(all.look[w * 4 + c]); } idx.push(to);
    }
  }
  const g = new BufferGeometry(); for (const [name, data] of Object.entries(out)) g.setAttribute(name, new BufferAttribute(new Float32Array(data), name === "look" ? 4 : 3));
  g.setIndex(new BufferAttribute(out.position.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); if (named) g.things = things.map(({ was, ...t }) => t); Object.assign(g.userData, list.length === 1 ? list[0][0].userData : {}); return g;
}
/** piece: which piece every point belongs to (what hangs together, or lies at the same place). gone: it is smaller than eight times what may be off there, and does not glow. */
function small(g, m, may) {
  const p = g.attributes.position, n = p.count, up = Int32Array.from({ length: n }, (_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, f = g.index.array, box = new Map(), look = g.attributes.look.array, k = m.getMaxScaleOnAxis(), same = new Map(), col = g.attributes.color.array;
  for (let i = 0; i < f.length; i += 3) { const a = top(f[i]); up[top(f[i + 1])] = a; up[top(f[i + 2])] = a; }
  for (let i = 0; i < n; i++) { const key = `${Math.round(p.getX(i) * 4000)},${Math.round(p.getY(i) * 4000)},${Math.round(p.getZ(i) * 4000)},${Math.round(col[i * 3] * 200)},${Math.round(col[i * 3 + 1] * 200)},${Math.round(col[i * 3 + 2] * 200)}`, was = same.get(key); if (was === undefined) same.set(key, i); else up[top(i)] = top(was); }
  for (let i = 0; i < n; i++) { const t = top(i), b = box.get(t) || box.set(t, [9e9, 9e9, 9e9, -9e9, -9e9, -9e9, 0]).get(t); for (let j = 0; j < 3; j++) { const v = p.array[i * 3 + j]; if (v < b[j]) b[j] = v; if (v > b[j + 3]) b[j + 3] = v; } if (look[i * 4 + 2] > 0.3 && Math.floor(look[i * 4 + 1] / 2 + 0.01) !== 4) b[6] = 1; }
  for (const b of box.values()) b[7] = !b[6] && Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) * k < 8 * may(...V.set(b[0] + b[3], b[1] + b[4], b[2] + b[5]).multiplyScalar(0.5).applyMatrix4(m).toArray());
  const piece = Int32Array.from({ length: n }, (_, i) => top(i)); return { piece, gone: Uint8Array.from(piece, (t) => box.get(t)[7]) };
}
