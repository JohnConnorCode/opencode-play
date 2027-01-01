/* The moon's land, made beside the page (engine/forge.js: bake): grey ground with craters and their rims, boulders, a greenhouse with plants and lamps,
   sun panels, a mast, the rocket's pad and the springboard's ring. Front is +z. The sky, and what moves, is in moon.js. */
import { Color } from "../engine/three.js";
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, coarse, lathe, lump, plate, ring, sheet, star, tube } from "../engine/shape.js";
import { clamp, ease, mix, ramp } from "../engine/move.js";
import { Scenery } from "../engine/scenery.js";
import { chance } from "../engine/nature.js";

const { sin, cos, hypot, PI } = Math, TAU = PI * 2;
export const smooth = (x, a, b) => ease.inOut(ramp(x, a, b));
// Craters: [x, z, radius, depth]. Shallow where he can drive.
export const CRATERS = [[-7.6, 1.6, 1.3, 0.3], [4.7, -4.9, 1.2, 0.3], [-11.4, -4.5, 2.4, 0.8], [12.4, 3.6, 2.6, 0.9], [-12, 8, 2, 0.7], [1.5, -12.6, 2.2, 0.7], [10, 10.4, 1.6, 0.4], [-2.6, 10.6, 1.3, 0.25], [-15.5, -10, 3, 1.3], [15.5, -9, 3.4, 1.4], [-4, -19, 3.2, 1.2], [11, -17, 2.4, 1]];
// The ground falls away behind, so the horizon is near and the earth and the stars stand over it.
export function high(x, z) {
  const out = smooth(hypot(x, Math.max(0, z) * 0.8), 12.5, 19) * (1 - smooth(-z, 9, 15));
  let y = -7 * smooth(-z, 15, 28) + (out ? out * (1 + 0.7 * sin(x * 0.4 + 1) * sin(z * 0.47) + 0.3 * sin(x * 0.9 - z * 0.8)) : 0);
  for (const [cx, cz, r, deep] of CRATERS) {
    const d = hypot(x - cx, z - cz) / r;
    if (d < 1.6) y += d < 1 ? -deep * (1 - d * d) + deep * 0.45 * d ** 6 : deep * 0.45 * (1 - smooth(d, 1, 1.6));
  }
  return y;
}
export const BX = 7.8, BZ = -8.4, RX = -6.6, RZ = -7, FX = -8.2, FZ = -2.6, SX = -5.6, SZ = 3.6, PX = -5.4, PZ = 1.4;
// Small craters full of dust, in front of him.
export const DUSTY = [[-5.6, 6.4, 1], [5.6, 7.6, 0.75], [-7, 8, 0.85]];
export const CRYSTALS = [[6.5, 1.9, "#35d8ff", 1], [6.3, 3.8, "#5dff9a", 1.125], [5.4, 5.5, "#ffd63c", 1.25], [3.6, 6.8, "#ff9a2e", 1.5], [-8.4, -5, "#ff5a4a", 1.667]];

const steel = like(C.steel, "#c8d0dc"), navy = like(C.navy, "#24406e"), lit = { ...like(C.warm, "#ffd86a"), g: 1 }, rock = like(C.stone, "#aeb4c6"), rock2 = like(C.stone, "#c6ccdc"), white = like(C.white, "#f8f9fc"), panel = { ...like(C.navy, "#1f4fae"), r: 0.15, g: 0.2 }, pink = like(C.pink, "#ff7ab0");

// The ground lies a little lower under every crater, so that the finely rounded bowl laid over it (below) is what he sees.
const sunk = (x, z) => high(x, z) - 0.3 * CRATERS.reduce((most, [cx, cz, r]) => Math.max(most, 1 - smooth(hypot(x - cx, z - cz) / r, 1.15, 1.42)), 0);

export function land() {
  const was = coarse(0.5); // Seen from a few steps away: nobody can tell, and it is far lighter.
  const L = new Scenery(null, { hills: sunk }), r = chance(7);
  const silver = new Color("#c3cadc").toArray(), pale = new Color("#eef1f8").toArray(), dust = new Color("#9aa2ba").toArray(), deep = new Color("#6c7494").toArray();
  const blend = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp(k)));
  const skin = (x, z, y = high(x, z)) => {
    let c = blend(silver, pale, smooth(sin(x * 0.55 + 1) * sin(z * 0.63 + sin(x * 0.2)), 0.1, 0.9));
    c = blend(c, dust, smooth(sin(x * 0.23 - z * 0.31 + 2) * sin(z * 0.19 + x * 0.11), 0.1, 0.8));
    for (const [cx, cz, far] of CRATERS) { const d = hypot(x - cx, z - cz) / far; if (d < 1.5) c = d < 0.82 ? blend(c, deep, 0.85 - d * 0.6) : blend(c, pale, 1 - Math.abs(d - 1.08) * 2.4); }
    return blend(c, deep, smooth(-y, 2.5, 7));
  };
  L.ground({ x: [-36, 36], z: [-34, 17], cell: 1.15, grow: 0.3, paint: C.white, tint: skin });
  const at = (x, z, y = 0) => ({ y: y - sunk(x, z), lean: 0 });
  // Every crater again, finely: a round bowl with a soft rim, its own colour softly lighter on the crest.
  CRATERS.forEach(([cx, cz, far, down]) => {
    const steps = down > 0.6 ? 72 : 56, spot = (u, v) => { const a = u * TAU, d = 1.6 * (1 - v); return [cx + sin(a) * far * d, cz + cos(a) * far * d, d]; };
    L.floor.add(sheet(steps, 16, (u, v) => { const [x, z, d] = spot(u, v), crest = 0.07 * Math.max(0, 1 - ((d - 1) / 0.22) ** 2) ** 2; return [x, high(x, z) + crest + 0.012 - 0.4 * smooth(d, 1.45, 1.6), z]; }, (x, _, z) => skin(x, z)), C.white);
  });
  // The rims of the big craters: a ragged crest of rock all round.
  const crest = new Part("Rock", "press").add(lump(1, { seg: 18, swell: 0.22, seed: 2, flat: 0.55 }), rock2), crest2 = new Part("Rock", "press").add(lump(1, { seg: 18, swell: 0.22, seed: 8, flat: 0.55 }), rock);
  CRATERS.forEach(([x, z, far, down], n) => {
    if (down < 0.6) return;
    const count = Math.round(far * 3.4);
    for (let i = 0; i < count; i++) { const a = (i / count) * TAU + n, X = x + sin(a) * far, Z = z + cos(a) * far; L.add((i + n) % 2 ? crest : crest2, [X, Z], { size: r.in(0.2, 0.42) * (0.6 + down * 0.5), turn: a, ...at(X, Z, high(X, Z) - 0.02) }); }
  });
  // Small dusty craters near him, ringed.
  const lip = (k) => lathe([[k * 1.38, -0.03], [k * 1.14, 0.075, 0.14], [k * 0.94, 0.11, 0.1], [k * 0.8, 0.02, 0.05], [k * 0.72, -0.03]]), bed = like(C.stone, "#8991b6");
  for (const [x, z, k] of DUSTY) L.floor.add(lathe([[k * 0.8, 0.012], [k * 0.4, 0.014], [0, 0.015]]), bed, [x, 0, z]).add(lip(k), rock2, [x, 0, z]);
  // Very small craters and a walker's boot prints, so that no stretch of ground is bare.
  const free = (x, z) => hypot(x, z) > 2.3 && ![...DUSTY, [SX, SZ, 1.9], [PX, PZ, 0.6], [FX, FZ, 0.8], ...CRATERS].some(([a, b, d]) => hypot(x - a, z - b) < d * 1.7);
  const small = []; for (let k = 0; small.length < 16 && k < 900; k++) { const x = r.in(-7.6, 7.6), z = r.in(-6, 8.4), s = r.in(0.2, 0.42); if (free(x, z) && small.every(([a, b]) => hypot(a - x, b - z) > 1.6)) small.push([x, z, s]); }
  for (const [x, z, s] of small) L.floor.add(lathe([[s * 0.8, 0.008], [0, 0.01]]), bed, [x, 0, z]).add(lip(s), skin(x, z)[0] > 0.3 ? rock2 : rock, [x, -0.02, z], [0, 0, 0], [1, 0.6, 1]);
  const boot = plate([[-0.08, -0.15, 0.075], [0.08, -0.15, 0.075], [0.085, 0.15, 0.08], [-0.085, 0.15, 0.08]], 0.014, 0.005, { rim: 1, back: false });
  for (let i = 0; i < 14; i++) { const x = 2.4 + i * 0.3 + sin(i * 0.6) * 0.25, z = 2.6 - i * 0.42 + (i % 2) * 0.05, turn = 144 + sin(i * 0.6) * 14, side = i % 2 ? 0.16 : -0.16; L.floor.add(boot, bed, [x + side * 0.8, 0.012, z + side * 0.6], [-90, turn, 0]); }
  // Boulders at the edges, each with a little one, and pebbles.
  const boulder = new Part("Rock", "hop").add(lump(1, { seg: 20, swell: 0.3, seed: 3, flat: 0.72 }), rock2, [0, 0.35, 0]).add(lump(0.45, { seg: 14, swell: 0.3, seed: 9, flat: 0.7 }), rock, [1.1, 0.15, 0.3]);
  [[-9.6, 4.6, 0.8], [9.4, 5.6, 0.9], [-11, -1, 1.1], [11.2, -2.2, 0.8], [-3.2, -10.4, 0.9], [4, -11, 0.7], [-8.4, 8.4, 0.7], [7.6, 8.6, 0.6]].forEach(([x, z, size], n) => L.add(boulder, [x, z], { size, turn: n * 1.9, lean: 0 }));
  const pebble = new Part("Rock").add(ball(0.11), rock, [0, 0.03, 0], [0, 0, 0], [1.3, 0.7, 1]);
  for (let i = 0; i < 24; i++) { const a = i * 2.4, far = 3 + (i % 10) * 0.75; L.add(pebble, [cos(a) * far, sin(a) * far * 0.9], { size: r.in(0.6, 1.4), turn: i, lean: 0 }); }

  // ---------- the greenhouse: a dome over a garden, with lamps; its glass is in moon.js ----------
  const house = new Part("House", "press").add(can(2.55, 0.45, 0.1), steel, [0, 0.22, 0]).add(can(2.25, 0.06, 0), C.earth, [0, 0.47, 0]).add(ring(2.56, 2.3, 0.16, 0.05), C.orange, [0, 0.47, 0]);
  // The ribs of the dome, and a knob where they meet.
  for (let i = 0; i < 4; i++) { const a = (i / 4) * PI + 0.3; house.add(tube([...Array(7)].map((_, k) => { const t = -PI / 2 + (k / 6) * PI; return [sin(a) * sin(t) * 2.36, 0.45 + cos(t) * 2.36, cos(a) * sin(t) * 2.36]; }), 0.06, 0.06, { smooth: 3, caps: false }), white); }
  house.add(ball(0.24), C.red, [0, 2.85, 0]);
  house.add(box(1.1, 1.35, 0.9, 0.2, 1), C.cream, [-1.5, 0.75, 1.95], [0, -38, 0]).add(box(0.66, 0.9, 0.08, 0.04, 1), C.teal, [-1.78, 0.7, 2.31], [0, -38, 0]).add(ball(0.1), lit, [-1.95, 1.55, 2.4]);
  L.add(house, [BX, BZ], { lean: 0, y: -0.05 });
  const leaf = new Part("Plant", "sway").add(can(0.05, 0.7, 0), C.leaf3, [0, 0.35, 0]).add(ball(0.42), C.leaf2, [0, 0.78, 0], [0, 0, 0], [1, 0.8, 1]).add(ball(0.3), C.leaf, [0.28, 0.45, 0.1], [0, 0, -20], [1.2, 0.5, 0.8]);
  const bloom = new Part("Plant", "sway").add(can(0.035, 0.6, 0), C.leaf, [0, 0.3, 0]).add(ball(0.17), pink, [0, 0.66, 0]).add(ball(0.08), C.yellow, [0, 0.72, 0.13]);
  const lamp = new Part("Lamp", "press").add(can(0.04, 1.2, 0), steel, [0, 0.6, 0]).add(ball(0.16), lit, [0, 1.25, 0]);
  for (const [dx, dz, s] of [[0, 0, 1.55], [-1, 0.5, 1], [0.95, 0.75, 1.15], [1.15, -0.6, 0.9], [-0.9, -0.85, 1.2]]) L.add(leaf, [BX + dx, BZ + dz], { size: s, turn: dx * 3, lean: 0, y: 0.45 - high(BX + dx, BZ + dz) });
  for (const [dx, dz] of [[-0.35, 1.45], [0.4, 1.6], [1.6, 0.25], [-1.6, -0.1]]) L.add(bloom, [BX + dx, BZ + dz], { lean: 0, y: 0.45 - high(BX + dx, BZ + dz) });
  for (const [dx, dz] of [[-0.55, 0.9], [0.6, -0.9]]) L.add(lamp, [BX + dx, BZ + dz], { lean: 0, y: 0.45 - high(BX + dx, BZ + dz) });
  // The dish beside it.
  const dish = new Part("House", "wobble").add(can(0.1, 0.9, 0.03), steel, [0, 0.45, 0]).add(lathe([[0, 0], [0.5, 0.08, 0.3], [0.95, 0.4, 0.05], [0.88, 0.45, 0.05], [0.45, 0.18, 0.3], [0, 0.12]]), white, [0, 0.95, 0], [48, 0, 0]).add(ball(0.1), C.red, [0, 1.57, 0.7]);
  L.add(dish, [11, -5.4], { turn: -0.5, lean: 0 });
  // Small round huts further out, with warm windows.
  const hut = new Part("House", "press").add(lathe([[0, 0], [1.3, 0], [1.3, 0.5, 0.3], [0.9, 1.15, 0.6], [0, 1.4]]), white).add(ring(1.34, 1.24, 0.14, 0.04), C.teal, [0, 0.5, 0]);
  for (const a of [-0.6, 0, 0.6]) hut.add(ball(0.2), lit, [sin(a) * 1.16, 0.82, cos(a) * 1.16], [0, (a * 180) / PI, 0], [1, 1, 0.4]);
  L.add(hut, [13.4, -12.4], { turn: -0.6, lean: 0 }); L.add(hut, [-13.6, -13], { size: 1.2, turn: 0.6, lean: 0 });
  // A mast with lamps, and sun panels.
  const mast = new Part("Tower", "wobble").add(can(0.09, 3.6, 0.02), steel, [0, 1.8, 0]).add(ball(0.22), C.red, [0, 3.75, 0]).add(can(0.5, 0.18, 0.05), navy, [0, 0.09, 0]);
  for (const y of [2.6, 3.1]) mast.add(box(0.9, 0.07, 0.07, 0.03, 1), steel, [0, y, 0]).pair(ball(0.09), lit, [0.45, y, 0]);
  L.add(mast, [3.8, -11], { lean: 0 });
  const sun = new Part("House", "wobble").add(can(0.1, 1.3, 0.02), steel, [0, 0.65, 0]).add(box(2.1, 1.15, 0.1, 0.03, 1), steel, [0, 1.6, 0], [-26, 0, 0]);
  for (let i = 0; i < 6; i++) sun.add(box(0.6, 0.45, 0.05, 0.015, 1), panel, [-0.66 + (i % 3) * 0.66, 1.86 - Math.floor(i / 3) * 0.5, -0.06 + Math.floor(i / 3) * 0.24], [-26, 0, 0]);
  L.add(sun, [-10.4, -7.6], { turn: 0.5, lean: 0 }); L.add(sun, [1.6, -10.4], { turn: -0.2, lean: 0 });
  // The rocket's pad.
  const pad = new Part("Rocket", "press").add(can(1.85, 0.3, 0.06), navy, [0, 0.15, 0]).add(ring(1.9, 1.55, 0.12, 0.04), C.orange, [0, 0.33, 0]).add(box(0.16, 3.4, 0.16, 0.03, 1), steel, [-1.55, 1.7, -0.5]);
  for (let i = 1; i < 6; i++) pad.add(box(0.6, 0.07, 0.07, 0.03, 1), C.red, [-1.3, i * 0.56, -0.5]);
  L.add(pad, [RX, RZ], { lean: 0 });
  // The two flags' poles.
  L.add(new Part("Flag", "wobble").add(can(0.07, 3.3, 0.02), steel, [0, 1.65, 0]).add(ball(0.14), C.yellow, [0, 3.36, 0]).add(can(0.3, 0.16, 0.04), rock, [0, 0.08, 0]), [FX, FZ], { lean: 0 });
  L.add(new Part("Flag", "wobble").add(can(0.045, 1.5, 0.01), steel, [0, 0.75, 0]).add(ball(0.09), lit, [0, 1.54, 0]).add(can(0.2, 0.1, 0.03), rock, [0, 0.05, 0]), [PX, PZ], { lean: 0 });
  // The springboard's rim: an orange and cream ring with little lamps.
  for (let i = 0; i < 16; i++) L.floor.add(ring(1.95, 1.45, 0.26, 0.06, 3, 1 / 16, i / 16), i % 2 ? C.orange : C.cream, [SX, 0.1, SZ]);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.8; L.floor.add(can(0.1, 0.55, 0.02), navy, [SX + sin(a) * 1.85, 0.3, SZ + cos(a) * 1.85]).add(ball(0.16), lit, [SX + sin(a) * 1.85, 0.68, SZ + cos(a) * 1.85]); }
  L.floor.add(plate(star(0.34, 0.16, 0.04), 0.06, 0.02), C.yellow, [SX, 0.04, SZ + 2.35], [-90, 0, 0]);
  const out = L.shapes();
  coarse(was);
  return out;
}
