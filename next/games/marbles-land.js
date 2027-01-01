/* The garden round the marble run, on a little round world: a terrace over a bay, with islands, hills and mountains behind.
   Only shapes and numbers, so that bake() can make them beside the page (marbles-world.js puts them up). Every thing has its own name and answers a finger. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, ring, sheet, tube } from "../engine/shape.js";
import { Scenery } from "../engine/scenery.js";
import { fence } from "../engine/nature.js";
import { boat } from "../engine/town.js";
import { cloud } from "../engine/life.js";

const { sin, cos, abs, PI } = Math, TAU = PI * 2;
/** Flat where he plays; the flat reaches far enough back that the bay is seen before the world bends away. */
export const ROUND = { at: [0, -1], flat: 24, r: 40 };
/** The two tall posts the strings of lamps hang from. */
export const POSTS = [[-9.2, 6.2, -7.6], [9.2, 6.2, -7.6]];
export const STRINGS = [[1.3, 0], [2.3, -0.7]].map(([sag, lift]) => [...Array(17)].map((_, i) => { const t = i / 16, [a, b] = POSTS; return [a[0] + (b[0] - a[0]) * t, a[1] + lift - sag * Math.sin(Math.PI * t), a[2] + (sag - 1.3) * 0.5]; }));
/** Where the windmill stands on its hill, and where the bird likes to sit. */
export const MILL = { at: [-7, 2, -38.5], size: 1.15 };
export const PERCHES = [[-4.25, 0.86, -9.2], [4.25, 0.86, -9.2], [-9.2, 6.45, -7.6], [1.7, 0.86, -9.2], [9.2, 6.45, -7.6]];
export const scenery = () => new Scenery(null, { flat: ROUND.flat, round: ROUND.r, middle: ROUND.at });

// What the ball waits on and comes down: a wooden stage with a little track across it.
function deck(land, [, , z]) {
  const stage = new Part("Stage"), track = new Part("Track"), plank = box(0.5, 0.14, 2.5, 0.03, 1);
  for (let i = 0; i < 17; i++) stage.add(plank, i % 2 ? C.wood : C.plank, [-4.24 + i * 0.53, -0.06, z + 0.15]);
  stage.add(box(9.1, 0.16, 0.2, 0.05), C.navy, [0, -0.04, z + 1.46]).add(box(9.1, 0.16, 0.2, 0.05), C.yellow, [0, -0.04, z - 1.14]);
  for (const s of [-0.42, 0.42]) track.add(box(3.6, 0.14, 0.1, 0.04), C.wood, [-2.7, 0.06, z + s]);
  land.add(stage, [0, 0]).add(track, [0, 0]);
}

function near(land, waits) {
  // A bay behind, the meadow down to it, its beach and its shallows.
  land.ground({ x: [-70, 70], z: [-68, -12.6], cell: 3.4, paint: C.water, tint: (x, z) => 1 - 0.2 * Math.min(1, abs(z + 13) / 40) });
  land.ground({ x: [-42, 42], z: [-12.7, 15], cell: 1.3, paint: C.grass, tint: (x, z) => 1 + 0.07 * sin(x * 0.6) * sin(z * 0.8) + (z < -9.4 ? 0.06 : 0) });
  const shore = (z, wide, y, paint) => land.floor.add(sheet(56, 1, (u, v) => { const x = -44 + u * 88; return [x, y, z + 0.55 * sin(x * 0.33) + (0.5 - v) * wide]; }), paint);
  shore(-14.2, 2, 0.015, C.shallow); shore(-12.5, 2.3, 0.03, C.sand);
  // The paved round under the machine, with its two rings.
  const paving = like(C.plaster, "#e8cc98");
  land.floor.add(sheet(56, 3, (u, v) => { const r = 0.02 + v * 6.7, a = u * TAU; return [r * cos(a), 0.012, -1.6 + r * sin(a)]; }, (x, y, z, u, v) => (Math.round(v * 3) % 2 ? [1, 1, 1] : [0.93, 0.93, 0.93])), paving);
  for (const [r, w, paint] of [[6.85, 0.28, C.cream], [3.9, 0.25, C.teal], [3.45, 0.15, C.orange]]) land.floor.add(sheet(72, 1, (u, v) => { const k = r - (1 - v) * w, a = u * TAU; return [k * cos(a), 0.022, -1.6 + k * sin(a)]; }), paint);
  deck(land, waits);

  // The garden's edge: a fence with a gap to nowhere, lamp posts for the strings.
  for (let i = -5; i <= 5; i++) land.add(fence({ seed: i + 9 }), [i * 1.7, -9.2]);
  for (const [x, h, z] of POSTS) land.add(new Part("Lamp").add(can(0.26, 0.2, 0.07), C.stone, [0, 0.1, 0]).add(can(0.09, h, 0.02), C.navy, [0, h / 2, 0]).add(ball(0.22), C.brass, [0, h + 0.12, 0]), [x, z]);
  // Strings of lamps from post to post.
  const colours = [C.red, C.yellow, C.orange, C.mint].map((paint) => like(paint, { g: 0.6 })), bulb = ball(0.13);
  STRINGS.forEach((way) => {
    land.floor.add(tube(way, 0.022, 0.022, { sides: 4, smooth: 0 }), C.navy);
    way.slice(1, -1).forEach(([x, y, z], i) => land.floor.join(new Part("Lamp").add(bulb, colours[i % 4], [x, y - 0.13, z])));
  });
}

// A round lid of one colour after another, its neck and basket under it.
function balloon(at, envelope, band) {
  const p = new Part("Balloon"), [x, y, z] = at;
  p.add(ball(1.25), envelope, [x, y, z], [0, 0, 0], [1, 1.12, 1]).add(ring(1.3, 1.16, 0.34, 0.05), band, [x, y, z]).add(can(0.45, 0.6, 0.06,undefined, 0.75), envelope, [x, y - 1.4, z]).add(box(0.55, 0.45, 0.55, 0.08, 1), C.plank, [x, y - 2.2, z]);
  for (const s of [-0.24, 0.24]) p.add(tube([[x + s, y - 2, z], [x + s * 1.6, y - 1.6, z]], 0.025, 0.025, { sides: 4, smooth: 0 }), C.navy);
  return p;
}
function kite() {
  const p = new Part("Kite");
  p.add(ball(0.55, 4), C.orange, [0, 0, 0], [0, 0, 0], [1, 1.35, 0.12]).add(box(0.05, 1.45, 0.03, 0.01, 1), C.cream, [0, 0, 0.08]).add(box(1.05, 0.05, 0.03, 0.01, 1), C.cream, [0, 0, 0.08]);
  for (let i = 1; i < 5; i++) p.add(ball(0.11), i % 2 ? C.teal : C.yellow, [sin(i * 1.4) * 0.22, -0.75 - i * 0.36, 0], [0, 0, 0], [1.5, 0.8, 0.6]);
  return p;
}
// The cradle the ball waits in.
function cup() {
  const p = new Part("Cup").add(ring(0.82, 0.56, 0.16, 0.07), C.cream, [0, 0.06, 0]).add(ring(0.96, 0.82, 0.08, 0.03), C.orange, [0, 0.04, 0]);
  for (let i = 0; i < 6; i++) p.add(ball(0.055), C.brass, [cos(i * 1.047 + 0.5) * 0.7, 0.15, sin(i * 1.047 + 0.5) * 0.7]);
  return p;
}

/** The terrace and everything needed for the first turn. waits: where the ball waits (marbles-run.js). */
export function country(waits) {
  const land = scenery();
  near(land, waits);
  const out = land.shapes(), build = (part) => part.build([0, 0, 0], 0.3);
  out.boat = build(boat({ color: "red", size: 2.3 })); out.cloud = build(cloud({ seed: 3 }));
  out.balloons = build(new Part("Balloon").join(balloon([-6.6, 7.4, -23], C.red, C.yellow)).join(balloon([5.6, 6.2, -27], C.teal, C.cream)));
  out.kite = build(kite()); out.cup = build(cup());
  return out;
}
