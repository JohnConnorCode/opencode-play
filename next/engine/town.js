/* What people have built, for every game. Each gives a Part (shape.js) standing on y = 0, front +z; far: the same outline with few triangles.
     house({ seed, wall, roof, floors, wide, shop, lit, far })   wall: cream rose teal yellow blue white. roof: red navy orange slate straw. shop: bread apple fish toy flower
     tower({ seed, clock, far })   lighthouse({ far })   windmill({ far }) → { still, sails, at }: sails turn round z at `at`
     street({ lit, kind })   kind: lamp bench sign letterbox
     bridge({ long, wide, high })   along x, water runs under it along z
     boat({ color, sail, size })   bow +z, waterline y = 0, keel y = -0.25
     crate({ size, seed })   barrel({ color, size, lying })   rope({ r })   tent({ color })   gate({ wide })
   Same call, same shape. */
import { C, like } from "./colors.js";
import { at, chance, mesh } from "./nature.js";
import { Part, bend, box, brick, lathe, plate, rect, sheet, tube } from "./shape.js";

const TAU = Math.PI * 2, DEG = 180 / Math.PI;
const WALLS = { cream: "#fbe6bd", rose: "#f4a08c", teal: "#69bfb0", yellow: "#ffcb52", blue: "#8cc0ea", white: "#fbf6ea" };
const ROOFS = { red: ["#d8492f", "#bb3a25"], navy: ["#3d5480", "#2e4068"], orange: ["#f5852c", "#da6a1c"], slate: ["#77809a", "#636b83"], straw: ["#e8ba52", "#d09f3c"] };
const STREET = [["cream", "red"], ["teal", "orange"], ["rose", "navy"], ["yellow", "slate"], ["blue", "red"], ["white", "straw"]];
const wallPaint = (name) => like(C.plaster, WALLS[name] || WALLS.cream);
const roofPaint = (name, i = 0) => like(C.brick, (ROOFS[name] || ROOFS.red)[i]);
const BREAD = like(C.plaster, "#d98f3a");

// A slab with soft edges, cheap: 60 triangles, 38 without its back.
const slab = (w, h, d, r = 0.02, back = true) => plate(rect(w, h, r), d, Math.min(r * 0.6, d * 0.3), { steps: 1, rim: 1, back });
// A round plate with a soft rim, its face toward +z. back: closed behind, where it is seen from there.
const disc = (r, d, n = 16, back = false) => { const g = lathe([...(back ? [[0, -d / 2], [r, -d / 2]] : [[r, -d / 2]]), [r, d / 2, Math.min(0.015, d * 0.3)], [0, d / 2]], n, 1, 1).rotateX(Math.PI / 2); g.solid = { box: [r * 0.85, r * 0.85, d / 2], r: d / 2 }; return g; };
// A shape with round top, standing on its foot: doors, windows, openings.
const arch = (w, h, d, round = w * 0.48, back = false, steps = 2) => plate([[-w / 2, 0, 0.012], [w / 2, 0, 0.012], [w / 2, h, round], [-w / 2, h, round]], d, Math.min(0.012, d * 0.3), { steps, rim: 1, back });
const bud = (r, n = 6) => lathe([[0, -r], [r, 0, r * 0.9], [0, r]], n, 1, 1);
const rod = (a, b, r, sides = 6) => tube([a, b], r, r, { sides, smooth: 0, caps: false });
// A turned or cut shape has empty triangles at every sharp corner: they are taken out.
function done(p) {
  for (const { shape: g } of p.pieces) {
    if (g.slim) continue;
    const at = g.attributes.position.array, x = g.index.array, kept = [], same = (i, j) => Math.abs(at[i * 3] - at[j * 3]) + Math.abs(at[i * 3 + 1] - at[j * 3 + 1]) + Math.abs(at[i * 3 + 2] - at[j * 3 + 2]) < 1e-6;
    for (let i = 0; i < x.length; i += 3) if (!same(x[i], x[i + 1]) && !same(x[i + 1], x[i + 2]) && !same(x[i], x[i + 2])) kept.push(x[i], x[i + 1], x[i + 2]);
    g.setIndex(kept); g.slim = true;
  }
  return p;
}
// The pieces of one part laid into another, without becoming a thing of their own.
function put(p, q, pos, turn, size) { const m = at(pos, turn, size); for (const x of q.pieces) p.pieces.push({ ...x, m: m.clone().multiply(x.m), of: p.group }); return p; }

/** A gable roof with its ridge along x, its eaves' wall line at y = 0. */
function gable({ along, across, rise, roof, wall, tiles = 3, over = 0.2, side = 0.17, sag = 0.03, ridge = true }) {
  const q = new Part(), one = new Part(), deep = across / 2 + over, lean = Math.atan2(rise, across / 2), long = deep / Math.cos(lean), low = -rise * (over / (across / 2)), len = along + side * 2;
  const up = [0, Math.sin(lean), -Math.cos(lean)], out = [0, Math.cos(lean), Math.sin(lean)], turn = [-(90 - lean * DEG), 0, 0];
  const on = (s, n) => [0, low + up[1] * s + out[1] * n, deep + up[2] * s + out[2] * n];
  one.add(tiles ? slab(len, long + 0.04, 0.09, 0.03) : brick(len, long + 0.04, 0.09), roofPaint(roof, tiles ? 1 : 0), on(long / 2, -0.01), turn);
  const h = long / (tiles || 1), n = Math.max(4, Math.round(len / 0.45)), w = (len + 0.03) / n;
  if (tiles) {
    // One row: scallops with a lip that throws its own light.
    const edge = [];
    for (let k = 0; k < n; k++) { const x = -len / 2 - 0.015 + k * w; edge.push([x, 0.09], [x + w * 0.2, 0.005], [x + w * 0.8, 0.005]); }
    edge.push([len / 2 + 0.015, 0.09]);
    const m = edge.length, P = [...edge.map(([x, y]) => [x, y, 0.022]), ...edge.map(([x]) => [x, h + 0.05, 0.022]), ...edge.map(([x, y]) => [x, y, -0.03])], face = [], lip = [];
    for (let i = 0; i < m - 1; i++) { face.push([i, i + 1, m + i + 1], [i, m + i + 1, m + i]); lip.push([i, 2 * m + i, 2 * m + i + 1], [i, 2 * m + i + 1, i + 1]); }
    const row = mesh(P, [face, lip]);
    for (let j = 0; j < tiles; j++) one.add(row, roofPaint(roof, j % 2), on(j * h - 0.05, 0.06 + j * 0.007), turn);
  }
  put(q, one, [0, 0, 0]); put(q, one, [0, 0, 0], [0, 180, 0]);
  if (wall) for (const s of [-1, 1]) q.add(plate([[-across / 2, -0.04, 0.02], [across / 2, -0.04, 0.02], [0, rise - 0.02, 0.04]], 0.07, 0.015, { steps: 1, rim: 1, back: false }), wall, [s * (along / 2 - 0.025), 0, 0], [0, s * 90, 0]);
  if (ridge) q.add(tube([[-len / 2, rise + 0.075, 0], [0, rise + 0.07 - sag, 0], [len / 2, rise + 0.09, 0]], 0.07, 0.07, { sides: 6, smooth: 1 }), roofPaint(roof, 1));
  return q;
}

/** A window in its frame, its face toward +z, its middle at the middle. */
function pane(w, h, glass, { frame = C.white, bars = true, sill = true, flowers = null, far = false, shutters = null } = {}) {
  const q = new Part();
  if (far) return q.add(brick(w, h, 0.05), glass, [0, 0, 0.015]);
  q.add(slab(w + 0.14, h + 0.14, 0.07, 0.03, false), frame, [0, 0, 0.015]);
  q.add(slab(w, h, 0.05, 0.015, false), glass, [0, 0, 0.035]);
  if (bars) q.add(brick(0.04, h, 0.03), frame, [0, 0, 0.065], [0, 0, 0], 1, true).add(brick(w, 0.04, 0.03), frame, [0, h * 0.08, 0.065], [0, 0, 0], 1, true);
  if (shutters) for (const s of [-1, 1]) q.add(brick(w * 0.4, h + 0.08, 0.05), shutters, [s * (w / 2 + w * 0.21 + 0.08), 0, 0.025]);
  if (sill) q.add(slab(w + 0.22, 0.07, 0.16, 0.02, false), frame, [0, -h / 2 - 0.085, 0.06]);
  if (flowers) {
    q.add(slab(w + 0.1, 0.15, 0.15, 0.04, false), C.wood, [0, -h / 2 - 0.19, 0.09]);
    for (let i = 0; i < 3; i++) { const x = (i - 1) * (w + 0.04) * 0.3; q.add(bud(0.095), i % 2 ? C.leaf : C.leaf2, [x, -h / 2 - 0.11, 0.12], [0, i * 40, 0], [1.2, 0.8, 0.9], true); if (i !== 1) q.add(bud(0.068), flowers, [x + 0.02, -h / 2 - 0.045, 0.16], [20, i * 25, 0], [1, 1, 1], true); }
  }
  return q;
}

/** The thing a shop sells, about 0.24 across, its face toward +z. */
function ware(kind) {
  const q = new Part();
  if (kind === "bread") {
    q.add(lathe([[0, -0.15], [0.075, -0.11, 0.05], [0.075, 0.11, 0.05], [0, 0.15]], 8, 1, 1), BREAD, [0, 0, 0], [0, 0, 90], [1, 1, 0.85]);
    for (const x of [-0.05, 0.02, 0.09]) q.add(brick(0.035, 0.11, 0.04), C.cream, [x - 0.02, 0.012, 0.055], [0, 0, -35], 1, true);
  } else if (kind === "apple") {
    q.add(lathe([[0, -0.09], [0.075, -0.105, 0.04], [0.12, 0, 0.09], [0.08, 0.095, 0.05], [0, 0.07]], 8, 1, 1), C.red);
    q.add(rod([0, 0.06, 0], [0.015, 0.16, 0], 0.018, 5), C.bark).add(bud(0.05), C.leaf2, [0.065, 0.13, 0], [0, 0, -30], [1.2, 0.5, 0.6], true);
  } else if (kind === "fish") {
    q.add(plate([[-0.17, -0.09, 0.02], [-0.08, -0.025, 0.02], [0.0, -0.095, 0.08], [0.17, 0, 0.07], [0.0, 0.095, 0.08], [-0.08, 0.025, 0.02], [-0.17, 0.09, 0.02], [-0.135, 0, 0.02]], 0.07, 0.008, { steps: 1, rim: 1 }), C.orange);
    q.add(disc(0.022, 0.02, 8), C.navy, [0.09, 0.015, 0.042], [0, 0, 0], 1, true);
  } else if (kind === "toy") {
    q.add(slab(0.13, 0.13, 0.12, 0.025), C.blue, [-0.035, -0.045, 0]).add(slab(0.1, 0.1, 0.1, 0.022), C.yellow, [-0.03, 0.065, 0], [0, 0, 12]).add(bud(0.075, 8), C.red, [0.095, -0.045, 0.01]);
  } else {
    q.add(rod([0, -0.14, 0], [0, 0, 0], 0.02, 5), C.leaf);
    q.add(plate([...Array(10)].map((_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? 0.065 : 0.135; return [Math.cos(a) * k, Math.sin(a) * k, i % 2 ? 0 : 0.04]; }), 0.05, 0.012, { steps: 1, rim: 1, back: false }), C.pink, [0, 0.03, 0]);
    q.add(bud(0.045), C.yellow, [0, 0.03, 0.035]);
  }
  return q;
}
const AWNING = { bread: C.canvas, apple: C.felt, fish: like(C.felt, C.teal.c), toy: like(C.felt, C.blue.c), flower: like(C.felt, "#ec5f86") };

export function house({ seed = 0, wall, roof, floors, wide = 2.6, shop, lit = false, far = false } = {}) {
  const p = new Part("House"), r = chance(seed + 2100), n = ((seed % 6) + 6) % 6, look = STREET[n];
  wall = wall || look[0]; roof = roof || look[1]; floors = floors || (n % 2 ? 1 : 2);
  const W = wide, D = r.in(1.82, 1.98), H = floors > 1 ? 3.25 + r.in(-0.08, 0.1) : 2.1 + r.in(-0.04, 0.08), front = n % 3 === 2 && !shop, z = D / 2, side = n % 2 ? -1 : 1;
  const stucco = wallPaint(wall), trim = wall === "white" ? C.cream : C.white, glass = lit ? C.warm : like(C.glass, "#3d7396"), door = [C.teal, C.darkwood, C.teal, C.red, C.darkwood, C.blue][n], light = lit ? C.lamp : like(C.cream, "#e8f2f6");
  const rise = front ? r.in(1.12, 1.3) : r.in(1.02, 1.22), bloom = [C.red, C.pink, C.yellow, C.violet][(n + 1) % 4];

  p.add(far ? brick(W + 0.1, 0.18, D + 0.1) : slab(W + 0.1, D + 0.1, 0.2, 0.06), C.stone, [0, 0.08, 0], far ? [0, 0, 0] : [-90, 0, 0]);
  p.add(far ? brick(W, H, D) : bend(box(W, H, D, 0.07, 1), ([x, y, k]) => [x * (1 + 0.035 * (y / H)), y, k]), stucco, [0, H / 2, 0]);
  // The roof: its ridge along the street, or a gable looking out on it.
  const top = gable({ along: front ? D : W * 1.035, across: front ? W * 1.035 : D, rise, roof, wall: stucco, tiles: far ? 0 : shop ? 2 : 3, sag: r.in(0.015, 0.05), ridge: !far, over: front ? 0.14 : 0.22, side: front ? 0.2 : 0.16 });
  put(p, top, [0, H, 0], front ? [0, 90, 0] : [0, 0, 0]);
  // A chimney a little out of true.
  const cx = -side * W * (front ? 0.22 : 0.29), cz = -D * 0.2, foot = H + rise * (front ? 1 - Math.abs(cx) / (W / 2) : 1 - Math.abs(cz) / (D / 2)) - 0.14, head = H + rise + 0.3, tilt = [0, 0, r.in(-4, 4)];
  p.add(far ? brick(0.34, head - foot, 0.32) : slab(0.34, head - foot, 0.3, 0.04), like(C.brick, "#b9604a"), [cx, (head + foot) / 2, cz], tilt);
  if (!far) { p.add(brick(0.43, 0.1, 0.39), C.stone, [cx - tilt[2] * 0.004, head + 0.02, cz], tilt); if (!shop) p.add(lathe([[0, 0], [0.09, 0], [0.065, 0.2], [0.09, 0.24], [0, 0.24]], 8), C.deep, [cx - tilt[2] * 0.005, head + 0.06, cz]); }

  const dx = shop ? W * 0.29 : side * W * 0.22;
  if (far) p.add(arch(0.66, 1.3, 0.08), door, [dx, 0.1, z + 0.01]);
  else {
    p.add(arch(0.84, 1.4, 0.07, 0.41, false, 3), trim, [dx, 0.14, z + 0.01]).add(arch(0.66, 1.3, 0.07, 0.32, false, 3), door, [dx, 0.16, z + 0.045]);
    if (!shop) p.add(disc(0.11, 0.03, 8), glass, [dx, 1.14, z + 0.085]);
    p.add(bud(0.045), C.brass, [dx + side * 0.19, 0.74, z + 0.11]);
    p.add(slab(0.96, 0.4, 0.14, 0.05), C.stone, [dx, 0.08, z + 0.2], [-90, 0, 0]);
    const lx = dx - (shop ? -0.52 : side * 0.55);
    p.add(brick(0.05, 0.05, 0.14), C.iron, [lx, 1.45, z + 0.05]).add(bud(0.1, 8), light, [lx, 1.34, z + 0.13]);
    if (!shop) p.add(bud(0.09), C.navy, [lx, 1.43, z + 0.13], [0, 0, 0], [1.3, 0.6, 1.3]);
  }

  if (shop) {
    const sx = -W * 0.17, sw = W * 0.5, cloth = AWNING[shop] || C.felt;
    put(p, pane(sw, 0.8, lit ? C.warm : like(C.glass, "#4f86a6"), { frame: trim, bars: false, sill: false, far }), [sx, 0.94, z]);
    if (far) p.add(brick(sw + 0.34, 0.06, 0.55), cloth, [sx, 1.56, z + 0.22], [27, 0, 0]);
    else {
      p.add(slab(sw + 0.22, 0.09, 0.3, 0.025), C.wood, [sx, 0.47, z + 0.13]);
      for (let i = 0; i < 2; i++) put(p, ware(shop), [sx + (i - 0.5) * sw * 0.46, shop === "flower" ? 0.66 : shop === "bread" ? 0.59 : 0.61, z + 0.17], [0, (i - 0.5) * 24, 0], 1.05);
      const stripes = 5, each = (sw + 0.34) / stripes;
      for (let i = 0; i < stripes; i++) p.add(plate([[-each / 2, -0.3, each * 0.42], [each / 2, -0.3, each * 0.42], [each / 2, 0.3, 0.008], [-each / 2, 0.3, 0.008]], 0.045, 0.008, { steps: 1, rim: 1, back: false }), i % 2 ? C.linen : cloth, [sx + (i - (stripes - 1) / 2) * each, 1.54, z + 0.27], [-63, 0, 0]);
    }
    // The round sign hangs out past the corner.
    const gx = -W / 2 - 0.4, gy = floors > 1 ? 1.86 : 1.24;
    p.add(far ? brick(0.54, 0.05, 0.05) : rod([-W / 2 + 0.02, gy + 0.34, z - 0.1], [gx - 0.06, gy + 0.34, z - 0.1], 0.028), C.iron, far ? [-W / 2 - 0.25, gy + 0.34, z - 0.1] : [0, 0, 0]);
    p.add(disc(0.3, 0.08, far ? 10 : 16, true), C.darkwood, [gx, gy, z - 0.1]);
    if (!far) { p.add(disc(0.245, 0.03, 16), C.cream, [gx, gy, z - 0.045]); put(p, ware(shop), [gx, gy - (shop === "flower" ? -0.02 : 0), z], [0, 0, 0], 1.3); p.add(brick(0.04, 0.07, 0.04), C.iron, [gx, gy + 0.31, z - 0.1]); }
  } else {
    put(p, pane(0.66, 0.72, glass, { frame: trim, flowers: far ? null : bloom, far }), [-side * W * 0.24, 1.08, z]);
  }
  if (floors > 1) {
    if (!far) p.add(slab(W * 1.02 + 0.09, D + 0.09, 0.09, 0.025), trim, [0, 1.86, 0], [-90, 0, 0]);
    for (const s of [-1, 1]) put(p, pane(0.56, 0.66, glass, { frame: trim, far, flowers: !far && !shop && s === -side && n % 4 ? bloom : null, shutters: !far && n % 4 === 0 ? door : null, bars: !shop }), [s * W * 0.235, 2.56, z], [0, 0, s < 0 ? r.in(-1.5, 1.5) : 0]);
  }
  if (front && !far) p.add(disc(0.25, 0.07, 14), trim, [0, H + rise * 0.34, z + 0.01]).add(disc(0.18, 0.03, 12), glass, [0, H + rise * 0.34, z + 0.055]).add(brick(0.035, 0.36, 0.02), trim, [0, H + rise * 0.34, z + 0.08], [0, 0, 0], 1, true).add(brick(0.36, 0.035, 0.02), trim, [0, H + rise * 0.34, z + 0.08], [0, 0, 0], 1, true);
  // A little window looks out of a low roof.
  if (floors === 1 && !front && !shop) {
    const wx = -side * W * 0.2, wz = D * 0.3, wy = H + rise * 0.18;
    p.add(slab(0.56, 0.56, 0.5, 0.04), stucco, [wx, wy + 0.24, wz - 0.1]);
    put(p, gable({ along: 0.56, across: 0.62, rise: 0.27, roof, wall: stucco, tiles: 0, over: 0.09, side: 0.08, sag: 0, ridge: false }), [wx, wy + 0.52, wz - 0.1], [0, 90, 0]);
    put(p, pane(0.3, 0.28, glass, { frame: trim, far }), [wx, wy + 0.31, wz + 0.15]);
  }
  // The sides and the back are lived in too.
  const x = (y) => (W / 2) * (1 + 0.035 * (y / H)), high = floors > 1 ? 2.56 : 1.15;
  for (const s of shop ? [1] : [-1, 1]) put(p, pane(0.5, 0.6, glass, { frame: trim, bars: false, far, sill: !shop }), [s * x(high), high, -D * 0.08], [0, s * 90, 0]);
  put(p, pane(0.6, 0.6, glass, { frame: trim, far, sill: false, bars: !shop }), [side * 0.4, high, -z], [0, 180, 0]);
  // Built by hand: nothing stands quite straight.
  const lean = r.in(-0.022, 0.022), m = at().set(1, lean, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  for (const piece of p.pieces) piece.m.premultiply(m);
  return done(p);
}

export function tower({ seed = 0, clock = true, far = false } = {}) {
  const p = new Part("Tower"), r = chance(seed + 2200), n = ((seed % 3) + 3) % 3;
  const body = [wallPaint("cream"), like(C.brick, "#c96a4c"), wallPaint("white")][n], roof = ["red", "navy", "orange"][n], trim = [C.white, C.cream, like(C.stone, "#c9cdd6")][n], H = 3.7 + r.in(-0.1, 0.14), z = 0.53;
  const soft = (w, h, d, round = 0.05) => (far ? brick(w, h, d) : slab(w, h, d, round));
  const door = (w, h, d) => (far ? brick(w, h, d).translate(0, h / 2, 0) : arch(w, h, d));
  p.add(soft(1.4, 0.36, 1.4, 0.09), C.stone, [0, 0.16, 0]);
  p.add(bend(far ? brick(1.1, H, 1.1) : box(1.1, H, 1.1, 0.07, 1), ([x, y, k]) => { const t = 1.02 - 0.08 * (y / H + 0.5); return [x * t, y, k * t]; }), body, [0, 0.3 + H / 2, 0]);
  p.add(door(0.6, 0.98, 0.08), trim, [0, 0.32, z + 0.02]).add(door(0.44, 0.9, 0.08), C.darkwood, [0, 0.32, z + 0.05]);
  if (!far) p.add(bud(0.04), C.brass, [0.12, 0.74, z + 0.11]).add(soft(0.72, 0.1, 0.36), C.stone, [0, 0.38, z + 0.16]).add(arch(0.32, 0.45, 0.07), trim, [0, 1.85, z]).add(arch(0.22, 0.38, 0.07), C.glass, [0, 1.88, z + 0.025]);
  const C0 = 0.3 + H;
  p.add(soft(1.3, 0.17, 1.3), trim, [0, C0 + 0.05, 0]);
  // The clock, or a round window where there is none.
  const cy = C0 - 0.6;
  for (const turn of far ? [0] : [0, 90, -90]) {
    const q = new Part();
    q.add(disc(0.41, 0.09, far ? 8 : 14), clock ? C.brass : trim, [0, 0, 0.02]);
    q.add(disc(0.34, 0.04, far ? 8 : 14), clock ? C.white : C.glass, [0, 0, 0.07]);
    if (clock) {
      const hour = -((seed * 3 + 10) % 12) * 30;
      for (const [deg, len, wide] of [[hour, 0.18, 0.06], [0, 0.27, 0.042]]) { const a = (deg / 180) * Math.PI; q.add(brick(wide, len, 0.025), C.navy, [-Math.sin(a) * (len / 2 - 0.03), Math.cos(a) * (len / 2 - 0.03), 0.105], [0, 0, deg], 1, true); }
      if (!far && !turn) { for (let i = 0; i < 4; i++) q.add(brick(0.04, 0.07, 0.02), C.navy, [Math.sin((i / 4) * TAU) * 0.28, Math.cos((i / 4) * TAU) * 0.28, 0.095], [0, 0, i * 90], 1, true); q.add(bud(0.04), C.brass, [0, 0, 0.12], [0, 0, 0], 1, true); }
    } else if (!far) q.add(brick(0.04, 0.66, 0.02), trim, [0, 0, 0.1], [0, 0, 0], 1, true).add(brick(0.66, 0.04, 0.02), trim, [0, 0, 0.1], [0, 0, 0], 1, true);
    put(p, q, [Math.sin(turn / DEG) * 0.5, cy, Math.cos(turn / DEG) * 0.5], [0, turn, 0]);
  }
  // The bell floor: four posts and four arches, open all round.
  const B = C0 + 0.12;
  for (const x of [-0.4, 0.4]) for (const k of [-0.4, 0.4]) p.add(lathe([[0.11, 0], [0.11, 0.92]], far ? 6 : 10), body, [x, B, k]);
  p.add(brick(0.64, 0.27, 0.64), C.darkwood, [0, B + 0.765, 0]); // Shade under the roof: the arches are never seen from inside.
  const lintel = [[-0.33, 0.0, 0.015], [-0.24, 0.17, 0.1], [0, 0.25, 0.12], [0.24, 0.17, 0.1], [0.33, 0.0, 0.015], [0.33, 0.34, 0.015], [-0.33, 0.34, 0.015]];
  for (let i = 0; i < 4; i++) p.add(plate(lintel, 0.16, 0.012, { steps: 1, rim: far ? 0 : 1, back: false }), body, [Math.sin((i / 4) * TAU) * 0.42, B + 0.56, Math.cos((i / 4) * TAU) * 0.42], [0, i * 90, 0]);
  p.add(far ? lathe([[0, 0], [0.24, 0], [0, 0.33]], 6) : lathe([[0, 0], [0.25, 0], [0.19, 0.07], [0.14, 0.27, 0.09], [0, 0.33]], 10, 1, 1), C.brass, [0, B + 0.28, 0]);
  p.add(rod([-0.4, B + 0.66, 0], [0.4, B + 0.66, 0], 0.035, far ? 3 : 6), C.darkwood);
  if (!far) p.add(rod([0, B + 0.58, 0], [0, B + 0.68, 0], 0.03), C.iron);
  const T = B + 0.9;
  p.add(soft(1.24, 0.15, 1.24), trim, [0, T + 0.05, 0]);
  p.add(lathe(far ? [[0, 0], [0.82, 0], [0.3, 0.75], [0, 1.43]] : [[0, 0], [0.82, 0], [0.6, 0.17, 0.22], [0.3, 0.8], [0.035, 1.42], [0, 1.43]], far ? 12 : 28, 1, 1), roofPaint(roof), [0, T + 0.11, 0]);
  p.add(far ? bud(0.09) : lathe([[0, 0], [0.03, 0], [0.09, 0.09], [0.02, 0.18], [0.02, 0.32], [0, 0.33]], 6), C.gold, far ? [0, T + 1.57, 0] : [0, T + 1.47, 0]);
  return done(p);
}

export function street({ lit = false, kind = "lamp" } = {}) {
  if (kind === "bench") {
    const p = new Part("Bench");
    for (const s of [-1, 1]) p.add(plate([[-0.3, 0, 0.02], [-0.19, 0, 0.02], [-0.1, 0.3, 0.05], [0.14, 0.3, 0.05], [0.22, 0, 0.02], [0.33, 0, 0.02], [0.23, 0.45, 0.04], [-0.15, 0.45, 0.03], [-0.22, 0.95, 0.04], [-0.33, 0.93, 0.04]], 0.09, 0.015, { steps: 1, rim: 1 }), C.navy, [s * 0.69, -0.005, 0], [0, -90, 0]);
    for (const k of [-0.035, 0.205]) p.add(slab(1.62, 0.21, 0.07, 0.03), C.wood, [0, 0.47, k], [-90, 0, 0]);
    p.add(slab(1.62, 0.25, 0.07, 0.03), C.wood, [0, 0.79, -0.232], [-9, 0, 0]);
    return done(p);
  }
  if (kind === "sign") {
    const p = new Part("Sign");
    p.add(lathe([[0, -0.03], [0.085, -0.03], [0.07, 1.5], [0.095, 1.54, 0.015], [0.03, 1.66, 0.03], [0, 1.67]], 10, 1, 1), C.paleposts);
    for (const [y, s, turn, paint] of [[1.34, 1, 12, C.plank], [1.04, -1, -16, C.wood]]) p.add(plate([[-0.36, -0.12, 0.03], [0.3, -0.12, 0.02], [0.48, 0, 0.03], [0.3, 0.12, 0.02], [-0.36, 0.12, 0.03]], 0.08, 0.018, { steps: 2, rim: 1 }), paint, [s * 0.13 * Math.cos(turn / DEG), y, 0.08 - s * 0.13 * Math.sin(turn / DEG)], [0, turn, s > 0 ? 2 : 178]);
    for (const [x, k, q] of [[0.11, 0.05, 1], [-0.08, 0.09, 0.7], [-0.04, -0.11, 0.8]]) p.add(bud(0.09, 8), C.stone, [x, 0.02, k], [0, x * 300, 0], [q, q * 0.6, q], true);
    return done(p);
  }
  if (kind === "letterbox") {
    const p = new Part("Letterbox");
    p.add(lathe([[0, -0.02], [0.29, -0.02], [0.23, 0.13], [0.23, 0.99], [0.29, 1.03], [0.28, 1.1], [0.22, 1.11], [0.16, 1.22, 0.09], [0, 1.27]], 16, 1, 1), C.red);
    p.add(slab(0.24, 0.09, 0.06, 0.03, false), C.brass, [0, 0.84, 0.22]).add(brick(0.17, 0.035, 0.02), C.hole, [0, 0.84, 0.256], [0, 0, 0], 1, true);
    p.add(slab(0.26, 0.4, 0.04, 0.05, false), C.dark, [0, 0.44, 0.222]).add(bud(0.035), C.brass, [0.07, 0.46, 0.25], [0, 0, 0], 1, true).add(bud(0.055), C.brass, [0, 1.29, 0]);
    return done(p);
  }
  const p = new Part("Lamp"), glow = lit ? C.lamp : like(C.cream, "#d5ebf2");
  p.add(lathe([[0, -0.02], [0.19, -0.02], [0.19, 0.08, 0.02], [0.09, 0.16, 0.02], [0.06, 0.34], [0, 0.34]], 10, 1, 1), C.navy);
  p.add(lathe([[0.055, 0.32], [0.042, 2.12], [0.075, 2.16], [0.05, 2.2], [0, 2.2]], 8), C.navy);
  p.add(lathe([[0, 2.18], [0.11, 2.2, 0.015], [0.18, 2.5], [0, 2.5]], 10, 1, 1), glow);
  p.add(lathe([[0, 2.48], [0.26, 2.5, 0.015], [0.2, 2.56], [0.06, 2.66, 0.03], [0, 2.67]], 10, 1, 1), C.navy);
  p.add(bud(0.045), C.brass, [0, 2.695, 0]);
  for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 4) * TAU; p.add(rod([Math.sin(a) * 0.11, 2.19, Math.cos(a) * 0.11], [Math.sin(a) * 0.18, 2.5, Math.cos(a) * 0.18], 0.019, 4), C.navy); }
  return done(p);
}

export function lighthouse({ far = false } = {}) {
  const p = new Part("Lighthouse"), seg = far ? 12 : 28, wide = (y) => 0.8 - 0.3 * ((y - 0.2) / 3.95), white = like(C.plaster, "#fbf6ea"), red = like(C.plaster, "#e2402c");
  p.add(lathe([[0, -0.08], [1.14, -0.08], [1.02, 0.2, 0.14], [0, 0.26]], far ? 9 : 16, 1, 1), C.stone, [0.42, 0, 0], [0, 0, 0], [1.5, 1, 1.05]);
  for (let i = 0; i < 5; i++) { const a = 0.2 + i * 0.79, b = a + 0.79; p.add(lathe([[wide(a), a], [wide(b), b]], seg), i % 2 ? red : white); }
  const hole = (w, h) => (far ? brick(w, h, 0.1).translate(0, h / 2, 0) : arch(w, h, 0.1));
  if (!far) p.add(hole(0.44, 0.78), C.stone, [0, 0.22, wide(0.6) - 0.03]);
  p.add(hole(0.3, 0.68), C.teal, [0, 0.23, wide(0.6)]);
  for (const [y, a] of [[2.1, 0.5], [3.3, -0.45]]) { const k = wide(y + 0.15) - 0.015, at = [Math.sin(a) * k, y, Math.cos(a) * k]; p.add(hole(0.24, 0.34), C.navy, at, [0, a * DEG, 0]); if (!far) p.add(brick(0.34, 0.06, 0.14), C.stone, [at[0], y - 0.02, at[2]], [0, a * DEG, 0]); }
  p.add(lathe([[0, 4.1], [0.5, 4.12], [0.76, 4.24, 0.02], [0.76, 4.34, 0.02], [0, 4.35]], far ? 9 : 18, 1, 1), C.navy);
  p.add(lathe([[0.4, 4.33], [0.4, 5.02]], far ? 8 : 18), C.lamp);
  for (let i = 0; i < (far ? 4 : 6); i++) { const a = ((i + 0.5) / (far ? 4 : 6)) * TAU; p.add(brick(0.045, 0.7, 0.045), C.navy, [Math.sin(a) * 0.4, 4.68, Math.cos(a) * 0.4], [0, a * DEG, 0]); }
  if (!far) {
    p.add(tube([...Array(10)].map((_, i) => [Math.sin((i / 10) * TAU) * 0.69, 4.66, Math.cos((i / 10) * TAU) * 0.69]), 0.028, 0.03, { sides: 4, smooth: 2, closed: true }), C.iron);
    for (let i = 0; i < 6; i++) p.add(brick(0.045, 0.34, 0.04), C.iron, [Math.sin((i / 6) * TAU) * 0.69, 4.49, Math.cos((i / 6) * TAU) * 0.69], [0, 0, 0], 1, true);
  }
  p.add(lathe([[0, 4.98], [0.55, 4.99], [0.47, 5.12], [0.36, 5.34, 0.2], [0.09, 5.56, 0.1], [0, 5.58]], far ? 8 : 18, 1, 1), C.red);
  p.add(rod([0, 5.55, 0], [0, 5.99, 0], 0.03, far ? 4 : 6), C.navy);
  if (!far) p.add(bud(0.09), C.navy, [0, 5.68, 0]);
  // The keeper's house at its foot.
  const hx = 1.14, hz = 0.08;
  p.add(far ? brick(0.94, 0.78, 0.9) : slab(0.94, 0.78, 0.9, 0.05), white, [hx, 0.57, hz]);
  put(p, gable({ along: 0.94, across: 0.9, rise: 0.46, roof: "red", wall: white, tiles: far ? 0 : 2, over: 0.1, side: 0.1, sag: 0.01, ridge: false }), [hx, 0.96, hz]);
  if (!far) p.add(rod([hx - 0.56, 1.45, hz], [hx + 0.56, 1.45, hz], 0.05), roofPaint("red", 1));
  p.add(hole(0.27, 0.5), C.teal, [hx - 0.19, 0.2, hz + 0.43]);
  put(p, pane(0.22, 0.24, C.warm, { bars: false, sill: false, far }), [hx + 0.2, 0.62, hz + 0.45]);
  if (!far) p.add(slab(0.17, 0.46, 0.17, 0.035), like(C.brick, "#b9604a"), [hx + 0.24, 1.34, hz - 0.18]);
  return done(p);
}

export function windmill({ far = false } = {}) {
  const still = new Part("Windmill"), sails = new Part("Windmill"), seg = far ? 12 : 28, wide = (y) => 1.12 - 0.34 * ((y - 0.5) / 2.95), white = like(C.plaster, "#fbf0d6"), hub = [0, 3.62, 1.3];
  still.add(lathe([[0, -0.05], [1.34, -0.05], [1.3, 0.48], [1.14, 0.56], [0, 0.56]], seg, 1, 1), C.stone);
  still.add(lathe([[wide(0.5), 0.5], [wide(2), 2], [wide(3.45), 3.45]], seg), white);
  still.add(lathe([[wide(3.4), 3.34], [wide(3.4) + 0.12, 3.41], [wide(3.4) + 0.11, 3.53], [0.6, 3.54]], seg), C.darkwood);
  still.add(lathe([[0, 3.5], [0.93, 3.52], [0.86, 3.82, 0.15], [0.58, 4.3, 0.3], [0.12, 4.62, 0.12], [0, 4.64]], far ? 10 : 24, 1, 1), roofPaint("red"));
  still.add(lathe([[0, 4.58], [0.05, 4.6], [0.11, 4.72, 0.08], [0, 4.83]], far ? 5 : 8, 1, 1), C.gold);
  still.add(rod([0, hub[1], 0.6], [0, hub[1], hub[2] - 0.08], 0.13, far ? 6 : 10), C.darkwood);
  const hole = (w, h) => (far ? brick(w, h, 0.12).translate(0, h / 2, 0) : arch(w, h, 0.12));
  if (!far) still.add(hole(0.74, 1.16), C.stone, [0, 0.5, wide(0.9) - 0.06]);
  still.add(hole(0.56, 1.05), C.teal, [0, 0.5, wide(0.9) - 0.025]);
  if (!far) still.add(bud(0.045), C.brass, [0.16, 1.02, wide(0.9) + 0.05]).add(slab(0.86, 0.12, 0.42, 0.04), C.stone, [0, 0.5, 1.22]);
  for (const [a, y] of [[0.75, 1.75], [-0.75, 2.45], [Math.PI, 2.2]]) { const k = wide(y); put(still, pane(0.3, 0.36, C.glass, { frame: C.darkwood, bars: false, sill: !far, far }), [Math.sin(a) * (k - 0.015), y, Math.cos(a) * (k - 0.015)], [0, a * DEG, 0]); }
  if (!far) for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.45; still.add(bud(0.2), like(C.stone, i % 2 ? "#a6abb6" : "#cbc8c0"), [Math.sin(a) * 1.28, 0.16 + (i % 3) * 0.09, Math.cos(a) * 1.28], [0, a * DEG, 0], [1.2, 0.7, 0.45], true); }
  // The sails, round their own middle.
  for (let i = 0; i < 4; i++) {
    const q = new Part();
    q.add(far ? brick(0.11, 2.16, 0.09) : slab(0.11, 2.16, 0.09, 0.025), C.post, [0, 1.1, 0]);
    q.add(far ? brick(0.46, 1.52, 0.04) : slab(0.46, 1.52, 0.04, 0.035), C.linen, [0.28, 1.31, -0.01], [0, -9, 0]);
    if (!far) { for (let j = 0; j < 3; j++) q.add(brick(0.56, 0.04, 0.035), C.wood, [0.27, 0.62 + j * 0.69, 0.035], [0, -9, 0], 1, true); q.add(brick(0.045, 1.55, 0.035), C.wood, [0.52, 1.31, 0.06], [0, -9, 0], 1, true); }
    put(sails, q, [0, 0, 0], [0, 0, i * 90 + 20]);
  }
  sails.add(lathe([[0, -0.13], [0.24, -0.13, 0.03], [0.24, 0.07, 0.03], [0.1, 0.16, 0.06], [0, 0.18]], far ? 8 : 14, 1, 1), C.red, [0, 0, 0.02], [90, 0, 0]);
  if (!far) sails.add(bud(0.07, 8), C.brass, [0, 0, 0.21]);
  return { still: done(still), sails: done(sails), at: hub };
}

export function bridge({ long = 4.6, wide = 1.5, high = 1.15 } = {}) {
  const p = new Part("Bridge"), L = long / 2, W = wide / 2, a = Math.min(L * 0.56, L - 0.5), rise = high - 0.34;
  const deck = (x) => 0.1 + (high - 0.1) * Math.cos((x / L) * (Math.PI / 2)) ** 1.3, under = (x) => rise * Math.sqrt(Math.max(0, 1 - (x / a) ** 2));
  const stone = like(C.stone, "#c9bfae"), dark = like(C.stone, "#a69d8f"), pale = like(C.stone, "#e0d8c8");
  const xs = (n, from, to) => [...Array(n + 1)].map((_, i) => from + ((to - from) * i) / n);
  // One thick body with the arch cut out of it from below.
  // Points of a curve are not rounded: they get one soft direction; only true corners are.
  const curve = (n, from, to, y) => xs(n, from, to).map((x, i) => [x, y(x), i && i < n ? 0 : 0.02]);
  const body = [[-L, -0.08, 0.02], [-a, -0.08, 0.02], ...curve(10, -a, a, under), [a, -0.08, 0.02], [L, -0.08, 0.02], ...curve(8, L, -L, deck)];
  p.add(plate(body, wide - 0.16, 0.008, { steps: 1, rim: 1 }), stone);
  for (const s of [-1, 1]) {
    const k = s * (W - 0.09);
    p.add(plate([...curve(8, -L, L, (x) => deck(x) - 0.06), ...curve(8, L, -L, (x) => deck(x) + 0.3)], 0.18, 0.008, { steps: 1, rim: 1 }), stone, [0, 0, k]);
    p.add(tube(xs(5, -L + 0.02, L - 0.02).map((x) => [x, deck(x) + 0.32, k]), 0.1, 0.1, { sides: 6, smooth: 2, caps: false }), pale);
    for (const x of [-L + 0.03, L - 0.03]) p.add(lathe([[0, -0.3], [0.15, -0.3], [0.15, 0.27], [0.175, 0.31], [0.11, 0.45, 0.05], [0, 0.49]], 7, 1, 1), dark, [x, deck(x) + 0.16, k]);
    // The ring of stones round the arch.
    for (let i = 0; i < 6; i++) {
      const t = Math.PI * ((i + 0.5) / 6), x = -Math.cos(t) * (a + 0.08), y = Math.sin(t) * (rise + 0.09), turn = Math.atan2(Math.cos(t) * a, Math.sin(t) * rise) * DEG;
      p.add(slab(((Math.PI * (a + rise)) / 2 / 6) * 0.91, 0.21, 0.07, 0.035, false), i % 2 ? dark : pale, [x, y, s * (W - 0.07)], [0, s > 0 ? 0 : 180, s > 0 ? turn : -turn]);
    }
  }
  return done(p);
}

export function crate({ size = 0.7, seed = 0 } = {}) {
  const p = new Part("Crate"), r = chance(seed + 2300), q = new Part(), h = 0.525, e = 0.13, wood = [C.plank, C.wood, C.paleposts][((seed % 3) + 3) % 3], edge = seed % 3 === 1 ? C.plank : C.darkwood;
  q.add(slab(0.95, 0.95, 0.95, 0.05), wood, [0, h, 0]);
  for (let i = 0; i < 4; i++) {
    const f = new Part();
    for (const y of [-0.46, 0.46]) f.add(rod([-0.52, y, 0.46], [0.52, y, 0.46], 0.065, 8), edge);
    f.add(rod([-0.46, -0.5, 0.46], [-0.46, 0.5, 0.46], 0.065, 8), edge);
    f.add(brick(1.18, e * 0.8, 0.035), edge, [0, 0, 0.48], [0, 0, (i + seed) % 2 ? 45 : -45]);
    put(q, f, [0, h, 0], [0, i * 90, 0]);
  }
  for (const x of [-0.3, 0, 0.3]) q.add(brick(0.25, 0.05, 0.92), wood, [x, 1.01, 0]);
  return done(put(p, q, [0, 0, 0], [0, r.in(-7, 7), 0], size));
}

export function barrel({ color, size = 0.8, lying = false } = {}) {
  const p = new Part("Barrel"), q = new Part(), paint = color ? like(C.post, (C[color] || C.wood).c) : C.post, iron = color ? C.brass : C.iron;
  // In its own measures one high, its middle at the middle.
  const belly = (y) => 0.3 + 0.1 * (1 - (2 * y) ** 2);
  q.add(lathe([[0, -0.47], [0.27, -0.47], [belly(-0.5), -0.5], [belly(0), 0, 0.9], [belly(0.5), 0.5], [0.27, 0.47], [0, 0.47]], 18, 1, 2), paint);
  for (const y of [-0.29, 0.29]) q.add(lathe([[belly(y - 0.045) + 0.022, y - 0.045], [belly(y + 0.045) + 0.022, y + 0.045], [belly(y + 0.045) - 0.006, y + 0.045]], 18), iron);
  q.add(bud(0.055), C.darkwood, [0.12, 0.475, 0.08], [0, 0, 0], [1, 0.6, 1]);
  if (lying) {
    put(p, q, [0, belly(0) * size, 0], [0, 0, -90], size);
    for (const k of [-1, 1]) p.add(plate([[-0.1, 0, 0.01], [0.1, 0, 0.01], [0, 0.13, 0.03]], 0.1, 0.008, { steps: 1, rim: 1 }), C.darkwood, [0, 0, k * 0.33 * size], [0, 90, 0], size * 1.2);
    return done(p);
  }
  return done(put(p, q, [0, 0.5 * size, 0], [0, 0, 0], size));
}

export function rope({ r = 0.3 } = {}) {
  const p = new Part("Rope"), thick = Math.max(0.035, r * 0.16), turns = 2.5, n = 15, paint = like(C.sand, "#d0a15c");
  const line = [...Array(n + 1)].map((_, i) => { const t = i / n, a = t * turns * TAU, k = r * (1 - 0.13 * t) - thick; return [Math.sin(a) * k, thick * (0.95 + 2.5 * t), Math.cos(a) * k]; });
  const end = line[n];
  line.push([end[0] * 1.3 + r * 0.25, thick * 2.4, end[2] * 1.3], [r * 1.25, thick, r * 0.45]);
  p.add(tube(line, thick, thick, { sides: 6, smooth: 2 }), paint);
  return done(p);
}

export function boat({ color = "red", sail = true, size = 1 } = {}) {
  const p = new Part("Boat"), q = new Part(), hull = like(C.plank, (C[color] || C.red).c), seg = 24;
  // A round tub drawn out long: a sharp bow toward +z, a blunt stern, both ends lifted.
  const shape = ([x, y, z]) => { const t = z / 0.52, bow = t > 0 ? 1 - 0.5 * t ** 4 : 1 - 0.14 * t ** 4; return [x * bow, y + 0.16 * t ** 2 * Math.max(0, (y + 0.25) / 0.45) + (t > 0 ? 0.06 * t ** 4 : 0), z * 1.85]; };
  const turned = (line, paint) => q.add(bend(lathe(line, seg, 1, 1), shape), paint);
  turned([[0, -0.25], [0.3, -0.24, 0.08], [0.47, -0.07, 0.14], [0.515, 0.07]], hull);
  turned([[0.515, 0.07], [0.522, 0.135]], C.white);
  turned([[0.522, 0.135], [0.52, 0.21]], hull);
  turned([[0.52, 0.2], [0.565, 0.265, 0.04], [0.46, 0.23]], C.wood);
  turned([[0.46, 0.23], [0.42, 0.02, 0.05], [0, -0.04]], C.plank);
  for (const k of [-0.42, 0.22]) q.add(slab(0.86, 0.19, 0.06, 0.025), C.wood, [0, 0.14, k], [-90, 0, 0]);
  if (sail) {
    q.add(lathe([[0, 0], [0.045, 0], [0.032, 1.55], [0, 1.57]], 8), C.post, [0, -0.04, 0.22]);
    q.add(rod([0, 0.44, 0.22], [0, 0.44, -0.68], 0.03), C.post);
    // Both sides of the cloth, full of wind.
    const cloth = (s) => sheet(5, 6, (u, v) => { const t = s > 0 ? u : 1 - u, w = 0.86 * (1 - v) + 0.02; return [s * 0.012 + 0.17 * Math.sin(Math.PI * t) * Math.sin(Math.PI * (0.12 + v * 0.88)), 0.48 + v * 0.98, 0.19 - t * w]; });
    for (const s of [-1, 1]) { q.add(cloth(s), C.linen); }
    q.add(plate([[0, -0.08, 0.005], [0.3, 0, 0.02], [0, 0.08, 0.005]], 0.035, 0.005, { steps: 1, rim: 1 }), C.yellow, [0, 1.53, 0.2], [0, 90, 0]);
    q.add(bud(0.045, 8), C.brass, [0, 1.56, 0.22]);
  }
  return done(put(p, q, [0, 0, 0], [0, 0, 0], size));
}

export function tent({ color = "red" } = {}) {
  const p = new Part("Tent"), cloth = like(C.felt, (C[color] || C.red).c), n = 10, R = 1.08;
  for (let i = 0; i < n; i++) {
    const paint = i % 2 ? C.linen : cloth, turn = [0, (i / n) * 360 - 180 / n, 0];
    p.add(lathe([[R + 0.14, 0.98], [R * 0.6, 1.36, 0.3], [0.04, 1.98]], 3, 1 / n, 1), paint, [0, 0, 0], turn);
    p.add(lathe([[R + 0.02, -0.02], [R - 0.04, 1.02]], 3, 1 / n), paint, [0, 0, 0], turn);
  }
  // A hem of round tongues.
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; p.add(plate([[-0.34, -0.14, 0.14], [0.34, -0.14, 0.14], [0.36, 0.05, 0.008], [-0.36, 0.05, 0.008]], 0.04, 0.008, { steps: 1, rim: 1, back: false }), i % 2 ? C.linen : cloth, [Math.sin(a) * (R + 0.13), 0.97, Math.cos(a) * (R + 0.13)], [-8, a * DEG, 0]); }
  p.add(arch(0.62, 0.84, 0.1, 0.3), C.navy, [0, 0, R - 0.05]);
  for (const s of [-1, 1]) p.add(plate([[0, 0, 0.01], [0.17, 0, 0.03], [0.07, 0.84, 0.02], [-0.06, 0.84, 0.02]], 0.07, 0.01, { steps: 1, rim: 1 }), cloth, [s * 0.32, 0, R + 0.02], [0, 0, 0], [-s, 1, 1]);
  p.add(rod([0, 1.9, 0], [0, 2.45, 0], 0.03), C.post).add(bud(0.055, 8), C.brass, [0, 2.47, 0]);
  p.add(plate([[0, -0.12, 0.008], [0.42, 0, 0.03], [0, 0.12, 0.008]], 0.035, 0.006, { steps: 1, rim: 1 }), C.yellow, [0.02, 2.3, 0]);
  return done(p);
}

export function gate({ wide = 1.6 } = {}) {
  const p = new Part("Gate"), W = wide / 2, n = Math.min(6, Math.max(4, Math.round((wide - 0.24) / 0.24))), each = (wide - 0.24) / n;
  for (const s of [-1, 1]) p.add(lathe([[0, -0.03], [0.095, -0.03], [0.085, 0.98], [0.11, 1.02], [0.07, 1.09, 0.04], [0, 1.11]], 8, 1, 1), C.paleposts, [s * W, 0, 0]);
  for (let i = 0; i < n; i++) { const h = 0.66 + 0.16 * Math.sin(((i + 0.5) / n) * Math.PI), w = Math.min(0.064, each * 0.3); p.add(lathe([[w, 0], [w, h - 0.07, 0.03], [0, h]], 6, 1, 1), C.white, [-W + 0.12 + (i + 0.5) * each, 0.09, 0]); }
  for (const y of [0.27, 0.6]) p.add(brick(wide - 0.14, 0.08, 0.05), C.white, [0, y, -0.06]);
  p.add(brick(0.07, 0.05, 0.05), C.brass, [W - 0.25, 0.6, 0.02]);
  return done(p);
}
