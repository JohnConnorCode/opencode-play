/* The ice's land, made beside the page (engine/forge.js: bake): a frozen lake with cracks one looks into, snow dunes, an igloo with a warm light,
   an arch of ice, a ship frozen in, snow firs and far mountains. Front is +z. What moves and what he plays with is in ice.js. */
import { Color, Euler, Quaternion, Vector3 } from "../engine/three.js";
import { C, like } from "../engine/colors.js";
import { SLOPE } from "../home/slope.js";
import { Part, ball, bend, box, can, coarse, disc, lathe, lump, plate, ring, sheet, tube } from "../engine/shape.js";
import { clamp, ease, mix, ramp } from "../engine/move.js";
import { Scenery } from "../engine/scenery.js";
import { chance, tree } from "../engine/nature.js";
import { boat } from "../engine/town.js";
import { mountain } from "../engine/heights.js";

const { sin, cos, hypot, atan2, PI } = Math, TAU = PI * 2;
export const smooth = (x, a, b) => ease.inOut(ramp(x, a, b));
export const SPOTS = [[-0.9, 4.4, 0.55], [0.6, 3.6, 0.35], [-1.4, 8, 0.45], [4.6, 6.9, 0.4], [-3.9, 8, 0.4], [1.2, 8.1, 0.3]];
export const CRACKS = [[0, 4], [-4, 2.8], [3.1, 7.2]], LAMP = [3.3, -10.9], IGLOO = [7.3, -10.6], HOLES = [[-5.4, 3.7], [5.3, 6.1], [-5.2, 6.8]], ARCH = { x: -5.3, z: -6.1, turn: 0.55 }, HALF = 2.85, SPRING = 3.0;
// How far the ice goes, all round; beyond it the snow banks and dunes.
export const shore = (a) => 10.4 + 0.55 * sin(a * 3 + 1) + 0.3 * sin(a * 7);
export function high(x, z) {
  const d = hypot(x, z) - shore(atan2(x, z));
  if (d < 0) return 0;
  const front = 1 - 0.6 * smooth(z, 6, 11);
  return (0.34 * smooth(d, 0, 0.9) * (1 - 0.4 * smooth(d, 1.4, 3)) + smooth(d, 1.5, 8) * (0.5 + 0.8 * sin(x * 0.42 + 1) * sin(z * 0.37 + 2) + 0.35 * sin(x * 1.1 - z * 0.7))) * front;
}

const linear = (hex) => new Color(hex).toArray(), blend = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp(k)));
const LAKE = linear("#4fb4dc"), RIM = linear("#9fe0f4"), DEEP = linear("#1d6fae"), FROST = linear("#eefaff"), SHADE = linear("#b9d6f6"), WARM = linear("#ffd9a0"), ONE = [1, 1, 1];
const ice = { ...like(C.white, "#ffffff"), r: 0.1 }, blue = { ...like(C.white, "#7fd0ee"), r: 0.08, g: 0.1 }, blue2 = { ...like(C.white, "#55b4e4"), r: 0.08, g: 0.1 }, brick = like(C.snow, "#eef9ff"), brick2 = like(C.snow, "#bfe4f8"), lit = { ...like(C.warm, "#ff9a3a"), g: 0.62 };

/* A crack one looks into: a pale broken lip, the blue wall going down, and the dark below. */
function crack(p, from, turn, long, wide, r) {
  let [x, z] = from, a = turn;
  const way = [[x, z]];
  for (let i = 0; i < 6; i++) { a += r.in(-0.6, 0.6); x += sin(a) * (long / 6); z += cos(a) * (long / 6); way.push([x, z]); }
  const strip = (w, y, shift, paint) => {
    const at = (i, s) => { const [ax, az] = way[Math.max(0, i - 1)], [bx, bz] = way[Math.min(6, i + 1)], l = hypot(bx - ax, bz - az) || 1, k = w * Math.max(0.04, sin((i / 6) * PI)) * (s - 0.5); return [way[i][0] + ((bz - az) / l) * k, y, way[i][1] - ((bx - ax) / l) * k - shift * sin((i / 6) * PI)]; };
    p.add(sheet(6, 1, (u, v) => at(Math.round(u * 6), v)), paint);
  };
  strip(wide * 1.5, 0.014, 0, like(C.snow, "#e4f8ff"));
  strip(wide, 0.017, 0, { ...like(C.white, "#2f8ec8"), r: 0.2 });
  strip(wide * 0.55, 0.02, wide * 0.14, { ...like(C.white, "#0a2c52"), r: 0.4 });
}

export function land() {
  const was = coarse(0.5); // Seen from a few steps away: nobody can tell, and it is far lighter.
  const under = (x, z) => (hypot(x, z) < shore(atan2(x, z)) - 0.2 ? -0.08 : high(x, z));
  const L = new Scenery(null, { hills: under }), r = chance(23);
  L.ground({ x: [-36, 36], z: [-30, 17], cell: 1.4, grow: 0.3, paint: C.snow, tint: (x, z, y) => {
    const glow = Math.max(Math.exp(-((x - LAMP[0]) ** 2 + (z - LAMP[1]) ** 2) / 4), Math.exp(-((x - IGLOO[0] + 1.6) ** 2 + (z - IGLOO[1] - 2.2) ** 2) / 4));
    return blend(blend(ONE, SHADE, 0.55 - y * 0.6 + 0.5 * sin(x * 0.5 + 1) * sin(z * 0.43)), WARM, glow);
  } });
  // The lake: deep blue with long level glints, pale at its rim. The sheet runs from the shore to the middle, so that its face is up.
  L.floor.add(sheet(96, 14, (u, v) => { const a = u * TAU, far = (shore(a) + 0.08) * (1 - v ** 1.35); return [sin(a) * far, 0.004, cos(a) * far]; }, (x, _, z) => {
    const out = hypot(x, z) / shore(atan2(x, z));
    let c = blend(LAKE, DEEP, smooth(sin(x * 0.5 + 2) * sin(z * 0.34 + 1) + 0.4 * sin(x * 1.1 + z * 0.9), 0.1, 1));
    c = blend(c, RIM, smooth(out, 0.35, 0.95));
    c = blend(c, FROST, smooth(sin(x * 0.55 + z * 2.3) * sin(x * 0.23 - 1), 0.72, 1) * 0.6 + smooth(out, 0.93, 1) * 0.7);
    return c;
  }), ice);
  // A soft bank of snow all round: it rises out of the ground, rounds over, and dips under the blue ice.
  const BANK = [[1.3, -0.12], [0.75, 0.05], [0.35, 0.22], [0, 0.3], [-0.35, 0.22], [-0.6, 0.09], [-0.78, -0.06]]; // [how far beyond the shore, how high]
  L.floor.add(sheet(160, BANK.length - 1, (u, v) => {
    const a = u * TAU, i = Math.round(v * (BANK.length - 1)), [off, y] = BANK[i], lumps = 0.5 + 0.3 * sin(a * 23) + 0.2 * sin(a * 37 + 2), far = shore(a) + off * (off < 0 ? 0.55 + lumps * 0.75 : 1), x = sin(a) * far, z = cos(a) * far;
    return [x, i === 0 ? under(x, z) - 0.1 : (i < 3 ? under(x, z) * (i === 1 ? 1 : 0.6) : 0) + y * (i > 1 && i < 6 ? 0.6 + lumps * 0.7 : 1), z];
  }, (x, y, z) => blend(ONE, SHADE, 0.34 - y * 0.6 + 0.3 * sin(x * 0.5 + 1) * sin(z * 0.43))), C.snow);
  // Deep cracks where he does not stand, and stars of thin ones where he may run over them.
  const flat = new Part("Ice");
  for (const [x, z, turn, long, wide] of [[-8.4, 1.6, 2.3, 4.4, 0.75], [6.2, -3.8, -0.5, 4.6, 0.8], [7.2, 3.6, 0.4, 3.6, 0.55], [-2.4, 9.2, 1.7, 3.4, 0.45], [-3.6, -5.2, 1.2, 3, 0.5]]) crack(flat, [x, z], turn, long, wide, r);
  for (const [x, z] of CRACKS) for (let arm = 0; arm < 5; arm++) {
    let px = x, pz = z, a = arm * 1.26 + x;
    for (let k = 0; k < 3; k++) { a += r.in(-0.7, 0.7); const long = r.in(0.3, 0.55); const qx = px + cos(a) * long, qz = pz - sin(a) * long; flat.add(tube([[px, 0.002, pz], [qx, 0.002, qz]], 0.028 - k * 0.007, 0.021 - k * 0.007, { sides: 8 }), C.white); px = qx; pz = qz; }
  }
  L.floor.join(flat);
  const holes = new Part("Water");
  for (const [x, z] of HOLES) holes.add(can(1.35, 0.02, 0), like(C.water, "#0b3550"), [x, 0.012, z]).add(ring(1.4, 1.2, 0.03, 0), { ...like(C.white, "#2f8ec0"), r: 0.1 }, [x, 0.018, z]);
  L.floor.join(holes);
  const at = (x, z, y = 0) => ({ y: y + high(x, z) - under(x, z), lean: 0 });
  // Blue lights that shine up out of the ice (they chime: ice.js).
  const shine = new Part("Ice");
  for (const [x, z, k] of SPOTS) shine.add(ball(1), { ...like(C.white, "#0a9fe8"), r: 0.1, g: 0.5 }, [x, 0.006, z], [0, 0, 0], [k * 0.8, 0.014, k * 0.64]);
  L.floor.join(shine);

  // Small life on the ice, so that no stretch of it is bare: curves a skater has left, bubbles frozen in, crumbs of snow.
  const free = (x, z, d) => hypot(x, z) > d && ![...SPOTS, ...CRACKS, ...HOLES, [-6.8, 0.3, 2], [1.2, 3.5], [-0.6, 6.2], [4.5, 3.6], [-4.6, 5.8]].some(([a, b, k = 0.9]) => hypot(x - a, z - b) < k + 0.7);
  const marks = new Part("Ice"), scratch = { ...like(C.white, "#e6f8ff"), r: 0.3 };
  for (const [x, z, turn, rr, arc] of [[2.6, 1.4, 0.3, 1.5, 1.7], [2.75, 1.5, 0.3, 1.5, 1.4], [-3.4, 2.2, 3.4, 1.1, 2.2], [-2.2, -3.4, 1.9, 1.7, 1.5], [-2.05, -3.5, 1.9, 1.7, 1.2], [3, -2.2, 4.6, 0.9, 2.6], [5.8, 1.2, 2.5, 1.3, 1.6], [-1, 7.4, 0.9, 1.2, 1.5]])
    marks.add(tube([...Array(9)].map((_, i) => { const a = turn + (i / 8 - 0.5) * arc; return [x + sin(a) * rr, 0.004, z + cos(a) * rr]; }), 0.016, 0.01, { smooth: 3 }), scratch);
  for (let i = 0, k = 0; i < 16 && k < 600; k++) { const x = r.in(-7.5, 7.5), z = r.in(-6, 8.6); if (!free(x, z, 2)) continue; i++; for (let j = 0; j < 3; j++) marks.add(plate(disc(0.09 - j * 0.022), 0.006, 0, { rim: 0, back: false }), scratch, [x + r.in(-0.3, 0.3), 0.005, z + r.in(-0.3, 0.3)], [-90, 0, 0]); } // Flat bubbles.
  L.floor.join(marks);
  const crumbs = new Part("Snow", "hop").add(lump(0.14, { seg: 10, swell: 0.3, seed: 6, flat: 0.55 }), C.snow).add(lump(0.08, { seg: 8, swell: 0.3, seed: 2, flat: 0.6 }), C.snow, [0.17, -0.02, 0.06]);
  for (let i = 0, k = 0; i < 14 && k < 600; k++) { const x = r.in(-7.6, 7.6), z = r.in(-6.4, 8.8); if (!free(x, z, 2.6)) continue; i++; L.add(crumbs, [x, z], { size: r.in(0.6, 1.2), turn: k, y: 0.05 - under(x, z), lean: 0 }); }

  // ---------- the igloo, with its warm light ----------
  const [IX, IZ] = IGLOO, R = 2.55, door = atan2(-IX, -IZ) + 0.12, igloo = new Part("Igloo", "hop"), degrees = (x, y, z) => { const e = new Euler().setFromQuaternion(new Quaternion().setFromEuler(new Euler(x, y, z, "YXZ"))); return [(e.x * 180) / PI, (e.y * 180) / PI, (e.z * 180) / PI]; };
  igloo.add(lathe([[R - 0.2, 0], [R * 0.8, R * 0.56, 0.6], [R * 0.45, R * 0.8, 0.5], [0, R - 0.18]]), lit, [0, 0, 0], [0, 0, 0], 1, true);
  [11, 10, 9, 7, 4].forEach((n, i) => {
    const phi = (i + 0.5) * (PI / 2 / 5.5), len = (TAU * R * cos(phi)) / n - 0.075, h = R * (PI / 2 / 5.5) - 0.07;
    for (let k = 0; k < n; k++) {
      const a = ((k + (i % 2) * 0.5) / n) * TAU, off = atan2(sin(a - door), cos(a - door));
      if (i < 2 && Math.abs(off) < 0.3) continue; // The way in.
      igloo.add(box(len, h, 0.42, 0.09, 1), (k + i) % 3 ? brick : brick2, [sin(a) * R * cos(phi), R * sin(phi), cos(a) * R * cos(phi)], degrees(-phi, a, 0));
    }
  });
  igloo.add(lathe([[0.85, 0], [0.55, 0.22, 0.2], [0, 0.3]]), brick, [0, R - 0.22, 0]);
  for (let d = 0; d < 3; d++) for (let k = 0; k < 5; k++) { // The tunnel: three arches of bricks.
    const a = (k / 4) * PI, out = R - 0.15 + d * 0.5, x = cos(a) * 1.02, c = cos(door), s = sin(door);
    igloo.add(box(0.5, 0.52, 0.47, 0.11, 1), (k + d) % 2 ? brick : brick2, [s * out + c * x, sin(a) * 1.02 + 0.12, c * out - s * x], degrees(0, door, a - PI / 2));
  }
  igloo.add(plate([[-0.85, 0, 0.02], [0.85, 0, 0.02], [0.82, 0.45, 0.4], [0.45, 0.98, 0.4], [-0.45, 0.98, 0.4], [-0.82, 0.45, 0.4]], 0.08, 0.02, { rim: 1, steps: 2, back: false }), C.warm, [sin(door) * (R + 0.15), 0.05, cos(door) * (R + 0.15)], [0, (door * 180) / PI, 0]);
  const w = door + 1.15, wat = [sin(w) * (R + 0.23) * cos(0.5), (R + 0.23) * sin(0.5), cos(w) * (R + 0.23) * cos(0.5)];
  igloo.add(ring(0.42, 0.3, 0.14, 0.04), brick2, wat, degrees(PI / 2 - 0.5, w, 0)).add(can(0.33, 0.06, 0), C.warm, wat, degrees(PI / 2 - 0.5, w, 0));
  L.add(igloo, [IX, IZ], at(IX, IZ, -0.12));

  // ---------- the arch of ice ----------
  const arch = new Part("Ice", "press");
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) arch.add(box(1.04 - i * 0.05, 0.98, 1.08 - i * 0.05, 0.14, 1), i % 2 ? blue2 : blue, [s * HALF, 0.5 + i, 0], [0, s * (i % 2 ? 7 : -4), 0]);
    arch.add(lump(0.85, { seg: 18, swell: 0.3, seed: s + 4, flat: 0.45 }), C.snow, [s * (HALF + 0.15), 0.08, 0.1]);
  }
  for (let k = 0; k < 9; k++) {
    const a = ((k + 0.5) / 9) * PI;
    arch.add(bend(box(1.0, 0.76, 0.92, 0.12, 1), ([x, y, z]) => [x * (1 + y * 0.3), y, z]), k % 2 ? blue : blue2, [cos(a) * HALF, SPRING + sin(a) * HALF, 0], [0, 0, (a * 180) / PI - 90]);
    if (k > 1 && k < 7) arch.add(lump(0.55, { seg: 16, swell: 0.3, seed: k, flat: 0.4 }), C.snow, [cos(a) * (HALF + 0.42), SPRING + sin(a) * (HALF + 0.42), 0], [0, 0, (a * 180) / PI - 90]);
  }
  L.add(arch, [ARCH.x, ARCH.z], { turn: ARCH.turn, ...at(ARCH.x, ARCH.z) });

  // ---------- the lamp, the snowman, the sled ----------
  const lamp = new Part("Lamp", "sway");
  lamp.add(lathe([[0.42, 0], [0.34, 0.12, 0.05], [0.16, 0.3, 0.05], [0.11, 0.5], [0.08, 3.7], [0.14, 3.8, 0.03], [0.05, 3.9], [0, 3.9]]), C.navy);
  lamp.add(can(0.36, 0.56, 0.03, undefined, 0.44), C.lamp, [0, 4.2, 0]).add(lathe([[0, 0], [0.62, 0, 0.05], [0.12, 0.42, 0.1], [0, 0.45]]), C.navy, [0, 4.48, 0]).add(lump(0.34, { seg: 14, swell: 0.3, seed: 2, flat: 0.55 }), C.snow, [0, 4.86, 0]);
  L.add(lamp, LAMP, at(...LAMP, -0.1));
  // The snowman and the sled are the ones from home (slope.js), here as big as they are beside him.
  const [snowman, sled] = SLOPE.winter;
  L.add(snowman(), [-9.4, -7.4], { size: 1.85, turn: 0.5, how: "sway", ...at(-9.4, -7.4, -0.1) });
  L.add(sled(), [9.3, 6.2], { size: 1.4, turn: -0.66, how: "hop", ...at(9.3, 6.2) });

  // ---------- the ship, frozen fast, leaning, with snow on her ----------
  const ship = new Part("Ship", "press").join(boat({ color: "red", size: 3.6 }), [0, 0.7, 0], [0, 0, 13]);
  for (const [x, y, z, s] of [[-0.2, 1.55, -1.8, 0.8], [0.3, 1.5, 1.4, 0.7], [-0.9, 5.7, 0.8, 0.4]]) ship.add(lump(s, { seg: 16, swell: 0.3, seed: z + 9, flat: 0.4 }), C.snow, [x, y, z]);
  for (let i = 0; i < 9; i++) ship.add(lathe([[0, -0.55 - 0.2 * sin(i * 2.3)], [0.09, 0, 0.02], [0, 0.04]]), blue, [1.86 - Math.abs(i - 4) * 0.09, 1.55 - 0.4, -2.2 + i * 0.55]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ship.add(lump(0.75 + 0.3 * sin(i * 3.1), { seg: 16, swell: 0.55, seed: i, flat: 0.5 }), i % 3 ? C.snow : blue, [sin(a) * 2.1, 0.1, cos(a) * 3.7]); }
  L.add(ship, [-3.4, -15.6], { turn: 1.15, ...at(-3.4, -15.6, -0.4) });

  // ---------- firs under snow, and the mountains ----------
  for (const [x, z, s] of [[-12.6, 3.2, 1.5], [-13, -2.6, 1.2], [-15.5, -5.5, 1.7], [-12.8, -9.6, 1.3], [-9.6, -13.5, 1.4], [12.8, 2.4, 1.45], [13.4, -3.8, 1.25], [15.8, -7.5, 1.7], [11.8, -13.8, 1.4], [-20, -15, 1.9], [21, -17, 1.8], [2.5, -21, 1]])
    L.add(tree({ kind: "fir", seed: Math.round(x * 3 + 50), snow: true, far: hypot(x, z) > 13.1 || z < -3 }), [x, z], { size: s * 1.25, turn: x, ...at(x, z, -0.1) });
  for (const [seed, x, z, rr, tall] of [[3, -17, -28, 8, 8], [6, 1, -33, 10, 10], [9, 17, -27, 7.5, 7]]) L.add(mountain({ seed, r: rr, high: tall, far: true }), [x, z], at(x, z, -0.6));
  // Soft heaps round the lake, a few dark rocks under snow caps, and clods of snow in front.
  const heap = new Part("Snow", "hop").add(lump(1, { seg: 22, swell: 0.3, seed: 5, flat: 0.42 }), C.snow);
  const rock = new Part("Rock", "hop").add(lump(0.75, { seg: 18, swell: 0.5, seed: 8, flat: 0.75 }), like(C.stone, "#40556f"), [0, 0.15, 0]).add(lump(0.55, { seg: 16, swell: 0.3, seed: 11, flat: 0.45 }), C.snow, [0, 0.66, 0]);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU + r.in(-0.05, 0.05), far = shore(a) + r.in(0.55, 1.15), x = sin(a) * far, z = cos(a) * far, size = r.in(0.55, 1.15) * (z > 6 ? 0.55 : 1);
    if (hypot(x - IX, z - IZ) < 3.6 || hypot(x - ARCH.x, z - ARCH.z) < 3.4) continue;
    L.add(i % 5 === 2 ? rock : heap, [x, z], { size, turn: i * 0.9, ...at(x, z) });
  }
  const lumps = new Part("Snow", "hop").add(lump(1, { seg: 16, swell: 0.6, seed: 9, flat: 0.55 }), C.snow);
  for (const [x, z] of HOLES) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, far = 1.42 + r.in(-0.05, 0.1); L.add(lumps, [x + sin(a) * far, z + cos(a) * far], { size: r.in(0.2, 0.34), turn: i, y: 0.04 - under(x + sin(a) * far, z + cos(a) * far), lean: 0 }); }
  for (let i = 0; i < 8; i++) { const x = r.in(-12, 12), z = r.in(10.8, 16); L.add(lumps, [x, z], { size: r.in(0.1, 0.24), turn: i }); }
  const out = L.shapes();
  coarse(was);
  return out;
}
