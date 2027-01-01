/* A school globe with no foot: blue enamel sea, raised lands, three clouds that run ahead of the ground, and a small satellite. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, bolt, box, can, lathe, lump, ring, tube } from "../engine/shape.js";
import { Spring } from "../engine/move.js";
import { BufferAttribute, BufferGeometry, Euler, Quaternion, ShapeUtils, Vector2, Vector3 } from "../engine/three.js";

const SEA = 0.85, LAND = 0.881, RAD = Math.PI / 180, O = [0, 0, 0], PI = Math.PI;
// Degrees east and north, to a point of the ball: nought east faces front.
const at = (e, n, r) => [Math.cos(n * RAD) * Math.sin(e * RAD) * r, Math.sin(n * RAD) * r, Math.cos(n * RAD) * Math.cos(e * RAD) * r];
const geo = (pos, nor, idx) => { const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx); g.solid = null; return g; };

// The lands, east and north of each corner, going round.
const NORTH = "-168 66 -156 71 -125 70 -96 68 -85 70 -81 64 -94 60 -91 57 -82 53 -79 62 -68 60 -56 52 -66 45 -71 42 -76 35 -81 31 -80 25 -84 30 -91 29 -97 26 -97 20 -92 18 -87 21 -88 16 -83 11 -78 10 -79 7 -86 11 -95 16 -105 20 -111 26 -115 30 -122 37 -124 48 -133 56 -150 61 -163 55";
const SOUTH = "-78 8 -72 12 -60 9 -50 0 -35 -6 -39 -14 -48 -26 -58 -36 -64 -42 -68 -54 -74 -52 -73 -38 -70 -18 -81 -5 -79 2";
const AFRICA = "-17 15 -16 23 -9 32 -5 36 10 37 20 31 32 31 37 21 43 12 51 12 42 -1 40 -12 35 -20 32 -29 19 -35 12 -18 13 -8 9 -1 9 4 -5 5 -8 4 -14 9";
const ASIA = "-9 37 -9 43 -2 44 -5 48 4 52 8 57 5 61 13 68 25 71 40 66 60 69 72 73 100 77 125 73 140 72 170 70 190 66 178 62 163 60 156 51 155 58 142 59 135 54 141 52 131 43 129 35 126 35 125 39 120 40 122 31 118 24 108 21 109 12 105 9 100 13 104 1 98 8 97 17 90 22 85 19 80 14 77 8 73 17 67 24 57 25 49 30 51 25 55 24 60 22 52 16 44 13 35 28 34 31 36 36 27 37 27 40 23 37 19 42 13 46 18 40 16 38 10 44 3 43 -1 37";
const ISLES = ["113 -22 122 -17 130 -12 136 -12 136 -16 141 -17 142 -11 146 -19 153 -27 150 -37 141 -38 135 -34 129 -32 115 -34", "-45 60 -53 66 -54 70 -68 77 -60 82 -30 83 -19 75 -23 70 -40 65", "-5 50 1 51 -2 56 -5 58 -6 54", "44 -25 50 -15 49 -12 44 -17", "131 31 140 36 142 41 141 45 138 38 130 34", "95 5 103 1 106 -6 100 -2", "109 1 117 6 119 1 115 -4", "131 -1 141 -3 150 -10 141 -9"];
const ring2 = (text) => { const n = text.split(" ").map(Number), out = []; for (let i = 0; i < n.length; i += 2) out.push(new Vector2(n[i], n[i + 1])); if (ShapeUtils.area(out) < 0) out.reverse(); return out; };
// Filled with points of its own and evened out, so the top is many small fair triangles that follow the curve.
const GAP = 14, turn = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const within = (d, a, b, c) => { const ax = (a.x - d.x) * 0.75, ay = a.y - d.y, bx = (b.x - d.x) * 0.75, by = b.y - d.y, cx = (c.x - d.x) * 0.75, cy = c.y - d.y; return (ax * ax + ay * ay) * (bx * cy - cx * by) - (bx * bx + by * by) * (ax * cy - cx * ay) + (cx * cx + cy * cy) * (ax * by - bx * ay) > 1e-3; };
function fill(line) {
  const pts = [...line], edge = [];
  let tris = ShapeUtils.triangulateShape(line, []).map((t) => (turn(...t.map((i) => line[i])) < 0 ? [t[0], t[2], t[1]] : t));
  // Points along the shore.
  line.forEach((a, i) => {
    const j = (i + 1) % line.length, b = line[j], n = Math.ceil(a.distanceTo(b) / GAP);
    let from = i; edge.push(a);
    for (let s = 1; s < n; s++) {
      const m = pts.push(a.clone().lerp(b, s / n)) - 1, at = tris.findIndex((t) => t.includes(from) && t.includes(j)), t = tris[at];
      edge.push(pts[m]);
      if (t) tris.splice(at, 1, t.map((v) => (v === from ? m : v)), t.map((v) => (v === j ? m : v)));
      from = m;
    }
  });
  // Points inland.
  const xs = line.map((v) => v.x), ys = line.map((v) => v.y);
  for (let y = Math.min(...ys) + 7, row = 0; y < Math.max(...ys); y += GAP * 0.87, row++) for (let x = Math.min(...xs) + (row % 2) * 8 + 4; x < Math.max(...xs); x += GAP * 1.15) {
    const d = new Vector2(x, y);
    if (edge.some((e) => e.distanceTo(d) < 7)) continue;
    const i = tris.findIndex((t) => t.every((v, k) => turn(pts[v], pts[t[(k + 1) % 3]], d) > 0.5));
    if (i < 0) continue;
    const [a, b, c] = tris[i], m = pts.push(d) - 1;
    tris.splice(i, 1, [a, b, m], [b, c, m], [c, a, m]);
  }
  for (let pass = 0, flipped = true; flipped && pass < 12; pass++) {
    flipped = false; const seen = new Map(), used = new Set();
    for (let i = 0; i < tris.length; i++) for (let k = 0; k < 3; k++) {
      const a = tris[i][k], b = tris[i][(k + 1) % 3], c = tris[i][(k + 2) % 3], other = seen.get(b * 4096 + a);
      if (!other) { seen.set(a * 4096 + b, [i, c]); continue; }
      const [j, d] = other;
      if (used.has(i) || used.has(j) || !within(pts[d], pts[a], pts[b], pts[c]) || turn(pts[c], pts[a], pts[d]) <= 0.01 || turn(pts[d], pts[b], pts[c]) <= 0.01) continue;
      tris[i] = [c, a, d]; tris[j] = [d, b, c]; used.add(i).add(j); flipped = true;
    }
  }
  // Whatever inner edge is still long is halved: a long one would let the sea show through.
  const P = (v) => new Vector3(...at(pts[v].x, pts[v].y, 1));
  for (let pass = 0; pass < 40; pass++) {
    let worst = null, most = 0.31;
    tris.forEach((t) => t.forEach((a, k) => { const b = t[(k + 1) % 3], d = P(a).angleTo(P(b)); if (d > most && tris.some((u) => u !== t && u.includes(a) && u.includes(b))) { most = d; worst = [a, b]; } }));
    if (!worst) break;
    const [a, b] = worst, m = pts.push(pts[a].clone().lerp(pts[b], 0.5)) - 1;
    tris = tris.flatMap((t) => (t.includes(a) && t.includes(b) ? [t.map((v) => (v === a ? m : v)), t.map((v) => (v === b ? m : v))] : [t]));
  }
  return { edge, tris, pts };
}
// One land: its top follows the curve of the ball, its shore is a little wall down into the sea.
function land(p, text, top, shore, r = LAND) {
  const { edge, tris, pts } = fill(ring2(text)), pos = [], nor = [], idx = [];
  for (const v of pts) { const u = at(v.x, v.y, 1); pos.push(u[0] * r, u[1] * r, u[2] * r); nor.push(...u); }
  for (const t of tris) if (turn(pts[t[0]], pts[t[1]], pts[t[2]]) > 0.01) idx.push(...t);
  p.add(geo(pos, nor, idx), top, O, O, 1, true);
  if (!shore) return;
  const sp = [], sn = [], si = [], A = new Vector3(), B = new Vector3(), N = new Vector3();
  edge.forEach((a, n) => {
    const b = edge[(n + 1) % edge.length], i = sp.length / 3; A.fromArray(at(a.x, a.y, 1)); B.fromArray(at(b.x, b.y, 1)); N.subVectors(B, A).cross(A).normalize();
    for (const [v, k] of [[A, r], [A, SEA - 0.008], [B, SEA - 0.008], [B, r]]) { sp.push(v.x * k, v.y * k, v.z * k); sn.push(N.x, N.y, N.z); }
    si.push(i, i + 1, i + 2, i, i + 2, i + 3);
  });
  p.add(geo(sp, sn, si), shore, O, O, 1, true);
}
// An ice cap with a ragged edge. side: 1 the north, -1 the south.
const cap = (side, wide, r) => bend(lathe([[0, r * side], ...[0.3, 0.55, 0.8, 1].map((t) => [Math.sin(wide * t * RAD) * r, Math.cos(wide * t * RAD) * r * side]), [Math.sin(wide * RAD) * (SEA - 0.01), Math.cos(wide * RAD) * (SEA - 0.01) * side]].sort((a, b) => a[1] - b[1]), 32), ([x, y, z]) => {
  const flat = Math.hypot(x, z), d = Math.hypot(flat, y) || 1, a = Math.atan2(x, z), n = Math.acos(Math.max(-1, Math.min(1, (y * side) / d))) * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 7));
  return flat < 1e-6 ? [x, y, z] : [(x / flat) * Math.sin(n) * d, side * Math.cos(n) * d, (z / flat) * Math.sin(n) * d];
});

function globe() {
  const p = new Part(), green = C.grass, deep = C.moss, dry = C.sand;
  p.add(ball(SEA, 40), C.blue, O, O, 1, true);
  land(p, NORTH, green, dry); land(p, SOUTH, green, dry); land(p, AFRICA, dry, C.wet); land(p, ASIA, green, dry);
  ISLES.forEach((t, i) => land(p, t, i === 1 ? C.snow : i ? green : dry, i === 1 ? C.white : C.wet));
  // Forests and deserts on top of them.
  land(p, "-13 9 14 13 34 8 39 -8 32 -23 22 -30 14 -14 10 3 -6 7", deep, null, LAND + 0.004);
  land(p, "-76 3 -62 6 -50 -2 -44 -12 -56 -22 -68 -12 -77 -4", deep, null, LAND + 0.004);
  land(p, "56 40 75 45 95 47 112 44 100 37 80 36 62 34", dry, null, LAND + 0.004);
  land(p, "-112 44 -103 45 -100 34 -108 30 -115 35", dry, null, LAND + 0.004);
  p.add(cap(1, 14, 0.884), C.snow, O, O, 1, true).add(cap(-1, 27, 0.884), C.snow, O, O, 1, true);
  return p;
}
// Three fluffy clouds, each a heap of round puffs lying on the air.
function clouds() {
  const p = new Part();
  for (const [e, n, s] of [[-62, 24, 1.1], [52, -20, 0.95], [168, 34, 1]]) {
    for (const [de, dn, r, up] of [[0, 0, 0.11, 0.915], [12, -2, 0.08, 0.903], [-12, -2, 0.085, 0.903], [3, 6, 0.075, 0.928]]) {
      const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...at(e + de * s, n + dn * s, 1))), v = new Euler().setFromQuaternion(q);
      p.add(lump(r * s, { seg: 14, swell: 0.16, lumps: 9, seed: de + e, flat: 0.55 }), C.white, at(e + de * s, n + dn * s, up), [v.x / RAD, v.y / RAD, v.z / RAD], 1, true);
    }
  }
  return p;
}
// The brass half ring that holds it at both poles, with its marks and a hinge below.
function frame() {
  const p = new Part();
  p.add(ring(1.038, 0.984, 0.055, 0.016, 40, 0.5), C.brass, O, [90, 0, 0]);
  for (let i = 1; i < 12; i++) { const a = i * 15 * RAD; p.add(bolt(0.016, 0.02), C.iron, [Math.sin(a) * 1.01, -Math.cos(a) * 1.01, 0.03], O, 1, true); }
  for (const s of [-1, 1]) {
    p.add(can(0.035, 0.2, 0.008, 14), C.steel, [0, s * 0.93, 0]).add(can(0.085, 0.035, 0.012, 20), C.brass, [0, s * 0.9, 0]);
    p.add(ball(0.058, 14), C.brass, [0, s * 1.045, 0]).add(ball(0.03, 10), C.red, [0, s * 1.1, 0]);
  }
  p.add(can(0.05, 0.14, 0.014, 16), C.iron, [-0.04, -1.02, 0], [0, 0, 90]).add(can(0.06, 0.04, 0.012, 16), C.brass, [-0.115, -1.02, 0], [0, 0, 90]);
  return p;
}
function satellite() {
  const p = new Part(), R = 1.085;
  p.add(box(0.1, 0.085, 0.085, 0.025), C.gold, [0, 0, R]).add(can(0.012, 0.3, 0, 8), C.steel, [0, 0, R], [0, 0, 90]);
  for (const s of [-1, 1]) p.add(box(0.11, 0.095, 0.036, 0.012), C.navy, [s * 0.125, 0, R], [20, 0, 0]).add(box(0.012, 0.1, 0.042, 0.004), C.steel, [s * 0.125, 0, R], [20, 0, 0]);
  p.add(lathe([[0, 0], [0.04, 0.012, 0.008], [0.052, 0.034, 0.006], [0.038, 0.032], [0, 0.016]], 16), C.cream, [0, 0.05, R]).add(ball(0.018, 8), C.stop, [0, 0.095, R]);
  return p;
}

export default {
  id: "moon-earth", name: "Earth",
  spec: () => ({
    nodes: {
      globe: { part: globe(), axis: "y" },
      clouds: { part: clouds(), axis: "y" },
      frame: { part: frame() },
      sat: { part: satellite(), axis: "y" },
    },
  }),
  live(rig, k) {
    const { globe: world, clouds: sky, frame: hoop, sat } = rig.nodes, e = new Euler(), tilt = new Euler(0, 0, -23 * RAD);
    const rock = new Spring(0, 1.3, 0.16), pop = new Spring(0, 3, 0.3);
    let time = 0, push = 0, spin = 0.4, drift = 0.65, go = -1;
    world.pose.setFromEuler(tilt); sky.pose.setFromEuler(tilt); hoop.pose.setFromEuler(tilt); sat.pose.setFromEuler(e.set(0.42, 0, 0.3));
    rig.spin("globe", 0.6); rig.spin("clouds", 0.6); rig.shape();
    return {
      touch(node) {
        push = Math.min(16, push + (go < 0 ? 11 : 5)); rock.kick(node === "frame" ? 3.5 : 1.8); pop.kick(-1.4);
        k.play("spin", { gain: 0.6 });
        if (node === "sat") { k.play("beep", { gain: 0.4 }); k.spark([0.3, 0.55, 0.9], 6, { color: "#8ff4ff", size: 0.07 }); }
        if (go < 0 || go > 1) go = 0;
      },
      step(dt, near) {
        time += dt;
        if (go >= 0) {
          const was = go; go += dt;
          if (was < 0.3 && go >= 0.3) { k.play("sparkle", { gain: 0.5 }); pop.kick(1.6); for (const s of [-1, 1]) k.spark([s * 0.4, s * 0.93, 0.2], 9, { color: "#ffd75a", size: 0.09 }); }
          if (was < 1.2 && go >= 1.2) k.spark([-0.75, 0.3, 0.6], 6, { color: "#8ff4ff", size: 0.07 });
          if (go > 2.6) go = -1;
        }
        // The ground takes the push at once, the clouds come after.
        push *= Math.exp(-dt * 1.35);
        const still = 0.15 + 0.5 * near;
        spin += (still + push - spin) * (1 - Math.exp(-dt * 7));
        drift += (still * 1.6 + push * 0.85 - drift) * (1 - Math.exp(-dt * 1.7));
        rig.spin("globe", dt * spin); rig.spin("clouds", dt * drift); rig.spin("sat", dt * (0.4 + 1.35 * near + push * 0.35));
        const w = rock.step(dt), s = pop.step(dt);
        world.scale.setScalar(1 + s * 0.4); sky.scale.setScalar(1 + s * 0.55 + 0.008 * near * Math.sin(time * 2.1));
        hoop.pose.setFromEuler(e.set(w * 0.2 + Math.sin(time * 0.9) * 0.035 * near, w * 0.25 + Math.sin(time * 0.7) * 0.11 * near, -23 * RAD));
        rig.awake = true; rig.step(dt);
      },
    };
  },
};
