/* The letters he learns from: is every one filled exactly where it should be? Once v, w, z, u, h, 5, 6, 7 and 9 were filled in like triangles wherever their rim was wider than their corners are round. */
import test from "node:test";
import assert from "node:assert/strict";
import glyphs from "../next/engine/glyphs.js";
import { letter, word } from "../next/engine/print.js";

const paint = { c: "#141b2c", r: 0.6 }, WIDE = 140;
/** How much of its picture a shape fills, seen from the front. */
function filled(part) {
  const g = part.build([0, 0, 0], 0), p = g.attributes.position, ix = g.index?.array, n = ix ? ix.length : p.count; g.computeBoundingBox();
  const { min, max } = g.boundingBox, w = max.x - min.x, h = max.y - min.y, HIGH = Math.ceil((WIDE * h) / w), hit = new Uint8Array(WIDE * HIGH);
  for (let i = 0; i < n; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => { const j = ix ? ix[i + k] : i + k; return [((p.getX(j) - min.x) / w) * WIDE, ((p.getY(j) - min.y) / h) * HIGH]; }), d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(d) < 1e-9) continue;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y < Math.min(HIGH, Math.max(a[1], b[1], c[1])); y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x < Math.min(WIDE, Math.max(a[0], b[0], c[0])); x++) {
      const X = x + 0.5, Y = y + 0.5, u = ((b[0] - X) * (c[1] - Y) - (b[1] - Y) * (c[0] - X)) / d, v = ((c[0] - X) * (a[1] - Y) - (c[1] - Y) * (a[0] - X)) / d;
      if (u >= 0 && v >= 0 && u + v <= 1) hit[y * WIDE + x] = 1;
    }
  }
  g.dispose();
  return hit.reduce((s, v) => s + v, 0) / hit.length * w * h;
}
test("every letter and number is filled exactly where it should be, flat and thick, small and large", () => {
  const bad = [];
  for (const ch of Object.keys(glyphs).filter((c) => c !== " ")) {
    const right = filled(word(ch, { high: 1, round: 0.0001, paint })), look = (part, high, name) => { const q = filled(part) / high ** 2 / right; if (Math.abs(q - 1) > 0.08) bad.push(`${ch} ${name}: ${q.toFixed(2)}`); };
    for (const [high, round] of [[0.3, 0.006], [0.42, 0.008], [0.5, 0.01], [0.62, 0.008], [0.85, 0.01], [1.35, 0.015], [1.7, 0.02]]) look(word(ch, { high, round, paint }), high, `flat ${high}/${round}`);
    for (const [high, round] of [[0.9, 0.035], [0.62, 0.01], [1.6, 0.05]]) look(letter(ch, { high, round, paint }), high, `thick ${high}/${round}`);
  }
  assert.deepEqual(bad, []);
});
