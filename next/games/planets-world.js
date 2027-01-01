/* The shapes of the planets' world. Made beside the picture (forge.js): far() is everything the sky needs when he comes, near(id) the fine ball of the planet he flies to.
   Every ball is one unit in radius with its middle in its middle: the gas and crust surfaces of paint.js count on it, and the scene sets its size.
   What is on a planet (bands, seas, craters, ice) is colour at its points; the continents of the Earth are the true coasts (earth-map.js). */
import { C, like, tone } from "../engine/colors.js";
import { Part, ball, box, can, lathe, lump, plate, ring, sheet, tube } from "../engine/shape.js";
import { clamp, mix } from "../engine/move.js";
import { COASTS } from "./earth-map.js";

const { sin, cos, PI, hypot, abs, floor, max, exp, imul, acos } = Math, TAU = PI * 2, RAD = PI / 180;
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- soft patches, the same every time ----------
const hash = (i, j, k) => { let h = (imul(i, 374761393) + imul(j, 668265263) + imul(k, 1274126177)) | 0; h = imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), at = (a, b, c) => hash(i + a, j + b, k + c);
  return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v), mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v), w);
}
const patches = (x, y, z, k) => noise(x * k + 7, y * k + 3, z * k + 5) * 0.55 + noise(x * k * 2.3, y * k * 2.3, z * k * 2.3) * 0.3 + noise(x * k * 5.1, y * k * 5.1, z * k * 5.1) * 0.15;

// ---------- a ball with colour at every point ----------
const WHITE = like(C.white, { r: 0.55 }), over = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const colours = (paint, ...hex) => hex.map((h) => tone(h, paint));
/** colour(x, y, z) → [r, g, b] times the paint. from, to: between which latitudes (a band). */
function globe(nu, nv, paint, colour, { from = -PI / 2 + 0.002, to = PI / 2 - 0.002 } = {}) {
  return sheet(nu, nv, (u, v) => { const lat = from + (to - from) * v, lon = u * TAU; return [cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon)]; }, colour);
}
const solid = (shape, paint) => new Part().add(shape, paint).build([0, 0, 0], 0);
/* Round holes with a bright rim: [x, y, z, how wide (in radians)]. */
const holes = (n, seed, big) => [...Array(n)].map((_, i) => { const y = hash(i, seed, 1) * 2 - 1, a = hash(i, seed, 2) * TAU, k = Math.sqrt(1 - y * y); return [k * cos(a), y, k * sin(a), big * (0.25 + hash(i, seed, 3) ** 3)]; });
function pitted(list, x, y, z) {
  let dark = 0, light = 0;
  for (const [a, b, c, r] of list) { const d = x * a + y * b + z * c; if (d < 0.9) continue; const t = acos(Math.min(1, d)) / r; if (t > 1.45) continue; if (t < 0.85) dark = max(dark, 1 - t * 0.6); else light = max(light, 1 - abs(t - 1.08) / 0.3); }
  return [dark, light];
}
const rocky = (base, deep, bright, list, grain = 2.6) => { const [b, d, l] = colours(C.crust, base, deep, bright); return (x, y, z) => { const [dark, light] = pitted(list, x, y, z); return over(over(over(b, d, ramp(0.42, 0.68, patches(x, y, z, grain))), d, dark * 0.75), l, light); }; };

// ---------- the Earth ----------
const BOXES = COASTS.map((r) => { let a = 999, b = -999, c = 999, d = -999; for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); b = max(b, r[i]); c = Math.min(c, r[i + 1]); d = max(d, r[i + 1]); } return [a, b, c, d]; });
/** Is there land at lon, lat (in degrees)? */
export function land(lon, lat) {
  if (lat < -84) return true;
  let inside = false;
  for (let k = 0; k < COASTS.length; k++) {
    const [a, b, c, d] = BOXES[k]; if (lon < a || lon > b || lat < c || lat > d) continue;
    const r = COASTS[k];
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > lat !== r[j + 1] > lat && lon < ((r[j] - r[i]) * (lat - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside;
  }
  return inside;
}
/** On the ball, lon 0 looks to +z; wrapped to -180 … 180. */
export const lonlat = (x, y, z) => [(Math.atan2(x, z) / RAD), Math.asin(clamp(y, -1, 1)) / RAD];
function earth() {
  const [sea, deep, green, wood, sand, snow, cloud] = colours(WHITE, "#2a86d8", "#1b63b8", "#63b044", "#2f8a43", "#dfbe72", "#f6fbff", "#ffffff");
  return (x, y, z) => {
    const [lon, lat] = lonlat(x, y, z), n = patches(x, y, z, 3.2), dry = ramp(9, 18, abs(lat)) * (1 - ramp(28, 38, abs(lat)));
    let c = over(sea, deep, ramp(0.45, 0.65, patches(x, y, z, 1.7)));
    if (land(lon, lat)) c = over(over(green, wood, ramp(0.45, 0.62, n)), sand, clamp(dry * 1.3 - ramp(0.5, 0.7, n) * 0.6));
    c = over(c, snow, ramp(66, 74, abs(lat) + (n - 0.5) * 14));
    return over(c, cloud, ramp(0.62, 0.8, patches(x + (n - 0.5) * 0.3, y * 2.6, z, 2.4)) * 0.8);
  };
}

// ---------- the great ones ----------
/* Bands by latitude, their edges wavy. list: from the south pole to the north pole, evenly. */
function banded(list, wavy = 0.05, fine = 3) {
  const c = colours(C.gas, ...list);
  return (x, y, z) => { const n = patches(x, y * 3, z, fine), t = clamp(Math.asin(clamp(y, -1, 1)) / PI + 0.5 + (n - 0.5) * wavy) * (c.length - 1), i = Math.min(c.length - 2, floor(t)); return over(c[i], c[i + 1], ramp(0.3, 0.7, t - i)); };
}
const JUPITER = ["#9b7a62", "#b8957a", "#efdfc2", "#b4724a", "#f2e4c6", "#c98f62", "#fbf0d8", "#a85f3c", "#f6e9cc", "#cf9c6e", "#efdcc0", "#ad8a70", "#96765f"];
const SATURN = ["#bfa274", "#d9bd88", "#e8cf96", "#e4c98e", "#efd9a2", "#e6cc92", "#f0dba6", "#e2c68c", "#cdb07e"];
const PAINT = {
  mercury: () => [C.crust, rocky("#a79e95", "#77706a", "#d6cec4", holes(70, 3, 0.16))],
  venus: () => [C.gas, (() => { const [a, b, c] = colours(C.gas, "#f0d08a", "#dba95c", "#fbe8bd"); return (x, y, z) => { const n = patches(x, y, z, 2), s = patches(x + n * 0.8, y * 3.4 + n, z, 1.9); return over(over(a, b, ramp(0.45, 0.66, s)), c, ramp(0.55, 0.75, n)); }; })()],
  earth: () => [WHITE, earth()],
  mars: () => [C.crust, (() => { const base = rocky("#d2612f", "#98402a", "#ee9460", holes(26, 9, 0.13), 2.1), ice = tone("#fbf6ee", C.crust); return (x, y, z) => over(base(x, y, z), ice, ramp(70, 76, abs(Math.asin(clamp(y, -1, 1)) / RAD) + (patches(x, y, z, 6) - 0.5) * 9)); })()],
  moon: () => [C.crust, (() => { const base = rocky("#c3bfba", "#97938f", "#e8e5df", holes(80, 17, 0.14), 3), [sea] = colours(C.crust, "#77757a"); const seas = [[-0.25, 0.45, 0.86, 0.42], [0.22, 0.3, 0.93, 0.3], [0.4, -0.02, 0.92, 0.24], [-0.55, 0.05, 0.83, 0.34], [-0.2, -0.3, 0.93, 0.18]];
    return (x, y, z) => { let k = 0; for (const [a, b, c, r] of seas) { const l = hypot(a, b, c), t = acos(clamp((x * a + y * b + z * c) / l, -1, 1)) + (patches(x, y, z, 5) - 0.5) * 0.3; k = max(k, 1 - ramp(r * 0.75, r, t)); } return over(base(x, y, z), sea, k * 0.85); }; })()],
  pluto: () => [C.crust, (() => { const base = rocky("#c9a88a", "#8d6b55", "#e6d3bd", holes(24, 21, 0.14), 3), pale = tone("#fbf1de", C.crust); // Its pale heart looks to him.
    return (x, y, z) => { const u = x * 1.5, v = y * 1.5 + 0.1, h = (u * u + v * v - 0.42) ** 3 - u * u * v * v * v; return over(base(x, y, z), pale, z > 0 ? 1 - ramp(-0.012, 0.012, h) : 0); }; })()],
  jupiter: () => [C.gas, banded(JUPITER, 0.05)],
  saturn: () => [C.gas, banded(SATURN, 0.02)],
  uranus: () => [C.gas, banded(["#8fd6d6", "#a5e3df", "#b4ebe4", "#a8e5e0", "#9ddcdc"], 0.02)],
  neptune: () => [C.gas, (() => { const base = banded(["#2e4fbd", "#3a66da", "#3560d2", "#4479e6", "#3a66da", "#2e4fbd"], 0.05), [dark, white] = colours(C.gas, "#22368c", "#bcd6ff"); return (x, y, z) => { const spot = acos(clamp(x * 0.2 - y * 0.34 + z * 0.92, -1, 1)); return over(over(base(x, y, z), dark, 1 - ramp(0.1, 0.19, spot)), white, ramp(0.66, 0.82, patches(x, y * 6, z, 2.2)) * 0.7); }; })()],
};
const planet = (id, nu, nv) => { const [paint, colour] = PAINT[id](); return solid(globe(nu, nv, paint, colour), paint); };

// ---------- what shines by itself (drawn without light) ----------
const FLAT = C.white, lit = (hex) => tone(hex, FLAT);
/* A flat ring that faces +z, from radius a to b; colour(k from the inner edge 0 to the outer 1, angle) → [r, g, b]. */
const halo = (a, b, rows, around, colour) => solid(sheet(rows, around, (u, v) => { const r = a + (b - a) * u, t = v * TAU; return [cos(t) * r, sin(t) * r, 0]; }, (x, y) => { const r = hypot(x, y); return colour(clamp((r - a) / (b - a)), Math.atan2(y, x)); }), FLAT);
const times = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
function stars(seed, n, size) {
  const p = new Part(), tints = [lit("#ffffff"), lit("#ffe9b8"), lit("#bcd4ff"), lit("#ffd2c2")];
  for (let i = 0; i < n; i++) {
    let y = hash(i, seed, 1) * 2 - 1, a = hash(i, seed, 2) * TAU, k = Math.sqrt(1 - y * y), d = [k * cos(a), y, k * sin(a)];
    // A third of them crowd along the milky way.
    if (i % 3 === 0) { const t = hash(i, seed, 4) * TAU, off = (hash(i, seed, 5) - 0.5) * 0.36, q = MILKY, e1 = norm([q[1], -q[0], 0]), e2 = cross(q, e1); d = norm([0, 1, 2].map((j) => e1[j] * cos(t) + e2[j] * sin(t) + q[j] * off)); }
    const s = size * (0.55 + hash(i, seed, 3) ** 4 * 1.5), up = abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], right = norm(cross(up, d)), top = cross(d, right), tint = tints[i % 7 === 0 ? 1 : i % 11 === 0 ? 2 : i % 29 === 0 ? 3 : 0];
    // A tiny diamond that faces the middle.
    const corner = (u, v) => { const x = (u + v - 1) * s, yy = (v - u) * s; return [0, 1, 2].map((j) => d[j] + right[j] * -x + top[j] * yy); };
    p.add(sheet(1, 1, corner, () => times(tint, 0.6 + hash(i, seed, 6) * 0.4)), FLAT);
  }
  return p.build([0, 0, 0], 0);
}
const norm = (v) => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const MILKY = norm([0.55, 0.78, 0.3]); // The pole of the milky way: the band runs round it.

/* The bright ways the planets go: flat ellipses, seen from above. radii: of each. */
export const ORBITS = [3.7, 4.9, 6.2, 7.6, 10.4, 12.8, 14.8, 16.6];
function orbits() {
  const p = new Part(), c = lit("#7f97e0");
  for (const a of ORBITS) p.add(sheet(128, 1, (u, v) => { const t = u * TAU, r = a - (v - 0.5) * 0.085; return [sin(t) * r, 0, cos(t) * r]; }, () => c), FLAT);
  return p.build([0, 0, 0], 0);
}
/* Saturn's rings: two broad ones with a gap between, seen from above and below. */
const RING = [[1.3, 1.78], [1.88, 2.25]];
function rings() {
  const p = new Part(), paint = like(C.cream, { r: 0.7, g: 0.3 }), [a, b, c] = colours(paint, "#f3e2b4", "#c9a874", "#e8d29c");
  for (const [from, to] of RING) for (const side of [1, -1]) p.add(sheet(96, 8, (u, v) => { const t = u * TAU * side, r = to - (to - from) * v; return [sin(t) * r, side * 0.004, cos(t) * r]; }, (x, y, z) => { const r = hypot(x, z), n = noise(r * 31, 1, 2); return over(over(a, b, ramp(0.35, 0.75, n)), c, noise(r * 11, 3, 4)); }), paint);
  return p.build([0, 0, 0], 0);
}

// ---------- the small things ----------
/* His rocket: a fat little egg, open at the top; a glass dome over it, in which his robot sits. Nozzle at the bottom, three fins. */
function rocket() {
  const p = new Part("Rocket");
  p.add(lathe([[0, 0.02], [0.34, 0.02, 0.05], [0.62, 0.3, 0.2], [0.76, 0.66, 0.3], [0.72, 1.02, 0.2], [0.62, 1.22, 0.04], [0.55, 1.22]], 40, 1, 3), C.cream)
    .add(ring(0.66, 0.53, 0.09, 0.03, 40), C.brass, [0, 1.22, 0]).add(ring(0.775, 0.7, 0.1, 0.03, 40), C.orange, [0, 0.66, 0])
    .add(ring(0.23, 0.15, 0.07, 0.025, 26), C.brass, [0, 0.42, 0.67], [78, 0, 0]).add(can(0.16, 0.05, 0.02, 26), C.glow, [0, 0.425, 0.66], [78, 0, 0])
    .add(lathe([[0.2, 0.04], [0.25, -0.08, 0.04], [0.33, -0.24, 0.04], [0.27, -0.24]], 30), C.iron).add(can(0.22, 0.02, 0, 24), C.hole, [0, -0.14, 0]);
  for (const a of [70, 180, 290]) { const s = sin(a * RAD), c = cos(a * RAD); p.add(plate([[0, 0.72, 0.08], [0.4, 0.3, 0.12], [0.46, -0.24, 0.06], [0.28, -0.26, 0.05], [0.2, 0.04, 0.1], [0, 0.16, 0.05]], 0.11, 0.035), C.red, [s * 0.58, 0, c * 0.58], [0, a - 90, 0]); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; p.add(ball(0.025, 8), C.iron, [sin(a) * 0.775, 0.66, cos(a) * 0.775]); }
  return p.build([0, 0, 0], 0.5);
}
const glass = () => new Part().add(lathe([[0.58, 1.22], [0.555, 1.44, 0.2], [0.45, 1.64, 0.2], [0.27, 1.77, 0.15], [0, 1.82]], 36, 1, 3), C.glass).build([0, 0, 0], 0);
const flame = () => new Part().add(lathe([[0, -0.95], [0.09, -0.66, 0.1], [0.23, -0.4, 0.1], [0.2, -0.22, 0.05], [0, -0.2]], 20, 1, 3), like(C.white, "#ffa326")).add(lathe([[0, -0.66], [0.07, -0.48, 0.05], [0.12, -0.3, 0.05], [0, -0.22]], 16), like(C.white, "#fff3b0"), [0, 0, 0.02]).build([0, 0, 0], 0);
function satellite() {
  const p = new Part("Satellite"), dark = like(C.blue, "#1d3f8f");
  p.add(box(0.3, 0.34, 0.3, 0.05), C.brass).add(can(0.05, 0.3, 0.02, 10), C.steel, [0, 0.3, 0]).add(ball(0.06, 10), C.stop, [0, 0.47, 0]).add(lathe([[0, 0], [0.12, 0.03], [0.19, 0.11], [0.17, 0.115], [0, 0.04]], 24), C.white, [0, -0.3, 0], [180, 0, 0]);
  for (const s of [-1, 1]) { p.add(can(0.022, 0.2, 0, 8), C.steel, [s * 0.24, 0, 0], [0, 0, 90]).add(box(0.56, 0.3, 0.03, 0.012), dark, [s * 0.6, 0, 0]); for (let i = -1; i <= 1; i++) p.add(box(0.012, 0.3, 0.036, 0.004), C.steel, [s * 0.6 + i * 0.14, 0, 0]); }
  return p.build([0, 0, 0], 0.4);
}
function flag() {
  const p = new Part("Flag");
  p.add(can(0.03, 1.1, 0.012, 10), C.steel, [0, 0.55, 0]).add(ball(0.065, 14), C.gold, [0, 1.13, 0]).add(can(0.085, 0.05, 0.015, 16), C.iron, [0, 0.025, 0]);
  const cloth = (side) => sheet(14, 4, (u, v) => { const x = side > 0 ? u : 1 - u; return [0.03 + x * 0.62, 0.66 + v * 0.42, sin(x * 8) * 0.045 * x + side * 0.004]; });
  p.add(cloth(1), C.felt).add(cloth(-1), C.felt).add(plate([[-0.1, -0.02, 0.01], [-0.028, 0.026, 0.01], [0, 0.11, 0.01], [0.028, 0.026, 0.01], [0.1, -0.02, 0.01], [0.04, -0.05, 0.01], [0, -0.1, 0.01], [-0.04, -0.05, 0.01]], 0.02, 0.006), C.gold, [0.33, 0.87, 0.052]);
  return p.build([0, 0, 0], 0.3);
}
/* The rover on Mars: six wheels, a flat back, a mast with two eyes. Its arm is its own piece: it waves. Looks to +z. */
function rover() {
  const p = new Part("Rover");
  p.add(box(0.56, 0.2, 0.8, 0.06), C.white, [0, 0.34, 0]).add(box(0.66, 0.05, 0.7, 0.02), like(C.blue, "#2b4c9c"), [0, 0.47, -0.04]).add(box(0.12, 0.03, 0.5, 0.01), C.steel, [0, 0.5, -0.06])
    .add(can(0.035, 0.42, 0.012, 10), C.steel, [0.16, 0.68, 0.24]).add(box(0.3, 0.15, 0.16, 0.05), C.cream, [0.16, 0.95, 0.24]).add(can(0.05, 0.05, 0.012, 16), C.ink, [0.09, 0.95, 0.33], [90, 0, 0]).add(can(0.05, 0.05, 0.012, 16), C.ink, [0.23, 0.95, 0.33], [90, 0, 0]).add(ball(0.018, 8), C.glow, [0.09, 0.95, 0.36]).add(ball(0.018, 8), C.glow, [0.23, 0.95, 0.36]);
  for (const s of [-1, 1]) for (const z of [-0.32, 0, 0.32]) p.add(can(0.14, 0.13, 0.04, 20), C.rubber, [s * 0.39, 0.14, z], [0, 0, 90]).add(can(0.055, 0.15, 0.015, 12), C.brass, [s * 0.39, 0.14, z], [0, 0, 90]).add(tube([[s * 0.34, 0.15, z], [s * 0.24, 0.32, z * 0.5]], 0.028, 0.028, { sides: 6, smooth: 0 }), C.iron);
  return p.build([0, 0, 0], 0.5);
}
const arm = () => new Part("Rover").add(tube([[0, 0, 0], [0, 0.2, 0.14], [0, 0.42, 0.2]], 0.03, 0.03, { sides: 8, smooth: 0 }), C.iron).add(ball(0.05, 10), C.orange).add(ball(0.075, 12), C.orange, [0, 0.45, 0.21]).build([0, 0, 0], 0);
const crater = () => new Part("Rock").add(lathe([[0.3, -0.04], [0.56, 0.03, 0.05], [0.72, 0.13, 0.08], [0.9, 0.02, 0.06], [1.06, -0.06]], 28), like(C.crust, "#cfc6ba")).add(can(0.56, 0.02, 0, 24), like(C.crust, "#6f665e"), [0, 0.012, 0]).build([0, 0, 0], 0);
const rock = (hex) => new Part("Rock").add(lump(1, { seg: 7, swell: 0.55, lumps: 8, seed: 2, flat: 0.8 }), like(C.crust, hex)).build([0, 0, 0], 0);
const print = () => new Part().add(ball(0.5, 10), like(C.crust, "#5d5a5e"), [-0.16, 0, 0], [0, 0, 0], [0.42, 0.06, 0.9]).add(ball(0.5, 10), like(C.crust, "#5d5a5e"), [0.16, 0, 0.55], [0, 0, 0], [0.42, 0.06, 0.9]).build([0, 0, 0], 0);
const bird = () => new Part("Bird").add(ball(0.2, 10), C.white, [0, 0, 0], [0, 0, 0], [0.7, 0.6, 1.3]).add(ball(0.07, 8), C.amber, [0, 0.02, 0.29]).add(box(0.62, 0.03, 0.2, 0.012), C.white, [-0.36, 0.08, 0], [0, 0, -16]).add(box(0.62, 0.03, 0.2, 0.012), C.white, [0.36, 0.08, 0], [0, 0, 16]).build([0, 0, 0], 0);
/* The great red storm: a cap on the ball round +z, wound in a spiral. It turns round its own middle. */
function storm() {
  const [a, b, c] = colours(C.gas, "#c4462a", "#e98456", "#f4dcb4");
  return solid(sheet(10, 48, (u, v) => { const d = 0.001 + u * 0.24, t = v * TAU; return [sin(d) * cos(t) * 1.004, sin(d) * sin(t) * 1.004, cos(d) * 1.004]; }, (x, y, z) => { const d = acos(clamp(z / 1.004, -1, 1)) / 0.24, t = Math.atan2(y, x); return over(over(a, b, ramp(-0.2, 0.8, sin(t * 2 + d * 11))), c, ramp(0.82, 1, d)); }), C.gas);
}
/* The night side: laid over a planet with its +z to the Sun, it darkens what looks away. */
const night = () => { const dark = lit("#343a74"), day = lit("#ffffff"); return solid(sheet(32, 24, (u, v) => { const lat = (v - 0.5) * (PI - 0.004), lon = u * TAU; return [cos(lat) * sin(lon) * 1.014, sin(lat) * 1.014, cos(lat) * cos(lon) * 1.014]; }, (x, y, z) => over(dark, day, ramp(-0.5, 0.15, z))), FLAT); };
function sun() {
  const [a, b, c] = ["#ffc22a", "#ff8c1a", "#ffe56a"].map(lit);
  return solid(globe(64, 32, FLAT, (x, y, z) => over(over(a, b, ramp(0.5, 0.68, patches(x, y, z, 4.5))), c, ramp(0.56, 0.74, patches(z, x, y, 6.5)))), FLAT);
}
const grain = () => solid(ball(1, 8), like(C.white, "#ffd84a"));
/* A comet's tail: from its head (0) along +x (1), thinning and fading. Added on to the sky. */
const tail = () => { const c = lit("#9fd8ff"); return solid(sheet(24, 6, (u, v) => { const w = 0.1 + u * 0.55; return [u * 5, (v - 0.5) * w, 0]; }, (x, y) => { const u = x / 5, w = 0.1 + u * 0.55; return times(c, (1 - u) ** 1.6 * (1 - abs(y / w) * 2) ** 0.6 || 0); }), FLAT); };

/** Everything the sky needs when he comes. */
export function far() {
  const out = { sun: sun(), grain: grain(), glow: halo(0.96, 2.1, 10, 112, ((c) => (k, t) => times(c, (1 - k) ** 2.2 * (0.72 + 0.28 * sin(t * 14) * sin(t * 5 + 2))))(lit("#ff9a24"))), rim: halo(0.93, 1.17, 6, 72, (k) => times([1, 1, 1], (1 - k) ** 2.4 * ramp(-0.1, 0.28, k))),
    orbits: orbits(), ring: rings(), night: night(), storm: storm(), stars0: stars(1, 1500, 0.0022), stars1: stars(2, 520, 0.0036), stars2: stars(3, 120, 0.0058), stone: rock("#a89c8e"), pebble: rock("#e6f0ff"), comet: solid(ball(1, 16), like(C.white, "#e8f6ff")), tail: tail(),
    rocket: rocket(), glass: glass(), flame: flame(), satellite: satellite(), flag: flag(), rover: rover(), arm: arm(), crater: crater(), moonrock: rock("#aaa6a2"), marsrock: rock("#a9462a"), print: print(), bird: bird() };
  for (const id of ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune", "moon", "pluto"]) out[id] = planet(id, 48, 24);
  return out;
}
export const BANDS = 9;
/** The fine ball of one planet, for when he is there. */
export function near(id) {
  if (id === "venus") { const paint = C.crust, ground = rocky("#c8743a", "#8a4426", "#eaa862", holes(30, 5, 0.12), 3.2); return { ball: solid(globe(160, 80, paint, ground), paint), puff: new Part("Cloud").add(lump(1, { seg: 9, swell: 0.3, lumps: 9, seed: 4, flat: 0.42 }), like(C.gas, "#f4dca0")).build([0, 0, 0], 0) }; }
  if (id === "jupiter") { // In bands of their own, so that they can swirl one against the other.
    const [paint, colour] = PAINT.jupiter(), out = {};
    for (let i = 0; i < BANDS; i++) out["b" + i] = solid(globe(160, 10, paint, colour, { from: -PI / 2 + 0.002 + (i * (PI - 0.004)) / BANDS, to: -PI / 2 + 0.002 + ((i + 1) * (PI - 0.004)) / BANDS }), paint);
    return out;
  }
  return { ball: planet(id, 160, 80) };
}
