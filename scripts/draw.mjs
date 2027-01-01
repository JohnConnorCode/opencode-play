/* Draws a 3D scene without a browser: light, shadow, paint and steel, near to what the app shows. For judging shapes and games while building (look.mjs, play.mjs). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
try { os.setPriority(10); } catch (_) {} // Pictures wait for everything else on this Mac.
const T = await import("../next/engine/three.js");
const V = (...a) => new T.Vector3(...a), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;

// The room around it, as it mirrors in paint and steel: warm floor, cool top, two big soft lamps.
let ENV = null, AIR = 1;
const lin = (c) => { const k = new T.Color(c); return [k.r, k.g, k.b]; };
function skyAt(d) {
  const y = d.y, a = y > 0 ? ENV.top : ENV.low, k = Math.min(1, Math.abs(y) * (y > 0 ? 1.4 : 3)), c = [0, 1, 2].map((i) => mix(ENV.edge[i], a[i], k));
  for (const l of ENV.lamps) if (d.x * l.at.x + d.y * l.at.y + d.z * l.at.z > l.cos) return [l.power, l.power * 0.96, l.power * 0.9];
  return c;
}
const RAYS = [...Array(240)].map((_, i) => { const y = 1 - (2 * (i + 0.5)) / 240, r = Math.sqrt(1 - y * y), a = i * 2.39996; return { x: Math.cos(a) * r, y, z: Math.sin(a) * r }; });
let SEEN = new Map();
function soft(n) {
  const key = Math.round(n.x * 6) + "," + Math.round(n.y * 6) + "," + Math.round(n.z * 6);
  let c = SEEN.get(key);
  if (!c) { c = [0, 0, 0]; let w = 0; for (const d of RAYS) { const k = d.x * n.x + d.y * n.y + d.z * n.z; if (k > 0) { const s = skyAt(d); w += k; for (let i = 0; i < 3; i++) c[i] += s[i] * k; } } c = c.map((v) => v / w); SEEN.set(key, c); }
  return c;
}
function setEnv(env) {
  SEEN = new Map();
  ENV = env && { top: lin(env.sky[0]), edge: lin(env.sky[1]), low: lin(env.ground), lamps: (env.lamps || []).map(([at, size, power]) => ({ at: V(...at).normalize(), cos: Math.cos(Math.atan(size / 14)), power })) };
}
function room(d, rough) {
  if (ENV) { const s = rough > 0.75 ? soft(d) : skyAt(d), m = soft(d), k = clamp(rough * 1.35); return [0, 1, 2].map((i) => mix(s[i], m[i], k) * AIR); }
  const up = d.y * 0.5 + 0.5, s = 0.08 + rough * 0.9, base = up > 0.5 ? [mix(0.62, 0.5, up * 2 - 1), mix(0.62, 0.62, up * 2 - 1), mix(0.62, 0.85, up * 2 - 1)] : [mix(0.34, 0.62, up * 2), mix(0.27, 0.62, up * 2), mix(0.2, 0.62, up * 2)];
  const lamp = (x, y, z, w, p) => { const k = d.x * x + d.y * y + d.z * z, e = Math.acos(clamp(k, -1, 1)); return (p * clamp((w + s * 0.5 - e) / s)) / (1 + rough * 3); };
  const l = lamp(-0.6, 0.62, 0.5, 0.34, 3.2) + lamp(0.75, 0.55, -0.35, 0.3, 2.6) + lamp(0, 0.98, 0.2, 0.4, 2.2);
  return [base[0] + l, base[1] + l * 0.97, base[2] + l * 0.92];
}
const tone = (c) => { // Khronos neutral, as in the app.
  const x = Math.min(...c), o = x < 0.08 ? x - 6.25 * x * x : 0.04, d = c.map((v) => v - o), p = Math.max(...d), s = 0.8 - 0.04;
  if (p >= s) { const e = 1 - s, n = 1 - (e * e) / (p + e - s), g = 1 - 1 / (0.15 * (p - n) + 1); for (let i = 0; i < 3; i++) d[i] = mix((d[i] * n) / p, n, g); }
  return d.map((v) => clamp(v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(Math.max(v, 0), 1 / 2.4) - 0.055));
};

/** Draws a scene as the camera sees it. light: { sun: [x, y, z], power: [r, g, b], back: [r, g, b], floor: colour or null }. Returns { data, faces, draws }. */
export function draw(scene, cam, { w: OW = 560, h: OH = 560, ss: SS = 2, at = V(), half = 5, light = {}, flags = false } = {}) { // flags: only what is told to throw or take a shadow does so, as in the browser.
  const W = OW * SS, HH = OH * SS, sun = V(...(light.sun || [0.55, 0.95, 0.7])).normalize(), SUN = light.power || [3.1, 2.85, 2.5], back = light.back || [0.93, 0.9, 0.84], eye = V().setFromMatrixPosition(cam.matrixWorld);
  let faces = 0;
  setEnv(light.env); AIR = light.air ?? 1;
  const list = [];
  scene.updateMatrixWorld(true);
  const vp = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  scene.traverseVisible((m) => { if (m.isMesh && (m.geometry.attributes.normal || m.material?.toneMapped === false) && !m.material?.unseen) list.push(m); });
  const draws = list.length;
  for (let n = list.length - 1; n >= 0; n--) if (list[n].isInstancedMesh) { const m = list[n], out = []; for (let i = 0; i < m.count; i++) { const mw = new T.Matrix4(); m.getMatrixAt(i, mw); if (Math.abs(mw.determinant()) < 1e-7) continue; const tint = new T.Color(1, 1, 1); if (m.instanceColor) m.getColorAt(i, tint); out.push({ geometry: m.geometry, material: m.material, matrixWorld: mw.premultiply(m.matrixWorld), tint, castShadow: m.castShadow, receiveShadow: m.receiveShadow }); } list.splice(n, 1, ...out); }
  // One sheet of points in the world for every mesh.
  const meshes = list.map((m) => {
    const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, k = g.attributes.look, count = p.count, w = new Float32Array(count * 3), q = new Float32Array(count * 3), nm = new T.Matrix3().getNormalMatrix(m.matrixWorld), a = V();
    for (let i = 0; i < count; i++) { a.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(w, i * 3); if (n) a.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(q, i * 3); }
    const flat = m.material?.color ? [m.material.color.r, m.material.color.g, m.material.color.b] : [0.6, 0.6, 0.6], plain = !c && !!m.material?.isMeshBasicMaterial;
    const col = c && m.tint ? Float32Array.from(c.array, (v, i) => v * [m.tint.r, m.tint.g, m.tint.b][i % 3]) : c?.array;
    return { cast: !flags || m.castShadow, get: !flags || m.receiveShadow, add: m.material?.blending === T.AdditiveBlending, dim: m.material?.blending === 5 /* paint.js shade(): times what is there */, unlit: m.material?.toneMapped === false, w, q, c: col, k: k?.array, flat, plain, idx: g.index ? g.index.array : [...Array(count).keys()], glass: (m.parent && m.parent.glass === m) || (!!m.material?.transparent && m.material.opacity < 0.98), clear: m.material?.opacity ?? 1 };
  });
  // The sun's own view, for shadows.
  const D = 1400, right = V(0, 1, 0).cross(sun).normalize(), top = sun.clone().cross(right), depth = new Float32Array(D * D).fill(-1e9);
  const inSun = (x, y, z) => [((x * right.x + y * right.y + z * right.z - at.dot(right)) / half * 0.5 + 0.5) * D, ((x * top.x + y * top.y + z * top.z - at.dot(top)) / half * 0.5 + 0.5) * D, x * sun.x + y * sun.y + z * sun.z];
  const fill = (a, b, c, w, h, put) => {
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (!area) return;
    for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))), y1 = Math.min(h - 1, Math.max(a[1], b[1], c[1])); y <= y1; y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))), x1 = Math.min(w - 1, Math.max(a[0], b[0], c[0])); x <= x1; x++) {
      const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / area, v = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / area, t = 1 - u - v; if (u >= 0 && v >= 0 && t >= 0) put(y * w + x, u, v, t);
    }
  };
  for (const m of meshes) { if (m.glass || m.unlit || m.add || m.dim || !m.cast) continue; const pts = []; for (let i = 0; i < m.w.length; i += 3) pts.push(inSun(m.w[i], m.w[i + 1], m.w[i + 2])); for (let i = 0; i < m.idx.length; i += 3) { const a = pts[m.idx[i]], b = pts[m.idx[i + 1]], c = pts[m.idx[i + 2]]; fill(a, b, c, D, D, (o, u, v, t) => { const d = u * a[2] + v * b[2] + t * c[2]; if (d > depth[o]) depth[o] = d; }); } }
  const lit = (x, y, z) => { const s = inSun(x, y, z); let k = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = Math.round(s[0] + i * 1.7), Y = Math.round(s[1] + j * 1.7); if (X < 0 || Y < 0 || X >= D || Y >= D || depth[Y * D + X] < s[2] + 0.02) k++; } return k / 25; };
  const raw = new Uint8Array(W * HH), zb = new Float32Array(W * HH).fill(1e9), px = new Float32Array(W * HH * 3), look = V(), H = V(), N = V(), R = V();
  const shade = (o, P, n, col, k, glass, get) => {
    N.set(...n).normalize(); look.copy(eye).sub(P).normalize(); if (N.dot(look) < 0) N.negate();
    const kind = Math.floor(k[1] * 0.5 + 0.01), rough = Math.max(0.05, k[0]), metal = k[1] - 2 * kind, glow = kind === 4 || kind === 7 ? 0 : k[2], ao = k[3], nv = Math.max(0.02, N.dot(look)), nl = Math.max(0, N.dot(sun)), s = nl > 0 && !get ? 1 : nl > 0 ? lit(P.x + N.x * 0.012, P.y + N.y * 0.012, P.z + N.z * 0.012) : 0, a = rough * rough;
    H.copy(sun).add(look).normalize(); const nh = Math.max(0, N.dot(H)), d = (a * a) / (Math.PI * ((nh * nh * (a * a - 1) + 1) ** 2)), f = (1 - Math.max(0, H.dot(look))) ** 5, vis = 0.25 / Math.max(0.05, mix(nl, nv, 0.5) * mix(1, a, 0.5) + 0.05);
    R.copy(N).multiplyScalar(2 * N.dot(look)).sub(look); const env = room(R, rough), amb = room(N, 1), fr = (1 - nv) ** 5, coat = metal < 0.5 && rough < 0.5 ? 1 : 0, shine = coat ? room(R, 0.08) : [0, 0, 0], cf = 0.04 + 0.96 * fr;
    const c = [0, 1, 2].map((i) => { const f0 = mix(0.04, col[i], metal), F = f0 + (1 - f0) * f, FE = f0 + (Math.max(1 - rough, f0) - f0) * fr; return col[i] * (1 - metal) * ((SUN[i] * nl * s * mix(1, ao, 0.35)) / Math.PI + amb[i] * ao * 0.78) + SUN[i] * nl * s * Math.min(d, 60) * vis * F + env[i] * FE * mix(ao, 1, 0.2) + shine[i] * cf * coat * ao * 0.8 + col[i] * glow * 1.5; });
    if (glass) { const g = 0.42 + 0.4 * fr; for (let i = 0; i < 3; i++) px[o * 3 + i] = px[o * 3 + i] * (1 - g) + g * (col[i] * 0.5 + room(R, 0.02)[i] * (0.08 + 0.92 * fr)) + (SUN[i] * nl * s * Math.min(d, 40) * vis * 0.04); } else px.set(c, o * 3);
  };
  // The floor: a wide round table top, its shadow, and the soft dark where he stands.
  const from = V(), dir = V(), inv = vp.clone().invert(), blob = meshes.flatMap((m) => { const r = []; for (let i = 0; i < m.w.length; i += 63) if (m.w[i + 1] < 0.6) r.push([m.w[i], m.w[i + 1], m.w[i + 2]]); return r; });
  for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x; from.set((x / W) * 2 - 1, 1 - (y / HH) * 2, -1).applyMatrix4(inv); dir.copy(from).sub(eye).normalize(); let c = back;
    if (dir.y < 0 && light.floor !== null) { const t = -eye.y / dir.y, X = eye.x + dir.x * t, Z = eye.z + dir.z * t, r = Math.hypot(X, Z); if (r < 14) { const s = lit(X, 0.002, Z); let near = 0; if ((x & 3) === 0 && (y & 3) === 0) { for (const b of blob) { const e = (b[0] - X) ** 2 + (b[2] - Z) ** 2 + b[1] * b[1]; if (e < 0.5) near += (0.5 - e) * 0.012; } draw.near = near; } else near = draw.near || 0; const k = (0.62 + 0.52 * s) * (1 - Math.min(0.5, near)), fade = clamp((r - 5) / 8); c = [mix(0.8 * k, back[0], fade), mix(0.72 * k, back[1], fade), mix(0.6 * k, back[2], fade)]; } }
    px.set(c, o * 3);
  }
  const extra = new Float32Array(W * HH * 3);
  for (const pass of [false, true]) for (const m of meshes) {
    if ((m.glass || m.add || m.dim) !== pass) continue;
    const pts = [], a4 = new T.Vector4(); for (let i = 0; i < m.w.length; i += 3) { a4.set(m.w[i], m.w[i + 1], m.w[i + 2], 1).applyMatrix4(vp); pts.push([(a4.x / a4.w * 0.5 + 0.5) * W, (0.5 - a4.y / a4.w * 0.5) * HH, a4.w]); }
    const hit = new Map(), P = V(); if (!pass) faces += m.idx.length / 3;
    for (let i = 0; i < m.idx.length; i += 3) {
      const [ia, ib, ic] = [m.idx[i], m.idx[i + 1], m.idx[i + 2]], a = pts[ia], b = pts[ib], c = pts[ic]; if (a[2] < 0.1 || b[2] < 0.1 || c[2] < 0.1 || (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) >= 0) continue; // Seen from behind.
      fill(a, b, c, W, HH, (o, u, v, t) => { const z = 1 / (u / a[2] + v / b[2] + t / c[2]); if (z < zb[o]) { if (!pass) zb[o] = z; hit.set(o, [ia, ib, ic, (u * z) / a[2], (v * z) / b[2], (t * z) / c[2]]); } });
    }
    for (const [o, [i, j, k, u, v, t]] of hit) { if (m.dim) { for (let e = 0; e < 3; e++) px[o * 3 + e] *= m.c ? m.c[i * 3 + e] * u + m.c[j * 3 + e] * v + m.c[k * 3 + e] * t : m.flat[e]; continue; } if (m.add) { for (let e = 0; e < 3; e++) { const x = m.c[i * 3 + e] * u + m.c[j * 3 + e] * v + m.c[k * 3 + e] * t; extra[o * 3 + e] += x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055; } continue; } raw[o] = m.unlit ? 1 : 0; if (m.unlit) { for (let e = 0; e < 3; e++) px[o * 3 + e] = m.c ? m.c[i * 3 + e] * u + m.c[j * 3 + e] * v + m.c[k * 3 + e] * t : m.flat[e]; continue; } const g = (A, n, e) => A[i * n + e] * u + A[j * n + e] * v + A[k * n + e] * t; P.set(g(m.w, 3, 0), g(m.w, 3, 1), g(m.w, 3, 2)); shade(o, P, [g(m.q, 3, 0), g(m.q, 3, 1), g(m.q, 3, 2)], m.c ? [g(m.c, 3, 0), g(m.c, 3, 1), g(m.c, 3, 2)] : m.flat, m.k ? [g(m.k, 4, 0), g(m.k, 4, 1), g(m.k, 4, 2), g(m.k, 4, 3)] : [0.5, 0, m.plain ? 0.7 : 0, 1], pass, m.get); }
  }
  const im = Buffer.alloc(OW * OH * 3);
  for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) { const c = [0, 0, 0]; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const q = (y * SS + j) * W + x * SS + i, v3 = [0, 1, 2].map((e) => px[q * 3 + e]); const t = raw[q] ? v3.map((v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)) : tone(v3); for (let e = 0; e < 3; e++) c[e] += clamp(t[e] + extra[q * 3 + e]) / (SS * SS); } for (let e = 0; e < 3; e++) im[(y * OW + x) * 3 + e] = Math.round(c[e] * 255); }
  return { data: im, w: OW, h: OH, faces, draws };
}

/** Several pictures of one size as one PNG, side by side. */
export function png(file, pics, cols = 4) {
  const { w, h } = pics[0], n = Math.min(cols, pics.length), rows = Math.ceil(pics.length / n), line = w * n * 3 + 1, raw = Buffer.alloc(line * h * rows, 255);
  for (let y = 0; y < h * rows; y++) { raw[y * line] = 0; for (let c = 0; c < n; c++) pics[Math.floor(y / h) * n + c]?.data.copy(raw, y * line + 1 + c * w * 3, (y % h) * w * 3, ((y % h) + 1) * w * 3); }
  const chunk = (name, d) => { const l = Buffer.alloc(4), e = Buffer.alloc(4), b = Buffer.concat([Buffer.from(name), d]); l.writeUInt32BE(d.length); e.writeUInt32BE(zlib.crc32(b) >>> 0); return Buffer.concat([l, b, e]); }, head = Buffer.alloc(13);
  head.writeUInt32BE(w * n, 0); head.writeUInt32BE(h * rows, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
}
/** This Mac has other work: never more than three of these at a time, whoever starts them. */
export async function turn() {
  for (;;) for (const n of [0, 1, 2]) {
    const lock = path.join(os.tmpdir(), "aury-look-" + n);
    try { fs.mkdirSync(lock); process.on("exit", () => fs.rmSync(lock, { recursive: true, force: true })); for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => process.exit(1)); return; } catch (_) { try { if (Date.now() - fs.statSync(lock).mtimeMs > 180000) fs.rmSync(lock, { recursive: true, force: true }); } catch (_) {} }
    await new Promise((r) => setTimeout(r, 300));
  }
}
