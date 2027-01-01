/* The big shapes of the land behind every game. Each gives a Part standing on y = 0 round the y axis, front to +z (one unit = a robot's forearm).
     mountain({ seed, r, high, snow, woods, far })          hill({ seed, r, high, woods, stripes, far, winter })
     cliff({ seed, wide, high, deep, top: "grass"|"sand" }) island({ seed, r, kind: "palm"|"fir"|"rocks", far })
     waterfall({ wide, high }) → { still, foam: [[x, y, z]] }
   The same call gives the same shape. One paint runs through many tones by a tint on every point, so land melts into land. */
import { C, like } from "./colors.js";
import { Part } from "./shape.js";
import { at, chance, knob, lay, stone, tree, tuft, turned } from "./nature.js";
import { clamp, mix } from "./move.js";
import { BufferAttribute, BufferGeometry, Color, Matrix4, Vector3 } from "./three.js";

const TAU = Math.PI * 2, soft = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); }, off = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// A colour as a factor on a paint.
const tone = (hex, paint) => { const a = new Color(hex), b = new Color(paint.c); return [a.r / b.r, a.g / b.g, a.b / b.b]; };
const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
/** A net of triangles. point(i, j) → [x, y, z], i to the right and j up or away as he sees it. light(p, i, j) → the normal, else worked out from the net. tint(p, i, j) → [r, g, b]. */
function net(nu, nv, point, light, tint) {
  const w = nu + 1, pos = new Float32Array(w * (nv + 1) * 3), nor = new Float32Array(pos.length), col = tint && new Float32Array(pos.length), idx = [], pts = [];
  for (let j = 0, o = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, o += 3) { const p = point(i, j); pts.push(p); pos.set(p, o); if (light) nor.set(light(p, i, j), o); if (col) col.set(tint(p, i, j), o); }
  const same = (a, b) => Math.abs(pts[a][0] - pts[b][0]) + Math.abs(pts[a][1] - pts[b][1]) + Math.abs(pts[a][2] - pts[b][2]) < 1e-5;
  const a = new Vector3(), b = new Vector3(), o = new Vector3();
  const face = (x, y, z) => {
    if (same(x, y) || same(y, z) || same(x, z)) return;
    idx.push(x, y, z);
    if (light) return;
    o.fromArray(pts[x]); a.fromArray(pts[y]).sub(o); b.fromArray(pts[z]).sub(o); a.cross(b);
    for (const k of [x, y, z]) { nor[k * 3] += a.x; nor[k * 3 + 1] += a.y; nor[k * 3 + 2] += a.z; }
  };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * w + i; face(k, k + 1, k + w); face(k + 1, k + w + 1, k + w); }
  if (!light) for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3)); g.setAttribute("normal", new BufferAttribute(nor, 3)); g.setIndex(idx);
  g.solid = null; if (col) g.tint = col; return g;
}
// The light of land that is high(x, z) high: from the function, so neighbours meet without a seam.
const slope = (high, e = 0.04) => ([x, , z]) => { const n = [high(x - e, z) - high(x + e, z), 2 * e, high(x, z - e) - high(x, z + e)], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
// Round land: seg round about, rings from the outside in. rho(a, j): how far out, 1 = the foot; reach(a): how far that is.
const round = (seg, rings, from, rho, reach, high, lift = 0) => (i, j) => { const a = from + (i / seg) * TAU, d = rho(a, j) * reach(a), x = Math.sin(a) * d, z = Math.cos(a) * d; return [x, high(x, z) + lift, z]; };
// The edge of something that lies on the land (snow, grass): a little rim from the land up to it.
function rim(seg, from, rho, reach, high, lift, tint) {
  const low = round(seg, 1, from, rho, reach, high), light = slope(high);
  return net(seg, 1, (i, j) => { const p = low(i, 0); p[1] += j * lift; return p; }, (p, i, j) => { const n = light(p), k = j ? 0 : -0.7; return new Vector3(n[0], n[1] + k, n[2]).normalize().toArray(); }, tint);
}

// ---------- small trees for far away ----------
const kept = new Map(), once = (key, make) => kept.get(key) || kept.set(key, make()).get(key);
const skirt = (seg, k) => once(`skirt ${seg} ${k}`, () => turned(seg, () => [[0, [0.06, 0.5, 0.88][k]], [[0.46, 0.35, 0.23][k], [0, 0.45, 0.84][k]], [0, [0.72, 1.12, 1.45][k]]], null));
// A little fir (60 triangles, far: 32), 1.45 high at size 1; `cap` paints its top, for snow.
function sprig(p, spot, size, turn, far, cap) {
  p.thing({ name: "Tree", how: "sway" }, () => {
    for (let k = 0; k < (far ? 2 : 3); k++) lay(p, skirt(far ? 8 : 10, far ? k * 2 : k), k === (far ? 1 : 2) && cap ? C.snow : k % 2 ? C.leaf3 : C.fir, at(spot, [0, turn, 0], far ? [size, size * (k ? 1.1 : 1.35), size] : size));
  });
}
// A little round tree (90 triangles).
function puffTree(p, spot, size, turn, paint) {
  p.thing({ name: "Tree", how: "sway" }, () => {
    lay(p, once("stem", () => turned(5, () => [[0.1, -0.1], [0.07, 0.5]], null)), C.bark, at(spot, [0, turn, 0], size));
    lay(p, knob(2, { lumps: 9, swell: 0.22 }), paint, at([spot[0], spot[1] + 0.82 * size, spot[2]], [0, turn, 0], [0.5 * size, 0.55 * size, 0.5 * size]));
  });
}

// ---------- mountain ----------
export function mountain({ seed = 0, r = 4, high = 6, snow = true, woods = 0, far = false } = {}) {
  const R = chance(seed + 2000), p = new Part("Mountain", "press");
  const first = R() * TAU, ridges = [first, first + R.in(1.8, 2.4), first - R.in(1.9, 2.5)], w = [R() * TAU, R() * TAU, R() * TAU, R() * TAU];
  const ridge = (a) => 1 - ridges.reduce((k, b, i) => k * (1 - [1, 0.9, 0.7][i] * Math.exp(-((off(a - b) / 0.46) ** 2))), 1);
  const reach = (a) => r * (1 + 0.07 * Math.sin(2 * a + w[0]) + 0.045 * Math.sin(3 * a + w[1]));
  const sh = ridges[1] + 0.2, sx = Math.sin(sh) * r * 0.46, sz = Math.cos(sh) * r * 0.46, E = 0.14, Q = Math.sqrt(1 + E * E) - E;
  const h = (x, z) => {
    const a = Math.atan2(x, z), q = Math.hypot(x, z) / reach(a);
    if (q >= 1) return -0.8 * soft((q - 1) / 0.16);
    const t = clamp(1 - (Math.sqrt(q * q + E * E) - E) / Q), k = ridge(a), bump = Math.exp(-((x - sx) ** 2 + (z - sz) ** 2) / (r * 0.2) ** 2);
    return high * (t ** (mix(2.05, 1.2, k) + 0.2 * Math.sin(9 * a + w[2]) * (1 - k)) + 0.12 * bump * soft(t * 3));
  };
  const seg = far ? 24 : 44, rows = far ? [3, 3, 4] : [6, 6, 7], light = slope(h), from = first;
  // Where the snow ends and where the green begins, all round.
  const snowline = (a) => 0.25 + 0.17 * ridge(a) + 0.04 * Math.sin(7 * a + w[3]) + (far ? 0 : 0.028 * Math.sin(9 * a + w[0]));
  const green = (a) => 0.53 + 0.17 * ridge(a) + 0.045 * Math.sin(5 * a + w[1]) + (far ? 0 : 0.025 * Math.sin(8 * a));
  const low = tone("#97897e", C.stone), mid = tone("#8790ab", C.stone), top = tone("#a7b1ca", C.stone), strata = (y) => 1 + 0.055 * Math.sin((y / high) * 38);
  const rock = ([x, y, z]) => { const f = y / high, k = ridge(Math.atan2(x, z)); return times(f < 0.45 ? blend(low, mid, soft((f - 0.15) / 0.3)) : blend(mid, top, soft((f - 0.45) / 0.3)), (0.86 + 0.22 * k) * strata(y)); };
  const white = ([x, , z]) => blend([0.84, 0.9, 1], [1, 1, 1], ridge(Math.atan2(x, z)));
  const lean = new Matrix4().makeShear(0, 0, R.in(-0.07, 0.07), R.in(-0.04, 0.04), 0, 0); // Its peak stands a little to one side.
  const forest = tone("#4f9a3c", C.grass), moor = tone("#7f9a5c", C.grass), grass = ([, y]) => blend(blend([1, 1, 1], forest, soft(y / (high * 0.11))), moor, soft((y - high * 0.13) / (high * 0.1)));
  const lift = snow ? 0.07 : 0, cap = (a, j) => snowline(a) * (1 - j / rows[0]);
  lay(p, net(seg, rows[0], round(seg, rows[0], from, cap, reach, h, lift), light, snow ? white : rock), snow ? C.snow : C.stone, lean);
  if (snow) lay(p, rim(seg, from, (a) => snowline(a), reach, h, lift, white), C.snow, lean);
  lay(p, net(seg, rows[1], round(seg, rows[1], from, (a, j) => mix(green(a), snowline(a), j / rows[1]), reach, h), light, rock), C.stone, lean);
  const out = far ? [1.16, 1.02] : [1.16, 1.07, 1], steps = rows[2] - out.length + 1;
  lay(p, net(seg, rows[2], round(seg, rows[2], from, (a, j) => (j < out.length ? out[j] : mix(out.at(-1), green(a), (j - out.length + 1) / steps)), reach, h), light, grass), C.grass, lean);
  for (let i = 0; i < woods; i++) {
    const a = first + i * 2.39996 + R.in(-0.2, 0.2), d = R.in(0.76, 0.95) * reach(a), x = Math.sin(a) * d, z = Math.cos(a) * d;
    sprig(p, [x, h(x, z) - 0.07, z], R.in(0.55, 0.95) * (high / 6), R() * 360, far);
  }
  return p;
}

// ---------- hill ----------
export function hill({ seed = 0, r = 4, high = 1.8, woods = 5, stripes = false, far = false, winter = false } = {}) {
  const R = chance(seed + 2100), p = new Part("Hill", "press"), w = [R() * TAU, R() * TAU, R() * TAU];
  const reach = (a) => r * (1 + 0.06 * Math.sin(2 * a + w[0]) + 0.04 * Math.sin(3 * a + w[1]));
  const h = (x, z) => {
    const a = Math.atan2(x, z), q = Math.hypot(x, z) / reach(a);
    if (q >= 1) return -0.8 * soft((q - 1) / 0.17);
    return high * (1 - q * q) ** 1.7 * (1 + 0.22 * q * Math.sin(a + w[2]) + 0.1 * q * q * Math.sin(2 * a + w[0]));
  };
  const seg = far ? 24 : 48, light = slope(h), base = winter ? C.snow : C.grass, pale = winter ? [1, 1, 1] : tone("#a2d455", C.grass), dim = winter ? [0.83, 0.9, 1] : [1, 1, 1];
  const meadow = ([x, y, z]) => { const k = soft(y / high); return times(blend(dim, pale, k), 1 + (winter ? 0 : 0.07 * Math.sin(x * 1.9 + w[1]) * Math.sin(z * 1.6 + w[2]) * soft(y * 3))); };
  if (!stripes) {
    const rings = far ? [1.17, 1.04, 0.94, 0.72, 0.4, 0] : [1.17, 1.08, 1, 0.92, 0.81, 0.67, 0.51, 0.34, 0.17, 0];
    lay(p, net(seg, rings.length - 1, round(seg, rings.length - 1, 0, (a, j) => rings[j], reach, h), light, meadow), base);
  } else { // Rows of a field: ridges of crop with bare furrows between, over the hill's back.
    lay(p, net(seg, 3, round(seg, 3, 0, (a, j) => [1.17, 1.08, 1, 0.94][j], reach, h, -0.02), light, meadow), base);
    const turn = R.in(-0.7, 0.7), count = far ? 6 : 9, long = far ? 8 : 14, gold = seed % 2 ? tone("#e3bd45", C.grass2) : [1, 1, 1];
    const spot = (u, v, up) => { const s = u * Math.sqrt(1 - (v * v) / 2), t = v * Math.sqrt(1 - (u * u) / 2), c = Math.cos(turn), n = Math.sin(turn), dx = s * c + t * n, dz = t * c - s * n, d = reach(Math.atan2(dx, dz)), x = dx * d, z = dz * d; return [x, h(x, z) + up, z]; };
    const strip = (u0, u1, wide, up, paint, tint) => lay(p, net(wide, long, (i, j) => spot(mix(u0, u1, i / wide), Math.cos((j / long) * Math.PI), up * Math.sin((i / wide) * Math.PI) * Math.sin((j / long) * Math.PI) ** 0.3), null, tint && (() => tint)), paint);
    const step = 2 / count;
    for (let k = 0; k < count; k++) {
      const u = -1 + k * step;
      strip(u, u + step * 0.7, 2, 0.11, winter ? C.snow : C.grass2, winter ? null : k % 2 ? gold : [1, 1, 1]);
      strip(u + step * 0.7, u + step, 1, 0, C.earth);
    }
  }
  for (let i = 0; i < woods; i++) {
    const a = w[0] + i * 2.39996 + R.in(-0.25, 0.25), d = (stripes ? R.in(0.82, 0.94) : R.in(0.22, 0.72)) * reach(a), x = Math.sin(a) * d, z = Math.cos(a) * d, size = R.in(0.62, 0.95), spot = [x, h(x, z) - 0.06, z];
    if (far || winter || i % 3 === 1) sprig(p, spot, size * 0.85, R() * 360, far, winter);
    else puffTree(p, spot, size, R() * 360, i % 2 ? C.leaf3 : C.leaf);
  }
  return p;
}

// ---------- cliff ----------
/** A wall of layered rock, its sides straight at x = ±wide / 2: several in a row fit, whatever their seeds. */
export function cliff({ seed = 0, wide = 4, high = 3, deep = 2, top = "grass" } = {}) {
  const R = chance(seed + 2200), p = new Part("Rock", "press"), nu = Math.max(8, Math.round(wide * 4.5)), back = -deep / 2;
  const w = [...Array(16)].map(() => R() * TAU), free = (x) => Math.sin(clamp(x / wide + 0.5) * Math.PI) ** 0.6; // Nothing differs at the sides.
  // Four layers: their heights and how far their faces stand back. Each is cut into blocks with a soft groove between them.
  const levels = [-0.8, high * 0.27, high * 0.52, high * 0.77, high - 0.06], sets = [0, 0.17, 0.3, 0.44].map((s) => deep / 2 - s * Math.min(1, deep / 2));
  const X = (i) => -wide / 2 + (i / nu) * wide;
  const level = (k, x) => levels[k] + (k > 0 && k < 4 ? free(x) * (0.11 * Math.sin(x * 2.3 + w[k]) + 0.05 * Math.sin(x * 5.9 + w[k + 4])) : 0);
  const layers = [0, 1, 2, 3].map(() => {
    const cracks = [0];
    while (cracks.at(-1) < nu) { const c = cracks.at(-1) + 4 + Math.floor(R() * 3); cracks.push(c > nu - 3 ? nu : c); }
    const blocks = cracks.slice(1).map(() => [R.in(-0.05, 0.09), R.in(0.92, 1.08)]);
    return [...Array(nu + 1)].map((_, i) => { const b = Math.max(0, cracks.findIndex((c) => c >= i) - 1), t = (i - cracks[b]) / (cracks[b + 1] - cracks[b]); return { round: Math.abs(Math.sin(Math.PI * t)) ** 0.35, out: blocks[b][0], tone: blocks[b][1] }; });
  });
  const fronts = layers.reduce((all, layer, k) => [...all, layer.map((c, i) => { const own = sets[k] + free(X(i)) * (c.round * (0.14 + c.out) - 0.08 + 0.05 * Math.sin(X(i) * 2.9 + w[k + 8])); return k ? Math.min(own, all[k - 1][i] - 0.05 * free(X(i))) : own; })], []);
  const tones = ["#a9573a", "#c2714a", "#b3603a", "#d0905f"].map((c) => tone(c, C.rock));
  for (let k = 0; k < 4; k++) {
    // One block's face from its foot to its shoulder [how far out, how high between its levels], then the ledge on it.
    const face = [[-0.05, 0], [0.07, 0.07], [0.11, 0.36], [0.08, 0.72], [0.045, 0.93], [-0.05, 1]];
    const spot = (i, j) => {
      const x = X(i), y0 = level(k, x), y1 = level(k + 1, x), z = fronts[k][i];
      if (j === face.length) return [x, y1 + 0.005, k < 3 ? fronts[k + 1][i] - 0.08 : z - 0.2];
      return [x, mix(y0, y1, face[j][1]) - (j > 2 ? 0.08 * (1 - layers[k][i].round) * free(x) : 0), z + face[j][0]];
    };
    const shade = (i, j) => { const c = layers[k][i], deepen = 1 - 0.22 * (1 - c.round) * free(X(i)); return times(tones[k], (j >= face.length - 1 ? 1.16 : 0.86 + 0.2 * face[j][1]) * deepen * (1 + (c.tone - 1) * free(X(i)))); };
    p.add(net(nu, face.length, spot, null, (_, i, j) => shade(i, j)), C.rock);
    // Its back, and its two straight sides.
    p.add(net(1, 1, (i, j) => [X((1 - i) * nu), levels[k + j], back], null, () => times(tones[k], 0.9)), C.rock);
    for (const s of [-1, 1]) {
      const i = s < 0 ? 0 : nu, edge = face.map((_, j) => spot(i, j)).concat([spot(i, face.length)]);
      p.add(net(1, edge.length - 1, (u, j) => { const out = (s < 0) === (u === 1), q = edge[j]; return out ? q : [q[0], q[1], back]; }, () => [s, 0, 0], () => times(tones[k], 0.93)), C.rock);
    }
  }
  // The land on top, its edge hanging a little over the rock.
  const cover = top === "sand" ? C.sand : C.grass, lip = (i) => fronts[3][i] + 0.02;
  const rows = [[0.07, -0.19], [0.13, -0.08], [0.08, 0.03], [-0.14, 0.01]];
  const land = (i, j) => { const x = X(i); if (j < rows.length) return [x, high + rows[j][1] + (j ? 0 : free(x) * 0.05 * Math.sin(x * 11 + w[2])), lip(i) + rows[j][0]]; return [x, high - (j === 6 ? 0.07 : 0), j === 4 ? mix(lip(i), back, 0.5) : j === 5 ? back + 0.14 : back]; };
  p.add(net(nu, 6, land, null, (_, i, j) => (j === 0 ? [0.75, 0.75, 0.75] : [1, 1, 1])), cover);
  for (const s of [-1, 1]) { // Its sides close down to the rock.
    const i = s < 0 ? 0 : nu, edge = [0, 1, 2, 3, 4, 5, 6].map((j) => land(i, j));
    p.add(net(1, 6, (u, j) => { const out = (s < 0) === (u === 1), q = edge[j]; return out ? q : [q[0], high - 0.2, Math.min(q[2], sets[3] - 0.05)]; }, () => [s, 0, 0]), cover);
  }
  // Tufts on the ledges and the rim, and a few stones at the foot.
  const clumps = Math.round(wide * 1.5);
  for (let n = 0; n < clumps; n++) {
    const i = Math.round(((n + R.in(0.2, 0.8)) / clumps) * (nu - 2)) + 1, x = X(i), k = n % 3 === 0 ? 3 : n % 3;
    const spot = k === 3 ? [x, high - 0.02, lip(i) - 0.12] : [x, level(k, x), fronts[k][i] + 0.01];
    p.join(tuft({ seed: n + seed, size: R.in(0.75, 1.15) }), spot);
  }
  const warm = like(C.rock, "#bd7a52");
  for (let n = 0; n < 4; n++) {
    const x = -wide / 2 + 0.5 + ((n + R.in(0.2, 0.8)) / 4) * (wide - 1), big = (n + seed) % 2 === 0, size = R.in(0.45, 0.85) * (big ? 1 : 0.6), z = fronts[0][Math.round((x / wide + 0.5) * nu)] + 0.2 + size * 0.1;
    if (big) p.join(stone({ seed: n + seed, size, moss: n < 2 }), [x, -0.02, z], [0, R() * 360, 0]);
    else p.thing({ name: "Rock" }, () => lay(p, knob(2, { lumps: 7, swell: 0.2, seed: n }), warm, at([x, size * 0.16, z], [0, R() * 360, 0], [size * 0.4, size * 0.3, size * 0.34])));
  }
  return p;
}

// ---------- island ----------
// Its height from the middle outwards: [part of the way to its edge, height].
const SHORE = [[0, 0.55], [0.3, 0.49], [0.5, 0.34], [0.66, 0.18], [0.82, 0.05], [0.94, -0.18], [1.04, -0.5], [1.14, -0.8]];
const along = (q) => {
  let i = 0; while (i < SHORE.length - 2 && q > SHORE[i + 1][0]) i++;
  const p = (k) => SHORE[clamp(k, 0, SHORE.length - 1)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2), h = c[0] - b[0], t = clamp((q - b[0]) / h), m = (u, v) => (v[1] - u[1]) / (v[0] - u[0] || 1), s = i ? m(a, c) : 0, e = m(b, d);
  return (2 * t ** 3 - 3 * t * t + 1) * b[1] + (t ** 3 - 2 * t * t + t) * h * s + (3 * t * t - 2 * t ** 3) * c[1] + (t ** 3 - t * t) * h * e;
};
/** A small island for a sea at y = 0. */
export function island({ seed = 0, r = 2, kind = "palm", far = false } = {}) {
  const R = chance(seed + 2300), p = new Part("Beach", "press"), w = [R() * TAU, R() * TAU, R() * TAU], k = r / 2;
  const reach = (a) => r * (1 + 0.1 * Math.sin(2 * a + w[0]) + 0.06 * Math.sin(3 * a + w[1]));
  const h = (x, z) => along(Math.hypot(x, z) / reach(Math.atan2(x, z))) * Math.sqrt(k);
  const seg = far ? 20 : 36, light = slope(h), dry = (a) => 0.85 + 0.03 * Math.sin(5 * a + w[2]), turf = (a) => 0.55 + 0.07 * Math.sin(3 * a + w[2]) + 0.035 * Math.sin(7 * a);
  const band = (rows, rho, paint, tint, lift = 0) => lay(p, net(seg, rows, round(seg, rows, 0, rho, reach, h, lift), light, tint), paint);
  p.thing({ name: "Beach", how: "press" }, () => {
    const wet = far ? [1.14, 0.98] : [1.14, 1.04, 0.95];
    band(wet.length, (a, j) => (j < wet.length ? wet[j] : dry(a)), C.wet, ([, y]) => blend([0.62, 0.66, 0.72], [1, 1, 1], soft((y + 0.3) / 0.3)));
    band(far ? 1 : 3, (a, j) => mix(dry(a), turf(a), j / (far ? 1 : 3)), C.sand);
    band(far ? 2 : 4, (a, j) => turf(a) * (1 - j / (far ? 2 : 4)), C.grass, null, 0.06);
    lay(p, rim(seg, 0, turf, reach, h, 0.06), C.grass);
  });
  const spot = (a, q) => { const d = q * reach(a), x = Math.sin(a) * d, z = Math.cos(a) * d; return [x, h(x, z), z]; };
  const front = R.in(-0.5, 0.5), put = (part, a, q, size, turn = R() * 360, lower = 0.03) => { const s = spot(a, q); p.join(part, [s[0], s[1] - lower, s[2]], [0, turn, 0], size * k); };
  const boulder = (a, q, size) => {
    if (far) return p.thing({ name: "Rock" }, () => lay(p, knob(2, { lumps: 7, swell: 0.18, seed: seed % 4 }), C.stone, at(spot(a, q), [0, R() * 360, 0], [size * 0.42 * k, size * 0.34 * k, size * 0.36 * k])));
    put(stone({ seed: seed + Math.round(size * 9), moss: false }), a, q, size, R() * 360, 0.08 * size);
  };
  if (kind.startsWith("fir")) {
    for (const [a, q, size] of [[3.4, 0.18, 1.25], [4.9, 0.36, 0.9], [2.0, 0.38, 0.75]]) sprig(p, spot(front + a, q), size * k * R.in(0.9, 1.1) * 1.15, R() * 360, far);
    boulder(front + 0.6, 0.45, 1.1);
  } else if (kind === "rocks") {
    boulder(front + 3.6, 0.12, 2.3); boulder(front + 1.3, 0.4, 1.3); boulder(front + 5.4, 0.45, 1.05); if (!far) boulder(front + 0.3, 0.72, 0.6);
  } else {
    put(tree({ kind: "palm", seed, far: true }), front + 3.7, 0.2, 0.88);
    if (!far) { put(tree({ kind: "palm", seed: seed + 1, far: true }), front + 1.9, 0.3, 0.62); boulder(front + 5.6, 0.5, 0.75); put(tuft({ seed }), front + 0.5, 0.3, 1.2); put(tuft({ seed: seed + 1 }), front + 4.6, 0.36, 0.9); }
  }
  return p;
}

// ---------- waterfall ----------
// Water whose value runs 0…1 from point to point: the more, the more foam, and the foam moves toward more.
const running = (value) => { let n = 0; return { ...C.water, sway: () => value[n++ % value.length] }; };
/** Water over an edge at z = 0, `high` above where it lands (y = 0). foam: where to let spray fly. */
export function waterfall({ wide = 1.2, high = 3 } = {}) {
  const still = new Part("Water"), drop = high - 0.45;
  const way = [[-0.6, high + 0.02], [-0.28, high + 0.055], [-0.02, high + 0.05], [0.17, high - 0.03], [0.29, high - 0.2], [0.36, high - 0.45], ...[0.2, 0.42, 0.66, 0.88, 1].map((t) => [0.36 + 0.34 * Math.sqrt(t), high - 0.45 - drop * t]), [0.73, -0.16]];
  const n = way.length - 1;
  // u: across (0…1), j: along the way, out: in front of the sheet (negative: behind).
  const spot = (u, j, out) => {
    const [z, y] = way[j], f = j / n, a = way[Math.max(0, j - 1)], b = way[Math.min(n, j + 1)], tz = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tz, ty) || 1, move = 0.07 * Math.sin(Math.PI * u) + 0.022 * Math.sin(u * 17 + f * 5) * Math.sin(Math.PI * u) + out;
    return [(u - 0.5) * wide * (0.94 + 0.22 * f), y + (tz / l) * move * clamp(f * 3 + 0.2), z - (ty / l) * move * clamp(f * 3 + 0.2)];
  };
  const sheet = (cols, at2, value) => {
    const values = [], g = net(cols, n, (i, j) => { const [u, out] = at2(i), k = n - j; values.push(value(u, k / n)); return spot(u, k, out); }); // Written from below upward, so that its front is seen.
    still.add(g, running(values));
  };
  // The front, turned back round both its sides; then its back.
  const across = [[0, -0.1], [0, 0], [0.16, 0], [0.34, 0], [0.5, 0], [0.66, 0], [0.84, 0], [1, 0], [1, -0.1]];
  sheet(across.length - 1, (i) => across[i], (u, f) => 0.24 + 0.36 * f + 0.07 * Math.sin(u * 23) * f);
  sheet(2, (i) => [1 - i / 2, -0.1], () => 0.1);
  for (const [u, thick] of [[0.13, 0.085], [0.37, 0.05], [0.63, 0.095], [0.86, 0.06]]) sheet(1, (i) => [u + (i - 0.5) * thick, 0.02], (_, f) => clamp(0.55 + 0.26 * f + 0.22 * u * (1 - f), 0, 0.88));
  const foam = [-0.45, -0.2, 0.06, 0.3, 0.48].map((u) => [u * wide, 0.05, 0.74 - Math.abs(u) * 0.12]);
  const dome = once("dome", () => turned(9, () => [[1, -0.3], [0.86, 0.45], [0.48, 0.88], [0, 1]], null));
  [[-0.38, 0.2, 0.15], [-0.1, 0.25, 0.19], [0.18, 0.22, 0.16], [0.42, 0.18, 0.13]].forEach(([u, rad, up], i) => lay(still, dome, C.foam, at([u * wide, 0, 0.7 - Math.abs(u) * 0.12], [0, i * 70, 0], [rad * wide * 0.85, up, rad * 0.8])));
  return { still, foam };
}
