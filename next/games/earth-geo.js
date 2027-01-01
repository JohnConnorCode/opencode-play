/* Where things are on the ball: longitude and latitude, which continent a place belongs to, and the land as a raised, rounded piece of fine triangles (earth-world.js paints it).
   Pure numbers, so that the game, the rules and the tests agree about every coast. */
import { ShapeUtils, Vector2 } from "../engine/three.js";
import { COASTS } from "./earth-map.js";

export const R = 3, HIGH = 0.11, RAD = Math.PI / 180, LAKE = 10; // The Caspian is a sea inside Asia.
export const vec = (lon, lat, r = 1) => { const a = lon * RAD, b = lat * RAD; return [Math.cos(b) * Math.sin(a) * r, Math.sin(b) * r, Math.cos(b) * Math.cos(a) * r]; };
export const lonLat = ([x, y, z]) => [Math.atan2(x, z) / RAD, Math.asin(y / (Math.hypot(x, y, z) || 1)) / RAD];
const wrap = (d) => d - 360 * Math.round(d / 360), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** How far apart two places are, in degrees. */
export const apart = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(vec(...a), vec(...b))))) / RAD;

/* A ring of coast, fine enough to lie on the ball, and flattened as seen from the other side of the world: circles stay circles, so what is a good triangle there is one on the ball. */
export function outline(points, step = 3, middle) {
  const at = [];
  points.forEach(([x, y], i) => {
    const [u, v] = points[(i + 1) % points.length], dx = wrap(u - x), n = Math.max(1, Math.ceil(Math.max(Math.abs(dx) * Math.cos(((y + v) / 2) * RAD), Math.abs(v - y)) / step));
    for (let k = 0; k < n; k++) at.push([x + (dx * k) / n, y + ((v - y) * k) / n]);
  });
  const p = at.map((q) => vec(...q)), c = middle ? vec(...middle) : unit(p.reduce((s, q) => [s[0] + q[0], s[1] + q[1], s[2] + q[2]], [0, 0, 0]));
  const ex = unit(cross(Math.abs(c[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1], c)), ey = cross(c, ex);
  const flat = (q) => { const d = Math.max(0.02, 1 + dot(q, c)); return [dot(q, ex) / d, dot(q, ey) / d]; };
  return { at, p, flat, xy: p.map(flat) };
}
const inside = (xy, [x, y]) => { let in_ = false; for (let i = 0, j = xy.length - 1; i < xy.length; j = i++) { const [a, b] = xy[i], [c, d] = xy[j]; if (b > y !== d > y && x < a + ((c - a) * (y - b)) / (d - b)) in_ = !in_; } return in_; };

const pairs = (list) => Array.from({ length: list.length / 2 }, (_, i) => [list[i * 2], list[i * 2 + 1]]);
export const rings = COASTS.map((list, i) => outline(pairs(list), 3, i === 0 ? [0, -90] : undefined));
const middle = rings.map((r) => lonLat(r.p.reduce((s, q) => [s[0] + q[0], s[1] + q[1], s[2] + q[2]], [0, 0, 0])));

export const LANDS = [
  { id: "africa", name: "Africa", at: [18, 5] }, { id: "europe", name: "Europe", at: [18, 52] }, { id: "asia", name: "Asia", at: [92, 45] }, { id: "northam", name: "North America", at: [-100, 48] },
  { id: "southam", name: "South America", at: [-60, -15] }, { id: "australia", name: "Australia", at: [135, -26] }, { id: "antarctica", name: "Antarctica", at: [20, -82] },
];
/** Which continent a piece of land at this place is, on this ring of coast. */
export function region(lon, lat, ring) {
  lon = ring === 1 && lon < -150 ? lon + 360 : lon;
  if (ring === 0) return "antarctica";
  if (ring === 1) {
    if ((lat < 12 && lon < 52) || (lat < 35.9 && lon < -1) || (lat < 37.5 && lon >= -1 && lon < 12) || (lat < 33.5 && lon >= 12 && lon < 32.5) || (lat < 31.5 && lon >= 32.5 && lon < 32.5 + (31.5 - lat) * 0.58)) return "africa";
    return lat >= 35.9 && ((lat >= 50 && lon < 60) || (lat >= 43 && lon < 48 && !(lat < 45 && lon > 37)) || (lat < 43 && lon < 27)) ? "europe" : "asia";
  }
  if (ring === 2) return lat < 12.6 && lon > -81.5 && (lat < 8.5 || lon > -77) ? "southam" : "northam";
  // An island goes as a whole where its middle is.
  const [x, y] = middle[ring];
  if (x < -20) return y < 0 ? "southam" : "northam";
  if (y < -30 && x < 100) return "africa";
  if ((x > 130 && y < 0) || (y < -10 && x > 110)) return "australia";
  if (x > 40 && x < 52 && y < 0) return "africa";
  return (y > 35 && x < 40) || y > 68 ? "europe" : "asia";
}
/** The continent here, or null for water. */
export function continentOf(lon, lat) {
  const q = vec(lon, lat);
  for (let i = 0; i < rings.length; i++) if (i !== LAKE && inside(rings[i].xy, rings[i].flat(q))) return inside(rings[LAKE].xy, rings[LAKE].flat(q)) ? null : region(wrap(lon), lat, i);
  return null;
}
export const SEAS = [{ id: "pacific", name: "The Pacific", at: [-150, 0] }, { id: "atlantic", name: "The Atlantic", at: [-38, 26] }, { id: "indian", name: "The Indian Ocean", at: [78, -24] }, { id: "arctic", name: "The Arctic Ocean", at: [-150, 80] }];
export function seaOf(lon, lat) {
  lon = wrap(lon);
  if (lat > 66) return "arctic";
  if (lon > 20 && lon < 146 && lat < (lon > 100 ? -8 : 30)) return "indian";
  return (lon > -70 && lon <= 45) || (lon > -98 && lon <= -70 && lat > 9) ? "atlantic" : "pacific";
}

/** How far a point of the ball is from a coast, in degrees. */
export function toCoast(q, ring) {
  let best = 9;
  for (let i = 0, n = ring.p.length; i < n; i++) {
    const a = ring.p[i], b = ring.p[(i + 1) % n], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e = [q[0] - a[0], q[1] - a[1], q[2] - a[2]], t = Math.max(0, Math.min(1, dot(e, d) / (dot(d, d) || 1)));
    best = Math.min(best, Math.hypot(e[0] - d[0] * t, e[1] - d[1] * t, e[2] - d[2] * t));
  }
  return best / RAD;
}

/* Fine triangles all over, not only along the edge: the outline is cut into triangles, points are set evenly inside, and edges are turned until the triangles are as round as they can be. */
const EVEN = Array.from({ length: 3400 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 3400, r = Math.sqrt(1 - y * y), a = i * 2.39996323; return [r * Math.sin(a), y, r * Math.cos(a)]; });
export function mesh(ring) {
  const points = [...ring.p], xy = [...ring.xy], n = ring.p.length, edge = new Set();
  const key = (a, b) => (a < b ? a * 100000 + b : b * 100000 + a);
  for (let i = 0; i < n; i++) edge.add(key(i, (i + 1) % n));
  const area = (a, b, c) => (xy[b][0] - xy[a][0]) * (xy[c][1] - xy[a][1]) - (xy[b][1] - xy[a][1]) * (xy[c][0] - xy[a][0]);
  const tris = ShapeUtils.triangulateShape(xy.map(([x, y]) => new Vector2(x, y)), []).map(([a, b, c]) => (area(a, b, c) < 0 ? [a, c, b] : [a, b, c]));
  for (const q of EVEN) {
    const f = ring.flat(q);
    if (!inside(ring.xy, f) || toCoast(q, ring) < 1.5) continue;
    const i = points.length; points.push(q); xy.push(f);
    let best = -1, least = -Infinity;
    for (let t = 0; t < tris.length; t++) {
      const [a, b, c] = tris[t], all = area(a, b, c); if (all < 1e-12) continue;
      const k = Math.min(area(a, b, i), area(b, c, i), area(c, a, i)) / all;
      if (k > least) { least = k; best = t; if (k >= 0) break; }
    }
    const [a, b, c] = tris[best]; tris[best] = [a, b, i]; tris.push([b, c, i], [c, a, i]);
  }
  // A point inside the circle round a triangle belongs to it better: turn the edge between them.
  const within = (a, b, c, d) => {
    const m = [a, b, c].map((k) => { const x = xy[k][0] - xy[d][0], y = xy[k][1] - xy[d][1]; return [x, y, x * x + y * y]; });
    return dot(m[0], cross(m[1], m[2])) > 1e-14;
  };
  for (let pass = 0, turned = 1; turned && pass < 60; pass++) {
    turned = 0; const seen = new Map(), used = new Set();
    for (let t = 0; t < tris.length; t++) for (let k = 0; k < 3; k++) {
      if (used.has(t)) break;
      const a = tris[t][k], b = tris[t][(k + 1) % 3], c = tris[t][(k + 2) % 3], id = key(a, b), was = seen.get(id);
      if (!was) { seen.set(id, [t, c]); continue; }
      const [u, d] = was;
      if (edge.has(id) || used.has(u) || !(area(a, d, c) > 1e-12 && area(d, b, c) > 1e-12) || !within(a, b, c, d)) continue;
      tris[t] = [a, d, c]; tris[u] = [d, b, c]; used.add(t).add(u); turned++;
    }
  }
  return { points, tris };
}

/* Some rings cut into one raised piece: a soft top, lower at the coast, and a rim that runs down into the sea all round, so that nothing shows a hole or a slit.
   list: [{ points, tris, ring }] of which only the triangles with keep(t) are taken. Gives positions, normals, index and, for every corner, [lon, lat, on the rim 0…1]. */
export function raised(list, keep = () => true, high = HIGH, base = R) {
  const pos = [], nor = [], idx = [], info = [];
  const add = (p, n, i) => { pos.push(...p); nor.push(...n); info.push(i); return info.length - 1; };
  for (const { points, tris, ring, coast } of list) {
    const mine = tris.filter((t) => keep(unit([0, 1, 2].map((k) => points[t[0]][k] + points[t[1]][k] + points[t[2]][k])), ring));
    if (!mine.length) continue;
    const far = new Map(), from = (i) => far.get(i) ?? far.set(i, toCoast(points[i], coast)).get(i);
    const tall = (i) => base + high * (0.62 + 0.38 * Math.sin((Math.min(1, from(i) / 3.5) * Math.PI) / 2));
    const open = new Map();
    for (const [a, b, c] of mine) for (const [u, v] of [[a, b], [b, c], [c, a]]) { if (open.has(v * 100000 + u)) open.delete(v * 100000 + u); else open.set(u * 100000 + v, [u, v]); }
    // Which way is out, at every corner of the edge of this piece.
    const out = new Map();
    for (const [u, v] of open.values()) {
      const d = [points[v][0] - points[u][0], points[v][1] - points[u][1], points[v][2] - points[u][2]];
      for (const i of [u, v]) { const w = unit(cross(d, points[i])), s = out.get(i) || [0, 0, 0]; out.set(i, [s[0] + w[0], s[1] + w[1], s[2] + w[2]]); }
    }
    for (const [i, s] of out) out.set(i, unit(s));
    // In a narrow bay the rim must not cross itself: it leans out no more than a third of the shortest edge there.
    const near = new Map();
    for (const [u, v] of open.values()) { const l = Math.hypot(points[v][0] - points[u][0], points[v][1] - points[u][1], points[v][2] - points[u][2]); for (const i of [u, v]) near.set(i, Math.min(near.get(i) ?? 1, l)); }
    const top = new Map(), corner = (i) => {
      if (top.has(i)) return top.get(i);
      const q = points[i], w = out.get(i), shore = from(i) < 0.05, h = tall(i);
      const n = w && shore ? unit([q[0] + w[0] * 0.75, q[1] + w[1] * 0.75, q[2] + w[2] * 0.75]) : q;
      top.set(i, add([q[0] * h, q[1] * h, q[2] * h], n, [...lonLat(q), shore ? 1 : 0])); return top.get(i);
    };
    for (const t of mine) idx.push(...t.map(corner));
    const side = new Map(), wall = (i) => {
      if (side.has(i)) return side.get(i);
      const q = points[i], w = out.get(i), h = tall(i), shore = from(i) < 0.05, off = Math.min(shore ? 0.28 * RAD : 0.06 * RAD, near.get(i) * 0.3), low = unit([q[0] + w[0] * off, q[1] + w[1] * off, q[2] + w[2] * off]), b = base + 0.0005;
      const a = add([q[0] * h, q[1] * h, q[2] * h], unit([q[0] * 0.6 + w[0], q[1] * 0.6 + w[1], q[2] * 0.6 + w[2]]), [...lonLat(q), 2]);
      const c = add([low[0] * b, low[1] * b, low[2] * b], unit([q[0] * 0.15 + w[0], q[1] * 0.15 + w[1], q[2] * 0.15 + w[2]]), [...lonLat(q), 2]);
      side.set(i, [a, c]); return side.get(i);
    };
    // Of the two ways to cut a piece of the rim, the one that faces out.
    const faces = (...t) => { const [a, b, c] = t.map((i) => pos.slice(i * 3, i * 3 + 3)); return dot(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]), a) > 0; };
    for (const [u, v] of open.values()) { const [a, a2] = wall(u), [b, b2] = wall(v); idx.push(...(faces(a, a2, b2) && faces(a, b2, b) ? [a, a2, b2, a, b2, b] : [a, a2, b, a2, b2, b])); }
  }
  return { pos, nor, idx, info };
}
