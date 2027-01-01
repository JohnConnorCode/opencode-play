/* A spider's web in a forked twig: the spider drops on its thread and climbs home. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const BARK = C.brown, SILK = like(C.sky, "#6f86b0"), GREEN = C.green, INK = C.ink, WHITE = C.white, ORANGE = C.orange, DEW = like(like(C.sky, "#bfeaff"), { r: 0.05, g: 0.12 });
const MID = [0, 0.78, 0], HANG = 0.66;
export default {
  parts() {
    const web = new Part(), thread = new Part(), spider = new Part();
    // A bar from one point to another, seen from the front.
    const bar = (p, a, b, thick, paint, z = 0, depth = thick) => p.add(box(Math.hypot(b[0] - a[0], b[1] - a[1]) + thick * 0.6, thick, depth, thick * 0.4, thick > 0.03 ? 1 : 0), paint, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], [0, 0, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI], 1, true);
    web.add(can(0.085, 0.3, 0.03, 12), BARK, [0, 0.15, 0]);
    for (const s of [-1, 1]) {
      bar(web, [0, 0.26], [s * 0.34, 0.54], 0.11, BARK);
      bar(web, [s * 0.34, 0.54], [s * 0.47, 1.1], 0.085, BARK);
      bar(web, [s * 0.4, 0.82], [s * 0.5, 0.92], 0.045, BARK);
      web.add(ball(1, 10), GREEN, [s * 0.53, 0.95, 0], [0, 0, s * 35], [0.07, 0.038, 0.018]);
    }
    const ends = [[0.45, 1.04], [0, 1.08], [-0.45, 1.04], [-0.4, 0.74], [-0.3, 0.52], [0, 0.29], [0.3, 0.52], [0.4, 0.74]];
    bar(web, ends[0], ends[2], 0.018, SILK);
    for (const e of ends) bar(web, MID, e, 0.015, SILK);
    const along = (e, k) => [MID[0] + (e[0] - MID[0]) * k, MID[1] + (e[1] - MID[1]) * k];
    for (const k of [0.3, 0.54, 0.79]) ends.forEach((e, i) => bar(web, along(e, k), along(ends[(i + 1) % ends.length], k), 0.014, SILK));
    for (const [e, k] of [[0, 0.79], [3, 0.54], [6, 0.79]]) web.add(ball(0.022, 8), DEW, [...along(ends[e], k), 0.012]);
    thread.add(box(0.014, MID[1] - HANG, 0.014, 0, 0), SILK, [0, (MID[1] + HANG) / 2, 0.06]);
    spider.add(ball(1, 16), INK, [0, HANG - 0.04, 0.09], [0, 0, 0], [0.125, 0.135, 0.09]);
    spider.add(ball(0.085, 12), INK, [0, HANG - 0.17, 0.12]);
    spider.add(ball(1, 8), ORANGE, [0, HANG - 0.02, 0.175], [0, 0, 0], [0.04, 0.055, 0.015], true);
    for (const s of [-1, 1]) {
      spider.add(ball(0.034, 8), WHITE, [s * 0.038, HANG - 0.17, 0.193]).add(ball(0.018, 6), INK, [s * 0.038, HANG - 0.175, 0.222]);
      for (const [dy, up] of [[0.05, 0.12], [-0.01, 0.06], [-0.08, -0.01], [-0.13, -0.08]]) {
        const hip = [s * 0.09, HANG + dy - 0.02], knee = [s * 0.22, HANG + dy + up * 0.7], toe = [s * 0.27, HANG + up - 0.14];
        bar(spider, hip, knee, 0.03, INK, 0.09); bar(spider, knee, toe, 0.026, INK, 0.09);
      }
    }
    return { web, thread, spider };
  },
  from: { thread: [0, MID[1], 0.06], spider: [0, HANG, 0.09] },
  act(p, t) {
    const down = ease.back(ramp(t, 0.08, 0.38)) - ease.inOut(ramp(t, 0.58, 0.96)), y = -0.3 * down + 0.04 * Math.sin(Math.PI * ramp(t, 0, 0.1));
    p.spider.position.y = HANG + y;
    p.thread.scale.y = 1 - y / (MID[1] - HANG);
    p.spider.rotation.z = 0.2 * Math.sin(t * Math.PI * 9) * Math.sin(Math.PI * t);
    p.spider.scale.x = 1 + 0.1 * Math.sin(t * Math.PI * 24) * Math.sin(Math.PI * t);
  },
  long: 2.4, sound: "boing", view: [0, 4],
};
