/* How the things are found. The reading is the same everywhere; the finding is each place's own.
   beach: on a heap of sand, which bursts.   ice: in a clear block of ice, which cracks twice and falls to pieces.
   jungle: on a big leaf that hangs from a vine and sways; it tips, and the thing slides down.   moon: in a bubble that floats up and down, and pops.
     const way = finder("ice", d);   const h = way.hold({ w, h, d }, i)   the size of the thing, as big as it will stand
     h.group (goes on the spot)   h.seat and h.y: where the thing sits   h.mid, h.half [w, h], h.top: what is seen of it, for the picture and the finger
     h.tick(dt, time) each picture   h.rest(g, time, hop, lean) while the thing sits there
     await h.open(g)   h.arc, h.slow: how it comes onto the truck   await h.close(): as it was, the thing is coming back   h.dispose()      way.close() */
import { C, like } from "../engine/colors.js";
import { Color, Euler, Group, Matrix4, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { Part, ball, bend, box, can, lathe, lump, ring } from "../engine/shape.js";
import { clamp, ease, mix } from "../engine/move.js";
import { glass } from "../engine/paint.js";
import { Rest } from "../engine/weld.js";
import { Many } from "../engine/many.js";

const SAND = like(like(C.skin, "#e9b45e"), { r: 0.95 }), DRY = like(like(C.skin, "#f6d28c"), { r: 0.95 }), DAMP = like(like(C.yellow, "#cf9a55"), { r: 0.75 }), SHELL = like(C.cream, { r: 0.4 }), PINK = like(like(C.pink, "#ff8f7a"), { r: 0.4 });
const EDGE = like(like(C.foam, "#e8f8ff"), { r: 0.12, g: 0.12 }), CHUNK = like(like(C.sky, "#a8e2f8"), { r: 0.12, g: 0.1 }), SNOW = like(C.tint, { r: 0.7, g: 0.1 }), WET = like(like(C.blue, "#1578d4"), { r: 0.1, g: 0.12 }), CRACK = like(C.tint, { r: 0.3, g: 0.8 });
const wide_ = (size) => Math.max(1.15, size.w / 2 + 0.2), LEAF = like(like(C.green, "#4ccc4f"), { r: 0.5, g: 0.1 }), RIB = like(like(C.skin, "#b4e45c"), { r: 0.55, g: 0.1 }), VINE = like(like(C.deepteal, "#2c7d3c"), { r: 0.7 }), GLINT = like(C.tint, { r: 0.2, g: 0.9 });
const M = new Matrix4(), Q = new Quaternion(), E = new Euler(), S3 = new Vector3(), V = new Vector3();

export function finder(name, d) {
  const S = d.app.stage.paint.solid, clear = [], made = [];
  const see = (colour, opacity) => { const m = glass(!!d.app.stage.paint.glass.isMeshPhysicalMaterial); m.opacity = opacity; m.color.set(colour).multiplyScalar(1.3); clear.push(m); return m; };
  const called = { beach: "Beach", ice: "Ice", jungle: "Plant", moon: "Balloon" }[name] || "Beach"; // What holds the things has a name too.
  const mesh = (part, to, paint = S, shade = true) => { const m = new Mesh(part.build([0, 0, 0], 0), paint); m.userData.name = called; m.castShadow = m.receiveShadow = shade; to.add(m); return m; };
  const ICE = name === "ice" ? see("#bfe9ff", 0.1) : null, BUBBLE = name === "moon" ? see("#8fd2ff", 0.2) : null;
  // Small things that fly apart and are gone: grains, pieces of ice, drops.
  const burst = (shape, paint, n, to, pull = 9) => {
    const m = new Many(shape.build([0, 0, 0], 0), paint, n); m.userData.name = called; m.frustumCulled = false; m.castShadow = true; to.add(m);
    const all = Array.from({ length: n }, () => ({ p: new Vector3(), v: new Vector3(), turn: 0, size: 1, life: 0 }));
    const set = (i, b) => m.setMatrixAt(i, M.compose(b.p, Q.setFromEuler(E.set(b.turn, b.turn * 1.7, b.turn * 0.6)), S3.setScalar(b.life > 0 ? b.size * Math.min(1, b.life * 2.5) : 0.0001)));
    all.forEach((b, i) => set(i, b)); m.visible = false; // Nothing drawn while nothing flies.
    return {
      fire(at, wide, up, size = 1) { m.visible = true; all.forEach((b, i) => { const a = (i / n) * Math.PI * 2 + i, r = 0.25 + (i % 5) * 0.12; b.p.set(at.x + Math.cos(a) * r, at.y + ((i * 7) % 10) * 0.08, at.z + Math.sin(a) * r); b.v.set(Math.cos(a) * wide * (0.5 + (i % 3) * 0.35), up * (0.5 + ((i * 3) % 7) * 0.12), Math.sin(a) * wide * (0.5 + (i % 4) * 0.25)); b.turn = i; b.size = size * (0.6 + ((i * 5) % 9) * 0.09); b.life = 1.1 + (i % 4) * 0.2; }); },
      tick(dt) { let on = false; all.forEach((b, i) => { if (b.life <= 0) return; on = true; b.life -= dt; b.v.y -= pull * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < 0.08) { b.p.y = 0.08; b.v.multiplyScalar(0.3); b.v.y = 0; } else b.turn += dt * 5; set(i, b); }); if (on) m.instanceMatrix.needsUpdate = true; else m.visible = false; },
    };
  };
  const sing = (n, o) => d.app.sound.play(n, o);

  const WAYS = {
    beach(h, size) {
      const heap = new Group(); h.group.add(heap);
      // A true heap: steep sides, a flat top, rings where the sand has slid, and shells stuck in it.
      const p = new Part().add(bend(lathe([[1.3, 0], [1.14, 0.2, 0.12], [0.86, 0.7, 0.16], [0.62, 1.0, 0.1], [0, 1.02]]), ([x, y, z]) => { const a = Math.atan2(x, z), k = 1 + 0.07 * Math.sin(a * 5 + y * 5) + 0.04 * Math.sin(a * 11 - y * 9); return [x * k, y * (1 + 0.04 * Math.sin(a * 3)), z * k]; }), SAND).add(ring(1.42, 1.16, 0.08, 0.03), DAMP, [0, 0.04, 0]);
      for (const [a, out, k] of [[0.3, 1.18, 1], [1.5, 1.3, 0.6], [2.4, 1.1, 1.2], [3.6, 1.25, 0.8], [4.4, 1.15, 0.9], [5.5, 1.32, 0.55]]) p.add(ball(0.3), DRY, [Math.sin(a) * out, 0.06, Math.cos(a) * out], [0, a * 57, 0], [k, k * 0.55, k * 0.8]); // Lumps that have rolled down.
      for (const [a, y, c, k] of [[25, 0.22, SHELL, 1.2], [-40, 0.55, PINK, 1], [70, 0.62, PINK, 0.8], [-75, 0.25, SHELL, 0.9], [0, 0.82, SHELL, 0.7]]) { const r = y < 0.3 ? 1.14 : y < 0.6 ? 0.97 : y < 0.75 ? 0.86 : 0.76; p.add(ball(0.14), c, [Math.sin((a * Math.PI) / 180) * r, y, Math.cos((a * Math.PI) / 180) * r], [-35, a, 0], [k, k, k * 0.4]); }
      mesh(p, heap);
      const grains = burst(new Part().add(ball(0.11), SAND, [0, 0, 0], [0, 0, 0], [1, 0.75, 0.9]), S, 34, h.group);
      Object.assign(h, { seat: h.group, y: 0.98, mid: 0.8 + size.h / 2, half: [Math.max(1.2, size.w / 2), size.h / 2 + 0.4], top: 1.05 + size.h, arc: 1.4, near: 1.05 });
      h.tick = grains.tick;
      h.open = async (g) => { sing("crumble", { gain: 0.6 }); grains.fire({ x: 0, y: 0.15, z: 0 }, 2.6, 4.5); await d.play(0.34, (k) => { heap.scale.set(1 + 0.3 * k, 1 - 0.8 * k, 1 + 0.3 * k); g.position.y = h.y + Math.sin(k * Math.PI * 0.75) * 0.8; }, ease.out); };
      h.close = async () => { grains.fire({ x: 0, y: 0.5, z: 0 }, 0.6, 1.5, 0.7); sing("dig", { gain: 0.4 }); await d.play(0.45, (k) => heap.scale.set(mix(1.3, 1, k), mix(0.2, 1, k), mix(1.3, 1, k)), ease.back); };
    },
    ice(h, size, i) {
      const w = clamp(Math.max(size.w, size.d) + 0.25, 1.5, 6), t = size.h + 0.3, block = new Group(); h.group.add(block);
      mesh(new Part().add(box(w, t, w, Math.min(0.3, w * 0.16), 3), CHUNK, [0, t / 2 + 0.04, 0]), block, ICE, false).renderOrder = 2;
      const rim = new Part(), a = w / 2 - 0.07; // Frosted edges: ice, and clear inside.
      for (const x of [-a, a]) for (const z of [-a, a]) rim.add(box(0.17, t - 0.04, 0.17, 0.084), EDGE, [x, t / 2 + 0.04, z]);
      for (const y of [0.1, t - 0.04]) { for (const z of [-a, a]) rim.add(box(w - 0.06, 0.17, 0.17, 0.084), EDGE, [0, y, z]); for (const x of [-a, a]) rim.add(box(0.17, 0.17, w - 0.06, 0.084), EDGE, [x, y, 0]); }
      rim.add(lump(w * 0.3, { seg: 16, swell: 0.22, seed: i + 3, flat: 0.3 }), SNOW, [-w * 0.12, t + 0.04, -w * 0.14]);
      for (const [x, y, len] of [[-0.55, 0.76, 0.5], [-0.38, 0.66, 0.28]]) rim.add(box(0.07, len, 0.02, 0.008), GLINT, [x * a, y * t, w / 2 + 0.012], [0, 0, -38]); // A shine on the front.
      mesh(rim, block, S, false);
      const bank = bend(lathe([[w * 0.84, -0.03], [w * 0.74, 0.08, 0.12], [w * 0.64, 0.15, 0.1], [w * 0.54, 0.09, 0.08], [w * 0.5, -0.03]]), ([x, y, z]) => { const a = Math.atan2(x, z), k = 1 + 0.035 * Math.sin(a * 7 + i) + 0.02 * Math.sin(a * 13); return [x * k, y * (1 + 0.25 * Math.sin(a * 5 + 1)), z * k]; });
      mesh(new Part().add(bank, size.wet ? WET : SNOW, [0, 0.02, 0]), h.group); // A soft bank round the foot of the block.
      const crack = (lines) => { const p = new Part(); for (const line of lines) for (let i = 1; i < line.length; i++) { const [x0, y0] = line[i - 1], [x1, y1] = line[i], dx = (x1 - x0) * w, dy = (y1 - y0) * t; p.add(box(Math.hypot(dx, dy) + 0.03, 0.045, 0.02, 0.008), CRACK, [((x0 + x1) / 2) * w, ((y0 + y1) / 2) * t + 0.04, w / 2 + 0.02], [0, 0, (Math.atan2(dy, dx) * 180) / Math.PI]); } const m = mesh(p, block, S, false); m.visible = false; return m; };
      const one = crack([[[-0.5, 0.35], [-0.28, 0.5], [-0.33, 0.66], [-0.12, 0.72]], [[-0.28, 0.5], [-0.05, 0.42]]]);
      const two = crack([[[0.5, 0.86], [0.27, 0.7], [0.34, 0.52], [0.12, 0.38], [0.2, 0.18], [0.03, 0.02]], [[0.34, 0.52], [0.5, 0.42]], [[-0.12, 0.72], [-0.02, 1]], [[-0.5, 0.82], [-0.33, 0.66]]]);
      const chunks = burst(new Part().add(box(0.56, 0.46, 0.42, 0.11), CHUNK), S, 14, h.group);
      Object.assign(h, { seat: h.group, y: 0.08, mid: t / 2, half: [w / 2, t / 2], top: t + 0.1, arc: 1.6, near: w / 2 + 0.15 });
      h.tick = chunks.tick;
      const jolt = (s) => d.play(0.3, (k) => (block.position.x = Math.sin(k * Math.PI * 7) * s * (1 - k)), (k) => k);
      h.open = async (g) => {
        one.visible = true; h.stage = 1; sing("crack", { gain: 0.6 }); await jolt(0.12); await d.wait(0.12);
        two.visible = true; h.stage = 2; sing("crack", { gain: 0.7, rate: 0.8 }); await jolt(0.18); await d.wait(0.12);
        block.visible = false; h.stage = 3; sing("icicle", { gain: 0.6 }); chunks.fire({ x: 0, y: t * 0.3, z: 0 }, 2.8, 2.6); // It falls into pieces,
        await d.play(0.5, (k) => { g.rotation.z = Math.sin(k * Math.PI * 8) * 0.22 * (1 - k); g.position.y = h.y + Math.sin(k * Math.PI) * 0.25; }, (k) => k); d.bits.puff(h.group.localToWorld(V.set(0, size.h, 0)).clone(), 6, { color: "#ffffff", size: 0.09 }); // and the thing shakes itself.
      };
      h.close = async () => { one.visible = two.visible = false; h.stage = 0; block.visible = true; sing("chime", { gain: 0.3, rate: 0.7 }); await d.play(0.4, (k) => block.scale.setScalar(Math.max(0.01, k)), ease.back); };
    },
    jungle(h, size, i) {
      const H = 2.95, L = 1.3, hang = new Group(), tip = new Group(), seat = new Group(); h.group.add(hang); hang.position.y = 9; hang.add(tip); tip.position.set(0, H - 9, -L); tip.add(seat); seat.position.set(0, 0, L);
      // A vine from high above to the stalk, with a few small leaves on it.
      const v = new Part().add(can(0.065, 9 - H, 0), VINE, [0, -(9 - H) / 2, -L - 0.04]).add(ball(0.2), VINE, [0, H - 9 + 0.02, -L - 0.02]);
      for (const [y, s] of [[-2.0, 1], [-3.4, -1], [-4.4, 1], [-5.3, -1], [-5.75, 1]]) v.add(ball(0.36), LEAF, [s * 0.3, y, -L - 0.04], [0, 0, s * 30], [1, 0.28, 0.55]);
      mesh(v, hang);
      // The leaf: broad, its sides turned up, a point in front.
      const wide = wide_(size), leaf = bend(ball(1), ([x, y, z]) => [x * wide * (1 - 0.8 * Math.max(0, z) ** 2), y * 0.1 + x * x * 0.3 - Math.max(0, z) * 0.06, z * L + Math.max(0, z) ** 3 * 0.45 - Math.max(0, -z - 0.6) * (1 - Math.min(1, Math.abs(x) * 3)) * 0.5]);
      const p = new Part().add(leaf, LEAF, [0, -0.02, L]).add(can(0.045, L * 1.9, 0.02, undefined, 0.015), RIB, [0, 0.05, L * 0.98], [90, 0, 0]);
      for (const [z, s] of [[-0.55, 1], [-0.05, 1], [0.45, 1]]) for (const x of [-1, 1]) p.add(box(wide * 0.62, 0.025, 0.05, 0.01), RIB, [x * wide * 0.3 * s, 0.09, L + z * L], [0, -x * 24, x * 7]);
      mesh(p, tip);
      // The vine and leaf sway together until the leaf tips. The toy on its seat moves independently.
      const plant = new Rest(hang, S);
      plant.rest(true);
      plant.one.userData.name = called;
      Object.assign(h, { seat, y: 0.07, mid: H + size.h / 2, half: [Math.max(wide, size.w / 2), size.h / 2 + 0.2], top: H + size.h + 0.1, arc: 0.7, near: 1 });
      let going = false;
      h.tick = (dt, time) => { if (going) return; hang.rotation.z = Math.sin(time * 1.1 + i * 2.1) * 0.022; hang.rotation.x = Math.sin(time * 0.8 + i) * 0.008; };
      h.open = async (g) => {
        plant.rest(false); going = true; const he = d.robot.group.position, yaw = Math.atan2(he.x - h.at.x, he.z - h.at.z), a = hang.rotation.z; // Its point turns to him, and dips.
        sing("creak", { gain: 0.5 }); await d.play(0.3, (k) => { hang.rotation.z = a * (1 - k); hang.rotation.y = yaw * k; });
        sing("slide", { gain: 0.6 }); await d.play(0.6, (k) => { tip.rotation.x = 0.5 * Math.min(1, k * 1.6); g.position.set(0, h.y, Math.max(0, k - 0.25) * 1.3); }, ease.in);
      };
      h.close = async () => { sing("flutter", { gain: 0.4 }); const yaw = hang.rotation.y, a = tip.rotation.x; await d.play(0.45, (k) => { tip.rotation.x = a * (1 - k); hang.rotation.y = yaw * (1 - k); }, ease.out); plant.rest(true); going = false; };
    },
    moon(h, size, i) {
      const R = clamp(Math.max(size.w, size.h) * 0.55 + 0.1, 1.05, 3.4), rim = like(like(C.sky, "#59c8f2"), { r: 0.2, g: 0.12 }), cy = R + 0.4, bubble = new Group(), skin = new Group(); h.group.add(bubble); bubble.add(skin); bubble.position.y = cy;
      mesh(new Part().add(ball(R), GLINT), skin, BUBBLE, false).renderOrder = 2;
      const g = new Part(), spot = (x, y, r, k) => { const z = Math.sqrt(1 - x * x - y * y); g.add(ball(r), GLINT, [x * R, y * R, z * R], [-Math.asin(y) * 57, Math.asin(x / Math.sqrt(1 - y * y)) * 57, 0], [1, k, 0.2]); };
      spot(-0.58, 0.55, 0.19, 0.6); spot(-0.72, 0.3, 0.07, 1); spot(0.55, -0.62, 0.11, 0.5); g.add(ring(R + 0.015, R - 0.04, 0.02, 0.008), rim, [0, 0, 0], [62, 0, 0]); mesh(g, skin, S, false); // Its edge, as the light catches it.
      const drops = burst(new Part().add(ball(0.09), GLINT), S, 18, h.group, 2.5);
      Object.assign(h, { seat: bubble, y: -size.h / 2, mid: cy, half: [R, R], top: cy + R + 0.2, arc: 0.15, slow: 1.5, near: R * 0.85 });
      h.tick = (dt, time) => { drops.tick(dt); bubble.position.y = cy + Math.sin(time * 1.15 + i * 2) * 0.17; skin.scale.y = 1 + Math.sin(time * 2.1 + i) * 0.012; };
      h.open = async () => { await d.play(0.16, (k) => skin.scale.setScalar(1 + 0.16 * k), ease.out); skin.visible = false; h.stage = 3; sing("pop", { gain: 0.8, rate: 0.8 }); sing("chime", { gain: 0.35, rate: 1.3 }); drops.fire({ x: 0, y: bubble.position.y - 0.3, z: 0 }, 2.2, 1.6); };
      h.close = async () => { skin.visible = true; h.stage = 0; sing("bubble", { gain: 0.4 }); await d.play(0.45, (k) => skin.scale.setScalar(Math.max(0.01, k)), ease.back); };
    },
  };

  return {
    /** A place for one thing, at the spot at (on the ground). */
    hold(size, i, at) {
      const h = { group: new Group(), at, stage: 0 }; (WAYS[name] || WAYS.beach)(h, size, i);
      h.rest = (g, time, hop, lean) => { g.position.set(0, h.y + Math.max(0, hop) * (name === "ice" ? 0.12 : 0.4), 0); g.rotation.z = lean * (name === "ice" ? 0.05 : 0.18); };
      h.dispose = () => { h.group.removeFromParent(); h.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); };
      made.push(h); return h;
    },
    close() { for (const h of made) h.dispose(); for (const m of clear) m.dispose(); },
  };
}
