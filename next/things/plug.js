/* A great electric plug and its wall socket: the plug jumps in and the sparks of light come out. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, can, lathe, ring } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const BODY = C.red, DEEP = C.dark, PIN = like(C.steel, "#e8edf4"), CORD = C.navy, WALL = C.cream, BASE = C.teal, HOLE = C.hole, RAY = like(C.warm, "#ffd21f");
// Both are made side on and then turned, so that he sees into the socket's face.
const TURN = 38, K = [Math.cos((TURN * Math.PI) / 180), Math.sin((TURN * Math.PI) / 180)];
const turned = ([x, y, z]) => [x * K[0] - z * K[1], y, x * K[1] + z * K[0]];
const over = ([x, y, z]) => [x + 0.05, y, z + 0.04]; // So that it stands over the middle.
const AT = [0.14, 0.4, 0], FACE = [-0.34, 0.4, 0];
const cord = (points, r) => bend(lathe([[0, 0], ...Array.from({ length: 19 }, (_, i) => [1, i / 18]), [0, 1]], 8), ([px, py, pz]) => {
  const at = (u) => { const n = points.length - 1, k = Math.min(n - 1, Math.floor(u * n)), v = u * n - k, p = (i) => new Vector3(...points[Math.min(n, Math.max(0, i))]); const [a, b, c, d] = [p(k - 1), p(k), p(k + 1), p(k + 2)];
    return new Vector3(...["x", "y", "z"].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * v + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * v * v + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v * v * v))); };
  const u = Math.min(1, Math.max(0, py)), way = at(Math.min(1, u + 0.02)).sub(at(Math.max(0, u - 0.02))).normalize(), z = new Vector3(0, 0, 1), n = z.addScaledVector(way, -way.z).normalize(), m = way.clone().cross(n);
  return at(u).addScaledVector(n, pz * r).addScaledVector(m, px * r).toArray();
});
export default {
  parts() {
    const socket = new Part(), plug = new Part(), light = new Part();
    const [fx, fy] = FACE;
    // A square socket plate on its foot, with the two round holes in a round hollow.
    socket.add(box(0.28, 0.1, 0.66, 0.03, 1), BASE, [fx - 0.08, 0.05, 0]).add(box(0.16, 0.6, 0.6, 0.05, 2), WALL, [fx - 0.08, fy, 0]);
    socket.add(can(0.21, 0.012, 0, 22), DEEP, [fx + 0.003, fy, 0], [0, 0, 90]).add(can(0.175, 0.014, 0, 22), WALL, [fx + 0.008, fy, 0], [0, 0, 90]);
    for (const dz of [-0.082, 0.082]) socket.add(can(0.046, 0.016, 0, 12), HOLE, [fx + 0.012, fy, dz], [0, 0, 90]);
    for (const dz of [-0.24, 0.24]) for (const dy of [-0.24, 0.24]) socket.add(ball(0.022, 6), PIN, [fx + 0.004, fy + dy, dz], [0, 0, 0], 1, true);
    // The plug: two round pins toward the socket, a fat body with grips, and its cord.
    const [x, y, z] = AT;
    for (const dz of [-0.082, 0.082]) plug.add(can(0.036, 0.18, 0.012, 10), PIN, [x - 0.21, y, dz], [0, 0, 90]);
    plug.add(can(0.2, 0.09, 0.025, 20), DEEP, [x - 0.09, y, z], [0, 0, 90]).add(lathe([[0, 0], [0.19, 0, 0.03], [0.17, 0.18, 0.06], [0.08, 0.29, 0.04], [0, 0.29]], 18), BODY, [x - 0.06, y, 0], [0, 0, -90]);
    for (const dx of [0.02, 0.07, 0.12]) plug.add(ring(0.197 - dx * 0.24, 0.15, 0.02, 0, 16), DEEP, [x + dx - 0.05, y, 0], [0, 0, 90]);
    plug.add(cord([[x + 0.22, y, 0], [x + 0.36, y - 0.05, 0], [x + 0.4, 0.14, 0.06], [x + 0.22, 0.045, 0.22], [x - 0.04, 0.045, 0.26]], 0.043), CORD, [0, 0, 0], [0, 0, 0], 1, true);
    // Sparks that wait inside the socket plate.
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; light.add(box(0.012, 0.07, 0.028, 0, 0), RAY, [fx - 0.08, fy + Math.cos(a) * 0.2, Math.sin(a) * 0.2], [(a * 180) / Math.PI, 0, 0], 1, true); }
    const on = (part) => new Part().join(part, [0.05, 0, 0.04], [0, -TURN, 0]);
    return { socket: on(socket), plug: on(plug), light: on(light) };
  },
  from: { light: over(turned([FACE[0] - 0.08, FACE[1], 0])) },
  act(p, t) {
    const back = ease.inOut(ramp(t, 0, 0.16)) - ease.inOut(ramp(t, 0.16, 0.34)), in_ = ease.in(ramp(t, 0.22, 0.36)) - ease.inOut(ramp(t, 0.76, 0.94)), lit = Math.sin(Math.PI * ramp(t, 0.36, 0.76));
    const along = turned([0.1 * back - 0.19 * in_, 0, 0]);
    p.plug.position.set(along[0], 0.04 * Math.sin(Math.PI * ramp(t, 0, 0.3)), along[2]);
    const out = Math.min(1, lit * 2.5);
    p.light.scale.set(1, 1 + 0.85 * out + 0.08 * Math.sin(t * Math.PI * 24) * lit, 1 + 0.85 * out + 0.08 * Math.sin(t * Math.PI * 24) * lit);
    p.light.position.set(...over(turned([FACE[0] - 0.08 + 0.1 * out, FACE[1], 0])));
  },
  long: 2.2, sound: "snap", view: [0, 18],
};
