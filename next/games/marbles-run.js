/* The marble run as things: the tall machine with its pieces, the glass pipes with their letter plates, the glass balls,
   and the way a ball takes through it all. A ball's way is worked out once, from the pipe to the basket; speed comes from height. */
import { BufferGeometry, Color, Group, Matrix4, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Glide } from "../engine/glide.js";
import { Many } from "../engine/many.js";
import { pipe as rod } from "../engine/nature.js";
import { C, like } from "../engine/colors.js";
import { fit } from "../engine/print.js";
import { Part, ball, box, can, lathe, plate, rect, ring, star } from "../engine/shape.js";

/** R: the ball in the cup. RR: the same ball in the machine. Z: how deep the machine stands. */
export const R = 0.74, RR = 0.46, Z = -1.9, CUP = [0, 0, 3.2], PZ = 1, MOUTH = 3.3;
const LZ = Z + 0.9; // The lift stands before the rails: the ball in it passes no bend from behind.
export const PIECES = ["seesaw", "tunnel", "trampoline", "scoops", "spiral", "flowers"];
const { navy: NAVY, cream: CREAM, yellow: YELLOW, orange: ORANGE, teal: TEAL, red: RED, leaf: LEAF, plank: WOOD, sand: PALE, brass: BRASS, gold: GOLD } = C;
// Glass, which the kit has none of in these three kinds: the rim of the ball, its shine and the funnel's water.
const WATER = like(like(C.foam, "#cdf4f8"), { r: 0.08 }), SHINE = like(C.tint, { r: 0.2, g: 0.55 }), RIM = like(like(C.sky, "#8fe0e8"), { r: 0.1, g: 0.3 });
const RAILS = [C.yellow.c, C.orange.c, C.teal.c, C.red.c], BARS = [C.red.c, C.orange.c, C.yellow.c, C.leaf2.c, C.teal.c, C.blue.c], TONES = [1, 1.122, 1.26, 1.335, 1.498, 1.682];
const PI = Math.PI, V = (...a) => new Vector3(...a), M = new Matrix4(), Q = new Quaternion(), ONE = V(1, 1, 1), AXIS = V(0, 0, 1), T = new Color();

// ---------- shapes of our own ----------
/** The inside of a glass thing: only its far half is drawn, so what is in it stays clear. It is lit as what it shows, from inside: lit from outside it glowed pale at night. */
export function inside(g) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const a = x[i + 1]; x[i + 1] = x[i + 2]; x[i + 2] = a; } const n = g.attributes.normal?.array; for (let i = 0; i < n?.length; i++) n[i] = -n[i]; return g; }
const tube = (points, r, sides = 8) => rod(points.map((p) => p.toArray()), r, r, sides, 0);
const along = (a, b, n) => [...Array(n + 1)].map((_, i) => V().lerpVectors(a, b, i / n));
const stick = (p, a, b, r, paint, seg = 6) => p.add(tube([a, b], r, seg), paint, [0, 0, 0], [0, 0, 0], 1, true);
// A collar with its two brass bolts round a pipe that runs along x or along y.
const collar = (p, x, y, z, r, turn) => { p.add(ring(r + 0.07, r - 0.02, 0.18, 0.04), CREAM, [x, y, z], turn); p.add(ball(0.055), BRASS, [x, y, z + r + 0.08]); };

// ---------- where everything stands ----------
/** wide: a screen lying down. The rows are the rails, from the top; each runs from its first point to its second. */
export function layout(wide, n = 0) {
  const rows = wide ? [[-4.9, 6.25, 4.9, 5.85], [4.9, 4.95, -4.9, 4.55], [-4.9, 3.65, 3.9, 3.25]] : [[-2.25, 9.85, 2.25, 9.45], [2.25, 8.45, -2.25, 8.05], [-2.25, 7.05, 2.25, 6.65], [2.25, 5.8, 0.45, 5.45]];
  // In the order the ball comes to them; the scoop wheel and the funnel have their own places.
  const at = wide ? [[0, 0.2], [0, 0.52], [0, 0.82], [1, 0.2], [1, 0.5], [1, 0.8], [2, 0.22]] : [[0, 0.24], [0, 0.72], [1, 0.26], [1, 0.73], [2, 0.73], [2, 0.27], [3, 0.5]];
  const slots = Object.fromEntries(["xylophone", "seesaw", "flowers", "wheel", "tunnel", "trampoline", "bell"].map((name, i) => [name, at[i]]));
  const have = new Set(["xylophone", "wheel", "bell", ...PIECES.slice(0, n)]);
  const L = { wide, rows, slots, have, lift: wide ? -5.75 : -3.05, basket: wide ? V(5.15, 1, -0.2) : V(0, 3.3, -1.2), top: rows[0][1], coat: RAILS[Math.max(0, n - PIECES.length) % RAILS.length] };
  L.mid = (name) => { const [r, t] = slots[name], [x0, y0, x1, y1] = rows[r]; return { x: mix(x0, x1, t), y: mix(y0, y1, t), dir: Math.sign(x1 - x0), slope: (y1 - y0) / (x1 - x0), row: r }; };
  L.turn = (i) => { const a = rows[i], b = rows[i + 1]; return { x: a[2], y: (a[3] + b[1]) / 2, r: (a[3] - b[1]) / 2, side: Math.sign(a[2] - a[0]) }; };
  return L;
}
const HALF = 0.8, TRAMP = (u) => (u < 0.4 ? -0.2 * (u / 0.4) ** 2 : -0.2 * (1 - (u - 0.4) / 0.6) + 1.6 * ((u - 0.4) / 0.6) * (1 - (u - 0.4) / 0.6));

/** The way from the pipe at x = fx: at(t) is where the ball is t seconds after it went in; marks say when it meets what. */
export function route(L, fx, up = 0) {
  const pts = [], marks = [], add = (p, v, mark) => { pts.push({ p, v }); if (mark) marks.push({ i: pts.length - 1, ...mark }); };
  const line = (a, b, v, n = 4) => along(a, b, n).slice(1).forEach((p) => add(p, v));
  // Into the funnel, which flings it high over all the plates into the lift: he never loses sight of it.
  const lx = L.lift, land = L.wide ? 3.5 : 5.8, top = V(lx, L.top + 0.1, LZ), hop = V(fx, MOUTH + up - 0.45, PZ), catches = V(lx, land, LZ), over = V(mix(fx, lx, 0.45), land + 2.4, PZ);
  add(V(fx, MOUTH + up - 0.2, PZ), 2); line(V(fx, MOUTH + up - 0.2, PZ), hop, 2, 3);
  for (let k = 1; k <= 16; k++) { const t = k / 16, s = 1 - t; add(V().addScaledVector(hop, s * s).addScaledVector(over, 2 * s * t).addScaledVector(catches, t * t), 5 + 4 * Math.abs(2 * t - 1)); }
  marks.push({ i: pts.length - 1, what: "lift" }); line(catches, top, Math.max(2.5, (L.top - land) / 0.9), 12);
  const [x0, y0] = L.rows[0]; for (let k = 1; k <= 6; k++) { const t = k / 6, s = 1 - t; add(V(s * s * lx + 2 * s * t * lx + t * t * x0, s * s * top.y + 2 * s * t * (top.y + 0.55) + t * t * y0, mix(LZ, Z, t * t)), 3); }
  const pieces = [...L.have].filter((name) => L.slots[name]).map((name) => ({ name, ...L.mid(name) }));
  L.rows.forEach(([a, b, c, d], r) => {
    const last = r === L.rows.length - 1, spiral = last && L.have.has("spiral"), end = spiral ? L.basket.x - Math.sign(c - a) * 0.66 : c, n = Math.ceil(Math.abs(end - a) / 0.14), seen = {};
    for (let k = 1; k <= n; k++) {
      const x = mix(a, end, k / n), y = mix(b, d, clamp((x - a) / (c - a))); let dy = 0, mark = null;
      for (const q of pieces) if (q.row === r) {
        const u = ((x - q.x) * q.dir) / (2 * HALF) + 0.5; if (u < 0 || u > 1) continue;
        if (q.name === "trampoline") { dy = TRAMP(u); if (u >= 0.4 && !seen.boing) mark = { what: (seen.boing = q.name) }; continue; }
        if (q.name === "xylophone") { const k2 = Math.floor(u * 6); if (k2 < 6 && seen.bar !== k2) mark = { what: q.name, k: (seen.bar = k2) }; }
        else if (u > (q.name === "tunnel" || q.name === "seesaw" ? 0.05 : 0.45) && !seen[q.name]) mark = { what: (seen[q.name] = q.name) };
      }
      add(V(x, y + dy, Z), 0, mark);
    }
    if (!last) { const t = L.turn(r), scoop = !r && L.have.has("scoops"); for (let k = 1; k <= 10; k++) { const w = (k / 10) * PI; add(V(t.x + Math.sin(w) * t.r * t.side, t.y + Math.cos(w) * t.r, Z), scoop ? 1.5 : 0, k === 1 ? { what: scoop ? "scoops" : "elbow" } : null); } }
  });
  const from = pts.at(-1).p.clone(), B = L.basket;
  if (L.have.has("spiral")) {
    const a0 = Math.atan2(from.z - B.z, from.x - B.x), turns = Math.sign(B.x - from.x) || 1; marks.push({ i: pts.length - 1, what: "spiral" });
    for (let k = 1; k <= 40; k++) { const t = k / 40, a = a0 + turns * t * PI * 4, rad = 0.5 * (1 - t * 0.9), w = Math.min(1, k / 8); add(V(B.x + Math.cos(a) * rad, mix(from.y, B.y + 1.6, t), mix(from.z, B.z + Math.sin(a) * rad, w)), 3.2); }
    line(pts.at(-1).p.clone(), V(B.x, B.y + 0.55, B.z), 4, 5);
  } else for (let k = 1; k <= 10; k++) { const t = k / 10, p = V().lerpVectors(from, V(B.x, B.y + 0.55, B.z), t); p.y = mix(from.y, B.y + 0.55, t * t) + Math.sin(PI * t) * 0.35; add(p, 3.5); }
  // Rolling: what he sees fall gets faster, what climbs gets slower.
  let v = 2.4, T = 0; const times = [0];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], far = a.p.distanceTo(b.p);
    if (b.v) v = clamp(b.v, 1.5, 5); else v = clamp(Math.sqrt(Math.max(0, v * v + 18 * (a.p.y - b.p.y))) * (1 - 0.06 * far), 2, 6);
    times.push((T += far / (b.v || v)));
  }
  const want = 5.6 + 0.3 * (L.have.size - 3), k = want / T; for (let i = 0; i < times.length; i++) times[i] *= k;
  return {
    total: want, marks: marks.map((m) => ({ ...m, t: times[m.i] })).sort((a, b) => a.t - b.t),
    at(t, out = V()) { let lo = 0, hi = times.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (times[m] > t) hi = m; else lo = m; } return out.lerpVectors(pts[lo].p, pts[hi].p, clamp((t - times[lo]) / (times[hi] - times[lo] || 1))); },
  };
}

/* A wheel under his finger: turn(by) as far round its middle as the finger went, free() lets it roll out. */
const rolls = () => { const g = new Glide({ slow: 1.3 }); return { g, turn: (by) => { if (!g.held) g.grab(); g.drag(by); }, free: () => g.free() }; };

// ---------- the glass ball ----------
/** Its foot at 0. inner: what is in it, always upright. The far half of the glass, a bright rim that always faces us, and a few bubbles that roll with it. */
export function marbles(stage) {
  const S = stage.paint.solid, shell = new Part().add(ring(R * 1.01, R * 0.77, 0.012, 0.004), WATER, [0, 0, 0], [90, 0, 0]).build(undefined, 0), rim = new Part().add(ring(R * 1.02, R * 0.955, 0.02, 0.008), RIM, [0, 0, 0], [90, 0, 0]).add(ring(R * 0.86, R * 0.77, 0.01, 0.004,undefined, 0.15, 0.56), SHINE, [0, 0, 0.02], [90, 0, 0]).add(ball(R * 0.06), SHINE, [-R * 0.3, R * 0.72, 0.03], [0, 0, 0], [1, 1, 0.3]).build(undefined, 0);
  const d = new Part(); [[0.94, 0.3, 0.1], [-0.9, -0.38, 0.2], [0.3, -0.93, -0.2], [-0.35, 0.9, -0.25], [0.55, 0.45, -0.7], [-0.6, -0.3, -0.74]].forEach(([x, y, z], i) => d.add(ball(R * (i % 2 ? 0.07 : 0.1)), [TEAL, ORANGE, YELLOW][i % 3], [x * R * 0.93, y * R * 0.93, z * R * 0.93]));
  const dots = d.build(undefined, 0), up = V();
  return {
    make(parent) {
      const group = new Group(), inner = new Group(), body = new Group(), mesh = (g, m, to) => { const o = new Mesh(g, m); to.add(o); return o; };
      group.userData.name = "Ball"; body.position.y = R; parent.add(group); group.add(body); body.add(inner);
      const stands = (o) => ((o.castShadow = o.receiveShadow = true), o); // The thing and the glass ball's rim throw its shadow.
      const marks = stands(mesh(dots, S, body)), glint = stands(mesh(rim, S, body)), glass = mesh(shell, stage.paint.glass, glint); glass.renderOrder = 1; glass.position.z = -R * 0.45; // Only a rim of glass, behind the thing: nothing pale ever lies over it.
      return {
        group, inner, body, glint,
        /** Roll this far (in the space it moves in), and keep what is inside upright. */
        roll(dx, dz = 0) { const far = Math.hypot(dx, dz); if (far > 1e-5) marks.quaternion.premultiply(Q.setFromAxisAngle(up.set(dz / far, 0, -dx / far), far / (R * group.scale.x))); },
        face() { inner.quaternion.copy(group.quaternion).invert(); glint.quaternion.copy(group.quaternion).invert().multiply(stage.camera.quaternion); },
      };
    },
    free() { shell.dispose(); rim.dispose(); dots.dispose(); },
  };
}

// ---------- the pipes with their letters ----------
const PLATE = 1.45, ROUND = { steps: 10 }; // A plate he touches has round corners.
function face(letter, lit) {
  const p = new Part(), s = PLATE;
  p.add(plate(rect(s + 0.02, s + 0.02, 0.28), 0.12, 0.05, ROUND), lit ? like(like(C.orange, "#ff8a1f"), { r: 0.3, g: 0.12 }) : NAVY, [0, 0, 0]).add(plate(rect(s - 0.16, s - 0.16, 0.2), 0.08, 0.03, ROUND), lit ? like(like(C.yellow, "#ffe14a"), { r: 0.4, g: 0.12 }) : like(like(C.white, "#fff6e2"), { r: 0.55, g: 0.1 }), [0, 0, 0.05]);
  for (const x of [-1, 1]) for (const y of [-1, 1]) p.add(ball(0.05), BRASS, [x * (s / 2 - 0.16), y * (s / 2 - 0.16), 0.1]);
  p.join(fit(letter, s - 0.36, s - 0.34, { high: letter.length > 1 ? 1.22 : 1.45, paint: like(C.ink, { r: 0.6 }), thick: 0.07, round: 0.012 }), [0, 0, 0.09]); // In the middle of its plate, never touching the frame.
  return p.build(undefined, 0.5);
}
/** One pipe: a stem from the ground, the plate on it, and on top the open glass funnel. */
export function pipe(stage, parent) {
  const S = stage.paint.solid, group = new Group(), board = new Group(), head = new Group(), foot = new Group(); group.userData.name = "Pipe"; parent.add(group); group.add(foot, board, head);
  const mesh = (g, m, to) => { const o = new Mesh(g, m); o.castShadow = o.receiveShadow = m === S; to.add(o); return o; };
  const stem = new Part().add(can(0.6, 0.22, 0.08), NAVY, [0, 0.11, -0.1]).add(ring(0.58, 0.46, 0.2, 0.05), ORANGE, [0, 0.3, -0.1]).add(ring(0.58, 0.44, 0.24, 0.06), CREAM, [0, 2.52, -0.1]);
  for (const x of [-0.42, 0.42]) stem.add(can(0.035, 2.2, 0, 6), TEAL, [x, 1.4, -0.34]);
  mesh(stem.build(), S, foot); mesh(inside(can(0.5, 2.3, 0)), stage.paint.glass, foot).position.set(0, 1.4, -0.1);
  head.position.set(0, 2.62, -0.1); head.rotation.x = 0.32;
  const neck = [[0.3, -0.05], [0.34, 0.2], [0.52, 0.42], [0.74, 0.7]];
  const glass = mesh(inside(lathe([...neck.map(([r, y]) => [r, y, 0.1])])), stage.paint.glass, head); glass.renderOrder = 1;
  const lip = new Part().add(ring(0.82, 0.69, 0.12, 0.05), CREAM, [0, 0.72, 0]).add(ring(0.42, 0.3, 0.14, 0.04), ORANGE, [0, 0, 0]);
  for (const a of [-70, 0, 70]) lip.add(ball(0.055), BRASS, [Math.sin((a * PI) / 180) * 0.82, 0.72, Math.cos((a * PI) / 180) * 0.82]);
  stick(lip, V(0, 0, 0.36), V(0, 0.68, 0.78), 0.02, SHINE, 5); mesh(lip.build(), S, head);
  const plateMesh = mesh(new BufferGeometry(), S, board); board.position.set(0, 1.83, 0.34);
  const it = { group, board, head, letter: "", lit: false, swing: new Spring(0, 1.5, 0.16), gulp: new Spring(1, 3.2, 0.25), flip: new Spring(1, 2.6, 0.55), gape: 0, geo: [] };
  /** The pipe stands this much higher; its foot stays on the ground. */
  it.raise = (h) => { group.position.y = h; foot.position.y = -h; foot.scale.y = 1 + h / 2.62; };
  it.open = () => (it.gape = 0.6); // The funnel opens wide, to show that something goes in there.
  const show = () => { plateMesh.geometry = it.geo[+it.lit]; };
  it.write = (letter) => { if (letter === it.letter) return; for (const g of it.geo) g.dispose(); it.geo = [face(letter), face(letter, true)]; it.letter = letter; it.lit = false; show(); it.flip.x = 0.08; };
  it.light = (on) => { it.lit = on; show(); };
  it.step = (dt) => { board.rotation.z = it.swing.step(dt); board.scale.y = Math.max(0.05, it.flip.step(dt)); const g = it.gulp.step(dt), o = 1 + 0.42 * Math.sin((PI * (it.gape = Math.max(0, it.gape - dt))) / 0.6); head.scale.set((2 - g) * o, g, (2 - g) * o); };
  it.close = () => { for (const g of it.geo) g.dispose(); group.removeFromParent(); group.traverse((o) => o.geometry?.dispose()); };
  return it;
}

// ---------- the machine ----------
/** The whole machine at once; building() is the same in small steps, so that a new piece costs no picture. */
export const machine = (...all) => { const steps = building(...all); let s; while (!(s = steps.next()).done); return s.value; };
/** fresh: the piece that has just been won stands in a group of its own, so it can be lowered in. */
export function* building(stage, parent, L, fresh, sing, bits) {
  const S = stage.paint.solid, G = stage.paint.glass, group = new Group(), frame = new Part(), steps = [], parts = {}, coat = { c: L.coat, r: 0.28 };
  // Named for what it is: the rails and posts here, each piece below.
  group.userData.name = "Track"; parent.add(group);
  const NAMES = { xylophone: "Xylophone", wheel: "Wheel", bell: "Bell", seesaw: "Seesaw", tunnel: "Tunnel", trampoline: "Trampoline", scoops: "Wheel", flowers: "Flower", spiral: "Tub" };
  const solid = (g, to = group, cast = true) => { const m = new Mesh(g, S); m.castShadow = cast; m.receiveShadow = true; to.add(m); return m; };
  const clear = (g, to = group) => { const m = new Mesh(g, G); m.renderOrder = 1; to.add(m); return m; };
  const many = (part, n, to, colours) => { const m = new Many(part.build(), S, n); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; if (colours) for (let i = 0; i < n; i++) m.setColorAt(i, T.set(colours[i % colours.length])); to.add(m); return m; };
  const put = (m, i, x, y, z, rz = 0, s = 1, sy = s) => { m.setMatrixAt(i, M.compose(V(x, y, z), Q.setFromAxisAngle(AXIS, rz), ONE.clone().set(s, sy, s))); m.instanceMatrix.needsUpdate = true; };
  /** A piece: its own group, what stands still in it, where it is touched, what it does when the ball comes. */
  const piece = (name, at, r, make) => { if (!L.have.has(name)) return; const g = name === fresh ? new Group() : group, p = name === fresh ? new Part() : frame; if (g !== group) group.add(g); const was = g.children.length, it = make(g, p); for (const m of g.children.slice(was)) m.userData.name = NAMES[name]; if (g !== group && p.pieces.length) solid(p.build(undefined, 0.5), g).userData.name = NAMES[name]; parts[name] = { name, group: g, at, r, ...it }; if (it.step) steps.push(it.step); };
  const own = (part, x, y, z, to) => { const m = solid(part.build(undefined, 0.5), to); m.position.set(x, y, z); return m; };

  // The frame: two posts, a beam behind every row and struts that carry the rails.
  const lx = L.lift, rx = L.wide ? 6.5 : 3.05, high = L.top + 0.55, back = Z - 0.8;
  for (const x of [lx - 0.05, rx]) frame.add(box(0.26, high, 0.26, 0.07), NAVY, [x, high / 2, back]).add(box(0.7, 0.22, 0.7, 0.08), NAVY, [x, 0.11, back]).add(ball(0.2), YELLOW, [x, high + 0.14, back]);
  frame.add(box(rx - lx + 0.3, 0.18, 0.18, 0.05), NAVY, [(rx + lx) / 2, high - 0.02, back]);
  const gap = (r, x) => ["trampoline", "seesaw"].some((name) => L.have.has(name) && L.slots[name][0] === r && Math.abs(x - L.mid(name).x) < HALF * 0.92);
  const tie = box(0.1, 0.08, 0.62, 0.02);
  L.rows.forEach(([a, b, c, d], r) => {
    const low = Math.min(b, d) - 1;
    frame.add(box(rx - lx, 0.14, 0.14, 0.04), NAVY, [(rx + lx) / 2, low + 0.2, back]);
    const y = (x) => mix(b, d, (x - a) / (c - a)) - RR - 0.05, n = Math.ceil(Math.abs(c - a) / 0.3);
    for (const z of [Z - 0.24, Z + 0.24]) { let run = []; for (let i = 0; i <= n; i++) { const x = mix(a, c, i / n); if (!gap(r, x)) run.push(V(x, y(x), z)); if (run.length > 1 && (i === n || gap(r, x))) { frame.add(tube(run, 0.1, 7), coat, [0, 0, 0], [0, 0, 0], 1, true); run = []; } else if (gap(r, x)) run = []; } }
    for (let i = 0, m = Math.round(Math.abs(c - a) / 0.55); i <= m; i++) { const x = mix(a, c, i / m); if (!gap(r, x)) frame.add(tie, i % 2 ? CREAM : NAVY, [x, y(x) - 0.08, Z]); }
    for (let i = 0; i < 3; i++) { const x = mix(a, c, 0.08 + i * 0.42); stick(frame, V(x, low + 0.2, back), V(x, y(x) - 0.12, Z - 0.3), 0.045, CREAM); frame.add(ball(0.07), BRASS, [x, low + 0.2, back + 0.1]); }
  });
  yield;
  // The bends: the ball flies off the rail into a curved cradle that throws it back the other way.
  for (let i = 0; i < L.rows.length - 1; i++) {
    const t = L.turn(i), far = t.r + RR + 0.07, arc = (k, z) => { const w = mix(0.2, 1, k / 14) * PI; return V(t.x + Math.sin(w) * far * t.side, t.y + Math.cos(w) * far, z); };
    for (const z of [Z - 0.24, Z + 0.24]) frame.add(tube([...Array(15)].map((_, k) => arc(k, z)), 0.1, 7), coat, [0, 0, 0], [0, 0, 0], 1, true);
    for (const k of [0, 5, 10]) { const p = arc(k, Z); frame.add(box(0.14, 0.14, 0.66, 0.05), CREAM, [p.x, p.y, p.z]); }
    stick(frame, arc(6, Z - 0.3), V(t.x + far * t.side, t.y, back), 0.06, NAVY, 8);
  }
  // The lift: two posts with a chain, a wheel at each end, buckets that never stop.
  for (const x of [-0.42, 0.42]) stick(frame, V(lx + x, 0, LZ - 0.62), V(lx + x, L.top + 1, LZ - 0.62), 0.06, ORANGE, 8);
  stick(frame, V(lx, 1.2, LZ - 0.6), V(lx, L.top + 1, LZ - 0.6), 0.025, NAVY, 5);
  const cup = new Part().add(lathe([[0, -0.14], [0.3, -0.12, 0.08], [0.38, 0.1, 0.03], [0.31, 0.1], [0, -0.06]]), TEAL).add(ring(0.39, 0.33, 0.05, 0.015), CREAM, [0, 0.1, 0]).add(box(0.1, 0.1, 0.4, 0.03), NAVY, [0, -0.08, -0.28]);
  const gear = new Part().add(ring(0.42, 0.32, 0.14, 0.04), WOOD, [0, 0, 0], [90, 0, 0]).add(box(0.72, 0.09, 0.08, 0.02), WOOD).add(box(0.09, 0.72, 0.08, 0.02), WOOD).add(can(0.11, 0.24, 0.04), BRASS, [0, 0, 0], [90, 0, 0]);
  const buckets = many(cup, 4, group), gears = many(gear, 2, group); buckets.userData.name = "Cup"; gears.userData.name = "Wheel"; const liftTurn = new Spring(1, 1, 1), long = L.top - 1.1, hand = rolls(); let run = 0, held = 0, gave = 0; // hand: a finger on one of the two wheels drives the chain.
  const liftStep = (dt) => { liftTurn.to = 1; const sp = liftTurn.step(dt); const by = hand.g.step(dt); run -= (by - gave) / 2.4; gave = by; if ((held -= dt) <= 0 && !hand.g.held) run += dt * sp * 1.1; for (let i = 0; i < 4; i++) put(buckets, i, lx, 1.1 + ((run + (i * long) / 4) % long) - RR + 0.02, LZ); for (let i = 0; i < 2; i++) put(gears, i, lx, i ? L.top + 1 : 1.15, LZ - 0.66, -run * 2.4); };
  steps.push(liftStep);
  const gearAt = [1.15, L.top + 1].map((y) => V(lx, y, LZ - 0.66));
  parts.lift = { at: V(lx, (L.top + 1) / 2, LZ), r: 0.8, carry: (y, near = 1) => { const gap = long / 4, off = ((((y - 1.12 - run) % gap) + gap * 1.5) % gap) - gap / 2; run += off * near; if (near === 1) held = 0.1; }, hit: () => { liftTurn.x = 5; sing("chain", { gain: 0.35 }); }, tap: () => { liftTurn.x = 7; sing("chain", { gain: 0.5 }); sing("ratchet", { gain: 0.3 }); } };

  yield;
  // ---------- the pieces ----------
  const under = (name) => { const q = L.mid(name); return { ...q, tilt: Math.atan(q.slope), v: V(q.x, q.y, Z), dyAt: (x) => (x - q.x) * q.slope }; };
  if (L.have.has("xylophone")) { const q = under("xylophone"); piece("xylophone", V(q.x, q.y - 0.85, Z - 0.55), 0.9, (g) => {
    const m = many(new Part().add(box(0.23, 1, 0.12, 0.05), like(C.tint, { r: 0.25 })).add(ball(0.05), BRASS, [0, 0.38, 0.07]), 6, g, BARS), k = BARS.map(() => new Spring(0, 3.4, 0.2));
    const bar = (i) => { const x = q.x + (i - 2.5) * 0.27 * q.dir, h = 0.56 - i * 0.032; return { x, h, y: q.y + q.dyAt(x) - RR - 0.19 - h / 2 }; };
    const draw = () => k.forEach((s, i) => { const b = bar(i); put(m, i, b.x, b.y + s.x * 0.08, Z - 0.58, s.x * 0.25, 1, b.h); });
    let busy = 1; draw();
    const hit = (i) => { k[i].kick(-6); busy = 2; sing("pling", { rate: TONES[i], gain: 0.55 }); };
    return { hit, bars: k.map((_, i) => ({ at: () => V(bar(i).x, bar(i).y, Z + 0.4), tap: () => hit(i) })), step: (dt) => { if (busy <= 0) return; busy -= dt; for (const s of k) s.step(dt); draw(); } };
  }); }
  yield;
  if (L.have.has("wheel")) { const q = under("wheel"); piece("wheel", V(q.x, q.y + 0.9, Z - 0.45), 0.6, (g, p) => {
    const w = new Part().add(ring(0.42, 0.33, 0.16, 0.04), WOOD, [0, 0, 0], [90, 0, 0]).add(can(0.12, 0.3, 0.04), BRASS, [0, 0, 0], [90, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = i * 45, c = Math.cos((a * PI) / 180), s = Math.sin((a * PI) / 180); w.add(box(0.34, 0.07, 0.07, 0.02), PALE, [c * 0.22, s * 0.22, 0], [0, 0, a]).add(box(0.2, 0.1, 0.42, 0.03), i % 2 ? ORANGE : TEAL, [c * 0.52, s * 0.52, 0], [0, 0, a]); }
    stick(p, V(q.x, q.y + 0.98, back), V(q.x, q.y + 0.98, Z - 0.72), 0.07, NAVY, 8); stick(p, V(q.x, q.y - 0.75, back), V(q.x, q.y + 0.95, back), 0.06, NAVY, 8);
    const m = own(w, q.x, q.y + 0.98, Z - 0.72, g), hand = rolls(); let v = 0.5, a = 0;
    return { turn: (by) => { v = 0; hand.turn(by); }, free: hand.free, angle: () => m.rotation.z, hit: () => { v = -9 * q.dir; sing("ratchet", { gain: 0.55 }); sing("clack", { gain: 0.4 }); }, tap: () => { v = -11; sing("ratchet", { gain: 0.55 }); }, step: (dt) => { if (!hand.g.held) { v += (0.5 - v) * Math.min(1, dt * 1.3); a += v * dt; } m.rotation.z = a + hand.g.step(dt); } };
  }); }
  if (L.have.has("bell")) { const q = under("bell"); piece("bell", V(q.x, q.y + 0.85, Z - 0.6), 0.55, (g, p) => {
    stick(p, V(q.x - 0.4, q.y + 1.16, back), V(q.x, q.y + 1.16, Z - 0.85), 0.06, NAVY, 8); stick(p, V(q.x - 0.4, q.y - 0.75, back), V(q.x - 0.4, q.y + 1.16, back), 0.06, NAVY, 8);
    const bell = own(new Part().add(lathe([[0, -0.08], [0.24, -0.36, 0.05], [0.28, -0.55, 0.03], [0.4, -0.64, 0.03], [0.3, -0.64], [0, -0.3]]), GOLD).add(ball(0.09), BRASS, [0, -0.66, 0]).add(ring(0.09, 0.05, 0.06, 0.015), NAVY, [0, -0.04, 0], [90, 0, 0]), q.x, q.y + 1.16, Z - 0.85, g), k = new Spring(0, 1.3, 0.09);
    const hit = () => { k.kick(5 * q.dir); sing("bell", { gain: 0.6 }); bits.spark(V(q.x, q.y + 0.6, Z + 0.4), 6); };
    return { hit, tap: hit, step: (dt) => { bell.rotation.z = k.step(dt); } };
  }); }
  yield;
  if (L.have.has("seesaw")) { const q = under("seesaw"); piece("seesaw", V(q.x, q.y - 0.6, Z), 0.8, (g, p) => {
    const b = new Part().add(box(HALF * 2, 0.11, 0.66, 0.04), WOOD);
    for (const z of [-0.31, 0.31]) b.add(box(HALF * 2 + 0.06, 0.14, 0.09, 0.04), coat, [0, 0.07, z]);
    for (const x of [-HALF, HALF]) b.add(ball(0.09), RED, [x, 0.04, 0.33]);
    p.add(plate([[-0.26, -0.27, 0.06], [0.26, -0.27, 0.06], [0.06, 0.02, 0.04], [-0.06, 0.02, 0.04]], 0.5, 0.05), RED, [q.x, q.y - RR - 0.13, Z]).add(can(0.09, 0.66, 0.03), BRASS, [q.x, q.y - RR - 0.13, Z], [90, 0, 0]);
    const m = own(b, q.x, q.y - RR - 0.05, Z, g), k = new Spring(0.14 * q.dir, 1.6, 0.35); let back2 = 0;
    const hit = () => { k.to = -0.14 * q.dir; back2 = 1.4; sing("creak", { gain: 0.5 }); };
    return { hit, tap: () => { k.kick(-2.5 * q.dir); sing("creak", { gain: 0.5 }); sing("clunk", { gain: 0.3 }); }, step: (dt) => { if (back2 > 0 && (back2 -= dt) <= 0) { k.to = 0.14 * q.dir; sing("clunk", { gain: 0.3 }); } m.rotation.z = q.tilt + k.step(dt); } };
  }); }
  if (L.have.has("tunnel")) { const q = under("tunnel"); piece("tunnel", V(q.x, q.y + 0.55, Z), 0.75, (g, p) => {
    p.add(box(HALF * 2, 1.2, 0.12, 0.05), C.navy, [q.x, q.y + 0.08, Z - 0.8], [0, 0, (q.tilt * 180) / PI]);
    for (let i = 0; i < 4; i++) { const x = q.x + (i - 1.5) * 0.46; p.add(ring(0.69, 0.6, 0.12, 0.03), i % 2 ? CREAM : ORANGE, [x, q.y + q.dyAt(x), Z], [0, 0, 90]).add(plate(star(0.11, 0.06, 0.015), 0.04, 0.01), YELLOW, [x, q.y + q.dyAt(x) - 0.3, Z - 0.72]); }
    const lamps = many(new Part().add(ball(0.11), like(C.tint, { r: 0.15, g: 0.55 })), 4, g), on = [0, 0, 0, 0]; let glow = 0.01;
    const draw = () => on.forEach((v, i) => { const x = q.x + ((i - 1.5) * 0.46) * q.dir; put(lamps, i, x, q.y + q.dyAt(x) + 0.66, Z, 0, 1 + Math.max(0, Math.min(1, v)) * 0.6); lamps.setColorAt(i, T.set(v > 0 && v < 1.2 ? BARS[(i * 2) % 6] : "#d9c58a")); lamps.instanceColor.needsUpdate = true; }); draw();
    const hit = () => { glow = 2; on.forEach((_, i) => (on[i] = 1.2 + i * 0.13)); sing("whoosh", { gain: 0.5 }); sing("sparkle", { gain: 0.35 }); };
    return { hit, tap: hit, step: (dt) => { if (glow <= 0) return; glow -= dt; for (let i = 0; i < 4; i++) on[i] = Math.max(0, on[i] - dt); draw(); } };
  }); }
  yield;
  if (L.have.has("trampoline")) { const q = under("trampoline"); const y = q.y - 0.2 - RR; piece("trampoline", V(q.x - 0.16 * q.dir, y - 0.1, Z), 0.65, (g, p) => {
    const x = q.x - 0.16 * q.dir;
    p.add(ring(0.64, 0.5, 0.13, 0.05), CREAM, [x, y - 0.06, Z]);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) stick(p, V(x + dx * 0.36, y - 0.08, Z + dz * 0.36), V(x + dx * 0.46, y - 0.22, Z + dz * 0.42), 0.05, ORANGE, 8);
    for (let i = 0; i < 10; i++) p.add(ball(0.04, 6), BRASS, [x + Math.cos((i / 10) * 6.283) * 0.57, y, Z + Math.sin((i / 10) * 6.283) * 0.57]);
    stick(p, V(x, y - 0.24, back), V(x, y - 0.22, Z), 0.06, NAVY, 8);
    const skin = own(new Part().add(can(0.52, 0.08, 0.035), TEAL).add(plate(star(0.22, 0.12, 0.03), 0.04, 0.012), YELLOW, [0, 0.05, 0], [-90, 0, 0]), x, y - 0.05, Z, g), k = new Spring(0, 3, 0.18);
    const hit = () => { k.kick(-5); sing("boing", { gain: 0.6, rate: 1.1 }); };
    return { hit, tap: hit, step: (dt) => { const v = k.step(dt); skin.position.y = y - 0.05 + v * 0.35; skin.scale.set(1 - v * 0.2, 1 + Math.abs(v), 1 - v * 0.2); } };
  }); }
  if (L.have.has("scoops")) { const t = L.turn(0), big = t.r + 0.52; piece("scoops", V(t.x, t.y, Z), big, (g, p) => {
    const w = new Part().add(ring(big + 0.08, big - 0.06, 0.12, 0.04), WOOD, [0, 0, 0], [90, 0, 0]).add(can(0.17, 0.34, 0.06), BRASS, [0, 0, 0], [90, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; w.add(box(big, 0.08, 0.07, 0.02), i % 2 ? PALE : WOOD, [(Math.cos(a) * big) / 2, (Math.sin(a) * big) / 2, 0], [0, 0, i * 45]).add(ball(0.11), [RED, YELLOW, TEAL, ORANGE][i % 4], [Math.cos(a) * big, Math.sin(a) * big, 0.08]); }
    stick(p, V(t.x, t.y, back), V(t.x, t.y, Z - 0.7), 0.09, NAVY, 10);
    const m = own(w, t.x, t.y, Z - 0.7, g), scoops = many(cup, 4, g), hand = rolls(); let a = 0, v = 0.45, riding = 0;
    const draw = () => { const at = a + hand.g.x; for (let i = 0; i < 4; i++) { const w2 = at + (i * PI) / 2; put(scoops, i, t.x + Math.cos(w2) * big, t.y + Math.sin(w2) * big - 0.1, Z - 0.92); } m.rotation.z = at; }; draw();
    return { turn: (by) => { v = 0; hand.turn(by); }, free: hand.free, angle: () => m.rotation.z, hit: () => { sing("ratchet", { gain: 0.5 }); }, tap: () => { v = -7; sing("ratchet", { gain: 0.6 }); sing("creak", { gain: 0.3 }); }, carry: (p) => { a = Math.atan2(p.y - t.y, p.x - t.x) - hand.g.x; riding = 0.1; },
      step: (dt) => { hand.g.step(dt); if ((riding -= dt) <= 0 && !hand.g.held) { v += (-0.45 * t.side - v) * Math.min(1, dt); a += v * dt; } draw(); } };
  }); }
  yield;
  if (L.have.has("flowers")) { const q = under("flowers"); piece("flowers", V(q.x, q.y - 0.75, Z - 0.55), 0.7, (g, p) => {
    const head = new Part(); for (let i = 0; i < 6; i++) head.add(ball(0.13), like(C.tint, { r: 0.35 }), [Math.cos(i * 1.047) * 0.17, Math.sin(i * 1.047) * 0.17, 0], [0, 0, i * 60], [1.25, 0.8, 0.35]); head.add(ball(0.09), YELLOW, [0, 0, 0.05]);
    const at = [-0.52, 0, 0.52].map((dx) => ({ x: q.x + dx, y: q.y + q.dyAt(q.x + dx) - RR - 0.42 - (dx ? 0 : 0.16) }));
    for (const f of at) stick(p, V(f.x, f.y, Z - 0.62), V(f.x, f.y + 0.34, Z - 0.3), 0.035, LEAF, 6);
    const m = many(head, 3, g, ["#ef4a36", "#2f8fe0", "#f4661b"]); let a = 0, v = 0.001, busy = 1;
    const draw = () => at.forEach((f, i) => put(m, i, f.x, f.y, Z - 0.58, a * (i % 2 ? -1 : 1) + i)); draw();
    const hit = () => { v = 14; busy = 3; sing("flutter", { gain: 0.6 }); sing("ting", { gain: 0.4, rate: 1.3 }); };
    return { hit, tap: hit, step: (dt) => { if (busy <= 0) return; busy -= dt; v *= Math.exp(-dt * 1.6); a += v * dt; draw(); } };
  }); }
  yield;
  // The basket, and over it the funnel once it is won.
  const B = L.basket, bowl = new Group(); bowl.position.copy(B); bowl.userData.name = "Tub"; group.add(bowl);
  clear(inside(lathe([[0.25, 0], [0.98, 0.12, 0.2], [1.14, 0.72, 0.03]])), bowl);
  const rim = new Part().add(ring(1.2, 1.08, 0.13, 0.05), CREAM, [0, 0.74, 0]).add(can(0.55, 0.16, 0.05), YELLOW, [0, -0.05, 0]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.39; rim.add(ball(0.06), BRASS, [Math.sin(a) * 1.2, 0.74, Math.cos(a) * 1.2]); stick(rim, V(Math.sin(a) * 0.55, 0, Math.cos(a) * 0.55), V(Math.sin(a) * 1.13, 0.72, Math.cos(a) * 1.13), 0.025, ORANGE, 5); }
  solid(rim.build(undefined, 0.5), bowl);
  if (L.wide) frame.add(can(0.14, B.y - 0.1, 0.03), NAVY, [B.x, B.y / 2 - 0.05, B.z]).add(can(0.55, 0.18, 0.07), NAVY, [B.x, 0.09, B.z]); else stick(frame, V(B.x, B.y - 0.1, B.z), V(B.x, B.y - 0.4, back), 0.11, NAVY, 8);
  const shake = new Spring(0, 2.6, 0.2); steps.push((dt) => { bowl.rotation.z = shake.step(dt) * 0.12; });
  parts.basket = { at: V(B.x, B.y + 0.35, B.z + 0.6), r: 0.9, hit: () => { shake.kick(2); sing("clink", { gain: 0.5 }); }, tap: () => { shake.kick(5); sing("rattle", { gain: 0.6 }); }, shake };
  piece("spiral", V(B.x, B.y + 1.75, B.z + 0.5), 0.8, (g, p) => {
    const cone = new Group(); cone.position.set(B.x, B.y + 0.95, B.z); g.add(cone); clear(inside(lathe([[0.54, 0], [0.68, 0.18, 0.2], [0.9, 0.48, 0.2], [1.02, 0.8]])), cone);
    solid(new Part().add(ring(1.08, 0.99, 0.1, 0.04), CREAM, [0, 0.82, 0]).add(ring(0.64, 0.53, 0.14, 0.04), ORANGE, [0, 0, 0]).build(undefined, 0), cone);
    for (const s of [-1, 1]) stick(p, V(B.x + s * 1, B.y + 1.77, B.z), V(B.x + s * 0.75, L.wide ? 0.1 : B.y - 0.35, back), 0.05, NAVY, 6);
    const k = new Spring(0, 2, 0.15), hit = () => { k.kick(2.4); sing("whirr", { gain: 0.45 }); sing("roll", { gain: 0.35, rate: 1.4 }); };
    return { hit, tap: hit, step: (dt) => { cone.rotation.z = k.step(dt) * 0.1; } };
  });
  yield;
  solid(frame.build(undefined, 0.5));
  yield;
  return {
    group, parts, L,
    step(dt) { for (const f of steps) f(dt); },
    /** The buckets of the lift and of the scoop wheel stay under the ball they carry; a lift bucket comes up to meet it. */
    carry(p) { if (p.x - lx > -0.05 && p.x - lx < 1.8 && p.y > 1.2 && p.y < L.top + 0.5 && p.z < 0.3) parts.lift.carry(p.y, p.x - lx < 0.6 ? 1 : 0.3); const t = L.turn(0); if (Math.abs(p.y - t.y) < t.r + 0.02 && (p.x - t.x) * t.side > 0.02) parts.scoops?.carry(p); },
    fire(mark) { if (mark.what === "elbow") return sing("clack", { gain: 0.35 }); if (mark.what === "lift") return parts.lift.hit(); parts[mark.what]?.hit(mark.k); },
    /** Everything here that answers a finger. */
    toys: () => [...Object.values(parts).flatMap((x) => (x.bars ? x.bars.map((b) => ({ ...b, r: 0.24, bar: true })) : [{ at: () => x.at, r: x.r, tap: x.tap, turn: x.turn, free: x.free, angle: x.angle }])),
      // The two wheels of the lift: turned, they drive its buckets.
      ...gearAt.map((at) => ({ at: () => at, r: 0.45, say: "Wheel", tap: parts.lift.tap, turn: hand.turn, free: hand.free, angle: () => hand.g.x }))],
    close() { group.removeFromParent(); group.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); },
  };
}
