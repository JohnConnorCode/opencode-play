/* His own little round world: a hill in the middle with the star tree, twelve big places around its foot and twelve smaller ones above them on a terrace, a road, a beach and the sea, all on one big ball that turns under his finger.
   Everything is said in rings: r how far from the middle, a which way (0 toward him, going to his right).
     high(r)  how high the land is there   sea(r)  the water   lean(r)  how much it slopes outward   stand(object, r, a, up)  puts something there, leaning with the land
     build(stage, plan)  the land, the water and what grows on it; places come into world.pads: 24, going to his right, by turns one of the first ring and, half a step further, one of the terrace. world.face(yaw): only what is on his side is drawn
   Nothing on the beach may be so high that it hides a name behind it: at most 2.1 at r 14, 2.8 at r 14.9 (where Gus walks). */
import { Color, Euler, Group, Matrix4, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { clamp, ease, mix } from "../engine/move.js";
import { C, like } from "../engine/colors.js";
import { Part, box, coarse, lathe, lump, ring, sheet, tube } from "../engine/shape.js";
import { Around, facing } from "../engine/many.js";
import { far } from "../engine/far.js";
import { bush, flower, lantern, mushroom, reeds, stone, tree, tuft } from "../engine/nature.js";
import { SLOPE, bed, brook } from "./slope.js";

const { sin, cos, PI, hypot, abs, max, min } = Math, TAU = PI * 2;
export const RING = 9.4, ROAD = 12.55, SIGN = 11.35, PLACES = 12, STEP = TAU / PLACES, HUB = 2.7;
/** The terrace: r where its places stand, how much smaller, and between which rings it is level. Whoever stands on it is seen above the ones before it. */
export const UP = { r: 5.58, size: 0.56, from: 4.25, to: 6.85 };
const LAND = [[0, 4.5], [2.7, 4.46], [3.35, 4.26], [3.95, 3.68], [4.3, 3.5], [6.72, 3.38], [6.98, 3.02], [7.4, 1.92], [7.85, 1.64], [9.4, 1.36], [11.4, 0.96], [12.6, 0.8], [13.7, 0.56], [14.5, 0.16], [15.3, -0.42], [16.4, -1.4], [18, -3.4]];
// A soft line through the points, which never swings beyond them: the terrace stays level up to its edge.
const line = (P) => (x) => { let i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++; const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)], h = c[0] - b[0], t = clamp((x - b[0]) / h), m = (p, q) => (q === p ? 0 : (q[1] - p[1]) / (q[0] - p[0])), soft = (u, w) => (u * w > 0 ? (2 * u * w) / (u + w) : 0), s = soft(m(a, b), m(b, c)) * h, e = (c === d ? m(b, c) : soft(m(b, c), m(c, d))) * h; return (2 * t ** 3 - 3 * t * t + 1) * b[1] + (t ** 3 - 2 * t * t + t) * s + (3 * t * t - 2 * t ** 3) * c[1] + (t ** 3 - t * t) * e; };
export const high = line(LAND), lean = (r) => Math.atan2(high(r - 0.1) - high(r + 0.1), 0.2);
/** The water: level at the beach, then round like a ball, down out of sight. */
export const sea = (r) => -0.36 - 14 * (1 - Math.sqrt(max(0, 1 - (max(0, r - 13) / 12.4) ** 2)));
// Little waves in all edges, so that no ring is a circle. The coast has bays.
/** A pool on the beach at the foot of the road's wall: a brook comes out of an arch and falls into it, a bank of sand keeps it from the sea, and ducks live there. */
export const POND = { r: 14.3, a: 1.5 * STEP, wide: 1.16, y: high(14.3) - 0.3 };
const turned = (a) => a - TAU * Math.round(a / TAU), away = (r, a) => hypot(r - POND.r, turned(a - POND.a) * POND.r) / POND.wide;
const wave = (a, seed = 0) => sin(a * 3 + seed) * 0.5 + sin(a * 7 + seed * 2.3) * 0.3 + sin(a * 13 + seed * 1.7) * 0.2;
/** Where he can stand, everywhere: the land with its beach, and the bowl of the pool in it. */
export const floor = (r, a) => {
  const y = high(r) - 0.05 * clamp((r - 13.7) * 4) + wave(a, 4) * 0.12 * clamp(r - 14.2), d = away(r, a), rim = POND.y + 0.07; if (r < 13.6 || d > 1.55) return y;
  return d < 1 ? rim - 0.4 * (1 - d * d) : mix(rim, y, ease.inOut((d - 1) / 0.55));
};
const Y = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0), Q = new Quaternion();
/** Puts something on the land. up: 1 leans with the ground, 0 stands straight. turn: which way it looks; without it outward, to him. */
export function stand(o, r, a, { up = 1, y = 0, turn = 0 } = {}) { o.position.set(sin(a) * r, high(r) + y, cos(a) * r); o.quaternion.setFromAxisAngle(Y, a).multiply(Q.setFromAxisAngle(X, lean(r) * up)); if (turn) o.quaternion.multiply(Q.setFromAxisAngle(Y, turn)); return o; }
const M = new Matrix4(), E = new Euler(), D = { position: new Vector3(), quaternion: new Quaternion() }, ONE = new Vector3();
const laid = (r, a, size, o) => { stand(D, r, a, o); return M.compose(D.position, D.quaternion, ONE.setScalar(size)).clone(); };
const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

// A ring of land. u goes round, v from its outer edge inward: then its upper side is seen.
// fine: so many times closer steps round the pool.
const close = (n, fine) => { const half = 0.17, out = []; for (let i = 0; i <= n; i++) { const a = POND.a - PI + (i / n) * TAU, inside = abs(turned(a - POND.a)) < half; for (let k = 0; k < (inside && i < n ? fine : 1); k++) out.push((a + ((k / fine) * TAU) / n) / TAU); } return out; };
const circle = (nu, nv, r0, r1, y, tint, rough = 0, us, to = (v) => v) => sheet(us ? us.length - 1 : nu, nv, (u, v) => { v = to(v); const n = us && us.length - 1, i = us && min(n - 1, max(0, Math.floor(u * n))), a = (us ? us[i] + (us[i + 1] - us[i]) * (u * n - i) : u) * TAU, r = mix(r0(a), r1(a), v), k = rough * wave(a * 2, r); return [sin(a) * r, y(r, a) + k, cos(a) * r]; }, tint);
const flat = (r) => () => r;

export function build(stage, { winter = false, night = false } = {}) {
  const solid = stage.paint.solid, turning = new Group(), still = new Group(), any = dice(77), group = new Group(); group.add(turning, still);
  const put = (part, { up = turning, cast = false, shade = 0, extra = false, deaf = false } = {}) => { const m = new Mesh(part.build([0, 0, 0], shade), solid); m.castShadow = cast; m.receiveShadow = true; m.userData = { extra, deaf }; up.add(m); return m; };

  // ---------- the land ----------
  const green = new Color(winter ? "#dfeefa" : C.grass.c), pale = new Color(winter ? "#ffffff" : "#a9d858"), deep = new Color(winter ? "#bcd6ee" : "#5fa93a"), T = new Color();
  const meadow = (x, y, z) => { const r = hypot(x, z), a = Math.atan2(x, z), n = wave(a * 1.6 + r * 0.55, r * 0.4) * 0.5 + 0.5, k = ease.inOut(clamp((r - 3.2) / 2.4)) * (1 - ease.inOut(clamp((r - 5.6) / 2))); T.copy(green).lerp(n > 0.5 ? pale : deep, abs(n - 0.5) * 1.1); T.lerp(deep, max(k * 0.3, 0.75 * clamp(1.6 - abs(r - 7.18) * 3.4))); return [T.r / green.r, T.g / green.g, T.b / green.b]; };
  const grass = winter ? like(C.snow, "#dfeefa") : C.grass, land = new Part();
  const rows = [[0, 11.5], [13, 7.7], [25, 6.6], [40, HUB - 0.12]], ringed = (v) => { const k = v * 40, i = k < 13 ? 0 : k < 25 ? 1 : 2, [a, p] = rows[i], [b, q] = rows[i + 1]; return (11.5 - mix(p, q, (k - a) / (b - a))) / (11.5 - HUB + 0.12); }; // Closer rings where the terrace falls off.
  land.add(circle(144, 40, flat(11.5), flat(HUB - 0.12), (r) => high(r), meadow, winter ? 0.03 : 0.012, undefined, ringed), grass);
  const fine = close(144, 7); // The grass runs out into the sand: it dips under it, along a soft line.
  land.add(circle(144, 8, (a) => 14.45 + wave(a, 1) * 0.25, flat(13.6), (r, a) => floor(r, a) + 0.05 - 0.09 * ease.inOut(clamp((r - 13.95 - wave(a, 1) * 0.25) / 0.45)) - (away(r, a) < 1.5 ? 0.2 * (1 - clamp((away(r, a) - 1.05) * 3)) : 0), meadow, 0, fine), grass);
  const wet = new Color(C.wet.c), dry = new Color(C.sand.c), shore = (x, y, z) => { const r = hypot(x, z), k = ease.inOut(clamp((r - 14.7) / 0.7)); T.copy(dry).lerp(wet, k); return [T.r / dry.r, T.g / dry.g, T.b / dry.b]; };
  land.add(circle(144, 8, flat(18), flat(16.1), floor, shore), C.sand).add(circle(144, 28, flat(16.1), flat(13.66), floor, shore, 0, fine), C.sand);
  // The road with its kerbs, and stripes that show how fast it runs.
  land.thing({ name: "Road" }, () => {
    land.add(circle(144, 4, flat(13.62), flat(11.48), (r) => high(r) + 0.035 - 0.02 * abs(r - ROAD)), C.road);
    for (const r of [11.47, 13.64]) land.add(tube([...Array(72)].map((_, i) => { const a = (i / 72) * TAU; return [sin(a) * r, high(r) + 0.03, cos(a) * r]; }), 0.095, 0.095, { sides: 10, smooth: 2, closed: true }), C.plaster);
    const dash = box(0.62, 0.03, 0.12, 0.014, 1); for (let i = 0; i < 48; i++) land.add(dash, C.cream, ...at(ROAD, (i / 48) * TAU, 0.045));
  });
  // Where the brook comes out: a wall of stones with an arch in it.
  land.thing({ name: "Bridge", how: "press" }, () => { const [p] = at(13.74, POND.a), deg = (POND.a * 180) / PI, to = (x, y, z) => [p[0] + cos(POND.a) * x + sin(POND.a) * z, high(13.64) + y, p[2] - sin(POND.a) * x + cos(POND.a) * z], slab = lump(0.2, { seg: 14, swell: 0.1, flat: 0.8 });
    land.add(box(2.7, 0.75, 0.2, 0.06, 2), C.stone, to(0, -0.36, -0.06), [0, deg, 0]).add(ring(0.42, 0.29, 0.2, 0.05, 28, 0.5, 0.25), C.plaster, to(0, -0.3, 0.05), [90, deg, 0]).add(box(0.58, 0.44, 0.06, 0.02), C.slate, to(0, -0.4, 0.02), [0, deg, 0]);
    for (let i = 0; i < 7; i++) if (i !== 3) land.add(slab, i % 2 ? C.slate : C.stone, to((i - 3) * 0.42, -0.1 - (i % 2) * 0.24, 0.05), [0, deg + i * 50, 0], [1, 0.75, 0.7]); });
  // The stream comes down from the hill, between two places and under the road.
  const lake = new Part(), run = (r, side, y) => { const a = POND.a + side / r; return [sin(a) * r, high(r) + y, cos(a) * r]; }; brook(land, lake, { place: run, winter });
  const ground = put(land); ground.name = "land";

  // ---------- the water ----------
  const coast = (r, a) => clamp(1 - (r - 14.95 - wave(a, 4) * 0.12 - 0.85 * Math.exp(-((turned(a - POND.a) * 9) ** 2))) / 1.5), water = put(new Part().add(circle(144, 26, (a) => 25.3, flat(14.3), (r) => sea(r)), { ...C.water, sway: (x, y, z) => coast(hypot(x, z), Math.atan2(x, z)) }), { extra: false }); water.name = "water";
  const [mid] = at(POND.r, POND.a), side = [cos(POND.a), -sin(POND.a)], ahead = [sin(POND.a), cos(POND.a)];
  lake.add(sheet(72, 6, (u, v) => { const a = u * TAU, r = mix(1.3, 0, v); return [mid[0] + sin(a) * r, POND.y, mid[2] + cos(a) * r]; }), { ...C.water, sway: (x, y, z) => clamp((hypot(x - mid[0], z - mid[2]) - 0.35) / 0.8) * 0.86 });
  lake.add(sheet(12, 24, (u, v) => { const x = (0.5 - u) * mix(0.56, 0.86, v), z = -0.62 + v * 0.62, y = v < 0.25 ? 0.3 : 0.3 - ((v - 0.25) / 0.75) ** 2 * 0.36; return [mid[0] + side[0] * x + ahead[0] * z, POND.y + y, mid[2] + side[1] * x + ahead[1] * z]; }), { ...C.water, sway: (x, y) => 0.55 + clamp((POND.y + 0.3 - y) / 0.36) * 0.45 });
  put(lake).name = "lake";

  // ---------- the hub: it does not turn with the land ----------
  const wall = new Part().add(ring(HUB + 0.16, HUB - 0.24, 0.5, 0.09, 64), C.plaster, [0, high(HUB) + 0.12, 0]), stones = lump(0.2, { seg: 14, swell: 0.12, flat: 0.8 });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; wall.add(stones, i % 3 ? C.stone : C.slate, [sin(a) * (HUB + 0.12), high(HUB) + 0.02, cos(a) * (HUB + 0.12)], [0, i * 77, 0], [1.35, 1, 1.1]); }
  wall.add(lathe([[0, 0], [HUB - 0.2, 0], [HUB - 0.24, 0.16, 0.05], [HUB * 0.5, 0.3, 0.6], [0, 0.34]], 48), winter ? C.snow : C.moss, [0, high(HUB) + 0.05, 0]);
  put(wall, { up: still, cast: true, shade: 0.8 });

  // ---------- what grows ----------
  const slim = winter ? ["fir", "birch", "fir"] : ["birch", "fir", "tall"], wood = new Part(), ends = [];
  const plant = (part, r, a, size = 1, o) => wood.join(part, ...at(r, a, 0, o), size);
  const once = new Map(), kept = (key, make) => once.get(key) || once.set(key, make()).get(key);
  const perches = [], perch = (r, a, y) => { stand(D, r, a, { y }); perches.push(D.position.clone()); }, lamp = kept("l", () => lantern({ color: "teal" })), lampTop = lamp.build([0, 0, 0], 0).boundingBox.max.y * 0.95; // Where a bird can sit: on the four lanterns, on stones, in the grass.
  for (let i = 0; i < PLACES; i++) {
    const a = (i + 0.5) * STEP;
    // On the edge of the terrace, between two of its places: by turns a small tree and something to discover. The brook has the second gap.
    if (i !== 1) i % 2 ? plant(kept("w" + (i % 6), () => (winter ? SLOPE.winter : SLOPE.green)[i % 6](winter)), 6.2, i * STEP, 0.5, { up: 0.2, turn: (any() - 0.5) * 0.7 }) : plant(kept("t" + slim[(i / 2) % slim.length], () => tree({ kind: slim[(i / 2) % slim.length], seed: i, snow: winter })), 6.25, i * STEP, 0.4 + any() * 0.08, { up: 0.2, turn: any() * 6 });
    // Rocks hold the terrace.
    for (let k = 0; k < 4; k++) { const b = i * STEP + ((k + 0.3 + any() * 0.4) / 4) * STEP, foot = k % 2; if (abs(turned(b - POND.a) * 7.15 + 1.72) > 0.62) plant(kept("rock" + ((i + k) % 4), () => { const was = coarse(0.45); try { return stone({ seed: (i + k) % 4, snow: winter }); } finally { coarse(was); } }), foot ? 7.42 : 6.98, b, 0.62 + any() * 0.42, { y: -0.16, up: 0.3, turn: any() * 6 }); }
    if (i % 3 === 2) plant(kept("b" + (i % 3), () => bush({ seed: i % 3, snow: winter })), 7.95, a + (any() - 0.5) * 0.1, 0.42 + any() * 0.12, { up: 0.5, turn: any() * 6 });
    // Between two places, behind the names: a palm, a bush; or a lantern on the other side of the road.
    if (i % 3 === 0 && !winter) plant(kept("p" + (i % 2), () => tree({ kind: "palm", seed: i % 2 })), 10.8, a, 0.86 + any() * 0.16, { up: 0.5, turn: any() * 6 });
    else if (i % 3 === 1) { plant(lamp, 13.95, a + 0.1, 1.05, { up: 0 }); perch(13.95, a + 0.1, lampTop + 0.08); // Across the road: there it hides no name.
      if (i !== 1) plant(kept("m", () => mushroom({ seed: 2 })), 10.9, a - 0.05, 0.8, { up: 0.7, turn: any() * 6 }); }
    else plant(kept("b" + (i % 3), () => bush({ seed: i % 3, snow: winter })), 10.75, a, 0.62 + any() * 0.2, { up: 0.7, turn: any() * 6 });
    // On the beach.
    if (i === 1 && !winter) for (const [x, z, k] of [[-1.25, -0.5, 0], [1.3, -0.35, 1]]) plant(kept("r" + k, () => reeds({ seed: k })), POND.r + z, POND.a + x / POND.r, 0.72, { up: 0.2 });
    for (const k of i === 1 ? [-0.21, 0.2, 0.24] : [0.28]) plant(kept("s" + (i % 4), () => stone({ seed: i % 4, snow: winter })), 14.05 + any() * 0.3, a + k * STEP * (i === 1 ? 0.9 : 1), 0.55 + any() * 0.4, { turn: any() * 6 });
    ends.push(wood.pieces.reduce((n, p) => n + p.shape.index.count, 0));
  }
  for (let i = 0; i < 6; i++) perch(7.7, (i * 2 + 0.36) * STEP, 0);
  const trees = put(wood, { cast: true, shade: 0.35 }), turnTrees = facing(trees, ends); trees.name = "trees";

  // Flowers and tufts of grass: many of one shape, drawn at once.
  const flora = [], many = (part, n, where, size) => { const m = new Around(far([[part.build([0, 0, 0], 0)]], 0.012), solid, [...Array(n)].map((_, i) => { const [r, a] = where(i); return [a, laid(r, a, size(i), { turn: any() * 6.3 })]; })); m.receiveShadow = true; m.userData = { extra: true, name: part.name }; turning.add(m); flora.push(m); return m; };
  const clear = (r, a) => { if (abs(turned(a - POND.a) * r - bed(r)) < 0.72) return false; const k = abs((((a / STEP) % 1) + 1.5) % 1 - 0.5) * STEP * r; if (r > 4.1 && r < 7.6) { const n = turned(a - (Math.floor(a / STEP) + 0.5) * STEP); return r < 6.75 && hypot(r * sin(n), r * cos(n) - UP.r) > 1.34; } return r > 7.1 && r < 11.7 ? k > 2.28 - max(0, abs(r - RING) - 1.2) : true; }; // Not under a place, and not on the rocks.
  const meadows = (from, to) => () => { for (let n = 0; n < 40; n++) { const a = any() * TAU, r = Math.sqrt(mix(from * from, to * to, any())); if (clear(r, a)) return [r, a]; } return [from, any() * TAU]; };
  if (!winter) {
    ["daisy", "tulip", "bell"].forEach((kind, i) => many(flower({ kind, seed: i, ...(i === 1 ? { color: "#ff5a48" } : {}) }), 46, meadows(3.2, 11.3), () => 0.7 + any() * 0.5));
    many(tuft({ seed: 1 }), 560, meadows(3.1, 11.35), () => 0.7 + any() * 0.7); many(tuft({ seed: 5 }), 220, () => { const a = any() * TAU, r = 13.8 + any() * 0.45; return away(r, a) < 1.6 ? [13.8, POND.a + 0.16 + any() * 0.2] : [r, a]; }, () => 0.8 + any() * 0.6);
  }
  const pads = [...Array(PLACES * 2)].map((_, i) => { const o = new Group(), a = (i / 2) * STEP; if (i % 2) { stand(o, UP.r, a, { up: 0.5, y: 0.2 * UP.size }); o.scale.setScalar(UP.size); } else stand(o, RING, a); turning.add(o); return o; });
  return { group, turning, still, pads, ground, water, trees, perches, put, high: high(HUB) + 0.3, face(yaw) { turnTrees(yaw); for (const m of flora) m.face(yaw); } };
}
/** For Part.add and join: where, and turned how, in degrees. */
function at(r, a, y = 0, o = {}) { stand(D, r, a, { y, ...o }); E.setFromQuaternion(D.quaternion); return [D.position.toArray(), [E.x, E.y, E.z].map((v) => (v * 180) / PI)]; }
