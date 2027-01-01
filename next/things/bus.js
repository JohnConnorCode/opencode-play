/* A yellow bus: its doors open and shut, and it bounces off. */
import { Part, ball, box, can, plate, rect } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const YELLOW = { c: "#ffbe1a", r: 0.25 }, CREAM = { c: "#fff0d4", r: 0.34 }, NAVY = { c: "#22304e", r: 0.4 }, GLASS = { c: "#2c6486", r: 0.06 }, RUBBER = { c: "#1c1f27", r: 0.9 }, HOLE = { c: "#10162a", r: 0.8 }, LAMP = { c: "#fff3cf", r: 0.2, g: 0.6 }, RED = { c: "#e2382c", r: 0.25, g: 0.12 };
export default {
  parts() {
    const body = new Part(), front = new Part(), rear = new Part();
    body.add(plate([[-0.57, 0.15, 0.06], [0.57, 0.15, 0.06], [0.57, 0.82, 0.13], [-0.5, 0.82, 0.16], [-0.57, 0.52, 0.08]], 0.56, 0.07), YELLOW, [0, 0, 0], [0, 90, 0]);
    body.add(box(0.5, 0.05, 0.85, 0.024, 1), CREAM, [0, 0.83, -0.04]);
    body.add(plate(rect(0.45, 0.28, 0.06), 0.025, 0.01, { rim: 1, back: false }), GLASS, [0, 0.62, 0.553], [-13, 0, 0]);
    body.add(plate(rect(0.4, 0.2, 0.05), 0.02, 0.008, { rim: 1, back: false }), GLASS, [0, 0.62, -0.572], [0, 180, 0]);
    const pane = plate(rect(0.18, 0.21, 0.035), 0.024, 0.009, { rim: 1, back: false });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) if (s < 0 || i < 3) body.add(pane, GLASS, [s * 0.284, 0.62, -0.38 + i * 0.225], [0, s * 90, 0]);
      body.add(box(0.02, 0.05, 1.04, 0, 0), NAVY, [s * 0.281, 0.44, s > 0 ? -0.18 : 0], [0, 0, 0], s > 0 ? [1, 1, 0.65] : 1);
      for (const z of [0.34, -0.33]) {
        body.add(can(0.15, 0.12, 0.045), RUBBER, [s * 0.27, 0.15, z], [0, 0, 90]);
        body.add(can(0.065, 0.04, 0.015), CREAM, [s * 0.34, 0.15, z], [0, 0, 90]);
        body.add(can(0.022, 0.03, 0.008), NAVY, [s * 0.366, 0.15, z], [0, 0, 90]);
      }
      body.add(can(0.058, 0.05, 0.018), LAMP, [s * 0.18, 0.34, 0.585], [90, 0, 0]);
      body.add(ball(0.04), RED, [s * 0.18, 0.83, 0.46]);
    }
    body.add(box(0.6, 0.08, 0.08, 0.03, 1), NAVY, [0, 0.22, 0.545]).add(box(0.6, 0.08, 0.08, 0.03, 1), NAVY, [0, 0.22, -0.545]);
    body.add(box(0.012, 0.5, 0.25, 0, 0), HOLE, [0.281, 0.49, 0.33]).add(box(0.02, 0.04, 0.24, 0, 0), CREAM, [0.285, 0.27, 0.33]);
    for (const [leaf, z] of [[front, 0.394], [rear, 0.266]]) {
      leaf.add(box(0.03, 0.5, 0.125, 0.012, 1), YELLOW, [0.297, 0.49, z]);
      leaf.add(plate(rect(0.085, 0.3, 0.025), 0.012, 0.004, { rim: 1, back: false }), GLASS, [0.315, 0.55, z], [0, 90, 0]);
    }
    return { body, front, rear };
  },
  from: { front: [0.297, 0.49, 0.394], rear: [0.297, 0.49, 0.266] },
  act(p, t) {
    const open = ease.back(ramp(t, 0.12, 0.34)) - ease.inOut(ramp(t, 0.66, 0.82)), hop = Math.sin(Math.PI * ramp(t, 0, 0.14)) * 0.05 + Math.abs(Math.sin(Math.PI * 2 * ramp(t, 0.82, 1))) * 0.06 * (1 - ramp(t, 0.82, 1) * 0.5);
    p.body.position.y = hop;
    p.front.position.set(0.297 + 0.025 * Math.min(1, open * 4), 0.49 + hop, 0.394 + 0.115 * open);
    p.rear.position.set(0.297 + 0.025 * Math.min(1, open * 4), 0.49 + hop, 0.266 - 0.115 * open);
  },
  long: 2.4, sound: "bus", view: [60, 14],
};
