/* The five countries of the races on his round world. The road stands still under the truck and the land rolls toward him, one stretch after the other,
   every second one mirrored. A country is one stretch, made beside the page (stretch), with what he jumps over there.  const land = new Land(stage, group); await land.show("snow"); land.step(s, time, dt) */
import { Group, Mesh, Vector3 } from "../engine/three.js";
import { Scenery, stand } from "../engine/scenery.js";
import { bake, prebake } from "../engine/forge.js";
import { C, like } from "../engine/colors.js";
import { Part, ball } from "../engine/shape.js";
import { Drift, Sky, byHour } from "../engine/sky.js";
import { cloud } from "../engine/life.js";
import { bush, chance, flower, lantern, mushroom, rocks, stone, tree, tuft, fence, stump } from "../engine/nature.js";
import { cliff, hill, mountain } from "../engine/heights.js";
import { barrel, house, street } from "../engine/town.js";
import { LONG, bend } from "./race-rules.js";
import { cactus, car, cow, dragon, egg, igloo, penguin, snowman, wing } from "./race-things.js";

const PI = Math.PI;
/** Where the row he jumps over lies, and how long it is. */
export const ROW = { from: 0, step: 1.3, many: 4 };

const LOOK = {
  hills: { hour: 10, ground: C.grass, road: C.road, kerb: C.cream },
  canyon: { hour: 17, ground: like(C.sand, "#e59a5e"), road: like(C.road, "#77525a"), kerb: C.sand },
  snow: { hour: 12, ground: C.snow, road: C.slate, kerb: C.red },
  town: { hour: 22, ground: like(C.grass, "#5f9460"), road: C.road, kerb: C.plaster, dim: 0.72 },
  dragon: { hour: 18, ground: like(C.moss, "#84a447"), road: like(C.road, "#5d5578"), kerb: C.yellow },
};

/** What stands beside one stretch. put(part, side, out, along): side -1 left, 1 right; out: from the middle of the road; along: 0 … LONG. */
const SIDES = {
  hills(put, many, r) {
    for (const [s, out, a, k] of [[-1, 15, 8, 1], [1, 16, 20, 2], [-1, 21, 24, 3], [1, 23, 5, 4]]) put(hill({ seed: k, r: 6, high: 2.6 + (k % 2), woods: 4, far: true, stripes: k === 3 }), s, out, a, { name: "Hill" });
    for (const [s, out, a, k, kind] of [[-1, 7.6, 4, 1, "round"], [1, 8.2, 13, 2, "apple"]]) put(tree({ kind, seed: k }), s, out, a, { name: "Tree", how: "sway" });
    for (let i = 0; i < 7; i++) put(tree({ kind: ["round", "fir", "tall", "blossom"][i % 4], seed: i, far: true }), i % 2 ? 1 : -1, r.in(9.5, 14), i * 4.1 + r.in(0, 2), { name: "Tree" });
    for (const [s, out, a] of [[-1, 5.6, 10], [1, 6.4, 6], [1, 5.9, 25]]) { const p = cow(); put(p, s, out, a, { turn: s > 0 ? PI + 0.5 : -0.5, name: "Cow", size: 1.15 }); }
    for (const a of [15, 16.8]) put(fence({ seed: a | 0, long: 1.8 }), 1, 5, a, { turn: PI / 2, name: "Fence" });
    put(bush({ seed: 1 }), -1, 5.2, 17, { name: "Bush" });
    many(tuft({ seed: 1 }), 24, 4.4, 9); many(flower({ seed: 2, kind: "daisy" }), 7, 4.5, 7.5);
  },
  canyon(put, many, r) {
    for (const [s, out, a, k] of [[-1, 11, 7, 1], [1, 12, 19, 2], [-1, 14, 23, 3]]) put(cliff({ seed: k, wide: 6, high: 3 + (k % 3), deep: 3, top: "sand" }), s, out, a, { turn: s > 0 ? -PI / 2 : PI / 2, name: "Rock", lean: 0 });
    // Two great arches of red rock, one each side.
    for (const [s, a] of [[-1, 14], [1, 27]]) {
      const p = new Part("Rock");
      p.add(archOf(3.4, 4.6, 0.75), C.rock).add(ball(1, 14), C.rock, [-3.4, 0.2, 0], [0, 0, 0], [1.1, 0.8, 1]).add(ball(1, 14), C.rock, [3.4, 0.2, 0], [0, 0, 0], [1.1, 0.8, 1]);
      put(p, s, 9.5, a, { turn: s * 0.9, name: "Rock", lean: 0 });
    }
    for (let i = 0; i < 5; i++) put(cactus(), i % 2 ? 1 : -1, r.in(5, 8), i * 5.8 + r.in(0, 2), { turn: r.in(-0.5, 0.5), name: "Plant", how: "sway", size: r.in(0.8, 1.2) });
    for (let i = 0; i < 5; i++) put(rocks({ seed: i }), i % 2 ? -1 : 1, r.in(5, 7.5), i * 5.7 + 2, { name: "Rock" });
    many(stone({ seed: 3, size: 0.5, moss: false }), 20, 4.4, 10);
  },
  snow(put, many, r) {
    for (const [s, out, a, k] of [[-1, 17, 9, 1], [1, 18, 22, 2], [-1, 22, 25, 3]]) put(mountain({ seed: k, r: 6, high: 7 + k, far: true }), s, out, a, { name: "Mountain", lean: 0 });
    for (const [s, out, a] of [[-1, 7.8, 5], [1, 8.4, 15], [-1, 8.2, 24]]) put(tree({ kind: "fir", seed: a, snow: true }), s, out, a, { name: "Tree", how: "sway" });
    for (let i = 0; i < 8; i++) put(tree({ kind: "fir", seed: i, far: true, snow: true }), i % 2 ? 1 : -1, r.in(9.5, 14), i * 3.6 + r.in(0, 2), { name: "Tree" });
    for (const [s, out, a] of [[-1, 5.2, 11], [-1, 6, 12.4], [1, 5.3, 6], [1, 6.2, 22]]) put(penguin(), s, out, a, { turn: -s * 0.6, name: "Penguin", size: 1.15 });
    put(igloo(), 1, 7, 26, { turn: -0.7, name: "Igloo" }); put(snowman(), -1, 6.5, 18, { turn: 0.5, name: "Snowman" });
    for (let i = 0; i < 4; i++) put(stone({ seed: i, snow: true, size: 1.4 }), i % 2 ? 1 : -1, r.in(5, 7), i * 7 + 3, { name: "Rock" });
  },
  town(put, many, r) {
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; put(house({ seed: i, lit: true, far: true }), s, 8.6 + (i % 3) * 0.7, (i >> 1) * 7.4 + (s > 0 ? 3.5 : 1.5), { turn: -s * PI / 2.4, name: "House", lean: 0 }); }
    for (let i = 0; i < 4; i++) put(house({ seed: i + 3, lit: true, far: true }), i % 2 ? 1 : -1, r.in(14, 18), i * 7 + 4, { turn: (i % 2 ? -1 : 1) * PI / 2.6, name: "House", lean: 0 });
    for (const [s, a] of [[-1, 6], [1, 14], [-1, 22]]) put(street({ lit: true }), s, 4.7, a, { turn: s > 0 ? PI : 0, name: "Lamp" });
    for (let i = 0; i < 6; i++) put(tree({ kind: "round", seed: i, far: true }), i % 2 ? 1 : -1, r.in(5.8, 6.6), i * 4.8 + 1, { name: "Tree" });
    for (let i = 0; i < 4; i++) put(bush({ seed: i }), i % 2 ? -1 : 1, 5.4, i * 7.3 + 3, { name: "Bush" });
    many(tuft({ seed: 2 }), 30, 4.4, 6);
  },
  dragon(put, many, r) {
    for (const [s, out, a, k] of [[-1, 15, 8, 4], [1, 17, 21, 5], [-1, 21, 24, 6], [1, 22, 5, 7]]) put(mountain({ seed: k, r: 5.5, high: 8 + (k % 3), snow: false, far: true }), s, out, a, { name: "Mountain", lean: 0 });
    for (let i = 0; i < 6; i++) put(mushroom({ seed: i, size: i % 3 === 0 ? 3 : 1.7 }), i % 2 ? 1 : -1, r.in(5, 8), i * 4.6 + 2, { name: "Mushroom" });
    for (let i = 0; i < 7; i++) put(tree({ kind: "fir", seed: i, far: true }), i % 2 ? -1 : 1, r.in(8.5, 13), i * 4 + r.in(0, 2), { name: "Tree" });
    for (const [s, a] of [[-1, 12], [1, 27]]) put(rocks({ seed: a, size: 2 }), s, 6.6, a, { name: "Rock" });
    for (const [s, a] of [[1, 9], [-1, 24]]) put(lantern({ seed: a, size: 1.5 }), s, 4.8, a, { name: "Lamp" });
    put(stump({ seed: 2 }), 1, 6, 17, { name: "Log" });
    many(tuft({ seed: 1 }), 22, 4.4, 9); many(flower({ seed: 5, kind: "bell" }), 7, 4.5, 7);
  },
};
function archOf(wide, high, r) {
  const at = (i) => { const a = (i / 8) * PI; return [-Math.cos(a) * wide, Math.sin(a) ** 0.75 * high, 0]; };
  const p = new Part(); for (let i = 0; i < 8; i++) { const a = at(i), b = at(i + 1), k = r * (1 - 0.35 * Math.sin(((i + 0.5) / 8) * PI)); p.add(ball(1, 8), C.rock, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], [0, 0, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI], [Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.75, k, k]); }
  return p.build();
}

// Who watches at the gates of each country: its name, shape, size and how it moves (turn: at the left, other: at the right).
export const FRIENDS = {
  hills: { name: "Cow", make: () => cow(), size: 0.92, pace: 2.2, hop: 0.12, rock: 0.05, turn: -0.5, other: PI + 0.5 },
  canyon: { name: "Plant", make: () => cactus(), size: 0.8, pace: 1.6, hop: 0, rock: 0.12, turn: 0.3, other: -0.3 },
  snow: { name: "Penguin", make: () => penguin(), size: 1.35, pace: 3, hop: 0.18, rock: 0.14, turn: 0.35, other: -0.35 },
  town: { name: "Penguin", make: () => penguin(), size: 1.35, pace: 3, hop: 0.18, rock: 0.14, turn: 0.35, other: -0.35 },
  dragon: { name: "Egg", make: () => egg(C.violet), size: 0.95, pace: 2.6, hop: 0, rock: 0.2, turn: 0.2, other: -0.2 },
};

/** What he jumps over in a country: four of them behind the ramp, the first at 0, the others further on. */
function row(name) {
  const p = new Part();
  for (let i = 0; i < ROW.many; i++) {
    const z = -i * ROW.step;
    if (name === "hills" || name === "town") p.thing({ name: "Car", how: "hop" }, () => p.join(car([C.red, C.blue, C.yellow, C.green][i]), [(i % 2 ? 0.35 : -0.35), 0, z]));
    else for (const [j, x] of [-1.7, 1.7].entries()) {
      const at = [x + (i % 2 ? 0.3 : -0.3), 0, z];
      if (name === "canyon") p.thing({ name: "Barrel", how: "hop" }, () => p.join(barrel({ color: (i + j) % 2 ? "red" : "teal", size: 1 }), at));
      else if (name === "snow") p.thing({ name: "Snowman", how: "hop" }, () => p.join(snowman(), at, [0, 0, 0], 0.72));
      else p.thing({ name: "Egg", how: "hop" }, () => p.join(egg([C.violet, C.teal, C.orange][(i + j) % 3]), at, [0, 0, 0], 0.85));
    }
  }
  return p;
}

/** One stretch of a country, and everything else it needs: runs in the other worker. */
export function stretch(name) {
  const L = LOOK[name], r = chance(Object.keys(LOOK).indexOf(name) * 37 + 5), inner = (z) => Math.sin(PI * Math.min(1, Math.max(0, -z / LONG))) ** 2;
  // Level by the road; further out soft rises. At both ends the same to the left and the right, so that a mirrored neighbour fits.
  const high = (x, z) => { const t = Math.min(1, Math.max(0, (Math.abs(x) - 6.5) / 8)); return t * t * (3 - 2 * t) * (0.7 + 0.8 * inner(z) * Math.sin(x * 0.4 + z * 0.3)); };
  const land = new Scenery(null, { flat: 10, round: 45, hills: high });
  land.ground({ x: [-30, 30], z: [-LONG, 0], cell: 1.7, paint: L.ground, tint: (x, _, z) => 1 + inner(z) * (0.09 * Math.sin(x * 0.5 + z * 0.33) + 0.05 * Math.sin(x * 1.3) * Math.sin(z * 1.1)) });
  const line = (off, from, to, step) => { const out = []; for (let a = from; a < to - 1e-6; a += step) out.push([bend(a) + off, -a]); out.push([bend(to) + off, -to]); return out; };
  land.path(line(0, 0, LONG, 2), 7.6, { paint: L.road, kerb: L.kerb, y: 0.04, sides: 4 });
  for (let a = 0.6; a < LONG - 1; a += 3) for (const off of [-1.15, 1.15]) land.path(line(off, a, a + 1.5, 1.5), 0.14, { paint: C.cream, y: 0.06, sides: 1 });
  SIDES[name](
    (part, side, out, along, { turn = r() * 6.3, ...o } = {}) => land.add(part, [bend(along % LONG) + side * out, -along], { turn, ...o }),
    (part, n, from, to) => land.many(part, n, (i) => { const a = 0.5 + ((i * 7.31) % (LONG - 1)), side = i % 2 ? 1 : -1; return [bend(a) + side * (from + ((i * 0.618) % 1) * (to - from)), -a, 0.8 + ((i * 0.37) % 1) * 0.5]; }),
    r,
  );
  const shapes = land.shapes({ shade: 0.35 }), solid = (p, shade = 0.4) => p.build([0, 0, 0], shade);
  shapes.row = solid(row(name), 0.6); shapes.friend = solid(new Part().join(FRIENDS[name].make(), [0, 0, 0], [0, 0, 0], FRIENDS[name].size), 0.6); shapes.cloud = solid(cloud({ seed: 2, wide: 3.6 }), 0.3);
  if (name === "dragon") { shapes.dragon = solid(dragon(), 0.3); shapes.wing = solid(wing(), 0.2); }
  return shapes;
}
export const ahead = (name) => prebake(import.meta.url, "stretch", name);

// The sun of each country.
const dayOf = (name) => byHour(LOOK[name].hour);
const lightOf = (name) => { const day = dayOf(name); return { ...day.light, sun: [day.light.sun[0], day.light.sun[1], name === "town" ? [-0.4, 0.8, 0.55] : [0.45, 0.8, 0.6]], shade: 15 }; };
const CLOUDS = [[-15, 10, -40, 1.1], [4, 13, -48, 1.5], [17, 9.5, -36, 0.9]];

export class Land {
  constructor(stage, group) {
    Object.assign(this, { stage, group, name: null, slots: [], clouds: [], roll: new Group(), own: new Set() });
    group.add(this.roll);
  }
  async show(name) {
    const shapes = await bake(import.meta.url, "stretch", name), { stage, group } = this;
    this.clear(); this.name = name; this.shapes = shapes; this.friend = FRIENDS[name];
    // Four places for stretches; at most three are seen. Every second one is mirrored.
    this.slots = [0, 1, 2, 3].map((i) => { const g = stand(stage, shapes); g.scale.x = i % 2 ? -1 : 1; g.traverse((o) => { if (o.isInstancedMesh) { o.computeBoundingSphere(); o.frustumCulled = true; } }); this.roll.add(g); return g; });
    this.clouds = CLOUDS.map(([x, y, z, k]) => { const m = new Mesh(shapes.cloud, stage.paint.solid); m.position.set(x, y, z); m.scale.setScalar(k); m.userData.name = "Cloud"; group.add(m); return m; });
    if (shapes.dragon) {
      const d = (this.dragon = new Group()), put = (g, to = d) => { const m = new Mesh(g, stage.paint.solid); m.userData.name = "Dragon"; to.add(m); return m; };
      put(shapes.dragon).castShadow = true; this.wings = [-1, 1].map((s) => { const m = put(shapes.wing); m.position.set(-0.2, 0.35, s * 0.35); m.userData.side = s; return m; });
      group.add(d); this.breath = 0;
    }
    // Snow falls in the snow country; at night in the town, fireflies.
    const air = name === "snow" ? "snow" : name === "town" ? "fireflies" : null;
    if (air) this.drift = new Drift(stage, group, air, { x: [-12, 12], y: [0, air === "snow" ? 11 : 4], z: [-24, 4], n: air === "snow" ? 130 : 30 });
    const day = dayOf(name);
    if (!this.sky) { this.sky = new Sky(stage, group, day, { from: -12, to: 15, sun: [0.3, 0.06], both: true }); this.light = lightOf(name); }
    else { this.sky.to(day); stage.tone(lightOf(name), 0.2); }
    stage.dim.set(LOOK[name].dim || 1); stage.lamp();
  }
  /** The road s behind him: the stretches where they are now, the clouds, the dragon. */
  step(s, time, dt) {
    const k = Math.floor(s / LONG), m = s - k * LONG;
    this.drift?.step(dt);
    this.roll.position.set(-bend(s), 0, s);
    for (let c = k - 1; c <= k + 2; c++) { const g = this.slots[((c % 4) + 4) % 4]; if (!g) return; g.position.z = -c * LONG; g.visible = c === k - 1 ? m < 16 : c === k + 2 ? m > 13 : true; }
    this.clouds.forEach((o, j) => { o.position.x = CLOUDS[j][0] + Math.sin(time * 0.05 + j * 2) * 4; });
    const d = this.dragon;
    if (d) {
      this.breath = Math.max(0, this.breath - dt);
      d.position.set(-5.2 + Math.sin(time * 0.5) * 0.7, 4.3 + Math.sin(time * 1.1) * 0.45 + this.breath * 0.5, -9 + Math.sin(time * 0.33) * 1.5); d.rotation.set(0, 0.75 - this.breath * 0.5, Math.sin(time * 1.1 + 1) * 0.08);
      for (const w of this.wings) { const side = w.userData.side; w.rotation.x = side * (PI / 2 - 0.25 - Math.sin(time * 4.4) * 0.55); }
    }
  }
  mouth(out = new Vector3()) { return this.dragon ? this.dragon.localToWorld(out.set(2.05, 0.95, 0)) : null; }
  clear() {
    for (const g of this.slots) { g.removeFromParent(); g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); }
    for (const m of this.clouds) m.removeFromParent();
    this.dragon?.removeFromParent();
    if (this.drift) { this.drift.removeFromParent(); this.drift.geometry.dispose(); this.drift.dispose(); this.drift = null; }
    if (this.shapes) for (const v of Object.values(this.shapes)) if (v?.isBufferGeometry) v.dispose();
    this.slots = []; this.clouds = []; this.dragon = this.shapes = null;
  }
}
