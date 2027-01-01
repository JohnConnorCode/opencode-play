/* Letters and words as true 3D shapes, in Andika: the a and the g he learns to write. Sharp at any distance, no pictures.
   word("leg", { high: 0.6, paint, thick: 0.05 })  a Part, its middle at 0,0, its face toward +z. high: the size of the type (the letter x is half of it).
   fit("leg", w, h, { high, paint, … })           the same for a board w × h: as big as its room (at most `high`), and its ink in the very middle, whether it has a p that hangs down or a T that stands up
   letter("g", { … })                             one letter, as thick as you like: for blocks he holds. wide("leg", high): how wide it gets. ink("leg"): where its ink begins and ends */
import glyphs from "./glyphs.js";
import { Part, plate } from "./shape.js";

const kept = new Map();
// "M x y L x y Q cx cy x y Z" to outlines: the outer ones against the clock, holes with it.
function outlines(ch) {
  if (kept.has(ch)) return kept.get(ch);
  const [, path] = glyphs[ch] || [0, ""], loops = [], n = path.match(/[MLQZ]|-?[\d.]+/g) || [];
  let loop = null, i = 0, x = 0, y = 0;
  while (i < n.length) {
    const c = n[i++];
    if (c === "M") { loop = [[(x = +n[i++]), (y = +n[i++])]]; loops.push(loop); }
    else if (c === "L") { x = +n[i++]; y = +n[i++]; loop.push([x, y]); }
    else if (c === "Q") { const [a, b, u, v] = [+n[i++], +n[i++], +n[i++], +n[i++]], k = Math.hypot(u - x, v - y) > 60 ? 3 : 2; for (let s = 1; s <= k; s++) { const t = s / k, q = 1 - t; loop.push([q * q * x + 2 * q * t * a + t * t * u, q * q * y + 2 * q * t * b + t * t * v]); } x = u; y = v; }
  }
  const area = (l) => l.reduce((s, p, j) => { const q = l[(j + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, tidy = (l) => l.filter((p, j) => { const q = l[(j + 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1; });
  const all = loops.map(tidy).filter((l) => l.length > 2), way = Math.sign(area(all.reduce((a, b) => (Math.abs(area(a)) > Math.abs(area(b)) ? a : b), [[0, 0], [1, 0], [0, 1]])));
  const inside = (p, l) => { let k = false; for (let j = 0, m = l.length - 1; j < l.length; m = j++) if (l[j][1] > p[1] !== l[m][1] > p[1] && p[0] < ((l[m][0] - l[j][0]) * (p[1] - l[j][1])) / (l[m][1] - l[j][1]) + l[j][0]) k = !k; return k; };
  // True corners get a small round, so that their rims meet.
  const soft = (l) => l.map((p, j) => { const a = l[(j + l.length - 1) % l.length], b = l[(j + 1) % l.length], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], turn = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])); return turn > 0.6 ? [...p, 16] : p; });
  const turned = (l, s) => (Math.sign(area(l)) === s ? l : [...l].reverse()), outer = all.filter((l) => Math.sign(area(l)) === way), holes = all.filter((l) => Math.sign(area(l)) !== way);
  const out = outer.map((o) => ({ outline: soft(turned(o, 1)), holes: holes.filter((h) => inside(h[0], o)).map((h) => soft(turned(h, -1))) }));
  kept.set(ch, out);
  return out;
}
// To its size; a corner is at least as round as the rim is wide, else the rim turns inside out there.
const lay = (s, round) => (l) => l.map(([a, b, r]) => [a * s, (b - 250) * s, r ? Math.max(r * s, round * 1.03) : 0]);
const SPACE = 270, step = (ch) => (glyphs[ch] ? glyphs[ch][0] : SPACE), k = (high) => high / 1000;
export const wide = (text, high) => [...text].reduce((s, c) => s + step(c), 0) * k(high);
export function word(text, { high = 0.5, paint = { c: "#141b2c", r: 0.6 }, thick = 0.03, round = 0.004 } = {}) {
  const p = new Part(), s = k(high);
  let x = -wide(text, high) / 2;
  for (const ch of text) {
    for (const { outline, holes } of outlines(ch)) { const f = lay(s, round); p.add(plate(f(outline), thick, round, { holes: holes.map(f), rim: round > 0.01 ? 2 : 1, back: false }), paint, [x, 0, thick / 2], [0, 0, 0], 1, true); }
    x += step(ch) * s;
  }
  return p;
}
/** Where the ink of a word lies, for a size of 1, seen from where word() puts it: [left, right, low, top]. */
export function ink(text) {
  let x = -wide(text, 1) / 2; const box = [9, -9, 9, -9];
  for (const ch of text) { for (const { outline } of outlines(ch)) for (const [a, b] of outline) { box[0] = Math.min(box[0], x + a * k(1)); box[1] = Math.max(box[1], x + a * k(1)); box[2] = Math.min(box[2], (b - 250) * k(1)); box[3] = Math.max(box[3], (b - 250) * k(1)); } x += step(ch) * k(1); }
  return box;
}
/** A word in the middle of a board w × h. */
export function fit(text, w, h, { high = 9, ...how } = {}) {
  const [l, r, low, top] = ink(text), size = Math.min(high, w / (r - l), h / (top - low));
  return new Part().join(word(text, { ...how, high: size }), [(-(l + r) / 2) * size, (-(low + top) / 2) * size, 0]);
}
/** One letter to hold: thick, with round rims on both sides. */
export function letter(ch, { high = 0.9, paint, thick = 0.24, round = 0.035 } = {}) {
  const p = new Part(), s = k(high), x = (-step(ch) * s) / 2;
  for (const { outline, holes } of outlines(ch)) { const f = lay(s, round); p.add(plate(f(outline), thick, round, { holes: holes.map(f), rim: 2 }), paint, [x, 0, 0]); }
  return p;
}
