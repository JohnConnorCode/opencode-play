/* The gorge and all that lives in it, and what the bridge is made of. x runs along the gap (0: the left bank's edge), the road is at y = 0, the camera looks from +z.
   What stands still is made beside the page (bridge-land.js). Here the ropes swing, the mill turns, the spray flies, ducks swim and birds cross. */
import { Color, Group, Mesh, Object3D, Vector3 } from "../engine/three.js";
import { Many } from "../engine/many.js";
import { Part, ball, box, can, disc, lathe, plate, ring, star, tube } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";
import { Spring, clamp, mix } from "../engine/move.js";
import { bake, prebake } from "../engine/forge.js";
import { Sky } from "../engine/sky.js";
import { cloud, duck } from "../engine/life.js";
import { fit, word } from "../engine/print.js";
import { HIGH } from "./bridge-rules.js";
import { DEEP, FALL, RIVER, THEMES } from "./bridge-land.js";

export { DEEP, RIVER };
const LAND = new URL("./bridge-land.js", import.meta.url).href;
/** The land of landscape k, made while he is still at home. */
export const ahead = (k) => prebake(LAND, "land", k);
/* Each length its own colour, the same everywhere. */
export const TINT = { 1: "#ffc21a", 2: "#f4661b", 3: "#d9322a", 4: "#12958c", 5: "#5b9a34", 10: "#2f55a8" };
const ROPE = like(C.canvas, "#c99752"), X = new Vector3(1, 0, 0), TALL = 11.5;

// A flat round head: dots, knots and nails.
const dot = (r, seg = 10) => lathe([[r, 0], [r * 0.85, r * 0.2], [0, r * 0.22]], seg);
let paint; // The stage's one material.
const made = (shape, cast = true, receive = true) => { const m = new Mesh(shape, paint); m.castShadow = cast; m.receiveShadow = receive; return m; };
const mesh = (part, cast = true, shade = 1) => made(part.build([0, 0, 0], shade), cast);
const named = (m, name) => ((m.userData.name = name), m);
const many = (part, n, name) => { const m = new Many(part.build([0, 0, 0], 0), paint, n); m.frustumCulled = false; if (name) m.userData.name = name; else m.userData.deaf = true; return m; };
const random = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/* A gull: its wings go up and down with its height. */
function gull() {
  const p = new Part("Bird");
  p.add(ball(0.13), C.white, [0, 0, 0], [0, 0, 0], [2, 0.9, 0.9]).add(ball(0.09), C.white, [0.25, 0.06, 0]).add(lathe([[0.035, 0], [0, 0.11]]), C.orange, [0.32, 0.05, 0], [0, 0, -90]);
  for (const s of [-1, 1]) p.add(tube([[0, 0.02, s * 0.08], [-0.02, 0.2, s * 0.34], [-0.1, 0.24, s * 0.66]], 0.075, 0.015, { smooth: 3 }), C.white).add(ball(0.035), C.ink, [-0.11, 0.24, s * 0.68]).add(ball(0.02), C.ink, [0.31, 0.09, s * 0.055]);
  return p;
}
// A creature of the kit in one piece, turned to swim toward +x.
const whole = (kit, size) => { const p = new Part(kit.name); for (const n of Object.values(kit.spec().nodes)) p.join(n.part, [0, 0, 0], [0, 90, 0], size); return p; };

/** The whole place for landscape k. right: the far bank, its x is the gap. marks: the block under each unit. mid: what stands in the middle of the gap.
    state, set by the game: gap; spans, what lies over the water; floor, where on the screen the shelf begins. quack(x, y): was a duck touched there? pluck(x, y): the rope? swing(k): the bridge gives. */
export async function world(stage, k) {
  const t = THEMES[k], shapes = await bake(LAND, "land", k), group = new Group(), right = new Group(), mid = new Group(), behind = new Group(), o = new Object3D(), tint = new Color();
  paint = stage.paint.solid;
  right.add(made(shapes.right));
  // Under the bridge one wooden block to every unit, a dot on each. That is how he counts. Each can light up.
  const marks = many(new Part().add(box(0.88, 0.34, 0.26, 0.035, 1), C.cream).add(dot(0.1, 22), C.navy, [0, 0, 0.13], [90, 0, 0]).add(box(0.1, 0.12, 0.2, 0, 0), ROPE, [0, 0.2, -0.05], [0, 0, 0], 1, true), 34);
  marks.receiveShadow = true;
  marks.glow = (i, k) => marks.setColorAt(i, tint.setRGB(0.92 + k, 0.92 + k * 0.8, 0.92 + k * 0.1));
  for (let i = 0; i < 34; i++) { o.position.set(i + 0.5, -HIGH - 0.4, DEEP / 2 - 0.02); o.updateMatrix(); marks.setMatrixAt(i, o.matrix); marks.glow(i, 0); }
  // Every rope of the bridge is made of these.
  const ropes = many(new Part().add(tube([[0, 0, 0], [1, 0, 0]], 1, 1, { sides: 8, smooth: 0, caps: false }), ROPE), 72, "Rope");

  const river = named(made(shapes.river, false), "Water"), far = made(shapes.back, false, false), sails = named(made(shapes.sails, false, false), "Windmill");
  sails.position.set(...shapes.hub);
  const puffs = new Part("Cloud", "hop");
  [[-10, 9.6, -9, 3.2], [8, 10.4, -12, 3.6]].forEach(([x, y, z, wide], i) => puffs.join(cloud({ seed: i + 3, wide }), [x, y, z]));
  const clouds = made(puffs.build([0, 0, 0], 0.3), false, false);
  behind.add(far, sails, clouds);
  behind.position.set(0, RIVER, -22);
  // Spray under the waterfall, and flecks of foam that the river carries toward him.
  const rnd = random(5), drift = many(new Part().add(ball(0.5, 10), C.foam), 30), bits = [...Array(30)].map(() => ({ x: rnd(), y: rnd(), s: 0.6 + rnd() }));
  const ducks = many(whole(duck, 2.4), 2, "Duck"), gulls = many(gull(), 2, "Bird");
  mid.add(river, behind, drift, ducks, gulls);
  group.add(made(shapes.left), right, mid, marks, ropes);
  const day = { name: t.night ? "evening" : k === 2 ? "late" : "noon", night: !!t.night, sky: t.sky }, sky = new Sky(stage, group, day, { from: -15, to: 3, sun: [0.3, 0.09] });
  if (sky.stars) sky.stars.count = 24; // Stars enough for a small sky, and light to draw.

  const state = { gap: 4, spans: [], floor: 0 }, ray = new Vector3(), here = new Vector3(), there = new Vector3(), dir = new Vector3(), hop = new Float32Array(3), sway = new Spring(0, 1.5, 0.12), was = new Vector3(), want = { z: -22, s: 1, x: 1 };
  let open = null, key = "", placed = false; // open: the open water on the screen, where the ducks may be.
  const put = (m, i, x, y, z, turn, lean, sx, sy = sx, sz = sx) => { o.position.set(x, y, z); o.rotation.set(0, turn, lean, "YXZ"); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); };
  // A piece of rope from a to b, r thick.
  const span = (i, a, b, r) => { dir.subVectors(b, a); const long = dir.length(); o.position.copy(a); o.quaternion.setFromUnitVectors(X, dir.divideScalar(long || 1)); o.scale.set(long, r, r); o.updateMatrix(); ropes.setMatrixAt(i, o.matrix); };
  // The point of the water (or of another level) under this point of the screen; null if the finger is on the sky.
  const under = (x, y, level = RIVER) => {
    ray.set((x / stage.wide) * 2 - 1, 1 - (y / stage.high) * 2, 0.5).unproject(stage.camera).sub(stage.camera.position);
    if (ray.y > -1e-4) return null;
    return here.copy(stage.camera.position).addScaledVector(ray, (level - stage.camera.position.y) / ray.y);
  };
  // How much of the world so many points of the screen are at p.
  const size = (p, points) => (points * 2 * p.distanceTo(stage.camera.position) * Math.tan((stage.camera.fov * Math.PI) / 360)) / stage.high;

  /* What is behind is set for this screen: its foot just above the bridge on the screen, its peaks just under the sky's edge, and wide enough. */
  const height = (y, z) => stage.spot(here.set(mid.position.x, y, z))[1] / stage.high;
  const solve = (low, high, further) => { for (let i = 0; i < 14; i++) { const m = (low + high) / 2; if (further(m)) low = m; else high = m; } return low; };
  const fit = () => {
    const foot = clamp((stage.spot(here.set(mid.position.x, 0, 0))[1] / stage.high - 0.07), 0.17, 0.44);
    const z = -solve(7.5, 46, (d) => height(RIVER, -d) > foot), s = solve(0.52, 1.8, (s) => height(RIVER + TALL * s, z - 11 * s) > 0.055);
    // Wider on a wide screen, but never so much that a house looks squashed.
    Object.assign(want, { z, s, x: clamp(((stage.camera.position.z - z) * Math.tan((stage.camera.fov * Math.PI) / 360) * (stage.wide / stage.high)) / 23, s, s * 1.6) });
  };

  const step = (dt, time) => {
    const camera = stage.camera, hw = state.gap / 2, cx = mid.position.x, n = state.gap;
    camera.updateMatrixWorld();
    const settled = was.distanceTo(camera.position) < 0.012 && Math.abs(stage.sway.yaw.x) < 0.004, now = `${stage.wide} ${stage.high} ${Math.round(n)}`;
    was.copy(camera.position);
    if (!placed || (settled && now !== key)) {
      fit(); sky.place();
      if (!placed) { behind.position.z = want.z; behind.scale.set(want.x, want.s, want.s); placed = true; } else key = now;
    }
    const ease = Math.min(1, dt * 2.5);
    behind.position.z += (want.z - behind.position.z) * ease;
    behind.scale.x += (want.x - behind.scale.x) * ease; behind.scale.y += (want.s - behind.scale.y) * ease; behind.scale.z = behind.scale.y;
    sails.rotation.z = -time * 0.6;
    clouds.position.x = Math.sin(time * 0.045) * 4;

    // The ropes: a hand rail from post to post that sags and swings, hangers down to the deck, and the thick rope the blocks sit on.
    const w = sway.step(dt), sag = Math.min(0.85, 0.34 + n * 0.035), parts = Math.round(clamp(n * 1.4, 10, 24));
    const rail = (u, out) => { const bow = Math.sin(Math.PI * u); return out.set(mix(-0.2, n + 0.2, u), 1.17 - sag * 4 * u * (1 - u) + w * 0.2 * bow, -0.86 + (w * 0.24 + Math.sin(time * 1.3 + u * 5) * 0.025) * bow); };
    let used = 0;
    for (let i = 0; i < parts; i++) span(used++, rail(i / parts, here), rail((i + 1) / parts, there), 0.038);
    for (let i = 1; i < n - 0.5; i += n > 16 ? 2 : 1) { rail((i + 0.2) / (n + 0.4), here); span(used++, here, there.set(i, 0.02, -0.74), 0.022); }
    span(used++, here.set(0, -HIGH - 0.34, DEEP / 2 - 0.2), there.set(n, -HIGH - 0.34, DEEP / 2 - 0.2), 0.075);
    ropes.count = used; ropes.instanceMatrix.needsUpdate = true;

    const fx = FALL.x * behind.scale.x, fz = behind.position.z + 0.55 * behind.scale.z, fs = behind.scale.y;
    bits.forEach((f, i) => {
      if (i < 18) { f.y = (f.y + dt * 0.8 * f.s) % 1; const k = Math.sin(f.y * Math.PI); put(drift, i, fx + (f.x - 0.5) * 2.2 * fs, RIVER + (0.1 + k * f.s * 0.8) * fs, fz + Math.sin(i * 2.4) * 0.5 * fs, 0, 0, (0.12 + 0.45 * k) * fs); }
      else { f.y = (f.y + dt * 0.035 * f.s) % 1; const k = Math.sin(f.y * Math.PI); put(drift, i, (f.x - 0.5) * (n + 14) + Math.sin(time * 0.6 + i) * 0.25, RIVER + 0.05, -16 + f.y * 30, 0, 0, 0.07 * k + 0.001, 0.02, (0.5 + f.s * 0.5) * k + 0.001); }
    });
    drift.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 2; i++) {
      const q = ((time * (0.035 + i * 0.006) + i * 0.37) % 1), side = i % 2 ? -1 : 1, flap = 0.65 + 0.6 * Math.sin(time * 7 + i * 2);
      put(gulls, i, side * (q - 0.5) * 30, 1.5 + i * 0.55 + Math.sin(time * 1.1 + i) * 0.3, -4.5 - i * 1.6, side > 0 ? 0 : Math.PI, Math.sin(time * 0.9 + i) * 0.08, 0.85, 0.85 * flap, 0.85);
    }
    gulls.instanceMatrix.needsUpdate = true;

    // The open water on the screen: between the blocks and the shelf, or, where the shelf leaves none, far off above the road. What lives there is placed by it, so that it is always big enough to see.
    let top = stage.spot(here.set(cx, -HIGH - 0.9, 0.7))[1], room = state.floor - top;
    if (room <= 56) { top = stage.spot(here.set(cx, RIVER, behind.position.z + 1))[1]; room = stage.spot(here.set(cx, 0, -0.9))[1] - 8 - top; }
    const left = stage.spot(here.set(cx - hw + 0.35, -1.5, 0.7))[0], to = stage.spot(here.set(cx + hw - 0.35, -1.5, 0.7))[0];
    open = room > 8 && to - left > 60;
    const long = Math.min(56, Math.max(20, Math.min(34, room * 0.8), room * 0.22));
    for (let i = 0; i < 2; i++) {
      hop[i] = Math.max(0, hop[i] - dt * 1.6);
      const phase = time * 0.16 - i * 0.34, x = left + (to - left) * (0.5 + 0.38 * Math.sin(phase)), y = top + room * 0.6 + Math.sin(phase * 2.3) * room * 0.07;
      const p = open ? under(x, y) : null, s = p ? size(p, long * (i ? 0.62 : 1)) / 1.3 : 0.001;
      if (p) put(ducks, i, p.x - cx, RIVER - s * 0.03 + Math.sin(time * 3 + i) * 0.04 * s + Math.sin(hop[i] * Math.PI) * s * 0.8, p.z, Math.cos(phase) > 0 ? -0.25 : Math.PI + 0.25, Math.sin(time * 2.4 + i) * 0.06, s);
      else put(ducks, i, 0, -40, 0, 0, 0, s);
    }
    ducks.count = open ? 2 : 0; // No open water on this screen: none.
    ducks.instanceMatrix.needsUpdate = true;
  };
  const quack = (x, y) => {
    if (!open) return false;
    for (let i = 0; i < 2; i++) {
      ducks.getMatrixAt(i, o.matrix);
      const [sx, sy] = stage.spot(here.setFromMatrixPosition(o.matrix).add(mid.position));
      if (Math.hypot(sx - x, sy - y - 10) < 40) { hop[i] = 1; return true; }
    }
    return false;
  };
  const cheer = () => hop.fill(1), swing = (k) => sway.kick(k * 3);
  // A finger on the hand rail sets the whole bridge swinging.
  const pluck = (x, y) => {
    const n = state.gap, sag = Math.min(0.85, 0.34 + n * 0.035);
    for (let i = 1; i < 12; i++) {
      const u = i / 12, [sx, sy] = stage.spot(here.set(mix(-0.2, n + 0.2, u), 1.17 - sag * 4 * u * (1 - u), -0.86));
      if (Math.hypot(sx - x, sy - y) < 26) { swing(1.2); return true; }
    }
    return false;
  };
  return { group, right, marks, mid, state, quack, pluck, cheer, swing, night: !!t.night, place: { group, step, sky, round: { at: [8, 0], flat: 18, r: 40 }, light: { sky: t.air, ground: "#b4653f", sun: t.sun, lamps: [[[-6, 8, 6], 3, t.lit ? 2.8 : 2.2], [[8, 5, -3], 2.5, t.lit ? 2.2 : 1.6]], shade: 14 } } };
}

/* What the planks are made of, all drawn at once: one unit of wood with grain, a knot to count and nails, tinted with its length's colour; the rope lashed round both ends of a plank; and the shelf's boards. */
export function timber(stage) {
  paint = stage.paint.solid;
  const wood = (c, r = 0.45) => ({ c, r, s: "wood" }), nail = like(C.iron, "#59606e"), front = DEEP / 2;
  const cube = new Part().add(box(0.955, HIGH, DEEP, 0.09, 1), wood("#dcdcdc")).add(dot(0.13, 24), C.tint, [0, 0, front - 0.006], [90, 0, 0]).add(dot(0.052, 14), wood("#9a9a9a"), [0, 0, front + 0.02], [90, 0, 0], 1, true);
  for (const y of [-0.19, 0.19]) { cube.add(box(0.93, 0.016, 0.012, 0, 0), wood("#8d8d8d"), [0, y * 0.95, front + 0.001], [0, 0, 0], 1, true); cube.add(dot(0.04), nail, [y * 1.8, y * 1.32, front - 0.002], [90, 0, 0]); }
  for (const x of [-0.33, 0.33]) cube.add(dot(0.04), nail, [x, HIGH / 2 - 0.004, x]);
  const h = HIGH / 2 + 0.012, d = DEEP / 2 + 0.018, loop = [[h - 0.09, d], [-h + 0.09, d], [-h, d - 0.09], [-h, -d + 0.09], [-h + 0.09, -d], [h - 0.09, -d], [h, -d + 0.09], [h, d - 0.09]];
  const strap = new Part();
  for (const x of [-0.034, 0.034]) strap.add(tube(loop.map(([y, z]) => [x, y, z]), 0.032, 0.032, { sides: 8, smooth: 1, closed: true }), ROPE);
  strap.add(dot(0.055, 14), C.brass, [0, 0, d + 0.004], [90, 0, 0]);
  const all = (part, n) => { const m = new Many(part.build(), paint, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; return m; };
  // A board with round edges and grain along it.
  const board = new Part().add(box(1, 1, 1, 0.09, 1), wood("#ffffff", 0.55));
  for (const [x, y] of [[-0.18, 0.18], [0.22, -0.2], [0, -0.02]]) board.add(box(0.5, 0.06, 0.02, 0, 0), wood("#b0b0b0"), [x, y, 0.5], [0, 0, 0], 1, true);
  const plank = new Many(board.build(), paint, 8);
  plank.frustumCulled = false; plank.receiveShadow = true;
  for (let i = 0; i < 8; i++) plank.setColorAt(i, new Color(i % 2 ? C.darkwood.c : C.wood.c));
  // Small glowing beads: a ring of light round what a touch takes away.
  const beads = new Many(new Part().add(ball(1, 10), like(like(C.yellow, "#ffe45c"), { g: 1 })).build(), paint, 18);
  beads.frustumCulled = false; beads.visible = false; beads.count = 0;
  const straps = all(strap, 76);
  straps.castShadow = false; // Small things throw none.
  return { cubes: all(cube, 96), straps, planks: plank, ring: beads };
}

/** A pale ring of moonlight behind the star he works for, so that it shows against a night sky. */
export const moonlit = () => mesh(new Part().add(plate(disc(0.8), 0.02, 0.008, { back: false }), like(like(C.blue, "#93a6e6"), { r: 0.8, g: 0.55 })), false, 0);
/** A board on a post with a number on it, its foot at 0. */
export function sign(n, colour = "#f4661b") {
  const w = String(n).length > 1 ? 1.7 : 1.3, p = new Part("Sign").add(can(0.09, 2.1, 0.03), C.darkwood, [0, 0.95, -0.12]).add(box(w + 0.2, 1.4, 0.16, 0.12, 2), like(C.cream, colour), [0, 2.3, -0.06]).add(box(w, 1.2, 0.08, 0.035, 1), C.cream, [0, 2.3, 0.03]);
  p.join(fit(String(n), w - 0.24, 1, { high: 1.35, paint: C.navy, thick: 0.08, round: 0.015 }), [0, 2.3, 0.07]);
  for (const s of [-1, 1]) for (const y of [2.8, 1.8]) p.add(can(0.05, 0.04, 0.015), C.brass, [s * (w / 2 - 0.08), y, 0.08], [90, 0, 0]);
  return mesh(p);
}
export const plus = () => mesh(new Part().add(box(0.52, 0.17, 0.14, 0.06, 1), C.cream, [0, 2.3, 0]).add(box(0.17, 0.52, 0.14, 0.06, 1), C.cream, [0, 2.3, 0]), false);
/** The number that rises over the finished bridge, its foot at 0. */
export const numeral = (n) => mesh(word(String(n), { high: 1.6, paint: like(like(C.orange, "#ff7a1c"), { g: 0.12 }), thick: 0.3, round: 0.05 }).join(word(String(n), { high: 1.6, paint: C.navy, thick: 0.08, round: 0.02 }), [0.06, -0.05, -0.2]));

/* What waits on the other side, a different thing each time: balloon, pinwheel, bell, fireworks. Each stands on 0. move(t, o): what it does when Gus is there. */
const TREATS = [
  { name: "Balloon", sound: "squeak", make: () => new Part().add(ball(0.42), C.red, [0, 2.15, 0], [0, 0, 0], [1, 1.2, 1]).add(lathe([[0.09, 0], [0, 0.12]]), C.red, [0, 1.55, 0]).add(tube([[0, 0.2, 0], [0.07, 0.85, 0], [0, 1.6, 0]], 0.018, 0.018, { sides: 5, smooth: 4 }), C.navy).add(ring(0.07, 0.035, 0.05, 0.012), C.brass, [0, 0.2, 0], [90, 0, 0]).add(box(0.28, 0.18, 0.28, 0.035, 1), C.brass, [0, 0.09, 0]), move: (t, o) => { o.position.y += Math.min(1, t) * 0.7 + Math.sin(t * 3) * 0.1; o.rotation.z = Math.sin(t * 4) * 0.12; } },
  { name: "Windmill", sound: "whirr", make: () => new Part().add(can(0.06, 1.9, 0.02), C.darkwood, [0, 0.95, -0.08]), head: () => { const p = new Part().add(can(0.1, 0.14, 0.03), C.brass, [0, 0, 0.08], [90, 0, 0]); [C.red, C.yellow, C.teal, C.orange].forEach((col, i) => { const a = (i * Math.PI) / 2; p.add(box(0.34, 0.56, 0.05, 0.022, 1), col, [Math.cos(a) * 0.3 - Math.sin(a) * 0.14, Math.sin(a) * 0.3 + Math.cos(a) * 0.14, 0.04], [0, 0, i * 90 + 90]); }); return p; }, move: (t, o) => { o.head.rotation.z = -t * 9 + Math.sin(t) * 2; } },
  { name: "Bell", sound: "bell", make: () => new Part().pair(box(0.14, 2.1, 0.14, 0.035, 1), C.post, [0.55, 1.05, 0]).add(box(1.4, 0.18, 0.2, 0.035, 1), C.wood, [0, 2.15, 0]), head: () => new Part().add(lathe([[0.46, -0.72, 0.04], [0.4, -0.62, 0.08], [0.28, -0.3, 0.1], [0.2, -0.12, 0.08], [0, -0.08]]), C.brass).add(ball(0.11), C.iron, [0, -0.72, 0]), at: 2.1, move: (t, o) => { o.head.rotation.z = Math.sin(t * 7) * 0.55 * Math.max(0, 1 - t / 2.5); } },
  { name: "Rocket", sound: "boom", fire: true, make: () => { const p = new Part().add(box(1, 0.55, 0.6, 0.035, 1), C.teal, [0, 0.28, 0]).add(plate(star(0.18), 0.04, 0.012), C.yellow, [0, 0.3, 0.31]); [-0.3, 0, 0.3].forEach((x, i) => p.add(can(0.09, 0.5, 0.03), [C.red, C.orange, C.red][i], [x, 0.75, 0]).add(lathe([[0.13, 0], [0, 0.24]]), C.yellow, [x, 1, 0])); return p; }, move: (t, o) => { o.scale.y *= 1 - Math.max(0, Math.sin(t * 8)) * 0.12 * Math.max(0, 1 - t / 2); } },
];
export function treat(i) {
  const k = TREATS[i % TREATS.length], o = new Group();
  o.add(named(mesh(k.make()), k.name));
  if (k.head) { o.head = named(mesh(k.head()), k.name); o.head.position.y = k.at ?? 1.95; o.add(o.head); }
  return Object.assign(o, { move: k.move, sound: k.sound, fire: k.fire });
}
