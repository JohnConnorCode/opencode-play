/* The beach's land, made beside the page (engine/forge.js: bake): dunes, the sea, a pier, a lighthouse on its rocks, huts, palms, and what lies about.
   Front is +z, the sea is at -z. What moves and what he plays with is in beach.js. */
import { C, like, tone } from "../engine/colors.js";
import { Part, ball, box, can, coarse, lathe, plate, ring, sheet, star, tinted, tube } from "../engine/shape.js";
import { clamp, ease, mix, ramp } from "../engine/move.js";
import { Scenery } from "../engine/scenery.js";
import { chance, log, reeds, stone, tree, tuft } from "../engine/nature.js";
import { boat, crate, house, lighthouse } from "../engine/town.js";
import { hill, island } from "../engine/heights.js";

const { sin, hypot, max, min, PI } = Math;
export const SEA = -0.12, smooth = (x, a, b) => ease.inOut(ramp(x, a, b));
// Where the water begins. To the left the land runs far out, for the huts to stand on.
export const shore = (x) => -8.5 + 0.4 * sin(x * 0.42) - clamp((-8.5 - x) * 2.2, 0, 15) - clamp((x - 15) * 0.8, 0, 7);
// The ground: flat where he plays, a slope into the sea, dunes all around.
export function high(x, z) {
  const d = z - shore(x);
  if (d < 2.6) return max(-1.3, (d - 2.6) * 0.05) + (d > -3 ? 0 : -0.2);
  const out = smooth(hypot(x, max(z, 0) * 0.85, min(z, 0) * 0.3), 10.2, 16);
  return out ? out * smooth(d, 2.6, 7) * (z > 7 ? 0.45 : 1) * (1.1 + 0.8 * sin(x * 0.47 + 1) * sin(z * 0.41 + 2) + 0.35 * sin(x * 1.1 + z * 0.8)) : 0;
}

const WET = tone("#b9844a", C.sand), BED = tone("#4f9a86", C.sand), PALE = tone("#ffe6b0", C.sand), WARM = tone("#e3ad62", C.sand), TEAL = tone("#38d6c4", C.water), DEEP = tone("#1467b4", C.water);
const blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), ONE = [1, 1, 1];

// The colour of the sand at a point, for the ground and for what has to fade into it.
function skin(x, z, y = 0) {
    const d = z - shore(x), ripple = 0.035 * sin(z * 4.2 + sin(x * 0.9) * 2) * smooth(hypot(x, z), 3, 8);
    let c = blend(ONE, PALE, clamp(sin(x * 0.31 + 2) * sin(z * 0.37) * 1.4 + y * 0.45));
    c = blend(c, WARM, clamp(sin(x * 0.17 + z * 0.23 + 1) * 1.5 - 0.7));
    c = blend(blend(c, WET, 1 - smooth(d, 1.4, 2.6)), BED, smooth(-d, 0.3, 3));
    // A band of damp sand before him, with the pool in it.
    const mid = 4.7 + 0.55 * sin(x * 0.6);
    c = blend(c, WET, clamp(1.4 - Math.abs(z - mid) / 1.1) * (1 - smooth(Math.abs(x), 4.4, 6.8)) * (0.55 + 0.25 * sin((z - mid) * 4 + sin(x * 2.3))));
    const grain = 0.04 * sin(x * 1.3 + z * 0.7) * sin(z * 1.1 - x * 0.5);
    return c.map((v) => v * (1 + ripple + grain));
}

export function land() {
  const was = coarse(0.5); // Seen from a few steps away: nobody can tell, and it is far lighter.
  const L = new Scenery(null, { hills: high }), r = chance(7);
  L.ground({ x: [-36, 36], z: [-28, 17], cell: 1.35, grow: 0.3, paint: C.sand, tint: skin });
  // The sea, out to the horizon: turquoise where it is shallow, deep blue beyond, white where it meets the sand.
  L.floor.add(sheet(64, 14, (u, v) => { const x = mix(-46, 46, u); return [x, SEA, mix(shore(x) + 1, -62, v * v)]; }, (x, _, z) => { const d = shore(x) - z; return blend(blend(TEAL, ONE, smooth(d, 0.5, 6)), DEEP, smooth(d, 5, 22)); }),
    { ...C.water, sway: (x, _, z) => clamp(1 - (shore(x) - z) / 1.5) });

  // The pool before him: round water, a thin line of foam, and a soft lip of wet sand that fades into the dry.
  const PX0 = 1.4, PZ0 = 4.2, lip = lathe([[1.85, -0.04], [1.55, 0.025, 0.2], [1.22, 0.085, 0.15], [1.05, 0.07, 0.07], [0.94, -0.06]]);
  L.floor.add(tinted(lip, (x, _, z) => blend(WET, skin(PX0 + x, PZ0 + z), smooth(hypot(x, z), 1.15, 1.65))), C.sand, [PX0, 0, PZ0]);
  L.floor.add(tinted(lathe([[1.02, 0.03], [0.82, 0.032], [0.55, 0.034], [0, 0.036]]), (x, _, z) => blend(ONE, TEAL, smooth(hypot(x, z), 0.45, 0.98))), C.water, [PX0, 0, PZ0]);
  L.floor.add(lathe([[1.04, 0.024], [0.99, 0.048, 0.03], [0.93, 0.03]]), C.foam, [PX0, 0, PZ0]);
  const at = (x, z, y = 0) => ({ y: y - high(x, z), lean: 0 }); // y: how high above the flat sand, whatever lies under it.
  // ---------- the lighthouse on its rocks: the thing to want to go to ----------
  for (const [x, z, s, y] of [[5.6, -15.5, 4.2, -0.5], [3.9, -14.7, 2.3, -0.4], [7.6, -15, 2.6, -0.4], [6.4, -13.9, 1.5, -0.3], [4.6, -17, 2.4, -0.4]]) L.add(stone({ seed: Math.round(x * 7), moss: false }), [x, z], { size: s, turn: x * 3, ...at(x, z, y) });
  L.add(lighthouse(), [5.5, -15.6], { size: 0.72, turn: -0.3, ...at(5.5, -15.6, 0.95) });
  // ---------- the pier ----------
  const PX = -5.6, pier = new Part("Bridge");
  for (let i = 0; i < 15; i++) pier.add(box(2 + r.in(-0.08, 0.08), 0.14, 0.56, 0.04, 1), i % 3 === 1 ? C.paleposts : C.plank, [PX + r.in(-0.04, 0.04), 0.55, -7 - i * 0.62], [0, r.in(-1.2, 1.2), 0]);
  for (const s of [-1, 1]) {
    pier.add(box(0.16, 0.22, 9.2, 0.04, 1), C.darkwood, [PX + s * 0.72, 0.38, -11.3]);
    for (let i = 0; i < 5; i++) {
      const z = -7.1 - i * 2.2, x = PX + s * 1.06, tall = i === 4 ? 1.9 : 1.4;
      pier.add(can(0.16, tall + 1.2, 0.02), C.post, [x, tall / 2 - 0.6, z]).add(can(0.2, 0.13, 0), C.white, [x, tall + 0.03, z]);
      if (i < 4) pier.add(tube([[x, tall - 0.2, z], [x, tall - 0.5, z - 1.1], [x, (i === 3 ? 1.9 : 1.4) - 0.2, z - 2.2]], 0.045, 0.045, { smooth: 3, caps: false }), like(C.sand, "#e8d29c"));
    }
  }
  pier.thing({ name: "Ring" }, () => { const p = [PX + 1.12, 1.15, -15.9]; pier.add(ring(0.42, 0.22, 0.16, 0.07), C.red, p, [90, 0, 0]); for (let i = 0; i < 4; i++) pier.add(ring(0.43, 0.215, 0.18, 0.07, 3, 0.09, i / 4), C.white, p, [90, 0, 0]); });
  L.add(pier, [0, 0], at(0, 0));
  L.add(crate({ size: 0.75, seed: 1 }), [PX - 0.4, -14], { turn: 0.3, ...at(PX - 0.4, -14, 0.62) });
  // A boat tied up beside it.
  L.add(boat({ color: "yellow", size: 1.8 }), [-3.3, -12.6], { turn: 1.2, ...at(-3.3, -12.6, SEA + 0.3) });
  // ---------- huts on the far point ----------
  for (const [x, z, wall, roof, t] of [[-10.2, -10, "teal", "red", 0.5], [-12.8, -12, "yellow", "teal", 0.4], [-15.6, -13.6, "rose", "navy", 0.6]]) L.add(house({ seed: Math.round(-x), floors: 1, wide: 2.1, wall, roof, far: true }), [x, z], { turn: t, size: 0.85, name: "Hut", lean: 0 });
  // ---------- palms ----------
  for (const [x, z, s, turn] of [[-10.2, -3.6, 1.55, 0.4], [10.8, -3.2, 1.65, 3.4], [-8.4, -7, 1.35, 5.6], [8.2, -7.2, 1.5, 2.9]]) L.add(tree({ kind: "palm", seed: Math.round(x * 3 + 40), far: z < -6 }), [x, z], { size: s, turn, lean: 0 });
  for (const [x, z, s] of [[-16, -4, 1.8], [15, -6, 1.6], [-12, -0.4, 1.3], [13.5, -1, 1.3]]) L.add(tree({ kind: "palm", seed: Math.round(x + 30), far: true }), [x, z], { size: s, turn: x, lean: 0 });
  // ---------- far out: an island, headlands ----------
  L.add(island({ seed: 3, r: 3, kind: "palm" }), [-2.4, -22], at(-2.4, -22, SEA));
  L.add(island({ seed: 5, r: 2, kind: "rocks", far: true }), [11, -19], at(11, -19, SEA));
  L.add(hill({ seed: 4, r: 7, high: 3.6, woods: 8, far: true }), [17, -25], at(17, -25, -0.3)).add(hill({ seed: 9, r: 8, high: 3, woods: 9, far: true }), [-19, -28], at(-19, -28, -0.3));
  // ---------- rocks in the shallows ----------
  for (const [x, z, s] of [[-7.6, -8.6, 1.4], [-8.7, -7.9, 0.8], [9.2, -9.6, 1.7], [10.4, -9, 1], [12.5, -13, 1.4], [1.6, -12.8, 0.7]]) L.add(stone({ seed: Math.round(x * 5 + 60), moss: false }), [x, z], { size: s, turn: x, ...at(x, z, max(high(x, z), SEA) - 0.1) });

  // ---------- beside the field ----------
  const umbrella = new Part("Umbrella"); // Orange and white, leaning to the sea.
  for (let i = 0; i < 8; i++) umbrella.add(lathe([[0, 0.34], [1.55, -0.12], [1.62, -0.1, 0.02], [1.15, 0.3, 0.5], [0, 0.62]], 4, 0.125), i % 2 ? C.white : C.orange, [0, 2, 0], [0, i * 45, 0]);
  umbrella.add(ball(0.12), C.teal, [0, 2.68, 0]).add(can(0.06, 2.6, 0.02), C.white, [0, 0.9, 0]);
  L.add(umbrella, [-8.7, 0.3], { turn: 0.4, size: 0.9 });
  const rug = new Part("Rug"); for (let i = 0; i < 6; i++) rug.add(box(0.4, 0.06, 2.2, 0.025, 1), i % 2 ? C.linen : like(C.felt, "#12918b"), [i * 0.38 - 0.95, 0.04, 0]);
  L.add(rug, [-7.9, 1.3], { turn: -0.25 });
  const tub = new Part("Tub");
  tub.add(lathe([[0, 0.05], [0.42, 0.05, 0.04], [0.58, 0.9, 0.03], [0.66, 0.92, 0.03], [0.64, 1.0, 0.03], [0.52, 0.97], [0.48, 0.55], [0, 0.55]]), C.red).add(can(0.5, 0.06, 0.02), like(C.sand, "#e0b473"), [0, 0.8, 0]).add(ring(0.66, 0.6, 0.07, 0.025, undefined, 0.5, 0.25), C.yellow, [-0.09, 0.95, 0], [0, 0, 92]);
  tub.add(box(0.16, 1.1, 0.13, 0.05), C.yellow, [-0.95, 0.55, 0.5], [-24, -20, 22]).add(plate([[-0.3, -0.62, 0.22], [0.3, -0.62, 0.22], [0.26, 0, 0.05], [-0.26, 0, 0.05]], 0.09, 0.03, { steps: 2, rim: 1 }), C.teal, [-0.72, 0.62, 0.62], [-24, -20, 22]);
  L.add(tub, [7.9, 3], {});
  for (const [x, z, s, paint] of [[8.4, 6, 0.55, C.orange], [-7.6, -4.9, 0.42, C.red]]) {
    const p = new Part("Star", "press").add(plate(star(s, s * 0.45, s * 0.16), 0.14, 0.065, { steps: 2, rim: 1, back: false }), paint, [0, 0.07, 0], [-90, 0, 0]);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; p.add(ball(0.045), C.cream, [-sin(a) * s * 0.45, 0.16, -Math.cos(a) * s * 0.45]); }
    L.add(p.add(ball(0.07), C.cream, [0, 0.16, 0]), [x, z], { turn: s * 9 });
  }
  L.add(log({ seed: 1, long: 2.2 }), [10.2, 1.2], { turn: -0.6, size: 0.85, name: "Log" }).add(log({ seed: 3, long: 1.4 }), [-7.4, 7.6], { turn: 1.1, size: 0.75, name: "Log" });
  for (const [x, z, s] of [[-9.6, 4.4, 0.8], [-10.4, 5, 0.45], [9.8, -0.4, 0.55], [11.8, 4.6, 0.9], [-12.6, -5.4, 1]]) L.add(stone({ seed: Math.round(x + 20), moss: false }), [x, z], { size: s, turn: x });
  // Dune grass, reeds by the water, shells and pebbles in the sand.
  const tufts = []; for (let k = 0; tufts.length < 20 && k < 900; k++) { const x = r.in(-20, 20), z = r.in(-8, 14); if (hypot(x, z * 0.9) > 9.8 && z - shore(x) > 2.2) tufts.push([x, z, r.in(1.1, 2.2), r.in(0, 6)]); }
  const grass = tuft({ seed: 2 }); for (const [x, z, s, turn] of tufts) L.add(grass, [x, z], { size: s * 1.2, turn });
  for (const [x, z] of [[-9.6, -8.6], [-11, -9.8], [13.2, -6.4], [14.4, -7]]) L.add(reeds({ seed: Math.round(x + 30) }), [x, z], { size: 1.3, turn: x });
  const shell = new Part("Shell").add(ball(0.15), like(C.cream, "#ffd9c4"), [0, 0.03, 0], [0, 0, 0], [1, 0.45, 0.85]).add(ball(0.08), C.pink, [0, 0.04, -0.1], [0, 0, 0], [1.2, 0.5, 0.7]);
  const pebble = new Part("Rock").add(ball(0.1), C.stone, [0, 0.02, 0], [0, 0, 0], [1.2, 0.6, 0.9]);
  const strewn = (n, far) => { const out = []; for (let k = 0; out.length < n && k < 600; k++) { const x = r.in(-11, 11), z = r.in(-6, 13); if (hypot(x, z - 0.5) > far && z - shore(x) > 1.4) out.push([x, z, r.in(0.7, 1.4), r.in(0, 6)]); } return out; };
  for (const [part, spots] of [[shell, strewn(7, 4.8)], [pebble, strewn(6, 5.5)]]) for (const [x, z, s, turn] of spots) L.add(part, [x, z], { size: s, turn });
  // Nearer, very small: shells, pebbles and little starfish, so that no stretch of sand is bare.
  const little = new Part("Star").add(plate(star(0.17, 0.08, 0.04), 0.06, 0.028, { steps: 2, rim: 1, back: false }), C.orange, [0, 0.025, 0], [-90, 0, 0]).add(ball(0.03), C.cream, [0, 0.06, 0]);
  const free = (x, z) => hypot(x, z - 0.3) > 2 && hypot(x - PX0, z - PZ0) > 2.1 && !(Math.abs(x) > 4.6 && z < 0.6) && hypot(x + 2.6, z - 4.1) > 1.3;
  const near = []; for (let k = 0; near.length < 24 && k < 900; k++) { const x = r.in(-6.8, 6.8), z = r.in(-5.6, 7.4); if (free(x, z) && near.every(([a, b]) => hypot(a - x, b - z) > 1.3)) near.push([x, z]); }
  near.forEach(([x, z], i) => L.add([shell, pebble, shell, pebble, little][i % 5], [x, z], { size: 0.55 + (i % 4) * 0.12, turn: i * 2.1 }));
  // A bird has walked here, and the wind has drawn ripples.
  for (let i = 0; i < 13; i++) {
    const x = -4.6 + i * 0.27 + sin(i * 0.7) * 0.2, z = 1.2 - i * 0.33 + (i % 2) * 0.22, a = 0.7 + sin(i * 0.5) * 0.3;
    for (const toe of [-0.6, 0, 0.6]) L.floor.add(tube([[x, 0.006, z], [x + sin(a + toe) * 0.11, 0.006, z - Math.cos(a + toe) * 0.11]], 0.016, 0.008, { smooth: 1 }), like(C.sand, "#c29252"));
  }
  for (const [x, z, turn] of [[3.4, 1.2, 0.2], [3.8, 1.75, 0.15], [-3.4, -3.4, -0.3], [-3, -2.9, -0.25], [2.6, -4.4, 0.1], [3.2, -3.9, 0.12], [-1.4, 6.2, -0.1], [4.6, 3.4, 0.4]]) {
    const c = Math.cos(turn), n = sin(turn);
    L.floor.add(tube([-0.8, -0.4, 0, 0.4, 0.8].map((u) => [x + u * c, -0.012, z + u * n + u * u * 0.22]), 0.012, 0.012, { smooth: 3 }), like(C.sand, "#ffe0a0"));
    L.floor.add(tube([-0.45, 0, 0.45].map((u) => [x + u * c, -0.004, z + u * n + u * u * 0.22]), 0.035, 0.035, { smooth: 4, caps: true }), like(C.sand, "#f8d795"));
  }
  // Small crabs on the warm rocks.
  const crab = new Part("Crab", "hop").add(ball(0.22), C.red, [0, 0.16, 0], [0, 0, 0], [1.2, 0.65, 0.9]);
  for (const s of [-1, 1]) {
    crab.add(ball(0.1), C.red, [s * 0.34, 0.25, 0.14]).add(ball(0.06), C.white, [s * 0.09, 0.36, 0.14]).add(ball(0.03), C.ink, [s * 0.09, 0.37, 0.19]);
    for (let i = 0; i < 3; i++) crab.add(tube([[s * 0.2, 0.16, 0.1 - i * 0.11], [s * 0.38, 0.14, 0.12 - i * 0.14], [s * 0.44, 0, 0.14 - i * 0.16]], 0.03, 0.02, { smooth: 3 }), C.red);
  }
  L.add(crab, [-7.7, -8.3], { turn: 0.5, size: 0.9, ...at(-7.7, -8.3, 0.55) }).add(crab, [9.3, 7.4], { turn: -0.6 });
  const out = L.shapes();
  coarse(was);
  return out;
}
