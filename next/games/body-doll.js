/* The doll: one soft rounded child without seams, in shirt and shorts and sock feet, its hair like modelled clay. It stands on y = 0, its front to +z, six high; the doll's left is +x.
   Every joint is a ball of the same size as what meets there, so that nothing gapes when it bends (rig.js). Its hair is a lid on a hinge at the back, with the brain under it, and the front of its suit is
   two flaps of cloth that roll to the sides as he pulls the zip down. dollShapes() is pure (made beside the page); Flap and spec() are for the page. */
import { Mesh, Vector3 } from "../engine/three.js";
import { Part, ball, bend, box, lathe, plate, ring, sheet, tube } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";
import { clamp } from "../engine/move.js";

const SKIN = C.skin, SKIN2 = like(C.skin, "#e9a983"), ROSE = like(C.pink, "#f08c86"), LIP = like(C.felt, "#b4505a"), DARK = like(C.felt, "#5a2630"), HAIR = like(C.plaster, "#b9874f"), HAIR2 = like(C.plaster, "#c99a62"),
  SHIRT = like(C.felt, "#f08434"), SHIRT2 = like(C.felt, "#f7a04e"), SHORTS = C.navy, SOCK = C.cream, CUFF = C.teal, WHITE = C.white, IRIS = like(C.teal, "#2f8f9d"), INK = C.ink, LINING = like(like(C.linen, "#ffd9b8"), { g: 0.34 }), BRASS = C.brass;

export const CHEST = [0, 2.05, 0], EYE = [0.3, 4.95, 0.66], CUT = 5.25, THETA = (80 * Math.PI) / 180;
/* How wide (rx) and deep (rz) the body is at each height. */
const ROWS = [[1.78, 0.42, 0.32], [1.95, 0.73, 0.5], [2.35, 0.76, 0.54], [2.7, 0.72, 0.5], [3.1, 0.8, 0.55], [3.5, 0.9, 0.57], [3.76, 0.9, 0.53], [3.93, 0.72, 0.43], [4.08, 0.3, 0.27]];
export function girth(y) {
  let i = 0; while (i < ROWS.length - 2 && y > ROWS[i + 1][0]) i++;
  const a = ROWS[Math.max(0, i - 1)], b = ROWS[i], c = ROWS[i + 1], d = ROWS[Math.min(ROWS.length - 1, i + 2)], t = clamp((y - b[0]) / (c[0] - b[0]));
  return [1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
}
const body = (angle, y, off = 0) => { const [rx, rz] = girth(y); return [(rx + off) * Math.sin(angle), y, (rz + off) * Math.cos(angle)]; };

/* A tube with a ball at each end: an arm or a leg piece, from its joint. */
function piece(p, to, r0, r1, paint, at = [0, 0, 0]) {
  p.add(ball(r0, 14), paint, at).add(ball(r1, 14), paint, [at[0] + to[0], at[1] + to[1], at[2] + to[2]]);
  return p.add(tube([at, [at[0] + to[0] * 0.5, at[1] + to[1] * 0.5, at[2] + to[2] * 0.5], [at[0] + to[0], at[1] + to[1], at[2] + to[2]]], r0, r1, { sides: 14, smooth: 1, caps: false }), paint);
}
function upper(s) {
  const p = new Part("Arm");
  piece(p, [s * 0.24, -0.77, 0], 0.2, 0.18, SKIN);
  piece(p, [s * 0.11, -0.36, 0], 0.27, 0.228, SHIRT);
  return p.add(ring(0.245, 0.2, 0.08, 0.035, 22), SHIRT2, [s * 0.11, -0.36, 0], [0, 0, s * 17]);
}
function fore(s) {
  const p = new Part("Hand");
  piece(p, [s * 0.2, -0.66, 0], 0.182, 0.135, SKIN);
  p.add(bend(ball(1, 28), ([x, y, z]) => [x * 0.17 * (1 + 0.12 * y), y * 0.23, z * 0.115]), SKIN, [s * 0.23, -0.86, 0.01], [0, 0, s * 12]);
  return p.add(tube([[s * 0.15, -0.75, 0.03], [s * 0.07, -0.86, 0.08], [s * 0.07, -0.97, 0.1]], 0.075, 0.062, { sides: 16, smooth: 4 }), SKIN);
}
function thigh(s) {
  const p = new Part("Leg");
  piece(p, [s * 0.02, -0.85, 0], 0.255, 0.222, SKIN);
  piece(p, [s * 0.016, -0.46, 0], 0.355, 0.295, SHORTS);
  return p.add(ring(0.315, 0.26, 0.09, 0.04, 22), like(C.navy, "#34477a"), [s * 0.016, -0.47, 0]);
}
function shin(s) {
  const p = new Part("Leg");
  piece(p, [s * 0.008, -0.4, 0], 0.222, 0.2, SKIN);
  piece(p, [s * 0.008, -0.5, 0], 0.212, 0.178, SOCK, [s * 0.006, -0.34, 0]);
  p.add(ring(0.225, 0.17, 0.085, 0.036, 22), CUFF, [s * 0.007, -0.36, 0]).add(ring(0.2, 0.16, 0.05, 0.022, 22), C.orange, [s * 0.009, -0.47, 0]);
  p.add(tube([[s * 0.012, -0.86, -0.04], [s * 0.02, -0.885, 0.16], [s * 0.03, -0.9, 0.33]], 0.172, 0.15, { sides: 24, smooth: 4 }), SOCK);
  return p.add(ball(0.156, 24), CUFF, [s * 0.031, -0.9, 0.345], [0, 0, 0], [1.02, 0.96, 0.8]);
}
function hips() {
  const p = new Part("Body");
  p.add(bend(ball(1, 36), ([x, y, z]) => [x * 0.72, y * 0.22, z * 0.48]), SHORTS, [0, 1.84, 0]);
  return p;
}
function chest() {
  const p = new Part("Body"), span = Math.PI * 2 - THETA * 2;
  const shell = (y0, y1, paint, off, inward, nv) => sheet(32, nv, (u, v) => body(THETA + (inward ? 1 - u : u) * span, y0 + (y1 - y0) * v, off));
  p.add(shell(1.8, 2.38, 0, 0, false, 6), SHORTS).add(shell(2.38, 4.06, 0, 0, false, 20), SHIRT).add(shell(1.82, 4.04, 0, -0.04, true, 20), LINING);
  for (const [y, r, paint] of [[2.38, 0.045, WHITE], [4.02, 0.06, SHIRT2]]) p.add(tube([...Array(25)].map((_, i) => body(THETA + (i / 24) * span, y, 0.008)), r, r, { sides: 10, smooth: 2 }), paint);
  // The inside of the suit closes below, a soft floor.
  p.add(sheet(28, 4, (u, v) => { const [rx, , rz] = [girth(1.84)[0], 0, girth(1.84)[1]], a = u * Math.PI * 2, k = 1 - v * 0.98; return [Math.sin(a) * rx * 0.96 * k, 1.82 + 0.03 * v, Math.cos(a) * rz * 0.96 * k]; }), LINING);
  for (const s of [-1, 1]) p.add(ball(0.27, 18), SHIRT, [s * 0.88, 3.7, 0]);
  return p.add(tube([[0, 3.95, -0.03], [0, 4.2, -0.01], [0, 4.4, 0]], 0.27, 0.27, { sides: 28, smooth: 3 }), SKIN);
}
/* The head below the hair lid: round cheeks, big eyes, a little nose, ears. */
const skull = (az, el, k = 1) => [Math.sin(az) * Math.cos(el) * 0.86 * k, 4.95 + Math.sin(el) * 0.82 * k, Math.cos(az) * Math.cos(el) * 0.8 * k];
const EL0 = Math.asin((CUT - 4.95) / 0.82);
function head() {
  const p = new Part("Head");
  p.add(sheet(36, 22, (u, v) => skull(u * Math.PI * 2 - Math.PI, -Math.PI / 2 + v * (EL0 + Math.PI / 2))), SKIN);
  p.add(sheet(32, 3, (u, v) => { const [x, , z] = skull(u * Math.PI * 2, EL0), k = 1 - v * 0.98; return [x * k, CUT - 0.004, z * k]; }), LINING);
  // Hair at the back of the neck stays when the lid goes up.
  p.add(sheet(24, 8, (u, v) => skull(Math.PI * (0.56 + u * 0.88), -0.5 + v * (EL0 + 0.52), 1.04)), HAIR);
  for (let i = 0; i < 11; i++) { const az = Math.PI * (0.6 + i * 0.08); p.add(tube([skull(az, EL0, 1.06), skull(az + 0.1, -0.05, 1.075), skull(az + 0.06, -0.45, 1.045)], 0.085, 0.045, { sides: 8, smooth: 3 }), i % 2 ? HAIR2 : HAIR); }
  for (const s of [-1, 1]) {
    p.add(ball(0.172, 22), WHITE, [s * EYE[0], EYE[1], EYE[2]], [0, 0, 0], [1, 1.04, 1]);
    p.add(tube([[s * 0.44, 5.14, 0.7], [s * 0.3, 5.19, 0.735], [s * 0.16, 5.15, 0.76]], 0.026, 0.02, { sides: 8, smooth: 4 }), HAIR);
    p.add(bend(ball(1, 16), ([x, y, z]) => [x * 0.115, y * 0.075, z * 0.035]), ROSE, [s * 0.47, 4.69, 0.625], [0, s * 34, 0]);
  }
  p.add(ball(0.088, 20), SKIN2, [0, 4.74, 0.8], [0, 0, 0], [1.05, 0.9, 0.9]);
  return p.add(tube([[-0.21, 4.56, 0.665], [-0.09, 4.49, 0.715], [0.09, 4.49, 0.715], [0.21, 4.56, 0.665]], 0.02, 0.02, { sides: 8, smooth: 6 }), LIP);
}
/* The ears, of their own, so that they can wiggle. */
function ears() {
  const p = new Part("Ears");
  for (const s of [-1, 1]) p.add(bend(ball(1, 24), ([x, y, z]) => [x * 0.08, y * 0.16, z * 0.12]), SKIN, [s * 0.86, 4.9, 0]).add(ring(0.075, 0.042, 0.04, 0.018, 20), SKIN2, [s * 0.928, 4.9, 0.01], [0, 0, 90], [1.3, 1, 0.9]);
  return p;
}
/* The hair: a lid, hinged at the back, its fringe low enough that no seam shows. */
function cap() {
  const p = new Part("Hair"), low = (az) => EL0 - 0.075 - (Math.abs(az) < 1.4 ? 0.05 * Math.abs(Math.sin(az * 5)) : 0);
  p.add(sheet(44, 10, (u, v) => { const az = u * Math.PI * 2 - Math.PI, a = low(az); return skull(az, a + v * (Math.PI / 2 - a), 1.045); }), HAIR);
  p.add(sheet(32, 3, (u, v) => { const az = Math.PI - u * Math.PI * 2, [x, , z] = skull(az, EL0, 1.02), k = 1 - v * 0.98; return [x * k, CUT + 0.004, z * k]; }), LINING);
  // Clay locks, combed round from the crown to the forehead and over the ears.
  for (let i = 0; i < 17; i++) {
    const az = (i / 17) * Math.PI * 2, front = Math.cos(az) > 0.5;
    p.add(tube([skull(az - 0.9, 1.32, 1.05), skull(az - 0.4, 0.9, 1.085), skull(az - 0.06, front ? 0.5 : 0.45, 1.09), skull(az + 0.1, front ? EL0 - 0.02 : EL0 - 0.04, 1.06)], 0.1, 0.05, { sides: 8, smooth: 4 }), i % 2 ? HAIR2 : HAIR);
  }
  return p.add(tube([skull(-0.3, 1.45, 1.08), skull(0.3, 1.25, 1.2), skull(0.75, 1.3, 1.14)], 0.08, 0.04, { sides: 12, smooth: 6 }), HAIR2);
}
/* The coloured rings of the eyes, which follow his finger. */
function irises() {
  const p = new Part("Eye");
  for (const s of [-1, 1]) p.add(bend(ball(1, 24), ([x, y, z]) => [x * 0.098, y * 0.102, z * 0.03]), IRIS, [s * EYE[0], EYE[1], 0.824]).add(bend(ball(1, 20), ([x, y, z]) => [x * 0.056, y * 0.06, z * 0.022]), INK, [s * EYE[0], EYE[1], 0.848]).add(ball(0.022, 10), like(C.white, { g: 0.6 }), [s * EYE[0] + 0.035, EYE[1] + 0.035, 0.868]);
  return p;
}
function lids() {
  const p = new Part("Eye"), turn = (-38 * Math.PI) / 180, c = Math.cos(turn), n = Math.sin(turn);
  for (const s of [-1, 1]) p.add(sheet(20, 10, (u, v) => { const az = (u - 0.5) * Math.PI * 1.02, el = v * Math.PI * 0.55, x = Math.sin(az) * Math.cos(el) * 0.19, y = Math.sin(el) * 0.19, z = Math.cos(az) * Math.cos(el) * 0.19; return [s * EYE[0] + x, EYE[1] + y * c - z * n, EYE[2] + y * n + z * c]; }), SKIN);
  return p;
}
/* The open mouth and the lower lip: drawn flat until the jaw drops (body.js scales it). */
const jaw = () => new Part("Mouth").add(bend(ball(1, 24), ([x, y, z]) => [x * 0.15, y * 0.11, z * 0.045]), DARK, [0, 4.46, 0.69]).add(bend(ball(1, 14), ([x, y, z]) => [x * 0.08, y * 0.035, z * 0.025]), ROSE, [0, 4.4, 0.73]).add(tube([[-0.15, 4.47, 0.69], [0, 4.345, 0.74], [0.15, 4.47, 0.69]], 0.022, 0.022, { sides: 8, smooth: 6 }), LIP);

/* name: [the part it hangs on, its hinge, what it is made of, how the pulls move it] */
const NODES = {
  hips: [null, [0, 0, 0], hips], chest: ["hips", CHEST, chest], head: ["chest", [0, 4.15, 0], head], cap: ["head", [0, CUT, -0.78], cap, [{ by: "cap", turn: ["x", -50] }]],
  ears: ["head", [0, 4.9, 0], ears],
  irises: ["head", [0, EYE[1], EYE[2]], irises], lids: ["head", [0, EYE[1], EYE[2]], lids, [{ by: "blink", turn: ["x", 108] }]], jaw: ["head", [0, 4.47, 0.69], jaw],
  armL: ["chest", [0.92, 3.72, 0], () => upper(1), [{ by: "flexL", turn: ["z", 62] }, { by: "waveL", turn: ["z", 118] }, { by: "clapL", turn: ["z", -35] }, { by: "clapL", turn: ["x", -50] }]], foreL: ["armL", [1.16, 2.95, 0], () => fore(1), [{ by: "flexL", turn: ["z", 98] }, { by: "waveL", turn: ["z", 28] }, { by: "clapL", turn: ["x", -10] }, { by: "clapL", turn: ["z", -60] }]],
  armR: ["chest", [-0.92, 3.72, 0], () => upper(-1), [{ by: "flexR", turn: ["z", -62] }, { by: "waveR", turn: ["z", -118] }, { by: "clapR", turn: ["z", 35] }, { by: "clapR", turn: ["x", -50] }]], foreR: ["armR", [-1.16, 2.95, 0], () => fore(-1), [{ by: "flexR", turn: ["z", -98] }, { by: "waveR", turn: ["z", -28] }, { by: "clapR", turn: ["x", -10] }, { by: "clapR", turn: ["z", 60] }]],
  legL: ["hips", [0.42, 1.9, 0], () => thigh(1)], shinL: ["legL", [0.44, 1.05, 0], () => shin(1), [{ by: "kickL", turn: ["x", -58] }]],
  legR: ["hips", [-0.42, 1.9, 0], () => thigh(-1)], shinR: ["legR", [-0.44, 1.05, 0], () => shin(-1), [{ by: "kickR", turn: ["x", -58] }]],
};
export const SKINNED = ["armL", "foreL", "armR", "foreR", "legL", "shinL", "legR", "shinR"];
export const from = (name) => NODES[name][1];

export function dollShapes() {
  return Object.fromEntries(Object.entries(NODES).map(([name, [, at, make]]) => [name, make().build(SKINNED.includes(name) ? [0, 0, 0] : at, 0.45)]));
}
/** What rig.js makes a doll of, from the shapes of dollShapes(). */
export function spec(shapes) {
  const nodes = Object.fromEntries(Object.entries(NODES).map(([name, [up, at, , moves]]) => [name, { ...(up && { up }), from: at, part: { build: () => shapes[name] }, ...(moves && { moves }) }]));
  const soft = { stiff: 2.2, calm: 0.55 };
  return { pulls: { cap: { stiff: 1.3, calm: 0.5 }, blink: { stiff: 7, calm: 0.9 }, flexL: soft, flexR: soft, waveL: soft, waveR: soft, clapL: { stiff: 4, calm: 0.6 }, clapR: { stiff: 4, calm: 0.6 }, kickL: { stiff: 3.2, calm: 0.3 }, kickR: { stiff: 3.2, calm: 0.3 } }, nodes };
}

/* One front flap of the suit, from its side to the zip: cloth, lining, waistband and the teeth of the zip. side: -1 as he looks at it on the left, 1 on the right.
   shape(f): the zip pulled down by f (0…1). Above the pull the cloth rolls up toward the side, as cloth does. */
export class Flap {
  constructor(side, paint) {
    const p = new Part("Zip"), uv = [], NU = 16, NV = 28;
    const add = (s0, s1, y0, y1, off, color, inward = false, nu = NU, nv = NV) => {
      // Which way u runs, so that the face looks the right way.
      const flip = (side > 0) !== inward, s = (u) => s0 + (s1 - s0) * (flip ? 1 - u : u);
      p.add(sheet(nu, nv, (u, v) => body(side * THETA * (1 - s(u)), y0 + (y1 - y0) * v, off)), color);
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) uv.push(s(i / nu), y0 + (y1 - y0) * (j / nv), off);
    };
    add(0, 1, 1.8, 2.38, 0, SHORTS, false, NU, 7); add(0, 1, 2.38, 4.04, 0, SHIRT, false, NU, 22);
    add(0, 1, 1.82, 4.03, -0.028, LINING, true);
    add(0, 1, 2.34, 2.43, 0.012, WHITE, false, NU, 2); add(0.955, 1, 1.8, 4.03, 0.02, BRASS, false, 2, NV);
    this.side = side; this.uv = uv; this.f = -1;
    this.mesh = new Mesh(p.build([0, 0, 0], 0), paint); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.position.set(-CHEST[0], -CHEST[1], -CHEST[2]); this.mesh.frustumCulled = false; this.mesh.userData.name = "Body";
    this.shape(0);
  }
  shape(f) {
    if (Math.abs(f - this.f) < 0.002) return;
    this.f = f;
    const { uv, side } = this, a = this.mesh.geometry.attributes.position, pos = a.array, pull = pullY(f), some = clamp(f * 6);
    for (let i = 0, o = 0; i < uv.length; i += 3, o += 3) {
      const s = uv[i], y = uv[i + 1], off = uv[i + 2], k = clamp((y - pull) / 0.62) * some, stays = 1 - 0.9 * k;
      let x, z, yy = y;
      if (s <= stays) [x, , z] = body(side * THETA * (1 - s), y, off);
      else {
        const [rx, rz] = girth(y), ang = side * THETA * (1 - stays), [ex, , ez] = body(ang, y), arc = THETA * (rx + rz) * 0.5;
        let tx = -side * rx * Math.cos(ang), tz = side * rz * Math.sin(ang), nx = Math.sin(ang) / rx, nz = Math.cos(ang) / rz;
        const tl = Math.hypot(tx, tz) || 1, nl = Math.hypot(nx, nz) || 1; tx /= tl; tz /= tl; nx /= nl; nz /= nl;
        // Round and round, each turn a little inside the last.
        const long = (s - stays) * arc, r = 0.085, turn = long / r, rr = r * Math.max(0.35, 1 - turn * 0.045), c = Math.cos(turn), n = Math.sin(turn);
        x = ex + tx * n * rr + nx * (1 - c) * rr + off * (nx * c - tx * n); z = ez + tz * n * rr + nz * (1 - c) * rr + off * (nz * c - tz * n); yy = y + turn * 0.0025;
      }
      pos[o] = x; pos[o + 1] = yy; pos[o + 2] = z;
    }
    a.needsUpdate = true; this.mesh.geometry.computeVertexNormals(); this.mesh.geometry.boundingSphere = null; this.mesh.geometry.boundingBox = null;
  }
}
/** Where the cloth parts when he has drawn the zip down by f, and where the little tab rides (never off the suit). */
export const pullY = (f) => 4 - f * 2.8;
export const tabY = (f) => clamp(pullY(f), 1.84, 3.98);
export const zipFront = (y) => new Vector3(0, y, girth(y)[1] + 0.05);
/** The little brass tab he pulls, and its slider. */
export const zipTab = () => new Part("Zip").add(box(0.11, 0.13, 0.07, 0.03), BRASS).add(ring(0.085, 0.045, 0.035, 0.015, 24), BRASS, [0, -0.14, 0.01], [90, 0, 0]).add(box(0.035, 0.07, 0.03, 0.012), BRASS, [0, -0.07, 0.01]);
