/* Everything on rails and on the road that more than one game shows. Ground is y = 0, the front is toward +z, moving things head toward +x.
   A rail's top is 0.17 above the line it lies on; engine and wagons stand on the same y = 0 as their track, road cars stand on the road.
   Wheels: one `wheel` Part of radius 1, both faces alike. For each [x, y, z, r] of `wheels`: place at x, y, z, scale r; rolling d toward +x turns it z by -d / r.
   Engine `rod`: with a = a driving wheel's rotation.z, rod.position.set(crank * cos(a), crank * sin(a), 0).
   Couplers end at x = ±long / 2: engine 2.2, wagon 1.7 (times size), so the next one stands (mine + its) / 2 behind. */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Matrix4, ShapeUtils, Vector2, Vector3 } from "./three.js";
import { Part, brick, tube } from "./shape.js";
import { C, like } from "./colors.js";
import { chance } from "./nature.js";

const RAIL = 0.17, TAU = Math.PI * 2, UP = new Vector3(0, 1, 0);
const STONES = [C.stone, like(C.stone, "#a4aab7"), like(C.stone, "#c8ccd4")], TIE = [like(C.wood, "#8d5a2e"), like(C.wood, "#7c4c26")];
const GRAVEL = like(C.stone, "#a8977f"), PEBBLE = like(C.stone, "#cdbfa6"), INSIDE = like(C.slate, "#343a4e");
const hue = (c) => C[c] || like(C.red, c);

// ---------- shapes of our own: few faces, soft light on every edge ----------
function geo(pos, nor, tris, solid = null) { // Each face is turned to look the way its light does.
  const a = new Vector3(), b = new Vector3(), o = new Vector3(), n = new Vector3();
  for (let i = 0; i < tris.length; i += 3) {
    o.fromArray(pos, tris[i] * 3); a.fromArray(pos, tris[i + 1] * 3).sub(o); b.fromArray(pos, tris[i + 2] * 3).sub(o); a.cross(b);
    n.set(0, 0, 0); for (let k = 0; k < 3; k++) n.add(o.fromArray(nor, tris[i + k] * 3));
    if (a.dot(n) < 0) [tris[i + 1], tris[i + 2]] = [tris[i + 2], tris[i + 1]];
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(tris);
  g.solid = solid; return g;
}
/** A box with its edges taken off: 44 triangles. */
function soft(w, h, d, r = 0.03) {
  const H = [w / 2, h / 2, d / 2], R = Math.min(r, ...H), pos = [], nor = [], t = [], id = [];
  const C8 = [...Array(8)].map((_, i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]), find = (c) => (c[0] > 0 ? 1 : 0) + (c[1] > 0 ? 2 : 0) + (c[2] > 0 ? 4 : 0), quad = (a, b, c, e) => t.push(a, b, c, a, c, e);
  C8.forEach((c) => id.push([0, 1, 2].map((a) => { const p = c.map((s, i) => s * (H[i] - R)), n = [0, 0, 0]; p[a] = c[a] * H[a]; n[a] = c[a]; pos.push(...p); nor.push(...n); return pos.length / 3 - 1; })));
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3, v = (a + 2) % 3, at = (su, sv, sa) => { const c = [0, 0, 0]; c[a] = sa; c[u] = su; c[v] = sv; return id[find(c)]; };
    for (const s of [-1, 1]) quad(at(-1, -1, s)[a], at(1, -1, s)[a], at(1, 1, s)[a], at(-1, 1, s)[a]);
    for (const su of [-1, 1]) for (const sv of [-1, 1]) quad(at(su, sv, -1)[u], at(su, sv, 1)[u], at(su, sv, 1)[v], at(su, sv, -1)[v]);
  }
  id.forEach((v) => t.push(...v));
  return geo(pos, nor, t, { box: H, r: R });
}
/** Any outline [x, y] (against the clock), d thick around z = 0, its rims taken off by b; 0: flat. back: false where nobody can look. */
function prism(outline, d, b = 0.02, back = true) {
  const n = outline.length, P = (i) => outline[(i + n) % n], edge = (i) => { const x = P(i + 1)[0] - P(i)[0], y = P(i + 1)[1] - P(i)[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; };
  const inner = b ? outline.map(([x, y], i) => { const a = edge(i - 1), c = edge(i), k = b / Math.max(0.3, 1 + a[0] * c[0] + a[1] * c[1]); return [x - (a[0] + c[0]) * k, y - (a[1] + c[1]) * k]; }) : outline;
  const pos = [], nor = [], t = [], add = (x, y, z, nx, ny, nz) => { pos.push(x, y, z); nor.push(nx, ny, nz); return pos.length / 3 - 1; }, quad = (a, b2, c, e) => t.push(a, b2, c, a, c, e), h = d / 2;
  const front = inner.map(([x, y]) => add(x, y, h, 0, 0, 1)), rear = back ? inner.map(([x, y]) => add(x, y, -h, 0, 0, -1)) : null;
  const sides = outline.map((_, i) => { const [nx, ny] = edge(i); return [back ? b - h : -h, h - b].map((z) => [add(P(i)[0], P(i)[1], z, nx, ny, 0), add(P(i + 1)[0], P(i + 1)[1], z, nx, ny, 0)]); });
  sides.forEach(([low, high], i) => {
    const j = (i + 1) % n, before = sides[(i + n - 1) % n];
    quad(low[0], low[1], high[1], high[0]);
    if (!b) return;
    quad(high[0], high[1], front[j], front[i]); t.push(before[1][1], high[0], front[i]);
    if (back) { quad(low[1], low[0], rear[i], rear[j]); t.push(before[0][1], low[0], rear[i]); }
  });
  for (const [a, c, e] of ShapeUtils.triangulateShape(inner.map((p) => new Vector2(...p)), [])) { t.push(front[a], front[c], front[e]); if (back) t.push(rear[a], rear[c], rear[e]); }
  const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return geo(pos, nor, t, { box: [(x1 - x0) / 2, (y1 - y0) / 2, d / 2], r: b, mid: [(x0 + x1) / 2, (y0 + y1) / 2, 0] });
}
/** A block of stone, its front edges taken off: 18 triangles. */
const block = (w, h, d, b = 0.035) => prism([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d, b, false);
/** An outline [side, up] drawn along stations { p, s, u }. caps: which corners close an end. */
function sweep(stations, outline, caps = [], inward = false) {
  const pos = [], nor = [], t = [], V = new Vector3(), n = outline.length;
  const add = ({ p, s, u }, [a, b], nx) => { V.copy(p).addScaledVector(s, a).addScaledVector(u, b); pos.push(V.x, V.y, V.z); nor.push(nx.x, nx.y, nx.z); return pos.length / 3 - 1; };
  for (let k = 0; k < n; k++) {
    const a = outline[k], b = outline[(k + 1) % n], ds = b[0] - a[0], du = b[1] - a[1], l = (Math.hypot(ds, du) || 1) * (inward ? -1 : 1);
    let last;
    for (const st of stations) {
      const N = st.s.clone().multiplyScalar(du / l).addScaledVector(st.u, -ds / l), now = [add(st, a, N), add(st, b, N)];
      if (last) t.push(last[0], now[0], last[1], last[1], now[0], now[1]);
      last = now;
    }
  }
  if (caps.length) for (const [st, other] of [[stations[0], stations[1]], [stations.at(-1), stations.at(-2)]]) {
    const out = st.p.clone().sub(other.p).normalize();
    for (const c of caps) { const v = c.map((i) => add(st, outline[i], out)); for (let i = 1; i < v.length - 1; i++) t.push(v[0], v[i], v[i + 1]); }
  }
  return geo(pos, nor, t);
}
/** Round things about y: line [radius, y] from the bottom up on the outside. Soft where it bends a little, crisp at a corner. */
function turn(line, seg) {
  const pos = [], nor = [], t = [], L = line.length - 1, ring = line[0][0] === line[L][0] && line[0][1] === line[L][1];
  const way = line.slice(1).map(([r, y], i) => { const dr = r - line[i][0], dy = y - line[i][1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; });
  const soften = (a, b) => { const o = way[ring ? (b + L) % L : b]; if (!o || way[a][0] * o[0] + way[a][1] * o[1] < 0.6) return way[a]; const x = way[a][0] + o[0], y = way[a][1] + o[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  for (let i = 0; i < L; i++) {
    const base = pos.length / 3;
    for (const [[r, y], [nr, ny]] of [[line[i], soften(i, i - 1)], [line[i + 1], soften(i, i + 1)]]) for (let k = 0; k < seg; k++) { const a = (k / seg) * TAU, x = Math.sin(a), z = Math.cos(a); pos.push(x * r, y, z * r); nor.push(x * nr, ny, z * nr); }
    for (let k = 0; k < seg; k++) { const a = base + k, b = base + ((k + 1) % seg); if (line[i][0] > 1e-5) t.push(a, b, a + seg); if (line[i + 1][0] > 1e-5) t.push(b, b + seg, a + seg); }
  }
  const ys = line.map((q) => q[1]), low = Math.min(...ys), top = Math.max(...ys);
  return geo(pos, nor, t, { tube: [Math.max(...line.map((q) => q[0])), (top - low) / 2], mid: [0, (top + low) / 2, 0] });
}
const X = [0, 0, -90], Z = [90, 0, 0]; // A turned thing laid along x, or along z.
const sized = (p, k) => { if (k !== 1) { const m = new Matrix4().makeScale(k, k, k); for (const x of p.pieces) x.m.premultiply(m); } return p; };

// ---------- track ----------
const sleeper = (long) => sweep([-long / 2, long / 2].map((z) => ({ p: new Vector3(0, 0, z), s: new Vector3(-1, 0, 0), u: UP })), [[-0.08, 0], [0.08, 0], [0.08, 0.06], [0.055, 0.09], [-0.055, 0.09], [-0.08, 0.06]], [[0, 1, 2, 3, 4, 5]]);
const spike = () => turn([[0.032, 0], [0, 0.028]], 4);
/** Straight rails along x, the middle at 0. Pieces of the same length lie end to end without a gap. */
export function track({ long = 14, wide = 0.62, bed = true } = {}) {
  const p = new Part("Track"), r = chance(3), half = wide / 2 + 0.36, L = wide + 0.36, z0 = wide / 2;
  const stations = (z) => [0, 1, 2, 3, 4].map((i) => ({ p: new Vector3(-long / 2 + (i * long) / 4, 0, z), s: new Vector3(0, 0, 1), u: UP }));
  if (bed) {
    p.add(sweep(stations(0), [[-half, 0], [half, 0], [half - 0.1, 0.04], [half - 0.24, 0.055], [-half + 0.24, 0.055], [-half + 0.1, 0.04]], [[0, 1, 2, 3, 4, 5]]), GRAVEL);
    const stone = turn([[0, -0.02], [0.045, 0], [0, 0.032]], 4);
    for (let i = 0, n = Math.round(long * 1.3); i < n; i++) p.add(stone, i % 3 ? PEBBLE : STONES[1], [-long / 2 + ((i + r.in(0.2, 0.8)) * long) / n, 0.035, (i % 2 ? 1 : -1) * r.in(L / 2 + 0.03, half - 0.09)], [0, r.in(0, 90), 0], r.in(0.7, 1.3), true);
  }
  const tie = sleeper(L), nail = spike(), n = Math.max(1, Math.round(long / 0.5));
  for (let i = 0; i < n; i++) {
    const x = -long / 2 + ((i + 0.5) * long) / n;
    p.add(tie, TIE[r() < 0.5 ? 0 : 1], [x, 0, 0], [0, r.in(-2, 2), 0], 1, true);
    for (const z of [-z0, z0]) for (const d of [-0.068, 0.068]) p.add(nail, C.iron, [x, 0.089, z + d], [0, 45, 0], 1, true);
  }
  const rail = [[-0.045, 0.09], [0.045, 0.09], [0.015, 0.112], [0.033, 0.14], [0.022, RAIL], [-0.022, RAIL], [-0.033, 0.14], [-0.015, 0.112]];
  for (const z of [-z0, z0]) p.add(sweep(stations(z), rail, [[0, 1, 2, 7], [7, 2, 3, 4, 5, 6]]), C.steel, [0, 0, 0], [0, 0, 0], 1, true);
  return p;
}
/** The same along a soft line through points [x, y, z], for hills and loops. part.line is that line (a curve), for what rides on it. */
export function bent(points, { wide = 0.62 } = {}) {
  const P = points.map((q) => new Vector3(...q)), closed = P.length > 2 && P[0].distanceTo(P.at(-1)) < 0.01;
  if (closed) P.pop();
  const line = new CatmullRomCurve3(P, closed, "centripetal"), long = line.getLength(), n = Math.max(2, Math.ceil(long / 0.08)), p = new Part("Track"), all = [];
  let up = UP.clone();
  for (let i = 0; i <= n; i++) { // Up is carried along, so it goes round a loop with the rails, and settles upright again.
    const at = line.getPointAt(i / n), t = line.getTangentAt(i / n);
    up.addScaledVector(t, -up.dot(t)); if (up.lengthSq() < 1e-4) up.set(1, 0, 0).addScaledVector(t, -t.x); up.normalize();
    if (up.y > 0.2) { const level = UP.clone().addScaledVector(t, -t.y).normalize(); up.lerp(level, 0.08).normalize(); }
    all.push({ p: at, t, u: up.clone(), s: new Vector3().crossVectors(t, up) });
  }
  const bend = [all[0]];
  all.forEach((a, i) => { const b = bend.at(-1); if (i && (i === n || a.t.dot(b.t) < 0.992 || a.u.dot(b.u) < 0.992 || a.p.distanceTo(b.p) > 1.4)) bend.push(a); });
  for (const off of [-wide / 2, wide / 2]) p.add(sweep(bend, [[off - 0.042, 0.088], [off + 0.042, 0.088], [off + 0.025, RAIL], [off - 0.025, RAIL]], closed ? [] : [[0, 1, 2, 3]]), C.steel, [0, 0, 0], [0, 0, 0], 1, true);
  const tie = sleeper(wide + 0.36), nail = spike(), many = Math.max(1, Math.round(long / 0.5)), r = chance(3), M = new Matrix4(), one = new Matrix4();
  for (let i = 0; i < many; i++) {
    const { p: at, t, u, s } = all[Math.round(((i + 0.5) / many) * n)];
    M.makeBasis(t, u, s).setPosition(at);
    p.pieces.push({ shape: tie, paint: TIE[r() < 0.5 ? 0 : 1], m: M.clone(), quiet: true });
    for (const z of [-wide / 2 - 0.068, wide / 2 + 0.068]) p.pieces.push({ shape: nail, paint: C.iron, m: one.makeTranslation(0, 0.089, z).premultiply(M).clone(), quiet: true });
  }
  p.line = line;
  return p;
}

// ---------- tunnel and signal ----------
/** A stone mouth in front of a hill, open toward +x; its face at x = 0, the dark behind it as deep as told. */
export function tunnel({ r = 1.3, deep = 0.8 } = {}) {
  const p = new Part("Tunnel"), R = chance(5), h = r * 0.55, on = (a, d) => [Math.cos(a) * d, h + Math.sin(a) * d];
  // Wedge stones over the arch, the keystone bigger and proud.
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI + 0.007, b = ((i + 1) / 7) * Math.PI - 0.007, key = i === 3, out = r + (key ? 0.5 : R.in(0.33, 0.4)), inn = key ? r - 0.035 : r;
    p.add(prism([on(a, inn), on(a, out), on(b, out), on(b, inn)], key ? 0.46 : 0.36, 0.045, false), key ? STONES[2] : STONES[i % 2], [0, 0, key ? -0.16 : -0.18]);
  }
  // The posts it rests on, long and short stones by turns, on a foot each.
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const w = i % 2 ? 0.36 : 0.46, y = 0.1 + (i * (h - 0.1)) / 3;
    p.add(block(w, (h - 0.1) / 3 - 0.012, 0.38, 0.04), STONES[(i + (s > 0 ? 1 : 0)) % 3], [s * (r + w / 2), y + (h - 0.1) / 6, -0.19]);
  }
  for (const s of [-1, 1]) {
    p.add(brick(0.56, 0.11, 0.46), STONES[1], [s * (r + 0.25), 0.055, -0.19]);
    // A low wall steps down at each side, with moss on it.
    p.add(block(0.34, 0.56, 0.34, 0.05), STONES[0], [s * (r + 0.6), 0.28, -0.28]).add(brick(0.34, 0.3, 0.34), STONES[2], [s * (r + 0.92), 0.15, -0.28]);
    const moss = turn([[0.15, 0], [0.11, 0.055], [0, 0.08]], 6);
    p.add(moss, C.moss, [s * (r + 0.58), 0.55, -0.24], [0, 0, 0], [1, 1, 0.9], true).add(moss, C.leaf3, [s * (r + 0.98), 0.29, -0.3], [0, 0, 0], 0.75, true);
  }
  // Stones into the corners and along the top, under them a lamp.
  const top = h + r + 0.34;
  for (const s of [-1, 1]) p.add(prism([on(Math.PI * 0.2, r + 0.33), [r * 0.98, top + 0.02], [r * 0.5, top + 0.02], on(Math.PI * 0.34, r + 0.33)].map(([x, y]) => [x * s, y]).sort((a, b) => Math.atan2(a[1] - top + 0.2, a[0] - s * r * 0.75) - Math.atan2(b[1] - top + 0.2, b[0] - s * r * 0.75)), 0.3, 0, false), STONES[0], [0, 0, -0.2]);
  for (let i = -1; i <= 1; i++) p.add(block(r * 0.72, 0.17, 0.44, 0.045), STONES[(i + 3) % 3], [i * r * 0.73, top + 0.08, -0.19], [0, 0, R.in(-1.2, 1.2)]);
  p.add(soft(0.09, 0.07, 0.34, 0.02), C.iron, [0, top + 0.01, 0.12]).add(turn([[0.13, 0], [0.1, 0.05], [0, 0.11]], 8), C.navy, [0, top - 0.03, 0.26])
    .add(turn([[0, -0.1], [0.085, -0.03], [0, 0.01]], 8), C.warm, [0, top - 0.035, 0.26]);
  // Inside: the lining grows dark, and a black end.
  const arch = [[r, 0], ...[...Array(9)].map((_, i) => on((i / 8) * Math.PI, r)), [-r, 0]], frame = (z) => ({ p: new Vector3(0, 0, z), s: new Vector3(1, 0, 0), u: UP });
  const lining = (z0, z1, paint) => { const g = sweep([frame(z0), frame(z1)], arch, [], true); p.add(g, paint, [0, 0, 0], [0, 0, 0], 1, true); };
  lining(-0.3, -Math.max(0.4, deep * 0.6), INSIDE); lining(-Math.max(0.4, deep * 0.6), -deep, C.hole);
  const end = arch.map(([x, y]) => [x, y, -deep]);
  p.add(geo(end.flat(), end.flatMap(() => [0, 0, 1]), end.slice(2).flatMap((_, i) => [0, i + 1, i + 2])), C.hole, [0, 0, 0], [0, 0, 0], 1, true);
  const toX = new Matrix4().makeRotationY(Math.PI / 2); for (const x of p.pieces) x.m.premultiply(toX);
  return p;
}
/** A semaphore. Put `arm` at `at`; its rotation.z 0 is stop, 0.8 is go: the glass over the lamp changes with it. */
export function signal() {
  const still = new Part("Lamp"), arm = new Part("Lamp"), at = [0, 2.35, 0.1];
  still.add(turn([[0.3, 0], [0.17, 0.11], [0, 0.11]], 8), C.stone);
  still.add(turn([[0.075, 0.1], [0.05, 2.55]], 8), C.cream);
  for (const [y, k] of [[0.35, 0.088], [2.08, 0.066]]) still.add(turn([[k - 0.02, -0.1], [k, 0], [k - 0.02, 0.1]], 8), C.red, [0, y, 0]);
  still.add(turn([[0.08, 0], [0.05, 0.13], [0, 0.2]], 8), C.gold, [0, 2.53, 0]);
  // A ladder behind, and the lamp that the arm's glasses pass before.
  for (const x of [-0.11, 0.11]) still.add(brick(0.03, 1.9, 0.03), C.iron, [x, 1.0, -0.17], [0, 0, 0], 1, true);
  for (let y = 0.62; y < 1.9; y += 0.36) still.add(brick(0.24, 0.03, 0.03), C.iron, [0, y, -0.17], [0, 0, 0], 1, true);
  still.add(brick(0.04, 0.04, 0.18), C.iron, [0, 1.85, -0.09], [0, 0, 0], 1, true).add(brick(0.04, 0.04, 0.18), C.iron, [0, 0.3, -0.09], [0, 0, 0], 1, true);
  still.add(soft(0.2, 0.22, 0.14, 0.045), C.navy, [-0.24, 2.35, -0.03]).add(brick(0.22, 0.07, 0.09), C.navy, [-0.11, 2.35, -0.02]).add(turn([[0.065, 0], [0.045, 0.025], [0, 0.035]], 8), C.lamp, [-0.24, 2.35, 0.03], Z);
  still.add(turn([[0.035, 0], [0.035, 0.09]], 6), C.iron, [0, 2.35, 0.02], Z);
  arm.add(prism([[-0.06, -0.11], [1.08, -0.13], [0.95, 0], [1.08, 0.13], [-0.06, 0.11]], 0.055, 0), C.red);
  arm.add(prism([[0.64, -0.122], [0.76, -0.124], [0.68, 0], [0.76, 0.124], [0.64, 0.122], [0.56, 0]], 0.07, 0), C.cream);
  arm.add(prism([[-0.34, -0.06], [0.02, -0.07], [0.02, 0.07], [-0.14, 0.24], [-0.24, 0.2], [-0.34, 0.06]], 0.04, 0), C.navy);
  for (const [x, y, paint] of [[-0.24, 0, C.stop], [-0.167, 0.172, C.go]]) arm.add(turn([[0.056, -0.025], [0.088, 0], [0.056, 0.025]], 8), C.brass, [x, y, 0.012], Z).add(turn([[0, -0.032], [0.06, 0], [0, 0.032]], 8), paint, [x, y, 0.012], Z);
  arm.add(turn([[0.055, -0.045], [0.055, 0.045], [0, 0.06]], 8), C.gold, [0, 0, 0.005], Z);
  return { still, arm, at };
}

// ---------- wheels ----------
/** A flanged wheel of radius 1, its axle along z. */
function railWheel(name, face, seg) {
  const p = new Part(name);
  p.add(turn([[0.76, -0.19], [1, -0.12], [1, 0.12], [0.76, 0.19]], seg), C.steel, [0, 0, 0], Z, 1, true);
  p.add(turn([[0, -0.28], [0.25, -0.09], [0.8, -0.07], [0.8, 0.07], [0.25, 0.09], [0, 0.28]], seg), face, [0, 0, 0], Z, 1, true);
  for (const a of seg > 8 ? [0, 60, 120] : [0, 90]) p.add(brick(1.56, 0.13, 0.22), C.cream, [0, 0, 0], [0, 0, a], 1, true);
  return p;
}
/** A road wheel of radius 1: a round tyre, a rim, and lugs that show it turning. */
function roadWheel(name) {
  const p = new Part(name);
  p.add(turn([[0.6, -0.3], [0.86, -0.36], [1, -0.18], [1, 0.18], [0.86, 0.36], [0.6, 0.3]], 12), C.rubber, [0, 0, 0], Z, 1, true);
  p.add(turn([[0, -0.36], [0.63, -0.3], [0.63, 0.3], [0, 0.36]], 10), C.steel, [0, 0, 0], Z, 1, true);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; p.add(brick(0.17, 0.17, 0.68), C.navy, [Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0], [0, 0, (a * 180) / Math.PI], 1, true); }
  return p;
}
const four = (x, y, z, r) => [[x, y, z, r], [x, y, -z, r]];
const coupler = (p, x, s) => p.add(brick(0.16, 0.06, 0.08), C.iron, [x - s * 0.08, 0.52, 0], [0, 0, 0], 1, true).add(turn([[0, -0.035], [0.055, -0.035], [0.055, 0.035], [0, 0.035]], 8), C.iron, [x - s * 0.03, 0.52, 0], X, 1, true);

// ---------- the engine ----------
/** A chubby steam engine heading to +x, 2.2 long at size 1. */
export function engine({ color = "red", size = 1 } = {}) {
  const p = new Part("Train"), paint = hue(color), trim = color === "teal" || color === "blue" ? C.red : C.navy, CRANK = 0.13, D = 0.3, F = 0.19;
  // Frame between the wheels, running boards over them with a cream edge.
  p.add(soft(1.86, 0.24, 0.46, 0.05), trim, [-0.06, 0.62, 0]).add(soft(1.9, 0.07, 0.9, 0.03), trim, [-0.06, 0.8, 0]);
  for (const z of [-0.445, 0.445]) p.add(brick(1.82, 0.03, 0.035), C.cream, [-0.06, 0.8, z], [0, 0, 0], 1, true);
  // Boiler with brass bands, the smoke box and its round door.
  p.add(turn([[0, -0.55], [0.3, -0.55], [0.335, -0.5], [0.335, 0.5], [0.3, 0.55], [0, 0.55]], 14), paint, [0.12, 1.16, 0], X);
  for (const x of [-0.12, 0.28]) p.add(turn([[0.33, -0.035], [0.362, 0], [0.33, 0.035]], 16), C.brass, [x, 1.16, 0], X);
  p.add(turn([[0, -0.15], [0.355, -0.15], [0.365, -0.1], [0.365, 0.1], [0.31, 0.15], [0, 0.15]], 14), C.navy, [0.72, 1.16, 0], X);
  p.add(turn([[0.255, 0], [0.25, 0.035], [0.16, 0.065], [0, 0.07]], 12), C.iron, [0.855, 1.16, 0], X);
  p.add(brick(0.04, 0.045, 0.26), C.brass, [0.925, 1.16, 0], [0, 0, 0], 1, true).add(brick(0.04, 0.18, 0.045), C.brass, [0.925, 1.16, 0], [0, 0, 0], 1, true);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; p.add(brick(0.04, 0.035, 0.035), C.steel, [0.87, 1.16 + Math.sin(a) * 0.3, Math.cos(a) * 0.3], [0, 0, 0], 1, true); }
  p.add(brick(0.26, 0.14, 0.5), C.navy, [0.72, 0.85, 0]);
  // Funnel, dome, bell, lamp.
  p.add(turn([[0.14, 0], [0.085, 0.09], [0.085, 0.22], [0.15, 0.36], [0.15, 0.4]], 10), C.navy, [0.7, 1.49, 0]);
  p.add(turn([[0.165, -0.035], [0.17, 0.02], [0.12, 0.045], [0.08, 0.01], [0, 0.01]], 10), C.brass, [0.7, 1.89, 0]);
  p.add(turn([[0.17, 0], [0.155, 0.11], [0.1, 0.18], [0, 0.22]], 10), C.brass, [0.2, 1.47, 0]);
  p.add(turn([[0.085, -0.1], [0.055, -0.06], [0, 0.04]], 8), C.gold, [-0.14, 1.63, 0]).add(brick(0.03, 0.2, 0.03), C.iron, [-0.14, 1.53, 0], [0, 0, 0], 1, true);
  p.add(turn([[0.08, -0.06], [0.11, 0.06], [0.09, 0.07], [0, 0.07]], 10), C.brass, [0.93, 1.55, 0], X).add(turn([[0.085, 0], [0.06, 0.03], [0, 0.04]], 10), C.lamp, [0.99, 1.55, 0], X).add(soft(0.1, 0.1, 0.1, 0.02), C.navy, [0.88, 1.49, 0], [0, 0, 0], 1, true);
  // The cab: walls, posts, a round window in front, a cream roof bowed over it.
  p.add(soft(0.62, 0.46, 0.82, 0.07), paint, [-0.72, 1.06, 0]);
  for (const x of [-0.98, -0.46]) for (const z of [-0.36, 0.36]) p.add(soft(0.09, 0.52, 0.09, 0.03), paint, [x, 1.5, z]);
  for (const z of [-0.36, 0.36]) p.add(brick(0.52, 0.09, 0.07), paint, [-0.72, 1.7, z]);
  p.add(brick(0.07, 0.4, 0.66), paint, [-0.46, 1.46, 0]).add(turn([[0.1, 0.015], [0, 0.015]], 12), C.glass, [-0.422, 1.56, 0.19], X).add(turn([[0.1, -0.02], [0.132, 0], [0.1, 0.02]], 12), C.brass, [-0.42, 1.56, 0.19], X);
  for (const [w, y, d] of [[0.82, 1.79, 0.56], [0.78, 1.755, 0.86]]) p.add(soft(w, 0.08, d, 0.035), w > 0.8 ? C.cream : trim, [-0.73, y + (d > 0.7 ? 0 : 0.04), 0]);
  for (const z of [-0.418, 0.418]) p.add(brick(0.18, 0.06, 0.02), C.cream, [-0.72, 1.08, z], [0, 0, 0], [1.9, 0.5, 1], true).add(prism([...Array(10)].map((_, i) => { const a = Math.PI / 2 + (i / 10) * TAU, k = i % 2 ? 0.045 : 0.095; return [Math.cos(a) * k, Math.sin(a) * k]; }), 0.02, 0), C.yellow, [-0.72, 1.1, z], [0, 0, 0], 1, true);
  // Cylinders with their piston rods, the cow-catcher, buffers.
  for (const z of [-0.4, 0.4]) p.add(turn([[0, -0.14], [0.095, -0.125], [0.095, 0.125], [0, 0.14]], 10), C.iron, [0.6, 0.66, z], X).add(brick(0.3, 0.035, 0.035), C.steel, [0.34, 0.62, z], [0, 0, 0], 1, true);
  p.add(brick(0.1, 0.13, 0.86), paint, [0.9, 0.66, 0]);
  for (let i = -3; i <= 3; i++) p.add(brick(0.045, 0.42, 0.045), C.steel, [1.01 - Math.abs(i) * 0.022, 0.46, i * 0.115], [0, 0, 32], 1, true);
  p.add(brick(0.07, 0.05, 0.78), C.steel, [1.1, 0.29, 0], [0, 0, 0], 1, true);
  for (const z of [-0.28, 0.28]) p.add(turn([[0.035, -0.07], [0.035, 0.02], [0.075, 0.045], [0, 0.08]], 8), C.steel, [1.02, 0.68, z], X, 1, true);
  coupler(p, -1.1, -1);
  const rod = new Part("Train");
  for (const z of [-0.41, 0.41]) {
    rod.add(brick(0.68, 0.07, 0.035), C.steel, [-0.25, RAIL + D, z], [0, 0, 0], 1, true);
    for (const x of [-0.55, 0.05]) rod.add(turn([[0.055, -0.03], [0.055, 0.02], [0, 0.045]], 8), C.brass, [x, RAIL + D, z + Math.sign(z) * 0.01], [z < 0 ? -90 : 90, 0, 0], 1, true);
  }
  const k = size, wheels = [...four(-0.55, RAIL + D, 0.31, D), ...four(0.05, RAIL + D, 0.31, D), ...four(0.68, RAIL + F, 0.31, F)].map((w) => w.map((v) => v * k));
  return { body: sized(p, k), wheel: railWheel("Train", paint, 10), wheels, rod: sized(rod, k), crank: CRANK * k, funnel: [0.7 * k, 1.96 * k, 0] };
}

// ---------- wagons ----------
const WAGONS = {
  box(p, paint) { // A goods van: a sliding door with a cross on it, a bowed roof.
    p.add(soft(1.34, 0.68, 0.76, 0.06), paint, [0, 1.02, 0]).add(soft(1.46, 0.09, 0.6, 0.04), C.cream, [0, 1.42, 0]).add(soft(1.42, 0.07, 0.86, 0.035), C.cream, [0, 1.375, 0]);
    for (const x of [-0.65, 0.65]) for (const z of [-0.37, 0.37]) p.add(brick(0.07, 0.7, 0.07), C.navy, [x, 1.02, z]);
    for (const z of [-0.385, 0.385]) { p.add(brick(0.52, 0.58, 0.035), C.plank, [0, 0.99, z]).add(brick(0.62, 0.04, 0.05), C.iron, [0, 1.31, z], [0, 0, 0], 1, true); for (const a of [46, -46]) p.add(brick(0.7, 0.05, 0.02), C.darkwood, [0, 0.99, z * 1.04], [0, 0, a], 1, true); p.add(brick(0.04, 0.12, 0.04), C.brass, [0.19, 0.99, z * 1.08], [0, 0, 0], 1, true); }
  },
  open(p, paint) { // An open one with big blocks in it.
    for (const z of [-0.39, 0.39]) p.add(soft(1.44, 0.36, 0.07, 0.03), paint, [0, 0.86, z]).add(brick(1.48, 0.06, 0.1), C.cream, [0, 1.06, z]);
    for (const x of [-0.69, 0.69]) p.add(brick(0.07, 0.36, 0.78), paint, [x, 0.86, 0]).add(brick(0.1, 0.06, 0.82), C.cream, [x, 1.06, 0]);
    for (const [x, c, w, a] of [[-0.42, C.yellow, 0.4, 8], [0.04, C.blue, 0.46, -12], [0.46, C.red, 0.36, 15]]) p.add(soft(w, w, w, 0.07), c, [x, 0.69 + w / 2, 0], [0, a, 0]).add(soft(w * 0.5, w * 0.5, 0.03, 0.01), C.cream, [x + Math.sin((a * Math.PI) / 180) * w * 0.5, 0.69 + w / 2, Math.cos((a * Math.PI) / 180) * w * 0.5], [0, a, 0], 1, true);
    for (const x of [0]) for (const z of [-0.43, 0.43]) p.add(brick(0.07, 0.36, 0.03), C.navy, [x, 0.86, z], [0, 0, 0], 1, true);
  },
  logs(p) { // Stakes, three logs with their rings, a chain over them.
    for (const x of [-0.56, 0.56]) for (const z of [-0.4, 0.4]) p.add(brick(0.09, 0.56, 0.08), C.navy, [x, 0.96, z]).add(brick(0.11, 0.05, 0.1), C.brass, [x, 1.25, z], [0, 0, 0], 1, true);
    for (const [y, z, r, x] of [[0.885, -0.18, 0.19, 0.02], [0.875, 0.19, 0.18, -0.03], [1.19, 0.01, 0.185, 0.01]]) {
      p.add(turn([[0, -0.66], [r, -0.66], [r, 0.66], [0, 0.66]], 9), C.bark, [x, y, z], X);
      for (const s of [-1, 1]) p.add(turn([[r * 0.82, 0], [0, 0.015]], 9), C.plank, [x + s * 0.66, y, z], [0, 0, -90 * s], 1, true).add(turn([[r * 0.42, 0], [0, 0.022]], 9), C.darkwood, [x + s * 0.66, y, z], [0, 0, -90 * s], 1, true);
    }
    for (const x of [-0.25, 0.25]) p.add(tube([[x, 0.72, -0.37], [x, 1.06, -0.36], [x, 1.385, 0], [x, 1.06, 0.36], [x, 0.72, 0.37]], 0.022, 0.022, { sides: 5, smooth: 0, caps: false }), C.iron, [0, 0, 0], [0, 0, 0], 1, true);
  },
  coach(p, paint) { // A passenger coach: dark windows in cream frames, a long roof.
    p.add(soft(1.34, 0.34, 0.8, 0.06), paint, [0, 0.86, 0]).add(soft(1.3, 0.42, 0.74, 0.04), C.cream, [0, 1.21, 0]).add(soft(1.34, 0.09, 0.8, 0.035), paint, [0, 1.45, 0]).add(soft(1.48, 0.09, 0.88, 0.04), C.navy, [0, 1.53, 0]).add(soft(1.14, 0.09, 0.56, 0.04), C.cream, [0, 1.6, 0]);
    for (const z of [-0.376, 0.376]) for (const x of [-0.42, 0, 0.42]) p.add(brick(0.3, 0.3, 0.02), C.glass, [x, 1.22, z]).add(brick(0.34, 0.035, 0.05), paint, [x, 1.055, z], [0, 0, 0], 1, true);
    for (const x of [-0.655, 0.655]) p.add(brick(0.02, 0.34, 0.34), C.glass, [x, 1.2, 0]);
    for (const z of [-0.41, 0.41]) p.add(brick(1.3, 0.035, 0.025), C.gold, [0, 0.9, z], [0, 0, 0], 1, true);
  },
};
/** A wagon, 1.7 long: kind "box", "open", "logs" or "coach". */
export function wagon({ kind = "box", color = "teal" } = {}) {
  const p = new Part("Train"), paint = hue(color), D = 0.2;
  p.add(soft(1.36, 0.16, 0.46, 0.04), C.navy, [0, 0.52, 0]).add(soft(1.5, 0.09, 0.86, 0.035), kind === "logs" ? paint : C.darkwood, [0, 0.645, 0]);
  for (const x of [-0.46, 0.46]) for (const z of [-0.39, 0.39]) p.add(brick(0.24, 0.13, 0.05), C.iron, [x, 0.55, z]).add(brick(0.07, 0.07, 0.19), C.brass, [x, RAIL + D + 0.12, z * 0.62], [0, 0, 0], 1, true);
  coupler(p, -0.85, -1); coupler(p, 0.85, 1);
  (WAGONS[kind] || WAGONS.box)(p, paint);
  return { body: p, wheel: railWheel("Train", paint, 8), wheels: [...four(-0.46, RAIL + D, 0.31, D), ...four(0.46, RAIL + D, 0.31, D)] };
}

// ---------- the road ----------
// A side of a car from below: along the sill, round both wheel arches.
const arch = (x, r, y) => [[x - r, y], [x - r * 0.8, y + r * 0.6], [x - r * 0.3, y + r * 0.95], [x + r * 0.3, y + r * 0.95], [x + r * 0.8, y + r * 0.6], [x + r, y]];
const hull = (x0, x1, axle, top) => [[x0, 0.3], ...arch(-axle, 0.32, 0.27), ...arch(axle, 0.32, 0.27), [x1 - 0.04, 0.3], ...top];
const pane = (p, points, z) => { for (const s of [-1, 1]) p.add(prism(points, 0.03, 0, false), C.glass, [0, 0, s * z], [0, 0, 0], [1, 1, s], true); };
function screen(p, a, b, wide) { // A windscreen on the slope from a down to up to b of the side.
  const [from, to] = (b[1] - a[1]) * (a[0] + b[0]) > 0 ? [a, b] : [b, a], dx = to[0] - from[0], dy = to[1] - from[1], l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l;
  p.add(prism([[from[0] - nx * 0.01, from[1] - ny * 0.01], [from[0] + nx * 0.014, from[1] + ny * 0.014], [to[0] + nx * 0.014, to[1] + ny * 0.014], [to[0] - nx * 0.01, to[1] - ny * 0.01]], wide, 0), C.glass, [0, 0, 0], [0, 0, 0], 1, true);
}
/** A lamp front and back at each side, bumpers, mirrors. */
function fittings(p, x0, x1, z, mirror, high) {
  for (const s of [-1, 1]) {
    p.add(turn([[0.095, -0.02], [0.095, 0.03], [0.07, 0.035]], 9), C.steel, [x1 - 0.015, 0.55, s * z], X, 1, true).add(turn([[0.072, 0.025], [0, 0.06]], 9), C.lamp, [x1 - 0.015, 0.55, s * z], X, 1, true);
    p.add(brick(0.05, 0.14, 0.11), C.stop, [x0 + 0.005, 0.58, s * z], [0, 0, 0], 1, true);
    p.add(brick(0.04, 0.035, 0.14), C.navy, [mirror, high, s * (z + 0.2)], [0, 0, 0], 1, true).add(brick(0.07, 0.15, 0.07), C.navy, [mirror, high + 0.05, s * (z + 0.27)], [0, 0, 0], 1, true);
  }
  for (const x of [x0 + 0.01, x1 - 0.01]) p.add(soft(0.13, 0.13, z * 2 + 0.34, 0.05), C.cream, [x, 0.34, 0]);
  p.add(soft(0.04, 0.1, z * 1.1, 0.015), C.iron, [x1, 0.47, 0], [0, 0, 0], 1, true);
}
const seam = (p, x, y, h, z) => { for (const s of [-1, 1]) p.add(soft(0.022, h, 0.012, 0.005), C.ink, [x, y, s * z], [0, 0, 0], 1, true); };
const handle = (p, x, y, z) => { for (const s of [-1, 1]) p.add(brick(0.11, 0.04, 0.035), C.steel, [x, y, s * z], [0, 0, 0], 1, true); };
const ROAD = {
  van(p, paint) {
    p.add(prism(hull(-1, 1, 0.62, [[1, 0.56], [0.94, 0.74], [0.68, 0.84], [0.42, 1.27], [0.3, 1.34], [-0.9, 1.34], [-1, 1.24]]), 0.84, 0.07), paint);
    pane(p, [[0.06, 0.88], [0.58, 0.88], [0.37, 1.22], [0.06, 1.22]], 0.418); pane(p, [[-0.44, 0.88], [-0.04, 0.88], [-0.04, 1.22], [-0.44, 1.22]], 0.418);
    screen(p, [0.645, 0.897], [0.455, 1.212], 0.66);
    for (const x of [0.01, -0.52]) seam(p, x, 0.83, 0.86, 0.421); seam(p, 0.64, 0.6, 0.42, 0.421);
    handle(p, 0.1, 0.77, 0.43); handle(p, -0.42, 0.77, 0.43);
    for (const x of [-0.6, -0.2, 0.2]) p.add(brick(0.07, 0.045, 0.62), C.iron, [x, 1.355, 0], [0, 0, 0], 1, true);
    fittings(p, -1, 1, 0.27, 0.66, 0.9);
    return { name: "Car", axle: 0.62 };
  },
  car(p, paint) {
    p.add(prism(hull(-1, 1, 0.62, [[1, 0.54], [0.92, 0.7], [0.45, 0.8], [-0.72, 0.82], [-0.98, 0.72], [-1, 0.5]]), 0.86, 0.09), paint);
    p.add(prism([[-0.66, 0.76], [0.42, 0.76], [0.14, 1.17], [0.02, 1.22], [-0.42, 1.22], [-0.54, 1.16]], 0.74, 0.07), paint);
    pane(p, [[0.0, 0.86], [0.3, 0.86], [0.09, 1.14], [0.0, 1.14]], 0.366); pane(p, [[-0.52, 0.86], [-0.1, 0.86], [-0.1, 1.14], [-0.43, 1.14]], 0.366);
    screen(p, [0.375, 0.83], [0.175, 1.12], 0.58); screen(p, [-0.64, 0.83], [-0.565, 1.11], 0.54);
    p.add(brick(0.34, 0.04, 0.5), C.cream, [-0.2, 1.23, 0]);
    seam(p, -0.05, 0.6, 0.38, 0.432); seam(p, 0.44, 0.62, 0.34, 0.432); seam(p, -0.45, 0.62, 0.34, 0.432);
    handle(p, 0.08, 0.72, 0.44);
    for (const s of [-1, 1]) p.add(brick(1.0, 0.035, 0.015), C.cream, [0, 0.5, s * 0.434], [0, 0, 0], [0.62, 1, 1], true);
    fittings(p, -1, 1, 0.27, 0.42, 0.8);
    return { name: "Car", axle: 0.62 };
  },
  bus(p, paint) {
    p.add(prism(hull(-1.4, 1.4, 0.92, [[1.4, 0.62], [1.36, 1.46], [1.26, 1.58], [-1.3, 1.58], [-1.4, 1.46]]), 0.9, 0.08), paint);
    p.add(soft(2.5, 0.09, 0.74, 0.04), C.cream, [-0.02, 1.6, 0]).add(brick(0.5, 0.08, 0.5), C.iron, [-0.3, 1.66, 0]);
    for (const x of [-1.03, -0.57, -0.11, 0.35]) pane(p, [[x - 0.18, 0.98], [x + 0.18, 0.98], [x + 0.18, 1.4], [x - 0.18, 1.4]], 0.448);
    seam(p, 0.62, 0.95, 0.9, 0.452);
    pane(p, [[0.72, 0.5], [1.06, 0.5], [1.06, 1.4], [0.72, 1.4]], 0.448); seam(p, 0.89, 0.95, 0.9, 0.466);
    p.add(brick(0.03, 0.54, 0.76), C.glass, [1.385, 1.12, 0]).add(brick(0.03, 0.34, 0.66), C.glass, [-1.4, 1.22, 0]).add(brick(0.04, 0.12, 0.44), C.warm, [1.372, 1.47, 0]);
    for (const s of [-1, 1]) p.add(brick(2.66, 0.09, 0.02), C.cream, [0, 0.82, s * 0.453], [0, 0, 0], 1, true);
    fittings(p, -1.4, 1.4, 0.29, 1.3, 1.02);
    return { name: "Bus", axle: 0.92 };
  },
  truck(p, paint) { // The cab in front, behind it a tipper with stones in it.
    p.add(brick(1.86, 0.14, 0.5), C.iron, [-0.08, 0.45, 0]);
    p.add(prism([[0.14, 0.42], [0.3, 0.42], [0.35, 0.57], [0.5, 0.67], [0.74, 0.67], [0.9, 0.57], [0.95, 0.42], [1, 0.42], [1, 0.82], [0.9, 0.92], [0.76, 1.32], [0.66, 1.4], [0.2, 1.4], [0.14, 1.32]], 0.86, 0.07), paint);
    pane(p, [[0.24, 0.94], [0.76, 0.94], [0.66, 1.27], [0.24, 1.27]], 0.428); seam(p, 0.22, 0.84, 0.66, 0.432); handle(p, 0.32, 0.84, 0.44);
    screen(p, [0.875, 0.98], [0.785, 1.25], 0.68);
    p.add(turn([[0, 0], [0.09, 0], [0.08, 0.05], [0, 0.09]], 10), C.amber, [0.42, 1.39, 0]);
    for (const z of [-0.43, 0.43]) p.add(prism([[-1.04, 0.66], [0.0, 0.66], [0.06, 1.14], [-1.1, 1.14]], 0.07, 0.022), C.yellow, [0, 0, z]).add(brick(1.2, 0.06, 0.1), C.navy, [-0.52, 1.16, z]);
    p.add(soft(1.06, 0.07, 0.86, 0.025), C.yellow, [-0.52, 0.68, 0]).add(brick(0.08, 0.6, 0.86), C.yellow, [0.03, 0.96, 0]).add(brick(0.07, 0.46, 0.84), C.yellow, [-1.07, 0.9, 0], [0, 0, 7]);
    for (const z of [-0.47, 0.47]) for (const x of [-0.78, -0.45, -0.12]) p.add(brick(0.07, 0.42, 0.03), C.deep, [x, 0.9, z], [0, 0, 0], 1, true);
    const stone = turn([[0.17, -0.1], [0.2, 0.04], [0, 0.17]], 7), R = chance(9);
    for (const [x, y, z, c] of [[-0.82, 0.98, -0.16, 0], [-0.48, 1.02, 0.14, 1], [-0.2, 0.98, -0.14, 2], [-0.8, 0.96, 0.2, 2], [-0.64, 1.1, 0.04, 1]]) p.add(stone, [C.sand, C.wet, C.earth][c], [x, y, z], [R.in(-12, 12), R.in(0, 90), R.in(-12, 12)], R.in(0.95, 1.25), true);
    for (const x of [-0.62]) for (const z of [-0.44, 0.44]) p.add(brick(0.64, 0.05, 0.22), C.navy, [x, 0.6, z], [0, 0, 0], 1, true);
    fittings(p, -1.05, 1, 0.27, 0.86, 0.98);
    return { name: "Truck", axle: 0.62 };
  },
};
/** A road car heading to +x, about 2 long: kind "van", "car", "bus" (2.8) or "truck". */
export function car({ kind = "van", color } = {}) {
  const k = ROAD[kind] ? kind : "van", p = new Part(), { name, axle } = ROAD[k](p, hue(color || { van: "teal", car: "red", bus: "yellow", truck: "blue" }[k]));
  p.name = name;
  return { body: p, wheel: roadWheel(name), wheels: [...four(-axle, 0.27, 0.42, 0.27), ...four(axle, 0.27, 0.42, 0.27)] };
}

// ---------- the cable way: its two cables run along x, at z = ±1 ----------
/** A cabin that hangs from y = 0, where its wheels hold the cable. */
export function cabin({ color = "yellow" } = {}) {
  const p = new Part("Cable car"), paint = hue(color);
  for (const x of [-0.16, 0.16]) p.add(turn([[0, -0.045], [0.085, -0.03], [0.085, 0.03], [0, 0.045]], 8), C.steel, [x, 0.06, 0], Z);
  p.add(brick(0.48, 0.07, 0.09), C.navy, [0, 0.04, 0]);
  p.add(tube([[0, 0.02, 0], [0, -0.14, 0.02], [0, -0.3, 0.17], [0, -0.48, 0.12], [0, -0.66, 0]], 0.045, 0.045, { sides: 5, smooth: 1, caps: false }), C.navy);
  p.add(soft(0.34, 0.08, 0.34, 0.03), C.iron, [0, -0.64, 0]).add(soft(1.12, 0.1, 0.96, 0.045), C.cream, [0, -0.7, 0]).add(soft(1.34, 0.09, 1.16, 0.04), paint, [0, -0.77, 0]);
  // Windows all round between rounded posts.
  p.add(soft(1.08, 0.55, 0.92, 0.04), C.glass, [0, -1.1, 0]);
  for (const x of [-0.57, 0.57]) for (const z of [-0.49, 0.49]) p.add(soft(0.11, 0.6, 0.11, 0.045), paint, [x, -1.11, z]);
  for (const z of [-0.47, 0.47]) p.add(brick(0.07, 0.56, 0.05), paint, [0, -1.1, z]);
  for (const x of [-0.55, 0.55]) p.add(brick(0.05, 0.56, 0.07), paint, [x, -1.1, 0]);
  p.add(soft(1.28, 0.48, 1.1, 0.14), paint, [0, -1.58, 0]).add(soft(1.34, 0.08, 1.16, 0.035), C.cream, [0, -1.37, 0]).add(soft(1.06, 0.09, 0.9, 0.035), C.navy, [0, -1.85, 0]);
  for (const z of [-0.556, 0.556]) p.add(brick(0.5, 0.045, 0.02), C.cream, [0, -1.54, z]).add(brick(0.16, 0.05, 0.03), C.steel, [0.3, -1.45, z]);
  return p;
}
/** A mast for them: cables lie on its wheels at y = high, z = ±1. */
export function pylon({ high = 5 } = {}) {
  const p = new Part("Tower"), R = 0.14, leg = (s, t) => [[s * 0.5, 0.08, t * 0.34], [s * 0.13, high - 0.34, t * 0.1]];
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const [a, b] = leg(s, t);
    p.add(tube([a, b], 0.062, 0.045, { sides: 6, smooth: 0, caps: false }), C.cream).add(turn([[0.15, 0], [0, 0.12]], 6), C.stone, [a[0], 0, a[2]]);
  }
  const on = (s, t, k) => { const [a, b] = leg(s, t); return a.map((v, i) => v + (b[i] - v) * k); }, bar = (a, b, r = 0.025) => p.add(tube([a, b], r, r, { sides: 4, smooth: 0, caps: false }), C.cream, [0, 0, 0], [0, 0, 0], 1, true);
  for (const k of [0.33, 0.66]) for (const t of [-1, 1]) bar(on(-1, t, k), on(1, t, k));
  for (const k of [0.33, 0.66]) for (const s of [-1, 1]) bar(on(s, -1, k), on(s, 1, k));
  for (const t of [-1, 1]) [[0, 0.33], [0.33, 0.66], [0.66, 1]].forEach(([a, b], i) => bar(on(i % 2 ? 1 : -1, t, a), on(i % 2 ? -1 : 1, t, b)));
  p.add(soft(0.44, 0.13, 2.3, 0.045), C.red, [0, high - 0.32, 0]).add(soft(0.34, 0.1, 0.34, 0.03), C.navy, [0, high - 0.22, 0]);
  for (const z of [-1, 1]) {
    p.add(brick(0.09, 0.16, 0.14), C.navy, [0, high - 0.2, z]);
    p.add(turn([[0, -0.05], [R, -0.045], [R - 0.035, 0], [R, 0.045], [0, 0.05]], 8), C.steel, [0, high - R + 0.03, z], Z);
  }
  p.add(turn([[0.09, 0], [0, 0.18]], 8), C.amber, [0, high - 0.18, 0]);
  return p;
}
