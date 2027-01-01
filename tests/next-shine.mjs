/* What shines back is the true thing: compared with thousands of rays shot one by one. node --test tests/next-shine.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { Color } from "../next/engine/three.js";
import { shine } from "../next/engine/shine.js";
const light = { sky: ["#6fb7e8", "#f7dfb2"], ground: "#c59a63", lamps: [[[-6, 8, 5], 3.4, 8], [[8, 6, 5], 2.6, 6], [[-4, 3, -9], 6, 2.6]] }; // The workshop.
const unhalf = (h) => { const e = (h >> 10) & 31, m = h & 1023; return e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * (m / 1024); }, norm = (v) => { const r = Math.hypot(...v); return v.map((x) => x / r); };
// The light from one direction. And the picture's own points: which way each of them looks, as the graphics card reads it (left and right change places).
const [top, edge, low] = [light.sky[0], light.sky[1], light.ground].map((c) => new Color(c).toArray()), suns = light.lamps.map(([at, size, p]) => [norm(at), Math.cos(Math.asin(size / 14)), [p, p * 0.96, p * 0.9]]);
const from = (d) => { for (const [at, on, c] of [...suns].reverse()) if (d[0] * at[0] + d[1] * at[1] + d[2] * at[2] > on) return c; const k = Math.min(1, Math.abs(d[1]) * (d[1] > 0 ? 1.4 : 3)), to = d[1] > 0 ? top : low; return edge.map((v, i) => v + (to[i] - v) * k); };
const way = (side, n, i, j) => { const u = (2 * i + 1) / n - 1, v = (2 * j + 1) / n - 1, [x, y, z] = [[1, -v, -u], [-1, -v, u], [u, 1, v], [u, -1, -v], [u, -v, 1], [-u, -v, -1]][side]; return norm([-x, y, z]); }, point = (map, side, level, i, j) => { const f = map.image[side].mipmaps[level], at = (j * f.width + i) * 4; return [0, 1, 2].map((k) => unhalf(f.data[at + k])); };
test("every roughness shows what a rough surface would really gather", () => {
  const map = shine(light); let seed = 5; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, worst = [];
  for (let level = 1; level < 6; level++) for (let q = 0; q < 60; q++) {
    const rough = 1 - Math.sqrt(1 - level / 5), a = rough * rough, a2 = a * a, size = 128 >> level, side = Math.floor(rnd() * 6), pi = Math.floor(rnd() * size), pj = Math.floor(rnd() * size), n = way(side, size, pi, pj), up = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], t = norm([up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]]), b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], sum = [0, 0, 0]; let all = 0;
    for (let i = 0; i < 8000; i++) { const x = (i + 0.5) / 8000, f = i * 2.39996323, inv = 1 / (1 - x + a2 * x), c = (1 - x - a2 * x) * inv; if (c <= 0) continue; const s = 2 * a * Math.sqrt(x * (1 - x)) * inv, d = [0, 1, 2].map((k) => n[k] * c + (t[k] * Math.cos(f) + b[k] * Math.sin(f)) * s); from(d).forEach((v, k) => (sum[k] += v * c)); all += c; }
    const true_ = sum.map((v) => v / all), ours = point(map, side, level, pi, pj);
    worst.push(Math.max(...true_.map((v, k) => Math.abs(v - ours[k]) / (v + 0.15))));
  }
  worst.sort((x, y) => y - x); assert.ok(worst[6] < 0.12 && worst[Math.floor(worst.length / 10)] < 0.05, /* A few points lie right on the edge of a lamp, which we make soft on purpose. */ worst.slice(0, 5).map((v) => v.toFixed(3)).join(" ") + " | " + worst[Math.floor(worst.length / 10)].toFixed(3));
});
test("a lamp on the right shines from the right, one behind from behind", () => { for (const at of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]]) { const map = shine({ sky: ["#000000", "#000000"], ground: "#000000", lamps: [[at, 3, 5]] }); for (let side = 0; side < 6; side++) { const w = way(side, 128, 64, 64), to = w[0] * at[0] + w[1] * at[1] + w[2] * at[2], [red] = point(map, side, 0, 64, 64); assert.ok(to > 0.9 ? red > 4.9 : red < 0.01, `${at} ${side} ${red}`); } } });
