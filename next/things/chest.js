/* A treasure chest bound in gold: the lid swings up on coins and jewels. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const WOOD = like(C.brown, "#9a5524"), SEAM = like(C.brown, "#6d3912"), GOLD = like(C.brass, "#ffc22a"), COIN = like(like(C.brass, "#ffd540"), { g: 0.12 }), DARK = like(C.ink, "#2a1608"), RED = like(C.red, { r: 0.1, g: 0.12 }), TEAL = like(like(C.teal, "#1ac4b8"), { r: 0.1, g: 0.12 }), SPARK = like(C.lamp, "#fff6c0");
const W = 0.94, H = 0.4, D = 0.6, HINGE = [0, H, -D / 2];
export default {
  parts() {
    const box_ = new Part(), lid = new Part(), gold = new Part();
    // An open box: floor and four walls, so that the gold lies in it.
    box_.add(box(W, 0.08, D, 0.02, 1), WOOD, [0, 0.06, 0]);
    for (const z of [-1, 1]) box_.add(box(W, H - 0.02, 0.07, 0.022, 1), WOOD, [0, H / 2 + 0.01, z * (D / 2 - 0.035)]);
    for (const x of [-1, 1]) box_.add(box(0.07, H - 0.02, D - 0.1, 0.022, 1), WOOD, [x * (W / 2 - 0.035), H / 2 + 0.01, 0]);
    box_.add(box(W - 0.1, 0.012, 0.008, 0, 0), SEAM, [0, 0.21, D / 2 + 0.001], [0, 0, 0], 1, true);
    for (const x of [-0.32, 0.32]) box_.add(box(0.09, H + 0.015, 0.02, 0.008, 1), GOLD, [x, H / 2 + 0.008, D / 2 + 0.006]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) box_.add(ball(0.045, 8), GOLD, [x * (W / 2 - 0.03), 0.04, z * (D / 2 - 0.03)]);
    box_.add(plate([[-0.085, -0.1, 0.03], [0.085, -0.1, 0.03], [0.085, 0.07, 0.02], [-0.085, 0.07, 0.02]], 0.04, 0.012, { rim: 1, steps: 2 }), GOLD, [0, H - 0.075, D / 2 + 0.018]);
    box_.add(can(0.022, 0.02, 0, 10), DARK, [0, H - 0.065, D / 2 + 0.042], [90, 0, 0], 1, true).add(box(0.018, 0.05, 0.012, 0, 0), DARK, [0, H - 0.1, D / 2 + 0.042], [0, 0, 0], 1, true);
    // The lid: half a barrel, its two ends, and the gold bands over it.
    const R = D / 2;
    const half = (r, a, b) => [...Array(9)].map((_, i) => { const u = a + (i / 8) * (b - a); return [Math.cos(u) * r, Math.sin(u) * r]; });
    const barrel = (r, w, x, paint) => lid.add(plate(half(r, 0, Math.PI), w, 0.012, { rim: 1, steps: 1 }), paint, [x, H + 0.01, 0], [0, 90, 0], [1, 0.86, 1], true);
    barrel(R, W - 0.02, 0, WOOD);
    for (const x of [-0.32, 0.32]) barrel(R + 0.016, 0.09, x, GOLD);
    for (const x of [-1, 1]) barrel(R + 0.01, 0.045, x * (W / 2 - 0.022), GOLD);
    lid.add(box(W, 0.035, D + 0.02, 0.012, 1), SEAM, [0, H + 0.012, 0]);
    lid.add(box(0.12, 0.09, 0.03, 0.012, 1), GOLD, [0, H + 0.035, R + 0.012]);
    // The treasure: a heap of coins with three jewels.
    gold.add(ball(1, 10), GOLD, [0, H - 0.14, 0], [0, 0, 0], [0.38, 0.13, 0.21], true);
    const spots = [[-0.3, 0.02], [-0.18, 0.12], [-0.05, 0.05], [0.1, 0.13], [0.22, 0.03], [0.32, 0.11], [-0.24, -0.1], [-0.1, -0.08], [0.06, -0.05], [0.2, -0.11]];
    spots.forEach(([x, z], i) => gold.add(can(0.075, 0.022, 0.006, 10), COIN, [x, H - 0.045 + (i % 3) * 0.018, z], [18 + (i % 4) * 9, i * 40, (i % 3) * 14 - 14], 1, true));
    for (const [x, z, paint, r] of [[-0.14, 0.04, RED, 0.07], [0.15, 0.06, TEAL, 0.065], [0.01, -0.09, RED, 0.05]]) gold.add(lathe([[0, -r], [r, 0], [r * 0.55, r * 0.6], [0, r * 0.65]], 7), paint, [x, H + 0.02, z], [12, 20, 8], 1, true);
    return { chest: box_, lid, gold };
  },
  from: { lid: HINGE },
  act(p, t) {
    const open = ease.back(ramp(t, 0.12, 0.42)) - ease.in(ramp(t, 0.72, 0.9)), rattle = Math.sin(t * Math.PI * 30) * Math.sin(Math.PI * ramp(t, 0, 0.14)), thud = Math.sin(Math.PI * ramp(t, 0.9, 1));
    p.lid.rotation.x = -1.6 * open;
    p.lid.rotation.z = 0.02 * rattle;
    p.chest.scale.set(1 + 0.02 * thud, 1 - 0.035 * thud, 1 + 0.02 * thud);
    const rise = Math.sin(Math.PI * ramp(t, 0.32, 0.74));
    p.gold.position.y = 0.12 * rise;
    p.gold.scale.set(1, 1 + 0.12 * rise, 1);
  },
  long: 2.2, sound: "open", view: [20, 20],
};
