/* What shines back from paint and steel: the sky, the ground and a few soft lamps around a place, softened for every roughness, as a small round picture of light.
   A 3D engine usually blurs such a picture on the graphics card. That takes five programs of its own, and a phone that opens the page for the first time prepares them for almost a second.
   Our surroundings are simple: every softened colour depends only on how high one looks and on how far that is from each lamp. So both are worked out once for each roughness, in short tables, and the picture is read from them.
   shine({ sky: [top, edge], ground, lamps: [[[x, y, z], size, power]] }) → a texture for scene.environment.   blank()   the same without a picture, for preparing the paint. */
import { Color, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, Texture } from "./three.js";

const CUBE = 301, SIZE = 128, LEVELS = 6, FAR = 14, SOFT = 0.04, RINGS = 40, ROUND = 6, STEPS = 96, f = new Float32Array(1), bits = new Uint32Array(f.buffer), half = (v) => ((f[0] = v < 6.2e-5 ? 6.2e-5 : v), ((bits[0] >> 13) - 114688) & 32767);
const texture = (image) => Object.assign(new Texture(image, CUBE, undefined, undefined, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, HalfFloatType), { isCubeTexture: true, isCompressedTexture: true, isCompressedCubeTexture: true, isPMREMTexture: true, flipY: false, generateMipmaps: false, needsUpdate: true });
export const blank = () => texture([...Array(6)].map(() => ({ width: SIZE, height: SIZE, mipmaps: [...Array(LEVELS)].map((_, l) => ({ width: SIZE >> l, height: SIZE >> l })) })));

// The rays a surface of this roughness gathers around its mirror ray, ring by ring, the important ones closer together: [cos, sin, weight].
const rings = (rough) => { const a = rough * rough, a2 = a * a, out = []; let all = 0; for (let i = 0; i < (a ? RINGS : 1); i++) { const x = (i + 0.5) / RINGS, q = 1 / (1 - x + a2 * x), c = (1 - x - a2 * x) * q; if (c > 0) { out.push([c, 2 * a * Math.sqrt(x * (1 - x)) * q, c]); all += c; } } for (const r of out) r[2] /= all; return out; }, turn = [...Array(ROUND)].map((_, j) => Math.cos(((j + 0.5) / ROUND) * Math.PI));
// How much of these rings lies within a lamp: its middle is off by this angle, its edge is soft.
const within = (list, c, s, edges) => { let sum = 0; for (const [rc, rs, w] of list) for (const [e, part] of edges) { const a = e - rc * c, b = rs * s; sum += w * part * (a >= b ? 0 : a <= -b ? 1 : Math.acos(a / b) / Math.PI); } return sum; };

export function shine({ sky, ground, lamps = [] }) {
  const [top, edge, low] = [sky[0], sky[1], ground].map((c) => new Color(c).toArray()), suns = lamps.map(([at, size, power]) => { const r = Math.hypot(...at), [x, y, z] = at.map((v) => v / r), e = Math.asin(Math.min(1, size / FAR)); return { x, y, z, edges: [[Math.cos(e + SOFT), 0.25], [Math.cos(e), 0.5], [Math.cos(Math.max(0, e - SOFT)), 0.25]], power }; });
  const faces = [...Array(6)].map(() => ({ width: SIZE, height: SIZE, mipmaps: [] })), T = STEPS + 2, up = new Float32Array(T), down = new Float32Array(T), near = suns.map(() => new Float32Array(T));
  for (let l = 0; l < LEVELS; l++) {
    const n = SIZE >> l, list = rings(1 - Math.sqrt(1 - l / (LEVELS - 1)));
    // By height: how much of the upper and of the lower colour is in it. By distance from a lamp: how much of it one sees. (Distance as the sine of half the angle: fine near the lamp, coarse far away.)
    for (let i = 0; i < T; i++) {
      const y = Math.min(1, -1 + (2 * i) / STEPS), flat = Math.sqrt(1 - y * y), k = Math.min(1, i / STEPS), c = 1 - 2 * k * k, s = Math.sqrt(1 - c * c);
      let hi = 0, lo = 0; for (const [rc, rs, w] of list) for (const m of turn) { const h = rc * y + rs * m * flat; if (h > 0) hi += w * Math.min(1, h * 1.4); else lo += w * Math.min(1, -h * 3); }
      up[i] = hi / ROUND; down[i] = lo / ROUND; suns.forEach((o, j) => (near[j][i] = within(list, c, s, o.edges)));
    }
    for (let side = 0; side < 6; side++) {
      const data = new Uint16Array(n * n * 4);
      for (let j = 0, at = 0; j < n; j++) for (let i = 0; i < n; i++, at += 4) {
        const u = (2 * i + 1) / n - 1, v = (2 * j + 1) / n - 1, r = 1 / Math.sqrt(1 + u * u + v * v); // The six sides of the cube, as a graphics card lays them out; its left is our right.
        const x = (side === 0 ? -1 : side === 1 ? 1 : side === 5 ? u : -u) * r, y = (side === 2 ? 1 : side === 3 ? -1 : -v) * r, z = (side === 0 ? -u : side === 1 ? u : side === 2 ? v : side === 3 ? -v : side === 4 ? 1 : -1) * r;
        const h = (y + 1) * 0.5 * STEPS, a = h | 0, b = h - a, hi = up[a] + (up[a + 1] - up[a]) * b, lo = down[a] + (down[a + 1] - down[a]) * b, mid = 1 - hi - lo;
        let R = edge[0] * mid + top[0] * hi + low[0] * lo, G = edge[1] * mid + top[1] * hi + low[1] * lo, B = edge[2] * mid + top[2] * hi + low[2] * lo;
        for (let k = 0; k < suns.length; k++) { const o = suns[k], q = Math.sqrt(Math.max(0, 0.5 - 0.5 * (x * o.x + y * o.y + z * o.z))) * STEPS, c = q | 0, t = near[k], p = t[c] + (t[c + 1] - t[c]) * (q - c); if (p > 0.0005) { R += (o.power - R) * p; G += (o.power * 0.96 - G) * p; B += (o.power * 0.9 - B) * p; } }
        data[at] = half(R); data[at + 1] = half(G); data[at + 2] = half(B); data[at + 3] = 15360;
      }
      faces[side].mipmaps.push({ width: n, height: n, data });
    }
  }
  return texture(faces);
}
