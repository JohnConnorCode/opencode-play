/* The shapes of the five countries the road goes through, made beside the page (forge.js: bake): a village with its shops, a wood with a railway, a lake with a lighthouse, mountains with a cable car, a town by night.
   How they are used: read-way-road.js. x runs along the road, 0 where the obstacle stands; +z is toward him.
   He looks along the road from the right (YAW in read-way.js). So a country is not a square but a slice cut the way he looks: P(across, z) is a place in the picture, 0 in its middle however far back, -7 … 7 from one country to the next. What he sees behind his robot is all one country. */
import { C, like, tone } from "../engine/colors.js";
import { Part, ball, box, can, lathe, sheet, tube } from "../engine/shape.js";
import { clamp, mix } from "../engine/move.js";
import { Loop, Scenery, oval } from "../engine/scenery.js";
import { bush, chance, flower, lantern, log, mushroom, reeds, stone, tree, tuft } from "../engine/nature.js";
import { cliff, hill, mountain } from "../engine/heights.js";
import { bent, cabin, car, engine, pylon, tunnel, wagon } from "../engine/rail.js";
import { SLOPE } from "../home/slope.js";
import { boat, bridge, house, lighthouse, street, tower, windmill } from "../engine/town.js";

export const LONG = 14, SLANT = 0.546, MID = -1.75, FAR = -25, NEAR = 13;
export const P = (across, z) => [MID + across + SLANT * z, z];
const across = (x, z) => x - MID - SLANT * z, soft = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); }, { sin, cos, hypot, PI } = Math;
/** Where the stream under the zip line cuts through ground and road, in the lake country's own measure. */
export const FORD = { x0: -1.3, x1: 1.7, z0: -6.6, z1: NEAR };
export const LAKE = -0.3; // How high its water stands.
const SHORE = -3.6; // Toward him from here there is no water.

/* The rounds that wheels, rails and the boat follow (scenery.js: Loop). */
const ring = (x, z, rx, rz) => oval(0, 0, rx, rz, 14).map(([a, b]) => P(x + a, z + b));
export const ROUTE = { village: ring(0.2, -7.9, 5.7, 3.7), wood: ring(0.2, -9.1, 5.4, 3.5), river: ring(1.9, -9.5, 3.2, 3), night: ring(0.2, -7.9, 5.7, 3.7) };
/** The cable car: from the valley station up to the ledge. */
export const CABLE = { from: [...P(-4.6, -6.6), 2.75], to: [...P(4.9, -10.2), 6.1] };

// Each country's own green, as a factor on the same grass; toward its ends all are alike, so that one runs into the next.
const GREEN = { village: [1.02, 1.03, 0.9], wood: [0.66, 0.8, 0.72], river: [1.0, 1.08, 0.86], mountains: [1.16, 1.02, 1.06], night: [0.86, 0.98, 1.06] };
const wave = (x, z) => sin(x * 0.9 + sin(z * 0.7) * 1.3) * 0.5 + sin(z * 1.1 + x * 0.35) * 0.35 + sin(x * 2.3 - z * 1.9) * 0.15;
const inside = (x, z, r = 1.8) => soft((LONG / 2 - Math.abs(across(x, z))) / r);
/** How high it lies: level on and beside the road, soft swells further back, and what each country has of its own. */
const swell = (x, z) => soft((-z - 11) / 7) * (0.55 + 0.45 * sin(x * 0.55 + z * 0.3)) * 0.9;
const POND = [1.9, -9.4, 4.9, 5.1], lake = (x, z) => { const [cx, cz, rx, rz] = POND, dx = (across(x, z) - cx) / rx, dz = (z - cz) / rz, a = Math.atan2(dz, dx); return 1 - hypot(dx, dz) / (1 + 0.05 * sin(a * 3 + 1) + 0.03 * sin(a * 5)); };
// The brook that runs into it, under the old bridge.
const BROOK = [[-5.5, -18.5], [-2.2, -11]], brook = (x, z) => { const [[a, b], [c, d]] = BROOK, u = across(x, z) - a, v = z - b, e = c - a, f = d - b, t = clamp((u * e + v * f) / (e * e + f * f)); return 1 - hypot(u - t * e, v - t * f) / 1.15; };
const HILL = P(0.6, -13.2), mound = (x, z) => { const dx = (across(x, z) - 0.6) / 5.2, dz = (z - HILL[1]) / 3.7; return soft((1 - hypot(dx, dz) * (1 + 0.05 * sin(Math.atan2(dz, dx) * 5))) / 0.26); };
const HIGH = {
  village: swell, night: swell,
  wood: (x, z) => Math.max(mix(swell(x, z), 2.7 + 0.35 * wave(x * 0.8, z), mound(x, z)), hump(x, z)),
  river: (x, z) => mix(mix(swell(x, z) * soft((hypot(across(x, z) + 4.1, z + 15.2) - 2.4) / 2), -0.75, soft(brook(x, z) * 1.6)), -1, soft(lake(x, z) * 5 + 0.12) * inside(x, z, 1.2)),
  mountains: (x, z) => swell(x, z) * 0.6 + soft((-z - 5) / 9) * 0.5 * inside(x, z),
};

const SAND = tone("#e6c68a", C.grass), EARTH = tone("#9a6a3a", C.grass), SNOW = tone("#f4f8ff", C.grass), blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const tinted = (name) => (x, z, y) => {
  const k = inside(x, z, 2.6), n = 1 + 0.11 * wave(x, z), t = GREEN[name].map((g) => mix(1, g, k) * n);
  if (name === "river") return blend(t, SAND, soft((-0.03 - y) / 0.13));
  if (name === "mountains") return blend(t, SNOW, soft((-z - 9.5 + 1.5 * wave(x * 1.4, z * 1.2)) / 3.4) * k * 0.62); // The first snow lies further up.
  return t;
};
function lay(land, name) {
  const how = { paint: C.grass, tint: tinted(name) };
  const left = (z) => P(-LONG / 2, z)[0], right = (z) => P(LONG / 2, z)[0], { x0, x1, z0, z1 } = FORD;
  // Coarser where nobody comes near.
  if (name !== "river") return void land.ground({ ...how, x: [left, right], z: [-11, NEAR], cell: 0.7 }).ground({ ...how, x: [left, right], z: [FAR, -11], cell: name === "wood" ? 0.55 : 0.9 });
  land.ground({ ...how, x: [left, right], z: [FAR, -18.6], cell: 0.6 }).ground({ ...how, x: [left, right], z: [-18.6, z0], cell: 0.32 });
  for (const x of [[left, x0], [x1, right]]) land.ground({ ...how, x, z: [z0, SHORE], cell: 0.32 }).ground({ ...how, x, z: [SHORE, z1], cell: 0.7 });
}
/** The road from x = a to b: grey, a little high in the middle, with a row of light stones on both sides. */
export function road(p, a, b) {
  const n = Math.max(1, Math.round((b - a) / 1.4)), at = (u, v) => [mix(a, b, u), 0.012 + 0.05 * (1 - (2 * v - 1) ** 4), mix(1.72, -1.52, v)];
  p.thing({ name: "Road" }, () => {
    p.add(sheet(n, 6, at, (x, y, z) => { const k = 1.75 + 0.1 * wave(x * 1.7, z * 2.1) - 0.14 * Math.exp(-(((Math.abs(z - 0.1) - 0.75) / 0.22) ** 2)); return [k * 1.12, k, k * 0.86]; }), C.road); // Two worn tracks in it.
    for (const z of [-1.62, 1.82]) for (let x = a + 0.35; x < b; x += 0.7) p.add(KERB, STONES[Math.round((x + 99) / 0.7) % 3], [x, 0.03, z]);
    for (let x = Math.ceil(a / 1.4) * 1.4 + 0.7 - 1.4; x < b; x += 1.4) if (x - 0.36 > a && x + 0.36 < b) p.add(DASH, like(C.plaster, { r: 0.7 }), [x, 0.066, 0.1]);
  });
}
const STONES = [like(C.stone, "#efe3c8"), like(C.stone, "#e2d3b3"), like(C.stone, "#f7ecd6")];
const KERB = box(0.66, 0.15, 0.2, 0.05, 1), DASH = box(0.62, 0.02, 0.13, 0.009, 1);

/** Meadow toward him: flowers in patches, tufts of grass, a few stones. free(x, z): nothing may stand there. */
function meadow(land, rnd, { flowers = 9, tufts = 64, kinds = ["daisy", "tulip", "bell"], free = () => true, dry = false } = {}) {
  const put = (n, near, f) => { for (let i = 0, k = 0; i < n && k < n * 6; k++) { const [x, z] = P(rnd(-6.6, 6.6), near ? rnd(2.7, 6.2) : rnd(-3.4, -2.2)); if (free(x, z)) { f(x, z, i); i++; } } };
  put(flowers, true, (x, z, i) => { for (let j = 0; j < 3; j++) land.add(flower({ seed: i * 3 + j, kind: kinds[i % kinds.length] }), [x + (j - 1) * 0.3, z + (j % 2) * 0.28], { size: rnd(0.9, 1.25), turn: rnd(0, 6) }); });
  put(4, false, (x, z, i) => land.add(flower({ seed: 40 + i, kind: kinds[(i + 1) % kinds.length] }), [x, z], { size: 1.05, turn: rnd(0, 6) }));
  put(5, true, (x, z, i) => land.add(stone({ seed: i + 3 }), [x, z + 0.8], { size: rnd(0.28, 0.5), turn: rnd(0, 6) }));
  if (!dry) put(2, true, (x, z, i) => land.add(mushroom({ seed: i + 61, color: i % 2 ? "orange" : "red" }), [x + 0.5, z + 1.3], { size: rnd(0.7, 1), turn: rnd(0, 6) }));
  const spots = []; for (let i = 0, k = 0; i < tufts && k < 400; k++) { const [x, z] = P(rnd(-7, 7), rnd(0, 1) < 0.75 ? rnd(2.3, 8.5) : rnd(-4, -2)); if (free(x, z)) { spots.push([x, z, rnd(0.8, 1.6), rnd(0, 6)]); i++; } }
  const blade = tuft({ seed: 2 }); if (!dry) for (const [x, z, size, turn] of spots) land.floor.join(blade, [x, land.high(x, z), z], [0, turn * 57.3, 0], size); // In one shape with the ground: a draw a country less.
}
const lit = like(C.warm, { g: 1 });
/** Under a lamp by night: a pool of its light on the ground, going out toward its rim. */
const pool = (p, x, z, r, y = 0.02) => p.add(sheet(56, 4, (u, v) => [x + sin(u * 2 * PI) * r * (1 - v), y, z + cos(u * 2 * PI) * r * (1 - v)], (a, b, c, u, v) => { const k = 0.35 + 1.1 * soft(v); return [1.15 * k, k, 0.62 * k]; }), like(like(C.grass, "#a7a860"), { g: 0.3, s: null, r: 0.9 }));

const LANDS = {
  village(land, rnd) {
    const lane = ROUTE.village, front = (i, x, z, o) => land.add(house({ seed: i, floors: 1, ...o }), P(x, z), { size: 0.86, turn: (0.5 - i) * 0.05 });
    land.path(lane, 1.5, { paint: like(C.road, "#8f8697"), kerb: C.plaster, closed: true });
    front(0, -3.15, -7.9, { shop: "bread", wall: "cream", roof: "red" }); front(1, 0.1, -8.3, { shop: "apple", wall: "teal", roof: "orange", floors: 2 }); front(2, 3.35, -7.8, { shop: "flower", wall: "rose", roof: "navy" });
    land.add(tower({ seed: 1 }), P(5.6, -14.2)).add(house({ seed: 5, wall: "yellow", roof: "red", far: true }), P(-1.8, -14.6), { turn: 0.3, y: -0.25, lean: 0 }).add(house({ seed: 7, wall: "white", roof: "teal", far: true }), P(2.1, -15.4), { turn: -0.2, y: -0.3, lean: 0 });
    land.add(hill({ seed: 3, r: 5.4, high: 2.7, stripes: true, far: true }), P(-5.4, -18.5), { lean: 0 }).add(hill({ seed: 4, r: 6, high: 2.2, woods: 6, far: true }), P(3.2, -21), { lean: 0 });
    for (const [x, z, s, k] of [[-6.3, -12.6, 1.3, "round"], [6.6, -9.2, 1.15, "apple"], [-6.7, -4.2, 0.95, "apple"], [-0.2, -12.9, 1.2, "tall"]]) land.add(tree({ kind: k, seed: s * 9 }), P(x, z), { size: s });
    for (const [x, z] of [[-5.2, -6.4], [1.8, -6.5]]) land.add(bush({ seed: x * 3 + 9 }), P(x, z), { size: 0.7 });
    land.add(street({ kind: "lamp" }), P(-1.9, -2.6)).add(street({ kind: "bench" }), P(4.4, -2.5)).add(street({ kind: "letterbox" }), P(2.1, -5.35));
    meadow(land, rnd);
  },
  wood(land, rnd) {
    const way = new Loop(ROUTE.wood), rails = []; for (let d = 0; d <= way.long + 0.01; d += way.long / 28) { const [x, z] = way.at(d); rails.push([x, 0.02, z]); }
    land.things.join(bent(rails)); for (const [x, z, turn] of MOUTH) land.add(tunnel(), [x, z], { turn, lean: 0, y: 0.02 - land.high(x, z) });
    for (const [x, z, s, k] of [[-5.9, -4.3, 0.95, "fir"], [6.4, -4.6, 1.05, "fir"], [-6.6, -7.6, 1.35, "round"], [6.7, -8.6, 1.5, "fir"], [-1.7, -13.6, 1.0, "fir"], [1.1, -12.4, 1.15, "round"], [3.4, -14, 1.05, "fir"], [-3.9, -16.8, 1.7, "fir"], [5.9, -17.2, 1.8, "fir"], [0.2, -17.8, 1.7, "round"], [2.9, -18.6, 1.9, "fir"], [-6.3, -14.4, 1.6, "fir"], [-1.9, -19.5, 2, "fir"], [-0.6, -9.2, 0.9, "birch"], [2.2, -8.8, 0.8, "fir"], [-2.9, -8.6, 0.85, "fir"]]) land.add(tree({ kind: k, seed: Math.round(x * 7 + 60), far: z < -15 }), P(x, z), { size: s });
    for (const [i, x, z] of [[0, -2.0, -12.6], [1, 2.6, -11.3], [2, -0.6, -11.0], [3, 2.9, -13.0]]) { land.add(bush({ seed: i + 21 }), P(x, z), { size: 0.55, lean: 0.8 }); for (let j = 0; j < 3; j++) land.add(flower({ seed: 70 + i * 3 + j, kind: j % 2 ? "bell" : "daisy" }), P(x + 0.55 + j * 0.3, z + 0.35 - (j % 2) * 0.3), { size: 1.2 }); }
    land.add(log({ seed: 2, long: 1.6 }), P(-4.5, 3.4), { size: 0.9, turn: 0.5 });
    for (const [x, z] of [[-5.6, 3.0], [-4.1, 2.7], [4.1, 3.5], [3.6, 3.9], [-2.2, -2.4], [5.1, -2.6], [2.9, 4.6]]) land.add(mushroom({ seed: Math.round(x * 3 + 40) }), P(x, z), { size: 1.15 });
    for (const [x, z] of [[-3.6, -3.3], [3.3, -3.2], [6.1, 3.6]]) land.add(bush({ seed: x * 2 + 9 }), P(x, z), { size: 0.62 });
    meadow(land, rnd, { flowers: 6, kinds: ["bell", "daisy"] });
  },
  river(land, rnd) {
    const [cx, cz, rx, rz] = POND, [[a, b], [c, d]] = BROOK, side = [0.95 * (d - b), -0.95 * (c - a)].map((v) => v / hypot(c - a, d - b));
    land.water(oval(0, 0, rx + 0.5, rz + 0.45, 18).map(([x, z]) => P(cx + x, cz + z)), { y: LAKE, rings: 14, shallow: 0.55 });
    land.water([[a, b, 1], [(a + c) / 2, (b + d) / 2, 1], [c, d, 1], [c, d, -1], [(a + c) / 2, (b + d) / 2, -1], [a, b, -1]].map(([x, z, s]) => P(x + side[0] * s, z + side[1] * s)), { y: LAKE - 0.02, rings: 4, shallow: 0.4 });
    land.add(ISLE(), P(cx, cz), { y: 1 + LAKE, lean: 0, name: "Rock", how: "press" }).add(lighthouse(), P(cx, cz), { y: 1.44 + LAKE, lean: 0 });
    land.add(bridge(), P(-4.1, -15.2), { lean: 0, turn: 0.79, y: 0.02 - land.high(...P(-4.1, -15.2)) });
    for (let i = 0; i < 16; i++) { const a = i * 0.41 + 0.1, [x, z] = P(cx + cos(a) * rx * 1.02, cz + sin(a) * rz * 1.02); if (x < FORD.x0 - 0.5 || x > FORD.x1 + 0.5 || z < FORD.z0) land.add(i % 2 ? reeds({ seed: i }) : stone({ seed: i }), [x, z], { size: i % 2 ? rnd(0.75, 1) : rnd(0.35, 0.6), lean: 0, turn: i, y: 0.05 }); }
    land.add(hill({ seed: 8, r: 5.5, high: 2.5, woods: 7, far: true }), P(-3.6, -20), { lean: 0 }).add(hill({ seed: 9, r: 6, high: 3.1, woods: 6, far: true }), P(4.4, -21.5), { lean: 0 });
    for (const [x, z, s, k] of [[-5.4, -5, 1.1, "birch"], [-4.6, -7.4, 0.95, "round"], [-6.5, -10.6, 1.4, "round"], [6.6, -15.6, 1.5, "fir"], [3.4, -16.4, 1.35, "birch"], [-0.9, -16.6, 1.5, "fir"]]) land.add(tree({ kind: k, seed: Math.round(x * 5 + 50), far: z < -15 }), P(x, z), { size: s });
    meadow(land, rnd, { flowers: 7, free: (x) => x < FORD.x0 - 0.5 || x > FORD.x1 + 0.5 });
  },
  mountains(land, rnd) {
    for (const [x, z, r, high, seed] of [[-5.4, -18.6, 5, 7.4, 1], [0.9, -21, 6.2, 10.2, 2], [6.8, -18.2, 4.6, 6.6, 3]]) land.add(mountain({ seed, r, high, woods: 5, far: seed !== 1 }), P(x, z), { lean: 0 });
    land.add(cliff({ seed: 2, wide: 4.2, high: 3.2, deep: 3 }), P(5.2, -11.4), { lean: 0 }).add(STATION(3.3), P(5.0, -10.9), { y: 3.2, lean: 0, name: "House", how: "press" });
    land.add(STATION(), P(-4.7, -7), { lean: 0, name: "House", how: "press" });
    const [x0, z0, y0] = CABLE.from, [x1, z1, y1] = CABLE.to; land.things.add(tube([[x0, y0, z0], [(x0 + x1) / 2, (y0 + y1) / 2 - 0.12, (z0 + z1) / 2], [x1, y1, z1]], 0.028, 0.028, { sides: 6, smooth: 6 }), C.ink);
    land.add(house({ seed: 11, wall: "white", roof: "red" }), P(-0.4, -9.4), { size: 0.95, turn: -0.12 });
    for (const [x, z, s] of [[-6.6, -9.4, 1.1], [-2.9, -11.4, 1.2], [2.3, -12.6, 1.25], [1.9, -7.4, 0.8], [6.7, -6, 0.95], [-6.2, -4.1, 0.8]]) land.add(tree({ kind: "fir", seed: Math.round(x * 5 + 40), snow: z < -9 }), P(x, z), { size: s });
    for (const [x, z, s] of [[-5.5, -3.2, 0.7], [3.6, -4.4, 0.95], [4.5, -3.6, 0.5], [5.7, 3.1, 0.55], [-3.2, 3.6, 0.45]]) land.add(stone({ seed: Math.round(x * 3 + 30), moss: z > 0 }), P(x, z), { size: s, turn: x });
    const [snowman, sled] = SLOPE.winter; land.add(snowman(), P(-2.3, -9.3), { turn: 0.3, lean: 0 }).add(sled(), P(2.9, -8.6), { turn: -0.6 }); // Winter has begun up here.
    meadow(land, rnd, { flowers: 5, kinds: ["bell", "daisy"], tufts: 34 });
  },
  night(land, rnd) {
    const lane = ROUTE.night, home = (i, x, z, o) => land.add(house({ seed: i, lit: true, ...o }), P(x, z), { size: 0.92 });
    land.path(lane, 1.5, { paint: like(C.road, "#7d7a96"), kerb: C.plaster, closed: true });
    home(12, -3.2, -8, { wall: "blue", roof: "navy" }); home(13, 0.3, -8.5, { wall: "rose", roof: "slate", floors: 2 }); home(14, 3.6, -7.9, { wall: "teal", roof: "red", shop: "toy" });
    land.add(tower({ seed: 2, far: true }), P(-5.8, -14)).add(house({ seed: 15, wall: "yellow", roof: "navy", lit: true, far: true }), P(-1.4, -14.6), { y: -0.2, lean: 0 }).add(house({ seed: 16, wall: "cream", roof: "red", lit: true, far: true }), P(2.6, -15), { turn: -0.3, y: -0.25, lean: 0 });
    land.add(hill({ seed: 6, r: 5.6, high: 2.6, woods: 8, far: true }), P(5, -20), { lean: 0 }).add(hill({ seed: 7, r: 5.6, high: 2.1, woods: 8, far: true }), P(-3.6, -21), { lean: 0 });
    for (const [x, z, s] of [[-6.5, -10.6, 1.3], [6.7, -10.2, 1.4], [0.6, -13.2, 1.2]]) land.add(tree({ kind: "fir", seed: Math.round(x * 5 + 40) }), P(x, z), { size: s });
    // Lamps along the road, and a string of coloured lanterns from one to the next.
    const posts = [-6, -2, 2, 6].map((x) => P(x, -2.55)); for (const p of posts) { land.add(street({ kind: "lamp", lit: true }), p); pool(land.floor, p[0], p[1] + 0.1, 1.7); }
    posts.slice(1).forEach((q, i) => { const p = posts[i], sag = (t) => 2.55 - 0.5 * sin(PI * t); land.things.add(tube([0, 0.25, 0.5, 0.75, 1].map((t) => [mix(p[0], q[0], t), sag(t), p[1]]), 0.014, 0.014, { sides: 5, smooth: 3 }), C.ink); for (let k = 1; k < 5; k++) land.things.add(BULB, [lit, C.amber, like(C.glow, { g: 0.8 }), like(C.pink, { g: 0.8 })][(k + i) % 4], [mix(p[0], q[0], k / 5), sag(k / 5) - 0.09, p[1]]); });
    meadow(land, rnd, { flowers: 5, kinds: ["bell", "daisy"], tufts: 34 });
  },
};
const BULB = ball(0.1);
/** The rock the lighthouse stands on. */
const ISLE = () => new Part().add(lathe([[1.75, -0.9], [1.6, -0.2, 0.2], [1.45, 0.18, 0.15], [1.1, 0.36, 0.2], [0, 0.4]]), C.rock).add(lathe([[1.18, 0.3], [1.05, 0.42, 0.06], [0, 0.46]]), C.grass2);
/** Where the cable begins and ends: a small open hut on four posts, its wheel under the roof. */
function STATION(high = 2.75) {
  const p = new Part(), y = high - 0.15;
  p.add(box(1.7, 0.16, 1.5, 0.05, 1), C.plank, [0, 0.12, 0]); for (const x of [-0.7, 0.7]) for (const z of [-0.6, 0.6]) p.add(box(0.13, y, 0.13, 0.03, 1), C.post, [x, y / 2, z]);
  for (const s of [-1, 1]) p.add(box(2.1, 0.09, 1.12, 0.035, 1), C.red, [0, y + 0.36, s * 0.46], [s * 32, 0, 0]);
  return p.add(can(0.42, 0.1, 0.03), C.yellow, [0, y - 0.1, 0]).add(can(0.07, 0.5, 0.02), C.iron, [0, y + 0.1, 0]);
}
/** Where the rails go into the hill, on the left and on the right: [x, z, turn], the opening toward the open part of the round. */
const MOUTH = [-1, 1].map((side) => { const way = new Loop(ROUTE.wood), all = []; for (let d = 0; d < way.long; d += 0.05) { const [x, z, turn] = way.at(d); if (Math.sign(across(x, z) - 0.2) === side && z < -9) all.push([x, z, side < 0 ? turn + PI : turn, Math.abs(mound(x, z) - 0.1)]); } return all.reduce((a, b) => (b[3] < a[3] ? b : a)); });

// The hill comes up behind each mouth, so that no arch stands by itself in the meadow.
const HUMPS = MOUTH.map(([x, z]) => { const dx = HILL[0] - x, dz = HILL[1] - z, l = hypot(dx, dz); return [x + (dx / l) * 2.1, z + (dz / l) * 2.1]; }), hump = (x, z) => Math.max(...HUMPS.map(([a, b]) => 3 * soft((1.95 - hypot(x - a, z - b)) / 1)));

/** One country's own shapes. */
export function country(name, seed) {
  const s = chance(17 + seed * 101), rnd = (a = 0, b = 1) => a + s() * (b - a), land = new Scenery(null, { hills: HIGH[name] });
  lay(land, name);
  if (name === "river") { road(land.floor, P(-7, 0)[0], FORD.x0); road(land.floor, FORD.x1, P(7, 0)[0]); } else road(land.floor, P(-7, 0)[0], P(7, 0)[0]);
  LANDS[name](land, rnd);
  const mill = name === "village" && windmill(), millAt = mill && land.spot(P(-4.5, -14.4), { turn: 0.35, lean: 0, y: -0.2 }).at;
  if (mill) land.add(mill.still, P(-4.5, -14.4), { turn: 0.35, lean: 0, y: -0.2 });
  const out = land.shapes({ from: 15 });
  // What travels, and what turns.
  const wheels = (made) => ({ goer: made.body.build([0, 0, 0], 0.5), wheel: made.wheel.build([0, 0, 0], 0.4), wheels: made.wheels });
  if (name === "village") { Object.assign(out, wheels(car({ kind: "van", color: "red" }))); Object.assign(out, { sails: mill.sails.build([0, 0, 0], 0.3), hub: mill.at, millAt }); }
  if (name === "night") Object.assign(out, wheels(car({ kind: "bus", color: "yellow" })));
  if (name === "wood") { const e = engine({ color: "red" }), w = wagon({ kind: "logs", color: "teal" }), v = wagon({ kind: "open", color: "yellow" }); Object.assign(out, { goer: e.body.build([0, 0, 0], 0.5), wheel: e.wheel.build([0, 0, 0], 0.4), wheels: e.wheels, rod: e.rod.build(), funnel: e.funnel, car0: w.body.build([0, 0, 0], 0.5), wheels0: w.wheels, car1: v.body.build([0, 0, 0], 0.5), wheels1: v.wheels }); }
  if (name === "river") Object.assign(out, { goer: boat({ color: "red" }).build([0, 0, 0], 0.5), ford: ford(seed) });
  if (name === "mountains") out.goer = cabin({ color: "yellow" }).build([0, 0, 0], 0.5);
  return out;
}
/** What lies in the lake country's cut while no stream runs there: the same meadow and the same road, without a seam. */
function ford() {
  const land = new Scenery(null, { hills: HIGH.river }), { x0, x1, z0, z1 } = FORD;
  const how = { x: [x0, x1], paint: C.grass, tint: tinted("river") }; land.ground({ ...how, z: [z0, SHORE], cell: 0.32 }).ground({ ...how, z: [SHORE, z1], cell: 0.6 }); road(land.floor, x0, x1); return land.shapes().land;
}
/** The stream itself, for the stop with the zip line: banks, sand, and water that runs out of the lake. */
export function stream() {
  const { x0, x1, z0, z1 } = FORD, mid = (x0 + x1) / 2, half = (x1 - x0) / 2, land = new Scenery(null, { hills: (x, z) => Math.min(HIGH.river(x, z), -0.95 * soft((1 - Math.abs(x - mid) / half) / 0.42)) }), green = tinted("river");
  land.ground({ x: [x0, x1], z: [z0, z1], cell: 0.3, paint: C.grass, tint: (x, z, y) => blend(blend(green(x, z, 0), EARTH, soft(-y / 0.14) * 0.8), SAND, soft((-y - 0.12) / 0.16)) });
  land.floor.add(sheet(8, 26, (u, v) => [mix(x0 + 0.15, x1 - 0.15, u), LAKE - 0.02, mix(z1, z0 + 0.2, v)]), { ...C.water, sway: (x) => clamp(1 - (LAKE + 0.95 * soft((1 - Math.abs(x - mid) / half) / 0.42)) / 0.42) });
  let i = 0; for (let z = -4.2; z < 7; z += 0.75) for (const x of [x0 + 0.1, x1 - 0.1]) { i++; land.add(stone({ seed: i }), [x + sin(z * 5) * 0.1, z], { size: 0.22 + 0.14 * ((i * 0.618) % 1), y: 0.02, lean: 0, turn: i }); }
  return land.shapes();
}
