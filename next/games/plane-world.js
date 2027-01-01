/* The island airfield on his round world, the cargo plane, what it carries, the starting handle and the crane hook: all their shapes.
   The plane's own space: x to the nose, y up from where its wheels stand, z towards him. The hold is 7 wide, its floor at FLOOR; the ramp is at the left end.
   land() is made beside the page (forge.js: bake); world() puts it up and lets it live. */
import { Color, Group, Mesh, Object3D, Vector3 } from "../engine/three.js";
import { Many } from "../engine/many.js";
import { Part, ball, bend, box, can, coarse, disc, lathe, plate, rect, ring, sheet, star, tube } from "../engine/shape.js";
import { fit, wide } from "../engine/print.js";
import { C, like, tone } from "../engine/colors.js";
import { clamp, mix } from "../engine/move.js";
import { bake, prebake } from "../engine/forge.js";
import { Loop, Scenery, oval, stand } from "../engine/scenery.js";
import { bush, chance, flower, stone, tree } from "../engine/nature.js";
import { island } from "../engine/heights.js";
import { barrel, boat, crate as woodbox, lighthouse, rope } from "../engine/town.js";
import { cloud } from "../engine/life.js";
import { Sky, byHour } from "../engine/sky.js";
import { HOLD, TALL } from "./plane-rules.js";

export const KNOB = 1.3, FLOOR = 1.17, HINGE = [-3.55, FLOOR - 0.04], DOWN = 0.41, WHEELS = [[-1.45, 0.52, 1.55], [0.1, 0.52, 1.55], [4.35, 0.52, 1.3]], PROPS = [[4.15, 6.85, 0.55], [1.35, 6.95, -3.1]], YAW = -0.95, HATCH = [4.25, 5.55, 0.35];
const NAVY = C.navy, INK = C.ink, CREAM = C.cream, WHITE = C.white, STEEL = C.steel, IRON = C.iron, WOOD = C.plank, DARKWOOD = C.darkwood, YELLOW = C.yellow, ORANGE = C.orange, RED = C.red, TEAL = C.teal, GLASS = C.glass, RUBBER = C.rubber;
// The colours of a plane: body, band, trim; every flight another set.
export const COATS = [[C.cream, C.teal, C.orange], [C.yellow, C.navy, C.red], [C.white, C.red, C.yellow], [C.orange, C.deepteal, C.yellow], [C.mint, C.deepteal, C.orange], [C.sky, C.navy, C.orange]].map((set) => set.map((p) => p.c));
// The three that are painted anew are a hair off the table's, so that nothing else changes colour with them.
const BODY = like(C.cream, "#fff0d3"), STRIPE = like(C.teal, "#12928c"), ACCENT = like(C.orange, "#f4671b");
// Morning, noon and late afternoon, one after the other, flight by flight.
export const HOURS = [byHour(9), byHour(13), byHour(17)];

let paint, clock = 0;
const mesh = (part, { cast = true, shade = 1, name } = {}) => { const m = new Mesh(part.build([0, 0, 0], shade), paint); m.castShadow = cast; m.receiveShadow = true; if (name) { m.userData.name = name; delete m.geometry.things; } return m; };
const many = (part, n, cast = true, name) => { const m = new Many(part.build(), paint, n); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; if (name) m.userData.name = name; return m; };

// ---------- cargo: each 1 wide, standing on y = 0, TALL[kind] high ----------
function crate(wood, board) {
  const p = new Part().add(box(0.94, 0.94, 0.82, 0.07, 1), wood, [0, 0.48, 0]);
  for (const y of [0.09, 0.87]) p.add(box(0.98, 0.15, 0.06, 0, 0), board, [0, y, 0.42]);
  for (const x of [-0.41, 0.41]) p.add(box(0.15, 0.64, 0.055, 0, 0), board, [x, 0.48, 0.42]);
  p.add(box(0.12, 0.82, 0.03, 0, 0), board, [0, 0.48, 0.425], [0, 0, -45]);
  for (const x of [-0.41, 0.41]) for (const y of [0.09, 0.87]) p.add(ball(0.032), INK, [x, y, 0.445]);
  return p.add(box(0.7, 0.05, 0.5, 0, 0), board, [0, 0.96, 0]);
}
// Painted 0.45 high and drawn out to what TALL says: flat beside a crate, and still clearly more than one.
const pallet = () => new Part().join(flatPallet(), [0, 0, 0], [0, 0, 0], [1, TALL.ten / 0.45, 1]);
function flatPallet() {
  const p = new Part().add(box(1, 0.036, 0.26, 0, 0), DARKWOOD, [0, 0.018, 0]).add(box(1, 0.03, 0.26, 0, 0), DARKWOOD, [0, 0.095, 0]);
  for (const x of [-0.44, 0, 0.44]) p.add(box(0.11, 0.05, 0.23, 0, 0), DARKWOOD, [x, 0.058, 0]);
  for (let i = 0; i < 10; i++) { const x = ((i % 5) - 2) * 0.197, y = 0.194 + Math.floor(i / 5) * 0.172; p.add(box(0.185, 0.162, 0.21, 0, 0), WOOD, [x, y, 0]).add(box(0.145, 0.03, 0.012, 0, 0), DARKWOOD, [x, y + 0.045, 0.108]).add(box(0.145, 0.03, 0.012, 0, 0), DARKWOOD, [x, y - 0.045, 0.108]); }
  for (const x of [-0.295, 0.295]) p.add(box(0.02, 0.362, 0.232, 0, 0), NAVY, [x, 0.282, 0]).add(box(0.05, 0.05, 0.02, 0, 0), YELLOW, [x, 0.282, 0.12]);
  return p;
}
function hundred() {
  const p = new Part().add(box(0.98, 0.94, 0.66, 0.035, 1), TEAL, [0, 0.48, 0]);
  for (const y of [0.025, 0.935]) p.add(box(1, 0.05, 0.69, 0, 0), NAVY, [0, y, 0]);
  for (const x of [-0.475, 0.475]) for (const y of [0.035, 0.925]) p.add(box(0.075, 0.07, 0.72, 0, 0), YELLOW, [x, y, 0]);
  // A hundred small crates in ten rows: one wooden face, parted by nine lines each way.
  p.add(box(0.89, 0.85, 0.02, 0, 0), WOOD, [0, 0.48, 0.33]);
  for (let i = -4; i <= 4; i++) p.add(box(0.019, 0.85, 0.012, 0, 0), TEAL, [i * 0.089, 0.48, 0.338]).add(box(0.89, 0.019, 0.012, 0, 0), TEAL, [0, 0.48 + i * 0.085, 0.339]);
  return p;
}
// As high as TALL says: painted at 0.6 and drawn out, so that a sea container is bulkier than all it holds.
const thousand = () => new Part().join(seaBox(), [0, 0, 0], [0, 0, 0], [1, TALL.thousand / 0.6, 1]);
function seaBox() {
  const p = new Part().add(box(0.97, 0.55, 0.58, 0.025, 1), RED, [0, 0.3, 0]);
  for (let i = 0; i < 6; i++) p.add(box(0.05, 0.018, 0.54, 0, 0), ORANGE, [-0.37 + i * 0.148, 0.58, 0]);
  for (const y of [0.025, 0.575]) p.add(box(1, 0.045, 0.61, 0, 0), NAVY, [0, y, 0]);
  for (const x of [-0.475, 0.475]) for (const y of [0.035, 0.565]) p.add(box(0.07, 0.07, 0.64, 0, 0), YELLOW, [x, y, 0]);
  // Ten containers of a hundred, painted on its side.
  for (let i = 0; i < 10; i++) {
    const x = ((i % 5) - 2) * 0.172, y = 0.19 + Math.floor(i / 5) * 0.215;
    p.add(box(0.152, 0.185, 0.016, 0, 0), CREAM, [x, y, 0.296]).add(box(0.124, 0.157, 0.016, 0, 0), WOOD, [x, y, 0.3]);
    p.add(box(0.016, 0.157, 0.008, 0, 0), TEAL, [x, y, 0.309]).add(box(0.124, 0.016, 0.008, 0, 0), TEAL, [x, y, 0.31]);
  }
  return p;
}

/** A plate with its printed number; a sum has two, in the two colours of its crates. */
export function sign(q, cols, rise) {
  if (cols) return placeSign(cols, rise);
  const p = new Part(), one = (n, x, frame, high) => {
    const text = `${n}`, parts = n > 999 ? [text.slice(0, -3), text.slice(-3)] : [text], gap = 0.34, w = parts.reduce((s, t) => s + wide(t, high), gap * (parts.length - 1)), pw = Math.max(1.55, w + 0.55);
    p.add(plate(rect(pw + 0.28, 1.84, 0.34), 0.16, 0.06), frame, [x, 0, -0.06]).add(plate(rect(pw, 1.56, 0.24), 0.08, 0.025), WHITE, [x, 0, 0.04]);
    let at = x - w / 2;
    for (const t of parts) { p.join(fit(t, wide(t, high), 1.25, { high, paint: INK, thick: 0.06, round: 0.015 }), [at + wide(t, high) / 2, 0, 0.08]); at += wide(t, high); if (t !== parts.at(-1)) { p.add(plate(disc(0.11), 0.06, 0.015), INK, [at + 0.17, -0.38, 0.11]).add(box(0.08, 0.22, 0.06, 0.025), INK, [at + 0.14, -0.52, 0.11], [0, 0, -35]); at += gap; } }
    for (const s of [-1, 1]) p.add(can(0.055, 0.06, 0.015), STEEL, [x + s * (pw / 2 + 0.02), 0, 0.05], [90, 0, 0]);
  };
  if (q.do === "sums") { one(q.parts[0], -1.55, ORANGE, 1.75); one(q.parts[1], 1.55, TEAL, 1.75); p.join(fit("+", 0.9, 0.9, { paint: NAVY, thick: 0.1, round: 0.02 }), [0, 0, 0.05]); } else one(q.n, 0, ORANGE, 1.8);
  const m = mesh(p, { name: "sign" }); m.position.set(0, 6.22 + rise, 1.5); return m;
}
// A number with tens: each figure stands over its own column of the hold, and has a yellow field that lights when its group is counted.
function placeSign(cols, rise) {
  const p = new Part().add(plate(rect(HOLD.wide + 0.08, 1.84, 0.34), 0.16, 0.06), ORANGE, [0, 0, -0.06]).add(plate(rect(HOLD.wide - 0.18, 1.56, 0.24), 0.08, 0.025), WHITE, [0, 0, 0.04]), lights = {};
  cols.forEach((col, i) => {
    const text = `${col.digit}`, high = 1.75;
    p.join(fit(text, col.wide - 0.2, 1.22, { high, paint: INK, thick: 0.06, round: 0.015 }), [col.x, 0, 0.11]);
    if (i) p.add(box(0.07, 1.3, 0.04, 0.015, 1), C.stone, [col.x - col.wide / 2 - 0.08, 0, 0.09]);
    if (i === 1 && cols.length === 4) p.add(plate(disc(0.11), 0.05, 0.015), INK, [col.x - col.wide / 2 - 0.08, -0.5, 0.11]).add(box(0.09, 0.24, 0.05, 0.02, 1), INK, [col.x - col.wide / 2 - 0.12, -0.62, 0.11], [0, 0, -30]);
    lights[col.kind] = mesh(new Part().add(plate(rect(Math.min(1.7, col.wide - 0.06), 1.4, 0.2), 0.02, 0.005, { back: false }), like(C.gold, { g: 0.45, m: 0 }), [col.x, 0, 0.095]), { cast: false, shade: 0 });
    lights[col.kind].visible = false;
  });
  const m = mesh(p, { name: "sign" }); m.position.set(0, 6.22 + rise, 1.5); m.add(...Object.values(lights)); m.userData.lights = lights; return m;
}
/** The places in the belly: a lighter field on the back wall for each, a steel shelf under every raised row, and a cream post between columns. */
export function frames(layout, cols, high) {
  const p = new Part();
  for (const col of (cols || []).slice(1)) p.add(box(0.1, high + 0.05, 0.16, 0.04, 1), CREAM, [col.x - col.wide / 2 - 0.08, FLOOR + high / 2, -0.96]);
  for (const f of Object.values(layout)) for (const [x, y] of f.at) { const r = Math.min(0.12, f.h * 0.15), rim = Math.min(0.07, f.w * 0.09); p.add(plate(rect(f.w * 0.97, f.h * 0.95, r), 0.05, 0.015, { back: false }), C.sky, [x, FLOOR + y + f.h / 2, -1]).add(plate(rect(f.w * 0.97 - rim * 2, f.h * 0.95 - rim * 2, r * 0.7), 0.04, 0.012, { back: false }), C.blue, [x, FLOOR + y + f.h / 2, -0.96]); if (y > 0.01) p.add(box(f.w * 1.07, 0.045, Math.min(1.2, f.w * 0.8), 0.012, 1), IRON, [x, FLOOR + y - 0.035, -0.95 + Math.min(1.2, f.w * 0.8) / 2]); }
  return mesh(p, { cast: false, name: "plane" });
}

// A skin turned around the plane's long axis: line [radius, along] of a unit body, then stretched. arc and from: only a part of the round.
const hull = (line, tall, long, deep, arc = 1, from = 0) => bend(lathe(line, undefined, arc), ([x, y, z]) => { const a = (from * Math.PI) / 180, v = -x; return [y * long, (v * Math.cos(a) - z * Math.sin(a)) * tall, (v * Math.sin(a) + z * Math.cos(a)) * deep]; });
const NOSE = [...Array(10)].map((_, i) => [i === 9 ? 0 : Math.cos((i / 9) * 1.5708), Math.sin((i / 9) * 1.5708)]), ROOF = [[0, -1], [0.6, -0.99], [0.9, -0.95], [1, -0.86], [1, 0.86], [0.9, 0.95], [0.6, 0.99], [0, 1]];
const MID = 3.38, TALLNOSE = 2.97, LONG = 1.75, DEEP = 1.38;
const onNose = (x, y, out = 0) => { const u = (x - 3.6) / LONG, v = (y - MID) / TALLNOSE, z = DEEP * Math.sqrt(Math.max(0, 1 - u * u - v * v)), n = [u / LONG, v / TALLNOSE, z / DEEP / DEEP], l = Math.hypot(...n); return { at: [x + (n[0] / l) * out, y + (n[1] / l) * out, z + (n[2] / l) * out], turn: [(-Math.asin(n[1] / l) * 180) / Math.PI, (Math.atan2(n[0], n[2]) * 180) / Math.PI, 0] }; };

/* The plane is as tall as its hold needs: rise more than the plane was drawn for. Everything above a band low on the hull goes up by that much,
   the band itself is drawn out, so wheels, floor and belly stay, and the face, the wing, the tail and the sign go up unchanged. */
const lift = (rise) => ([x, y, z]) => [x, y >= 3.2 ? y + rise : y > 2.2 ? 2.2 + (y - 2.2) * (1 + rise) : y, z];
function body(rise) {
  const p = new Part("plane");
  // The hold: a quiet blue wall with curved ribs, a floor of planks, soft lamps, netting in its corners and two round windows.
  p.add(box(7.4, 4.5, 0.2, 0.06, 1), C.navy, [0, 3.35, -1.2]);
  for (const x of [-3.45, -2.3, -1.15, 0, 1.15, 2.3, 3.45]) p.add(tube([[x, 1.1, -1.09], [x, 3.6, -1.09], [x, 4.6, -1.03], [x, 5.12, -0.74], [x, 5.38, -0.2]], 0.07, 0.07, { caps: false }), C.iron);
  for (let i = 0; i < 5; i++) p.add(box(7.4, 0.1, 0.45, 0.02, 1), i % 2 ? C.wood : C.plank, [0, 0.99, -0.93 + i * 0.47]);
  p.add(box(7.4, 0.16, 2.4, 0.05, 1), IRON, [0, 0.89, 0]);
  for (const x of [-2.6, -0.9, 0.9, 2.6]) p.add(ball(0.15), C.warm, [x, 5.3, -0.55], [0, 0, 0], [1, 0.6, 1]).add(can(0.19, 0.07, 0.02), TEAL, [x, 5.37, -0.55]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) for (const [a, b] of [[4.1 + i * 0.32, 5.3], [5.3 - i * 0.32, 4.1]]) p.add(tube([[s * 3.55, a, -0.98], [s * (2.55 + i * 0.28), b, -0.98]], 0.018, 0.018, { sides: 4, smooth: 0, caps: false }), C.linen);
    p.add(ring(0.36, 0.25, 0.12, 0.03), CREAM, [s * 1.73, 4.5, -1.08], [90, 0, 0]).add(plate(disc(0.27), 0.04, 0.012, { back: false }), C.sky, [s * 1.73, 4.5, -1.09]);
  }
  // Round above and below, with the loading door swung up over the hold.
  p.add(box(7.5, 0.14, 2.66, 0.05, 1), BODY, [0, 5.42, 0]).add(hull(ROOF, 1.0, 3.8, 1.42, 0.5, 180), BODY, [0, 5.47, 0]).add(hull(ROOF, 0.8, 3.8, 1.45, 0.5, 0), STRIPE, [0, 1.02, 0]);
  p.add(plate(rect(7.3, 1.56, 0.42), 0.12, 0.05, { steps: 2 }), BODY, [0, 6.15, 1.37]).add(box(7.0, 0.12, 0.06, 0.025, 1), STRIPE, [0, 5.66, 1.45]).add(can(0.08, 7.2, 0.03), STEEL, [0, 5.4, 1.38], [0, 0, 90]);
  for (const s of [-1, 1]) p.add(ring(0.33, 0.23, 0.08, 0.025), ACCENT, [s * 3.05, 6.2, 1.45], [90, 0, 0]).add(plate(disc(0.25), 0.03, 0.01, { back: false }), GLASS, [s * 3.05, 6.2, 1.45]).add(can(0.04, 0.9, 0.012), STEEL, [s * 3.5, 4.98, 1.34], [0, 0, s * 18]);
  p.add(box(7.35, 0.13, 0.16, 0.05), ACCENT, [0, 0.95, 1.38]);
  for (let x = -3.3; x < 3.5; x += 0.45) p.add(ball(0.045), STEEL, [x, 5.36, 1.45]).add(ball(0.045), STEEL, [x, 0.72, 1.4]);
  // The frame before the nose, the round nose, its band under the chin, two window eyes and a smile.
  p.add(box(0.42, 5.9, 2.78, 0.2, 2), BODY, [3.65, 3.36, 0]).add(hull(NOSE, TALLNOSE, LONG, DEEP), BODY, [3.8, MID, 0]).add(hull(NOSE, TALLNOSE * 1.014, LONG * 1.014, DEEP * 1.03, 0.24, 47), STRIPE, [3.8, MID, 0]);
  for (const [x, y, r] of [[4.12, 4.12, 0.52], [4.74, 4.0, 0.43]]) { const e = onNose(x, y, 0.01), seat = new Part("plane"); seat.add(ring(r, r * 0.7, 0.14, 0.05), ACCENT, [0, 0, 0], [90, 0, 0]).add(plate(disc(r * 0.75), 0.1, 0.045, { back: false }), GLASS, [0, 0, 0]).add(plate(disc(r * 0.25), 0.03, 0.012, { back: false }), like(C.white, { g: 0.12 }), [-r * 0.2, r * 0.22, 0.07], [0, 0, 0], 1, true).add(plate(disc(r * 0.1), 0.02, 0.008, { back: false }), WHITE, [r * 0.25, -r * 0.2, 0.07], [0, 0, 0], 1, true); p.join(seat, [e.at[0] + 0.2, e.at[1], e.at[2]], e.turn); }
  const s = onNose(4.5, 2.95, 0.05); p.add(ring(0.55, 0.45, 0.09, 0.03, undefined, 0.26, -0.13), NAVY, [s.at[0] + 0.2, s.at[1] + 0.38, s.at[2]], [90, s.turn[1], 0]);
  p.add(ring(0.62, 0.46, 0.34, 0.08), ACCENT, [HATCH[0], 6.08, HATCH[2]]).add(plate(disc(0.47), 0.03, 0.01, { back: false }), INK, [HATCH[0], 6.14, HATCH[2]], [-90, 0, 0]);
  // Behind the ramp a short round tail, up, so that the ramp has room under it.
  p.add(box(0.24, 1.3, 2.5, 0.08, 1), BODY, [-3.55, 3.1, 0]).add(hull(NOSE, 1.25, 1.75, 1.05), BODY, [-3.62, 4.75, 0], [0, 180, 16]);
  p.add(plate([[-4.4, 8.75, 0.5], [-5.5, 8.55, 0.45], [-4.95, 5.5, 0.2], [-3.6, 5.5, 0.2]], 0.34, 0.12), STRIPE, [0, 0, 0]).add(plate(star(0.4, 0.21, 0.02), 0.07, 0.01), ACCENT, [-4.75, 7.45, 0.2]);
  p.add(plate([[-5.35, -1.7, 0.4], [-4.45, -1.7, 0.4], [-4.0, 0, 0.2], [-4.45, 1.7, 0.4], [-5.35, 1.7, 0.4]], 0.18, 0.08), STRIPE, [0, 5.3, 0], [90, 0, 0]);
  // The high wing: long and round at its tip to the far side, a stub towards him with its engine.
  p.add(plate([[0.45, -6.9, 0.65], [1.75, -6.9, 0.65], [2.2, -0.9, 0.25], [0, -0.9, 0.25]], 0.3, 0.14), BODY, [0, 6.46, 0], [90, 0, 0]).add(box(1.4, 0.34, 0.45, 0.15, 2), ACCENT, [1.1, 6.46, -6.55]);
  // A dark leading edge, and the far engine lies on the wing itself: nothing of it stands free.
  p.add(tube([[2.2, 6.46, -0.9], [1.98, 6.46, -3.9], [1.75, 6.46, -6.6]], 0.19, 0.19, { smooth: 3 }), STRIPE);
  p.add(plate([[2.0, 0.2, 0.2], [3.8, 0.2, 0.2], [3.5, 1.45, 0.55], [2.3, 1.45, 0.55]], 0.3, 0.14), BODY, [0, 6.42, 0], [90, 0, 0]);
  const engine = new Part("plane").add(lathe([[0, -0.85], [0.24, -0.82, 0.1], [0.45, -0.2, 0.35], [0.46, 0.62, 0.12], [0.3, 0.82, 0.06], [0, 0.82]]), STRIPE, [-0.98, 0, 0], [0, 0, -90]).add(ring(0.47, 0.3, 0.2, 0.06), ACCENT, [-0.24, 0, 0], [0, 0, 90]).add(can(0.1, 0.3, 0.03), STEEL, [-0.1, 0, 0], [0, 0, 90]);
  for (const at of PROPS) p.join(engine, at, [0, (YAW * 180) / Math.PI, 0]);
  // The gear: a fairing along the belly, struts down to the axles.
  p.add(box(2.75, 0.52, 0.42, 0.2, 2), STRIPE, [-0.68, 0.98, 1.42]);
  for (const [x, y, z] of WHEELS) p.add(can(0.09, 0.6, 0.02), STEEL, [x, y + 0.3, z - 0.27]).add(can(0.07, 0.4, 0.02), IRON, [x, y, z - 0.2], [90, 0, 0]);
  const m = mesh(p, { name: "plane" }), g = m.geometry; g.solid = {}; bend(g, lift(rise)); g.computeBoundingBox(); g.computeBoundingSphere(); return m;
}
function wheel() {
  const p = new Part().add(lathe([[0.2, -0.17], [0.46, -0.17, 0.09], [0.53, -0.06, 0.06], [0.53, 0.06, 0.06], [0.46, 0.17, 0.09], [0.2, 0.17]]), RUBBER, [0, 0, 0], [90, 0, 0]).add(can(0.27, 0.36, 0.05), CREAM, [0, 0, 0], [90, 0, 0]).add(can(0.1, 0.44, 0.03), ACCENT, [0, 0, 0], [90, 0, 0]);
  for (let i = 0; i < 5; i++) p.add(ball(0.035), IRON, [Math.cos(i * 1.257) * 0.18, Math.sin(i * 1.257) * 0.18, 0.19]);
  return p;
}
// Three broad round blades with yellow tips on a brass-nosed hub, round the x axis.
function prop() {
  const p = new Part().add(lathe([[0, -0.1], [0.25, -0.1, 0.03], [0.2, 0.14, 0.1], [0.07, 0.34, 0.07], [0, 0.36]]), ORANGE, [0, 0, 0], [0, 0, -90]).add(ball(0.07), C.brass, [0.36, 0, 0]);
  const b = new Part().add(plate([[-0.07, 0.12, 0.04], [0.07, 0.12, 0.04], [0.18, 0.66, 0.16], [0.13, 0.96, 0.05], [-0.13, 0.96, 0.05], [-0.16, 0.6, 0.16]], 0.08, 0.035, { steps: 2 }), ORANGE, [0, 0, 0], [0, 118, 0]).add(plate([[-0.135, 0.93, 0.04], [0.135, 0.93, 0.04], [0.1, 1.17, 0.11], [-0.1, 1.17, 0.11]], 0.09, 0.035, { steps: 2 }), YELLOW, [0, 0, 0], [0, 118, 0]);
  for (let i = 0; i < 3; i++) p.join(b, [0.02, 0, 0], [i * 120, 0, 0]);
  return p;
}
// A roller: its axle towards him, a cross on its end so that the turning is seen.
const roller = (long) => new Part().add(can(0.11, long, 0.02), STEEL, [0, 0, 0], [90, 0, 0]).add(can(0.085, 0.04, 0), CREAM, [0, 0, long / 2], [90, 0, 0]).add(box(0.13, 0.035, 0.02, 0, 0), NAVY, [0, 0, long / 2 + 0.025]).add(box(0.035, 0.13, 0.02, 0, 0), NAVY, [0, 0, long / 2 + 0.025]);
function ramp() {
  const p = new Part("plane").add(box(2.72, 0.14, 2.3, 0.05), IRON, [-1.36, -0.13, 0]);
  for (const z of [-1.2, 1.2]) { p.add(box(2.75, 0.22, 0.17, 0.07), ACCENT, [-1.37, -0.06, z]); for (let i = 0; i < 6; i++) p.add(box(0.13, 0.19, 0.012, 0, 0), i % 2 ? INK : YELLOW, [-0.3 - i * 0.43, -0.06, z + 0.09 * Math.sign(z)], [0, 0, 35]); }
  return p.add(can(0.13, 2.55, 0.04), STEEL, [0, -0.08, 0], [90, 0, 0]).add(box(0.2, 0.07, 2.3, 0.03), STEEL, [-2.7, -0.14, 0]);
}
const chocks = () => { const p = new Part("box"); for (const x of [-2.15, 0.82]) p.add(plate([[-0.3, 0, 0.05], [0.3, 0, 0.05], [x < 0 ? 0.24 : -0.24, 0.34, 0.08]], 0.4, 0.05), YELLOW, [x, 0, 1.55]); return p; };

/** The plane: its group sinks on the gear with every load; wheels, ramp and rollers move by themselves. */
export function plane(rise) {
  const group = new Group(), sprung = new Group(), shell = body(rise), rampAt = new Group(), rollers = many(roller(2.5), 21, false, "wheel"), wheels = many(wheel(), 3, true, "wheel"), props = many(prop(), 2, true, "plane"), chock = mesh(chocks()), o = new Object3D();
  // Lamps at the wing tips, on the tail and on the nose: they blink one after the other.
  const LAMPS = [[1.1, 6.5, -6.95], [-4.6, 8.95, 0], [5.55, 3.2, 0.25], [2.9, 6.5, 1.5]], lamps = many(new Part().add(ball(0.13), C.lamp), 4, false, "lamp");
  group.add(sprung, wheels, chock); sprung.add(shell, rollers, rampAt, props, lamps); rampAt.add(mesh(ramp())); rampAt.position.set(HINGE[0], HINGE[1], 0);
  // Which points carry which of the three colours, to be painted anew.
  const col = shell.geometry.attributes.color, marks = [BODY, STRIPE, ACCENT].map((m) => new Color(m.c)), roles = new Int8Array(col.count).fill(-1);
  for (let i = 0; i < col.count; i++) roles[i] = marks.findIndex((m) => Math.abs(m.r - col.getX(i)) + Math.abs(m.g - col.getY(i)) + Math.abs(m.b - col.getZ(i)) < 1e-3);
  const put = (mesh, i, x, y, z, rx, ry, rz, sx = 1, sy = 1, sz = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz, "YXZ"); o.scale.set(sx, sy, sz); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.instanceMatrix.needsUpdate = true; };
  return {
    group, sprung, ramp: rampAt, chock, lamps, rise,
    coat(n) { const set = COATS[n % COATS.length].map((h) => new Color(h)); for (let i = 0; i < col.count; i++) if (roles[i] >= 0) col.setXYZ(i, set[roles[i]].r, set[roles[i]].g, set[roles[i]].b); col.needsUpdate = true; },
    /** roll: how far the floor rollers have turned; spin: the propellers; went: the wheels; squash: how far the tyres give. */
    turn(roll, spin, went, squash) {
      for (let i = 0; i < 15; i++) put(rollers, i, -3.27 + i * 0.47, FLOOR - 0.11, 0, 0, 0, -roll);
      // The six on the ramp go with it, a little shorter.
      rampAt.updateMatrix();
      for (let i = 0; i < 6; i++) { o.position.set(-0.3 - i * 0.44, -0.06, 0); o.rotation.set(0, 0, -roll); o.scale.set(1, 1, 0.84); o.updateMatrix(); rollers.setMatrixAt(15 + i, o.matrix.premultiply(rampAt.matrix)); }
      WHEELS.forEach(([x, y, z], i) => put(wheels, i, x, y * (1 - squash), z, 0, 0, -went, 1 + squash * 0.6, 1 - squash));
      PROPS.forEach(([x, y, z], i) => put(props, i, x, y + rise, z, spin + i, YAW, 0));
      LAMPS.forEach(([x, y, z], i) => { const k = 1 + 0.7 * Math.max(0, Math.sin(clock * 2.6 - i * 1.6)) ** 6; put(lamps, i, x, y + rise, z, 0, 0, 0, k, k, k); });
    },
  };
}

/** One kind of cargo, as many as there are, all drawn at once. */
export const cargo = (kind) => many({ one: () => crate(WOOD, DARKWOOD), two: () => crate(C.teal, C.deepteal), ten: pallet, hundred, thousand }[kind](), { one: 44, two: 24, ten: 24, hundred: 13, thousand: 11 }[kind], true, kind === "hundred" || kind === "thousand" ? "container" : "crate");
/** The rings on empty places: they blink, or glow one after the other. */
export const rings = () => many(new Part().add(plate(rect(1, 1, 0.14), 0.04, 0.012, { holes: [rect(0.84, 0.84, 0.09).reverse()], back: false }), like(C.gold, { g: 0.12, m: 0 })), 40, false, "box");
export const hook = () => mesh(new Part("crane").add(can(0.035, 16, 0), INK, [0, 8.5, 0]).add(box(0.42, 0.36, 0.32, 0.1), YELLOW, [0, 0.45, 0]).add(can(0.11, 0.36, 0.03), NAVY, [0, 0.46, 0], [90, 0, 0]).add(ring(0.17, 0.1, 0.09, 0.03, undefined, 0.72, 0.1), STEEL, [0, 0.12, 0], [90, 0, 0]));
/** The big red starting handle. arm turns about x. */
export function lever() {
  // Low, with a big knob: it stands in front and must not reach up over the plane.
  const base = mesh(new Part("box").add(box(1.5, 0.22, 1.3, 0.08), NAVY, [0, 0.11, 0]).add(box(1.05, 0.66, 0.85, 0.2, 3), YELLOW, [0, 0.5, -0.03]).add(plate(disc(0.24), 0.05, 0.018), CREAM, [0, 0.46, 0.41]).add(plate([[-0.09, -0.12, 0.02], [0.13, 0, 0.02], [-0.09, 0.12, 0.02]], 0.04, 0.012, { back: false }), RED, [0, 0.46, 0.45]).add(can(0.27, 1.2, 0.05), NAVY, [0, 0.82, 0], [0, 0, 90]).add(can(0.11, 1.34, 0.03), STEEL, [0, 0.82, 0], [0, 0, 90]));
  const arm = mesh(new Part("box").add(can(0.12, 0.95, 0.03), STEEL, [0, 0, 0.52], [90, 0, 0]).add(ring(0.19, 0.1, 0.14, 0.03), IRON, [0, 0, 0.82], [90, 0, 0]).add(ball(0.54), RED, [0, 0, KNOB]));
  arm.position.y = 0.82; base.add(arm);
  return { base, arm };
}
/** A mast with an arm that the star hangs from: its foot at 0, the arm reaches to the left, so long. */
export const mast = (high, long) => mesh(new Part("crane").add(can(0.13, high, 0.03), CREAM, [long, high / 2, 0]).add(box(0.6, 0.2, 0.6, 0.06), NAVY, [long, 0.1, 0]).add(box(long + 0.5, 0.18, 0.18, 0.06), ORANGE, [long / 2, high, 0]).add(box(0.1, long * 0.62, 0.1, 0.03), ORANGE, [long * 0.72, high - long * 0.21, 0], [0, 0, 48]).add(ball(0.2), RED, [long, high + 0.24, 0]));

/** A parachute: its lines meet at 0, where the present hangs. */
export const chute = (n) => { const p = new Part("balloon"), tint = [ORANGE, TEAL, YELLOW, RED][n % 4]; for (let i = 0; i < 8; i++) p.add(bend(lathe([[1.15, 0], [1.02, 0.42], [0.66, 0.72], [0, 0.86]], 5, 1 / 8), ([x, y, z]) => [x, y + 1.35, z]), i % 2 ? CREAM : tint, [0, 0, 0], [0, i * 45, 0]); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; p.add(can(0.012, 1.74, 0, 5), NAVY, [Math.cos(a) * 0.55, 0.68, Math.sin(a) * 0.55], [Math.sin(a) * 39, 0, -Math.cos(a) * 39]); } return mesh(p, { cast: false, shade: 0 }); };

// ---------- the island ----------
const RX = 23, BACK = 26, FRONT = 40, SEA = -0.3;
// Where the shore is: 1 on it, less inland.
const shore = (x, z) => Math.hypot(x / RX, z / (z < 0 ? BACK : FRONT)) + 0.016 * Math.sin(x * 0.7) * Math.sin(z * 0.6 + 1);
const soft = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
// A low grassy shelf at the back: on an upright screen the buildings stand up there, so that they are seen over the plane.
const shelf = (x, z) => 2.4 * soft((6 - Math.abs(z + 18.5)) / 2.8) * soft((12.5 - Math.abs(x)) / 3.5);
// How far inside the paving a point is (under 0: on the grass). The runway and the floor before it are one paved field.
const paved = (x, z) => { const u = Math.abs(x) - 9.8, v = z - 14.65; return Math.max(Math.min(x + 23, 22.2 - x, z + 3.75, 2.45 - z), u > 0 && v > 0 ? 3.2 - Math.hypot(u, v) : Math.min(13 - Math.abs(x), z + 3.75, 17.85 - z)); };
const high = (x, z) => -0.012 - 0.22 * soft(paved(x, z) / 0.35) - 1.3 * soft((shore(x, z) - 0.9) / 0.2) + shelf(x, z);
// Where the hangar, the tower and the windsock go from where they stand on a wide screen: [x, z] there, for an upright one.
const HOMES = [[-11.4, -10], [11.6, -10], [9.3, -5.5]], UP_THERE = [[-5.4, -18.5], [5.8, -18.5], [1.4, -17.5]];
const SAND = tone(C.sand.c, C.grass), ROAD = C.slate, PAVE = C.sand, WHEEL = C.rubber;

// A wheel with a fat tyre, its axle towards him.
function tyre(p, x, y, z, r, hub = C.cream) {
  p.add(lathe([[r * 0.45, -r * 0.3], [r * 0.8, -r * 0.36, r * 0.16], [r, -r * 0.2, r * 0.14], [r, r * 0.2, r * 0.14], [r * 0.8, r * 0.36, r * 0.16], [r * 0.45, r * 0.3]]), WHEEL, [x, y, z], [90, 0, 0]).add(can(r * 0.5, r * 0.66, r * 0.1), hub, [x, y, z], [90, 0, 0]).add(ball(r * 0.14), C.red, [x, y, z + Math.sign(z - -6.6) * r * 0.36]);
}
// A low round kerb: it hides where the paving ends and the grass begins.
const kerb = (p, points, paint) => p.add(tube(points, 0.13, 0.13, { smooth: 2 }), paint, [0, -0.045, 0]);
const along = (a, b, z) => { const n = Math.ceil((b - a) / 1.5); return [...Array(n + 1)].map((_, i) => [mix(a, b, i / n), 0, z]); };
function runway(p) {
  p.add(sheet(48, 6, (u, v) => [mix(-23, 22.2, u), 0.012 + 0.02 * (1 - (2 * v - 1) ** 6), mix(2.45, -3.75, v)]), ROAD);
  for (let x = -20.8; x < 18; x += 2.2) p.add(box(1.15, 0.012, 0.17, 0.005, 0), C.white, [x, 0.037, -2.75]);
  for (let x = -19.5; x < 20; x += 2.05) for (const z of [1.9, -3.4]) p.add(box(2.06, 0.012, 0.13, 0.005, 0), C.white, [x, 0.035, z]);
  for (let i = 0; i < 6; i++) p.add(box(2.4, 0.012, 0.42, 0.005, 0), C.white, [19.6, 0.037, -2.95 + i * 0.95]);
  kerb(p, along(-23, 22.2, -3.75), C.cream); kerb(p, along(-23, -13, 2.45), C.cream); kerb(p, along(13, 22.2, 2.45), C.cream);
  // Little lamps along both sides.
  for (let x = -19.2; x < 22; x += 3.2) for (const z of [2.78, -4.12]) p.add(can(0.12, 0.08, 0.02), C.navy, [x, 0.04, z]).add(ball(0.09), C.amber, [x, 0.12, z]);
}
// Where the crates lie: one quiet, warm floor in great slabs, round at its front corners, a kerb and the yellow line a plane is led by.
function floor(p) {
  p.add(plate([[-13, -7.7, 3.2], [13, -7.7, 3.2], [13, 7.7, 0.04], [-13, 7.7, 0.04]], 0.1, 0.03, { steps: 1, back: false }), PAVE, [0, -0.02, 10.15], [-90, 0, 0]);
  const round = (cx, a0) => [...Array(6)].map((_, i) => { const a = ((a0 + i * 18) * Math.PI) / 180; return [cx + Math.cos(a) * 3.2, 0, 14.65 + Math.sin(a) * 3.2]; });
  kerb(p, [[13, 0, 2.45], [13, 0, 8.5], ...round(9.8, 0), [0, 0, 17.85], ...round(-9.8, 90), [-13, 0, 8.5], [-13, 0, 2.45]], C.cream);
  for (const x of [-9.6, -6.4, -3.2, 0, 3.2, 6.4, 9.6]) p.add(box(0.07, 0.008, 14.9, 0.003, 0), C.wet, [x, 0.029, 10.15]);
  for (const z of [5.6, 8.8, 12, 15.2]) p.add(box(25.4, 0.008, 0.07, 0.003, 0), C.wet, [0, 0.0292, z]);
  p.add(tube([[4.6, 0, 2.7], [4.6, 0, 8], [4.7, 0, 11], [5.6, 0, 12.6], [7.6, 0, 13.4], [11, 0, 13.5]], 0.11, 0.11, { smooth: 6 }), C.yellow, [0, 0.033, 0], [0, 0, 0], [1, 0.12, 1]);
  p.add(ring(1.5, 1.28, 0.012, 0.004), C.yellow, [-5.5, 0.036, 13.6]);
}
// A hangar with open doors: under its round roof a workbench, tools on the wall and a lamp.
function hangar(p, x, z) {
  const arch = (line) => bend(lathe(line, undefined, 0.5), ([a, b, c]) => [c, a * 0.62, b]), dark = C.deepteal;
  p.add(arch([[3.65, -2.7], [3.65, 2.7]]), C.orange, [x, 2.25, z]).add(arch([[3.5, 2.7], [3.5, -2.7]]), dark, [x, 2.25, z]);
  const rim = (dz, r, thick, paint) => p.add(tube([...Array(19)].map((_, i) => [x + Math.cos((i / 18) * Math.PI) * r, 2.25 + Math.sin((i / 18) * Math.PI) * r * 0.62, z + dz]), thick, thick, { smooth: 2 }), paint);
  rim(2.7, 3.58, 0.14, C.cream); rim(1.0, 3.68, 0.07, C.cream); rim(-1.0, 3.68, 0.07, C.cream);
  p.add(plate([...Array(19)].map((_, i) => [Math.cos((i / 18) * Math.PI) * 3.55, Math.sin((i / 18) * Math.PI) * 2.2, 0.03]), 0.2, 0.02, { steps: 1 }), dark, [x, 2.25, z - 2.6]);
  for (const s of [-1, 1]) {
    p.add(box(0.32, 2.35, 5.4, 0.08, 1), C.cream, [x + s * 3.55, 1.15, z]).add(box(0.34, 0.3, 5.45, 0.08, 1), C.teal, [x + s * 3.55, 0.5, z]);
    // Its big doors stand open.
    const door = new Part().add(box(1.75, 2.6, 0.16, 0.07, 1), C.cream, [0, 1.32, 0]).add(box(1.55, 0.34, 0.2, 0.08, 1), C.teal, [0, 0.7, 0]).add(ring(0.34, 0.24, 0.12, 0.03), C.teal, [0, 1.8, 0.04], [90, 0, 0]).add(plate(disc(0.26), 0.1, 0.02, { back: false }), C.glass, [0, 1.8, 0.04]);
    p.join(door, [x + s * 4.5, 0, z + 3.05], [0, -s * 20, 0]);
  }
  p.add(box(6.9, 2.3, 0.2, 0.05, 1), dark, [x, 1.15, z - 2.6]).add(box(6.8, 0.08, 5.3, 0.02, 1), C.stone, [x, 0.02, z]);
  p.add(plate(star(0.55, 0.3, 0.03), 0.14, 0.015), C.yellow, [x, 4.85, z + 2.72]);
  p.add(tube([[x + 1.4, 4.2, z + 0.6], [x + 1.4, 3.1, z + 0.6]], 0.03, 0.03, { sides: 6, smooth: 0 }), C.iron).add(lathe([[0.55, 0], [0.45, 0.22, 0.12], [0.12, 0.36, 0.08], [0, 0.37]]), C.teal, [x + 1.4, 2.8, z + 0.6]).add(ball(0.2), C.lamp, [x + 1.4, 2.82, z + 0.6]);
  // The tools on the back wall.
  p.add(box(2.6, 1.15, 0.1, 0.04, 1), C.plank, [x - 0.9, 2.05, z - 2.44]);
  p.add(box(0.1, 0.62, 0.08, 0.03, 1), C.red, [x - 1.75, 1.95, z - 2.34]).add(box(0.42, 0.2, 0.16, 0.06, 1), C.steel, [x - 1.75, 2.32, z - 2.34]);
  p.add(box(0.1, 0.55, 0.06, 0.025, 1), C.steel, [x - 0.95, 2.0, z - 2.36]).add(ring(0.17, 0.08, 0.08, 0.025, undefined, 0.74, 0.63), C.steel, [x - 0.95, 2.36, z - 2.36], [90, 0, 0]).add(ring(0.13, 0.06, 0.08, 0.025), C.steel, [x - 0.95, 1.66, z - 2.36], [90, 0, 0]);
  p.add(ring(0.3, 0.2, 0.09, 0.035), C.yellow, [x - 0.1, 2.05, z - 2.34], [90, 0, 0]);
  p.thing({ name: "table" }, () => {
    p.add(box(3.0, 0.2, 1.1, 0.06, 1), C.plank, [x - 0.9, 1.05, z - 1.3]).add(box(2.8, 0.1, 0.9, 0.03, 1), C.wood, [x - 0.9, 0.4, z - 1.3]);
    for (const a of [-2.25, 0.45]) for (const b of [-1.72, -0.88]) p.add(can(0.09, 0.95, 0.02), C.iron, [x + a, 0.48, z + b]);
    p.add(box(0.85, 0.42, 0.5, 0.1, 2), C.red, [x - 1.6, 1.36, z - 1.3]).add(tube([[x - 1.88, 1.57, z - 1.3], [x - 1.82, 1.72, z - 1.3], [x - 1.38, 1.72, z - 1.3], [x - 1.32, 1.57, z - 1.3]], 0.035, 0.035, { smooth: 3 }), C.steel);
    p.add(box(0.3, 0.3, 0.34, 0.08, 1), C.blue, [x + 0.2, 1.3, z - 1.2]).add(can(0.05, 0.55, 0.015), C.steel, [x + 0.2, 1.42, z - 0.95], [90, 0, 0]);
    p.add(can(0.14, 0.3, 0.05), C.yellow, [x - 0.55, 1.3, z - 1.4]).add(can(0.04, 0.2, 0.01), C.red, [x - 0.55, 1.52, z - 1.4]);
  });
}
// The control tower: a cream shaft, a glass room with posts, a red roof; its turning dish is apart.
function tower(p, x, z) {
  p.add(lathe([[0, 0], [1.5, 0, 0.06], [1.02, 4.2], [1.1, 4.45, 0.05], [0, 4.45]]), C.cream, [x, 0, z]).add(lathe([[1.55, 0], [1.56, 0.5, 0.08], [1.4, 0.6]]), C.stone, [x, 0, z]);
  for (const [y, r] of [[1.75, 1.31], [3.15, 1.15]]) p.add(lathe([[r + 0.02, -0.18], [r - 0.02, 0.18]]), C.red, [x, y, z]);
  p.add(plate([[-0.34, 0, 0.05], [0.34, 0, 0.05], [0.34, 1.0, 0.33], [-0.34, 1.0, 0.33]], 0.16, 0.04), C.navy, [x, 0, z + 1.43]).add(ball(0.05), C.brass, [x + 0.18, 0.55, z + 1.52]);
  for (const y of [2.45, 3.75]) p.add(ring(0.27, 0.19, 0.12, 0.03), C.teal, [x, y, z + (y > 3 ? 1.08 : 1.22)], [90, 0, 0]).add(plate(disc(0.21), 0.06, 0.02, { back: false }), C.glass, [x, y, z + (y > 3 ? 1.08 : 1.22)]);
  p.add(lathe([[0, 0], [1.8, 0, 0.07], [1.8, 0.24, 0.07], [0, 0.24]]), C.stone, [x, 4.43, z]);
  const rail = [...Array(16)].map((_, i) => [x + Math.cos((i / 16) * Math.PI * 2) * 1.68, 5.12, z + Math.sin((i / 16) * Math.PI * 2) * 1.68]);
  p.add(tube(rail, 0.04, 0.04, { sides: 6, smooth: 2, closed: true }), C.teal);
  for (let i = 0; i < 16; i += 2) p.add(can(0.035, 0.46, 0.01), C.teal, [rail[i][0], 4.9, rail[i][2]]);
  p.add(lathe([[1.14, 0], [1.5, 1.25]]), C.glass, [x, 4.67, z]);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2, s = Math.sin(a), k = Math.cos(a); p.add(tube([[x + s * 1.16, 4.67, z + k * 1.16], [x + s * 1.53, 5.94, z + k * 1.53]], 0.06, 0.06, { smooth: 0 }), C.cream); }
  p.add(lathe([[0, 0], [1.9, 0, 0.12], [1.45, 0.48, 0.25], [0.55, 0.88, 0.22], [0, 0.95]]), C.red, [x, 5.92, z]).add(can(0.1, 0.9, 0.02), C.steel, [x, 7.2, z]);
}
function windpole(p) {
  p.add(can(0.3, 0.2, 0.06), C.navy, [9.3, 0.1, -5.5]).add(can(0.09, 4.4, 0.02), C.white, [9.3, 2.2, -5.5]).add(ball(0.14), C.red, [9.3, 4.45, -5.5]);
  for (const y of [1.2, 2.5]) p.add(can(0.105, 0.5, 0.01), C.red, [9.3, y, -5.5]);
}
// A little tractor and its cart of bags.
function tractor(p, x, z) {
  p.add(box(2.0, 0.42, 1.05, 0.18, 2), C.green, [x, 0.72, z]).add(box(0.95, 0.52, 0.82, 0.22, 2), C.green, [x + 0.62, 1.14, z]).add(box(0.1, 0.36, 0.6, 0.04, 1), C.navy, [x + 1.1, 1.12, z]);
  for (const s of [-1, 1]) {
    p.add(ball(0.1), C.lamp, [x + 1.14, 1.2, z + s * 0.32]).add(box(0.95, 0.14, 0.34, 0.06, 1), C.yellow, [x - 0.55, 1.2, z + s * 0.66]);
    tyre(p, x - 0.55, 0.55, z + s * 0.68, 0.55, C.yellow); tyre(p, x + 0.72, 0.34, z + s * 0.62, 0.34, C.yellow);
    for (const a of [-0.95, -0.15]) p.add(can(0.045, 1.15, 0.012), C.yellow, [x + a, 1.48, z + s * 0.45]);
  }
  p.add(box(1.25, 0.16, 1.15, 0.07, 1), C.yellow, [x - 0.55, 2.1, z]).add(box(0.42, 0.45, 0.6, 0.12, 2), C.navy, [x - 0.8, 1.14, z]).add(can(0.09, 0.95, 0.02), C.iron, [x + 0.35, 1.72, z - 0.25]).add(ball(0.11), C.amber, [x - 0.55, 2.25, z]);
  const a = x - 2.4;
  p.add(box(1.7, 0.16, 1.1, 0.05, 1), C.wood, [a, 0.68, z]).add(box(0.8, 0.08, 0.1, 0.03, 1), C.iron, [a + 1.15, 0.62, z]);
  for (const s of [-1, 1]) { p.add(box(1.7, 0.24, 0.08, 0.03, 1), C.plank, [a, 0.88, z + s * 0.53]).add(box(0.08, 0.24, 1.06, 0.03, 1), C.plank, [a + s * 0.82, 0.88, z]); tyre(p, a - 0.1, 0.38, z + s * 0.66, 0.38); }
  p.add(box(0.8, 0.46, 0.6, 0.2, 2), C.teal, [a - 0.3, 1.02, z - 0.1], [0, 8, 0]).add(box(0.62, 0.4, 0.56, 0.18, 2), C.red, [a + 0.45, 1.0, z + 0.12], [0, -14, 0]).add(box(0.6, 0.34, 0.5, 0.15, 2), C.yellow, [a - 0.05, 1.36, z], [0, -6, 6]);
}
const windsock = () => { const p = new Part("windsock"); for (let i = 0; i < 5; i++) p.add(lathe([[0.42 - i * 0.055, -0.21], [0.365 - i * 0.055, 0.21]]), i % 2 ? C.white : C.orange, [0.22 + i * 0.41, -i * 0.04, 0], [0, 0, -96]).add(lathe([[0.35 - i * 0.055, 0.21], [0.405 - i * 0.055, -0.21]]), C.deep, [0.22 + i * 0.41, -i * 0.04, 0], [0, 0, -96]); return p.add(ring(0.45, 0.39, 0.08, 0.02), C.steel, [0.02, 0, 0], [0, 0, 90]); };
const balloon = () => { const p = new Part("balloon"), line = [[0, -2], [0.6, -1.9], [1.7, -0.6], [2.05, 0.5, 0.4], [1.5, 1.7, 0.5], [0, 2.1]]; for (let i = 0; i < 10; i++) p.add(lathe(line, 3, 0.1), i % 2 ? C.yellow : C.red, [0, 0, 0], [0, i * 36, 0]); p.add(box(0.8, 0.65, 0.8, 0.14), C.darkwood, [0, -3.1, 0]); for (const x of [-0.33, 0.33]) p.add(can(0.02, 1.2, 0, 5), C.ink, [x * 1.2, -2.35, 0.3], [0, 0, x * 40]); return p; };
const airship = () => new Part("balloon").add(ball(1.3), C.yellow, [0, 0, 0], [0, 0, 0], [2.4, 1, 1]).add(ring(1.34, 1.2, 0.5, 0.05), C.red, [0, 0, 0], [0, 0, 90]).add(box(0.9, 1.1, 0.14, 0.07), C.red, [-2.8, 0.75, 0], [0, 0, 30]).add(box(0.9, 1.1, 0.14, 0.07), C.red, [-2.8, -0.75, 0], [0, 0, -30]).add(box(1.2, 0.5, 0.6, 0.2), C.navy, [0.2, -1.45, 0]);
function sheep() {
  const p = new Part("sheep"), dark = C.brown;
  for (const [x, y, z, r] of [[0, 0.9, 0, 0.55], [0.35, 1.0, 0.1, 0.42], [-0.4, 0.95, 0, 0.45], [-0.05, 1.2, -0.05, 0.4], [0.15, 0.8, 0.2, 0.4]]) p.add(ball(r), C.white, [x, y, z]);
  p.add(ball(0.3), dark, [0.82, 1.22, 0.15], [0, 0, -20], [1, 0.85, 0.85]).add(ball(0.19), C.white, [0.72, 1.48, 0.15]);
  for (const z of [-0.08, 0.34]) p.add(ball(0.045), C.white, [1.0, 1.3, z]).add(ball(0.022, 6), C.ink, [1.035, 1.3, z + 0.02]);
  for (const x of [-0.38, 0.36]) for (const z of [-0.25, 0.25]) p.add(can(0.085, 0.55, 0.03), dark, [x, 0.3, z]);
  return p;
}
/** All the shapes of the island and what moves over it. */
export function land() {
  // All of it is seen small and far: fewer steps round, the same outline.
  coarse(0.65);
  const l = new Scenery(null, { flat: 18, round: 40, middle: [0, 2], hills: high }), R = chance(11);
  l.ground({ x: [-27, 27], z: [-30, 36], cell: 1.05, paint: C.grass, tint: (x, z) => { const n = 1 + 0.08 * Math.sin(x * 0.9 + Math.sin(z * 0.7)) * Math.sin(z * 1.1 + x * 0.3), k = soft((shore(x, z) - 0.83) / 0.07); return SAND.map((s) => mix(n, s, k)); } });
  // The sea, in rings close together where it meets the beach, so that its foam lies there.
  const RINGS = [3.3, 2.1, 1.5, 1.22, 1.09, 1.035, 1.0, 0.975, 0.945, 0.88];
  l.floor.add(sheet(88, RINGS.length - 1, (u, v) => { const j = clamp(v) * (RINGS.length - 1), i = Math.min(RINGS.length - 2, Math.floor(j)), k = mix(RINGS[i], RINGS[i + 1], j - i), a = u * Math.PI * 2, c = Math.cos(a); return [Math.sin(a) * RX * k, SEA, c * (c < 0 ? BACK * k : FRONT * Math.min(1, k) + Math.max(0, k - 1) * 14)]; }), { ...C.water, sway: (x, _, z) => clamp(1 - Math.abs(shore(x, z) - 0.975) / 0.05) });
  l.things.thing({ name: "road" }, runway).thing({ name: "road" }, floor).thing({ name: "truck" }, (p) => tractor(p, 6.8, -6.5));
  const three = [new Part().thing({ name: "house" }, (p) => hangar(p, ...HOMES[0])), new Part().thing({ name: "tower" }, (p) => tower(p, ...HOMES[1])), new Part().thing({ name: "windsock" }, windpole)], ends = [];
  for (const part of three) ends.push((ends.at(-1) || 0) + part.pieces.reduce((n, p) => n + p.shape.attributes.position.count, 0));
  // Drums and crates beside the hangar, a coil of rope.
  for (const [x, z, color] of [[-9.5, -5.6, "red"], [-8.4, -5.2, "teal"], [-9.0, -4.4, "yellow"]]) l.add(barrel({ color }), [x, z], { size: 1.35, turn: x });
  l.add(woodbox({ seed: 1 }), [-16.3, -7], { size: 1.3 }).add(woodbox({ seed: 2 }), [-16.1, -5.8], { size: 1, turn: 0.4 }).add(rope({ r: 0.5 }), [-6.5, -5.2]);
  // Palms along the far beach and at the sides, firs behind the buildings.
  for (const [x, z, s] of [[-19, -6, 1.5], [-17.5, -12.5, 1.7], [-5.6, -14.6, 1.45], [-2.6, -15.4, 1.15], [3.4, -14.8, 1.3], [6.2, -15.3, 1.6], [17.4, -12, 1.7], [19.5, -4.6, 1.35], [-19.5, 4, 1.5], [19, 6, 1.6], [-16.5, 13, 1.35], [17, 14, 1.3]]) l.add(tree({ kind: "palm", seed: Math.round(x * 3 + 60), far: z < 3 }), [x, z], { size: s, turn: x, lean: 0 });
  for (const [x, z, s] of [[-15.8, -11.5, 1.5], [-6.6, -12.2, 1.2], [7.8, -12.6, 1.3], [15.6, -9.5, 1.15], [0.4, -14.2, 1.0]]) l.add(tree({ kind: "fir", seed: Math.round(x * 3 + 60), far: true }), [x, z], { size: s });
  for (const [x, z] of [[-14.6, -5.2], [8.6, -9.4], [-14.3, 6], [14.4, 9], [2.6, -13.2]]) l.add(bush({ seed: Math.round(x * 2 + 40) }), [x, z], { size: R.in(0.8, 1.2) });
  for (const [x, z] of [[-13, -15.6], [13.6, -15.4], [-20.3, -1], [20.4, 1], [-3.8, -13]]) l.add(stone({ seed: Math.round(x + 30), moss: false }), [x, z], { size: R.in(0.6, 1) });
  // Flowers by the edges of the floor and before the buildings.
  const kinds = ["daisy", "tulip", "bell"];
  [[-14.2, 3.6], [-14, 9], [-14.6, 15], [14.1, 3.8], [14.5, 11.5], [-4, -5], [2.8, -5.2], [13.8, -5]].forEach(([x, z], i) => { for (let j = 0; j < 2; j++) l.add(flower({ seed: i * 3 + j, kind: kinds[i % 3] }), [x + j * 0.5, z + j * 0.35], { size: R.in(1.1, 1.5), turn: R.in(0, 6) }); });
  // Out in the sea: small islands, a lighthouse on one.
  for (const [seed, r, kind, x, z] of [[1, 3.2, "palm", -19, -29], [3, 3, "rocks", -6.5, -34], [4, 2.6, "fir", 8.5, -34], [6, 3.4, "palm", 23, -26]]) l.add(island({ seed, r, kind, far: true }), [x, z], { y: SEA - high(x, z), lean: 0 });
  l.add(lighthouse({ far: true }), [-6.9, -34], { y: SEA + 0.5 - high(-6.9, -34), lean: 0, size: 1.1 });
  // Last of all, so that their points are the last ones: world() moves them for an upright screen.
  for (const part of three) l.things.join(part, [0, 0, 0]);
  const out = l.shapes();
  out.ends = ends;
  coarse(1);
  for (const t of out.what.things || []) if (t.name === "Beach") t.name = "palm";
  const whole = (p, shade = 0.4) => p.build([0, 0, 0], shade), sky = new Part();
  [[-17, 10.5, -36, 4.6], [3, 14, -44, 5.5], [21, 11, -35, 4]].forEach(([x, y, z, w], i) => sky.join(cloud({ seed: i + 2, wide: w }), [x, y, z]));
  out.clouds = whole(sky);
  // Those that pass while he flies: a nearer one high up, and one behind with the shadow of the plane on it.
  out.passing = whole(new Part("Cloud").join(cloud({ seed: 9, wide: 5 }), [4, 8, 14]).join(cloud({ seed: 5, wide: 8 }), [0, 0, 0]).add(plate([[-2, -0.3, 0.2], [1.6, -0.45, 0.4], [2.1, 0, 0.35], [1.6, 0.4, 0.3], [0.4, 0.42, 0.1], [-0.3, 1.2, 0.2], [-0.8, 1.15, 0.2], [-0.6, 0.42, 0.1], [-1.5, 0.4, 0.1], [-2.1, 1.0, 0.15], [-2.5, 0.9, 0.15]], 0.05, 0.02, { steps: 1 }), C.stone, [0.3, 1.5, 2.6]));
  out.radar = whole(new Part("tower").add(lathe([[0, 0], [0.55, 0.08, 0.1], [0.98, 0.38], [0.94, 0.45], [0.55, 0.22], [0, 0.14]]), C.white, [0, 0.35, 0.1], [70, 0, 0]).add(can(0.05, 0.7, 0.015), C.steel, [0, 0.55, 0.55], [60, 0, 0]).add(ball(0.11), C.red, [0, 0.72, 0.85]).add(can(0.13, 0.32, 0.04), C.teal, [0, 0.05, 0]));
  out.boat = whole(boat({ color: "red", size: 2.3 }));
  out.sock = whole(windsock()); out.balloon = whole(balloon(), 0); out.airship = whole(airship(), 0); out.lamb = whole(sheep(), 1);
  return out;
}

// ---------- the small true things on the apron, each answering a touch: still parts, one that moves about its own point, how wide it is ----------
/** The cat that dozes on the apron is the one of the word "cat"; these are its closed eyes, in the measure of its head. */
export function lids() {
  const p = new Part("cat");
  for (const x of [-0.18, 0.04]) p.add(ball(1, 12), like(C.orange, "#f58a1f"), [x, 0.22, 0.262], [0, 0, 0], [0.064, 0.08, 0.055]).add(box(0.1, 0.024, 0.012, 0, 0), C.ink, [x, 0.205, 0.319]);
  return mesh(p, { cast: false, shade: 0 });
}
function litterSet() {
  const WATER = like(C.sky, { r: 0.12, g: 0.1 }), HOSE = C.green;
  const bag = new Part("bag").add(box(1.35, 0.44, 0.85, 0.13, 2), C.red, [0, 0.24, 0]).add(box(1.18, 0.02, 0.68, 0, 0), C.navy, [0, 0.465, 0]).add(ball(0.13), C.yellow, [-0.12, 0.5, 0.05], [0, 0, 0], [1.3, 0.7, 1]).add(ball(0.09), C.yellow, [0.05, 0.56, 0.1]).add(ball(0.045), C.orange, [0.14, 0.55, 0.14], [0, 0, 0], [1.5, 0.6, 1]);
  const lid = new Part("bag").add(box(1.35, 0.22, 0.85, 0.09, 2), C.red, [0, 0.11, 0.43]).add(ring(0.16, 0.11, 0.07, 0.02, undefined, 0.5, 0), C.navy, [0, 0.11, 0.87], [90, 0, 0]);
  for (const x of [-0.38, 0.38]) { bag.add(box(0.14, 0.45, 0.02, 0, 0), C.cream, [x, 0.24, 0.43]); lid.add(box(0.14, 0.02, 0.86, 0, 0), C.cream, [x, 0.228, 0.43]); }
  const pool = new Part("Water");
  for (const [x, z, r] of [[0, 0, 0.82], [0.6, 0.22, 0.45], [-0.55, -0.15, 0.5], [1.0, -0.28, 0.16]]) pool.add(can(r, 0.012, 0.004), WATER, [x, 0.062 + r * 0.004, z], [0, 0, 0], [1, 1, 0.62]);
  const ripple = new Part("Water").add(ring(0.5, 0.43, 0.012, 0.004), C.white, [0, 0.085, 0], [0, 0, 0], [1, 1, 0.62]);
  const coil = new Part("pipe");
  for (const [r, y] of [[0.68, 0.1], [0.56, 0.2], [0.63, 0.29]]) coil.add(ring(r, r - 0.14, 0.13, 0.06), HOSE, [-0.25, y, (r - 0.62) * 0.6]);
  coil.add(can(0.07, 0.62, 0.02), HOSE, [0.6, 0.09, 0.45], [0, -20, 90]);
  const nozzle = new Part("pipe").add(can(0.09, 0.34, 0.03, undefined, 0.12), C.yellow, [0.17, 0, 0], [0, 0, -90]).add(ring(0.14, 0.08, 0.1, 0.02), C.steel, [0.36, 0, 0], [0, 0, 90]);
  const wedge = new Part("box").add(plate([[-0.5, 0, 0.06], [0.5, 0, 0.06], [0.3, 0.56, 0.1], [-0.02, 0.56, 0.1]], 0.66, 0.06), C.yellow, [0, 0, 0]);
  for (const x of [-0.2, 0.12]) wedge.add(box(0.12, 0.5, 0.02, 0, 0), C.ink, [x, 0.27, 0.335], [0, 0, -30]);
  wedge.add(ring(0.17, 0.12, 0.06, 0.02), C.steel, [-0.56, 0.18, 0], [90, 0, 0]);
  return { bag, lid, pool, ripple, coil, nozzle, wedge };
}
export function apron() {
  const { bag, lid, pool, ripple, coil, nozzle, wedge } = litterSet(), moving = (part) => mesh(part, { shade: 0 });
  return [
    { name: "cat", wide: 0.9, lift: 0.55, still: new Part(), move: new Object3D(), at: [0, 0, 0], extra: lids(), voice: "cat" },
    { name: "case", wide: 1.5, still: bag, move: moving(lid), at: [0, 0.47, -0.43], voice: "quack" },
    { name: "puddle", wide: 2.1, still: pool, move: moving(ripple), at: [0, 0, 0], voice: "splash" },
    { name: "hose", wide: 1.9, still: coil, move: moving(nozzle), at: [0.88, 0.1, 0.55], voice: "spray" },
    { name: "chock", wide: 1.25, still: new Part(), move: moving(wedge), at: [0, 0, 0], voice: "clunk" },
  ];
}
/** All that stands still of them, as one mesh. spots: [{ still, at, k }]. */
export const litter = (spots) => { const p = new Part(); for (const { still, at, k } of spots) p.join(still, at, [0, 0, 0], k); return mesh(p); };

/** The island, made while he is still at home. */
export const ahead = () => prebake(import.meta.url, "land");
/** Everything that stands there. hour(n): morning, noon, late. */
export async function world(stage) {
  paint = stage.paint.solid;
  const s = await bake(import.meta.url, "land"), group = stand(stage, s);
  const put = (g, cast = false, receive = false) => { const m = new Mesh(g, paint); m.castShadow = cast; m.receiveShadow = receive; group.add(m); return m; };
  const radar = put(s.radar), sea = put(s.boat), clouds = put(s.clouds), passing = put(s.passing), sock = put(s.sock), up = put(s.balloon), ship = put(s.airship), lamb = put(s.lamb, true);
  // The hangar, the tower and the windsock stand where this screen can see them.
  const shapes = group.userData.what.geometry, made = shapes.attributes.position, first = made.count - s.ends[2], homes = made.array.slice(first * 3);
  const move = (upright) => {
    const by = HOMES.map(([x, z], i) => { const [a, b] = upright ? UP_THERE[i] : [x, z]; return [a - x, upright ? shelf(a, b) - 0.02 : 0, b - z]; });
    for (let v = 0, i = 0; v < s.ends[2]; v++) { while (v >= s.ends[i]) i++; for (let k = 0; k < 3; k++) made.array[(first + v) * 3 + k] = homes[v * 3 + k] + by[i][k]; }
    made.needsUpdate = true; shapes.computeBoundingBox(); shapes.computeBoundingSphere(); for (const t of shapes.things) t.box = undefined;
    radar.position.set(HOMES[1][0] + by[1][0], 7.6 + by[1][1], HOMES[1][1] + by[1][2]); sock.position.set(HOMES[2][0] + by[2][0], 4.2 + by[2][1], HOMES[2][1] + by[2][2]);
  };
  move(stage.wide < stage.high * 1.1); lamb.visible = passing.visible = false;
  const way = new Loop(oval(8.5, -34, 5.2, 3.6, 16)), sky = new Sky(stage, group, HOURS[0], { from: -14, to: 14, sun: [0.3, 0.05] });
  let flying = -1, base = [0, 0], seen = "";
  const place = { group, sky, air: { loop: "waves", gain: 0.12 }, light: { ...HOURS[0].light, shade: 15 }, round: { at: [0, 2], flat: 18, r: 40 } };
  return {
    group, place, sky, clouds, sock, up, ship, lamb, boat: sea,
    /** The sky and the light change by themselves (hour). */
    step() {},
    /** He takes off near x, y: what passes him up there comes from outside the picture and leaves it again. */
    fly(x, y) { flying = 0; base = [x, y]; },
    live(dt, time) {
      clock = time;
      // The sun keeps its corner when the screen or the eye's height changes; a turning view leaves it where it is in the sky.
      const now = `${stage.wide} ${stage.high} ${stage.eye.pitch.x.toFixed(2)}`;
      if (now !== seen) { seen = now; move(stage.wide < stage.high * 1.1); sky.place(stage.wide < stage.high * 1.1 ? [0.3, 0.05] : [0.22, 0.09]); }
      radar.rotation.y = time * 0.9;
      const [x, z, turn] = way.at(time * 0.8);
      sea.position.set(x, SEA + 0.35 + Math.sin(time * 1.4) * 0.07, z); sea.rotation.set(0, turn + Math.PI / 2, Math.sin(time * 1.1) * 0.05);
      if (flying >= 0) flying = flying > 9 ? -1 : flying + dt;
      // Clouds pass at two depths before the far ones.
      passing.visible = flying >= 0;
      if (passing.visible) passing.position.set(base[0] + 11 - flying * 4.8, base[1] + 3.5, -10);
    },
    hour(n, at) {
      const day = HOURS[n % HOURS.length], colour = sky.dome.geometry.attributes.color;
      if (at) { sky.day = day; sky.colors(day, colour.array); colour.needsUpdate = true; } else sky.to(day);
      stage.tone(day.light, at ? 0.01 : 2.5);
    },
  };
}
