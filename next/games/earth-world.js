/* The shapes of the Earth game, made beside the page (bake): globe() gives the sea and the continents as raised pieces of painted clay, folk() everybody and everything that stands, swims or flies on it. */
import { BufferAttribute, BufferGeometry, Matrix4 } from "../engine/three.js";
import { Part, ball, box, can, lathe, tube } from "../engine/shape.js";
import { C, like, tone } from "../engine/colors.js";
import { far } from "../engine/far.js";
import { thing } from "../things/index.js";
import { penguin } from "../places/penguin.js";
import { fish, whale } from "../engine/life.js";
import { HIGH, LAKE, LANDS, R, RAD, apart, lonLat, mesh, outline, raised, region, rings, vec } from "./earth-geo.js";
import { ANIMALS } from "./earth-rules.js";
import * as made from "./earth-animals.js";

const clamp = (x) => Math.max(0, Math.min(1, x));
const geometry = (pos, nor, idx, tint) => {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx);
  if (tint) g.tint = new Float32Array(tint);
  return g;
};
const CLAY = like(C.white, { r: 0.62 }), of = (paint) => tone(paint.c, C.white);
const GRASS = of(C.grass), SAND = of(C.sand), DRY = of(C.wet), FOREST = of(C.leaf), TAIGA = of(C.fir), TUNDRA = of(C.grass2), SNOW = of(C.snow), BEACH = of(C.sand), ICY = of(like(C.snow, "#bfe4f7"));
// Where the sand and the forests are: middle (lon, lat), half as wide and half as high, in degrees.
const PATCHES = [
  [8, 22, 28, 10, SAND], [46, 23, 13, 11, SAND], [62, 42, 12, 8, DRY], [103, 42, 17, 6, SAND], [70, 27, 6, 5, SAND], [22, -23, 9, 8, DRY], [134, -24, 17, 10, SAND], [-70, -23, 4, 9, SAND], [-67, -44, 6, 9, DRY], [-108, 30, 10, 8, DRY],
  [-64, -6, 17, 11, FOREST], [22, 0, 11, 7, FOREST], [104, 14, 10, 12, FOREST], [115, 0, 24, 8, FOREST], [142, -6, 10, 5, FOREST], [-86, 15, 9, 5, FOREST], [-82, 38, 9, 9, FOREST],
  [50, 62, 24, 7, TAIGA], [100, 61, 40, 9, TAIGA], [-100, 57, 34, 7, TAIGA], [-75, 51, 12, 6, TAIGA], [20, 63, 9, 6, TAIGA],
];
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** The colour of the land at a place. rim: 0 inland, 1 on the shore, 2 the side that runs down into the sea. */
function colour(lon, lat, rim, land) {
  const ice = land === "antarctica" || lat > 73 || (lon > -55 && lon < -15 && lat > 62 && land === "northam");
  if (ice) return rim === 2 ? ICY : SNOW;
  if (rim === 2) return BEACH;
  let c = GRASS;
  for (const [x, y, w, h, paint] of PATCHES) { const dx = ((((lon - x) % 360) + 540) % 360) - 180, d = Math.hypot(dx / w, (lat - y) / h); if (d < 1.25) c = mix(c, paint, clamp((1.25 - d) / 0.45)); }
  if (lat > 62) c = mix(c, TUNDRA, clamp((lat - 62) / 5)); if (lat > 69) c = mix(c, SNOW, clamp((lat - 69) / 4));
  const k = 1 + 0.05 * Math.sin(lon * 0.43 + lat * 0.77) * Math.sin(lon * 0.21 - lat * 0.33); // As if rolled out by hand.
  c = [c[0] * k, c[1] * k, c[2] * k];
  return rim === 1 ? mix(c, BEACH, 0.6) : c;
}
const piece = (name, m, land) => { const tint = []; for (const [lon, lat, rim] of m.info) tint.push(...colour(lon, lat, rim, land)); return new Part(name).add(geometry(m.pos, m.nor, m.idx, tint), CLAY); };
const cut = () => rings.map((coast, ring) => ({ ...mesh(coast), coast, ring }));

/** The bare plate of one continent (the tests look at it). */
export const plate = (id, all = cut()) => raised(all.filter((r) => r.ring !== LAKE), (c, ring) => region(...lonLat(c), ring) === id);

export function globe() {
  const all = cut(), out = {};
  for (const L of LANDS) {
    const part = piece(L.name, plate(L.id, all), L.id);
    if (L.id === "asia") { // The one sea inside the land lies on top of it.
      const lake = all[LAKE], r = R + HIGH + 0.006, pos = lake.points.flatMap((q) => [q[0] * r, q[1] * r, q[2] * r]);
      part.add(geometry(pos, lake.points.flat(), lake.tris.flat()), { ...like(C.water, "#2890dc"), g: 0.35 });
    }
    out[L.id] = part.build([0, 0, 0], 0);
  }
  // The sea: a ball, light and foaming where it meets a shore.
  const W = 72, H = 40, pos = [], nor = [], idx = [];
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const q = vec((i / W) * 360 - 180, (j / H) * 180 - 90); pos.push(q[0] * R, q[1] * R, q[2] * R); nor.push(...q); }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = j * (W + 1) + i, b = a + 1, c = a + W + 1, d = c + 1; if (j > 0) idx.push(a, b, d); if (j < H - 1) idx.push(a, d, c); }
  const coast = rings.flatMap((r) => r.p), near = (x, y, z) => {
    let best = 9; for (const q of coast) { const d = (q[0] - x / R) ** 2 + (q[1] - y / R) ** 2 + (q[2] - z / R) ** 2; if (d < best) best = d; }
    return clamp(1 - Math.sqrt(best) / RAD / 5) * 0.6;
  };
  out.sea = new Part("Water").add(geometry(pos, nor, idx), { ...like(C.water, "#1470c6"), sway: near }).build([0, 0, 0], 0);
  // The ice round the North Pole floats on it.
  const edge = Array.from({ length: 26 }, (_, i) => [-180 + (i * 360) / 26, 77 + 2.6 * Math.sin(i * 2.7) + (i % 2)]), ring = outline(edge, 3, [0, 90]);
  out.ice = piece("Ice", raised([{ ...mesh(ring), coast: ring }], () => true, 0.075), "antarctica").build([0, 0, 0], 0);
  return out;
}

const thin = (list, tall, error = 0.016) => {
  const g = far(list, error); g.computeBoundingBox();
  const { min, max } = g.boundingBox, k = tall / (max.y - min.y);
  g.translate(0, -min.y, 0); g.scale(k, k, k); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
};
const whole = (part) => [[part.build([0, 0, 0], 0.45)]];
const nodes = (kind) => Object.values(kind.spec().nodes).filter((n) => n.part).map((n) => [n.part.build([0, 0, 0], 0.35)]);
// Those that are centred: their middle stays at 0, only their size is set.
const middled = (list, long, error = 0.014) => { const g = far(list, error); g.computeBoundingBox(); const b = g.boundingBox, k = long / Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z); g.translate(0, -(b.min.y + b.max.y) / 2, -(b.min.z + b.max.z) / 2); g.scale(k, k, k); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };

export async function folk() {
  const out = {};
  for (const a of ANIMALS) {
    let list;
    if (a.id === "elephant" || a.id === "fox") list = Object.entries((await thing(a.id)).parts()).filter(([n]) => n !== "water").map(([, p]) => [p.build([0, 0, 0], 0.4)]);
    else if (a.id === "penguin") { const p = penguin(); list = [[p.body], ...[-1, 1].map((s) => [p.flipper, new Matrix4().makeTranslation(s * 0.4, 0.82, 0)])]; }
    else if (a.id === "whale") list = nodes(whale);
    else if (a.id === "dolphin") { out.dolphin = middled(whole(made.dolphin()), a.tall); continue; }
    else list = whole(made[a.id]());
    out[a.id] = a.id === "whale" ? middled(list, a.tall) : thin(list, a.tall);
  }
  for (const [name, tall] of [["pyramid", 0.34], ["tower", 0.6], ["wall", 0.3], ["statue", 0.56], ["lighthouse", 0.46], ["volcano", 0.3], ["redrock", 0.17]]) out[name] = thin(whole(made[name]()), tall, 0.01);
  out.ship = middled(whole(made.ship()), 0.62); out.plane = middled(whole(made.plane()), 0.55); out.fish = middled(nodes(fish), 0.32);
  for (const name of ["satellite", "balloon", "rainbow", "rocket", "submarine"]) out[name] = middled(whole(made[name]()), name === "rainbow" ? 1.2 : 0.55);
  out.flag = thin(whole(made.flag()), 0.46, 0.006); out.flag2 = thin(whole(made.flag(C.violet)), 0.46, 0.006);
  out.mountain = new Part("Mountain").add(lathe([[0, -0.03], [0.15, -0.01, 0.03], [0.02, 0.23, 0.03], [0, 0.235]], 9), like(C.stone, "#9a8d83")).add(lathe([[0.074, 0.13], [0.018, 0.232, 0.02], [0, 0.242]], 9), C.snow).build([0, 0, 0], 0);
  out.tree = new Part("Tree").add(can(0.012, 0.06, 0.004, 5), C.bark, [0, 0.02, 0]).add(lathe([[0, 0.03], [0.062, 0.05, 0.025], [0.008, 0.17, 0.012], [0, 0.175]], 7), C.fir).build([0, 0, 0], 0);
  const puff = { ...like(C.white, "#f4f8ff"), r: 0.9, g: 0.16 }, cloud = new Part("Cloud");
  for (const [x, y, z, r] of [[0, 0.02, 0, 0.19], [0.19, -0.01, 0.03, 0.135], [-0.19, -0.015, -0.01, 0.14], [0.06, 0.08, -0.03, 0.13], [-0.08, 0.05, 0.06, 0.12]]) cloud.add(ball(r, 10), puff, [x, y, z], [0, 0, 0], [1, 0.62, 0.85]);
  out.cloud = cloud.build([0, 0, 0], 0);
  out.moon = new Part("Moon").add(ball(0.42, 26), C.crust).build([0, 0, 0], 0);
  const sun = { ...like(C.warm, "#ffd93f"), g: 0.85 }, rays = new Part("Sun").add(ball(0.36, 22), sun), ink = like(C.wood, "#7a4310");
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r = i % 2 ? 0.51 : 0.55; rays.add(box(0.07, i % 2 ? 0.14 : 0.2, 0.05, 0.022, 1), { ...like(C.warm, "#ffe98a"), g: 0.85 }, [Math.sin(a) * r, Math.cos(a) * r, 0], [0, 0, (-a * 180) / Math.PI]); }
  for (const s of [-1, 1]) rays.add(tube([[s * 0.17, 0.04, 0.33], [s * 0.115, 0.1, 0.345], [s * 0.06, 0.04, 0.355]], 0.018, 0.018, { sides: 6 }), ink);
  rays.add(tube([[-0.14, -0.06, 0.335], [-0.075, -0.135, 0.34], [0, -0.16, 0.34], [0.075, -0.135, 0.34], [0.14, -0.06, 0.335]], 0.02, 0.02, { sides: 6 }), ink);
  out.sun = rays.build([0, 0, 0], 0);
  out.light = new Part().add(ball(0.03, 6), C.lamp, [0, 0, 0]).add(ball(0.022, 5), C.warm, [0.048, -0.008, 0.02]).add(ball(0.018, 5), C.warm, [-0.035, -0.008, 0.035]).build([0, 0, 0], 0);
  // A half ball of dusk, round +y, that the night wears (in glass).
  const dusk = (angle, r) => {
    const W = 44, H = 12, pos = [], nor = [], idx = [];
    for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const t = (j / H) * angle * RAD, a = (i / W) * Math.PI * 2, q = [Math.sin(t) * Math.sin(a), Math.cos(t), Math.sin(t) * Math.cos(a)]; pos.push(q[0] * r, q[1] * r, q[2] * r); nor.push(...q); }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = j * (W + 1) + i, b = a + 1, c = a + W + 1, d = c + 1; idx.push(a, c, d); if (j > 0) idx.push(a, d, b); }
    return new Part().add(geometry(pos, nor, idx), C.ink).build([0, 0, 0], 0);
  };
  out.dusk = dusk(95, R + 0.165); out.night = dusk(74, R + 0.17);
  icons(out);
  return out;
}

/* What a question is about, shown in a bubble beside the globe, since he cannot read and a line may not be recorded yet. All about 1 across, facing +z. */
function icons(out) {
  const make = (part) => part.build([0, 0, 0], 0.3), ice = new Part(), white = like(C.white, "#e8f7ff"), blue = like(C.sky, "#8fd4ff");
  out.bubble = make(new Part().add(can(0.66, 0.1, 0.045, 30), C.cream, [0, 0, -0.14], [90, 0, 0]).add(ball(0.11, 10), C.cream, [0.45, -0.66, -0.14]).add(ball(0.065, 8), C.cream, [0.62, -0.84, -0.14]));
  for (let i = 0; i < 3; i++) { ice.add(box(0.11, 0.86, 0.09, 0.04, 2), blue, [0, 0, 0], [0, 0, i * 60]); for (const s of [-1, 1]) for (const t of [-40, 40]) ice.add(box(0.07, 0.2, 0.07, 0.028, 1), white, [Math.sin((i * 60 * Math.PI) / 180) * -0.29 * s, Math.cos((i * 60 * Math.PI) / 180) * 0.29 * s, 0.03], [0, 0, i * 60 + t]); }
  out.ice_ = make(ice.add(ball(0.11, 10), white, [0, 0, 0.05]));
  const coil = Array.from({ length: 49 }, (_, i) => { const t = i / 48, a = t * Math.PI * 8; return [Math.cos(a) * 0.25, -0.34 + t * 0.55, Math.sin(a) * 0.25]; });
  out.hops = make(new Part().add(tube(coil, 0.045, 0.045, { sides: 7 }), C.steel).add(ball(0.2, 14), C.red, [0, 0.36, 0]).add(box(0.55, 0.09, 0.4, 0.035, 1), C.plank, [0, -0.39, 0]));
  const ladder = new Part(); for (const s of [-0.2, 0.2]) ladder.add(can(0.045, 0.92, 0.02, 8), C.wood, [s, 0, 0]); for (let i = 0; i < 5; i++) ladder.add(can(0.032, 0.42, 0.012, 7), C.plank, [0, -0.34 + i * 0.17, 0], [0, 0, 90]);
  out.neck = make(ladder);
  out.nose = make(new Part().add(tube([[-0.3, 0.38, 0], [-0.05, 0.1, 0.05], [-0.14, -0.28, 0.05], [0.14, -0.36, 0], [0.36, -0.12, 0]], 0.18, 0.07, { sides: 12 }), like(C.blue, "#6fa8d8")));
  const feather = new Part().add(lathe([[0, -0.4], [0.17, -0.15, 0.2], [0.14, 0.24, 0.12], [0, 0.46]], 12), C.sky, [0, 0, 0], [0, 0, -38], [1, 1, 0.24]).add(tube([[-0.34, -0.43, 0.05], [0.28, 0.35, 0.05]], 0.025, 0.012, { sides: 6 }), C.white);
  out.flies = make(feather);
  const moon = new Part(); for (let i = 0; i <= 14; i++) { const a = 0.75 + (i / 14) * 4.0; moon.add(ball(0.05 + 0.13 * Math.sin((i / 14) * Math.PI), 10), like(C.warm, "#ffe27a"), [Math.cos(a) * 0.3 + 0.06, Math.sin(a) * 0.3, 0]); }
  for (const [x, y] of [[0.25, 0.18], [0.36, -0.14]]) moon.add(ball(0.06, 7), C.lamp, [x, y, 0]);
  out.night_ = make(moon);
  out.sea_ = make(new Part().add(lathe([[0, -0.42], [0.3, -0.24, 0.26], [0.27, 0.02, 0.2], [0, 0.46]], 20), like(C.sky, "#2a8fe0")).add(ball(0.07, 9), C.white, [-0.12, -0.12, 0.27]));
}
