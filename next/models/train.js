/* The train: a fat little steam engine and two wagons on a ring of track, through a hill, past a water tower and a crossing gate.
   Each vehicle stands with both axles on the ring; its wheels turn as far as it rolls, its rods go round with them. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, can, lathe, lump, plate, rect, star, tube } from "../engine/shape.js";
import { clamp, ease } from "../engine/move.js";
import { Vector3 } from "../engine/three.js";

const { brass, cream, iron, navy, red, steel, stone, post, yellow } = C, TAU = Math.PI * 2, DEG = 180 / Math.PI, R = 1.42, Z0 = -.08, TOP = .253, LONG = R * TAU, ROAD = 55 / DEG;
const on = (a, r = R, y = 0) => [Math.sin(a) * r, y, Math.cos(a) * r + Z0], two = (f) => [-1, 1].forEach(f); // A place beside the ring; left and right.
const X = [0, 0, 90], Z = [90, 0, 0], side = (s) => [0, s * 90, 0], INK = like(C.ink, { r: .34 }), STICK = { sides: 6, smooth: 0, caps: false }, rail = (a, b, r = .02) => tube([a, b], r, r, STICK);
// A rounded slab (far fewer triangles than a box), a rivet, and a turned stick with few sides.
const slab = (w, h, d, r = .02, back = true) => plate(rect(w, h, r), d, Math.min(r, .03, d * .4), { steps: 1, back }), DOT = box(.024, .024, .018, 0, 0), peg = (r, h, seg = 8) => can(r, h, Math.min(.012, r * .4), seg), lid = (r, seg = 10) => lathe([[r, -.012], [0, .012]], seg); // lid: a face only, where no side shows.
const hoop = (r, inner, h, seg) => lathe([[inner, -h], [r, -h * .4], [r, h * .4], [inner, h]], seg, 1, 1);
const flat = (a) => [-90, 0, a * DEG - 90]; // Lies flat, its length pointing out from the middle of the ring.
const leaves = (paint, y0, k) => like(paint, { sway: (x, y) => clamp((y - y0) / .7) * k });

// The hill, as it looks cut through, and the tunnel's arch in it.
const DOME = [[2.03, .1], [2.02, 1, .3], [1.86, 1.62, .4], [1.42, 2.06, .4], [.85, 2.04, .45], [.42, 1.55, .35], [.2, .75, .25], [.1, .1]];
const ARCH = [[-.54, .1], ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [-Math.cos((i * Math.PI) / 8) * .54, 1.05 + Math.sin((i * Math.PI) / 8) * .62]), [.54, .1]];
function portal() { // Stones round the mouth, a lamp under the keystone.
  const p = new Part();
  two((s) => [.35, .81].forEach((y) => p.add(slab(.14, .45, .15, .035, false), stone, [s * .595, y, 0])));
  for (let i = 0; i < 7; i++) { const t = ((i + .5) / 7) * Math.PI, key = i === 3 ? .05 : 0; p.add(slab(.14 + key, .26, .15 + key, .035, false), i % 2 ? stone : C.slate, [Math.cos(t) * .595, 1.05 + Math.sin(t) * .685, 0], [0, 0, t * DEG]); }
  return p.add(ball(.055, 8), C.warm, [0, 1.65, .1]);
}
function ground() {
  const p = new Part(), mid = [0, 0, Z0], fir = leaves(C.fir, 2.05, .5), bush = leaves(C.leaf2, 1.5, .3);
  p.add(lathe([[0, -.4], [2.06, -.4], [2.15, -.3, .08], [2.15, .03, .05], [2.08, .08], [0, .08]], 32, 1, 1), C.earth).add(lathe([[2.13, .03], [2.11, .09, .03], [2.03, .105], [0, .105]], 30, 1, 1), C.grass2);
  for (let i = 0; i < 5; i++) p.add(lump(.09 + (i % 3) * .02, { seg: 8, seed: i, flat: .8 }), i % 2 ? stone : C.rock, [Math.sin(i * 1.25) * 2.05, -.2 + (i % 2) * .07, Math.cos(i * 1.25) * 2.05]);
  // Gravel, sleepers, rails, a plank road.
  p.add(lathe([[R + .38, .09], [R + .3, .145, .03], [R - .3, .145, .03], [R - .38, .09]], 36, 1, 1), stone, mid);
  for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; p.add(slab(.56, .11, .05, .018, false), C.darkwood, on(a, R, .165), flat(a)); }
  [R - .22, R + .22].forEach((r) => p.add(lathe([[r + .04, .185], [r + .027, TOP, .022], [r - .027, TOP, .022], [r - .04, .185]], 44, 1, 1), steel, mid));
  [[R, .37, .215], [R + .36, .2, .2], [R - .36, .2, .2]].forEach(([r, w, y]) => [-.052, .052].forEach((d) => p.add(slab(w, .14, .06, .018, false), C.plank, on(ROAD + d, r, y), flat(ROAD + d))));
  // Where the gate's arm hinges, and where it comes to rest.
  two((s) => { const [a, , b] = on(ROAD, 1.94), x = a + s * Math.cos(ROAD) * .39, z = b - s * Math.sin(ROAD) * .39, h = s > 0 ? .6 : .56; p.add(peg(.1, .07, 10), stone, [x, .13, z]).add(peg(.05, h - .1), navy, [x, h / 2 + .07, z]).add(peg(.085, .08, 10), s > 0 ? brass : cream, [x, h, z]); });
  // The hill over the back of the ring, dark inside, open at both ends.
  p.add(lathe(DOME, 18, 76 / 360), C.grass, mid, [0, 142, 0]).add(lathe(ARCH.map(([x, y]) => [R + x, y]), 10, 76 / 360), like(C.slate, "#2b3148"), mid, [0, 142, 0]);
  const cap = plate([...DOME.map(([r, y, round]) => [r - R, y, round]), ...ARCH], .07, 0, { steps: 1 });
  [[142, 1], [218, -1]].forEach(([a, s]) => { const t = a / DEG, at = on(t); p.add(cap, C.grass, [at[0] + s * Math.cos(t) * .035, 0, at[2] - s * Math.sin(t) * .035], [0, a - 90, 0]).join(portal(), at, [0, a - s * 90, 0]); });
  // Two round firs, a bush and rocks on it.
  [[-.34, 1.97, -1.19, 1], [.36, 1.96, -1.08, .82]].forEach(([x, y, z, k]) => {
    p.add(peg(.05, .2, 8), C.bark, [x, y + .07, z]);
    [[.29, .1], [.23, .28], [.17, .45]].forEach(([r, h], i) => p.add(bend(lathe([[0, 0], [r, 0, .05], [r * .6, .13, .1], [.03, .31, .03], [0, .32]], 15, 1, 1), ([a, b, c]) => { const w = 1 + .09 * Math.cos(5 * Math.atan2(a, c) + i * 2); return [a * w, b, c * w]; }), fir, [x, y + h * k, z], [0, i * 25, 0], k));
  });
  p.add(lump(.19, { seg: 14, swell: .26, seed: 3 }), bush, [.08, 1.83, -.73]).add(lump(.11, { seg: 10, swell: .28, seed: 5 }), bush, [.27, 1.72, -.66]);
  [[-.4, 1.3, -.45, .13], [.55, .62, -.42, .16]].forEach(([x, y, z, r]) => p.add(lump(r, { seg: 8, seed: r * 40, flat: .75 }), stone, [x, y, z]));
  return p;
}

// The water tower.
const T = [-.6, -.14], out = (k, y) => [T[0] - .996 * k, y, T[1] - .087 * k], TIP = out(.76, 1.68);
function tower() {
  const p = new Part(), [x, z] = T, at = (a, y, b) => [x + a, y, z + b], legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  legs.forEach(([a, b], i) => {
    const [c, d] = legs[(i + 1) % 4];
    p.add(rail(at(a * .23, .1, b * .23), at(a * .18, 1.46, b * .18), .043), post).add(rail(at(a * .22, .38, b * .22), at(c * .19, 1.18, d * .19), .022), post).add(rail(at(c * .22, .38, d * .22), at(a * .19, 1.18, b * .19), .022), post);
  });
  p.add(slab(.55, .55, .07, .025), C.wood, at(0, 1.47, 0), Z).add(lathe([[0, 1.5], [.31, 1.5, .03], [.34, 2.04, .03], [0, 2.04]], 24, 1, 1), post, at(0, 0, 0));
  [1.62, 1.9].forEach((y) => { p.add(hoop(.355, .325, .028, 22), iron, at(0, y, 0)); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.add(DOT, brass, at(Math.sin(a) * .348, y, Math.cos(a) * .348), [0, a * DEG, 0]); } });
  p.add(lathe([[0, 2], [.43, 2, .02], [.41, 2.06, .02], [.05, 2.44, .05], [0, 2.45]], 24, 1, 1), red, at(0, 0, 0)).add(ball(.06, 8), brass, at(0, 2.48, 0));
  p.add(tube([out(.28, 1.76), out(.52, 1.8), out(.72, 1.76), TIP], .052, .042, { sides: 7, smooth: 3 }), iron).add(peg(.058, .04, 10), brass, TIP).add(rail(out(.68, 1.79), out(.37, 2.02), .018), C.linen);
  two((s) => p.add(rail(at(s * .08, .1, .31), at(s * .08, 1.5, .23)), steel));
  for (let i = 0; i < 5; i++) p.add(peg(.018, .17, 6), steel, at(0, .32 + i * .25, .3 - i * .015), X);
  return p;
}
const PIVOT = [on(ROAD, 1.94)[0] + Math.cos(ROAD) * .39, .62, on(ROAD, 1.94)[2] - Math.sin(ROAD) * .39];
function gate() { // Red and cream, a lamp at its end, a weight below its hinge.
  const p = new Part(), [a, , b] = PIVOT;
  p.add(peg(.03, .82), cream, [a, 1.01, b]).add(slab(.11, .14, .09, .03), iron, [a, .51, b]).add(ball(.065, 12), C.stop, [a, 1.46, b]).add(peg(.05, .035), brass, [a, 1.4, b]);
  [0, 1, 2].forEach((i) => p.add(peg(.038, .14, 10), red, [a, .76 + i * .25, b]));
  return p;
}

// The engine and the wagons are written round the middle of the track, the rail's top at y = 0.
// A wheel is turned in one piece: flange, tyre and face.
const tyre = (r, inner, seg) => lathe([[inner, -.03], [r + .022, -.03], [r + .022, -.012], [r, -.012], [r, .033, .01], [inner, .033]], seg, 1, 1);
const axle = (p, z, r, paint) => { two((s) => p.add(can(r, .062, .014, 14), steel, [s * .22, r, z], X).add(lid(r * .68), paint, [s * .262, r, z], [0, 0, -s * 90]).add(peg(r * .24, .05, 6), brass, [s * .255, r, z], X)); return p.add(can(.032, .42, 0, 6), iron, [0, r, z], X); };
function engine() {
  const p = new Part(), y = .75;
  axle(p, .36, .13, red); axle(p, -.45, .12, red);
  p.add(slab(.24, .13, .13), iron, [0, .19, .36]).add(slab(.24, .13, .13), iron, [0, .18, -.45]);
  p.add(slab(.31, .13, 1.14, .035), INK, [0, .3, 0]).add(slab(.7, 1.18, .055, .03), navy, [0, .5, 0], Z).add(slab(.24, .2, .16), INK, [0, .43, .36]).add(slab(.24, .2, .3), INK, [0, .43, -.1]);
  two((s) => {
    // Cylinders, buffers, side tanks.
    p.add(can(.087, .19, .03, 12), red, [s * .27, .36, .49], Z).add(peg(.092, .03, 10), brass, [s * .27, .36, .57], Z).add(slab(.1, .07, .09), INK, [s * .18, .36, .49]).add(can(.02, .34, 0, 6), steel, [s * .3, .36, .25], Z);
    [-1, 1].forEach((e) => p.add(can(.03, .08, 0, 8), iron, [s * .21, .36, e * .64], Z).add(peg(.058, .03, 10), steel, [s * .21, .36, e * .685], Z));
    p.add(slab(.46, .2, .13, .04), red, [s * .265, .62, .13], side(1)).add(slab(.38, .13, .012, .035, false), cream, [s * .329, .62, .13], side(s)).add(slab(.33, .085, .012, .025, false), red, [s * .335, .62, .13], side(s)).add(rail([s * .345, .53, -.1], [s * .345, .53, .58], .018), brass);
    for (let i = 0; i < 6; i++) p.add(DOT, brass, [s * .33, .7, -.05 + i * .072], side(s), 1, true);
  });
  [-.595, .595].forEach((z) => p.add(slab(.62, .12, .075, .025), red, [0, .37, z]));
  // The cow-catcher.
  for (let i = -3; i <= 3; i++) p.add(rail([i * .075, .34, .62], [i * .092, .07, .74 - Math.abs(i) * .015], .022), cream);
  p.add(tube([[-.29, .07, .69], [0, .07, .75], [.29, .07, .69]], .026, .026, { sides: 6, smooth: 3 }), red);
  // Boiler and smokebox.
  p.add(can(.235, .52, .02, 28), red, [0, .74, .15], Z);
  [.02, .36].forEach((z) => p.add(hoop(.248, .23, .022, 24), brass, [0, .74, z], Z));
  p.add(can(.258, .18, .03, 28), INK, [0, y, .47], Z).add(lathe([[0, 0], [.19, 0, .012], [.17, .028, .02], [0, .055]], 18, 1, 1), INK, [0, y, .555], Z).add(lid(.207, 24), steel, [0, y, .575], Z);
  [.67, .83].forEach((h) => p.add(slab(.21, .035, .02, .008, false), steel, [-.085, h, .605]).add(peg(.022, .07, 8), brass, [-.2, h, .57]));
  p.add(lid(.062), brass, [0, y, .622], Z).add(box(.11, .022, .018, 0, 0), brass, [0, y, .635]).add(peg(.022, .05, 8), steel, [0, y, .64], Z);
  for (let i = 0; i < 10; i++) p.add(DOT, steel, [Math.sin((i / 10) * TAU) * .232, y + Math.cos((i / 10) * TAU) * .232, .565], [0, 0, (-i / 10) * 360], 1, true);
  // Lamp, funnel, dome.
  p.add(slab(.17, .17, .12, .04), brass, [0, 1.075, .52]).add(lid(.078, 14), cream, [0, 1.075, .595], Z).add(lid(.055, 14), C.lamp, [0, 1.075, .608], Z).add(peg(.035, .05, 8), iron, [0, 1.175, .52]);
  p.add(lathe([[0, .95], [.11, .96, .02], [.07, 1.03, .04], [.09, 1.14, .03], [.13, 1.2, .02], [0, 1.2]], 18, 1, 1), INK, [0, 0, .36]).add(hoop(.142, .085, .028, 18), brass, [0, 1.222, .36]).add(lid(.09, 12), C.hole, [0, 1.21, .36]);
  p.add(lathe([[0, .93], [.135, .95, .02], [.105, 1, .03], [.105, 1.07, .08], [0, 1.15]], 20), brass, [0, 0, .04]).add(ball(.03, 8), brass, [0, 1.165, .04]);
  two((s) => p.add(rail([s * .082, .93, .21], [s * .082, 1.1, .21], .018), iron));
  p.add(peg(.018, .19, 6), iron, [0, 1.1, .21], X);
  // The cab.
  p.add(slab(.66, .46, .05), cream, [0, y, -.13]).add(slab(.66, .28, .05), cream, [0, .66, -.55]).add(lid(.085, 12), brass, [0, .72, -.162], [-90, 0, 0]).add(lid(.06, 12), C.amber, [0, .72, -.173], [-90, 0, 0]);
  two((s) => {
    p.add(slab(.46, .29, .05), cream, [s * .31, .665, -.34], side(1)).add(slab(.34, .035, .07, .012), brass, [s * .315, .815, -.34], side(1)).add(plate(star(.085, .045, .004), .025, .003, { steps: 1, back: false }), yellow, [s * .337, .66, -.34], side(s));
    [-.13, -.55].forEach((z) => p.add(slab(.055, .28, .055, .018), red, [s * .305, .92, z]));
    p.add(lid(.075, 14), brass, [s * .22, .9, -.097], Z).add(lid(.052, 14), C.glass, [s * .22, .9, -.083], Z);
  });
  return p.add(plate([[-.37, 1.02, .015], [-.2, 1.055, .1], [.2, 1.055, .1], [.37, 1.02, .015], [.37, 1.07, .03], [.2, 1.135, .15], [-.2, 1.135, .15], [-.37, 1.07, .03]], .55, .006, { steps: 1 }), C.dark, [0, 0, -.34]).add(slab(.18, .24, .04, .015), cream, [0, 1.145, -.38], Z);
}
const CR = .09, AX = -.1, ROD = .42, CY = .36, CZ = AX + CR + Math.sqrt(ROD * ROD - (CY - .23) ** 2);
function drivers() { // The big pair: spokes, a weight, and the pin the rod turns, written with the pin ahead.
  const p = new Part(), r = .23;
  two((s) => {
    p.add(tyre(r, .18, 20), steel, [s * .22, r, AX], [0, 0, -s * 90]).add(peg(.065, .085, 10), brass, [s * .23, r, AX], X);
    for (let i = 0; i < 4; i++) p.add(box(.035, .38, .04, 0, 0), red, [s * .22, r, AX], [i * 45 + 22, 0, 0]);
    p.add(slab(.17, .07, .035, .016), red, [s * .232, r, AX - .13], side(1)).add(peg(.03, .1, 8), iron, [s * .29, r, AX + CR], X).add(peg(.042, .03, 8), cream, [s * .335, r, AX + CR], X);
  });
  return p.add(can(.038, .44, 0, 5), iron, [0, r, AX], X);
}
function rod() { // From the crosshead back to the pin.
  const p = new Part();
  two((s) => p.add(slab(ROD, .058, .038, .016), steel, [s * .31, CY, CZ - ROD / 2], side(1)).add(slab(.095, .095, .066, .022), brass, [s * .305, CY, CZ], side(1)).add(peg(.05, .035, 8), brass, [s * .31, CY, CZ - ROD], X));
  return p;
}
function wagon(paint, load) {
  const p = new Part();
  [-.2, .2].forEach((z) => axle(p, z, .12, paint).add(slab(.24, .12, .12), iron, [0, .18, z]));
  p.add(slab(.34, .08, .66), INK, [0, .25, 0]).add(slab(.62, .68, .065), navy, [0, .315, 0], Z);
  two((s) => {
    p.add(slab(.64, .2, .055), paint, [s * .275, .44, 0], side(1)).add(slab(.66, .045, .075, .018), cream, [s * .275, .555, 0], side(1)).add(slab(.53, .2, .055), paint, [0, .44, s * .295]).add(slab(.55, .045, .075, .018), cream, [0, .555, s * .295]);
    [-.2, 0, .2].forEach((z) => { p.add(box(.03, .2, .05, 0, 0), brass, [s * .305, .44, z]); p.add(DOT, iron, [s * .322, .47, z], side(s), 1, true); });
    p.add(peg(.055, .03, 8), steel, [s * .18, .31, -.35], Z);
  });
  return p.add(can(.027, .2, 0, 8), iron, [0, .31, .42], Z).add(peg(.05, .05), iron, [0, .31, .53]).join(load); // Its hook reaches forward.
}
function robot() { // A small round head looking out, logs behind it.
  const p = new Part(), h = new Part().add(ball(.2, 18), C.white).add(hoop(.212, .18, .028, 18), C.orange, [0, .01, -.02], [-12, 0, 0]).add(slab(.27, .15, .08, .05), navy, [0, 0, .165]).add(can(.014, .12, 0, 6), steel, [0, .24, 0]).add(ball(.045, 10), C.stop, [0, .31, 0]).add(box(.09, .022, .016, 0, 0), C.glow, [0, -.11, .175]);
  two((s) => h.add(ball(.037, 8), C.glow, [s * .065, .005, .2]).add(ball(.014, 6), C.ink, [s * .065, .005, .236]).add(peg(.065, .06, 10), C.orange, [s * .2, 0, 0], X).add(peg(.028, .025, 6), steel, [s * .235, 0, 0], X));
  p.add(peg(.11, .2, 12), steel, [0, .42, .07]).join(h, [0, .66, .07], [0, -55, 0]);
  [[-.11, .42], [.11, .42], [0, .56]].forEach(([x, y]) => p.add(peg(.1, .16, 12), C.bark, [x, y, -.19], Z).add(peg(.072, .17, 12), C.paleposts, [x, y, -.19], Z));
  return p;
}
function blocks() { // Three big toy blocks with a shape on each side.
  const p = new Part();
  [[red, 0, .47, .14, 4, 4, .08], [C.blue, 0, .47, -.14, -5, 10, .064], [C.green, 0, .72, -.01, 32, 3, .085]].forEach(([paint, x, y, z, yaw, n, r]) => {
    const mark = n === 4 ? star(r, r * .55, .01) : [...Array(n)].map((_, i) => [Math.cos((i / n) * TAU + Math.PI / 2) * r, Math.sin((i / n) * TAU + Math.PI / 2) * r, .012]), b = new Part().add(slab(.25, .25, .25, .05), paint), sign = plate(mark, .024, .006, { steps: 1, back: false });
    two((s) => b.add(slab(.18, .18, .014, .04, false), cream, [s * .127, 0, 0], side(s)).add(sign, paint, [s * .137, 0, 0], side(s)));
    p.join(b.add(sign, cream, [0, .128, 0], [-90, 0, 0]), [x, y, z], [0, yaw, 0]);
  });
  return p;
}

const UP = new Vector3(0, 1, 0), RIGHT = new Vector3(1, 0, 0), WATER = "#8fd8ff";
export default {
  id: "train", name: "Train",
  spec: () => ({
    pulls: { nod: { stiff: 2.4, calm: .16 }, ding: { stiff: 1.9, calm: .09 }, down: { stiff: 1.5, calm: .45 }, give: { stiff: 2.6, calm: .2 } },
    nodes: {
      ground: { part: ground() },
      tower: { from: [T[0], .1, T[1]], part: tower(), moves: [{ by: "nod", turn: ["z", 5] }] },
      drop: { up: "tower", from: TIP, part: new Part().add(lathe([[0, -.045], [.033, -.035, .03], [.04, -.005, .03], [0, .06]], 10, 1, 1), C.sky, TIP) },
      gate: { from: PIVOT, part: gate() },
      engine: { part: engine() },
      wheels: { up: "engine", from: [0, .23, AX], part: drivers() },
      rod: { up: "engine", from: [0, CY, CZ], part: rod() },
      bell: { up: "engine", from: [0, 1.1, .21], part: new Part().add(lathe([[0, -.115], [.072, -.12, .012], [.052, -.075, .03], [.04, -.02, .03], [0, -.005]], 16, 1, 1), C.gold, [0, 1.1, .21]).add(ball(.022, 8), iron, [0, .98, .21]), moves: [{ by: "ding", turn: ["x", 38] }] },
      red: { part: wagon(C.teal, robot()) },
      last: { part: wagon(yellow, blocks()) },
    },
  }),
  live(rig, k) {
    const { nodes } = rig, radial = new Vector3(Math.sin(ROAD), 0, Math.cos(ROAD));
    const HOME = (-58 / DEG) * R;
    let s = HOME, go = -1, boost = 0, from = 0, way = 0, last = 0, out = false, settled = 1, fell = 1.2, puffed = 0, chuffed = 0, quarter = 0, shut = false;
    // Both axles over the rails.
    const stand = (node, at, front, back) => {
      const [ax, , az] = on((at + front) / R), [bx, , bz] = on((at + back) / R), t = -back / (front - back), x = bx + (ax - bx) * t, z = bz + (az - bz) * t, o = (-front * back) / (4 * R) / Math.hypot(x, z - Z0);
      (node.shift ||= new Vector3()).set(x + x * o, TOP, z + (z - Z0) * o);
      node.pose.setFromAxisAngle(UP, Math.atan2(ax - bx, az - bz));
    };
    const set = () => {
      const give = rig.t.give.x, turn = nodes.wheels.spin, y = .23 - CR * Math.sin(turn) - CY;
      stand(nodes.engine, s, .36, -.45); stand(nodes.red, s - 1.08 - give * .05, .2, -.2); stand(nodes.last, s - 1.88 - give * .11, .2, -.2);
      (nodes.rod.shift ||= new Vector3()).set(0, 0, AX + CR * Math.cos(turn) + Math.sqrt(ROD * ROD - y * y) - CZ); nodes.rod.pose.setFromAxisAngle(RIGHT, Math.asin(y / ROD));
      nodes.gate.pose.setFromAxisAngle(radial, (Math.PI / 2) * rig.t.down.x);
      rig.awake = true;
    };
    const steam = (n, size) => { const e = nodes.engine.shift, h = (s + .36) / R; k.puff([e.x + Math.cos(h) * .36, TOP + 1.3, e.z - Math.sin(h) * .36], n, { size, color: "#ffffff", wide: .45, up: 1.3 }); };
    set(); rig.shape();
    return {
      touch(node) {
        const at = (((s / R) % TAU) + TAU) % TAU, hidden = at > 2.25 && at < 4.1;
        if (node === "tower") { rig.kick("nod", 7); k.play("splash", { gain: .4 }); k.puff([TIP[0], 1.55, TIP[2]], 6, { size: .09, color: WATER, wide: .5, up: -1.6 }); }
        if (node === "gate") { rig.kick("down", shut ? -6 : 6); k.play("ding", { gain: .4, rate: 1.4 }); }
        if (node === "bell") k.play("bell", { gain: .5 });
        rig.kick("ding", node === "bell" ? 11 : 5).kick("give", 6); steam(5, .24);
                if (go < 0) { // Every round ends at home.
          out = hidden; go = out ? .3 : 0; boost = 0; from = last = s; way = (((HOME - s) % LONG) + LONG) % LONG;
          if (!k.calm && way < LONG / 2) way += LONG;
          k.play("whistle", { gain: .55 });
        } else { boost = Math.min(.6, boost + .25); k.play("toot", { gain: .4, rate: .95 + Math.random() * .2 }); }
        set();
      },
      step(dt, near) {
        settled = go < 0 ? Math.min(1, settled + dt / 2.5) : 0;
        let v = .29 * settled * ease.inOut(clamp(near)) * (k.calm ? .5 : 1);
        if (go >= 0) {
          const was = go; go += dt * (1 + boost); boost *= Math.exp(-dt);
          const u = clamp((go - .3) / 2.3), at = from + way * (out ? 1 - (1 - u) ** 3 : u * u * (3 - 2 * u)) - (go < .3 ? .08 * Math.sin((go / .3) * Math.PI) : 0);
          v = (at - last) / dt; last = at;
          if (was < .3 && go >= .3) { rig.to("give", 1); steam(7, .3); }
          if (was < 1.9 && go >= 1.9) { rig.to("give", 0); k.play("brake", { gain: .25 }); }
          if (go > 2.8) go = -1;
        }
        s = (s + v * dt) % LONG; rig.spin("wheels", (v * dt) / .23);
        // Steam and chuffs in time with the wheels.
        const q = Math.floor(nodes.wheels.spin / (Math.PI / 2)); puffed -= dt; chuffed -= dt;
        if (q !== quarter) {
          quarter = q;
          if (near > .5 && v > .05) rig.kick("ding", q % 2 ? .7 : -.7).kick("give", .35);
          if (near > .5 && puffed < 0 && v > .05) { puffed = .12; steam(1, go < 0 ? .11 : .2); }
          if (go > .3 && chuffed < 0) { chuffed = .17; k.play("chuff", { gain: .35, rate: .9 + Math.min(.5, v * .07) }); }
        }
        // The gate is down while the train is at its road.
        const ahead = (((ROAD * R - s) % LONG) + LONG) % LONG, close = ahead < 1.5 + Math.max(0, v) * .3 || ahead > LONG - 2.6;
        if (close !== shut) { shut = close; rig.to("down", shut ? 1 : 0); if (go >= 0) k.play("gate", { gain: .25 }); }
        // A drop swells at the spout, falls, and splashes on the line.
        const o = nodes.drop, was = fell; fell += dt * (near > .3 ? 1 : .35); if (fell > 2.4) fell = 0;
        const y = Math.min(1.4, 4.5 * Math.max(0, fell - 1.4) ** 2), size = y < 1.4 ? ease.out(clamp(fell / 1.2)) : 0;
        (o.shift ||= new Vector3()).set(0, -y, 0); o.scale.setScalar(Math.max(.001, size)); o.visible = size > .01;
        if (was < 1.958 && fell >= 1.958 && near > .5) k.puff([TIP[0], .3, TIP[2]], 3, { size: .05, color: WATER, wide: .5, up: .3 });
        set(); rig.step(dt);
      },
    };
  },
};
