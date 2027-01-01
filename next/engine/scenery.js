/* The land around a game, made of the plants, stones and fences of nature.js, the houses of town.js, the hills of heights.js: few meshes for the graphics card, and still every tree answers his finger by itself and says its name (answer.js).
   All land of this app is a piece of a little round world, as his own is (home/world.js): flat where he plays, and further out it bends down and away, so that it has no edge anywhere. Here everything stands as if it were flat; stage.show({ round: land.round }) does the bending.

     const land = new Scenery(app, { flat: 7, round: 40, middle: [0, 0], hills: (x, z) => 0.3 * Math.sin(x) })
     land.high(x, z)                                        how high the ground is there
     land.ground({ x: [-30, 30], z: [-25, 12], cell: 0.6, paint: C.grass, tint })      the ground itself; the ends of x may be functions of z; tint(x, z) → a number, darker below 1, or [r, g, b]
     land.path([[x, z], …], 1.4, { paint: C.road, kerb: C.plaster })           a road over it, soft at its sides
     land.water([[x, z], …] or { x, z, r }, { y })                             a pond or a river, with foam where it meets the land
     land.add(part, [x, z], { turn, size, name: "Tree", how: "sway", y, lean })   one thing; all things together are one mesh
     land.many(part, n, (i) => [x, z, size, turn], { cast, extra })            many of one shape, drawn at once: grass, flowers, pebbles
     land.place(object, [x, z], { turn, y, lean })                             puts a mesh or a rig there
     group.add(land.done())                                                    when everything is in
   Built beside the page, so that the picture never stands still: a function that ends in  return land.shapes()  through bake() (forge.js), then  stand(stage, shapes)  here. app is not needed for that.
     const way = new Loop([[x, z], …])   a road or a track to go round on: way.long, way.at(d) → [x, z, turn] for what heads to +x */
import { far } from "./far.js";
import { Euler, Group, Matrix4, Mesh, Quaternion, Vector3 } from "./three.js";
import { clamp, mix } from "./move.js";
import { C } from "./colors.js";
import { Part, sheet, tube } from "./shape.js";
import { Many } from "./many.js";

const V = new Vector3(), W = new Vector3(), Q = new Quaternion(), R = new Quaternion(), M = new Matrix4(), E = new Euler(), UP = new Vector3(0, 1, 0), S = new Vector3(), DEG = 180 / Math.PI, num = (f, z) => (typeof f === "function" ? f(z) : f);
const BESIDE = () => typeof WorkerGlobalScope !== "undefined" || globalThis.BESIDE;
export class Scenery {
  constructor(app, { flat = 7, round = 40, middle = [0, 0], hills = () => 0 } = {}) { Object.assign(this, { app, stage: app?.stage, high: hills, round: { at: middle, flat, r: round }, things: new Part(), floor: new Part(), lots: [] }); }
  /** Which way is up there. */
  normal(x, z, e = 0.08) { return V.set(this.high(x - e, z) - this.high(x + e, z), 2 * e, this.high(x, z - e) - this.high(x, z + e)).normalize(); }
  /** lean: 1 leans with the land, 0 stands straight. */
  spot([x, z], { turn = 0, y = 0, lean = 0.5 } = {}) { W.copy(UP).lerp(this.normal(x, z), lean).normalize(); R.setFromUnitVectors(UP, W).multiply(Q.setFromAxisAngle(UP, turn)); return { at: [x, this.high(x, z) + y, z], quaternion: R }; }
  /** Close points where he plays (grow: 0 everywhere the same), wider ones further out. */
  ground({ x: [a, b] = [-30, 30], z: [far, near] = [-26, 14], cell = 0.6, paint = C.grass, tint, grow = 0 } = {}) {
    const wide = Math.max(Math.abs(num(b, far) - num(a, far)), Math.abs(num(b, near) - num(a, near))), nu = Math.max(1, Math.round(wide / cell)), nv = Math.max(1, Math.round((near - far) / cell)), soft = (k) => mix(k, k * Math.abs(k), grow), [mx, mz] = this.round.at;
    const row = (v) => { if (!grow) return mix(near, far, v); const n = near - mz, f = far - mz, k = mix(1, -1, v), s = soft(k); return mz + (s > 0 ? s * n : -s * f); }, col = (u, l, r) => { if (!grow) return mix(l, r, u); const s = soft(u * 2 - 1); return mx + (s > 0 ? s * (r - mx) : -s * (l - mx)); };
    const at = (u, v) => { const z = row(v), x = col(u, num(a, z), num(b, z)); return [x, this.high(x, z), z]; };
    this.floor.add(sheet(nu, nv, at, tint && ((x, y, z) => { const k = tint(x, z, y); return typeof k === "number" ? [k, k, k] : k; })), paint); return this;
  }
  path(points, w, { paint = C.road, kerb = null, y = 0.03, sides = 6, closed = false } = {}) {
    const line = curve(points, closed), n = line.length - 1, side = line.map((_, i) => { const a = line[closed && !i ? n - 1 : Math.max(0, i - 1)], b = line[closed && i === n ? 1 : Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const at = (u, v) => { const t = clamp(v * n, 0, n), i = Math.min(n - 1, Math.floor(t)), k = t - i, s = (u - 0.5) * w, x = mix(line[i][0], line[i + 1][0], k) + mix(side[i][0], side[i + 1][0], k) * s, z = mix(line[i][1], line[i + 1][1], k) + mix(side[i][1], side[i + 1][1], k) * s; return [x, this.high(x, z) + y * (1 - (2 * u - 1) ** 6), z]; };
    this.floor.add(sheet(sides, n, at), paint);
    if (kerb) for (const u of [0, 1]) this.floor.add(tube([...Array(Math.ceil(n / 3) + (closed ? 0 : 1))].map((_, i) => { const p = at(u, Math.min(1, (i * 3) / n)); return [p[0], p[1] + 0.015, p[2]]; }), 0.06, 0.06, { sides: 8, smooth: 3, closed }), kerb);
    return this;
  }
  /** Water lies level; its rim goes under the land. Foam comes where it is shallow (over hills) or near its rim. */
  water(where, { y = -0.08, rings = 10, shallow = 0 } = {}) {
    const round = !Array.isArray(where), mid = round ? [where.x, where.z] : where.reduce((s, p) => [s[0] + p[0] / where.length, s[1] + p[1] / where.length], [0, 0]), rim = round ? null : curve(where, true), n = round ? 56 : rim.length - 1;
    const edge = (u) => { if (round) { const a = u * Math.PI * 2, k = where.r * (1 + 0.06 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 5)); return [mid[0] + Math.sin(a) * k, mid[1] + Math.cos(a) * k]; } const t = clamp(u * n, 0, n), i = Math.min(n - 1, Math.floor(t)); return [mix(rim[i][0], rim[i + 1][0], t - i), mix(rim[i][1], rim[i + 1][1], t - i)]; };
    const turned = !round && rim.reduce((s, p, i) => s + (i ? (p[0] - rim[i - 1][0]) * (p[1] + rim[i - 1][1]) : 0), 0) < 0; // Whichever way it was written down, its face is up.
    const shape = sheet(n, rings, (u, v) => { const [x, z] = edge(turned ? 1 - u : u); return [mix(x, mid[0], v), y, mix(z, mid[1], v)]; }), far = (x, z) => { let d = 9; for (let i = 0; i < 48; i++) { const [a, b] = edge(i / 48); d = Math.min(d, Math.hypot(a - x, b - z)); } return d; };
    this.floor.add(shape, { ...C.water, sway: shallow ? (x, _, z) => clamp(1 - (y - this.high(x, z)) / shallow) : (x, _, z) => clamp(1 - far(x, z) / 0.7) }); return this;
  }
  add(part, spot, { size = 1, name, how, ...o } = {}) { const { at, quaternion } = this.spot(spot, o); E.setFromQuaternion(quaternion); const turn = [E.x * DEG, E.y * DEG, E.z * DEG]; if (name) this.things.thing({ name, how }, (p) => p.join(part, at, turn, size)); else this.things.join(part, at, turn, size); return this; }
  many(part, n, where, { cast = false, extra = true, y = 0 } = {}) {
    const to = new Float32Array(n * 16); for (let i = 0; i < n; i++) { const [x, z, size = 1, turn = i * 2.4] = where(i), { at, quaternion } = this.spot([x, z], { turn, y, lean: 0.8 }); M.compose(V.fromArray(at), quaternion, S.setScalar(size)).toArray(to, i * 16); }
    this.lots.push({ part, to, cast, extra }); return this;
  }
  place(o, spot, how) { const { at, quaternion } = this.spot(spot, how); o.position.fromArray(at); o.quaternion.copy(quaternion); return o; }
  /** Finished shapes and numbers, nothing else. shade: how dark the corners of what stands there are. */
  /** thin: in the other worker the triangles nobody can see are left out of what stands there (far.js); the ground keeps the points that carry its tints, and none of its edges gets longer than 2.2: it bends with the round world. from: he always looks from about this far in front of z = 0, so what stands further back may be plainer. */
  shapes({ shade = 0.4, from = 0, thin = !BESIDE() ? 0 : from ? (x, y, z) => 0.0025 * clamp((from - z) / from, 1, 5) : 0.002 } = {}) { const out = {}, less = (g, long) => (thin ? far([[g]], thin, long) : g); if (this.floor.pieces.length) out.land = less(this.floor.build([0, 0, 0], 0), 2.2); if (this.things.pieces.length) out.what = less(this.things.build([0, 0, 0], shade)); this.lots.forEach(({ part, ...how }, i) => { out["lot" + i] = less(part.build([0, 0, 0], 0)); out["how" + i] = how; }); return out; }
  done(how) { return stand(this.stage, this.shapes(how)); }
}
/** Meshes of what shapes() gave: group.userData.land, .what. */
export function stand(stage, shapes, group = new Group()) {
  const put = (m, cast, extra = false) => { m.castShadow = cast; m.receiveShadow = true; m.userData.extra = extra; group.add(m); return m; };
  for (const k of ["land", "what"]) if (shapes[k]) group.userData[k] = put(new Mesh(shapes[k], stage.paint.solid), k === "what");
  for (let i = 0; shapes["lot" + i]; i++) { const { to, cast, extra } = shapes["how" + i], m = new Many(shapes["lot" + i], stage.paint.solid, to.length / 16); m.instanceMatrix.array.set(to); m.frustumCulled = false; put(m, cast, extra); }
  return group;
}
/** A way round, or from one end to the other (closed: false). */
export class Loop {
  constructor(points, closed = true) { this.line = curve(points, closed); this.closed = closed; let d = 0; this.sums = this.line.map((p, i) => (i ? (d += Math.hypot(p[0] - this.line[i - 1][0], p[1] - this.line[i - 1][1])) : 0)); this.long = d; }
  /** d: how far along. */
  at(d, out = [0, 0, 0]) { const { line, sums, long } = this; d = this.closed ? ((d % long) + long) % long : clamp(d, 0, long); let a = 0, b = sums.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (sums[m] <= d) a = m; else b = m; } const k = (d - sums[a]) / (sums[b] - sums[a] || 1), p = line[a], q = line[b]; out[0] = mix(p[0], q[0], k); out[1] = mix(p[1], q[1], k); out[2] = Math.atan2(p[1] - q[1], q[0] - p[0]); return out; }
}
/** The points of a ring. */
export const oval = (x, z, rx, rz = rx, n = 12) => [...Array(n)].map((_, i) => [x + Math.cos((i / n) * Math.PI * 2) * rx, z + Math.sin((i / n) * Math.PI * 2) * rz]);
/** A soft line through points on the ground, a point every quarter. */
function curve(points, closed) {
  const n = points.length, get = (i) => points[closed ? (i + n) % n : clamp(i, 0, n - 1)], out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)], steps = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 4)); for (let k = 0; k < steps; k++) { const t = k / steps, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push([f(0), f(1)]); } }
  out.push(closed ? out[0] : points[n - 1]); return out;
}
