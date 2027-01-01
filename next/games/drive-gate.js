/* The gate to another place: a big round frame, and in it the sky, the ground and one thing from over there. Nobody has to read where it goes.
   const door = gate("ice", solidMaterial, size);  door.open() all its lamps run; door.step(dt, time) */
import { Color, Group, Mesh } from "../engine/three.js";
import { Part, ball, bend, box, can, plate, ring, sheet, star } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";
import { Spring, clamp } from "../engine/move.js";
const of = (hex, how) => ({ ...like(C.white, hex), ...how });
const P = { frame: of("#ff9b1f", { r: 0.35 }), cream: of("#fff0d4", { r: 0.45 }), bolt: of("#e9edf0", { r: 0.25, m: 1 }), snow: of("#ffffff", { r: 0.6, g: 0.12 }), far: of("#b9dcee", { r: 0.6, g: 0.12 }), ice: of("#9fd9f2", { r: 0.25 }), dark: of("#1f3f66", { r: 0.5 }), fir: of("#2c7a68", { r: 0.7 }), sand: of("#f1d195", { r: 0.85, g: 0.12 }), leaf: of("#2fa35c", { r: 0.55, g: 0.12 }), bark: of("#9a6a3c", { r: 0.8, g: 0.12 }), sun: of("#ffd23c", { r: 0.4, g: 0.7 }), sea: of("#2fb4c8", { r: 0.2, g: 0.12 }), ink: of("#14202c", { r: 0.4 }), red: of("#f0402a", { r: 0.25, g: 0.12 }), stem: of("#1f7a4a", { r: 0.6, g: 0.12 }), dino: of("#58b947", { r: 0.45, g: 0.12 }), belly: of("#f4efb0", { r: 0.5, g: 0.12 }), lava: of("#ff6a2b", { r: 0.4, g: 0.8 }), rock: of("#7a5a4a", { r: 0.8, g: 0.12 }), moon: of("#d9d6e6", { r: 0.8, g: 0.12 }), crater: of("#aaa6c2", { r: 0.8, g: 0.12 }), wall: of("#fff0d4", { r: 0.5, g: 0.12 }), roof: of("#e23a24", { r: 0.35, g: 0.12 }), door: of("#9a6a3c", { r: 0.6, g: 0.12 }), grass: of("#7cbf5a", { r: 0.8, g: 0.12 }), beak: of("#ff9b1f", { r: 0.5 }) };
const R = 2.05, SKY = { ice: ["#12386e", "#7fb8cf"], beach: ["#4fb0e8", "#fdeccb"], jungle: ["#f7c66a", "#cfe9a6"], moon: ["#0b1030", "#2b2f6b"], home: ["#4fb0e8", "#fdeccb"] };
/** The places a gate can show. */
export const KNOWN = Object.keys(SKY);
export function gate(to, S, big = 1) {
  const group = new Group();
  // The frame: a thick ring half a step in the ground, twelve lamps around it.
  const f = new Part("Gate").add(ring(R + 0.36, R, 0.62, 0.09), P.frame, [0, R - 0.12, 0], [90, 0, 0]).add(ring(R + 0.12, R - 0.04, 0.74, 0.04), P.cream, [0, R - 0.12, 0], [90, 0, 0]).pair(box(0.62, 0.5, 1.1, 0.12), P.cream, [1.5, 0.2, 0]);
  const lamps = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26, y = R - 0.12 + Math.sin(a) * (R + 0.24); if (y > 0.3) lamps.push([Math.cos(a) * (R + 0.24), y, 0.33]); }
  // The lamps are the last points of the frame's own mesh: one draw, and no program of their own on the graphics card (tests/next-paints.mjs).
  const bulbs = new Part("Gate"); for (const at of lamps) bulbs.add(ball(0.09), P.sun, at);
  // The other world, a little picture that stands behind the frame.
  const low = new Color(SKY[to][1]), high = new Color(SKY[to][0]), k = new Color(), W = R * 0.99;
  f.add(sheet(24, 8, (u, v) => { const x = (u * 2 - 1) * W, y = (v * 2 - 1) * Math.sqrt(Math.max(0, W * W - x * x)); return [x, R - 0.12 + y, -0.26]; }, (x, y) => k.copy(low).lerp(high, clamp((y - R + 0.12) / R * 0.7 + 0.4)).toArray()), of("#ffffff", { r: 1, g: 0.55 }), undefined, undefined, undefined, true);
  const scene = new Part("Gate"), put = (p, at = [0, 0, 0], size = 1) => scene.join(p, at, [0, 0, 0], size); // All of it one mesh.
  // A piece of ground that fills the lower part of the circle, with a soft line on top.
  const C = R - 0.12, land = (h, wave, paint, z) => { const r = R - 0.03, X = Math.sqrt(r * r - (h - C) ** 2), line = [], n = 16; for (let i = 0; i <= n; i++) { const x = X - (2 * X * i) / n; line.push([x, h + wave(x) * Math.min(1, (X - Math.abs(x)) * 2.5), 0]); } const from = Math.atan2(h - C, -X), to = Math.atan2(h - C, X); for (let i = 1; i < 18; i++) { const k = from + Math.PI * 2 * (from > to ? 0 : 1) + ((to - from) * i) / 18; line.push([Math.cos(k) * r, C + Math.sin(k) * r, 0]); } put(new Part().add(plate(line, 0.05, 0.012), paint, [0, 0, z])); };
  if (to === "ice") {
    land(1.55, (x) => 0.32 * Math.sin(x * 1.5 + 0.6), P.far, -0.08); land(1.02, (x) => 0.16 * Math.sin(x * 1.9 + 2), P.snow, 0);
    const fir = () => { const p = new Part().add(can(0.07, 0.4, 0.01), P.bark, [0, 0.12, 0]); for (const [y, r, h] of [[0.5, 0.46, 0.6], [0.85, 0.36, 0.5], [1.16, 0.25, 0.42]]) p.add(can(r, h, 0.02, undefined, 0.05), P.fir, [0, y, 0], [0, 0, 0], [1, 1, 0.3]); return p.add(ball(0.12), P.snow, [0, 1.36, 0], [0, 0, 0], [0.8, 0.7, 0.4]); };
    put(fir(), [-1.12, 1.0, 0.03]); put(fir(), [-0.45, 1.12, -0.03], 0.75);
    put(new Part().add(ball(0.42), P.ink, [0, 0.5, 0], [0, 0, 0], [0.8, 1.15, 0.45]).add(ball(0.34), P.snow, [0, 0.44, 0.09], [0, 0, 0], [0.8, 1.1, 0.4]).pair(ball(0.06), P.snow, [0.12, 0.79, 0.17]).pair(ball(0.035), P.ink, [0.12, 0.79, 0.225]).add(can(0.08, 0.16, 0.01, undefined, 0.01), P.beak, [0, 0.67, 0.24], [90, 0, 0]).pair(ball(0.12), P.beak, [0.16, 0.02, 0.1], [0, 0, 0], [1, 0.4, 1.3]), [0.72, 0.72, 0.08], 1.35);
  } else if (to === "home") {
    // His own house: a red roof, a chimney, a lit window, the door open. Nobody has to read that this is home.
    land(1.45, (x) => 0.2 * Math.sin(x * 1.3 + 1.2), P.leaf, -0.08); land(1.0, (x) => 0.1 * Math.sin(x * 1.5 + 0.4), P.grass, 0);
    const h = new Part().add(box(1.9, 1.25, 0.2, 0.05), P.wall, [0, 0.62, 0]).add(plate([[-1.25, 0, 0.08], [1.25, 0, 0.08], [0.55, 0.95, 0.08], [-0.55, 0.95, 0.08]], 0.32, 0.05), P.roof, [0, 1.2, 0]).add(box(0.3, 0.6, 0.2, 0.05), P.roof, [0.55, 2.2, -0.05]).add(plate([[-0.3, 0, 0.02], [0.3, 0, 0.02], [0.3, 0.62, 0.3], [-0.3, 0.62, 0.3]], 0.06, 0.02), P.door, [-0.42, 0.02, 0.1]).add(ball(0.05), P.sun, [-0.24, 0.42, 0.17]).add(box(0.62, 0.56, 0.08, 0.05), P.sun, [0.45, 0.72, 0.08]).add(box(0.06, 0.56, 0.05, 0.01), P.wall, [0.45, 0.72, 0.14]).add(box(0.62, 0.06, 0.05, 0.01), P.wall, [0.45, 0.72, 0.14]);
    put(h, [0.05, 0.92, 0.05], 1.02); for (const [x, y, k] of [[0.95, 3.35, 0.2], [1.15, 3.58, 0.15]]) put(new Part().add(ball(k), P.snow, [0, 0, 0], [0, 0, 0], [1, 1, 0.4]), [x * 0.6, y, 0]);
  } else if (to === "jungle") {
    // A smoking mountain, big leaves, and a little dinosaur that looks round the corner.
    land(1.5, () => 0, P.stem, -0.09); put(new Part().add(plate([[-1.1, 0, 0.1], [1.1, 0, 0.1], [0.32, 1.35, 0.06], [-0.32, 1.35, 0.06]], 0.08, 0.02), P.rock).add(plate([[-0.34, 1.28, 0.05], [0.34, 1.28, 0.05], [0.22, 1.42, 0.05], [0.16, 1.02, 0.05], [0.02, 1.22, 0.05], [-0.1, 0.86, 0.05], [-0.2, 1.4, 0.05]].reverse(), 0.06, 0.01), P.lava, [0, 0, 0.05]), [-0.55, 1.35, -0.12]); land(1.0, (x) => 0.14 * Math.sin(x * 1.7), P.leaf, 0);
    const d = new Part().add(ball(0.42), P.dino, [0, 0.62, 0], [0, 0, 24], [1.1, 0.85, 0.5]).add(ball(0.28), P.belly, [0.12, 0.55, 0.12], [0, 0, 24], [1, 0.8, 0.4]).add(ball(0.17), P.dino, [0.3, 1.0, 0], [0, 0, -14], [0.9, 2, 0.8]).add(ball(0.27), P.dino, [0.45, 1.42, 0], [0, 0, 0], [1.25, 0.85, 0.7]).add(ball(0.06), P.snow, [0.5, 1.5, 0.18]).add(ball(0.035), P.ink, [0.53, 1.5, 0.23]).pair(can(0.1, 0.42, 0.03), P.dino, [0.2, 0.18, 0.05]).add(ball(0.2), P.dino, [-0.55, 0.55, 0], [0, 0, 30], [2, 0.6, 0.5]); for (const [x, y] of [[-0.1, 1.02], [0.1, 1.2], [-0.32, 0.86]]) d.add(can(0.09, 0.2, 0.01, undefined, 0.01), P.lava, [x, y, 0], [0, 0, 24]);
    put(d, [0.55, 0.92, 0.08], 1.1); const leaf = new Part(); for (const a of [-38, -8, 26]) leaf.add(plate([[0, 0, 0.02], [0.24, 0.55, 0.2], [0, 1.25, 0.03], [-0.24, 0.55, 0.2]], 0.04, 0.015), P.stem, [0, 0, 0], [0, 0, a]); put(leaf, [-1.15, 0.86, 0.12], 1.05);
  } else if (to === "moon") {
    // The blue earth in the black sky, a flag, a small rocket.
    put(new Part().add(ball(0.5), P.sea, [0, 0, 0], [0, 0, 0], [1, 1, 0.3]).add(ball(0.24), P.leaf, [-0.12, 0.14, 0.09], [0, 0, 20], [1.2, 0.8, 0.4]).add(ball(0.17), P.leaf, [0.2, -0.18, 0.1], [0, 0, -30], [1, 0.8, 0.4]), [-0.85, 2.85, -0.1]); for (const [x, y, k] of [[0.3, 3.4, 1], [1.2, 2.9, 0.8], [-1.55, 2.1, 0.7], [0.05, 2.5, 0.6], [1.55, 2.1, 0.7]]) put(new Part().add(ball(0.045), P.snow), [x, y, -0.1], k);
    land(1.3, (x) => 0.12 * Math.sin(x * 1.2 + 2), P.crater, -0.08); land(0.95, (x) => 0.1 * Math.sin(x * 1.6), P.moon, 0); put(new Part().add(ring(0.3, 0.2, 0.06, 0.02), P.crater, [0, 0, 0], [0, 0, 0], [1, 1, 0.5]), [-0.8, 1.0, 0.12]);
    const r = new Part().add(ball(0.3), P.snow, [0, 0.85, 0], [0, 0, 0], [1, 2.4, 0.8]).add(ball(0.24), P.red, [0, 1.32, 0], [0, 0, 0], [0.85, 1.1, 0.75]).add(can(0.11, 0.06, 0.02), P.sea, [0, 0.95, 0.23], [90, 0, 0]).pair(plate([[0, 0, 0.04], [0.34, -0.3, 0.06], [0.3, 0.1, 0.06], [0, 0.42, 0.04]], 0.08, 0.02), P.red, [0.2, 0.42, 0]); put(r, [0.75, 0.82, 0.05], 1.15);
  } else {
    land(1.5, () => 0, P.sea, -0.08); land(1.0, (x) => 0.12 * Math.sin(x * 1.6 + 1), P.sand, 0);
    const palm = new Part().add(bend(can(0.11, 1.9, 0.02, undefined, 0.07), ([x, y, z]) => [x + (y + 0.95) ** 2 * 0.13, y, z]), P.bark, [0, 0.95, 0]); for (let i = 0; i < 7; i++) palm.add(bend(ball(0.5), ([x, y, z]) => [x + 0.5, y * 0.14 - (x + 0.5) ** 2 * 0.45, z * 0.34]), P.leaf, [0.47, 1.93, 0], [0, (i / 7) * 360, 0], [1, 1, 1]);
    put(palm, [-0.85, 0.8, 0.04], [1.15, 1.15, 0.45]); put(new Part().add(plate(star(0.4, 0.29, 0.05, 11), 0.06, 0.02), P.sun), [0.95, 2.75, 0]);
  }
  f.join(scene, [0, 0, -0.12]); f.join(bulbs);
  const still = new Mesh(f.build(), S); still.userData.name = "Gate";
  const dots = still.geometry.attributes.position, many = bulbs.pieces.reduce((n, p) => n + p.shape.attributes.position.count, 0) * 3, from = dots.array.length - many, rest = dots.array.slice(from), each = many / lamps.length; still.castShadow = still.receiveShadow = true; group.add(still);
  const wake = new Spring(0, 2.2, 0.35); let on = 0; group.scale.setScalar(big);
  return { group, open() { on = 1.4; wake.kick(3); }, step(dt, time) { on -= dt; const w = wake.step(dt); lamps.forEach(([x, y, z], i) => { const k = 0.75 + 0.5 * Math.max(0, Math.sin(time * (on > 0 ? 14 : 2.6) - i * 0.52)); for (let j = i * each; j < (i + 1) * each; j += 3) { dots.array[from + j] = x + (rest[j] - x) * k; dots.array[from + j + 1] = y + (rest[j + 1] - y) * k; dots.array[from + j + 2] = z + (rest[j + 2] - z) * k; } }); dots.clearUpdateRanges(); dots.addUpdateRange(from, many); dots.needsUpdate = true; group.scale.setScalar(big * (1 + w * 0.03)); } };
}
