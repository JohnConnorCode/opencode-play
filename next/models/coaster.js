/* The roller coaster: a station with a striped roof, a chain hill, one big loop seen as a true ring, round the back and home.
   The rail is a closed table of places a small step apart, each with its own up; the three cars ride it by true length, as fast as the height lets them. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, lump, plate, rect, star, tube } from "../engine/shape.js";
import { clamp, ease } from "../engine/move.js";
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Matrix4, Vector3 } from "../engine/three.js";

const { brass, cream, iron, navy, red, steel, stone, orange, yellow, ink } = C, TAU = Math.PI * 2, Y = new Vector3(0, 1, 0);
const R = 1, MID = -0.2, LOW = 0.65, GAP = 0.59, HOME = 1, two = (f) => [-1, 1].forEach(f);
const slab = (w, h, d, r = 0.02, back = true) => plate(rect(w, h, r), d, Math.min(r, 0.03, d * 0.4), { steps: 1, back }), peg = (r, h, seg = 8) => can(r, h, Math.min(0.012, r * 0.4), seg);
const disc = (r, h, seg = 9) => lathe([[0, -h], [r, 0], [0, h]], seg, 1, 1), pad = (r, h) => lathe([[r, -h], [r * 0.82, h], [0, h]], 8, 1, 1);
const stick = (a, b, r = 0.022, sides = 6) => tube([a, b], r, r, { sides, smooth: 0, caps: false });

// ---------- the rail ----------
// From the station's start: the station, the hill, the dive behind the loop; then from the loop's end round the back and into the station.
const OUT = [[0, 0.42, 1.13], [-0.55, 0.42, 1.13], [-1.05, 0.42, 1.13], [-1.48, 0.52, 1], [-1.73, 0.84, 0.62], [-1.77, 1.45, 0.16], [-1.76, 2.2, -0.34], [-1.73, 2.95, -0.8], [-1.6, 3.45, -1.15], [-1.26, 3.64, -1.42], [-0.9, 3.45, -1.3], [-0.82, 2.65, -1.01], [-0.95, 1.75, -0.73], [-0.86, 1.17, -0.53], [-0.62, 0.81, -0.35], [-0.4, 0.67, -0.27], [MID, LOW, -0.25]];
const BACK = [[MID, LOW, 0.25], [0.35, 0.66, 0.27], [0.86, 0.72, 0.13], [1.12, 0.82, -0.3], [1.12, 0.91, -0.82], [1.22, 0.94, -1.14], [1.46, 0.94, -1.27], [1.71, 0.9, -1.1], [1.8, 0.8, -0.65], [1.76, 0.64, 0.02], [1.63, 0.52, 0.56], [1.24, 0.43, 1.02], [0.6, 0.42, 1.13], [0, 0.42, 1.13]];
let TRACK;
function track() {
  if (TRACK) return TRACK;
  const through = (l, n) => new CatmullRomCurve3(l.map((p) => new Vector3(...p)), false, "centripetal").getPoints(n), fine = through(OUT, 320), a = fine.length;
  for (let i = 1; i <= 240; i++) { const w = (i / 240) * TAU; fine.push(new Vector3(MID + Math.sin(w) * R, LOW + R * (1 - Math.cos(w)), -0.25 + 0.5 * ease.inOut(i / 240))); }
  const b = fine.length; fine.push(...through(BACK, 240).slice(1));
  const far = [0]; for (let i = 1; i < fine.length; i++) far.push(far[i - 1] + fine[i].distanceTo(fine[i - 1]));
  const long = far.at(-1), n = Math.round(long / 0.135), step = long / n, P = [], U = [];
  for (let i = 0, j = 0; i < n; i++) {
    const s = i * step; while (far[j + 1] < s) j++;
    const p = fine[j].clone().lerp(fine[j + 1], (s - far[j]) / (far[j + 1] - far[j] || 1));
    P.push(p); U.push(j >= a && j < b ? new Vector3(MID - p.x, LOW + R - p.y, 0).normalize() : Y); // In the loop, up is toward its middle.
  }
  const wrap = (i) => ((i % n) + n) % n, T = P.map((_, i) => P[wrap(i + 1)].clone().sub(P[wrap(i - 1)]).normalize());
  const up = U.map((_, i) => { const s = new Vector3(); for (let k = -3; k <= 3; k++) s.addScaledVector(U[wrap(i + k)], 4 - Math.abs(k)); return s.addScaledVector(T[i], -s.dot(T[i])).normalize(); });
  const frame = (s, o) => {
    const x = (((s % long) + long) % long) / step, i = Math.floor(x) % n, j = wrap(i + 1), f = x - Math.floor(x);
    o.p.lerpVectors(P[i], P[j], f); o.t.lerpVectors(T[i], T[j], f).normalize(); o.u.lerpVectors(up[i], up[j], f);
    o.u.addScaledVector(o.t, -o.u.dot(o.t)).normalize();
    return o;
  };
  const top = P.reduce((m, p, i) => (p.y > P[m].y ? i : m), 0);
  return (TRACK = { P, T, up, n, long, step, frame, top: top * step, loop: [far[a - 1], far[b - 1]] });
}
/** One round stick all along the rail, so far to the side and so far up. */
function along({ P, T, up, n }, side, high, r, sides) {
  const pos = [], nor = [], idx = [], z = new Vector3(), c = new Vector3(), d = new Vector3();
  for (let i = 0; i < n; i++) {
    z.crossVectors(T[i], up[i]); c.copy(P[i]).addScaledVector(z, side).addScaledVector(up[i], high);
    for (let j = 0; j < sides; j++) { const w = (j / sides) * TAU; d.copy(z).multiplyScalar(Math.cos(w)).addScaledVector(up[i], Math.sin(w)); pos.push(c.x + d.x * r, c.y + d.y * r, c.z + d.z * r); nor.push(d.x, d.y, d.z); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = ((i + 1) % n) * sides + j, e = i * sides + ((j + 1) % sides), f = ((i + 1) % n) * sides + ((j + 1) % sides); idx.push(a, b, e, b, f, e); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx);
  return g;
}
function rails(p) {
  const K = track(), o = { p: new Vector3(), t: new Vector3(), u: new Vector3() }, x = new Vector3(), m = new Matrix4();
  two((s) => p.add(along(K, s * 0.13, 0, 0.029, 5), orange));
  p.add(along(K, 0, -0.105, 0.064, 7), navy);
  const tie = box(0.24, 0.036, 0.065, 0, 0);
  for (let i = 0, n = Math.floor(K.long / 0.18); i < n; i++) { K.frame((i / n) * K.long, o); x.crossVectors(o.u, o.t); m.makeBasis(x, o.u, o.t).setPosition(o.p.addScaledVector(o.u, -0.038)); p.pieces.push({ shape: tie, paint: orange, m: m.clone(), quiet: true }); }
  // The chain he hears click, up the middle of the hill.
  const link = box(0.05, 0.035, 0.1, 0, 0);
  for (let s = 2; s < K.top - 0.2; s += 0.16) { K.frame(s, o); x.crossVectors(o.u, o.t); m.makeBasis(x, o.u, o.t).setPosition(o.p.addScaledVector(o.u, -0.022)); p.pieces.push({ shape: link, paint: iron, m: m.clone(), quiet: true }); }
}

// ---------- what holds it up ----------
const foot = (p, x, z) => p.add(pad(0.1, 0.045), stone, [x, 0.135, z]);
function supports(p) {
  const K = track(), o = { p: new Vector3(), t: new Vector3(), u: new Vector3() };
  // No post may stand where a car goes by.
  const clear = (x, z, high, s) => K.P.every((q, i) => Math.abs(i * K.step - s) < 0.8 || Math.hypot(q.x - x, q.z - z) > 0.27 || q.y > high);
  for (let s = 0.2; s < K.long - 0.4; s += 0.82) {
    if (s > K.loop[0] - 0.5 && s < K.loop[1] + 0.3) continue;
    K.frame(s, o);
    const under = o.p.clone().addScaledVector(o.u, -0.122), { x, y, z } = o.p.addScaledVector(o.u, -0.2), l = Math.hypot(o.t.x, o.t.z), sx = l > 0.15 ? o.t.z / l : 1, sz = l > 0.15 ? -o.t.x / l : 0, tall = y >= 1.5, w = 0.2;
    const at = (e, k) => { // Its foot stays on the ground's plate.
      const fx = x + e * sx * w, fz = z + e * sz * w, f = Math.min(1, 2.03 / Math.hypot(fx, fz));
      return [x + (fx * f - x) * (1 - k), 0.12 + (y - 0.12) * k, z + (fz * f - z) * (1 - k)];
    };
    if (y < 0.17 || !(tall ? [-1, 1] : [0]).every((e) => clear(at(e, 0)[0], at(e, 0)[2], y, s))) continue;
    p.add(stick([x, y, z], under.toArray(), 0.032), cream).add(pad(0.06, 0.03), navy, [x, y, z]);
    if (!tall) { p.add(stick([x, 0.12, z], [x, y, z], 0.045, 8), cream); foot(p, x, z); continue; }
    // A tall one stands on two legs, with a cross between them.
    two((e) => { p.add(stick(at(e, 0), at(e, 1), 0.045, 8), cream).add(stick(at(e, 0.06), at(-e, 0.48)), cream).add(stick(at(e, 0.48), at(-e, 0.82)), cream); foot(p, at(e, 0)[0], at(e, 0)[2]); });
    [0.48, 0.82].forEach((k) => p.add(stick(at(-1, k), at(1, k)), cream));
  }
  // The loop: a post at each side, and one behind that reaches over to its top.
  // Each holds the spine from outside, where no car comes.
  [[[-1.5, 0.12, 0.04], [-1.46, 1.65, 0.17], [-1.32, 1.65, 0.17]], [[0.45, 0.12, -0.76], [0.72, 1.7, -0.6], [1.07, 1.66, -0.54], [1.07, 1.66, -0.17], [0.92, 1.65, -0.17]], [[0.22, 0.12, -0.74], [0.22, 2.9, -0.66], [MID, 2.92, 0]]].forEach(([a, b, ...more]) => { p.add(stick(a, b, 0.055, 10), cream).add(ball(0.075, 10), navy, b); more.reduce((u, v) => (p.add(stick(u, v, 0.04, 8), cream), v), b); foot(p, a[0], a[2]); });
  p.add(stick([MID, 2.95, 0], [MID, 2.76, 0], 0.04, 8), cream).add(stick([0.22, 1.3, -0.71], [0.45, 0.12, -0.76], 0.03), cream).add(stick([-1.48, 1.0, 0.1], [-1.36, 0.12, -0.24], 0.03), cream);
}

// ---------- the station ----------
const flagPaint = (c, x0) => like(C.leaf, { c, r: 0.7, sway: (x) => clamp((x - x0) / 0.4) });
function flag(p, x, y, z, c) { // A pole's top at (x, y, z); the cloth waves from it.
  p.add(stick([x, y - 0.5, z], [x, y, z], 0.02), steel).add(ball(0.035, 8), brass, [x, y + 0.02, z]);
  p.add(plate([[0, -0.11, 0.01], [0.36, -0.02, 0.02], [0.36, 0.02, 0.02], [0, 0.11, 0.01]], 0.025, 0.006, { steps: 1 }), flagPaint(c, x), [x + 0.005, y - 0.13, z]);
}
function station(p) {
  [0.56, 0.7, 0.84].forEach((z) => p.add(slab(1.36, 0.135, 0.07, 0.025), C.plank, [-0.53, 0.27, z], [90, 0, 0]));
  [-1.17, -0.53, 0.11].forEach((x) => p.add(box(0.1, 0.18, 0.34, 0.02), C.post, [x, 0.17, 0.7]));
  [[-1.2, 0.62], [0.13, 0.62], [-1.2, 1.43], [0.13, 1.43]].forEach(([x, z]) => p.add(stick([x, 0.1, z], [x, 1.3, z], 0.038, 10), C.post).add(pad(0.075, 0.04), navy, [x, 0.14, z]).add(pad(0.06, 0.03), brass, [x, 1.24, z]));
  [0.62, 1.43].forEach((z) => p.add(stick([-1.24, 1.28, z], [0.17, 1.28, z], 0.033, 8), C.wood));
  // A rail at the back of the platform.
  p.add(stick([-1.2, 0.56, 0.54], [0.13, 0.56, 0.54], 0.022), cream);
  [-1.2, -0.76, -0.31, 0.13].forEach((x) => p.add(stick([x, 0.27, 0.54], [x, 0.56, 0.54], 0.022), cream));
  // The striped canvas roof with its scallops.
  const ys = (u) => 0.27 * (1 - u * u), arc = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1], roof = plate([...arc.map((u) => [u * 0.46, ys(u)]), ...[...arc].reverse().map((u) => [u * 0.46, ys(u) + 0.045])], 0.178, 0, { steps: 1 }), lap = plate([[-0.086, 0.02], [-0.07, -0.045, 0.03], [0, -0.085, 0.05], [0.07, -0.045, 0.03], [0.086, 0.02]], 0.028, 0, { steps: 1 });
  for (let i = 0; i < 8; i++) { const x = -1.155 + i * 0.178, c = i % 2 ? C.linen : C.felt; p.add(roof, c, [x, 1.29, 1.02], [0, -90, 0]).add(lap, c, [x, 1.3, 1.485]).add(lap, c, [x, 1.3, 0.555]); }
  p.add(stick([-1.25, 1.605, 1.02], [0.18, 1.605, 1.02], 0.028, 8), brass);
  // Warm lamps under the eave, and the starting bell on its post.
  [-0.98, -0.68, -0.38, -0.08].forEach((x) => p.add(peg(0.035, 0.07), iron, [x, 1.22, 1.43]).add(ball(0.055, 8), C.warm, [x, 1.16, 1.43]));
  p.add(lathe([[0, -0.11], [0.085, -0.115, 0.012], [0.06, -0.07, 0.03], [0.04, -0.01, 0.03], [0, 0]], 14, 1, 1), C.gold, [0.22, 1.02, 0.62]).add(stick([0.13, 1.03, 0.62], [0.23, 1.03, 0.62], 0.02), iron);
  flag(p, -0.53, 2.02, 1.02, "#ffc02a");
}
function ground() {
  const p = new Part(), bush = like(C.leaf2, { sway: (x, y) => clamp((y - 0.2) / 0.4) * 0.3 });
  p.add(lathe([[0, -0.4], [2.06, -0.4], [2.15, -0.3, 0.08], [2.15, 0.03, 0.05], [2.08, 0.08], [0, 0.08]], 40, 1, 1), C.earth).add(lathe([[2.13, 0.03], [2.11, 0.09, 0.03], [2.03, 0.105], [0, 0.105]], 40, 1, 1), C.grass);
  for (let i = 0; i < 6; i++) p.add(lump(0.1 + (i % 3) * 0.02, { seg: 8, seed: i, flat: 0.8 }), i % 2 ? stone : C.rock, [Math.sin(i * 1.05) * 2, -0.2 + (i % 2) * 0.07, Math.cos(i * 1.05) * 2]);
  // A paved yard under the station, with steps up to the platform.
  p.add(slab(1.62, 1.04, 0.05, 0.03), C.sand, [-0.53, 0.11, 0.96], [90, 0, 0]).add(slab(0.34, 0.13, 0.1, 0.02), stone, [0.3, 0.14, 0.7]).add(slab(0.2, 0.13, 0.18, 0.02), stone, [0.23, 0.18, 0.7]);
  [[0.48, 0.24, 0.66, 0.2], [0.66, 0.2, 0.62, 0.13], [-1.2, 0.25, 0.22, 0.19], [-0.2, 0.3, -1.36, 0.26], [0.2, 0.24, -1.42, 0.18], [1.2, 0.24, 0.3, 0.17]].forEach(([x, y, z, r], i) => p.add(lump(r, { seg: 11, swell: 0.26, seed: i }), bush, [x, y, z]));
  station(p); rails(p); supports(p);
  flag(p, -1.15, 4.46, -1.74, "#e2331f");
  p.add(stick([-1.15, 0.12, -1.74], [-1.15, 4, -1.74], 0.035, 8), cream); foot(p, -1.15, -1.74);
  flag(p, MID, 3.42, 0, "#12918b");
  return p;
}

// ---------- the train: each car written round the middle of the rail ----------
const SIDE = [[-0.18, 0.09, 0.03], [0.16, 0.09, 0.04], [0.2, 0.17, 0.05], [0.15, 0.27, 0.07], [0.05, 0.24, 0.04], [-0.06, 0.22, 0.04], [-0.11, 0.37, 0.04], [-0.18, 0.37, 0.04]];
function car(paint, first) {
  const p = new Part(), wheel = disc(0.047, 0.026), side = plate(SIDE, 0.045, 0.016, { steps: 1 });
  p.add(slab(0.28, 0.34, 0.06, 0.03), iron, [0, 0.11, -0.005], [90, 0, 0]).add(slab(0.31, 0.12, 0.05), paint, [0, 0.17, 0.165]).add(slab(0.31, 0.26, 0.05, 0.05), paint, [0, 0.245, -0.15]).add(slab(0.24, 0.13, 0.03, 0.03), navy, [0, 0.26, -0.12]).add(stick([0, 0.1, -0.17], [0, 0.1, -0.43], 0.022), steel);
  two((s) => {
    p.add(side, paint, [s * 0.162, 0, 0], [0, -90, 0]).add(slab(0.26, 0.035, 0.012, 0.012, false), cream, [s * 0.188, 0.155, -0.01], [0, s * 90, 0]).add(plate(star(0.05, 0.028, 0.004), 0.016, 0.004, { steps: 1, back: false }), yellow, [s * 0.188, 0.29, -0.14], [0, s * 90, 0]);
    // Wheels above, under and beside the rail, on their yoke.
    [-0.11, 0.11].forEach((z) => p.add(wheel, C.rubber, [s * 0.13, 0.074, z], [0, 0, 90]).add(wheel, C.rubber, [s * 0.148, -0.072, z], [0, 0, 90]).add(wheel, C.rubber, [s * 0.19, 0, z]).add(box(0.022, 0.18, 0.05, 0, 0), steel, [s * 0.172, 0.015, z]));
  });
  if (first) p.add(peg(0.045, 0.04, 12), brass, [0, 0.18, 0.195], [90, 0, 0]).add(ball(0.032, 8), C.lamp, [0, 0.18, 0.212]);
  return p;
}
function rider(head, shirt) { // Round and happy.
  const p = new Part(), y = 0.385;
  p.add(lathe([[0, 0.13], [0.09, 0.13, 0.03], [0.08, 0.27, 0.05], [0, 0.29]], 14, 1, 1), shirt, [0, 0, -0.06]).add(ball(0.118, 16), head, [0, y, -0.045]);
  two((s) => {
    p.add(ball(0.025, 8), ink, [s * 0.042, y + 0.015, 0.064]).add(ball(0.008, 6), C.lamp, [s * 0.036, y + 0.026, 0.086]).add(tube([[s * 0.08, 0.25, -0.05], [s * 0.13, 0.27, 0.01], [s * 0.09, 0.3, 0.07]], 0.028, 0.025, { sides: 6, smooth: 2 }), shirt).add(ball(0.032, 8), head, [s * 0.09, 0.3, 0.075]);
  });
  p.add(tube([[-0.04, y - 0.033, 0.064], [0, y - 0.052, 0.07], [0.04, y - 0.033, 0.064]], 0.009, 0.009, { sides: 5, smooth: 3 }), C.dark);
  return p;
}
const bar = () => { const p = new Part(); two((s) => p.add(tube([[s * 0.15, 0.2, 0.17], [s * 0.15, 0.3, 0.11]], 0.02, 0.02, { sides: 6, smooth: 0 }), steel)); return p.add(tube([[-0.16, 0.3, 0.11], [0.16, 0.3, 0.11]], 0.028, 0.028, { sides: 8, smooth: 0 }), C.rubber); };

const CARS = [[red, yellow, C.blue, true], [C.teal, C.pink, yellow, false], [C.violet, C.sky, red, false]];
export default {
  id: "coaster", name: "Coaster",
  spec: () => {
    const nodes = { ground: { part: ground() } };
    CARS.forEach(([paint, head, shirt, first], i) => {
      nodes["car" + i] = { part: car(paint, first) };
      nodes["rider" + i] = { up: "car" + i, from: [0, 0.14, -0.05], part: rider(head, shirt), moves: [{ by: "lean", turn: ["x", 24] }] };
      nodes["bar" + i] = { up: "car" + i, from: [0, 0.2, 0.17], part: bar(), moves: [{ by: "open", turn: ["x", 62] }] };
    });
    return { pulls: { open: { start: 1, stiff: 2.6, calm: 0.5 }, lean: { stiff: 2, calm: 0.3 }, nudge: { stiff: 0.6, calm: 0.3 } }, nodes };
  },
  live(rig, k) {
    const K = track(), { nodes } = rig, o = { p: new Vector3(), t: new Vector3(), u: new Vector3() }, a = new Vector3(), x = new Vector3(), m = new Matrix4();
    // How far it is up to the top, and how fast it would be there and after: from the height, as on a real one.
    const climb = K.top - HOME, high = K.frame(K.top, o).p.y, pace = (s) => Math.sqrt(1.4 + 19.6 * Math.max(0, high - K.frame(s - GAP, o).p.y)), brake = (v, left) => Math.min(v, Math.sqrt(36 * Math.max(0, left)) + 0.8);
    let need = 0; for (let d = climb; d < K.long; d += 0.1) need += 0.1 / brake(pace(HOME + d), K.long - d);
    const speed = need / 1.45, loop = K.loop.map((s) => s - HOME);
    let go = -1, gone = 0, hold = 0, boost = 0, time = 0, nudge = 2, said = 0;
    const set = () => {
      const s = HOME + gone + (go < 0 ? rig.t.nudge.x * 0.1 : 0);
      CARS.forEach((_, i) => {
        const at = s - i * GAP, node = nodes["car" + i];
        K.frame(at - 0.13, o); a.copy(o.p); K.frame(at + 0.13, o); a.add(o.p).multiplyScalar(0.5); K.frame(at, o);
        x.crossVectors(o.u, o.t); (node.shift ||= new Vector3()).copy(a); node.pose.setFromRotationMatrix(m.makeBasis(x, o.u, o.t));
      });
      rig.awake = true;
    };
    const say = (n, name, more) => { if (said < n) { said = n; k.play(name, more); } };
    set(); rig.shape();
    return {
      touch(node) {
        const i = /\d$/.test(node || "") ? +node.at(-1) : -1;
        rig.kick("lean", i < 0 ? 3 : -6);
        if (i >= 0) { const r = nodes["rider" + i]; r.hop = 1; k.puff([r.parent.position.x, r.parent.position.y + 0.55, r.parent.position.z], 3, { size: 0.06, color: "#ffe27a", wide: 0.5, up: 1 }); }
        if (go < 0) { go = 0; gone = 0; hold = 0.22; said = 0; boost = 0; rig.to("open", 0).kick("open", -5); k.play("ding", { gain: 0.55 }); }
        else { boost = Math.min(0.6, boost + 0.2); k.play(gone < climb ? "ding" : "wheee", { gain: 0.35, rate: 1.1 + Math.random() * 0.2 }); }
      },
      step(dt, near) {
        time += dt;
        if (go >= 0) {
          go += dt * (1 + boost); boost *= Math.exp(-dt);
          let t = dt * (1 + boost);
          if (go < 0.25) gone = -0.07 * Math.sin((go / 0.25) * Math.PI); // It settles back before the chain takes it.
          else if (gone < climb) {
            say(1, "ratchet", { gain: 0.5 }); if (go > 0.75) say(2, "ratchet", { gain: 0.5, rate: 1.15 });
            const u = clamp((go - 0.25) / 0.85); gone = climb * (u < 0.9 ? u * 1.06 : 0.954 + 0.46 * (u - 0.9));
            if (u >= 1) gone = climb; else if (!k.calm) gone += 0.035 * Math.abs(Math.sin(go * 34)); // Click by click.
          } else if (hold > 0) { hold -= t; rig.to("lean", 1); }
          else {
            if (said < 3) for (let i = 0; i < 3 && !k.calm; i++) nodes["rider" + i].hop = 1;
            say(3, "whoosh", { gain: 0.55 }); rig.to("lean", said > 4 ? 0.5 : -0.35);
            if (gone > loop[0] && said < 4) { say(4, "wheee", { gain: 0.55 }); k.spark([MID, LOW + 2 * R + 0.25, 0.1], 12, { color: "#ffd23c", size: 0.06 }); }
            if (K.long - gone < 2.2 && said < 5) { say(5, "brake", { gain: 0.35 }); rig.to("lean", 0.5); k.puff([-0.55, 0.45, 1.25], 5, { size: 0.12, color: "#ffffff", wide: 1, up: 0.4 }); }
            gone += brake(pace(HOME + gone), K.long - gone) * speed * t;
            if (gone >= K.long) { gone = 0; go = -1; rig.to("open", 1).to("lean", 0).kick("lean", 4).kick("nudge", 3); }
          }
        } else if ((nudge -= dt * near) < 0) { nudge = 2.5 + Math.random() * 3; rig.kick("nudge", (Math.random() < 0.5 ? -1 : 1) * (k.calm ? 1.5 : 4)).kick("lean", 1.2); }
        CARS.forEach((_, i) => {
          const r = nodes["rider" + i]; r.hop = Math.max(0, (r.hop || 0) - dt * 2);
          (r.shift ||= new Vector3()).set(0, 0.09 * Math.sin((1 - r.hop) * Math.PI) * (r.hop > 0 ? 1 : 0), 0);
          r.pose.setFromAxisAngle(a.set(0, 0, 1), (k.calm ? 0 : near) * 0.09 * Math.sin(time * (1.7 + i * 0.23) + i * 2.1));
        });
        set(); rig.step(dt);
      },
    };
  },
};
