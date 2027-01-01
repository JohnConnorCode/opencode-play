/* An otter floating on its back, a stone on its belly: it taps the shell open. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, can, lathe } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const FUR = C.brown, BELLY = like(C.skin, "#e8b77c"), FACE = like(like(C.cream, "#f6dcb4"), { r: 0.6 }), INK = like(C.hole, "#1a1210"), WHITE = like(like(C.white, "#ffffff"), { g: 0.12 }), WATER = like(like(C.sky, "#35b8cf"), { r: 0.12 }), FOAM = like(C.white, "#e9fbff"), STONE = like(like(C.sky, "#9aa9b8"), { r: 0.55 }), SHELL = like(C.deep, "#f46a42");
const HEAD = [-0.34, 0.3, 0.03], PAWS = [0.02, 0.33, 0.04];
export default {
  parts() {
    const water = new Part(), head = new Part(), paws = new Part();
    water.add(lathe([[0, 0], [0.57, 0, 0.02], [0.55, 0.075, 0.03], [0, 0.085]], 22), WATER);
    for (const [x, z, s] of [[-0.3, 0.38, 1], [0.28, 0.4, 0.8], [0.44, -0.18, 0.7], [-0.2, -0.42, 0.9]]) water.add(ball(1, 6), FOAM, [x, 0.08, z], [0, 0, 0], [0.09 * s, 0.022, 0.035 * s], true);
    // Body, hind feet and the flat tail lie in the water.
    water.add(ball(1, 14), FUR, [0.03, 0.17, 0], [0, 0, 0], [0.41, 0.14, 0.2]);
    water.add(ball(1, 10), BELLY, [0.01, 0.25, 0.04], [0, 0, 0], [0.3, 0.08, 0.15], true);
    water.add(ball(1, 10), FUR, [0.43, 0.14, 0.09], [0, -18, 6], [0.17, 0.045, 0.065]);
    for (const z of [-0.1, 0.12]) water.add(ball(1, 8), FUR, [0.33, 0.32, z], [0, 0, -22], [0.055, 0.12, 0.05], true).add(ball(1, 8), INK, [0.352, 0.37, z + 0.035], [0, 0, -22], [0.024, 0.04, 0.02], true);
    const [x, y, z] = HEAD;
    head.add(ball(1, 14), FUR, [x, y + 0.14, z], [0, 0, 0], [0.19, 0.175, 0.17]);
    head.add(ball(1, 12), FACE, [x, y + 0.095, z + 0.1], [0, 0, 0], [0.14, 0.095, 0.1]);
    head.add(ball(1, 8), INK, [x, y + 0.135, z + 0.2], [0, 0, 0], [0.047, 0.032, 0.028], true);
    for (const s of [-1, 1]) {
      head.add(ball(1, 10), INK, [x + s * 0.075, y + 0.205, z + 0.145], [0, 0, 0], [0.028, 0.034, 0.022], true).add(ball(0.009, 5), WHITE, [x + s * 0.075 + 0.009, y + 0.22, z + 0.168], [0, 0, 0], 1, true);
      head.add(ball(1, 8), FUR, [x + s * 0.155, y + 0.25, z - 0.02], [0, 0, 0], [0.038, 0.042, 0.03], true);
      for (const [dy, turn] of [[0.09, -4], [0.065, -18]]) head.add(can(0.0045, 0.15, 0, 5), FACE, [x + s * 0.17, y + dy, z + 0.15], [0, 0, 90 + s * turn], 1, true);
    }
    // The paws: two short arms that hold a shell up and bring it down on the stone.
    const arm = (s) => bend(lathe([[0, 0], ...Array.from({ length: 6 }, (_, i) => [1, i / 5]), [0, 1]], 7), ([px, py, pz]) => {
      const a = new Vector3(-0.1, 0.29, s * 0.13), b = new Vector3(0.0, 0.46, s * 0.17), c = new Vector3(0.07, 0.47, s * 0.09);
      const at = a.clone().multiplyScalar((1 - py) ** 2).addScaledVector(b, 2 * py * (1 - py)).addScaledVector(c, py * py);
      return [at.x + px * 0.038, at.y + pz * 0.038, at.z];
    });
    water.add(ball(1, 8), STONE, [0.09, 0.35, 0.05], [0, 0, 0], [0.15, 0.075, 0.12]);
    for (const s of [-1, 1]) paws.add(arm(s), FUR, [0, 0, 0], [0, 0, 0], 1, true).add(ball(0.042, 8), FUR, [0.07, 0.47, s * 0.09]);
    paws.add(ball(1, 12), SHELL, [0.1, 0.49, 0], [0, 0, 0], [0.11, 0.05, 0.095]);
    for (let i = -1; i <= 1; i++) paws.add(ball(1, 6), FACE, [0.11, 0.535 - Math.abs(i) * 0.005, i * 0.045], [i * 14, 0, 0], [0.08, 0.016, 0.009], true);
    return { water, head, paws };
  },
  from: { head: HEAD, paws: PAWS },
  act(p, t) {
    const all = Math.sin(Math.PI * t), roll = Math.sin(t * Math.PI * 4) * all;
    let lift = 0;
    for (const a of [0.08, 0.34, 0.6]) lift += Math.sin(Math.PI * ramp(t, a, a + 0.22));
    const look = Math.sin(Math.PI * ramp(t, 0.68, 1));
    p.water.scale.set(1 + 0.02 * roll, 1 + 0.05 * roll, 1 + 0.02 * roll);
    p.paws.position.set(PAWS[0], PAWS[1] + 0.14 * lift + 0.012 * roll, PAWS[2]);
    p.paws.rotation.z = 0.35 * lift;
    p.head.position.set(HEAD[0], HEAD[1] + 0.02 * look + 0.012 * roll, HEAD[2]);
    p.head.rotation.set(-0.15 * lift, 0, 0.3 * ease.inOut(look));
  },
  long: 2.2, sound: "tack", view: [0, 24],
};
