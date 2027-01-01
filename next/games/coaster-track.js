/* The roller coaster's rail and the train on it. The rail is a closed line of points with an up direction at every point (it banks and loops);
   everything that rides asks frame(s) for the place s units along it. How fast the train goes comes from how high it is: v² = 2·g·h, less a little rubbing.
   What his stars brought decides the line: 1 loop, 2 splash, 3 tunnel, 4 corkscrew, 5 second loop, 6 jump, then new colours. */
import { BufferAttribute, BufferGeometry, Vector3, Matrix4 } from "../engine/three.js";
import { clamp, mix, ease } from "../engine/move.js";
import { Part, ball, box, brick, can, lathe, plate, rect, ring, sheet, star, tube } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";
import { knob } from "../engine/nature.js";
import { bake, prebake } from "../engine/forge.js";

export const PIECES = ["loop", "splash", "tunnel", "corkscrew", "loop2", "jump"];
const COATS = [C.gold.c, C.red.c, C.teal.c, C.orange.c, C.green.c, C.blue.c];
export const coat = (n) => COATS[Math.max(0, n - PIECES.length) % COATS.length];

const Y = new Vector3(0, 1, 0), PI = Math.PI, RAD = Math.PI / 180, soft = ease.inOut, hill = (u) => Math.sin(PI * u) ** 2;
// Level at both ends, so they join smoothly.
const line = (a, b, h = 0, round = 1) => (u) => [mix(a[0], b[0], u), mix(a[1], b[1], soft(u)) + h * hill(u) ** round, mix(a[2], b[2], soft(u))];
const fall = (a, b) => (u) => [mix(a[0], b[0], u), mix(a[1], b[1], u * u * u * (10 - 15 * u + 6 * u * u)), mix(a[2], b[2], u)]; // Curving only little by little at both ends.
const turn = (x, z, r, a, b, y0, y1, h = 0) => (u) => { const t = mix(a, b, u); return [x + r * Math.cos(t), mix(y0, y1, soft(u)) + h * hill(u), z + r * Math.sin(t)]; };
// The chain hill: the same slope almost all the way.
const climb = (a, b, k = 0.16) => (u) => { const y = (u < k ? (u * u) / (2 * k) : u > 1 - k ? 1 - k - (1 - u) ** 2 / (2 * k) : u - k / 2) / (1 - k); return [mix(a[0], b[0], u), mix(a[1], b[1], y), a[2]]; };
/* A drop-shaped loop, tight at the top: X, Y for height 1. */
const DROP = (() => {
  const N = 600, k = (u) => 0.45 + 0.55 * Math.sin(PI * u) ** 2, X = [0], Y = [0];
  let sum = 0, a = 0, high = 0;
  for (let i = 0; i < N; i++) sum += k((i + 0.5) / N);
  for (let i = 0; i < N; i++) { const d = (2 * PI * k((i + 0.5) / N)) / sum; X.push(X[i] + Math.cos(a + d / 2)); Y.push(Y[i] + Math.sin(a + d / 2)); a += d; high = Math.max(high, Y[i + 1]); }
  return { N, X: X.map((x) => x / high), Y: Y.map((y) => y / high) };
})();
export const LOOP = [9, 8.8]; // How high the two loops are.
/** A loop from a, going way (1: to +x), ending beside where it began. */
const loop = (a, way, high, z) => {
  const at = (L, u) => { const x = u * DROP.N, i = Math.min(DROP.N - 1, Math.floor(x)); return mix(L[i], L[i + 1], x - i) * high; }, end = [a[0] + way * DROP.X[DROP.N] * high, a[1], z];
  return { end, f: (u) => [a[0] + way * at(DROP.X, u), a[1] + at(DROP.Y, u), mix(a[2], z, soft(u))] };
};
const TWIST = 0.42; // How wide the corkscrew winds: so tight that the cars turn over almost in their places.
const screw = (a, b, r) => (u) => { const t = u * u * u * (10 - 15 * u + 6 * u * u) * PI * 2; return [mix(a[0], b[0], u), a[1] + r * (1 - Math.cos(t)), a[2] + r * Math.sin(t)]; };

export const GAP = 2.75, NOSE = 2.2; // From car to car; from the first passenger car to Pip's.
export const CARS = [NOSE, 0, -GAP, -2 * GAP];
const STEP = 0.25;
export const G = 9;

/** The rail with n pieces. frame(s) → { p, t, u, z }: place, ahead, up and to the side. */
export function layout(n = 0) {
  const has = (name) => n > PIECES.indexOf(name);
  const one = loop([2, 1, -7.5], 1, LOOP[0], -9.1), two = loop([-2.6, 1.1, -3.9], -1, LOOP[1], -5.5);
  one.end[1] = 1; two.end[1] = 1.1;
  const SEGS = [
    ["station", line([-12.5, 1, 0], [8, 1, 0])],
    ["rise", turn(8, -6, 6, PI / 2, -PI / 2, 1, 3)],
    ["lift", climb([8, 3, -12], [-8, 13, -12])],
    ["top", turn(-8, -9.75, 2.25, -PI / 2, -1.5 * PI, 13, 12.8)],
    ["drop", fall([-8, 12.8, -7.5], [2, 1, -7.5])],
    has("loop") ? ["loop", one.f, "in"] : ["loop", line([2, 1, -7.5], one.end)],
    ["out", line(one.end, [8.7, 1, -9.1])],
    ["bank", turn(8.7, -6.5, 2.6, -PI / 2, PI / 2, 1, 1.2, 1.2)],
    ["tunnel", line([8.7, 1.2, -3.9], [5.6, 1.1, -3.9])],
    ["hop", line([5.6, 1.1, -3.9], [3, 1.1, -3.9], 0.4)],
    has("corkscrew") ? ["corkscrew", screw([3, 1.1, -3.9], [-2.6, 1.1, -3.9], TWIST), "axis"] : ["corkscrew", line([3, 1.1, -3.9], [-2.6, 1.1, -3.9])],
    has("loop2") ? ["loop2", two.f, "in"] : ["loop2", line([-2.6, 1.1, -3.9], two.end)],
    ["jump", line(two.end, [-12.5, 1, -5.5], has("jump") ? 0.7 : 0.35, 2)],
    ["splash", turn(-12.5, -2.75, 2.75, -PI / 2, -1.5 * PI, 1, 1, has("splash") ? -0.5 : 0)],
  ];
  // Fine points first, then points a step apart.
  const fine = [], far = [0];
  for (const [, f] of SEGS) for (let i = 0; i < 160; i++) fine.push(new Vector3(...f(i / 160)));
  for (let i = 1; i <= fine.length; i++) far.push(far[i - 1] + fine[i % fine.length].distanceTo(fine[i - 1]));
  const long = far[fine.length], count = Math.round(long / STEP), step = long / count, P = [], seg = [];
  for (let i = 0, j = 0; i < count; i++) { const s = i * step; while (far[j + 1] < s) j++; P.push(fine[j].clone().lerp(fine[(j + 1) % fine.length], (s - far[j]) / (far[j + 1] - far[j] || 1))); seg.push(Math.min(SEGS.length - 1, Math.floor(j / 160))); }
  const wrap = (i) => ((i % count) + count) % count, T = P.map((_, i) => P[wrap(i + 1)].clone().sub(P[wrap(i - 1)]).normalize()), ranges = {};
  SEGS.forEach(([name], i) => (ranges[name] = [seg.indexOf(i) * step, (seg.lastIndexOf(i) + 1) * step]));
  const U = P.map((p, i) => {
    const how = SEGS[seg[i]][2], t = T[i];
    if (how === "in") { const c = SEGS[seg[i]][1], way = Math.sign(c(1)[0] - c(0)[0]); return new Vector3(-t.y * way, t.x * way, 0).normalize(); } // In a loop, up is toward its middle.
    if (how === "axis") { const c = SEGS[seg[i]][1](0); return new Vector3(0, c[1] + TWIST - p.y, c[2] - p.z).normalize(); }
    // Elsewhere it leans into curves.
    const v2 = i * step < ranges.drop[0] ? 4 : clamp(2 * G * (11 - p.y), 9, 150), k = T[wrap(i + 1)].clone().sub(T[wrap(i - 1)]).multiplyScalar(v2 / (2 * step * G)).setY(0);
    return k.clampLength(0, 0.9).add(Y).normalize();
  });
  const smooth = U.map((_, i) => { const s = new Vector3(); for (let k = -4; k <= 4; k++) s.addScaledVector(U[wrap(i + k)], 5 - Math.abs(k)); return s.addScaledVector(T[i], -s.dot(T[i]) / T[i].lengthSq()).normalize(); });
  const out = () => ({ p: new Vector3(), t: new Vector3(), u: new Vector3(), z: new Vector3() });
  const frame = (s, o = out()) => {
    const x = (((s % long) + long) % long) / step, i = Math.floor(x) % count, j = wrap(i + 1), f = x - Math.floor(x);
    o.p.lerpVectors(P[i], P[j], f); o.t.lerpVectors(T[i], T[j], f).normalize(); o.u.lerpVectors(smooth[i], smooth[j], f);
    o.u.addScaledVector(o.t, -o.u.dot(o.t)).normalize(); o.z.crossVectors(o.t, o.u);
    return o;
  };
  const home = 12.5; // Where the first passenger car stands in the station: at x = 0.
  return { n, has, long, frame, ranges, home, points: P, top: ranges.lift[1] };
}

/** The ride from where the train stands to the station again. at: where the first passenger car is. step(dt) → true while it goes on. */
export function ride(track, at, pace = 0) {
  const end = track.home + track.long, o = track.frame(0), high = (s) => CARS.reduce((sum, c) => sum + track.frame(s + c, o).p.y, 0) / CARS.length;
  const it = { s: at, v: 0, chain: true, end, energy: 0, pace: pace || 1, still: 0.5 };
  it.step = (step) => {
    const mid = it.s - 1.6, y = high(it.s), dt = step * (!it.chain ? it.pace : it.quick ? 1.25 : 1);
    if (it.chain && mid < track.top) {
      const hold = mid > track.top - 0.8 && it.still > 0; // Slow and clicking up, and a moment of stillness on the top.
      if (hold) it.still -= dt;
      it.v += ((hold ? 0.1 : mid > track.top - 2.4 ? 2.5 : mid > track.ranges.lift[0] - 1 ? 9 : 14) - it.v) * Math.min(1, dt * (hold ? 12 : 4));
    } else { if (it.chain) { it.chain = false; it.energy = it.v ** 2 / 2 + G * y; } it.energy -= 0.014 * G * it.v * dt; it.v += (Math.sqrt(Math.max(16, 2 * (it.energy - G * y))) - it.v) * Math.min(1, dt * 8); }
    const [wet, dry] = track.ranges.splash; if (track.has("splash") && mid > wet - 2 && mid < dry) it.v = Math.min(it.v, 8); // The water holds the wheels.
    const left = end - it.s;
    if (left < 14) it.v = Math.min(it.v, Math.sqrt(2 * 7 * Math.max(0, left)) + 0.6); // The brakes.
    it.s = Math.min(end, it.s + it.v * dt);
    return it.s < end;
  };
  // Short enough for him, however long the rail.
  if (!pace) { const try_ = ride(track, at, 1); let t = 0, up = 0; while (try_.step(1 / 40) && t < 60) { t += 1 / 40; if (try_.chain) up = t; } it.seconds = clamp(t, 9.5, 12.8); it.pace = (t - up) / Math.max(4, it.seconds - up); }
  return it;
}

// ---------- the rail as shapes ----------
const M = new Matrix4(), A = new Vector3(), LAMPS = [C.warm, C.amber, like(C.warm, { c: C.mint.c }), like(C.warm, { c: C.pink.c })];
const put = (part, shape, paint, m) => part.pieces.push({ shape, paint, m: m.clone(), quiet: true, of: part.group });
// A round rod from one point to another, with no ends to be seen.
const rod = (part, a, b, r, paint, sides = 5, r1 = r) => part.add(tube([a.toArray ? a.toArray() : a, b.toArray ? b.toArray() : b], r, r1, { sides, smooth: 1, caps: false }), paint);
// A tube that follows the rail, so far to the side and so far up.
function along(frames, side, up, r, round) {
  const pos = [], nor = [], idx = [], n = new Vector3(), c = new Vector3();
  for (const f of frames) { c.copy(f.p).addScaledVector(f.z, side).addScaledVector(f.u, up); for (let j = 0; j < round; j++) { const a = (j / round) * PI * 2; n.copy(f.z).multiplyScalar(Math.cos(a)).addScaledVector(f.u, Math.sin(a)); pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); nor.push(n.x, n.y, n.z); } }
  for (let i = 0; i + 1 < frames.length; i++) for (let j = 0; j < round; j++) { const a = i * round + j, b = a + round, d = i * round + ((j + 1) % round), e = d + round; idx.push(a, b, d, b, e, d); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx); g.solid = null;
  return g;
}
const WOODEN = ["rise", "lift", "top", "drop"]; // These stand on a wooden trestle, the rest on slender steel legs.
const woody = (track, s) => WOODEN.some((n) => s >= track.ranges[n][0] && s < track.ranges[n][1]);
const clear = (track, f, head) => !track.points.some((q) => q.y < f.p.y - 0.9 && Math.hypot(q.x - head.x, q.z - head.z) < 0.8); // Never through the rail below.

// One frame of the trestle: two leaning posts on stone feet, beams across and a brace in every storey.
function bent(part, head, t) {
  const side = A.set(-t.z, 0, t.x).normalize().clone(), high = head.y, spread = 0.5 + high * 0.085;
  const post = (s, y) => new Vector3(head.x, y, head.z).addScaledVector(side, s * mix(spread, 0.46, y / high));
  for (const s of [-1, 1]) { rod(part, post(s, 0), post(s, high), 0.11, C.wood, 6, 0.09); part.add(lathe([[0.26, 0], [0.22, 0.14, 0.04], [0, 0.16]], 9), C.stone, post(s, 0).toArray()); }
  rod(part, post(-1, high), post(1, high), 0.1, C.darkwood);
  const storeys = Math.max(1, Math.round(high / 2.7));
  for (let i = 0; i < storeys; i++) {
    const y0 = (i / storeys) * high, y1 = ((i + 1) / storeys) * high, s = i % 2 ? 1 : -1;
    if (i) rod(part, post(-1, y0), post(1, y0), 0.06, C.post, 5);
    if (high > 1.6) rod(part, post(s, y0 + 0.14), post(-s, y1 - 0.14), 0.05, C.post, 5);
  }
  return [post(-1, 0), post(1, 0), post, high];
}

/** The stretches a..b of the rail: two round rails on a spine, ties with bolts, and legs with their feet on the ground. */
export function rail(track, part, a, b) {
  if (b <= a) return part;
  const paint = { c: coat(track.n), r: 0.22 };
  const [j0, j1] = track.ranges.jump, gap = track.has("jump") ? [mix(j0, j1, 0.36), mix(j0, j1, 0.64)] : [-1, -1];
  // More points where it turns.
  const cut = (lo, hi) => { const out = [track.frame(lo)], f = track.frame(lo); for (let s = lo + 0.3; s < hi - 0.15; s += 0.3) { track.frame(s, f); const l = out[out.length - 1]; if (f.t.angleTo(l.t) > 0.14 || f.u.angleTo(l.u) > 0.17 || f.p.distanceTo(l.p) > 2.4) out.push(track.frame(s)); } out.push(track.frame(hi)); return out; };
  const runs = gap[0] >= a && gap[1] <= b ? [cut(a, gap[0]), cut(gap[1], b)] : [cut(a, b)], ends = [runs[0][0], ...(runs.length > 1 ? [track.frame(gap[0]), track.frame(gap[1])] : [])];
  for (const run of runs) {
    for (const s of [-0.43, 0.43]) part.add(along(run, s, -0.07, 0.095, 7), paint);
    part.add(along(run, 0, -0.34, 0.12, 5), C.navy);
  }
  const knob = ball(0.115, 8);
  for (const f of ends) for (const s of [-0.43, 0.43]) part.add(knob, paint, f.p.clone().addScaledVector(f.z, s).addScaledVector(f.u, -0.07).toArray());
  const tie = tube([[0, 0, -0.53], [0, 0, 0.53]], 0.078, 0.078, { sides: 5, smooth: 1 }), neck = brick(0.11, 0.24, 0.13), bolt = brick(0.07, 0.04, 0.07);
  let k = 0;
  for (let s = Math.ceil(a / 1.3) * 1.3; s < b; s += 1.3) {
    if (s > gap[0] && s < gap[1]) continue;
    const f = track.frame(s); M.makeBasis(f.t, f.u, f.z);
    put(part, tie, C.navy, M.setPosition(A.copy(f.p).addScaledVector(f.u, -0.17)));
    if (k & 1) for (const side of [-0.25, 0.25]) put(part, bolt, C.brass, M.setPosition(A.copy(f.p).addScaledVector(f.u, -0.11).addScaledVector(f.z, side)));
    if (++k & 1) put(part, neck, C.navy, M.setPosition(A.copy(f.p).addScaledVector(f.u, -0.27)));
  }
  const out = (s) => s > gap[0] - 0.3 && s < gap[1] + 0.3;
  // The wooden trestle, with a long beam from each frame to the next.
  let last = null, was = -9;
  for (let s = Math.ceil((a - 1) / 2.5) * 2.5 + 1; s < b; s += 2.5) {
    if (s < 0 || !woody(track, s) || out(s)) continue;
    const f = track.frame(s), head = f.p.clone().addScaledVector(f.u, -0.5);
    if (f.u.y < 0.6 || head.y < 0.5 || !clear(track, f, head)) continue;
    const now = bent(part, head, f.t);
    if (last && s - was < 3) for (let y = 2.7; y < Math.min(last[3], now[3]) - 0.6; y += 2.7) for (const side of [-1, 1]) rod(part, last[2](side, y), now[2](side, y), 0.055, C.post, 5);
    last = now; was = s;
  }
  // Slender legs elsewhere: a foot with bolts, a collar, and a fork that holds the spine.
  const foot = lathe([[0.34, 0], [0.3, 0.12, 0.04], [0.16, 0.17, 0.03], [0, 0.18]], 12), bar = box(0.2, 0.14, 1.08, 0.065, 1);
  for (let s = Math.ceil((a - 1) / 3.9) * 3.9 + 1; s < b; s += 3.9) {
    if (s < 0 || woody(track, s) || out(s)) continue;
    const f = track.frame(s), head = f.p.clone().addScaledVector(f.u, -0.52);
    if (f.u.y < 0.6 || head.y < 0.5 || !clear(track, f, head)) continue;
    const ground = head.clone().setY(0);
    rod(part, ground, head, head.y > 4 ? 0.17 : 0.13, C.cream, 10, 0.1);
    part.add(foot, C.navy, ground.toArray());
    if (head.y > 1.4) part.add(ring(0.19, 0.1, 0.12, 0.04, 10), C.teal, [head.x, head.y * 0.55, head.z]);
    M.makeBasis(f.t, f.u, f.z); put(part, bar, C.navy, M.setPosition(head));
    for (const side of [-0.43, 0.43]) rod(part, head.clone().addScaledVector(f.z, side * 0.7), head.clone().addScaledVector(f.z, side).addScaledVector(f.u, 0.42), 0.065, C.navy, 6);
  }
  return part;
}
// What belongs to a piece besides its rail: the legs behind a loop, the pool, the arches of the tunnel.
function trimmings(track, part, name) {
  const [a, b] = track.ranges[name], mid = track.frame((a + b) / 2);
  if (name === "loop" || name === "loop2") part.thing({ name: "Track" }, () => {
    const top = mid.p.clone(); top.y += 0.42; top.z -= 0.3;
    for (const d of [-1, 1]) {
      const foot = new Vector3(top.x + d * (top.y * 0.42 + 0.8), 0, top.z - 1.1);
      rod(part, foot, top, 0.18, C.cream, 10, 0.11);
      part.add(lathe([[0.44, 0], [0.4, 0.16, 0.05], [0.22, 0.24, 0.04], [0, 0.26]], 14), C.navy, foot.toArray());
      for (let i = 1; i < 8; i++) part.add(ball(0.11, 7), LAMPS[i % 4], foot.clone().lerp(top, i / 8).add(A.set(0, 0, 0.18)).toArray());
    }
    part.add(ball(0.3, 14), C.stop, top.toArray()).add(plate(star(0.42, 0.23, 0.07), 0.14, 0.05), C.yellow, [top.x, top.y + 0.78, top.z]).add(can(0.045, 0.6, 0, 8), C.steel, [top.x, top.y + 0.35, top.z]);
  });
  if (name === "splash") part.thing({ name: "Water" }, () => {
    const x = mid.p.x + 0.1, z = mid.p.z, stone_ = ball(0.24, 8);
    part.add(lathe([[0, 0], [1.9, 0], [2.02, 0.3, 0.1], [1.74, 0.34, 0.08], [1.64, 0.14], [0, 0.12]], 32), C.teal, [x, 0, z]);
    part.add(sheet(32, 3, (u, v) => { const t = u * PI * 2, r = 1.68 * (1 - v * 0.999); return [x + Math.sin(t) * r, 0.25, z + Math.cos(t) * r]; }), { ...C.water, sway: (px, _, pz) => clamp((Math.hypot(px - x, pz - z) - 0.7) / 0.95) });
    for (let i = 0; i < 18; i++) { const t = (i / 18) * PI * 2; part.add(stone_, [C.stone, C.cream, C.slate][i % 3], [x + Math.cos(t) * 1.89, 0.33, z + Math.sin(t) * 1.89], [0, -t / RAD, 0], [0.9, 0.72 + (i % 2) * 0.12, 1.15]); }
    for (const [dx, dz, r] of [[-0.7, 0.5, 0.14], [0.6, -0.8, 0.18], [0.2, 0.9, 0.12]]) part.add(ring(r + 0.09, r, 0.04, 0.015, 12), C.foam, [x + dx, 0.27, z + dz]);
    const dx = x - 1.05, dz = z + 0.35;
    part.add(ball(0.3, 14), C.yellow, [dx, 0.4, dz], [0, 0, 0], [1.25, 0.75, 0.95]).add(ball(0.19, 12), C.yellow, [dx + 0.22, 0.72, dz]).add(ball(0.07, 8), C.orange, [dx + 0.41, 0.7, dz], [0, 0, 0], [1.5, 0.65, 1]);
    for (const s of [-1, 1]) part.add(ball(0.035), C.navy, [dx + 0.36, 0.78, dz + s * 0.09]);
  });
  if (name === "tunnel") part.thing({ name: "Tunnel" }, () => {
    const bulb = ball(0.12), rock = knob(2, { lumps: 9, swell: 0.22, seed: 3 });
    for (let i = 0; i < 4; i++) {
      const f = track.frame(mix(a, b, 0.08 + i * 0.28)), at = [f.p.x, f.p.y + 0.3, f.p.z];
      const arch = [...Array(9)].map((_, k) => { const t = -0.3 + (k / 8) * (PI + 0.6); return [at[0], at[1] + Math.sin(t) * 2.3, at[2] + Math.cos(t) * 1.45]; });
      part.add(tube(arch, 0.14, 0.14, { sides: 7, smooth: 2 }), [C.orange, C.teal, C.red, C.blue][i]);
      for (const k of [0, 8]) { rod(part, arch[k], [arch[k][0], 0, arch[k][2]], 0.14, C.navy, 7); part.add(rock, i % 2 ? C.stone : C.slate, [arch[k][0], 0.14, arch[k][2]], [0, i * 70 + k * 20, 0], [0.36, 0.28, 0.34]); }
      for (let k = 1; k < 8; k++) part.add(bulb, LAMPS[(i + k) % 4], [at[0] + 0.19, mix(arch[k][1], at[1], 0.03), mix(arch[k][2], at[2], 0.03)]);
    }
    for (const s of [-1, 1]) { const f = track.frame((a + b) / 2); rod(part, [track.frame(a + 0.3).p.x, f.p.y + 2.55, f.p.z + s * 0.45], [track.frame(b - 0.3).p.x, f.p.y + 2.55, f.p.z + s * 0.45], 0.06, C.cream, 8); }
  });
}
/** A piece that stands by itself, for the crane to lower: its stretch of rail and what belongs to it. */
export function piece(track, name) {
  const [a, b] = track.ranges[name], p = new Part("Track");
  if (name !== "splash" && name !== "tunnel") p.thing({ name: "Track" }, () => rail(track, p, a, b));
  trimmings(track, p, name);
  if (name === "jump") p.thing({ name: "Track" }, () => { const ends = [0.36, 0.64].map((u) => track.frame(mix(a, b, u)).p), hook = ends[0].clone().add(ends[1]).multiplyScalar(0.5); hook.y += 1.2; for (const e of ends) rod(p, e, hook, 0.045, C.steel); }); // The two ramps hang together.
  return p;
}
/** Everything else: the whole rail and all the pieces he has, but one. */
export function whole(track, but) {
  const p = new Part("Track"), own = PIECES.filter((x) => x !== but && track.has(x)), away = but && but !== "splash" && but !== "tunnel" ? track.ranges[but] : null;
  p.thing({ name: "Track" }, () => { if (away) { rail(track, p, 0, away[0]); rail(track, p, away[1], track.long); } else rail(track, p, 0, track.long); });
  for (const x of own) trimmings(track, p, x);
  return p;
}
/** The same as finished shapes, to be made beside the page (forge.js: bake). */
export const railShapes = (n, but) => ({ rails: whole(layout(n), but).build([0, 0, 0], 0) });
export const baked = (n) => bake(import.meta.url, "railShapes", n);
export const bakedBut = (n, but) => bake(import.meta.url, "railShapes", n, but);
export const aheadRails = (n) => prebake(import.meta.url, "railShapes", n);

// ---------- the train ----------
/* In a car: x ahead, y up from the rail, z to the near side. Two seats side by side along x, seen from the side. */
export const SEAT = { x: 0.56, y: 0.56 };
export const PIVOT = [0, 0.5, -0.7], BAR = { open: -1.15, half: 0.68, down: 1.28 };
const PAD = like(C.cream, { r: 0.6 });
// A tub seen from above with round ends, so that two of them never touch in a curve.
const plan = (l, w, r) => [[-l / 2, -w / 2, r], [l / 2, -w / 2, r], [l / 2, w / 2, r], [-l / 2, w / 2, r]];
const tub = (p, l, at = 0) => {
  p.add(box(l - 0.6, 0.2, 0.8, 0.09), C.navy, [at, 0.24, 0]).add(plate(plan(l, 1.34, 0.62), 0.24, 0.09), C.teal, [at, 0.4, 0], [-90, 0, 0]).add(plate(plan(l + 0.035, 1.375, 0.63), 0.06, 0.025), C.orange, [at, 0.37, 0], [-90, 0, 0]);
  for (let x = -l / 2 + 0.62; x < l / 2 - 0.55; x += 0.3) p.add(ball(0.036, 7), C.warm, [at + x, 0.46, 0.685]);
  return p;
};
export const car = () => {
  const p = tub(new Part("Car"), 2.16);
  // The wall behind comes round at both ends; a shining rail on top of it.
  p.add(tube([[-0.97, 0.56, -0.16], [-0.86, 0.6, -0.53], [-0.55, 0.61, -0.63], [0.55, 0.61, -0.63], [0.86, 0.6, -0.53], [0.97, 0.56, -0.16]], 0.12, 0.12, { sides: 12, smooth: 4 }), C.teal);
  p.add(tube([[-0.9, 0.72, -0.5], [-0.55, 0.75, -0.62], [0.55, 0.75, -0.62], [0.9, 0.72, -0.5]], 0.03, 0.03, { sides: 7, smooth: 4 }), C.brass);
  for (const s of [-1, 1]) {
    p.add(plate(rect(0.96, 0.56, 0.27), 0.15, 0.07), PAD, [s * SEAT.x, 0.82, -0.55]).add(box(0.92, 0.13, 0.86, 0.062), PAD, [s * SEAT.x, 0.5, 0.02]).add(tube([[s * SEAT.x - 0.3, 0.95, -0.46], [s * SEAT.x + 0.3, 0.95, -0.46]], 0.025, 0.025, { sides: 6, smooth: 1 }), C.orange);
    p.add(tube([[s * 0.99, 0.5, -0.45], [s * 1.02, 0.66, -0.1], [s * 0.99, 0.66, 0.26], [s * 0.9, 0.52, 0.42]], 0.08, 0.065, { sides: 10, smooth: 4 }), C.orange);
    p.add(can(0.09, 0.12, 0.03, 12), C.steel, [s * 1.04, PIVOT[1], PIVOT[2] + 0.1], [0, 0, 90]);
  }
  return p.add(tube([[0, 0.57, -0.45], [0, 0.63, 0.38]], 0.05, 0.05, { sides: 8, smooth: 1 }), C.navy).add(can(0.07, 0.4, 0.02, 10), C.steel, [-1.24, 0.28, 0], [0, 0, 90]).add(ball(0.095, 10), C.navy, [-1.43, 0.28, 0]);
};
/** The front car: a friendly face, so that it is seen at once which way it goes. */
export const nose = () => {
  const p = tub(new Part("Car"), 1.5, 0.12), white = like(C.white, { r: 0.25 });
  p.add(ball(0.52, 20), C.teal, [0.78, 0.6, 0], [0, 0, 0], [1.1, 0.92, 1.24]);
  for (const s of [-1, 1]) {
    p.add(ball(0.17, 16), white, [1.04, 0.96, s * 0.3]).add(ball(0.09, 12), C.navy, [1.17, 0.98, s * 0.34]).add(ball(0.03, 8), white, [1.24, 1.02, s * 0.37]).add(ball(0.09, 10), C.pink, [1.22, 0.63, s * 0.42], [0, 0, 0], [0.55, 0.75, 1]);
    p.add(tube([[0.82, 1.12, s * 0.42], [1.02, 1.19, s * 0.34], [1.18, 1.12, s * 0.23]], 0.028, 0.028, { sides: 7, smooth: 4 }), C.navy);
  }
  p.add(tube([[1.25, 0.6, -0.27], [1.335, 0.49, -0.13], [1.36, 0.46, 0], [1.335, 0.49, 0.13], [1.25, 0.6, 0.27]], 0.036, 0.036, { sides: 8, smooth: 4 }), C.navy).add(ball(0.11, 14), C.orange, [1.36, 0.74, 0], [0, 0, 0], [0.9, 0.85, 1.05]);
  p.add(tube([[-0.45, 0.56, 0.45], [-0.55, 0.86, 0.2], [-0.57, 0.92, 0], [-0.55, 0.86, -0.2], [-0.45, 0.56, -0.45]], 0.09, 0.09, { sides: 10, smooth: 4 }), C.teal);
  p.add(plate(star(0.2, 0.11, 0.032), 0.06, 0.02), C.yellow, [0.3, 0.62, 0.7]).add(box(0.9, 0.12, 0.86, 0.058), PAD, [-0.1, 0.5, 0.02]);
  for (const z of [-0.52, 0.52]) p.add(tube([[0.5, 0.5, z], [0.66, 1.3, z * 0.92]], 0.03, 0.03, { sides: 7, smooth: 1 }), C.steel);
  return p.add(tube([[0.66, 1.3, -0.48], [0.66, 1.3, 0.48]], 0.05, 0.05, { sides: 9, smooth: 1 }), C.yellow).add(can(0.07, 0.36, 0.02, 10), C.steel, [-0.8, 0.28, 0], [0, 0, 90]);
};
/** The safety bar, around its pivot: two arms and a padded roll. */
export const bar = () => {
  const p = new Part("Car"), R = 1.26;
  for (const s of [-1, 1]) p.add(tube([[s * 1.05, 0, 0], [s * 1.05, R * 0.85, 0], [s * 0.94, R, 0]], 0.048, 0.048, { sides: 8, smooth: 3 }), C.steel).add(ball(0.085, 8), C.orange, [s * 1.05, 0, 0]);
  p.add(can(0.055, 1.92, 0.02, 10), C.steel, [0, R, 0], [0, 0, 90]);
  for (const x of [-SEAT.x, SEAT.x]) p.add(can(0.115, 0.72, 0.06, 12), C.orange, [x, R, 0], [0, 0, 90]);
  return p;
};
export const wheel = () => new Part("Wheel").add(lathe([[0, -0.07], [0.13, -0.07, 0.035], [0.16, -0.03, 0.02], [0.16, 0.03, 0.02], [0.13, 0.07, 0.035], [0, 0.07]], 10), C.rubber, [0, 0, 0], [90, 0, 0])
  .add(can(0.075, 0.17, 0.02, 10), C.yellow, [0, 0, 0], [90, 0, 0]).add(brick(0.035, 0.24, 0.02), C.steel, [0, 0, 0.072]).add(brick(0.24, 0.035, 0.02), C.steel, [0, 0, 0.072]);
/** Where the four wheels of a car are. */
export const WHEELS = [[-0.66, 0.13, 0.5], [0.66, 0.13, 0.5], [-0.66, 0.13, -0.5], [0.66, 0.13, -0.5]];
