/* The airfield and its cargo plane. The plane is written down nose toward +z and turned on the runway, so it can fly its round past the tower. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, bolt, box, can, lathe, plate, rect, ring, tube } from "../engine/shape.js";
import { clamp, ease, ramp } from "../engine/move.js";
import { CatmullRomCurve3, Euler, Vector3 } from "../engine/three.js";

const { cream, orange, teal, brass, iron, steel, stone, red, glass, rubber } = C;
const PI = Math.PI, H = Math.SQRT1_2, DEG = 180 / PI, O = [0, 0, 0], X = [0, 0, -90], FORE = [90, 0, 0];
const AT = [0.35, -0.05], MID = 0.86, TX = -1.15, TZ = -1.27, WX = 1.65, WZ = -0.02;
const P = (x, y, z) => [AT[0] + x, y, AT[1] + z];
// A spot beside the runway: s along it toward the left front, q across it.
const run = (s, q, y) => [0.15 - H * s + H * q, y, 0.15 + H * s + H * q];
const stick = (p, pts, r, paint, sides = 6, smooth = 0) => p.add(tube(pts, r, r, { sides, smooth, caps: false }), paint);
const row = (n, f) => [...Array(n)].map((_, i) => f(i));

function ground() {
  const p = new Part(), laid = [-90, 0, -45], flat = (w, l, s, q) => p.add(plate(rect(w, l, 0.02), 0.022, 0.008, { rim: 1, back: false, steps: 1 }), cream, run(s, q, 0.124), laid, 1, true);
  p.add(lathe([[0, -0.4], [1.94, -0.4, 0.1], [2.11, -0.14, 0.1], [2.09, 0.05], [0, 0.05]], 40), C.earth);
  p.add(lathe([[2.02, -0.02], [2.15, 0.01, 0.04], [2.1, 0.1, 0.06], [0, 0.1]], 40), C.grass);
  p.add(plate(rect(1.2, 3.96, 0.25), 0.05, 0.015, { back: false }), C.road, run(0, 0, 0.1), laid);
  for (let i = -3; i <= 3; i++) flat(0.09, 0.28, i * 0.44, 0);
  for (const s of [-1, 1]) { flat(0.04, 3.3, 0, s * 0.53); for (const q of [-0.3, -0.16, 0.16, 0.3]) flat(0.08, 0.26, s * 1.72, q); }
  for (const from of [0.56, 0.1]) p.add(ring(1.98, 1.66, 0.012, 0.004, 8, 0.13, from), C.grass2, [0, 0.102, 0]); // Mown stripes.
  // Small lamps in iron sockets along both edges: green where it starts, red at its end.
  for (let i = 0; i < 5; i++) for (const s of [-0.7, 0.7]) p.add(can(0.062, 0.08, 0.02, 8), iron, run((i - 2) * 0.76, s, 0.13)).add(ball(0.05, 8), i === 4 ? C.go : i ? C.amber : C.stop, run((i - 2) * 0.76, s, 0.19));
  // The tower: a round foot, a door with steps, a glass cabin with its gallery, a red roof.
  const up = (y) => [TX, y, TZ], out = (a, r, y) => [TX + Math.sin(a / DEG) * r, y, TZ + Math.cos(a / DEG) * r], hoop = (r, w, h, paint, y) => p.add(ring(r, r - w, h, 0.012, 24), paint, up(y)), face = [90, 30, 0];
  p.add(can(0.42, 0.1, 0.03), stone, up(0.14)).add(lathe([[0.34, 0.16], [0.27, 1.04]], 32), C.plaster);
  hoop(0.32, 0.05, 0.07, red, 0.7); hoop(0.355, 0.055, 0.07, brass, 0.23); hoop(0.445, 0.036, 0.035, iron, 1.24); hoop(0.465, 0.045, 0.045, brass, 1.465);
  p.add(plate([[-0.1, -0.17, 0.02], [0.1, -0.17, 0.02], [0.1, 0.17, 0.1], [-0.1, 0.17, 0.1]], 0.05, 0.015), teal, out(30, 0.32, 0.42), [0, 30, 0]).add(ball(0.025, 8), brass, out(40, 0.355, 0.4));
  for (let i = 0; i < 3; i++) p.add(box(0.28, 0.06, 0.12, 0.02), stone, out(30, 0.38 + i * 0.1, 0.23 - i * 0.05), [0, 30, 0]);
  p.add(ring(0.095, 0.06, 0.05, 0.015, 18), brass, out(30, 0.29, 0.86), face).add(can(0.066, 0.02, 0, 16), glass, out(30, 0.287, 0.86), face);
  p.add(can(0.45, 0.07, 0.025, 32), cream, up(1.07)).add(lathe([[0.31, 1.09], [0.36, 1.46]], 28), glass).add(can(0.2, 0.09, 0.03, 16), C.warm, up(1.14), O, 1.3);
  for (let i = 0; i < 8; i++) { const a = i * 45 + 8; stick(p, [out(a, 0.315, 1.09), out(a, 0.368, 1.47)], 0.022, cream); p.add(can(0.018, 0.16, 0, 6), iron, out(a + 22, 0.427, 1.16), O, 1, true); }
  p.add(lathe([[0, 1.45], [0.46, 1.45, 0.03], [0.45, 1.52, 0.05], [0.24, 1.73, 0.12], [0.08, 1.81, 0.03], [0, 1.81]], 32), red).add(can(0.035, 0.2, 0.01, 10), steel, up(1.88));
  // The pole of the windsock, and two strapped crates that wait for the plane.
  p.add(can(0.11, 0.08, 0.02, 16), iron, [WX, 0.13, WZ]).add(ball(0.055, 12), brass, [WX, 1.46, WZ]); stick(p, [[WX, 0.12, WZ], [WX, 1.42, WZ]], 0.032, steel, 9);
  for (const [s, y, a, paint] of [[0.36, 0.28, 18, teal], [0.24, 0.58, -12, orange]]) { const at = [1.55, y, 0.5], turn = [0, a, 0]; p.add(box(s, s, s, 0.035), C.plank, at, turn).add(box(s + 0.02, s + 0.02, 0.07, 0.012), paint, at, turn).add(box(s + 0.012, 0.05, s + 0.012, 0.012), C.darkwood, [1.55, y + s / 2 - 0.035, 0.5], turn); }
  return p;
}

// The hull: how thick it is along its way [r, z], and how its tail sweeps up.
const LINE = [[0, -1.15], [0.15, -1.04], [0.27, -0.8], [0.4, -0.5], [0.47, -0.2], [0.485, 0.1], [0.48, 0.45], [0.45, 0.7], [0.4, 0.88], [0.3, 1.05], [0.17, 1.17], [0, 1.22]];
const R = (z) => { let i = 1; while (i < LINE.length - 1 && z > LINE[i][1]) i++; const [a, b] = [LINE[i - 1], LINE[i]]; return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]); };
const lift = (z) => (z < -0.1 ? 0.3 * ((-0.1 - z) / 1.05) ** 1.7 : 0);
// A point on the skin: a is the angle around, 0 under the belly, PI on the roof.
const on = (z, a, out = 0) => [Math.sin(a) * (R(z) + out), MID + lift(z) - Math.cos(a) * (R(z) + out), z];
const skin = (z0, z1, out, a0 = 0, arc = 1, seg = 36) => { const c = Math.cos(a0), s = Math.sin(a0); return bend(lathe([[R(z0) + out, z0], ...LINE.filter(([, z]) => z > z0 + 0.02 && z < z1 - 0.02).map(([r, z]) => [r + out, z]), [R(z1) + out, z1]], seg, arc, 1), ([x, y, z]) => [x * c + z * s, MID + lift(y) - (z * c - x * s), y]); };
const along = (p, z0, z1, a, paint, n = 6, r = 0.019) => stick(p, row(n + 1, (i) => on(z0 + ((z1 - z0) * i) / n, a, 0.012)), r, paint, 6, 1);
const about = (p, z, a0, a1, paint, r = 0.02) => stick(p, row(9, (i) => on(z, a0 + ((a1 - a0) * i) / 8, 0.015)), r, paint, 6, 1);
// A flat piece: seen from above (x, z), from the side (z, y).
const slab = (pts, d, b = 0.032) => plate(pts.map(([x, y, r = 0]) => [x, y, Math.max(r, b * 1.3)]), d, b, { steps: 2 });

function hull() {
  const p = new Part(), seam = like(cream, "#d8c29a"), flat = (pts, y, d, paint, b) => p.add(slab(pts, d, b), paint, [0, y, 0], FORE), side = (pts, d, paint) => p.add(slab(pts, d), paint, O, [0, -90, 0]);
  p.add(skin(-1.15, 0.78, 0), cream).add(skin(0.78, 1.22, 0), orange);
  p.pair(skin(-0.98, 0.78, 0.01, PI / 2 - 0.36, 0.13, 7), teal);
  for (const a of [PI / 2 - 0.36, PI / 2 + 0.46]) for (const s of [a, -a]) along(p, -0.98, 0.76, s, brass);
  for (const [z, r, paint] of [[0.78, 0.022, brass], [0.29, 0.006, seam]]) p.add(ring(R(z) + r, R(z) - 0.03, 0.035, 0.01, 24), paint, [0, MID + lift(z), z], FORE, 1, true);
  for (let i = 0; i < 11; i++) { const a = PI * (0.5 + i / 10); p.add(bolt(0.019, 0.025), iron, on(0.71, a, 0.006), [-90, 180 - a * DEG, 0], 1, true); }
  // Round windows along the band.
  for (const z of [-0.24, 0.1, 0.44]) { const a = PI / 2 + 0.06, turn = [0, 0, a * DEG - 180]; p.pair(ring(0.11, 0.07, 0.06, 0.018, 16), cream, on(z, a, 0.012), turn).pair(can(0.075, 0.03, 0.008, 14), glass, on(z, a, 0.012), turn); }
  // The big front window, with its posts.
  p.add(skin(0.83, 1.06, 0.012, PI * 0.68, 0.32, 14), glass);
  for (const z of [0.83, 1.06]) about(p, z, PI * 0.68, PI * 1.32, cream, 0.028);
  for (const a of [0.68, 0.89, 1.11, 1.32]) along(p, 0.83, 1.06, PI * a, cream, 2, 0.022);
  p.add(ring(0.085, 0.035, 0.05, 0.015, 18), brass, [0, MID, 1.2], FORE);
  // The hold under the tail, its iron frame and the hinges of its ramp.
  p.add(skin(-0.97, -0.35, 0.004, -0.53, 0.168, 8), C.hole);
  for (const a of [-0.57, 0.57]) along(p, -0.98, -0.34, a, iron, 4);
  about(p, -0.97, -0.57, 0.57, iron);
  for (const x of [-0.15, 0.15]) p.add(can(0.038, 0.11, 0.012, 8), brass, [x, on(-0.34, 0.3)[1] - 0.02, -0.33], X);
  // The high wing: orange tips, lamps, the seams of its flaps.
  p.add(ball(1, 20), cream, [0, 1.31, 0.09], O, [0.34, 0.12, 0.43]);
  flat([[-1.3, -0.08, 0.12], [0, -0.2, 0.2], [1.3, -0.08, 0.12], [1.3, 0.24, 0.14], [0, 0.42, 0.2], [-1.3, 0.24, 0.14]], 1.37, 0.12, cream, 0.045);
  p.pair(slab([[1.05, -0.108], [1.315, -0.082, 0.12], [1.315, 0.246, 0.14], [1.05, 0.28]], 0.136, 0.055), orange, [0, 1.37, 0], FORE);
  p.add(ball(0.048, 10), C.stop, [1.31, 1.37, 0.18]).add(ball(0.048, 10), C.go, [-1.31, 1.37, 0.18]);
  for (const s of [-1, 1]) {
    p.add(box(0.62, 0.02, 0.028, 0.008), iron, [s * 0.62, 1.431, -0.035], [0, s * -5, 0], 1, true);
    // An engine under each half, with its orange cowl and its pipe.
    const x = s * 0.8, y = 1.19;
    p.add(lathe([[0, -0.3], [0.09, -0.27, 0.05], [0.17, -0.05], [0.18, 0.17], [0.13, 0.22, 0.02], [0, 0.22]], 18), cream, [x, y, 0.3], FORE);
    p.add(ring(0.19, 0.12, 0.1, 0.03, 24), orange, [x, y, 0.46], FORE).add(can(0.04, 0.1, 0.01, 8), steel, [x, y, 0.53], FORE);
    stick(p, [[x + s * 0.13, y - 0.09, 0.35], [x + s * 0.13, y - 0.13, 0.1], [x + s * 0.11, y - 0.12, -0.14]], 0.038, iron, 8, 4);
  }
  // The tail: a big round fin with its rudder, and two small wings.
  side([[-1.1, 1.14, 0.04], [-0.46, 1.26, 0.04], [-0.76, 1.62, 0.25], [-0.86, 2.06, 0.22], [-1.2, 2.06, 0.2], [-1.16, 1.2]], 0.09, teal);
  side([[-1.17, 1.2, 0.04], [-1.13, 1.96, 0.02], [-1.27, 1.98, 0.1], [-1.33, 1.55, 0.2], [-1.28, 1.2, 0.08]], 0.07, cream);
  side([[-0.83, 1.83, 0.02], [-0.86, 2.08, 0.18], [-1.2, 2.08, 0.18], [-1.18, 1.83]], 0.11, orange);
  for (const y of [1.36, 1.72]) p.add(can(0.03, 0.14, 0.01, 8), brass, [0, y, -1.155]);
  flat([[-0.6, -1.22, 0.1], [0.6, -1.22, 0.1], [0.6, -1.02, 0.1], [0, -0.74, 0.1], [-0.6, -1.02, 0.1]], 1.14, 0.08, cream);
  p.pair(slab([[0.45, -1.23], [0.615, -1.23, 0.1], [0.615, -1.01, 0.1], [0.45, -0.96]], 0.095, 0.035), orange, [0, 1.14, 0], FORE);
  p.add(can(0.06, 0.05, 0.012, 12), brass, [0, 1.33, -0.35]).add(ball(0.045, 10), C.stop, [0, 1.37, -0.35]);
  return new Part().join(p, P(0, 0, 0));
}

// The ramp: cream outside, ribbed inside, and a strapped crate that rides out on it.
function ramp_() {
  const p = new Part(), c = Math.cos(-0.5), sn = Math.sin(-0.5), panel = like(cream, "#e9d3a8");
  const inner = bend(lathe([-0.36, -0.5, -0.65, -0.8, -0.95].map((z) => [R(z) + 0.012, z]), 8, 0.158, 1), ([x, y, z]) => [x * c + z * sn, MID + lift(y) - (z * c - x * sn), y]);
  p.add(skin(-0.95, -0.36, 0.024, -0.5, 0.158, 8), panel).add(inner, C.iron);
  for (const a of [-0.5, 0.5]) along(p, -0.95, -0.36, a, steel, 4, 0.022);
  for (const z of [-0.95, -0.36]) about(p, z, -0.5, 0.5, orange, 0.024);
  const at = [0, on(-0.66, 0)[1] + 0.125, -0.66], turn = [38, 0, 0];
  p.add(box(0.2, 0.19, 0.2, 0.025), C.plank, at, turn).add(box(0.215, 0.205, 0.05, 0.008), teal, at, turn);
  return new Part().join(p, P(0, 0, 0));
}

const tyre = (r, w) => lathe([[0, -w * 0.7], [r * 0.65, -w, 0.018], [r, -w * 0.93, r * 0.35], [r, w * 0.93, r * 0.35], [r * 0.65, w, 0.018], [0, w * 0.7]], 20, 1, 1);
// Its covers over the wheels, and the little wheel under the nose.
function gear() {
  const p = new Part();
  p.pair(ball(1, 20), teal, [0.41, 0.48, -0.05], O, [0.16, 0.13, 0.33]).pair(ball(1, 12), brass, [0.55, 0.49, -0.05], O, [0.03, 0.05, 0.15]);
  p.add(tyre(0.13, 0.06), rubber, [0, 0.25, 0.82], X).add(can(0.055, 0.15, 0.02, 12), brass, [0, 0.25, 0.82], X).pair(box(0.036, 0.22, 0.075, 0.015), steel, [0.085, 0.34, 0.82]);
  p.add(can(0.05, 0.12, 0.012, 10), iron, [0, 0.45, 0.82]).add(ball(1, 14), orange, [0, 0.42, 0.82], O, [0.13, 0.07, 0.17]);
  return new Part().join(p, P(0, 0, 0));
}
function wheels() {
  const p = new Part().pair(tyre(0.17, 0.073), rubber, [0.45, 0.29, -0.05], X).pair(can(0.085, 0.17, 0.02, 16), brass, [0.45, 0.29, -0.05], X).add(can(0.03, 0.82, 0.008, 8), steel, [0, 0.29, -0.05], X);
  for (let i = 0; i < 3; i++) p.pair(ball(0.022, 8), iron, [0.54, 0.29 + Math.cos((i * PI) / 1.5) * 0.05, -0.05 + Math.sin((i * PI) / 1.5) * 0.05]);
  return new Part().join(p, P(0, 0, 0));
}
// Three broad blades with yellow tips on a brass nose.
function prop() {
  const p = new Part().add(can(0.085, 0.05, 0.015, 16), iron, [0, 0, -0.02], FORE).add(ball(0.08, 16), brass, [0, 0, 0.025], O, [1, 1, 1.3]);
  const blade = slab([[-0.035, 0.05], [0.035, 0.05], [0.085, 0.22, 0.07], [0.055, 0.345, 0.05], [-0.055, 0.345, 0.05], [-0.075, 0.22, 0.07]], 0.036, 0.01), end = slab([[-0.068, 0.27], [0.074, 0.27], [0.055, 0.348, 0.05], [-0.056, 0.348, 0.05]], 0.046, 0.01);
  for (const a of [0, 120, 240]) p.add(blade, C.navy, O, [0, 0, a]).add(end, C.yellow, O, [0, 0, a]);
  return p;
}
function radar() {
  const p = new Part().add(lathe([[0, -0.05], [0.17, -0.02, 0.04], [0.25, 0.07, 0.02], [0.215, 0.075, 0.015], [0.14, 0.015], [0, -0.005]], 24), cream, [TX, 2.08, TZ], FORE, [1.2, 1, 0.7]).add(ball(0.035, 8), C.stop, [TX, 2.08, TZ + 0.17]);
  stick(p, [[TX, 1.98, TZ], [TX, 2.06, TZ - 0.03]], 0.045, iron, 8); stick(p, [[TX, 1.95, TZ], [TX, 1.99, TZ + 0.13], [TX, 2.08, TZ + 0.17]], 0.018, steel, 6, 4);
  return p;
}
// The windsock, written down toward +x, in two halves so its end follows later.
function sock(from) {
  const p = new Part(), y = 1.4;
  for (let i = from; i < from + 2; i++) { const r = 0.135 - i * 0.018; p.add(lathe([[r - 0.012, 0], [r, 0.006, 0.01], [r - 0.018, 0.14], [r - 0.03, 0.14]], 18, 1, 1), i % 2 ? C.linen : C.canvas, [WX + 0.07 + i * 0.135, y, WZ], X); }
  if (!from) { p.add(ring(0.145, 0.115, 0.035, 0.012, 20), brass, [WX + 0.075, y, WZ], X); for (const s of [-0.135, 0.135]) stick(p, [[WX, y, WZ], [WX + 0.08, y + s, WZ]], 0.018, iron); }
  return p;
}

// The round: s ahead along the runway, q to its right, from where it stands.
const ROUND = [[0, 0], [0.45, 0], [0.85, 0.3], [0.9, 0.82], [0.52, 1.26], [-0.1, 1.42], [-0.7, 1.22], [-1.05, 0.72], [-0.98, 0.22], [-0.65, 0]];

export default {
  id: "plane", name: "Plane",
  spec: () => {
    const blades = prop(), nose = (s) => ({ up: "hull", from: P(s * 0.8, 1.19, 0.58), own: blades, axis: "z" });
    return {
      pulls: { face: { start: 1 }, sit: { stiff: 2.8, calm: 0.24 }, lean: { stiff: 1.7, calm: 0.42 }, drop: { stiff: 1.3, calm: 0.6 } },
      nodes: {
        ground: { part: ground() },
        radar: { from: [TX, 2, TZ], part: radar(), axis: "y" },
        sock: { from: [WX, 1.4, WZ], part: sock(0) },
        tip: { up: "sock", from: [WX + 0.34, 1.4, WZ], part: sock(2) },
        plane: { from: P(0, MID, 0), part: gear(), moves: [{ by: "face", turn: ["y", -45] }] },
        wheels: { up: "plane", from: P(0, 0.29, -0.05), part: wheels() },
        hull: { up: "plane", from: P(0, MID, 0), part: hull(), moves: [{ by: "sit", go: [0, -0.09, 0] }, { by: "lean", turn: ["x", -7] }] },
        left: nose(1), right: nose(-1),
        ramp: { up: "hull", from: P(0, 0.42, -0.34), part: ramp_(), moves: [{ by: "drop", turn: ["x", -55] }] },
      },
    };
  },
  live(rig, k) {
    const { plane, hull, sock: bag, tip } = rig.nodes, e = new Euler(), a = new Vector3(), b = new Vector3();
    const curve = new CatmullRomCurve3(ROUND.map(([s, q]) => new Vector3(AT[0] - H * (s + q), 0, AT[1] + H * (s - q))), true, "centripetal"), L = curve.getLength();
    // Where it is after s of its way, and where it points there.
    const at = (s, v) => curve.getPointAt((s / L + 1) % 1, v), dir = (s) => { at(s + 0.04, a); at(s - 0.04, b); return Math.atan2(a.x - b.x, a.z - b.z); };
    const off = 0.32, down = L - 0.65, high = (s) => (3.6 - MID) * Math.max(0, Math.sin(PI * ramp(s, off, down))) ** 1.15, hump = (s, a, b) => Math.sin(PI * ramp(s, a, b)) ** 2;
    const roll = (PI * 2 * Math.round(L / 0.17 / PI / 2)) / L; // Whole turns of the wheels in one round.
    let time = 0, go = -1, s = 0, rate = 2, scope = 1, gust = 0, shake = 0, open = 0, wait = 5;
    plane.shift = new Vector3(); hull.shift = new Vector3();
    const wind = (near) => {
      const f = (0.3 + 0.7 * near) * (1 + gust * 2);
      bag.pose.setFromEuler(e.set(0, 1.1 + Math.sin(time * 1.1) * 0.16 * f + Math.sin(time * 2.7) * 0.06 * f, -0.16 - Math.sin(time * 1.7) * 0.1 * f + gust * 0.25, "YZX"));
      tip.pose.setFromEuler(e.set(0, Math.sin(time * 4.3 - 1) * 0.2 * f, -0.1 - Math.sin(time * 3.1 - 1.2) * 0.14 * f, "YZX"));
    };
    const place = () => {
      const y = high(s), turned = dir(s + 0.15) - dir(s - 0.15), bank = s ? clamp((-Math.atan2(Math.sin(turned), Math.cos(turned)) / 0.3) * 0.5, -0.6, 0.6) * ease.inOut(clamp(y / 1.3)) : 0;
      const nose = s ? clamp(Math.atan((high(s + 0.08) - high(s - 0.08)) / 0.16) * 0.55, -Math.min(0.36, y * 0.3), 0.42) + 0.17 * hump(s, off - 0.35, off + 0.4) + 0.13 * hump(s, down - 0.5, down + 0.15) : 0, h = dir(s);
      at(s, a);
      plane.shift.set(a.x - AT[0], y + 0.57 * (Math.cos(nose) - 1) + 0.05 * Math.sin(Math.max(0, nose)), a.z - AT[1]);
      plane.pose.setFromEuler(e.set(-nose, h + PI / 4, bank, "YXZ"));
    };
    // Where one of its main wheels touches the ground.
    const foot = (side, y = 0.16) => [AT[0] + plane.shift.x + H * 0.45 * side, y, AT[1] + plane.shift.z + H * 0.45 * side];
    wind(0); place(); rig.shape();
    return {
      touch(node) {
        if (node === "radar") { scope = 12; k.play("beep", { gain: 0.4 }); }
        else if (node === "sock" || node === "tip") { gust = 1; k.play("flap", { gain: 0.5 }); }
        else if (node === "left" || node === "right") rate += 12;
        else if (node === "ramp") k.play("door", { gain: 0.4 });
        rig.kick("sit", 2.5); shake = 1;
        if (go >= 0) { rate += 6; k.play("click", { gain: 0.4 }); return k.puff([AT[0] + plane.shift.x, plane.shift.y + 0.5, AT[1] + plane.shift.z], 3, { size: 0.16, wide: 0.5 }); }
        go = 0; scope = Math.max(scope, 5); open = 0; rig.to("lean", 1).to("drop", 0); k.play("spin-up", { gain: 0.6 });
      },
      step(dt, near) {
        time += dt; const was = go, before = s, past = (x) => go >= x && was < x;
        if (go >= 0) {
          go += dt;
          if (past(0.3)) for (const side of [-1, 1]) k.puff(foot(side, 0.9), 3, { size: 0.2, wide: 0.6 });
          if (past(0.45)) { rig.to("lean", 0); k.play("plane", { gain: 0.6 }); }
          s = k.calm || go >= 2.75 ? 0 : L * ease.inOut(ramp(go, 0.45, 2.75));
          if (before < down && s >= down) {
            place(); rig.kick("sit", 9).kick("lean", -1.5); shake = 1; k.play("skid", { gain: 0.5 });
            for (const side of [-1, 1]) { k.puff(foot(side), 5, { size: 0.24, wide: 1.2 }); k.spark(run(-0.76, side * 0.7, 0.22), 5, { color: "#ffc02a", size: 0.07 }); }
          }
          if (past(2.75)) { rig.kick("sit", 4).kick("lean", -2.5); k.play("thump", { gain: 0.35 }); open = 1.5; rig.to("drop", 1); }
          if (go > 3.1) go = -1;
        }
        // Standing there, it lets its ramp down now and then, and shows what it carries.
        if (open > 0) { if ((open -= dt) <= 0) rig.to("drop", 0); }
        else if (go < 0 && near > 0.6 && !k.calm && (wait -= dt) < 0) { wait = 5 + Math.random() * 4; open = 1.8; rig.to("drop", 1); }
        // Engines: ticking over, or roaring.
        rate += ((go >= 0 && go < 2.3 ? 27 : 0.6 + 2.8 * near) - rate) * (1 - Math.exp(-dt * (go >= 0 ? 4 : 1.6)));
        const turn = dt * rate * (1 + 0.3 * Math.sin(time * 2.3) * Math.sin(time * 5.7));
        rig.spin("left", turn); rig.spin("right", -turn);
        scope += (1 - scope) * (1 - Math.exp(-dt * 1.8)); rig.spin("radar", dt * scope * (0.3 + 1.5 * near));
        rig.spin("wheels", ((s - before + L) % L) * roll);
        shake *= Math.exp(-dt * 3); gust *= Math.exp(-dt * 1.5);
        const q = k.calm ? 0 : near * (0.5 + Math.min(1.5, rate / 10)) + shake * 3;
        hull.shift.y = q * 0.0045 * Math.sin(time * 23) + 0.012 * near * Math.sin(time * 1.9);
        hull.pose.setFromEuler(e.set(q * 0.004 * Math.sin(time * 17.3), 0, q * 0.006 * Math.sin(time * 13.1) + shake * 0.05 * Math.sin(time * 19)));
        wind(near); place();
        rig.awake = true; rig.step(dt);
      },
    };
  },
};
