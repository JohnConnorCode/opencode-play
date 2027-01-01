/* Shapes for everything we build: no sharp edges, true light on every edge, and shade in every corner.
   Part collects pieces (a shape, a paint, a place) and becomes ONE mesh, whatever its colours: one draw per moving part.
   Every shape has its own simple solid (box or cylinder) beside it, so shade can be worked out without a build step. */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Euler, Matrix4, Quaternion, ShapeUtils, Vector2, Vector3 } from "./three.js";
import { SURFACE } from "./paint.js";

const geometry = (pos, nor, idx, solid) => {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setIndex(idx);
  g.solid = solid;
  return g;
};

/* Round is round: nobody ever sees a corner on a wheel, a plate, a ball. Every curve gets as many steps as it takes so that it never lies more than `off` beside the true one, which is half a point of the screen; whoever writes a larger number gets that. Six and fewer are meant as corners: a screw's head, a square tower. */
let fine = 1, off = 0.003;
/** How many steps a circle this wide takes to look round. */
export const need = (r) => Math.min(80, Math.ceil(Math.PI / Math.acos(Math.max(0.5, 1 - off / Math.max(r, 1e-6)))));
// A shape of radius 1 gets its size where it is laid, and its steps there too: g.finer(how big it gets, how wide it gets round y) → the same with as many as that takes. Laid as it is, it keeps the steps it was written with: draw it a hundred times, and they are few.
const segs = (n, r, arc = 1) => (n < 7 ? n : r === 1 && n ? Math.max(7, Math.round(n * fine)) : Math.max(n ? Math.round(n * fine) : 8, Math.ceil(need(r) * arc))), few = (n) => (fine > 0.6 ? n : Math.min(n, 1)), widest = (line) => Math.max(...line.map((p) => p[0])), unit = (g, r, seg, make, round) => { if (r === 1 && seg > 6) g.finer = (big, wide) => { const n = need(round ? wide : big); return n > seg ? make(n) : g; }; return g; };
const sized = (g, size) => { if (!g.finer || g.tint || size === 1) return g; const [x, y, z] = (typeof size === "number" ? [size, size, size] : size).map(Math.abs); return g.finer(Math.max(x, y, z), Math.max(x, z)); };
/** For a model that is only seen small: 0.5 may lie twice as far off. It says what it was before. */
export const coarse = (k = 1) => { const was = fine; fine = k; off = 0.003 / k; return was; };

/** A box with round edges. r: how round. s: steps in the curve; without it as many as he can see: 1 for thin edges, 2 for wider ones. 3 for big soft things, 0 for what is too small to have an edge. */
export function box(w, h, d, r = 0.05, s = r > 0.055 ? 2 : 1) {
  s = few(s); if (!s) return brick(w, h, d); s = Math.max(s, Math.round(need(Math.min(r, w / 2, h / 2, d / 2)) / 8));
  const half = [w / 2, h / 2, d / 2], R = Math.min(r, ...half) || 1e-4, n = 2 * s + 1, pos = [], nor = [], idx = [];
  const lean = [...Array(n + 1)].map((_, i) => (i <= s ? [-1, Math.tan((-Math.PI / 4) * (1 - i / s))] : [1, Math.tan((Math.PI / 4) * ((i - s - 1) / s))]));
  for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3, start = pos.length / 3;
    for (const [sv, tv] of lean) for (const [su, tu] of lean) {
      const k = 1 / Math.hypot(1, tu, tv), a = [0, 0, 0], p = [0, 0, 0];
      a[axis] = side * k; a[u] = tu * k; a[v] = tv * k;
      p[axis] = side * (half[axis] - R) + a[axis] * R; p[u] = su * (half[u] - R) + a[u] * R; p[v] = sv * (half[v] - R) + a[v] * R;
      pos.push(...p); nor.push(...a);
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = start + j * (n + 1) + i, b = a + 1, c = a + n + 1, e = c + 1;
      idx.push(...(side > 0 ? [a, b, e, a, e, c] : [a, e, b, a, c, e]));
    }
  }
  return geometry(pos, nor, idx, { box: half, r: R });
}

/** Sharp edges, twelve triangles: only for what is too small to see its edges. */
export function brick(w, h, d) {
  const pos = [], nor = [], idx = [], half = [w / 2, h / 2, d / 2];
  for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3, start = pos.length / 3;
    for (const sv of [-1, 1]) for (const su of [-1, 1]) { const p = [0, 0, 0], a = [0, 0, 0]; a[axis] = side; p[axis] = side * half[axis]; p[u] = su * half[u]; p[v] = sv * half[v]; pos.push(...p); nor.push(...a); }
    idx.push(...(side > 0 ? [0, 1, 3, 0, 3, 2] : [0, 3, 1, 0, 2, 3]).map((i) => i + start));
  }
  return geometry(pos, nor, idx, { box: half, r: 0 });
}

/* A line through points, its corners turned into arcs, with the direction of the surface at every point.
   points: [x, y, r?]. The surface looks to the right of the way the line runs. */
function rounded(points, closed, steps = 3) {
  const out = [], n = points.length, P = (i) => points[(i + n) % n];
  const dir = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l, l]; };
  for (let i = 0; i < n; i++) {
    const p = P(i), end = !closed && (i === 0 || i === n - 1);
    const d1 = end && i === 0 ? dir(p, P(1)) : dir(P(i - 1), p), d2 = end && i > 0 ? d1 : dir(p, P(i + 1));
    const n1 = [d1[1], -d1[0]], n2 = [d2[1], -d2[0]];
    if (end) { const m = i === 0 ? n2 : n1; out.push([p[0], p[1], m[0], m[1]]); continue; }
    const turn = Math.atan2(d1[0] * d2[1] - d1[1] * d2[0], d1[0] * d2[0] + d1[1] * d2[1]);
    if (Math.abs(turn) < 1e-3) { out.push([p[0], p[1], n1[0], n1[1]]); continue; }
    const t = Math.abs(Math.tan(turn / 2)), r = Math.min(p[2] ?? 0, (Math.min(d1[2], d2[2]) * 0.49) / t);
    if (r < 1e-4 && Math.abs(turn) < 0.6) { const l = Math.hypot(n1[0] + n2[0], n1[1] + n2[1]); out.push([p[0], p[1], (n1[0] + n2[0]) / l, (n1[1] + n2[1]) / l]); continue; } // A step of a curve: one soft direction.
    if (r < 1e-4) { out.push([p[0], p[1], n1[0], n1[1]], [p[0], p[1], n2[0], n2[1]]); continue; } // A true corner: two directions in one place.
    const s = turn > 0 ? 1 : -1, a = [p[0] - d1[0] * r * t, p[1] - d1[1] * r * t], c = [a[0] - n1[0] * r * s, a[1] - n1[1] * r * s], k = Math.max(1, Math.round((steps * Math.abs(turn)) / (Math.PI / 2)), r < 0.05 ? 0 : Math.ceil((need(r) * Math.abs(turn)) / (Math.PI * 2)));
    for (let j = 0; j <= k; j++) {
      const w = (turn * j) / k, m = [n1[0] * Math.cos(w) - n1[1] * Math.sin(w), n1[0] * Math.sin(w) + n1[1] * Math.cos(w)];
      out.push([c[0] + m[0] * r * s, c[1] + m[1] * r * s, m[0], m[1]]);
    }
  }
  return out;
}

/** Turned on a lathe around y. line: [radius, y, round?] from the bottom up on the outside. arc under 1: only a part of the turn. */
export const lathe = (line, seg, arc = 1, steps = 2) => { const r = widest(line), n = segs(seg, r, arc); return unit(turned(line, n, arc, few(steps)), r, n, (s) => turned(line, Math.ceil(s * arc), arc, few(steps)), true); };
function turned(line, seg, arc = 1, steps = 2) {
  const L = rounded(line, false, steps), pos = [], nor = [], idx = [], m = L.length;
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * arc * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    for (const [x, y, nx, ny] of L) { pos.push(x * s, y, x * c); nor.push(nx * s, ny, nx * c); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < m - 1; j++) {
    const a = i * m + j, b = a + 1, c = a + m, e = c + 1;
    if (L[j][0] > 1e-5) idx.push(a, c, b);
    if (L[j + 1][0] > 1e-5) idx.push(b, c, e);
  }
  const ys = L.map((p) => p[1]), low = Math.min(...ys), top = Math.max(...ys);
  return geometry(pos, nor, idx, { tube: [Math.max(...L.map((p) => p[0])), (top - low) / 2], mid: [0, (top + low) / 2, 0] });
}
/** A can standing on y = 0's middle: radius, height, how round its rims are. */
export const can = (r, h, b = 0.03, seg, top = r) => lathe([[0, -h / 2], [r, -h / 2, b], [top, h / 2, b], [0, h / 2]], seg, 1, b > 0.035 ? 2 : 1);
/** A tube or ring: outer and inner radius, height. arc under 1: only a part of it, from the angle `from` (in turns, 0 is +z). */
export function ring(r, inner, h, b = 0.02, seg, arc = 1, from = 0) {
  seg = segs(seg, r, arc); const c = [[inner, -h / 2, b], [r, -h / 2, b], [r, h / 2, b], [inner, h / 2, b]], L = rounded(c, true, few(b > 0.035 ? 2 : 1)), pos = [], nor = [], idx = [], m = L.length;
  for (let i = 0; i <= seg; i++) {
    const a = ((i / seg) * arc + from) * Math.PI * 2, s = Math.sin(a), k = Math.cos(a);
    for (const [x, y, nx, ny] of L) { pos.push(x * s, y, x * k); nor.push(nx * s, ny, nx * k); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < m; j++) {
    const a = i * m + j, b2 = i * m + ((j + 1) % m), c2 = a + m, e = b2 + m;
    idx.push(a, c2, b2, b2, c2, e);
  }
  return geometry(pos, nor, idx, { tube: [r, h / 2], hole: inner });
}
export const ball = (r, seg) => { const s = segs(seg, r); return unit(globe(r, s), r, s, (k) => globe(1, k)); };
const globe = (r, seg) => {
  const n = Math.max(6, Math.round(seg / 2)), line = [...Array(n + 1)].map((_, i) => { const a = -Math.PI / 2 + (i / n) * Math.PI; return [Math.max(0, Math.cos(a) * r), Math.sin(a) * r]; });
  const g = turned(line, seg), p = g.attributes.position, q = g.attributes.normal;
  for (let i = 0; i < p.count; i++) q.setXYZ(i, p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r);
  g.solid = { box: [r, r, r], r };
  return g;
};

/** Any outline as a thick plate with soft rims, its face toward +z. outline: [x, y, round?], against the clock. holes: outlines, with the clock. b: how round the rim. */
export function plate(outline, d, b = 0.03, { steps = 3, rim = b > 0.035 ? 2 : 1, holes = [], back = true } = {}) {
  rim = few(rim); if (!rim) b = 0; const pos = [], nor = [], idx = [], loops = [outline, ...holes].map((o) => rounded(o, true, few(steps)));
  const rings = [];
  if (back) for (let i = 0; i <= rim; i++) { const a = rim ? (Math.PI / 2) * (1 - i / rim) : 0; rings.push([b * (1 - Math.cos(a)), -d / 2 + b * (1 - Math.sin(a)), Math.cos(a), -Math.sin(a)]); } else rings.push([0, -d / 2, 1, 0]);
  for (let i = 0; i <= rim; i++) { const a = (Math.PI / 2) * (rim ? i / rim : 0); rings.push([b * (1 - Math.cos(a)), d / 2 - b * (1 - Math.sin(a)), Math.cos(a), Math.sin(a)]); }
  for (const L of loops) {
    const start = pos.length / 3, m = L.length;
    for (const [inset, z, out, up] of rings) for (const [x, y, nx, ny] of L) { pos.push(x - nx * inset, y - ny * inset, z); nor.push(nx * out, ny * out, up); }
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < m; i++) {
      const a = start + k * m + i, c = start + k * m + ((i + 1) % m);
      idx.push(a, c, c + m, a, c + m, a + m);
    }
  }
  // Which three points make a triangle is found on the outline itself, not on the smaller lid: where the rim is wider than a corner is round, the lid's own line crosses itself, and a v is filled in.
  const [whole, ...open] = loops.map((L) => L.map(([x, y]) => new Vector2(x, y))), faces = ShapeUtils.triangulateShape(whole, open), all = loops.flatMap((L) => L.map(([x, y, nx, ny]) => new Vector2(x - nx * b, y - ny * b)));
  for (const side of back ? [1, -1] : [1]) {
    const start = pos.length / 3;
    for (const p of all) { pos.push(p.x, p.y, (side * d) / 2); nor.push(0, 0, side); }
    for (const [a, c, e] of faces) idx.push(...(side > 0 ? [start + a, start + c, start + e] : [start + a, start + e, start + c]));
  }
  const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]), [l, r, u, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return geometry(pos, nor, idx, { box: [(r - l) / 2, (t - u) / 2, d / 2], r: b, mid: [(l + r) / 2, (u + t) / 2, 0] });
}
/** Ready outlines: a rectangle with round corners, a star, a circle, a bar with round ends. */
export const rect = (w, h, r = 0.05) => [[-w / 2, -h / 2, r], [w / 2, -h / 2, r], [w / 2, h / 2, r], [-w / 2, h / 2, r]];
export const star = (r, inner = r * 0.52, round = r * 0.13, points = 5) => [...Array(points * 2)].map((_, i) => { const a = Math.PI / 2 + (i * Math.PI) / points, k = i % 2 ? inner : r; return [Math.cos(a) * k, Math.sin(a) * k, round]; });
export const disc = (r, n) => [...Array((n = segs(n, r)))].map((_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r, r * 0.6]);
export const clockwise = (outline) => [...outline].reverse();

/** Bend a shape: map moves one point [x, y, z] to another. The light follows. */
export function bend(g, map) {
  const p = g.attributes.position, q = g.attributes.normal, e = 1e-3, m = [];
  delete g.finer; for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], to = map(v), n = [q.getX(i), q.getY(i), q.getZ(i)];
    for (let k = 0; k < 3; k++) { const a = [...v], b = [...v]; a[k] += e; b[k] -= e; const A = map(a), B = map(b); m[k] = [(A[0] - B[0]) / (2 * e), (A[1] - B[1]) / (2 * e), (A[2] - B[2]) / (2 * e)]; }
    const x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], c = [x(m[1], m[2]), x(m[2], m[0]), x(m[0], m[1])];
    const o = [0, 1, 2].map((k) => c[0][k] * n[0] + c[1][k] * n[1] + c[2][k] * n[2]), l = Math.hypot(...o) || 1;
    p.setXYZ(i, ...to); q.setXYZ(i, o[0] / l, o[1] / l, o[2] / l);
  }
  if (g.solid?.box) { g.computeBoundingBox(); const c = g.boundingBox.getCenter(new Vector3()), s = g.boundingBox.getSize(new Vector3()); g.solid = { ...g.solid, box: [s.x / 2, s.y / 2, s.z / 2], mid: [c.x, c.y, c.z] }; }
  return g;
}
/** Narrower toward one end: x and z scaled by kx, kz at the top (y = +h/2), untouched at the bottom. */
export const taper = (g, h, kx, kz = kx, shift = 0) => bend(g, ([x, y, z]) => { const t = y / h + 0.5; return [x * (1 + (kx - 1) * t), y, z * (1 + (kz - 1) * t) + shift * t]; });

/** A pipe, a rope, a limb along points [x, y, z]: r0 thick at its start, r1 at its end (or r0 a function of the way, 0…1), round at both ends. smooth: steps between two points of a soft curve through all of them; 0: straight from point to point. */
export function tube(points, r0, r1 = r0, { sides = 12, smooth = 5, closed = false, caps = true } = {}) {
  if (fine !== 1) smooth = Math.ceil(smooth * fine);
  sides = Math.max(fine === 1 || sides < 7 ? sides : Math.round(sides * fine), Math.min(18, need(typeof r0 === "function" ? Math.max(r0(0), r0(0.5), r0(1)) : Math.max(r0, r1))));
  const P = points.map((p) => new Vector3(...p)), n = smooth ? (points.length - (closed ? 0 : 1)) * smooth : points.length - (closed ? 0 : 1), curve = smooth && new CatmullRomCurve3(P, closed, "centripetal"), line = [...Array(n + 1)].map((_, i) => (curve ? curve.getPoint(i / n) : P[i % P.length].clone())), thick = typeof r0 === "function" ? r0 : (t) => r0 + (r1 - r0) * t;
  const pos = [], nor = [], idx = [], way = line.map((p, i) => new Vector3().subVectors(line[closed && i === n ? 1 : Math.min(n, i + 1)], line[closed && !i ? n - 1 : Math.max(0, i - 1)]).normalize()), u = new Vector3(), v = new Vector3();
  u.set(0, 1, 0).cross(way[0]); if (u.lengthSq() < 1e-4) u.set(1, 0, 0).cross(way[0]); u.normalize();
  // out: how far it leans toward the end there; a round cap is three more rings that grow smaller.
  const circle = (p, w, r, lean) => { v.crossVectors(w, u).normalize(); u.crossVectors(v, w).normalize(); const c = Math.cos(lean), s = Math.sin(lean); for (let k = 0; k <= sides; k++) { const a = (k / sides) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), d = [0, 1, 2].map((j) => (u.getComponent(j) * x + v.getComponent(j) * y) * c + w.getComponent(j) * s); pos.push(p.x + d[0] * r, p.y + d[1] * r, p.z + d[2] * r); nor.push(...d); } };
  let rows = 0; const cap = (i, side) => { const list = [1.5, 1, 0.5]; for (const a of side < 0 ? list : list.reverse()) { circle(line[i], way[i], thick(i / n), side * a); rows++; } };
  if (caps && !closed) cap(0, -1); line.forEach((p, i) => { circle(p, way[i], thick(i / n), 0); rows++; }); if (caps && !closed) cap(n, 1);
  for (let j = 0; j < rows - 1; j++) for (let k = 0; k < sides; k++) { const a = j * (sides + 1) + k, b = a + 1, c = a + sides + 1, e = c + 1; idx.push(a, b, c, b, e, c); }
  const g = geometry(pos, nor, idx, null); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new Vector3()), s = g.boundingBox.getSize(new Vector3());
  g.solid = n < 3 || Math.min(s.x, s.y, s.z) < 0.3 ? { box: [s.x / 2, s.y / 2, s.z / 2], r: thick(0), mid: [c.x, c.y, c.z] } : null; // A bent one would throw its shade over all it bends around.
  return g;
}
/** A cog, its face toward +z: outer radius, teeth, thickness, hole. */
export function cog(r, teeth = 10, d = 0.12, hole = r * 0.3, b = 0.012) {
  const deep = r * 0.2, out = []; for (let i = 0; i < teeth; i++) for (const [t, k, round] of [[0, r - deep, 0.02], [0.18, r, 0.03], [0.46, r, 0.03], [0.64, r - deep, 0.02]]) { const a = ((i + t) / teeth) * Math.PI * 2; out.push([Math.cos(a) * k, Math.sin(a) * k, round * r]); }
  return plate(out, d, b, { steps: 1, holes: hole ? [clockwise(disc(hole, 18))] : [] });
}
/** A screw's head, six sides, its face toward +z. */
export const bolt = (r = 0.04, d = 0.03) => plate([...Array(6)].map((_, i) => [Math.cos((i / 6) * Math.PI * 2) * r, Math.sin((i / 6) * Math.PI * 2) * r, r * 0.3]), d, Math.min(r, d) * 0.28, { steps: 1, rim: 1, back: false });
/** A round thing that is not quite a ball: a crown, a cloud, a stone. swell: how much its lumps stand out, lumps: how many. seed: another one. */
export function lump(r = 1, { seg = 28, swell = 0.2, lumps = 14, seed = 0, flat = 1 } = {}) {
  const out = [...Array(lumps)].map((_, i) => { const y = 1 - (2 * i + 1) / lumps, k = Math.sqrt(1 - y * y), a = i * 2.39996 + seed * 1.7; return [Math.cos(a) * k, y, Math.sin(a) * k]; }), near = 1 - 2.1 / lumps, top = 1 - near, g = ball(1, r === 1 ? seg : Math.max(seg, Math.ceil(need(r) * 1.25))), p = g.attributes.position, q = g.attributes.normal, high = (x, y, z) => { let m = -1; for (const o of out) m = Math.max(m, o[0] * x + o[1] * y + o[2] * z); return 1 + swell * (Math.sqrt(Math.max(0, m - near) / top) - 0.55); }, e = 0.03;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = high(x, y, z), at = new Vector3(x, y, z), a = Math.abs(y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0), u = new Vector3().crossVectors(a, at).normalize(), v = new Vector3().crossVectors(at, u), to = (d, s) => { const w = at.clone().addScaledVector(d, s).normalize(); return w.multiplyScalar(high(w.x, w.y, w.z)); };
    const nx = to(u, e).sub(to(u, -e)).cross(to(v, e).sub(to(v, -e))).normalize(); nx.y /= flat; nx.normalize();
    p.setXYZ(i, x * h * r, y * h * r * flat, z * h * r); q.setXYZ(i, nx.x, nx.y, nx.z);
  }
  g.solid = { box: [r * 0.8, r * 0.8 * flat, r * 0.8], r: r * 0.6 }; delete g.finer; return g;
}
/** Ground, water, cloth, skin: a sheet over a net of nu × nv. at(u, v) → [x, y, z], u and v from 0 to 1; what he sees is the side where u goes to the right and v up or away. tint(x, y, z, u, v) → [r, g, b], times its paint. */
export function sheet(nu, nv, at, tint) {
  const w = nu + 1, pos = new Float32Array(w * (nv + 1) * 3), nor = new Float32Array(pos.length), idx = [], e = 1e-3;
  for (let j = 0, o = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, o += 3) {
    const u = i / nu, v = j / nv, p = at(u, v), a = at(u - e, v), b = at(u + e, v), c = at(u, v - e), d = at(u, v + e), x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n) || 1;
    pos.set(p, o); nor.set([n[0] / l, n[1] / l, n[2] / l], o);
    if (i < nu && j < nv) { const k = j * w + i; idx.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); }
  }
  const g = geometry(pos, nor, idx, null);
  if (tint) { g.tint = new Float32Array(pos.length); for (let j = 0, o = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, o += 3) g.tint.set(tint(pos[o], pos[o + 1], pos[o + 2], i / nu, j / nv), o); }
  return g;
}

/** A colour that changes softly over a shape: f(x, y, z, nx, ny, nz) → a number or [r, g, b], times its paint; nx, ny, nz: where the surface looks there. The shape it is made from stays as it was. */
export function tinted(g, f) {
  const p = g.attributes.position.array, q = g.attributes.normal.array, out = new BufferGeometry(), t = (out.tint = new Float32Array(p.length));
  for (let i = 0; i < p.length; i += 3) { const k = f(p[i], p[i + 1], p[i + 2], q[i], q[i + 1], q[i + 2]); if (typeof k === "number") t[i] = t[i + 1] = t[i + 2] = k; else t.set(k, i); }
  for (const k of ["position", "normal"]) out.setAttribute(k, g.attributes[k]);
  out.setIndex(g.index); out.solid = g.solid; return out;
}

// ---------- parts ----------
const V = new Vector3(), Q = new Quaternion(), E = new Euler(), ONE = new Vector3(1, 1, 1), C = new Color();
/** at: place. turn: angles in degrees around x, y, z. size: one number or three (a negative one makes a mirror picture). */
const place = (at = [0, 0, 0], turn = [0, 0, 0], size = 1) => new Matrix4().compose(V.fromArray(at).clone(), Q.setFromEuler(E.set(...turn.map((d) => (d * Math.PI) / 180))).clone(), typeof size === "number" ? new Vector3(size, size, size) : new Vector3(...size));

export class Part {
  /** name: what the whole of it is called, wherever it is joined in or drawn by itself. how: how it moves when touched (answer.js). */
  constructor(name, how) { this.pieces = []; this.group = null; this.name = name; this.how = how; }
  /** Everything added in `build` belongs together: touched, it moves as one and says its name (answer.js). { name, how } */
  thing(what, build) { const was = this.group; this.group = what || {}; build(this); this.group = was; return this; }
  /** paint: { c: colour, r: rough 0…1, m: metal 0…1, g: glow 0…1, s: surface, sway } (colors.js). quiet: throws no shade on its neighbours. */
  add(shape, paint, at, turn, size = 1, quiet = false) { this.pieces.push({ shape: sized(shape, size), paint, m: place(at, turn, size), quiet, of: this.group }); return this; }
  /** The same piece left and right. */
  pair(shape, paint, at, turn = [0, 0, 0], size = 1) {
    const k = typeof size === "number" ? [size, size, size] : size;
    this.add(shape, paint, at, turn, size);
    const mirror = new Matrix4().makeScale(-1, 1, 1).multiply(place(at, turn, k));
    this.pieces.push({ shape: sized(shape, k), paint, m: mirror, quiet: false, of: this.group });
    return this;
  }
  /** Everything of another part, moved. It is a thing of its own, unless its things are named already. */
  join(part, at, turn, size) { const m = place(at, turn, size), of = new Map([[null, this.group || (part.name ? { name: part.name, how: part.how } : {})]]); for (const p of part.pieces) { const was = p.of || null; if (!of.has(was)) of.set(was, { ...was }); this.pieces.push({ ...p, m: m.clone().multiply(p.m), of: of.get(was) }); } return this; }
  /** One geometry: position, normal, colour, and look = rough, metal, glow, shade. from: the point it will turn around. */
  build(from = [0, 0, 0], shade = 1) {
    let count = 0, many = 0;
    for (const { shape } of this.pieces) { count += shape.attributes.position.count; many += shape.index.count; }
    const things = []; // Which points belong together.
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3), look = new Float32Array(count * 4), idx = count > 65535 ? new Uint32Array(many) : new Uint16Array(many), solids = [];
    const back = new Matrix4().makeTranslation(-from[0], -from[1], -from[2]), M = new Matrix4();
    let o = 0, f = 0;
    for (const { shape, paint, m, quiet, of } of this.pieces) {
      if (of) { const last = things.at(-1); if (last?.of === of) last.to = o + shape.attributes.position.count; else things.push({ of, name: of.name, how: of.how, from: o, to: o + shape.attributes.position.count }); }
      M.multiplyMatrices(back, m);
      const flip = M.determinant() < 0, p = shape.attributes.position, q = shape.attributes.normal, inv = new Matrix4().copy(M).invert(), ne = inv.elements;
      C.set(paint.c);
      if (!quiet && shape.solid) { const s = new Vector3().setFromMatrixScale(M); solids.push({ inv, ...shape.solid, k: Math.min(s.x, s.y, s.z), at: new Vector3(...(shape.solid.mid || [0, 0, 0])).applyMatrix4(M), reach: Math.hypot(...(shape.solid.box || [shape.solid.tube[0], shape.solid.tube[1], shape.solid.tube[0]])) * Math.max(s.x, s.y, s.z) }); }
      const pa = p.array, qa = q.array, e = M.elements, n = p.count, tint = shape.tint, made = SURFACE[paint.s] || 0, sway = made === SURFACE.leaf ? paint.sway || 0 : made === SURFACE.water ? paint.sway ?? null : null, rough = paint.r ?? 0.35, metal = (paint.m ?? 0) + 2 * made, glow = sway === null ? paint.g ?? 0 : typeof sway === "number" ? sway : 0;
      for (let i = 0, a = 0, b = o * 3, c = o * 4; i < n; i++, a += 3, b += 3, c += 4) {
        let x = pa[a], y = pa[a + 1], z = pa[a + 2];
        pos[b] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[b + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[b + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        x = qa[a]; y = qa[a + 1]; z = qa[a + 2]; // Normals go through the inverse, turned over.
        const nx = ne[0] * x + ne[1] * y + ne[2] * z, ny = ne[4] * x + ne[5] * y + ne[6] * z, nz = ne[8] * x + ne[9] * y + ne[10] * z, l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        nor[b] = nx * l; nor[b + 1] = ny * l; nor[b + 2] = nz * l;
        col[b] = C.r; col[b + 1] = C.g; col[b + 2] = C.b; if (tint) { col[b] *= tint[a]; col[b + 1] *= tint[a + 1]; col[b + 2] *= tint[a + 2]; }
        look[c] = rough; look[c + 1] = metal; look[c + 2] = glow; look[c + 3] = 1;
        if (typeof sway === "function") look[c + 2] = sway(pos[b], pos[b + 1], pos[b + 2]); // How far the wind moves this very point.
      }
      const ix = shape.index;
      const ia = ix.array, u = flip ? 2 : 1, v = flip ? 1 : 2;
      for (let i = 0; i < ia.length; i += 3) { idx[f++] = o + ia[i]; idx[f++] = o + ia[i + u]; idx[f++] = o + ia[i + v]; }
      o += p.count;
    }
    if (shade) corners(pos, nor, look, solids, shade);
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3)); g.setAttribute("normal", new BufferAttribute(nor, 3)); g.setAttribute("color", new BufferAttribute(col, 3)); g.setAttribute("look", new BufferAttribute(look, 4));
    g.setIndex(new BufferAttribute(idx, 1));
    if (things.length) g.things = things;
    if (this.name) g.userData = { name: this.name, how: this.how };
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }
}

/** The mirror picture of a finished shape, left for right. */
export function mirrored(g) {
  const out = g.clone(), p = out.attributes.position.array, n = out.attributes.normal.array, x = out.index.array;
  for (let i = 0; i < p.length; i += 3) { p[i] = -p[i]; n[i] = -n[i]; }
  for (let i = 0; i < x.length; i += 3) { const a = x[i + 1]; x[i + 1] = x[i + 2]; x[i + 2] = a; }
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}

/* Shade in the corners: from every point a few steps out along its direction; where another solid is nearer than the step, less light gets in. */
const STEPS = [0.035, 0.09, 0.2, 0.42], CELL = 0.5;
function corners(pos, nor, look, solids, shade) {
  const cells = new Map(), mid = new Vector3();
  // Every solid as plain numbers: twelve of its matrix, its middle, its kind and sizes.
  const S = solids.map((s) => { const e = s.inv.elements, m = s.mid || [0, 0, 0]; return Float64Array.of(e[0], e[4], e[8], e[12] - m[0], e[1], e[5], e[9], e[13] - m[1], e[2], e[6], e[10], e[14] - m[2], s.k, s.box ? 0 : 1, ...(s.box || [s.tube[0], s.tube[1], s.hole ?? -1])); });
  for (let i = 0, n = pos.length / 3; i < n; i++) {
    const X = pos[i * 3], Y = pos[i * 3 + 1], Z = pos[i * 3 + 2], NX = nor[i * 3], NY = nor[i * 3 + 1], NZ = nor[i * 3 + 2];
    // Only what stands near counts, looked up once for each little cube of space.
    const cx = Math.floor(X / CELL), cy = Math.floor(Y / CELL), cz = Math.floor(Z / CELL), key = (cx * 4099 + cy) * 4099 + cz;
    let near = cells.get(key);
    if (!near) { mid.set((cx + 0.5) * CELL, (cy + 0.5) * CELL, (cz + 0.5) * CELL); near = S.filter((_, j) => mid.distanceTo(solids[j].at) < solids[j].reach + 0.45 + CELL * 0.87); cells.set(key, near); }
    let dark = 0, k = 1;
    for (let j = 0; j < 4; j++) {
      const h = STEPS[j], px = X + NX * h, py = Y + NY * h, pz = Z + NZ * h;
      let d = h;
      for (let a = 0; a < near.length && d > 0; a++) {
        const s = near[a], x = s[0] * px + s[1] * py + s[2] * pz + s[3], y = s[4] * px + s[5] * py + s[6] * pz + s[7], z = s[8] * px + s[9] * py + s[10] * pz + s[11];
        let far;
        if (s[13] === 0) { const u = Math.abs(x) - s[14], v = Math.abs(y) - s[15], w = Math.abs(z) - s[16], u0 = u > 0 ? u : 0, v0 = v > 0 ? v : 0, w0 = w > 0 ? w : 0; far = u0 || v0 || w0 ? Math.sqrt(u0 * u0 + v0 * v0 + w0 * w0) : Math.max(u, v, w); }
        else { const r = Math.sqrt(x * x + z * z), u = s[16] >= 0 ? Math.max(r - s[14], s[16] - r) : r - s[14], v = Math.abs(y) - s[15], u0 = u > 0 ? u : 0, v0 = v > 0 ? v : 0; far = u0 || v0 ? Math.sqrt(u0 * u0 + v0 * v0) : Math.max(u, v); }
        far *= s[12];
        if (far < d) d = far;
      }
      dark += ((h - (d > 0 ? d : 0)) / h) * k; k *= 0.72;
    }
    look[i * 4 + 3] = Math.max(0.16, 1 - 0.42 * dark * shade);
  }
}
