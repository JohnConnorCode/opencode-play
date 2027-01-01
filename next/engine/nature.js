/* Everything that grows, for every screen. Each function gives a Part (shape.js) standing on y = 0 round the y axis: join it into a bigger one, or build it once and draw it many times.
     tree({ kind, seed, size, far, snow })   kind: round, tall, birch, fir, palm, apple, blossom. far: the same tree with few triangles
     bush({ snow })  hedge({ long, snow })  stone({ moss, snow })  rocks()  log({ long })  stump()  mushroom({ color })  flower({ kind, color })  reeds()  fence({ long })  lantern({ color })  tuft()
     scatter({ many, seed, inside, far, wide })   points that keep apart, for laying plants
   For a tree of one's own: chance, knob, cut, lay, at, pipe, leaf, roots, windy, crown.
   All take { seed, size }: another seed, another plant. What the wind moves is measured in the plant's own measures, so it holds wherever the plant is put. */
import { C, like } from "./colors.js";
import { Part, bend, coarse, lathe, need, tinted, tube } from "./shape.js";
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Euler, Matrix3, Matrix4, Quaternion, Vector3 } from "./three.js";
import { SURFACE } from "./paint.js";
import { clamp } from "./move.js";

const TAU = Math.PI * 2, UP = new Vector3(0, 1, 0);
/** The same seed, the same row of numbers. */
export function chance(seed = 0) {
  let a = Math.imul(seed + 7, 2654435761) | 0;
  const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.in = (low, high) => low + (high - low) * f(); f.of = (list) => list[(f() * list.length) | 0];
  return f;
}
const SHAPES = new Map(), kept = (key, make) => SHAPES.get(key) || SHAPES.set(key, make()).get(key);
/** A place, a turn in degrees and a size as one matrix. */
export const at = (p = [0, 0, 0], turn = [0, 0, 0], size = 1) => new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(...turn.map((d) => (d * Math.PI) / 180))), typeof size === "number" ? new Vector3(size, size, size) : new Vector3(...size));
// A frame that looks along y, its face toward z as near as it can.
const frame = (y, z, p, s = 1, wide = 1) => { const Y = y.clone().normalize(), Z = z.clone().addScaledVector(Y, -z.dot(Y)).normalize(), X = new Vector3().crossVectors(Y, Z); return new Matrix4().makeBasis(X.multiplyScalar(s * wide), Y.multiplyScalar(s), Z.multiplyScalar(s)).setPosition(p); };

/** A shape from points and faces. Every group of faces has its own light, so its rim stays crisp. up: the light leans toward the sky. */
export function mesh(P, groups, up = 0, solid = null) {
  const pos = [], nor = [], idx = [], a = new Vector3(), b = new Vector3(), o = new Vector3();
  for (const faces of groups) {
    const seen = new Map(), sum = [], base = pos.length / 3;
    const point = (i) => { if (!seen.has(i)) { seen.set(i, pos.length / 3); pos.push(...P[i]); sum.push(new Vector3()); } return seen.get(i); };
    for (const t of faces) {
      const v = t.map(point); o.fromArray(P[t[0]]); a.fromArray(P[t[1]]).sub(o); b.fromArray(P[t[2]]).sub(o); a.cross(b);
      for (const i of v) sum[i - base].add(a); idx.push(...v);
    }
    for (const n of sum) { n.normalize(); n.y += up; n.normalize(); nor.push(n.x, n.y, n.z); }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx);
  g.solid = solid; return g;
}
/** Turned round the y axis, as lathe, but cheap and free to wave: line(angle) gives [radius, y] from the bottom up on the outside. */
export function turned(seg, line, solid) {
  const P = [], faces = [], id = [];
  for (let i = 0; i < seg; i++) { const a = (i / seg) * TAU; id.push(line(a).map(([r, y], j) => (i && r < 1e-4 ? id[0][j] : P.push([Math.sin(a) * r, y, Math.cos(a) * r]) - 1))); }
  for (let i = 0; i < seg; i++) for (let j = 0; j < id[0].length - 1; j++) {
    const n = (i + 1) % seg, a = id[i][j], b = id[i][j + 1], c = id[n][j], e = id[n][j + 1];
    if (a !== c) faces.push([a, c, b]); if (b !== e) faces.push([b, c, e]);
  }
  return mesh(P, [faces], 0, solid);
}
// A ball of even triangles, n steps along each of twenty sides.
const sphere = (n) => kept("sphere" + n, () => {
  const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => new Vector3(...v).normalize());
  const P = [], faces = [], seen = new Map();
  for (const f of [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]) {
    const point = (i, j) => { const p = new Vector3().addScaledVector(V[f[0]], (n - i - j) / n).addScaledVector(V[f[1]], i / n).addScaledVector(V[f[2]], j / n).normalize(), k = p.toArray().map((x) => Math.round(x * 1000)).join(); if (!seen.has(k)) seen.set(k, P.push(p) - 1); return seen.get(k); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) { faces.push([point(i, j), point(i + 1, j), point(i, j + 1)]); if (i + j < n - 1) faces.push([point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)]); }
  }
  return { P, faces };
});
// How many steps a lump this big takes until nobody sees a corner on it. It is no true circle: a point of the screen beside it does not show.
const grain = (r, swell = 0) => Math.min(9, Math.max(2, Math.ceil(need(r) * 0.125 + (swell > 0.05 ? 0.6 : 0))));
/** A lump of radius 1 with even triangles (20 × n × n, or as many as its size takes where it is laid). g.high(direction): how far out it stands there. */
export function knob(n, how = {}) {
  const { lumps = 14, swell = 0.22, seed = 0 } = how;
  return kept(`knob ${n} ${lumps} ${swell} ${seed}`, () => {
    const out = [...Array(lumps)].map((_, i) => { const y = 1 - (2 * i + 1) / lumps, k = Math.sqrt(1 - y * y), a = i * 2.39996 + seed * 1.7; return new Vector3(Math.cos(a) * k, y, Math.sin(a) * k); }), near = 1 - 2.1 / lumps;
    const high = (v) => { let m = -1; for (const o of out) m = Math.max(m, o.dot(v)); return 1 + swell * (Math.sqrt(Math.max(0, m - near) / (1 - near)) - 0.55); };
    const { P, faces } = sphere(n), pos = [], nor = [], e = 0.06;
    for (const v of P) {
      const h = high(v), u = new Vector3().crossVectors(Math.abs(v.y) > 0.9 ? new Vector3(1, 0, 0) : UP, v).normalize(), w = new Vector3().crossVectors(v, u), to = (d, s) => { const p = v.clone().addScaledVector(d, s).normalize(); return p.multiplyScalar(high(p)); };
      pos.push(v.x * h, v.y * h, v.z * h); nor.push(...to(u, e).sub(to(u, -e)).cross(to(w, e).sub(to(w, -e))).normalize().toArray());
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(faces.flat());
    g.solid = { box: [0.78, 0.78, 0.78], r: 0.66 }; g.high = high; g.finer = (r) => { const k = grain(r, swell); return k > n ? knob(k, how) : g; }; return g;
  });
}
/** A shape without the faces `gone` names: it gets the middle of a face, as the shape is written down. */
export function cut(g, gone, grow) {
  const p = g.attributes.position.array, q = g.attributes.normal.array, x = g.index.array, pos = [], nor = [], idx = [], seen = new Map();
  for (let i = 0; i < x.length; i += 3) {
    const t = [x[i], x[i + 1], x[i + 2]], mid = [0, 1, 2].map((j) => (p[t[0] * 3 + j] + p[t[1] * 3 + j] + p[t[2] * 3 + j]) / 3);
    if (gone(mid, t.map((v) => [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]]))) continue;
    for (const v of t) { if (!seen.has(v)) { seen.set(v, pos.length / 3); const k = grow ? grow(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]) : 1; pos.push(p[v * 3] * k, p[v * 3 + 1] * k, p[v * 3 + 2] * k); nor.push(q[v * 3], q[v * 3 + 1], q[v * 3 + 2]); } idx.push(seen.get(v)); }
  }
  const out = new BufferGeometry();
  out.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); out.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); out.setIndex(idx);
  out.solid = g.solid; return out;
}
/** One piece laid into a part by its matrix. wind: (x, y, z) → 0…1 in the plant's own measures: how far each point goes with the wind. */
export function lay(p, g, paint, m, wind) {
  if (g.finer && m) g = g.finer(m.getMaxScaleOnAxis()); m ||= new Matrix4();
  if (wind) {
    const a = g.attributes.position, v = new Vector3(), w = new Float32Array(a.count); let n = 0;
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); w[i] = wind(v.x, v.y, v.z); }
    paint = like(paint, { s: "leaf", sway: () => w[n++ % w.length] }); // Built point by point, in order: this holds after any join.
  }
  p.pieces.push({ shape: g, paint, m, quiet: !g.solid, of: p.group });
  return p;
}
const sized = (p, size) => { if (size !== 1) { const m = at([0, 0, 0], [0, 0, 0], size); for (const x of p.pieces) x.m.premultiply(m); } return p; };
/** pipe(points, r0, r1, sides, smooth, caps): a trunk or limb through [x, y, z] points, r0 thick at its start, r1 at its end (r0 may be a function of 0…1). */
export const pipe = (points, r0, r1, sides = 6, smooth = 3, caps = false) => { const g = tube(points, r0, r1, { sides, smooth, caps }); g.solid = null; return g; };

/** leaf(): the shape of one thick pointed leaf, one long from its foot along y, its face toward +z, the tip bent back. Lay it with lay(). */
export const leaf = () => kept("leaf", () => mesh([[0, 0, 0], [0.31, 0.45, 0], [0, 1, -0.12], [-0.31, 0.45, 0], [0, 0.48, 0.15]], [[[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], [[0, 2, 1], [0, 3, 2]]]));
/** roots(): the shape of five root feet for a trunk of radius 1 (lay it with at() sized to the trunk); it reaches 2.5 wide of the middle. */
export const roots = () => kept("roots", () => { const g = bend(turned(30, () => [[1.75, -0.2], [1.3, 0.3], [1.02, 1], [0.86, 2]], null), ([x, y, z]) => { const k = 1 + 0.45 * Math.max(0, Math.cos(Math.atan2(x, z) * 5)) ** 2 * clamp(1 - y / 1.2); return [x * k, y, z * k]; }); g.solid = null; return g; });

/** windy(from, top, reach, most): the wind of a tree, (x, y, z) → 0…most: nothing up to the height `from`, most at `top` and `reach` wide of the y axis. */
export const windy = (from, top, reach, most = 0.6) => (x, y, z) => clamp((y - from) / (top - from)) ** 0.8 * most * (0.55 + 0.45 * clamp(Math.hypot(x, z) / reach));

/* Many leaves as one shape: [{ p: its foot, y: where its tip looks, z: where its face looks, size, wide, c: [r, g, b] times the paint, tip: the same for its tip }].
   Round leaves with soft light: each has the light of the crown it lies on and only leans a little, so they shimmer and never look cut out. */
const BLADE = [[0, 0, 0], [0.27, 0.3, 0.03], [0.25, 0.7, 0.02], [0, 1, -0.1], [-0.25, 0.7, 0.02], [-0.27, 0.3, 0.03], [0, 0.5, 0.12]].map(([x, y, z]) => { const l = Math.hypot(x * 1.5, (y - 0.4) * 0.7, 1); return [x, y, z, (x * 1.5) / l, ((y - 0.4) * 0.7) / l, 1 / l]; });
export function foliage(list) {
  const n = list.length, pos = new Float32Array(n * 21), nor = new Float32Array(n * 21), tint = new Float32Array(n * 21), idx = [], X = new Vector3(), Y = new Vector3(), Z = new Vector3(); let o = 0;
  list.forEach(({ p, y, z, size = 1, wide = 1, c = [1, 1, 1], tip = c }, i) => {
    Y.copy(y).normalize(); Z.copy(z).addScaledVector(Y, -z.dot(Y)).normalize(); X.crossVectors(Y, Z);
    for (const [a, b, d, u, v, w] of BLADE) for (let k = 0; k < 3; k++, o++) { const x = X.getComponent(k), t = Y.getComponent(k), f = Z.getComponent(k); pos[o] = p.getComponent(k) + size * (a * wide * x + b * t + d * f); nor[o] = u * x + v * t + w * f; tint[o] = c[k] + (tip[k] - c[k]) * b * b; }
    for (let k = 0; k < 6; k++) idx.push(i * 7 + 6, i * 7 + k, i * 7 + ((k + 1) % 6));
  });
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(pos, 3)); g.setAttribute("normal", new BufferAttribute(nor, 3)); g.setIndex(idx); g.tint = tint; g.solid = null; return g;
}
const A = new Color(), B = new Color(), share = (paint, of) => { A.set(paint.c); B.set(of.c); return [A.r / B.r, A.g / B.g, A.b / B.b]; }, times = (c, k) => [c[0] * k, c[1] * k, c[2] * k], darker = (paint, k) => like(paint, { c: new Color(paint.c).multiplyScalar(k) });

// White that stays white where the wind moves it (what moves is shaded as a leaf, which takes blue away).
const SNOWLEAF = like(C.snow, { c: new Color(0.96, 0.97, 1.18) });
/** crown(p, r, blobs, { lumps, swell, wind, long, greens, spice, thick, up, snow }): lumps grown into one crown and dressed in leaves all over, any size.
    r: chance(seed). blobs: [x, y, z, radius, tall, paint]. long: a leaf. greens: other colours among the leaves, spice: how many of them, 0…1. thick: how close the leaves lie, 1 hides the crown. up: -1 leaves hang, 1 they stand. */
export function crown(p, r, blobs, { lumps = 14, swell = 0.24, wind, leaves = 1, long = 0.25, greens = [C.leaf2, C.leaf3], spice = 0.22, thick = 0.72, up = -1, snow = false }) {
  const made = blobs.map(([x, y, z, rad, tall = 1], i) => { const m = at([x, y, z], [0, r() * 360, 0], [rad, rad * tall, rad]); return { m, inv: m.clone().invert(), g: knob(leaves ? Math.max(3, grain(rad * 0.4, swell)) : grain(rad, swell), { lumps, swell, seed: (i + (r() * 4 | 0)) % 4 }) }; });
  const v = new Vector3(), inside = (world, i, k) => made.some((o, j) => j !== i && v.copy(world).applyMatrix4(o.inv).length() < k), size = long * 0.86, low = Math.min(...blobs.map((b) => b[1] - b[3])), top = Math.max(...blobs.map((b) => b[1] + b[3]));
  made.forEach(({ m, g }, i) => {
    const hidden = (_, corner) => corner.every((c) => inside(new Vector3(...c).applyMatrix4(m), i, 1 - swell * 0.62)), rad = blobs[i][3], paint = blobs[i][5] || C.leaf;
    lay(p, cut(g, hidden), darker(paint, leaves ? 0.74 : 1), m, wind);
    if (snow) cushion(p, g, m, wind ? SNOWLEAF : C.snow, SNOW, i, hidden, wind);
    if (!leaves) return;
    const n = Math.round((thick * 4 * Math.PI * rad * rad) / (size * size * 0.34)), turn = r() * TAU, lean = new Matrix3().getNormalMatrix(m), list = [];
    for (let k = 0; k < n; k++) {
      const y = 1 - (2 * k + 1) / n, s = Math.sqrt(1 - y * y), d = new Vector3(Math.cos(k * 2.39996 + turn) * s, y, Math.sin(k * 2.39996 + turn) * s); if (snow && y > SNOW + 0.16) continue;
      const at_ = d.clone().multiplyScalar(g.high(d)).applyMatrix4(m); if (inside(at_, i, 0.97)) continue;
      const z = d.applyNormalMatrix(lean), away = new Vector3(at_.x, 0, at_.z).normalize(), go = new Vector3(away.x * 0.5 + r.in(-0.5, 0.5), up, away.z * 0.5 + r.in(-0.5, 0.5)); go.addScaledVector(z, -go.dot(z)); if (go.lengthSq() < 0.02) go.copy(away).add(z); go.normalize().addScaledVector(z, 0.34);
      const light = (0.86 + 0.26 * clamp((at_.y - low) / (top - low))) * r.in(0.92, 1.08), c = times(r() < spice ? share(r.of(greens), paint) : [1, 1, 1], light), long_ = size * r.in(0.85, 1.2);
      list.push({ p: at_.addScaledVector(go, -long_ * 0.35).addScaledVector(z, long_ * 0.05), y: go, z: z.clone().add(v.set(r.in(-0.25, 0.25), r.in(-0.1, 0.25), r.in(-0.25, 0.25))), size: long_, c: times(c, 0.86), tip: times(c, 1.14) });
    }
    if (list.length) lay(p, foliage(list), paint, undefined, wind);
  });
}

/** Winter on whatever stands outside: all that is green and looks up lies under snow, softly from one colour into the other. o: a thing made of built parts. */
export function snowed(o) {
  A.copy(SNOWLEAF.c); o.traverse((m) => {
    const g = m.geometry; if (!g?.attributes.look || g.userData.snowed) return; const { color, look, normal } = g.attributes; (g.userData ||= {}).snowed = true;
    for (let i = 0; i < color.count; i++) { if (Math.floor(look.getY(i) / 2 + 0.01) !== SURFACE.leaf) continue; const k = clamp((normal.getY(i) - 0.3) / 0.4), s = k * k * (3 - 2 * k); if (s) color.setXYZ(i, color.getX(i) + (A.r - color.getX(i)) * s, color.getY(i) + (A.g - color.getY(i)) * s, color.getZ(i) + (A.b - color.getZ(i)) * s); }
    color.needsUpdate = true;
  });
  return o;
}

/** A broad tree: a trunk on root feet, limbs into the crown. */
function broad(p, r, far, { snow, path, thick, blobs, limbs = 3, bark = C.bark, feet = true, top, reach, ...more }) {
  const wind = windy(path[1][1], top, reach);
  const girth = (t) => thick[0] + (thick[1] - thick[0]) * Math.min(1, t * 1.3);
  lay(p, pipe(path, girth, 0, far ? 5 : 9, far ? 1 : 3), bark, undefined, wind);
  if (feet && !far) lay(p, roots(), bark, at([path[0][0], 0, path[0][2]], [0, r() * 72, 0], [thick[0] * 0.98, thick[0] * 0.9, thick[0] * 0.98]), () => 0);
  const fork = path[path.length - 2];
  if (!far) for (const [x, y, z] of blobs.slice(1, 1 + limbs)) lay(p, pipe([[fork[0] * 0.9, fork[1] - 0.2, fork[2] * 0.9], [fork[0] + (x - fork[0]) * 0.45, fork[1] + (y - fork[1]) * 0.3, fork[2] + (z - fork[2]) * 0.45], [x, y - 0.05, z]], thick[1] * 0.78, thick[1] * 0.36), bark, undefined, wind);
  crown(p, r, far ? blobs.slice(0, 4) : blobs, { ...more, snow, wind, thick: far ? 0.6 : 0.72, long: (more.long || 0.25) * (far ? 1.75 : 1) });
}
// Some knobs round a middle one.
const round = (r, n, far, high, rad, paints) => { const a0 = r() * TAU; return [...Array(n)].map((_, i) => { const a = a0 + (i / n) * TAU + r.in(-0.25, 0.25), d = r.in(far * 0.9, far * 1.08); return [Math.sin(a) * d, r.in(...high), Math.cos(a) * d * 0.85, r.in(...rad), 0.92, paints[i % paints.length]]; }); };

const GREENS = [C.leaf2, C.leaf3, C.grass2, C.leaf3];
const TREES = {
  round(p, r, far, snow) {
    const x = r.in(-0.17, 0.17), z = r.in(-0.08, 0.08);
    const blobs = [[x * 0.4, 1.87, -0.04, 0.68, 0.98, C.leaf], ...round(r, r() < 0.5 ? 3 : 4, 0.6, [1.52, 2], [0.4, 0.5], [C.leaf2, C.leaf3, C.leaf, C.leaf3])];
    broad(p, r, far, { snow, path: [[0, -0.03, 0], [x, 0.5, z], [x * 0.7, 1.05, z * 0.6], [x * 0.3, 1.6, 0]], thick: [0.21, 0.13], blobs, top: 2.6, reach: 1.1, long: 0.31, greens: GREENS });
  },
  apple(p, r, far, snow) {
    const x = r.in(-0.14, 0.14);
    const blobs = [[x * 0.4, 1.5, -0.03, 0.7, 0.92, C.leaf], ...round(r, 3, 0.55, [1.25, 1.55], [0.42, 0.5], [C.leaf, C.leaf3])];
    broad(p, r, far, { snow, path: [[0, -0.03, 0], [x, 0.36, 0], [x * 0.7, 0.75, 0], [x * 0.3, 1.2, 0]], thick: [0.19, 0.12], blobs, limbs: 0, top: 2.2, reach: 1.05, long: 0.3, greens: GREENS });
    const wind = windy(0.36, 2.2, 1.05), apple = far ? knob(1, { swell: 0 }) : kept("apple", () => turned(8, () => [[0, -0.72], [0.62, -0.86], [1, -0.08], [0.82, 0.66], [0.34, 0.88], [0, 0.66]], { tube: [0.9, 0.8] }));
    const many = far ? 4 : 8, a0 = r.in(-0.3, 0.3);
    for (let i = 0; i < many; i++) { // Round the crown, out where they are seen.
      const a = a0 + (i / many) * TAU, y = 1.12 + (i % 3) * 0.24 + r.in(-0.05, 0.05), d = new Vector3(Math.sin(a), 0, Math.cos(a));
      let out = 1.5; while (out > 0.3 && !blobs.some(([bx, by, bz, rad, tall]) => Math.hypot((d.x * out - bx) / rad, (y - by) / (rad * tall), (d.z * out - bz) / rad) < 1)) out -= 0.02;
      lay(p, apple, C.red, at([d.x * (out + 0.06), y, d.z * (out + 0.06)], [r.in(-12, 12), r() * 90, r.in(-12, 12)], 0.115), wind);
    }
  },
  blossom(p, r, far, snow) {
    const x = r.in(-0.2, 0.2), pale = like(C.pink, "#ffadbf"), deep = like(C.pink, "#f26b8a");
    const blobs = [[x * 0.4, 1.9, -0.04, 0.64, 0.95, C.pink], ...round(r, 4, 0.62, [1.5, 2.05], [0.36, 0.47], [pale, deep, pale, C.pink])];
    broad(p, r, far, { snow, path: [[0, -0.03, 0], [x, 0.55, 0], [-x * 0.4, 1.1, 0], [0, 1.65, 0]], thick: [0.17, 0.11], blobs, limbs: 3, bark: like(C.bark, "#6d3b2c"), top: 2.6, reach: 1.1, lumps: 17, swell: 0.3, long: 0.2, greens: [C.white, pale, C.linen, C.leaf2, C.white, deep], spice: 0.5 });
  },
  tall(p, r, far, snow) {
    const x = r.in(-0.08, 0.08), tip = r.in(-0.08, 0.08);
    const blobs = [[x, 1.45, 0, r.in(0.54, 0.6), 1.35, C.leaf3], [-x, 2.18, r.in(-0.06, 0.06), r.in(0.44, 0.48), 1.45, C.leaf], [tip, 2.8, 0, r.in(0.25, 0.28), 1.6, C.leaf2]];
    broad(p, r, far, { snow, path: [[0, -0.03, 0], [x * 0.5, 0.35, 0], [x, 0.75, 0], [x, 1.3, 0]], thick: [0.16, 0.1], blobs, limbs: 0, top: 3.2, reach: 0.6, lumps: 20, long: 0.22, up: 1, greens: [C.leaf2, C.leaf, C.leaf3] });
  },
  birch(p, r, far, snow) {
    const x = r.in(0.06, 0.2) * r.of([-1, 1]), white = C.white, a = r.in(-0.4, 0.4);
    const path = [[0, -0.03, 0], [x * 0.6, 0.6, 0], [x * 0.25, 1.3, 0], [x * 0.7, 2.1, 0]];
    const blobs = [[x * 0.7, 2.2, 0, 0.45, 1, C.leaf2], [x - 0.48, 1.72 + a * 0.2, 0.1, 0.34, 0.95, C.grass2], [x + 0.46, 1.9 - a * 0.2, -0.1, 0.36, 0.95, C.grass2], [x * 0.5 + a, 2.52, 0.04, 0.27, 1, C.grass2], [x * 0.3, 1.82, -0.3, 0.33, 1, C.leaf2]];
    broad(p, r, far, { snow, path, thick: [0.12, 0.065], blobs, limbs: 2, bark: white, feet: false, top: 2.75, reach: 0.9, long: 0.24, greens: [C.grass2, C.leaf, C.leaf2] });
    // The dark marks that make it a birch.
    const curve = new CatmullRomCurve3(path.map((q) => new Vector3(...q)), false, "centripetal"), mark = kept("mark", () => mesh([[-0.5, 0, 0], [0, -0.16, 0.06], [0.5, 0, 0], [0, 0.16, 0.06], [0, 0, 0.2]], [[[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]]));
    const wind = windy(0.6, 2.75, 0.9), many = far ? 4 : 11;
    for (let i = 0; i < many; i++) {
      const t = 0.05 + (0.58 * i) / many, c = curve.getPoint(t), w = 0.12 + (0.065 - 0.12) * Math.min(1, t * 1.3), turn = i * 2.4 + r.in(-0.3, 0.3), d = new Vector3(Math.sin(turn), 0, Math.cos(turn));
      lay(p, mark, C.ink, frame(UP, d, c.addScaledVector(d, w * 0.9), 1, 1).multiply(at([0, 0, 0], [0, 0, r.in(-9, 9)], [r.in(0.09, 0.15), 0.13, 0.1])), wind);
    }
  },
  fir(p, r, far, snow) {
    const many = r() < 0.6 ? 4 : 3, x = r.in(-0.05, 0.05), wind = (a, y, b) => Math.min(0.6, 0.45 * clamp((y - 0.4) / 2.2) + 0.45 * clamp((Math.hypot(a, b) - 0.15) / 0.8) * clamp(y / 0.5));
    lay(p, pipe([[0, -0.03, 0], [x, 1.2, 0]], 0.17, 0.11, far ? 8 : 14, 0), C.bark);
    if (!far) lay(p, roots(), C.bark, at([0, 0, 0], [0, r() * 72, 0], [0.15, 0.1, 0.15]), () => 0);
    const under = darker(C.fir, 0.5), tones = [C.fir, like(C.fir, "#247a4c"), C.fir, C.leaf3], white = share(SNOWLEAF, C.fir), list = [];
    for (let i = 0; i < many; i++) {
      // One skirt over the other: a dark cone, and on it rows of twigs that hang out over its rim, light at their tips.
      const t = i / (many - 1), base = 0.48 + i * (many === 4 ? 0.47 : 0.66), R = (0.98 - 0.52 * t) * r.in(0.94, 1.06), h = (many === 4 ? 0.82 : 1) * (i === many - 1 ? 0.98 : 0.95), seg = Math.max(12, Math.round(need(R) * 0.7)), rows = far ? 3 : 4, tone = share(tones[i % 4], C.fir), foot = new Vector3(x * t, 0, 0);
      lay(p, turned(seg, () => [[0, base + 0.18], [R * 0.8, base + 0.04], [R * 0.52, base + h * 0.42], [R * 0.24, base + h * 0.76], [0, base + h]], { tube: [R * 0.55, h * 0.3], mid: [0, base + h * 0.4, 0] }), under, at([x * t, 0, 0]), wind);
      for (let q = 0; q < rows; q++) {
        const k = q / rows, rad = R * (0.86 - k * 0.78), y = base + 0.05 + h * k * 0.96, n = Math.max(5, Math.round((rad * TAU) / (far ? 0.36 : 0.2))), turn = r() * TAU;
        for (let j = 0; j < n; j++) {
          const a = turn + ((j + r.in(-0.18, 0.18)) / n) * TAU, d = new Vector3(Math.sin(a), 0, Math.cos(a)), z = new Vector3(d.x * h, R * 1.1, d.z * h).normalize(), go = new Vector3(d.x * R, -h * 0.62, d.z * R).normalize(), long = R * (far ? 0.5 : 0.4) * (1 - 0.35 * k) * r.in(0.88, 1.12) + 0.05;
          const c = times(tone, r.in(0.8, 1)), lit = snow && (q > 0 || r() < 0.55);
          list.push({ p: d.clone().multiplyScalar(rad).add(foot).setY(y).addScaledVector(go, -long * 0.42).addScaledVector(z, 0.02), y: go, z: z.add(new Vector3(r.in(-0.2, 0.2), r.in(0, 0.2), r.in(-0.2, 0.2))), size: long, wide: far ? 0.95 : 0.78, c: lit ? white : c, tip: lit && q > 1 ? white : times(tone, 1.45) });
        }
      }
    }
    lay(p, foliage(list), C.fir, undefined, wind);
    if (snow) lay(p, knob(2, { swell: 0 }), SNOWLEAF, at([x, 0.48 + (many - 1) * (many === 4 ? 0.47 : 0.66) + (many === 4 ? 0.82 : 1) * 0.96, 0], [0, 0, 0], [0.07, 0.1, 0.07]), wind);
  },
  palm(p, r, far) {
    const x = r.in(0.32, 0.56) * r.of([-1, 1]), z = r.in(-0.15, 0.15), H = 2.7, wind = (a, y, b) => clamp((y - 1.2) / 1.6) * (0.2 + 0.4 * clamp(Math.hypot(a - x, b - z) / 1.2));
    const path = [[0, -0.03, 0], [x * 0.14, 0.9, z * 0.14], [x * 0.5, 1.85, z * 0.5], [x, H, z]], rings = (t) => (0.19 - 0.08 * t) * (far ? 1 : 1 + 0.17 * (1 - ((t * 9) % 1)) ** 2);
    lay(p, pipe(path, rings, 0, far ? 5 : 8, far ? 2 : 9), like(C.bark, "#a5713d"), undefined, (a, y, b) => 0.3 * clamp((y - 1.4) / 1.4) ** 2);
    if (!far) lay(p, roots(), like(C.bark, "#a5713d"), at([0, 0, 0], [0, r() * 72, 0], [0.15, 0.11, 0.15]), () => 0);
    const a0 = r() * TAU, n = far ? 5 : 8, ribs = far ? null : C.leaf2;
    for (let i = 0; i < 7; i++) {
      const a = a0 + (i / 7) * TAU + r.in(-0.2, 0.2), d = new Vector3(Math.sin(a), 0, Math.cos(a)), side = new Vector3(-d.z, 0, d.x), L = r.in(1.05, 1.3), rise = i % 2 ? r.in(1.5, 1.75) : r.in(0.95, 1.2), drop = i % 2 ? 1.7 : 1.6;
      const spine = [...Array(n)].map((_, j) => { const t = j / (n - 1); return new Vector3(x, H + 0.03, z).addScaledVector(d, L * t).addScaledVector(UP, rise * t * 0.8 - drop * t * t * 0.78); });
      const P = [], top = [], low = [], rib = [];
      spine.forEach((c, j) => {
        const t = j / (n - 1), w = j === n - 1 ? 0 : 0.25 * Math.sin(Math.PI * (0.1 + 0.9 * t)) ** 0.7 * (far || j % 2 ? 1 : 0.76), q = (s, h) => c.clone().addScaledVector(side, s).addScaledVector(UP, h).toArray();
        P.push(q(-w, -0.3 * w), q(0, 0.035), q(w, -0.3 * w), q(0, -0.025), q(-0.024 * (1 - t * 0.6), 0.03), q(0, 0.062), q(0.024 * (1 - t * 0.6), 0.03));
      });
      for (let j = 0; j < n - 1; j++) {
        const k = j * 7, quad = (list, a, b) => { list.push([k + a, k + b, k + b + 7], [k + a, k + b + 7, k + a + 7]); };
        quad(top, 0, 1); quad(top, 1, 2); quad(low, 3, 0); quad(low, 2, 3); quad(rib, 4, 5); quad(rib, 5, 6);
      }
      const green = i % 2 ? C.leaf : C.leaf3;
      lay(p, mesh(P, [top, low]), green, undefined, wind);
      if (ribs) lay(p, mesh(P, [rib]), ribs, undefined, wind);
    }
    lay(p, knob(far ? 1 : 2, { swell: 0 }), C.leaf3, at([x, H, z], [0, 0, 0], 0.15), wind);
    for (let i = 0; i < 3; i++) { const a = a0 + 0.4 + (i / 3) * TAU; lay(p, knob(far ? 1 : 2, { swell: 0 }), C.brown, at([x + Math.sin(a) * 0.15, H - 0.14, z + Math.cos(a) * 0.15], [0, i * 40, 0], [0.13, 0.15, 0.13]), wind); }
  },
};
export const KINDS = Object.keys(TREES);
export function tree({ kind = "round", seed = 0, size = 1, far = false, snow = false } = {}) {
  const p = new Part(kind === "apple" ? "Apple tree" : kind === "palm" ? "Palm" : "Tree"); const was = far ? coarse(0.35) : 1; try { (TREES[kind] || TREES.round)(p, chance(seed * 13 + KINDS.indexOf(kind)), far, snow); } finally { if (far) coarse(was); } return sized(p, size);
}

export function bush({ seed = 0, size = 1, snow = false } = {}) {
  const p = new Part("Bush"), r = chance(seed + 100), tones = seed % 2 ? [C.leaf2, C.leaf, C.leaf3] : [C.leaf, C.leaf3, C.leaf2], wind = windy(0.08, 0.75, 0.6, 0.45);
  const blobs = [[r.in(-0.06, 0.06), 0.3, -0.02, r.in(0.34, 0.4), 0.95, tones[0]], ...round(r, r() < 0.5 ? 2 : 3, 0.33, [0.17, 0.25], [0.22, 0.28], tones.slice(1))];
  crown(p, r, blobs, { snow, wind, long: 0.15, greens: [C.leaf2, C.leaf3, C.grass2], lumps: 15 });
  if (seed % 3) { // Berries or small blooms.
    const paint = seed % 3 === 1 ? C.red : C.white, [x, y, z, rad] = blobs[0];
    for (let i = 0; i < 6; i++) { const a = -1.3 + i * 0.52 + r.in(-0.15, 0.15), h = 0.2 + (i % 2) * 0.42, s = Math.sqrt(1 - h * h); lay(p, knob(1, { swell: 0 }), paint, at([x + Math.sin(a) * s * rad * 1.04, y + h * rad, z + Math.cos(a) * s * rad * 1.04], [0, 0, 0], 0.05), wind); }
  }
  return sized(p, size);
}

/** A cut hedge along x, `long` from end to end. */
export function hedge({ seed = 0, size = 1, long = 2, snow = false } = {}) {
  const p = new Part("Bush"), r = chance(seed + 200), n = Math.max(2, Math.round(long / 0.36)), wind = (x, y) => 0.35 * clamp((y - 0.1) / 0.5), step = (long - 0.56) / (n - 1);
  const blobs = [...Array(n)].map((_, i) => [-long / 2 + 0.28 + i * step, r.in(0.24, 0.29), r.in(-0.04, 0.04), r.in(0.29, 0.33), 0.98, (i + seed) % 2 ? C.leaf : C.leaf3]);
  crown(p, r, blobs, { snow, wind, long: 0.13, greens: [C.leaf2, C.leaf3, C.leaf], lumps: 12, swell: 0.2 });
  return sized(p, size);
}

const SNOW = 0.3; // How far down on a round thing the snow reaches.
// Moss or snow lying on the upper side of a lump, thick in the middle; at its wavy edge it goes down into the lump, so that the line where they meet is soft, wherever the points are.
function cushion(p, g, m, paint, from, seed, gone, wind) {
  g = g.finer ? g.finer(m.getMaxScaleOnAxis() * 1.3) : g; const q = g.attributes.position, x = g.index.array, P = [], id = new Int32Array(q.count).fill(-1), faces = [], over = (i) => q.getY(i) - from - 0.13 * Math.sin(q.getX(i) * 5 + seed) - 0.1 * Math.sin(q.getZ(i) * 6 + seed);
  const point = (i) => { if (id[i] < 0) { const t = over(i), k = 1 + 0.12 * (1 - (1 - clamp(t / 0.34)) ** 2) - 0.1 * clamp(-t / 0.12); id[i] = P.push([q.getX(i) * k, q.getY(i) * k, q.getZ(i) * k]) - 1; } return id[i]; };
  for (let i = 0; i < x.length; i += 3) { const t = [x[i], x[i + 1], x[i + 2]]; if (Math.max(...t.map(over)) < -0.02 || gone?.(null, t.map((v) => [q.getX(v), q.getY(v), q.getZ(v)]))) continue; faces.push(t.map(point)); }
  if (faces.length) lay(p, mesh(P, [faces]), paint, m, wind);
}
// A stone: round, darker toward its foot.
function pebble(p, r, m, moss, seed, snow) {
  const g = knob(3, { lumps: 7, swell: 0.13, seed: seed % 4 }).finer(m.getMaxScaleOnAxis()), foot = share(seed % 2 ? C.slate : like(C.stone, "#9298a6"), C.stone);
  lay(p, tinted(g, (x, y) => { const k = clamp((y + 0.55) / 0.75), s = k * k * (3 - 2 * k); return foot.map((v) => v + (1 - v) * s); }), C.stone, m); if (snow || moss) cushion(p, g, m, snow ? C.snow : C.moss, snow ? 0.26 : 0.5, seed);
}
export function stone({ seed = 0, size = 1, moss = seed % 2 === 0, snow = false } = {}) {
  const p = new Part("Rock"), r = chance(seed + 300), w = r.in(0.34, 0.44), h = r.in(0.24, 0.32);
  pebble(p, r, at([0, h * 0.72, 0], [r.in(-7, 7), r() * 360, r.in(-7, 7)], [w, h, w * r.in(0.75, 0.95)]), moss, seed, snow);
  return sized(p, size);
}
export function rocks({ seed = 0, size = 1 } = {}) {
  const p = new Part("Rock"), r = chance(seed + 400), a0 = r() * TAU, n = 2 + (seed % 3);
  pebble(p, r, at([0, 0.3, 0], [r.in(-8, 8), r() * 360, r.in(-8, 8)], [r.in(0.38, 0.46), r.in(0.36, 0.46), 0.36]), seed % 2 === 0, seed);
  for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU * 0.8, s = r.in(0.17, 0.27); pebble(p, r, at([Math.sin(a) * (0.33 + s * 0.6), s * 0.48, Math.cos(a) * (0.33 + s * 0.6)], [r.in(-9, 9), r() * 360, r.in(-9, 9)], [s, s * 0.75, s * 0.9]), false, seed + i + 1); }
  return sized(p, size);
}

// The cut face of wood: pale, with two rings and a heart, toward +y.
function cutface(p, m, rad) {
  const disc = (r, h) => kept(`disc ${r} ${h}`, () => turned(16, () => [[r, 0], [r * 0.9, h], [0, h]]));
  const k = m.clone();
  lay(p, disc(1, 0.03), C.plank, k.clone().multiply(at([0, 0, 0], [0, 0, 0], [rad, 1, rad])));
  for (const [s, h, paint] of [[0.62, 0.037, C.wood], [0.46, 0.044, C.plank]]) lay(p, disc(1, h), paint, k.clone().multiply(at([0, 0, 0], [0, 0, 0], [rad * s, 1, rad * s])));
}
/** A log lying along x. */
export function log({ seed = 0, size = 1, long = 1.3 } = {}) {
  const p = new Part("Log"), r = chance(seed + 500), R = r.in(0.2, 0.25), h = long / 2;
  p.add(lathe([[0, -h], [R * 1.06, -h, 0.05], [R * 0.96, -h * 0.3], [R, h * 0.4], [R * 1.04, h, 0.05], [0, h]], 22), C.bark, [0, R, 0], [0, 0, 90]);
  for (const s of [-1, 1]) cutface(p, at([s * (h - 0.012), R, 0], [0, 0, -s * 90]), R * 0.86);
  const x = r.in(-0.3, 0.3) * long, lean = r.in(-35, 35), a = (lean * Math.PI) / 180, tip = [x + 0.05, R + Math.cos(a) * (R + 0.14), Math.sin(a) * (R + 0.14)];
  lay(p, pipe([[x, R + Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.6], tip], 0.085, 0.065, 9, 0, false), C.bark);
  lay(p, kept("end", () => turned(16, () => [[1, -0.3], [0.9, 0.35], [0, 0.35]])), C.plank, at(tip, [lean, 0, -12], [0.068, 0.06, 0.068]));
  if (seed % 2 === 0) lay(p, knob(3, { lumps: 9, swell: 0.3 }), C.moss, at([-x * 0.9, R * 1.86, -0.02], [0, r() * 90, 0], [0.2, 0.07, 0.17]));
  return sized(p, size);
}
export function stump({ seed = 0, size = 1 } = {}) {
  const p = new Part("Log"), r = chance(seed + 600), R = r.in(0.26, 0.32), h = r.in(0.34, 0.46), bark = C.bark;
  p.add(lathe([[0, -0.02], [R * 1.08, -0.02], [R, h * 0.5], [R * 0.98, h, 0.04], [0, h]], 24), bark);
  lay(p, roots(), bark, at([0, 0, 0], [0, r() * 72, 0], [R * 0.9, h * 0.32, R * 0.9]));
  cutface(p, at([0, h - 0.008, 0]), R * 0.86);
  if (seed % 3 !== 2) { // A new shoot: it goes on growing.
    const a = r() * TAU, x = Math.sin(a) * R, z = Math.cos(a) * R, tip = [x * 1.45, h * 1.05, z * 1.45], wind = windy(h * 0.6, h * 1.6, 0.5, 0.5);
    lay(p, pipe([[x * 0.9, h * 0.5, z * 0.9], [x * 1.35, h * 0.72, z * 1.35], tip], 0.028, 0.02, 6, 3, true), C.leaf3, undefined, wind);
    for (const s of [-1, 1]) lay(p, leaf(), C.leaf2, frame(new Vector3(Math.cos(a) * s, 0.8, -Math.sin(a) * s), new Vector3(x, 0.5, z), new Vector3(...tip), 0.17, 1.2), wind);
  } else lay(p, knob(3, { lumps: 9, swell: 0.3 }), C.moss, at([-R * 0.5, h, -R * 0.4], [0, r() * 90, 0], [R * 0.55, 0.07, R * 0.5]));
  return sized(p, size);
}

/** color: "red" (with cream dots) or "brown". */
export function mushroom({ seed = 0, size = 1, color = seed % 3 === 2 ? "brown" : "red" } = {}) {
  const p = new Part("Mushroom"), r = chance(seed + 700), red = color !== "brown";
  const stem = kept("stem", () => turned(14, () => [[0.1, -0.02], [0.115, 0.04], [0.09, 0.15], [0.068, 0.3]], { tube: [0.09, 0.15], mid: [0, 0.14, 0] }));
  const R = 0.27, H = 0.21, cap = kept("cap", () => turned(20, () => [[0, 0.02], [0.21, -0.005], [0.265, 0], [0.272, 0.028], ...[0.3, 0.6, 0.9, 1.22].map((a) => [R * Math.cos(a), 0.02 + H * Math.sin(a)]), [0, 0.02 + H]], { tube: [0.22, 0.08], mid: [0, 0.1, 0] }));
  const dot = kept("dot", () => turned(9, () => [[1, -0.15], [0.8, 0.22], [0, 0.4]]));
  const one = (x, z, s, lean, turn) => {
    const m = at([x, 0, z], [0, turn, lean], s), top = 0.27;
    lay(p, stem, C.cream, m.clone());
    lay(p, kept("gills", () => turned(20, () => [[0.06, -0.035], [0.25, 0]])), C.linen, m.clone().multiply(at([0, top, 0])));
    lay(p, cap, red ? C.red : C.brown, m.clone().multiply(at([0, top, 0])));
    for (let i = 0; i < (red ? (s < 1 ? 3 : 6) : 0); i++) {
      const a = i * 2.4, e = i === 0 ? 1.5 : i < 3 ? 0.9 : 0.48, nr = new Vector3((Math.cos(e) / R) * Math.sin(a), Math.sin(e) / H, (Math.cos(e) / R) * Math.cos(a)).normalize();
      const q = new Vector3(Math.sin(a) * R * Math.cos(e), top + 0.02 + H * Math.sin(e), Math.cos(a) * R * Math.cos(e));
      lay(p, dot, C.cream, m.clone().multiply(frame(nr, new Vector3(Math.cos(a), 0, -Math.sin(a)), q, r.in(0.032, 0.052))));
    }
  };
  one(0, 0, 1, r.in(-9, 9), r() * 360);
  if (seed % 2 === 0) { const a = r.in(-1.4, 1.4); one(Math.sin(a) * 0.27, Math.cos(a) * 0.27, r.in(0.45, 0.6), r.in(10, 18) * (a > 0 ? -1 : 1), 0); }
  return sized(p, size);
}

const HUES = { daisy: ["white", "pink", "yellow", "sky"], tulip: ["red", "yellow", "pink", "violet", "orange"], bell: ["violet", "blue", "pink", "white"] };
/** kind: daisy, tulip, bell. color: a name from colors.js, or a paint. */
export function flower({ seed = 0, size = 1, kind = "daisy", color } = {}) {
  const p = new Part("Flower"), r = chance(seed + 800), h = r.in(0.4, 0.55), bx = r.in(-0.07, 0.07), hues = HUES[kind] || HUES.daisy;
  const paint = typeof color === "object" ? color : C[color || hues[seed % hues.length]], wind = windy(0.02, h + 0.12, 0.2, 0.7), bell = kind === "bell";
  const stem = bell ? [[0, -0.02, 0], [0, h * 0.7, 0], [0.07, h * 1.02, 0], [0.22, h * 0.98, 0]] : [[0, -0.02, 0], [bx, h * 0.55, 0.01], [bx * 0.3, h, 0]];
  lay(p, pipe(stem, 0.026, 0.02, 6, 4), C.leaf3, undefined, wind);
  const a0 = r() * TAU;
  for (let i = 0; i < 3; i++) { const a = a0 + i * 2.2; lay(p, leaf(), i ? C.leaf : C.leaf2, frame(new Vector3(Math.sin(a) * 0.7, 1, Math.cos(a) * 0.7), new Vector3(Math.sin(a), -0.3, Math.cos(a)), new Vector3(0, 0.01, 0), r.in(0.2, 0.3), kind === "tulip" ? 0.75 : 0.95), wind); }
  const head = new Vector3(...stem.at(-1));
  if (kind === "tulip") {
    lay(p, kept("bud", () => turned(12, () => [[0, -0.01], [0.05, 0.015], [0.066, 0.07], [0.048, 0.125], [0, 0.155]], { tube: [0.05, 0.06], mid: [0, 0.07, 0] })), paint, at(head.toArray()), wind);
    for (let i = 0; i < 6; i++) { const a = a0 + (i / 6) * TAU, d = new Vector3(Math.sin(a), 0, Math.cos(a)); lay(p, leaf(), paint, frame(new Vector3(d.x * (i % 2 ? 0.2 : 0.34), 1, d.z * (i % 2 ? 0.2 : 0.34)), d, head.clone().addScaledVector(d, i % 2 ? 0.035 : 0.048), i % 2 ? 0.21 : 0.18, 1.35), wind); }
  } else if (bell) {
    const cup = kept("bell", () => turned(12, () => [[0, -0.075], [0.085, -0.115], [0.066, -0.085], [0.056, -0.025], [0.03, 0.005], [0, 0.012]], { tube: [0.06, 0.055], mid: [0, -0.05, 0] }));
    const curve = new CatmullRomCurve3(stem.map((q) => new Vector3(...q)), false, "centripetal");
    [0.62, 0.8, 1].forEach((t, i) => {
      const c = curve.getPoint(t), s = 1.2 - i * 0.14, z = i === 1 ? 0.05 : -0.02, end = c.clone().add(new Vector3(0.035, -0.035, z));
      lay(p, pipe([c.toArray(), end.toArray()], 0.012, 0.012, 5, 0), C.leaf3, undefined, wind);
      lay(p, cup, paint, at(end.toArray(), [-z * 100, 0, 9 - i * 5], s), wind);
      lay(p, knob(1, { swell: 0 }), C.yellow, at([end.x + 0.008 * s, end.y - 0.105 * s, end.z], [0, 0, 0], 0.024 * s), wind);
    });
  } else {
    const tilt = at(head.toArray(), [r.in(30, 48), 0, r.in(-15, 15)]), n = 11 + (seed % 3);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; lay(p, leaf(), paint, tilt.clone().multiply(frame(new Vector3(Math.sin(a), 0.18, Math.cos(a)), UP, new Vector3(Math.sin(a) * 0.04, i % 2 * 0.008, Math.cos(a) * 0.04), 0.15, 0.82)), wind); }
    lay(p, kept("eye", () => turned(12, () => [[0, -0.028], [0.066, -0.014], [0.056, 0.026], [0.03, 0.044], [0, 0.05]], { tube: [0.05, 0.03] })), paint === C.yellow ? C.orange : C.yellow, tilt, wind);
  }
  return sized(p, size);
}

// A blade of grass, 0.32 high, folded so that it has two sides and a back. Four kinds.
const blade = (k) => kept("blade" + k, () => {
  const lean = 0.05 + k * 0.035, w = 0.03 - k * 0.002, z = lean * 0.34, top = 0.32 - lean * 0.22 * k;
  return mesh([[-w, 0, 0], [w, 0, 0], [-w * 0.75, 0.18, z], [w * 0.75, 0.18, z], [0, 0.18, z - 0.02], [0, top, lean]], [[[0, 1, 3], [0, 3, 2], [2, 3, 5]], [[0, 2, 4], [0, 4, 1], [1, 4, 3], [2, 5, 4], [4, 5, 3]]], 0.9);
});
const bladeWind = (y) => clamp(y / 0.3);
/** A tuft of grass, for drawing thousands: 7 blades, 56 triangles. */
export function tuft({ seed = 0, size = 1 } = {}) {
  const p = new Part("Grass"), r = chance(seed + 900), a0 = r() * 360, main = seed % 2 ? C.grass2 : C.grass, other = seed % 2 ? C.grass : C.grass2;
  for (let i = 0; i < 7; i++) {
    const a = a0 + i * (360 / 6.3) + r.in(-18, 18), out = i ? r.in(0.02, 0.065) : 0, rad = (a * Math.PI) / 180;
    lay(p, blade(i ? (i + seed) % 4 : 0), i % 3 ? main : other, at([Math.sin(rad) * out, 0, Math.cos(rad) * out], [0, a, 0], [1.15, i ? r.in(0.65, 1.02) : 1.04, 1.1]), (x, y) => bladeWind(y));
  }
  return sized(p, size);
}
export function reeds({ seed = 0, size = 1 } = {}) {
  const p = new Part("Grass"), r = chance(seed + 1000), wind = (x, y) => 0.75 * clamp(y / 1.1) ** 1.3;
  for (let i = 0; i < 9; i++) { const a = r() * 360, d = r.in(0.02, 0.2), rad = (a * Math.PI) / 180; lay(p, blade(i % 3), i % 3 ? C.leaf2 : C.grass, at([Math.sin(rad) * d, 0, Math.cos(rad) * d], [0, a, 0], [1.6, r.in(1.7, 2.9), 1.5]), wind); }
  const head = kept("cattail", () => turned(8, () => [[0, -0.12], [0.038, -0.105], [0.052, -0.06], [0.052, 0.07], [0.038, 0.11], [0, 0.125]], { tube: [0.05, 0.11] }));
  const n = 2 + (seed % 3);
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, x = (i - (n - 1) / 2) * 0.14 + r.in(-0.03, 0.03), z = r.in(-0.08, 0.08), y = r.in(0.72, 1.05), lx = x + Math.sin(a) * 0.08, lz = z + Math.cos(a) * 0.06;
    lay(p, pipe([[x * 0.4, -0.02, z * 0.4], [x, y * 0.55, z], [lx, y, lz]], 0.022, 0.018, 5, 3), C.leaf3, undefined, wind);
    lay(p, head, C.brown, at([lx, y + 0.09, lz]), wind);
    lay(p, pipe([[lx, y + 0.2, lz], [lx, y + 0.29, lz]], 0.016, 0.006, 5, 0, true), C.leaf2, undefined, wind);
  }
  return sized(p, size);
}

/** Round posts and two rails along x, `long` from end to end. */
export function fence({ seed = 0, size = 1, long = 1.7 } = {}) {
  const p = new Part("Fence"), r = chance(seed + 1100), n = Math.max(2, Math.round(long / 0.55) + 1), pale = seed % 3 === 1;
  const post = kept("post", () => turned(12, () => [[0.072, -0.02], [0.066, 0.54], [0.074, 0.56], [0.066, 0.59], [0.036, 0.63], [0, 0.645]], { tube: [0.068, 0.32], mid: [0, 0.31, 0] }));
  const peg = kept("peg", () => turned(8, () => [[0.028, -0.02], [0.028, 0.02], [0, 0.034]]));
  const xs = [...Array(n)].map((_, i) => -long / 2 + 0.07 + (i * (long - 0.14)) / (n - 1)), lift = xs.map(() => [r.in(-0.022, 0.022), r.in(-0.022, 0.022)]);
  xs.forEach((x, i) => {
    lay(p, post, pale ? C.paleposts : C.post, at([x, 0, 0], [r.in(-3, 3), r() * 90, r.in(-3, 3)], [1, r.in(0.92, 1.06), 1]));
    for (const [k, y] of [0.2, 0.41].entries()) {
      lay(p, peg, C.darkwood, at([x, y + lift[i][k], 0.064], [90, 0, 0]));
      if (i < n - 1) lay(p, pipe([[x, y + lift[i][k], 0], [xs[i + 1], y + lift[i + 1][k], 0]], 0.038, 0.038, 9, 0), pale ? C.plank : C.wood);
    }
  });
  return sized(p, size);
}

/** A lamp on a post. color: the roof's, a name from colors.js. */
export function lantern({ seed = 0, size = 1, color = ["red", "teal", "navy"][seed % 3] } = {}) {
  const p = new Part("Lamp"), r = chance(seed + 1200), h = r.in(0.78, 0.95), roof = C[color], y = h + 0.17;
  p.add(lathe([[0, -0.02], [0.17, -0.02], [0.17, 0.05, 0.03], [0.09, 0.09, 0.03], [0.07, 0.16], [0, 0.16]], 14), C.stone);
  p.add(lathe([[0.055, 0.1], [0.042, h * 0.9], [0.062, h * 0.93, 0.012], [0.042, h * 0.96], [0.042, h]], 10), C.navy);
  p.add(lathe([[0, h - 0.015], [0.14, h, 0.015], [0.15, h + 0.04], [0, h + 0.05]], 16), C.navy);
  p.add(lathe([[0, h + 0.04], [0.095, h + 0.045], [0.13, y + 0.11], [0, y + 0.115]], 14), C.warm);
  for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 4) * TAU; lay(p, pipe([[Math.sin(a) * 0.108, h + 0.03, Math.cos(a) * 0.108], [Math.sin(a) * 0.14, y + 0.12, Math.cos(a) * 0.14]], 0.02, 0.02, 6, 0), C.navy); }
  p.add(lathe([[0, y + 0.095], [0.23, y + 0.1, 0.02], [0.2, y + 0.15, 0.03], [0.07, y + 0.25, 0.04], [0, y + 0.26]], 18), roof);
  p.add(lathe([[0, y + 0.23], [0.035, y + 0.25], [0.02, y + 0.28], [0.045, y + 0.315], [0, y + 0.355]], 8), C.brass);
  return sized(p, size);
}

/** Up to `many` places [x, z, turn, size] at least `far` from each other, where inside(x, z) says yes, within `wide` of the middle. */
export function scatter({ many = 40, seed = 0, inside, far = 0.35, wide = 2.1 } = {}) {
  const r = chance(seed + 1300), out = [], cells = new Map(), ok = inside || ((x, z) => Math.hypot(x, z) < wide);
  for (let tries = 0; out.length < many && tries < many * 30; tries++) {
    const x = r.in(-wide, wide), z = r.in(-wide, wide); if (!ok(x, z)) continue;
    const i = Math.floor(x / far), j = Math.floor(z / far); let free = true;
    for (let a = -1; a < 2 && free; a++) for (let b = -1; b < 2 && free; b++) for (const q of cells.get(i + a + " " + (j + b)) || []) if (Math.hypot(q[0] - x, q[1] - z) < far) free = false;
    if (!free) continue;
    const q = [x, z, r.in(0, 360), r.in(0.75, 1.25)], key = i + " " + j; out.push(q); (cells.get(key) || cells.set(key, []).get(key)).push(q);
  }
  return out;
}
